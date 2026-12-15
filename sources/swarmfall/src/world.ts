// World data: real OpenStreetMap data (or a generated demo town) turned into game roles.

export type Role =
  | 'house' | 'flats' | 'shop' | 'food' | 'pharmacy' | 'pub' | 'church'
  | 'school' | 'hospital' | 'industrial' | 'office' | 'civic';

export type XY = [number, number]; // metres east, metres north of the centre

export interface Building {
  id: number;
  role: Role;
  name: string;
  ring: XY[];
  c: XY;          // centroid
  area: number;   // m²
  levels: number;
  height: number; // m
  roofShape?: string;   // OSM roof:shape (gabled, hipped, pyramidal, dome, flat...)
  wallCol?: string;     // from building:colour or building:material
  roofCol?: string;     // from roof:colour or roof:material
  landmark?: boolean;   // named, notable: worth a label
  kind?: string;        // raw building / amenity / historic tag, for special shapes
  parts?: Part[];       // building:part pieces, when mapped (cathedrals, castles, stations)
}
export interface Part { ring: XY[]; minH: number; height: number; roofShape?: string; wallCol?: string; roofCol?: string }
export interface Landmark { c: XY; name: string; kind: string }
export interface Line { kind: 'road' | 'path' | 'power' | 'water' | 'rail'; pts: XY[]; width: number; name?: string; major?: boolean }
export interface Area { kind: 'trees' | 'water' | 'grass' | 'industrial'; ring: XY[] }
export interface Site { kind: 'mast' | 'substation'; c: XY; name: string }

export interface World {
  name: string;
  lat: number;
  lon: number;
  radius: number;
  buildings: Building[];
  lines: Line[];
  areas: Area[];
  sites: Site[];
  trees: XY[];
  landmarks: Landmark[];
  demo: boolean;
}

// ---------- projection (local metres <-> lon/lat) ----------
const R = 6378137;
export function toLL(w: { lat: number; lon: number }, p: XY): [number, number] {
  const lat = w.lat + (p[1] / R) * (180 / Math.PI);
  const lon = w.lon + (p[0] / (R * Math.cos((w.lat * Math.PI) / 180))) * (180 / Math.PI);
  return [lon, lat];
}
export function toXY(w: { lat: number; lon: number }, lon: number, lat: number): XY {
  return [
    ((lon - w.lon) * Math.PI / 180) * R * Math.cos((w.lat * Math.PI) / 180),
    ((lat - w.lat) * Math.PI / 180) * R,
  ];
}

export function ringArea(r: XY[]): number {
  let a = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]);
  return Math.abs(a / 2);
}
export function centroid(r: XY[]): XY {
  let x = 0, y = 0;
  const n = r.length;
  for (const p of r) { x += p[0]; y += p[1]; }
  return [x / n, y / n];
}
export function inRing(p: XY, r: XY[]): boolean {
  let ins = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j];
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
}
export const dist = (a: XY, b: XY) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// ---------- OpenStreetMap ----------
const ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];

export async function geocode(q: string, signal?: AbortSignal): Promise<{ lat: number; lon: number; name: string } | null> {
  const u = 'https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(q);
  const r = await fetch(u, { headers: { Accept: 'application/json' }, signal });
  if (!r.ok) throw new Error('Place search failed (' + r.status + ')');
  const j = await r.json();
  if (!j.length) return null;
  return { lat: +j[0].lat, lon: +j[0].lon, name: String(j[0].display_name).split(',').slice(0, 2).join(',') };
}

