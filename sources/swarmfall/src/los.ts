// A height map of the town for line-of-sight: guns, drones and squads can't see through buildings.
import { World, XY, inRing } from './world';

export class HeightMap {
  readonly cell = 3;
  readonly n: number;
  readonly h: Float32Array;
  private R: number;

  constructor(w: World) {
    this.R = w.radius + 10;
    this.n = Math.ceil((this.R * 2) / this.cell);
    this.h = new Float32Array(this.n * this.n);
    for (const b of w.buildings) {
      const pieces = b.parts?.length ? b.parts.map(p => ({ ring: p.ring, h: p.height })) : [{ ring: b.ring, h: b.height + (b.role === 'house' ? 2 : 0) }];
      for (const pc of pieces) this.fill(pc.ring, pc.h);
    }
  }

  private fill(ring: XY[], height: number) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of ring) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    const i0 = this.ix(x0), i1 = this.ix(x1), j0 = this.ix(y0), j1 = this.ix(y1);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const c: XY = [(i + 0.5) * this.cell - this.R, (j + 0.5) * this.cell - this.R];
      if (inRing(c, ring)) { const k = j * this.n + i; if (height > this.h[k]) this.h[k] = height; }
    }
  }
  private ix(v: number) { return Math.max(0, Math.min(this.n - 1, Math.floor((v + this.R) / this.cell))); }

  at(x: number, y: number) { return this.h[this.ix(y) * this.n + this.ix(x)]; }

  /** Highest roof under a short stretch ahead (for drones hugging or clearing buildings). */
  ahead(p: XY, dir: XY, len: number) {
    let m = 0;
    for (let d = 0; d <= len; d += this.cell) m = Math.max(m, this.at(p[0] + dir[0] * d, p[1] + dir[1] * d));
    return m;
  }

  /** True if the straight line between two 3D points ([x, y, height]) clears every roof. */
  clear(a: [number, number, number], b: [number, number, number]) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const L = Math.hypot(dx, dy);
    const steps = Math.ceil(L / (this.cell * 0.9));
    // skip the first and last few metres: the shooter's own roof and the target's own walls
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      if (t * L < 5 || (1 - t) * L < 4) continue;
      if (this.at(a[0] + dx * t, a[1] + dy * t) > a[2] + dz * t + 0.5) return false;
    }
    return true;
  }

  /** Ground-plane outline of what a gun at p (eye height z) can see at drone height zt, out to range R. */
  coverage(p: XY, z: number, zt: number, R: number, rays = 96): XY[] {
    const out: XY[] = [];
    for (let k = 0; k < rays; k++) {
      const a = (k / rays) * Math.PI * 2, dir: XY = [Math.cos(a), Math.sin(a)];
      let reach = R;
      for (let d = 6; d <= R; d += this.cell) {
        const lineH = z + (zt - z) * (d / R);
        if (this.at(p[0] + dir[0] * d, p[1] + dir[1] * d) > lineH) { reach = d; break; }
      }
      out.push([p[0] + dir[0] * reach, p[1] + dir[1] * reach]);
    }
    return out;
  }
}
