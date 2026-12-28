// Track pieces and the tracks made from them. No Three.js in here, so it runs in Node too.
//
// A track is a list of pieces laid end to end. Each piece is [name, ...numbers]:
//   flat n · up n h · down n h · hill n h · dip n h     road, n long, h high
//   ramp n h                                            curls up to a lip, ready for a gap
//   kick r deg · catch r deg                            a quarter pipe bending up to that angle, and the same bending down to flat
//   gap w dh [slope]                                    nothing for w, landing dh higher (slope: launch steepness off a bouncer)
//   land n h                                            catches a jump, h down to flat
//   fan w dh                                            a long gap with giant fans blowing up from below, which carry the car over
//   pipe n h                                            through a big pipe, dipping h on the way
//   loop r · twin r  two loops in a corkscrew · boost · bouncer · tube n  through arches of light · crumble n  a bridge that falls down behind you
// and these sit on the track without taking up any of it:
//   stars n     n stars spread along the piece before
//   wall / pins something to smash, dx ahead · barrels  the same, but they blow up and throw the car
//   stack a pyramid of drums · scrap  old cars · balls  giant beach balls · sand  sandcastles · splash  a pool · button  sets off fireworks
//   on what     what the road is from here on: rock, boxes, train, roof, castle (all but rock only for level road), grate, or nothing for planks
//   arch n h    a hill that is a humpback bridge
//   ring        a ring of fire in the middle of the last gap
//   roll        the car rolls right over, corkscrew fashion, in the last gap
//   gate        something huge to drive under: a rock arch, a crane or rings of light
//   cp          checkpoint · key dx dy   hidden key · swing s   a swinging ball that takes s seconds
//   wheel r     a loop drawn as an enormous turning wheel · bowl r deg [deg2]  down one side of a great bowl and up the other
//   fork d · join   from `fork`, just after a kick, a second road runs d below the lip and meets the first again at `join`. Miss the jump and you land on it
//   room n what   straight through a building, in at one window and out at the other. The ceiling is low, and its roof can be driven on
//   lift h      a platform that carries the car up h once it has stopped on it · tip n  a see-saw bridge
//   belt n u    a moving road that pushes the car on with a pull of u, or holds it back if u is below nothing
//   chase v lead what · safe   something comes after the car at v, from `lead` behind, until `safe`
//   press s     a giant press that slams down on the road every s seconds; leave room in front to stop and wait · slow   a sign that says so
export const DECK = 2.3;            // half the width of the road
export const FLOOR = -6;
export const NOSE = 2.6, CEIL = 4.8, TIP = 0.21;       // how high the ceiling of a room is, and how far a see-saw leans (radians)
const STEP = 0.5, LOOP_SHIFT = 5.4, OVERLAP = 0.6;

