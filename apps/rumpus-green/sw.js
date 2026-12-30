// Offline cache for this app only. Bump VERSION whenever you change a file.
const VERSION = 'rumpus-green-v19';
const FILES = [
  './',
  './index.html',
  './style.css',
  './app.js', './announce.js', './menu.js',
  './stage.js',
  './props.js', './island.js', './giants.js', './light.js', './skies.bin', './sets.js', './towns.js', './townsets.js', './perils.js',
  './chars.js',
  './course.js',
  './holes.js',
  './random.js',
  './sim.js',
  './bot.js',
  './match.js',
  './maths.js',
  './sound.js',
  './music.js',
  './crowd.js',
  './net.js',
  './remote.js',
  './pf-link.js',
  './pf-carry.js',
  './vendor/three.js',
  './vendor/qrcode.mjs',
  './vendor/jsqr.mjs',
  './vendor/peerjs.mjs',
  './fonts/lilita-400.woff2',
  './fonts/nunito-800.woff2',
  './manifest.webmanifest',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './places/pier.webp', './places/bakery.webp', './places/snow.webp', './places/haunt.webp',
  './places/moon.webp', './places/dino.webp', './places/toys.webp', './places/london.webp', './places/zurich.webp', './places/mall.webp', './places/all.webp'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k.startsWith('rumpus-green-') && k !== VERSION).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
});
