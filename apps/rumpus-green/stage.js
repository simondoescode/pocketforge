// Draws the course, the characters and the effects, and moves the camera. Knows nothing about rules.
import * as T from './vendor/three.js';
import { CHARS, features, splat, SPLAT_MOOD, SPLAT_COL, TRAIL_COLS } from './chars.js';
import { Batch, dress, puddle, THEMES, V, box, ball, cone, cyl, ring } from './props.js';
import { BACK } from './island.js';
import { AIR, envOf, forget, isRich, lacquer, loadSkies, moodOf, paint, setRich, suit } from './light.js';
import { crowd } from './crowd.js';
import { R, REST, MOVE, RAIL, SUNK, SPLASH, WAIT, OUT, HZ, zoneSize, eyeAt, leafAt } from './sim.js';

// Most detail first. Pixel limits matter most: a big tablet screen is a lot to fill.
// rich: real materials lit by the photograph of the place.
const DETAIL = [{ px: 2.3e6, dpr: 3, shadow: 2048, every: 1, rich: 1 }, { px: 1.3e6, dpr: 2, shadow: 1024, every: 1, rich: 1 }, { px: 0.85e6, dpr: 1.5, shadow: 1024, every: 3 }, { px: 0.55e6, dpr: 1.25, shadow: 512, every: 4 }];
const FOV = 38, TAN = Math.tan(FOV * Math.PI / 360);
let weak = false, gl, scene, sun, hemi, lamp, set, mood = null, due = true, level = 0, W = 1, H = 1, frame = 0, time = 0;
let men = [], zones = new Map(), bits, flakes, arrows = [], halo, ghost;
let shake = 0;
const q1 = new T.Quaternion(), v1 = new T.Vector3(), v2 = new T.Vector3(), O = new T.Object3D(), tint = new T.Color();

export function open(canvas) {
  gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  // Graphics chips that can't keep up with the real materials start one step lower.
  const x = gl.getContext(), who = x.getExtension('WEBGL_debug_renderer_info'); weak = /Adreno[^0-9]*([3-5]\d\d|6[01]\d)\b|Mali-(4\d\d|T\d|G31|G5[0-2]\b)|PowerVR (Rogue )?(G|GE|GM)|VideoCore/i.test(who ? x.getParameter(who.UNMASKED_RENDERER_WEBGL) : '');
  gl.toneMapping = T.CustomToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.shadowMap.autoUpdate = false;
  scene = new T.Scene(); split(1);
  hemi = new T.HemisphereLight('#fff', '#888', 1.6); sun = new T.DirectionalLight('#fff', 2.4); sun.castShadow = true; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; scene.add(hemi, sun, sun.target); hemi.layers.enable(BACK); sun.layers.enable(BACK); lamp = new T.PointLight('#ffd79a', 26, 13, 1.6); lamp.visible = false; scene.add(lamp);
  // The graphics chip can lose everything, most often for lack of memory. The light of each place is then made again, and one step less is drawn.
  canvas.addEventListener('webglcontextrestored', () => { forget(); far = null; sun.shadow.map?.dispose(); sun.shadow.map = null; setLevel(level + 1); });
  loadSkies(new URL('./skies.bin', import.meta.url)).then(() => { forget(); due = true; }, () => {});
  // Round puffs and drops, and flat paper for confetti.
  [bits, flakes] = [new T.SphereGeometry(0.62, 8, 6), new T.BoxGeometry(1, 1, 1)].map(g => { const m = new T.InstancedMesh(g, new T.MeshBasicMaterial(), 320); m.frustumCulled = false; for (let i = 0; i < 320; i++) { O.scale.setScalar(0); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.setColorAt(i, tint.set('#fff')); } return m; }); bits.list = [];
  halo = new T.Mesh(ring(0.34, 0.022, 6, 40), new T.MeshBasicMaterial({ color: '#ffffff' })); halo.rotation.x = 1.5708; halo.visible = false;
  ghost = new T.Mesh(ring(1, 0.05, 6, 44), new T.MeshBasicMaterial({ color: '#ffffff' })); ghost.rotation.x = 1.5708; ghost.visible = false;
  scene.add(bits, flakes, halo, ghost); suit(scene); setLevel(0); size(); refit();
}
// What lies behind the course is drawn into a small picture, blurred across and then down, and put behind the rest.
// That keeps the eye on the course, and is less to draw than a sharp background.
let far = null;
function backdrop(v, sky, dist) {
  // On slower devices the blurred picture is made anew only every second or third frame, which can't be told apart.
  if (far && level && views.length < 2 && scene.background === far.a.texture && frame % (level + 1)) return;
  if (!far) {
    const pic = () => new T.WebGLRenderTarget(8, 8, { type: T.HalfFloatType }), s = new T.Scene(), m = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { map: { value: null }, d: { value: new T.Vector2() }, last: { value: 0 } }, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: 'varying vec2 u; uniform sampler2D map; uniform vec2 d; uniform float last; void main() { vec4 c = texture2D(map, u) * .204; c += (texture2D(map, u + d * 1.41) + texture2D(map, u - d * 1.41)) * .304; c += (texture2D(map, u + d * 3.29) + texture2D(map, u - d * 3.29)) * .094; c.rgb = clamp(mix(vec3(dot(c.rgb, vec3(.3, .59, .11))), c.rgb, 1. + last * .55), 0., 8.); gl_FragColor = vec4(c.rgb, 1.); }' }), q = new T.Mesh(new T.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q); far = { a: pic(), b: pic(), s, m };
  }
  const h = 170, w = Math.max(1, Math.round(h * v.cam.aspect)), { a, b, s, m } = far, fog = scene.fog, was = [fog.near, fog.far], fresh = gl.shadowMap.needsUpdate; a.setSize(w, h); b.setSize(w, h);
  gl.setScissorTest(false); gl.shadowMap.needsUpdate = false; fog.near = dist * 0.55; fog.far = dist * 1.9 + 16; scene.background = sky; AIR.airMist.value.x = 0; v.cam.layers.set(BACK); gl.setRenderTarget(a); gl.render(scene, v.cam); v.cam.layers.set(0);
  for (const [from, to, x, y] of [[a, b, 1 / w, 0], [b, a, 0, 1 / h]]) { m.uniforms.map.value = from.texture; m.uniforms.d.value.set(x, y); m.uniforms.last.value = y ? 1 : 0; gl.setRenderTarget(to); gl.render(s, v.cam); }
  gl.setRenderTarget(null); [fog.near, fog.far] = was; scene.background = a.texture; AIR.airMist.value.x = mood.mist || 0; gl.shadowMap.needsUpdate = fresh;
}
// A new size or level empties the picture, so both wait until just before the next one is drawn.
export function setLevel(n) { level = Math.max(0, Math.min(DETAIL.length - 1, n)); due = true; }
export const firstLevel = () => weak ? 2 : 0, getLevel = () => level, LEVELS = DETAIL.length;
export function size() { W = innerWidth; H = innerHeight; due = true; lay(); }
function refit() {
  due = false; const d = DETAIL[level], real = !!d.rich; if (sun.shadow.mapSize.x !== d.shadow) { sun.shadow.mapSize.set(d.shadow, d.shadow); sun.shadow.map?.dispose(); sun.shadow.map = null; }
  gl.setPixelRatio(Math.min(devicePixelRatio || 1, d.dpr, Math.sqrt(d.px / (W * H)))); gl.setSize(W, H, false); if (real !== isRich()) { setRich(real); suit(scene); }
  if (set) { set.crowd.shade(level < 2); light(); } gl.shadowMap.needsUpdate = true;
}
// The light of this place, for real materials or plain ones.
function light() {
  const C = set.C, M = mood = moodOf(C.course, C.dark), real = isRich(), th = set.theme; scene.environment = real ? envOf(gl, C.course, !!C.dark) : null; scene.environmentIntensity = M.env; gl.toneMappingExposure = M.expo;
  hemi.color.set(th.hemi[0]); hemi.groundColor.set(M.floor); hemi.intensity = real ? M.fill : M.plain; sun.color.set(M.sunC); sun.intensity = M.sunI; sun.shadow.radius = M.soft * DETAIL[level].shadow / 2048; lamp.visible = !!C.dark && real; lamp.intensity = 7;
  AIR.airFog.value.set(set.sky); AIR.airLamp.value.set(M.lamp?.[0] || '#000').multiplyScalar(M.lamp?.[1] || 0); AIR.airNeon.value.set(M.neonC || '#000').multiplyScalar(M.neon || 0); AIR.airFuzz.value.set(M.fuzz).multiplyScalar(C.dark ? 0.12 : 0.16); AIR.airFinish.value.set(M.finish, 0, 0, M.glow); AIR.airDamp.value = M.damp || 0; AIR.airMist.value.set(M.mist || 0, C.low); AIR.airSpark.value = M.spark || 0;
}

