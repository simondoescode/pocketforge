// Everything you see on a course apart from the balls. Still things are merged into one mesh so the tablet draws them in one go.
import * as T from './vendor/three.js';
import { heightOn, inside, KERB } from './course.js';
import { island, terrain } from './island.js';
import { giantSpot, landmark } from './giants.js';
import { setSpot, setPiece, BASE } from './sets.js';
import { tiles, gaze } from './perils.js';
import { paint, stuff, lane, bake, finishOf, isRich, moodOf } from './light.js';
import { sliderAt, ghostly, jetOn, HZ } from './sim.js';
import { FIRST, SPROUTS, MOVERS, TURNS, SPINNERS, BLOCKS, BUMPERS, WARPS, hub, dial, street, riding, roads } from './towns.js';

export const THEMES = [
  { felt: ['#3fae52', '#3aa64d'], ice: '#bdeffc', kerb: ['#ffffff', '#ff5c4d'], skirt: '#b87a42', skirt2: '#94592b', deep: 0.55, sky: '#8fdcf5', sun: '#fff1d0', sunI: 2.6, hemi: ['#d8f3ff', '#5fae9a', 1.75], tube: '#ffc53a', accent: '#ff5c4d', accent2: '#ffd23e' },
  { felt: ['#5c86ee', '#567fe6'], ice: '#fdf6ff', kerb: ['#fff8ec', '#fff8ec'], skirt: '#f3c77c', skirt2: '#c94f5f', deep: 0.8, sky: '#ffdfb0', sun: '#ffe9c4', sunI: 2.5, hemi: ['#fff1dc', '#c98a6a', 1.8], tube: '#7fd0c0', accent: '#7fd0c0', accent2: '#fff0a8' },
  { felt: ['#23906f', '#20886a'], ice: '#b5e6fb', kerb: ['#e8404a', '#e8404a'], skirt: '#f4f9ff', skirt2: '#c4daf2', deep: 0.7, sky: '#6d87d6', sun: '#ffe3c2', sunI: 2.2, hemi: ['#cfe0ff', '#7f95cf', 1.9], tube: '#ff7a5c', accent: '#e8404a', accent2: '#ffd87a' },
  { felt: ['#7a45ad', '#733fa5'], ice: '#d8ccff', kerb: ['#fbf0d8', '#fbf0d8'], skirt: '#6a5f88', skirt2: '#4c4269', deep: 0.7, sky: '#4a3a80', sun: '#ffdcb4', sunI: 2.3, hemi: ['#cdbcff', '#5d4c8a', 1.9], tube: '#9affb0', accent: '#ff8a2f', accent2: '#ffd23e' },
  { felt: ['#f78fac', '#f287a5'], ice: '#c9f1ff', kerb: ['#36c5e8', '#36c5e8'], skirt: '#a9aec6', skirt2: '#747a98', deep: 0.6, sky: '#1a1b42', sun: '#fff4dc', sunI: 2.7, hemi: ['#c4ccff', '#6a5c9a', 1.8], tube: '#7fe9ff', accent: '#36c5e8', accent2: '#ffd23e' },
  { felt: ['#c6dc4e', '#bed546'], ice: '#dff6ff', kerb: ['#7a4e2f', '#7a4e2f'], skirt: '#8d6a4a', skirt2: '#6b4c36', deep: 0.8, sky: '#ffc48a', sun: '#ffe6bd', sunI: 2.5, hemi: ['#ffeccc', '#b8704a', 1.75], tube: '#7fd8a0', accent: '#2f9e6a', accent2: '#ffe08a' },
  { felt: ['#ffd353', '#fccc49'], ice: '#d9f3ff', kerb: ['#e8404a', '#e8404a'], skirt: '#46b94a', skirt2: '#2f8fe8', deep: 0.8, sky: '#cfe6f7', sun: '#fff3dc', sunI: 2.4, hemi: ['#ffffff', '#c9a07a', 1.8], tube: '#ff8fd0', accent: '#8f6be8', accent2: '#ffffff' },
  { felt: ['#6fbd5c', '#5fae50'], ice: '#cfe6f4', kerb: ['#f7f3ea', '#2f3550'], skirt: '#b5654c', skirt2: '#8f4a3a', deep: 0.7, sky: '#a9c6dc', sun: '#fff0d8', sunI: 2.3, hemi: ['#e2ecf5', '#8a8f86', 1.8], tube: '#5fb4f0', accent: '#d92f36', accent2: '#ffd23e' },
  { felt: ['#c9504a', '#bf4742'], ice: '#c4ecfb', kerb: ['#ffffff', '#ffffff'], skirt: '#a5714a', skirt2: '#7a4e33', deep: 0.7, sky: '#8fc6f0', sun: '#fff3dc', sunI: 2.6, hemi: ['#e4f3ff', '#6fa85a', 1.75], tube: '#7fd0f0', accent: '#2f6fc8', accent2: '#ffd23e' },
  { felt: ['#2fb8ac', '#2aaca1'], ice: '#e2f6ff', kerb: ['#f3c9a8', '#f3c9a8'], skirt: '#fff6f0', skirt2: '#d9b8c8', deep: 0.6, sky: '#cfc4ee', sun: '#fff6ea', sunI: 2.4, hemi: ['#ffffff', '#d9b8c8', 1.8], tube: '#ff8fd0', accent: '#ff5f8f', accent2: '#ffd23e' }
];
// The same places after dark: a deep sky, moonlight and strings of lamps.
const dim = (c, k) => '#' + new T.Color(c).lerp(new T.Color('#10143a'), k).getHexString();
export const night = th => ({ ...th, sky: dim(th.sky, 0.84), sun: '#a9bcff', sunI: 1.5, hemi: ['#9fb0ff', dim(th.hemi[1], 0.6), 1.45], dark: true });
const NIGHTS = THEMES.map(night);
const V = (x, y, h) => new T.Vector3(x, h, -y);      // course x, y, height to the drawing's axes
const col = new T.Color();

// Collects shapes, then makes one mesh with a colour on every corner.
export class Batch {
  constructor() { this.p = []; this.n = []; this.c = []; this.s = []; this.finish = null; }          // finish: how the next shapes are finished, instead of going by their colour
  tri(a, b, c, color, na, nb, nc) {
    col.set(color); const f = this.finish || finishOf(color); if (!na) { na = nb = nc = new T.Vector3().subVectors(b, a).cross(new T.Vector3().subVectors(c, a)).normalize(); }
    for (const [q, n] of [[a, na], [b, nb], [c, nc]]) { this.p.push(q.x, q.y, q.z); this.n.push(n.x, n.y, n.z); this.c.push(col.r, col.g, col.b); this.s.push(...f); }
  }
  quad(a, b, c, d, color) { this.tri(a, b, c, color); this.tri(a, c, d, color); }
  add(geo, color, x = 0, h = 0, y = 0, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo, m = OBJ; m.position.set(x, h, -y); m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); m.scale.set(...(o.s ? Array.isArray(o.s) ? o.s : [o.s, o.s, o.s] : [1, 1, 1])); m.updateMatrix();
    g.applyMatrix4(m.matrix); this.p.push(...g.attributes.position.array); this.n.push(...g.attributes.normal.array); col.set(color); const f = this.finish || finishOf(color); for (let i = 0; i < g.attributes.position.count; i++) { this.c.push(col.r, col.g, col.b); this.s.push(...f); }
    return this;
  }
  mesh(mat = isRich() ? PAINT : PAINT.twin) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(this.n), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(this.c), 3)); g.setAttribute('surf', new T.BufferAttribute(Uint8Array.from(this.s, v => v * 255), 4, true));
    const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
  }
}
const OBJ = new T.Object3D(), PAINT0 = paint(), PAINT = PAINT0.real ? PAINT0 : PAINT0.twin;
const box = (w, h, d) => new T.BoxGeometry(w, h, d), ball = (r, a = 14, b = 10) => new T.SphereGeometry(r, a, b), cyl = (r0, r1, h, n = 18) => new T.CylinderGeometry(r0, r1, h, n), cone = (r, h, n = 18) => new T.ConeGeometry(r, h, n), ring = (r, t, a = 8, b = 24) => new T.TorusGeometry(r, t, a, b);

function canvas(w, h, draw) { const v = document.createElement('canvas'); v.width = w; v.height = h; draw(v.getContext('2d'), w, h); const t = new T.CanvasTexture(v); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; }
function felt([a, b]) {
  return canvas(256, 256, (c, w) => {
    c.fillStyle = a; c.fillRect(0, 0, w, w); c.fillStyle = b; c.fillRect(0, 0, w / 2, w / 2); c.fillRect(w / 2, w / 2, w / 2, w / 2);
    for (let i = 0; i < 5000; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.05)'; c.fillRect(Math.random() * w, Math.random() * w, 1.5, 3); }
  });
}
function glassy(base) {
  return canvas(256, 256, (c, w) => {
    c.fillStyle = base; c.fillRect(0, 0, w, w); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineCap = 'round';
    // Wide, faint bands of shine that join up at the edges, and a few small sparkles.
    for (const [at, wide, a] of [[20, 26, 0.3], [62, 9, 0.38], [150, 40, 0.22], [206, 12, 0.34]]) { c.lineWidth = wide; c.strokeStyle = `rgba(255,255,255,${a})`; for (const o of [-w, 0, w]) { c.beginPath(); c.moveTo(at + o - 20, w + 20); c.lineTo(at + o + w + 20, -20); c.stroke(); } }
    c.fillStyle = 'rgba(255,255,255,.9)'; for (const [x, y, r] of [[60, 80, 5], [190, 40, 4], [130, 200, 6], [226, 160, 4]]) { c.beginPath(); for (let i = 0; i < 8; i++) { const k = i % 2 ? r * 0.3 : r * 1.6; c.lineTo(x + Math.sin(i * 0.7854) * k, y + Math.cos(i * 0.7854) * k); } c.fill(); }
  });
}
const chevrons = (a, b) => canvas(64, 64, (c, w) => { c.fillStyle = a; c.fillRect(0, 0, w, w); c.strokeStyle = b; c.lineWidth = 13; c.lineJoin = 'miter'; c.beginPath(); c.moveTo(6, 46); c.lineTo(32, 20); c.lineTo(58, 46); c.stroke(); });

