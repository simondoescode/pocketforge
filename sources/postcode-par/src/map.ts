// OSM features -> surface mask, buildings, trees and height fields.
// Map coordinates are metres: x east, y south, (0,0) is the north-west corner of the board.
import type { OsmEl } from './geo';

export const SIZE = 900;            // board, metres square
export const ROUGH = 0, FAIR = 1, ROAD = 2, HEAVY = 3, WATER = 4, BLD = 5, GREEN = 6;
/** line features that are obstacles, not ground: they never enter the surface mask, so hole layouts don't change */
export const BARRIER = 7, RAIL = 8;
export const HEDGE = 1, WALL = 2, FENCE = 3;
export const GREEN_R = 12, CUP_R = 1.1;
export const ROAD_DROP = 0.15, WATER_BED = 1.0, WATER_LEVEL = 0.45;

export type Pt = [number, number];
export interface Feature {
  c: number; k: 'poly' | 'line'; w?: number; bridge?: boolean; foot?: boolean; pave?: boolean;
  sand?: boolean; wood?: boolean; field?: boolean; bk?: number;
  rings: Pt[][]; bb: [number, number, number, number];
  name?: string; hw?: string; tags?: Record<string, string>; id?: number;
}

export function hashStr(s: string) { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export function mulberry(a: number) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const clamp = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v;
export const hash2 = (a: number, b: number) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

export function projector(lat0: number, lon0: number) {
  const kx = 111320 * Math.cos(lat0 * Math.PI / 180), ky = 110540;
  return (lat: number, lon: number): Pt => [(lon - lon0) * kx + SIZE / 2, (lat0 - lat) * ky + SIZE / 2];
}

const ROAD_W: Record<string, number> = { motorway: 16, trunk: 14, primary: 12, secondary: 11, tertiary: 10, motorway_link: 8, trunk_link: 8, primary_link: 8,
  secondary_link: 8, tertiary_link: 8, residential: 8, unclassified: 8, living_street: 7, service: 5, pedestrian: 6, track: 4,
  footway: 2.5, path: 2, cycleway: 2.5, bridleway: 2.5, steps: 2 };

export function classify(t: Record<string, string>): Omit<Feature, 'rings' | 'bb'> | null {
  if (t.building && t.building !== 'no') return { c: BLD, k: 'poly' };
  if (t.barrier) {
    const bk = t.barrier === 'hedge' ? HEDGE : /^(wall|retaining_wall|city_wall)$/.test(t.barrier) ? WALL : /^(fence|guard_rail)$/.test(t.barrier) ? FENCE : 0;
    return bk ? { c: BARRIER, k: 'line', bk } : null;
  }
  if (t.railway && /^(rail|light_rail|narrow_gauge|tram)$/.test(t.railway)) {
    if ((t.tunnel && t.tunnel !== 'no') || (t.bridge && t.bridge !== 'no')) return null;
    return { c: RAIL, k: 'line', w: t.railway === 'tram' ? 3 : 7, bridge: false, foot: t.railway === 'tram' };
  }
  if (t.highway) {
    if (/^(proposed|construction|abandoned|platform|bus_stop|elevator|raceway)$/.test(t.highway)) return null;
    if (t.tunnel && t.tunnel !== 'no') return null;
    if (t.area === 'yes') return { c: ROAD, k: 'poly', pave: true };
    const w = ROAD_W[t.highway] || 5;
    return { c: ROAD, k: 'line', w, bridge: (!!t.bridge && t.bridge !== 'no') || +t.layer > 0, foot: w <= 3 };
  }
  if (t.amenity === 'parking') return { c: ROAD, k: 'poly', pave: true };
  const nat = t.natural || '', lu = t.landuse || '', le = t.leisure || '', ww = t.waterway || '', golf = t.golf || '';
  if (nat === 'water' || ww === 'riverbank' || ww === 'dock' || lu === 'reservoir' || lu === 'basin' || le === 'swimming_pool' || /water_hazard/.test(golf))
    return { c: WATER, k: 'poly' };
  if (/^(river|canal|stream|drain|ditch)$/.test(ww))
    return (t.tunnel && t.tunnel !== 'no') ? null : { c: WATER, k: 'line', w: ({ river: 14, canal: 10, stream: 3, drain: 2, ditch: 2 } as Record<string, number>)[ww] };
  if (golf === 'bunker' || nat === 'sand' || nat === 'beach') return { c: HEAVY, k: 'poly', sand: true };
  if (nat === 'wood' || nat === 'scrub' || nat === 'heath' || lu === 'forest' || lu === 'allotments') return { c: HEAVY, k: 'poly', wood: true };
  if (/^(park|garden|pitch|golf_course|common|recreation_ground|playground|dog_park)$/.test(le) ||
      /^(grass|recreation_ground|meadow|village_green|cemetery|greenfield)$/.test(lu) || nat === 'grassland' || /^(fairway|green|tee|rough)$/.test(golf))
    return { c: FAIR, k: 'poly' };
  if (lu === 'farmland' || lu === 'farmyard') return { c: ROUGH, k: 'poly', field: true };
  return null;
}

export function joinRings(ws: Pt[][]): Pt[][] {
  const out: Pt[][] = [], pool = ws.slice();
  const eq = (a: Pt, b: Pt) => Math.abs(a[0] - b[0]) < .01 && Math.abs(a[1] - b[1]) < .01;
  while (pool.length) {
    let cur = pool.pop()!.slice(), guard = 0;
    while (!eq(cur[0], cur[cur.length - 1]) && guard++ < 1000) {
      const end = cur[cur.length - 1]; let found = -1, rev = false;
      for (let i = 0; i < pool.length; i++) {
        const w = pool[i];
        if (eq(w[0], end)) { found = i; break; }
        if (eq(w[w.length - 1], end)) { found = i; rev = true; break; }
      }
      if (found < 0) break;
      let w = pool.splice(found, 1)[0]; if (rev) w = w.slice().reverse();
      cur = cur.concat(w.slice(1));
    }
    if (cur.length > 2) out.push(cur);
  }
  return out;
}

const KEEP_TAGS = /^(building|height|building:levels|roof:shape|roof:levels|roof:colour|roof:material|building:colour|min_height|name|highway|amenity|shop)$/;
const r1 = (v: number) => Math.round(v * 10) / 10;

export interface TreePt { x: number; y: number }

/** Turns raw Overpass elements into compact features (also what gets cached per course). */
export function buildFeatures(els: OsmEl[], P: (lat: number, lon: number) => Pt): { F: Feature[]; trees: TreePt[] } {
  const F: Feature[] = [], trees: TreePt[] = [];
  for (const e of els) {
    const t = e.tags || {};
    if (e.type === 'node') {
      if (t.natural === 'tree' && e.lat != null && e.lon != null) {
        const [x, y] = P(e.lat, e.lon); if (x > 2 && y > 2 && x < SIZE - 2 && y < SIZE - 2) trees.push({ x: r1(x), y: r1(y) });
      }
      continue;
    }
    // rows of street trees mapped as a line: a tree every ~7 m along it
    if (t.natural === 'tree_row' && e.type === 'way' && e.geometry) {
      const r = e.geometry.filter(Boolean).map(g => P(g!.lat, g!.lon));
      for (let i = 1; i < r.length; i++) {
        const [ax, ay] = r[i - 1], [bx, by] = r[i], L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(L / 7));
        for (let k = i === 1 ? 0 : 1; k <= n; k++) {
          const x = ax + (bx - ax) * k / n, y = ay + (by - ay) * k / n;
          if (x > 2 && y > 2 && x < SIZE - 2 && y < SIZE - 2) trees.push({ x: r1(x), y: r1(y) });
        }
      }
      continue;
    }
    const cl = classify(t); if (!cl) continue;
    let rings: Pt[][] = [];
    if (e.type === 'way' && e.geometry) {
      const r = e.geometry.filter(Boolean).map(g => P(g!.lat, g!.lon));
      if (r.length < 2 || (cl.k === 'poly' && r.length < 3)) continue;
      rings = [r];
    } else if (e.type === 'relation' && e.members) {
      if (cl.k === 'line') continue;
      const outer = e.members.filter(m => m.type === 'way' && m.geometry && m.role !== 'inner');
      const inner = e.members.filter(m => m.type === 'way' && m.geometry && m.role === 'inner');
      const toR = (ms: typeof outer) => joinRings(ms.map(m => m.geometry!.filter(Boolean).map(g => P(g!.lat, g!.lon))));
      rings = toR(outer).concat(toR(inner));
    }
    if (!rings.length) continue;
    rings = rings.map(r => r.map(p => [r1(p[0]), r1(p[1])] as Pt));
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const r of rings) for (const p of r) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
    if (x1 < -20 || y1 < -20 || x0 > SIZE + 20 || y0 > SIZE + 20) continue;
    const f: Feature = Object.assign(cl, { rings, bb: [x0, y0, x1, y1] as [number, number, number, number], id: e.id });
    if (t.name && cl.c !== BLD && cl.c !== BARRIER) f.name = t.name;
    if (cl.c === ROAD) f.hw = t.highway;
    if (cl.c === BLD) { const kt: Record<string, string> = {}; for (const k in t) if (KEEP_TAGS.test(k)) kt[k] = t[k]; f.tags = kt; }
    F.push(f);
  }
  return { F, trees };
}

