// 9-hole layout (Dijkstra over walkable ground, seeded from the postcode) and per-hole fairway corridors.
import { SIZE, BLD, WATER, FAIR, ROAD, HEAVY, GREEN_R, Feature, Pt, mulberry, clamp } from './map';

export const G = 3, NG = SIZE / G;   // routing grid
export interface Hole {
  tee: { x: number; y: number }; cup: { x: number; y: number }; par: number; len: number;
  path: Pt[];        // smoothed route tee -> cup (map metres)
  name: string;      // street the green is on, or ''
  /** 0..1: how built-up the ground round the route is (0 = open, 1 = dense terraces). Widens the fairway and calms the sway. */
  ease: number;
}

export function makeClsAt(cls: Uint8Array) {
  return (x: number, y: number) => (x < 0 || y < 0 || x >= SIZE || y >= SIZE) ? -1 : cls[(y | 0) * SIZE + (x | 0)];
}

function heapDijkstra(cost: Float32Array, sx: number, sy: number) {
  const N = NG * NG, dist = new Float64Array(N).fill(Infinity);
  const s = sy * NG + sx; if (!(cost[s] > 0)) return dist;
  const hd: number[] = [], hi: number[] = [];
  const push = (d: number, i: number) => { let k = hd.length; hd.push(d); hi.push(i); while (k > 0) { const p = (k - 1) >> 1; if (hd[p] <= hd[k]) break; [hd[p], hd[k]] = [hd[k], hd[p]]; [hi[p], hi[k]] = [hi[k], hi[p]]; k = p; } };
  const pop = (): [number, number] => {
    const d = hd[0], i = hi[0]; const ld = hd.pop()!, li = hi.pop()!;
    if (hd.length) { hd[0] = ld; hi[0] = li; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k;
      if (l < hd.length && hd[l] < hd[m]) m = l; if (r < hd.length && hd[r] < hd[m]) m = r; if (m === k) break;
      [hd[m], hd[k]] = [hd[k], hd[m]]; [hi[m], hi[k]] = [hi[k], hi[m]]; k = m; } }
    return [d, i];
  };
  dist[s] = 0; push(0, s);
  const D = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
  while (hd.length) {
    const [d, i] = pop(); if (d > dist[i]) continue;
    const x = i % NG, y = (i / NG) | 0;
    for (const [dx, dy, w] of D) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= NG || ny >= NG) continue;
      const j = ny * NG + nx; if (!(cost[j] > 0)) continue;
      if (dx && dy && (!(cost[y * NG + nx] > 0) || !(cost[ny * NG + x] > 0))) continue;
      const nd = d + w * (cost[i] + cost[j]) / 2; if (nd < dist[j]) { dist[j] = nd; push(nd, j); }
    }
  }
  return dist;
}

/** Walk back down the distance field from (x,y) to its source. */
function descend(dist: Float64Array, x: number, y: number): Pt[] {
  let gx = clamp(Math.floor(x / G), 0, NG - 1), gy = clamp(Math.floor(y / G), 0, NG - 1);
  const pts: Pt[] = [[gx * G + G / 2, gy * G + G / 2]];
  for (let guard = 0; guard < NG * 4; guard++) {
    const i = gy * NG + gx; if (dist[i] === 0) break;
    let best = i, bd = dist[i];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = gx + dx, ny = gy + dy; if (nx < 0 || ny < 0 || nx >= NG || ny >= NG) continue;
      const j = ny * NG + nx; if (dist[j] < bd) { bd = dist[j]; best = j; }
    }
    if (best === i) break;
    gx = best % NG; gy = (best / NG) | 0; pts.push([gx * G + G / 2, gy * G + G / 2]);
  }
  return pts.reverse();
}

function smooth(p: Pt[], passes: number): Pt[] {
  let a = p;
  for (let k = 0; k < passes; k++) {
    const b: Pt[] = [a[0]];
    for (let i = 1; i < a.length - 1; i++) b.push([(a[i - 1][0] + a[i][0] * 2 + a[i + 1][0]) / 4, (a[i - 1][1] + a[i][1] * 2 + a[i + 1][1]) / 4]);
    if (a.length > 1) b.push(a[a.length - 1]);
    a = b;
  }
  return a;
}
export const pathLen = (p: Pt[]) => { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; };

