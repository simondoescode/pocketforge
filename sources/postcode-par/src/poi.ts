// Landmarks and street furniture from OpenStreetMap points: pubs, churches, schools, stations and shops,
// post boxes, bus stops, street lamps and zebra crossings. None of this changes how a course is laid out.
import type { OsmEl } from './geo';
import { Pt, SIZE, ROAD, BLD, Feature, Building, GREEN_R, hashStr, mulberry, pip } from './map';
import type { Hole } from './course';

export type PoiKind = 'pub' | 'church' | 'school' | 'station' | 'super' | 'shop' | 'food' | 'civic' | 'memorial' | 'postbox' | 'busstop' | 'lamp' | 'zebra';
export interface Poi { x: number; y: number; k: PoiKind; name?: string; shelter?: boolean }

/** Kinds worth naming a hole after or labelling in the fly-over, most notable first. */
export const NOTABLE: PoiKind[] = ['church', 'pub', 'station', 'school', 'super', 'civic', 'memorial'];

export function poiKind(t: Record<string, string>): PoiKind | null {
  const a = t.amenity || '';
  if (a === 'pub' || a === 'bar') return 'pub';
  if (a === 'place_of_worship') return 'church';
  if (a === 'school' || a === 'college') return 'school';
  if (t.railway === 'station' || t.railway === 'halt' || (t.public_transport === 'station' && t.railway !== 'tram_stop')) return 'station';
  if (t.shop === 'supermarket') return 'super';
  if (/^(cafe|restaurant|fast_food)$/.test(a)) return 'food';
  if (/^(library|post_office|townhall|police|fire_station|community_centre|hospital|cinema|theatre|bank|pharmacy|fuel)$/.test(a) || /^(museum|hotel)$/.test(t.tourism || '')) return 'civic';
  if (t.historic === 'memorial' || t.historic === 'monument') return 'memorial';
  if (t.shop) return 'shop';
  if (a === 'post_box') return 'postbox';
  if (t.highway === 'bus_stop') return 'busstop';
  if (t.highway === 'street_lamp') return 'lamp';
  if (t.highway === 'crossing' && (t.crossing_ref === 'zebra' || t.crossing === 'zebra')) return 'zebra';
  return null;
}

/** Overpass elements (nodes, or ways/relations with a centre or a geometry) -> points on the board. */
export function buildPois(els: OsmEl[], P: (lat: number, lon: number) => Pt): Poi[] {
  const out: Poi[] = [];
  for (const e of els) {
    const t = e.tags; if (!t) continue;
    const k = poiKind(t); if (!k) continue;
    let lat = e.lat, lon = e.lon;
    const c = (e as OsmEl & { center?: { lat: number; lon: number } }).center;
    if (lat == null && c) { lat = c.lat; lon = c.lon; }
    if (lat == null && e.geometry) {
      const g = e.geometry.filter(Boolean) as { lat: number; lon: number }[];
      if (g.length) { lat = g.reduce((s, p) => s + p.lat, 0) / g.length; lon = g.reduce((s, p) => s + p.lon, 0) / g.length; }
    }
    if (lat == null || lon == null) continue;
    const [x, y] = P(lat, lon);
    if (x < 1 || y < 1 || x > SIZE - 1 || y > SIZE - 1) continue;
    const p: Poi = { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, k };
    const name = t.name || t.brand;
    if (name && !/^(postbox|busstop|lamp|zebra)$/.test(k)) p.name = name;
    if (k === 'busstop' && t.shelter === 'yes') p.shelter = true;
    out.push(p);
  }
  return out;
}

/**
 * Hides one unmarked cup per course beside a notable landmark (church, pub, station...): on clear open ground
 * 6-16 m outside the building, away from every green and tee, and within 70 m of a hole's route so a ball from
 * that hole can get there. Seeded, so a postcode always hides it in the same place. Null when nothing qualifies.
 */
