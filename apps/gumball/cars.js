// The garage. Every car points along +x, with its tyres touching the ground at y = -0.74.
// A car body is a smooth skin worked out from a few lines drawn along its length: the bonnet and boot
// line, how wide it is, and the roofline. Pillars, stripes and door lines are patches laid on that skin.
import * as T from './vendor/three.js';
import { part as P, merge, box, ball, tube, ring, slab, lathe, picture } from './shapes.js';
import { LOOKALIKES, LOOKS } from './lookalikes.js';

// `stars` or `keys` it takes to unlock, and how it drives for big drivers.
export const CARS = [
  { id: 'pip', kind: 'City', name: 'Pip', color: '#c8102e', stars: 0, speed: 1, pull: 1, spin: 1, grip: 1, heavy: 1, says: 'Easy to drive' },
  { id: 'crumpet', kind: 'Classic', name: 'Crumpet', color: '#7fc4ea', stars: 0, speed: 0.95, pull: 1, spin: 1.2, grip: 1.05, heavy: 0.75, wobble: 1, says: 'Wobbly, squeaky and always late for tea' },
  { id: 'blaze', kind: 'Muscle', name: 'Blaze', color: '#e8590c', stars: 3, speed: 1.05, pull: 1.3, spin: 0.92, grip: 0.62, heavy: 1.15, says: 'Lots of power, smoky tyres' },
  { id: 'button', kind: 'Classic', name: 'Button', color: '#8fd0b2', stars: 5, speed: 0.96, pull: 0.98, spin: 1.12, grip: 1.05, heavy: 0.85, says: 'Small, round and cheerful' },
  { id: 'sprinkles', kind: 'Sports', name: 'Drifter', color: '#1f5fd0', stars: 7, speed: 1, pull: 1.05, spin: 1.3, grip: 1.15, heavy: 0.85, says: 'Light, and flips quickly' },
  { id: 'poppy', kind: 'Classic', name: 'Poppy', color: '#b3122a', stars: 10, speed: 1.03, pull: 1.12, spin: 1.2, grip: 1, heavy: 0.8, says: 'No roof, wind in your hair' },
  { id: 'chomp', kind: 'Truck', name: 'Hauler', color: '#2f6b3a', stars: 12, speed: 0.96, pull: 1.1, spin: 0.85, grip: 1.25, heavy: 1.9, says: 'Heavy and steady, smashes through' },
  { id: 'apex', kind: 'Sports', name: 'Apex', color: '#0c7f74', stars: 15, speed: 1.08, pull: 1.2, spin: 1.12, grip: 1.3, heavy: 0.95, says: 'Grips the road and goes where you point it' },
  { id: 'scoop', kind: 'Off-road', name: 'Ridge', color: '#d9a514', stars: 18, speed: 0.95, pull: 1.35, spin: 1, grip: 1.6, heavy: 1.35, soft: 1, says: 'Grips everything, soft landings' },
  { id: 'jukebox', kind: 'Classic', name: 'Jukebox', color: '#1fa9a4', stars: 21, speed: 1, pull: 1.2, spin: 0.9, grip: 0.95, heavy: 1.5, says: 'Tail fins, chrome and a rumbling engine' },
  { id: 'stomper', kind: 'Monster', name: 'Stomper', color: '#5b2fb0', stars: 24, speed: 0.98, pull: 1.25, spin: 1, grip: 1.5, heavy: 2.6, crush: true, hop: 1, says: 'Bounces, and crushes what it drives over' },
  { id: 'nightfall', kind: 'Street', name: 'Nightfall', color: '#4a21c4', stars: 28, speed: 1.1, pull: 1.3, spin: 1.2, grip: 1, heavy: 0.95, says: 'Neon underneath, made for the city at night' },
  { id: 'tempest', kind: 'Sports', name: 'Tempest', color: '#7d0f2a', stars: 32, speed: 1.14, pull: 1.35, spin: 1.05, grip: 1.05, heavy: 1.1, says: 'A long bonnet with a big engine under it' },
  { id: 'bolt', kind: 'Super', name: 'Bolt', color: '#f2b705', stars: 36, speed: 1.2, pull: 1.4, spin: 1.35, grip: 1.1, heavy: 0.8, says: 'Very fast and twitchy' },
  { id: 'monarch', kind: 'Classic', name: 'Monarch', color: '#0f4a30', stars: 42, speed: 1.12, pull: 1.25, spin: 1.1, grip: 1.1, heavy: 1.05, says: 'Wire wheels and very good manners' },
  { id: 'razor', kind: 'Super', name: 'Razor', color: '#7ed321', stars: 50, speed: 1.2, pull: 1.45, spin: 1.25, grip: 1.3, heavy: 0.85, says: 'Low, sharp and hard to catch' },
  { id: 'comet', kind: 'Racer', name: 'Comet', color: '#e9edf2', keys: 5, speed: 1.18, pull: 1.3, spin: 1.25, grip: 1.3, heavy: 0.9, glide: 1, says: 'Glides, with long boosts' },
  ...LOOKALIKES,
];
// Metal paints are prizes: one for each cup, and three for finding secret keys.
export const KEYPAINTS = { rose: 15, lagoon: 30, midnight: 45 };
export const METALS = { emerald: '#1fae6a', copper: '#e07a45', cobalt: '#2f6df0', violet: '#a044f0', ice: '#a9dcf5', gold: '#ffbe3b', rose: '#ff7d9c', lagoon: '#16c7c0', midnight: '#2b2f7a' };
export const PAINTS = ['', '#c8102e', '#e8590c', '#f2b705', '#1f7a3d', '#12808f', '#1f4fc4', '#15181d', '#c9ced6'];

