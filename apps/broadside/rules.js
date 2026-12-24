// Broadside: board rules. 10x10, five ships, no touching rule (ships may touch, like the paper game).
import { TYPES, TYPE } from './ships.js';

export const N = 10;
export const COLS = 'ABCDEFGHIJ';
export const cellName = (x, y) => COLS[x] + (y + 1);

export function shipCells(s) {
  const out = [];
  for (let i = 0; i < TYPE[s.type].len; i++) out.push(s.dir === 'h' ? [s.x + i, s.y] : [s.x, s.y + i]);
  return out;
}

export class Board {
  constructor() { this.ships = []; this.shots = new Set(); }
  static random(rng = Math.random) {
    const b = new Board();
    for (const t of TYPES) {
      for (let tries = 0; tries < 500; tries++) {
        const dir = rng() < 0.5 ? 'h' : 'v';
        const s = { type: t.id, dir, x: Math.floor(rng() * N), y: Math.floor(rng() * N), hits: [] };
        if (b.fits(s)) { b.ships.push(s); break; }
      }
    }
    return b;
  }
  static from(json) { const b = new Board(); b.ships = json.ships.map(s => ({ ...s, hits: [...(s.hits || [])] })); return b; }
  // Full state for saving a battle in progress, including every square already shot.
  state() { return { ships: this.ships.map(s => ({ ...s, hits: [...s.hits] })), shots: [...this.shots], repaired: [...(this._repaired || [])] }; }
  static fromState(o) { const b = Board.from(o); b.shots = new Set(o.shots); if (o.repaired?.length) b._repaired = new Set(o.repaired); return b; }
  toJSON() { return { ships: this.ships.map(s => ({ type: s.type, dir: s.dir, x: s.x, y: s.y, hits: s.hits })) }; }
  fits(s, ignore = null) {
    for (const [x, y] of shipCells(s)) {
      if (x < 0 || y < 0 || x >= N || y >= N) return false;
      if (this.shipAt(x, y, ignore)) return false;
    }
    return true;
  }
  shipAt(x, y, ignore = null) {
    for (const s of this.ships) { if (s === ignore) continue; for (const [cx, cy] of shipCells(s)) if (cx === x && cy === y) return s; }
    return null;
  }
  isSunk(s) { return s.hits.length >= TYPE[s.type].len; }
  afloat() { return this.ships.filter(s => !this.isSunk(s)); }
  allSunk() { return this.ships.every(s => this.isSunk(s)); }
  // Resolve incoming shots. Returns one result per cell.
  // `special` changes how some ship specials land: a torpedo passes over squares already
  // shot and stops at the first ship it hits; a rangefinder miss reports how far the nearest ship is.
  resolve(cells, special = null) {
    const out = [];
    for (const [x, y] of cells) {
      const k = x + ',' + y;
      if (this.shots.has(k) && !this._repaired?.has(k)) { if (special !== 'torp') out.push({ x, y, hit: false, again: true }); continue; }
      this.shots.add(k); this._repaired?.delete(k);
      const s = this.shipAt(x, y);
      if (!s) {
        const near = this.ships.some(ship => !this.isSunk(ship) && shipCells(ship).some(([cx, cy]) => Math.abs(cx - x) <= 1 && Math.abs(cy - y) <= 1));
        const r = near ? { x, y, hit: false, near: true } : { x, y, hit: false };
        if (special === 'range') r.range = this.rangeTo(x, y);
        out.push(r);
        continue;
      }
      if (!s.hits.includes(k)) s.hits.push(k);
      const r = { x, y, hit: true, type: s.type };
      if (this.isSunk(s)) r.sunk = { type: s.type, x: s.x, y: s.y, dir: s.dir };
      out.push(r);
      if (special === 'torp') break;
    }
    return { results: out, lost: this.allSunk() };
  }
  // Squares (across plus down) to the nearest undamaged part of a ship still afloat: 1 to 3, or 9 for further.
  rangeTo(x, y) {
    let d = 9;
    for (const s of this.afloat()) for (const [cx, cy] of shipCells(s)) if (!s.hits.includes(cx + ',' + cy)) d = Math.min(d, Math.abs(cx - x) + Math.abs(cy - y));
    return d <= 3 ? d : 9;
  }
  // Barnacle's power: mend the most recent hit on a ship that is still afloat.
  repair() {
    const s = this.afloat().filter(s => s.hits.length).sort((a, b) => b.hits.length - a.hits.length)[0];
    if (!s) return null;
    const k = s.hits.pop();
    (this._repaired ||= new Set()).add(k);
    const [x, y] = k.split(',').map(Number);
    return { x, y, type: s.type };
  }
  anyShipIn(cx, cy) {
    for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) if (x >= 0 && y >= 0 && x < N && y < N && this.shipAt(x, y)) return true;
    return false;
  }
}

