// SWARMFALL core. Day: squads secure real buildings. Night: HALO hunts you with drones that each think differently.
// HALO doesn't know where you are: it keeps a suspicion map, sends scouts to check, and only strikes what it has confirmed.
import { World, Building, XY, Role, dist, inRing, Line } from './world';
import { Graph, pathLength, walk } from './graph';
import { HeightMap } from './los';

export type TowerKind = 'netter' | 'flak' | 'jammer';
export type FireMode = 'hold' | 'return' | 'free';
export type DroneKind = 'scout' | 'striker' | 'hauler' | 'swarm' | 'hunter' | 'jammer' | 'mother' | 'spotter';
export type Phase = 'day' | 'night';
type V3 = [number, number, number];

export const TOWERS: Record<TowerKind, { name: string; scrap: number; parts: number; dmg: number; rate: number; range: number; splash?: number; text: string }> = {
  netter: { name: 'Netter turret', scrap: 35, parts: 0, dmg: 10, rate: 1.6, range: 60, text: 'Fast single shots. A solid all-rounder.' },
  flak:   { name: 'Flak cannon', scrap: 55, parts: 8, dmg: 18, rate: 0.7, range: 75, splash: 14, text: 'Airburst shells that hit whole groups. Best against swarms.' },
  jammer: { name: 'Jammer mast', scrap: 45, parts: 12, dmg: 3, rate: 0, range: 55, text: 'Slows every drone in range and wears it down. Silent: it never gives your roof away.' },
};
export const FIRE_MODES: Record<FireMode, { name: string; text: string }> = {
  free:   { name: 'Fire at will', text: 'Shoots anything in sight. Every shot tells HALO where this roof is.' },
  return: { name: 'Return fire', text: 'Only shoots once HALO has found this building, or a drone gets close.' },
  hold:   { name: 'Hold fire', text: 'Stays dark and silent. HALO can still find it by looking.' },
};
export const DRONES: Record<DroneKind, { name: string; hp: number; speed: number; dmg: number; alt: number; size: number; reward: number; text: string }> = {
  scout:   { name: 'Scout',      hp: 18,   speed: 26, dmg: 0,  alt: 30, size: 0.8, reward: 2, text: 'Searches suspected spots. If it sees you for two seconds, HALO knows.' },
  striker: { name: 'Striker',    hp: 40,   speed: 21, dmg: 30, alt: 14, size: 1,   reward: 3, text: 'Dives at confirmed targets, low and behind buildings.' },
  hauler:  { name: 'Hauler',     hp: 220,  speed: 9,  dmg: 0,  alt: 24, size: 1.9, reward: 8, text: 'Armoured. Lumbers down roads and drops a swarm pod near its target.' },
  swarm:   { name: 'Swarmlet',   hp: 8,    speed: 24, dmg: 6,  alt: 20, size: 0.5, reward: 0, text: 'Flocks, splits around your guns and rejoins.' },
  hunter:  { name: 'Hunter',     hp: 60,   speed: 17, dmg: 9,  alt: 18, size: 1.1, reward: 5, text: 'Heat vision. Chases squads caught outdoors at night.' },
  jammer:  { name: 'Jammer',     hp: 90,   speed: 12, dmg: 0,  alt: 40, size: 1.3, reward: 6, text: 'Shuts down your guns nearby. Kill it first.' },
  mother:  { name: 'Mothership', hp: 2200, speed: 5,  dmg: 0,  alt: 60, size: 5,   reward: 80, text: 'HALO\'s command drone. While it flies, HALO learns faster and swarms pour out.' },
  spotter: { name: 'Spotter',    hp: 14,   speed: 14, dmg: 0,  alt: 55, size: 0.8, reward: 2, text: 'Daytime watcher from the phone masts.' },
};
export const ROLE_NAME: Record<Role, string> = {
  house: 'House', flats: 'Flats', shop: 'Shop', food: 'Food shop', pharmacy: 'Pharmacy', pub: 'Pub',
  church: 'Church', school: 'School', hospital: 'Hospital', industrial: 'Industrial unit', office: 'Offices', civic: 'Civic building',
};
const LOOT: Record<Role, [number, number, number, number]> = { // scrap, parts, meds, survivor chance
  house: [10, 0, 0, 0.25], flats: [16, 1, 1, 0.35], shop: [14, 2, 0, 0.12], food: [18, 1, 0, 0.15], pharmacy: [8, 2, 4, 0.15], pub: [16, 1, 0, 0.3],
  church: [12, 1, 1, 0.5], school: [20, 3, 1, 0.3], hospital: [16, 5, 6, 0.35], industrial: [30, 5, 0, 0.1], office: [14, 5, 0, 0.1], civic: [16, 4, 1, 0.25],
};
const NAMES = ['Rowan', 'Bev', 'Tariq', 'Dennis', 'Priya', 'Kez', 'Owen', 'Maya', 'Sam', 'Jules', 'Ade', 'Nell', 'Frankie', 'Imran', 'Ruth', 'Callum',
  'Leah', 'Marek', 'Ines', 'Gaz', 'Hana', 'Tom', 'Sita', 'Joe', 'Wren', 'Abi', 'Kwame', 'Ellie', 'Dev', 'Mo'];
const BROADCASTS = [
  'Good evening. I know you are somewhere near here. I will find you.',
  'Lights in windows. Voices on the radio. You are not as quiet as you think.',
  'Every shot you fire draws me a map.',
  'I have found some of you. I will be visiting.',
  'I am sending something larger. Please do not take it personally.',
  'I remember every roof that fired at me.',
  'You worked so hard to stay hidden. I admire that. It changes nothing.',
  'I know your streets better than you do now.',
  'This is the last quiet night you will have.',
  'Goodbye.',
];
export const NIGHTS = 10;
export const DAY_LEN = 120;
export const nightLen = (n: number) => 120 + n * 8;

export interface Tower { kind: TowerKind; level: number; cd: number; aim: number; mode: FireMode; lastFire: number; jammed: boolean; target?: number; los?: number }
export interface Member { name: string; hp: number }
export interface Squad {
  id: number; pos: XY; dir: XY; path: XY[]; d: number; total: number;
  task: 'idle' | 'walk' | 'secure' | 'sabotage' | 'hide';
  target?: number; site?: number; progress: number; walking: boolean;
  members: Member[]; mode: 'fight' | 'hold'; inside: number | null; cd: number; aim?: XY; seen: number;
}
export interface Drone {
  id: number; kind: DroneKind; hp: number; max: number; pos: XY; dir: XY; vel: XY; alt: number;
  state: 'search' | 'observe' | 'attack' | 'flee' | 'route' | 'hover' | 'probe';
  wp?: XY; tb?: number; ts?: number; route?: XY[]; rd: number; flock: number; t: number; slow: number; home: XY; obs: number;
}
export interface Fx { kind: 'shot' | 'boom' | 'zap'; a: V3; b?: V3; size: number; tk?: TowerKind | 'squad' | 'hunter' }

