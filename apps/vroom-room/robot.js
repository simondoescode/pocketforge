// A robot that drives Big tracks. It finds a fair time for surprise tracks, and sources/vroom-room/drive.mjs uses it to test every track.
import { build } from './levels.js';
import { Car } from './physics.js';
const H = 1 / 240, TURN = Math.PI * 2, LOOK = 4.2, WAITS = [0.12, 0.25, 0.4, 0.6, 0.85, 1.2, 1.7, 2.3];
export const START = 2.1;                                                        // the traffic lights take this long, and the machines are already moving
const copy = c => { const q = Object.assign(Object.create(Car.prototype), c); q.comp = [...c.comp]; q.slip = [...c.slip]; q.phase = [...c.phase]; q.blown = new Set(c.blown); q.cs = []; return q; };
// Which way to lean to match the road ahead.
const steer = (c, lean) => { const slope = c.t.zAt(c.x + Math.max(1, c.vx * 0.25)).a, err = ((slope + lean - c.a) % TURN + TURN * 1.5) % TURN - Math.PI - c.w * 0.12; return { back: !c.ground && err > 0.1, fwd: !c.ground && err < -0.1 }; };
// Try something for a few seconds: how far does it get, or how soon does it go wrong?
function dream(c, lean, brake, late) {
  const q = copy(c); let pads = {}, lost = 0; const from = c.x;
  for (let n = 0; n < LOOK / H; n++) {
    const s = n * H, slow = s >= late && s < late + brake; if (n % 8 === 0) pads = steer(q, lean); const ev = q.step(H, { gas: !slow, brake: slow && q.vx > 0.5, ...pads });
    if (q.crashed || ev.includes('fell')) return { dead: true, far: s }; if (ev.includes('bonk') || ev.includes('clang')) lost += 12; if (q.x > c.t.finish.x) return { far: 1e4 - s - lost };
  }
  return { far: q.x - from - lost, clean: !lost };
}
// Returns a function that decides what to press for the next step. `every`: how many steps pass between looks at the leaning.
// `skill` 0 just holds the pedal down; 1 looks ahead, and brakes or waits when it has to.
export function pilot(c, { lean = 0, every = 1, skill = 1, step = H } = {}) {
  let plan = { brake: 0, late: 0, s: 0 }, n = 0, next = 0, pads = {}, down = false;
  const choose = () => {
    const go = dream(c, lean, 0, 0); let best = { ...go, brake: 0, late: 0 };
    if (go.dead || !go.clean && go.far < 1e3) for (const late of [0, 0.35]) for (const brake of WAITS) { const r = dream(c, lean, brake, late); if (best.dead ? !r.dead || r.far > best.far : !r.dead && r.far > best.far) best = { ...r, brake, late }; }
    plan = { ...best, s: 0 }; next = n + (best.brake || best.dead ? 0.2 : 0.6) / step;
  };
  return () => {
    if (n % every === 0) pads = steer(c, lean);
    if (c.crashed) down = true; else if (down) { down = false; next = 0; }
    if (skill && n >= next && !c.crashed) choose();
    const slow = plan.s >= plan.late && plan.s < plan.late + plan.brake; plan.s += step; n++;
    return { gas: !slow, brake: slow && c.vx > 0.5, back: !!pads.back, fwd: !!pads.fwd };
  };
}
export function big(spec, from = 0, lean = 0, every = 1, stats = {}, skill = 1, clock = START) {
  const t = build(spec), c = new Car(t, stats); c.clock = clock; c.cp = from; c.spawn(); let crash = 0, wait = 0, drive = pilot(c, { lean, every, skill }); const where = [];
  while (c.x < t.finish.x && c.time < 120) {
    const ev = c.step(H, drive());
    if (c.crashed) wait += H;
    if (ev.includes('fell') || wait > 1) { where.push(Math.round(c.x) + (ev.includes('squash') ? 's' : wait > 1 ? 'c' : 'f')); crash++; wait = 0; c.spawn(); drive = pilot(c, { lean, every, skill }); if (crash > 5) break; }
  }
  return { time: c.time, ok: c.x >= t.finish.x, crash, where: where.join(' ') };
}
