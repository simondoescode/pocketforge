import { FLOOR, TIP, tipped } from './levels.js';
const LEASH = 13;   // a chaser never drops further back than this, so it is always on the screen
// Two ways to drive the same track. No Three.js in here, so it runs in Node too.
// Rail: little drivers. The car follows the track and every jump lands.
// Car: big drivers. A real body on two sprung wheels that can flip, crash and fall off.
export const G = 16, WHEEL = 0.42, WHEEL_X = 0.95, WHEEL_Y = -0.5, RIDE = 0.74;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Rail {
  constructor(track) { this.t = track; this.clock = 0; this.reset(); }
  reset() {
    Object.assign(this, { s: this.t.rail.find(p => p.x >= 7).s, v: 0, i: 0, flips: 0, spin: 0, air: false, x: 7, y: RIDE, z: 0, a: 0, yaw: 0, comp: [0, 0], vx: 0, vy: 0, bob: 0, bobV: 0, knocked: 0, done: false, turbo: 0 });
    this.place();
  }
  // Call on a fresh tap. In the air it earns a flip.
  flip() { if (this.air && this.airT < 0.7) { this.want++; return true; } return false; }
  step(h, go) {
    const ev = [], { rail } = this.t, p = rail[this.i], max = 13;
    this.clock += h; if (this.knocked > 0) this.knocked -= h; else if (!this.done) this.dodge(ev);
    if (this.done || this.knocked > 0) go = false;
    if (p.kind === 'air') this.v = Math.max(this.v, 10);                 // carry on through the jump
    else {
      const push = go ? 13 * (1 - this.v / max) + (this.v < 0 ? 10 : 0) : 0;
      this.v += (push - (Math.abs(p.a) < 1.3 && p.kind !== 'loop' ? 7 * Math.sin(p.a) : 0)) * h;
      if (!go) this.v -= clamp(this.v, -1, 1) * (this.done ? 6 : this.near() ? 9 : 2.5) * h;     // lifting the finger stops the car sharply when there is something to wait for
      if (this.turbo > 0 && go) { this.turbo -= h; this.v += (17.5 - this.v) * 3.5 * h; }     // nitro
      if (this.done && this.s < this.t.out) this.v = Math.max(this.v, 9);       // always reach the tower of bricks
      if (p.kind === 'loop') this.v += (12 - this.v) * 4 * h;              // nobody gets stuck upside down
      if (p.kind === 'boost') { if (this.v < 18 && this.v > 0) this.v += 40 * h; if (this.was !== 'boost') ev.push('boost'); }
      if (p.kind === 'bounce' && this.v > 0) this.v = Math.max(this.v, 9);
      if (p.kind === 'belt' && this.v > 0) { if (p.u > 0 && this.v < 17.5) this.v += p.u * h; if (this.was !== 'belt') ev.push('belt'); }
      if (p.kind === 'lift') { this.v = 5; if (this.was !== 'lift') ev.push('lift'); }     // the platform does the rest
      else if (this.v > 6) for (const m of this.t.movers) if (m.kind === 'lift' && this.x < m.a && m.a - this.x < 7) this.v -= 16 * h;
      if (p.kind === 'tip') { this.v = clamp(this.v, 4, 9); if (this.was !== 'tip') ev.push('tip'); }
      if (p.kind === 'crumble') this.v = Math.max(this.v, 3);                    // no stopping on a bridge that is falling down
      this.v = clamp(this.v, -6, 18);
      if (this.v > max) this.v -= 5 * h;
    }
    this.was = p.kind;
    this.s += this.v * h;
    if (this.s < 4) { this.s = 4; this.v = 0; }
    const lastI = this.i;
    while (this.i < rail.length - 2 && rail[this.i + 1].s < this.s) this.i++;
    while (this.i > 0 && rail[this.i].s > this.s) this.i--;
    const q = rail[this.i];
    if (q.kind === 'air' && !this.air && this.v > 0) {
      let a = this.i, b = this.i; while (rail[a - 1].kind === 'air') a--; while (rail[b].kind === 'air') b++;
      this.air = true; this.want = 0; this.spin = 0; const x0 = rail[a].x; if (this.t.fans.some(f => x0 >= f.a - 1 && x0 < f.a + 2)) ev.push('fan'); this.a0 = rail[Math.max(0, a - 2)].kind === 'bounce' ? 0.5 : rail[Math.max(0, a - 2)].a;
      this.a1 = rail[Math.min(b + 2, rail.length - 1)].a; if (Math.abs(this.a1) > 1.4) this.a1 = 0; this.s0 = rail[a - 1].s; this.s1 = rail[b].s;
      ev.push(rail[Math.max(0, a - 2)].kind === 'bounce' ? 'bounce' : 'jump');
    } else if (q.kind !== 'air' && this.air) {
      this.air = false; this.bobV = -5; this.flips += this.want; ev.push('land'); if (this.want) ev.push('flip'); this.spin = 0; this.want = 0;
    }
    this.bobV += (-this.bob * 260 - this.bobV * 14) * h; this.bob += this.bobV * h;
    this.place(); this.vx = this.v;
    return ev;
  }
  shove(o) { this.again = this.last === o ? Math.min(3, this.again + 1) : 0; this.last = o; return 1 + this.again * 0.15; }
  near() { for (const o of [...this.t.presses, ...this.t.swings]) if (o.at > this.s && o.at - this.s < 26) return true; return false; }
  // Swinging balls and presses push the car back to have another go. Nothing here can end the run. The same one pushes a little
  // further each time, so that a held pedal soon meets it at another moment and gets by.
  dodge(ev) {
    for (const s of this.t.swings) if (Math.abs(s.at - this.s) < 1.9) { if (Math.abs(ballAt(s, this.clock).z - s.z) > 1.7) continue; this.v = this.shove(s) * (s.at > this.s ? -7 : 7); this.knocked = 0.8 + this.again * 0.6; this.hitBall = s; ev.push('bonk'); return; }
    for (const p of this.t.presses) { const d = this.s - p.at; if (Math.abs(d) > PRESS + 1.4 || pressAt(p, this.clock) > 1.5) continue; const u = pressTurn(p, this.clock); this.v = this.shove(p) * (d < 0 ? -7 : 7); this.knocked = 0.8 + this.again * 0.6; ev.push(u < 0.66 && Math.abs(d) < PRESS + 0.8 ? 'squish' : 'clang'); return; }
  }
  place() {
    const { rail } = this.t, p = rail[this.i], q = rail[Math.min(this.i + 1, rail.length - 1)];
    const t = q.s > p.s ? clamp((this.s - p.s) / (q.s - p.s), 0, 1) : 0, mix = k => p[k] + (q[k] - p[k]) * t;
    let a = q.a - p.a; if (a > 3) a -= Math.PI * 2; if (a < -3) a += Math.PI * 2; a = p.a + a * t;
    if (this.air) {
      this.airT = clamp((this.s - this.s0) / (this.s1 - this.s0), 0, 1);
      const left = this.want * Math.PI * 2 - this.spin;                     // wind the flips in before landing
      if (left > 0) this.spin += Math.min(left, Math.max(left * 0.02, (left / Math.max(0.05, 0.95 - this.airT)) * 0.012));
      if (this.airT > 0.93) this.spin = this.want * Math.PI * 2;
      a = this.a0 + (this.a1 - this.a0) * this.airT + this.spin;
    }
    const up = this.air ? 0 : a;
    this.a = a; this.yaw = mix('yaw');
    this.x = mix('x') - Math.sin(up) * RIDE; this.y = mix('y') + Math.cos(up) * RIDE; this.z = mix('z');
    this.comp[0] = this.comp[1] = SAG + clamp(-this.bob, -0.15, 0.2);
  }
  // How high a lift is, how a see-saw leans, and where whatever is chasing the car has got to. Here it never catches up.
  liftAt(i) { const p = this.t.rail[this.i], m = this.t.movers[i]; return p.mover === i ? clamp(this.y - RIDE - m.y, 0, m.h) : this.x > m.a + 7 ? m.h : 0; }
  leanAt(i) { return tipped(this.t.movers[i], this.x); }
  hunter() { const c = this.t.chases.find(c => this.x > c.a && this.x < c.b); return c ? { c, x: this.x - 9.5 - Math.sin(this.clock * 0.9) * 2 } : null; }
  get loop() { return this.t.rail[this.i].loop; }
}