export class Game {
  w: World;
  hm: HeightMap;
  byId = new Map<number, Building>();
  secured = new Set<number>();
  ruined = new Set<number>();
  bhp = new Map<number, { hp: number; max: number; hitAt: number }>();
  towers = new Map<number, Tower>();
  roofH = new Map<number, number>();
  squads: Squad[] = [];
  drones: Drone[] = [];
  fx: Fx[] = [];
  spawns: { c: XY; name: string; site?: number }[] = [];
  mastDown = new Set<number>();
  walkG: Graph; flyG: Graph;
  scrap = 60; parts = 4; meds = 2; survivors = 0; radioCalls = 0;
  hq = 0;
  signal = 0;
  night = 0;
  phase: Phase = 'day';
  t = 8;
  over: '' | 'win' | 'lose' = '';
  log: (m: string, k?: string) => void = () => {};
  // HALO's knowledge
  readonly SC = 40;
  sus: Float32Array; susN: number;
  confirmed = new Set<number>();
  obs = new Map<number, number>();
  queue: { kind: DroneKind; at: number; src: number }[] = [];
  private nextId = 1;
  private names: string[] = [];
  private doors = new Map<number, XY>();
  private treeGrid = new Map<string, number>();
  private spotT = 0;
  private lastSeenMsg = -99;
  private flockId = 1;

  constructor(w: World, roofHeights: Map<number, number>) {
    this.w = w;
    for (const b of w.buildings) this.byId.set(b.id, b);
    this.roofH = roofHeights;
    this.hm = new HeightMap(w);
    this.walkG = new Graph(w.lines, l => l.kind === 'road' ? 1 : l.kind === 'path' ? 0.9 : Infinity);
    this.flyG = new Graph(w.lines, (l: Line) => l.kind !== 'road' ? Infinity : l.major ? 0.75 : l.width < 5 ? 1.4 : 1);
    for (const t of w.trees) { const k = Math.floor(t[0] / 15) + ',' + Math.floor(t[1] / 15); this.treeGrid.set(k, (this.treeGrid.get(k) || 0) + 1); }
    this.susN = Math.ceil((w.radius * 2 + 80) / this.SC);
    this.sus = new Float32Array(this.susN * this.susN);
    this.names = NAMES.slice().sort(() => Math.random() - 0.5);
  }

  // ---------- setup ----------
  setHQ(id: number) {
    this.hq = id;
    this.secure0(id);
    this.towers.set(id, this.newTower('netter'));
    const d = this.door(id);
    this.addSquad([d[0], d[1]], ['Rowan', 'Bev', 'Tariq']);
    this.addSquad([d[0] + 4, d[1]], ['Dennis', 'Priya', 'Kez']);
    this.names = this.names.filter(n => !['Rowan', 'Bev', 'Tariq', 'Dennis', 'Priya', 'Kez'].includes(n));
    this.initSpawns();
    // HALO knows your district, not your door
    const c = this.hqC, a = Math.random() * Math.PI * 2, off = 40 + Math.random() * 60;
    this.addSus([c[0] + Math.cos(a) * off, c[1] + Math.sin(a) * off], 1, 4);
    this.log(`Rowan sets up HQ in ${this.label(id)}. HALO knows roughly which part of town you're in, but not where.`, 'good');
  }
  private newTower(kind: TowerKind): Tower { return { kind, level: 1, cd: 0, aim: 0, mode: 'free', lastFire: -99, jammed: false }; }
  private secure0(id: number) {
    this.secured.add(id);
    const b = this.byId.get(id)!;
    const max = id === this.hq ? 400 : Math.round(Math.min(260, 70 + b.area / 8 + b.levels * 10));
    this.bhp.set(id, { hp: max, max, hitAt: -99 });
  }
  private initSpawns() {
    const c = this.hqC;
    this.spawns = [];
    this.w.sites.forEach((s, i) => this.spawns.push({ c: s.c, name: s.name, site: i }));
    const ind = this.w.buildings.filter(b => b.role === 'industrial').sort((a, b) => dist(b.c, c) - dist(a.c, c)).slice(0, 2);
    for (const b of ind) this.spawns.push({ c: b.c, name: b.name || 'Industrial estate' });
    this.spawns = this.spawns.filter(s => dist(s.c, c) > 150);
    if (!this.spawns.length) this.spawns.push({ c: [this.w.radius * 0.8, 0], name: 'The edge of town' });
  }
  private addSquad(p: XY, names?: string[]) {
    const members = (names || [0, 1, 2].map(() => this.newName())).map(name => ({ name, hp: 100 }));
    this.squads.push({ id: this.nextId++, pos: p, dir: [0, 1], path: [], d: 0, total: 0, task: 'idle', progress: 0, walking: false,
      members, mode: 'fight', inside: null, cd: 0, seen: -99 });
  }
  private newName() { return this.names.shift() || 'Survivor ' + this.nextId; }
  label(id: number) { const b = this.byId.get(id)!; return b.name || ROLE_NAME[b.role].toLowerCase(); }
  door(id: number): XY {
    let d = this.doors.get(id);
    if (!d) {
      const b = this.byId.get(id)!, n = this.walkG.nearest(b.c);
      d = n >= 0 && dist(this.walkG.pts[n], b.c) < 120 ? this.walkG.pts[n] : outsidePoint(b.ring, b.c);
      this.doors.set(id, d);
    }
    return d;
  }

