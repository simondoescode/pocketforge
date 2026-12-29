// Makes apps/gumball/skies.bin: two real skies (HDRI) that light the game, golden hour and night, 256 x 128 as RGBE.
//   HD=/dir node skies.mjs     /dir has `npm i three@0.187 @pmndrs/assets@1.7.0` done in it.
// Both photographs are from Poly Haven (CC0): "Venice Sunset" and "Dikhololo Night". Each is turned so its brightest part is in the middle (+x).
import { readFileSync, writeFileSync } from 'node:fs'; import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url';
const dir = process.env.HD, { EXRLoader } = await import(join(dir, 'node_modules/three/examples/jsm/loaders/EXRLoader.js')), W = 256, H = 128, CAP = [14, 6];
const half = h => { const s = h >> 15 ? -1 : 1, e = h >> 10 & 31, m = h & 1023; return s * (e ? (e === 31 ? 65504 : 2 ** (e - 15) * (1 + m / 1024)) : m * 2 ** -24); }, out = [];
for (const [no, name] of ['sunset', 'night'].entries()) {
  const text = readFileSync(join(dir, `node_modules/@pmndrs/assets/hdri/${name}.exr.js`), 'utf8'), b = Buffer.from(text.match(/base64,([^"'`]+)/)[1], 'base64'), { width: w, height: h, data } = new EXRLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), n = data.length / w / h, at = (x, y, k) => { const v = data[(y * w + (x + w) % w) * n + k]; return Math.max(0, data instanceof Uint16Array ? half(v) : v); };
  let best = 0, mid = 0; for (let x = 0; x < w; x++) { let s = 0; for (let d = -12; d <= 12; d++) for (let y = h / 2; y < h * 0.75; y += 4) s += Math.min(CAP[no], at(x + d, y, 0) + at(x + d, y, 1)); if (s > best) { best = s; mid = x; } }
  const px = new Uint8Array(W * H * 4), k = w / W, all = [0, 0, 0]; let sum = 0; const img = new Float32Array(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) { let s = 0; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) s += Math.min(CAP[no], at(x * k + i + mid - w / 2, y * k + j, c)); img[(y * W + x) * 3 + c] = s / k / k; if (y >= H / 2) { all[c] += s / k / k * Math.sin((y + 0.5) / H * Math.PI); } }
  for (const v of all) sum += v; const norm = 1 / (sum / 3 / (W * H / 2 * 0.64));   // the upper half averages 1
  for (let i = 0; i < W * H; i++) { const c = [0, 1, 2].map(q => img[i * 3 + q] * norm), m = Math.max(...c); if (m < 1e-6) continue; const e = Math.ceil(Math.log2(m) + 1e-6), f = 255 / 2 ** e; for (let q = 0; q < 3; q++) px[i * 4 + q] = Math.min(255, Math.round(c[q] * f)); px[i * 4 + 3] = e + 128; }
  console.log(name, w, h, 'brightest column', mid, 'mean', all.map(v => (v * norm / (W * H / 2 * 0.64)).toFixed(2))); out.push(Buffer.from(px));
}
const file = join(dirname(fileURLToPath(import.meta.url)), '../../apps/gumball/skies.bin'); writeFileSync(file, Buffer.concat(out)); console.log(file, out.length * W * H * 4, 'bytes');
