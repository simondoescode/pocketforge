// 3D ball physics: flight, bounces off ground / roofs / walls / chimneys, trees, rolling with v1's surface feel.
import { SIZE, HEDGE, ROUGH, FAIR, ROAD, HEAVY, WATER, GREEN, GREEN_R, CUP_R, WATER_LEVEL, Ground, groundAt, terrainAt, slopeAt, TreeGrid, hash2, clamp } from './map';
import { BAND } from './course';

export const GRAV = 9.81;
export const WIND_K = 0.32;   // m/s^2 of push per m/s of wind
// rolling deceleration (m/s^2) per surface, as v1
export const DECEL: Record<number, number> = { [ROUGH]: 6.5, [FAIR]: 3.2, [ROAD]: 3.0, [HEAVY]: 16, [GREEN]: 3.6 };
// bounce: vertical restitution and horizontal speed kept, per surface
const REST: Record<number, number> = { [ROUGH]: .22, [FAIR]: .32, [ROAD]: .5, [HEAVY]: .08, [GREEN]: .26 };
const KEEP: Record<number, number> = { [ROUGH]: .55, [FAIR]: .72, [ROAD]: .86, [HEAVY]: .3, [GREEN]: .68 };

export interface Club { name: string; air: boolean; min: number; max: number; angle: number; land: number; vmax: number }
export const CLUBS: Club[] = [
  { name: 'Driver', air: true, min: 20, max: 180, angle: 21, land: .42, vmax: 0 },
  { name: 'Wedge', air: true, min: 4, max: 68, angle: 50, land: .36, vmax: 0 },
  { name: 'Putter', air: false, min: 0, max: 0, angle: 0, land: 1, vmax: 18 },
];
export const PUNCH: Club = { name: 'Punch', air: true, min: 4, max: 52, angle: 12, land: .5, vmax: 0 };

export interface PWorld {
  cls: Uint8Array; hb: Float32Array; bid: Int32Array; ground: Ground; trees: TreeGrid;
  zone: Uint8Array | null; cup: { x: number; y: number }; cups: { x: number; y: number }[];
  /** the course's hidden cup (an unmarked hole by a landmark), live while playing the normal holes */
  secret?: { x: number; y: number } | null;
  /** wind in m/s on the map (x east, y south); wet 0..1 (rain), snow 0..1 */
  wind: { x: number; y: number }; wet: number; snow: number;
  /** hedges, walls, fences: top height (absolute) and kind per 1 m cell */
  bh: Float32Array; bk: Uint8Array;
}
export interface Ball {
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  mode: 'air' | 'roll' | 'rest'; impacts: number; spin: number; land: number; wedge: boolean;
  flatHits: number; t: number; shot: number; treeHits: Set<number>; firstLand: { x: number; y: number } | null; inHedge?: boolean;
}
export type Outcome = null | 'holed' | 'secret' | 'water' | 'flatroof' | 'offboard' | 'stuck';
export interface Ev { k: 'ground' | 'roof' | 'wall' | 'tree' | 'trunk' | 'water' | 'holed' | 'hedge'; x: number; y: number; z: number; s?: number }

const idx = (x: number, y: number) => (y | 0) * SIZE + (x | 0);
const inBoard = (x: number, y: number) => x >= 0 && y >= 0 && x < SIZE && y < SIZE;

export function surfAt(w: PWorld, x: number, y: number) {
  if (!inBoard(x, y)) return -1;
  const c = w.cls[idx(x, y)];
  if (c >= 0 && c <= ROAD) for (const h of w.cups) { const dx = x - h.x, dy = y - h.y; if (dx * dx + dy * dy < GREEN_R * GREEN_R) return GREEN; }
  return c;
}
/** Surface the ball plays from: the half-shade band counts as rough. */
export function lieAt(w: PWorld, x: number, y: number) {
  const s = surfAt(w, x, y);
  if (inBoard(x, y) && w.bk[idx(x, y)] === HEDGE) return HEAVY;   // in the hedge
  if (w.zone && inBoard(x, y)) {
    const z = w.zone[idx(x, y)];
    if (z > 0 && z <= BAND && (s === FAIR || s === ROAD || s === GREEN)) return ROUGH;
  }
  return s;
}
export function zoneAt(w: PWorld, x: number, y: number) { return !inBoard(x, y) || !w.zone ? 255 : w.zone[idx(x, y)]; }
export const bldH = (w: PWorld, x: number, y: number) => inBoard(x, y) ? w.hb[idx(x, y)] : 0;
/** Is there a building at (x,y) that reaches above height z? */
const wallAt = (w: PWorld, x: number, y: number, z: number) => { const t = bldH(w, x, y); return t > 0 && t > z; };
const barrierAt = (w: PWorld, x: number, y: number, z: number) => inBoard(x, y) && w.bk[idx(x, y)] > HEDGE && w.bh[idx(x, y)] > z;

