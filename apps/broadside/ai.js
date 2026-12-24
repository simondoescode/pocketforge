// Broadside: computer admirals. Probability heat-map with hunt/target, three levels.
import { N, plus, specialCells } from './rules.js';
import { TYPES } from './ships.js';

export const LEVELS = { cadet: 'CADET', officer: 'OFFICER', admiral: 'ADMIRAL' };

// Remaining enemy ship lengths, from what has been sunk.
function remaining(view) {
  const left = TYPES.map(t => t.len);
  for (const s of view.sunk) { const i = left.indexOf(TYPES.find(t => t.id === s.type).len); if (i >= 0) left.splice(i, 1); }
  return left;
}

export function heat(view) {
  const h = Array.from({ length: N }, () => Array(N).fill(0));
  const lens = remaining(view);
  const open = (x, y) => { const v = view.get(x, y); return v === 0 || v === 2 || v === 4; };
  const hasHit = (() => { for (const r of view.m) if (r.includes(2)) return true; return false; })();
  for (const len of lens) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (const dir of ['h', 'v']) {
    const cells = []; let ok = true, hits = 0;
    for (let i = 0; i < len; i++) {
      const cx = dir === 'h' ? x + i : x, cy = dir === 'v' ? y + i : y;
      if (cx >= N || cy >= N || !open(cx, cy)) { ok = false; break; }
      if (view.get(cx, cy) === 2) hits++;
      cells.push([cx, cy]);
    }
    if (!ok) continue;
    if (hasHit && !hits) continue;
    const w = hasHit ? Math.pow(8, hits) : 1;
    for (const [cx, cy] of cells) if (view.get(cx, cy) !== 2) h[cy][cx] += w * (view.get(cx, cy) === 4 ? 0 : 1);
  }
  // Rangefinder misses: no undamaged ship is closer than the number, and one sits exactly that far away.
  for (let ry = 0; ry < N; ry++) for (let rx = 0; rx < N; rx++) {
    const d = view.range?.[ry]?.[rx];
    if (!d) continue;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dist = Math.abs(x - rx) + Math.abs(y - ry);
      if (dist < Math.min(d, 4)) h[y][x] = 0; else if (dist === d) h[y][x] *= 1.8;
    }
  }
  // contacts from sonar make their area likelier
  for (const [cx, cy] of view.contacts) for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) if (h[y]?.[x]) h[y][x] *= 1.6;
  return h;
}

function best(h, view, filter = () => true) {
  let top = -1, list = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (!view.canShoot(x, y) || !filter(x, y)) continue;
    const v = h[y][x];
    if (v > top) { top = v; list = [[x, y]]; } else if (v === top) list.push([x, y]);
  }
  return list[Math.floor(Math.random() * list.length)] || null;
}
function randomOpen(view, parity) {
  const list = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (view.canShoot(x, y) && (!parity || (x + y) % 2 === 0)) list.push([x, y]);
  return list.length ? list[Math.floor(Math.random() * list.length)] : (parity ? randomOpen(view, false) : null);
}
const hasOpenHit = view => view.m.some(r => r.includes(2));

export function pickShot(view, level) {
  const h = heat(view);
  if (level === 'cadet') {
    if (hasOpenHit(view) && Math.random() < 0.6) return best(h, view);
    return randomOpen(view, false);
  }
  if (level === 'officer') {
    if (hasOpenHit(view)) return best(h, view);
    return Math.random() < 0.5 ? randomOpen(view, true) : best(h, view);
  }
  return best(h, view);
}

// Decide whether and how to use the commander power. Returns null or an action.
export function pickPower(powerId, view, level, myBoard, personality) {
  if (level === 'cadet' && Math.random() < 0.5) return null;
  const h = heat(view);
  if (powerId === 'patch') return myBoard.afloat().some(s => s.hits.length) ? { power: 'patch' } : null;
  if (powerId === 'ping') {
    if (hasOpenHit(view)) return null;
    let top = -1, at = null;
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      let sum = 0, open = 0;
      for (let yy = y - 1; yy <= y + 1; yy++) for (let xx = x - 1; xx <= x + 1; xx++) { sum += h[yy][xx]; if (view.get(xx, yy) === 0) open++; }
      if (open >= 6 && sum > top) { top = sum; at = [x, y]; }
    }
    return at ? { power: 'ping', at } : null;
  }
  if (powerId === 'barrage') {
    let top = -1, at = null;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (!view.canShoot(x, y)) continue;
      const sum = plus(x, y).reduce((a, [px, py]) => a + (view.canShoot(px, py) ? h[py][px] : 0), 0);
      if (sum > top) { top = sum; at = [x, y]; }
    }
    return at ? { power: 'barrage', at } : null;
  }
  if (powerId === 'salvo') {
    const cells = [];
    const tmp = { m: view.m.map(r => [...r]), sunk: view.sunk, contacts: view.contacts, get(x, y) { return this.m[y][x]; }, canShoot(x, y) { const v = this.m[y][x]; return v === 0 || v === 4; } };
    for (let i = 0; i < 3; i++) { const c = pickShot(tmp, level); if (!c) break; cells.push(c); tmp.m[c[1]][c[0]] = 1; }
    return { power: 'salvo', cells };
  }
  return null;
}

// Decide whether to use a ship special this turn. `ready` lists { type, id } for specials that can fire.
// Returns null or { type, id, cells }. Compares each option with the best plain shot.
export function pickSpecial(view, level, ready) {
  if (!ready.length) return null;
  if (Math.random() > { cadet: 0.35, officer: 0.75, admiral: 1 }[level]) return null;
  const h = heat(view), target = hasOpenHit(view);
  let top = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (view.canShoot(x, y)) top = Math.max(top, h[y][x]);
  if (!top) return null;
  let bestOpt = null, bestScore = top * 1.25;
  for (const { type, id } of ready) {
    if (id === 'range' || id === 'chase') {
      // Rangefinder pays off while hunting, Chase while finishing off a ship.
      if ((id === 'range') === target) continue;
      const c = best(h, view);
      if (c && top * 1.4 > bestScore) { bestScore = top * 1.4; bestOpt = { type, id, cells: [c] }; }
      continue;
    }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (let dir = 0; dir < (id === 'air' ? 2 : 4); dir++) {
      const cells = specialCells(id, x, y, dir).filter(([cx, cy]) => view.canShoot(cx, cy));
      if (!cells.length || (id !== 'torp' && !view.canShoot(x, y))) continue;
      // A torpedo stops at its first hit, so squares further along count for less.
      const score = cells.reduce((a, [cx, cy], i) => a + h[cy][cx] * (id === 'torp' ? Math.pow(0.6, i) : 1), 0);
      if (score > bestScore) { bestScore = score; bestOpt = { type, id, cells }; }
    }
  }
  return bestOpt;
}
