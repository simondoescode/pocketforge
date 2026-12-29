// A small clay workshop. Shapes are distance functions, melted together with a soft minimum, then turned into smooth meshes.
// Each piece of a model is meshed on its own, so differently coloured clay meets in a crisp seam, as it does on a real puppet.
export const V = { add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len: a => Math.hypot(...a), norm: a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// ---- shapes ----
export const ball = (c, r) => p => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) - r;
export const egg = (c, r) => p => { const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2], k = Math.hypot(x, y, z), g = Math.hypot(x / r[0], y / r[1], z / r[2]); return g < 1e-6 ? -Math.min(...r) : k * (k - 1) / g; };
export const stick = (a, b, r0, r1 = r0) => { const d = V.sub(b, a), l = V.dot(d, d) || 1e-9; return p => { const q = V.sub(p, a), t = clamp(V.dot(q, d) / l, 0, 1); return Math.hypot(q[0] - d[0] * t, q[1] - d[1] * t, q[2] - d[2] * t) - (r0 + (r1 - r0) * t); }; };
export const box = (c, h, r) => p => { const x = Math.abs(p[0] - c[0]) - h[0] + r, y = Math.abs(p[1] - c[1]) - h[1] + r, z = Math.abs(p[2] - c[2]) - h[2] + r; return Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(Math.max(x, y, z), 0) - r; };
export const drum = (c, R, h, r) => p => { const x = Math.hypot(p[0] - c[0], p[2] - c[2]) - R + r, y = Math.abs(p[1] - c[1]) - h + r; return Math.hypot(Math.max(x, 0), Math.max(y, 0)) + Math.min(Math.max(x, y), 0) - r; };
export const melt = (k, ...f) => p => { let d = f[0](p); for (let i = 1; i < f.length; i++) { const e = f[i](p), h = clamp(0.5 + 0.5 * (e - d) / k, 0, 1); d = e + (d - e) * h - k * h * (1 - h); } return d; };
export const cut = (k, a, b) => p => { const d = a(p), e = -b(p), h = clamp(0.5 - 0.5 * (e - d) / k, 0, 1); return e + (d - e) * h + k * h * (1 - h); };

// ---- moving shapes about: a frame is { m: 3x3 rows, o: offset } ----
export const turn = (x = 0, y = 0, z = 0) => { const [cx, sx, cy, sy, cz, sz] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)]; return mm([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]], mm([[1, 0, 0], [0, cx, -sx], [0, sx, cx]], [[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])); };
const mm = (a, b) => a.map(r => [0, 1, 2].map(i => r[0] * b[0][i] + r[1] * b[1][i] + r[2] * b[2][i]));
export const rot = (m, p) => [V.dot(m[0], p), V.dot(m[1], p), V.dot(m[2], p)];
const unrot = (m, p) => [m[0][0] * p[0] + m[1][0] * p[1] + m[2][0] * p[2], m[0][1] * p[0] + m[1][1] * p[1] + m[2][1] * p[2], m[0][2] * p[0] + m[1][2] * p[1] + m[2][2] * p[2]];
// Turn a shape by m about a pivot, then slide it.
export const place = (f, m, pivot = [0, 0, 0], slide = [0, 0, 0]) => { const o = V.add(pivot, slide); return p => f(V.add(unrot(m, V.sub(p, o)), pivot)); };

let noiseSeed = 1;
export const lumpSeed = s => { noiseSeed = s; };
const lump = (p, k) => Math.sin(p[0] * k + noiseSeed * 1.7) * Math.sin(p[1] * k * 1.13 + noiseSeed * 2.9) * Math.sin(p[2] * k * 0.93 + noiseSeed * 0.7);

