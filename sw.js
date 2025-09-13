/* Field Notes PWA SW (Pages-safe) */
const CACHE = 'fnpwa-v2.1-' + (self.registration.scope || './');

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll([
      './',
      './index.html',
      './manifest.webmanifest'
    ])).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('fnpwa-v2.1-') && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

// App Shell-style: serve from cache then network, cache GET successes
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);

  if (req.method !== 'GET') return;
  if (url.origin !== location.origin) return;

  // Navigation fallback to index.html
  if (req.mode === 'navigate') {
    e.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        const hit = await cache.match('./index.html');
        const net = fetch(req).catch(() => null);
        return hit || net || Response.error();
      })()
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(net => {
      if (net.ok) {
        const clone = net.clone();
        caches.open(CACHE).then(c => c.put(req, clone));
      }
      return net;
    }).catch(() => caches.match('./index.html')))
  );
});
