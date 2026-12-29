// Builds a car from its real measurements, for lookalikes.js. Everything there is in metres: d is how far back from the nose, h the height above
// the road, z how far out from the middle. A smooth skin is stretched over a few lines, the nose and tail are bent round, and then windows, lamps
// and grilles are drawn flat, as you would see them from the front, the side, the back or above, and laid on that skin.
import * as T from './vendor/three.js';
import { part as P, merge, box, ball, tube, slab, coarse } from './shapes.js';
export const K = 0.82, GROUND = -0.74; const INK = '#040506', H = Math.PI / 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// A smooth line through [d, value] points that never overshoots them.
function curve(p) {
  const n = p.length, m = [], s = []; for (let i = 0; i < n - 1; i++) s.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? s[0] : i === n - 1 ? s[n - 2] : s[i - 1] * s[i] <= 0 ? 0 : 2 * s[i - 1] * s[i] / (s[i - 1] + s[i]));
  return x => { if (x <= p[0][0]) return p[0][1]; if (x >= p[n - 1][0]) return p[n - 1][1]; let i = 0; while (x > p[i + 1][0]) i++; const w = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / w, u = t * t, c = u * t; return (2 * c - 3 * u + 1) * p[i][1] + (c - 2 * u + t) * w * m[i] + (3 * u - 2 * c) * p[i + 1][1] + (c - u) * w * m[i + 1]; };
}
// A smooth walk round one slice, v from 0 to 1.
function around(q, v) {
  const f = clamp(v, 0, 0.99999) * (q.length - 1), i = Math.floor(f), t = f - i, a = q[Math.max(0, i - 1)], b = q[i], c = q[i + 1], e = i + 2 < q.length ? q[i + 2] : [-q[i][0], q[i][1]], u = t * t, w = u * t, k = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * u + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * w); return [k(0), k(1)];
}
// Cut any triangle side longer than `most(x)` in half until none is left. A side is judged on its own, so neighbours always agree and no gaps open.
function finer(tris, most) {
  let list = tris; for (let turn = 0; turn < 6; turn++) { const next = []; let cut = false;
    for (const t of list) { const long = [0, 1, 2].map(i => { const a = t[i], b = t[(i + 1) % 3]; return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > most((a[0] + b[0]) / 2, a, b); }), n = long.filter(Boolean).length; if (!n) { next.push(t); continue; } cut = true; const mid = i => t[i].map((q, j) => (q + t[(i + 1) % 3][j]) / 2);
      if (n === 3) { const [a, b, c] = [mid(0), mid(1), mid(2)]; next.push([t[0], a, c], [a, t[1], b], [c, b, t[2]], [a, b, c]); } else { const r = n === 1 ? long.indexOf(true) : (long.indexOf(false) + 1) % 3, A = t[r], B = t[(r + 1) % 3], C = t[(r + 2) % 3], ab = mid(r); if (n === 1) next.push([A, ab, C], [ab, B, C]); else { const bc = mid((r + 1) % 3); next.push([A, ab, C], [ab, bc, C], [ab, B, bc]); } } }
    list = next; if (!cut) break; } return list;
}
function flat(pts) {                                                        // fill an outline with triangles
  const s = new T.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); let g = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, steps: 1 }); if (g.index) g = g.toNonIndexed(); const p = g.attributes.position, out = [];
  for (let i = 0; i < p.count; i += 3) if (p.getZ(i) > 0.5 && p.getZ(i + 1) > 0.5 && p.getZ(i + 2) > 0.5) out.push([0, 1, 2].map(j => [p.getX(i + j), p.getY(i + j), 0])); g.dispose(); return out;
}
const soften = (pts, r, open) => { for (let n = 0; n < 3; n++) { const o = []; pts.forEach((p, i) => { const last = i === pts.length - 1; if (open && last) return; const b = pts[(i + 1) % pts.length], k = n ? 0.25 : r; if (open && !i) o.push(p); else o.push([p[0] + (b[0] - p[0]) * k, p[1] + (b[1] - p[1]) * k]); if (open && i === pts.length - 2) o.push(b); else o.push([b[0] + (p[0] - b[0]) * k, b[1] + (p[1] - b[1]) * k]); }); pts = o; } return pts; };

