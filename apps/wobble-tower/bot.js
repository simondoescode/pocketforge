// The computer rival. It only does what a player could: pick, move, drop, shoo, fan and strike, at a human pace, and it
// misses by a bit. It drives the match through the same inputs as a finger.
import { RULES, SABOTAGE, TRICKS } from './rules.js';
import { ITEMS, STEADY } from './items.js';
import { reach } from './sim.js';

const SURE = { pigeon: 1, gust: 1.2, smoke: 0.5, grease: 0.9, swap: 1, shoe: 1.3 };
export class Bot {
  // miss is how far off it aims, in metres. cheek is how often it strikes when it could.
  constructor(i, { miss = 0.13, cheek = 0.8 } = {}, random = Math.random) { this.i = i; this.miss = miss; this.cheek = cheek; this.random = random; this.key = ''; }
  norm() { return Math.sqrt(-2 * Math.log(this.random() + 1e-9)) * Math.cos(6.283 * this.random()); }
  between(a, b) { return a + this.random() * (b - a); }
  step(M) {
    const S = M.S, i = this.i, key = [S.phase, S.round, S.count, S.who].join(); if (key !== this.key) { this.key = key; this.t = 0; this.plan = null; this.after = this.between(1, 2.2); this.struck = null; } this.t += 1 / 60;
    if (S.who === i) { if (S.phase === 'pick' && this.t > this.after) M.input(i, { k: 'pick', n: this.choose(M) }); else if (S.phase === 'place') this.stack(M); } else if (M.striker === i) this.spoil(M);
  }
  // Greedier when it's behind and the tower looks solid.
  choose(M) { const S = M.S, n = M.T.items.length, daft = ITEMS[S.offer[1]].type - STEADY, behind = Math.max(...S.players.map((p, i) => M.standing(i))) - M.standing(this.i); return this.random() < 0.62 - n * 0.03 - daft * 0.08 - M.T.lean() * 0.7 + Math.min(0.25, behind * 0.03) ? 1 : 0; }
  stack(M) {
    const S = M.S, T = M.T, h = S.item; if (!this.plan || this.plan.kind !== h.kind) this.plan = { kind: h.kind, x: this.spot(M, h.kind) + this.norm() * this.miss, wait: this.t + this.between(1.6, 3.4) }; const p = this.plan, wob = Math.sin(this.t * 2.1) * 0.05, y = T.top() + 1 + Math.sin(this.t * 1.3) * 0.08;
    const free = !M.locked() && this.t > p.wait, x = p.x + (free ? 0 : wob), go = 1 / 60 * (free ? 4 : 2.4); M.input(this.i, { k: 'aim', x: h.x + Math.max(-go, Math.min(go, x - h.x)), y: h.y + Math.max(-go, Math.min(go, y - h.y)), a: 0 });
    for (const b of T.birds) if (b.t > 0.5 && this.random() < 0.05) M.input(this.i, { k: 'shoo', id: b.id }); if (S.smoke > 0 && this.random() < 0.1) M.input(this.i, { k: 'fan', by: 0.1 }); if (free && Math.abs(h.x - p.x) < 0.02) M.input(this.i, { k: 'drop', x: h.x, y: h.y, a: 0 });
  }
  // Over the middle of whatever is on top, nudged towards the middle of the platform.
  spot(M, kind) {
    const T = M.T; if (!T.items.length) return 0; let best = 0, score = -9; const w = reach(kind, 0).x, top = T.top();
    for (let x = -0.9; x <= 0.91; x += 0.15) { const at = T.below(kind, x, top + 2, 0).y, L = T.below(kind, x - 0.12, top + 2, 0).y, R = T.below(kind, x + 0.12, top + 2, 0).y, level = -Math.abs(at - L) - Math.abs(at - R), s = level * 3 - Math.abs(x) * 0.55 - (at - top) * 0.25 - Math.abs(x - this.under(T, x, w)) * 1.1; if (s > score) { score = s; best = x; } } return best;
  }
  under(T, x, w) { let y = -1, at = 0; for (const it of T.items) { const p = it.body.getPosition(); if (p.y > y && Math.abs(p.x - x) < w + 0.9) { y = p.y; at = p.x; } } return at; }
  spoil(M) {
    const S = M.S, T = M.T; if (!this.struck) { const n = T.items.length, L = TRICKS.filter(k => M.can(this.i, k)), keen = this.cheek * (0.25 + Math.min(0.75, n / 9)) * (S.players[this.i].tokens > 3 ? 1.3 : 1); let k = ''; if (L.length && this.random() < keen) { let r = this.random() * L.reduce((s, q) => s + SURE[q], 0); k = L.find(q => (r -= SURE[q]) <= 0) || L[0]; } this.struck = { k, at: this.t + this.between(0.7, RULES.window * 0.6) }; }
    if (this.t < this.struck.at) return; const { k } = this.struck, it = T.items.at(-1 - Math.floor(this.random() * Math.min(3, T.items.length)))?.body.getPosition(); if (!k || !SABOTAGE[k]) M.input(this.i, { k: 'pass' }); else M.input(this.i, { k: 'strike', kind: k, x: (k === 'pigeon' ? T.items.at(-1).body.getPosition().x + this.norm() * 0.4 : it?.x) || 0.01, y: k === 'shoe' ? it.y + this.norm() * 0.15 : 0 });
  }
}