export async function loadOSM(name: string, lat: number, lon: number, radius: number,
  onProgress: (msg: string, frac?: number) => void, signal?: AbortSignal): Promise<World> {
  const a = `(around:${radius},${lat.toFixed(6)},${lon.toFixed(6)})`;
  const q = `[out:json][timeout:90];(
way["building"]${a};
way["building:part"]${a};
relation["building"]${a};
node["historic"]${a};
node["tourism"~"^(attraction|museum|artwork|viewpoint)$"]${a};
way["highway"]${a};
way["power"~"^(line|minor_line|cable|substation)$"]${a};
node["power"="substation"]${a};
node["man_made"~"^(mast|tower|communications_tower)$"]${a};
way["natural"~"^(wood|scrub|tree_row|water)$"]${a};
relation["natural"~"^(wood|water)$"]${a};
way["landuse"~"^(forest|industrial|grass|recreation_ground|cemetery|meadow)$"]${a};
relation["landuse"~"^(forest|industrial)$"]${a};
way["leisure"~"^(park|garden|nature_reserve|pitch)$"]${a};
way["waterway"~"^(river|stream|canal)$"]${a};
way["railway"="rail"]${a};
node["natural"="tree"]${a};
node["amenity"]${a};
node["shop"]${a};
);out geom;`;
  let lastErr: unknown = null;
  for (const ep of ENDPOINTS) {
    try {
      onProgress('Asking OpenStreetMap for every building and street…', 0);
      const res = await fetch(ep + '?data=' + encodeURIComponent(q), { signal });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const reader = res.body?.getReader();
      let text = '';
      if (reader) {
        const dec = new TextDecoder();
        let got = 0;
        const expect = Math.max(0.8e6, (radius / 900) ** 2 * 4e6); // rough size, for the bar
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          got += value.length;
          text += dec.decode(value, { stream: true });
          onProgress(`Downloading map data… ${(got / 1e6).toFixed(1)} MB`, Math.min(0.97, got / expect));
        }
        text += dec.decode();
      } else text = await res.text();
      onProgress('Reading the map…', 1);
      return parseOSM(name, lat, lon, radius, JSON.parse(text));
    } catch (e) {
      if (signal?.aborted) throw e;
      lastErr = e;
      onProgress('That server is busy, trying another…', 0);
    }
  }
  throw new Error('Could not reach OpenStreetMap servers. ' + (lastErr instanceof Error ? lastErr.message : ''));
}

