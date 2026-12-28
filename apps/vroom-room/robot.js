// A robot that drives Big tracks. It finds a fair time for surprise tracks, and sources/vroom-room/drive.mjs uses it to test every track.
import { build, surprise } from './levels.js';
import { Car, Rail } from './physics.js';
const H = 1 / 240, TURN = Math.PI * 2, LOOK = 4.2, WAITS = [0.12, 0.25, 0.4, 0.6, 0.85, 1.2, 1.7, 2.3], CAPS = [8, 10, 12, 14];
export const START = 2.1;                                                        // the traffic lights take this long, and the machines are already moving
const copy = c => { const q = Object.assign(Object.create(Car.prototype), c); q.comp = [...c.comp]; q.slip = [...c.slip]; q.phase = [...c.phase]; q.blown = new Set(c.blown); for (const k of ['up', 'upT', 'upV', 'tip', 'tipV']) q[k] = [...c[k]]; q.cs = []; return q; };
// Which way to lean to match the road ahead.
const steer = (c, lean) => { const slope = c.t.zAt(c.x + Math.max(1, c.vx * 0.25)).a, err = ((slope + lean - c.a) % TURN + TURN * 1.5) % TURN - Math.PI - c.w * 0.12; return { back: !c.ground && err > 0.1, fwd: !c.ground && err < -0.1 }; };
// Try something for a few seconds: how far does it get, or how soon does it go wrong?
function dream(c, lean, brake, late, cap = 99) {
  const q = copy(c); let pads = {}, lost = 0; const from = c.x;
  for (let n = 0; n < LOOK / H; n++) {
    const s = n * H, slow = s >= late && s < late + brake; if (n % 8 === 0) pads = steer(q, lean); const ev = q.step(H, { gas: !slow && q.vx < cap, brake: slow && q.vx > 0.5 || q.vx > cap + 1.5, ...pads });
    if (q.crashed || ev.includes('fell')) return { dead: true, far: s }; if (ev.includes('bonk') || ev.includes('clang')) lost += 12; if (q.x > c.t.finish.x) return { far: 1e4 - s - lost };
  }
  return { far: q.x - from - lost, clean: !lost };
}
// Returns a function that decides what to press for the next step. `every`: how many steps pass between looks at the leaning.
// `skill` 0 just holds the pedal down; 1 looks ahead, and brakes or waits when it has to.
export function pilot(c, { lean = 0, every = 1, skill = 1, step = H } = {}) {
  let plan = { brake: 0, late: 0, s: 0 }, n = 0, next = 0, pads = {}, down = false, top = -1e9, since = 0, reverse = 0;
  const choose = () => {
    const go = dream(c, lean, 0, 0); let best = { ...go, brake: 0, late: 0 };
    if (go.dead || !go.clean && go.far < 1e3) for (const late of [0, 0.35]) for (const brake of WAITS) { const r = dream(c, lean, brake, late); if (best.dead ? !r.dead || r.far > best.far : !r.dead && r.far > best.far) best = { ...r, brake, late }; }
    if (go.dead) for (const cap of CAPS) { const r = dream(c, lean, 0, 0, cap); if (best.dead ? !r.dead || r.far > best.far : !r.dead && r.far > best.far) best = { ...r, brake: 0, late: 0, cap }; }      // or take it gently for a while, as on a flight of steps
    if (go.dead && go.far > 1.9 && !best.cap && (best.dead ? best.far < go.far + 0.9 : best.far < 25 || c.vx < 6)) best = { ...go, brake: 0, late: 0 };       // only standing still helps yet, but there is time: keep going and look again
    plan = { ...best, s: 0 }; next = n + (best.brake || best.cap || best.dead ? 0.2 : 0.6) / step;
  };
  return () => {
    if (n % every === 0) pads = steer(c, lean);
    if (c.crashed) down = true; else if (down) { down = false; next = 0; }
    if (c.x > top + 0.5 || c.x < top - 40) { top = c.x; since = 0; } else since += step;
    if (skill && since > 4) { since = 0; reverse = 1.3; } if (reverse > 0) { reverse -= step; n++; next = 0; plan = { brake: 0, late: 0, s: 0 }; return { gas: false, brake: true, back: false, fwd: false }; }      // stuck half way up something: back up and take a run at it
    if (skill && n >= next && !c.crashed) choose();
    const slow = plan.s >= plan.late && plan.s < plan.late + plan.brake; plan.s += step; n++;
    const cap = plan.cap || 99;
    return { gas: !slow && c.vx < cap, brake: slow && c.vx > 0.5 || c.vx > cap + 1.5, back: !!pads.back, fwd: !!pads.fwd };
  };
}
export function big(spec, from = 0, lean = 0, every = 1, stats = {}, skill = 1, clock = START) {
  const t = build(spec), c = new Car(t, stats); c.clock = clock; c.cp = from; c.spawn(); let crash = 0, wait = 0, far = 0, still = 0, drive = pilot(c, { lean, every, skill }); const where = [];
  while (c.x < t.finish.x && c.time < 120) {
    const ev = c.step(H, drive());
    if (c.x > far + 0.5) { far = c.x; still = c.time; } else if (c.time - still > 12) break;      // it is not going to get any further
    if (c.crashed) wait += H;
    if (ev.includes('fell') || wait > 1) { where.push(Math.round(c.x) + (ev.includes('squash') ? 's' : wait > 1 ? 'c' : 'f')); crash++; wait = 0; c.spawn(); drive = pilot(c, { lean, every, skill }); if (crash > 5) break; }
  }
  return { time: c.time, ok: c.x >= t.finish.x, x: Math.round(c.x), crash, where: where.join(' ') };
}

// For Little drivers: would carrying on like this end in a knock from a press or a ball within the next couple of seconds?
export const KNOCKS = ['bonk', 'clang', 'squish'];
export function safe(c, press, seconds = 2) { const q = Object.assign(Object.create(Rail.prototype), c); for (let k = 0; k < seconds / H; k++) if (q.step(H, press).some(e => KNOCKS.includes(e))) return false; return true; }

// A surprise track with a fair time for its stars, found by driving it first. Tracks the robot can't do cleanly are passed over.
export function fair(mode, seed, more = {}) {
  if (mode === 'little') return { ...surprise(mode, seed), ...more };
  for (let k = 0; k < 6; k++) { const s = { ...surprise(mode, seed + k), ...more }, r = big(s); if (r.ok && !r.crash) return { ...s, t: Math.round((r.time * 1.06 + 1) * 10) / 10 }; }
  return { ...surprise(mode, seed), ...more };
}