/** `slope` (0..1, rise over run) lets greens and tees avoid steep hillsides; flat boards lay out exactly as before. */
export function genCourse(cls: Uint8Array, seed: number, F: Feature[], slope: (x: number, y: number) => number = () => 0): Hole[] {
  const clsAt = makeClsAt(cls);
  const clearAt = (x: number, y: number, r: number) => {
    if (x < r + 25 || y < r + 25 || x > SIZE - r - 25 || y > SIZE - r - 25) return false;
    const c0 = clsAt(x, y); if (c0 === BLD || c0 === WATER || c0 < 0) return false;
    for (let a = 0; a < 8; a++) for (const rr of [r, r / 2]) {
      const c = clsAt(x + Math.cos(a * Math.PI / 4) * rr, y + Math.sin(a * Math.PI / 4) * rr);
      if (c === BLD || c === WATER || c < 0) return false;
    }
    return true;
  };
  const nearBuilt = builtField(cls);
  const rnd = mulberry(seed);
  const walk = new Float32Array(NG * NG);
  for (let gy = 0; gy < NG; gy++) for (let gx = 0; gx < NG; gx++) {
    const c = clsAt(gx * G + G / 2, gy * G + G / 2); walk[gy * NG + gx] = (c >= 0 && c !== BLD && c !== WATER) ? 1 : 0;
  }
  let tee: { x: number; y: number } | null = null;
  for (let rad = 0; rad < 320 && !tee; rad += 5) for (let k = 0; k < 20; k++) {
    const a = rnd() * Math.PI * 2, x = SIZE / 2 + Math.cos(a) * rad, y = SIZE / 2 + Math.sin(a) * rad;
    if (clearAt(x, y, 4)) { tee = { x, y }; break; }
  }
  if (!tee) return [];
  // shorter holes and nearby tees keep the 9 holes in one corner of town rather than strung across the board
  const lens = [110, 135, 160, 185, 210, 235, 260, 125, 195];
  for (let i = lens.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [lens[i], lens[j]] = [lens[j], lens[i]]; }
  const holes: Hole[] = [], used: { x: number; y: number }[] = [];
  for (let h = 0; h < 9; h++) {
    const sx = clamp(Math.floor(tee.x / G), 0, NG - 1), sy = clamp(Math.floor(tee.y / G), 0, NG - 1);
    const dist = heapDijkstra(walk, sx, sy);
    let best: { x: number; y: number; d: number; e: number } | null = null, bs = -1e9;
    // the last attempt drops the extra room round built-up greens, in case the streets leave none
    for (let attempt = 0; attempt < 4 && !best; attempt++) {
      const lo = lens[h] * [0.75, 0.5, 0.3, 0.3][attempt], hi = lens[h] * [1.25, 1.7, 2.4, 2.4][attempt];
      for (let i = 0; i < dist.length; i++) {
        const d = dist[i] * G; if (!(d >= lo && d <= hi)) continue;
        const x = (i % NG) * G + G / 2, y = ((i / NG) | 0) * G + G / 2;
        const e = Math.hypot(x - tee.x, y - tee.y); if (e < Math.max(60, lo * 0.55)) continue;
        if (used.some(p => Math.hypot(p.x - x, p.y - y) < 45)) continue;
        // built-up greens keep up to 10 m clear of houses, so the green isn't jammed against a terrace
        const ez = nearBuilt(x, y);
        if (!clearAt(x, y, attempt < 3 ? 6 + 4 * ez : 6)) continue;
        const sl = slope(x, y); if (sl > 0.15) continue;
        const c = clsAt(x, y);
        // v3: dog-legs round a block score higher (d/e > 1), so there's a corner to cut over the roofs
        const bend = d / e - 1;
        // ... but less so in built-up streets, where the way round is a narrow back street
        const sc = rnd() * 1.2 + (c === FAIR ? 0.9 : 0) - (c === ROAD ? 0.4 : 0) + ((bend > 0.12 && bend < 0.7 ? 0.9 : 0) + Math.min(bend, 0.6)) * (1 - 0.7 * ez)
          - clamp((sl - 0.03) * 25, 0, 3);   // greens prefer level ground
        if (sc > bs) { bs = sc; best = { x, y, d, e }; }
      }
    }
    if (!best) break;
    const raw = descend(dist, best.x, best.y);
    raw[0] = [tee.x, tee.y]; raw[raw.length - 1] = [best.x, best.y];
    const path = smooth(raw, 4);
    // A hole that bends round a block with roofs in the straight line plays the long way round, so par is set by the route;
    // otherwise par splits the difference between the route and the straight line.
    const roofs = roofShare(clsAt, tee, best), bendy = best.d / best.e > 1.25 && roofs >= 0.1;
    const eff = bendy ? best.d : (best.d + best.e) / 2;
    const par = eff < 150 ? 3 : eff < 285 ? 4 : 5;
    holes.push({ tee: { x: tee.x, y: tee.y }, cup: { x: best.x, y: best.y }, par, len: pathLen(path), path, name: greenName(F, best.x, best.y), ease: builtUp(clsAt, path) });
    used.push({ x: tee.x, y: tee.y }, { x: best.x, y: best.y });
    let nt: { x: number; y: number } | null = null;
    const ezT = nearBuilt(best.x, best.y);
    for (let k = 0; k < 400 && !nt; k++) {
      const a = rnd() * Math.PI * 2, r = 16 + rnd() * 16 + k * 0.08;
      const x = best.x + Math.cos(a) * r, y = best.y + Math.sin(a) * r;
      // built-up tees try for up to 10 m clear of houses first
      if (Math.hypot(x - best.x, y - best.y) > GREEN_R + 6 && clearAt(x, y, k < 200 ? 4 + 6 * ezT : 4) && (k > 300 || slope(x, y) < 0.08)) nt = { x, y };
    }
    tee = nt || { x: best.x + GREEN_R + 4, y: best.y };
  }
  return holes;
}

