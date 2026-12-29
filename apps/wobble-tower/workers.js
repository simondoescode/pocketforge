// The removal workers: one floppy vinyl body for everybody, dressed differently. Poses are worked out, not recorded: each
// one says where the joints want to be, and the body swings after them, so any new costume or move works for everyone.
import { BackSide, BoxGeometry, CanvasTexture, CapsuleGeometry, Color, ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, SRGBColorSpace, SphereGeometry, Sprite, SpriteMaterial, TorusGeometry, mergeGeometries } from './vendor/three.js';
import { paint } from './furniture.js';
import { shoeModel } from './fx.js';
import { face } from './faces.js';
import { PLAYER } from './look.js';
import { lay, rim, texture } from './paint.js';

export const HATS = ['No hat', 'Hard hat', 'Traffic cone', 'Lampshade', 'Plunger', 'Party hat'], OUTFITS = ['Nothing', 'Tool belt', 'Tutu', 'Dungarees'], EXTRAS = ['Nothing', 'Bow tie', 'Glasses', 'Moustache'], TALL = ['Short', 'Middling', 'Tall'], ROUND = ['Skinny', 'Middling', 'Round'];
export const MOVES = [['dance', 'Victory dance'], ['faint', 'Dramatic faint'], ['clap', 'Slow clap'], ['wiggle', 'Bottom wiggle']];
export const fresh = c => ({ c, tall: [1, 0, 2, 1][c], round: [1, 2, 0, 1][c], hat: [1, 2, 3, 4][c], outfit: [1, 2, 3, 0][c], extra: [0, 1, 2, 3][c] });

