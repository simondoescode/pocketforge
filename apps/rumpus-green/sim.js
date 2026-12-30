// The whole game as one repeatable calculation: the same hole, seed and actions always give the same result.
// WiFi play depends on that (see match.js), so nothing here may use the clock, Math.random or Math.sin.
import { sin, cos, len, TAU } from './maths.js';
import { heightOn, inside, along, routeAt } from './course.js';

export const HZ = 120, R = 0.2, CUP = 0.36, MAX_STROKES = 10, MAX_SPEED = 19, HAND = 3;
export const PRANKS = ['whirl', 'jelly', 'ice', 'glue', 'cork', 'magnet', 'heavy', 'banana', 'fan', 'shroom', 'fog', 'spring', 'swap', 'turbo', 'boom'];
export const ON_SELF = { magnet: 1, heavy: 1, spring: 1, swap: 1 }, PLACED = { whirl: 1, jelly: 1, ice: 1, glue: 1, banana: 1, fan: 1, shroom: 1, fog: 1 }, ON_ALL = { cork: 1, turbo: 1, boom: 1 };       // the last ones need no place and no victim
export const WAIT = 0, REST = 1, MOVE = 2, RAIL = 3, SUNK = 4, SPLASH = 5, OUT = 6;   // what a ball is doing
// What each player did on this hole, for the awards at the end of a game (see prizes in app.js).
export const FEATS = ['ace', 'stole', 'bumps', 'gotcha', 'long', 'gifts', 'ducks', 'wet', 'lost', 'walls'];
const DT = 1 / HZ, SURFACE = { felt: [1.9, 0.45], ice: [0.28, 0.1], glue: [13, 3.5] };
const ZONE = { whirl: 1.7, jelly: 0.5, ice: 1.5, glue: 1.05, banana: 0.42, fan: 1.6, shroom: 0.6, fog: 2.3 };
const PUTTS = { fan: 1, fog: 1 };                  // these stay for a few putts and then go
export const zoneSize = k => ZONE[k];

