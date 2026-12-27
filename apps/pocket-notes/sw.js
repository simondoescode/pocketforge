// Offline cache for this app only. Bump VERSION whenever you change a file.
const VERSION = 'pocket-notes-v3';
const FILES = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './remind.js',
  './store.js',
  './link.js',
  './editor.js',
  './md.js',
  './vendor/editor.mjs',
  './vendor/peerjs.mjs',
  './vendor/qrcode.mjs',
  './vendor/jsqr.mjs',
  './manifest.webmanifest',
  './icons/badge.png',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

importScripts('./remind.js');

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k.startsWith('pocket-notes-') && k !== VERSION).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});

/* ---- reminders, which arrive here even when the app is closed ---- */

self.addEventListener('push', e => e.waitUntil(pfRemind.pushed(self.registration)));

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const id = e.notification.data?.id;
  if (id && e.action) return e.waitUntil(pfRemind.act(id, e.action));
  e.waitUntil((async () => {
    const open = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter(c => c.url.startsWith(self.registration.scope));
    if (open[0]) { await open[0].focus().catch(() => {}); open[0].postMessage({ open: id }); }
    else await self.clients.openWindow('./' + (id ? '?note=' + id : ''));
  })());
});

self.addEventListener('pushsubscriptionchange', e => e.waitUntil((async () => {
  const key = await pfRemind.get('key'); if (!key) return;
  const sub = await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  await pfRemind.set('sub', sub.endpoint); await pfRemind.sync();
})()));
