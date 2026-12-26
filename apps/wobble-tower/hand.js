// The stacker's fingers. One finger anywhere moves the item by as much as the finger moves, so it never covers it.
// Two fingers twist it. Lifting off leaves it hovering.
const WIDE = 2.3;
export class Hand {
  // on: { tap(px, py), wipe(px, py, distance), moved() }
  constructor(canvas, stage, on) {
    this.stage = stage; this.on = on; this.item = null; this.fingers = new Map(); this.gain = 1.15;
    canvas.addEventListener('pointerdown', e => { if (e.button) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* a made-up touch */ } this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), far: 0 }); });
    canvas.addEventListener('pointermove', e => this.move(e));
    const up = e => { const f = this.fingers.get(e.pointerId); if (!f) return; this.fingers.delete(e.pointerId); if (e.type === 'pointerup' && f.far < 12 && performance.now() - f.t < 400) this.on.tap?.(e.clientX, e.clientY); };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', e => { if (this.item) { this.item.a -= Math.sign(e.deltaY) * Math.PI / 36; this.on.moved?.(); } }, { passive: true });
    addEventListener('keydown', e => {
      if (!this.item || e.target.closest?.('input,textarea')) return; const s = e.shiftKey ? 0.02 : 0.1, k = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] }[e.key];
      if (k) { this.shift(...k); e.preventDefault(); } else if (e.key === 'r' || e.key === 'R') this.turn();
    });
  }
  take(kind, x, y, a = 0) { this.item = { kind, x, y, a }; this.goal = a; }
  let() { const h = this.item; this.item = null; return h; }
  shift(dx, dy) { const h = this.item; h.x = Math.max(-WIDE, Math.min(WIDE, h.x + dx)); h.y = Math.max(this.low?.() ?? 0.4, Math.min(this.high?.() ?? 99, h.y + dy)); this.on.moved?.(); }
  // One press is 45 degrees, always to the next eighth of a turn.
  turn(way = -1) { if (!this.item) return; const q = Math.PI / 4; this.goal = Math.round((this.goal + way * q) / q) * q; this.on.moved?.(); }
  step(dt) { const h = this.item; if (!h) return; const d = this.goal - h.a; if (Math.abs(d) > 1e-4) { h.a += d * Math.min(1, dt * 18); if (Math.abs(d) < 0.002) h.a = this.goal; this.on.moved?.(); } }
  move(e) {
    const f = this.fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; if (!dx && !dy) return;
    f.far = Math.max(f.far, Math.hypot(e.clientX - f.x0, e.clientY - f.y0)); const L = [...this.fingers.values()], two = L.length > 1 && L.slice(0, 2).includes(f), other = two ? L[0] === f ? L[1] : L[0] : null;
    const was = other && Math.atan2(f.y - other.y, f.x - other.x); f.x = e.clientX; f.y = e.clientY; this.on.wipe?.(f.x, f.y, Math.hypot(dx, dy));
    if (!this.item) return; const m = this.stage.perPixel * this.gain;
    if (two) { let d = Math.atan2(f.y - other.y, f.x - other.x) - was; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; this.item.a -= d; this.goal = this.item.a; this.shift(dx * m / 2, -dy * m / 2); } else if (L.length === 1) { if (f.far > 4) this.shift(dx * m, -dy * m); }
  }
}