const ball = (r, x, y, z, c, sx = 1, sy = 1, sz = 1) => paint(new SphereGeometry(r, 18, 13).scale(sx, sy, sz).translate(x, y, z), c), box = (w, h, d, x, y, z, c, rz = 0) => paint(new BoxGeometry(w, h, d).rotateZ(rz).translate(x, y, z), c);
const tube = (a, b, h, x, y, z, c, n = 20) => paint(new CylinderGeometry(a, b, h, n).translate(x, y, z), c), ring = (r, t, y, c, rx = Math.PI / 2) => paint(new TorusGeometry(r, t, 8, 24).rotateX(rx).translate(0, y, 0), c);
const kept = new Map(), once = (k, make) => { if (!kept.has(k)) kept.set(k, make()); return kept.get(k); };
const W = '#ffffff';
const G = {
  body: () => ball(0.3, 0, 0.56, 0, W, 1, 1.12, 0.9), head: () => ball(0.34, 0, 0, 0, W, 1.05, 0.94, 0.95), hand: () => ball(0.1, 0, 0, 0, W),
  arm: () => mergeGeometries([paint(new CapsuleGeometry(0.072, 0.2, 5, 12).translate(0, -0.14, 0), W), ball(0.108, 0, -0.33, 0, W, 1, 1.08, 0.85), ball(0.045, 0.075, -0.28, 0.05, W)]),
  leg: () => mergeGeometries([paint(new CapsuleGeometry(0.092, 0.12, 5, 12).translate(0, -0.1, 0), W), ball(0.115, 0, -0.235, 0.05, W, 1, 0.62, 1.35)]),
  // An open patch of the head, for the face to sit on.
  face: () => new SphereGeometry(0.352, 20, 14, Math.PI / 2 - 0.82, 1.64, Math.PI / 2 - 0.72, 1.44).scale(1.05, 0.94, 0.95),
  hat1: () => mergeGeometries([paint(new SphereGeometry(0.33, 20, 10, 0, 6.3, 0, 1.57).scale(1.06, 0.9, 1.02).translate(0, 0.12, 0), '#ffc531'), tube(0.4, 0.4, 0.035, 0, 0.13, 0.05, '#ffc531', 24), box(0.07, 0.06, 0.62, 0, 0.4, 0, '#fff1b8')]),
  hat2: () => mergeGeometries([box(0.56, 0.05, 0.56, 0, 0.24, 0, '#ff7a2f'), tube(0.14, 0.22, 0.22, 0, 0.37, 0, '#ff7a2f'), tube(0.1, 0.14, 0.12, 0, 0.54, 0, '#ffffff'), tube(0.035, 0.1, 0.18, 0, 0.69, 0, '#ff7a2f')]),
  hat3: () => mergeGeometries([paint(new CylinderGeometry(0.2, 0.44, 0.4, 24, 1, true).translate(0, 0.36, 0), '#ffe3a1'), paint(new CylinderGeometry(0.195, 0.43, 0.4, 24, 1, true).scale(-1, 1, 1).translate(0, 0.36, 0), '#e8b95f'), ring(0.44, 0.022, 0.16, '#f0463c'), ring(0.2, 0.018, 0.56, '#f0463c'), tube(0.2, 0.2, 0.01, 0, 0.55, 0, '#fff3d0')]),
  hat4: () => mergeGeometries([paint(new SphereGeometry(0.2, 18, 9, 0, 6.3, 0, 1.57).translate(0, 0.27, 0), '#e2453b'), ring(0.2, 0.03, 0.28, '#e2453b'), tube(0.028, 0.028, 0.5, 0, 0.7, 0, '#d49a52', 10)]),
  hat5: () => mergeGeometries([paint(new ConeGeometry(0.2, 0.46, 20).translate(0, 0.5, 0), '#8f6be8'), ball(0.065, 0, 0.74, 0, '#ffc531'), ring(0.165, 0.022, 0.38, '#ffc531')]),
  outfit1: () => mergeGeometries([ring(0.292, 0.04, 0.42, '#8a5230').scale(1, 1, 0.92), box(0.13, 0.16, 0.08, 0.2, 0.36, 0.22, '#a5673d'), box(0.13, 0.14, 0.08, -0.2, 0.37, 0.22, '#a5673d'), box(0.035, 0.2, 0.035, 0.2, 0.47, 0.23, '#c9d1de'), box(0.11, 0.05, 0.045, 0.2, 0.58, 0.23, '#5b6478'), box(0.09, 0.08, 0.03, 0, 0.42, 0.285, '#ffc531')]),
  outfit2: () => mergeGeometries([0, 1, 2].map(i => { const g = new CylinderGeometry(0.2, 0.46 - i * 0.045, 0.05, 40, 1).translate(0, 0, 0), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const a = Math.atan2(p.getZ(k), p.getX(k)); if (Math.hypot(p.getX(k), p.getZ(k)) > 0.3) p.setY(k, p.getY(k) + Math.sin(a * 11 + i) * 0.03); } g.computeVertexNormals(); return paint(g.translate(0, 0.42 + i * 0.045, 0), ['#ff9ac6', '#ffb7d6', '#ffd3e6'][i]); })),
  outfit3: () => mergeGeometries([paint(new SphereGeometry(0.312, 20, 10, 0, 6.3, 1.45, 1.7).scale(1, 1.12, 0.91).translate(0, 0.56, 0), '#4a6fc9'), box(0.27, 0.2, 0.03, 0, 0.62, 0.262, '#4a6fc9'), box(0.05, 0.26, 0.03, -0.11, 0.75, 0.2, '#4a6fc9').rotateX(0), box(0.05, 0.26, 0.03, 0.11, 0.75, 0.2, '#4a6fc9'), ball(0.026, -0.11, 0.69, 0.28, '#ffc531'), ball(0.026, 0.11, 0.69, 0.28, '#ffc531')]),
  extra1: () => mergeGeometries([paint(new ConeGeometry(0.085, 0.15, 12).rotateZ(-1.57).translate(-0.075, -0.31, 0.25), '#8f6be8'), paint(new ConeGeometry(0.085, 0.15, 12).rotateZ(1.57).translate(0.075, -0.31, 0.25), '#8f6be8'), ball(0.036, 0, -0.31, 0.27, '#5b3bb0')]),
  extra2: () => mergeGeometries([-1, 1].map(s => paint(new TorusGeometry(0.1, 0.02, 8, 22).translate(s * 0.125, 0.045, 0.335), '#35204d')).concat(box(0.07, 0.022, 0.02, 0, 0.05, 0.345, '#35204d'))),
  extra3: () => mergeGeometries([-1, 1].map(s => ball(0.075, s * 0.075, -0.045, 0.325, '#5a3520', 1.35, 0.6, 0.5)).concat([-1, 1].map(s => ball(0.035, s * 0.18, -0.025, 0.3, '#5a3520', 1.3, 0.8, 0.8)))),
  // what they hold while getting ready
  pigeon: () => mergeGeometries([box(0.5, 0.3, 0.36, 0, 0, 0, '#c98a4b'), box(0.52, 0.05, 0.38, 0, 0.05, 0, '#a86d36'), box(0.52, 0.05, 0.38, 0, -0.09, 0, '#a86d36'), ball(0.1, 0, 0.21, 0, '#5d6a92'), paint(new ConeGeometry(0.03, 0.08, 8).rotateX(1.57).translate(0, 0.2, 0.12), '#ffb03a')]),
  gust: () => mergeGeometries([box(0.5, 0.05, 0.36, 0, 0.13, 0, '#c4502f', 0.24), box(0.5, 0.05, 0.36, 0, -0.13, 0, '#c4502f', -0.24), box(0.4, 0.22, 0.28, 0.03, 0, 0, '#6b3a2a'), paint(new ConeGeometry(0.06, 0.28, 12).rotateZ(1.57).translate(-0.36, 0, 0), '#ffc531')]),
  smoke: () => mergeGeometries([ball(0.17, 0, 0, 0, '#35204d'), tube(0.05, 0.05, 0.08, 0, 0.18, 0, '#6b5a80', 12), tube(0.012, 0.012, 0.12, 0, 0.27, 0, '#fff', 6), ball(0.045, 0, 0.35, 0, '#ffc531')]),
  grease: () => mergeGeometries([tube(0.12, 0.13, 0.32, 0, 0, 0, '#7ccf3f', 18), tube(0.133, 0.133, 0.13, 0, 0, 0, '#ffffff', 18), paint(new ConeGeometry(0.07, 0.16, 12).translate(0, 0.24, 0), '#ffc531')]),
  swap: () => mergeGeometries([tube(0.018, 0.03, 1.5, 0, 0.5, 0, '#c98a4b', 8), tube(0.06, 0.06, 0.05, 0.05, -0.05, 0, '#c9d1de', 12), paint(new TorusGeometry(0.06, 0.016, 6, 12, 4.2).translate(0, 1.18, 0), '#c9d1de')]),
  shoe: () => shoeModel(),
  chair: () => mergeGeometries([box(0.5, 0.06, 0.42, 0, 0.2, -0.02, '#ffc531'), box(0.5, 0.42, 0.05, 0, 0.42, -0.24, '#ffc531'), ...[-1, 1].flatMap(s => [box(0.05, 0.2, 0.05, s * 0.2, 0.1, 0.14, '#d29410'), box(0.05, 0.2, 0.05, s * 0.2, 0.1, -0.2, '#d29410')])]),
  // what they stand on as the tower grows
  ladder: () => mergeGeometries([-1, 1].map(s => box(0.06, 16, 0.07, s * 0.25, -8, 0, '#ff9b4a')).concat(Array.from({ length: 45 }, (_, i) => box(0.5, 0.05, 0.05, 0, -0.05 - i * 0.35, 0, '#ffd0a0')))),
  roof: () => mergeGeometries([box(1.5, 0.12, 1, 0, -0.06, 0, '#b5533c'), box(1.3, 14, 0.9, 0, -7.1, 0, '#f0c9a4'), ...[-1, 0, 1].flatMap(i => [box(0.3, 0.5, 0.05, i * 0.42, -0.75, 0.45, '#6f8fb8'), box(0.3, 0.5, 0.05, i * 0.42, -2.1, 0.45, '#6f8fb8')])]),
  balloon: () => mergeGeometries([box(0.86, 0.42, 0.66, 0, 0.16, 0, '#b9793c'), box(0.92, 0.08, 0.72, 0, 0.38, 0, '#8a5230'), ...[-1, 1].flatMap(s => [box(0.03, 1.5, 0.03, s * 0.4, 1.1, 0.25, '#6b5a80', s * -0.12), box(0.03, 1.5, 0.03, s * 0.4, 1.1, -0.25, '#6b5a80', s * -0.12)])]),
  envelope: () => mergeGeometries([ball(0.95, 0, 2.6, 0, '#ffffff', 1, 1.08, 1), ring(0.955, 0.08, 2.6, '#ffe9a8'), tube(0.45, 0.3, 0.35, 0, 1.7, 0, '#ffe9a8')]),
  rocket: () => mergeGeometries([paint(new CapsuleGeometry(0.34, 1.5, 8, 20).rotateZ(1.57).translate(0, -0.3, 0), '#f4f1fa'), ball(0.35, 0.8, -0.3, 0, '#f0463c', 1.5, 1, 1), box(0.5, 0.9, 0.08, -0.85, -0.3, 0, '#f0463c', 0.5), box(0.5, 0.08, 0.9, -0.85, -0.3, 0, '#f0463c'), ball(0.14, 0.2, -0.2, 0.28, '#8fd0f2')])
};
for (const k of ['armA', 'armB', 'legA', 'legB']) G[k] = () => lay(G[k.slice(0, 3)](), k);
for (const k of ['head', 'body']) { const make = G[k]; G[k] = () => lay(make(), k); }
export const geo = k => once(k, G[k]);
const skin = new MeshLambertMaterial({ vertexColors: true }), faces = new Map();
export const faceMat = mood => { if (!faces.has(mood)) { const t = new CanvasTexture(face(mood)); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; faces.set(mood, new MeshLambertMaterial({ map: t, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })); } return faces.get(mood); };
function tag(name, look) {
  const v = document.createElement('canvas'), c = v.getContext('2d'); v.height = 72; c.font = '400 44px Bagel, sans-serif'; const w = Math.ceil(c.measureText(name).width) + 48; v.width = w; const p = PLAYER[look.c]; c.font = '400 44px Bagel, sans-serif'; c.fillStyle = p.c; c.beginPath(); c.roundRect(0, 0, w, 72, 30); c.fill(); c.fillStyle = p.t; c.textBaseline = 'middle'; c.fillText(name, 24, 39);
  const t = new CanvasTexture(v); t.colorSpace = SRGBColorSpace; const s = new Sprite(new SpriteMaterial({ map: t, fog: false, depthWrite: false })); s.scale.set(w / 72 * 0.34, 0.34, 1); return s;
}

