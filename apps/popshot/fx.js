// Flash, smoke, dust, blood, bullet holes and spent casings. Everything here is drawn in a handful of calls.
import * as T from './vendor/three.js';

const art = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
const R = (a, b) => a + Math.random() * (b - a);

function flashArt() {
  return art(256, (x, n) => {
    x.translate(n / 2, n / 2); x.globalCompositeOperation = 'lighter';
    let g = x.createRadialGradient(0, 0, 0, 0, 0, 92); g.addColorStop(0, 'rgba(255,250,225,1)'); g.addColorStop(.14, 'rgba(255,215,130,.7)'); g.addColorStop(.3, 'rgba(255,165,70,.28)'); g.addColorStop(.5, 'rgba(255,130,40,.09)'); g.addColorStop(.75, 'rgba(255,110,20,.02)'); g.addColorStop(1, 'rgba(255,110,20,0)'); x.fillStyle = g; x.fillRect(-128, -128, 256, 256);
    for (let i = 0; i < 15; i++) {
      const a = i / 15 * 6.283 + R(-.2, .2), l = i % 5 ? R(45, 85) : R(100, 126), w = R(5, 12);
      g = x.createLinearGradient(0, 0, Math.cos(a) * l, Math.sin(a) * l); g.addColorStop(0, 'rgba(255,240,200,.9)'); g.addColorStop(.4, 'rgba(255,170,60,.45)'); g.addColorStop(1, 'rgba(255,90,10,0)'); x.fillStyle = g;
      x.beginPath(); x.moveTo(Math.cos(a + 1.57) * w, Math.sin(a + 1.57) * w); x.lineTo(Math.cos(a) * l, Math.sin(a) * l); x.lineTo(Math.cos(a - 1.57) * w, Math.sin(a - 1.57) * w); x.fill();
    }
  });
}
const holeArt = () => art(128, (x, n) => {
  x.translate(64, 64);
  for (let i = 0; i < 26; i++) { const a = R(0, 6.28), r = R(12, 40); x.fillStyle = `rgba(${170 + R(-20, 30) | 0},165,155,${R(.1, .4)})`; x.beginPath(); x.ellipse(Math.cos(a) * r * .6, Math.sin(a) * r * .6, R(4, 12), R(3, 7), a, 0, 7); x.fill(); }
  x.strokeStyle = 'rgba(20,18,16,.55)'; for (let i = 0; i < 9; i++) { const a = R(0, 6.28); x.lineWidth = R(.8, 2); x.beginPath(); x.moveTo(Math.cos(a) * 10, Math.sin(a) * 10); x.lineTo(Math.cos(a + .2) * R(20, 30), Math.sin(a + .2) * R(20, 30)); x.lineTo(Math.cos(a) * R(34, 52), Math.sin(a) * R(34, 52)); x.stroke(); }
  const g = x.createRadialGradient(0, 0, 3, 0, 0, 17); g.addColorStop(0, 'rgba(4,4,4,1)'); g.addColorStop(.6, 'rgba(16,14,12,.95)'); g.addColorStop(1, 'rgba(40,36,30,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 18, 0, 7); x.fill();
});
const bloodArt = () => art(256, (x, n) => {
  x.translate(128, 128); x.fillStyle = 'rgba(74,5,5,.95)';
  for (let i = 0; i < 34; i++) { const a = R(0, 6.28), r = R(0, 34); x.beginPath(); x.ellipse(Math.cos(a) * r, Math.sin(a) * r, R(6, 24), R(5, 16), a, 0, 7); x.fill(); }
  for (let i = 0; i < 90; i++) { const a = R(0, 6.28), r = 30 + Math.random() ** 1.7 * 92, s = R(.8, 6) * (1.2 - r / 130); if (s <= 0) continue; x.fillStyle = `rgba(${R(60, 96) | 0},5,5,${R(.6, .95)})`; x.beginPath(); x.ellipse(Math.cos(a) * r, Math.sin(a) * r, s * R(1.2, 3.4), s, a, 0, 7); x.fill(); }
});

/** Round soft dots that face the camera. */
class Motes {
  constructor(scene, n, add) {
    this.n = n; this.i = 0; this.live = [];
    const g = this.g = new T.BufferGeometry(); this.pos = new Float32Array(n * 3); this.col = new Float32Array(n * 4); this.size = new Float32Array(n);
    this.d = Array.from({ length: n }, () => ({ life: 0 }));
    for (const [k, a, s] of [['position', this.pos, 3], ['tone', this.col, 4], ['size', this.size, 1]]) { const b = new T.BufferAttribute(a, s); b.setUsage(T.DynamicDrawUsage); g.setAttribute(k, b); }
    this.m = new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: add ? T.AdditiveBlending : 1, uniforms: { h: { value: 600 } },
      vertexShader: 'attribute vec4 tone; attribute float size; uniform float h; varying vec4 c; void main(){ c = tone; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = min(size * h / max(.05, -p.z), 400.); }',
      fragmentShader: `varying vec4 c; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q); if (r > 1. || c.a < .004) discard; float a = 1. - r; gl_FragColor = vec4(c.rgb, c.a * ${add ? 'a * a' : 'smoothstep(0., 1., a)'}); #include <colorspace_fragment>\n }`.replace('; #include', ';\n#include'),
    });
    const p = new T.Points(g, this.m); p.frustumCulled = false; p.renderOrder = 4; scene.add(p);
  }
  add(p, v, o) { const d = this.d[this.i]; Object.assign(d, { x: p.x, y: p.y, z: p.z, vx: v.x, vy: v.y, vz: v.z, life: o.life, full: o.life, s0: o.s0, s1: o.s1 ?? o.s0, a: o.a ?? 1, g: o.g ?? 0, drag: o.drag ?? 0, c: o.c, floor: o.floor }); this.i = (this.i + 1) % this.n; }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      const d = this.d[i]; if (d.life <= 0) { this.col[i * 4 + 3] = 0; continue; }
      d.life -= dt; const k = Math.exp(-d.drag * dt); d.vx *= k; d.vz *= k; d.vy = d.vy * k - d.g * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
      if (d.floor && d.y < .01) { d.y = .01; d.vx = d.vy = d.vz = 0; }
      const t = 1 - d.life / d.full; this.pos.set([d.x, d.y, d.z], i * 3); this.col.set([...d.c, d.a * (1 - t) * Math.min(1, t * 14 + .4)], i * 4); this.size[i] = d.s0 + (d.s1 - d.s0) * Math.sqrt(t);
    }
    for (const k of ['position', 'tone', 'size']) this.g.attributes[k].needsUpdate = true;
  }
}
/** Flat marks on surfaces. The oldest is reused. */
class Marks {
  /** Takes away the marks inside a box, when what they were on has gone. */
  clear(lo, hi) { const e = this.m.instanceMatrix.array; this.o.scale.setScalar(0); this.o.updateMatrix(); let any = false; for (let i = 0; i < this.n; i++) { const q = i * 16 + 12; if (e[i * 16 + 15] && lo.every((v, k) => e[q + k] >= v) && hi.every((v, k) => e[q + k] <= v)) { this.m.setMatrixAt(i, this.o.matrix); any = true; } } if (any) this.m.instanceMatrix.needsUpdate = true; }
  wipe() { this.o.scale.setScalar(0); this.o.updateMatrix(); for (let i = 0; i < this.n; i++) this.m.setMatrixAt(i, this.o.matrix); this.born = []; this.m.instanceMatrix.needsUpdate = true; }
  constructor(scene, map, n, fade) {
    this.m = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), n);
    this.n = n; this.i = 0; this.fade = fade; this.born = []; this.o = new T.Object3D(); this.o.scale.setScalar(0); this.o.updateMatrix(); this.c = new T.Color(1, 1, 1);
    for (let i = 0; i < n; i++) { this.m.setMatrixAt(i, this.o.matrix); this.m.setColorAt(i, this.c); }
    this.m.frustumCulled = false; this.m.renderOrder = 2; scene.add(this.m);
  }
  add(p, n, size, light = 1) {
    const o = this.o; o.position.copy(p).addScaledVector(n, .004 + Math.random() * .002); o.lookAt(p.x + n.x, p.y + n.y, p.z + n.z); o.rotateZ(R(0, 6.28)); o.scale.setScalar(size); o.updateMatrix();
    this.m.setMatrixAt(this.i, o.matrix); this.m.setColorAt(this.i, this.c.setScalar(light)); this.born[this.i] = { t: performance.now() / 1000, m: o.matrix.clone() };
    this.m.instanceMatrix.needsUpdate = this.m.instanceColor.needsUpdate = true; this.i = (this.i + 1) % this.n;
  }
  update() {
    if (!this.fade) return; const now = performance.now() / 1000; let any = false;
    this.born.forEach((b, i) => { if (!b) return; const a = now - b.t; if (a > this.fade) { const k = 1 - (a - this.fade) / 1.5; this.o.matrix.copy(b.m).scale(new T.Vector3().setScalar(Math.max(0, k))); this.m.setMatrixAt(i, this.o.matrix); any = true; if (k <= 0) this.born[i] = null; } });
    if (any) this.m.instanceMatrix.needsUpdate = true;
  }
}