// ---- characters
const faces = new Map();
function face(ch, mood, mess = '') {
  const key = mood + mess; if (faces.has(key)) return faces.get(key);
  const v = document.createElement('canvas'); v.width = v.height = 160; const c = v.getContext('2d'); c.translate(80, 76); c.scale(76, 76); features(c, mood); if (mess) splat(c, mess);
  const t = new T.CanvasTexture(v); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; faces.set(key, t); return t;
}
const SKIN0 = lacquer(), skin = () => isRich() === !!SKIN0.real ? SKIN0 : SKIN0.twin, r = 0.225;
// Hats sit on the ball, in the same spot as in the drawn portraits.
function hat3(E, n) {
  if (n === 1) { E.add(cone(0.1, 0.26, 16), '#8f6be8', 0, 0.31, 0); E.add(cyl(0.05, 0.072, 0.06, 16), '#ffd23e', 0, 0.3, 0); E.add(ball(0.035, 8, 8), '#ff5c4d', 0, 0.44, 0); }
  if (n === 2) { E.add(ball(0.175, 18, 12), '#e8404a', 0, 0.16, 0, { s: [1, 0.95, 1] }); E.add(ring(0.165, 0.035, 8, 22), '#ffffff', 0, 0.17, 0, { rx: 1.5708 }); E.add(ball(0.055, 10, 8), '#ffffff', 0, 0.345, 0); }
  if (n === 3) { E.add(ball(0.17, 18, 12), '#2f8fe8', 0, 0.16, 0, { s: [1, 0.85, 1] }); E.add(cyl(0.13, 0.13, 0.02, 18), '#1d62aa', 0, 0.19, -0.15, { s: [1, 1, 1.1] }); E.add(ball(0.025, 6, 6), '#ffffff', 0, 0.305, 0); }
  if (n === 4) { E.add(cyl(0.125, 0.115, 0.16, 16), '#eef1f7', 0, 0.27, 0); for (let i = 0; i < 5; i++) E.add(ball(0.08, 10, 8), '#ffffff', Math.cos(i * 1.257) * 0.08, 0.37, Math.sin(i * 1.257) * 0.08); E.add(ball(0.09, 10, 8), '#ffffff', 0, 0.41, 0); }
  if (n === 5) { E.add(cyl(0.2, 0.2, 0.018, 22), '#2a2140', 0, 0.2, 0); E.add(cyl(0.125, 0.11, 0.24, 18), '#2a2140', 0, 0.32, 0); E.add(cyl(0.117, 0.115, 0.045, 18), '#e8404a', 0, 0.235, 0); }
  if (n === 6) { E.add(ball(0.2, 18, 12), '#2a2140', 0, 0.24, 0, { s: [1.25, 0.62, 0.42] }); E.add(cyl(0.21, 0.2, 0.02, 20), '#2a2140', 0, 0.185, 0, { s: [1.2, 1, 0.8] }); E.add(ball(0.04, 8, 8), '#ffffff', 0, 0.26, -0.08, { s: [1, 0.95, 0.4] }); }
  if (n === 7) { E.add(cyl(0.135, 0.12, 0.09, 18), '#ffc21a', 0, 0.235, 0); for (let i = 0; i < 7; i++) { const a = i * 0.8976; E.add(cone(0.038, 0.11, 6), '#ffc21a', Math.cos(a) * 0.115, 0.325, Math.sin(a) * 0.115); E.add(ball(0.02, 6, 6), ['#ff5c4d', '#3fa9f5', '#5cc653'][i % 3], Math.cos(a) * 0.13, 0.24, Math.sin(a) * 0.13); } }
}
let dark = null;
function man(o) {
  const i = o.c ?? o, ch = CHARS[i], g = new T.Group(), body = new T.Group(), B = new Batch(), E = new Batch();
  B.add(ball(r, 24, 18), ch.body); B.add(ball(r, 20, 10), ch.belly, 0, -0.018, -0.0, { s: [0.93, 0.93, 0.98], rx: 0.2 });
  const two = f => { f(-1); f(1); };
  // A Batch takes (x, height, y); y points away from the face.
  if (ch.ears === 'bunny') two(s => { E.add(ball(0.07, 10, 10), ch.body, s * 0.08, 0.36, 0, { s: [0.8, 2.4, 0.6], rz: -s * 0.16 }); E.add(ball(0.05, 8, 8), ch.belly, s * 0.082, 0.36, -0.022, { s: [0.7, 2.4, 0.6], rz: -s * 0.16 }); });
  if (ch.ears === 'cat') two(s => E.add(cone(0.085, 0.17, 4), ch.body, s * 0.13, 0.245, 0, { rz: -s * 0.4 }));
  if (ch.ears === 'bear') two(s => { E.add(ball(0.075, 12, 10), ch.body, s * 0.15, 0.2, 0, { s: [1, 1, 0.6] }); E.add(ball(0.045, 10, 8), ch.belly, s * 0.15, 0.2, -0.03, { s: [1, 1, 0.6] }); });
  if (ch.ears === 'frog') two(s => { E.add(ball(0.08, 12, 10), ch.body, s * 0.11, 0.22, 0); E.add(ball(0.055, 10, 8), '#ffffff', s * 0.11, 0.235, -0.04); E.add(ball(0.03, 8, 6), '#2a2140', s * 0.11, 0.24, -0.078); });
  if (ch.ears === 'fin') E.add(cone(0.12, 0.26, 12), ch.dark, 0.02, 0.27, 0.03, { s: [0.9, 1, 0.3], rz: -0.2 });
  if (ch.ears === 'antenna') two(s => { E.add(cyl(0.013, 0.013, 0.2, 6), ch.dark, s * 0.09, 0.3, 0, { rz: -s * 0.35 }); E.add(ball(0.042, 10, 8), '#ff5c4d', s * 0.125, 0.4, 0); });
  if (ch.ears === 'horns') two(s => E.add(cone(0.05, 0.17, 10), '#ffe7c2', s * 0.12, 0.25, 0, { rz: -s * 0.3 }));
  if (ch.ears === 'tuft') for (const [x, k] of [[-0.07, 0.06], [0, 0.085], [0.08, 0.06]]) E.add(ball(k, 10, 8), ch.body, x, 0.235, 0);
  hat3(E, o.h || 0);
  two(s => E.add(ball(0.06, 10, 8), ch.dark, s * 0.09, -0.195, -0.05, { s: [0.9, 0.5, 1.3] }));
  const ears = E.mesh(skin()), look = new T.Mesh(new T.SphereGeometry(r * 1.025, 22, 18, 1.5708 - 1.12, 2.24, 0.42, 2.1), new T.MeshBasicMaterial({ transparent: true, map: face(ch, 'calm'), polygonOffset: true, polygonOffsetFactor: -1, toneMapped: false }));
  // The soft dark right under a ball: it shows where the ball touches the ground, or how high above it is.
  dark ||= (() => { const v = document.createElement('canvas'); v.width = v.height = 64; const c = v.getContext('2d'), d = c.createRadialGradient(32, 32, 2, 32, 32, 32); d.addColorStop(0, 'rgba(10,6,34,.8)'); d.addColorStop(0.45, 'rgba(10,6,34,.42)'); d.addColorStop(1, 'rgba(10,6,34,0)'); c.fillStyle = d; c.fillRect(0, 0, 64, 64); return new T.CanvasTexture(v); })();
  const foot = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: dark, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); foot.visible = false; foot.renderOrder = 2; scene.add(foot);
  body.add(B.mesh(skin()), ears, look); g.add(body); g.visible = false; scene.add(g);
  return { trail: o.t || 0, puff: 0, g, foot, body, ears, look, ch, mood: 'calm', until: 0, start: 0, last: null, off: new T.Vector3(), pop: 0, squash: 0, mess: '', clean: 0, dance: 0, in: 0, fin: null, hue: o.hue || ch.body };
}
export function cast(list) { for (const m of men) { scene.remove(m.g, m.foot); if (m.bomb) scene.remove(m.bomb); } men = list.map(man); }
export function emote(p, mood) { const m = men[p]; if (m) { m.mood = mood; m.start = time; m.until = time + 2.1; } }
// Something thrown at another player: it flies over, then done() runs as it lands.
const shots = [], AMMO = {};
function ammo(k) {
  if (AMMO[k]) return AMMO[k].clone(); const B = new Batch();
  if (k === 'pie') { B.add(cyl(0.3, 0.22, 0.12, 18), '#d49a52', 0, 0, 0).add(ball(0.27, 16, 8), '#fff6d6', 0, 0.07, 0, { s: [1, 0.5, 1] }).add(ball(0.06, 8, 8), '#e8303f', 0, 0.22, 0); }
  if (k === 'tomato') B.add(ball(0.2, 14, 10), '#ee4b3b', 0, 0, 0, { s: [1, 0.88, 1] }).add(cone(0.08, 0.06, 5), '#2c8234', 0, 0.18, 0);
  if (k === 'flowers') ['#ff5a8a', '#8f6be8', '#ff9b2f'].forEach((c, i) => { const x = Math.cos(i * 2.1) * 0.12, y = Math.sin(i * 2.1) * 0.12; B.add(cyl(0.015, 0.015, 0.34, 5), '#2c8234', x / 2, -0.1, y / 2); B.add(ball(0.1, 8, 6), c, x, 0.1, y, { s: [1, 0.6, 1] }); B.add(ball(0.045, 6, 6), '#ffd23e', x, 0.17, y); });
  if (k === 'egg') B.add(ball(0.17, 14, 10), '#fff3df', 0, 0, 0, { s: [0.85, 1.12, 0.85] });
  if (k === 'slime') B.add(ball(0.2, 12, 9), '#7be04a').add(ball(0.12, 10, 8), '#7be04a', 0.14, 0.08, 0.05).add(ball(0.11, 10, 8), '#a9f07a', -0.13, 0.06, -0.06).add(ball(0.09, 8, 6), '#4fbf2a', 0.02, -0.15, 0.1);
  if (k === 'balloon') B.add(ball(0.21, 16, 12), '#3fa9f5', 0, 0, 0, { s: [1, 1.12, 1] }).add(cone(0.07, 0.1, 8), '#1d72c4', 0, 0.26, 0, { rx: 3.14 }).add(ball(0.05, 8, 6), '#d5eeff', -0.1, 0.1, -0.13);
  if (k === 'fish') B.add(ball(0.2, 14, 10), '#6fbfe8', 0, 0, 0, { s: [0.5, 0.8, 1.7] }).add(ball(0.17, 12, 8), '#d8f2ff', 0, -0.05, 0, { s: [0.48, 0.7, 1.6] }).add(cone(0.18, 0.22, 4), '#3f8fc4', 0, 0, 0.4, { rx: 1.57, s: [0.3, 1, 1] }).add(ball(0.04, 8, 6), '#ffffff', 0.08, 0.04, -0.2).add(ball(0.04, 8, 6), '#ffffff', -0.08, 0.04, -0.2);
  if (k === 'glitter') ['#ff6fd8', '#ffb400', '#3fa9f5', '#8f6be8', '#5cc653', '#ffffff'].forEach((c, i) => B.add(box(0.1, 0.1, 0.1), c, Math.cos(i * 1.05) * 0.13, Math.sin(i * 2.2) * 0.12, Math.sin(i * 1.05) * 0.13, { ry: i, rx: i }));
  AMMO[k] = B.mesh(); return AMMO[k].clone();
}
export function hurl(p, q, k, done) {
  const m = ammo(k), from = new T.Vector3(), a = men[p]; if (a?.g.visible) from.copy(a.g.position); else { const v = views[0]; from.copy(v.cam.position); from.y -= 1; }
  scene.add(m); shots.push({ m, from, q, k, t: 0, done });
}
function fly(dt) {
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i], b = men[s.q]; s.t += dt / 0.6; if (b?.g.visible) (s.to ||= new T.Vector3()).copy(b.g.position); if (!s.to || s.t >= 1) { scene.remove(s.m); shots.splice(i, 1); if (s.to && b) { b.mess = s.k; b.clean = time + 3; b.squash = 0.35; burst(s.k === 'flowers' || s.k === 'glitter' ? 'confetti' : s.k === 'balloon' ? 'splash' : 'dust', s.to.x, -s.to.z, s.to.y, 22, SPLAT_COL[s.k]); s.done?.(); } continue; }
    s.m.position.lerpVectors(s.from, s.to, s.t); s.m.position.y += Math.sin(s.t * Math.PI) * 1.6; s.m.rotation.set(s.t * 9, s.t * 4, 0);
  }
}
// A stage for the winners, floating over the last cup. order: players, best first; null takes it away.
let deck = null;
export function podium(order) {
  if (deck) { scene.remove(deck.g); deck.g.traverse(o => o.geometry?.dispose()); deck = null; for (const m of men) m.dance = 0; } if (set) set.flag.visible = !order; if (!order) return null;
  const [cx, cy] = set.C.cup, h = set.cupH + 1.1, B = new Batch(), spots = [[0, 0.9], [-1.15, 0.55], [1.15, 0.35], [2.1, 0.12]], cols = ['#ffd23e', '#dfe6f2', '#e09a5a', '#ffffff'];
  B.add(cyl(3, 2.7, 0.3, 40), '#ff5c4d', 0, -0.15, 0).add(cyl(3.06, 3.06, 0.08, 40), '#ffffff', 0, 0, 0); for (let i = 0; i < 20; i++) B.add(ball(0.09, 8, 6), i % 2 ? '#ffd23e' : '#ffffff', Math.cos(i * 0.314) * 2.98, -0.15, Math.sin(i * 0.314) * 2.98);
  const at = order.map((p, i) => { const [x, top] = spots[i], shift = order.length === 4 ? -0.45 : 0; B.add(box(1.02, top, 1.02), cols[i], x + shift, top / 2, 0.2).add(box(1.1, 0.07, 1.1), '#ffffff', x + shift, top, 0.2); men[p].dance = i === 0 ? 2 : 1; return { p, x: cx + x + shift, y: cy + 0.2, h: h + top + 0.03 }; });
  const g = B.mesh(); g.position.copy(V(cx, cy, h)); scene.add(g); deck = { g }; return { at, x: cx, y: cy, h };
}
export const cheer = (x, y, big) => { set.crowd.cheer(time, [x, y], big); set.giant?.cheer(time, big); };
// A putt that only just missed.
export const spotted = () => { if (set.light) set.light.hit = time; set.giant?.cheer(time, false); };
export const gasp = at => { set.giant?.scare(time); if (at) set.crowd.gasp(time, at); };
export const hush = on => set.crowd.hush(on);
export function squash(p, v) { if (men[p]) men[p].squash = Math.min(0.45, v * 0.04); }

