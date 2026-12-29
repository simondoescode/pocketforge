// One round of Peck and Cover. Nothing here touches the screen, so scripts can play it by the hundred (sources/peck-and-cover/robot.mjs).
// Time moves in ticks of a twelfth of a second, so every phone agrees on where the birds go. In between, at() glides from the last
// tick to this one. The picture and the shots both use at(), so what you see is what you hit.
import { TICK, AT, COVER, ROOF, SOLID, ground, camera, EYE } from './land.js';

export const LOAD = 8, OPEN = 0.45, EACH = 0.16, SHUT = 0.5, LENGTH = 90, SHOW = 30, GOLD = 5;
export const WORTH = { strutter: 5, flapper: 10, nosy: 10, peeker: 15, flyer: 25, balloon: 50, hidden: 50, dog: -25, ghost: 25 };
export const SECRETS = ['windmill', 'tractor', 'tower', 'scarecrow', 'line'];
export const STARS = [250, 600, 1200];
const SIZE = { strutter: 1.15, flapper: 1.3, peeker: 1.1, flyer: 2.3, dog: 1.1, hidden: 1.1 };

export function dice(seed) {
  let a = seed >>> 0;
  const r = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  r.in = (lo, hi) => lo + r() * (hi - lo); r.pick = l => l[Math.floor(r() * l.length)]; r.side = () => r() < 0.5 ? -1 : 1;
  return r;
}

// Everything that will turn up, decided before the round starts. Two players with one seed meet the same birds.
function timetable(seed) {
  const r = dice(seed), list = [], add = (t, kind, more = {}) => list.push({ t, kind, dir: r.side(), k: r(), k2: r(), look: Math.floor(r() * 5), ...more });
  const every = (from, to, gap, fn) => { for (let t = from + r() * gap * 0.5; t < to; t += gap * r.in(0.7, 1.3)) fn(t); };
  every(0.3, 20, 1.9, t => add(t, 'strutter')); every(20, 73, 3.1, t => add(t, 'strutter'));
  every(2, 20, 2.3, t => add(t, 'flapper')); every(20, 73, 2.2, t => add(t, 'flapper'));
  let last = -1; every(17, 74, 1.9, t => { let c; do c = Math.floor(r() * COVER.length); while (c === last); last = c; add(t, 'peeker', { cover: c }); });
  every(9, 48, 6, t => add(t, 'flyer')); every(48, 74, 2.6, t => add(t, 'flyer'));
  add(r.in(24, 28), 'dog'); add(r.in(42, 46), 'dog'); add(r.in(62, 66), 'dog');
  add(r.in(33, 38), 'nosy'); add(r.in(66, 71), 'nosy');
  add(52, 'balloon');
  for (let i = 0; i < 9; i++) add(75 + i * 0.55, 'strutter', { from: 'barn', dir: i % 2 ? 1 : -1 });
  for (let i = 0; i < 10; i++) add(75.4 + i * 0.8, 'flapper', { from: 'barn', dir: i % 2 ? -1 : 1 });
  every(76, 87, 1.5, t => add(t, 'flyer')); every(77, 87, 1.3, t => add(t, 'peeker', { cover: Math.floor(r() * COVER.length) }));
  return list.sort((a, b) => a.t - b.t);
}
function showTimetable(seed) {
  const r = dice(seed ^ 0x5bd1e995), list = [], add = (t, kind, more = {}) => list.push({ t, kind, dir: r.side(), k: r(), k2: r(), look: Math.floor(r() * 5), ...more });
  let i = 0; for (let t = 1.5; t < SHOW - 1.5; t += i < 14 ? 1.15 : 0.8) { const c = (i * 5 + Math.floor(r() * 2)) % 6; add(t, 'peeker', { roof: c }); if (i % 4 === 3) add(t + 0.1, 'peeker', { roof: 5 - c === c ? (c + 1) % 6 : 5 - c }); if (i % 3 === 2) add(t + 0.4, 'flapper', { near: true }); i++; }
  return list.sort((a, b) => a.t - b.t);
}

