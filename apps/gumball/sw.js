// Offline cache for this app only. Bump VERSION whenever you change a file.
const VERSION = 'gumball-v1';
const FILES = [
  './',
  './ads.js',
  './app.js',
  './bake.js',
  './cars.js',
  './fonts/barlow-condensed-600.woff2',
  './fonts/barlow-condensed-800-italic.woff2',
  './fonts/titan-one.woff2',
  './fx.js',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './index.html',
  './manifest.webmanifest',
  './metal.js',
  './models.js',
  './nature.js',
  './pics/ads.webp',
  './places.js',
  './post.js',
  './road.js',
  './shapes.js',
  './sim.js',
  './sound.js',
  './style.css',
  './traffic.bin',
  './vendor/three.js',
  './world.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k.startsWith('gumball-') && k !== VERSION).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' }).then(hit => hit || fetch(e.request)));
});
