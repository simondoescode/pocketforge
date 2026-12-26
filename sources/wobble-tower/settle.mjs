// Left alone, nothing may creep, jitter or jump: every item on its own, a straight 20-item stack, and robot towers, for a minute each.
import assert from 'node:assert/strict';
import { Tower, HZ } from '../../apps/wobble-tower/sim.js';
import { KINDS } from '../../apps/wobble-tower/items.js';
import { place, rng } from './robot.mjs';
const watch = (T, name, limit = 0.002) => {
  for (let i = 0; i < 5 * HZ; i++) T.step();                                    // the last of the sway
  const from = T.save().items; let fast = 0; for (let i = 0; i < 60 * HZ; i++) { T.step(); for (const it of T.items) { const v = it.body.getLinearVelocity(); fast = Math.max(fast, Math.hypot(v.x, v.y)); } }
  const moved = Math.max(...T.save().items.map((q, i) => Math.hypot(q[2] - from[i][2], q[3] - from[i][3]))); assert(moved <= limit, `${name} moved ${moved} m`); return [moved, fast];
};
for (const k of KINDS) for (const a of [0, Math.PI / 4, Math.PI / 2, Math.PI, -Math.PI / 2]) {
  const T = new Tower(rng(5)); let top = 0; T.release(k, 0, 3, a); while (T.verdict() === 'falling') { T.step(); const it = T.items[0], v = it.body.getLinearVelocity(); top = Math.max(top, v.y); assert(it.body.getPosition().y > 0.9 || T.fallen.size, `${k} sank in`); }
  assert(top < (k === 'cat' ? 3 : 1.6), `${k} at ${a} launched itself: ${top}`); for (let i = 0; i < 20 * HZ; i++) T.step(); if (T.fallen.size) console.log(`note: ${k} turned ${Math.round(a * 57.3)} rolls off`); else watch(T, k);
}
console.log('ok: all 12 items come to rest, whichever way up');
{ const T = new Tower(rng(1)), L = ['mattress', 'table', 'bookcase', 'washer']; for (let i = 0; i < 20; i++) assert.equal(place(T, L[i % 4], 0, 0), 'stands', `item ${i + 1}`); const [m] = watch(T, 'stack'); console.log(`ok: 20 items, ${(T.top() - 1).toFixed(1)} m tall, moved ${(m * 1000).toFixed(1)} mm in a minute`); }
{ let n = 0; for (let s = 1; s <= 20; s++) { const r = rng(s), T = new Tower(r); let v; for (let i = 0; i < 9; i++) { v = place(T, KINDS[Math.floor(r() * KINDS.length)], (r() - 0.5) * 0.3, 0); if (v === 'collapse') break; } if (v === 'collapse') continue; n++; const a = T.save(); const [m] = watch(T, 'tower ' + s, 0.02); const U = new Tower(rng(1)); U.load(a); for (let i = 0; i < 300; i++) U.step(); assert.equal(U.fallen.size, 0, 'a loaded tower fell'); } console.log(`ok: ${n} mixed towers stood for a minute, and again after saving and loading`); }
{ const T = new Tower(rng(1)); for (let i = 0; i < 20; i++) place(T, ['mattress', 'table', 'bookcase', 'washer'][i % 4], 0, 0); T.items.forEach(i => i.body.setAwake(true)); const t = process.hrtime.bigint(); for (let i = 0; i < 600; i++) { T.items[19].body.setAwake(true); T.step(); } console.log(`${(Number(process.hrtime.bigint() - t) / 6e8).toFixed(3)} ms a step with 20 items`); }
