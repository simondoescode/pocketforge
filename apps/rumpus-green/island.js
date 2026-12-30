// The ground a course stands on: wide floating platforms, level with the kerbs and broken wherever a ball has to jump. This
// makes them, what holds them up, a few large neighbours, and what is behind: more islands, drifting fog and the sky.
// Everything on the BACK layer is drawn small and blurred first (see stage.js), so the course is what stands out.
// The camera always looks down, so the sky is one big sheet far below.
import * as T from './vendor/three.js';
import { inside, heightOn } from './course.js';
import { V, Batch, ball, box, cyl } from './props.js';
import { ground, cliff as crag, paint } from './light.js';

// top: two shades of ground, and pat how they are laid. rock: colours from the top down. foot: what holds the platforms up.
// sky: deep, light and fog colours, blue everywhere so the course stands out.
const LANDS = [
  { top: ['#f6d99a', '#edcb84'], pat: 'ripple', foot: 'post', rock: ['#d9a86c', '#a8713c', '#8a5a2c'], sky: ['#3f9bdc', '#8fd0f4', '#f4fbff'] },
  { top: ['#ffd3e0', '#ffc6d7'], pat: 'spot', foot: 'cake', rock: ['#ff9fc0', '#e9b265', '#fff0dc', '#c98a4a'], sky: ['#7fb2ee', '#bcd9fa', '#ffffff'] },
  { top: ['#ffffff', '#eaf4ff'], pat: 'ripple', foot: 'rock', rock: ['#a9dcf6', '#78b2e4', '#5585c9'], sky: ['#4767c0', '#88a6ea', '#e2ecff'] },
  { top: ['#9db08a', '#8a9f7c'], pat: 'slab', foot: 'crook', rock: ['#7d7596', '#4a3a4e', '#3a2d40'], sky: ['#29306f', '#4a58a6', '#8b98de'] },
  { top: ['#686d90', '#5f6486'], pat: 'spot', foot: 'leg', rock: ['#9a9eb8', '#cfd4ea', '#ffb03a'], sky: ['#12133a', '#1f2050', '#4a479a'] },
  { top: ['#4f8a38', '#457c31'], pat: 'spot', foot: 'rock', rock: ['#7a5a45', '#60402f', '#452c25'], sky: ['#5a90c6', '#a9cdec', '#f3f8ff'] },
  { top: ['#b9794a', '#a96b3f'], pat: 'board', foot: 'brick', rock: ['#8a5530', '#e8404a', '#2f8fe8', '#46b94a', '#ff8a2f'], sky: ['#6c9cec', '#b6dafa', '#ffffff'] },
  { top: ['#c9ccd6', '#b9bdca'], pat: 'slab', foot: 'rock', rock: ['#b5654c', '#8f4a3a', '#5a6178'], sky: ['#5f8fbf', '#a9c9e2', '#f3f7fb'] },
  { top: ['#8fcf5a', '#7fc24e'], pat: 'spot', foot: 'rock', rock: ['#a9aeb8', '#868d9c', '#5f6880'], sky: ['#3f8fe0', '#93cbf5', '#ffffff'] },
  { top: ['#fdf1f3', '#f0cddd'], pat: 'check', foot: 'leg', rock: ['#ff9fc0', '#f3d9b8', '#ffc21a'], sky: ['#5f74dc', '#a9bcf6', '#ffeef8'] }
];
// The same skies after dark.
const DUSK = [['#0e2050', '#1f4484', '#8aa6d8'], ['#161c50', '#34407e', '#98a4dc'], ['#121a48', '#26377e', '#8aa0d8'], ['#12133e', '#262e6c', '#6672ba'], ['#0c0d2c', '#171840', '#4a479a'], ['#101d48', '#28427a', '#8ea4d6'], ['#0e2050', '#1f4484', '#8aa6d8'], ['#121c40', '#263a6c', '#8a9cc8'], ['#0c1c4c', '#1c3f80', '#86a4dc'], ['#1a1444', '#3a2c78', '#a294dc']];
export const BACK = 1; const back = o => { o.layers.set(BACK); o.castShadow = o.receiveShadow = false; return o; };
const MARGIN = 5.5, BELOW = 30, STEP = 0.55;
// The lie of the land. probe(x, y) gives how far a spot is from the course, 0 on it, and how high the ground is there: as high
// as the lane beside it, and a gentle hill between two lanes. wide(x, y) is above 0 where there is no ground at all.
export function terrain(C) {
  const L = [], cuts = [];
  const solid = C.floors.filter(f => f.tile === undefined && !f.lift), roads = C.sliders.filter(s => s.road);
  for (const f of solid) f.p.forEach((p, i) => { const q = f.p[(i + 1) % f.p.length], dx = q[0] - p[0], dy = q[1] - p[1], a = heightOn(f, ...p); L.push([p[0], p[1], dx, dy, dx * dx + dy * dy || 1e-9, a, heightOn(f, ...q) - a, f.over ? 1 : 0]); });
  // Between the two ends of a jump there is nothing, all the way across.
  for (let i = 0; i + 1 < C.gaps.length; i += 2) { const [a, b] = [C.gaps[i], C.gaps[i + 1]], x = (a[0] + a[2]) / 2, y = (a[1] + a[3]) / 2, dx = (b[0] + b[2]) / 2 - x, dy = (b[1] + b[3]) / 2 - y, l = Math.hypot(dx, dy); if (l > 1) cuts.push([x, y, dx / l, dy / l, l]); }
  for (const { a, b } of C.cracks) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); cuts.push([...a, (b[0] - a[0]) / l, (b[1] - a[1]) / l, l]); }
  for (const q of C.lifts) cuts.push([q.x - q.fx * q.L / 2, q.y - q.fy * q.L / 2, q.fx, q.fy, q.L]);
  const probe = (x, y) => {
    let m = 1e9, sum = 0, all = 0, cap = 1e9;
    for (const [a, b, dx, dy, q, h, dh, over] of L) { const u = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / q)), ex = x - a - dx * u, ey = y - b - dy * u, d = ex * ex + ey * ey, at = h + dh * u; if (d < m) m = d; if (d < 0.9) cap = Math.min(cap, at - (over ? 0.6 : 0)); if (over) continue; const w = 1 / ((d + 0.06) * (d + 0.06)); sum += w * at; all += w; }
    const on = m < 30 && solid.some(f => inside(f.p, x, y)); return { d: on ? 0 : Math.sqrt(m), h: Math.min(cap, sum / all) - (on || m < 0.03 ? 0.45 : 0.05) };
  };
  const wide = (x, y, d) => {
    let v = d - 2.45 - 0.75 * (Math.sin(x * 0.34 + C.n) * Math.cos(y * 0.29 - C.n) + 0.45 * Math.sin(x * 0.7 + y * 0.6));
    if (d > 0.3) for (const [a, b, dx, dy, l] of cuts) { const u = (x - a) * dx + (y - b) * dy, s = Math.abs((x - a) * dy - (y - b) * dx); if (s < 7.5) v = Math.max(v, Math.min(d - 0.3, Math.min(u, l - u) - 0.3 - 0.12 * Math.sin(s * 2.3 + a), 7.5 - s)); }
    for (const s of roads) { const i = Math.abs((x - s.x) * s.rx + (y - s.y) * s.ry) - s.lane - 3.2, j = Math.abs((x - s.x) * s.fx + (y - s.y) * s.fy) - 1.3; v = Math.min(v, Math.max(i, j)); }          // room for a road
    return v;
  };
  return { probe, wide, dry: (x, y) => { const q = probe(x, y); return wide(x, y, q.d) <= 0 ? q.h : null; } };
}
// Every triangle of the ground, and the lines round its edge. Holes too small to matter are filled.
function outline(C, land) {
  const step = STEP, [bx, by, bX, bY] = C.box, x0 = bx - MARGIN, y0 = by - MARGIN, nx = Math.ceil((bX - bx + 2 * MARGIN) / step) + 1, ny = Math.ceil((bY - by + 2 * MARGIN) / step) + 1, v = new Float32Array(nx * ny), hs = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * step, y = y0 + j * step, k = j * nx + i, q = land.probe(x, y); hs[k] = q.h; v[k] = i && j && i < nx - 1 && j < ny - 1 ? land.wide(x, y, q.d) : 9; }
  const seen = new Uint8Array(nx * ny); for (let s = 0; s < v.length; s++) if (v[s] > 0 && !seen[s]) { const pool = [s]; seen[s] = 1; for (let n = 0; n < pool.length; n++) { const k = pool[n], i = k % nx; for (const q of [i ? k - 1 : -1, i < nx - 1 ? k + 1 : -1, k - nx, k + nx]) if (q >= 0 && q < v.length && !seen[q] && v[q] > 0) { seen[q] = 1; pool.push(q); } } if (pool.length < 26) for (const k of pool) v[k] = -0.5; }
  const fill = [], next = new Map(), key = p => p[0].toFixed(4) + ' ' + p[1].toFixed(4);
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [x0 + a * step, y0 + b * step, v[b * nx + a], hs[b * nx + a]]), out = [];
    c.forEach((a, k) => { const b = c[(k + 1) % 4]; if (a[2] <= 0) out.push(a); if (a[2] <= 0 !== b[2] <= 0) { const u = a[2] / (a[2] - b[2]); out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] <= 0 ? 1 : 2, a[3] + (b[3] - a[3]) * u]); } });
    if (out.length < 3) continue; for (let k = 1; k < out.length - 1; k++) fill.push(out[0], out[k], out[k + 1]);
    out.forEach((a, k) => { const b = out[(k + 1) % out.length]; if (a[2] === 1 && b[2] === 2) next.set(key(a), [a, b]); });
  }
  const loops = []; while (next.size) { const L = []; let k = next.keys().next().value; while (next.has(k)) { const [a, b] = next.get(k); next.delete(k); L.push([a[0], a[1], a[3]]); k = key(b); } if (L.length > 5) loops.push(L); }
  // Even out the steps of the grid.
  return { fill, loops: loops.map(L => { const G = []; for (const p of L) if (!G.length || Math.hypot(p[0] - G.at(-1)[0], p[1] - G.at(-1)[1]) > step * 0.55) G.push(p); let P = G; for (let r = 0; r < 2; r++) P = P.map((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length]; return [0, 1, 2].map(k => (a[k] + 2 * p[k] + b[k]) / 4); }); return P; }) };
}
// Which way is out, at every point of a line.
const facing = P => P.map((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [p[0], p[1], p[2], dy / l, -dx / l]; });
// Soft clouds that join up at the edges. Drawn once and shared by every course.
let sheet = null;
function clouds() {
  if (sheet) return sheet; const w = 512, v = document.createElement('canvas'); v.width = v.height = w; const c = v.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, w, w);
  let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) { const x = rnd() * w, y = rnd() * w, big = 26 + rnd() * 34; for (let k = 0; k < 9; k++) { const px = x + (rnd() - 0.5) * big * 3.2, py = y + (rnd() - 0.5) * big * 1.1, r = big * (0.5 + rnd() * 0.6); for (const ox of [-w, 0, w]) for (const oy of [-w, 0, w]) { if (px + ox < -r || px + ox > w + r || py + oy < -r || py + oy > w + r) continue; const g = c.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, r); g.addColorStop(0, 'rgba(255,255,255,.42)'); g.addColorStop(0.55, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(px + ox - r, py + oy - r, 2 * r, 2 * r); } } }
  sheet = new T.CanvasTexture(v); sheet.wrapS = sheet.wrapT = T.RepeatWrapping; return sheet;
}
const PLANE = 'varying vec2 p; void main() { vec4 w = modelMatrix * vec4(position, 1.); p = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }';

