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
//   ship        a ship lying under the last gap · snowmen dx  a wall of snowmen to smash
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
  const { pieces, bend = 1, seed = 1, key: hidden } = spec;
  const wob = x => bend * (3 * Math.sin(x * 0.035 + seed) + 1.4 * Math.sin(x * 0.083 + seed * 2));
  const runs = [], rail = [], loops = [], stars = [], smash = [], boosts = [], cps = [], swings = [], presses = [], slows = [], gaps = [], tubes = [], rings = [], rolls = [], fans = [], pipes = [], gates = [], arches = [], lows = [], rooms = [], bowls = [], movers = [], chases = [], walls = [], belts = [], ships = [];
  let forked = null, joined = false, hunt = null, key = hidden ? { x: hidden[0], y: hidden[1] } : null, x = 0, y = high, base = 0, side = 1, skin = '', run = null, last = [], slope = 0;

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
    snowmen: (dx = 0) => smash.push({ ...at(dx), kind: 'snowmen' }),
    splash: (dx = 0) => smash.push({ ...at(dx), kind: 'splash' }),
    button: (dx = 0) => smash.push({ ...at(dx), kind: 'button' }),
    cp: () => cps.push(at(0)),
    key: (dx, dy) => { key = { x: x + dx, y: y + dy }; },
    swing: s => swings.push({ ...at(0), s }),
    slow: () => slows.push(x),
    wheel: r => { P.loop(r); loops.at(-1).wheel = true; },
    bowl: (r, deg, deg2 = deg) => { const a = x, y0 = y; P.catch(r, deg); P.boost(); P.kick(r, deg2); bowls.push({ a, b: x, y: y0 }); },
    fork: (d, what) => { forked = { x: x + 0.05, y: y - d, what }; },
    ship: () => ships.push({ ...gaps[gaps.length - 1], y }),
    join: () => {                                                            // the lower road: level to land on, then gentle bumps to the place where the two meet
      const { x: x0, y: y0 } = forked, n = Math.ceil((x - x0) / STEP), low = []; low.low = true;
      for (let i = 0; i <= n; i++) { const t = i / n, px = x0 + (x - x0) * t, d = px - x0, bump = 0.45 * hump(Math.max(0, d - 12) / 9 % 1) * (x - px > 36 && d > 12 ? 1 : 0); low.push({ x: px, y: y0 + (y - y0) * ease(t) + bump, z: base + wob(px), yaw: (wob(px + 0.1) - wob(px - 0.1)) / 0.2, kind: 'road', skin: '' }); }
      runs.push(low); lows.push({ a: x0, b: x, run: low, what: forked.what }); forked = null; joined = true; run = null;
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
  return { out: sAt(end - 8), runs, rail, loops, stars: starList, smash, boosts, cps, swings, presses, slows, gaps, tubes, rings, rolls, fans, pipes, gates, arches, lows, rooms, bowls, movers, chases, belts, ships, key, finish, end, near, zAt, length: s };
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
const trap = (what, n = 7, run = 16) => [[F, 6], [B], ['slow'], [F, run], [K, 7, 38], [G, 8, 0], ...over(what, n), ['bouncer'], [G, 12, 0], [H, 13, 35]];
// Flat out you sail right past all of these. Each wants a touch of the brake, in its own way.
const short = (what, n = 8) => [[F, 7], [B], ['slow'], [F, 8], [K, 7, 38], [G, 8, 0], ...over(what, n), [K, 6, 40], [G, 7, 1], ...over(what, 10), [G, 7, -3, 0], [H, 14, 38]];      // two short tops, one after the other
const skip = (h = 2, w = 11) => [[F, 11], [B], ['slow'], ['hill', 12, h], [F, 8], ['bouncer'], [G, w, 0], [H, 14, 35]];      // a hump that throws a fast car right over the bouncer
const hurry = (what, u = 9) => [['belt', 20, u], [F, 8], [K, 7, 38], [G, 8, 0], ...over(what, 8), ['bouncer'], [G, 11, 0], [H, 13, 35]];      // a moving road that hands you over too fast
// Two little ledges, each a bit higher, then down. Wants a light foot.
const perch = what => [[B], [F, 8], [K, 7, 38], [G, 8, 1], ...over(what, 9), [K, 6, 40], [G, 7, 1], ...over(what, 10), [G, 7, -3, 0], [H, 14, 38]];
const step = (what, n = 12, h = 2, ...more) => [[K, 7, 42], [G, 6, h], ...over(what, n, ...more)];      // up onto the next storey
const ledge = (what, n = 10, h = 3, ...more) => [[G, 7, -h, 0], ...over(what, n, ...more)];             // and down onto the next one
const plunge = m => ({ 20: [[G, 12, -11, 0], [H, 20, 60]], 25: [[G, 13, -14, 0], [H, 24, 60]], 30: [[G, 14, -16, 0], [H, 29, 60]] })[m];      // metres down, all in one go
// Up onto a road above the road. Miss it, or fall off it, and you carry on underneath.
const upon = [[B], [K, 8, 35], ['fork', 1.45], [G, 14, 4]], back = [['down', 16, 1.9], [G, 8, -3.55, 0], ['join'], [F, 6]];
const high = (...tops) => [...upon, ...(tops.length ? tops : [[F, 40]]), ...back];
const highpipe = (...tops) => { const l = high(...tops); l[2] = ['fork', 1.45, 'pipe']; return l; };
const leap = (w = 18, dh = -5) => [...upon, [F, 30], [B], [K, 9, 40], [G, w, dh], ['join'], [H, 18, 45]];      // the high road ends in mid air
const wheel = r => [[B], ...(r > 9.5 ? [[B]] : [[F, 2]]), ['wheel', r], [F, 10]];
const dish = r => [[B], [G, 8, -3, 0], ['bowl', r, r > 15 ? 58 : 55, 48], [G, r > 15 ? 18 : 14, 0], [H, r > 15 ? 18 : 16, 46]];      // down one side of a bowl and out of the other
const house = (what, n = 26) => [[F, 5], ['room', n, what], [F, 5]];                             // in at one window and out at the other

// Little drivers: gentle, always finishable, something fun every couple of seconds.
// Every track has one big thing of its own. It is met small, comes back harder, and is at its biggest near the end.
export const LITTLE = [
  // Over the humpback bridges, and home through the barn.
  lv('First drive', 'alpine', [[F, 4], [O, 'rock'], ['hill', 14, 2], [O], ['wall', 5], [F, 10], ['arch', 16, 3], [F, 5], ['splash', 0], [F, 6], ...hop(9), ['pins', 6], ['hill', 12, 1.4], ['arch', 20, 4.5], [F, 6], [C],
    ...short('rock'), ...over('rock', 10, ['button', -5]), ['dip', 18, 2.5], ['arch', 28, 7], [F, 4], ...house('barn', 24), ['hill', 10, 1]], { flips: 1, t: 16.2 }),
  // Loops, each one bigger than the last.
  lv('Loop the loop', 'alpine', [[F, 4], [B], [F, 2], ['loop', 4], [F, 8], ['hill', 14, 2.4], [F, 4], ['barrels', 0], [F, 6], [B], [F, 2], ['loop', 5], [F, 10], ...skip(), [C], [F, 4],
    [O, 'rock'], ['dip', 22, 4], [O], [F, 8], [B], [F, 2], ['loop', 6], [F, 10], ...hop(10), ['hill', 12, 1.6], [F, 8], [B], [F, 2], ['twin', 5.2], [F, 8]], { flips: 1, t: 19.7 }),
  // Along the roofs of a goods train, and in at the end of the last wagon.
  lv('Cactus hop', 'canyon', [[O, 'rock'], ['hill', 12, 2.2], ['hill', 14, 3], [O], [F, 8], [K, 8, 35], [G, 9, 0.6], ...over('train', 14), [K, 8, 35], [G, 9, 0], ...over('train', 16, ['scrap', -8]), [G, 7, -3, 0], [H, 14, 38], [F, 12], ['swing', 4.6], [F, 10], [C],
    ['crumble', 18], ...short('train'), [F, 4], [K, 9, 40], [G, 12, 1], ...over('train', 16), [K, 9, 40], [G, 13, 0], ...over('train', 18), ['down', 14, 2], ...house('wagon', 28), ['hill', 12, 1.4]], { flips: 1, t: 20.4 }),
  // Bouncing from rock to rock, then off the cliff.
  lv('Canyon bounce', 'canyon', [['hill', 12, 2], [F, 8], ['bouncer'], [G, 11, 0], [H, 14, 35], [F, 6], ['bouncer'], [G, 11, 2], ...over('rock', 9), ['bouncer'], [G, 10, 2], ...over('rock', 12, ['barrels', -5]), [G, 7, -4, 0], [H, 16, 40], [C], [B], [O, 'rock'], ['dip', 18, 3], [O], [F, 6],
    ['bouncer'], [G, 10, 2], ...over('rock', 9), ['bouncer'], [G, 10, 2], ...over('rock', 9), ['bouncer'], [G, 10, 2], ...over('rock', 9), ['bouncer'], [G, 10, 2], ...over('rock', 14, ['scrap', -7]), ['gate', 0], [G, 10, -8, 0], [H, 22, 45], [F, 6]], { flips: 1, t: 25.6 }),
  // Up the containers, one more storey each time, and round the loop at the bottom.
  lv('Dockside dash', 'docks', [['hill', 12, 1.6], [F, 8], ...step('boxes', 14, 1.6), [G, 7, -3, 0], [H, 14, 38], [F, 6], ['splash', 0], ['hill', 12, 1], [F, 10], ['press', 4.6], [F, 10], [C], [F, 12], ...step('boxes', 11), ...step('boxes', 14, 2, ['stack', -7]), [O, 'grate'], ['down', 16, 5], [O], [F, 4], ['barrels', 0], ['hill', 14, 2],
    [B], [F, 6], ...step('boxes', 11), ...step('boxes', 11), ...step('boxes', 14), [G, 8, -5, 0], [H, 18, 42], [F, 4], [B], [F, 2], ['loop', 5.5], [F, 10]], { flips: 1, t: 20.2 }),
  // Corkscrew loops, and nothing else in the way.
  lv('Double loop', 'docks', [[F, 4], [B], [F, 2], ['twin', 4], [F, 8], ['up', 14, 3], ...over('boxes', 14, ['pins', -7]), ...short('boxes'), [C], [F, 4], [B], [F, 2], ['twin', 4.7], [F, 10], [O, 'grate'], ['arch', 22, 5], [O], [F, 4], ['button', 0], ...hop(10), ['hill', 12, 1.6],
    [B], [F, 2], ['twin', 5.6], [F, 10]], { flips: 2, t: 22.7 }),
  // Straight through the arcade, twice, and round the great sign.
  lv('City lights', 'city', [['up', 14, 3], ...over('roof', 10), [K, 8, 35], [G, 10, 0], ...over('roof', 12, ['stack', -6]), [G, 7, -3, 0], [H, 14, 38], ...house('arcade', 22), ['hill', 12, 1.6], [F, 12], ['press', 4.4], [F, 10], [C],
    [B], ['dip', 18, 3], [F, 6], ['bouncer'], [G, 11, 2], ...over('roof', 12), [K, 8, 35], [G, 9, 0], ...over('roof', 12), ['down', 14, 3], ...house('arcade', 29), ['hill', 12, 1.6], ['button', 0], [F, 8], [B], [F, 2], ['loop', 6.2], [F, 10]], { flips: 2, t: 25.1 }),
  // A lift to the very top of the town, for one enormous jump.
  lv('Big rooftop jump', 'city', [...over('roof', 8), [K, 8, 35], [G, 9, 0], [H, 12, 35], [F, 8], ['lift', 6], ...over('roof', 14, ['scrap', -6]), [G, 7, -4, 0], [H, 16, 40], [F, 14], ['press', 4.2], [F, 10], [C], ['hill', 14, 2], ...short('train'), [F, 10],
    ['lift', 12], ...over('roof', 12), ['down', 18, 8], [B], [F, 4], [B], [K, 14, 47], [G, 24, -9], ['ring'], [H, 24, 55], [F, 6]], { flips: 2, t: 24.5 }),
  // Things to smash along the ice cliffs, and a whole wall of snowmen at the end.
  lv('Snowy smash', 'snow', [...over('rock', 18, ['barrels', -12]), ['hill', 14, 2], ['stack', 2], [F, 12], ...hop(10), ...over('rock', 14, ['wall', -7]), [O, 'rock'], ['dip', 22, 4], [O], ['splash', 2], [F, 14], ['swing', 4], [F, 10], [C],
    ['arch', 20, 5], ['pins', 5], [F, 10], ...short('rock'), ['up', 16, 5], ...over('rock', 12, ['scrap', -6]), [G, 10, -7, 0], [H, 20, 45], [F, 4], [B], ['snowmen', 6], [F, 12], ['snowmen', 0], [F, 10]], { flips: 2, t: 24.0 }),
  // Through the toy workshop, over the train, and one jump through the ring of fire.
  lv('Christmas run', 'snow', [['tube', 14], ['hill', 14, 2], ...house('workshop', 20), ...hop(10), ...over('rock', 12, ['splash', -6]), [K, 9, 40], [G, 13, 0], ...over('train', 18), [G, 7, -3, 0], [H, 14, 38], [F, 12], ['swing', 4], [F, 10], [C],
    [B], [F, 2], ['twin', 4.5], [F, 8], ['barrels', 0], ['crumble', 18], ...skip(), ...house('workshop', 29), ['up', 18, 6], ...over('rock', 8), ['button', 0], ['down', 18, 6], [B], [K, 14, 48], [G, 18, 0], ['ring'], [H, 18, 45], [F, 6]], { flips: 2, t: 30.6 }),
  // Beach balls and sandcastles, and in through the gates of the biggest one.
  lv('Seaside cruise', 'beach', [['hill', 12, 1.6], ['balls', 0], [F, 12], ...over('castle', 14), ...hop(10), ['sand', 2], [F, 12], ['swing', 4.4], [F, 10], ['arch', 20, 4], ['splash', 0], [F, 8], [C],
    ...over('castle', 14, ['balls', -7]), ...skip(), ['sand', 2], ['hill', 14, 2], [F, 8], ...float(28), [H, 14, 38], [F, 12], ['swing', 4.2], [F, 10], ['hill', 12, 1.6], ...house('castle', 29), ['balls', 0], ['hill', 12, 1.2]], { flips: 3, t: 23.1 }),
  // Giant fans blow the car across the valley, further each time.
  lv('Windy hill', 'alpine', [[O, 'rock'], ['hill', 14, 1.6], [F, 4], [O], ...float(24), [H, 13, 38], ['pins', 4], ['hill', 14, 2], [F, 8], ...float(28, 4), ...over('rock', 10), ...float(28, 4), ...over('rock', 10), ['gate', 0], [G, 8, -5, 0], [H, 18, 42], [C],
    [F, 4], ['stack', 0], ['dip', 20, 3], ...skip(), ...float(38), [H, 14, 38], ['hill', 16, 3], [F, 13], [B], [K, 13, 46], ['fan', 64, -2], [H, 18, 45], [F, 6]], { flips: 3, t: 26.7 }),
  // Down through the great yellow pipes, deeper and deeper, into the bowl.
  lv('Pipe dream', 'canyon', [[F, 4], ['pipe', 18, 1.5], [F, 6], ...over('rock', 10, ['barrels', -5]), ['pipe', 26, 5], [F, 12], ['swing', 3.9], [F, 10], [C], [F, 12], ...hop(10), ...over('train', 12), [G, 7, -3, 0], [H, 14, 38], ['pipe', 30, 8], [F, 6], ...short('rock'), ['scrap', 2], [F, 8],
    ['up', 18, 6], ...over('rock', 8), ['pipe', 16], [G, 10, -7, 0], [H, 20, 45], ['pipe', 34, 10], ...dish(18), [F, 6]], { flips: 3, t: 35.5 }),
  // Corkscrew jumps: the car goes right over, sideways. The last one clears a ship.
  lv('Barrel roll bay', 'docks', [['hill', 12, 2], [F, 13], [B], [K, 11, 42], [G, 18, 0], ['roll'], [H, 15, 42], ['stack', 2], [F, 14], ['press', 4], [F, 10], ['up', 14, 3], ...over('boxes', 10), [B], [K, 12, 45], [G, 21, -2], ['roll'], [H, 16, 45], [C],
    ['pipe', 22, 4], [F, 4], ['splash', 0], [F, 8], [B], [F, 6], ...step('boxes', 10), ...step('boxes', 12), [B], [K, 8, 35], [G, 9, 0], ...over('boxes', 11), [G, 7, -4, 0], [H, 16, 40], ['hill', 12, 1.6], [F, 8], [B], [F, 4], [B], [K, 13, 46], [G, 25, -8], ['roll'], ['ship'], [H, 24, 55], [F, 6]], { flips: 3, t: 27.6 }),
  // Up the battlements, each taller than the last, and down the long slide.
  lv('Sandcastle kingdom', 'beach', [['hill', 12, 1.4], [F, 8], ...step('castle', 11), ...step('castle', 12, 2, ['sand', -6]), ['down', 16, 4], ['balls', 2], [F, 12], ['swing', 4], [F, 10], [C], [F, 12], ...step('castle', 10), ...step('castle', 10), ...step('castle', 12, 2, ['balls', -6]), [G, 8, -6, 0], [H, 18, 45], ['crumble', 20], [F, 4],
    [B], [F, 6], ...step('castle', 10), ...step('castle', 10), ...step('castle', 10), ...step('castle', 10), ...step('castle', 12, 2, ['sand', -6]), ['gate', -3], ['down', 34, 13], [B], [K, 9, 38], [G, 15, -1], [H, 15, 40], [F, 6]], { flips: 3, t: 30.4 }),
  // Up on the wind to the highest roofs in town, and down into the bowl.
  lv('City in the sky', 'city', [['up', 14, 3], ...over('roof', 8), ...float(26, 5), ...over('roof', 14, ['stack', -7]), ...short('roof'), [F, 14], ['press', 3.8], [F, 10], [C], [F, 12], ...float(28, 6), ...over('roof', 12), ...float(30, 6), ...over('roof', 14, ['pins', -7]), [G, 10, -8, 0], [H, 20, 45], ['tube', 18],
    ['hill', 14, 2], [F, 8], ...float(34, 7), ...over('roof', 10), ...float(40, 5), ...over('roof', 14), ['down', 24, 9], ...dish(18), [F, 6]], { flips: 3, t: 30.4 }),
  // Through frozen pipes, down to the great ice bowl.
  lv('Polar pipes', 'snow', [[F, 4], ['pipe', 22, 4], ['wall', 2], [F, 12], ['swing', 3.7], [F, 10], ...over('rock', 10), ['pipe', 28, 7], ...skip(), [C], ['pipe', 24, 5], [F, 8], ...float(32), [H, 14, 38], ['barrels', 2], ['hill', 14, 2], [F, 12], ['swing', 3.5], [F, 10],
    ['up', 20, 8], ...over('rock', 8), ['pipe', 18], [G, 10, -8, 0], [H, 20, 45], ['pipe', 34, 10], ...dish(18), [F, 6]], { flips: 3, t: 29.5 }),
  // One small thing from every place, and the ring of fire by the sea.
  lv('Grand tour', 'beach', [['arch', 20, 4], [F, 8], ['bouncer'], [G, 11, 0], [H, 12, 35], ...house('warehouse', 20), ['hill', 12, 1.4], [F, 8], [B], [F, 2], ['loop', 5], [F, 8], [C], ['pipe', 24, 5], [F, 8], ...float(30), [H, 14, 38], ['balls', 2], ...step('castle', 10), ...step('castle', 12, 2, ['sand', -6]), [G, 7, -4, 0], [H, 16, 40], [F, 6], ['tip', 20], [F, 6],
    ...short('castle'), ['crumble', 18], ...over('castle', 10), ...high(), [F, 12], ['swing', 3.6], [F, 10], ['button', 0], ['up', 18, 6], ...over('castle', 8), ['down', 16, 5], [B], [K, 14, 48], [G, 18, 0], ['ring'], [H, 18, 45], [F, 6]], { flips: 3, t: 41.0 }),
];

// Big drivers: real physics. `t` is a good time in seconds, measured with sources/vroom-room/drive.mjs.
// Three legs each, split by checkpoints: meet the big thing, mix it up, then the biggest one just before the finish.
export const BIG = [
  // Two roads: the ridge along the top, or the valley underneath. The top one ends in a leap.
  lv('Valley sprint', 'alpine', [[O, 'rock'], ['hill', 16, 2.4], [F, 4], [O], ...hop(9), ['wall', 4], [F, 10], ...high(), [C], ['dip', 22, 4], ...skip(), [B], [F, 2], ['loop', 4.8], [F, 8], [C], ['hill', 14, 2],
    ...high([F, 10], ['hill', 12, 1.4], [F, 8], [K, 8, 35], [G, 9, 0], [F, 14]), ['arch', 22, 5], [F, 13], ...leap(), [F, 6]], { t: 24.2 }),
  // Bridges that fall away behind you, between pillars of rock, and a leap off the last one.
  lv('Timberline gap', 'alpine', [['up', 16, 5], ...over('rock', 6), ['crumble', 20], ...over('rock', 8), [G, 7, -4, 0], [H, 18, 40], [B], ['crumble', 22], [F, 3], [C], ['arch', 24, 6], [F, 8], ...step('rock', 10), ...step('rock', 10), ['crumble', 26], ...over('rock', 9), ['bouncer'], [G, 10, 0], [H, 13, 35], ['barrels'], ['hill', 16, 2],
    [C], ...perch('rock'), ['crumble', 20], ...over('rock', 8), [K, 8, 35], [G, 9, 0], ...over('rock', 8), [B], ['crumble', 26], [K, 13, 46], [G, 16, 0], [H, 18, 45], [F, 6]], { t: 32.0 }),
  // The water mill turns, and the road goes round it.
  lv('Topsy turvy', 'alpine', [[F, 4], [B], [F, 2], ['loop', 5], [F, 8], ['dip', 22, 4], [F, 8], ...wheel(8), ['hill', 12, 1.6], [F, 8], ...hop(10), [C], [F, 12], ['bouncer'], [G, 10, 0], [L, 12, 3], [O, 'rock'], ['dip', 26, 6], [O],
    ...trap('rock'), [F, 4], [C], [F, 4], ...wheel(9), ['arch', 24, 6], ['splash', 0], [F, 6], ...wheel(10.5), [B], [K, 13, 46], [G, 17, 0], [H, 18, 45], [F, 6]], { t: 35.5 }),
  // Dune after dune, and then the storm comes.
  lv('Dust hopper', 'canyon', [[O, 'rock'], ['hill', 10, 1.6], ['hill', 11, 2.2], ['hill', 13, 3], [O], [F, 8], ...hop(9), ...over('train', 14), ...skip(), [C], [O, 'rock'], ['hill', 12, 2], ['hill', 14, 3], ['hill', 16, 4], [O], [F, 4], ['scrap'], [F, 10], ...step('rock', 10), ...step('rock', 11), [G, 7, -4, 0], [H, 17, 40], [F, 10], ['swing', 3], [F, 10],
    [C], [F, 4], ['chase', 12.5, 24, 'dust'], ['hill', 14, 2], ['hill', 12, 1.4], [F, 6], [K, 8, 35], [G, 9, 0], [H, 12, 35], ['dip', 24, 4], ['hill', 12, 1.6], ['hill', 14, 2.2], [F, 6], ['crumble', 20], [B], [K, 11, 42], [G, 15, 0], [H, 15, 42], ['safe'], ['hill', 12, 1.4]], { t: 36.6 }),
  // Moving roads of scrap, wrecking balls, and a heap of old cars at the end of the belt.
  lv('Wrecking yard', 'canyon', [['hill', 12, 1.6], ['belt', 20, 7], [F, 10], ['swing', 3], [F, 10], ['scrap'], ['dip', 18, 3], [F, 8], ...hop(9), ...over('rock', 10), ['belt', 16, -5], ['dip', 12, 1], ['swing', 2.8], [F, 10], [C], ['arch', 22, 5], ['belt', 24, 9], [K, 9, 38], [G, 13, 0], [H, 14, 38], ['stack'], ['hill', 14, 2],
    ...hurry('rock'), [F, 8], ['swing', 2.6], [F, 9], ['swing', 3], [F, 10], [C], ['up', 16, 5], ['belt', 26, -5], ...over('rock', 6), [G, 7, -4, 0], [H, 16, 40], [F, 4], ['belt', 28, 11], [K, 11, 42], [G, 17, 0], [H, 16, 42], ['scrap', 3], ['scrap', 9], ['stack', 15], [F, 22]], { t: 30.2 }),
  // Climb the table mountain ledge by ledge, then fall off the end of it.
  lv('Over the mesa', 'canyon', [[O, 'rock'], ['hill', 14, 2], [O], [F, 8], ...step('rock', 10), ...step('rock', 12), [G, 7, -4, 0], [H, 16, 40], [C], [F, 6], [R, 8, 3.2], [G, 8, 2], ...over('rock', 10), ...step('rock', 10), ...step('rock', 10), ...plunge(20), [F, 6], ['scrap'], [F, 10], ['swing', 2.8], [F, 7],
    [C], ...skip(), [F, 12], ...step('rock', 10), ...step('rock', 10), ...step('rock', 10), ...step('rock', 10), ...step('rock', 10), ['gate', 0], ...over('rock', 6), ...plunge(25), [F, 8]], { t: 29.8 }),
  // Up on the crane's hook, and off the end of its arm.
  lv('Crane launch', 'docks', [['hill', 12, 1.6], [F, 8], ...hop(10), [F, 8], ['lift', 7], [O, 'grate'], [F, 10], [O], [G, 8, -5, 0], [H, 17, 42], [F, 14], ['press', 3], [F, 10], [C], ['dip', 20, 3], [F, 8], ...step('boxes', 10), ...step('boxes', 10), ['stack'], [G, 7, -4, 0], [H, 16, 40], ...trap('boxes'), [F, 4],
    [C], ['hill', 14, 2], [F, 14], ['press', 2.8], ['dip', 14, 1.4], ['lift', 13], [O, 'grate'], [F, 8], ['down', 16, 5], [B], [K, 12, 45], [G, 19, -3], [H, 20, 48], [O], [F, 6]], { t: 32.6 }),
  // Four storeys up, a step at a time, and all the way down in one go.
  lv('Container climb', 'docks', [['hill', 12, 1.6], [F, 8], ...step('boxes', 10), ...step('boxes', 12), [G, 7, -4, 0], [H, 16, 40], [F, 14], ['press', 2.9], [F, 10], [C], [O, 'grate'], ['arch', 24, 6], [O], [F, 8], ...step('boxes', 10), ...step('boxes', 10), ...step('boxes', 11, 2, ['stack', -5]), [G, 9, -7, 0], [H, 18, 45], ...skip(),
    [C], [F, 14], [B], [F, 6], ...step('boxes', 10), ...step('boxes', 10), ...step('boxes', 10), ...step('boxes', 10), ...step('boxes', 10), ...step('boxes', 10), ...over('boxes', 6), ...plunge(25), [F, 8]], { t: 32.2 }),
  // Two loops, and then the great wheel over the water.
  lv('Three loop pier', 'docks', [[F, 2], [B], [F, 2], ['loop', 4.5], [F, 8], ['hill', 14, 2], ['scrap'], [F, 12], ['press', 3], [F, 10], [C], [F, 4], [R, 9, 3.4], [G, 12, 0], [L, 12, 3.4], ['dip', 20, 3], [F, 8], [B], [F, 2], ['loop', 6], [F, 10], ['bouncer'], [G, 11, 1], ...over('boxes', 10),
    ...trap('boxes'), [C], [O, 'grate'], ['dip', 26, 6], [O], [F, 8], ...hop(11), ['hill', 12, 1.6], [F, 8], ...wheel(10.5), ['up', 14, 3], [B], [K, 13, 46], [G, 17, -2], [H, 20, 48], [F, 6]], { t: 36.4 }),
  // Stay up on the roofs, or drop to the street and drive underneath.
  lv('Rooftop relay', 'city', [['up', 16, 4], ...over('roof', 8), [K, 8, 35], [G, 8, 0], ...over('roof', 10), [G, 7, -3, 0], [H, 14, 36], ...high(), [C], [F, 14], ['press', 2.9], [F, 10], ['bouncer'], [G, 13.5, 0], ['bouncer'], [G, 11, 0], [H, 12, 35], ['hill', 14, 2],
    [C], ...high([F, 10], [K, 7, 35], [G, 9, 0], [F, 10], [K, 7, 35], [G, 9, 0], [F, 14]), ['tube', 14], ['hill', 12, 1.6], [F, 8], [B], [F, 6], ...step('roof', 10), ...step('roof', 10), ...step('roof', 10), ...step('roof', 12), ...leap(16, -5), [F, 6]], { t: 41.7 }),
  // Two plunges. The second is the deepest drop in the game.
  lv('Skyscraper plunge', 'city', [['up', 26, 11], ...over('roof', 8), ...plunge(20), [F, 6], ['hill', 14, 2], [F, 14], ['press', 2.8], [F, 10], [C], [F, 12], ['bouncer'], [G, 14, 0], ['bouncer'], [G, 10, 0], [H, 13, 35], ...over('train', 12), ['dip', 22, 4], [F, 8], [B], [F, 2], ['loop', 5.5], [F, 10], ['barrels'], ['hill', 14, 2],
    ...trap('roof'), [C], [F, 10], ['lift', 14], ...over('roof', 8), ...step('roof', 10), ...step('roof', 10), ['gate', -5], ...plunge(30), [F, 10]], { t: 41.5 }),
  // The fastest roads in town, some of them going the wrong way.
  lv('Neon nerve', 'city', [['tube', 14], ['hill', 12, 1], ['belt', 20, 9], [K, 9, 38], [G, 12, 0], [H, 14, 38], ['hill', 12, 1.6], ['belt', 20, -5], ...over('roof', 6), ...hop(10), [F, 14], ['press', 2.8], [F, 10], [C], ['dip', 22, 4], [F, 8], [B], [F, 2], ['loop', 5.5], [F, 8], ['bouncer'], [G, 13, 1], ['bouncer'], [G, 9, 1], [L, 12, 3],
    ...hurry('roof'), ['hill', 14, 2], [C], ['belt', 24, 9], ['hill', 14, 1.6], [F, 6], ['tube', 14], [B], ['twin', 5], [F, 8], [F, 6], ['press', 2.6], [F, 12], ['dip', 24, 5], ['belt', 34, 12], [K, 13, 46], [G, 19, 0], [H, 18, 45], [F, 6]], { t: 43.2 }),
  // Floes that tip as you cross them, and a leap to the ship.
  lv('Ice breaker', 'snow', [['hill', 12, 1.6], ['tip', 20], [F, 6], ['swing', 2.6], [F, 10], ...over('rock', 6), ['crumble', 20], ...over('rock', 8), ...hop(10), ['tip', 18], [F, 3], ['tip', 18], [F, 4], [C], [O, 'rock'], ['dip', 24, 5], [O], [F, 10], ['swing', 2.3], ['dip', 14, 1.4], [F, 4], ...trap('rock'),
    ['hill', 14, 2], [C], ['tip', 18], [F, 10], ['swing', 2.2], [F, 10], ['tip', 18], [F, 4], ['crumble', 24], ...over('rock', 6), ['tip', 24], [F, 10], [B], [K, 13, 46], [G, 18, 0], ['ship'], [H, 18, 45], [F, 6]], { t: 40.6 }),
  // Down the mountain with the whole of it coming after you.
  lv('Avalanche alley', 'snow', [[O, 'rock'], ['down', 18, 5], [O], ['bouncer'], [G, 10, 2], ...over('rock', 9), ['bouncer'], [G, 8, 2], ...over('rock', 10), [G, 7, -4, 0], [H, 16, 40], [F, 10], ['swing', 2.6], [F, 10], [C], ['arch', 24, 6], ['scrap', 0], [F, 8], ...short('rock'), [O, 'rock'], ['up', 22, 8], [O], ...over('rock', 6), ...plunge(20), [F, 10], ['swing', 2.3], [F, 10],
    [C], [F, 4], ['chase', 13, 24, 'snow'], [O, 'rock'], ['down', 20, 6], ['hill', 12, 1.4], ['down', 18, 5], [O], [F, 5], [K, 8, 35], [G, 10, -2], [H, 14, 38], ['crumble', 22], ['dip', 20, 3], [O, 'rock'], ['down', 24, 7], [O], [B], [K, 13, 46], [G, 19, -3], ['safe'], [H, 20, 48], [F, 6]], { t: 43.3 }),
  // Up the ice wall by night, and off the top.
  lv('Midnight monster', 'snow', [[F, 2], [B], ['twin', 5], [F, 8], ['hill', 14, 2], [F, 12], ...step('rock', 10), ...step('rock', 11), [G, 7, -4, 0], [H, 16, 40], ['hill', 14, 2], ...over('train', 12), [G, 7, -3, 0], [H, 14, 38], [C], [F, 10], ['swing', 2.2], [F, 10], ['crumble', 22], ...step('rock', 10), ...step('rock', 10), ...step('rock', 11, 2, ['stack', -5]), ...plunge(20), ['dip', 20, 3], [F, 8], ['swing', 2.1], [F, 10],
    [C], ...perch('rock'), [F, 10], [B], [F, 4], [B], [R, 11, 5.5], [G, 18, 0], [L, 16, 5.5], [B], [F, 6], ...step('rock', 10), ...step('rock', 10), ...step('rock', 10), ...step('rock', 10), ...step('rock', 10), ...step('rock', 10), ...over('rock', 6), ...plunge(30), [F, 10]], { t: 47.2 }),
  // The pier has a road that moves by itself. Off the end you go.
  lv('Boardwalk blast', 'beach', [['hill', 12, 1.6], ['balls'], [F, 8], ['belt', 20, 8], ...hop(11), ...over('castle', 10, ['sand', -5]), ['belt', 18, -5], ['dip', 12, 1], ['swing', 2.8], [F, 10], [C], ['arch', 24, 6], ['crumble', 20], ...over('castle', 10), [B], [F, 2], ['loop', 5], [F, 10], ['swing', 2.6], [F, 10],
    [C], ['hill', 14, 2], ['belt', 24, 9], [K, 9, 38], [G, 13, 0], ...over('castle', 11, ['balls', -6]), ...hurry('castle'), ['belt', 20, -5], ['hill', 12, 1.6], ['belt', 34, 12], [K, 13, 46], [G, 20, -2], [H, 20, 48], [F, 6]], { t: 42.0 }),
  // The high road rides on the wind. There is time to flip while you float.
  lv('Sea breeze', 'beach', [['hill', 12, 1.6], [F, 8], ...float(26), [H, 14, 38], ['dip', 18, 2.5], [F, 8], ...hop(9), ...high([F, 10], [K, 8, 35], ['fan', 24, 0], [F, 14]), [C], [F, 10], ['swing', 2.7], [F, 10], ...float(32, 4), ...over('castle', 10), [G, 7, -4, 0], [H, 18, 40], ...trap('castle'), ['hill', 14, 2],
    [C], ...high([F, 10], [K, 8, 35], ['fan', 26, 0], [F, 8], [K, 8, 35], ['fan', 26, 0], [F, 14]), ...float(28, 4), ...over('castle', 10), ['up', 12, 2], [B], [K, 13, 46], ['fan', 68, -8], [H, 20, 48], [F, 6]], { t: 43.6 }),
  // Roll onto the high road, roll along it, and twice over at the end.
  lv('Corkscrew cove', 'docks', [['hill', 12, 1.6], [F, 13], ...spin(15, 13, 46), ['stack'], [F, 10], ...high([F, 12], [K, 9, 40], [G, 12, 0], ['roll'], [F, 16]), [C], ['pipe', 24, 5], [F, 8], ['bouncer'], [G, 12, 1], ...over('boxes', 10), [G, 7, -4, 0], [H, 18, 40], ...trap('boxes'), [F, 12], ['press', 2.6], [F, 10],
    [C], ['hill', 14, 2], [F, 13], ...high([F, 12], [K, 9, 40], [G, 12, 0], ['roll'], [F, 12], [K, 9, 40], [G, 12, 0], ['roll'], [F, 14]), ['dip', 20, 3], [F, 13], ...spin(17, 14, 48), [B], [K, 14, 48], [G, 18, 0], ['roll'], [H, 18, 45], [F, 6]], { t: 43.6 }),
  // Along the tops with the wind behind you, and a roll past the windmill.
  lv('Windmill ridge', 'alpine', [[O, 'rock'], ['hill', 14, 2], ['up', 18, 5], [O], ...float(26), ...over('rock', 10), ['crumble', 22], ...over('rock', 8), ...fall(5), ...high([F, 10], [K, 8, 35], ['fan', 24, 0], [F, 14]), [C], ['arch', 24, 6], [F, 8], ...float(32, 4), ...over('rock', 10), ...skip(2.4), [B], [F, 2], ['loop', 5.5], [F, 8], ...perch('rock'),
    [C], ['hill', 14, 2], [F, 13], ...high([F, 10], [K, 8, 35], ['fan', 28, 0], [F, 10], [K, 8, 35], ['fan', 24, 0], [F, 14]), ['crumble', 22], ...over('rock', 6), ...float(38, -6), [H, 17, 42], ...spin(17, 14, 48), [F, 6]], { t: 46.4 }),
  // Along the top of the pipe, or down through the inside of it.
  lv('Pipeline', 'canyon', [[F, 4], ['pipe', 24, 4], [F, 10], ['swing', 2.7], [F, 10], ...highpipe(), [C], ...over('rock', 12, ['scrap', -6]), ['pipe', 28, 7], ...skip(), [B], [F, 2], ['loop', 5.5], [F, 8], ['bouncer'], [G, 11, 1], [H, 13, 32], [F, 10], ['swing', 2.4], [F, 10],
    [C], ['hill', 12, 1.6], [F, 13], ...highpipe([F, 12], ['hill', 12, 1.2], [F, 6], [K, 8, 35], [G, 9, 0], [F, 14]), ['up', 20, 8], ['pipe', 16], ...fall(8), ['pipe', 30, 8], ...dish(18), [B], [K, 13, 46], [G, 17, 0], [H, 18, 45], [F, 6]], { t: 44.2 }),
  // Up on the high road there is a dare every time.
  lv('Double dare', 'city', [[F, 4], [B], ['twin', 4.4], [F, 8], ['hill', 12, 1.6], [F, 13], ...high([F, 12], [K, 8, 35], [G, 10, 0], [F, 18]), [C], [F, 14], ['press', 2.6], ['hill', 14, 1.6], ['tube', 14], ['dip', 16, 2], ...trap('roof'), ['dip', 24, 5], [F, 8], [B], ['twin', 5.2], [F, 10], ['bouncer'], [G, 12, 0], [H, 12, 35], ...high([F, 14], [K, 9, 40], [G, 12, 0], ['roll'], [F, 16]),
    [C], ['hill', 14, 2], [F, 12], ['press', 2.5], [F, 10], ...perch('roof'), ['barrels'], ['hill', 14, 2], [F, 8], [B], [B], ['twin', 5.8], [F, 10], ['dip', 20, 3], [F, 13], [B], [K, 14, 48], [G, 18, 0], ['ring'], [H, 18, 45], [F, 6]], { t: 52.5 }),
  // Bridges hung from balloons, up where the wind blows.
  lv('Cloud hopper', 'city', [['up', 16, 5], ...over('roof', 8), ['tip', 20], ...over('roof', 6), ...float(26, 4), ...over('roof', 10), [K, 8, 35], [G, 9, 0], ...over('roof', 10), ...fall(6), ...skip(), [C], [F, 14], ['press', 2.6], [F, 10], ...float(28, 5), ...over('roof', 8), ['tip', 20], ...over('roof', 6), ...float(30, 5), ...over('roof', 10), ...plunge(20), ['dip', 20, 3],
    [C], [F, 12], ['press', 2.5], [F, 10], ['bouncer'], [G, 13, 1], ['bouncer'], [G, 11, 1], ...over('roof', 8), ['tip', 18], [F, 3], ['tip', 18], ...over('roof', 6), ...float(34, 6), ...over('roof', 10), ['tip', 24], [F, 8], [B], [K, 13, 46], ['fan', 76, -10], [H, 22, 48], [F, 6]], { t: 53.3 }),
  // Up the frozen waterfall on a lift, and shot out of the last pipe.
  lv('Frozen pipes', 'snow', [[F, 4], ['pipe', 26, 6], [F, 10], ['swing', 2.4], ['dip', 14, 1.4], ['lift', 7], ...over('rock', 8), ['pipe', 18, 2], [G, 8, -6, 0], [H, 17, 42], [C], ...spin(16), ['pipe', 28, 7], [F, 8], ['bouncer'], [G, 13, 1], ['bouncer'], [G, 10, 0], [H, 13, 35], [F, 10], ['swing', 2.1], [F, 10], ...skip(),
    [C], ['hill', 14, 2], [F, 8], ['lift', 13], ...over('rock', 8), ['pipe', 18, 2], ...plunge(20), [B], ['twin', 5.2], [F, 8], [F, 6], ['swing', 2], [F, 10], ['pipe', 26, 6], [B], ['pipe', 18], [F, 8], [K, 13, 47], [G, 18, -1], [H, 19, 46], [F, 6]], { t: 53.3 }),
  // The tide comes in, and it is not going to wait.
  lv('High tide', 'beach', [['hill', 12, 1.6], [F, 10], ['swing', 2.4], [F, 10], ['crumble', 24], ...over('castle', 8), ...float(30), ...over('castle', 10), ['crumble', 22], ...over('castle', 6), [G, 7, -4, 0], [H, 18, 40], ...trap('castle'), [C], ['chase', 12.5, 24, 'wave'], ['hill', 14, 2], [F, 5], [K, 8, 35], [G, 9, 0], [H, 12, 35], ['dip', 20, 3], ['crumble', 20], ['hill', 12, 1.6], ['safe'],
    ...perch('castle'), ['swing', 2.2], [F, 9], ['swing', 2.5], [F, 10], ['sand'], [C], ['hill', 12, 1.6], ['chase', 13, 24, 'wave'], [F, 6], [K, 8, 35], [G, 10, 0], [H, 13, 35], ['hill', 14, 2], ['crumble', 24], ['dip', 24, 5], ['hill', 14, 2], [F, 5], ...float(34, 3), [F, 8], ['up', 22, 8], [B], [K, 14, 50], [G, 13, 4], ['safe'], ...over('castle', 14), ['down', 18, 5]], { t: 53.4 }),
  // Every record in the book: the tallest wheel, the longest flight, the deepest bowl.
  lv('World record', 'beach', [[F, 2], [B], ['twin', 5.4], [F, 8], ...spin(17), ...over('castle', 10, ['balls', -5]), [G, 7, -3, 0], [H, 14, 38], ...skip(), [C], ['pipe', 28, 7], [F, 10], ['swing', 2], [F, 10], ...float(36, 6), ...over('castle', 10), ['crumble', 24], ...over('castle', 6), ...plunge(20), ['hill', 12, 1.6], [F, 8], ...wheel(11), ['dip', 20, 3], [C], [F, 12], ['bouncer'], [G, 13, 1], ['bouncer'], [G, 11, 1], [H, 13, 35], [F, 8], ['swing', 1.9], [F, 10], ['up', 20, 7], [B], [K, 13, 46], ['fan', 76, -8], [H, 20, 46], [F, 6], ...dish(18), ['lift', 14], ...over('castle', 10), ...plunge(30), ['hill', 12, 1.4], [F, 13], [B], [K, 14, 48], [G, 18, 0], ['ring'], [H, 18, 45], [F, 6]], { t: 63.5 }),
];

// Twelve more, two for each place. These are for both ways of driving from the start.
const MORE = [
  // Ledge to ledge down the mountain, and the last step is a big one.
  lv('Goat path', 'alpine', [[O, 'rock'], ['up', 20, 7], [F, 4], [O], [K, 8, 35], [G, 9, -2], ...over('rock', 10), ...ledge('rock', 10, 3), ...ledge('rock', 11, 3, ['wall', -5]), [G, 7, -3, 0], [H, 14, 38], [C], ['dip', 18, 3], [F, 8], ...step('rock', 10), ...step('rock', 10), ['crumble', 20], ...over('rock', 6), ['bouncer'], [G, 11, 1], ...over('rock', 9), ...ledge('rock', 11, 3), ['hill', 14, 2],
    [C], [F, 14], [B], [F, 6], ...step('rock', 10), ...step('rock', 10), ...step('rock', 10), ...ledge('rock', 11, 3), ...ledge('rock', 12, 3), ...plunge(20), [F, 8]], { flips: 2, t: 29.5 }),
  // Six bridges, each its own kind. The seventh tips up, and throws you over the lake.
  lv('Seven bridges', 'alpine', [['hill', 12, 1.4], ['arch', 18, 3.5], [F, 5], ...hop(9), ['splash', 0], [F, 8], ['crumble', 22], ['hill', 12, 1.6], ['arch', 24, 6], ...skip(), [C], [F, 4], [O, 'grate'], ['dip', 24, 4], [O], ['barrels'], [F, 10], ['crumble', 24], ...over('rock', 8), ...float(32, 3), ...over('rock', 10), [G, 7, -3, 0], [H, 16, 40],
    [C], ['arch', 28, 8], [F, 8], ['tip', 24], [F, 8], [B], [K, 12, 44], ['fan', 56, -3], [H, 18, 45], [F, 6]], { flips: 2, t: 34.0 }),
  // The train is behind you this time.
  lv('Runaway train', 'canyon', [['hill', 12, 1.6], [F, 8], ...hop(9), ...over('train', 14), [K, 8, 35], [G, 9, 0], ...over('train', 14, ['scrap', -7]), [G, 7, -3, 0], [H, 14, 38], [F, 12], ['swing', 3], [F, 10], [C], ['pipe', 24, 5], [F, 8], ['bouncer'], [G, 11, 1], ...over('train', 12), ...short('train'), ['stack'], [F, 10], ['swing', 2.8], [F, 10],
    [C], [F, 4], ['chase', 13, 24, 'train'], ['hill', 14, 2], [F, 8], [K, 8, 35], [G, 9, 0], [H, 12, 35], ['dip', 24, 4], ['hill', 12, 1.6], [F, 6], ['crumble', 22], [F, 16], [B], [K, 14, 48], [G, 17, 0], ['safe'], [H, 18, 45], [F, 6]], { flips: 2, t: 29.4 }),
  // Down the shaft, up in the cage, and out through the office.
  lv('Gold mine', 'canyon', [[F, 4], ['pipe', 26, 6], [F, 10], ['swing', 2.8], [F, 10], ...over('rock', 6), ['crumble', 22], ...over('rock', 10), ['lift', 7], ...over('rock', 10), [G, 8, -5, 0], [H, 17, 42], [C], ['pipe', 28, 7], [B], [F, 2], ['loop', 5], [F, 8], ['barrels'], ['hill', 14, 2], ...skip(), [F, 10], ['swing', 2.5], [F, 10],
    [C], ['dip', 18, 3], [F, 8], ['lift', 12], ...over('rock', 10), ['gate', -3], ...plunge(20), ['pipe', 20, 2], ...house('mine', 29), ['hill', 12, 1.4]], { flips: 2, t: 31.4 }),
  // The night shift never stops, and neither does the road. Home through the warehouse.
  lv('Night shift', 'docks', [['hill', 12, 1.6], ['belt', 20, 7], ...hop(11), ...over('boxes', 10), [G, 7, -3, 0], [H, 14, 38], ['belt', 18, -5], ['dip', 12, 1], [F, 8], ['press', 3], [F, 10], [C], [O, 'grate'], ['arch', 24, 6], [O], ['belt', 24, 9], [K, 9, 38], [G, 13, 0], ...over('boxes', 14, ['stack', -7]), [G, 7, -3, 0], [H, 14, 38], ...hurry('boxes'), ['tube', 16],
    [C], ['hill', 12, 1.6], ['belt', 18, -5], ['dip', 12, 1], [F, 8], ['press', 2.8], ['hill', 14, 1.4], [F, 4], ['belt', 30, 11], [K, 11, 42], [G, 16, 0], [H, 17, 44], ['hill', 12, 1.6], ...house('warehouse', 30), ['hill', 12, 1.4]], { flips: 2, t: 25.1 }),
  // Something to knock down every three seconds, and a building at the end.
  lv('Demolition dock', 'docks', [['hill', 10, 1.2], ['wall'], [F, 10], ['stack'], ['hill', 14, 2], [F, 8], ...hop(9), ['scrap', 3], [F, 14], ['press', 3], ['hill', 14, 1.6], ...house('block', 20), ['hill', 12, 1.6], ['barrels'], [C], ['dip', 20, 3], ['crumble', 20], ...over('boxes', 12, ['wall', -6]), ['bouncer'], [G, 11, 0], [H, 13, 35], ...skip(), ['stack'], [F, 14], ['press', 2.8], [F, 10],
    [C], ['hill', 12, 1.6], ['barrels'], ['hill', 14, 2], [F, 8], [B], [F, 2], ['loop', 5.5], [F, 8], ['scrap'], ['dip', 18, 3], ...house('block', 29), ['wall', 2], ['hill', 12, 1.4]], { flips: 2, t: 32.4 }),
  // The lights are going out, one street at a time.
  lv('Midnight run', 'city', [['up', 16, 4], ...over('roof', 6), [K, 8, 35], [G, 10, 0], ...over('roof', 10), [G, 7, -3, 0], [H, 14, 38], ['tube', 16], [B], [F, 2], ['loop', 5], [F, 14], ['press', 3], [F, 10], [C], ...over('roof', 12, ['scrap', -6]), ...float(30, 4), ...over('roof', 10), [G, 7, -4, 0], [H, 18, 42], ...skip(),
    [C], ['chase', 12.5, 24, 'dark'], ['hill', 14, 2], [F, 6], [K, 8, 35], [G, 9, 0], [H, 12, 35], ['dip', 22, 4], ['tube', 14], ['hill', 12, 1.6], ['crumble', 20], ['hill', 14, 2], [F, 13], [B], [K, 13, 46], [G, 17, 0], ['ring'], ['safe'], [H, 18, 45], [F, 6]], { flips: 2, t: 33.4 }),
  // Up the tower floor by floor, through the office, and off the roof.
  lv('Tower drop', 'city', [['up', 18, 5], ...step('roof', 10), ...step('roof', 11), [G, 8, -5, 0], [H, 18, 42], [F, 14], ['press', 2.8], ['hill', 14, 1.6], ...house('office', 20), ['hill', 12, 1.6], [C], [F, 12], ['bouncer'], [G, 13, 1], ['bouncer'], [G, 11, 1], ...over('roof', 10, ['stack', -5]), [B], [F, 2], ['loop', 6], [F, 8], ['dip', 20, 3], [F, 12], ['press', 2.7], [F, 10],
    [C], [F, 12], ...step('roof', 10), ...step('roof', 10), ...step('roof', 10), ...step('roof', 10), ...house('office', 20), ['hill', 12, 1.2], [F, 12], ...step('roof', 10), ...step('roof', 10), ['gate', 0], ...over('roof', 5), ...plunge(25), [F, 8]], { flips: 2, t: 37.1 }),
  // Three bowls, each deeper than the last, and the ski jump.
  lv('Ski jump', 'snow', [[O, 'rock'], ['up', 18, 6], [F, 3], ['down', 16, 5], [O], ...dish(10), [F, 10], ['swing', 2.9], [F, 10], [C], ['hill', 14, 2], [F, 13], ...dish(13), ...skip(), ['wall'], [F, 10], ['swing', 2.7], [F, 10],
    [C], [O, 'rock'], ['up', 24, 9], [F, 4], ['down', 20, 7], [O], ...dish(18), ['hill', 12, 1.6], [O, 'rock'], ['up', 28, 11], [F, 4], ['down', 26, 11], [O], [B], [K, 14, 47], [G, 25, -10], [H, 25, 55], [F, 8]], { flips: 2, t: 23.5 }),
  // Down into the crevasse, and out over the ice bridges.
  lv('Glacier run', 'snow', [[F, 4], ['pipe', 24, 5], ...over('rock', 6), ['crumble', 24], ...over('rock', 8), ...hop(9), [F, 10], ['swing', 2.6], [F, 10], [C], ['up', 18, 6], ...over('rock', 6), ...plunge(20), [F, 6], [B], [F, 6], ...step('rock', 10), ...step('rock', 10), [G, 7, -4, 0], [H, 16, 40], [F, 8], ['bouncer'], [G, 12, 1], ...over('rock', 12, ['barrels', -6]), [B], [F, 2], ['loop', 5.5], [F, 12], ['swing', 2.4], [F, 10],
    [C], ['pipe', 26, 6], [F, 8], ...float(34, 5), ...over('rock', 8), ...step('rock', 10), ...step('rock', 10), ...plunge(25), ['hill', 12, 1.6], ['crumble', 24], ...over('rock', 6), [K, 8, 35], [G, 9, 0], ...over('rock', 6), ['crumble', 30], ...over('rock', 6)], { flips: 2, t: 40.9 }),
  // Raft to raft, and the last one tips you onto the beach.
  lv('Island hop', 'beach', [['hill', 12, 1.6], ['tip', 18], [F, 4], ...hop(9), ...over('castle', 10, ['balls', -5]), ...float(26), ...over('castle', 10), [G, 7, -3, 0], [H, 16, 38], [F, 10], ['swing', 3], [F, 10], [C], ['tip', 18], [F, 3], ['tip', 18], [F, 5], ...float(32, 4), ...over('castle', 10, ['sand', -5]), ...skip(), ['splash', 0], ['hill', 14, 2],
    [C], ['tip', 18], [F, 3], ['tip', 18], [F, 3], ['tip', 18], [F, 10], ['swing', 2.7], [F, 10], ['arch', 22, 5], ['tip', 24], [F, 8], [B], [K, 13, 46], [G, 18, -2], [H, 20, 48], [F, 6]], { flips: 2, t: 34.8 }),
  // Every ride at the fair, twice round the big wheel, and fireworks after.
  lv('Funfair finale', 'beach', [[F, 4], [B], [F, 2], ['loop', 4.6], [F, 8], ['balls'], ['hill', 12, 1.6], [F, 8], ['bouncer'], [G, 11, 0], [H, 12, 35], ...wheel(8), ['hill', 12, 1.6], [F, 10], ['swing', 2.8], [F, 10], [C], ['pipe', 26, 6], ...over('castle', 10, ['sand', -5]), ['crumble', 22], ...over('castle', 8), ...skip(), ...wheel(9), ['dip', 20, 3], [F, 10], ['swing', 2.6], [F, 10],
    [C], ['hill', 14, 2], [F, 13], ...spin(16), ['tube', 14], ...wheel(11), ['button', 2], ['hill', 14, 2], ['button', 2], [F, 8]], { flips: 2, t: 38.4 }),
];
// Where each secret key hides, across and up. sources/vroom-room/hide.mjs looks for places that a tidy drive goes past.
export const KEYS = {
  l0: [159.6, 5.6], // First drive
  l1: [127.4, 7.0], // Loop the loop
  l2: [194.6, 2.8], // Cactus hop
  l3: [162.4, 11.2], // Canyon bounce
  l4: [228.2, 5.6], // Dockside dash
  l5: [176.4, 4.2], // Double loop
  l6: [180.6, 9.8], // City lights
  l7: [224.0, 12.6], // Big rooftop jump
  l8: [284.2, 7.0], // Snowy smash
  l9: [263.2, 5.6], // Christmas run
  l10: [179.2, 9.8], // Seaside cruise
  l11: [274.4, 9.8], // Windy hill
  l12: [334.6, 18.2], // Pipe dream
  l13: [281.4, 23.8], // Barrel roll bay
  l14: [204.4, 8.4], // Sandcastle kingdom
  l15: [308.0, 15.4], // City in the sky
  l16: [330.4, 19.6], // Polar pipes
  l17: [421.4, 1.4], // Grand tour
  b0: [145.6, 2.8], // Valley sprint
  b1: [74.2, 2.8], // Timberline gap
  b2: [235.2, 12.6], // Topsy turvy
  b3: [163.8, 8.4], // Dust hopper
  b4: [313.6, 7.0], // Wrecking yard
  b5: [182.0, 22.4], // Over the mesa
  b6: [278.6, 5.6], // Crane launch
  b7: [277.2, 12.6], // Container climb
  b8: [236.6, 9.8], // Three loop pier
  b9: [263.2, -1.4], // Rooftop relay
  b10: [295.4, 16.8], // Skyscraper plunge
  b11: [320.6, 8.4], // Neon nerve
  b12: [408.8, 4.2], // Ice breaker
  b13: [264.6, 36.4], // Avalanche alley
  b14: [317.8, 7.0], // Midnight monster
  b15: [264.6, 7.0], // Boardwalk blast
  b16: [414.4, 0.0], // Sea breeze
  b17: [177.8, 7.0], // Corkscrew cove
  b18: [519.4, 5.6], // Windmill ridge
  b19: [435.4, 16.8], // Pipeline
  b20: [371.0, 2.8], // Double dare
  b21: [459.2, 8.4], // Cloud hopper
  b22: [75, 27], // Frozen pipes
  b23: [257.6, 9.8], // High tide
  b24: [428.4, 33.6], // World record
  n0: [396.2, 14.0], // Goat path
  n1: [189.0, 9.8], // Seven bridges
  n2: [225.4, 7.0], // Runaway train
  n3: [253.4, 15.4], // Gold mine
  n4: [302.4, 5.6], // Night shift
  n5: [273.0, 7.0], // Demolition dock
  n6: [249.2, 9.8], // Midnight run
  n7: [127.4, 2.8], // Tower drop
  n8: [274.4, 28.0], // Ski jump
  n9: [159.6, 18.2], // Glacier run
  n10: [422.8, 7.0], // Island hop
  n11: [231.0, 12.6], // Funfair finale
};
const stamp = (list, k) => list.map((l, i) => ({ ...l, id: k + i, key: KEYS[k + i] }));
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
  const world = pick(WORLDS), solid = { docks: 'boxes', city: 'roof', beach: 'castle' }[world] || 'rock', inside = { alpine: ['barn'], canyon: ['wagon', 'mine'], docks: ['warehouse', 'block'], city: ['arcade', 'office'], snow: ['workshop'], beach: ['castle'] }[world];
  // What gets in the way belongs to the place, as it does on the other tracks.
  const danger = (t, room = 10) => (world === 'docks' || world === 'city' ? [[F, 14], ['press', t], [F, room]] : world === 'alpine' ? [['crumble', 22], ...over(solid, 8)] : [[F, 10], ['swing', t], [F, room]]);
  const both = [
    () => [...hop(9), ['hill', 12, 2]], () => [[B], [F, 2], ['loop', 4.4 + rnd()], [F, 10]], () => [[B], ['twin', 4.4 + rnd()], [F, 12]], () => [['hill', 11, 2], ['hill', 12, 2.8], [F, 8]],
    () => [['arch', 22, 5], [F, 6]], () => [['pipe', 26, 6], [F, 10]], () => [['crumble', 20], ...over(solid, 8)], () => [[F, 6], ...float(26 + int(0, 10)), [H, 14, 38]],
    () => [...house(pick(inside), 22), ['hill', 12, 1.4]], () => [[F, 10], ...wheel(8 + rnd())], () => [[F, 10], ...dish(pick([13, 18]))], () => [[F, 10], ...high()], () => [[F, 6], ['tip', 20], [F, 8]],
    () => [[F, 8], ['lift', int(6, 9)], ...over(solid, 10), [G, 8, -5, 0], [H, 18, 42]], () => [['belt', 22, 8], [K, 9, 38], [G, 12, 0], [H, 14, 38]],
    () => [[F, 10], ...step(solid, 11), ...step(solid, 11), [G, 7, -4, 0], [H, 16, 40]], () => [['up', 24, 9], ...over(solid, 8), ...plunge(20), [F, 6]],
    () => [[F, 10], ['bouncer'], [G, 11, 0], [H, 14, 35]], () => [[F, 14], ...spin(15, 13, 46), [F, 6]], () => [[F, 14], ...sky(15, 13, 46), ['hill', 12, 1.6]],
  ];
  const little = [...both, () => [['wall', 5], [F, 14]], () => [['stack', 5], [F, 16]], () => [['scrap', 4], [F, 16]], () => [['splash', 2], [F, 12], ['button', 0], [F, 10]], () => [['barrels', 5], [F, 14]], () => [['tube', 18], [F, 4]], () => danger(4), () => [[world === 'beach' ? 'balls' : world === 'snow' ? 'snowmen' : 'pins', 4], [F, 14]]];
  const big = [...both, () => skip(), () => short(solid), () => hurry(solid), () => [[F, 6], ...perch(solid)], () => trap(solid), () => danger(2.8), () => danger(2.5), () => [['barrels', 6], ['hill', 14, 2]]];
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
