// Shapes the unicorn's body. Rounded shapes melt into one smooth skin, which is saved as a small mesh with its bones.
// Run `node bake.mjs` and `node bake.mjs small` (for slower tablets) after changing PARTS or JOINTS. The same numbers are the coordinates that unicorn.js paints her face with.
import { writeFileSync } from 'node:fs';

const BONES = ['hips', 'chest', 'neck', 'head', 'earL', 'earR', 'legFL', 'legFR', 'legBL', 'legBR', 'hoofFL', 'hoofFR', 'hoofBL', 'hoofBR'];
// Each part: bone, shape, numbers, and how softly it melts into the rest.
const both = (bone, f) => [f(1, bone + 'L'), f(-1, bone + 'R')];
const leg = (z, w, b) => [1, -1].flatMap(s => {
  const side = s > 0 ? 'L' : 'R';
  return [
    { bone: `leg${b}${side}`, cone: [s * w, 0.50, z, s * (w + 0.01), 0.17, z + 0.01, 0.142, 0.099], k: 0.10 },
    { bone: `leg${b}${side}`, ball: [s * (w + 0.004), 0.315, z + 0.012, 0.106, 0.07, 0.110], k: 0.09 },          // knee
    { bone: `hoof${b}${side}`, ring: [s * (w + 0.01), 0.158, z + 0.01, 0.086, 0.020], k: 0.028 },                 // soft cuff over the hoof
    { bone: `hoof${b}${side}`, cone: [s * (w + 0.01), 0.15, z + 0.01, s * (w + 0.012), 0.075, z + 0.026, 0.104, 0.137], k: 0.018 },
  ];
});
const PARTS = [
  { bone: 'hips', ball: [0, 0.57, -0.24, 0.285, 0.275, 0.30], k: 0.12 },
  { bone: 'chest', ball: [0, 0.57, 0.10, 0.27, 0.27, 0.30], k: 0.14 },
  ...[1, -1].flatMap(s => [
    { bone: 'hips', ball: [s * 0.135, 0.545, -0.31, 0.172, 0.215, 0.205], k: 0.09 },                             // haunches
    { bone: 'chest', ball: [s * 0.115, 0.555, 0.215, 0.165, 0.185, 0.165], k: 0.09 },                            // shoulders
    { bone: 'head', ball: [s * 0.225, 1.095, 0.565, 0.120, 0.105, 0.135], k: 0.12 },                              // cheek
    { bone: 'head', ball: [s * 0.196, 1.215, 0.622, 0.092, 0.120, 0.105], turn: [0, s * 0.53, 0], k: 0.035 },    // the round of the eye
  ]),
  { bone: 'neck', cone: [0, 0.70, 0.22, 0, 0.98, 0.36, 0.19, 0.17], k: 0.12 },
  { bone: 'head', ball: [0, 1.245, 0.42, 0.375, 0.335, 0.345], k: 0.09 },
  { bone: 'head', ball: [0, 1.12, 0.50, 0.335, 0.215, 0.26], k: 0.10 },          // cheeks
  { bone: 'head', ball: [0, 1.065, 0.715, 0.185, 0.132, 0.165], k: 0.10 },       // muzzle
  ...both('ear', (s, bone) => ({ bone, ball: [s * 0.262, 1.635, 0.37, 0.098, 0.20, 0.060], turn: [-0.1, s * 0.35, s * -0.40], k: 0.05 })),
  ...leg(0.23, 0.155, 'F'), ...leg(-0.33, 0.165, 'B'),
];

const { hypot, max, min, sqrt, exp, sin, cos, round, abs } = Math;
function turnBack(p, [ax, ay, az]) {               // undo a z, then y, then x turn
  let [x, y, z] = p, c, s;
  c = cos(-az); s = sin(-az); [x, y] = [x * c - y * s, x * s + y * c];
  c = cos(-ay); s = sin(-ay); [x, z] = [x * c + z * s, -x * s + z * c];
  c = cos(-ax); s = sin(-ax); [y, z] = [y * c - z * s, y * s + z * c];
  return [x, y, z];
}
function part(q, x, y, z) {
  if (q.ring) { const [cx, cy, cz, R, t] = q.ring; return hypot(hypot(x - cx, z - cz) - R, (y - cy) * 0.9) - t; }
  if (q.ball) {
    const [cx, cy, cz, a, b, c] = q.ball; let p = [x - cx, y - cy, z - cz]; if (q.turn) p = turnBack(p, q.turn);
    const k0 = hypot(p[0] / a, p[1] / b, p[2] / c), k1 = hypot(p[0] / a / a, p[1] / b / b, p[2] / c / c);
    return k1 < 1e-6 ? -min(a, b, c) : k0 * (k0 - 1) / k1;
  }
  const [ax, ay, az, bx, by, bz, ra, rb] = q.cone, vx = bx - ax, vy = by - ay, vz = bz - az;
  const h = min(1, max(0, ((x - ax) * vx + (y - ay) * vy + (z - az) * vz) / (vx * vx + vy * vy + vz * vz)));
  return hypot(x - ax - vx * h, y - ay - vy * h, z - az - vz * h) - (ra + (rb - ra) * h);
}
const melt = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
function field(x, y, z) {
  let d = 9; for (const q of PARTS) d = melt(d, part(q, x, y, z), q.k);
  // hollows: the inside of the ears, and two nostrils
  for (const s of [1, -1]) {
    if (y > 1.4) d = -melt(-d, part({ ball: [s * 0.268, 1.650, 0.442, 0.058, 0.150, 0.042], turn: [-0.1, s * 0.35, s * -0.40] }, x, y, z), 0.03);
    if (z > 0.8 && y < 1.2) d = -melt(-d, hypot(x - s * 0.058, (y - 1.105) * 0.85, z - 0.886) - 0.016, 0.016);
  }
  const flat = 0.012 - y;                           // flat soles
  return max(d, flat) + (abs(d - flat) < 0.03 ? (0.03 - abs(d - flat)) ** 2 / 0.12 : 0);
}
const slope = (x, y, z, e = 0.0015) => { const g = [field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)], l = hypot(...g) || 1; return g.map(v => v / l); };

