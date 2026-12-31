// Offline cache for this app only. Bump VERSION whenever you change a file.
const VERSION = 'eggicorn-v11';
const FILES = [
  './',
  './album.js',
  './app.js',
  './bed.js',
  './body-small.bin',
  './body.bin',
  './brain.js',
  './care.js',
  './duets.js',
  './egg.js',
  './fonts/bagel.woff2',
  './fonts/nunito.woff2',
  './friends.js',
  './fx.js',
  './games.js',
  './ballgame.js',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './index.html',
  './keep.js',
  './light.js',
  './manifest.webmanifest',
  './paint.js',
  './pics.json',
  './play.js',
  './room.js',
  './shapes.js',
  './show.js',
  './sound.js',
  './stage.js',
  './style.css',
  './things.js',
  './unicorn.js',
  './vendor/three.js',
  './voice.js',
  './walk.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k.startsWith('eggicorn-') && k !== VERSION).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
});
