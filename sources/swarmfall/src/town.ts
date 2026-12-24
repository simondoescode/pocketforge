// Builds the diorama town from World data: ground board, areas, roads, buildings, trees, lamps, labels, sites.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { World, XY, Role, Building, ringArea, dist } from './world';
import { wallTextures, shopTextures, stoneTextures, roofTextures, feltTextures, claddingTextures, tintMasked, asphalt, paving, grass } from './tex';

// World XY (east, north) -> three (x, y up, z south)
export const V = (p: XY, h = 0) => new THREE.Vector3(p[0], h, -p[1]);

const WALL: Record<Role, string[]> = {
  house: ['#a8563d', '#b5674b', '#9a4f39', '#d8cbb0', '#c9b897', '#b8a48a', '#e2dccb'],
  flats: ['#b7afa2', '#9e5a44', '#c4bcae'], shop: ['#d9cfbd', '#c79d72', '#8fa5ab', '#c7b38f', '#e4ddcf'],
  food: ['#d7d0c0'], pharmacy: ['#d9d3c8'], pub: ['#e6dfcf', '#2f4a3a', '#6a2c2a'], church: ['#bcb19a'],
  school: ['#a9573e'], hospital: ['#dcd7cd'], industrial: ['#8f989d', '#6f7b81', '#a3a7a0'], office: ['#c7c9c8', '#9aa3a8'], civic: ['#c8b99b'],
};
const ROOF: Record<string, string[]> = {
  pitched: ['#4b4f58', '#5a4038', '#7a3f2e', '#8a4a33', '#43474e'],
  flat: ['#5b5d61', '#6a6b6c', '#4f5256'], industrial: ['#a2aaaf', '#8e979c'],
};
const TEAL = new THREE.Color('#3fe0c5');

export interface BuildingMesh { roofP: [number, number]; roofF: [number, number]; baseP: THREE.Color[]; baseF: THREE.Color[]; top: number; eaves: number }

export class Town {
  group = new THREE.Group();
  meshes = new Map<THREE.Mesh, number[]>();
  roofP?: THREE.Mesh; roofF?: THREE.Mesh;
  lit: THREE.MeshStandardMaterial[] = [];
  info = new Map<number, BuildingMesh>();
  roofH = new Map<number, number>();

  lampMat!: THREE.MeshBasicMaterial; poolMat!: THREE.MeshBasicMaterial;
  powerMat!: THREE.LineBasicMaterial;
  stars!: THREE.Points;
  labels: THREE.Sprite[] = [];
  private grassTex?: { map: THREE.Texture; normal: THREE.Texture };
  private roadGrid = new Map<string, [XY, XY, number, number][]>();
  landmarkLabels: { b: Building; top: number }[] = [];
  siteMeshes: THREE.Object3D[] = [];
  siteLights: THREE.Mesh[] = [];
  coreRing?: THREE.Mesh;
  private rnd: () => number;
  private crowns: { m: THREE.InstancedMesh; full: THREE.BufferGeometry; plain: THREE.BufferGeometry }[] = [];
  private pools!: THREE.Object3D;

  constructor(public w: World, private maxAniso: number) {
    let seed = 12345;
    this.rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  }

  /** Builds the town in stages, yielding so a progress bar can paint. p(fraction 0..1, label). */
  async build(p: (f: number, label: string) => void) {
    const step = async (f: number, label: string, fn: () => void | Promise<void>) => { p(f, label); await tick(); await fn(); };
    await step(0, 'Laying the ground', () => { this.ground(); this.areas(); });
    await step(0.08, 'Paving the streets', () => this.lines());
    await step(0.18, `Raising ${this.w.buildings.length.toLocaleString()} buildings`, () => this.buildings(f => p(0.18 + f * 0.6, `Raising buildings ${Math.round(f * 100)}%`)));
    await step(0.8, 'Planting trees and gardens', () => { this.gardens(); this.trees(); });
    await step(0.88, 'Wiring street lamps and pylons', () => { this.lamps(); this.power(); });
    await step(0.95, 'Signposting streets and landmarks', () => { this.labelRoads(); this.sky(); });
    p(1, 'Ready');
  }

  // ---------- board ----------
  private ground() {
    const R = this.w.radius;
    const g = new THREE.CylinderGeometry(R + 30, R + 38, 26, 128, 1);
    const side = new THREE.MeshStandardMaterial({ color: '#5a4636', roughness: 1 });
    const gt = grass();
    const rep = (t: THREE.Texture, k: number) => { const c = t.clone(); c.repeat.set(k, k); c.needsUpdate = true; return c; };
    const top = new THREE.MeshStandardMaterial({ color: '#8b9175', map: rep(gt.map, (R * 2) / 16), normalMap: rep(gt.normal, (R * 2) / 16), roughness: 1 });
    this.grassTex = gt;
    const m = new THREE.Mesh(g, [side, top, side]);
    m.position.y = -13; m.receiveShadow = true;
    this.group.add(m);
    // grass verge ring around the board edge
    const lip = new THREE.Mesh(new THREE.RingGeometry(R + 20, R + 30, 128), new THREE.MeshStandardMaterial({ color: '#6f7d55', roughness: 1 }));
    lip.rotation.x = -Math.PI / 2; lip.position.y = 0.05; lip.receiveShadow = true;
    this.group.add(lip);
  }

