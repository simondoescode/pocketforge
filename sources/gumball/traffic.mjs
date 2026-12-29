// Makes traffic.bin: Vroom Room's cars, thinned from about 65,000 triangles to about 6,500 (close), 2,600 (near) and 800 (far) each, so that a road full of them draws quickly.
//   npm i meshoptimizer --no-save   then   node traffic.mjs        (needs playwright, and the repo served on port 4173)
import { createRequire } from 'node:module'; import { writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
const require = createRequire(process.env.MO ? process.env.MO + '/' : import.meta.url), { MeshoptSimplifier: S } = await import(process.env.MO ? process.env.MO + '/node_modules/meshoptimizer/index.js' : 'meshoptimizer'), { chromium } = createRequire(import.meta.url)(process.env.PW || 'playwright');
const IDS = ['pip', 'blaze', 'button', 'sprinkles', 'scoop', 'jukebox', 'nightfall', 'birdie', 'chomp', 'apex', 'mayfair', 'prowler'], SIZES = [6500, 2600, 800];
const b = await chromium.launch(), p = await b.newPage(); await p.route('**/blank', r => r.fulfill({ contentType: 'text/html', body: '<p>' })); await p.goto('http://127.0.0.1:4173/blank');
const raw = []; for (const id of IDS) { const [text] = await p.evaluate(async ids => {
  const { makeCar } = await import('/apps/gumball/cars.js'), T = await import('/apps/gumball/vendor/three.js'), out = [];
  for (const id of ids) {
    const g = makeCar(id, '#ff00ff'); g.updateMatrixWorld(true); const pos = [], nor = [], col = [], N = new T.Matrix4(), v = new T.Vector3();
    const skip = new Set([g.under, g.neon, ...(g.beams || []), ...g.wheels.map(w => w.brake)]);
    g.traverse(o => { if (!o.geometry || skip.has(o) || o.material.opacity === 0 || o.material.roughness === 0.75) return; const a = o.geometry.attributes, ix = o.geometry.index, n = ix ? ix.count : a.position.count; if (!a.color) return; N.copy(o.matrixWorld); const flip = N.determinant() < 0; for (let t = 0; t < n; t += 3) for (const k of flip ? [0, 2, 1] : [0, 1, 2]) { const i = ix ? ix.getX(t + k) : t + k; v.fromBufferAttribute(a.position, i).applyMatrix4(N); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, i).transformDirection(N); nor.push(v.x, v.y, v.z); col.push(a.color.getX(i), a.color.getY(i), a.color.getZ(i)); } });
    const all = new Float32Array(pos.length * 3); all.set(pos); all.set(nor, pos.length); all.set(col, pos.length * 2); const bytes = new Uint8Array(all.buffer); let t = ''; for (let i = 0; i < bytes.length; i += 32768) t += String.fromCharCode(...bytes.subarray(i, i + 32768)); out.push(btoa(t)); g.free();
  } return out;
}, [id]); const u = Buffer.from(text, 'base64'), all = new Float32Array(u.buffer.slice(u.byteOffset, u.byteOffset + u.length)), n = all.length / 3; raw.push({ pos: all.subarray(0, n), nor: all.subarray(n, n * 2), col: all.subarray(n * 2) }); }
await b.close(); await S.ready;
const parts = [], head = [];
for (const [c, { pos, nor, col }] of raw.entries()) {
  // join corners that are the same, so the thinning can work across them
  const map = new Map(), P = [], A = [], idx = []; for (let i = 0; i < pos.length; i += 3) { const paint = col[i] > 0.6 && col[i + 1] < 0.12 && col[i + 2] > 0.6, C = paint ? [1, 1, 1] : [col[i], col[i + 1], col[i + 2]], key = [...pos.slice(i, i + 3).map(v => Math.round(v * 2000)), ...nor.slice(i, i + 3).map(v => Math.round(v * 0.8)), ...C.map(v => Math.round(v * 60)), +paint].join(); let k = map.get(key); if (k === undefined) { map.set(key, k = P.length / 3); P.push(pos[i], pos[i + 1], pos[i + 2]); A.push(0, 0, 0, ...C, +paint); } for (let q = 0; q < 3; q++) A[k * 7 + q] += nor[i + q]; idx.push(k); }
  for (let i = 0; i < A.length; i += 7) { const l = Math.hypot(A[i], A[i + 1], A[i + 2]) || 1; A[i] /= l; A[i + 1] /= l; A[i + 2] /= l; }
  for (const size of SIZES) {
    const pf = new Float32Array(P), af = new Float32Array(A), far = size < 1000; let [ix, err] = S.simplifyWithAttributes(new Uint32Array(idx), pf, 3, af, 7, far ? [0.02, 0.02, 0.02, 0.3, 0.3, 0.3, 0.4] : [0.05, 0.05, 0.05, 0.3, 0.3, 0.3, 0.5], null, size * 3, 1, ['Prune', 'Permissive']);
    if (ix.length > size * 6) [ix, err] = S.simplifySloppy(ix, pf, 3, null, size * 3, 1);
    const use = new Map(), list = []; for (const i of ix) if (!use.has(i)) { use.set(i, use.size); list.push(i); } const n = list.length, vb = new DataView(new ArrayBuffer(n * 14));
    list.forEach((i, k) => { for (let q = 0; q < 3; q++) { vb.setInt16(k * 14 + q * 2, Math.round(P[i * 3 + q] * 8000), true); vb.setInt8(k * 14 + 6 + q, Math.round(A[i * 7 + q] * 127)); vb.setUint8(k * 14 + 9 + q, Math.round(Math.sqrt(A[i * 7 + 3 + q]) * 255)); } vb.setUint8(k * 14 + 12, A[i * 7 + 6] ? 255 : 0); });
    const ib = new Uint16Array(ix.length); ix.forEach((i, k) => ib[k] = use.get(i)); parts.push(Buffer.from(vb.buffer), Buffer.from(ib.buffer)); head.push(n, ix.length); console.log(IDS[c], size, '->', ix.length / 3, 'triangles,', n, 'corners, error', err.toFixed(4));
  }
}
const h = new Uint32Array([IDS.length, SIZES.length, ...head]); writeFileSync(fileURLToPath(new URL('../../apps/gumball/traffic.bin', import.meta.url)), Buffer.concat([Buffer.from(h.buffer), ...parts]));