// ---- the course
// The height of the ground beside the lane here, or null where there is only sky.
export const giantAt = () => set.giant?.at || [...set.C.cup, set.cupH];
export const peek = () => set;                                    // for measuring, see sources
export const ground = (x, y) => set ? set.dry(x, y) : null;
export function course(C) {
  if (due) refit(); if (set) { scene.remove(set.group); set.group.traverse(o => { o.geometry?.dispose(); if (o.material?.map) o.material.map.dispose(); }); }
  for (const z of zones.values()) scene.remove(z.m); zones.clear();
  set = dress(C); set.C = C; set.crowd = crowd(C, set.spots, set.rides, set.theme); set.crowd.shade(level < 2); set.group.add(set.crowd.group); scene.add(set.group); const th = set.theme;
  podium(null); for (const s of shots.splice(0)) scene.remove(s.m); for (const m of men) { m.mess = ''; m.in = 0; m.fin = null; if (m.bomb) m.bomb.visible = false; } kept = false; set.back = new T.Color(set.sky); scene.fog = new T.Fog(set.sky, 26, 60); suit(scene); light();
    men.forEach(m => { m.last = null; m.off.set(0, 0, 0); m.g.visible = m.foot.visible = false; }); bits.list = []; for (const v of views) v.zoom = 1;
}

