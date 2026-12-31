// Popshot's numbers and sums. Nothing here touches the screen, so it runs in Node too (sources/popshot/rules.mjs).

/** Every value the tuning panel can change. [start, min, max, step, label, unit] */
export const KNOBS = {
  Aim: {
    raise: [290, 80, 600, 10, 'Raise time', 'ms'],
    fov: [75, 60, 100, 1, 'View, from the hip', '°'],
    aimFov: [38, 25, 70, 1, 'View, aimed', '°'],
    look: [1, .2, 3, .05, 'Look speed', '×'],
    aimLook: [.6, .2, 1.5, .05, 'Look speed, aimed', '×'],
    spread: [2.4, 0, 6, .1, 'Hip spread', '°'],
  },
  Kick: {
    rise: [.62, 0, 2, .02, 'Climb per shot', '°'],
    drift: [.26, 0, 1.5, .02, 'Sideways kick', '°'],
    recover: [7, 0, 20, .5, 'Recovery', ''],
    punch: [1, 0, 3, .05, 'Gun punch', '×'],
    spring: [210, 60, 500, 10, 'Gun spring', ''],
    shake: [1, 0, 3, .05, 'Camera shake', '×'],
  },
  Assist: {
    slow: [.55, .2, 1, .05, 'Speed near a target', '×'],
    slowArc: [2.5, 0, 8, .1, 'How near', '°'],
    follow: [.35, 0, 1, .05, 'Follow a target', '×'],
  },
  Move: {
    walk: [4, 2, 8, .1, 'Run speed', 'm/s'],
    sprint: [1.5, 1, 2.2, .05, 'Sprint', '×'],
    aimWalk: [.5, .2, 1, .05, 'Speed while aiming', '×'],
    ready: [200, 0, 500, 10, 'Gun up after a sprint', 'ms'],
    sway: [1, 0, 3, .05, 'Gun lag and bob', '×'],
  },
  Gun: {
    damage: [30, 5, 100, 1, 'Damage, near', ''],
    far: [22, 1, 100, 1, 'Damage, far', ''],
    near: [18, 2, 40, 1, 'Near range', 'm'],
    long: [32, 5, 60, 1, 'Far range', 'm'],
    rpm: [650, 200, 1200, 10, 'Shots per minute', ''],
    head: [1.5, 1, 4, .05, 'Headshot', '×'],
  },
};
export const defaults = () => Object.fromEntries(Object.values(KNOBS).flatMap(g => Object.entries(g).map(([k, v]) => [k, v[0]])));

export const MAG = 30;
export const LEGS = .9;
export const HEAL_WAIT = 5, HEAL_TIME = .5;

/** Every part adds 10% damage on top of what it does itself. Prices are for the order they are bought in. */
export const PARTS = {
  sight: { name: 'Dot sight', does: ['Raises 20% faster', 'Clear, open view'] },
  muzzle: { name: 'Brake', does: ['35% less sideways kick'] },
  barrel: { name: 'Long barrel', does: ['25% more range'] },
  grip: { name: 'Rail and grip', does: ['40% less climb'] },
  mag: { name: 'Large magazine', does: ['48 rounds, not 30'] },
};
export const PRICES = [500, 1000, 1500, 1500, 1500];
export const ALL = { sight: true, muzzle: true, barrel: true, grip: true, mag: true };
/** The gun with some parts fitted. `on` is true for all of them, or { sight: true, ... }. */
export function fit(t, on) {
  on = on === true ? ALL : on || {}; const n = Object.keys(PARTS).filter(k => on[k]).length, d = 1 + n * .1, r = on.barrel ? 1.25 : 1;
  return { ...t, parts: n, damage: t.damage * d, far: t.far * d, near: t.near * r, long: t.long * r, raise: t.raise * (on.sight ? .8 : 1), rise: t.rise * (on.grip ? .6 : 1), drift: t.drift * (on.muzzle ? .65 : 1), mag: on.mag ? MAG * 1.6 : MAG };
}

