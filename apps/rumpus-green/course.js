// Turns a hole's data into what the physics needs: floors to stand on and edges to bounce off.
import { len } from './maths.js';
import { COURSES, HOLES, DUCKS } from './holes.js';
import { FIRST, randomHole } from './random.js';

export const KERB = 0.32;
export const heightOn = (f, x, y) => f.c + f.gx * x + f.gy * y;
export function inside(p, x, y, pad = 1e-4) {
  for (let i = 0; i < p.length; i++) {
    const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length];
    if ((bx - ax) * (y - ay) - (by - ay) * (x - ax) < -pad) return false;
  }
  return true;
}
const done = [], wild = new Map();
HOLES.forEach((H, k) => { if (DUCKS[k]) H.duck = DUCKS[k]; });
// Every hole can also be played flipped left to right, after dark. A hole's number never changes, because stars are saved
// under it: 0 to 17 are the first three places and 18 to 35 the same after dark, the next two have six and six, and from 60 on
// every hole is followed by itself after dark. So new holes go at the end of the list, whatever place they are in.
export const number = (k, dark) => k >= 30 ? k * 2 + (dark ? 1 : 0) : k < 18 ? k + (dark ? 18 : 0) : 36 + (Math.floor(k / 6) - 3) * 12 + k % 6 + (dark ? 6 : 0);
export const holeOf = n => n >= 60 ? n >> 1 : n < 36 ? n % 18 : 18 + Math.floor((n - 36) / 12) * 6 + (n - 36) % 6;
export const isDark = n => n >= 60 ? n % 2 === 1 : n < 36 ? n >= 18 : (n - 36) % 12 > 5;
export const COUNT = HOLES.length * 2;
// The holes of a place in playing order, as places in HOLES.
export const holesIn = c => HOLES.map((h, k) => k).filter(k => HOLES[k].course === c);
COURSES.forEach((c, i) => holesIn(i).forEach((k, j) => { HOLES[k].no = j + 1; }));
// From FIRST on, a number stands for a hole of a surprise course (see random.js).
export function build(n) {
  if (n >= FIRST) { if (!wild.has(n)) { if (wild.size > 40) wild.clear(); wild.set(n, make(randomHole(n), n)); } return wild.get(n); }
  return done[n] ||= make(isDark(n) ? flip(HOLES[holeOf(n)]) : HOLES[holeOf(n)], n);
}
function flip(H) {
  const at = ([x, y, ...z]) => [-x, y, ...z], back = p => p.map(at).reverse(), side = o => ({ ...o, x: -o.x }), line = ([a, b, c, d]) => [-a, b, -c, d];
  return { ...H, dark: true, tee: at(H.tee), cup: at(H.cup), way: H.way.map(at), floors: H.floors.map(f => ({ ...f, p: back(f.p), gx: -f.gx, ...(f.belt && { belt: at(f.belt) }) })),
    blocks: H.blocks.map(b => ({ ...b, p: back(b.p), a: -b.a })), walls: H.walls.map(line), gaps: H.gaps.map(line), bumpers: H.bumpers.map(at), boxes: H.boxes.map(at), patches: H.patches.map(side),
    mills: H.mills.map(m => ({ ...side(m), a: -m.a, w: -m.w })), gates: H.gates.map(g => ({ ...g, a: at(g.a), b: at(g.b), ...(g.every ? { x: -g.x, turn: -g.turn } : { w: -g.w }) })), rotors: H.rotors.map(r => ({ ...side(r), w: -r.w })),
    sliders: H.sliders.map(s => ({ ...side(s), dx: -s.dx, a: -s.a, fx: -s.fx, ry: -s.ry })), boosts: H.boosts.map(b => ({ ...side(b), d: at(b.d), a: -b.a })), jets: H.jets.map(b => ({ ...side(b), d: at(b.d), a: -b.a })),
    duck: H.duck && at(H.duck), mirrors: H.mirrors.map(m => ({ ...side(m), n: at(m.n) })), cracks: (H.cracks || []).map(q => ({ ...q, a: at(q.a), b: at(q.b) })), eyes: (H.eyes || []).map(e => ({ ...side(e), dx: -e.dx })), lifts: (H.lifts || []).map(q => ({ ...side(q), fx: -q.fx, a: -q.a })), rails: H.rails.map(r => ({ ...r, pts: r.pts.map(at), ...(r.x !== undefined && { x: -r.x }), ...(r.side && { side: [r.side[0], -r.side[1]] }) })) };
}

