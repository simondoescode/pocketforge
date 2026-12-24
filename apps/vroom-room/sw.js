// Offline cache for this app only. Bump VERSION whenever you change a file.
const VERSION = 'vroom-room-v10';
const FILES = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './stage.js',
  './places.js',
  './nature.js',
  './post.js',
  './robot.js', './scout.js', './cull.js', './event.js', './setpieces.js', './stunts.js', './beach.js',
  './fx.js',
  './shapes.js',
  './cars.js',
  './levels.js',
  './physics.js',
  './sound.js',
  './vendor/three.js',
  './pics/alpine.webp', './pics/canyon.webp', './pics/docks.webp', './pics/city.webp', './pics/snow.webp', './pics/beach.webp',
  './fonts/titan-one.woff2',
  './fonts/baloo-2-700.woff2',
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
      keys.filter(k => k.startsWith('vroom-room-') && k !== VERSION).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' }).then(hit => hit || fetch(e.request)));
});
