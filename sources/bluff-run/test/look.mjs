// Screenshots of the table at key moments, for checking the 3D framing. node test/look.mjs [dir] [w] [h]
import { chromium } from 'playwright-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve('dist'), PORT = 8132, out = process.argv[2] || '/tmp/bluff-look';
const W = +(process.argv[3] || 390), H = +(process.argv[4] || 844);
fs.mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => { let p = path.join(root, decodeURIComponent(req.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); res.end(d); }); }).listen(PORT);
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
page.on('pageerror', e => console.log('ERR', e.message));
await page.goto(`http://localhost:${PORT}/`);
await page.click('#new');
await page.evaluate(i => { const r = window.__bluff.run; r.index = i; r.bag[1] = { id: 901, type: 'glass' }; r.bag[2] = { id: 902, type: 'split' }; r.bag[3] = { id: 903, type: 'loaded', loadedFace: 6 }; r.bag[4] = { id: 904, type: 'lead' }; r.charms.push('counter'); }, +(process.env.TABLE || 7));
await page.click('#sit');
await page.waitForSelector('#panel:not([hidden]) #roll', { timeout: 30000 });
await page.waitForTimeout(400);
await page.screenshot({ path: `${out}/roll.png` });
await page.click('#roll');
await page.waitForSelector('#panel:not([hidden]) #bid', { timeout: 60000 });
await page.waitForTimeout(900);
await page.screenshot({ path: `${out}/turn.png` });
const liar = await page.$('#liar:not([disabled])');
if (liar) await liar.click(); else { await page.click('#bid'); }
await page.waitForSelector('#panel:not([hidden]) .result', { timeout: 30000 });
await page.waitForTimeout(1600);
await page.screenshot({ path: `${out}/reveal.png` });
await browser.close(); server.close();
