// Bluff Run 3D table: felt, leather cups, and dice that tumble onto the face they rolled.
// A dim tavern: one lamp over a felt-topped table, neon behind the bar, animal regulars in their seats.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Character, LOOKS } from './characters.js';
import { dieCount } from './engine.js';

const PIPS = { 1: [[.5, .5]], 2: [[.27, .27], [.73, .73]], 3: [[.27, .27], [.5, .5], [.73, .73]],
  4: [[.27, .27], [.73, .27], [.27, .73], [.73, .73]], 5: [[.27, .27], [.73, .27], [.5, .5], [.27, .73], [.73, .73]],
  6: [[.27, .25], [.73, .25], [.27, .5], [.73, .5], [.27, .75], [.73, .75]] };

export const DIE_LOOK = {
  standard: { body: '#efe6cf', pip: '#1d1a17' },
  loaded:   { body: '#b3262d', pip: '#fff4e0', hot: '#ffcc33' },
  glass:    { body: '#9fd8ff', pip: '#0f3c63' },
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
const _look = new THREE.Vector3(), _scr = new THREE.Vector3();
const easeInOut = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Detail steps, sharpest first: [pixel ratio cap, shadow map redraws every N frames].
const STEPS = [[2, 1], [1.5, 2], [1.2, 3], [0.95, 4]];
const GFX = 'bluff-run-gfx';

export class TableScene {
  constructor(canvas) {
    this.canvas = canvas;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.2;
    const s = this.scene = new THREE.Scene();
    s.background = new THREE.Color('#0b0807');
    s.fog = new THREE.Fog('#120b09', 12, 34);
    this.camera = new THREE.PerspectiveCamera(55, 1, 0.1, 60);
    this.mode = 'seat';
    this.camPos = new THREE.Vector3(); this.camAt = new THREE.Vector3();
    this.views = {};

    // Light: one warm lamp over the table, dim fill, and two coloured neon signs behind.
    s.add(new THREE.HemisphereLight('#ffe0bb', '#3a2430', 0.75));
    const lamp = this.lamp = new THREE.SpotLight('#ffcf8a', 160, 18, 0.72, 0.5, 1.4);
    lamp.position.set(0, 6.2, 0); lamp.target.position.set(0, 0, 0.2);
    lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.0004; lamp.shadow.radius = 4;
    s.add(lamp, lamp.target);
    // Soft warm fill from your side of the table so the regulars' faces read.
    const fill = new THREE.DirectionalLight('#ffdcb8', 1.25); fill.position.set(0, 4, 9); s.add(fill);

    // Lamp fixture: cord, green enamel shade, glowing bulb.
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 4, 6), new THREE.MeshStandardMaterial({ color: '#111' }));
    cord.position.set(0, 9, 0); s.add(cord);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.9, 0.6, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#2f5a3e', side: THREE.DoubleSide, roughness: .5, metalness: .3 }));
    shade.position.set(0, 6.8, 0); s.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff1c8' }));
    bulb.position.set(0, 6.55, 0); s.add(bulb);

    // Room: wood floor, brick walls, a back bar with bottles, neon signs.
    // The wall's light is painted into its texture (lamps, neon glow, pictures), so it costs nothing to draw.
    const brick = document.createElement('canvas'); brick.width = 2048; brick.height = 512;
    const bg = brick.getContext('2d'); bg.fillStyle = '#2a1510'; bg.fillRect(0, 0, 2048, 512);
    for (let y = 0; y < 32; y++) for (let x = 0; x < 65; x++) {
      bg.fillStyle = `hsl(${8 + Math.random() * 12},${34 + Math.random() * 16}%,${15 + Math.random() * 8}%)`;
      bg.fillRect(x * 32 + (y % 2) * 16 - 16 + 1, y * 16 + 1, 30, 14);
    }
    const pool = (x, y, r, col, k) => { const g = bg.createRadialGradient(x, y, 4, x, y, r); g.addColorStop(0, col + k); g.addColorStop(1, col + '00'); bg.fillStyle = g; bg.fillRect(x - r, y - r, 2 * r, 2 * r); };
    // On the inside of the cylinder the far wall (behind the regulars) is at the middle of the texture.
    const frame = (x, y, w, h, hue) => { bg.fillStyle = '#7a5a24'; bg.fillRect(x - 6, y - 6, w + 12, h + 12); bg.fillStyle = `hsl(${hue},25%,20%)`; bg.fillRect(x, y, w, h);
      bg.fillStyle = `hsl(${hue + 20},35%,36%)`; bg.beginPath(); bg.arc(x + w / 2, y + h * .45, w * .2, 0, 7); bg.fill(); bg.beginPath(); bg.ellipse(x + w / 2, y + h, w * .34, h * .34, 0, Math.PI, 0); bg.fill(); };
    bg.globalCompositeOperation = 'source-over';
    [[560, 225, 62, 78, 20], [668, 245, 48, 60, 190], [1330, 235, 52, 66, 90], [1420, 220, 64, 80, 330], [250, 230, 60, 76, 40], [1740, 235, 60, 76, 210]].forEach(f => frame(...f));
    bg.globalCompositeOperation = 'lighter';
    for (const x of [120, 480, 760, 1290, 1560, 1900]) { pool(x, 190, 190, '#ff9a3c', '66'); pool(x, 190, 40, '#ffe0a0', 'cc'); }
    pool(900, 110, 260, '#ff4f8b', '55'); pool(1150, 110, 260, '#39d0c0', '44');
    bg.globalCompositeOperation = 'source-over';
    for (const x of [120, 480, 760, 1290, 1560, 1900]) { bg.fillStyle = '#c9a24a'; bg.fillRect(x - 5, 196, 10, 26); bg.fillStyle = '#ffe9b8'; bg.beginPath(); bg.moveTo(x - 16, 198); bg.lineTo(x + 16, 198); bg.lineTo(x + 9, 168); bg.lineTo(x - 9, 168); bg.fill(); }
    const down = bg.createLinearGradient(0, 0, 0, 512); down.addColorStop(0, '#0b0807ee'); down.addColorStop(.3, '#0b080700'); down.addColorStop(.6, '#0b080722'); down.addColorStop(1, '#0b0807dd'); bg.fillStyle = down; bg.fillRect(0, 0, 2048, 512);
    const brickTex = new THREE.CanvasTexture(brick); brickTex.colorSpace = THREE.SRGBColorSpace; brickTex.wrapS = THREE.RepeatWrapping;
    const walls = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 12, 48, 1, true), new THREE.MeshBasicMaterial({ map: brickTex, side: THREE.BackSide, fog: false }));
    walls.position.y = 3.5; s.add(walls);
    const wood = (w, h, base, lines) => {
      const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      for (let i = 0; i < lines; i++) { g.strokeStyle = `rgba(0,0,0,${0.08 + Math.random() * 0.12})`; g.lineWidth = 1 + Math.random() * 2; g.beginPath(); const y = Math.random() * h; g.moveTo(0, y); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x / 30 + i) * 3); g.stroke(); }
      for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(255,230,190,.05)'; g.beginPath(); const x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); g.lineTo(x + Math.random() * 40 - 20, y + Math.random() * 6); g.stroke(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
    };
    const floorTex = wood(256, 256, '#3a2418', 60); floorTex.repeat.set(6, 6);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 48), new THREE.MeshLambertMaterial({ map: floorTex }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -2.6; s.add(floor);
    // Back bar: counter and shelves of bottles, behind the opponents.
    const bar = new THREE.Group(); bar.position.set(0, -2.6, -10.5); s.add(bar);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(14, 2.2, 1.2), new THREE.MeshLambertMaterial({ map: wood(256, 64, '#6a4026', 20) }));
    counter.position.y = 1.1; bar.add(counter);
    // A warm glow behind the shelves, then every bottle in two draw calls.
    const gc = document.createElement('canvas'); gc.width = 128; gc.height = 64; const gg = gc.getContext('2d');
    const gr = gg.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#5a2c12'); gr.addColorStop(.5, '#c8782c'); gr.addColorStop(1, '#6a3416'); gg.fillStyle = gr; gg.fillRect(0, 0, 128, 64);
    const gx = gg.createLinearGradient(0, 0, 128, 0); gx.addColorStop(0, '#1a0d08'); gx.addColorStop(.2, '#1a0d0800'); gx.addColorStop(.8, '#1a0d0800'); gx.addColorStop(1, '#1a0d08'); gg.fillStyle = gx; gg.fillRect(0, 0, 128, 64);
    const glowTex = new THREE.CanvasTexture(gc); glowTex.colorSpace = THREE.SRGBColorSpace;
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(12, 4), new THREE.MeshBasicMaterial({ map: glowTex, fog: false })); glow.position.set(0, 5.4, -1.3); bar.add(glow);
    const bottleColors = ['#3f9a50', '#b8591c', '#b9d8ea', '#93303a', '#e8bf56', '#3d6f9e'];
    const N = 54, dull = new THREE.MeshLambertMaterial({ emissive: '#ffffff', emissiveIntensity: .06 });
    const bodies = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.13, 0.15, 1, 8), dull, N), necks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.04, 0.06, 0.25, 6), dull, N);
    const mx = new THREE.Matrix4(), tint = new THREE.Color(); let bi = 0;
    for (let shelf = 0; shelf < 3; shelf++) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(12, 0.12, 0.7), new THREE.MeshLambertMaterial({ color: '#4a2c1a' }));
      plank.position.set(0, 3.6 + shelf * 1.3, -0.9); bar.add(plank);
      for (let i = 0; i < 18; i++, bi++) {
        const h = 0.6 + ((i * 13 + shelf) % 5) * 0.08, x = -5.5 + i * 0.65, y = 3.66 + shelf * 1.3 + h / 2;
        tint.set(bottleColors[(i * 7 + shelf * 3) % bottleColors.length]);
        bodies.setMatrixAt(bi, mx.makeScale(1, h, 1).setPosition(x, y, -0.9)); bodies.setColorAt(bi, tint);
        necks.setMatrixAt(bi, mx.makeScale(1, 1, 1).setPosition(x, y + h / 2 + 0.12, -0.9)); necks.setColorAt(bi, tint);
      }
    }
    bar.add(bodies, necks);
    // Neon signs.
    const neon = (text, color, w) => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
      g.font = '700 92px "Bebas Neue", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.shadowColor = color; g.shadowBlur = 28; g.fillStyle = color; g.fillText(text, 256, 68); g.shadowBlur = 8; g.fillStyle = '#fff'; g.globalAlpha = .55; g.fillText(text, 256, 68);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      return new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false }));
    };
    this.neonA = neon('BLUFF', '#ff4f8b', 4.2); this.neonA.position.set(-2.6, 7.6, -10.9); s.add(this.neonA);
    this.neonB = neon('RUN', '#39d0c0', 3.0); this.neonB.position.set(2.8, 7.6, -10.9); s.add(this.neonB);
    // Two soft coloured rims from the neon, so the regulars stand out from the wall.
    const pinkL = new THREE.DirectionalLight('#ff4f8b', .9); pinkL.position.set(-6, 5, -8); s.add(pinkL);
    const tealL = new THREE.DirectionalLight('#39d0c0', .7); tealL.position.set(6, 5, -8); s.add(tealL);
    this.neonLights = [pinkL, tealL];

    // Table: round, dark wood with a worn green felt inset and a brass rim.
    const top = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.3, 0.3, 64), new THREE.MeshStandardMaterial({ map: wood(512, 512, '#4a2a17', 90), roughness: .55 }));
    top.position.y = -0.15; top.receiveShadow = true; top.castShadow = true; s.add(top);
    const fc = document.createElement('canvas'); fc.width = fc.height = 256;
    const fg = fc.getContext('2d'); const grd = fg.createRadialGradient(128, 128, 20, 128, 128, 128); grd.addColorStop(0, '#2f7a50'); grd.addColorStop(1, '#1b4a31'); fg.fillStyle = grd; fg.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5000; i++) { fg.fillStyle = Math.random() < .5 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.035)'; fg.fillRect(Math.random() * 256, Math.random() * 256, 1, 1); }
    for (let i = 0; i < 14; i++) { fg.strokeStyle = 'rgba(0,0,0,.18)'; fg.lineWidth = 2; fg.beginPath(); const x = Math.random() * 256, y = Math.random() * 256; fg.arc(x, y, 10 + Math.random() * 8, 0, 6.3); fg.stroke(); }
    const feltTex = new THREE.CanvasTexture(fc); feltTex.colorSpace = THREE.SRGBColorSpace;
    const felt = new THREE.Mesh(new THREE.CircleGeometry(3.7, 64), new THREE.MeshLambertMaterial({ map: feltTex }));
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
    const nuts = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 6, 4), new THREE.MeshLambertMaterial({ color: '#c99a5a' }), 14);
    for (let i = 0; i < 14; i++) nuts.setMatrixAt(i, mx.makeTranslation(-2.8 + (Math.random() - .5) * .45, 0.3 + Math.random() * .1, -1.2 + (Math.random() - .5) * .45));
    s.add(nuts);

    // Dust drifting through the lamp light.
    const dustGeo = new THREE.BufferGeometry(); const n = 120, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, rr = Math.random() * 3; pos.set([Math.cos(a) * rr, Math.random() * 6, Math.sin(a) * rr], i * 3); }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: '#ffe2b0', size: 0.035, transparent: true, opacity: .55, depthWrite: false }));
    s.add(this.dust);

    this.cupGeo = new THREE.LatheGeometry([[0.62, 0], [0.66, 0.05], [0.6, 0.85], [0.52, 0.95], [0.5, 0.95], [0.56, 0.84], [0.6, 0.06], [0.58, 0.02]].map(([x, y]) => new THREE.Vector2(x, y)), 24);
    this.cupMat = new THREE.MeshStandardMaterial({ color: '#6b3a22', roughness: 0.7, side: THREE.DoubleSide });
    this.dieGeo = new RoundedBoxGeometry(0.6, 0.6, 0.6, 3, 0.09);

    this.rate = 1;          // the speed setting: less is quicker
    this.hurry = false;     // a tap during a reveal fast-forwards it
    this.gfx = 'auto'; this.step = 0; this.slow = []; this.tick = 0;
    try { this.step = Math.min(STEPS.length - 1, +localStorage.getItem(GFX) || 0); } catch {}
    // Draw near things first and the big surfaces behind them last, so hidden pixels are never shaded.
    felt.renderOrder = 1; top.renderOrder = 2; bar.traverse(o => { o.renderOrder = 3; }); floor.renderOrder = 4; walls.renderOrder = 5;

    this.seats = [];
    this.tweens = [];
    this.shakeT = 0; this.shakeAmp = 0;
    this.clock = new THREE.Timer ? { t: performance.now(), getDelta() { const n = performance.now(), d = (n - this.t) / 1000; this.t = n; return Math.min(d, 0.1); } } : new THREE.Clock();
    this.setDetail('auto');
    this.setView('seat', 0);
    addEventListener('resize', () => this.resize());
    const loop = () => { requestAnimationFrame(loop); this.frame(); };
    loop();
  }

  /** 'auto' starts sharp and steps down until it runs smoothly; 'sharp' and 'smooth' are fixed. */
  setDetail(mode) {
    this.gfx = mode;
    if (mode !== 'auto') this.step = mode === 'sharp' ? 0 : 3;
    else { try { this.step = Math.min(STEPS.length - 1, +localStorage.getItem(GFX) || 0); } catch { this.step = 0; } }
    this.slow = [];
    this.applyDetail();
  }
  applyDetail() {
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, STEPS[this.step][0]));
    this.resize();
  }
  /** Watch real frame times, and drop a step if most of the last couple of seconds ran under about 40 a second. */
  watchSpeed(ms) {
    if (this.gfx !== 'auto' || this.step >= STEPS.length - 1 || document.hidden || ms > 250) return;
    this.slow.push(ms);
    if (this.slow.length < 90) return;
    const mid = this.slow.sort((a, b) => a - b)[45]; this.slow = [];
    if (mid > 25) { this.step++; try { localStorage.setItem(GFX, this.step); } catch {} this.applyDetail(); }
  }

  resize() {
    this.rect = this.canvas.getBoundingClientRect();
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    const a = w / h, narrow = a < 1.05;
    // Keep the same width of table in shot whatever the shape: a narrow stage gets a taller field of view.
    const fit = (half, least) => 2 * Math.atan(Math.max(half / a, least)) * 180 / Math.PI;
    // Seated: across the table at the opponents, your dice at the bottom. Top: looking down for reveals.
    this.views = {
      seat: { pos: new THREE.Vector3(0, narrow ? 4.3 : 4.1, narrow ? 7.5 : 7.4), at: new THREE.Vector3(0, narrow ? 1.35 : 1.05, -1.6), fov: fit(.485, .44) },
      top: { pos: new THREE.Vector3(0, 10.4, 5.6), at: new THREE.Vector3(0, 0, -0.2), fov: fit(.45, .44) }
    };
    if (!this.tweening) { const v = this.views[this.mode] || this.views.seat; this.camPos.copy(v.pos); this.camAt.copy(v.at); this.camera.fov = v.fov; }
    this.camera.updateProjectionMatrix();
  }

  /** A close-up of one regular, for calls and stares. Everyone else looks their way too. */
  closeUp(id, ms = 420) {
    const st = this.seat(id); if (!st?.char) return Promise.resolve();
    const g = st.char.group.position, narrow = this.camera.aspect < 1.05;
    this.views.close = { pos: new THREE.Vector3(g.x * .55, 2.7, g.z + (narrow ? 5.2 : 4.6)), at: new THREE.Vector3(g.x * .96, 1.75, g.z), fov: narrow ? 46 : 36 };
    return this.setView('close', ms);
  }
  /** Turn everyone's eyes towards a player; null means they look at you. */
  allLook(id) {
    const st = id && this.seat(id), p = st?.char ? _look.copy(st.char.group.position).setY(2) : null;
    for (const o of this.seats) o.char?.lookTo(p && o.id !== id ? p : null);
  }

  async setView(mode, ms = 650) {
    if (ms && mode === this.mode && mode !== 'close' && !this.tweening) return;
    this.mode = mode;
    const turn = this.viewTurn = (this.viewTurn || 0) + 1; // a newer move takes over from an older one
    const v = this.views[mode];
    const p0 = this.camPos.clone(), a0 = this.camAt.clone(), f0 = this.camera.fov;
    if (!ms) { this.camPos.copy(v.pos); this.camAt.copy(v.at); this.camera.fov = v.fov; this.camera.updateProjectionMatrix(); return; }
    this.tweening = true;
    await this.tween(ms, t => { if (turn !== this.viewTurn) return; const e = easeInOut(t); this.camPos.lerpVectors(p0, v.pos, e); this.camAt.lerpVectors(a0, v.at, e); this.camera.fov = f0 + (v.fov - f0) * e; this.camera.updateProjectionMatrix(); });
    if (turn === this.viewTurn) this.tweening = false;
  }

  /** Lay out seats: you at the front (first person), opponents around the far side with their characters. */
  setup(table, { looks = {} } = {}) {
    for (const st of this.seats) { this.freeDice(st); this.scene.remove(st.group); if (st.char) { this.scene.remove(st.char.group); st.char.dispose(); } }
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

  /* ---------------------------------------------------------------- cards */

  cardTexture(rank) {
    this._ctex = this._ctex || new Map();
    if (this._ctex.has(rank)) return this._ctex.get(rank);
    const W = 256, H = 360, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const round = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    if (rank === 'back') {
      g.fillStyle = '#6e1a1d'; round(0, 0, W, H, 22); g.fill();
      g.strokeStyle = '#d4a93c'; g.lineWidth = 6; round(14, 14, W - 28, H - 28, 14); g.stroke();
      g.globalAlpha = .25; g.strokeStyle = '#f1d27a'; g.lineWidth = 2;
      for (let i = -H; i < W + H; i += 18) { g.beginPath(); g.moveTo(i, 20); g.lineTo(i + H, H - 20); g.stroke(); g.beginPath(); g.moveTo(i + H, 20); g.lineTo(i, H - 20); g.stroke(); }
      g.globalAlpha = 1; g.fillStyle = '#6e1a1d'; g.beginPath(); g.arc(W / 2, H / 2, 46, 0, 7); g.fill();
      g.strokeStyle = '#d4a93c'; g.lineWidth = 5; g.stroke();
      g.fillStyle = '#d4a93c'; g.font = '400 58px "Bebas Neue", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BR', W / 2, H / 2 + 3);
    } else {
      const col = { K: '#1d2a44', Q: '#8a1c22', A: '#1d1a17', J: '#5a2a8a' }[rank];
      g.fillStyle = '#f2e7cf'; round(0, 0, W, H, 22); g.fill();
      g.strokeStyle = '#c9b28a'; g.lineWidth = 4; round(10, 10, W - 20, H - 20, 14); g.stroke();
      g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '400 64px "Bebas Neue", Impact, sans-serif';
      const label = rank === 'J' ? '★' : rank;
      g.fillText(label, 40, 50); g.save(); g.translate(W - 40, H - 50); g.rotate(Math.PI); g.fillText(label, 0, 0); g.restore();
      // Centre emblem, drawn with simple shapes.
      g.save(); g.translate(W / 2, H / 2);
      if (rank === 'K') { g.beginPath(); g.moveTo(-60, 30); g.lineTo(-60, -30); g.lineTo(-30, 5); g.lineTo(0, -45); g.lineTo(30, 5); g.lineTo(60, -30); g.lineTo(60, 30); g.closePath(); g.fill(); g.fillRect(-60, 38, 120, 14); }
      if (rank === 'Q') { for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.ellipse(0, -30, 18, 34, 0, 0, 7); g.fill(); } g.fillStyle = '#f2e7cf'; g.beginPath(); g.arc(0, 0, 16, 0, 7); g.fill(); }
      if (rank === 'A') { g.beginPath(); g.moveTo(0, -70); g.lineTo(52, 0); g.lineTo(0, 70); g.lineTo(-52, 0); g.closePath(); g.fill(); }
      if (rank === 'J') { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 30 : 72, a = i * Math.PI / 5 - Math.PI / 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); }
      g.restore();
      g.font = '400 38px "Bebas Neue", Impact, sans-serif';
      g.fillText({ K: 'KING', Q: 'QUEEN', A: 'ACE', J: 'JOKER' }[rank], W / 2, H - 52);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    this._ctex.set(rank, t);
    return t;
  }

  makeCard(rank = null) {
    const g = new THREE.Group();
    const geo = this._cgeo || (this._cgeo = new THREE.PlaneGeometry(0.72, 1.01));
    const back = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: this.cardTexture('back'), roughness: .6 }));
    const front = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: this.cardTexture(rank || 'A'), roughness: .5 }));
    front.rotation.y = Math.PI; front.visible = !!rank;
    back.castShadow = front.castShadow = true;
    g.add(back, front);
    g.userData = { front, back };
    return g;
  }
  setCardFace(card, rank) { card.userData.front.material.map = this.cardTexture(rank); card.userData.front.material.needsUpdate = true; card.userData.front.visible = true; }

  /** Card mode: no cups; a fan of card backs in front of each regular, a pile in the middle. */
  cardMode(on) {
    this.cards = on;
    for (const st of this.seats) { st.cup.visible = !on; st.dice.visible = !on && st.human; }
    if (!this.cardRoot) { this.cardRoot = new THREE.Group(); this.scene.add(this.cardRoot); }
    this.clearCards();
  }
  clearCards() {
    if (!this.cardRoot) return;
    this.cardRoot.clear();
    this.fans = new Map(); this.pile = []; this.lastPlay = [];
    if (this.tableCard) { this.scene.remove(this.tableCard); this.tableCard = null; }
  }
  /** Show each regular's hand as fanned card backs, and the table card face up. */
  dealCards(counts, tableRank) {
    this.clearCards();
    for (const st of this.seats) {
      if (st.human) continue;
      const n = counts[st.id] || 0, fan = [];
      for (let i = 0; i < n; i++) { const c = this.makeCard(); this.cardRoot.add(c); fan.push(c); }
      this.fans.set(st.id, fan);
      this.layoutFan(st);
    }
    if (tableRank) {
      const tc = this.tableCard = this.makeCard(tableRank);
      tc.scale.setScalar(1.25);
      tc.position.set(0, 0.03, -0.55); tc.rotation.set(-Math.PI / 2, 0, 0); tc.rotateY(Math.PI);
      this.scene.add(tc);
    }
  }
  layoutFan(st) {
    st.group.updateMatrixWorld(true);
    const fan = this.fans.get(st.id) || [];
    fan.forEach((c, i) => {
      const k = i - (fan.length - 1) / 2;
      const local = new THREE.Vector3(k * 0.2, 1.05 + Math.abs(k) * -0.03, -1.25 - Math.abs(k) * 0.01);
      c.position.copy(local.applyMatrix4(st.group.matrixWorld));
      c.scale.setScalar(0.85);
      c.quaternion.copy(st.group.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.25, 0, -k * 0.12)));
    });
  }
  /** Someone plays n cards face down onto the pile. */
  async playCards(id, n) {
    const st = this.seat(id); if (!st) return;
    const fan = this.fans.get(id) || [];
    const moving = [];
    for (let i = 0; i < n; i++) {
      let c = fan.pop();
      if (!c) { c = this.makeCard(); c.position.set(st.group.position.x, 0.6, st.group.position.z + (st.human ? 0.6 : 0)); c.rotation.set(-1.2, 0, 0); this.cardRoot.add(c); }
      moving.push(c);
    }
    if (st && !st.human) this.layoutFan(st);
    const base = this.pile.length;
    const starts = moving.map(c => ({ p: c.position.clone(), q: c.quaternion.clone() }));
    const ends = moving.map((c, i) => {
      const k = base + i;
      return { p: new THREE.Vector3((this.R2(k) - .5) * 0.5, 0.02 + k * 0.006, 0.35 + (this.R2(k + 7) - .5) * 0.4),
               q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, (this.R2(k + 3) - .5) * 1.2)) };
    });
    await this.tween(420, t => { const e = ease(t); moving.forEach((c, i) => { c.position.lerpVectors(starts[i].p, ends[i].p, e); c.position.y += Math.sin(t * Math.PI) * 0.5; c.quaternion.slerpQuaternions(starts[i].q, ends[i].q, e); }); });
    this.pile.push(...moving);
    this.lastPlay = moving;
  }
  R2(k) { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  /** Flip the last play face up, lit green if every card was true, red if any was a lie. */
  async revealPlay(cards, tableRank, lie) {
    const play = this.lastPlay.length ? this.lastPlay : this.pile.slice(-cards.length);
    play.forEach((c, i) => this.setCardFace(c, cards[i]?.rank || 'A'));
    const q0 = play.map(c => c.quaternion.clone()), p0 = play.map(c => c.position.clone());
    const q1 = play.map((c, i) => new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 - 0.5, Math.PI, (i - (play.length - 1) / 2) * 0.15)));
    const p1 = play.map((c, i) => new THREE.Vector3((i - (play.length - 1) / 2) * 0.85, 0.9, 0.7));
    await this.tween(600, t => { const e = easeInOut(t); play.forEach((c, i) => { c.quaternion.slerpQuaternions(q0[i], q1[i], e); c.position.lerpVectors(p0[i], p1[i], e); }); });
    play.forEach((c, i) => {
      const ok = cards[i] && (cards[i].rank === tableRank || cards[i].rank === 'J');
      const m = c.userData.front.material; m.emissive = new THREE.Color(ok ? '#1f8a4a' : '#a3211a'); m.emissiveIntensity = ok ? 0.25 : 0.45;
    });
    if (lie) this.shake(0.25);
  }

  seat(id) { return this.seats.find(s => s.id === id); }

  /** Screen position (CSS px) of a seat, for name tags. */
  screenPos(id, lift = 1.4) {
    const st = this.seat(id); if (!st) return null;
    const anchor = st.char ? st.char.group : st.group;
    const v = _scr.set(0, st.char ? 2.62 : lift, 0).applyMatrix4(anchor.matrixWorld).project(this.camera);
    const r = this.rect;
    return { x: r.left + (v.x * .5 + .5) * r.width, y: r.top + (-v.y * .5 + .5) * r.height };
  }
  /** Where a player's cup is on screen, for the bid they've put down there. */
  cupPos(id, lift = 0.7, forward = 0) {
    const st = this.seat(id); if (!st) return null;
    const v = _scr.set(0, lift, forward).applyMatrix4(st.group.matrixWorld).project(this.camera), r = this.rect;
    return { x: r.left + (v.x * .5 + .5) * r.width, y: r.top + (-v.y * .5 + .5) * r.height };
  }

  tween(ms, fn, done) {
    return new Promise(res => this.tweens.push({ t0: performance.now(), ms: Math.max(1, ms * this.rate * (this.hurry ? .25 : 1)), fn, done: () => { done?.(); res(); } }));
  }
  /** Finish everything in flight at once, when a table is left half way through. */
  flush() { this.epoch = (this.epoch || 0) + 1; const all = this.tweens; this.tweens = []; for (const t of all) { t.fn(1); t.done(); } }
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

  /** Let go of the one-off materials a seat's dice were given (glows, dimming, split faces). */
  freeDice(st) {
    const shared = new Set([...matCache.values()].flat());
    for (const m of st.meshes) for (const set of [m.material, m.userData.baseMat, m.userData.glowMat]) for (const x of [].concat(set || [])) if (!shared.has(x)) { if (x.userData.own) x.map?.dispose(); x.dispose(); }
  }

  buildDice(st, dice, { hidden = null } = {}) {
    this.freeDice(st);
    st.dice.clear(); st.meshes = [];
    const spots = this.layout(dice.length, st.human ? 0.8 : 0.66);
    dice.forEach((d, i) => {
      let mats = dieMaterials(d);
      const showFace = d.type === 'lead' ? 1 : d.face;
      // Split dice and hidden sixes get a custom top face.
      const veiled = !!hidden?.(d);
      if (d.type === 'split' || veiled) {
        const top = SIDE_VALUES.indexOf(showFace);
        mats = [...mats];
        const look = DIE_LOOK[d.type];
        const m = mats[top].clone();
        m.map = tex(faceCanvas(look, showFace, veiled ? { question: true } : { split: [d.face, d.face2] }));
        m.userData.own = true;
        mats[top] = m;
        // A hidden die must not give itself away on its other sides.
        if (veiled) mats = mats.map(() => m);
      }
      const m = new THREE.Mesh(this.dieGeo, mats);
      m.castShadow = true; m.receiveShadow = true;
      m.position.set(spots[i][0], 0.3, spots[i][1]);
      m.quaternion.copy(this.quatFor(showFace, (Math.random() - .5) * 0.5));
      m.userData = { die: d, base: m.position.clone(), baseMat: mats };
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
    const h = table.human, epoch = this.epoch;
    await Promise.all(this.seats.map(st => this.liftCup(st, false, 260)));
    if (epoch !== this.epoch) return;
    for (const st of this.seats) {
      const p = table.players.find(q => q.id === st.id);
      this.buildDice(st, p.out ? [] : p.dice, { hidden: st.human ? d => table.isHidden(d) : null });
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
    if (epoch !== this.epoch) return;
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
    this.buildDice(st, table.human.dice, { hidden: d => table.isHidden(d) });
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

  /** While you bid: your dice that count toward `face` (matching faces and wild 1s) glow. null clears it. */
  markMine(table, face) {
    const h = table?.human; const st = h && this.seat(h.id); if (!st) return;
    for (const m of st.meshes) {
      const d = m.userData.die;
      if (!m.userData.baseMat) m.userData.baseMat = m.material;
      const on = face != null && !table.isHidden(d) && dieCount(d, h.dice, face, table.rules.wild) > 0;
      if (on && !m.userData.glowMat) m.userData.glowMat = m.userData.baseMat.map(x => { const c = x.clone(); c.emissive = new THREE.Color('#ffb347'); c.emissiveIntensity = 0.45; return c; });
      m.material = on ? m.userData.glowMat : m.userData.baseMat;
    }
  }

  /**
   * Reveal: the cups lift one at a time, ending with the bidder, while the count climbs.
   * countFn(die, id) says how much a die adds; onCount(running, seatId, seatCount) hears every step.
   */
  async reveal(table, res, countFn, onCount = () => {}) {
    for (const st of this.seats) for (const m of st.meshes) if (m.userData.baseMat) m.material = m.userData.baseMat;
    for (const st of this.seats) st.group.children.filter(c => c.userData.peek).forEach(c => st.group.remove(c));
    // Your hidden dice show their real faces now.
    const h = this.seat(table.human.id);
    if (h.meshes.some(m => table.isHidden(m.userData.die))) this.buildDice(h, h.meshes.map(m => m.userData.die));
    const order = this.seats.filter(st => st.meshes.length).sort((a, b) => (a.id === res.bidder) - (b.id === res.bidder) || b.human - a.human);
    let run = 0; const epoch = this.epoch;
    for (const st of order) {
      if (epoch !== this.epoch) return;
      st.dice.visible = true;
      this.allLook(st.human ? null : st.id);
      if (st.cup.visible) await this.liftCup(st, true, st.human ? 200 : 340);
      let mine = 0;
      for (const m of st.meshes) {
        const n = countFn(m.userData.die, st.id);
        m.userData.counts = n;
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        m.material = mats.map(x => { const c = x.clone(); c.userData = {}; if (!n) c.color = new THREE.Color('#555'); else { c.emissive = new THREE.Color('#ffb347'); c.emissiveIntensity = 0.38; } return c; });
        if (!n) continue;
        mine += n; run += n;
        onCount(run, st.id, mine);
        await this.tween(170, t => { m.position.y = 0.3 + Math.sin(t * Math.PI) * 0.4; });
      }
      // Last Stand and the like can make a hand worth more than its dice.
      const real = res.perPlayer?.find(p => p.id === st.id)?.n;
      if (real != null && real !== mine) run += real - mine;
      onCount(run, st.id, real ?? mine, true);
      await this.tween(st === order.at(-1) ? 60 : 160, () => {});
    }
    this.allLook(null);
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
    const now = performance.now(), gap = now - (this.lastFrame || now); this.lastFrame = now;
    if (this.paused) { this.clock.getDelta(); return; }
    this.watchSpeed(gap);
    this.tick++;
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
    this.neonA.material.opacity = fl; this.neonLights[0].intensity = .9 * fl;
    this.camera.position.set(this.camPos.x + sx + Math.sin(t * .35) * .05, this.camPos.y + sy, this.camPos.z);
    this.camera.lookAt(this.camAt);
    if (this.tick % STEPS[this.step][1] === 0) this.renderer.shadowMap.needsUpdate = true;
    this.renderer.render(this.scene, this.camera);
  }
}
