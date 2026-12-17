// Where to write street names: along straight stretches of named roads, like a printed street map.
import { Feature, ROAD, Pt } from './map';

export interface LabelSpot { name: string; x: number; y: number; ang: number; len: number; w: number }

/**
 * Picks spots for street names.
 * charW: width of one letter in metres; gap: least distance between two labels of the same street.
 * Each spot is the middle of a straight run long enough for the name, and the angle always reads left to right.
 */
export function streetLabels(F: Feature[], charW: number, gap: number, minW = 5): LabelSpot[] {
  const byName = new Map<string, Feature[]>();
  for (const f of F) {
    if (f.c !== ROAD || f.k !== 'line' || !f.name || f.foot || (f.w || 0) < minW) continue;
    const l = byName.get(f.name); if (l) l.push(f); else byName.set(f.name, [f]);
  }
  const out: LabelSpot[] = [];
  for (const [name, fs] of byName) {
    const need = name.length * charW + charW * 2;
    // straight runs: consecutive segments that turn less than ~12 degrees
    const runs: { a: Pt; b: Pt; L: number; w: number }[] = [];
    for (const f of fs) for (const r of f.rings) {
      let s = 0;
      while (s < r.length - 1) {
        let e = s + 1;
        const d0 = Math.atan2(r[e][1] - r[s][1], r[e][0] - r[s][0]);
        while (e < r.length - 1) {
          const d1 = Math.atan2(r[e + 1][1] - r[e][1], r[e + 1][0] - r[e][0]);
          let dd = Math.abs(d1 - d0); if (dd > Math.PI) dd = 2 * Math.PI - dd;
          if (dd > 0.21) break;
          e++;
        }
        const L = Math.hypot(r[e][0] - r[s][0], r[e][1] - r[s][1]);
        if (L >= need) runs.push({ a: r[s], b: r[e], L, w: f.w || 8 });
        s = e;
      }
    }
    runs.sort((p, q) => q.L - p.L);
    const placed: LabelSpot[] = [];
    for (const run of runs) {
      // long runs can hold the name more than once
      const n = Math.max(1, Math.floor(run.L / Math.max(gap, need)));
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n;
        const x = run.a[0] + (run.b[0] - run.a[0]) * t, y = run.a[1] + (run.b[1] - run.a[1]) * t;
        if (x < 0 || y < 0 || x > 900 || y > 900) continue;
        if (placed.some(p => Math.hypot(p.x - x, p.y - y) < gap)) continue;
        let ang = Math.atan2(run.b[1] - run.a[1], run.b[0] - run.a[0]);
        if (ang > Math.PI / 2 + 0.01) ang -= Math.PI; else if (ang < -Math.PI / 2 - 0.01) ang += Math.PI;
        placed.push({ name, x, y, ang, len: need, w: run.w });
      }
    }
    out.push(...placed);
  }
  return out;
}
