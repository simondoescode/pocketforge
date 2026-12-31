// Popshot, step 1: the test room. One gun, moving targets, and a slider for everything that makes shooting feel good.
import * as T from './vendor/three.js';
import { KNOBS, GUNS, SLOTS, PRICES, ALL, defaults, fit, damageAt, hitsToKill, timeToKill, kick, score, heal, rayBox } from './rules.js';
import { BLOCKS, LAMPS, LANES, FITTINGS, START, PAINT, HALL, use, build, lightAt } from './room.js';
import { drawSigns } from './signs.js';
import { makeGun, worldGun } from './gun.js';
import { DEFS } from './guns.js';
import { Person } from './people.js';
import { Effects } from './fx.js';
import { Input } from './input.js';
import { place as placeButtons, editor } from './layout.js';
import { makeStreaks, ICONS } from './streaks.js';
import * as snd from './sound.js';

const $ = id => document.getElementById(id), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = t => t * t * (3 - 2 * t), R = (a, b) => a + Math.random() * (b - a);
const store = { get(k, d) { try { return { ...d, ...JSON.parse(localStorage.getItem(k)) }; } catch (e) { return { ...d }; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const VERSION = 'popshot-v5', SMALL = matchMedia('(pointer: coarse)').matches;
const DEMO = new URLSearchParams(location.search).has('demo');

const tune = store.get('popshot-tune', defaults());
const opts = store.get('popshot-opts', { full: false, tough: false, strafe: true, shootBack: false, assist: true, simple: false, layout: 'three', moved: {}, fade: .75, fixStick: false, toggleAim: true, gyro: false, invert: false, buzz: true, blood: 1, volume: .9, buttons: 1, dead: .12, sharp: 1, best: 0, room: 'arcade', scrap: 0, gun: 'l85', kit: {}, mirror: true });
if (opts.parts) { opts.kit = { l85: opts.parts, ...opts.kit }; delete opts.parts; } if (!GUNS[opts.gun]) opts.gun = 'l85';
let streaks = null; const has = () => opts.kit[opts.gun] || {}, fitted = () => opts.full || streaks?.boost ? ALL : has();
let gun = fit(tune, fitted(), opts.gun);

/* ---------- picture ---------- */
const canvas = $('view'), renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; renderer.autoClear = false;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
const scene = new T.Scene(), camera = new T.PerspectiveCamera(50, 1, .05, 80), gunScene = new T.Scene(), gunCam = new T.PerspectiveCamera(50, 1, .012, 12);
scene.background = new T.Color(.012, .018, .026); scene.fog = new T.FogExp2(new T.Color(.03, .042, .058), .016);

function environment() {
  const s = new T.Scene(); s.background = new T.Color(.05, .062, .08);
  const panel = (c, k, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(...c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  panel([1, .66, .34], 15, 1.3, 1.3, -3, 4, -1.5); panel([1, .66, .34], 11, 1.2, 1.2, 3.2, 4, 2); panel([.5, .74, 1], 3.4, 5, 1.6, -6, 2.2, 3); panel([.5, .74, 1], 4.2, 4, 1.4, 6, 2, -3);
  panel([.4, .36, .3], .28, 12, 12, 0, -3, 0); panel([.5, .74, 1], 2.4, 7, .8, 0, 2.5, -7);
  const g = new T.PMREMGenerator(renderer), t = g.fromScene(s, .035).texture; g.dispose(); return t;
}
const env = environment(); scene.environment = env; scene.environmentIntensity = .55; gunScene.environment = env; gunScene.environmentIntensity = .95;

/** Cloudy greys with cracks and stains, plus how shiny and how bumpy each spot is. */
function surface(kind) {
  const n = 512, make = () => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
  const h = new Float32Array(n * n); let amp = 1;
  for (let o = 0; o < 7; o++) {
    const c = 4 << o, g = new Float32Array(c * c).map(() => Math.random()), sx = kind === 'wood' ? .12 : 1, sy = kind === 'boards' || kind === 'panel' ? .1 : 1;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * c * sx, v = y / n * c * sy, i = u | 0, j = v | 0, a = smooth(u - i), b = smooth(v - j), q = (e, f) => g[(f % c) * c + e % c]; h[y * n + x] += amp * (lerp(lerp(q(i, j), q(i + 1, j), a), lerp(q(i, j + 1), q(i + 1, j + 1), a), b) - .5); }
    amp *= kind === 'metal' ? .5 : .62;
  }
  const map = make(), rough = make(), m = map.getContext('2d'), r = rough.getContext('2d'), a = m.createImageData(n, n), b = r.createImageData(n, n);
  for (let i = 0; i < n * n; i++) {
    const x = i % n, y = i / n | 0, v = h[i]; let c = 208 + v * 40, s = 200 + v * 60;
    if (kind === 'floor') { const wet = smooth(clamp((v + .1) * -2, 0, 1)); c = 200 + v * 34; c *= 1 - wet * .5; s = lerp(s, 40, wet); }
    if (kind === 'wood') { const p = y % 128; c = 190 + v * 120 + Math.sin(v * 26) * 13; if (p < 3) c = 45; s = 205; }
    if (kind === 'metal') { c = 215 + v * 60; s = 118 + v * 90; if (v > .52) { a.data.set([c * .6, c * .47, c * .37, 255], i * 4); b.data.set([0, 230, 0, 255], i * 4); continue; } }
    if (kind === 'lino') { const chk = ((x >> 6) + (y >> 6)) % 2, seam = x % 64 < 1.5 || y % 64 < 1.5, scuff = smooth(clamp((v + .02) * 2.4, 0, 1)); c = (chk ? 205 : 66) + v * 46; c = lerp(c, 120, scuff * .35); if (seam) c *= .55; s = 60 + scuff * 95 + v * 40; }
    if (kind === 'plaster') { const bare = v > .36; c = 214 + v * 46; s = 175 + v * 40; if (v > .335 && !bare) c = 250; if (bare) { a.data.set([232, 205, 168, 255], i * 4); b.data.set([0, 225, 0, 255], i * 4); continue; } }
    if (kind === 'boards' || kind === 'panel') { const p = x % 64; c = 196 + v * 70 + Math.sin(v * 24 + y * .02) * 8; if (p < 2.5) c = 62; else if (p < 5) c += 26; s = kind === 'panel' ? 88 + v * 60 : 180; }
    if (kind === 'concrete') { if (y % 256 < 2 || x % 512 < 2) c *= .55; c -= Math.max(0, v - .3) * 90; }
    a.data.set([c, c * .995, c * .985, 255], i * 4); b.data.set([0, clamp(s, 0, 255), 0, 255], i * 4);
  }
  m.putImageData(a, 0, 0); r.putImageData(b, 0, 0);
  if (kind === 'concrete') for (let k = 0; k < 8; k++) { m.fillStyle = 'rgba(30,28,26,.5)'; m.beginPath(); m.arc(64 + (k % 4) * 128, k < 4 ? 42 : 298, 4, 0, 7); m.fill(); }
  const t = (c, col) => { const q = new T.CanvasTexture(c); q.wrapS = q.wrapT = T.RepeatWrapping; q.anisotropy = 8; if (col) q.colorSpace = T.SRGBColorSpace; return q; };
  return { map: t(map, true), roughnessMap: t(rough) };
}
let probes, people = [], fx, model, place = new T.Group(), tick = { value: 0 }, DIM = { value: new T.Vector3(1, 1, 1) }; scene.add(place);
/** Teaches a material to use the light worked out ahead of time. `own` parts also carry their own metalness and roughness. */
function prelit(m, own, floor) {
  m.onBeforeCompile = q => {
    q.uniforms.uDim = DIM; q.vertexShader = q.vertexShader.replace('#include <common>', `#include <common>\nuniform vec3 uDim; attribute vec3 bake; varying vec3 vBake;${own ? ' attribute vec2 mr; varying vec2 vMr;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvBake = bake * uDim;${own ? ' vMr = mr;' : ''}`);
    q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vBake;${own ? ' varying vec2 vMr;' : ''}`)
      // The bumps catch the baked light too, as if it came mostly from above.
      .replace('#include <emissivemap_fragment>', 'vec3 flatN = normalize(vNormal); float tilt = dot(normal - flatN, normalize((viewMatrix * vec4(.35, .8, .3, 0.)).xyz));\ntotalEmissiveRadiance += diffuseColor.rgb * (1. - metalnessFactor * .75) * vBake * (1.12 + clamp(tilt * 1.5, -.45, .6));')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nfloat lum = dot(vBake, vec3(.33)); reflectedLight.indirectDiffuse *= 0.; reflectedLight.indirectSpecular *= clamp(.12 + lum * 1.6, 0., 1.3) * mix(vec3(1.), vBake / max(lum, .02), .6);');
    if (own) q.fragmentShader = q.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vMr.y;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vMr.x;');
    // A polished floor is partly see-through, and an upside-down room hangs beneath it.
    if (floor) q.fragmentShader = q.fragmentShader.replace('#include <opaque_fragment>', 'float glance = pow(1. - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.), 3.); diffuseColor.a = 1. - clamp((.07 + glance * .62) * smoothstep(.62, .2, roughnessFactor), 0., .72);\n#include <opaque_fragment>');
  };
  return m;
}
function dress(geo) {
  for (const k in geo) {
    const s = surface(k), m = new T.MeshStandardMaterial({ ...s, color: new T.Color(...PAINT[k]).multiplyScalar(1.35), bumpMap: s.map, bumpScale: k === 'floor' || k === 'lino' ? .12 : k === 'panel' ? .6 : 1.1, metalness: k === 'metal' ? .55 : 0, roughness: 1 });
    const shiny = k === 'lino' && opts.mirror; if (shiny) m.transparent = true; prelit(m, false, shiny);
    const mesh = new T.Mesh(geo[k], m); mesh.name = k; if (shiny) mesh.renderOrder = -1; place.add(mesh);
  }
}
function fittings() {
  const shade = [], glow = [], cold = [];
  for (const l of LAMPS) {
    if (l.kind === 'sign' || l.kind === 'window') continue;
    if (l.kind === 'amber') {
      const g = new T.CylinderGeometry(.07, .3, .2, 24, 1, true); g.translate(l.p[0], l.p[1] + .16, l.p[2]); shade.push(g);
      const c = new T.CylinderGeometry(.012, .012, HALL.h - l.p[1] - .24, 6); c.translate(l.p[0], (HALL.h + l.p[1] + .24) / 2, l.p[2]); shade.push(c.toNonIndexed ? c : c);
      const b = new T.SphereGeometry(.095, 14, 10); b.translate(l.p[0], l.p[1] + .1, l.p[2]); glow.push(b);
    } else if (l.kind === 'high') { const b = new T.BoxGeometry(.05, 1.1, 3); b.translate(Math.sign(l.p[0]) * 8.98, l.p[1], l.p[2]); cold.push(b); }
    else { const b = new T.BoxGeometry(2.4, .06, .14); b.translate(l.p[0], 5.12, l.p[2]); cold.push(b); }
  }
  place.add(new T.Mesh(T.mergeGeometries(shade), new T.MeshStandardMaterial({ color: 0x1c2421, roughness: .5, metalness: .6, side: T.DoubleSide, emissive: 0x0a0704 })));
  if (glow.length) place.add(new T.Mesh(T.mergeGeometries(glow), new T.MeshBasicMaterial({ color: new T.Color(6, 3.6, 1.6), fog: false })));
  if (cold.length) place.add(new T.Mesh(T.mergeGeometries(cold), new T.MeshBasicMaterial({ color: new T.Color(1.3, 2.1, 3.2), fog: false })));
  // Dust hanging in the light under each lamp.
  const am = LAMPS.filter(l => l.kind === 'amber'), tall = am[0].p[1] - .25, cone = new T.CylinderGeometry(.16, tall * .4, tall, 30, 1, true); cone.translate(0, -tall / 2, 0);
  const beam = new T.InstancedMesh(cone, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    vertexShader: 'varying float h; varying vec3 n, v; void main(){ h = uv.y; vec4 p = modelViewMatrix * instanceMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying float h; varying vec3 n, v; void main(){ float e = pow(abs(dot(normalize(n), normalize(v))), 2.6); gl_FragColor = vec4(vec3(1., .62, .3) * e * (pow(h, 1.7) * .105 + .006), 1.);\n#include <colorspace_fragment>\n}' }), am.length);
  const o = new T.Object3D(); am.forEach((l, i) => { o.position.set(...l.p); o.updateMatrix(); beam.setMatrixAt(i, o.matrix); }); beam.frustumCulled = false; beam.renderOrder = 3; place.add(beam);
  if (FITTINGS) furnish();
  if (opts.room !== 'range') return;
  // Distances from the firing line, stencilled on the floor.
  const top = new T.Color(), side = new T.Color();
  for (const d of [5, 10, 15, 20, 25]) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#d8a13a'; x.fillRect(0, 108, 512, 9); x.font = '600 96px "Barlow Condensed", sans-serif'; x.fillText(d + ' m', 14, 92); x.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(0,0,0,${R(.2, .9)})`; x.fillRect(R(0, 512), R(0, 128), R(1, 7), R(1, 4)); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; lightAt(probes, -6, LINE - d, top, side);
    const m = new T.Mesh(new T.PlaneGeometry(4, 1), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, color: top.clone().multiplyScalar(.75) })); m.rotation.x = -Math.PI / 2; m.position.set(-6.1, .006, LINE - d - .37); m.renderOrder = 1; place.add(m);
  }
}


const LINE = .6;
const glowMat = map => { const m = new T.MeshBasicMaterial({ map, fog: false }); m.onBeforeCompile = q => { q.uniforms.uT = tick; q.uniforms.uDim = DIM; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 kb; varying float vK; uniform float uT; uniform vec3 uDim;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK = kb.x * (kb.y > .5 ? .35 + .65 * step(.34, fract(uT * .9 + kb.y / 3.)) : 1.) * uDim.x;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vK;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= vK * 1.35;'); }; return m; };
/** Rain running down old glass, with a cold sky and a black sea behind it. */
const rain = () => new T.ShaderMaterial({ uniforms: { uT: tick }, vertexShader: 'varying vec2 q; varying vec3 w; void main(){ q = uv; w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform float uT; varying vec2 q; varying vec3 w; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
  void main(){ vec2 p = vec2(w.z * 1.1, w.y); float drop = 0., bend = 0.; for (int i = 0; i < 2; i++) { float s = 16. + float(i) * 11.; vec2 g = vec2(p.x * s, p.y * 3.2); float col = floor(g.x), k = h(vec2(col, float(i))); g.y += uT * (.25 + k * .55) + k * 9.; float cell = floor(g.y), on = step(.62, h(vec2(col, cell))); vec2 f = fract(g) - vec2(.5, .3); float d = smoothstep(.16, 0., length(f * vec2(1., .42))), trail = smoothstep(.12, 0., abs(f.x)) * smoothstep(-.1, .7, f.y) * .35; drop += on * (d + trail); bend += on * d * f.x; }
  float y = q.y + bend * .3; vec3 sky = mix(vec3(.22, .36, .52), vec3(.07, .13, .24), smoothstep(.3, 1., y)); vec3 c = mix(vec3(.012, .024, .042), sky, smoothstep(.27, .3, y)); c += vec3(.5, .62, .7) * exp(-abs(y - .3) * 26.) * .28; c *= .82 + .3 * h(floor(p * 60.)) * smoothstep(.4, .0, min(min(q.x, 1. - q.x), min(q.y, 1. - q.y)) * 2.4); gl_FragColor = vec4(c * 1.5 + drop * vec3(.3, .42, .52) * .55, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
function furnish() {
  const F = FITTINGS, solid = new T.Mesh(F.solid, prelit(new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, roughnessMap: null }), true)), signs = drawSigns(), glow = new T.Mesh(F.glow, glowMat(signs)), panes = new T.Mesh(F.panes, rain());
  const glass = new T.Mesh(F.glass, new T.MeshStandardMaterial({ color: 0x9fc4cc, transparent: true, opacity: .1, roughness: .06, metalness: 0, depthWrite: false, side: T.DoubleSide, envMapIntensity: 1.5 })); glass.renderOrder = 3; place.add(solid, glow, panes, glass);
  // Soft halos round the bright signs, instead of a costly blur over the whole picture.
  const h = document.createElement('canvas'); h.width = h.height = 64; const x = h.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(.4, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const lights = LAMPS.filter(l => l.kind === 'sign' || l.kind === 'window'), halo = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { m: { value: new T.CanvasTexture(h) } },
    vertexShader: 'varying vec2 q; varying vec3 c; void main(){ q = uv; c = instanceColor; vec4 p = modelViewMatrix * instanceMatrix * vec4(0., 0., 0., 1.); float s = length(instanceMatrix[0].xyz); p.xy += position.xy * s; p.z += .25; gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform sampler2D m; varying vec2 q; varying vec3 c; void main(){ gl_FragColor = vec4(c * texture2D(m, q).a, 1.); }' }), lights.length), o = new T.Object3D(), k = new T.Color();
  lights.forEach((l, i) => { const w = l.kind === 'window'; o.position.set(...l.p); o.scale.setScalar(w ? 4.2 : 1.5 + l.r * 2.6); o.updateMatrix(); halo.setMatrixAt(i, o.matrix); const top = Math.max(...l.c); halo.setColorAt(i, k.setRGB(...l.c.map(v => v / top * (w ? .16 : .11 + Math.min(.12, top * .05))))); }); halo.frustumCulled = false; halo.renderOrder = 5; place.add(halo);
  if (!opts.mirror) return;
  const flip = new T.Group(); flip.scale.y = -1; for (const c of [...place.children]) if (c.isMesh && !c.isInstancedMesh && c.name !== 'lino') { const m = new T.Mesh(c.geometry, c.material); m.renderOrder = -3; flip.add(m); } flip.name = 'flip'; place.add(flip);
}
/** 1 = lamps on, 0 = lamps off, when only a cold gleam is left and people stand out to you alone. */
function dim(k) {
  DIM.value.set(lerp(.085, 1, k), lerp(.14, 1, k), lerp(.19, 1, k)); Person.night = 1 - k; room = k; scene.environmentIntensity = lerp(.12, .55, k);
  for (const m of place.children) if (m.isInstancedMesh || (m.material?.isMeshBasicMaterial && !m.material.map)) m.visible = k > .5;
}
let room = 1;
/** Puts up a room, taking down the one before. */
async function enter(name) {
  const bin = new Uint8Array(await (await fetch(`./${name}.bin`)).arrayBuffer()); use(name); opts.room = name;
  place.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { m.map?.dispose(); m.roughnessMap?.dispose(); m.dispose(); } }); place.clear();
  const r = build(bin); probes = r.probes; dress(r.geo); fittings(); fx?.wipe(); streaks?.reset(); me.p.set(START[0], 0, START[1]); if (people.length) people.forEach(spawn);
}

/* ---------- the player ---------- */
const me = { p: V(), v: V(), yaw: 0, pitch: 0, eye: 1.62, ground: true, crouch: false, hp: 100, calm: 9, dead: 0, dip: 0, dipV: 0, walked: 0, stepAt: 0, rollK: 0, rollV: 0 };
const arm = { aim: 0, ready: 1, run: 0, ammo: gun.mag, reload: 0, empty: false, next: 0, burst: 0, idle: 9, recUp: 0, recSide: 0, z: 0, zv: 0, rx: 0, rxv: 0, ry: 0, ryv: 0, lagX: 0, lagY: 0, wall: 0, counted: true };
const game = { mode: 'free', on: false, time: 0, points: 0, kills: 0, shots: 0, hits: 0, heads: 0, first: null };
const maxHp = () => opts.full || streaks?.boost ? 160 : 100;
const input = new Input(canvas, opts); input.gyro = opts.gyro;

function spawn(q) {
  const l = LANES[q.lane]; q.reset(R(l[1], l[2]), l[3], l[0], opts.tough ? 160 : 100);
  q.want = R(-1, 1) > 0 ? 1.9 : -1.9; q.turn = R(.5, 1.5); q.shootIn = R(1.5, 3.2); q.burst = 0; q.home = l;
}

/* ---------- shooting ---------- */
const fwd = V(), rightV = V(), upV = V(), eyeV = V(), tmp = V(), muzzleW = V();
function trace(o, d, far = 80) {
  const O = [o.x, o.y, o.z], D = [d.x, d.y, d.z]; let best = { t: far };
  for (const b of BLOCKS) { const h = rayBox(O, D, b, best.t); if (h && h.t < best.t) best = { t: h.t, block: b, n: V(h.axis === 0 ? h.sign : 0, h.axis === 1 ? h.sign : 0, h.axis === 2 ? h.sign : 0) }; }
  for (const q of people) { const h = q.ray(O, D); if (h && h.t < best.t) best = { t: h.t, who: q, zone: h.zone }; }
  return best;
}
const clear = (a, b) => { const d = tmp.copy(b).sub(a), l = d.length(); d.divideScalar(l); const D = [d.x, d.y, d.z], O = [a.x, a.y, a.z]; return !BLOCKS.some(k => { const h = rayBox(O, D, k, l - .05); return h; }); };
let shotStamp = 0, lagMs = [];
const topC = new T.Color(), sideC = new T.Color();
function shoot() {
  arm.ammo--; arm.idle = 0; game.shots++;
  const a = smooth(arm.aim), moving = Math.hypot(me.v.x, me.v.z) / 4, spread = gun.spread * (1 - a) * (1 + moving * .9 + (me.ground ? 0 : 1.2) - (me.crouch ? .3 : 0)) * Math.PI / 180;
  const ang = Math.random() * 6.283, off = Math.sqrt(Math.random()) * spread, d = fwd.clone().addScaledVector(rightV, Math.cos(ang) * off).addScaledVector(upV, Math.sin(ang) * off).normalize();
  // A shotgun sends several pellets, which stay in a cone of their own even when aimed. Each person's share is added up first.
  const struck = new Map(), cone = gun.cone * Math.PI / 180;
  for (let i = 0; i < gun.pellets; i++) {
    const r = d.clone(); if (cone) { const w = i / gun.pellets * 6.283 + Math.random(), o = cone * (i ? R(.35, 1) : R(0, .3)); r.addScaledVector(rightV, Math.cos(w) * o).addScaledVector(upV, Math.sin(w) * o).normalize(); }
    const h = trace(eyeV, r), at = eyeV.clone().addScaledVector(r, h.t);
    if (h.who) { const e = struck.get(h.who) || { h, at, dmg: 0, n: 0, heads: 0 }; e.dmg += damageAt(gun, h.t, h.zone); e.n++; if (h.zone === 'head') e.heads++; if (e.n > 1 && e.n < 5) fx.gore(at, r, false, opts.blood * .5); struck.set(h.who, e); }
    else if (h.block) { lightAt(probes, at.x, at.z, topC, sideC); fx.wall(at, h.n, h.block.sound, clamp((topC.g + sideC.g) * .9, .12, 1.1)); if (i > 1) continue; if (h.block.sound === 'machine' && Math.random() < .5) snd.play('coins', { gain: .5, at: at.toArray(), echo: .2, delay: .06 }); snd.play(h.block.sound === 'metal' || h.block.sound === 'machine' ? 'metal' : 'wall', { gain: .5, at: at.toArray(), echo: .2 }); }
  }
  for (const [q, e] of struck) wound(q, { ...e.h, zone: e.heads * 2 > e.n ? 'head' : e.h.zone === 'head' ? 'body' : e.h.zone }, d, e.at, e.dmg);
  // The gun: flash, noise and a casing in the same frame, then the kick.
  model.root.updateMatrixWorld(true); const set = model.gun; muzzleW.set(0, 0, model.tip - .02); set.localToWorld(muzzleW); fx.flash.position.copy(muzzleW); gunLightAt(muzzleW); muzzleW.applyMatrix4(camera.matrixWorld);
  fx.shoot(muzzleW, d, gun.parts > 2 || gun.pellets > 1, gun.quiet); arm.boltK = 1;
  if (model.D.cycle) { if (arm.ammo > 0) arm.cyc = { t: 0, wait: model.D.cycle.wait }; } else eject();
  snd.play(`${gun.id}.${gun.quiet ? 'quiet' : gun.parts > 2 ? 'full' : 'shot'}`, { gain: gun.quiet ? .7 : .92, echo: gun.quiet ? .12 : .3, pitch: .025 });
  const k = kick(gun, arm.burst++), low = me.crouch ? .8 : 1; arm.recUp += k.up * low; arm.recSide += k.side * low;
  me.pitch += k.up * low * Math.PI / 180 * .55; me.yaw -= k.side * low * Math.PI / 180 * .55; arm.kickP = (arm.kickP || 0) + k.up * low * .45; arm.kickY = (arm.kickY || 0) + k.side * low * .45;
  const p = tune.punch * clamp(gun.rise / tune.rise * .55, 1, 2.1); arm.zv += 1.35 * p; arm.rxv += lerp(1.5, .34, a) * p; arm.ryv += R(-1, 1) * lerp(.9, .16, a) * p; arm.rollV = (arm.rollV || 0) + R(-1, 1) * lerp(2.4, .8, a) * p; me.rollV += R(-1, 1) * .16 * tune.shake; me.dipV -= .03 * tune.shake;
  input.rumble(.35, .7, 70);
  if (shotStamp) { arm.measure = shotStamp; shotStamp = 0; }
}
/** The spent case leaves by the right-hand side. */
function eject() {
  const D = model.D, port = V(.024, .006, D.id === 'l85' ? .12 : D.id === 'k98' ? -.06 : -.11); model.gun.localToWorld(port).applyMatrix4(camera.matrixWorld); const slow = D.cycle ? .75 : 1;
  fx.casing(port, rightV.clone().multiplyScalar(R(1.7, 2.5) * slow).addScaledVector(upV, R(.9, 1.6)).addScaledVector(fwd, R(-.2, .5)).add(tmp.set(me.v.x, 0, me.v.z)), gun.id);
}
const gunLightAt = p => fx.gunLight.position.copy(p).add(tmp.set(0, .03, .06));
function wound(q, h, d, at, dmg) {
  const head = h.zone === 'head'; q.hp -= dmg; game.hits++; if (head) game.heads++; q.hit(d, h.zone);
  fx.gore(at, d, head, opts.blood);
  if (opts.blood) { const b = trace2(at, d, 2.6); if (b) fx.blood.add(b.p, b.n, (head ? R(.7, 1.05) : R(.35, .7)) * (opts.blood < 1 ? .6 : 1), .55); }
  game.first ??= game.clock; const dead = q.hp <= 0;
  snd.play('flesh', { at: at.toArray(), gain: .75, echo: .1 }); snd.play(head ? 'head' : 'hit', { gain: head ? .62 : .42, echo: .04 });
  mark(head, dead);
  if (dead) {
    streaks.kill(); snd.play('kill', { gain: .8, echo: .1, delay: .02 }); q.kill(d); q.back = game.mode === 'run' ? 1.6 : 2.4; game.kills++;
    const s = score(h.zone, h.t); s.forEach(([n, v], i) => pop(n, v, i)); const won = s.reduce((n, e) => n + e[1], 0); game.points += won; if (game.mode === 'run') opts.scrap += won;
    const secs = (performance.now() - q.first) / 1000; $('ttk').textContent = `Down in ${secs.toFixed(2)} s · ${q.hits} ${q.hits === 1 ? 'hit' : 'hits'} · ${h.t.toFixed(0)} m`; $('ttk').animate([{ opacity: 1 }, { opacity: 1, offset: .7 }, { opacity: 0 }], { duration: 3000, fill: 'forwards' });
  }
}
/** The wall or floor behind someone, for the stain. */
function trace2(o, d, far) {
  let best = null; for (const dir of [d, tmp.clone().copy(d).add(V(0, -.8, 0)).normalize()]) { const O = o.toArray(), D = dir.toArray(); for (const b of BLOCKS) { const h = rayBox(O, D, b, best ? best.t : far); if (h) best = { t: h.t, p: o.clone().addScaledVector(dir, h.t), n: V(h.axis === 0 ? h.sign : 0, h.axis === 1 ? h.sign : 0, h.axis === 2 ? h.sign : 0) }; } if (best) return best; }
  return null;
}

/* ---------- being shot ---------- */
function hurt(q) {
  if (me.dead) return; me.hp -= 14; me.calm = 0; snd.play('hurt', { gain: .9, echo: .05 }); input.rumble(.6, .5, 120);
  const a = Math.atan2(q.p.x - me.p.x, -(q.p.z - me.p.z)) + me.yaw; me.rollV += (Math.sin(a) > 0 ? -1 : 1) * .5 * tune.shake; me.dipV -= .12 * tune.shake; me.pitch += R(.002, .008); me.yaw += R(-.006, .006);
  const e = document.createElement('i'); e.className = 'arc'; $('arcs').append(e); e.animate([{ opacity: .95, transform: `rotate(${a}rad) scale(1.06)` }, { opacity: .8, transform: `rotate(${a}rad) scale(1)`, offset: .2 }, { opacity: 0, transform: `rotate(${a}rad) scale(1)` }], { duration: 1100, easing: 'ease-out' }).onfinish = () => e.remove();
  if (opts.blood) flecks(Math.sin(a), -Math.cos(a));
  if (me.hp <= 0) die();
}
function die() { me.hp = 0; me.dead = 1e-6; snd.play('down', { gain: .9 }); endReload(); arm.cyc = null; arm.aim = 0; const b = streaks.boost; streaks.died(); if (b) refit(opts.full, true); }
const fleck = $('flecks').getContext('2d');
function flecks(sx, sy) {
  const c = $('flecks'), w = c.width, h = c.height;
  for (let i = 0; i < 9 * (opts.blood < 1 ? .5 : 1); i++) {
    const x = w * (.5 + clamp(sx * R(.3, .52) + R(-.2, .2), -.5, .5)), y = h * (.5 + clamp(sy * R(.3, .5) + R(-.3, .3), -.5, .5)); if (Math.hypot(x / w - .5, y / h - .5) < .3) continue;
    const r = R(1.5, 11); fleck.fillStyle = `rgba(${R(105, 150) | 0},6,6,${R(.45, .85)})`; fleck.beginPath(); fleck.ellipse(x, y, r, r * R(.6, 1), R(0, 3), 0, 7); fleck.fill();
    if (Math.random() < .4) { const l = R(12, 46); fleck.beginPath(); fleck.moveTo(x - r * .5, y); fleck.lineTo(x + R(-1, 1), y + l); fleck.lineTo(x + r * .5, y); fleck.fill(); }
    for (let k = 0; k < 5; k++) { fleck.beginPath(); fleck.arc(x + R(-28, 28), y + R(-28, 28), R(.6, 2.6), 0, 7); fleck.fill(); }
  }
}

/* ---------- on-screen bits ---------- */
const marker = $('mark'); let markA;
function mark(head, dead) { marker.setAttribute('class', (head ? 'head ' : '') + (dead ? 'dead' : '')); markA?.cancel(); markA = marker.animate([{ opacity: 1, transform: `scale(${dead ? 1.7 : 1.3})` }, { opacity: 1, transform: 'scale(1)', offset: .25 }, { opacity: 0, transform: 'scale(.94)' }], { duration: dead ? 520 : 260, easing: 'cubic-bezier(.2,.8,.3,1)' }); }
function pop(name, v, i) { const e = document.createElement('p'); e.innerHTML = `<b>+${v}</b> ${name}`; if (name === 'Headshot') e.className = 'gold'; $('pops').append(e); e.animate([{ opacity: 0, transform: 'translateX(-14px)' }, { opacity: 1, transform: 'none', offset: .08 }, { opacity: 1, offset: .75 }, { opacity: 0, transform: 'translateY(-8px)' }], { duration: 1500, delay: i * 90, fill: 'backwards' }).onfinish = () => e.remove(); while ($('pops').children.length > 6) $('pops').firstChild.remove(); }
const last = {}; const text = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } };
let hudT = 0;
function hud(dt) {
  text('ammo', arm.ammo); $('ammoBox').classList.toggle('low', arm.ammo <= Math.max(1, gun.mag * .2)); text('mag', `/ ${gun.mag}`); const rb = $('reloadBtn'), rl = arm.reload ? Math.round(arm.reload * 100) : 0; if (rb.p !== rl) { rb.p = rl; rb.style.setProperty('--p', rl + '%'); rb.classList.toggle('busy', !!rl); } rb.classList.toggle('low', !rl && arm.ammo <= gun.mag * .25);
  if (game.mode === 'run') { text('clock', Math.max(0, game.time).toFixed(1)); text('points', game.points.toLocaleString('en-GB')); } else { text('clock', 'Free practice'); text('points', game.points.toLocaleString('en-GB')); }
  const k = me.hp / maxHp(), red = me.dead ? 1 : clamp((.72 - k) / .6, 0, 1); me.red = lerp(me.red || 0, red, 1 - Math.exp(-dt * (red > (me.red || 0) ? 16 : 5)));
  const pulse = k < .35 && !me.dead ? .5 + .5 * Math.sin(performance.now() / 1000 * 5.2) : 0; $('red').style.opacity = clamp(me.red * (.82 + pulse * .18), 0, 1).toFixed(3);
  canvas.style.filter = me.red > .5 ? `saturate(${(1 - (me.red - .5) * 1.1).toFixed(2)})` : '';
  if (me.calm > 5 || !k) { me.wash = (me.wash || 0) + dt; if (me.wash > .05) { me.wash = 0; fleck.globalCompositeOperation = 'destination-out'; fleck.fillStyle = 'rgba(0,0,0,.09)'; fleck.fillRect(0, 0, 640, 360); fleck.globalCompositeOperation = 'source-over'; } }
  snd.wounded(me.dead ? .1 : clamp(k / .6, .12, 1)); if (k < .35 && !me.dead) { me.beat = (me.beat || 0) - dt; if (me.beat <= 0) { me.beat = 1.05; snd.play('beat', { gain: .8, echo: 0, pitch: 0 }); } }
  const a = smooth(arm.aim), gap = 7 + gun.spread * (1 + Math.hypot(me.v.x, me.v.z) / 4) * innerHeight / 95 + arm.z * 260; const x = $('cross'); x.style.opacity = me.dead ? 0 : clamp(1 - a * 2.2 - arm.run * 2 - (arm.reload ? .75 : 0), 0, 1); x.style.setProperty('--g', gap.toFixed(1) + 'px');
  hudT -= dt; if (hudT > 0) return; hudT = .4;
  const acc = game.shots ? Math.round(game.hits / game.shots * 100) : 0; text('stats', `${acc}% on target · ${game.heads} head · ${Math.round(1000 / frameMs)} fps${lagMs.length ? ` · ${Math.round(lagMs.reduce((s, v) => s + v, 0) / lagMs.length)} ms press to flash` : ''}`);
}

