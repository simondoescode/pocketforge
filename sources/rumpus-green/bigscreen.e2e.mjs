// A big screen and two phones as its controllers: pair, putt, throw, prank, finish a hole and lose a phone.
// From the repo root: CHROME=/path/to/chrome node sources/rumpus-green/bigscreen.e2e.mjs [screenshot dir]
import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
const out = process.argv[2]; process.argv[2] = '.'; process.argv[3] = '8128';
const { server } = await import('../pf-link/test/serve.mjs');
const { chromium } = createRequire(new URL('../pf-link/', import.meta.url))('playwright-core');
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
const ctx = await b.newContext({ hasTouch: true, serviceWorkers: 'block' }), errors = [];
await ctx.addInitScript(() => { if (!localStorage.getItem('rumpus-green')) localStorage.setItem('rumpus-green', JSON.stringify({ look: 'smooth', mode: 'turns', music: false, course: 3 })); });
const open = async (width, height) => { const p = await ctx.newPage(); await p.setViewportSize({ width, height }); p.on('pageerror', e => errors.push(e.message)); await p.goto('http://localhost:8128/apps/rumpus-green/?local&debug'); await p.waitForFunction(() => document.body.dataset.at === 'home'); await p.click('#goWifi'); return p; };
const code = async p => { await p.waitForSelector('#pair-show:not([hidden])'); return p.evaluate(async () => { const { default: jsQR } = await import('./vendor/jsqr.mjs'), c = document.getElementById('qr'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height); return jsQR(d.data, d.width, d.height).data; }); };
const type = async (p, text) => { await p.waitForSelector('#typed:not([hidden])'); await p.fill('#typedCode', text); await p.click('#typedGo'); };
const balls = p => p.evaluate(() => window.__r.hole.S.balls.map(q => ({ x: q.x, y: q.y, n: q.n, m: q.m, hand: q.hand.length })));
const can = p => p.waitForSelector('#remote.go', { timeout: 30000 });
// Drag down on the phone: the ball must go up the course.
const putt = async (p, far = 70, side = 0) => { const r = await p.locator('#rAim').boundingBox(), x = r.x + r.width / 2, y = r.y + r.height * 0.4; await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + side / 2, y + far / 2); await p.waitForTimeout(60); await p.mouse.move(x + side, y + far); };
try {
  const tv = await open(480, 300), pads = [];
  for (let i = 0; i < 2; i++) {
    if (i === 0) await tv.click('#hostTv'); else await tv.click('#addPhone');
    const invite = await code(tv), g = await open(i ? 700 : 360, i ? 330 : 640); pads.push(g); await g.click('#joinGame'); await type(g, invite); const reply = await code(g); await tv.click('#showNext'); await type(tv, reply); await tv.click('#matchYes');
    await tv.waitForFunction(n => document.body.dataset.at === 'setup' && document.querySelectorAll('#people .who:not(.none)').length === n, i + 1);
  }
  console.log('ok: two phones joined, and the big screen is not a player');
  await tv.click('#tee'); for (const p of pads) await p.waitForSelector('body[data-at=remote]', { timeout: 15000 }); await pads[1].click('#rAim'); await tv.waitForFunction(() => window.__r.hole.S.t > 5, null, { timeout: 4000 }); console.log('ok: a phone can skip the look along the course');
  await can(pads[0]); assert.equal(await pads[1].evaluate(() => document.getElementById('remote').classList.contains('go')), false);
  await putt(pads[0], 66, 8); await tv.waitForTimeout(250); if (out) { await tv.screenshot({ path: out + '/tv-aim.png' }); await pads[0].screenshot({ path: out + '/pad-aim.png' }); await pads[1].screenshot({ path: out + '/pad-wait.png' }); }
  const a = await balls(tv); await pads[0].mouse.up(); await tv.waitForFunction(() => window.__r.hole.S.balls[0].n === 1, null, { timeout: 3000 }); await can(pads[1]); const c = await balls(tv); assert.ok(c[0].y > a[0].y + 1, 'the ball went forward'); console.log('ok: a drag on the phone putts on the big screen, and the turn passes');
  await pads[0].click('#rFaces button:nth-child(1)'); await tv.waitForSelector('.bub', { state: 'attached', timeout: 4000 }); await pads[0].click('#rThrow'); await pads[0].click('#rFaces button:nth-child(2)'); await pads[0].click('#rThrow'); await tv.waitForFunction(() => window.__r.game.tally[1].hit === 1, null, { timeout: 12000 }); console.log('ok: an emote and a tomato');
  await tv.evaluate(() => { const b = window.__r.hole.S.balls[0]; b.hand = ['glue']; }); await pads[0].waitForSelector('#rMore .trick'); await pads[0].waitForFunction(() => document.querySelectorAll('#rMore .trick').length === 1 && document.querySelector('#rMore .trick').textContent.includes('Glue')); await pads[0].click('#rMore .trick'); await tv.waitForFunction(() => window.__r.hole.S.zones.length === 1 || window.__r.hole.S.balls[0].hand.length === 0, null, { timeout: 4000 }); console.log('ok: a prank lands in the other player’s way');
  await tv.setViewportSize({ width: 200, height: 140 }); await tv.evaluate(() => { const S = window.__r.hole.S; S.balls.forEach((q, i) => { q.m = 4; q.n = 3 + i; q.pts += 50 - i * 10; }); S.over = S.t; }); await pads[1].waitForSelector('#rNext:not([hidden])', { timeout: 40000 }); await tv.waitForSelector('body[data-at=card]'); if (out) await pads[1].screenshot({ path: out + '/pad-card.png' });
  await tv.evaluate(() => { window.__r.game.cfg.mode = 'scramble'; }); await pads[1].click('#rNext'); await tv.waitForFunction(() => window.__r.game.idx === 1 && document.body.dataset.at === 'play', null, { timeout: 5000 }); console.log('ok: a phone starts the next hole');
  await tv.setViewportSize({ width: 300, height: 200 }); await pads[0].click('#rAim'); await Promise.all(pads.map(can)); const s = await balls(tv); for (const p of pads) { await putt(p, 60); await p.mouse.up(); } await tv.waitForFunction(() => window.__r.hole.S.balls.every(q => q.n === 1), null, { timeout: 5000 }); await Promise.all(pads.map(can)); (await balls(tv)).forEach((q, i) => assert.ok(q.y > s[i].y + 1, 'ball ' + i + ' went forward')); console.log('ok: in Scramble both putt at once in a split view');
  await pads[1].close(); await tv.waitForFunction(() => window.__r.game.players[1].kind === 'bot', null, { timeout: 20000 }); console.log('ok: a phone left and the computer plays on');
  await tv.close(); await pads[0].waitForSelector('body[data-at=pair]', { timeout: 20000 }); console.log('ok: when the big screen goes, the phone says so');
  assert.deepEqual(errors, []);
} catch (e) { let i = 0; for (const p of ctx.pages()) { await p.screenshot({ path: `/tmp/fail${i++}.png` }).catch(() => {}); console.log(await p.evaluate(() => document.body.dataset.at + ' ' + document.getElementById('pairSay').textContent).catch(() => '')); } console.log(errors); throw e; } finally { await b.close(); server.close(); }
