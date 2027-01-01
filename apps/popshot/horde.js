// Zombies: the rounds, how each one hunts, and what you can buy. Nothing here draws anything, so sources/popshot/horde.mjs can play it without a screen.
const R = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), turnTo = (a, b, k) => a + clamp(Math.atan2(Math.sin(b - a), Math.cos(b - a)), -k, k);
const STEP = .5;

export const count = n => Math.min(60, 4 + n * 3);
export const health = n => Math.round(n <= 10 ? 60 + 28 * (n - 1) : 312 * 1.1 ** (n - 10));
export const blow = n => Math.min(45, 20 + n * 1.5);
export const PAY = { hit: 10, kill: 60, head: 100, brute: 300 };
/** What the crate sells. Gun prices are by gun. */
export const GOODS = {
  ammo: { name: 'Ammo', does: 'Fills both guns', price: () => 300 },
  power: { name: 'Hotter rounds', does: l => [`50% more damage`, '125% more damage', 'Three and a half times the damage'][l] || 'As hot as they get', price: l => [1500, 3000, 5000][l] },
  vest: { name: 'Armour', does: 'Fills your armour', price: () => 500 },
  armour: { name: 'Thick skin', does: 'Health up from 100 to 160', price: l => l ? null : 1200 },
  hands: { name: 'Quick hands', does: 'Reload a third faster', price: l => l ? null : 1000 },
  boots: { name: 'Light boots', does: 'Move an eighth faster', price: l => l ? null : 1000 },
  wind: { name: 'Second wind', does: 'Get back up once', price: l => l ? null : 2000 },
};
export const GUN_PRICE = { l85: 900, m4: 1200, mp5: 800, r870: 900, k98: 800, g17: 500, deagle: 700 };
export const POWER = [1, 1.5, 2.25, 3.5];
/** What the fallen sometimes leave behind. */
export const DROPS = { full: { name: 'Full pockets', does: 'All ammo back', secs: 0 }, glass: { name: 'Glass bones', does: 'One hit fells anything', secs: 20 }, pay: { name: 'Double pay', does: 'Twice the points', secs: 30 }, quiet: { name: 'Quiet, please', does: 'Everything drops where it stands', secs: 0 } };

