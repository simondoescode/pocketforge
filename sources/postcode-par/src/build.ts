// Everything that turns cached map data into a playable course. Runs in a Web Worker (see worker.ts)
// so the phone stays responsive, or on the page when workers / OffscreenCanvas aren't available.
import {
  Feature, TreePt, Tree, Building, Ground, GREEN_R, AnyCanvas,
  buildMask, buildBuildings, regionAt, buildHeights, buildTrees, buildGround, makeTerrain, levelTerrain, terrainAt, buildBarriers, BarrierSeg,
} from './map';
import { genCourse, Hole } from './course';
import { bakeArt } from './art';
import { placeExtras, pickSecret, Poi, Extras } from './poi';
import { buildGardens, Gardens } from './garden';

export interface BuildIn { F: Feature[]; treeNodes: TreePt[]; elev: number[] | null; seed: number; low: boolean; artScale?: number; lat?: number; lon?: number; pois?: Poi[] }
export interface BuildOut {
  cls: Uint8Array; holes: Hole[]; blds: Building[]; hb: Float32Array; bid: Int32Array;
  ground: Ground; trees: Tree[]; art: AnyCanvas | ImageBitmap;
  bh: Float32Array; bk: Uint8Array; segs: BarrierSeg[]; extras: Extras;
  /** back and front gardens and street trees: scenery only (not in the physics) */
  gardens: Gardens;
}

export function buildCourse(inp: BuildIn, progress: (msg: string) => void = () => {}): BuildOut {
  const { F, treeNodes, elev, seed, low } = inp;
  progress('Laying out 9 holes…');
  const cls = buildMask(F);
  const raw = makeTerrain(elev);
  const slope = (x: number, y: number) => Math.hypot(raw(x + 2, y) - raw(x - 2, y), raw(x, y + 2) - raw(x, y - 2)) / 4;
  const holes = genCourse(cls, seed, F, slope);
  if (holes.length < 3) throw new Error("There isn't enough open ground here for a course. Try a nearby postcode.");
  progress('Building the model village…');
  const terrain = levelTerrain(raw, holes, GREEN_R);
  const ground = buildGround(cls, low ? 3 : 2, terrain);
  const blds = buildBuildings(F, inp.lat != null && inp.lon != null ? regionAt(inp.lat, inp.lon) : 'brick');
  // houses sit on the hill: roofs measured from the ground at the centre, walls run down to the lowest corner
  for (const b of blds) { b.base = terrain(b.cx, b.cy); b.foot = Math.min(b.base, ...b.rings[0].map(p => terrain(p[0], p[1]))); }
  const { hb, bid } = buildHeights(blds);
  const { bh, bk, segs } = buildBarriers(F, terrain, holes.flatMap(h => [{ x: h.cup.x, y: h.cup.y, r: GREEN_R + 2 }, { x: h.tee.x, y: h.tee.y, r: 5 }]));
  // landmarks, shopfronts and street furniture (renames holes next to a landmark; never moves them)
  const extras = placeExtras(inp.pois || [], F, blds, bid, hb, cls, holes, seed);
  extras.secret = pickSecret(extras.lms, blds, cls, hb, bk, holes, seed);
  const sec = extras.secret;
  progress('Planting trees…');
  const trees = buildTrees(F, treeNodes, cls, seed, low ? 1400 : 3200)
    .filter(t => holes.every(h => Math.hypot(t.x - h.cup.x, t.y - h.cup.y) > GREEN_R + 4 && Math.hypot(t.x - h.tee.x, t.y - h.tee.y) > 8))
    .filter(t => !sec || Math.hypot(t.x - sec.x, t.y - sec.y) > 6);
  for (const t of trees) t.gz = terrainAt(ground, t.x, t.y);
  // no tree growing through a wall or fence
  const clearTrees = trees.filter(t => { const i = (t.y | 0) * 900 + (t.x | 0); return !bk[i]; });
  progress('Planting the gardens…');
  const gardens = buildGardens(blds, F, cls, bid, holes, seed, low);
  for (const t of gardens.trees) t.gz = terrainAt(ground, t.x, t.y);
  progress('Painting the streets…');
  const art = bakeArt(F, holes, seed, inp.artScale || (low ? 2 : 3), terrain, extras.zebras, gardens, { hb, bk, trees: clearTrees.concat(gardens.trees) });
  return { cls, holes, blds, hb, bid, ground, trees: clearTrees, art, bh, bk, segs, extras, gardens };
}
