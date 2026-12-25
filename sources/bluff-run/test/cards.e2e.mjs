// Plays the solo card table in headless Chrome. Run: npm run build && node test/cards.e2e.mjs [dir]
import { chromium } from 'playwright-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import assert from 'node:assert/strict';
const root = path.resolve('dist'), PORT = 8133, out = process.argv[2] || '/tmp/bluff-cards';
fs.mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const server = http.createServer((req, res) => { let p = path.join(root, decodeURIComponent(req.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); res.end(d); }); }).listen(PORT);
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`http://localhost:${PORT}/?fast`);
  await page.evaluate(() => localStorage.setItem('bluff-run-avatar', JSON.stringify({ species: 'goat', fur: 1, hat: 'bowler', eyes: 'specs', neck: 'scarf', jacket: 2 })));
  await page.reload();
  await page.waitForSelector('#cards'); await page.screenshot({ path: `${out}/title.png` });
  await page.click('#cards');
  let plays = 0, calls = 0, shots = 0, shot = { turn: false, reveal: false };
  for (let step = 0; step < 3000; step++) {
    if (await page.$('#screen:not([hidden]) #done')) { await page.screenshot({ path: `${out}/over.png`, timeout: 90000 }); break; }
    const play = await page.$('#panel:not([hidden]) #cplay');
    if (play) {
      if (!shot.turn) { await page.waitForTimeout(600); await page.screenshot({ path: `${out}/turn.png`, timeout: 90000 }); shot.turn = true; }
      const canCall = await page.$eval('#ccall', b => !b.disabled).catch(() => false);
      const cards = await page.$$('.hand.pick .pcard');
      if (canCall && (Math.random() < 0.35 || !cards.length)) { await page.click('#ccall', { timeout: 8000 }).catch(() => {}); calls++; }
      else if (cards.length) {
        await page.$eval('.hand.pick .pcard', b => b.click()).catch(() => {});
        await page.$eval('#cplay', b => b.click()).catch(() => {}); plays++;
      } else if (canCall) { await page.$eval('#ccall', b => b.click()).catch(() => {}); calls++; }
    }
    if (!shot.reveal && await page.$('#panel:not([hidden]) .result #shotline')) {
      const txt = await page.textContent('#shotline', { timeout: 1000 }).catch(() => '…');
      if (!txt.includes('…')) { await page.screenshot({ path: `${out}/reveal.png`, timeout: 90000 }); shot.reveal = true; shots++; }
    }
    await page.waitForTimeout(60);
  }
  console.log(`card table: ${plays} plays, ${calls} calls; finished: ${!!(await page.$('#screen:not([hidden]) #done'))}`);
  assert.ok(plays + calls > 2, 'played some turns');
  if (errors.length) console.log('page errors:', errors);
  assert.deepEqual(errors, []);
} finally { await browser.close(); server.close(); }
