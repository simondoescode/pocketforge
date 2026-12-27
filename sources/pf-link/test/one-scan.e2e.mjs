// Edge Pong's two ways to pair, on two phone-sized pages with real WebRTC and masked addresses:
// one scan with the reply carried by a PeerJS server, and two scans with no internet, where the
// host's front camera (a fake one here) reads the reply.
// Run from the repo root: node sources/pf-link/test/one-scan.e2e.mjs [screenshot dir]   (needs playwright-core and peer)
import { chromium } from 'playwright-core';
import { PeerServer } from 'peer';
import assert from 'node:assert/strict';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';

const root = path.resolve('.'), PORT = 8125, BROKER = 8126, out = process.argv[2] || '/tmp/one-scan-shots';
fs.mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript' };
http.createServer((q, s) => { let p = path.join(root, q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { s.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); }).listen(PORT);
PeerServer({ port: BROKER, host: '127.0.0.1', path: '/' });
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' });
const errors = [], phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' };
const base = b => `http://localhost:${PORT}/apps/edge-pong/?broker=${b}`;
async function page(who, url, camera) {
  const p = await (await browser.newContext(phone)).newPage();
  p.on('pageerror', e => errors.push(who + ': ' + e.message));
  // A camera that sees whatever picture the test holds up to it, and counts how often it's asked for.
  await p.addInitScript(on => {
    window.asked = 0; const cv = document.createElement('canvas'); cv.width = 640; cv.height = 480; window.holdUp = src => new Promise(r => { const i = new Image(); i.onload = () => { const c = cv.getContext('2d'); c.fillStyle = '#888'; c.fillRect(0, 0, 640, 480); c.drawImage(i, 110, 30, 420, 420); r(); }; i.src = src; });
    navigator.mediaDevices.getUserMedia = async () => { window.asked++; if (!on) throw new Error('no camera'); const c = cv.getContext('2d'); setInterval(() => c.fillRect(0, 0, 1, 1), 100); return cv.captureStream(10); };
  }, !!camera);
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
try { await online(); await notNow(); await offline(); await mixed(); assert.deepEqual(errors, []); console.log('all passed'); }
finally { await browser.close(); }
process.exit();
