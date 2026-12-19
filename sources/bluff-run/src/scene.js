// Bluff Run 3D table: felt, leather cups, and dice that tumble onto the face they rolled.
// A dim tavern: one lamp over a felt-topped table, neon behind the bar, animal regulars in their seats.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Character, LOOKS } from './characters.js';

const PIPS = { 1: [[.5, .5]], 2: [[.27, .27], [.73, .73]], 3: [[.27, .27], [.5, .5], [.73, .73]],
  4: [[.27, .27], [.73, .27], [.27, .73], [.73, .73]], 5: [[.27, .27], [.73, .27], [.5, .5], [.27, .73], [.73, .73]],
  6: [[.27, .25], [.73, .25], [.27, .5], [.73, .5], [.27, .75], [.73, .75]] };

export const DIE_LOOK = {
  standard: { body: '#efe6cf', pip: '#1d1a17' },
  loaded:   { body: '#b3262d', pip: '#fff4e0', hot: '#ffcc33' },
  glass:    { body: '#9fd8ff', pip: '#ffffff' },
  lead:     { body: '#555a61', pip: '#e7e2da' },
  echo:     { body: '#6a4bcf', pip: '#f3eaff' },
  split:    { body: '#1f9c95', pip: '#fff6e6' }
};

// Face value on each box side: +x, -x, +y, -y, +z, -z (opposite sides add to 7).
const SIDE_VALUES = [3, 4, 1, 6, 2, 5];
const SIDE_NORMALS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

function faceCanvas(look, value, opts = {}) {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = look.body; g.fillRect(0, 0, S, S);
  const shade = g.createRadialGradient(S * .35, S * .3, S * .1, S * .5, S * .5, S * .75);
  shade.addColorStop(0, 'rgba(255,255,255,.12)'); shade.addColorStop(1, 'rgba(0,0,0,.12)');
  g.fillStyle = shade; g.fillRect(0, 0, S, S);
  const dot = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(x + r * .15, y + r * .2, r * .8, 0, Math.PI * 2); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x, y, r * .82, 0, Math.PI * 2); g.fill(); };
  if (opts.question) { g.fillStyle = look.pip; g.font = '700 88px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', S / 2, S / 2 + 4); return c; }
  if (opts.split) {
    g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(S / 2 - 2, 10, 4, S - 20);
    for (const [k, v] of opts.split.entries()) for (const [x, y] of PIPS[v]) dot(k * S / 2 + x * S / 2, y * S, 6.5, look.pip);
    return c;
  }
  for (const [x, y] of PIPS[value]) dot(x * S, y * S, value === 1 ? 15 : 11, opts.hot ? look.hot : look.pip);
  return c;
}