export function newBall(x: number, y: number, z: number): Ball {
  return { x, y, z, vx: 0, vy: 0, vz: 0, mode: 'rest', impacts: 0, spin: 0, land: 1, wedge: false, flatHits: 0, t: 0, shot: 0, treeHits: new Set(), firstLand: null };
}

export function carryFor(club: Club, power: number, lie: number) {
  const k = lie === HEAVY ? 0.6 : lie === ROUGH ? 0.85 : 1;
  return (club.min + (club.max - club.min) * power) * k;
}

/** Launch the ball: dir is a unit vector on the map. */
export function launch(b: Ball, club: Club, power: number, dx: number, dy: number, lie: number, shot: number) {
  b.shot = shot; b.impacts = 0; b.spin = 0; b.flatHits = 0; b.t = 0; b.treeHits = new Set(); b.firstLand = null; b.inHedge = false;
  b.wedge = club !== CLUBS[0]; b.land = club.land;
  if (club.air) {
    const carry = carryFor(club, power, lie), th = club.angle * Math.PI / 180;
    const v = Math.sqrt(GRAV * carry / Math.sin(2 * th));
    b.vx = dx * v * Math.cos(th); b.vy = dy * v * Math.cos(th); b.vz = v * Math.sin(th);
    b.mode = 'air';
  } else {
    const k = lie === HEAVY ? 0.55 : 1;
    b.vx = dx * club.vmax * power * k; b.vy = dy * club.vmax * power * k; b.vz = 0; b.mode = 'roll';
  }
}

function roofNormal(w: PWorld, x: number, y: number): [number, number, number] {
  const gx = x | 0, gy = y | 0, id = w.bid[gy * SIZE + gx], h0 = w.hb[gy * SIZE + gx];
  const get = (ix: number, iy: number) => (ix < 0 || iy < 0 || ix >= SIZE || iy >= SIZE || w.bid[iy * SIZE + ix] !== id) ? h0 : w.hb[iy * SIZE + ix];
  let ddx = (get(gx + 1, gy) - get(gx - 1, gy)) / 2, ddy = (get(gx, gy + 1) - get(gx, gy - 1)) / 2;
  // ignore steps caused by chimneys
  if (Math.abs(ddx) > 1.2) ddx = 0; if (Math.abs(ddy) > 1.2) ddy = 0;
  const L = Math.hypot(ddx, 1, ddy);
  return [-ddx / L, 1 / L, -ddy / L];
}

/**
 * Advance the ball by dt seconds (sub-stepped). Returns an outcome when the shot ends in something special.
 * `evs` collects contact events (for the trajectory preview, sounds and effects).
 */
export function stepBall(w: PWorld, b: Ball, dt: number, evs?: Ev[]): Outcome {
  const H = 1 / 240;
  let left = dt;
  while (left > 1e-6 && b.mode !== 'rest') {
    const h = Math.min(H, left); left -= h; b.t += h;
    const r = b.mode === 'air' ? airStep(w, b, h, evs) : rollStep(w, b, h, evs);
    if (r) return r;
    if (b.t > 30) { b.mode = 'rest'; b.vx = b.vy = b.vz = 0; }
  }
  return null;
}

