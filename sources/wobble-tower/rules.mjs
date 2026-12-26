// Robots play whole matches with random choices. Every score is added up a second time from what happened, and must agree.
// node rules.mjs [matches of each kind]
import assert from 'node:assert/strict';
import { main, spread } from './par.mjs';
import { Match, RULES, SABOTAGE, TRICKS } from '../../apps/wobble-tower/rules.js';
import { ITEMS } from '../../apps/wobble-tower/items.js';
import { HZ } from '../../apps/wobble-tower/sim.js';
import { rng } from './robot.mjs';

export function match(seed, mode, n, sabotage, greed = 0.4, err = 0.2) {
  const r = rng(seed), M = new Match({ players: Array.from({ length: n }, (_, i) => ({ name: 'P' + i })), mode, sabotage }, rng(seed + 9e5)), S = M.S;
  const pts = Array(n).fill(0), tot = Array(n).fill(0), out = { rounds: [], strikes: 0, blamed: 0 }; let steps = 0, round = 1, from = 0, turnAt = 0, hit = -1, struck = {};
  const g = () => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.283 * r());
  while (S.phase !== 'final') {
    assert(++steps < 60 * 60 * 60, 'stuck in ' + S.phase); const w = S.who;
    if (S.phase === 'ready' && mode === 'pass') M.input(w, { k: 'go' });
    else if (S.phase === 'pick' && S.t > 40) M.input(w, { k: 'pick', n: r() < greed ? 1 : 0 });
    else if (S.phase === 'place') {
      const i = M.striker; if (i >= 0 && r() < 0.03) { const L = TRICKS.filter(k => M.can(i, k)), k = L[Math.floor(r() * L.length)]; if (r() < 0.2 || !k) M.input(i, { k: 'pass' }); else { const q = M.T.items.at(-1)?.body.getPosition(); assert(M.input(i, { k: 'strike', kind: k, x: q ? q.x + (r() - 0.5) * 0.6 : 0, y: q ? q.y : 0 })); assert.equal(M.input(i, { k: 'strike', kind: 'smoke' }) && S.order[S.at] === i, false); } }
      if (M.locked()) assert.equal(M.input(w, { k: 'drop', x: 0, y: 9, a: 0 }), false); else if (S.t > 90) M.input(w, { k: 'drop', x: g() * err, y: M.T.top() + 1.4, a: r() < 0.15 ? Math.PI / 2 : 0 });
    } else if (S.phase === 'plot') { const L = TRICKS.filter(k => M.can(w, k)); M.input(w, { k: 'plot', kind: r() < 0.6 ? L[Math.floor(r() * L.length)] : null }); }
    else if (S.phase === 'scores') { M.input(0, { k: 'next' }); }
    M.step(); assert(S.players.every(p => p.tokens >= 0 && p.tokens <= RULES.most && p.pts >= 0), 'tokens or points out of range');
    for (const e of M.events) {
      if (e.k === 'windup') out.strikes++;
      if (e.k === 'bank') { const was = pts[e.i]; if (e.v === 'slip') pts[e.i] = Math.max(0, was - 2); else { const d = ITEMS[e.kind]; pts[e.i] += d.points + (e.end ? d.points : 0) + (e.height ? 1 : 0); assert(!e.end || d.end); } }
      if (e.k === 'crash' || e.k === 'van') { if (e.k === 'crash') { pts[e.who] = 0; if (e.by >= 0) { pts[e.by] += 3; out.blamed++; } } for (let i = 0; i < n; i++) { tot[i] += pts[i]; pts[i] = 0; } out.rounds.push({ how: e.k, items: S.count, secs: (steps - from) / HZ }); assert.deepEqual(S.players.map(p => p.total), tot); }
      if (e.k === 'phase' && e.phase === 'ready' && S.round !== round) { round = S.round; from = steps; const low = Math.min(...tot); assert.equal(tot[S.who], low, 'last place starts the next round'); }
    } M.events.length = 0;
  }
  assert.equal(S.round, RULES.rounds); assert.equal(Math.max(...tot), S.players[M.winners()[0]].total); return out;
}
if (main) {
  const N = +(process.argv[2] || 56), mid = L => [...L].sort((a, b) => a - b)[L.length >> 1];
  for (const [mode, n, sab] of [['pass', 2, false], ['pass', 3, true], ['live', 2, true], ['live', 4, true]]) {
    const R = (await spread(import.meta.url, 'match', N, mode, n, sab)), L = R.flatMap(q => q.rounds); assert.equal(L.length, N * 3);
    console.log(`ok: ${mode}, ${n} players${sab ? ', sabotage' : ''}: ${L.length} rounds, typical end at item ${mid(L.map(q => q.items))}, van ${Math.round(100 * L.filter(q => q.how === 'van').length / L.length)}%, between 6 and 14: ${Math.round(100 * L.filter(q => q.how === 'crash' && q.items > 5 && q.items < 15).length / L.length)}%, ${mid(L.map(q => q.secs)).toFixed(0)} s played fast, sabotages a round ${(R.reduce((s, q) => s + q.strikes, 0) / L.length).toFixed(1)}`);
  }
  // The awkward cases, one by one.
  const two = () => { const M = new Match({ players: [{ name: 'A' }, { name: 'B' }], mode: 'pass' }, rng(3)); M.input(M.S.who, { k: 'go' }); return M; };
  { const M = two(), w = M.S.who; M.S.players[w].pts = 7; M.S.players[1 - w].pts = 4; M.input(w, { k: 'pick', n: 0 }); M.T.body('table', 5, 0.4, 0); M.T.body('table', -5, 0.4, 0); for (let i = 0; i < 60; i++) M.step(); assert.equal(M.S.phase, 'crash'); assert.equal(M.S.players[w].total, 0); assert.equal(M.S.players[1 - w].total, 4); console.log('ok: a collapse before the drop counts, and only the stacker loses points'); }
  { const M = two(), w = M.S.who; M.input(w, { k: 'pick', n: 0 }); M.S.item.kind = 'washer'; M.input(w, { k: 'drop', x: 2.4, y: 3, a: 0 }); while (M.S.phase === 'settle') M.step(); assert.equal(M.S.result.v, 'slip'); assert.equal(M.S.players[w].pts, 0); assert.equal(M.T.items.length, 0); console.log('ok: a slip at zero points stays at zero, and the item is gone'); }
  { const M = two(); assert.equal(M.last(), -1); M.S.players[0].pts = 3; assert.equal(M.last(), 1); M.S.players[1].total = 3; assert.equal(M.last(), -1); console.log('ok: nobody is last when it’s shared'); }
  { const M = two(), w = M.S.who; for (let i = 0; i < 3; i++) { M.input(M.S.who, { k: 'go' }); M.input(M.S.who, { k: 'pick', n: 0 }); const q = M.S.who; while (M.S.phase === 'place') { M.input(q, { k: 'drop', x: 0, y: M.T.top() + 1.4, a: 0 }); M.step(); } while (!['plot', 'ready'].includes(M.S.phase)) M.step(); if (M.S.phase === 'plot') M.input(q, { k: 'plot' }); } const d = JSON.parse(JSON.stringify(M.save())), L = Match.load(d, rng(4)); assert.equal(L.S.phase, 'ready'); assert.equal(L.T.items.length, M.T.items.length); L.input(L.S.who, { k: 'go' }); assert.equal(L.S.phase, 'pick'); console.log('ok: a saved match carries on'); }
}