/* ---------- each frame ---------- */
const spring = (o, x, v, k, c, dt) => { o[v] += (-k * o[x] - c * o[v]) * dt; o[x] += o[v] * dt; };
function assist(dt) {
  if (!opts.assist || input.kind === 'mouse') { assist.who = null; return [1, 0, 0]; }
  const strong = input.kind === 'touch' ? 1 : .67; let best = null, ba = 1e9;
  for (const q of people) {
    if (q.dead) continue;
    for (const y of [1.62, 1.25]) { const a = q.at(0, y, 0), d = tmp.set(a[0] - eyeV.x, a[1] - eyeV.y, a[2] - eyeV.z), L = d.length(); if (L > gun.long * 1.3) continue; const wide = Math.atan(.2 / L) * 57.3, ang = Math.max(0, Math.acos(clamp(d.dot(fwd) / L, -1, 1)) * 57.3 - wide); if (ang < ba) { ba = ang; best = { q, L, a }; } }
  }
  if (!best || ba > tune.slowArc * 1.8 || !clear(eyeV, V(...best.a))) { assist.who = null; return [1, 0, 0]; }
  const near = clamp(1 - (ba - tune.slowArc * .5) / (tune.slowArc * .8), 0, 1), s = 1 - (1 - tune.slow) * near * strong;
  // Follow: turn by part of how far the target has moved across our view since the last frame.
  const yaw = Math.atan2(-(best.q.p.x - eyeV.x), -(best.q.p.z - eyeV.z)); let f = 0;
  if (assist.who === best.q && (Math.hypot(input.mx, input.my) > .15 || arm.aim > .5 || input.fire)) { let d = yaw - assist.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) < .1) f = d * tune.follow * strong * clamp(1.4 - ba / tune.slowArc, 0, 1); }
  assist.who = best.q; assist.yaw = yaw; return [s, f, ba];
}
function move(dt) {
  const back = input.my < 0, wantRun = input.sprint && input.my > .5 && !input.aim && !me.crouch && !arm.reload; if (input.took('crouch') !== undefined) me.crouch = !me.crouch; if (wantRun) me.crouch = false;
  arm.run = clamp(arm.run + (wantRun && me.ground ? dt : -dt) / (wantRun ? .22 : Math.max(.001, tune.ready / 1000)), 0, 1);
  const speed = gun.walk * (opts.full ? 1.05 : 1) * (wantRun ? tune.sprint : 1) * lerp(1, tune.aimWalk, smooth(arm.aim)) * (me.crouch ? .5 : 1) * (back ? .85 : 1), s = Math.sin(me.yaw), c = Math.cos(me.yaw);
  const tx = (input.mx * c - input.my * s) * speed, tz = (-input.mx * s - input.my * c) * speed, k = 1 - Math.exp(-dt * (me.ground ? 13 : 2.2)); me.v.x = lerp(me.v.x, tx, k); me.v.z = lerp(me.v.z, tz, k);
  if (input.took('jump') !== undefined && me.ground) { me.v.y = 4.3; me.ground = false; me.crouch = false; snd.play('step', { gain: .3 }); }
  me.v.y -= 12.5 * dt; const rad = .33, tall = me.crouch ? 1.2 : 1.78;
  for (const ax of ['x', 'z']) { me.p[ax] += me.v[ax] * dt; for (const b of BLOCKS) { if (b.max[1] <= me.p.y + .36 || b.min[1] >= me.p.y + tall) continue; const ox = Math.min(me.p.x + rad - b.min[0], b.max[0] - me.p.x + rad), oz = Math.min(me.p.z + rad - b.min[2], b.max[2] - me.p.z + rad); if (ox <= 0 || oz <= 0) continue; const i = ax === 'x' ? 0 : 2, o = ax === 'x' ? ox : oz; me.p[ax] += me.p[ax] > (b.min[i] + b.max[i]) / 2 ? o : -o; me.v[ax] = 0; } }
  const was = me.v.y; me.p.y += me.v.y * dt; let floor = -9; for (const b of BLOCKS) if (b.max[1] <= me.p.y + .37 && me.p.x > b.min[0] - .2 && me.p.x < b.max[0] + .2 && me.p.z > b.min[2] - .2 && me.p.z < b.max[2] + .2) floor = Math.max(floor, b.max[1]);
  if (me.p.y <= floor + (me.ground ? .06 : 0) && me.v.y <= 0) { const up = floor - me.p.y; if (up > .05) me.dip -= up; if (!me.ground && was < -2) { me.dipV += was * .28; snd.play('land', { gain: clamp(-was / 9, .2, .8) }); arm.zv -= was * .03; } me.p.y = floor; me.v.y = 0; me.ground = true; } else if (me.p.y > floor + .06) me.ground = false;
  me.p.x = clamp(me.p.x, HALL.x0 + rad, HALL.x1 - rad); me.p.z = clamp(me.p.z, HALL.z0 + rad, HALL.z1 - rad);
  const sp = Math.hypot(me.v.x, me.v.z); if (me.ground) me.walked += sp * dt; if (me.walked > me.stepAt) { me.stepAt = me.walked + lerp(1.55, 2.1, arm.run); if (sp > 1) snd.play('step', { gain: .1 + sp * .035, echo: .1 }); }
}
/** Where everything is at time t (0 to 1) of a movement. L, R: hands. M: magazine. G: the whole gun. B: bolt or pump. C: the thing held. */
function pose(keys, t, out = {}) {
  for (const c in keys) { const K = keys[c]; let i = 0; while (i < K.length - 2 && K[i + 1][0] < t) i++; const a = K[i], b = K[i + 1], k = smooth(clamp((t - a[0]) / (b[0] - a[0] || 1), 0, 1)); out[c] = a.slice(1).map((v, q) => lerp(v, b[q + 1], k)); }
  return out;
}
const STILL = [0, 0, 0, 0], sound = (n, g = .55) => snd.play(`${gun.id}.${n}`, { gain: g, echo: .08 });
function startReload() {
  const D = model.D; if (arm.act || arm.cyc || arm.ammo >= gun.mag || me.dead) return; arm.empty = arm.ammo <= 0; arm.counted = false; arm.stop = false;
  const e = arm.empty; arm.clips = D.once ? Math.ceil((gun.mag - arm.ammo) / 5) : 1;
  arm.act = D.loop ? { k: 'start', t: 0, ...D.start } : { k: 'main', t: 0, keys: e && D.keysEmpty || D.keys, time: D.time[e ? 1 : 0], hold: e && D.holdEmpty || D.hold, gone: e && D.goneEmpty || D.gone, on: e && D.onEmpty || D.on, bare: D.bare }; arm.reload = 1e-6;
}
function endReload() { arm.act = null; arm.reload = 0; }
function reloading(dt) {
  const D = model.D, a = arm.act, was = a.t; a.t += dt / a.time;
  for (const [t, n, act] of a.on || []) {
    if (was >= t || a.t < t || (act === 'chamber' && !arm.empty && !D.once)) continue; sound(n); if (arm.empty && (n === 'boltBack' || n === 'pumpBack')) eject();
    if (act === 'full') { arm.ammo = D.once ? Math.min(gun.mag, arm.ammo + 5) : gun.mag; arm.clips--; arm.counted = arm.clips <= 0; arm.rxv -= .8; arm.zv += .25; if (navigator.vibrate) input.rumble(.2, .3, 30); }
    if (act === 'one') { arm.ammo++; arm.counted = true; arm.rxv -= .5; input.rumble(.2, .2, 20); } if (act === 'chamber') { arm.zv += .35; arm.locked = false; }
  }
  // A second clip goes back to the start of the pushing, with the bolt still open.
  if (a.k === 'main' && D.once && arm.clips > 0 && a.t > .72) a.t = .3;
  if (a.k === 'one' && (input.fire || input.sprint) && arm.ammo > 0) arm.stop = true;
  if (a.t >= 1) {
    if (a.k === 'start' || (a.k === 'one' && arm.ammo < gun.mag && !arm.stop)) arm.act = { k: 'one', t: 0, ...D.one }; else if (a.k === 'one') arm.act = { k: 'end', t: 0, ...(arm.empty ? D.endEmpty : D.end) }; else { endReload(); return; }
  }
  // Once the magazine is in, sprinting or firing cuts the rest short.
  if (a.k === 'main' && arm.counted && a.t > (D.once ? .95 : arm.empty ? .87 : .74) && (input.fire || input.sprint)) { endReload(); return; }
  arm.reload = Math.max(1e-6, D.loop ? Math.min(.999, (arm.ammo + (a.k === 'one' ? a.t : 0)) / gun.mag) : a.t);
}
function weapon(dt, lx, ly) {
  const D = model.D, press = input.took('fire'); if (press !== undefined) shotStamp = press; if (!input.fire) shotStamp = press === undefined ? 0 : shotStamp;
  const wantAim = input.aim && !arm.reload && !me.dead && arm.run < .5, was = arm.aim; arm.aim = clamp(arm.aim + (wantAim ? dt : -dt * 1.25) / (gun.raise / 1000), 0, 1); if (was < .1 && arm.aim >= .1 && wantAim) snd.play('raise', { gain: .5, echo: .03 });
  arm.idle += dt; if (arm.idle > .16) arm.burst = Math.max(0, arm.burst - dt * 30); if (arm.idle > .35) arm.burst = 0;
  // Working the pump or bolt between shots
  if (arm.cyc) { const c = arm.cyc, C = D.cycle, quick = gun.rpm / GUNS[gun.id].set.rpm; if (c.wait > 0) c.wait -= dt * quick; else { const w = c.t; c.t += dt / C.time * quick; for (const [t, n, act] of C.on) if (w < t && c.t >= t) { sound(n, .6); if (act === 'eject') eject(); } if (c.t >= 1) arm.cyc = null; } }
  if (input.took('reload') !== undefined || (arm.ammo <= 0 && arm.idle > .22)) startReload(); if (arm.act) reloading(dt); if (arm.ammo <= 0 && D.boltThrow) arm.locked = true;
  arm.next -= dt; let trigger = input.fire || press !== undefined;
  // Simple controls fire by themselves once the sights have been on someone for a moment.
  if (opts.simple && input.kind !== 'mouse' && !trigger && !me.dead) { const h = trace(eyeV, fwd); arm.on = h.who && h.t < gun.long * (gun.pellets > 1 ? .7 : 1.25) && (arm.aim > .8 || h.t < gun.near * 1.2) ? (arm.on || 0) + dt : 0; if (arm.on > .07) trigger = true; }
  if (trigger && !me.dead && arm.run < .25 && !arm.reload) { if (arm.ammo > 0) { arm.next = Math.max(arm.next, -dt); while (arm.next <= 0 && arm.ammo > 0) { shoot(); arm.next += 60 / gun.rpm; arm.fresh = true; } } else if (press !== undefined) { snd.play('dry', { gain: .5 }); } }
  // The view drifts back down after a burst, but only by what the kick added.
  if (arm.idle > .07) { const k = 1 - Math.exp(-tune.recover * dt); arm.recUp -= arm.recUp * k; const rs = arm.recSide * k; arm.recSide -= rs; }
  arm.kickP = (arm.kickP || 0) * Math.exp(-tune.recover * 1.5 * dt); arm.kickY = (arm.kickY || 0) * Math.exp(-tune.recover * 1.5 * dt);
  const n = Math.max(1, Math.ceil(dt / .004)), s = dt / n, K = tune.spring; for (let i = 0; i < n; i++) { spring(arm, 'z', 'zv', K, 19, s); spring(arm, 'rx', 'rxv', K * .9, 16, s); spring(arm, 'ry', 'ryv', K, 17, s); arm.roll ??= 0; arm.rollV ??= 0; spring(arm, 'roll', 'rollV', K, 15, s); spring(me, 'dip', 'dipV', 150, 19, s); spring(me, 'rollK', 'rollV', 170, 17, s); }
  const lag = 1 - Math.exp(-dt * 11); arm.lagX = lerp(arm.lagX, clamp(lx / dt * .011, -.075, .075), lag); arm.lagY = lerp(arm.lagY, clamp(ly / dt * .011, -.06, .06), lag);
  // Close to a wall the gun is drawn back.
  let w = 0; for (const b of BLOCKS) { const h = rayBox(eyeV.toArray(), fwd.toArray(), b, .85); if (h) w = Math.max(w, 1 - h.t / .85); } arm.wall = lerp(arm.wall, w, 1 - Math.exp(-dt * 12));

  const a = smooth(arm.aim), sw = tune.sway * lerp(1, .22, a), t = performance.now() / 1000, sp = Math.hypot(me.v.x, me.v.z) / 4, bob = me.walked * 3.7, run = smooth(arm.run), side = (me.v.x * Math.cos(me.yaw) - me.v.z * Math.sin(me.yaw)) / 4;
  const act = arm.act, q = act ? pose(act.keys, act.t) : arm.cyc && arm.cyc.t > 0 ? pose(D.cycle.keys, arm.cyc.t) : {}, G = (q.G || STILL).map(v => v * (act ? 1 : lerp(1, .55, a))), L = q.L || STILL, Rh = q.R || STILL, M = q.M || STILL, B = q.B || STILL, show = D.show;
  const up = !act ? 0 : act.k === 'main' ? smooth(clamp(Math.min(act.t / .2, (1 - act.t) / .22), 0, 1)) : act.k === 'start' ? smooth(clamp(act.t, 0, 1)) : act.k === 'end' ? 1 - smooth(clamp(act.t * 1.2, 0, 1)) : 1, m = model.root;
  m.position.set(
    lerp(.092, 0, a) + Math.cos(bob) * .007 * sp * sw + arm.lagX * .22 * sw + run * .03 + G[0] + up * show[0] - arm.wall * .02 * (1 - a),
    lerp(-.142, -model.sightY, a) - Math.abs(Math.sin(bob)) * .009 * sp * sw + Math.sin(t * 1.55) * .0014 * sw + arm.lagY * .16 * sw - run * .055 + G[1] + up * show[1] - me.dip * .16 - me.v.y * .004 - arm.wall * .05,
    lerp(-.235, model.relief, a) + arm.z * lerp(1, .8, a) + arm.wall * .2 + run * .04 + up * show[2]);
  m.rotation.set(arm.rx + arm.lagY * .9 * sw + run * -.3 + G[3] + up * (show[5] || 0) + Math.sin(t * 1.55 + .6) * .0022 * sw + arm.wall * .42, arm.ry + arm.lagX * 1.1 * sw + run * .72 + up * show[3] + arm.wall * .25 * (1 - a) + lerp(.012, 0, a), arm.roll * .5 - side * .05 * sw + run * .22 - G[2] * 1.35 + up * show[4] + arm.lagX * .7 * sw, 'YXZ');
  model.left.position.set(L[0], L[1], L[2] + (D.pump ? B[0] : 0)); model.left.rotation.set(0, 0, 0); pivot(model.left, V(-.02, -.05, -.232), L[3]); model.right.position.set(Rh[0], Rh[1], Rh[2]); model.right.rotation.x = -Rh[3];
  model.mag.position.set(0, M[0], M[1]); model.mag.rotation.x = M[2]; model.mag.visible = !(act?.gone && act.t > act.gone[0] && act.t < act.gone[1]);
  arm.boltK = (arm.boltK || 0) * Math.exp(-dt * 42); if (D.bolt) { model.bolt.position.set(D.boltAt[0], D.boltAt[1], D.boltAt[2] + B[0] + D.boltThrow * Math.max(arm.locked ? 1 : 0, arm.boltK)); model.bolt.rotation.z = B[1]; }
  // A hand lets go of the gun and takes hold of the magazine, shell or clip.
  const holding = !!act?.hold && act.t > act.hold[0] && act.t < act.hold[1]; model.hold.visible = holding; model.left.visible = !holding || D.pinch === 'right'; model.right.visible = !(holding && D.pinch === 'right');
  if (D.item) { model.item.visible = holding; if (q.C) { model.item.position.set(q.C[0], q.C[1], q.C[2]); model.item.rotation.x = q.C[3]; } model.thing.visible = !(act?.bare && act.t > act.bare); }
  model.dot.material.opacity = clamp((arm.aim - .55) * 3, 0, 1); const scope = model.scoped ? clamp((arm.aim - .72) / .2, 0, 1) : 0; if (scope !== arm.scope) { arm.scope = scope; $('scope').style.opacity = scope; } m.visible = scope < .6;
}
const pv = V(); function pivot(o, p, a) { o.rotation.x = -a * .5; o.rotation.z = a * .25; pv.copy(p).applyEuler(o.rotation); o.position.add(p).sub(pv); }

