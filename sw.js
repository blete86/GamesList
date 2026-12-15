const APP_CACHE = 'gameslist-pwa-v19';
const IMG_CACHE = 'gameslist-covers-v1';
const MAX_CACHED_IMAGES = 1200;

self.addEventListener('install', (event) => {
  const scopeUrl = self.registration.scope;
  const assets = [
    scopeUrl,
    new URL('./index.html', scopeUrl).href,
    new URL('./manifest.json', scopeUrl).href,
    new URL('./icons/icon.svg', scopeUrl).href
  ];
  event.waitUntil(
    caches.open(APP_CACHE)
      .then((cache) => cache.addAll(assets))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== APP_CACHE && k !== IMG_CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

async function trimImageCache(cache) {
  try {
    const keys = await cache.keys();
    if (keys.length > MAX_CACHED_IMAGES) {
      const toDelete = keys.slice(0, keys.length - MAX_CACHED_IMAGES);
      await Promise.all(toDelete.map((req) => cache.delete(req)));
    }
  } catch {}
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);

  // 1. Archivos propios de la App (HTML, manifest, iconos): Network-First con respaldo Offline inmediato
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(APP_CACHE).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // 2. Portadas, Capturas y Tipografías Externas (SteamGridDB, RAWG, Google Fonts): Cache-First para Modo Offline Real
  const isImageRequest =
    event.request.destination === 'image' ||
    /\.(png|jpe?g|webp|gif|avif|svg)(\?.*)?$/i.test(url.pathname) ||
    /steamgriddb\.com|rawg\.io/i.test(url.hostname);

  const isFontRequest =
    event.request.destination === 'font' ||
    /fonts\.googleapis\.com|fonts\.gstatic\.com/i.test(url.hostname);

  if (isImageRequest || isFontRequest) {
    event.respondWith(
      caches.open(IMG_CACHE).then(async (cache) => {
        const cached = await cache.match(event.request);
        if (cached) return cached;
        try {
          const networkResp = await fetch(event.request);
          // status 200 (CORS) o status 0 (respuesta opaca de imagen externa <img>)
          if (networkResp && (networkResp.status === 200 || networkResp.type === 'opaque')) {
            cache.put(event.request, networkResp.clone()).then(() => trimImageCache(cache));
          }
          return networkResp;
        } catch {
          return cached || Response.error();
        }
      })
    );
  }
});