// The higher the ground, the lighter it is, so a step or a hill shows even where nothing casts a shadow.
const shadeAt = h => 1 + Math.max(-0.24, Math.min(0.3, h * 0.13));
// Arrows on every slope that run the way a ball would roll, the same sign as on belts and boost pads. Creases get a light line along a ridge and a dark one along a dip.
let runs = null;
function slopes(C) {
  const p = [], u = [], q = [], c = [], S = 0.95, L = 0.02, up = f => f.gx || f.gy, crease = f => f.p.map((a, i) => [a, f.p[(i + 1) % f.p.length]]);
  runs ||= canvas(64, 64, k => { k.clearRect(0, 0, 64, 64); k.lineJoin = 'miter'; for (const [w, s] of [[15, 'rgba(30,18,70,.34)'], [8, 'rgba(255,255,255,.95)']]) { k.lineWidth = w; k.strokeStyle = s; k.beginPath(); k.moveTo(12, 42); k.lineTo(32, 22); k.lineTo(52, 42); k.stroke(); } });
  for (const f of C.floors) {
    if (up(f) && !f.belt) {
      const g = Math.hypot(f.gx, f.gy), dx = -f.gx / g, dy = -f.gy / g, mx = f.p.reduce((t, a) => t + a[0], 0) / f.p.length, my = f.p.reduce((t, a) => t + a[1], 0) / f.p.length;
      for (let i = 1; i < f.p.length - 1; i++) for (const [x, y] of [f.p[0], f.p[i], f.p[i + 1]]) { p.push(x, heightOn(f, x, y) + 0.016, -y); u.push(((x - mx) * dy - (y - my) * dx) / S + 0.5, ((x - mx) * dx + (y - my) * dy) / S); }
    }
    for (const g of C.floors) if (g !== f && (up(f) || up(g))) for (const [a, b] of crease(f)) for (const [d, e] of crease(g)) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.05) continue; const ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, off = o => (o[0] - a[0]) * uy - (o[1] - a[1]) * ux, on = o => (o[0] - a[0]) * ux + (o[1] - a[1]) * uy; if (Math.abs(off(d)) > 0.01 || Math.abs(off(e)) > 0.01) continue;
      const s = Math.max(0, Math.min(on(d), on(e))), t = Math.min(l, Math.max(on(d), on(e))); if (t - s < 0.05) continue; const m = [a[0] + ux * (s + t) / 2, a[1] + uy * (s + t) / 2], h = heightOn(f, ...m); if (Math.abs(heightOn(g, ...m) - h) > 0.03) continue;
      const bend = heightOn(f, m[0] - uy * 0.5, m[1] + ux * 0.5) + heightOn(g, m[0] + uy * 0.5, m[1] - ux * 0.5) - 2 * h; if (Math.abs(bend) < 0.03) continue;
      const at = (k, w) => { const x = a[0] + ux * k - uy * w, y = a[1] + uy * k + ux * w; return [x, heightOn(f, x, y) + L, -y]; }, W = 0.055, v = bend < 0 ? [1, 1, 1, 0.75] : [0.12, 0.07, 0.3, 0.4]; for (const z of [at(s, 0), at(t, 0), at(t, W), at(s, 0), at(t, W), at(s, W)]) { q.push(...z); c.push(...v); }
    }
  }
  if (!p.length && !q.length) return null; const g = new T.Group(), geo = (at, more, name, n) => { const o = new T.BufferGeometry(); o.setAttribute('position', new T.BufferAttribute(new Float32Array(at), 3)); o.setAttribute(name, new T.BufferAttribute(new Float32Array(more), n)); return o; }, flat = { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
  g.map = runs.clone(); const a = new T.Mesh(geo(p, u, 'uv', 2), new T.MeshBasicMaterial({ map: g.map, opacity: 0.62, ...flat })), b = new T.Mesh(geo(q, c, 'color', 4), new T.MeshBasicMaterial({ vertexColors: true, ...flat })); a.renderOrder = 2; b.renderOrder = 2; g.add(a, b); return g;
}

function floors(C, th, cup) {
  const g = new T.Group(), sets = {};
  for (const f of C.floors) if (f.tile === undefined && !f.lift) {
    const kind = f.belt ? 'belt' + f.belt.join() : f.s || 'felt', q = sets[kind] ||= { p: [], n: [], u: [], c: [], f }, steep = Math.hypot(f.gx, f.gy) > 0.01;
    const nr = new T.Vector3(-f.gx, 1, f.gy).normalize(), P = f.p.map(([x, y]) => [x, y, heightOn(f, x, y)]);
    for (let i = 1; i < P.length - 1; i++) for (const [x, y, h] of [P[0], P[i], P[i + 1]]) { q.p.push(x, h, -y); q.n.push(nr.x, nr.y, nr.z); { const k = shadeAt(h) * (steep ? 0.84 : 1); q.c.push(k, k, k); } if (f.belt) { const v = Math.hypot(...f.belt), dx = f.belt[0] / v, dy = f.belt[1] / v; q.u.push((dy * x - dx * y) * 1.1, (dx * x + dy * y) * 1.1); } else q.u.push(x / 2, y / 2); }
  }
  g.belts = [];
  for (const [k, q] of Object.entries(sets)) {
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(q.p), 3)); geo.setAttribute('normal', new T.BufferAttribute(new Float32Array(q.n), 3)); geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(q.u), 2)); geo.setAttribute('color', new T.BufferAttribute(new Float32Array(q.c), 3));
    const map = q.f.belt ? chevrons('#7b8394', '#ffd23e') : k === 'ice' ? glassy(th.ice) : felt(th.felt), mat = lane(q.f.belt ? 'belt' : k === 'ice' ? 'ice' : 'felt', map, cup);
    const m = new T.Mesh(geo, mat); m.receiveShadow = true; g.add(m); if (q.f.belt) g.belts.push([map, Math.hypot(...q.f.belt) * 1.1]);
  }
  return g;
}
function kerbs(C, th, n) {
  const B = new Batch(), W = 0.24; B.finish = [0.74, 0, 0, 0]; const near = (p, q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) < 0.02, K = C.kerbs.filter(k => !k.lift).map(k => { const dx = k.b[0] - k.a[0], dy = k.b[1] - k.a[1], L = Math.hypot(dx, dy); return { ...k, dx: dx / L, dy: dy / L, nx: dy / L, ny: -dx / L, L }; });
  const miter = (p, k, o) => { const d = 1 + k.nx * o.nx + k.ny * o.ny, m = d < 0.3 ? 0.3 : d; return [p[0] + (k.nx + o.nx) / m * W, p[1] + (k.ny + o.ny) / m * W]; };
  // Stripes run on round corners, where a kerb is many short pieces.
  for (const k of K) if (k.s0 === undefined) { let q = k, n = 0; const back = o => K.find(p => p !== o && p.s0 === undefined && near(p.b, o.a) && Math.abs(p.hb - o.ha) < 0.05); for (let p; n < 200 && (p = back(q)) && p !== k; n++) q = p; let s = 0; for (; q && q.s0 === undefined; s += q.L, q = K.find(p => p.s0 === undefined && near(p.a, q.b) && Math.abs(p.ha - q.hb) < 0.05)) q.s0 = s; }
  const shape = [[0, 0], [0, KERB * 0.72], [0.2, KERB], [0.8, KERB], [1, KERB * 0.72]];
  for (const k of K) {
    const next = K.find(o => o !== k && near(o.a, k.b) && Math.abs(o.ha - k.hb) < 0.05), prev = K.find(o => o !== k && near(o.b, k.a) && Math.abs(o.hb - k.ha) < 0.05);
    const oa = prev ? miter(k.a, k, prev) : [k.a[0] + k.nx * W, k.a[1] + k.ny * W], ob = next ? miter(k.b, k, next) : [k.b[0] + k.nx * W, k.b[1] + k.ny * W];
    const parts = Math.max(1, Math.round(k.L / 0.75)); B.finish = [0.74, 0, 0, 0];              // lacquered
    const at = (s, u, h) => { const ax = k.a[0] + (oa[0] - k.a[0]) * u, ay = k.a[1] + (oa[1] - k.a[1]) * u, bx = k.b[0] + (ob[0] - k.b[0]) * u, by = k.b[1] + (ob[1] - k.b[1]) * u; return V(ax + (bx - ax) * s, ay + (by - ay) * s, k.ha + (k.hb - k.ha) * s + h); };
    for (let i = 0; i < parts; i++) {
      const c = th.kerb[Math.floor((k.s0 + k.L * (i + 0.5) / parts) / 0.75) & 1];
      for (let j = 0; j < shape.length - 1; j++) { const [u0, h0] = shape[j], [u1, h1] = shape[j + 1]; B.quad(at(i / parts, u1, h1), at((i + 1) / parts, u1, h1), at((i + 1) / parts, u0, h0), at(i / parts, u0, h0), c); }
    }
    B.finish = null; const base = n === 0 || k.over ? null : C.low - th.deep, low = s => { const h = k.ha + (k.hb - k.ha) * s; return k.over ? -0.4 : base === null ? -th.deep : base - h; };
    const lay = n === 1 ? [[0.42, th.skirt], [0.58, th.skirt2], [1, th.skirt]] : [[0.5, th.skirt], [1, th.skirt2]];
    let from = 0; for (const [to, c] of lay) { B.quad(at(0, 1, low(0) * to), at(1, 1, low(1) * to), at(1, 1, from ? low(1) * from : KERB * 0.72), at(0, 1, from ? low(0) * from : KERB * 0.72), c); from = to; }
    for (const [end, s, o] of [[prev, 0, 1], [next, 1, -1]]) if (!end) { const P = [...shape.map(([u, h]) => at(s, u, h)), at(s, 1, low(s)), at(s, 0, low(s))]; for (let i = 1; i < P.length - 1; i++) o < 0 ? B.tri(P[0], P[i], P[i + 1], th.kerb[0]) : B.tri(P[0], P[i + 1], P[i], th.kerb[0]); }
  }
  for (const s of C.segs) if (s.face) { const d = n === 0 ? null : C.low - th.deep, a = V(s.ax, s.ay, s.ta), b = V(s.bx, s.by, s.tb), a2 = V(s.ax, s.ay, d ?? s.ta - th.deep), b2 = V(s.bx, s.by, d ?? s.tb - th.deep); B.quad(a, a2, b2, b, th.skirt); }
  for (const w of C.walls) { const h = C.floorAt(w[0], w[1]), L = Math.hypot(w[2] - w[0], w[3] - w[1]); B.add(box(L, KERB, 0.2), th.accent, (w[0] + w[2]) / 2, h + KERB / 2, (w[1] + w[3]) / 2, { ry: Math.atan2(w[3] - w[1], w[2] - w[0]) }); for (const e of [0, 2]) B.add(cyl(0.13, 0.13, KERB + 0.08), th.accent2, w[e], h + KERB / 2 + 0.04, w[e + 1]); }
  return B;
}

// A soft shadow on the floor along every kerb, so the course has depth.
let fade = null;
function shade(C) {
  const p = [], u = [], W = 0.55; fade ||= canvas(4, 32, c => { const r = c.createLinearGradient(0, 32, 0, 0); r.addColorStop(0, 'rgba(24,16,60,.42)'); r.addColorStop(0.35, 'rgba(24,16,60,.16)'); r.addColorStop(1, 'rgba(24,16,60,0)'); c.fillStyle = r; c.fillRect(0, 0, 4, 32); });
  // Where two kerbs of a curve meet they share one direction, so their shadows join without overlapping.
  const joints = new Map(), key = q => q[0].toFixed(3) + ' ' + q[1].toFixed(3), way = ({ a, b }) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; };
  for (const k of C.kerbs) for (const q of [k.a, k.b]) { const n = way(k), s = key(q); if (!joints.has(s)) joints.set(s, []); joints.get(s).push(n); }
  const lean = (q, n) => { let x = 0, y = 0; for (const m of joints.get(key(q))) if (m[0] * n[0] + m[1] * n[1] > 0.6) { x += m[0]; y += m[1]; } const l = Math.hypot(x, y) || 1, k = Math.min(1.3, 1 / Math.max(0.5, (x * n[0] + y * n[1]) / l)); return [x / l * k, y / l * k]; };
  for (const { a, b, ha, hb, lift } of C.kerbs) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < 1e-6 || lift) continue; const n = [-dy / l, dx / l], at = (q, h) => { const [lx, ly] = lean(q, n), nx = lx * W, ny = ly * W, f = C.floorAt(q[0] + nx, q[1] + ny); return V(q[0] + nx, q[1] + ny, (Math.abs(f - h) < 0.6 ? f : h) + 0.012); };
    const A = V(...a, ha + 0.012), B = V(...b, hb + 0.012), c = at(b, hb), d = at(a, ha); for (const [q, v] of [[A, 0], [B, 0], [c, 1], [A, 0], [c, 1], [d, 1]]) { p.push(q.x, q.y, q.z); u.push(0.5, v * 0.96 + 0.02); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(u), 2));
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ alphaMap: null, map: fade, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); m.renderOrder = 1; return m;
}

