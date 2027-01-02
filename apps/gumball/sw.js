// Offline cache for this app only. Bump VERSION whenever you change a file.
const VERSION = 'gumball-v36';
const FILES = [
  './',
  './ads.js',
  './app.js',
  './bake.js',
  './cars.js',
  './forks.js',
  './fonts/exo-2-700.woff2',
  './fonts/gumball-race.woff2',
  './fonts/titan-one.woff2',
  './fx.js',
  './garage.js',
  './ghost.js',
  './jobs.js',
  './stage.js', './light.js', './title.js', './cuts.js', './cabin.js',
  './pace.js',
  './meter.js', './pilot.js', './stunts.js', './trucks.js', './skies.bin',
  './tricks.js',
  './weather.js', './shop.js', './traffic.js',
  './tutor.js', './race.js', './duel.js', './net.js', './pf-link.js', './pf-carry.js', './vendor/qrcode.mjs', './vendor/jsqr.mjs', './vendor/peerjs.mjs', './machine.js',
  './icons/car-64.png',
  './icons/car-mask-512.png',
  './icons/car-180.png',
  './icons/car-192.png',
  './icons/car-512.png',
  './index.html',
  './manifest.webmanifest',
  './metal.js', './club.js',
  './models.js',
  './nature.js',
  './pics/ads.webp',
  './lookalikes.js', './carbody.js', './kits.js', './plater.js', './words.js', './homecars.js', './pics/cars/birdie.webp', './pics/cars/foreman.webp', './pics/cars/warden.webp', './pics/cars/badger.webp', './pics/cars/picnic.webp', './pics/cars/pounce.webp', './pics/cars/aria.webp', './pics/cars/prowler.webp', './pics/cars/duchess.webp', './pics/cars/mayfair.webp', './pics/cars/gallop.webp', './pics/cars/wasp.webp', './pics/cars/bubbles.webp', './pics/cars/agent.webp', './pics/cars/liberty.webp', './pics/cars/swan.webp', './pics/cars/rosetta.webp', './pics/cars/teardrop.webp', './pics/cars/apex.webp', './pics/cars/blaze.webp', './pics/cars/bolt.webp', './pics/cars/button.webp', './pics/cars/chomp.webp', './pics/cars/comet.webp', './pics/cars/crumpet.webp', './pics/cars/jukebox.webp', './pics/cars/monarch.webp', './pics/cars/nightfall.webp', './pics/cars/pip.webp', './pics/cars/poppy.webp', './pics/cars/razor.webp', './pics/cars/scoop.webp', './pics/cars/sprinkles.webp', './pics/cars/stomper.webp', './pics/cars/tempest.webp',
  './places.js',
  './post.js', './speed.js',
  './road.js',
  './scenery.js',
  './shapes.js',
  './sim.js',
  './sound.js',
  './style.css',
  './traffic.bin',
  './vendor/three.js',
  './world.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k.startsWith('gumball-') && k !== VERSION).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' }).then(hit => hit || fetch(e.request)));
});
