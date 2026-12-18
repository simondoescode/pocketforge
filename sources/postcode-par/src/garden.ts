// Gardens: a back garden and a front garden for each house, worked out from where the street is, plus street trees.
// Lawns are painted into the ground art everywhere. The 3D dressing (garden fences, front walls and hedges, sheds,
// shrubs, garden and street trees) is only scenery: it is kept out of every hole's fairway and rough, and the ball
// never touches it, so the holes play exactly as before.
import { SIZE, ROAD, BLD, WATER, FAIR, HEAVY, GREEN_R, Building, Feature, Tree, Pt, mulberry, hash2 } from './map';
import { Hole, corridorWidth, BAND, pathLen } from './course';

export interface Plot { pts: Pt[]; front: boolean; lawn: string; paved: boolean; patio?: Pt[]; path?: Pt[] }
/** k: 0 panel fence, 1 hedge, 2 brick wall */
export interface GFence { a: Pt; b: Pt; k: number; h: number; col: number }
export interface Shrub { x: number; y: number; r: number; col: number }
export interface Shed { x: number; y: number; ux: number; uy: number; hl: number; hw: number; h: number; col: number }
export interface Gardens { plots: Plot[]; fences: GFence[]; shrubs: Shrub[]; sheds: Shed[]; trees: Tree[] }

const LAWNS = ['#78c552', '#84cc5c', '#6fbb4c', '#8fd364', '#6cb348'];
const FENCE_COLS = [0x8b6a48, 0x7a5c3e, 0x9a7a55, 0x6f5a44];
const HEDGE_COLS = [0x2f8038, 0x3a8c3c, 0x2a7034];
const SHRUB_COLS = [0x3f9a3c, 0x52ad45, 0x2f8a40, 0x6fbd4a, 0x34823f, 0x4a9a3e];
const FLOWER_COLS = [0xf07ab8, 0xffd84a, 0xf4f4ff, 0xe85a5a];
const SHED_COLS = [0x7a5a3a, 0x3f8a6a, 0x8a6a4a, 0x4a6e9a];

/** 2 m grid of the ground any hole can be played on (fairway plus rough, with a little to spare). */
export function playMask(holes: Hole[]) {
  const N = SIZE / 2, m = new Uint8Array(N * N);
  const disk = (cx: number, cy: number, r: number) => {
    const x0 = Math.max(0, Math.floor((cx - r) / 2)), x1 = Math.min(N - 1, Math.ceil((cx + r) / 2)), y0 = Math.max(0, Math.floor((cy - r) / 2)), y1 = Math.min(N - 1, Math.ceil((cy + r) / 2));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if ((x * 2 + 1 - cx) ** 2 + (y * 2 + 1 - cy) ** 2 <= r * r) m[y * N + x] = 1;
  };
  for (const h of holes) {
    const L = pathLen(h.path); let s = 0;
    for (let i = 1; i < h.path.length; i++) {
      const a = h.path[i - 1], b = h.path[i], seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let t = 0; t < seg; t += 2) disk(a[0] + (b[0] - a[0]) * t / seg, a[1] + (b[1] - a[1]) * t / seg, corridorWidth(s + t, L, h.par, h.ease || 0) + BAND + 3);
      s += seg;
    }
    disk(h.tee.x, h.tee.y, 7 + BAND + 3); disk(h.cup.x, h.cup.y, GREEN_R + 6 + BAND + 3);
  }
  return (x: number, y: number) => x < 0 || y < 0 || x >= SIZE || y >= SIZE || m[((y / 2) | 0) * N + ((x / 2) | 0)] === 1;
}