// Where each joint wants to be. a and b are the arms as [forward, out], legs forward, hip up and lean, head nod, tilt and turn.
const REST = { a: [0, 0.28], b: [0, 0.28], la: 0, lb: 0, up: 0, lean: 0, bow: 0, nod: 0, tilt: 0, look: 0, turn: 0, sit: 0, flip: 0 };
const { sin, cos, abs, min, max, PI } = Math, beat = (t, hz) => sin(t * hz * 2 * PI);
const POSES = {
  idle: t => ({ up: beat(t, 0.55) * 0.012, a: [0, 0.28 + beat(t, 0.55) * 0.05], b: [0, 0.28 + beat(t, 0.55) * 0.05], look: sin(t * 0.7) * 0.25, tilt: sin(t * 0.43) * 0.06 }),
  still: () => ({ a: [0, 0.8], b: [0, 0.8] }),
  hold: t => ({ a: [-1.2, 1.9 + beat(t, 0.8) * 0.06], b: [-1.2, 1.9 - beat(t, 0.8) * 0.06], up: beat(t, 0.8) * 0.015, nod: -0.22, look: 0.35, turn: 0.35 }),
  rub: t => ({ a: [-1.25 + beat(t, 3) * 0.16, -0.5], b: [-1.25 - beat(t, 3) * 0.16, -0.5], bow: 0.2, nod: 0.1, up: abs(beat(t, 1.5)) * 0.03, mood: 'cheeky' }),
  pigeon: t => ({ a: [-1.2, 0.05], b: [t > 0.4 ? -2.5 : -1.2, 0.05], up: t > 0.4 ? 0.05 : 0, prop: 'pigeon', mood: 'cheeky' }),
  gust: t => ({ a: [-1.2 + beat(t, 2.4) * 0.35, 0.1], b: [-1.2 - beat(t, 2.4) * 0.35, 0.1], bow: 0.15 + beat(t, 2.4) * 0.12, up: beat(t, 2.4) * 0.05, prop: 'gust', mood: 'angry' }),
  smoke: t => ({ a: t > 0.45 ? [-1.6, 0.2] : [-2.9, 0.4], b: [-1.1, 0], lean: t > 0.45 ? 0.2 : -0.18, prop: t < 0.45 ? 'smoke' : '', mood: 'cheeky' }),
  grease: t => ({ a: [-1.5, 0], b: [-1.5, 0], bow: 0.12 + abs(beat(t, 2.5)) * 0.14, prop: 'grease', mood: 'laugh' }),
  swap: t => ({ a: [-1.4 - min(1, t * 1.6) * 0.9, 0], b: [-1.2 - min(1, t * 1.6) * 0.8, 0], bow: -min(0.3, t * 0.4), prop: 'swap', mood: 'cheeky' }),
  shoe: t => t < 0.45 ? { a: [-1.4, -0.2], b: [-1.4, -0.2], la: -1.4, up: beat(t, 4) * 0.03, bow: 0.3, mood: 'angry' } : { a: t > 0.62 ? [-1.3, 0] : [-3, 0.3], lean: t > 0.62 ? 0.25 : -0.25, prop: t < 0.62 ? 'shoe' : '', mood: 'angry' },
  shrug: t => ({ a: [-0.5, 1.15], b: [-0.5, 1.15], up: 0.04, tilt: 0.25, mood: 'calm' }),
  sit: t => ({ sit: 1, la: -1.45, lb: -1.45 + beat(t, 0.7) * 0.15, a: [-0.5, 0.2], b: [-0.5, 0.2], tilt: sin(t * 0.8) * 0.12, mood: 'sleepy' }),
  bow: t => ({ bow: max(0, sin(min(1, t / 1.6) * PI)) * 1.15, a: [0.2, 0.9], b: [-1.3, -0.7], mood: 'cheeky' }),
  dance: t => ({ a: [-2.7 + beat(t, 2) * 0.5, 0.5], b: [-2.7 - beat(t, 2) * 0.5, 0.5], up: abs(beat(t, 2)) * 0.14, lean: beat(t, 1) * 0.22, turn: sin(t * 3) * 0.7, la: beat(t, 2) * 0.5, lb: -beat(t, 2) * 0.5, mood: 'cheer' }),
  faint: t => t < 0.7 ? { a: [-2.6, -0.4], b: [0, 0.6], lean: -0.25, bow: -0.2, mood: 'shock' } : { flip: min(1, (t - 0.7) * 3.2), a: [-2.6, 0.9], b: [-0.2, 1.2], la: t > 1.6 ? beat(t, 1.3) * 0.12 : 0, mood: t > 1.4 ? 'dizzy' : 'cry' },
  clap: t => { const k = max(0, sin(t * 4)) * 0.7; return { a: [-1.35, 0.35 - k * 1.15], b: [-1.35, 0.35 - k * 1.15], nod: 0.08, tilt: 0.12, mood: 'sleepy' }; },
  wiggle: t => ({ turn: PI, lean: beat(t, 2.2) * 0.28, bow: 0.5, a: [-0.3, 0.9 + beat(t, 2.2) * 0.3], b: [-0.3, 0.9 - beat(t, 2.2) * 0.3], up: abs(beat(t, 2.2)) * 0.04, mood: 'cheeky' }),
  laugh: t => ({ bow: 0.25 + abs(beat(t, 2.6)) * 0.12, a: [-1, -0.4], b: [-1, -0.4], up: abs(beat(t, 2.6)) * 0.05, mood: 'laugh' }),
  cheer: t => ({ a: [-2.9, 0.45], b: [-2.9, 0.45], up: abs(beat(t, 1.6)) * 0.18, mood: 'cheer' }),
  panic: t => ({ a: [-2.8 + beat(t, 3.2) * 0.3, 0.6], b: [-2.8 - beat(t, 3.2) * 0.3, 0.6], look: beat(t, 1.6) * 0.5, up: abs(beat(t, 3.2)) * 0.04, mood: 'shock' }),
  cry: t => ({ bow: 0.35, nod: 0.3, a: [-2.1, -0.35], b: [-2.1, -0.35], up: beat(t, 2) * 0.015, mood: 'cry' }),
  wave: t => ({ a: [-0.1, 2.5 + beat(t, 1.8) * 0.35], tilt: 0.1, mood: 'calm' })
};
const LONG = { rub: 60, pigeon: 1.3, gust: 2.4, smoke: 1.2, grease: 1.3, swap: 1.3, shoe: 1.3, shrug: 1, sit: 4, bow: 2.2, dance: 4, faint: 3.6, clap: 3, wiggle: 2.6, laugh: 2.4, cheer: 1.8, panic: 2, cry: 3, wave: 2 };
export const moves = Object.keys(POSES);