export class Effects {
  constructor(scene, gunScene, onCasing) {
    this.scene = scene; this.dust = new Motes(scene, 260, false); this.spark = new Motes(scene, 160, true); this.onCasing = onCasing;
    this.holes = new Marks(scene, holeArt(), 90, 0); this.blood = new Marks(scene, bloodArt(), 40, 15);
    this.light = new T.PointLight(0xffb060, 0, 15, 1.7); scene.add(this.light);
    this.gunLight = new T.PointLight(0xffb866, 0, 3, 1.5); gunScene.add(this.gunLight);
    const fm = new T.MeshBasicMaterial({ map: flashArt(), transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false });
    this.flash = new T.Group(); this.flash.visible = false;
    const f = new T.Mesh(new T.PlaneGeometry(.26, .26), fm), a = new T.Mesh(new T.PlaneGeometry(.34, .13), fm), b = a.clone(); a.rotation.y = Math.PI / 2; b.rotation.set(0, Math.PI / 2, Math.PI / 2, 'ZYX'); a.position.z = b.position.z = -.09;
    this.flash.add(f, a, b);
    this.far = new T.Mesh(new T.PlaneGeometry(.7, .7), fm.clone()); this.far.visible = false; scene.add(this.far);
    const cg = new T.CylinderGeometry(.0052, .0052, .045, 8);
    this.cases = new T.InstancedMesh(cg, new T.MeshStandardMaterial({ color: 0xd89a34, metalness: .75, roughness: .3, emissive: 0x3a2408 }), 28); this.cases.frustumCulled = false; scene.add(this.cases);
    this.shells = Array.from({ length: 28 }, () => ({ on: false })); this.ci = 0; this.o = new T.Object3D(); this.o.scale.setScalar(0); this.o.updateMatrix(); for (let i = 0; i < 28; i++) this.cases.setMatrixAt(i, this.o.matrix);
    this.t = 0; this.tone = new T.Color(1, 1, 1); for (let i = 0; i < 28; i++) this.cases.setColorAt(i, this.tone);
  }
  /** In the full look a flash is far brighter than white, so it glows. */
  bright(k) { this.flash.children[0].material.color.setScalar(k); this.far.material.color.setScalar(k); }
  /** A streak of light along a shot's path. */
  tracer(a, b, c) {
    this.streaks ||= Array.from({ length: 6 }, () => { const m = new T.Mesh(new T.CylinderGeometry(.022, .008, 1, 6, 1, true).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false })); m.visible = false; m.frustumCulled = false; this.scene.add(m); return { m, t: 9 }; });
    const s = this.streaks[this.si = ((this.si || 0) + 1) % 6], far = a.distanceTo(b); if (far < 2.5) return; Object.assign(s, { a: a.clone(), d: b.clone().sub(a).normalize(), far, t: 0 }); s.m.material.color.setRGB(...c).multiplyScalar(4); s.m.lookAt(0, 0, 0); s.m.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), s.d); s.m.visible = true; this.fly(0);
  }
  fly(dt) { for (const s of this.streaks || []) { if (!s.m.visible) continue; s.t += dt; const head = 1.5 + s.t * 130, len = Math.min(5, s.far * .5), x1 = Math.min(s.far, head + len), x0 = Math.min(s.far, head); if (x1 - x0 < .05) { s.m.visible = false; continue; } s.m.position.copy(s.a).addScaledVector(s.d, (x0 + x1) / 2); s.m.scale.set(1, 1, x1 - x0); } }
  /** Where the laser lands. Nothing to show when p is missing. */
  spot(p, n, c, far) { if (!this.red) { this.red = new T.Mesh(new T.CircleGeometry(1, 16), new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false, side: T.DoubleSide })); this.red.frustumCulled = false; this.red.renderOrder = 5; this.scene.add(this.red); } this.red.visible = !!p; if (!p) return; this.red.position.copy(p).addScaledVector(n, .012); this.red.lookAt(this.red.position.x + n.x, this.red.position.y + n.y, this.red.position.z + n.z); this.red.scale.setScalar(.008 + far * .0016); this.red.material.color.setRGB(...c).multiplyScalar(3); }
  wipe() { this.holes.wipe(); this.blood.wipe(); }
  /** Our own shot: p is the muzzle in the world. */
  shoot(p, d, full, quiet) {
    this.t = .034; this.flash.visible = !quiet; this.flash.rotation.z = R(0, 6.28); this.flash.scale.setScalar(R(.8, 1.15) * (full ? 1.25 : 1)); this.light.position.copy(p); const k = this.soft ? .15 : 1; this.light.intensity = quiet ? 0 : (full ? 17 : 13) * k; this.gunLight.intensity = quiet ? 0 : (full ? 2.6 : 2) * k; if (this.soft) this.flash.scale.multiplyScalar(.5);
    for (let i = 0; i < 3; i++) this.dust.add(p, new T.Vector3(d.x * R(.6, 2.4) + R(-.2, .2), R(.15, .5), d.z * R(.6, 2.4) + R(-.2, .2)), { life: R(.35, .75), s0: .05, s1: R(.3, .5), a: .1, drag: 3, c: [.42, .41, .4] });
  }
  enemy(p, eye) { this.far.position.copy(p); this.far.lookAt(eye); this.far.rotation.z = R(0, 6); this.far.visible = true; this.ft = .045; this.light.position.copy(p); this.far.scale.setScalar(this.soft ? .5 : 1); this.light.intensity = this.soft ? 1.4 : 9; this.t = Math.max(this.t, .03); }
  casing(p, v, id) { const s = this.shells[this.ci], k = { mp5: [.95, .5, 1], g17: [.95, .5, 1], deagle: [1.2, .75, 1], r870: [2, 1.45, 0], k98: [1.15, 1.3, 1] }[id] || [1, 1, 1]; s.k = k; this.cases.setColorAt(this.ci, this.tone.setRGB(...(k[2] ? [1, 1, 1] : [.9, .05, .05]))); this.cases.instanceColor.needsUpdate = true; Object.assign(s, { on: true, p: p.clone(), v: v.clone(), r: new T.Vector3(R(0, 6), R(0, 6), R(0, 6)), w: new T.Vector3(R(-20, 20), R(-9, 9), R(-26, 26)), n: 0, age: 0, i: this.ci }); this.ci = (this.ci + 1) % 28; }
  wall(p, n, mat, light) {
    this.holes.add(p, n, mat === 'wood' ? .07 : R(.085, .12), light);
    if (mat === 'machine') for (let i = 0; i < 7; i++) this.spark.add(p, n.clone().multiplyScalar(R(.4, 2)).add(new T.Vector3(R(-1, 1), R(.5, 2.6), R(-1, 1))), { life: R(.4, .9), s0: .026, s1: .02, g: 9.8, a: .8, c: [.85, .55, .16], floor: true });
    const c = mat === 'wood' || mat === 'boards' || mat === 'panel' ? [.42, .29, .16] : mat === 'metal' || mat === 'machine' ? [.25, .25, .26] : ['sand', 'adobe', 'rose', 'paving', 'lime', 'stone'].includes(mat) ? [.62, .48, .32] : [.4, .385, .36];
    for (let i = 0; i < 9; i++) { const v = n.clone().multiplyScalar(R(.5, 2.6)).add(new T.Vector3(R(-1, 1), R(-.4, 1.4), R(-1, 1)).multiplyScalar(.7)); this.dust.add(p, v, { life: R(.3, .9), s0: .03, s1: R(.18, .42), a: .22, drag: 4, g: .3, c }); }
    for (let i = 0; i < 5; i++) this.dust.add(p, n.clone().multiplyScalar(R(1, 3.5)).add(new T.Vector3(R(-1.6, 1.6), R(0, 2.6), R(-1.6, 1.6))), { life: R(.4, .8), s0: R(.012, .028), a: 1, g: 9.8, c: c.map(q => q * .55), floor: true });
    for (let i = 0; i < (mat === 'wood' ? 0 : mat === 'metal' || mat === 'machine' ? 14 : 4); i++) this.spark.add(p, n.clone().multiplyScalar(R(1, 5)).add(new T.Vector3(R(-3, 3), R(-1, 4), R(-3, 3))), { life: R(.08, .3), s0: .022, s1: .006, g: 9, c: [1, .62, .22] });
  }
  /** Blood leaves the wound the way the bullet was going. amount: 0 off, .5 reduced, 1 full. */
  gore(p, d, head, amount) {
    if (!amount) { for (let i = 0; i < 6; i++) this.dust.add(p, new T.Vector3(R(-1, 1), R(0, 1), R(-1, 1)), { life: .4, s0: .03, s1: .2, a: .3, drag: 4, c: [.3, .3, .3] }); return; }
    const n = (head ? 22 : 13) * amount;
    for (let i = 0; i < n; i++) this.dust.add(p, new T.Vector3(d.x * R(.6, 5) + R(-.9, .9), d.y * 3 + R(-.4, 1.9), d.z * R(.6, 5) + R(-.9, .9)), { life: R(.25, .7), s0: R(.012, .034), a: .95, g: 8.5, drag: .8, c: [R(.2, .32), .012, .012], floor: true });
    for (let i = 0; i < (head ? 7 : 3) * amount; i++) this.dust.add(p, new T.Vector3(d.x * R(.2, 1.8) + R(-.4, .4), R(-.1, .6), d.z * R(.2, 1.8) + R(-.4, .4)), { life: R(.25, .6), s0: .07, s1: R(.26, .46) * (head ? 1.3 : 1), a: .4, drag: 4, c: [.26, .015, .015] });
  }
  update(dt, fresh) {
    if (!fresh) { this.t -= dt; }
    if (this.t <= 0) { this.flash.visible = false; this.light.intensity = 0; this.gunLight.intensity = 0; } 
    if (this.far.visible && (this.ft -= dt) <= 0) this.far.visible = false;
    this.fly(dt); this.dust.update(dt); this.spark.update(dt); this.blood.update();
    let any = false;
    for (const s of this.shells) {
      if (!s.on) continue; any = true; s.age += dt; s.v.y -= 9.8 * dt; s.p.addScaledVector(s.v, dt); s.r.addScaledVector(s.w, dt);
      if (s.p.y < .008 && s.v.y < 0) { s.p.y = .008; if (s.n++ < 1) this.onCasing(s.p); if (Math.abs(s.v.y) < .5) { s.on = false; s.r.set(Math.PI / 2, s.r.y, 0); } s.v.y *= -.34; s.v.x *= .55; s.v.z *= .55; s.w.multiplyScalar(.5); }
      this.o.position.copy(s.p); this.o.rotation.set(s.r.x, s.r.y, s.r.z); this.o.scale.set(s.k[0], s.k[1], s.k[0]); this.o.updateMatrix(); this.cases.setMatrixAt(s.i, this.o.matrix);
    }
    if (any) this.cases.instanceMatrix.needsUpdate = true;
  }
}