export function trace(c: CanvasRenderingContext2D, f: Feature, s: number, close: boolean) {
  c.beginPath();
  for (const r of f.rings) {
    for (let i = 0; i < r.length; i++) i ? c.lineTo(r[i][0] * s, r[i][1] * s) : c.moveTo(r[i][0] * s, r[i][1] * s);
    if (close) c.closePath();
  }
}
export function paint(c: CanvasRenderingContext2D, f: Feature, s: number, fill: string | CanvasPattern | null, stroke?: string | null, w?: number) {
  if (f.k === 'poly') { trace(c, f, s, true); if (fill) { c.fillStyle = fill; c.fill('evenodd'); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = w || 1; c.stroke(); } }
  else { trace(c, f, s, false); c.strokeStyle = fill as string; c.lineWidth = ((f.w || 2) + (w || 0)) * s; c.stroke(); }
}

export type AnyCanvas = HTMLCanvasElement | OffscreenCanvas;
/** A 2D canvas on the page or, inside the course-building worker, an OffscreenCanvas. */
export function mkCanvas(w: number, h: number): AnyCanvas {
  if (typeof document !== 'undefined') { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  return new OffscreenCanvas(w, h);
}
export const ctx2d = (c: AnyCanvas, opts?: CanvasRenderingContext2DSettings) => c.getContext('2d', opts) as unknown as CanvasRenderingContext2D;

/** 1 m surface class grid (same stages as v1). */
export function buildMask(F: Feature[]): Uint8Array {
  const cls = new Uint8Array(SIZE * SIZE);
  const c = ctx2d(mkCanvas(SIZE, SIZE), { willReadFrequently: true });
  c.lineCap = c.lineJoin = 'round';
  const stages: [number, (f: Feature) => boolean][] = [
    [FAIR, f => f.c === FAIR], [HEAVY, f => f.c === HEAVY], [ROAD, f => f.c === ROAD && !f.bridge],
    [WATER, f => f.c === WATER], [ROAD, f => f.c === ROAD && !!f.bridge], [BLD, f => f.c === BLD],
  ];
  for (const [v, pred] of stages) {
    const list = F.filter(pred); if (!list.length) continue;
    c.clearRect(0, 0, SIZE, SIZE);
    for (const f of list) paint(c, f, 1, '#fff');
    const d = c.getImageData(0, 0, SIZE, SIZE).data;
    for (let i = 0, j = 3; i < cls.length; i++, j += 4) if (d[j] >= 128) cls[i] = v;
  }
  return cls;
}

// ---------- buildings ----------
/**
 * Roof shapes. Every pitched roof is the lowest of a few planes over its box (a gable is two, a hip four, a mansard eight),
 * so one routine draws them all and the ball bounces off exactly what you see.
 */
export type RoofKind = 'gable' | 'hip' | 'flat' | 'pyramid' | 'skillion' | 'halfhip' | 'gambrel' | 'mansard';
/** One pitched block of a roof: an oriented box (centre, unit ridge axis, half length along it, half width across it). */
export interface RoofPart {
  cx: number; cy: number; ux: number; uy: number; hl: number; hw: number;
  eave: number; roofH: number; roof: RoofKind;
}
export interface Building extends RoofPart {
  id: number; rings: Pt[][]; area: number;
  /** extra pitched blocks of an L- or T-shaped house (a back outrigger, a side wing); the main roof is the building itself */
  wings: RoofPart[];
  /** a house or cottage (gets a garden), rather than a shop, block of flats or shed */
  house: boolean;
  wall: number; roofCol: number; chimneys: { x: number; y: number; h: number }[];
  /** terrain height at the centre (eave/roof heights sit on this) and the lowest ground under the walls */
  base: number; foot: number;
}

/** Planes [a, bu, bv] of a roof in its own frame: height = eave + roofH * min(a + bu*u + bv*v), capped at the ridge. */
export function roofPlanes(p: RoofPart): [number, number, number][] {
  const { hl, hw } = p, L: [number, number, number][] = [[1, 0, 0]];
  const sides = (k: number, s: number, off = 0) => { L.push([k * (1 + off), 0, -s / hw], [k * (1 + off), 0, s / hw]); };
  const ends = (a: number, s: number) => { L.push([a, -s / hw, 0], [a, s / hw, 0]); };
  switch (p.roof) {
    case 'gable': sides(1, 1); break;
    case 'hip': sides(1, 1); ends(hl / hw, 1); break;
    case 'pyramid': sides(1, 1); L.push([1, -1 / hl, 0], [1, 1 / hl, 0]); break;
    case 'skillion': L.push([0.5, 0, 0.5 / hw]); break;
    // gable whose ends are clipped by a short steep hip
    case 'halfhip': sides(1, 1); ends(0.55 + 1.6 * hl / hw, 1.6); break;
    // steep lower slopes, shallow upper ones
    case 'gambrel': sides(1.625, 1.625); sides(1, 0.583); break;
    case 'mansard': sides(1.625, 1.625); sides(1, 0.583); ends(1.625 * hl / hw, 1.625); ends(1 + 0.583 * (hl - hw) / hw, 0.583); break;
  }
  return L;
}
/** Height above the eave (0..roofH) of a roof part at a point, or -1 when the point is outside its box. */
export function partAt(p: RoofPart, planes: [number, number, number][], x: number, y: number) {
  const dx = x - p.cx, dy = y - p.cy, u = dx * p.ux + dy * p.uy, v = -dx * p.uy + dy * p.ux;
  if (Math.abs(u) > p.hl + 1e-3 || Math.abs(v) > p.hw + 1e-3) return -1;
  let k = 1; for (const [a, bu, bv] of planes) k = Math.min(k, a + bu * u + bv * v);
  return p.roofH * clamp(k, 0, 1);
}

function polyArea(r: Pt[]) { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return Math.abs(a / 2); }

function obb(r: Pt[]) {
  // try each edge direction, keep the smallest-area box
  let best = { a: 1e18, cx: 0, cy: 0, ux: 1, uy: 0, hl: 0, hw: 0 };
  for (let i = 0; i < r.length - 1; i++) {
    let ux = r[i + 1][0] - r[i][0], uy = r[i + 1][1] - r[i][1]; const L = Math.hypot(ux, uy); if (L < 0.5) continue;
    ux /= L; uy /= L;
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (const p of r) { const a = p[0] * ux + p[1] * uy, b = -p[0] * uy + p[1] * ux; if (a < a0) a0 = a; if (a > a1) a1 = a; if (b < b0) b0 = b; if (b > b1) b1 = b; }
    const area = (a1 - a0) * (b1 - b0);
    if (area < best.a) {
      const ca = (a0 + a1) / 2, cb = (b0 + b1) / 2;
      let hl = (a1 - a0) / 2, hw = (b1 - b0) / 2, vx = ux, vy = uy;
      if (hw > hl) { [hl, hw] = [hw, hl]; vx = -uy; vy = ux; }
      best = { a: area, cx: ca * ux - cb * uy, cy: ca * uy + cb * ux, ux: vx, uy: vy, hl, hw };
    }
  }
  return best;
}

type Box = { cx: number; cy: number; ux: number; uy: number; hl: number; hw: number };
/**
 * Splits a right-angled footprint (an L, T or U: a terrace with its back outrigger, a semi with a side wing)
 * into its biggest rectangle and up to two more. Returns null when the outline isn't made of right angles.
 */
function splitRects(r: Pt[], o: Box): Box[] | null {
  const U: Pt = [o.ux, o.uy], V: Pt = [-o.uy, o.ux];
  const loc = r.map(p => { const dx = p[0] - o.cx, dy = p[1] - o.cy; return [dx * U[0] + dy * U[1], dx * V[0] + dy * V[1]] as Pt; });
  for (let i = 1; i < loc.length; i++) {
    const du = Math.abs(loc[i][0] - loc[i - 1][0]), dv = Math.abs(loc[i][1] - loc[i - 1][1]);
    if (Math.hypot(du, dv) > 0.8 && Math.min(du, dv) > 0.18 * Math.max(du, dv)) return null;
  }
  const cuts = (vals: number[]) => {
    const s = vals.slice().sort((a, b) => a - b), out: number[] = [];
    for (const v of s) if (!out.length || v - out[out.length - 1] > 0.6) out.push(v); else out[out.length - 1] = (out[out.length - 1] + v) / 2;
    return out;
  };
  const us = cuts(loc.map(p => p[0])), vs = cuts(loc.map(p => p[1])), nu = us.length - 1, nv = vs.length - 1;
  if (nu < 1 || nv < 1 || nu > 10 || nv > 10) return null;
  const inside = new Uint8Array(nu * nv);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = (us[i] + us[i + 1]) / 2, b = (vs[j] + vs[j + 1]) / 2;
    inside[j * nu + i] = pip([r], o.cx + U[0] * a + V[0] * b, o.cy + U[1] * a + V[1] * b) ? 1 : 0;
  }
  const out: Box[] = [];
  for (let n = 0; n < 3; n++) {
    let best = { a: 0, i0: 0, i1: 0, j0: 0, j1: 0 };
    for (let i0 = 0; i0 < nu; i0++) for (let j0 = 0; j0 < nv; j0++) for (let i1 = i0; i1 < nu; i1++) for (let j1 = j0; j1 < nv; j1++) {
      let ok = true;
      for (let j = j0; j <= j1 && ok; j++) for (let i = i0; i <= i1; i++) if (inside[j * nu + i] !== 1) { ok = false; break; }
      if (!ok) break;
      const a = (us[i1 + 1] - us[i0]) * (vs[j1 + 1] - vs[j0]);
      if (a > best.a) best = { a, i0, i1, j0, j1 };
    }
    const du = us[best.i1 + 1] - us[best.i0], dv = vs[best.j1 + 1] - vs[best.j0];
    if (best.a < (n ? 7 : 12) || Math.min(du, dv) < 2.4) break;
    for (let j = best.j0; j <= best.j1; j++) for (let i = best.i0; i <= best.i1; i++) inside[j * nu + i] = 2;
    const a = (us[best.i0] + us[best.i1 + 1]) / 2, b = (vs[best.j0] + vs[best.j1 + 1]) / 2;
    const along = du >= dv;
    out.push({ cx: o.cx + U[0] * a + V[0] * b, cy: o.cy + U[1] * a + V[1] * b, ux: along ? U[0] : V[0], uy: along ? U[1] : V[1], hl: Math.max(du, dv) / 2, hw: Math.min(du, dv) / 2 });
  }
  return out.length ? out : null;
}

