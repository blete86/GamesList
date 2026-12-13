/**
 * GamesList — Micro-Proxy + Bóveda Cifrada Zero-Knowledge (Cloudflare Worker + KV)
 * --------------------------------------------------------------------------------
 * Funciones incluidas en un único Worker gratuito (100.000 peticiones/día):
 *   1. Proxy CORS seguro para SteamGridDB (reenvía Authorization: Bearer).
 *   2. Consulta rápida de tiempos de duración en HowLongToBeat (?hltb=...).
 *   3. Bóveda en la nube cifrada E2EE (Cloudflare KV) para sincronizar PC ↔ Móvil:
 *      - Binding KV requerido: GAMESLIST_KV
 *      - Variable Secreta requerida: SYNC_SECRET
 *      - Opcional Variable de entorno: ALLOWED_ORIGIN (ej. https://tu-usuario.github.io)
 *
 * Seguridad de Doble Cerradura:
 *   - Cerradura 1 (Edge): Cabecera X-Sync-Token verificada en tiempo constante contra env.SYNC_SECRET.
 *   - Cerradura 2 (Cliente): Lo almacenado en KV es un bloque cifrado AES-256-GCM; ni Cloudflare puede leerlo.
 */

const ALLOWED_HOSTS = new Set([
  'www.steamgriddb.com',
  'steamgriddb.com',
  'howlongtobeat.com',
  'www.howlongtobeat.com'
]);

const VAULT_PRIMARY_KEY = 'gameslist_vault_v1';
const VAULT_BACKUP_KEY  = 'gameslist_vault_v1_prev';

function buildCorsHeaders(request, env) {
  const reqOrigin = request.headers.get('Origin') || '*';
  const configuredOrigin = (env && env.ALLOWED_ORIGIN) ? env.ALLOWED_ORIGIN.trim() : '*';
  const allowOrigin = configuredOrigin === '*' ? '*' : configuredOrigin;

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept, X-Sync-Token',
    'Access-Control-Max-Age': '86400',
    ...(allowOrigin !== '*' ? { 'Vary': 'Origin' } : {})
  };
}

// Comparación resistente a ataques de tiempo (Timing-Safe)
function timingSafeEqualStr(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const enc = new TextEncoder();
  const aBytes = enc.encode(a);
  const bBytes = enc.encode(b);
  if (aBytes.length !== bBytes.length || aBytes.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < aBytes.length; i++) {
    diff |= (aBytes[i] ^ bBytes[i]);
  }
  return diff === 0;
}

export default {
  async fetch(request, env) {
    const corsHeaders = buildCorsHeaders(request, env);

    // 1. Preflight CORS
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    // Validación opcional estricta de Origen si ALLOWED_ORIGIN está definido en Cloudflare
    if (env && env.ALLOWED_ORIGIN && env.ALLOWED_ORIGIN.trim() !== '*') {
      const origin = request.headers.get('Origin');
      if (origin && origin !== env.ALLOWED_ORIGIN.trim()) {
        return jsonResponse({ ok: false, error: 'Origen no autorizado por ALLOWED_ORIGIN' }, 403, corsHeaders);
      }
    }

    const reqUrl = new URL(request.url);

    // 2. Endpoint de Salud / Diagnóstico (?ping=1)
    if (reqUrl.searchParams.get('ping') === '1') {
      return jsonResponse({
        ok: true,
        service: 'GamesList Cloudflare Micro-Proxy + Vault v4.0',
        kvBound: Boolean(env && env.GAMESLIST_KV),
        secretConfigured: Boolean(env && env.SYNC_SECRET),
        timestamp: new Date().toISOString()
      }, 200, corsHeaders);
    }

    // 3. Endpoint de Bóveda Cifrada KV (?vault=1 o ruta /vault)
    if (reqUrl.searchParams.get('vault') === '1' || reqUrl.pathname.endsWith('/vault')) {
      return handleEncryptedVault(request, reqUrl, env, corsHeaders);
    }

    // 4. Endpoint de consulta HowLongToBeat (?hltb=...)
    const hltbQuery = reqUrl.searchParams.get('hltb');
    if (hltbQuery) {
      return handleHltbSearch(hltbQuery, corsHeaders);
    }

    // 5. Proxy CORS para SteamGridDB (?url=https://www.steamgriddb.com/...)
    const targetParam = reqUrl.searchParams.get('url');
    if (!targetParam) {
      return jsonResponse({ ok: false, error: 'Falta parámetro ?url=, ?vault=1 o ?ping=1' }, 400, corsHeaders);
    }

    let targetUrl;
    try {
      targetUrl = new URL(targetParam);
    } catch {
      return jsonResponse({ ok: false, error: 'URL inválida' }, 400, corsHeaders);
    }

    if (!ALLOWED_HOSTS.has(targetUrl.hostname)) {
      return jsonResponse({ ok: false, error: 'Dominio no autorizado' }, 403, corsHeaders);
    }

    const forwardHeaders = new Headers();
    const authHeader = request.headers.get('Authorization');
    if (authHeader) forwardHeaders.set('Authorization', authHeader);
    forwardHeaders.set('Accept', 'application/json');
    forwardHeaders.set('User-Agent', 'GamesList-ClientProxy/4.0');

    try {
      const upstream = await fetch(targetUrl.toString(), {
        method: request.method,
        headers: forwardHeaders
      });

      const responseHeaders = new Headers(corsHeaders);
      responseHeaders.set(
        'Content-Type',
        upstream.headers.get('Content-Type') || 'application/json; charset=utf-8'
      );

      return new Response(upstream.body, {
        status: upstream.status,
        headers: responseHeaders
      });
    } catch (err) {
      return jsonResponse({ ok: false, error: String(err) }, 502, corsHeaders);
    }
  }
};