function targets(dt) {
  for (const q of people) {
    if (q.dead) { if (q.dead > q.back) { spawn(q); } q.update(dt, probes); continue; }
    q.turn -= dt; if (q.turn <= 0) { q.turn = R(.45, 1.7); q.want = opts.strafe ? (Math.random() < .5 ? -1 : 1) * R(1.2, 2.9) : 0; }
    if (!opts.strafe) q.want = 0; if (q.p.x < q.home[1]) q.want = Math.abs(q.want) || 1; if (q.p.x > q.home[2]) q.want = -(Math.abs(q.want) || 1);
    q.v = lerp(q.v, q.want, 1 - Math.exp(-dt * 7)); q.p.x += q.v * dt * (q.flinch > .3 ? .5 : 1); const y = Math.atan2(-(me.p.x - q.p.x), -(me.p.z - q.p.z)); q.yaw = y;
    const along = q.v; q.v = along * Math.cos(y); q.update(dt, probes); q.v = along;
    if (opts.shootBack && !me.dead && game.on) {
      q.shootIn -= dt; if (q.shootIn <= 0) {
        const from = V(...q.at(.075, 1.31, -.72)); if (!q.burst) { q.burst = 3 + (Math.random() * 3 | 0); if (!clear(from, eyeV)) { q.burst = 0; q.shootIn = R(.4, 1); continue; } }
        q.burst--; q.shootIn = q.burst ? .1 : R(1.3, 3); const d = from.distanceTo(eyeV); fx.enemy(from, eyeV); snd.play('enemy', { at: from.toArray(), gain: 1.5, echo: .35, blocked: !clear(from, eyeV) });
        if (Math.random() < (room < .5 ? .15 : 1) * clamp(.62 - d * .014 - Math.hypot(me.v.x, me.v.z) * .045 - (me.crouch ? .1 : 0), .07, .6) && clear(from, eyeV)) hurt(q);
      }
    }
  }
}
let calmT = 0, frameMs = 16.7, prev = 0, scale = 1, slowT = 0, paused = true, W = 0, H = 0;
function size() { W = innerWidth; H = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, SMALL ? 1.6 : 2) * scale * opts.sharp); renderer.setSize(W, H, false); camera.aspect = gunCam.aspect = W / H; const h = H * renderer.getPixelRatio() / .85; if (fx) fx.dust.m.uniforms.h.value = fx.spark.m.uniforms.h.value = h; }
const vfov = h => 2 * Math.atan(Math.tan(h * Math.PI / 360) * 9 / 16) * 180 / Math.PI;
function step(dt) {
  input.poll(dt); if (input.took('menu') !== undefined) { openMenu(); return; } if (input.took('fit') !== undefined) refit(!opts.full); if (input.took('gun') !== undefined && game.mode === 'free') nextGun(); if (input.took('tune') !== undefined) panel(!$('panel').classList.contains('open'));
  if (me.dead) { me.dead += dt; me.eye = lerp(me.eye, .28, 1 - Math.exp(-dt * 6)); me.rollK = lerp(me.rollK, .7, 1 - Math.exp(-dt * 4)); input.look(); input.mx = input.my = 0; input.fire = input.aim = false; if (me.dead > 2) respawn(); }
  let [dx, dy] = input.look(); if (opts.invert) dy = -dy;
  const [slow, follow] = assist(dt), k = tune.look * lerp(1, tune.aimLook * (gun.zoom ? .55 : 1), smooth(arm.aim)) * slow; dx *= k; dy *= k; me.yaw -= dx - follow; me.pitch = clamp(me.pitch - dy, -1.5, 1.5);
  // Pulling down against the kick uses it up, so the view doesn't then sink too low.
  if (dy > 0) arm.recUp = Math.max(0, arm.recUp - dy * 57.3);
  const r0 = arm.recUp, s0 = arm.recSide; if (!me.dead) move(dt); else move(dt * .0001);
  me.eye = me.dead ? me.eye : lerp(me.eye, me.crouch ? 1.02 : 1.62, 1 - Math.exp(-dt * 13));
  const view = () => { const sp = Math.hypot(me.v.x, me.v.z) / 4, bob = me.walked * 3.7; camera.position.set(me.p.x, me.p.y + me.eye + me.dip * .5 + Math.abs(Math.sin(bob)) * .022 * sp * (1 - arm.aim * .7), me.p.z); camera.rotation.set(me.pitch + (arm.kickP || 0) * Math.PI / 180, me.yaw - (arm.kickY || 0) * Math.PI / 180, me.rollK * .5 - (me.v.x * Math.cos(me.yaw) - me.v.z * Math.sin(me.yaw)) * .0028, 'YXZ'); camera.updateMatrixWorld(true); camera.matrixWorld.extractBasis(rightV, upV, fwd); fwd.negate(); eyeV.copy(camera.position); };
  view(); weapon(dt, dx, dy); if (arm.idle > .07) { me.pitch -= (r0 - arm.recUp) * Math.PI / 180 * .5 * (arm.recUp < r0 ? 1 : 0); me.yaw += (s0 - arm.recSide) * Math.PI / 180 * .5; } view();
  targets(dt); if (input.took('streak') !== undefined && !me.dead) streaks.use(); streaks.update(dt, tick.value); streakHud(); me.calm += dt; const hp = me.hp; if (!me.dead) me.hp = heal(me.hp, maxHp(), me.calm, dt); if (hp < maxHp() && me.hp >= maxHp() && !me.dead) fleck.clearRect(0, 0, 640, 360);
  if (game.on) { game.clock = (game.clock || 0) + dt; if (game.mode === 'run') { const w = Math.ceil(game.time); game.time -= dt; if (w <= 4 && Math.ceil(game.time) < w && game.time > 0) snd.play('go', { gain: .5 }); if (game.time <= 0) finish(); } }
  snd.listen(eyeV, fwd); lightAt(probes, me.p.x, me.p.z, topC, sideC); const l = clamp((topC.r + topC.g + sideC.g) * .75 * room, .16, 1.15); glow = lerp(glow, l, 1 - Math.exp(-dt * 6)); gunScene.environmentIntensity = .25 + glow * .95; key.intensity = .35 + glow * 2.3;
  const f = vfov(lerp(tune.fov * (1 + arm.run * .05), gun.zoom || tune.aimFov, smooth(arm.aim))); if (Math.abs(f - camera.fov) > .01) { camera.fov = f; } camera.updateProjectionMatrix(); gunCam.fov = lerp(43, 34, smooth(arm.aim)); gunCam.updateProjectionMatrix();
}
let glow = .6; const key = new T.DirectionalLight(0xffcf9a, 2);
let ticket = 0;
function frame(now) {
  cancelAnimationFrame(ticket); ticket = requestAnimationFrame(frame); const raw = now - prev; prev = now; if (raw <= 0) return; const dt = Math.min(.05, raw / 1000);
  lastFrame = performance.now();
  try { turn(dt, raw); } catch (e) { trouble(e); }
}
/** One bad frame must not end the game: note what went wrong, put everything back in order, and carry on. */
let lastFrame = 0, troubles = 0, lastTrouble = '';
function trouble(e) {
  console.error(e); troubles++; lastTrouble = `${e?.message || e} ${(e?.stack || '').split('\n').slice(0, 3).join(' < ')}`.slice(0, 400);
  if (troubles === 1) say('Something went wrong, but the game carried on. Tune > Copy my numbers includes the details.');
  if (!paused && troubles % 20 === 0) { respawn(); people.forEach(spawn); }
}
function say(t) { $('oops').textContent = t; $('oops').hidden = false; clearTimeout(say.t); say.t = setTimeout(() => { $('oops').hidden = true; }, 7000); }
function turn(dt, raw) {
  tick.value = (tick.value + dt) % 600; if (benching) { benchDraw(dt); return; }
  if (paused) { if (idleShow) attract(dt); return; }
  if (![me.yaw, me.pitch, me.p.x, me.p.y, me.p.z, arm.rx, arm.z].every(Number.isFinite)) { Object.assign(arm, { z: 0, zv: 0, rx: 0, rxv: 0, ry: 0, ryv: 0, roll: 0, rollV: 0, lagX: 0, lagY: 0 }); Object.assign(me, { dip: 0, dipV: 0 }); respawn(); trouble(new Error('A number went missing')); }
  frameMs = lerp(frameMs, raw, .06); const fresh = (arm.fresh = false); if (!paused) step(dt); fx.update(dt, arm.fresh); hud(dt); draw();
  if (arm.measure) { const ms = performance.now() - arm.measure + Math.min(frameMs, 17); if (ms > 0 && ms < 400) { lagMs.push(ms); if (lagMs.length > 12) lagMs.shift(); } arm.measure = 0; }
  // Drop the sharpness before the frame rate suffers, and bring it back when there's room.
  // Each change rebuilds the picture's
  // memory, so they are few and far between.
  slowT += raw; if (slowT > 2500 && !DEMO) { slowT = 0; calmT++; if (frameMs > 20.5 && scale > .55) { scale = Math.max(.55, scale - .2); calmT = 0; size(); } else if (frameMs < 17.4 && scale < 1 && calmT > 8) { scale = Math.min(1, scale + .1); calmT = 0; size(); } }
}
function draw() { renderer.clear(); renderer.render(scene, camera); if (me.dead < .3) { renderer.clearDepth(); renderer.render(gunScene, gunCam); } }
let idleShow = true, at = 0;
/** Behind the menu: a slow look down the room. */
function attract(dt) { at += dt; camera.position.set(Math.sin(at * .11) * (opts.room === 'range' ? 2.6 : 1.5) - .4, 1.7, START[1] + Math.cos(at * .09) * .7 - .3); camera.rotation.set(-.05, Math.sin(at * .07) * .16 + .03, 0, 'YXZ'); camera.fov = vfov(66); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); targets(dt); fx.update(dt); renderer.clear(); renderer.render(scene, camera); }

