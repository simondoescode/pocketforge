// A robot drives every track, so we know each can be finished and how long a tidy run takes.
//   node drive.mjs            all tracks, and 60 surprise tracks of each kind
//   node drive.mjs times      a spread of times per track, for setting `t` in levels.js
import { build, LITTLE, BIG, surprise } from '../../apps/vroom-room/levels.js';
import { Rail, Car } from '../../apps/vroom-room/physics.js';
const H = 1 / 240;

export function little(spec) {
  const t = build(spec), c = new Rail(t); let time = 0;
  while (c.x < t.finish.x && time < 90) { c.step(H, true); time += H; if (Number.isNaN(c.x)) return null; }
  return time < 90 ? time : null;
}
export function big(spec, from = 0, lean = 0, every = 1) {
  const t = build(spec), c = new Car(t); c.cp = from; c.spawn(); let crash = 0, wait = 0, n = 0, back = false, fwd = false; const where = [];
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
if (process.argv[2] === 'times') {
  BIG.forEach((l, i) => {
    const runs = []; for (const lean of [-0.2, -0.1, 0, 0.1, 0.2]) for (const every of [1, 8, 24]) runs.push(big(l, 0, lean, every));
    const t = runs.filter(r => r.ok && !r.crash).map(r => r.time).sort((a, b) => a - b);
    console.log(i + 1, l.name.padEnd(20), 'now', l.t, 'clean', t.length + '/15', 'best', t[0]?.toFixed(1), 'middle', t[t.length >> 1]?.toFixed(1));
  });
} else if (process.argv[1]?.endsWith('drive.mjs')) {
  let bad = 0;
  LITTLE.forEach((l, i) => { const t = little(l); if (!t) bad++; console.log('little', i + 1, l.name.padEnd(20), t ? t.toFixed(1) : 'STUCK'); });
  BIG.forEach((l, i) => {
    const r = big(l), cps = build(l).cps.slice(1).map((_, j) => big(l, j + 1));
    if (!r.ok || r.crash || cps.some(c => !c.ok)) bad++;
    console.log('big', String(i + 1).padStart(2), l.name.padEnd(20), r.ok ? r.time.toFixed(1) : 'STUCK', 'crashes', r.crash, r.where, '| from checkpoints', cps.map(c => (c.ok ? c.time.toFixed(1) : 'STUCK') + '/' + c.crash + ' ' + c.where).join(', '));
  });
  let sb = [];
  for (let s = 1; s <= 60; s++) { if (!little(surprise('little', s))) sb.push('L' + s); const r = big(surprise('big', s)); if (!r.ok || r.crash) sb.push('B' + s + '@' + r.where); }
  console.log('surprise tracks with trouble:', sb.length ? sb.join(', ') : 'none'); console.log(bad ? bad + ' tracks need work' : 'all good');
}
