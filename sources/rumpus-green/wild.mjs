// Plays the surprise courses of random.js: node wild.mjs from to   (course numbers, each with six holes)
// A hole is sound if a sharp computer player gets in, at par or a little over, on one of a few tries.
import { build } from '../../apps/rumpus-green/course.js';
import { numberFor } from '../../apps/rumpus-green/random.js';
import { start, act, step, checksum, HZ, SUNK } from '../../apps/rumpus-green/sim.js';
import { think, wobble } from '../../apps/rumpus-green/bot.js';
const [, , from = 0, to = 10] = process.argv, over = {}; let bad = 0, slow = 0;
for (let c = +from; c < +to; c++) for (let i = 0; i < 6; i++) {
  const n = numberFor('course ' + c, i), C = build(n); let best = 99;
  for (let k = 0; k < 4 && best > C.par; k++) {
    const S = start(C, 1, 7 + k, { mode: 'turns', pranks: false, first: 0, limit: 0 }), log = [];
    while (!S.over && S.t < 400 * HZ) {
      const t0 = performance.now(), it = think(C, S, 0, 0); let r; do r = it.next(); while (!r.done); slow = Math.max(slow, performance.now() - t0);
      const a = { k: 'shot', p: 0, ...wobble(r.value, 2), t: S.t }; log.push(a); act(C, S, a); do step(C, S); while (S.phase === 'roll' && !S.over);
    }
    if (S.balls[0].m === SUNK) best = Math.min(best, S.balls[0].n);
    const A = start(C, 1, 7 + k, S.opts); let j = 0; while (A.t < S.t) { while (log[j]?.t === A.t) act(C, A, log[j++]); step(C, A); } if (checksum(A) !== checksum(S)) throw new Error('not repeatable: ' + n);
  }
  const d = best === 99 ? 'never in' : best - C.par; over[d] = (over[d] || 0) + 1; if (best > C.par + 1) { bad++; console.log('look at', n, C.name, 'par', C.par, 'best', best === 99 ? 'never in' : best); }
}
console.log(JSON.stringify(over), bad, 'to look at');