function tex(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const matCache = new Map();
function dieMaterials(die) {
  const key = die.type + (die.type === 'loaded' ? die.loadedFace : '');
  if (matCache.has(key)) return matCache.get(key);
  const look = DIE_LOOK[die.type];
  const mats = SIDE_VALUES.map(v => {
    const value = die.type === 'lead' ? 1 : v;
    const map = tex(faceCanvas(look, value, { hot: die.type === 'loaded' && v === die.loadedFace }));
    if (die.type === 'glass') return new THREE.MeshPhysicalMaterial({ map, transparent: true, opacity: 0.72, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05 });
    if (die.type === 'lead') return new THREE.MeshStandardMaterial({ map, metalness: 0.75, roughness: 0.35 });
    return new THREE.MeshStandardMaterial({ map, roughness: 0.45, metalness: 0.02 });
  });
  matCache.set(key, mats);
  return mats;
}

const ease = t => 1 - Math.pow(1 - t, 3);
const easeInOut = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export class TableScene {
  constructor(canvas) {
    this.canvas = canvas;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    const s = this.scene = new THREE.Scene();
    s.background = new THREE.Color('#0b0807');
    s.fog = new THREE.Fog('#0b0807', 9, 26);
    this.camera = new THREE.PerspectiveCamera(55, 1, 0.1, 60);
    this.mode = 'seat';
    this.camPos = new THREE.Vector3(); this.camAt = new THREE.Vector3();
    this.views = {};

    // Light: one warm lamp over the table, dim fill, and two coloured neon signs behind.
    s.add(new THREE.HemisphereLight('#ffd7a8', '#120a10', 0.35));
    const lamp = this.lamp = new THREE.SpotLight('#ffcf8a', 160, 18, 0.72, 0.5, 1.4);
    lamp.position.set(0, 6.2, 0); lamp.target.position.set(0, 0, 0.2);
    lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.0004; lamp.shadow.radius = 4;
    s.add(lamp, lamp.target);
    // Soft warm fill from your side of the table so the regulars' faces read.
    const fill = new THREE.DirectionalLight('#ffd9b0', 0.9); fill.position.set(0, 4, 9); s.add(fill);

    // Lamp fixture: cord, green enamel shade, glowing bulb.
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 4, 6), new THREE.MeshStandardMaterial({ color: '#111' }));
    cord.position.set(0, 9, 0); s.add(cord);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.9, 0.6, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#2f5a3e', side: THREE.DoubleSide, roughness: .5, metalness: .3 }));
    shade.position.set(0, 6.8, 0); s.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff1c8' }));
    bulb.position.set(0, 6.55, 0); s.add(bulb);

    // Room: wood floor, brick walls, a back bar with bottles, neon signs.
    const brick = document.createElement('canvas'); brick.width = 256; brick.height = 256;
    const bg = brick.getContext('2d'); bg.fillStyle = '#2a1712'; bg.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) {
      const off = (y % 2) * 16; const l = 30 + Math.random() * 18;
      bg.fillStyle = `hsl(${10 + Math.random() * 10},${35 + Math.random() * 15}%,${l * 0.55}%)`;
      bg.fillRect(x * 32 + off - 16 + 1, y * 16 + 1, 30, 14);
    }
    const brickTex = new THREE.CanvasTexture(brick); brickTex.colorSpace = THREE.SRGBColorSpace; brickTex.wrapS = brickTex.wrapT = THREE.RepeatWrapping; brickTex.repeat.set(10, 3);
    const walls = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 12, 48, 1, true), new THREE.MeshStandardMaterial({ map: brickTex, side: THREE.BackSide, roughness: .95 }));
    walls.position.y = 3.5; s.add(walls);
    const wood = (w, h, base, lines) => {
      const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      for (let i = 0; i < lines; i++) { g.strokeStyle = `rgba(0,0,0,${0.08 + Math.random() * 0.12})`; g.lineWidth = 1 + Math.random() * 2; g.beginPath(); const y = Math.random() * h; g.moveTo(0, y); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x / 30 + i) * 3); g.stroke(); }
      for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(255,230,190,.05)'; g.beginPath(); const x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); g.lineTo(x + Math.random() * 40 - 20, y + Math.random() * 6); g.stroke(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
    };
    const floorTex = wood(256, 256, '#3a2418', 60); floorTex.repeat.set(6, 6);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 48), new THREE.MeshStandardMaterial({ map: floorTex, roughness: .9 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -2.6; floor.receiveShadow = true; s.add(floor);
    // Back bar: counter and shelves of bottles, behind the opponents.
    const bar = new THREE.Group(); bar.position.set(0, -2.6, -10.5); s.add(bar);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(14, 2.2, 1.2), new THREE.MeshStandardMaterial({ map: wood(256, 64, '#4a2c1a', 20), roughness: .6 }));
    counter.position.y = 1.1; bar.add(counter);
    const bottleColors = ['#2f6b3a', '#7a3b12', '#9ab8c9', '#5a1f24', '#c9a24a', '#2b4a6a'];
    for (let shelf = 0; shelf < 3; shelf++) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(12, 0.12, 0.7), new THREE.MeshStandardMaterial({ color: '#3a2214' }));
      plank.position.set(0, 3.6 + shelf * 1.3, -0.9); bar.add(plank);
      for (let i = 0; i < 18; i++) {
        const col = bottleColors[(i * 7 + shelf * 3) % bottleColors.length];
        const m = new THREE.MeshStandardMaterial({ color: col, roughness: .15, metalness: .1, emissive: col, emissiveIntensity: .25, transparent: true, opacity: .9 });
        const h = 0.6 + ((i * 13 + shelf) % 5) * 0.08;
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, h, 10), m); b.position.set(-5.5 + i * 0.65, 3.66 + shelf * 1.3 + h / 2, -0.9);
        const n = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.25, 8), m); n.position.set(b.position.x, b.position.y + h / 2 + 0.12, -0.9);
        bar.add(b, n);
      }
    }
    // Neon signs.
    const neon = (text, color, w) => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
      g.font = '700 92px "Bebas Neue", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.shadowColor = color; g.shadowBlur = 28; g.fillStyle = color; g.fillText(text, 256, 68); g.shadowBlur = 8; g.fillStyle = '#fff'; g.globalAlpha = .55; g.fillText(text, 256, 68);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      return new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
    };
    this.neonA = neon('BLUFF', '#ff4f8b', 4.2); this.neonA.position.set(-2.6, 7.6, -10.9); s.add(this.neonA);
    this.neonB = neon('RUN', '#39d0c0', 3.0); this.neonB.position.set(2.8, 7.6, -10.9); s.add(this.neonB);
    const pinkL = new THREE.PointLight('#ff4f8b', 18, 12, 1.6); pinkL.position.set(-3, 7, -9.5); s.add(pinkL);
    const tealL = new THREE.PointLight('#39d0c0', 14, 12, 1.6); tealL.position.set(3, 7, -9.5); s.add(tealL);
    this.neonLights = [pinkL, tealL];

    // Table: round, dark wood with a worn green felt inset and a brass rim.
    const top = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.3, 0.3, 64), new THREE.MeshStandardMaterial({ map: wood(512, 512, '#4a2a17', 90), roughness: .55 }));
    top.position.y = -0.15; top.receiveShadow = true; top.castShadow = true; s.add(top);
    const fc = document.createElement('canvas'); fc.width = fc.height = 256;
    const fg = fc.getContext('2d'); const grd = fg.createRadialGradient(128, 128, 20, 128, 128, 128); grd.addColorStop(0, '#2b6a46'); grd.addColorStop(1, '#173d29'); fg.fillStyle = grd; fg.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5000; i++) { fg.fillStyle = Math.random() < .5 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.035)'; fg.fillRect(Math.random() * 256, Math.random() * 256, 1, 1); }
    for (let i = 0; i < 14; i++) { fg.strokeStyle = 'rgba(0,0,0,.18)'; fg.lineWidth = 2; fg.beginPath(); const x = Math.random() * 256, y = Math.random() * 256; fg.arc(x, y, 10 + Math.random() * 8, 0, 6.3); fg.stroke(); }
    const feltTex = new THREE.CanvasTexture(fc); feltTex.colorSpace = THREE.SRGBColorSpace;
    const felt = new THREE.Mesh(new THREE.CircleGeometry(3.7, 64), new THREE.MeshStandardMaterial({ map: feltTex, roughness: .95 }));
    felt.rotation.x = -Math.PI / 2; felt.position.y = 0.006; felt.receiveShadow = true; s.add(felt);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(3.72, 0.04, 6, 96), new THREE.MeshStandardMaterial({ color: '#c9a24a', metalness: .85, roughness: .3 }));
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.02; s.add(rim);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, 2.4, 16), new THREE.MeshStandardMaterial({ color: '#2a1810' }));
    leg.position.y = -1.4; s.add(leg);
    // Props: bottles and a bowl of peanuts.
    const prop = (x, z, col) => { const m = new THREE.MeshStandardMaterial({ color: col, roughness: .1, transparent: true, opacity: .85 }); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.7, 12), m); b.position.set(x, 0.35, z); b.castShadow = true; const n = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.35, 10), m); n.position.set(x, 0.87, z); n.castShadow = true; s.add(b, n); };
    prop(-3.2, 1.2, '#2f6b3a'); prop(3.3, 0.9, '#7a3b12'); prop(2.9, -1.8, '#2f6b3a');
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#7a4a28', side: THREE.DoubleSide }));
    bowl.rotation.x = Math.PI; bowl.position.set(-2.8, 0.42, -1.2); s.add(bowl);
    for (let i = 0; i < 14; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), new THREE.MeshStandardMaterial({ color: '#c99a5a' })); p.position.set(-2.8 + (Math.random() - .5) * .45, 0.3 + Math.random() * .1, -1.2 + (Math.random() - .5) * .45); s.add(p); }

    // Dust drifting through the lamp light.
    const dustGeo = new THREE.BufferGeometry(); const n = 220, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, rr = Math.random() * 3; pos.set([Math.cos(a) * rr, Math.random() * 6, Math.sin(a) * rr], i * 3); }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: '#ffe2b0', size: 0.035, transparent: true, opacity: .55, depthWrite: false }));
    s.add(this.dust);

    this.cupGeo = new THREE.LatheGeometry([[0.62, 0], [0.66, 0.05], [0.6, 0.85], [0.52, 0.95], [0.5, 0.95], [0.56, 0.84], [0.6, 0.06], [0.58, 0.02]].map(([x, y]) => new THREE.Vector2(x, y)), 24);
    this.cupMat = new THREE.MeshStandardMaterial({ color: '#6b3a22', roughness: 0.7, side: THREE.DoubleSide });
    this.dieGeo = new RoundedBoxGeometry(0.6, 0.6, 0.6, 3, 0.09);

    this.seats = [];
    this.tweens = [];
    this.shakeT = 0; this.shakeAmp = 0;
    this.clock = new THREE.Timer ? { t: performance.now(), getDelta() { const n = performance.now(), d = (n - this.t) / 1000; this.t = n; return Math.min(d, 0.1); } } : new THREE.Clock();
    this.resize();
    this.setView('seat', 0);
    addEventListener('resize', () => this.resize());
    const loop = () => { requestAnimationFrame(loop); this.frame(); };
    loop();
  }

  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    const narrow = w / h < 1.05;
    // Seated: across the table at the opponents, your dice at the bottom. Top: looking down for reveals.
    this.views = {
      seat: { pos: new THREE.Vector3(0, narrow ? 4.6 : 4.0, narrow ? 7.9 : 7.2), at: new THREE.Vector3(0, 1.25, -1.6), fov: narrow ? 60 : 46 },
      top: { pos: new THREE.Vector3(0, narrow ? 11.4 : 9.5, narrow ? 6.2 : 5.6), at: new THREE.Vector3(0, 0, -0.4), fov: narrow ? 56 : 44 }
    };
    if (!this.tweening) { const v = this.views[this.mode]; this.camPos.copy(v.pos); this.camAt.copy(v.at); this.camera.fov = v.fov; }
    this.camera.updateProjectionMatrix();
  }

  async setView(mode, ms = 650) {
    this.mode = mode;
    const v = this.views[mode];
    const p0 = this.camPos.clone(), a0 = this.camAt.clone(), f0 = this.camera.fov;
    if (!ms) { this.camPos.copy(v.pos); this.camAt.copy(v.at); this.camera.fov = v.fov; this.camera.updateProjectionMatrix(); return; }
    this.tweening = true;
    await this.tween(ms, t => { const e = easeInOut(t); this.camPos.lerpVectors(p0, v.pos, e); this.camAt.lerpVectors(a0, v.at, e); this.camera.fov = f0 + (v.fov - f0) * e; this.camera.updateProjectionMatrix(); });
    this.tweening = false;
  }

  /** Lay out seats: you at the front (first person), opponents around the far side with their characters. */
  setup(table, { looks = {} } = {}) {
    for (const st of this.seats) { this.scene.remove(st.group); if (st.char) this.scene.remove(st.char.group); }
    this.seats = [];
    const n = table.players.length - 1;
    table.players.forEach((p, i) => {
      let x, z, ang;
      if (p.human) { x = -0.3; z = 2.45; ang = 0; }
      else {
        const k = i - 1, spread = n === 1 ? 0 : (n === 2 ? 0.62 : 0.95);
        ang = n === 1 ? 0 : -spread + (2 * spread * k) / (n - 1);
        x = Math.sin(ang) * 2.25; z = -Math.cos(ang) * 2.25;
      }
      const group = new THREE.Group(); group.position.set(x, 0, z); group.rotation.y = -ang;
      this.scene.add(group);
      const cup = new THREE.Group();
      const outer = new THREE.Mesh(this.cupGeo, this.cupMat); outer.castShadow = true;
      const capTop = new THREE.Mesh(new THREE.CircleGeometry(0.52, 24), this.cupMat); capTop.rotation.x = -Math.PI / 2; capTop.position.y = 0.95;
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.645, 0.03, 6, 24), new THREE.MeshStandardMaterial({ color: p.boss ? '#c9a24a' : '#3b1d10', metalness: p.boss ? .8 : 0, roughness: .4 }));
      band.rotation.x = Math.PI / 2; band.position.y = 0.12;
      cup.add(outer, capTop, band);
      cup.scale.setScalar(1.15);
      group.add(cup);
      const dice = new THREE.Group(); group.add(dice);
      let char = null;
      if (!p.human) {
        const look = looks[p.id] || LOOKS[p.boss] || LOOKS[p.name] || LOOKS.Moss;
        char = new Character(look, { scale: 1.5 });
        // Sit behind the table edge, facing the middle.
        const r = 4.15;
        char.group.position.set(Math.sin(ang) * r, -0.05, -Math.cos(ang) * r);
        char.group.rotation.y = -ang;
        char.group.traverse(o => { if (o.isMesh) o.castShadow = true; });
        this.scene.add(char.group);
      }
      this.seats.push({ id: p.id, human: !!p.human, group, cup, dice, meshes: [], lifted: false, char });
    });
  }

  character(id) { return this.seat(id)?.char || null; }
  seat(id) { return this.seats.find(s => s.id === id); }

  /** Screen position (CSS px) of a seat, for name tags. */
  screenPos(id, lift = 1.4) {
    const st = this.seat(id); if (!st) return null;
    const anchor = st.char ? st.char.group : st.group;
    const v = new THREE.Vector3(0, st.char ? 2.45 : lift, 0).applyMatrix4(anchor.matrixWorld).project(this.camera);
    const r = this.canvas.getBoundingClientRect();
    return { x: r.left + (v.x * .5 + .5) * r.width, y: r.top + (-v.y * .5 + .5) * r.height };
  }

  tween(ms, fn, done) {
    return new Promise(res => this.tweens.push({ t0: performance.now(), ms, fn, done: () => { done?.(); res(); } }));
  }
  shake(amp = 0.25, ms = 400) { this.shakeAmp = amp; this.shakeT = ms; }

  /** Dice positions in a loose cluster at a seat. */
  layout(count, spread = 0.56) {
    const out = [];
    const cols = Math.min(count, count > 4 ? 3 : count);
    for (let i = 0; i < count; i++) {
      const row = Math.floor(i / cols), col = i % cols, inRow = Math.min(cols, count - row * cols);
      out.push([(col - (inRow - 1) / 2) * spread, (row - (Math.ceil(count / cols) - 1) / 2) * spread]);
    }
    return out;
  }

  quatFor(value, yaw) {
    const i = SIDE_VALUES.indexOf(value);
    const n = new THREE.Vector3(...SIDE_NORMALS[i]);
    const q = new THREE.Quaternion().setFromUnitVectors(n, new THREE.Vector3(0, 1, 0));
    return new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw).multiply(q);
  }

  buildDice(st, dice, { hideSixes = false } = {}) {
    st.dice.clear(); st.meshes = [];
    const spots = this.layout(dice.length, st.human ? 0.8 : 0.66);
    dice.forEach((d, i) => {
      let mats = dieMaterials(d);
      const showFace = d.type === 'lead' ? 1 : d.face;
      // Split dice and hidden sixes get a custom top face.
      if (d.type === 'split' || (hideSixes && d.face === 6 && d.type !== 'split')) {
        const top = SIDE_VALUES.indexOf(showFace);
        mats = [...mats];
        const look = DIE_LOOK[d.type];
        const m = mats[top].clone();
        m.map = tex(faceCanvas(look, showFace, d.type === 'split' ? { split: [d.face, d.face2] } : { question: true }));
        mats[top] = m;
      }
      const m = new THREE.Mesh(this.dieGeo, mats);
      m.castShadow = true; m.receiveShadow = true;
      m.position.set(spots[i][0], 0.3, spots[i][1]);
      m.quaternion.copy(this.quatFor(showFace, (Math.random() - .5) * 0.5));
      m.userData = { die: d, base: m.position.clone() };
      st.dice.add(m); st.meshes.push(m);
    });
  }

  async liftCup(st, up = true, ms = 420) {
    if (st.lifted === up) return;
    st.lifted = up;
    const c = st.cup;
    // World-space resting spot when lifted: yours goes up and to the right, theirs up and back.
    const worldOff = st.human ? new THREE.Vector3(2.25, 0, 0.55) : new THREE.Vector3(0, 1.4, -0.95);
    const local = worldOff.applyQuaternion(st.group.quaternion.clone().invert());
    const p0 = c.position.clone(), r0 = c.rotation.x;
    const p1 = up ? local : new THREE.Vector3(0, 0, 0);
    const r1 = up ? (st.human ? 0 : -0.35) : 0;
    await this.tween(ms, t => { const e = easeInOut(t); c.position.lerpVectors(p0, p1, e); c.rotation.x = r0 + (r1 - r0) * e; });
  }

  /** Roll: every cup comes down and rattles, then yours lifts and your dice tumble into place. */
  async roll(table) {
    const h = table.human;
    await Promise.all(this.seats.map(st => this.liftCup(st, false, 260)));
    for (const st of this.seats) {
      const p = table.players.find(q => q.id === st.id);
      this.buildDice(st, p.out ? [] : p.dice, { hideSixes: st.human && table.rules.hideSixes });
      st.dice.visible = !p.out && st.human;   // opponents' dice stay hidden under their cups
      st.cup.visible = !p.out;
    }
    // Rattle all cups.
    await this.tween(700, t => {
      for (const st of this.seats) {
        st.cup.position.x = Math.sin(t * 60 + st.group.position.x * 3) * 0.08 * (1 - t);
        st.cup.rotation.z = Math.sin(t * 47 + st.group.position.z) * 0.12 * (1 - t);
      }
    }, () => this.seats.forEach(st => { st.cup.position.x = 0; st.cup.rotation.z = 0; }));
    const mine = this.seat(h.id);
    if (!h.out) {
      // Tumble: start from a random spin and settle on the real face.
      const starts = mine.meshes.map(m => ({ q0: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6)), q1: m.quaternion.clone(), p: m.userData.base.clone() }));
      mine.meshes.forEach((m, i) => m.quaternion.copy(starts[i].q0));
      this.liftCup(mine, true, 380);
      await this.tween(620, t => {
        mine.meshes.forEach((m, i) => {
          const s = starts[i], e = ease(Math.min(1, t * 1.1 + i * 0.03));
          m.quaternion.slerpQuaternions(s.q0, s.q1, e);
          m.position.y = 0.3 + Math.abs(Math.sin(e * Math.PI * 2.2)) * 0.6 * (1 - e);
        });
      });
    }
  }

  /** Re-show your dice after a reroll (Fidget, Shake Again, Swap). */
  async refreshMine(table) {
    const st = this.seat(table.human.id);
    const before = st.meshes.map(m => m.userData.die.face);
    this.buildDice(st, table.human.dice, { hideSixes: table.rules.hideSixes });
    await this.tween(360, t => st.meshes.forEach((m, i) => {
      if (before[i] === m.userData.die.face && m.userData.die.type !== 'split') return;
      m.position.y = 0.3 + Math.sin(t * Math.PI) * 0.6; m.rotation.x += 0.4; if (t === 1) m.quaternion.copy(this.quatFor(m.userData.die.type === 'lead' ? 1 : m.userData.die.face, 0));
    }));
  }

  /** Peeked opponent dice float above their cup, facing you. */
  showKnown(table) {
    for (const st of this.seats) {
      if (st.human) continue;
      st.group.children.filter(c => c.userData.peek).forEach(c => st.group.remove(c));
      const p = table.players.find(q => q.id === st.id);
      const known = p.dice.filter(d => table.known.has(d.id));
      known.forEach((d, i) => {
        const m = new THREE.Mesh(this.dieGeo, dieMaterials(d));
        m.scale.setScalar(0.8);
        m.position.set((i - (known.length - 1) / 2) * 0.5, 1.75, 0.2);
        m.quaternion.copy(this.quatFor(d.type === 'lead' ? 1 : d.face, 0));
        m.rotateX(0.7);
        m.userData.peek = true;
        st.group.add(m);
      });
    }
  }

  /** Reveal: lift every cup and light up the dice that count toward the bid. */
  async reveal(table, res, countFn) {
    for (const st of this.seats) st.group.children.filter(c => c.userData.peek).forEach(c => st.group.remove(c));
    // Show sixes for real at the reveal.
    const h = this.seat(table.human.id);
    if (table.rules.hideSixes) this.buildDice(h, h.meshes.map(m => m.userData.die));
    for (const st of this.seats) st.dice.visible = st.meshes.length > 0;
    await Promise.all(this.seats.map(st => st.cup.visible ? this.liftCup(st, true, 480) : null));
    for (const st of this.seats) for (const m of st.meshes) {
      const n = countFn(m.userData.die, st.id);
      m.userData.counts = n;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      m.material = mats.map(x => { const c = x.clone(); if (!n) { c.color = new THREE.Color('#555'); } else { c.emissive = new THREE.Color('#ffb347'); c.emissiveIntensity = 0.35; } return c; });
    }
    await this.tween(500, t => { for (const st of this.seats) for (const m of st.meshes) if (m.userData.counts) m.position.y = 0.3 + Math.sin(t * Math.PI) * 0.35; });
  }

  /** A lost die flies off the table; a won-back die drops in. */
  async loseDie(id, die) {
    const st = this.seat(id); if (!st) return;
    const m = st.meshes.find(x => x.userData.die.id === die.id) || st.meshes.at(-1);
    if (!m) return;
    const p0 = m.position.clone(), shatter = die.type === 'glass';
    await this.tween(520, t => {
      m.position.set(p0.x + t * 1.5, p0.y + Math.sin(t * Math.PI) * 1.2, p0.z + t * 1.8);
      m.rotation.x += 0.3; m.rotation.z += 0.2;
      if (shatter) m.scale.setScalar(1 + t * 0.6);
      m.material.forEach?.(x => { x.transparent = true; x.opacity = 1 - t; });
    });
    st.dice.remove(m); st.meshes.splice(st.meshes.indexOf(m), 1);
  }

  frame() {
    if (this.paused) { this.clock.getDelta(); return; }
    const now = performance.now();
    this.tweens = this.tweens.filter(tw => {
      const t = Math.min(1, (now - tw.t0) / tw.ms);
      tw.fn(t);
      if (t >= 1) { tw.done(); return false; }
      return true;
    });
    const dt = this.clock.getDelta();
    let sx = 0, sy = 0;
    if (this.shakeT > 0) {
      this.shakeT -= dt * 1000;
      const a = this.shakeAmp * Math.max(0, this.shakeT / 400);
      sx = (Math.random() - .5) * a; sy = (Math.random() - .5) * a;
    }
    const t = now / 1000;
    for (const st of this.seats) st.char?.update(dt);
    const dp = this.dust.geometry.attributes.position;
    for (let i = 0; i < dp.count; i++) { let y = dp.getY(i) - dt * 0.05; if (y < 0) y = 6; dp.setY(i, y); dp.setX(i, dp.getX(i) + Math.sin(t * .3 + i) * dt * 0.02); }
    dp.needsUpdate = true;
    // Neon hum: a little flicker now and then.
    const fl = Math.random() < 0.015 ? 0.25 : 1;
    this.neonA.material.opacity = fl; this.neonLights[0].intensity = 18 * fl;
    this.camera.position.set(this.camPos.x + sx + Math.sin(t * .35) * .05, this.camPos.y + sy, this.camPos.z);
    this.camera.lookAt(this.camAt);
    this.renderer.render(this.scene, this.camera);
  }
}