// Tracks that end lower than they start begin higher up, so none of them runs into the ground.
export function build(spec) {
  const t = lay(spec, 0), low = Math.min(...t.rail.map(p => p.y), ...t.runs.flatMap(q => (q.low ? q.map(p => p.y) : [])));
  return low < -1.5 ? lay(spec, -1.5 - low) : t;
}
function lay(spec, high) {
  const { pieces, bend = 1, seed = 1 } = spec;
  const wob = x => bend * (3 * Math.sin(x * 0.035 + seed) + 1.4 * Math.sin(x * 0.083 + seed * 2));
  const runs = [], rail = [], loops = [], stars = [], smash = [], boosts = [], cps = [], swings = [], presses = [], slows = [], gaps = [], tubes = [], rings = [], rolls = [], fans = [], pipes = [], gates = [], arches = [], lows = [], rooms = [], bowls = [], movers = [], chases = [], walls = [], belts = [];
  let forked = null, joined = false, hunt = null, key = null, x = 0, y = high, base = 0, side = 1, skin = '', run = null, last = [], slope = 0;

  const put = (px, py, kind, z = base, extra) => {
    const p = { x: px, y: py, z: z + wob(px), yaw: (wob(px + 0.1) - wob(px - 0.1)) / 0.2, kind, skin, ...extra };
    if (kind !== 'air' && kind !== 'lift' && kind !== 'tip') { if (!run) { runs.push(run = []); run.joined = joined; joined = false; if (forked && !forked.up) forked.up = run.nose = true; } run.push(p); }
    rail.push(p); last.push(p);
    return p;
  };
  const road = (n, f, kind = 'road') => {
    last = []; const x0 = x, y0 = y, k = Math.max(2, Math.ceil(n / STEP));
    for (let i = run ? 1 : 0; i <= k; i++) put(x0 + n * i / k, y0 + f(i / k), kind);
    x = x0 + n; y = y0 + f(1); slope = 0;
  };
  const ease = t => t * t * (3 - 2 * t), hump = t => (1 - Math.cos(t * Math.PI * 2)) / 2;
  // Part of a circle of size r: `fy` and `fx` give the shape for each angle up to e.
  const arc = (r, e, fy, fx) => { last = []; const x0 = x, y0 = y, k = Math.ceil(r * e / STEP); for (let i = run ? 1 : 0; i <= k; i++) put(x0 + r * fx(e * i / k), y0 + r * fy(e * i / k), 'road'); x = x0 + r * fx(e); y = y0 + r * fy(e); slope = 0; };
  const at = dx => ({ x: x + dx, y });
  const P = {
    flat: n => road(n, () => 0),
    up: (n, h) => road(n, t => h * ease(t)),
    down: (n, h) => road(n, t => -h * ease(t)),
    hill: (n, h) => road(n, t => h * hump(t)),
    dip: (n, h) => road(n, t => -h * hump(t)),
    ramp: (n, h) => { road(n, t => h * t * t); slope = 2 * h / n; },
    land: (n, h) => road(n, t => -h * (1 - (1 - t) ** 2)),
    boost: () => { road(1, () => 0); boosts.push({ a: x, b: x + 3 }); road(3, () => 0, 'boost'); road(1, () => 0); },
    bouncer: () => { road(4, () => 0, 'bounce'); slope = 1.5; },
    gap: (w, dh = 0, m = slope) => {
      last = []; run = null;
      const k = (m * w - dh) / (w * w), n = Math.ceil(w / STEP);
      gaps.push({ a: x, b: x + w });
      for (let i = 1; i < n; i++) { const d = w * i / n; put(x + d, y + m * d - k * d * d, 'air'); }
      x += w; y += dh;
    },
    fan: (w, dh = 0) => { const m = slope, a = x, y0 = y; P.gap(w, dh); fans.push({ a, b: a + w, y: y0, m, k: (m * w - dh) / (w * w) }); },
    pipe: (n, h = 0) => { pipes.push({ a: x, b: x + n }); P.dip(n, h); },
    roll: () => { const g = gaps[gaps.length - 1]; rolls.push({ a: g.a, b: g.b }); },
    tube: n => { tubes.push({ a: x, b: x + n }); road(n, () => 0); },
    crumble: n => road(n, t => -0.35 * hump(t), 'crumble'),
    ring: () => { const g = gaps[gaps.length - 1], air = rail.filter(p => p.kind === 'air' && p.x > g.a && p.x < g.b), p = air[air.length >> 1]; rings.push({ x: p.x, y: p.y + 1.6, z: p.z, yaw: p.yaw }); },
    twin: r => { P.loop(r); P.loop(r + 0.5, loops.length - 1); },
    kick: (r, deg) => { const e = deg * Math.PI / 180; arc(r, e, a => 1 - Math.cos(a), a => Math.sin(a)); slope = Math.tan(e); },
    catch: (r, deg) => { const e = deg * Math.PI / 180, h = 1 - Math.cos(e), w = Math.sin(e); arc(r, e, a => 1 - Math.cos(e - a) - h, a => w - Math.sin(e - a)); },
    loop: (r, after) => {
      if (after === undefined) side = base > 0.1 ? -1 : 1;
      last = []; const cx = x, cy = y + r, z0 = base, n = Math.ceil(r * 9), id = loops.length;
      loops.push({ cx, cy, r, side, after }); if (after !== undefined) loops[after].more = true;
      for (let i = 1; i <= n; i++) {
        const t = i / n, a = t * Math.PI * 2;
        put(cx + Math.sin(a) * r, cy - Math.cos(a) * r, 'loop', z0 + side * LOOP_SHIFT * ease(t), { loop: id, turn: a });
      }
      base += side * LOOP_SHIFT;
    },
    on: (what = '') => { skin = what; },
    arch: (n, h) => { arches.push({ a: x, b: x + n, y }); P.hill(n, h); },
    gate: (dx = 0) => gates.push(at(dx)),
    stars: n => { for (let i = 0; i < n; i++) stars.push({ on: last, t: (i + 0.5) / n }); },
    wall: (dx = 0) => smash.push({ ...at(dx), kind: 'wall' }),
    barrels: (dx = 0) => smash.push({ ...at(dx), kind: 'barrels' }),
    pins: (dx = 0) => smash.push({ ...at(dx), kind: 'pins' }),
    stack: (dx = 0) => smash.push({ ...at(dx), kind: 'stack' }),
    scrap: (dx = 0) => smash.push({ ...at(dx), kind: 'scrap' }),
    balls: (dx = 0) => smash.push({ ...at(dx), kind: 'balls' }),
    sand: (dx = 0) => smash.push({ ...at(dx), kind: 'sand' }),
    splash: (dx = 0) => smash.push({ ...at(dx), kind: 'splash' }),
    button: (dx = 0) => smash.push({ ...at(dx), kind: 'button' }),
    cp: () => cps.push(at(0)),
    key: (dx, dy) => { key = { x: x + dx, y: y + dy }; },
    swing: s => swings.push({ ...at(0), s }),
    slow: () => slows.push(x),
    wheel: r => { P.loop(r); loops.at(-1).wheel = true; },
    bowl: (r, deg, deg2 = deg) => { const a = x, y0 = y; P.catch(r, deg); P.boost(); P.kick(r, deg2); bowls.push({ a, b: x, y: y0 }); },
    fork: d => { forked = { x: x + 0.05, y: y - d }; },
    join: () => {                                                            // the lower road: level to land on, then gentle bumps to the place where the two meet
      const { x: x0, y: y0 } = forked, n = Math.ceil((x - x0) / STEP), low = []; low.low = true;
      for (let i = 0; i <= n; i++) { const t = i / n, px = x0 + (x - x0) * t, d = px - x0, bump = 0.45 * hump(Math.max(0, d - 12) / 9 % 1) * (x - px > 36 && d > 12 ? 1 : 0); low.push({ x: px, y: y0 + (y - y0) * ease(t) + bump, z: base + wob(px), yaw: (wob(px + 0.1) - wob(px - 0.1)) / 0.2, kind: 'road', skin: '' }); }
      runs.push(low); lows.push({ a: x0, b: x, run: low }); forked = null; joined = true; run = null;
    },
    room: (n, what) => { rooms.push({ a: x, b: x + n, y, h: CEIL, what }); smash.push({ ...at(0), kind: 'glass' }); road(n, () => 0); smash.push({ ...at(0), kind: 'glass' }); },
    lift: h => {                                                             // the way up for easy driving goes straight up the middle
      const a = x, mid = x + 7, y0 = y, i = movers.length, more = { still: true, mover: i }; last = []; run = null;
      for (let k = 1; k <= 14; k++) put(a + k / 2, y0, 'lift', base, more);
      const n = Math.ceil(h / STEP); for (let k = 1; k <= n; k++) put(mid, y0 + h * k / n, 'lift', base, more);
      for (let k = 1; k < 12; k++) put(mid + k / 2, y0 + h, 'lift', base, more);
      run = null; runs.at(-1).open = true; x = a + 13; y = y0 + h; slope = 0; movers.push({ kind: 'lift', a, b: x, y: y0, h, time: 0.8 + h / 5.5 }); walls.push([{ x, y: y0 - 1 }, { x, y: y - 0.9 }]);
    },
    tip: n => {
      const a = x, cx = x + n / 2, cy = y + n / 2 * Math.sin(TIP), i = movers.length; last = [];
      const m = { kind: 'tip', a, b: a + n, cx, cy, n }; for (let k = 1; k < n * 2; k++) { const px = a + k / 2, t = tipped(m, px); put(px, cy + (px - cx) * Math.tan(t), 'tip', base, { mover: i, tilt: t }); }
      run = null; movers.push(m); x = a + n; slope = 0;
    },
    belt: (n, u) => { belts.push({ a: x, b: x + n, u }); road(n, () => 0, 'belt'); for (const p of last) p.u = u; },
    chase: (v, lead, what) => { hunt = { a: x, b: 1e9, v, lead, what }; chases.push(hunt); },
    safe: () => { hunt.b = x; },
    press: s => presses.push({ ...at(0), s, o: (x * 0.137) % 1 }),
  };
  P.flat(14); cps.push({ x: 7, y: high });
  for (const [name, ...args] of pieces) P[name](...args);
  P.on(); P.flat(9);
  // Tracks without stars of their own get some in every jump, loop and arch, for easy driving.
  if (!stars.length) {
    const lay = (n, ok) => { const on = rail.filter(ok); if (on.length > n) for (let i = 0; i < n; i++) stars.push({ on, t: (i + 0.5) / n }); };
    gaps.forEach((g, i) => { if (g.b - g.a > 14 || i % 2 === 0) lay(g.b - g.a > 14 ? 5 : 3, p => p.kind === 'air' && p.x > g.a && p.x < g.b); }); loops.forEach((_, i) => lay(6, p => p.loop === i)); for (const q of [...arches, ...pipes, ...bowls, ...rooms, ...movers]) lay(4, p => p.x > q.a && p.x < q.b); stars.sort((a, b) => a.on[0].x - b.on[0].x);
  }
  const finish = { x, y };
  P.flat(26); smash.push({ x: x - 13, y, kind: 'tower' });
  const end = x;
  P.flat(16); P.up(8, 7);

  // Distance along, and the way the track points, for driving on rails.
  let s = 0;
  rail.forEach((p, i) => {
    const q = rail[i - 1], n = rail[i + 1] || p, o = q || p;
    if (q) s += Math.hypot(p.x - q.x, p.y - q.y);
    p.s = s; p.a = p.still ? 0 : p.tilt ?? Math.atan2(n.y - o.y, n.x - o.x);
  });
  // Keep angles running on through loops instead of jumping at half a turn.
  for (const p of rail) if (p.loop !== undefined) { p.a = p.turn; }
  const zAt = X => {                          // sideways position of the plain road at X
    let lo = 0, hi = flat.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (flat[m].x < X) lo = m + 1; else hi = m; }
    const b = flat[lo], a = flat[Math.max(0, lo - 1)], t = b.x > a.x ? Math.min(1, Math.max(0, (X - a.x) / (b.x - a.x))) : 1;
    return { z: a.z + (b.z - a.z) * t, yaw: a.yaw + (b.yaw - a.yaw) * t, y: a.y + (b.y - a.y) * t, a: Math.abs(b.a) < 1.5 ? b.a : 0 };
  };
  const flat = rail.filter(p => p.loop === undefined);

  // Solid edges. Each one pushes to its left, so road runs left to right and a loop turns anticlockwise.
  const segs = [];
  const seg = (a, b, kind, loop, half) => segs.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y, za: a.z, zb: b.z, kind, loop, half, u: b.u });
  for (const r of runs) {
    const f = r[0], l = r[r.length - 1];
    if (r.nose) { const n = { x: f.x - NOSE, y: f.y - NOSE * 0.62, z: f.z }; seg(n, f, 'road'); segs.at(-1).soft = true; seg({ ...n, y: n.y - 0.3 }, n, 'edge'); segs.at(-1).soft = true; }     // a slanting plate, so that a jump that is nearly long enough still gets up
    else if (!r.joined) seg({ x: f.x, y: f.y - 1, z: f.z }, f, 'edge');
    for (let i = 1; i < r.length; i++) {
      const a = r[i - 1], b = r[i];
      if (b.kind !== 'loop') { if (a.kind === 'loop') seg({ ...a, x: b.x - STEP, y: b.y }, b, b.kind); else seg(a, b, b.kind); continue; }
      if (b.turn <= Math.PI + OVERLAP) seg(a, b, 'loop', b.loop, 0);
      if (b.turn >= Math.PI - OVERLAP) seg(a, b, 'loop', b.loop, 1);
    }
    if (!r.low && !r.open) seg(l, { x: l.x, y: l.y - 1, z: l.z }, 'edge');
  }
  for (const [a, b] of walls) seg({ ...a, z: zAt(a.x).z }, { ...b, z: zAt(b.x).z }, 'edge');
  for (const q of rooms) {                                                   // the wall over the window, the ceiling, and the roof on top
    const z = zAt(q.a).z, top = q.y + q.h, p = (x, y) => ({ x, y, z });
    seg(p(q.a, top), p(q.a, top + 1), 'edge'); for (let x = q.b; x > q.a; x -= 2) seg(p(x, top), p(Math.max(q.a, x - 2), top), 'ceiling'); for (let x = q.a; x < q.b; x += 2) seg(p(x, top + 1), p(Math.min(q.b, x + 2), top + 1), 'road'); seg(p(q.b, top + 1), p(q.b, top), 'edge');
  }
  const CELL = 4, grid = new Map();
  for (const g of segs) for (let c = Math.floor((Math.min(g.ax, g.bx) - 1) / CELL); c <= Math.floor((Math.max(g.ax, g.bx) + 1) / CELL); c++) {
    if (!grid.has(c)) grid.set(c, []); grid.get(c).push(g);
  }
  const near = X => grid.get(Math.floor(X / CELL)) || [];

  for (const q of gates) { for (const l of loops) if (Math.abs(q.x - l.cx) < 21) q.x = l.cx - 21; q.y = zAt(q.x).y; }     // well clear of loops, where the camera swings round
  const starList = stars.map(({ on, t }) => {
    const p = on[Math.min(on.length - 1, Math.floor(t * on.length))], up = p.kind === 'air' ? 0.1 : 0.5;
    return { x: p.x - Math.sin(p.a) * up, y: p.y + Math.cos(p.a) * up + 0.5, z: p.z, s: p.s };
  });
  for (const o of [...smash, ...swings, ...presses, ...cps, ...gates, ...(key ? [key] : [])]) o.z = zAt(o.x).z;
  for (const m of movers) { m.za = zAt(m.a).z; m.zb = zAt(m.b).z; m.z = (m.za + m.zb) / 2; m.yaw = zAt((m.a + m.b) / 2).yaw; }
  finish.z = zAt(finish.x).z; finish.yaw = zAt(finish.x).yaw;
  const sAt = X => { let best = 0; for (const p of flat) { if (p.x > X) break; best = p.s; } return best; };
  for (const o of [...smash, finish]) o.s = sAt(o.x); for (const o of [...swings, ...presses]) o.at = sAt(o.x);
  return { out: sAt(end - 8), runs, rail, loops, stars: starList, smash, boosts, cps, swings, presses, slows, gaps, tubes, rings, rolls, fans, pipes, gates, arches, lows, rooms, bowls, movers, chases, belts, key, finish, end, near, zAt, length: s };
}

// How a see-saw leans when a car is at x: up ahead at first, then over it goes. With full controls the car's weight does this instead.
export const tipped = (m, x) => { const t = Math.min(1, Math.max(0, (x - m.cx + 0.5) / 5)); return TIP * (1 - 2 * t * t * (3 - 2 * t)); };

// How far round the car has rolled at x, on its way through a corkscrew jump.
export const rollAt = (track, x) => { for (const q of track.rolls) if (x > q.a + 1 && x < q.b - 1.5) { const t = (x - q.a - 1) / (q.b - q.a - 2.5); return t * t * (3 - 2 * t) * Math.PI * 2; } return 0; };

const lv = (name, world, pieces, more) => ({ name, world, pieces, ...more });
const F = 'flat', S = 'stars', R = 'ramp', G = 'gap', L = 'land', B = 'boost', C = 'cp';

