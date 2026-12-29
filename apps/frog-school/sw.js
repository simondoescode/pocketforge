// Offline cache for this app only. Bump VERSION whenever you change a file.
const VERSION = 'frog-school-v1';
const FILES = [
  './',
  './index.html',
  './app.js',
  './kit.js',
  './lines.js',
  './art.js',
  './cast.js',
  './frog.js',
  './pictures.js',
  './sound.js',
  './music.js',
  './voice.js',
  './voice.bin',
  './games/bus.js',
  './games/socks.js',
  './games/sounds.js',
  './games/hen.js',
  './games/bridge.js',
  './games/feelings.js',
  './games/garden.js',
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
      keys.filter(k => k.startsWith('frog-school-') && k !== VERSION).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
});
