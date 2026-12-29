// How one screen turns into the next: slanted panels that sweep across, the short film before a drive, the plate that says where and when you are,
// and the walk round the car at the end. Nothing here ever holds up a finger that is already down.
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

// Where you are, with the sun going down or the moon coming up beside it.
export function plate(name, night, under = '') {
  $('shout').classList.remove('on'); const el = $('plate'); el.querySelector('b').textContent = name; el.querySelector('small').textContent = under; el.classList.remove('on'); el.classList.toggle('night', night); void el.offsetWidth; el.classList.add('on');
}

// The film before a drive: low beside the front wheel, then low behind, then up to the usual place. All as [ahead of the car, across, up].
const SHOTS = [{ from: [3.6, 3.9, 0.55], to: [2.2, 4.3, 0.7], look: [0.7, 0, 0.62], near: [0.9, 0, 0.5], fov: 40 }, { from: [-5.4, -3.3, 0.6], to: [-6.2, -2.5, 0.95], look: [3, 0, 0.8], near: [0, 0, 0.6], fov: 48 }], EACH = 0.85, RISE = 0.75, HELD = EACH * SHOTS.length;
export class Film {
  // `short` goes straight to the last move, for another go at the same thing.
  constructor(short, then) { this.t = CALM.matches ? HELD + RISE : short ? HELD - 0.3 : 0; this.quick = 1; this.then = then; }
  get held() { return this.t < HELD; }
  get over() { return this.t >= HELD + RISE; }
  // `go`: a finger or a key is down, so get on with it.
  step(dt, go) { if (go && this.held) { this.t = HELD; this.quick = 1.7; } this.t += dt * (this.held ? 1 : this.quick); if (!this.held && this.then) { this.then(); this.then = null; } }
  // Where the camera is: [position, what it looks at, how wide, how far on its way to the usual place]
  view(tall) { const i = Math.min(SHOTS.length - 1, Math.floor(this.t / EACH)), s = SHOTS[i], k = Math.min(1, this.t / EACH - i), far = tall ? 1.55 : 1; return [s.from.map((v, j) => (v + (s.to[j] - v) * k) * (j < 2 ? far : 1)), tall ? s.near : s.look, s.fov, soft(Math.max(0, Math.min(1, (this.t - HELD) / RISE)))]; }
}

// Slowly round the car when it is all over.
export function round(t, tall) { const a = 0.75 + (CALM.matches ? 0 : t * 0.22), r = tall ? 10.5 : 6.6; return [[Math.cos(a) * r, Math.sin(a) * Math.min(r, 6.4), 2.5], [0, 0, 0.6]]; }

// Numbers that run up to what they should be, one after another.
let sums = [];
export function count(list) { sums = CALM.matches ? [] : list.map(([id, n], i) => ({ el: $(id), n, t: -0.25 - i * 0.16, was: -1 })); for (const [id, n] of list) $(id).textContent = CALM.matches ? n.toLocaleString('en-GB') : 0; }
export function counting(dt) { let ended = false; sums = sums.filter(s => { s.t += dt; const k = Math.max(0, Math.min(1, s.t / 0.7)), v = Math.round(s.n * (1 - (1 - k) ** 3)); if (v !== s.was) s.el.textContent = (s.was = v).toLocaleString('en-GB'); if (k >= 1 && s.n) ended = true; return k < 1; }); return ended; }
