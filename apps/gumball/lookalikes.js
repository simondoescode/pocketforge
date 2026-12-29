// Ten cars in the style of real ones, with our own names and no badges. The shape of each is a row for SHAPES in cars.js, which draws the body, cabin,
// seats, doors and arches. What makes a car look like itself is here: `front` its lamps and grille, `rear` its tail lamps, `more` everything else.
// Each gets the kit K from model() in cars.js. Heights on the nose and tail go from 0 (bottom) to 1 (top): K.fy(h) and K.ry(h).
import { Euler, Vector3 } from './vendor/three.js';
import { part as P, box, ball, tube, ring, slab } from './shapes.js';
const H = Math.PI / 2, INK = '#050607', DARK = '#0b0d10', LAMP = '#f3f8ff', RED = '#e0101c', STEEL = '#d5dae0', AMBER = '#ffa53a', two = [1, -1];

export const LOOKALIKES = [
  { id: 'birdie', kind: 'Street', name: 'Birdie', color: '#f1f3f5', speed: 1.04, pull: 1.16, spin: 1, grip: 1.25, heavy: 0.95, says: 'A hot hatch that loves a corner' },
  { id: 'mayfair', kind: 'City', name: 'Mayfair', color: '#c2622d', speed: 0.98, pull: 1.12, spin: 0.95, grip: 1.45, heavy: 1.4, says: 'Smart, tall and good in all weathers' },
  { id: 'gallop', kind: 'Muscle', name: 'Gallop', color: '#1d6b3f', speed: 1.1, pull: 1.34, spin: 0.95, grip: 0.8, heavy: 1.2, says: 'A long bonnet and a big V8' },
  { id: 'wasp', kind: 'Sports', name: 'Wasp', color: '#ffd60a', speed: 1.08, pull: 1.18, spin: 1.2, grip: 1.35, heavy: 0.8, says: 'Tiny, light and full of sting' },
  { id: 'bubbles', kind: 'Street', name: 'Bubbles', color: '#8a2be0', speed: 1.12, pull: 1.3, spin: 1.15, grip: 1, heavy: 1, says: 'Two bubbles on the roof, wide at the back' },
  { id: 'agent', kind: 'Sports', name: 'Agent', color: '#a9b4be', speed: 1.14, pull: 1.32, spin: 1.05, grip: 1.05, heavy: 1.1, says: 'Very smooth, and never late' },
  { id: 'liberty', kind: 'Muscle', name: 'Liberty', color: '#1273ff', speed: 1.17, pull: 1.42, spin: 1.05, grip: 1.15, heavy: 1.05, says: 'A thundering V8 behind the seats' },
  { id: 'swan', kind: 'Racer', name: 'Swan', color: '#a8e02a', speed: 1.17, pull: 1.38, spin: 1.15, grip: 1.45, heavy: 0.95, says: 'The big wing holds it to the road' },
  { id: 'rosetta', kind: 'Super', name: 'Rosetta', color: '#d3101b', speed: 1.21, pull: 1.44, spin: 1.2, grip: 1.25, heavy: 0.88, says: 'Small, red and extremely loud' },
  { id: 'teardrop', kind: 'Super', name: 'Teardrop', color: '#ff7a00', speed: 1.23, pull: 1.45, spin: 1.2, grip: 1.25, heavy: 0.84, says: 'Slips through the air like a raindrop' },
];