/* ---------- rounds and menus ---------- */
function respawn() { Object.assign(me, { hp: maxHp(), dead: 0, calm: 9, pitch: 0, yaw: 0, crouch: false, rollK: 0, rollV: 0, eye: 1.62 }); me.p.set(START[0], 0, START[1]); me.v.set(0, 0, 0); Object.assign(arm, { ammo: gun.mag, act: null, cyc: null, locked: false, reload: 0, aim: 0, burst: 0, recUp: 0, recSide: 0, kickP: 0, kickY: 0, run: 0 }); fleck.clearRect(0, 0, 640, 360); }
function start(mode) {
  snd.wake(); snd.setVolume(opts.volume); Object.assign(game, { mode, on: true, time: 60, clock: 0, points: 0, kills: 0, shots: 0, hits: 0, heads: 0, first: null }); lagMs = []; streaks.reset(); refit(opts.full, true); respawn(); people.forEach(spawn); show('play'); go();
  if (input.kind === 'touch') { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => {}); } snd.play('go', { gain: .4, delay: .05 });
}
let wakeLock; function go() { paused = false; idleShow = false; input.clear(); input.pressed = {}; input.on = true; prev = performance.now(); if (input.kind === 'mouse') input.lock(); navigator.wakeLock?.request('screen').then(l => { wakeLock = l; }).catch(() => {}); }
function stop() { paused = true; input.on = false; input.clear(); if (document.pointerLockElement) document.exitPointerLock(); wakeLock?.release().catch(() => {}); }
function show(s) { document.body.dataset.screen = s; }
function openMenu() { if (document.body.dataset.screen !== 'play') return; panel(false); stop(); show('pause'); $('resume').focus(); }
function home() { panel(false); stop(); game.on = false; streaks.reset(); refit(opts.full, true); idleShow = true; show('home'); best(); }
function finish() {
  game.on = false; stop(); streaks.reset(); refit(opts.full, true); const acc = game.shots ? Math.round(game.hits / game.shots * 100) : 0, top = game.points > opts.best; if (top) { opts.best = game.points; save(); }
  $('endPoints').textContent = game.points.toLocaleString('en-GB'); save(); $('endScrap').textContent = `${opts.scrap.toLocaleString('en-GB')} scrap to spend`; $('endBest').textContent = top ? 'New best' : `Best: ${opts.best.toLocaleString('en-GB')}`; $('endStats').innerHTML = [['Kills', game.kills], ['On target', acc + '%'], ['Headshots', game.heads], ['First hit', game.first == null ? '–' : game.first.toFixed(1) + ' s']].map(([a, b]) => `<div><b>${b}</b><span>${a}</span></div>`).join(''); show('end'); $('again').focus();
}
const best = () => { $('scrapHome').textContent = benchLine(); document.querySelectorAll('[data-room]').forEach(b => b.setAttribute('aria-pressed', b.dataset.room === opts.room)); $('best').textContent = opts.best ? `60 seconds · best ${opts.best.toLocaleString('en-GB')}` : '60 seconds, as many points as you can'; };
const save = () => store.set('popshot-opts', opts);
/** A kill made by a streak: points, but no step towards the next one. */
function strike(q, d) { q.hp = 0; snd.play('kill', { gain: .7, echo: .1 }); if (opts.blood) fx.gore(V(...q.at(0, 1.3, 0)), d, false, opts.blood); q.hit(d, 'body'); q.kill(d); q.back = game.mode === 'run' ? 1.6 : 2.4; game.kills++; game.points += 100; if (game.mode === 'run') opts.scrap += 100; pop('Streak kill', 100, 0); }
function banner(a, b, gold) { const e = $('banner'); e.innerHTML = `<b>${a}</b><span>${b}</span>`; e.className = gold ? 'gold' : ''; e.getAnimations().forEach(q => q.cancel()); e.animate([{ opacity: 0, transform: 'translateX(-50%) scale(1.12)' }, { opacity: 1, transform: 'translateX(-50%)', offset: .08 }, { opacity: 1, transform: 'translateX(-50%)', offset: .8 }, { opacity: 0, transform: 'translateX(-50%)' }], { duration: 2400, easing: 'ease-out' }); }
function streakHud() {
  const n = streaks.next(), t = streaks.top(), on = game.on; text('nextUp', !on ? '' : n ? `${n.left} more for ${n.name}` : 'Every streak earned'); const key = t ? `${t.id}${streaks.ready.length}` : ''; if (key === last.streak) return; last.streak = key;
  document.querySelectorAll('.streakBtn').forEach(b => { b.classList.toggle('empty', !t); b.querySelector('svg').innerHTML = ICONS[t ? t.id : 'lights']; b.querySelector('i').textContent = streaks.ready.length > 1 ? streaks.ready.length : ''; b.setAttribute('aria-label', t ? `Use ${t.name}` : 'No streak ready'); }); $('streakName').textContent = t ? t.name : '';
}
function refit(full, quiet) { opts.full = full; save(); gun = fit(tune, fitted(), opts.gun); model.dress(fitted()); endReload(); arm.cyc = null; arm.locked = false; arm.ammo = gun.mag; me.hp = me.dead ? 0 : maxHp(); sums(); syncOpts(); if (!paused && !quiet) { arm.rxv += 1.2; arm.zv += .5; snd.play('l85.bolt', { gain: .5 }); } }

