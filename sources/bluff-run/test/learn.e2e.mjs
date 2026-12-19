// Plays "Learn to play" at real speed: the coach steps, Moss's scripted moves, the reveal lesson,
// the finish screen, and that the first New run starts with it and Skip goes on to the run.
// Run: npm run build && node test/learn.e2e.mjs [screenshot dir]
import { chromium } from 'playwright-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import assert from 'node:assert/strict';

const root = path.resolve('dist'), PORT = 8137, out = process.argv[2] || '/tmp/bluff-learn';
fs.mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const server = http.createServer((req, res) => { let p = path.join(root, decodeURIComponent(req.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); res.end(d); }); }).listen(PORT);
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
const AVATAR = JSON.stringify({ species: 'owl', fur: 0, hat: 'top', eyes: 'specs', neck: 'bowtie', jacket: 0 });
const coachText = p => p.textContent('#coach .txt').catch(() => '');
let shot = 0;
const snap = (p, name) => p.screenshot({ path: `${out}/${String(++shot).padStart(2, '0')}-${name}.png`, timeout: 60000 }).catch(() => {});
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await p.goto(`http://localhost:${PORT}/`);
  await p.evaluate(a => localStorage.setItem('bluff-run-avatar', a), AVATAR);
  await p.reload();

  // The first New run opens the practice table.
  await p.click('#new');
  await p.waitForSelector('#roll', { timeout: 15000 });
  assert.match(await coachText(p), /Tap Roll/);
  assert.match(await p.textContent('#hud'), /Practice/);
  await p.click('#roll');
  await p.waitForSelector('[data-co="next"]', { timeout: 15000 });
  assert.match(await coachText(p), /your dice/);
  assert.equal(await p.$$eval('#panel .mydice button', b => b.length), 3, 'three dice each');
  await snap(p, 'your-dice');
  await p.click('[data-co="next"]');

  // Round 1: you open; the picker is preset to 3 × 5 and your 5s and the wild 1 light up.
  await p.waitForSelector('#bid:not([disabled])', { timeout: 15000 });
  assert.match(await coachText(p), /under ALL the cups/);
  assert.match(await p.textContent('#bid'), /3 × 5/);
  assert.equal(await p.$$eval('.mydice button.lit', b => b.length), 3);
  assert.ok(!(await p.$('#spot')), 'no SPOT ON while learning');
  await p.click('#bid');
  await p.waitForSelector('#liar:not([disabled])', { timeout: 20000 });
  assert.deepEqual(await p.evaluate(() => { const b = window.__bluff.table.bid; return [b.by, b.count, b.face]; }), ['moss', 4, 5]);
  assert.match(await coachText(p), /Moss bid 4 × 5\. You see two 5s and a 1 \(wild\), so you need 1 more from Moss's three dice\. Liar or raise\?/);
  assert.match(await p.textContent('#strip'), /You\s*3×.*Moss\s*4×/s, 'bid history shows both bids in order');
  await snap(p, 'liar-or-raise');
  await p.click('#liar');
  await p.waitForSelector('#panel .result .lesson', { timeout: 20000 });
  assert.match(await p.textContent('#panel .result'), /You 3 · Moss 1 = 4/);
  assert.match(await p.textContent('.lesson'), /caller loses a die/);
  assert.match(await p.textContent('#hud'), /🎲 2/, 'HUD shows the lost die');
  await snap(p, 'reveal-1');
  await p.click('#next');

  // Round 2: Moss opens with a bluff on 6s; the coach says to call it.
  await p.waitForSelector('#roll', { timeout: 15000 });
  await p.click('#roll');
  await p.waitForSelector('#liar:not([disabled])', { timeout: 20000 });
  assert.match(await coachText(p), /Moss bid 3 × 6.*call LIAR/s);
  assert.match(await p.textContent('#panel .hint'), /Expected on table ~1/);
  await p.click('#liar');
  await p.waitForSelector('#panel .result .lesson', { timeout: 20000 });
  assert.match(await p.textContent('.lesson'), /bidder loses a die/);
  await p.click('#next');

  // Free play to the end of the practice table.
  for (let i = 0; i < 400 && !(await p.$('#screen:not([hidden]) #go')); i++) {
    if (await p.$('#panel:not([hidden]) #roll')) await p.click('#roll').catch(() => {});
    else if (await p.$('#panel .result #next')) await p.click('#next').catch(() => {});
    else if (await p.$('#liar:not([disabled])') && await p.evaluate(() => { const t = window.__bluff.table; return t.bid.count > t.totalDice() / 3; })) await p.click('#liar').catch(() => {});
    else if (await p.$('#bid:not([disabled])')) await p.click('#bid').catch(() => {});
    else if (await p.$('#coach [data-co="ok"]')) await p.click('#coach [data-co="ok"]').catch(() => {});
    await p.waitForTimeout(150);
  }
  await p.waitForSelector('#screen:not([hidden]) #go', { timeout: 30000 });
  assert.match(await p.textContent('#screen'), /READY/);
  assert.match(await p.textContent('#go'), /Start the run/);
  await snap(p, 'ready');
  await p.click('#go');
  await p.waitForSelector('#sit', { timeout: 10000 });
  assert.equal(await p.evaluate(() => window.__bluff.run.hearts), 3, 'no hearts lost while learning');
  assert.equal(await p.evaluate(() => localStorage.getItem('bluff-run-learned')), '1');

  // Replay from the title, then skip: back to the title, and New run no longer starts the tutorial.
  await p.click('#quit');
  await p.click('#learn');
  await p.waitForSelector('#coach [data-co="skip"]', { timeout: 15000 });
  await p.click('#coach [data-co="skip"]');
  await p.waitForSelector('#new', { timeout: 10000 });
  await p.click('#new');
  await p.waitForSelector('#sit', { timeout: 10000 });
  console.log('learn to play: coach steps, scripted rounds, finish, replay and skip ✓');
  if (errors.length) console.log(errors);
  assert.deepEqual(errors, []);
} finally { await browser.close(); server.close(); }
