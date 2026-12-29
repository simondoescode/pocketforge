// Offline cache for this app only. Bump VERSION whenever you change a file.
const VERSION = 'peck-and-cover-v4';
const FILES = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './stage.js',
  './land.js',
  './rules.js',
  './rig.js',
  './sound.js',
  './awards.js',
  './net.js',
  './pf-link.js',
  './pf-carry.js',
  './models.bin.gz',
  './vendor/three.js',
  './vendor/qrcode.mjs',
  './vendor/jsqr.mjs',
  './vendor/peerjs.mjs',
  './fonts/caprasimo.woff2',
  './fonts/gabarito-600.woff2',
  './fonts/gabarito-800.woff2',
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
      keys.filter(k => k.startsWith('peck-and-cover-') && k !== VERSION).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
});
