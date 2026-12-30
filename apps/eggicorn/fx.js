// Hearts, stars, sparkles, bubbles and sleepy letters: one small picture sheet, drawn once a frame. And the rainbow ribbon.
import { BufferAttribute, BufferGeometry, CanvasTexture, Color, DynamicDrawUsage, Mesh, Points, ShaderMaterial, SRGBColorSpace, Vector3 } from './vendor/three.js';
import { heartShape, starShape } from './shapes.js';
const MAX = 220, KINDS = ['heart', 'star', 'spark', 'bubble', 'zed', 'note', 'puff', 'crumb'];
function sheet() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.lineJoin = 'round'; const cell = (i, f) => { g.save(); g.translate(i % 4 * 128 + 64, (i >> 2) * 128 + 64); f(); g.restore(); };
  const shape = (s, k) => { const p = s.getPoints(8); g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q.x * k, -q.y * k)); g.closePath(); }, fat = () => { g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = 12; g.stroke(); g.fill(); g.globalAlpha = 0.28; g.fillStyle = '#000'; };
  cell(0, () => { shape(heartShape(1), 40); fat(); }); cell(1, () => { shape(starShape(1), 48); fat(); }); cell(2, () => { const r = g.createRadialGradient(0, 0, 0, 0, 0, 60); r.addColorStop(0, '#fff'); r.addColorStop(0.18, 'rgba(255,255,255,.75)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? 11 : 60; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill(); });
  cell(3, () => { const r = g.createRadialGradient(0, 0, 30, 0, 0, 58); r.addColorStop(0, 'rgba(255,255,255,.04)'); r.addColorStop(0.75, 'rgba(255,255,255,.22)'); r.addColorStop(0.95, 'rgba(255,255,255,.85)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.beginPath(); g.arc(0, 0, 58, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(-22, -26, 14, 8, -0.8, 0, 7); g.fill(); g.beginPath(); g.arc(26, 26, 5, 0, 7); g.fill(); });
  cell(4, () => { g.strokeStyle = '#fff'; g.lineWidth = 17; g.lineCap = 'round'; g.beginPath(); g.moveTo(-26, -30); g.lineTo(26, -30); g.lineTo(-26, 30); g.lineTo(26, 30); g.stroke(); });
  cell(5, () => { g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.ellipse(-14, 30, 19, 14, -0.3, 0, 7); g.fill(); g.beginPath(); g.moveTo(3, 28); g.lineTo(3, -40); g.quadraticCurveTo(10, -18, 30, -12); g.stroke(); });
  cell(6, () => { const r = g.createRadialGradient(0, 0, 0, 0, 0, 60); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(-64, -64, 128, 128); }); cell(7, () => { g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 40, 0, 7); g.fill(); });
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.flipY = false; return t;
}
export class Fx {
  constructor(scene) {
    this.list = []; const g = this.geo = new BufferGeometry(); this.p = new Float32Array(MAX * 3); this.c = new Float32Array(MAX * 4); this.d = new Float32Array(MAX * 3);
    for (const [k, a, n] of [['position', this.p, 3], ['col', this.c, 4], ['dat', this.d, 3]]) g.setAttribute(k, new BufferAttribute(a, n).setUsage(DynamicDrawUsage));
    this.mat = new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: sheet() }, px: { value: 600 } }, vertexShader: 'attribute vec4 col; attribute vec3 dat; uniform float px; varying vec4 vC; varying vec2 vD; void main() { vC = col; vD = dat.yz; vec4 m = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = dat.x * px / -m.z; }', fragmentShader: 'uniform sampler2D map; varying vec4 vC; varying vec2 vD; void main() { vec2 q = gl_PointCoord - 0.5; float c = cos(vD.y), s = sin(vD.y); q = vec2(q.x * c - q.y * s, q.x * s + q.y * c) + 0.5; if (min(q.x, q.y) < 0.02 || max(q.x, q.y) > 0.98) discard; vec4 t = texture2D(map, (vec2(mod(vD.x, 4.0), floor(vD.x / 4.0)) + q) / vec2(4.0, 2.0)); gl_FragColor = vec4(vC.rgb * (0.72 + 0.28 * t.r), t.a * vC.a); \n#include <colorspace_fragment>\n }' });
    this.mesh = new Points(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; scene.add(this.mesh);
  }
  add(kind, at, o = {}) { if (this.list.length >= MAX) this.list.shift(); const q = { kind: KINDS.indexOf(kind), at: at.clone(), v: o.v ? o.v.clone() : new Vector3((Math.random() - 0.5) * 0.7, 0.7 + Math.random() * 0.6, (Math.random() - 0.5) * 0.4), size: o.size ?? 0.14, life: o.life ?? 1.3, age: 0, g: o.g ?? 0, drag: o.drag ?? 1.2, spin: o.spin ?? 0, turn: o.turn ?? (Math.random() - 0.5) * 0.6, color: new Color(o.color ?? '#ff6fa5'), alpha: o.alpha ?? 1, sway: o.sway ?? 0, id: o.id }; this.list.push(q); return q; }
  burst(kind, at, n, o = {}) { const s = o.speed ?? 1.6; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, u = Math.random() * 0.9 + 0.1; this.add(kind, at, { ...o, color: Array.isArray(o.color) ? o.color[i % o.color.length] : o.color, size: (o.size ?? 0.12) * (0.7 + Math.random() * 0.6), v: new Vector3(Math.cos(a) * u * s, (Math.random() * 0.9 + 0.35) * s, Math.sin(a) * u * s * 0.6), g: o.g ?? -3, spin: (Math.random() - 0.5) * 6, life: (o.life ?? 1) * (0.7 + Math.random() * 0.5) }); } }
  update(dt, h, fov) {
    this.mat.uniforms.px.value = h / 2 / Math.tan(fov * Math.PI / 360); const L = this.list; let n = 0;
    for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; q.age += dt; if (q.age > q.life) { q.end?.(q); L.splice(i, 1); } }
    for (const q of L) { const k = Math.exp(-q.drag * dt); q.v.multiplyScalar(k); q.v.y += q.g * dt; q.at.addScaledVector(q.v, dt); if (q.sway) q.at.x += Math.sin(q.age * 3 + q.turn * 9) * q.sway * dt; q.turn += q.spin * dt; const t = q.age / q.life, pop = Math.min(1, q.age * 9); this.p.set([q.at.x, q.at.y, q.at.z], n * 3); this.c.set([q.color.r, q.color.g, q.color.b, q.alpha * Math.min(1, (1 - t) * 3.5)], n * 4); this.d.set([q.size * pop * (1 + 0.15 * Math.sin(Math.min(3.14, q.age * 12))), q.kind, q.turn], n * 3); n++; }
    this.geo.setDrawRange(0, n); for (const k of ['position', 'col', 'dat']) this.geo.attributes[k].needsUpdate = true; this.mesh.visible = n > 0;
  }
}
// A ribbon that trails behind a stick.
export class Ribbon {
  constructor(scene, colours) {
    const n = this.n = 30, m = colours.length; this.pts = Array.from({ length: n }, () => new Vector3()); const v = n * m * 2, col = new Float32Array(v * 3), idx = []; this.pos = new Float32Array(v * 3); this.m = m;
    for (let j = 0; j < m; j++) { const c = new Color(colours[j]); for (let i = 0; i < n; i++) { const a = (j * n + i) * 2; c.toArray(col, a * 3); c.toArray(col, a * 3 + 3); if (i < n - 1) idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = this.geo = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(this.pos, 3).setUsage(DynamicDrawUsage)); g.setAttribute('color', new BufferAttribute(col, 3)); g.setIndex(idx);
    this.mesh = new Mesh(g, new ShaderMaterial({ side: 2, vertexColors: true, vertexShader: 'varying vec3 c; void main() { c = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec3 c; void main() { gl_FragColor = vec4(c * (gl_FrontFacing ? 1.0 : 0.82), 1.0); \n#include <colorspace_fragment>\n }' })); this.mesh.frustumCulled = false; this.mesh.visible = false; scene.add(this.mesh);
  }
  start(p) { this.pts.forEach(q => q.copy(p)); this.mesh.visible = true; }
  update(p, dt, t) {
    const P = this.pts, d = new Vector3(), up = new Vector3(), seg = 0.075; P[0].copy(p); for (let i = 1; i < this.n; i++) { P[i].y -= dt * 0.35; P[i].x += Math.sin(t * 4 - i * 0.5) * dt * 0.10; d.subVectors(P[i], P[i - 1]); const l = d.length(); if (l > seg) P[i].copy(P[i - 1]).addScaledVector(d, seg / l); if (P[i].y < 0.04) P[i].y = 0.04; }
    for (let i = 0; i < this.n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(this.n - 1, i + 1)]; d.subVectors(b, a); up.set(-d.y, d.x, 0.35 * Math.abs(d.x) + 0.02); up.normalize(); if (this.last && up.dot(this.last) < 0) up.negate(); (this.last ??= new Vector3()).copy(up); const w = 0.17 * Math.min(1, (this.n - i) / 5) * Math.min(1, 0.4 + i / 4); for (let j = 0; j < this.m; j++) for (let s = 0; s < 2; s++) { const f = ((j + s) / this.m - 0.5) * w, k = ((j * this.n + i) * 2 + s) * 3; this.pos[k] = P[i].x + up.x * f; this.pos[k + 1] = P[i].y + up.y * f; this.pos[k + 2] = P[i].z + up.z * f; } } this.last = null; this.geo.attributes.position.needsUpdate = true;
  }
}
