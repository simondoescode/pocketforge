// Where everything on the farm stands. The rules and the picture both read this, so what you see is what you hit.
// x runs right, y up and z towards you. The camera rolls along a track at the front of the set and turns as it goes.
export const TICK = 1 / 12;   // the rules move the birds twelve times a second, and the picture glides between
export const EYE = 2.2, TILT = -0.05, TURN = 0.58, TRACK = 7;

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const ground = (x, z) => {
  const back = smooth(-29, -72, z);
  const roll = 0.55 * Math.sin(x * 0.11 + z * 0.07) + 0.45 * Math.sin(x * 0.053 - z * 0.12 + 1.7);
  return back * (5.4 + roll * 2) + smooth(-26, -34, z) * roll * 0.5;
};

// pan runs from -1 (far left) to 1 (far right)
export function camera(pan) {
  const a = pan * TURN;
  return { x: pan * TRACK, y: EYE, z: 0, a, fx: Math.sin(a), fz: -Math.cos(a) };
}
// The pan that puts a place in the middle of the screen.
export function panTo(x, z) {
  let lo = -1, hi = 1;
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2, c = camera(m); if ((x - c.x) * -c.fz + z * c.fx > 0) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

export const AT = {
  barn: { x: 4, z: -26 }, bell: { x: 4, y: 6.35, z: -23.4 },
  windmill: { x: -27, z: -46, hub: 7.3, sail: 3.1, front: -44.3 },
  tower: { x: 25, z: -40, tap: { x: 25, y: 3.7, z: -38.1 } },
  tractor: { x: 16, z: -22, pipe: { x: 14.75, y: 2.75, z: -21.6 } },
  scarecrow: { x: -4.5, z: -20 },
  line: { x0: -10.2, x1: -6.6, z: -13.2, y: 2.35 },
  trough: { x: 12.5, z: -13.2 }, mud: { x0: 9.6, x1: 15.2 },
  coop: { x: -17, z: -20 }, hedge: { x0: -28, x1: -11, z: -28 },
  wall: { x0: -20, x1: -12.6, z: -14.6 }, bale: { x: -1.4, z: -14 }, barrel: { x: 8.2, z: -13 },
  burrow: { x: -0.6, z: -19 }
};

// Hiding places: x, depth, height of the hen's feet while hidden and while up.
export const COVER = [
  { x: -1.4, z: -14.8, y0: -0.7, y1: 0.5 }, { x: 8.2, z: -13.05, y0: -0.6, y1: 0.45 }, { x: 12.5, z: -14, y0: -0.8, y1: 0.25 },
  { x: -18, z: -15.3, y0: -0.8, y1: 0.38 }, { x: -14.4, z: -15.3, y0: -0.8, y1: 0.38 },
  { x: -23, z: -29, y0: -0.4, y1: 1.15 }, { x: -14, z: -29, y0: -0.4, y1: 1.15 },
  { x: 4, z: -23.3, y0: 1.7, y1: 2.95 }, { x: 17, z: -23.2, y0: 0, y1: 1.45 }, { x: -17, z: -21.4, y0: 0.9, y1: 2.2 }
];
// The barn roof is the stage for the talent show.
export const ROOF = [-3.1, -1.9, -0.7, 0.7, 1.9, 3.1].map(d => ({ x: 4 + d, z: -24.6, y0: 5.6 - Math.abs(d) * 0.62 - 1.6, y1: 5.55 - Math.abs(d) * 0.62 }));

export const TREES = [[-7.5, -31, 1.25], [11.5, -31, 1.15], [-12, -38, 1.3], [16, -45, 1.3], [33, -34, 1.35], [-35, -36, 1.4], [30, -28, 1.1], [-25, -22, 1.2]];

// Solid things a cork can't pass through: [x0, x1, y0, y1, z0, z1]
export const SOLID = [
  [0.1, 7.9, 0, 3.4, -29, -23], [1.6, 6.4, 3.4, 4.9, -29, -23.6], [-18.6, -15.4, 0, 2.1, -21.2, -18.9], [-28, -11, 0, 1.45, -28.7, -27.3],
  [-20, -12.6, 0, 0.85, -14.9, -14.3], [-2.4, -0.4, 0, 0.95, -14.5, -13.5], [7.75, 8.65, 0, 1.05, -13, -12.55], [11.4, 13.6, 0, 0.72, -13.6, -12.8],
  [14.7, 18.2, 0.3, 1.75, -22.8, -21.4], [23.4, 26.6, 3.8, 7.6, -41.6, -38.4], [-28.8, -25.2, 2, 7.6, -47.6, -44.6]
];

// What each of those is made of, in the same order, and what a stray cork runs into: { what, x, y, z }, or null for open sky.
const MADE = ['wood', 'wood', 'wood', 'leaf', 'stone', 'straw', 'hollow', 'metal', 'metal', 'metal', 'stone'];
export function struck(pan, dir) {
  const c = camera(pan), o = [c.x, c.y, c.z], d = [dir.x, dir.y, dir.z]; let best = null, near = 90; const offer = (t, what) => { if (t > 0.5 && t < near) { near = t; best = what; } };
  SOLID.forEach((s, n) => { let lo = 0, hi = 90; for (let i = 0; i < 3; i++) { if (Math.abs(d[i]) < 1e-9) { if (o[i] < s[i * 2] || o[i] > s[i * 2 + 1]) return; continue; } const a = (s[i * 2] - o[i]) / d[i], b = (s[i * 2 + 1] - o[i]) / d[i]; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b)); } if (lo <= hi) offer(lo, MADE[n]); });
  const globe = (x, y, z, r, what) => { const q = [x - o[0], y - o[1], z - o[2]], t = q[0] * d[0] + q[1] * d[1] + q[2] * d[2], off = q[0] ** 2 + q[1] ** 2 + q[2] ** 2 - t * t; if (off < r * r) offer(t - Math.sqrt(r * r - off), what); };
  for (const [x, z, s] of TREES) globe(x, ground(x, z) + 2.6 * s, z, 1.35 * s, 'leaf'); globe(2.2, 0.95, -14.2, 0.5, 'wood'); globe(AT.scarecrow.x, 1.2, AT.scarecrow.z, 0.7, 'straw');
  for (let t = 3; t < Math.min(near, 80); t += 0.5) if (o[1] + d[1] * t < ground(o[0] + d[0] * t, o[2] + d[2] * t)) { offer(t, 'earth'); break; }
  return best && { what: best, x: o[0] + d[0] * near, y: o[1] + d[1] * near, z: o[2] + d[2] * near };
}