  private flatShape(ring: XY[], y: number, mat: THREE.Material) {
    const shape = new THREE.Shape(ring.map(p => new THREE.Vector2(p[0], p[1])));
    const g = new THREE.ShapeGeometry(shape);
    g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, mat);
    m.position.y = y; m.receiveShadow = true;
    return m;
  }

  private areas() {
    const gt = this.grassTex!, pv = paving();
    const rep = (t: THREE.Texture, k: number) => { const c = t.clone(); c.repeat.set(k, k); c.needsUpdate = true; return c; };
    const mats = {
      grass: new THREE.MeshStandardMaterial({ color: '#a9b88c', map: rep(gt.map, 1 / 14), normalMap: rep(gt.normal, 1 / 14), roughness: 1 }),
      trees: new THREE.MeshStandardMaterial({ color: '#7d8f66', map: rep(gt.map, 1 / 14), normalMap: rep(gt.normal, 1 / 14), roughness: 1 }),
      water: new THREE.MeshStandardMaterial({ color: '#3f6f8c', roughness: 0.08, metalness: 0.2 }),
      industrial: new THREE.MeshStandardMaterial({ color: '#b9b2a4', map: rep(pv.map, 1 / 5), normalMap: rep(pv.normal, 1 / 5), roughness: 1 }),
    };
    const y = { industrial: 0.1, grass: 0.14, trees: 0.16, water: 0.2 };
    for (const a of this.w.areas) {
      if (ringArea(a.ring) < 20) continue;
      this.group.add(this.flatShape(a.ring, y[a.kind], mats[a.kind]));
    }
  }

  // ---------- roads, paths, rail, water ----------
  static ribbon(pts: XY[], width: number, y: number, round = true, uvScale = 0): THREE.BufferGeometry {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    const hw = width / 2;
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], L = dist(a, b);
      if (L < 0.01) continue;
      const nx = -(b[1] - a[1]) / L * hw, ny = (b[0] - a[0]) / L * hw;
      const base = pos.length / 3;
      pos.push(a[0] + nx, y, -(a[1] + ny), a[0] - nx, y, -(a[1] - ny), b[0] + nx, y, -(b[1] + ny), b[0] - nx, y, -(b[1] - ny));
      const u0 = uvScale ? acc / uvScale : 0, u1 = uvScale ? (acc + L) / uvScale : 1, vv = uvScale ? width / uvScale : 1;
      uv.push(u0, 0, u0, vv, u1, 0, u1, vv);
      idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      acc += L;
    }
    if (round) for (let i = 0; i < pts.length; i++) {
      const c = pts[i], base = pos.length / 3, n = 10;
      const su = uvScale || 1e9;
      pos.push(c[0], y, -c[1]); uv.push(c[0] / su, c[1] / su);
      for (let k = 0; k <= n; k++) { const t = (k / n) * Math.PI * 2, x = c[0] + Math.cos(t) * hw, z = c[1] + Math.sin(t) * hw; pos.push(x, y, -z); uv.push(x / su, z / su); }
      for (let k = 0; k < n; k++) idx.push(base, base + 1 + k, base + 2 + k);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  private merged(geos: THREE.BufferGeometry[], mat: THREE.Material, shadow = true) {
    if (!geos.length) return;
    const g = mergeSimple(geos);
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = shadow;
    this.group.add(m);
    return m;
  }

  private lines() {
    const pave: THREE.BufferGeometry[] = [], road: THREE.BufferGeometry[] = [], mark: THREE.BufferGeometry[] = [],
      path: THREE.BufferGeometry[] = [], rail: THREE.BufferGeometry[] = [], railTop: THREE.BufferGeometry[] = [], water: THREE.BufferGeometry[] = [];
    for (const l of this.w.lines) {
      if (l.kind === 'road') {
        if (l.width >= 6) pave.push(Town.ribbon(l.pts, l.width + 3.4, 0.3, true, 3));
        road.push(Town.ribbon(l.pts, l.width, 0.4, true, 8));
        if (l.width >= 7) mark.push(...dashes(l.pts, 0.5));
      } else if (l.kind === 'path') path.push(Town.ribbon(l.pts, l.width, 0.34, true, 6));
      else if (l.kind === 'rail') {
        rail.push(Town.ribbon(l.pts, 5, 0.32));
        railTop.push(Town.ribbon(offset(l.pts, 0.75), 0.25, 0.55, false), Town.ribbon(offset(l.pts, -0.75), 0.25, 0.55, false));
      } else if (l.kind === 'water') water.push(Town.ribbon(l.pts, l.width, 0.22));
    }
    const as = asphalt(), pv = paving();
    this.merged(water, new THREE.MeshStandardMaterial({ color: '#3f6f8c', roughness: 0.08, metalness: 0.2 }));
    this.merged(pave, new THREE.MeshStandardMaterial({ color: '#ffffff', map: pv.map, normalMap: pv.normal, roughness: 0.95 }));
    this.merged(path, new THREE.MeshStandardMaterial({ color: '#e8cf9c', map: as.map, normalMap: as.normal, roughness: 1 }));
    this.merged(rail, new THREE.MeshStandardMaterial({ color: '#6a6158', roughness: 1 }));
    this.merged(railTop, new THREE.MeshStandardMaterial({ color: '#c9ccd0', roughness: 0.4, metalness: 0.6 }));
    this.merged(road, new THREE.MeshStandardMaterial({ color: '#ffffff', map: as.map, normalMap: as.normal, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.92 }));
    this.cars();
    this.merged(mark, new THREE.MeshStandardMaterial({ color: '#e9e6dc', roughness: 0.8 }));
  }

  /** Copies of one shape, split into tiles of the town so tiles out of view are skipped. */
  private scatter(geo: THREE.BufferGeometry, mat: THREE.Material, at: THREE.Matrix4[], cols: THREE.Color[] | null, receive: boolean) {
    const size = Math.max(200, this.w.radius / 2.5), tiles = new Map<string, number[]>(), made: THREE.InstancedMesh[] = [];
    at.forEach((m, i) => { const k = Math.floor(m.elements[12] / size) + ',' + Math.floor(m.elements[14] / size); (tiles.get(k) || tiles.set(k, []).get(k)!).push(i); });
    for (const list of tiles.values()) {
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((i, n) => { im.setMatrixAt(n, at[i]); if (cols) im.setColorAt(n, cols[i]); });
      im.castShadow = true; im.receiveShadow = receive;
      im.computeBoundingSphere();
      this.group.add(im); made.push(im);
    }
    return made;
  }
  /** Far-off trees use simple crowns: a few pixels across, they look the same for a quarter of the work. */
  updateTrees(eye: THREE.Vector3, far: number) {
    for (const c of this.crowns) {
      const s = c.m.boundingSphere!, want = eye.distanceTo(s.center) - s.radius > far ? c.plain : c.full;
      if (c.m.geometry !== want) c.m.geometry = want;
    }
  }

  // ---------- back gardens, front hedges, sheds ----------
  private nearestRoad(p: XY): { q: XY; w: number; d: number } | null {
    let best: { q: XY; w: number; d: number } | null = null;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const [a, b, w] of this.roadGrid.get((Math.floor(p[0] / 30) + dx) + ',' + (Math.floor(p[1] / 30) + dy)) || []) {
      const ex = b[0] - a[0], ey = b[1] - a[1], L = ex * ex + ey * ey;
      const t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * ex + (p[1] - a[1]) * ey) / L)) : 0;
      const q: XY = [a[0] + ex * t, a[1] + ey * t], d = dist(p, q);
      if (!best || d < best.d) best = { q, w, d };
    }
    return best;
  }
  private gardens() {
    type Seg = { a: XY; b: XY; h: number; t: number };
    const fences: Seg[] = [], hedges: Seg[] = [], sheds: { p: XY; yaw: number }[] = [], lawns: { a: XY; b: XY; c: XY; d: XY }[] = [];
    for (const b of this.w.buildings) {
      if (b.role !== 'house' || b.area > 260) continue;
      const r = this.nearestRoad(b.c);
      if (!r || r.d > 45) continue;
      const n: XY = [(b.c[0] - r.q[0]) / (r.d || 1), (b.c[1] - r.q[1]) / (r.d || 1)], t: XY = [-n[1], n[0]];
      let back = -Infinity, front = Infinity, lo = Infinity, hi = -Infinity;
      for (const p of b.ring) { const u = (p[0] - b.c[0]) * n[0] + (p[1] - b.c[1]) * n[1], v = (p[0] - b.c[0]) * t[0] + (p[1] - b.c[1]) * t[1]; back = Math.max(back, u); front = Math.min(front, u); lo = Math.min(lo, v); hi = Math.max(hi, v); }
      const P = (u: number, v: number): XY => [b.c[0] + n[0] * u + t[0] * v, b.c[1] + n[1] * u + t[1] * v];
      let depth = 9 + this.rnd() * 6;
      while (depth > 4) { const e = this.nearestRoad(P(back + depth, (lo + hi) / 2)); if (!e || e.d > e.w / 2 + 3) break; depth -= 2; }
      if (depth <= 4) continue;
      const g0 = back + 0.3, g1 = back + depth;
      fences.push({ a: P(g0, lo), b: P(g1, lo), h: 1.1, t: 0.08 }, { a: P(g1, lo), b: P(g1, hi), h: 1.1, t: 0.08 }, { a: P(g0, hi), b: P(g1, hi), h: 1.1, t: 0.08 });
      lawns.push({ a: P(g0, lo), b: P(g1, lo), c: P(g1, hi), d: P(g0, hi) });
      // front hedge along the pavement
      const fr = r.d - (r.w / 2 + 2.3);
      if (-front < r.d - r.w / 2 - 3.5 && fr > 1.5) hedges.push({ a: P(-fr, lo + 0.4), b: P(-fr, hi - 0.4), h: 0.9 + this.rnd() * 0.3, t: 0.6 });
      if (this.rnd() < 0.25) sheds.push({ p: P(g1 - 1.6, hi - 1.5), yaw: Math.atan2(n[0], n[1]) });
      if (this.rnd() < 0.45) this.w.trees.push(P(g1 - 2 - this.rnd() * 3, lo + 1.5 + this.rnd() * Math.max(0, hi - lo - 3)));
    }
    const seg = (list: Seg[], mat: THREE.Material, round = false) => {
      if (!list.length) return;
      const g = round ? new THREE.BoxGeometry(1, 1, 1, 1, 1, 1) : new THREE.BoxGeometry(1, 1, 1);
      g.translate(0, 0.5, 0);
      const at: THREE.Matrix4[] = [];
      const q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3();
      list.forEach(s2 => {
        const L = dist(s2.a, s2.b), mid: XY = [(s2.a[0] + s2.b[0]) / 2, (s2.a[1] + s2.b[1]) / 2];
        q.setFromEuler(e.set(0, Math.atan2(s2.b[0] - s2.a[0], s2.b[1] - s2.a[1]), 0));
        at.push(new THREE.Matrix4().compose(V(mid, 0.15), q, sc.set(s2.t, s2.h, L)));
      });
      this.scatter(g, mat, at, null, true);
    };
    seg(fences, new THREE.MeshStandardMaterial({ color: '#8a6a4c', roughness: 0.9 }));
    seg(hedges, new THREE.MeshStandardMaterial({ color: '#3f5f2f', roughness: 1, flatShading: true }), true);
    if (lawns.length) {
      const pos: number[] = [];
      for (const l of lawns) for (const p of [l.a, l.b, l.c, l.a, l.c, l.d]) pos.push(p[0], 0.2, -p[1]);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(pos.flatMap((v, i) => i % 3 === 0 ? [v / 14] : i % 3 === 2 ? [-v / 14] : []), 2));
      g.computeVertexNormals();
      const gt = this.grassTex!;
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#b3c294', map: gt.map, normalMap: gt.normal, roughness: 1, side: THREE.DoubleSide }));
      m.receiveShadow = true; this.group.add(m);
    }
    if (sheds.length) {
      const g = mergeGeometries([new THREE.BoxGeometry(2.4, 2, 1.8).translate(0, 1, 0), new THREE.BoxGeometry(2.6, 0.12, 2.1).rotateX(0.12).translate(0, 2.1, 0)])!;
      const im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: '#6f8a73', roughness: 0.9 }), sheds.length);
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
      sheds.forEach((s2, i) => { q.setFromEuler(e.set(0, s2.yaw, 0)); m.compose(V(s2.p, 0.2), q, one); im.setMatrixAt(i, m); });
      im.castShadow = true; this.group.add(im);
    }
  }

  // ---------- parked cars ----------
  private cars() {
    const spots: { p: XY; yaw: number }[] = [];
    for (const l of this.w.lines) {
      if (l.kind !== 'road' || l.width < 6.5) continue;
      for (const side of [-1, 1]) {
        let acc = 14 + this.rnd() * 10;
        for (let i = 1; i < l.pts.length; i++) {
          const a = l.pts[i - 1], b = l.pts[i], L = dist(a, b);
          if (L < 0.5) continue;
          const dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L;
          while (acc < L) {
            const t = acc / L;
            if (this.rnd() < (l.major ? 0.35 : 0.6)) {
              const off = (l.width / 2 - 1.25) * side;
              spots.push({ p: [a[0] + (b[0] - a[0]) * t - dy * off, a[1] + (b[1] - a[1]) * t + dx * off], yaw: Math.atan2(dx, dy) + (side > 0 ? Math.PI : 0) });
            }
            acc += 6 + this.rnd() * 9;
          }
          acc -= L;
        }
      }
    }
    // keep cars off buildings and away from junction centres
    const grid = this.roadGrid;
    this.w.lines.forEach((l, li) => { if (l.kind === 'road') for (let i = 1; i < l.pts.length; i++) {
      const a = l.pts[i - 1], b = l.pts[i];
      for (let x = Math.floor(Math.min(a[0], b[0]) / 30) - 1; x <= Math.floor(Math.max(a[0], b[0]) / 30) + 1; x++)
        for (let y = Math.floor(Math.min(a[1], b[1]) / 30) - 1; y <= Math.floor(Math.max(a[1], b[1]) / 30) + 1; y++) {
          const k = x + ',' + y; (grid.get(k) || grid.set(k, []).get(k)!).push([a, b, l.width, li]);
        }
    } });
    const roadsAt = (p: XY) => { const hit = new Set<number>(); for (const [a, b, w, li] of grid.get(Math.floor(p[0] / 30) + ',' + Math.floor(p[1] / 30)) || []) if (segD(p, a, b) < w / 2 + 1) hit.add(li); return hit.size; };
    const list = spots.filter(s => roadsAt(s.p) <= 1).slice(0, 700);
    if (!list.length) return;
    const body = mergeGeometries([
      new THREE.BoxGeometry(1.8, 0.62, 4.2).translate(0, 0.62, 0),
      new THREE.BoxGeometry(1.74, 0.5, 1.2).translate(0, 0.78, 1.55),
      new THREE.BoxGeometry(1.74, 0.45, 0.9).translate(0, 0.76, -1.7),
    ])!;
    const cabin = mergeGeometries([
      new THREE.BoxGeometry(1.6, 0.55, 2.1).translate(0, 1.2, -0.15),
      ...[[-0.82, 1.35], [0.82, 1.35], [-0.82, -1.35], [0.82, -1.35]].map(([x, z]) => new THREE.CylinderGeometry(0.34, 0.34, 0.24, 12).rotateZ(Math.PI / 2).translate(x, 0.34, z)),
    ])!;
    const carMat = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.5 });
    const glass = new THREE.MeshStandardMaterial({ color: '#1d242c', roughness: 0.15, metalness: 0.6 });
    const at: THREE.Matrix4[] = [], cols: THREE.Color[] = [];
    const COLS = ['#b8bcc2', '#2b2f36', '#f2f2f0', '#7a1e22', '#1f3a5f', '#8a8f96', '#3c5a3a', '#c7a05a', '#5a6b7c', '#d8d2c4'];
    const q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
    list.forEach(s => {
      q.setFromEuler(e.set(0, s.yaw + (this.rnd() - 0.5) * 0.06, 0));
      at.push(new THREE.Matrix4().compose(V(s.p, 0.4), q, one));
      cols.push(new THREE.Color(COLS[Math.floor(this.rnd() * COLS.length)]));
    });
    this.scatter(body, carMat, at, cols, true); this.scatter(cabin, glass, at, null, false);
  }

  // ---------- buildings ----------
  private async buildings(onP: (f: number) => void) {
    type Buf = { pos: number[]; nor: number[]; uv: number[]; col: number[]; ids: number[] };
    const mkBuf = (): Buf => ({ pos: [], nor: [], uv: [], col: [], ids: [] });
    const B = { brick: mkBuf(), render: mkBuf(), stone: mkBuf(), plain: mkBuf(), shop: mkBuf(), roofP: mkBuf(), roofF: mkBuf() };
    const BAY = 12, FLOOR = 12.4, SHOP_H = 3.1;
    const pick = <T,>(arr: T[]) => arr[Math.floor(this.rnd() * arr.length)];
    const css = (c: string | undefined, fallback: string) => { if (!c) return new THREE.Color(fallback); try { return new THREE.Color(c); } catch { return new THREE.Color(fallback); } };
    const isBrick = (c: THREE.Color) => { const h = { h: 0, s: 0, l: 0 }; c.getHSL(h); return (h.h < 0.08 || h.h > 0.95) && h.s > 0.25 && h.l < 0.5; };
    const COPING = new THREE.Color('#c9c5bc'), FASCIA = new THREE.Color('#ece8de'), DARK = new THREE.Color('#3b3d42');

    const tri = (buf: Buf, id: number, a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, col: THREE.Color, uv?: number[]) => {
      buf.pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      for (let i = 0; i < 3; i++) buf.col.push(col.r, col.g, col.b);
      buf.uv.push(...(uv || [0.01, 0.01, 0.01, 0.01, 0.01, 0.01]));
      buf.ids.push(id);
    };
    // planar roof UVs from world xz (metres / 6)
    const puv = (...v: THREE.Vector3[]) => v.flatMap(p => [p.x / 6, -p.z / 6]);
    /** One wall face, with darker base where it meets the ground (fake ambient occlusion). */
    const quadWall = (buf: Buf, id: number, p: XY, q: XY, y0: number, y1: number, u0: number, col: THREE.Color, vs = FLOOR) => {
      const L = dist(p, q);
      const A = V(p, y0), Bv = V(q, y0), C = V(q, y1), D = V(p, y1);
      const n = new THREE.Vector3(q[1] - p[1], 0, q[0] - p[0]).normalize();
      const u1 = u0 + L / BAY, v0 = y0 / vs, v1 = y1 / vs;
      buf.pos.push(A.x, A.y, A.z, Bv.x, Bv.y, Bv.z, C.x, C.y, C.z, A.x, A.y, A.z, C.x, C.y, C.z, D.x, D.y, D.z);
      buf.uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
      const shade = (y: number) => y < 0.5 ? 0.62 : y < 3 ? 0.62 + (y / 3) * 0.38 : 1;
      const s0 = shade(y0), s1 = shade(y1);
      for (const k of [s0, s0, s1, s0, s1, s1]) { buf.nor.push(n.x, n.y, n.z); buf.col.push(col.r * k, col.g * k, col.b * k); }
      buf.ids.push(id, id);
      return u1;
    };
    const boxInto = (buf: Buf, id: number, c: XY, hx: number, hz: number, y0: number, y1: number, col: THREE.Color) => {
      const P = (x: number, y: number, z: number) => new THREE.Vector3(c[0] + x, y, -(c[1] + z));
      const v = [P(-hx, y0, -hz), P(hx, y0, -hz), P(hx, y0, hz), P(-hx, y0, hz), P(-hx, y1, -hz), P(hx, y1, -hz), P(hx, y1, hz), P(-hx, y1, hz)];
      for (const [a2, b2, d2] of [[0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7], [4, 5, 6], [4, 6, 7]])
        tri(buf, id, v[a2], v[b2], v[d2], col, puv(v[a2], v[b2], v[d2]));
    };

    /** One extruded mass (a whole building or one building:part) with its roof. Returns [roof top, usable roof height]. */
    const mass = (id: number, ringIn: XY[], minH: number, height: number, shape: string | undefined, wallCol: THREE.Color, roofCol: THREE.Color,
      role: Role, kind: string, heuristic: boolean, plainWalls: boolean, name: string): [number, number] => {
      const ring = ringIn.slice();
      if (signedArea(ring) < 0) ring.reverse();
      const area = Math.abs(signedArea(ring));
      const church = ['church', 'cathedral', 'chapel', 'castle'].includes(kind) || role === 'church';
      const wall: Buf = plainWalls ? B.plain : church ? B.stone : isBrick(wallCol) ? B.brick : B.render;
      const vscale = church ? 24 : FLOOR;
      const obb = orientedBox(ring);
      const rect = obb.area > 0 && area / obb.area > 0.86;
      let sh = (shape || '').toLowerCase();
      if (['gabled', 'gambrel', 'mansard', 'saltbox', 'half-hipped', 'side_hipped', 'round'].includes(sh)) sh = 'gabled';
      if (['cone', 'pyramid'].includes(sh)) sh = 'pyramidal';
      if (['onion'].includes(sh)) sh = 'dome';
      if (!sh && heuristic && rect && area < 900 && !['industrial', 'flats', 'office', 'hospital'].includes(role)) sh = 'gabled';
      if ((sh === 'gabled' || sh === 'hipped') && !rect) sh = area < 600 ? 'pyramidal' : 'flat';
      let eaves = Math.max(minH + 3, height);
      let spireTop = 0;
      if (church && heuristic) { if (height > 20) { spireTop = height; eaves = Math.min(14, height * 0.45); } else spireTop = height + 20; }
      // shops get a shopfront on the ground floor
      const shopfront = heuristic && minH === 0 && ['shop', 'food', 'pharmacy', 'pub'].includes(role) && eaves > 5;
      let u = this.rnd() * 3, us = this.rnd();
      for (let i = 0; i < ring.length; i++) {
        const p = ring[i], q = ring[(i + 1) % ring.length];
        if (shopfront) { us = quadWall(B.shop, id, p, q, 0, SHOP_H, us, wallCol.clone().offsetHSL(0, 0.05, -0.05), SHOP_H); u = quadWall(wall, id, p, q, SHOP_H, eaves, u, wallCol, vscale); }
        else u = quadWall(wall, id, p, q, minH, eaves, u, wallCol, vscale);
      }
      let top = eaves;
      const { c, u: ax, v: ay, hu, hv } = obb;
      const long = hu >= hv;
      const L = (long ? hu : hv) + 0.35, S = (long ? hv : hu) + 0.45;
      const du: XY = long ? ax : ay, dv: XY = long ? ay : ax;
      const P = (s2: number, t: number): XY => [c[0] + du[0] * s2 + dv[0] * t, c[1] + du[1] * s2 + dv[1] * t];
      if (sh === 'gabled' || sh === 'hipped') {
        const rise = Math.min(6, S * 0.75);
        top = eaves + rise;
        const e1 = V(P(-L, -S), eaves), e2 = V(P(L, -S), eaves), e3 = V(P(L, S), eaves), e4 = V(P(-L, S), eaves);
        const k = sh === 'hipped' ? Math.max(0, L - S) : L;
        const r1 = V(P(-k, 0), top), r2 = V(P(k, 0), top);
        const slope = Math.hypot(S, rise) / S;
        // tiles run along the ridge: u along the ridge, v down the slope
        const ruv = (...pts: THREE.Vector3[]) => pts.flatMap(pt => {
          const x = pt.x, y = -pt.z, along = (x - c[0]) * du[0] + (y - c[1]) * du[1], across = Math.abs((x - c[0]) * dv[0] + (y - c[1]) * dv[1]);
          return [along / 6, (S - across) * slope / 6];
        });
        tri(B.roofP, id, e1, e2, r2, roofCol, ruv(e1, e2, r2)); tri(B.roofP, id, e1, r2, r1, roofCol, ruv(e1, r2, r1));
        tri(B.roofP, id, e3, e4, r1, roofCol, ruv(e3, e4, r1)); tri(B.roofP, id, e3, r1, r2, roofCol, ruv(e3, r1, r2));
        if (sh === 'hipped') {
          const huv = (...pts: THREE.Vector3[]) => pts.flatMap(pt => { const x = pt.x, y = -pt.z; return [((x - c[0]) * dv[0] + (y - c[1]) * dv[1]) / 6, (L - Math.abs((x - c[0]) * du[0] + (y - c[1]) * du[1])) * slope / 6]; });
          tri(B.roofP, id, e4, e1, r1, roofCol, huv(e4, e1, r1)); tri(B.roofP, id, e2, e3, r2, roofCol, huv(e2, e3, r2));
        } else {
          // gable ends in the wall's own material, so they carry brick and an attic window
          const g = (a2: THREE.Vector3, b2: THREE.Vector3, t2: THREE.Vector3) => {
            const w = a2.distanceTo(b2), uvs = [0, eaves / vscale, w / BAY, eaves / vscale, w / 2 / BAY, top / vscale];
            wall.pos.push(a2.x, a2.y, a2.z, b2.x, b2.y, b2.z, t2.x, t2.y, t2.z); wall.uv.push(...uvs);
            const n = new THREE.Vector3().subVectors(b2, a2).cross(new THREE.Vector3().subVectors(t2, a2)).normalize();
            for (let i = 0; i < 3; i++) { wall.nor.push(n.x, n.y, n.z); wall.col.push(wallCol.r, wallCol.g, wallCol.b); }
            wall.ids.push(id);
          };
          g(e4, e1, r1); g(e2, e3, r2);
        }
        // white fascia boards along the eaves
        const fas = (a2: THREE.Vector3, b2: THREE.Vector3) => {
          const a3 = a2.clone().setY(eaves - 0.35), b3 = b2.clone().setY(eaves - 0.35);
          tri(B.roofF, id, a3, b3, b2, FASCIA); tri(B.roofF, id, a3, b2, a2, FASCIA);
        };
        fas(e1, e2); fas(e3, e4);
        if (role === 'house' && this.rnd() < 0.75) {
          const ch = P(k * 0.6 * (this.rnd() < 0.5 ? -1 : 1), S * 0.3);
          const brick = new THREE.Color('#8a4b38');
          boxInto(B.roofF, id, ch, 0.45, 0.55, eaves + rise * 0.4, top + 1.1, brick);
          boxInto(B.roofF, id, ch, 0.55, 0.65, top + 1.1, top + 1.3, COPING);
          boxInto(B.roofF, id, [ch[0] + 0.2, ch[1]], 0.12, 0.12, top + 1.3, top + 1.75, new THREE.Color('#a0583e'));
        }
      } else if (sh === 'pyramidal' || sh === 'dome') {
        const cc = centroid2(ring), rad = Math.sqrt(area / Math.PI);
        if (sh === 'pyramidal') {
          top = eaves + Math.min(12, rad * 0.9);
          const apex = V(cc, top);
          for (let i = 0; i < ring.length; i++) { const a2 = V(ring[i], eaves), b2 = V(ring[(i + 1) % ring.length], eaves); tri(B.roofP, id, a2, b2, apex, roofCol, puv(a2, b2, apex)); }
        } else {
          const steps = 7, H = rad * 0.9;
          let prev = ring.map(p => V(p, eaves));
          for (let k2 = 1; k2 <= steps; k2++) {
            const phi = (k2 / steps) * Math.PI / 2, sc = Math.cos(phi), y = eaves + Math.sin(phi) * H;
            const cur = ring.map(p => V([cc[0] + (p[0] - cc[0]) * sc, cc[1] + (p[1] - cc[1]) * sc], y));
            for (let i = 0; i < ring.length; i++) {
              const j = (i + 1) % ring.length;
              tri(B.roofP, id, prev[i], prev[j], cur[j], roofCol, puv(prev[i], prev[j], cur[j])); tri(B.roofP, id, prev[i], cur[j], cur[i], roofCol, puv(prev[i], cur[j], cur[i]));
            }
            prev = cur;
          }
          top = eaves + H;
        }
      } else {
        const flat = THREE.ShapeUtils.triangulateShape(ring.map(p => new THREE.Vector2(p[0], p[1])), []);
        for (const [i, j, k2] of flat) { const a2 = V(ring[i], eaves), b2 = V(ring[j], eaves), c2 = V(ring[k2], eaves); tri(B.roofF, id, a2, b2, c2, roofCol, puv(a2, b2, c2)); }
        // parapet: walls carry on 0.8 m, with a coping stone on top and a dark inner face
        if (!plainWalls) {
          const cc = centroid2(ring), PH = 0.8;
          const inner = ring.map(p => { const d = dist(p, cc) || 1, k2 = Math.max(0, (d - 0.35) / d); return [cc[0] + (p[0] - cc[0]) * k2, cc[1] + (p[1] - cc[1]) * k2] as XY; });
          for (let i = 0; i < ring.length; i++) {
            const j = (i + 1) % ring.length;
            u = quadWall(wall, id, ring[i], ring[j], eaves, eaves + PH, u, wallCol, vscale);
            const o1 = V(ring[i], eaves + PH), o2 = V(ring[j], eaves + PH), i1 = V(inner[i], eaves + PH), i2 = V(inner[j], eaves + PH);
            tri(B.roofF, id, o1, o2, i2, COPING); tri(B.roofF, id, o1, i2, i1, COPING);
            const i1b = V(inner[i], eaves), i2b = V(inner[j], eaves);
            tri(B.roofF, id, i2, i1, i1b, DARK); tri(B.roofF, id, i2, i1b, i2b, DARK);
          }
          top = eaves + PH;
        }
        if (heuristic && role !== 'industrial' && area > 120 && area < 3000) {
          const cc = centroid2(ring);
          boxInto(B.roofF, id, cc, 1.6, 1.2, eaves, eaves + 1.4, new THREE.Color('#9a9da1'));
          boxInto(B.roofF, id, [cc[0] + 2.6, cc[1]], 0.5, 0.5, eaves, eaves + 2.2, new THREE.Color('#7d8085'));
        }
      }
      if (spireTop) {
        const end: XY = [c[0] - du[0] * (L - 3.5), c[1] - du[1] * (L - 3.5)];
        const towerTop = eaves + Math.max(5, (spireTop - eaves) * 0.4);
        const sq: XY[] = [[-3.2, -3.2], [3.2, -3.2], [3.2, 3.2], [-3.2, 3.2]].map(([x, y]) => [end[0] + x, end[1] + y] as XY);
        let tu = 0;
        for (let i = 0; i < 4; i++) tu = quadWall(B.stone, id, sq[i], sq[(i + 1) % 4], 0, towerTop, tu, wallCol, 24);
        // battlements, then the spire
        for (let i = 0; i < 4; i++) { const p = sq[i]; boxInto(B.roofF, id, p, 0.7, 0.7, towerTop, towerTop + 1.6, wallCol); }
        const apex = V(end, spireTop), slate = new THREE.Color('#4b4f58');
        const sp: XY[] = [[-2.6, -2.6], [2.6, -2.6], [2.6, 2.6], [-2.6, 2.6]].map(([x, y]) => [end[0] + x, end[1] + y] as XY);
        for (let i = 0; i < 4; i++) { const a2 = V(sp[i], towerTop), b2 = V(sp[(i + 1) % 4], towerTop); tri(B.roofP, id, a2, b2, apex, slate, puv(a2, b2, apex)); }
        boxInto(B.roofF, id, end, 3.25, 3.25, towerTop - 0.05, towerTop + 0.05, COPING);
        top = spireTop;
      }
      void name;
      const usable = sh === 'gabled' || sh === 'hipped' ? eaves + (top - eaves) * 0.5 : sh === 'pyramidal' || sh === 'dome' ? eaves + 1 : eaves + (plainWalls ? 0 : 0.8);
      return [top, spireTop ? eaves + 3 : usable];
    };

    let n = 0;
    for (const b of this.w.buildings) {
      if (++n % 250 === 0) { onP(n / this.w.buildings.length); await tick(); }
      const wallCol = css(b.wallCol, pick(WALL[b.role]));
      if (!b.wallCol) wallCol.offsetHSL(0, 0, (this.rnd() - 0.5) * 0.05);
      const roofDefault = b.role === 'industrial' ? pick(ROOF.industrial) : pick(ROOF.pitched);
      const plainWalls = b.role === 'industrial';
      const rp0 = B.roofP.ids.length, rf0 = B.roofF.ids.length;
      let top = 0, usable = 0;
      if (b.parts?.length) {
        for (const pt of b.parts) {
          const [t2, u2] = mass(b.id, pt.ring, pt.minH, pt.height, pt.roofShape || 'flat', css(pt.wallCol || b.wallCol, '#' + wallCol.getHexString()),
            css(pt.roofCol || b.roofCol, pt.roofShape && pt.roofShape !== 'flat' ? '#4b4f58' : pick(ROOF.flat)), b.role, b.kind || '', false, plainWalls, b.name);
          top = Math.max(top, t2);
          if (Math.hypot(...sub(centroid2(pt.ring), b.c)) < Math.sqrt(b.area) * 0.6 || !usable) usable = Math.max(usable, u2);
        }
      } else {
        const flatish = !b.roofShape && !['house', 'church', 'pub', 'school', 'civic', 'shop'].includes(b.role);
        [top, usable] = mass(b.id, b.ring, 0, Math.max(3.2, b.height), b.roofShape, wallCol,
          css(b.roofCol, flatish ? pick(ROOF.flat) : roofDefault), b.role, b.kind || '', true, plainWalls, b.name);
      }
      const roofP: [number, number] = [rp0, B.roofP.ids.length - rp0], roofF: [number, number] = [rf0, B.roofF.ids.length - rf0];
      const baseOf = (buf: Buf, r: [number, number]) => { const out: THREE.Color[] = []; for (let t = r[0]; t < r[0] + r[1]; t++) out.push(new THREE.Color(buf.col[t * 9], buf.col[t * 9 + 1], buf.col[t * 9 + 2])); return out; };
      this.info.set(b.id, { roofP, roofF, baseP: baseOf(B.roofP, roofP), baseF: baseOf(B.roofF, roofF), top, eaves: Math.max(3.2, Math.min(b.height, top)) });
      this.roofH.set(b.id, usable || b.height);
      if (b.landmark && b.name) this.landmarkLabels.push({ b, top });
    }

    const wt = { brick: wallTextures('brick'), render: wallTextures('render'), stone: stoneTextures(), shop: shopTextures(), plain: claddingTextures(), roofP: roofTextures(), roofF: feltTextures() };
    const warm = new THREE.Color('#ffc46b');
    const mat = (k: keyof typeof wt, extra: THREE.MeshStandardMaterialParameters = {}) => {
      const t = wt[k];
      const p: THREE.MeshStandardMaterialParameters = { vertexColors: true, map: t.map, normalMap: t.normal, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.88, ...extra };
      if (t.emissive) Object.assign(p, { emissiveMap: t.emissive, emissive: warm, emissiveIntensity: 0 });
      return tintMasked(new THREE.MeshStandardMaterial(p));
    };
    const M2 = {
      brick: mat('brick'), render: mat('render'), stone: mat('stone', { roughness: 0.95 }), shop: mat('shop', { roughness: 0.6 }),
      plain: mat('plain', { metalness: 0.25, roughness: 0.6 }), roofP: mat('roofP', { side: THREE.DoubleSide, flatShading: true }), roofF: mat('roofF', { side: THREE.DoubleSide, flatShading: true }),
    };
    this.lit = [M2.brick, M2.render, M2.stone, M2.shop];
    for (const k of Object.keys(B) as (keyof typeof B)[]) {
      const buf = B[k];
      if (!buf.pos.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(buf.col, 3));
      if (buf.nor.length) g.setAttribute('normal', new THREE.Float32BufferAttribute(buf.nor, 3)); else g.computeVertexNormals();
      const m = new THREE.Mesh(g, M2[k]);
      m.castShadow = true; m.receiveShadow = true;
      this.group.add(m);
      this.meshes.set(m, buf.ids);
      if (k === 'roofP') this.roofP = m;
      if (k === 'roofF') this.roofF = m;
    }
  }

  /** Recolour a building's roof: secured buildings get a teal tint, the HQ full teal. */
  setRoofTint(id: number, k: number, tint?: string) {
    const inf = this.info.get(id);
    if (!inf) return;
    const to = tint ? new THREE.Color(tint) : TEAL, c = new THREE.Color();
    for (const [mesh, r, base] of [[this.roofP, inf.roofP, inf.baseP], [this.roofF, inf.roofF, inf.baseF]] as const) {
      if (!mesh || !r[1]) continue;
      const col = mesh.geometry.getAttribute('color') as THREE.BufferAttribute;
      for (let t = 0; t < r[1]; t++) {
        c.copy(base[t]).lerp(to, k);
        for (let v = 0; v < 3; v++) col.setXYZ((r[0] + t) * 3 + v, c.r, c.g, c.b);
      }
      col.needsUpdate = true;
    }
  }

  buildingAt(obj: THREE.Object3D, face: number): number | undefined { return this.meshes.get(obj as THREE.Mesh)?.[face]; }
  get pickMeshes() { return [...this.meshes.keys()]; }

  /** White outline of one building, for selection. */
  outline(b: Building): THREE.LineSegments {
    const inf = this.info.get(b.id)!;
    const pts: THREE.Vector3[] = [];
    const ring = b.ring;
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i], q = ring[(i + 1) % ring.length];
      pts.push(V(p, 0.6), V(q, 0.6), V(p, inf.eaves + 0.1), V(q, inf.eaves + 0.1), V(p, 0.6), V(p, inf.eaves + 0.1));
    }
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95, depthTest: false }));
  }

  // ---------- trees ----------
  private trees() {
    const pts: { p: XY; conifer: boolean }[] = this.w.trees.map(p => ({ p, conifer: false }));
    for (const a of this.w.areas) if (a.kind === 'trees') {
      const area = ringArea(a.ring), n = Math.min(900, Math.floor(area / 150));
      let minx = Infinity, miny = Infinity, maxx = -Infinity, maxy = -Infinity;
      for (const p of a.ring) { minx = Math.min(minx, p[0]); maxx = Math.max(maxx, p[0]); miny = Math.min(miny, p[1]); maxy = Math.max(maxy, p[1]); }
      for (let i = 0, tries = 0; i < n && tries < n * 4; tries++) {
        const p: XY = [minx + this.rnd() * (maxx - minx), miny + this.rnd() * (maxy - miny)];
        if (pointIn(p, a.ring)) { pts.push({ p, conifer: this.rnd() < 0.35 }); i++; }
      }
    }
    if (pts.length > 5000) pts.length = 5000;
    const trunkG = new THREE.CylinderGeometry(0.22, 0.32, 2.6, 5); trunkG.translate(0, 1.3, 0);
    // fuller crowns: a few lumpy blobs; conifers as stacked tiers
    const blob = (r: number, x: number, y: number, z: number) => {
      const g = new THREE.IcosahedronGeometry(r, 1);
      const p = g.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) { const k = 0.85 + this.rnd() * 0.3; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
      return g.translate(x, y, z);
    };
    const leafG = mergeGeometries([blob(2.3, 0, 4.4, 0), blob(1.7, 1.3, 3.9, 0.6), blob(1.6, -1.1, 4.0, -0.7), blob(1.5, 0.2, 5.6, -0.3)])!;
    const coneG = mergeGeometries([new THREE.ConeGeometry(2.4, 3.4, 8).translate(0, 3.6, 0), new THREE.ConeGeometry(1.9, 3, 8).translate(0, 5.4, 0), new THREE.ConeGeometry(1.3, 2.6, 8).translate(0, 7.1, 0)])!;
    // the same crowns with a quarter of the faces, for trees far from the camera
    const plain = mergeGeometries([[2.3, 0, 4.4, 0], [1.7, 1.3, 3.9, 0.6], [1.6, -1.1, 4.0, -0.7], [1.5, 0.2, 5.6, -0.3]].map(([r, x, y, z]) => new THREE.IcosahedronGeometry(r * 1.06, 0).translate(x, y, z)))!;
    const trunkAt: THREE.Matrix4[] = [], leafAt: THREE.Matrix4[] = [], coneAt: THREE.Matrix4[] = [], leafCol: THREE.Color[] = [], coneCol: THREE.Color[] = [];
    const q = new THREE.Quaternion(), s = new THREE.Vector3();
    for (const t of pts) {
      const k = 0.75 + this.rnd() * 0.7;
      q.setFromEuler(new THREE.Euler(0, this.rnd() * 6.28, 0));
      s.set(k, k * (0.9 + this.rnd() * 0.3), k);
      const m = new THREE.Matrix4().compose(V(t.p, 0.1), q, s), c = new THREE.Color();
      trunkAt.push(m);
      if (t.conifer) { coneAt.push(m); coneCol.push(c.setHSL(0.3 + this.rnd() * 0.04, 0.35, 0.22 + this.rnd() * 0.06)); }
      else { leafAt.push(m); leafCol.push(c.setHSL(0.2 + this.rnd() * 0.1, 0.38 + this.rnd() * 0.15, 0.28 + this.rnd() * 0.1)); }
    }
    this.scatter(trunkG, new THREE.MeshStandardMaterial({ color: '#5b4331', roughness: 1 }), trunkAt, null, true);
    const leafMat = new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true });
    for (const m of this.scatter(leafG, leafMat, leafAt, leafCol, true)) this.crowns.push({ m, full: leafG, plain });
    this.scatter(coneG, leafMat, coneAt, coneCol, true);
  }

  // ---------- street lamps ----------
  private lamps() {
    const spots: { p: XY; n: XY }[] = [];
    for (const l of this.w.lines) {
      if (l.kind !== 'road' || l.width < 6) continue;
      let acc = 17;
      for (let i = 1; i < l.pts.length; i++) {
        const a = l.pts[i - 1], b = l.pts[i], L = dist(a, b);
        while (acc < L) {
          const t = acc / L, side = spots.length % 2 ? 1 : -1;
          const nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, off = l.width / 2 + 1.2;
          spots.push({ p: [a[0] + (b[0] - a[0]) * t + nx * off * side, a[1] + (b[1] - a[1]) * t + ny * off * side], n: [-nx * side, -ny * side] });
          acc += 34;
        }
        acc -= L;
      }
    }
    if (spots.length > 900) spots.length = 900;
    const poleG = new THREE.CylinderGeometry(0.09, 0.12, 6.5, 5); poleG.translate(0, 3.25, 0);
    const headG = new THREE.SphereGeometry(0.35, 8, 6); headG.translate(0, 6.4, 0);
    const poolG = new THREE.CircleGeometry(7, 20); poolG.rotateX(-Math.PI / 2); poolG.translate(0, 0.48, 0);
    const poles = new THREE.InstancedMesh(poleG, new THREE.MeshStandardMaterial({ color: '#3b3f45', roughness: 0.6, metalness: 0.4 }), spots.length);
    this.lampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd28a') });
    const heads = new THREE.InstancedMesh(headG, this.lampMat, spots.length);
    this.poolMat = new THREE.MeshBasicMaterial({ map: radialTex('#ffcf8a'), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const pools = new THREE.InstancedMesh(poolG, this.poolMat, spots.length);
    const m = new THREE.Matrix4();
    spots.forEach((s, i) => { m.makeTranslation(s.p[0], 0, -s.p[1]); poles.setMatrixAt(i, m); heads.setMatrixAt(i, m); pools.setMatrixAt(i, m); });
    poles.castShadow = true;
    this.pools = pools;
    this.group.add(poles, heads, pools);
  }

  // ---------- power lines ----------
  private power() {
    const pts: THREE.Vector3[] = [];
    const pylons: XY[] = [];
    for (const l of this.w.lines) if (l.kind === 'power') {
      // resample into spans of ~60 m with a sagging cable
      const span: XY[] = [l.pts[0]];
      let acc = 0;
      for (let i = 1; i < l.pts.length; i++) {
        const a = l.pts[i - 1], b = l.pts[i], L = dist(a, b);
        let d = 60 - acc;
        while (d < L) { span.push([a[0] + (b[0] - a[0]) * d / L, a[1] + (b[1] - a[1]) * d / L]); d += 60; }
        acc = (acc + L) % 60;
      }
      span.push(l.pts[l.pts.length - 1]);
      pylons.push(...span);
      for (let i = 1; i < span.length; i++) for (let k = 0; k < 8; k++) {
        const t0 = k / 8, t1 = (k + 1) / 8;
        const p = (t: number) => V([span[i - 1][0] + (span[i][0] - span[i - 1][0]) * t, span[i - 1][1] + (span[i][1] - span[i - 1][1]) * t], 22 - Math.sin(t * Math.PI) * 3);
        pts.push(p(t0), p(t1));
      }
    }
    if (!pts.length) return;
    this.powerMat = new THREE.LineBasicMaterial({ color: '#8fd9ff', transparent: true, opacity: 0.55 });
    this.group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), this.powerMat));
    // lattice-style pylon: open frame legs, cross-arms and insulators
    const leg = (x: number, z: number) => new THREE.CylinderGeometry(0.08, 0.16, 23, 4).translate(0, 11.5, 0).applyMatrix4(new THREE.Matrix4().makeShear(0, 0, 0, 0, -x * 0.055, -z * 0.055)).translate(x * 1.3, 0, z * 1.3);
    const pg = mergeGeometries([leg(-1, -1), leg(1, -1), leg(1, 1), leg(-1, 1),
      ...[5, 10, 15].map(y => new THREE.BoxGeometry(2.2 - y * 0.07, 0.08, 0.08).translate(0, y, 0)),
      new THREE.BoxGeometry(7, 0.25, 0.25).translate(0, 19, 0), new THREE.BoxGeometry(5, 0.25, 0.25).translate(0, 22, 0),
      ...[-3.2, 3.2].map(x => new THREE.CylinderGeometry(0.12, 0.12, 1.2, 6).translate(x, 18.4, 0)),
    ])!;
    const pyl = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ color: '#b3b8bc', metalness: 0.6, roughness: 0.45 }), pylons.length);
    const m = new THREE.Matrix4();
    pylons.forEach((p, i) => { m.makeTranslation(p[0], 0, -p[1]); pyl.setMatrixAt(i, m); });
    pyl.castShadow = true;
    this.group.add(pyl);
  }

  // ---------- street names ----------
  private labelRoads() {
    const best = new Map<string, { len: number; p: XY; ang: number }>();
    for (const l of this.w.lines) {
      if (l.kind !== 'road' || !l.name) continue;
      for (let i = 1; i < l.pts.length; i++) {
        const a = l.pts[i - 1], b = l.pts[i], L = dist(a, b);
        const cur = best.get(l.name);
        if (!cur || L > cur.len) best.set(l.name, { len: L, p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], ang: 0 });
      }
    }
    const marks = this.landmarkLabels.sort((a, b) => b.b.area - a.b.area).slice(0, 40);
    for (const m of marks) {
      const s = textSprite(m.b.name, true);
      s.position.copy(V(m.b.c, m.top + 8));
      this.labels.push(s); this.group.add(s);
    }
    // standalone landmarks: memorials, statues, viewpoints
    const stone = new THREE.MeshStandardMaterial({ color: '#c9c1ae', roughness: 0.8, flatShading: true });
    for (const l of this.w.landmarks.slice(0, 30)) {
      const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.9, 6, 4), stone);
      ob.position.copy(V(l.c, 3)); ob.castShadow = true; this.group.add(ob);
      const s = textSprite(l.name, true); s.position.copy(V(l.c, 12)); s.scale.multiplyScalar(0.85);
      this.labels.push(s); this.group.add(s);
    }
    const list = [...best.entries()].sort((a, b) => b[1].len - a[1].len).slice(0, 36);
    for (const [name, v] of list) {
      const s = textSprite(name);
      s.position.copy(V(v.p, 7));
      this.labels.push(s);
      this.group.add(s);
    }
  }

  // ---------- sky dome stars ----------
  private sky() {
    const n = 600, pos: number[] = [];
    for (let i = 0; i < n; i++) {
      const a = this.rnd() * Math.PI * 2, e = 0.15 + this.rnd() * 1.3, r = 4000;
      pos.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    this.stars = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false }));
    this.group.add(this.stars);
  }

  /** Night factor 0..1 */
  setNight(k: number) {
    for (const m of this.lit) m.emissiveIntensity = k * (m === this.lit[3] ? 1.1 : 1.5);
    this.poolMat.opacity = k * 0.55;
    this.pools.visible = k > 0.005; this.stars.visible = k > 0.3; // nothing to see by day, so don't draw them
    this.lampMat.color.set('#5c5a55').lerp(new THREE.Color('#ffd28a').multiplyScalar(2.2), k);
    if (this.powerMat) { this.powerMat.opacity = 0.35 + k * 0.5; this.powerMat.color.set(k > 0.5 ? '#6fe0ff' : '#9aa8b0'); }
    (this.stars.material as THREE.PointsMaterial).opacity = Math.max(0, k - 0.3);
    for (const s of this.labels) (s.material as THREE.SpriteMaterial).opacity = 1 - k * 0.45;
  }
}

