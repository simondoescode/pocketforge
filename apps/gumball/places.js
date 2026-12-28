// The six places the road runs through: their light, their land, and what stands beside the road.
import { hash, noise, fbm, ridge } from './nature.js';
import { HALF, LANES } from './road.js';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), soft = u => { u = clamp(u); return u * u * (3 - 2 * u); };
// sky: top, low, glow · sun: where it is, its strength · amb: light from the sky · fog · low: colour of the water (or lava) · ground: three colours, flat, steep and odd patches
export const LOOKS = {
  canyon: { name: 'Canyon', sky: ['#2f73c9', '#f7cf9a', '#ff9d4a'], sun: [0.55, 0.5, -0.65], sunC: '#ffd9a4', sunK: 3.1, hemi: ['#a9cdf5', '#b0623a'], amb: 1.25, fog: '#eab98a', low: '#2f7f86', cloud: 0.25, ground: ['#cf8247', '#a9502b', '#dba066'], road: '#ffffff', bounce: '#b0623a' },
  alpine: { name: 'Pine pass', sky: ['#2a78d6', '#cfe6f7', '#fff0cc'], sun: [0.4, 0.7, 0.55], sunC: '#fff1d2', sunK: 2.9, hemi: ['#bcd9ff', '#566b34'], amb: 1.3, fog: '#c3d9e8', low: '#2c6f93', cloud: 0.6, ground: ['#6f9440', '#77726a', '#8aa34e'], road: '#f1f3f7', bounce: '#566b34' },
  city: { name: 'Neon city', sky: ['#0b0a2a', '#5b2278', '#ff4fa0'], sun: [0.5, 0.45, 0.6], sunC: '#b9c4ff', sunK: 1.9, hemi: ['#a9a2ff', '#a04a9c'], amb: 2.6, fog: '#54297a', low: '#151b4a', cloud: 0.3, night: 1, ground: ['#34324c', '#2b2940', '#3d3a58'], road: '#b9b4e0', bounce: '#2a1638' },
  beach: { name: 'Sunset beach', sky: ['#3a4fae', '#ff9f6e', '#ffd27a'], sun: [0.85, 0.24, 0.45], sunC: '#ffc487', sunK: 3.0, hemi: ['#c9b2ea', '#c08a55'], amb: 1.25, fog: '#f3a27c', low: '#2b8a9c', cloud: 0.5, ground: ['#ecc48a', '#d3a266', '#f5d9a6'], road: '#fff2ea', bounce: '#c08a55' },
  snow: { name: 'Frost peak', sky: ['#3f74c4', '#e6eefb', '#fff3dc'], sun: [0.5, 0.42, -0.6], sunC: '#fff0da', sunK: 2.6, hemi: ['#c6dcff', '#8fa4cc'], amb: 1.35, fog: '#dbe6f5', low: '#3c7fae', cloud: 0.7, ground: ['#eef3fb', '#7d86a0', '#dfe9f8'], road: '#dfe6f3', bounce: '#8fa4cc' },
  inferno: { name: 'The inferno', sky: ['#160507', '#7e1a0c', '#ff6a1e'], sun: [0.8, 0.3, -0.4], sunC: '#ffa266', sunK: 3.2, hemi: ['#ff9a72', '#c23a16'], amb: 2.3, fog: '#6d1c0e', low: '#ff5a10', cloud: 0.95, night: 1, lava: 1, ground: ['#3a2c2c', '#241b1d', '#55332a'], road: '#c9b4ae', bounce: '#5e1408' },
};
export const SEA = -4.2;
// How high the land is, d metres out from the edge of the road, on one side (-1 left, 1 right).
const LAND = {
  canyon: (d, side, x, z) => { const q = d - 16 - 16 * noise(x * 0.012 + 9, z * 0.012); return 1.1 * fbm(x * 0.05, z * 0.05) * soft(d / 14) + (q > 0 ? Math.min(1, q / 7) * (13 + 20 * noise(x * 0.016 + 40, z * 0.016 + 3)) + (q > 30 ? Math.min(1, (q - 30) / 9) * 22 * noise(x * 0.02, z * 0.02 + 70) : 0) : 0); },
  alpine: (d, side, x, z) => d * 0.1 * fbm(x * 0.03 + 5, z * 0.03) + Math.max(0, d - 26) ** 1.08 * 0.8 * ridge(x * 0.007 + 13, z * 0.009),
  city: () => 0,
  beach: (d, side, x, z) => side > 0 ? -7.5 * soft((d - 12 - 6 * noise(x * 0.03, z * 0.03)) / 26) : 2.6 * fbm(x * 0.04, z * 0.04 + 9) * soft(d / 16) + Math.max(0, d - 50) * 0.22 * fbm(x * 0.015, z * 0.015),
  snow: (d, side, x, z) => 1.5 * fbm(x * 0.05, z * 0.05) * soft(d / 10) + Math.max(0, d - 24) ** 1.1 * 0.82 * ridge(x * 0.008 + 3, z * 0.01),
  inferno: (d, side, x, z) => { const q = 10 + 7 * noise(x * 0.03, z * 0.03 + 5); return -7.5 * soft((d - q) / 7) * (1 - soft((d - q - 15) / 9)) + Math.max(0, d - q - 24) ** 1.1 * 1.05 * ridge(x * 0.014, z * 0.016 + 30); },
};
export const land = (place, d, side, x, z) => LAND[place](Math.max(0, d), side, x, z);
export const WALLS = { canyon: 1 };

