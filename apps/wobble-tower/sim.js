// The tower itself: a flat, side-on world. It never touches the screen, so test scripts can run it by the hundred.
// The pavement is at height 0 and the top of the platform at height 1. Positions are metres, x = 0 is the middle.
import { Box, Circle, Polygon, Transform, Vec2, World, testOverlap } from './vendor/planck.js';
import { ITEMS } from './items.js';

export const HZ = 60, STEP = 1 / HZ, FLOOR = 1;
// Every number worth tuning. The ?tune panel changes these while you play.
export const TUNE = {
  gravity: 10, friction: 0.7, damp: 0.6, drag: 0.2, sub: 2, wide: 3, lift: 0.2,
  loose: 2, sets: 0.6, neat: 0.08, touch: 1.2, still: 0.05, stillFor: 0.5, least: 3, most: 6,
  shoeMass: 1.3, shoeSpeed: 12, gust: 1.3, gustTime: 1.6, pigeon: 1.3, grease: 0.15
};
const deg = a => Math.abs(((a * 180 / Math.PI) % 180 + 180) % 180 - 90);            // how far from standing on its end

function shapes(kind) {
  return ITEMS[kind].parts.map(p => p.box ? new Box(p.box[2] / 2, p.box[3] / 2, new Vec2(p.box[0], p.box[1]), p.box[4] || 0)
    : p.circle ? new Circle(new Vec2(p.circle[0], p.circle[1]), p.circle[2]) : new Polygon(p.poly.map(q => new Vec2(...q))));
}
const area = p => p.box ? p.box[2] * p.box[3] : p.circle ? Math.PI * p.circle[2] ** 2 : Math.abs(p.poly.reduce((s, a, i) => { const b = p.poly[(i + 1) % p.poly.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
const SHAPES = new Map(), shapesOf = k => { if (!SHAPES.has(k)) SHAPES.set(k, shapes(k)); return SHAPES.get(k); };
// Half the size of an item turned by a, as a box around it.
export function reach(kind, a) {
  let x = 0, up = -9, down = 9; const c = Math.cos(a), s = Math.sin(a);
  const add = (px, py, r = 0) => { const X = px * c - py * s, Y = px * s + py * c; x = Math.max(x, Math.abs(X) + r); up = Math.max(up, Y + r); down = Math.min(down, Y - r); };
  for (const p of ITEMS[kind].parts) {
    if (p.circle) add(p.circle[0], p.circle[1], p.circle[2]);
    else if (p.poly) p.poly.forEach(q => add(...q));
    else { const [bx, by, w, h, t = 0] = p.box, C = Math.cos(t), S = Math.sin(t); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) add(bx + u * w / 2 * C - v * h / 2 * S, by + u * w / 2 * S + v * h / 2 * C); }
  }
  return { x, up, down };
}

export class Tower {
  constructor(random = Math.random) { this.random = random; this.nextId = 1; this.items = []; this.things = []; this.events = []; this.fresh(); }
  fresh() {
    this.world = new World({ gravity: new Vec2(0, -TUNE.gravity), allowSleep: true });
    this.world.setContinuousPhysics?.(true);
    this.t = 0; this.fallen = new Set(); this.drop = null; this.push = null; this.birds = [];
    this.pavement = this.world.createBody(); this.pavement.createFixture(new Box(40, 1, new Vec2(0, -1), 0), { friction: 0.8 }); this.pavement.setUserData('pavement');
    this.stand = this.world.createBody(); this.stand.createFixture(new Box(TUNE.wide / 2, 0.5, new Vec2(0, FLOOR - 0.5), 0), { friction: TUNE.friction }); this.stand.setUserData('stand');
    this.world.on('begin-contact', c => {
      for (const f of [c.getFixtureA(), c.getFixtureB()]) { const q = f.getBody().getUserData(); if (q?.air) q.air = false; }
      const a = c.getFixtureA().getBody(), b = c.getFixtureB().getBody(), it = a === this.pavement ? b.getUserData() : b === this.pavement ? a.getUserData() : null;
      if (it?.kind && !this.fallen.has(it.id)) { this.fallen.add(it.id); this.events.push({ k: 'fell', id: it.id, kind: it.kind }); }
    });
    this.world.on('post-solve', (c, imp) => {
      const n = Math.max(...imp.normalImpulses.slice(0, 2).map(v => v || 0)); if (n < 1.2) return;
      const p = c.getWorldManifold(null)?.points?.[0], a = c.getFixtureA().getBody().getUserData(), b = c.getFixtureB().getBody().getUserData();
      this.events.push({ k: 'hit', a: a?.id, b: b?.id, force: n, x: p?.x ?? 0, y: p?.y ?? 0 });
    });
  }
  body(kind, x, y, a, id = this.nextId++) {
    const d = ITEMS[kind], b = this.world.createDynamicBody({ position: new Vec2(x, y), angle: a, linearDamping: TUNE.drag, angularDamping: d.damp ?? TUNE.damp }), dens = d.mass / d.parts.reduce((s, p) => s + area(p), 0);
    shapesOf(kind).forEach(s => b.createFixture(s, { density: dens, friction: TUNE.friction, restitution: d.bounce }));
    const it = { id, kind, body: b, grease: 0 }; b.setUserData(it); this.nextId = Math.max(this.nextId, id + 1); this.items.push(it); return it;
  }
  get(id) { return this.items.find(i => i.id === id); }
  remove(id) { const it = this.get(id); if (!it) return; this.world.destroyBody(it.body); this.items = this.items.filter(i => i !== it); this.fallen.delete(id); if (this.drop?.id === id) this.drop = null; }

  // ---- placing ----
  clear(kind, x, y, a) {
    const xf = new Transform(new Vec2(x, y), a), r = reach(kind, a), S = shapesOf(kind);
    if (y + r.down < 0) return false;
    for (let b = this.world.getBodyList(); b; b = b.getNext()) {
      if (b.getUserData() === 'pavement' || b.getUserData()?.thing) continue;
      const p = b.getPosition(); if (b !== this.stand && Math.abs(p.x - x) > r.x + 1.5) continue;
      for (let f = b.getFixtureList(); f; f = f.getNext()) for (const s of S) if (testOverlap(s, 0, f.getShape(), 0, xf, b.getTransform())) return false;
    }
    return true;
  }
  // Where the item would come to rest if lowered straight down from height y. ok is false when it's already inside something.
  below(kind, x, y, a) {
    let ok = this.clear(kind, x, y, a), at = y;
    if (!ok) at = this.top() + 1.6;
    let lo = at; while (lo > -1 && this.clear(kind, x, lo, a)) { at = lo; lo -= 0.08; }
    for (let i = 0; i < 5; i++) { const m = (at + lo) / 2; if (this.clear(kind, x, m, a)) at = m; else lo = m; }
    return { ok, y: at };
  }
  top() { let y = FLOOR; for (const it of this.items) if (!this.fallen.has(it.id) && !it.air) y = Math.max(y, it.body.getPosition().y + reach(it.kind, it.body.getAngle()).up); return y; }
  release(kind, x, y, a, grease = 0, fly = false) {
    const land = this.below(kind, x, y, a); if (fly) { const it = this.body(kind, x, Math.max(y, land.y + 0.05), a); if (grease) this.grease(it, grease); it.air = true; it.land = land.y; it.body.setGravityScale(0); it.hop = ITEMS[kind].hop ? 0.7 + this.random() : 0; return it; }
    const it = this.body(kind, x, land.y + (land.y + TUNE.lift > y && land.ok ? Math.max(0, y - land.y) : TUNE.lift), a);
    if (grease) this.grease(it, grease);
    this.drop = { id: it.id, t: 0, quiet: 0, hop: ITEMS[kind].hop ? 0.5 + this.random() : 0 }; return it;
  }
  grease(it, friction) { it.grease = 1; for (let f = it.body.getFixtureList(); f; f = f.getNext()) f.setFriction(friction); for (let c = it.body.getContactList(); c; c = c.next) c.contact.resetFriction(); }

  // ---- time ----
  step() {
    this.t += STEP;
    this.shove();
    // Something just let go comes down quickly but lands gently, wherever it was dropped from.
    for (const it of this.items) { if (it.air) { const v = Math.max(3, (it.body.getPosition().y - it.land) * 7); it.body.setLinearVelocity(new Vec2(0, -v)); it.body.setAngularVelocity(0); } else if (it.air === false) { delete it.air; it.body.setGravityScale(1); const v = it.body.getLinearVelocity(); if (v.y < -TUNE.touch) it.body.setLinearVelocity(new Vec2(v.x, -TUNE.touch)); } else if (it.hop && (it.hop -= STEP) <= 0) { it.hop = 0; this.jump(it); } }
    if (this.drop) {
      const d = this.drop, it = this.get(d.id); d.t += STEP;
      if (d.hop && d.t >= d.hop && it) { d.hop = 0; this.jump(it); }
      d.quiet = this.moving() ? 0 : d.quiet + STEP;
    }
    for (let i = 0; i < TUNE.sub; i++) this.world.step(STEP / TUNE.sub, 8, 3);
    for (const th of this.things) { th.life -= STEP; if (th.life <= 0) { this.world.destroyBody(th.body); th.gone = true; } }
    if (this.things.length) this.things = this.things.filter(t => !t.gone);
  }
  // Is this going down right in the middle of whatever is under it? y is where it comes to rest.
  neat(kind, x, y, a) {
    const r = reach(kind, a); let mid = 0, best = FLOOR - 0.2; for (const it of this.items) { if (it.air || this.fallen.has(it.id)) continue; const p = it.body.getPosition(), q = reach(it.kind, it.body.getAngle()), up = p.y + q.up; if (Math.abs(p.x - x) < r.x + q.x && p.y < y && up > best) { best = up; mid = p.x; } }
    return Math.abs(x - mid) < TUNE.neat && y + r.down > best - 0.45;
  }
  // While somebody builds against the clock, the tower sets from the bottom up, so a wobble costs the top and not the lot.
  // Sabotage shakes it loose again. A neat drop sets everything beneath it straight away.
  firm() {
    const under = this.top() - TUNE.loose, neat = Math.max(-9, ...this.items.filter(it => it.neat && it.air === undefined).map(it => it.body.getPosition().y - 0.1)); for (const it of this.items) {
      const b = it.body; if (it.set || it.air !== undefined || this.fallen.has(it.id)) continue; const v = b.getLinearVelocity(); it.rest = Math.hypot(v.x, v.y) < 0.12 && Math.abs(b.getAngularVelocity()) < 0.12 ? (it.rest || 0) + STEP : 0;
      const y = b.getPosition().y; if ((it.rest > TUNE.sets && y < under || it.rest > 0.1 && y < neat) && this.under(it).length) { it.set = true; b.setType('static'); }
    }
  }
  get free() { return this.items.filter(it => !it.set).length; }
  // What an item rests on, as long as that is solid too.
  under(it) { const L = [], y = it.body.getPosition().y; for (let c = it.body.getContactList(); c; c = c.next) if (c.contact.isTouching() && (c.other === this.stand || c.other.getUserData()?.set && c.other.getPosition().y < y)) L.push(c.other); return L; }
  loosen(y) { for (const it of this.items) if (it.set && it.body.getPosition().y >= y) { it.set = it.neat = false; it.rest = 0; it.body.setType('dynamic'); it.body.setAwake(true); } }
  jump(it) { const m = it.body.getMass(), way = this.random() < 0.5 ? -1 : 1; if (Math.abs(it.body.getLinearVelocity().y) < 0.6) { it.body.applyLinearImpulse(new Vec2(way * m * (0.3 + this.random() * 0.5), m * 2.4), it.body.getPosition(), true); this.events.push({ k: 'hop', id: it.id }); } }
  moving() { return this.items.some(it => { const b = it.body; if (!b.isAwake()) return false; const v = b.getLinearVelocity(); return Math.hypot(v.x, v.y) > TUNE.still || Math.abs(b.getAngularVelocity()) > TUNE.still; }); }
  // 'falling' while it settles, then 'stands', 'slip' or 'collapse'. A collapse counts at any time, even before the drop.
  verdict() {
    if (this.fallen.size > 1) return 'collapse';
    const d = this.drop; if (!d) return 'falling';
    if (d.t < TUNE.least || (d.quiet < TUNE.stillFor && d.t < TUNE.most)) return 'falling';
    return this.fallen.size ? 'slip' : 'stands';
  }
  settle() { this.drop = null; for (const id of [...this.fallen]) this.remove(id); }
  onEnd(it) { return !!ITEMS[it.kind].end && deg(it.body.getAngle()) < 15; }
  // How far the tower leans, from 0 (straight) to about 1 (going over): where the weight is, against what holds it up.
  lean() {
    let m = 0, x = 0, spin = 0; for (const it of this.items) { const w = ITEMS[it.kind].mass, v = it.body.getLinearVelocity(); m += w; x += w * it.body.getWorldCenter().x; spin = Math.max(spin, Math.hypot(v.x, v.y)); }
    return m ? Math.min(1, Math.abs(x / m) / (TUNE.wide / 2) * 0.7 + Math.min(0.6, spin * 0.25)) : 0;
  }

  // ---- sabotage. half is 1, or 0.5 for the third one in a turn ----
  shoe(x, y, way, half = 1) {
    this.loosen(y - 0.9);
    const b = this.world.createDynamicBody({ position: new Vec2(x - way * 0.35, y), angle: this.random() * 6, bullet: true, angularVelocity: -way * 6 }); b.createFixture(new Box(0.16, 0.08), { density: TUNE.shoeMass * half * shoeFor(this.free) / 0.0512, friction: 0.4, restitution: 0.2 });
    b.setLinearVelocity(new Vec2(way * TUNE.shoeSpeed, 0.6)); const th = { id: this.nextId++, thing: 'shoe', body: b, life: 1.4 }; b.setUserData(th); this.things.push(th); return th;
  }
  gust(way, half = 1) { this.loosen(this.top() - 3.2); this.push = { t: 0, way, half, n: this.free }; }
  // A pigeon sits on the item under x and flaps. shoo() sends it off early.
  pigeon(x, half = 1) {
    let best = null, y = -1; for (const it of this.items) { const r = reach(it.kind, it.body.getAngle()), p = it.body.getPosition(); if (Math.abs(p.x - x) < r.x + 0.1 && p.y + r.up > y && !this.fallen.has(it.id)) { y = p.y + r.up; best = it; } }
    if (!best) best = this.items[this.items.length - 1]; if (!best) return null;
    this.loosen(best.body.getPosition().y - 1.2); const p = best.body.getPosition(), r = reach(best.kind, best.body.getAngle()), bird = { id: this.nextId++, on: best.id, at: best.body.getLocalPoint(new Vec2(Math.max(p.x - r.x * 0.8, Math.min(p.x + r.x * 0.8, x)), p.y + r.up)), t: 0, flaps: 0, taps: 0, half, way: this.random() < 0.5 ? -1 : 1 };
    this.birds.push(bird); return bird;
  }
  shoo(id) { const b = this.birds.find(b => b.id === id); if (b && ++b.taps >= 3) { this.birds = this.birds.filter(q => q !== b); this.events.push({ k: 'shooed', id }); } }
  shove() {
    const g = this.push;
    if (g) {
      g.t += STEP; const s = Math.sin(Math.min(1, g.t / TUNE.gustTime) * Math.PI), H = Math.max(1, this.top() - FLOOR), k = TUNE.gust * g.half * s * gustFor(g.n);
      for (const it of this.items) { const b = it.body, h = Math.max(0, b.getPosition().y - FLOOR) / H; b.applyForceToCenter(new Vec2(g.way * k * b.getMass() * (0.35 + h), 0), true); }
      if (g.t >= TUNE.gustTime) this.push = null;
    }
    for (const b of this.birds) {
      b.t += STEP; const it = this.get(b.on); if (!it || this.fallen.has(b.on)) { b.done = true; continue; }
      if (b.flaps < 3 && b.t > 0.9 + b.flaps * 0.7) {
        b.flaps++; b.way = -b.way || 1; const n = this.free, way = b.flaps === 2 ? -b.way : b.way;
        it.body.applyLinearImpulse(new Vec2(way * TUNE.pigeon * b.half * pigeonFor(n) * Math.min(5, it.body.getMass()), 0), it.body.getWorldPoint(b.at), true); this.events.push({ k: 'flap', id: b.id, way });
      }
      if (b.t > 3) b.done = true;
    }
    if (this.birds.some(b => b.done)) this.birds = this.birds.filter(b => !b.done);
  }
  busy() { return !!this.push || this.birds.length > 0 || this.things.length > 0; }

  // ---- saving, for the next turn, a reload or a new host ----
  save() { return { n: this.nextId, items: this.items.map(it => { const p = it.body.getPosition(), r = v => Math.round(v * 1e4) / 1e4; return [it.id, it.kind, r(p.x), r(p.y), r(it.body.getAngle()), it.grease]; }) }; }
  load(s) { this.items = []; this.things = []; this.fresh(); for (const [id, kind, x, y, a, g] of s.items) { const it = this.body(kind, x, y, a, id); if (g) this.grease(it, TUNE.grease); it.body.setAwake(false); } this.nextId = Math.max(s.n, this.nextId); }
}
// How hard a gust, a flap and a shoe are for a tower of n items, so that they fell about 5% of towers at 6 items, 20% at
// 12 and 30% at 15. Set with sources/wobble-tower/sabotage.mjs.
export const FORCE = { gust: [[1, 3], [6, 2.8], [12, 1.1], [15, 0.75]], pigeon: [[1, 1], [6, 1], [12, 0.7], [15, 0.6]], shoe: [[1, 0.5], [6, 0.45], [12, 0.2], [15, 0.15]] };
const at = (L, n) => { if (n <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (n <= L[i][0]) { const [a, x] = L[i - 1], [b, y] = L[i]; return x + (y - x) * (n - a) / (b - a); } return L[L.length - 1][1]; };
export const gustFor = n => at(FORCE.gust, n), pigeonFor = n => at(FORCE.pigeon, n), shoeFor = n => at(FORCE.shoe, n);
