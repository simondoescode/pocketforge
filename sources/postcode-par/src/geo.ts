// Postcode lookup and OpenStreetMap download (ported from Postcode Par v1).
import { SIZE } from './map';

export interface Geo { lat: number; lon: number; pc: string; area: string }
export interface OsmEl {
  type: 'node' | 'way' | 'relation'; id: number; tags?: Record<string, string>;
  lat?: number; lon?: number;
  geometry?: ({ lat: number; lon: number } | null)[];
  members?: { type: string; role?: string; geometry?: ({ lat: number; lon: number } | null)[] }[];
}

export const normPc = (s: string | null | undefined) => (s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

export async function geocode(q: string): Promise<Geo> {
  const n = normPc(q);
  if (n.length < 2) throw new Error('Type a UK postcode, like SW1A 1AA.');
  let r = await fetch('https://api.postcodes.io/postcodes/' + n).catch(() => null);
  if (r && r.ok) {
    const j = (await r.json()).result;
    if (j && j.latitude != null) return { lat: j.latitude, lon: j.longitude, pc: j.postcode, area: j.admin_ward || j.parish || j.admin_district || j.postcode };
  }
  r = await fetch('https://api.postcodes.io/outcodes/' + n).catch(() => null);
  if (r && r.ok) {
    const j = (await r.json()).result;
    if (j && j.latitude != null) return { lat: j.latitude, lon: j.longitude, pc: j.outcode, area: (j.admin_district && j.admin_district[0]) || j.outcode };
  }
  if (!r) throw new Error("Couldn't reach the postcode lookup. Check your connection.");
  throw new Error("Couldn't find that postcode. Check it and try again.");
}

export async function reverseGeocode(lat: number, lon: number): Promise<Geo> {
  const r = await fetch(`https://api.postcodes.io/postcodes?lon=${lon}&lat=${lat}&limit=1&radius=2000`);
  const j = r.ok ? (await r.json()).result : null;
  if (!j || !j.length) throw new Error('Postcode Par only covers the UK. Try typing a UK postcode.');
  const p = j[0];
  return { lat: p.latitude, lon: p.longitude, pc: p.postcode, area: p.admin_ward || p.parish || p.admin_district || p.postcode };
}

export const OVERPASS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];

export async function fetchOSM(lat: number, lon: number): Promise<OsmEl[]> {
  const dLat = (SIZE / 2) / 110540, dLon = (SIZE / 2) / (111320 * Math.cos(lat * Math.PI / 180));
  const bb = [lat - dLat, lon - dLon, lat + dLat, lon + dLon].map(v => v.toFixed(5)).join(',');
  // Same query as v1 plus single trees (node[natural=tree]) for the 3D scenery.
  const q = `[out:json][timeout:25][bbox:${bb}];(` +
    'way[building];relation[building];way[highway];way[amenity=parking];' +
    'way[landuse];way[leisure];way[natural];way[waterway];way[golf];node[natural=tree];' +
    'way[barrier~"^(hedge|wall|retaining_wall|fence|guard_rail)$"];way[railway~"^(rail|light_rail|narrow_gauge|tram)$"];' +
    'relation[landuse~"^(grass|forest|meadow|recreation_ground|village_green|cemetery|reservoir|basin|allotments|farmland)$"];' +
    'relation[leisure~"^(park|garden|common|golf_course|pitch|recreation_ground)$"];' +
    'relation[natural~"^(water|wood|scrub|sand|beach|grassland|heath)$"];relation[waterway=riverbank];' +
    ');out geom qt;';
  for (const ep of OVERPASS) {
    const ac = new AbortController(); const to = setTimeout(() => ac.abort(), 35000);
    try {
      const res = await fetch(ep + '?data=' + encodeURIComponent(q), { signal: ac.signal });
      clearTimeout(to);
      if (!res.ok) continue;
      const j = await res.json();
      return j.elements || [];
    } catch { clearTimeout(to); }
  }
  throw new Error("Couldn't load the map right now. The free map servers may be busy, so try again in a minute.");
}

/**
 * Landmarks and street furniture as points (way centres): pubs, churches, schools, stations, shops,
 * post boxes, bus stops, street lamps and zebra crossings. Null if the map servers didn't answer.
 */
export async function fetchPOIs(lat: number, lon: number): Promise<OsmEl[] | null> {
  const dLat = (SIZE / 2) / 110540, dLon = (SIZE / 2) / (111320 * Math.cos(lat * Math.PI / 180));
  const bb = [lat - dLat, lon - dLon, lat + dLat, lon + dLon].map(v => v.toFixed(5)).join(',');
  const q = `[out:json][timeout:20][bbox:${bb}];(` +
    'nwr[amenity~"^(pub|bar|place_of_worship|school|college|cafe|restaurant|fast_food|library|post_office|townhall|police|fire_station|community_centre|hospital|cinema|theatre|bank|pharmacy|fuel)$"];' +
    'nwr[shop];nwr[railway~"^(station|halt)$"];nwr[tourism~"^(museum|hotel)$"];nwr[historic~"^(memorial|monument)$"];' +
    'node[amenity=post_box];node[highway=bus_stop];node[highway=street_lamp];node[highway=crossing][crossing_ref=zebra];node[highway=crossing][crossing=zebra];' +
    ');out center qt;';
  for (const ep of OVERPASS) {
    const ac = new AbortController(); const to = setTimeout(() => ac.abort(), 25000);
    try {
      const res = await fetch(ep + '?data=' + encodeURIComponent(q), { signal: ac.signal });
      clearTimeout(to);
      if (!res.ok) continue;
      const j = await res.json();
      return j.elements || [];
    } catch { clearTimeout(to); }
  }
  return null;
}

/** Ground heights (m above sea level) on a 10x10 grid over the board, north row first, from Open-Meteo (Copernicus 90 m DEM). */
export async function fetchElevation(lat: number, lon: number, n = 10): Promise<number[] | null> {
  const kx = 111320 * Math.cos(lat * Math.PI / 180), ky = 110540, lats: string[] = [], lons: string[] = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = i * SIZE / (n - 1), y = j * SIZE / (n - 1);
    lats.push((lat - (y - SIZE / 2) / ky).toFixed(5)); lons.push((lon + (x - SIZE / 2) / kx).toFixed(5));
  }
  const ac = new AbortController(); const to = setTimeout(() => ac.abort(), 8000);
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/elevation?latitude=${lats.join(',')}&longitude=${lons.join(',')}`, { signal: ac.signal });
    if (!r.ok) return null;
    const j = await r.json();
    const e = j && j.elevation;
    return Array.isArray(e) && e.length === n * n && e.every((v: unknown) => typeof v === 'number' && isFinite(v as number)) ? e : null;
  } catch { return null; } finally { clearTimeout(to); }
}
