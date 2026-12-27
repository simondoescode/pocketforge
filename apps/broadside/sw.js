// Offline cache for Broadside only. Bump VERSION whenever you change a file
// (and BUILD in game.js and net.js to match, so phones on different versions don't pair).
const VERSION = 'broadside-25';
const FILES = [
  './',
  './index.html',
  './game.js',
  './gfx.js',
  './ships.js',
  './portraits.js',
  './rules.js',
  './ai.js',
  './scenes.js',
  './audio.js',
  './campaign.js',
  './net.js',
  './pf-link.js',
  './pf-carry.js',
  './vendor/qrcode.mjs',
  './vendor/jsqr.mjs',
  './vendor/peerjs.mjs',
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
      keys.filter(k => k.startsWith('broadside-') && k !== VERSION).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});
