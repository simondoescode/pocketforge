// Offline cache for this app only. Bump VERSION whenever you change a file
// (and BUILD in app.js to match, so phones on different versions don't pair).
const VERSION = 'edge-pong-10';
const FILES = [
  './',
  './index.html',
  './app.js',
  './pf-link.js',
  './pf-carry.js',
  './vendor/qrcode.mjs',
  './vendor/jsqr.mjs',
  './vendor/peerjs.mjs',
  './manifest.webmanifest',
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
      keys.filter(k => k.startsWith('edge-pong-') && k !== VERSION).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});
