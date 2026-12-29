// The builder's finger. Press anywhere and the item goes above your finger. Let go and it drops. A second finger turns it.
// With a mouse it follows without pressing, a click drops it, and the right button turns it.
import { reach } from './sim.js';
const WIDE = 2.4;
export class Hand {
  // on: { press(px, py) → true if that touch was for something else, wipe(px, py, distance), moved(), drop(), turned() }
  constructor(canvas, stage, on) {
    this.stage = stage; this.on = on; this.item = null; this.finger = null; this.x = 0;
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('pointerdown', e => {
      if (e.button === 2) return this.turn(); if (e.button || on.press(e.clientX, e.clientY)) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* a made-up touch */ }
      if (this.finger) return this.turn(); this.finger = { id: e.pointerId, x: e.clientX, y: e.clientY }; this.aim(e.clientX, e.clientY);
    });
    canvas.addEventListener('pointermove', e => { const f = this.finger; if (f ? f.id !== e.pointerId : e.pointerType !== 'mouse') return; if (f) { on.wipe(e.clientX, e.clientY, Math.hypot(e.clientX - f.x, e.clientY - f.y)); f.x = e.clientX; f.y = e.clientY; } this.aim(e.clientX, e.clientY); });
    const up = e => { if (this.finger?.id !== e.pointerId) return; this.finger = null; if (e.type === 'pointerup' && this.item && this.item.age > 0.12) { this.aim(e.clientX, e.clientY); this.item.x = this.x; on.drop(); } }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', e => { if (performance.now() - (this.spun || 0) > 160) { this.spun = performance.now(); this.turn(Math.sign(e.deltaY) || 1); } }, { passive: true });
    addEventListener('keydown', e => { if (!this.item || e.target.closest?.('input,textarea')) return; const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { this.x = Math.max(-WIDE, Math.min(WIDE, this.x + d * (e.shiftKey ? 0.03 : 0.12))); e.preventDefault(); } else if (e.key === 'r' || e.key === 'R' || e.key === 'ArrowUp') this.turn(); });
  }
  aim(px, py) { this.x = Math.max(-WIDE, Math.min(WIDE, this.stage.toWorld(px, py)[0])); }
  take(kind, y, a = 0) { this.item = { kind, x: this.x, y, a, age: 0 }; this.goal = a; }
  let() { const h = this.item; this.item = null; return h; }
  // A quarter turn each time.
  turn(way = -1) { if (!this.item) return; const q = Math.PI / 2; this.goal = Math.round(this.goal / q + way) * q; this.on.turned(); }
  // top is the top of the tower. The item stays just clear of it.
  step(dt, top) { const h = this.item; if (!h) return; h.age += dt; const k = Math.min(1, dt * 24); h.x += (this.x - h.x) * k; h.a += (this.goal - h.a) * Math.min(1, dt * 20); h.y += (top + 0.55 - reach(h.kind, this.goal).down - h.y) * Math.min(1, dt * 14); this.on.moved(); }
}