// Stretches used again and again. Each is a list of pieces to spread into a track.
const K = 'kick', H = 'catch', O = 'on';
const over = (what, n, ...more) => [[O, what], [F, n], ...more, [O]];                       // drive over the top of something real
const hop = (w = 9, dh = 0) => [[K, 8, 35], [G, w, dh], [H, 12, 35]];                      // no boost needed
const sky = (w = 16, r = 14, deg = 50) => [[B], [K, r, deg], [G, w, 0], [H, 18, 45]];       // flat out up a wall and into the clouds
const spin = (w = 16, r = 14, deg = 48, dh = 0) => [[B], [K, r, deg], [G, w, dh], ['roll'], [H, 18, 45]];   // the same, rolling right over on the way
const float = (w = 30, dh = 0) => [[K, 10, 38], ['fan', w, dh]];                             // carried across on a great wind
const fall = (h, w = 10) => [[G, w, -h, 0], [H, 22, 45]];                                  // off the edge of a cliff

// A boost, then a rock so short that a car flat out sails right over it, and a bouncer to cross the rest. Brake before you jump.
const trap = (what, n = 8, run = 16) => [[B], ['slow'], [F, run], [K, 8, 35], [G, 9, 0], ...over(what, n), ['bouncer'], [G, 12, 0], [H, 12, 35]];
// Presses to wait for, one after another.
const stomp = (...turns) => [[F, 16], ...turns.flatMap(s => [['press', s], [F, 10]])];
// A ball, then a press, then a ball, with just enough room to stand between them.
const dodge = (ball, turn) => [[F, 14], ['swing', ball], [F, 11], ['press', turn], [F, 11], ['swing', ball + 0.3], [F, 10]];