const TERRACOTTA = [0xc0643f, 0xb25737, 0xcc7650, 0xa9533a];
const SLATE = [0x59606b, 0x666d78, 0x4f5660];

// ---------- what the houses are built of, by region ----------
export type Region = 'london' | 'brick' | 'north' | 'cotswold' | 'pennine' | 'scotland' | 'wales' | 'southwest';
/** Rough building-material regions of Great Britain from a lat/lon (good enough to get the colour of a street right). */
export function regionAt(lat: number, lon: number): Region {
  if (lat > 55.1 || (lat > 54.95 && lon < -3.0)) return 'scotland';
  if (lon < -3.4 && lat < 51.3) return 'southwest';
  if (lon < -3.0 && lat > 51.35 && lat < 53.45) return 'wales';
  if (lat > 51.28 && lat < 51.7 && lon > -0.55 && lon < 0.3) return 'london';
  if (lat > 51.3 && lat < 52.15 && lon > -2.45 && lon < -1.6) return 'cotswold';
  if (lat > 53.55 && lat < 54.35 && lon > -2.4 && lon < -1.6) return 'pennine';
  return lat > 53.0 ? 'north' : 'brick';
}
const RENDER = [0xf1e7d4, 0xefe2c9, 0xf5efe2, 0xe9dbc2, 0xeee6da];
const RED_BRICK = [0xa9583f, 0xb0634a, 0x9a4e3a, 0xb86f52, 0xa35a44];
const DARK_BRICK = [0x9b4c38, 0x8d4433, 0xa4563f, 0x7e3f31, 0x93503c];
type Mix = [number[], number][];
/** walls: palettes with weights; slate: share of pitched roofs in slate rather than clay tiles */
const REGIONS: Record<Region, { walls: Mix; slate: number; tiles?: number[] }> = {
  london: { walls: [[[0xc8b48c, 0xbfa77d, 0xd1bf98, 0xb9a47e], 0.42], [RED_BRICK, 0.2], [[0xf1ece0, 0xe9e2d2, 0xf4f1ea], 0.3], [RENDER, 0.08]], slate: 0.6 },
  brick: { walls: [[RED_BRICK, 0.62], [RENDER, 0.25], [[0xcdb894, 0xd6c29c], 0.13]], slate: 0.35 },
  north: { walls: [[DARK_BRICK, 0.7], [RENDER, 0.18], [[0xb8a888, 0xa99a7c], 0.12]], slate: 0.85 },
  cotswold: { walls: [[[0xd8bd85, 0xceb075, 0xe0c895, 0xc9a96b], 0.72], [RED_BRICK, 0.16], [RENDER, 0.12]], slate: 0.8, tiles: [0x8f8670, 0x7f7765, 0x968c74] },
  pennine: { walls: [[[0x8c7f68, 0x7d715c, 0x968a72, 0x6f6654], 0.74], [DARK_BRICK, 0.16], [RENDER, 0.1]], slate: 0.95, tiles: [0x5a5650, 0x4f4b46, 0x625d55] },
  scotland: { walls: [[[0xb3a088, 0xa58e78, 0x9c7b6a, 0x9a5f4f], 0.45], [[0xe8e4dc, 0xd9d4ca, 0xcfcac0], 0.35], [[0x9a9a96, 0x8a8a86], 0.2]], slate: 0.95 },
  wales: { walls: [[[0xeee6d6, 0xe6dcc6, 0xd7e0d6, 0xeed9c4, 0xdde3ea], 0.5], [[0x8a857c, 0x9a948a, 0x7d786f], 0.35], [RED_BRICK, 0.15]], slate: 0.95 },
  southwest: { walls: [[[0xf4f0e8, 0xece6da, 0xefe3c8, 0xf2ece4], 0.6], [[0x9a948a, 0x8e8a80, 0xa39b8a], 0.3], [RED_BRICK, 0.1]], slate: 0.85 },
};
const MODERN = [0xd8d6d0, 0xbfc2c4, 0xe6e2da, 0xa9a49b];
function pickMix(mix: Mix, r: () => number) {
  let u = r();
  for (const [cols, w] of mix) { if (u < w) return cols[(r() * cols.length) | 0]; u -= w; }
  const last = mix[mix.length - 1][0]; return last[(r() * last.length) | 0];
}
const FLAT = [0x9c968c, 0x8d8a84, 0xa7a196];
/** Pushes a colour towards the bright toy-town look: more saturated (k) and a touch lighter, hue unchanged. */
export function vivid(hex: number, k = 1.35, lift = 1.04) {
  const r = (hex >> 16 & 255) / 255, g = (hex >> 8 & 255) / 255, b = (hex & 255) / 255, l = 0.299 * r + 0.587 * g + 0.114 * b;
  const f = (c: number) => Math.round(Math.min(1, Math.max(0, (l + (c - l) * k) * lift)) * 255);
  return f(r) << 16 | f(g) << 8 | f(b);
}
const parseCol = (s?: string): number | null => {
  if (!s) return null;
  const named: Record<string, number> = { red: 0xb5553c, brown: 0x8a5a3c, grey: 0x8a8e94, gray: 0x8a8e94, black: 0x4a4d52, white: 0xf3efe6, yellow: 0xead9a8, beige: 0xe8d8bc, orange: 0xd07a4a, green: 0x6d8a5a, blue: 0x5d6f8a };
  if (named[s.toLowerCase()] != null) return named[s.toLowerCase()];
  const m = /^#?([0-9a-f]{6})$/i.exec(s); return m ? parseInt(m[1], 16) : null;
};

