// The computer rival. It only does what a player could: aim, turn, drop, shoo, fan and strike, at a human pace, and it
// misses by a bit. It drives the match through the same inputs as a finger.
import { SABOTAGE, TRICKS } from './rules.js';
import { ITEMS } from './items.js';
import { reach } from './sim.js';

const SURE = { pigeon: 1, gust: 1.2, smoke: 0.6, grease: 0.9, swap: 0.9, shoe: 1.2 };
export class Bot {
  // miss is how far off it aims, in metres. pace is how long it thinks about each thing. cheek is seconds between strikes.
  constructor(i, { miss = 0.14, pace = [1.1, 2], cheek = [1.8, 4.5], daring = 0.3 } = {}, random = Math.random) { Object.assign(this, { i, miss, pace, cheek, daring, random }); this.t = 0; this.plan = null; this.at = 3; }
  norm() { return Math.sqrt(-2 * Math.log(this.random() + 1e-9)) * Math.cos(6.283 * this.random()); }
  between(a, b) { return a + this.random() * (b - a); }
  step(M) { this.t += 1 / 60; const S = M.S; if (S.phase !== 'build') { this.plan = null; this.at = this.t + 1.5; return; } if (S.who === this.i) this.build(M); else this.spoil(M); }
  build(M) {
    const S = M.S, T = M.T, h = S.item; for (const b of T.birds) if (b.t > 0.5 && this.random() < 0.04) M.input(this.i, { k: 'shoo', id: b.id }); if (S.smoke > 0 && this.random() < 0.08) M.input(this.i, { k: 'fan', by: 0.1 }); if (!h) return;
    if (this.plan?.n !== S.n || this.plan.kind !== h.kind) { const a = ITEMS[h.kind].end && !['sofa', 'piano', 'bathtub', 'lamp'].includes(h.kind) && this.random() < this.daring ? Math.PI / 2 : 0; this.plan = { n: S.n, kind: h.kind, a, x: this.spot(M, h.kind, a) + this.norm() * this.miss * (S.smoke > 0 ? 2 : 1), until: this.t + this.between(...this.pace) }; }
    const p = this.plan, go = 5 / 60; M.input(this.i, { k: 'aim', x: h.x + Math.max(-go, Math.min(go, p.x - h.x)), y: T.top() + 0.55 - reach(h.kind, p.a).down, a: p.a }); if (this.t > p.until && Math.abs(h.x - p.x) < 0.02) M.input(this.i, { k: 'drop', x: h.x, y: h.y, a: p.a });
  }
  // Over the middle of whatever is on top, nudged towards the middle of the platform.
  spot(M, kind, a) {
    const T = M.T; if (!T.items.length) return 0; let best = 0, score = -9; const w = reach(kind, a).x, top = T.top();
    for (let x = -0.9; x <= 0.91; x += 0.15) { const at = T.below(kind, x, top + 2, a).y, L = T.below(kind, x - 0.12, top + 2, a).y, R = T.below(kind, x + 0.12, top + 2, a).y, level = -Math.abs(at - L) - Math.abs(at - R), s = level * 3 - Math.abs(x) * 0.55 - (at - top) * 0.25 - Math.abs(x - this.under(T, x, w)) * 1.1; if (s > score) { score = s; best = x; } } return best;
  }
  under(T, x, w) { let y = -1, at = 0; for (const it of T.items) { const p = it.body.getPosition(); if (p.y > y && Math.abs(p.x - x) < w + 0.9) { y = p.y; at = p.x; } } return at; }
  spoil(M) {
    if (this.t < this.at) return; const T = M.T, L = TRICKS.filter(k => M.can(this.i, k)); if (!L.length) return; this.at = this.t + this.between(...this.cheek);
    let r = this.random() * L.reduce((s, q) => s + SURE[q], 0); const k = L.find(q => (r -= SURE[q]) <= 0) || L[0]; M.input(this.i, { k: 'strike', kind: k });
  }
}
