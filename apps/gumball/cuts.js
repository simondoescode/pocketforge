// How one screen turns into the next: slanted panels that sweep across, the short film before a drive, the plate that says where and when you are,
// and the walk round the car at the end. Nothing here ever holds up a finger that is already down.
import * as T from './vendor/three.js';
import { LONG, HALF } from './road.js';
const $ = id => document.getElementById(id), CALM = matchMedia('(prefers-reduced-motion:reduce)');
const COVER = 240, REST = 60, CLEAR = 420, soft = k => k * k * (3 - 2 * k);

// Sweep panels over the screen, make the change behind them, and sweep them off again. A second tap while they are up does nothing.
let up = false;
export const busy = () => up;
export function wipe(change) {
  if (up) return false; up = true; const el = $('wipe'); el.className = 'in';
  setTimeout(() => { try { change(); } finally { setTimeout(() => { el.className = 'out'; up = false; setTimeout(() => { if (!up) el.className = ''; }, CLEAR); }, REST); } }, COVER);
  return true;
}

// Neon strip lights: two rows to drive between where one place, and one time of day, gives way to the next, and a pair of tubes behind the car at the end.
const ROW = 22, GAP = 4.2, M = new T.Matrix4(), S = new T.Vector3(), C = new T.Color();
export class Strips {
  constructor(scene) { this.mesh = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: '#fff', fog: false }), ROW * 2); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.count = 0; scene.add(this.mesh); this.edge = -1; }
  // `walk` is how long the camera has been going round the car, or 0; `glow` is true where the picture has a glow round bright things.
  update(sim, world, walk, tall, glow) {
    const m = this.mesh, put = (i, s, x, h, [l, y, z], c) => { world.place(sim.road, Math.max(0, s), x, h, M); m.setMatrixAt(i, M.scale(S.set(l, y, z))); m.setColorAt(i, C.set(c).multiplyScalar(glow ? 1.5 : 1)); }; m.count = 0;
    if (walk) { const a = angle(walk) + Math.PI, on = Math.min(1, walk * 1.6); for (const k of [-1, 1]) put(m.count++, sim.s + Math.cos(a + k * 0.5) * 5.2, sim.x + Math.sin(a + k * 0.5) * 5.2, 2.4 * on, [0.2, 4.8 * on, 0.2], k > 0 ? '#c05cff' : '#ff4fc3'); }
    else { const edge = Math.round(sim.s / LONG) * LONG, ds = edge - sim.s; if (edge > 0 && ds < 190 && ds > -70) for (let i = 0; i < ROW; i++) { const s = edge + (i - ROW * 0.6) * GAP, d = s - sim.s; if (d < -12) continue; for (const k of [-1, 1]) put(m.count++, s, k * (HALF + 0.7), 1.75, [0.9, 3.1, 0.1], d < 26 ? '#ff8cf0' : i < ROW * 0.6 ? '#ff4fd8' : '#8a4bff'); } }
    m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }
}

// Where you are, with the sun going down or the moon coming up beside it.
export function plate(name, night, under = '') {
  $('shout').classList.remove('on'); const el = $('plate'); el.querySelector('b').textContent = name; el.querySelector('small').textContent = under; el.classList.remove('on'); el.classList.toggle('night', night); void el.offsetWidth; el.classList.add('on');
}

// What to aim for, on the other side.
function target(s) { const el = $('target'); el.querySelector('b').textContent = s; $('plate').classList.remove('on'); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); }

// Every look at the car goes the same way: a slow glide, then a snap on to the next one. From 0 to 1 it crawls, and in the last tenth it shoots past.
const glide = k => k < 0.88 ? k * 0.8 : 0.704 + ((k - 0.88) / 0.12) ** 2 * 1.5;
// Out of the garage: three looks at the car as it rolls, then it is gone. [camera from, camera to, what it looks at, how wide], measured from the car.
const OUT = [[[-4.4, -0.1, 1.9], [-4.6, 0.15, 0.3], [2, 0.1, 0], 46], [[-1.5, -0.3, 2.7], [1.3, -0.2, 2.5], null, 40], [[4.6, -0.15, 2.3], [4.2, 0.1, 1.1], [1.2, 0, 0.35], 34]], OUT_EACH = 0.95; export const OUT_LONG = OUT.length * OUT_EACH, SNAP = 0.42;
export function leaving(t) { const i = Math.min(OUT.length - 1, Math.floor(t / OUT_EACH)), [a, b, look, fov] = OUT[i], last = i === OUT.length - 1, k = Math.min(1, t / OUT_EACH - i), g = last ? k * 0.8 : glide(k), at = a.map((v, j) => v + (b[j] - v) * g); return [at, look, fov]; }

// The film before a drive: low beside the front wheel, then low behind, then up to the usual place. All as [ahead of the car, across, up].
const SHOTS = [{ from: [3.6, 3.9, 0.55], to: [2.2, 4.3, 0.7], look: [0.7, 0, 0.62], near: [0.9, 0, 0.5], fov: 40 }, { from: [-5.4, -3.3, 0.6], to: [-6.2, -2.5, 0.95], look: [3, 0, 0.8], near: [0, 0, 0.6], fov: 48 }], EACH = 1.6, RISE = 0.5, HELD = EACH * SHOTS.length;
export class Film {
  // `short` goes straight to the last move, for another go at the same thing.
  constructor(short, then) { this.t = CALM.matches ? HELD + RISE : short ? HELD - 0.3 : 0; this.quick = 1; this.then = then; this.goal = null; }
  get held() { return this.t < HELD; }
  get over() { return this.t >= HELD + RISE; }
  // `go`: a finger or a key is down, so get on with it.
  step(dt, go) { if (go && this.held) { this.t = HELD; this.quick = 1.7; } this.t += dt * (this.held ? 1 : this.quick); if (this.goal && this.held && this.t > EACH) { target(this.goal); this.goal = null; } if (!this.held && this.then) { this.then(); this.then = null; } }
  // Where the camera is: [position, what it looks at, how wide, how far on its way to the usual place]
  view(tall) { const i = Math.min(SHOTS.length - 1, Math.floor(this.t / EACH)), s = SHOTS[i], k = glide(Math.min(1, this.t / EACH - i)), far = tall ? 1.55 : 1; return [s.from.map((v, j) => (v + (s.to[j] - v) * k) * (j < 2 ? far : 1)), tall ? s.near : s.look, s.fov, soft(Math.max(0, Math.min(1, (this.t - HELD) / RISE)))]; }
}

// Slowly round the car when it is all over.
const angle = t => 0.75 + (CALM.matches ? 0 : t * 0.22);
export function round(t, tall) { const a = angle(t), r = tall ? 10.5 : 6.6; return [[Math.cos(a) * r, Math.sin(a) * Math.min(r, 6.4), 2.5], [0, 0, 0.6]]; }

// Numbers that run up to what they should be, one after another.
let sums = [];
export function count(list) { sums = CALM.matches ? [] : list.map(([id, n], i) => ({ el: $(id), n, t: -0.25 - i * 0.16, was: -1 })); for (const [id, n] of list) $(id).textContent = CALM.matches ? n.toLocaleString('en-GB') : 0; }
export function counting(dt) { let ended = false; sums = sums.filter(s => { s.t += dt; const k = Math.max(0, Math.min(1, s.t / 0.7)), v = Math.round(s.n * (1 - (1 - k) ** 3)); if (v !== s.was) s.el.textContent = (s.was = v).toLocaleString('en-GB'); if (k >= 1 && s.n) ended = true; return k < 1; }); return ended; }