function airStep(w: PWorld, b: Ball, h: number, evs?: Ev[]): Outcome {
  b.vz -= GRAV * h;
  // wind pushes harder higher up
  if (w.wind.x || w.wind.y) { const k = WIND_K * (0.55 + Math.min(Math.max(b.z, 0), 25) / 25 * 0.45) * h; b.vx += w.wind.x * k; b.vy += w.wind.y * k; }
  const px = b.x, py = b.y, pz = b.z;
  let nx = px + b.vx * h, ny = py + b.vy * h, nz = pz + b.vz * h;
  if (!inBoard(nx, ny)) {
    if (nz < 0) { b.x = clamp(nx, 0, SIZE - .01); b.y = clamp(ny, 0, SIZE - .01); b.z = 0; b.mode = 'rest'; return 'offboard'; }
    b.x = nx; b.y = ny; b.z = nz; return null;
  }
  // trees
  for (const ti of w.trees.near(nx, ny)) {
    const t = w.trees.trees[ti];
    const gz = t.gz || 0, dx = nx - t.x, dy = ny - t.y, dz = nz - t.cy - gz, R = t.r * 0.85;
    if (dx * dx + dy * dy + dz * dz < R * R && !b.treeHits.has(ti)) {
      b.treeHits.add(ti);
      const r = hash2(ti, b.shot), sp = Math.hypot(b.vx, b.vy);
      if (r < 0.3) { b.vx *= -0.25; b.vy *= -0.25; }          // knocked back
      else {
        const a = (hash2(ti + 7, b.shot) - 0.5) * 1.6, k = 0.28 + r * 0.25, c = Math.cos(a), s = Math.sin(a);
        const vx = (b.vx * c - b.vy * s) * k, vy = (b.vx * s + b.vy * c) * k; b.vx = vx; b.vy = vy;
      }
      b.vz = Math.min(b.vz, 0) * 0.3;
      evs?.push({ k: 'tree', x: nx, y: ny, z: nz, s: sp });
    }
    if (nz < t.trunk + gz + 0.3 && dx * dx + dy * dy < 0.35 * 0.35) {
      const L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, vn = b.vx * ux + b.vy * uy;
      if (vn < 0) { b.vx -= 1.5 * vn * ux; b.vy -= 1.5 * vn * uy; evs?.push({ k: 'trunk', x: nx, y: ny, z: nz }); }
      nx = px; ny = py;
    }
  }
  // hedges soak the ball up; walls and fences bounce it back
  const bi = idx(nx, ny), bkind = w.bk[bi];
  if (bkind && nz < w.bh[bi]) {
    if (bkind === HEDGE) {
      if (!b.inHedge) {
        b.inHedge = true;
        const a = (hash2(bi, b.shot) - 0.5) * 1.2, k = 0.22, c = Math.cos(a), sn = Math.sin(a);
        const vx = (b.vx * c - b.vy * sn) * k, vy = (b.vx * sn + b.vy * c) * k; b.vx = vx; b.vy = vy; b.vz = Math.min(b.vz, 0) * 0.3;
        evs?.push({ k: 'hedge', x: nx, y: ny, z: nz });
      }
    } else if (pz >= w.bh[bi] - 0.25) {
      // clipped the top of a wall: pops up and carries on
      b.vz = Math.abs(b.vz) * 0.35; b.vx *= 0.7; b.vy *= 0.7; b.x = nx; b.y = ny; b.z = w.bh[bi] + 0.02;
      evs?.push({ k: 'wall', x: nx, y: ny, z: nz }); return null;
    } else {
      const hx = barrierAt(w, nx, py, pz), hy = barrierAt(w, px, ny, pz);
      if (hx) b.vx *= -0.4; if (hy) b.vy *= -0.4;
      if (!hx && !hy) { b.vx *= -0.4; b.vy *= -0.4; }
      b.vz *= 0.8;
      evs?.push({ k: 'wall', x: nx, y: ny, z: nz });
      return null;
    }
  } else if (!bkind) b.inHedge = false;
  // buildings: roofs and walls
  const top = w.hb[idx(nx, ny)];
  if (top > 0 && nz < top) {
    const ptop = bldH(w, px, py);
    if (pz >= top - 0.35 && !(ptop > 0 && ptop > pz && w.bid[idx(px, py)] !== w.bid[idx(nx, ny)])) {
      // landed on a roof
      const n = roofNormal(w, nx, ny);
      const flat = n[1] > 0.985;
      const vn = b.vx * n[0] + b.vz * n[1] + b.vy * n[2];
      if (vn < 0) {
        const e = flat ? 0.3 : 0.42, f = flat ? 0.55 : 0.8;
        let tx = b.vx - vn * n[0], tz = b.vz - vn * n[1], ty = b.vy - vn * n[2];
        tx *= f; ty *= f; tz *= f;
        let out = -vn * e;
        if (!flat && out < 1.4) out = 1.4;   // keep hopping down a slope
        b.vx = tx + out * n[0]; b.vz = tz + out * n[1]; b.vy = ty + out * n[2];
      }
      b.x = nx; b.y = ny; b.z = top + 0.02;
      if (b.impacts === 0) b.firstLand = { x: nx, y: ny };
      b.impacts++;
      evs?.push({ k: 'roof', x: nx, y: ny, z: top, s: flat ? 1 : 0 });
      if (flat) {
        b.flatHits++;
        if (b.flatHits >= 2 || Math.abs(b.vz) < 2.2) { b.mode = 'rest'; b.vx = b.vy = b.vz = 0; return 'flatroof'; }
      }
      return null;
    }
    // hit a wall or chimney side
    const hx = wallAt(w, nx, py, pz), hy = wallAt(w, px, ny, pz);
    if (hx) b.vx *= -0.45; if (hy) b.vy *= -0.45;
    if (!hx && !hy) { b.vx *= -0.45; b.vy *= -0.45; }
    b.vz *= 0.8;
    evs?.push({ k: 'wall', x: nx, y: ny, z: nz });
    return null;
  }
  // ground
  const g = groundAt(w.ground, nx, ny), c = w.cls[idx(nx, ny)];
  const floor = c === WATER ? terrainAt(w.ground, nx, ny) - WATER_LEVEL : g;
  if (nz <= floor) {
    if (b.impacts === 0) b.firstLand = { x: nx, y: ny };
    if (c === WATER) { b.x = nx; b.y = ny; b.z = floor; b.mode = 'rest'; evs?.push({ k: 'water', x: nx, y: ny, z: floor }); return 'water'; }
    // into the cup on the full
    if (Math.hypot(nx - w.cup.x, ny - w.cup.y) < CUP_R * 1.4 && b.impacts < 3) { b.x = w.cup.x; b.y = w.cup.y; b.z = g; b.mode = 'rest'; evs?.push({ k: 'holed', x: nx, y: ny, z: g }); return 'holed'; }
    const s = lieAt(w, nx, ny), sf = s < 0 ? ROUGH : s;
    let keep = (KEEP[sf] ?? .6) * (1 - 0.15 * w.wet - 0.3 * w.snow);
    if (b.impacts === 0) {
      keep *= b.land;
      if (b.spin) keep = b.wedge ? -0.3 : 0.1;
    } else if (b.spin && b.impacts === 1 && b.wedge) keep = Math.min(keep, 0.5);
    // bounce off the slope: keep part of the along-ground speed, return part of the into-ground speed
    const [sx, sy] = slopeAt(w.ground, nx, ny), nl = Math.hypot(sx, sy, 1), n0 = -sx / nl, n1 = -sy / nl, n2 = 1 / nl;
    const vn = b.vx * n0 + b.vy * n1 + b.vz * n2;
    const tx = b.vx - vn * n0, ty = b.vy - vn * n1, tz = b.vz - vn * n2, out = -Math.min(vn, 0) * (REST[sf] ?? .2);
    b.vx = tx * keep + out * n0; b.vy = ty * keep + out * n1; b.vz = tz * keep + out * n2;
    b.impacts++;
    b.x = nx; b.y = ny; b.z = g;
    evs?.push({ k: 'ground', x: nx, y: ny, z: g, s: sf });
    if (out < 1.3) { b.vz = 0; b.mode = 'roll'; }
    return null;
  }
  b.x = nx; b.y = ny; b.z = nz;
  return null;
}