const AXLE = 0.95, GROUND = -0.74, HALF = Math.PI / 2;
const BLACK = '#14161a', RUBBER = '#17181b', GREY = '#3a3f47', SILVER = '#d5dae0';
// Widths are half widths. top: bonnet, belt and boot. roof: the cabin, touching the belt at both ends. hump: how far the wings swell over the wheels.
const SHAPES = {
  pip: { face: 'round', top: [[-1.38, 0.05], [-1.1, 0.09], [0, 0.08], [0.6, 0.06], [1.1, 0.01], [1.44, -0.14]], wide: [[-1.38, 0.6], [-0.9, 0.68], [0, 0.65], [0.95, 0.68], [1.44, 0.58]], roof: [[-1.35, 0.08], [-1.2, 0.39], [-0.72, 0.51], [-0.1, 0.51], [0.2, 0.44], [0.8, 0.06]], cab: [0.58, 0.47], pillars: [[-1.12, -0.98, -0.1], [-0.27, -0.17, 0], [0.24, 0.32, 0.42]], r: 0.32, rim: 'five', hump: 0.03, roofC: '#f1f3f5', stripe: '#f1f3f5', calliper: '#f2c21c' },
  blaze: { face: 'muscle', top: [[-1.6, 0.08], [-1.3, 0.11], [-0.6, 0.1], [0.3, 0.09], [1.1, 0.07], [1.64, 0]], wide: [[-1.6, 0.62], [-0.95, 0.74], [0, 0.66], [0.95, 0.72], [1.64, 0.64]], roof: [[-1.25, 0.1], [-0.62, 0.39], [-0.3, 0.43], [0, 0.42], [0.5, 0.08]], cab: [0.57, 0.43], pillars: [[-0.76, -0.42, -0.22], [0.02, 0.1, 0.33]], r: 0.345, rim: 'star', hump: 0.045, stripe: '#111317', scoop: true, spoiler: 0.13, calliper: '#111317' },
  sprinkles: { face: 'sharp', top: [[-1.52, 0.09], [-1.2, 0.12], [-0.5, 0.1], [0.4, 0.07], [1.1, 0], [1.6, -0.17]], wide: [[-1.52, 0.61], [-0.95, 0.75], [0, 0.63], [0.95, 0.74], [1.6, 0.6]], roof: [[-1.12, 0.1], [-0.55, 0.42], [-0.2, 0.47], [0.1, 0.44], [0.68, 0.05]], cab: [0.56, 0.43], pillars: [[-0.66, -0.42, -0.2], [0.12, 0.19, 0.38]], r: 0.335, rim: 'twin', hump: 0.05, wing: 0.42, stripe: '#e9edf2', side: '#e9edf2', vents: true, calliper: '#f2c21c' },
  chomp: { face: 'truck', top: [[-1.64, 0.18], [-1.2, 0.18], [-0.4, 0.18], [0.5, 0.17], [1.2, 0.15], [1.62, 0.1]], wide: [[-1.64, 0.68], [-0.95, 0.74], [0, 0.69], [0.95, 0.74], [1.62, 0.68]], roof: [[-0.52, 0.18], [-0.4, 0.57], [-0.1, 0.64], [0.2, 0.62], [0.7, 0.16]], cab: [0.61, 0.51], pillars: [[-0.46, -0.32, 0], [0.24, 0.32, 0.36]], r: 0.4, rim: 'truck', lift: 0.08, hump: 0.02, clad: true, bed: true, lamps: true, calliper: '#c8102e' },
  scoop: { face: 'truck', top: [[-1.42, 0.24], [-1, 0.24], [0, 0.23], [0.7, 0.21], [1.1, 0.2], [1.42, 0.16]], wide: [[-1.42, 0.68], [-0.95, 0.74], [0, 0.67], [0.95, 0.74], [1.42, 0.66]], roof: [[-1.4, 0.24], [-1.33, 0.65], [-0.9, 0.72], [0, 0.72], [0.4, 0.66], [0.6, 0.21]], cab: [0.62, 0.55], pillars: [[-1.3, -1.16, 0], [-0.62, -0.52, 0], [0.0, 0.1, 0], [0.42, 0.49, 0.12]], r: 0.41, rim: 'truck', lift: 0.12, clad: true, rack: true, spare: true, roofC: '#eceff1', calliper: '#c8102e' },
  stomper: { face: 'truck', top: [[-1.55, 0.12], [-1.2, 0.12], [-0.4, 0.12], [0.5, 0.11], [1.2, 0.09], [1.54, 0.03]], wide: [[-1.55, 0.64], [-0.95, 0.7], [0, 0.66], [0.95, 0.7], [1.54, 0.64]], roof: [[-0.55, 0.12], [-0.42, 0.49], [-0.1, 0.56], [0.2, 0.54], [0.68, 0.1]], cab: [0.58, 0.48], pillars: [[-0.48, -0.34, 0], [0.22, 0.3, 0.35]], r: 0.58, rim: 'truck', lift: 0.5, bed: true, lamps: true, monster: true, stripe: '#f2b705', side: '#f2b705', calliper: '#c8102e' },
  bolt: { face: 'super', top: [[-1.52, 0.1], [-1.1, 0.14], [-0.6, 0.12], [0.3, 0.02], [1, -0.02], [1.66, -0.29]], wide: [[-1.52, 0.65], [-0.95, 0.77], [-0.1, 0.62], [0.95, 0.73], [1.66, 0.53]], roof: [[-1.22, 0.13], [-0.5, 0.33], [-0.1, 0.38], [0.12, 0.35], [0.8, 0]], cab: [0.55, 0.37], pillars: [[-0.6, -0.34, -0.35], [0.14, 0.2, 0.46]], r: 0.335, rim: 'blade', hump: 0.07, spoiler: 0.18, vents: true, roofC: '#0d0f12', calliper: '#c8102e' },
  comet: { face: 'super', top: [[-1.62, 0.05], [-1.0, 0.07], [-0.4, 0.03], [0.4, -0.02], [1, 0], [1.72, -0.38]], wide: [[-1.62, 0.7], [-0.95, 0.77], [-0.1, 0.55], [0.95, 0.77], [1.72, 0.62]], roof: [[-0.98, 0.06], [-0.4, 0.33], [0, 0.38], [0.25, 0.31], [0.66, -0.01]], cab: [0.42, 0.26], pillars: [[-0.62, -0.2, -0.2]], r: 0.335, rim: 'blade', hump: 0.08, wing: 0.42, fin: true, stripe: '#c8102e', side: '#c8102e', calliper: '#f2c21c' },
  // Sports cars.
  apex: { face: 'sharp', top: [[-1.5, 0.02], [-1.15, 0.1], [-0.5, 0.09], [0.4, 0.05], [1.05, 0.02], [1.54, -0.18]], wide: [[-1.5, 0.62], [-0.95, 0.77], [0, 0.63], [0.95, 0.72], [1.54, 0.58]], roof: [[-1.45, 0.05], [-0.95, 0.28], [-0.4, 0.45], [0, 0.47], [0.24, 0.42], [0.82, 0.03]], cab: [0.56, 0.42], pillars: [[-0.82, -0.56, -0.28], [0.2, 0.27, 0.42]], r: 0.34, rim: 'five', hump: 0.055, spoiler: 0.15, roofC: '#101317', calliper: '#f2c21c' },
  tempest: { face: 'sharp', top: [[-1.42, 0.07], [-1.1, 0.12], [-0.5, 0.1], [0.2, 0.09], [1.1, 0.06], [1.76, -0.1]], wide: [[-1.42, 0.62], [-0.95, 0.77], [-0.1, 0.62], [0.95, 0.74], [1.76, 0.58]], roof: [[-1.36, 0.09], [-0.95, 0.33], [-0.6, 0.42], [-0.3, 0.42], [0.2, 0.08]], cab: [0.55, 0.42], pillars: [[-0.92, -0.72, -0.25], [-0.24, -0.17, 0.33]], r: 0.355, rim: 'star', hump: 0.05, vents: true, louvres: true, calliper: '#e8590c' },
  nightfall: { face: 'sharp', top: [[-1.55, 0.1], [-1.2, 0.13], [-0.5, 0.1], [0.4, 0.06], [1.1, 0.02], [1.6, -0.12]], wide: [[-1.55, 0.66], [-0.95, 0.79], [0, 0.66], [0.95, 0.78], [1.6, 0.64]], roof: [[-1.28, 0.11], [-0.72, 0.38], [-0.3, 0.45], [0.05, 0.43], [0.62, 0.05]], cab: [0.57, 0.43], pillars: [[-0.74, -0.5, -0.22], [0.08, 0.15, 0.37]], r: 0.34, rim: 'blade', hump: 0.06, wing: 0.55, side: '#19e3ff', stripe: '#19e3ff', roofC: '#0d0f12', vents: true, neon: '#ff2e88', calliper: '#ff2e88' },
  razor: { face: 'super', top: [[-1.6, 0.16], [-1.15, 0.18], [-0.6, 0.15], [0.3, 0.04], [1, -0.08], [1.74, -0.38]], wide: [[-1.6, 0.68], [-0.95, 0.79], [-0.1, 0.6], [0.95, 0.74], [1.74, 0.56]], roof: [[-1.3, 0.17], [-0.75, 0.31], [-0.3, 0.37], [0, 0.35], [0.92, -0.05]], cab: [0.54, 0.36], pillars: [[-0.72, -0.4, -0.4], [0.02, 0.08, 0.55]], r: 0.345, rim: 'twin', hump: 0.05, wing: 0.3, vents: true, louvres: true, roofC: '#0d0f12', stripe: '#0d0f12', calliper: '#c8102e' },
  // Classics: chrome bumpers, round lamps and white-walled tyres.
  button: { face: 'classic', grille: 'smile', top: [[-1.36, -0.08], [-1.05, 0.08], [-0.5, 0.13], [0.4, 0.12], [1, 0.07], [1.36, -0.14]], wide: [[-1.36, 0.5], [-0.95, 0.67], [0, 0.64], [0.95, 0.66], [1.36, 0.48]], roof: [[-1.18, 0.03], [-0.86, 0.4], [-0.35, 0.57], [0.08, 0.56], [0.34, 0.45], [0.66, 0.1]], cab: [0.56, 0.42], pillars: [[-0.8, -0.62, -0.18], [-0.12, -0.03, 0], [0.32, 0.39, 0.22]], r: 0.32, rim: 'steel', white: true, hump: 0.05, chrome: true, roofC: '#f6efdd', calliper: '#8a8f96' },
  poppy: { face: 'classic', grille: 'oval', open: 0.16, top: [[-1.44, -0.04], [-1.05, 0.08], [-0.35, 0.05], [0.35, 0.07], [1.05, 0.05], [1.62, -0.14]], wide: [[-1.44, 0.52], [-0.95, 0.69], [0, 0.6], [0.95, 0.67], [1.62, 0.5]], roof: [[-0.86, 0.05], [-0.5, 0.36], [0, 0.4], [0.16, 0.38], [0.44, 0.05]], cab: [0.5, 0.46], pillars: [], r: 0.325, rim: 'wire', hump: 0.05, chrome: true, side: '#f6efdd', calliper: '#8a8f96' },
  jukebox: { face: 'classic', grille: 'wide', top: [[-1.74, 0.1], [-1.2, 0.13], [-0.5, 0.11], [0.3, 0.11], [1, 0.1], [1.68, 0.01]], wide: [[-1.74, 0.66], [-0.95, 0.72], [0, 0.69], [0.95, 0.72], [1.68, 0.67]], roof: [[-1.08, 0.12], [-0.78, 0.42], [-0.4, 0.5], [0.02, 0.5], [0.24, 0.43], [0.6, 0.1]], cab: [0.6, 0.48], pillars: [[-0.8, -0.62, -0.16], [0.22, 0.29, 0.26]], r: 0.34, rim: 'steel', white: true, hump: 0.01, chrome: true, tails: true, roofC: '#f6efdd', side: '#f6efdd', calliper: '#8a8f96' },
  monarch: { face: 'classic', grille: 'oval', top: [[-1.5, -0.08], [-1.1, 0.06], [-0.4, 0.07], [0.3, 0.08], [1.1, 0.04], [1.78, -0.18]], wide: [[-1.5, 0.5], [-0.95, 0.72], [-0.1, 0.6], [0.95, 0.68], [1.78, 0.44]], roof: [[-1.44, -0.03], [-0.95, 0.26], [-0.5, 0.41], [-0.2, 0.41], [0.26, 0.07]], cab: [0.51, 0.4], pillars: [[-0.86, -0.68, -0.22], [-0.16, -0.1, 0.3]], r: 0.345, rim: 'wire', hump: 0.05, chrome: true, louvres: true, calliper: '#8a8f96' },
  // The comic one: tall, narrow, one door from another car, a key in its back and the tea things on the roof.
  crumpet: { face: 'classic', grille: 'smile', top: [[-1.26, -0.02], [-1.05, 0.08], [-0.4, 0.1], [0.5, 0.09], [0.95, 0.04], [1.3, -0.12]], wide: [[-1.26, 0.5], [-0.95, 0.6], [0, 0.58], [0.95, 0.6], [1.3, 0.48]], roof: [[-1.2, 0.06], [-1.04, 0.54], [-0.65, 0.7], [-0.1, 0.71], [0.2, 0.6], [0.6, 0.08]], cab: [0.52, 0.42], pillars: [[-0.98, -0.84, -0.06], [-0.24, -0.15, 0], [0.22, 0.29, 0.28]], r: 0.29, rim: 'steel', white: true, hump: 0.04, chrome: true, roofC: '#fff3d6', door: '#ff8a3d', windup: true, tea: true, calliper: '#ff8a3d' },
};

