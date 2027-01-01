// Plays zombies without a screen: node horde.mjs, or node horde.mjs 400 for someone well upgraded. A stand-in backs away, shoots about as well as a person, and buys ammo.
import assert from 'node:assert/strict';
import { use, HALL, BLOCKS, START } from '../../apps/popshot/room.js';
import { chart } from '../../apps/popshot/brain.js';
import { makeHorde, count, health, PAY } from '../../apps/popshot/horde.js';
const dt = 1 / 30, R = (a, b) => a + Math.random() * (b - a);
const doll = () => ({ p: { x: 0, y: 0, z: 0 }, yaw: 0, dead: 0, flinch: 0, swing: 0, rise: 0, size: 1, reset(x, y, z, hp, kind) { Object.assign(this.p, { x, y, z }); Object.assign(this, { hp, kind, dead: 0, rise: 1, swing: 0, flinch: 0, crawling: false }); } });
for (const room of ['range', 'arcade', 'desert']) {
  use(room); const map = chart(HALL, BLOCKS, START), runs = [], skills = process.argv[2] ? [+process.argv[2], 4 * process.argv[2]] : [55, 110, 190]; let slow = 0;
  for (const dps of skills) for (let g = 0; g < 4; g++) {
    const h = makeHorde(), list = Array.from({ length: 10 }, doll), me = { x: START[0], y: 0, z: START[1], fx: 0, fz: -1, dead: 0 }; h.enter(map); h.begin(list, 10); let hp = 100, calm = 9, hurt = 0, T = 0, points = 0, aim = null, dir = 0, lost = 0, wild = 0;
    const env = { rise() {}, groan() {}, miss() {}, round() {}, clear() {}, drop() {}, take() {}, hit(z, d) { hp -= d; calm = 0; hurt++; if (hp <= 0) me.dead = 1; } };
    while (!me.dead && T < 1500) {
      T += dt; calm += dt; if (calm > 4) hp = Math.min(100, hp + dt * 40); const up = list.filter(z => z.in && !z.dead), d = z => Math.hypot(z.p.x - me.x, z.p.z - me.z); up.sort((a, b) => d(a) - d(b));
      // Walks away from whoever is near, along whichever heading is clearest.
      if ((dir -= dt) < 0) { dir = .25; let best = -9e9; for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, x = Math.cos(a), z = Math.sin(a); let v = R(0, .6), clear = 0; for (let r = .4; r < 3; r += .4) { if (!map.here(me.x + x * r, me.y, me.z + z * r)) break; clear = r; } v += clear * 1.6; for (const q of up) { const e = Math.max(.6, Math.hypot(q.p.x - me.x - x * 2, q.p.z - me.z - z * 2)); v -= 9 / (e * e); } if (v > best) { best = v; aim = [x, z]; } } }
      const run = up[0] && d(up[0]) < 5 ? 3.4 : 0, X = me.x + aim[0] * run * dt, Z = me.z + aim[1] * run * dt, n = map.here(X, me.y, Z); if (n) { me.x = X; me.z = Z; me.y = n.y; }
      const t = up[0]; if (t && d(t) < 22) { const dmg = dps * dt * (d(t) < 1.6 ? .5 : .8) / (1 + d(t) * .03); t.hp -= dmg; points += dmg / 30 * PAY.hit; if (Math.random() < dt * .5) t.flinch = .5; if (t.hp <= 0) { t.dead = .01; points += PAY.kill; h.fell(t); } me.fx = (t.p.x - me.x) / (d(t) || 1); me.fz = (t.p.z - me.z) / (d(t) || 1); }
      const t0 = performance.now(); h.update(dt, me, env); slow = Math.max(slow, T > 5 ? performance.now() - t0 : 0); lost = h.lost || 0;
      for (const z of list) { if (z.dead) z.dead += dt; z.rise = Math.max(0, z.rise - dt / 1.5); z.flinch = Math.max(0, z.flinch - dt * 3); assert(Number.isFinite(z.p.x) && Number.isFinite(z.yaw)); if (z.in && !z.rise && !map.near(z.p.x, z.p.y, z.p.z)) wild++; }
    }
    assert(hurt > 0, 'nobody was ever caught'); assert(wild === 0); runs.push({ dps, round: h.round, T, points, lost });
  }
  const avg = (d, k) => { const l = runs.filter(r => r.dps === d); return l.reduce((a, r) => a + r[k], 0) / l.length; };
  console.log(room.padEnd(7), skills.map(d => `${d} damage a second: round ${avg(d, 'round').toFixed(1)} after ${(avg(d, 'T') / 60).toFixed(1)} min, ${Math.round(avg(d, 'points'))} points, ${avg(d, 'lost').toFixed(1)} resurfaced`).join(' | '), `| slowest frame ${slow.toFixed(1)} ms`); assert(avg(skills.at(-1), 'round') > avg(skills[0], 'round'));
}
console.log('rounds', [1, 2, 3, 5, 8, 12, 20].map(n => `${n}: ${count(n)} x ${health(n)}`).join(', ')); console.log('Popshot zombies: all good');