// A strip of track along a path, with low sides.
function track(r, B, th) {
  const up = [], pts = r.pts.map(p => V(...p)), W = r.look === 'loop' ? 0.36 : 0.4;
  pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], t = new T.Vector3().subVectors(b, a).normalize(), side = r.look === 'loop' ? new T.Vector3(r.side[0], 0, -r.side[1]) : new T.Vector3().crossVectors(t, new T.Vector3(0, 1, 0)).normalize(); up.push([side, new T.Vector3().crossVectors(side, t).normalize()]); });
  const at = (i, s, h) => pts[i].clone().addScaledVector(up[i][0], s).addScaledVector(up[i][1], h);
  if (B) for (let i = 0; i < pts.length - 1; i++) {
    const c = i % 2 ? th.accent : th.accent2, j = i + 1;
    const P = [[-W - 0.08, 0.2], [-W, 0.2], [-W, -0.02], [W, -0.02], [W, 0.2], [W + 0.08, 0.2], [W + 0.08, -0.12], [-W - 0.08, -0.12]];
    for (let k = 0; k < 8; k++) { const [s0, h0] = P[k], [s1, h1] = P[(k + 1) % 8]; B.quad(at(i, s0, h0), at(i, s1, h1), at(j, s1, h1), at(j, s0, h0), k === 2 ? '#ffffff' : c); }
  }
  return up.map(u => u[1]);
}
function sprout(theme, B, x, y, s, k, base) {       // one piece of scenery
  const P = (g, c, dx, h, dy, o = {}) => B.add(g, c, x + dx * s, base + h * s, y + dy * s, { ...o, s: Array.isArray(o.s) ? o.s.map(v => v * s) : s * (o.s || 1) });
  if (theme >= FIRST) SPROUTS[theme - FIRST](P, k);
  else if (theme === 0) {
    if (k === 0) { P(cyl(1.1, 1.3, 0.5), '#ffe2a6', 0, 0, 0); P(cyl(0.09, 0.14, 2.4, 8), '#a8713c', 0, 1.2, 0, { rz: 0.1 }); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; P(ball(0.5, 8, 5), i % 2 ? '#3fae57' : '#56c765', Math.cos(a) * 0.62 - 0.1, 2.3, Math.sin(a) * 0.62, { s: [1.25, 0.22, 0.5], ry: a, rz: -0.35 }); } }
    if (k === 1) { P(cyl(1.4, 1.6, 0.4), '#ffe2a6', 0, 0, 0); P(box(1.2, 1.2, 1.2), '#ffffff', 0, 0.8, 0); for (const i of [-1, 1]) P(box(0.24, 1.2, 1.22), '#3fa9f5', i * 0.36, 0.8, 0); P(cone(1.05, 0.7, 4), '#ff5c4d', 0, 1.74, 0, { ry: 0.785 }); P(box(0.36, 0.7, 0.05), '#2a4d6e', 0, 0.55, -0.61); }
    if (k === 2) { P(cyl(0.95, 0.75, 0.42, 14), '#ff5c4d', 0, 0.1, 0, { s: [1.5, 1, 0.8] }); P(cyl(0.8, 0.8, 0.1, 14), '#fff3df', 0, 0.3, 0, { s: [1.5, 1, 0.8] }); P(cyl(0.05, 0.05, 2.4, 6), '#a8713c', 0, 1.4, 0); P(cone(0.9, 1.8, 3), '#ffffff', 0.3, 1.6, 0, { s: [0.8, 1, 0.08] }); }
    if (k === 3) { P(cyl(0.36, 0.5, 0.6), '#ff5c4d', 0, 0.2, 0); P(cyl(0.3, 0.36, 0.24), '#ffffff', 0, 0.6, 0); P(cone(0.24, 0.4), '#ff5c4d', 0, 0.9, 0); }
    if (k === 4) { P(cyl(1.7, 2, 0.5), '#8f9bab', 0, 0, 0); P(cyl(0.5, 0.72, 1), '#ffffff', 0, 0.7, 0); P(cyl(0.42, 0.5, 1), '#ff5c4d', 0, 1.7, 0); P(cyl(0.34, 0.42, 1), '#ffffff', 0, 2.7, 0); P(cyl(0.44, 0.44, 0.1), '#2a4d6e', 0, 3.2, 0); P(cyl(0.24, 0.24, 0.4), '#ffe27a', 0, 3.45, 0); P(cone(0.4, 0.4), '#ff5c4d', 0, 3.8, 0); }
  } else if (theme === 1) {
    if (k === 0) { P(ring(0.8, 0.42, 12, 26), '#e9b265', 0, 0.2, 0, { rx: 1.57 }); P(ring(0.8, 0.4, 10, 26), '#ff8fb1', 0, 0.32, 0, { rx: 1.57, s: [1, 1, 0.8] }); for (let i = 0; i < 12; i++) P(box(0.17, 0.06, 0.06), ['#fff', '#7fd0c0', '#ffd23e'][i % 3], Math.cos(i * 0.52) * 0.8, 0.67, Math.sin(i * 0.52) * 0.8, { ry: i * 1.7 }); }
    if (k === 1) { P(cyl(0.75, 0.55, 0.8, 16), '#7fd0c0', 0, 0.3, 0); P(ball(0.82), '#fff3f0', 0, 0.9, 0, { s: [1, 0.62, 1] }); P(ball(0.5), '#fff3f0', 0, 1.35, 0, { s: [1, 0.75, 1] }); P(ball(0.2), '#e8303f', 0, 1.8, 0); }
    if (k === 2) { for (const [h, c] of [[0.2, '#c9a6ff'], [0.55, '#fff3df'], [0.8, '#c9a6ff']]) P(cyl(0.7, 0.7, h === 0.55 ? 0.2 : 0.36), c, 0, h, 0); P(cyl(0.5, 0.7, 0.14), '#d9c0ff', 0, 1.05, 0); }
    if (k === 3) { P(cyl(1, 1.05, 0.34, 22), '#d49a52', 0, 0.12, 0); for (let i = 0; i < 9; i++) P(ball(0.15, 8, 6), '#5a3017', Math.cos(i * 2.4) * 0.27 * Math.sqrt(i), 0.3, Math.sin(i * 2.4) * 0.27 * Math.sqrt(i)); }
    if (k === 4) { P(cyl(0.7, 0.85, 1.7, 20), '#ffffff', 0, 0.8, 0); P(cyl(0.5, 0.7, 0.4, 20), '#ffffff', 0, 1.85, 0); P(cyl(0.56, 0.5, 0.3, 20), '#ffffff', 0, 2.2, 0); P(cyl(0.72, 0.82, 0.5, 20), '#3fa9f5', 0, 0.9, 0); P(ring(0.42, 0.1), '#ffffff', 0.8, 1.2, 0); }
  } else if (theme === 3) {
    P(cyl(1.25, 1.6, 0.4, 9), '#3d5a4a', 0, 0, 0);
    if (k === 0) { P(cyl(0.12, 0.28, 1.7, 7), '#4a3a4e', 0, 1, 0, { rz: 0.08 }); for (const [a, h, r] of [[0.4, 1.7, 0.9], [2.6, 1.5, -0.9], [4.4, 1.9, 0.6], [5.5, 1.25, -1.1]]) P(cyl(0.04, 0.09, 1.1, 5), '#4a3a4e', Math.cos(a) * 0.4, h + 0.2, Math.sin(a) * 0.4, { rz: Math.cos(a) > 0 ? -0.8 : 0.8, rx: r * 0.5 }); }
    if (k === 1) { P(box(1.4, 1.5, 1.2), '#5a4f78', 0, 0.9, 0); P(cone(1.3, 1.1, 4), '#2c2446', 0, 2.2, 0, { ry: 0.785 }); P(box(0.6, 2.3, 0.6), '#665a88', 0.75, 1.3, 0.2); P(cone(0.6, 1, 4), '#2c2446', 0.75, 2.95, 0.2, { ry: 0.785 }); for (const [x, h] of [[-0.35, 1.2], [0.2, 1.2], [0.75, 1.9]]) P(box(0.24, 0.34, 0.06), '#ffd76a', x, h, x > 0.5 ? -0.12 : -0.61); P(box(0.34, 0.6, 0.06), '#2c2446', -0.08, 0.5, -0.61); }
    if (k === 2) for (const [x, y, h, a] of [[-0.55, -0.2, 0.7, 0.1], [0.15, 0.3, 0.9, -0.08], [0.7, -0.3, 0.6, 0.16]]) { P(box(0.42, h, 0.16), '#a5a3b8', x, 0.2 + h / 2, y, { rz: a }); P(cyl(0.21, 0.21, 0.16, 14), '#a5a3b8', x - Math.sin(a) * h, 0.2 + h, y, { rx: 1.5708 }); }
    if (k === 3) { for (const [x, y, r] of [[0, 0, 0.55], [0.75, 0.3, 0.32], [-0.6, -0.4, 0.36]]) { P(ball(r, 12, 8), '#ff8a2f', x, 0.2 + r * 0.75, y, { s: [1.1, 0.82, 1.1] }); P(cyl(0.05, 0.08, 0.22, 6), '#5c8a3a', x, 0.2 + r * 1.6, y); } for (const i of [-1, 1]) P(cone(0.1, 0.05, 3), '#ffe27a', i * 0.2, 0.7, -0.56, { rx: -1.57 }); P(box(0.4, 0.09, 0.05), '#ffe27a', 0, 0.48, -0.58); }
    if (k === 4) { P(cyl(0.8, 0.95, 2.6, 8), '#5a4f78', 0, 1.4, 0); P(cyl(1, 0.8, 0.3, 8), '#6f6394', 0, 2.8, 0); P(cone(1.1, 1.9, 8), '#2c2446', 0, 3.9, 0); for (let i = 0; i < 4; i++) P(box(0.24, 0.46, 0.05), '#ffd76a', Math.sin(i * 1.5708) * 0.86, 1.9, -Math.cos(i * 1.5708) * 0.86, { ry: -i * 1.5708 }); P(ball(0.09, 8, 6), '#ffd23e', 0, 4.9, 0); }
  } else if (theme === 4) {
    P(ball(1.6, 9, 5), '#8b8fab', 0, -0.35, 0, { s: [1.05, 0.38, 0.95], ry: x }); if (k !== 3) P(cyl(1.15, 1.3, 0.2, 11), '#a3a7c0', 0, 0.18, 0);
    if (k === 0) for (const [a, b, r] of [[0.15, 0.1, 0.62], [-0.72, -0.35, 0.28], [0.5, -0.75, 0.22]]) { P(ring(r, r * 0.26, 6, 14), '#b9bdd3', a, 0.28, b, { rx: 1.5708 }); P(cyl(r, r, 0.04, 14), '#6e7291', a, 0.29, b); }
    if (k === 1) { P(ball(0.85, 16, 10), '#dfe8ff', 0, 0.3, 0); P(cyl(0.88, 0.92, 0.2, 16), '#ffffff', 0, 0.36, 0); P(box(0.5, 0.62, 0.5), '#ffffff', 0, 0.5, -0.78); P(box(0.3, 0.42, 0.05), '#36c5e8', 0, 0.48, -1.05); for (const i of [-1, 1]) P(ball(0.13, 8, 6), '#ffd76a', i * 0.46, 0.78, -0.58); P(cyl(0.02, 0.02, 0.7, 5), '#ffffff', 0.2, 1.4, 0.2); P(ball(0.07, 8, 6), '#ff5c4d', 0.2, 1.77, 0.2); }
    if (k === 2) { P(cyl(0.05, 0.07, 1.1, 6), '#e6e9f5', 0, 0.7, 0); P(ball(0.62, 16, 10), '#ffffff', 0, 1.5, 0.12, { s: [1, 1, 0.3], rx: 0.7 }); P(cyl(0.02, 0.02, 0.6, 5), '#ff5c4d', 0, 1.72, -0.18, { rx: -0.87 }); P(ball(0.08, 8, 6), '#ff5c4d', 0, 1.92, -0.42); }
    if (k === 3) { P(cyl(0.03, 0.03, 1.3, 6), '#ffffff', 0, 0.8, 0); P(box(0.62, 0.4, 0.03), '#ffd23e', 0.32, 1.24, 0); P(ball(0.07, 8, 6), '#ffffff', 0.32, 1.24, -0.02); }
    if (k === 4) { P(cyl(0.42, 0.5, 1.7, 16), '#ffffff', 0, 1.35, 0); P(cone(0.42, 0.9, 16), '#ff5c4d', 0, 2.65, 0); P(cyl(0.505, 0.505, 0.16, 16), '#ff5c4d', 0, 0.75, 0); P(ring(0.19, 0.05), '#ff5c4d', 0, 1.7, -0.44); P(ball(0.18, 10, 8), '#36c5e8', 0, 1.7, -0.36); for (let i = 0; i < 3; i++) P(box(0.07, 0.8, 0.5), '#36c5e8', Math.sin(i * 2.094 + 1) * 0.6, 0.68, Math.cos(i * 2.094 + 1) * 0.6, { ry: i * 2.094 + 1 }); }
  } else if (theme === 5) {
    P(cyl(1.3, 1.65, 0.45, 9), '#5b4334', 0, 0, 0); if (k !== 1) P(cyl(1.1, 1.3, 0.16, 9), '#6fa83a', 0, 0.26, 0);
    if (k === 0) { P(cyl(0.13, 0.22, 2, 8), '#8a5f3c', 0, 1.2, 0, { rz: -0.08 }); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; P(ball(0.5, 8, 5), i % 2 ? '#3f8f3a' : '#5bb04a', Math.cos(a) * 0.62 + 0.1, 2.2, Math.sin(a) * 0.62, { s: [1.3, 0.2, 0.42], ry: a, rz: -0.45 }); } }
    if (k === 1) for (const [x, y, h, q] of [[0, 0, 1.5, 0.5], [0.6, 0.35, 0.9, 0.38], [-0.6, -0.2, 1, 0.42]]) { P(cone(q, h, 6), '#6b4c3a', x, 0.2 + h / 2, y); P(cone(q * 0.4, h * 0.36, 6), '#ff8a2a', x, 0.24 + h * 0.84, y); }
    if (k === 2) { for (const [x, y, c] of [[0, 0, '#fff3df'], [0.55, 0.35, '#cfeeff'], [-0.45, 0.4, '#ffe0ea']]) { P(ball(0.4, 12, 9), c, x, 0.62, y, { s: [0.85, 1.15, 0.85] }); for (let i = 0; i < 4; i++) P(ball(0.08, 6, 5), '#8fbf6a', x + Math.cos(i * 1.6 + y) * 0.31, 0.5 + i * 0.12, y + Math.sin(i * 1.6 + y) * 0.31); } P(ring(0.82, 0.14, 6, 14), '#b98a4e', 0.02, 0.36, 0.2, { rx: 1.5708 }); }
    if (k === 3) for (let i = 0; i < 9; i++) { const a = i * 0.698; P(ball(0.42, 8, 5), i % 2 ? '#4f9e3f' : '#76bb4c', Math.cos(a) * 0.45, 0.62, Math.sin(a) * 0.45, { s: [1.25, 0.16, 0.34], ry: a, rz: 0.5 }); }
    if (k === 4) { P(cyl(0.55, 1.6, 2.8, 11), '#6b4c3a', 0, 1.5, 0); P(cyl(0.44, 0.5, 0.12, 11), '#ffd23e', 0, 2.9, 0); for (const [a, h] of [[0.4, 1.5], [2.3, 1.1], [4.2, 1.7]]) P(ball(0.17, 8, 6), '#ff7a2a', Math.cos(a) * (0.62 + (2.9 - h) * 0.2), 2.9 - h * 0.45, Math.sin(a) * (0.62 + (2.9 - h) * 0.2), { s: [0.8, 3.4, 0.8] }); for (let i = 0; i < 3; i++) P(ball(0.34 + i * 0.12, 9, 7), '#fff0dc', i * 0.18, 3.4 + i * 0.52, i * 0.1); }
  } else if (theme === 6) {
    if (k === 0) { for (const [x, y, h, c, a] of [[-0.45, 0, 0.4, '#e8404a', 0.2], [0.45, 0.1, 0.4, '#2f8fe8', -0.3], [0, 0, 1.18, '#46b94a', 0.5]]) { P(box(0.8, 0.8, 0.8), c, x, h, y, { ry: a }); P(box(0.5, 0.5, 0.82), '#fff6dc', x, h, y, { ry: a }); P(box(0.82, 0.5, 0.5), '#fff6dc', x, h, y, { ry: a }); } }
    if (k === 1) { const c = '#c9874a'; P(ball(0.6, 14, 10), c, 0, 0.62, 0, { s: [1, 1.05, 0.9] }); P(ball(0.4, 12, 8), '#f0cf9e', 0, 0.6, -0.24, { s: [0.95, 1, 0.8] }); P(ball(0.48, 14, 10), c, 0, 1.5, 0); P(ball(0.2, 10, 8), '#f0cf9e', 0, 1.42, -0.4, { s: [1.1, 0.8, 0.7] }); P(ball(0.07, 8, 6), '#2a2140', 0, 1.5, -0.54); for (const i of [-1, 1]) { P(ball(0.18, 10, 7), c, i * 0.36, 1.86, 0); P(ball(0.055, 8, 6), '#2a2140', i * 0.17, 1.62, -0.42); P(ball(0.22, 10, 7), c, i * 0.56, 0.78, -0.18, { s: [0.8, 1.3, 0.8], rz: i * 0.5 }); P(ball(0.26, 10, 7), c, i * 0.38, 0.2, -0.42, { s: [0.9, 0.8, 1.2] }); } }
    if (k === 2) { P(ball(0.8, 18, 12), '#ffffff', 0, 0.76, 0); for (let i = 0; i < 6; i++) P(ball(0.79, 8, 12), ['#ff5c4d', '#ffd23e', '#3fa9f5'][i % 3], Math.cos(i * 1.047) * 0.05, 0.76, Math.sin(i * 1.047) * 0.05, { s: [0.5, 1.02, 1.02], ry: -i * 1.047 }); }
    if (k === 3) for (const [x, y, c, a] of [[-0.3, 0, '#8f6be8', 0.4], [0.3, 0.3, '#ff8a2f', -0.5], [0.05, -0.5, '#46b94a', 1.3]]) { P(cyl(0.16, 0.16, 1.4, 10), c, x, 0.16, y, { rz: 1.5708, ry: a }); P(cone(0.15, 0.3, 10), c, x + Math.cos(a) * 0.84, 0.16, y + Math.sin(a) * 0.84, { rz: -1.5708, ry: a }); P(cyl(0.165, 0.165, 0.5, 10), '#ffffff', x, 0.16, y, { rz: 1.5708, ry: a }); }
    if (k === 4) { P(cyl(0.95, 0.95, 0.24, 18), '#e8404a', 0, 0.1, 0); P(cyl(0.62, 0.8, 1, 16), '#ffffff', 0, 0.7, 0); for (const [x, h, c, q] of [[0, 1.5, '#e8404a', 0.78], [0, 1.95, '#ffd23e', 0.62], [0, 2.35, '#46b94a', 0.48], [0, 2.7, '#2f8fe8', 0.35]]) P(ring(q * 0.72, q * 0.3, 8, 20), c, x, h, 0, { rx: 1.5708 }); P(cyl(0.12, 0.14, 2.4, 10), '#ffffff', 0, 1.9, 0); P(ball(0.24, 10, 8), '#ff8a2f', 0, 3.2, 0); }
  } else {
    if (k === 0) { P(cyl(1.2, 1.5, 0.5), '#f4f9ff', 0, 0, 0); P(cyl(0.16, 0.2, 0.6, 8), '#7a4e33', 0, 0.5, 0); [[0.95, 1, 1.1], [0.75, 0.9, 1.7], [0.5, 0.8, 2.25]].forEach(([r, h, y0]) => { P(cone(r, h, 9), '#1f7a5c', 0, y0, 0); P(cone(r * 0.72, h * 0.62, 9), '#ffffff', 0, y0 + h * 0.23, 0); }); }
    if (k === 1) { P(cyl(1.3, 1.6, 0.4), '#f4f9ff', 0, 0, 0); P(ball(0.62), '#ffffff', 0, 0.7, 0); P(ball(0.44), '#ffffff', 0, 1.5, 0); P(cone(0.08, 0.36, 8), '#ff8a3d', 0, 1.52, -0.52, { rx: -1.57 }); P(ring(0.4, 0.09), '#e8404a', 0, 1.18, 0, { rx: 1.57 }); P(cyl(0.3, 0.3, 0.34), '#2a2f52', 0, 2, 0); P(cyl(0.46, 0.46, 0.06), '#2a2f52', 0, 1.84, 0); for (const i of [-1, 1]) P(ball(0.05, 6, 5), '#2a2140', i * 0.15, 1.62, -0.41); }
    if (k === 2) { P(cyl(1.5, 1.8, 0.4), '#f4f9ff', 0, 0, 0); P(box(1.5, 1, 1.2), '#a4623c', 0, 0.7, 0); P(cone(1.35, 0.9, 4), '#ffffff', 0, 1.6, 0, { ry: 0.785 }); P(box(0.34, 0.6, 0.05), '#5a3017', -0.3, 0.5, -0.61); P(box(0.34, 0.3, 0.05), '#ffd87a', 0.35, 0.75, -0.61); P(box(0.24, 0.6, 0.24), '#7d4a30', 0.4, 1.85, 0.2); }
    if (k === 3) { P(cyl(1, 1.15, 0.24, 7), '#eaf5ff', 0, 0.02, 0); P(cyl(0.6, 0.8, 0.3, 6), '#ffffff', 0.2, 0.2, 0.1); }
    if (k === 4) { P(cyl(0.9, 1.1, 0.4), '#f4f9ff', 0, 0, 0); P(cyl(0.06, 0.09, 2, 8), '#2a2f52', 0, 1.1, 0); P(box(0.36, 0.46, 0.36), '#ffe08a', 0, 2.2, 0); P(cone(0.34, 0.26, 4), '#2a2f52', 0, 2.55, 0, { ry: 0.785 }); }
  }
}
const pin = (B, w) => { B.add(cyl(0.25, 0.25, w * 0.72, 16), '#e9b878', 0, 0.27, 0, { rz: 1.5708 }); for (const s of [-1, 1]) B.add(cyl(0.1, 0.12, w * 0.16, 12), '#e8505f', s * w * 0.43, 0.27, 0, { rz: 1.5708 }); };
const crate = (B, w, d) => { B.add(box(w, 0.72, d), '#c98a4b', 0, 0.36, 0); for (const s of [-1, 1]) B.add(box(w + 0.06, 0.12, 0.1), '#8a5a2c', 0, 0.68, s * (d / 2 - 0.02)).add(box(w + 0.06, 0.12, 0.1), '#8a5a2c', 0, 0.08, s * (d / 2 - 0.02)).add(box(0.1, 0.12, d + 0.06), '#8a5a2c', s * (w / 2 - 0.02), 0.68, 0).add(box(0.1, 0.7, 0.1), '#8a5a2c', s * (w / 2 - 0.02), 0.36, -d / 2 + 0.02).add(box(0.1, 0.7, 0.1), '#8a5a2c', s * (w / 2 - 0.02), 0.36, d / 2 - 0.02); B.add(ball(0.17, 10, 8), '#ff8f3a', -0.16, 0.76, 0.05).add(ball(0.17, 10, 8), '#ffd23e', 0.14, 0.76, -0.08).add(ball(0.15, 10, 8), '#ff8f3a', 0.05, 0.78, 0.2); };
const penguin = B => { B.add(ball(0.36), '#2a2f52', 0, 0.42, 0, { s: [1, 1.2, 0.95] }); B.add(ball(0.3), '#ffffff', 0, 0.37, -0.11, { s: [0.92, 1.12, 0.9] }); B.add(cone(0.08, 0.22, 8), '#ff9b2f', 0, 0.62, -0.38, { rx: -1.57 }); for (const s of [-1, 1]) { B.add(ball(0.06, 8, 6), '#ffffff', s * 0.12, 0.72, -0.28); B.add(ball(0.035, 6, 5), '#14172b', s * 0.12, 0.72, -0.335); B.add(ball(0.13, 8, 6), '#ff9b2f', s * 0.15, 0.04, -0.12, { s: [1, 0.4, 1.4] }); B.add(ball(0.2, 8, 6), '#2a2f52', s * 0.35, 0.42, 0, { s: [0.35, 1.2, 0.7], rz: s * 0.4 }); } B.add(ring(0.3, 0.07), '#e8404a', 0, 0.58, 0, { rx: 1.57 }); };

