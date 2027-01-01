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

export const LEGS = .9;
export const HEAL_WAIT = 5, HEAL_TIME = .5;

/**
 * The guns. `set` replaces the tuning panel's numbers (which are the L85A2's) and `by` multiplies them.
 * Each has eight parts of its own. The first five fitted, whichever they are, each add 10% damage on top of what their `fx` does.
 */
export const GUNS = {
  l85: {
    name: 'L85A2', kind: 'Assault rifle', note: 'Steady and accurate', mag: 30, set: {}, by: {},
    parts: {
      sight: { name: 'Dot sight', does: ['Raises 20% faster', 'Clear, open view'], fx: { raise: .8 } },
      muzzle: { name: 'Brake', does: ['35% less sideways kick'], fx: { drift: .65 } },
      barrel: { name: 'Long barrel', does: ['25% more range'], fx: { range: 1.25 } },
      grip: { name: 'Rail and grip', does: ['40% less climb'], fx: { rise: .6 } },
      mag: { name: 'Large magazine', does: ['48 rounds, not 30'], fx: { mag: 48 } },
      laser: { name: 'Green laser', does: ['40% tighter from the hip', 'A green dot where it points'], fx: { spread: .6 } },
      stock: { name: 'Padded butt', does: ['Settles 35% faster after a burst', 'A third less sway'], fx: { recover: 1.35, sway: .66 } },
      ammo: { name: 'Steel-core rounds', does: ['25% more damage far away', 'Green tracers'], fx: { far: 1.25 } },
    },
  },
  m4: {
    name: 'M4A1', kind: 'Assault rifle', note: 'Fast firing, kicks harder', mag: 30, set: { damage: 27, far: 20, near: 15, long: 30, rpm: 780 }, by: { raise: .9, rise: 1.02, drift: 1.35 },
    parts: {
      sight: { name: 'Tube dot sight', does: ['Raises 20% faster', 'Round, clear view'], fx: { raise: .8 } },
      muzzle: { name: 'Suppressor', does: ['No flash, far quieter', '25% less sideways kick'], fx: { drift: .75, quiet: true } },
      barrel: { name: 'Heavy barrel', does: ['30% more range'], fx: { range: 1.3 } },
      grip: { name: 'Slotted guard and stub grip', does: ['40% less climb'], fx: { rise: .6 } },
      mag: { name: '45-round magazine', does: ['45 rounds, not 30'], fx: { mag: 45 } },
      laser: { name: 'Rail laser', does: ['35% tighter from the hip', 'Gun up 20% sooner after a sprint'], fx: { spread: .65, ready: .8 } },
      stock: { name: 'Precision stock', does: ['15% less climb', 'Settles 30% faster after a burst'], fx: { rise: .85, recover: 1.3 } },
      ammo: { name: 'Match rounds', does: ['10% more from a headshot', '10% more range'], fx: { head: 1.1, range: 1.1 } },
    },
  },
  mp5: {
    name: 'MP5', kind: 'Submachine gun', note: 'Light, quick and calm up close', mag: 30, set: { damage: 25, far: 14, near: 9, long: 20, rpm: 800 }, by: { raise: .72, rise: .62, drift: .7, spread: .7, walk: 1.08 },
    parts: {
      sight: { name: 'Open reflex sight', does: ['Raises 20% faster', 'Almost no frame'], fx: { raise: .8 } },
      muzzle: { name: 'Fat suppressor', does: ['No flash, nearly silent', '20% less sideways kick'], fx: { drift: .8, quiet: true } },
      barrel: { name: 'Carbine barrel', does: ['35% more range'], fx: { range: 1.35 } },
      grip: { name: 'Slim guard and grip', does: ['30% less climb', '20% tighter from the hip'], fx: { rise: .7, spread: .8 } },
      mag: { name: '50-round drum', does: ['50 rounds, not 30'], fx: { mag: 50 } },
      laser: { name: 'Fast laser', does: ['45% tighter from the hip'], fx: { spread: .55 } },
      stock: { name: 'Light stock', does: ['Walks 35% faster while aiming', 'Gun up 30% sooner after a sprint'], fx: { aimWalk: 1.35, ready: .7 } },
      ammo: { name: 'Hot-loaded rounds', does: ['30% more damage far away', 'Amber tracers'], fx: { far: 1.3 } },
    },
  },
  r870: {
    name: 'Remington 870', kind: 'Pump shotgun', note: 'One shot up close, little beyond', mag: 6, pellets: 8, cone: 2.5, set: { damage: 17, far: 3.5, near: 5, long: 15, rpm: 76, head: 1.25 }, by: { raise: .85, rise: 5.2, drift: 2.4, spread: .5 },
    parts: {
      sight: { name: 'Open reflex sight', does: ['Raises 20% faster', 'A dot in place of the bead'], fx: { raise: .8 } },
      muzzle: { name: 'Tight choke', does: ['Shot spreads 30% less'], fx: { cone: .7 } },
      barrel: { name: 'Field barrel', does: ['30% more range'], fx: { range: 1.3 } },
      grip: { name: 'Slick pump', does: ['Pumps 25% faster', '20% less climb'], fx: { rpm: 1.25, rise: .8 } },
      mag: { name: 'Long tube', does: ['9 shells, not 6'], fx: { mag: 9 } },
      laser: { name: 'Barrel laser', does: ['Raises 10% faster', 'A red dot where it points'], fx: { raise: .9, spread: .6 } },
      stock: { name: 'Recoil pad', does: ['25% less climb', 'A third less sway'], fx: { rise: .75, sway: .66 } },
      ammo: { name: 'Magnum shells', does: ['20% more range', '40% more damage far away'], fx: { range: 1.2, far: 1.4 } },
    },
  },
  k98: {
    name: 'Kar98k', kind: 'Bolt-action rifle', note: 'One shot kills once a part is on', mag: 5, set: { damage: 94, far: 80, near: 26, long: 60, rpm: 46, head: 2 }, by: { raise: 1.15, rise: 5, drift: 1.5, spread: 1.5, walk: .97 },
    parts: {
      sight: { name: 'Scope', does: ['Four times closer', 'Fine cross in the middle'], fx: { zoom: 17 } },
      muzzle: { name: 'Muzzle brake', does: ['40% less climb'], fx: { rise: .6 } },
      barrel: { name: 'Match barrel', does: ['Full damage 30% further'], fx: { range: 1.3 } },
      grip: { name: 'Polished bolt', does: ['Works the bolt 25% faster', 'Raises 15% faster'], fx: { rpm: 1.25, raise: .85 } },
      mag: { name: 'Trench magazine', does: ['10 rounds, not 5', 'Takes two clips'], fx: { mag: 10 } },
      laser: { name: 'Clamp laser', does: ['50% tighter from the hip'], fx: { spread: .5 } },
      stock: { name: 'Cheek rest', does: ['Half the sway', 'Walks 20% faster while aiming'], fx: { sway: .5, aimWalk: 1.2 } },
      ammo: { name: 'Tracer rounds', does: ['15% more damage far away', 'Red tracers'], fx: { far: 1.15 } },
    },
  },
  g17: {
    name: 'Glock 17', kind: 'Pistol', side: true, note: 'Light, and out in an instant', mag: 17, set: { damage: 21, far: 12, near: 9, long: 22, rpm: 420 }, by: { raise: .55, rise: 1.5, drift: .9, spread: .75, walk: 1.1, ready: .6 },
    parts: {
      sight: { name: 'Micro dot', does: ['Raises 20% faster', 'A dot in place of the notch'], fx: { raise: .8 } },
      muzzle: { name: 'Suppressor', does: ['No flash, far quieter', '20% less sideways kick'], fx: { drift: .8, quiet: true } },
      barrel: { name: 'Threaded barrel', does: ['30% more range'], fx: { range: 1.3 } },
      grip: { name: 'Stippled grip', does: ['35% less climb'], fx: { rise: .65 } },
      mag: { name: '33-round magazine', does: ['33 rounds, not 17'], fx: { mag: 33 } },
      laser: { name: 'Frame laser', does: ['45% tighter from the hip'], fx: { spread: .55 } },
      stock: { name: 'Wire stock', does: ['A third less sway', 'Settles 30% faster after a burst'], fx: { sway: .66, recover: 1.3 } },
      ammo: { name: 'Hot-loaded rounds', does: ['30% more damage far away', 'Amber tracers'], fx: { far: 1.3 } },
    },
  },
  deagle: {
    name: 'Desert Eagle', kind: 'Heavy pistol', side: true, note: 'Loud. Two shots will do', mag: 7, set: { damage: 54, far: 34, near: 14, long: 30, rpm: 190, head: 1.9 }, by: { raise: .75, rise: 4.6, drift: 2, walk: 1.05, ready: .75 },
    parts: {
      sight: { name: 'Open reflex sight', does: ['Raises 20% faster', 'Almost no frame'], fx: { raise: .8 } },
      muzzle: { name: 'Muzzle brake', does: ['35% less climb'], fx: { rise: .65 } },
      barrel: { name: 'Ten-inch barrel', does: ['30% more range'], fx: { range: 1.3 } },
      grip: { name: 'Rubber grips', does: ['25% less climb', 'Raises 10% faster'], fx: { rise: .75, raise: .9 } },
      mag: { name: 'Ten-round magazine', does: ['10 rounds, not 7'], fx: { mag: 10 } },
      laser: { name: 'Under-barrel laser', does: ['50% tighter from the hip'], fx: { spread: .5 } },
      stock: { name: 'Wire stock', does: ['Half the sway', 'Settles 25% faster'], fx: { sway: .5, recover: 1.25 } },
      ammo: { name: 'Magnum rounds', does: ['20% more damage far away', '10% more range'], fx: { far: 1.2, range: 1.1 } },
    },
  },
};
/** What a gun is carried as. */
export const MAINS = Object.keys(GUNS).filter(k => !GUNS[k].side), SIDES = Object.keys(GUNS).filter(k => GUNS[k].side);
/**
 * Something for close up. `time`: seconds for a whole swing. `lands`: when in it the blow falls (0 to 1). `arc`: how far off the middle it
 * reaches, as a cosine. `all`: hits everyone in the arc. `back`: times the damage from behind. `push`: how far it knocks them. `breaks`: damage to scenery.
 */