// ---- cameras. There is one view, or one for each person when several putt at once. Each follows its own spot and turns
// with the course: yaw is the way it faces, 0 for straight up the course and growing to the right.
let views = [], eyes = [];
const LAYOUT = { 1: [[0, 0, 1, 1]], 2: [[0, 0, 1, 0.5], [0, 0.5, 1, 0.5]], 4: [[0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5], [0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]] };
// n views; owners says which view each player's face turns to.
export function split(n, owners = []) {
  eyes = owners; const from = views[0];
  if (n !== views.length) views = Array.from({ length: n }, () => ({ spot: from ? from.spot.clone() : new T.Vector3(), want: new T.Vector3(), dist: from?.dist || 14, wantDist: 14, yaw: from?.yaw || 0, wantYaw: 0, tilt: from?.tilt || 0.9, wantTilt: 0.9, zoom: 1, cam: new T.PerspectiveCamera(FOV, 1, 1, 400), r: [0, 0, 1, 1] }));
  lay();
}
function lay() {
  views.forEach((v, i) => { const [x, y, w, h] = LAYOUT[views.length][i], side = views.length === 2 && W > H; v.r = side ? [y * W, 0, h * W, H] : [x * W, y * H, w * W, h * H]; v.cam.aspect = v.r[2] / v.r[3]; v.cam.updateProjectionMatrix(); });
}
export const rect = (n = 0) => views[n].r, count = () => views.length, yawOf = (n = 0) => views[n].yaw;
export const viewAt = (px, py) => Math.max(0, views.findIndex(({ r }) => px >= r[0] && px < r[0] + r[2] && py >= r[1] && py < r[1] + r[3]));
// Which way on the course a drag of dx, dy pixels points.
export function toCourse(dx, dy, n = 0) { const { yaw: a, tilt } = views[n], u = -dy / Math.sin(tilt); return [Math.cos(a) * dx + Math.sin(a) * u, -Math.sin(a) * dx + Math.cos(a) * u]; }
export const spot = n => { const q = views[n].want; return { x: q.x, y: -q.z, h: q.y }; };
export function look(n, x, y, h, dist, yaw, tilt, now) {
  const v = views[n]; v.want.copy(V(x, y, h)); v.wantDist = dist; v.wantYaw = yaw; v.wantTilt = tilt;
  if (now) { v.spot.copy(v.want); v.dist = dist; v.yaw = yaw; v.tilt = tilt; }
}
// A new turn: forget any pinching, and get to the ball quickly.
let hurry = 0; export function refocus() { for (const v of views) v.zoom = 1; hurry = 1.1; }
export function zoomBy(k, n = 0) { views[n].zoom = Math.max(0.6, Math.min(1.35, views[n].zoom * k)); }
// How much of the course one pixel covers in the middle of the view.
export const grain = (n = 0) => 2 * views[n].dist * TAN / views[n].r[3];
// How far back the camera must be to show this much of the course, across the view and away from it.
export function reach(across, along, tilt, n = 0) { return Math.max(across / 2 / (TAN * views[n].cam.aspect), along * Math.sin(tilt) / 2 / TAN); }
export const deep = (dist, tilt) => 2 * dist * TAN / Math.sin(tilt);
export const slim = (n = 0) => views[n].cam.aspect < 0.95;
export function jolt(v) { shake = Math.max(shake, v); }
// Where a point on the course is on the screen, and whether it is inside the view.
export function project(x, y, h, n = 0) {
  const { cam, r } = views[n]; v1.copy(V(x, y, h)).applyMatrix4(cam.matrixWorldInverse); const back = v1.z > -0.5; if (back) v1.z = -0.5;
  v1.applyMatrix4(cam.projectionMatrix); if (back) v1.y = -Math.abs(v1.y) - 1;
  return [r[0] + (v1.x + 1) / 2 * r[2], r[1] + (1 - v1.y) / 2 * r[3], !back && Math.abs(v1.x) < 1 && Math.abs(v1.y) < 1];
}
// The point on the course under a finger, at height h.
export function pick(px, py, h = 0, n = 0) { const { cam, r } = views[n]; v1.set((px - r[0]) / r[2] * 2 - 1, 1 - (py - r[1]) / r[3] * 2, 0.5).unproject(cam).sub(cam.position); const k = (h - cam.position.y) / v1.y; return [cam.position.x + v1.x * k, -(cam.position.z + v1.z * k)]; }
const turnTo = (a, b) => { const d = (b - a) % 6.283185; return d > Math.PI ? d - 6.283185 : d < -Math.PI ? d + 6.283185 : d; };

// ---- effects
const PARTY = ['#ff5c4d', '#ffd23e', '#3fa9f5', '#5cc653', '#ff9fc0', '#8f6be8'];
export function burst(kind, x, y, h, n, color) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.28, s = Math.random(), b = { x, y, h: h + 0.1, a: Math.random() * 6, s: 0.06, life: 0.7, g: 9 };
    if (kind === 'confetti') Object.assign(b, { vx: Math.cos(a) * s * 3, vy: Math.sin(a) * s * 3, vh: 4 + Math.random() * 4.5, life: 1.9 + s, c: PARTY[i % 6], s: 0.1, flat: 1, g: 5.5, drag: 1.6 });
    else if (kind === 'splash') Object.assign(b, { vx: Math.cos(a) * (0.6 + s * 2), vy: Math.sin(a) * (0.6 + s * 2), vh: 3 + s * 4, c: color || (i % 2 ? '#ffffff' : set.sky), s: 0.07 + s * 0.09, life: 1 });
    else Object.assign(b, { vx: Math.cos(a) * (1 + s * 2.5), vy: Math.sin(a) * (1 + s * 2.5), vh: 1 + s * 2, c: color || '#ffffff', s: 0.07 + s * 0.07, life: 0.4 + s * 0.3 });
    b.t = b.life; if (bits.list.length < 320) bits.list.push(b);
  }
}
function trail(m, b) {
  const k = m.trail, L = TRAIL_COLS[k], r = () => Math.random() - 0.5; for (let n = Math.min(3, Math.floor(m.puff)); n > 0 && bits.list.length < 290; n--) {
    const c = k === 4 ? L[Math.floor(time * 14) % L.length] : L[Math.floor(Math.random() * L.length)], q = { x: b.x + r() * 0.24, y: b.y + r() * 0.24, h: b.h + 0.12 + Math.random() * 0.2, a: Math.random() * 6, vx: r() * 0.5, vy: r() * 0.5, c };
    Object.assign(q, [0, { vh: 0.8, g: 0, s: 0.1, life: 0.9 }, { vh: 1.2, g: 4, s: 0.08, life: 0.8 }, { vh: 0.3, g: 3, s: 0.15, life: 0.6 }, { vx: 0, vy: 0, vh: 0, g: 0, s: 0.24, life: 1, flat: 1 }, { vh: 1.4, g: 0, s: 0.16, life: 0.45 }, { vh: 0.2, g: 0, s: 0.1, life: 1.3 }, { vh: 2.2, g: 5, s: 0.11, life: 0.9, flat: 1 }][k]); q.t = q.life; bits.list.push(q);
  } m.puff %= 1;
}
export function hitJet(x, y) { const q = set.jets.find(q => q.j.x === x && q.j.y === y); if (q) q.hit = time; }
export function hitBumper(x, y) { const i = set.C.bumpers.findIndex(b => b[0] === x && b[1] === y); if (i >= 0) set.bumpers[i].hit = time; }
// The arrow in front of a ball while its player aims. It shows which way and how hard, and nothing about where the ball
// will end up. list: { x, y, h, dx, dy, k, up } with dx, dy one long, k the power, and up how much the floor climbs that way.
export function aim(list) {
  list.forEach((a, i) => {
    const m = arrows[i] ||= arrow(), L = 0.75 + a.k * 1.75; m.visible = true; m.position.copy(V(a.x + a.dx * 0.34, a.y + a.dy * 0.34, a.h + 0.07 + a.up * 0.34));
    m.rotation.set(Math.atan(a.up), -Math.atan2(a.dx, a.dy), 0); m.children.forEach((c, k) => { const w = k ? 0 : 0.06; c.scale.set(0.42 + a.k * 0.12 + w * 2, 1, L + w * 2); }); m.children[1].material.color.setHSL(0.35 - 0.35 * a.k, 0.95, 0.5);
  });
  for (let i = list.length; i < arrows.length; i++) arrows[i].visible = false;
}
function arrow() {
  const P = [[-0.5, 0], [0.5, 0], [0.5, 0.74], [0, 1], [-0.5, 0.74]], g = new T.BufferGeometry(), at = [], uv = [], m = new T.Group(), v = document.createElement('canvas'); v.width = 4; v.height = 64;
  for (let i = 1; i < 4; i++) for (const [x, y] of [P[0], P[i], P[i + 1]]) { at.push(x, 0, -y); uv.push(x + 0.5, y); }
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(at), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2));
  const c = v.getContext('2d'), f = c.createLinearGradient(0, 64, 0, 0); f.addColorStop(0, 'rgba(255,255,255,0)'); f.addColorStop(0.35, 'rgba(255,255,255,.8)'); f.addColorStop(1, '#fff'); c.fillStyle = f; c.fillRect(0, 0, 4, 64); const map = new T.CanvasTexture(v);
  for (let i = 0; i < 2; i++) { const q = new T.Mesh(g, new T.MeshBasicMaterial({ map, color: i ? '#ff8a2f' : '#2a2140', transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide })); q.position.set(0, 0, i ? 0 : 0.06); q.renderOrder = 5 + i; q.frustumCulled = false; m.add(q); }
  m.rotation.order = 'YXZ'; scene.add(m); return m;
}
export function place(kind, x, y, h, ok) { ghost.visible = !!kind; if (!kind) return; ghost.position.copy(V(x, y, h + 0.06)); ghost.scale.setScalar(zoneSize(kind) || 0.5); ghost.scale.z = 1; ghost.material.color.set(ok ? '#ffffff' : '#ff3d3d'); }

