// The whole game as one repeatable calculation: the same hole, seed and actions always give the same result.
// WiFi play depends on that (see match.js), so nothing here may use the clock, Math.random or Math.sin.
import { sin, cos, len, TAU } from './maths.js';
import { heightOn, inside } from './course.js';

export const HZ = 120, R = 0.2, CUP = 0.36, MAX_STROKES = 10, MAX_SPEED = 19, HAND = 2;
export const PRANKS = ['whirl', 'jelly', 'ice', 'glue', 'cork', 'magnet', 'heavy'];
export const ON_SELF = { magnet: 1, heavy: 1 }, PLACED = { whirl: 1, jelly: 1, ice: 1, glue: 1 };
export const WAIT = 0, REST = 1, MOVE = 2, RAIL = 3, SUNK = 4, SPLASH = 5, OUT = 6;   // what a ball is doing
const DT = 1 / HZ, SURFACE = { felt: [1.9, 0.45], ice: [0.28, 0.1], glue: [13, 3.5] };
const ZONE = { whirl: 1.7, jelly: 0.5, ice: 1.5, glue: 1.05 };
export const zoneSize = k => ZONE[k];

// opts: { mode: 'turns' | 'scramble', pranks, first, limit, twist, help, out }  help: who gets an extra prank. out: who is knocked out, a bit each.  twist: 'moon' is half gravity, 'ice' freezes the felt  limit = seconds for each turn, 0 for none
export function start(C, players, seed, opts) {
  const S = { t: 0, rng: seed >>> 0, turn: -1, phase: 'aim', since: 0, over: 0, cork: 0, taken: 0, duck: 0, home: 0, zones: [], balls: [], opts };
  for (let i = 0; i < players; i++) S.balls.push({ x: 0, y: 0, h: 0, vx: 0, vy: 0, vh: 0, m: WAIT, n: 0, lx: 0, ly: 0, lh: 0, rail: 0, s: 0, v: 0, own: 0, mag: 0, hvy: 0, at: 0, pts: 0, hit: 0, air: 0, kick: -99, hand: [] });
  if (opts.pranks) for (const b of S.balls) b.hand.push(draw(S));
  if (opts.pranks && S.balls[opts.help]) S.balls[opts.help].hand.push(draw(S));
  S.balls.forEach((b, i) => { if (opts.out & (1 << i)) { b.m = OUT; b.hand = []; } });
  if (opts.mode === 'scramble') S.balls.forEach(b => { if (b.m !== OUT) tee(C, S, b); });
  else { S.turn = opts.first % players; while (S.balls[S.turn].m === OUT) S.turn = (S.turn + 1) % players; tee(C, S, S.balls[S.turn]); }
  return S;
}
export function copy(S) { return { ...S, zones: S.zones.map(z => ({ ...z })), balls: S.balls.map(b => ({ ...b, hand: b.hand.slice() })) }; }
export function random(S) { S.rng = (S.rng + 0x6D2B79F5) | 0; let t = Math.imul(S.rng ^ (S.rng >>> 15), 1 | S.rng); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const draw = S => PRANKS[Math.floor(random(S) * PRANKS.length)];
const mark = new Float64Array(1), bits = new Uint32Array(mark.buffer);
export function checksum(S) {
  let h = S.rng ^ S.t; const add = v => { mark[0] = v; h = Math.imul(h ^ bits[0], 16777619) ^ bits[1]; h = (h << 7) | (h >>> 25); };
  for (const b of S.balls) { add(b.x); add(b.y); add(b.h); add(b.m); add(b.n); add(b.pts); add(b.hand.length); } add(S.turn); add(S.zones.length); add(S.duck);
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
export const active = b => b.m !== SUNK && b.m !== OUT;
export function canShoot(S, p) { const b = S.balls[p]; return !S.over && !!b && b.m === REST && b.n < MAX_STROKES && (S.opts.mode === 'scramble' || (S.turn === p && S.phase === 'aim')); }
export function canPlace(C, S, kind, x, y) {
  if (S.over) return false;
  if (kind === 'cork') return true;
  if (!C.near(x, y).f.some(f => inside(f.p, x, y, -0.05))) return false;
  if (kind !== 'jelly') return kind === 'whirl' || len(x - C.cup[0], y - C.cup[1]) > 0.9;
  return len(x - C.cup[0], y - C.cup[1]) > 1.1 && len(x - C.tee[0], y - C.tee[1]) > 1.1 && S.balls.every(b => b.m === WAIT || !active(b) || len(b.x - x, b.y - y) > 0.8);
}

// One player's action. Anything not allowed at this moment is ignored, on every phone alike.
export function act(C, S, a, ev) {
  const b = S.balls[a.p]; if (!b) return false;
  if (a.k === 'shot') {
    if (!canShoot(S, a.p)) return false;
    const v = len(a.x, a.y); if (!(v > 0.3)) return false;
    const q = v > MAX_SPEED ? MAX_SPEED / v : 1;
    b.vx = a.x * q; b.vy = a.y * q; b.vh = 0; b.m = MOVE; b.n++; b.own = 1; b.lx = b.x; b.ly = b.y; b.lh = b.h; b.at = S.t;
    if (b.mag === 1) b.mag = 2; if (b.hvy === 1) b.hvy = 2;
    S.phase = 'roll'; S.since = S.t;
    ev?.push({ k: 'shot', p: a.p, t: S.t, x: b.x, y: b.y, h: b.h, v: v * q });
    return true;
  }
  if (a.k === 'prank') {
    const i = b.hand.indexOf(a.kind);
    if (i < 0 || S.over) return false;
    if (ON_SELF[a.kind]) { if (!canShoot(S, a.p) || b.mag || b.hvy) return false; if (a.kind === 'magnet') b.mag = 1; else b.hvy = 1; }
    else if (!canPlace(C, S, a.kind, a.x, a.y)) return false;
    else if (a.kind === 'cork') S.cork = S.t + 4 * HZ;
    else S.zones.push({ kind: a.kind, x: a.x, y: a.y, t: S.t, p: a.p, n: 0, got: 0 });
    b.hand.splice(i, 1);
    ev?.push({ k: 'prank', p: a.p, t: S.t, kind: a.kind, x: a.x, y: a.y });
    return true;
  }
  return false;
}

const railAt = (r, s) => { let i = 1; while (i < r.at.length - 1 && r.at[i] < s) i++; const p = r.pts[i - 1], q = r.pts[i], L = r.at[i] - r.at[i - 1], u = (s - r.at[i - 1]) / L; return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, p[2] + (q[2] - p[2]) * u, (q[0] - p[0]) / L, (q[1] - p[1]) / L, (q[2] - p[2]) / L]; };
export const gateShut = (g, t) => { const step = TAU / g.sails, a = t * DT * g.w, m = a - Math.floor(a / step) * step; return m < g.shut || m > step - g.shut; };
export const sliderAt = (s, t) => { const a = t * DT * s.sp + s.ph; return [s.x + s.dx * sin(a), s.y + s.dy * sin(a), s.dx * s.sp * cos(a), s.dy * s.sp * cos(a)]; };

// A ghost is only solid some of the time.
export const ghostly = (s, t) => { const v = sin(t * DT * 1.5 + s.ph * 1.7) * 2.2 + 0.5; return v < 0 ? 0 : v > 1 ? 1 : v; };

export function ground(C, x, y, h) {
  let best = -1e9, f = null;
  for (const q of C.near(x, y).f) { const g = heightOn(q, x, y); if (g > best && g <= h + 0.3 && inside(q.p, x, y)) { best = g; f = q; } }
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
const stop = b => { b.vx = b.vy = b.vh = 0; b.m = REST; b.lx = b.x; b.ly = b.y; b.lh = b.h; b.own = 0; if (b.mag === 2) b.mag = 0; if (b.hvy === 2) b.hvy = 0; };

function points(C, S, b) {
  const d = b.n - C.par; let p = b.n === 1 ? 100 : d < 0 ? 70 : d === 0 ? 50 : d === 1 ? 35 : d === 2 ? 25 : 15;
  S.home++; if (S.opts.mode === 'scramble' && S.balls.length > 1) p += S.home === 1 ? 20 : S.home === 2 ? 10 : 0;
  return p;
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
  }
  for (const r of C.rotors) for (let a = 0; a < r.arms; a++) {
    const q = S.t * DT * r.w + a * TAU / r.arms, was = b.m, v = bounce(b, r.x, r.y, r.x + r.len * cos(q), r.y + r.len * sin(q), 0.12, 0.6, r);
    if (v) { if (was === REST) wake(b); if (v > 0.8) ev?.push({ k: 'wall', p: i, t: S.t, x: b.x, y: b.y, v }); }
  }
  for (const s of C.sliders) {
    const [x, y, vx, vy] = sliderAt(s, S.t); if (Math.abs(b.x - x) > s.w + 0.4 || Math.abs(b.y - y) > s.w + 0.4 || b.h > C.floorAt(x, y) + 0.9) continue;
    const w = s.w / 2 - 0.1, d = s.d / 2 - 0.1, mv = { vx, vy }, at = (i, j) => [x + s.rx * i + s.fx * j, y + s.ry * i + s.fy * j], P = [at(-w, -d), at(w, -d), at(w, d), at(-w, d)];
    if (s.look === 'ghost') { if (ghostly(s, S.t) < 0.5) continue; const i = (b.x - x) * s.rx + (b.y - y) * s.ry, j = (b.x - x) * s.fx + (b.y - y) * s.fy; if (Math.abs(i) < w && Math.abs(j) < d) continue; }        // it can appear around a ball
    for (let k = 0; k < 4; k++) { const p = P[k], q = P[(k + 1) % 4], v = bounce(b, p[0], p[1], q[0], q[1], 0.1, 0.6, mv); if (v) { wake(b); if (v > 0.8) ev?.push({ k: 'wall', p: i, t: S.t, x: b.x, y: b.y, v }); } }
  }
  for (const g of C.gates) if (gateShut(g, S.t)) { const v = bounce(b, g.a[0], g.a[1], g.b[0], g.b[1], 0.05, 0.6); if (v) { wake(b); if (v > 0.5) ev?.push({ k: 'wall', p: i, t: S.t, x: b.x, y: b.y, v }); } }

  let g = ground(C, b.x, b.y, b.h);
  if (b.m === REST) { if (g && !g[1].belt) return; wake(b); }

  b.x += b.vx * DT; b.y += b.vy * DT;
  g = ground(C, b.x, b.y, b.h);
  const next = b.h + b.vh * DT;
  if (!g || next > g[0] + 0.03) {            // in the air
    b.air = 1; b.vh -= G * DT; b.h = next;
    if (b.h < C.low - 1.4) {
      const pay = b.own; b.m = SPLASH; b.at = S.t + 100; b.vx = b.vy = b.vh = 0; if (pay && b.n < MAX_STROKES) b.n++;
      ev?.push({ k: 'splash', p: i, t: S.t, x: b.x, y: b.y, pay }); return;
    }
  } else {
    const [h, f] = g;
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
      // The cup
      const cx = C.cup[0] - b.x, cy = C.cup[1] - b.y, d = len(cx, cy), sp = len(b.vx, b.vy);
      if (S.t >= S.cork) {
        if (d < CUP && sp < (b.mag ? 11 : 6.8)) {
          b.m = SUNK; b.x = C.cup[0]; b.y = C.cup[1]; b.at = S.t; const p = points(C, S, b); b.pts += p; b.vx = b.vy = 0;
          ev?.push({ k: 'sunk', p: i, t: S.t, x: b.x, y: b.y, n: b.n, pts: p }); return;
        }
        if (d < CUP + 0.2 && sp >= 6.8 && S.t - b.kick > 40) { b.kick = S.t; ev?.push({ k: 'lip', p: i, t: S.t, x: b.x, y: b.y }); }
        const pull = b.mag === 2 && d < 2.6 ? 22 : d < 0.62 && sp < 3 ? 7 : 0;
        if (pull && d > 1e-6) { b.vx += cx / d * pull * DT; b.vy += cy / d * pull * DT; if (b.mag === 2) { b.vx *= 1 - 1.5 * DT; b.vy *= 1 - 1.5 * DT; } }
      } else if (d < CUP + R * 0.6) { const v = bounce(b, C.cup[0], C.cup[1], C.cup[0], C.cup[1], CUP * 0.5, 0.5); if (v > 0.5) ev?.push({ k: 'wall', p: i, t: S.t, x: b.x, y: b.y, v }); }
      if (len(b.vx, b.vy) < 0.07 && !f.belt && hill < a * tired && !S.zones.some(z => z.kind === 'whirl' && S.t < z.t + 276 && len(b.x - z.x, b.y - z.y) < ZONE.whirl)) { stop(b); }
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
    const v = bounce(b, q.ax, q.ay, q.bx, q.by, q.r, 0.76); if (v > 0.6) ev?.push({ k: 'wall', p: i, t: S.t, x: b.x, y: b.y, v });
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
  if (C.duck && !S.duck && len(b.x - C.duck[0], b.y - C.duck[1]) < 0.5 && Math.abs(b.h - C.duck[2]) < 1) { S.duck = 1; b.pts += 10; ev?.push({ k: 'duck', p: i, t: S.t, x: C.duck[0], y: C.duck[1] }); }
  for (let k = 0; k < C.boxes.length; k++) if (S.opts.pranks && !(S.taken & (1 << k)) && len(b.x - C.boxes[k][0], b.y - C.boxes[k][1]) < 0.55 && Math.abs(b.h - C.boxH[k]) < 1) {
    S.taken |= 1 << k; const kind = draw(S), full = b.hand.length >= HAND; if (!full) b.hand.push(kind);
    ev?.push({ k: 'box', p: i, t: S.t, i: k, x: C.boxes[k][0], y: C.boxes[k][1], kind: full ? null : kind });
  }
}
function caught(S, z, i, ev) {
  if (z.p === i || z.got & (1 << i)) return;
  z.got |= 1 << i; if (z.got !== 1 << i) return;                 // each prank scores once
  S.balls[z.p].pts += 10; ev?.push({ k: 'gotcha', p: z.p, q: i, t: S.t, x: z.x, y: z.y });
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
  a.vx -= k * mb * ux; a.vy -= k * mb * uy; b.vx += k * ma * ux; b.vy += k * ma * uy;
  if (rel > 0.8) {
    const [p, q, by] = sa >= sb ? [i, j, a] : [j, i, b];
    let pts = 0; if (by.own && !(by.hit & (1 << q))) { by.hit |= 1 << q; by.pts += 10; pts = 10; }
    ev?.push({ k: 'bump', p, q, t: S.t, x: a.x, y: a.y, v: rel, pts });
  }
}

export function step(C, S, ev) {
  if (S.over) { S.t++; return; }
  const n = S.balls.length;
  for (let i = 0; i < n; i++) moveBall(C, S, i, ev);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) knock(S, i, j, ev);
  if (S.zones.length) S.zones = S.zones.filter(z => !(z.kind === 'whirl' && S.t > z.t + 280) && z.n < 3);
  S.t++;
  for (let i = 0; i < n; i++) { const b = S.balls[i]; if (b.m === REST && b.n >= MAX_STROKES) { b.m = OUT; ev?.push({ k: 'pickup', p: i, t: S.t, x: b.x, y: b.y }); } }
  if (S.balls.every(b => !active(b))) { S.over = S.t; ev?.push({ k: 'over', t: S.t }); return; }
  if (S.opts.mode === 'scramble') {
    if (S.t > S.opts.limit * HZ) { for (const b of S.balls) if (active(b)) { b.m = OUT; } S.over = S.t; ev?.push({ k: 'over', t: S.t }); }
    return;
  }
  if (S.phase === 'roll' && S.t > S.since + 20 * HZ) for (const b of S.balls) if (b.m === MOVE && !b.air) stop(b);      // a spinner can keep a ball going
  const still = S.balls.every(b => b.m === REST || b.m === WAIT || !active(b));
  if (S.phase === 'roll' && still && S.t > S.since + 30) nextTurn(C, S, ev);
  else if (S.phase === 'aim') {
    const b = S.balls[S.turn];
    if (!active(b)) nextTurn(C, S, ev);
    else if (S.opts.limit && b.m === REST && S.t > S.since + S.opts.limit * HZ) { b.n++; ev?.push({ k: 'slow', p: S.turn, t: S.t }); if (b.n >= MAX_STROKES) b.m = OUT; nextTurn(C, S, ev); }
  }
}
function nextTurn(C, S, ev) {
  const n = S.balls.length;
  for (let k = 1; k <= n; k++) { const i = (S.turn + k) % n; if (active(S.balls[i])) { S.turn = i; if (S.balls[i].m === WAIT) tee(C, S, S.balls[i]); S.phase = 'aim'; S.since = S.t; ev?.push({ k: 'turn', p: i, t: S.t }); return; } }
  S.over = S.t; ev?.push({ k: 'over', t: S.t });
}
