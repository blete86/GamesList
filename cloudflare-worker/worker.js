/**
 * GamesList — Micro-Proxy + TrofeosPSN Strict Matcher + Traductor ES + Vault KV (v5.1)
 * ------------------------------------------------------------------------------------
 * Servicios incluidos en un único Cloudflare Worker gratuito (100.000 req/día):
 *   1. Proxy CORS seguro para SteamGridDB (reenvía Authorization: Bearer).
 *   2. Extractor con verificación estricta de título en trofeospsn.com (?trofeospsn=...).
 *   3. Traductor automático EN -> ES de sinopsis y trofeos (?translate=1).
 *   4. Consulta rápida de tiempos de duración en HowLongToBeat (?hltb=...).
 *   5. Bóveda en la nube cifrada E2EE (Cloudflare KV: GAMESLIST_KV + SYNC_SECRET).
 */

const ALLOWED_HOSTS = new Set([
  'www.steamgriddb.com',
  'steamgriddb.com',
  'howlongtobeat.com',
  'www.howlongtobeat.com',
  'trofeospsn.com',
  'www.trofeospsn.com',
  'es.wikipedia.org',
  'translate.googleapis.com'
]);

const VAULT_PRIMARY_KEY = 'gameslist_vault_v1';
const VAULT_BACKUP_KEY  = 'gameslist_vault_v1_prev';

function buildCorsHeaders(request, env) {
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

function timingSafeEqualStr(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const enc = new TextEncoder();
  const aBytes = enc.encode(a);
  const bBytes = enc.encode(b);
  if (aBytes.length !== bBytes.length || aBytes.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < aBytes.length; i++) diff |= (aBytes[i] ^ bBytes[i]);
  return diff === 0;
}

export default {
  async fetch(request, env) {
    const corsHeaders = buildCorsHeaders(request, env);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders });

    if (env && env.ALLOWED_ORIGIN && env.ALLOWED_ORIGIN.trim() !== '*') {
      const origin = request.headers.get('Origin');
      if (origin && origin !== env.ALLOWED_ORIGIN.trim()) {
        return jsonResponse({ ok: false, error: 'Origen no autorizado por ALLOWED_ORIGIN' }, 403, corsHeaders);
      }
    }

    const reqUrl = new URL(request.url);

    if (reqUrl.searchParams.get('ping') === '1') {
      return jsonResponse({
        ok: true,
        version: '5.1',
        service: 'GamesList Cloudflare Micro-Proxy + TrofeosPSN Strict + Vault v5.1',
        kvBound: Boolean(env && env.GAMESLIST_KV),
        secretConfigured: Boolean(env && env.SYNC_SECRET),
        trofeosPsnReady: true,
        translateReady: true,
        timestamp: new Date().toISOString()
      }, 200, corsHeaders);
    }

    if (reqUrl.searchParams.get('vault') === '1' || reqUrl.pathname.endsWith('/vault')) {
      return handleEncryptedVault(request, reqUrl, env, corsHeaders);
    }

    const psnQuery = reqUrl.searchParams.get('trofeospsn');
    if (psnQuery) return handleTrofeosPsnLookup(psnQuery, corsHeaders);

    if (reqUrl.searchParams.get('translate') === '1') {
      return handleTranslateToSpanish(request, reqUrl, corsHeaders);
    }

    const hltbQuery = reqUrl.searchParams.get('hltb');
    if (hltbQuery) return handleHltbSearch(hltbQuery, corsHeaders);

    const targetParam = reqUrl.searchParams.get('url');
    if (!targetParam) {
      return jsonResponse({ ok: false, error: 'Falta parámetro ?url=, ?trofeospsn=, ?translate=1, ?vault=1 o ?ping=1' }, 400, corsHeaders);
    }

    let targetUrl;
    try { targetUrl = new URL(targetParam); } catch {
      return jsonResponse({ ok: false, error: 'URL inválida' }, 400, corsHeaders);
    }

    if (!ALLOWED_HOSTS.has(targetUrl.hostname)) {
      return jsonResponse({ ok: false, error: 'Dominio no autorizado' }, 403, corsHeaders);
    }

    const forwardHeaders = new Headers();
    const authHeader = request.headers.get('Authorization');
    if (authHeader) forwardHeaders.set('Authorization', authHeader);
    forwardHeaders.set('Accept', request.headers.get('Accept') || 'application/json, text/html, */*');
    forwardHeaders.set('User-Agent', 'Mozilla/5.0 (compatible; GamesList-Worker/5.1)');

    try {
      const upstream = await fetch(targetUrl.toString(), { method: request.method, headers: forwardHeaders });
      const responseHeaders = new Headers(corsHeaders);
      responseHeaders.set('Content-Type', upstream.headers.get('Content-Type') || 'application/json; charset=utf-8');
      return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
    } catch (err) {
      return jsonResponse({ ok: false, error: String(err) }, 502, corsHeaders);
    }
  }
};