// The pranks that stand on the course.
const TOYS = {
  banana() { const B = new Batch(); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.5, c = Math.cos(a), s = Math.sin(a); B.add(ball(0.2, 12, 8), '#ffd23e', c * 0.2, 0.1, s * 0.2, { s: [1.35, 0.42, 0.62], ry: a, rz: -0.35 }).add(ball(0.2, 10, 6), '#fff0a8', c * 0.23, 0.13, s * 0.23, { s: [1.05, 0.3, 0.42], ry: a, rz: -0.35 }); } B.add(cyl(0.05, 0.1, 0.24, 8), '#ffd23e', 0, 0.26, 0, { rz: 0.2 }).add(ball(0.05, 8, 6), '#7a4e26', -0.03, 0.39, 0); return B.mesh(); },
  fan(z) {
    const g = new T.Group(), B = new Batch(), W = new Batch(); B.add(cyl(0.34, 0.4, 0.1, 20), '#ff5c4d', 0, 0.05, 0).add(cyl(0.05, 0.05, 0.4, 8), '#ffffff', 0, 0.25, 0).add(ring(0.46, 0.045, 8, 28), '#ffffff', 0, 0.78, 0).add(ring(0.25, 0.018, 6, 22), '#ffffff', 0, 0.78, -0.1).add(cyl(0.12, 0.12, 0.2, 12), '#ff5c4d', 0, 0.78, 0.12, { rx: 1.5708 });
    for (let i = 0; i < 4; i++) { const a = i * 1.5708; W.add(ball(0.2, 10, 6), '#5fd4f5', Math.cos(a) * 0.21, Math.sin(a) * 0.21, 0, { s: [1, 0.6, 0.16], rz: a }); } W.add(ball(0.08, 10, 8), '#ffd23e');
    const w = W.mesh(); w.position.set(0, 0.78, 0); g.add(B.mesh(), w); g.rotation.y = -Math.atan2(z.dx, z.dy); return g;
  },
  shroom() { const B = new Batch(); B.add(cyl(0.15, 0.2, 0.4, 14), '#fff3df', 0, 0.2, 0).add(ball(0.46, 22, 12), '#ff5fc0', 0, 0.4, 0, { s: [1, 0.72, 1] }).add(cyl(0.45, 0.36, 0.06, 22), '#ffd6ee', 0, 0.36, 0); for (const [a, u] of [[0, 0], [0.6, 0.8], [2.1, 0.75], [3.4, 0.85], [4.9, 0.7]]) B.add(ball(0.09, 10, 8), '#ffffff', Math.cos(a) * Math.sin(u) * 0.45, 0.4 + Math.cos(u) * 0.33, Math.sin(a) * Math.sin(u) * 0.45, { s: [1, 0.7, 1] }); return B.mesh(); },
  fog() { const g = new T.Group(), mat = paint({ transparent: true, opacity: 0.93 }); for (let i = 0; i < 3; i++) { const B = new Batch(); for (let j = i; j < 15; j += 3) { const a = j * 2.4, d = Math.sqrt(j / 15) * 2; B.add(ball(0.72 - j * 0.012, 14, 10), j % 2 ? '#f4f7ff' : '#dfe7fb', Math.cos(a) * d, 0.55 + (j % 3) * 0.16, Math.sin(a) * d, { s: [1.1, 0.62, 1] }); } const m = B.mesh(mat); m.castShadow = false; m.home = [0, 0]; g.add(m); } return g; }
};
function drawZones(S) {
  const live = new Set();
  for (const z of S.zones) {
    const key = z.kind + z.t + ':' + z.x + ':' + z.p; live.add(key); let e = zones.get(key);
    if (!e) {
      const h = Math.max(0, set.C.floorAt(z.x, z.y)); let m;
      if (z.kind === 'ice' || z.kind === 'glue') m = puddle(z.kind, z.x, z.y, set.C, zoneSize(z.kind));
      else if (TOYS[z.kind]) { m = TOYS[z.kind](z); m.position.copy(V(z.x, z.y, h)); }
      else { const B = new Batch(); if (z.kind === 'jelly') B.add(cyl(0.62, 0.62, 0.05, 24), '#ffffff', 0, 0.025, 0).add(cyl(0.34, 0.52, 0.55, 20), '#ff5a8a', 0, 0.33, 0).add(ball(0.34, 18, 8), '#ff86a8', 0, 0.6, 0, { s: [1, 0.35, 1] }); else for (let i = 0; i < 6; i++) B.add(ring(0.16 + i * 0.13, 0.045, 6, 20), i % 2 ? '#ffffff' : '#c9d6f2', Math.sin(i * 1.4) * 0.07, 0.12 + i * 0.3, Math.cos(i * 1.4) * 0.07, { rx: 1.5708 + 0.12 * Math.sin(i * 2) }); m = B.mesh(); m.position.copy(V(z.x, z.y, h)); }
      scene.add(m); e = { m, born: time, n: 0, hit: -9 }; zones.set(key, e);
    }
    const grow = Math.min(1, (time - e.born) * 4), k = grow * (1.6 - 0.6 * grow); if (z.n !== e.n) { e.n = z.n; e.hit = time; }
    if (z.kind === 'whirl') { const left = (z.t + 276 - S.t) / HZ, f = Math.max(0.01, Math.min(1, left * 3)); e.m.rotation.y = time * 13; e.m.scale.set(k * f, k * f, k * f); }
    else if (z.kind === 'jelly') { const w = Math.exp(-(time - e.hit) * 4) * Math.sin((time - e.hit) * 26) * 0.3 + Math.sin(time * 5) * 0.03; e.m.scale.set(k * (1 + w), k * (1 - w), k * (1 + w)); }
    else if (z.kind === 'fan') { e.m.children[1].rotation.z = time * 26; e.m.scale.setScalar(k); if (Math.random() < 0.35 && bits.list.length < 260) { const u = Math.random() * 1.6 - 0.8, w = Math.random(); bits.list.push({ x: z.x - z.dy * u, y: z.y + z.dx * u, h: e.m.position.y + 0.2 + w * 0.6, vx: z.dx * 5, vy: z.dy * 5, vh: 0, a: 0, s: 0.05, c: '#ffffff', life: 0.5, t: 0.5, g: 0 }); } }
    else if (z.kind === 'fog') { e.m.scale.setScalar(k); e.m.children.forEach((q, i) => { q.position.x = q.home[0] + Math.sin(time * 0.5 + i * 2) * 0.16; q.position.z = q.home[1] + Math.cos(time * 0.4 + i) * 0.14; }); }
    else if (z.kind === 'shroom') { e.m.scale.set(k * (1 + Math.sin(time * 5) * 0.05), k * (1 - Math.sin(time * 5) * 0.06), k * (1 + Math.sin(time * 5) * 0.05)); }
    else e.m.scale.set(k, z.kind === 'banana' ? k : 1, k);
  }
  for (const [k, e] of zones) if (!live.has(k)) { scene.remove(e.m); e.m.traverse(o => o.geometry?.dispose()); zones.delete(k); }
}
// The characters are drawn larger than the balls they are in the physics, so their faces can be read on a phone.
const BIG = 1.28;
function drawMan(m, b, i, dt, S) {
  const fin = b.m === SUNK && m.fin && time < m.fin.end ? m.fin : null, show = b.m !== WAIT && b.m !== OUT && !(b.m === SPLASH) && !(b.m === SUNK && S.t - b.at > 50 && !(fin && time > fin.from)) && !waits(m, b, i, S); badge(m, b, i, S, show);
  // A ball that flies over the kerb drops out of sight in a puff when it reaches the ground beside the lane.
  const under = b.m === MOVE && b.air && set.C.floorAt(b.x, b.y) < -99 && (m.gone || b.h < (set.dry(b.x, b.y) ?? -1e9)); if (under && !m.gone) burst('dust', b.x, b.y, b.h, 10); m.gone = under;
  m.g.visible = show && !under; m.foot.visible = false; if (!show || under) { m.last = null; return; }
  v1.copy(V(b.x, b.y, b.h + R + (set.C.lifts.length && b.m !== RAIL && !b.air ? leafAt(set.C, b.x, b.y, S.t) : 0)));
  if (b.m === RAIL) { const f = set.frames[b.rail], rl = set.C.rails[b.rail]; if (f) { let k = 1; while (k < rl.at.length - 1 && rl.at[k] < b.s) k++; v1.copy(V(b.x, b.y, b.h)).addScaledVector(v2.copy(f[k - 1]).lerp(f[k], (b.s - rl.at[k - 1]) / (rl.at[k] - rl.at[k - 1])).normalize(), R); } }
  if (b.m === SUNK && !(fin && time > fin.from)) v1.y -= Math.min(0.55, (S.t - b.at) * 0.012);
  // A late message can move a ball that is already drawn. Slide it across instead of jumping.
  if (m.last) { v2.subVectors(m.last, v1); const jump = v2.length(), speed = b.m === RAIL ? Math.abs(b.v) : Math.hypot(b.vx, b.vy); if (jump > speed * dt * 2 + 0.14 && jump < 2.5 && b.m !== SUNK) m.off.add(v2); else { v2.negate(); v2.y = 0; const L = v2.length(); if (L > 1e-5 && b.m !== SUNK) { q1.setFromAxisAngle(O.position.set(v2.z / L, 0, -v2.x / L), L / R); m.body.quaternion.premultiply(q1); } } }
  (m.last ||= new T.Vector3()).copy(v1); m.off.multiplyScalar(Math.exp(-11 * dt)); m.g.position.copy(v1).add(m.off);
  const moving = b.m === MOVE && Math.hypot(b.vx, b.vy) > 1.2 || b.m === RAIL, on = time < m.until;
  if (moving && m.trail && (m.puff += dt * Math.min(40, 9 + 4 * Math.hypot(b.vx, b.vy))) >= 1) trail(m, b);
  if (!moving) { q1.setFromEuler(upright(-0.68, -(views[eyes[i]] || views[0]).yaw)); m.body.quaternion.slerp(q1, 1 - Math.exp(-9 * dt)); }
  m.pop += ((moving ? 0.25 : 1) - m.pop) * (1 - Math.exp(-10 * dt)); m.ears.scale.setScalar(Math.max(0.01, m.pop));
  const mood = on ? m.mood : time % 3.7 + i * 0.6 < 0.13 + i * 0.6 && !moving ? 'blink' : b.diz ? 'dizzy' : b.hvy ? 'angry' : b.mag ? 'love' : moving && b.air ? 'shock' : 'calm';
  if (m.mess && time > m.clean) m.mess = ''; const f = face(m.ch, m.mess && !on ? (SPLAT_MOOD[m.mess] || 'shock') : mood, m.mess); if (m.look.material.map !== f) m.look.material.map = f;
  // Emotes: swell up and hop about.
  let s = BIG, hop = b.spr ? Math.abs(Math.sin(time * 6)) * 0.16 : 0, wob = b.diz ? Math.sin(time * 3) * 0.24 : 0;
  if (on) { const t = time - m.start, inn = Math.min(1, t * 6), out = Math.min(1, (m.until - time) * 6); s = BIG + 1.1 * inn * out; hop = Math.abs(Math.sin(t * (m.mood === 'sleepy' ? 2 : 8))) * (m.mood === 'cheer' || m.mood === 'laugh' ? 0.4 : m.mood === 'sleepy' ? 0.05 : 0.14) * out; wob = Math.sin(t * (m.mood === 'angry' ? 40 : 11)) * (m.mood === 'angry' ? 0.07 : 0.16) * out; }
  if (b.hvy) s *= 1.18;
  let spin = 0; if (m.dance) { const k = time * 7 + i; hop += Math.abs(Math.sin(k)) * 0.2 * m.dance; wob += Math.sin(k) * 0.16; s *= m.dance === 2 ? 1.5 : 1.15; spin = m.dance === 2 ? Math.max(0, Math.sin(time * 1.6)) * 6.283 : 0; }
  m.squash *= Math.exp(-9 * dt); m.g.scale.set(s * (1 + m.squash * 0.6), s * (1 - m.squash), s * (1 + m.squash * 0.6)); m.g.position.y += (s - 1) * R + hop; m.g.rotation.set(0, spin, wob);
  const t = time - m.in; if (b.m === REST && t < 0.8) { m.g.position.y += t < 0.38 ? 6.5 * (1 - (Math.max(0, t) / 0.38) ** 2) : 0.5 * Math.abs(Math.sin((t - 0.38) / 0.42 * 6.283)) * (0.8 - t) / 0.42; if (t >= 0.38 && !m.down) { m.down = true; m.squash = 0.4; burst('dust', b.x, b.y, b.h, 16, m.hue); on.drop?.(i); } }
  if (fin && time > fin.from) { perform(m, fin, i); return; }
  const at = m.g.position, fx = at.x, fy = -at.z, h = set.C.floorAt(fx, fy); if (b.m === SUNK || h < -99) return;
  const gx = (set.C.floorAt(fx + 0.12, fy) - h) / 0.12, gy = (set.C.floorAt(fx, fy + 0.12) - h) / 0.12, up = Math.max(0, at.y - h - R * s), steep = Math.abs(gx) + Math.abs(gy) > 2; m.foot.visible = up < 4; m.foot.position.set(fx, h + 0.02, at.z);
  q1.setFromUnitVectors(v2.set(0, 1, 0), v1.set(steep ? 0 : -gx, 1, steep ? 0 : gy).normalize()); m.foot.quaternion.copy(q1); m.foot.scale.setScalar(s * (0.52 + up * 0.18)); m.foot.material.opacity = 0.9 / (1 + up * 1.8);
}
// Whether a ball is still up in the sky. It drops onto the tee when its player's first turn is on the screen.
let kept = false; export const keep = v => { kept = v; }, on = {};       // on.drop: runs when a ball lands on the tee
function waits(m, b, i, S) {
  if (m.in) return false; if (b.m !== REST || b.n) { m.in = b.m === WAIT ? 0 : -9; return false; } if (S.t < 1 || kept) return true;
  m.in = time + (S.opts.mode === 'turns' ? 0 : i * 0.14); m.down = false; return false;
}
const dot = (x, y, h, c, more) => { if (bits.list.length < 310) bits.list.push({ x, y, h, vx: 0, vy: 0, vh: 0, a: Math.random() * 6, s: 0.1, c, life: 0.6, t: more?.life || 0.6, g: 0, ...more }); };
const FIRE = ['#ff5c2e', '#ffb52e', '#ffe27a'], any = L => L[Math.floor(Math.random() * L.length)], off = r => (Math.random() - 0.5) * r;
// What hangs about a ball after a prank for everybody: flames, or a bomb over whoever would set it off next.
function badge(m, b, i, S, show) {
  if (b.tur && show && Math.random() < 0.5) dot(b.x + off(0.4), b.y + off(0.4), b.h + 0.1, any(FIRE), { vh: 1.8, s: 0.12, life: 0.4 });
  const own = S.boom - 1, due = b.fuse || S.boom && i !== own && !(S.opts.teams && (i - own) % 2 === 0) && (S.opts.mode !== 'turns' || i === S.turn && S.phase === 'aim'); if (m.bomb) m.bomb.visible = !!due && show; if (!due || !show) return;
  if (!m.bomb) { m.bomb = new Batch().add(ball(0.22, 16, 12), '#3b4468').add(ball(0.07, 8, 6), '#aab4da', -0.1, 0.1, -0.15).add(cyl(0.08, 0.09, 0.09, 12), '#8d95b5', 0, 0.23, 0).add(cyl(0.02, 0.02, 0.16, 6), '#f2c08a', 0.02, 0.33, 0, { rz: -0.3 }).mesh(); scene.add(m.bomb); }
  const left = b.fuse ? Math.max(0, (b.fuse - S.t) / HZ) : 9, k = b.fuse ? 1.1 + 0.25 * Math.sin(time * (14 + 22 * (1.2 - left))) + (1.2 - left) * 0.5 : 1 + 0.06 * Math.sin(time * 5), h = b.h + 1.15 + 0.06 * Math.sin(time * 3); m.bomb.position.copy(V(b.x, b.y, h)); m.bomb.rotation.set(0, 0, Math.sin(time * 4) * 0.2); m.bomb.scale.setScalar(k); if (Math.random() < (b.fuse ? 0.9 : 0.25)) dot(b.x + 0.06, b.y, h + 0.42 * k, any(FIRE), { vx: off(2), vy: off(2), vh: 1.2, g: 5, s: 0.07, life: 0.35 });
}

