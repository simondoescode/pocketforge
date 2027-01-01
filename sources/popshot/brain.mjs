// Plays fights without a screen, to check how the enemies behave: node brain.mjs. A stand-in player walks about, or holds a corner.
import assert from 'node:assert/strict';
import { use, HALL, BLOCKS, START } from '../../apps/popshot/room.js';
import { makeSquad, LEVELS } from '../../apps/popshot/brain.js';
const dt = 1 / 30, R = (a, b) => a + Math.random() * (b - a);
const doll = () => ({ p: { x: 0, y: 0, z: 0 }, yaw: 0, dead: 0, flinch: 0, hp: 100, reset(x, y, z, hp) { Object.assign(this.p, { x, y, z }); this.hp = this.max = hp; this.dead = 0; }, at(x, y, z) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw); return [this.p.x + x * c + z * s, this.p.y + y, this.p.z - x * s + z * c]; } });
const buried = p => BLOCKS.some(b => p.x > b.min[0] + .03 && p.x < b.max[0] - .03 && p.z > b.min[2] + .03 && p.z < b.max[2] - .03 && p.y + 1 > b.min[1] && p.y + 1 < b.max[1]);
for (const room of ['range', 'arcade', 'desert']) for (const lv of [1, 2, 3]) {
  use(room); const s = makeSquad(), t0 = performance.now(); s.enter(HALL, BLOCKS, START); const built = performance.now() - t0; s.setLevel(lv);
  const q = [1, 2, 3, 4, 5].map(doll), me = { x: START[0], y: 0, z: START[1], eye: 1.62, fx: 0, fz: -1, speed: 0, crouch: false, dead: 0 }, seen = { fight: 0, move: 0, hide: 0, peek: 0, open: 0, check: 0, patrol: 0, flank: 0, most: 0 }; q.forEach(e => s.spawn(e, me, q, 100));
  let shots = 0, hits = 0, hp = 100, deaths = 0, first = 0, wait = 0, slow = 0, lives = [], born = 0, still = 0; const T = 150; let target = null, kills = 0, spawnSeen = 0;
  for (let t = 0; t < T; t += dt) {
    // The stand-in strolls between spots and fells someone every few seconds.
    if (!target || Math.hypot(target.x - me.x, target.z - me.z) < .3) target = Math.random() < .5 ? s.map.spots[Math.floor(R(0, s.map.spots.length))] : { x: me.x, z: me.z + .01, rest: t + 3 };
    if (!me.dead && target.y !== undefined && Math.hypot(target.x - me.x, target.z - me.z) > .3) { const l = Math.hypot(target.x - me.x, target.z - me.z), X = me.x + (target.x - me.x) / l * 3 * dt, Z = me.z + (target.z - me.z) / l * 3 * dt; if (s.map.here(X, 0, Z)) { me.x = X; me.z = Z; me.fx = (target.x - X) / l; me.fz = (target.z - Z) / l; me.speed = 3; } else target = null; } else { me.speed = 0; if (target?.rest < t) target = null; }
    if (me.dead) { if ((wait -= dt) <= 0) { me.dead = 0; hp = 100; born = t; me.x = START[0]; me.z = START[1]; } } else hp = Math.min(100, hp + dt * 4);
    const t1 = performance.now(); s.update(dt, me, { dark: false, shoot(e, dmg) { shots++; first ||= t; if (dmg && !me.dead) { hits++; hp -= dmg; if (hp <= 0) { me.dead = 1; wait = 2.2; deaths++; lives.push(t - born); } } }, say() {} }); slow = Math.max(slow, performance.now() - t1);
    let guns = 0; for (const e of q) { if (e.dead) { if ((e.dead += dt) > 1.6) s.spawn(e, me, q, 100); continue; } assert(!buried(e.p), `${room}: someone walked into a wall at ${JSON.stringify(e.p)}`); assert(Number.isFinite(e.yaw) && Number.isFinite(e.p.x)); const m = e.mind; seen[m.mode] += dt; if (m.mode === 'fight' && m.plan) seen[m.plan] += dt; if (m.role === 'flank') seen.flank += dt; if (m.plan === 'peek' || m.plan === 'open') guns++; if (Math.random() < dt * .1) { e.flinch = 1; s.hurt(e); } e.flinch = Math.max(0, e.flinch - dt * 5); if (Math.random() < dt * .1) { s.noise(me.x, me.y, me.z, 40); s.passed([me.x, 1.6, me.z], [me.fx, 0, me.fz], 20); } if (m.sees && !me.dead && Math.random() < dt * .12) { e.dead = 1; kills++; } } seen.most = Math.max(seen.most, guns); if (t < 1) me.dead = 0;
  }
  const all = T * 5, pc = k => Math.round(seen[k] / all * 100) + '%'; console.log(room.padEnd(7), LEVELS[lv].name.padEnd(9), `${s.map.spots.length} spots in ${built.toFixed(0)} ms, slowest frame ${slow.toFixed(1)} ms | first shot ${first.toFixed(1)} s, ${shots} shots, ${Math.round(hits / shots * 100)}% hit, killed you ${deaths} times, ${kills} felled | fight ${pc('fight')} move ${pc('move')} hide ${pc('hide')} peek ${pc('peek')} open ${pc('open')} flank ${pc('flank')} check ${pc('check')} patrol ${pc('patrol')}`);
  assert(shots > 20 && first > 0, 'they never fought'); assert(seen.hide > 5 && seen.peek > 5, 'they never used cover'); assert(s.map.spots.length > 300);
}
console.log('Popshot enemies: all good');