async function handleTranslateToSpanish(request, reqUrl, corsHeaders) {
  try {
    let text = reqUrl.searchParams.get('q') || '';
    if (!text && (request.method === 'POST' || request.method === 'PUT')) {
      const body = await request.json().catch(() => ({}));
      text = body.text || body.q || '';
    }
    text = String(text || '').trim();
    if (!text) return jsonResponse({ ok: false, error: 'Texto vacío' }, 400, corsHeaders);

    const gUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=es&dt=t&q=${encodeURIComponent(text.slice(0, 4800))}`;
    const resp = await fetch(gUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
    });
    if (!resp.ok) return jsonResponse({ ok: false, status: resp.status }, 200, corsHeaders);
    const data = await resp.json();
    const translated = Array.isArray(data?.[0])
      ? data[0].map((seg) => seg?.[0] || '').join('').trim()
      : '';
    return jsonResponse({ ok: Boolean(translated), translated, detectedLang: data?.[2] || 'auto' }, 200, corsHeaders);
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) }, 200, corsHeaders);
  }
}

// -----------------------------------------------------------------------------
// VERIFICADOR ESTRICTO DE COINCIDENCIA DE JUEGO PARA TROFEOSPSN.COM
// -----------------------------------------------------------------------------
const TITLE_STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'of', 'in', 'to', 'on', 'at', 'by', 'from',
  'del', 'de', 'la', 'el', 'los', 'las', 'un', 'una', 'y', 'en', 'para', 'con', 'por',
  'guia', 'trofeos', 'platino', 'psn', 'ps4', 'ps5', 'ps3', 'playstation', 'edition',
  'edicion', 'remastered', 'remake', 'hd', 'complete', 'definitive', 'goty', 'collection'
]);

function slugifyForTrofeosPsn(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’™®©]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function extractCoreTokens(str) {
  const slug = slugifyForTrofeosPsn(str);
  if (!slug) return [];
  const rawTokens = slug.split('-').filter((t) => t.length >= 2 && !TITLE_STOPWORDS.has(t));
  return rawTokens.length ? rawTokens : slug.split('-').filter(Boolean);
}

function isStrictTitleMatch(requestedTitle, candidateTitleOrUrl) {
  const reqTokens = extractCoreTokens(requestedTitle);
  const candSlug = slugifyForTrofeosPsn(
    String(candidateTitleOrUrl || '').replace(/^https?:\/\/[^/]+\/guia-platino\//i, '')
  );
  const candTokens = new Set(extractCoreTokens(candSlug));
  if (!reqTokens.length || !candTokens.size) return false;

  // El primer token significativo (ej. "asterix", "zelda", "alan") DEBE existir en la guía candidata
  const primaryToken = reqTokens[0];
  let matched = 0;
  for (const t of reqTokens) {
    if (candTokens.has(t)) matched++;
  }

  if (reqTokens.length === 1) {
    return candTokens.has(primaryToken);
  }
  if (!candTokens.has(primaryToken) && matched < 2) {
    return false;
  }
  const ratio = matched / reqTokens.length;
  return ratio >= 0.6;
}

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#039;|&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#8211;|&ndash;/gi, '–')
    .replace(/&#8212;|&mdash;/gi, '—')
    .replace(/&#8217;|&rsquo;/gi, '’')
    .replace(/&#8220;|&#8221;/gi, '"')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

function stripTags(html) {
  return decodeHtmlEntities(String(html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
}

const NON_TROPHY_HEADING_RE = /^(datos\s+de[l]?\s+platino|informaci[óo]n|hoja\s+de\s+ruta|consejos|introducci[óo]n|comentarios|deja\s+un|gu[íi]as\s+(?:similares|platino|ps\s*plus)|compartir|[íi]ndice|paso\s+\d|trofeos\s+(?:perdibles|bug|glitcheados|online|ocultos|historia)|primera\s+partida|segunda\s+partida|limpieza\s+de\s+trofeos|modo\s+desaf[íi]o|preguntas\s+frecuentes|requisitos)/i;

function parseTrofeosPsnHtml(html, guideUrl) {
  const cleanText = stripTags(html);

  const metaDescMatch = html.match(/<meta\s+name=["']description["']\s+content=["']([^"']+)["']/i)
    || html.match(/<meta\s+property=["']og:description["']\s+content=["']([^"']+)["']/i);
  const roadmapEs = metaDescMatch ? decodeHtmlEntities(metaDescMatch[1].trim()) : '';

  const titleMatch = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const guideTitle = titleMatch ? stripTags(titleMatch[1]) : '';

  const platCnt = cleanText.match(/Trofeo\s+Platino\s*[:.]?\s*(\d+)/i);
  const goldCnt = cleanText.match(/Trofeo\s+Oro\s*[:.]?\s*(\d+)/i);
  const silvCnt = cleanText.match(/Trofeo\s+Plata\s*[:.]?\s*(\d+)/i);
  const bronCnt = cleanText.match(/Trofeo\s+Bronce\s*[:.]?\s*(\d+)/i);

  // Limpiar prefijos "del Platino" y "para el Platino"
  const hoursM = cleanText.match(/Horas(?:\s+del\s+Platino)?\s*[:.]?\s*([+<>\d][\d\s\-–hH+]{0,14})/i);
  const diffM  = cleanText.match(/Dificultad(?:\s+del\s+Platino)?\s*[:.]?\s*(\d+(?:\s*[-/]\s*\d+)?(?:\s*\/\s*10)?)/i);
  const runsM  = cleanText.match(/(?:M[íi]n(?:imo)?\.?\s*(?:de\s*)?)?Partidas(?:\s+para\s+el\s+Platino)?\s*[:.]?\s*(\d+[^\n.]{0,20}?)(?=\s+(?:PS\s*Plus|Trofeo|Gu[íi]a|Datos|Ultima|Última|$))/i);
  const plusM  = cleanText.match(/PS\s*Plus\s*[:.]?\s*(S[íi]|No)/i);

  const trophies = [];
  const seenNames = new Set();

  const contentAreaMatch = html.match(/<article[\s\S]*?<\/article>/i) || html.match(/<main[\s\S]*?<\/main>/i);
  const scopeHtml = contentAreaMatch ? contentAreaMatch[0] : html;

  const headingRegex = /<(h[234])[^>]*>([\s\S]*?)<\/\1>([\s\S]*?)(?=<h[234][^>]*>|<\/article>|<\/main>|$)/gi;
  let m;
  while ((m = headingRegex.exec(scopeHtml)) !== null) {
    const rawHeading = stripTags(m[2]);
    if (!rawHeading || rawHeading.length < 2 || rawHeading.length > 90) continue;
    if (NON_TROPHY_HEADING_RE.test(rawHeading)) continue;
    if (/trofeos\s+perdibles\s+de|trofeos\s+bug\s+de|en\s+amazon|gu[íi]as\s+platino\s+[úu]ltimas/i.test(rawHeading)) continue;

    const blockHtml = m[3] || '';
    const blockText = stripTags(blockHtml);
    if (!blockText || blockText.length < 6) continue;
    // Ignorar widgets de menú o afiliados de Amazon
    if (/gu[íi]as\s+platino\s+[úu]ltimas\s+m[áa]s\s+f[áa]ciles|en\s+amazon$/i.test(blockText.slice(0, 140))) continue;

    const firstChunk = `${rawHeading} ${blockText.slice(0, 120)} ${blockHtml.slice(0, 350)}`.toLowerCase();
    let tier = null;
    if (/\bplatino\b|\bplatinum\b|trofeo[-_ ]platino/.test(firstChunk)) tier = 'platinum';
    else if (/\boro\b|trofeo[-_ ]oro|\bgold\b/.test(firstChunk)) tier = 'gold';
    else if (/\bplata\b|trofeo[-_ ]plata|\bsilver\b/.test(firstChunk)) tier = 'silver';
    else if (/\bbronce\b|trofeo[-_ ]bronce|\bbronze\b/.test(firstChunk)) tier = 'bronze';

    const pMatches = [...blockHtml.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
      .map((pm) => stripTags(pm[1]))
      .filter((t) => t.length >= 4 && !/^(platino|oro|plata|bronce)\s+[\d.,]+(\s+oculto)?$/i.test(t));

    const descText = pMatches[0] || blockText.replace(/^(platino|oro|plata|bronce)\s+[\d.,]+(\s+oculto)?\s*/i, '').slice(0, 260);
    if (!descText || descText.length < 4) continue;

    const imgMatch = blockHtml.match(/<img[^>]+(?:data-src|src)=["'](https?:\/\/[^"']+)["']/i);
    const hasTrophyCue = Boolean(tier || /trofeo|desbloquea|consigue|completa|derrota|obt[ée]n|colecciona/i.test(blockText));
    if (!hasTrophyCue) continue;

    const cleanName = rawHeading.replace(/^(trofeo\s+(de\s+)?(platino|oro|plata|bronce)\s*[:\-–]\s*)/i, '').trim();
    const keyLow = cleanName.toLowerCase();
    if (!cleanName || seenNames.has(keyLow)) continue;
    seenNames.add(keyLow);

    trophies.push({
      id: `psn_${trophies.length + 1}_${slugifyForTrofeosPsn(cleanName).slice(0, 24)}`,
      name: cleanName,
      description: descText.slice(0, 320),
      tier: tier || 'bronze',
      image: imgMatch ? imgMatch[1] : ''
    });
    if (trophies.length >= 65) break;
  }

  // Asegurar que solo el verdadero trofeo Platino tenga tier 'platinum'
  let platSeen = false;
  for (const t of trophies) {
    if (t.tier === 'platinum') {
      if (platSeen) t.tier = 'bronze';
      else platSeen = true;
    }
  }

  return {
    ok: true,
    source: 'trofeospsn.com',
    guideUrl,
    guideTitle,
    roadmapEs,
    platinumData: {
      hours: hoursM ? hoursM[1].trim() : '',
      difficulty: diffM ? diffM[1].trim() : '',
      playthroughs: runsM ? runsM[1].trim() : '',
      psPlus: plusM ? plusM[1].trim() : ''
    },
    counts: {
      platinum: platCnt ? Number(platCnt[1]) : (platSeen ? 1 : 0),
      gold: goldCnt ? Number(goldCnt[1]) : trophies.filter((t) => t.tier === 'gold').length,
      silver: silvCnt ? Number(silvCnt[1]) : trophies.filter((t) => t.tier === 'silver').length,
      bronze: bronCnt ? Number(bronCnt[1]) : trophies.filter((t) => t.tier === 'bronze').length
    },
    hasExplicitCounts: Boolean(platCnt || goldCnt || silvCnt || bronCnt),
    trophies
  };
}

async function handleTrofeosPsnLookup(gameTitle, corsHeaders) {
  const uaHeaders = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
    'Accept': 'text/html,application/json;q=0.9,*/*;q=0.8',
    'Accept-Language': 'es-ES,es;q=0.9'
  };

  try {
    const baseSlug = slugifyForTrofeosPsn(gameTitle);
    const shortSlug = slugifyForTrofeosPsn(gameTitle.split(/[:\-–(]/)[0]);
    const candidateUrls = [];

    if (baseSlug) candidateUrls.push(`https://trofeospsn.com/guia-platino/${baseSlug}/`);
    if (shortSlug && shortSlug !== baseSlug && isStrictTitleMatch(gameTitle, shortSlug)) {
      candidateUrls.push(`https://trofeospsn.com/guia-platino/${shortSlug}/`);
    }

    // Consultar únicamente la REST API oficial de WordPress filtrando ESTRICTAMENTE por coincidencia de título
    // (NUNCA raspar el sidebar de ?s= donde aparecen "Últimas Guías" de otros juegos como Ratchet & Clank)
    try {
      const wpSearchUrl = `https://trofeospsn.com/wp-json/wp/v2/search?search=${encodeURIComponent(gameTitle)}&per_page=8`;
      const sResp = await fetch(wpSearchUrl, { headers: uaHeaders });
      if (sResp.ok) {
        const hits = await sResp.json();
        if (Array.isArray(hits)) {
          for (const h of hits) {
            if (!h || typeof h.url !== 'string' || !h.url.includes('/guia-platino/')) continue;
            // Excluir subpáginas de un solo trofeo (/guia-platino/juego/trofeo/)
            const relPath = h.url.replace(/^https?:\/\/[^/]+\/guia-platino\//i, '').replace(/\/+$/, '');
            if (relPath.includes('/')) continue;

            if (isStrictTitleMatch(gameTitle, h.title || relPath) || isStrictTitleMatch(gameTitle, relPath)) {
              if (!candidateUrls.includes(h.url)) candidateUrls.push(h.url);
            }
          }
        }
      }
    } catch {}

    for (const url of candidateUrls.slice(0, 4)) {
      try {
        const pageResp = await fetch(url, { headers: uaHeaders, redirect: 'follow' });
        if (!pageResp.ok) continue;
        const finalUrl = pageResp.url || url;
        const html = await pageResp.text();
        if (!html || html.length < 1500 || /p[áa]gina no encontrada|error 404/i.test(stripTags(html.slice(0, 2500)))) {
          continue;
        }
        const parsed = parseTrofeosPsnHtml(html, finalUrl);
        // VERIFICACIÓN FINAL OBLIGATORIA: el H1 o slug de la guía descargada debe corresponder al juego pedido
        if (!isStrictTitleMatch(gameTitle, parsed.guideTitle) && !isStrictTitleMatch(gameTitle, finalUrl)) {
          continue;
        }
        if (parsed.hasExplicitCounts || parsed.trophies.length > 0 || parsed.roadmapEs) {
          return jsonResponse(parsed, 200, corsHeaders);
        }
      } catch {}
    }

    return jsonResponse({
      ok: false,
      notFound: true,
      searchUrl: `https://trofeospsn.com/?s=${encodeURIComponent(gameTitle)}`
    }, 200, corsHeaders);
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: String(err),
      searchUrl: `https://trofeospsn.com/?s=${encodeURIComponent(gameTitle)}`
    }, 200, corsHeaders);
  }
}

