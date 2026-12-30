// Offline cache for this app only. Bump VERSION whenever you change a file.
const VERSION = 'glitter-jars-v7';
const FILES = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './rules.js',
  './deal.js',
  './boards.js',
  './worker.js',
  './looks.js',
  './pictures.js',
  './glsl.js',
  './stage.js',
  './scene.js',
  './sound.js',
  './save.js',
  './fonts/mochiy.woff2',
  './fonts/rounded-800.woff2',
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
      keys.filter(k => k.startsWith('glitter-jars-') && k !== VERSION).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' }).then(hit => hit || fetch(e.request)));
});
