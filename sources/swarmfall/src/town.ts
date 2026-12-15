// Builds the diorama town from World data: ground board, areas, roads, buildings, trees, lamps, labels, sites.
import * as THREE from 'three';
import { World, XY, Role, Building, ringArea, dist } from './world';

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

export interface BuildingMesh { wall: [number, number]; wallPlain: boolean; roof: [number, number]; roofBase: THREE.Color[]; top: number; eaves: number }

export class Town {
  group = new THREE.Group();
  wallsWin!: THREE.Mesh; wallsPlain!: THREE.Mesh; wallsStone!: THREE.Mesh; roofs!: THREE.Mesh;
  info = new Map<number, BuildingMesh>();
  roofH = new Map<number, number>();
  triWin: number[] = []; triPlain: number[] = []; triStone: number[] = []; triRoof: number[] = [];
  stoneMat!: THREE.MeshStandardMaterial;
  winMat!: THREE.MeshStandardMaterial;
  lampMat!: THREE.MeshBasicMaterial; poolMat!: THREE.MeshBasicMaterial;
  powerMat!: THREE.LineBasicMaterial;
  stars!: THREE.Points;
  labels: THREE.Sprite[] = [];
  landmarkLabels: { b: Building; top: number }[] = [];
  siteMeshes: THREE.Object3D[] = [];
  siteLights: THREE.Mesh[] = [];
  coreRing?: THREE.Mesh;
  private rnd: () => number;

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
    await step(0.8, 'Planting trees', () => this.trees());
    await step(0.88, 'Wiring street lamps and pylons', () => { this.lamps(); this.power(); });
    await step(0.95, 'Signposting streets and landmarks', () => { this.labelRoads(); this.sky(); });
    p(1, 'Ready');
  }

  // ---------- board ----------
  private ground() {
    const R = this.w.radius;
    const g = new THREE.CylinderGeometry(R + 30, R + 38, 26, 128, 1);
    const side = new THREE.MeshStandardMaterial({ color: '#5a4636', roughness: 1 });
    const top = new THREE.MeshStandardMaterial({ color: '#82956a', roughness: 1 });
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
    const mats = {
      grass: new THREE.MeshStandardMaterial({ color: '#7f9c57', roughness: 1 }),
      trees: new THREE.MeshStandardMaterial({ color: '#4f6b3b', roughness: 1 }),
      water: new THREE.MeshStandardMaterial({ color: '#4a7d9a', roughness: 0.15, metalness: 0.1 }),
      industrial: new THREE.MeshStandardMaterial({ color: '#9c968a', roughness: 1 }),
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
      const u0 = uvScale ? acc / uvScale : 0, u1 = uvScale ? (acc + L) / uvScale : 1;
      uv.push(u0, 0, u0, 1, u1, 0, u1, 1);
      idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      acc += L;
    }
    if (round) for (let i = 0; i < pts.length; i++) {
      const c = pts[i], base = pos.length / 3, n = 10;
      pos.push(c[0], y, -c[1]); uv.push(0, 0.5);
      for (let k = 0; k <= n; k++) { const t = (k / n) * Math.PI * 2; pos.push(c[0] + Math.cos(t) * hw, y, -(c[1] + Math.sin(t) * hw)); uv.push(0, 0.5); }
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
        if (l.width >= 6) pave.push(Town.ribbon(l.pts, l.width + 3.4, 0.3));
        road.push(Town.ribbon(l.pts, l.width, 0.4));
        if (l.width >= 7) mark.push(...dashes(l.pts, 0.5));
      } else if (l.kind === 'path') path.push(Town.ribbon(l.pts, l.width, 0.34));
      else if (l.kind === 'rail') {
        rail.push(Town.ribbon(l.pts, 5, 0.32));
        railTop.push(Town.ribbon(offset(l.pts, 0.75), 0.25, 0.55, false), Town.ribbon(offset(l.pts, -0.75), 0.25, 0.55, false));
      } else if (l.kind === 'water') water.push(Town.ribbon(l.pts, l.width, 0.22));
    }
    this.merged(water, new THREE.MeshStandardMaterial({ color: '#4a7d9a', roughness: 0.15, metalness: 0.1 }));
    this.merged(pave, new THREE.MeshStandardMaterial({ color: '#a7a39a', roughness: 1 }));
    this.merged(path, new THREE.MeshStandardMaterial({ color: '#c3ae84', roughness: 1 }));
    this.merged(rail, new THREE.MeshStandardMaterial({ color: '#6a6158', roughness: 1 }));
    this.merged(railTop, new THREE.MeshStandardMaterial({ color: '#c9ccd0', roughness: 0.4, metalness: 0.6 }));
    this.merged(road, new THREE.MeshStandardMaterial({ color: '#43464c', roughness: 0.95 }));
    this.merged(mark, new THREE.MeshStandardMaterial({ color: '#e9e6dc', roughness: 0.8 }));
  }

  // ---------- buildings ----------
  private async buildings(onP: (f: number) => void) {
    const win = { pos: [] as number[], nor: [] as number[], uv: [] as number[], col: [] as number[] };
    const plain = { pos: [] as number[], nor: [] as number[], uv: [] as number[], col: [] as number[] };
    const stone = { pos: [] as number[], nor: [] as number[], uv: [] as number[], col: [] as number[] };
    const roof = { pos: [] as number[], nor: [] as number[], col: [] as number[] };
    const BAY = 12, FLOOR = 12.4;

    const tri = (buf: { pos: number[]; col: number[] }, ids: number[], id: number, a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, col: THREE.Color) => {
      buf.pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      for (let i = 0; i < 3; i++) buf.col.push(col.r, col.g, col.b);
      ids.push(id);
    };
    const quadWall = (buf: typeof win, ids: number[], id: number, p: XY, q: XY, y0: number, y1: number, u0: number, col: THREE.Color, vs = FLOOR) => {
      const L = dist(p, q);
      const A = V(p, y0), B = V(q, y0), C = V(q, y1), D = V(p, y1);
      const n = new THREE.Vector3(q[1] - p[1], 0, q[0] - p[0]).normalize(); // outward for CCW rings
      const u1 = u0 + L / BAY, v0 = y0 / vs, v1 = y1 / vs;
      buf.pos.push(A.x, A.y, A.z, B.x, B.y, B.z, C.x, C.y, C.z, A.x, A.y, A.z, C.x, C.y, C.z, D.x, D.y, D.z);
      buf.uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
      for (let i = 0; i < 6; i++) { buf.nor.push(n.x, n.y, n.z); buf.col.push(col.r, col.g, col.b); }
      ids.push(id, id);
      return u1;
    };

    const pick = <T,>(arr: T[]) => arr[Math.floor(this.rnd() * arr.length)];
    const css = (c: string | undefined, fallback: string) => { if (!c) return new THREE.Color(fallback); try { return new THREE.Color(c); } catch { return new THREE.Color(fallback); } };

    /** One extruded mass (a whole building or one building:part) with its roof. Returns [roof top, usable roof height]. */
    const mass = (id: number, ringIn: XY[], minH: number, height: number, shape: string | undefined, wallCol: THREE.Color, roofCol: THREE.Color,
      role: Role, kind: string, heuristic: boolean, plainWalls: boolean): [number, number] => {
      const ring = ringIn.slice();
      if (signedArea(ring) < 0) ring.reverse();
      const area = Math.abs(signedArea(ring));
      const church0 = ['church', 'cathedral', 'chapel', 'castle'].includes(kind) || role === 'church';
      const buf = plainWalls ? plain : church0 ? stone : win, ids = plainWalls ? this.triPlain : church0 ? this.triStone : this.triWin;
      const vscale = church0 ? 24 : FLOOR;
      const obb = orientedBox(ring);
      const rect = obb.area > 0 && area / obb.area > 0.86;
      let sh = (shape || '').toLowerCase();
      if (['gabled', 'gambrel', 'mansard', 'saltbox', 'half-hipped', 'side_hipped', 'round'].includes(sh)) sh = 'gabled';
      if (['cone', 'pyramid'].includes(sh)) sh = 'pyramidal';
      if (['onion'].includes(sh)) sh = 'dome';
      if (!sh && heuristic && rect && area < 900 && !['industrial', 'flats', 'office', 'hospital'].includes(role)) sh = 'gabled';
      if ((sh === 'gabled' || sh === 'hipped') && !rect) sh = area < 600 ? 'pyramidal' : 'flat';
      const church = ['church', 'cathedral', 'chapel'].includes(kind) || role === 'church';
      let eaves = Math.max(minH + 3, height);
      let spireTop = 0;
      if (church && heuristic) { if (height > 20) { spireTop = height; eaves = Math.min(14, height * 0.45); } else spireTop = height + 20; }
      let u = this.rnd() * 3;
      for (let i = 0; i < ring.length; i++) u = quadWall(buf, ids, id, ring[i], ring[(i + 1) % ring.length], minH, eaves, u, wallCol, vscale);
      let top = eaves;
      const { c, u: ax, v: ay, hu, hv } = obb;
      const long = hu >= hv;
      const L = (long ? hu : hv) + 0.3, S = (long ? hv : hu) + 0.4;
      const du: XY = long ? ax : ay, dv: XY = long ? ay : ax;
      const P = (s2: number, t: number): XY => [c[0] + du[0] * s2 + dv[0] * t, c[1] + du[1] * s2 + dv[1] * t];
      if (sh === 'gabled' || sh === 'hipped') {
        const rise = Math.min(6, S * 0.75);
        top = eaves + rise;
        const e1 = V(P(-L, -S), eaves), e2 = V(P(L, -S), eaves), e3 = V(P(L, S), eaves), e4 = V(P(-L, S), eaves);
        const k = sh === 'hipped' ? Math.max(0, L - S) : L;
        const r1 = V(P(-k, 0), top), r2 = V(P(k, 0), top);
        tri(roof, this.triRoof, id, e1, e2, r2, roofCol); tri(roof, this.triRoof, id, e1, r2, r1, roofCol);
        tri(roof, this.triRoof, id, e3, e4, r1, roofCol); tri(roof, this.triRoof, id, e3, r1, r2, roofCol);
        const endCol = sh === 'hipped' ? roofCol : wallCol;
        tri(roof, this.triRoof, id, e4, e1, r1, endCol); tri(roof, this.triRoof, id, e2, e3, r2, endCol);
        if (role === 'house' && this.rnd() < 0.7) {
          const ch = P(k * 0.6 * (this.rnd() < 0.5 ? -1 : 1), S * 0.25);
          boxInto(roof, this.triRoof, id, ch, 0.5, 0.5, eaves + rise * 0.5, top + 1.2, new THREE.Color('#7b4535'));
        }
      } else if (sh === 'pyramidal' || sh === 'dome') {
        const cc = centroid2(ring), rad = Math.sqrt(area / Math.PI);
        if (sh === 'pyramidal') {
          top = eaves + Math.min(12, rad * 0.9);
          const apex = V(cc, top);
          for (let i = 0; i < ring.length; i++) tri(roof, this.triRoof, id, V(ring[i], eaves), V(ring[(i + 1) % ring.length], eaves), apex, roofCol);
        } else {
          const steps = 5, H = rad * 0.9;
          let prev = ring.map(p => V(p, eaves));
          for (let k2 = 1; k2 <= steps; k2++) {
            const phi = (k2 / steps) * Math.PI / 2, sc = Math.cos(phi), y = eaves + Math.sin(phi) * H;
            const cur = ring.map(p => V([cc[0] + (p[0] - cc[0]) * sc, cc[1] + (p[1] - cc[1]) * sc], y));
            for (let i = 0; i < ring.length; i++) {
              const j = (i + 1) % ring.length;
              tri(roof, this.triRoof, id, prev[i], prev[j], cur[j], roofCol); tri(roof, this.triRoof, id, prev[i], cur[j], cur[i], roofCol);
            }
            prev = cur;
          }
          top = eaves + H;
        }
      } else {
        const flat = THREE.ShapeUtils.triangulateShape(ring.map(p => new THREE.Vector2(p[0], p[1])), []);
        for (const [i, j, k2] of flat) tri(roof, this.triRoof, id, V(ring[i], eaves), V(ring[j], eaves), V(ring[k2], eaves), roofCol);
        if (heuristic && role !== 'industrial' && area > 120 && area < 3000) boxInto(roof, this.triRoof, id, centroid2(ring), 1.6, 1.2, eaves, eaves + 1.4, new THREE.Color('#8b8e92'));
      }
      if (spireTop) {
        // west tower with a spire, true to the mapped height where there is one
        const end: XY = [c[0] - du[0] * (L - 3.5), c[1] - du[1] * (L - 3.5)];
        const towerTop = eaves + Math.max(5, (spireTop - eaves) * 0.4);
        boxInto(roof, this.triRoof, id, end, 3.2, 3.2, 0, towerTop, wallCol.clone().offsetHSL(0, 0, -0.04));
        const corners: XY[] = [[-3.2, -3.2], [3.2, -3.2], [3.2, 3.2], [-3.2, 3.2]];
        const apex = V(end, spireTop), slate = new THREE.Color('#4b4f58');
        for (let i = 0; i < 4; i++) {
          const p = corners[i], q = corners[(i + 1) % 4];
          tri(roof, this.triRoof, id, V([end[0] + p[0], end[1] + p[1]], towerTop), V([end[0] + q[0], end[1] + q[1]], towerTop), apex, slate);
        }
        top = spireTop;
      }
      const usable = sh === 'gabled' || sh === 'hipped' ? eaves + (top - eaves) * 0.5 : sh === 'pyramidal' || sh === 'dome' ? eaves + 1 : eaves;
      return [top, spireTop ? eaves + (Math.min(top, eaves + 6) - eaves) * 0.5 : usable];
    };

    let n = 0;
    for (const b of this.w.buildings) {
      if (++n % 250 === 0) { onP(n / this.w.buildings.length); await tick(); }
      const wallCol = css(b.wallCol, pick(WALL[b.role]));
      if (!b.wallCol) wallCol.offsetHSL(0, 0, (this.rnd() - 0.5) * 0.05);
      const roofDefault = b.role === 'industrial' ? pick(ROOF.industrial) : pick(ROOF.pitched);
      const plainWalls = b.role === 'industrial';
      const buf = plainWalls ? plain : win;
      const w0 = buf.pos.length / 9, wp0 = (plainWalls ? win : plain).pos.length / 9;
      const r0 = roof.pos.length / 9;
      let top = 0, usable = 0;
      if (b.parts?.length) {
        // mapped building parts: each piece at its own height and roof
        for (const pt of b.parts) {
          const [t2, u2] = mass(b.id, pt.ring, pt.minH, pt.height, pt.roofShape || 'flat', css(pt.wallCol || b.wallCol, '#' + wallCol.getHexString()),
            css(pt.roofCol || b.roofCol, pt.roofShape && pt.roofShape !== 'flat' ? '#4b4f58' : pick(ROOF.flat)), b.role, b.kind || '', false, plainWalls);
          top = Math.max(top, t2);
          if (Math.hypot(...sub(centroid2(pt.ring), b.c)) < Math.sqrt(b.area) * 0.6 || !usable) usable = Math.max(usable, u2);
        }
      } else {
        const flatish = !b.roofShape && !['house', 'church', 'pub', 'school', 'civic', 'shop'].includes(b.role);
        [top, usable] = mass(b.id, b.ring, 0, Math.max(3.2, b.height), b.roofShape, wallCol,
          css(b.roofCol, flatish ? pick(ROOF.flat) : roofDefault), b.role, b.kind || '', true, plainWalls);
      }
      const r1 = roof.pos.length / 9;
      const cols: THREE.Color[] = [];
      for (let i = r0 * 9; i < r1 * 9; i += 3) cols.push(new THREE.Color(roof.col[i], roof.col[i + 1], roof.col[i + 2]));
      void wp0;
      this.info.set(b.id, { wall: [w0, buf.pos.length / 9 - w0], wallPlain: plainWalls, roof: [r0, r1 - r0], roofBase: cols, top, eaves: Math.max(3.2, Math.min(b.height, top)) });
      this.roofH.set(b.id, usable || b.height);
      if (b.landmark && b.name) this.landmarkLabels.push({ b, top });
    }

    const [winTex, litTex] = windowTextures(this.maxAniso);
    this.winMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: winTex, emissiveMap: litTex, emissive: new THREE.Color('#ffc46b'), emissiveIntensity: 0, roughness: 0.9 });
    const mk = (b: { pos: number[]; nor: number[]; uv?: number[]; col: number[] }, mat: THREE.Material, flat = false) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      if (b.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
      if (flat || !b.nor.length) g.computeVertexNormals(); else g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
      const m = new THREE.Mesh(g, mat);
      m.castShadow = true; m.receiveShadow = true;
      this.group.add(m);
      return m;
    };
    this.wallsWin = mk(win, this.winMat);
    const [gTex, gLit] = gothicTextures(this.maxAniso);
    this.stoneMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: gTex, emissiveMap: gLit, emissive: new THREE.Color('#ffb85c'), emissiveIntensity: 0, roughness: 0.95 });
    this.wallsStone = mk(stone, this.stoneMat);
    this.wallsPlain = mk(plain, new THREE.MeshStandardMaterial({ vertexColors: true, map: claddingTexture(), roughness: 0.8, metalness: 0.15 }));
    this.roofs = mk({ ...roof, nor: [] }, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: true, side: THREE.DoubleSide }), true);
  }

  /** Recolour a building's roof: secured buildings get a teal tint, the HQ full teal. */
  setRoofTint(id: number, k: number, tint?: string) {
    const inf = this.info.get(id);
    if (!inf) return;
    const col = this.roofs.geometry.getAttribute('color') as THREE.BufferAttribute;
    const c = new THREE.Color();
    for (let t = 0; t < inf.roof[1]; t++) {
      c.copy(inf.roofBase[t]).lerp(tint ? new THREE.Color(tint) : TEAL, k);
      for (let v = 0; v < 3; v++) col.setXYZ((inf.roof[0] + t) * 3 + v, c.r, c.g, c.b);
    }
    col.needsUpdate = true;
  }

  buildingAt(obj: THREE.Object3D, face: number): number | undefined {
    if (obj === this.wallsWin) return this.triWin[face];
    if (obj === this.wallsPlain) return this.triPlain[face];
    if (obj === this.wallsStone) return this.triStone[face];
    if (obj === this.roofs) return this.triRoof[face];
  }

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
    const leafG = new THREE.IcosahedronGeometry(2.6, 0); leafG.translate(0, 4.4, 0);
    const coneG = new THREE.ConeGeometry(2.3, 7, 6); coneG.translate(0, 5.6, 0);
    const trunks = new THREE.InstancedMesh(trunkG, new THREE.MeshStandardMaterial({ color: '#5b4331', roughness: 1 }), pts.length);
    const leaves = new THREE.InstancedMesh(leafG, new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), pts.filter(t => !t.conifer).length);
    const cones = new THREE.InstancedMesh(coneG, new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), pts.filter(t => t.conifer).length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), c = new THREE.Color();
    let li = 0, ci = 0;
    pts.forEach((t, i) => {
      const k = 0.75 + this.rnd() * 0.7;
      q.setFromEuler(new THREE.Euler(0, this.rnd() * 6.28, 0));
      s.set(k, k * (0.9 + this.rnd() * 0.3), k);
      m.compose(V(t.p, 0.1), q, s);
      trunks.setMatrixAt(i, m);
      if (t.conifer) { cones.setMatrixAt(ci, m); cones.setColorAt(ci++, c.setHSL(0.3 + this.rnd() * 0.04, 0.35, 0.22 + this.rnd() * 0.06)); }
      else { leaves.setMatrixAt(li, m); leaves.setColorAt(li++, c.setHSL(0.2 + this.rnd() * 0.1, 0.38 + this.rnd() * 0.15, 0.28 + this.rnd() * 0.1)); }
    });
    for (const im of [trunks, leaves, cones]) { im.castShadow = true; im.receiveShadow = true; this.group.add(im); }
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
    const pg = new THREE.CylinderGeometry(0.3, 1.8, 23, 4); pg.translate(0, 11.5, 0);
    const pyl = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ color: '#7b8187', metalness: 0.5, roughness: 0.5, wireframe: false }), pylons.length);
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
      const s = textSprite(l.name, true); s.position.copy(V(l.c, 12)); s.scale.multiplyScalar(0.8);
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
    this.winMat.emissiveIntensity = k * 1.6;
    this.stoneMat.emissiveIntensity = k * 1.3;
    this.poolMat.opacity = k * 0.55;
    this.lampMat.color.set('#5c5a55').lerp(new THREE.Color('#ffd28a').multiplyScalar(2.2), k);
    if (this.powerMat) { this.powerMat.opacity = 0.35 + k * 0.5; this.powerMat.color.set(k > 0.5 ? '#6fe0ff' : '#9aa8b0'); }
    (this.stars.material as THREE.PointsMaterial).opacity = Math.max(0, k - 0.3);
    for (const s of this.labels) (s.material as THREE.SpriteMaterial).opacity = 1 - k * 0.45;
  }
}

// ---------- helpers ----------
const tick = () => new Promise<void>(r => setTimeout(r, 0));
function signedArea(r: XY[]) { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] - r[i][0]) * (r[j][1] + r[i][1]); return a / 2; }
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
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
  const k = 0.11;
  s.scale.set(c.width * k, c.height * k, 1);
  s.renderOrder = 5;
  return s;
}
