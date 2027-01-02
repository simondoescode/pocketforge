// What only one place does, and the big moment that ends each place. Rules only, like sim.js: nothing in here draws or makes a sound.
// `S` is the drive. In a race everything here must come out the same on both phones, so moving things only go by the shared clock, S.t.
import { LANES, LONG } from './road.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), fract = v => v - Math.floor(v);
export const ZONE = 1000, BOSSES = ['truck', 'balls', 'chopper'];
export const bossOf = n => BOSSES[(n + Math.floor(n / 9)) % 3];
// `zone`: something you drive through rather than into.
export const TRICKY = {
  devil: { l: 4.5, w: 4.5, h: 9, zone: 1 }, tree: { l: 2, w: 6.8, h: 1.5, hard: 1, fixed: 1, points: 1 }, floor: { l: 66, w: 0, h: 0, zone: 1 }, tile: { l: 7, w: 3.4, h: 0, zone: 1 }, wave: { l: 30, w: 14, h: 0, zone: 1 }, ice: { l: 50, w: 14, h: 0, zone: 1 }, vent: { l: 3.4, w: 3, h: 5, zone: 1 },
  puddle: { l: 9, w: 3.2, h: 0, zone: 1 }, drift: { l: 50, w: 14, h: 0, zone: 1 }, toffee: { l: 22, w: 14, h: 0, zone: 1 }, jelly: { l: 4.4, w: 3.3, h: 0, zone: 1 },
  fork: { l: 1, w: 0, h: 0, zone: 1 }, worksign: { l: 1, w: 0, h: 0, zone: 1 }, worksend: { l: 1, w: 0, h: 0, zone: 1 }, arrow: { l: 1.2, w: 4.6, h: 3.4, hard: 1, fixed: 1, points: 2 }, heap: { l: 5, w: 3.1, h: 1.7, hard: 1, fixed: 1, points: 1 }, loo: { l: 1.5, w: 1.5, h: 2.6, hard: 1, fixed: 1, points: 3 },
  digger: { l: 5.4, w: 4, h: 3.4, hard: 1, fixed: 1, points: 4 }, bucket: { l: 1.9, w: 2.3, h: 2.2, hard: 1, fixed: 1 },
  trap: { l: 3, w: 40, h: 0, zone: 1 }, giant: { l: 9.5, w: 5.2, h: 5, hard: 1, zone: 1, points: 3 }, ball: { l: 3.4, w: 3.2, h: 3.4, hard: 1, fixed: 1, points: 2 },
};
// How far a wave has come over the road (0 to 1), and how far a lava vent is through its cycle (it bursts from 0.68 on).
export const surge = (t, q) => Math.max(0, Math.sin(t * 1.25 + q.swing)) * 0.74, puffing = (t, q) => fract(t * 0.4 + q.swing), HOT = 0.68;
export const fallen = ds => clamp((125 - ds) / 48, 0, 1) ** 2;              // a pine coming down as you get near