export const BLADES = {
  knife: { name: 'Combat knife', note: 'Quickest. Kills from behind', time: .46, lands: .34, reach: 2, arc: .72, damage: 62, back: 4, push: .4, breaks: 30, sound: 'flesh' },
  crowbar: { name: 'Crowbar', note: 'Breaks anything that can break', time: .66, lands: .42, reach: 2.25, arc: .66, damage: 84, back: 1.5, push: 1.4, breaks: 160, sound: 'metal' },
  bat: { name: 'Cricket bat', note: 'Slow. Hits everyone in front', time: .92, lands: .44, reach: 2.55, arc: .4, damage: 115, back: 1, push: 3.4, all: true, breaks: 90, sound: 'wood' },
};
/** What a game starts with. Anything missing or out of place goes back to the first choice. */
export function loadout(l = {}) { const ok = (k, list) => list.includes(l[k]) ? l[k] : list[0]; return { main: ok('main', MAINS), side: ok('side', SIDES), blade: ok('blade', Object.keys(BLADES)) }; }
/** Where a gun or blade is on the picture sheet, guns.webp, as a style. */
const PICS = [...Object.keys(GUNS), ...Object.keys(BLADES)];
export const picAt = id => `background-position:0 ${PICS.indexOf(id) * 100 / (PICS.length - 1)}%`;
export const SLOTS = ['sight', 'muzzle', 'barrel', 'grip', 'mag', 'laser', 'stock', 'ammo'];
export const PRICES = [500, 1000, 1500, 1500, 1500, 2000, 2000, 2000];
export const ALL = { sight: true, muzzle: true, barrel: true, grip: true, mag: true, laser: true, stock: true, ammo: true };
/** A gun with some parts fitted. `on` is true for all of them, or { sight: true, ... }. */
export function fit(t, on, id = 'l85') {
  const G = GUNS[id]; on = on === true ? ALL : on || {}; const g = { ...t, ...G.set, id, mag: G.mag, pellets: G.pellets || 1, cone: G.cone || 0, quiet: false, zoom: 0 };
  for (const k in G.by) g[k] *= G.by[k];
  const have = SLOTS.filter(k => on[k]); g.parts = have.length;
  for (const k of have) for (const [f, v] of Object.entries(G.parts[k].fx)) { if (f === 'range') { g.near *= v; g.long *= v; } else if (f === 'mag' || f === 'quiet' || f === 'zoom') g[f] = v; else g[f] *= v; }
  const d = 1 + Math.min(5, have.length) * .1; g.damage *= d; g.far *= d; return g;
}

