// The courses. A hole is laid like a road: each step adds a piece of floor in front of the last one and turns with it.
// Everything ends up as flat data: x and y across the ground, h for height. Kerbs are built automatically along every
// floor edge that doesn't meet another floor (see course.js). Distances are in ball-and-a-bit steps; a lane is 3.2 wide.
import { sin, cos, PI, TAU } from './maths.js';

const T8 = 0.41421356237309503;                    // an octagon's half side, for a middle-to-side distance of 1
export class Road {
  constructor(course, name, par, w = 1.6) {
    this.H = { course, name, par, tee: [0, 1], cup: null, floors: [], gaps: [], blocks: [], walls: [], mills: [], gates: [], bumpers: [], rotors: [], sliders: [], rails: [], boosts: [], patches: [], jets: [], boxes: [], mirrors: [], cracks: [], eyes: [], lifts: [], way: [[0, 1, 0]] };
    this.x = this.y = this.h = this.a = 0; this.w = w; this.open = false; this.main = true; this.aim();
  }
  aim() { this.fx = sin(this.a); this.fy = cos(this.a); this.rx = this.fy; this.ry = -this.fx; }
  // A place measured from the start of the last piece: steps to the right, and steps ahead.
  pt(side, ahead) { const o = this.o; return [o.x + o.rx * side + o.fx * ahead, o.y + o.ry * side + o.fy * ahead]; }
  keep() { this.hill = null; this.o = { x: this.x, y: this.y, h: this.h, a: this.a, w: this.w, fx: this.fx, fy: this.fy, rx: this.rx, ry: this.ry }; }
  step(x, y, h) { this.x = x; this.y = y; this.h = h; if (this.main) this.H.way.push([x, y, h]); }
  floor(p, dh, L, o) { const gx = this.fx * dh / L, gy = this.fy * dh / L; this.H.floors.push({ p, c: this.h - gx * this.x - gy * this.y, gx, gy, ...o }); }
  // Straight on. w: a width for this piece only. dh: climb. s: surface. belt: speed to the right and ahead. over: a bridge.
  go(L, { w = this.w, dh = 0, s, belt, over } = {}) {
    this.keep(); this.o.w = w; const o = {}; if (s) o.s = s; if (over) o.over = 1; if (belt) o.belt = [this.rx * belt[0] + this.fx * belt[1], this.ry * belt[0] + this.fy * belt[1]];
    this.floor([this.pt(-w, 0), this.pt(w, 0), this.pt(w, L), this.pt(-w, L)], dh, L, o);
    if (this.open) { this.H.gaps.push([...this.pt(-w, 0), ...this.pt(w, 0)]); this.open = false; }
    this.step(...this.pt(0, L), this.h + dh); return this;
  }
  width(w) { this.w = w; return this; }
  // Round a corner: degrees to the right (or minus for left), with r steps between the inside kerb and the middle of the turn.
  turn(deg, r = 0.7, o = {}) {
    this.keep(); const w = this.w, sg = deg > 0 ? 1 : -1, n = Math.round(Math.abs(deg) / 15), cx = this.x + sg * this.rx * (w + r), cy = this.y + sg * this.ry * (w + r), a0 = this.a, da = deg / 180 * PI / n;
    const at = (k, d) => { const a = a0 + da * k; return [cx - sg * cos(a) * d, cy + sg * sin(a) * d]; };
    for (let k = 0; k < n; k++) { const i0 = at(k, r), i1 = at(k + 1, r), o0 = at(k, r + 2 * w), o1 = at(k + 1, r + 2 * w); this.floor(sg > 0 ? [o0, i0, i1, o1] : [i0, o0, o1, i1], 0, 1, o); if (k % 2 || k === n - 1) this.step(...at(k + 1, r + w), this.h); }
    this.a = a0 + deg / 180 * PI; this.aim(); return this;
  }
  // An eight-sided room. Leaves by the side that is deg to the right of straight on.
  room(deg = 0, o = {}) {
    this.keep(); const a = this.w / T8, b = this.w, c = this.pt(0, a), P = (s, f) => [c[0] + this.rx * s + this.fx * f, c[1] + this.ry * s + this.fy * f];
    this.floor([P(-b, -a), P(b, -a), P(a, -b), P(a, b), P(b, a), P(-b, a), P(-a, b), P(-a, -b)], 0, 1, o); this.mid = a;
    if (deg) { const s = deg > 0 ? 1 : -1; if (this.main) this.H.way.push([...P(-s * a * 0.45, a * 0.1), this.h]); } else if (this.main) this.H.way.push([...P(a * 0.5, 0), this.h]);
    this.a += deg / 180 * PI; this.aim(); this.step(c[0] + this.fx * a, c[1] + this.fy * a, this.h); return this;
  }
  // Nothing at all: fly across it.
  gap(L, dh = 0) { this.keep(); this.H.gaps.push([...this.pt(-this.w, 0), ...this.pt(this.w, 0)]); this.open = true; this.step(...this.pt(0, L), this.h + dh); return this; }
  // A cracking floor: rows of three tiles over nothing. Some of them break under a ball, see start in sim.js for which.
  crack(rows, { w = 2.4, cols = 3 } = {}) {
    this.keep(); this.o.w = w; const s = 2 * w / cols, first = this.H.cracks.reduce((t, q) => t + q.rows * q.cols, 0);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) this.floor([this.pt(-w + c * s, r * s), this.pt(-w + c * s + s, r * s), this.pt(-w + c * s + s, r * s + s), this.pt(-w + c * s, r * s + s)], 0, 1, { tile: first + r * cols + c, over: 1 });
    this.H.cracks.push({ first, rows, cols, a: this.pt(0, 0), b: this.pt(0, rows * s) }); this.step(...this.pt(0, rows * s), this.h); return this;
  }
  // A drawbridge, L long, over nothing. It goes up for a while every few seconds: nothing gets on, and whatever is on it rolls off.
  lift(L = 2.8, { every = 6, up = 2.6, ph = 0, w = this.w } = {}) {
    this.keep(); this.o.w = w; this.floor([this.pt(-w, 0), this.pt(w, 0), this.pt(w, L), this.pt(-w, L)], 0, 1, { lift: 1, over: 1 }); const [x, y] = this.pt(0, L / 2);
    this.H.lifts.push({ x, y, h: this.h, fx: this.fx, fy: this.fy, a: this.a, L, w, every, up, ph }); this.step(...this.pt(0, L), this.h); return this;
  }
  // Something that shuts the whole lane for a while: a barrier that comes down, or doors that slide.
  bar(f, look, { every = 4, on = 1.7, ph = 0 } = {}) { const w = this.o.w, [x, y] = this.pt(0, f); this.H.gates.push({ a: this.pt(-w, f), b: this.pt(w, f), every, on, ph, look, x, y, half: w, turn: this.o.a }); return this; }
  // A road or a tramway across the lane, with something driving to and fro on it. bar: a barrier in front that comes down while it passes.
  cross(f, look, { sp = 0.8, ph = 0, w = 2.2, d = 1, reach = this.o.w + 1.7, bar } = {}) {
    this.slide(0, f, w, d, reach, sp, ph, look); Object.assign(this.H.sliders[this.H.sliders.length - 1], { road: look === 'tram' ? 'rails' : 'road', lane: this.o.w }); const on = bar === true ? 1.9 : bar;
    return on ? this.bar(f - d / 2 - 0.75, 'boom', { every: PI / sp, on, ph: (ph / sp) + on / 2 }) : this;
  }
  // The giant's gaze: a circle of light, r wide, that goes to and fro. side and ahead: how far it goes from here, each way.
  eye(s, f, side, ahead, { r = 1.7, sp = 1.1, ph = 0 } = {}) { const [x, y] = this.pt(s, f), o = this.o; this.H.eyes.push({ x, y, dx: o.rx * side + o.fx * ahead, dy: o.ry * side + o.fy * ahead, sp, ph, r }); return this; }
  // A round green for the cup, r steps from its middle to its edge. this.mid is how far in the middle is.
  bay(r = 3, o = {}) {
    this.keep(); const w = this.w, d = Math.sqrt(r * r - w * w), P = [this.pt(-w, 0), this.pt(w, 0)], a = Math.asin(w / r), n = 14;
    for (let i = 1; i < n; i++) { const q = a + (TAU - 2 * a) * i / n; P.push(this.pt(r * sin(q), d - r * cos(q))); }
    this.floor(P, 0, 1, o); this.mid = d; this.step(...this.pt(0, d + r), this.h); return this;
  }
  slope(L, dh, o) { return this.go(L, { ...o, dh }); }
  // A flat piece of floor through these corners: [steps to the right, ahead, up], measured from the start of the last piece.
  tilt(...list) {
    const q = list.map(([s, f, h]) => [...this.pt(s, f), this.o.h + h]), [a, b, c] = q, ux = b[0] - a[0], uy = b[1] - a[1], uh = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vh = c[2] - a[2], D = ux * vy - uy * vx, gx = (uh * vy - vh * uy) / D, gy = (ux * vh - vx * uh) / D;
    this.H.floors.push({ p: q.map(([x, y]) => [x, y]), c: a[2] - gx * a[0] - gy * a[1], gx, gy });
  }
  // A hill with a flat top, a wide and b long, in the middle of a green. With dh below nothing it is a hollow.
  mound(dh, { w = 2.8, L = 7, a = 1.1, b = 1.1 } = {}) {
    this.keep(); this.o.w = w; const m = L / 2, O = [[-w, 0, 0], [w, 0, 0], [w, L, 0], [-w, L, 0]], I = [[-a, m - b, dh], [a, m - b, dh], [a, m + b, dh], [-a, m + b, dh]]; this.tilt(...I); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.tilt(O[i], O[j], I[j], I[i]); }
    if (this.main) this.H.way.push([...this.pt(0, m - b), this.h + dh], [...this.pt(0, m + b), this.h + dh]); this.step(...this.pt(0, L), this.h); this.hill = dh; return this;
  }
  // A stretch that leans: one side (1 is the right, -1 the left) rises to d half way along and comes down again.
  lean(L, side, d, w = this.w) {
    this.keep(); this.o.w = w; const M = [side * w, L / 2, d], A = [-w, 0, 0], B = [w, 0, 0], C = [w, L, 0], D = [-w, L, 0];
    if (side > 0) { this.tilt(A, B, M); this.tilt(M, C, D); this.tilt(A, M, D); } else { this.tilt(A, B, M); this.tilt(B, C, M); this.tilt(C, D, M); }
    if (this.main) this.H.way.push([...this.pt(0, L / 2), this.h + d / 2]); this.step(...this.pt(0, L), this.h); return this;
  }
  fork() { const s = { x: this.x, y: this.y, h: this.h, a: this.a, w: this.w }; this.main = false; return s; }
  // Start a side road from the right-hand edge of the last piece, f steps along it.
  exit(f, w) { const [x, y] = this.pt(this.o.w, f); this.x = x; this.y = y; this.a += PI / 2; this.w = w; this.aim(); return this; }
  back(s) { Object.assign(this, s); this.main = true; this.aim(); return this; }

  bump(...list) { for (const [s, f, r = 0.42] of list) this.H.bumpers.push([...this.pt(s, f), r]); return this; }
  gift(...list) { for (const [s, f] of list) this.H.boxes.push(this.pt(s, f)); return this; }
  boost(s, f, v = 12) { const [x, y] = this.pt(s, f); this.H.boosts.push({ x, y, r: 0.8, d: [this.o.fx, this.o.fy], v, a: this.o.a }); return this; }
  // Throws a ball up and ahead. every: seconds from one blow to the next, on: how long each lasts. Without them it always works.
  jet(s, f, { v = 7, up = 6, every = 0, on = 0, ph = 0, r = 1.25 } = {}) { const [x, y] = this.pt(s, f); this.H.jets.push({ x, y, r, d: [this.o.fx, this.o.fy], v, up, every, on, ph, a: this.o.a }); return this; }
  patch(s, f, r, k = 'glue') { const [x, y] = this.pt(s, f); this.H.patches.push({ x, y, r, s: k }); return this; }
  spin(s, f, arms, len, w, look) { const [x, y] = this.pt(s, f); this.H.rotors.push({ x, y, arms, len, w, look }); return this; }
  slide(s, f, w, d, reach, sp, ph, look) { const [x, y] = this.pt(s, f), o = this.o; this.H.sliders.push({ x, y, w, d, dx: o.rx * reach, dy: o.ry * reach, sp, ph, look, a: o.a, fx: o.fx, fy: o.fy, rx: o.rx, ry: o.ry }); return this; }
  wall(...list) { for (const [a, b, c, d] of list) this.H.walls.push([...this.pt(a, b), ...this.pt(c, d)]); return this; }
  block(s0, f0, s1, f1, top = 0.8, look = 'ice') { this.H.blocks.push({ p: [this.pt(s0, f0), this.pt(s1, f0), this.pt(s1, f1), this.pt(s0, f1)], top, look, a: this.o.a }); return this; }
  // A windmill across the lane. Its sails shut the door as they pass.
  mill(f, sails = 4, w = 0.95) {
    const d = 0.66, W = this.o.w; this.block(-W, f, -d, f + 1.6, 0.9, 'mill').block(d, f, W, f + 1.6, 0.9, 'mill'); const [x, y] = this.pt(0, f);
    this.H.gates.push({ a: this.pt(-d, f), b: this.pt(d, f), sails, w, shut: 0.34 }); this.H.mills.push({ x, y, a: this.o.a, half: W, sails, w }); return this;
  }
  // A funnel, a boost and a loop-the-loop.
  loop(r = 1.35, v = 11.5) {
    const w = this.w; this.go(3.2).wall([-w, 1.6, -0.66, 3.2], [w, 1.6, 0.66, 3.2]).boost(0, 2.5, v); this.go(5.8, { w: 0.66 });
    const pts = [[0, 1, 0]], n = 28; for (let i = 0; i <= n; i++) { const a = i / n * TAU; pts.push([-0.28 + 0.56 * i / n, 2.9 + (i / n - 0.5) * 0.3 + r * sin(a), r - r * cos(a)]); } pts.push([0, 4.8, 0]);
    this.H.rails.push({ pts: pts.map(([s, f, h]) => [...this.pt(s, f), h + this.o.h]), look: 'loop', side: [this.o.rx, this.o.ry] }); return this;
  }
  // A helter skelter down from the end of this platform.
  helter(turns, drop) {
    this.keep(); const r = 1.5, pts = [[0, -0.3, 0]], n = Math.round(turns * 20);
    this.H.walls.push([...this.pt(-this.w, -1.8), ...this.pt(-0.42, -0.5)], [...this.pt(this.w, -1.8), ...this.pt(0.42, -0.5)]);
    for (let i = 0; i <= n; i++) { const a = -PI / 2 + i / n * turns * TAU; pts.push([r * cos(a), 1.9 + r * sin(a), -(drop - 0.12) * i / n]); } pts.push([0, 4.8, -drop]);
    this.H.rails.push({ pts: pts.map(([s, f, h]) => [...this.pt(s, f), h + this.h]), look: 'slide', x: this.pt(0, 1.9)[0], y: this.pt(0, 1.9)[1], drop }); this.step(...this.pt(0, 4.4), this.h - drop); return this;
  }
  // Magic mirrors come in pairs: roll into one and you roll out of the other. A mirror's n is the way it faces.
  // This one ends the road, which starts again somewhere else: steps to the right and ahead, turned by deg.
  warp(side, ahead, deg = 0, dh = 0) {
    this.keep(); const o = this.o, from = { x: o.x, y: o.y, h: o.h, n: [-o.fx, -o.fy] }, [x, y] = this.pt(side, ahead); this.a += deg / 180 * PI; this.aim(); this.step(x, y, o.h + dh);
    return this.pair(from, { x, y, h: o.h + dh, n: [this.fx, this.fy] });
  }
  pair(a, b) { this.H.mirrors.push(a, b); return this; }
  // A mirror standing at a place on the last piece, facing deg to the right of straight on.
  glass(s, f, deg) { const [x, y] = this.pt(s, f), a = this.o.a + deg / 180 * PI; return { x, y, h: this.o.h, n: [sin(a), cos(a)] }; }
  // The same for a side of the last eight-sided room.
  pane(deg) { const a = deg / 180 * PI, m = this.mid; return this.glass(sin(a) * m, m + cos(a) * m, deg + 180); }
  // A glass pipe through these places: [x, y, h].
  pipe(...pts) { this.H.rails.push({ pts, look: 'pipe', two: true }); return this; }
  at(s, f, h = this.o.h) { return [...this.pt(s, f), h]; }
  cup(s, f) { this.H.cup = this.pt(s, f); const up = this.hill || 0; this.H.way.length -= up ? 2 : 1; this.H.way.push([...this.H.cup, this.h + up]); return this.H; }
}

