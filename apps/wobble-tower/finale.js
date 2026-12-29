// The line-up at the end: everyone's real tower, side by side, going up from the shortest to the tallest.
import { Group, Mesh } from './vendor/three.js';
import { model } from './furniture.js';
import { ITEMS, KINDS } from './items.js';
import { reach } from './sim.js';

const EACH = 0.75, FIRST = 0.5, UP = 0.6;
const spring = u => u >= 1 ? 1 : 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2;
export class Finale {
  constructor(stage, crew, street) { Object.assign(this, { stage, crew, street, group: null }); }
  get on() { return !!this.group; }
  // done runs when the last tower is up, and label(i, x, y, height) once a frame for each, with its place on the screen.
  begin(players, winners, { up, done, label }) {
    this.clear(); const S = this.stage, APART = this.apart = players.length > 2 ? 3.15 : 3.75, g = this.group = new Group(), n = players.length; Object.assign(this, { t: 0, told: false, on2: { up, done, label } }); S.scene.add(g);
    const rank = players.map((p, i) => i).sort((a, b) => (players[a].h ?? -1) - (players[b].h ?? -1)); this.best = Math.max(0, ...players.map(p => p.h || 0));
    this.L = players.map((p, i) => {
      const x = (i - (n - 1) / 2) * APART, crate = new Mesh(this.street.crate.geometry, this.street.mat), shade = this.street.shade.clone(), t = new Group(); crate.castShadow = crate.receiveShadow = true; crate.position.x = x; shade.position.x = x + 0.1; t.position.set(x, 1, 0); g.add(crate, shade, t); let top = 1, at = 0;
      for (const [k, X, Y, A] of p.stack || []) { const kind = KINDS[k]; if (!ITEMS[kind]) continue; const m = new Mesh(model(kind), S.mat), a = A / 100, y = Y / 100; m.castShadow = m.receiveShadow = true; m.position.set(X / 100, y - 1, 0); m.rotation.z = a; t.add(m); const up = y + reach(kind, a).up; if (up > top) { top = up; at = X / 100; } }
      t.scale.y = 0.001; t.visible = false; return { i, x, t, top, at, h: p.h, from: FIRST + rank.indexOf(i) * EACH, won: winners.includes(i) };
    });
    this.end = FIRST + (n - 1) * EACH + UP + 0.1; this.crew.podium = this.L.map(q => [q.x, 1, 0]); this.street.shut(true);
  }
  // Where the camera should be to fit them all in, between the title and the buttons.
  get focus() { const S = this.stage, wide = S.tall * S.w / S.h, near = Math.max((this.L.length * this.apart + 0.3) / wide, (this.best + 3.9) / (S.tall * 0.6), 0.85); return { x: 0, y: S.tall * near * 0.26, near }; }
  frame(dt) {
    if (!this.group) return; this.t += dt; for (const q of this.L) {
      const u = Math.max(0, Math.min(1, (this.t - q.from) / UP)), s = spring(u); if (u > 0 && !q.t.visible) { q.t.visible = true; this.on2.up(q.i, q); } q.t.scale.y = Math.max(0.001, s); const y = 1 + (q.top - 1) * (u ? s : 0); this.crew.podium[q.i] = [q.x + q.at * u, y, 0.05];
      const [px, py] = this.stage.toScreen(q.x + q.at * u, y + 2.05); this.on2.label(q.i, px, py, u ? (q.h || 0) * Math.min(1, u * 1.1) : null);
    }
    if (!this.told && this.t > this.end) { this.told = true; this.on2.done(); }
  }
  clear() { if (!this.group) return; this.stage.scene.remove(this.group); this.group = null; this.crew.podium = null; this.street.shut(false); }
}
