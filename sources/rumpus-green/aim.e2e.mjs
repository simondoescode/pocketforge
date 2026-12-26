// Aiming on one device: the view goes back to the ball when a turn starts, a putt can be cancelled, and a course link opens.
// From the repo root: CHROME=/path/to/chrome node sources/rumpus-green/aim.e2e.mjs
import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
process.argv[2] = '.'; process.argv[3] = '8129'; const { server } = await import('../pf-link/test/serve.mjs');
const { chromium } = createRequire(new URL('../pf-link/', import.meta.url))('playwright-core');
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), errors = [];
const ctx = await b.newContext({ viewport: { width: 390, height: 700 }, hasTouch: true, serviceWorkers: 'block' }), p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message));
const step = n => p.evaluate(n => { for (let i = 0; i < n; i++) __r.frame(1 / 30); }, n), putts = () => p.evaluate(() => __r.hole.S.balls.map(q => q.n));
// How far the ball whose turn it is stands from the middle of the screen, in screen widths.
const off = () => p.evaluate(() => { const S = __r.hole.S, q = S.balls[S.turn], [x, y] = __r.stage.project(q.x, q.y, q.h); return Math.hypot(x - innerWidth / 2, y - innerHeight * 0.6) / innerWidth; });
const finger = (type, id, x, y) => p.evaluate(([type, id, x, y]) => document.getElementById('course').dispatchEvent(new PointerEvent(type, { pointerId: id, clientX: x, clientY: y, bubbles: true })), [type, id, x, y]);
const untilTurn = async who => { for (let i = 0; i < 60; i++) { await step(10); if (await p.evaluate(who => __r.hole.S.phase === 'aim' && __r.hole.S.turn === who, who)) return; } throw new Error('the turn never came'); };
try {
  await p.goto('http://localhost:8129/apps/rumpus-green/?debug=still#c=wobbly-teapot-7'); await p.waitForFunction(() => document.body.dataset.at === 'setup');
  assert.equal(await p.inputValue('#code'), 'Wobbly Teapot 7'); assert.equal(await p.locator('#maps > div').count(), 6); assert.equal(await p.evaluate(() => location.hash), ''); const first = await p.locator('#maps > div').first().getAttribute('title');
  await p.evaluate(() => { __r.save.putted = true; __r.save.team[1].on = 'person'; }); await p.click('#tee'); await step(230); assert.equal(await p.textContent('#tName'), first); console.log('ok: a shared link opens its course');

  // Two people, taking turns. The first putts, and the watching finger drags the view far away and never lifts.
  await finger('pointerdown', 1, 200, 400); await finger('pointermove', 1, 200, 480); await step(2); assert.ok(await p.isVisible('.power')); assert.ok(await p.isVisible('.nix'));
  await finger('pointermove', 1, 204, 408); await step(2); assert.equal(await p.textContent('#say'), 'Let go to cancel'); await finger('pointerup', 1, 204, 408); await step(5); assert.deepEqual(await putts(), [0, 0]); assert.ok(!(await p.isVisible('.power'))); console.log('ok: sliding back to the start and letting go cancels');
  await finger('pointerdown', 1, 200, 400); await finger('pointermove', 1, 200, 480); await finger('pointerdown', 2, 300, 300); await finger('pointerup', 2, 300, 300); await finger('pointerup', 1, 200, 480); await step(3); assert.deepEqual(await putts(), [0, 0]); console.log('ok: a second finger cancels too');
  await finger('pointerdown', 1, 200, 400); await finger('pointermove', 1, 200, 470); await finger('pointerup', 1, 200, 470); await step(4); assert.deepEqual(await putts(), [1, 0]);
  await finger('pointerdown', 1, 200, 200); for (let i = 1; i < 12; i++) await finger('pointermove', 1, 200, 200 + i * 40); await step(8); const lost = await off();
  await untilTurn(1); for (let i = 1; i < 12; i++) await finger('pointermove', 1, 200, 640 - i * 40); await step(45); const found = await off(); assert.ok(lost > 1 && found < 0.45, `the ball is ${lost.toFixed(2)} away, then ${found.toFixed(2)}`); await finger('pointerup', 1, 200, 200); assert.deepEqual(await putts(), [1, 0]); console.log('ok: the view goes back to the ball when a turn starts, even with a finger still dragging');
  // The whole-hole view and pinching don't carry over into the next turn either.
  await finger('pointerdown', 1, 200, 400); await finger('pointermove', 1, 200, 470); await finger('pointerup', 1, 200, 470); await step(3); await finger('pointerdown', 1, 100, 300); await finger('pointerdown', 2, 300, 300); await finger('pointermove', 2, 160, 300); await finger('pointerup', 1, 100, 300); await finger('pointerup', 2, 160, 300); await p.click('#map'); await step(3); assert.ok(await p.evaluate(() => document.getElementById('map').classList.contains('on')));
  await untilTurn(0); await step(45); assert.ok(!(await p.evaluate(() => document.getElementById('map').classList.contains('on')))); assert.ok(await off() < 0.45); console.log('ok: the whole-hole view and pinching end with the turn');
  assert.deepEqual(errors, []);
} finally { await b.close(); server?.close(); }
process.exit();