// opts.teams: two against two, players 0 and 2 against 1 and 3. Partners score nothing for bumping or tricking each other.
// opts: { mode: 'turns' | 'scramble' | 'race', pranks, first, limit, twist, help, out }  help: who gets an extra prank. out: who is knocked out, a bit each.  twist: 'moon' is half gravity, 'ice' freezes the felt  limit = seconds for each turn, 0 for none, or for the whole hole when everyone putts at once
// opts.swing: points can be taken. Whoever knocks a rival's ball into the cup takes 100 of their points. opts.have: everyone's points before this hole.
// opts.order: in turns, who putts first, second and so on. Without it they go round from opts.first. opts.putts: how many putts there are.
// In a race only the order in which the balls go in counts: strokes, bumps and pranks score nothing.
export function start(C, players, seed, opts) {
  const S = { t: 0, rng: seed >>> 0, turn: -1, boom: 0, phase: 'aim', since: 0, over: 0, cork: 0, taken: 0, weak: 0, lit: 0, broken: 0, duck: 0, home: 0, end: opts.mode === 'turns' ? 0 : opts.limit * HZ, zones: [], balls: [], opts };
  for (let i = 0; i < players; i++) S.balls.push({ x: 0, y: 0, h: 0, vx: 0, vy: 0, vh: 0, m: WAIT, n: 0, lx: 0, ly: 0, lh: 0, rail: 0, s: 0, v: 0, own: 0, mag: 0, hvy: 0, spr: 0, diz: 0, tur: 0, fuse: 0, owner: 0, at: 0, pts: 0, hit: 0, air: 0, kick: -99, by: -1, hand: [], ...Object.fromEntries(FEATS.map(k => [k, 0])) });
  if (C.cracks.length) S.weak = weakTiles(C, S);
  if (opts.pranks) for (const b of S.balls) b.hand.push(draw(S), draw(S));
  if (opts.pranks && S.balls[opts.help]) S.balls[opts.help].hand.push(draw(S));
  S.balls.forEach((b, i) => { if (opts.out & (1 << i)) { b.m = OUT; b.hand = []; } });
  if (opts.mode !== 'turns') S.balls.forEach(b => { if (b.m !== OUT) tee(C, S, b); });
  else { const Q = queue(S), k = opts.order ? 0 : opts.first % players; S.turn = [...Q.slice(k), ...Q.slice(0, k)].find(i => S.balls[i].m !== OUT); tee(C, S, S.balls[S.turn]); }
  return S;
}
const queue = S => S.opts.order || S.balls.map((_, i) => i);
// Which tiles of a cracking floor break: a bit for each. One way across always holds, going ahead or sideways from tile to tile.
function weakTiles(C, S) {
  let weak = 0;
  for (const q of C.cracks) { let c = Math.floor(random(S) * q.cols), to; for (let r = 0; r < q.rows; r++, c = to) { to = random(S) < 0.6 ? c + (c === 0 ? 1 : c === q.cols - 1 ? -1 : random(S) < 0.5 ? 1 : -1) : c; for (let k = 0; k < q.cols; k++) if (k !== c && k !== to && random(S) < 0.65) weak |= 1 << (q.first + r * q.cols + k); } }
  return weak;
}
export function copy(S) { return { ...S, zones: S.zones.map(z => ({ ...z })), balls: S.balls.map(b => ({ ...b, hand: b.hand.slice() })) }; }
export function random(S) { S.rng = (S.rng + 0x6D2B79F5) | 0; let t = Math.imul(S.rng ^ (S.rng >>> 15), 1 | S.rng); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const draw = S => PRANKS[Math.floor(random(S) * PRANKS.length)];
const mark = new Float64Array(1), bits = new Uint32Array(mark.buffer);
export function checksum(S) {
  let h = S.rng ^ S.t; const add = v => { mark[0] = v; h = Math.imul(h ^ bits[0], 16777619) ^ bits[1]; h = (h << 7) | (h >>> 25); };
  for (const b of S.balls) { add(b.x); add(b.y); add(b.h); add(b.m); add(b.n); add(b.pts); add(b.hand.length); add(b.by); add(b.tur); add(b.fuse); for (const k of FEATS) add(b[k]); } add(S.turn); add(S.boom); add(S.zones.length); add(S.duck); add(S.lit); add(S.broken);
  return h >>> 0;
}

function tee(C, S, b) {
  const others = S.balls.filter(o => o !== b && (o.m === REST || o.m === MOVE));
  for (const dx of [0, 0.6, -0.6, 1.1, -1.1]) {
    const x = C.tee[0] + dx, y = C.tee[1];
    if (others.some(o => len(o.x - x, o.y - y) < 2 * R + 0.05)) continue;
    b.x = b.lx = x; b.y = b.ly = y; b.h = C.floorAt(x, y); b.m = REST; return;
  }
  b.x = b.lx = C.tee[0]; b.y = b.ly = C.tee[1] - 0.45; b.h = 0; b.m = REST;
}
export const PLACES = [100, 40, 20, 10], LAST_CALL = 15;       // points in a race, and how many seconds the others get once somebody is in
const racing = S => S.opts.mode === 'race', bonus = S => racing(S) ? 0 : 50;
export const BOX = 25, most = S => racing(S) ? 1e9 : S.opts.putts || MAX_STROKES;      // points for a prank box, and how many putts everybody has
export const active = b => b.m !== SUNK && b.m !== OUT;
export function canShoot(S, p) { const b = S.balls[p]; return !S.over && !!b && b.m === REST && b.n < most(S) && (S.opts.mode !== 'turns' || (S.turn === p && S.phase === 'aim')); }
// p: whose prank it is.
export function canPlace(C, S, kind, x, y, p) {
  if (S.over) return false;
  if (kind === 'turbo') return !S.balls.some(b => active(b) && b.tur);
  if (kind === 'boom') return !S.boom && !S.balls.some(b => b.fuse) && S.balls.some((b, i) => i !== p && active(b) && !mates(S, i, p));
  if (kind === 'cork') return true;
  if (!C.near(x, y).f.some(f => inside(f.p, x, y, -0.05) && !(f.tile !== undefined && S.broken & (1 << f.tile)))) return false;
  if (kind !== 'jelly') return kind === 'whirl' || kind === 'fog' || len(x - C.cup[0], y - C.cup[1]) > 0.9;
  return len(x - C.cup[0], y - C.cup[1]) > 1.1 && len(x - C.tee[0], y - C.tee[1]) > 1.1 && S.balls.every(b => b.m === WAIT || !active(b) || len(b.x - x, b.y - y) > 0.8);
}

const mates = (S, a, b) => !!S.opts.teams && (a - b) % 2 === 0;
// Who a swap would trade places with: whoever lies still and is closest to the cup, if that isn't you. -1 for nobody.
export function swapWith(C, S, p) {
  const left = i => { const b = S.balls[i]; return along(C, b.x, b.y, b.h).left; }; let best = left(p) - 0.8, who = -1;
  S.balls.forEach((b, i) => { if (i !== p && !mates(S, i, p) && b.m === REST) { const d = left(i); if (d < best) { best = d; who = i; } } }); return who;
}
// One player's action. Anything not allowed at this moment is ignored, on every phone alike.
export function act(C, S, a, ev) {
  const b = S.balls[a.p]; if (!b) return false;
  if (a.k === 'shot') {
    if (!canShoot(S, a.p)) return false;
    const v = len(a.x, a.y); if (!(v > 0.3)) return false;
    const q = (v > MAX_SPEED ? MAX_SPEED / v : 1) * (b.tur ? Math.min(1.4, 23 / Math.min(v, MAX_SPEED)) : 1);
    b.vx = a.x * q; b.vy = a.y * q; b.vh = 0; b.m = MOVE; b.n++; b.own = 1; b.by = -1; b.lx = b.x; b.ly = b.y; b.lh = b.h; b.at = S.t;
    if (b.mag === 1) b.mag = 2; if (b.hvy === 1) b.hvy = 2; b.diz = 0;
    if (b.tur) { b.tur = 0; ev?.push({ k: 'turbo', p: a.p, t: S.t, x: b.x, y: b.y }); }
    if (S.boom && S.boom - 1 !== a.p && !mates(S, S.boom - 1, a.p)) { b.fuse = S.t + FUSE; b.owner = S.boom - 1; S.boom = 0; ev?.push({ k: 'fuse', p: a.p, q: b.owner, t: S.t, x: b.x, y: b.y }); }
    if (b.spr) { b.spr = 0; b.vh = 4.8; b.air = 1; ev?.push({ k: 'hop', p: a.p, t: S.t, x: b.x, y: b.y }); }
    for (const z of S.zones) if (PUTTS[z.kind]) z.n++;
    S.phase = 'roll'; S.since = S.t;
    ev?.push({ k: 'shot', p: a.p, t: S.t, x: b.x, y: b.y, h: b.h, v: v * q });
    return true;
  }
  if (a.k === 'prank') {
    const i = b.hand.indexOf(a.kind);
    if (i < 0 || S.over) return false;
    if (ON_SELF[a.kind]) { 
      if (!canShoot(S, a.p)) return false;
      if (a.kind === 'swap') {
        const q = swapWith(C, S, a.p), o = S.balls[q]; if (!o) return false;
        for (const k of ['x', 'y', 'h', 'lx', 'ly', 'lh']) { const v = b[k]; b[k] = o[k]; o[k] = v; }
        ev?.push({ k: 'swap', p: a.p, q, t: S.t, x: b.x, y: b.y, x2: o.x, y2: o.y });
      } else { if (b.mag || b.hvy || b.spr) return false; if (a.kind === 'magnet') b.mag = 1; else if (a.kind === 'heavy') b.hvy = 1; else b.spr = 1; }
    }
    else if (!canPlace(C, S, a.kind, a.x, a.y, a.p)) return false;
    else if (a.kind === 'cork') S.cork = S.t + 4 * HZ;
    else if (a.kind === 'turbo') { for (const o of S.balls) if (active(o)) o.tur = 1; }
    else if (a.kind === 'boom') S.boom = a.p + 1;
    else {
      const z = { kind: a.kind, x: a.x, y: a.y, t: S.t, p: a.p, n: 0, got: 0 }; S.zones.push(z);
      if (a.kind === 'fan') { const s = along(C, a.x, a.y, C.floorAt(a.x, a.y)).s, f = routeAt(C, s > 1 ? s - 1 : 0), t = routeAt(C, s + 1), dx = f[0] - t[0], dy = f[1] - t[1], l = len(dx, dy) || 1; z.dx = dx / l; z.dy = dy / l; }        // it blows back towards the tee
    }
    b.hand.splice(i, 1);
    ev?.push({ k: 'prank', p: a.p, t: S.t, kind: a.kind, x: a.x, y: a.y });
    return true;
  }
  return false;
}

const railAt = (r, s) => { let i = 1; while (i < r.at.length - 1 && r.at[i] < s) i++; const p = r.pts[i - 1], q = r.pts[i], L = r.at[i] - r.at[i - 1], u = (s - r.at[i - 1]) / L; return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, p[2] + (q[2] - p[2]) * u, (q[0] - p[0]) / L, (q[1] - p[1]) / L, (q[2] - p[2]) / L]; };
// A windmill's door is shut while a sail passes, a barrier or a sliding door for some seconds out of every few.
export const gateShut = (g, t) => { if (g.every) { const a = t * DT + g.ph; return a - Math.floor(a / g.every) * g.every < g.on; } const step = TAU / g.sails, a = t * DT * g.w, m = a - Math.floor(a / step) * step; return m < g.shut || m > step - g.shut; };
export const sliderAt = (s, t) => { const a = t * DT * s.sp + s.ph; return [s.x + s.dx * sin(a), s.y + s.dy * sin(a), s.dx * s.sp * cos(a), s.dy * s.sp * cos(a)]; };

