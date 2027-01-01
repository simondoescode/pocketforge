// Checks Popshot's sums against the spec. Run: npm test
import assert from 'node:assert';
import { defaults, fit, hitsToKill, timeToKill, heal, kick, score, rayBox, rayCapsule, damageAt, GUNS, SLOTS, BLADES, loadout, earned, upNext } from '../../apps/popshot/rules.js';
const plain = fit(defaults(), false), full = fit(defaults(), true);
assert.equal(hitsToKill(plain, 10, 100), 4);
assert.equal(hitsToKill(plain, 10, 100, 'head'), 3);
assert.equal(hitsToKill(full, 10, 100), 3);
assert.equal(hitsToKill(full, 10, 100, 'head'), 2);
assert.equal(hitsToKill(plain, 10, 160), 6);
assert.equal(timeToKill(plain, 10, 100).toFixed(2), '0.28');
assert.equal(timeToKill(full, 10, 100).toFixed(2), '0.18');
assert.equal(timeToKill(plain, 10, 160).toFixed(2), '0.46');
assert.equal(damageAt(plain, 32, 'body'), 22);
assert.equal(heal(50, 100, 4.9, .1), 50);
assert.equal(heal(50, 100, 5, .1), 70);
assert.equal(score('head', 25).reduce((n, s) => n + s[1], 0), 175);
assert.equal(rayBox([0, 0, 0], [0, 0, -1], { min: [-1, -1, -5], max: [1, 1, -4] }).t, 4);
assert.ok(Math.abs(rayCapsule([0, 1, 0], [0, 0, -1], [0, 0, -5], [0, 2, -5], .5) - 4.5) < 1e-9);
assert.equal(rayCapsule([2, 1, 0], [0, 0, -1], [0, 0, -5], [0, 2, -5], .5), null);
// A short pause leaves the recoil pattern part of the way through a shot. It must still give real numbers.
for (let s = -1; s < 65; s += .1) { const k = kick(plain, s); assert.ok(Number.isFinite(k.up) && Number.isFinite(k.side), `kick at ${s}`); }
// Every gun: eight parts, sensible numbers, and full always beats plain.
for (const id in GUNS) {
  assert.deepEqual(Object.keys(GUNS[id].parts), SLOTS); const p = fit(defaults(), false, id), f = fit(defaults(), true, id);
  for (const g of [p, f]) for (const k in g) if (typeof g[k] === 'number') assert.ok(Number.isFinite(g[k]), `${id} ${k}`);
  assert.ok(f.damage > p.damage * 1.49 && f.mag > p.mag && f.parts === 8, id);
}
assert.equal(fit(defaults(), { sight: true, muzzle: true, barrel: true, grip: true, mag: true }).damage, full.damage);
const k98 = on => fit(defaults(), on, 'k98'), pump = fit(defaults(), false, 'r870');
assert.equal(hitsToKill(fit(defaults(), false, 'deagle'), 10, 100), 2);
assert.deepEqual(loadout({ main: 'g17', side: 'deagle', blade: 'spoon' }), { main: 'l85', side: 'deagle', blade: 'knife' }); for (const b of Object.values(BLADES)) assert.ok(b.lands < 1 && b.damage * b.back >= 100 || b.time < .7);
assert.equal(hitsToKill(k98(false), 15, 100), 2); assert.equal(hitsToKill(k98({ grip: true }), 15, 100), 1); assert.equal(hitsToKill(k98(false), 15, 100, 'head'), 1);
assert.ok(damageAt(pump, 4, 'body') * 8 > 100 && damageAt(pump, 15, 'body') * 8 < 34);
assert.equal(earned(3).id, 'lights'); assert.equal(earned(6), null); assert.equal(earned(13), null); assert.equal(upNext(5).left, 2); assert.equal(upNext(10), null);
console.log('Popshot rules: all good');
