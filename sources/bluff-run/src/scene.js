// Bluff Run 3D table: felt, leather cups, and dice that tumble onto the face they rolled.
// Rendered at a low resolution and scaled up with hard pixels, then a CRT pass on top.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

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
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = look.body; g.fillRect(0, 0, 64, 64);
  g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, 60, 64, 4); g.fillRect(60, 0, 4, 64);
  g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, 0, 64, 3); g.fillRect(0, 0, 3, 64);
  if (opts.question) { g.fillStyle = look.pip; g.font = 'bold 44px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 32, 34); return c; }
  const draw = (v, x0, w, col) => { g.fillStyle = col; for (const [x, y] of PIPS[v]) { g.fillRect(Math.round(x0 + x * w - 5), Math.round(y * 64 - 5), 10, 10); } };
  if (opts.split) {
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(31, 4, 2, 56);
    const drawHalf = (v, x0) => { g.fillStyle = look.pip; for (const [x, y] of PIPS[v]) g.fillRect(Math.round(x0 + x * 32 - 3), Math.round(y * 64 - 3), 6, 6); };
    drawHalf(opts.split[0], 0); drawHalf(opts.split[1], 32);
    return c;
  }
  draw(value, 0, 64, opts.hot ? look.hot : look.pip);
  return c;
}