const barrel = B => { B.add(cyl(0.44, 0.38, 0.4, 16), '#a8642f', 0, 0.62, 0).add(cyl(0.38, 0.44, 0.4, 16), '#a8642f', 0, 0.2, 0).add(cyl(0.4, 0.4, 0.03, 16), '#d39a5c', 0, 0.82, 0); for (const h of [0.14, 0.7]) B.add(cyl(0.44, 0.44, 0.07, 16), '#4c4660', 0, h, 0); };
const ghost = B => { B.add(ball(0.42, 18, 12), '#ffffff', 0, 0.78, 0).add(cyl(0.42, 0.5, 0.62, 18), '#ffffff', 0, 0.46, 0); for (let i = 0; i < 8; i++) B.add(ball(0.15, 8, 6), '#ffffff', Math.cos(i * 0.7854) * 0.38, 0.15, Math.sin(i * 0.7854) * 0.38); for (const s of [-1, 1]) B.add(ball(0.075, 8, 8), '#2a2140', s * 0.15, 0.86, -0.38, { s: [1, 1.4, 0.6] }).add(ball(0.12, 8, 6), '#ffffff', s * 0.5, 0.62, -0.1); B.add(ball(0.08, 8, 8), '#2a2140', 0, 0.64, -0.42, { s: [1, 1.3, 0.6] }); };
const ufo = B => { B.add(ball(0.52, 22, 10), '#aab4d8', 0, 0.34, 0, { s: [1, 0.3, 1] }).add(ring(0.47, 0.06, 8, 26), '#7a84b5', 0, 0.34, 0, { rx: 1.5708 }).add(ball(0.29, 16, 10), '#8ff0c4', 0, 0.47, 0, { s: [1, 0.95, 1] }).add(cone(0.34, 0.24, 16), '#ffe98a', 0, 0.12, 0); for (let i = 0; i < 8; i++) B.add(ball(0.065, 8, 6), i % 2 ? '#ffd23e' : '#ff5c4d', Math.cos(i * 0.7854) * 0.47, 0.37, Math.sin(i * 0.7854) * 0.47); for (const s of [-1, 1]) B.add(ball(0.05, 8, 6), '#2a2140', s * 0.1, 0.58, -0.24); };
const dino = (B, w) => { B.add(ball(0.4, 14, 10), '#36b38a', 0, 0.44, 0, { s: [1.35, 0.9, 0.85] }).add(ball(0.33, 12, 8), '#d9f5c0', 0, 0.36, 0, { s: [1.25, 0.8, 0.86] }).add(cyl(0.13, 0.2, 0.55, 10), '#36b38a', 0.46, 0.78, 0, { rz: -0.35 }).add(ball(0.23, 12, 9), '#36b38a', 0.62, 1.1, 0, { s: [1.3, 0.95, 0.95] }).add(cone(0.19, 0.6, 9), '#36b38a', -0.66, 0.5, 0, { rz: 1.35 }); for (let i = 0; i < 5; i++) B.add(cone(0.1, 0.2, 4), '#ff8a2f', -0.42 + i * 0.2, 0.86 - Math.abs(i - 2) * 0.05, 0); for (const s of [-1, 1]) B.add(ball(0.06, 8, 6), '#ffffff', 0.68, 1.2, s * 0.17).add(ball(0.035, 6, 6), '#2a2140', 0.71, 1.21, s * 0.21).add(cyl(0.11, 0.13, 0.3, 8), '#2b9572', 0.28, 0.13, s * 0.2).add(cyl(0.11, 0.13, 0.3, 8), '#2b9572', -0.28, 0.13, s * 0.2); };
const train = (B, w) => { B.add(box(w, 0.26, 0.6), '#2f8fe8', 0, 0.3, 0).add(cyl(0.27, 0.27, w * 0.56, 16), '#e8404a', w * 0.18, 0.56, 0, { rz: 1.5708 }).add(box(w * 0.32, 0.72, 0.62), '#ffd23e', -w * 0.3, 0.72, 0).add(box(w * 0.4, 0.1, 0.74), '#e8404a', -w * 0.3, 1.1, 0).add(box(w * 0.18, 0.26, 0.64), '#d8f0ff', -w * 0.3, 0.84, 0).add(cyl(0.13, 0.08, 0.34, 10), '#2a2140', w * 0.32, 0.95, 0).add(ball(0.1, 8, 6), '#ffd23e', w * 0.1, 0.84, 0).add(cyl(0.12, 0.12, 0.06, 12), '#ffe98a', w * 0.48, 0.58, 0, { rz: 1.5708 }); for (const x of [-0.32, 0, 0.32]) for (const s of [-1, 1]) B.add(cyl(0.17, 0.17, 0.1, 14), '#2a2140', x * w, 0.17, s * 0.31, { rx: 1.5708 }).add(cyl(0.07, 0.07, 0.12, 8), '#ffd23e', x * w, 0.17, s * 0.31, { rx: 1.5708 }); };
const robot = B => { B.add(box(0.72, 0.56, 0.56), '#9fb2c9', 0, 0.44, 0).add(box(0.56, 0.44, 0.48), '#b9c9dc', 0, 0.98, 0).add(box(0.42, 0.26, 0.04), '#2a2140', 0, 0.47, -0.29).add(cyl(0.03, 0.03, 0.24, 6), '#e8404a', 0, 1.3, 0).add(ball(0.08, 8, 6), '#ffd23e', 0, 1.44, 0).add(box(0.3, 0.06, 0.04), '#2a2140', 0, 0.86, -0.25).add(cyl(0.04, 0.04, 0.3, 8), '#ffd23e', 0, 0.5, 0.4, { rx: 1.5708 }).add(ring(0.12, 0.04, 6, 12), '#ffd23e', 0, 0.62, 0.56).add(ring(0.12, 0.04, 6, 12), '#ffd23e', 0, 0.38, 0.56); for (const s of [-1, 1]) B.add(ball(0.09, 10, 8), '#8dff6a', s * 0.13, 1.05, -0.23).add(ball(0.05, 8, 6), ['#ff5c4d', '#ffd23e'][(s + 1) / 2], s * 0.1, 0.48, -0.31).add(cyl(0.07, 0.07, 0.4, 8), '#e8404a', s * 0.44, 0.44, 0, { rz: s * 0.2 }).add(box(0.24, 0.16, 0.42), '#e8404a', s * 0.19, 0.08, -0.03); };
const boulder = B => { B.add(ball(0.52, 9, 6), '#9a7b5f', 0, 0.5, 0, { s: [1, 0.95, 1.02] }).add(ball(0.2, 7, 5), '#82654c', 0.28, 0.72, -0.24).add(ball(0.16, 7, 5), '#b39576', -0.3, 0.6, -0.3).add(ball(0.17, 7, 5), '#82654c', -0.2, 0.86, 0.16); };
const duck = B => { B.add(ball(0.22, 14, 10), '#ffc21a', 0, 0.2, 0, { s: [0.95, 0.8, 1.25] }).add(ball(0.15, 12, 10), '#ffd23e', 0, 0.46, -0.13).add(cone(0.07, 0.15, 8), '#ff7a2f', 0, 0.44, -0.31, { rx: -1.57 }).add(cone(0.09, 0.2, 8), '#ffc21a', 0, 0.3, 0.27, { rx: 0.9 }); for (const s of [-1, 1]) B.add(ball(0.026, 6, 6), '#2a2140', s * 0.07, 0.51, -0.25).add(ball(0.12, 8, 6), '#ffb000', s * 0.18, 0.22, 0.03, { s: [0.4, 0.7, 1.2] }); };
const GLOW = ['#ff6fd8', '#4fe3ff', '#ffb03a', '#8dff6a'], swirl = (c0, full) => canvas(128, 128, (c, w) => {
  c.fillStyle = c0; c.beginPath(); full ? c.rect(0, 0, w, w) : c.arc(64, 64, 64, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineCap = 'round'; c.lineWidth = 6; for (let k = 0; k < 3; k++) { c.beginPath(); for (let i = 0; i < 40; i++) { const a = k * 2.094 + i * 0.13, r = 6 + i * 1.35; c.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } c.stroke(); }
});
let halo = null, shine = null, pit = null, aura = null;

export function dress(C) {
  const n = C.course, th = (C.dark ? NIGHTS : THEMES)[n], town = n - FIRST, edge = C.kerbs.filter(k => !k.lift), g = new T.Group(), cup = new T.Vector3(C.cup[0], -C.cup[1], 0.34), B = kerbs(C, th, n), moving = [];
  const F = floors(C, th, cup); g.add(F);
  const hills = slopes(C); if (hills) g.add(hills);
  g.add(shade(C)); const cupH = C.floorAt(...C.cup), root = C.low - 1.2;

  // Blocks: windmill walls and lumps of ice.
  C.mills.forEach((q, k) => {
    const M = new Batch(), at = C.blocks.filter(b => b.look === 'mill')[k * 2], h = at.h, w = q.half - 0.66, house = new T.Group(); house.position.copy(V(q.x, q.y, h)); house.rotation.y = -q.a; g.add(house);
    for (const s of [-1, 1]) { const x = s * (0.66 + w / 2); M.add(box(w, 0.95, 1.6), '#fff3df', x, 0.47, 0.8); M.add(box(w + 0.06, 0.14, 1.68), '#ff5c4d', x, 0.98, 0.8); }
    M.add(box(1.4, 0.3, 1.6), '#fff3df', 0, 0.88, 0.8); M.add(cyl(0.52, 0.86, 1.3, 8), '#ffffff', 0, 1.65, 0.8); M.add(cyl(0.6, 0.6, 0.1, 8), '#ff5c4d', 0, 2.3, 0.8); M.add(cone(0.72, 0.7, 8), '#ff5c4d', 0, 2.7, 0.8); M.add(box(0.26, 0.34, 0.06), '#2a4d6e', 0, 1.5, 0.04); house.add(M.mesh());
    const S = new Batch(); for (let i = 0; i < q.sails; i++) { const a = i * 6.28318 / q.sails, dx = Math.sin(a), dh = -Math.cos(a); S.add(box(0.1, 1.6, 0.06), '#a8713c', dx * 0.8, dh * 0.8, 0, { rz: a }); S.add(box(0.42, 1.15, 0.04), i % 2 ? '#ffd23e' : '#ff5c4d', dx * 1.02 + Math.cos(a) * 0.2, dh * 1.02 + Math.sin(a) * 0.2, 0, { rz: a }); } S.add(ball(0.17), '#a8713c');
    const m = S.mesh(); m.position.set(0, 1.75, 0.16); house.add(m); moving.push(t => { m.rotation.z = t / HZ * q.w; });
  });
  for (const b of C.blocks) if (b.look === 'brick') { const [p, q, r] = b.p, x = (p[0] + r[0]) / 2, y = (p[1] + r[1]) / 2, w = Math.hypot(q[0] - p[0], q[1] - p[1]), c = ['#e8404a', '#2f8fe8', '#46b94a', '#ff8a2f'][Math.round(Math.abs(x * 3 + y * 5)) % 4], o = { ry: b.a }; B.add(box(w, b.top, w), c, x, b.h + b.top / 2, y, { ry: -b.a }); for (const i of [-1, 1]) for (const j of [-1, 1]) B.add(cyl(w * 0.17, w * 0.17, 0.14, 12), c, x + i * w * 0.25, b.h + b.top + 0.07, y + j * w * 0.25, o); }
  for (const b of C.blocks) if (b.look === 'ice') { const [p, q, r] = b.p, w = Math.hypot(q[0] - p[0], q[1] - p[1]), d = Math.hypot(r[0] - q[0], r[1] - q[1]), x = (p[0] + r[0]) / 2, y = (p[1] + r[1]) / 2, o = { ry: -b.a }; B.add(box(w, b.top, d), '#8fd3f2', x, b.h + b.top / 2, y, o); B.add(box(w + 0.1, 0.16, d + 0.1), '#ffffff', x, b.h + b.top, y, o); }

  for (const b of C.blocks) if (BLOCKS[b.look]) { const [p, q, r] = b.p; BLOCKS[b.look](B, (p[0] + r[0]) / 2, (p[1] + r[1]) / 2, b.h, Math.hypot(q[0] - p[0], q[1] - p[1]), Math.hypot(r[0] - q[0], r[1] - q[1]), b.top, { ry: -b.a }); }
  street(C, B, g, moving);

  // Tracks and tubes
  const frames = C.rails.map(r => r.look === 'pipe' ? null : track(r, B, th));
  for (const r of C.rails) {
    if (r.look === 'slide') { const { x, y } = r, top = r.pts[0][2]; B.add(cyl(0.7, 0.95, top + 1.2 - root, 14), '#ffffff', x, (top + 0.6 + root) / 2, y); for (let i = 0; i < 6; i++) { const u = (i + 0.5) / 6; B.add(cyl(0.95 - u * 0.25, 0.98 - u * 0.25, 0.34, 14), '#ff5c4d', x, root + u * (top + 1.2 - root), y); } B.add(cone(0.95, 0.9, 14), '#ffd23e', x, top + 1.8, y); }
    if (r.look === 'pipe') {
      const a = r.pts[0], b = r.pts[r.pts.length - 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) + 0.2, o = { rx: Math.abs(dy) > Math.abs(dx) ? 1.5708 : 0, rz: Math.abs(dx) > Math.abs(dy) ? 1.5708 : 0 };
      const m = new T.Mesh(cyl(0.33, 0.33, L, 20), stuff({ color: th.tube, transparent: true, opacity: 0.5, side: T.DoubleSide }, 0.08)); m.position.copy(V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2] + 0.26)); m.rotation.set(o.rx, 0, o.rz); m.castShadow = true; g.add(m);
      for (const q of [a, b]) B.add(ring(0.36, 0.08), th.accent2, q[0] + (q === a ? -1 : 1) * dx / L * 0.1, q[2] + 0.28, q[1] + (q === a ? -1 : 1) * dy / L * 0.1, { ry: Math.abs(dx) > Math.abs(dy) ? 1.5708 : 0 });
    }
    if (r.look === 'loop') for (const s of [-1, 1]) { const a = r.pts[0], b = r.pts.at(-1), tall = Math.max(...r.pts.map(p => p[2])) - a[2]; B.add(cyl(0.07, 0.07, tall + 0.4, 8), '#8a5a3a', (a[0] + b[0]) / 2 + s * 0.95 * r.side[0], a[2] + tall / 2, (a[1] + b[1]) / 2 + s * 0.95 * r.side[1]); }
  }

  // Spinners
  for (const r of C.rotors) {
    const S = new Batch(), h = C.floorAt(r.x, r.y);
    for (let i = 0; i < r.arms; i++) {
      const a = i * 6.28318 / r.arms, c = Math.cos(a), s = Math.sin(a), L = r.len; if (SPINNERS[r.look]) { SPINNERS[r.look](S, L, a, i); continue; }
      if (r.look === 'whisk') for (const k of [0, 0.7, 1.4]) S.add(ring(L * 0.34, 0.035, 6, 20), '#dfe6ee', c * L * 0.62, 0.24, s * L * 0.62, { ry: a, rx: k * (c ? 1 : 1), s: [1.12, 0.62, 1] });
      const col2 = r.look === 'bones' ? ['#fff6df', '#f3e6c4'] : r.look === 'crayon' ? [['#8f6be8', '#e8404a', '#2f8fe8', '#46b94a'][i % 4], '#ffffff'] : r.look === 'dish' ? ['#ffffff', '#36c5e8'] : r.look === 'candy' ? ['#ffffff', '#e8404a'] : r.look === 'whisk' ? ['#b9c4d2', '#b9c4d2'] : ['#ffd23e', '#ff5c4d'], k = 6; for (let j = 0; j < (r.look === 'whisk' ? 3 : k); j++) S.add(cyl(0.12, 0.12, L / k, 10), col2[j % 2], c * L * (j + 0.5) / k, 0.2, s * L * (j + 0.5) / k, { ry: a, rz: 1.5708 });
      if (r.look !== 'whisk') S.add(ball(0.17), col2[1], c * L * 0.98, 0.2, s * L * 0.98);
    }
    if (r.look === 'hands') dial(B, r.x, r.y, h, r.len);
    if (SPINNERS[r.look]) hub(r.look, S, r.len); else if (r.look === 'carousel') { S.add(cyl(0.34, 0.42, 0.5), '#ffffff', 0, 0.25, 0); S.add(cyl(0.1, 0.1, 1.5), '#ffd23e', 0, 1.1, 0); for (let i = 0; i < 10; i++) { const a = i * 0.62832; S.tri(V(0, 0, 2.2), V(Math.cos(a) * 1.05, Math.sin(a) * 1.05, 1.62), V(Math.cos(a + 0.62832) * 1.05, Math.sin(a + 0.62832) * 1.05, 1.62), i % 2 ? '#ffffff' : '#ff5c4d'); } S.add(ball(0.12), '#ffd23e', 0, 2.25, 0); }
    else if (r.look === 'whisk') { S.add(cyl(0.2, 0.24, 0.5), '#7fd0c0', 0, 0.25, 0); S.add(ball(0.2), '#7fd0c0', 0, 0.5, 0); } else if (r.look === 'dish') { S.add(cyl(0.2, 0.32, 0.6), '#a9aec6', 0, 0.3, 0).add(ball(0.6, 18, 10), '#ffffff', 0, 0.98, 0.1, { s: [1, 1, 0.32], rx: 0.6 }).add(cyl(0.025, 0.025, 0.6, 5), '#ff5c4d', 0, 1.18, -0.18, { rx: -0.97 }).add(ball(0.09), '#ff5c4d', 0, 1.35, -0.42); } else if (n === 5) S.add(ball(0.44, 14, 10), '#fff3df', 0, 0.42, 0, { s: [0.9, 1.15, 0.9] }).add(ball(0.13, 8, 6), '#36b38a', 0.26, 0.6, -0.26).add(ball(0.11, 8, 6), '#36b38a', -0.3, 0.42, -0.2).add(ball(0.12, 8, 6), '#36b38a', 0.04, 0.8, 0.2); else { S.add(cyl(0.24, 0.3, 0.6), n === 6 ? '#ff8a2f' : '#1f7a5c', 0, 0.3, 0); S.add(ball(0.24), n === 6 ? '#ffffff' : '#ffd87a', 0, 0.7, 0); }
    const m = S.mesh(); m.position.copy(V(r.x, r.y, h)); g.add(m); moving.push(t => { m.rotation.y = t / HZ * r.w; });
    if (r.look === 'door') { const G = new Batch(); for (let i = 0; i < r.arms; i++) { const a = i * 6.28318 / r.arms; G.add(box(r.len, 0.8, 0.03), '#bfe9ff', Math.cos(a) * r.len / 2, 0.5, Math.sin(a) * r.len / 2, { ry: a }); } const p = G.mesh(paint({ transparent: true, opacity: 0.42, depthWrite: false, side: T.DoubleSide })); p.castShadow = false; m.add(p); }
  }
  for (const s of C.sliders) {
    const S = new Batch(), up = C.floorAt(s.x, s.y); MOVERS[s.look] ? MOVERS[s.look](S, s.w, s.d) : s.look === 'pin' ? pin(S, s.w) : s.look === 'penguin' ? penguin(S) : s.look === 'crate' ? crate(S, s.w, s.d) : s.look === 'barrel' ? barrel(S) : s.look === 'ghost' ? ghost(S) : s.look === 'ufo' ? ufo(S) : s.look === 'dino' ? dino(S, s.w) : s.look === 'train' ? train(S, s.w) : s.look === 'robot' ? robot(S) : s.look === 'boulder' ? boulder(S) : S.add(ball(0.5, 18, 14), '#ffffff', 0, 0.48, 0).add(ball(0.12, 8, 6), '#c4daf2', 0.3, 0.75, -0.25);
    const m = S.mesh(); m.rotation.order = 'YXZ'; if (s.look === 'penguin') m.rotation.x = -0.4; g.add(m); if (s.look === 'ghost') { m.material = paint({ transparent: true, emissive: '#6a78c8', emissiveIntensity: 0.35 }); moving.push(t => { const v = ghostly(s, t); m.material.opacity = 0.16 + 0.8 * v; m.castShadow = v > 0.5; m.scale.setScalar(0.86 + 0.14 * v); }); }
    moving.push(t => { const [x, y, vx, vy] = sliderAt(s, t); { const h = C.floorAt(x, y), [lift, lean] = riding(s, (x - s.x) * s.rx + (y - s.y) * s.ry); m.position.copy(V(x, y, (h < -99 || s.road ? up : h) + lift)); m.rotation.y = -s.a; m.rotation.z = lean; } if (s.look === 'ghost') m.position.y += Math.sin(t * 0.03 + s.ph) * 0.08; if (s.look === 'barrel') m.rotation.y += t * 0.02; if (s.look === 'dino' || s.look === 'train' || TURNS[s.look]) { const v = vx * s.rx + vy * s.ry; m.scale.x = Math.abs(v) < 0.12 ? v / 0.12 || 0.01 : Math.sign(v); if (Math.abs(m.scale.x) < 0.15) m.scale.x = 0.15; m.rotation.z += Math.sin(t * 0.09 + s.ph) * (s.look === 'dino' ? 0.07 : s.look === 'cow' || s.look === 'swan' ? 0.045 : 0.012); } if (s.look === 'guard') { m.rotation.z = Math.sin(t * 0.12 + s.ph) * 0.11; m.position.y += Math.abs(Math.sin(t * 0.12 + s.ph)) * 0.06; } if (s.look === 'cleaner') m.rotation.y = -s.a + t * 0.02; if (s.look === 'robot') { m.rotation.z = Math.sin(t * 0.13 + s.ph) * 0.09; m.rotation.y += Math.sin(t * 0.065) * 0.14; } if (s.look === 'boulder') m.rotation.y += Math.sin(t * 0.01 * s.sp + s.ph) * 1.4; if (s.look === 'ufo') { m.position.y += 0.05 + Math.sin(t * 0.05 + s.ph) * 0.04; m.rotation.z = (vx * s.rx + vy * s.ry) * -0.12; } if (s.look === 'penguin') { m.rotation.z = Math.sin(t * 0.11 + s.ph) * 0.13; m.rotation.y += (vx * s.rx + vy * s.ry) * 0.3; } });
  }
  // Bumpers, one mesh each so they can bounce.
  const bumpers = C.bumpers.map(([x, y, r]) => {
    const S = new Batch();
    if (town >= 0) BUMPERS[town](S, r);
    else if (n === 0) { S.add(cyl(r * 0.8, r, 0.3), '#ffffff', 0, 0.15, 0); S.add(ring(r * 0.93, 0.07), '#ffd23e', 0, 0.3, 0, { rx: 1.5708 }); S.add(ball(r * 0.96, 18, 10), '#ff5c4d', 0, 0.32, 0, { s: [1, 0.62, 1] }); S.add(cyl(r * 0.3, r * 0.42, 0.06), '#ffffff', 0, 0.32 + r * 0.58, 0); }
    else if (n === 1) { S.add(cyl(r * 0.98, r * 0.78, 0.36, 14), '#7fd0c0', 0, 0.18, 0); S.add(ball(r, 18, 10), '#fff3f0', 0, 0.38, 0, { s: [1, 0.55, 1] }); S.add(ball(r * 0.6, 14, 8), '#fff3f0', 0, 0.38 + r * 0.5, 0, { s: [1, 0.6, 1] }); S.add(ball(0.1, 10, 8), '#e8303f', 0, 0.45 + r * 0.86, 0); }
    else if (n === 3) { for (let i = 0; i < 8; i++) S.add(ball(r * 0.62, 12, 10), i % 2 ? '#ff8a2f' : '#f77a1c', Math.cos(i * 0.7854) * r * 0.45, r * 0.72, Math.sin(i * 0.7854) * r * 0.45, { s: [1, 1.18, 1] }); S.add(cyl(0.05, 0.08, 0.24, 7), '#5c8a3a', 0, r * 1.5, 0, { rz: 0.25 }); for (const s of [-1, 1]) S.add(cone(r * 0.2, 0.05, 3), '#ffe98a', s * r * 0.38, r * 0.95, -r * 0.98, { rx: -1.57 }); S.add(box(r * 0.8, r * 0.16, 0.05), '#ffe98a', 0, r * 0.52, -r * 1.02); }
    else if (n === 4) { const c = [['#ffb03a', '#ffe09a'], ['#5bb8ff', '#d5eeff'], ['#8dd96a', '#e4ffd0']][Math.round(Math.abs(x * 3 + y)) % 3]; S.add(ball(r, 20, 14), c[0], 0, r * 0.9, 0).add(cyl(r * 0.985, r * 0.985, r * 0.2, 20), c[1], 0, r * 1.05, 0).add(ring(r * 1.32, r * 0.12, 4, 28), '#ffffff', 0, r * 0.95, 0, { rx: 1.35, s: [1, 1, 0.3] }); }
    else if (n === 5) { S.add(ball(r * 1.02, 12, 8), '#8f7a63', 0, r * 0.42, 0, { s: [1, 0.7, 1] }); for (const [a, q, c] of [[0.3, 0.62, '#e06aa8'], [2.3, 0.7, '#c94f94'], [4.4, 0.6, '#f08cc0']]) S.add(cone(r * q * 0.72, r * 2, 5), c, Math.cos(a) * r * 0.36, r * 1.15, Math.sin(a) * r * 0.36, { rz: -Math.cos(a) * 0.3, rx: -Math.sin(a) * 0.3 }); }
    else if (n === 6) { S.add(cyl(r, r, 0.42, 20), '#ff5c4d', 0, 0.24, 0).add(ring(r * 0.99, 0.045, 6, 24), '#ffffff', 0, 0.43, 0, { rx: 1.5708 }).add(ring(r * 0.99, 0.045, 6, 24), '#ffffff', 0, 0.06, 0, { rx: 1.5708 }).add(cyl(r * 0.94, r * 0.94, 0.05, 20), '#fff6dc', 0, 0.44, 0); for (const s of [-1, 1]) S.add(cyl(0.025, 0.03, r * 1.5, 6), '#a8713c', s * r * 0.2, 0.52, 0, { rz: 1.2 * s, ry: 0.5 }).add(ball(0.07, 8, 6), '#ffd23e', -s * r * 0.45, 0.62, s * 0.12); }
    else { S.add(ball(r, 18, 14), '#e8404a', 0, r * 0.9, 0); S.add(ring(r * 0.99, 0.05), '#ffd87a', 0, r * 0.9, 0, { rx: 1.5708 }); S.add(cyl(0.09, 0.09, 0.14, 10), '#ffd87a', 0, r * 1.95, 0); }
    const m = S.mesh(); m.position.copy(V(x, y, C.floorAt(x, y))); g.add(m); return m;
  });
  // Boost pads and patches lie on the floor.
  const pads = [];
  for (const b of C.boosts) { const tex = chevrons('#3b2f6b', '#ffe14d'), m = new T.Mesh(new T.PlaneGeometry(1.1, 1.3), new T.MeshBasicMaterial({ map: tex })); tex.repeat.set(1, 1.4); m.rotation.order = 'YXZ'; m.rotation.set(-1.5708, -b.a, 0); m.position.copy(V(b.x, b.y, b.h + 0.012)); g.add(m); pads.push(tex); }
  // Geysers bubble and then blow. Trampolines give when a ball lands on them.
  const jets = C.jets.map(j => {
    const S = new Batch(), h = j.h; let m;
    if (town >= 0 && j.every) S.add(cyl(j.r * 1.02, j.r * 1.08, 0.16, 26), '#d9d3e0', 0, 0.04, 0).add(ring(j.r * 0.98, 0.07, 6, 26), '#ffffff', 0, 0.13, 0, { rx: 1.5708 }).add(cyl(j.r * 0.9, j.r * 0.9, 0.03, 24), '#4fcbe8', 0, 0.12, 0).add(ring(j.r * 0.42, 0.04, 6, 18), '#ffcf5a', 0, 0.14, 0, { rx: 1.5708 });
    else if (town >= 0) { const w = j.r * 1.75, o = { ry: -j.a }, c = Math.cos(j.a), s = Math.sin(j.a); S.add(box(w, 0.16, w), '#ff93b4', 0, 0.06, 0, o).add(box(w + 0.05, 0.05, w + 0.05), '#ffffff', 0, 0.06, 0, o); for (const i of [-2, 0, 2]) S.add(box(w / 7, 0.165, w * 0.99), '#ffffff', i * w / 7 * c, 0.06, -i * w / 7 * s, o); for (const i of [-1, 1]) { S.add(ball(w * 0.24, 12, 7), '#ffffff', i * w * 0.24 * c + w * 0.33 * s, 0.17, -i * w * 0.24 * s + w * 0.33 * c, { ...o, s: [1, 0.3, 0.6] }); for (const k of [-1, 1]) S.add(ball(0.05, 6, 5), '#ffd23e', i * w * 0.22, 0.15, k * w * 0.2, o); } }
    else if (n === 5) { S.add(ring(j.r * 0.86, 0.16, 7, 13), '#a58d72', 0, 0.02, 0, { rx: 1.5708, s: [1, 1, 0.7] }).add(ring(j.r * 0.62, 0.1, 6, 16), '#fff0dc', 0, 0.02, 0, { rx: 1.5708, s: [1, 1, 0.5] }).add(cyl(j.r * 0.64, j.r * 0.64, 0.03, 24), '#35c3d2', 0, 0.015, 0); }
    else { S.add(ring(j.r * 0.92, 0.1, 8, 28), '#8f6be8', 0, 0.05, 0, { rx: 1.5708 }).add(cyl(j.r * 0.88, j.r * 0.88, 0.05, 28), '#2a2f52', 0, 0.03, 0); for (let i = 0; i < 14; i++) S.add(ball(0.06, 6, 5), i % 2 ? '#ffd23e' : '#ffffff', Math.cos(i * 0.4488) * j.r * 0.92, 0.13, Math.sin(i * 0.4488) * j.r * 0.92); }
    m = S.mesh(); m.position.copy(V(j.x, j.y, h)); g.add(m); const tex = chevrons('rgba(0,0,0,0)', '#ffffff'), a = new T.Mesh(new T.PlaneGeometry(0.75, 0.95), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })); tex.repeat.set(1, 1.3); a.rotation.order = 'YXZ'; a.rotation.set(-1.5708, -j.a, 0); a.position.copy(V(j.x, j.y, h + (town >= 0 ? 0.165 : 0.07))); a.renderOrder = 2; g.add(a); pads.push(tex);
    let col = null; if (j.every) { const W = new Batch(); W.add(cyl(0.34, 0.26, 2.2, 14), '#d8f7fb', 0, 1.1, 0); for (let i = 0; i < 7; i++) W.add(ball(0.3, 9, 7), i % 2 ? '#ffffff' : '#c4f0f6', Math.cos(i * 0.9) * 0.34, 2.15 + (i % 2) * 0.16, Math.sin(i * 0.9) * 0.34); for (let i = 0; i < 6; i++) W.add(ball(0.17, 8, 6), '#ffffff', Math.cos(i * 1.05) * 0.5, 0.08, Math.sin(i * 1.05) * 0.5); col = W.mesh(paint({ transparent: true, opacity: 0.72, depthWrite: false })); col.castShadow = false; col.position.copy(m.position); g.add(col); }
    return { m, col, j, hit: -9 };
  });
  for (const p of C.patches) g.add(puddle(p.s, p.x, p.y, C, p.r, th));

  // The cup, its rim and the flag
  const well = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 0.5, 28, 1, true), new T.MeshBasicMaterial({ map: pit ||= canvas(4, 64, c => { const r = c.createLinearGradient(0, 0, 0, 64); r.addColorStop(0, '#2f86c4'); r.addColorStop(0.35, '#1b5f96'); r.addColorStop(1, '#0b2c52'); c.fillStyle = r; c.fillRect(0, 0, 4, 64); }), side: T.BackSide })); well.position.copy(V(C.cup[0], C.cup[1], cupH - 0.25)); g.add(well);
  const bed = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 0.02, 28), new T.MeshBasicMaterial({ color: '#4fd8ff' })); bed.position.copy(V(C.cup[0], C.cup[1], cupH - 0.5)); g.add(bed);
  const rim = new T.Mesh(ring(0.355, 0.03, 6, 32), stuff({ color: '#ffffff' }, 0.2)); rim.rotation.x = 1.5708; rim.position.copy(V(C.cup[0], C.cup[1], cupH + 0.005)); g.add(rim);
  // A soft ring of light round the cup, so it can be found from far off.
  shine ||= canvas(128, 128, c => { const r = c.createRadialGradient(64, 64, 20, 64, 64, 64); r.addColorStop(0, 'rgba(190,245,255,.95)'); r.addColorStop(0.35, 'rgba(150,232,255,.42)'); r.addColorStop(1, 'rgba(140,225,255,0)'); c.fillStyle = r; c.fillRect(0, 0, 128, 128); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(64, 64, 20, 0, 7); c.fill(); });
  const glow = new T.Mesh(new T.PlaneGeometry(2.3, 2.3), new T.MeshBasicMaterial({ map: shine, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); glow.rotation.x = -1.5708; glow.position.copy(V(C.cup[0], C.cup[1], cupH + 0.02)); glow.renderOrder = 3; g.add(glow);
  const flag = new T.Group(), pole = new Batch().add(cyl(0.035, 0.035, 3, 8), '#ffffff', 0, 1.5, 0).add(ball(0.07), '#ffd23e', 0, 3.02, 0).mesh(); flag.add(pole);
  const cloth = new T.Mesh(new T.PlaneGeometry(1.15, 0.72, 8, 1), new T.MeshBasicMaterial({ side: T.DoubleSide, map: canvas(128, 80, (c, w, h) => { c.fillStyle = '#ff5c4d'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '56px Lilita, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(C.n < 1000 ? C.no : (C.n - 1000) % 64 + 1, w / 2, h / 2 + 3); }) })); cloth.position.set(0.59, 2.58, 0); cloth.castShadow = true; flag.add(cloth);
  flag.position.copy(V(C.cup[0], C.cup[1], cupH)); g.add(flag);
  const wave = cloth.geometry.attributes.position, wx = Float32Array.from(wave.array);

  const cork = new Batch().add(cyl(0.36, 0.3, 0.4), '#d99a5b', 0, 0.1, 0).add(cyl(0.3, 0.36, 0.04), '#f2c08a', 0, 0.32, 0).mesh(); cork.position.copy(V(C.cup[0], C.cup[1], cupH)); cork.visible = false; g.add(cork);
  const boxes = C.boxes.map(([x, y]) => { const m = new Batch().add(box(0.46, 0.4, 0.46), ['#8f6be8', '#3fa9f5', '#e8404a', '#3fa9f5', '#6a5bd6', '#8f6be8', '#46b94a', '#2f6fc8', '#46b94a', '#ff5f8f'][n]).add(box(0.5, 0.12, 0.5), ['#a98bf2', '#6fc0ff', '#ff6b70', '#6fc0ff', '#8b7df0', '#a98bf2', '#7fdc7a', '#5f9af0', '#7fdc7a', '#ff93b4'][n], 0, 0.22, 0).add(box(0.1, 0.56, 0.51), '#ffe27a', 0, 0.02, 0).add(box(0.51, 0.56, 0.1), '#ffe27a', 0, 0.02, 0).add(ring(0.11, 0.035, 6, 14), '#ffe27a', 0.09, 0.36, 0, { rz: 0.4 }).add(ring(0.11, 0.035, 6, 14), '#ffe27a', -0.09, 0.36, 0, { rz: -0.4 }).mesh(); m.position.copy(V(x, y, C.floorAt(x, y) + 0.5)); m.base = m.position.y; g.add(m); return m; });

  // Magic mirrors. Both of a pair have the same shape and glow the same colour.
  const glass = C.mirrors.map((m, i) => {
    const c = GLOW[(i >> 1) % 4], N = [28, 4, 6, 3][(i >> 1) % 4], ry = Math.atan2(m.n[0], -m.n[1]), x = m.x - m.n[0] * 0.02, y = m.y - m.n[1] * 0.02, co = Math.cos(ry), si = Math.sin(ry); if (town >= 0) WARPS[town]((geo, c, u, h, v, o = {}) => B.add(geo, c, x + co * u - si * v, m.h + h, y + si * u + co * v, { ...o, ry: ry + (o.ry || 0) }), c); else B.add(ring(0.8, 0.1, 8, N), '#ffcf5a', x, m.h + 0.78, y, { ry, s: [1.06, 1, 1] }).add(ball(0.14, 10, 8), c, x, m.h + 1.66, y).add(box(1.5, 0.12, 0.34), '#ffcf5a', x, m.h + 0.02, y, { ry });
    const q = new T.Mesh(town >= 0 ? new T.PlaneGeometry(1.4, 1.66) : new T.CircleGeometry(0.78, N), new T.MeshBasicMaterial({ map: swirl(c, town >= 0), transparent: true, opacity: 0.72, side: T.DoubleSide, depthWrite: false })); q.position.copy(V(x, y, m.h + 0.78)); q.rotation.order = 'YXZ'; q.rotation.y = ry; q.material.map.center.set(0.5, 0.5); g.add(q); return q;
  });
  let gold = null; if (C.duck) { gold = new Batch(); duck(gold); gold = gold.mesh(); gold.position.copy(V(...C.duck)); g.add(gold); }

  // Lamps along the kerbs after dark, and always in the haunted house.
  const lamps = [], M = moodOf(n, C.dark); if (M.lamp) {
    const L = new Batch(), spots = lamps, clear = roads(C); for (const k of edge) { const dx = k.b[0] - k.a[0], dy = k.b[1] - k.a[1], l = Math.hypot(dx, dy), m = Math.floor((l + 1.6) / 4.4); for (let i = 0; i < m; i++) { const u = (i + 0.5) / m, x = k.a[0] + dx * u + dy / l * 0.36, y = k.a[1] + dy * u - dx / l * 0.36, h = k.ha + (k.hb - k.ha) * u; if (spots.some(p => Math.hypot(p[0] - x, p[1] - y) < 2) || clear.some(p => Math.hypot(p[0] - x, p[1] - y) < p[2])) continue; spots.push([x, y, h + 1.02]); B.add(cyl(0.035, 0.05, 1.3, 6), '#2a2140', x, h + 0.35, y); L.add(ball(0.12, 10, 8), ['#ffe7a0', '#ffd0e6', '#ffe7a0', '#c6ffb0', '#bff4ff', '#ffc98a', '#ffd0e6', '#ffe7a0', '#ffe7a0', '#ffd0e6'][n], x, h + 1.02, y); } }
    const bulbs = L.mesh(new T.MeshBasicMaterial({ vertexColors: true })); bulbs.castShadow = bulbs.receiveShadow = false; g.add(bulbs);
    halo ||= canvas(64, 64, c => { const r = c.createRadialGradient(32, 32, 1, 32, 32, 32); r.addColorStop(0, 'rgba(255,225,150,.75)'); r.addColorStop(0.3, 'rgba(255,205,120,.24)'); r.addColorStop(1, 'rgba(255,190,100,0)'); c.fillStyle = r; c.fillRect(0, 0, 64, 64); });
    const P = new T.BufferGeometry(); P.setAttribute('position', new T.BufferAttribute(new Float32Array(spots.flatMap(([x, y, h]) => [x, h, -y])), 3)); g.add(new T.Points(P, new T.PointsMaterial({ size: 3.4, alphaMap: null, map: halo, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })));
  }

  // Neon along the edges after dark: a thin bright line on every kerb, and its glow, painted round it.
  if (M.neon) {
    const N = new Batch(), p = [], u = [], c = new T.Color(M.neonC).lerp(new T.Color('#ffffff'), 0.3); for (const { a, b, ha, hb } of edge) {
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < 1e-6) continue; const nx = dy / l, ny = -dx / l, at = (q, h, o, up) => V(q[0] + nx * o, q[1] + ny * o, h + up), quad = (o, w, up, f) => f(at(a, ha, o - w, up), at(b, hb, o - w, up), at(b, hb, o + w, up), at(a, ha, o + w, up));
      quad(0.12, 0.026, KERB + 0.012, (a, b, c2, d) => N.quad(d, c2, b, a, '#' + c.getHexString())); quad(0.12, 0.3, KERB + 0.02, (a, b, c2, d) => { for (const [q, v] of [[d, 1], [c2, 1], [b, 0], [d, 1], [b, 0], [a, 0]]) { p.push(q.x, q.y, q.z); u.push(0.5, v); } });
    }
    const line = N.mesh(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })); line.castShadow = line.receiveShadow = false; g.add(line);
    aura ||= canvas(4, 64, c => { const r = c.createLinearGradient(0, 0, 0, 64); for (const [k, v] of [[0, 0], [0.25, 0.1], [0.42, 0.42], [0.5, 0.8], [0.58, 0.42], [0.75, 0.1], [1, 0]]) r.addColorStop(k, `rgba(255,255,255,${v})`); c.fillStyle = r; c.fillRect(0, 0, 4, 64); });
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); q.setAttribute('uv', new T.BufferAttribute(new Float32Array(u), 2));
    const mist = new T.Mesh(q, new T.MeshBasicMaterial({ map: aura, color: M.neonC, transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false })); mist.renderOrder = 4; g.add(mist);
  }
  bake(C, { lamps, edges: M.neon ? edge.map(k => [k.a, k.b]) : [], kerbs: edge.map(k => [k.a, k.b]), dents: [...C.bumpers, ...C.rotors.map(r => [r.x, r.y, r.look === 'carousel' ? 0.42 : 0.3]), ...C.mills.map(q => [q.x, q.y, 0.9]), ...C.blocks.map(b => [(b.p[0][0] + b.p[2][0]) / 2, (b.p[0][1] + b.p[2][1]) / 2, Math.hypot(b.p[0][0] - b.p[2][0], b.p[0][1] - b.p[2][1]) * 0.5])] });

  // Places for the locals on the platforms, not too near each other, and then the land itself.
  let seed = C.n % 1e6 * 977 + 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, lie = terrain(C), spots = [], clear = roads(C);
  for (let i = 0; i < 900 && spots.length < 12; i++) { const f = C.floors[Math.floor(rnd() * C.floors.length)].p, p = f[Math.floor(rnd() * f.length)], x = p[0] + (rnd() - 0.5) * 6, y = p[1] + (rnd() - 0.5) * 6; if (spots.some(q => Math.hypot(q[0] - x, q[1] - y) < 5) || clear.some(q => Math.hypot(q[0] - x, q[1] - y) < 1.8)) continue; const far = lie.probe(x, y).d, h = lie.dry(x, y); if (h !== null && far > 1.2 && far < 2.3) spots.push([x, y, h]); }
  const tall = giantSpot(C, lie), stands = setSpot(C, lie, tall), land = island(C, th, root, c => C.dark ? dim(c, 0.6) : c, (b, x, y, s, k, h) => sprout(n, b, x, y, s, k, h), lie, spots, rnd, [tall && [tall[0], tall[1], 3.4, 3, 4.2], stands && [stands[0], stands[1], 3.4, 3.1, BASE]].filter(Boolean), clear); g.add(land.group, B.mesh());
  const piece = stands && setPiece(C, stands); if (piece) g.add(piece.group);
  const giant = tall && landmark(C, tall); if (giant) g.add(giant.group);
  const crack = tiles(C), light = gaze(C, giant && giant.eyes); for (const q of [crack, light]) if (q) g.add(q.group);

  return { group: g, spots, giant, stands, crack, light, rides: land.rides, dry: lie.dry, gold, mid: land.mid, sky: land.sky, bumpers, boxes, flag, cork, jets, frames, theme: th, root, cupH,
    tick(t, time) {
      for (const f of moving) f(t);
      for (const q of jets) { const w = time - q.hit, k = w < 0.6 ? Math.exp(-w * 6) * Math.cos(w * 30) * 0.8 : 0; if (!q.j.every) q.m.scale.y = 1 - k; else { const on = jetOn(q.j, t), soon = jetOn(q.j, t + HZ * 0.5); q.lift = (q.lift || 0) + ((on ? 1 : soon ? 0.12 : 0) - (q.lift || 0)) * 0.22; q.col.visible = q.lift > 0.02; q.col.scale.set(0.7 + 0.3 * q.lift + Math.sin(time * 31) * 0.03, Math.max(0.01, q.lift * (1 + Math.sin(time * 23) * 0.06)), 0.7 + 0.3 * q.lift); q.col.rotation.y = time * 5; } }
      glow.material.opacity = 0.72 + 0.28 * Math.sin(time * 2.6); land.tick(time); piece?.tick(time); if (hills) hills.map.offset.y = -time * 0.55 % 1; for (const p of pads) p.offset.y = -time * 1.6 % 1; for (const [p, v] of F.belts) p.offset.y = -time * v % 1;
      for (let i = 0; i < wave.count; i++) wave.array[i * 3 + 2] = Math.sin(wx[i * 3] * 5 - time * 6) * 0.09 * (wx[i * 3] + 0.575); wave.needsUpdate = true;
      for (const q of glass) q.material.map.rotation = time * 1.4; if (gold) { gold.rotation.y = time * 0.9; gold.position.y = C.duck[2] + Math.abs(Math.sin(time * 2.6)) * 0.12; }
      boxes.forEach((m, i) => { m.rotation.y = time * 1.3 + i; m.position.y = m.base + Math.sin(time * 2.4 + i) * 0.08; });
    } };
}
// A blob on the floor: ice, glue, or a felt island. It is cut to the floors it lies on, so it follows slopes and stops at edges.
export function puddle(kind, x, y, C, r, th = THEMES[0]) {
  const p = [], u = [], nr = [], blob = Array.from({ length: 36 }, (_, i) => { const a = i / 36 * 6.28318, k = r * (kind === 'felt' ? 1 : 0.97 + 0.06 * Math.sin(a * 5 + x) + 0.03 * Math.sin(a * 3)); return [x + Math.cos(a) * k, y + Math.sin(a) * k]; });
  for (const f of C.floors) {
    let q = blob;
    f.p.forEach((a, i) => { const b = f.p[(i + 1) % f.p.length], side = c => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); q = q.flatMap((c, k) => { const d = q[(k + 1) % q.length], s = side(c), t = side(d), cut = s * t < 0 ? [[c[0] + (d[0] - c[0]) * s / (s - t), c[1] + (d[1] - c[1]) * s / (s - t)]] : []; return s >= 0 ? [c, ...cut] : cut; }); });
    for (let i = 1; i < q.length - 1; i++) for (const c of [q[0], q[i], q[i + 1]]) { p.push(c[0] - x, heightOn(f, ...c) + 0.014, y - c[1]); u.push(c[0] / 2, c[1] / 2); nr.push(-f.gx, 1, f.gy); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(u), 2)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nr), 3));
  const hole = kind === 'felt' && Math.hypot(x - C.cup[0], y - C.cup[1]) < 0.1, map = kind === 'felt' ? felt(th.felt) : glassy(kind === 'ice' ? '#a5e4fb' : '#f2a91f'), m = new T.Mesh(g, lane(kind === 'felt' ? 'felt' : 'ice', map, hole ? new T.Vector3(x, -y, 0.34) : null, true)); m.receiveShadow = true; m.position.set(x, 0, -y);
  return m;
}
export { V, box, ball, cyl, cone, ring };
