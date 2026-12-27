// Three phones pair, play a hole together, send emotes and survive the host leaving.
// From the repo root: CHROME=/path/to/chrome node sources/rumpus-green/wifi.e2e.mjs [screenshot dir]   (playwright-core comes from sources/pf-link)
import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
const out = process.argv[2]; process.argv[2] = '.'; process.argv[3] = '8127';
const { server } = await import('../pf-link/test/serve.mjs');
const { chromium } = createRequire(new URL('../pf-link/', import.meta.url))('playwright-core');
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
const ctx = await b.newContext({ viewport: { width: 240, height: 420 }, hasTouch: true, serviceWorkers: 'block' }), errors = [];
await ctx.addInitScript(() => { if (!localStorage.getItem('rumpus-green')) localStorage.setItem('rumpus-green', JSON.stringify({ look: 'smooth', mode: 'scramble', music: false })); });
const phone = async () => { const p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message)); await p.goto('http://localhost:8127/apps/rumpus-green/?local&debug'); await p.waitForFunction(() => document.body.dataset.at === 'home'); await p.click('#goWifi'); return p; };
const code = async p => { await p.waitForSelector('#pair-show:not([hidden])'); return p.evaluate(async () => { const { default: jsQR } = await import('./vendor/jsqr.mjs'), c = document.getElementById('qr'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height); return jsQR(d.data, d.width, d.height).data; }); };
const type = async (p, text) => { await p.waitForSelector('#typed:not([hidden])'); await p.fill('#typedCode', text); await p.click('#typedGo'); };
const state = p => p.evaluate(() => { const h = window.__r.hole; return h && { t: h.S.t, over: h.S.over, n: h.info.n, balls: h.S.balls.map(q => [q.x, q.y, q.m, q.n]), kinds: window.__r.game.players.map(q => q.kind), at: document.body.dataset.at }; });
const same = async ps => { const r = await Promise.all(ps.map(state)); return JSON.stringify(r.map(s => s.balls)); };
try {
  const host = await phone(), guests = [];
  for (let i = 1; i < 3; i++) {
    if (i === 1) await host.click('#hostGame'); else await host.click('#addPhone');
    const invite = await code(host), g = await phone(); guests.push(g); await g.click('#joinGame'); await type(g, invite);
    const reply = await code(g); await host.click('#showNext'); await type(host, reply);
    await host.click('#matchYes'); await host.waitForFunction(n => document.body.dataset.at === 'setup' && document.querySelectorAll('#people .who:not(.none)').length === n, i + 1);
  }
  const all = [host, ...guests]; for (const g of guests) await g.waitForFunction(() => document.querySelectorAll('#people .who').length === 3);
  await guests[0].click('#people .who:nth-child(2) .pic'); await host.waitForFunction(() => document.querySelector('#people .who:nth-child(2) img').src === document.querySelector('#people .who:nth-child(2) img').src);
  if (out) await host.screenshot({ path: out + '/wifi-lobby.png' });
  console.log('ok: three phones in the lobby');
  await host.click('#tee'); for (const p of all) await p.waitForFunction(() => window.__r.hole?.S.t > 20, null, { timeout: 20000 });
  for (const [i, p] of all.entries()) await p.evaluate(i => window.__r.hole.do({ k: 'shot', p: i, x: (i - 1) * 1.2, y: 6 + i }), i);
  await guests[1].click('#emoteBtn'); await guests[1].click('#fanFaces button:nth-child(1)');
  await host.waitForSelector('.bub', { timeout: 4000, state: 'attached' }); await guests[0].waitForSelector('.bub', { timeout: 4000, state: 'attached' });
  console.log('ok: an emote reaches both other phones');
  await guests[1].waitForTimeout(100); await guests[1].click('#emoteBtn'); await guests[1].click('#fanThrow button:nth-child(2)'); await guests[1].click('#fanThrow button:nth-child(2)'); await host.waitForFunction(() => window.__r.game.tally.some(t => t.hit), null, { timeout: 5000 }); await guests[0].waitForFunction(() => window.__r.game.tally.some(t => t.hit), null, { timeout: 5000 }); console.log('ok: a tomato lands on every phone');
  const rest = p => p.waitForFunction(() => window.__r.hole.S.balls.every(q => q.n > 0 && q.m !== 2 && q.m !== 3 && q.m !== 5), null, { timeout: 20000 });
  await Promise.all(all.map(rest)); await host.waitForTimeout(700);
  let r = JSON.parse(await same(all)); assert.deepEqual(r[1], r[0]); assert.deepEqual(r[2], r[0]); console.log('ok: all three putts land in the same place on every phone');
  // A phone that has gone wrong is put right by the host.
  await guests[0].evaluate(() => { const h = window.__r.hole; h.S.balls[0].x += 0.7; h.saves.forEach(s => { s.balls[0].x += 0.7; }); });
  await guests[0].waitForFunction(x => window.__r.hole.S.balls[0].x === x, r[0][0][0], { timeout: 12000 }); console.log('ok: a phone that disagrees gets a full copy');
  if (out) await guests[1].screenshot({ path: out + '/wifi-play.png' });
  await host.close(); await Promise.all(guests.map(g => g.waitForFunction(() => window.__r.game.players[0].kind === 'bot', null, { timeout: 20000 })));
  await guests[0].evaluate(() => { const S = window.__r.hole.S; window.t0 = S.t; }); await guests[0].waitForFunction(() => window.__r.hole.S.t > window.t0 + 120, null, { timeout: 15000 });
  for (const [i, g] of guests.entries()) await g.evaluate(i => { const h = window.__r.hole; h.do({ k: 'shot', p: i, x: 1, y: 3 }); }, i + 1);
  await guests[0].waitForFunction(() => window.__r.hole.S.balls[1].n > 1 && window.__r.hole.S.balls[2].n > 1, null, { timeout: 15000 }); console.log('ok: the host left and the others carried on, with the computer playing the host');
  for (const [i, g] of guests.entries()) await g.evaluate(i => setInterval(() => { const h = window.__r.hole; if (h && window.__r.game.idx === 0 && h.S.balls[i].m === 1) h.do({ k: 'shot', p: i, x: 0.4, y: 0.6 }); }, 250), i + 1);   // use up the strokes
  await Promise.all(guests.map(g => g.waitForSelector('body[data-at=card]', { timeout: 130000 })));
  assert.deepEqual(await Promise.all(guests.map(g => g.evaluate(() => window.__r.game.players.map(q => q.kind).join()))), ['bot,person,far', 'bot,far,person'], 'the two phones are still connected');
  assert.deepEqual((await Promise.all(guests.map(g => g.evaluate(() => window.__r.game.totals)))).reduce((a, q) => (assert.deepEqual(a, q), q)).length, 3); console.log('ok: same scores at the end of the hole');
  await guests[0].click('#next'); await guests[1].waitForFunction(() => window.__r.game.idx === 1 && document.body.dataset.at === 'play', null, { timeout: 8000 }); console.log('ok: the new host starts the next hole');
  assert.deepEqual(errors, []);
} catch (e) { let i = 0; for (const p of ctx.pages()) { await p.screenshot({ path: `/tmp/fail${i++}.png` }).catch(() => {}); console.log(JSON.stringify(await state(p).catch(() => 0))); } console.log(errors); throw e; } finally { await b.close(); server.close(); }