const MATERIAL: Record<string, number[]> = {
  slate: SLATE, roof_tiles: TERRACOTTA, tile: TERRACOTTA, tiles: TERRACOTTA, clay: TERRACOTTA, metal: [0x7d8790, 0x6f7a84], concrete: [0x8e8a84, 0x9a958d],
  thatch: [0xb59a5f, 0xa88d55, 0xbfa36a], grass: [0x6d8f4a], glass: [0xa9c6d6], copper: [0x6f9e8c], stone: [0x8f8670, 0x7f7765],
};
const SHAPES: Record<string, RoofKind> = {
  gabled: 'gable', saltbox: 'gable', 'side_hipped': 'halfhip', 'half-hipped': 'halfhip', half_hipped: 'halfhip', gambrel: 'gambrel', mansard: 'mansard',
  hipped: 'hip', 'side_half-hipped': 'halfhip', pyramidal: 'pyramid', dome: 'pyramid', onion: 'pyramid', cone: 'pyramid', round: 'gable', skillion: 'skillion', lean_to: 'skillion',
};

export function buildBuildings(F: Feature[], region: Region = 'brick'): Building[] {
  const out: Building[] = [], R = REGIONS[region];
  let id = 1;
  for (const f of F) {
    if (f.c !== BLD) continue;
    const t = f.tags || {}, ring = f.rings[0]; if (!ring || ring.length < 4) continue;
    const area = polyArea(ring); if (area < 6) continue;
    const o = obb(ring); let rect = area / Math.max(1, 4 * o.hl * o.hw);
    const b = t.building || 'yes';
    const house = /^(house|detached|semidetached_house|semi|terrace|bungalow|residential|cottage|farm|yes|hut)$/.test(b);
    const small = /^(garage|garages|shed|carport|roof|kiosk|hut|service)$/.test(b) || area < 22;
    const big = /^(apartments|flats|commercial|retail|industrial|warehouse|office|school|university|college|hospital|supermarket|hotel|public|civic|church|cathedral|train_station)$/.test(b);
    const h = mulberry((f.id || id) ^ 0x51ed);
    let levels = +t['building:levels'];
    if (!(levels > 0)) levels = small ? 1 : b === 'bungalow' ? 1 : /^(apartments|flats|hotel|office)$/.test(b) ? 4 : /^(industrial|warehouse|supermarket|retail)$/.test(b) ? 1.6 : /^(church|cathedral)$/.test(b) ? 3.2 : 2;
    const shape = t['roof:shape'], tagged = shape ? (SHAPES[shape] || (shape === 'flat' ? 'flat' : null)) : null;
    // L- and T-shaped houses (most real terraces, with their back outriggers) get a pitched roof on each block
    let parts: Box[] | null = null;
    if (!small && (house || (tagged && tagged !== 'flat')) && area < 420 && rect < 0.86 && rect > 0.4) {
      parts = splitRects(ring, o);
      if (parts && parts[0].hl * parts[0].hw * 4 < area * 0.5) parts = null;
    }
    const m = parts ? parts[0] : o;
    if (parts) rect = 1;
    let roof: RoofKind;
    if (tagged) roof = tagged;
    else if (small && b !== 'hut') roof = 'flat';
    else if (house && !big && area < 340 && rect > 0.72) { const r = h(); roof = r < 0.62 ? 'gable' : r < 0.94 ? 'hip' : 'halfhip'; }
    else if (b === 'church' && rect > 0.6) roof = 'gable';
    else roof = 'flat';
    if (roof !== 'flat' && (rect < 0.6 || m.hw < 1.6)) roof = 'flat';
    if (roof === 'flat') parts = null;
    const main: Box = parts ? { ...parts[0] } : { cx: o.cx, cy: o.cy, ux: o.ux, uy: o.uy, hl: o.hl, hw: o.hw };
    // narrow, deep houses are terraced: the ridge runs along the street (across the plot), so rows read as one roof
    const terraced = roof !== 'flat' && !shape && (b === 'terrace' || (house && main.hw * 2 < 6.6 && main.hl > main.hw * 1.3 && area < (parts ? 150 : 110)));
    if (terraced) { roof = 'gable'; [main.hl, main.hw] = [main.hw, main.hl]; [main.ux, main.uy] = [-main.uy, main.ux]; }
    const mat = t['roof:material'], thatch = mat === 'thatch';
    const roofH = roof === 'flat' ? 0 : roof === 'skillion' ? Math.min(main.hw * 0.5, 2.2) : Math.min(main.hw * (thatch ? 1.15 : 0.85), thatch ? 5 : 4.2);
    let eave = levels * 2.9 + (small ? -0.3 : 0.3);
    const ht = parseFloat(t.height);
    if (ht > 2) eave = Math.max(2.2, ht - roofH);
    eave = clamp(eave, 2.2, 60);
    // terraces in the same row share their brick and roof colour
    const rh = terraced ? mulberry(Math.round(main.cx / 45) * 9173 + Math.round(main.cy / 12) * 131 + 7) : h;
    const wh = terraced ? mulberry(Math.round(main.cx / 45) * 7919 + Math.round(main.cy / 12) * 257 + 3) : h;
    const modern = big && !/^(church|cathedral)$/.test(b) && h() < 0.5;
    const church = /^(church|cathedral|chapel)$/.test(b);
    const wall = parseCol(t['building:colour']) ?? (modern ? MODERN[(h() * MODERN.length) | 0] : church ? [0xb5ab98, 0xa59c8a, 0xc2b597][(h() * 3) | 0] : pickMix(R.walls, wh));
    const tiles = R.tiles || TERRACOTTA, byMat = mat ? MATERIAL[mat] : undefined;
    const roofCol = parseCol(t['roof:colour']) ?? (byMat ? byMat[(rh() * byMat.length) | 0] : roof === 'flat' ? FLAT[(h() * FLAT.length) | 0] : church || rh() < R.slate ? SLATE[(rh() * SLATE.length) | 0] : tiles[(rh() * tiles.length) | 0]);
    // brighter than life, to suit the game's look (real tagged colours too, so a street stays consistent)
    const B: Building = { id: id++, rings: f.rings, area, eave, roofH, roof, ...main, wings: [], house: house && !big && !small && area < 300, wall: vivid(wall), roofCol: vivid(roofCol, 1.3, 1.02), chimneys: [], base: 0, foot: 0 };
    // the other blocks: gabled (hipped if the house is), a little lower than the main ridge
    if (parts) for (const w of parts.slice(1)) {
      const wing: RoofPart = { ...w, eave, roof: roof === 'hip' || roof === 'mansard' ? 'hip' : 'gable', roofH: Math.min(w.hw * 0.85, roofH * 0.9, 4.2) };
      // where the wing's ridge runs into the main roof, carry it on until it meets the main slope (a valley, not a gap)
      const mp = roofPlanes(B), wx = wing.cx - main.cx, wy = wing.cy - main.cy, end = wx * wing.ux + wy * wing.uy < 0 ? 1 : -1;
      const ex = wing.cx + wing.ux * end * wing.hl, ey = wing.cy + wing.uy * end * wing.hl;
      if (partAt(B, mp, ex + wing.ux * end * 0.3, ey + wing.uy * end * 0.3) >= 0) {
        let d = 0, met = false;
        while (d < 8) { d += 0.25; const hm = partAt(B, mp, ex + wing.ux * end * d, ey + wing.uy * end * d); if (hm < 0) break; if (hm >= wing.roofH) { met = true; break; } }
        if (!met) d = 0;
        wing.hl += d / 2; wing.cx += wing.ux * end * d / 2; wing.cy += wing.uy * end * d / 2;
      }
      B.wings.push(wing);
    }
    if (roof !== 'flat' && roof !== 'skillion' && house && area < 400) {
      if (terraced) {
        // terraces: one stack on the party wall, on the same side all along the row
        const s = main.ux + main.uy * 0.01 > 0 ? 1 : -1, a = s * (main.hl - 0.4);
        B.chimneys.push({ x: main.cx + main.ux * a, y: main.cy + main.uy * a, h: eave + roofH + 1.1 });
      } else {
        // one chimney per ~6 m of ridge, sitting on the ridge
        const n = Math.max(1, Math.round(main.hl * 2 / 7));
        for (let k = 0; k < n; k++) {
          if (n === 1 && h() < 0.25) break;
          const a = n === 1 ? (h() < .5 ? -1 : 1) * main.hl * 0.55 : -main.hl + (k + 0.5) * (2 * main.hl / n);
          const along = roof === 'gable' || roof === 'gambrel' ? a : a * 0.5;
          B.chimneys.push({ x: main.cx + main.ux * along, y: main.cy + main.uy * along, h: eave + roofH + 1.1 });
        }
      }
    }
    out.push(B);
  }
  return out;
}

