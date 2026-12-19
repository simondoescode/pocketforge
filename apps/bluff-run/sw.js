// Offline cache for this app only. Rebuilt by sources/bluff-run/scripts/forge-pack.mjs.
const VERSION = 'bluff-run-v1';
const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/index-70YsL-I_.css',
  './assets/index-DAGohJKp.js',
  './assets/pixelify-sans-latin-400-normal-DLrIX9QE.woff2',
  './assets/pixelify-sans-latin-400-normal-JapMNN6Z.woff',
  './assets/pixelify-sans-latin-700-normal-BctWAS0u.woff',
  './assets/pixelify-sans-latin-700-normal-D3Xxx3QE.woff2',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k.startsWith('bluff-run-') && k !== VERSION).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});