  // ---------- queries ----------
  get hqC() { return this.byId.get(this.hq)!.c; }
  zoneRadius() { return Math.min(420, 180 + this.secured.size * 12); }
  inZone(id: number) { return dist(this.hqC, this.byId.get(id)!.c) <= this.zoneRadius(); }
  eye(id: number) { return (this.roofH.get(id) || 6) + 3; }
  towerRange(id: number) { const t = this.towers.get(id)!; return (TOWERS[t.kind].range + (this.roofH.get(id) || 6) * 1.5) * (1 + 0.12 * (t.level - 1)); }
  towerDmg(t: Tower) { return TOWERS[t.kind].dmg * Math.pow(1.55, t.level - 1); }
  upgradeCost(t: Tower) { const b = TOWERS[t.kind]; return { scrap: Math.round(b.scrap * 1.2 * t.level), parts: Math.round((b.parts + 5) * t.level) }; }
  buildCost(kind: TowerKind) { const c = TOWERS[kind], k = 1 + 0.18 * Math.max(0, this.towers.size - 1); return { scrap: Math.round(c.scrap * k), parts: Math.round(c.parts * k) }; }
  secureTime(id: number) { return Math.min(20, 7 + Math.min(this.byId.get(id)!.area, 1500) / 100); }
  people() { return this.squads.reduce((n, s) => n + s.members.length, 0) + this.survivors; }
  inCover(p: XY) {
    for (const a of this.w.areas) if (a.kind === 'trees' && inRing(p, a.ring)) return true;
    const k0 = Math.floor(p[0] / 15), k1 = Math.floor(p[1] / 15);
    let n = 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) n += this.treeGrid.get((k0 + i) + ',' + (k1 + j)) || 0;
    return n >= 3;
  }
  outdoors(s: Squad) { return s.inside == null && !(s.d >= s.total && (s.task === 'secure' || s.task === 'sabotage') && s.progress > 0); }
  clock() {
    const h = this.phase === 'day' ? 6 + (this.t / DAY_LEN) * 14 : 20 + (this.t / nightLen(this.night)) * 10;
    const hh = Math.floor(h) % 24, mm = Math.floor((h % 1) * 60);
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  }
  darkness() {
    if (this.phase === 'night') { const L = nightLen(this.night), left = L - this.t; return left < 8 ? 0.55 + 0.45 * (left / 8) : Math.min(1, 0.55 + this.t / 6); }
    const left = DAY_LEN - this.t;
    if (left < 14) return 0.55 * (1 - left / 14);
    if (this.t < 6) return 0.55 * (1 - this.t / 6);
    return 0;
  }
  nightLeft() { return Math.max(0, nightLen(this.night) - this.t); }
  hostile() { return this.queue.length + this.drones.filter(d => d.kind !== 'spotter').length; }
  hqHp() { const h = this.bhp.get(this.hq); return h ? (h.hp / h.max) * 100 : 0; }

  // ---------- HALO knowledge ----------
  private cellOf(p: XY) {
    const o = this.w.radius + 40;
    const i = Math.max(0, Math.min(this.susN - 1, Math.floor((p[0] + o) / this.SC))), j = Math.max(0, Math.min(this.susN - 1, Math.floor((p[1] + o) / this.SC)));
    return [i, j];
  }
  cellCentre(i: number, j: number): XY { const o = this.w.radius + 40; return [(i + 0.5) * this.SC - o, (j + 0.5) * this.SC - o]; }
  addSus(p: XY, amt: number, rad = 1) {
    const [ci, cj] = this.cellOf(p);
    const masts = this.w.sites.some((s, i) => s.kind === 'mast' && !this.mastDown.has(i) && dist(s.c, p) < 320) ? 1.5 : 1;
    const mother = this.drones.some(d => d.kind === 'mother') ? 2 : 1;
    for (let di = -rad; di <= rad; di++) for (let dj = -rad; dj <= rad; dj++) {
      const i = ci + di, j = cj + dj;
      if (i < 0 || j < 0 || i >= this.susN || j >= this.susN) continue;
      const k = Math.exp(-(di * di + dj * dj) / Math.max(0.6, rad * rad * 0.5));
      this.sus[j * this.susN + i] = Math.min(3, this.sus[j * this.susN + i] + amt * k * masts * mother);
    }
  }
  susAt(p: XY) { const [i, j] = this.cellOf(p); return this.sus[j * this.susN + i]; }
  /** A hot spot to search, weighted towards the hottest cells HALO hasn't confirmed. */
  private hotSpot(near: XY): XY {
    let best: XY = this.hqC, bs = -1;
    for (let k = 0; k < 40; k++) {
      const i = Math.floor(Math.random() * this.susN), j = Math.floor(Math.random() * this.susN);
      const c = this.cellCentre(i, j);
      if (Math.hypot(c[0], c[1]) > this.w.radius) continue;
      const s = this.sus[j * this.susN + i] - dist(c, near) / 2000 + Math.random() * 0.15;
      if (s > bs) { bs = s; best = c; }
    }
    return best;
  }
  confirm(id: number, why: string) {
    if (this.confirmed.has(id) || !this.secured.has(id)) return;
    this.confirmed.add(id);
    this.addSus(this.byId.get(id)!.c, 1.2, 1);
    this.log(`HALO has found ${id === this.hq ? 'your HQ' : this.label(id)} (${why}).`, 'bad');
  }
  /** Ambient signature of buildings you hold: lights, people, radio. */
  private emit(dt: number) {
    for (const id of this.secured) {
      const t = this.towers.get(id);
      let e = 0.006 + (t ? 0.004 : 0);
      if (id === this.hq) e += 0.01 + this.radioCalls * 0.004;
      if (this.squads.some(s => s.inside === id)) e += 0.006;
      this.addSus(this.byId.get(id)!.c, e * dt, 0);
    }
  }

  // ---------- orders ----------
  send(s: Squad, to: XY, task: Squad['task'], target?: number, site?: number) {
    s.inside = null;
    s.path = this.walkG.route(s.pos, to);
    s.d = 0; s.total = pathLength(s.path); s.task = task; s.target = target; s.site = site; s.progress = 0;
  }
  secure(s: Squad, id: number) { this.send(s, this.door(id), 'secure', id); }
  sabotage(s: Squad, site: number) { this.send(s, this.w.sites[site].c, 'sabotage', undefined, site); }
  hide(s: Squad, id?: number) {
    const target = id ?? this.nearestSecured(s.pos);
    if (target == null) return;
    this.send(s, this.door(target), 'hide', target);
  }
  leave(s: Squad) { if (s.inside != null) { s.pos = [...this.door(s.inside)] as XY; s.inside = null; s.task = 'idle'; } }
  private nearestSecured(p: XY) {
    let best: number | undefined, bd = Infinity;
    for (const id of this.secured) { const d = dist(this.door(id), p); if (d < bd) { bd = d; best = id; } }
    return best;
  }
  build(id: number, kind: TowerKind) {
    const c = this.buildCost(kind);
    if (this.scrap < c.scrap || this.parts < c.parts || this.towers.has(id) || !this.secured.has(id)) return false;
    this.scrap -= c.scrap; this.parts -= c.parts;
    this.towers.set(id, this.newTower(kind));
    this.log(`${TOWERS[kind].name} up on ${this.label(id)}.`, 'good');
    return true;
  }
  upgrade(id: number) {
    const t = this.towers.get(id);
    if (!t || t.level >= 3) return false;
    const c = this.upgradeCost(t);
    if (this.scrap < c.scrap || this.parts < c.parts) return false;
    this.scrap -= c.scrap; this.parts -= c.parts; t.level++;
    return true;
  }
  setMode(id: number, m: FireMode) { const t = this.towers.get(id); if (t) t.mode = m; }
  allModes(m: FireMode) { for (const t of this.towers.values()) if (t.kind !== 'jammer') t.mode = m; }
  repair(id: number) {
    const h = this.bhp.get(id);
    if (!h || this.scrap < 20 || h.hp >= h.max) return false;
    this.scrap -= 20; h.hp = Math.min(h.max, h.hp + h.max * 0.35);
    return true;
  }
  heal(s: Squad) {
    if (this.meds < 1 || s.members.every(m => m.hp >= 100)) return false;
    this.meds--; for (const m of s.members) m.hp = Math.min(100, m.hp + 45);
    return true;
  }
  radio() {
    if (this.phase !== 'day' || this.scrap < 20) return false;
    this.scrap -= 20; this.radioCalls++;
    this.log('Radio call made. Survivors may come in at dawn, but HALO listens too.', '');
    return true;
  }
  startNight() { if (this.phase === 'day') { this.scrap += Math.round((DAY_LEN - this.t) / 6); this.t = DAY_LEN; } }

  // ---------- save / restore ----------
  save() {
    return {
      v: 2, scrap: this.scrap, parts: this.parts, meds: this.meds, survivors: this.survivors, radioCalls: this.radioCalls, hq: this.hq, signal: this.signal,
      night: this.night, phase: this.phase, t: this.t, secured: [...this.secured], ruined: [...this.ruined], bhp: [...this.bhp],
      towers: [...this.towers].map(([id, t]) => [id, { ...t, target: undefined }]), squads: this.squads, drones: this.drones, queue: this.queue,
      mastDown: [...this.mastDown], nextId: this.nextId, names: this.names, sus: Array.from(this.sus), confirmed: [...this.confirmed],
    };
  }
  restore(s: ReturnType<Game['save']>) {
    if (s.v !== 2) throw new Error('old save');
    Object.assign(this, { scrap: s.scrap, parts: s.parts, meds: s.meds, survivors: s.survivors, radioCalls: s.radioCalls, hq: s.hq, signal: s.signal,
      night: s.night, phase: s.phase, t: s.t, squads: s.squads, drones: s.drones, queue: s.queue, nextId: s.nextId, names: s.names });
    this.secured = new Set(s.secured); this.ruined = new Set(s.ruined); this.bhp = new Map(s.bhp);
    this.towers = new Map(s.towers as [number, Tower][]);
    this.mastDown = new Set(s.mastDown); this.confirmed = new Set(s.confirmed);
    if (s.sus.length === this.sus.length) this.sus.set(s.sus);
    this.initSpawns();
  }

  // ---------- tick ----------
  step(dt: number) {
    if (this.over) return;
    this.t += dt;
    if (this.phase === 'day' && this.t >= DAY_LEN) this.dusk();
    if (this.phase === 'night' && (this.t >= nightLen(this.night) || (this.t > 20 && !this.hostile()))) this.dawn();
    if (this.over) return;
    this.stepSquads(dt);
    if (this.phase === 'day') this.stepSpotters(dt);
    else { this.stepWave(); this.emit(dt); }
    this.stepDrones(dt);
    this.stepTowers(dt);
    this.stepSquadFire();
    this.cleanup();
  }

  private dusk() {
    this.phase = 'night'; this.t = 0; this.night++;
    const n = this.night;
    this.log(`HALO: ${BROADCASTS[(n - 1) % BROADCASTS.length]}`, 'halo');
    for (const d of this.drones) if (d.kind === 'spotter') d.hp = -1e9;
    if (this.signal > 0) this.addSus(this.hqC, this.signal / 60, 3);
    if (n >= 8) for (const id of this.towers.keys()) this.confirm(id, 'pieced together from earlier nights');
    this.queue = this.wave(n);
    for (const s of this.squads) if (s.inside == null && (s.task === 'idle' || s.task === 'walk')) this.hide(s);
    const scouts = this.queue.filter(q => q.kind === 'scout').length, fight = this.queue.length - scouts;
    this.log(`Night ${n} of ${NIGHTS}. ${scouts} scouts are coming to look for you${fight ? `, ${fight} attackers behind them` : ''}.`, 'bad');
  }

  private wave(n: number) {
    const q: { kind: DroneKind; at: number; src: number }[] = [];
    const mult = 1 + this.signal / 150;
    const add = (kind: DroneKind, c: number, from: number, to: number) => {
      const k = Math.round(c * mult);
      for (let i = 0; i < k; i++) q.push({ kind, at: nightLen(n) * (from + (to - from) * (i + Math.random()) / Math.max(1, k)), src: Math.floor(Math.random() * 1e6) });
    };
    add('scout', 2 + n, 0.02, 0.35);
    add('striker', n <= 1 ? 2 : 2 + n * 2.5 + Math.max(0, n - 6) * 3, 0.15, 0.7);
    if (n >= 2) add('hunter', (n - 1) * 0.8, 0.2, 0.7);
    if (n >= 3) add('hauler', (n - 2) * 0.7, 0.2, 0.6);
    if (n >= 4) add('jammer', Math.floor((n - 2) / 2), 0.25, 0.6);
    if (n >= 6) add('swarm', 12 * (n - 5) / 6, 0.3, 0.75);
    if (n === 5 || n === NIGHTS) q.push({ kind: 'mother', at: nightLen(n) * 0.1, src: 0 });
    return q.sort((a, b) => a.at - b.at);
  }

  private dawn() {
    for (const d of this.drones) if (d.kind !== 'spotter') d.hp = -1e9; // HALO pulls back (no reward)
    const n = this.night;
    const bonus = 15 + n * 4;
    this.scrap += bonus; this.parts += 2;
    for (let i = 0; i < this.sus.length; i++) this.sus[i] *= 0.55;
    this.signal = Math.round(this.signal * 0.5);
    for (const [id, h] of this.bhp) if (this.secured.has(id)) h.hp = Math.min(h.max, h.hp + h.max * 0.1);
    let came = 0;
    for (let i = 0; i < this.radioCalls; i++) if (Math.random() < 0.75) { const k = 1 + (Math.random() < 0.4 ? 1 : 0); this.survivors += k; came += k; }
    if (this.radioCalls) this.log(came ? `${came} survivor${came > 1 ? 's' : ''} answered your radio call.` : 'Nobody answered the radio last night.', came ? 'good' : '');
    this.radioCalls = 0;
    this.recruit();
    if (n >= NIGHTS) { this.over = 'win'; return; }
    this.phase = 'day'; this.t = 0;
    for (const s of this.squads) if (s.inside != null) this.leave(s);
    const known = [...this.confirmed].filter(id => this.secured.has(id)).length;
    this.log(`Dawn. Night ${n} survived: +${bonus} scrap.${known ? ` HALO knows ${known} of your buildings.` : ' HALO still hasn\'t found you.'}`, 'good');
    if (n === 1) this.log('Tariq: "Every shot tells HALO where we are. Some guns should hold fire until it finds them."', 'story');
    if (n === 3) this.log('Dennis: "Knock out a phone mast and HALO goes half blind in that part of town."', 'story');
    if (n === 5) this.log('Bev: "We\'re losing people. Radio from the HQ in daylight and we\'ll find more."', 'story');
  }

  /** Fill squads back to three, then form new squads from spare survivors. */
  private recruit() {
    for (const s of this.squads) while (s.members.length < 3 && this.survivors > 0) {
      s.members.push({ name: this.newName(), hp: 100 }); this.survivors--;
      this.log(`${s.members[s.members.length - 1].name} joins squad ${s.id}.`, 'good');
    }
    while (this.survivors >= 3 && this.squads.length < 5) {
      this.survivors -= 3; this.addSquad([...this.door(this.hq)] as XY);
      this.log(`A new squad forms: ${this.squads[this.squads.length - 1].members.map(m => m.name).join(', ')}.`, 'good');
    }
  }

  // ---------- squads ----------
  private stepSquads(dt: number) {
    for (const s of this.squads) {
      s.walking = false; s.cd -= dt;
      if (s.inside != null) { if (!this.secured.has(s.inside)) this.leave(s); continue; }
      if (s.d < s.total) {
        s.d = Math.min(s.total, s.d + 11 * dt);
        const w = walk(s.path, s.d);
        s.pos = w.pos; s.dir = w.dir; s.walking = true;
        continue;
      }
      if (s.task === 'walk') s.task = 'idle';
      else if (s.task === 'hide' && s.target != null) { if (this.secured.has(s.target)) s.inside = s.target; s.task = 'idle'; }
      else if (s.task === 'secure' && s.target != null) {
        const id = s.target;
        if (this.secured.has(id) || this.ruined.has(id)) { s.task = 'idle'; continue; }
        s.progress += dt / this.secureTime(id);
        if (s.progress >= 1) {
          this.secure0(id);
          const b = this.byId.get(id)!, [sc, pa, me, sv] = LOOT[b.role];
          const k = 0.6 * Math.min(2.5, Math.max(0.6, b.area / 160));
          const gs = Math.round(sc * k * (0.7 + Math.random() * 0.6)), gp = Math.round(pa * k * (0.5 + Math.random())), gm = Math.round(me * (0.4 + Math.random() * 0.8));
          this.scrap += gs; this.parts += gp; this.meds += gm;
          let msg = `Secured ${this.label(id)}: +${gs} scrap${gp ? `, +${gp} parts` : ''}${gm ? `, +${gm} medkit${gm > 1 ? 's' : ''}` : ''}.`;
          if (Math.random() < sv) { this.survivors++; msg += ' Found a survivor!'; }
          this.log(msg, 'good');
          this.recruit();
          s.task = 'idle'; s.progress = 0;
        }
      } else if (s.task === 'sabotage' && s.site != null) {
        s.progress += dt / 15;
        if (s.progress >= 1) {
          this.mastDown.add(s.site);
          this.signal = Math.min(100, this.signal + 15);
          this.log(`${this.w.sites[s.site].name} is down. HALO is half blind around it, but it heard that.`, 'good');
          s.task = 'idle'; s.progress = 0;
        }
      }
    }
  }

  private stepSpotters(dt: number) {
    const masts = this.w.sites.map((s, i) => ({ s, i })).filter(x => x.s.kind === 'mast' && !this.mastDown.has(x.i));
    const want = Math.min(6, Math.floor(this.night / 2) + masts.length);
    this.spotT -= dt;
    if (this.spotT <= 0 && masts.length && this.drones.filter(d => d.kind === 'spotter').length < want) {
      this.spotT = 8;
      this.spawn('spotter', masts[Math.floor(Math.random() * masts.length)].s.c);
    }
    for (const d of this.drones) if (d.kind === 'spotter') for (const s of this.squads) {
      if (!this.outdoors(s) || this.inCover(s.pos) || dist(s.pos, d.pos) > 55) continue;
      if (!this.hm.clear([d.pos[0], d.pos[1], d.alt], [s.pos[0], s.pos[1], 2])) continue;
      this.signal = Math.min(100, this.signal + dt * 2.5);
      d.wp = [...s.pos] as XY;
      if (this.t - this.lastSeenMsg > 15 || this.t < this.lastSeenMsg) { this.lastSeenMsg = this.t; this.log('A spotter sees your squad. Tonight\'s search grows. Get under trees or indoors.', 'bad'); }
    }
  }

  // ---------- drones ----------
  private stepWave() {
    while (this.queue.length && this.queue[0].at <= this.t) {
      const q = this.queue.shift()!;
      const live = this.spawns.filter(s => s.site == null || !this.mastDown.has(s.site));
      const pool = live.length ? live : this.spawns;
      const src = pool[q.src % pool.length];
      if (q.kind === 'swarm') { const f = this.flockId++; for (let i = 0; i < 6; i++) this.spawn('swarm', src.c, f); }
      else this.spawn(q.kind, src.c);
    }
  }
  private spawn(kind: DroneKind, at: XY, flock = 0, tb?: number) {
    const D = DRONES[kind];
    const n = Math.max(1, this.night);
    const hp = (kind === 'mother' && n < NIGHTS ? D.hp * 0.5 : D.hp) * (1 + (n - 1) * 0.2);
    const pos: XY = [at[0] + (Math.random() - 0.5) * 16, at[1] + (Math.random() - 0.5) * 16];
    const d: Drone = { id: this.nextId++, kind, hp, max: hp, pos, dir: [1, 0], vel: [0, 0], alt: D.alt + Math.random() * 4,
      state: kind === 'scout' || kind === 'spotter' ? 'search' : kind === 'hauler' || kind === 'mother' ? 'route' : 'probe',
      rd: 0, flock, t: 0, slow: 1, home: [...at] as XY, obs: 0, tb };
    this.drones.push(d);
    return d;
  }

  /** What an attacker should go for: confirmed buildings (guns first), squads it has tracked, the HQ last. */
  private pickTarget(d: Drone): { b?: number; s?: number } | null {
    let best: { b?: number; s?: number } | null = null, bs = 0;
    if (d.kind !== 'hauler' && d.kind !== 'jammer') for (const s of this.squads) {
      if (!this.outdoors(s) || this.t - s.seen > 10) continue;
      const sc = (d.kind === 'hunter' ? 5 : 2) / (1 + dist(d.pos, s.pos) / 250);
      if (sc > bs) { bs = sc; best = { s: s.id }; }
    }
    if (d.kind === 'hunter') return best;
    for (const id of this.confirmed) {
      if (!this.secured.has(id)) continue;
      const t = this.towers.get(id);
      let p = id === this.hq ? 1 : t ? 2.2 : 1.3;
      if (t && this.t - t.lastFire < 6) p = 3;
      if (d.kind === 'jammer') p = t && t.kind !== 'jammer' ? 3 : 0.1;
      const sc = p / (1 + dist(d.pos, this.byId.get(id)!.c) / 250) + Math.random() * 0.2;
      if (sc > bs) { bs = sc; best = { b: id }; }
    }
    return best;
  }

  private stepDrones(dt: number) {
    const ms = this.drones.some(d => d.kind === 'mother') ? 2 : 1;
    for (const d of this.drones) {
      if (d.hp <= 0) continue;
      const D = DRONES[d.kind];
      d.t += dt;
      d.slow = 1;
      for (const [id, t] of this.towers) if (t.kind === 'jammer' && !t.jammed && dist(this.byId.get(id)!.c, d.pos) < this.towerRange(id)) { d.slow = 0.5; d.hp -= this.towerDmg(t) * dt; }
      let goal: XY | undefined, speed = D.speed * d.slow, alt = D.alt;

      switch (d.kind) {
        case 'spotter': {
          if (!d.wp || dist(d.pos, d.wp) < 8 || Math.random() < dt * 0.05) { const a = Math.random() * 6.28, k = Math.sqrt(Math.random()) * this.w.radius * 0.85; d.wp = [Math.cos(a) * k, Math.sin(a) * k]; }
          goal = d.wp; break;
        }
        case 'scout': {
          if (d.state === 'flee' || d.hp < d.max * 0.55) { d.state = 'flee'; goal = d.home; speed *= 1.2; if (dist(d.pos, d.home) < 15) d.hp = -1e9; break; }
          if (!d.wp || dist(d.pos, d.wp) < 12 || d.t > 25) { d.wp = this.hotSpot(d.pos); d.t = 0; }
          const to = d.wp, dx = to[0] - d.pos[0], dy = to[1] - d.pos[1], L = Math.hypot(dx, dy) || 1, sw = Math.sin(d.t * 1.6) * 28;
          goal = [to[0] - dy / L * sw, to[1] + dx / L * sw];
          this.look(d, dt * ms, 75);
          break;
        }
        case 'striker': case 'swarm': {
          if (d.tb != null && !this.secured.has(d.tb)) d.tb = undefined;
          if (d.ts != null && !this.squads.some(s => s.id === d.ts && this.outdoors(s))) d.ts = undefined;
          if ((d.tb == null && d.ts == null) || Math.random() < dt * 0.2) { const p = this.pickTarget(d); if (p) { d.tb = p.b; d.ts = p.s; } }
          const sq = d.ts != null ? this.squads.find(s => s.id === d.ts) : undefined;
          if (d.tb != null || sq) {
            d.state = 'attack';
            const tp = d.tb != null ? this.byId.get(d.tb)!.c : sq!.pos;
            goal = tp;
            const tz = d.tb != null ? this.eye(d.tb) - 2 : 2;
            const ahead = this.hm.ahead(d.pos, d.dir, 25);
            const dd = dist(d.pos, tp);
            alt = dd < 30 ? Math.max(tz, ahead + 2) : Math.max(d.kind === 'swarm' ? 16 : 10, ahead + 4);
            if (dd < 6 + D.size * 2) this.impact(d);
          } else {
            d.state = 'probe';
            if (!d.wp || dist(d.pos, d.wp) < 15) d.wp = this.hotSpot(d.pos);
            goal = d.wp;
            this.look(d, dt * 0.4 * ms, 50);
          }
          if (d.kind === 'swarm' && d.hp > 0) goal = this.flockSteer(d, goal);
          break;
        }
        case 'hunter': {
          let tgt: Squad | undefined, bd = 140;
          for (const s of this.squads) if (this.outdoors(s) && dist(s.pos, d.pos) < bd) { bd = dist(s.pos, d.pos); tgt = s; }
          if (tgt) tgt.seen = this.t;
          const p = tgt ? { s: tgt.id } : this.pickTarget(d);
          const sq = p?.s != null ? this.squads.find(s => s.id === p.s) : undefined;
          if (sq) {
            d.state = 'attack'; goal = sq.pos; alt = Math.max(14, this.hm.ahead(d.pos, d.dir, 20) + 4);
            if (dist(d.pos, sq.pos) < 26) {
              goal = undefined;
              if (this.hm.clear([d.pos[0], d.pos[1], d.alt], [sq.pos[0], sq.pos[1], 2]) && Math.random() < dt * 3) {
                this.hurtSquad(sq, D.dmg * (0.6 + Math.random() * 0.8), 'a hunter drone');
                this.fx.push({ kind: 'shot', a: [d.pos[0], d.alt, d.pos[1]], b: [sq.pos[0], 2, sq.pos[1]], size: 1, tk: 'hunter' });
              }
            }
          } else { d.state = 'search'; if (!d.wp || dist(d.pos, d.wp) < 15) d.wp = this.hotSpot(d.pos); goal = d.wp; }
          break;
        }
        case 'jammer': {
          if (d.tb == null || !this.towers.has(d.tb) || Math.random() < dt * 0.1) { const p = this.pickTarget(d); d.tb = p?.b; }
          if (d.tb != null && this.towers.has(d.tb)) {
            const c = this.byId.get(d.tb)!.c, k = dist(d.pos, c);
            goal = k > 45 ? c : undefined; d.state = k > 45 ? 'attack' : 'hover';
          } else { if (!d.wp || dist(d.pos, d.wp) < 15) d.wp = this.hotSpot(d.pos); goal = d.wp; }
          break;
        }
        case 'hauler': {
          if (d.state === 'route' && (d.tb == null || !this.secured.has(d.tb))) {
            const p = this.pickTarget(d); d.tb = p?.b ?? this.hq;
            d.route = this.flyG.route(d.pos, this.byId.get(d.tb)!.c); d.rd = 0;
          }
          if (d.state === 'route' && d.route && d.tb != null) {
            const c = this.byId.get(d.tb)!.c;
            d.rd += speed * dt;
            const w = walk(d.route, d.rd);
            d.pos = w.pos; d.dir = w.dir;
            if (dist(d.pos, c) < 75 || w.done) {
              d.state = 'flee';
              const f = this.flockId++;
              for (let i = 0; i < 8; i++) this.spawn('swarm', d.pos, f, d.tb).alt = d.alt;
              this.log('A hauler dropped a swarm pod!', 'bad');
            }
          } else { goal = d.home; if (dist(d.pos, d.home) < 20) d.hp = -1e9; }
          break;
        }
        case 'mother': {
          if (!d.route) { d.route = this.flyG.route(d.pos, this.hotSpot(this.hqC)); d.rd = 0; }
          d.rd += speed * dt;
          const w = walk(d.route, d.rd); d.pos = w.pos; d.dir = w.dir;
          if (w.done) d.route = this.flyG.route(d.pos, this.hotSpot(d.pos)), d.rd = 0;
          if (Math.random() < dt / 3) { const f = this.flockId++; for (let i = 0; i < 4; i++) this.spawn('swarm', d.pos, f).alt = d.alt - 10; }
          break;
        }
      }
      if (goal && d.hp > 0) this.move(d, goal, speed, dt);
      const floor = this.hm.at(d.pos[0], d.pos[1]) + 3;
      d.alt += (Math.max(alt, floor) - d.alt) * Math.min(1, dt * 2.5);
    }
  }

  private move(d: Drone, goal: XY, speed: number, dt: number) {
    const dx = goal[0] - d.pos[0], dy = goal[1] - d.pos[1], L = Math.hypot(dx, dy);
    if (L < 0.5) return;
    const want: XY = [dx / L * speed, dy / L * speed];
    const k = Math.min(1, dt * (d.kind === 'swarm' ? 5 : d.kind === 'striker' ? 3 : 2));
    d.vel = [d.vel[0] + (want[0] - d.vel[0]) * k, d.vel[1] + (want[1] - d.vel[1]) * k];
    const v = Math.hypot(d.vel[0], d.vel[1]) || 1;
    d.dir = [d.vel[0] / v, d.vel[1] / v];
    d.pos = [d.pos[0] + d.vel[0] * dt, d.pos[1] + d.vel[1] * dt];
  }

  /** Boids: stick together, don't collide, split around gun coverage, then rejoin. */
  private flockSteer(d: Drone, goal: XY | undefined): XY {
    let cx = 0, cy = 0, n = 0, sx = 0, sy = 0;
    for (const o of this.drones) {
      if (o === d || o.flock !== d.flock || o.hp <= 0) continue;
      const k = dist(o.pos, d.pos);
      if (k > 40) continue;
      cx += o.pos[0]; cy += o.pos[1]; n++;
      if (k < 7) { sx += (d.pos[0] - o.pos[0]) / (k + 0.1); sy += (d.pos[1] - o.pos[1]) / (k + 0.1); }
    }
    let gx = goal ? goal[0] : d.pos[0], gy = goal ? goal[1] : d.pos[1];
    if (n) { gx = gx * 0.7 + (cx / n) * 0.3; gy = gy * 0.7 + (cy / n) * 0.3; }
    for (const [id, t] of this.towers) {
      if (t.kind === 'jammer' || this.t - t.lastFire > 3) continue;
      const c = this.byId.get(id)!.c, k = dist(c, d.pos), R = this.towerRange(id) * 0.8;
      if (k < R && goal && dist(goal, c) > 20) {
        const side = d.id % 2 ? 1 : -1, ax = (d.pos[0] - c[0]) / (k || 1), ay = (d.pos[1] - c[1]) / (k || 1);
        gx += (ax * 0.6 - ay * side) * 40; gy += (ay * 0.6 + ax * side) * 40;
      }
    }
    return [gx + sx * 12, gy + sy * 12];
  }

  /** A drone looks around: squads in the open get tracked; buildings you hold build up towards a confirmed sighting. */
  private look(d: Drone, rate: number, R: number) {
    for (const s of this.squads) {
      if (!this.outdoors(s) || dist(s.pos, d.pos) > R) continue;
      if (this.inCover(s.pos) && dist(s.pos, d.pos) > 20) continue;
      if (this.hm.clear([d.pos[0], d.pos[1], d.alt], [s.pos[0], s.pos[1], 2])) { s.seen = this.t; this.addSus(s.pos, 0.3 * rate, 0); }
    }
    for (const id of this.secured) {
      if (this.confirmed.has(id)) continue;
      const b = this.byId.get(id)!;
      if (Math.abs(b.c[0] - d.pos[0]) > R || Math.abs(b.c[1] - d.pos[1]) > R || dist(b.c, d.pos) > R) continue;
      if (!this.hm.clear([d.pos[0], d.pos[1], d.alt], [b.c[0], b.c[1], this.eye(id) - 1])) continue;
      const v = (this.obs.get(id) || 0) + rate * (this.towers.has(id) ? 1.3 : 1);
      this.obs.set(id, v);
      if (v >= 2) this.confirm(id, `a ${DRONES[d.kind].name.toLowerCase()} spotted it`);
    }
  }

  private impact(d: Drone) {
    const D = DRONES[d.kind];
    const dmg = D.dmg * (1 + (Math.max(1, this.night) - 1) * 0.08);
    if (d.tb != null) {
      this.hurtBuilding(d.tb, dmg);
      for (const s of this.squads) if (s.inside === d.tb) this.hurtSquad(s, dmg * 0.15, 'a blast');
    }
    for (const s of this.squads) if (this.outdoors(s) && dist(s.pos, d.pos) < 9) this.hurtSquad(s, dmg * (d.ts === s.id ? 1 : 0.5), `a ${D.name.toLowerCase()}`);
    this.fx.push({ kind: 'boom', a: [d.pos[0], d.alt, d.pos[1]], size: D.size * 5 });
    d.hp = -1e9;
  }
  private hurtBuilding(id: number, dmg: number) {
    const h = this.bhp.get(id);
    if (!h || !this.secured.has(id)) return;
    h.hp -= dmg; h.hitAt = this.t;
    this.confirm(id, 'it was hit');
    if (h.hp > 0) return;
    if (id === this.hq) { this.over = 'lose'; return; }
    this.secured.delete(id); this.ruined.add(id); this.towers.delete(id); this.confirmed.delete(id);
    for (const s of this.squads) if (s.inside === id) { this.leave(s); this.hurtSquad(s, 30, 'the collapse'); }
    const c = this.byId.get(id)!.c;
    this.fx.push({ kind: 'boom', a: [c[0], this.eye(id), c[1]], size: 14 });
    this.log(`HALO destroyed ${this.label(id)}.`, 'bad');
  }
  private hurtSquad(s: Squad, dmg: number, by: string) {
    if (!s.members.length) return;
    const m = s.members[Math.floor(Math.random() * s.members.length)];
    m.hp -= dmg;
    if (m.hp <= 0) {
      s.members = s.members.filter(x => x !== m);
      this.log(`${m.name} was killed by ${by}.`, 'bad');
    }
  }

  // ---------- your guns ----------
  private stepTowers(dt: number) {
    const jams = this.drones.filter(d => d.kind === 'jammer' && d.hp > 0);
    for (const [id, t] of this.towers) {
      const b = this.byId.get(id)!;
      t.jammed = jams.some(j => dist(j.pos, b.c) < 75);
      if (t.kind === 'jammer') { t.aim += dt * 1.5; continue; }
      t.cd -= dt;
      if (t.jammed || t.mode === 'hold') { t.target = undefined; continue; }
      const R = this.towerRange(id), eye: V3 = [b.c[0], b.c[1], this.eye(id)];
      const h = this.bhp.get(id)!;
      const threatened = this.confirmed.has(id) || this.t - h.hitAt < 10;
      let tgt = t.target != null ? this.drones.find(d => d.id === t.target && d.hp > 0) : undefined;
      if (tgt) {
        t.los = (t.los || 0) - dt;
        if (dist3(eye, tgt) > R || (t.los < 0 && !this.hm.clear(eye, [tgt.pos[0], tgt.pos[1], tgt.alt]))) tgt = undefined;
        else if (t.los < 0) t.los = 0.3;
      }
      if (!tgt) {
        let bs = -Infinity;
        for (const d of this.drones) {
          if (d.hp <= 0) continue;
          const k = dist3(eye, d);
          if (k > R) continue;
          if (t.mode === 'return' && !threatened && k > 40) continue;
          const pri = d.kind === 'jammer' ? 6 : d.kind === 'scout' ? 5 : d.kind === 'hunter' ? 4 : d.kind === 'striker' ? (d.tb === id ? 5 : 3) : d.kind === 'spotter' ? 0.5 : 2;
          const sc = pri - k / R;
          if (sc <= bs) continue;
          if (!this.hm.clear(eye, [d.pos[0], d.pos[1], d.alt])) continue;
          bs = sc; tgt = d;
        }
        t.target = tgt?.id; t.los = 0.3;
      }
      if (!tgt) continue;
      t.aim = Math.atan2(tgt.pos[0] - b.c[0], tgt.pos[1] - b.c[1]);
      if (t.cd > 0) continue;
      t.cd = 1 / TOWERS[t.kind].rate;
      t.lastFire = this.t;
      const dmg = this.towerDmg(t), at: V3 = [tgt.pos[0], tgt.alt, tgt.pos[1]];
      this.fx.push({ kind: 'shot', a: [b.c[0], this.eye(id), b.c[1]], b: at, size: 1, tk: t.kind });
      if (t.kind === 'flak') {
        for (const d of this.drones) if (Math.hypot(d.pos[0] - tgt.pos[0], d.pos[1] - tgt.pos[1], d.alt - tgt.alt) < TOWERS.flak.splash!) d.hp -= dmg;
        this.fx.push({ kind: 'boom', a: at, size: 5 });
      } else tgt.hp -= dmg;
      this.muzzle(id, eye);
    }
  }
  /** Firing makes noise and a flash: suspicion around the roof, and any drone that can see it confirms it. */
  private muzzle(id: number, eye: V3) {
    if (this.phase !== 'night') return;
    this.addSus([eye[0], eye[1]], 0.08, 1);
    if (this.confirmed.has(id)) return;
    for (const d of this.drones) {
      if (d.hp <= 0 || d.kind === 'swarm' || d.kind === 'spotter') continue;
      if (Math.abs(d.pos[0] - eye[0]) > 150 || Math.abs(d.pos[1] - eye[1]) > 150 || dist3(eye, d) > 150) continue;
      if (this.hm.clear(eye, [d.pos[0], d.pos[1], d.alt])) { this.confirm(id, 'it saw your muzzle flash'); return; }
    }
  }

  private stepSquadFire() {
    for (const s of this.squads) {
      s.aim = undefined;
      if (s.mode === 'hold' || !this.outdoors(s) || s.cd > 0) continue;
      const eye: V3 = [s.pos[0], s.pos[1], 2];
      let tgt: Drone | undefined, bd = 55;
      for (const d of this.drones) {
        if (d.hp <= 0) continue;
        const k = dist3(eye, d);
        if (k < bd && this.hm.clear(eye, [d.pos[0], d.pos[1], d.alt])) { bd = k; tgt = d; }
      }
      if (!tgt) continue;
      s.cd = 0.45;
      s.aim = [...tgt.pos] as XY;
      tgt.hp -= 4.5 * s.members.length * (0.6 + 0.4 * avgHp(s) / 100);
      this.fx.push({ kind: 'shot', a: [s.pos[0], 2, s.pos[1]], b: [tgt.pos[0], tgt.alt, tgt.pos[1]], size: 0.6, tk: 'squad' });
      if (this.phase === 'night') { s.seen = this.t; this.addSus(s.pos, 0.05, 0); }
    }
  }

  private cleanup() {
    for (const d of this.drones) if (d.hp <= 0 && d.hp > -1e8) {
      this.scrap += DRONES[d.kind].reward || (Math.random() < 0.25 ? 1 : 0);
      if (d.kind === 'hauler' || d.kind === 'jammer' || d.kind === 'mother') this.parts += d.kind === 'mother' ? 20 : 2;
      this.fx.push({ kind: 'boom', a: [d.pos[0], d.alt, d.pos[1]], size: DRONES[d.kind].size * 4 });
      if (d.kind === 'mother') this.log('The Mothership is down!', 'good');
      if (d.kind === 'jammer') this.log('Jammer drone down. Your guns are back.', 'good');
    }
    this.drones = this.drones.filter(d => d.hp > 0);
    const before = this.squads.length;
    this.squads = this.squads.filter(s => s.members.length > 0);
    if (this.squads.length < before) this.log('A whole squad has been lost.', 'bad');
    if (!this.squads.length && this.survivors < 1) this.over = 'lose';
  }
}

function dist3(a: V3, d: Drone) { return Math.hypot(a[0] - d.pos[0], a[1] - d.pos[1], a[2] - d.alt); }
export function avgHp(s: Squad) { return s.members.length ? s.members.reduce((n, m) => n + m.hp, 0) / s.members.length : 0; }
function outsidePoint(ring: XY[], c: XY): XY {
  let best: XY = ring[0], bd = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], m: XY = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = dist(m, c);
    if (d < bd) { bd = d; best = m; }
  }
  const k = (bd + 4) / (bd || 1);
  return [c[0] + (best[0] - c[0]) * k, c[1] + (best[1] - c[1]) * k];
}