// ---- how each character celebrates in the cup, longer and larger after a hole in one. t: seconds, u: the same from 0 to 1,
// L: how long, n: goes up by one each frame. Gives sideways steps, height, a tumble, a spin, a lean and a size.
const wave = v => Math.abs(Math.sin(v * Math.PI)), FINISH = {
  mochi: t => { const k = t * 1.9; return { side: (Math.floor(k) % 2 ? -1 : 1) * (k % 1 - 0.5) * 1.5, h: wave(k) * 1.5, tumble: (k % 1) * 6.283 }; },                          // somersaults from side to side
  fig: (t, u) => { const a = t * 11, w = u < 0.68 ? 1 : 0; return w ? { side: Math.cos(a) * 0.8, deep: Math.sin(a) * 0.8, spin: -a, h: 0.12 * wave(t * 6), lean: 0.3 } : { h: 0.1, size: 1.35 + 0.08 * Math.sin(t * 18) }; },      // chases its own tail
  biscuit: (t, u, m, at) => { const k = t / 0.62, j = Math.floor(k); if (j !== m.beat && j > 0) { m.beat = j; m.squash = 0.45; shake = Math.max(shake, 0.12); burst('dust', at.x, at.y, at.h, 16); } return { h: wave(k) * (j ? 0.7 : 1.9), size: 1.15 + 0.1 * j, lean: j % 2 ? 0.2 : -0.2 }; },           // a belly flop, then stamping
  lily: (t, u, m, at) => { const k = Math.min(1, t / 1.25); if (k === 1 && m.beat !== 1) { m.beat = 1; m.squash = 0.45; burst('splash', at.x, at.y, at.h, 24, '#8dff6a'); } return { h: 3.1 * wave(k), side: Math.sin(k * 6.283) * 0.9, tumble: k < 1 ? k * 12.566 : 0 }; },                     // one enormous leap
  puddle: (t, u, m, at) => { const h = 1.5 * Math.min(1, t * 3) + 0.15 * Math.sin(t * 9); for (let i = 0; i < 3; i++) dot(at.x + off(0.3), at.y + off(0.3), at.h, i ? '#8fdcff' : '#ffffff', { vx: off(1.6), vy: off(1.6), vh: 5.2, g: 9, s: 0.15, life: 0.8 }); return { h, spin: t * 5, lean: Math.sin(t * 7) * 0.2 }; },               // rides a fountain
  ziggy: (t, u, m, at) => { const j = Math.floor(t / 0.2), side = [0, 0.9, -0.8, 0.6, -0.9, 0.8, -0.5][j % 7], h = 0.3 + (j * 0.61 % 1) * 1.6; if (j !== m.beat) { m.beat = j; const [x, y] = at.move(side, 0); burst('dust', x, y, at.h + h, 9, j % 2 ? '#ffe27a' : '#8ff0ff'); } return { side, h, lean: j % 2 ? 0.4 : -0.4, size: 1.1 }; },      // here, there and everywhere
  ember: (t, u, m, at) => { for (let i = 0; i < 3; i++) { const a = t * 13 + i * 2.09, w = 0.75 + 0.2 * Math.sin(t * 5); dot(at.x + Math.cos(a) * w, at.y + Math.sin(a) * w, at.h + 0.1, FIRE[i], { vx: -Math.sin(a) * 2, vy: Math.cos(a) * 2, vh: 2.6, s: 0.15, life: 0.6 }); } return { h: 0.55 * Math.min(1, t * 3) + 0.1 * Math.sin(t * 12), spin: t * 16 }; },                 // spins inside a ring of fire
  nimbus: (t, u, m, at) => { const h = 1.9 * Math.min(1, t * 1.2), side = Math.sin(t * 3) * 0.6, [x, y] = at.move(side, 0); for (let i = 0; i < 2; i++) dot(x + off(1), y + off(0.7), at.h + h - 0.1, any(PARTY), { vh: -1.5, g: 5, s: 0.09, life: 0.7 }); return { h, side, size: 1.4 + 0.06 * Math.sin(t * 8), lean: Math.sin(t * 3) * 0.15 }; }                    // floats up and rains colours
};
export function finish(p, big) { const m = men[p]; if (!m) return; const from = time + 0.4; m.beat = 0; m.fin = { from, end: from + (big ? 2.7 : 1.8), big, next: from + 0.3 }; }
function perform(m, f, i) {
  const t = time - f.from, L = f.end - f.from, a = (views[eyes[i]] || views[0]).yaw, [cx, cy] = set.C.cup, move = (side, deep) => [cx + Math.cos(a) * side + Math.sin(a) * deep, cy - Math.sin(a) * side + Math.cos(a) * deep], at = { x: cx, y: cy, h: set.cupH, move };
  const q = FINISH[m.ch.id](t, t / L, m, at), out = Math.min(1, t * 7, (L - t) * 6), s = BIG * (q.size || 1) * (f.big ? 1.55 : 1.15) * Math.max(0.01, out), [x, y] = move(q.side || 0, q.deep || 0);
  m.g.position.copy(V(x, y, set.cupH + s * R + Math.min(3.3, (q.h || 0) * (f.big ? 1.25 : 1)))); m.g.scale.set(s * (1 + m.squash * 0.6), s * (1 - m.squash), s * (1 + m.squash * 0.6)); m.g.rotation.set(q.tumble || 0, q.spin || 0, q.lean || 0); m.ears.scale.setScalar(1); const face1 = face(m.ch, 'cheer'); if (m.look.material.map !== face1) m.look.material.map = face1;
  if (f.big && time > f.next) { f.next = time + 0.42; const [bx, by] = move(off(6), off(3) + 1.5); burst('confetti', bx, by, set.cupH + 1.6 + Math.random() * 1.4, 26); }
}
const upright = (x, y) => { O.rotation.order = 'YXZ'; O.rotation.set(x, y, 0); return O.rotation; };

