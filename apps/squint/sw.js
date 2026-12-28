// Offline cache for this app only. Bump VERSION whenever you change a file.
const VERSION = 'squint-v2';
const FILES = [
  './',
  './index.html',
  './style.css',
  './app.js', './glow.js', './levels.js', './eye.js', './tracker.js', './sound.js', './ending.js',
  './vendor/vision_bundle.mjs', './vendor/vision_wasm.mjs', './vendor/vision_wasm.gz', './vendor/face.tflite',
  './fonts/chakra-petch-600.woff2', './fonts/chakra-petch-700.woff2',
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
      keys.filter(k => k.startsWith('squint-') && k !== VERSION).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' }).then(hit => hit || fetch(e.request)));
});