/** How built-up the ground is round a point in a built-up town: share of buildings within 25 m, mapped like builtUp (7 % -> 0, 14 % -> 1). */
function builtField(cls: Uint8Array) {
  const N = SIZE + 1, sat = new Int32Array(N * N);
  for (let y = 0; y < SIZE; y++) {
    let row = 0;
    for (let x = 0; x < SIZE; x++) { row += cls[y * SIZE + x] === BLD ? 1 : 0; sat[(y + 1) * N + x + 1] = sat[y * N + x + 1] + row; }
  }
  const raw = (x: number, y: number) => {
    const x0 = clamp(Math.floor(x - 25), 0, SIZE), x1 = clamp(Math.floor(x + 25), 0, SIZE), y0 = clamp(Math.floor(y - 25), 0, SIZE), y1 = clamp(Math.floor(y + 25), 0, SIZE);
    const area = (x1 - x0) * (y1 - y0); if (!area) return 0;
    const b = sat[y1 * N + x1] - sat[y0 * N + x1] - sat[y1 * N + x0] + sat[y0 * N + x0];
    return b / area;
  };
  // Only a built-up town gets the built-up layout: the median spot within 250 m of the centre must have 5 %+ buildings round it
  // (an open town with one terraced corner lays out exactly as before).
  const vals: number[] = [];
  for (let y = SIZE / 2 - 250; y <= SIZE / 2 + 250; y += 10) for (let x = SIZE / 2 - 250; x <= SIZE / 2 + 250; x += 10) {
    const c = cls[y * SIZE + x]; if (c !== BLD && c !== WATER) vals.push(raw(x, y));
  }
  vals.sort((p, q) => p - q);
  const town = vals.length ? clamp((vals[vals.length >> 1] - 0.05) / 0.07, 0, 1) : 0;
  return (x: number, y: number) => town && clamp((raw(x, y) - 0.07) / 0.07, 0, 1) * town;
}
/** Share of the straight tee -> cup line that crosses buildings. */
function roofShare(clsAt: (x: number, y: number) => number, a: { x: number; y: number }, b: { x: number; y: number }) {
  let n = 0;
  for (let k = 0; k <= 100; k++) if (clsAt(a.x + (b.x - a.x) * k / 100, a.y + (b.y - a.y) * k / 100) === BLD) n++;
  return n / 101;
}
/** How built-up a hole is: share of buildings within 25 m of the route, 7 % (open town) -> 0, 14 % (terraces) and over -> 1. */
export function builtUp(clsAt: (x: number, y: number) => number, path: Pt[]) {
  const seen = new Set<number>(); let n = 0, b = 0;
  for (const p of path) for (let dy = -25; dy <= 25; dy += 2) for (let dx = -25; dx <= 25; dx += 2) {
    if (dx * dx + dy * dy > 625) continue;
    const x = (p[0] + dx) | 0, y = (p[1] + dy) | 0, i = y * SIZE + x; if (seen.has(i)) continue; seen.add(i);
    const c = clsAt(x, y); if (c < 0) continue; n++; if (c === BLD) b++;
  }
  return n ? clamp((b / n - 0.07) / 0.07, 0, 1) : 0;
}

