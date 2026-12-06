/* The Box Studios — service worker. Network-first for pages (posts stay fresh),
   stale-while-revalidate for static assets, network-only for media and /api. */
const VERSION = 'box-v1-2026-12-05';
const STATIC_CACHE = 'box-static-' + VERSION;
const PAGE_CACHE = 'box-pages-' + VERSION;
const SHELL = [
  '/',
  '/index.html',
  '/offline.html',
  '/site.webmanifest',
  '/pwa.js',
  '/icon-192.png',
  '/icon-512.png',
  '/favicon.svg',
  '/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((k) => k !== STATIC_CACHE && k !== PAGE_CACHE).map((k) => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  /* Never cache API or admin paths. */
  if (url.pathname.startsWith('/api') || url.pathname.startsWith('/admin')) return;

  /* Media streams stay on the network (range requests, freshness). */
  if (/\.(mp3|mp4|m4a|wav|mov|webm|ogg)$/i.test(url.pathname)) return;

  /* Page navigations: network first, then cache, then the offline page. */
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(PAGE_CACHE).then((cache) => cache.put(req, copy));
        return res;
      }).catch(() => caches.match(req, { ignoreSearch: true })
        .then((hit) => hit || caches.match('/offline.html')))
    );
    return;
  }

  if (url.origin !== self.location.origin &&
      !/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) return;

  /* Static assets: stale-while-revalidate. */
  if (/\.(css|js|png|jpg|jpeg|gif|svg|webp|ico|ttf|otf|woff2?|webmanifest)$/i.test(url.pathname) ||
      /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    event.respondWith(
      caches.match(req, { ignoreSearch: true }).then((hit) => {
        const network = fetch(req).then((res) => {
          if (res && (res.status === 200 || res.type === 'opaque')) {
            const copy = res.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put(req, copy));
          }
          return res;
        }).catch(() => hit);
        return hit || network;
      })
    );
  }
});
