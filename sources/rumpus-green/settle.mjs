// Wild putts and pranks from four players on every hole: every putt must come to rest. node settle.mjs [from-to]
import { build, along, routeAt } from '../../apps/rumpus-green/course.js';
import * as M from '../../apps/rumpus-green/sim.js';
let bad = 0; const [from, to] = (process.argv[2] || '0-17').split('-').map(Number);
for (let n = from; n <= to; n++) {
  const C = build(n); let max = 0;
  for (let k = 0; k < 100 && max < 40 * M.HZ; k++) {
    const S = M.start(C, 4, k * 7 + n, { mode: 'turns', pranks: true, first: 0, limit: 0 });
    while (!S.over && max < 40 * M.HZ) {
      if (M.canShoot(S, S.turn)) {
        const b = S.balls[S.turn], w = routeAt(C, along(C, b.x, b.y, b.h).s + 3), a = Math.atan2(w[1] - b.y, w[0] - b.x) + Math.random() * 0.8 - 0.4, v = 2 + Math.random() * 11;
        S.balls.forEach((q, p) => { if (q.hand[0] && Math.random() < 0.4) M.act(C, S, { k: 'prank', p, kind: q.hand[0], x: b.x + Math.random() * 2 - 1, y: b.y + Math.random() * 2 }); });
        M.act(C, S, { k: 'shot', p: S.turn, x: Math.cos(a) * v, y: Math.sin(a) * v });
      }
      M.step(C, S); if (!M.canShoot(S, S.turn)) max = Math.max(max, S.t - S.since);
    }
  }
  if (max > 25 * M.HZ) bad++; console.log(max > 25 * M.HZ ? 'BAD' : 'ok ', C.name.padEnd(18), 'longest putt', (max / M.HZ).toFixed(1), 's');
}
if (bad) process.exit(1);
