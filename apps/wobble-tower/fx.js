// Things that fly, puff and flap. One pool of round toy puffs does for dust, smoke, sweat and confetti.
import { BoxGeometry, Color, ConeGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshLambertMaterial, SphereGeometry, mergeGeometries } from './vendor/three.js';
import { paint } from './furniture.js';
const MOST = 180, m4 = new Matrix4(), col = new Color(), rnd = (a, b) => a + Math.random() * (b - a);
const ball = (r, x, y, z, c, sx = 1, sy = 1, sz = 1) => paint(new SphereGeometry(r, 14, 10).scale(sx, sy, sz).translate(x, y, z), c);

export function shoeModel() { return mergeGeometries([paint(new BoxGeometry(0.42, 0.05, 0.2).translate(0, -0.1, 0), '#fff'), ball(0.13, 0.12, -0.02, 0, '#f0463c', 1.1, 0.75, 0.8), ball(0.14, -0.1, 0.03, 0, '#f0463c', 0.85, 1, 0.72), paint(new BoxGeometry(0.1, 0.03, 0.17).translate(0.04, 0.06, 0), '#fff')]).scale(1.25, 1.25, 1.25); }
function pigeon(mat) {
  const g = new Group(), b = new Mesh(mergeGeometries([ball(0.2, 0, 0.2, 0, '#8b93ad', 1.25, 1, 0.9), ball(0.12, 0.2, 0.42, 0, '#5d6a92'), ball(0.1, 0.16, 0.31, 0, '#4fae94', 1.1, 0.8, 1), paint(new ConeGeometry(0.035, 0.1, 8).rotateZ(-1.57).translate(0.35, 0.41, 0), '#ffb03a'), ball(0.04, 0.25, 0.46, 0.09, '#fff'), ball(0.022, 0.27, 0.46, 0.125, '#35204d'), ball(0.04, 0.25, 0.46, -0.09, '#fff'), paint(new BoxGeometry(0.22, 0.05, 0.16).rotateZ(0.2).translate(-0.3, 0.2, 0), '#5d6a92'), paint(new BoxGeometry(0.03, 0.1, 0.03).translate(0.03, 0.02, 0.06), '#ff7f6b'), paint(new BoxGeometry(0.03, 0.1, 0.03).translate(0.03, 0.02, -0.06), '#ff7f6b')]), mat);
  const wing = s => { const w = new Mesh(ball(0.17, 0, 0, s * 0.15, '#6f79a0', 1.1, 0.25, 1), mat); w.position.set(-0.02, 0.27, s * 0.12); return w; }; g.add(b, g.left = wing(1), g.right = wing(-1)); g.scale.setScalar(1.25); return g;
}
export class Fx {
  constructor(stage) {
    this.stage = stage; this.mat = new MeshLambertMaterial({ vertexColors: true }); this.puffs = []; this.flights = []; this.birds = new Map(); this.shoes = new Map(); this.cloud = null; this.blow = null;
    const m = this.mesh = new InstancedMesh(new SphereGeometry(1, stage.weak ? 10 : 16, stage.weak ? 8 : 12), new MeshLambertMaterial(), MOST); m.frustumCulled = false; m.count = 0; m.setColorAt(0, col); stage.scene.add(m); this.shoeGeo = shoeModel();
  }
  puff(x, y, z, o = {}) { if (this.puffs.length >= MOST - 40) this.puffs.shift(); this.puffs.push({ x, y, z, vx: 0, vy: 0, vz: 0, g: 0, r: 0.1, life: 0.6, t: 0, c: '#fff', ...o }); }
  burst(x, y, n, o = {}, speed = 2) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(0.3, 1) * speed; this.puff(x, y, rnd(-0.2, 0.5), { vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rnd(0.05, 0.13), life: rnd(0.35, 0.8), ...o, c: Array.isArray(o.c) ? o.c[i % o.c.length] : o.c || '#fff' }); } }
  confetti(x, y, n = 60) { this.burst(x, y, n, { c: ['#f0463c', '#ffc531', '#3a7df0', '#23a860', '#ff7fb0'], g: -5, life: 2.2, r: 0.07 }, 6); }
  // Something thrown from the background, growing as it comes. from and to are [x, y, z]; done() runs when it arrives.
  fly(kind, from, to, secs, wait, done) {
    const o = kind === 'pigeon' ? pigeon(this.mat) : kind === 'smoke' ? new Mesh(mergeGeometries([ball(0.2, 0, 0, 0, '#35204d'), paint(new BoxGeometry(0.06, 0.12, 0.06).translate(0, 0.22, 0), '#ffc531')]), this.mat) : new Mesh(kind.isBufferGeometry ? kind : this.shoeGeo, this.mat);
    o.visible = false; this.stage.scene.add(o); this.flights.push({ kind, o, from, to, secs, t: -wait, done });
  }
  // The gust, for as long as it blows.
  wind(way, secs) { this.blow = { way, t: 0, secs }; }
  smoke(on) { if (on && !this.cloud) this.cloud = Array.from({ length: 34 }, (_, i) => ({ u: rnd(-1.5, 1.5), v: rnd(-1.3, 0.9), z: rnd(0.55, 1.1), r: rnd(0.42, 0.72), ox: 0, oy: 0, s: i * 1.7, c: ['#8d86a3', '#a49dba', '#776f90'][i % 3] })); if (!on) this.cloud = null; }
  // A finger fans the smoke away from where it moves.
  fan(x, y) { if (!this.cloud) return; for (const q of this.cloud) { const dx = q.X - x, dy = q.Y - y, d = Math.hypot(dx, dy); if (d < 0.9) { q.ox += dx / (d + 0.1) * 0.35; q.oy += dy / (d + 0.1) * 0.35; q.r *= 0.93; } } }
  // birds: [[id, x, y, seconds]], shoes: [[id, x, y, turn]]
  sync(birds, shoes, dt) {
    const T = this.stage.time, seen = new Set();
    for (const [id, x, y, t] of birds) { let g = this.birds.get(id); if (!g) { g = pigeon(this.mat); this.birds.set(id, g); this.stage.scene.add(g); } seen.add(id); const f = t > 0.8 ? Math.max(0, Math.sin((t - 0.8) * 4.5)) : 0, k = Math.sin(T * 38) * f; g.position.set(x + this.stage.bend(y), y + f * 0.05, 0.15); g.left.rotation.x = -k * 1.2; g.right.rotation.x = k * 1.2; g.rotation.y = Math.sin(t * 1.1) * 0.7; g.last = [x, y]; }
    for (const [id, g] of this.birds) if (!seen.has(id)) { this.birds.delete(id); this.stage.scene.remove(g); if (g.last) { this.fly('pigeon', [...g.last, 0.2], [g.last[0] + 5, g.last[1] + 4, -5], 1.1, 0); this.burst(...g.last, 5, { c: '#fff', g: -1 }, 1.2); } }
    seen.clear(); for (const [id, x, y, a] of shoes) { let g = this.shoes.get(id); if (!g) { g = new Mesh(this.shoeGeo, this.mat); this.shoes.set(id, g); this.stage.scene.add(g); this.burst(x, y, 6, { c: '#ffe08a' }, 3); } seen.add(id); g.position.set(x, y, 0.1); g.rotation.z = a; }
    for (const [id, g] of this.shoes) if (!seen.has(id)) { this.shoes.delete(id); this.stage.scene.remove(g); this.burst(g.position.x, g.position.y, 5); }
  }
  frame(dt, top) {
    const T = this.stage.time; for (const f of [...this.flights]) {
      f.t += dt; if (f.t < 0) continue; const u = Math.min(1, f.t / f.secs), [x, y, z] = f.from, [X, Y, Z] = f.to, up = f.kind === 'pigeon' ? 0.5 : 1.6; f.o.visible = true; f.o.position.set(x + (X - x) * u, y + (Y - y) * u + Math.sin(u * Math.PI) * up, z + (Z - z) * u);
      if (f.kind === 'pigeon') { const k = Math.sin(T * 34); f.o.left.rotation.x = -k; f.o.right.rotation.x = k; f.o.rotation.y = X < x ? 2.6 : 0.5; } else { f.o.rotation.z += dt * 13; f.o.rotation.x += dt * 5; if (f.kind === 'smoke' && Math.random() < 0.5) this.puff(f.o.position.x, f.o.position.y, f.o.position.z, { c: '#a49dba', r: 0.1 }); }
      if (u >= 1) { this.stage.scene.remove(f.o); this.flights.splice(this.flights.indexOf(f), 1); f.done?.(); }
    }
    const b = this.blow; if (b) { b.t += dt; if (Math.random() < 0.7) { const y = top + rnd(-3, 2.5); this.puff(-b.way * 3.4, y, rnd(-0.8, 1), { vx: b.way * rnd(7, 11), r: rnd(0.03, 0.06), long: 9, life: 0.7, c: '#fff' }); } if (b.t > b.secs) this.blow = null; }
    let n = 0; const M = this.mesh, put = (x, y, z, rx, ry, c) => { if (n >= MOST) return; m4.makeScale(rx, ry, ry).setPosition(x, y, z); M.setMatrixAt(n, m4); M.setColorAt(n++, col.set(c)); };
    this.puffs = this.puffs.filter(p => (p.t += dt) < p.life); for (const p of this.puffs) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const k = 1 - Math.pow(p.t / p.life, 2), r = p.r * k * (p.grow ? 0.4 + p.t / p.life * p.grow : 1); put(p.x, p.y, p.z, r * (p.long || 1), r, p.c); }
    if (this.cloud) { const k = Math.min(1, (this.cloud.t = (this.cloud.t || 0) + dt) * 4) * Math.min(1, this.cloud.left ?? 1); for (const q of this.cloud) { q.X = q.u + q.ox + Math.sin(T * 0.9 + q.s) * 0.08; q.Y = top + q.v + q.oy + Math.cos(T * 0.8 + q.s) * 0.08; put(q.X, q.Y, q.z, q.r * k, q.r * k, q.c); } }
    M.count = n; M.instanceMatrix.needsUpdate = true; if (M.instanceColor) M.instanceColor.needsUpdate = true;
  }
  clear() { for (const g of [...this.birds.values(), ...this.shoes.values(), ...this.flights.map(f => f.o)]) this.stage.scene.remove(g); this.birds.clear(); this.shoes.clear(); this.flights = []; this.puffs = []; this.cloud = this.blow = null; }
}
