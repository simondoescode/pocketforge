// Offline cache for this app only. Rebuilt by sources/bluff-run/scripts/forge-pack.mjs.
const VERSION = 'bluff-run-v11';
const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/barlow-condensed-latin-500-normal-BgYH2mbd.woff2',
  './assets/barlow-condensed-latin-500-normal-HIEiP5Ov.woff',
  './assets/barlow-condensed-latin-700-normal-Dmwat-ge.woff',
  './assets/barlow-condensed-latin-700-normal-v1xN8_Wq.woff2',
  './assets/bebas-neue-latin-400-normal-9mHNbWWO.woff2',
  './assets/bebas-neue-latin-400-normal-Bi-ndsyu.woff',
  './assets/index-8RUxGf8p.js',
  './assets/index-BS4z1rZl.css',
  './assets/peerjs-DWAA3EOR.js',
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
      keys.filter(k => k.startsWith('bluff-run-') && k !== VERSION).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});
