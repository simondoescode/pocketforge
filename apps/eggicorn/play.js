// The toys. Each one listens to the finger and has a script for what she does with it.
import { Group, Vector3 } from './vendor/three.js';
import { bubbleWand, cloudToy, KEYS, keyColour, piano, RAINBOW, ribbonStick, starBall, trampoline, trampSheet } from './things.js';
import { blob, PLACES } from './room.js';
import { Ribbon } from './fx.js';
import { GAMES } from './games.js';
import { BallGame } from './ballgame.js';
import { note, S, say } from './sound.js';
import { clamp, pick, rand } from './brain.js';
const FLOOR = 0, WALL = 3.45;

class Ball {                                       // the star ball, and the squeaky cloud, which is softer and floatier
  constructor(p, soft) { this.p = p; this.soft = soft; this.r = soft ? 0.19 : 0.19; this.mesh = soft ? cloudToy() : starBall(); this.at = this.mesh.position; this.v = new Vector3(); this.shade = blob(0.5, 0.5, 0.45); p.w.stage.scene.add(this.mesh, this.shade); this.at.set(0.7, 2.6, 1.2); this.sq = 0; this.sv = 0; }
  get free() { return !this.held && !this.carried; }
  update(dt) {
    const a = this.at, v = this.v, w = this.p.w; if (this.free) { v.y -= (this.soft ? 4.2 : this.p.game ? 6.2 : 9) * dt; a.addScaledVector(v, dt); if (this.soft) v.multiplyScalar(Math.exp(-dt * 0.9)); if (a.y < this.r) { a.y = this.r; if (v.y < -0.5) { this.soft ? (S.squeak(rand(0.9, 1.15)), this.sv += 6) : S.bounce(-v.y); this.sv += -v.y * 1.5; v.y *= this.soft ? -0.45 : -0.68; } else v.y = 0; const k = Math.exp(-dt * (this.soft ? 3 : 0.9)); v.x *= k; v.z *= k; } const wall = Math.min(WALL, w.stage.span(0.8) + 0.9); if (Math.abs(a.x) > wall) { a.x = Math.sign(a.x) * wall; v.x *= -0.7; S.bounce(1); } if (a.z < -1.4) { a.z = -1.4; v.z = Math.abs(v.z) * 0.7; } if (a.z > 1.55) { a.z = 1.55; v.z = -Math.abs(v.z) * 0.6; } this.mesh.rotation.z -= v.x * dt / this.r * (this.soft ? 0.1 : 1); this.mesh.rotation.x += v.z * dt / this.r * (this.soft ? 0 : 1); if (this.soft) this.mesh.rotation.z *= 0.97; }
    this.sv += (-this.sq * 180 - this.sv * 9) * dt; this.sq += this.sv * dt; const q = clamp(this.sq * 0.25, -0.35, 0.35); this.mesh.scale.set(1 + q * 0.5, 1 - q, 1 + q * 0.5); this.shade.position.set(a.x, 0.007, a.z); this.shade.material.opacity = 0.45 * clamp(1.3 - a.y * 0.6, 0.1, 1);
  }
  drop() { this.p.w.stage.scene.remove(this.mesh, this.shade); }
}
export class Play {
  constructor(w) { this.w = w; this.kind = null; this.bubbles = []; this.trail = []; this.pops = 0; }
  get b() { return this.w.brain; }
  start(kind) {
    this.stop(kind); this.kind = kind; const w = this.w; this.t = 0; this.active = 0; w.brain.grant(kind); if (w.room.things.chest) { w.room.things.chest.open = true; S.creak(); w.later(1.1, () => { w.room.things.chest.open = false; }); }
    if (GAMES.includes(kind)) { this.ball?.drop(); this.ball = null; w.games.start(kind); return; }
    if (kind === 'ball' || kind === 'cloud') { if (!this.ball || this.ball.soft !== (kind === 'cloud')) { this.ball?.drop(); this.ball = new Ball(this, kind === 'cloud'); } this.ball.held = this.ball.carried = false; this.ball.at.set(0.75, 2.3, 1.25); this.ball.v.set(-0.2, 0, 0); this.catching(); }
    if (kind === 'wand') { this.stick = bubbleWand().mesh(1.4); this.tip = new Vector3(1.0, 1.2, 1.5); w.stage.scene.add(this.stick); for (let i = 0; i < 5; i++) w.later(i * 0.25, () => this.kind === 'wand' && this.blow(new Vector3(0.6, 1.1, 1.2))); w.brain.run(this.popping(), 'toy'); }
    if (kind === 'ribbon') { this.stick = ribbonStick().mesh(1.2); this.tip = new Vector3(0.7, 1.3, 1.25); w.stage.scene.add(this.stick); this.ribbon ??= new Ribbon(w.stage.scene, RAINBOW); this.ribbon.start(this.tip); this.turned = 0; w.brain.run(this.chasing(), 'toy'); }
    if (kind === 'piano') { this.big = piano(); this.big.position.set(PLACES.piano[0], 0, PLACES.piano[1] + 0.3); w.stage.scene.add(this.big); this.keyed = []; w.brain.run(this.tunes(), 'toy'); w.view(0, 0.3, 8.6, 900); }
    if (kind === 'trampoline') { this.big = new Group(); this.sheet = trampSheet(); const s = blob(2.1, 1.9, 0.5); this.big.add(trampoline(), this.sheet, s); this.big.position.set(0, 0, 0.35); w.stage.scene.add(this.big); w.brain.run(this.jumping(), 'toy'); w.view(0, 0.3, 8.0, 900, 1.35); }
    if (this.big) { this.big.scale.setScalar(0.01); this.grow = 0; } if (w.mate && kind !== 'ball' && kind !== 'cloud') w.brain2.run(this.watching(w.brain2), 'toy');
  }
  catching() { const w = this.w; if (this.kind === 'ball') this.game = new BallGame(this); else { w.brain.run(this.fetch(), 'toy'); if (w.mate) w.brain2.run(this.watching(w.brain2), 'toy'); } }
  // Her friend watches from the side, and cheers.
  *watching(b) { const w = this.w, u = b.u, x = -w.sides() * (this.kind === 'trampoline' ? 1.62 : this.kind === 'piano' ? 1.5 : 1.25); yield* b.go(x, this.kind === 'trampoline' ? -0.35 : -0.25, { run: 1 }); yield* b.turn(-Math.sign(x) * 0.6); while (true) { b.eye = this.ball?.at || this.tip || w.u.headAt(new Vector3()); b.jx = { hRoll: rand(-0.2, 0.2), happy: 0.4, smile: 1 }; yield rand(1, 2); if (Math.random() < 0.35) { b.jx = { happy: 1, lid: 1, mouth: 0.7 }; u.hop(2); S.hop(); yield 0.7; } } }
  stop(next) { this.w.care?.stop(); this.w.games?.stop(); const s = this.w.stage.scene; if (this.stick) { s.remove(this.stick); this.stick = null; } if (this.big) { s.remove(this.big); this.big = null; this.w.viewOff(); } if (this.ribbon) this.ribbon.mesh.visible = false; this.tip = null; this.game?.stop(); this.game = null; for (const b of [this.w.brain, this.w.brain2]) if (b.name === 'toy') b.stop(); if (this.ball && !['ball', 'cloud'].includes(next)) { if (this.ball.at.y < 3) this.w.fx.burst('puff', this.ball.at, 5, { color: '#ffffff', size: 0.2, speed: 0.8, g: -0.2 }); this.ball.drop(); this.ball = null; }   // the ball always goes away with its game: it must never be left in her mouth
    this.kind = null; this.w.toyOff(); }
  tidy() { this.stop(); this.ball?.drop(); this.ball = null; this.bubbles.forEach(b => { b.life = 0; }); this.bubbles = []; }
  // ---- the finger. Returns true when the toy wants it.
  down(x, y) {
    if (this.w.games.kind) { this.active = 0; return this.w.games.down(x, y); }
    this.trail = [[x, y, performance.now()]]; this.active = 0; const w = this.w, st = w.stage; for (const b of this.bubbles) { const [sx, sy] = st.screen(b.at); if (Math.hypot(sx - x, sy - y) < 34 + b.size * 90) { this.pop(b); return true; } }
    if (this.ball && this.ball.free) { const [sx, sy] = st.screen(this.ball.at); if (Math.hypot(sx - x, sy - y) < clamp(0.55 * st.h / 7 / st.narrow * 2, 46, 80)) { if (this.kind !== 'ball' && this.kind !== 'cloud') { if (this.kind || (!w.brain.idle && w.brain.name !== 'come')) return false; this.kind = this.ball.soft ? 'cloud' : 'ball'; this.t = 0; w.toyOn(this.kind); this.catching(); } this.ball.held = true; this.grab = [x, y]; if (this.ball.soft) { S.squeak(); this.ball.sv += 8; } else S.tap(); return true; } }
    if (this.kind === 'ball' || this.kind === 'cloud') { if (this.game?.tap(x, y)) return true; const h = w.brain.hit(x, y); if (h) return false; const g = st.ground(x, y); if (g && this.ball.free) { this.toss(g); return true; } return !!this.ball.held; }
    if (this.tip) { if (this.kind === 'ribbon' && w.brain.hit(x, y) && !this.hand) { /* still wave it */ } this.hand = true; this.wave(x, y); return true; }
    if (this.kind === 'piano') { const k = this.keyAt(x, y); if (k >= 0) { this.press(k, true); this.lastKey = k; return true; } return false; }
    if (this.kind === 'trampoline') { this.boost = 1; S.tap(); return true; } return false;
  }
  move(x, y) { if (this.w.games.kind) { this.active = 0; return this.w.games.move(x, y); } this.trail.push([x, y, performance.now()]); if (this.trail.length > 6) this.trail.shift(); this.active = 0; if (this.ball?.held) return; if (this.hand) this.wave(x, y); if (this.kind === 'piano') { const k = this.keyAt(x, y); if (k >= 0 && k !== this.lastKey) { this.lastKey = k; this.press(k, true); } } }
  up(x, y) {
    if (this.w.games.kind) return this.w.games.up(x, y);
    this.hand = false; const b = this.ball; if (!b?.held) return; b.held = false; const a = this.trail[0], n = performance.now(), dt = Math.max(0.03, (n - a[2]) / 1000), k = 3.4 / this.w.stage.h, vx = (x - a[0]) / dt * k, vy = (y - a[1]) / dt * k; if (this.game) { this.game.thrown(vx, vy); return; } if (Math.hypot(vx, vy) < 0.7) b.v.set(rand(-1.6, 1.6), 3.4, rand(-1.8, -0.4)); else b.v.set(clamp(vx, -4.5, 4.5), clamp(-vy * 0.9 + 1.2, 0.5, 5.2), clamp(vy * 0.55 - 0.8, -3.6, 1.5)); S.swish(); this.thrown = true;
  }
  toss(g) { if (this.game) { this.game.send(new Vector3(clamp(g.x, -2, 2), 1.6, clamp(g.z, -0.3, 1.2)), 1.1); this.game.n = this.game.wait = 0; this.game.nearest(); S.swish(); return; } const b = this.ball, T = 0.75, d = g.clone().sub(b.at); b.v.set(clamp(d.x / T, -5, 5), b.soft ? 2.6 : 3.6, clamp(d.z / T, -5, 5)); S.swish(); this.thrown = true; }
  wave(x, y) { const p = this.w.stage.plane(x, y, this.kind === 'wand' ? 1.45 : 1.2); p.y = clamp(p.y + 0.25, 0.25, 3); if (this.kind === 'ribbon' && this.aim) { const a = Math.atan2(p.y - this.mid.y, p.x - this.mid.x); let d = a - (this.ang ?? a); d = Math.atan2(Math.sin(d), Math.cos(d)); this.turned += d; this.ang = a; this.mid.lerp(p, 0.06); } this.mid ??= p.clone(); this.aim = p; }
  keyAt(x, y) { const g = this.w.stage.ground(x, y, 0.11); if (!g) return -1; const k = Math.floor((g.x - this.big.position.x) / 0.235 + 4), z = g.z - this.big.position.z; return Math.abs(z) < 0.46 && k >= 0 && k < KEYS ? k : -1; }
  press(k, by) { S.key(k); const m = this.big.keys[k]; m.position.y = 0.06; this.w.later(0.16, () => { m.position.y = 0.085; }); this.w.fx.burst('note', new Vector3(m.position.x + this.big.position.x, 0.3, this.big.position.z), 1, { color: keyColour(k), size: 0.24, g: 0.6, speed: 0.7, life: 1.4 }); if (by) this.keyed.push(k); if (++this.pops % 10 === 0) { this.w.earn(1, m.getWorldPosition(new Vector3())); this.w.love(1, 1); } }
  blow(at) { if (this.bubbles.length > 13) return; const w = this.w, size = rand(0.20, 0.36), b = w.fx.add('bubble', at.clone(), { size, life: 9, color: pick(['#bfe9ff', '#ffd0ec', '#d9ccff', '#c9ffe9']), v: new Vector3(rand(-0.6, 0.6) - at.x * 0.3, rand(0.35, 0.8), rand(-0.7, -0.1)), g: 0, drag: 0.55, sway: 0.12 }); b.end = () => { this.bubbles = this.bubbles.filter(q => q !== b); }; this.bubbles.push(b); S.blow(); }
  pop(b, her) { const w = this.w; if (!this.bubbles.includes(b)) return; this.bubbles = this.bubbles.filter(q => q !== b); b.life = 0; S.pop(); w.fx.burst('spark', b.at, 6, { color: ['#fff', '#bfe9ff', '#ffd0ec'], speed: 1.3, size: 0.13, life: 0.6 }); if (her && ++this.pops % 3 === 0) { w.earn(1, b.at); w.love(1, 1); } }
  update(dt) {
    const w = this.w; this.t += dt; this.active += dt; w.games.update(dt); if (this.big && this.grow < 1) { this.grow = Math.min(1, this.grow + dt * 2.4); const g = this.grow; this.big.scale.setScalar(Math.max(0.01, 1 + 2.7 * (g - 1) ** 3 + 1.7 * (g - 1) ** 2)); }
    if (this.ball) { const b = this.ball; if (b.held) { const p = this.trail.at(-1), q = w.stage.plane(p[0], p[1], 1.2); q.y = Math.max(q.y, b.r); b.at.lerp(q, Math.min(1, dt * 22)); b.v.set(0, 0, 0); } else if (b.carried) { w.u.mouthAt(b.at); b.at.addScaledVector(new Vector3(Math.sin(w.u.heading), 0, Math.cos(w.u.heading)), 0.13); b.at.y -= 0.05; } b.update(dt); this.game?.update(dt); }
    if (this.tip) { const to = this.aim && this.hand ? this.aim : this.kind === 'wand' ? new Vector3(1.0 + Math.sin(this.t) * 0.05, 0.75 + Math.sin(this.t * 1.7) * 0.05, 1.5) : new Vector3(0.75 + Math.sin(this.t * 1.3) * 0.25, 1.05 + Math.sin(this.t * 2.1) * 0.2, 1.2); const was = this.tip.clone(); this.tip.lerp(to, Math.min(1, dt * 16)); this.going = this.tip.distanceTo(was) / Math.max(dt, 0.001); this.stick.position.copy(this.tip); this.stick.rotation.z = clamp((was.x - this.tip.x) * 3, -0.6, 0.6) - 0.25; if (this.kind === 'wand' && this.hand && (this.puff = (this.puff || 0) - dt) < 0) { this.puff = 0.2; this.blow(this.tip); } if (this.kind === 'ribbon') this.ribbon.update(this.tip, dt, this.t); }
    for (const b of this.bubbles) { b.at.x = clamp(b.at.x, -2.2, 2.2); if (b.at.y > 2.5) b.v.y -= dt * 1.1; if (b.at.y < 0.4) b.v.y += dt * 0.8; b.at.z = clamp(b.at.z, 0, 1.6); }
    if (this.kind && this.active > (this.game ? 24 : 45)) this.stop();
  }
  // ---- what she does
  *fetch() {
    const br = this.b, w = this.w, b = this.ball, u = w.u; yield 0.4;
    while (true) {
      br.eye = b.at; if (b.held) { u.pose = 'bow'; br.jx = { wide: 0.8, earL: -0.3, earR: -0.3 }; let k = 0; while (b.held) { yield 0.12; u.bump('sway', k++ % 2 ? 0.7 : -0.7); } u.pose = 'stand'; br.jx = {}; continue; }
      if (!this.thrown && Math.hypot(b.at.x - u.pos.x, b.at.z - u.pos.z) < 1.5 && b.v.length() < 0.8) { br.face = Math.atan2(b.at.x - u.pos.x, b.at.z - u.pos.z) * 0.6; yield 0.3; if ((this.waited = (this.waited || 0) + 0.3) > 7) { this.waited = 0; yield* this.nudge(); } continue; } this.waited = 0;
      say(this.thrown ? 'happy' : 'ask'); this.thrown = false; let t = 0; br.goal = { x: b.at.x, z: b.at.z, run: 1, near: 0.05, flow: 1 }; while (t < 7 && b.free) { const dx = b.at.x - u.pos.x, dz = b.at.z - u.pos.z, d = Math.hypot(dx, dz); if (d < 0.72 && b.at.y < 0.8) break; br.goal = { x: clamp(b.at.x + b.v.x * 0.25, -3.1, 3.1), z: clamp(b.at.z + b.v.z * 0.25 - 0.1, -1.3, 2.1), run: 1, near: 0.3, flow: 1 }; yield 0.03; t += 0.03; } br.goal = null; if (!b.free) continue;
      b.v.multiplyScalar(0.2); br.face = Math.atan2(b.at.x - u.pos.x, b.at.z - u.pos.z); br.jx = { neck: 0.7, nod: 0.3, mouth: 0.6 }; yield 0.26; if (!b.free) { br.jx = {}; continue; } b.carried = true; if (b.soft) { S.squeak(1.1); b.sv += 7; } else S.tap(); br.jx = { mouth: 0.5, happy: 0.7, lid: 0.3, nod: -0.1 }; br.eye = null; yield 0.12;
      if (b.soft) { u.pose = 'lie'; for (let i = 0; i < 3; i++) { yield 0.5; S.squeak(0.9 + i * 0.1); b.sv += 7; br.jx = { lid: 1, happy: 1, hRoll: i % 2 ? 0.2 : -0.2 }; } u.pose = 'stand'; }
      yield* br.go(rand(-0.3, 0.2), 1.05, { run: 1 }); yield* br.turn(0.15, 0.5); br.jx = { nod: 0.35 }; yield 0.15; b.carried = false; b.v.set(rand(0.2, 0.7), 1.3, 0.5); br.jx = {}; w.earn(2, b.at); w.love(1, 2, b.at); u.hop(2); S.hop(); say('nicker'); yield 0.5;
    }
  }
  *nudge() { const br = this.b, b = this.ball, u = this.w.u; yield* br.go(b.at.x - 0.1, b.at.z - 0.55); br.face = Math.atan2(b.at.x - u.pos.x, b.at.z - u.pos.z); br.jx = { neck: 0.65, nod: 0.25 }; yield 0.3; u.bump('nod', -9); if (b.free) { b.v.set(rand(-1.5, 1.5), 2.6, rand(-0.5, 0.8)); S.bounce(2); } br.jx = {}; yield 0.7; this.thrown = true; }
  *solo(br) { const b = this.ball; if (!b?.free) return; br.eye = b.at; yield* this.nudge(); yield* this.nudge(); this.thrown = false; br.eye = null; br.jx = { happy: 1, lid: 1 }; say('happy'); yield 0.6; }
  *popping() {
    const br = this.b, w = this.w, u = w.u, tip = new Vector3(); while (true) {
      const B = this.bubbles.filter(b => b.at.y < 2.7).sort((a, b) => Math.abs(a.at.x - u.pos.x) + a.at.y * 0.3 - Math.abs(b.at.x - u.pos.x) - b.at.y * 0.3)[0]; if (!B) { br.eye = this.hand ? this.tip : null; br.face = 0; yield 0.15; continue; }
      br.eye = B.at; br.goal = { x: clamp(B.at.x, -1.8, 1.8), z: clamp(B.at.z - 0.55, -0.6, 1.0), run: 1, near: 0.16 }; let t = 0; while (t < 1.6 && br.goal && this.bubbles.includes(B)) { br.goal.x = clamp(B.at.x, -1.8, 1.8); yield 0.04; t += 0.04; } br.goal = null; if (!this.bubbles.includes(B)) continue; br.face = clamp((B.at.x - u.pos.x) * 0.7, -0.6, 0.6); const high = B.at.y - 1.75; if (high > 0.1) { u.pose = high > 0.45 ? 'tuck' : 'rear'; u.hop(clamp(1.7 + high * 2.2, 1.7, 3.4)); S.hop(); } br.jx = { nod: high > 0 ? -0.1 : 0.5, mouth: 0.5 };
      for (t = 0; t < 0.75; t += 0.03) { u.tip.getWorldPosition(tip); const d = tip.distanceTo(B.at); if (t > 0.1) B.at.lerp(tip, 0.10); if (d < 0.26 || (t > 0.45 && d < 0.6)) { this.pop(B, true); u.bump('glow', 9); break; } yield 0.03; } if (t >= 0.75) this.pop(B, true); br.jx = { happy: 1, lid: 0.8 }; yield () => u.lift <= 0; u.pose = 'stand'; if (Math.random() < 0.3) say(pick(['giggle', 'happy'])); br.jx = {}; yield 0.12;
    }
  }
  *chasing() {
    const br = this.b, w = this.w, u = w.u; let busy = 0, n = 0; while (true) {
      const end = this.ribbon.pts[14]; br.eye = this.tip; const x = clamp(this.tip.x, -1.6, 1.6); if (Math.abs(this.turned) > 6.3) { this.turned = 0; say('giggle'); br.goal = null; yield* br.spin(); w.love(1, 2); w.fx.burst('star', u.headAt(new Vector3()), 6, { color: RAINBOW, size: 0.12 }); continue; }
      br.goal = Math.abs(x - u.pos.x) > 0.3 ? { x, z: 0.45, run: 1, near: 0.2 } : null; if (!br.goal) br.face = clamp((this.tip.x - u.pos.x) * 0.8, -0.8, 0.8); if (this.hand && this.going > 0.3) { busy += 0.1; if (busy > 5) { busy = 0; w.earn(1, this.tip); w.love(1, 2); } }
      if (!br.goal && this.going > 0.25 && Math.random() < 0.09) { const low = this.tip.y < 1.0; if (low) { u.pose = 'bow'; yield 0.25; } else u.pose = 'rear'; u.hop(low ? 2.0 : 2.4); S.hop(); br.jx = { mouth: 0.7, wide: 0.6 }; if (n++ % 2) say(pick(['happy', 'nicker'])); yield 0.12; yield () => u.lift <= 0; u.pose = 'stand'; br.jx = {}; } yield 0.1;
    }
  }
  *tunes() {
    const br = this.b, w = this.w, u = w.u, z = this.big.position.z - 0.28, xs = k => (k - 3.5) * 0.235; yield* br.go(xs(3), z, { run: 1 }); yield* br.turn(0, 0.4); let bored = 0; const map = [0, 1, 2, 4, 5, 7];
    while (true) { let k = this.keyed.shift(); if (this.keyed.length > 3) this.keyed.splice(0, this.keyed.length - 2); const own = k === undefined; if (own) { bored += 0.1; if (bored < 3.2) { yield 0.1; continue; } } else bored = 0; const list = own ? [...u.friend.tune.map(n => map[Math.min(5, n)] ?? 7), 4, 2, 0] : [k]; for (k of list) { if (own && this.keyed.length) break; const a = u.pos.x, b = xs(k); br.hold = true; br.jx = { hYaw: clamp((b - a) * 0.8, -0.5, 0.5), nod: 0.25, happy: own ? 0 : 1, lid: own ? 0 : 0.9 }; u.hop(1.5); for (let t = 0; t < 1; t += 0.09) { u.pos.x = a + (b - a) * t; yield 0.018; } u.pos.x = b; yield () => u.lift <= 0; if (own) this.press(k); u.bump('squash', 1.5); br.hold = false; yield 0.04; } br.jx = {}; if (own) { bored = -4; say('happy'); w.love(1, 2); } }
  }
  *jumping() {
    const br = this.b, w = this.w, u = w.u, c = this.big.position; yield* br.go(c.x + 0.2, c.z + 1.0, { run: 1 }); yield* br.turn(Math.PI, 0.4); let n = 0; try { br.hold = br.stay = true; const a = u.pos.clone(); u.hop(2.6); S.hop(); for (let t = 0; t < 1; t += 0.05) { u.pos.lerpVectors(a, new Vector3(c.x, 0.36, c.z), t); u.heading = Math.PI * (1 + t); yield 0.016; } u.heading = 0; let pow = 2.4; const sheet = this.sheet;
      while (true) { yield () => u.lift <= 0; S.boing(0.8 + pow * 0.12); let s = 0; for (let t = 0; t < 1; t += 0.13) { s = Math.sin(t * Math.PI) * 0.045 * pow; u.pos.y = 0.36 - s; sheet.position.y = 0.34; const P = sheet.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const r = Math.hypot(P.getX(i), P.getZ(i)); P.setY(i, -s * Math.max(0, 1 - r / 0.68)); } P.needsUpdate = true; yield 0.016; } u.pos.y = 0.36; const flip = this.boost && pow > 3.2; pow = clamp(pow + (this.boost ? 0.75 : -0.35), 2.4, 4.6); this.boost = 0; u.hop(pow); u.bump('squash', -2); u.pose = pow > 3 ? 'tuck' : 'stand'; br.jx = { mouth: pow > 3 ? 0.9 : 0.4, happy: 1, lid: pow > 3 ? 1 : 0.3, earOut: -0.4 }; if (++n % 5 === 0) { w.earn(1, u.pos); w.love(1, 2); } if (flip) { say('giggle'); w.fx.burst('star', u.headAt(new Vector3()), 8, { color: RAINBOW }); const T = pow / 9.5 * 2; for (let t = 0; t < 1; t += 0.018 / T) { u.heading = t * 6.283; yield 0.016; } u.heading = 0; } }
    } finally { br.hold = br.stay = false; u.pose = 'stand'; u.pos.y = 0; br.jx = {}; if (u.pos.distanceTo(c) < 0.6) u.pos.z = c.z + 0.95; }
  }
}