Object.assign(SHAPES, LOOKS);
function curve(pts) {                                                       // a smooth line through the points
  return x => {
    let i = 0; while (i < pts.length - 2 && x > pts[i + 1][0]) i++;
    const [x1, b] = pts[i], [x2, c] = pts[i + 1], a = (pts[i - 1] || pts[i]), d = (pts[i + 2] || pts[i + 1]), h = x2 - x1, t = Math.max(0, Math.min(1, (x - x1) / h));
    const m1 = (c - a[1]) / (x2 - a[0]) * h, m2 = (d[1] - b) / (d[0] - x1) * h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * b + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * c + (t3 - t2) * m2;
  };
}
const along = (list, v) => { const f = Math.min(list.length - 1.0001, Math.max(0, v * (list.length - 1))), i = Math.floor(f), t = f - i; return [list[i][0] + (list[i + 1][0] - list[i][0]) * t, list[i][1] + (list[i + 1][1] - list[i][1]) * t]; };
// Lay a patch on a skin. skin(x, v) gives [z, y]; v runs from the bottom edge (0) to the middle of the top (1).
function patch(skin, x0, x1, v0, v1, color, { nx = 10, nv = 6, lift = 0, lean = 0, both = true, rows = null, inside = false } = {}) {
  const out = []; if (rows) nv = rows.length - 1;
  for (const side of both ? [1, -1] : [1]) {
    const pos = [], idx = [];
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nv; j++) {
      const v = rows ? rows[j] : v0 + (v1 - v0) * j / nv, x = x0 + (x1 - x0) * i / nx + lean * (1 - (v - v0) / (v1 - v0 || 1)), [z, y] = skin(x, v);
      const l = Math.hypot(z, 0.6) || 1; pos.push(x, y + lift * (0.4 + 0.6 * v), side * (z + lift * z / l * 1.6));
    }
    const w = nv + 1; for (let i = 0; i < nx; i++) for (let j = 0; j < nv; j++) { const a = i * w + j; if (side > 0 !== inside) idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); else idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals();
    const n = g.attributes.normal; if (v1 >= 0.999) for (let i = 0; i <= nx; i++) { const k = i * w + nv; const a = n.getX(k), b = n.getY(k), l = Math.hypot(a, b) || 1; n.setXYZ(k, a / l, b / l, 0); }   // no seam down the middle
    out.push(P(g, color));
  }
  return out;
}

// A flat plate facing along the car, from an outline of [z, y] points.
const face = (pts, depth, x, color, round = 0.02) => P(slab(pts, depth, round, Math.min(0.01, depth / 3)).rotateY(-HALF), color, [x, 0, 0]);
const plate = (w, y0, y1, depth, x, color, taper = 0.9, round = 0.02) => face([[-w * taper, y0], [w * taper, y0], [w, y1], [-w, y1]], depth, x, color, round);
// Rows across the body, bunched up at each corner so that creases stay crisp.
const ROWS = Array.from({ length: 8 }, (_, i) => [0, 0.1, 0.5, 0.9].map(k => (i + k) / 8)).flat().concat(1);
const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Stickers, cut from the same skins as the body so they follow its curves.
const pale = c => { const k = new T.Color(c); return k.r * 0.3 + k.g * 0.6 + k.b * 0.1 > 0.32; };
function sticker(kind, list, body, cabin, { x0, x1, c0, c1, rb, rf, paint }) {
  const ink = pale(paint) ? '#15171c' : '#f4f5f7', put = (a, b, u, v, c = ink, o = {}) => list.push(patch(body, a, b, u, v, c, { nx: Math.max(2, Math.round((b - a) * 16)), nv: 4, lift: 0.011, ...o }));
  if (kind === 'stripes') { for (const [u, v] of [[0.885, 0.955]]) { put(x0 + 0.03, c0 + 0.02, u, v); put(c1 - 0.02, x1 - 0.03, u, v); list.push(patch(cabin, rb, rf, 0.82, v, ink, { nx: 12, nv: 3, lift: 0.027 })); } }
  if (kind === 'checks') for (let i = 0; i < 18; i++) for (let j = 0; j < 2; j++) { const a = -1.1 + i * 0.125; if ((i + j) % 2 && a > x0 + 0.1) put(a, a + 0.125, 0.3 + j * 0.055, 0.355 + j * 0.055, ink, { nx: 2, nv: 2 }); }
  if (kind === 'bolt') for (let i = 0; i < 6; i++) { const down = i % 2 === 0, a = -1 + i * 0.33 + (down ? 0 : 0.33); put(a, a + 0.13, 0.22, 0.5, pale(paint) ? ink : '#ffd23f', { nx: 3, nv: 6, lean: down ? 0.33 : -0.33 }); }
  if (kind === 'flames') for (const [c, k, l] of [['#ffb21f', 1, 0.011], ['#ff4b1f', 0.62, 0.016]]) for (let i = 0; i < 4; i++) { const far = (1.5 - i * 0.22) * k, v = 0.2 + i * 0.085, a = x1 - 0.24; for (let q = 0; q < 7; q++) { const t = q / 7, h = 0.06 * (1 - t) ** 0.7, w = Math.sin(t * 5 + i) * 0.018; put(a - far * (q + 1) / 7, a - far * t, v - h / 2 + w, v + h / 2 + w, c, { nx: 2, nv: 2, lift: l }); } }
  if (kind === 'split') put(x0 + 0.02, x1 - 0.02, 0.1, 0.4, ink, { nx: 60, nv: 8, lift: 0.006 });
  if (kind === 'number') {                                                   // a round plate on each door, with a 7 on it
    for (let i = 0; i < 30; i++) { const t = (i + 0.5) / 30 * 2 - 1, h = Math.sqrt(1 - t * t); put(-0.02 + t * 0.29 - 0.0099, -0.02 + t * 0.29 + 0.0099, 0.33 - h * 0.19, 0.33 + h * 0.19, '#f7f7f4', { nx: 1, nv: 8, lift: 0.013 }); }
    const y = 0.25, leg = (skin, a, lean, o) => list.push(patch(skin, a, a + 0.06, y - 0.04, y + 0.15, '#15171c', { nx: 2, nv: 6, lift: 0.02, both: false, lean, ...o })); put(-0.14, 0.12, y + 0.14, y + 0.19, '#15171c', { nx: 3, nv: 2, lift: 0.02 }); leg(body, 0.06, -0.12); leg((x, v) => { const [z, h] = body(x, v); return [-z, h]; }, -0.14, 0.12, { inside: true });
  }
}