// ---- things several of them share
const wrap = (K, list, a, b, u, v, c, o = {}) => list.push(K.patch(K.body, a, b, u, v, c, { nx: Math.max(3, Math.round(Math.abs(b - a) * 30)), nv: 4, lift: 0.009, ...o }));
// A black lamp housing on the wing, `len` long, with a bright line along the bottom or top of it.
function eyes(K, { len = 0.4, lo = 0.48, hi = 0.63, lean = -0.12, from = 0.03, line = 'low', dots = [], back = DARK }) {
  const a = K.x1 - len, b = K.x1 - from; wrap(K, K.gloss, a, b, lo, hi, back, { lean, nx: 12, nv: 6, lift: 0.007 });
  if (line === 'low') wrap(K, K.glow, a + 0.03, b - 0.01, lo + 0.004, lo + 0.024, LAMP, { nv: 1, lift: 0.014 }); if (line === 'high') wrap(K, K.glow, a + 0.03 + lean * 0.3, b - 0.02, hi - 0.03, hi - 0.006, LAMP, { nv: 1, lift: 0.014 });
  for (const [d, v] of dots) { const [z, y] = K.body(K.x1 - d, v); for (const k of two) { K.metal.push(P(ball(0.03, 12), STEEL, [K.x1 - d, y - 0.006, k * (z - 0.016)])); K.glow.push(P(ball(0.019, 10), LAMP, [K.x1 - d + 0.01, y + 0.003, k * (z - 0.004)])); } }
}
const bar = (K, list, y, h, w, c, deep = 0.03, out = 0) => list.push(P(box(deep, h, w, Math.min(0.008, h / 3), 1), c, [K.x1 + 0.012 + out, y, 0]));
const mouth = (K, pts, c = INK, out = 0) => K.gloss.push(K.face(pts, 0.05, K.x1 - 0.002 + out, c, 0.02));
const honey = (K, z0, z1, y0, y1, n = 3) => { for (let j = 0; j < n; j++) for (let z = z0 + (j % 2) * 0.03, i = 0; z <= z1; z += 0.06, i++) K.metal.push(P(new RingGeo(), '#3b4047', [K.x1 + 0.026, y0 + (y1 - y0) * (j + 0.5) / n, z], [0, H, 0])); };
class RingGeo { constructor() { return ring(0.026, 0.005, 6); } }
const slats = (K, y0, y1, w, n, c = '#4a4f57') => { for (let i = 1; i < n; i++) bar(K, K.metal, y0 + (y1 - y0) * i / n, 0.01, w, c, 0.012, 0.022); };
const lampAt = (K, z, y, w, h, tilt = 0, c = RED) => K.glow.push(P(box(0.022, h, w, Math.min(h, w) / 3), c, [K.x0 - 0.03, y, z], [tilt, 0, 0]));
const panel = (K, h, tall, w = 1, c = '#0a0405') => K.gloss.push(K.plate(K.bw * w, K.ry(h) - tall / 2, K.ry(h) + tall / 2, 0.05, K.x0 - 0.004, c, 0.97, 0.03));
const pipe = (K, z, y, r = 0.052) => { K.metal.push(P(tube(r, r, 0.14, 20), STEEL, [K.x0 - 0.035, y, z], [0, 0, H])); K.trim.push(P(tube(r * 0.82, r * 0.82, 0.146, 16), '#030303', [K.x0 - 0.037, y, z], [0, 0, H])); };
const intake = (K, x, y, l, h, z = 0.002) => { for (const k of two) K.gloss.push(P(slab([[-l * 0.45, -h * 0.5], [l * 0.55, -h * 0.05], [l * 0.42, h * 0.42], [-l * 0.45, h * 0.5]], 0.03, 0.03, 0.01), INK, [x, y, k * (K.wide(x) + z)], [0, k * -0.2, 0])); };
// Slats across the engine cover, following the back window down.
const slatted = (K, a, b, n) => { for (let i = 0; i < n; i++) { const x = a + (b - a) * i / (n - 1); K.trim.push(K.patch(K.cabin, x, x + 0.035, 0.66, 1, INK, { nx: 1, nv: 5, lift: 0.024 })); } };
const roofWing = (K, len = 0.2) => { const x = K.rb, y = K.roof(x); K.paintw.push(P(slab([[-len, -0.012], [0.06, 0.004], [0.06, 0.03], [-len + 0.02, 0.018]], K.cw * 1.72, 0.02, 0.008), K.roofC, [x, y + 0.004, 0], [0, 0, 0.16])); K.glow.push(P(box(0.012, 0.012, 0.22, 0.003, 1), RED, [x - len, y - len * 0.16 + 0.004, 0])); };

