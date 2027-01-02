// The rules of a race between two phones. Each phone drives its own car and is told where the other one is, so nothing waits for the Wi-Fi.
// The road, everything lying on it and all the traffic come from the seed and the shared clock, so both phones have the same ones without sending them.
// What does get sent: where your car is, and the names (`key`) of things you have hit or picked up, which then go from the other phone too.
import { Sim } from './sim.js'; import { LANES, dice } from './road.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), CELL = 110, PACE = [6.5, 9, 12, 14.5];
const SLOW = ['ramper', 'tractor', 'mixer', 'tipper', 'logs', 'mixer', 'tipper', 'lorry'], QUICK = ['ramper', 'car', 'car', 'car', 'car', 'van', 'lorry', 'bus', 'tanker', 'car', 'van'];
const SHARED = new Set(['ramp', 'pad', 'devil', 'floor', 'tile', 'wave', 'ice', 'vent', 'puddle', 'drift', 'toffee', 'jelly']);                                       // these work for both cars
export const POINTS = { coin: 1, tile: 1, close: 2, smash: 3, knock: 5, flatten: 10 };
export class Race extends Sim {
  constructor({ seed, side = 0, car = {} }) {
    super({ seed, easy: true, car: {}, fixed: true }); void car; this.seed = seed; this.L = dice(seed * 13 + 1); this.laid = 0; this.lost = new Set(); this.out = []; this.lane = [new Map(), new Map(), new Map(), new Map()]; this.T = 0; this.points = 0; this.rival = null; this.hitT = 0; this.lead = 0; this.x = this.tx = side ? 1.7 : -1.7; this.speed = 1.12; this.bosses = false; this.tops = 5;
  }
  wanted() {} police() {} dodge() {} trick() {}
  say(e, o = {}) { if (e === 'coin' || e === 'tile' || e === 'close' || e === 'smash') this.points += POINTS[e]; super.say(e, o); }
  // The same things in the same places on both phones: its own dice, and nothing that depends on how you have been driving.
  lay(s) { const { R, v, gear } = this; this.R = this.L; this.v = 42; this.gear = 0; this.laying = true; const gap = super.lay(s); this.laying = false; this.R = R; this.v = v; this.gear = gear; return gap; }
  traffic(s, x) { return this.laying ? { cruise: 99, x, s } : super.traffic(s, x); }
  add(kind, s, x, o) { const t = super.add(kind, s, x, o); if (this.laying && !SHARED.has(kind)) { t.key = 'f' + this.laid++; if (this.lost.has(t.key)) { t.gone = 9; t.told = 1; } } return t; }
  // Each lane is a belt that moves at one speed, so the traffic is a matter of what time it is and two lorries can never meet.
  belts(dt) {
    for (let k = 0; k < 4; k++) {
      const v = PACE[k], on = this.lane[k], from = Math.ceil((this.s - 45 - v * this.T) / CELL), to = Math.floor((this.s + 300 - v * this.T) / CELL);
      for (let i = Math.max(1, from); i <= to; i++) { if (on.has(i)) continue; on.set(i, 1); const r = dice(this.seed * 31 + k * 7919 + i * 104729); if (r() > 0.62) continue; const key = 'b' + k + ':' + i; if (this.lost.has(key)) continue; const l = k < 1 ? SLOW : k < 2 && r() < 0.5 ? SLOW : QUICK, home = i * CELL + r() * 60, t = this.add(l[Math.floor(r() * l.length)], home + v * this.T, LANES[k], { look: Math.floor(r() * 1000) }); Object.assign(t, { key, home, belt: k, v, goal: v, cruise: v }); }
      for (const i of on.keys()) if (i < from - 1) on.delete(i);
    }
    // They pull over a little for a rock or a block.
    const heavy = this.things.filter(t => t.fixed && !t.gone); for (const t of this.things) if (t.home && !t.gone) { t.v = PACE[t.belt]; t.s = t.home + t.v * (this.T - dt); const x = LANES[t.belt], b = heavy.find(q => Math.abs(q.x - x) < 2.6 && Math.abs(q.s - t.s) < 20); t.tx = b ? x + (x < b.x || x === b.x && x < 0 ? 1 : -1) * (Math.abs(x) > 4 && Math.sign(x) === (x < b.x || x === b.x && x < 0 ? 1 : -1) ? -2.4 : 2.4) : x; }
  }
  step(dt, input) {
    this.T += dt; this.t = this.T - dt; const r = this.rival, gap = r ? r.s - this.s : 0;
    // Whoever is behind gets a helping hand, and a tow when they are tucked in close.
    this.towed = !!r && gap > 5 && gap < 34 && Math.abs(r.x - this.x) < 1.7; this.speed = 1.12 * (1 + clamp((gap - 25) / 500, 0, 0.13) + (this.towed ? 0.06 : 0)); this.belts(dt); super.step(dt, input); this.touch(dt);
    for (const t of this.things) if (t.gone && t.key && !t.told) { t.told = 1; this.lost.add(t.key); this.out.push(t.key); } return this;
  }
  // The other phone hit it or picked it up.
  take2(keys) { for (const key of keys) { if (this.lost.has(key)) continue; this.lost.add(key); const t = this.things.find(q => q.key === key); if (!t || t.gone) continue; t.told = 1; if (t.points) this.fling(t, 0.8, true); else t.gone = 9; } }
  // Two cars leaning on each other. Each phone works out only what happens to its own car.
  touch(dt) {
    this.hitT -= dt; const r = this.rival; if (!r) return; const ds = r.s - this.s, dx = this.x - r.x, side = Math.sign(dx) || (this.R() < 0.5 ? 1 : -1), long = 2.1 * (this.size + r.size), wide = 0.98 * (this.size + r.size);
    if (r.wave > 0 && !r.waved && -ds > 0 && -ds < r.wave) { r.waved = true; return this.flat(side); } if (!(r.wave > 0)) r.waved = false;
    // They never drive through each other: the one behind is held back, and side by side they push apart.
    if (Math.abs(this.h - r.h) < 1.6 && Math.abs(ds) < long && Math.abs(dx) < wide) { const k = Math.min(1, dt * 9); if ((Math.abs(ds) > long * 0.5 || Math.abs(this.x) > 5.3) && ds > 0) { this.s -= (long - ds) * k; this.v = Math.min(this.v, r.v + 1); } else if (Math.abs(ds) <= long * 0.62) this.x = clamp(this.x + side * (wide - Math.abs(dx)) * k * 0.6, -6, 6); }
    if (this.hitT > 0 || Math.abs(ds) > long || Math.abs(dx) > wide || Math.abs(this.h - r.h) > 1.6) return; this.hitT = 0.4;
    if (r.strong && !this.strong) return this.safe > 0 ? 0 : this.flat(side); if (this.strong && !r.strong) return this.say('ram', { s: r.s, x: r.x, big: 1 });
    if (Math.abs(ds) > long * 0.62 && Math.abs(dx) < wide * 0.75) { if (ds > 0) { this.v = Math.max(6, Math.min(this.v * 0.94, r.v - 1.5)); this.say('ram', { s: r.s - 2, x: r.x }); } else { this.v += 3; this.vx += side * 2.5; this.shoved(side, r.v > this.v - 1); } return; }
    const push = r.vx * side, mine = -this.vx * side; this.vx = side * (5.5 + clamp(push, 0, 9) * 0.7); this.v *= 0.95; if (push > mine + 1.5) this.shoved(side, true); else this.say('ram', { s: r.s, x: (this.x + r.x) / 2 });
  }
  shoved(side, theirs) { this.say('shoved', { side: -side, s: this.s, x: this.x - side, theirs }); }
  flat(side) { this.spin = 0.95; this.safe = 2.2; this.v *= 0.5; this.vx += side * 6; this.say('flattened', { side: -side, s: this.s, x: this.x }); }
}
