// Offline cache for this app only. Bump VERSION whenever you change a file.
const VERSION = 'lemonade-inc-v21';
const FILES = [
  './',
  './app.mjs',
  './assets/figtree.woff2',
  './assets/icon.svg',
  './assets/icons.png',
  './assets/lemonade-inc-icon.webp',
  './assets/place-beach.webp',
  './assets/place-downtown.webp',
  './assets/place-fair.webp',
  './assets/place-mall.webp',
  './assets/place-park.webp',
  './assets/place-shop.webp',
  './assets/place-station.webp',
  './assets/place-suburbs.webp',
  './build.mjs',
  './engine.mjs',
  './goals.mjs',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons.mjs',
  './index.html',
  './juice.mjs',
  './life.mjs',
  './manifest.webmanifest',
  './online.mjs',
  './people.mjs',
  './places.mjs',
  './props.mjs',
  './scene.mjs',
  './shaders.mjs',
  './sound.mjs',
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