export class Worker {
  constructor(look, name = '') {
    this.root = new Group(); this.hips = new Group(); this.root.add(this.hips); this.j = JSON.parse(JSON.stringify(REST)); this.pose = 'idle'; this.t = Math.random() * 9; this.base = 'idle'; this.mood = ''; this.moodFor = 0; this.sq = 0; this.sv = 0; this.tw = 0; this.tv = 0; this.blink = 2;
    this.dress(look, name);
  }
  dress(look, name = this.name) {
    this.look = look; this.name = name; this.hips.clear(); this.root.clear(); this.root.add(this.hips); const c = new Color(PLAYER[look.c].c).lerp(new Color('#ffffff'), 0.12), m = this.mat = new MeshLambertMaterial({ color: c, vertexColors: true }), coat = look.p ? new MeshLambertMaterial({ map: texture(look.p) }) : m, part = (k, mat = m) => { const q = new Mesh(geo(k), mat); q.castShadow = true; return q; }, limb = k => { const q = part(k, coat); if (look.p) q.add(new Mesh(geo(k), rim(look.c))); return q; };
    const fat = this.fat = [0.86, 1, 1.22][look.round], tall = this.tall = [0.84, 1, 1.18][look.tall];
    this.body = limb('body'); this.body.scale.set(fat, 1, fat); this.head = new Group(); this.head.position.y = 1.12; this.skull = limb('head'); this.face = new Mesh(geo('face'), faceMat('calm')); this.head.add(this.skull, this.face);
    if (look.hat) this.head.add(part('hat' + look.hat, skin)); if (look.extra) this.head.add(part('extra' + look.extra, skin)); if (look.outfit) { const o = part('outfit' + look.outfit, skin); o.scale.set(fat, 1, fat); this.hips.add(o); }
    this.armA = limb('armA'); this.armB = limb('armB'); this.armB.scale.x = -1; this.armA.position.set(-0.26 * fat, 0.74, 0); this.armB.position.set(0.26 * fat, 0.74, 0); this.legA = limb('legA'); this.legB = limb('legB'); this.legA.position.set(-0.13 * fat, 0.3, 0); this.legB.position.set(0.13 * fat, 0.3, 0);
    this.prop = new Mesh(geo('smoke'), skin); this.prop.visible = false; this.chair = part('chair', skin); this.chair.visible = false; this.hips.add(this.body, this.head, this.armA, this.armB, this.prop); this.root.add(this.legA, this.legB, this.chair); this.root.scale.setScalar(1); this.spine = tall;
    if (name) { this.tag = tag(name, look); this.root.add(this.tag); }
  }
  // Do something for a while, then go back to what it was doing.
  play(pose, secs = LONG[pose] || 2) { if (!POSES[pose]) return; this.pose = pose; this.t = 0; this.left = secs; this.after = pose === 'shrug' ? 'sit' : ''; }
  rest(base) { if (this.base === base) return; const was = this.base; this.base = base; if (this.pose === was) { this.pose = base; this.t = 0; this.left = 0; } }
  stop() { this.pose = this.base; this.left = 0; this.t = 0; }
  feel(mood, secs = 2) { this.mood = mood; this.moodFor = secs; }
  // Knocked about: it squashes, swings and comes back.
  hit(force = 1, way = 1) { this.sv -= 7 * force; this.tv += way * 8 * force; }
  step(dt) {
    this.t += dt; if (this.left > 0 && (this.left -= dt) <= 0) { if (this.after) { this.pose = this.after; this.left = LONG[this.after]; this.after = ''; } else this.pose = this.base; this.t = 0; }
    const p = { ...REST, ...POSES[this.pose](this.t) }, j = this.j, k = min(1, dt * 13), go = n => { j[n] += (p[n] - j[n]) * k; }; for (const n of ['la', 'lb', 'up', 'lean', 'bow', 'nod', 'tilt', 'look', 'turn', 'sit', 'flip']) go(n); for (const n of ['a', 'b']) for (const i of [0, 1]) j[n][i] += (p[n][i] - j[n][i]) * k;
    this.sv += (-this.sq * 260 - this.sv * 11) * dt; this.sq += this.sv * dt; this.tv += (-this.tw * 90 - this.tv * 6) * dt; this.tw += this.tv * dt; this.sq = max(-0.45, min(0.4, this.sq));
    const h = this.hips, sq = this.sq, tall = this.spine; h.position.y = j.up - j.sit * 0.1 + (tall - 1) * 0.25; h.scale.set(1 - sq * 0.5, (1 + sq) * (0.5 + tall * 0.5), 1 - sq * 0.5); h.rotation.set(j.bow, 0, j.lean + this.tw * 0.5); this.root.rotation.y = this.facing + j.turn; this.root.rotation.x = -j.flip * 1.45;
    const s = 0.5 + tall * 0.5; this.legA.scale.y = this.legB.scale.y = tall; this.legA.position.y = this.legB.position.y = 0.3 * tall; this.head.scale.y = 1 / s; this.armA.rotation.set(j.a[0], 0, -j.a[1] - this.tw); this.armB.rotation.set(j.b[0], 0, j.b[1] - this.tw); this.legA.rotation.x = j.la; this.legB.rotation.x = j.lb; this.head.rotation.set(j.nod, j.look, j.tilt + this.tw * 0.7);
    this.chair.visible = j.sit > 0.4; if (this.chair.visible) this.chair.scale.setScalar(min(1, j.sit * 1.2));
    if (this.prop.visible = !!p.prop) { this.prop.geometry = geo(p.prop); const up = p.a[0] < -2.4; this.prop.position.set(up ? -0.26 : 0, up ? 1.35 : 0.68, up ? 0.1 : 0.42); this.prop.rotation.set(p.prop === 'swap' ? 0.7 : p.prop === 'grease' ? 1.1 : 0, p.prop === 'gust' ? -1.3 : 0, 0); this.prop.scale.set(1, p.prop === 'gust' ? 1 + sin(this.t * 15) * 0.3 : 1, 1); }
    if (this.moodFor > 0) this.moodFor -= dt; this.blink -= dt; if (this.blink < -0.12) this.blink = 1.5 + Math.random() * 3; let mood = this.moodFor > 0 ? this.mood : p.mood || this.always || 'calm'; if (mood === 'calm' && this.blink < 0) mood = 'blink'; if (mood !== this.shown) { this.shown = mood; this.face.material = faceMat(mood); }
    if (this.tag) this.tag.position.set(0, 1.62 * tall + (this.look.hat ? 0.32 : 0.08), 0.2);
  }
  facing = 0;
}