type Tags = Record<string, string>;
const num = (v?: string) => { const n = parseFloat(v || ''); return isFinite(n) ? n : 0; };
const roofExtra = (t: Tags) => num(t['roof:height']) || (t['roof:levels'] ? num(t['roof:levels']) * 2.6 : 0);
const MATERIAL: Record<string, string> = {
  brick: '#a5583f', stone: '#b9ad94', sandstone: '#c9a878', limestone: '#d6cdb6', granite: '#8f8c88', concrete: '#b8b5ad',
  glass: '#8fb3c7', timber_framing: '#e8dcc0', wood: '#9b7653', plaster: '#e6dfd0', render: '#e6dfd0', metal: '#9aa3a8', steel: '#9aa3a8',
  slate: '#4b4f58', roof_tiles: '#8a4a33', tile: '#8a4a33', tiles: '#8a4a33', copper: '#6fa58f', lead: '#7a8088', thatch: '#b59a5c', grass: '#6a8a4a',
};
/** OSM colour or material tag to a CSS colour, or undefined. */
function colourOf(colour?: string, material?: string): string | undefined {
  if (colour) {
    const c = colour.trim().toLowerCase();
    if (/^#[0-9a-f]{3}([0-9a-f]{3})?$/.test(c)) return c;
    if (/^[a-z]+$/.test(c) && CSS.supports('color', c)) return c;
  }
  if (material) return MATERIAL[material.trim().toLowerCase()];
}
interface El { type: string; id: number; lat?: number; lon?: number; tags?: Tags; geometry?: { lat: number; lon: number }[];
  members?: { role: string; geometry?: { lat: number; lon: number }[] }[] }

function roleFromTags(t: Tags): Role | null {
  const am = t.amenity, sh = t.shop, b = t.building;
  if (am === 'place_of_worship' || ['church', 'chapel', 'cathedral', 'mosque', 'temple', 'synagogue'].includes(b)) return 'church';
  if (am === 'pub' || am === 'bar') return 'pub';
  if (am === 'pharmacy' || sh === 'chemist') return 'pharmacy';
  if (am === 'hospital' || am === 'clinic' || am === 'doctors' || b === 'hospital') return 'hospital';
  if (am === 'school' || am === 'college' || am === 'university' || b === 'school') return 'school';
  if (['supermarket', 'convenience', 'bakery', 'butcher', 'greengrocer', 'food'].includes(sh) || b === 'supermarket') return 'food';
  if (sh || b === 'retail' || b === 'commercial' || am === 'restaurant' || am === 'fast_food' || am === 'cafe') return 'shop';
  if (['industrial', 'warehouse', 'factory', 'manufacture'].includes(b)) return 'industrial';
  if (b === 'office') return 'office';
  if (['civic', 'public', 'government', 'fire_station', 'police', 'library', 'townhall'].includes(b) ||
      ['library', 'townhall', 'fire_station', 'police', 'community_centre'].includes(am)) return 'civic';
  if (b === 'apartments' || b === 'flats') return 'flats';
  return null;
}

export function parseOSM(name: string, lat: number, lon: number, radius: number, json: { elements: El[] }): World {
  const w: World = { name, lat, lon, radius, buildings: [], lines: [], areas: [], sites: [], trees: [], landmarks: [], demo: false };
  const parts: Part[] = [];
  const pois: { p: XY; role: Role; name: string }[] = [];
  const geo = (g: { lat: number; lon: number }[]) => g.map(p => toXY(w, p.lon, p.lat));
  let bid = 1;
  const addBuilding = (ring: XY[], t: Tags) => {
    const area = ringArea(ring);
    if (area < 12) return;
    const lv = num(t['building:levels']);
    const h = num(t.height);
    let role = roleFromTags(t) || 'house';
    if (role === 'house' && area > 700) role = 'flats';
    const levels = lv || (h ? h / 3.2 : role === 'house' ? 2 : role === 'flats' ? 4 : role === 'industrial' ? 2 : 3);
    const kind = t.historic || t.building || t.amenity || '';
    w.buildings.push({ id: bid++, role, name: t.name || '', ring, c: centroid(ring), area, levels,
      height: h || Math.max(4, levels * 3.2 + roofExtra(t)),
      roofShape: t['roof:shape'], wallCol: colourOf(t['building:colour'], t['building:material']), roofCol: colourOf(t['roof:colour'], t['roof:material']),
      landmark: !!t.name && (!!t.historic || !!t.tourism || ['church', 'cathedral', 'chapel', 'castle', 'train_station', 'civic', 'public', 'stadium', 'tower', 'townhall', 'museum'].includes(t.building) ||
        ['place_of_worship', 'townhall', 'library', 'theatre', 'arts_centre', 'museum', 'hospital', 'college', 'university', 'school', 'pub', 'cinema'].includes(t.amenity) || area > 1500),
      kind });
  };

  for (const e of json.elements) {
    const t = e.tags || {};
    if (e.type === 'node' && e.lat != null && e.lon != null) {
      const p = toXY(w, e.lon, e.lat);
      if ((t.historic || t.tourism) && t.name) w.landmarks.push({ c: p, name: t.name, kind: t.historic || t.tourism });
      if (t.natural === 'tree') w.trees.push(p);
      else if (t.power === 'substation') w.sites.push({ kind: 'substation', c: p, name: t.name || 'Substation' });
      else if (t.man_made) w.sites.push({ kind: 'mast', c: p, name: t.name || 'Phone mast' });
      else { const r = roleFromTags(t); if (r) pois.push({ p, role: r, name: t.name || '' }); }
      continue;
    }
    if (e.type === 'way' && e.geometry && e.geometry.length > 1) {
      const pts = geo(e.geometry);
      const closed = e.geometry.length > 3 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1];
      if (t['building:part'] && closed && t['building:part'] !== 'no') {
        const lv = num(t['building:levels']), h = num(t.height) || (lv ? lv * 3.2 + roofExtra(t) : 0);
        if (!h) continue;
        parts.push({ ring: pts.slice(0, -1), minH: num(t.min_height) || num(t['building:min_level']) * 3.2, height: h,
          roofShape: t['roof:shape'], wallCol: colourOf(t['building:colour'], t['building:material']), roofCol: colourOf(t['roof:colour'], t['roof:material']) });
      } else if (t.building && closed) {
        addBuilding(pts.slice(0, -1), t);
      } else if (t.power === 'substation' && closed) {
        w.sites.push({ kind: 'substation', c: centroid(pts), name: t.name || 'Substation' });
      } else if (t.power) {
        w.lines.push({ kind: 'power', pts, width: 1 });
      } else if (t.highway) {
        const hw = t.highway;
        const path = ['footway', 'path', 'pedestrian', 'steps', 'cycleway', 'bridleway', 'track'].includes(hw);
        if (['proposed', 'construction', 'platform', 'corridor', 'elevator'].includes(hw)) continue;
        const width = path ? (hw === 'pedestrian' ? 6 : 2.2)
          : /motorway|trunk/.test(hw) ? 16 : /primary/.test(hw) ? 12 : /secondary/.test(hw) ? 10.5 : /tertiary/.test(hw) ? 9
          : hw === 'service' ? 4.5 : 7.5;
        w.lines.push({ kind: path ? 'path' : 'road', pts, width, name: t.name, major: /motorway|trunk|primary|secondary|tertiary/.test(hw) });
      } else if (t.railway) {
        w.lines.push({ kind: 'rail', pts, width: 6 });
      } else if (t.waterway) {
        w.lines.push({ kind: 'water', pts, width: t.waterway === 'river' ? 18 : t.waterway === 'canal' ? 12 : 4 });
      } else if (closed) {
        const nat = t.natural, lu = t.landuse, le = t.leisure;
        const kind = nat === 'water' ? 'water'
          : (nat === 'wood' || nat === 'scrub' || lu === 'forest' || le === 'nature_reserve') ? 'trees'
          : lu === 'industrial' ? 'industrial' : 'grass';
        w.areas.push({ kind, ring: pts.slice(0, -1) });
      }
      continue;
    }
    if (e.type === 'relation' && e.members && t.building) {
      // multipolygon buildings: use the largest outer ring
      const outers = e.members.filter(m => m.role === 'outer' && m.geometry && m.geometry.length > 3).map(m => geo(m.geometry!));
      const ring = outers.sort((a, b) => ringArea(b) - ringArea(a))[0];
      if (ring) addBuilding(ring.slice(0, -1), t);
      continue;
    }
    if (e.type === 'relation' && e.members) {
      const kind = t.natural === 'water' ? 'water' : t.landuse === 'industrial' ? 'industrial' : 'trees';
      for (const m of e.members) if (m.role === 'outer' && m.geometry && m.geometry.length > 3)
        w.areas.push({ kind, ring: geo(m.geometry) });
    }
  }
  // POIs give their building a role and name
  for (const poi of pois) {
    for (const b of w.buildings) {
      if (Math.abs(b.c[0] - poi.p[0]) < 80 && Math.abs(b.c[1] - poi.p[1]) < 80 && inRing(poi.p, b.ring)) {
        if (b.role === 'house' || b.role === 'flats' || b.role === 'shop') b.role = poi.role;
        if (!b.name) b.name = poi.name;
        break;
      }
    }
  }
  // building:part pieces belong to the outline that contains them
  for (const pt of parts) {
    const c = centroid(pt.ring);
    const b = w.buildings.find(b => Math.abs(b.c[0] - c[0]) < 200 && Math.abs(b.c[1] - c[1]) < 200 && inRing(c, b.ring));
    if (!b) continue;
    (b.parts ||= []).push(pt);
    b.height = Math.max(b.height, pt.height);
  }
  // Landmark names that sit inside a building name that building
  for (const l of w.landmarks) {
    const b = w.buildings.find(b => Math.abs(b.c[0] - l.c[0]) < 120 && Math.abs(b.c[1] - l.c[1]) < 120 && inRing(l.c, b.ring));
    if (b) { if (!b.name) b.name = l.name; b.landmark = true; l.kind = ''; }
  }
  w.landmarks = w.landmarks.filter(l => l.kind);
  // Industrial landuse turns its buildings industrial
  for (const a of w.areas) if (a.kind === 'industrial')
    for (const b of w.buildings) if ((b.role === 'house' || b.role === 'office') && inRing(b.c, a.ring)) b.role = 'industrial';

  if (!w.sites.some(s => s.kind === 'substation')) {
    // No mapped substation: HALO's core goes in the biggest industrial or civic building
    const pick = [...w.buildings].sort((a, b) => (b.role === 'industrial' ? 2 : 1) * b.area - (a.role === 'industrial' ? 2 : 1) * a.area)[0];
    if (pick) w.sites.push({ kind: 'substation', c: pick.c, name: 'HALO relay' });
  }
  if (w.sites.filter(s => s.kind === 'mast').length < 2) {
    for (let i = 0; i < 3; i++) {
      const ang = i * 2.1 + 0.4;
      w.sites.push({ kind: 'mast', c: [Math.cos(ang) * radius * 0.7, Math.sin(ang) * radius * 0.7], name: 'Phone mast' });
    }
  }
  return clip(w);
}