// marks: whose ball gets a ring, one for each view (-1 for nobody)
export function draw(S, dt, marks = []) {
  time += dt; frame++; AIR.airTime.value = time; if (due) refit();
  set.tick(S.t, time); set.crowd.tick(time, S.balls, dt); const eye = set.light && eyeAt(set.light.eye, S.t); set.giant?.tick(time, S.balls, dt, eye && { x: eye[0], y: eye[1] }); set.light?.tick(S.t, time); set.crack?.tick(S, dt); drawZones(S);
  men.forEach((m, i) => S.balls[i] && drawMan(m, S.balls[i], i, dt, S));
  set.cork.visible = S.t < S.cork; if (set.gold) set.gold.visible = !S.duck; set.boxes.forEach((m, i) => { m.visible = !!S.opts.pranks && !(S.taken & (1 << i)); });
  for (const m of set.bumpers) { const t = time - (m.hit ?? -9), k = t < 0.5 ? Math.exp(-t * 7) * Math.cos(t * 34) * 0.32 : 0; m.scale.set(1 + k, 1 - k, 1 + k); }
  fly(dt);
  const party = men.some(m => m.fin && time > m.fin.from && time < m.fin.end), near = S.balls.some(b => (b.m === MOVE || b.m === REST) && Math.hypot(b.x - set.C.cup[0], b.y - set.C.cup[1]) < 1.5); set.flag.position.y += ((party ? 4 : near ? 1.1 : 0) + set.cupH - set.flag.position.y) * (1 - Math.exp(-7 * dt));
  
  if (set.C.course === 3 && bits.list.length < 90 && Math.random() < 0.25) { const o = views[Math.floor(Math.random() * views.length)].spot; bits.list.push({ x: o.x + (Math.random() - 0.5) * 18, y: -o.z + (Math.random() - 0.5) * 20, h: o.y - 0.4, vx: Math.random() - 0.5, vy: Math.random() - 0.5, vh: 0.45, a: 0, s: 0.06, c: '#c8ff9a', life: 4, t: 4, g: 0 }); }
  if (set.C.course === 2 && bits.list.length < 150 && Math.random() < 0.6) { const o = views[Math.floor(Math.random() * views.length)].spot; bits.list.push({ x: o.x + (Math.random() - 0.5) * 20, y: -o.z + (Math.random() - 0.5) * 22, h: o.y + 5, vx: 0.4, vy: 0, vh: -1.7, a: 0, s: 0.07, c: '#ffffff', life: 5, t: 5, g: 0 }); }
  if (set.C.course === 7 && set.C.dark && bits.list.length < 150) for (let i = 0; i < 2; i++) { const o = views[Math.floor(Math.random() * views.length)].spot; bits.list.push({ x: o.x + (Math.random() - 0.5) * 17, y: -o.z + (Math.random() - 0.5) * 20, h: o.y + 6, vx: 0.7, vy: 0, vh: -7.5, a: 0, s: 0.035, c: '#b8d4ff', life: 1, t: 1, g: 0 }); }          // drizzle
  bits.list = bits.list.filter(b => (b.t -= dt) > 0 && b.h > set.root); let n = 0, f = 0;
  for (const b of bits.list) { b.vh -= b.g * dt; if (b.drag) { const k = Math.exp(-b.drag * dt); b.vx *= k; b.vy *= k; b.vh = Math.max(-1.6, b.vh); } b.x += b.vx * dt; b.y += b.vy * dt; b.h += b.vh * dt; O.position.copy(V(b.x, b.y, b.h)); O.rotation.order = 'XYZ'; O.rotation.set(b.a + b.t * (b.flat ? 9 : 2), b.a, b.t * 5); const k = b.s * Math.min(1, b.t * 5); O.scale.set(k, b.flat ? k * 0.15 : k, k); O.updateMatrix(); if (b.flat) { flakes.setMatrixAt(f, O.matrix); flakes.setColorAt(f++, tint.set(b.c)); } else { bits.setMatrixAt(n, O.matrix); bits.setColorAt(n++, tint.set(b.c)); } }
  bits.count = n; flakes.count = f; for (const m of [bits, flakes]) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;

  hurry = Math.max(0, hurry - dt); const k = 1 - Math.exp((hurry ? -7.5 : -3.6) * dt), kt = 1 - Math.exp((hurry ? -5 : -2.6) * dt), jx = Math.sin(time * 71) * shake, jy = Math.cos(time * 83) * shake; shake *= Math.exp(-8 * dt);
  // One sun shadow covers every view. It moves in whole steps so edges don't shimmer.
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, far = 0;
  for (const v of views) {
    v.spot.lerp(v.want, k); v.dist += (v.wantDist * v.zoom - v.dist) * k; v.yaw += turnTo(v.yaw, v.wantYaw) * kt; v.tilt += (v.wantTilt - v.tilt) * k;
    x0 = Math.min(x0, v.spot.x); x1 = Math.max(x1, v.spot.x); z0 = Math.min(z0, v.spot.z); z1 = Math.max(z1, v.spot.z); far = Math.max(far, Math.min(26, v.dist * 0.62 + 2));
  }
  const rad = Math.ceil((Math.max(x1 - x0, z1 - z0) / 2 + far) / 4) * 4, sx = Math.round((x0 + x1) / 4) * 2, sz = Math.round((z0 + z1) / 4) * 2, s = sun.shadow.camera;
  sun.target.position.set(sx, 0, sz); sun.position.set(sx + mood.sun[0] * 1.3, mood.sun[1] * 1.3, sz + mood.sun[2] * 1.3); if (s.right !== rad) { s.left = s.bottom = -rad; s.right = s.top = rad; s.near = 1; s.far = 90; s.updateProjectionMatrix(); }
  if (frame % DETAIL[level].every === 0) gl.shadowMap.needsUpdate = true;
  views.forEach((v, i) => {
    const { cam, spot, dist, yaw, tilt, r } = v, c = Math.cos(tilt) * dist, hb = S.balls[marks[i]];
    halo.visible = !!hb && hb.m === REST; if (halo.visible) { halo.position.copy(V(hb.x, hb.y, hb.h + 0.03)); halo.scale.setScalar(1.2 + Math.sin(time * 5) * 0.09); halo.scale.z = 1; }
    cam.position.set(spot.x - Math.sin(yaw) * c + jx, spot.y + Math.sin(tilt) * dist + jy, spot.z + Math.cos(yaw) * c); cam.lookAt(spot.x + jx, spot.y + jy, spot.z); cam.updateMatrixWorld();
    scene.fog.near = dist * 1.3 + 12; scene.fog.far = dist * 1.6 + 48; set.mid.set(spot.x, spot.z, dist * 0.7 + 8);
    set.flag.rotation.y = -yaw; if (lamp.visible) lamp.position.set(spot.x, spot.y + 2.6, spot.z);
    backdrop(v, set.back, dist); gl.setScissorTest(views.length > 1);
    if (views.length > 1) { gl.setViewport(r[0], H - r[1] - r[3], r[2], r[3]); gl.setScissor(r[0], H - r[1] - r[3], r[2], r[3]); } else gl.setViewport(0, 0, W, H);
    gl.render(scene, cam);
  });
}
export const info = () => ({ calls: gl.info.render.calls, tris: gl.info.render.triangles, px: gl.domElement.width + 'x' + gl.domElement.height, level });
export { THEMES };
