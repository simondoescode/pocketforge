// The rules of the game, with no drawing and no sound, so a robot can play it by the hundred. Everything is placed on the road by three numbers:
// s (how far along), x (left or right of the middle) and h (how high above it).
import { Road, LANES, HALF, dice, placeAt, LONG } from './road.js';
import { TRICKY, TRICKS, ZONE, through, clearing, finale, rollOn, falls } from './tricks.js';
export const GEARS = [25, 31, 37, 44, 52, 60], NEED = [11, 17, 23, 29, 36], G = 20, STARS = [1, 4, 8, 14, 22], HITS = 3, TANK = 3, MPH = 2.237;
export const POWERS = { turbo: 2.6, metal: 8, magnet: 9, chord: 1.2, fix: 0 };
export const VIEW = 330;
// How long, wide and high things are. `hard`: driving into it hurts. `fixed`: it is heavy, so the car stops rather than it. `rolls`: it is traffic, and `pace` is how fast.
const rolls = (pace, l, w, h, points = 2) => ({ l, w, h, hard: 1, rolls: 1, pace, points });
export const KINDS = {
  car: rolls(15, 4.4, 2, 1.5, 1), van: rolls(13, 5.4, 2.2, 2.4, 1), lorry: rolls(12, 11, 2.5, 3.5), bus: rolls(11, 10.5, 2.5, 3.2), tanker: rolls(11, 10.8, 2.5, 3.3, 3), tipper: rolls(9, 7.6, 2.6, 3.2), logs: rolls(8.5, 10.4, 2.5, 3), mixer: rolls(8, 8, 2.6, 3.6), ramper: rolls(7, 12, 2.9, 3), tractor: rolls(5, 9.2, 2.5, 2.9),
  cop: { l: 4.4, w: 2, h: 1.6, hard: 1, points: 2 },
  barrel: { l: 1.2, w: 1.2, h: 1.5, hard: 1, points: 1 }, block: { l: 1.1, w: 3, h: 1.1, hard: 1, fixed: 1, points: 1 }, rock: { l: 2.6, w: 2.7, h: 2.3, hard: 1, fixed: 1, points: 1 }, roller: { l: 3.4, w: 3.4, h: 3.4, hard: 1, fixed: 1, points: 2 },
  cone: { l: 0.7, w: 0.7, h: 0.9 }, ramp: { l: 7, w: 3.3, h: 0 }, pad: { l: 6, w: 3, h: 0 }, coin: { l: 1.9, w: 2, h: 1.8 }, nitro: { l: 2.2, w: 2.6, h: 2.4 }, power: { l: 2.6, w: 3, h: 3 }, ...TRICKY,
};
// What there is on the road, and how much of it. Slow things are a third of the traffic.
const MIX = [['car', 44], ['van', 9], ['lorry', 8], ['bus', 7], ['tanker', 6], ['tipper', 7], ['logs', 6], ['mixer', 6], ['tractor', 7], ['ramper', 7]], LOOSE = new Set(['coin', 'nitro', 'power']);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Sim {
  // easy: "Just drive". Nothing ends the drive, and the road is quieter.
  // `mods`: levels 0 to 3 of the power parts from the garage.
  constructor({ seed = 1, easy = true, car = {}, mods = {}, plain = false } = {}) {
    this.R = dice(seed * 7 + 3); this.road = new Road(seed); this.road.plain = plain; this.easy = easy; const { engine = 0, tyres = 0, tank = 0, bumper = 0, magnet = 0 } = mods; this.speed = (car.speed || 1) * (1 + engine * 0.04); this.pull = (car.pull || 1) * (1 + engine * 0.12); this.grip = 1 + tyres * 0.12; this.burn = POWERS.turbo + tank * 0.5; this.soft = 1 - bumper * 0.2; this.draw = magnet ? 1.2 + magnet * 1.3 : 0; this.things = []; this.events = []; this.nextId = 1; this.road.reach(VIEW + 60);
    Object.assign(this, { t: 0, s: 12, x: 0, h: 0, v: 0, vx: 0, vh: 0, tx: 0, gear: 0, meter: 0, coins: 0, tank: 0, fast: 0, stars: 0, naughty: 0, good: 0, smashed: 0, closes: 0, hits: 0, safe: 0, spin: 0, pad: 0, over: false, power: {}, wave: 0, next: 95, count: 0, streak: 0, streakT: 0, lastPower: 0, lastTrick: -200, lastRamper: -200, slick: 0, boss: null, bosses: !plain, best: 0, place: placeAt(12) });
  }
  get heat() { return clamp(this.s / 7000, 0, 1); }
  get strong() { return this.power.turbo > 0 || this.power.metal > 0; }
  get size() { return this.power.metal > 0 ? 1.7 : 1; }
  say(e, o = {}) { this.events.push({ e, ...o }); }
  add(kind, s, x, o = {}) { const t = { id: this.nextId++, kind, s, x, v: 0, tx: x, gone: 0, ...KINDS[kind], tall: KINDS[kind].h, h: 0, ...o }; if (t.rolls) t.v = t.goal = t.cruise = t.pace * (0.9 + this.R() * 0.25); this.things.push(t); return t; }
  pick(l) { return l[Math.floor(this.R() * l.length)]; }
  lanes() { const l = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { const j = Math.floor(this.R() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }

  // A row of coins.
  row(s, x, n, h, dx) { for (let i = 0; i < n; i++) this.add('coin', s + i * 4, clamp(x + (dx ? dx(i) : 0), -HALF + 1, HALF - 1), { h: h ? h(i) : 0 }); }
  // Coins that dangle behind something slow, and keep up with it.
  trail(t) { for (let i = 0; i < 4; i++) this.add('coin', t.s - t.l / 2 - 5 - i * 3, t.x, { behind: t, gap: t.l / 2 + 5 + i * 3 }); }

  // Put the next few things on the road at s, and say how far on the ones after should be. One lane is always left open.
  lay(s) {
    const n = this.count++, R = this.R, hard = this.easy ? 0.25 : 0.35 + this.heat * 0.65, tag = this.road.tag(s), wild = tag || this.road.tag(s + 46), secs = (this.easy ? 1.75 : 1.3 - this.heat * 0.62), gap = Math.max(34, Math.max(this.v, GEARS[this.gear] * 0.8) * secs), [free, a, b, c] = this.lanes(), X = l => LANES[l];
    if (this.bosses && s % LONG > ZONE - 15 && s % LONG < LONG - 15) return clearing(this, s);
    if (wild) { if (tag === 'loop' || tag === 'near' || n % (tag === 'span' ? 3 : 2)) this.row(s, X(1 + Math.floor(R() * 2)), 8); else this.traffic(s, X(a)); return 36; }
    if (s - this.lastTrick > 330 && s % LONG > 50 && !this.road.tag(s + 60) && !this.road.tag(s + 95)) { this.lastTrick = s; return TRICKS[placeAt(s)](this, s); }
    if (!this.laying && s - this.lastRamper > 1500 && s > 260) {                                          // a lorry with a ramp on its back, two cars to fly over, and coins in the air
      this.lastRamper = s; const t = this.add('ramper', s, X(free), { look: Math.floor(R() * 1000) }); for (const at of [17, 26]) { const c = this.add('car', s + at, X(free), { look: Math.floor(R() * 1000) }); c.v = c.goal = c.cruise = t.cruise; }
      for (let i = 0; i < 7; i++) { const u = (i * 4.5 + 2) / 27; this.add('coin', s + 3 + i * 4.5, X(free), { behind: t, gap: -3 - i * 4.5, h: 2.6 + 12.5 * u - 10 * u * u }); } if (R() < 0.4 + hard * 0.5) this.traffic(s + 4, X(a)); return gap + this.v;
    }
    if (s - this.lastPower > (this.easy ? 330 : 600)) {
      this.lastPower = s; const l = ['metal', 'chord', 'magnet']; let p = this.hits && !this.easy && R() < 0.5 ? 'fix' : this.pick(l); this.powersLaid = p; this.add('power', s, X(free), { p, h: 0.2 }); this.row(s - 16, X(free), 3);
      if (p === 'chord' || p === 'metal') { for (const [i, l2] of [a, b, c, free].entries()) this.traffic(s + 62 + i * 17, X(l2)); if (R() < 0.6) for (const l2 of [a, b]) this.traffic(s + 135, X(l2)); return 175; }     // something to use it on
      return gap;
    }
    if (s - (this.lastNitro || -60) > (this.easy ? 230 : 420)) { this.lastNitro = s; this.add('nitro', s, X(free), { h: 0.1 }); this.traffic(s + 6, X(a)); if (R() < hard) this.traffic(s + 14, X(b)); return gap; }
    const roll = R(), place = placeAt(s), rocky = place === 'canyon' || place === 'alpine' || place === 'inferno' || place === 'snow';
    if (roll < 0.3) { const t = this.traffic(s, X(a)); if (t.cruise < 11 && R() < 0.6) this.trail(t); if (R() < hard + 0.25) this.traffic(s + 4 + R() * 8, X(b)); if (R() < hard * 0.6) this.traffic(s + R() * 14, X(c)); this.row(s - 8, X(free), 5); return gap; }
    if (roll < 0.45) { const k = rocky && R() < 0.6 ? 'rock' : 'block'; this.add(k, s, X(a)); if (R() < hard + 0.3) this.add(k, s, X(b)); if (R() < hard * 0.7) this.add(k, s, X(c)); if (k === 'block') for (const l of [a]) this.add('cone', s - 6, X(l) - 1), this.add('cone', s - 6, X(l) + 1); this.row(s - 8, X(free), 5); return gap; }
    if (roll < 0.55) { for (let i = 0; i < 3; i++) this.add('barrel', s + i * 1.5, X(a) + (i - 1) * 1.35); if (R() < hard) this.traffic(s + 7, X(b)); this.row(s - 4, X(free), 4); return gap; }
    if (roll < 0.8) {                                                         // a ramp, and something worth jumping over
      const far = Math.max(16, this.v * 0.42); this.add('ramp', s, X(free), { far: far - 2 }); this.row(s + 6, X(free), 6, i => 1.6 + 3.1 * Math.sin((i + 0.6) / 6.4 * Math.PI)); const l = [a, b, free], k = R() < 0.5 ? 'block' : 'barrel'; for (const q of l) this.add(k, s + far, X(q)); if (k === 'barrel') for (const q of l) this.add(k, s + far, X(q) + 1.4);
      return gap + far;
    }
    if (roll < 0.88) { this.add('pad', s, X(free)); this.add('pad', s + 16, X(free)); this.row(s + 24, X(free), 6); if (R() < hard + 0.3) this.traffic(s + 20, X(a)); return gap + 16; }
    if (roll < 0.94 && rocky) { this.add('roller', s, 0, { swing: R() * 6.3, x0: 0 }); this.row(s + 12, X(free), 5); return gap * 1.1; }
    this.row(s, X(1 + Math.floor(R() * 2)), 10, null, i => Math.sin(i * 0.55) * 3.2); return Math.max(gap, 44);
  }
  traffic(s, x) { let n = this.R() * 100, kind = 'car'; for (const [k, w] of MIX) if ((n -= w) < 0) { kind = k; break; } return this.add(kind, s, x, { look: Math.floor(this.R() * 1000) }); }

  // Wanted stars, for hitting traffic: the first hit gives the first star. They fade one at a time once you behave.
  wanted() { if (this.over) return; this.naughty++; this.good = 0; const n = STARS.filter(k => this.naughty >= k).length; if (n > this.stars) { if (!this.stars) { this.peak = this.wrecked = 0; this.sendCop = 0.8; this.nextBlock = 9; } this.stars = n; this.peak = Math.max(this.peak, n); this.say('star', { n }); } }
  // The police never catch you. They come up from behind, swing in beside the car and shove it, which costs a little speed and nothing else.
  police(dt) {
    if (!this.stars) return; this.good += dt; if (this.boss) this.sendCop = this.nextBlock = 3; const cops = this.things.filter(t => t.kind === 'cop' && !t.parked && !t.gone && !t.leaving), tag = this.road.tag(this.s);
    if (this.good > 5.5) { this.good = 3.5; this.stars--; this.naughty = this.stars ? STARS[this.stars - 1] : 0; this.say('fade', { n: this.stars }); if (!this.stars) { for (const t of cops) t.leaving = 1; const pay = this.peak * 5; this.coins += pay; this.say('away', { pay, stars: this.peak, wrecked: this.wrecked }); return; } }
    if (cops.length < Math.min(3, Math.ceil(this.stars / 1.7)) && (this.sendCop -= dt) < 0 && !tag) { const k = this.copNo = (this.copNo || 0) + 1; this.sendCop = 3.5; this.add('cop', this.s - 34, k % 2 ? 3.4 : -3.4, { v: this.v + 8, lane: k % 2 ? 1 : -1, look: k % 3, nudge: 3 + this.R() * 2 }); }
    if (this.stars >= 3 && (this.nextBlock -= dt) < 0 && !this.road.tag(this.next) && !this.road.tag(this.next + 30)) { this.nextBlock = 16; const [free, ...shut] = this.lanes(), s = this.next + 10; for (const l of shut.slice(0, this.easy ? 2 : 3)) this.add('cop', s, LANES[l], { parked: 1, w: 3.1, l: 3 }); this.row(s - 12, LANES[free], 7); this.next += 70; }
  }
  cop(t, dt) {
    const near = this.things.find(q => q !== t && !q.gone && q.hard && q.kind !== 'cop' && Math.abs(q.s - t.s) < (q.l + t.l) / 2 && Math.abs(q.x - t.x) < (q.w + t.w) / 2 - 0.3 || q.parked && !q.gone && Math.abs(q.s - t.s) < 3.5 && Math.abs(q.x - t.x) < 2.2);
    if (near && t.s > this.s - 7.5) { this.fling(t, 1, true); this.wrecked++; this.coins += 5; this.say('copped', { s: t.s, x: t.x }); return; }
    t.nudge -= dt; const ds = t.s - this.s, beside = t.nudge < 1.6 && !t.leaving, want = t.leaving ? -60 : beside ? 0.5 : -4.8 - (t.look % 2) * 1.8; t.v += clamp(this.v + clamp((want - ds) * 1.1, -14, 13) - t.v, -30 * dt, 26 * dt); t.v = Math.max(0, t.v); t.s += t.v * dt;
    // behind: a beat late into the lane you are in. Beside: next to you, then in.
    if (Math.abs(this.x + t.lane * 2.7) > 7.2) t.lane = -t.lane; const aim = this.x + t.lane * (beside && t.nudge < 0.35 ? 1.6 : 2.8), side = clamp((clamp(aim, -6, 6) - t.x) * (beside ? 3 : 2), -8, 8); t.x += side * dt; t.side = Math.abs(side) > 1 ? Math.sign(side) : 0;
    if (beside && Math.abs(ds) < 4 && Math.abs(t.x - this.x) < 2.15) { t.nudge = 5 + this.R() * 4; t.lane = -t.lane; if (this.strong) return this.fling(t, 1.1); if (this.safe <= 0 && !this.h) { this.v *= 1 - 0.14 * this.soft; this.vx += Math.sign(this.x - t.x || 1) * 7; this.say('nudge', { s: t.s, x: t.x, side: Math.sign(t.x - this.x) }); } } else if (t.nudge < -1.5) { t.nudge = 3 + this.R() * 3; t.lane = -t.lane; }
  }
  // Fire one bottle.
  boost() { if (this.over || this.tank < 1 || this.power.turbo > 0.4) return false; this.tank--; this.power.turbo = this.burn; this.full = 0; this.say('boost'); return true; }
  // input: go (a finger is down), tx (how far across the road the finger points) and boost (fire the nitro).
  step(dt, input) {
    if (this.over) return this.after(dt); this.t += dt; const P = this.power; for (const k in P) if (P[k] > 0 && (P[k] -= dt) <= 0) { P[k] = 0; this.say('end', { p: k }); if (k === 'turbo' || k === 'metal') this.safe = Math.max(this.safe, 1.2); }
    this.safe = Math.max(0, this.safe - dt); this.spin = Math.max(0, this.spin - dt); this.pad = Math.max(0, this.pad - dt); this.slick -= dt; this.riding = Math.max(0, (this.riding || 0) - dt); if ((this.streakT -= dt) <= 0) this.streak = 0; this.full = this.tank >= TANK ? (this.full || 0) + dt : 0; if (input.boost || this.easy && this.full > 1.5) { input.boost = false; this.boost(); }
    let top = GEARS[this.gear] * this.speed * (this.easy ? 0.86 : 1); if (P.turbo > 0) top = Math.max(top * 1.3, 46) + 6; else if (this.pad > 0) top *= 1.22; if (P.metal > 0) top = Math.max(top, 34);
    const go = input.go || P.turbo > 0; if (this.spin > 0.35) this.v += (Math.min(this.v, 9) - this.v) * Math.min(1, dt * 4); else if (go) this.v += this.v < top ? Math.min(top - this.v, (P.turbo > 0 ? 34 : (17 - 9 * this.v / top) * this.pull) * dt) : (top - this.v) * dt * 0.9; else this.v = Math.max(0, this.v - (6 + this.v * 0.25) * dt);
    // Steering: the car leans into it and settles, never faster than the tyres allow. Going sideways costs speed, a hard swing most of all.
    this.tx = clamp(input.tx ?? this.tx, -HALF + 1.1, HALF - 1.1); const g = this.grip, most = 3 + this.v * 0.27, want = clamp((this.tx - this.x) * 4 * g, -most, most) * (this.spin > 0.35 ? 0.2 : 1) * Math.min(1, this.v / 7), force = (46 + this.v * 0.6) * g * (this.slick > 0 ? 0.17 : 1); this.vx += clamp((want - this.vx) * 12, -force, force) * dt; this.x += this.vx * dt; if (Math.abs(this.x) > HALF - 1) { this.x = Math.sign(this.x) * (HALF - 1); this.vx = 0; }
    if (!this.h && this.slick <= 0) this.v = Math.max(Math.min(this.v, 8), this.v - this.vx * this.vx * (this.easy ? 0.07 : 0.1) / (g * g) * (P.turbo > 0 ? 0.4 : 1) * dt); this.fast = Math.max(this.fast, this.v);
    const from = this.s; this.s += this.v * dt;
    if (this.h > 0 || this.vh > 0) { this.vh -= G * dt; this.h += this.vh * dt; if (this.h <= 0) { this.say('land', { k: -this.vh / 10 }); this.h = this.vh = 0; } }
    // a hop over the top of a hill, when you are really moving
    else if (this.v > 40) { const A = this.road.sample(Math.floor(this.s / 2)), B = this.road.sample(Math.floor(this.s / 2) + 4); if (!A.tag && !B.tag && A.f[1] - B.f[1] > 0.028 && this.s - (this.hopAt || 0) > 120) { this.hopAt = this.s; this.vh = 5 + (this.v - 40) * 0.12; this.say('hop'); } }
    this.road.reach(this.s + VIEW + 90); while (this.next < this.s + VIEW) this.next += this.lay(this.next); this.road.drop(this.s - 70);
    const place = placeAt(this.s); if (place !== this.place) { this.place = place; this.say('place', { place, n: Math.floor(this.s / LONG) }); }
    const tag = this.road.tag(this.s), set = tag === 'loop' || tag === 'twist' || tag === 'span' ? tag : ''; if (set !== this.set) { if (set) this.say('set', { kind: set }); this.set = set; }
    this.police(dt); if (this.bosses) finale(this, dt); this.move(dt, from); return this;
  }
  move(dt, from) {
    const P = this.power, big = this.size, mine = { l: 4 * big, w: 1.9 * big };
    if (P.chord > 0) this.wave += 150 * dt;
    for (const t of this.things) {
      if (t.gone) { t.gone += dt; continue; }
      if (t.behind) { const b = t.behind; if (b.gone || t.caught) t.behind = null; else { t.s = b.s - t.gap; t.x += (b.x - t.x) * Math.min(1, dt * 3); } }
      if (t.rolls) { t.v += clamp(t.goal - t.v, -14 * dt, 5 * dt); t.s += t.v * dt; if ((t.think = (t.think ?? this.R() * 0.3) - dt) < 0) { t.think = 0.3; const x = t.tx; this.dodge(t); if (t.kind === 'ramper') t.tx = x; } const d = t.tx - t.x; t.x += clamp(d * 2, -3.4, 3.4) * dt; t.side = Math.abs(d) > 0.3 ? Math.sign(d) : 0; }
      if (t.kind === 'cop' && !t.parked) { this.cop(t, dt); if (t.gone || !this.strong) continue; }
      if (t.kind === 'roller') { const w = t.x; t.x = Math.sin(this.t * 0.75 + t.swing) * 5; t.roll = (t.roll || 0) + (t.x - w) / 1.7; }
      if (t.kind === 'ball') rollOn(this, t, dt); if (t.fall) falls(this, t, dt); if (t.zone) { through(this, t, t.s - this.s, dt, mine); continue; }
      const ds = t.s - this.s; if (ds > 120) continue;
      if (LOOSE.has(t.kind) && ds < 42 && ds > -6 && (P.magnet > 0 || t.caught || t.kind === 'coin' && this.draw && ds < 14 && Math.abs(t.x - this.x) < this.draw + 1.9)) { t.caught = true; const k = Math.min(1, dt * (5 + (42 - Math.max(0, ds)) * 0.2)); t.x += (this.x - t.x) * k; t.h += (this.h - t.h) * k; t.s += (this.s + 1 - t.s) * Math.min(1, dt * 3); }
      if (P.chord > 0 && t.hard && ds > 0 && ds < this.wave) { this.fling(t, 1.3); continue; }
      // `ds` now and the ds one step ago: nothing can be jumped over between two steps
      const reach = (t.l + mine.l) / 2, was = t.s - (t.v || 0) * dt - from; if (!(ds < reach && was > -reach && Math.abs(t.x - this.x) < (t.w + mine.w) / 2 - (t.hard ? 0.35 : 0))) { if (t.hard && t.rolls && !t.near && ds < -reach + 1 && ds > -reach - 4 && Math.abs(t.x - this.x) < (t.w + mine.w) / 2 + 0.75 && this.v > 24 && this.h < 1) { t.near = 1; this.closes++; this.collect(2); this.say('close', { side: Math.sign(t.x - this.x), kind: t.kind, look: t.look || 0 }); } continue; }
      if (t.kind === 'ramp') { if (this.h <= 0.3 && ds < 1.5) { t.gone = 1e-3; t.stay = 1; this.vh = clamp(G * t.far / Math.max(9, this.v), 8.5, 17); this.h = 0.1; this.say('jump'); } continue; }     // highest over what comes next
      if (t.kind === 'ramper' && this.climb(t, ds)) continue;
      if (t.bumped) continue; if (t.kind === 'pad') { if (this.h < 0.5) { t.gone = 1e-3; t.stay = 1; this.pad = 1.6; this.say('pad'); } continue; }
      if (this.h > t.h + t.tall || t.h > this.h + 2.2 * big) continue;
      if (t.kind === 'coin') { t.gone = 9; this.coins++; this.say('coin', { x: t.x, s: t.s, h: t.h }); this.collect(1); }
      else if (t.kind === 'nitro') { t.gone = 9; const spare = this.tank >= TANK; if (spare) this.coins += 5; else this.tank++; this.say('nitro', { x: t.x, s: t.s, spare }); }
      else if (t.kind === 'power') { t.gone = 9; this.take(t.p, t); }
      else if (t.kind === 'cone') this.fling(t, 0.8);
      else if (this.strong || this.safe > 0) { if (this.safe > 0 && !this.strong) { this.fling(t, 0.5, true); } else { this.fling(t, 1); } }
      else if (this.h > 0.3) { this.fling(t, 0.9); this.vh = 8.5; this.say('stomp'); }     // landing on something squashes it
      else if (t.fixed) this.bump(t, (t.w + mine.w) / 2 - Math.abs(t.x - this.x));
      else this.crash(t);
    }
    this.things = this.things.filter(t => t.s > this.s - 45 - (t.kind === 'cop' ? 15 : 0) && t.s < this.s + VIEW + 260 && !(t.gone > 4));
  }
  // Up the ramp on the back of a lorry and off over its cab. From behind it always works, however slow you are.
  climb(t, ds) {
    if (t.used) return true; if (!t.on && (ds < 2.5 || Math.abs(t.x - this.x) > 1.95 || this.h > 2.6)) return false; if (!t.on) { t.on = 1; this.say('climb', { s: t.s, x: t.x }); }
    this.v = Math.max(this.v, t.v + 17); if (!this.rival || Math.abs(this.rival.s - this.s) > 6) this.x += (t.x - this.x) * 0.2; this.h = Math.max(this.h, 0.05 + clamp((6 - ds) / 7, 0, 1) * 2.6); this.vh = 0.01; this.riding = 0.08; this.safe = Math.max(this.safe, 0.1); if (ds < -0.6) { t.used = 1; this.vh = 12.5; this.say('jump', { big: 1 }); } return true;
  }
  collect(n) { if (this.gear >= NEED.length) return; this.meter += n; if (this.meter >= NEED[this.gear]) { this.meter -= NEED[this.gear]; this.gear++; this.best = Math.max(this.best, this.gear); if (this.gear >= NEED.length) this.meter = 0; this.say('gear', { gear: this.gear }); } }
  take(p, t) {
    if (p === 'fix') this.hits = Math.max(0, this.hits - 1); else { this.power[p] = POWERS[p]; if (p === 'chord') this.wave = 0; } this.say('power', { p, x: t.x, s: t.s });
  }
  // Away it goes, spinning. Barrels blow up and take their neighbours with them.
  fling(t, k = 1, quiet) {
    if (!quiet && t.rolls) this.wanted();
    t.gone = 1e-3; const r = this.R, side = Math.sign(t.x - this.x) || (r() < 0.5 ? 1 : -1); t.fly = { v: this.v * 0.75 + 14 * k * r() + (t.v || 0) * 0.3, vx: side * (4 + r() * 9) * k, vh: (6 + r() * 7) * k, a: (r() - 0.5) * 9, b: (r() - 0.5) * 12, c: (r() - 0.5) * 9 };
    if (t.kind === 'ball' && !quiet) this.coins += 3; if (t.points && !quiet) { this.smashed += 1; this.streak++; this.streakT = 2.2; this.say('smash', { kind: t.kind, s: t.s, x: t.x, streak: this.streak, look: t.look }); } else this.say('knock', { kind: t.kind, s: t.s, x: t.x });
    if (t.kind === 'barrel') for (const q of this.things) if (q !== t && !q.gone && q.hard && Math.abs(q.s - t.s) < 7 && Math.abs(q.x - t.x) < 4) this.fling(q, 1.1, quiet);
  }
  // Something heavy. Clip its corner and the car scrapes past; hit it square on and the car all but stops, and shoves it aside.
  bump(t, deep) {
    const side = Math.sign(this.x - t.x) || 1; this.streak = 0; if (this.boss) this.boss.clean = false;
    if (deep < 0.95) { t.bumped = 1; this.v *= 1 - 0.32 * this.soft; this.vx = side * 5; this.say('scrape', { kind: t.kind, s: t.s, x: t.x, side: -side }); return; }
    this.v = Math.max(3, this.v * (1 - 0.88 * this.soft)); this.vx = side * 3; this.safe = 1.7; this.pad = 0; this.fling(t, 0.45, true); this.meter = this.easy ? this.meter : Math.floor(this.meter / 2); this.hits = this.easy ? 0 : this.hits + 1; this.say('thud', { kind: t.kind, hits: this.hits, s: t.s, x: t.x }); this.wreck();
  }
  crash(t) {
    if (t.rolls) this.wanted(); if (this.boss) this.boss.clean = false; this.safe = 2.4; this.spin = 0.95; this.v *= 1 - 0.55 * this.soft; this.vx += -Math.sign(t.x - this.x || 1) * 5; this.streak = 0; this.fling(t, 0.7, true); this.meter = this.easy ? Math.floor(this.meter / 2) : 0; if (this.gear > 0) { this.gear--; } this.hits = this.easy ? 0 : this.hits + 1;
    this.say('crash', { kind: t.kind, hits: this.hits, s: t.s, x: t.x }); this.wreck();
  }
  wreck() { if (this.hits < HITS) return; this.over = true; this.overT = 0; this.vh = 9; this.say('wreck'); }
  // After the last hit the car tumbles on for a moment.
  after(dt) { this.overT += dt; this.v = Math.max(0, this.v - 14 * dt); this.s += this.v * dt; this.vh -= G * dt; this.h += this.vh * dt; if (this.h < 0) { this.h = 0; this.vh = this.vh < -4 ? -this.vh * 0.4 : 0; } for (const t of this.things) if (t.gone) t.gone += dt; else if (t.v) t.s += t.v * dt; return this; }
  // Other drivers pull out round whatever is slower than they are. When they can't, they queue behind it.
  dodge(t) {
    const ahead = x => { let near = null, room = 60; for (const q of this.things) if (q !== t && !q.gone && q.hard && q.s > t.s && Math.abs((q.rolls ? q.tx : q.x) - x) < 2.3) { const gap = q.s - t.s - (q.l + t.l) / 2; if (gap < room) { room = gap; near = q; } } return [near, room]; };
    const [q, room] = ahead(t.tx); t.goal = t.cruise; if (!q || (q.cruise || 0) > t.cruise - 0.5 && room > 9) return;
    const clear = x => !this.things.some(o => o !== t && !o.gone && o.hard && Math.abs((o.rolls ? o.tx : o.x) - x) < 2.3 && Math.abs(o.s - t.s) < (o.l + t.l) / 2 + 7) && !(Math.abs(this.x - x) < 2.6 && this.s < t.s + 6 && t.s - this.s < 14 + Math.max(0, this.v - t.v) * 1.5);     // nor straight in front of the player
    if (room < 45 && Math.abs(t.x - t.tx) < 0.4) { const l = LANES.filter(x => Math.abs(x - t.tx) > 1 && Math.abs(x - t.tx) < 4 && clear(x)).map(x => [ahead(x)[1], x]).filter(([r]) => r > room + 12).sort((a, b) => b[0] - a[0]); if (l.length) { t.tx = l[0][1]; return; } }
    const v = q.v || 0; if (room < 16) t.goal = Math.min(t.cruise, room < 4 ? v * 0.8 : v + (room - 4) * 0.4);
  }
}
Sim.prototype.dt = 1 / 120;

// A robot that drives. `skill` 1 looks well ahead; lower ones forget to look now and then.
export function robot(sim, skill = 1) {
  let lane = 1, wait = 0; const r = dice(99);
  return dt => {
    if ((wait -= dt) <= 0) {
      wait = 0.12; if (r() < skill) { const v = Math.max(8, sim.v); let best = -1e9, pick = lane;
        LANES.forEach((x, i) => { let k = -Math.abs(x - sim.x) * 0.25; const hop = sim.things.find(t => t.kind === 'ramp' && !t.gone && t.x === x && t.s > sim.s - 4 && t.s < sim.s + v * 2), from = Math.min(x, sim.x) - 1.6, to = Math.max(x, sim.x) + 1.6, cross = Math.abs(x - sim.x) / (3 + v * 0.27) + 0.45;
          for (const t of sim.things) { if (t.gone) continue; const ds = t.s - sim.s, time = (ds - 4 - t.l / 2) / Math.max(4, v - (t.v || 0)); if (ds < -7 || time > 2.6 || hop && t.hard && t.s > hop.s && t.s < hop.s + v * 0.85) continue; const here = Math.abs(t.x - x) < (t.w + 1.9) / 2 + 0.15 || t.rolls && Math.abs(t.tx - x) < 1 || t.kind === 'roller' && Math.abs(t.x - x) < 4, up = t.kind === 'ramper' && here && Math.abs(t.x - x) < 1.2, way = t.x > from && t.x < to && time < cross; if (up) k += 9; else if (t.hard && !sim.strong && (here || way) && !sim.things.some(q => q.kind === 'ramper' && !q.gone && !q.used && q.x === t.x && q.s < t.s && q.s > sim.s && t.s - q.s < 32)) k -= 40 / (0.4 + Math.max(0, time)); if (here && t.kind === 'coin') k += 1; if (here && (t.kind === 'power' || t.kind === 'ramp' || t.kind === 'nitro')) k += 9; }
          if (k > best) { best = k; pick = i; } }); lane = pick; } }
    return { go: true, tx: LANES[lane], boost: sim.tank > 1 };
  };
}
