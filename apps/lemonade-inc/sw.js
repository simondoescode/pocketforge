// Offline cache for this app only. Bump VERSION whenever you change a file.
const VERSION = 'lemonade-inc-v5';
const FILES = [
  './',
  './app.mjs',
  './assets/icon.svg',
  './assets/lemonade-inc-icon.webp',
  './assets/lemonade-inc-logo.webp',
  './build.mjs',
  './engine.mjs',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './index.html',
  './manifest.webmanifest',
  './people.mjs',
  './places.mjs',
  './props.mjs',
  './scene.mjs',
  './shaders.mjs',
  './stage.mjs',
  './stand-art.mjs',
  './stand.mjs',
  './style.css',
  './vendor/three.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k.startsWith('lemonade-inc-') && k !== VERSION).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
});
