// A robot drives every track, so we know each can be finished and how long a tidy run takes.
//   node drive.mjs            all tracks, and 60 surprise tracks of each kind
//   node drive.mjs cars       every car on every Big track
//   node drive.mjs times      a spread of times per track, for setting `t` in levels.js
import { readFileSync } from 'node:fs';
import { build, LITTLE, BIG, surprise } from '../../apps/vroom-room/levels.js';
import { Rail } from '../../apps/vroom-room/physics.js';
import { big } from '../../apps/vroom-room/robot.js';
const H = 1 / 240;

// `wise` lets go of the screen when a press or a ball is in the way, as a careful child would. Without it the pedal is held the whole time.
const KNOCKS = ['bonk', 'clang', 'squish'];
export function little(spec, wise = false, clock = 0) {
  const t = build(spec), c = new Rail(t); let time = 0, hits = 0, n = 0, go = true; c.clock = clock;
  // Would holding on (or letting go) end in a knock within the next two seconds?
  const safe = press => { const q = Object.assign(Object.create(Rail.prototype), c); for (let k = 0; k < 2 / H; k++) if (q.step(H, press).some(e => KNOCKS.includes(e))) return false; return true; };
  while (c.x < t.finish.x && time < 120) {
    if (wise && n++ % 24 === 0) go = safe(true) || !safe(false);
    hits += c.step(H, go).filter(e => KNOCKS.includes(e)).length; time += H; if (Number.isNaN(c.x)) return null;
  }
  return time < 120 ? { time, hits } : null;
}
export { big };
// The garage, read as text because cars.js needs a browser.
const CARS = [...readFileSync(new URL('../../apps/vroom-room/cars.js', import.meta.url), 'utf8').matchAll(/^  (\{ id: .*\}),$/gm)].map(m => Function('return ' + m[1])());
if (process.argv[2] === 'cars') {
  for (const c of CARS) { let bad = []; const all = BIG.map((l, i) => { const r = big(l, 0, 0, 1, c); if (!r.ok || r.crash) bad.push(`${i + 1}@${r.where}`); return r.time; }); console.log(c.name.padEnd(9), 'total', all.reduce((a, b) => a + b).toFixed(0), bad.length ? 'trouble ' + bad.join(' ') : 'all clean'); }
} else if (process.argv[2] === 'times') {
  BIG.forEach((l, i) => {
    const runs = []; for (const lean of [-0.2, -0.1, 0, 0.1, 0.2]) for (const every of [1, 8, 24]) runs.push(big(l, 0, lean, every));
    const t = runs.filter(r => r.ok && !r.crash).map(r => r.time).sort((a, b) => a - b);
    console.log(i + 1, l.name.padEnd(20), 'now', l.t, 'clean', t.length + '/15', 'best', t[0]?.toFixed(1), 'middle', t[t.length >> 1]?.toFixed(1));
  });
} else if (process.argv[1]?.endsWith('drive.mjs')) {
  let bad = 0;
  LITTLE.forEach((l, i) => { const runs = [0, 1.3, 2.6].map(k => [little(l, false, k), little(l, true, k)]); if (runs.flat().some(r => !r) || runs.some(r => r[1]?.hits)) bad++; const say = r => (r ? r.time.toFixed(0) + 's/' + r.hits : 'STUCK'); console.log('little', i + 1, l.name.padEnd(20), 'pedal held', runs.map(r => say(r[0])).join(' '), '| waiting', runs.map(r => say(r[1])).join(' ')); });
  BIG.forEach((l, i) => {
    const r = big(l), cps = build(l).cps.slice(1).map((_, j) => big(l, j + 1));
    if (!r.ok || r.crash || cps.some(c => !c.ok)) bad++;
    console.log('big', String(i + 1).padStart(2), l.name.padEnd(20), r.ok ? r.time.toFixed(1) : 'STUCK', 'crashes', r.crash, r.where, '| from checkpoints', cps.map(c => (c.ok ? c.time.toFixed(1) : 'STUCK') + '/' + c.crash + ' ' + c.where).join(', '));
  });
  let sb = [];
  for (let s = 1; s <= 60; s++) { if (!little(surprise('little', s))) sb.push('L' + s); const r = big(surprise('big', s)); if (!r.ok || r.crash) sb.push('B' + s + '@' + r.where); }
  console.log('surprise tracks with trouble:', sb.length ? sb.join(', ') : 'none'); console.log(bad ? bad + ' tracks need work' : 'all good');
}
