// Calls LIAR as a human at real speed (no ?fast) and checks the next round starts cleanly:
// nothing moves on during the reveal, and the next round's first step appears after "Next round".
// Run: npm run build && node test/liar.e2e.mjs [dice|cards|multi]
import { chromium } from 'playwright-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import assert from 'node:assert/strict';

const mode = process.argv[2] || 'dice';
const root = path.resolve('dist'), PORT = 8136;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const server = http.createServer((req, res) => { let p = path.join(root, decodeURIComponent(req.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); res.end(d); }); }).listen(PORT);
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
const AVATAR = JSON.stringify({ species: 'owl', fur: 0, hat: 'top', eyes: 'specs', neck: 'bowtie', jacket: 1 });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const pages = [];
const until = async (what, fn, ms = 30000) => { const end = Date.now() + ms; for (;;) { const v = await fn(); if (v) return v; if (Date.now() > end) { await dump(what); throw new Error('timed out waiting for ' + what); } await sleep(100); } };
async function dump(what) {
  if (!process.env.SHOTS) return;
  for (const [i, p] of pages.entries()) { await p.screenshot({ path: `${process.env.SHOTS}/liar-${mode}-${i}.png`, timeout: 30000 }).catch(() => {}); console.log(`phone ${i} panel:`, (await p.textContent('#panel').catch(() => '')).replace(/\s+/g, ' ').slice(0, 200)); }
}
const visible = (p, sel) => p.$(sel).then(e => e && e.isVisible()).catch(() => false);
const enabled = (p, sel) => p.$eval(sel, b => !b.disabled && b.offsetParent !== null).catch(() => false);
const round = p => p.evaluate(() => window.__bluff.table?.round || 0);

let shared = null;
// The ?local transport pairs tabs through shared storage, so both "phones" share one browser context.
async function phone(query = '') {
  const ctx = shared || (shared = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }));
  const p = await ctx.newPage(); pages.push(p);
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await p.goto(`http://localhost:${PORT}/${query}`);
  await p.evaluate(a => { localStorage.setItem('bluff-run-avatar', a); localStorage.setItem('bluff-run-learned', '1'); localStorage.setItem('bluff-run-seen-howto', '1'); localStorage.setItem('bluff-run-tips', JSON.stringify({ spot: 1, double: 1, charms: 1, tricks: 1 })); }, AVATAR);
  await p.reload();
  return p;
}

/** Double-tap LIAR, then watch the reveal: the panel must not move on to a new round by itself. */
async function liarAndHold(p, liarSel, nextSel) {
  const r0 = await round(p);
  await p.$eval(liarSel, b => { b.click(); b.click(); });
  await until('the reveal', () => visible(p, nextSel), 30000);
  await sleep(3500); // the old bug: the next round started here, under the reveal
  assert.equal(await round(p), r0, 'still the same round during the reveal');
  assert.ok(await visible(p, nextSel), 'reveal still showing');
  assert.ok(!(await visible(p, '#roll')), 'no Roll button during the reveal');
  return r0;
}

try {
  if (mode === 'dice') {
    const p = await phone();
    await p.click('#new');
    await p.click('#sit', { timeout: 10000 });
    await until('the Roll button', () => visible(p, '#roll'));
    await p.click('#roll');
    // Play until we can call LIAR on someone's bid.
    await until('a bid to call', async () => {
      if (await enabled(p, '#liar')) return true;
      if (await enabled(p, '#bid')) await p.click('#bid').catch(() => {});
      else if (await visible(p, '#panel #next')) await p.click('#next').catch(() => {});   // an AI called first
      else if (await visible(p, '#roll')) await p.click('#roll').catch(() => {});
      return false;
    }, 120000);
    const r0 = await liarAndHold(p, '#liar', '#next');
    const label = await p.textContent('#next');
    await p.click('#next');
    if (/continue/i.test(label)) console.log('table ended on this call; skipping the Roll check');
    else {
      await until('the Roll button after Next round', () => visible(p, '#roll'), 15000);
      assert.equal(await round(p), r0 + 1, 'next round started');
    }
    console.log('dice solo: LIAR → reveal held → Next round → Roll ✓');
  }

  if (mode === 'cards') {
    const p = await phone();
    await p.click('#cards');
    await until('a play to call', async () => {
      if (await enabled(p, '#ccall')) return true;
      if (await enabled(p, '.hand.pick .pcard')) { await p.$eval('.hand.pick .pcard', b => b.click()).catch(() => {}); await p.$eval('#cplay', b => b.click()).catch(() => {}); }
      return false;
    }, 90000);
    const r0 = await liarAndHold(p, '#ccall', '#ready');
    await p.click('#ready');
    await until('the next deal', async () => (await round(p)) === r0 + 1, 30000);
    await until('the next turn panel', async () => (await visible(p, '#cplay')) || /thinking|out/i.test(await p.textContent('#panel')), 30000);
    console.log('card table: LIAR → reveal held → Ready → next deal ✓');
  }

  if (mode === 'multi') {
    const H = await phone('?local'), G = await phone('?local');
    for (const p of [H, G]) { await p.click('#friends'); }
    await H.click('#mp-host'); await G.click('#mp-join');
    await H.waitForFunction(() => window.__bluff.tables.mp?.invite?.text);
    const invite = await H.evaluate(() => window.__bluff.tables.mp.invite.text);
    await G.waitForSelector('#j-paste:not([hidden])');
    await G.fill('#j-paste-text', invite); await G.click('#j-paste-go');
    await G.waitForFunction(() => window.__bluff.tables.mp?.reply?.text);
    const reply = await G.evaluate(() => window.__bluff.tables.mp.reply.text);
    await H.click('#mp-paste-t'); await H.fill('#mp-paste-text', reply); await H.click('#mp-paste-go');
    await until('the emoji check', () => visible(H, '.modal .btn:not(.ghost)'), 30000);
    await H.click('.modal .btn:not(.ghost)'); // "They match"
    await H.waitForFunction(() => window.__bluff.tables.mp.players.size === 2, null, { timeout: 20000 });
    await H.click('#mp-start');
    let caller = null;
    await until('a bid to call', async () => {
      for (const p of [H, G]) {
        if (await enabled(p, '#liar')) { caller = p; return true; }
        if (await enabled(p, '#bid')) await p.$eval('#bid', b => b.click()).catch(() => {});
      }
      return false;
    }, 90000);
    const other = caller === H ? G : H;
    const r0 = await liarAndHold(caller, '#liar', '#ready');
    await until('the other phone’s reveal', () => visible(other, '#ready'), 20000);
    assert.equal(await round(other), r0, 'other phone also held the reveal');
    await caller.click('#ready'); await other.click('#ready');
    for (const p of [H, G]) await until('the next round on both phones', async () => (await round(p)) === r0 + 1, 30000);
    console.log('with friends: LIAR → reveal held on both phones → Ready → next round ✓');
  }
  if (errors.length) console.log(errors);
  assert.deepEqual(errors, []);
} catch (e) { console.log('page errors:', errors); throw e; } finally { await browser.close(); server.close(); }
