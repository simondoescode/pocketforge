// The rules, with no drawing or sound, so a robot can play them too. Things that happen are sent to `on(name, data)`.
import { FRUIT, SHAPES } from './shapes.js';

export const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const turn = (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
const back = q => [-q[0], -q[1], -q[2], q[3]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export function random(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export const GOOD = 0.5, CLEAN = 0.78, EDGES = 3, SLOW_FOR = 3, STREAK = 8;
let nextId = 1;

export class Round {
  // plan: { next(round) → the next wave or null, mode, goal, g (gravity), wind, lose: false in calm, clock: seconds or 0 }
  constructor(plan, halfW, H, on = () => {}, seed = 1) {
    this.full = EDGES + (plan.extra || 0);   // how many edges the blade starts with
    Object.assign(this, { plan, W: halfW, H, on, rnd: random(seed), t: 0, bodies: [], score: 0, edges: this.full, streak: 0, best: 0, ring: 0, slow: 0, over: false, wait: 0.7, queue: [], strokes: new Map(), stroke: null, last: null, clock: plan.clock || 0, cuts: 0, drops: 0, stones: 0, clean: 0, wheel: 0, long: 0, orders: 0, combos: {}, bestCombo: 0, mended: 0, waves: 0, specials: 0, quarters: 0, thawed: 0, big: null, slices: 0, served: 0, perfect: 0 });
  }
  get times() { return Math.min(4, 1 + Math.floor(this.streak / STREAK)); }
  get gravity() { return this.H * 0.9 * (this.plan.g || 1); }
  get want() { const w = this.plan.want; return w ? w[Math.floor(Math.max(0, this.waves - 1) / (this.plan.swap || 1e9)) % w.length] : null; }   // the order changes between waves

  // it: { f: kind, x: where it peaks (-1 to 1), from: where it starts (-1 to 1, or ±1.4 for the sides), up: how high (0 to 1), at: delay, bonus }
  launch(it) {
    const f = FRUIT[it.f], r = f.r * (it.size || 1), g = this.gravity, floor = -this.H / 2 - r * 1.1, side = Math.abs(it.from ?? 0) > 1.2, room = this.W - r * 0.85, px = Math.max(-room, Math.min(room, it.x * this.W));
    const y0 = side ? -this.H * 0.12 : floor, top = Math.min(this.H / 2 - r * 1.05, -this.H / 2 + this.H * it.up), vy = Math.sqrt(2 * g * Math.max(0.5, top - y0)), rise = vy / g, x0 = side ? Math.sign(it.from) * (this.W + r * 1.2) : Math.max(-room, Math.min(room, (it.from ?? it.x) * this.W));
    const R = this.rnd, a = [R() - 0.5, R() - 0.5, R() - 0.5], l = Math.hypot(...a) || 1, h = R() * 3, s = Math.sin(h) / l;
    const wind = (this.plan.wind || 0) * (it.f === 'stone' ? 0.3 : 1), vx = (px - x0) / rise - wind * rise * 0.5;
    const b = { id: nextId++, k: it.f, x: x0, y: y0, z: (R() - 0.5) * 0.8, vx, vy, wind, r, q: [a[0] * s, a[1] * s, a[2] * s, Math.cos(h)], w: [(R() - 0.5) * 3.4, (R() - 0.5) * 3.4, (R() - 0.5) * 2.2], planes: [], c: [0, 0, 0], vol: 1, seed: Math.floor(R() * 40), bonus: it.bonus, ice: it.ice, iced: it.ice, safe: 0, due: it.f === this.want };
    // Where the goal is how a fruit lies, it flies side-on to the player, so the cut that is asked for can always be made.
    const lie = this.plan.goal?.kind; if ((lie === 'wheel' || lie === 'long') && it.f !== 'stone') { const t = (R() - 0.5) * 0.5, h2 = R() * 3.1, q = R() * 3.1; b.q = mul([0, 0, Math.sin(h2), Math.cos(h2)], mul([Math.sin(t / 2), 0, 0, Math.cos(t / 2)], [0, Math.sin(q), 0, Math.cos(q)])); b.w = [0, 0, (R() - 0.5) * 1.5]; }
    this.bodies.push(b); this.on('launch', b); return b;
  }
  step(real) {
    if (this.over) return;
    real = Math.min(real, 0.05);
    let rate = 1;
    if (this.slow > 0) { this.slow -= real; rate = 0.4; if (this.slow <= 0) { this.slow = 0; this.on('slowEnd'); } }
    if (this.last?.hang > 0) { this.last.hang -= real; rate = 0.07; if (this.last.hang <= 0) this.on('hangEnd'); }
    this.rate = rate; const dt = real * rate; this.t += dt;
    if (this.clock) { const was = Math.ceil(this.clock); this.clock = Math.max(0, this.plan.left ? Math.min(this.clock, this.plan.left()) : this.clock - dt); if (Math.ceil(this.clock) !== was && this.clock < 5) this.on('tick', this.clock); if (!this.clock) return this.end(true); }
    for (const s of this.strokes.values()) if ((s.idle += real) > 0.36) this.endCombo(s);
    // Waves: the next one is asked for when this one's gap has passed.
    if (this.big) this.carving(real, dt); else this.wait -= dt;
    if (this.wait <= 0 && !this.finished && !this.big) {
      this.waves++; const w = this.plan.next(this);
      if (!w) this.finished = true;
      else if (w.big) { this.wait = w.gap; this.big = { k: w.big, phase: 'clear', t: 0, cuts: [], pieces: [], order: w.order || 0, need: w.need || 0, time: w.time || 5, quick: w.order ? 0.6 : 1 }; }
      else { this.wait = w.gap; for (const it of w.items) this.queue.push({ ...it, at: this.t + (it.at || 0) }); if (w.last) { this.last = { hang: 0, armed: true }; this.on('last'); } if (w.mend && this.edges < this.full) { this.edges++; this.mended++; this.on('mend'); } if (w.say) this.on('say', w.say); }
    }
    this.queue = this.queue.filter(it => { if (it.at > this.t) return true; this.launch(it); return false; });
    if (this.last?.armed) { const b = this.bodies.find(b => b.bonus && !b.planes.length); if (b && b.vy < this.gravity * 0.03) { this.last.armed = false; this.last.hang = 1.7; this.on('hang'); } }
    const g = this.gravity;
    for (const b of this.bodies) {
      if (b.held) continue;
      b.vy -= g * dt; b.vx += b.wind * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.piece) b.z += b.vz * dt; b.safe -= real;
      if (b.kick) { b.x += b.kick[0] * dt; b.y += b.kick[1] * dt; const f = Math.exp(-dt / 0.085); b.kick[0] *= f; b.kick[1] *= f; }   // halves burst apart, then settle into their fall
      if (b.open) { b.open.t += dt; const s = 0.8 + 6.6 * Math.exp(-b.open.t / 0.14); b.w = b.open.axis.map(a => a * s); }
      const h = Math.hypot(...b.w) * dt; if (h > 1e-6) { const s = Math.sin(h / 2) / (h / dt); b.q = mul([b.w[0] * s, b.w[1] * s, b.w[2] * s, Math.cos(h / 2)], b.q); const l = Math.hypot(...b.q); b.q = b.q.map(v => v / l); }
      if (b.vy < 0 && b.y < -this.H / 2 - b.r * 1.15) { b.gone = true; if (!b.piece && b.k !== 'stone' && !b.bonus) this.dropped(b); }
    }
    this.bodies = this.bodies.filter(b => { if (b.gone) this.on('gone', b); return !b.gone; });
    if (this.finished && !this.big && !this.queue.length && !this.bodies.some(b => !b.piece)) this.end(true);
  }
  dropped(b) {
    if (this.plan.lose === false || this.plan.clock) { if (!this.plan.calm) this.streak = 0; this.on('drop', { b, free: true }); return; }
    if (this.want && !(b.due && b.k === this.want)) return;   // not on the order, so rightly left alone
    this.drops++; this.streak = 0; this.on('drop', { b }); this.lose();
  }
  lose() { this.edges--; this.on('edge', this.edges); if (this.edges <= 0) this.end(false); }
  end(done) { if (this.over) return; for (const s of this.strokes.values()) this.endCombo(s); this.over = true; this.on('over', { done, goal: done && this.goalMet() }); }
  goalMet() { return this.progress()[0] >= this.progress()[1]; }
  progress() {
    const g = this.plan.goal; if (!g) return [0, 0];
    if (g.combo) { let n = 0; for (const k in this.combos) if (+k >= g.combo) n += this.combos[k]; return [n, g.n]; }
    return [this[g.kind], g.n];
  }
  add(n, at, why) { n = Math.round(n * this.times); this.score += n; this.on('points', { n, why, ...at }); return n; }
  fill(n) { if (this.slow > 0 || this.plan.calm) return; this.ring += n; if (this.ring >= 1) { this.ring = 0; this.slow = SLOW_FOR; this.on('slow'); } }

  // Which way to swipe for the cut the goal asks for, or null.
  guide(b) { const k = this.plan.goal?.kind; if ((k !== 'wheel' && k !== 'long') || b.piece || b.k === 'stone' || b.bonus) return null; const a = turn(b.q, [0, 1, 0]), l = Math.hypot(a[0], a[1]) || 1; return k === 'long' ? [a[0] / l, a[1] / l] : [-a[1] / l, a[0] / l]; }

  // A finger went down, moved from a to b, or came up. Units are the same as the bodies'. Several fingers can cut at once: each
  // has its own stroke, with its own combo and its own quarters, and `stroke` is the one that is moving now.
  down(id = 0) { this.endCombo(this.strokes.get(id)); this.stroke = { n: 0, idle: 0, hit: new Set(), way: 0, x: 0, y: 0, kinds: [], clean: 0 }; this.strokes.set(id, this.stroke); }
  up(id) { for (const [k, s] of [...this.strokes]) if (id === undefined || k === id) { this.endCombo(s); this.strokes.delete(k); if (this.stroke === s) this.stroke = null; } }   // no id: all of them
  endCombo(s) {
    if (!s) return; const { n, kinds, clean } = s, at = { x: s.x / (n || 1), y: s.y / (n || 1) }; Object.assign(s, { n: 0, idle: 0, x: 0, y: 0, kinds: [], clean: 0 }); if (n < 2) return;
    this.combos[n] = (this.combos[n] || 0) + 1; this.bestCombo = Math.max(this.bestCombo, n); if (n < 3) return;
    const got = this.add(5 * n * n, at, 'combo'), most = Math.max(...kinds.map(k => kinds.filter(j => j === k).length)); this.fill(0.09 * n); this.on('combo', { n, got, ...at });
    if (most > 2) this.special('Matching set', 40, at); if (n > 3 && most === 1) this.special('Fruit salad', 60, at); if (clean === n) this.special('Clean sweep', 100, at);
  }
  special(name, pts, at) { if (name !== 'Quarters') this.specials++; this.on('special', { name, got: this.add(pts, at, 'special'), ...at }); }
  // One swing can quarter a fruit: once the finger has crossed it and turned, the two halves it made can be cut again.
  // Quarters stay whole for the rest of that swing, so scribbling earns nothing more.
  turned(b, dir) { const t = b.turn; if (t?.s !== this.stroke) return false; t.on ||= dir.x * t.dir.x + dir.y * t.dir.y < 0.6; return t.on && this.stroke.way - t.way > b.r * 1.6; }
  // dir is the smoothed direction of the swipe, so a shaky last few pixels don't spoil the cut.
  move(ax, ay, bx, by, dir, id = 0) {
    const s = this.stroke = this.strokes.get(id) || null; if (!s || this.over) return; const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-9, speed = dir.speed || 0; s.way += Math.sqrt(L2);
    if (this.big && this.carve(bx, by, dir, speed)) return;
    for (const b of this.bodies.slice()) {
      const again = this.turned(b, dir); if (b.gone || !again && (s.hit.has(b.id) || b.safe > 0)) continue;
      const reach = b.piece ? b.r * Math.cbrt(b.vol) * (again ? 1.6 : 0.8) : b.r * (b.k === 'stone' ? 0.7 : 0.93), t = Math.max(0, Math.min(1, ((b.x - ax) * dx + (b.y - ay) * dy) / L2)), ex = ax + dx * t - b.x, ey = ay + dy * t - b.y;
      if (ex * ex + ey * ey > reach * reach) continue;
      s.hit.add(b.id);
      if (b.k === 'stone') { this.hitStone(b, dir); if (this.over) return; } else if (!again) this.cut(b, bx, by, dir, speed);
      else for (const h of this.bodies.filter(h => (h === b || b.family && h.family === b.family) && this.turned(h, dir) && Math.abs((h.x - bx) * dir.y - (h.y - by) * dir.x) < h.r * 2)) this.cut(h, bx, by, dir, speed, true);   // the halves are flying apart, so one pass takes both
    }
  }
  // ---- the Centrepiece ----
  // One giant fruit. The first swipe takes its lid off and it turns its face to the player, who then has a few seconds to
  // slice that face like a cake: straight through the middle, as many slices as they can, as even as they can.
  carving(real, dt) {
    const B = this.big; B.t += real;
    const to = (phase, name) => { B.phase = phase; B.t = 0; if (name) this.on(name, B); };
    if (B.phase === 'clear') {
      if (this.queue.length || this.bodies.some(b => !b.piece) || B.t < 0.5 * B.quick) return;
      const f = FRUIT[B.k]; B.r = Math.min(this.W * 0.8, this.H * 0.25) / Math.max(0.9, f.R(1, 0, 0), f.R(0, 0, 1)); B.y = this.H * -0.02; B.q = [0.1, 0, 0.06, 0.993]; B.body = { id: nextId++, k: B.k, x: 0, y: -this.H, z: 0, vx: 0, vy: 0, r: B.r, q: B.q, w: [0, 0, 0], wind: 0, planes: [], c: [0, 0, 0], vol: 1, seed: Math.floor(this.rnd() * 40), held: true, piece: true }; this.bodies.push(B.body); to('rise', 'bigRise');
    } else if (B.phase === 'rise' || B.phase === 'whole') {
      const u = B.phase === 'rise' ? Math.min(1, B.t / 1.1 / B.quick) : 1, e = 1 - (1 - u) ** 3, b = B.body; b.y = B.y - (1 - e) * (this.H / 2 + B.r * 1.3) + Math.sin(this.t * 1.7) * 0.05; b.q = mul([0, Math.sin(this.t * 0.3), 0, Math.cos(this.t * 0.3)], B.q);
      if (B.phase === 'rise' && u === 1) to('whole', 'bigReady'); else if (B.phase === 'whole' && B.t > 3.2) this.lid({ x: 0.98, y: 0.2, speed: 16 });
    } else if (B.phase === 'open') { const u = Math.min(1, B.t / 0.55 / B.quick), e = u * u * (3 - 2 * u), a = B.turn * e / 2, s = Math.sin(a); B.half.q = mul([B.axis[0] * s, B.axis[1] * s, B.axis[2] * s, Math.cos(a)], B.q0); B.half.y = B.y; if (u === 1) { B.q = B.half.q; to('carve', 'bigFace'); B.left = B.time; } }
    else if (B.phase === 'carve') { const was = Math.ceil(B.left); B.left -= real; B.pulse = (B.pulse || 0) * Math.exp(-real * 9); this.lay(0.02 * B.cuts.length ** 0.5 + 0.09 * B.pulse, 0); if (Math.ceil(B.left) !== was && B.left > 0 && B.left < 3) this.on('tick', B.left); if (B.left <= 0 || B.cuts.length === (B.order / 2 || 6) && B.pulse < 0.15) { this.serve(); to('served'); } }
    else if (B.phase === 'served') { const u = Math.min(1, B.t / 0.7), e = 1 - (1 - u) ** 3; this.lay(0.05 + 0.2 * e, 0.62 * e); if (B.t > (B.order ? 1.15 : 1.9)) { for (const p of B.pieces) { const a = p.mid ?? 1.57; Object.assign(p, { held: false, vx: Math.cos(a) * 2.4, vy: Math.sin(a) * 2.4 + 2.2, vz: 0.3, w: [Math.sin(a) * -1.8, Math.cos(a) * 1.8, 0.8], drip: 1 }); } to('gone', 'bigGone'); } }
    else if (B.t > (B.order ? 0.1 : 0.75)) this.big = null;
  }
  lid(dir) {
    const B = this.big, b = B.body; let n = [-dir.y, dir.x, 0]; if (n[1] < 0) n = n.map(v => -v);
    // The fruit is always opened across, so its best face shows. n is where the lid goes, and then the face turns from n to the player.
    const lean = Math.atan2(-n[0], n[1]) / 2, face = [0, 0.1, 0.995], q0 = mul([0, 0, Math.sin(lean), Math.cos(lean)], [0, Math.sin(0.4), 0, Math.cos(0.4)]), ax = [n[1] * face[2] - n[2] * face[1], n[2] * face[0] - n[0] * face[2], n[0] * face[1] - n[1] * face[0]], l = Math.hypot(...ax) || 1;
    b.gone = true; this.bodies.splice(this.bodies.indexOf(b), 1); const half = (planes, c) => { const p = { ...b, id: nextId++, gone: false, q: q0, planes, c, y: b.y }; this.bodies.push(p); return p; };
    B.half = half([[0, 1, 0, 0]], [0, 0, 0]); Object.assign(half([[0, -1, 0, 0]], [0, 0.4, 0]), { held: false, y: b.y + n[1] * 0.4 * B.r, x: n[0] * 0.4 * B.r, vx: n[0] * 3 + Math.sign(dir.x || 1) * this.W * 3.6, vy: this.H * 0.55, vz: 1.5, vol: 0.5, w: [2.5, 0, -2.5], drip: 1, piece: true, safe: 9 });
    Object.assign(B, { q0, axis: ax.map(v => v / l), turn: Math.acos(Math.max(-1, Math.min(1, n[1] * face[1]))), phase: 'open', t: 0, pieces: [B.half] }); this.on('bigOpen', this.bigInfo(dir));
  }
  bigInfo(dir) { const B = this.big; return { b: { k: B.k, x: 0, y: B.y, vx: 0, vy: 0, r: B.r }, dir, n: [-dir.y, dir.x, 0], off: 0, speed: dir.speed || 18, clean: true, bits: [], big: B }; }
  // A move of the finger while the Centrepiece is up. True if it was meant for it.
  carve(x, y, dir, speed) {
    const B = this.big, s = this.stroke, dx = x, dy = y - B.y; if (B.phase !== 'whole' && B.phase !== 'carve') return B.phase !== 'clear' && B.phase !== 'gone';
    const along = dx * dir.x + dy * dir.y, side = Math.abs(dx * dir.y - dy * dir.x), near = Math.hypot(dx, dy) < B.r * 1.3; if (!near || along < -0.05 * B.r || s.big !== undefined && s.way - s.big < B.r * 1.4) return true;
    if (B.phase === 'whole') { if (side < B.r * 0.9 && s.way > B.r * 0.4) { s.big = s.way; this.lid({ ...dir, speed }); } return true; }
    if (side > B.r * 0.42) { if (side < B.r && !s.missed) { s.missed = true; this.on('bigMiss', B); } return true; }
    s.big = s.way; const a = ((Math.atan2(dir.y, dir.x) % Math.PI) + Math.PI) % Math.PI; if (B.cuts.length >= (B.order / 2 || 6) || B.cuts.some(c => { const d = Math.abs(c - a); return Math.min(d, Math.PI - d) < 0.12; })) return true;
    B.cuts.push(a); B.cuts.sort((p, q) => p - q); this.portion(); B.pulse = 1; B.slices = B.pieces.length; this.on('bigSlice', this.bigInfo({ ...dir, speed })); return true;
  }
  // Rebuild the slices from the cuts so far. Each is the open face plus the two cuts on either side of it.
  portion() {
    const B = this.big, inv = back(B.q), out = (x, y) => { const v = turn(inv, [x, y, 0]), l = Math.hypot(v[0], v[2]); return [v[0] / l, 0, v[2] / l, 0]; }, edges = [...B.cuts, ...B.cuts.map(a => a + Math.PI)], pts = SHAPES[B.k].filter(p => p[1] <= 0);
    for (const p of B.pieces) { p.gone = true; this.bodies.splice(this.bodies.indexOf(p), 1); }
    B.pieces = edges.map((a, i) => { const b = edges[i + 1] ?? edges[0] + 2 * Math.PI, planes = [[0, 1, 0, 0], out(Math.sin(a), -Math.cos(a))]; if (B.cuts.length > 1) planes.push(out(-Math.sin(b), Math.cos(b))); const set = pts.filter(p => planes.every(q => dot(q, p) <= 0)), c = set.length ? [0, 1, 2].map(j => set.reduce((t, p) => t + p[j], 0) / set.length) : [0, -0.3, 0]; return { ...B.half, id: nextId++, gone: false, planes, c, mid: (a + b) / 2, wide: b - a, vol: Math.max(0.09, (b - a) / (4 * Math.PI)), safe: 9 }; });
    this.bodies.push(...B.pieces);
  }
  // Where the slices are: a little apart while cutting, then spread and twisted like petals when served.
  lay(gap, twist) { const B = this.big; for (const p of B.pieces) { const a = p.mid, s = a === undefined ? 0 : Math.sin(twist / 2), o = turn(B.q, p.c), g = a === undefined ? 0 : gap * B.r; p.q = s ? mul([Math.cos(a) * s, Math.sin(a) * s, 0, Math.cos(twist / 2)], B.q) : B.q; p.x = o[0] * B.r + Math.cos(a || 0) * g; p.y = B.y + o[1] * B.r + Math.sin(a || 0) * g; p.z = o[2] * B.r; } }
  serve() {
    const B = this.big, n = B.cuts.length * 2; B.n = n; B.even = n ? Math.max(0, 1 - B.pieces.reduce((t, p) => t + Math.abs(p.wide - 2 * Math.PI / n), 0) / (2 * Math.PI)) : 0; this.slices = Math.max(this.slices, n); B.at = { x: 0, y: B.y };
    // In Banquet a guest asked for a number of slices, and they must be even enough.
    if (B.order) {
      B.ok = n === B.order && B.even >= B.need; if (!B.ok) { this.streak = 0; this.on('bigServed', B); this.lose(); return; }
      this.served++; this.streak += 4; this.best = Math.max(this.best, this.streak); B.got = this.add(12 * n * B.even * B.even + 10 * Math.max(0, B.left), B.at, 'big'); this.on('bigServed', B); if (this.streak % STREAK === 0 && this.streak <= STREAK * 3) this.on('times', this.times);
      if (B.even >= 0.93 && ++this.perfect % 4 === 0 && this.edges < this.full) { this.edges++; this.mended++; this.on('mend', this.edges); } return;
    }
    B.got = n ? this.add(6 * n * n * B.even * B.even, B.at, 'big') : 0; this.on('bigServed', B); if (n >= 6 && B.even >= 0.93) this.special('Perfect slices', 150, B.at);
  }
  // Stones thrown over by the other player in a duel. No more than four wait at once.
  pelt(n) { for (let i = 0; i < n && this.queue.filter(q => q.f === 'stone').length < 4; i++) { const x = (Math.random() - 0.5) * 1.5; this.queue.push({ f: 'stone', x, from: x * 0.7, up: 0.6 + Math.random() * 0.24, at: this.t + 0.25 + i * 0.5 }); } }
  hitStone(b, dir) { b.k0 = true; b.vx += dir.x * 3; b.vy = Math.abs(b.vy) * 0.3 + 2; b.w = b.w.map(v => v * 3); b.safe = 1; this.stones++; this.streak = 0; this.on('stone', b); if (this.plan.lose === false) return; if (this.plan.clock) { this.score = Math.max(0, this.score - 30); this.on('points', { n: -30, x: b.x, y: b.y, why: 'stone' }); } else this.lose(); }
  // A coconut or a frozen fruit: the first swipe only cracks the shell or the ice, and knocks it back up so there is time for the second.
  crack(b, no, d, dir, speed) { if (no) b.crack = [...no, d]; b.vy = Math.max(b.vy, this.H * 0.4); b.vx = b.vx * 0.5 + dir.x * 0.5; b.w = b.w.map(v => v * 1.6); b.safe = 0.1; b.turn = { s: this.stroke, way: this.stroke.way, dir, on: false }; this.add(5, { x: b.x, y: b.y }, 'crack'); this.on('crack', { b, dir, n: [-dir.y, dir.x, 0], off: 0, speed, ice: !no }); }
  cut(b, px, py, dir, speed, again = false) {
    const s = this.stroke; let n = [-dir.y, dir.x, 0], off = (px - b.x) * n[0] + (py - b.y) * n[1];
    // On the way back the halves are still opening and the finger is quick, so help it: near the middle, and across the first cut rather than along it.
    if (again && b.piece) {
      const e = b.turn.dir, k = n[0] * e.x + n[1] * e.y, most = b.r * 0.2; off = Math.max(-most, Math.min(most, off));
      if (Math.abs(k) < 0.7) { const w = k < 0 ? -1 : 1, m = [e.x * w + n[0] * 0.3, e.y * w + n[1] * 0.3], l = Math.hypot(...m); n = [m[0] / l, m[1] / l, 0]; }
    }
    const no = turn(back(b.q), n);
    let d = dot(no, b.c) + off / b.r; const pts = SHAPES[b.k];
    // A swipe that only grazes the skin still takes a thin slice off, so the fruit never just disappears.
    if (!b.piece) for (const thin = v => Math.min(pts.filter(p => dot(no, p) <= v).length, pts.filter(p => dot(no, p) > v).length) < 3; Math.abs(d) > 0.3 && thin(d);) d *= 0.93;
    const planes = [[...no, d], [-no[0], -no[1], -no[2], -d]];
    if (b.ice) { b.ice = false; return this.crack(b, null, 0, dir, speed); }
    if (FRUIT[b.k].tough && !b.piece && !b.crack) return this.crack(b, no, d, dir, speed);
    // Weigh both sides by counting sample points spread through the fruit.
    const inside = pts.filter(p => b.planes.every(q => dot(q, p) <= q[3])), sides = planes.map(q => inside.filter(p => dot(q, p) <= q[3])), small = Math.min(sides[0].length, sides[1].length);
    if (b.piece && (b.planes.length >= 3 || small < 8)) return;
    const even = 2 * small / (inside.length || 1), at = { x: b.x, y: b.y }, info = { b, even, dir, n: [-dir.y, dir.x, 0], off, speed, piece: b.piece, clean: false, good: false, bits: [] };
    const wrong = !b.piece && this.want && b.k !== this.want && !b.due && !b.bonus;
    b.gone = true; this.bodies.splice(this.bodies.indexOf(b), 1);
    const family = b.family || { halves: 0 };
    if (small >= 3) sides.forEach((set, i) => {
      const c = [0, 1, 2].map(a => set.reduce((t, p) => t + p[a], 0) / set.length), way = i ? 1 : -1, shift = turn(b.q, c.map((v, a) => (v - b.c[a]) * b.r)), push = (again ? 1.6 : b.piece ? 1 : 1.25) * (0.8 + b.r * 0.4), pop = (again ? 4.4 : b.piece ? 2.6 : 4.6) * (0.6 + b.r * 0.5), face = n.map(v => v * -way);   // face: the way the cut side looks
      const axis = [face[1], -face[0], 0], wob = (this.rnd() - 0.5) * 0.5;
      const p = { id: nextId++, k: b.k, x: b.x + shift[0], y: b.y + shift[1], z: b.z + shift[2], vx: b.vx * 0.85 + n[0] * way * push + dir.x * 0.5, vy: b.vy * 0.8 + n[1] * way * push + dir.y * 0.4 + (b.piece ? 0.3 : 0.9), vz: way * 0.25, wind: b.wind, r: b.r, q: b.q.slice(), w: [0, 0, 0], open: { t: 0, axis: [axis[0], axis[1], axis[2] + wob] }, planes: [...b.planes, planes[i]], c, vol: set.length / pts.length, seed: b.seed, kick: [n[0] * way * pop + dir.x * 1.4, n[1] * way * pop + dir.y * 1.4], face, piece: true, bonus: b.bonus, safe: 0.16, drip: 1, family, turn: b.piece || wrong ? null : { s, way: s.way, dir, on: false } };
      this.bodies.push(p); info.bits.push(p); s.hit.add(p.id);
    });
    if (b.piece) { info.again = again; if (again && s.n) s.idle = 0; this.add(FRUIT[b.k].again || 3, at, 'again'); if (b.planes.length === 1 && ++family.halves === 2) { this.quarters++; this.special('Quarters', 15, at); } this.on('cut', info); return; }
    const f = FRUIT[b.k];
    if (wrong) { this.streak = 0; info.wrong = true; this.on('cut', info); this.on('wrong', info); this.lose(); return; }
    this.cuts++; this.streak++; if (this.streak % STREAK === 0 && this.streak <= STREAK * 3) this.on('times', this.times); this.best = Math.max(this.best, this.streak);
    s.n++; s.idle = 0; s.kinds.push(b.k); s.x += b.x; s.y += b.y; info.combo = s.n; info.cheek = !!f.cheek && Math.abs(no[2]) > 0.72 && even > 0.2 && even < CLEAN; info.clean = even >= CLEAN || info.cheek; info.good = info.clean || even >= GOOD; if (info.clean) s.clean++;
    const lie = Math.abs(no[1]); info.wheel = lie > 0.74 && info.good; info.long = lie < 0.42 && info.good;
    if (info.clean) this.clean++; if (info.wheel) this.wheel++; if (info.long) this.long++; if (this.want) this.orders++; if (b.iced) this.thawed++;
    if (this.plan.mend && info.clean && this.clean % 25 === 0 && this.edges < this.full) { this.edges++; this.mended++; this.on('mend', this.edges); }
    this.fill(info.clean ? 0.13 : info.good ? 0.03 : 0);
    info.got = this.add(f.pts * (info.clean ? 2 : info.good ? 1.5 : 1), at, info.clean ? 'clean' : 'cut'); this.on('cut', info);
  }
}