export function pickSecret(lms: Landmark[], blds: Building[], cls: Uint8Array, hb: Float32Array, bk: Uint8Array, holes: Hole[], seed: number): Secret | null {
  const open = (x: number, y: number) => {
    for (const [dx, dy] of [[0, 0], [2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5], [1.8, 1.8], [-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8]]) {
      const gx = Math.floor(x + dx), gy = Math.floor(y + dy);
      if (gx < 30 || gy < 30 || gx >= SIZE - 30 || gy >= SIZE - 30) return false;
      const i = gy * SIZE + gx, c = cls[i];
      if (c > ROAD || hb[i] > 0 || bk[i]) return false;   // only grass or road: no buildings, water, walls or hedges
    }
    return true;
  };
  const rank = (k: PoiKind) => { const i = NOTABLE.indexOf(k); return i < 0 ? 99 : i; };
  let best: (Secret & { score: number }) | null = null;
  for (const lm of lms) {
    if (rank(lm.k) > 6) continue;
    const b = blds[lm.bi], rnd = mulberry(hashStr(lm.name) ^ seed ^ 0x5ec7e7);
    const r0 = Math.max(b.hl, b.hw);
    for (let n = 0; n < 48; n++) {
      const a = rnd() * Math.PI * 2, r = r0 + 6 + rnd() * 10, x = b.cx + Math.cos(a) * r, y = b.cy + Math.sin(a) * r;
      if (!open(x, y)) continue;
      if (holes.some(h => Math.hypot(h.cup.x - x, h.cup.y - y) < GREEN_R + 15 || Math.hypot(h.tee.x - x, h.tee.y - y) < 20)) continue;
      // the hole whose route passes closest
      let hole = -1, dmin = 70;
      holes.forEach((h, i) => { for (const p of h.path) { const d = Math.hypot(p[0] - x, p[1] - y); if (d < dmin) { dmin = d; hole = i; } } });
      if (hole < 0) continue;
      const score = rank(lm.k) * 20 + dmin + rnd() * 10;
      if (!best || score < best.score) best = { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, name: lm.name, k: lm.k, hole, score };
    }
  }
  if (!best) return null;
  const { score: _s, ...s } = best; void _s;
  return s;
}

// ---------- after the course is laid out ----------
/** A building that is a landmark: its name, kind, and the wall that faces the street (for the shopfront and sign). */
export interface Landmark {
  k: PoiKind; name: string; bi: number;
  /** street-facing wall: from a to b (outward normal nx,ny), or null if no road is near */
  face: { a: Pt; b: Pt; nx: number; ny: number } | null;
  /** church tower: centre, half size, height; spire on top or not */
  tower?: { x: number; y: number; hs: number; h: number; spire: boolean };
  col: number;
}
/** A standalone landmark with no building (a memorial, a station without a mapped building): a name post. */
export interface Totem { x: number; y: number; k: PoiKind; name: string; ang: number }
export interface Furn { x: number; y: number; k: 'postbox' | 'busstop' | 'lamp' | 'belisha' | 'shelter'; ang: number }
export interface Zebra { x: number; y: number; ang: number; w: number }
/** The course's hidden cup: open ground just outside a landmark, near enough to a hole to be reached from it. */
export interface Secret { x: number; y: number; name: string; k: PoiKind; hole: number }
export interface Extras { lms: Landmark[]; totems: Totem[]; furn: Furn[]; zebras: Zebra[]; labels: { x: number; y: number; name: string; k: PoiKind }[]; secret?: Secret | null }

const FASCIA: Partial<Record<PoiKind, number[]>> = {
  pub: [0x1f3d2b, 0x4a1c22, 0x1d2a44, 0x2b2b2b],
  food: [0x8a3324, 0x2c5f5d, 0x3b3b3b, 0x6b4a2e, 0xc9a227],
  shop: [0x1d4e89, 0x7a1f2b, 0x2e6b3a, 0x333333, 0xd2672b, 0x5b3a78, 0x0e7c86],
  super: [0x0b5ea8, 0x00803c, 0xd71920, 0xf28c00],
  civic: [0x22314f, 0x8b1b1b, 0x31523b],
  school: [0x1f3a68, 0x2f5f3a],
  station: [0x2b2f36],
  church: [0x3a3a3a],
};