async function handleEncryptedVault(request, reqUrl, env, corsHeaders) {
  if (!env || !env.GAMESLIST_KV) {
    return jsonResponse({ ok: false, code: 'KV_NOT_BOUND', error: 'Falta vincular GAMESLIST_KV en Bindings.' }, 500, corsHeaders);
  }
  if (!env.SYNC_SECRET || String(env.SYNC_SECRET).trim().length < 6) {
    return jsonResponse({ ok: false, code: 'SECRET_NOT_SET', error: 'Falta SYNC_SECRET en Variables and Secrets.' }, 500, corsHeaders);
  }
  const clientToken = request.headers.get('X-Sync-Token') || '';
  if (!timingSafeEqualStr(clientToken, String(env.SYNC_SECRET).trim())) {
    return jsonResponse({ ok: false, code: 'INVALID_TOKEN', error: 'SYNC_SECRET incorrecto.' }, 401, corsHeaders);
  }

  const targetKey = reqUrl.searchParams.get('backup') === '1' ? VAULT_BACKUP_KEY : VAULT_PRIMARY_KEY;
  if (request.method === 'GET') {
    const rawEnvelope = await env.GAMESLIST_KV.get(targetKey);
    if (!rawEnvelope) return jsonResponse({ ok: true, empty: true, envelope: null }, 200, corsHeaders);
    return jsonResponse({ ok: true, empty: false, envelope: JSON.parse(rawEnvelope) }, 200, corsHeaders);
  }
  if (request.method === 'PUT' || request.method === 'POST') {
    const bodyText = await request.text();
    if (!bodyText || bodyText.length > 24 * 1024 * 1024) {
      return jsonResponse({ ok: false, error: 'Tamaño de bóveda inválido.' }, 413, corsHeaders);
    }
    const parsed = JSON.parse(bodyText);
    if (!parsed || parsed.alg !== 'AES-256-GCM' || !parsed.ct || !parsed.iv || !parsed.salt) {
      return jsonResponse({ ok: false, error: 'Se requiere paquete cifrado AES-256-GCM.' }, 400, corsHeaders);
    }
    const existing = await env.GAMESLIST_KV.get(VAULT_PRIMARY_KEY);
    if (existing) await env.GAMESLIST_KV.put(VAULT_BACKUP_KEY, existing);
    await env.GAMESLIST_KV.put(VAULT_PRIMARY_KEY, JSON.stringify({ ...parsed, serverSavedAt: new Date().toISOString() }));
    return jsonResponse({ ok: true, savedAt: new Date().toISOString(), hadPreviousBackup: Boolean(existing) }, 200, corsHeaders);
  }
  if (request.method === 'DELETE') {
    await env.GAMESLIST_KV.delete(VAULT_PRIMARY_KEY);
    if (reqUrl.searchParams.get('all') === '1') await env.GAMESLIST_KV.delete(VAULT_BACKUP_KEY);
    return jsonResponse({ ok: true, deleted: true }, 200, corsHeaders);
  }
  return jsonResponse({ ok: false, error: 'Método no soportado' }, 405, corsHeaders);
}