// Everyone round the tower: the stacker on a ladder beside it, the others across the street, keeping up as it grows.
const SPOTS = [{ x: 2.5, dy: -2.1, low: 2.6 }, { x: -2.5, dy: 0.95, low: -1.25 }, { x: 2.5, dy: 0.45, low: 1.3 }], FAR = -7;
export class Crew {
  constructor(stage) { this.stage = stage; this.all = []; this.group = new Group(); stage.scene.add(this.group); this.ladder = new Mesh(geo('ladder'), skin); this.ladder.visible = false; this.group.add(this.ladder); this.who = -1; }
  set(players) { this.clear(); this.all = players.map((p, i) => { const w = new Worker(p.look, p.name); w.i = i; w.perch = new Mesh(geo('ladder'), skin); w.perch.visible = false; w.top = new Mesh(geo('envelope'), w.mat); w.top.visible = false; w.perch.add(w.top); w.kind = ''; this.group.add(w.root, w.perch); return w; }); this.ladder.visible = true; this.fresh = true; }
  clear() { this.podium = null; for (const w of this.all) this.group.remove(w.root, w.perch); this.all = []; this.ladder.visible = false; }
  get(i) { return this.all[i]; }
  // A point just in front of somebody's hands, for things to fly from.
  hands(i) { const w = this.all[i], p = w?.root.position; return p ? [p.x, p.y + 1, p.z + 0.4] : [2.6, this.stage.look, -8]; }
  heart(i) { const w = this.all[i], p = w?.root.position; return p ? [p.x, p.y + 0.95, p.z + 0.35] : [0, 3, 0]; }
  frame(dt, who, top, lean, away = []) {
    const S = this.stage, H = top - 1, T = S.time, stage = H < 1.6 ? 0 : H < 3.2 ? 1 : H < 5 ? 2 : H < 7 ? 3 : 4, side = S.w / S.h > 0.8 ? 1.25 : 1; let n = 0;
    if (this.podium) { this.ladder.visible = false; for (const w of this.all) { const [x, y, z] = this.podium[w.i]; w.root.visible = true; w.perch.visible = false; w.root.position.set(x, y, z); w.root.scale.setScalar(1.05); w.facing = 0; w.always = ''; w.kind = ''; if (w.tag) w.tag.visible = false; if (!w.left && w.pose !== w.base) w.pose = w.base; w.step(dt); } return; }
    for (const w of this.all) {
      const mine = w.i === who, spot = mine ? null : SPOTS[n++ % 3], near = min(1, dt * 5); w.root.visible = !away[w.i];
      let x, y, z, size, kind = ''; if (mine) { x = -2.02 * side; y = max(0.35, top - 1.55); z = -0.55; size = 0.95; } else { size = 1.28; z = FAR - (stage === 3 && spot.dy < 0 ? 1.6 : 0); kind = ['', 'ladder', 'roof', 'balloon', 'rocket'][stage]; x = stage ? spot.x : spot.low; x *= side; y = stage ? max(0.6, S.look + spot.dy + (stage > 2 ? sin(T * 0.9 + w.i * 2) * 0.12 : 0)) : 0; if (w.pose === 'rub' || POSES[w.pose] && ['pigeon', 'gust', 'smoke', 'grease', 'swap', 'shoe'].includes(w.pose)) z += 0.8; }
      const p = w.root.position; if (w.mine !== mine || this.fresh) { p.set(x, y, z); w.mine = mine; w.rootSize = size; w.stop(); } p.x += (x - p.x) * near; p.y += (y - p.y) * near; p.z += (z - p.z) * near; w.root.scale.setScalar(size);
      w.base = w.base === 'dance' ? 'dance' : mine ? this.holding ? 'hold' : 'idle' : 'idle'; if (!w.left && w.pose !== w.base) { w.pose = w.base; } w.facing = mine ? 0.55 : p.x > 0 ? -0.35 : 0.35; w.always = mine && lean > 0.45 ? 'shock' : ''; w.step(dt);
      if (mine) this.ladder.position.set(p.x, p.y, z - 0.12);
      if (w.kind !== kind) { w.kind = kind; w.perch.visible = !!kind; if (kind) w.perch.geometry = geo(kind); w.top.visible = kind === 'balloon'; } if (kind) { w.perch.visible = w.root.visible; w.perch.position.set(p.x, p.y, p.z - (kind === 'ladder' ? 0.15 : 0)); w.perch.scale.setScalar(kind === 'ladder' ? 1 : 1.15); }
    } this.fresh = false; this.who = who; if (this.all[who]) this.ladder.visible = this.all[who].root.visible;
  }
}
