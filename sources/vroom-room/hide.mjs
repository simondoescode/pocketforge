// Finds a hiding place for the secret key on each track: somewhere a car can get to and drive on from, but that holding the
// pedal down, or driving tidily, goes past. Prints lines for KEYS in levels.js: node hide.mjs [1/4] [ids]
import { build, TRACKS } from '../../apps/vroom-room/levels.js';
import { Car } from '../../apps/vroom-room/physics.js';
import { pilot, START } from '../../apps/vroom-room/robot.js';
const H = 1 / 240, TURN = Math.PI * 2, CELL = 1.4, NEAR = 1.7, arg = process.argv.find(a => /^\d+\/\d+$/.test(a)) || '1/1', [part, parts] = arg.split('/').map(Number), only = process.argv.slice(2).find(a => a !== arg)?.split(',');
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const lean = (c, off) => { const slope = c.t.zAt(c.x + Math.max(1, c.vx * 0.25)).a, e = ((slope + off - c.a) % TURN + TURN * 1.5) % TURN - Math.PI - c.w * 0.12; return { back: !c.ground && e > 0.1, fwd: !c.ground && e < -0.1 }; };
// Where a drive goes, a point every twentieth of a second. `safe`: leave out the last few seconds before a wreck, because a key is no use there.
function trail(t, cp, seconds, drive, safe) {
  const c = new Car(t, {}); c.clock = START; c.cp = cp; c.spawn(); const go = drive(c), out = []; let n = 0;
  while (c.time < seconds && c.x < t.finish.x) { if (c.step(H, go()).includes('fell') || c.crashed) { if (safe) out.length = Math.max(0, out.length - 70); break; } if (n++ % 12 === 0) out.push([c.x, c.y]); }
  return out;
}
const wild = c => { let cap = 30, until = 0, off = 0; return () => { if (c.time >= until) { until = c.time + 0.6 + rnd() * 1.6; cap = rnd() < 0.35 ? 30 : 8 + rnd() * 9; off = (rnd() - 0.5) * 0.9; } return { gas: c.vx < cap, brake: c.vx > cap + 1.5, ...lean(c, off) }; }; };
TRACKS.filter(l => !only || only.includes(l.id)).forEach((l, i) => {
  if (i % parts !== part - 1) return;
  const t = build({ ...l, key: null }), plain = [], cells = new Map(); let tries = 0;
  for (const every of [1, 8]) for (const k of every === 1 ? [0] : [0.1, -0.1]) plain.push(...trail(t, 0, 100, c => pilot(c, { lean: k, every })));
  for (let cp = 0; cp < t.cps.length; cp++) plain.push(...trail(t, cp, 100, c => () => ({ gas: true, ...lean(c, 0) })));
  const spots = new Set(plain.map(([x, y]) => `${Math.round(x / 0.7)},${Math.round(y / 0.7)}`)), clear = (x, y, r) => { const k = Math.ceil(r / 0.7), a = Math.round(x / 0.7), b = Math.round(y / 0.7); for (let i = -k; i <= k; i++) for (let j = -k; j <= k; j++) if (Math.hypot(i, j) * 0.7 <= r && spots.has(`${a + i},${b + j}`)) return false; return true; };
  for (let cp = 0; cp < t.cps.length; cp++) for (let k = 0; k < 110; k++) { tries++; const seen = new Set(); for (const [x, y] of trail(t, cp, 24, wild, true)) for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) { const a = Math.round(x / CELL) + dx, b = Math.round(y / CELL) + dy; if (Math.hypot(a * CELL - x, b * CELL - y) < NEAR * 0.8) seen.add(`${a},${b}`); } for (const s of seen) cells.set(s, (cells.get(s) || 0) + 1); }
  let best = null; const want = 0.35 + rnd() * 0.4;
  for (const [s, n] of cells) {
    const [a, b] = s.split(',').map(Number), x = a * CELL, y = b * CELL; if (n < 4 || x < 40 || x > t.finish.x - 12 || !clear(x, y, NEAR + 0.5)) continue;
    const road = t.zAt(x).y; if (y < road - 1.5 && !t.lows.some(q => x > q.a + 6 && x < q.b - 6)) continue; if (t.loops.some(q => Math.hypot(q.cx - x, q.cy - y) < q.r + 1.5) || t.stars.some(q => Math.hypot(q.x - x, q.y - y) < 1)) continue;
    const under = t.lows.some(q => x > q.a + 6 && x < q.b - 6 && y < road - 1.5), score = Math.min(n, 14) / 14 + (under ? 1.2 : 0) + Math.min(3, Math.abs(y - road)) * 0.25 - Math.abs(x / t.finish.x - want) * 1.6;
    if (!best || score > best.score) best = { score, x, y, n, under, over: y - road };
  }
  console.log(best ? `  ${l.id}: [${best.x.toFixed(1)}, ${best.y.toFixed(1)}],` : `  // nothing for ${l.id}`, best ? `// ${l.name}: ${best.n} of 110 drives, ${best.under ? 'on the road below' : best.over.toFixed(1) + ' m over the road'}` : '');
});
