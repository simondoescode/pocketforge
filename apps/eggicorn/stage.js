// The camera, the lights and the drawing. It steps the sharpness down by itself on a slow tablet.
import { Color, DirectionalLight, Group, HalfFloatType, LinearMipmapLinearFilter, PCFShadowMap, PerspectiveCamera, Scene, SRGBColorSpace, Vector3, WebGLCubeRenderTarget, WebGLRenderer, WebGLRenderTarget } from './vendor/three.js';
import { moodAt, U } from './light.js';
import { setFine } from './shapes.js';
// Chips that would struggle get simpler shapes and skip the finest touches; many cheap tablets have one.
let weak_; export function weakChip() {
  if (weak_ !== undefined) return weak_; if (/[?&](plain|art)/.test(location.search)) return weak_ = /plain/.test(location.search);
  try { const g = document.createElement('canvas').getContext('webgl2'), e = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); weak_ = /Adreno \(TM\) ([3-5]\d\d|6[01]\d)\b|Mali-(T|G[35]\d\b)|PowerVR/.test(n); } catch { weak_ = false; } return weak_;
}
export class Stage {
  constructor(canvas) {
    const r = this.r = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.outputColorSpace = SRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = PCFShadowMap; r.setClearColor('#efe6fb');
    this.canvas = canvas; this.scene = new Scene(); this.cam = new PerspectiveCamera(30, 1, 0.3, 60); this.eye = new Vector3(0, 1.35, 7); this.at = new Vector3(0, 1.05, 0); this.want = { x: 0, y: 0.98, z: 0, d: 6.6, up: 0.28, side: 0 }; this.pan = 0; this.now = { ...this.want };
    this.sun = new DirectionalLight('#fff', 1); this.scene.add(this.sun, this.sun.target); const s = this.sun.shadow; this.sun.castShadow = true; s.mapSize.set(1024, 1024); s.camera.left = s.camera.bottom = -2.6; s.camera.right = s.camera.top = 2.6; s.camera.near = 1; s.camera.far = 14; U.shadowAt.value = s.matrix;
    // The room seen from her spot, one side at a time, for reflections and bounced light.
    this.env = new WebGLCubeRenderTarget(64, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter }); this.sides = [[1, 0, 0, 0, 1, 0], [-1, 0, 0, 0, 1, 0], [0, 1, 0, 0, 0, -1], [0, -1, 0, 0, 0, 1], [0, 0, 1, 0, 1, 0], [0, 0, -1, 0, 1, 0]].map(q => { const c = new PerspectiveCamera(-90, 1, 0.1, 60); c.up.set(q[3], q[4], q[5]); c.lookAt(q[0], q[1], q[2]); return c; }); this.side = 0; this.tick = 0; this.hide = [];
    this.level = weakChip() ? 1 : 0; U.rich.value = this.level ? 0 : 1; if (this.level) setFine(0.62); this.times = []; this.dim = 0; this.warm = 0; this.glow = new Color(0, 0, 0); this.glowAt = new Vector3(0, 1, 0); this.resize(); addEventListener('resize', () => this.resize());
  }
  resize() { const w = innerWidth, h = innerHeight, most = [2.0e6, 1.7e6, 1.25e6, 0.85e6, 0.55e6][this.level]; this.w = w; this.h = h; this.ratio = Math.min(devicePixelRatio || 1, 2.5, Math.sqrt(most / (w * h))); this.r.setPixelRatio(this.ratio); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.narrow = Math.max(1, 0.78 / (w / h)); }
  // Watches how long frames take. Two slow seconds in a row means a softer picture; shadows go last.
  pace(ms) { if (ms > 120 || document.hidden) return; this.times.push(ms); if (this.times.length < 90) return; const a = this.times.sort((x, y) => x - y), m = a[45]; this.times = []; this.fps = 1000 / m; this.slow = m > 20.5 ? (this.slow || 0) + 1 : 0; if (this.slow >= 2 && this.level < 4) { this.level++; this.slow = 0; U.rich.value = 0; if (this.level === 3) this.sun.shadow.mapSize.set(512, 512), this.sun.shadow.map?.dispose(), this.sun.shadow.map = null; this.resize(); } }
  light(hour, dt) {
    const m = this.mood = moodAt(hour), d = 1 - this.dim * 0.72, w = 1 + this.warm * 0.4, sun = m.s * d * w, f = m.f * d * (1 + this.warm * 0.2), pale = this.pale ??= new Color('#fff1f6'), v = this.violet ??= new Color('#9c86f0');
    U.sunCol.value.copy(m.sun).lerp(pale, m.night * 0.45).multiplyScalar(sun); U.skyCol.value.copy(m.sky).lerp(pale, m.night * 0.4).multiplyScalar(f); U.floorCol.value.copy(m.floor).lerp(pale, m.night * 0.3).multiplyScalar(f * 0.8); U.rimCol.value.copy(m.rim).multiplyScalar(m.r * (0.4 + 0.6 * d)); U.winCol.value.copy(m.win).multiplyScalar(m.w * (1 - this.dim * 0.9)); U.glowPos.value.copy(this.glowAt); U.glowCol.value.copy(this.glow);
    if (this.dim > 0.01) { for (const k of ['sunCol', 'skyCol', 'floorCol']) { const c = U[k].value, l = (c.r + c.g + c.b) / 3; c.lerp(new Color().copy(v).multiplyScalar(l * 1.9), this.dim * 0.6); } m.sun.lerp(v, this.dim * 0.75); m.top.lerp(new Color('#3a2f80'), this.dim * 0.6); m.low.lerp(new Color('#7a68c0'), this.dim * 0.6); }
  }
  // Tells every surface where she is, for the soft shade under her.
  feel(u, t, out) {
    U.time.value = t; U.indoors.value = out ? 0 : 1; if (this.out !== out) { this.out = out; U.envOn.value = 0; U.envAt.value.set(0, 1.3, 0.6); } if (out) U.envAt.value.set(u.pos.x, 1.6, 0.6); const B = U.balls.value; if (!u.root.visible) { for (const b of B) b.y = -9; return; }
    const p = this.p ??= new Vector3(); ['hoofFL', 'hoofFR', 'hoofBL', 'hoofBR'].forEach((k, i) => { p.setFromMatrixPosition(u.bones[k].matrixWorld); B[i].set(p.x, p.y - 0.02, p.z, 0.105 * u.size); }); u.balls.forEach((b, i) => { const v = B[4 + i]; v.set(b.at.x, b.at.y, b.at.z, b.r); });
  }
  // Takes one side of the surroundings. Everything that moves is left out, so it never sees itself.
  look(all) {
    if (!all && this.tick++ % (U.rich.value ? 6 : 24)) return; const r = this.r, was = this.hide.filter(o => o.visible), sh = r.shadowMap.autoUpdate; was.forEach(o => { o.visible = false; }); r.shadowMap.autoUpdate = false; U.toned.value = 0; const on = U.envOn.value; if (all) U.envOn.value = 0;
    for (let i = 0; i < (all ? 6 : 1); i++) { const c = this.sides[this.side]; c.position.copy(U.envAt.value); this.env.texture.generateMipmaps = this.side === 5 || !all; r.setRenderTarget(this.env, this.side); r.clear(); U.env.value = null; r.render(this.scene, c); this.side = (this.side + 1) % 6; }
    r.setRenderTarget(null); r.shadowMap.autoUpdate = sh; U.toned.value = 1; U.env.value = this.env.texture; U.envOn.value = 1; was.forEach(o => { o.visible = true; });
  }
  move(dt, focus) {
    const n = this.now, w = this.want, k = 1 - Math.exp(-dt * (this.quick || 2.6)); for (const a in n) n[a] += (w[a] - n[a]) * k; const d = n.d * this.narrow; this.at.set(n.x + this.pan, n.y, n.z); this.eye.set(n.x + this.pan * 0.9 + Math.sin(n.side) * d, n.y + n.up * d * 0.35, n.z + Math.cos(n.side) * d); this.cam.position.copy(this.eye); this.cam.lookAt(this.at);
    this.sun.target.position.set(focus.x, 0.4, focus.z); this.sun.position.copy(this.sun.target.position).addScaledVector(U.sunDir.value, 7);
  }
  fit(d, half) { return Math.max(d, half / Math.tan(this.cam.fov * Math.PI / 360) / this.cam.aspect / this.narrow); }   // how far back to stand to see `half` on either side, on an upright phone too
  span(z) { const d = this.want.d * this.narrow - z; return d * Math.tan(this.cam.fov * Math.PI / 360) * this.w / this.h; }   // half the width of what is in view
  screen(p) { const v = p.clone().project(this.cam); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h, v.z]; }
  ray(x, y) { const d = new Vector3(x / this.w * 2 - 1, 1 - y / this.h * 2, 0.5).unproject(this.cam).sub(this.cam.position).normalize(); return { o: this.cam.position.clone(), d }; }
  ground(x, y, h = 0) { const { o, d } = this.ray(x, y), t = (h - o.y) / d.y; return t > 0 ? o.addScaledVector(d, t) : null; }
  plane(x, y, z) { const { o, d } = this.ray(x, y); return o.addScaledVector(d, (z - o.z) / d.z); }
  draw() { U.shadowOn.value = this.sun.shadow.map ? 0.86 : 0; U.shadowMap.value = this.sun.shadow.map?.depthTexture || null; if (U.envOn.value) this.look(); else this.look(true); this.r.render(this.scene, this.cam); }
  // A small picture of one thing, for buttons. Lit like midday whatever the time.
  photo(obj, { size = 160, from = [0.35, 0.35, 1], fit = 1.0, at, rad: big } = {}) {
    const s = new Scene(), g = new Group(); g.add(obj); s.add(g); g.updateMatrixWorld(true); const lo = new Vector3(9, 9, 9), hi = new Vector3(-9, -9, -9), v = new Vector3(); obj.traverse(o => { if (!o.geometry?.attributes.position || o.isSkinnedMesh) return; o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(o.matrixWorld); lo.min(v); hi.max(v); } });
    const c = at ? new Vector3(...at) : lo.clone().add(hi).multiplyScalar(0.5), rad = big ? big : hi.distanceTo(lo) / 2, cam = new PerspectiveCamera(24, 1, 0.05, 40); cam.position.copy(c).addScaledVector(new Vector3(...from).normalize(), rad * fit / Math.tan(12 * Math.PI / 180)); cam.lookAt(c); return this.crop(this.snap(s, cam, size * 2, size * 2), size);
  }
  crop(c, size) { const w = c.width, d = c.getContext('2d').getImageData(0, 0, w, w).data; let a = w, b = w, e = 0, f = 0; for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 20) { a = Math.min(a, x); b = Math.min(b, y); e = Math.max(e, x); f = Math.max(f, y); } const n = Math.max(e - a, f - b, 8) * 1.06, o = document.createElement('canvas'); o.width = o.height = size; const g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, (a + e - n) / 2, (b + f - n) / 2, n, n, 0, 0, size, size); return o; }
  snap(scene, cam, w, h) {
    if (this.studio && !U.env.value) { this.light(12, 0); this.look(true); }
    const keep = {}, tint = ['sunCol', 'skyCol', 'floorCol', 'rimCol', 'glowCol', 'winCol'], flat = ['expose', 'shadowOn', 'envOn', 'indoors', 'rich', 'toned']; for (const k of tint) keep[k] = U[k].value.clone(); for (const k of flat) keep[k] = U[k].value; U.shadowOn.value = U.indoors.value = 0; U.envOn.value = this.studio ? 1 : 0; U.rich.value = U.toned.value = 1; U.expose.value = this.studio ? 1.12 : 1.0; const m = moodAt(12); U.sunCol.value.copy(m.sun).multiplyScalar(m.s); U.skyCol.value.copy(m.sky).multiplyScalar(m.f); U.floorCol.value.copy(m.floor).multiplyScalar(m.f * 0.78); U.rimCol.value.copy(m.rim).multiplyScalar(m.r); U.glowCol.value.setRGB(0, 0, 0); U.winCol.value.setRGB(0, 0, 0);
    const rt = new WebGLRenderTarget(w * 2, h * 2); rt.texture.colorSpace = SRGBColorSpace; const r = this.r, a = r.getClearAlpha(); r.setClearAlpha(0); r.setRenderTarget(rt); r.clear(); const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.render(scene, cam); const px = new Uint8Array(w * h * 16); r.readRenderTargetPixels(rt, 0, 0, w * 2, h * 2, px); r.setRenderTarget(null); r.setClearAlpha(a); r.shadowMap.autoUpdate = sh; rt.dispose();
    const c = document.createElement('canvas'), big = document.createElement('canvas'); big.width = w * 2; big.height = h * 2; const im = new ImageData(w * 2, h * 2); for (let y = 0; y < h * 2; y++) im.data.set(px.subarray((h * 2 - 1 - y) * w * 8, (h * 2 - y) * w * 8), y * w * 8); big.getContext('2d').putImageData(im, 0, 0); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(big, 0, 0, w, h);
    for (const k of tint) U[k].value.copy(keep[k]); for (const k of flat) U[k].value = keep[k]; return c;
  }
}
