// Points that change hands: a rival's ball knocked into the cup gives up 100 points, and never more than there are.
import assert from 'node:assert/strict';
import { build } from '../../apps/rumpus-green/course.js';
import { start, step, act, copy, checksum, REST, SUNK } from '../../apps/rumpus-green/sim.js';
const C = build(0);
// The second ball lies just short of the cup and the first one hits it from behind.
function knock({ mode = 'turns', swing = true, teams = false, have = [0, 0, 0], players = 3, n = 2, aim = 1 }) {
  const S = start(C, players, 5, { mode, swing, teams, have, first: 0, limit: 0, pranks: false }), ev = [], put = (b, d) => { b.x = b.lx = C.cup[0]; b.y = b.ly = C.cup[1] - d; b.h = b.lh = C.floorAt(b.x, b.y); b.m = REST; };
  S.t = 1; put(S.balls[aim], 1.2); put(S.balls[0], 2.4); S.balls[aim].n = n; act(C, S, { k: 'shot', p: 0, x: 0, y: 4.2 }, ev); for (let i = 0; i < 900 && !ev.some(e => e.k === 'sunk' && e.p === aim); i++) step(C, S, ev); return { S, ev, a: S.balls[0], b: S.balls[aim] };
}
let r = knock({}); assert.equal(r.b.m, SUNK); assert.equal(r.b.n, 3); assert.equal(r.b.pts, 250 - 100); assert.equal(r.a.pts - 50, 100); assert.equal(r.a.stole, 1); assert.equal(r.b.lost, 1);          // 50 for the bump
r = knock({ n: 0 }); assert.ok(!r.ev.find(e => e.k === 'sunk').ace); assert.equal(r.b.pts, 350 - 100);
r = knock({ n: 9 }); assert.equal(r.b.pts, 0, 'nobody goes below zero'); assert.equal(r.a.pts, 50 + 75);
r = knock({ n: 9, have: [0, 40, 0] }); assert.equal(r.b.pts, -25); assert.equal(r.a.pts, 150);
r = knock({ swing: false }); assert.equal(r.b.n, 2); assert.equal(r.b.pts, 350); assert.equal(r.a.pts, 50);
r = knock({ teams: true, players: 4, aim: 2 }); assert.equal(r.b.pts, 350); assert.equal(r.a.pts, 0);
assert.notEqual(checksum(r.S), (() => { const T = copy(r.S); T.balls[0].bumps++; return checksum(T); })());
console.log('ok: points change hands only between rivals, and never below zero');