// The pattern on the ground, 6 steps wide. It joins up at the edges.
function pattern(kind, [a, b]) {
  const w = 256, v = document.createElement('canvas'), c = v.getContext('2d'); v.width = v.height = w; c.fillStyle = a; c.fillRect(0, 0, w, w); c.fillStyle = c.strokeStyle = b; c.lineCap = 'round';
  if (kind === 'ripple') for (let k = 0; k < 6; k++) { c.lineWidth = 7; c.beginPath(); for (let x = -8; x <= w + 8; x += 8) c.lineTo(x, (k + 0.5) * w / 6 + Math.sin(x / w * 6.28318 * 2 + k * 2.1) * 8); c.setLineDash([70 + k * 9, 58 - k * 9]); c.stroke(); }
  if (kind === 'spot') { let s = 11; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 26; i++) { const x = rnd() * w, y = rnd() * w, r = 5 + rnd() * 11; for (const ox of [-w, 0, w]) for (const oy of [-w, 0, w]) { c.beginPath(); c.ellipse(x + ox, y + oy, r * 1.5, r, 0.4, 0, 7); c.fill(); } } }
  if (kind === 'board') for (let k = 0; k < 6; k++) { const y = k * w / 6; if (k % 2) c.fillRect(0, y, w, w / 6); c.fillStyle = 'rgba(60,25,10,.35)'; c.fillRect(0, y, w, 2.5); c.fillRect(k * 97 % w, y, 2.5, w / 6); c.fillStyle = b; }
  if (kind === 'check') { const q = w / 8; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { if ((i + j) % 2) c.fillRect(i * q, j * q, q, q); } c.strokeStyle = 'rgba(120,60,100,.16)'; c.lineWidth = 1.5; for (let i = 0; i < 8; i++) { c.strokeRect(i * q, -9, q, w + 18); c.strokeRect(-9, i * q, w + 18, q); } }
  if (kind === 'slab') for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const q = w / 4; if ((i * 3 + j * 5) % 7 < 3) c.fillRect(i * q, j * q, q, q); c.strokeStyle = 'rgba(40,40,60,.3)'; c.lineWidth = 2.5; c.strokeRect((i + (j & 1) / 2) * q, j * q, q, q); }
  const t = new T.CanvasTexture(v); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t;
}
// tint: makes a colour darker at night. sprout: puts a piece of scenery at x, y. keeps: islands for the giant and the like, [x, y, room, size, how far down].
export function island(C, th, root, tint, sprout, land, spots, rnd, keeps, clear = []) {
  const n = C.course, moon = n === 4, look = LANDS[n], g = new T.Group(), { fill, loops } = outline(C, land), [x0, y0, x1, y1] = C.box, tops = look.top.map(tint), rock = look.rock.map(tint), sky = C.dark ? DUSK[n] : look.sky, B = new Batch(), Z = new Batch(), rides = [], clocks = [], floats = [];
  const uni = o => Object.fromEntries(Object.entries(o).map(([k, value]) => [k, { value: typeof value === 'string' ? new T.Color(value) : value }]));
  const top = new Batch();                              // the ground of every platform nearby, drawn with a pattern

  // The ground.
  for (let i = 0; i < fill.length; i += 3) top.tri(...[0, 1, 2].map(k => V(fill[i + k][0], fill[i + k][1], fill[i + k][3])), '#ffffff');
  // The edge of a platform and what holds it up. P: [x, y, height] all the way round. low: how high the foot of it is.
  const side = (Q, P, low) => {
    const N = P.length, F = facing(P), foot = look.foot, wob = (i, k) => Math.sin(i * 2.4 + k * 5.1) * 0.5 + Math.sin(i / N * 6.28318 * Math.max(2, Math.round(N / 7)) + k) * 0.5;
    let line, cols;
    if (foot === 'rock') { line = (at, i, D) => [at(-0.35, 0), at(0.14, -0.05), at(0.2, -0.34 - 0.2 * wob(i, 0)), at(0.02, -0.34 - 0.2 * wob(i, 0)), at(0.02 + 0.14 * wob(i, 1), -1.5 + 0.14 * wob(i, 2)), at(-0.14 + 0.18 * wob(i, 3), -1.65 + 0.14 * wob(i, 2)), at(-0.3 + 0.24 * wob(i, 4), -3.1 + 0.3 * wob(i, 5)), at(-0.5 + 0.24 * wob(i, 6), -3.3 + 0.3 * wob(i, 5)), at(-1.3, -D)]; cols = [tops[0], tops[0], tops[1], rock[0], rock[0], rock[1], rock[1], rock[2]]; }
    else if (foot === 'cake') { line = (at, i, D) => [at(-0.35, 0), at(0.1, -0.04), at(0.18, -0.4 - 0.26 * Math.abs(wob(i, 0))), at(0.04, -0.42 - 0.26 * Math.abs(wob(i, 0))), at(0.02, -1.15), at(0.08, -1.17), at(0.08, -1.4), at(0.02, -1.42), at(0, -2.3), at(0.75, -2.32), at(0.75, -2.46), at(-0.4, -2.6), at(-1.2, -D)]; cols = [tops[0], rock[0], rock[0], rock[1], rock[2], rock[2], rock[2], rock[1], tint('#ffffff'), tint('#dfe9f6'), tint('#cfdcee'), tint('#b9cbe4')]; }
    else { const t = foot === 'brick' ? 0.42 : 0.5; line = at => [at(-0.35, 0), at(0.12, 0), at(0.12, -t), at(-0.5, -t - 0.02)]; cols = [tops[0], rock[0], rock[0]]; }
    const lines = F.map(([x, y, h, a, b], i) => line((o, d) => V(x + a * o, y + b * o, h + d), i, h - low)); for (let i = 0; i < N; i++) { const a = lines[i], b = lines[(i + 1) % N]; for (let k = 0; k < cols.length; k++) Q.quad(a[k + 1], b[k + 1], b[k], a[k], cols[k]); }
    if (foot === 'rock' || foot === 'cake') return;
    // Legs, a few steps apart, with beams between them.
    const legs = []; for (const [x, y, h, a, b] of F) { const p = [x - a * 0.4, y - b * 0.4, h - 0.45]; if (legs.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > (foot === 'brick' ? 2.6 : 2.2))) legs.push(p); }
    const beam = (p, q, r, c) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), dh = q[2] - p[2], L = Math.hypot(l, dh); Q.add(box(L, r, r), c, (p[0] + q[0]) / 2, (p[2] + q[2]) / 2, (p[1] + q[1]) / 2, { ry: Math.atan2(q[1] - p[1], q[0] - p[0]), rz: Math.atan2(dh, l) }); };
    legs.forEach((p, i) => {
      const [x, y, h] = p, L = h - low; if (foot === 'brick') { for (let k = 0; k < Math.min(7, L); k++) Q.add(box(1.05, 0.96, 1.05), rock[1 + (i * 3 + k) % 4], x, h - 0.5 - k, y, { ry: Math.sin(i * 7 + k * 5) * 0.22 }); return; }
      if (foot === 'leg') Q.add(cyl(0.11, 0.11, L, 7), rock[1], x, h - L / 2, y).add(cyl(0.17, 0.17, 0.3, 7), rock[2], x, h - 1.2, y).add(cyl(0.17, 0.17, 0.3, 7), rock[2], x, h - 3.4, y); else Q.add(box(0.26, L, 0.26), rock[1], x, h - L / 2, y, foot === 'crook' ? { rz: Math.sin(i * 5) * 0.07, rx: Math.cos(i * 3) * 0.07, ry: i } : {});
      const q = legs[(i + 1) % legs.length]; if (q === p || Math.hypot(q[0] - x, q[1] - y) > 4) return;
      beam([x, y, h - 0.9], [q[0], q[1], q[2] - (foot === 'crook' ? 1.5 : 0.9)], foot === 'leg' ? 0.08 : 0.17, rock[foot === 'leg' ? 1 : 2]); beam([x, y, h - 0.9], [q[0], q[1], q[2] - 3.2], foot === 'leg' ? 0.07 : 0.14, rock[foot === 'leg' ? 1 : 2]); if (foot === 'post') beam([x, y, h - 3.2], [q[0], q[1], q[2] - 0.9], 0.14, rock[2]);
    });
  };
  for (const P of loops) side(B, P, root - 8);
  // A platform that stands by itself, r wide.
  const plat = (Q, x, y, h, r, far) => { const N = Math.max(12, Math.round(r * 7)), P = Array.from({ length: N }, (_, i) => { const a = i / N * 6.28318, k = r * (1 + 0.09 * Math.sin(a * 3 + x) + 0.05 * Math.sin(a * 5 + y)); return [x + Math.cos(a) * k, y + Math.sin(a) * k, h]; }); P.forEach((p, i) => { const q = P[(i + 1) % N]; (far ? Q : top).tri(V(x, y, h), V(...p), V(...q), far ? tops[0] : '#ffffff'); }); side(Q, P, h - 7); };
  // Scenery on the platforms, a little way from the lane.
  const some = spots.map(q => [q[0], q[1], 0.9]); some.push(...keeps, ...clear); const room = (x, y, r) => some.every(q => Math.hypot(q[0] - x, q[1] - y) > r + q[2] + 0.3), spread = m => [x0 - m + rnd() * (x1 - x0 + 2 * m), y0 - m + rnd() * (y1 - y0 + 2 * m)];
  const flat = (x, y, r) => { let lo = 1e9, hi = -1e9; for (let i = 0; i < 5; i++) { const h = land.dry(x + (i ? Math.cos(i * 1.571) * r : 0), y + (i ? Math.sin(i * 1.571) * r : 0)); if (h === null) return null; lo = Math.min(lo, h); hi = Math.max(hi, h); } return hi - lo < 0.5 ? lo : null; };
  for (let i = 0, k = 0; i < 900 && k < 16; i++) { const [x, y] = spread(3), r = 0.75; if (!room(x, y, r)) continue; const d = land.probe(x, y).d; if (d < 1.45) continue; const h = flat(x, y, r * 0.9); if (h === null) continue; some.push([x, y, r + 1.1]); sprout(Z, x, y, 0.62, k++ % 4, h); }
  // The islands of the giant and of the set, low down.
  for (const [x, y, , r, down] of keeps) plat(B, x, y, (land.probe(x, y).h || C.low) - down, r);
  // A few large neighbours: some above, some level and some well below. None may come between the camera and the ball.
  for (let i = 0, k = 0; i < 700 && k < 6; i++) { const [x, y] = spread(9), r = 2.2 + rnd() * 1.3, d = land.probe(x, y).d, up = [1.6, -0.4, -3.4][k % 3]; if (d < r + (up > 0 ? 5 : 3.2) || d > r + 6.5 || !room(x, y, r)) continue; some.push([x, y, r]); const h = C.low + up; plat(B, x, y, h, r); if (up < 0 && up > -1 && rides.length < 2) rides.push([x, y, h, r]); else for (let j = 0; j < 3; j++) sprout(Z, x + Math.cos(j * 2.1 + x) * r * 0.52, y + Math.sin(j * 2.1 + x) * r * 0.52, 0.72, up > 0 ? (k + j) % 4 : (k + j) % 5, h); k++; }
  const cover = top.mesh(), at = cover.geometry.attributes.position.array, uv = new Float32Array(at.length / 3 * 2); for (let i = 0; i < uv.length / 2; i++) { uv[i * 2] = at[i * 3] / 6; uv[i * 2 + 1] = -at[i * 3 + 2] / 6; } cover.geometry.setAttribute('uv', new T.BufferAttribute(uv, 2)); cover.castShadow = false; cover.material = ground(pattern(look.pat, tops), C.low, C.cup); g.add(cover);
  const things = Z.mesh(); g.add(things);
  const cliff = B.mesh(); cliff.castShadow = false;                 // only what stands on the ground throws a shadow, cliffs and legs would cost a lot
  cliff.material = crag(C.low); g.add(cliff);

  // More islands further out and lower down. They bob gently in three groups.
  const bobs = [0, 1, 2].map(() => new Batch());
  for (let i = 0, k = 0; i < 900 && k < 16; i++) {
    const [x, y] = spread(20), r = 1.6 + rnd() * rnd() * 2.8, d = land.probe(x, y).d; if (d < r + 3.5 || d > 22 || !room(x, y, r + 0.8)) continue;
    const h = root - 2.5 - rnd() * 7, b = bobs[k % 3]; some.push([x, y, r]); plat(b, x, y, h, r, true); for (let j = 0; j < (r < 2.3 ? 1 : 3); j++) sprout(b, x + Math.cos(j * 2.1 + x) * r * 0.5, y + Math.sin(j * 2.1 + x) * r * 0.5, 0.75, (k + j) % 5, h); k++;
  }
  bobs.forEach((b, i) => { if (!b.p.length) return; const m = b.mesh(); m.material = paint({ side: T.DoubleSide }); g.add(back(m)); floats.push([m, i]); });
  // Two sheets of fog between them.
  for (const [k, h] of [[0, 3.2], [1, 6.5]]) {
    const m = new T.Mesh(new T.PlaneGeometry(500, 500), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...uni({ t: 0, a: sky[1], f: sky[2], much: moon ? 0.35 : 1 }), map: { value: clouds() } }, vertexShader: PLANE, fragmentShader: `varying vec2 p; uniform float t, much; uniform vec3 a, f; uniform sampler2D map;
      void main() { float k = texture2D(map, p * ${k ? '.016' : '.023'} + vec2(t * ${k ? '.002' : '-.003'}, ${k ? '.2' : '.6'})).r; gl_FragColor = vec4(mix(a, f, smoothstep(.1, .9, k) * .8), much * (.16 + .5 * smoothstep(.05, .7, k)));
        #include <colorspace_fragment>
      }` })); m.rotation.x = -1.5708; m.position.copy(V((x0 + x1) / 2, (y0 + y1) / 2, root - h)); m.renderOrder = 3 - k; clocks.push(m.material.uniforms.t); g.add(back(m));
  }

  // On the moon you can see the Earth down there, and stars. Stars come out over the other places after dark too.
  if (moon) { const E = new Batch().add(ball(9, 40, 26), '#2f8fe8'), u = [[0.3, 0.9, 0.5], [-0.5, 0.75, 0.1], [0.1, 0.8, -0.6], [0.75, 0.6, -0.1], [-0.2, 0.95, -0.1], [-0.6, 0.5, 0.6]]; u.forEach(([a, h, b], i) => { const l = Math.hypot(a, h, b); E.add(ball(2.6 + i % 3 * 0.5, 9, 7), i % 2 ? '#5cc46a' : '#4fb45e', a / l * 7.1, h / l * 7.1, b / l * 7.1); E.add(ball(2, 10, 6), '#ffffff', -b / l * 7.9, h / l * 7.9, a / l * 7.9, { s: [1.5, 0.5, 0.7], ry: i }); }); const m = E.mesh(); m.material = paint({ fog: false }); m.position.copy(V(x1 + 9, (y0 + y1) / 2 + 4, root - 20)); g.add(back(m)); floats.push([m, 9]); }
  if (moon || C.dark) for (const [many, size, c] of [[360, 0.5, '#cfd4ff'], [80, 0.95, '#ffffff']]) { const at = []; for (let i = 0; i < many; i++) at.push(x0 - 50 + rnd() * (x1 - x0 + 100), root - BELOW + 1, -(y0 - 45 + rnd() * (y1 - y0 + 130))); const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array(at), 3)); g.add(back(new T.Points(q, new T.PointsMaterial({ size: size * 1.1, color: c, transparent: true, opacity: 0.8, depthWrite: false, fog: false })))); }

  const deep = new T.Mesh(new T.PlaneGeometry(700, 700), new T.ShaderMaterial({ uniforms: { ...uni({ t: 0, a: sky[0], b: sky[1], f: sky[2], much: moon ? 0 : C.dark ? 0.55 : 0.85, mid: new T.Vector3() }), map: { value: clouds() } }, vertexShader: PLANE, fragmentShader: `varying vec2 p; uniform float t, much; uniform vec3 a, b, f, mid; uniform sampler2D map;
      void main() { vec3 c = mix(a, b, smoothstep(10., 95., distance(p, mid.xy)));
        ${moon ? 'float v = sin(p.x * .05 + sin(p.y * .04) * 2.) * sin(p.y * .045 + cos(p.x * .035) * 2.); c = mix(c, vec3(.17, .09, .33), smoothstep(-.2, .9, v)); c = mix(c, vec3(.05, .13, .30), smoothstep(.2, .95, -v));' : 'float k = texture2D(map, p * .011 + vec2(t * .0016, 0.)).r, l = texture2D(map, p * .019 + vec2(t * .0034, .37)).r; float near = much * (1. - smoothstep(45., 150., distance(p, mid.xy))); c = mix(c, f, smoothstep(.12, .85, k) * near * .75); c = mix(c, f, smoothstep(.3, .95, l) * near);'}
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` })); deep.rotation.x = -1.5708; deep.position.copy(V((x0 + x1) / 2, (y0 + y1) / 2, root - BELOW)); clocks.push(deep.material.uniforms.t); g.add(back(deep));

  return { group: g, rides, sky: sky[1], mid: deep.material.uniforms.mid.value, tick(time) { for (const c of clocks) c.value = time; for (const [m, i] of floats) { if (i === 9) { m.rotation.y = time * 0.03; continue; } m.position.y = Math.sin(time * (0.5 + i * 0.07) + i * 2) * 0.28; } } };
}