function segDist(px: number, py: number, a: Pt, b: Pt) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
  const t = L ? clamp(((px - a[0]) * dx + (py - a[1]) * dy) / L, 0, 1) : 0;
  return Math.hypot(px - a[0] - dx * t, py - a[1] - dy * t);
}
/** Name for a green: the nearest named road within r metres, else a named park/water it sits in, else a road a bit further away. */
export function greenName(F: Feature[], x: number, y: number) {
  const road = streetNear(F, x, y, 45); if (road) return road;
  for (const f of F) {
    if (!f.name || f.c === ROAD || f.k !== 'poly') continue;
    if (x < f.bb[0] || x > f.bb[2] || y < f.bb[1] || y > f.bb[3]) continue;
    let inside = false;
    for (const r of f.rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) inside = !inside;
    }
    if (inside) return f.name;
  }
  return streetNear(F, x, y, 90);
}
/** Name of the nearest named road within r metres. */
export function streetNear(F: Feature[], x: number, y: number, r: number): string {
  let best = '', bd = r;
  for (const f of F) {
    if (!f.name || f.c !== ROAD) continue;
    if (x < f.bb[0] - r || x > f.bb[2] + r || y < f.bb[1] - r || y > f.bb[3] + r) continue;
    for (const ring of f.rings) for (let i = 1; i < ring.length; i++) {
      const d = segDist(x, y, ring[i - 1], ring[i]); if (d < bd) { bd = d; best = f.name; }
    }
  }
  return best;
}

/** Route along roads (preferred) from a to b, for the camera glide between holes. */
export function roadRoute(cls: Uint8Array, a: { x: number; y: number }, b: { x: number; y: number }): Pt[] {
  const clsAt = makeClsAt(cls);
  const cost = new Float32Array(NG * NG);
  for (let gy = 0; gy < NG; gy++) for (let gx = 0; gx < NG; gx++) {
    const c = clsAt(gx * G + G / 2, gy * G + G / 2);
    cost[gy * NG + gx] = c < 0 || c === BLD ? 0 : c === ROAD ? 1 : c === WATER ? 6 : c === HEAVY ? 3 : 2.2;
  }
  const dist = heapDijkstra(cost, clamp(Math.floor(a.x / G), 0, NG - 1), clamp(Math.floor(a.y / G), 0, NG - 1));
  const p = descend(dist, b.x, b.y);
  if (p.length < 2) return [[a.x, a.y], [b.x, b.y]];
  p[0] = [a.x, a.y]; p[p.length - 1] = [b.x, b.y];
  return smooth(p, 3);
}

// ---------- corridors ----------
export const BAND = 15;     // half-shade band width (m): playable, counts as rough