/** Roof height of a building at a map point (ignores chimneys). */
export function roofAt(b: Building, x: number, y: number) {
  if (b.roof === 'flat') return b.eave;
  let best = -1;
  for (const p of [b as RoofPart, ...b.wings]) { const k = partAt(p, roofPlanes(p), x, y); if (k >= 0) best = Math.max(best, p.eave + k); }
  return best >= 0 ? best : b.eave;
}
export function pip(rings: Pt[][], x: number, y: number) {
  let inside = false;
  for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const xi = r[i][0], yi = r[i][1], xj = r[j][0], yj = r[j][1];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export interface Heights { hb: Float32Array; bid: Int32Array }
/** 1 m grids: top height of buildings (0 = none) and which building owns each cell. */
export function buildHeights(blds: Building[]): Heights {
  const hb = new Float32Array(SIZE * SIZE), bid = new Int32Array(SIZE * SIZE);
  for (const b of blds) {
    const parts: RoofPart[] = [b, ...b.wings], planes = parts.map(roofPlanes);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const p of b.rings[0]) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    const gx0 = Math.max(0, Math.floor(x0)), gx1 = Math.min(SIZE - 1, Math.ceil(x1)), gy0 = Math.max(0, Math.floor(y0)), gy1 = Math.min(SIZE - 1, Math.ceil(y1));
    for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
      const x = gx + .5, y = gy + .5; if (!pip(b.rings, x, y)) continue;
      let top = b.eave;
      if (b.roof !== 'flat') { let best = -1; for (let k = 0; k < parts.length; k++) { const r = partAt(parts[k], planes[k], x, y); if (r >= 0) best = Math.max(best, parts[k].eave + r); } if (best >= 0) top = best; }
      const h = b.base + top, i = gy * SIZE + gx;
      if (h > hb[i]) { hb[i] = h; bid[i] = b.id; }
    }
    for (const c of b.chimneys) {
      const gx = Math.floor(c.x), gy = Math.floor(c.y);
      if (gx >= 0 && gy >= 0 && gx < SIZE && gy < SIZE) { const i = gy * SIZE + gx; if (bid[i] === b.id) hb[i] = b.base + c.h; }
    }
  }
  return { hb, bid };
}

