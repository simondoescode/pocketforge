// Offline cache for this app only. Bump VERSION whenever you change a file.
const VERSION = 'swarmfall-v10';
const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/chakra-petch-latin-500-normal-BR1ody1F.woff2',
  './assets/chakra-petch-latin-500-normal-CnUQnZ4D.woff',
  './assets/chakra-petch-latin-700-normal-CnDBPjkL.woff2',
  './assets/chakra-petch-latin-700-normal-D1s_c2du.woff',
  './assets/index-B-cjpp8E.css',
  './assets/index-DOxdjz9R.js',
  './assets/inter-latin-400-normal-C38fXH4l.woff2',
  './assets/inter-latin-400-normal-CyCys3Eg.woff',
  './assets/inter-latin-600-normal-CiBQ2DWP.woff',
  './assets/inter-latin-600-normal-LgqL8muc.woff2',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png'
];
// Towns you've loaded are kept so you can replay them offline.
const DATA = 'swarmfall-data';
const isMapData = url => /\/api\/interpreter|nominatim\.openstreetmap\.org/.test(url);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k.startsWith('swarmfall-') && k !== VERSION && k !== DATA).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (isMapData(e.request.url)) {
    // network first, then the last copy of that town
    e.respondWith(fetch(e.request).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(DATA).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request).then(hit => hit || Response.error())));
    return;
  }
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
});