export class Round {
  constructor(seed, { mode = 'play', attract = false } = {}) {
    this.seed = seed; this.mode = mode; this.attract = attract;
    this.n = 0; this.carry = 0; this.pan = 0; this.live = []; this.ids = 0; this.list = timetable(seed); this.next = 0; this.extra = [];
    this.score = 0; this.corks = LOAD; this.reloading = 0; this.fill = { n: 0, long: 1, fed: 0 }; this.streak = 0; this.best = 0; this.shots = 0; this.hits = 0; this.tally = {};
    this.sails = [true, true, true, true]; this.sail = this.sailWas = 0; this.spin = 0.055; this.pegs = [true, true]; this.sheet = 'line'; this.crow = 0; this.wet = false; this.backfire = 0; this.bellAt = -99;
    this.found = []; this.show = false; this.over = false; this.news = [];
  }
  get t() { return this.n * TICK; }
  get part() { return Math.min(1, Math.max(0, this.carry / TICK)); }   // how far between the last tick and this one
  get now() { return this.n - 1 + this.part; }                          // the same clock in ticks, running smoothly
  get turned() { return this.sailWas + (this.sail - this.sailWas) * this.part; }
  at(b) { const f = this.part, g = (a, z) => a + (z - a) * f; return { x: g(b.px, b.x), y: g(b.py, b.y), z: g(b.pz, b.z), lift: g(b.pl, b.lift), sway: g(b.ps, b.sway) }; }
  get length() { return this.show ? SHOW : LENGTH; }
  get left() { return Math.max(0, this.length - this.t - this.carry); }
  get gold() { return this.streak >= GOLD; }
  say(type, more = {}) { this.news.push({ type, ...more }); }
  take() { const n = this.news; this.news = []; return n; }

  // Moves on by real seconds. Birds only move on whole ticks; reloading and the clock run smoothly.
  step(dt) {
    if (this.over) return 0;
    if (this.reloading > 0) this.feed(dt);
    this.carry += dt; let ticks = 0;
    while (this.carry >= TICK && !this.over) { this.carry -= TICK; this.tick(); ticks++; }
    return ticks;
  }
  tick() {
    this.n++;
    const t = this.t;
    while (this.next < this.list.length && this.list[this.next].t <= t) this.arrive(this.list[this.next++]);
    for (let i = this.extra.length; i--;) if (this.extra[i].t <= t) this.arrive(this.extra.splice(i, 1)[0]);
    if (!this.show && this.n === Math.round(75 / TICK)) { this.bellAt = this.n; this.say('rush'); }
    this.sailWas = this.sail; this.sail += this.spin; if (this.backfire) this.backfire--;
    for (const b of this.live) { b.px = b.x; b.py = b.y; b.pz = b.z; b.pl = b.lift; b.ps = b.sway; this.move(b); }
    this.live = this.live.filter(b => !b.gone);
    if (t >= this.length) this.finish();
  }
  finish() {
    if (this.attract) { this.n = 0; this.next = 0; this.live = []; return; }
    if (!this.show && this.found.length === SECRETS.length && this.mode !== 'duel') {
      this.show = true; this.n = 0; this.carry = 0; this.next = 0; this.list = showTimetable(this.seed); this.extra = []; this.live = []; this.corks = LOAD; this.reloading = 0; this.say('show'); return;
    }
    this.over = true; this.say('over');
  }

