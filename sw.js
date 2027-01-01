/* Teacher Portal PWA Service Worker — Smart Network-First Shell + Permanent AI Model Cache */
const CACHE_NAME = 'tp-portal-pwa-v21';
const MODEL_CACHE = 'tp-face-models-v1';
const CORE_ASSETS = [
  './',
  './index.html',
  './style.css?v=30',
  './app.js?v=34',
  './manifest.webmanifest',
  './icons/icon.svg',
  './lib/qrcode.mjs',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS).catch(() => {})).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME && k !== MODEL_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Never cache Apps Script API or third-party embeds
  if (url.origin !== self.location.origin) return;

  // Permanent Cache-First for heavy AI models, ONNX WASM, and encrypted face DB binaries
  if (
    url.pathname.includes('/models/')
    || url.pathname.includes('/lib/ort/')
    || url.pathname.includes('/lib/face-api')
    || url.pathname.includes('/data/')
  ) {
    event.respondWith(
      caches.open(MODEL_CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res && res.ok) cache.put(req, res.clone());
        return res;
      })
    );
    return;
  }

  // Network-First for teacher cutouts so cleaned cutouts always show immediately
  if (url.pathname.includes('/assets/banners/cutout-')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Stale-While-Revalidate for banners and static icons
  if (url.pathname.includes('/assets/') || url.pathname.includes('/icons/')) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(req);
        const net = fetch(req).then((res) => {
          if (res && res.ok) cache.put(req, res.clone());
          return res;
        }).catch(() => cached);
        return cached || net;
      })
    );
    return;
  }

  // Network-First for HTML / JS / CSS so GitHub Pages updates apply immediately
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
  );
});
