// A robot drives every track, so we know each can be finished and how long a tidy run takes.
//   node drive.mjs            all tracks both ways, and 60 surprise tracks of each kind
//   node drive.mjs cars       every car on every track
//   node drive.mjs times      a spread of times per track, for setting `t` in levels.js
// Add a share such as 1/4 at the end to do only the first quarter, so that four can run side by side.
import { readFileSync } from 'node:fs';
import { build, TRACKS, surprise } from '../../apps/vroom-room/levels.js';
import { Rail } from '../../apps/vroom-room/physics.js';
import { big, safe, KNOCKS } from '../../apps/vroom-room/robot.js';
const H = 1 / 240;

// `wise` lets go of the screen when a press or a ball is in the way, as a careful child would. Without it the pedal is held the whole time.
export function little(spec, wise = false, clock = 0) {
  const t = build(spec), c = new Rail(t); let time = 0, hits = 0, n = 0, go = true; c.clock = clock;
  while (c.x < t.finish.x && time < 120) {
    if (wise && n++ % 24 === 0) go = safe(c, true) || !safe(c, false);
    hits += c.step(H, go).filter(e => KNOCKS.includes(e)).length; time += H; if (Number.isNaN(c.x)) return null;
  }
  return time < 120 ? { time, hits } : null;
}
export { big };
// The garage, read as text because cars.js needs a browser.
const CARS = [...readFileSync(new URL('../../apps/vroom-room/cars.js', import.meta.url), 'utf8').matchAll(/^  (\{ id: .*\}),$/gm)].map(m => Function('return ' + m[1])());
const [part, parts] = (process.argv.find(a => /^\d+\/\d+$/.test(a)) || '1/1').split('/').map(Number), mine = l => l.filter((_, i) => i % parts === part - 1);
if (process.argv[2] === 'cars') {
  for (const c of mine(CARS)) { let bad = []; const all = TRACKS.map(l => { const r = big(l, 0, 0, 1, c); if (!r.ok || r.crash) bad.push(`${l.id}@${r.where}`); return r.time; }); console.log(c.name.padEnd(9), 'total', all.reduce((a, b) => a + b).toFixed(0), bad.length ? 'trouble ' + bad.join(' ') : 'all clean'); }
} else if (process.argv[2] === 'times') {
  mine(TRACKS).forEach(l => {
    const runs = []; for (const lean of [-0.2, -0.1, 0, 0.1, 0.2]) for (const every of [1, 8, 24]) runs.push(big(l, 0, lean, every));
    const t = runs.filter(r => r.ok && !r.crash).map(r => r.time).sort((a, b) => a - b);
    console.log(l.id, l.name.padEnd(20), 'now', l.t, 'clean', t.length + '/15', 'best', t[0]?.toFixed(1), 'middle', t[t.length >> 1]?.toFixed(1));
  });
} else if (process.argv[1]?.endsWith('drive.mjs')) {
  let bad = 0;
  mine(TRACKS).forEach(l => { const runs = [0, 1.3, 2.6].map(k => [little(l, false, k), little(l, true, k)]); if (runs.flat().some(r => !r) || runs.some(r => r[1]?.hits)) bad++; const say = r => (r ? r.time.toFixed(0) + 's/' + r.hits : 'STUCK'); console.log('easy', l.id.padEnd(3), l.name.padEnd(20), 'pedal held', runs.map(r => say(r[0])).join(' '), '| waiting', runs.map(r => say(r[1])).join(' ')); });
  mine(TRACKS).forEach(l => {
    const r = big(l), cps = build(l).cps.slice(1).map((_, j) => big(l, j + 1));
    if (!r.ok || r.crash || cps.some(c => !c.ok)) bad++;
    console.log('full', l.id.padEnd(3), l.name.padEnd(20), r.ok ? r.time.toFixed(1) : 'STUCK', 'crashes', r.crash, r.where, '| from checkpoints', cps.map(c => (c.ok ? c.time.toFixed(1) : 'STUCK') + '/' + c.crash + ' ' + c.where).join(', '));
  });
  let sb = [];
  for (let s = part; s <= 60; s += parts) { if (!little(surprise('little', s))) sb.push('L' + s); const r = big(surprise('big', s)); if (!r.ok || r.crash) sb.push('B' + s + '@' + r.where); }
  console.log('surprise tracks with trouble:', sb.length ? sb.join(', ') : 'none'); console.log(bad ? bad + ' tracks need work' : 'all good');
}