async function handleEncryptedVault(request, reqUrl, env, corsHeaders) {
  if (!env || !env.GAMESLIST_KV) {
    return jsonResponse({
      ok: false,
      code: 'KV_NOT_BOUND',
      error: 'Falta vincular el KV Namespace con el nombre exacto GAMESLIST_KV en Settings → Bindings de tu Worker.'
    }, 500, corsHeaders);
  }

  if (!env.SYNC_SECRET || String(env.SYNC_SECRET).trim().length < 6) {
    return jsonResponse({
      ok: false,
      code: 'SECRET_NOT_SET',
      error: 'Falta configurar la variable secreta SYNC_SECRET (mínimo 6 caracteres) en Settings → Variables and Secrets de tu Worker.'
    }, 500, corsHeaders);
  }

  const clientToken = request.headers.get('X-Sync-Token') || '';
  if (!timingSafeEqualStr(clientToken, String(env.SYNC_SECRET).trim())) {
    return jsonResponse({
      ok: false,
      code: 'INVALID_TOKEN',
      error: 'Token de acceso (SYNC_SECRET) incorrecto o no proporcionado.'
    }, 401, corsHeaders);
  }

  const usePrevBackup = reqUrl.searchParams.get('backup') === '1';
  const targetKey = usePrevBackup ? VAULT_BACKUP_KEY : VAULT_PRIMARY_KEY;

  // GET: Descargar el contenedor cifrado desde Cloudflare KV
  if (request.method === 'GET') {
    const rawEnvelope = await env.GAMESLIST_KV.get(targetKey);
    if (!rawEnvelope) {
      return jsonResponse({ ok: true, empty: true, envelope: null }, 200, corsHeaders);
    }
    try {
      const parsed = JSON.parse(rawEnvelope);
      return jsonResponse({ ok: true, empty: false, envelope: parsed }, 200, corsHeaders);
    } catch {
      return jsonResponse({ ok: false, error: 'Datos en KV corruptos.' }, 500, corsHeaders);
    }
  }

  // PUT / POST: Guardar nuevo contenedor cifrado (rotando antes la versión previa como respaldo automático)
  if (request.method === 'PUT' || request.method === 'POST') {
    let bodyText = '';
    try {
      bodyText = await request.text();
    } catch {
      return jsonResponse({ ok: false, error: 'No se pudo leer el cuerpo de la petición.' }, 400, corsHeaders);
    }

    if (!bodyText || bodyText.length > 24 * 1024 * 1024) {
      return jsonResponse({ ok: false, error: 'Tamaño de bóveda inválido (máximo 24 MB).' }, 413, corsHeaders);
    }

    let parsed;
    try {
      parsed = JSON.parse(bodyText);
    } catch {
      return jsonResponse({ ok: false, error: 'Formato JSON de bóveda inválido.' }, 400, corsHeaders);
    }

    if (!parsed || parsed.alg !== 'AES-256-GCM' || !parsed.ct || !parsed.iv || !parsed.salt) {
      return jsonResponse({
        ok: false,
        error: 'Rechazado por seguridad: el Worker solo acepta paquetes cifrados con AES-256-GCM.'
      }, 400, corsHeaders);
    }

    const existing = await env.GAMESLIST_KV.get(VAULT_PRIMARY_KEY);
    if (existing) {
      await env.GAMESLIST_KV.put(VAULT_BACKUP_KEY, existing);
    }

    const envelopeToStore = JSON.stringify({
      ...parsed,
      serverSavedAt: new Date().toISOString()
    });

    await env.GAMESLIST_KV.put(VAULT_PRIMARY_KEY, envelopeToStore);
    return jsonResponse({
      ok: true,
      savedAt: new Date().toISOString(),
      hadPreviousBackup: Boolean(existing)
    }, 200, corsHeaders);
  }

  // DELETE: Vaciar bóveda en la nube (mantiene copia previa salvo ?all=1)
  if (request.method === 'DELETE') {
    await env.GAMESLIST_KV.delete(VAULT_PRIMARY_KEY);
    if (reqUrl.searchParams.get('all') === '1') {
      await env.GAMESLIST_KV.delete(VAULT_BACKUP_KEY);
    }
    return jsonResponse({ ok: true, deleted: true }, 200, corsHeaders);
  }

  return jsonResponse({ ok: false, error: 'Método HTTP no soportado' }, 405, corsHeaders);
}

