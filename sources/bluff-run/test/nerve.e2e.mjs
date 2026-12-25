// The parts of v9 a rules test can't see: stare, swear, pause, back button, saving mid-table, daily run, records, shop.
// Run: npm run build && node test/nerve.e2e.mjs [screenshot dir] [w] [h]
import { chromium } from 'playwright-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import assert from 'node:assert/strict';

const root = path.resolve('dist'), PORT = 8500 + Math.floor(Math.random() * 400), out = process.argv[2] || '/tmp/bluff-nerve';
const W = +(process.argv[3] || 390), H = +(process.argv[4] || 844);
fs.mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => { let p = path.join(root, decodeURIComponent(req.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); res.end(d); }); }).listen(PORT);
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true });
  page.setDefaultTimeout(20000);
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const snap = n => page.screenshot({ path: `${out}/${n}.jpg`, type: 'jpeg', quality: 85 });
  await page.addInitScript(() => {
    localStorage.setItem('bluff-run-learned', '1');
    localStorage.setItem('bluff-run-avatar', JSON.stringify({ species: 'fox', fur: 0, hat: 'none', eyes: 'none', neck: 'scarf', jacket: 0 }));
    localStorage.setItem('bluff-run-tips', JSON.stringify(Object.fromEntries(['charms', 'tricks', 'spot', 'double', 'tell', 'swear', 'stare', ...['dealer', 'double', 'shade', 'vane', 'thunder', 'fog'].map(b => 'boss-' + b)].map(k => [k, 1]))));
  });
  await page.goto(`http://localhost:${PORT}/`);
  // Daily run: explains itself, then starts.
  await page.click('#daily'); await page.click('.modal .btn:not(.ghost)'); await page.waitForSelector('#sit');
  assert.ok(await page.evaluate(() => window.__bluff.run.daily));
  await page.click('#quit'); assert.match(await page.textContent('#daily'), /table 1 of 9/);

  // A run at table 2, with a regular rigged to open on a bid they can't back up.
  await page.click('#new'); await page.waitForSelector('#sit');
  await page.evaluate(() => { const b = window.__bluff, r = b.run; r.index = 1; r.rollDoors(); r.notes = { Vex: { gulp: [3, 3], drum: [2, 0] }, Moss: { cup: [1, 0] } }; r.chips = 40; b.map(); });
  await page.waitForSelector('#sit2'); await page.click('#sit2');
  await page.waitForSelector('#roll');
  await page.evaluate(() => { const t = window.__bluff.table; t.turn = t.players.length - 1; }); // the regular right before you opens
  await page.click('#roll');
  await page.waitForSelector('#stare:not([disabled])', { timeout: 25000 });
  await page.waitForTimeout(600); await snap('turn');
  await page.evaluate(() => { const t = window.__bluff.table; t.bids.at(-1).shaky = true; t.crackChance = () => 1; });
  await page.click('#stare'); await page.waitForTimeout(1000); await snap('stare');
  await page.waitForSelector('.msg.read.crack'); assert.equal(await page.evaluate(() => window.__bluff.table.stares), 1);
  assert.ok(await page.$('#stare[disabled]'), 'one stare per bid');
  await page.click('#swear'); assert.ok(await page.$('#swear.on')); await snap('swear');
  const fits = await page.evaluate(() => { const r = document.querySelector('#bid').getBoundingClientRect(); return r.bottom <= innerHeight + 1 && r.top > 0; });
  assert.ok(fits, 'the Bid button is on screen');

  // Tap a regular to see what you know; the back button closes it, then opens the pause menu.
  await page.$eval('.tag', e => e.click()); await page.waitForSelector('.modal'); await snap('regular');
  await page.goBack(); await page.waitForSelector('.modal', { state: 'detached' });
  await page.goBack(); await page.waitForSelector('.modal.stack'); await snap('pause');
  await page.click('.modal .btn >> text=Settings'); await page.click('[data-set="speed"][data-v="quick"]'); await snap('settings'); await page.click('.modal .btn >> text=Done');
  assert.equal(await page.evaluate(() => window.__bluff.opts.speed), 'quick');

  // Swear to the bid, and see it through to the reveal.
  await page.click('#bid'); assert.ok(await page.evaluate(() => window.__bluff.table.bids.some(b => b.by === 'you' && b.swear)));
  for (let i = 0; i < 40 && !await page.$('.result #next'); i++) { const l = await page.$('#liar:not([disabled])'); if (l) await l.click().catch(() => {}); await page.waitForTimeout(400); }
  await page.waitForSelector('.result #next'); await page.waitForTimeout(500); await snap('reveal');
  // Close the game right on the result: the lost die must stay lost.
  const before = await page.evaluate(() => { const b = window.__bluff; return { dice: b.table.players.map(p => p.dice.length), round: b.table.round, chips: b.run.chips, stares: b.table.stares }; });
  await page.reload(); await page.click('#cont');
  await page.waitForSelector('#roll');
  const after = await page.evaluate(() => { const b = window.__bluff; return { dice: b.table.players.map(p => p.dice.length), round: b.table.round - 1, chips: b.run.chips, stares: b.table.stares }; });
  assert.deepEqual(after, before);
  // Save and leave from the pause menu, then carry on again.
  await page.click('#menu'); await page.click('.modal .btn >> text=Save and leave'); await page.waitForSelector('#cont');
  await page.click('#recs'); await page.waitForSelector('.trophies'); await snap('records'); await page.click('#back');
  await page.click('#cont'); await page.waitForSelector('#roll');
  // Win it: payout, shop, a boss's table.
  await page.evaluate(() => { const b = window.__bluff; for (const p of b.table.players) if (!p.human) { p.dice.length = 0; p.out = true; } b.table.over = true; b.table.aborted = false; b.run.status = 'table'; localStorage.setItem('bluff-run-save', JSON.stringify(b.run)); });
  await page.reload(); await page.click('#cont'); await page.waitForSelector('#go:not([hidden])'); await page.click('#go');
  await page.waitForSelector('#reroll'); await snap('shop'); await page.click('#next');
  await page.waitForSelector('#sit'); await snap('boss');
  assert.equal(await page.$('#sit2'), null, 'no choice at a boss');
  await page.goBack(); await page.waitForSelector('#new');

  // Card table: a regular's play can be stared at.
  await page.click('#cards'); await page.waitForSelector('.hand.pick', { timeout: 60000 });
  for (let i = 0; i < 12 && !await page.$('#stare'); i++) {
    if (await page.$('#ready:not([disabled]):not([hidden])')) await page.click('#ready').catch(() => {});
    else if (await page.$('.hand.pick') && !await page.$('.pcard.sel')) { await page.click('.hand.pick .pcard').catch(() => {}); await page.click('#cplay:not([disabled])', { timeout: 1500 }).catch(() => {}); }
    await page.waitForSelector('#stare', { timeout: 6000 }).catch(() => {});
  }
  await page.click('#stare'); await page.waitForSelector('.msg.read.crack, .msg.read.hold'); await page.waitForTimeout(500); await snap('cards');
  assert.equal(await page.$('#stare'), null);
  await page.goBack(); await page.click('.modal .btn.red'); await page.waitForSelector('#new');
  assert.deepEqual(errors, []);
  console.log(`v9 at ${W}x${H}: daily, stare, swear, back button, pause, settings, mid-table save, shop, boss, card stare ✓`);
} finally { await browser.close(); server.close(); }
