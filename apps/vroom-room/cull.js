// Only draw what the camera can see. A track is hundreds of metres long, and without this every tree on it was sent to be drawn in every frame.
import * as T from './vendor/three.js';
const M = new T.Matrix4(), N = new T.Matrix4(), V = new T.Vector3(), P = Array.from({ length: 6 }, () => new Float32Array(4));

export class Crowd {
  constructor(root) { this.list = []; this.age = 0; this.x = 1e9; this.y = this.z = this.dx = this.dy = this.dz = 0; root.traverse(o => { if (o.isInstancedMesh && !o.moves && o.count > 2) this.add(o); }); }
  add(im) {
    const g = im.geometry, n = im.count, from = im.instanceMatrix.array.slice(0, n * 16), at = new Float32Array(n * 4); let lo = 1e9, hi = -1e9; g.computeBoundingSphere(); const { center, radius } = g.boundingSphere;
    for (let i = 0; i < n; i++) { M.fromArray(from, i * 16); V.copy(center).applyMatrix4(M); at.set([V.x, V.y, V.z, radius * M.getMaxScaleOnAxis()], i * 4); lo = Math.min(lo, V.x); hi = Math.max(hi, V.x); }
    if (hi - lo < 80) return; im.frustumCulled = false; this.list.push({ im, n, from, tint: im.instanceColor?.array.slice(0, n * 3), at, version: im.instanceMatrix.version, shown: Int32Array.from({ length: n }, (_, i) => i), now: new Int32Array(n), count: n });
  }
  // `reach`: how far away things are still drawn. `at`: the car, whose surroundings always stay because their shadows can fall into view.
  look(camera, at, reach = 1e9, force = false) {
    if (++this.age < 3) return; if (this.age === 3) { this.list = this.list.filter(c => c.im.instanceMatrix.version === c.version); force = true; }     // anything that has moved by now moves all the time
    camera.updateMatrixWorld(); const p = camera.matrixWorld.elements, turned = Math.abs(-p[8] - this.dx) + Math.abs(-p[9] - this.dy) + Math.abs(-p[10] - this.dz);
    if (!force && Math.hypot(p[12] - this.x, p[13] - this.y, p[14] - this.z) < 2.5 && turned < 0.05) return;
    this.x = p[12]; this.y = p[13]; this.z = p[14]; this.dx = -p[8]; this.dy = -p[9]; this.dz = -p[10];
    // The four sides of the view, opened by some metres and a few degrees so nothing pops in before the next look.
    const q = camera.projectionMatrix.elements, wide = 0.88; N.copy(camera.projectionMatrix); N.elements[0] = q[0] * wide; N.elements[5] = q[5] * wide; const e = N.multiply(M.copy(camera.matrixWorld).invert()).elements;
    for (let k = 0; k < 4; k++) { const s = k & 1 ? -1 : 1, r = k >> 1, a = P[k]; for (let j = 0; j < 4; j++) a[j] = e[3 + j * 4] + s * e[r + j * 4]; const l = Math.hypot(a[0], a[1], a[2]); for (let j = 0; j < 4; j++) a[j] /= l; }
    for (const c of this.list) {
      const { im, at: s, now, shown } = c, most = Math.ceil(c.n * (im.share ?? 1)), near = im.castShadow ? 38 : 0; let n = 0, same = true;
      for (let i = 0; i < most; i++) {
        const x = s[i * 4], y = s[i * 4 + 1], z = s[i * 4 + 2], r = s[i * 4 + 3] + 4; let ok = Math.hypot(x - this.x, z - this.z) - r < reach;
        if (ok) for (let k = 0; k < 4; k++) { const a = P[k]; if (a[0] * x + a[1] * y + a[2] * z + a[3] < -r) { ok = false; break; } }
        if (!ok && near && Math.abs(x - at.x) < near + r && Math.abs(z - at.z) < near + r) ok = true;
        if (ok) { if (shown[n] !== i) same = false; now[n++] = i; }
      }
      if (same && n === c.count) continue; c.now = shown; c.shown = now; c.count = im.count = n;
      const m = im.instanceMatrix, d = im.instanceColor; for (let i = 0; i < n; i++) { const k = now[i]; for (let j = 0; j < 16; j++) m.array[i * 16 + j] = c.from[k * 16 + j]; if (d) for (let j = 0; j < 3; j++) d.array[i * 3 + j] = c.tint[k * 3 + j]; }
      for (const b of d ? [m, d] : [m]) { b.clearUpdateRanges(); if (n) { b.addUpdateRange(0, n * b.itemSize); b.needsUpdate = true; } }
    }
  }
}

// Cut long pieces, such as the ground, into stretches that can be left out one by one. They share their corners, so this costs no memory to speak of.
export function slice(root, step = 60) {
  const jobs = []; root.updateMatrixWorld(true);
  root.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.geometry.isInstancedBufferGeometry || !o.frustumCulled || Array.isArray(o.material)) return; const g = o.geometry, n = (g.index || g.attributes.position).count; if (n < 9000) return; g.computeBoundingBox(); if (g.boundingBox.max.x - g.boundingBox.min.x > step * 2.5) jobs.push(o); });
  for (const o of jobs) {
    const g = o.geometry, p = g.attributes.position, idx = g.index, n = (idx || p).count, x0 = g.boundingBox.min.x, bins = [], I = i => (idx ? idx.getX(i) : i);
    for (let i = 0; i < n; i += 3) { const a = I(i), b = I(i + 1), c = I(i + 2), k = Math.floor(((p.getX(a) + p.getX(b) + p.getX(c)) / 3 - x0) / step); (bins[k] ||= []).push(a, b, c); }
    for (const list of bins) {
      if (!list) continue; const q = new T.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(list);
      const lo = new T.Vector3(1e9, 1e9, 1e9), hi = new T.Vector3(-1e9, -1e9, -1e9); for (const i of list) { V.fromBufferAttribute(p, i); lo.min(V); hi.max(V); } q.computeBoundingSphere(); q.boundingSphere.center.copy(lo).add(hi).multiplyScalar(0.5); q.boundingSphere.radius = lo.distanceTo(hi) / 2;
      const m = new T.Mesh(q, o.material); m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.renderOrder = o.renderOrder; o.add(m);
    }
    g.setDrawRange(0, 0); o.castShadow = false;
  }
}

// The plain look for weaker phones and tablets: the same colours and pictures, lit simply and with nothing reflected in them.
const SAME = ['map', 'bumpMap', 'bumpScale', 'vertexColors', 'emissive', 'emissiveMap', 'emissiveIntensity', 'side', 'alphaTest', 'transparent', 'opacity', 'depthWrite', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits', 'blending', 'fog'];
export function plain(root, on) {
  root.traverse(o => {
    const m = o.material; if (!m || Array.isArray(m)) return;
    if (!on) { if (m.full) o.material = m.full; return; }
    if (!m.isMeshStandardMaterial) return;
    if (!m.lite) {
      const q = m.lite = new T.MeshLambertMaterial({ color: m.color }); for (const k of SAME) if (m[k] !== undefined && m[k] !== null) q[k] = m[k]; q.full = m; q.shared = m.shared; q.defines = { PLAIN: '' };
      if (Object.hasOwn(m, 'onBeforeCompile')) q.onBeforeCompile = m.onBeforeCompile; const key = m.customProgramCacheKey(); q.customProgramCacheKey = () => 'plain' + key;
    }
    m.lite.color = m.color; o.material = m.lite;
  });
}