// Little drivers: always finishable, something fun every couple of seconds.
// Tracks go from one real thing to the next, cliff tops, train roofs, containers, rooftops, with planks and ramps between.
// Each has one idea of its own, meets it small, then ends on the biggest version of it.
export const LITTLE = [
  // Hello: a grassy ridge, one of everything gentle, a humpback bridge.
  lv('First drive', 'alpine', [[F, 6], [O, 'rock'], [F, 8], [S, 3], ['hill', 14, 2], [S, 3], ['wall', 6], [F, 14], [O], [F, 6], ['splash', 0], [F, 14], ...hop(9), [F, 8], ['pins', 2], [F, 10],
    ['arch', 22, 5], [S, 5], [F, 6], ...over('rock', 14, ['button', -8]), ['gate', 2], [F, 14], ['swing', 5], [F, 10], [C], [F, 6], [F, 6], [K, 10, 40], [G, 14, 0], [S, 6], [H, 13, 38], [F, 8]], { flips: 1, t: 16.2 }),
  // Loops with cogs turning beside them.
  lv('Loop the loop', 'alpine', [[F, 8], [S, 3], [B], [F, 3], ['loop', 4], [S, 7], [F, 10], ...over('rock', 16, ['barrels', -8]), [F, 8], ...hop(9), [F, 8],
    [B], [F, 2], ['loop', 5.5], [S, 8], [F, 24], ['press', 5], [F, 10], [C], [F, 6], [F, 12], [O, 'rock'], ['dip', 22, 4], [S, 5], [O], [F, 4], [B], [F, 2], ['twin', 4.5], [S, 7], [F, 8]], { flips: 1, t: 19.7 }),
  // Along the roof of a goods train.
  lv('Cactus hop', 'canyon', [[O, 'rock'], [F, 4], ['hill', 12, 2.2], [S, 3], ['hill', 14, 3], [S, 3], [F, 6], [O], [K, 8, 35], [G, 9, 0.6], [S, 4], ...over('train', 22, [S, 4]), ['scrap', 3], [F, 14], ['crumble', 20], [S, 5], [O, 'rock'], [F, 10], [O],
    [K, 9, 40], [G, 13, 0], [S, 5], ...over('train', 34, [S, 5]), [F, 14], ['swing', 4.6], [F, 10], [C], [F, 6], [F, 6], ['gate', 3], ['button', 0], [F, 8], [B], [K, 12, 45], [G, 22, 0], ['ring'], [S, 8], [H, 16, 45], [F, 6]], { flips: 1, t: 20.4 }),
  // Bouncing from rock to rock, then off the cliff.
  lv('Canyon bounce', 'canyon', [[F, 8], [S, 3], [K, 8, 35], [G, 9, -2], [S, 3], [H, 18, 38], [F, 4], ['bouncer'], [G, 11, 1], [S, 5], ...over('rock', 16, ['barrels', -7]), [F, 4], ['bouncer'], [G, 11, 0], [S, 5], [H, 14, 35], [F, 8], ['bouncer'], [G, 11, 0], [S, 5], [H, 14, 35], [F, 4], ...over('rock', 14, ['scrap', -8]),
    ['bouncer'], [G, 10, 2], [S, 4], [F, 12], ['bouncer'], [G, 10, 2], [S, 4], [F, 12], ['bouncer'], [G, 10, 2], [S, 4], ...over('rock', 20, [S, 3]), ['gate', 0], [G, 12, -8, 0], [S, 6], [H, 22, 45], [F, 14], ['press', 4.6], [F, 10], [C], [F, 6], [F, 6]], { flips: 1, t: 25.6 }),
  // Up and over stacks of containers.
  lv('Dockside dash', 'docks', [['up', 16, 4], [S, 4], ...over('boxes', 16, [S, 3]), ['down', 14, 4], ['tube', 20], [S, 4], ['splash', 2], [F, 14], ['press', 4.4], [F, 10], [F, 14], ...hop(10), ...over('boxes', 22, ['stack', -10]), [F, 6], ['barrels', 0], [F, 14], ['swing', 4.4], [F, 10], [C], [F, 6], [F, 12],
    ['up', 20, 8], [S, 4], ...over('boxes', 16), ['gate', -6], [O, 'grate'], ['down', 20, 8], [S, 4], [O], [B], [F, 2], ['loop', 5.5], [S, 8], ['splash', 6], [F, 14]], { flips: 1, t: 20.2 }),
  // Two corkscrews.
  lv('Double loop', 'docks', [[F, 6], [B], [F, 2], ['twin', 4], [S, 6], [F, 10], ...over('boxes', 22, ['pins', -12], [S, 3]), [K, 9, 38], [G, 12, 2], [S, 5], ...over('boxes', 16), [H, 14, 30], [F, 2], ['scrap', 2], [F, 14], ['swing', 4.2], [F, 10], [C], [F, 6], [F, 14],
    ['crumble', 20], [S, 5], [F, 4], [O, 'grate'], ['arch', 24, 6], [S, 5], [O], [F, 6], ['button', 0], [F, 14], ['press', 4.4], [F, 10], [F, 10], [B], [F, 2], ['twin', 5.2], [S, 8], [F, 8]], { flips: 2, t: 22.7 }),
  // Rooftop to rooftop, then flat out through the lights.
  lv('City lights', 'city', [['up', 14, 3], [S, 3], ...over('roof', 16), [K, 8, 35], [G, 10, 0], [S, 4], ...over('roof', 20, [S, 3], ['stack', -10]), [K, 8, 35], [G, 10, -2], [S, 4], ...over('roof', 20), ['bouncer'], [G, 11, 0], [S, 5], ['bouncer'], [G, 13, 0], [S, 5], [H, 12, 35], [F, 14], ['press', 4.2], [F, 10], [C], [F, 6], [F, 6],
    ['dip', 20, 3], [S, 4], ['button', 2], [F, 8], ['tube', 26], [S, 5], ['gate', -6], [B], [F, 2], ['loop', 5.5], [S, 8], [F, 24], ['swing', 4], [F, 10], [F, 8], [K, 10, 40], [G, 14, 0], [S, 6], [H, 13, 38], [F, 6]], { flips: 2, t: 25.1 }),
  // Everything saves up for one enormous jump.
  lv('Big rooftop jump', 'city', [[F, 4], ...over('roof', 16, [S, 3]), [K, 8, 35], [G, 11, 0], [S, 4], ...over('roof', 20, ['scrap', -10]), [B], [F, 2], ['loop', 4.5], [S, 7], [F, 24], ['swing', 4], [F, 10], [C], [F, 6], [F, 8], ...over('train', 24, [S, 4]), ['bouncer'], [G, 12, 0], [S, 5], [H, 12, 35], ['barrels', 4], [F, 12],
    ['up', 24, 10], [S, 5], ...over('roof', 18), ['gate', -6], ['down', 20, 9], [S, 4], [B], [F, 4], [B], [K, 14, 48], [G, 19, 0], ['ring'], [S, 9], [H, 18, 45], [F, 14], ['press', 4], [F, 10], [F, 4], ['button', 2], [F, 12]], { flips: 2, t: 24.5 }),
  // Smashing along the ice cliffs.
  lv('Snowy smash', 'snow', [[F, 4], ...over('rock', 28, ['barrels', -20], ['stack', -6]), [F, 4], ['arch', 20, 5], [S, 5], [F, 4], ...hop(11), ...over('rock', 18, ['wall', -9]), ['crumble', 24], [S, 6], [O, 'rock'], ['dip', 24, 4], [S, 5], [O], ['splash', 2], [F, 14], ['press', 4], [F, 10], [C], [F, 6], [F, 12], ['bouncer'], [G, 12, 0], [S, 5], [H, 12, 35], [F, 4],
    ['up', 18, 7], [S, 4], ...over('rock', 20, ['wall', -11]), ['gate', -4], [G, 14, -7, 0], [S, 7], [H, 22, 45], ['stack', 4], [F, 14], ['swing', 3.8], [F, 10], [F, 10], ['barrels', 0], [F, 8]], { flips: 2, t: 24.0 }),
  // The lot, one after another, ending with the biggest jump through fire.
  lv('Christmas run', 'snow', [['tube', 18], [S, 4], [B], [F, 2], ['loop', 4.5], [S, 6], [F, 8], ...over('rock', 16, ['splash', -9]), [K, 9, 40], [G, 14, 0], [S, 6], ...over('train', 32, [S, 4]), [F, 14], ['swing', 3.8], [F, 10], [C], [F, 6], [F, 4], [B], [F, 2], ['twin', 4.5], [S, 7], [F, 10], ['barrels', 0], [F, 8], ['crumble', 20], [S, 5], [F, 4], ['bouncer'], [G, 12, 0], [S, 5], ['bouncer'], [G, 13, 0], [S, 5], [H, 12, 35],
    ['button', 3], [F, 8], ['up', 22, 9], [S, 4], ...over('rock', 12), ['gate', -4], ['down', 20, 9], [B], [K, 14, 48], [G, 20, 0], ['ring'], [S, 9], [H, 18, 45], [F, 14], ['press', 3.8], [F, 10], [F, 6]], { flips: 2, t: 30.6 }),
  // Off to the seaside: over sandcastles, and beach balls to knock about.
  lv('Seaside cruise', 'beach', [[F, 6], [S, 3], ['balls', 2], [F, 14], ...over('castle', 20, [S, 4]), ...hop(10), [F, 6], ['sand', 2], [F, 14], ['swing', 3.9], [F, 10], [F, 12], ['arch', 22, 5], [S, 5], [F, 4], ['splash', 0], [F, 14], ['press', 3.9], [F, 10], [C], [F, 6], [F, 12],
    ...over('castle', 18, ['balls', -9]), [K, 8, 35], [G, 11, 0], [S, 5], ...over('castle', 24, [S, 4]), [G, 10, -3, 0], [S, 4], [H, 14, 38], [F, 4], ['sand', 0], [F, 10], [K, 10, 40], ['fan', 28, 0], [S, 8], [H, 14, 38], [F, 14], ['press', 3.9], [F, 14], ['swing', 3.9], [F, 10], [F, 6]], { flips: 3, t: 23.1 }),
  // Giant fans blow the car across the valley, further each time.
  lv('Windy hill', 'alpine', [[F, 6], [O, 'rock'], ['hill', 14, 1.6], [S, 3], [F, 16], [O], ...float(24), [S, 7], [H, 13, 38], [F, 14], ['press', 3.8], [F, 10], [F, 4], ['pins', 2], [F, 10], ...over('rock', 14, [S, 3]), ['gate', 0], [F, 4], ...float(32), [S, 8], [H, 14, 38], [F, 14], ['swing', 3.8], [F, 10], [C], [F, 6], [F, 4], [O, 'rock'], ['dip', 22, 4], [S, 4], [O], ['stack', 2], [F, 10],
    ['bouncer'], [G, 12, 0], [S, 5], [H, 12, 35], [F, 4], ['button', 0], [F, 14], ['press', 3.8], [F, 14], ['swing', 3.8], [F, 10], [F, 8], ...float(46), ['ring'], [S, 11], [H, 16, 42], [F, 6]], { flips: 3, t: 26.7 }),
  // Down through the great yellow pipes.
  lv('Pipe dream', 'canyon', [[F, 6], ['pipe', 18], [S, 4], [F, 6], ...over('rock', 16, ['barrels', -8]), ['pipe', 26, 5], [S, 6], [F, 14], ['swing', 3.7], [F, 10], [F, 6], ...hop(10), ...over('train', 24, [S, 4]), [F, 4], ['scrap', 2], [F, 12], ['pipe', 30, 7], [S, 6], [F, 8], [K, 8, 35], [G, 9, 0], [S, 5], [H, 13, 38], [F, 14], ['press', 3.7], [F, 10], [C], [F, 6], [F, 6],
    ['up', 20, 8], [S, 4], ...over('rock', 12), ['gate', -4], [G, 12, -7, 0], [S, 5], [H, 22, 45], ['pipe', 24], [S, 5], [B], [F, 5], [B], [K, 12, 45], [G, 20, 0], ['ring'], [S, 8], [H, 16, 45], [F, 14], ['press', 3.7], [F, 14], ['swing', 3.7], [F, 10], [F, 6]], { flips: 3, t: 35.5 }),
  // Corkscrew jumps: the car goes right over, sideways.
  lv('Barrel roll bay', 'docks', [[F, 8], [S, 3], [B], [K, 11, 42], [G, 18, 0], ['roll'], [S, 6], [H, 15, 42], [F, 6], ['stack', 2], [F, 14], ['press', 3.6], [F, 10], [F, 12], ...over('boxes', 22, [S, 4]), [F, 4], [B], [F, 2], ['loop', 5], [S, 8], [F, 10], [B], [K, 12, 45], [G, 22, 0], ['roll'], [S, 7], [H, 16, 45], [F, 6], ['splash', 0], [F, 14], ['swing', 3.6], [F, 10], [C], [F, 6], [F, 12],
    ['pipe', 22, 4], [S, 5], [F, 4], ['button', 0], [F, 8], ['up', 18, 6], [S, 4], ...over('boxes', 16), ['gate', -4], [B], [F, 5], [B], [K, 13, 46], [G, 26, -5], ['roll'], ['ring'], [S, 9], [H, 20, 46], [F, 14], ['press', 3.6], [F, 14], ['swing', 3.6], [F, 10], [F, 8]], { flips: 3, t: 27.6 }),
  // One castle after another, each a bit taller.
  lv('Sandcastle kingdom', 'beach', [['up', 14, 3], [S, 3], ...over('castle', 16, ['sand', -8]), [K, 8, 35], [G, 10, 1], [S, 4], ...over('castle', 18, [S, 3]), [K, 8, 35], [G, 10, 1], [S, 4], ...over('castle', 18, ['balls', -9]), [K, 8, 35], [G, 10, 1], [S, 4], ...over('castle', 18), ['gate', -8], [G, 12, -7, 0], [S, 5], [H, 22, 45],
    ['sand', 4], [F, 14], ['swing', 3.5], [F, 10], [C], [F, 6], [F, 14], ['crumble', 22], [S, 5], [F, 14], ['press', 3.5], [F, 10], [F, 6], ['bouncer'], [G, 12, 2], [S, 5], ['bouncer'], [G, 12, 2], [S, 5], ...over('castle', 22, ['sand', -14], ['balls', -5]), [F, 12], [B], [F, 5], [B], [K, 13, 46], [G, 21, -4], ['ring'], [S, 9], [H, 18, 45], [F, 14], ['press', 3.5], [F, 14], ['swing', 3.5], [F, 10], [F, 4], ['button', 2], [F, 10]], { flips: 3, t: 30.4 }),
  // Up on the wind to the highest roofs in town.
  lv('City in the sky', 'city', [['up', 14, 3], [S, 3], ...over('roof', 14), ...float(26, 5), [S, 7], ...over('roof', 22, ['stack', -12]), ...hop(10), ...over('roof', 14, [S, 3]), ...float(30, 6), [S, 8], ...over('roof', 20, [S, 3]), ['gate', -4], [G, 13, -8, 0], [S, 5], [H, 22, 45], [F, 14], ['press', 3.4], [F, 10], [C], [F, 6], [F, 4],
    ['tube', 22], [S, 5], [B], [F, 2], ['twin', 4.8], [S, 8], [F, 24], ['swing', 3.4], [F, 10], [F, 8], [B], [K, 14, 48], [G, 19, 0], ['roll'], [S, 8], [H, 17, 45], [F, 14], ['press', 3.4], [F, 14], ['swing', 3.4], [F, 10], [F, 6], ['button', 2], [F, 10]], { flips: 3, t: 30.4 }),
  // Through frozen pipes and out into the snow.
  lv('Polar pipes', 'snow', [[F, 4], ['pipe', 24, 4], [S, 5], [F, 4], ['wall', 2], [F, 14], ['swing', 3.3], [F, 10], [F, 12], ...over('rock', 18, [S, 3]), [K, 9, 40], [G, 13, 0], [S, 5], ...over('train', 28, [S, 4]), ['pipe', 30, 7], [S, 6], [F, 4], ...float(34), [S, 8], [H, 14, 38], [F, 4], ['barrels', 2], [F, 14], ['press', 3.3], [F, 10], [C], [F, 6], [F, 12],
    ['up', 22, 9], [S, 4], ...over('rock', 14), ['gate', -4], ['pipe', 20], [S, 4], [G, 13, -9, 0], [S, 5], [H, 22, 45], [F, 2], [B], [F, 2], ['loop', 5.8], [S, 9], [F, 24], ['press', 3.3], [F, 14], ['swing', 3.3], [F, 10], [F, 8]], { flips: 3, t: 29.5 }),
  // All the best bits, one of each, by the sea.
  lv('Grand tour', 'beach', [[F, 4], ...over('castle', 18, ['sand', -10]), ...hop(11), [F, 4], [B], [F, 2], ['loop', 5], [S, 7], [F, 8], ['pipe', 24, 5], [S, 5], [F, 4], ...float(32), [S, 8], [H, 14, 38], [F, 14], ['press', 3.2], [F, 10], [F, 4], ['balls', 2], [F, 12], ['crumble', 20], [S, 5], [F, 4], [B], [K, 12, 45], [G, 22, 0], ['roll'], [S, 7], [H, 16, 45], [F, 6],
    ['bouncer'], [G, 12, 0], [S, 5], [H, 12, 35], [F, 4], [B], [F, 2], ['twin', 5], [S, 8], [F, 24], ['swing', 3.2], [F, 10], [C], [F, 6], [F, 8], ['button', 0], [F, 8], ['up', 20, 8], [S, 4], ...over('castle', 18), ['gate', -8], [B], [K, 14, 48], ['fan', 56, -8], ['roll'], ['ring'], [S, 13], [H, 20, 45], [F, 14], ['press', 3.2], [F, 14], ['swing', 3.2], [F, 10], [F, 8]], { flips: 3, t: 41.0 }),
];