// ---------- trees ----------
export interface Tree { x: number; y: number; trunk: number; r: number; cy: number; kind: number; gz?: number }
export function buildTrees(F: Feature[], nodes: TreePt[], cls: Uint8Array, seed: number, cap: number): Tree[] {
  const rnd = mulberry(seed ^ 0x7ee5);
  const T: Tree[] = [];
  const mk = (x: number, y: number, big = 1) => {
    const r = (2.1 + rnd() * 1.4) * big, trunk = 1.4 + rnd() * 1.4;
    T.push({ x, y, r, trunk, cy: trunk + r * 0.85, kind: rnd() < 0.3 ? 1 : 0 });
  };
  for (const n of nodes) { const c = cls[(n.y | 0) * SIZE + (n.x | 0)]; if (c !== BLD && c !== WATER) mk(n.x, n.y, 1.1); }
  for (const f of F) {
    if (!f.wood || f.k !== 'poly') continue;
    const [x0, y0, x1, y1] = f.bb, n = Math.min(1500, (x1 - x0) * (y1 - y0) / 55);
    for (let i = 0; i < n; i++) {
      const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0);
      if (x < 2 || y < 2 || x > SIZE - 2 || y > SIZE - 2) continue;
      if (cls[(y | 0) * SIZE + (x | 0)] !== HEAVY) continue;
      if (!pip(f.rings, x, y)) continue;
      mk(x, y);
    }
  }
  // a few scattered trees in parks for character
  for (const f of F) {
    if (f.c !== FAIR || f.k !== 'poly') continue;
    const [x0, y0, x1, y1] = f.bb, n = Math.min(60, (x1 - x0) * (y1 - y0) / 1800);
    for (let i = 0; i < n; i++) {
      const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0);
      if (x < 2 || y < 2 || x > SIZE - 2 || y > SIZE - 2 || cls[(y | 0) * SIZE + (x | 0)] !== FAIR || !pip(f.rings, x, y)) continue;
      mk(x, y, 1.15);
    }
  }
  if (T.length > cap) { for (let i = T.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [T[i], T[j]] = [T[j], T[i]]; } T.length = cap; }
  return T;
}

