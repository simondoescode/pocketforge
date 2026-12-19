// Plays Bluff Run in headless Chrome on a phone-sized screen and saves screenshots.
// Run: npm run build && node test/play.e2e.mjs [screenshot dir]
import { chromium } from 'playwright-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import assert from 'node:assert/strict';

const root = path.resolve('dist'), PORT = 8131, out = process.argv[2] || '/tmp/bluff-shots';
fs.mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const server = http.createServer((req, res) => { let p = path.join(root, decodeURIComponent(req.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); res.end(d); }); }).listen(PORT);
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
let shot = 0;
const click = (page, sel) => page.click(sel, { timeout: 8000 }).catch(() => {});
const snap = async (page, name) => page.screenshot({ path: `${out}/${String(++shot).padStart(2, '0')}-${name}.png`, timeout: 90000 }).catch(e => console.log('screenshot skipped:', name, e.message.split('\n')[0]));
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`http://localhost:${PORT}/?${process.env.SLOW ? '' : 'fast'}`);
  await page.waitForSelector('#new');
  await page.waitForTimeout(500);
  await snap(page, 'title');
  await page.click('#new');
  await page.waitForSelector('#done', { timeout: 8000 }).catch(e => { console.log('errors so far:', errors); throw e; });
  await page.click('#done', { timeout: 10000 });
  await page.waitForSelector('#sit');
  await snap(page, 'map');
  // Give ourselves charms to see them in action.
  await page.evaluate(() => { const r = window.__bluff.run; r.charms.push('counter', 'cardSharp', 'fidget'); r.tricks.push('peek', 'freeze'); });
  let tables = 0, rounds = 0, sawTurn = false, sawReveal = false, shopSeen = false;
  await click(page, '#sit');
  for (let step = 0; step < 4000 && tables < 2; step++) {
    if (process.env.TRACE && step % 5 === 0) console.log('step', step, rounds, tables, await page.evaluate(() => (document.querySelector('#panel')?.innerText || '').slice(0, 40).replace(/\n/g, ' | ')));
    if (await page.$('#panel:not([hidden]) #bid')) {
      if (!sawTurn) {
        await page.waitForTimeout(700); await snap(page, 'your-turn'); sawTurn = true;
        // Try the tricks and Fidget once.
        await click(page, '[data-t="peek"]'); await page.$eval('#tags .tag.pick', e => e.click()).catch(() => {});
        const known = await page.evaluate(() => window.__bluff.table.known.size);
        assert.ok(known >= 2, 'peek revealed dice');
        if (await page.$('#fidget')) { await click(page, '#fidget'); await click(page, '.mydice button'); }
        await click(page, '[data-t="freeze"]');
        assert.ok(await page.$('.trick.on'), 'freeze armed');
        await snap(page, 'tricks');
      }
      const canLiar = await page.$eval('#liar', b => !b.disabled).catch(() => false);
      const odds = await page.evaluate(() => window.__bluff.table.humanOdds());
      if (canLiar && odds != null && odds < 0.4) await click(page, '#liar');
      else if (await page.$('#panel #pass')) await click(page, '#pass');
      else await click(page, '#bid');
      rounds++;
    } else if (await page.$('#panel:not([hidden]) .result') && !sawReveal) {
      sawReveal = true; await page.waitForTimeout(150); await snap(page, 'reveal');
    } else if (await page.$('#screen:not([hidden]) #reroll')) {
      if (!shopSeen) { await snap(page, 'shop'); shopSeen = true; }
      const buy = await page.$('[data-buy]:not([disabled])');
      if (buy) {
        await buy.click({ timeout: 1500 }).catch(() => {});
        if (await page.$('[data-slot]')) { await click(page, '[data-slot="0"]'); if (await page.$('[data-lf]')) await click(page, '[data-lf="6"]'); }
        await page.waitForTimeout(50);
      }
      await click(page, '#screen #next'); tables++;
    } else if (await page.$('#screen:not([hidden]) #sit')) {
      await click(page, '#sit');
    } else if (await page.$('#screen:not([hidden]) #go:not([hidden])')) {
      const txt = await page.textContent('#screen #go', { timeout: 1000 }).catch(() => '');
      if (/map/i.test(txt)) { tables++; await snap(page, 'busted'); }
      if (/new run|try again/i.test(txt)) { await snap(page, 'end'); break; }
      await click(page, '#screen #go');
    }
    await page.waitForTimeout(40);
  }
  assert.ok(sawTurn, 'reached a human turn'); assert.ok(sawReveal, 'saw a reveal'); assert.ok(rounds > 3, 'played several turns');
  console.log(`played ${rounds} human turns over ${tables} tables; shop seen: ${shopSeen}`);
  assert.deepEqual(errors, []);
} finally { await browser.close(); server.close(); }
