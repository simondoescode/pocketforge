// Bakes the 2D map art (v1 style) that becomes the ground texture of the model village.
import { SIZE, FAIR, ROAD, WATER, BLD, GREEN_R, BARRIER, RAIL, HEDGE, WALL, Feature, paint, trace, mulberry, mkCanvas, ctx2d, AnyCanvas } from './map';
import type { Hole } from './course';
import { streetLabels } from './labels';
import type { Zebra } from './poi';
import { paintGardens, Gardens } from './garden';

export function bakeArt(F: Feature[], holes: Hole[], seed: number, s: number, terrain?: (x: number, y: number) => number, zebras: Zebra[] = [], gardens: Gardens | null = null): AnyCanvas {
  const cvs = mkCanvas(Math.round(SIZE * s), Math.round(SIZE * s));
  const c = ctx2d(cvs); c.lineCap = c.lineJoin = 'round';
  const rnd = mulberry(seed ^ 0x9e3779b9);
  c.fillStyle = '#8fa866'; c.fillRect(0, 0, cvs.width, cvs.height);
  for (let i = 0; i < 9000; i++) { c.fillStyle = rnd() < .5 ? 'rgba(60,90,40,.16)' : 'rgba(210,225,160,.12)'; c.fillRect(rnd() * cvs.width, rnd() * cvs.height, 2 + rnd() * 4, 2 + rnd() * 4); }
  const by = (pred: (f: Feature) => boolean) => F.filter(pred);
  for (const f of by(f => !!f.field)) paint(c, f, s, '#a8ad6a');
  // mown stripes
  const tile = mkCanvas(32, 32);
  const tc = ctx2d(tile); tc.fillStyle = '#7cc24f'; tc.fillRect(0, 0, 32, 16); tc.fillStyle = '#88cc5a'; tc.fillRect(0, 16, 32, 16);
  const stripes = c.createPattern(tile as CanvasImageSource, 'repeat')!;
  for (const f of by(f => f.c === FAIR)) paint(c, f, s, stripes, 'rgba(50,100,40,.5)', 1.5);
  for (const f of by(f => !!f.sand)) paint(c, f, s, '#e8d59c', '#cdb57a', 1.5);
  for (const f of by(f => !!f.wood)) paint(c, f, s, '#55803f');
  // back and front gardens: lawns, patios and paths (roads, water and the houses paint over their edges)
  if (gardens) paintGardens(c, gardens, s);
  // water banks then water
  for (const f of by(f => f.c === WATER)) paint(c, f, s, '#7c8a5a', null, 2.5);
  for (const f of by(f => f.c === WATER)) { if (f.k === 'poly') paint(c, f, s, '#3d93c4'); else { trace(c, f, s, false); c.strokeStyle = '#3d93c4'; c.lineWidth = Math.max(1, (f.w || 3)) * s; c.stroke(); } }
  // roads with pavements
  const roads = by(f => f.c === ROAD && !f.foot), foot = by(f => !!f.foot);
  const drawRoads = (list: Feature[]) => {
    for (const f of list) if (f.k === 'poly') paint(c, f, s, '#6a6f76', '#9d998f', 1.5);
    for (const f of list) if (f.k === 'line' && (f.w || 0) >= 5) paint(c, f, s, '#c4beb1', null, 3.2);
    for (const f of list) if (f.k === 'line') paint(c, f, s, '#585e66');
    c.save(); c.setLineDash([3 * s, 4 * s]);
    for (const f of list) if (f.k === 'line' && (f.w || 0) >= 8) { trace(c, f, s, false); c.strokeStyle = 'rgba(245,240,225,.7)'; c.lineWidth = 0.3 * s; c.stroke(); }
    c.restore();
  };
  drawRoads(roads.filter(f => !f.bridge));
  for (const f of foot.filter(f => !f.bridge)) paint(c, f, s, '#d9c69a');
  for (const f of roads.filter(f => f.bridge)) if (f.k === 'line') paint(c, f, s, '#8a8478', null, 2.4);
  drawRoads(roads.filter(f => f.bridge));
  for (const f of foot.filter(f => f.bridge)) paint(c, f, s, '#d9c69a');
  // zebra crossings: white bars across the road
  c.fillStyle = 'rgba(248,246,238,.95)';
  for (const z of zebras) {
    c.setTransform(1, 0, 0, 1, z.x * s, z.y * s); c.rotate(z.ang);
    for (let v = -z.w / 2 + 0.3; v < z.w / 2 - 0.3; v += 1.0) c.fillRect(-1.6 * s, v * s, 3.2 * s, 0.5 * s);
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
  // street names painted along the roads, like a street map
  paintNames(c, F, s);
  // railways: ballast and two rails
  for (const f of by(f => f.c === RAIL)) paint(c, f, s, '#a49c8c');
  for (const f of by(f => f.c === RAIL)) { trace(c, f, s, false); c.strokeStyle = '#5b5650'; c.lineWidth = 1.9 * s; c.stroke(); }
  for (const f of by(f => f.c === RAIL)) { trace(c, f, s, false); c.strokeStyle = '#a49c8c'; c.lineWidth = 1.2 * s; c.stroke(); }
  // hedges, walls and fences (the 3D ones stand on top; this shows on the mini-map)
  for (const f of by(f => f.c === BARRIER)) { trace(c, f, s, false); c.strokeStyle = f.bk === HEDGE ? '#3d6a32' : f.bk === WALL ? '#9e8f7c' : '#7a5c3e'; c.lineWidth = (f.bk === HEDGE ? 1.3 : f.bk === WALL ? 0.5 : 0.35) * s; c.stroke(); }
  // greens and tees
  holes.forEach(h => {
    c.fillStyle = '#6fb84a'; c.beginPath(); c.arc(h.cup.x * s, h.cup.y * s, (GREEN_R + 2.5) * s, 0, 7); c.fill();
    c.fillStyle = '#9fe274'; c.beginPath(); c.arc(h.cup.x * s, h.cup.y * s, GREEN_R * s, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 2;
    for (let k = 3; k < GREEN_R; k += 3) { c.beginPath(); c.arc(h.cup.x * s, h.cup.y * s, k * s, 0, 7); c.stroke(); }
    c.fillStyle = '#9fe274'; c.strokeStyle = '#5c9e3c'; c.lineWidth = 2;
    c.beginPath(); c.rect((h.tee.x - 4) * s, (h.tee.y - 3) * s, 8 * s, 6 * s); c.fill(); c.stroke();
    // read the green: little chevrons pointing downhill, longer where it's steeper
    if (terrain) {
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = Math.max(1.5, 0.32 * s); c.lineCap = 'round';
      for (let gy = -GREEN_R + 2; gy <= GREEN_R - 2; gy += 4) for (let gx = -GREEN_R + 2; gx <= GREEN_R - 2; gx += 4) {
        if (gx * gx + gy * gy > (GREEN_R - 1.5) ** 2) continue;
        const x = h.cup.x + gx, y = h.cup.y + gy;
        const sx = (terrain(x + 1, y) - terrain(x - 1, y)) / 2, sy = (terrain(x, y + 1) - terrain(x, y - 1)) / 2, sl = Math.hypot(sx, sy);
        if (sl < 0.004) continue;
        const L = Math.min(2.4, 0.9 + sl * 50), ux = -sx / sl, uy = -sy / sl, px = -uy, py = ux;
        const tx = (x + ux * L / 2) * s, ty = (y + uy * L / 2) * s;
        c.beginPath(); c.moveTo((x - ux * L / 2) * s, (y - uy * L / 2) * s); c.lineTo(tx, ty);
        c.moveTo(tx - (ux * 0.8 - px * 0.6) * s, ty - (uy * 0.8 - py * 0.6) * s); c.lineTo(tx, ty); c.lineTo(tx - (ux * 0.8 + px * 0.6) * s, ty - (uy * 0.8 + py * 0.6) * s);
        c.stroke();
      }
    }
  });
  // building plots (hidden under the houses, but keeps edges tidy)
  for (const f of by(f => f.c === BLD)) paint(c, f, s, '#b9b2a4', '#9a937f', 1);
  return cvs;
}

/** Street names along the roads, and park and water names across them. */
function paintNames(c: CanvasRenderingContext2D, F: Feature[], s: number) {
  const H = 4;   // letter height, metres
  c.save(); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `700 ${H * s}px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif`;
  for (const l of streetLabels(F, H * 0.62, 150, 6)) {
    c.setTransform(1, 0, 0, 1, l.x * s, l.y * s); c.rotate(l.ang);
    c.fillStyle = 'rgba(245,240,226,.82)'; c.fillText(l.name, 0, 0);
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
  // parks, greens and water: big faint letters in the middle, when the name fits
  for (const f of F) {
    if (!f.name || f.k !== 'poly' || (f.c !== FAIR && f.c !== WATER)) continue;
    const [x0, y0, x1, y1] = f.bb, w = x1 - x0, h = y1 - y0;
    const th = Math.min(9, h * 0.22); if (th < 3) continue;
    c.font = `800 ${th * s}px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif`;
    if (c.measureText(f.name).width > w * 0.85 * s) continue;
    c.fillStyle = f.c === WATER ? 'rgba(220,240,255,.55)' : 'rgba(30,70,25,.38)';
    c.fillText(f.name, (x0 + w / 2) * s, (y0 + h / 2) * s);
  }
  c.restore();
}