export function buildGardens(blds: Building[], F: Feature[], cls: Uint8Array, bid: Int32Array, holes: Hole[], seed: number, low: boolean): Gardens {
  const plots: Plot[] = [], fences: GFence[] = [], shrubs: Shrub[] = [], sheds: Shed[] = [], trees: Tree[] = [];
  const inPlay = playMask(holes), rnd = mulberry(seed ^ 0x6a4d);
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= SIZE || y >= SIZE) ? -1 : cls[(y | 0) * SIZE + (x | 0)];
  const own = (x: number, y: number, id: number) => x >= 0 && y >= 0 && x < SIZE && y < SIZE && bid[(y | 0) * SIZE + (x | 0)] === id;
  const caps = { shrubs: low ? 300 : 1600, trees: low ? 80 : 300, sheds: low ? 120 : 420 };
  /** a line is the same line whichever house it is measured from: key it on where it sits, not who drew it */
  const lineKey = (p: Pt, d: Pt) => { const s = d[0] + d[1] * 0.001 > 0 ? 1 : -1; return hash2(Math.round((p[0] * d[0] + p[1] * d[1]) * s), Math.round(Math.atan2(d[1] * s, d[0] * s) * 20)); };
  const addFence = (a: Pt, b: Pt, k: number, h: number, col: number) => {
    // drop the bits in play, keep the rest
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.4) return;
    const n = Math.max(1, Math.ceil(L / 2)); let start = -1;
    for (let i = 0; i <= n; i++) {
      const x = a[0] + (b[0] - a[0]) * i / n, y = a[1] + (b[1] - a[1]) * i / n, ok = !inPlay(x, y) && i < n + 1;
      if (ok && start < 0) start = i;
      if ((!ok || i === n) && start >= 0) {
        const e = ok ? i : i - 1;
        if (e > start) fences.push({ a: [a[0] + (b[0] - a[0]) * start / n, a[1] + (b[1] - a[1]) * start / n], b: [a[0] + (b[0] - a[0]) * e / n, a[1] + (b[1] - a[1]) * e / n], k, h, col });
        start = -1;
      }
    }
  };
  const P = (o: Pt, d: Pt, t: number): Pt => [o[0] + d[0] * t, o[1] + d[1] * t];

  for (const b of blds) {
    if (!b.house || b.roof === 'flat') continue;
    const U: Pt = [b.ux, b.uy], V: Pt = [-b.uy, b.ux], c: Pt = [b.cx, b.cy];
    // which way is the street? walk out of each side of the house until something stops us
    const dirs: [Pt, number][] = [[V, b.hw], [[-V[0], -V[1]], b.hw], [U, b.hl], [[-U[0], -U[1]], b.hl]];
    const look = dirs.map(([d, ext]) => {
      for (let t = ext + 0.25; t < ext + 40; t += 0.5) {
        const [x, y] = P(c, d, t); if (own(x, y, b.id)) continue;
        const k = at(x, y);
        if (k === ROAD) return { hit: 'road', t };
        if (k === BLD) return { hit: 'bld', t };
        if (k === WATER || k === -1 || k === FAIR || k === HEAVY) return { hit: 'edge', t };
      }
      return { hit: 'none', t: ext + 40 };
    });
    let fi = -1;
    for (let i = 0; i < 4; i++) if (look[i].hit === 'road' && look[i].t - dirs[i][1] < 16 && (fi < 0 || look[i].t - dirs[i][1] < look[fi].t - dirs[fi][1])) fi = i;
    if (fi < 0) continue;
    const bi = fi ^ 1, [B, wall] = dirs[bi], Fd = dirs[fi][0], hp = dirs[fi < 2 ? 2 : 0][1], Pd: Pt = [-B[1], B[0]];
    const r = mulberry(b.id * 7919 + seed);
    // plot sides: halfway to the next house, or a few metres if it's detached and on its own
    const sideExt = (s: number) => {
      const o = P(P(c, B, wall - 0.6), Pd, s * hp);
      for (let t = 0.3; t < 10; t += 0.5) { const [x, y] = P(o, Pd, s * t); if (own(x, y, b.id)) continue; const k = at(x, y); if (k === BLD) return Math.max(0, t / 2 - 0.15); if (k === ROAD || k === WATER || k === -1) return Math.max(0, t - 1.2); }
      return 3;
    };
    const eR = sideExt(1), eL = sideExt(-1), wR = hp + eR, wL = hp + eL;

    // ---- back garden ----
    const bk = look[bi], room = bk.t - wall;
    let depth = bk.hit === 'bld' ? room / 2 - 0.1 : bk.hit === 'road' ? room - 2 : bk.hit === 'edge' ? room - 0.5 : 10 + r() * 6;
    depth = Math.min(depth, 24);
    if (depth >= 2.5) {
      const base = P(c, B, wall), far = P(base, B, depth);
      const q0 = P(base, Pd, wR), q1 = P(base, Pd, -wL), q2 = P(far, Pd, -wL), q3 = P(far, Pd, wR);
      const pd = Math.min(2.4, depth * 0.3);
      plots.push({ pts: [q0, q1, q2, q3], front: false, lawn: LAWNS[(r() * LAWNS.length) | 0], paved: false, patio: [q0, q1, P(q1, B, pd), P(q0, B, pd)] });
      // side fences start where the house (or its back extension) ends
      for (const [s, w] of [[1, wR], [-1, wL]] as [number, number][]) {
        const o = P(base, Pd, s * w); let t0 = 0;
        while (t0 < depth && own(...P(P(o, Pd, -s * 0.4), B, t0 + 0.2), b.id)) t0 += 0.5;
        if (depth - t0 > 1) addFence(P(o, B, t0), P(o, B, depth), 0, 1.6, FENCE_COLS[(lineKey(o, Pd) * 4) | 0]);
      }
      // the back boundary: shared with the garden behind, so it's decided by the line, not the house
      const kk = lineKey(far, B), kind = kk < 0.2 ? 1 : kk < 0.32 ? 2 : 0;
      if (bk.hit !== 'edge') addFence(q3, q2, kind, kind === 1 ? 1.7 : 1.7, kind === 1 ? HEDGE_COLS[(kk * 30 | 0) % 3] : kind === 2 ? 0x9e5c45 : FENCE_COLS[(kk * 40 | 0) % 4]);
      // shrubs along the edges, a tree in some long gardens, a shed at the end of some
      const n = 1 + ((r() * 3) | 0);
      for (let i = 0; i < n && shrubs.length < caps.shrubs; i++) {
        const along = pd + 0.8 + r() * Math.max(0.1, depth - pd - 1.6), s = r() < 0.5 ? 1 : -1, w = s > 0 ? wR : wL;
        const p = P(P(base, B, along), Pd, s * Math.max(0, w - 0.7));
        if (!inPlay(p[0], p[1]) && !own(p[0], p[1], b.id) && at(p[0], p[1]) !== BLD) shrubs.push({ x: p[0], y: p[1], r: 0.5 + r() * 0.5, col: r() < 0.14 ? FLOWER_COLS[(r() * 4) | 0] : SHRUB_COLS[(r() * SHRUB_COLS.length) | 0] });
      }
      if (depth > 9 && r() < 0.35 && trees.length < caps.trees) {
        const p = P(P(base, B, depth * 0.72), Pd, (r() - 0.5) * (wR + wL) * 0.6);
        if (!inPlay(p[0], p[1]) && at(p[0], p[1]) !== BLD) { const rr = 1.5 + r() * 0.9, tr = 1.2 + r() * 0.8; trees.push({ x: p[0], y: p[1], r: rr, trunk: tr, cy: tr + rr * 0.85, kind: r() < 0.3 ? 1 : 0 }); }
      }
      if (depth > 8 && wR + wL > 3.6 && r() < 0.3 && sheds.length < caps.sheds) {
        const s = r() < 0.5 ? 1 : -1, w = s > 0 ? wR : wL, p = P(P(far, B, -1.3), Pd, s * (w - 1.3));
        if (!inPlay(p[0], p[1]) && at(p[0], p[1]) !== BLD) sheds.push({ x: p[0], y: p[1], ux: Pd[0], uy: Pd[1], hl: 1.1, hw: 0.9, h: 2.1, col: SHED_COLS[(r() * 4) | 0] });
      }
    }

    // ---- front garden ----
    const fl = look[fi], fd = fl.t - wall - 1.8;
    if (fd >= 1) {
      const base = P(c, Fd, wall), edge = P(base, Fd, fd), wr = Math.min(wR, hp + 2), wl = Math.min(wL, hp + 2);
      const paved = fd < 2.3 || r() < 0.25;
      // a path from the gate to the door (terraces: front doors sit to one side)
      const door = P(edge, Pd, (r() - 0.5) * hp);
      plots.push({ pts: [P(base, Pd, wr), P(base, Pd, -wl), P(edge, Pd, -wl), P(edge, Pd, wr)], front: true, lawn: LAWNS[(r() * LAWNS.length) | 0], paved, path: [P(door, Fd, -fd), door] });
      // the front boundary is decided per street row (the same low wall or hedge all along)
      const kk = lineKey(edge, Fd);
      if (kk > 0.15) {
        const kind = kk < 0.45 ? 1 : 2, h = kind === 1 ? 1.0 : 0.75, col = kind === 1 ? HEDGE_COLS[(kk * 30 | 0) % 3] : b.wall;
        const gate = 0.6;
        const dl = Math.hypot(door[0] - edge[0], door[1] - edge[1]) * ((door[0] - edge[0]) * Pd[0] + (door[1] - edge[1]) * Pd[1] >= 0 ? 1 : -1);
        if (wr - dl > gate + 0.2) addFence(P(edge, Pd, dl + gate), P(edge, Pd, wr), kind, h, col);
        if (wl + dl > gate + 0.2) addFence(P(edge, Pd, dl - gate), P(edge, Pd, -wl), kind, h, col);
      }
      if (!paved && r() < 0.5 && shrubs.length < caps.shrubs) {
        const p = P(P(base, Fd, fd * 0.5), Pd, (r() < 0.5 ? 1 : -1) * hp * 0.6);
        if (!inPlay(p[0], p[1])) shrubs.push({ x: p[0], y: p[1], r: 0.45 + r() * 0.3, col: r() < 0.25 ? FLOWER_COLS[(r() * 4) | 0] : SHRUB_COLS[(r() * SHRUB_COLS.length) | 0] });
      }
    }
  }

  // street trees along some residential streets (where the map has none of its own), on the pavement edge
  const capST = low ? 160 : 520;
  let st = 0;
  for (const f of F) {
    if (f.c !== ROAD || f.k !== 'line' || f.foot || f.bridge || !/^(residential|living_street|unclassified|tertiary|secondary)$/.test(f.hw || '')) continue;
    if (hash2(f.id || 0, seed) > 0.45) continue;
    const off = (f.w || 8) / 2 + 1.3;
    for (const r of f.rings) for (const side of [1, -1]) {
      let next = 6 + rnd() * 8, run = 0;
      for (let i = 1; i < r.length; i++) {
        const a = r[i - 1], e = r[i], L = Math.hypot(e[0] - a[0], e[1] - a[1]); if (L < 0.1) continue;
        const ux = (e[0] - a[0]) / L, uy = (e[1] - a[1]) / L;
        while (next < run + L) {
          const t = next - run, x = a[0] + ux * t - uy * off * side, y = a[1] + uy * t + ux * off * side;
          next += 13 + rnd() * 7;
          if (st >= capST || x < 3 || y < 3 || x > SIZE - 3 || y > SIZE - 3 || inPlay(x, y)) continue;
          const k = at(x, y); if (k === ROAD || k === BLD || k === WATER) continue;
          if ([[1.8, 0], [-1.8, 0], [0, 1.8], [0, -1.8]].some(([dx, dy]) => at(x + dx, y + dy) === BLD)) continue;
          const rr = 1.8 + rnd() * 1.0, tr = 1.8 + rnd() * 1.0;
          trees.push({ x, y, r: rr, trunk: tr, cy: tr + rr * 0.85, kind: 0 }); st++;
        }
        run += L;
      }
    }
  }
  return { plots, fences, shrubs, sheds, trees };
}

