// Offline cache for this app only. Bump VERSION whenever you change a file.
const VERSION = 'wobble-tower-v11';
const FILES = [
  './',
  './app.js',
  './bot.js',
  './faces.js',
  './far.js',
  './finale.js',
  './fonts/bagel.woff2',
  './fonts/nunito.woff2',
  './fun.js',
  './furniture.js',
  './fx.js',
  './hand.js',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './index.html',
  './items.js',
  './look.js',
  './manifest.webmanifest',
  './music.js',
  './net.js',
  './paint.js',
  './party.js',
  './pf-carry.js',
  './pf-link.js',
  './rules.js',
  './scenery.js',
  './sim.js',
  './sound.js',
  './spy.js',
  './stage.js',
  './style.css',
  './tune.js',
  './vendor/jsqr.mjs',
  './vendor/peerjs.mjs',
  './vendor/planck.js',
  './vendor/qrcode.mjs',
  './vendor/three.js',
  './workers.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k.startsWith('wobble-tower-') && k !== VERSION).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
});
