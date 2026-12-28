// The gumball machine in the garage: a hundred bright balls under glass, a crank, and a chute that the prize rolls out of.
import * as T from './vendor/three.js';
import { part as P, merge, box, ball, tube, ring, lathe, slab } from './shapes.js';
import { GUMS } from './models.js';
const HALF = Math.PI / 2, FLOOR = -0.74;
export class Machine {
  constructor(shine) {
    this.group = new T.Group(); this.group.position.y = FLOOR; this.t = 9;  this.popped = true; const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.1, envMap: shine, envMapIntensity: 0.9 }), gold = '#ffc21a', red = '#ff2038';
    const body = [P(lathe([[0, 0], [0.95, 0], [1, 0.08], [0.85, 0.2], [0.4, 0.32], [0.34, 0.9], [0.55, 1.02], [0, 1.02]], 36), red), P(ring(0.93, 0.05, 36), gold, [0, 0.09, 0], [HALF, 0, 0]), P(lathe([[0, 1], [0.62, 1], [0.8, 1.12], [0.78, 1.95], [0.92, 2.05], [0.9, 2.16], [0, 2.16]], 36), red), P(ring(0.9, 0.045, 36), gold, [0, 2.1, 0], [HALF, 0, 0]), P(lathe([[0, 3.92], [0.52, 3.9], [0.6, 3.82], [0.56, 3.74], [0, 3.74]], 30), red), P(ball(0.15, 16), gold, [0, 4.02, 0]), P(box(0.62, 0.5, 0.1, 0.05, 2), '#dfe5ee', [0, 1.62, 0.78]), P(box(0.05, 0.16, 0.05, 0.01, 1), '#17121f', [0.2, 1.74, 0.83]), P(slab([[-0.24, 0], [0.24, 0], [0.2, 0.3], [-0.2, 0.3]], 0.26, 0.03, 0.02), '#dfe5ee', [0, 1.1, 0.78]), P(box(0.3, 0.18, 0.06, 0.02, 1), '#17121f', [0, 1.24, 0.93])];
    this.group.add(new T.Mesh(merge(body), mat));
    const balls = []; for (let i = 0; i < 130; i++) { const y = 1 - 1.35 * (i % 65 + 0.5) / 65, a = i * 2.4, q = Math.sqrt(1 - y * y), r = i < 65 ? 0.76 : 0.5; balls.push(P(new T.IcosahedronGeometry(0.135, 2), GUMS[(i * 7 + (i >> 3)) % 6], [Math.cos(a) * q * r, 2.95 - y * r, Math.sin(a) * q * r])); } this.balls = new T.Mesh(merge(balls), mat); this.group.add(this.balls);
    const glass = new T.Mesh(new T.SphereGeometry(0.93, 36, 26), new T.MeshStandardMaterial({ color: '#e8f6ff', transparent: true, opacity: 0.2, roughness: 0.02, metalness: 0.1, envMap: shine, envMapIntensity: 2, depthWrite: false })); glass.position.y = 2.96; glass.renderOrder = 3; this.group.add(glass);
    this.crank = new T.Mesh(merge([P(tube(0.17, 0.17, 0.08, 24), gold, [0, 0, 0], [HALF, 0, 0]), P(box(0.4, 0.09, 0.09, 0.03, 2), '#f4f8ff', [0, 0, 0.07])]), mat); this.crank.position.set(-0.08, 1.6, 0.86); this.group.add(this.crank);
    this.prize = new T.Mesh(new T.SphereGeometry(0.2, 26, 18), new T.MeshStandardMaterial({ roughness: 0.12, envMap: shine })); this.prize.visible = false; this.group.add(this.prize);
    const coin = this.coin = new T.Mesh(merge([P(tube(0.14, 0.14, 0.03, 20), '#ffb21a', [0, 0, 0], [0, 0, HALF])]), mat); coin.visible = false; this.group.add(coin);
  }
  turn() { this.t = 0; this.popped = false; this.prize.material.color.set(GUMS[Math.floor(Math.random() * 6)]); }
  get busy() { return this.t < 2.5; }
  // Coin in, three clicks of the crank, a rattle, and out it rolls. Returns true at the moment the prize bursts open.
  update(dt) {
    const t = this.t += dt, u = (a, b) => Math.max(0, Math.min(1, (t - a) / (b - a))), soft = k => k * k * (3 - 2 * k); this.coin.visible = t < 0.4; this.coin.position.set(0.2, 1.76, 0.86 + 0.9 * (1 - u(0, 0.4))); this.coin.rotation.x = t * 9;
    this.crank.rotation.z = -(soft(u(0.45, 0.7)) + soft(u(0.75, 1)) + soft(u(1.05, 1.3))) * Math.PI * 2 / 3; const j = t > 0.45 && t < 1.5 ? 1 : 0; this.balls.rotation.y += dt * j * 0.6; this.balls.position.set(Math.sin(t * 61) * 0.012 * j, Math.abs(Math.sin(t * 43)) * 0.02 * j, Math.cos(t * 53) * 0.012 * j); this.group.rotation.z = Math.sin(t * 38) * 0.008 * j;
    const p = u(1.35, 2.5); this.prize.visible = p > 0 && p < 1; this.prize.position.set(0, 1.22 + Math.abs(Math.sin(p * Math.PI * 2.2)) * 0.6 * (1 - p * 0.2) + p * 0.7, 0.9 + p * 2.4); this.prize.scale.setScalar(0.6 + p * 1.7); if (p >= 1 && !this.popped) { this.popped = true; return true; } return false;
  }
}