export function makeHorde() {
  let map, cost, field = 0, goal = null, me, env, list = []; const s = { on: false, round: 0, phase: 'rest', t: 0, due: 0, alive: 0, most: 10, drops: [], crate: null, sinceDrop: 0, glass: 0, pay: 0 };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), living = () => list.filter(z => !z.dead && z.in);
  const open = (a, b) => { const l = dist(a, b), n = Math.ceil(l / .2); let y = a.y; for (let i = 1; i <= n; i++) { const t = i / n, h = map.here(a.x + (b.x - a.x) * t, y, a.z + (b.z - a.z) * t); if (!h || Math.abs(h.y - y) > STEP) return false; y = h.y; } return true; };
  /** How far every spot is from the player, on foot. Everyone just walks downhill on this. */
  function flood() {
    const from = map.near(me.x, me.y, me.z); if (!from) return; goal = from; cost.fill(1e9); cost[from.i] = 0; const ring = [[from]], W = .25;
    for (let b = 0; b < ring.length; b++) { const l = ring[b]; if (!l) continue; for (let k = 0; k < l.length; k++) { const n = l[k], c = cost[n.i]; if (Math.floor(c / W) < b) continue; for (const m of n.to) { const g = c + Math.hypot(m.x - n.x, m.z - n.z) * (m.wall ? 1.15 : 1); if (g < cost[m.i] - 1e-6) { cost[m.i] = g; (ring[Math.floor(g / W)] ||= []).push(m); } } } }
  }
  /** Somewhere they can come up: a walk away, not on top of anyone, and better where you aren't looking. */
  function door(near) {
    let best = null, top = -9e9; for (let i = 0; i < 60; i++) { const n = map.spots[Math.floor(Math.random() * map.spots.length)], c = cost[n.i], d = dist(n, me); if (c > 60 || d < 6.5 || n.wall > 2) continue; if (living().some(z => dist(z.p, n) < 1.2)) continue; const ahead = ((n.x - me.x) * me.fx + (n.z - me.z) * me.fz) / d, v = -Math.abs(c - near) * .5 - Math.max(0, ahead) * (d < 11 ? 5 : 1) + R(0, 4); if (v > top) { top = v; best = n; } }
    return best || map.spots[Math.floor(Math.random() * map.spots.length)];
  }
  function raise(z, kind) {
    const n = s.round, e = door(R(11, 19)), runs = kind !== 'brute' && Math.random() < clamp((n - 3) * .13, 0, .75); if (kind !== 'brute' && runs) kind = 'runner';
    z.reset(e.x, e.y, e.z, Math.round(health(n) * (kind === 'brute' ? 4 + n * .15 : runs ? .8 : 1)), kind); z.in = true; z.yaw = Math.atan2(-(me.x - e.x), -(me.z - e.z));
    z.h = { speed: kind === 'brute' ? 1.55 : runs ? R(3.3, 4) : Math.min(2.5, R(.85, 1.25) + n * .07), vx: 0, vz: 0, aim: null, think: 0, wait: 0, hitAt: false, far: 0, groan: R(.5, 5), stuck: 0, lx: e.x, lz: e.z, side: R(-1, 1) }; env.rise(z);
  }
  function start(n) { s.round = n; s.phase = 'fight'; s.due = count(n); s.total = s.due; s.brutes = n % 5 ? 0 : Math.ceil(n / 5); s.next = .5; env.round(n); }
  const leave = z => { z.in = false; };
  return Object.assign(s, {
    enter(m) { map = m; cost = new Float32Array(Math.max(...map.all.map(n => n.i)) + 1); goal = null; },
    begin(people, most) { list = people; for (const z of list) { z.in = false; } Object.assign(s, { on: true, round: 0, phase: 'rest', t: 4, due: 0, most, drops: [], crate: null, sinceDrop: 0, glass: 0, pay: 0 }); field = 0; },
    left: () => s.due + living().length,
    /** One is down. Sometimes it leaves something. */
    fell(z) {
      leave(z); s.sinceDrop++; if (s.drops.length < 2 && s.sinceDrop > 5 && Math.random() < .035 + s.sinceDrop * .002) { s.sinceDrop = 0; const k = Object.keys(DROPS)[Math.floor(Math.random() * 4)], n = map.near(z.p.x, z.p.y, z.p.z); s.drops.push({ k, x: n.x, y: n.y, z: n.z, t: 22 }); env.drop(s.drops.at(-1)); }
    },
    /** A leg shot can take one off its feet. */
    legs(z, share) { if (!z.crawling && z.kind !== 'brute' && Math.random() < share * 1.1) { z.crawling = true; z.h.speed = R(.75, 1.1); } },
    /** Where the crate comes down: a fair walk away, on open floor. */
    place() { let best = null, top = -9; for (let i = 0; i < 80; i++) { const n = map.spots[Math.floor(Math.random() * map.spots.length)], c = cost[n.i]; if (c > 60 || n.wall || n.y > .6) continue; const v = -Math.abs(c - 9) + (s.crate ? Math.min(6, dist(n, s.crate)) : 0) + R(0, 3); if (v > top) { top = v; best = n; } } s.crate = best && { x: best.x, y: best.y, z: best.z }; return s.crate; },
    update(dt, player, world) {
      me = player; env = world; if (!s.on) return; if ((field -= dt) <= 0) { field = .22; flood(); } s.glass = Math.max(0, s.glass - dt); s.pay = Math.max(0, s.pay - dt);
      for (const d of s.drops) { d.t -= dt; if (!me.dead && dist(d, me) < 1.1 && Math.abs(d.y - me.y) < 1.5) { d.t = 0; if (DROPS[d.k].secs) s[d.k] = DROPS[d.k].secs; env.take(d.k); } } s.drops = s.drops.filter(d => d.t > 0);
      const up = living(); s.alive = up.length;
      if (s.phase === 'rest') { s.t -= dt; if (s.t <= 0) start(s.round + 1); } else if (!me.dead) {
        if (s.due > 0 && (s.next -= dt) <= 0 && up.length < s.most) { const z = list.find(q => !q.in && (!q.dead || q.dead > 2.5)); if (z) { const brute = s.brutes > 0 && s.due <= s.total * .6; if (brute) s.brutes--; s.due--; raise(z, brute ? 'brute' : 'walker'); s.next = Math.max(.35, 1.9 - s.round * .12) * R(.6, 1.3); } }
        if (!s.due && !up.length) { s.phase = 'rest'; s.t = 12; env.clear(s.round); }
      }
      for (const z of up) {
        const h = z.h, p = z.p, gap = dist(p, me), high = Math.abs(me.y - p.y), scale = z.size || 1;
        if (z.rise > 0) { z.v = z.vf = 0; continue; }
        h.groan -= dt; if (h.groan <= 0) { h.groan = R(3, 9); env.groan(z); }
        // Where to go next: straight at you if the floor is clear, or a few steps down the slope of the field.
        if ((h.think -= dt) <= 0) {
          h.think = R(.12, .22); if (gap < 9 && high < .6 && open(p, me)) h.aim = null, h.straight = true; else {
            h.straight = false; let n = map.here(p.x, p.y, p.z) || map.near(p.x, p.y, p.z), far = n; for (let k = 0; k < 7 && n; k++) { let b = n; for (const m of n.to) if (cost[m.i] < cost[b.i]) b = m; if (b === n) break; n = b; if (k < 2 || open(p, n)) far = n; else break; } h.aim = far; }
        }
        const to = h.straight || !h.aim ? me : h.aim, dx = to.x - p.x, dz = to.z - p.z, l = Math.hypot(dx, dz) || 1, reach = (z.kind === 'brute' ? 1.75 : z.crawling ? 1.15 : 1.35) + (me.y - p.y > .5 ? .7 : 0), close = gap < reach && high < 2.5;
        let sp = h.speed * (world.dark ? .4 : 1) * (z.flinch > .2 ? .35 : 1) * (z.swing > 0 ? .3 : 1); if (me.dead) sp *= .25; if (gap < reach * .75 && high < 1) sp = 0;
        let wx = dx / l * sp, wz = dz / l * sp; if (!h.straight && l < .15) wx = wz = 0;
        // They weave a little, and keep out of each other's way.
        if (gap > 2.5) { const a = Math.sin((h.wob = (h.wob || R(0, 9)) + dt * 1.3)) * .22 * h.side; [wx, wz] = [wx * Math.cos(a) - wz * Math.sin(a), wx * Math.sin(a) + wz * Math.cos(a)]; }
        for (const o of up) if (o !== z) { const ax = p.x - o.p.x, az = p.z - o.p.z, d = Math.hypot(ax, az) || .01, room = .72 * scale; if (d < room) { const k = (room - d) / room * 2.4; wx += ax / d * k; wz += az / d * k; } }
        const e = 1 - Math.exp(-dt * 7); h.vx += (wx - h.vx) * e; h.vz += (wz - h.vz) * e;
        const go = (x, n) => { const q = map.here(x, p.y, n); if (!q || Math.abs(q.y - p.y) > STEP) return false; p.x = x; p.z = n; p.y += (q.y - p.y) * (1 - Math.exp(-dt * 12)); return true; };
        if (!map.here(p.x, p.y, p.z)) { const n = map.near(p.x, p.y, p.z); if (n) { const a = Math.min(1, dt * 4); p.x += (n.x - p.x) * a; p.z += (n.z - p.z) * a; p.y += (n.y - p.y) * a; } } else if (!go(p.x + h.vx * dt, p.z + h.vz * dt) && !go(p.x + h.vx * dt, p.z)) go(p.x, p.z + h.vz * dt);
        // Arm's length is as near as they get.
        { const ax = p.x - me.x, az = p.z - me.z, d = Math.hypot(ax, az) || .01, keep = .92 * scale; if (d < keep && high < 1.2) go(p.x + ax / d * (keep - d), p.z + az / d * (keep - d)); }
        const face = gap < 3 ? Math.atan2(-(me.x - p.x), -(me.z - p.z)) : Math.hypot(h.vx, h.vz) > .15 ? Math.atan2(-h.vx, -h.vz) : z.yaw; z.yaw = turnTo(z.yaw, face, dt * 5);
        z.vf = Math.hypot(h.vx, h.vz); z.v = 0;
        // A swipe takes a moment to land, so stepping back in time saves you.
        h.wait -= dt; if (z.swing > 0) { z.swing += dt / (z.kind === 'brute' ? 1.1 : .85); if (!h.done && z.swing > .5) { h.done = true; if (!me.dead && gap < reach + .3 && high < 2.5) env.hit(z, Math.round(blow(s.round) * (z.kind === 'brute' ? 1.8 : z.crawling ? .7 : 1))); else env.miss(z); } if (z.swing >= 1) { z.swing = 0; h.wait = R(.25, .7); } } else if (close && h.wait <= 0 && !me.dead && z.flinch < .6) { z.swing = .01; h.done = false; z.arm = Math.random() < .5 ? 0 : 1; }
        // Anyone who gets nowhere for a while goes back down and comes up somewhere better.
        h.stuck += dt; if (Math.hypot(p.x - h.lx, p.z - h.lz) > 1.5 || gap < 2.5) { h.stuck = 0; h.lx = p.x; h.lz = p.z; } if (h.stuck > 9 && !world.dark) { const n = door(12); z.p.x = n.x; z.p.y = n.y; z.p.z = n.z; h.lx = n.x; h.lz = n.z; h.stuck = 0; h.vx = h.vz = 0; z.rise = 1; s.lost = (s.lost || 0) + 1; env.rise(z); }
      }
    },
  });
}
