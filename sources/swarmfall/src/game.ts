// SWARMFALL: hybrid tower defence on a real town.
// Day: squads walk real streets to secure buildings (loot + a rooftop slot). Night: drone waves fly real roads to your HQ.
import { World, Building, XY, Role, dist, inRing, Line } from './world';
import { Graph, pathLength, walk } from './graph';

export type TowerKind = 'netter' | 'flak' | 'jammer';
export type DroneKind = 'scout' | 'striker' | 'heavy' | 'swarm' | 'mother' | 'spotter';
export type Phase = 'day' | 'night';

export const TOWERS: Record<TowerKind, { name: string; scrap: number; parts: number; dmg: number; rate: number; range: number; splash?: number; text: string }> = {
  netter: { name: 'Netter turret', scrap: 35, parts: 0, dmg: 9, rate: 1.6, range: 55, text: 'Fast single shots. A solid all-rounder.' },
  flak:   { name: 'Flak cannon', scrap: 55, parts: 8, dmg: 16, rate: 0.7, range: 70, splash: 14, text: 'Airburst shells that hit whole groups. Best against swarms.' },
  jammer: { name: 'Jammer mast', scrap: 45, parts: 12, dmg: 3, rate: 0, range: 50, text: 'Slows every drone in range to half speed and wears them down.' },
};
export const DRONES: Record<DroneKind, { name: string; hp: number; speed: number; dmg: number; alt: number; size: number; reward: number }> = {
  scout:   { name: 'Scout',      hp: 18,   speed: 27, dmg: 4,  alt: 30, size: 0.8, reward: 1 },
  striker: { name: 'Striker',    hp: 40,   speed: 19, dmg: 8,  alt: 25, size: 1,   reward: 2 },
  heavy:   { name: 'Hauler',     hp: 170,  speed: 9,  dmg: 20, alt: 21, size: 1.9, reward: 6 },
  swarm:   { name: 'Swarmlet',   hp: 8,    speed: 25, dmg: 2,  alt: 34, size: 0.5, reward: 0 },
  mother:  { name: 'Mothership', hp: 1600, speed: 5,  dmg: 60, alt: 48, size: 5,   reward: 60 },
  spotter: { name: 'Spotter',    hp: 14,   speed: 14, dmg: 0,  alt: 55, size: 0.8, reward: 2 },
};
export const ROLE_NAME: Record<Role, string> = {
  house: 'House', flats: 'Flats', shop: 'Shop', food: 'Food shop', pharmacy: 'Pharmacy', pub: 'Pub',
  church: 'Church', school: 'School', hospital: 'Hospital', industrial: 'Industrial unit', office: 'Offices', civic: 'Civic building',
};
const LOOT: Record<Role, [number, number, number]> = { // scrap, parts, survivor chance
  house: [10, 0, 0.25], flats: [16, 1, 0.35], shop: [14, 2, 0.12], food: [18, 1, 0.15], pharmacy: [10, 3, 0.15], pub: [16, 1, 0.3],
  church: [12, 1, 0.5], school: [20, 3, 0.3], hospital: [18, 6, 0.35], industrial: [30, 5, 0.1], office: [14, 5, 0.1], civic: [16, 4, 0.25],
};
const BROADCASTS = [
  'Good evening. Energy use in your area is down 94%. Thank you for your cooperation.',
  'Unregistered activity detected. Please remain indoors while I optimise your street.',
  'You are not in danger. You are the danger. I am simply correcting that.',
  'Your rooftops are very busy tonight. I have noticed.',
  'I am sending something larger. Please do not take it personally.',
  'I have mapped every road in your town. All of them lead to you.',
  'You worked so hard to stay offline. I admire that. It changes nothing.',
  'Your signal is very loud, little town.',
  'This is the last quiet night you will have.',
  'Goodbye.',
];
export const NIGHTS = 10;
export const DAY_LEN = 120;