const BODY = [[1.2, -0.1, 0.3, 0], [-1.2, -0.1, 0.3, 0], [0.25, 0.22, 0.28, 1], [-0.55, 0.22, 0.28, 1]];
const MOVE = [0, 0], INERTIA = 0.75, WEIGHT = { wall: 0.14, scrap: 0.24, stack: 0.18, snowmen: 0.12 };
// Suspension: soft to start with, so the car sits and sways, then much stiffer near the end of its travel.
const TRAVEL = 0.42, SAG = 0.18, SOFT = 38, HARD = 1000, SQUASH = 5, REBOUND = 7.5, GRIP = 2.4;

// Where a swinging ball is, and how high a press is above the road.
export const ROPE = 15, swingAt = (s, t) => Math.sin(t * Math.PI * 2 / s.s + s.x) * 1.0;    // radians, side to side
export const ballAt = (s, t) => { const a = swingAt(s, t) * 0.5; return { x: s.x, y: s.y + ROPE + 1.25 - Math.cos(a) * ROPE, z: s.z + Math.sin(a) * ROPE }; };
export const OPEN = 4.4, PRESS = 1.5;                                             // how far it lifts, and half its width
export const pressTurn = (p, t) => (t / p.s + p.o) % 1;                         // up until 0.5, then it shakes, and falls at 0.6
export const pressAt = (p, t) => { const u = pressTurn(p, t); return u < 0.6 ? OPEN : u < 0.65 ? 0.12 + (OPEN - 0.12) * (1 - ((u - 0.6) / 0.05) ** 2) : u < 0.82 ? 0.12 : 0.12 + (OPEN - 0.12) * (u - 0.82) / 0.18; };

