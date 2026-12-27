// Computer players. They try many putts in the real physics and pick a good one, then miss by a little.
import { copy, act, step, HZ, REST, MOVE, RAIL, SUNK, SPLASH, MAX_SPEED } from './sim.js';
import { toGo, along, routeAt } from './course.js';
import { sin, cos, TAU } from './maths.js';

const POWERS = [2.4, 3.8, 5.4, 7.2, 9.2, 11.6, 14.5, 18];
// Would this putt from state S be any good? Lower is better, below zero goes in.
function rate(C, S, p, x, y) {
  const T = copy(S), b = T.balls[p], n = b.n;
  if (!act(C, T, { k: 'shot', p, x, y })) return 1e6;
  for (let i = 0; i < 9 * HZ && (b.m === MOVE || b.m === RAIL); i++) step(C, T);
  if (b.m === SUNK) return -10;
  let dark = 0; for (let q = T.lit & ~S.lit; q; q &= q - 1) dark++;                // tiles nobody has tried yet are a risk
  return b.m === SPLASH || b.n > n + 1 ? 200 : toGo(C, b.x, b.y, b.h) + dark * 0.8;
}
// Look for a putt a little at a time: call the result until it returns something. It fires `wait` steps from now,
// so moving obstacles are where they will be by then.
export function* think(C, S0, p, wait, angles = 26, fine = 10) {
  const S = copy(S0); S.opts = { ...S.opts, pranks: false }; S.weak = S.boom = 0;         // it can't tell which tiles will break either
  if (Math.random() < 0.6) S.balls[p].tur = 0;                                   // or it forgets that its next putt has more force
  for (let i = 0; i < wait; i++) step(C, S);
  S.balls.forEach((b, i) => { if (i !== p && b.m === MOVE) b.m = REST; });
  const b = S.balls[p], best = [], try1 = (a, v) => best.push({ a, v, s: rate(C, S, p, cos(a) * v, sin(a) * v) });
  // Start by looking along the route, then all round.
  const here = along(C, b.x, b.y, b.h), mark = here.left < 5 ? C.cup : routeAt(C, here.s + 4), aim = Math.atan2(mark[1] - b.y, mark[0] - b.x);
  for (let i = 0; i < angles; i++) for (const v of POWERS) { try1(aim + (i % 2 ? 1 : -1) * Math.ceil(i / 2) / angles * TAU, v); yield null; }
  for (let round = 0; round < 3; round++) {
    best.sort((x, y) => x.s - y.s); best.length = Math.min(best.length, 6);
    if (best[0].s < 0) break;
    for (const q of best.slice(0, 3)) for (let i = 0; i < fine; i++) { const w = 0.16 / (round + 1); try1(q.a + (Math.random() - 0.5) * w, Math.min(MAX_SPEED, q.v * (1 + (Math.random() - 0.5) * w * 2))); yield null; }
  }
  best.sort((x, y) => x.s - y.s);
  return best[0];
}
// skill: 0 easy, 1 normal, 2 sharp
export function wobble(shot, skill) {
  const w = [0.28, 0.14, 0.012][skill], a = shot.a + (Math.random() + Math.random() - 1) * w, v = Math.min(MAX_SPEED, shot.v * (1 + (Math.random() + Math.random() - 1) * w * 1.6));
  return { x: Math.cos(a) * v, y: Math.sin(a) * v };
}