// How far up a drawbridge is, 0 to 1. It takes half a second each way.
export const liftUp = (q, t) => { const a = t * DT + q.ph, m = a - Math.floor(a / q.every) * q.every; return m > q.up ? 0 : Math.min(1, m * 2, (q.up - m) * 2); };
// How high the leaf of a drawbridge is under a spot, for drawing.
export const LEAF = 0.9;
export function leafAt(C, x, y, t) { for (const q of C.lifts) { const i = (x - q.x) * q.fy - (y - q.y) * q.fx, j = (x - q.x) * q.fx + (y - q.y) * q.fy; if (Math.abs(i) < q.w + 0.1 && Math.abs(j) < q.L / 2) { const a = liftUp(q, t) * LEAF; return Math.min(q.L / 2 - Math.abs(j), q.L / 2 * cos(a)) * sin(a) / cos(a); } } return 0; }
// Whether a geyser is blowing. A trampoline always works.
export const jetOn = (j, t) => { if (!j.every) return true; const a = t * DT + j.ph; return a - Math.floor(a / j.every) * j.every < j.on; };

// A ghost is only solid some of the time.
export const ghostly = (s, t) => { const v = sin(t * DT * 1.5 + s.ph * 1.7) * 2.2 + 0.5; return v < 0 ? 0 : v > 1 ? 1 : v; };

// Where the giant looks. A ball that moves in there is sent back.
export const eyeAt = (e, t) => { const a = sin(t * DT * e.sp + e.ph); return [e.x + e.dx * a, e.y + e.dy * a]; };

// broken: the tiles that are gone.
export function ground(C, x, y, h, broken = 0) {
  let best = -1e9, f = null;
  for (const q of C.near(x, y).f) { if (q.tile !== undefined && broken & (1 << q.tile)) continue; const g = heightOn(q, x, y); if (g > best && g <= h + 0.3 && inside(q.p, x, y)) { best = g; f = q; } }
  return f ? [best, f] : null;
}
// Bounce a ball off the nearest point of a segment. ox, oy, w: the segment moves (turning about o, or sliding).
function bounce(b, ax, ay, bx, by, r, back, mv) {
  const dx = bx - ax, dy = by - ay, q = dx * dx + dy * dy, s = q ? Math.max(0, Math.min(1, ((b.x - ax) * dx + (b.y - ay) * dy) / q)) : 0;
  const px = ax + dx * s, py = ay + dy * s, nx = b.x - px, ny = b.y - py, d = len(nx, ny), need = R + r;
  if (d >= need || d < 1e-9) return 0;
  const ux = nx / d, uy = ny / d; b.x = px + ux * need; b.y = py + uy * need;
  let wx = 0, wy = 0; if (mv) { if (mv.w) { wx = -mv.w * (py - mv.y); wy = mv.w * (px - mv.x); } else { wx = mv.vx; wy = mv.vy; } }
  const vn = (b.vx - wx) * ux + (b.vy - wy) * uy;
  if (vn >= 0) return 0;
  b.vx -= (1 + back) * vn * ux; b.vy -= (1 + back) * vn * uy;
  return -vn;
}
const wake = b => { if (b.m === REST) { b.m = MOVE; b.own = 0; } };
const stop = b => { b.vx = b.vy = b.vh = 0; b.m = REST; b.lx = b.x; b.ly = b.y; b.lh = b.h; b.own = 0; b.by = -1; if (b.mag === 2) b.mag = 0; if (b.hvy === 2) b.hvy = 0; };

