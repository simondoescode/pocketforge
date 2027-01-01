// How the enemies think. Each one sees and hears for itself, remembers where you were last, and works with the others: some pin you down from
// cover while one comes round the side. There is no page and no three.js in here, so sources/popshot/brain.mjs can play whole fights without one.
import { rayBox } from './rules.js';

const R = (a = 0, b = 1) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), TAU = Math.PI * 2;
const turn = (a, b) => { const d = (b - a) % TAU; return d > Math.PI ? d - TAU : d < -Math.PI ? d + TAU : d; };
const CELL = .5, WIDE = .27, TALL = 1.8, STEP = .36;
/** What each level changes: how fast they notice and react, how well they shoot, how many may fire at once. */
export const LEVELS = [null,
  { name: 'Recruits', notice: .6, react: [.6, 1.05], aim: .2, dmg: 7, guns: 1, peek: [1.1, 2], hide: [1.2, 2.6], flank: .2, run: 3, pay: 1 },
  { name: 'Soldiers', notice: 1, react: [.38, .7], aim: .29, dmg: 10, guns: 2, peek: [1.3, 2.5], hide: [.7, 1.7], flank: .45, run: 3.5, pay: 1.25 },
  { name: 'Veterans', notice: 1.7, react: [.22, .42], aim: .38, dmg: 13, guns: 3, peek: [1.5, 2.8], hide: [.4, 1.1], flank: .65, run: 3.9, pay: 1.5 }];

/* ---------- where they can walk ---------- */
/** Every half-metre spot someone could stand on and reach from the start, on any floor, with its neighbours. */
export function chart(hall, blocks, start) {
  const nx = Math.round((hall.x1 - hall.x0) / CELL), nz = Math.round((hall.z1 - hall.z0) / CELL), at = Array.from({ length: nx * nz }, () => []), all = [];
  const free = (x, y, z) => !blocks.some(b => b.min[0] < x + WIDE && b.max[0] > x - WIDE && b.min[2] < z + WIDE && b.max[2] > z - WIDE && b.min[1] < y + TALL && b.max[1] > y + STEP);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = hall.x0 + (i + .5) * CELL, z = hall.z0 + (j + .5) * CELL, tops = new Set([0]);
    for (const b of blocks) if (b.max[1] > .005 && b.max[1] < hall.h - TALL && b.min[0] <= x && b.max[0] >= x && b.min[2] <= z && b.max[2] >= z) tops.add(b.max[1]);
    let last = -9; for (const y of [...tops].sort((a, b) => b - a)) { if (Math.abs(last - y) < .06 || !free(x, y, z)) continue; last = y; const n = { i: all.length, x, y, z, to: [], g: 0, f: 0, from: null, run: 0, wall: 0 }; all.push(n); at[j * nx + i].push(n); }
  }
  for (const n of all) { const i = Math.floor((n.x - hall.x0) / CELL), j = Math.floor((n.z - hall.z0) / CELL); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { if (!a && !b || i + a < 0 || j + b < 0 || i + a >= nx || j + b >= nz) continue; const m = at[(j + b) * nx + i + a].find(m => Math.abs(m.y - n.y) < STEP); if (!m) { n.wall++; continue; } if (a && b && !(at[j * nx + i + a].some(q => Math.abs(q.y - n.y) < STEP) && at[(j + b) * nx + i].some(q => Math.abs(q.y - n.y) < STEP))) continue; n.to.push(m); } }
  const near = (x, y, z) => { let best = null, far = 9e9; const ci = Math.floor((x - hall.x0) / CELL), cj = Math.floor((z - hall.z0) / CELL); for (let r = 0; r < 7; r++) { for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) { if (i < 0 || j < 0 || i >= nx || j >= nz || Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r) continue; for (const n of at[j * nx + i]) { if (map.spots && !n.ok) continue; const d = Math.hypot(n.x - x, n.z - z) + Math.abs(n.y - y) * 2; if (d < far) { far = d; best = n; } } } if (best && r > 0 && far < 1.5) break; } return best; };
  const map = { nx, nz, all, near, spots: null, edge: null, stamp: 0 };
  // Crate tops and the like can't be walked to, so they are dropped.
  const first = near(start[0], 0, start[1]), queue = [first]; first.ok = true; while (queue.length) for (const m of queue.pop().to) if (!m.ok) { m.ok = true; queue.push(m); }
  map.spots = all.filter(n => n.ok); map.edge = map.spots.filter(n => n.wall);
  map.here = (x, y, z) => { const i = Math.floor((x - hall.x0) / CELL), j = Math.floor((z - hall.z0) / CELL); return i < 0 || j < 0 || i >= nx || j >= nz ? null : at[j * nx + i].find(n => n.ok && Math.abs(n.y - y) < .5) || null; };
  return map;
}
/** The best way from a to b. dear(n) makes some spots cost more, such as those in plain view. */
function route(map, a, b, dear) {
  const run = ++map.stamp, heap = []; const push = n => { let i = heap.length; heap.push(n); while (i) { const p = (i - 1) >> 1; if (heap[p].f <= n.f) break; heap[i] = heap[p]; i = p; } heap[i] = n; }, pop = () => { const t = heap[0], n = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++; if (heap[c].f >= n.f) break; heap[i] = heap[c]; i = c; } heap[i] = n; } return t; };
  const far = n => Math.hypot(n.x - b.x, n.z - b.z); a.run = run; a.g = 0; a.f = far(a); a.from = null; a.shut = false; push(a);
  while (heap.length) { const n = pop(); if (n === b) { const way = []; for (let q = b; q; q = q.from) way.push(q); way.len = b.g; return way.reverse(); } if (n.shut) continue; n.shut = true;
    for (const m of n.to) { if (m.run !== run) { m.run = run; m.g = 9e9; m.shut = false; } if (m.shut) continue; const g = n.g + Math.hypot(m.x - n.x, m.z - n.z) * (1 + (m.wall ? .25 : 0) + (dear ? dear(m) : 0)); if (g < m.g) { m.g = g; m.f = g + far(m); m.from = n; push(m); } } }
  return null;
}