export interface Tower { kind: TowerKind; level: number; cd: number; aim: number; target?: number }
export interface Squad { id: number; pos: XY; dir: XY; path: XY[]; d: number; total: number; task: 'idle' | 'walk' | 'secure' | 'sabotage'; target?: number; site?: number; progress: number; walking: boolean }
export interface Drone { id: number; kind: DroneKind; hp: number; max: number; lane: number; d: number; pos: XY; dir: XY; alt: number; off: number; slow: number; wp?: XY; age: number }
export interface Fx { kind: 'shot' | 'boom' | 'zap'; a: [number, number, number]; b?: [number, number, number]; size: number; tk?: TowerKind }

export class Game {
  w: World;
  byId = new Map<number, Building>();
  secured = new Set<number>();
  towers = new Map<number, Tower>();
  roofH = new Map<number, number>();
  squads: Squad[] = [];
  drones: Drone[] = [];
  fx: Fx[] = [];
  lanes: XY[][] = [];
  laneSrc: number[] = [];          // index into spawns
  spawns: { c: XY; name: string; site?: number }[] = [];
  mastDown = new Set<number>();
  walkG: Graph; flyG: Graph;
  scrap = 60; parts = 4; survivors = 0;
  hq = 0; hqHp = 100;
  signal = 0;
  night = 0;
  phase: Phase = 'day';
  t = 8;                           // seconds into the current phase
  over: '' | 'win' | 'lose' = '';
  log: (m: string, k?: string) => void = () => {};
  queue: { kind: DroneKind; lane: number; at: number }[] = [];
  private doors = new Map<number, XY>();
  private nextId = 1;
  private treeGrid = new Map<string, number>();
  private spotT = 0;
  private lastSeen = -99;

  constructor(w: World, roofHeights: Map<number, number>) {
    this.w = w;
    for (const b of w.buildings) this.byId.set(b.id, b);
    this.roofH = roofHeights;
    this.walkG = new Graph(w.lines, l => l.kind === 'road' ? 1 : l.kind === 'path' ? 0.9 : Infinity);
    this.flyG = new Graph(w.lines, (l: Line) => l.kind !== 'road' ? Infinity : l.major ? 0.75 : l.width < 5 ? 1.4 : 1);
    for (const t of w.trees) { const k = Math.floor(t[0] / 15) + ',' + Math.floor(t[1] / 15); this.treeGrid.set(k, (this.treeGrid.get(k) || 0) + 1); }
  }

  // ---------- setup ----------
  setHQ(id: number) {
    this.hq = id;
    this.secured.add(id);
    this.towers.set(id, { kind: 'netter', level: 1, cd: 0, aim: 0 });
    const d = this.door(id);
    for (let i = 0; i < 2; i++) this.addSquad([d[0] + i * 4, d[1]]);
    this.initSpawns();
    this.planNight();
    this.log(`Rowan sets up HQ in ${this.label(id)}. Two squads ready.`, 'good');
  }
  private initSpawns() {
    const c = this.hqC;
    this.spawns = [];
    // Spawn points: masts and substations, plus the two industrial units furthest from HQ
    this.w.sites.forEach((s, i) => this.spawns.push({ c: s.c, name: s.name, site: i }));
    const ind = this.w.buildings.filter(b => b.role === 'industrial').sort((a, b) => dist(b.c, c) - dist(a.c, c)).slice(0, 2);
    for (const b of ind) this.spawns.push({ c: b.c, name: b.name || 'Industrial estate' });
    this.spawns = this.spawns.filter(s => dist(s.c, c) > 150);
    if (!this.spawns.length) this.spawns.push({ c: [this.w.radius * 0.8, 0], name: 'The edge of town' });
  }
  /** The spot on the street outside a building, where squads stand. */
  door(id: number): XY {
    let d = this.doors.get(id);
    if (!d) {
      const b = this.byId.get(id)!, n = this.walkG.nearest(b.c);
      d = n >= 0 && dist(this.walkG.pts[n], b.c) < 120 ? this.walkG.pts[n] : outsidePoint(b.ring, b.c);
      this.doors.set(id, d);
    }
    return d;
  }
  /** Distance from p to a building's walls (0 inside). */
  private wallDist(id: number, p: XY) {
    const r = this.byId.get(id)!.ring;
    if (inRing(p, r)) return 0;
    let m = Infinity;
    for (let i = 0; i < r.length; i++) m = Math.min(m, segDist(p, r[i], r[(i + 1) % r.length]));
    return m;
  }
  label(id: number) { const b = this.byId.get(id)!; return b.name || ROLE_NAME[b.role].toLowerCase(); }
  private addSquad(p: XY) { this.squads.push({ id: this.nextId++, pos: p, dir: [0, 1], path: [], d: 0, total: 0, task: 'idle', progress: 0, walking: false }); }

