// Verified Offline Precache Service Worker for GamesToPlay
const CACHE_NAME = 'gamestoplay-offline-v3';
// Populated at build time by scripts/prerender.mjs with the exact Vite-hashed assets
// and HTML routes for the 20 verified offline games + app shell.
const PRECACHE_URLS = /* __OFFLINE_PRECACHE_MANIFEST__ */ [
  '/',
  '/offline-games',
  '/manifest.json',
  '/favicon.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_URLS.map((url) =>
            cache.add(new Request(url, { cache: 'reload' })).catch(() => undefined)
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Navigation requests: network-first with cached route + root fallback for genuine offline play
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() =>
          caches
            .match(req, { ignoreSearch: true })
            .then((cached) => cached || caches.match(url.pathname, { ignoreSearch: true }))
            .then((cached) => cached || caches.match('/'))
        )
    );
    return;
  }

  // Static JS, CSS, SVG, WebP, font, and JSON assets: cache-first
  if (
    /\.(?:js|css|svg|webp|png|jpg|woff2|json)$/i.test(url.pathname) ||
    url.pathname.startsWith('/assets/')
  ) {
    event.respondWith(
      caches
        .match(req, { ignoreSearch: true })
        .then((cached) => cached || caches.match(url.pathname, { ignoreSearch: true }))
        .then((cached) => {
          // Vite-hashed /assets/* are immutable; return immediately without redundant network fetch
          if (cached && url.pathname.startsWith('/assets/')) {
            return cached;
          }
          if (cached && self.navigator && self.navigator.onLine === false) {
            return cached;
          }
          const networkPromise = fetch(req)
            .then((res) => {
              if (res && res.ok) {
                const copy = res.clone();
                caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
              }
              return res;
            })
            .catch(() => cached);

          return cached || networkPromise;
        })
    );
  }
});
