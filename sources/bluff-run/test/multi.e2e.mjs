// Two "phones" (tabs) pair through the lobby with the tab transport and play a full game.
// Run: npm run build && node test/multi.e2e.mjs [dice|cards] [dir]
import { chromium } from 'playwright-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import assert from 'node:assert/strict';
const mode = process.argv[2] || 'dice', out = process.argv[3] || '/tmp/bluff-multi';
const root = path.resolve('dist'), PORT = 8134;
fs.mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const server = http.createServer((req, res) => { let p = path.join(root, decodeURIComponent(req.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); res.end(d); }); }).listen(PORT);
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
const safe = p => p.catch(() => null);
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const [H, G] = [await ctx.newPage(), await ctx.newPage()];
  for (const [p, who] of [[H, 'host'], [G, 'guest']]) {
    p.on('pageerror', e => errors.push(`${who}: ${e.message}`));
    p.on('console', m => { if (m.type() === 'error') errors.push(`${who}: ${m.text()}`); if (process.env.TRACE && !/GL Driver|THREE/.test(m.text())) console.log(who, m.type(), m.text()); });
    await p.goto(`http://localhost:${PORT}/?local&fast`);
  }
  await H.evaluate(() => localStorage.setItem('bluff-run-avatar', JSON.stringify({ species: 'owl', fur: 0, hat: 'top', eyes: 'specs', neck: 'bowtie', jacket: 0 })));
  for (const p of [H, G]) { await p.reload(); await p.waitForSelector('#friends'); await p.click('#friends'); }
  await H.click('#mp-host'); await G.click('#mp-join');
  if (mode === 'cards') await H.click('[data-mode="cards"]');
  await H.waitForFunction(() => window.__bluff.tables.mp?.invite?.text);
  const invite = await H.evaluate(() => window.__bluff.tables.mp.invite.text);
  await G.waitForSelector('#j-paste:not([hidden])');
  await G.fill('#j-paste-text', invite); await G.click('#j-paste-go');
  await G.waitForFunction(() => window.__bluff.tables.mp?.reply?.text);
  const reply = await G.evaluate(() => window.__bluff.tables.mp.reply.text);
  await H.click('#mp-paste-t'); await H.fill('#mp-paste-text', reply); await H.click('#mp-paste-go');
  await H.waitForTimeout(3000);
  if (process.env.TRACE) { console.log('host status:', await H.evaluate(() => document.querySelector('#mp-status')?.textContent + ' | players ' + window.__bluff.tables.mp.players.size + ' | links ' + window.__bluff.tables.mp.room.links.size + ' | modal ' + !!document.querySelector('.modal'))); console.log('guest:', await G.evaluate(() => document.querySelector('#j-status')?.textContent + ' | check ' + !document.querySelector('#j-check')?.hidden + ' | me ' + window.__bluff.tables.mp.me)); }
  await H.waitForFunction(() => window.__bluff.tables.mp.players.size === 2, null, { timeout: 15000 });
  await H.screenshot({ path: `${out}/lobby-host.png` });
  await G.screenshot({ path: `${out}/lobby-guest.png` });
  await H.click('#mp-start');
  await G.waitForSelector('#panel:not([hidden])', { timeout: 20000 });
  const acted = { H: 0, G: 0 }, shots = { H: false, G: false };
  for (let step = 0; step < 4000; step++) {
    let done = 0;
    for (const [p, k] of [[H, 'H'], [G, 'G']]) {
      if (await p.$('#screen:not([hidden]) #done')) { done++; continue; }
      if (mode === 'dice' && await p.$('#panel:not([hidden]) #bid')) {
        if (!shots[k]) { await safe(p.screenshot({ path: `${out}/turn-${k}.png`, timeout: 60000 })); shots[k] = true; }
        const canLiar = await safe(p.$eval('#liar', b => !b.disabled));
        const big = await safe(p.evaluate(() => { const t = window.__bluff.table; return t.bid && t.bid.count > t.totalDice() / 3; }));
        await safe(p.$eval(canLiar && big ? '#liar' : '#bid', b => b.click()));
        acted[k]++;
      }
      if (mode === 'cards' && await p.$('#panel:not([hidden]) #cplay')) {
        if (!shots[k]) { await safe(p.screenshot({ path: `${out}/turn-${k}.png`, timeout: 60000 })); shots[k] = true; }
        const canCall = await safe(p.$eval('#ccall', b => !b.disabled));
        const has = await p.$('.hand.pick .pcard');
        if (canCall && (Math.random() < .4 || !has)) await safe(p.$eval('#ccall', b => b.click()));
        else if (has) { await safe(p.$eval('.hand.pick .pcard', b => b.click())); await safe(p.$eval('#cplay', b => b.click())); }
        acted[k]++;
      }
    }
    if (done === 2) break;
    await H.waitForTimeout(80);
  }
  const winH = await safe(H.textContent('#screen h2')), winG = await safe(G.textContent('#screen h2'));
  await safe(H.screenshot({ path: `${out}/over-H.png`, timeout: 60000 }));
  console.log(`${mode}: host acted ${acted.H}, guest acted ${acted.G}; host sees "${winH}", guest sees "${winG}"`);
  assert.ok(acted.H > 0 && acted.G > 0, 'both phones took turns');
  assert.ok(winH && winG, 'both phones reached the end');
  if (errors.length) console.log(errors);
  assert.deepEqual(errors, []);
} finally { await browser.close(); server.close(); }
