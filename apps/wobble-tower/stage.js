// Draws the tower and everything round it. It only reads: app.js hands it a list of where things are.
import { BoxGeometry, Color, DirectionalLight, EdgesGeometry, Fog, Group, HemisphereLight, LineBasicMaterial, LineSegments, Mesh, MeshLambertMaterial, MeshPhongMaterial, PCFShadowMap, PerspectiveCamera, SRGBColorSpace, Scene, Vector3, WebGLRenderer } from './vendor/three.js';
import { model, plain } from './furniture.js';
import { ITEMS } from './items.js';

export class Stage {
  constructor(canvas) {
    this.canvas = canvas; const r = this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); r.outputColorSpace = SRGBColorSpace; r.shadowMap.type = PCFShadowMap;
    const gl = r.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info'); this.chip = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    this.weak = /Adreno[^0-9]*([3-5]\d\d|6[01]\d)\b|Mali-(4\d\d|T\d|G31|G5[0-2]\b)|PowerVR (Rogue )?(G|GE|GM)|VideoCore/i.test(this.chip);
    this.scene = new Scene(); this.camera = new PerspectiveCamera(26, 1, 1, 90); this.look = 3; this.cover = 0;   // cover: how much of the screen a panel at the bottom takes up
    this.near = 1; this.shake = 0; this.sway = 0; this.time = 0;
    this.hemi = new HemisphereLight('#fff6ea', '#a9a0d8', 1.9); this.sun = new DirectionalLight('#ffe9c8', 2.1); this.sun.position.set(-4, 9, 7); this.scene.add(this.hemi, this.sun, this.sun.target);
    const s = this.sun.shadow; s.camera.left = -4; s.camera.right = 4; s.camera.top = 5.5; s.camera.bottom = -5.5; s.camera.near = 1; s.camera.far = 24; s.bias = -0.002; s.normalBias = 0.03; s.radius = 3;
    this.meshes = new Map(); this.tower = new Group(); this.scene.add(this.tower);
    this.held = null; this.ghost = null; this.squash = new Map();
    this.scene.background = new Color('#bfe3ee'); this.scene.fog = new Fog('#bfe3ee', 20, 60);
    this.setLevel(this.weak ? 0 : 2);
  }
  // 0 plain, for weak tablets; 1 no shadows; 2 everything
  setLevel(n) {
    this.level = n; const lit = n > 0; this.mat = lit ? new MeshPhongMaterial({ vertexColors: true, shininess: 38, specular: '#3a3340' }) : new MeshLambertMaterial({ vertexColors: true });
    this.sun.castShadow = this.renderer.shadowMap.enabled = n > 1; this.sun.shadow.mapSize.set(1024, 1024);
    for (const m of this.meshes.values()) m.material = this.mat; this.resize(); this.onlevel?.(n);
  }
  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight, most = [1.1e6, 1.8e6, 2.6e6][this.level];
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2, Math.sqrt(most / (w * h))) * (this.thin || 1)); this.renderer.setSize(w, h, false);
    this.w = w; this.h = h; this.camera.aspect = w / h; const tan = Math.tan(this.camera.fov * Math.PI / 360);
    this.tall = Math.max(7.4, 4.9 * h / w); this.dist = this.tall / 2 / tan; this.camera.updateProjectionMatrix();
  }
  // Greasy things are shiny and green.
  dress(m, greasy) { const want = greasy ? (this.slick ??= new MeshPhongMaterial({ vertexColors: true, color: '#c8ff9a', emissive: '#2f7d12', shininess: 120, specular: '#ffffff' })) : this.mat; if (m.material !== want) m.material = want; }
  get perPixel() { return this.tall * this.near / this.h; }                      // metres to a pixel, at the tower
  toScreen(x, y, z = 0) { const v = new Vector3(x, y, z).project(this.camera); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h]; }
  toWorld(px, py, z = 0) { const o = this.camera.position, v = new Vector3(px / this.w * 2 - 1, 1 - py / this.h * 2, 0.5).unproject(this.camera).sub(o), k = (z - o.z) / v.z; return [o.x + v.x * k, o.y + v.y * k]; }
  addPlain() {                                                              // the pavement and platform
    const m = new MeshLambertMaterial({ color: '#cfc6dd' }), ground = new Mesh(new BoxGeometry(60, 0.4, 40), m); ground.position.set(0, -0.2, -4); ground.receiveShadow = true;
    const p = new Mesh(new BoxGeometry(3, 1, 1.3), new MeshLambertMaterial({ color: '#e9a24c' })); p.position.y = 0.5; p.castShadow = p.receiveShadow = true; this.set = new Group(); this.set.add(ground, p); this.scene.add(this.set);
  }
  mesh(kind) { const m = new Mesh(model(kind), this.mat); m.castShadow = m.receiveShadow = true; m.userData.kind = kind; return m; }
  // list: [{ id, kind, x, y, a, grease }]
  sync(list, dt) {
    const seen = new Set();
    for (const q of list) {
      let m = this.meshes.get(q.id); if (m && m.userData.kind !== q.kind) { this.tower.remove(m); m = null; }
      if (!m) { m = this.mesh(q.kind); this.meshes.set(q.id, m); this.tower.add(m); }
      this.dress(m, q.grease); seen.add(q.id); const bend = this.bend(q.y); m.position.set(q.x + bend, q.y, 0); m.rotation.z = q.a;
      let s = this.squash.get(q.id) || 0; if (s) { s *= Math.exp(-dt * 5); if (s < 0.002) s = 0; this.squash.set(q.id, s); } const k = s * Math.cos((this.time - (m.userData.hit || 0)) * 26);
      const up = Math.abs(Math.cos(q.a)) > 0.7; m.scale.set(up ? 1 + k * 0.6 : 1 - k, up ? 1 - k : 1 + k * 0.6, 1 + k * 0.4);
    }
    for (const [id, m] of this.meshes) if (!seen.has(id)) { this.tower.remove(m); this.meshes.delete(id); this.squash.delete(id); }
  }
  // The wobble is only drawn: a sway that grows up the tower, the same for everything at one height.
  bend(y) { const h = Math.max(0, y - 1); return this.sway ? this.sway * h * h * 0.0035 * Math.sin(this.time * 3.1) : 0; }
  hit(id, force) { const m = this.meshes.get(id); if (!m) return; const s = Math.min(0.16, force * 0.012); if (s > (this.squash.get(id) || 0)) { this.squash.set(id, s); m.userData.hit = this.time; } }
  // The item in hand, and an outline where it would land.
  hold(h) {
    if (!h) { if (this.held) { this.scene.remove(this.held, this.ghost); this.held = this.ghost = null; } return; }
    if (this.held?.userData.kind !== h.kind) {
      if (this.held) this.scene.remove(this.held, this.ghost); this.held = this.mesh(h.kind); this.held.receiveShadow = false; this.held.renderOrder = 2;
      this.ghost = new LineSegments(new EdgesGeometry(plain(h.kind, '#fff', 0.02), 30), new LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95, depthTest: false })); this.ghost.renderOrder = 5; this.ghost.position.z = 0.45; this.scene.add(this.held, this.ghost);
    }
    this.dress(this.held, h.grease); this.held.position.set(h.x, h.y + Math.sin(this.time * 2.4) * 0.025, 0); this.held.rotation.z = h.a;
    this.ghost.position.set(h.x, h.land, 0.45); this.ghost.rotation.z = h.a; this.ghost.material.color.set(h.ok ? '#ffffff' : '#ff2b3a');
  }
  // A picture of one thing on its own, as a data URL. size is how many metres fit across.
  snap(o, w, h, size, y = 0, turn = 0) {
    const r = this.renderer, was = [r.getPixelRatio(), this.scene.background, this.scene.fog], shown = this.scene.children.filter(c => c.visible && !c.isLight && c !== this.sun.target), back = o.parent; shown.forEach(c => { c.visible = false; }); const cam = new PerspectiveCamera(20, w / h, 0.1, 50), d = size / 2 / Math.tan(Math.PI / 18) / (w / h); cam.position.set(Math.sin(turn) * d, y + d * 0.12, Math.cos(turn) * d); cam.lookAt(0, y, 0);
    const at = o.position.clone(); o.position.set(0, 0, 0); const vis = o.visible; o.visible = true; this.scene.add(o); this.scene.background = null; this.scene.fog = null; const sun = this.sun.position.clone(), aim = this.sun.target.position.clone(), cast = this.sun.castShadow; this.sun.castShadow = false; this.sun.position.set(-3, 5, 6); this.sun.target.position.set(0, 0, 0); this.sun.target.updateMatrixWorld();
    r.setPixelRatio(1); r.setSize(w, h, false); r.setClearColor('#000', 0); r.render(this.scene, cam); const v = document.createElement('canvas'); v.width = w; v.height = h; v.getContext('2d').drawImage(this.canvas, 0, 0); const url = v.toDataURL();
    this.scene.remove(o); back?.add(o); o.position.copy(at); o.visible = vis; shown.forEach(c => { c.visible = true; }); this.scene.background = was[1]; this.scene.fog = was[2]; this.sun.castShadow = cast; this.sun.position.copy(sun); this.sun.target.position.copy(aim); r.setPixelRatio(was[0]); r.setSize(this.w, this.h, false); return url;
  }
  frame(dt, top, focus) {
    this.time += dt; const want = Math.max(this.tall * 0.5 - 1.75, top + this.tall * 0.04) - this.tall * this.cover * 0.45; this.look += ((focus?.y ?? want) - this.look) * Math.min(1, dt * 3); this.near += ((focus?.near ?? 1) - this.near) * Math.min(1, dt * 4);
    this.shake *= Math.exp(-dt * 6); if (this.calm) this.shake = 0; const j = this.shake, sx = Math.sin(this.time * 71) * j, sy = Math.cos(this.time * 83) * j, sw = Math.sin(this.time * 1.55) * this.sway * 0.12;
    const d = this.dist * this.near; this.camera.position.set((focus?.x ?? 0) + sx + sw, this.look + d * 0.045 + sy, d); this.camera.lookAt((focus?.x ?? 0) + sx * 0.5, this.look + sy * 0.5, 0); this.camera.rotation.z += sw * 0.06;
    this.scene.fog.near = d + 1; this.scene.fog.far = d + 21;
    this.sun.position.set(-4, this.look + 8, 8); this.sun.target.position.set(0, this.look - 0.5, 0);
    this.renderer.render(this.scene, this.camera);
  }
  // Watches how long frames take, in ms, and drops to a plainer look when a phone can't keep up.
  pace(ms) {
    if (ms > 200 || document.hidden) { this.slow = this.count = 0; return; } this.count = (this.count || 0) + 1; this.slow = (this.slow || 0) + ms; if (this.count < 150) return; const mean = this.slow / this.count; this.slow = this.count = 0;
    if (mean > 23 && this.level) this.setLevel(this.level - 1); else if (mean > 23 && (this.thin || 1) > 0.55) { this.thin = (this.thin || 1) * 0.8; this.resize(); }
  }
}

