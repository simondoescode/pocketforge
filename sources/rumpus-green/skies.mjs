// Makes apps/rumpus-green/skies.bin: one real sky or room for each place (HDRI), 128 x 64 as RGBE. They light the course, see light.js.
//   HD=/dir node skies.mjs     /dir has `npm i three@0.187 @pmndrs/assets@1.7.0` done in it.
// All of them are photographs from Poly Haven (CC0), as packed by @pmndrs/assets. Each is turned so its brightest part is in the middle (+x).
import { readFileSync, writeFileSync } from 'node:fs'; import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url';
const dir = process.env.HD, { EXRLoader } = await import(join(dir, 'node_modules/three/examples/jsm/loaders/EXRLoader.js')), W = 128, H = 64, CAP = 12;
export const SKIES = ['sunset', 'apartment', 'dawn', 'night', 'studio', 'forest', 'lobby', 'city', 'park', 'warehouse'];      // the places in their order; the night sky is also the one after dark
const half = h => { const s = h >> 15 ? -1 : 1, e = h >> 10 & 31, m = h & 1023; return s * (e ? (e === 31 ? 65504 : 2 ** (e - 15) * (1 + m / 1024)) : m * 2 ** -24); }, out = [];
for (const name of SKIES) {
  const text = readFileSync(join(dir, `node_modules/@pmndrs/assets/hdri/${name}.exr.js`), 'utf8'), b = Buffer.from(text.match(/base64,([^"'`]+)/)[1], 'base64'), { width: w, height: h, data } = new EXRLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), n = data.length / w / h;
  const at = (x, y, k) => { const v = data[(y * w + (x + w) % w) * n + k], q = data instanceof Uint16Array ? half(v) : v; return q > 0 ? q : 0; };
  let best = 0, mid = 0; for (let x = 0; x < w; x++) { let s = 0; for (let d = -12; d <= 12; d++) for (let y = h / 2; y < h; y += 4) s += Math.min(CAP, at(x + d, y, 0) + at(x + d, y, 1)); if (s > best) { best = s; mid = x; } }
  const k = w / W, img = new Float32Array(W * H * 3), all = [0, 0, 0]; let room = 0;
  for (let y = 0; y < H; y++) { const part = Math.sin((y + 0.5) / H * Math.PI); for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) { let s = 0; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) s += Math.min(CAP, at(x * k + i + mid - w / 2, y * k + j, c)); img[(y * W + x) * 3 + c] = s / k / k; if (y >= H / 2) { all[c] += s / k / k * part; room += part / 3; } } }
  const norm = 3 * room / (all[0] + all[1] + all[2]), px = Buffer.alloc(W * H * 4);                // the upper half averages 1
  for (let i = 0; i < W * H; i++) { const c = [0, 1, 2].map(q => img[i * 3 + q] * norm), m = Math.max(...c); if (m < 1e-6) continue; const e = Math.ceil(Math.log2(m) + 1e-6), f = 255 / 2 ** e; for (let q = 0; q < 3; q++) px[i * 4 + q] = Math.min(255, Math.round(c[q] * f)); px[i * 4 + 3] = e + 128; }
  console.log(name.padEnd(10), w, h, 'colour overhead', all.map(v => (v * norm / room).toFixed(2)).join(' ')); out.push(px);
}
const file = join(dirname(fileURLToPath(import.meta.url)), '../../apps/rumpus-green/skies.bin'); writeFileSync(file, Buffer.concat(out)); console.log(file, out.length * W * H * 4, 'bytes');