export function make(H, n = 0) {
  const segs = [], kerbs = [], C = { ...H, n, segs, kerbs };
  for (const k of ['blocks', 'walls', 'gaps', 'mills', 'bumpers', 'rotors', 'sliders', 'gates', 'rails', 'boosts', 'jets', 'patches', 'boxes', 'mirrors', 'cracks', 'eyes', 'lifts']) C[k] = H[k] || [];
  const seg = (ax, ay, bx, by, ta, tb, r = 0, face = false, lo = -1e9) => segs.push({ ax, ay, bx, by, ta, tb, r, face, lo, x0: Math.min(ax, bx) - 0.5, x1: Math.max(ax, bx) + 0.5, y0: Math.min(ay, by) - 0.5, y1: Math.max(ay, by) + 0.5 });
  // The part of the edge a-b that c-d lies along, as distances from a, or null.
  const overlap = (a, b, c, d, L) => {
    const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
    for (const q of [c, d]) if (Math.abs((q[0] - a[0]) * uy - (q[1] - a[1]) * ux) > 0.01) return null;
    const s = (c[0] - a[0]) * ux + (c[1] - a[1]) * uy, t = (d[0] - a[0]) * ux + (d[1] - a[1]) * uy;
    const lo = Math.max(0, Math.min(s, t)), hi = Math.min(L, Math.max(s, t));
    return hi - lo > 0.02 ? [lo, hi] : null;
  };
  for (const f of H.floors) for (let i = 0; i < f.p.length; i++) {
    const a = f.p[i], b = f.p[(i + 1) % f.p.length], L = len(b[0] - a[0], b[1] - a[1]), under = f.over ? 0.5 : 1e9;              // a ball can pass below a bridge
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
      seg(...p, ...q, hp + KERB, hq + KERB, 0, false, Math.min(hp, hq) - under); kerbs.push({ a: p, b: q, ha: hp, hb: hq, over: f.over, lift: f.lift });
    }
  }
  // Only look at what is near: every one-step square knows its own floors.
  const grid = new Map(), NONE = { f: [], s: [] }, cell = (i, j) => { const k = i * 1000 + j; let c = grid.get(k); if (!c) grid.set(k, c = { f: [], s: [] }); return c; };
  C.near = (x, y) => grid.get(Math.floor(x) * 1000 + Math.floor(y)) || NONE;
  for (const f of H.floors) { const xs = f.p.map(q => q[0]), ys = f.p.map(q => q[1]); for (let i = Math.floor(Math.min(...xs) - 0.03); i <= Math.floor(Math.max(...xs) + 0.03); i++) for (let j = Math.floor(Math.min(...ys) - 0.03); j <= Math.floor(Math.max(...ys) + 0.03); j++) cell(i, j).f.push(f); }
  const floorAt = (x, y) => C.near(x, y).f.reduce((m, f) => inside(f.p, x, y, 0.02) ? Math.max(m, heightOn(f, x, y)) : m, -1e9);
  C.floorAt = floorAt;
  for (const b of C.blocks) { b.h = Math.max(...b.p.map(q => floorAt(...q))); b.p.forEach((q, i) => { const r = b.p[(i + 1) % b.p.length]; seg(...q, ...r, b.h + b.top, b.h + b.top); }); }
  for (const w of C.walls) { const ha = floorAt(w[0], w[1]) + KERB, hb = floorAt(w[2], w[3]) + KERB; seg(...w, ha, hb, 0.1); }
  for (const q of segs) for (let i = Math.floor(q.x0); i <= Math.floor(q.x1); i++) for (let j = Math.floor(q.y0); j <= Math.floor(q.y1); j++) cell(i, j).s.push(q);
  C.rails = C.rails.map(r => { const at = [0]; for (let i = 1; i < r.pts.length; i++) { const p = r.pts[i - 1], q = r.pts[i], dx = q[0] - p[0], dy = q[1] - p[1], dh = q[2] - p[2]; at.push(at[i - 1] + Math.sqrt(dx * dx + dy * dy + dh * dh)); } return { ...r, at, L: at[at.length - 1] }; });
  for (const b of [...C.boosts, ...C.jets]) b.h = floorAt(b.x, b.y);
  C.boxH = C.boxes.map(q => floorAt(...q));
  if (C.duck) C.duck = [C.duck[0], C.duck[1], floorAt(C.duck[0], C.duck[1])];
  C.high = Math.max(...H.floors.map(f => Math.max(...f.p.map(q => heightOn(f, ...q)))));
  C.low = Math.min(...H.floors.map(f => Math.min(...f.p.map(q => heightOn(f, ...q)))));
  const xs = H.floors.flatMap(f => f.p.map(q => q[0])), ys = H.floors.flatMap(f => f.p.map(q => q[1]));
  C.box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  return C;
}
// Where a ball is along the hole's route: how far it has come, how far there is to go, and how far off to the side.
export function along(C, x, y, h) {
  const w = C.way, at = C.dist ||= w.reduce((d, q, i) => { if (i) d.push(d[i - 1] + len(q[0] - w[i - 1][0], q[1] - w[i - 1][1])); else d.push(0); return d; }, []), all = at[at.length - 1];
  let best = 1e9, s = 0;
  for (let i = 1; i < w.length; i++) {
    const [ax, ay, ah] = w[i - 1], [bx, by, bh] = w[i], L = at[i] - at[i - 1]; if (L < 1e-6) continue;
    const u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / (L * L))), off = len(x - ax - (bx - ax) * u, y - ay - (by - ay) * u) + 3 * Math.max(0, Math.abs(ah + (bh - ah) * u - h) - 0.5);
    if (off < best - 1e-9) { best = off; s = at[i - 1] + u * L; }
  }
  return { s, off: best, left: all - s, all };
}
export function routeAt(C, s) {
  const w = C.way, at = C.dist; if (s <= 0) return w[0]; for (let i = 1; i < w.length; i++) if (at[i] >= s) { const u = (s - at[i - 1]) / (at[i] - at[i - 1] || 1), a = w[i - 1], b = w[i]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; } return w[w.length - 1];
}
// Computer players judge a putt by this. Being off to one side costs a little.
export const toGo = (C, x, y, h) => { const r = along(C, x, y, h); return r.left + r.off * 0.7; };
