// Track pieces and the tracks made from them. No Three.js in here, so it runs in Node too.
//
// A track is a list of pieces laid end to end. Each piece is [name, ...numbers]:
//   flat n · up n h · down n h · hill n h · dip n h     road, n long, h high
//   ramp n h                                            curls up to a lip, ready for a gap
//   gap w dh [slope]                                    nothing for w, landing dh higher (slope: launch steepness off a bouncer)
//   land n h                                            catches a jump, h down to flat
//   loop r · boost · bouncer
// and these sit on the track without taking up any of it:
//   stars n     n stars spread along the piece before
//   wall / pins something to smash, dx ahead
//   cp          checkpoint · key dx dy   hidden key · swing s   a swinging ball that takes s seconds
export const DECK = 1.5;            // half the track's width
export const FLOOR = -6;
const STEP = 0.5, LOOP_SHIFT = 3.6, OVERLAP = 0.6;

export function build(spec) {
  const { pieces, bend = 1, seed = 1 } = spec;
  const wob = x => bend * (3 * Math.sin(x * 0.035 + seed) + 1.4 * Math.sin(x * 0.083 + seed * 2));
  const runs = [], rail = [], loops = [], stars = [], smash = [], boosts = [], cps = [], swings = [], gaps = [];
  let key = null, x = 0, y = 0, base = 0, side = 1, run = null, last = [], slope = 0;

  const put = (px, py, kind, z = base, extra) => {
    const p = { x: px, y: py, z: z + wob(px), yaw: (wob(px + 0.1) - wob(px - 0.1)) / 0.2, kind, ...extra };
    if (kind !== 'air') { if (!run) runs.push(run = []); run.push(p); }
    rail.push(p); last.push(p);
    return p;
  };
  const road = (n, f, kind = 'road') => {
    last = []; const x0 = x, y0 = y, k = Math.max(2, Math.ceil(n / STEP));
    for (let i = run ? 1 : 0; i <= k; i++) put(x0 + n * i / k, y0 + f(i / k), kind);
    x = x0 + n; y = y0 + f(1); slope = 0;
  };
  const ease = t => t * t * (3 - 2 * t), hump = t => (1 - Math.cos(t * Math.PI * 2)) / 2;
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
    loop: r => {
      last = []; const cx = x, cy = y + r, z0 = base, n = Math.ceil(r * 9), id = loops.length;
      loops.push({ cx, cy, r, side });
      for (let i = 1; i <= n; i++) {
        const t = i / n, a = t * Math.PI * 2;
        put(cx + Math.sin(a) * r, cy - Math.cos(a) * r, 'loop', z0 + side * LOOP_SHIFT * ease(t), { loop: id, turn: a });
      }
      base += side * LOOP_SHIFT; side = -side;
    },
    stars: n => { for (let i = 0; i < n; i++) stars.push({ on: last, t: (i + 0.5) / n }); },
    wall: (dx = 0) => smash.push({ ...at(dx), kind: 'wall' }),
    pins: (dx = 0) => smash.push({ ...at(dx), kind: 'pins' }),
    cp: () => cps.push(at(0)),
    key: (dx, dy) => { key = { x: x + dx, y: y + dy }; },
    swing: s => swings.push({ ...at(0), s }),
  };
  P.flat(14); cps.push({ x: 7, y: 0 });
  for (const [name, ...args] of pieces) P[name](...args);
  P.flat(9);
  const finish = { x, y };
  P.flat(26); smash.push({ x: x - 13, y, kind: 'tower' });
  const end = x;
  P.flat(16); P.up(8, 7);

  // Distance along, and the way the track points, for driving on rails.
  let s = 0;
  rail.forEach((p, i) => {
    const q = rail[i - 1], n = rail[i + 1] || p, o = q || p;
    if (q) s += Math.hypot(p.x - q.x, p.y - q.y);
    p.s = s; p.a = Math.atan2(n.y - o.y, n.x - o.x);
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
  const seg = (a, b, kind, loop, half) => segs.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y, za: a.z, zb: b.z, kind, loop, half });
  for (const r of runs) {
    const f = r[0], l = r[r.length - 1];
    seg({ x: f.x, y: f.y - 1, z: f.z }, f, 'edge');
    for (let i = 1; i < r.length; i++) {
      const a = r[i - 1], b = r[i];
      if (b.kind !== 'loop') { if (a.kind === 'loop') seg({ ...a, x: b.x - STEP, y: b.y }, b, b.kind); else seg(a, b, b.kind); continue; }
      if (b.turn <= Math.PI + OVERLAP) seg(a, b, 'loop', b.loop, 0);
      if (b.turn >= Math.PI - OVERLAP) seg(a, b, 'loop', b.loop, 1);
    }
    seg(l, { x: l.x, y: l.y - 1, z: l.z }, 'edge');
  }
  const CELL = 4, grid = new Map();
  for (const g of segs) for (let c = Math.floor((Math.min(g.ax, g.bx) - 1) / CELL); c <= Math.floor((Math.max(g.ax, g.bx) + 1) / CELL); c++) {
    if (!grid.has(c)) grid.set(c, []); grid.get(c).push(g);
  }
  const near = X => grid.get(Math.floor(X / CELL)) || [];

  const starList = stars.map(({ on, t }) => {
    const p = on[Math.min(on.length - 1, Math.floor(t * on.length))], up = p.kind === 'air' ? 0.1 : 0.5;
    return { x: p.x - Math.sin(p.a) * up, y: p.y + Math.cos(p.a) * up + 0.5, z: p.z, s: p.s };
  });
  for (const o of [...smash, ...swings, ...cps, ...(key ? [key] : [])]) o.z = zAt(o.x).z;
  finish.z = zAt(finish.x).z; finish.yaw = zAt(finish.x).yaw;
  const sAt = X => { let best = 0; for (const p of flat) { if (p.x > X) break; best = p.s; } return best; };
  for (const o of [...smash, finish]) o.s = sAt(o.x);
  return { out: sAt(end - 8), runs, rail, loops, stars: starList, smash, boosts, cps, swings, gaps, key, finish, end, near, zAt, length: s };
}