// Big drivers: real physics. `t` is a good time in seconds, measured with sources/vroom-room/drive.mjs.
// Three legs each, split by checkpoints: meet the idea, mix it up, then the big one just before the finish.
export const BIG = [
  lv('Valley sprint', 'alpine', [[O, 'rock'], [F, 4], ['hill', 16, 2.4], [F, 8], [O], ...hop(8), ...over('rock', 16, ['wall', -8]), ['arch', 24, 5], [F, 8], ...stomp(3.6), [C], [F, 4], [B], [F, 2], ['loop', 4.5], [F, 10], [O, 'rock'], ['dip', 24, 4], [O], [F, 12], ...hop(10), [F, 8],
    [C], ...over('rock', 14), ['bouncer'], [G, 10, 0], [H, 12, 35], [F, 8], ['gate', 3], ...sky(15, 12, 45), ['ring'], [F, 8]], { t: 24.2 }),
  // Bridges that fall away behind you, between pillars of rock.
  lv('Timberline gap', 'alpine', [['up', 16, 5], ...over('rock', 10), ['crumble', 20], ...over('rock', 14), [G, 9, -4, 0], [H, 18, 40], [F, 8], ...trap('rock', 9), [F, 6], [C], [F, 8], ['barrels'], [F, 26], [F, 8], ['arch', 26, 7], [F, 14], [K, 9, 38], [G, 9, 2], ...over('rock', 16), ['bouncer'], [G, 10, 2], [H, 14, 35], [F, 6],
    ...stomp(3.4), [C], ...over('rock', 10), ['gate', 0], ['crumble', 26], ...over('rock', 8), [K, 8, 35], [G, 9, 0], ...over('rock', 14), ['crumble', 26], ...over('rock', 12), ...fall(7), [F, 8]], { t: 32.0 }),
  // Loops, each bigger than the last.
  lv('Topsy turvy', 'alpine', [[F, 8], [B], [F, 2], ['loop', 5], [F, 10], ...over('rock', 12), ...sky(15, 12, 45), ...stomp(3.2), [C], [F, 10], [B], ['loop', 4.5], [F, 10], ['bouncer'], ['key', 7, 8.6], [G, 10, 0], [L, 12, 3], [F, 6], [O, 'rock'], ['dip', 26, 6], [O], [F, 4],
    ...trap('rock', 9), [F, 6], [C], [F, 8], [B], ['twin', 4.5], [F, 10], ...hop(10), ...over('rock', 10), ['gate', -8], [B], [B], ['loop', 6.5], [F, 10], ['arch', 26, 7], [F, 6]], { t: 35.5 }),
  // Humps and bouncers, all rhythm.
  lv('Dust hopper', 'canyon', [[O, 'rock'], ['hill', 10, 1.6], ['hill', 11, 2.2], ['hill', 13, 3], [F, 6], [O], ...hop(9), ...over('train', 24), ...trap('train', 9), [F, 6], [C], [F, 8], ['barrels'], [F, 26], [F, 12], [K, 9, 38], [G, 9, 1.5], ...over('train', 33), [F, 6], ['scrap'], [F, 12],
    ...stomp(3.2, 3.2), [C], [O, 'rock'], ['hill', 9, 1.2], ['hill', 9, 1.4], ['dip', 24, 5], [F, 12], [O], ['gate', -4], ['bouncer'], [G, 10, 0], [H, 13, 35], [F, 8], ['bouncer'], [G, 11, 0], [H, 13, 35], [F, 8], ...sky(16), [F, 6]], { t: 36.6 }),
  // Wrecking balls, closer together each time.
  lv('Wrecking yard', 'canyon', [[F, 8], ['swing', 3], [F, 12], ...over('train', 22), ...hop(8), [F, 6], ['swing', 2.6], [F, 14], ...trap('rock', 9), [F, 6], [C], ...over('rock', 20, ['scrap', -12]), ['bouncer'], [G, 10, 1], [H, 13, 32], [F, 8], ['stack'], [F, 12], ['arch', 24, 6], [F, 6], ['swing', 2.4], [F, 10],
    ...stomp(3), [C], [F, 6], ['crumble', 22], ...over('rock', 12), ['swing', 2.4], [F, 9], ['swing', 3], [F, 9], ['swing', 2.6], [F, 12], ['wall'], [F, 8], ['gate', 0], [B], ['twin', 4.8], [F, 10]], { t: 30.2 }),
  // Climb the table mountain, then fall off the end of it.
  lv('Over the mesa', 'canyon', [[O, 'rock'], ['up', 18, 5], [F, 8], [O], [R, 8, 3], [G, 8, 2], ...over('rock', 14), ...stomp(3), [C], [F, 6], [R, 8, 3.2], [G, 8, 2], ['key', -13, -5.3], ...over('rock', 12), [K, 9, 35], [G, 11, -4], [H, 18, 45], [F, 4], [B], ['loop', 5.5], [F, 10],
    ...trap('rock', 9), [F, 6], [C], [O, 'rock'], ['up', 26, 11], [F, 8], [O], ['gate', -3], ...fall(11, 11), [F, 2], [K, 12, 42], [G, 15, 0], ['ring'], [H, 16, 42], [F, 8], ...over('train', 22), [G, 9, -1.5, 0.2], [H, 14, 30], [F, 6]], { t: 29.8 }),
  // Each launch is longer than the last.
  lv('Crane launch', 'docks', [[F, 4], ...sky(13, 10, 42), ...over('boxes', 16), ['bouncer'], [G, 14, 0], ['bouncer'], [G, 10, 0], [H, 12, 35], [F, 4], ...trap('boxes', 9), [F, 6], [C], [F, 8], ['barrels'], [F, 26], ...over('boxes', 11), [B], [F, 2], ['loop', 5.5], [F, 12], [O, 'grate'], ...sky(16, 12, 47), [O],
    ...stomp(3, 2.7), [C], [F, 6], ...over('boxes', 22, ['stack', -12]), ['gate', 4], ['tube', 18], [B], [O, 'grate'], ...sky(20, 15, 50), ['ring'], [O], [F, 8]], { t: 32.6 }),
  // Up the stacks a step at a time, and all the way down in one go.
  lv('Container climb', 'docks', [[F, 6], [K, 8, 35], [G, 8, 1], ...over('boxes', 16), [K, 8, 35], [G, 8, 1], ...over('boxes', 16), [G, 9, -6, 0], [H, 20, 42], [F, 6], ...stomp(2.8), [C], [F, 8], [O, 'grate'], ['arch', 26, 7], [O], [F, 14], [K, 9, 38], [G, 9, 2], ...over('boxes', 16), ['swing', 2.6], [F, 14],
    ...trap('boxes'), [F, 6], [C], [F, 6], [K, 8, 35], [G, 8, 1], ...over('boxes', 21), [K, 8, 35], [G, 8, 1], ...over('boxes', 21), [K, 8, 35], [G, 8, 1], ...over('boxes', 14), ['gate', -2], ...fall(12, 11), [B], [F, 2], ['loop', 6], [F, 10]], { t: 32.2 }),
  lv('Three loop pier', 'docks', [[F, 2], [B], [F, 2], ['loop', 4.5], [F, 6], ...over('boxes', 22, ['scrap', -13]), [B], [F, 2], ['loop', 5.5], [F, 12], ...stomp(3, 2.8), [C], [F, 8], ['barrels'], [F, 26], [F, 8], [R, 9, 3.4], ['key', 6, 5], [G, 12, 0], [L, 12, 3.4], [F, 6], ['bouncer'], [G, 11, 1], ...over('boxes', 16),
    ...trap('boxes'), [F, 6], [C], [F, 4], [O, 'grate'], ['dip', 28, 7], [O], [F, 2], [B], ['twin', 4.5], [F, 10], ...hop(11), [F, 6], ['gate', 0], [B], [B], ['loop', 7], [F, 12]], { t: 36.4 }),
  // Roof to roof without touching the street.
  lv('Rooftop relay', 'city', [['up', 16, 5], ...over('roof', 10), [K, 8, 35], [G, 8, 0], ...over('roof', 14), [K, 8, 35], [G, 9, 0], ...over('roof', 16), ...trap('roof'), [F, 6], [C], [F, 6], ['bouncer'], [G, 13.5, 0], ['bouncer'], [G, 14, 0], ['bouncer'], [G, 11, 0], [H, 12, 35], ...over('roof', 14), [K, 8, 35], [G, 8, 1], ...over('roof', 16), [G, 9, -5, 0], [H, 18, 40], [F, 4],
    ...stomp(2.8), [C], ...over('roof', 10), ...sky(16), ...over('roof', 14), ...hop(10), ['gate', 0], ['tube', 16], ...sky(19, 15, 50), ['ring'], [F, 8], ...trap('roof'), [F, 6]], { t: 41.7 }),
  // Two plunges: one into a loop, one into the longest jump.
  lv('Skyscraper plunge', 'city', [['up', 26, 11], ...over('roof', 14), ...fall(10), [F, 2], [B], ['loop', 5.5], [F, 12], ...trap('roof'), [F, 6], ...trap('roof'), [F, 6], [C], [F, 8], ['barrels'], [F, 26], ...over('train', 22), [F, 4], ['swing', 2.2], [F, 14], ['bouncer'], [G, 14, 0], ['bouncer'], [G, 10, 0], [H, 13, 35], [F, 6],
    ...stomp(2.7), [C], [F, 4], ['up', 28, 13], ['gate', 2], ...over('roof', 14), ...fall(13, 11), [F, 14], [K, 13, 46], [G, 15, 0], ['ring'], [H, 18, 45], [F, 8], [B], ['loop', 6], [F, 10]], { t: 41.5 }),
  // Tunnels of light, flat out.
  lv('Neon nerve', 'city', [['tube', 16], ...sky(14, 12, 45), ...over('roof', 12), ...hop(10), [F, 4], ...stomp(2.8, 2.6), [C], [F, 4], ...over('roof', 20, ['stack', -12]), [B], ['loop', 5.5], [F, 10], ['bouncer'], [G, 13, 1], ['key', 6, 7.7], ['bouncer'], [G, 9, 1], [L, 12, 3], [F, 6],
    ...trap('roof'), [F, 6], ...trap('roof'), [F, 6], [C], [F, 8], ['swing', 2.2], [F, 10], ['tube', 24], [B], ['twin', 5], [F, 8], ['dip', 28, 7], ['tube', 16], ['gate', 0], ...sky(17), ['ring'], [F, 6]], { t: 43.2 }),
  // Thin ice: swinging balls and bridges that will not wait.
  lv('Ice breaker', 'snow', [[F, 6], ['swing', 2.4], [F, 12], ...over('rock', 10), ['crumble', 20], ...over('rock', 12), ...hop(10), [F, 6], ...trap('rock'), [F, 6], ...trap('rock'), [F, 6], [C], [F, 8], ['barrels'], [F, 26], [O, 'rock'], ['dip', 26, 6], [O], [F, 4], [B], ['loop', 5], [F, 12], ['swing', 2], [F, 12], ['bouncer'], [G, 10, 0], [H, 12, 35],
    ...dodge(2.4, 2.8), [C], [F, 8], ['swing', 2.2], [F, 8], ['swing', 1.9], [F, 10], ['gate', 4], ...over('rock', 8), ['crumble', 26], ...over('rock', 8), [K, 8, 35], [G, 9, 0], ...over('rock', 22), ...sky(16), ['ring'], [F, 8]], { t: 40.6 }),
  // The whole mountain, downhill.
  lv('Avalanche alley', 'snow', [[O, 'rock'], [F, 6], ['down', 18, 5], [F, 6], [O], ['bouncer'], [G, 12, 2], ['bouncer'], [G, 8, 2], ...over('rock', 16), ...stomp(2.7, 2.5), [C], [F, 4], ['scrap', 0], [F, 12], ['arch', 26, 7], [F, 8], [O, 'rock'], ['down', 22, 7], [O], [B], [K, 11, 42], [G, 19, -4], [H, 20, 45], [F, 2], [B], ['loop', 6], [F, 12],
    ...trap('rock'), [F, 6], ...trap('rock'), [F, 6], [C], [F, 8], ['swing', 2.1], [F, 10], [O, 'rock'], ['up', 26, 11], [F, 8], [O], ['gate', -3], ...fall(12, 11), [F, 10], [K, 13, 46], [G, 15, 0], ['ring'], [H, 18, 45], [F, 6], [B], ['loop', 6], [F, 10]], { t: 43.3 }),
  // Everything at once.
  lv('Midnight monster', 'snow', [[F, 2], [B], ['twin', 5], [F, 10], ...sky(15, 13, 47), ...over('train', 22), ...trap('train'), [F, 6], ...trap('train'), [F, 6], [C], [F, 8], ['barrels'], [F, 26], [F, 8], ['swing', 2], [F, 8], ...over('rock', 8), ['crumble', 24], ...over('rock', 8), ['bouncer'], [G, 13, 1], ['bouncer'], [G, 11, 1], [H, 13, 35], [F, 4], ...dodge(2.3, 2.7), [C], ...over('rock', 20, ['stack', -12]), ['up', 24, 10], ['gate', 0], ...over('rock', 10), ...fall(10), [B], ['loop', 7], [F, 14], [B], [R, 11, 5.5], ['key', 9, 6.8], [G, 18, 0], ['ring'], [L, 16, 5.5], [F, 4], ...stomp(2.6)], { t: 47.2 }),
  // Over the sandcastles and off the end of the pier.
  lv('Boardwalk blast', 'beach', [[F, 6], ['balls'], [F, 12], ...hop(9), ...over('castle', 18, ['sand', -10]), [K, 8, 35], [G, 9, 0], ...over('castle', 18), [F, 6], ['arch', 24, 6], [F, 10], ...trap('castle'), [F, 6], ...trap('castle'), [F, 6], [C], [F, 8], ['barrels'], [F, 26], ...over('castle', 14), ['crumble', 22], ...over('castle', 14), [B], ['loop', 5], [F, 12], ['swing', 2.4], [F, 12],
    ...stomp(2.7, 2.5), [C], [F, 6], [K, 8, 35], [G, 8, 1], ...over('castle', 21), [K, 8, 35], [G, 8, 1], ...over('castle', 16, ['balls', -9]), ['gate', 2], ...fall(8), [F, 4], ...sky(16), ['ring'], [F, 8]], { t: 42.0 }),
  // Fans, further apart each time. There is time to flip while you float.
  lv('Sea breeze', 'beach', [[F, 10], ...float(26), [H, 14, 38], [F, 12], ...over('castle', 14), ...hop(9), [F, 8], ...stomp(2.6, 2.4), [C], [F, 6], ['bouncer'], [G, 10, 0], [H, 12, 35], [F, 12], ...float(32, 4), ...over('castle', 22), [G, 9, -4, 0], [H, 18, 40], [F, 6], [B], ['loop', 5.5], [F, 12],
    ...trap('castle'), [F, 6], ...trap('castle'), [F, 6], [C], [F, 10], ...float(28, 4), ...over('castle', 20), ['gate', -8], ...float(50, -4), ['ring'], [H, 18, 45], [F, 8]], { t: 43.6 }),
  // Barrel rolls from the crane docks.
  lv('Corkscrew cove', 'docks', [[F, 6], ...spin(15, 13, 46), [F, 6], ...over('boxes', 20, ['stack', -12]), ...hop(9), [F, 8], ...trap('boxes'), [F, 6], ...trap('boxes'), [F, 6], [C], [F, 6], ['pipe', 24, 5], [F, 12], ['bouncer'], [G, 12, 1], ...over('boxes', 20), [G, 9, -4, 0], [H, 18, 40], [F, 6], [O, 'grate'], ...spin(16, 13, 47), [O], [F, 8],
    ...dodge(2.2, 2.6), [C], [F, 6], [B], ['twin', 4.8], [F, 10], ['swing', 2.3], [F, 10], ['tube', 18], [F, 4], ['gate', 0], [O, 'grate'], ...spin(20, 15, 50), ['ring'], [O], [F, 8]], { t: 43.6 }),
  // Along the tops, with the wind behind you.
  lv('Windmill ridge', 'alpine', [[O, 'rock'], ['hill', 14, 2], ['up', 18, 5], [F, 10], [O], ...float(26), ...over('rock', 20), ['crumble', 22], ...over('rock', 14), ...fall(6), [F, 6], ...stomp(2.6, 2.4), [C], [F, 6], ['swing', 2.5], [F, 12], [B], ['loop', 5.5], [F, 12], ['arch', 26, 7], [F, 14], ...float(34, 5), ...over('rock', 24),
    ...trap('rock'), [F, 6], ...trap('rock'), [F, 6], [C], ...over('rock', 12), ['crumble', 24], ...over('rock', 12), ['gate', -2], ...float(40, -8), [H, 18, 45], [F, 10], ...sky(16), [F, 6]], { t: 46.4 }),
  // Pipes with a wrecking ball waiting at the far end.
  lv('Pipeline', 'canyon', [[F, 6], ['pipe', 24, 4], [F, 12], ...hop(9), ...over('train', 22), ['pipe', 26, 6], [F, 8], ['swing', 2.6], [F, 12], ...trap('train'), [F, 6], ...trap('train'), [F, 6], [C], [F, 4], ...over('rock', 16, ['scrap', -9]), [B], ['loop', 5.5], [F, 10], ['pipe', 30, 7], [F, 12], ['bouncer'], [G, 11, 1], [H, 13, 32], [F, 6], ['swing', 2.2], [F, 12],
    ...stomp(2.5, 2.3, 2.6), [C], [O, 'rock'], ['up', 24, 10], [F, 10], [O], ['gate', -4], ['pipe', 18], ...fall(10), ['pipe', 24], ['swing', 2], [F, 10], ...spin(16), [F, 8]], { t: 44.2 }),
  // Loops two at a time, like the great double loop dare.
  lv('Double dare', 'city', [[F, 4], [B], ['twin', 4.4], [F, 10], ...over('roof', 14), ...hop(9), [F, 18], [B], ['twin', 4.8], [F, 10], ...stomp(2.5, 2.3), [C], [F, 8], ['barrels'], [F, 26], ['tube', 18], [B], ['twin', 5.2], [F, 12], ['swing', 2.2], [F, 12], ['bouncer'], [G, 12, 0], [H, 12, 35], [F, 8],
    ...dodge(2.1, 2.5), [C], [F, 4], ...over('roof', 18, ['stack', -11]), [B], [B], ['twin', 5.8], [F, 10], ['dip', 28, 7], [F, 6], ['gate', 0], [B], [B], ['loop', 7.4], [F, 14], ...trap('roof'), [F, 6], ...trap('roof'), [F, 6]], { t: 52.5 }),
  // Lifted from roof to roof, a storey at a time.
  lv('Cloud hopper', 'city', [['up', 16, 5], ...over('roof', 12), ...float(26, 4), ...over('roof', 24), [K, 8, 35], [G, 9, 0], ...over('roof', 28), ...fall(7), [F, 6], ...trap('roof'), [F, 6], ...trap('roof'), [F, 6], [C], [F, 8], ...float(28, 5), ...over('roof', 24, ['scrap', -14]), ...float(30, 5), ...over('roof', 22), ...fall(11, 11), [F, 6], [B], ['loop', 5.5], [F, 12],
    ...stomp(2.5, 2.3), [C], [F, 6], ['bouncer'], [G, 13, 1], ['bouncer'], [G, 11, 1], ...over('roof', 20), ['gate', -2], ...float(34, 6), ...over('roof', 24), ['tube', 14], ...float(46, -10), ['roll'], ['ring'], [H, 20, 45], [F, 8]], { t: 53.3 }),
  // Slippery pipes and no time to look.
  lv('Frozen pipes', 'snow', [[F, 6], ['pipe', 26, 6], [F, 12], ['swing', 2.2], [F, 12], ...over('rock', 12), ['crumble', 24], ...over('rock', 12), ['pipe', 20], [F, 6], ...dodge(2, 2.4), [C], [F, 6], ...spin(16), [F, 6], ['pipe', 28, 7], [F, 12], ['bouncer'], [G, 13, 1], ['bouncer'], [G, 10, 0], [H, 13, 35], [F, 8], ['swing', 1.9], [F, 12],
    ...trap('rock'), [F, 6], ...trap('rock'), [F, 6], [C], ...over('rock', 14), ['up', 26, 11], ['pipe', 20], ['gate', 2], [F, 6], ...fall(12, 11), [F, 6], [B], ['twin', 5.2], [F, 8], ['pipe', 26, 6], [F, 8], ...sky(17), ['ring'], [F, 8], ...stomp(2.4)], { t: 53.3 }),
  // The bridge is falling, the balls are swinging and the tide is in.
  lv('High tide', 'beach', [[F, 6], ['swing', 2.1], [F, 10], ['crumble', 26], ...over('castle', 14), ...float(30), ...over('castle', 22), ['crumble', 24], ...over('castle', 10), [G, 9, -4, 0], [H, 18, 40], [F, 6], ...trap('castle'), [F, 6], ...trap('castle'), [F, 6], [C], [F, 8], ['swing', 2], [F, 9], ['swing', 2.4], [F, 12], ...spin(16), [F, 6], ['barrels'], [F, 26],
    ...stomp(2.4, 2.2, 2.5), [C], [F, 6], ['bouncer'], [G, 13, 1], ['bouncer'], [G, 10, 0], ...over('castle', 24, ['sand', -13]), ...float(36, 5), ...over('castle', 22), ['gate', -9], ...fall(12, 11), [F, 6], [B], ['loop', 6.5], [F, 10], ...spin(17, 14, 48), ['ring'], [F, 8], ...dodge(2, 2.4)], { t: 53.4 }),
  // Every record in the book: the tallest loops, the longest flight, and a barrel roll through fire.
  lv('World record', 'beach', [[F, 2], [B], ['twin', 5.4], [F, 10], ...spin(17), ...over('castle', 18, ['balls', -10]), [K, 8, 35], [G, 9, 0], ...over('castle', 14), ...trap('castle'), [F, 6], ...trap('castle'), [F, 6], [C], [F, 8], ['barrels'], [F, 26], ['pipe', 28, 7], [F, 10], ['swing', 1.9], [F, 12], ...float(36, 6), ...over('castle', 24), ['crumble', 24], ...over('castle', 12), ...fall(9), [F, 6], [B], [B], ['loop', 7.4], [F, 12],
    ...dodge(1.9, 2.3), [C], [F, 6], ['bouncer'], [G, 13, 1], ['bouncer'], [G, 11, 1], [H, 13, 35], [F, 8], ['swing', 1.8], [F, 10], ['up', 28, 13], ...over('castle', 20), ['gate', -9], [B], [K, 14, 46], ['fan', 72, -13], ['roll'], ['ring'], [H, 22, 45], [F, 10], ...stomp(2.4, 2.2, 2.3)], { t: 63.5 }),
];

