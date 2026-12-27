// The rules of version 16: who putts first, how many putts there are, what a box is worth, and the two pranks that hit everybody. node rules-test.mjs
import assert from 'node:assert/strict';
import { build } from '../../apps/rumpus-green/course.js';
import { start, step, act, copy, canShoot, canPlace, checksum, most, BOX, FUSE, HZ, REST, OUT } from '../../apps/rumpus-green/sim.js';
const C = build(0), game = (opts = {}, players = 4) => start(C, players, 5, { mode: 'turns', swing: false, teams: false, first: 0, limit: 0, pranks: false, ...opts });
const run = (S, ev, done, max = 60 * HZ) => { while (max-- && !done()) step(C, S, ev); assert.ok(max > 0, 'it ended'); };

// The leader goes first, and the others follow in the order that was given.
{ const S = game({ order: [2, 0, 3, 1] }), ev = [], went = []; assert.equal(S.turn, 2);
  for (let k = 0; k < 5; k++) { went.push(S.turn); const p = S.turn; act(C, S, { k: 'shot', p, x: 0, y: 1.5 }, ev); run(S, ev, () => S.phase === 'aim' && S.turn !== p); }
  assert.deepEqual(went, [2, 0, 3, 1, 2]);
  const T = game({ order: [2, 0, 3, 1], out: 1 << 2 }); assert.equal(T.turn, 0, 'whoever is out is passed over'); }

// Out of putts: the ball is picked up and nothing is scored. A race never runs out.
{ const S = game({ putts: 3 }, 1), ev = []; assert.equal(most(S), 3);
  for (let k = 0; k < 3; k++) { assert.ok(canShoot(S, 0)); act(C, S, { k: 'shot', p: 0, x: 0, y: 0.8 }, ev); run(S, ev, () => S.over || canShoot(S, 0)); }
  assert.ok(S.over && S.balls[0].m === OUT && !S.balls[0].pts); assert.equal(ev.filter(e => e.k === 'pickup').length, 1); assert.equal(most(game({ mode: 'race', limit: 40, putts: 3 })), 1e9); assert.equal(most(game()), 10); }

// A prank box pays.
{ const S = game({ pranks: true }, 1), ev = [], b = S.balls[0], [x, y] = C.boxes[0]; b.x = x; b.y = y - 0.9; b.h = C.floorAt(x, y - 0.9); b.m = REST; act(C, S, { k: 'shot', p: 0, x: 0, y: 3 }, ev); run(S, ev, () => ev.some(e => e.k === 'box')); assert.equal(b.pts, BOX); assert.equal(ev.find(e => e.k === 'box').pts, BOX); }

// Turbo makes everybody's next putt faster, once, and that includes whoever played it.
{ const S = game({ pranks: true }), ev = []; S.balls[0].hand = ['turbo']; assert.ok(canPlace(C, S, 'turbo', 0, 0, 0)); act(C, S, { k: 'prank', p: 0, kind: 'turbo', x: 0, y: 0 }, ev); assert.ok(S.balls.every(b => b.tur)); assert.ok(!canPlace(C, S, 'turbo', 0, 0, 1), 'not twice'); assert.notEqual(checksum(S), checksum(game({ pranks: true })));
  act(C, S, { k: 'shot', p: 0, x: 0, y: 2 }, ev); assert.ok(Math.abs(S.balls[0].vy - 2.8) < 1e-9 && !S.balls[0].tur); run(S, ev, () => S.turn === 1 && S.phase === 'aim'); act(C, S, { k: 'shot', p: 1, x: 0, y: 2 }, ev); assert.ok(Math.abs(S.balls[1].vy - 2.8) < 1e-9); assert.ok(!S.balls[1].tur); }

// The bomb rides on the next rival's putt, goes off by itself and pushes the balls around it.
{ const S = game({ pranks: true }), ev = []; S.balls[0].hand = ['boom']; act(C, S, { k: 'prank', p: 0, kind: 'boom', x: 0, y: 0 }, ev); act(C, S, { k: 'shot', p: 0, x: 0, y: 2 }, ev); assert.ok(!ev.some(e => e.k === 'fuse'), 'never on its owner'); run(S, ev, () => S.turn === 1 && S.phase === 'aim');
  act(C, S, { k: 'shot', p: 1, x: 0, y: 1.2 }, ev); const t0 = S.t; assert.ok(ev.some(e => e.k === 'fuse' && e.p === 1)); const T = copy(S); run(S, ev, () => ev.some(e => e.k === 'boom')); assert.ok(S.t - t0 <= FUSE + 2); run(T, null, () => T.t === S.t); assert.equal(checksum(T), checksum(S), 'the same on every phone'); assert.ok(!S.boom); }
console.log('ok: leader first, out of putts, points for a box, turbo and the bomb');