/** Fairway half-width at distance s along a hole of length L. */
export function corridorWidth(s: number, L: number, par: number, ease = 0) {
  const bump = (c: number, w: number) => Math.exp(-(((s - c) / w) ** 2));
  let w: number;
  if (par === 3) w = 8 + 6 * clamp(s / Math.max(40, L * 0.7), 0, 1);
  else {
    const c1 = Math.min(170, L - 75);
    w = 8 + 19 * bump(c1, 60) + (s > c1 ? 19 * Math.exp(-(((s - c1) / 140) ** 2)) * 0.25 : 0);
    if (par === 5 && L - 70 > c1 + 110) w = Math.max(w, 8 + 15 * bump(Math.min(c1 + 150, L - 70), 50));
    w = Math.max(w, 8 + 4 * clamp(s / 60, 0, 1));
  }
  // pinch before the green
  const toGo = L - s;
  // (built-up holes pinch less: the approach between the houses is tight enough)
  if (toGo < 48 && toGo > 14) w = Math.min(w, 10 + 4 * ease + (toGo - 14) * 0.15);
  // built-up holes get up to a third more fairway: the streets leave far less room to miss
  return w * (1 + 0.35 * ease);
}

/**
 * Per-hole zone grid (1 m): 0 = in play (sunlit corridor), 1..BAND = metres into the half-shade (rough), 255 = out of bounds.
 */
export function buildZone(h: Hole): Uint8Array {
  const Z = new Uint8Array(SIZE * SIZE).fill(255);
  const inside = new Uint8Array(SIZE * SIZE);
  const disk = (cx: number, cy: number, r: number) => {
    const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(SIZE - 1, Math.ceil(cx + r)), y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(SIZE - 1, Math.ceil(cy + r));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if ((x + .5 - cx) ** 2 + (y + .5 - cy) ** 2 <= r * r) inside[y * SIZE + x] = 1;
  };
  const L = pathLen(h.path);
  let s = 0;
  for (let i = 0; i < h.path.length; i++) {
    if (i) {
      const a = h.path[i - 1], b = h.path[i], seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let t = 0; t < seg; t += 1.5) { const ss = s + t; disk(a[0] + (b[0] - a[0]) * t / seg, a[1] + (b[1] - a[1]) * t / seg, corridorWidth(ss, L, h.par, h.ease || 0)); }
      s += seg;
    }
  }
  disk(h.tee.x, h.tee.y, 7);
  disk(h.cup.x, h.cup.y, GREEN_R + 6);
  // chamfer distance from the corridor, capped beyond the band
  const D = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < D.length; i++) D[i] = inside[i] ? 0 : 1e4;
  const S2 = 1.4142;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const i = y * SIZE + x; let d = D[i]; if (!d) continue;
    if (x > 0) d = Math.min(d, D[i - 1] + 1);
    if (y > 0) { d = Math.min(d, D[i - SIZE] + 1); if (x > 0) d = Math.min(d, D[i - SIZE - 1] + S2); if (x < SIZE - 1) d = Math.min(d, D[i - SIZE + 1] + S2); }
    D[i] = d;
  }
  for (let y = SIZE - 1; y >= 0; y--) for (let x = SIZE - 1; x >= 0; x--) {
    const i = y * SIZE + x; let d = D[i]; if (!d) continue;
    if (x < SIZE - 1) d = Math.min(d, D[i + 1] + 1);
    if (y < SIZE - 1) { d = Math.min(d, D[i + SIZE] + 1); if (x < SIZE - 1) d = Math.min(d, D[i + SIZE + 1] + S2); if (x > 0) d = Math.min(d, D[i + SIZE - 1] + S2); }
    D[i] = d;
  }
  for (let i = 0; i < D.length; i++) Z[i] = D[i] === 0 ? 0 : D[i] <= BAND ? Math.max(1, Math.round(D[i])) : D[i] < 60 ? Math.min(254, 16 + Math.round(D[i])) : 255;
  return Z;
}
export const zoneKind = (z: number) => z === 0 ? 'play' : z <= BAND ? 'rough' : 'out';