// ---------- OpenStreetMap export files (.osm XML from openstreetmap.org > Export) ----------
export function parseOsmFile(text: string, name: string): World {
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  if (doc.querySelector('parsererror') || !doc.querySelector('osm')) throw new Error('That file isn\'t an OpenStreetMap export (.osm).');
  const nodes = new Map<string, { lat: number; lon: number }>();
  const tagsOf = (el: Element) => { const t: Tags = {}; el.querySelectorAll(':scope > tag').forEach(g => { t[g.getAttribute('k')!] = g.getAttribute('v')!; }); return t; };
  const elements: El[] = [];
  let minLat = Infinity, maxLat = -Infinity, minLon = Infinity, maxLon = -Infinity;
  doc.querySelectorAll('osm > node').forEach(n => {
    const lat = +n.getAttribute('lat')!, lon = +n.getAttribute('lon')!;
    nodes.set(n.getAttribute('id')!, { lat, lon });
    minLat = Math.min(minLat, lat); maxLat = Math.max(maxLat, lat); minLon = Math.min(minLon, lon); maxLon = Math.max(maxLon, lon);
    const t = tagsOf(n);
    if (Object.keys(t).length) elements.push({ type: 'node', id: +n.getAttribute('id')!, lat, lon, tags: t });
  });
  const ways = new Map<string, { lat: number; lon: number }[]>();
  doc.querySelectorAll('osm > way').forEach(wy => {
    const geom = [...wy.querySelectorAll(':scope > nd')].map(nd => nodes.get(nd.getAttribute('ref')!)).filter(Boolean) as { lat: number; lon: number }[];
    ways.set(wy.getAttribute('id')!, geom);
    elements.push({ type: 'way', id: +wy.getAttribute('id')!, tags: tagsOf(wy), geometry: geom });
  });
  doc.querySelectorAll('osm > relation').forEach(r => {
    const members = [...r.querySelectorAll(':scope > member[type="way"]')].map(m => ({ role: m.getAttribute('role') || '', geometry: ways.get(m.getAttribute('ref')!) }));
    elements.push({ type: 'relation', id: +r.getAttribute('id')!, tags: tagsOf(r), members });
  });
  const b = doc.querySelector('bounds');
  if (b) { minLat = +b.getAttribute('minlat')!; maxLat = +b.getAttribute('maxlat')!; minLon = +b.getAttribute('minlon')!; maxLon = +b.getAttribute('maxlon')!; }
  if (!isFinite(minLat)) throw new Error('The file has no map data in it.');
  const lat = (minLat + maxLat) / 2, lon = (minLon + maxLon) / 2;
  const half = Math.min((maxLat - minLat) / 2 * 111320, (maxLon - minLon) / 2 * 111320 * Math.cos(lat * Math.PI / 180));
  const radius = Math.max(200, Math.min(1300, half));
  return parseOSM(name, lat, lon, radius, { elements });
}