/** Full damage up to the near range, then a straight-line drop to the far range. */
export function damageAt(g, metres, zone) {
  const k = Math.min(1, Math.max(0, (metres - g.near) / Math.max(.01, g.long - g.near)));
  return (g.damage + (g.far - g.damage) * k) * (zone === 'head' ? g.head : zone === 'legs' ? LEGS : 1);
}
export const hitsToKill = (g, metres, health, zone = 'body') => Math.ceil(health / damageAt(g, metres, zone) - 1e-9);
/** Seconds from the first hit to the last with the trigger held. */
export const timeToKill = (g, metres, health, zone) => (hitsToKill(g, metres, health, zone) - 1) * 60 / g.rpm;

/** The sideways part of the kick: a pattern that can be learnt, the same in every magazine. */
const SIDE = [.1, .3, .55, .6, .35, -.1, -.5, -.8, -.9, -.6, -.2, .3, .7, .95, 1, .7, .2, -.3, -.7, -.9, -.6, -.1, .4, .8, .9, .5, 0, -.5, -.8, -.4];
export function kick(g, shot, rand = Math.random) {
  shot = Math.max(0, Math.floor(shot) || 0);   // a pause winds the pattern back by part of a shot
  return {
    up: g.rise * (shot === 0 ? 1.25 : shot < 8 ? 1 : .72) * (.92 + rand() * .16),
    side: g.drift * SIDE[shot % SIDE.length] + g.drift * (rand() - .5) * .35,
  };
}

export const POINTS = { kill: 100, head: 50, long: 25 };
export function score(zone, metres) {
  const out = [['Kill', POINTS.kill]];
  if (zone === 'head') out.push(['Headshot', POINTS.head]);
  if (metres > 20) out.push(['Long shot', POINTS.long]);
  return out;
}

/** Health after dt seconds. `calm` is how long since the last hit. */
export function heal(hp, max, calm, dt) {
  return calm >= HEAL_WAIT && hp < max ? Math.min(max, hp + max / HEAL_TIME * dt) : hp;
}

/** Ray against a box {min:[3],max:[3]}. Returns distance and the face hit, or null. */
export function rayBox(o, d, b, far = 1e9) {
  let t0 = 0, t1 = far, axis = -1, sign = 0;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-9) { if (o[i] < b.min[i] || o[i] > b.max[i]) return null; continue; }
    let a = (b.min[i] - o[i]) / d[i], c = (b.max[i] - o[i]) / d[i], s = -1;
    if (a > c) { [a, c] = [c, a]; s = 1; }
    if (a > t0) { t0 = a; axis = i; sign = s; }
    if (c < t1) t1 = c;
    if (t0 > t1) return null;
  }
  return axis < 0 ? null : { t: t0, axis, sign };
}

/** Ray against an upright or tilted capsule from a to b. Returns the distance, or null. */
export function rayCapsule(o, d, a, b, r) {
  const ba = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], oa = [o[0] - a[0], o[1] - a[1], o[2] - a[2]];
  const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  const baba = dot(ba, ba), bard = dot(ba, d), baoa = dot(ba, oa), rdoa = dot(d, oa), oaoa = dot(oa, oa);
  const A = baba - bard * bard, B = baba * rdoa - baoa * bard, C = baba * oaoa - baoa * baoa - r * r * baba;
  let h = B * B - A * C;
  if (A > 1e-9 && h >= 0) {
    const t = (-B - Math.sqrt(h)) / A, y = baoa + t * bard;
    if (y > 0 && y < baba) return t > 0 ? t : null;
    const oc = y <= 0 ? oa : [o[0] - b[0], o[1] - b[1], o[2] - b[2]];
    const b2 = dot(d, oc), c2 = dot(oc, oc) - r * r; h = b2 * b2 - c2;
    if (h > 0) { const q = -b2 - Math.sqrt(h); return q > 0 ? q : null; }
  }
  return null;
}
