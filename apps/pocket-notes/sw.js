// Offline cache for this app only. Bump VERSION whenever you change a file.
const VERSION = 'pocket-notes-v17';
// The text reader is big and rarely changes, so it is kept apart and only fetched when it is first used. Bump this if ocr/ changes.
const READER = 'pn-reader-v1';
const FILES = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './fault.js',
  './db.js',
  './remind.js',
  './cards.js',
  './pics.js',
  './zip.js',
  './backup.js',
  './lock.js',
  './ocr.js',
  './pdf.js',
  './scan.js',
  './voice.js',
  './vendor/scanic.mjs',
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

importScripts('./db.js', './remind.js');

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k.startsWith('pocket-notes-') && k !== VERSION || (k.startsWith('pn-reader-') && k !== READER)).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method === 'POST' && new URL(e.request.url).pathname === new URL('./share', self.registration.scope).pathname) return e.respondWith(shared(e.request));
  if (e.request.url.startsWith(new URL('./ocr/', self.registration.scope).href)) return e.respondWith((async () => {
    const c = await caches.open(READER), hit = await c.match(e.request, { ignoreSearch: true }); if (hit) return hit;
    const r = await fetch(e.request); if (r.ok) await c.put(e.request, r.clone()).catch(() => {}); return r;
  })());
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});

// A copy of the app from before an update is keeping the notes from opening. Reload every other copy, which makes them let go.
self.addEventListener('message', e => {
  if (e.data?.free !== 'notes') return;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(all => Promise.all(
    all.filter(c => c.id !== e.source?.id && c.url.startsWith(self.registration.scope)).map(c => c.navigate(c.url).catch(console.error))
  )));
});

/* ---- shared from another app ---- */

// Put it somewhere safe first, then open the app, which makes it a note.
async function shared(request) {
  try {
    const f = await request.formData(), word = k => (typeof f.get(k) === 'string' ? f.get(k).slice(0, 1e5) : '');
    const files = f.getAll('pictures').filter(x => typeof x !== 'string' && x.size);
    await pfDb.within('inbox', 'readwrite', s => s.add({ title: word('title'), text: word('text'), url: word('url'), files }));
    return Response.redirect('./?shared=1', 303);
  } catch (err) { console.error(err); return Response.redirect('./?shared=failed', 303); }
}

/* ---- taps on a reminder ---- */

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