export class TreeGrid {
  cell = 10; n = Math.ceil(SIZE / 10); buckets: number[][];
  constructor(public trees: Tree[]) {
    this.buckets = Array.from({ length: this.n * this.n }, () => []);
    trees.forEach((t, i) => {
      const r = t.r + 1;
      for (let gy = Math.floor((t.y - r) / 10); gy <= Math.floor((t.y + r) / 10); gy++)
        for (let gx = Math.floor((t.x - r) / 10); gx <= Math.floor((t.x + r) / 10); gx++)
          if (gx >= 0 && gy >= 0 && gx < this.n && gy < this.n) this.buckets[gy * this.n + gx].push(i);
    });
  }
  near(x: number, y: number): number[] {
    const gx = Math.floor(x / 10), gy = Math.floor(y / 10);
    if (gx < 0 || gy < 0 || gx >= this.n || gy >= this.n) return [];
    return this.buckets[gy * this.n + gx];
  }
}

// ---------- ground height ----------
/**
 * Ground height on a coarse grid: the terrain (hills, from real elevation) plus roads sunk a little and water beds deeper,
 * smoothed so kerbs and banks slope. `t` is the smooth terrain alone (water surfaces and slopes use it).
 */
export function buildGround(cls: Uint8Array, step: number, terrain: (x: number, y: number) => number = () => 0) {
  const n = Math.round(SIZE / step) + 1;
  const g = new Float32Array(n * n), t = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let road = 0, water = 0, cnt = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = clamp(Math.round(i * step + dx * step * 0.4), 0, SIZE - 1), y = clamp(Math.round(j * step + dy * step * 0.4), 0, SIZE - 1);
      const c = cls[y * SIZE + x]; cnt++;
      if (c === ROAD) road++; else if (c === WATER) water++;
    }
    const tt = terrain(Math.min(SIZE, i * step), Math.min(SIZE, j * step));
    t[j * n + i] = tt;
    g[j * n + i] = tt - (road / cnt) * ROAD_DROP - (water / cnt) * WATER_BED;
  }
  return { n, step, g, t };
}
export type Ground = ReturnType<typeof buildGround>;
export function groundAt(G: Ground, x: number, y: number) { return bilin(G, G.g, x, y); }
/** Smooth terrain height (no kerbs or river beds). */
export function terrainAt(G: Ground, x: number, y: number) { return bilin(G, G.t, x, y); }
/** Terrain slope (dh/dx, dh/dy) in metres per metre. */
export function slopeAt(G: Ground, x: number, y: number): [number, number] {
  return [(bilin(G, G.t, x + 1.5, y) - bilin(G, G.t, x - 1.5, y)) / 3, (bilin(G, G.t, x, y + 1.5) - bilin(G, G.t, x, y - 1.5)) / 3];
}
function bilin(G: Ground, g: Float32Array, x: number, y: number) {
  const fx = clamp(x / G.step, 0, G.n - 1.001), fy = clamp(y / G.step, 0, G.n - 1.001);
  const i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, n = G.n;
  return (g[j * n + i] * (1 - u) + g[j * n + i + 1] * u) * (1 - v) + (g[(j + 1) * n + i] * (1 - u) + g[(j + 1) * n + i + 1] * u) * v;
}

// ---------- terrain from real elevation ----------
export const ELEV_N = 10;   // 10 x 10 samples over the board (~100 m apart, about the DEM's resolution)
export const TERRAIN_EXAG = 1.6, TERRAIN_MAX = 32;
/**
 * Smooth relief from a 10x10 elevation grid (row-major, north row first): lowest point = 0,
 * slightly exaggerated like a model, capped so very hilly towns stay playable.
 */
export function makeTerrain(elev: number[] | null): (x: number, y: number) => number {
  if (!elev || elev.length !== ELEV_N * ELEV_N || elev.some(v => !isFinite(v))) return () => 0;
  const lo = Math.min(...elev), hi = Math.max(...elev);
  let k = TERRAIN_EXAG; if ((hi - lo) * k > TERRAIN_MAX) k = TERRAIN_MAX / Math.max(1e-6, hi - lo);
  const E = elev.map(v => (v - lo) * k), N = ELEV_N, cell = SIZE / (N - 1);
  const at = (i: number, j: number) => E[clamp(j, 0, N - 1) * N + clamp(i, 0, N - 1)];
  const cr = (p0: number, p1: number, p2: number, p3: number, t: number) => p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
  return (x, y) => {
    const fx = clamp(x / cell, 0, N - 1.0001), fy = clamp(y / cell, 0, N - 1.0001), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j;
    const row = (jj: number) => cr(at(i - 1, jj), at(i, jj), at(i + 1, jj), at(i + 2, jj), u);
    return Math.max(0, cr(row(j - 1), row(j), row(j + 1), row(j + 2), v));
  };
}