function points(C, S, b) {
  if (racing(S)) return PLACES[S.home++] || 0;
  const d = b.n - C.par; let p = b.n === 1 && b.own ? 500 : d < 0 ? 350 : d === 0 ? 250 : d === 1 ? 175 : d === 2 ? 125 : 75;
  S.home++; if (S.opts.mode === 'scramble' && S.balls.length > 1) p += S.home === 1 ? 100 : S.home === 2 ? 50 : 0;
  return p;
}

// A ball that a rival knocked in counts as having taken one more putt, and the rival takes 100 of its points, or as many as there are.
const STEAL = 100;
function sink(C, S, i, ev) {
  const b = S.balls[i], thief = S.opts.swing && !racing(S) && !b.own ? b.by : -1; if (thief >= 0 && b.n < most(S)) b.n++;
  b.m = SUNK; b.x = C.cup[0]; b.y = C.cup[1]; b.at = S.t; const p = points(C, S, b), ace = b.n === 1 && !!b.own; b.pts += p; b.vx = b.vy = 0;
  if (ace) b.ace++; if (b.own) b.long = Math.round(along(C, b.lx, b.ly, b.lh).left);
  ev?.push({ k: 'sunk', p: i, t: S.t, x: b.x, y: b.y, n: b.n, pts: p, place: S.home, ace, by: thief });
  if (thief < 0) return;
  const take = Math.max(0, Math.min(STEAL, (S.opts.have?.[i] || 0) + b.pts)); b.pts -= take; S.balls[thief].pts += take; S.balls[thief].stole++; b.lost++;
  ev?.push({ k: 'steal', p: thief, q: i, t: S.t, x: b.x, y: b.y, pts: take });
}

