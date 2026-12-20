const CACHE_NAME = 'df-mobile-hub-v2';
const ASSETS = ['./', './index.html', './manifest.json', './icons/icon192.png', './icons/icon512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.url.includes('builds_live.json') || e.request.url.includes('reddit.com')) {
    e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
    return;
  }
  e.respondWith(
    caches.match(e.request).then((cached) => cached || fetch(e.request).catch(() => caches.match('./index.html')))
  );
});

// Android Chrome Periodic Background Sync (hourly meta refresh)
self.addEventListener('periodicsync', (e) => {
  if (e.tag === 'df-hourly-meta') {
    e.waitUntil(
      fetch('./builds_live.json?t=' + Date.now()).then(async (res) => {
        if (res.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put('./builds_live.json', res.clone());
        }
      }).catch(() => {})
    );
  }
});
