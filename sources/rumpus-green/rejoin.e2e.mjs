// Phones that drop out of a WiFi game come back to their own player: in the middle of a hole, once the scores are up, after
// the phone that started the game left, and when only one phone was left. A friend can join late, and big screen works too.
// From the repo root: CHROME=/path/to/chrome node sources/rumpus-green/rejoin.e2e.mjs [screenshot dir]
import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
const out = process.argv[2]; process.argv[2] = '.'; process.argv[3] = '8131'; const { server } = await import('../pf-link/test/serve.mjs');
const { chromium } = createRequire(new URL('../pf-link/', import.meta.url))('playwright-core');
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
const ctx = await b.newContext({ viewport: { width: 240, height: 420 }, hasTouch: true, serviceWorkers: 'block' }), errors = [];
await ctx.addInitScript(() => { if (location.protocol === 'about:') return; if (!localStorage.getItem('rumpus-green')) localStorage.setItem('rumpus-green', JSON.stringify({ look: 'smooth', mode: 'race', music: false })); });
const phone = async () => { const p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message)); await load(p); return p; };
const load = async p => { await p.goto('about:blank'); await p.goto('http://localhost:8131/apps/rumpus-green/?local&debug'); await p.waitForFunction(() => document.body.dataset.at === 'home'); };
const code = async p => { await p.waitForSelector('#pair-show:not([hidden])'); return p.evaluate(async () => { const { default: jsQR } = await import('./vendor/jsqr.mjs'), c = document.getElementById('qr'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height); return jsQR(d.data, d.width, d.height).data; }); };
const type = async (p, text) => { await p.waitForSelector('#typed:not([hidden])'); await p.fill('#typedCode', text); await p.click('#typedGo'); };
// `from` is already showing a code, `g` is ready to scan it.
const pair = async (from, g) => { await type(g, await code(from)); const reply = await code(g); await from.click('#showNext'); await type(from, reply); await from.click('#matchYes'); };
const comeBack = async (from, g, card) => { if (card) await from.click('#cLet'); else { await from.click('#pause'); if (out) await from.screenshot({ path: out + '/menu.png' }); await from.click('#letIn'); } if (g) { if (out) await g.screenshot({ path: out + '/home.png' }); await g.click('#goBack'); await pair(from, g); } };
const kinds = p => p.evaluate(() => __r.game.players.map(q => q.kind)), wait = (p, f, a) => p.waitForFunction(f, a, { timeout: 20000 });
const same = async ps => { const at = await ps[0].evaluate(() => __r.hole.S.t); await Promise.all(ps.map(p => wait(p, t => __r.hole.S.t > t + 60 && __r.hole.S.balls.every(b => b.m !== 2 && b.m !== 3 && b.m !== 5), at))); const r = await Promise.all(ps.map(p => p.evaluate(() => JSON.stringify([__r.hole.info.n, __r.game.totals, __r.hole.S.balls.map(q => [q.x, q.y, q.m, q.n, q.hand])])))); for (const q of r) assert.equal(q, r[0]); };
const putt = (p, i) => p.evaluate(i => { __r.hole.do({ k: 'shot', p: i, x: 0.4, y: 3 }); }, i);
const quiet = ps => Promise.all(ps.map(p => p.evaluate(() => { __r.game.cfg.skill = 0; })));
try {
  let host = await phone(), one = await phone(), two = await phone(); await host.click('#goWifi'); await host.click('#hostGame');
  for (const g of [one, two]) { await g.click('#goWifi'); await g.click('#joinGame'); await pair(host, g); await wait(host, () => document.body.dataset.at === 'setup'); if (g === one) await host.click('#addPhone'); }
  await host.click('#tee'); for (const p of [host, one, two]) await wait(p, () => __r.hole?.S.t > 10);
  await quiet([host, one, two]);                                                // weak computer players, or they end the race before the test is through
  await putt(two, 2); await wait(host, () => __r.hole.S.balls[2].n === 1);

  // The app is closed and opened again.
  await load(two); await wait(host, () => __r.game.players[2].kind === 'bot'); await wait(one, () => __r.game.players[2].kind === 'bot');
  await one.click('#pause'); assert.match(await one.textContent('#letNote'), /To let somebody in, open this menu on .+ phone/); assert.ok(!(await one.isVisible('#letIn'))); await one.click('#resume');
  await comeBack(host, two); await wait(two, () => document.body.dataset.at === 'play' && __r.hole.S.t > 10 && __r.hole.S.balls[2].n > 0); await wait(host, () => document.body.dataset.at === 'play');
  assert.deepEqual(await kinds(two), ['far', 'far', 'person']); assert.deepEqual(await kinds(host), ['person', 'far', 'far']); assert.deepEqual(await kinds(one), ['far', 'person', 'far']); await same([host, one, two]);
  const n = await two.evaluate(() => __r.hole.S.balls[2].n); await putt(two, 2); for (const p of [host, one, two]) await wait(p, n => __r.hole.S.balls[2].n === n + 1, n); await same([host, one, two]); console.log('ok: a phone comes back to its own ball in the middle of a hole, and can putt');

  // The phone that started the game goes. The next one takes over, and lets it back in.
  await load(host); await wait(one, () => __r.game.players[0].kind === 'bot'); await wait(two, () => __r.game.players[0].kind === 'bot');
  await comeBack(one, host); await wait(host, () => document.body.dataset.at === 'play' && __r.hole.S.t > 10); assert.deepEqual(await kinds(host), ['person', 'far', 'far']); assert.deepEqual(await kinds(two), ['far', 'far', 'person']); await same([host, one, two]);
  await putt(host, 0); for (const p of [one, two]) await wait(p, () => __r.hole.S.balls[0].n > 0); await same([host, one, two]); console.log('ok: the phone that started the game comes back too, though another one runs it now');

  // Two phones go, so the last one is on its own. It opens a new room.
  await Promise.all([load(host), load(two)]); await wait(one, () => __r.game.players.filter(q => q.kind === 'bot').length === 2);
  await comeBack(one, two); await wait(two, () => document.body.dataset.at === 'play' && __r.hole.S.t > 10); assert.deepEqual(await kinds(two), ['bot', 'far', 'person']); assert.deepEqual(await kinds(one), ['bot', 'person', 'far']); await same([one, two]); await putt(two, 2); await same([one, two]); console.log('ok: the last phone left lets one back in, and the game runs on');

  // Coming back once the scores are up: the same totals, and the next hole starts for both.
  await load(two); await wait(one, () => __r.game.players[2].kind === 'bot');
  await one.evaluate(() => { const h = __r.hole; h.S.balls.forEach((q, i) => { if (q.m === 1 || i === 1) { q.m = i === 1 ? 4 : 6; q.at = h.S.t; } }); h.S.balls[1].pts = 100; h.S.home = 1; h.S.balls.forEach((q, i) => { if (i !== 1) { q.m = 6; q.pts = 0; } }); h.saves = [structuredClone(h.S)]; h.log = []; });
  await wait(one, () => document.body.dataset.at === 'card'); assert.deepEqual(await one.evaluate(() => __r.game.totals), [0, 100, 0]); if (out) await one.screenshot({ path: out + '/card.png' });
  await comeBack(one, two, true); await wait(two, () => document.body.dataset.at === 'card'); await wait(one, () => document.body.dataset.at === 'card'); assert.deepEqual(await two.evaluate(() => __r.game.totals), [0, 100, 0]);
  await one.click('#next'); await wait(two, () => __r.game.idx === 1 && document.body.dataset.at === 'play' && __r.hole.S.t > 10); await same([one, two]); console.log('ok: coming back at the score card keeps the scores, and the next hole starts');

  // Somebody new takes over from a computer player.
  const late = await phone(); await late.evaluate(() => sessionStorage.clear()); await comeBack(one, null); await late.click('#goWifi'); await late.click('#joinGame'); await pair(one, late); await wait(late, () => document.body.dataset.at === 'play' && __r.hole.S.t > 10);
  assert.deepEqual(await kinds(late), ['person', 'far', 'far']); await same([one, two, late]); console.log('ok: a friend joins late in place of the computer');
  for (const p of [one, two, late]) await p.close();

  // Big screen: a controller drops out and comes back.
  const tv = await phone(), pad = await phone(), pad2 = await phone(); await tv.click('#goWifi'); await tv.click('#hostTv'); for (const g of [pad, pad2]) { await g.click('#goWifi'); await g.click('#joinGame'); await pair(tv, g); await wait(tv, () => document.body.dataset.at === 'setup'); if (g === pad) await tv.click('#addPhone'); }
  await tv.click('#tee'); await wait(pad2, () => document.body.dataset.at === 'remote'); const who = await pad2.textContent('#rName'); await tv.bringToFront(); await pad.click('#rAim'); await wait(tv, () => __r.hole.S.t > 10);
  await load(pad2); await wait(tv, () => __r.game.players[1].kind === 'bot'); await comeBack(tv, pad2); await wait(pad2, () => document.body.dataset.at === 'remote'); assert.equal(await pad2.textContent('#rName'), who); assert.deepEqual(await kinds(tv), ['person', 'person']); console.log('ok: a controller comes back to its own player on the big screen');
  assert.deepEqual(errors, []);
} catch (e) { let i = 0; for (const p of ctx.pages()) { await p.screenshot({ path: `/tmp/fail${i++}.png` }).catch(() => {}); console.log(await p.evaluate(() => JSON.stringify([document.body.dataset.at, window.__r?.game?.players, window.__r?.hole?.S.t, window.__r?.hole?.S.over, document.getElementById('pairSay').textContent])).catch(() => 0)); } console.log(errors); throw e; } finally { await b.close(); server.close(); }
process.exit();