  arrive(e) {
    const { kind, dir, k, k2, look } = e, b = { id: ++this.ids, kind, dir, look, k, age: 0, state: 'on', st: 0, lift: 0, sway: 0, s: SIZE[kind] || 1, cy: 0.62, r: 0.56, hp: 1, phase: Math.floor(k * 12) };
    if (this.attract && (kind === 'nosy' || kind === 'dog')) return;
    if (kind === 'strutter') { b.z = -10.4 - k * 1.5; b.x = e.from ? AT.barn.x + dir : -dir * (11 + k2 * 9); b.y = 0; b.v = e.from ? 3.4 : 1.5 + k2 * 0.8; b.stop = e.from ? 0 : 20 + Math.floor(k * 50); b.life = 150; if (e.from) { b.z = -22.5; b.to = -10.2 - k * 1.5; b.run = true; } }
    else if (kind === 'flapper') { b.z = -18.5 - k * 2.5; b.x = e.from ? AT.barn.x + dir * 2 : -dir * (20 + k2 * 4); if (e.near) b.x = AT.barn.x - dir * 9; b.y = b.y0 = e.near ? 3 + k2 * 1.6 : e.from ? 2.5 : 2.4 + k2 * 1.9; b.v = 3.2 + k * 1.9; b.r = 0.6; b.life = e.near ? 60 : 150; b.climb = e.from || e.hedge ? 0.09 : 0; if (e.hedge) { b.x = -20 + k * 7; b.y = b.y0 = 1.4; b.z = -26.5; } }
    else if (kind === 'flyer') { b.z = -58; b.x = -dir * (52 + k * 6); b.y = b.y0 = 9.2 + k2 * 3; b.v = 8 + k * 4; b.r = 0.62; b.life = 220; if (e.out) { b.x = AT.windmill.x + 2; b.y = b.y0 = AT.windmill.hub; b.z = -50; b.s = 1.9; b.dir = 1; } }
    else if (kind === 'peeker') { const c = e.roof !== undefined ? ROOF[e.roof] : COVER[e.cover]; if (this.live.some(o => o.kind === 'peeker' && o.x === c.x && o.z === c.z)) return; Object.assign(b, { x: c.x, z: c.z, y: c.y0, y0: c.y0, y1: c.y1, up: 11 + Math.floor(k * 7), face: Math.floor(k2 * 3), roof: e.roof !== undefined }); }
    else if (kind === 'hidden') { Object.assign(b, { x: AT.burrow.x, z: AT.burrow.z, y: -1.2, y0: -1.2, y1: 0, up: 42, face: 1 }); }
    else if (kind === 'nosy') { b.x = b.z = 0; b.y = 0; b.off = (k - 0.5) * 0.7; b.up = 30; b.lift = 0; b.r = 0.62; b.s = 1.35; b.sent = !!e.sent; }
    else if (kind === 'dog') { b.z = -9.7; b.x = -dir * 15; b.y = 0; b.v = 1.7; b.cy = 0.55; b.r = 0.6; b.life = 230; b.sheet = this.sheet === 'dog'; }
    else if (kind === 'balloon') { if (this.sheet !== 'line') { for (let i = 0; i < 3; i++) this.extra.push({ t: this.t + i * 0.7, kind: 'flapper', dir: 1, k: 0.3 + i * 0.2, k2: 0.5, look: i }); return; } this.sheet = 'balloon'; b.x = -13; b.z = -33; b.y = 0; b.dir = 1; b.hp = 3; b.cy = 3.1; b.r = 1.9; b.s = 1; b.life = 300; this.say('balloon'); }
    this.live.push(b);
  }