async function handleHltbSearch(gameTitle, corsHeaders) {
  try {
    const searchTerms = gameTitle.trim().split(/\s+/).filter(Boolean);
    const payload = {
      searchType: 'games', searchTerms, searchPage: 1, size: 1,
      searchOptions: {
        games: { userId: 0, platform: '', sortCategory: 'popular', rangeCategory: 'main', rangeTime: { min: null, max: null }, gameplay: { perspective: '', flow: '', genre: '', difficulty: '' }, rangeYear: { min: '', max: '' }, modifier: '' },
        users: { sortCategory: 'postcount' }, lists: { sortCategory: 'follows' }, filter: '', sort: 0, randomizer: 0
      },
      useCache: true
    };
    let apiPath = '/api/search';
    try {
      const homeResp = await fetch('https://howlongtobeat.com/', { headers: { 'User-Agent': 'Mozilla/5.0' } });
      const html = await homeResp.text();
      const scriptMatch = html.match(/src="(\/_next\/static\/chunks\/pages\/_app-[^"]+\.js)"/);
      if (scriptMatch) {
        const jsText = await (await fetch(`https://howlongtobeat.com${scriptMatch[1]}`)).text();
        const endpointMatch = jsText.match(/fetch\s*\(\s*["'](\/api\/[a-zA-Z0-9_/]+)["']/);
        if (endpointMatch?.[1]) apiPath = endpointMatch[1];
      }
    } catch {}
    const resp = await fetch(`https://howlongtobeat.com${apiPath}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Origin': 'https://howlongtobeat.com', 'Referer': 'https://howlongtobeat.com/', 'User-Agent': 'Mozilla/5.0' },
      body: JSON.stringify(payload)
    });
    if (!resp.ok) return jsonResponse({ ok: false, status: resp.status }, 200, corsHeaders);
    const hit = (await resp.json())?.data?.[0];
    if (!hit) return jsonResponse({ ok: false, notFound: true }, 200, corsHeaders);
    const toH = (s) => (s && s > 0 ? Math.round((s / 3600) * 10) / 10 : null);
    return jsonResponse({ ok: true, hltbId: hit.game_id, name: hit.game_name, main: toH(hit.comp_main), extra: toH(hit.comp_plus), completionist: toH(hit.comp_100) }, 200, corsHeaders);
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
