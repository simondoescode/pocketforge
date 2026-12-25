// Makes every sound and lists how long, how loud (LUFS) and how high its highest peak is. Peaks over 0.98 or broken numbers are flagged.
//   node sounds.mjs                  everything
//   node sounds.mjs shot:boom        only some: shot, loop, engine, bed (with :day or :night) or echo, then a name from bake.js
import { bake, ALL, FIRST, ECHO, MOTORS, SR, loudness } from '../../apps/vroom-room/bake.js';
const places = Object.keys(ECHO).filter(k => k !== 'garage'), all = [...FIRST, ...ALL, ...Object.keys(MOTORS).map(k => 'engine:' + k), ...places.flatMap(k => [`bed:${k}:day`, `bed:${k}:night`]), ...Object.keys(ECHO).map(k => 'echo:' + k)], want = process.argv.slice(2);
let bad = 0, ms = 0;
for (const what of want.length ? want : all) {
  const from = performance.now(), got = bake(what); ms += performance.now() - from;
  for (const [name, chans] of got) { let top = 0, odd = false; for (const c of chans) for (const v of c) { if (!Number.isFinite(v)) odd = true; top = Math.max(top, Math.abs(v)); } if (odd || top > 0.98) bad++; console.log(name.padEnd(22), (chans[0].length / SR).toFixed(2) + ' s', loudness(chans).toFixed(1).padStart(6), 'LUFS  peak', top.toFixed(2), odd || top > 0.98 ? '  <-- look at this' : ''); }
}
console.log(bad ? bad + ' need work' : 'all good', '- made in', (ms / 1000).toFixed(1), 's');