// How long this putt has been going on. Everything slows down after a while.
const age = (S, b) => S.t - (S.opts.mode === 'turns' ? S.since : b.at);
function moveBall(C, S, i, ev) {
  const b = S.balls[i], G = S.opts.twist === 'moon' || C.course === 4 ? 7 : 14;
  if (b.m === SPLASH) {
    if (S.t < b.at) return;
    b.x = b.lx; b.y = b.ly; b.h = b.lh; stop(b); ev?.push({ k: 'back', p: i, t: S.t }); return;
  }
  if (b.m === RAIL) {
    const r = C.rails[b.rail]; let q = railAt(r, b.s);
    b.v -= (G * q[5] + (b.v > 1.5 ? G / 28 : b.v < -1.5 ? -G / 28 : 0)) * DT; b.s += b.v * DT;
    if (b.s <= 0 || b.s >= r.L) {
      const back = b.s <= 0; q = railAt(r, back ? 0 : r.L); const k = back ? -1 : 1, l = len(q[3], q[4]) || 1, v = Math.max(1.2, Math.abs(b.v));
      b.x = q[0] + k * q[3] / l * 0.46; b.y = q[1] + k * q[4] / l * 0.46; b.h = q[2]; b.vx = k * q[3] / l * v; b.vy = k * q[4] / l * v; b.vh = 0; b.m = MOVE;
      ev?.push({ k: 'out', p: i, t: S.t, x: b.x, y: b.y, v });
    } else { b.x = q[0]; b.y = q[1]; b.h = q[2]; }
    return;
  }
  if (b.m !== MOVE && b.m !== REST) return;

  // Things that can move a ball that is standing still.
  for (const z of S.zones) {
    const dx = b.x - z.x, dy = b.y - z.y, d = len(dx, dy);
    if (z.kind === 'whirl' && d < ZONE.whirl && S.t > z.t + 36 && S.t < z.t + 276 && b.h < 2) {
      const k = 34 * DT * (1.15 - d / ZONE.whirl), ux = d > 0.01 ? dx / d : 1, uy = d > 0.01 ? dy / d : 0;
      wake(b); b.vx += (ux * 0.7 - uy) * k; b.vy += (uy * 0.7 + ux) * k; caught(S, z, i, ev);
    }
    if (b.m !== MOVE || d > ZONE[z.kind]) continue;
    if (z.kind === 'fan' && age(S, b) < 7 * HZ && Math.abs(b.h - C.floorAt(z.x, z.y)) < 1.4) { b.vx += z.dx * 11 * DT; b.vy += z.dy * 11 * DT; caught(S, z, i, ev); }
    if (z.kind === 'banana' && z.n < 3 && !b.air) {
      z.n = 3; const a = (0.8 + random(S) * 1.4) * (random(S) < 0.5 ? -1 : 1), v = Math.max(3, len(b.vx, b.vy) * 0.95) / (len(b.vx, b.vy) || 1), c = cos(a) * v, s = sin(a) * v, vx = b.vx; b.vx = vx * c - b.vy * s; b.vy = vx * s + b.vy * c;
      ev?.push({ k: 'slip', p: i, t: S.t, x: z.x, y: z.y }); caught(S, z, i, ev);
    }
    if (z.kind === 'shroom' && z.n < 3 && b.h < C.floorAt(z.x, z.y) + 0.8) { z.n = 3; b.diz = 1; ev?.push({ k: 'dizzy', p: i, t: S.t, x: z.x, y: z.y }); caught(S, z, i, ev); }
  }
  for (const r of C.rotors) for (let a = 0; a < r.arms; a++) {
    const q = S.t * DT * r.w + a * TAU / r.arms, was = b.m, v = bounce(b, r.x, r.y, r.x + r.len * cos(q), r.y + r.len * sin(q), 0.12, 0.6, r);
    if (v) { if (was === REST) wake(b); if (v > 0.8) ev?.push({ k: 'wall', p: i, t: S.t, x: b.x, y: b.y, v }); }
  }
  for (const s of C.sliders) {
    const [x, y, vx, vy] = sliderAt(s, S.t); if (Math.abs(b.x - x) > s.w + 0.4 || Math.abs(b.y - y) > s.w + 0.4 || b.h > Math.max(C.floorAt(x, y), C.floorAt(s.x, s.y)) + 0.9) continue;
    const w = s.w / 2 - 0.1, d = s.d / 2 - 0.1, mv = { vx, vy }, at = (i, j) => [x + s.rx * i + s.fx * j, y + s.ry * i + s.fy * j], P = [at(-w, -d), at(w, -d), at(w, d), at(-w, d)];
    if (s.look === 'ghost') { if (ghostly(s, S.t) < 0.5) continue; const i = (b.x - x) * s.rx + (b.y - y) * s.ry, j = (b.x - x) * s.fx + (b.y - y) * s.fy; if (Math.abs(i) < w && Math.abs(j) < d) continue; }        // it can appear around a ball
    for (let k = 0; k < 4; k++) { const p = P[k], q = P[(k + 1) % 4], v = bounce(b, p[0], p[1], q[0], q[1], 0.1, 0.6, mv); if (v) { wake(b); if (v > 0.8) ev?.push({ k: 'wall', p: i, t: S.t, x: b.x, y: b.y, v }); } }
  }
  for (const g of C.gates) if (gateShut(g, S.t)) { const v = bounce(b, g.a[0], g.a[1], g.b[0], g.b[1], 0.05, 0.6); if (v) { wake(b); if (v > 0.5) ev?.push({ k: 'wall', p: i, t: S.t, x: b.x, y: b.y, v }); } }

  // A raised bridge stops a ball in front of it, and one that is on it rolls off again.
  for (const q of C.lifts) {
    const k = liftUp(q, S.t); if (k < 0.12 || Math.abs(b.h - q.h) > 0.9) continue; const o = (b.x - q.x) * q.fy - (b.y - q.y) * q.fx, j = (b.x - q.x) * q.fx + (b.y - q.y) * q.fy, e = q.L / 2; if (Math.abs(o) > q.w + 0.1 || Math.abs(j) > e + R) continue;
    const s = j < 0 ? -1 : 1, v = (b.vx * q.fx + b.vy * q.fy) * s;                 // v: how fast it goes away from the middle
    if (Math.abs(j) < e) { wake(b); b.vx += q.fx * s * 11 * k * DT; b.vy += q.fy * s * 11 * k * DT; }
    else if (v < 0) { b.vx -= q.fx * s * v * 1.6; b.vy -= q.fy * s * v * 1.6; if (v < -0.5) ev?.push({ k: 'wall', p: i, t: S.t, x: b.x, y: b.y, v: -v }); }
  }

  if (b.m === MOVE) for (const e of C.eyes) {
    const [x, y] = eyeAt(e, S.t); if (S.t - b.kick < 90 || len(b.x - x, b.y - y) > e.r || len(b.vx, b.vy) < 0.4 || Math.abs(b.h - C.floorAt(e.x, e.y)) > 1.6) continue;
    const s = along(C, b.x, b.y, b.h).s, f = routeAt(C, s > 1 ? s - 1 : 0), t = routeAt(C, s + 1), dx = f[0] - t[0], dy = f[1] - t[1], l = len(dx, dy) || 1;
    b.kick = S.t; b.vx = dx / l * 4.6; b.vy = dy / l * 4.6; b.vh = 3.2 * G / 14; b.h += 0.05; b.air = 1; ev?.push({ k: 'seen', p: i, t: S.t, x: b.x, y: b.y }); return;
  }
  let g = ground(C, b.x, b.y, b.h, S.broken);
  if (b.m === REST) { if (g && !g[1].belt) return; wake(b); }

  b.x += b.vx * DT; b.y += b.vy * DT;
  g = ground(C, b.x, b.y, b.h, S.broken);
  const next = b.h + b.vh * DT;
  if (!g || next > g[0] + 0.03) {            // in the air
    b.air = 1; b.vh -= G * DT; b.h = next;
    if (b.h < C.low - 1.4) {
      const pay = racing(S) || C.near(b.x, b.y).f.some(f => f.tile !== undefined) ? 0 : b.own;     // falling through a cracked tile costs nothing more
      b.m = SPLASH; b.at = S.t + (racing(S) ? 190 : 100); b.vx = b.vy = b.vh = 0; if (pay && b.n < most(S)) b.n++; b.wet++;
      ev?.push({ k: 'splash', p: i, t: S.t, x: b.x, y: b.y, pay }); return;
    }
  } else {
    const [h, f] = g, bit = f.tile === undefined ? 0 : 1 << f.tile;
    if (S.weak & bit) {                       // the tile gives way, and the ball goes down with it
      S.broken |= bit; const v = len(b.vx, b.vy), k = v > 1.4 ? 1.4 / v : 1; b.vx *= k; b.vy *= k; b.vh = -0.6; b.h = h; b.air = 1; ev?.push({ k: 'crack', p: i, t: S.t, x: b.x, y: b.y }); return;
    }
    if (bit && !(S.lit & bit)) { S.lit |= bit; ev?.push({ k: 'lit', p: i, t: S.t, x: b.x, y: b.y }); }
    if (b.air && b.vh < -1.4) { ev?.push({ k: 'land', p: i, t: S.t, x: b.x, y: b.y, v: -b.vh }); b.vh *= -0.36; b.h = h; }
    else {
      b.air = 0; b.h = h;
      let s = f.s || (S.opts.twist === 'ice' ? 'ice' : 'felt');
      for (const p of C.patches) if (len(b.x - p.x, b.y - p.y) < p.r) s = p.s;
      for (const z of S.zones) if ((z.kind === 'ice' || z.kind === 'glue') && len(b.x - z.x, b.y - z.y) < ZONE[z.kind]) { s = z.kind; caught(S, z, i, ev); }
      const [a, k] = SURFACE[s], tired = age(S, b) > 10 * HZ ? 4 : 1;                 // nothing rolls for ever
      let bx = 0, by = 0; if (f.belt) { bx = f.belt[0]; by = f.belt[1]; }
      b.vx -= G * f.gx * DT; b.vy -= G * f.gy * DT;
      const rx = b.vx - bx, ry = b.vy - by, v = len(rx, ry), slow = (a * tired + k * v) * DT, hill = G * len(f.gx, f.gy);
      if (v <= slow) { b.vx = bx; b.vy = by; } else { b.vx -= rx / v * slow; b.vy -= ry / v * slow; }
      b.vh = b.vx * f.gx + b.vy * f.gy;
      for (const p of C.boosts) if (len(b.x - p.x, b.y - p.y) < p.r && Math.abs(b.h - p.h) < 0.5) {
        const now = b.vx * p.d[0] + b.vy * p.d[1], side = b.vx * -p.d[1] + b.vy * p.d[0];
        if (now < p.v && S.t - b.kick > 40) { b.kick = S.t; b.vx = p.d[0] * p.v - p.d[1] * side * 0.4; b.vy = p.d[1] * p.v + p.d[0] * side * 0.4; ev?.push({ k: 'boost', p: i, t: S.t, x: b.x, y: b.y }); }
      }
      for (const p of C.jets) if (len(b.x - p.x, b.y - p.y) < p.r && Math.abs(b.h - p.h) < 0.5 && S.t - b.kick > 40 && jetOn(p, S.t)) {
        const now = b.vx * p.d[0] + b.vy * p.d[1], side = b.vx * -p.d[1] + b.vy * p.d[0], v = Math.max(p.v, Math.min(now, p.v * 1.25));
        b.kick = S.t; b.vx = p.d[0] * v - p.d[1] * side * 0.15; b.vy = p.d[1] * v + p.d[0] * side * 0.15; b.vh = p.up * G / 14; b.h += 0.05; b.air = 1; ev?.push({ k: 'jet', p: i, t: S.t, x: p.x, y: p.y, every: p.every }); return;
      }
      // The cup
      const cx = C.cup[0] - b.x, cy = C.cup[1] - b.y, d = len(cx, cy), sp = len(b.vx, b.vy);
      if (S.t >= S.cork) {
        if (d < CUP && sp < (b.mag ? 11 : 6.8)) {
          sink(C, S, i, ev); return;
        }
        if (d < CUP + 0.2 && sp >= 6.8 && S.t - b.kick > 40) { b.kick = S.t; ev?.push({ k: 'lip', p: i, t: S.t, x: b.x, y: b.y }); }
        const pull = b.mag === 2 && d < 2.6 ? 22 : d < 0.62 && sp < 3 ? 7 : 0;
        if (pull && d > 1e-6) { b.vx += cx / d * pull * DT; b.vy += cy / d * pull * DT; if (b.mag === 2) { b.vx *= 1 - 1.5 * DT; b.vy *= 1 - 1.5 * DT; } }
      } else if (d < CUP + R * 0.6) { const v = bounce(b, C.cup[0], C.cup[1], C.cup[0], C.cup[1], CUP * 0.5, 0.5); if (v > 0.5) ev?.push({ k: 'wall', p: i, t: S.t, x: b.x, y: b.y, v }); }
      if (len(b.vx, b.vy) < 0.07 && !f.belt && hill < a * tired && !S.zones.some(z => (z.kind === 'whirl' && S.t < z.t + 276 || z.kind === 'fan' && age(S, b) < 7 * HZ) && len(b.x - z.x, b.y - z.y) < ZONE[z.kind])) { stop(b); }
    }
  }
  for (let k = 0; k < C.mirrors.length; k++) {
    const p = C.mirrors[k], dx = b.x - p.x, dy = b.y - p.y, far = dx * p.n[0] + dy * p.n[1], on = -(b.vx * p.n[0] + b.vy * p.n[1]), side = dy * p.n[0] - dx * p.n[1];
    if (on < 0.1 || far > R + 0.06 || far < -0.3 || Math.abs(side) > 0.85 || Math.abs(b.h - p.h) > 0.7) continue;
    const q = C.mirrors[k ^ 1], v = Math.max(on, 1.6), slip = b.vy * p.n[0] - b.vx * p.n[1], rx = -q.n[1], ry = q.n[0];
    ev?.push({ k: 'warp', p: i, t: S.t, x: b.x, y: b.y, x2: q.x, y2: q.y, i: k });
    b.x = q.x + q.n[0] * (R + 0.08) - rx * side; b.y = q.y + q.n[1] * (R + 0.08) - ry * side; b.h = q.h; b.vx = q.n[0] * v - rx * slip; b.vy = q.n[1] * v - ry * slip; b.vh = 0; b.air = 0; return;
  }
  for (const q of C.near(b.x, b.y).s) {
    if (b.x < q.x0 || b.x > q.x1 || b.y < q.y0 || b.y > q.y1) continue;
    const dx = q.bx - q.ax, dy = q.by - q.ay, u = Math.max(0, Math.min(1, ((b.x - q.ax) * dx + (b.y - q.ay) * dy) / (dx * dx + dy * dy)));
    if (q.face && dx * (b.y - q.ay) - dy * (b.x - q.ax) > 0) continue;       // steps and jump lips stop a ball only from outside
    if (b.h > q.ta + (q.tb - q.ta) * u - 0.05 || b.h + 2 * R < q.lo) continue;
    const v = bounce(b, q.ax, q.ay, q.bx, q.by, q.r, 0.76); if (v > 0.6) b.walls++; if (v > 0.6) ev?.push({ k: 'wall', p: i, t: S.t, x: b.x, y: b.y, v });
  }
  const pop = (x, y, r, z) => {
    const dx = b.x - x, dy = b.y - y, d = len(dx, dy); if (d >= r + R || d < 1e-9) return false;
    const ux = dx / d, uy = dy / d, vn = b.vx * ux + b.vy * uy, out = Math.max(age(S, b) > 7 * HZ ? 1 : 6.2, -vn * 0.95);
    b.x = x + ux * (r + R); b.y = y + uy * (r + R); b.vx += (out - vn) * ux; b.vy += (out - vn) * uy; wake(b);
    ev?.push({ k: 'bumper', p: i, t: S.t, x, y, z }); return true;
  };
  for (const [x, y, r] of C.bumpers) if (b.h < C.floorAt(x, y) + 0.7) pop(x, y, r);
  for (const z of S.zones) if (z.kind === 'jelly' && b.h < 2.4 && pop(z.x, z.y, ZONE.jelly, 1)) { z.n++; caught(S, z, i, ev); }
  for (let r = 0; r < C.rails.length; r++) for (const end of C.rails[r].two ? [0, 1] : [0]) {
    const L = C.rails[r], q = railAt(L, end ? L.L : 0), k = end ? -1 : 1, on = (b.vx * q[3] + b.vy * q[4]) * k;
    if (len(b.x - q[0], b.y - q[1]) < 0.42 && Math.abs(b.h - q[2]) < 0.4 && on > 0.05 && b.m === MOVE) {
      b.v = k * Math.max(on, len(b.vx, b.vy) * 0.85); b.m = RAIL; b.rail = r; b.s = end ? L.L - 0.01 : 0.01; b.air = 0;
      ev?.push({ k: 'in', p: i, t: S.t, x: b.x, y: b.y }); return;
    }
  }
  if (C.duck && !S.duck && len(b.x - C.duck[0], b.y - C.duck[1]) < 0.5 && Math.abs(b.h - C.duck[2]) < 1) { S.duck = 1; b.ducks++; b.pts += bonus(S); ev?.push({ k: 'duck', p: i, t: S.t, pts: bonus(S), x: C.duck[0], y: C.duck[1] }); }
  for (let k = 0; k < C.boxes.length; k++) if (S.opts.pranks && !(S.taken & (1 << k)) && len(b.x - C.boxes[k][0], b.y - C.boxes[k][1]) < 0.55 && Math.abs(b.h - C.boxH[k]) < 1) {
    S.taken |= 1 << k; const kind = draw(S), full = b.hand.length >= HAND; if (!full) b.hand.push(kind); b.gifts++; const pts = racing(S) ? 0 : BOX; b.pts += pts;
    ev?.push({ k: 'box', p: i, t: S.t, i: k, x: C.boxes[k][0], y: C.boxes[k][1], kind: full ? null : kind, pts });
  }
}
function caught(S, z, i, ev) {
  if (z.p === i || mates(S, z.p, i) || z.got & (1 << i)) return;
  z.got |= 1 << i; if (z.got !== 1 << i) return;                 // each prank scores once
  S.balls[z.p].pts += bonus(S); S.balls[z.p].gotcha++; ev?.push({ k: 'gotcha', p: z.p, q: i, t: S.t, pts: bonus(S), x: z.x, y: z.y });
}
// A bomb goes off on ball i. That ball jumps, the ones around it are flung away, and nobody pays for where they land.
export const FUSE = 1.2 * HZ, BLAST = 3;
function blast(S, i, ev) {
  const b = S.balls[i], by = b.owner; if (b.m === RAIL) return; b.fuse = 0; if (b.m !== REST && b.m !== MOVE) return;
  S.balls.forEach((o, j) => {
    if (j === i || (o.m !== REST && o.m !== MOVE)) return; const dx = o.x - b.x, dy = o.y - b.y, d = len(dx, dy); if (d > BLAST || Math.abs(o.h - b.h) > 1.2) return;
    const v = 2 + 5.5 * (1 - d / BLAST), ux = d > 1e-6 ? dx / d : 1, uy = d > 1e-6 ? dy / d : 0; if (o.m === REST) { wake(o); o.at = S.t; } o.vx += ux * v; o.vy += uy * v; o.vh = 2.4; o.h += 0.05; o.air = 1; o.own = 0; o.by = j === by || mates(S, j, by) ? -1 : by;
  });
  const a = random(S) * TAU; wake(b); b.vx = b.vx * 0.3 + cos(a) * 1.3; b.vy = b.vy * 0.3 + sin(a) * 1.3; b.vh = 4.4; b.h += 0.05; b.air = 1; b.own = 0; b.by = -1;
  ev?.push({ k: 'boom', p: i, q: by, t: S.t, x: b.x, y: b.y }); if (active(S.balls[by]) || S.balls[by].m === SUNK) { S.balls[by].pts += bonus(S); S.balls[by].gotcha++; ev?.push({ k: 'gotcha', p: by, q: i, t: S.t, pts: bonus(S), x: b.x, y: b.y }); }
}
function knock(S, i, j, ev) {
  const a = S.balls[i], b = S.balls[j];
  if ((a.m !== REST && a.m !== MOVE) || (b.m !== REST && b.m !== MOVE) || (a.m === REST && b.m === REST) || Math.abs(a.h - b.h) > 2 * R) return;
  const dx = b.x - a.x, dy = b.y - a.y, d = len(dx, dy); if (d >= 2 * R) return;
  const ux = d > 1e-9 ? dx / d : 1, uy = d > 1e-9 ? dy / d : 0, over = (2 * R - d) / 2;
  a.x -= ux * over; a.y -= uy * over; b.x += ux * over; b.y += uy * over;
  const va = a.vx * ux + a.vy * uy, vb = b.vx * ux + b.vy * uy, rel = va - vb; if (rel <= 0) return;
  const ma = a.hvy === 2 ? 5 : 1, mb = b.hvy === 2 ? 5 : 1, k = 1.92 * rel / (ma + mb);
  const sa = len(a.vx, a.vy), sb = len(b.vx, b.vy);
  for (const o of [a, b]) if (o.m === REST) { wake(o); o.at = S.t; }
  // Whose putt sent this ball on its way. It counts until the ball lies still again.
  if (a.own && !b.own && !mates(S, i, j)) b.by = i; else if (b.own && !a.own && !mates(S, i, j)) a.by = j;
  a.vx -= k * mb * ux; a.vy -= k * mb * uy; b.vx += k * ma * ux; b.vy += k * ma * uy;
  if (rel > 0.8) {
    const [p, q, by] = sa >= sb ? [i, j, a] : [j, i, b];
    let pts = 0, hit = 0; if (by.own && !mates(S, p, q) && !(by.hit & (1 << q))) { by.hit |= 1 << q; hit = 1; pts = bonus(S); by.pts += pts; by.bumps++; }
    ev?.push({ k: 'bump', p, q, t: S.t, x: a.x, y: a.y, v: rel, pts, hit });
  }
}