// ---------- Clip everything to the round board ----------
function clipLine(pts: XY[], R: number): XY[][] {
  const out: XY[][] = [];
  let cur: XY[] = [];
  const inside = (p: XY) => p[0] * p[0] + p[1] * p[1] <= R * R;
  const cross = (a: XY, b: XY): XY => {
    // point on segment a->b at the circle (a inside, b outside or reverse)
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const A = dx * dx + dy * dy, B = 2 * (a[0] * dx + a[1] * dy), C = a[0] * a[0] + a[1] * a[1] - R * R;
    const disc = Math.sqrt(Math.max(0, B * B - 4 * A * C));
    let t = (-B + disc) / (2 * A);
    if (t < 0 || t > 1) t = (-B - disc) / (2 * A);
    t = Math.min(1, Math.max(0, t));
    return [a[0] + dx * t, a[1] + dy * t];
  };
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], inP = inside(p);
    if (i > 0) {
      const q = pts[i - 1], inQ = inside(q);
      if (inQ && !inP) { cur.push(cross(q, p)); out.push(cur); cur = []; }
      else if (!inQ && inP) cur.push(cross(q, p));
    }
    if (inP) cur.push(p);
  }
  if (cur.length > 1) out.push(cur);
  return out.filter(l => l.length > 1);
}
function clipRing(ring: XY[], R: number): XY[] {
  // Sutherland–Hodgman against a 64-gon
  const N = 64;
  let out = ring;
  for (let k = 0; k < N && out.length; k++) {
    const a = (k / N) * Math.PI * 2, nx = Math.cos(a + Math.PI / N), ny = Math.sin(a + Math.PI / N);
    const d = R * Math.cos(Math.PI / N);
    const inside = (p: XY) => p[0] * nx + p[1] * ny <= d;
    const inter = (p: XY, q: XY): XY => {
      const dp = p[0] * nx + p[1] * ny - d, dq = q[0] * nx + q[1] * ny - d, t = dp / (dp - dq);
      return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    };
    const inp = out; out = [];
    for (let i = 0; i < inp.length; i++) {
      const p = inp[i], q = inp[(i + 1) % inp.length];
      if (inside(p)) { out.push(p); if (!inside(q)) out.push(inter(p, q)); }
      else if (inside(q)) out.push(inter(p, q));
    }
  }
  return out;
}
export function clip(w: World): World {
  const R = w.radius;
  w.buildings = w.buildings.filter(b => Math.hypot(b.c[0], b.c[1]) < R - 6 && b.ring.every(p => Math.hypot(p[0], p[1]) < R));
  const lines: Line[] = [];
  for (const l of w.lines) for (const pts of clipLine(l.pts, R - 2)) lines.push({ ...l, pts });
  w.lines = lines;
  w.areas = w.areas.map(a => ({ ...a, ring: clipRing(a.ring, R - 1) })).filter(a => a.ring.length > 2);
  w.trees = w.trees.filter(t => Math.hypot(t[0], t[1]) < R - 3);
  w.sites = w.sites.map(s => Math.hypot(s.c[0], s.c[1]) < R - 10 ? s : { ...s, c: [s.c[0] * (R - 20) / Math.hypot(s.c[0], s.c[1]), s.c[1] * (R - 20) / Math.hypot(s.c[0], s.c[1])] as XY });
  return w;
}

