// Offline cache for this app only. Bump VERSION whenever you change a file.
const VERSION = 'postcode-par-v33';
const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/fredoka-hebrew-wght-normal-DdnsCkLr.woff2',
  './assets/fredoka-latin-ext-wght-normal-CYrqKuxd.woff2',
  './assets/fredoka-latin-wght-normal-DM6njrJ3.woff2',
  './assets/index-Dkrecno8.js',
  './assets/index-DupcYMmr.css',
  './assets/worker-D5P31SDI.js',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png'
];
// Courses you've played are kept so you can replay them offline.
const DATA = 'postcode-par-data';
const isMapData = url => /\/api\/interpreter|api\.postcodes\.io|api\.open-meteo\.com/.test(url);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k.startsWith('postcode-par-') && k !== VERSION && k !== DATA).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (isMapData(e.request.url)) {
    // network first, then the last copy of that course
    e.respondWith(fetch(e.request).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(DATA).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request).then(hit => hit || Response.error())));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});