// What one side knows about the other's waters.
// 0 unknown, 1 miss, 2 hit, 3 sunk, 4 clear (sonar)
export class View {
  constructor() { this.m = Array.from({ length: N }, () => Array(N).fill(0)); this.hitTypes = Array.from({ length: N }, () => Array(N).fill(null)); this.sunk = []; this.contacts = []; this.fx = []; this.range = Array.from({ length: N }, () => Array(N).fill(0)); }
  get(x, y) { return this.m[y][x]; }
  canShoot(x, y) { const v = this.m[y][x]; return v === 0 || v === 4; }
  apply(results) {
    for (const r of results) {
      if (r.again) continue;
      this.m[r.y][r.x] = r.hit ? 2 : 1;
      this.hitTypes[r.y][r.x] = r.hit ? r.type || this.hitTypes[r.y][r.x] : null;
      if (r.range) this.range[r.y][r.x] = r.range;
      if (r.sunk) { this.sunk.push(r.sunk); for (const [x, y] of shipCells(r.sunk)) this.m[y][x] = 3; }
    }
  }
  damageByType() {
    const damage = {};
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const type = this.hitTypes[y][x];
      if (this.m[y][x] === 2 && type) (damage[type] ||= []).push([x, y]);
    }
    return damage;
  }
  ping(cx, cy, any) {
    if (any) this.contacts.push([cx, cy]);
    else for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) if (x >= 0 && y >= 0 && x < N && y < N && this.m[y][x] === 0) this.m[y][x] = 4;
  }
  state() { return { m: this.m, hitTypes: this.hitTypes, sunk: this.sunk, contacts: this.contacts, range: this.range }; }
  static fromState(o) { const v = new View(); Object.assign(v, JSON.parse(JSON.stringify(o))); return v; }
  unhit(x, y) { if (this.m[y][x] === 2) { this.m[y][x] = 0; this.hitTypes[y][x] = null; } }
  unknownLeft() { let n = 0; for (const r of this.m) for (const v of r) if (v === 0 || v === 4) n++; return n; }
}

export function plus(cx, cy) { return [[cx, cy], [cx - 1, cy], [cx + 1, cy], [cx, cy - 1], [cx, cy + 1]].filter(([x, y]) => x >= 0 && y >= 0 && x < N && y < N); }

// Each ship's special shot. It recharges over the owner's own turns and is lost when that ship sinks.
export const SPECIALS = {
  carrier: { id: 'air', name: 'AIR STRIKE', recharge: 4, hint: 'HITS 3 IN A LINE', turn: 2 },
  battleship: { id: 'range', name: 'RANGEFINDER', recharge: 3, hint: 'A MISS SHOWS HOW CLOSE' },
  cruiser: { id: 'twin', name: 'TWIN GUNS', recharge: 3, hint: 'HITS 2 SIDE BY SIDE', turn: 4 },
  submarine: { id: 'torp', name: 'TORPEDO', recharge: 4, hint: 'RUNS 5 TILL IT HITS', turn: 4 },
  interceptor: { id: 'chase', name: 'CHASE', recharge: 3, hint: 'HIT AND FIRE AGAIN' },
};
export const SPECIAL_BY_ID = Object.fromEntries(Object.values(SPECIALS).map(s => [s.id, s]));
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const onBoard = ([x, y]) => x >= 0 && y >= 0 && x < N && y < N;
// The squares a special covers from (x, y) facing dir (0 right, 1 down, 2 left, 3 up).
export function specialCells(id, x, y, dir = 0) {
  const [dx, dy] = DIRS[dir % 4];
  if (id === 'air') return [[x - dx, y - dy], [x, y], [x + dx, y + dy]].filter(onBoard);
  if (id === 'twin') return [[x, y], [x + dx, y + dy]].filter(onBoard);
  if (id === 'torp') return [0, 1, 2, 3, 4].map(i => [x + dx * i, y + dy * i]).filter(onBoard);
  return [[x, y]];
}