// ---------- Demo village (no network needed) ----------
function rng(seed: number) {
  return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
}
function along(pts: XY[], d: number): { p: XY; dir: XY } {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], L = dist(a, b);
    if (d <= L || i === pts.length - 1) { const t = Math.min(1, d / L); return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], dir: [(b[0] - a[0]) / L, (b[1] - a[1]) / L] }; }
    d -= L;
  }
  return { p: pts[0], dir: [1, 0] };
}
const plen = (pts: XY[]) => pts.slice(1).reduce((s, p, i) => s + dist(pts[i], p), 0);
function curve(ctrl: XY[], n = 40): XY[] {
  // Catmull-Rom through control points
  const out: XY[] = [];
  for (let i = 0; i < ctrl.length - 1; i++) {
    const p0 = ctrl[Math.max(0, i - 1)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(ctrl.length - 1, i + 2)];
    const steps = Math.ceil(n / (ctrl.length - 1));
    for (let k = 0; k < steps; k++) {
      const t = k / steps, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(ctrl[ctrl.length - 1]);
  return out;
}

export function demoTown(): World {
  const r = rng(11);
  const R = 640;
  const w: World = { name: 'Ashcombe (demo)', lat: 51.75, lon: -1.25, radius: R, buildings: [], lines: [], areas: [], sites: [], trees: [], landmarks: [], demo: true };
  let id = 1;
  const roads: { pts: XY[]; name: string; width: number; major: boolean; terrace: boolean }[] = [
    { name: 'High Street', width: 11, major: true, terrace: true, pts: curve([[-700, -60], [-380, -20], [-120, 10], [80, 0], [300, -40], [700, -10]]) },
    { name: 'Church Lane', width: 7.5, major: false, terrace: false, pts: curve([[-120, 10], [-150, 160], [-110, 330], [-40, 700]]) },
    { name: 'Station Road', width: 10, major: true, terrace: true, pts: curve([[80, 0], [120, -180], [90, -380], [140, -700]]) },
    { name: 'Mill Road', width: 7.5, major: false, terrace: true, pts: curve([[300, -40], [360, 150], [520, 300], [700, 380]]) },
    { name: 'Orchard Way', width: 7, major: false, terrace: false, pts: curve([[-380, -20], [-420, -200], [-330, -380], [-160, -470]]) },
    { name: 'Victoria Terrace', width: 7, major: false, terrace: true, pts: curve([[-420, -200], [-200, -230], [120, -180]]) },
    { name: 'Meadow Close', width: 6.5, major: false, terrace: false, pts: curve([[-150, 160], [-330, 200], [-470, 150]]) },
    { name: 'Kings Road', width: 7.5, major: false, terrace: true, pts: curve([[-110, 330], [120, 300], [360, 150]]) },
    { name: 'Wharf Lane', width: 6.5, major: false, terrace: false, pts: curve([[90, -380], [300, -330], [480, -260]]) },
  ];
  for (const rd of roads) w.lines.push({ kind: 'road', pts: rd.pts, width: rd.width, name: rd.name, major: rd.major });

  // river with towpath, railway, paths
  const river = curve([[-700, -560], [-400, -520], [-150, -580], [150, -520], [420, -600], [700, -520]]);
  w.lines.push({ kind: 'water', pts: river, width: 22 });
  w.lines.push({ kind: 'path', pts: river.map(p => [p[0], p[1] + 16] as XY), width: 2.4 });
  w.lines.push({ kind: 'rail', pts: curve([[700, 120], [420, 40], [240, -120], [200, -420], [260, -700]]), width: 6 });
  w.lines.push({ kind: 'path', pts: curve([[-150, 160], [-40, 120], [80, 160], [200, 120]]), width: 2.2 });
  w.lines.push({ kind: 'path', pts: curve([[-330, -380], [-260, -300], [-120, -330], [-60, -230]]), width: 2.2 });

  // green spaces
  const ring = (c: XY, rx: number, ry: number, n = 18): XY[] => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2, k = 0.85 + r() * 0.3;
    return [c[0] + Math.cos(a) * rx * k, c[1] + Math.sin(a) * ry * k] as XY;
  });
  const wood = ring([-430, 420], 170, 120);
  const park = ring([0, 150], 80, 55);
  const green = ring([-300, 70], 55, 40);
  w.areas.push({ kind: 'trees', ring: wood }, { kind: 'grass', ring: park }, { kind: 'grass', ring: green });
  w.areas.push({ kind: 'trees', ring: ring([480, -420], 110, 70) });
  const ind: XY[] = [[260, -170], [470, -200], [520, -330], [300, -330]];
  w.areas.push({ kind: 'industrial', ring: ind });
  w.areas.push({ kind: 'water', ring: ring([330, 420], 45, 28) });
  for (let i = 0; i < 220; i++) w.trees.push([-430 + (r() - 0.5) * 300, 420 + (r() - 0.5) * 200]);
  for (let i = 0; i < 90; i++) w.trees.push([480 + (r() - 0.5) * 190, -420 + (r() - 0.5) * 110]);
  for (let i = 0; i < 26; i++) { const a = r() * 6.28, k = Math.sqrt(r()); w.trees.push([Math.cos(a) * 75 * k, 150 + Math.sin(a) * 50 * k]); }
  for (let i = 0; i < 60; i++) w.trees.push([(r() - 0.5) * 1100, (r() - 0.5) * 1100]); // garden trees

  const occupied: { c: XY; r: number }[] = [];
  const free = (c: XY, rad: number) => Math.hypot(c[0], c[1]) < R - 30 &&
    occupied.every(o => dist(o.c, c) > o.r + rad) &&
    !w.lines.some(l => l.kind !== 'power' && l.pts.some((p, i) => i > 0 && segDist(c, l.pts[i - 1], p) < l.width / 2 + rad * 0.75)) &&
    !w.areas.some(a => a.kind !== 'industrial' && inRing(c, a.ring));
  const rect = (c: XY, dir: XY, len: number, dep: number): XY[] => {
    const [ux, uy] = dir, [vx, vy] = [-uy, ux];
    return ([[-len / 2, -dep / 2], [len / 2, -dep / 2], [len / 2, dep / 2], [-len / 2, dep / 2]] as XY[])
      .map(([a, b]) => [c[0] + ux * a + vx * b, c[1] + uy * a + vy * b] as XY);
  };
  const names: Partial<Record<Role, string[]>> = {
    pub: ['The Red Lion', 'The Plough', 'The Kings Arms'], food: ['Co-op', 'Baker\'s', 'Butcher\'s'],
    pharmacy: ['Boots'], shop: ['Hardware', 'Post Office', 'Newsagent', 'Charity shop', 'Fish & chips', 'Hair salon', 'Café'],
    civic: ['Library', 'Village hall'], school: ['St Anne\'s Primary'], church: ['St Mary\'s Church'], hospital: ['Health centre'],
  };
  const named = (role: Role) => names[role]?.shift() || '';
  const add = (role: Role, ringPts: XY[], levels: number) => {
    const c = centroid(ringPts);
    const nm = named(role);
    w.buildings.push({ id: id++, role, name: nm, ring: ringPts, c, area: ringArea(ringPts), levels,
      height: levels * 3.1, landmark: !!nm && role !== 'shop', roofShape: role === 'pub' || role === 'civic' ? 'hipped' : undefined });
    occupied.push({ c, r: Math.sqrt(ringArea(ringPts)) * 0.62 });
  };

  // landmarks first
  const place = (role: Role, road: number, d: number, side: number, len: number, dep: number, levels: number) => {
    const rd = roads[road], { p, dir } = along(rd.pts, d);
    const off = rd.width / 2 + 4 + dep / 2;
    const c: XY = [p[0] - dir[1] * off * side, p[1] + dir[0] * off * side];
    if (free(c, Math.max(len, dep) * 0.4)) add(role, rect(c, dir, len, dep), levels);
  };
  place('church', 1, 70, -1, 34, 15, 3);
  place('school', 7, 140, 1, 40, 22, 2);
  place('civic', 0, 470, -1, 24, 14, 2);
  place('hospital', 2, 230, 1, 30, 18, 2);
  place('pub', 0, 300, 1, 18, 12, 2);
  place('pub', 3, 120, 1, 16, 11, 2);
  place('food', 0, 640, 1, 28, 18, 1);

  // terraces and houses along every road
  for (const rd of roads) {
    const L = plen(rd.pts);
    for (const side of [-1, 1]) {
      let d = 15 + r() * 10;
      const high = rd.name === 'High Street' || rd.name === 'Station Road';
      while (d < L - 10) {
        const { p, dir } = along(rd.pts, d);
        const front = high ? 7.5 : rd.terrace ? 5.5 + r() * 2 : 8 + r() * 4;
        const dep = high ? 12 + r() * 4 : rd.terrace ? 9 : 9 + r() * 3;
        const len = high ? 7 + r() * 3 : rd.terrace ? 5.2 : 9 + r() * 3;
        const off = rd.width / 2 + front + dep / 2;
        const c: XY = [p[0] - dir[1] * off * side, p[1] + dir[0] * off * side];
        if (free(c, Math.min(len, dep) * 0.45)) {
          let role: Role = 'house';
          if (high && Math.abs(d - L * 0.45) < L * 0.3) role = (['shop', 'shop', 'food', 'pharmacy', 'shop', 'office', 'shop', 'pub'] as Role[])[Math.floor(r() * 8)];
          else if (r() < 0.05) role = 'flats';
          const levels = role === 'flats' ? 4 : high ? 3 : 2;
          add(role, rect(c, dir, role === 'flats' ? 22 : len, role === 'flats' ? 14 : dep), levels);
        }
        d += (rd.terrace || high ? len + 0.3 : len + 4 + r() * 6);
      }
    }
  }
  // industrial units
  for (let i = 0; i < 7; i++) {
    const c: XY = [300 + r() * 190, -190 - r() * 120];
    if (free(c, 14)) add('industrial', rect(c, [1, 0.1], 26 + r() * 14, 18 + r() * 8), 2);
  }
  w.buildings.forEach(b => { if (b.role === 'industrial') { b.height = 8; b.name ||= 'Unit ' + b.id; } if (b.role === 'church') { b.height = 11; b.kind = 'church'; } });

  w.sites.push({ kind: 'substation', c: [430, -270], name: 'Ashcombe grid substation' });
  w.sites.push({ kind: 'mast', c: [-520, -330], name: 'Orchard mast' });
  w.sites.push({ kind: 'mast', c: [80, 560], name: 'Hilltop mast' });
  w.sites.push({ kind: 'mast', c: [560, 120], name: 'Mill mast' });
  w.lines.push({ kind: 'power', width: 1, pts: [[430, -270], [200, -60], [-100, 80], [-560, 260]] });
  w.lines.push({ kind: 'power', width: 1, pts: [[430, -270], [600, 0], [560, 120]] });
  return clip(w);
}

function segDist(p: XY, a: XY, b: XY) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
  const t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0;
  return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t);
}