  move(b) {
    b.age++; b.st++;
    if (b.state !== 'on') return this.recover(b);
    const d = TICK * b.dir;
    if (b.kind === 'strutter') {
      if (b.to && b.z < b.to) b.z += 0.55;
      if (this.wet && !b.slid && b.x > AT.mud.x0 && b.x < AT.mud.x1 && b.z > -12.4) { b.slid = true; b.state = 'slip'; b.st = 0; this.say('slip', { b }); return; }
      b.posing = b.stop && b.age > b.stop && b.age < b.stop + 16;
      if (!b.posing) b.x += b.v * d;
    } else if (b.kind === 'flapper') { b.x += b.v * d; b.y0 += b.climb; if (b.y0 > 4.6) b.climb = 0; b.y = b.y0 + 0.55 * Math.sin((b.age + b.phase) * 0.32) - 0.25 * Math.abs(Math.sin((b.age + b.phase) * 0.16)); }
    else if (b.kind === 'flyer') { b.x += b.v * d; b.y = b.y0 + 0.5 * Math.sin((b.age + b.phase) * 0.2); }
    else if (b.kind === 'peeker' || b.kind === 'hidden') { const up = b.up, a = b.age; const h = a < 4 ? [0, 0.2, 0.12, 0.85][a] : a === 4 ? 1.08 : a < 4 + up ? 1 : a < 7 + up ? [0.8, 0.4, 0][a - 4 - up] : -1; if (h < 0) { b.gone = true; return; } b.h = h; b.y = b.y0 + (b.y1 - b.y0) * h; }
    else if (b.kind === 'nosy') { const a = b.age; b.lift = a < 5 ? a / 5 : a < b.up ? 1 : 1 - (a - b.up) / 4; if (b.lift <= 0 && a > 5) b.gone = true; }
    else if (b.kind === 'dog') { b.posing = b.age % 50 > 36; if (!b.posing) b.x += b.v * d; b.y = 0; }
    else if (b.kind === 'balloon') { b.x += 1.25 * TICK; b.y = Math.min(6.2, b.age * 0.045) + 0.2 * Math.sin(b.age * 0.12); b.sway = Math.sin(b.age * 0.1); }
    if (b.life && b.age > b.life || Math.abs(b.x) > (b.kind === 'flyer' ? 62 : 27) && b.age > 30) b.gone = true;
  }
  // Freeze, squash flat, spring back, then leave in a huff.
  recover(b) {
    const a = b.st;
    if (b.state === 'slip') { if (a < 5) b.x += b.dir * 0.32; if (a > 26) { b.state = 'on'; b.st = 0; } return; }
    if (b.kind === 'balloon') { b.x += 0.09; b.y -= 0.02 * a; if (a > 16) b.gone = true; return; }
    if (b.kind === 'dog') { if (a > 22) { b.state = 'on'; b.v = 3.2; b.shy = true; } return; }
    if (b.kind === 'nosy') { if (a > 5) b.lift -= 0.2; if (b.lift < -0.2) b.gone = true; return; }
    if (b.kind === 'peeker' || b.kind === 'hidden') { if (a > 8) { b.y -= 0.35; if (a > 13) b.gone = true; } return; }
    if (b.kind === 'strutter') { if (a > 15) b.x += b.dir * 0.36; if (a > 60 || Math.abs(b.x) > 27) b.gone = true; return; }
    if (a > 2 && a < 11) { b.y -= 0.11 * (b.kind === 'flyer' ? 2.4 : 1) * Math.min(4, a - 2) * 0.5; b.x += Math.sin(a * 0.9) * 0.12 * b.s; } else if (a >= 13) { b.x += b.dir * 0.4 * b.s; b.y += 0.26 * b.s; }
    if (a > 44) b.gone = true;
  }