function rollStep(w: PWorld, b: Ball, h: number, evs?: Ev[]): Outcome {
  let sp = Math.hypot(b.vx, b.vy);
  const roofHere = w.hb[idx(b.x, b.y)] > 0;
  // hills: a rolling ball is pulled downhill (5/7 g sin for a rolling sphere)
  const [gx, gy] = roofHere ? [0, 0] : slopeAt(w.ground, b.x, b.y);
  const ax = -GRAV * 0.71 * gx, ay = -GRAV * 0.71 * gy, as = Math.hypot(ax, ay);
  const hold = (roofHere ? 9 : (DECEL[lieAt(w, b.x, b.y)] ?? 6)) * (1 + 0.35 * w.wet + 0.8 * w.snow);
  if (sp < 0.12 && as < hold) { b.vx = b.vy = 0; b.mode = 'rest'; return null; }
  b.vx += ax * h; b.vy += ay * h; sp = Math.hypot(b.vx, b.vy);
  // gentle pull toward the cup when close and slow (v1)
  const cx = w.cup.x - b.x, cy = w.cup.y - b.y, dc = Math.hypot(cx, cy);
  if (dc < 3 && dc > 0.01 && sp < 4) { b.vx += cx / dc * 2 * h; b.vy += cy / dc * 2 * h; }
  const nx = b.x + b.vx * h, ny = b.y + b.vy * h;
  if (!inBoard(nx, ny)) { b.x = clamp(nx, 0, SIZE - .01); b.y = clamp(ny, 0, SIZE - .01); b.mode = 'rest'; return 'offboard'; }
  // walls and fences bounce; a hedge stops a rolling ball dead
  const bk2 = w.bk[idx(nx, ny)];
  if (bk2 && w.bh[idx(nx, ny)] > b.z + 0.05) {
    if (bk2 === HEDGE) { b.vx = b.vy = 0; b.mode = 'rest'; evs?.push({ k: 'hedge', x: nx, y: ny, z: b.z }); return null; }
    const hx = barrierAt(w, nx, b.y, b.z + .05), hy = barrierAt(w, b.x, ny, b.z + .05);
    if (hx) b.vx *= -0.5; if (hy) b.vy *= -0.5;
    if (!hx && !hy) { b.vx *= -0.5; b.vy *= -0.5; }
    evs?.push({ k: 'wall', x: nx, y: ny, z: b.z });
    return null;
  }
  // walls (anything with a building) bounce like v1
  if (wallAt(w, nx, ny, b.z + 0.05)) {
    const hx = wallAt(w, nx, b.y, b.z + .05), hy = wallAt(w, b.x, ny, b.z + .05);
    if (hx) b.vx *= -0.55; if (hy) b.vy *= -0.55;
    if (!hx && !hy) { b.vx *= -0.55; b.vy *= -0.55; }
    evs?.push({ k: 'wall', x: nx, y: ny, z: b.z });
    return null;
  }
  for (const ti of w.trees.near(nx, ny)) {
    const t = w.trees.trees[ti], dx = nx - t.x, dy = ny - t.y;
    if (dx * dx + dy * dy < 0.35 * 0.35) {
      const L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, vn = b.vx * ux + b.vy * uy;
      if (vn < 0) { b.vx -= 1.55 * vn * ux; b.vy -= 1.55 * vn * uy; evs?.push({ k: 'trunk', x: nx, y: ny, z: b.z }); return null; }
    }
  }
  b.x = nx; b.y = ny;
  const c = w.cls[idx(nx, ny)];
  // rolling on a flat roof stays on it; otherwise follow the ground (and drop off roof edges)
  if (w.hb[idx(nx, ny)] > 0) b.z = w.hb[idx(nx, ny)];
  else {
    const g = groundAt(w.ground, nx, ny);
    if (b.z > g + 0.6) { b.mode = 'air'; b.vz = 0; return null; }
    b.z = g;
  }
  if (c === WATER && w.hb[idx(nx, ny)] === 0) { b.mode = 'rest'; evs?.push({ k: 'water', x: nx, y: ny, z: b.z }); return 'water'; }
  sp = Math.hypot(b.vx, b.vy);
  if (dc < CUP_R && sp < 4.5) { b.x = w.cup.x; b.y = w.cup.y; b.mode = 'rest'; evs?.push({ k: 'holed', x: b.x, y: b.y, z: b.z }); return 'holed'; }
  if (w.secret && sp < 4.5 && Math.hypot(nx - w.secret.x, ny - w.secret.y) < CUP_R) { b.x = w.secret.x; b.y = w.secret.y; b.mode = 'rest'; return 'secret'; }
  const onRoof = w.hb[idx(nx, ny)] > 0;
  const a = (onRoof ? 9 : (DECEL[lieAt(w, nx, ny)] ?? 6)) * (1 + 0.35 * w.wet + 0.8 * w.snow);
  const ns = Math.max(0, sp - a * h);
  if (sp > 0) { b.vx *= ns / sp; b.vy *= ns / sp; }
  if (ns < 0.12 && as < hold) { b.vx = b.vy = 0; b.mode = 'rest'; if (onRoof) return 'flatroof'; }
  return null;
}