function model(id, paint, stick) {
  const S = SHAPES[id], paintC = paint, up = S.lift || 0, base = S.monster ? -0.52 : -0.62, hub = GROUND + S.r - up, tough = S.face === 'truck';
  const top = curve(S.top), wide = curve(S.wide), roof = curve(S.roof), x0 = S.top[0][0], x1 = S.top.at(-1)[0], arch = S.monster ? 0.3 : S.r + 0.045, near = x => Math.min(Math.abs(x - AXLE), Math.abs(x + AXLE));
  const classic = S.face === 'classic', cutAt = S.monster ? base - 0.02 : hub;
  const sill = x => { let y = base + 0.05 * Math.max(0, Math.abs(x) - 1.2); for (const a of [AXLE, -AXLE]) { const d = Math.abs(x - a); if (d < arch) y = Math.max(y, cutAt + Math.sqrt(arch * arch - d * d)); } return y; };
  const body = (x, v) => {
    const e = Math.max(0, Math.min(x - x0, x1 - x)), k = e < 0.22 ? Math.sqrt(1 - (1 - e / 0.22) ** 2) : 1, w = wide(x) * (0.78 + 0.22 * k), mid = -0.3, t0 = top(x), b0 = sill(x), t = mid + (t0 - mid) * (0.72 + 0.28 * k), b = b0 > mid ? b0 : mid + (b0 - mid) * (0.7 + 0.3 * k), h = t - b;
    const by = near(x), flare = Math.max(0, 1 - by / 0.5) * 0.025 * k, door = step(0.42, 0.72, by) * step(1.1, 0.9, Math.abs(x)) * k, hump = (S.hump || 0) * Math.exp(-((by / 0.33) ** 2)) * k, rib = (tough ? 0.02 : 0.028) * k;
    return along([[w * 0.96 + flare, b], [w + flare, b + h * 0.2], [w - 0.035 * door + flare * 0.7, b + h * 0.42], [w * 1.012 + flare, b + h * 0.73], [w * 0.95 + flare * 0.5, b + h * 0.93 + hump * 0.75], [w * 0.84, t + hump], [w * 0.62, t + 0.012 + rib + hump * 0.35], [w * 0.52, t + 0.014], [0, t + 0.034]], v);
  };
  const c0 = S.roof[0][0], c1 = S.roof.at(-1)[0], [cw, rw] = S.cab, high = Math.max(...S.roof.map(p => p[1]));
  const cabin = (x, v) => {
    const b = top(x) - 0.03, t = Math.max(b, roof(x)), full = high - b, k = Math.min(1, (t - b) / full), w = cw + (rw - cw) * k;
    return along([[cw, b], [cw + (w - cw) * 0.55, b + (t - b) * 0.55], [w + 0.015, b + (t - b) * 0.86], [w * 0.9, t - 0.02 * k], [w * 0.6, t], [0, t + 0.015]], v);
  };
  const paintw = [], gloss = [], glass = [], inside = [], trim = [], metal = [], glow = [];
  paintw.push(patch(body, x0, x1, 0, 1, paintC, { nx: 96, rows: ROWS }));
  for (const [x, d] of [[x0, -1], [x1, 1]]) {                               // nose and tail
    const pts = []; for (let j = 0; j <= 16; j++) { const [z, y] = body(x, j / 16); pts.push([z, y]); } for (let j = 15; j >= 0; j--) pts.push([-pts[j][0], pts[j][1]]);
    const pos = [x + d * 0.01, -0.3, 0], idx = []; pts.forEach(([z, y]) => pos.push(x, y, z)); for (let i = 1; i <= pts.length; i++) { const n = i % pts.length + 1; d < 0 ? idx.push(0, i, n) : idx.push(0, n, i); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals(); paintw.push(P(g, paintC));
  }
  // The cabin: glass over seats and a driver, a roof with a lining, and the pillars between.
  glass.push(patch(cabin, S.open ?? c0, c1, 0, 1, '#0a1218', { nx: S.open ? 10 : 40, nv: 15 }));
  const flat = S.roof.slice(1, -1), rf = flat.at(-1)[0], rb = flat[0][0], roofC = S.roofC || paintC;
  if (S.open) { for (const o of [0, 0.03]) metal.push(patch(cabin, S.open - 0.02 + o, S.open + o, 0, 1, SILVER, { nx: 1, nv: 14, lift: 0.012 })); for (const k of [1, -1]) paintw.push(P(ball(0.2, 14), paintC, [-0.72, top(-0.72) + 0.02, k * 0.27], [0, 0, 0], [2, 0.75, 0.95])); }
  else paintw.push(patch(cabin, rb, rf, 0.6, 1, roofC, { nx: 18, nv: 8, lift: 0.014 })), inside.push(patch(cabin, rb, rf, 0.6, 1, '#24262b', { nx: 10, nv: 6, inside: true }));
  for (const [a, b, lean] of S.pillars) { paintw.push(patch(cabin, a, b, 0, 0.66, S.roofC === '#0d0f12' || id === 'pip' ? '#0d0f12' : paintC, { nx: 4, nv: 12, lift: 0.015, lean })); inside.push(patch(cabin, a, b, 0, 0.66, '#24262b', { nx: 2, nv: 8, lean, inside: true })); }
  if (!S.open) (S.chrome ? metal : trim).push(patch(cabin, c0 + 0.12, c1 - 0.12, 0.05, 0.09, S.chrome ? SILVER : BLACK, { nx: 24, nv: 1, lift: 0.017 }));
  inside.push(patch(body, c0 + 0.03, c1 - 0.03, 0.72, 1, '#101216', { nx: 20, nv: 6, lift: 0.006 }));
  { const one = cw < 0.5, sx = Math.min(-0.16, (rb + rf) / 2 - 0.08), y = top(sx), hgt = S.front ? Math.min(high - top(0), roof(sx) - y - 0.01) : high - top(0), hr = Math.min(0.155, hgt * 0.36);
    for (const z of one ? [0] : [0.27, -0.27]) inside.push(P(box(0.13, hgt * 0.62, 0.34, 0.05), z >= 0 ? '#3a3d44' : '#3a3d44', [sx - 0.17, y + hgt * 0.28, z], [0, 0, 0.16]), P(box(0.09, hgt * 0.24, 0.19, 0.04), '#2c2f35', [sx - 0.23, y + hgt * 0.66, z], [0, 0, 0.16]));
    if (!one && high > 0.5 && rb < -0.6) for (const z of [0.27, -0.27]) inside.push(P(box(0.12, hgt * 0.5, 0.36, 0.05), '#33363c', [sx - 0.72, y + hgt * 0.24, z], [0, 0, 0.16]));
    const dz = one ? 0 : 0.27; inside.push(P(ball(hr, 20), '#f4f5f7', [sx, y + hgt * 0.93 - hr, dz], [0, 0, 0], [1.08, 1, 0.94]), P(ball(hr * 0.93, 16), '#0b0d10', [sx + hr * 0.24, y + hgt * 0.93 - hr * 1.02, dz], [0, 0, 0], [0.98, 0.5, 0.9]), P(box(hr * 1.9, hr * 0.12, hr * 0.5, 0.01), S.calliper, [sx - hr * 0.05, y + hgt * 0.93 - hr * 0.06, dz]),
      P(ball(hr * 1.35, 14), S.calliper, [sx - 0.03, y + hgt * 0.93 - hr * 2.55, dz], [0, 0, 0], [0.7, 0.75, 1.1]), P(ring(0.12, 0.018, 18), '#0c0d10', [sx + 0.34, y + hgt * 0.2, dz], [0, HALF, 0.35]), P(box(0.2, 0.09, cw * 1.7, 0.03), '#1c1e23', [Math.min(c1 - 0.2, sx + 0.52), top(c1 - 0.25) + 0.04, 0]), ...[1, -1].map(k => P(tube(0.035, 0.035, 0.3, 8), S.calliper, [sx + 0.2, y + hgt * 0.2, dz + k * 0.12], [0, 0, 1.3])));
  }
  // Shut lines, handles, skirts, wheel arches.
  const doorA = ['scoop', 'pip', 'button', 'crumpet'].includes(id) || S.four ? [0.42, -0.2, -0.5] : [0.42, -0.46];
  for (const x of doorA) trim.push(patch(body, x, x + 0.011, 0.07, 0.6, '#050607', { nx: 1, nv: 16, lift: 0.004 }));
  trim.push(patch(body, x1 - 0.4, x1 - 0.39, 0.62, 1, '#050607', { nx: 1, nv: 12, lift: 0.004 }), patch(body, c1 + 0.02, x1 - 0.4, 0.655, 0.662, '#050607', { nx: 10, nv: 1, lift: 0.004 }), patch(body, -0.55, 0.55, 0, S.clad ? 0.2 : 0.09, BLACK, { nx: 14, nv: 2, lift: 0.022 }));
  metal.push(patch(body, doorA[1] + 0.05, doorA[1] + 0.2, 0.425, 0.45, SILVER, { nx: 3, nv: 1, lift: 0.018 }));
  trim.push(P(box(x1 - x0 - 0.7, 0.3, 0.8, 0.02), '#08090a', [(x0 + x1) / 2 - 0.05, -0.4, 0]));
  if (!S.monster) for (const x of [AXLE, -AXLE]) {
    const half = [], out = wide(x) - (S.lift ? 0.26 : 0.22) - 0.03; for (let i = 0; i <= 14; i++) half.push([Math.cos(i / 14 * Math.PI) * arch * 1.01, Math.sin(i / 14 * Math.PI) * arch * 1.01]); trim.push(P(slab(half, out * 2, 0.001, 0.004), '#060708', [x, hub, 0]));
    const lip = patch((q, v) => { const a = q * Math.PI, r = arch + (S.clad ? 0.075 : 0.022) * v, X = x + Math.cos(a) * r, Y = hub + Math.sin(a) * r, z = body(Math.max(x0 + 0.02, Math.min(x1 - 0.02, X)), 0.14)[0] + 0.014; return [z + (v > 0.5 ? -0.012 : 0.004), Y]; }, 0, 1, 0, 1, S.clad ? BLACK : paintC, { nx: 26, nv: 3 });
    for (const g of lip) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i) * Math.PI, r = Math.hypot(p.getY(i) - hub, 0) / Math.max(0.001, Math.sin(a)); p.setX(i, x + Math.cos(a) * (Math.sin(a) < 0.02 ? arch + 0.03 : r)); } g.computeVertexNormals(); } (S.clad ? trim : paintw).push(lip);
  }
  if (stick) sticker(stick, paintw, body, cabin, { x0, x1, c0, c1, rb, rf, paint: paintC });
  if (S.stripe && stick !== 'stripes') for (const [a, b] of id === 'comet' ? [[0.93, 1]] : [[0.885, 0.96]]) { paintw.push(patch(body, x0 + 0.03, c0 + 0.02, a, b, S.stripe, { nx: 16, nv: 4, lift: 0.007 }), patch(body, c1 - 0.02, x1 - 0.03, a, b, S.stripe, { nx: 30, nv: 4, lift: 0.007 })); if (id !== 'pip') paintw.push(patch(cabin, rb, rf, a > 0.9 ? 0.86 : 0.8, b, S.stripe, { nx: 12, nv: 3, lift: 0.022 })); }
  if (S.side && (!stick || stick === 'stripes')) for (const [a, b, u, w] of [[-0.5, 0.52, 0.1, 0.19], [-0.42, 0.52, 0.215, 0.24]]) paintw.push(patch(body, a, b, u, w, S.side, { nx: 14, nv: 3, lift: 0.005, lean: -0.08 }));
  if (S.chrome) metal.push(patch(body, x0 + 0.2, x1 - 0.2, 0.33, 0.352, SILVER, { nx: 40, nv: 1, lift: 0.012 }));
  if (S.door) paintw.push(patch(body, doorA[1] + 0.012, doorA[0], 0.09, 0.6, S.door, { nx: 12, nv: 10, lift: 0.006 }));
  if (S.louvres) for (let i = 0; i < 4; i++) { const x = id === 'razor' ? x0 + 0.22 + i * 0.1 : x1 - 0.62 - i * 0.09; trim.push(patch(body, x, x + 0.035, 0.76, 0.9, '#08090b', { nx: 1, nv: 5, lift: 0.006 })); }
  // Front and back.
  const nose = body(x1, 1)[1], chin = body(x1, 0)[1], fw = body(x1, 0.4)[0], tail = body(x0, 1)[1], heel = body(x0, 0)[1], bw = body(x0, 0.4)[0], fh = nose - chin, bh = tail - heel;
  const mesh = (w, y0, y1, x, n) => { for (let i = 1; i < n; i++) metal.push(P(box(0.012, 0.01, w * 1.86, 0.003, 1), '#4a4f57', [x, y0 + (y1 - y0) * i / n, 0])); };
  trim.push(P(slab([[-0.42 , -fw * 1.12], [-0.2, -fw * 1.12], [0.05, -fw * 0.86, 0.1], [0.05, fw * 0.86, 0.1], [-0.2, fw * 1.12], [-0.42, fw * 1.12]], 0.03, 0.06, 0.008).rotateX(HALF), BLACK, [x1, chin - 0.012, 0]));             // splitter
  const K = { S, id, paintC, roofC, body, cabin, top, roof, wide, x0, x1, c0, c1, rb, rf, cw, high, fw, bw, tail, fy: h => chin + fh * h, ry: h => heel + bh * h, paintw, gloss, glass, inside, trim, metal, glow, patch, plate, face };
  if (S.front) S.front(K);
  else if (S.face === 'sharp' || S.face === 'super') {
    gloss.push(plate(fw * 0.6, chin + 0.02, chin + fh * 0.56, 0.05, x1 - 0.002, '#050607', 0.8)); mesh(fw * 0.55, chin + 0.03, chin + fh * 0.5, x1 + 0.026, 4);
    for (const k of [1, -1]) gloss.push(face([[k * fw * 0.68, chin + 0.03], [k * fw * 0.96, chin + 0.05], [k * fw * 0.98, chin + fh * 0.6], [k * fw * 0.72, chin + fh * 0.44]], 0.05, x1 - 0.012, '#050607'));
    const lx = x1 - (S.face === 'super' ? 0.5 : 0.42); gloss.push(patch(body, lx, x1 - 0.04, 0.5, 0.7, '#07090c', { nx: 12, nv: 6, lift: 0.007, lean: -0.12 }));
    glow.push(patch(body, lx + 0.03, x1 - 0.05, 0.5, 0.525, '#f3f8ff', { nx: 12, nv: 1, lift: 0.013, lean: 0 }), patch(body, x1 - 0.09, x1 - 0.055, 0.52, 0.66, '#f3f8ff', { nx: 2, nv: 4, lift: 0.013 }));
    for (const d of [0.13, 0.23]) { const [z, y] = body(x1 - d, 0.6); for (const k of [1, -1]) { metal.push(P(ball(0.036, 12), SILVER, [x1 - d, y + 0.004, k * (z - 0.012)])); glow.push(P(ball(0.022, 10), '#f3f8ff', [x1 - d + 0.018, y + 0.012, k * (z + 0.004)])); } }
    if (S.face === 'super') trim.push(patch(body, x1 - 0.72, x1 - 0.55, 0.9, 0.97, '#08090b', { nx: 4, nv: 3, lift: 0.006, lean: 0.12 }));
  } else if (S.face === 'round') {
    gloss.push(plate(fw * 0.74, chin + fh * 0.3, chin + fh * 0.74, 0.05, x1, '#050607', 0.82, 0.05)); mesh(fw * 0.68, chin + fh * 0.34, chin + fh * 0.72, x1 + 0.028, 4); metal.push(plate(fw * 0.78, chin + fh * 0.72, chin + fh * 0.77, 0.055, x1 + 0.004, SILVER, 0.98, 0.01));
    for (const k of [1, -1]) { const d = 0.17, [z, y] = body(x1 - d, 0.63), at = [x1 - d + 0.045, y - 0.01, k * (z - 0.035)], turn = [0, -k * 0.55, 0.42]; metal.push(P(new T.SphereGeometry(0.125, 22, 14), SILVER, at, turn, [0.5, 1, 1])); gloss.push(P(new T.SphereGeometry(0.112, 22, 14), '#0c1015', [at[0] + 0.012, at[1] + 0.005, at[2] + k * 0.006], turn, [0.52, 1, 1])); glow.push(P(ring(0.088, 0.013, 26), '#f3f8ff', [at[0] + 0.05, at[1] + 0.026, at[2] + k * 0.036], [0, HALF - k * 0.55, 0]), P(ball(0.034, 12), '#f3f8ff', [at[0] + 0.047, at[1] + 0.026, at[2] + k * 0.032])); }
  } else if (S.face === 'muscle') {
    gloss.push(plate(fw * 1.0, chin + fh * 0.42, chin + fh * 0.86, 0.06, x1 + 0.002, '#050607', 0.95, 0.03), plate(fw * 0.66, chin + 0.02, chin + fh * 0.26, 0.05, x1, '#050607', 0.85)); mesh(fw * 0.5, chin + fh * 0.46, chin + fh * 0.84, x1 + 0.034, 4);
    for (const k of [1, -1]) for (const q of [0.86, 0.62]) { const y = chin + fh * 0.64; metal.push(P(ring(0.056, 0.012, 20), SILVER, [x1 + 0.03, y, k * fw * q], [0, HALF, 0])); glow.push(P(ring(0.045, 0.008, 20), '#f3f8ff', [x1 + 0.036, y, k * fw * q], [0, HALF, 0]), P(ball(0.022, 10), '#f3f8ff', [x1 + 0.028, y, k * fw * q])); }
  } else if (classic) {
    const wide = S.grille === 'wide', smile = S.grille === 'smile', gy = chin + fh * (smile ? 0.36 : 0.5), gw = fw * (wide ? 0.74 : smile ? 0.5 : 0.42), gh = fh * (wide ? 0.17 : smile ? 0.1 : 0.22), oval = k => Array.from({ length: 20 }, (_, i) => { const a = i / 20 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = wide ? 0.5 : 1; return [Math.sign(c) * Math.abs(c) ** q * gw * k, gy + Math.sign(s) * Math.abs(s) ** q * gh * k]; });
    metal.push(face(oval(1.12), 0.05, x1 + 0.004, SILVER, 0.001)); gloss.push(face(oval(1), 0.05, x1 + 0.012, '#07080a', 0.001));
    if (wide || smile) for (let i = 1; i < 4; i++) metal.push(P(box(0.014, 0.012, gw * 1.8, 0.004, 1), SILVER, [x1 + 0.042, gy - gh + gh * i / 2, 0])); if (!smile) for (let i = -4; i <= 4; i++) { const z = i / 5 * gw; metal.push(P(box(0.014, 2 * gh * Math.sqrt(Math.max(0.05, 1 - (wide ? 0 : (z / gw) ** 2))) * 0.94, 0.012, 0.003, 1), '#aab1b9', [x1 + 0.044, gy, z])); }
    const pop = smile, big = smile ? 0.13 : 0.112; for (const k of [1, -1]) { const d = pop ? 0.16 : 0.2, [z, y] = body(x1 - d, 0.62), at = [x1 - d + (pop ? 0.05 : 0.03), y + (pop ? 0.025 : 0.0), k * (z - 0.06)], turn = [0, -k * 0.16, 0.12]; paintw.push(P(new T.SphereGeometry(big * 1.12, 20, 14), paintC, [at[0] - 0.05, at[1], at[2]], turn, [1.25, 1, 1])); metal.push(P(ring(big, 0.018, 26), SILVER, [at[0] + 0.05, at[1], at[2]], [0, HALF - k * 0.16, 0])); gloss.push(P(new T.SphereGeometry(big * 0.97, 20, 12), '#8f99a3', [at[0] + 0.03, at[1], at[2]], turn, [0.42, 1, 1])); glow.push(P(ball(big * 0.46, 14), '#fff3d2', [at[0] + 0.058, at[1], at[2]], turn, [0.5, 1, 1])); }
    for (const k of [1, -1]) { glow.push(P(ball(0.032, 10), '#ffa53a', [x1 - 0.015, chin + fh * 0.2, k * fw * 0.86], [0, 0, 0], [0.6, 1, 1])); metal.push(P(slab([[-0.02, -0.1], [0.03, -0.1], [0.03, 0.05], [-0.02, 0.05]], 0.05, 0.02, 0.01), SILVER, [x1 + 0.1, chin + 0.08, k * fw * 0.5])); }
  } else {
    const y0 = chin + fh * 0.36, y1 = chin + fh * 0.86; gloss.push(plate(fw * 1.02, y0, y1, 0.06, x1 + 0.002, '#060709', 1, 0.03)); metal.push(plate(fw * 0.58, y1 - 0.03, y1 + 0.012, 0.075, x1 + 0.006, GREY, 1, 0.01), plate(fw * 0.58, y0 - 0.012, y0 + 0.02, 0.075, x1 + 0.006, GREY, 1, 0.01));
    for (let i = 0; i < 7; i++) metal.push(P(box(0.03, y1 - y0 - 0.05, 0.022, 0.006, 1), '#6a7079', [x1 + 0.032, (y0 + y1) / 2, (i - 3) * fw * 0.165]));
    for (const k of [1, -1]) { const z = k * fw * 0.82, y = (y0 + y1) / 2; glow.push(P(box(0.02, 0.016, fw * 0.3, 0.004, 1), '#f3f8ff', [x1 + 0.036, y1 - 0.028, z]), P(box(0.02, 0.016, fw * 0.3, 0.004, 1), '#f3f8ff', [x1 + 0.036, y0 + 0.028, z]), P(box(0.02, y1 - y0 - 0.05, 0.016, 0.004, 1), '#f3f8ff', [x1 + 0.036, y, z + k * fw * 0.145]), P(ball(0.045, 14), '#f3f8ff', [x1 + 0.022, y, z - k * 0.01], [0, 0, 0], [0.6, 1, 1])); metal.push(P(ring(0.056, 0.01, 18), SILVER, [x1 + 0.036, y, z - k * 0.01], [0, HALF, 0])); }
    metal.push(P(slab([[-0.05, 0], [0.06, 0.03], [0.06, 0.05], [-0.05, 0.13]], fw * 1.1, 0.01, 0.006), '#8b9198', [x1 + 0.02, chin - 0.01, 0]));
  }
  { const y = heel + bh * 0.72, t = tough ? 0.17 : 0.1; if (!classic && !S.rear) gloss.push(plate(bw * 1.0, y - t / 2, y + t / 2, 0.05, x0 - 0.004, '#0a0405', 0.97, 0.03));
    if (S.rear) S.rear(K);
    else if (tough) for (const k of [1, -1]) glow.push(P(box(0.02, t * 0.8, 0.03, 0.006, 1), '#e0101c', [x0 - 0.028, y, k * bw * 0.93]), P(box(0.02, 0.03, 0.17, 0.006, 1), '#e0101c', [x0 - 0.028, y + t * 0.32, k * (bw * 0.93 - 0.08)]), P(box(0.02, 0.03, 0.17, 0.006, 1), '#e0101c', [x0 - 0.028, y - t * 0.32, k * (bw * 0.93 - 0.08)]));
    else if (classic) for (const k of [1, -1]) { metal.push(P(ring(0.05, 0.012, 20), SILVER, [x0 - 0.03, y, k * bw * 0.8], [0, HALF, 0])); glow.push(P(ball(0.045, 14), '#e0101c', [x0 - 0.02, y, k * bw * 0.8], [0, 0, 0], [0.6, 1, 1])); }
    else if (S.face === 'round') for (const k of [1, -1]) glow.push(P(ring(0.036, 0.012, 20), '#e0101c', [x0 - 0.03, y, k * bw * 0.84], [0, HALF, 0]), P(ring(0.036, 0.012, 20), '#e0101c', [x0 - 0.03, y, k * bw * 0.62], [0, HALF, 0]));
    else if (S.face === 'muscle') for (const k of [1, -1]) for (let i = 0; i < 3; i++) glow.push(P(box(0.02, t * 0.7, 0.055, 0.008, 1), '#e0101c', [x0 - 0.028, y, k * (bw * 0.9 - i * 0.085)], [k * 0.18, 0, 0]));
    else { glow.push(P(box(0.02, 0.016, bw * 1.86, 0.004, 1), '#e0101c', [x0 - 0.03, y + 0.022, 0])); for (const k of [1, -1]) glow.push(P(box(0.02, 0.022, 0.24, 0.006, 1), '#e0101c', [x0 - 0.03, y - 0.022, k * (bw * 0.9 - 0.11)])); }
    trim.push(plate(bw * 0.98, heel - 0.035, heel + bh * 0.3, 0.07, x0 + 0.0, '#0a0b0d', 0.8, 0.03)); if (!classic) for (let i = -2; i <= 2; i++) trim.push(P(slab([[-0.05, 0], [0.12, -0.03], [0.12, 0.03], [-0.05, 0.1]], 0.014, 0.01, 0.003), '#0a0b0d', [x0 - 0.01, heel - 0.03, i * bw * 0.2]));
    paintw.push(P(box(0.012, 0.075, 0.3, 0.004), '#eef0f2', [x0 - 0.018, heel + bh * 0.46, 0]));
    for (const k of [1, -1]) for (const q of S.pipes || (S.face === 'super' ? [0.12] : [0.62])) { metal.push(P(tube(0.052, 0.052, 0.14, 20), SILVER, [x0 - 0.03, heel + bh * 0.13, k * bw * q], [0, 0, HALF])); trim.push(P(tube(0.043, 0.043, 0.145, 16), '#030303', [x0 - 0.032, heel + bh * 0.13, k * bw * q], [0, 0, HALF])); }
  }
  for (const k of [1, -1]) {                                                 // mirrors
    const x = c1 - 0.2, y = top(x) + 0.075; paintw.push(P(slab([[-0.05, -0.035], [0.07, -0.025], [0.05, 0.045], [-0.05, 0.05]], 0.15, 0.025, 0.015), roofC, [x, y, k * (cw + 0.12)])); trim.push(P(box(0.05, 0.022, 0.13, 0.008), BLACK, [x + 0.01, y - 0.04, k * (cw + 0.04)])); metal.push(P(box(0.006, 0.055, 0.11, 0.002, 1), '#aeb6bf', [x - 0.052, y + 0.006, k * (cw + 0.12)]));
  }
  if (!S.fin && !S.bed) trim.push(P(slab([[-0.09, 0], [0.07, 0], [-0.06, 0.055]], 0.025, 0.01, 0.006), BLACK, [rb + 0.1, roof(rb + 0.1) + 0.02, 0]));
  if (S.scoop) { paintw.push(P(slab([[-0.3, 0], [0.24, 0], [0.22, 0.075], [-0.22, 0.03]], 0.36, 0.03, 0.015), S.stripe, [0.92, top(0.92) + 0.02, 0])); trim.push(P(box(0.02, 0.05, 0.3, 0.01), '#050607', [1.15, top(1.1) + 0.062, 0])); }
  if (S.spoiler) paintw.push(P(slab([[-0.14, 0.02], [0.14, -0.02], [0.1, 0.01], [-0.16, S.spoiler * 0.75]], bw * 2.12, 0.02, 0.01), paintC, [x0 + 0.13, tail + 0.05, 0]));
  if (S.wing) { const y = tail + 0.06 + S.wing * 0.7; trim.push(P(slab([[-0.18, 0.045], [0.15, -0.01], [0.15, 0.012], [-0.18, 0.075]], 1.3, 0.01, 0.006), BLACK, [x0 + 0.14, y, 0]), ...[1, -1].flatMap(k => [P(slab([[0.02, 0], [0.16, 0], [0.04, S.wing * 0.72], [-0.06, S.wing * 0.72]], 0.026, 0.01, 0.006), BLACK, [x0 + 0.1, tail + 0.02, k * 0.36])])); paintw.push(...[1, -1].map(k => P(slab([[-0.22, -0.07], [0.16, -0.05], [0.17, 0.05], [-0.22, 0.11]], 0.02, 0.02, 0.005), S.stripe, [x0 + 0.14, y, k * 0.655]))); }
  if (S.fin) paintw.push(P(slab([[-1.5, 0], [-0.3, 0.02], [-0.5, 0.28], [-1.5, 0.42]], 0.03, 0.05, 0.01), S.stripe, [0, 0.05, 0]));
  if (S.vents) for (const k of [1, -1]) gloss.push(P(slab([[-0.17, -0.12], [0.2, 0.0], [0.12, 0.08], [-0.17, 0.05]], 0.03, 0.03, 0.01), '#050607', [-0.42, -0.2, k * (wide(-0.42) - 0.002)], [0, k * -0.2, 0]));
  if (S.bed) { const b0 = x0 + 0.1, b1 = c0 - 0.06, y = top(-1); trim.push(P(box(b1 - b0, 0.02, cw * 1.9, 0.005), '#121417', [(b0 + b1) / 2, y + 0.05, 0]), ...Array.from({ length: 7 }, (_, i) => P(box(b1 - b0 - 0.04, 0.014, 0.05, 0.004, 1), '#24272c', [(b0 + b1) / 2, y + 0.064, (i - 3) * cw * 0.26]))); metal.push(...[1, -1].map(k => P(tube(0.028, 0.028, 0.5, 12), '#22252a', [c0 - 0.14, y + 0.24, k * cw * 0.8], [0, 0, 0.35])), P(tube(0.028, 0.028, cw * 1.66, 12), '#22252a', [c0 - 0.22, y + 0.47, 0], [HALF, 0, 0])); }
  if (S.lamps) { trim.push(P(box(0.1, 0.05, 0.92, 0.02), BLACK, [rf - 0.03, high + 0.025, 0])); for (const z of [-0.33, -0.11, 0.11, 0.33]) { trim.push(P(tube(0.082, 0.07, 0.08, 20), BLACK, [rf - 0.0, high + 0.095, z], [0, 0, -HALF])); metal.push(P(ring(0.072, 0.012, 20), SILVER, [rf + 0.04, high + 0.095, z], [0, HALF, 0])); glow.push(P(tube(0.062, 0.062, 0.012, 18), '#fff3cf', [rf + 0.036, high + 0.095, z], [0, 0, HALF])); } }
  if (S.rack) { for (const k of [1, -1]) trim.push(P(tube(0.022, 0.022, 1.3, 8), BLACK, [-0.45, high + 0.11, k * 0.46], [0, 0, HALF])); for (let i = 0; i < 7; i++) trim.push(P(tube(0.016, 0.016, 0.92, 8), BLACK, [-1.05 + i * 0.2, high + 0.1, 0], [HALF, 0, 0])); trim.push(P(box(0.44, 0.15, 0.36, 0.03), '#5b6a45', [-0.78, high + 0.19, 0.17]), P(box(0.36, 0.2, 0.28, 0.05), '#c25a22', [-0.76, high + 0.21, -0.22])); metal.push(P(tube(0.035, 0.035, 0.7, 10), '#c9ced4', [-0.2, high + 0.15, -0.3], [0, 0, HALF])); glow.push(...[-0.3, -0.1, 0.1, 0.3].map(z => P(box(0.03, 0.05, 0.13, 0.01, 1), '#fff3cf', [rf + 0.02, high + 0.09, z]))); }
  if (S.spare) trim.push(P(tube(0.31, 0.31, 0.17, 30), RUBBER, [x0 - 0.09, 0.05, 0], [0, 0, HALF])), paintw.push(P(tube(0.25, 0.25, 0.175, 30), S.roofC, [x0 - 0.095, 0.05, 0], [0, 0, HALF]));
  if (S.more) S.more(K);
  if (S.lift && !S.front) metal.push(P(tube(0.035, 0.035, fw * 1.5, 12), '#2a2d32', [x1 + 0.11, chin + 0.2, 0], [HALF, 0, 0]), ...[1, -1].map(k => P(tube(0.03, 0.03, 0.26, 12), '#2a2d32', [x1 + 0.09, chin + 0.1, k * fw * 0.5], [0, 0, 0.2])), ...[1, -1].map(k => P(ring(0.032, 0.012, 14), '#c8102e', [x1 + 0.06, chin - 0.02, k * fw * 0.62])));
  if (S.tails) for (const k of [1, -1]) { paintw.push(P(slab([[-0.95, 0], [0, 0], [-0.12, 0.3], [-0.24, 0.3]].map(([x, y]) => [x * -1 - 0.0, y]).reverse(), 0.07, 0.05, 0.02), paintC, [x0 + 0.02, tail - 0.05, k * bw * 0.86])); metal.push(P(box(0.6, 0.014, 0.03, 0.005), SILVER, [x0 + 0.5, tail + 0.12, k * bw * 0.86], [0, 0, -0.32])); glow.push(P(new T.ConeGeometry(0.045, 0.12, 14), '#e0101c', [x0 + 0.06, tail + 0.08, k * bw * 0.86], [0, 0, HALF])); }
  if (S.tea) {                                                              // a roof rack with a teapot, a cup and a slightly squashed cake box
    const y = high + 0.06; for (const k of [1, -1]) metal.push(P(tube(0.014, 0.014, 0.8, 8), SILVER, [-0.4, y, k * 0.3], [0, 0, HALF])); for (let i = 0; i < 4; i++) metal.push(P(tube(0.012, 0.012, 0.62, 8), SILVER, [-0.74 + i * 0.22, y, 0], [HALF, 0, 0]));
    paintw.push(P(ball(0.17, 20), '#fff8ea', [-0.28, y + 0.15, 0.02], [0, 0, 0], [1, 0.86, 1]), P(ball(0.045, 10), '#e0476b', [-0.28, y + 0.315, 0.02]), P(tube(0.02, 0.04, 0.2, 10), '#fff8ea', [-0.09, y + 0.19, 0.02], [0, 0, -0.95]), P(ring(0.075, 0.018, 16), '#fff8ea', [-0.47, y + 0.16, 0.02]), P(ring(0.171, 0.01, 24), '#e0476b', [-0.28, y + 0.15, 0.02], [HALF, 0, 0]));
    paintw.push(P(box(0.3, 0.14, 0.26, 0.02), '#e0476b', [-0.72, y + 0.08, -0.12]), P(box(0.31, 0.03, 0.05, 0.005), '#fff3d6', [-0.72, y + 0.145, -0.12]), P(tube(0.055, 0.04, 0.08, 14), '#fff8ea', [-0.66, y + 0.05, 0.2]));
  }
  if (S.monster) {
    for (const x of [AXLE, -AXLE]) { metal.push(P(tube(0.07, 0.07, 1.3, 14), GREY, [x, hub, 0], [HALF, 0, 0]), P(ball(0.15, 16), '#c8102e', [x, hub, 0])); for (const k of [1, -1]) { trim.push(P(tube(0.04, 0.04, 0.5, 12), '#f2b705', [x + 0.1, hub + 0.26, k * 0.36], [k * 0.12, 0, 0.2])); for (let i = 0; i < 6; i++) metal.push(P(ring(0.06, 0.016, 14), SILVER, [x + 0.16 - i * 0.014, hub + 0.12 + i * 0.055, k * (0.36 + i * 0.004)], [HALF, 0, 0])); } }
    metal.push(...[1, -1].flatMap(k => [P(tube(0.05, 0.05, 1.9, 12), '#c8102e', [0, hub + 0.2, k * 0.28], [0, 0, HALF]), P(tube(0.035, 0.035, 0.95, 12), GREY, [0.45, hub + 0.12, k * 0.3], [0, 0, HALF + 0.25]), P(tube(0.035, 0.035, 0.95, 12), GREY, [-0.45, hub + 0.12, k * 0.3], [0, 0, HALF - 0.25])]));
  }
  const geo = {}; for (const [k, list] of Object.entries({ paintw, gloss, glass, inside, trim, metal, glow })) {
    const g = geo[k] = merge(list);
    if (k === 'paintw') { const p = g.attributes.position, c = g.attributes.color; for (let i = 0; i < p.count; i++) { const y = p.getY(i), q = 0.5 + 0.5 * step(base - 0.02, base + 0.34, y); c.setXYZ(i, c.getX(i) * q, c.getY(i) * q, c.getZ(i) * q); } }      // shade under the body
    if (up) g.translate(0, up, 0);
  }
  geo.ends = [[x1, fw], [x0, bw]].map(([x, w], i) => P(slab(classic ? [[-0.05, -0.05], [0.06, -0.04], [0.085, 0.0], [0.06, 0.04], [-0.05, 0.05]] : [[-0.1, -0.03], [0.035, -0.03], [0.05, 0.0], [0.035, 0.03], [-0.1, 0.035]], w * (classic ? 2.24 : 1.96), 0.02, 0.012).rotateY(i ? Math.PI : 0), S.monster || S.clad ? '#22252a' : classic ? SILVER : S.roofC && id !== 'pip' ? S.roofC : paintC, [0, 0, 0])); geo.at = classic ? [[x1 + 0.03, chin + 0.05, 0], [x0 - 0.03, heel + 0.06, 0]] : [[x1 - 0.04, chin + 0.035 + up, 0], [x0 + 0.04, heel + bh * 0.33 + up, 0]];
  return geo;
}