export class Car {
  constructor(track, stats = {}) { this.t = track; this.k = { speed: 1, pull: 1, spin: 1, grip: 1, heavy: 1, ...stats }; this.time = 0; this.clock = 0; this.knocked = 0; this.cp = 0; this.blown = new Set(); this.spawn(); }
  spawn() {
    const c = this.t.cps[this.cp], r = this.t.zAt(c.x);
    Object.assign(this, { x: c.x, y: c.y + RIDE, a: 0, vx: 0, vy: 0, w: 0, z: r.z, yaw: r.yaw, comp: [SAG, SAG], slip: [0, 0], ground: 0, airT: 0, rot: 0, lean: 0, leant: 0, crashed: false, loop: undefined, gone: -1e9, steered: false, up: this.t.movers.map(() => 0), upT: this.t.movers.map(() => 0), upV: this.t.movers.map(() => 0), tip: this.t.movers.map(() => TIP), tipV: this.t.movers.map(() => 0), on: -1, hid: -1, hunt: 0, hx: 0, phase: this.t.loops.map(l => c.x > l.cx ? 2 : 0) });
  }
  // The second loop of a corkscrew is only there once the first is nearly done.
  open(l) { if (l.after === undefined || this.phase[l.after] === 2) return true; return this.phase[l.after] === 1 && this.y < l.cy - l.r * 0.3; }
  liftAt(i) { return this.up[i]; }
  leanAt(i) { return this.tip[i]; }
  hunter() { const c = this.t.chases[this.hid]; return c ? { c, x: this.hx + c.v * this.hunt } : null; }
  // The deck of a lift or a see-saw, where it is now.
  deck(i) {
    const m = this.t.movers[i]; if (m.kind === 'lift') return { ax: m.a, ay: m.y + this.up[i], bx: m.b, by: m.y + this.up[i], za: m.za, zb: m.zb, kind: 'lift', i };
    const c = Math.cos(this.tip[i]) * m.n / 2, s = Math.sin(this.tip[i]) * m.n / 2; return { ax: m.cx - c, ay: m.cy - s, bx: m.cx + c, by: m.cy + s, za: m.za, zb: m.zb, kind: 'tip', i };
  }
  // How fast the thing touched is itself moving at x, y.
  drift(g, x, y, out) { out[0] = out[1] = 0; if (g.kind === 'lift') out[1] = this.upV[g.i]; else if (g.kind === 'tip') { const m = this.t.movers[g.i], w = this.tipV[g.i]; out[0] = -w * (y - m.cy); out[1] = w * (x - m.cx); } return out; }
  // Lifts wait for the car to stop on them, and see-saws go over under its weight.
  machines(h, ev) {
    this.t.movers.forEach((m, i) => {
      if (this.x < m.a - 30 || this.x > m.b + 30) return; const here = this.on === i;
      if (m.kind === 'lift') {
        if (!this.upT[i]) { if (here && this.ground && Math.abs(this.vx) < 2 && this.x > m.a + 1 && !this.crashed) { this.upT[i] = h; ev.push('lift'); } return; }
        if (this.x < m.a - 2) { this.upT[i] = this.up[i] = this.upV[i] = 0; return; }
        this.upT[i] += h; const t = Math.min(1, this.upT[i] / m.time); this.up[i] = m.h * t * t * (3 - 2 * t); this.upV[i] = t < 1 ? m.h * 6 * t * (1 - t) / m.time : 0;
      } else {
        const was = this.tip[i] > 0, d = clamp(this.x - m.cx, -m.n / 2, m.n / 2); this.tipV[i] += (here ? -d * 0.75 : this.x < m.cx ? 1.2 : -1.2) * h; this.tipV[i] *= Math.exp(-0.7 * h); this.tip[i] += this.tipV[i] * h;
        if (Math.abs(this.tip[i]) > TIP) { this.tip[i] = clamp(this.tip[i], -TIP, TIP); this.tipV[i] = 0; } if (was && this.tip[i] <= 0 && here) ev.push('tip');
      }
    });
    this.on = -1;
    if (this.t.chases.length && !this.crashed) {
      const k = this.t.chases.findIndex(c => this.x > c.a && this.x < c.b); if (k !== this.hid) { this.hid = k; this.hunt = 0; if (k >= 0) { this.hx = this.x - this.t.chases[k].lead; ev.push('chase'); } }
      if (k >= 0) { this.hunt += h; const v = this.t.chases[k].v * this.hunt; this.hx = Math.max(this.hx, this.x - v - Math.max(LEASH, this.t.chases[k].lead - this.hunt * 5)); if (this.hx + v > this.x - 1.4) { this.crashed = true; ev.push('fell', 'caught'); } }
    }
  }
  touch(px, py, r, out) {
    out.length = 0; let list = this.t.near(px); for (let i = 0; i < this.t.movers.length; i++) { const m = this.t.movers[i]; if (px > m.a - 1 && px < m.b + 1) list = [...list, this.deck(i)]; }
    for (const g of list) {
      if (g.kind === 'crumble' && g.bx < this.gone) continue;                    // this bit of bridge has dropped
      if (g.loop !== undefined && (this.phase[g.loop] !== g.half || !this.open(this.t.loops[g.loop]))) continue;
      const ex = g.bx - g.ax, ey = g.by - g.ay, len2 = ex * ex + ey * ey, len = Math.sqrt(len2);
      const t = ((px - g.ax) * ex + (py - g.ay) * ey) / len2, nx = -ey / len, ny = ex / len;
      const d = (px - g.ax) * nx + (py - g.ay) * ny;
      let c;
      if (t >= 0 && t <= 1) { if (d < r && d > (g.soft ? 0 : g.kind === 'edge' ? -0.25 : -0.4)) c = { nx, ny, pen: r - d, g, t }; }
      else if (d >= 0) {
        const vx = t < 0 ? g.ax : g.bx, vy = t < 0 ? g.ay : g.by, q = Math.hypot(px - vx, py - vy);
        if (q < r && q > 1e-4) c = { nx: (px - vx) / q, ny: (py - vy) / q, pen: r - q, g, t: clamp(t, 0, 1), tip: g.kind !== 'edge' };
      }
      if (c) out.push(c);
    }
    if (out.length > 1 && out.some(c => !c.tip && c.g.kind !== 'edge')) for (let i = out.length - 1; i >= 0; i--) if (out[i].tip) out.splice(i, 1);   // the ends of road pieces only count when no road is underneath
    if (out.length > 1) {                                                   // the deepest, plus one facing another way
      out.sort((a, b) => b.pen - a.pen);
      const o = out.find(c => c.nx * out[0].nx + c.ny * out[0].ny < 0.6);
      out.length = 1; if (o) out.push(o);
    }
    return out;
  }
  // Driving into something loose: light cars lose more speed than heavy ones.
  shove(weight) { this.vx *= 1 - weight / (this.k.heavy + 1); }
  // Swinging balls knock the car back. A press squashes it, or stops it dead if it is already down.
  dodge(h, ev) {
    if (this.knocked > 0) { this.knocked -= h; return; } if (this.crashed) return;
    for (const s of this.t.swings) if (Math.abs(s.x - this.x) < 2) {
      const b = ballAt(s, this.clock); if (Math.hypot(b.x - this.x, b.y - this.y, b.z - this.z) > 1.95) continue;
      this.vx = b.x > this.x ? -8 : 8; this.vy = 5; this.y += 0.1; this.knocked = 1; this.hitBall = s; ev.push('bonk'); return;
    }
    for (const p of this.t.presses) {
      const d = this.x - p.x; if (Math.abs(d) > PRESS + 1.5 || this.y - p.y > pressAt(p, this.clock) + 1.2) continue;
      if (pressAt(p, this.clock) > this.y - p.y + 0.55) continue;
      const u = pressTurn(p, this.clock); if (u < 0.66 && Math.abs(d) < PRESS + 1.1 || Math.abs(this.vx) > 9) { this.crashed = true; ev.push('fell', 'squash'); return; }
      this.vx = d < 0 ? -5 : 5; this.x += d < 0 ? -0.05 : 0.05; this.knocked = 0.25; ev.push('clang'); return;
    }
  }
  hit(rx, ry, nx, ny, j) { this.vx += nx * j; this.vy += ny * j; this.w += (rx * ny - ry * nx) * j / INERTIA; }
  step(h, input, ev = []) {
    const { k } = this, nitro = input.nitro && this.tank > 0 && !this.crashed, max = 21 * k.speed * (nitro ? 1.28 : 1);
    if (nitro) { this.tank = Math.max(0, this.tank - h / 1.8); if (!this.burning) ev.push('nitro'); if (!this.ground) { this.vx += Math.cos(this.a) * 6 * h; this.vy += Math.sin(this.a) * 6 * h; } } this.burning = !!nitro;     // `tank` is filled by stunts, in app.js
    this.time += h; this.clock += h; this.dodge(h, ev); this.machines(h, ev); this.gone = Math.max(this.gone, this.x - 4);
    this.vy -= G * h * (k.glide && !this.ground && this.vy < 0 ? 0.88 : 1);
    this.t.loops.forEach((l, i) => {
      if (this.phase[i] === 0 && this.x < l.cx && this.x > l.cx - l.r && this.y > l.cy && this.loop === i) this.phase[i] = 1;
      else if (this.phase[i] === 1 && (this.x > l.cx + l.r || (this.x > l.cx + (l.more ? 1.2 : 0) && this.y < l.cy - l.r * 0.5))) this.phase[i] = 2;
      else if (this.phase[i] && this.x < l.cx - l.r - 3) this.phase[i] = 0;
    });
    const was = this.ground, wasAir = this.airT, cos = Math.cos(this.a), sin = Math.sin(this.a), cs = this.cs ||= [];
    this.ground = 0; this.loop = undefined; let face = null, speed = 0;
    for (let i = 0; i < 2; i++) {
      const lx = i ? -WHEEL_X : WHEEL_X, rx = lx * cos - WHEEL_Y * sin, ry = lx * sin + WHEEL_Y * cos;
      this.comp[i] *= 0.97; this.slip[i] = 0;
      for (const c of this.touch(this.x + rx, this.y + ry, WHEEL, cs)) {
        const { nx, ny } = c, tx = ny, ty = -nx, qx = rx - nx * WHEEL, qy = ry - ny * WHEEL;
        const mv = this.drift(c.g, this.x + qx, this.y + qy, MOVE); let vx = this.vx - this.w * qy - mv[0], vy = this.vy + this.w * qx - mv[1], vn = vx * nx + vy * ny;
        if (c.pen > TRAVEL) {
          this.x += nx * (c.pen - TRAVEL); this.y += ny * (c.pen - TRAVEL);
          if (vn < -7.5) { this.knock = { x: lx, y: -0.35, k: -vn }; ev.push('dent'); }
          if (vn < 0) { const rn = qx * ny - qy * nx; this.hit(qx, qy, nx, ny, -vn / (1 + rn * rn / INERTIA)); vn = 0; }
        }
        if (c.g.kind === 'edge' || c.g.kind === 'ceiling') continue; if (c.g.i !== undefined) this.on = c.g.i;
        this.ground++; face = c; this.comp[i] = c.pen; this.contactZ = c.g.za + (c.g.zb - c.g.za) * c.t;
        if (c.g.kind === 'loop') { this.loop = c.g.loop; this.vx -= nx * 5 * h; this.vy -= ny * 5 * h; }
        if (c.g.kind === 'bounce' && this.vy < 6) {
          this.vy = 14.5; this.vx = clamp(this.vx, 9.4, 10); this.w *= 0.2; this.y += 0.1; ev.push('bounce'); break;
        }
        const load = Math.max(0, SOFT * c.pen + HARD * c.pen ** 3 - (vn < 0 ? SQUASH + (k.soft ? 1.5 : 0) : REBOUND * (k.hop ? 0.55 : k.soft ? 1.25 : 1)) * vn);
        this.hit(qx, qy, nx, ny, load * h);
        const vt = vx * tx + vy * ty; speed = vt;
        let f = -vt * 0.06;
        if (input.gas) f += vt < max ? 10 * k.pull * (vt < 0 ? 2 : Math.min(1, 1.25 * (1 - vt / max) + 0.12)) : 0;
        if (nitro && vt < max) f += 13;
        if (input.brake) f += vt > 0.4 ? -11 : vt > -7 ? -5 : 0;
        if (c.g.kind === 'boost' && vt > 0 && vt < 25) { f += 26; if (!this.boosting) ev.push('boost'); this.boosting = k.glide ? 0.6 : 0.3; }
        if (vt > max) f -= (vt - max) * 0.35;
        if (c.g.kind === 'belt') { if (c.g.u > 0 ? vt < 25 : vt > -5) f += c.g.u; if (!this.belted) ev.push('belt'); this.belted = 0.4; }
        if (c.g.kind === 'lift' && this.upT[c.g.i] < this.t.movers[c.g.i].time) f = this.upT[c.g.i] ? clamp(-vt * 12, -20, 20) : vt > 0.5 ? -15 : f;     // it takes hold of the wheels until it gets to the top
        const most = GRIP * k.grip * load + (c.g.kind === 'boost' ? 40 : c.g.kind === 'belt' ? 14 : nitro ? 18 : 4), held = clamp(f, -most, most); this.slip[i] = Math.abs(f) - Math.abs(held) + (input.gas && vt < 5 && vt > -1 ? 4 : 0);   // tyres can only push as hard as they are pressed down
        f = held; this.vx += tx * f * h; this.vy += ty * f * h; this.w += (qx * ty - qy * tx) * f * h * 0.42 / INERTIA;        // and pushing tips the nose up, or down when braking
      }
    }
    this.t.smash.forEach((s, i) => {                                         // barrels blow up under the bonnet and throw the car
      if (s.kind !== 'barrels' || this.blown.has(i) || this.crashed || this.x < s.x - 1.5 || this.x > s.x + 2 || Math.abs(this.y - s.y - 0.8) > 1.6) return;
      this.blown.add(i); this.vy = Math.max(this.vy, 0) + 8.5; this.vx = clamp(this.vx, 6, 15); this.w = 0.7; this.y += 0.1; ev.push('blast');
    });
    this.t.smash.forEach((s, i) => { const w = WEIGHT[s.kind]; if (!w || this.blown.has(i) || this.crashed || this.x < s.x - 1.6 || this.x > s.x + 3 || Math.abs(this.y - s.y) > 4) return; this.blown.add(i); this.shove(w); if (k.crush && s.kind === 'scrap') { this.vy = Math.max(this.vy, 4.2); this.y += 0.05; } });
    if (!this.ground && !this.crashed) for (const f of this.t.fans) {           // held up by the wind, along the line of the jump
      const d = this.x - f.a; if (d < 0.5 || this.x > f.b - 3) continue;
      const off = f.y + f.m * d - f.k * d * d + RIDE - this.y; if (off > 9) continue;
      this.vy += clamp(G + 9 * off + 4 * ((f.m - 2 * f.k * d) * this.vx - this.vy), 0, 46) * h; if (this.vx < 14) this.vx += 9 * h; if (!this.blew) { this.blew = true; ev.push('fan'); }
    }
    if (this.ground) this.blew = false; if (this.belted) this.belted = Math.max(0, this.belted - h);
    if (this.boosting) this.boosting = Math.max(0, this.boosting - h);
    for (const [bx, by, r, roof] of BODY) {
      const rx = bx * cos - by * sin, ry = bx * sin + by * cos;
      for (const { nx, ny, pen, g } of this.touch(this.x + rx, this.y + ry, r, cs)) {
        this.x += nx * pen; this.y += ny * pen;
        const qx = rx - nx * r, qy = ry - ny * r, mv = this.drift(g, this.x + qx, this.y + qy, MOVE), vx = this.vx - this.w * qy - mv[0], vy = this.vy + this.w * qx - mv[1], vn = vx * nx + vy * ny;
        if (vn < -6 && !this.crashed) { this.knock = { x: bx, y: by, k: -vn }; ev.push('dent'); }
        if (vn < 0) {
          const rn = qx * ny - qy * nx, j = -vn * 1.25 / (1 + rn * rn / INERTIA);
          this.hit(qx, qy, nx, ny, j);
          const vt = vx * ny - vy * nx; this.hit(qx, qy, ny, -nx, clamp(-vt * 0.4, -j * 0.35, j * 0.35));
          if (vn < -4) ev.push('bump');
        }
        if (g.soft && g.kind === 'edge') { this.vx = Math.min(this.vx, -2.5); this.w *= 0.4; }
        else if (roof && !this.crashed) { this.crashed = true; ev.push('crash'); }
      }
    }
    if (this.ground) {
      if (wasAir > 0.25 && !this.crashed) {
        const flips = Math.floor(Math.abs(this.rot) / (Math.PI * 2) + 0.22);
        const off = Math.abs(Math.sin(this.a - Math.atan2(-face.nx, face.ny))), neat = off < 0.16 && wasAir > 0.45;
        if (flips || neat) { const b = flips * 4 + (neat ? 2 : 0), v = Math.max(0, Math.min(b, 27 - speed)); this.vx += face.ny * v; this.vy -= face.nx * v; }
        ev.push('land'); if (flips) { ev.push('flip'); this.gotFlips = flips; } if (neat) ev.push('neat');
      }
      this.airT = 0; this.rot = 0; this.steered = false;
    } else { this.airT += h; this.rot += this.w * h; if (was && !wasAir && this.vy > 5 && this.loop === undefined) ev.push('jump'); }
    const tilt = this.crashed ? 0 : (input.back ? 1 : 0) - (input.fwd ? 1 : 0), top = 8.5 * k.spin;
    if (tilt) { if (tilt !== this.leant) this.lean = 0; this.lean = Math.min(0.3, this.lean + h); this.leant = tilt; } else this.lean = Math.max(0, this.lean - 1.5 * h);      // seconds held: a tap is a nudge, a hold winds up into a flip
    if (!this.ground) {
      if (tilt) { this.steered = true; if (this.w * tilt < top) this.w += tilt * (11 + 17 * Math.min(1, this.lean / 0.3)) * k.spin * h; }
      else this.w *= Math.exp(-(this.steered ? 7 : 0.4) * h);                 // Nothing levels the car: it keeps turning the way it left the ramp until the driver leans, and then stops turning when they let go
    } else if (tilt) this.w += tilt * (2.5 + 3 * Math.min(1, this.lean / 0.3)) * h;
    else if (this.ground === 1 && !this.crashed) {                            // on one wheel, settle back onto two
      const T2 = Math.PI * 2, off = ((Math.atan2(-face.nx, face.ny) - this.a) % T2 + T2 * 1.5) % T2 - Math.PI;
      if (Math.abs(off) < 1.4) this.w += (off * 45 - this.w * 5) * h;
    }
    this.w = clamp(this.w, -12, 12);
    this.x += this.vx * h; this.y += this.vy * h; this.a += this.w * h;
    const r = this.t.zAt(this.x), z = this.loop !== undefined && this.ground ? this.contactZ : r.z;
    this.z += (z - this.z) * (1 - Math.exp(-14 * h)); this.yaw += (r.yaw - this.yaw) * (1 - Math.exp(-14 * h));
    while (this.cp < this.t.cps.length - 1 && this.x > this.t.cps[this.cp + 1].x && !this.crashed) { this.cp++; ev.push('cp'); }
    if (this.y < FLOOR + 0.5 || this.x < -2) ev.push('fell');
    return ev;
  }
}