const lv = (name, world, pieces, more) => ({ name, world, pieces, ...more });
const F = 'flat', S = 'stars', R = 'ramp', G = 'gap', L = 'land', B = 'boost', C = 'cp';

// Little drivers: short, always finishable, something fun every couple of seconds.
export const LITTLE = [
  lv('First drive', 'bedroom', [[F, 10], [S, 3], ['hill', 14, 2], [S, 3], ['wall', 8], [F, 16], [R, 8, 2.2], [G, 10, 0], [S, 4], [L, 9, 2.2], [F, 8], ['pins', 4], [F, 8],
    ['hill', 12, 2], [S, 3], [F, 6], [R, 8, 2.4], [G, 11, 0], [S, 4], [L, 9, 2.4], ['wall', 5], [F, 14]]),
  lv('Loop the loop', 'bedroom', [[F, 8], [S, 3], [B], [F, 4], ['loop', 4], [S, 7], [F, 12], ['wall', 3], [F, 8], [R, 9, 3], [G, 14, 0], [S, 5], [L, 10, 3], [F, 8], [S, 3],
    [B], ['loop', 4.5], [S, 7], [F, 10], ['pins', 3], [F, 10]]),
  lv('Flowerpot hop', 'garden', [['hill', 10, 1.6], ['hill', 10, 2.2], [S, 3], ['hill', 12, 3], [S, 3], [F, 6], ['pins', 4], [F, 10], [R, 9, 3], [G, 14, 0], [S, 5], [L, 10, 3], [R, 8, 2.4], [G, 11, 0], [S, 4], [L, 9, 2.4], [F, 6],
    ['pins', 3], [F, 10], [B], ['loop', 4], [S, 7], [F, 10], [R, 9, 3], [G, 14, 0], [S, 5], [L, 10, 3], [F, 6]]),
  lv('Bouncy mushroom', 'garden', [[F, 8], [S, 3], [R, 8, 2.4], [G, 9, -2], [S, 3], ['bouncer'], [G, 13, 1.5], [S, 5], [L, 10, 2.5], [F, 8], ['wall', 3], [F, 10], ['bouncer'], [G, 11, 0], [S, 5], ['bouncer'], [G, 11, 0], [S, 5], [L, 9, 2], [F, 8],
    ['up', 14, 5], [S, 3], [F, 6], [R, 8, 2.4], [G, 14, -4], [S, 5], [L, 10, 3.4], ['wall', 4], [F, 12]]),
  lv('Breakfast dash', 'kitchen', [['up', 16, 6], [S, 4], [F, 6], ['down', 18, 6], [S, 4], [B], ['loop', 4.5], [S, 7], [F, 10], ['wall', 3], [F, 12], ['pins', 0], [F, 8], [R, 9, 3.2], [G, 15, 0], [S, 5], [L, 10, 3.2], [F, 6],
    [B], ['loop', 4], [S, 6], [F, 12], ['hill', 12, 2.4], [S, 3]]),
  lv('Double loop', 'kitchen', [[F, 6], [B], ['loop', 4], [S, 6], [F, 14], [S, 3], [B], ['loop', 5], [S, 8], [F, 12], [R, 9, 3], [G, 14, 2], [S, 5], [L, 10, 5], ['wall', 6], [F, 14],
    [R, 8, 2.6], [G, 12, 0], [S, 5], [L, 9, 2.6], ['pins', 5], [F, 14]]),
  lv('Rubber duck river', 'bathroom', [[R, 8, 2.4], [G, 11, 0], [S, 4], [L, 8, 2.4], [R, 8, 2.4], [G, 11, 0], [S, 4], [L, 8, 2.4], ['wall', 5], [F, 12], ['bouncer'], [G, 11, 0], [S, 5], ['bouncer'], [G, 13, 0], [S, 5], [L, 10, 2.4], [F, 8],
    ['dip', 14, 2], [S, 4], [B], ['loop', 4.5], [S, 7], [F, 12], [R, 9, 3], [G, 14, 0], [S, 5], [L, 10, 3], [F, 6]]),
  lv('Big bubble jump', 'bathroom', [['up', 22, 9], [S, 5], [F, 6], ['down', 18, 7], [S, 4], [B], [R, 10, 4], [G, 22, 0], [S, 8], [L, 12, 4], [F, 10], ['pins', 0], [F, 8], ['loop', 4], [S, 7], [F, 8],
    ['bouncer'], [G, 12, 0], [S, 5], [L, 9, 2.4], ['wall', 4], [F, 12]]),
  lv('Present pile', 'lounge', [[F, 6], ['wall', 3], [F, 12], ['wall', 3], [F, 12], ['hill', 14, 3], [S, 4], [R, 9, 3], [G, 14, 0], [S, 5], [L, 10, 3], [B], ['loop', 4.5], [S, 7], [F, 12], ['wall', 0], [F, 10], ['bouncer'], [G, 12, 0], [S, 5], [L, 9, 2.4], [F, 6],
    ['up', 14, 5], [F, 6], ['wall', 0], [F, 8], [R, 8, 2.4], [G, 14, -4], [S, 5], [L, 10, 3.4], [F, 6]]),
  lv('Christmas Eve', 'lounge', [[B], ['loop', 4], [S, 6], [F, 10], [B], ['loop', 5], [S, 8], [F, 12], ['pins', 0], [F, 8], [R, 9, 3.4], [G, 16, 0], [S, 6], [L, 10, 3.4], ['bouncer'], [G, 12, 0], [S, 5], ['bouncer'], [G, 13, 0], [S, 5], [L, 10, 2.6], ['wall', 6], [F, 14],
    [F, 4], [B], [R, 10, 4], [G, 20, 0], [S, 8], [L, 12, 4], [F, 6]]),
];