const models = {};
/** Takes up another gun. Each is built the first time it is wanted. */
function arms(id) {
  opts.gun = id; save(); if (model) gunScene.remove(model.root); model = models[id] ||= makeGun(DEFS[id]); gunScene.add(model.root); model.hold.visible = false; snd.voice(id); gun = fit(tune, fitted(), id); model.dress(fitted());
  endReload(); Object.assign(arm, { cyc: null, locked: false, ammo: gun.mag, aim: 0, next: .25, burst: 0 }); if ($('fitName').textContent) sums();
}
const nextGun = () => { const l = Object.keys(GUNS); arms(l[(l.indexOf(opts.gun) + 1) % l.length]); arm.rxv += 1.4; snd.play('raise', { gain: .6 }); };

/* ---------- the Workbench ---------- */
let benching = false, bench, pick = 'sight', from = 'home'; const view = { yaw: -.62, pitch: .2, zoom: 1, vy: 0, to: null, x: 0, y: 0, z: 0 };
const NEAR = { sight: [-.05, .075, -.95, .3, 1.9], muzzle: [-.5, 0, -1.0, .12, 1.8], barrel: [-.42, .01, -.85, .16, 1.5], grip: [-.27, -.01, -.95, .08, 1.5], mag: [.06, -.1, -.95, .02, 1.4], all: [-.12, -.03, -.95, .16, .84] };
/** Where to look for each part on the other guns: [z, y, turn, tilt, closeness]. */
const SPOT = {
  l85: {}, m4: { sight: [-.1, .06, -.95, .28, 1.9], muzzle: [-.55, 0, -1, .12, 1.7], barrel: [-.42, .0, -.85, .16, 1.6], grip: [-.3, -.02, -.95, .06, 1.6], mag: [-.16, -.09, -.95, .04, 1.5], all: [-.17, -.03, -.95, .16, .78] },
  mp5: { sight: [-.07, .05, -.95, .28, 1.9], muzzle: [-.44, 0, -1, .12, 1.7], barrel: [-.36, .01, -.85, .16, 1.7], grip: [-.25, -.02, -.95, .06, 1.7], mag: [-.15, -.09, -.95, .04, 1.5], all: [-.1, -.03, -.95, .16, .88] },
  r870: { sight: [-.13, .03, -.95, .3, 1.9], muzzle: [-.52, 0, -1, .12, 1.8], barrel: [-.42, .0, -.85, .2, 1.4], grip: [-.31, -.02, -.95, .06, 1.7], mag: [-.45, -.02, -.95, .02, 1.6], all: [-.16, -.03, -.95, .16, .76] },
  k98: { sight: [-.13, .04, -.95, .28, 1.7], muzzle: [-.6, 0, -1, .12, 1.8], barrel: [-.48, .0, -.85, .16, 1.3], grip: [-.03, 0, .8, .25, 1.8], mag: [-.11, -.05, -.95, .0, 1.7], all: [-.2, -.03, -.95, .16, .7] },
};
const near = k => SPOT[opts.gun][k] || NEAR[k], owned = () => SLOTS.filter(k => has()[k]).length, price = () => PRICES[Math.min(PRICES.length - 1, owned())];
const benchLine = () => `${GUNS[opts.gun].name}: ` + (owned() === 5 ? 'every part fitted' : opts.scrap >= price() ? `${opts.scrap.toLocaleString('en-GB')} scrap: enough for a part` : `${opts.scrap.toLocaleString('en-GB')} of ${price().toLocaleString('en-GB')} scrap for the next part`);
function benchSet() {
  const s = surface('wood'); s.map.repeat.set(2.2, 1.1); s.roughnessMap.repeat.copy(s.map.repeat); bench = new T.Group(); const top = new T.Mesh(new T.BoxGeometry(2.4, .06, 1.2), new T.MeshStandardMaterial({ ...s, color: 0x4a2f1c, bumpMap: s.map, bumpScale: 1.2 })); top.position.y = -.31; top.receiveShadow = true;
  const mat = new T.Mesh(new T.BoxGeometry(1.15, .006, .5), new T.MeshStandardMaterial({ color: 0x10191b, roughness: .85 })); mat.position.y = -.277; mat.receiveShadow = true; bench.add(top, mat); bench.visible = false; gunScene.add(bench);
}
function openBench() { from = document.body.dataset.screen; panel(false); stop(); benching = true; idleShow = false; show('bench'); benchGun(); }
const SLOT_NAMES = { sight: 'Sight', muzzle: 'Muzzle', barrel: 'Barrel', grip: 'Grip', mag: 'Magazine' }, ODD = { r870: { muzzle: 'Choke', grip: 'Pump', mag: 'Tube' }, k98: { grip: 'Bolt' } };
function benchGun(id) {
  if (id) arms(id); document.querySelectorAll('#guns button').forEach(b => b.setAttribute('aria-pressed', b.dataset.gun === opts.gun)); document.querySelectorAll('#slots button').forEach(b => { b.textContent = ODD[opts.gun]?.[b.dataset.part] || SLOT_NAMES[b.dataset.part]; });
  $('gunKind').textContent = `${GUNS[opts.gun].kind}. ${GUNS[opts.gun].note}`; choose(SLOTS.find(k => !has()[k]) || 'sight', true); view.was = null;
}
function closeBench() { benching = false; gun = fit(tune, fitted(), opts.gun); model.dress(fitted()); bench.visible = false; model.left.visible = model.right.visible = true; key.position.set(-.7, 1.3, .55); if (from === 'end' || from === 'home') { idleShow = true; show(from); best(); } else show(from); }
/** Shows the gun as it would be with this part on, and what that is worth. */
function choose(k, wide) {
  pick = k; const mine = has(), on = !!mine[k], cost = price(), P = GUNS[opts.gun].parts[k], now = fit(tune, mine, opts.gun), then = fit(tune, { ...mine, [k]: true }, opts.gun); model.dress({ ...mine, [k]: true }); view.to = near(wide ? 'all' : k);
  document.querySelectorAll('#slots button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.part === k); b.classList.toggle('has', !!mine[b.dataset.part]); });
  $('partName').textContent = P.name; $('partDoes').innerHTML = [...P.does, '10% more damage'].map(t => `<li>${t}</li>`).join(''); $('benchScrap').textContent = `${opts.scrap.toLocaleString('en-GB')} scrap`;
  const kickOf = g => (g.rise + g.drift) * Math.sqrt(g.rpm / 650), bars = [['Damage', g => Math.sqrt(g.damage * g.pellets / 210)], ['Range', g => Math.sqrt(g.near / 38)], ['Fire rate', g => Math.sqrt(g.rpm / 850)], ['Raise speed', g => 170 / g.raise], ['Control', g => 1 / (1 + kickOf(g) * .62)], ['Magazine', g => Math.sqrt(g.mag / 52)]];
  $('bars').innerHTML = bars.map(([n, f]) => { const a = clamp(f(now), 0, 1) * 100, b = clamp(f(then), 0, 1) * 100; return `<div><span>${n}</span><i><b style="width:${a}%"></b><u style="left:${a}%;width:${Math.max(0, b - a)}%"></u></i></div>`; }).join('');
  const b = $('fitPart'); b.disabled = on || opts.scrap < cost; b.innerHTML = on ? 'Fitted' : opts.scrap >= cost ? `Fit for ${cost.toLocaleString('en-GB')} scrap` : `Needs ${(cost - opts.scrap).toLocaleString('en-GB')} more scrap`; $('takeOff').hidden = !on;
}
function buy() { if (has()[pick] || opts.scrap < price()) return; opts.scrap -= price(); opts.kit[opts.gun] = { ...has(), [pick]: true }; save(); gun = fit(tune, fitted(), opts.gun); arm.ammo = gun.mag; snd.wake(); snd.play('l85.bolt', { gain: .7 }); snd.play('l85.in', { gain: .6, delay: .12 }); view.vy = 2.6; sums(); choose(pick); }
function benchDraw(dt) {
  const t = view.to || near('all'), k = 1 - Math.exp(-dt * 5); view.z = lerp(view.z, t[0], k); view.y = lerp(view.y, t[1], k); if (!view.held && t !== view.was) { view.yaw = lerp(view.yaw, t[2], k); view.pitch = lerp(view.pitch, t[3], k); if (Math.abs(view.yaw - t[2]) < .01) view.was = t; } view.zoom = lerp(view.zoom, t[4], k); view.yaw += view.vy * dt; view.vy *= Math.exp(-dt * 2.4);
  const m = model.root; m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); model.mag.position.set(0, 0, 0); model.mag.rotation.x = 0; model.mag.visible = true; model.hold.visible = model.left.visible = model.right.visible = false; m.visible = true; model.item.visible = false; if (model.D.bolt) { model.bolt.position.set(...model.D.boltAt); model.bolt.rotation.z = 0; } model.dot.material.opacity = 0; fx.flash.visible = false; bench.visible = true; bench.rotation.y = Math.PI / 2;
  const wide = W / H, d = (wide > 1.2 ? .98 : 1.5) / view.zoom, cy = Math.cos(view.pitch); gunCam.fov = 40; gunCam.aspect = wide; const c = V(0, view.y, view.z), p = V(Math.sin(view.yaw) * cy * d, Math.sin(view.pitch) * d, Math.cos(view.yaw) * cy * d).add(c); if (p.y < -.24) p.y = -.24; gunCam.position.copy(p); gunCam.lookAt(c); gunCam.setViewOffset(W, H, wide > 1.2 ? W * .085 : 0, wide > 1.2 ? 0 : H * .16, W, H); gunCam.updateProjectionMatrix();
  key.position.set(-1.3, 1.25, -.15); key.intensity = 4.6; gunScene.environmentIntensity = 1.7; renderer.setClearColor(0x141d22, 1); renderer.clear(); renderer.render(gunScene, gunCam); renderer.setClearColor(0, 1); gunCam.clearViewOffset(); gunCam.position.set(0, 0, 0); gunCam.rotation.set(0, 0, 0);
}
function benchWire() {
  $('slots').innerHTML = Object.entries(SLOT_NAMES).map(([k, n]) => `<button type="button" data-part="${k}">${n}</button>`).join(''); document.querySelectorAll('#slots button').forEach(b => { b.onclick = () => choose(b.dataset.part); });
  $('fitPart').onclick = buy; $('guns').innerHTML = Object.entries(GUNS).map(([k, g]) => `<button type="button" data-gun="${k}">${g.name}</button>`).join(''); document.querySelectorAll('#guns button').forEach(b => { b.onclick = () => { benchGun(b.dataset.gun); snd.wake(); snd.voice(opts.gun); snd.play(`${opts.gun}.${model.D.pump ? 'pumpFwd' : model.D.id === 'k98' ? 'boltFwd' : model.D.id === 'mp5' ? 'slap' : 'bolt'}`, { gain: .6 }); }; });
  $('takeOff').onclick = () => { const p = { ...has() }; delete p[pick]; opts.kit[opts.gun] = p; opts.scrap += PRICES[owned()]; save(); gun = fit(tune, fitted(), opts.gun); snd.play('l85.out', { gain: .6 }); choose(pick); }; $('leaveBench').onclick = closeBench; document.querySelectorAll('.toBench').forEach(b => { b.onclick = openBench; });
  let last = null; canvas.addEventListener('pointerdown', e => { if (!benching) return; last = [e.clientX, e.clientY]; view.held = true; view.was = view.to; canvas.setPointerCapture(e.pointerId); }); canvas.addEventListener('pointermove', e => { if (!benching || !last) return; view.yaw -= (e.clientX - last[0]) * .008; view.pitch = clamp(view.pitch + (e.clientY - last[1]) * .006, -.25, 1.2); view.vy = -(e.clientX - last[0]) * .12; last = [e.clientX, e.clientY]; }); const up = () => { last = null; view.held = false; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  document.querySelectorAll('[data-room]').forEach(b => { b.onclick = async () => { if (b.dataset.room === opts.room || b.disabled) return; document.querySelectorAll('[data-room]').forEach(q => { q.disabled = true; }); try { await enter(b.dataset.room); save(); } catch (e) { trouble(e); } document.querySelectorAll('[data-room]').forEach(q => { q.disabled = false; }); best(); }; });
}

function panel(open) { $('panel').classList.toggle('open', open); $('panel').inert = !open; if (open && document.pointerLockElement) document.exitPointerLock(); if (open) sums(); }
/** What the current numbers mean in a fight. */
function sums() {
  const p = fit(tune, false, opts.gun), f = fit(tune, true, opts.gun), n = g => ({ ...g, damage: g.damage * g.pellets, far: g.far * g.pellets }), row = (t, q, hp, g = n(q)) => `<tr><td>${t}</td><td>${hitsToKill(g, 10, hp)}</td><td>${hitsToKill(g, 10, hp, 'head')}</td><td>${timeToKill(g, 10, hp).toFixed(2)} s</td></tr>`;
  $('sums').innerHTML = '<tr><th>At 10 m</th><th>Body</th><th>Head</th><th>Time</th></tr>' + row('Full on plain', f, 100) + row('Plain on plain', p, 100) + row('Plain on full', p, 160);
  $('fitName').textContent = GUNS[opts.gun].name; $('fit').setAttribute('aria-pressed', opts.full);
}
const KEYS_OF = Object.fromEntries(Object.values(KNOBS).flatMap(g => Object.entries(g)));
function buildPanel() {
  const wrap = $('knobs');
  for (const [name, set] of Object.entries(KNOBS)) {
    const d = document.createElement('details'); d.innerHTML = `<summary>${name}</summary>`; if (name === 'Aim') d.open = true;
    for (const [k, [def, lo, hi, st, label, unit]] of Object.entries(set)) {
      const l = document.createElement('label'); l.className = 'knob'; l.innerHTML = `<span>${label}</span><output></output><input type="range" min="${lo}" max="${hi}" step="${st}" data-k="${k}">`; const i = l.querySelector('input'), o = l.querySelector('output');
      const put = () => { o.textContent = (+tune[k]).toFixed(st < .1 ? 2 : st < 1 ? 1 : 0) + (unit && unit !== '°' && unit !== '×' ? ' ' : '') + unit; l.classList.toggle('moved', Math.abs(tune[k] - def) > 1e-6); }; l.put = () => { i.value = tune[k]; put(); }; l.put();
      i.addEventListener('input', () => { tune[k] = +i.value; put(); gun = fit(tune, fitted(), opts.gun); sums(); store.set('popshot-tune', tune); }); l.addEventListener('dblclick', () => { tune[k] = def; l.put(); gun = fit(tune, fitted(), opts.gun); sums(); store.set('popshot-tune', tune); }); d.append(l);
    }
    wrap.append(d);
  }
  $('reset').onclick = () => { Object.assign(tune, defaults()); store.set('popshot-tune', tune); document.querySelectorAll('.knob').forEach(l => l.put?.()); gun = fit(tune, fitted(), opts.gun); sums(); };
  $('copy').onclick = async () => { const d = defaults(), out = Object.keys(d).filter(k => Math.abs(d[k] - tune[k]) > 1e-6).map(k => `${KEYS_OF[k][4]}: ${tune[k]} (was ${d[k]})`), s = [out.length ? 'Popshot tuning\n' + out.join('\n') : 'Popshot tuning: nothing changed', '', VERSION, `${Math.round(1000 / frameMs)} fps, ${lagMs.length ? Math.round(lagMs.reduce((a, v) => a + v, 0) / lagMs.length) + ' ms' : 'no shots yet'}, sharpness ${(scale * opts.sharp).toFixed(2)}, ${input.kind}`, `${innerWidth}x${innerHeight} at ${devicePixelRatio}`, navigator.userAgent, `Problems: ${troubles}${lastTrouble ? ' ' + lastTrouble : ''}${snd.play.error ? ' Sound: ' + snd.play.error : ''}${stalls ? ` Stalls: ${stalls}` : ''}${store.get('popshot-lost', {}).when ? ' Graphics lost ' + store.get('popshot-lost', {}).when : ''}`].join('\n'); let ok = true; try { await navigator.clipboard.writeText(s); } catch (e) { ok = false; } $('copy').textContent = ok ? 'Copied' : 'Could not copy'; setTimeout(() => { $('copy').textContent = 'Copy my numbers'; }, 1500); };
}
function syncOpts() { document.querySelectorAll('[data-opt]').forEach(b => { const v = opts[b.dataset.opt]; if (b.type === 'checkbox') b.checked = !!v; else if (b.type === 'range' || b.tagName === 'SELECT') b.value = v; }); placeButtons(opts); document.body.classList.toggle('simple', !!+opts.simple); }
function wire() {
  document.querySelectorAll('[data-opt]').forEach(b => b.addEventListener(b.type === 'range' ? 'input' : 'change', async () => {
    const k = b.dataset.opt; opts[k] = b.type === 'checkbox' ? b.checked : +b.value; if (k === 'full') refit(opts.full); if (k === 'tough') people.forEach(q => { if (!q.dead) q.hp = opts.tough ? 160 : 100; });
    if (k === 'gyro') { if (opts.gyro && !await input.askGyro()) { opts.gyro = false; b.checked = false; } input.gyro = opts.gyro; } if (k === 'volume') { snd.wake(); snd.setVolume(opts.volume); } if (k === 'sharp') size(); if (k === 'mirror') enter(opts.room).catch(trouble); if (k === 'toggleAim') input.touchAim = input.mouseAim = false; syncOpts(); save();
  }));
  const showLayout = editor(opts, save, () => { show(layoutFrom); if (layoutFrom === 'home') idleShow = true; }); let layoutFrom = 'home'; $('openLayout').onclick = () => { layoutFrom = document.body.dataset.screen; panel(false); if (layoutFrom === 'play') { stop(); layoutFrom = 'pause'; } document.body.dataset.input = 'touch'; show('layout'); showLayout(); };
  $('streakKey').onclick = () => input.tap('streak'); $('free').onclick = () => start('free'); $('run').onclick = () => start('run'); $('again').onclick = () => start('run'); $('resume').onclick = () => { snd.wake(); show('play'); go(); }; $('reload').onclick = () => location.reload(); $('restart').onclick = () => start(game.mode);
  document.querySelectorAll('.toHome').forEach(b => { b.onclick = home; }); $('menuBtn').onclick = openMenu; $('tuneBtn').onclick = () => panel(!$('panel').classList.contains('open')); $('closePanel').onclick = () => { panel(false); if (document.body.dataset.screen === 'play' && input.kind === 'mouse') input.lock(); }; document.querySelectorAll('.toPanel').forEach(b => { b.onclick = () => panel(true); }); $('fit').onclick = nextGun; $('ammoBox').onclick = () => input.tap('reload');
  input.onUnlock = () => { if (!$('panel').classList.contains('open')) openMenu(); }; input.onKind = k => { document.body.dataset.input = k; }; document.body.dataset.input = input.kind = matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse';
  addEventListener('keydown', e => { if (e.code === 'Escape') { if ($('panel').classList.contains('open')) panel(false); else if (document.body.dataset.screen === 'play' && !document.pointerLockElement) openMenu(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (!paused) openMenu(); snd.hush(); } });
  window.pfBack = { deep: () => $('panel').classList.contains('open') || document.body.dataset.screen !== 'home', go: () => { if ($('panel').classList.contains('open')) panel(false); else if (benching) closeBench(); else if (document.body.dataset.screen === 'layout') $('layoutDone').click(); else if (document.body.dataset.screen === 'play') openMenu(); else home(); } };
  // The menus work from a controller too: A presses, up and down move, Start carries on.
  let was = []; setInterval(() => { if (!paused) return; const p = [...(navigator.getGamepads?.() || [])].find(q => q?.connected); if (!p) return; const n = p.buttons.map(b => b.pressed), hit = i => n[i] && !was[i]; const box = $(document.body.dataset.screen), list = box ? [...box.querySelectorAll('button')].filter(b => b.offsetParent) : [], i = list.indexOf(document.activeElement);
    if (n.some(Boolean)) input.use('pad'); if (hit(13) || hit(15)) list[(i + 1) % list.length]?.focus(); if (hit(12) || hit(14)) list[(i - 1 + list.length) % list.length]?.focus(); if (hit(0)) (list[i] || list[0])?.click(); if (hit(9) && document.body.dataset.screen === 'pause') $('resume').click(); was = n; }, 60);
}

let stalls = 0;
/** The phone can take the graphics away when it runs short of memory. Say so, and offer to start again a little lighter. */
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); store.set('popshot-lost', { when: `${new Date().toISOString().slice(0, 16)}, ${game.kills} kills` }); opts.sharp = Math.max(.5, opts.sharp - .2); save(); stop(); show('lost'); });
// If frames stop arriving while playing, note it and ask for another.
setInterval(() => { if (!paused && !document.hidden && performance.now() - lastFrame > 2500) { stalls++; lastFrame = performance.now(); requestAnimationFrame(frame); } }, 1000);
async function boot() {
  await document.fonts?.load('600 40px "Barlow Condensed"').catch(() => {});
  await enter(opts.room === 'range' ? 'range' : 'arcade'); arms(opts.gun);
  key.position.set(-.7, 1.3, .55); key.target.position.set(.05, -.1, -.3); key.castShadow = true; key.shadow.mapSize.setScalar(SMALL ? 512 : 1024); Object.assign(key.shadow.camera, { left: -.55, right: .55, top: .55, bottom: -.55, near: .2, far: 3 }); key.shadow.bias = -.0006; key.shadow.normalBias = .003; key.shadow.radius = 2.5;
  const cool = new T.DirectionalLight(0x86b4ff, .75); cool.position.set(1.4, .4, -.4); gunScene.add(key, key.target, cool);
  fx = new Effects(scene, gunScene, p => snd.play('casing', { at: p.toArray(), gain: .5, echo: .1 })); gunScene.add(fx.flash);
  const wg = worldGun(); benchSet(); people = [0, 1, 2, 3, 4].map(i => { const q = new Person(scene, wg, model.metal); q.lane = i; q.onLand = w => snd.play('fall', { at: w.p.toArray(), gain: .9, echo: .15 }); spawn(q); return q; });
  streaks = makeStreaks({ scene, me, hall: () => HALL, blocks: () => BLOCKS, people: () => people, clear, sound: (n, o) => snd.play(n, o), banner, dim, strike, drown: die, boosted: () => { refit(opts.full); me.hp = 160; }, shootBack: () => opts.shootBack, puff: p => fx.wall(p.clone().setY(.03), V(0, 1, 0), 'wood', .5), sparks: p => { for (let i = 0; i < 3; i++) fx.wall(p, V(R(-1, 1), R(-.2, 1), R(-1, 1)).normalize(), 'metal', 0); } });
  buildPanel(); benchWire(); wire(); syncOpts(); refit(opts.full); best(); addEventListener('resize', size); size();
  // Compile everything now, so the first shot doesn't stutter.
  fx.flash.visible = fx.far.visible = true; fx.light.intensity = fx.gunLight.intensity = 1; for (const k in model.v) model.v[k].forEach(m => { m.visible = true; }); model.hold.visible = model.item.visible = true; streaks.warm(true); renderer.compile(scene, camera); renderer.compile(gunScene, gunCam); draw(); streaks.warm(false); model.dress(fitted()); model.hold.visible = model.item.visible = false; fx.flash.visible = fx.far.visible = false; fx.light.intensity = fx.gunLight.intensity = 0;
  document.body.classList.add('ready'); requestAnimationFrame(frame);
}
if (DEMO) window.__pop = { info: () => renderer.info.render, troubles: () => [troubles, lastTrouble], me, arm, game, opts, tune, input, people: () => people, step, draw, start, refit, streaks: () => streaks, dim, blocks: () => BLOCKS, arms, has, benchGun, view, gun: () => gun, near, hurt, fx: () => fx, camera, model: () => model, enter, openBench, choose, draw2: () => benchDraw(.5), spawn, trace, eyeV, fwd, tick(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) { arm.fresh = false; step(dt); fx.update(dt, arm.fresh); hud(dt); } draw(); }, hold(v) { paused = v; } };
boot().catch(e => { console.error(e); $('loading').textContent = 'Popshot could not start. It needs a browser with WebGL 2.'; });
