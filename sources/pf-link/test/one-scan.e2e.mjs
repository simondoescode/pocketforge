// Edge Pong's two ways to pair, on two phone-sized pages with real WebRTC and masked addresses:
// one scan with the reply carried by a PeerJS server, and two scans with no internet, where the
// host's front camera (a fake one here) reads the reply.
// Run from the repo root: node sources/pf-link/test/one-scan.e2e.mjs [screenshot dir]   (needs playwright-core and peer)
// ONLY=<slug> tests one game. PLAIN=1 turns address masking off, which Pith needs on a computer without a graphics card.
import { chromium } from 'playwright-core';
import { PeerServer } from 'peer';
import assert from 'node:assert/strict';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';

const root = path.resolve('.'), PORT = 8125, BROKER = 8126, out = process.argv[2] || '/tmp/one-scan-shots';
fs.mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css' };
http.createServer((q, s) => { let p = path.join(root, q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { s.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); }).listen(PORT);
PeerServer({ port: BROKER, host: '127.0.0.1', path: '/' });
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', ...(process.env.PLAIN ? ['--disable-features=WebRtcHideLocalIpsWithMdns'] : [])] });
const errors = [], ONLY = process.env.ONLY, phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' };
const base = (b, slug = 'edge-pong') => `http://localhost:${PORT}/apps/${slug}/?broker=${b}`;
async function page(who, url, camera, init) {
  const p = await (await browser.newContext(phone)).newPage();
  p.on('pageerror', e => errors.push(who + ': ' + e.message));
  // A camera that sees whatever picture the test holds up to it, and counts how often it's asked for.
  await p.addInitScript(on => {
    window.asked = 0; const cv = document.createElement('canvas'); cv.width = 640; cv.height = 480; window.holdUp = src => new Promise(r => { const i = new Image(); i.onload = () => { const c = cv.getContext('2d'); c.fillStyle = '#888'; c.fillRect(0, 0, 640, 480); c.drawImage(i, 110, 30, 420, 420); r(); }; i.src = src; });
    navigator.mediaDevices.getUserMedia = async () => { window.asked++; if (!on) throw new Error('no camera'); const c = cv.getContext('2d'); setInterval(() => c.fillRect(0, 0, 1, 1), 100); return cv.captureStream(10); };
  }, !!camera);
  if (init) await p.addInitScript(init);
  await p.goto(url); return p;
}
const lobby = p => p.waitForSelector('#s-lobby:not([hidden])', { timeout: 20000 });
const invite = async p => { await p.click('#b-host'); await p.waitForSelector('#h-invite:not([hidden])', { timeout: 20000 }); return (await p.evaluate(() => window.__edgePong.invite.qr)).split('#')[1]; };

async function online() {
  const host = await page('host', base(BROKER)), code = await invite(host);
  await host.screenshot({ path: out + '/1-host-online.png' });
  const t = Date.now(), guest = await page('guest', base(BROKER) + '#' + code);
  await host.waitForSelector('#h-confirm:not([hidden])', { timeout: 15000 }); await guest.waitForSelector('#j-confirm:not([hidden])');
  console.log('ok one scan: host asked to let them in after', Date.now() - t, 'ms');
  assert.ok(await guest.isHidden('#j-reply'), 'no reply code shown');
  assert.equal(await host.textContent('#h-emoji'), await guest.textContent('#j-emoji'));
  await host.screenshot({ path: out + '/2-host-admit.png' }); await guest.screenshot({ path: out + '/3-guest-waiting.png' });
  await host.click('#h-yes'); await lobby(host); await lobby(guest); await host.screenshot({ path: out + '/4-lobby.png' });
  assert.equal((await host.evaluate(() => window.asked)) + (await guest.evaluate(() => window.asked)), 0);
  await host.click('#l-start'); await guest.waitForSelector('#game:not([hidden])');
  console.log('ok game starts, and no camera permission was asked for');
}
async function notNow() {
  const host = await page('host', base(BROKER)), code = await invite(host), guest = await page('guest', base(BROKER) + '#' + code);
  await host.waitForSelector('#h-confirm:not([hidden])', { timeout: 15000 }); await host.click('#h-no');
  await guest.waitForFunction(() => /didn’t let you in/.test(document.querySelector('#j-status').textContent));
  await host.waitForSelector('#h-invite:not([hidden])'); assert.notEqual((await host.evaluate(() => window.__edgePong.invite.qr)).split('#')[1], code);
  console.log('ok "Not now" turns them away and makes a fresh code');
}
async function offline() {
  const host = await page('host', base(9), true), code = await invite(host);
  await host.waitForSelector('#h-scanner:not([hidden])'); await host.waitForTimeout(400); await host.screenshot({ path: out + '/5-host-offline.png' });
  const guest = await page('guest', base(9) + '#' + code);
  await guest.waitForSelector('#j-reply:not([hidden])', { timeout: 10000 }); await guest.screenshot({ path: out + '/6-guest-reply.png' });
  await host.evaluate(src => window.holdUp(src), await guest.evaluate(() => document.querySelector('#j-qr').toDataURL()));
  await lobby(host); await lobby(guest);
  console.log('ok no internet: front camera reads the reply, straight to the lobby with no taps');
}
async function mixed() {
  const host = await page('host', base(BROKER), true), code = await invite(host), guest = await page('guest', base(9) + '#' + code);
  await guest.waitForSelector('#j-reply:not([hidden])', { timeout: 10000 });
  await host.click('#h-scan'); await host.waitForSelector('#h-scanner:not([hidden])');
  await host.evaluate(src => window.holdUp(src), await guest.evaluate(() => document.querySelector('#j-qr').toDataURL()));
  await lobby(host); await lobby(guest);
  console.log('ok only the host has internet: scanning their code still works');
}
// Every other game: join with one scan, then again with no internet.
const pairUi = { qr: '#qr', shown: '#pair-show:not([hidden])', yes: '#matchYes', guestQr: '#qr', guestShown: '#pair-show:not([hidden])', peek: '#peek:not([hidden])' };
const avatar = () => localStorage.setItem('bluff-run-avatar', JSON.stringify({ species: 'owl', fur: 0, hat: 'top', eyes: 'specs', neck: 'bowtie', jacket: 0 }));
const GAMES = {
  muehle: { ...pairUi, host: async p => { await p.evaluate(() => { document.querySelector('[name=rival][value=far]').click(); document.getElementById('form').requestSubmit(); }); await p.click('#hostGame'); }, paired: p => p.waitForFunction(() => document.body.dataset.screen === 'game') },
  pith: { ...pairUi, init: () => localStorage.setItem('pith-v1', JSON.stringify({ look: 'smooth' })), host: async p => { await p.click('[data-go=duel]', { timeout: 90000 }); await p.click('#hostGame'); }, paired: p => p.waitForFunction(() => document.body.dataset.at === 'play', null, { timeout: 60000 }) },
  'peck-and-cover': { ...pairUi, init: () => localStorage.setItem('peck-and-cover-v1', JSON.stringify({ look: 'smooth' })), host: async p => { await p.click('[data-go=duel]', { timeout: 90000 }); await p.click('#hostGame'); }, paired: p => p.waitForFunction(() => document.body.dataset.at === 'play', null, { timeout: 60000 }) },
  gumball: { ...pairUi, init: () => localStorage.setItem('gumball', JSON.stringify({ look: 'low', learned: 1 })), host: async p => { await p.waitForFunction(() => document.body.dataset.screen === 'home', null, { timeout: 90000 }); await p.click('#duel'); await p.click('#hostGame'); }, paired: p => p.waitForFunction(() => document.body.dataset.screen === 'lobby', null, { timeout: 60000 }) },
  'rumpus-green': { ...pairUi, init: () => localStorage.setItem('rumpus-green', JSON.stringify({ look: 'smooth' })), host: async p => { await p.click('#goWifi'); await p.click('#hostGame'); }, paired: p => p.waitForFunction(() => document.body.dataset.at === 'setup' && document.querySelectorAll('#people .who:not(.none)').length === 2) },
  'wobble-tower': { ...pairUi, host: async p => { await p.click('#goTogether'); await p.click('#hostGame'); }, paired: p => p.waitForFunction(() => document.body.dataset.at === 'lobby') },
  broadside: { host: async p => { await p.evaluate(() => window.__bs.screen.btns.find(b => b.label === 'TWO PHONES').fn()); await p.click('#n-host'); }, query: '&demo', qr: '#h-qr', shown: '#h-invite:not([hidden])', yes: '#h-yes', guestQr: '#j-qr', guestShown: '#j-reply:not([hidden])', peek: '#h-scanner:not([hidden])', paired: p => p.waitForFunction(() => [...document.querySelectorAll('.screen')].every(s => s.hidden)) },
  'bluff-run': { init: avatar, host: async p => { await p.click('#friends'); await p.click('#mp-host'); }, qr: '#mp-qr', shown: '#mp-qr', drawn: () => window.__bluff.tables.mp?.invite, yes: '.modal .btn:not(.ghost)', guestQr: '#j-qr', guestShown: '#j-reply:not([hidden])', peek: '#mp-scanbox:not([hidden])', paired: p => p.waitForFunction(() => window.__bluff.tables.mp?.me && !document.querySelector('#j-check') && !document.querySelector('.modal')) }
};
async function readQr(p, sel) {
  await p.waitForSelector(sel);
  return p.evaluate(async sel => { const { default: jsQR } = await import('/apps/edge-pong/vendor/jsqr.mjs'); const c = document.querySelector(sel), d = c.getContext('2d').getImageData(0, 0, c.width, c.height); return jsQR(d.data, d.width, d.height).data; }, sel);
}
async function both(slug, g) {
  for (const net of [true, false]) {
    const url = base(net ? BROKER : 9, slug) + (g.query || ''), tag = `${out}/${slug}-${net ? 'net' : 'none'}`;
    const host = await page(slug + ' host', url, !net, g.init); await g.host(host);
    await host.waitForSelector(g.shown, { timeout: 90000 });
    if (g.drawn) await host.waitForFunction(g.drawn);
    if (!net) await host.waitForSelector(g.peek);
    await host.waitForTimeout(300); await host.locator(g.qr).scrollIntoViewIfNeeded(); await host.screenshot({ path: tag + '-1-host.png' });
    const guest = await page(slug + ' guest', url + '#' + (await readQr(host, g.qr)).split('#')[1], false, g.init);
    if (net) {
      await host.waitForSelector(g.yes + ':visible', { timeout: 60000 }); await host.waitForTimeout(300);
      await host.screenshot({ path: tag + '-2-admit.png' }); await guest.screenshot({ path: tag + '-3-guest.png' });
      await host.click(g.yes);
    } else {
      await guest.waitForSelector(g.guestShown, { timeout: 60000 }); await guest.screenshot({ path: tag + '-2-guest.png' });
      await host.evaluate(src => window.holdUp(src), await guest.evaluate(s => document.querySelector(s).toDataURL(), g.guestQr));
    }
    await Promise.all([g.paired(host), g.paired(guest)]);
    if (net) assert.equal((await host.evaluate(() => window.asked)) + (await guest.evaluate(() => window.asked)), 0, 'no camera asked for');
    await host.context().close(); await guest.context().close();
  }
  console.log('ok', slug, 'with and without internet');
}
try {
  if (!ONLY || ONLY === 'edge-pong') { await online(); await notNow(); await offline(); await mixed(); }
  for (const [slug, g] of Object.entries(GAMES)) if (!ONLY || ONLY === slug) await both(slug, g);
  assert.deepEqual(errors, []); console.log('all passed');
} catch (e) { for (const c of browser.contexts()) for (const [i, p] of c.pages().entries()) await p.screenshot({ path: `${out}/fail-${browser.contexts().indexOf(c)}-${i}.png` }).catch(() => {}); console.log('page errors', errors); throw e; }
finally { await browser.close(); }
process.exit();
