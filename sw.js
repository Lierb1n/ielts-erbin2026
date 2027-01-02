const CACHE_NAME = 'ielts7-pwa-6ab35a9886f9';
const CORE_ASSETS = [
  './',
  './index.html',
  './trainer.html',
  './checkin.html',
  './vocab.html',
  './grammar.html',
  './data/checkin-materials.json',
  './data/homework-assignments.json',
  './data/homework-word-dict.json',
  './data/reading-topic-vocab.json',
  './data/synonym-packs.json',
  './data/synonym-dict.json',
  './data/simon-intensive.json',
  './data/cam-listening.json',
  './data/sw-flashcards.json',
  './data/usage-examples.json',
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
  if (url.pathname.endsWith('/sw.js') || url.pathname.includes('/audio/') || url.pathname.endsWith('/listening-mistake-drills.json') || url.pathname.endsWith('/reading-mistake-drills.json')) return;

  const isHtmlRequest =
    event.request.mode === 'navigate' ||
    url.pathname.endsWith('/') ||
    url.pathname.endsWith('.html');

  if (isHtmlRequest) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(event.request, { ignoreSearch: true }).then((cached) => {
          if (cached) {
            return cached;
          }
          return fetch(event.request.url, { cache: 'no-cache', credentials: 'same-origin' })
            .then((res) => {
              if (res && res.ok && res.type === 'basic') {
                cache.put(event.request, res.clone());
                return res;
              }
              return res;
            })
            .catch(() => (event.request.mode === 'navigate' ? cache.match('./trainer.html') : Response.error()));
        })
      )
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