  // Where a target's middle is right now.
  spot(b, cam = camera(this.pan)) {
    const q = this.at(b);
    if (b.kind === 'nosy') { const d = 4.4, rx = -cam.fz, rz = cam.fx; return { x: cam.x + cam.fx * d + rx * b.off * 2.2, y: EYE - 2.65 + 1.95 * q.lift, z: cam.z + cam.fz * d + rz * b.off * 2.2, r: b.r * b.s }; }
    return { x: q.x, y: q.y + ground(q.x, q.z) + b.cy * b.s, z: q.z, r: b.r * b.s };
  }
  // The things that aren't birds.
  props() {
    const w = AT.windmill, list = [];
    for (let i = 0; i < 4; i++) if (this.sails[i]) { const a = this.turned + i * Math.PI / 2; list.push({ id: 'sail', i, x: w.x + Math.cos(a) * w.sail * 0.62, y: w.hub + Math.sin(a) * w.sail * 0.62, z: w.front, r: 0.95 }); }
    list.push({ id: 'pipe', ...AT.tractor.pipe, r: 0.42 }, { id: 'tap', ...AT.tower.tap, r: 0.75 }, { id: 'crow', x: AT.scarecrow.x, y: 1.75, z: AT.scarecrow.z, r: 0.72 }, { id: 'bell', ...AT.bell, r: 0.45 });
    if (this.sheet === 'line') this.pegs.forEach((on, i) => on && list.push({ id: 'peg', i, x: i ? AT.line.x1 - 0.55 : AT.line.x0 + 0.75, y: AT.line.y - 0.1, z: AT.line.z, r: 0.26 }));
    return list;
  }
  hidden(from, p) {
    const d = [p.x - from.x, p.y - from.y, p.z - from.z], len = Math.hypot(...d);
    return SOLID.some(s => {
      let lo = 0, hi = 1 - 0.35 / len;
      for (const [i, o] of [[0, from.x], [1, from.y], [2, from.z]]) { if (Math.abs(d[i]) < 1e-9) { if (o < s[i * 2] || o > s[i * 2 + 1]) return false; continue; } let a = (s[i * 2] - o) / d[i], b = (s[i * 2 + 1] - o) / d[i]; if (a > b) [a, b] = [b, a]; lo = Math.max(lo, a); hi = Math.min(hi, b); if (lo > hi) return false; }
      return true;
    });
  }

