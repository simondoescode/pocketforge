// Robots play whole matches with random hands, checking the rules after every step, and then the awkward cases one by one.
// node rules.mjs [matches of each kind]
import assert from 'node:assert/strict';
import { main, spread } from './par.mjs';
import { Match, RULES, TRICKS } from '../../apps/wobble-tower/rules.js';
import { HZ } from '../../apps/wobble-tower/sim.js';
import { rng } from './robot.mjs';

export function match(seed, mode, n, sabotage) {
  const r = rng(seed), M = new Match({ players: Array.from({ length: n }, (_, i) => ({ name: 'P' + i })), mode, sabotage }, rng(seed + 9e5)), S = M.S, g = () => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.283 * r()), out = { strikes: 0, drops: 0, secs: 0, high: [] }, went = [];
  let steps = 0, held = 0, building = 0; while (S.phase !== 'final') {
    assert(++steps < 60 * HZ * 60, 'stuck in ' + S.phase); const w = S.who; if (S.phase === 'ready') { assert.equal(mode, 'pass'); M.input(w, { k: 'go' }); }
    if (S.phase === 'build') {
      building++; held = S.item ? held + 1 : 0; if (held > 50 + r() * 60) { const was = S.n; assert(M.input(w, { k: 'drop', x: g() * 0.2, y: M.T.top() + 1.2, a: r() < 0.15 ? Math.PI / 2 : 0, n: S.n })); assert.equal(S.n, was + 1); assert.equal(M.input(w, { k: 'drop', x: 0, y: 5, a: 0, n: was }), false, 'one drop each'); }
      const i = (w + 1 + Math.floor(r() * (n - 1))) % n; if (r() < 0.03) { const k = TRICKS[Math.floor(r() * 6)], can = M.can(i, k); assert.equal(M.input(i, { k: 'strike', kind: k, x: g() * 0.4, y: 2 }), can); if (can) assert(sabotage && S.left > RULES.safe * HZ); } assert.equal(M.input(w, { k: 'strike', kind: 'gust' }), false, 'nobody wrecks their own');
    } else assert.equal(M.input(w, { k: 'drop', x: 0, y: 5, a: 0 }), false);
    M.step(); assert(S.players.every(p => p.power >= 0 && p.power <= RULES.most), 'power out of range');
    for (const e of M.events) { if (e.k === 'strike') out.strikes++; if (e.k === 'drop') out.drops++; if (e.k === 'result') { assert.equal(building, RULES.build * HZ); building = 0; assert(!went.includes(e.i)); went.push(e.i); assert(Math.abs(e.h - M.height) < 0.051); out.high.push(e.h); } } M.events.length = 0;
  }
  assert.equal(went.length, n); const W = M.winners(), top = Math.max(...out.high); assert(top === 0 ? !W.length : W.every(i => S.players[i].h === top && S.players[i].wins === 1)); out.secs = steps / HZ; return out;
}
if (main) {
  const N = +(process.argv[2] || 12), sum = (R, k) => R.reduce((s, q) => s + q[k], 0);
  for (const [mode, n, sab] of [['pass', 2, false], ['pass', 3, true], ['live', 2, true], ['live', 4, true]]) { const R = await spread(import.meta.url, 'match', N, mode, n, sab), g = N * n; console.log(`ok: ${mode}, ${n} players${sab ? ', sabotage' : ''}: ${(sum(R, 'secs') / N / 60).toFixed(1)} minutes, a go is ${(sum(R, 'drops') / g).toFixed(0)} things and ${(sum(R, 'strikes') / g).toFixed(1)} strikes`); }
  const make = (n = 2, order = [0, 1, 2].slice(0, n)) => { const M = new Match({ players: 'ABC'.slice(0, n).split('').map(name => ({ name })), mode: 'live', order }, rng(3)); while (M.S.phase !== 'build') M.step(); return M; }, wait = (M, s) => { for (let i = 0; i < s * HZ; i++) M.step(); };
  { const M = make(); wait(M, 1); M.T.body('table', 0, 1.25, 0); M.T.body('washer', 3, 1, 0); wait(M, 2.5); assert.equal(M.T.items.length, 1); assert.equal(M.S.phase, 'build'); assert(Math.abs(M.height - 0.5) < 0.05); console.log('ok: what falls is swept away and the building goes on'); }
  { const M = make(); M.S.left = 2; wait(M, 5); assert.equal(M.S.players[0].h, 0); wait(M, 4); assert.equal(M.S.who, 1); while (M.S.phase !== 'build') M.step(); M.S.left = 2; wait(M, 9); assert.equal(M.S.phase, 'final'); assert.deepEqual(M.winners(), []); console.log('ok: nobody wins with nothing standing'); }
  { const M = make(3); M.away(0, true); assert.equal(M.S.who, 1); assert.equal(M.S.players[0].h, null); M.away(0, false); while (M.S.phase !== 'build') M.step(); M.S.left = 2; while (M.S.who === 1) M.step(); assert.equal(M.S.who, 0); console.log('ok: a builder who drops out and comes back still gets a go'); }
  { const M = make(); M.S.left = 2; while (M.S.phase !== 'result') M.step(); const d = JSON.parse(JSON.stringify(M.save())), L = Match.load(d, rng(4)); wait(L, 8); assert.equal(L.S.who, 1); assert.equal(L.S.players[0].h, 0); const E = Match.load(JSON.parse(JSON.stringify(make().save())), rng(5)); wait(E, 4); assert.equal(E.S.phase, 'build'); console.log('ok: a saved match carries on'); }
  { const M = make(); M.T.body('table', 0, 1.25, 0); wait(M, 0.5); assert(M.input(1, { k: 'strike', kind: 'swap' })); const k = M.S.item.kind; assert.equal(M.input(1, { k: 'strike', kind: 'gust' }), false); wait(M, 1); assert.notEqual(M.S.item.kind, k); M.S.left = RULES.safe * HZ; M.S.players[1].power = 5; assert.equal(M.input(1, { k: 'strike', kind: 'gust' }), false); console.log('ok: tricks need a moment between them, and stop for the last 3 seconds'); }
}
