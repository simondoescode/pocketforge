// Remembers the last few seconds of the tower, for the slow-motion replay after a collapse.
const KEEP = 60 * 9;
export class Tape {
  constructor() { this.frames = []; this.at = -1; }
  add(f) { this.frames.push(f); if (this.frames.length > KEEP) { this.frames.shift(); if (this.at >= 0) this.at--; } }
  mark() { this.at = this.frames.length - 1; }                              // the moment it went
  clear() { this.frames = []; this.at = -1; }
  // u from 0 to 1 plays from just before the fall to just after.
  play(u, before = 2.2, after = 1.5) {
    const L = this.frames, a = Math.max(0, this.at - before * 60), b = Math.min(L.length - 1, this.at + after * 60), q = a + (b - a) * u, i = Math.floor(q), f = q - i, A = L[i], B = L[Math.min(L.length - 1, i + 1)]; if (!A) return null;
    return { items: A.items.map(p => { const n = B.items.find(r => r.id === p.id) || p; return { ...p, x: p.x + (n.x - p.x) * f, y: p.y + (n.y - p.y) * f, a: p.a + (n.a - p.a) * f }; }), birds: A.birds, shoes: A.shoes };
  }
}