// hard: 1 to 3, from how far over par the normal test robot is there (see robots.sh).
export const COURSES = [
  { id: 'pier', hard: 2, name: 'The Pier', blurb: 'Windmills, arcade bumpers and a long way down' },
  { id: 'bakery', hard: 2, name: 'The Bakery', blurb: 'Whisks, conveyor belts and slippery icing' },
  { id: 'snow', hard: 1, name: 'The Snow Globe', blurb: 'Ice, penguins and loop-the-loops' },
  { id: 'haunt', hard: 1, name: 'The Haunted House', blurb: 'Magic mirrors, and ghosts that come and go' },
  { id: 'moon', hard: 3, name: 'The Moon Base', blurb: 'Half the gravity, so jumps go twice as far' },
  { id: 'dino', hard: 1, name: 'Dino Valley', blurb: 'Hills, geysers and a volcano to climb' },
  { id: 'toys', hard: 3, name: 'The Toy Box', blurb: 'Trampolines, trains and wind-up robots' },
  { id: 'london', hard: 2, name: 'London', blurb: 'Red buses, phone boxes and a bridge that lifts' },
  { id: 'zurich', hard: 2, name: 'Zurich', blurb: 'Trams, cheese and a long way up the mountain' },
  { id: 'mall', hard: 2, name: 'The Shopping Mall', blurb: 'Escalators, sliding doors and runaway trolleys' }
];

