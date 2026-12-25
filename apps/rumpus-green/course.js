// Turns a hole's data into what the physics needs: floors to stand on and edges to bounce off.
import { len } from './maths.js';
import { HOLES } from './holes.js';

export const KERB = 0.32;
export const heightOn = (f, x, y) => f.c + f.gx * x + f.gy * y;
export function inside(p, x, y, pad = 1e-4) {
  for (let i = 0; i < p.length; i++) {
    const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length];
    if ((bx - ax) * (y - ay) - (by - ay) * (x - ax) < -pad) return false;
  }
  return true;
}
const done = [];
export function build(n) { return done[n] ||= make(HOLES[n], n); }

export function make(H, n = 0) {
  const segs = [], kerbs = [], C = { ...H, n, segs, kerbs };
  for (const k of ['blocks', 'walls', 'gaps', 'bumpers', 'rotors', 'sliders', 'gates', 'rails', 'boosts', 'patches', 'boxes']) C[k] = H[k] || [];
  const seg = (ax, ay, bx, by, ta, tb, r = 0, face = false) => segs.push({ ax, ay, bx, by, ta, tb, r, face, x0: Math.min(ax, bx) - 0.5, x1: Math.max(ax, bx) + 0.5, y0: Math.min(ay, by) - 0.5, y1: Math.max(ay, by) + 0.5 });
  // The part of the edge a-b that c-d lies along, as distances from a, or null.
  const overlap = (a, b, c, d, L) => {
    const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
    for (const q of [c, d]) if (Math.abs((q[0] - a[0]) * uy - (q[1] - a[1]) * ux) > 0.01) return null;
    const s = (c[0] - a[0]) * ux + (c[1] - a[1]) * uy, t = (d[0] - a[0]) * ux + (d[1] - a[1]) * uy;
    const lo = Math.max(0, Math.min(s, t)), hi = Math.min(L, Math.max(s, t));
    return hi - lo > 0.02 ? [lo, hi] : null;
  };
  for (const f of H.floors) for (let i = 0; i < f.p.length; i++) {
    const a = f.p[i], b = f.p[(i + 1) % f.p.length], L = len(b[0] - a[0], b[1] - a[1]);
    if (L < 0.02) continue;
    const at = s => [a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L];
    let free = [[0, L]];
    const cut = ([lo, hi]) => { free = free.flatMap(([s, t]) => [[s, Math.min(t, lo)], [Math.max(s, hi), t]].filter(([p, q]) => q - p > 0.02)); };
    for (const g of H.floors) {
      if (g === f) continue;
      for (let j = 0; j < g.p.length; j++) {
        const o = overlap(a, b, g.p[j], g.p[(j + 1) % g.p.length], L);
        if (!o) continue;
        cut(o);
        const p = at(o[0]), q = at(o[1]), hp = heightOn(f, ...p), hq = heightOn(f, ...q);
        if (hp > heightOn(g, ...p) + 0.06 || hq > heightOn(g, ...q) + 0.06) seg(...p, ...q, hp, hq, 0, true);   // a step, solid from below
      }
    }
    for (const g of C.gaps) {
      const o = overlap(a, b, [g[0], g[1]], [g[2], g[3]], L);
      if (o) { cut(o); const p = at(o[0]), q = at(o[1]); seg(...p, ...q, heightOn(f, ...p), heightOn(f, ...q), 0, true); }
    }
    for (const [s, t] of free) {
      const p = at(s), q = at(t), hp = heightOn(f, ...p), hq = heightOn(f, ...q);
      seg(...p, ...q, hp + KERB, hq + KERB); kerbs.push({ a: p, b: q, ha: hp, hb: hq });
    }
  }
  const floorAt = (x, y) => H.floors.reduce((m, f) => inside(f.p, x, y, 0.02) ? Math.max(m, heightOn(f, x, y)) : m, -1e9);
  C.floorAt = floorAt;
  for (const b of C.blocks) { b.h = Math.max(...b.p.map(q => floorAt(...q))); b.p.forEach((q, i) => { const r = b.p[(i + 1) % b.p.length]; seg(...q, ...r, b.h + b.top, b.h + b.top); }); }
  for (const w of C.walls) { const ha = floorAt(w[0], w[1]) + KERB, hb = floorAt(w[2], w[3]) + KERB; seg(...w, ha, hb, 0.1); }
  C.rails = C.rails.map(r => { const at = [0]; for (let i = 1; i < r.pts.length; i++) { const p = r.pts[i - 1], q = r.pts[i], dx = q[0] - p[0], dy = q[1] - p[1], dh = q[2] - p[2]; at.push(at[i - 1] + Math.sqrt(dx * dx + dy * dy + dh * dh)); } return { ...r, at, L: at[at.length - 1] }; });
  C.low = Math.min(...H.floors.map(f => Math.min(...f.p.map(q => heightOn(f, ...q)))));
  const xs = H.floors.flatMap(f => f.p.map(q => q[0])), ys = H.floors.flatMap(f => f.p.map(q => q[1]));
  C.box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  return C;
}
// How far there is still to go along the hole's route. Computer players use it to judge a putt.
export function toGo(C, x, y) {
  const w = C.way; let best = 1e9, rest = 0;
  for (let i = w.length - 1; i > 0; i--) {
    const [ax, ay] = w[i - 1], [bx, by] = w[i], L = len(bx - ax, by - ay), s = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / (L * L)));
    const d = len(x - ax - (bx - ax) * s, y - ay - (by - ay) * s) * 1.6 + (1 - s) * L + rest;
    if (d < best) best = d;
    rest += L;
  }
  return best;
}