// What stands beside each stretch of `len` metres. add(kind, along, out, { turn, size, colour, y }) puts one down: `out` is metres from the middle, right is positive.
const spread = (R, a, b) => a + (b - a) * R(), pick = (R, l) => l[Math.floor(R() * l.length)], sides = [-1, 1];
export const NEON = ['#ff2e88', '#1fe0ff', '#ffd23f', '#7d5bff', '#3dff9a', '#ff7a2f'];
export const DRESS = {
  canyon(add, R, len) { for (const k of sides) { for (let i = 0; i < 3; i++) add('cactus', R() * len, k * spread(R, 11, 26), { size: spread(R, 0.7, 1.25), turn: R() * 6 }); for (let i = 0; i < 3; i++) add('rocks', R() * len, k * spread(R, 10, 32), { size: spread(R, 0.5, 1.7), turn: R() * 6, colour: '#c2693c' }); for (let i = 0; i < 4; i++) add('scrub', R() * len, k * spread(R, 9.5, 24), { size: spread(R, 0.8, 1.4), turn: R() * 6, colour: '#c8b06a' }); if (R() < 0.2) add('arch', R() * len, k * spread(R, 24, 34), { size: spread(R, 0.8, 1.3), turn: spread(R, -0.5, 0.5) }); } },
  alpine(add, R, len, lite) { for (const k of sides) { for (let i = 0; i < (lite ? 7 : 11); i++) add('fir', R() * len, k * (11 + 62 * R() ** 1.6), { size: spread(R, 0.75, 1.5), turn: R() * 6 }); add('rocks', R() * len, k * spread(R, 10, 30), { size: spread(R, 0.5, 1.5), turn: R() * 6, colour: '#8d8a86' }); for (let i = 0; i < 5; i++) add('scrub', R() * len, k * spread(R, 9.3, 20), { size: spread(R, 0.8, 1.5), turn: R() * 6, colour: '#9ac04e' }); } },
  city(add, R, len) { for (const k of sides) { for (let i = 0; i < 2; i++) add('tower' + Math.floor(R() * 3), i * len / 2 + 9, k * spread(R, 24, 28), { size: [1, spread(R, 0.7, 1.4), 1], colour: pick(R, ['#8f8ac8', '#7a86b8', '#a97fb8', '#6e78a8']) }); for (let i = 0; i < 2; i++) add('tower' + Math.floor(R() * 3), i * len / 2 + 14, k * spread(R, 48, 74), { size: [1.4, spread(R, 1.4, 2.6), 1.4], colour: pick(R, ['#6a66a8', '#5a6698']) }); add('lamp', 6, k * 9.3, { turn: k > 0 ? 0 : Math.PI, colour: pick(R, NEON) }); add('sign', spread(R, 4, len - 4), k * 15.8, { colour: pick(R, NEON), turn: 0 }); } },
  beach(add, R, len) { add('palm', R() * len, -spread(R, 10, 13), { size: spread(R, 0.9, 1.3), turn: R() * 6 }); for (let i = 0; i < 4; i++) add('palm', R() * len, -spread(R, 12, 44), { size: spread(R, 0.9, 1.5), turn: R() * 6 }); add('palm', R() * len, spread(R, 10, 14), { size: spread(R, 0.8, 1.2), turn: R() * 6 }); for (let i = 0; i < 2; i++) add('parasol', R() * len, spread(R, 12, 19), { turn: R() * 6, colour: pick(R, ['#ff5a4d', '#2fa8e0', '#ffc62a', '#ff7fb0']) }); for (let i = 0; i < 4; i++) add('scrub', R() * len, -spread(R, 9.3, 26), { size: spread(R, 0.8, 1.4), turn: R() * 6, colour: '#c9b86a' }); },
  snow(add, R, len, lite) { for (const k of sides) { for (let i = 0; i < (lite ? 6 : 9); i++) add('snowfir', R() * len, k * (11 + 60 * R() ** 1.6), { size: spread(R, 0.75, 1.5), turn: R() * 6 }); add('rocks', R() * len, k * spread(R, 10, 30), { size: spread(R, 0.6, 1.6), turn: R() * 6, colour: '#8f97ad' }); if (R() < 0.35) add('snowman', R() * len, k * spread(R, 10, 14), { turn: spread(R, -0.5, 0.5) + Math.PI, size: spread(R, 0.9, 1.4) }); } },
  inferno(add, R, len) { for (const k of sides) { for (let i = 0; i < 5; i++) add('spike', R() * len, k * spread(R, 36, 62), { size: spread(R, 0.8, 2.2), turn: R() * 6 }); for (let i = 0; i < 2; i++) add('spike', R() * len, k * spread(R, 9.6, 12), { size: spread(R, 0.18, 0.4), turn: R() * 6 }); add('torch', 8, k * 9.4, {}); if (R() < 0.3) add('skull', R() * len, k * 34, { size: spread(R, 0.9, 1.5), turn: k * 0.9 + Math.PI }); } },
};
export { hash, noise, HALF, LANES, soft, clamp };