// One wheel, seen from its outer side (+z): tyre, alloy, and the brake that stays still behind it.
function wheel(r, w, style, chunky, calliper, white, tint) {
  const h = w / 2, rim = chunky ? r * (r > 0.5 ? 0.54 : 0.6) : r * (white ? 0.62 : 0.76), spin = g => g.rotateX(HALF), groove = [];
  for (const y of [-0.42, 0, 0.42]) groove.push([r, h * (y - 0.1)], [r * 0.965, h * (y - 0.07)], [r * 0.965, h * (y + 0.07)], [r, h * (y + 0.1)]);
  const tyre = [P(spin(lathe([[rim, -h * 0.8], [rim * 1.04, -h * 0.94], [r * 0.9, -h], [r * 0.975, -h * 0.84], [r, -h * 0.66], ...groove, [r, h * 0.66], [r * 0.975, h * 0.84], [r * 0.9, h], [rim * 1.04, h * 0.94], [rim, h * 0.8]], 44)), RUBBER), P(tube(rim * 0.98, rim * 0.98, 0.02, 24), '#050506', [0, 0, -h * 0.5], [HALF, 0, 0])];
  if (chunky) for (let i = 0; i < 22; i++) for (const k of [1, -1]) { const a = (i + (k > 0 ? 0.5 : 0)) / 22 * Math.PI * 2; tyre.push(P(box(r * 0.17, r * 0.1, h * 0.95, 0.01, 1), '#1c1d20', [Math.cos(a) * r * 0.985, Math.sin(a) * r * 0.985, k * h * 0.5], [0, 0, a + HALF]), P(box(r * 0.1, r * 0.16, 0.02, 0.01, 1), '#1c1d20', [Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9, k * h], [0, 0, a])); }
  else if (white) tyre.push(P(new T.RingGeometry(rim * 1.05, r * 0.92, 44, 1), '#efece2', [0, 0, h * 1.0 + 0.004]));
  else for (const a of [0.2, 0.2 + Math.PI]) tyre.push(P(new T.RingGeometry(r * 0.85, r * 0.9, 14, 1, a, 0.9), '#d9dde2', [0, 0, h * 1.0 + 0.004]));
  const C = tint || { five: '#dfe4ea', star: '#2a2d32', twin: '#e6b53a', blade: '#23262b', truck: '#2a2d32', wire: '#d5dae0', steel: '#d5dae0' }[style], metal = [P(spin(lathe([[rim * 0.93, -h * 0.7], [rim * 0.95, h * 0.72], [rim * 0.98, h * 0.9], [rim * 1.03, h * 0.97], [rim * 1.04, h * 0.88]], 44)), style === 'five' ? SILVER : '#c9ced5')];
  const front = h * 0.74, spoke = (a, r0, r1, w0, w1, c = C, deep = 0.045) => metal.push(P(slab([[r0, -w0], [r1, -w1], [r1, w1], [r0, w0]], deep, 0.004, 0.008), c, [0, 0, front], [0, 0, a])), n = { five: 5, star: 5, twin: 10, blade: 7, truck: 6, wire: 24, steel: 0 }[style];
  if (style === 'steel') metal.push(P(new T.SphereGeometry(rim * 0.9, 30, 10, 0, Math.PI * 2, 0, 1.2).rotateX(HALF), SILVER, [0, 0, front - rim * 0.32], [0, 0, 0], [1, 1, 0.42]), P(ring(rim * 0.62, rim * 0.03, 30), '#8a9099', [0, 0, front + 0.0]));
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2;
    if (style === 'five') spoke(a, rim * 0.12, rim * 0.96, rim * 0.13, rim * 0.19);
    else if (style === 'star') { spoke(a - 0.13, rim * 0.12, rim * 0.96, rim * 0.05, rim * 0.075); spoke(a + 0.13, rim * 0.12, rim * 0.96, rim * 0.05, rim * 0.075); }
    else if (style === 'twin') spoke(a, rim * 0.12, rim * 0.96, rim * 0.045, rim * 0.06);
    else if (style === 'blade') { spoke(a, rim * 0.12, rim * 0.96, rim * 0.04, rim * 0.13); spoke(a + 0.05, rim * 0.4, rim * 0.96, rim * 0.012, rim * 0.022, SILVER, 0.052); }
    else if (style === 'wire') { const q = a + (i % 2 ? 0.09 : -0.09); metal.push(P(box(rim * 0.84, rim * 0.03, 0.012, 0, 1), C, [Math.cos(q) * rim * 0.55, Math.sin(q) * rim * 0.55, front + (i % 2) * 0.03], [0, 0, q])); }
    else { spoke(a, rim * 0.12, rim * 0.94, rim * 0.13, rim * 0.16); for (const q of [0, 0.52]) metal.push(P(tube(rim * 0.045, rim * 0.045, 0.03, 8), SILVER, [Math.cos(a + q) * rim * 0.98, Math.sin(a + q) * rim * 0.98, h * 0.96], [HALF, 0, 0])); }
  }
  if (style === 'truck') metal.push(P(ring(rim * 0.98, rim * 0.05, 40), calliper, [0, 0, h * 0.9]));
  metal.push(P(tube(rim * 0.2, rim * 0.24, 0.07, 20), C, [0, 0, front], [HALF, 0, 0]), P(tube(rim * 0.12, rim * 0.12, 0.03, 18), calliper, [0, 0, front + 0.035], [HALF, 0, 0])); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; metal.push(P(tube(rim * 0.03, rim * 0.03, 0.03, 8), SILVER, [Math.cos(a) * rim * 0.17, Math.sin(a) * rim * 0.17, front + 0.035], [HALF, 0, 0])); }
  const brake = [P(tube(rim * 0.74, rim * 0.74, 0.02, 36), '#8f959d', [0, 0, h * 0.3], [HALF, 0, 0]), P(tube(rim * 0.36, rim * 0.36, 0.03, 24), '#3a3f47', [0, 0, h * 0.32], [HALF, 0, 0]), P(slab(Array.from({ length: 12 }, (_, i) => { const o = i < 6, a = -0.5 + (o ? i : 11 - i) * 0.2, q = rim * (o ? 0.84 : 0.5); return [Math.cos(a) * q, Math.sin(a) * q]; }), 0.07, 0.01, 0.01), calliper, [0, 0, h * 0.34], [0, 0, 2.6])];
  return { tyre: merge(tyre), metal: merge(metal), brake: merge(brake), whirl: P(new T.RingGeometry(rim * 0.22, rim * 0.95, 36, 1), new T.Color(C).lerp(new T.Color('#30343a'), 0.45), [0, 0, front + 0.034]) };
}