/**
 * Levels the ground under greens (gentle slopes stay so putts break; steeper ones are eased to 2.5 %)
 * and under tees (flat), blending back to the real hill a few metres out.
 */
export function levelTerrain(terrain: (x: number, y: number) => number, holes: { tee: { x: number; y: number }; cup: { x: number; y: number } }[], greenR: number) {
  const pads = [
    // greens keep gentle slopes as they are (so putts break) but steeper ground is eased down to 2.5 %
    ...holes.map(h => {
      const c = h.cup, sl = Math.hypot(terrain(c.x + 4, c.y) - terrain(c.x - 4, c.y), terrain(c.x, c.y + 4) - terrain(c.x, c.y - 4)) / 8;
      return { x: c.x, y: c.y, h: terrain(c.x, c.y), r: greenR + 3, fade: 12, keep: sl > 0.025 ? 0.025 / sl : 1 };
    }),
    ...holes.map(h => ({ x: h.tee.x, y: h.tee.y, h: terrain(h.tee.x, h.tee.y), r: 5, fade: 8, keep: 0 })),
  ];
  return (x: number, y: number) => {
    let t = terrain(x, y);
    for (const p of pads) {
      const d = Math.hypot(x - p.x, y - p.y); if (d > p.r + p.fade) continue;
      const w = d <= p.r ? 1 : 1 - (d - p.r) / p.fade, s = w * w * (3 - 2 * w);
      t = t + (p.h + (t - p.h) * p.keep - t) * s;
    }
    return t;
  };
}

// ---------- hedges, walls, fences (and the fences along railway lines) ----------
export const BARRIER_H: Record<number, number> = { [HEDGE]: 1.7, [WALL]: 1.3, [FENCE]: 1.4 };
export interface BarrierSeg { a: Pt; b: Pt; k: number }
/** 1 m grids of barrier tops (absolute height) and kinds, plus the segments to draw. */
export function buildBarriers(F: Feature[], terrain: (x: number, y: number) => number, clear: { x: number; y: number; r: number }[] = []) {
  const bh = new Float32Array(SIZE * SIZE), bk = new Uint8Array(SIZE * SIZE), segs: BarrierSeg[] = [];
  // greens and tees are kept clear (the greenkeeper took the fence down)
  const blocked = (x: number, y: number) => clear.some(c => (x - c.x) ** 2 + (y - c.y) ** 2 < c.r * c.r);
  const addSeg = (a: Pt, b: Pt, k: number) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 2));
    let start: Pt | null = null;
    for (let i = 0; i <= n; i++) {
      const p: Pt = [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n], ok = !blocked(p[0], p[1]);
      if (ok && !start) start = p;
      if ((!ok || i === n) && start) { const end = ok ? p : [a[0] + (b[0] - a[0]) * (i - 1) / n, a[1] + (b[1] - a[1]) * (i - 1) / n] as Pt; if (end !== start) segs.push({ a: start, b: end, k }); start = null; }
    }
  };
  const c = ctx2d(mkCanvas(SIZE, SIZE), { willReadFrequently: true });
  c.lineCap = c.lineJoin = 'round';
  const stamp = (k: number, draw: () => void) => {
    c.clearRect(0, 0, SIZE, SIZE); draw();
    const d = c.getImageData(0, 0, SIZE, SIZE).data;
    for (let i = 0, j = 3; i < bk.length; i++, j += 4) if (d[j] >= 110 && !bk[i] && !blocked((i % SIZE) + .5, ((i / SIZE) | 0) + .5)) { bk[i] = k; bh[i] = terrain((i % SIZE) + .5, ((i / SIZE) | 0) + .5) + BARRIER_H[k]; }
  };
  const lines = (pred: (f: Feature) => boolean, width: number) => {
    for (const f of F) if (pred(f)) { trace(c, f, 1, false); c.strokeStyle = '#fff'; c.lineWidth = width; c.stroke(); }
  };
  for (const [k, w] of [[WALL, 1.2], [FENCE, 1.2], [HEDGE, 1.6]] as [number, number][]) {
    const list = F.filter(f => f.c === BARRIER && f.bk === k);
    if (!list.length) continue;
    stamp(k, () => lines(f => f.c === BARRIER && f.bk === k, w));
    for (const f of list) for (const r of f.rings) for (let i = 1; i < r.length; i++) addSeg(r[i - 1], r[i], k);
  }
  // railways are fenced off: a fence a few metres either side of the track
  const rails = F.filter(f => f.c === RAIL && !f.foot);
  if (rails.length) {
    c.clearRect(0, 0, SIZE, SIZE);
    lines(f => f.c === RAIL && !f.foot, 10.5);
    c.globalCompositeOperation = 'destination-out'; lines(f => f.c === RAIL && !f.foot, 8.2); c.globalCompositeOperation = 'source-over';
    const d = c.getImageData(0, 0, SIZE, SIZE).data;
    for (let i = 0, j = 3; i < bk.length; i++, j += 4) if (d[j] >= 110 && !bk[i] && !blocked((i % SIZE) + .5, ((i / SIZE) | 0) + .5)) { bk[i] = FENCE; bh[i] = terrain((i % SIZE) + .5, ((i / SIZE) | 0) + .5) + BARRIER_H[FENCE]; }
    for (const f of rails) for (const r of f.rings) for (let i = 1; i < r.length; i++) {
      const a = r[i - 1], b = r[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.1) continue;
      const nx = -(b[1] - a[1]) / L * 4.7, ny = (b[0] - a[0]) / L * 4.7;
      for (const sgn of [1, -1]) addSeg([a[0] + nx * sgn, a[1] + ny * sgn], [b[0] + nx * sgn, b[1] + ny * sgn], FENCE);
    }
  }
  return { bh, bk, segs };
}