// Each puts its trick on the road at s and says how much road it used.
export const TRICKS = {
  // Deep puddles from lane to lane, with buses in the way.
  london(S, s) { let l = 1 + Math.floor(S.R() * 2); for (let i = 0; i < 5; i++) { S.add('puddle', s + i * 21, LANES[l]); S.row(s + i * 21 - 3, LANES[l], 2); const [a] = S.lanes().filter(k => k !== l); if (!S.laying && i % 2 === 0) S.add('bus', s + i * 21 + 9, LANES[a], { look: Math.floor(S.R() * 1000) }); l = clamp(l + (S.R() < 0.5 ? -1 : 1), 0, 3); } return 125; },
  // The next tight bend is one to drift round: hold the inside and the coins keep coming.
  tokyo(S, s) {
    let from = -1; for (let a = 0; a < 110 && from < 0; a += 4) { const q = S.road.sample(Math.round((s + a) / 2)); if (!q.tag && Math.abs(q.k) > 0.0062) from = s + a; } if (from < 0) { S.lastTrick = s - 270; S.row(s, LANES[1], 8); return 40; }
    const side = Math.sign(S.road.sample(Math.round(from / 2)).k); let to = from; while (to < from + 72) { const q = S.road.sample(Math.round((to + 4) / 2)); if (q.tag || q.k * side < 0.005) break; to += 4; }
    S.add('drift', (from + to) / 2, side * 3.4, { side, l: Math.max(20, to - from) }); return to - s + 24;
  },
  // Bounce off the jelly to clear the toffee.
  candy(S, s) { for (const at of S.easy ? [0] : [0, 78]) { const [a, b] = S.lanes(); for (const l of [a, b]) { S.add('jelly', s + at, LANES[l]); S.row(s + at + 6, LANES[l], 7, i => 1.4 + 3.6 * Math.sin((i + 0.7) / 7.4 * Math.PI)); } S.add('toffee', s + at + 18, 0); } return S.easy ? 72 : 150; },
  canyon(S, s) { S.add('devil', s, 0, { swing: S.R() * 6.3 }); S.row(s + 8, 0, 11, i => 1.2 + 3.4 * Math.sin((i + 0.5) / 11 * Math.PI)); return 105; },
  alpine(S, s) { let side = S.R() < 0.5 ? -1 : 1; for (const at of S.easy ? [0] : [0, 62]) { S.add('tree', s + at, side * 3.4, { side }); S.row(s + at - 8, -side * 3.4, 5); side = -side; } return S.easy ? 55 : 115; },
  city(S, s) { S.add('floor', s + 33, 0); let l = 1 + Math.floor(S.R() * 2); for (let i = 0; i < 8; i++) { S.add('tile', s + 4.5 + i * 8, LANES[l], { no: i }); l = clamp(l + (S.R() < 0.5 ? -1 : 1), 0, 3); } return 90; },
  beach(S, s) { const side = S.R() < 0.5 ? -1 : 1; S.add('wave', s + 15, 0, { side, swing: S.R() * 6.3 }); S.row(s, -side * 5.1, 7); return 60; },
  snow(S, s) { S.add('ice', s + 25, 0); const k = S.R() < 0.5 ? 1 : -1; S.row(s + 6, 0, 10, null, i => k * Math.sin(i * 0.62) * 3.6); return 85; },
  inferno(S, s) { for (let i = 0; i < 3; i++) { const [free, a, b] = S.lanes(); for (const l of S.easy ? [a] : [a, b]) S.add('vent', s + i * 28, LANES[l], { swing: S.R() }); if (i === 1) S.row(s + 20, LANES[free], 5); } return 100; },
};
// London's bridge. The road is empty for it, apart from coins up the leaf, through the air and down again.
export function drawbridge(S, s) { const q = S.road.sets.find(q => q.kind === 'tower' && q.end > s); if (!q) return 36; const X = LANES[1 + Math.floor(S.R() * 2)]; if (s < q.lip - 40) S.row(s, X, Math.floor((q.lip - 38 - s) / 4)); for (const k of [-1, 1]) S.row(q.lip + 3, X + k * 1.7, 9, i => { const t = (3 + i * 4) / 44; return Math.max(0, 12 * t - 10 * t * t); }); S.row(q.land + 24, X, 6); return Math.max(36, q.end - s + 6); }
// Over the edge you go, always fast enough to reach the other side.
export function gap(S, from) {
  const q = S.road.sets.find(q => q.lip && S.s > q.lip - 30 && S.s < q.land); if (!q) return; if (S.v < 27) S.v = Math.min(27, S.v + 1.2);
  if (from < q.lip && S.s >= q.lip) { S.vh = Math.max(S.vh, 12, 10 * (q.land - q.lip + 6) / S.v); S.h = Math.max(S.h, 0.1); S.say('leap', { s: S.s }); S.leaping = 1; } else if (S.s > q.lip && S.h < 0.4 && S.vh < 4) S.vh = 7;
}
// A speed camera over the road. It pays a coin for every 2 mph over its limit, so the nitro is worth saving for it, and a speed pad lies just before it.
// The limit is what you can do easily in your gear, and is settled while the sign is still too far off to read.
export const MPH = 2.237, limitOf = S => Math.max(30, Math.floor(S.cruising * MPH * 0.082) * 10);
export function trap(S, s) { const [free, a] = S.lanes(); S.lastTrap = s; S.traffic(s, LANES[a]); S.row(s + 14, LANES[free], 6); S.add('pad', s + 46, LANES[free]); S.add('trap', s + 92, 0, { limit: limitOf(S) }); return 118; }
function snap(S, t) { t.hit = 1; const mph = Math.round(S.v * MPH), over = mph - t.limit; if (over <= 0) return S.say('slow', { limit: t.limit }); const pay = Math.max(2, Math.ceil(over / 2)); S.coins += pay; S.snaps++; S.say('snap', { mph, limit: t.limit, pay, s: t.s }); }
// The road forks: a sign over it with a place on each half, and cones down the middle. Whichever side of the road you are on as you pass under it is where you go.
export const forkFits = (S, s) => { for (let d = -20; d <= 90; d += 10) if (S.road.tag(s + d)) return false; return true; };
export function fork(S, s) {
  const n = Math.floor(s / LONG) + 1, { a, b, m } = S.road.trip.fork(n), flip = S.R() < 0.5; S.forked = n; for (let i = 0; i < 8; i++) S.add('cone', s + 34 + i * 6, 0); for (const k of [-1, 1]) S.row(s + 42, k * 3.4, 6);
  S.add('fork', s + 82, 0, { n, m, left: flip ? b : a, right: flip ? a : b, other: flip ? -1 : 1 }); return 96;
}
// Roadworks. Signs, then cones that shut two lanes and squeeze you into one, then a digger reaching over the two lanes that are open again.
// The cones are soft: go through them if you like, but what they fence off is not, and there are coins for leaving every one standing.
export const SITE = 214, siteFits = (S, s) => { S.road.reach(s + SITE + 20); for (let d = 0; d <= SITE; d += 10) if (S.road.tag(s + d)) return false; return true; };
export function roadworks(S, s) {
  const side = S.R() < 0.5 ? -1 : 1, outer = S.R() < 0.5, lane = -side * (outer ? 5.1 : 1.7), shut = -side * (outer ? 1.7 : 5.1), dig = S.R() < 0.5, at = -side * (dig ? 1.7 : 5.1), free = -side * (dig ? 5.1 : 1.7), cone = (a, x) => S.add('cone', s + a, x, { site: 1 }); S.lastWorks = s;
  S.add('worksign', s, 0); for (let i = 0; i < 9; i++) cone(46 + i * 4, side * 6.5 * (1 - i / 8)); S.add('arrow', s + 84, side * 3.4, { side });
  // `edge`: the line the cones take in the narrow part, from the middle of the road or from the far kerb.
  const from = outer ? 0 : -side * 6.5, edge = -side * 3.4; for (let i = 0; i < 5; i++) cone(82 + i * 5, from + (edge - from) * (i + 0.5) / 5); for (let i = 0; i < 6; i++) cone(107 + i * 6, edge); for (let i = 0; i < 3; i++) cone(143 + i * 4, edge + (from - edge) * (i + 1) / 3);
  for (let i = 0; i < 24; i++) if (!outer || i > 13) cone(84 + i * 5, 0);
  S.add('block', s + 109, shut); S.add('heap', s + 124, shut); S.add('heap', s + 112, side * 5.1); S.add('loo', s + 136, side * 4.6); S.add('heap', s + 156, side * 3.4);
  const d = S.add('digger', s + 184, side * 4.4, { side }); d.arm = S.add('bucket', s + 184, at, { side, at, swing: S.R() * 6.3, of: d });
  S.row(s + 100, lane, 10); S.row(s + 178, free, 6); S.add('worksend', s + 206, 0); return SITE;
}
// The bucket swings from lane to lane while you are far off, and has made its mind up well before you get there.
export function dig(S, t, ds) { const k = clamp((170 - ds) / 55, 0, 1); t.reach = k * k * (3 - 2 * k); const idle = -t.side * 3.4 + Math.sin(S.t * 1.5 + t.swing) * 1.9; t.x = idle + (t.at - idle) * t.reach; }
// Every step, for things that are driven through.
export function through(S, t, ds, dt, mine) {
  if (t.kind === 'trap') { if (ds > 210) t.limit = limitOf(S); if (!t.hit && ds <= 0) snap(S, t); return; }
  if (t.kind === 'fork') { if (!t.hit && ds <= 0) { const side = S.x < 0 ? -1 : 1; t.hit = side; if (side === t.other) S.road.take(t.n, t.m); S.say('chose', { n: t.n, side, place: side < 0 ? t.left : t.right }); } return; }
  if (t.kind === 'worksign') { if (!t.hit && ds <= 0) { t.hit = 1; S.site = { cones: 0 }; S.say('works'); } return; }
  if (t.kind === 'worksend') { if (!t.hit && ds <= 0) { t.hit = 1; if (S.site && !S.site.cones && !S.over) { S.coins += 8; S.say('tidy', { pay: 8 }); } S.site = null; } return; }
  if (t.kind === 'giant') return giant(S, t, ds, dt, mine); if (t.kind === 'floor') return; if (t.kind === 'devil') t.x = Math.sin(S.t * 0.7 + t.swing) * 4.4;
  if (t.kind === 'drift') {
    if (Math.abs(ds) > t.l / 2) { if (ds < 0 && !t.done) { t.done = 1; if ((t.run || 0) > t.l * 0.65) { S.coins += 5; S.say('held', { pay: 5 }); } } return; } if (S.h > 0.5) return; S.vx -= t.side * 7 * dt;
    if (S.x * t.side < 1 || S.v < 14) return; S.slide = 0.2; S.slideTo = t.side; const was = t.run || 0; t.run = was + S.v * dt; if (!was) S.say('drift', { side: t.side, long: 1 }); if (Math.floor(t.run / 6) > Math.floor(was / 6)) { S.coins++; S.collect(1); S.say('tail', { n: Math.floor(t.run / 6), s: S.s, x: S.x }); } return;
  }
  const over = Math.abs(ds) < (t.l + (t.l > 20 ? 0 : mine.l)) / 2, near = Math.abs(t.x - S.x) < (t.w + mine.w) / 2; if (!over || !near) { t.in = 0; return; }
  if (t.kind === 'tile') { if (S.h < 0.5) { t.gone = 1e-3; t.stay = 1; S.coins++; S.say('tile', { no: t.no, x: t.x, s: t.s }); S.collect(1); } }
  else if (t.kind === 'devil') { if (t.hit || S.h > 4) return; t.hit = 1; S.vh = 12.5; S.h = 0.1; S.say('whirl', { s: t.s, x: t.x }); }
  else if (t.kind === 'vent') { if (t.hit || S.strong || S.safe > 0 || S.h > 3 || puffing(S.t, t) < HOT) return; t.hit = 1; S.vh = 10; S.h = 0.1; S.v *= 0.86; S.hits = S.easy ? 0 : S.hits + 1; S.safe = 1.2; S.say('burst', { s: t.s, x: t.x, hits: S.hits }); S.wreck('vent'); }
  else if (S.h > 0.3) t.in = 0;
  else if (t.kind === 'puddle') { if (t.hit) return; t.hit = 1; S.coins += 2; S.slick = 0.22; S.say('splosh', { s: t.s, x: t.x }); }
  else if (t.kind === 'jelly') { if (t.hit) return; t.hit = 1; t.at = S.t; S.vh = 13; S.h = 0.1; S.v = Math.max(S.v, 24); S.say('boing', { s: t.s, x: t.x }); }
  else if (t.kind === 'toffee') { if (S.v > 15 && !S.strong) S.v -= (S.v - 15) * dt * 2; S.sticky = 0.12; if (!t.in) { t.in = 1; S.say('sticky'); } }
  else if (t.kind === 'ice') { S.slick = 0.12; if (!t.in) { t.in = 1; S.say('slide'); } }
  else if (t.kind === 'wave') { if (S.x * t.side < 7 - 14 * surge(S.t, t)) { t.in = 0; return; } if (S.v > 20 && !S.strong) S.v -= (S.v - 20) * dt * 1.3; S.vx -= t.side * 16 * dt; if (!t.in) { t.in = 1; S.say('wet', { side: t.side }); } }
}