// ---- meshing (surface nets, then pulled onto the true surface) ----
function bounds(f, guess, step) {   // shrink a generous box to the shape
  const [a, b] = guess, lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9], n = 26, s = [0, 1, 2].map(i => (b[i] - a[i]) / n), reach = Math.hypot(...s) * 0.9;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) for (let k = 0; k <= n; k++) { const p = [a[0] + i * s[0], a[1] + j * s[1], a[2] + k * s[2]]; if (f(p) < reach) for (let q = 0; q < 3; q++) { lo[q] = Math.min(lo[q], p[q]); hi[q] = Math.max(hi[q], p[q]); } }
  return [lo.map((v, i) => v - s[i] - step), hi.map((v, i) => v + s[i] + step)];
}
const slope = (f, p, e = 1e-3) => V.norm([f([p[0] + e, p[1], p[2]]) - f([p[0] - e, p[1], p[2]]), f([p[0], p[1] + e, p[2]]) - f([p[0], p[1] - e, p[2]]), f([p[0], p[1], p[2] + e]) - f([p[0], p[1], p[2] - e])]);
export function net(raw, step, { guess = [[-1.6, -0.6, -1.6], [1.6, 2, 1.6]], lumps = 0.006, k = 9 } = {}) {
  const f = lumps ? p => raw(p) + lumps * lump(p, k) : raw, [lo, hi] = bounds(f, guess, step), n = [0, 1, 2].map(i => Math.max(2, Math.ceil((hi[i] - lo[i]) / step) + 1));
  const at = (i, j, k) => i + n[0] * (j + n[1] * k), val = new Float32Array(n[0] * n[1] * n[2]);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) val[at(i, j, k)] = f([lo[0] + i * step, lo[1] + j * step, lo[2] + k * step]);
  const id = new Int32Array(val.length).fill(-1), pos = [], nor = [], idx = [];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let c = 0, s = [0, 0, 0]; const corner = (a, b, d) => val[at(i + a, j + b, k + d)];
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const E = [[[0, a, b], [1, a, b]], [[a, 0, b], [a, 1, b]], [[a, b, 0], [a, b, 1]]]; for (const [u, w] of E) { const x = corner(...u), y = corner(...w); if (x < 0 !== y < 0) { const t = x / (x - y); c++; for (let q = 0; q < 3; q++) s[q] += u[q] + (w[q] - u[q]) * t; } } }
    if (!c) continue;
    let p = [lo[0] + (i + s[0] / c) * step, lo[1] + (j + s[1] / c) * step, lo[2] + (k + s[2] / c) * step], g;
    for (let t = 0; t < 3; t++) { g = slope(f, p); const d = clamp(f(p), -step * 0.5, step * 0.5); p = V.sub(p, V.mul(g, d * 0.8)); }
    id[at(i, j, k)] = pos.length; pos.push(p); nor.push(slope(f, p));
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const v = val[at(i, j, k)] < 0;
    if (v !== val[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !v);
    if (v !== val[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !v);
    if (v !== val[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !v);
  }
  return { pos, nor, idx };
}
// A box with soft edges, light enough to build a barn from.
export function plank(c, h, r = 0.04, m = null, wob = 0.012, mid = 0) {
  const pos = [], nor = [], idx = [], line = H => { const a = [-H, -(H - r)]; for (let i = 1; i <= mid; i++) a.push(-(H - r) + 2 * (H - r) * i / (mid + 1)); return [...a, H - r, H]; };
  for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) {
    const u = (ax + 1) % 3, w = (ax + 2) % 3, U = line(h[u]), W = line(h[w]), at = pos.length;
    for (const b of W) for (const a of U) { const q = [0, 0, 0]; q[ax] = sg * h[ax]; q[u] = a; q[w] = b; const core = q.map((v, i) => clamp(v, -(h[i] - r), h[i] - r)), nn = V.norm(V.sub(q, core)); let p = V.add(core, V.mul(nn, r)); const e = lump(V.add(p, c), 2.3) * wob; p = V.add(p, V.mul(nn, e)); pos.push(V.add(m ? rot(m, p) : p, c)); nor.push(m ? rot(m, nn) : nn); }
    for (let b = 0; b < W.length - 1; b++) for (let a = 0; a < U.length - 1; a++) { const i = at + b * U.length + a, j = i + U.length; sg > 0 ? idx.push(i, i + 1, j + 1, i, j + 1, j) : idx.push(i, j + 1, i + 1, i, j, j + 1); }
  }
  return { pos, nor, idx };
}
export const hex = h => [h >> 16 & 255, h >> 8 & 255, h & 255];

