// A robot that drives Big tracks. It finds a fair time for surprise tracks, and sources/vroom-room/drive.mjs uses it to test every track.
import { build } from './levels.js';
import { Car } from './physics.js';
const H = 1 / 240;
export function big(spec, from = 0, lean = 0, every = 1, stats = {}) {
  const t = build(spec), c = new Car(t, stats); c.cp = from; c.spawn(); let crash = 0, wait = 0, n = 0, back = false, fwd = false; const where = [];
  while (c.x < t.finish.x && c.time < 90) {
    const slope = t.zAt(c.x + Math.max(1, c.vx * 0.25)).a, turn = Math.PI * 2;
    let err = ((slope + lean - c.a) % turn + turn * 1.5) % turn - Math.PI; err -= c.w * 0.12;
    if (n++ % every === 0) { back = !c.ground && err > 0.1; fwd = !c.ground && err < -0.1; }
    const ev = c.step(H, { gas: true, back, fwd });
    if (c.crashed) wait += H;
    if (ev.includes('fell') || wait > 1) { where.push(Math.round(c.x) + (wait > 1 ? 'c' : 'f')); crash++; wait = 0; c.spawn(); if (crash > 5) break; }
  }
  return { time: c.time, ok: c.x >= t.finish.x, crash, where: where.join(' ') };
}