// Big drivers: real physics. `t` is a good time in seconds, measured with sources/vroom-room/drive.mjs.
export const BIG = [
  lv('Bedtime sprint', 'bedroom', [['hill', 14, 2], [F, 10], [R, 9, 3], [G, 9, 0], [L, 10, 3], [F, 10], [C], ['hill', 12, 2.5], [B], ['loop', 4], [F, 14], [R, 9, 3], [G, 11, 0], [L, 11, 3], [F, 8],
    [C], [F, 8], [R, 9, 3], [G, 10, 0], [F, 8], [L, 10, 3], [F, 10], ['bouncer'], [G, 10, 0], [L, 11, 3], ['hill', 12, 2.4], [F, 6]], { t: 21.1 }),
  lv('Bookshelf gap', 'bedroom', [['up', 14, 4], [F, 12], [R, 9, 3], [G, 11, -2], [L, 12, 4], [F, 12], [C], [F, 10], [R, 8, 3.4], [G, 9, 3], [L, 10, 2], [F, 12], [R, 9, 3.4], [G, 12, 0], [L, 12, 3.4], [F, 6],
    [C], [F, 10], [B], ['loop', 4.5], [F, 12], [R, 9, 3.4], [G, 11, 0], [L, 11, 3.4], [F, 12], ['bouncer'], [G, 10, 2], [L, 12, 4], [F, 6]], { t: 21.6 }),
  lv('Topsy turvy', 'bedroom', [[F, 8], [B], ['loop', 5], [F, 12], [B], [R, 10, 5], [G, 17, 0], [L, 14, 5], [C], [F, 14], [B], ['loop', 4], [F, 10], ['bouncer'], ['key', 7, 8.6], [G, 10, 0], [L, 12, 3], [F, 8],
    [C], [F, 8], [B], ['loop', 5.5], [F, 12], [B], [R, 10, 5], [G, 17, 0], [L, 14, 5], [F, 8]], { t: 21.7 }),
  lv('Garden hop', 'garden', [['hill', 9, 1.6], ['hill', 9, 2], ['hill', 11, 2.6], [F, 8], [R, 8, 3], [G, 9, 0], [F, 7], [L, 9, 2.5], [C], [F, 14], [R, 9, 3.4], [G, 11, 2], [L, 12, 5], [B], ['loop', 4.5], [F, 12],
    [C], ['hill', 11, 2.2], ['hill', 12, 3], [F, 10], [R, 9, 3.4], [G, 12, 0], [L, 12, 3.4], [F, 10], ['bouncer'], [G, 14, 0], ['bouncer'], [G, 10, 0], [L, 11, 3]], { t: 25.2 }),
  lv('Snail pace', 'garden', [[F, 10], ['swing', 3], [F, 16], [R, 8, 2.6], [G, 8, 0], [L, 9, 2.6], [F, 10], ['swing', 2.6], [F, 14], [C], [F, 12], ['bouncer'], [G, 10, 1], [L, 12, 3], [F, 10], ['swing', 2.4], [F, 12],
    [C], [F, 8], [R, 9, 3.2], [G, 11, 0], [L, 11, 3.2], [F, 10], ['swing', 2.4], [F, 9], ['swing', 3], [F, 14], [B], ['loop', 4.5], [F, 10]], { t: 17.7 }),
  lv('Up the trellis', 'garden', [['up', 14, 5], [F, 10], [R, 8, 3], [G, 8, 2], [F, 14], [C], [F, 6], [R, 8, 3.2], [G, 8, 2], ['key', -13, -5.8], [F, 14], [B], [R, 10, 5], [G, 20, -4], [L, 16, 8], ['loop', 5], [F, 10],
    [C], [F, 10], [R, 9, 3.4], [G, 10, 1], [L, 12, 4.4], ['hill', 12, 2.6], [F, 8], ['bouncer'], [G, 10, 1], [L, 12, 4]], { t: 21.5 }),
  lv('Toast launch', 'kitchen', [[B], [R, 9, 4], [G, 15, 0], [L, 13, 4], [F, 14], ['bouncer'], [G, 14, 0], ['bouncer'], [G, 10, 0], [L, 12, 3], [C], [F, 10], [B], ['loop', 5.5], [F, 14], [R, 8, 3], [G, 10, 0], [L, 11, 3],
    [C], [F, 10], [B], [R, 10, 5], [G, 16, 0], [L, 14, 5], [F, 10], ['bouncer'], [G, 10, 2], [L, 12, 5], [F, 8]], { t: 22.7 }),
  lv('Cereal killer hill', 'kitchen', [['up', 20, 9], [F, 8], [R, 7, 2.4], [G, 9, -5], [L, 14, 6], ['dip', 14, 2], [F, 6], [C], [F, 12], [R, 9, 4], [G, 9, 2], [F, 8], [L, 12, 5], [F, 8], ['swing', 2.6], [F, 14],
    [C], [F, 6], [B], ['loop', 5], [F, 12], ['up', 14, 5], [F, 8], [R, 8, 2.6], [G, 12, -5], [L, 16, 7], [F, 8]], { t: 20.6 }),
  lv('Three loop soup', 'kitchen', [[B], ['loop', 4], [F, 14], [B], ['loop', 5], [F, 14], [C], [F, 10], [R, 9, 3.4], ['key', 6, 5], [G, 12, 0], [L, 12, 3.4], [B], [B], ['loop', 6], [F, 14], ['bouncer'], [G, 11, 1], [L, 12, 3.5],
    [C], [F, 6], [B], ['loop', 4], [F, 12], [R, 9, 3.4], [G, 12, 0], [L, 12, 3.4], [F, 8]], { t: 22.6 }),
  lv('Splash zone', 'bathroom', [[R, 8, 2.8], [G, 8, 0], [F, 9], [R, 8, 2.8], [G, 9, 0], [L, 10, 2.8], [C], [F, 12], ['bouncer'], [G, 14, 0], ['bouncer'], [G, 14, 0], ['bouncer'], [G, 10, 0], [L, 12, 3], [F, 16], [R, 9, 3.6], [G, 11, 0], [L, 12, 3.6],
    [C], [F, 10], [B], [R, 10, 5], [G, 17, 0], [L, 14, 5], [R, 9, 3.4], [G, 11, 0], [L, 12, 3.4], [B], ['loop', 5], [F, 10]], { t: 25.0 }),
  lv('Plughole plunge', 'bathroom', [['up', 24, 11], [F, 8], [R, 8, 2.6], [G, 14, -8], [L, 18, 7], [B], ['loop', 5.5], [F, 14], [C], [F, 10], ['swing', 2.2], [F, 14], [R, 9, 4], [G, 12, 2], [L, 14, 5], [F, 8],
    [C], [F, 14], ['bouncer'], [G, 14, 0], ['bouncer'], [G, 10, 0], [L, 12, 3], [F, 8], ['swing', 2.4], [F, 12], [B], ['loop', 5], [F, 10]], { t: 23.5 }),
  lv('Soap opera', 'bathroom', [[F, 6], [B], [R, 10, 5], [G, 16, 0], [L, 14, 5], [R, 9, 3.4], [G, 11, 0], [L, 12, 3.4], [C], [F, 14], [B], ['loop', 5], [F, 12], ['bouncer'], [G, 13, 1], ['key', 6, 7.7], ['bouncer'], [G, 9, 1], [L, 12, 3], [F, 8],
    [C], [F, 10], ['swing', 2.2], [F, 14], [R, 9, 3.6], [G, 12, 0], [L, 12, 3.6], [B], ['loop', 5.5], [F, 10]], { t: 22.7 }),
  lv('Bauble dodge', 'lounge', [[F, 8], ['swing', 2.4], [F, 14], ['swing', 2.1], [F, 12], [R, 9, 3.4], [G, 12, 0], [L, 12, 3.4], [C], [F, 10], [B], ['loop', 4.5], [F, 12], ['swing', 2], [F, 12], ['bouncer'], [G, 10, 0], [L, 11, 3],
    [C], [F, 10], ['swing', 2.2], [F, 8], ['swing', 1.9], [F, 12], [B], [R, 10, 5], [G, 17, 0], [L, 14, 5], [F, 10]], { t: 17.8 }),
  lv('Up the chimney', 'lounge', [[F, 8], ['bouncer'], [G, 12, 2], ['bouncer'], [G, 8, 2], [F, 16], [C], [F, 8], [R, 9, 4], [G, 9, 2], [L, 10, 2], [F, 12], [B], [R, 10, 5], [G, 22, -6], [L, 18, 9], [B], ['loop', 5.5], [F, 12],
    [C], [F, 10], ['swing', 2.1], [F, 12], [R, 9, 3.6], [G, 12, 0], [L, 12, 3.6], [F, 10]], { t: 20.8 }),
  lv('Midnight monster', 'lounge', [[B], ['loop', 5], [F, 12], [B], [R, 10, 5], [G, 16, 0], [L, 14, 5], [C], [F, 12], ['swing', 2], [F, 12], ['bouncer'], [G, 13, 1], ['bouncer'], [G, 11, 1], [L, 12, 3], [C], [F, 10], [B], [B], ['loop', 6.5], [F, 14], [B], [R, 11, 5.5], ['key', 9, 6.8], [G, 18, 0], [L, 16, 5.5]], { t: 21.1 }),
];