// Surface nets: one point per cell the skin passes through, pulled onto the skin.
const small = process.argv[2] === 'small', S = small ? 0.0265 : 0.0185, lo = [-0.55, -0.05, -0.68], n = [41, 71, 63].map((v, i) => [Math.ceil(1.1 / S), Math.ceil(2.0 / S), Math.ceil(1.68 / S)][i]);
const at = (i, j, k) => i + n[0] * (j + n[1] * k), val = new Float32Array(n[0] * n[1] * n[2]);
for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) val[at(i, j, k)] = field(lo[0] + i * S, lo[1] + j * S, lo[2] + k * S);
const cell = new Int32Array(val.length).fill(-1), pts = [];
for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
  let c = 0, sx = 0, sy = 0, sz = 0;
  for (let e = 0; e < 12; e++) {
    const ax = e >> 2, u = e & 1, v = e >> 1 & 1, a = [0, 0, 0]; a[(ax + 1) % 3] = u; a[(ax + 2) % 3] = v; const b = [...a]; b[ax] = 1;
    const va = val[at(i + a[0], j + a[1], k + a[2])], vb = val[at(i + b[0], j + b[1], k + b[2])];
    if (va < 0 === vb < 0) continue; const t = va / (va - vb); sx += a[0] + (b[0] - a[0]) * t; sy += a[1] + (b[1] - a[1]) * t; sz += a[2] + (b[2] - a[2]) * t; c++;
  }
  if (!c) continue;
  let p = [lo[0] + (i + sx / c) * S, lo[1] + (j + sy / c) * S, lo[2] + (k + sz / c) * S];
  for (let r = 0; r < 4; r++) { const d = field(...p), g = slope(...p); p = p.map((q, m) => q - g[m] * d * 0.9); }
  cell[at(i, j, k)] = pts.push(p) - 1;
}
const tri = [];
for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) for (let ax = 0; ax < 3; ax++) {
  const o = [i, j, k], q = [...o]; q[ax]++; const a = val[at(...o)], b = val[at(...q)]; if (a < 0 === b < 0) continue;
  const u = [0, 0, 0], v = [0, 0, 0]; u[(ax + 1) % 3] = 1; v[(ax + 2) % 3] = 1;
  const f = (s, t) => cell[at(i - u[0] * s - v[0] * t, j - u[1] * s - v[1] * t, k - u[2] * s - v[2] * t)];
  const Q = [f(0, 0), f(1, 0), f(1, 1), f(0, 1)]; if (a > 0) Q.reverse(); tri.push(Q[0], Q[1], Q[2], Q[0], Q[2], Q[3]);
}
// Skin weights: near a part means moving with its bone.
const V = pts.length, out = Buffer.alloc(8 + V * 18 + tri.length * 2); out.writeUInt32LE(V, 0); out.writeUInt32LE(tri.length, 4); let o = 8;
for (const p of pts) for (const c of p) { out.writeInt16LE(round(c * 16000), o); o += 2; }
const skin = [], normals = [];
for (const p of pts) {
  const N = slope(...p, 0.004); let dark = 0; for (let i = 1; i <= 5; i++) { const h = i * 0.045; dark += (h - max(-0.1, field(p[0] + N[0] * h, p[1] + N[1] * h, p[2] + N[2] * h))) / 2 ** i; }
  normals.push(...N.map(v => round(v * 127)), round(127 * max(0, min(1, 1 - dark * 7))));
  const w = new Float64Array(BONES.length); for (const q of PARTS) w[BONES.indexOf(q.bone)] += exp(-max(0, part(q, ...p) + 0.02) / 0.035);
  const best = [...w.keys()].sort((a, b) => w[b] - w[a]).slice(0, 4), sum = best.reduce((s, b) => s + w[b], 0); let left = 255;
  const ww = best.map((b, i) => { const v = i === 3 ? 0 : round(w[b] / sum * 255); left -= v; return v; }); ww[0] += left; skin.push([best, ww]);
}
for (const v of normals) out.writeInt8(v, o++);
for (const [b] of skin) for (const v of b) out[o++] = v;
for (const [, w] of skin) for (const v of w) out[o++] = v;
for (const t of tri) { out.writeUInt16LE(t, o); o += 2; }
writeFileSync(`../../apps/eggicorn/body${small ? '-small' : ''}.bin`, out);
console.log(V, 'points', tri.length / 3, 'triangles', out.length, 'bytes');
