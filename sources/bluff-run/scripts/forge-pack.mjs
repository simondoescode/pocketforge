// Packs the PocketForge build: node scripts/forge-pack.mjs <pocketforge repo path> [version]
// Builds with Vite, copies to apps/bluff-run/, and writes manifest.webmanifest and sw.js.
import { execSync } from 'node:child_process';
import { cpSync, rmSync, readdirSync, statSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const repo = process.argv[2];
const version = process.argv[3] || 'v1';
if (!repo) { console.error('Usage: node scripts/forge-pack.mjs <pocketforge repo path> [version]'); process.exit(1); }
execSync('npx vite build', { stdio: 'inherit' });
const out = join(repo, 'apps', 'bluff-run');
rmSync(out, { recursive: true, force: true });
cpSync('dist', out, { recursive: true });

const walk = d => readdirSync(d).flatMap(f => statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]);
const files = ['./', './index.html', './manifest.webmanifest',
  ...walk(out).map(f => './' + relative(out, f).split('\\').join('/')).filter(f => !['./index.html', './sw.js', './manifest.webmanifest'].includes(f)).sort()];

writeFileSync(join(out, 'manifest.webmanifest'), JSON.stringify({
  name: 'Bluff Run', short_name: 'Bluff Run', description: 'Liar’s dice as a roguelike: read the regulars, bluff through nine tables and build up special dice, charms and tricks.',
  start_url: './', scope: './', display: 'fullscreen', orientation: 'any', background_color: '#0d0a12', theme_color: '#0d0a12',
  icons: [
    { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
  ]
}, null, 2) + '\n');

const html = join(out, 'index.html');
writeFileSync(html, readFileSync(html, 'utf8').replace('<link rel="icon"', '<link rel="manifest" href="manifest.webmanifest">\n  <link rel="icon"'));

writeFileSync(join(out, 'sw.js'), `// Offline cache for this app only. Rebuilt by sources/bluff-run/scripts/forge-pack.mjs.
const VERSION = 'bluff-run-${version}';
const FILES = [
${files.map(f => `  '${f}'`).join(',\n')}
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k.startsWith('bluff-run-') && k !== VERSION).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});
`);
console.log('Packed', files.length, 'files into', out, 'as', version);
