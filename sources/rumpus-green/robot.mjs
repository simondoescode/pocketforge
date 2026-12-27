// Plays every hole with the game's own physics. node robot.mjs [hole] [rounds] [moon|ice]
// A hole number from 1000 up is a hole of a surprise course, see random.js. Numbers below that are the ones stars are saved under: see number() in course.js.
import { build, COUNT } from '../../apps/rumpus-green/course.js';
import { start, act, step, copy, checksum, HZ, SUNK } from '../../apps/rumpus-green/sim.js';
import { think, wobble } from '../../apps/rumpus-green/bot.js';
const only = process.argv[2] ?? 'all', rounds = +(process.argv[3] || 1), twist = process.argv[4] || '', name = n => build(n).name;
function play(n, skill) {
  const C = build(n), S = start(C, 1, 7 + n, { mode: 'turns', pranks: false, first: 0, limit: 0, twist, putts: C.par + 3 }), log = [], ev = [];
  while (!S.over && S.t < 400 * HZ) {
    const it = think(C, S, 0, 0); let r; do r = it.next(); while (!r.done);
    const s = wobble(r.value, skill), a = { k: 'shot', p: 0, ...s, t: S.t }; log.push(a); act(C, S, a, ev);
    do step(C, S, ev); while (S.phase === 'roll' && !S.over);
  }
  // The same putts again must land in exactly the same place.
  const A = start(C, 1, 7 + n, S.opts); let i = 0;
  while (A.t < S.t) { while (log[i]?.t === A.t) act(C, A, log[i++]); step(C, A); }
  if (checksum(A) !== checksum(S)) throw new Error('not repeatable: ' + name(n));
  return { n: S.balls[0].n, sunk: S.balls[0].m === SUNK, wet: ev.filter(e => e.k === 'splash').length };
}
let bad = 0;
for (const n of only === 'all' ? Array.from({ length: COUNT }, (_, i) => i) : [+only]) {
  const sharp = Array.from({ length: rounds }, () => play(n, 2)), mid = Array.from({ length: rounds }, () => play(n, 1)), best = Math.min(...sharp.map(r => r.sunk ? r.n : 99));
  const t0 = performance.now(), ok = best <= build(n).par; if (!ok) bad++;
  console.log(ok ? 'ok ' : 'BAD', String(n < 1000 ? n + 1 : n).padStart(2), name(n).padEnd(26), 'par', build(n).par, '| sharp', sharp.map(r => r.sunk ? r.n : 'X').join(' '), '| normal', mid.map(r => (r.sunk ? r.n : 'X') + (r.wet ? '~' : '')).join(' '));
}
if (bad) { console.log(bad, 'holes need work'); process.exit(1); }