// ---------- helpers ----------
const tick = () => new Promise<void>(r => setTimeout(r, 0));
function signedArea(r: XY[]) { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] - r[i][0]) * (r[j][1] + r[i][1]); return a / 2; }
function segD(p: XY, a: XY, b: XY) { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy; const t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0; return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); }
function centroid2(r: XY[]): XY { let x = 0, y = 0; for (const p of r) { x += p[0]; y += p[1]; } return [x / r.length, y / r.length]; }
function sub(a: XY, b: XY): [number, number] { return [a[0] - b[0], a[1] - b[1]]; }
function pointIn(p: XY, r: XY[]) {
  let ins = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < ((r[j][0] - r[i][0]) * (p[1] - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) ins = !ins;
  }
  return ins;
}
function orientedBox(r: XY[]) {
  let best = { area: Infinity, c: [0, 0] as XY, u: [1, 0] as XY, v: [0, 1] as XY, hu: 0, hv: 0 };
  for (let i = 0; i < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length], L = dist(a, b);
    if (L < 0.5) continue;
    const u: XY = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], v: XY = [-u[1], u[0]];
    let mu = Infinity, Mu = -Infinity, mv = Infinity, Mv = -Infinity;
    for (const p of r) { const pu = p[0] * u[0] + p[1] * u[1], pv = p[0] * v[0] + p[1] * v[1]; mu = Math.min(mu, pu); Mu = Math.max(Mu, pu); mv = Math.min(mv, pv); Mv = Math.max(Mv, pv); }
    const area = (Mu - mu) * (Mv - mv);
    if (area < best.area) {
      const cu = (mu + Mu) / 2, cv = (mv + Mv) / 2;
      best = { area, c: [u[0] * cu + v[0] * cv, u[1] * cu + v[1] * cv], u, v, hu: (Mu - mu) / 2, hv: (Mv - mv) / 2 };
    }
  }
  return best;
}
function boxInto(buf: { pos: number[]; col: number[] }, ids: number[], id: number, c: XY, hx: number, hz: number, y0: number, y1: number, col: THREE.Color) {
  const P = (x: number, y: number, z: number) => new THREE.Vector3(c[0] + x, y, -(c[1] + z));
  const v = [P(-hx, y0, -hz), P(hx, y0, -hz), P(hx, y0, hz), P(-hx, y0, hz), P(-hx, y1, -hz), P(hx, y1, -hz), P(hx, y1, hz), P(-hx, y1, hz)];
  const f = [[0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7], [4, 5, 6], [4, 6, 7]];
  for (const [a, b, d] of f) {
    buf.pos.push(v[a].x, v[a].y, v[a].z, v[b].x, v[b].y, v[b].z, v[d].x, v[d].y, v[d].z);
    for (let i = 0; i < 3; i++) buf.col.push(col.r, col.g, col.b);
    ids.push(id);
  }
}
function offset(pts: XY[], o: number): XY[] {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = dist(a, b) || 1;
    return [p[0] - (b[1] - a[1]) / L * o, p[1] + (b[0] - a[0]) / L * o] as XY;
  });
}
function dashes(pts: XY[], y: number): THREE.BufferGeometry[] {
  const out: XY[][] = [];
  let acc = 0, on = true, cur: XY[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], L = dist(a, b);
    let d = 0;
    while (d < L) {
      const step = Math.min(L - d, (on ? 3 : 5) - acc);
      d += step; acc += step;
      const p: XY = [a[0] + (b[0] - a[0]) * d / L, a[1] + (b[1] - a[1]) * d / L];
      if (on) cur.push(p);
      if (acc >= (on ? 3 : 5) - 1e-6) { if (on) out.push(cur); on = !on; acc = 0; cur = [p]; }
    }
  }
  return out.filter(s => s.length > 1).map(s => Town.ribbon(s, 0.22, y, false));
}
export function mergeSimple(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let nPos = 0, nIdx = 0;
  for (const g of geos) { nPos += g.getAttribute('position').count; nIdx += g.index ? g.index.count : g.getAttribute('position').count; }
  const pos = new Float32Array(nPos * 3), nor = new Float32Array(nPos * 3), uv = new Float32Array(nPos * 2), idx = new Uint32Array(nIdx);
  let po = 0, io = 0;
  for (const g of geos) {
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), u = g.getAttribute('uv');
    pos.set(p.array as Float32Array, po * 3);
    if (n) nor.set(n.array as Float32Array, po * 3);
    if (u) uv.set(u.array as Float32Array, po * 2);
    if (g.index) { const ix = g.index.array; for (let i = 0; i < ix.length; i++) idx[io + i] = ix[i] + po; io += ix.length; }
    else { for (let i = 0; i < p.count; i++) idx[io + i] = po + i; io += p.count; }
    po += p.count;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}