export const LOOKS = {
  // A square little hatchback with thick rear pillars, a red line across its nose and a honeycomb below.
  birdie: {
    top: [[-1.5, 0.12], [-1.2, 0.14], [0, 0.11], [0.6, 0.09], [1.1, 0.04], [1.54, -0.07]], wide: [[-1.5, 0.64], [-0.95, 0.72], [0, 0.68], [0.95, 0.72], [1.54, 0.61]], roof: [[-1.47, 0.14], [-1.3, 0.42], [-1.05, 0.53], [-0.3, 0.56], [0.1, 0.5], [0.72, 0.08]], cab: [0.61, 0.49], pillars: [[-1.26, -0.88, -0.1], [-0.3, -0.21, 0], [0.12, 0.2, 0.42]], r: 0.345, rim: 'five', hump: 0.02, calliper: '#e0101c', four: true, pipes: [0.66],
    front(K) {
      const y = K.fy(0.8); eyes(K, { len: 0.34, lo: 0.47, hi: 0.62, line: 'high', dots: [[0.12, 0.53], [0.21, 0.54]] }); K.gloss.push(K.plate(K.fw * 0.92, y - 0.05, y + 0.045, 0.05, K.x1, INK, 1, 0.01)); bar(K, K.paintw, y - 0.052, 0.018, K.fw * 1.86, RED, 0.04, 0.012); bar(K, K.glow, y + 0.03, 0.01, K.fw * 1.3, LAMP, 0.02, 0.02);
      mouth(K, [[-K.fw * 0.94, K.fy(0.04)], [K.fw * 0.94, K.fy(0.04)], [K.fw * 0.86, K.fy(0.5)], [-K.fw * 0.86, K.fy(0.5)]]); honey(K, -K.fw * 0.78, K.fw * 0.78, K.fy(0.08), K.fy(0.48), 4);
      for (const k of two) for (const [a, b] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) K.glow.push(P(ball(0.013, 8), LAMP, [K.x1 + 0.036, K.fy(0.27) + a * 0.034, k * K.fw * 0.76 + b * 0.034]));
    },
    rear(K) { wrap(K, K.glow, K.x0 + 0.015, K.x0 + 0.2, 0.42, 0.56, RED, { lean: 0.03 }); wrap(K, K.gloss, K.x0 + 0.03, K.x0 + 0.15, 0.47, 0.49, '#2a0508', { lift: 0.014 }); for (const k of two) { lampAt(K, k * K.bw * 0.8, K.ry(0.8), 0.2, 0.09); K.gloss.push(P(box(0.024, 0.014, 0.17, 0.003, 1), '#2a0508', [K.x0 - 0.031, K.ry(0.8), k * K.bw * 0.8])); } },
    more(K) { roofWing(K, 0.15); wrap(K, K.paintw, -0.5, 0.52, 0.115, 0.135, RED, { nv: 1 }); },
  },
  // Tall and wedge-shaped: the windows shrink towards the back, under a black roof that seems to float.
  mayfair: {
    top: [[-1.48, 0.28], [-1.1, 0.29], [-0.4, 0.25], [0.3, 0.2], [1.05, 0.17], [1.5, 0.05]], wide: [[-1.48, 0.66], [-0.95, 0.77], [0, 0.7], [0.95, 0.76], [1.5, 0.64]], roof: [[-1.45, 0.31], [-1.3, 0.55], [-0.8, 0.63], [-0.1, 0.68], [0.2, 0.62], [0.8, 0.19]], cab: [0.63, 0.51], pillars: [[-1.27, -1.0, -0.08], [-0.42, -0.34, 0], [0.22, 0.29, 0.42]], r: 0.41, rim: 'star', lift: 0.1, clad: true, soft: true, hump: 0.02, roofC: '#0d0f12', calliper: '#8a8f96', four: true, pipes: [],
    front(K) {
      const y = K.fy(0.84); eyes(K, { len: 0.36, lo: 0.49, hi: 0.6, line: 'low', dots: [[0.1, 0.56], [0.18, 0.565]] }); K.gloss.push(K.plate(K.fw * 0.96, y - 0.055, y + 0.05, 0.05, K.x1, INK, 1, 0.015)); for (let i = -7; i <= 7; i++) K.metal.push(P(box(0.012, 0.07, 0.02, 0.003, 1), '#4a4f57', [K.x1 + 0.03, y, i * K.fw * 0.09]));
      mouth(K, [[-K.fw * 0.72, K.fy(0.2)], [K.fw * 0.72, K.fy(0.2)], [K.fw * 0.8, K.fy(0.48)], [-K.fw * 0.8, K.fy(0.48)]]); slats(K, K.fy(0.2), K.fy(0.48), K.fw * 1.3, 4); K.metal.push(P(slab([[-0.04, 0], [0.05, 0.03], [0.05, 0.05], [-0.04, 0.1]], K.fw * 1.2, 0.01, 0.006), '#aeb6bf', [K.x1 + 0.01, K.fy(0) - 0.01, 0]));
      for (const k of two) K.gloss.push(P(box(0.03, 0.13, 0.05, 0.01), INK, [K.x1 + 0.01, K.fy(0.38), k * K.fw * 0.95]));
    },
    rear(K) { panel(K, 0.84, 0.1); for (const k of two) for (const d of [0, 1]) lampAt(K, k * (K.bw * 0.84 - d * 0.125), K.ry(0.84), 0.1, 0.055); wrap(K, K.glow, K.x0 + 0.02, K.x0 + 0.19, 0.44, 0.5, RED); K.metal.push(P(slab([[-0.05, 0], [0.04, -0.01], [0.04, 0.05], [-0.05, 0.08]], K.bw * 1.2, 0.01, 0.006), '#aeb6bf', [K.x0 + 0.005, K.ry(0.02), 0])); },
    more(K) { roofWing(K, 0.13); for (const k of two) { K.gloss.push(P(slab([[-0.12, 0], [0.12, 0.02], [0.12, 0.05], [-0.12, 0.04]], 0.02, 0.01, 0.004), INK, [0.58, 0.05, k * (K.wide(0.58) + 0.004)])); } wrap(K, K.gloss, K.c1 + 0.02, K.x1 - 0.42, 0.72, 0.735, INK); },
  },
  // The muscle car: six-sided grille, three bars in every lamp, a fastback roof and wide hips.
  gallop: {
    top: [[-1.62, 0.13], [-1.3, 0.16], [-0.6, 0.12], [0.3, 0.11], [1.1, 0.08], [1.7, 0]], wide: [[-1.62, 0.66], [-0.95, 0.79], [0, 0.66], [0.95, 0.76], [1.7, 0.66]], roof: [[-1.46, 0.14], [-0.95, 0.36], [-0.45, 0.47], [-0.08, 0.46], [0.42, 0.1]], cab: [0.57, 0.43], pillars: [[-0.98, -0.62, -0.25], [-0.06, 0.01, 0.34]], r: 0.355, rim: 'star', hump: 0.06, spoiler: 0.15, stripe: '#111317', calliper: '#e0101c', pipes: [0.6, 0.8],
    front(K) {
      const a = K.fy(0.34), m = K.fy(0.62), b = K.fy(0.9), w = K.fw; mouth(K, [[-w * 0.5, a], [w * 0.5, a], [w * 0.72, m], [w * 0.62, b], [-w * 0.62, b], [-w * 0.72, m]]); honey(K, -w * 0.52, w * 0.52, a + 0.02, b - 0.02, 5); mouth(K, [[-w * 0.9, K.fy(0.03)], [w * 0.9, K.fy(0.03)], [w * 0.8, K.fy(0.24)], [-w * 0.8, K.fy(0.24)]]); slats(K, K.fy(0.03), K.fy(0.24), w * 1.5, 3);
      for (const k of two) { K.gloss.push(K.face([[k * w * 0.72, K.fy(0.6)], [k * w * 1.02, K.fy(0.64)], [k * w * 1.02, K.fy(0.88)], [k * w * 0.68, K.fy(0.84)]], 0.05, K.x1 + 0.002, DARK)); for (let i = 0; i < 3; i++) K.glow.push(P(box(0.014, 0.05, 0.014, 0.004, 1), LAMP, [K.x1 + 0.036, K.fy(0.74), k * w * (0.78 + i * 0.09)], [k * 0.3, 0, 0])); K.gloss.push(P(box(0.05, 0.09, 0.05, 0.012), INK, [K.x1 + 0.0, K.fy(0.42), k * w * 0.94])); }
      wrap(K, K.gloss, K.x1 - 0.32, K.x1 - 0.02, 0.5, 0.58, DARK, { lean: -0.1 }); wrap(K, K.glow, K.x1 - 0.3, K.x1 - 0.05, 0.56, 0.575, LAMP, { nv: 1, lift: 0.014 });
    },
    rear(K) { panel(K, 0.76, 0.14); for (const k of two) for (let i = 0; i < 3; i++) lampAt(K, k * (K.bw * 0.88 - i * 0.09), K.ry(0.76), 0.055, 0.115, k * 0.16); K.metal.push(P(ring(0.05, 0.008, 20), '#6a7079', [K.x0 - 0.028, K.ry(0.76), 0], [0, H, 0])); },
    more(K) { for (const k of two) { K.trim.push(P(slab([[-0.17, 0], [0.14, 0], [0.1, 0.02], [-0.13, 0.025]], 0.15, 0.03, 0.006), INK, [0.92, K.top(0.92) + 0.045, k * 0.27])); K.gloss.push(P(slab([[-0.13, 0], [0.05, 0], [0.12, 0.13], [-0.03, 0.13]], 0.02, 0.02, 0.006), INK, [-0.82, 0.16, k * 0.565], [k * 0.28, 0, 0])); } intake(K, -0.46, -0.1, 0.24, 0.12); wrap(K, K.trim, -0.5, 0.52, 0.12, 0.2, '#111317', { lean: -0.06 }); },
  },
  // Small, light and mid-engined: tall slim lamps, holes in the bonnet, thin C-shaped tail lamps.
  wasp: {
    top: [[-1.44, 0.08], [-1.1, 0.16], [-0.55, 0.13], [0.25, 0.05], [1, 0.02], [1.5, -0.2]], wide: [[-1.44, 0.63], [-0.95, 0.78], [-0.05, 0.58], [0.95, 0.74], [1.5, 0.55]], roof: [[-1.2, 0.15], [-0.62, 0.37], [-0.15, 0.45], [0.12, 0.43], [0.8, 0.01]], cab: [0.54, 0.4], pillars: [[-0.66, -0.36, -0.32], [0.16, 0.23, 0.42]], r: 0.34, rim: 'blade', hump: 0.075, spoiler: 0.09, roofC: '#0d0f12', calliper: '#e0101c', pipes: [0.5],
    front(K) {
      const w = K.fw; eyes(K, { len: 0.5, lo: 0.53, hi: 0.64, lean: -0.16, line: 'high', dots: [[0.13, 0.57], [0.23, 0.58], [0.33, 0.59]] }); mouth(K, [[-w * 0.62, K.fy(0.05)], [w * 0.62, K.fy(0.05)], [w * 0.5, K.fy(0.44)], [-w * 0.5, K.fy(0.44)]]); slats(K, K.fy(0.05), K.fy(0.44), w, 4);
      for (const k of two) { mouth(K, [[k * w * 0.7, K.fy(0.06)], [k * w * 0.98, K.fy(0.1)], [k * w * 0.98, K.fy(0.7)], [k * w * 0.78, K.fy(0.5)]]); K.glow.push(P(box(0.012, 0.012, w * 0.22, 0.003, 1), LAMP, [K.x1 + 0.03, K.fy(0.2), k * w * 0.85])); }
      wrap(K, K.gloss, K.x1 - 0.82, K.x1 - 0.5, 0.76, 0.88, INK, { lean: 0.14 }); wrap(K, K.paintw, K.x1 - 0.74, K.x1 - 0.71, 0.76, 0.88, K.paintC, { lean: 0.14, lift: 0.016 });
    },
    rear(K) { panel(K, 0.72, 0.16, 0.98); for (const k of two) { lampAt(K, k * K.bw * 0.72, K.ry(0.72) + 0.055, 0.3, 0.018); lampAt(K, k * K.bw * 0.72, K.ry(0.72) - 0.055, 0.3, 0.018); lampAt(K, k * (K.bw * 0.72 + 0.15), K.ry(0.72), 0.018, 0.12); } },
    more(K) { intake(K, -0.42, -0.14, 0.42, 0.3); slatted(K, K.c0 + 0.12, K.rb - 0.06, 4); },
  },
  // Long nose, short back, very wide hips and a double-bubble roof.
  bubbles: {
    top: [[-1.42, 0.1], [-1.12, 0.16], [-0.6, 0.12], [0.2, 0.11], [1.05, 0.08], [1.68, -0.1]], wide: [[-1.42, 0.65], [-0.95, 0.83], [-0.05, 0.61], [0.95, 0.76], [1.68, 0.58]], roof: [[-1.26, 0.15], [-0.85, 0.37], [-0.5, 0.46], [-0.12, 0.46], [0.4, 0.1]], cab: [0.54, 0.41], pillars: [[-0.86, -0.56, -0.24], [-0.1, -0.03, 0.34]], r: 0.355, rim: 'twin', hump: 0.08, roofC: '#0d0f12', calliper: '#ffc21a', pipes: [0.62],
    front(K) {
      const w = K.fw; eyes(K, { len: 0.46, lo: 0.5, hi: 0.66, lean: -0.2, line: 'low', dots: [[0.15, 0.58], [0.24, 0.6], [0.33, 0.61]] }); mouth(K, [[-w * 0.4, K.fy(0.05)], [w * 0.4, K.fy(0.05)], [w * 0.46, K.fy(0.42)], [-w * 0.46, K.fy(0.42)]]); honey(K, -w * 0.32, w * 0.32, K.fy(0.08), K.fy(0.4), 3);
      for (const k of two) { mouth(K, [[k * w * 0.52, K.fy(0.05)], [k * w * 0.98, K.fy(0.08)], [k * w * 0.98, K.fy(0.6)], [k * w * 0.58, K.fy(0.4)]]); K.trim.push(P(slab([[-0.16, 0], [0.12, 0], [0.08, 0.02], [-0.14, 0.026]], 0.07, 0.03, 0.006), INK, [1.02, K.top(1.02) + 0.075, k * 0.42])); }
    },
    rear(K) { for (const k of two) { K.gloss.push(P(box(0.05, 0.1, 0.3, 0.03), '#0a0405', [K.x0 - 0.006, K.ry(0.74), k * K.bw * 0.76], [k * -0.1, 0, 0])); lampAt(K, k * K.bw * 0.76, K.ry(0.74) + 0.022, 0.26, 0.026, k * -0.1); lampAt(K, k * K.bw * 0.86, K.ry(0.74) - 0.022, 0.1, 0.022, k * -0.1); } K.glow.push(P(slab([[-0.04, -0.03], [0.04, -0.03], [0, 0.04]], 0.02, 0.005, 0.004).rotateY(H), RED, [K.x0 - 0.09, K.ry(0.12), 0])); },
    more(K) {
      for (const k of two) K.paintw.push(P(ball(0.24, 22), K.roofC, [-0.36, K.high - 0.045, k * 0.195], [0, 0, 0], [2, 0.42, 0.78])); K.paintw.push(P(slab([[-0.2, 0.085], [-0.12, 0.1], [0.2, 0], [-0.1, -0.04]], K.bw * 1.96, 0.02, 0.014), K.paintC, [K.x0 + 0.17, K.tail + 0.01, 0]));
      intake(K, -0.48, 0.0, 0.2, 0.12); intake(K, 0.55, -0.02, 0.2, 0.1); wrap(K, K.trim, -0.5, 0.52, 0.1, 0.17, INK, { lean: -0.08 });
    },
  },
  // The British grand tourer: one wide grille with shoulders, slim lamps, and a thin red line curving up along the tail.
  agent: {
    top: [[-1.46, 0.07], [-1.1, 0.13], [-0.5, 0.1], [0.2, 0.1], [1.1, 0.07], [1.74, -0.07]], wide: [[-1.46, 0.63], [-0.95, 0.8], [-0.08, 0.62], [0.95, 0.76], [1.74, 0.62]], roof: [[-1.4, 0.09], [-0.98, 0.32], [-0.56, 0.44], [-0.2, 0.44], [0.34, 0.09]], cab: [0.55, 0.42], pillars: [[-0.96, -0.66, -0.25], [-0.16, -0.09, 0.34]], r: 0.36, rim: 'blade', hump: 0.06, calliper: '#ffc21a', pipes: [0.5, 0.68],
    front(K) {
      const w = K.fw, y = K.fy, shape = k => [[-w * 0.84 * k, y(0.12)], [w * 0.84 * k, y(0.12)], [w * 0.9 * k, y(0.4)], [w * 0.6 * k, y(0.62)], [w * 0.48 * k, y(0.8)], [-w * 0.48 * k, y(0.8)], [-w * 0.6 * k, y(0.62)], [-w * 0.9 * k, y(0.4)]];
      K.metal.push(K.face(shape(1.05), 0.04, K.x1 - 0.002, STEEL, 0.03)); mouth(K, shape(1), INK, 0.012); for (let i = 1; i < 7; i++) { const h = 0.12 + i * 0.095, r = h < 0.4 ? 0.82 : h < 0.62 ? 0.9 - (h - 0.4) * 1.36 : 0.56 - (h - 0.62) * 0.5; bar(K, K.metal, y(h), 0.013, w * 1.86 * r, '#9aa3ad', 0.014, 0.034); }
      eyes(K, { len: 0.44, lo: 0.52, hi: 0.63, lean: -0.16, line: 'low', dots: [[0.14, 0.58], [0.23, 0.59]] }); for (const k of two) K.trim.push(P(slab([[-0.17, 0], [0.12, 0], [0.09, 0.02], [-0.14, 0.024]], 0.06, 0.02, 0.006), INK, [0.86, K.top(0.86) + 0.045, k * 0.3], [0, k * 0.12, 0]));
    },
    rear(K) { K.gloss.push(K.plate(K.bw * 0.94, K.ry(0.5), K.ry(0.72), 0.04, K.x0 - 0.002, DARK, 0.92, 0.03)); for (let i = -9; i <= 9; i++) { const t = i / 9; lampAt(K, t * K.bw * 0.92, K.ry(0.94) - t ** 4 * 0.07, K.bw * 0.112, 0.02, (t ** 3) * 0.28 / K.bw); } },
    more(K) { K.paintw.push(P(slab([[-0.17, 0.07], [-0.11, 0.08], [0.2, 0], [-0.1, -0.03]], K.bw * 1.9, 0.02, 0.012), K.paintC, [K.x0 + 0.16, K.tail + 0.01, 0])); intake(K, 0.5, 0.0, 0.2, 0.13); for (const k of two) K.metal.push(P(box(0.36, 0.014, 0.014, 0.004, 1), STEEL, [0.34, 0.0, k * (K.wide(0.34) - 0.006)], [0, 0, -0.05])); },
  },
  // The American one with its engine in the middle: sharp creases, a big boomerang on each side, four square lamps and four pipes at the back.
  liberty: {
    top: [[-1.6, 0.16], [-1.2, 0.2], [-0.6, 0.16], [0.2, 0.05], [1, 0.01], [1.6, -0.21]], wide: [[-1.6, 0.7], [-0.95, 0.81], [0, 0.63], [0.95, 0.77], [1.6, 0.58]], roof: [[-1.3, 0.19], [-0.72, 0.39], [-0.2, 0.46], [0.08, 0.44], [0.8, 0.03]], cab: [0.55, 0.41], pillars: [[-0.68, -0.38, -0.3], [0.12, 0.19, 0.42]], r: 0.355, rim: 'star', hump: 0.06, spoiler: 0.17, roofC: '#0d0f12', calliper: '#ffc21a', pipes: [0.09, 0.26],
    front(K) {
      const w = K.fw, y = K.fy; eyes(K, { len: 0.5, lo: 0.49, hi: 0.62, lean: -0.2, line: 'low', dots: [[0.16, 0.56], [0.26, 0.58]] }); mouth(K, [[-w * 0.42, y(0.04)], [w * 0.42, y(0.04)], [w * 0.34, y(0.34)], [-w * 0.34, y(0.34)]]); slats(K, y(0.04), y(0.34), w * 0.7, 3);
      for (const k of two) { mouth(K, [[k * w * 0.5, y(0.04)], [k * w, y(0.08)], [k * w, y(0.68)], [k * w * 0.46, y(0.4)]]); K.metal.push(P(box(0.016, 0.014, w * 0.5, 0.004, 1), '#7d858e', [K.x1 + 0.03, y(0.3), k * w * 0.74], [k * -0.14, 0, 0])); K.glow.push(P(box(0.014, 0.014, w * 0.4, 0.004, 1), LAMP, [K.x1 + 0.032, y(0.56), k * w * 0.8], [k * -0.24, 0, 0])); }
      wrap(K, K.gloss, K.x1 - 0.9, K.x1 - 0.6, 0.86, 0.95, INK, { lean: 0.16 });
    },
    rear(K) { panel(K, 0.74, 0.2, 1.0); for (const k of two) for (const d of [0, 1]) { const z = k * (K.bw * 0.82 - d * 0.19), q = K.ry(0.76); K.glow.push(P(slab([[-0.075, -0.045], [0.06, -0.045], [0.08, 0.045], [-0.055, 0.045]].map(([a, b]) => [a * k, b]).sort(() => 0), 0.02, 0.012, 0.004).rotateY(-H), RED, [K.x0 - 0.032, q, z])); K.gloss.push(P(box(0.026, 0.03, 0.07, 0.008), '#1a0406', [K.x0 - 0.036, q - 0.004, z])); } },
    more(K) { for (const k of two) { const z = k * (K.wide(-0.36) + 0.004); K.gloss.push(P(slab([[-0.3, 0.22], [0.02, 0.2], [0.22, 0], [0.02, -0.24], [-0.26, -0.26], [-0.06, 0]], 0.03, 0.02, 0.01), INK, [-0.4, -0.1, z], [0, k * -0.24, 0])); K.metal.push(P(slab([[0.0, 0.2], [0.06, 0.2], [0.26, 0], [0.06, -0.24], [0.0, -0.24], [0.2, 0]], 0.03, 0.01, 0.006), '#23262b', [-0.38, -0.1, z + k * 0.012], [0, k * -0.24, 0])); } slatted(K, K.c0 + 0.14, K.rb - 0.08, 5); wrap(K, K.trim, -0.5, 0.52, 0.09, 0.15, INK); },
  },
  // The rear-engined one: round eyes on tall wings, a roof that slides down to the tail, and a wing hung from above on two swan necks.
  swan: {
    top: [[-1.56, 0.02], [-1.2, 0.13], [-0.6, 0.11], [0.3, 0.08], [1.0, 0.03], [1.5, -0.19]], wide: [[-1.56, 0.66], [-0.95, 0.83], [0, 0.63], [0.95, 0.77], [1.5, 0.56]], roof: [[-1.52, 0.04], [-1.02, 0.29], [-0.45, 0.48], [0, 0.53], [0.2, 0.49], [0.72, 0.07]], cab: [0.56, 0.42], pillars: [[-0.8, -0.52, -0.3], [0.13, 0.2, 0.4]], r: 0.36, rim: 'twin', hump: 0.085, stripe: '', calliper: '#ffc21a', pipes: [0.1],
    front(K) {
      const w = K.fw, y = K.fy; for (const k of two) {
        const d = 0.17, [z, h] = K.body(K.x1 - d, 0.6), at = [K.x1 - d, h - 0.012, k * (z - 0.05)], turn = [0, -k * 0.35, 0.62], on = (x, y, z) => { const v = new Vector3(x, y, z * k).applyEuler(new Euler(...turn)); return [at[0] + v.x, at[1] + v.y, at[2] + v.z]; };
        K.paintw.push(P(ball(0.15, 24), K.paintC, on(-0.05, 0, 0), turn, [0.95, 1, 0.86])); K.gloss.push(P(ball(0.13, 24), DARK, on(0.035, 0, 0), turn, [0.62, 1, 0.86])); for (const a of two) for (const b of two) K.glow.push(P(ball(0.022, 10), LAMP, on(0.108, a * 0.036, b * 0.036)));
        mouth(K, [[k * w * 0.62, y(0.08)], [k * w * 0.99, y(0.12)], [k * w * 0.99, y(0.58)], [k * w * 0.62, y(0.46)]]); K.glow.push(P(box(0.012, 0.014, w * 0.3, 0.004, 1), LAMP, [K.x1 + 0.032, y(0.5), k * w * 0.82], [k * -0.14, 0, 0])); K.gloss.push(K.patch(K.body, K.x1 - 0.72, K.x1 - 0.42, 0.84, 0.94, INK, { nx: 5, nv: 3, lift: 0.008, lean: 0.12, both: k > 0 }));
      }
      mouth(K, [[-w * 0.56, y(0.04)], [w * 0.56, y(0.04)], [w * 0.56, y(0.46)], [-w * 0.56, y(0.46)]]); honey(K, -w * 0.48, w * 0.48, y(0.08), y(0.44), 4); for (let i = 0; i < 5; i++) wrap(K, K.trim, 0.72 + i * 0.075, 0.755 + i * 0.075, 0.52, 0.66, INK, { nx: 2, lift: 0.012 });
    },
    rear(K) { panel(K, 0.86, 0.05); lampAt(K, 0, K.ry(0.86), K.bw * 1.86, 0.018); for (const k of two) lampAt(K, k * K.bw * 0.82, K.ry(0.86) - 0.004, 0.24, 0.036); for (const k of two) K.gloss.push(P(box(0.03, 0.1, 0.05, 0.01), INK, [K.x0 - 0.008, K.ry(0.5), k * K.bw * 0.9])); },
    more(K) {
      slatted(K, K.c0 + 0.12, K.rb - 0.24, 6); intake(K, -0.5, 0.02, 0.24, 0.16);
      const x = K.x0 + 0.2, y = 0.6; K.trim.push(P(slab([[-0.24, 0.05], [0.17, -0.02], [0.17, 0.005], [-0.24, 0.082]], 1.5, 0.01, 0.006), '#111317', [x, y, 0])); for (const k of two) { K.paintw.push(P(slab([[-0.28, -0.1], [0.18, -0.09], [0.2, 0.05], [-0.28, 0.13]], 0.022, 0.02, 0.005), RED, [x, y, k * 0.755])); K.trim.push(P(slab([[0.32, -0.5], [0.44, -0.5], [0.36, -0.12], [0.26, 0.1], [0.08, 0.14], [-0.06, 0.06], [0.06, 0.045], [0.2, 0.02], [0.28, -0.16]], 0.03, 0.01, 0.006), '#111317', [x, y, k * 0.34])); }
      wrap(K, K.paintw, -0.5, 0.52, 0.12, 0.2, RED, { lean: -0.06 }); K.paintw.push(P(slab([[-0.14, 0.05], [-0.08, 0.06], [0.16, 0], [-0.08, -0.03]], K.bw * 1.8, 0.02, 0.01), K.paintC, [K.x0 + 0.15, K.tail + 0.02, 0]));
    },
  },
  // The small Italian supercar: short, curvy, cab pushed forward, big ears of air intake and one pipe high in the middle.
  rosetta: {
    top: [[-1.5, 0.12], [-1.1, 0.2], [-0.6, 0.15], [0.2, 0.03], [1, 0], [1.54, -0.26]], wide: [[-1.5, 0.67], [-0.95, 0.82], [-0.05, 0.58], [0.95, 0.76], [1.54, 0.56]], roof: [[-1.12, 0.19], [-0.6, 0.38], [-0.12, 0.45], [0.16, 0.42], [0.88, -0.01]], cab: [0.54, 0.39], pillars: [[-0.64, -0.32, -0.38], [0.2, 0.27, 0.46]], r: 0.355, rim: 'five', hump: 0.09, calliper: '#ffc21a', pipes: [],
    front(K) {
      const w = K.fw, y = K.fy; eyes(K, { len: 0.42, lo: 0.5, hi: 0.63, lean: -0.05, line: 'high', dots: [[0.17, 0.56]] }); mouth(K, [[-w * 0.9, y(0.06)], [w * 0.9, y(0.06)], [w * 0.98, y(0.5)], [w * 0.6, y(0.4)], [-w * 0.6, y(0.4)], [-w * 0.98, y(0.5)]]); honey(K, -w * 0.76, w * 0.76, y(0.08), y(0.36), 3);
      K.trim.push(P(slab([[-0.1, 0], [0.08, 0], [0.06, 0.022], [-0.1, 0.03]], w * 0.9, 0.02, 0.006), INK, [K.x1 + 0.01, y(0.48), 0])); wrap(K, K.gloss, K.x1 - 0.66, K.x1 - 0.5, 0.78, 0.96, INK, { lean: 0.08 });
    },
    rear(K) { K.gloss.push(K.plate(K.bw * 0.95, K.ry(0.46), K.ry(0.9), 0.05, K.x0 - 0.004, DARK, 0.96, 0.05)); for (const k of two) { K.glow.push(P(box(0.022, 0.026, 0.23, 0.01), RED, [K.x0 - 0.03, K.ry(0.78), k * K.bw * 0.7])); lampAt(K, k * (K.bw * 0.7 + 0.1), K.ry(0.71), 0.03, 0.07); } pipe(K, 0, K.ry(0.62), 0.075); },
    more(K) {
      for (const k of two) { K.gloss.push(P(ball(0.17, 20), INK, [-0.5, 0.05, k * (K.wide(-0.5) - 0.04)], [0, k * -0.35, 0.2], [1.25, 0.72, 0.36])); K.paintw.push(P(ball(0.2, 20), K.paintC, [-0.66, 0.1, k * (K.wide(-0.6) - 0.02)], [0, k * -0.2, 0.15], [1.6, 0.55, 0.26])); }
      K.glass.push(P(box(0.4, 0.012, 0.44, 0.005, 1), '#0a1218', [-0.98, K.roof(-0.98) + 0.012, 0], [0, 0, 0.2])); K.paintw.push(P(box(0.26, 0.05, 0.13, 0.02), RED, [-0.98, K.roof(-0.98) - 0.0, 0.1], [0, 0, 0.2]), P(box(0.26, 0.05, 0.13, 0.02), RED, [-0.98, K.roof(-0.98) - 0.0, -0.1], [0, 0, 0.2]), P(slab([[-0.13, 0.03], [-0.08, 0.045], [0.14, 0], [-0.06, -0.03]], K.bw * 1.5, 0.02, 0.01), K.paintC, [K.x0 + 0.13, K.tail + 0.015, 0]));
      wrap(K, K.trim, -0.5, 0.52, 0.09, 0.14, INK);
    },
  },
  // Smooth as a pebble: a glass teardrop cabin, eyes set in deep dark sockets, two pipes high up.
  teardrop: {
    top: [[-1.5, 0.06], [-1.1, 0.16], [-0.6, 0.12], [0.2, 0.02], [1, -0.03], [1.64, -0.28]], wide: [[-1.5, 0.65], [-0.95, 0.8], [0, 0.6], [0.95, 0.75], [1.64, 0.55]], roof: [[-1.44, 0.08], [-0.92, 0.3], [-0.35, 0.44], [0.1, 0.45], [0.34, 0.39], [1.0, -0.02]], cab: [0.55, 0.36], pillars: [[-0.74, -0.6, -0.5], [0.32, 0.38, 0.5]], r: 0.35, rim: 'blade', hump: 0.07, calliper: '#19a8ff', pipes: [],
    front(K) {
      const w = K.fw, y = K.fy; wrap(K, K.gloss, K.x1 - 0.46, K.x1 - 0.02, 0.46, 0.68, INK, { nx: 14, nv: 8, lift: 0.008, lean: -0.16 }); wrap(K, K.glow, K.x1 - 0.42, K.x1 - 0.07, 0.6, 0.625, LAMP, { nv: 1, lift: 0.015 }); for (const d of [0.14, 0.22]) { const [z, h] = K.body(K.x1 - d, 0.55); for (const k of two) K.glow.push(P(ball(0.018, 10), LAMP, [K.x1 - d + 0.012, h + 0.012, k * (z + 0.004)])); }
      mouth(K, [[-w * 0.5, y(0.05)], [w * 0.5, y(0.05)], [w * 0.98, y(0.44)], [w * 0.9, y(0.56)], [w * 0.4, y(0.3)], [-w * 0.4, y(0.3)], [-w * 0.9, y(0.56)], [-w * 0.98, y(0.44)]]); K.paintw.push(P(slab([[-0.12, 0], [0.07, 0], [0.05, 0.022], [-0.12, 0.03]], w * 0.9, 0.02, 0.006), K.paintC, [K.x1 + 0.01, y(0.14), 0])); wrap(K, K.gloss, K.x1 - 0.8, K.x1 - 0.56, 0.72, 0.8, INK, { lean: 0.14 });
    },
    rear(K) { K.gloss.push(K.plate(K.bw * 0.97, K.ry(0.34), K.ry(0.9), 0.05, K.x0 - 0.004, INK, 0.96, 0.05)); for (let i = 1; i < 5; i++) K.metal.push(P(box(0.012, 0.01, K.bw * 1.7, 0.003, 1), '#33383f', [K.x0 - 0.03, K.ry(0.34 + i * 0.11), 0])); for (const k of two) { lampAt(K, k * K.bw * 0.74, K.ry(0.86), 0.3, 0.018, k * -0.06); lampAt(K, k * K.bw * 0.94, K.ry(0.72), 0.018, 0.09, k * -0.1); pipe(K, k * 0.13, K.ry(0.66), 0.06); } },
    more(K) { intake(K, -0.38, 0.0, 0.5, 0.2); slatted(K, K.c0 + 0.2, K.rb - 0.24, 4); K.trim.push(P(slab([[-0.16, 0.05], [0.16, 0], [0.16, 0.014], [-0.16, 0.075]], K.bw * 1.76, 0.01, 0.006), INK, [K.x0 + 0.17, K.tail + 0.06, 0])); wrap(K, K.trim, -0.5, 0.52, 0.08, 0.14, INK); },
  },
};