// A fresh track from a number: the same number always gives the same track.
export function surprise(mode, seed) {
  let n = seed * 7919 + 13;
  const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const pick = a => a[Math.floor(rnd() * a.length)], int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const little = [
    () => { const h = 2 + rnd() * 1.4; return [[R, 9, h], [G, Math.round(h * 4.4), 0], [S, 5], [L, 10, h]]; },
    () => [[B], ['loop', 4 + rnd()], [S, 7], [F, 10]],
    () => [['hill', 11, 2], ['hill', 12, 2.8], [S, 3]],
    () => [['wall', 5], [F, 14]], () => [['pins', 5], [F, 14]],
    () => [['bouncer'], [G, 11, 0], [S, 5], ['bouncer'], [G, 12, 0], [S, 5], [L, 10, 2.4]],
    () => [['up', 16, 6], [S, 4], ['down', 18, 6], [S, 4]],
  ];
  const big = [
    () => [[F, 12], [R, 9, 3 + rnd() * 0.6], [G, int(8, 11), 0], [L, 12, 3.2]],
    () => [[F, 6], [B], ['loop', 4 + rnd() * 1.4], [F, 10]],
    () => [[F, 8], [B], [R, 10, 5], [G, int(14, 17), 0], [L, 14, 5]],
    () => [[F, 12], ['bouncer'], [G, 14, 0], ['bouncer'], [G, 10, 0], [L, 12, 3]],
    () => [['hill', 12, 2], ['hill', 12, 2.6]],
    () => [[F, 12], ['swing', 2.2 + rnd() * 0.8], [F, 12]],
    () => [['up', 18, 7], [F, 8], [R, 8, 2.6], [G, 10, -4], [L, 14, 5.6]],
  ];
  const from = mode === 'little' ? little : big, pieces = [];
  let was = -1;
  for (let i = 0; i < (mode === 'little' ? 7 : 8); i++) {
    let k; do k = Math.floor(rnd() * from.length); while (k === was); was = k;
    pieces.push(...from[k]());
    if (mode === 'big' && i % 3 === 2) pieces.push([C], [F, 6]); else pieces.push([F, 5]);
  }
  return lv('Surprise', pick(['bedroom', 'garden', 'kitchen', 'bathroom', 'lounge']), pieces, { seed });
}
