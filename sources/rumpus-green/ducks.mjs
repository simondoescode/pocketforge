// Finds a hiding place for the golden duck on each hole: far from the route, clear of everything, and possible to hit.
// node ducks.mjs [first]   prints the DUCKS list for holes.js
import { build, number, along, routeAt } from '../../apps/rumpus-green/course.js';
import { start, act, step, HZ, MOVE, RAIL, REST } from '../../apps/rumpus-green/sim.js';
import { HOLES } from '../../apps/rumpus-green/holes.js';
let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, len = Math.hypot, out = [];
for (let k = +(process.argv[2] || 0); k < HOLES.length; k++) {
  const C = build(number(k)), [x0, y0, x1, y1] = C.box, spots = [], total = along(C, 0, 0, 0).all;
  const toSeg = (q, x, y) => { const dx = q.bx - q.ax, dy = q.by - q.ay, u = Math.max(0, Math.min(1, ((x - q.ax) * dx + (y - q.ay) * dy) / (dx * dx + dy * dy))); return len(x - q.ax - dx * u, y - q.ay - dy * u); };
  for (let x = x0; x < x1; x += 0.3) for (let y = y0; y < y1; y += 0.3) {
    const h = C.floorAt(x, y), f = C.near(x, y).f; if (h < -99 || f.length !== 1 || f[0].gx || f[0].gy || f[0].belt || f[0].over) continue;
    if (C.segs.some(q => toSeg(q, x, y) < 0.48) || C.bumpers.some(b => len(x - b[0], y - b[1]) < b[2] + 0.45) || C.boxes.some(b => len(x - b[0], y - b[1]) < 1) || C.rotors.some(r => len(x - r.x, y - r.y) < r.len + 0.35)) continue;
    if (C.sliders.some(s => len(x - s.x, y - s.y) < s.w / 2 + 0.4 + Math.max(Math.abs(s.dx), Math.abs(s.dy)) * 0.6) || C.mirrors.some(m => len(x - m.x, y - m.y) < 1.3) || C.boosts.some(b => len(x - b.x, y - b.y) < 1.4) || C.rails.some(r => r.pts.some(p => len(x - p[0], y - p[1]) < 1.1))) continue;
    if (len(x - C.tee[0], y - C.tee[1]) < 5 || len(x - C.cup[0], y - C.cup[1]) < 2) continue; const a = along(C, x, y, h); if (a.off > 0.85) spots.push({ x, y, off: Math.min(a.off, 3.4) + rnd() * 0.7, s: a.s });
  }
  spots.sort((a, b) => b.off - a.off); let best = null;
  for (const q of spots.slice(0, 14)) {
    C.duck = [q.x, q.y, C.floorAt(q.x, q.y)]; let hit = 0; const N = 160;
    for (let i = 0; i < N; i++) {
      const S = start(C, 1, 1, { mode: 'turns', pranks: false, first: 0, limit: 0 }), b = S.balls[0], w = routeAt(C, Math.max(0, Math.min(total, q.s - 1 - rnd() * 9))); S.t = Math.floor(rnd() * 900);
      b.x = w[0]; b.y = w[1]; b.h = C.floorAt(b.x, b.y); const a = Math.atan2(q.y - b.y, q.x - b.x) + (rnd() - 0.5) * 0.3, v = 4 + rnd() * 8; act(C, S, { k: 'shot', p: 0, x: Math.cos(a) * v, y: Math.sin(a) * v });
      for (let t = 0; t < 7 * HZ && (b.m === MOVE || b.m === RAIL) && !S.duck; t++) step(C, S); if (S.duck) hit++;
    }
    const share = hit / N; if (share > 0.06 && (!best || q.off - Math.max(0, share - 0.4) > best.v)) best = { ...q, share, v: q.off - Math.max(0, share - 0.4) };
  }
  out.push(best ? `[${best.x.toFixed(2)}, ${best.y.toFixed(2)}]` : 'null'); console.error(String(k + 1).padStart(2), C.name.padEnd(22), best ? `off ${along(C, best.x, best.y, 0).off.toFixed(1)}, hit ${Math.round(best.share * 100)}%` : 'NOWHERE', spots.length);
}
console.log(`export const DUCKS = [${out.join(', ')}];`);