const pier = (...a) => new Road(0, ...a), bakery = (...a) => new Road(1, ...a), snow = (...a) => new Road(2, ...a), haunt = (...a) => new Road(3, ...a), moon = (...a) => new Road(4, ...a), dino = (...a) => new Road(5, ...a), toys = (...a) => new Road(6, ...a), london = (...a) => new Road(7, ...a), zurich = (...a) => new Road(8, ...a), mall = (...a) => new Road(9, ...a);
export const HOLES = [
  // ---- The Pier. The first six holes of the first five places. Later holes are at the end, because a hole's number never changes.
  pier('Gangplank', 3).go(5).slope(2.5, 0.6).go(3).gift([0, 1.5]).slope(2.5, -0.6).turn(90, 1).go(7, { w: 2.4 }).bump([-1.2, 2.4], [1.2, 2.4], [0, 4.6, 0.5])
    .turn(-90, 1).go(4).go(6.5, { w: 2.6 }).bump([-1.7, 4], [1.7, 4]).gift([2, 5.6]).cup(0, 4.4),

  pier('Mill Road', 4).go(5.5).go(5).mill(2.2).turn(90).go(4).go(5, { w: 2.6 }).slide(-1, 1.6, 0.9, 0.9, 1.2, 1.2, 0, 'crate').slide(1, 3.4, 0.9, 0.9, 1.2, 1.2, 3, 'crate').gift([0, 2.5])
    .turn(-90).go(6).mill(3, 3, -1.25).turn(-45, 1).go(3).go(6, { w: 2.8 }).bump([0, 2, 0.5]).gift([-2, 5]).cup(1.2, 4.4),

  pier('Penny Arcade', 5).go(4, { w: 2.4 }).go(13, { w: 4 }).bump([-1.7, 3, 0.52], [1.7, 3, 0.52], [0, 5, 0.6], [-2.8, 5.6], [2.8, 5.6], [-1.6, 7.6, 0.5], [1.6, 7.6, 0.5], [0, 9.6, 0.55], [-2.9, 9.6], [2.9, 9.6]).wall([-4, 11.4, -1.6, 13], [4, 11.4, 1.6, 13]).gift([-3.3, 7.6], [3.3, 7.6])
    .go(3).boost(0, 1.4, 10).slope(3, 0.7).gap(2.2, -0.7).go(12, { w: 3.6 }).bump([-1.4, 4.6], [1.4, 4.6], [-2.6, 6.8], [2.6, 6.8], [0, 6.8, 0.5], [-1.2, 9.2, 0.36], [1.2, 9.2, 0.36]).gift([-2.8, 10.8], [2.8, 10.8]).cup(0, 10.6),

  (() => {
    const p = pier('Island Hopping', 4).go(6.5).gift([-1, 5.4]); const s = p.fork();
    p.exit(5, 0.8).go(3.2).turn(-90).go(6.4).turn(-90).go(2.6); p.back(s);                    // the dry way round is narrow, and slower
    return p.slope(2, 0.7).gap(2.7, -0.7).go(7, { w: 2.2 }).bump([0, 4.4, 0.5]).gift([1.5, 5.8]).slope(2, 0.7, { w: 1.6 }).gap(2.5, -0.7).go(6, { w: 2.6 }).turn(-90, 1).go(3).slope(2, 0.7).gap(2.6, -0.7).go(7, { w: 2.8 }).bump([-1.4, 3.6], [1.4, 3.6]).cup(0, 5);
  })(),

  pier('Helter Skelter', 4).go(4.5).slope(4, 1.3).turn(90, 1).go(3).gift([0, 1.5]).slope(4, 1.3).turn(90, 1).go(5).slide(0, 1.8, 1, 0.8, 1, 1.4, 0, 'crate').helter(2.5, 2.6)
    .go(6, { w: 2.4 }).bump([-0.35, 3, 0.45]).gift([-1.8, 5]).turn(90, 1).go(5.5, { w: 2.4 }).bump([1.2, 2]).cup(-0.8, 3.8),

  pier('The Carousels', 4).go(4.5).room(0).spin(0, 3.86, 3, 2.8, 0.8, 'carousel').gift([-3.1, 3.86]).go(3.5).turn(45, 1).go(3).room(-45).spin(0, 3.86, 4, 2.8, -0.75, 'carousel').gift([3.1, 3.86])
    .go(4).bump([-0.8, 2.4, 0.36], [0.8, 2.4, 0.36]).go(5.5, { w: 2.6 }).bump([0, 2.2]).cup(0, 4),

  // ---- The Bakery
  bakery('Three Tier Cake', 3).go(5).slope(3, 0.8).room(90).bump([-1.9, 4.9], [-0.8, 5.9]).slope(3, 0.8).room(-90).bump([1.9, 4.9], [0.8, 5.9]).gift([2.6, 2.6]).slope(3, 0.8).room(0).bump([-1.8, 4.8, 0.36], [1.8, 4.8, 0.36], [0, 6.5, 0.4]).gift([2.7, 2.6]).cup(0, 4.3),

  bakery('Bun Belts', 4, 1.9).go(4).go(5, { belt: [0, 3] }).go(3).go(2.6, { belt: [2.4, 0.9] }).wall([1.2, 0, 1.2, 2.6]).go(2).go(2.6, { belt: [-2.4, 0.9] }).wall([-1.2, 0, -1.2, 2.6]).go(1.5).turn(90, 1).go(3).gift([0, 1.5])
    .go(6, { belt: [0, -2] }).bump([0, 3, 0.45]).go(1.5).turn(-90, 1).go(3).go(3, { belt: [0, 4] }).go(7, { w: 2.8 }).bump([-1.3, 3.4], [1.3, 3.4], [0, 6.2, 0.4]).gift([-2.2, 5.8]).cup(0, 4.8),

  bakery('Whisk Me Away', 4).go(4).go(15, { w: 3.2 }).spin(-1.4, 3, 2, 1.5, 1.8, 'whisk').spin(1.4, 6, 2, 1.5, -1.8, 'whisk').spin(-1.4, 9, 2, 1.5, 1.8, 'whisk').spin(1.4, 12, 2, 1.5, -1.8, 'whisk').patch(2, 2.6, 0.8).patch(-2.2, 6.2, 0.8).patch(-1.8, 12.6, 0.9).gift([2.5, 9], [-2.5, 9.6])
    .go(1).turn(90, 1).go(4).turn(90, 1).go(8, { w: 2.8 }).spin(0, 3, 3, 1.9, 1.3, 'whisk').gift([2.2, 6]).cup(0, 6.4),

  bakery('Toast Launch', 4).go(4.5).boost(0, 3.5, 11.5).slope(2.4, 0.95).gap(4.4, -0.25).go(8, { w: 2.8 }).bump([-1.4, 5], [1.4, 5]).gift([0, 5.6]).turn(-90, 1).go(5).boost(0, 3.8, 12).slope(2.4, 0.95).gap(5, -0.25)
    .go(7, { w: 3 }).patch(0, 5.4, 1).turn(90, 1).go(3).go(6, { w: 2.6 }).bump([-1, 2.6]).gift([-1.9, 5]).cup(1, 4.2),

  bakery('Rolling Pins', 4, 2.2).go(4).go(14).slide(0, 1.6, 2, 0.5, 1.15, 1.5, 0, 'pin').slide(0, 5, 2, 0.5, 1.15, 1.5, 2.1, 'pin').slide(0, 8.4, 2, 0.5, 1.15, 1.5, 4.2, 'pin').slide(0, 11.8, 2, 0.5, 1.15, 1.5, 0.6, 'pin').patch(0, 3.3, 0.7).gift([-1.7, 6.7], [1.7, 10.1])
    .turn(-90, 1).go(3).slope(3, 0.8).go(8).slide(0, 2, 2, 0.5, 1.15, 2, 0, 'pin').slide(0, 5.4, 2, 0.5, 1.15, 2, 3.1, 'pin').turn(-90, 1).go(5, { w: 2.6 }).bump([0, 4.4, 0.4]).cup(0, 3),

  (() => {
    const p = bakery('Sticky Toffee', 5, 1.5).go(9.5).patch(0, 7, 0.8), a = p.at(1.2, 4.4), a2 = p.at(0.5, 4.4), a3 = p.at(2.5, 4.4), a4 = p.at(3.2, 4.4); p.turn(180, 0.7).gift([0.8, 3]); p.pipe(a2, a, a3, a4);
    p.go(9).patch(0.4, 4.6, 0.7).slide(0, 2.4, 0.9, 0.7, 0.8, 1.5, 0, 'pin'); const b = p.at(-1.2, 7.2), b2 = p.at(-0.5, 7.2), b3 = p.at(-2.5, 7.2), b4 = p.at(-3.2, 7.2); p.turn(-180, 0.7).gift([-0.8, 3]); p.pipe(b2, b, b3, b4);
    return p.go(9.5).patch(-0.4, 5.4, 0.7).spin(0, 7.6, 2, 0.95, 1.6, 'whisk').turn(90, 1).go(6, { w: 2.4 }).bump([0, 2, 0.45]).cup(0, 4.2);
  })(),

  // ---- The Snow Globe
  snow('Fresh Powder', 4, 1.8).go(4.5).go(3, { s: 'ice' }).turn(45, 1.2, { s: 'ice' }).go(3, { s: 'ice' }).turn(-90, 1.2, { s: 'ice' }).go(3.5, { s: 'ice' }).gift([1, 2]).turn(90, 1.2, { s: 'ice' }).go(2).go(6, { w: 3, s: 'ice' }).block(-1, 2.4, 1, 3.4).gift([2.4, 4.8])
    .turn(-45, 1.2).go(3).go(6, { w: 2.6 }).bump([-1.3, 2.4], [1.3, 2.4]).cup(0, 4.4),

  snow('Penguin Crossing', 4).go(4.5).go(14, { w: 3.1, s: 'ice' })
    .slide(-1.5, 1.8, 0.75, 0.6, 1, 1.2, 0, 'penguin').slide(1.5, 1.8, 0.75, 0.6, 1, 1.2, 0, 'penguin').slide(0, 4.4, 0.75, 0.6, 2.2, -1.1, 1.6, 'penguin').slide(-1.5, 7, 0.75, 0.6, 1, 1.4, 3, 'penguin').slide(1.5, 7, 0.75, 0.6, 1, 1.4, 3, 'penguin').slide(0, 9.6, 0.75, 0.6, 2.2, -1.1, 0, 'penguin').slide(-1.5, 12, 0.75, 0.6, 1, 1.5, 1, 'penguin').slide(1.5, 12, 0.75, 0.6, 1, 1.5, 1, 'penguin').gift([-2.5, 5.7], [2.5, 10.8])
    .go(2).turn(-90, 1).slope(3, 0.7).go(3).gift([0, 1.5]).slope(3, -0.7).turn(90, 1).go(7, { w: 2.8 }).slide(0, 2.4, 0.75, 0.6, 1.7, 1.3, 0, 'penguin').bump([-1.6, 5], [1.6, 5]).cup(0, 5.2),

  snow('Loop the Loop', 4).go(3.5).loop(1.35).go(7, { w: 2.4 }).bump([-1, 3.4], [1, 3.4]).gift([1.7, 5.8]).turn(90, 1).go(3).loop(1.6, 13).go(5, { w: 2.4 }).turn(-90, 1).go(6.5, { w: 2.6 }).bump([1.2, 2.4], [-1.4, 3.4], [0, 5.8, 0.36]).gift([-2, 5.6]).cup(0.6, 4.4),

  snow('Avalanche', 5, 1.9).go(4.5).slope(3.5, 0.9).go(5).slide(0, 2.4, 0.9, 0.9, 1.1, 1.3, 0, 'snowball').gift([-1.3, 4.3]).turn(90, 1).slope(3.5, 0.9).go(5).slide(0, 2.4, 0.9, 0.9, 1.1, 1.6, 1, 'snowball').turn(90, 1).slope(3.5, 0.9).go(5).slide(-0.6, 1.4, 0.9, 0.9, 0.6, 1.6, 0, 'snowball').slide(0.6, 3.6, 0.9, 0.9, 0.6, 1.6, 2, 'snowball').gift([1.3, 4.5]).turn(-90, 1)
    .go(3).slope(3, 0.8).go(7, { w: 2.9 }).bump([-1.4, 3], [1.4, 3], [0, 6.2, 0.4]).cup(0, 4.6),

  snow('Frozen Ponds', 4).go(4.5).room(0, { s: 'ice' }).patch(0, 3.86, 1, 'felt').bump([-2, 5.6], [2, 5.6]).gift([0, 6.8]).go(3).room(90, { s: 'ice' }).slide(0, 3.4, 0.75, 0.6, 2.1, 1.1, 0, 'penguin').bump([-2.2, 5.4]).gift([-3, 3]).go(3).room(0, { s: 'ice' }).patch(0, 3.86, 1.2, 'felt').bump([-2.4, 3.86], [2.4, 3.86], [0, 6.5]).slide(0, 1.6, 0.75, 0.6, 1.4, 1.3, 0, 'penguin').cup(0, 3.86),

  (() => {
    const p = snow('Sleigh Ride', 6).go(11).gift([1, 4]).turn(90, 1).go(2).slope(5, 1.7).turn(90, 1).go(1).turn(90, 1).go(5, { over: 1 }).go(7, { over: 1 }).boost(0, 3, 10).gift([0, 5]);
    p.slope(2, 0.5).gap(3, -0.7).go(6, { w: 2.6 }).spin(0, 3, 2, 1.7, 1.2, 'candy').turn(90, 1).go(4).slope(3.6, -1.5, { s: 'ice' });
    return p.loop(1.5, 12.5).go(7, { w: 2.8 }).bump([-1.4, 3], [1.4, 3], [0, 6.2, 0.4]).gift([-2.3, 6.2]).cup(0, 4.6);
  })(),

  // ---- The Haunted House
  haunt('Front Gate', 3).go(5).go(5, { w: 2.4 }).slide(0, 2.6, 1, 0.7, 0.9, 1.1, 0, 'ghost').turn(90, 1).go(5).gift([0, 2]).warp(-2, 6, -90).go(5.5).turn(-90, 1).go(4).go(7, { w: 2.6 }).bump([-1.4, 3.2], [1.4, 3.2]).gift([2, 5.6]).cup(0, 5),

  (() => {
    const p = haunt('Hall of Mirrors', 4).go(6); const back = p.glass(-1.6, 3.4, 90); p.room(0); const wrong = p.pane(0), nook = p.pane(-45), right = p.pane(45); p.bump([-1.5, 3.2, 0.36], [1.5, 3.2, 0.36]);
    p.pair(wrong, back); const s = p.fork(); p.x -= 7; p.y += 1; p.w = 1.5; p.go(4); p.pair(nook, p.glass(0, 0, 0)).gift([0, 2.6]); p.back(s);      // straight on sends you back, and the left one is a present
    p.main = false; p.x += 7.5; p.y -= 3; p.main = true; p.H.way.pop(); p.H.way.push([right.x, right.y, 0], [p.x, p.y, 0]); p.go(4); p.pair(right, p.glass(0, 0, 0));
    return p.go(5, { w: 2.6 }).spin(0, 2.5, 3, 1.7, 1, 'bones').turn(90, 1).go(4).gift([0, 2]).warp(5, 3, 90).go(6.5, { w: 2.6 }).bump([0, 2.4, 0.5]).cup(0, 4.8);
  })(),

  haunt('Ghost Walk', 4).go(4.5).go(15, { w: 2.8 }).slide(-1.3, 2, 1, 0.7, 0.7, 1.1, 0, 'ghost').slide(1.3, 2, 1, 0.7, 0.7, 1.1, 3.1, 'ghost').slide(0, 5, 1, 0.7, 1.4, 1, 1.5, 'ghost').slide(-1.3, 8, 1, 0.7, 0.7, 1.2, 3, 'ghost').slide(1.3, 8, 1, 0.7, 0.7, 1.2, 0, 'ghost').slide(0, 11.4, 1, 0.7, 1.4, 1.1, 0, 'ghost').gift([-2.2, 6.6], [2.2, 12.8])
    .turn(-90, 1).go(4).slope(3, 0.7).go(5, { w: 2.2 }).slide(0, 2.5, 1.2, 0.7, 0.7, 1.3, 0, 'ghost').turn(90, 1).go(6.5, { w: 2.6 }).bump([-1.5, 2.6], [1.5, 2.6]).cup(0, 4.8),

  haunt('Down to the Cellar', 4).go(5).slope(3, -0.8).go(5, { w: 2.2 }).slide(0, 2.4, 1, 0.9, 1, 1.3, 0, 'barrel').turn(90, 1).slope(3, -0.8).go(5, { w: 2.2 }).slide(0, 2.4, 1, 0.9, 1, 1.6, 2, 'barrel').gift([1.4, 4.2]).turn(90, 1).go(4)
    .warp(-4.6, 1, 180, 1.6).go(4).slope(3, -0.8).go(8, { w: 2.8 }).slide(-1, 2.2, 1, 0.9, 0.8, 1.4, 0, 'barrel').slide(1, 4.2, 1, 0.9, 0.8, 1.4, 3, 'barrel').gift([-2.2, 6.6]).cup(0, 6.4),

  haunt('Pumpkin Patch', 4).go(4).go(13, { w: 3.8 }).bump([-2.2, 2.6, 0.55], [0, 3.4, 0.45], [2.2, 2.6, 0.55], [-1.2, 6, 0.6], [1.4, 6.4, 0.5], [-2.8, 8.6, 0.45], [2.9, 8.8, 0.45], [0, 9, 0.65]).wall([-3.8, 11.2, -1.6, 13], [3.8, 11.2, 1.6, 13]).gift([-3, 5.6], [3, 5.6])
    .go(3).boost(0, 1.6, 10.5).slope(2.6, 0.8).gap(3, -0.8).go(7, { w: 2.8 }).bump([-1.5, 4.4, 0.5], [1.5, 4.4, 0.5]).turn(-90, 1).go(4).go(7, { w: 3 }).bump([0, 2.2, 0.55], [-1.9, 4.2, 0.4], [1.9, 4.2, 0.4]).gift([-2.2, 6.2]).cup(0, 5.2),

  (() => {
    const p = haunt('Midnight in the Attic', 5).go(5).slope(4, 1.2).go(5, { w: 2.6 }).spin(0, 2.5, 2, 1.8, 1.3, 'bones').turn(-90, 1).go(5).slide(0, 2.4, 1.2, 0.7, 0.5, 1.2, 0, 'ghost'); const a = p.glass(1.6, 4, -90);
    p.turn(-90, 1).go(3.5).warp(7, 1, 180, 0.6); p.go(3).loop(1.4, 12); p.go(6, { w: 2.4 }).slide(0, 2.4, 1, 0.7, 1, 1.2, 0, 'ghost').gift([1.8, 4.6]); p.turn(90, 1).go(5); const b = p.glass(-1.6, 1.2, 90); p.pair(a, b);      // the mirror in the side wall is a short cut
    return p.warp(3, 5, 0, -0.6).go(7, { w: 2.8 }).bump([-1.4, 3], [1.4, 3], [0, 6.3, 0.4]).cup(0, 4.8);
  })(),

  // ---- The Moon Base. Everything here has half the gravity (see sim.js).
  moon('Lift Off', 3).go(5).boost(0, 3, 11).slope(2.5, 0.9).gap(5.5, -0.9).go(9, { w: 3.2 }).bump([-1.7, 5.4, 0.5], [1.7, 5.4, 0.5]).gift([0, 6.4]).turn(90, 1).go(4).go(7, { w: 2.8 }).bump([0, 2.4, 0.55]).cup(0.8, 4.9),

  moon('Saucer Alley', 4).go(4.5).go(14, { w: 2.9 }).slide(0, 2.2, 1.1, 1.1, 1.7, 1, 0, 'ufo').slide(0, 5.4, 1.1, 1.1, 1.7, -1.2, 1, 'ufo').slide(-1.4, 8.6, 1.1, 1.1, 0.8, 1.3, 0, 'ufo').slide(1.4, 8.6, 1.1, 1.1, 0.8, 1.3, 0, 'ufo').slide(0, 11.8, 1.1, 1.1, 1.7, 1.1, 2, 'ufo').gift([-2.3, 7], [2.3, 10.2])
    .turn(-90, 1).go(4).slope(3, 0.8).go(6, { w: 2.2 }).slide(0, 3, 1.1, 1.1, 0.9, 1.3, 0, 'ufo').turn(90, 1).go(7, { w: 2.8 }).bump([-1.5, 3], [1.5, 3], [0, 6.4, 0.36]).cup(0, 4.8),

  moon('Mission Control', 4).go(4.5).room(0).spin(0, 3.86, 3, 2.8, 0.8, 'dish').gift([-3.1, 3.86]).go(3).turn(90, 1).go(3).room(-90).spin(0, 3.86, 2, 2.8, -1.1, 'dish').gift([3, 3]).go(3).boost(0, 1.6, 10.5).slope(2.5, 0.8).gap(4, -0.8).go(8, { w: 3 }).bump([-1.6, 4], [1.6, 4]).cup(0, 6),

  moon('Rocket Slide', 5).go(5).slope(4, 1.3).turn(-90, 1).go(3).gift([0, 1.5]).slope(4, 1.3).turn(-90, 1).go(5).slide(0, 1.8, 1, 1, 0.9, 1.4, 0, 'ufo').helter(2.5, 2.6).go(6, { w: 2.4 }).bump([0, 3.4, 0.45]).turn(90, 1).go(3).loop(1.5, 11).go(7, { w: 2.8 }).bump([-1.4, 3], [1.4, 3]).gift([2.2, 5.8]).cup(0, 4.8),

  moon('Asteroid Belt', 4).go(4).go(14, { w: 3.8 }).bump([-1.8, 2.6, 0.6], [1.6, 3.2, 0.7], [-0.2, 5.4, 0.5], [-2.7, 6.6, 0.5], [2.6, 6.8, 0.6], [0.4, 8.6, 0.75], [-1.8, 10, 0.5], [2.4, 10.6, 0.45]).wall([-3.8, 12, -1.6, 14], [3.8, 12, 1.6, 14]).gift([-3, 8.4], [3, 4.8])
    .turn(45, 1).go(3).turn(45, 1).go(2).slope(3, 0.7).go(6, { w: 2.4 }).spin(0, 3, 2, 1.7, 1.2, 'dish').turn(-90, 1).go(7, { w: 2.8 }).bump([0, 2.4, 0.55], [-1.6, 4, 0.4], [1.6, 4, 0.4]).cup(0, 5.2),

  moon('One Giant Leap', 5).go(5).boost(0, 3, 11).slope(2.5, 0.9).gap(5.5, -0.9).go(8, { w: 3 }).gift([-2, 5]).turn(90, 1).go(5).boost(0, 3.4, 12).slope(2.5, 0.9).gap(7, -0.9).go(9, { w: 3.4 }).bump([0, 6.2, 0.6]).gift([2.4, 6]).turn(90, 1).go(5).boost(0, 3.4, 13).slope(2.5, 0.9).gap(9, -0.9).go(10, { w: 3.6 }).bump([-1.8, 4.6, 0.5], [1.8, 4.6, 0.5]).cup(0, 7.2),

  // ---- Three more for each of the first five places
  pier('Rolling Waves', 3).go(4.5).slope(2.2, 0.55).slope(2.2, -0.55).go(1.2).slope(2.2, 0.55).slope(2.2, -0.55).go(2).gift([0, 1]).turn(90, 1).go(2).lean(5, -1, 0.8, 2).go(1.5).slope(2.2, 0.55).slope(2.2, -0.55).go(6, { w: 2.6 }).bump([-1.3, 2.2], [1.3, 2.2]).cup(0, 4),

  pier('Sandcastle', 4).go(5).lean(5, 1, 0.9, 2).go(2).turn(-90, 1).go(3).gift([0, 1.5]).mill(4 - 3.6, 4, 0.8).go(1.5).lean(5, -1, 0.9, 2).go(2).turn(90, 1).go(2).mound(0.9, { w: 3.2, L: 8, a: 1.3, b: 1.3 }).bump([-2.5, 1.4, 0.36], [2.5, 1.4, 0.36]).gift([2.6, 6.6]).cup(0, 4),

  pier('Storm Warning', 5).go(5).slope(3, 0.8).go(8, { w: 2.6 }).slide(-0.9, 2, 0.9, 0.9, 1.2, 1.2, 0, 'crate').slide(0.9, 5, 0.9, 0.9, 1.2, 1.3, 2, 'crate').gift([-2, 6.8]).turn(90, 1).go(3).boost(0, 1.4, 10).slope(2.5, 0.6).gap(2.6, -0.6).go(7, { w: 2.6 }).bump([0, 4.4, 0.5]).gift([1.9, 5.6]).turn(90, 1)
    .go(1.5).lean(5, 1, 0.8, 1.9).lean(5, -1, 0.8, 1.9).go(1.5).slope(3, -0.8).go(7, { w: 2.8 }).bump([-1.4, 3], [1.4, 3]).cup(0, 5),

  bakery('Sponge Hills', 4).go(4.5).mound(0.6, { w: 2.6, L: 6, a: 0.7, b: 0.7 }).gift([-2, 3]).go(1).mound(0.6, { w: 2.6, L: 6, a: 0.7, b: 0.7 }).gift([2, 3]).go(1.5).turn(90, 1).go(3).lean(5, 1, 0.9, 2).go(2).turn(-90, 1).go(2).go(6.5, { w: 2.8 }).bump([-1.4, 3], [1.4, 3], [0, 5.9, 0.36]).cup(0, 4.5),

  bakery('The Escalator', 4, 1.8).go(4.5).slope(4.5, 1.3, { belt: [0, 3.6] }).go(4.5).gift([-1, 2]).turn(90, 1).go(2).slope(4.5, 1.3, { belt: [0, 3.6] }).go(5.5, { w: 2.4 }).slide(0, 3.4, 1.9, 0.5, 0.7, 1.4, 0, 'pin').turn(90, 1).go(2).slope(3.5, -0.9).go(2.5).gift([0, 1.2]).slope(3.5, -0.9).go(7, { w: 2.8 }).bump([0, 2.2, 0.5], [-1.7, 4, 0.4], [1.7, 4, 0.4]).cup(0, 5.2),

  bakery('Pudding Basin', 4).go(5).go(5, { w: 2.4 }).spin(0, 2.5, 2, 1.7, 1.4, 'whisk').turn(-90, 1).go(3).patch(0.5, 1.6, 0.7).slope(3, 0.8).go(3).gift([0, 1.4]).turn(90, 1).go(1.5).slope(3, 0.8).go(2).mound(-0.8, { w: 3.2, L: 8, a: 1.2, b: 1.2 }).bump([-2.4, 1.6, 0.4], [2.4, 1.6, 0.4]).gift([-2.6, 6.8]).cup(0, 4),

  snow('Ski Slalom', 4, 1.9).go(4.5).slope(3, 1).go(3).slope(3, 1).go(3).turn(90, 1.2).go(2).slope(4, -0.7, { s: 'ice' }).lean(5, 1, 0.8, 2.2).slope(4, -0.7, { s: 'ice' }).lean(5, -1, 0.8, 2.2).slope(4, -0.6, { s: 'ice' }).gift([0, 2]).go(2).turn(90, 1.2).go(2).go(6.5, { w: 2.8 }).bump([-1.3, 2.8], [1.3, 2.8]).cup(0, 4.6),

  snow('Snow Bowl', 3, 1.8).go(5).slope(3, 0.9).go(2.5).gift([0, 1.2]).turn(-45, 1).go(2).mound(-0.8, { w: 3, L: 8, a: 1.2, b: 1.6 }).gift([-2.4, 1.2], [2.4, 6.8]).go(2).turn(45, 1).go(2).slide(0, 1, 0.75, 0.6, 0.8, 1.3, 0, 'penguin').slope(3, -0.9, { s: 'ice' }).go(7, { w: 2.8 }).bump([0, 2.6, 0.5]).cup(0, 5),

  snow('Summit Push', 5).go(5).slope(3, 0.8).go(5, { w: 2.2 }).slide(0, 2.5, 0.9, 0.9, 1, 1.4, 0, 'snowball').turn(90, 1).go(1.5).slope(3, 0.8).go(5, { w: 2.2, s: 'ice' }).slide(0, 2.5, 0.75, 0.6, 1.2, 1.2, 1, 'penguin').gift([1.5, 4]).turn(90, 1).go(1.5).slope(3, 0.8).go(3).loop(1.35, 12).go(3).turn(-90, 1).go(2).mound(0.9, { w: 3.2, L: 8, a: 1.3, b: 1.3 }).gift([-2.6, 6.8]).cup(0, 4),

  haunt('Sunken Graves', 4).go(4.5).mound(-0.6, { w: 2.6, L: 6, a: 1, b: 1.2 }).slide(0, 3, 1, 0.7, 0.7, 1, 0, 'ghost').go(1).mound(-0.6, { w: 2.6, L: 6, a: 1, b: 1.2 }).slide(0, 3, 1, 0.7, 0.7, 1, 2, 'ghost').gift([2, 0.8]).go(2).turn(-90, 1).go(3).lean(5, 1, 0.8, 2).go(2).turn(90, 1).go(2).go(6.5, { w: 2.7 }).bump([-1.4, 2.8, 0.5], [1.4, 2.8, 0.5]).gift([0, 6]).cup(0, 4.6),

  haunt('The Crooked Stairs', 4).go(5).slope(2.4, 0.7).go(2.5).slope(2.4, 0.7).go(2.5).gift([0.8, 1.2]).turn(90, 1).go(2).lean(4.5, -1, 0.8, 1.9).lean(4.5, 1, 0.8, 1.9).go(4).warp(-3, 7, 0, -0.7).go(4).slope(2.4, -0.7).go(4, { w: 2.4 }).slide(0, 2, 1, 0.9, 1, 1.4, 0, 'barrel').turn(-90, 1).go(2).go(6.5, { w: 2.7 }).bump([0, 2.4, 0.55]).gift([-2, 5.6]).cup(0.6, 4.6),

  haunt('The Cauldron', 5).go(5).go(9, { w: 2.8 }).bump([-1.3, 2.4, 0.5], [1.3, 2.4, 0.5], [0, 5, 0.6]).slide(0, 7.4, 1, 0.7, 1.4, 1.1, 0, 'ghost').gift([2.2, 4.6]).turn(-90, 1).go(2).slope(3, 0.8).go(2.5).slope(3, 0.8).go(2.5).turn(-90, 1).go(5, { w: 2.4 }).spin(0, 2.5, 3, 1.6, 1, 'bones').go(2).mound(-0.9, { w: 3.4, L: 8.4, a: 1.2, b: 1.2 }).gift([-2.8, 1.2], [2.8, 7.2]).cup(0, 4.2),

  moon('Crater Rim', 3).go(5).slope(3, 0.8).go(3).gift([0, 1.4]).turn(90, 1).go(2).mound(-0.8, { w: 3.2, L: 8, a: 1.5, b: 1.5 }).bump([0, 4, 0.5]).gift([-2.6, 1.2]).go(3).turn(-90, 1).go(3).go(7, { w: 2.8 }).bump([-1.4, 3], [1.4, 3]).cup(0, 5),

  moon('Moon Buggy', 4).go(4.5).mound(0.5, { w: 2.4, L: 5.5, a: 0.6, b: 0.6 }).mound(0.5, { w: 2.4, L: 5.5, a: 0.6, b: 0.6 }).gift([1.8, 2.7]).go(3).turn(-90, 1).go(3).boost(0, 1.4, 10).slope(2.5, 0.8).gap(4.4, -0.8).go(8, { w: 2.8 }).slide(0, 5.4, 1.1, 1.1, 1.4, 1.1, 0, 'ufo').gift([-2, 6.6]).turn(-90, 1).go(3).lean(5, 1, 0.8, 2).go(2).go(6, { w: 2.6 }).bump([0, 2, 0.5]).cup(0, 4.2),

  moon('Sea of Tranquility', 5).go(5).lean(6, -1, 0.9, 2.2).lean(6, 1, 0.9, 2.2).go(2).turn(90, 1).go(3).loop(1.5, 11).go(3).gift([0, 1.4]).turn(90, 1).go(3).boost(0, 1.4, 11.5).slope(2.5, 0.9).gap(6, -0.9).go(9, { w: 3.2 }).bump([-1.7, 5.6, 0.5], [1.7, 5.6, 0.5]).turn(90, 1).go(2).mound(0.7, { w: 3, L: 7.6, a: 1.3, b: 1.3 }).gift([2.4, 6.4]).cup(0, 3.8),

  // ---- Dino Valley. Hills everywhere, and geysers that blow every few seconds.
  dino('Hatching Day', 3).go(5).slope(2.6, 0.6).go(3).gift([0, 1.5]).slope(2.6, -0.6).turn(-90, 1).go(3).lean(5, -1, 0.8, 2).go(2).turn(90, 1).go(2).go(6.5, { w: 2.7 }).bump([-1.4, 2.8, 0.5], [1.4, 2.8, 0.5]).cup(0, 4.6),

  dino('Old Faithful', 3).go(6).jet(0, 4.6, { v: 8, up: 6.2, every: 3, on: 1.9 }).gap(4.4, 0).go(8, { w: 2.8 }).bump([-1.5, 5.4, 0.45], [1.5, 5.4, 0.45]).gift([0, 5.4]).turn(90, 1).go(6).jet(0, 4.6, { v: 8, up: 6.2, every: 3, on: 1.9, ph: 1.4 }).gap(4.4, 0).go(8.5, { w: 3 }).gift([2.2, 5]).cup(0, 6.2),

  dino('Dino Crossing', 4).go(4.5).go(14, { w: 3 }).slide(0, 2.2, 1.2, 0.8, 1.7, 1, 0, 'dino').slide(-1.3, 5.4, 1.2, 0.8, 0.9, 1.3, 1, 'dino').slide(1.3, 5.4, 1.2, 0.8, 0.9, 1.3, 1, 'dino').slide(0, 8.6, 1.2, 0.8, 1.7, -1.1, 2, 'dino').slide(0, 11.8, 1.2, 0.8, 1.7, 1.2, 0, 'dino').gift([-2.3, 7], [2.3, 10.2])
    .turn(90, 1).go(2).slope(3, 0.8).go(3).slope(3, -0.8).turn(-90, 1).go(2).go(6.5, { w: 2.7 }).bump([0, 2.4, 0.5]).cup(0, 4.8),

  dino('Fern Gully', 4, 1.9).go(4.5).lean(5.5, 1, 1, 2.1).lean(5.5, -1, 1, 2.1).go(2).gift([0, 1]).turn(90, 1).go(2).lean(5.5, -1, 1, 2.1).lean(5.5, 1, 1, 2.1).go(2).turn(-90, 1).go(2).mound(-0.7, { w: 3, L: 7.6, a: 1.2, b: 1.2 }).bump([-2.3, 6.2, 0.4], [2.3, 6.2, 0.4]).gift([2.4, 1.2]).cup(0, 3.8),

  dino('Boulder Run', 5, 1.9).go(5).slope(4, 1).go(5, { w: 2.3 }).slide(0, 2.5, 1.1, 1.1, 1, 1.4, 0, 'boulder').turn(-90, 1).go(1.5).slope(4, 1).go(5, { w: 2.3 }).slide(0, 2.5, 1.1, 1.1, 1, 1.6, 2, 'boulder').gift([-1.6, 4.2]).turn(-90, 1).go(1.5).slope(4, 1).go(3).turn(90, 1).go(2).slope(5, -1.5).go(8, { w: 2.8 }).slide(0, 2.6, 1.1, 1.1, 1.5, 1.2, 1, 'boulder').bump([-1.6, 5, 0.45], [1.6, 5, 0.45]).cup(0, 6.4),

  dino('The Bone Yard', 4).go(4.5).room(0).spin(0, 3.86, 3, 2.8, 0.8, 'bones').gift([-3.1, 3.86]).go(2).slope(2.6, 0.7).go(2).turn(90, 1).go(2).room(90).spin(0, 3.86, 2, 2.8, -1.1, 'bones').gift([-3, 3]).go(2).slope(2.6, -0.7).go(7, { w: 2.8 }).bump([-1.4, 3, 0.5], [1.4, 3, 0.5]).cup(0, 5),

  dino('Tar Pits', 4).go(4.5).go(12, { w: 3.2 }).patch(-1.6, 2.4, 1.1).patch(1.5, 4.6, 1.2).patch(-1.2, 7, 1.2).patch(1.7, 9.4, 1.1).bump([0.2, 2.2, 0.4], [-0.6, 4.8, 0.45], [1.2, 7.2, 0.45]).gift([-2.6, 4.8], [2.6, 7]).turn(-90, 1).go(6).jet(0, 4.6, { v: 8, up: 6.2, every: 3, on: 2 }).gap(4.4, 0).go(7, { w: 2.8 }).turn(90, 1).go(2).slope(3, 0.8).go(6, { w: 2.6 }).bump([0, 5.4, 0.36]).cup(0, 3.6),

  dino('Stepping Stones', 4).go(6).jet(0, 4.6, { v: 8, up: 6.2 }).gap(4.2, 0).go(7.5, { w: 2.4 }).jet(0, 6, { v: 8, up: 6.2, every: 2.8, on: 1.8 }).gift([-1.7, 3.4]).gap(4.2, 0).go(6.5, { w: 2.4 }).turn(-90, 1).go(6).jet(0, 4.6, { v: 8.8, up: 7, every: 2.8, on: 1.8, ph: 1 }).gap(5, 0.4).go(8, { w: 2.8 }).bump([-1.5, 5.2, 0.45], [1.5, 5.2, 0.45]).gift([0, 5.2]).cup(0, 6.2),

  dino('Into the Volcano', 6).go(5).slope(3.5, 0.9).go(4, { w: 2.2 }).slide(0, 2, 1.2, 0.8, 0.8, 1.2, 0, 'dino').turn(90, 1).go(1.5).slope(3.5, 0.9).go(2.5).gift([0, 1.2]).slope(3.5, 0.9).go(2).turn(90, 1).go(5, { w: 2.3 }).slide(0, 2.5, 1.1, 1.1, 1, 1.5, 0, 'boulder').slope(3.5, 0.9).go(1.5).turn(-90, 1).go(2).lean(5, -1, 0.8, 2).go(1.5).mound(-1, { w: 3.4, L: 8.4, a: 1.3, b: 1.3 }).bump([-2.6, 1.6, 0.45], [2.6, 1.6, 0.45]).gift([-2.8, 7.2], [2.8, 7.2]).cup(0, 4.2),

  // ---- The Toy Box. Trampolines always bounce.
  toys('Building Blocks', 3).go(5).go(10, { w: 3 }).block(-1.6, 2.2, -0.5, 3.3, 0.8, 'brick').block(0.8, 3.6, 1.9, 4.7, 0.8, 'brick').block(-2.2, 5.2, -1.1, 6.3, 0.8, 'brick').block(-0.2, 6.6, 0.9, 7.7, 0.8, 'brick').gift([2.3, 7.2]).turn(90, 1).go(3).slope(2.6, 0.7).go(6.5, { w: 2.7 }).block(-0.6, 2, 0.6, 3.2, 0.8, 'brick').cup(0, 4.9),

  toys('Choo Choo', 4).go(5).go(9, { w: 2.8 }).slide(0, 2.4, 1.7, 0.8, 1.9, 1, 0, 'train').slide(0, 5.6, 1.7, 0.8, 1.9, -1.2, 1, 'train').gift([2.1, 7.6]).turn(-90, 1).go(3).slope(3, 0.8).go(5, { w: 2.6 }).slide(0, 2.5, 1.7, 0.8, 1.5, 1.2, 2, 'train').slope(3, -0.8).turn(90, 1).go(2).go(6.5, { w: 2.7 }).bump([-1.4, 2.8], [1.4, 2.8]).cup(0, 4.7),

  toys('Bouncy Castle', 3).go(6).jet(0, 4.4, { v: 8, up: 7 }).gap(4.4, 0.5).go(8, { w: 2.8 }).jet(0, 6, { v: 8, up: 7 }).gift([-2, 4.6]).gap(4.4, 0.5).go(8, { w: 2.8 }).bump([-1.5, 5.4], [1.5, 5.4]).gift([0, 5.4]).turn(90, 1).go(3).slope(3, -1).go(7, { w: 2.8 }).bump([0, 2.6, 0.5]).cup(0, 5),

  toys('Marble Run', 5).go(5).slope(4, 1.3).turn(90, 1).go(2).slope(4, 1.3).go(5).gift([0, 1.4]).helter(2.5, 2.6).go(6, { w: 2.4 }).bump([-0.4, 3.4, 0.45]).turn(90, 1).go(3).loop(1.5, 12.5).go(4).turn(-90, 1).go(2).go(7, { w: 2.8 }).bump([-1.4, 3], [1.4, 3]).gift([2.2, 5.6]).cup(0, 5),

  toys('Crayon Box', 4).go(4.5).go(14, { w: 3.1 }).spin(-1.3, 2.8, 2, 1.5, 1.6, 'crayon').spin(1.3, 5.8, 2, 1.5, -1.6, 'crayon').spin(-1.3, 8.8, 2, 1.5, 1.6, 'crayon').spin(0, 12, 2, 1.7, -1.4, 'crayon').gift([2.4, 2.8], [-2.5, 5.9]).turn(-90, 1).go(2).lean(5, -1, 0.8, 2).go(2).turn(90, 1).go(2).go(6.5, { w: 2.7 }).block(-0.6, 2.2, 0.6, 3.3, 0.8, 'brick').cup(0, 5),

  toys('Robot Parade', 4).go(4.5).slope(3, 0.7).go(12, { w: 2.9 }).slide(-1.4, 2, 1, 0.8, 0.7, 1.2, 0, 'robot').slide(1.4, 2, 1, 0.8, 0.7, 1.2, 0, 'robot').slide(0, 5, 1, 0.8, 1.6, 1.1, 0, 'robot').slide(-1.4, 8, 1, 0.8, 0.7, 1.3, 2, 'robot').slide(1.4, 8, 1, 0.8, 0.7, 1.3, 2, 'robot').slide(0, 10.4, 1, 0.8, 1.6, -1.1, 1, 'robot').gift([2.2, 6.4]).turn(90, 1).go(2).slope(3, -0.7).go(2).turn(-90, 1).go(2).go(6.5, { w: 2.7 }).bump([0, 2.4, 0.5]).cup(0, 4.8),

  toys('Pillow Fort', 4).go(4.5).mound(0.7, { w: 2.7, L: 6.4, a: 0.8, b: 0.8 }).gift([-2.1, 5.4]).go(1.5).turn(90, 1).go(2).mound(-0.6, { w: 2.7, L: 6.4, a: 1.2, b: 1.2 }).gift([0, 3.2]).go(1.5).mound(0.7, { w: 2.7, L: 6.4, a: 0.8, b: 0.8 }).go(2).turn(-90, 1).go(6).jet(0, 4.4, { v: 7.8, up: 7 }).gap(3.8, 0.4).go(8, { w: 2.9 }).bump([-1.5, 4.6], [1.5, 4.6]).cup(0, 6),

  toys('Windmill Lane', 5).go(5).go(5).mill(2, 4, 0.9).turn(45, 1).go(2).slope(3, 0.8).go(5).mill(2, 3, -1.1).gift([0.9, 4.4]).turn(45, 1).go(2).lean(5, 1, 0.8, 2).go(2).slope(3, -0.8).turn(-90, 1).go(5).mill(2, 4, 1).go(2).go(7, { w: 2.8 }).slide(0, 2.4, 1, 0.8, 1.5, 1.2, 0, 'robot').bump([-1.6, 4.6, 0.4], [1.6, 4.6, 0.4]).cup(0, 5.2),

  toys('Top of the Shelf', 6).go(6).jet(0, 4.4, { v: 7.8, up: 7.8 }).gap(4, 1.1).go(7.5, { w: 2.6 }).slide(0, 5.6, 1.7, 0.8, 1.3, 1.2, 0, 'train').gift([-1.9, 4]).turn(90, 1).go(6).jet(0, 4.4, { v: 7.8, up: 7.8 }).gap(4, 1.1).go(8, { w: 2.6 }).spin(0, 5.4, 2, 1.7, 1.2, 'crayon').turn(90, 1).go(3).loop(1.4, 12).go(3).turn(-90, 1).go(6).jet(0, 4.4, { v: 7.8, up: 7.8 }).gap(4, 1.1).go(2.5, { w: 3 }).mound(-0.7, { w: 3, L: 7.6, a: 1.2, b: 1.2 }).gift([2.4, 6.4]).cup(0, 3.8),

  // ---- Two more for every place: a cracking floor, and a stretch the giant watches
  pier('Rotten Planks', 5).go(5).crack(4).go(3).gift([0, 1.6]).turn(90, 1).go(2).slope(2.6, 0.6).go(4, { w: 2.2 }).bump([0, 2, 0.5]).bay(3).bump([-1.7, 3.2, 0.4], [1.7, 3.2, 0.4]).cup(0, 4),

  pier('Old Inky’s Watch', 5).go(5).go(10, { w: 2.7 }).eye(0, 5, 0, 3.4, { r: 1.6, sp: 1 }).gift([-2, 5], [2, 7]).turn(-90, 1).go(3).slope(2.6, 0.6).go(3).turn(90, 1).go(2).bay(3.2).bump([0, 1.7, 0.45], [-1.6, 3.6, 0.4], [1.6, 3.6, 0.4]).cup(0, 4.6),

  bakery('Biscuit Bridge', 5).go(5).slope(3, 0.7).go(2).crack(4).go(3).turn(-90, 1).go(5, { w: 2.4 }).spin(0, 2.5, 2, 1.7, 1.3, 'whisk').gift([-1.8, 4.4]).go(2).slope(3, -0.7).go(1.5).bay(3).bump([-1.6, 2.4, 0.4], [1.6, 2.4, 0.4]).cup(0, 4),

  bakery('Mind the Cake', 4).go(4.5).go(6, { w: 2.4 }).eye(0, 3, 2.4, 0, { r: 1.7, sp: 1.2 }).turn(90, 1).go(3).gift([0, 1.4]).go(6, { w: 2.4 }).eye(0, 3, -2.4, 0, { r: 1.7, sp: 1.2, ph: 1.2 }).turn(-90, 1).go(2).slope(3, 0.7).go(1.5).bay(3.2).patch(-1.3, 2.4, 0.7).bump([1.3, 3.2, 0.45]).cup(-0.4, 4.6),

  snow('Thin Ice', 5, 1.8).go(5).crack(3).go(4, { w: 2.4 }).gift([1.7, 2]).crack(2).go(3).turn(90, 1.2).go(2).slope(3.4, -0.7, { s: 'ice' }).go(2).bay(3.3).slide(0, 1.8, 0.75, 0.6, 1.4, 1.2, 0, 'penguin').cup(0, 4.6),

  snow('Don’t Wake Big Brr', 4, 1.8).go(5).go(9, { w: 2.8 }).eye(0, 4.6, 1.2, 3, { r: 2, sp: 1 }).gift([-2.2, 7.6]).turn(-90, 1.2).go(2).go(5, { w: 2.4, s: 'ice' }).slide(0, 2.5, 0.9, 0.9, 1.2, 1.3, 0, 'snowball').go(2).slope(3, 0.8).go(2).bay(3.2).bump([0, 2, 0.5]).cup(0, 4.8),

  haunt('Creaky Floorboards', 5).go(5).crack(5).go(3).gift([0, 1.4]).turn(-90, 1).go(3).warp(-7, 4, 0, 0).go(3).slope(2.6, 0.6).go(2).bay(3).bump([-1.6, 2.6, 0.45], [1.6, 2.6, 0.45]).cup(0, 4),

  haunt('Mildew’s Eyes', 5).go(4.5).go(9, { w: 2.6 }).eye(-0.8, 2.2, 2.2, 0, { r: 1.35, sp: 1.3 }).eye(0.8, 6.8, 2.2, 0, { r: 1.35, sp: 1.3, ph: 2 }).gift([-2, 4]).turn(90, 1).go(2).lean(5, 1, 0.8, 2).go(2).turn(-90, 1).go(3).bay(3.3).slide(0, 2.2, 1, 0.7, 1.2, 1, 0, 'ghost').cup(0, 4.8),

  moon('Loose Panels', 6).go(5).crack(2).go(4, { w: 2.4 }).bump([0, 2, 0.5]).turn(90, 1).go(3).gift([0, 1.4]).crack(3).go(3).turn(-90, 1).go(2).slope(2.6, 0.7).go(1.5).bay(3.2).bump([-1.7, 3, 0.5], [1.7, 3, 0.5]).cup(0, 4.4),

  moon('Scanner Sweep', 5).go(5).go(11, { w: 2.8 }).eye(0, 5.5, 0, 3.6, { r: 1.55, sp: 1 }).bump([-1.7, 5.5, 0.4], [1.7, 5.5, 0.4]).gift([2, 9]).turn(90, 1).go(3).boost(0, 1.4, 10).slope(2.5, 0.8).gap(4.2, -0.8).go(7, { w: 2.8 }).turn(-90, 1).go(2).bay(3.2).bump([0, 2.2, 0.5]).cup(0, 4.8),

  dino('Eggshells', 5).go(4.5).mound(0.6, { w: 2.5, L: 6, a: 0.7, b: 0.7 }).go(1.5).crack(3).go(3).gift([0, 1.4]).turn(-90, 1).go(6).jet(0, 4.6, { v: 8, up: 6.2, every: 3, on: 1.9 }).gap(4.4, 0).go(6, { w: 2.6 }).go(1.5).bay(3).bump([-1.5, 2.6, 0.45], [1.5, 2.6, 0.45]).cup(0, 4),

  dino('Lofty Looks Down', 4).go(5).slope(2.6, 0.6).go(9, { w: 2.7 }).eye(0, 4.5, -1.2, 3, { r: 2, sp: 1 }).gift([2, 2], [-2, 7.4]).slope(2.6, -0.6).turn(90, 1).go(3).slide(0, 1.4, 1.2, 0.8, 0.6, 1.2, 0, 'dino').turn(90, 1).go(3).bay(3.3).bump([0, 2, 0.5]).cup(0, 5),

  toys('Jigsaw Bridge', 6).go(5).crack(4).go(3).gift([0, 1.4]).turn(90, 1).go(5, { w: 2.4 }).slide(0, 2.5, 1.7, 0.8, 1.3, 1.2, 0, 'train').turn(-90, 1).go(2).crack(2).go(2.5).turn(90, 1).go(2).bay(3.2).block(-0.6, 1.6, 0.6, 2.7, 0.8, 'brick').cup(0, 4.6),

  toys('The Major’s Torch', 5).go(5).go(7, { w: 2.6 }).eye(0, 3.5, 2, 1.4, { r: 1.7, sp: 1.2 }).turn(-90, 1).go(2).slope(3, 0.8).go(3).gift([0, 1.4]).go(8, { w: 2.6 }).eye(0, 4, 0, 2.6, { r: 1.8, sp: 1.1, ph: 1 }).turn(-90, 1).go(6).jet(0, 4.4, { v: 7.8, up: 7 }).gap(3.8, 0.4).go(6, { w: 2.6 }).go(1.5).bay(3.1).bump([-1.6, 3, 0.45], [1.6, 3, 0.45]).cup(0, 4.2),

  // ---- London. Buses and taxis cross the lane, and the bridge goes up every few seconds.
  london('Zebra Crossing', 3).go(5).go(5).cross(2.5, 'bus').gift([1.1, 4.4]).turn(90, 1).go(3).slope(2.6, 0.6).go(6.5, { w: 2.7 }).bump([-1.4, 2.8], [1.4, 2.8]).cup(0, 4.7),

  london('Mind the Gap', 4).go(5).boost(0, 2.8, 10).slope(2.5, 0.7).gap(2.6, -0.4).go(7.5, { w: 2.7 }).bump([0, 5.2, 0.5]).gift([-1.9, 4.6]).turn(-90, 1).go(3).boost(0, 1.4, 10).slope(2.5, 0.7).gap(3, -0.6).go(8, { w: 2.8 }).bump([-1.5, 5], [1.5, 5]).cup(0, 6.6),

  london('Raise the Bridge', 4).go(5).slope(3, 0.7).go(2.5).lift(2.8).go(3.5).gift([0, 1.6]).turn(90, 1).go(2).go(5, { w: 2.4 }).slide(0, 2.5, 1.5, 0.8, 0.8, 1.2, 0, 'cab').turn(-90, 1).go(2).lift(2.8, { every: 5.4, ph: 2.5 }).go(1.5).bay(3).bump([-1.6, 3, 0.42], [1.6, 3, 0.42]).cup(0, 4),

  london('Wrong Number', 4).go(4).room(0).bump([0, 3.86, 0.6]).gift([-3, 3.86]).go(3).turn(90, 1).go(3).warp(-3, 8).go(4).slope(2.6, 0.6).go(2).turn(-90, 1).go(3).warp(6, 3, 0).go(3).go(6.5, { w: 2.7 }).bump([0, 2.6, 0.5]).cup(0, 4.8),

  london('Rush Hour', 4).go(4.5).go(15, { w: 3 }).slide(0, 2.2, 1.9, 0.95, 1.7, 0.9, 0, 'bus').slide(0, 5, 1.5, 0.8, 1.9, -1.3, 1, 'cab').slide(0, 7.8, 1.9, 0.95, 1.7, 1, 2, 'bus').slide(0, 10.6, 1.5, 0.8, 1.9, 1.4, 0, 'cab').slide(0, 13.2, 1.5, 0.8, 1.9, -1.2, 2, 'cab').gift([-2.4, 6.4], [2.4, 9.2]).turn(-90, 1).go(3).slope(2.6, 0.6).go(6.5, { w: 2.7 }).bump([-1.4, 2.8], [1.4, 2.8]).cup(0, 4.7),

  london('Changing of the Guard', 4).go(4.5).slope(3, 0.7).go(10, { w: 2.8 }).slide(-1.2, 2, 0.8, 0.7, 0.9, 1.1, 0, 'guard').slide(1.2, 2, 0.8, 0.7, 0.9, 1.1, 0, 'guard').slide(0, 5, 0.8, 0.7, 1.9, 1.2, 1, 'guard').slide(-1.2, 8, 0.8, 0.7, 0.9, -1.1, 0, 'guard').slide(1.2, 8, 0.8, 0.7, 0.9, -1.1, 0, 'guard').gift([-2.2, 5], [2.2, 6.4]).turn(90, 1).go(2).lean(5, 1, 0.8, 2).go(2).turn(90, 1).go(2).slope(2.6, -0.7).go(6.5, { w: 2.7 }).slide(0, 2.4, 0.8, 0.7, 1.4, 1.2, 0, 'guard').cup(0, 4.8),

  london('Umbrella Weather', 4).go(4.5).go(12, { w: 3 }).spin(-1.1, 2.8, 3, 1.4, 1.3, 'brolly').spin(1.2, 6, 3, 1.4, -1.3, 'brolly').spin(-1.1, 9.2, 3, 1.4, 1.4, 'brolly').patch(1.6, 2.6, 0.8, 'ice').patch(-1.7, 6.2, 0.8, 'ice').gift([2.3, 9.4]).turn(90, 1).go(2).slope(3, 0.8, { s: 'ice' }).go(3).slope(3, -0.8).turn(-90, 1).go(2).go(6.5, { w: 2.7 }).bump([-1.4, 3], [1.4, 3]).cup(0, 4.8),

  london('Round the Roundabout', 4).go(4.5).room(90).spin(0, 3.86, 4, 2.6, 0.7, 'signs').gift([3, 3]).go(3).slope(2.6, 0.7).go(2).room(-90).spin(0, 3.86, 3, 2.6, -0.9, 'signs').gift([-3, 3]).go(3).go(5).cross(2.5, 'bus', { sp: 1 }).go(1).bay(3).bump([0, 1.8, 0.45]).cup(0, 4.2),

  london('The Crown Jewels', 6).go(5).slope(3, 0.8).go(4, { w: 2.2 }).slide(0, 2, 0.8, 0.7, 1.2, 1.3, 0, 'guard').turn(-90, 1).go(2).lift(2.8).go(2.5).slope(3, 0.8).go(2.5).gift([0, 1.2]).turn(-90, 1).go(3).loop(1.4, 12).go(3).turn(90, 1).go(3).warp(-5, 5).go(3).go(1).mound(0.8, { w: 3.1, L: 7.8, a: 1.2, b: 1.2 }).bump([-2.4, 1.4, 0.4], [2.4, 1.4, 0.4]).gift([2.4, 6.4]).cup(0, 3.9),

  // ---- Zurich. Trams, a barrier that comes down in front of them, and mountains.
  zurich('Old Town Lanes', 3, 1.5).go(5).turn(45, 1).go(3).turn(-45, 1).go(4).gift([0.8, 2]).block(-1.5, 1.2, -0.7, 2.4, 0.9, 'house').turn(-45, 1).go(3).turn(45, 1).go(2).slope(2.6, 0.6).go(6.5, { w: 2.7 }).bump([-1.4, 2.8, 0.5], [1.4, 2.8, 0.5]).cup(0, 4.7),

  zurich('Mind the Tram', 4).go(5).go(5).cross(3, 'tram', { bar: true }).go(2).gift([0, 1]).turn(90, 1).go(2).slope(2.6, 0.6).go(5).cross(3, 'tram', { bar: true, sp: 0.95, ph: 1.4 }).go(2).turn(-90, 1).go(2).go(6.5, { w: 2.7 }).bump([0, 2.5, 0.55]).cup(0, 4.8),

  zurich('The Cheese Cellar', 4).go(4.5).go(12, { w: 3.1 }).block(-2.2, 2, -0.6, 3.2, 0.8, 'cheese').block(0.7, 4.2, 2.2, 5.4, 0.8, 'cheese').block(-1.2, 6.6, 0.4, 7.8, 0.8, 'cheese').bump([1.8, 7.8, 0.6], [-1.9, 9.8, 0.6], [0.4, 10.4, 0.5]).gift([-2.4, 5], [2.4, 2.4]).turn(90, 1).go(2).slope(3, 0.8).go(2.5).patch(0, 1.2, 0.8).slope(2.6, -0.6).go(1.5).bay(3.1).bump([-1.7, 3, 0.5], [1.7, 3, 0.5]).cup(0, 4.3),

  zurich('Swan Lake', 4).go(5).go(9, { w: 2.8, s: 'ice' }).slide(0, 2.2, 1.2, 0.8, 1.6, 1, 0, 'swan').slide(0, 6, 1.2, 0.8, 1.6, -1.1, 1, 'swan').gift([2.1, 4.2]).go(2).turn(-90, 1).go(6).jet(0, 4.6, { v: 8, up: 6.2, every: 3, on: 1.9 }).gap(4.2, 0).go(7.5, { w: 2.8 }).slide(0, 5.6, 1.2, 0.8, 1.4, 1, 0, 'swan').gift([0, 4]).turn(90, 1).go(2).bay(3).bump([0, 1.8, 0.45]).cup(0, 4.2),

  zurich('The Chocolate Factory', 4, 1.8).go(4.5).go(7, { belt: [0, 2.6] }).spin(0, 3.5, 2, 1.5, 1.2, 'spoon').go(3).turn(90, 1).go(2).slope(4.5, 1.2, { belt: [0, 3.6] }).go(3).gift([0, 1.4]).go(3.5, { w: 2.4, belt: [1.3, 0.9] }).go(3.5, { w: 2.4 }).block(-0.6, 1.3, 0.6, 2.3, 0.7, 'choc').go(1).turn(-90, 1).go(2).slope(3, -0.9).go(6.5, { w: 2.7 }).block(-0.6, 2, 0.6, 3, 0.7, 'choc').cup(0, 4.9),

  zurich('Clockwork', 4).go(4.5).room(0).spin(0, 3.86, 2, 2.9, 0.9, 'hands').gift([-3.1, 3.86]).go(2).slope(2.6, 0.7).go(2).room(90).spin(0, 3.86, 2, 2.9, -1.2, 'hands').gift([3, 3]).go(2).turn(90, 1).go(2).slope(2.6, -0.7).go(6.5, { w: 2.7 }).spin(0, 2.4, 3, 1.4, 1.4, 'hands').cup(0, 5.2),

  zurich('Cows Come Home', 4).go(4.5).mound(0.6, { w: 2.6, L: 6, a: 0.8, b: 0.8 }).gift([-2, 5]).go(1.5).turn(-90, 1).go(2).go(10, { w: 2.8 }).slide(0, 2.2, 1.3, 0.8, 1.6, 0.8, 0, 'cow').slide(0, 5, 1.3, 0.8, 1.6, -0.9, 1, 'cow').slide(0, 7.8, 1.3, 0.8, 1.6, 0.8, 2, 'cow').gift([2.2, 3.6]).turn(90, 1).go(2).lean(5, 1, 0.9, 2).go(2).mound(0.6, { w: 2.8, L: 7, a: 1.2, b: 1.2 }).cup(0, 3.5),

  zurich('Up the Mountain', 6, 1.7).go(5).slope(3.5, 1).go(4, { w: 2.2 }).slide(0, 2, 1.3, 0.8, 0.9, 1, 0, 'cow').turn(90, 1).go(1.5).slope(3.5, 1).go(2.5).gift([0, 1.2]).turn(-90, 1).go(1.5).slope(3.5, 1).go(5).cross(3, 'tram', { bar: true, sp: 1 }).turn(-90, 1).go(3).helter(2.5, 2.8).go(6, { w: 2.4 }).bump([0, 3.4, 0.45]).turn(90, 1).go(3).go(6.5, { w: 2.7 }).bump([-1.4, 2.8, 0.5], [1.4, 2.8, 0.5]).cup(0, 4.7),

  zurich('Ski Lift Down', 5, 1.9).go(5).slope(3, 1).go(2.5).slope(3, 1).go(2.5).gift([0, 1.2]).turn(90, 1.2).go(2).slope(4, -0.7, { s: 'ice' }).lean(5, 1, 0.8, 2.2).slope(4, -0.7, { s: 'ice' }).go(2).turn(90, 1.2).go(3).boost(0, 1.4, 10).slope(2.5, 0.7).gap(3, -1.3).go(8, { w: 2.8 }).bump([-1.5, 5, 0.5], [1.5, 5, 0.5]).gift([0, 5]).cup(0, 6.6),

  // ---- The Shopping Mall. Doors that slide, escalators, and lifts that take you to another floor.
  mall('Automatic Doors', 4).go(5).go(4.5).bar(2, 'doors').gift([1, 3.6]).turn(90, 1).go(4.5).bar(2, 'doors', { ph: 1.6 }).turn(-90, 1).go(2).slope(2.6, 0.6).go(6.5, { w: 2.7 }).bump([-1.4, 2.8, 0.45], [1.4, 2.8, 0.45]).cup(0, 4.7),

  mall('Going Up', 4, 1.8).go(4.5).slope(4.5, 1.3, { belt: [0, 3.4] }).go(4).gift([-1, 2]).turn(-90, 1).go(2).slope(4.5, 1.3, { belt: [0, 3.4] }).go(5.5, { w: 2.5 }).slide(0, 3.4, 1.1, 0.8, 1.2, 1.2, 0, 'trolley').turn(-90, 1).go(2).slope(4.5, -1.3, { belt: [0, -1.5] }).go(7, { w: 2.8 }).bump([0, 2.4, 0.5]).gift([-2, 5.4]).cup(0, 5),

  mall('Trolley Dash', 4).go(4.5).go(14, { w: 3 }).slide(0, 2.2, 1.1, 0.8, 1.9, 1.3, 0, 'trolley').slide(-1.3, 5, 1.1, 0.8, 0.9, 1.5, 1, 'trolley').slide(1.3, 5, 1.1, 0.8, 0.9, 1.5, 1, 'trolley').slide(0, 8.2, 1.1, 0.8, 1.9, -1.4, 2, 'trolley').slide(0, 11.6, 1, 1, 1.8, 1, 0, 'cleaner').gift([-2.4, 7], [2.4, 10]).turn(90, 1).go(3).slope(2.6, 0.6).go(6.5, { w: 2.7 }).bump([0, 2.5, 0.5]).cup(0, 4.8),

  mall('Next Floor, Please', 4).go(5).go(5, { w: 2.3 }).slide(0, 2.5, 1, 1, 1, 1.1, 0, 'cleaner').gift([1.6, 4.3]).go(2).warp(7.6, -8, 0, 1.2).go(4).turn(-45, 1).go(3).turn(45, 1).go(3).gift([0, 1.4]).warp(6.6, -6, 0, 1.2).go(3).go(2).bay(3.1).bump([-1.7, 3, 0.45], [1.7, 3, 0.45]).cup(0, 4.3),

  mall('Revolving Doors', 5).go(4.5).go(5, { w: 1.9 }).spin(0, 2.5, 4, 1.45, 0.9, 'door').go(2).turn(90, 1).go(5, { w: 1.9 }).spin(0, 2.5, 4, 1.45, -0.9, 'door').go(2).gift([0, 1]).slope(2.6, 0.7).go(2).turn(-90, 1).go(5, { w: 1.9 }).spin(0, 2.5, 4, 1.45, 1, 'door').go(1).bay(3).bump([-1.6, 2.8, 0.45], [1.6, 2.8, 0.45]).cup(0, 4),

  mall('Food Court', 4).go(4.5).go(12, { w: 3.3 }).block(-2.4, 2, -1.2, 3.2, 0.7, 'table').block(1.2, 2.6, 2.4, 3.8, 0.7, 'table').block(-0.6, 5, 0.6, 6.2, 0.7, 'table').block(-2.6, 7.4, -1.4, 8.6, 0.7, 'table').block(1.3, 7.8, 2.5, 9, 0.7, 'table').bump([0, 2.6, 0.45], [-1.9, 5.4, 0.45], [1.9, 5.8, 0.45], [0, 8.6, 0.45]).patch(0, 10.4, 0.8).gift([-2.7, 5.4], [2.7, 5.4]).turn(-90, 1).go(3).slope(2.6, 0.6).go(6.5, { w: 2.7 }).slide(0, 2.4, 1, 1, 1.4, 1.2, 0, 'cleaner').cup(0, 4.8),

  mall('Dancing Fountains', 4).go(6).jet(0, 4.6, { v: 8, up: 6.2, every: 3, on: 1.8 }).gap(4.2, 0).go(8, { w: 2.8 }).jet(0, 6.2, { v: 8, up: 6.2, every: 3, on: 1.8, ph: 1.5 }).gift([-2, 4.4]).gap(4.2, 0).go(6.5, { w: 2.6 }).gift([1.8, 4.6]).turn(90, 1).go(6).jet(0, 4.6, { v: 8, up: 6.8, every: 3, on: 1.8, ph: 0.8 }).gap(4.4, 0.4).go(8.5, { w: 3 }).bump([-1.7, 4.8, 0.45], [1.7, 4.8, 0.45]).cup(0, 6.4),

  mall('The Bed Department', 3).go(6).jet(0, 4.4, { v: 8, up: 7 }).gap(4.2, 0.5).go(8, { w: 2.8 }).jet(0, 6, { v: 8, up: 7 }).gift([-2, 4.6]).gap(4.2, 0.5).go(8, { w: 2.8 }).bump([-1.5, 5.4, 0.45], [1.5, 5.4, 0.45]).gift([0, 5.4]).turn(-90, 1).go(3).slope(3, -1).go(7, { w: 2.8 }).bump([0, 2.6, 0.5]).cup(0, 5),

  mall('Sale Starts Today', 6).go(5).go(4.5).bar(2, 'doors', { every: 3.6 }).go(6, { w: 2.5 }).slide(0, 2, 1.1, 0.8, 1.3, 1.4, 0, 'trolley').slide(0, 4.4, 1.1, 0.8, 1.3, -1.5, 1, 'trolley').turn(90, 1).go(2).slope(4.5, 1.3, { belt: [0, 3.4] }).go(4).gift([0, 1.6]).go(5, { w: 1.9 }).spin(0, 2.5, 4, 1.45, 0.9, 'door').turn(90, 1).go(6).jet(0, 4.4, { v: 7.8, up: 7 }).gap(3.8, 0.4).go(7, { w: 2.8 }).slide(0, 5.2, 1, 1, 1.4, 1.1, 0, 'cleaner').turn(-90, 1).go(2).go(1).mound(-0.7, { w: 3.1, L: 7.8, a: 1.3, b: 1.3 }).gift([2.4, 6.4]).cup(0, 3.9),

  // ---- A cracking floor and the giant's gaze for the three towns
  london('London Bridge Is Falling Down', 5).go(5).slope(2.6, 0.6).go(2).crack(4).go(3).gift([0, 1.4]).turn(90, 1).go(5).cross(2.5, 'bus', { sp: 0.9 }).turn(-90, 1).go(2).crack(2).go(2.5).slope(2.6, -0.6).go(1.5).bay(3).bump([-1.6, 2.8, 0.42], [1.6, 2.8, 0.42]).cup(0, 4),

  london('Big Bernard Is Watching', 4).go(5).go(9, { w: 2.7 }).eye(0, 4.6, 0, 3, { r: 1.7, sp: 1 }).gift([-2, 5], [2, 7]).turn(90, 1).go(3).slope(2.6, 0.6).go(4, { w: 2.3 }).slide(0, 2, 1.5, 0.8, 0.7, 1.2, 0, 'cab').turn(-90, 1).go(2).bay(3.2).bump([0, 1.8, 0.45]).cup(0, 4.6),

  zurich('A Bar of Chocolate', 5).go(5).crack(5).go(3).gift([0, 1.4]).turn(-90, 1).go(3).slope(2.6, 0.6).go(5).cross(3, 'tram', { bar: true }).go(2).turn(90, 1).go(2).bay(3.1).bump([-1.7, 2.8, 0.5], [1.7, 2.8, 0.5]).cup(0, 4.2),

  zurich('Kuhnigunde Chews It Over', 4).go(4.5).slope(2.6, 0.6).go(9, { w: 2.7 }).eye(0, 4.5, 1.2, 2.8, { r: 1.9, sp: 1 }).gift([-2, 2], [2, 7.4]).slope(2.6, -0.6).turn(-90, 1).go(3).lean(5, -1, 0.8, 2).go(2).bay(3.2).slide(0, 2, 1.3, 0.8, 1, 0.9, 0, 'cow').cup(0, 4.7),

  mall('The Glass Floor', 5).go(5).crack(3).go(4, { w: 2.4 }).bump([0, 2, 0.45]).turn(90, 1).go(3).gift([0, 1.4]).crack(3).go(3).turn(-90, 1).go(4.5).bar(2, 'doors').go(1.5).bay(3).bump([-1.6, 2.8, 0.45], [1.6, 2.8, 0.45]).cup(0, 4),

  mall('Bagsy Wants a Refund', 4).go(4.5).go(8, { w: 2.6 }).eye(0, 4, 0, 2.8, { r: 1.7, sp: 1.1 }).gift([2, 4]).turn(-90, 1).go(2).slope(4.5, 1.2, { belt: [0, 3.2] }).go(3).go(6, { w: 2.4 }).eye(0, 3, 2.2, 0, { r: 1.6, sp: 1.2, ph: 1 }).turn(90, 1).go(2).bay(3.2).slide(0, 2.2, 1, 1, 1.2, 1.1, 0, 'cleaner').cup(0, 4.7)
];
// A golden duck hides on every hole, away from the best line. ducks.mjs finds places a ball can reach.
export const DUCKS = [[10.10, 28.20], [6.50, 26.10], [-3.40, 5.40], [3.50, 14.70], [5.00, -7.70], [-2.96, 9.90], [7.54, 24.00], [18.20, 39.00], [-2.60, 10.50], [-26.30, 31.50], [-22.40, 13.50], [16.50, 10.60], [5.05, 39.00], [-2.60, 13.20], [20.10, 28.80], [29.60, -0.70], [-2.96, 7.80], [-13.70, 33.00], [0.60, 21.00], [-6.40, 15.90], [-19.20, 30.30], [20.00, 22.50], [3.20, 5.40], [1.70, 24.90], [12.40, 26.70], [-15.90, 30.00], [-2.96, 7.20], [-33.20, -11.20], [-3.20, 7.50], [31.80, -4.30], [20.90, 17.10], [-6.40, 13.50], [18.40, -6.40], [17.50, 31.80], [19.80, -4.10], [1.80, 8.70], [29.90, 8.70], [-7.83, 34.20], [1.70, 11.10], [-17.30, 32.70], [35.60, 29.10], [-2.10, 12.10], [20.30, 25.50], [-25.10, 3.00], [17.60, -0.50], [-17.30, 26.40], [20.90, 18.60], [-2.40, 6.90], [19.50, 24.60], [-33.00, 4.90], [-2.96, 6.90], [-2.70, 15.90], [-21.00, 28.80], [16.40, 10.60], [2.40, 13.50], [-17.10, 27.00], [2.30, 26.10], [37.40, -7.30], [2.60, 15.60], [10.00, 32.40], [25.80, 34.80], [22.10, 30.60], [37.60, 2.30], [13.20, 19.20], [-16.39, 25.50], [-17.54, 24.30], [16.80, 25.50], [12.60, 20.40], [-19.85, 14.40], [-18.84, 9.30], [16.90, 24.00], [18.60, 26.10], [19.40, 26.40], [-23.64, 20.10], [10.80, 13.50], [17.10, 27.30], [-23.69, -8.06], [13.10, 14.70], [-14.30, 22.50], [9.80, 30.90], [-2.66, 6.90], [2.40, 8.10], [16.40, 6.90], [2.40, 5.40], [18.64, 9.60], [-1.70, 10.00], [-2.10, 30.90], [14.60, 25.20], [2.60, 15.90], [-25.29, 25.20], [25.20, 30.90], [-3.26, 6.90], [-9.80, 12.30], [-3.80, 42.30], [20.90, 0.10], [11.90, 23.70], [-19.80, 0.10], [-2.40, 12.60], [13.00, 17.70], [19.10, 24.90], [-2.70, 5.70], [20.90, 29.10], [-14.70, 35.10], [23.00, 1.70], [7.80, 38.10], [17.40, 24.30], [-20.29, 25.20], [-15.87, 18.90], [13.80, 27.00], [-18.19, 23.10]];