function tex(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace;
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

const CRT = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, res: { value: new THREE.Vector2(1, 1) }, shake: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float time; uniform vec2 res; uniform float shake; varying vec2 vUv;
    void main(){
      vec2 uv = vUv;
      vec2 cc = uv - .5; float d = dot(cc, cc);
      uv = .5 + cc * (1. + .045 * d);                                   // slight screen curve
      float ab = .0016 + shake * .006;
      vec3 col = vec3(texture2D(tDiffuse, uv + vec2(ab,0.)).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - vec2(ab,0.)).b);
      float scan = .92 + .08 * sin(uv.y * res.y * 3.14159);              // scanlines
      col *= scan;
      col *= smoothstep(.95, .25, d * 1.6);                              // vignette
      col += .012 * sin(time * 7. + uv.y * 40.);
      if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) col = vec3(0.);
      gl_FragColor = vec4(col, 1.);
    }`
};

export class TableScene {
  constructor(canvas, { pixel = 1.75 } = {}) {
    this.canvas = canvas;
    this.pixel = pixel;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
    const s = this.scene = new THREE.Scene();
    s.background = new THREE.Color('#0d0a12');
    s.fog = new THREE.Fog('#0d0a12', 12, 22);
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 50);
    this.camBase = new THREE.Vector3(0, 7.6, 7.4);
    this.camLook = new THREE.Vector3(0, 0, 0.35);

    s.add(new THREE.HemisphereLight('#ffe8c4', '#1a1030', 0.75));
    const lamp = new THREE.SpotLight('#ffd9a0', 70, 20, 0.75, 0.55, 1.6);
    lamp.position.set(0.6, 8.5, 1.2); lamp.target.position.set(0, 0, 0);
    lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.0005;
    s.add(lamp, lamp.target);

    // Table: felt top with a little noise, and a wooden rim.
    const fc = document.createElement('canvas'); fc.width = fc.height = 128;
    const fg = fc.getContext('2d'); fg.fillStyle = '#1e6b45'; fg.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 2400; i++) { fg.fillStyle = Math.random() < .5 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.04)'; fg.fillRect(Math.random() * 128 | 0, Math.random() * 128 | 0, 1, 1); }
    const feltTex = tex(fc); feltTex.wrapS = feltTex.wrapT = THREE.RepeatWrapping; feltTex.repeat.set(6, 6);
    const felt = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 0.2, 64), new THREE.MeshStandardMaterial({ map: feltTex, roughness: 0.95 }));
    felt.position.y = -0.1; felt.receiveShadow = true; s.add(felt);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(5.65, 0.28, 12, 72), new THREE.MeshStandardMaterial({ color: '#5b331d', roughness: 0.5, metalness: 0.1 }));
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.02; rim.castShadow = true; rim.receiveShadow = true; s.add(rim);
    // Gold inlay ring on the felt.
    const ring = new THREE.Mesh(new THREE.RingGeometry(4.6, 4.66, 96), new THREE.MeshBasicMaterial({ color: '#c9a24a', transparent: true, opacity: .45 }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.002; s.add(ring);

    this.cupGeo = new THREE.LatheGeometry([[0.62, 0], [0.66, 0.05], [0.6, 0.85], [0.52, 0.95], [0.5, 0.95], [0.56, 0.84], [0.6, 0.06], [0.58, 0.02]].map(([x, y]) => new THREE.Vector2(x, y)), 24);
    this.cupGeo.translate(0, 0, 0);
    this.cupMat = new THREE.MeshStandardMaterial({ color: '#6b3a22', roughness: 0.7, side: THREE.DoubleSide });
    this.cupInMat = new THREE.MeshStandardMaterial({ color: '#2a140b', roughness: 0.9 });
    this.dieGeo = new RoundedBoxGeometry(0.6, 0.6, 0.6, 3, 0.09);

    this.seats = [];
    this.tweens = [];
    this.shakeT = 0; this.shakeAmp = 0;
    this.clock = new THREE.Clock();

    const comp = this.composer = new EffectComposer(r);
    comp.addPass(new RenderPass(s, this.camera));
    this.crt = new ShaderPass(CRT); comp.addPass(this.crt);
    comp.addPass(new OutputPass());

    this.resize();
    addEventListener('resize', () => this.resize());
    const loop = () => { requestAnimationFrame(loop); this.frame(); };
    loop();
  }

  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    const pr = 1 / this.pixel;
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(pr);
    this.composer.setSize(w, h);
    this.crt.uniforms.res.value.set(w * pr, h * pr);
    this.camera.aspect = w / h;
    // Frame the whole table: opponents along the top, your dice near the bottom edge.
    const aspect = w / h;
    const portrait = aspect < 1.05;
    this.camBase.set(0, portrait ? 11.5 : 8.6, portrait ? 6.2 : 6.4);
    this.camera.fov = portrait ? Math.min(62, 44 / Math.max(.55, aspect)) : 40;
    this.camLook.set(0, 0, portrait ? 0.35 : 0.2);
    this.camera.updateProjectionMatrix();
  }

  /** Lay out seats: you at the front, opponents around the far side. */
  setup(table) {
    for (const st of this.seats) this.scene.remove(st.group);
    this.seats = [];
    const n = table.players.length - 1;
    table.players.forEach((p, i) => {
      let x, z, ang;
      if (p.human) { x = -0.35; z = 2.8; ang = 0; }
      else {
        const k = i - 1, spread = n === 1 ? 0 : (n === 2 ? 0.9 : 1.25);
        const a = n === 1 ? 0 : -spread + (2 * spread * k) / (n - 1);
        x = Math.sin(a) * 3.0; z = -Math.cos(a) * 2.5 - 0.2; ang = a;
      }
      const group = new THREE.Group(); group.position.set(x, 0, z); group.rotation.y = -ang;
      this.scene.add(group);
      const cup = new THREE.Group();
      const outer = new THREE.Mesh(this.cupGeo, this.cupMat); outer.castShadow = true;
      const top = new THREE.Mesh(new THREE.CircleGeometry(0.52, 24), this.cupMat); top.rotation.x = -Math.PI / 2; top.position.y = 0.95;
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.645, 0.03, 6, 24), new THREE.MeshStandardMaterial({ color: p.boss ? '#c9a24a' : '#3b1d10', metalness: p.boss ? .8 : 0, roughness: .4 }));
      band.rotation.x = Math.PI / 2; band.position.y = 0.12;
      cup.add(outer, top, band);
      // The lathe is built mouth-down, so it already sits over the dice like a shaker cup.
      cup.scale.setScalar(1.25);
      group.add(cup);
      const dice = new THREE.Group(); group.add(dice);
      this.seats.push({ id: p.id, human: !!p.human, group, cup, dice, meshes: [], lifted: false });
    });
  }

  seat(id) { return this.seats.find(s => s.id === id); }

  /** Screen position (CSS px) of a seat, for name tags. */
  screenPos(id, lift = 1.4) {
    const st = this.seat(id); if (!st) return null;
    const v = new THREE.Vector3(0, lift, 0).applyMatrix4(st.group.matrixWorld).project(this.camera);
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
    const worldOff = st.human ? new THREE.Vector3(1.9, 0.9, -0.5) : new THREE.Vector3(0, 1.4, -0.95);
    const local = worldOff.applyQuaternion(st.group.quaternion.clone().invert());
    const p0 = c.position.clone(), r0 = c.rotation.x;
    const p1 = up ? local : new THREE.Vector3(0, 0, 0);
    const r1 = up ? -0.35 : 0;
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
    this.crt.uniforms.shake.value = this.shakeT > 0 ? 1 : 0;
    this.crt.uniforms.time.value = now / 1000;
    const t = now / 1000;
    this.camera.position.set(this.camBase.x + sx + Math.sin(t * .3) * .08, this.camBase.y + sy, this.camBase.z);
    this.camera.lookAt(this.camLook);
    this.composer.render();
  }
}
