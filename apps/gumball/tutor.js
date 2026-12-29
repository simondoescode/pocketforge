// The lesson: a quiet road where one thing happens at a time, and nothing moves on until you have done it. It only puts things on the road and
// watches the rules in sim.js, so what you learn is the real game. say: the words. show: which picture goes with them. set: what to put on the road.
import { LANES } from './road.js';
const near = x => LANES.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a), others = x => LANES.filter(l => l !== near(x));
const far = S => S.s + Math.max(75, S.v * 2.6), ahead = (S, kinds) => S.things.some(t => kinds.includes(t.kind) && !t.gone && t.s > S.s - 6);
const STEPS = [
  { say: 'Hold anywhere to go', keys: 'Hold the up arrow to go', show: 'hold', done: S => S.v > 15 },
  { say: 'Keep holding, and slide to grab the coins', keys: 'Keep holding it, and steer with left and right', show: 'slide', set(S) { this.had = S.coins; const [a, b, c] = [LANES[0], LANES[3], LANES[1]], s = far(S); [a, b, c].forEach((x, i) => S.row(s + i * 62, x, 6)); }, left: ['coin'], done(S) { return S.coins >= this.had + 7; }, again: 'Slide your finger left and right', keysAgain: 'Tap left and right to reach the coins' },
  { say: 'Slow traffic! Steer round it', set(S) { const s = far(S) + 25, x = near(S.x), [o] = others(S.x).sort((a, b) => Math.abs(a - S.x) - Math.abs(b - S.x)); S.add('tractor', s, x, { look: 3 }); S.add('bus', s + 9, o, { look: 1 }); }, left: ['tractor', 'bus'], pass: 1, again: 'Oops! Look for the empty lane' },
  { say: 'Rocks stop you dead. Find the gap', set(S) { const s = far(S) + 10, gap = others(S.x).sort((a, b) => Math.abs(b - S.x) - Math.abs(a - S.x))[0]; for (const x of LANES) if (x !== gap) S.add('rock', s, x); S.row(s - 10, gap, 6); }, left: ['rock'], pass: 1, again: 'Follow the coins through the gap' },
  { say: 'Grab the blue nitro bottle', set(S) { S.add('nitro', far(S), others(S.x)[1], { h: 0.1 }); }, left: ['nitro'], done: S => S.tank > 0, again: 'Missed it! Here comes another' },
  { say: 'Now tap the flame', keys: 'Now press space', show: 'flame', done: S => S.power.turbo > 0 },
  { say: 'Nitro smashes through anything!', quick: 1, set(S) { LANES.forEach((x, i) => S.add(['car', 'van', 'lorry', 'car'][i], S.s + 62 + i % 2 * 16, x, { look: i * 5 + 1 })); LANES.forEach((x, i) => S.add(['bus', 'car', 'car', 'tanker'][i], S.s + 112 + i % 2 * 14, x, { look: i * 7 + 2 })); this.had = S.smashed; }, done(S, t) { return t > 2.6 && (S.smashed > this.had || t > 7); } },
  { say: 'Smashing things brings the police', set(S) { if (!S.stars) S.wanted(); }, done: (S, t) => t > 4 },
  { say: 'They shove you, but they never catch you', done: (S, t) => t > 5 },
  { say: 'Coins buy cars and prizes in the garage', set(S) { for (const x of [LANES[1], LANES[2]]) S.row(far(S) - 15, x, 7); }, done: (S, t) => t > 4 },
];
export class Tutor {
  constructor(sim) { this.sim = sim; sim.next = 1e9; sim.things = []; this.no = -1; this.count = STEPS.length; this.over = false; this.next(); }
  next() { this.no++; this.t = 0; this.hurt = false; this.wait = STEPS[this.no]?.quick ? 0 : 0.6; this.laid = false; this.idle = this.tries = 0; if (this.no >= STEPS.length) this.over = true; else this.say = STEPS[this.no].say; }
  get show() { return this.over ? '' : this.idle > 1.6 ? 'hold' : STEPS[this.no].show || ''; }
  get text() { return this.idle > 1.6 && this.no ? 'Hold anywhere to go' : this.say; }
  // The same, for somebody at a keyboard.
  words(keys) { const t = this.text, q = STEPS[this.no]; return !keys ? t : t === STEPS[0].say ? STEPS[0].keys : t === q?.say && q.keys || t === q?.again && q.keysAgain || t; }
  // Returns true at the moment something has been learned.
  update(dt, events) {
    if (this.over) return false; const S = this.sim, q = STEPS[this.no]; this.t += dt; this.idle = S.v < 5 && this.no ? this.idle + dt : 0; for (const e of events) if (e.e === 'crash' || e.e === 'thud') this.hurt = true;
    if (!this.laid && q.set) { if ((this.wait -= dt) > 0 || S.v < 12) { this.t = 0; return false; } this.laid = true; q.set(S); }
    if (q.pass ? this.laid && !ahead(S, q.left) && !this.hurt : q.done(S, this.t)) { this.next(); return true; }
    if (this.laid && q.left && !ahead(S, q.left)) { this.laid = this.hurt = false; this.wait = 0.8; this.say = q.again; if (++this.tries > 2) { this.next(); return true; } } return false;
  }
}