/** Paint for each gun, earned by kills made with that gun. The pictures are in gun.js, in this order. */
export const FINISHES = [{ name: 'Factory', at: 0 }, { name: 'Harbour', at: 10 }, { name: 'Rust Belt', at: 25 }, { name: 'Tiger', at: 50 }, { name: 'Carbon', at: 90 }, { name: 'Gold', at: 140 }, { name: 'Damascus', at: 200 }];
/** The finish that this many kills has just earned, or nothing. */
export const finishAt = n => FINISHES.find(f => f.at && f.at === n) || null;

/** Kills in a row without dying. Kills made by one of these don't count towards the next. */
export const STREAKS = [
  { id: 'lights', at: 3, name: 'Lights Up', does: 'See them through walls', secs: 8 },
  { id: 'dark', at: 4, name: 'Blackout', does: 'The lamps go out. Only you can see', secs: 10 },
  { id: 'crate', at: 5, name: 'Supply Drop', does: 'A full gun upgrade. Reach it first', secs: 15 },
  { id: 'gull', at: 7, name: 'Tin Gull', does: 'A small drone hunts one enemy', secs: 0 },
  { id: 'tide', at: 10, name: 'High Tide', does: 'A wave is coming. Get off the floor', secs: 4 },
];
/** What a kill earns: the streak that starts at exactly this many, or nothing. It doesn't start again after ten. */
export const earned = n => STREAKS.find(s => s.at === n) || null;
/** What the next one is, and how many more kills it needs. */
export const upNext = n => { const s = STREAKS.find(q => q.at > n); return s ? { ...s, left: s.at - n } : null; };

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
export function score(zone, metres, melee) {
  const out = [['Kill', POINTS.kill]]; if (melee) { out.push(['Up close', POINTS.head]); return out; }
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
