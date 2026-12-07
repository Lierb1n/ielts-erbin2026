const CACHE_NAME = 'ielts7-pwa-1b7232a9d985';
const CORE_ASSETS = [
  './',
  './index.html',
  './trainer.html',
  './checkin.html',
  './vocab.html',
  './grammar.html',
  './manifest.json',
  './favicon.png',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png',
  './icon-512-maskable.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        CORE_ASSETS.map((asset) =>
          fetch(asset, { cache: 'no-cache', credentials: 'same-origin' }).then((res) => {
            if (!res || !res.ok) throw new Error('Pre-cache failed: ' + asset);
            return cache.put(asset, res);
          })
        )
      )
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith('ielts7-pwa-') && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  if (event.request.headers.has('range')) return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/sw.js') || url.pathname.includes('/audio/')) return;

  const isHtmlRequest =
    event.request.mode === 'navigate' ||
    url.pathname.endsWith('/') ||
    url.pathname.endsWith('.html');

  if (isHtmlRequest) {
    event.respondWith(
      caches.match(event.request, { ignoreSearch: true }).then((cached) => {
        const networkFetch = fetch(event.request.url, { cache: 'no-cache', credentials: 'same-origin' })
          .then((res) => {
            if (res && res.ok && res.type === 'basic') {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
              return res;
            }
            return null;
          })
          .catch(() => null);

        if (cached) {
          event.waitUntil(networkFetch.catch(() => {}));
          const timeout = new Promise((resolve) => setTimeout(() => resolve(null), 3500));
          return Promise.race([networkFetch, timeout]).then((res) => res || cached);
        }

        return networkFetch.then((res) => {
          if (res) return res;
          if (event.request.mode === 'navigate') {
            return caches.match('./trainer.html');
          }
          return Response.error();
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((res) => {
          if (res && res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return res;
        })
        .catch(() => null);

      if (cached) {
        event.waitUntil(networkFetch.catch(() => {}));
        return cached;
      }

      return networkFetch.then((res) => res || Response.error());
    })
  );
});
