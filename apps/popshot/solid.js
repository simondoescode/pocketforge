// Smooth solids from simple shapes. A list of round-ended rods is blended together, then turned into a mesh ("surface nets").
// Hands and people are made this way, so knuckles, shoulders and folds flow into each other.
import { BufferGeometry, BufferAttribute } from './vendor/three.js';

/** A lighter copy of a shape: corners within `cell` of each other that face much the same way become one, and triangles that closed up are dropped. */
export function lighter(g, cell) {
  const P = g.attributes.position, N = g.attributes.normal, n = P.count, to = new Int32Array(n), keep = [], sum = [], map = new Map();
  for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) / cell) + ',' + Math.round(P.getY(i) / cell) + ',' + Math.round(P.getZ(i) / cell) + ',' + Math.round(N.getX(i) * .9) + Math.round(N.getY(i) * .9) + Math.round(N.getZ(i) * .9); let j = map.get(k); if (j === undefined) { j = keep.length; map.set(k, j); keep.push(i); sum.push([0, 0, 0, 0, 0, 0, 0]); } to[i] = j; const s = sum[j]; s[0] += P.getX(i); s[1] += P.getY(i); s[2] += P.getZ(i); s[3] += N.getX(i); s[4] += N.getY(i); s[5] += N.getZ(i); s[6]++; }
  const ix = g.index ? g.index.array : null, m = ix ? ix.length : n, I = [], at = new Map(); let spots = 0; const where = keep.map((_, j) => { const s = sum[j], k = s.slice(0, 3).map(v => Math.round(v / s[6] * 2000)).join(); if (!at.has(k)) at.set(k, spots++); return at.get(k); });
  for (let i = 0; i < m; i += 3) { const [a, b, c] = [0, 1, 2].map(q => to[ix ? ix[i + q] : i + q]), [x, y, z] = [where[a], where[b], where[c]]; if (x !== y && y !== z && x !== z) I.push(a, b, c); }
  const o = new BufferGeometry(); for (const k in g.attributes) { const a = g.attributes[k], w = a.itemSize, d = new a.array.constructor(keep.length * w); keep.forEach((i, j) => { for (let q = 0; q < w; q++) d[j * w + q] = a.array[i * w + q]; }); o.setAttribute(k, new BufferAttribute(d, w, a.normalized)); }
  const p = o.attributes.position, q = o.attributes.normal; sum.forEach((s, j) => { const l = Math.hypot(s[3], s[4], s[5]) || 1; p.setXYZ(j, s[0] / s[6], s[1] / s[6], s[2] / s[6]); q.setXYZ(j, s[3] / l, s[4] / l, s[5] / l); }); o.setIndex(I); return o;
}
/** rods: [ax,ay,az, bx,by,bz, ra, rb, blend, tint]. A rod with both ends the same is a ball. */
export function solid(rods, step, tints, bump) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const r of rods) for (let i = 0; i < 3; i++) {
    const R = Math.max(r[6], r[7]) + step * 2.5;
    lo[i] = Math.min(lo[i], r[i] - R, r[i + 3] - R); hi[i] = Math.max(hi[i], r[i] + R, r[i + 3] + R);
  }
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / step) + 1), [nx, ny, nz] = n;
  const pre = rods.map(r => { const b = [r[3] - r[0], r[4] - r[1], r[5] - r[2]]; return { r, b, l: b[0] * b[0] + b[1] * b[1] + b[2] * b[2] }; });
  let who = 0;
  const f = (x, y, z) => {
    let d = 1e9, best = 1e9;
    for (let q = 0; q < pre.length; q++) {
      const { r, b, l } = pre[q], px = x - r[0], py = y - r[1], pz = z - r[2];
      const h = l ? Math.min(1, Math.max(0, (px * b[0] + py * b[1] + pz * b[2]) / l)) : 0;
      const e = Math.hypot(px - b[0] * h, py - b[1] * h, pz - b[2] * h) - (r[6] + (r[7] - r[6]) * h);
      if (e < best) { best = e; who = q; }
      const k = r[8], m = Math.max(k - Math.abs(d - e), 0) / k;
      d = Math.min(d, e) - m * m * k * .25;
    }
    return bump ? d + bump(x, y, z) : d;
  };
  const v = new Float32Array(nx * ny * nz);
  for (let k = 0, i = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let q = 0; q < nx; q++) v[i++] = f(lo[0] + q * step, lo[1] + j * step, lo[2] + k * step);
  const at = (q, j, k) => q + nx * (j + ny * k), id = new Int32Array(v.length).fill(-1), pos = [], idx = [];
  const C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let q = 0; q < nx - 1; q++) {
    const s = C.map(c => v[at(q + c[0], j + c[1], k + c[2])]);
    let mask = 0; s.forEach((e, i) => { if (e < 0) mask |= 1 << i; });
    if (!mask || mask === 255) continue;
    let x = 0, y = 0, z = 0, m = 0;
    for (const [a, b] of E) if ((s[a] < 0) !== (s[b] < 0)) {
      const t = s[a] / (s[a] - s[b]);
      x += C[a][0] + (C[b][0] - C[a][0]) * t; y += C[a][1] + (C[b][1] - C[a][1]) * t; z += C[a][2] + (C[b][2] - C[a][2]) * t; m++;
    }
    id[at(q, j, k)] = pos.length / 3;
    pos.push(lo[0] + (q + x / m) * step, lo[1] + (j + y / m) * step, lo[2] + (k + z / m) * step);
  }
  const quad = (a, b, c, d, flip) => { if (flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let q = 1; q < nx - 1; q++) {
    const s = v[at(q, j, k)] < 0;
    if (s !== v[at(q + 1, j, k)] < 0) quad(id[at(q, j - 1, k - 1)], id[at(q, j, k - 1)], id[at(q, j - 1, k)], id[at(q, j, k)], !s);
    if (s !== v[at(q, j + 1, k)] < 0) quad(id[at(q - 1, j, k - 1)], id[at(q, j, k - 1)], id[at(q - 1, j, k)], id[at(q, j, k)], s);
    if (s !== v[at(q, j, k + 1)] < 0) quad(id[at(q - 1, j - 1, k)], id[at(q, j - 1, k)], id[at(q - 1, j, k)], id[at(q, j, k)], !s);
  }
  // Normals from the shape itself, which are far smoother than the ones from the triangles.
  const nor = new Float32Array(pos.length), col = new Float32Array(pos.length), uv = new Float32Array(pos.length / 3 * 2), h = step * .7;
  for (let i = 0; i < pos.length; i += 3) {
    const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]];
    let a = f(x + h, y, z) - f(x - h, y, z), b = f(x, y + h, z) - f(x, y - h, z), c = f(x, y, z + h) - f(x, y, z - h);
    const l = Math.hypot(a, b, c) || 1; nor[i] = a / l; nor[i + 1] = b / l; nor[i + 2] = c / l;
    f(x, y, z); col.set(tints[rods[who][9] || 0], i);
    uv[i / 3 * 2] = (x + z) * 9; uv[i / 3 * 2 + 1] = (y + z * .4) * 9;
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(nor, 3));
  g.setAttribute('color', new BufferAttribute(col, 3));
  g.setAttribute('uv', new BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