// The small outline of the whole tower at the side.
export function outline(canvas, list, held, view) {
  const r = Math.min(2, devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight; if (!w) return; if (canvas.width !== Math.round(w * r)) { canvas.width = Math.round(w * r); canvas.height = Math.round(h * r); }
  const c = canvas.getContext('2d'); c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, w, h); let top = 5; for (const q of list) top = Math.max(top, q.y + 1.4); const k = Math.min(w / 5, (h - 6) / top);
  c.translate(w / 2, h - 3); c.scale(k, -k); c.fillStyle = 'rgba(53,32,77,.35)'; c.fillRect(-1.5, 0, 3, 1);
  const draw = (q, col) => { c.save(); c.translate(q.x, q.y); c.rotate(q.a); c.fillStyle = col; for (const p of ITEMS[q.kind].parts) { c.beginPath(); if (p.circle) c.arc(p.circle[0], p.circle[1], p.circle[2], 0, 7); else if (p.poly) p.poly.forEach(v => c.lineTo(...v)); else { const [x, y, W, H, t = 0] = p.box; c.save(); c.translate(x, y); c.rotate(t); c.rect(-W / 2, -H / 2, W, H); c.restore(); } c.fill(); } c.restore(); };
  for (const q of list) draw(q, '#35204d'); if (held) draw(held, '#ff5a4f');
  if (view) { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.5 / k; c.strokeRect(-2.4, Math.max(0.05, view[0]), 4.8, view[1] - Math.max(0.05, view[0])); }
}
