// End-to-end test of Edge Pong: two phone-sized pages pair over WebRTC with the
// paste-a-code fallback (headless Chrome has no camera), confirm emoji, and play.
// Run from the repo root: node sources/pf-link/test/edge-pong.e2e.mjs [screenshot dir]
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';

const root = path.resolve('.'), PORT = 8124, out = process.argv[2] || '/tmp/edge-pong-shots';
fs.mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  let p = path.join(root, decodeURIComponent(req.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
}).listen(PORT);

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
const errors = [];
try {
  const phone = { viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
  const [hostCtx, guestCtx] = [await browser.newContext(phone), await browser.newContext(phone)];
  const host = await hostCtx.newPage(), guest = await guestCtx.newPage();
  for (const [p, who] of [[host, 'host'], [guest, 'guest']]) {
    p.on('pageerror', e => errors.push(`${who}: ${e.message}`));
    p.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errors.push(`${who}: ${m.text()}`); });
    await p.goto(`http://localhost:${PORT}/apps/edge-pong/`);
  }
  await host.screenshot({ path: `${out}/1-home.png` });

  await host.click('#b-host');
  await host.waitForFunction(() => window.__edgePong.invite?.qr);
  await host.waitForTimeout(200);
  await host.screenshot({ path: `${out}/2-host-invite.png` });
  const inviteText = await host.evaluate(() => window.__edgePong.invite.text);

  await guest.click('#b-join');
  await guest.waitForSelector('#j-paste:not([hidden])');           // no camera here, so the paste box appears
  await guest.fill('#j-paste-text', inviteText);
  await guest.click('#j-paste-go');
  await guest.waitForSelector('#j-reply:not([hidden])');
  await guest.screenshot({ path: `${out}/3-guest-reply.png` });
  const replyText = await guest.evaluate(() => window.__edgePong.reply.text);

  await host.click('#h-paste-toggle');
  await host.fill('#h-paste-text', replyText);
  await host.click('#h-paste-go');
  await host.waitForSelector('#h-confirm:not([hidden])');
  await guest.waitForSelector('#j-confirm:not([hidden])');
  const [he, ge] = [await host.textContent('#h-emoji'), await guest.textContent('#j-emoji')];
  assert.equal(he, ge, 'both phones show the same emoji');
  await host.screenshot({ path: `${out}/4-host-confirm.png` });
  await guest.screenshot({ path: `${out}/5-guest-confirm.png` });

  await host.click('#h-yes');
  await host.waitForSelector('#s-lobby:not([hidden])');
  await guest.waitForSelector('#s-lobby:not([hidden])');
  await host.screenshot({ path: `${out}/6-lobby.png` });

  await host.click('#l-start');
  await guest.waitForSelector('#game:not([hidden])');
  // Steer both paddles to track the ball, so a rally happens.
  for (const p of [host, guest]) await p.evaluate(() => {
    const g = window.__edgePong.game;
    setInterval(() => { g.pad[g.me] = g.ball.x + 0.03; }, 16);
  });
  await host.waitForTimeout(1500);
  // Catch the ball mid-flight on each phone.
  await host.waitForFunction(() => { const b = window.__edgePong.game.ball; return window.__edgePong.game.phase === 'play' && b.y > 0.35 && b.y < 0.7; }, null, { timeout: 15000 });
  await host.screenshot({ path: `${out}/7-host-play.png` });
  await guest.waitForFunction(() => { const b = window.__edgePong.game.ball; return b.y > 1.3 && b.y < 1.65; }, null, { timeout: 15000 });
  await guest.screenshot({ path: `${out}/8-guest-play.png` });

  // Rally check: the ball has bounced off both paddles at least once.
  const hits = await host.evaluate(async () => {
    const g = window.__edgePong.game; let up = 0, down = 0, last = Math.sign(g.ball.vy);
    await new Promise(res => { const t = setInterval(() => { const s = Math.sign(g.ball.vy); if (s !== last) { s > 0 ? up++ : down++; last = s; } if (up && down) { clearInterval(t); res(); } }, 5); setTimeout(res, 12000); });
    return { up, down };
  });
  assert.ok(hits.up >= 1 && hits.down >= 1, 'ball bounced off both paddles: ' + JSON.stringify(hits));

  // Score a point for the host by moving the guest's paddle away.
  await guest.evaluate(() => { const g = window.__edgePong.game; g.pad.guest = 0; Object.defineProperty(g.pad, 'guest', { get: () => (g.ball.x > 0.5 ? 0 : 1), set() {} }); });
  await host.evaluate(() => { const g = window.__edgePong.game; g.ball.vy = 2; g.ball.y = Math.max(g.ball.y, 1.2); });
  await guest.waitForFunction(() => document.getElementById('sc-them').textContent !== '0', null, { timeout: 8000 });
  const scores = { host: await host.textContent('#sc-you'), guestSeesThem: await guest.textContent('#sc-them') };
  assert.equal(scores.host, scores.guestSeesThem, 'both phones agree on the score');
  await host.waitForTimeout(300);
  await host.screenshot({ path: `${out}/9-host-countdown.png` });

  // Win: jump the host to 6 and score again.
  await host.evaluate(() => { const g = window.__edgePong.game; g.score.host = 6; g.phase = 'play'; g.ball = { x: 0.5, y: 1.5, vx: 0, vy: 2 }; });
  await guest.waitForSelector('#ov:not([hidden])', { timeout: 8000 });
  await host.waitForSelector('#ov:not([hidden])');
  assert.equal(await host.textContent('#ov-title'), 'You win!');
  assert.equal(await guest.textContent('#ov-title'), 'They win');
  await host.screenshot({ path: `${out}/10-host-win.png` });

  // Rematch resets both.
  await host.click('#ov-actions button:last-child');
  await guest.waitForFunction(() => document.getElementById('ov').hidden && document.getElementById('sc-them').textContent === '0');

  // Host disappears: the guest is told and offered to pair again.
  await hostCtx.close();
  await guest.waitForSelector('#ov:not([hidden])', { timeout: 15000 });
  assert.equal(await guest.textContent('#ov-title'), 'Lost the host');
  await guest.screenshot({ path: `${out}/11-guest-lost-host.png` });

  assert.deepEqual(errors, [], 'no page errors');
  console.log('Edge Pong end-to-end passed. Screenshots in', out);
} finally {
  await browser.close(); server.close();
}
