// Ball play: she heads the ball up on her horn, passes it to her friend, and has a go at the rainbow hoop. Any throw that is roughly right goes in.
import { Group, Vector3 } from './vendor/three.js';
import { ball, Build, ring, tube } from './shapes.js';
import { RAINBOW } from './things.js';
import { blob } from './room.js';
import { buzz, horn, S, say } from './sound.js';
import { clamp, pick, rand } from './brain.js';
const G = 6.2, HEAD = 1.62, MAX = 9;               // softer gravity than a real ball, so there is time to see it and tap it
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const hoop = () => { const b = new Build(); RAINBOW.slice(0, 5).forEach((c, i) => b.add(ring(0.46 + i * 0.045, 0.027, 6.2832, 56), c)); for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.52; b.add(ball(0.05, 14, 10), '#ffffff', { at: [Math.sin(a) * 0.68, Math.cos(a) * 0.68, 0.02] }); } return b.mesh(1); };
export class BallGame {
  constructor(play) {
    const w = this.w = play.w; this.p = play; this.n = 0; this.best = 0; this.goals = 0; this.wait = 0; const st = w.stage, up = st.cam.aspect < 1; this.at = up ? V(0.86, 2.15, -0.75) : V(1.75, 1.75, -0.7); this.home = up ? 0.72 : 0.95;
    const g = this.g = new Group(); this.ring = hoop(); this.ring.position.y = this.at.y; g.add(this.ring, new Build().add(tube(0.035, this.at.y - 0.62), '#ffffff', { at: [0, (this.at.y - 0.62) / 2, 0] }).add(ball(0.24), '#ffd23c', { at: [0, 0.03, 0], size: [1, 0.22, 1] }).mesh(0.8), blob(0.9, 0.7, 0.45)); g.position.set(this.at.x, 0, this.at.z); g.rotation.y = -0.12; g.scale.setScalar(0.01); this.grow = 0; this.spin = 0; st.scene.add(g);
    w.view(up ? 0.05 : 0.25, 0.1, st.fit(8.2, 1.5), 9e9, up ? 1.2 : 1.12); this.turn = w.brain; const k = w.sides(); w.brain.run(this.player(w.brain, k), 'toy'); if (w.mate) w.brain2.run(this.player(w.brain2, -k), 'toy');
  }
  get b() { return this.p.ball; }
  stop() { this.w.stage.scene.remove(this.g); this.g.traverse(o => o.geometry?.dispose()); this.w.viewOff(); }
  other(br) { const w = this.w; return w.mate ? (br === w.brain ? w.brain2 : w.brain) : br; }
  // Send the ball so that it is at `to` after `T` seconds.
  send(to, T = 1.15) { const b = this.b; b.v.set((to.x - b.at.x) / T, (to.y - b.at.y) / T + G * T / 2, (to.z - b.at.z) / T); b.sv += 5; this.scored = false; }
  shoot() { this.send(this.at, 1.05); this.aimed = true; }
  // Where and when it comes down to head height.
  lands(h = HEAD) { const b = this.b, d = b.v.y * b.v.y + 2 * G * (b.at.y - h), t = d < 0 ? 0 : (b.v.y + Math.sqrt(d)) / G; return { x: clamp(b.at.x + b.v.x * t, -2.4, 2.4), z: clamp(b.at.z + b.v.z * t, -0.6, 1.5), t }; }
  nearest() { const q = this.lands(), w = this.w, d = br => Math.hypot(br.u.pos.x - q.x, br.u.pos.z - q.z); this.turn = w.mate && d(w.brain2) < d(w.brain) ? w.brain2 : w.brain; }
  // ---- the finger let go. A flick that points anywhere near the hoop goes to the hoop, and a tap or anything else goes to a friend.
  thrown(vx, vy) {
    const b = this.b, w = this.w, a = w.stage.screen(b.at), h = w.stage.screen(this.at), sp = Math.hypot(vx, vy), ex = h[0] - a[0], ey = h[1] - a[1]; this.wait = 0; this.n = 0; S.swish();
    if (sp > 0.9 && (vx * ex + vy * ey) / (sp * (Math.hypot(ex, ey) || 1)) > 0.86) { this.shoot(); this.nearest(); return; }
    if (sp < 0.9 && Math.hypot(ex, ey) < 1.15 * w.stage.h / 7 / w.stage.narrow) { this.spin = 9; this.shoot(); this.nearest(); return; }   // the ball was in front of the hoop
    if (sp < 0.9) { this.nearest(); const u = this.turn.u; this.send(V(u.pos.x, HEAD + 0.15, u.pos.z + 0.5), 1.0); horn(0); return; }
    b.v.set(clamp(vx, -3.2, 3.2), clamp(-vy * 0.8 + 2.4, 2.4, 5), clamp(vy * 0.35, -1.4, 0.6)); this.scored = false; this.aimed = false; this.nearest();
  }
  tap(x, y) { const st = this.w.stage, h = st.screen(this.at), R = st.h / 7 / st.narrow; if (Math.hypot(h[0] - x, h[1] - y) < 0.8 * R) { this.spin = 9; this.shoot(); S.swish(); this.wait = 0; this.nearest(); return true; } return false; }
  goal() {
    const w = this.w, b = this.b; this.scored = true; this.goals++; this.spin = 14; [0, 2, 4, 7].forEach((n, i) => w.later(i * 0.09, () => horn(n))); buzz([20, 30, 20, 30, 40]); for (let i = 0; i < 3; i++) w.later(i * 0.15, () => w.fx.burst(i % 2 ? 'heart' : 'star', this.at, 12, { color: RAINBOW, speed: 2.4, life: 1.4 })); w.earn(2, this.at); w.love(2, 3, this.at); this.joy = 1.3; say('giggle');
    this.send(V(this.w.mate ? 0 : -0.2, 0.25, 1.05), 1.25); this.scored = true; this.nearest();                     // and it bounces back to the front
  }
  update(dt) {
    const b = this.b; if (!b) return; if (this.grow < 1) { this.grow = Math.min(1, this.grow + dt * 2.2); const k = this.grow - 1; this.g.scale.setScalar(Math.max(0.01, 1 + 2.7 * k ** 3 + 1.7 * k * k)); }
    this.spin *= Math.exp(-dt * 1.6); this.ring.rotation.z += this.spin * dt; this.ring.scale.setScalar(1 + Math.min(0.15, this.spin * 0.012)); if (this.joy > 0) this.joy -= dt; if (b.free && !this.scored && b.at.distanceTo(this.at) < 0.30) this.goal();
    if (this.scored || (b.at.y < 0.5 && b.v.y <= 0)) this.aimed = false;
    if (b.free && b.at.y < 0.4 && b.at.z < -0.1) b.v.z += dt * 2.5;   // it never gets stuck at the back
    if (b.free && b.v.length() > 2.2 && Math.random() < dt * 14) this.w.fx.burst('spark', b.at, 1, { color: pick(RAINBOW), size: 0.15, speed: 0.2, life: 0.6 });
  }
  // ---- what each friend does
  *player(br, side) {
    const w = this.w, u = br.u, b = this.b, at = V(); yield 0.3; while (true) {
      br.eye = b.at; if (this.joy > 0.9 && u.lift <= 0) { br.goal = null; br.jx = { happy: 1, lid: 1, mouth: 0.8 }; u.hop(2.3); S.hop(); yield 0.35; continue; }
      if (b.held) { br.goal = null; br.face = clamp((b.at.x - u.pos.x) * 0.5, -0.6, 0.6); u.pose = 'bow'; br.jx = { wide: 0.8, earL: -0.3, earR: -0.3 }; let k = side > 0 ? 1 : 0; while (b.held) { yield 0.12; u.bump('sway', k++ % 2 ? 0.7 : -0.7); } u.pose = 'stand'; br.jx = {}; continue; }
      if (this.turn !== br) { const o = this.other(br), to = o.goal || o.u.pos, near = Math.hypot(to.x - side * this.home, to.z - 0.2) < 1.15, x = side * (this.home + (near ? 0.5 : 0)), z = near ? -0.45 : 0.2; if (o !== br && Math.hypot(u.pos.x - o.u.pos.x, u.pos.z - o.u.pos.z) < 1.3) br.goal = null; else if (Math.hypot(u.pos.x - x, u.pos.z - z) > 0.25) br.goal = { x, z, run: 1, near: 0.12 }; else { br.goal = null; br.face = clamp((b.at.x - u.pos.x) * 0.6, -0.7, 0.7); } br.jx = { wide: 0.5, smile: 1 }; yield 0.06; continue; }
      const resting = b.at.y < 0.5 && Math.abs(b.v.y) < 1.2; if (resting) {
        // Her friend out there may want a go: wait a little, looking up at whoever is watching.
        if (this.wait < 3.2 && b.at.z > 0.75) { br.goal = null; br.jx = { hRoll: Math.sin(this.wait * 2.4) * 0.22, wide: 0.5 }; if (!this.wait) say('ask'); this.wait += 0.1; br.face = clamp((b.at.x - u.pos.x) * 0.5, -0.6, 0.6); if (Math.hypot(u.pos.x - b.at.x, u.pos.z - b.at.z) < 0.75) { br.goal = { x: b.at.x, z: b.at.z - 1.0, near: 0.15 }; } yield 0.1; continue; }
        let t = 0; while (b.free && t < 3) { const dx = b.at.x - u.pos.x, dz = b.at.z - u.pos.z; if (Math.hypot(dx, dz) < 0.86) break; br.goal = { x: b.at.x, z: b.at.z - 0.3, run: 1, near: 0.2, flow: 1 }; yield 0.03; t += 0.03; } br.goal = null; if (!b.free || b.at.y > 0.7) continue; br.face = Math.atan2(b.at.x - u.pos.x, b.at.z - u.pos.z); br.jx = { neck: 0.65, nod: 0.25 }; yield 0.24; u.bump('nod', -9); br.jx = {}; if (!b.free) continue; this.wait = 0; this.n = 0; S.bounce(2); this.pass(br); yield 0.3; continue;
      }
      // Get under it, then up it goes.
      const q = this.lands(); br.jx = { nod: -0.15, mouth: 0.4, wide: 0.5 }; const dx = q.x - u.pos.x, dz = q.z - 0.48 - u.pos.z, d = Math.hypot(dx, dz); if (d > 1.1) br.goal = { x: q.x, z: q.z - 0.48, run: 1, near: 0.3, flow: 1 };
      else { br.goal = null; const k = Math.min(1, 0.075 / (d || 1)); u.pos.x += dx * k; u.pos.z += dz * k; u.speed = d > 0.08 ? 0.28 : 0; br.face = clamp(dx * 0.9 + (this.other(br).u.pos.x - u.pos.x) * 0.2, -0.7, 0.7); }   // close by she sidesteps, still facing the front
      u.world('head', V(0, 1.55, 0.55), at); if (!this.aimed && b.v.y < 0 && b.at.y < at.y + 0.34 && b.at.y > at.y - 0.45 && Math.hypot(b.at.x - at.x, b.at.z - at.z) < 0.55) { br.goal = null; this.n++; this.best = Math.max(this.best, this.n); horn(Math.min(9, this.n)); buzz(10); u.bump('nod', -8); u.bump('squash', -2); u.bump('glow', 6); if (u.lift <= 0) u.hop(1.5); w.fx.burst('star', b.at, 3 + Math.min(8, this.n), { color: RAINBOW, speed: 1.2 + this.n * 0.12, size: 0.16 }); if (this.n % 3 === 0) { w.love(1, 2, b.at); w.earn(1, b.at); say(pick(['happy', 'giggle'])); } this.pass(br); br.jx = { happy: 1, lid: 1, mouth: 0.6 }; yield 0.32; br.jx = {}; continue; }
      yield 0.03;
    }
  }
  pass(br) {
    const o = this.other(br); this.aimed = false; if (this.n && this.n % 4 === 0) { this.shoot(); this.turn = o; return; } if (this.n >= MAX) { this.n = 0; this.wait = 0; this.send(V(rand(-0.2, 0.2), 0.2, 1.2), 1.0); return; }
    if (o === br) { const u = br.u; this.send(V(clamp(u.pos.x + rand(-0.55, 0.45), -0.9, 0.7), HEAD, clamp(u.pos.z + 0.5 + rand(-0.15, 0.15), 0.4, 1.0)), 1.2); return; } this.turn = o; this.send(V(clamp(o.u.pos.x, -1.3, 1.3), HEAD, clamp(o.u.pos.z + 0.48, 0.3, 1.1)), 1.25);
  }
}
