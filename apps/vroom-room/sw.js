// Offline cache for this app only. Bump VERSION whenever you change a file.
const VERSION = 'vroom-room-v24';
const FILES = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './stage.js',
  './places.js',
  './nature.js',
  './post.js',
  './robot.js', './scout.js', './cull.js', './event.js', './ads.js', './setpieces.js', './stunts.js', './rides.js', './beach.js',
  './fx.js',
  './shapes.js',
  './cars.js', './garage.js', './extras.js', './runs.js',
  './levels.js',
  './physics.js',
  './sound.js',
  './bake.js',
  './vendor/three.js',
  './pics/alpine.webp', './pics/canyon.webp', './pics/docks.webp', './pics/city.webp', './pics/snow.webp', './pics/beach.webp', './pics/ads.webp',
  ...'l0 l1 l2 l3 l4 l5 l6 l7 l8 l9 l10 l11 l12 l13 l14 l15 l16 l17 n0 n1 n2 n3 n4 n5 n6 n7 n8 n9 n10 n11 b0 b1 b2 b3 b4 b5 b6 b7 b8 b9 b10 b11 b12 b13 b14 b15 b16 b17 b18 b19 b20 b21 b22 b23 b24'.split(' ').map(k => `./pics/tracks/${k}.webp`),
  './pics/cars/pip.webp', './pics/cars/crumpet.webp', './pics/cars/blaze.webp', './pics/cars/button.webp', './pics/cars/sprinkles.webp', './pics/cars/poppy.webp', './pics/cars/chomp.webp', './pics/cars/apex.webp', './pics/cars/scoop.webp', './pics/cars/jukebox.webp', './pics/cars/stomper.webp', './pics/cars/nightfall.webp', './pics/cars/tempest.webp', './pics/cars/bolt.webp', './pics/cars/monarch.webp', './pics/cars/razor.webp', './pics/cars/comet.webp',
  './fonts/titan-one.woff2',
  './fonts/barlow-condensed-600.woff2', './fonts/barlow-condensed-800-italic.woff2',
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
      keys.filter(k => k.startsWith('vroom-room-') && k !== VERSION).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' }).then(hit => hit || fetch(e.request)));
});