  // Fire along a line of sight. dir is a unit vector; near is how far off (in radians) a fingertip may be.
  shoot(dir, near = 0.02) {
    if (this.over) return null;
    if (this.reloading > 0) { this.say('wait'); return null; }
    if (this.corks <= 0) { this.reload(); this.say('empty'); return null; }
    const cam = camera(this.pan), reach = (p, slack) => {
      const x = p.x - cam.x, y = p.y - cam.y, z = p.z - cam.z, dist = Math.hypot(x, y, z), along = (x * dir.x + y * dir.y + z * dir.z) / dist;
      if (along <= 0) return null; const off = Math.acos(Math.min(1, along)), size = Math.asin(Math.min(1, p.r / dist));
      return off < Math.max(size, slack) ? { dist, off, direct: off < size } : null;
    };
    this.corks--; this.shots++; let best = null;
    const offer = (hit, what, p, prop) => { if (!hit || !p.over && this.hidden(cam, p)) return; const rank = hit.direct ? hit.dist : 1e4 + hit.off * 1e4 + (prop ? 50 : 0); if (!best || rank < best.rank) best = { rank, what, p, prop, dist: hit.dist }; };
    for (const b of this.live) { if (b.state !== 'on' && b.state !== 'slip' || (b.kind === 'peeker' || b.kind === 'hidden') && b.h < 0.4 || b.kind === 'nosy' && b.lift < 0.4) continue; const p = this.spot(b, cam); offer(reach(p, b.kind === 'dog' ? 0 : near), b, p, false); }
    for (const q of this.props()) offer(reach(q, near * 0.8), q, q, true);
    const golden = this.gold;
    if (!best) { this.streak = 0; this.say('miss', { dir, golden }); if (!this.corks) this.say('last'); return { miss: true }; }
    const out = best.prop ? this.knock(best.what, best.p) : this.hit(best.what, best.p, golden);
    if (!this.corks) this.say('last');
    return out;
  }
  hit(b, p, golden) {
    const at = { x: p.x, y: p.y, z: p.z }; b.st = 0;
    if (b.kind === 'dog' && !b.sheet) { b.state = 'hurt'; this.streak = 0; this.score = Math.max(0, this.score + WORTH.dog); this.tally.dog = (this.tally.dog || 0) + 1; this.say('dog', { b, at, points: WORTH.dog }); return { b, points: WORTH.dog }; }
    this.hits++; this.streak++; this.best = Math.max(this.best, this.streak);
    const last = --b.hp <= 0, kind = b.kind === 'dog' ? 'ghost' : b.kind;
    const points = b.kind === 'balloon' && !last ? 0 : WORTH[kind] * (golden ? 2 : 1) * (this.show ? 2 : 1);
    if (last) { b.was = b.state; b.state = 'hit'; this.tally[kind] = (this.tally[kind] || 0) + 1; if (b.kind === 'balloon') for (let i = 0; i < 3; i++) this.extra.push({ t: this.t + 0.3 + i * 0.3, kind: 'flapper', dir: i % 2 ? -1 : 1, k: i / 3, k2: 0.7, look: i }); }
    this.score += points; this.say('hit', { b, kind, at, points, golden, last }); if (this.streak === GOLD) this.say('gold');
    return { b, points };
  }
  knock(q, p) {
    const at = { x: p.x, y: p.y, z: p.z }; this.say('knock', { id: q.id, i: q.i, at });
    if (q.id === 'sail') { this.sails[q.i] = false; this.spin *= 1.35; if (!this.sails.includes(true)) { this.spin = -0.42; for (let i = 0; i < 6; i++) this.extra.push({ t: this.t + 0.3 + i * 0.35, kind: 'flyer', dir: 1, k: i / 6, k2: (i * 0.37) % 1, look: i % 5, out: true }); this.find('windmill', at); } }
    else if (q.id === 'pipe') { this.backfire = 14; this.say('bang', { at }); if (!this.found.includes('tractor')) { for (let i = 0; i < 5; i++) this.extra.push({ t: this.t + 0.4 + i * 0.25, kind: 'flapper', dir: i % 2 ? 1 : -1, k: i / 5, k2: 0.4 + i * 0.1, look: i, hedge: true }); this.find('tractor', at); } }
    else if (q.id === 'tap' && !this.wet) { this.wet = true; for (let i = 0; i < 4; i++) this.extra.push({ t: this.t + 1 + i * 1.5, kind: 'strutter', dir: -1, k: 0.2 + i * 0.2, k2: 0.6, look: i }); this.find('tower', at); }
    else if (q.id === 'crow' && this.crow < 3) { if (++this.crow === 3) { this.extra.push({ t: this.t + 0.5, kind: 'hidden', dir: 1, k: 0.5, k2: 0.5, look: 3 }); this.find('scarecrow', at); } }
    else if (q.id === 'bell') this.bellAt = this.n;
    else if (q.id === 'peg') { this.pegs[q.i] = false; if (!this.pegs.includes(true)) { this.sheet = 'dog'; for (const b of this.live) if (b.kind === 'dog') b.sheet = true; if (!this.live.some(b => b.kind === 'dog')) this.extra.push({ t: this.t + 0.4, kind: 'dog', dir: 1, k: 0.5, k2: 0.5, look: 0 }); this.find('line', at); } }
    return { prop: q.id };
  }
  find(id, at) { if (this.found.includes(id)) return; this.found.push(id); this.say('secret', { id, at }); }
  // The gun breaks open, takes its corks one at a time and snaps shut, so topping up a few is quicker than filling an empty gun.
  reload() { if (this.reloading > 0 || this.corks === LOAD || this.over) return; const n = LOAD - this.corks; this.fill = { n, long: OPEN + n * EACH + SHUT, fed: 0 }; this.reloading = this.fill.long; this.say('reload', { n }); }
  feed(dt) {
    const f = this.fill, was = f.long - this.reloading; this.reloading = Math.max(0, this.reloading - dt); const now = f.long - this.reloading, passed = t => was < t && now >= t;
    if (passed(0.2)) this.say('open'); while (f.fed < f.n && now >= OPEN + (f.fed + 1) * EACH) { f.fed++; this.corks++; this.say('cork', { i: this.corks }); }
    if (passed(f.long - 0.32)) this.say('shut'); if (this.reloading <= 0) this.say('loaded');
  }
  // In a duel, the other player's golden run sends a nosy hen to block your view.
  pester() { this.extra.push({ t: this.t, kind: 'nosy', dir: 1, k: Math.random(), k2: 0.5, look: 2, sent: true }); }
}
