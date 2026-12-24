// Service worker for the PocketForge hub only.
// Network first so new apps show up straight away; falls back to cache offline.
// Requests inside apps/ are left alone (each app has its own service worker), except the icons the hub shows.
const VERSION = 'pf-hub-v4';
const FILES = [
  './',
  './index.html',
  './apps.json',
  './manifest.webmanifest',
  './assets/logo.svg',
  './assets/icons/icon-180.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k.startsWith('pf-hub-') && k !== VERSION).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  const base = new URL('./', self.registration.scope);
  if (e.request.method !== 'GET' || url.origin !== base.origin) return;
  if (url.pathname.startsWith(base.pathname + 'apps/') && !url.pathname.endsWith('/icons/icon-192.png')) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