// Twelve more, two for each place. These are for both ways of driving from the start.
const MORE = [
  // Down the mountain in one long tumble: every hop lands lower than the last.
  lv('Goat path', 'alpine', [[O, 'rock'], ['up', 20, 7], [F, 6], [O], [K, 8, 35], [G, 9, -2], ...over('rock', 16), [K, 8, 35], [G, 9, -2], ...over('rock', 16, ['wall', -8]), ...fall(5), [F, 8], ...stomp(3.2), [C], [F, 6], ['crumble', 22], ...over('rock', 14), ['bouncer'], [G, 11, 2], ...over('rock', 18), ['swing', 2.8], [F, 14], ...trap('rock', 9), [F, 6],
    [C], [F, 6], [B], ['loop', 5], [F, 10], ['gate', 0], ...sky(16), ['ring'], [F, 8]], { flips: 2, t: 29.5 }),
  // Bridge after humpback bridge, then one great float across the lake.
  lv('Seven bridges', 'alpine', [[F, 6], ['arch', 20, 4], [F, 8], ['arch', 24, 6], [F, 10], ...hop(9), [F, 6], ['splash', 0], [F, 16], ['crumble', 22], [F, 12], ['press', 3], [F, 10], [C], [F, 6], ['arch', 26, 7], [F, 12], ['barrels'], [F, 26], ['crumble', 24], ...over('rock', 14), ...float(34, 3), ...over('rock', 24),
    [C], [F, 6], ['swing', 2.6], [F, 12], ['arch', 28, 8], [F, 10], ['gate', 0], ...float(48, -4), ['roll'], ['ring'], [H, 18, 45], [F, 8]], { flips: 2, t: 34.0 }),
  // Follow the railway: roof to roof along a train that never seems to end.
  lv('Runaway train', 'canyon', [[F, 6], ...hop(9), ...over('train', 24), [K, 8, 35], [G, 9, 0], ...over('train', 24, ['scrap', -14]), [K, 8, 35], [G, 9, 0], ...over('train', 24), [F, 10], ['press', 3], [F, 10], [C], [F, 6], ['pipe', 24, 5], [F, 10], ['bouncer'], [G, 11, 1], ...over('train', 30), ['swing', 2.6], [F, 14],
    ...trap('train', 9), [F, 6], [C], [F, 6], ...over('train', 22, ['stack', -12]), ['gate', 2], [B], [K, 13, 47], [G, 18, 0], ['roll'], ['ring'], [H, 18, 45], [F, 8]], { flips: 2, t: 29.4 }),
  // In and out of the old mine, dodging what is left of the machinery.
  lv('Gold mine', 'canyon', [[F, 6], ['pipe', 26, 6], [F, 12], ['swing', 2.6], [F, 12], ...over('rock', 14), ['crumble', 24], ...over('rock', 12), [F, 10], ['press', 2.8], [F, 10], [C], [F, 6], ['pipe', 30, 7], [F, 10], [B], ['loop', 5], [F, 12], ['barrels'], [F, 26], ...over('train', 22), ...hop(9),
    ...dodge(2.4, 2.8), [C], [O, 'rock'], ['up', 24, 9], [F, 8], [O], ['gate', -3], ...fall(9, 10), [F, 6], ['pipe', 20], ...sky(16), ['ring'], [F, 8]], { flips: 2, t: 31.4 }),
  // Along the quay in the evening: containers, a tunnel of light and a barrel roll off the end.
  lv('Night shift', 'docks', [[F, 6], ...over('boxes', 18), [K, 8, 35], [G, 9, 1], ...over('boxes', 18), [G, 9, -3, 0], [H, 18, 40], [F, 6], ['tube', 22], [F, 10], ['press', 2.8], [F, 10], [C], [F, 6], [O, 'grate'], ['arch', 26, 7], [O], [F, 10], ['bouncer'], [G, 11, 1], ...over('boxes', 24, ['stack', -12]), [F, 8], ['swing', 2.5], [F, 12],
    [C], [F, 6], [B], ['twin', 4.6], [F, 10], ['gate', 0], [O, 'grate'], ...spin(18, 14, 48), ['ring'], [O], [F, 8]], { flips: 2, t: 25.1 }),
  // Something falls, swings or blows up about every three seconds.
  lv('Demolition dock', 'docks', [[F, 8], ['wall'], [F, 14], ['stack'], [F, 14], ...hop(9), [F, 8], ['scrap'], [F, 16], ['swing', 2.5], [F, 12], ['barrels'], [F, 28], [C], [F, 6], ['crumble', 24], ...over('boxes', 16, ['wall', -9]), ['bouncer'], [G, 11, 0], [H, 13, 35], [F, 8], ...stomp(2.8, 2.6), [F, 4], ['stack'], [F, 14],
    ...trap('boxes', 9), [F, 6], [C], [F, 8], ['barrels'], [F, 26], ['gate', 0], [B], ['loop', 6], [F, 12], ...sky(16), ['ring'], [F, 8]], { flips: 2, t: 32.4 }),
  // Rooftops at midnight, lit by the signs.
  lv('Midnight run', 'city', [['up', 16, 4], ...over('roof', 14), [K, 8, 35], [G, 10, 0], ...over('roof', 20), ['tube', 24], [B], ['loop', 5], [F, 12], ['press', 2.7], [F, 10], [C], [F, 6], ...over('roof', 18, ['scrap', -10]), ...float(30, 4), ...over('roof', 24), [G, 9, -5, 0], [H, 20, 42], [F, 8], ['swing', 2.4], [F, 12], ...trap('roof', 9), [F, 6],
    [C], [F, 6], ['tube', 26], [B], ['twin', 4.8], [F, 12], ['gate', 0], ...spin(17), ['ring'], [F, 8]], { flips: 2, t: 33.4 }),
  // Up one side of the tallest tower and off the other.
  lv('Tower drop', 'city', [['up', 22, 8], ...over('roof', 14), [K, 8, 35], [G, 9, 1], ...over('roof', 20), ['crumble', 22], ...over('roof', 14), ...fall(9), [F, 8], ...stomp(2.6), [C], [F, 6], ['bouncer'], [G, 13, 1], ['bouncer'], [G, 11, 1], ...over('roof', 22, ['stack', -12]), [F, 6], ['swing', 2.3], [F, 12], [B], ['loop', 6], [F, 12],
    ...trap('roof', 9), [F, 6], [C], [F, 4], ['up', 28, 13], ...over('roof', 14), ['gate', -3], ...fall(13, 12), [F, 6], ['tube', 18], ...sky(17), ['ring'], [F, 8]], { flips: 2, t: 37.1 }),
  // A ski jump, and then a bigger one.
  lv('Ski jump', 'snow', [[O, 'rock'], ['up', 20, 7], [F, 6], ['down', 18, 6], [O], [K, 9, 38], [G, 10, 0], [H, 13, 38], [F, 10], ['press', 2.8], [F, 10], [C], [O, 'rock'], ['up', 24, 9], [F, 6], ['down', 20, 8], [O], [B], [K, 12, 44], [G, 16, 0], [H, 16, 44], [F, 10], ['swing', 2.5], [F, 12], ['wall'], [F, 14],
    [C], [O, 'rock'], ['up', 28, 12], [F, 6], ['gate', -2], ['down', 22, 11], [O], [B], [K, 14, 50], [G, 18, 0], ['roll'], ['ring'], [H, 18, 45], [F, 8]], { flips: 2, t: 23.5 }),
  // Ice bridges that crack behind you, and a tunnel through the glacier.
  lv('Glacier run', 'snow', [[F, 6], ['pipe', 24, 5], [F, 8], ...over('rock', 12), ['crumble', 24], ...over('rock', 12), ...hop(9), [F, 10], ['swing', 2.4], [F, 12], [C], [F, 6], ['crumble', 26], ...over('rock', 14), ['bouncer'], [G, 12, 1], ...over('rock', 20, ['barrels', -11]), [F, 18], ...stomp(2.7, 2.5), [B], ['loop', 5.5], [F, 12],
    ...trap('rock', 9), [F, 6], [C], [F, 4], ['pipe', 28, 7], [F, 6], ...float(36, 5), ...over('rock', 24), ['gate', -8], ...fall(9, 11), [F, 6], ...sky(16), ['ring'], [F, 8]], { flips: 2, t: 40.9 }),
  // Hop from pier to pier with the wind behind you.
  lv('Island hop', 'beach', [[F, 6], ...hop(9), ...over('castle', 20, ['balls', -10]), ...float(26), ...over('castle', 22), [G, 9, -2, 0], [H, 16, 38], [F, 8], ['press', 2.8], [F, 10], [C], [F, 6], ...float(32, 4), ...over('castle', 24, ['sand', -12]), ['bouncer'], [G, 11, 0], [H, 12, 35], [F, 10], ['swing', 2.5], [F, 12], ...trap('castle', 9), [F, 6],
    [C], [F, 6], ['arch', 26, 7], [F, 8], ['splash', 0], [F, 16], ['gate', 0], ...float(54, -3), ['roll'], ['ring'], [H, 18, 45], [F, 8]], { flips: 2, t: 34.8 }),
  // The seafront at sunset, with every fairground ride at once.
  lv('Funfair finale', 'beach', [[F, 6], [B], ['loop', 4.6], [F, 10], ['balls'], [F, 14], ['bouncer'], [G, 11, 0], ['bouncer'], [G, 11, 0], [H, 12, 35], [F, 12], ['swing', 2.4], [F, 12], [C], [F, 6], [B], ['twin', 4.6], [F, 10], ['pipe', 26, 6], [F, 10], ...stomp(2.6, 2.4), ...over('castle', 18, ['sand', -10]), ['crumble', 24], ...over('castle', 12),
    ...trap('castle', 9), [F, 6], [C], [F, 6], ['tube', 20], [B], ['loop', 6], [F, 12], ['gate', 0], ...spin(17), ['ring'], [F, 8], ['button', 2], [F, 12]], { flips: 2, t: 38.4 }),
];
const stamp = (list, k) => list.map((l, i) => ({ ...l, id: k + i }));
// Every track, place by place and gentler ones first. An `id` stays with its track for good, because stars and best times are saved by it.
const HARD = ['b17', 'b18', 'b19', 'b20', 'b21', 'b22', 'b23', 'b24'], ALL = [...stamp(LITTLE, 'l'), ...stamp(MORE, 'n'), ...stamp(BIG, 'b')], rank = l => (l.id[0] === 'l' ? 0 : HARD.includes(l.id) ? 3 : l.id[0] === 'n' ? 2 : 1);
export const WORLDS = ['alpine', 'canyon', 'docks', 'city', 'snow', 'beach'];
export const TRACKS = WORLDS.flatMap(w => ALL.filter(l => l.world === w).sort((a, b) => rank(a) - rank(b)));
export const byId = id => TRACKS.find(l => l.id === id);