// Materials every car shares.
export const TOY = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 });
TOY.shared = true;
const MATS = {
  paintw: new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.5, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.05 }),
  gloss: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.2, envMapIntensity: 0.9 }),
  glass: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.03, metalness: 0, transparent: true, depthWrite: false, envMapIntensity: 1.25, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor }),
  inside: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, envMapIntensity: 1.1 }),
  trim: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.05, envMapIntensity: 0.8 }),
  metal: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0.92, envMapIntensity: 1.35 }),
  glow: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, emissive: '#ffffff', emissiveIntensity: 0.0 }),
  whirl: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.6, transparent: true, opacity: 0, depthWrite: false }),
};
const stop = { value: 0 };                                                 // how hard the brake lights shine
const UNDER = new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, fog: false, map: picture(64, 64, (c, w, h) => { const k = c.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2); k.addColorStop(0, 'rgba(0,0,0,1)'); k.addColorStop(0.55, 'rgba(0,0,0,.72)'); k.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = k; c.fillRect(0, 0, w, h); }) });
// Light from under the car, on the road.
const NEON = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending, map: picture(128, 64, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); for (const [q, o] of [[1, 0.3], [0.78, 0.4], [0.6, 0.6]]) { const k = c.createRadialGradient(0, 0, 0, 0, 0, w / 2 * q); k.addColorStop(0, `rgba(255,255,255,${o})`); k.addColorStop(0.6, `rgba(255,255,255,${o * 0.5})`); k.addColorStop(1, 'rgba(255,255,255,0)'); c.save(); c.translate(w / 2, h / 2); c.scale(1, h / w); c.fillStyle = k; c.fillRect(-w, -w, w * 2, w * 2); c.restore(); } }) });
const BEAM = new T.ShaderMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, vertexShader: 'varying vec3 n,e;varying float h;void main(){h=position.x/9.;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 n,e;varying float h;void main(){float k=max(dot(normalize(n),normalize(e)),0.);gl_FragColor=vec4(vec3(1.,.9,.68)*k*k*pow(max(0.,1.-h),2.4)*.15,1.);}' });
MATS.glow.onBeforeCompile = s => { s.uniforms.stop = stop; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float stop;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance*=vColor.rgb*(vColor.r>.4&&vColor.g<.2?.75+stop*2.6:1.);'); };      // lamps shine in their own colour
// Car paint: tiny metal flakes close up, and a deeper colour where the body curves away.
MATS.paintw.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt=position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    float turned=1.-abs(dot(normal,normalize(vViewPosition)));diffuseColor.rgb*=mix(1.12,.42,turned*turned);
    vec3 cell=vAt*130.;float seen=1.-smoothstep(.25,.9,length(fwidth(cell)));cell=floor(cell);float flake=fract(sin(dot(cell,vec3(12.99,78.23,37.72)))*43758.5453);diffuseColor.rgb*=1.+seen*(flake-.45)*.5;`);
};
// Windows: reflections stay bright however clear the glass is.
MATS.glass.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float edge=1.-abs(dot(normal,normalize(vViewPosition)));float cover=mix(.5,.85,edge*edge);gl_FragColor=vec4(totalDiffuse*cover+totalSpecular,cover);'); };
const METAL = MATS.paintw.clone(); METAL.metalness = 0.95; METAL.roughness = 0.2; METAL.onBeforeCompile = MATS.paintw.onBeforeCompile;
export const setShine = map => { for (const m of [...Object.values(MATS), METAL]) m.envMap = map; };
let LIT = false;
export const setLamps = on => { LIT = on; MATS.glow.emissiveIntensity = on ? 1.7 : 1.1; };

// `kit`: the parts chosen in the garage, as { rim, tint, glow, sticker }.
export function makeCar(id, paint, ghost, kit = {}) {
  const spec = CARS.find(c => c.id === id) || CARS[0], S = SHAPES[spec.id], g = new T.Group(), shell = new T.Group(), geos = [];
  const add = (parent, geo, mat, cast = true) => { const m = new T.Mesh(geo, ghost || mat); m.castShadow = cast && !ghost; m.receiveShadow = !ghost; parent.add(m); geos.push(geo); return m; };
  const { ends, at, ...parts } = model(spec.id, METALS[paint] || paint || spec.color, kit.sticker), skin = METALS[paint] ? METAL : MATS.paintw; g.bumpers = ends.map((geo, i) => { const m = add(shell, geo, S.face === 'classic' ? MATS.metal : skin); m.position.set(...at[i]); m.loose = 0; return m; });
  for (const [k, geo] of Object.entries(parts)) { const m = add(shell, geo, k === 'paintw' ? skin : MATS[k], k === 'paintw' || k === 'trim'); if (k === 'glass') { m.renderOrder = 2; if (ghost) m.visible = false; } }
  g.add(shell); g.shell = shell; g.wheels = [];
  const w = S.monster ? 0.44 : S.lift ? 0.26 : 0.22, geo = wheel(S.r, w, kit.rim || S.rim, S.lift && !S.soft, S.calliper, S.white && !kit.rim, kit.tint), z = S.monster ? 0.78 : Math.max(...S.wide.map(p => p[1])) - w / 2 + 0.005;
  for (const [i, x] of [AXLE, -AXLE].entries()) for (const k of [z, -z]) {
    const m = new T.Group(); for (const [q, mat] of [['tyre', MATS.trim], ['metal', MATS.metal], ['brake', MATS.metal]]) { const o = add(m, geo[q], mat, q === 'tyre'); if (k < 0) o.scale.z = -1; if (q === 'brake') m.brake = o; }
    m.position.set(x, GROUND + S.r, k); m.home = m.position.y; m.axle = i; g.add(m); g.wheels.push(m);
  }
  g.turn = (dx, comp) => { for (const m of g.wheels) { m.rotation.z -= dx / S.r; m.brake.rotation.z = -m.rotation.z; m.position.y = m.home + Math.min(0.2, Math.max(-0.13, comp[m.axle] - 0.18)); } };
  // Crumple the body round a knock. Two at the same end and the bumper hangs off; it returns the bumper once it should fall.
  g.dent = (x, y, k) => {
    const cz = (Math.random() - 0.5) * 1.1, deep = Math.min(0.15, 0.05 + k * 0.008), R = 0.62, cx = x + Math.sign(x) * 0.35, cy = y + (S.lift || 0);
    for (const m of shell.children) {
      if (g.bumpers.includes(m)) continue; const p = m.geometry.attributes.position, n = m.geometry.attributes.normal; let hit = false;
      for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), d = Math.hypot(X - cx, (Y - cy) * 1.2, (Z - cz) * 0.8); if (d > R) continue; hit = true; const f = (1 - d / R) ** 1.3, w = Math.sin(X * 23 + Z * 17) * Math.sin(Y * 31 + X * 9), q = deep * f * (1 + 0.6 * w); p.setXYZ(i, X - Math.sign(x) * q, Y - (Y > 0 ? q * 0.7 : -q * 0.3), Z - Math.sign(Z) * q * 0.7); const a = f * 0.42, nx = n.getX(i) + Math.sin(Z * 19 + Y * 13) * a, ny = n.getY(i) + w * a, nz = n.getZ(i) + Math.sin(X * 17 + Y * 11) * a, l = Math.hypot(nx, ny, nz) || 1; n.setXYZ(i, nx / l, ny / l, nz / l); }
      if (hit) { p.needsUpdate = n.needsUpdate = true; }
    }
    const b = g.bumpers[x > 0 ? 0 : 1]; if (b.loose < 3) b.loose++; if (b.loose === 1) { b.rotation.x = cz > 0 ? 0.1 : -0.1; b.position.y -= 0.02; } if (b.loose === 2) { b.rotation.x *= 3; b.position.y -= 0.09; } return b.loose === 3 && b.parent === shell ? b : null;
  };
  // Blurred spokes at speed, a soft shadow underneath, and headlight beams after dark.
  if (!ghost) {
    for (const m of g.wheels) { const o = add(m, geo.whirl, MATS.whirl, false); o.renderOrder = 1; if (m.position.z < 0) o.scale.z = -1; }
    const add2 = (geom, mat) => { const m = new T.Mesh(geom, mat); g.add(m); geos.push(geom); return m; };
    g.under = add2(new T.PlaneGeometry(4.1, S.monster ? 2.9 : 2.3).rotateX(-HALF), UNDER); g.under.position.y = GROUND + 0.03; g.under.renderOrder = 1;
    g.beams = [0.42, -0.42].map(z => { const m = add2(new T.CylinderGeometry(1.5, 0.1, 9, 18, 1, true).translate(0, 4.5, 0).rotateZ(-HALF - 0.05), BEAM); m.position.set(S.top.at(-1)[0], (S.lift || 0) - 0.26, z); m.renderOrder = 4; m.visible = LIT; return m; });
  }
  if (S.windup) { g.windup = add(shell, merge([P(tube(0.03, 0.03, 0.22, 10), SILVER, [0, 0, 0], [0, 0, HALF]), P(ring(0.085, 0.026, 18), SILVER, [-0.13, 0.095, 0], [0, HALF, 0]), P(ring(0.085, 0.026, 18), SILVER, [-0.13, -0.095, 0], [0, HALF, 0])]), MATS.metal); g.windup.position.set(S.top[0][0] - 0.1, 0.12, 0); }
  const neon = kit.glow || S.neon;
  if (neon && !ghost) { const m = new T.Mesh(new T.PlaneGeometry(4.6, 3).rotateX(-HALF), NEON.clone()); m.material.color.set(neon === 'rainbow' ? '#ff2e88' : neon); m.position.y = GROUND + 0.045; m.renderOrder = 2; g.add(m); geos.push(m.geometry); g.neon = m; }
  let sway = 0, was = 0, tilt = 0, tiltV = 0, dip = 0, dipV = 0;
  // Called every frame: v is speed. The body squats when it pulls away, dives when it brakes and sinks when it lands.
  g.live = (dt, v, brake, grounded) => {
    const q = Math.min(dt, 0.04), pull = Math.max(-40, Math.min(40, (v - was) / Math.max(q, 0.004))); was = v; tiltV += ((grounded ? pull * 0.0016 : 0) - tilt) * 160 * q - tiltV * 11 * q; tilt += tiltV * q; dipV += -dip * 210 * q - dipV * 13 * q; dip = Math.max(-0.13, Math.min(0.09, dip + dipV * q));
    shell.rotation.z = Math.max(-0.07, Math.min(0.07, tilt)); shell.position.y = dip; stop.value += ((brake ? 1 : 0) - stop.value) * Math.min(1, dt * 18); MATS.whirl.opacity = Math.max(0, Math.min(0.72, (Math.abs(v) - 7) / 14)); if (g.under) UNDER.opacity += ((grounded ? 0.85 : 0) - UNDER.opacity) * Math.min(1, dt * 14);
    if (g.windup) g.windup.rotation.x += dt * (1.5 + Math.abs(v)); if (g.neon) { g.neon.visible = grounded; if (neon === 'rainbow') g.neon.material.color.setHSL(performance.now() / 4000 % 1, 1, 0.55); } if (spec.wobble) { sway += dt * (3 + Math.abs(v)); shell.rotation.x = Math.sin(sway) * 0.035; shell.rotation.z += Math.sin(sway * 1.7) * 0.012; }
  };
  g.drop = k => { dipV -= k; };
  g.free = () => { new Set(geos).forEach(x => x.dispose()); g.neon?.material.dispose(); };
  return g;
}