/** Nearest road centreline to a point within r metres: point on it, direction, half width. */
function nearestRoad(F: Feature[], x: number, y: number, r: number) {
  let best: { d: number; px: number; py: number; ux: number; uy: number; hw: number } | null = null;
  for (const f of F) {
    if (f.c !== ROAD || f.k !== 'line' || f.foot) continue;
    if (x < f.bb[0] - r || x > f.bb[2] + r || y < f.bb[1] - r || y > f.bb[3] + r) continue;
    for (const ring of f.rings) for (let i = 1; i < ring.length; i++) {
      const [ax, ay] = ring[i - 1], [bx, by] = ring[i], dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy; if (L2 < 0.01) continue;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L2)), px = ax + dx * t, py = ay + dy * t, d = Math.hypot(x - px, y - py);
      if (d < r && (!best || d < best.d)) { const L = Math.sqrt(L2); best = { d, px, py, ux: dx / L, uy: dy / L, hw: (f.w || 6) / 2 }; }
    }
  }
  return best;
}

/** The wall of a footprint that looks straight out onto a road (nearest by a ray along its outward normal), at least 3 m long. */
function streetFace(b: Building, cls: Uint8Array) {
  const ring = b.rings[0];
  let best: Landmark['face'] = null, bd = 1e9;
  for (let i = 1; i < ring.length; i++) {
    const a = ring[i - 1], c = ring[i], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 3) continue;
    const mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2;
    // outward normal: the side that's outside the footprint
    let nx = (c[1] - a[1]) / L, ny = -(c[0] - a[0]) / L;
    if (pip(b.rings, mx + nx * 0.2, my + ny * 0.2)) { nx = -nx; ny = -ny; }
    // walk out from the wall until a road (or another building, which hides it)
    for (let d = 0.6; d < 25; d += 0.5) {
      const gx = Math.floor(mx + nx * d), gy = Math.floor(my + ny * d);
      if (gx < 0 || gy < 0 || gx >= SIZE || gy >= SIZE) break;
      const k = cls[gy * SIZE + gx];
      if (k === BLD && d > 1.5) break;
      if (k === ROAD) { const sc = d - Math.min(L, 12) * 0.1; if (sc < bd) { bd = sc; best = { a, b: c, nx, ny }; } break; }
    }
  }
  return best;
}

/**
 * Ties points of interest to the buildings they're in, renames holes after landmarks next to the green,
 * and places street furniture (mapped lamps, or lamps every ~32 m along streets where none are mapped).
 */