// Cut up a finished shape, keeping its colours; `move` may shift each point.
function cutUp(g, most, move = v => v) {
  if (g.index) g = g.toNonIndexed(); const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, tris = [], out = [[], [], []], o = new T.BufferGeometry();
  for (let i = 0; i < p.count; i += 3) tris.push([0, 1, 2].map(j => { const q = i + j; return [p.getX(q), p.getY(q), p.getZ(q), n.getX(q), n.getY(q), n.getZ(q), c.getX(q), c.getY(q), c.getZ(q)]; }));
  for (const t of finer(tris, most)) for (const q of t) { const v = move(q); out[0].push(v[0], v[1], v[2]); out[1].push(v[3], v[4], v[5]); out[2].push(v[6], v[7], v[8]); }
  ['position', 'normal', 'color'].forEach((k, i) => o.setAttribute(k, new T.BufferAttribute(new Float32Array(out[i]), 3))); return o;
}
export function build(S, paintC, stick, sticker) {
  const { L, wb, foh, r } = S, rear = foh + wb, half = foh + wb / 2, axles = [foh, rear], arch = r + (S.gap ?? 0.035), low = S.low ?? 0.13, few = coarse.on ? 0.5 : 1, list = { paintw: [], gloss: [], trim: [], metal: [], glow: [] };
  const top = curve(S.top), wide = curve(S.wide), roof = curve(S.roof), cab = curve(S.cab), hump = [S.hump?.[0] ?? 0.03, S.hump?.[1] ?? 0.03], c0 = S.roof[0][0], c1 = S.roof.at(-1)[0], tum = S.tum ?? 0.78, nose = S.nose || {}, tail = S.tail || {};
  const sill = d => { let y = low + 0.06 * Math.max(0, 1 - d / 0.5) + (S.kick ?? 0.1) * ease((d - L + 0.55) / 0.55) + (d > rear ? 0.08 : d < foh ? 0.035 : 0); for (const a of axles) { const q = Math.abs(d - a); if (q < arch) y = Math.max(y, r + Math.sqrt(arch * arch - q * q)); } return y; };
  const near = d => Math.min(Math.abs(d - foh), Math.abs(d - rear)), memo = new Map();
  const slice = d => {
    const old = memo.get(d); if (old) return old; const e = Math.max(0, Math.min(d, L - d)), k = e < 0.22 ? Math.sqrt(1 - (1 - e / 0.22) ** 2) : 1, w = wide(d) * (0.86 + 0.14 * k), t0 = top(d), b0 = sill(d), mid = Math.min(t0 - 0.12, 0.42), t = mid + (t0 - mid) * (0.86 + 0.14 * k), b = b0 > mid ? b0 : mid + (b0 - mid) * (0.86 + 0.14 * k), h = t - b, up = (hump[0] * Math.exp(-(((d - foh) / 0.42) ** 2)) + hump[1] * Math.exp(-(((d - rear) / 0.5) ** 2))) * k, wst = (S.waist ?? 0.03) * ease((near(d) - 0.3) / 0.35) * k, sh = S.shoulder ?? 0.9;
    const q = [[w * 0.955, b], [w * 0.99 - wst * 0.5, b + h * 0.14], [w * 0.995 - wst, b + h * 0.38], [w - wst * 0.35, b + h * 0.64], [w * 0.975, b + h * 0.83 + up * 0.45], [w * sh, b + h * 0.955 + up], [w * (sh - 0.17), t + up * 0.75 + 0.004], [w * 0.45, t + 0.014 + up * 0.1], [0, t + 0.024]]; memo.set(d, q); return q;
  };
  const memo2 = new Map(); const slice2 = d => { const old = memo2.get(d); if (old) return old; const b = top(d) - 0.05, t = Math.max(b, roof(d)), g = t - b, c = cab(d), w = Math.min(1, g / 0.3), n = 1 - (1 - tum) * w, q = [[c, b], [c * (1 - (1 - n) * 0.22), b + g * 0.36], [c * (1 - (1 - n) * 0.56), b + g * 0.7], [c * (n - 0.03 * w), b + g * 0.9], [c * (n - 0.15), t - 0.012 * w], [c * 0.4, t + 0.006 * w], [0, t + 0.012 * w]]; memo2.set(d, q); return q; };
  const bodyAt = (d, v) => around(slice(d), v), cabAt = (d, v) => around(slice2(d), v);
  const find = (at, d, want, up) => { let a = 0, b = 1; for (let i = 0; i < 15; i++) { const m = (a + b) / 2, [z, y] = at(d, m); if (up ? y < want : z > want) a = m; else b = m; } return at(d, (a + b) / 2); };
  // ---- the skin itself, made of [x, y, z] points, x forward
  const X = d => half - d, put = (kind, tris, color, out, lift = 0, normal) => {     // tris: triangles of [x, y, z]; out: which way they face
    const pos = [], idx = [], seen = new Map(), id = p => { const k = p.map(q => Math.round(q * 4000)).join(); let n = seen.get(k); if (n === undefined) { n = pos.length / 3; seen.set(k, n); pos.push(...p); } return n; }; for (const t of tris) { const [a, b, c] = t.map(id); if (a === b || b === c || a === c) continue; idx.push(a, b, c); } if (!idx.length) return;
    let s = 0; for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [0, 1, 2].map(j => pos.slice(idx[i + j] * 3, idx[i + j] * 3 + 3)), u = b.map((q, j) => q - a[j]), w = c.map((q, j) => q - a[j]); s += (u[1] * w[2] - u[2] * w[1]) * out[0] + (u[2] * w[0] - u[0] * w[2]) * out[1] + (u[0] * w[1] - u[1] * w[0]) * out[2]; } if (s < 0) for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals(); if (normal) { const n = g.attributes.normal; for (let i = 0; i < pos.length / 3; i++) { const q = normal(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); if (q) n.setXYZ(i, ...q); } } if (lift) { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * lift, p.getY(i) + n.getY(i) * lift, p.getZ(i) + n.getZ(i) * lift); } list[kind].push(P(g, color));
  };
  const skin = (at, ds, nv, color) => { for (const k of [1, -1]) { const g = new T.BufferGeometry(), pos = [], idx = [], w = nv + 1; for (const d of ds) for (let j = 0; j <= nv; j++) { const [z, y] = at(d, j / nv); pos.push(X(d), y, k * z); } for (let i = 0; i < ds.length - 1; i++) for (let j = 0; j < nv; j++) { const a = i * w + j, q = [a, a + 1, a + w, a + 1, a + w + 1, a + w]; if (k < 0) q.reverse(); idx.push(...q); } g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < ds.length; i++) { const e = i * w + nv, l = Math.hypot(n.getX(e), n.getY(e)) || 1; n.setXYZ(e, n.getX(e) / l, n.getY(e) / l, 0); } list.paintw.push(P(g, color)); } };
  { const ds = new Set(); const n = Math.round(48 * few); for (let i = 0; i <= n; i++) ds.add(+(L * i / n).toFixed(4)); for (const e of [0.004, 0.015, 0.035, 0.07, 0.12]) { ds.add(e); ds.add(+(L - e).toFixed(4)); } for (const a of axles) for (let i = 0; i <= 18 * few; i++) ds.add(+(a - Math.cos(i / (18 * few) * Math.PI) * arch).toFixed(4)); const all = [...ds].sort((a, b) => a - b).filter((d, i, l) => !i || d - l[i - 1] > 0.0015); skin(bodyAt, all, Math.round(26 * few), paintC);
    const cs = []; for (let i = 0; i <= 32 * few; i++) { const u = i / (32 * few); cs.push(c0 + (c1 - c0) * (u + (0.5 - Math.cos(u * Math.PI) / 2)) / 2); } skin(cabAt, cs, Math.round(18 * few), S.cabC || paintC);
    for (const [d, s] of [[0, 1], [L, -1]]) { const tris = [], m = Math.round(24 * few), q = []; for (let j = 0; j <= m; j++) q.push(bodyAt(d, j / m)); for (let j = 0; j < m; j++) for (let i = 0; i < 10; i++) { const [a, b] = [q[j], q[j + 1]], at = ([z, y], u) => [X(d), y, z * (u / 5 - 1)]; tris.push([at(a, i), at(a, i + 1), at(b, i)], [at(a, i + 1), at(b, i + 1), at(b, i)]); } put('paintw', tris, paintC, [s, 0, 0]); } }
  // ---- looking from one side: where does the skin lie under a point of the drawing?
  const seen = {}; const table = (at, on) => seen[on] ||= (() => { const cols = [], from = on === 'cab' ? c0 : 0, to = on === 'cab' ? c1 : L; for (let i = 0; i <= 150; i++) { const d = from + (to - from) * (0.5 - Math.cos(i / 150 * Math.PI) / 2), q = []; for (let j = 0; j <= 80; j++) q.push(at(d, j / 80)); q[80][0] = 0; cols.push([d, q]); } return cols; })();
  const holds = (q, z, y) => { let side = 0, lid = -9; for (let j = 0; j < 80; j++) { const [z0, y0] = q[j], [z1, y1] = q[j + 1]; if ((y0 - y) * (y1 - y) <= 0 && y0 !== y1) side = Math.max(side, z0 + (z1 - z0) * (y - y0) / (y1 - y0)); if (z0 >= z && z >= z1 && z0 !== z1) lid = Math.max(lid, y0 + (y1 - y0) * (z0 - z) / (z0 - z1)); } return Math.min(side - z, lid - y); };
  // walk in from the nose (or the tail) until the skin is reached, then close in on the exact spot
  const ahead = (a, b, at, t, way) => {
    const z = Math.abs(a), n = t.length - 1, col = i => t[way > 0 ? i : n - i]; if (holds(col(0)[1], z, b) >= 0) return [X(col(0)[0]), b, a];
    for (let i = 6; i < 96; i += 6) if (holds(col(i)[1], z, b) >= 0) { i -= 5; while (holds(col(i)[1], z, b) < 0) i++;let d0 = col(i - 1)[0], d1 = col(i)[0], h0 = holds(col(i - 1)[1], z, b), h1 = holds(col(i)[1], z, b); for (let k = 0; k < 6 && Math.abs(d1 - d0) > 0.0008; k++) { const m = k % 2 || h0 < -5 ? (d0 + d1) / 2 : d0 + (d1 - d0) * clamp(h0 / (h0 - h1), 0.1, 0.9), q = []; for (let j = 0; j <= 80; j++) q.push(at(m, j / 80)); q[80][0] = 0; const h = holds(q, z, b); if (h >= 0) { d1 = m; h1 = h; } else { d0 = m; h0 = h; } } return [X(d1), b, a]; } return null;
  };
  const VIEWS = {
    side: (a, b, at) => { const [z] = find(at, a, b, true); return [X(a), b, z]; }, top: (a, b, at) => { const [, y] = find(at, a, Math.abs(b), false); return [X(a), y, b]; },
    front: (a, b, at, on) => ahead(a, b, at, table(at, on), 1), back: (a, b, at, on) => ahead(a, b, at, table(at, on), -1),
  };
  const lay = (view, tris2, color, { on = 'body', kind = 'gloss', lift = 0.006, one = false, max = 0.1 } = {}) => {
    if (view === 'front' || view === 'back') lift += on === 'cab' ? 0.009 : 0.005; const at = on === 'cab' ? cabAt : bodyAt, known = new Map(), f = (a, b) => { const k = Math.round(a * 1e5) * 1e6 + Math.round(b * 1e5); let p = known.get(k); if (p === undefined) known.set(k, p = VIEWS[view](a, b, at, on)); return p; }, size = max / few,
      strays = (a, b) => { const p = f(a[0], a[1]), q = f(b[0], b[1]), m = f((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); return p && q && m && Math.hypot(m[0] - (p[0] + q[0]) / 2, m[1] - (p[1] + q[1]) / 2, m[2] - (p[2] + q[2]) / 2) > 0.003; },   // a side that cuts through the skin gets cut up
      small = finer(tris2, (_, a, b) => strays(a, b) ? 0.025 : size), out = { front: [1, 0, 0], back: [-1, 0, 0], top: [0, 1, 0], side: [0, 0, 1] }[view];
    const e = 0.006, normal = (x, y, z) => { const [a, b] = view === 'side' ? [half - x, y] : view === 'top' ? [half - x, z] : [z, y], q = [f(a + e, b), f(a - e, b), f(a, b + e), f(a, b - e)]; if (!q.every(Boolean)) return null; const u = q[0].map((v, i) => v - q[1][i]), w = q[2].map((v, i) => v - q[3][i]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = (Math.hypot(...m) || 1) * Math.sign(m[0] * out[0] + m[1] * out[1] + m[2] * out[2] || 1); return m.map(v => v / l); };
    const tris = small.map(t => t.map(p => f(p[0], p[1]))).filter(t => t.every(Boolean)); put(kind, tris, color, out, lift, normal); if (!one) put(kind, tris.map(t => t.map(([x, y, z]) => [x, y, -z])), color, view === 'side' ? [0, 0, -1] : out, lift, (x, y, z) => { const q = normal(x, y, -z); return q && [q[0], q[1], -q[2]]; });
  };
  const strip = (pts, w) => { const o = [], n = pts.length, edge = i => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = (Array.isArray(w) ? w[0] + (w[1] - w[0]) * i / (n - 1) : w) / 2; return [[pts[i][0] - (b[1] - a[1]) / l * k, pts[i][1] + (b[0] - a[0]) / l * k, 0], [pts[i][0] + (b[1] - a[1]) / l * k, pts[i][1] - (b[0] - a[0]) / l * k, 0]]; }; for (let i = 0; i < n - 1; i++) { const [a, b] = edge(i), [c, d] = edge(i + 1); o.push([a, b, c], [b, d, c]); } return o; };
  // What lookalikes.js draws with. fill: an outline. line: a stripe along some points. Both are mirrored unless `one` is set. `soft` rounds the corners.
  const c = { S, L, K, list, paintC, top, roof, wide, half, axles, INK,
    fill: (view, pts, color = INK, o = {}) => lay(view, flat(o.soft === 0 ? pts : soften(pts, o.soft ?? 0.18)), color, o), line: (view, pts, w, color = INK, o = {}) => lay(view, strip(o.soft ? soften(pts, o.soft, true) : pts, w), color, { max: 0.14, lift: 0.009, ...o }),
    // the same, for a shape across the middle: give its right half, bottom to top
    mid: (view, pts, color = INK, o = {}) => c.fill(view, [...pts, ...pts.slice().reverse().filter(p => view === 'top' ? p[1] : p[0]).map(([a, b]) => view === 'top' ? [a, -b] : [-a, b])], color, { ...o, one: true }),
    across: (view, z, h, w, color, o = {}) => c.line(view, [[-z, h], [-z / 2, h], [0, h], [z / 2, h], [z, h]], w, color, { ...o, one: true }),
    // a grille filled with small six-sided holes, or with bars, inside [z, h] outlines
    comb: (view, z, h0, h1, size = 0.05, inside = () => true, color = '#30353c') => { const t = []; for (let j = 0, y = h0; y < h1; y += size * 0.87, j++) for (let x = (j % 2 ? size / 2 : 0) - Math.ceil(z / size) * size; x < z; x += size) if (Math.abs(x) < z && y > h0 + size * 0.3 && y < h1 - size * 0.5 && inside(x, y)) { const q = size * 0.58, e = i => [x + Math.sin(i * Math.PI / 3) * q, y + Math.cos(i * Math.PI / 3) * q]; for (const i of [0, 1, 2]) t.push(...strip([e(i), e(i + 1)], size * 0.13)); } lay(view, t, color, { kind: 'metal', one: true, lift: 0.009, max: 1 }); },
    bulb: (view, z, h, s = 0.035, color = '#f3f8ff', kind = 'glow', back = '#c9d0d8') => { for (const k of [1, -1]) { const p = VIEWS[view](k * z, h, bodyAt, 'body'); if (!p) continue; if (back) list.metal.push(P(ball(s * 1.35, 9), back, [p[0] + (view === 'front' ? 0.009 : -0.009), p[1], p[2]], [0, 0, 0], [0.35, 1, 1])); list[kind].push(P(ball(s, 9), color, [p[0] + (view === 'front' ? 1 : -1) * (s * 0.25 + 0.012), p[1], p[2]], [0, 0, 0], [0.4, 1, 1])); } },
    pipe: (z, h, s = 0.045, color = '#c4cad1', out = 0.03, sx = 1) => { for (const k of z ? [1, -1] : [1]) { list.metal.push(P(tube(s, s, 0.16, 22), color, [X(L) - out + 0.08, h, k * z], [0, 0, H], [1, 1, sx])); list.trim.push(P(tube(s * 0.84, s * 0.84, 0.162, 20), '#020202', [X(L) - out + 0.078, h, k * z], [0, 0, H], [1, 1, sx])); } },
    // a solid piece running across the car, from an outline of [d, h] points
    blade: (pts, w, color = paintC, kind = 'paintw', round = 0.015, z = 0) => { for (const k of z ? [1, -1] : [1]) { let g = P(slab(pts.map(([d, h]) => [X(d), h]), w, round, Math.min(0.006, w / 3), 0), color, [0, 0, k * z]);
      if (w > 0.9 && S.droop !== 0) { g = cutUp(g, () => 0.22); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - (S.droop ?? 0.05) * Math.abs(p.getZ(i) * 2 / w) ** 2.4); } list[kind].push(g); } },   // its ends follow the body down
  };
  S.draw(c);
  // ---- what every car has: arches, wheel wells, a floor, door lines, mirrors
  for (const a of axles) {
    const o = [], lip = [], n = Math.round(30 * few); for (let i = 0; i <= n; i++) { const g = i / n * Math.PI, q = arch * 1.002, d = a - Math.cos(g) * q, y = r + Math.sin(g) * q, z = bodyAt(clamp(d, 0.01, L - 0.01), 0)[0]; lip.push([[X(d), y, z], [X(d), y, z - 0.07]]); }
    for (const k of [1, -1]) { const t = []; for (let i = 0; i < n; i++) { const m = p => [p[0], p[1], p[2] * k]; t.push([m(lip[i][0]), m(lip[i + 1][0]), m(lip[i][1])], [m(lip[i + 1][0]), m(lip[i + 1][1]), m(lip[i][1])]); } put('paintw', t, new T.Color(S.clad ? '#15171a' : paintC).multiplyScalar(0.35), [0, -1, 0]); }
    for (let i = 0; i <= 16; i++) o.push([Math.cos(i / 16 * Math.PI) * arch * 1.01, Math.sin(i / 16 * Math.PI) * arch * 1.01]); list.trim.push(P(slab(o, wide(a) * 2 - 0.62, 0.001, 0.004, 0), '#050506', [X(a), r, 0])); if (S.clad) c.line('side', Array.from({ length: 25 }, (_, i) => { const g = i / 24 * Math.PI; return [a - Math.cos(g) * (arch + 0.045), r + Math.sin(g) * (arch + 0.045)]; }), 0.095, '#15171a', { kind: 'trim', lift: 0.012 });
  }
  list.trim.push(P(box(wb - arch * 2 + 0.02, 0.26, wide(half) * 1.7, 0.02, 1), '#060708', [0, low + 0.17, 0]), P(box(L - 0.5, 0.2, 1.1, 0.02, 1), '#060708', [X(L / 2), low + 0.17, 0]));
  for (const pts of S.doors) c.line('side', pts, 0.009, '#020203', { kind: 'trim', lift: 0.003, soft: 0.2 }); if (S.seam) c.line('top', S.seam, 0.009, '#020203', { kind: 'trim', lift: 0.003, soft: 0.2 }); for (const [d, h, w] of S.handles || []) c.line('side', [[d, h], [d + (w || 0.15), h + 0.004]], 0.024, S.handleC || paintC, { kind: 'paintw', lift: 0.012 }), c.line('side', [[d, h - 0.017], [d + (w || 0.15), h - 0.013]], 0.012, INK, { kind: 'trim', lift: 0.004 });
  { const [d, h] = S.mirror, z = find(bodyAt, d, 0, false), w = cab(d) * 0.97; void z; for (const k of [1, -1]) { list.paintw.push(P(ball(0.1, 16), S.mirrorC || paintC, [X(d + 0.02), h + 0.05, k * (w + 0.21)], [0, k * 0.12, 0], [0.62, 0.62, 1.1])); list.metal.push(P(ball(0.09, 12), '#8d99a6', [X(d + 0.055), h + 0.05, k * (w + 0.21)], [0, k * 0.12, 0], [0.4, 0.58, 1.08])); list.trim.push(P(box(0.05, 0.022, 0.2, 0.008), INK, [X(d), h, k * (w + 0.08)], [k * -0.2, 0, 0])); } }
  if (S.plate !== false) list.paintw.push(P(box(0.012, 0.11, 0.46, 0.004), '#e3bd48', [X(L) - 0.006, S.plate, 0]));
  // ---- stickers from the garage are cut for the other cars' size
  if (stick) { const l = [], f = at => (x, v) => { const [z, y] = at(half - x / K, v); return [z * K, y * K + GROUND]; }; sticker(stick, l, f(bodyAt), f(cabAt), { x0: X(L) * K, x1: X(0) * K, c0: X(c1) * K, c1: X(c0) * K, rb: X(S.lid[1]) * K, rf: X(S.lid[0]) * K, paint: paintC }); for (const g of l.flat()) list.paintw.push(g.translate(0, -GROUND, 0).scale(1 / K, 1 / K, 1 / K)); }
  // ---- bend the nose and tail round
  const bent = [[nose, 0, 1], [tail, L, -1]].map(([q, d, s]) => ({ s, reach: q.reach || (s > 0 ? 0.73 : 0.62), end: X(d), w: wide(d < 1 ? 0.12 : L - 0.12), bend: q.bend ?? 0.2, pow: q.pow || 2.4, rake: curve(q.rake || [[0, 0], [2, 0]]) }));
  const pull = (b, y, z) => b.bend * Math.min(1.3, Math.abs(z) / b.w) ** b.pow + b.rake(y), close = x => Math.max(0, 1 - (bent[0].end - x) / bent[0].reach, 1 - (x - bent[1].end) / bent[1].reach), bend = g => cutUp(g, x => close(x) > 0 ? 0.12 / few : 9, v => {
    let [x, y, z, a, b, e] = v; for (const q of bent) { const u = 1 - (q.end - x) * q.s / q.reach; if (u <= 0) continue; const k = ease(u), dk = u < 1 ? 6 * u * (1 - u) / q.reach : 0, f = pull(q, y, z), fy = (pull(q, y + 0.01, z) - f) / 0.01, fz = (pull(q, y, z + 0.01) - f) / 0.01, m = a / Math.max(0.12, 1 - dk * f); b += q.s * k * fy * m; e += q.s * k * fz * m; a = m; x -= q.s * k * f; }
    const l = Math.hypot(a, b, e) || 1; return [x, y, z, a / l, b / l, e / l, v[6], v[7], v[8]];
  }), done = g => bend(g).scale(K, K, K).translate(0, GROUND, 0), geo = {};
  for (const [k, l] of Object.entries(list)) { const g = geo[k] = done(merge(l)); if (k === 'paintw') { const p = g.attributes.position, q = g.attributes.color; for (let i = 0; i < p.count; i++) { const s = 0.62 + 0.38 * ease((p.getY(i) - GROUND - 0.12) / 0.3); q.setXYZ(i, q.getX(i) * s, q.getY(i) * s, q.getZ(i) * s); } } }
  // The two pieces that can be knocked off: the lip under the nose, and the black one under the tail.
  geo.at = [[X(0) * K, GROUND + low * K, 0], [X(L) * K, GROUND + (low + 0.14) * K, 0]]; geo.ends = [[0.0, wide(0.1) * 1.8, low + 0.05], [L, wide(L - 0.1) * 1.5, low + 0.17]].map(([d, w, h], i) => done(P(slab(i ? [[-0.02, -0.05], [0.16, -0.08], [0.16, 0.06], [-0.02, 0.07]] : [[-0.16, -0.015], [0.03, -0.015], [0.035, 0.01], [-0.16, 0.02]], w, 0.01, 0.006, 0), '#0b0c0e', [X(d), h, 0])).translate(-geo.at[i][0], -geo.at[i][1], 0)); return geo;
}
