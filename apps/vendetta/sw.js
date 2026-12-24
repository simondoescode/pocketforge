// Offline cache for this app only. Bump VERSION whenever you change a file.
const VERSION = 'vendetta-v2';
const FILES = [
  './',
  './index.html',
  './style.css',
  './items.js',
  './app.js',
  './manifest.webmanifest',
  './fonts/bowlby.woff2',
  './fonts/vt323.woff2',
  './fonts/karla-500.woff2',
  './fonts/karla-700.woff2',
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
      keys.filter(k => k.startsWith('vendetta-') && k !== VERSION).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});
