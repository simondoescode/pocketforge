// Offline cache for this app only. Bump VERSION whenever you change a file.
const VERSION = 'dibs-v6';
const FILES = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './check.js',
  './data.js',
  './words.js',
  './four.js',
  './similar.bin.gz',
  './WORDS-LICENCE.txt',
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
      keys.filter(k => k.startsWith('dibs-') && k !== VERSION).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (!e.request.url.startsWith(self.registration.scope)) return;   // lookups always go to the network
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
});
