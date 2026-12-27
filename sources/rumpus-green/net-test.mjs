// Four phones with slow, uneven links play every hole. All of them must end with the same result. node net-test.mjs
import assert from 'node:assert/strict';
import { Hole } from '../../apps/rumpus-green/match.js';
import { along, routeAt } from '../../apps/rumpus-green/course.js';
import { build, COUNT } from '../../apps/rumpus-green/course.js';
import { canShoot, checksum, PRANKS, PLACES, LAST_CALL, SUNK, HZ, copy } from '../../apps/rumpus-green/sim.js';
let now = 0, asks = 0, late = 0, won = 0; const N = 4, seen = {};
for (const mode of ['turns', 'scramble', 'race']) for (const n of [...Array(COUNT).keys(), ...Array.from({ length: 12 }, (_, i) => 1000 + i)]) {   // the last twelve are surprise holes
 
  const wire = [], phones = [], t0 = now + 200;
  const post = (from, to, m) => { const last = wire.filter(w => w.from === from && w.to === to).at(-1)?.at || 0; wire.push({ from, to, m: structuredClone(m), at: Math.max(last, now + 15 + Math.random() * (Math.random() < 0.05 ? 700 : 90)) }); };   // in order, sometimes slow
  for (let i = 0; i < N; i++) phones.push(new Hole({ n, t0, seed: 99 + n, players: N, opts: { mode, pranks: true, swing: n % 3 > 0, have: Array(N).fill(60), teams: n % 2 === 1, first: 0, order: n % 3 ? [2, 0, 3, 1] : undefined, putts: n % 2 ? build(n).par + 3 : 0, limit: mode === 'turns' ? 6 : 40 } }, () => now, { host: i === 0, me: i, send: m => { if (i === 0) { for (let j = 1; j < N; j++) post(0, j, m); } else post(i, 0, m); } }, () => {}));
  const end = now + 60000;
  while (now < end) {
    now += 16;
    for (let k = 0; k < wire.length; k++) if (wire[k].at <= now) { const w = wire.splice(k--, 1)[0], P = phones[w.to]; if (w.m.T === 'ask') { asks++; post(0, w.from, P.full()); } else { if (w.m.T === 'act' && w.m.a.t < P.S.t) late++; P.hear(w.m); } }
    phones.forEach((P, i) => {
      if (Math.random() < 0.97) P.update();                                        // phones miss frames
      const b = P.S.balls[i];
      if (canShoot(P.S, i) && Math.random() < 0.05) { const w = routeAt(P.C, along(P.C, b.x, b.y, b.h).s + 3), a = Math.atan2(w[1] - b.y, w[0] - b.x) + Math.random() - 0.5, v = 2 + Math.random() * 12; P.do({ k: 'shot', p: i, x: Math.cos(a) * v, y: Math.sin(a) * v }); }
      if (b.hand.length && Math.random() < 0.01) { seen[b.hand[0]] = (seen[b.hand[0]] || 0) + 1; const o = P.S.balls[(i + 1) % N]; P.do({ k: 'prank', p: i, kind: b.hand[0], x: o.x + 0.9, y: o.y + 0.5 }); }
    });
    if (phones.every(P => P.S.over) && !wire.length) break;
  }
  for (let k = 0; k < 200; k++) { now += 16; for (let q = 0; q < wire.length; q++) if (wire[q].at <= now) { const w = wire.splice(q--, 1)[0]; if (w.m.T === 'ask') { asks++; post(0, w.from, phones[0].full()); } else phones[w.to].hear(w.m); } phones.forEach(P => P.update()); }
  now += 16; phones.forEach(P => P.update());
  const key = P => JSON.stringify(P.S.balls.map(b => [b.x, b.y, b.m, b.n, b.pts, b.hand]));
  phones.forEach((P, i) => assert.equal(key(P), key(phones[0]), `${mode} ${build(n).name}: phone ${i} disagrees`));
  if (mode === 'race') {                                                        // the order in the cup is all that counts
    const S = phones[0].S, inn = S.balls.filter(b => b.m === SUNK).sort((a, b) => a.at - b.at); assert.ok(S.over, 'a race ends');
    assert.deepEqual(inn.map(b => b.pts).sort((a, b) => b - a), PLACES.slice(0, inn.length)); inn.forEach((b, i) => { if (i && b.at > inn[i - 1].at) assert.ok(b.pts < inn[i - 1].pts); }); assert.ok(S.balls.every(b => b.m === SUNK || !b.pts));
    if (inn.length) { won++; assert.ok(S.over <= inn[0].at + (LAST_CALL + 0.1) * HZ, 'last call'); if (inn.length > 2) assert.ok(S.over <= inn[2].at + 3); }
  }
}
assert.deepEqual(Object.keys(seen).sort(), [...PRANKS].sort(), 'every prank was tried');
console.log('ok: 4 phones agree on all ' + COUNT + ' holes, after dark too, and 12 surprise holes, in all three modes |', won, 'races won |', late, 'late actions rewound |', asks, 'full copies needed');
