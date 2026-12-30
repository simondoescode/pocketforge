// Offline cache for this app only. Bump VERSION whenever you change a file.
const VERSION = 'tagalong-v10';
const FILES = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './ndef.js',
  './radio.js',
  './batch.js',
  './secret.js',
  './art.js',
  './qrcode.mjs',
  './sim.js',
  './fonts/instrument-sans.woff2',
  './fonts/geist-mono.woff2',
  './manifest.webmanifest',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/go-read.png',
  './icons/go-write.png',
  './icons/go-library.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k.startsWith('tagalong-') && k !== VERSION).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});
