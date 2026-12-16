// Packs the PocketForge build: node scripts/forge-pack.mjs <pocketforge repo path> [version]
// Builds with VITE_FORGE=1, copies to apps/postcode-par/, and writes manifest.webmanifest and sw.js.
import { execSync } from 'node:child_process';
import { cpSync, rmSync, readdirSync, statSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const repo = process.argv[2];
const version = process.argv[3] || 'v1';
if (!repo) { console.error('Usage: node scripts/forge-pack.mjs <pocketforge repo path> [version]'); process.exit(1); }
execSync('npx vite build', { stdio: 'inherit', env: { ...process.env, VITE_FORGE: '1' } });
const out = join(repo, 'apps', 'postcode-par');
rmSync(out, { recursive: true, force: true });
cpSync('dist-forge', out, { recursive: true });

const walk = d => readdirSync(d).flatMap(f => statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]);
const files = ['./', './index.html', './manifest.webmanifest',
  ...walk(out).map(f => './' + relative(out, f).split('\\').join('/')).filter(f => !['./index.html', './sw.js', './manifest.webmanifest'].includes(f)).sort()];

writeFileSync(join(out, 'manifest.webmanifest'), JSON.stringify({
  name: 'Postcode Par', short_name: 'Postcode Par', description: 'Golf on your own streets. Any UK postcode becomes a 9-hole model-village course.',
  start_url: './', scope: './', display: 'fullscreen', orientation: 'any', background_color: '#10221a', theme_color: '#10221a',
  icons: [
    { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
}, null, 2) + '\n');

const html = join(out, 'index.html');
writeFileSync(html, readFileSync(html, 'utf8').replace('<link rel="icon"', '<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon"'));

writeFileSync(join(out, 'sw.js'), `// Offline cache for this app only. Bump VERSION whenever you change a file.
const VERSION = 'postcode-par-${version}';
const FILES = [
${files.map(f => `  '${f}'`).join(',\n')}
];
// Courses you've played are kept so you can replay them offline.
const DATA = 'postcode-par-data';
const isMapData = url => /\\/api\\/interpreter|api\\.postcodes\\.io|api\\.open-meteo\\.com/.test(url);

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
`);
console.log(`Packed ${files.length} files into ${out} (cache postcode-par-${version})`);
