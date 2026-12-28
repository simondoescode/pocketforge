// The rules of the game, with no drawing and no sound, so a robot can play it by the hundred. Everything is placed on the road by three numbers:
// s (how far along), x (left or right of the middle) and h (how high above it).
import { Road, LANES, HALF, dice, placeAt, LONG } from './road.js';
export const GEARS = [25, 31, 37, 44, 52, 60], NEED = [18, 26, 34, 42, 50], G = 20, HITS = 3;
export const POWERS = { turbo: 5, metal: 8, magnet: 9, chord: 1.2, fix: 0 };
export const VIEW = 330;
// How long, wide and high things are. `hard`: driving into it hurts. `rolls`: it is traffic.
export const KINDS = {
  car: { l: 4.4, w: 2, h: 1.5, hard: 1, rolls: 1, points: 1 }, van: { l: 5.4, w: 2.2, h: 2.4, hard: 1, rolls: 1, points: 1 }, lorry: { l: 11, w: 2.5, h: 3.5, hard: 1, rolls: 1, points: 2 }, bus: { l: 10.5, w: 2.5, h: 3.2, hard: 1, rolls: 1, points: 2 },
  barrel: { l: 1.2, w: 1.2, h: 1.5, hard: 1, points: 1 }, block: { l: 1.1, w: 3, h: 1.1, hard: 1, points: 1 }, rock: { l: 2.6, w: 2.7, h: 2.3, hard: 1, points: 1 }, roller: { l: 3.4, w: 3.4, h: 3.4, hard: 1, points: 2 },
  cone: { l: 0.7, w: 0.7, h: 0.9 }, ramp: { l: 7, w: 3.3, h: 0 }, pad: { l: 6, w: 3, h: 0 }, gum: { l: 1.9, w: 1.9, h: 1.7 }, power: { l: 2.6, w: 3, h: 3 },
};
const TRAFFIC = 14, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Sim {
  // easy: "Just drive". Nothing ends the drive, and the road is quieter.
  constructor({ seed = 1, easy = true, car = {} } = {}) {
    this.R = dice(seed * 7 + 3); this.road = new Road(seed); this.easy = easy; this.speed = car.speed || 1; this.pull = car.pull || 1; this.things = []; this.events = []; this.nextId = 1; this.road.reach(VIEW + 60);
    Object.assign(this, { t: 0, s: 12, x: 0, h: 0, v: 0, vx: 0, vh: 0, tx: 0, gear: 0, meter: 0, gums: 0, smashed: 0, closes: 0, hits: 0, safe: 0, spin: 0, pad: 0, over: false, power: {}, wave: 0, next: 95, count: 0, streak: 0, streakT: 0, lastPower: 0, best: 0, place: placeAt(12) });
  }
  get heat() { return clamp(this.s / 9000, 0, 1); }
  get strong() { return this.power.turbo > 0 || this.power.metal > 0; }
  get size() { return this.power.metal > 0 ? 1.7 : 1; }
  say(e, o = {}) { this.events.push({ e, ...o }); }
  add(kind, s, x, o = {}) { const t = { id: this.nextId++, kind, s, x, v: 0, tx: x, gone: 0, ...KINDS[kind], tall: KINDS[kind].h, h: 0, ...o }; if (t.rolls) t.v = TRAFFIC; this.things.push(t); return t; }
  pick(l) { return l[Math.floor(this.R() * l.length)]; }
  lanes() { const l = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { const j = Math.floor(this.R() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
  gums4(s, x, n, h = () => 0, dx = () => 0) { for (let i = 0; i < n; i++) this.add('gum', s + i * 4, clamp(x + dx(i), -HALF + 1, HALF - 1), { h: h(i), c: this.count % 6 }); }

  // Put the next few things on the road at s, and say how far on the ones after should be. One lane is always left open.
  lay(s) {
    const n = this.count++, R = this.R, hard = this.easy ? 0.25 : 0.3 + this.heat * 0.7, tag = this.road.tag(s), wild = tag || this.road.tag(s + 46), secs = (this.easy ? 1.75 : 1.5 - this.heat * 0.5), gap = Math.max(34, Math.max(this.v, GEARS[this.gear] * 0.8) * secs), [free, a, b, c] = this.lanes(), X = l => LANES[l];
    if (wild) { if (tag === 'loop' || tag === 'near' || n % 2) this.gums4(s, X(1 + Math.floor(R() * 2)), 8); else this.traffic(s, X(a)); return 36; }
    if (s - this.lastPower > (this.easy ? 300 : 340)) {
      this.lastPower = s; const l = ['turbo', 'metal', 'chord', 'magnet']; let p = this.hits && !this.easy && R() < 0.5 ? 'fix' : this.powersLaid === undefined ? 'turbo' : this.pick(l); this.powersLaid = p; this.add('power', s, X(free), { p, h: 0.2 }); this.gums4(s - 16, X(free), 3);
      if (p === 'chord' || p === 'metal' || p === 'turbo') { for (const [i, l2] of [a, b, c, free].entries()) this.traffic(s + 62 + i * 17, X(l2)); if (R() < 0.6) for (const l2 of [a, b]) this.traffic(s + 135, X(l2)); return 175; }     // something to use it on
      return gap;
    }
    const roll = R(), place = placeAt(s), rocky = place === 'canyon' || place === 'alpine' || place === 'inferno' || place === 'snow';
    if (roll < 0.36) { this.traffic(s, X(a)); if (R() < hard + 0.25) this.traffic(s + 4 + R() * 8, X(b)); if (R() < hard * 0.6) this.traffic(s + R() * 14, X(c)); this.gums4(s - 8, X(free), 5); return gap; }
    if (roll < 0.52) { const k = rocky && R() < 0.6 ? 'rock' : 'block'; this.add(k, s, X(a)); if (R() < hard + 0.3) this.add(k, s, X(b)); if (R() < hard * 0.7) this.add(k, s, X(c)); if (k === 'block') for (const l of [a]) this.add('cone', s - 6, X(l) - 1), this.add('cone', s - 6, X(l) + 1); this.gums4(s - 8, X(free), 5); return gap; }
    if (roll < 0.64) { for (let i = 0; i < 3; i++) this.add('barrel', s + i * 1.5, X(a) + (i - 1) * 1.35); if (R() < hard) this.traffic(s + 7, X(b)); this.gums4(s - 4, X(free), 4); return gap; }
    if (roll < 0.8) {                                                         // a ramp, and something worth jumping over
      const far = Math.max(16, this.v * 0.42); this.add('ramp', s, X(free), { far: far - 2 }); this.gums4(s + 6, X(free), 6, i => 1.6 + 3.1 * Math.sin((i + 0.6) / 6.4 * Math.PI)); const l = [a, b, free], k = R() < 0.5 ? 'block' : 'barrel'; for (const q of l) this.add(k, s + far, X(q)); if (k === 'barrel') for (const q of l) this.add(k, s + far, X(q) + 1.4);
      return gap + far;
    }
    if (roll < 0.88) { this.add('pad', s, X(free)); this.add('pad', s + 16, X(free)); this.gums4(s + 24, X(free), 6); if (R() < hard + 0.3) this.traffic(s + 20, X(a)); return gap + 16; }
    if (roll < 0.94 && rocky) { this.add('roller', s, 0, { swing: R() * 6.3, x0: 0 }); this.gums4(s + 12, X(free), 5); return gap * 1.1; }
    this.gums4(s, X(1 + Math.floor(R() * 2)), 10, () => 0, i => Math.sin(i * 0.55) * 3.2); return Math.max(gap, 44);
  }
  traffic(s, x) { const r = this.R(), kind = r < 0.6 ? 'car' : r < 0.74 ? 'van' : r < 0.88 ? 'lorry' : 'bus'; return this.add(kind, s, x, { look: Math.floor(this.R() * 1000) }); }

  // input: go (a finger is down) and tx (how far across the road the finger points).
  step(dt, input) {
    if (this.over) return this.after(dt); this.t += dt; const P = this.power; for (const k in P) if (P[k] > 0 && (P[k] -= dt) <= 0) { P[k] = 0; this.say('end', { p: k }); if (k === 'turbo' || k === 'metal') this.safe = Math.max(this.safe, 1.2); }
    this.safe = Math.max(0, this.safe - dt); this.spin = Math.max(0, this.spin - dt); this.pad = Math.max(0, this.pad - dt); if ((this.streakT -= dt) <= 0) this.streak = 0;
    let top = GEARS[this.gear] * this.speed * (this.easy ? 0.86 : 1); if (P.turbo > 0) top = Math.max(top * 1.3, 46) + 6; else if (this.pad > 0) top *= 1.22; if (P.metal > 0) top = Math.max(top, 34);
    const go = input.go || P.turbo > 0; if (this.spin > 0.35) this.v += (Math.min(this.v, 9) - this.v) * Math.min(1, dt * 4); else if (go) this.v += this.v < top ? Math.min(top - this.v, (P.turbo > 0 ? 34 : (17 - 9 * this.v / top) * this.pull) * dt) : (top - this.v) * dt * 0.9; else this.v = Math.max(0, this.v - (6 + this.v * 0.25) * dt);
    this.tx = clamp(input.tx ?? this.tx, -HALF + 1.1, HALF - 1.1); const most = 3 + this.v * 0.42, want = clamp((this.tx - this.x) * 7.5, -most, most) * (this.spin > 0.35 ? 0.2 : 1) * Math.min(1, this.v / 7); this.vx += (want - this.vx) * Math.min(1, dt * 13); this.x += this.vx * dt; if (Math.abs(this.x) > HALF - 1) { this.x = Math.sign(this.x) * (HALF - 1); this.vx = 0; }
    const from = this.s; this.s += this.v * dt;
    if (this.h > 0 || this.vh > 0) { this.vh -= G * dt; this.h += this.vh * dt; if (this.h <= 0) { this.say('land', { k: -this.vh / 10 }); this.h = this.vh = 0; } }
    // a hop over the top of a hill, when you are really moving
    else if (this.v > 40) { const A = this.road.sample(Math.floor(this.s / 2)), B = this.road.sample(Math.floor(this.s / 2) + 4); if (!A.tag && !B.tag && A.f[1] - B.f[1] > 0.028 && this.s - (this.hopAt || 0) > 120) { this.hopAt = this.s; this.vh = 5 + (this.v - 40) * 0.12; this.say('hop'); } }
    this.road.reach(this.s + VIEW + 90); while (this.next < this.s + VIEW) this.next += this.lay(this.next); this.road.drop(this.s - 70);
    const place = placeAt(this.s); if (place !== this.place) { this.place = place; this.say('place', { place, n: Math.floor(this.s / LONG) }); }
    const tag = this.road.tag(this.s), set = tag === 'loop' || tag === 'twist' ? tag : ''; if (set !== this.set) { if (set) this.say('set', { kind: set }); this.set = set; }
    this.move(dt, from); return this;
  }
  move(dt, from) {
    const P = this.power, big = this.size, mine = { l: 4 * big, w: 1.9 * big };
    if (P.chord > 0) this.wave += 150 * dt;
    for (const t of this.things) {
      if (t.gone) { t.gone += dt; continue; }
      if (t.v) { t.s += t.v * dt; if ((t.think = (t.think || 0) - dt) < 0) { t.think = 0.3; this.dodge(t); } const d = t.tx - t.x; t.x += clamp(d * 2, -3.4, 3.4) * dt; t.side = Math.abs(d) > 0.3 ? Math.sign(d) : 0; }
      if (t.kind === 'roller') { const w = t.x; t.x = Math.sin(this.t * 0.75 + t.swing) * 5; t.roll = (t.roll || 0) + (t.x - w) / 1.7; }
      const ds = t.s - this.s; if (ds > 120) continue;
      if ((t.kind === 'gum' || t.kind === 'power') && (P.magnet > 0 || t.caught) && ds < 42 && ds > -6) { t.caught = true; const k = Math.min(1, dt * (5 + (42 - Math.max(0, ds)) * 0.2)); t.x += (this.x - t.x) * k; t.h += (this.h - t.h) * k; t.s += (this.s + 1 - t.s) * Math.min(1, dt * 3); }
      if (P.chord > 0 && t.hard && ds > 0 && ds < this.wave) { this.fling(t, 1.3); continue; }
      // `ds` now and the ds one step ago: nothing can be jumped over between two steps
      const reach = (t.l + mine.l) / 2, was = t.s - (t.v || 0) * dt - from; if (!(ds < reach && was > -reach && Math.abs(t.x - this.x) < (t.w + mine.w) / 2 - (t.hard ? 0.35 : 0))) { if (t.hard && t.rolls && !t.near && ds < -reach + 1 && ds > -reach - 4 && Math.abs(t.x - this.x) < (t.w + mine.w) / 2 + 0.75 && this.v > 24 && this.h < 1) { t.near = 1; this.closes++; this.collect(2); this.say('close', { side: Math.sign(t.x - this.x) }); } continue; }
      if (t.kind === 'ramp') { if (this.h <= 0.3 && ds < 1.5) { t.gone = 1e-3; t.stay = 1; this.vh = clamp(G * t.far / Math.max(9, this.v), 8.5, 17); this.h = 0.1; this.say('jump'); } continue; }     // highest over what comes next
      if (t.kind === 'pad') { if (this.h < 0.5) { t.gone = 1e-3; t.stay = 1; this.pad = 1.6; this.say('pad'); } continue; }
      if (this.h > t.h + t.tall || t.h > this.h + 2.2 * big) continue;
      if (t.kind === 'gum') { t.gone = 9; this.gums++; this.say('gum', { c: t.c, x: t.x, s: t.s, h: t.h }); this.collect(1); }
      else if (t.kind === 'power') { t.gone = 9; this.take(t.p, t); }
      else if (t.kind === 'cone') this.fling(t, 0.8);
      else if (this.strong || this.safe > 0) { if (this.safe > 0 && !this.strong) { this.fling(t, 0.5, true); } else { this.fling(t, 1); } }
      else if (this.h > 0.3) { this.fling(t, 0.9); this.vh = 8.5; this.say('stomp'); }     // landing on something squashes it
      else this.crash(t);
    }
    this.things = this.things.filter(t => t.s > this.s - 45 && t.s < this.s + VIEW + 260 && !(t.gone > 4));
  }
  collect(n) { if (this.gear >= NEED.length) return; this.meter += n; if (this.meter >= NEED[this.gear]) { this.meter -= NEED[this.gear]; this.gear++; this.best = Math.max(this.best, this.gear); if (this.gear >= NEED.length) this.meter = 0; this.say('gear', { gear: this.gear }); } }
  take(p, t) {
    if (p === 'fix') this.hits = Math.max(0, this.hits - 1); else { this.power[p] = POWERS[p]; if (p === 'chord') this.wave = 0; } this.say('power', { p, x: t.x, s: t.s });
  }
  // Away it goes, spinning. Barrels blow up and take their neighbours with them.
  fling(t, k = 1, quiet) {
    t.gone = 1e-3; const r = this.R, side = Math.sign(t.x - this.x) || (r() < 0.5 ? 1 : -1); t.fly = { v: this.v * 0.75 + 14 * k * r() + (t.v || 0) * 0.3, vx: side * (4 + r() * 9) * k, vh: (6 + r() * 7) * k, a: (r() - 0.5) * 9, b: (r() - 0.5) * 12, c: (r() - 0.5) * 9 };
    if (t.points && !quiet) { this.smashed += 1; this.streak++; this.streakT = 2.2; this.say('smash', { kind: t.kind, s: t.s, x: t.x, streak: this.streak, look: t.look }); } else this.say('knock', { kind: t.kind, s: t.s, x: t.x });
    if (t.kind === 'barrel') for (const q of this.things) if (q !== t && !q.gone && q.hard && Math.abs(q.s - t.s) < 7 && Math.abs(q.x - t.x) < 4) this.fling(q, 1.1, quiet);
  }
  crash(t) {
    this.safe = 2.4; this.spin = 0.95; this.v *= 0.45; this.vx += -Math.sign(t.x - this.x || 1) * 5; this.streak = 0; this.fling(t, 0.7, true); this.meter = this.easy ? Math.floor(this.meter / 2) : 0; if (this.gear > 0) { this.gear--; } this.hits = this.easy ? 0 : this.hits + 1;
    this.say('crash', { kind: t.kind, hits: this.hits, s: t.s, x: t.x }); if (this.hits >= HITS) { this.over = true; this.overT = 0; this.vh = 9; this.say('wreck'); }
  }
  // After the last hit the car tumbles on for a moment.
  after(dt) { this.overT += dt; this.v = Math.max(0, this.v - 14 * dt); this.s += this.v * dt; this.vh -= G * dt; this.h += this.vh * dt; if (this.h < 0) { this.h = 0; this.vh = this.vh < -4 ? -this.vh * 0.4 : 0; } for (const t of this.things) if (t.gone) t.gone += dt; else if (t.v) t.s += t.v * dt; return this; }
  // Other drivers change lane for something in the road ahead.
  dodge(t) {
    const busy = (x, lo, hi) => this.things.some(q => q !== t && !q.gone && q.hard && Math.abs((q.rolls ? q.tx : q.x) - x) < 2 && q.s - t.s > lo && q.s - t.s < hi + (q.rolls ? 0 : 0));
    if (!this.things.some(q => q.hard && !q.rolls && !q.gone && Math.abs(q.x - t.tx) < 2.4 && q.s > t.s && q.s - t.s < 48)) return;
    const l = LANES.map((x, i) => [x, i]).filter(([x]) => Math.abs(x - t.tx) > 1 && Math.abs(x - t.tx) < 4 && !busy(x, -12, 50)); if (l.length) t.tx = l[0][0]; else if (!busy(t.tx, 0, 20)) return; else t.v = Math.max(6, t.v - 3);
  }
}
Sim.prototype.dt = 1 / 120;

// A robot that drives. `skill` 1 looks well ahead; lower ones forget to look now and then.
export function robot(sim, skill = 1) {
  let lane = 1, wait = 0; const r = dice(99);
  return dt => {
    if ((wait -= dt) <= 0) {
      wait = 0.12; if (r() < skill) { const v = Math.max(8, sim.v); let best = -1e9, pick = lane;
        LANES.forEach((x, i) => { let k = -Math.abs(x - sim.x) * 0.25; const hop = sim.things.find(t => t.kind === 'ramp' && !t.gone && t.x === x && t.s > sim.s - 4 && t.s < sim.s + v * 2), from = Math.min(x, sim.x) - 1.6, to = Math.max(x, sim.x) + 1.6, cross = Math.abs(x - sim.x) / (3 + v * 0.42) + 0.25;
          for (const t of sim.things) { if (t.gone) continue; const ds = t.s - sim.s, time = (ds - 4 - t.l / 2) / Math.max(4, v - (t.v || 0)); if (ds < -7 || time > 2.6 || hop && t.hard && t.s > hop.s && t.s < hop.s + v * 0.85) continue; const here = Math.abs(t.x - x) < (t.w + 1.9) / 2 + 0.15 || t.rolls && Math.abs(t.tx - x) < 1 || t.kind === 'roller' && Math.abs(t.x - x) < 4, way = t.x > from && t.x < to && time < cross; if (t.hard && !sim.strong && (here || way)) k -= 40 / (0.4 + Math.max(0, time)); if (here && t.kind === 'gum') k += 0.8; if (here && (t.kind === 'power' || t.kind === 'ramp')) k += 9; }
          if (k > best) { best = k; pick = i; } }); lane = pick; } }
    return { go: true, tx: LANES[lane] };
  };
}
