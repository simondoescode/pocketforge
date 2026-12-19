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
  resolve(cells) {
    const out = [];
    for (const [x, y] of cells) {
      const k = x + ',' + y;
      if (this.shots.has(k) && !this._repaired?.has(k)) { out.push({ x, y, hit: false, again: true }); continue; }
      this.shots.add(k); this._repaired?.delete(k);
      const s = this.shipAt(x, y);
      if (!s) {
        const near = this.ships.some(ship => !this.isSunk(ship) && shipCells(ship).some(([cx, cy]) => Math.abs(cx - x) <= 1 && Math.abs(cy - y) <= 1));
        out.push(near ? { x, y, hit: false, near: true } : { x, y, hit: false });
        continue;
      }
      if (!s.hits.includes(k)) s.hits.push(k);
      const r = { x, y, hit: true, type: s.type };
      if (this.isSunk(s)) r.sunk = { type: s.type, x: s.x, y: s.y, dir: s.dir };
      out.push(r);
    }
    return { results: out, lost: this.allSunk() };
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
  constructor() { this.m = Array.from({ length: N }, () => Array(N).fill(0)); this.hitTypes = Array.from({ length: N }, () => Array(N).fill(null)); this.sunk = []; this.contacts = []; this.fx = []; }
  get(x, y) { return this.m[y][x]; }
  canShoot(x, y) { const v = this.m[y][x]; return v === 0 || v === 4; }
  apply(results) {
    for (const r of results) {
      if (r.again) continue;
      this.m[r.y][r.x] = r.hit ? 2 : 1;
      this.hitTypes[r.y][r.x] = r.hit ? r.type || this.hitTypes[r.y][r.x] : null;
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
  unhit(x, y) { if (this.m[y][x] === 2) { this.m[y][x] = 0; this.hitTypes[y][x] = null; } }
  unknownLeft() { let n = 0; for (const r of this.m) for (const v of r) if (v === 0 || v === 4) n++; return n; }
}

export function plus(cx, cy) { return [[cx, cy], [cx - 1, cy], [cx + 1, cy], [cx, cy - 1], [cx, cy + 1]].filter(([x, y]) => x >= 0 && y >= 0 && x < N && y < N); }
