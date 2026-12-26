// Offline cache for this app only. Bump VERSION whenever you change a file.
const VERSION = 'pizza-snail-v14';
const FILES = [
  './',
  './index.html',
  './game.js',
  './art.js',
  './cast.js',
  './sound.js',
  './music.js',
  './fonts/grandstander-latin-800-normal.woff2',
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
      keys.filter(k => k.startsWith('pizza-snail-') && k !== VERSION).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  // A link with something extra on the end is still the same page.
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: e.request.mode === 'navigate' })).then(hit => hit || fetch(e.request)));
});
