// Writes down how the robot drives each track, for the rivals to follow: node rivals.mjs > ../../apps/vroom-room/runs.js
// Run it again after changing a track or the physics. A share such as 1/4 prints only those lines, to run four side by side.
import { build, seedOf, TRACKS } from '../../apps/vroom-room/levels.js';
import { Car } from '../../apps/vroom-room/physics.js';
import { pilot, START } from '../../apps/vroom-room/robot.js';
import { pack, unpack, RATE } from '../../apps/vroom-room/extras.js';
const H = 1 / 240, share = process.argv[2], [part, parts] = (share || '1/1').split('/').map(Number);
// The tidiest of a few habits: no wreck, and the middle time rather than the best.
function run(l, lean, every) {
  const t = build({ ...l, seed: seedOf(l.id) }), c = new Car(t, {}); c.clock = START; c.spawn(); const drive = pilot(c, { lean, every }), rows = []; let n = 0;
  while (c.x < t.finish.x + 6 && c.time < 120) { if (n++ % (240 / RATE) === 0) rows.push([c.x, c.y, c.z, c.a]); const was = c.x < t.finish.x; if (c.step(H, drive()).includes('fell') || c.crashed) return null; if (was && c.x >= t.finish.x) c.at = c.time; }
  return c.at ? { t: c.at, rows } : null;
}
if (!share) console.log('// Made by sources/vroom-room/rivals.mjs. Do not edit.\nexport const RUNS = {');
TRACKS.forEach((l, i) => {
  if (i % parts !== part - 1) return;
  const good = [[0, 1], [0.1, 8], [-0.1, 8]].map(a => run(l, ...a)).filter(Boolean).sort((a, b) => a.t - b.t), r = good[good.length >> 1]; if (!r) { console.error('no clean run on', l.id); return; }
  const s = pack(r.rows), back = unpack(s), off = Math.max(...r.rows.flat().map((v, k) => Math.abs(v - back[k]))); if (off > 0.03) console.error('packing went wrong on', l.id, off);
  console.log(`  ${l.id}: { t: ${r.t.toFixed(2)}, s: '${s}' },`);
});
if (!share) console.log('};');