/* ---------- the squad ---------- */
export function makeSquad() {
  let map, blocks, hall, level = LEVELS[2], team = [], clock = 0, me, env, dark = false;
  const see = (a, b) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); if (l < .05) return true; d[0] /= l; d[1] /= l; d[2] /= l; for (const k of blocks) { const h = rayBox(a, d, k, l - .05); if (h) return false; } return true; };
  const eye = (n, h) => [n.x, n.y + h, n.z], dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const fresh = q => ({ q, mode: 'patrol', plan: null, way: null, goal: null, k: 0, aware: 0, sees: false, lost: 99, lp: null, ammo: 24, reload: 0, react: 0, burst: 0, next: 0, on: 0, timer: 0, peeks: 0, cover: null, role: null, stress: 0, senseIn: R(0, .12), thinkIn: R(0, .2), vx: 0, vz: 0, face: q.yaw || 0, look: null, quiet: R(0, 6), stuck: 0, search: 0, heard: 0, peekT: 0 });
  /** Straight across the floor from one spot to another without leaving it. */
  const open = (a, b) => { const l = dist(a, b), n = Math.ceil(l / .2); let y = a.y; for (let i = 1; i <= n; i++) { const t = i / n, h = map.here(a.x + (b.x - a.x) * t, y, a.z + (b.z - a.z) * t); if (!h || Math.abs(h.y - y) > STEP) return false; y = h.y; } return true; };
  const taken = (m, n, r = 1.3) => team.some(o => o !== m && !o.q.dead && (o.goal && dist(o.goal, n) < r || dist(o.q.p, n) < r * .8));
  const go = (m, n, dear) => { const a = map.near(m.q.p.x, m.q.p.y, m.q.p.z); if (!a || !n) return false; const w = route(map, a, n, dear); if (!w) return false; m.way = w; m.k = Math.min(1, w.length - 1); m.goal = n; m.stuck = 0; return true; };
  const halt = m => { m.way = null; };
  const wander = m => { for (let i = 0; i < 14; i++) { const n = map.spots[Math.floor(R(0, map.spots.length))], d = dist(n, me); if (n.wall > 2 || taken(m, n, 2) || d > 13 && i < 10 || d < 5) continue; if (go(m, n)) return; } };
  const front = n => { const x = n.x - me.x, z = n.z - me.z, l = Math.hypot(x, z) || 1; return (x * me.fx + z * me.fz) / l; };
  /** A spot where they can't be hit crouching, but need only stand or lean out to shoot. */
  function shelter(m, role) {
    const t = m.lp, T = [t.x, t.y + 1.55, t.z], p = m.q.p, good = []; let best = null, top = -9e9; const reach = role === 'flank' ? 17 : 10;
    for (let i = 0; i < 90 && good.length < 26; i++) { const n = map.edge[Math.floor(R(0, map.edge.length))], d = dist(n, t); if (dist(n, p) < reach && d > 4 && d < 24 && !good.includes(n) && !taken(m, n)) good.push(n); }
    for (const n of good) {
      if (see(T, eye(n, .55)) || see(T, eye(n, .95))) continue; const stand = see(T, eye(n, 1.55)); let side = null; if (!stand) { for (const o of n.to) if (see(T, eye(o, 1.45)) && !taken(m, o, .7)) { side = o; break; } if (!side) continue; }
      const d = dist(n, t), want = role === 'back' ? 17 : role === 'push' ? 6 : 10.5; let s = -Math.abs(d - want) * .55 - dist(n, p) * .5 + R(0, 2); if (role === 'flank') s += (1 - front(n)) * 6; for (const o of team) if (o !== m && !o.q.dead && o.goal) s -= Math.max(0, 3.5 - dist(o.goal, n)) * .8; if (s > top) { top = s; best = { n, side, stand }; }
    }
    return best;
  }
  const spot = (m, x, y, z, sure) => { m.lp = { x, y, z }; if (sure) { m.lost = 0; if (m.mode !== 'fight') { m.mode = 'fight'; m.plan = null; m.thinkIn = 0; m.react = Math.max(m.react, R(...level.react)); } } };
  /** Word gets round, after a moment and not too exactly. */
  const shout = m => { if (clock - (m.told || -9) < 2.5) return; m.told = clock; env.say?.(m.q, 'seen'); for (const o of team) if (o !== m && !o.q.dead && dist(o.q.p, m.q.p) < 16) o.news = { t: clock + R(.5, 1.2), x: m.lp.x + R(-1, 1), y: m.lp.y, z: m.lp.z + R(-1, 1) }; };
  const firing = m => team.filter(o => o !== m && !o.q.dead && (o.plan === 'peek' || o.plan === 'open')).length;

  function sense(m, dt) {
    const q = m.q, d = Math.hypot(me.x - q.p.x, me.z - q.p.z), E = [q.p.x, q.p.y + 1.62 - (q.crouch || 0), q.p.z]; let on = false;
    if (!me.dead) { const off = Math.abs(turn(q.yaw, Math.atan2(-(me.x - q.p.x), -(me.z - q.p.z)))), view = m.mode === 'fight' ? 1.5 : 1.15; if ((off < view || d < 1.6) && d < (dark ? 3.5 : 42)) on = see(E, [me.x, me.eye, me.z]) || see(E, [me.x, me.y + .9, me.z]); }
    m.sees = on;
    if (on) { const calm = m.mode === 'patrol' ? 1 : 2.6; m.aware = Math.min(1.5, m.aware + dt * level.notice * calm * clamp(3.4 - d * .09, .7, 3.4) * (me.crouch ? .65 : 1)); if (m.aware >= 1) { const was = m.mode; spot(m, me.x, me.y, me.z, true); if (was !== 'fight' || m.lost > 3) shout(m); } else if (m.aware > .45 && m.mode === 'patrol') { m.look = { x: me.x, z: me.z, t: 1 }; } }
    else m.aware = Math.max(m.mode === 'fight' ? .6 : 0, m.aware - dt * .3);
    if (m.news && clock > m.news.t) { const n = m.news; m.news = null; if (m.mode !== 'fight' || m.lost > 1) { spot(m, n.x, n.y, n.z, false); m.lost = Math.min(m.lost, 1); if (m.mode !== 'fight') { m.mode = 'fight'; m.plan = null; m.thinkIn = 0; m.react = R(...level.react); } } }
  }
  function think(m) {
    const q = m.q, moving = !!m.way;
    if (m.mode === 'patrol') { if (!moving) { if (m.timer <= 0) { wander(m); m.timer = R(.8, 2.6); } } return; }
    if (m.mode === 'check') {
      if (moving) return; if (m.timer > 0) return; if (m.search-- > 0) { const near = map.spots.filter(n => dist(n, m.lp) < 7 && dist(n, q.p) > 2 && !taken(m, n, 2)); if (near.length && go(m, near[Math.floor(R(0, near.length))])) { m.timer = R(.6, 1.4); return; } } m.mode = 'patrol'; m.plan = null; m.aware = 0; m.timer = R(.3, 1); return;
    }
    // In a fight
    const hp = q.hp / (q.max || 100), d = dist(q.p, m.lp), low = m.ammo <= 0 || m.ammo < 7 && !m.sees;
    if (m.plan === 'move') { if (moving) return; if (m.cover && dist(q.p, m.cover.n) < .5) { m.plan = 'hide'; m.timer = R(...level.hide) * .6; } else m.plan = null; }
    if (m.plan === 'hide') {
      if (low && !m.reload) { m.reload = R(1.9, 2.4); env.say?.(q, 'reload'); m.timer = Math.max(m.timer, m.reload + .2); } if (m.timer > 0 || m.reload) return;
      // Someone who can see into this corner makes it no use.
      if (see([m.lp.x, m.lp.y + 1.55, m.lp.z], [q.p.x, q.p.y + .9, q.p.z]) && m.lost < 1.5) { m.plan = null; }
      else if (m.peeks <= 0 || m.lost > 5) { m.plan = null; if (m.lost > 5) { const first = !team.some(o => o !== m && !o.q.dead && o.mode === 'check'); if (first || m.lost > 9) { m.mode = 'check'; m.search = 3; m.timer = .4; go(m, map.near(m.lp.x, m.lp.y, m.lp.z)); return; } m.timer = R(.8, 1.6); m.plan = 'hide'; return; } }
      else if (firing(m) < level.guns && !me.dead) { m.plan = 'peek'; m.peeks--; m.timer = R(...level.peek); m.peekT = 0; m.on = 0; m.react = Math.max(m.react, R(...level.react) * .6); if (m.cover.side) { m.way = [map.near(q.p.x, q.p.y, q.p.z), m.cover.side]; m.k = 1; m.goal = m.cover.side; } return; } else { m.timer = R(.2, .5); return; }
    }
    if (m.plan === 'peek') {
      if (m.timer > 0 && m.stress < 1 && m.ammo > 0 && !(m.peekT > 1.1 && m.lost > 1)) return;
      m.plan = 'hide'; m.timer = R(...level.hide) + m.stress * .6; m.goal = m.cover.n; if (m.cover.side) { m.way = [m.cover.side, m.cover.n]; m.k = 1; } return;
    }
    if (m.plan === 'open' && m.timer > 0 && m.ammo > 0) { if (!moving) { const a = map.near(q.p.x, q.p.y, q.p.z); let n = a; for (let i = 0; i < 3; i++) n = n.to[Math.floor(R(0, n.to.length))] || n; if (!taken(m, n, .8)) go(m, n); } return; }
    const flanks = team.some(o => o !== m && !o.q.dead && o.role === 'flank'), others = team.filter(o => o !== m && !o.q.dead).length;
    m.role = hp < .45 && others && d < 14 ? 'back' : !flanks && others && Math.random() < level.flank ? 'flank' : m.lost > 3 || Math.random() < .3 ? 'push' : 'pin';
    const c = shelter(m, m.role); m.peeks = Math.floor(R(1, 3.9));
    if (c && go(m, c.n, m.role === 'flank' ? n => Math.max(0, front(n) - .2) * 2.2 : m.role === 'back' ? null : n => Math.max(0, front(n) - .8) * .7)) { m.cover = c; m.plan = 'move'; }
    else if (low) { m.reload ||= R(1.9, 2.4); m.plan = 'open'; m.timer = 2.4; } else if (m.lost > 2.5) { m.mode = 'check'; m.search = 3; m.timer = .3; go(m, map.near(m.lp.x, m.lp.y, m.lp.z)); } else { m.plan = 'open'; m.timer = R(1.2, 2.4); }
  }
  function walk(m, dt) {
    const q = m.q, fight = m.mode === 'fight', hurtSlow = q.flinch > .3 ? .5 : 1; let wx = 0, wz = 0;
    if (m.way) {
      // Cut corners: head for the furthest spot on the way that can be reached in a straight line.
      const w = m.way; if (m.k < w.length - 1 && (m.cut = (m.cut || 0) - dt) <= 0) { m.cut = .12; for (let i = Math.min(w.length - 1, m.k + 7); i > m.k; i--) if (open(q.p, w[i])) { m.k = i; break; } }
      const t = w[m.k], dx = t.x - q.p.x, dz = t.z - q.p.z, l = Math.hypot(dx, dz), last = m.k >= w.length - 1; if (l < (last ? .1 : .3)) { if (last) { halt(m); if (m.mode === 'check') m.timer = R(1, 2); } else m.k++; }
      if (m.way) { const v = (m.plan === 'peek' || m.plan === 'hide' ? 2.2 : m.plan === 'open' ? 2 : fight ? level.run : m.mode === 'check' ? 2.3 : 1.35) * hurtSlow * (last ? clamp(l * 4, .35, 1) : 1); wx = dx / (l || 1) * v; wz = dz / (l || 1) * v; }
    }
    for (const o of team) if (o !== m && !o.q.dead) { const dx = q.p.x - o.q.p.x, dz = q.p.z - o.q.p.z, l = Math.hypot(dx, dz); if (l < .75 && l > .001 && Math.abs(q.p.y - o.q.p.y) < 1) { const f = (.75 - l) * 3; wx += dx / l * f; wz += dz / l * f; } }
    const a = 1 - Math.exp(-dt * 9); m.vx += (wx - m.vx) * a; m.vz += (wz - m.vz) * a; const X = q.p.x + m.vx * dt, Z = q.p.z + m.vz * dt, from = { x: q.p.x, z: q.p.z };
    const ok = (x, z) => map.here(x, q.p.y, z); if (ok(X, Z)) { q.p.x = X; q.p.z = Z; } else if (ok(X, q.p.z)) q.p.x = X; else if (ok(q.p.x, Z)) q.p.z = Z; else if (!ok(q.p.x, q.p.z)) { const n = map.near(q.p.x, q.p.y, q.p.z); if (n) { const l = dist(n, q.p) || 1, s = Math.min(l, dt * 2); q.p.x += (n.x - q.p.x) / l * s; q.p.z += (n.z - q.p.z) / l * s; } }
    const n = map.here(q.p.x, q.p.y, q.p.z); if (n) q.p.y += (n.y - q.p.y) * (1 - Math.exp(-dt * 14));
    if (m.way) { m.stuck = Math.hypot(q.p.x - from.x, q.p.z - from.z) < dt * .25 ? m.stuck + dt : 0; if (m.stuck > .8) { halt(m); m.stuck = 0; if (fight) m.plan = null; } }
    // Down behind cover, up to look over it. Anyone under fire in the open ducks as well.
    const duck = fight && (m.plan === 'hide' && !m.way || m.reload > 0 && !m.way) ? .5 : m.stress > .8 && !m.way ? .4 : 0; q.crouch = (q.crouch || 0) + (duck - (q.crouch || 0)) * (1 - Math.exp(-dt * 8));
  }
  function aim(m, dt) {
    const q = m.q, fight = m.mode === 'fight', speed = Math.hypot(m.vx, m.vz); let want = m.face, rate = 3.2, at = m.lp;
    if (fight && at) { want = Math.atan2(-(at.x - q.p.x), -(at.z - q.p.z)); rate = 7; if (m.plan === 'move' && m.lost > 1.5 && speed > 1) want = Math.atan2(-m.vx, -m.vz); }
    else if (m.look && m.look.t > 0) { m.look.t -= dt; want = Math.atan2(-(m.look.x - q.p.x), -(m.look.z - q.p.z)); rate = 4; }
    else if (speed > .5) want = Math.atan2(-m.vx, -m.vz) + Math.sin(clock * 1.3 + m.quiet) * (m.mode === 'check' ? .5 : .28);
    else { want = m.face + Math.sin(clock * .9 + m.quiet) * .9; }
    if (speed > .5 || fight) m.face = want; const t = turn(q.yaw, want); q.yaw += clamp(t, -rate * dt, rate * dt) * (Math.abs(t) < .2 ? .6 : 1); m.off = Math.abs(turn(q.yaw, want));
    const c = Math.cos(q.yaw), s = Math.sin(q.yaw); q.v = m.vx * c - m.vz * s; q.vf = -(m.vx * s + m.vz * c); q.ready = fight || m.mode === 'check' ? 1 : 0;
    const up = fight && at && m.plan !== 'hide' ? Math.atan2(me.eye - .15 - (q.p.y + 1.42 - (q.crouch || 0)), Math.max(1, dist(q.p, me))) : 0; q.pitch = (q.pitch || 0) + (clamp(up, -.7, .7) - (q.pitch || 0)) * (1 - Math.exp(-dt * 8));
  }
  function shoot(m, dt) {
    const q = m.q; if (m.reload > 0) { m.reload -= dt; if (m.reload <= 0) { m.reload = 0; m.ammo = 24; } return; } m.next -= dt; if (!m.sees || m.mode !== 'fight' || me.dead) { m.on = Math.max(0, m.on - dt * 2); return; }
    const d = dist(q.p, me), run = m.plan === 'move', may = m.plan === 'peek' || m.plan === 'open' || run && d < 9 && firing(m) < level.guns; if (!may || m.ammo <= 0 || q.flinch > .55) return; m.react -= dt; if (m.react > 0 || m.off > .16) return; m.on += dt;
    if (m.next > 0) return; if (!m.burst) m.burst = Math.floor(R(2, d < 9 ? 6 : 4.5)); m.burst--; m.ammo--; m.next = m.burst ? .098 : R(.35, .85) + d * .012;
    const from = q.at(.085, 1.43 - (q.crouch || 0), -.74), clear = see(from, [me.x, me.eye - .1, me.z]), p = level.aim * clamp(1.15 - d * .024, .3, 1.1) * (1 - .4 * Math.min(1, me.speed / 4.5)) * (me.crouch ? .82 : 1) * Math.min(1, .3 + m.on * .8) * (run ? .5 : 1) * (1 - Math.min(.5, m.stress * .4)) * (dark ? .3 : 1);
    env.shoot(q, clear && Math.random() < p ? level.dmg : 0, from, clear);
  }
  return {
    get minds() { return team; }, get map() { return map; }, get level() { return level; },
    enter(h, b, start) { hall = h; blocks = b; map = chart(h, b, start); team = []; },
    setLevel(n) { level = LEVELS[n] || LEVELS[2]; },
    /** Somewhere out of your sight, not too near you or each other. */
    spawn(q, at, list, hp) {
      let best = null, top = -9e9; const T = [at.x, at.y + 1.55, at.z]; for (let i = 0; i < 26; i++) { const n = map.spots[Math.floor(R(0, map.spots.length))], d = dist(n, at); if (d < 8 || n.wall > 4) continue; let s = -Math.abs(d - 15) * .5 + R(0, 3); if (see(T, eye(n, 1.5)) || see(T, eye(n, .9))) s -= 14; for (const o of list) if (o !== q && !o.dead) s -= Math.max(0, 5 - dist(o.p, n)) * 2; if (s > top) { top = s; best = n; } }
      best ||= map.spots[map.spots.length >> 1]; q.reset(best.x, best.y, best.z, hp); q.crouch = 0; q.yaw = R(0, TAU); team = team.filter(m => m.q !== q); const m = fresh(q); m.timer = R(0, .6); team.push(m); q.mind = m;
    },
    /** me: { x, y, z, eye, fx, fz, speed, crouch, dead }; e: { dark, shoot(q, damage, from, clear), say(q, what) }. */
    update(dt, you, e) {
      me = you; env = e; dark = e.dark; clock += dt; team = team.filter(m => m.q.mind === m);
      for (const m of team) { if (m.q.dead) { m.goal = m.way = null; m.plan = null; continue; } m.timer -= dt; m.lost += dt; m.peekT += dt; m.stress = Math.max(0, m.stress - dt * .7); if ((m.senseIn -= dt) <= 0) { sense(m, .1); m.senseIn = .1; } else if (m.sees && m.mode === 'fight') m.lp = { x: me.x, y: me.y, z: me.z }; if (m.sees && m.mode === 'fight') m.lost = 0; if (me.dead) { if (m.mode === 'fight' && m.lost > 1) { m.mode = 'patrol'; m.plan = null; m.aware = 0; m.way = null; m.timer = R(.5, 1.5); } } if ((m.thinkIn -= dt) <= 0) { m.thinkIn = R(.1, .2); think(m); } walk(m, dt); aim(m, dt); shoot(m, dt); }
    },
    /** A noise you made, and how far it carries. */
    noise(x, y, z, far) { if (me) for (const m of team) { if (m.q.dead || clock - m.heard < .4) continue; const d = Math.hypot(m.q.p.x - x, m.q.p.z - z); if (d > far) continue; m.heard = clock; const w = d * .12; if (m.mode === 'fight') { if (m.lost > 1) { m.lp = { x: x + R(-w, w), y, z: z + R(-w, w) }; m.lost = Math.min(m.lost, 2); } continue; } m.lp = { x: x + R(-w, w), y, z: z + R(-w, w) }; m.look = { x, z, t: 1.2 }; m.mode = 'check'; m.search = 2; m.timer = R(.2, .7); m.aware = Math.max(m.aware, .5); m.way = null; const n = map.near(m.lp.x, y, m.lp.z); if (n) go(m, n); } },
    /** A shot went this way, for t metres. Those it only just missed keep their heads down. */
    passed(o, d, t) { for (const m of team) { const q = m.q; if (q.dead) continue; const x = q.p.x - o[0], y = q.p.y + 1.2 - o[1], z = q.p.z - o[2], k = x * d[0] + y * d[1] + z * d[2]; if (k < 1 || k > t + .6) continue; if (Math.hypot(x - d[0] * k, y - d[1] * k, z - d[2] * k) < 1) m.stress = Math.min(1.6, m.stress + .28); } },
    /** Being hit tells them roughly where from. */
    hurt(q) { const m = q.mind; if (!m || !me) return; m.stress = Math.min(1.6, m.stress + .45); const far = dist(q.p, me) * .06; if (!m.sees || !m.lp) { m.lp = { x: me.x + R(-far, far), y: me.y, z: me.z + R(-far, far) }; m.lost = Math.min(m.lost, .8); } if (m.mode !== 'fight') { m.mode = 'fight'; m.plan = null; m.thinkIn = .05; m.react = R(...level.react); m.aware = 1; shout(m); } },
  };
}