/** Simulate a whole shot from a copy of the ball. */
export function simulate(w: PWorld, b0: Ball, maxT = 20, sample = 1 / 30) {
  const b: Ball = { ...b0, treeHits: new Set(b0.treeHits) };
  const pts: [number, number, number][] = [[b.x, b.y, b.z]], evs: Ev[] = [];
  let out: Outcome = null, t = 0;
  while (b.mode !== 'rest' && t < maxT) {
    out = stepBall(w, b, sample, evs); t += sample;
    pts.push([b.x, b.y, b.z]);
    if (out) break;
  }
  return { pts, evs, out, end: b };
}

/** Nearest in-play, dry, building-free point to (x,y) — where a penalty drop goes. */
export function nearestInPlay(w: PWorld, x: number, y: number): { x: number; y: number } {
  const ok = (px: number, py: number) => {
    if (px < 1 || py < 1 || px >= SIZE - 1 || py >= SIZE - 1) return false;
    const i = idx(px, py);
    if (w.hb[i] > 0 || w.bk[i] || w.cls[i] === WATER || (w.zone && w.zone[i] !== 0)) return false;
    // keep a metre away from walls and water
    for (const [dx, dy] of [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) { const j = idx(px + dx, py + dy); if (w.hb[j] > 0 || w.bk[j] || w.cls[j] === WATER) return false; }
    return true;
  };
  const cx = clamp(x, 1, SIZE - 2), cy = clamp(y, 1, SIZE - 2);
  if (ok(cx, cy)) return { x: cx, y: cy };
  for (let r = 1; r < 400; r += 1) {
    const n = Math.max(8, Math.round(r * 6.3));
    let best: { x: number; y: number } | null = null, bd = 1e9;
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2, px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
      if (ok(px, py)) { const d = Math.hypot(px - w.cup.x, py - w.cup.y); if (d < bd) { bd = d; best = { x: px, y: py }; } }
    }
    if (best) return best;
  }
  return { x: cx, y: cy };
}

