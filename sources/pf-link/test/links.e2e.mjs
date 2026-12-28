// Invite links: for every game, read the host's QR code as a camera app would, open the link it
// holds on a second phone, and check the two phones pair. The second browser has no camera
// permission, so its addresses are masked, as they are on a phone that joins from a link.
// Run from the repo root: node sources/pf-link/test/links.e2e.mjs [screenshot dir]
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import fs from 'node:fs';

process.argv[3] = '8125';
const out = process.argv[2] || '/tmp/link-shots'; process.argv[2] = '.';
const { server } = await import('./serve.mjs');
fs.mkdirSync(out, { recursive: true });
const executablePath = process.env.CHROME || '/usr/bin/google-chrome';
const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const A = await chromium.launch({ executablePath, args: [...args, '--disable-features=WebRtcHideLocalIpsWithMdns'] });
const B = await chromium.launch({ executablePath, args });
const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };

const readQr = (page, sel) => page.evaluate(async sel => {
  const { default: jsQR } = await import('/apps/edge-pong/vendor/jsqr.mjs');
  const c = document.querySelector(sel), d = c.getContext('2d').getImageData(0, 0, c.width, c.height);
  return jsQR(d.data, d.width, d.height)?.data || null;
}, sel);
const qrShown = async (page, sel, not) => {
  for (let i = 0; i < 100; i++) {
    const v = await page.$(sel) && await page.isVisible(sel) && await readQr(page, sel);
    if (v && v !== not) return v;
    await page.waitForTimeout(100);
  }
  throw new Error('No QR code in ' + sel);
};
const GAMES = {
  'edge-pong': {
    host: p => p.click('#b-host'), hostQr: '#h-qr', guestQr: '#j-qr',
    reply: async (p, code) => { if (await p.isHidden('#h-paste')) await p.click('#h-paste-toggle'); await p.fill('#h-paste-text', code); await p.click('#h-paste-go'); },
    paired: p => p.waitForSelector('#s-lobby:not([hidden])')
  },
  broadside: {
    query: '?demo',
    host: async p => { await p.evaluate(() => window.__bs.screen.btns.find(b => b.label === 'TWO PHONES').fn()); await p.click('#n-host'); }, hostQr: '#h-qr', guestQr: '#j-qr',
    reply: async (p, code) => { if (await p.isHidden('#h-paste')) await p.click('#h-paste-toggle'); await p.fill('#h-paste-text', code); await p.click('#h-paste-go'); },
    paired: p => p.waitForFunction(() => [...document.querySelectorAll('.screen')].every(s => s.hidden))
  },
  muehle: {
    host: async p => { await p.evaluate(() => { document.querySelector('[name=rival][value=far]').click(); document.getElementById('form').requestSubmit(); }); await p.click('#hostGame'); },
    hostQr: '#qr', guestQr: '#qr',
    reply: async (p, code) => { await p.click('#showNext'); await p.waitForSelector('#typed:not([hidden])'); await p.fill('#typedCode', code); await p.click('#typedGo'); },
    paired: p => p.waitForFunction(() => document.body.dataset.screen === 'game')
  },
  pith: {
    init: () => localStorage.setItem('pith-v1', JSON.stringify({ look: 'smooth' })),                     // test machines draw slowly
    first: p => p.waitForFunction(() => document.body.dataset.at === 'pair', null, { timeout: 90000 }),   // it prepares its graphics first
    host: async p => { await p.click('[data-go=duel]', { timeout: 90000 }); await p.click('#hostGame'); }, hostQr: '#qr', guestQr: '#qr',
    reply: async (p, code) => { await p.click('#showNext'); await p.waitForSelector('#typed:not([hidden])'); await p.fill('#typedCode', code); await p.click('#typedGo'); },
    paired: p => p.waitForFunction(() => document.body.dataset.at === 'play')
  },
  'peck-and-cover': {
    init: () => localStorage.setItem('peck-and-cover-v1', JSON.stringify({ look: 'smooth' })),
    first: p => p.waitForFunction(() => document.body.dataset.at === 'pair', null, { timeout: 90000 }),
    host: async p => { await p.click('[data-go=duel]', { timeout: 90000 }); await p.click('#hostGame'); }, hostQr: '#qr', guestQr: '#qr',
    reply: async (p, code) => { await p.click('#showNext'); await p.waitForSelector('#typed:not([hidden])'); await p.fill('#typedCode', code); await p.click('#typedGo'); },
    paired: p => p.waitForFunction(() => document.body.dataset.at === 'play')
  },
  gumball: {
    init: () => localStorage.setItem('gumball', JSON.stringify({ look: 'low', learned: 1 })),
    host: async p => { await p.waitForFunction(() => document.body.dataset.screen === 'home', null, { timeout: 90000 }); await p.click('#duel'); await p.click('#hostGame'); }, hostQr: '#qr', guestQr: '#qr',
    reply: async (p, code) => { await p.click('#showNext'); await p.waitForSelector('#typed:not([hidden])'); await p.fill('#typedCode', code); await p.click('#typedGo'); },
    paired: p => p.waitForFunction(() => document.body.dataset.screen === 'lobby')
  },
  'rumpus-green': {
    init: () => localStorage.setItem('rumpus-green', JSON.stringify({ look: 'smooth' })),
    host: async p => { await p.click('#goWifi'); await p.click('#hostGame'); }, hostQr: '#qr', guestQr: '#qr',
    reply: async (p, code) => { await p.click('#showNext'); await p.waitForSelector('#typed:not([hidden])'); await p.fill('#typedCode', code); await p.click('#typedGo'); },
    paired: p => p.waitForFunction(() => document.body.dataset.at === 'setup' && document.querySelectorAll('#people .who:not(.none)').length === 2)
  },
  'bluff-run': {
    look: true, host: async p => { await p.click('#friends'); await p.click('#mp-host'); }, hostQr: '#mp-qr', guestQr: '#j-qr',
    first: p => p.click('#done'),                                    // a new player picks their animal first
    reply: async (p, code) => { if (await p.isHidden('#mp-paste')) await p.click('#mp-paste-t'); await p.fill('#mp-paste-text', code); await p.click('#mp-paste-go'); },
    paired: p => p.waitForFunction(() => window.__bluff.tables.mp?.me)
  }
};
try {
  for (const [slug, g] of Object.entries(GAMES)) {
    if (process.env.ONLY && process.env.ONLY !== slug) continue;
    const errors = [], hc = await A.newContext(phone), gc = await B.newContext(phone);
    const host = await hc.newPage(), guest = await gc.newPage();
    for (const [p, who] of [[host, 'host'], [guest, 'guest']]) p.on('pageerror', e => errors.push(`${who}: ${e.message}`));
    const home = `http://localhost:8125/apps/${slug}/`;
    // No internet, so it takes two scans. one-scan.e2e.mjs covers the rest.
    for (const c of [hc, gc]) await c.addInitScript(() => Object.defineProperty(navigator, 'onLine', { get: () => false }));
    if (g.init) { await hc.addInitScript(g.init); await gc.addInitScript(g.init); }
    if (g.look) await host.addInitScript(() => localStorage.setItem('bluff-run-avatar', JSON.stringify({ species: 'owl', fur: 0, hat: 'top', eyes: 'specs', neck: 'bowtie', jacket: 0 })));
    await host.goto(home + (g.query || '')); await g.host(host);
    const link = await qrShown(host, g.hostQr);
    assert.ok(link.startsWith(home + '#j='), link);
    assert.equal(new URL(link).href, link, 'the link survives a browser untouched');
    await host.locator(g.hostQr).scrollIntoViewIfNeeded(); await host.screenshot({ path: `${out}/${slug}-1-host.png` });

    // The game is already open on the second phone when the link arrives, as an installed app can be.
    await guest.goto(home);
    const reloaded = guest.waitForEvent('load');
    await guest.evaluate(l => { location.href = l; }, link); await reloaded;
    if (g.first) await g.first(guest);
    const first = await qrShown(guest, g.guestQr);
    // Reloading before the host has scanned (for an update, say) joins again with a fresh reply.
    await guest.reload(); if (g.first && await guest.$('#done')) await g.first(guest);
    const reply = await qrShown(guest, g.guestQr, first);
    await guest.screenshot({ path: `${out}/${slug}-2-guest.png` });
    await g.reply(host, reply);
    await Promise.all([g.paired(host), g.paired(guest)]);
    assert.equal(await guest.evaluate(() => location.hash), '', 'a used invite leaves the address');
    assert.deepEqual(errors, []);

    // A damaged link says so and leaves the game usable.
    const bad = await gc.newPage(); await bad.goto(link.slice(0, -40)); if (g.first && await bad.$('#done')) await g.first(bad);
    await bad.waitForFunction(() => /code|camera/i.test(['j-status', 'pairSay'].map(i => document.getElementById(i)?.textContent || '').join('')));
    assert.equal(await bad.evaluate(() => location.hash), '');
    console.log('ok', slug, '| link length', link.length);
    await hc.close(); await gc.close();
  }
  console.log('Invite links passed. Screenshots in', out);
} catch (e) { for (const b of [A, B]) for (const c of b.contexts()) for (const p of c.pages()) await p.screenshot({ path: `${out}/fail-${b === A ? 'host' : 'guest'}.png` }).catch(() => {}); throw e; } finally { await A.close(); await B.close(); server.close(); }