/** Lawns, patios, front paths and paved front yards, painted under everything else. */
export function paintGardens(c: CanvasRenderingContext2D, G: Gardens, s: number) {
  const poly = (pts: Pt[], fill: string) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0] * s, p[1] * s) : c.moveTo(p[0] * s, p[1] * s)); c.closePath(); c.fillStyle = fill; c.fill(); };
  for (const p of G.plots) {
    poly(p.pts, p.paved ? '#c9bfa9' : p.lawn);
    if (!p.paved && !p.front) {
      // mowing stripes down the garden
      const [a, b, , d] = p.pts, w = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(w / 1.1);
      c.strokeStyle = 'rgba(255,255,240,.09)'; c.lineWidth = 0.55 * s;
      for (let i = 1; i < n; i += 2) {
        const t = i / n, x0 = a[0] + (b[0] - a[0]) * t, y0 = a[1] + (b[1] - a[1]) * t;
        c.beginPath(); c.moveTo(x0 * s, y0 * s); c.lineTo((x0 + d[0] - a[0]) * s, (y0 + d[1] - a[1]) * s); c.stroke();
      }
    }
    if (p.patio) poly(p.patio, '#cfc5b0');
    if (p.path) { c.strokeStyle = '#b8ac95'; c.lineWidth = 1.0 * s; c.lineCap = 'butt'; c.beginPath(); c.moveTo(p.path[0][0] * s, p.path[0][1] * s); c.lineTo(p.path[1][0] * s, p.path[1][1] * s); c.stroke(); c.lineCap = 'round'; }
    // a thin darker edge so the plots read as separate gardens from above
    c.strokeStyle = 'rgba(60,70,40,.25)'; c.lineWidth = 0.25 * s;
    c.beginPath(); p.pts.forEach((q, i) => i ? c.lineTo(q[0] * s, q[1] * s) : c.moveTo(q[0] * s, q[1] * s)); c.closePath(); c.stroke();
  }
}
