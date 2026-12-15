// Road and footpath network with A* routing.
import { Line, XY, dist } from './world';

export class Graph {
  pts: XY[] = [];
  adj: { to: number; w: number }[][] = [];
  private key = new Map<string, number>();
  private grid = new Map<string, number[]>();
  private static CELL = 30;

  constructor(lines: Line[], cost: (l: Line) => number) {
    const owner: number[] = [];
    lines.forEach((l, li) => {
      const k = cost(l);
      if (!isFinite(k)) return;
      let prev = -1;
      for (const p of l.pts) {
        const n = this.node(p);
        if (owner[n] == null) owner[n] = li;
        if (prev >= 0 && prev !== n) this.link(prev, n, dist(this.pts[prev], this.pts[n]) * k);
        prev = n;
      }
    });
    // Join loose ends (footpaths that stop short of a road, mapping gaps) to the nearest other line
    for (let i = 0; i < this.pts.length; i++) {
      if (this.adj[i].length > 1) continue;
      let best = -1, bd = 25;
      for (const j of this.near(this.pts[i], 25)) {
        if (j === i || owner[j] === owner[i]) continue;
        const d = dist(this.pts[i], this.pts[j]);
        if (d < bd) { bd = d; best = j; }
      }
      if (best >= 0) this.link(i, best, bd * 1.5);
    }
  }

  private node(p: XY) {
    const k = Math.round(p[0] * 2) + ',' + Math.round(p[1] * 2);
    let n = this.key.get(k);
    if (n == null) {
      n = this.pts.length;
      this.key.set(k, n);
      this.pts.push(p);
      this.adj.push([]);
      const g = this.cell(p);
      (this.grid.get(g) || this.grid.set(g, []).get(g)!).push(n);
    }
    return n;
  }
  private link(a: number, b: number, w: number) { this.adj[a].push({ to: b, w }); this.adj[b].push({ to: a, w }); }
  private cell(p: XY, dx = 0, dy = 0) { return (Math.floor(p[0] / Graph.CELL) + dx) + ',' + (Math.floor(p[1] / Graph.CELL) + dy); }
  private near(p: XY, r: number) {
    const out: number[] = [], k = Math.ceil(r / Graph.CELL);
    for (let dx = -k; dx <= k; dx++) for (let dy = -k; dy <= k; dy++) out.push(...(this.grid.get(this.cell(p, dx, dy)) || []));
    return out;
  }

  nearest(p: XY): number {
    for (let r = Graph.CELL; r < 2000; r *= 2) {
      let best = -1, bd = Infinity;
      for (const n of this.near(p, r)) {
        if (!this.adj[n].length) continue;
        const d = dist(p, this.pts[n]);
        if (d < bd) { bd = d; best = n; }
      }
      if (best >= 0) return best;
    }
    return -1;
  }

  /** Route from a to b along the network, with straight legs on and off it. */
  route(a: XY, b: XY): XY[] {
    const s = this.nearest(a), t = this.nearest(b);
    if (s < 0 || t < 0 || s === t) return [a, b];
    const g = new Float64Array(this.pts.length).fill(Infinity);
    const came = new Int32Array(this.pts.length).fill(-1);
    const heap: [number, number][] = [];
    const push = (n: number, f: number) => {
      heap.push([f, n]);
      let i = heap.length - 1;
      while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; }
    };
    const pop = () => {
      const top = heap[0], last = heap.pop()!;
      if (heap.length) {
        heap[0] = last;
        let i = 0;
        for (;;) {
          const l = 2 * i + 1, r = l + 1;
          let m = i;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === i) break;
          [heap[m], heap[i]] = [heap[i], heap[m]]; i = m;
        }
      }
      return top;
    };
    g[s] = 0; push(s, dist(this.pts[s], this.pts[t]));
    while (heap.length) {
      const [, n] = pop();
      if (n === t) break;
      for (const e of this.adj[n]) {
        const ng = g[n] + e.w;
        if (ng < g[e.to]) { g[e.to] = ng; came[e.to] = n; push(e.to, ng + dist(this.pts[e.to], this.pts[t])); }
      }
    }
    if (came[t] < 0) return [a, b];
    const path: XY[] = [];
    for (let n = t; n >= 0; n = came[n]) path.push(this.pts[n]);
    path.reverse();
    return [a, ...simplify(path), b];
  }
}

/** Drop near-collinear points so units walk smoothly. */
function simplify(p: XY[]): XY[] {
  if (p.length < 3) return p;
  const out = [p[0]];
  for (let i = 1; i < p.length - 1; i++) {
    const a = out[out.length - 1], b = p[i], c = p[i + 1];
    const cross = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
    if (cross > 4 || dist(a, b) > 60) out.push(b);
  }
  out.push(p[p.length - 1]);
  return out;
}

export function pathLength(p: XY[]) { let s = 0; for (let i = 1; i < p.length; i++) s += dist(p[i - 1], p[i]); return s; }

/** Position and heading at distance d along a path. */
export function walk(p: XY[], d: number): { pos: XY; dir: XY; done: boolean } {
  for (let i = 1; i < p.length; i++) {
    const L = dist(p[i - 1], p[i]);
    if (d <= L) {
      const t = L ? d / L : 1;
      return { pos: [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t],
        dir: L ? [(p[i][0] - p[i - 1][0]) / L, (p[i][1] - p[i - 1][1]) / L] : [1, 0], done: false };
    }
    d -= L;
  }
  const n = p.length;
  const L = n > 1 ? dist(p[n - 2], p[n - 1]) || 1 : 1;
  return { pos: p[n - 1], dir: n > 1 ? [(p[n - 1][0] - p[n - 2][0]) / L, (p[n - 1][1] - p[n - 2][1]) / L] : [1, 0], done: true };
}