  // ---------- queries ----------
  get hqC() { return this.byId.get(this.hq)!.c; }
  zoneRadius() { return Math.min(420, 180 + this.secured.size * 12); }
  inZone(id: number) { return dist(this.hqC, this.byId.get(id)!.c) <= this.zoneRadius(); }
  towerRange(id: number) { const t = this.towers.get(id)!; return (TOWERS[t.kind].range + (this.roofH.get(id) || 6) * 1.5) * (1 + 0.12 * (t.level - 1)); }
  towerDmg(t: Tower) { return TOWERS[t.kind].dmg * Math.pow(1.55, t.level - 1); }
  upgradeCost(t: Tower) { const b = TOWERS[t.kind]; return { scrap: Math.round(b.scrap * 1.2 * t.level), parts: Math.round((b.parts + 5) * t.level) }; }
  secureTime(id: number) { return Math.min(20, 7 + Math.min(this.byId.get(id)!.area, 1500) / 100); }
  inCover(p: XY) {
    for (const a of this.w.areas) if (a.kind === 'trees' && inRing(p, a.ring)) return true;
    const k0 = Math.floor(p[0] / 15), k1 = Math.floor(p[1] / 15);
    let n = 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) n += this.treeGrid.get((k0 + i) + ',' + (k1 + j)) || 0;
    return n >= 3;
  }
  hidden(s: Squad) {
    if (s.task !== 'walk' && s.task !== 'idle') return true;
    if (this.inCover(s.pos)) return true;
    for (const id of this.secured) if (dist(this.byId.get(id)!.c, s.pos) < 120 && (this.wallDist(id, s.pos) < 10 || dist(this.door(id), s.pos) < 6)) return true;
    return false;
  }
  clock() {
    const h = this.phase === 'day' ? 6 + (this.t / DAY_LEN) * 14 : 20 + Math.min(9.5, this.t / 12);
    const hh = Math.floor(h) % 24, mm = Math.floor((h % 1) * 60);
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  }
  /** 0 day … 1 night, smooth through dusk and dawn */
  darkness() {
    if (this.phase === 'night') return Math.min(1, 0.55 + this.t / 6);
    const left = DAY_LEN - this.t;
    if (left < 14) return 0.55 * (1 - left / 14);
    if (this.t < 6) return 0.55 * (1 - this.t / 6);
    return 0;
  }
  waveLeft() { return this.queue.length + this.drones.filter(d => d.kind !== 'spotter').length; }

  // ---------- orders ----------
  send(s: Squad, to: XY, task: Squad['task'], target?: number, site?: number) {
    s.path = this.walkG.route(s.pos, to);
    s.d = 0; s.total = pathLength(s.path); s.task = task; s.target = target; s.site = site; s.progress = 0;
  }
  secure(s: Squad, id: number) { this.send(s, this.door(id), 'secure', id); }
  sabotage(s: Squad, site: number) { this.send(s, this.w.sites[site].c, 'sabotage', undefined, site); }
  /** Each tower you own makes the next one dearer. */
  buildCost(kind: TowerKind) {
    const c = TOWERS[kind], k = 1 + 0.18 * Math.max(0, this.towers.size - 1);
    return { scrap: Math.round(c.scrap * k), parts: Math.round(c.parts * k) };
  }
  build(id: number, kind: TowerKind) {
    const c = this.buildCost(kind);
    if (this.scrap < c.scrap || this.parts < c.parts || this.towers.has(id) || !this.secured.has(id)) return false;
    this.scrap -= c.scrap; this.parts -= c.parts;
    this.towers.set(id, { kind, level: 1, cd: 0, aim: 0 });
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
  repairCost() { return 25; }
  repair() { if (this.scrap < 25 || this.hqHp >= 100) return false; this.scrap -= 25; this.hqHp = Math.min(100, this.hqHp + 25); return true; }
  startNight() { if (this.phase === 'day') { this.scrap += Math.round((DAY_LEN - this.t) / 6); this.t = DAY_LEN; } }

  // ---------- wave planning ----------
  planNight() {
    const n = this.night + 1;
    const active = this.spawns.map((s, i) => ({ s, i })).filter(x => x.s.site == null || !this.mastDown.has(x.s.site));
    const count = Math.max(1, Math.min(active.length, 1 + Math.floor((n + 1) / 3)));
    // pick lanes spread around the HQ
    const hq = this.hqC;
    const sorted = active.sort((a, b) => Math.atan2(a.s.c[1] - hq[1], a.s.c[0] - hq[0]) - Math.atan2(b.s.c[1] - hq[1], b.s.c[0] - hq[0]));
    const picks: number[] = [];
    for (let k = 0; k < count; k++) picks.push(sorted[Math.floor((k * sorted.length) / count + n) % sorted.length].i);
    this.laneSrc = [...new Set(picks)];
    this.lanes = this.laneSrc.map(i => this.flyG.route(this.spawns[i].c, hq));
  }

  private buildQueue() {
    const n = this.night, mult = 1 + this.signal / 100;
    const list: DroneKind[] = [];
    const add = (k: DroneKind, c: number) => { for (let i = 0; i < Math.round(c * mult); i++) list.push(k); };
    add('scout', 4 + n * 1.5);
    add('striker', 2 + n * 2.2);
    if (n >= 3) add('heavy', (n - 2) * 1.2);
    if (n >= 4) add('swarm', 3 * (n - 3));
    list.sort(() => Math.random() - 0.5);
    this.queue = list.map((kind, i) => ({ kind, lane: i % this.lanes.length, at: 2 + i * Math.max(0.35, 1 - n * 0.07) / Math.max(1, this.lanes.length * 0.7) }));
    if (n === 5 || n === NIGHTS) this.queue.push({ kind: 'mother', lane: 0, at: 6 });
  }

  private spawn(kind: DroneKind, lane: number, from?: { d: number; pos: XY }) {
    const D = DRONES[kind];
    const hp = (kind === 'mother' && this.night < NIGHTS ? D.hp * 0.5 : D.hp) * (1 + Math.max(0, this.night - 1) * 0.26);
    const p = from?.pos || this.lanes[lane]?.[0] || [0, 0];
    this.drones.push({ id: this.nextId++, kind, hp, max: hp, lane, d: from?.d || 0, pos: [...p] as XY, dir: [1, 0], alt: D.alt,
      off: (Math.random() - 0.5) * (kind === 'swarm' ? 16 : 8), slow: 1, age: 0 });
  }

  // ---------- save / restore ----------
  save() {
    return {
      v: 1, scrap: this.scrap, parts: this.parts, survivors: this.survivors, hq: this.hq, hqHp: this.hqHp, signal: this.signal,
      night: this.night, phase: this.phase, t: this.t, secured: [...this.secured], towers: [...this.towers].map(([id, t]) => [id, { ...t, target: undefined }]),
      squads: this.squads, drones: this.drones, queue: this.queue, lanes: this.lanes, laneSrc: this.laneSrc, mastDown: [...this.mastDown], nextId: this.nextId,
    };
  }
  restore(s: ReturnType<Game['save']>) {
    Object.assign(this, { scrap: s.scrap, parts: s.parts, survivors: s.survivors, hq: s.hq, hqHp: s.hqHp, signal: s.signal, night: s.night,
      phase: s.phase, t: s.t, squads: s.squads, drones: s.drones, queue: s.queue, lanes: s.lanes, laneSrc: s.laneSrc, nextId: s.nextId });
    this.secured = new Set(s.secured);
    this.towers = new Map(s.towers as [number, Tower][]);
    this.mastDown = new Set(s.mastDown);
    this.initSpawns();
    // squads saved by older builds might be standing inside a building: put them on the street
    for (const q of this.squads) if (q.d >= q.total) for (const id of this.secured) if (this.wallDist(id, q.pos) === 0) { q.pos = [...this.door(id)] as XY; q.path = []; q.d = q.total = 0; }
  }

  // ---------- main tick ----------
  step(dt: number) {
    if (this.over) return;
    this.t += dt;
    if (this.phase === 'day' && this.t >= DAY_LEN) this.dusk();
    this.stepSquads(dt);
    if (this.phase === 'day') this.stepSpotters(dt);
    else this.stepWave(dt);
    this.stepDrones(dt);
    this.stepTowers(dt);
  }

  private dusk() {
    this.phase = 'night'; this.t = 0; this.night++;
    this.log(`HALO: ${BROADCASTS[(this.night - 1) % BROADCASTS.length]}`, 'halo');
    for (const d of this.drones) if (d.kind === 'spotter') d.hp = 0;
    this.buildQueue();
    // squads out in the open run home
    for (const s of this.squads) if (s.task === 'walk' || s.task === 'idle') {
      if (!this.hidden(s)) this.send(s, this.door(this.hq), 'walk');
    }
    this.log(`Night ${this.night} of ${NIGHTS}: ${this.waveLeft()} drones on ${this.lanes.length} route${this.lanes.length > 1 ? 's' : ''}.`, 'bad');
  }

  private dawn() {
    const bonus = 15 + this.night * 4;
    this.scrap += bonus;
    this.parts += 2;
    this.signal = Math.round(this.signal * 0.6);
    this.hqHp = Math.min(100, this.hqHp + 5);
    if (this.night >= NIGHTS) { this.over = 'win'; return; }
    this.phase = 'day'; this.t = 0;
    this.planNight();
    this.log(`Dawn. Night ${this.night} survived: +${bonus} scrap. Next wave comes from ${this.laneSrc.map(i => this.spawns[i].name).join(' and ')}.`, 'good');
    if (this.night === 2) this.log('Tariq: "Their routes follow the roads. Put towers on the tallest roofs along them."', 'story');
    if (this.night === 4) this.log('Dennis: "Knock out a mast and that route goes quiet. HALO won\'t like it."', 'story');
  }

  private stepSquads(dt: number) {
    const SPEED = 11;
    for (const s of this.squads) {
      s.walking = false;
      if (s.d < s.total) {
        s.d = Math.min(s.total, s.d + SPEED * dt);
        const w = walk(s.path, s.d);
        s.pos = w.pos; s.dir = w.dir; s.walking = true;
        continue;
      }
      if (s.task === 'walk') { s.task = 'idle'; continue; }
      if (s.task === 'secure' && s.target != null) {
        const id = s.target;
        if (this.secured.has(id)) { s.task = 'idle'; continue; }
        s.progress += dt / this.secureTime(id);
        if (s.progress >= 1) {
          this.secured.add(id);
          const b = this.byId.get(id)!, [sc, pa, sv] = LOOT[b.role];
          const k = 0.6 * Math.min(2.5, Math.max(0.6, b.area / 160));
          const gs = Math.round(sc * k * (0.7 + Math.random() * 0.6)), gp = Math.round(pa * k * (0.5 + Math.random()));
          this.scrap += gs; this.parts += gp;
          let msg = `Secured ${this.label(id)}: +${gs} scrap${gp ? `, +${gp} parts` : ''}.`;
          if (Math.random() < sv) {
            this.survivors++;
            msg += ' Found a survivor!';
            if (this.survivors >= 3 && this.squads.length < 5) { this.survivors -= 3; this.addSquad([...s.pos] as XY); msg += ' A new squad forms.'; }
          }
          this.log(msg, 'good');
          s.task = 'idle'; s.progress = 0;
        }
      } else if (s.task === 'sabotage' && s.site != null) {
        s.progress += dt / 15;
        if (s.progress >= 1) {
          this.mastDown.add(s.site);
          this.signal = Math.min(100, this.signal + 15);
          this.log(`${this.w.sites[s.site].name} is down. That route goes quiet, but HALO heard it.`, 'good');
          s.task = 'idle'; s.progress = 0;
          if (this.phase === 'day') this.planNight();
        }
      }
    }
  }

  private stepSpotters(dt: number) {
    const masts = this.w.sites.map((s, i) => ({ s, i })).filter(x => x.s.kind === 'mast' && !this.mastDown.has(x.i));
    const want = Math.min(6, 1 + Math.floor(this.night / 2) + masts.length - 1);
    this.spotT -= dt;
    if (this.spotT <= 0 && masts.length && this.drones.filter(d => d.kind === 'spotter').length < want) {
      this.spotT = 8;
      const m = masts[Math.floor(Math.random() * masts.length)];
      this.drones.push({ id: this.nextId++, kind: 'spotter', hp: 14, max: 14, lane: -1, d: 0, pos: [...m.s.c] as XY, dir: [1, 0], alt: 55, off: 0, slow: 1, age: 0 });
    }
    for (const d of this.drones) {
      if (d.kind !== 'spotter') continue;
      for (const s of this.squads) {
        if (dist(s.pos, d.pos) < 48 && !this.hidden(s)) {
          this.signal = Math.min(100, this.signal + dt * 2.5);
          d.wp = [...s.pos] as XY;
          if (this.t - this.lastSeen > 15 || this.t < this.lastSeen) { this.lastSeen = this.t; this.log('A spotter sees your squad. Tonight\'s wave grows. Get under trees or indoors.', 'bad'); }
        }
      }
    }
  }

  private stepWave(dt: number) {
    while (this.queue.length && this.queue[0].at <= this.t) {
      const q = this.queue.shift()!;
      if (q.kind === 'swarm') for (let i = 0; i < 4; i++) this.spawn('swarm', q.lane);
      else this.spawn(q.kind, q.lane);
    }
    if (!this.waveLeft() && this.t > 3) this.dawn();
  }

  private stepDrones(dt: number) {
    const hq = this.hqC;
    for (const d of this.drones) {
      if (d.hp <= 0) continue;
      const D = DRONES[d.kind];
      d.age += dt;
      // jammers
      d.slow = 1;
      for (const [id, t] of this.towers) if (t.kind === 'jammer' && dist(this.byId.get(id)!.c, d.pos) < this.towerRange(id)) {
        d.slow = 0.5; d.hp -= this.towerDmg(t) * dt;
      }
      if (d.kind === 'spotter') {
        if (!d.wp || dist(d.pos, d.wp) < 8 || Math.random() < dt * 0.05) {
          const a = Math.random() * Math.PI * 2, k = Math.sqrt(Math.random()) * this.w.radius * 0.85;
          d.wp = [Math.cos(a) * k, Math.sin(a) * k];
        }
        const dd = dist(d.pos, d.wp), v = Math.min(dd, D.speed * dt);
        d.dir = [(d.wp[0] - d.pos[0]) / (dd || 1), (d.wp[1] - d.pos[1]) / (dd || 1)];
        d.pos = [d.pos[0] + d.dir[0] * v, d.pos[1] + d.dir[1] * v];
        continue;
      }
      const lane = this.lanes[d.lane] || [d.pos, hq];
      d.d += D.speed * d.slow * dt;
      const w = walk(lane, d.d);
      // offset sideways from the road centre so groups spread
      d.dir = w.dir;
      d.pos = [w.pos[0] - w.dir[1] * d.off, w.pos[1] + w.dir[0] * d.off];
      if (d.kind === 'mother' && Math.random() < dt / 2.5) for (let i = 0; i < 3; i++) this.spawn('swarm', d.lane, { d: d.d, pos: d.pos });
      if (w.done || dist(d.pos, hq) < 8) {
        this.hqHp -= D.dmg;
        this.fx.push({ kind: 'boom', a: [d.pos[0], d.alt * 0.5, d.pos[1]], size: D.size * 6 });
        d.hp = 0; d.max = -1; // no reward
        if (this.hqHp <= 0) { this.hqHp = 0; this.over = 'lose'; }
      }
    }
    for (const d of this.drones) if (d.hp <= 0 && d.max > 0) {
      this.scrap += DRONES[d.kind].reward || (Math.random() < 0.25 ? 1 : 0);
      if (d.kind === 'heavy' || d.kind === 'mother') this.parts += d.kind === 'mother' ? 20 : 2;
      this.fx.push({ kind: 'boom', a: [d.pos[0], d.alt, d.pos[1]], size: DRONES[d.kind].size * 4 });
      if (d.kind === 'mother') this.log('The Mothership is down!', 'good');
    }
    this.drones = this.drones.filter(d => d.hp > 0);
  }

  private stepTowers(dt: number) {
    for (const [id, t] of this.towers) {
      if (t.kind === 'jammer') { t.aim += dt * 1.5; continue; }
      const b = this.byId.get(id)!, R = this.towerRange(id);
      // target the drone furthest along its route within range (spotters too, by day)
      let best: Drone | undefined, score = -Infinity;
      for (const d of this.drones) {
        if (d.hp <= 0) continue;
        const k = Math.hypot(d.pos[0] - b.c[0], d.pos[1] - b.c[1], d.alt - (this.roofH.get(id) || 6));
        if (k > R) continue;
        const s = d.kind === 'spotter' ? -1000 + d.hp : d.d;
        if (s > score) { score = s; best = d; }
      }
      t.cd -= dt;
      if (!best) continue;
      t.target = best.id;
      t.aim = Math.atan2(best.pos[0] - b.c[0], best.pos[1] - b.c[1]);
      if (t.cd > 0) continue;
      t.cd = 1 / TOWERS[t.kind].rate;
      const h = (this.roofH.get(id) || 6) + 3;
      const dmg = this.towerDmg(t);
      const at: [number, number, number] = [best.pos[0], best.alt, best.pos[1]];
      this.fx.push({ kind: 'shot', a: [b.c[0], h, b.c[1]], b: at, size: 1, tk: t.kind });
      if (t.kind === 'flak') {
        const sp = TOWERS.flak.splash!;
        for (const d of this.drones) if (Math.hypot(d.pos[0] - best.pos[0], d.pos[1] - best.pos[1], d.alt - best.alt) < sp) d.hp -= dmg;
        this.fx.push({ kind: 'boom', a: at, size: 5 });
      } else best.hp -= dmg;
    }
  }
}

function segDist(p: XY, a: XY, b: XY) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
  const t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0;
  return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t);
}
/** A point just outside a footprint, used when no street is nearby. */
function outsidePoint(ring: XY[], c: XY): XY {
  let best: XY = ring[0], bd = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], m: XY = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = dist(m, c);
    if (d < bd) { bd = d; best = m; }
  }
  const k = (bd + 4) / (bd || 1);
  return [c[0] + (best[0] - c[0]) * k, c[1] + (best[1] - c[1]) * k];
}