async function handleHltbSearch(gameTitle, corsHeaders) {
  try {
    const searchTerms = gameTitle.trim().split(/\s+/).filter(Boolean);
    const payload = {
      searchType: 'games',
      searchTerms,
      searchPage: 1,
      size: 1,
      searchOptions: {
        games: {
          userId: 0,
          platform: '',
          sortCategory: 'popular',
          rangeCategory: 'main',
          rangeTime: { min: null, max: null },
          gameplay: { perspective: '', flow: '', genre: '', difficulty: '' },
          rangeYear: { min: '', max: '' },
          modifier: ''
        },
        users: { sortCategory: 'postcount' },
        lists: { sortCategory: 'follows' },
        filter: '',
        sort: 0,
        randomizer: 0
      },
      useCache: true
    };

    let apiPath = '/api/search';
    try {
      const homeResp = await fetch('https://howlongtobeat.com/', {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
      });
      const html = await homeResp.text();
      const scriptMatch = html.match(/src="(\/_next\/static\/chunks\/pages\/_app-[^"]+\.js)"/);
      if (scriptMatch) {
        const jsResp = await fetch(`https://howlongtobeat.com${scriptMatch[1]}`);
        const jsText = await jsResp.text();
        const endpointMatch = jsText.match(/fetch\s*\(\s*["'](\/api\/[a-zA-Z0-9_/]+)["']/);
        if (endpointMatch && endpointMatch[1]) apiPath = endpointMatch[1];
      }
    } catch {}

    const resp = await fetch(`https://howlongtobeat.com${apiPath}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Origin': 'https://howlongtobeat.com',
        'Referer': 'https://howlongtobeat.com/',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      body: JSON.stringify(payload)
    });

    if (!resp.ok) return jsonResponse({ ok: false, status: resp.status }, 200, corsHeaders);
    const data = await resp.json();
    const hit = data && Array.isArray(data.data) && data.data[0];
    if (!hit) return jsonResponse({ ok: false, notFound: true }, 200, corsHeaders);

    const toHours = (sec) => (sec && sec > 0 ? Math.round((sec / 3600) * 10) / 10 : null);
    return jsonResponse({
      ok: true,
      hltbId: hit.game_id,
      name: hit.game_name,
      main: toHours(hit.comp_main),
      extra: toHours(hit.comp_plus),
      completionist: toHours(hit.comp_100)
    }, 200, corsHeaders);
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) }, 200, corsHeaders);
  }
}

function jsonResponse(obj, status = 200, corsHeaders = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' }
  });
}