// One cup for each place, driven back to back. The list stays as it is, so that a cup time always means the same tracks.
// The bends in a track come from its seed.
export const seedOf = id => (+String(id).slice(1) || 0) * 3 + ({ l: 2, b: 1, n: 4 }[id?.[0]] || 1);
export const CUPS = [['alpine', 'Mountain Cup', 'emerald'], ['canyon', 'Canyon Cup', 'copper'], ['docks', 'Harbour Cup', 'cobalt'], ['city', 'City Cup', 'violet'], ['snow', 'Snow Cup', 'ice'], ['beach', 'Beach Cup', 'gold']]
  .map(([id, name, paint]) => { const list = ALL.filter(l => l.world === id && l.id[0] === 'b').map(l => l.id); return { id, name, paint, list, t: list.reduce((n, i) => n + byId(i).t, 0) }; });

// A fresh track from a number: the same number always gives the same track.
export function surprise(mode, seed) {
  let n = seed * 7919 + 13;
  const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const pick = a => a[Math.floor(rnd() * a.length)], int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const world = pick(['alpine', 'canyon', 'docks', 'city', 'snow', 'beach']), solid = { docks: 'boxes', city: 'roof', beach: 'castle' }[world] || 'rock';
  const little = [
    () => { const h = 2 + rnd() * 1.4; return [[R, 9, h], [G, Math.round(h * 4.4), 0], [S, 5], [L, 10, h]]; },
    () => [[B], ['loop', 4 + rnd()], [S, 7], [F, 10]],
    () => [['hill', 11, 2], ['hill', 12, 2.8], [S, 3]],
    () => [['wall', 5], [F, 14]], () => [['stack', 5], [F, 16]], () => [['scrap', 4], [F, 16]], () => [['splash', 2], [F, 12], ['button', 0], [F, 10]], () => [['barrels', 5], [F, 14]],
    () => [['bouncer'], [G, 11, 0], [S, 5], ['bouncer'], [G, 12, 0], [S, 5], [L, 10, 2.4]],
    () => [['up', 16, 6], [S, 4], ['down', 18, 6], [S, 4]],
    () => [...over(solid, 22, [S, 4]), [K, 9, 38], [G, 12, 0], [S, 5], [H, 13, 38]], () => [['arch', 24, 6], [S, 5]],
    () => [[B], ['twin', 4 + rnd() * 0.6], [S, 7], [F, 10]], () => [[F, 4], ['crumble', 20], [S, 5], [F, 4]], () => [['tube', 20], [S, 4]], () => [[B], [R, 10, 4], [G, 20, 0], ['ring'], [S, 7], [L, 12, 4]],
    () => [[F, 4], ...float(26 + Math.round(rnd() * 14)), [S, 8], [H, 14, 38]], () => [['pipe', 26, 5], [S, 5]], () => [[F, 14], ['press', 4], [F, 10]], () => [[F, 14], ['swing', 4], [F, 10]], () => [[B], [K, 12, 45], [G, 22, 0], ['roll'], [S, 7], [H, 16, 45]], () => [[world === 'beach' ? 'balls' : 'pins', 4], [F, 14]],
  ];
  const big = [
    () => [[F, 12], [R, 9, 3 + rnd() * 0.6], [G, int(8, 11), 0], [L, 12, 3.2]],
    () => [[F, 6], [B], ['loop', 4 + rnd() * 1.4], [F, 10]],
    () => [[F, 8], [B], [R, 10, 5], [G, int(14, 17), 0], [L, 14, 5]],
    () => [[F, 12], ['bouncer'], [G, 14, 0], ['bouncer'], [G, 10, 0], [L, 12, 3]],
    () => [['hill', 12, 2], ['hill', 12, 2.6]],
    () => [[F, 10], ['barrels'], [F, 26]],
    () => [[F, 8], ['scrap'], [F, 18]], () => [[F, 8], ['stack'], [F, 18]],
    () => [[F, 12], ['swing', 2.2 + rnd() * 0.8], [F, 12]],
    () => [['up', 18, 7], [F, 8], [R, 8, 2.6], [G, 10, -4], [L, 14, 5.6]],
    () => [[F, 8], [B], ['twin', 4 + rnd()], [F, 12]], () => [[F, 8], ['crumble', 26], [R, 8, 3], [G, 10, 0], [L, 12, 3]], () => [[F, 6], ['tube', 20], [B], [R, 10, 5], [G, 17, 0], ['ring'], [L, 14, 5]],
    () => [['up', 26, 11], ...over(solid, 14), ...fall(11, 11), [F, 6]], () => [[F, 6], ...over(solid, 16), ...hop(int(8, 10)), ...over(solid, 14)], () => [[F, 8], ...sky(int(14, 16), 13, 47), [F, 6]], () => [[F, 6], ['arch', 26, 7], [F, 8]],
    () => [...trap(solid), [F, 6]], () => stomp(+(2.6 + rnd()).toFixed(1)), () => stomp(3, 2.6), () => dodge(2.4, 2.8),
    () => [[F, 12], ...float(int(26, 38)), [H, 14, 38], [F, 4]], () => [[F, 6], ['pipe', 26, 6], [F, 8]], () => [[F, 8], ...spin(int(15, 17), 13, 47), [F, 6]],
  ];
  const from = mode === 'little' ? little : big, pieces = [];
  let was = -1;
  for (let i = 0; i < (mode === 'little' ? 7 : 8); i++) {
    let k; do k = Math.floor(rnd() * from.length); while (k === was); was = k;
    pieces.push(...from[k]());
    if (mode === 'big' && i % 3 === 2) pieces.push([C], [F, 6]); else pieces.push([F, 5]);
  }
  return lv('Surprise', world, pieces, { seed, flips: 2 });
}

// What the road is made of, one word for each metre, for the sound of the tyres and of landing.
export function surfaces(track, world) {
  const earth = { snow: 'snow', beach: 'sand' }[world] || 'dirt', plain = { docks: 'metal', city: 'tar' }[world] || 'wood', skins = { rock: earth, castle: 'sand', roof: 'tar', boxes: 'metal', train: 'metal', grate: 'metal' }, out = [];
  for (const p of track.rail) if (p.kind !== 'air') out[Math.max(0, Math.floor(p.x))] = track.pipes.some(q => p.x > q.a && p.x < q.b) ? 'metal' : p.kind === 'crumble' ? 'wood' : skins[p.skin] || plain;
  for (let i = 0; i < out.length; i++) out[i] ||= out[i - 1] || plain; return out;
}