// A model gathers pieces, works out the soft shadow in every crease, and packs itself small.
export class Model {
  constructor(name) { this.name = name; this.pieces = []; this.solids = []; }
  // tint: how much the bird's own colour takes over; bone: the joint it hangs on, or a function giving [joint, joint, share of the second]; dent: how far a cork pushes it in; spare: casts no shade, as it is usually put away
  clay(f, col, step, opt = {}) { this.pieces.push({ ...net(f, step, opt), col, tint: opt.tint || 0, vary: opt.vary ?? 0.05, bone: opt.bone, dent: opt.dent }); if (!opt.spare) this.solids.push(f); return this; }
  wood(c, h, col, { r = 0.04, m = null, wob = 0.012, mid = 0, vary = 0.08, tint = 0 } = {}) { this.pieces.push({ ...plank(c, h, r, m, wob, mid), col, tint, vary }); this.solids.push(m ? place(box([0, 0, 0], h, r), m, [0, 0, 0], c) : box(c, h, r)); return this; }
  finish({ floor = true, reach = 0.3 } = {}) {
    const pos = [], nor = [], col = [], tint = [], idx = [], rig = [], all = p => { let d = floor ? p[1] + 0.02 : 9; for (const s of this.solids) d = Math.min(d, s(p)); return d; };
    for (const [w, part] of this.pieces.entries()) {
      const base = pos.length, shade = 1 + (((w * 7919) % 17) / 8 - 1) * part.vary;
      part.pos.forEach((p, i) => {
        const n = part.nor[i]; let ao = 0, k = 1; for (const s of [0.15, 0.4, 1]) { const e = reach * s; ao += k * Math.max(0, e - Math.max(0, all(V.add(p, V.mul(n, e))))) / e; k *= 0.7; }
        ao = clamp(1 - ao * 0.5, 0.18, 1); const c = typeof part.col === 'function' ? part.col(p, n) : part.col, g = shade * (1 + 0.04 * lump(p, 5));
        if (part.bone !== undefined) { const b = typeof part.bone === 'function' ? part.bone(p) : [part.bone, 0, 0]; rig.push([b[0], b[1], Math.round(b[2] * 255), Math.min(255, Math.round((part.dent ? part.dent(p) : 0) * 1000))]); }
        pos.push(p); nor.push(n); col.push([...c.map(v => clamp(Math.round(v * g), 0, 255)), Math.round(ao * 255)]); tint.push(typeof part.tint === 'function' ? part.tint(p, n) : part.tint);
      });
      for (const i of part.idx) idx.push(base + i);
    }
    return { name: this.name, pos, nor, col, tint, idx, rig };
  }
}
export function pack(models) {
  const table = {}, chunks = []; let at = 0; const push = a => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - b.length % 4) % 4, o = at; chunks.push(b, Buffer.alloc(pad)); at += b.length + pad; return o; };
  for (const m of models) {
    const n = m.pos.length, size = Math.max(...m.pos.map(p => Math.max(...p.map(Math.abs)))) || 1, P = new Int16Array(n * 4), N = new Int8Array(n * 4), C = new Uint8Array(n * 4), I = n > 65535 ? new Uint32Array(m.idx) : new Uint16Array(m.idx);
    for (let i = 0; i < n; i++) { for (let q = 0; q < 3; q++) { P[i * 4 + q] = Math.round(m.pos[i][q] / size * 4095) * 8; N[i * 4 + q] = Math.round(m.nor[i][q] * 31) * 4; C[i * 4 + q] = Math.min(252, Math.round(m.col[i][q] / 4) * 4); } N[i * 4 + 3] = Math.round(m.tint[i] * 127); C[i * 4 + 3] = Math.min(255, Math.round(m.col[i][3] / 8) * 8); }
    // Store steps rather than values: neighbours are alike, so the file packs smaller.
    for (let i = P.length - 1; i > 3; i--) P[i] -= P[i - 4]; for (let i = I.length - 1; i > 0; i--) I[i] -= I[i - 1];
    table[m.name] = { n, i: m.idx.length, size, p: push(P), q: push(N), c: push(C), x: push(I), ...(m.rig.length ? { b: push(new Uint8Array(m.rig.flat())) } : {}) };
  }
  const head = Buffer.from(JSON.stringify(table)), pad = Buffer.alloc((4 - (head.length + 4) % 4) % 4, 32), len = Buffer.alloc(4); len.writeUInt32LE(head.length + pad.length);
  return Buffer.concat([len, head, pad, ...chunks]);
}
