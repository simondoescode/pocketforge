// Offline cache for this app only. Bump VERSION whenever you change a file.
const VERSION = 'popshot-v23';
const FILES = [
  './',
  './index.html',
  './style.css', './app.js', './age.js', './rules.js', './room.js', './range.bin', './arcade.bin', './desert.bin', './desert.js', './brain.js', './desert.sheet', './skin-plaster.webp', './skin-plaster-n.webp', './skin-stone.webp', './skin-stone-n.webp', './skin-sand.webp', './skin-sand-n.webp', './skin-paving.webp', './skin-paving-n.webp', './skin-planks.webp', './skin-planks-n.webp', './skin-grit.webp', './skin-grit-n.webp', './look.js', './arcade.sheet', './range.sheet', './arcade.js', './signs.js', './solid.js', './gun.js', './guns.js', './pistols.js', './blades.js', './breaks.js', './people.js', './people.bin', './undead.js', './zombies.bin', './horde.js', './zmode.js', './pickups.js', './fx.js', './input.js', './layout.js', './streaks.js', './armoury.js', './duel.js', './net.js', './pf-link.js', './pf-carry.js', './vendor/qrcode.mjs', './vendor/jsqr.mjs', './vendor/peerjs.mjs', './loading.js', './parts.webp', './guns.webp', './loading.webp', './sound.js',
  './vendor/three.js',
  './fonts/barlow-condensed-600.woff2',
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
      keys.filter(k => k.startsWith('popshot-') && k !== VERSION).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});