/** Is the ball resting hard against a building it can't get over (a wall taller than a chip clears from this close)? */
export function againstWall(w: PWorld, x: number, y: number, z: number) {
  for (let dy = -2.5; dy <= 2.5; dy += 0.5) for (let dx = -2.5; dx <= 2.5; dx += 0.5) {
    if (dx * dx + dy * dy > 6.25 || !inBoard(x + dx, y + dy)) continue;
    if (bldH(w, x + dx, y + dy) > z + 2.5) return true;
  }
  return false;
}
/**
 * Free relief from a wall: the nearest in-play (or rough) spot at least 5 m clear of buildings and walls,
 * not nearer the hole than the ball is now. Null when there's nowhere within 60 m.
 */
export function reliefSpot(w: PWorld, x: number, y: number): { x: number; y: number } | null {
  const d0 = Math.hypot(x - w.cup.x, y - w.cup.y);
  const clear = (px: number, py: number) => {
    if (px < 6 || py < 6 || px >= SIZE - 6 || py >= SIZE - 6) return false;
    const i = idx(px, py);
    if (w.hb[i] > 0 || w.bk[i] || w.cls[i] === WATER || w.cls[i] === HEAVY || (w.zone && w.zone[i] > BAND)) return false;
    if (Math.hypot(px - w.cup.x, py - w.cup.y) < d0) return false;
    for (let a = 0; a < 12; a++) for (const r of [2.5, 5]) {
      const j = idx(px + Math.cos(a * Math.PI / 6) * r, py + Math.sin(a * Math.PI / 6) * r);
      if (w.hb[j] > 0 || w.bk[j] || w.cls[j] === WATER) return false;
    }
    return true;
  };
  for (let r = 3; r <= 60; r += 1) {
    const n = Math.max(12, Math.round(r * 6.3));
    let best: { x: number; y: number } | null = null, bz = 1e9;
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (!clear(px, py)) continue;
      // prefer the fairway over the rough at the same distance
      const z = w.zone ? w.zone[idx(px, py)] : 0;
      if (z < bz) { bz = z; best = { x: px, y: py }; }
    }
    if (best) return best;
  }
  return null;
}
