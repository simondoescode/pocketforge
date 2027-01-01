// The undead: the same joints as the soldiers in people.js, with no gun and their own ways of moving. Sculpted in sources/popshot/people.mjs, kept in zombies.bin.
import * as T from './vendor/three.js';
import { Person, unpack, dye, FORE, JOINTS } from './people.js';
import { rayCapsule } from './rules.js';

const SHARED = { gore: [.15, .012, .008], bone: [.5, .43, .3], glow: [1, .5, .09], boot: [.045, .036, .028], dark: [.012, .011, .01], tie: [.16, .025, .03] };
// Six who once had jobs to go to. Skin, the blotches on it, shirt, trousers, hair.
const LOOKS = [
  { rot: [.27, .31, .21], bruise: [.1, .075, .085], rag: [.36, .35, .3], ragLeg: [.06, .075, .11], beard: [.05, .04, .03] },
  { rot: [.3, .31, .29], bruise: [.13, .07, .09], rag: [.07, .11, .16], ragLeg: [.1, .085, .06], beard: [.16, .15, .13] },
  { rot: [.22, .27, .24], bruise: [.06, .08, .07], rag: [.15, .05, .042], ragLeg: [.07, .07, .075], beard: [.03, .024, .02] },
  { rot: [.35, .32, .2], bruise: [.14, .09, .05], rag: [.12, .13, .07], ragLeg: [.16, .14, .1], beard: [.2, .1, .035] },
  { rot: [.19, .2, .14], bruise: [.07, .04, .045], rag: [.18, .135, .075], ragLeg: [.045, .05, .06], beard: [.05, .045, .04] },
  { rot: [.31, .26, .24], bruise: [.15, .05, .06], rag: [.1, .09, .11], ragLeg: [.12, .1, .08], beard: [.08, .06, .045] },
];
const mixed = (a, b, t) => a + (b - a) * t, ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t), R = (a, b) => a + Math.random() * (b - a), blend = (a, b, t) => a.map((v, i) => mixed(v, b[i], t));
let geo, made = [], count = 0; const A = new T.Vector3(), B = new T.Vector3();