// ---- the end of each place
// The road is kept clear for it: only coins, and one bottle of nitro.
export function clearing(S, s) { const no = Math.floor(s / LONG), X = LANES[Math.floor(S.R() * 4)]; if (S.gift !== no) { S.gift = no; S.add('nitro', s, X, { h: 0.1 }); return 40; } S.row(s, X, 5); return 48; }
export function finale(S, dt) {
  const no = Math.floor(S.s / LONG), w = S.s % LONG; let b = S.boss;
  if (!b) { if (S.over || S.bossDone === no || w < ZONE + 10 || w > LONG - 190 || S.road.tag(S.s) || S.things.some(t => t.kind === 'fork' && !t.hit)) return; S.bossDone = no; b = S.boss = { kind: S.road.trip ? S.road.trip.chases.at(no) : bossOf(no), no, t: 0, clean: true, next: 1.2, x: S.x, gap: 60, h: 26 }; if (b.kind === 'truck') b.t0 = S.add('giant', S.s + 85, S.x > 0 ? 3.7 : -3.7, { v: S.v * 0.8, think: 1 }); S.say('boss', { kind: b.kind }); return; }
  b.t += dt; const left = b.no === no ? LONG - w : 0, slow = S.easy ? 1.35 : 1;
  if (b.kind === 'truck') { if (left <= 5) { b.t0.leaving = 1; S.boss = null; S.say('missed', { kind: b.kind }); } return; }
  if (left <= 25) { S.boss = null; if (b.kind === 'chopper') S.fled = { ...b, away: 0 }; return won(S, b); }
  if (b.kind === 'balls') { if ((b.next -= dt) < 0 && left > 150) { b.next = (1.2 - S.heat * 0.3) * slow; const [free, ...l] = S.lanes(); l.slice(0, S.easy || b.t < 2 ? 2 : 3).forEach((k, i) => S.add('ball', S.s + 175 + i * 7, LANES[k], { v: -13, look: Math.floor(S.R() * 6), swing: S.R() * 6 })); void free; } return; }
  // The helicopter keeps ahead of you, lines up over your lane, and drops a barrel into it.
  b.gap += (34 - b.gap) * Math.min(1, dt * 1.6); b.h += (11 - b.h) * Math.min(1, dt * 1.6); b.x += clamp(((b.aim ?? S.x) - b.x) * 3.5, -11, 11) * dt;
  if ((b.next -= dt) < 0 && left > 90) { if (b.aim === undefined) { b.aim = LANES.reduce((a, l) => Math.abs(l - S.x) < Math.abs(a - S.x) ? l : a); b.next = 0.45; } else { const s = S.s + Math.max(44, S.v * 1.75); S.add('barrel', s, b.aim, { h: 10, fall: 0.01 }); if (!S.easy && b.t > 4) S.add('barrel', s + 3, b.aim + (b.aim > 0 ? -3.4 : 3.4), { h: 11.5, fall: 0.01 }); b.aim = undefined; b.next = (0.8 - S.heat * 0.3) * slow; S.say('drop', { s, x: b.x }); } }
}
function won(S, b, extra = 0) { const pay = 20 + (b.clean ? 10 : 0) + extra; S.coins += pay; S.say('beat', { kind: b.kind, pay, clean: b.clean }); }
// A truck as wide as two lanes. It swings across to be in your way, then has to hold its line once you are close: go round, or through it with nitro.
function giant(S, t, ds, dt, mine) {
  const b = S.boss; for (const q of S.things) if (q.rolls && !q.gone && Math.abs(q.s - t.s) < 8 && Math.abs(q.x - t.x) < 3.6) S.fling(q, 0.9, true);
  const want = t.leaving ? S.v + 30 : Math.max(16, S.v * 0.68); t.v += clamp(want - t.v, -20 * dt, 16 * dt); t.s += t.v * dt; ds = t.s - S.s; if ((t.think -= dt) < 0 && ds > 32) { t.think = 0.9; t.tx = S.x > 0 ? 3.7 : -3.7; } t.side = Math.sign(t.tx - t.x) * Math.min(1, Math.abs(t.tx - t.x)); t.x += clamp((t.tx - t.x) * 2, -5, 5) * dt;
  if (!b || b.t0 !== t) return; if (ds < -7) { S.boss = null; t.beaten = 1; return won(S, b); }
  const reach = (t.l + mine.l) / 2, dx = S.x - t.x, wide = (t.w + mine.w) / 2 - 0.3; if (Math.abs(ds) > reach || Math.abs(dx) > wide || S.h > t.h) return;
  if (S.strong) { S.boss = null; S.fling(t, 1.2); return won(S, b, 20); }
  if (ds < reach * 0.6) { S.x = t.x + (Math.sign(dx) || 1) * wide; S.vx = Math.sign(dx) * 2; return; }                 // alongside: leaning on it
  S.s = t.s - reach; S.v = Math.min(S.v, t.v * 0.9); if (S.safe > 0) return; b.clean = false; S.safe = 1.6; S.v *= 0.55; S.vx = (Math.sign(dx) || 1) * 6; S.hits = S.easy ? 0 : S.hits + 1; S.streak = 0; S.say('rammed', { s: t.s - 4, x: S.x, hits: S.hits }); S.wreck('giant');
}
// Giant gumballs, bouncing down the road towards you. They bowl over whatever is in the way.
export function rollOn(S, t, dt) { t.s += t.v * dt; t.roll = (t.roll || 0) - t.v * dt / 1.7; t.h = Math.abs(Math.sin(S.t * 3.4 + t.swing)) * 0.9; for (const q of S.things) if (q.rolls && !q.gone && Math.abs(q.s - t.s) < 5 && Math.abs(q.x - t.x) < 2.6) S.fling(q, 1, true); }
export function falls(S, t, dt) { t.fall += dt * 26; t.h -= t.fall * dt; if (t.h <= 0) { t.h = 0; t.fall = 0; S.say('dropped', { s: t.s, x: t.x }); } }