export function step(C, S, ev) {
  if (S.over) { S.t++; return; }
  const n = S.balls.length;
  for (let i = 0; i < n; i++) moveBall(C, S, i, ev);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) knock(S, i, j, ev);
  for (let i = 0; i < n; i++) if (S.balls[i].fuse && S.t >= S.balls[i].fuse) blast(S, i, ev);
  if (S.zones.length) S.zones = S.zones.filter(z => !(z.kind === 'whirl' && S.t > z.t + 280) && z.n < (PUTTS[z.kind] ? S.opts.mode === 'turns' ? 4 : 9 : 3));
  S.t++;
  for (let i = 0; i < n; i++) { const b = S.balls[i]; if (b.m === REST && !b.fuse && b.n >= most(S)) { b.m = OUT; ev?.push({ k: 'pickup', p: i, t: S.t, x: b.x, y: b.y }); } }
  if (S.balls.every(b => !active(b))) { S.over = S.t; ev?.push({ k: 'over', t: S.t }); return; }
  if (S.opts.mode !== 'turns') {
    // A race is over when only one is left, or soon after the first ball is in.
    if (racing(S) && S.home) S.end = S.balls.filter(active).length < 2 ? 0 : Math.min(S.end, Math.max(...S.balls.map(b => b.m === SUNK && b.pts === PLACES[0] ? b.at : 0)) + LAST_CALL * HZ);
    if (S.t > S.end) { for (const b of S.balls) if (active(b)) { b.m = OUT; } S.over = S.t; ev?.push({ k: 'over', t: S.t }); }
    return;
  }
  if (S.phase === 'roll' && S.t > S.since + 20 * HZ) for (const b of S.balls) if (b.m === MOVE && !b.air) stop(b);      // a spinner can keep a ball going
  const still = S.balls.every(b => b.m === REST && !b.fuse || b.m === WAIT || !active(b));
  if (S.phase === 'roll' && still && S.t > S.since + 30) nextTurn(C, S, ev);
  else if (S.phase === 'aim') {
    const b = S.balls[S.turn];
    if (!active(b)) nextTurn(C, S, ev);
    else if (S.opts.limit && b.m === REST && S.t > S.since + S.opts.limit * HZ) { b.n++; ev?.push({ k: 'slow', p: S.turn, t: S.t }); if (b.n >= most(S)) { b.m = OUT; ev?.push({ k: 'pickup', p: S.turn, t: S.t, x: b.x, y: b.y }); } nextTurn(C, S, ev); }
  }
}
function nextTurn(C, S, ev) {
  const Q = queue(S), n = Q.length, at = Q.indexOf(S.turn);
  for (let k = 1; k <= n; k++) { const i = Q[(at + k) % n]; if (active(S.balls[i])) { S.turn = i; if (S.balls[i].m === WAIT) tee(C, S, S.balls[i]); S.phase = 'aim'; S.since = S.t; ev?.push({ k: 'turn', p: i, t: S.t }); return; } }
  S.over = S.t; ev?.push({ k: 'over', t: S.t });
}