export class Zombie extends Person {
  static async load(url) { if (!geo) geo = unpack(new Uint8Array(await new Response((await fetch(url)).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())); }
  static get ready() { return !!geo; }
  blank() { return geo.thigh[0]; }
  dressUp() {
    const n = this.n ??= count++, way = LOOKS[n % LOOKS.length], body = geo['body' + (n >> 1) % 2], head = geo['head' + n % 2];
    const set = made[n % 12] ||= Object.fromEntries(Object.entries({ body, head, armR: geo.armR, foreR: geo.foreR, armL: geo.armL, foreL: geo.foreL, thigh: geo.thigh, shin: geo.shin }).map(([k, all]) => [k, all.map(g => dye(g, { ...SHARED, ...way }, [.12, .1, .075]))]));
    this.pieces.forEach(([m, k]) => { m.two = set[k]; m.geometry = set[k][this.far]; }); this.marks.forEach((m, i) => { m.geometry = this.pieces[i][0].two[2]; });
  }
  update(dt, probes) { super.update(dt, probes); this.root.updateMatrixWorld(true); }
  drop() {}
  hug() { for (const a of this.sides) { a.up.quaternion.identity(); a.fore.quaternion.identity(); } }
  /** kind: 'walker', 'runner' or 'brute'. They claw their way up out of the floor first. */
  reset(x, y, z, hp, kind = 'walker') {
    super.reset(x, y, z, hp); this.kind = kind; this.size = kind === 'brute' ? 1.27 : R(.94, 1.04); this.root.scale.setScalar(this.size); this.rise = 1; this.crawl = 0; this.crawling = false; this.swing = 0; this.arm = 0; this.stagger = 0;
    this.pose0 = { limp: Math.random() < .5 ? 0 : 1, drag: R(.25, .8), roll: R(-.3, .3), nod: R(-.1, .25), high: R(-.35, .25), low: Math.random() < .55 ? R(.75, 1) : R(0, .25), stoop: R(.1, .3), t: R(0, 9) };
    this.tilt.rotation.set(0, 0, 0); this.stand.rotation.set(0, 0, 0);
  }
  /** The places a bullet can land, worked out from the pose they are really in. */
  ray(o, d) {
    if (this.dead) return null; let best = null; const s = this.size;
    const T1 = (zone, a, m, b, n, r) => { A.set(...a).applyMatrix4(m.matrixWorld); B.set(...b).applyMatrix4(n.matrixWorld); const t = rayCapsule(o, d, [A.x, A.y, A.z], [B.x, B.y, B.z], r * s); if (t !== null && (!best || t < best.t)) best = { t, zone }; };
    T1('head', [0, .1, -.012], this.head, [0, .18, .004], this.head, .118); T1('body', [0, 1, .01], this.torso, [0, 1.36, .015], this.torso, .195);
    this.sides.forEach(({ up, fore }, i) => { const f = JOINTS[i].f; T1('body', [0, 0, 0], up, [0, 0, 0], fore, .06); T1('body', [0, 0, 0], fore, [f.x * FORE, f.y * FORE, f.z * FORE], fore, .05); });
    for (const { hip, knee } of this.legs) { T1('legs', [0, 0, 0], hip, [0, 0, 0], knee, .095); T1('legs', [0, 0, 0], knee, [0, -.38, 0], knee, .075); }
    return best;
  }
  /** Where to aim: k is 0 for the chest and 1 for the head. */
  mark(k, v) { return v.set(0, k ? .14 : 1.22, 0).applyMatrix4((k ? this.head : this.torso).matrixWorld); }
  kill(dir) { this.was = this.crawl; super.kill(dir); if (this.was > .5) { this.fall = 0; this.landed = true; } }
  fallen(dt) {
    if (this.was > .5) { this.dead += dt; const k = Math.min(1, this.dead * 4); this.sides.forEach((_, i) => this.point(i, [(i ? -1 : 1) * .8, .7, .1], [(i ? -1 : 1) * .3, .9, -.1], .2 * k + .02)); this.head.rotation.x *= 1 - k * .2; this.tilt.position.y = mixed(this.tilt.position.y, .1, k * .3); }
    else super.fallen(dt);
    // Then the ground takes them back.
    if (this.dead > 1.7) { this.sunk = (this.dead - 1.7) * .5; this.tilt.position.y -= this.was > .5 ? dt * .5 : this.sunk; } this.root.visible = this.blob.visible = this.dead < 2.5;
  }
  pose(dt) {
    const P = this.pose0, t = P.t += dt, speed = Math.hypot(this.v, this.vf), run = ease((speed - 1.9) / 1.6), w = (this.walked += speed * dt / this.size) * mixed(3.5, 2.35, run), go = Math.min(1, speed / .9);
    this.flinch = Math.max(0, this.flinch - dt * 3.2); this.stagger = Math.max(0, this.stagger - dt); this.rise = Math.max(0, this.rise - dt / 1.5); this.crawl += ((this.crawling ? 1 : 0) - this.crawl) * (1 - Math.exp(-dt * 5));
    const f = this.flinch * (this.flinchSide || 1), c = ease(this.crawl), up = 1 - ease(1 - this.rise), sw = this.swing, hit = sw > 0 ? (sw < .55 ? ease(sw / .55) : 1 - ease((sw - .55) / .45)) : 0, slash = ease((sw - .42) / .2);
    // Legs: one works, the other is dragged along behind it. Runners use both.
    this.legs.forEach((l, i) => {
      const q = w + i * Math.PI, bad = i === P.limp ? 1 - (1 - run) * P.drag : 1, fwd = Math.sin(q), lift = Math.max(0, Math.cos(q));
      l.hip.rotation.set((fwd * mixed(.36, .8, run) * bad + .1 + run * .22) * go * (1 - c) - .12 * c + Math.sin(q) * .3 * c * go, 0, (i ? .07 : -.07) + (i === P.limp ? (i ? .1 : -.1) * (1 - run) : 0) + c * (i ? .22 : -.22));
      l.knee.rotation.x = -(lift * mixed(.55, 1.5, run) * bad * go + .1 + run * .25) * (1 - c) - c * (.08 + Math.max(0, Math.sin(q)) * .25 * go); l.hip.rotation.x += f * .1 + up * .3; });
    const bob = Math.abs(Math.sin(w)) * mixed(.022, .05, run) * go, roll = Math.sin(w + P.limp * Math.PI) * mixed(.11, .05, run) * go, stoop = P.stoop + run * .28 + hit * .25 - f * .35 - this.stagger * .5;
    this.tilt.rotation.x = -1.36 * c; this.tilt.position.set(0, bob * (1 - c) + c * (.14 + Math.abs(Math.sin(w)) * .03) - up * 1.8, c * 1.05);
    this.lean(-stoop * (1 - c) + .18 * c, Math.sin(w) * mixed(.12, .2, run) * go + P.roll * .3 * f + (this.arm ? -1 : 1) * hit * .3, roll + P.roll * .25 * (1 - c) + Math.sin(t * .9) * .03);
    this.arms.position.set(0, 1.4, 0); this.arms.rotation.set(0, 0, 0); this.shoulders(0);
    // Arms: reaching out in front, or hanging and swinging, each to their own. Running they pump. Crawling they pull.
    this.sides.forEach((_, i) => {
      const s = i ? -1 : 1, sway = Math.sin(t * 1.9 + i * 2) * .1, q = w + i * Math.PI, hi = i === P.limp ? P.high : P.high * .5 + .1, still = i === P.limp ? P.low : 1;
      let u = blend([s * .22, -1, .05 + Math.sin(q + Math.PI) * .25 * go], [s * .24, -.42 + hi + sway, -.9], still), g = blend([s * .06, -1, -.28 + Math.sin(q) * .2 * go], [s * -.08, .08 + hi * .5 + sway * 1.5, -1], still);
      if (run) { u = blend(u, [s * .3, -.7 + Math.cos(q) * .2, Math.sin(q) * -.95 - .2], run * .8); g = blend(g, [s * -.15, .25 + Math.sin(q) * .35, -1], run * .8); }
      if (hit) { const a = i === this.arm || this.kind === 'brute' ? 1 : .6; u = blend(u, blend([s * .7, .75, -.35], [s * -.05, -.25, -1], slash), hit * a); g = blend(g, blend([s * .25, 1, -.15], [s * -.55, -.45, -1], slash), hit * a); }
      if (up) { const k = ease(up * 1.6); u = blend(u, [s * .35, .8 + Math.sin(t * 7 + i * 3) * .25, -.5], k); g = blend(g, [s * .05, .7 + Math.sin(t * 7 + i * 3) * .5, -.7], k); }
      if (c) { const pull = Math.sin(q) * go; u = blend(u, [s * .55, .55 + pull * .5, -.35 + pull * .25], c); g = blend(g, [s * (.1 - pull * .1), .9, -.35 + pull * -.2], c); }
      this.point(i, u, g, 1); });
    this.head.rotation.set(P.nod - .1 + stoop * .75 * (1 - c) + c * 1.0 - hit * .15 + f * .25 + Math.sin(t * 2.3) * .05, Math.sin(t * .7 + P.roll * 9) * .18 * (1 - run), P.roll * (1 - run * .5) + Math.sin(t * 1.3) * .07 - roll * .6);
    this.blob.material === Person.shadow() && (this.blob.visible = up < .5);
  }
}
