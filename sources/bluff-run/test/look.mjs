// Screenshots of the table at key moments, for checking the 3D framing.
// node test/look.mjs [dir] [w] [h] [scale]   TABLE=0..8 picks the table, SHOTS=title,map,... picks what to save
import { chromium } from 'playwright-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve('dist'), PORT = 8132 + Math.floor(Math.random() * 300), out = process.argv[2] || '/tmp/bluff-look';
const W = +(process.argv[3] || 390), H = +(process.argv[4] || 844), S = +(process.argv[5] || 1);
const want = process.env.SHOTS?.split(',');
fs.mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => { let p = path.join(root, decodeURIComponent(req.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); res.end(d); }); }).listen(PORT);
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: S, isMobile: true, hasTouch: true });
page.on('pageerror', e => console.log('ERR', e.message));
page.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
const snap = async name => { if (!want || want.includes(name)) await page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 88, timeout: 60000 }); };
try {
  await page.addInitScript(() => {
    localStorage.setItem('bluff-run-learned', '1');
    localStorage.setItem('bluff-run-avatar', JSON.stringify({ species: 'badger', fur: 0, hat: 'cowboy', eyes: 'none', neck: 'kerchief', jacket: 0 }));
    localStorage.setItem('bluff-run-tips', JSON.stringify(Object.fromEntries(['charms', 'tricks', 'spot', 'double', 'boss-dealer', 'boss-double', 'boss-shade', 'tell', 'swear', 'stare', 'route', 'bluffpay'].map(k => [k, 1]))));
  });
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForSelector('#new'); await page.waitForTimeout(500);
  await snap('title');
  await page.click('#new');
  await page.waitForSelector('#sit');
  await page.evaluate(i => { const r = window.__bluff.run; r.index = i; r.hearts = 2; r.rollDoors(); r.bag[1] = { id: 901, type: 'glass' }; r.bag[2] = { id: 902, type: 'split' }; r.bag[3] = { id: 903, type: 'loaded', loadedFace: 6 }; r.charms.push('counter'); r.tricks.push('peek'); r.chips = 30; window.__bluff.map?.(); }, +(process.env.TABLE || 7));
  await page.waitForTimeout(300);
  await snap('map');
  await page.click('#sit');
  await page.waitForSelector('#panel:not([hidden]) #roll', { timeout: 30000 });
  await page.waitForTimeout(400);
  await snap('roll');
  await page.click('#roll');
  await page.waitForSelector('#panel:not([hidden]) #bid', { timeout: 60000 });
  await page.waitForTimeout(900);
  await snap('turn');
  if (await page.$('#liar:not([disabled])')) await page.click('#liar'); else await page.click('#bid');
  await page.waitForSelector('#panel:not([hidden]) .result #next', { timeout: 60000 });
  await page.waitForTimeout(1600);
  await snap('reveal');
} finally { await browser.close(); server.close(); }