function windowTextures(aniso: number): [THREE.Texture, THREE.Texture] {
  // 4 bays x 4 floors per tile. Map: white wall with dark glazing. Emissive: random warm windows.
  const S = 256, cell = S / 4;
  const a = document.createElement('canvas'); a.width = a.height = S;
  const b = document.createElement('canvas'); b.width = b.height = S;
  const ga = a.getContext('2d')!, gb = b.getContext('2d')!;
  ga.fillStyle = '#ffffff'; ga.fillRect(0, 0, S, S);
  gb.fillStyle = '#000'; gb.fillRect(0, 0, S, S);
  let seed = 99;
  const r = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x = i * cell + cell * 0.28, y = j * cell + cell * 0.2, w = cell * 0.44, h = cell * 0.5;
    ga.fillStyle = '#d9d4c8'; ga.fillRect(x - 3, y - 3, w + 6, h + 7);         // frame / sill
    ga.fillStyle = '#2d3742'; ga.fillRect(x, y, w, h);                         // glass
    ga.fillStyle = 'rgba(255,255,255,.18)'; ga.fillRect(x, y, w * 0.45, h);   // reflection
    ga.fillStyle = '#d9d4c8'; ga.fillRect(x + w / 2 - 1.5, y, 3, h);          // mullion
    if (r() < 0.42) {
      const warm = ['#ffd38a', '#ffc46b', '#ffe2b0', '#9fd0ff'][Math.floor(r() * 4)];
      gb.fillStyle = warm; gb.globalAlpha = 0.6 + r() * 0.4; gb.fillRect(x, y, w, h);
    }
  }
  const ta = new THREE.CanvasTexture(a), tb = new THREE.CanvasTexture(b);
  for (const t of [ta, tb]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.colorSpace = THREE.SRGBColorSpace; }
  return [ta, tb];
}
function gothicTextures(aniso: number): [THREE.Texture, THREE.Texture] {
  // 12 m wide x 24 m tall tile: dressed stone courses, two tall lancet windows with tracery.
  const W = 256, H = 512;
  const a = document.createElement('canvas'); a.width = W; a.height = H;
  const b = document.createElement('canvas'); b.width = W; b.height = H;
  const ga = a.getContext('2d')!, gb = b.getContext('2d')!;
  ga.fillStyle = '#ffffff'; ga.fillRect(0, 0, W, H);
  gb.fillStyle = '#000'; gb.fillRect(0, 0, W, H);
  ga.strokeStyle = 'rgba(0,0,0,.07)'; ga.lineWidth = 2;
  for (let y = 0; y < H; y += 16) { ga.beginPath(); ga.moveTo(0, y); ga.lineTo(W, y); ga.stroke(); for (let x = (y / 16) % 2 ? 0 : 20; x < W; x += 40) { ga.beginPath(); ga.moveTo(x, y); ga.lineTo(x, y + 16); ga.stroke(); } }
  const lancet = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
    g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w * 0.9);
    g.quadraticCurveTo(x, y, x + w / 2, y - w * 0.25); g.quadraticCurveTo(x + w, y, x + w, y + w * 0.9);
    g.lineTo(x + w, y + h); g.closePath();
  };
  for (const x of [52, 160]) {
    // windows sit high on the wall (v is measured from the ground: canvas bottom = ground)
    const y = 120, w = 44, h = 210;
    ga.fillStyle = '#cfc6b2'; lancet(ga, x - 6, y - 6, w + 12, h + 12); ga.fill();
    ga.fillStyle = '#26303d'; lancet(ga, x, y, w, h); ga.fill();
    ga.strokeStyle = '#cfc6b2'; ga.lineWidth = 3;
    ga.beginPath(); ga.moveTo(x + w / 2, y); ga.lineTo(x + w / 2, y + h); ga.stroke();
    for (let k = 1; k < 4; k++) { ga.beginPath(); ga.moveTo(x, y + (h * k) / 4); ga.lineTo(x + w, y + (h * k) / 4); ga.stroke(); }
    const grad = gb.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, '#ffcf7a'); grad.addColorStop(0.5, '#ff9f5a'); grad.addColorStop(1, '#c97bff');
    gb.fillStyle = grad; gb.globalAlpha = 0.75; lancet(gb, x, y, w, h); gb.fill(); gb.globalAlpha = 1;
  }
  const ta = new THREE.CanvasTexture(a), tb = new THREE.CanvasTexture(b);
  for (const t of [ta, tb]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.colorSpace = THREE.SRGBColorSpace; t.flipY = true; }
  return [ta, tb];
}
function claddingTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64);
  for (let x = 0; x < 64; x += 8) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x, 0, 2, 64); }
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 54, 64, 10);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(4, 1);
  return t;
}
export function radialTex(color: string) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
function textSprite(text: string, landmark = false) {
  const c = document.createElement('canvas');
  const g = c.getContext('2d')!;
  const F = 44;
  g.font = `600 ${F}px Inter, system-ui, sans-serif`;
  const w = Math.ceil(g.measureText(text).width) + 28;
  c.width = w; c.height = F + 24;
  g.font = `600 ${F}px Inter, system-ui, sans-serif`;
  g.textBaseline = 'middle';
  g.lineWidth = 8; g.strokeStyle = 'rgba(20,24,30,.85)'; g.strokeText(text, 14, c.height / 2);
  g.fillStyle = landmark ? '#ffd27a' : '#f4f1ea'; g.fillText(text, 14, c.height / 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  // fixed size on screen, so names stay readable without swamping close-ups
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, sizeAttenuation: false }));
  const k = landmark ? 0.00042 : 0.00034;
  s.scale.set(c.width * k, c.height * k, 1);
  s.renderOrder = 5;
  return s;
}