export function placeExtras(pois: Poi[], F: Feature[], blds: Building[], bid: Int32Array, hb: Float32Array, cls: Uint8Array, holes: Hole[], seed: number): Extras {
  const byId = new Map<number, number>(); blds.forEach((b, i) => byId.set(b.id, i));
  const lms: Landmark[] = [], totems: Totem[] = [], furn: Furn[] = [], zebras: Zebra[] = [];
  const used = new Set<number>();
  const near = (x: number, y: number, r: number) => holes.some(h => Math.hypot(h.cup.x - x, h.cup.y - y) < GREEN_R + r || Math.hypot(h.tee.x - x, h.tee.y - y) < 5 + r);
  const cell = (x: number, y: number) => { const gx = Math.floor(x), gy = Math.floor(y); return gx >= 0 && gy >= 0 && gx < SIZE && gy < SIZE ? gy * SIZE + gx : -1; };
  // landmarks: most notable first, so a church beats the café inside it
  const order = (k: PoiKind) => { const i = NOTABLE.indexOf(k); return i < 0 ? (k === 'shop' || k === 'food' ? 10 : 20) : i; };
  const named = pois.filter(p => p.name && order(p.k) < 20).sort((a, b) => order(a.k) - order(b.k));
  // churches mapped only as a building (no amenity point) still get a tower
  for (const f of F) if (f.tags && /^(church|cathedral|chapel)$/.test(f.tags.building || '') && f.tags.name) {
    const r = f.rings[0], cx = r.reduce((s, p) => s + p[0], 0) / r.length, cy = r.reduce((s, p) => s + p[1], 0) / r.length;
    if (!named.some(p => p.k === 'church' && Math.hypot(p.x - cx, p.y - cy) < 30)) named.unshift({ x: cx, y: cy, k: 'church', name: f.tags.name });
  }
  for (const p of named) {
    // the building it's in, or the nearest within 6 m
    let id = 0; const i0 = cell(p.x, p.y);
    if (i0 >= 0) id = bid[i0];
    for (let r = 1; !id && r <= 6; r++) for (let a = 0; a < 8 && !id; a++) { const k = cell(p.x + Math.cos(a * Math.PI / 4) * r, p.y + Math.sin(a * Math.PI / 4) * r); if (k >= 0) id = bid[k]; }
    const bi = id ? byId.get(id) : undefined;
    if (bi == null) {
      if (p.k !== 'shop' && p.k !== 'food' && !near(p.x, p.y, 4)) { const rd = nearestRoad(F, p.x, p.y, 20); totems.push({ x: p.x, y: p.y, k: p.k, name: p.name!, ang: rd ? Math.atan2(rd.uy, rd.ux) : 0 }); }
      continue;
    }
    if (used.has(bi)) continue;
    used.add(bi);
    const b = blds[bi], r = mulberry(hashStr(p.name!) ^ seed);
    const cols = FASCIA[p.k] || FASCIA.shop!;
    const lm: Landmark = { k: p.k, name: p.name!, bi, face: p.k === 'church' ? null : streetFace(b, cls), col: cols[(r() * cols.length) | 0] };
    if (p.k === 'church' && b.hl > 6) {
      // tower at the west end (or whichever end is further from the road), up to 6 m square
      const hs = Math.min(3, b.hw * 0.9), end = b.ux * -1 + b.uy * 0 > 0 ? 1 : -1;
      const tx = b.cx + b.ux * end * (b.hl - hs), ty = b.cy + b.uy * end * (b.hl - hs);
      lm.tower = { x: tx, y: ty, hs, h: Math.min(32, b.eave + b.roofH + 7 + r() * 5), spire: r() < 0.55 };
      // stamp the tower into the height grid so a ball hits it
      const top = b.base + lm.tower.h + (lm.tower.spire ? 3 : 0);
      for (let gy = Math.floor(ty - hs); gy <= Math.ceil(ty + hs); gy++) for (let gx = Math.floor(tx - hs); gx <= Math.ceil(tx + hs); gx++) {
        const u = (gx + .5 - tx) * b.ux + (gy + .5 - ty) * b.uy, v = -(gx + .5 - tx) * b.uy + (gy + .5 - ty) * b.ux;
        if (Math.abs(u) > hs || Math.abs(v) > hs) continue;
        const k = cell(gx + .5, gy + .5); if (k >= 0 && hb[k] < top) { hb[k] = top; bid[k] = b.id; }
      }
    }
    lms.push(lm);
  }
  // holes take the name of a notable landmark right by the green
  for (const h of holes) {
    let best = '', bd = 45;
    for (const p of named) {
      if (order(p.k) >= 10) continue;
      const d = Math.hypot(p.x - h.cup.x, p.y - h.cup.y);
      if (d < bd) { bd = d; best = p.name!; }
    }
    if (best) h.name = best;
  }
  // street furniture: on the pavement, off the tees and greens and out of the houses
  const kerb = (x: number, y: number, extra: number) => {
    const rd = nearestRoad(F, x, y, 12); if (!rd) return { x, y, ang: 0 };
    let sx = x - rd.px, sy = y - rd.py; const d = Math.hypot(sx, sy);
    if (d < 0.3) { sx = -rd.uy; sy = rd.ux; } else { sx /= d; sy /= d; }
    const off = Math.max(d, rd.hw + extra);
    return { x: rd.px + sx * off, y: rd.py + sy * off, ang: Math.atan2(rd.uy, rd.ux) };
  };
  const free = (x: number, y: number) => { const k = cell(x, y); return k >= 0 && hb[k] <= 0 && cls[k] !== 4 && !near(x, y, 3); };
  const mappedLamps = pois.filter(p => p.k === 'lamp');
  for (const p of pois) {
    if (p.k === 'postbox' || p.k === 'busstop' || (p.k === 'lamp' && mappedLamps.length >= 25)) {
      const q = kerb(p.x, p.y, p.k === 'lamp' ? 0.9 : 1.2); if (!free(q.x, q.y)) continue;
      furn.push({ x: q.x, y: q.y, k: p.k, ang: q.ang });
      if (p.k === 'busstop' && p.shelter) {
        const rd = nearestRoad(F, q.x, q.y, 14);
        if (rd) { const sx = q.x - rd.px, sy = q.y - rd.py, d = Math.hypot(sx, sy) || 1; const s = { x: q.x + sx / d * 1.6 + rd.ux * 2.5, y: q.y + sy / d * 1.6 + rd.uy * 2.5 }; if (free(s.x, s.y)) furn.push({ ...s, k: 'shelter', ang: q.ang }); }
      }
    } else if (p.k === 'zebra') {
      const rd = nearestRoad(F, p.x, p.y, 6); if (!rd) continue;
      zebras.push({ x: rd.px, y: rd.py, ang: Math.atan2(rd.uy, rd.ux), w: rd.hw * 2 });
      for (const s of [-1, 1]) { const x = rd.px - rd.uy * s * (rd.hw + 0.8), y = rd.py + rd.ux * s * (rd.hw + 0.8); if (free(x, y)) furn.push({ x, y, k: 'belisha', ang: 0 }); }
    }
  }
  if (mappedLamps.length < 25) {
    // street lamps every ~32 m, swapping sides, along streets with houses
    for (const f of F) {
      if (f.c !== ROAD || f.k !== 'line' || f.foot || (f.w || 0) < 5 || f.bridge || /^(motorway|trunk|track|service)$/.test(f.hw || '')) continue;
      const hw = (f.w || 6) / 2 + 0.9;
      for (const r of f.rings) {
        let carry = 16, side = 1;
        for (let i = 1; i < r.length; i++) {
          const [ax, ay] = r[i - 1], [bx, by] = r[i], L = Math.hypot(bx - ax, by - ay); if (L < 0.1) continue;
          const ux = (bx - ax) / L, uy = (by - ay) / L;
          let t = carry;
          while (t < L) {
            const x = ax + ux * t - uy * side * hw, y = ay + uy * t + ux * side * hw;
            if (free(x, y) && furn.length < 900) furn.push({ x, y, k: 'lamp', ang: Math.atan2(uy, ux) + (side > 0 ? Math.PI / 2 : -Math.PI / 2) });
            side = -side; t += 32;
          }
          carry = t - L;
        }
      }
    }
  }
  // names over the landmarks in the fly-over and the hole view: the notable ones, nearest the holes first
  const dHole = (x: number, y: number) => Math.min(...holes.map(h => Math.min(Math.hypot(h.cup.x - x, h.cup.y - y), Math.hypot(h.tee.x - x, h.tee.y - y))));
  const cand: Extras['labels'] = [];
  for (const lm of lms) if (order(lm.k) < 10) { const b = blds[lm.bi]; cand.push({ x: b.cx, y: b.cy, name: lm.name, k: lm.k }); }
  for (const t of totems) if (order(t.k) < 10) cand.push({ x: t.x, y: t.y, name: t.name, k: t.k });
  cand.sort((a, b) => (dHole(a.x, a.y) + order(a.k) * 25) - (dHole(b.x, b.y) + order(b.k) * 25));
  const labels: Extras['labels'] = [];
  for (const c of cand) { if (labels.length >= 14) break; if (labels.some(l => Math.hypot(l.x - c.x, l.y - c.y) < 40)) continue; labels.push(c); }
  return { lms, totems, furn, zebras, labels };
}
