// The garage. Every car points along +x, with its tyres touching the ground at y = -0.74.
// A car body is a smooth skin worked out from a few lines drawn along its length: the bonnet and boot
// line, how wide it is, and the roofline. Pillars, stripes and door lines are patches laid on that skin.
import * as T from './vendor/three.js';
import { part as P, merge, box, ball, tube, ring, slab, lathe, picture, coarse } from './shapes.js';
import { LOOKALIKES, LOOKS } from './lookalikes.js';
import { HOMES } from './homecars.js';
import { build, K, GROUND as FLOOR } from './carbody.js';
import { pane, film } from './cabin.js';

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

const PLATES = { aria: 'AR14 SNG', badger: 'BA66 ER', picnic: 'P1 CNC', pounce: 'P0 UNCE', pip: 'P1 PPY', crumpet: 'T34 POT', blaze: 'BL4 ZE', button: 'BU77 ON', sprinkles: 'DR1 FT', poppy: 'P0 PPY', chomp: 'BIG 80Y', foreman: 'F0 RMN', warden: 'W4 RDN', apex: 'AP3 X', scoop: 'MU55 DY', jukebox: 'JU1 KE', stomper: 'ST0 MP', nightfall: 'N1 GHT', tempest: 'V12 GO', bolt: 'B0 LT', monarch: 'K1 NG', razor: 'R4 ZOR', comet: 'C0 MET', birdie: 'B1 RDY', mayfair: 'W1 MF', gallop: 'G4 LOP', wasp: 'BU22 ZZ', bubbles: 'BU88 LE', agent: 'A60 ENT', liberty: 'V8 USA', swan: 'SW4 N', rosetta: 'R0 SSA', teardrop: 'DR0 P', prowler: 'GR0 WL', duchess: 'D1 NNR' };
const GROUND = -0.74, HALF = Math.PI / 2;
const RUBBER = '#17181b', SILVER = '#d5dae0';
const SHAPES = { ...HOMES, ...LOOKS };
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

// One wheel, seen from its outer side (+z): tyre, alloy, and the brake that stays still behind it.
function wheel(r, w, style, chunky, calliper, white, tint, real) {
  const h = w / 2, rim = chunky ? r * (r > 0.5 ? 0.54 : 0.6) : r * (white || real?.tub ? 0.62 : real ? 0.8 : 0.76), spin = g => g.rotateX(HALF), groove = [];
  for (const y of [-0.42, 0, 0.42]) groove.push([r, h * (y - 0.1)], [r * 0.965, h * (y - 0.07)], [r * 0.965, h * (y + 0.07)], [r, h * (y + 0.1)]);
  const tyre = [P(spin(lathe([[rim, -h * 0.8], [rim * 1.04, -h * 0.94], [r * 0.9, -h], [r * 0.975, -h * 0.84], [r, -h * 0.66], ...groove, [r, h * 0.66], [r * 0.975, h * 0.84], [r * 0.9, h], [rim * 1.04, h * 0.94], [rim, h * 0.8]], 44)), RUBBER), P(tube(rim * 0.98, rim * 0.98, 0.02, 24), '#050506', [0, 0, -h * 0.5], [HALF, 0, 0])];
  if (chunky) for (let i = 0; i < 22; i++) for (const k of [1, -1]) { const a = (i + (k > 0 ? 0.5 : 0)) / 22 * Math.PI * 2; tyre.push(P(box(r * 0.17, r * 0.1, h * 0.95, 0.01, 1), '#1c1d20', [Math.cos(a) * r * 0.985, Math.sin(a) * r * 0.985, k * h * 0.5], [0, 0, a + HALF]), P(box(r * 0.1, r * 0.16, 0.02, 0.01, 1), '#1c1d20', [Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9, k * h], [0, 0, a])); }
  else if (white) tyre.push(P(new T.RingGeometry(rim * 1.05, r * 0.92, 44, 1), '#efece2', [0, 0, h * 1.0 + 0.004]));
  else if (!real) for (const a of [0.2, 0.2 + Math.PI]) tyre.push(P(new T.RingGeometry(r * 0.85, r * 0.9, 14, 1, a, 0.9), '#d9dde2', [0, 0, h * 1.0 + 0.004]));
  const C = tint || { five: '#dfe4ea', star: '#2a2d32', twin: '#e6b53a', blade: '#23262b', truck: '#2a2d32', wire: '#d5dae0', steel: '#d5dae0', holes: '#c9ced5' }[style], metal = [P(spin(lathe([[rim * 0.93, -h * 0.7], [rim * 0.95, h * 0.72], [rim * 0.98, h * 0.9], [rim * 1.03, h * 0.97], [rim * 1.04, h * 0.88]], 44)), style === 'five' ? SILVER : '#c9ced5')];
  const front = h * 0.74, dark = new T.Color(C).getHSL({}).l < 0.3, dish = real && !chunky ? h * 0.5 : 0, dive = q => dish * (1 - Math.min(1, Math.max(0, (q / rim - 0.1) / 0.8))) ** 1.6;
  // cut across into short lengths so that it can curve, thicker down the middle than at its edges
  const spoke = (a, r0, r1, w0, w1, c = C, deep = 0.045) => { const cuts = coarse.on ? 1 : 6, pos = [], idx = []; for (let i = 0; i <= cuts; i++) { const t = i / cuts, q = r0 + (r1 - r0) * t, w = w0 + (w1 - w0) * (t * t * 0.5 + t * 0.5) - Math.sin(t * Math.PI) * Math.min(w0, w1) * 0.12, z = deep / 2 - dive(q), e = w * 0.3; for (const [y, u] of [[-w, -deep], [-w, -e * 0.55], [-w * 0.62, 0], [w * 0.62, 0], [w, -e * 0.55], [w, -deep]]) pos.push(q, y, z + u); } for (let i = 0; i < cuts; i++) for (let j = 0; j < 5; j++) { const b = i * 6 + j; idx.push(b, b + 6, b + 1, b + 1, b + 6, b + 7); }
    let g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g = g.toNonIndexed(); g.computeVertexNormals(); const o = P(g, c, [0, 0, front], [0, 0, a]); if (dark && real && c === C && !coarse.on) { const k = o.attributes.color, m = new T.Color('#aeb5bd'); for (let i = 0; i < k.count; i++) if (Math.floor(i / 6) % 5 === 2) k.setXYZ(i, m.r, m.g, m.b); } metal.push(o); }, n = { five: 5, star: 5, twin: 10, blade: 7, truck: 6, wire: 24, steel: 0, holes: 0 }[style];
  // one flat plate with five round holes
  if (style === 'holes') {
    const round = (o, x, y, q, m) => { for (let i = 0; i < m; i++) { const b = i / m * Math.PI * 2; o[i ? 'lineTo' : 'moveTo'](x + Math.cos(b) * q, y + Math.sin(b) * q); } o.closePath(); return o; }, plate = round(new T.Shape(), 0, 0, rim * 0.96, coarse.on ? 20 : 48), few = coarse.on ? 10 : 26, at = front - dish * 0.25;
    for (let i = 0; i < 5; i++) { const b = i / 5 * Math.PI * 2, x = Math.cos(b) * rim * 0.62, y = Math.sin(b) * rim * 0.62; plate.holes.push(round(new T.Shape(), x, y, rim * 0.245, few)); if (!coarse.on) metal.push(P(ring(rim * 0.245, rim * 0.018, 26), SILVER, [x, y, at + 0.02])); }
    metal.push(P(new T.ExtrudeGeometry(plate, { depth: 0.04, bevelEnabled: false, steps: 1, curveSegments: 1 }), C, [0, 0, at - 0.02]), P(tube(rim * 0.2, rim * 0.23, 0.02, 20), C, [0, 0, at + 0.025], [HALF, 0, 0]), P(tube(rim * 0.13, rim * 0.13, 0.02, 18), '#101216', [0, 0, at + 0.032], [HALF, 0, 0]), P(ring(rim * 0.13, rim * 0.014, 18), SILVER, [0, 0, at + 0.042]));
  }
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
  metal.push(P(tube(rim * 0.2, rim * 0.24, 0.07, 20), C, [0, 0, front - dish * 0.9], [HALF, 0, 0]), P(tube(rim * 0.12, rim * 0.12, 0.03, 18), real ? '#101216' : calliper, [0, 0, front + 0.035 - dish * 0.9], [HALF, 0, 0]), P(ring(rim * 0.12, rim * 0.012, 18), SILVER, [0, 0, front + 0.05 - dish * 0.9])); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; metal.push(P(tube(rim * 0.03, rim * 0.03, 0.03, 8), SILVER, [Math.cos(a) * rim * 0.17, Math.sin(a) * rim * 0.17, front + 0.035 - dish * 0.9], [HALF, 0, 0])); } if (real && !coarse.on) metal.push(P(ring(rim * 0.995, rim * 0.022, 48), dark ? '#aeb5bd' : SILVER, [0, 0, h * 0.93]), P(tube(0.007, 0.007, 0.035, 6), '#1a1b1e', [rim * 0.9, 0, h * 0.93], [HALF, 0, 0]));
  const back = dish ? -0.12 : 0.3, brake = [P(tube(rim * 0.78, rim * 0.78, 0.02, 40), '#a9afb7', [0, 0, h * back], [HALF, 0, 0]), P(tube(rim * 0.36, rim * 0.36, 0.03, 24), '#3a3f47', [0, 0, h * (back + 0.02)], [HALF, 0, 0]), ...(real && !coarse.on ? Array.from({ length: 30 }, (_, i) => { const a = i / 10 * Math.PI * 2 / 1 + Math.floor(i / 10) * 0.21, q = rim * (0.46 + Math.floor(i / 10) * 0.115); return P(new T.CircleGeometry(rim * 0.022, 6), '#17191c', [Math.cos(a) * q, Math.sin(a) * q, h * back + 0.0112]); }) : []), P(slab(Array.from({ length: 12 }, (_, i) => { const o = i < 6, a = -0.5 + (o ? i : 11 - i) * 0.2, q = rim * (o ? 0.84 : 0.5); return [Math.cos(a) * q, Math.sin(a) * q]; }), 0.07, 0.01, 0.01), calliper, [0, 0, h * (back + 0.04)], [0, 0, 2.6])];
  return { tyre: merge(tyre), metal: merge(metal), brake: merge(brake), whirl: P(new T.RingGeometry(rim * 0.22, rim * 0.95, 36, 1), new T.Color(C).lerp(new T.Color('#30343a'), 0.45), [0, 0, front + 0.034]) };
}

// Materials every car shares.
export const TOY = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 });
TOY.shared = true;
const MATS = {
  paintw: new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.45, clearcoat: 1, clearcoatRoughness: 0.015, envMapIntensity: 1.2 }),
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
// Underglow: a soft pool on the ground, strongest beside the sills, weaker at the nose and tail, with the wheels standing in its way. The grain stops it showing as rings.
const pool = (x, z) => { x = Math.abs(x); z = Math.abs(z); const q = Math.hypot(Math.max(0, x - 1.5) * 1.25, Math.max(0, z - 0.6)), end = ease01((1.36 - q) / 0.9), wheel = 1 - 0.4 * Math.exp(-(((x - 1.16) / 0.24) ** 2) - ((z - 0.85) / 0.32) ** 2); return (0.62 * Math.exp(-((q / 0.52) ** 2)) + 0.38 * Math.exp(-q / 0.55)) * end * wheel * (1 - 0.35 * ease01((x - 1.2) / 0.9)); }, ease01 = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const NEON = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, fog: false, blending: T.AdditiveBlending, map: picture(128, 80, (c, w, h) => { const d = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = pool(((x + 0.5) / w - 0.5) * 6.4, ((y + 0.5) / h - 0.5) * 4), k = v > 0.004 ? v * 235 + Math.random() * 2 : 0; d.data.set([k, k, k, 255], (y * w + x) * 4); } c.putImageData(d, 0, 0); }) });
// How strong it looks: barely there in sunshine, soft at night and in the garage.
let GLOWING = 0.4; const glowColour = (c, neon) => c.set(neon === 'rainbow' ? '#ff2e88' : neon).lerp(WHITE, 0.14), WHITE = new T.Color('#fff');
const BEAM = new T.ShaderMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, vertexShader: 'varying vec3 n,e;varying float h;void main(){h=position.x/9.;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 n,e;varying float h;void main(){float k=max(dot(normalize(n),normalize(e)),0.);gl_FragColor=vec4(vec3(1.,.9,.68)*k*k*pow(max(0.,1.-h),2.4)*.15,1.);}' });
MATS.glow.onBeforeCompile = s => { s.uniforms.stop = stop; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float stop;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance*=vColor.rgb*(vColor.r>.4&&vColor.g<.2?.75+stop*2.6:1.);'); };      // lamps shine in their own colour
// Car paint: tiny metal flakes close up, and a deeper colour where the body curves away.
MATS.paintw.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt=position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    float turned=1.-abs(dot(normal,normalize(vViewPosition)));{float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=max(vec3(0.),mix(vec3(l),diffuseColor.rgb,1.12));}diffuseColor.rgb*=mix(1.2,.5,turned*turned);
    vec3 cell=vAt*230.;float seen=1.-smoothstep(.2,.8,length(fwidth(cell)));vec3 in3=fract(cell)-.5;cell=floor(cell);float flake=fract(sin(dot(cell,vec3(12.99,78.23,37.72)))*43758.5453);diffuseColor.rgb*=1.+seen*smoothstep(.5,.1,length(in3))*(flake*flake-.2)*.55;`);
};
// Windows: reflections stay bright however clear the glass is.
MATS.glass.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float edge=1.-abs(dot(normal,normalize(vViewPosition)));float cover=mix(.5,.85,edge*edge);gl_FragColor=vec4(totalDiffuse*cover+totalSpecular,cover);'); };
const METAL = MATS.paintw.clone(); METAL.metalness = 0.95; METAL.roughness = 0.2; METAL.onBeforeCompile = MATS.paintw.onBeforeCompile;
const PANES = new Set(); export const setShine = map => { for (const m of [...Object.values(MATS), METAL, ...PANES]) if (m) m.envMap = map; };
let LIT = false;
export const setLamps = (on, inside) => { LIT = on; GLOWING = inside ? 0.95 : on ? 1 : 0.55; MATS.glow.emissiveIntensity = on ? 1.7 : 1.1; };

// In the garage the last body is kept, so trying on wheels, brakes or lights does not build the whole car again.
// What may go on a number plate: up to eight capitals, numbers and spaces. It also comes from the other phone in a race, so nothing else gets through.
export const plateText = s => String(s ?? '').slice(0, 40).toUpperCase().replace(/[^A-Z0-9 ]/g, '').replace(/ +/g, ' ').trimStart().slice(0, 8);
let last = null; const PARTED = ['sticker', 'front', 'bonnet', 'sides', 'wing', 'back'];
const keyOf = (id, color, kit, says) => [id, color, ...PARTED.map(k => kit[k]), says].join();
function shaped(id, real, color, kit) {
  const make = () => build(real, color, kit.sticker, sticker, kit); if (!coarse.close) return make(); const key = keyOf(id, color, kit, real.says); if (last?.key === key) return last.body;
  const old = last; last = { key, body: make() }; if (old) for (const x of [...Object.values(old.body), ...old.body.ends]) x.dispose?.(); return last.body;
}
const kept = x => !!last && (last.body.ends.includes(x) || Object.values(last.body).includes(x));
// `kit`: the parts chosen in the garage, as { rim, tint, glow, sticker, windows, brake, stance, front, sides, bonnet, wing, back }.
export function makeCar(id, paint, ghost, kit = {}) {
  const spec = CARS.find(c => c.id === id) || CARS[0], S = SHAPES[spec.id], g = new T.Group(), shell = new T.Group(), geos = [];
  const add = (parent, geo, mat, cast = true) => { const m = new T.Mesh(geo, ghost || mat); m.castShadow = cast && !ghost; m.receiveShadow = !ghost; parent.add(m); geos.push(geo); return m; };
  const own = plateText(kit.plate).trim(); S.real.mine = !!own; S.real.says = own || PLATES[spec.id] || 'GU11 MBL'; const body = shaped(spec.id, S.real, METALS[paint] || paint || spec.color, kit), { ends, at, spots, letters, ...parts } = body, skin = METALS[paint] ? METAL : MATS.paintw; g.bumpers = ends.map((geo, i) => { const m = add(shell, geo, S.chrome ? MATS.metal : skin); m.position.set(...at[i]); m.loose = 0; return m; });
  const see = !ghost && !coarse.on && parts.pane ? pane(S.real, K, FLOOR, paint && METALS[paint] || paint || spec.color, kit.windows) : null; if (see) see.envMap = MATS.gloss.envMap;
  // where the inside is not drawn, coloured film is just a colour on the dark glass
  const plain = !ghost && !see && parts.pane && kit.windows && film(kit.windows); let tinted = null; if (plain) { tinted = MATS.gloss.clone(); tinted.emissive.copy(kit.windows === 'oil' ? plain.set('#3a2a66') : plain).multiplyScalar(0.4); PANES.add(tinted); }
  g.driver = on => { if (see) see.cabin.cWho.value = on ? 1 : 0; }; PANES.add(see); g.pane = see;
  for (const [k, geo] of Object.entries(parts)) { const m = add(shell, geo, k === 'paintw' ? skin : k === 'pane' ? see || tinted || MATS.gloss : k === 'word' ? MATS.trim : MATS[k], k === 'paintw' || k === 'trim'); if (k === 'word') g.word = m; if (k === 'glass') { m.renderOrder = 2; if (ghost) m.visible = false; } }
  // Other letters on the plate, without building the car again. An empty text is the car's own plate.
  g.ownPlate = PLATES[spec.id] || 'GU11 MBL';
  g.letter = text => { if (!letters || !g.word) return false; const mine = plateText(text).trim(), says = mine || g.ownPlate, geo = letters(says), old = g.word.geometry; S.real.mine = !!mine; S.real.says = says; g.word.geometry = geo; geos.push(geo); if (last?.body === body) { body.word = geo; last.key = keyOf(spec.id, METALS[paint] || paint || spec.color, kit, says); } old.dispose(); return true; };
  g.add(shell); g.spots = spots; g.shell = shell; g.high = S.high; g.peak = S.peak; g.tail = -S.top[0][0]; g.wheels = [];
  const ride = { low: -0.035, slam: -0.06, high: 0.075 }[kit.stance] || 0, out = kit.sides === 'wide' && !S.monster ? 0.05 : 0, w = S.monster ? 0.44 : S.chunky ? 0.26 : 0.22, geo = wheel(S.r, w, kit.rim || S.rim, S.chunky, kit.brake || S.calliper, S.white && !kit.rim, kit.tint || (kit.rim ? undefined : S.tint), S.real);
  for (const [i, x] of [S.axle, -S.axle].entries()) for (const k of [S.track[i] + out - w / 2 - 0.008, w / 2 + 0.008 - S.track[i] - out]) {
    const m = new T.Group(); for (const [q, mat] of [['tyre', MATS.trim], ['metal', MATS.metal], ['brake', MATS.metal]]) { const o = add(m, geo[q], mat, q === 'tyre'); if (k < 0) o.scale.z = -1; if (q === 'brake') m.brake = o; }
    m.position.set(x, GROUND + S.r + (S.monster ? 0.022 : S.chunky ? 0.013 : 0), k); m.home = m.position.y; m.axle = i; g.add(m); g.wheels.push(m);
  }
  g.lean = 0; g.girth = Math.max(...g.wheels.map(m => Math.abs(m.position.z))) + w / 2;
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
    g.under = add2(new T.PlaneGeometry(Math.max(4.1, (S.top[1][0] - S.top[0][0]) * 1.08), S.monster ? 2.9 : 2.3).rotateX(-HALF), UNDER); g.under.position.y = GROUND + 0.008; g.under.renderOrder = 1;
    g.beams = [0.42, -0.42].map(z => { const m = add2(new T.CylinderGeometry(1.5, 0.1, 9, 18, 1, true).translate(0, 4.5, 0).rotateZ(-HALF - 0.05), BEAM); m.position.set(S.top.at(-1)[0], (S.lift || 0) - 0.26, z); m.renderOrder = 4; m.visible = LIT; return m; });
  }
  if (S.windup) { g.windup = add(shell, merge([P(tube(0.03, 0.03, 0.22, 10), SILVER, [0, 0, 0], [0, 0, HALF]), P(ring(0.085, 0.026, 18), SILVER, [-0.13, 0.095, 0], [0, HALF, 0]), P(ring(0.085, 0.026, 18), SILVER, [-0.13, -0.095, 0], [0, HALF, 0])]), MATS.metal); g.windup.position.set(S.top[0][0] - 0.06, -0.1, 0); }
  const neon = kit.glow || S.neon;
  // Underglow: a pool of light on the road, and the bright strips under the sills that make it.
  if (neon && !ghost && !S.monster) { const strip = new T.MeshBasicMaterial({ fog: false }), long = S.axle * 2 - S.r * 2.5; g.strips = add(shell, merge([1, -1].map(k => P(tube(0.016, 0.016, long, 6), '#ffffff', [0, spots.front[1] - 0.115, k * (S.track[0] - 0.1)], [0, 0, HALF]))), strip, false); glowColour(g.strips.material.color, neon).multiplyScalar(0.85); }
  if (neon && !ghost) { const m = new T.Mesh(new T.PlaneGeometry(6.4 * (g.under ? Math.max(0.8, -S.top[0][0] / 1.95) : 1), 4).rotateX(-HALF), NEON.clone()); glowColour(m.material.color, neon); m.material.opacity = GLOWING; m.position.y = GROUND + 0.013; m.renderOrder = 2; g.add(m); geos.push(m.geometry); g.neon = m; }
  let sway = 0, was = 0, tilt = 0, tiltV = 0, dip = 0, dipV = 0;
  // Called every frame: v is speed. The body squats when it pulls away, dives when it brakes and sinks when it lands.
  g.live = (dt, v, brake, grounded) => {
    const q = Math.min(dt, 0.04), pull = Math.max(-40, Math.min(40, (v - was) / Math.max(q, 0.004))); was = v; tiltV += ((grounded ? pull * 0.0016 : 0) - tilt) * 160 * q - tiltV * 11 * q; tilt += tiltV * q; dipV += -dip * 210 * q - dipV * 13 * q; dip = Math.max(-0.13, Math.min(0.09, dip + dipV * q));
    shell.rotation.z = Math.max(-0.07, Math.min(0.07, tilt)); shell.rotation.x = g.lean; shell.position.y = dip + ride; stop.value += ((brake ? 1 : 0) - stop.value) * Math.min(1, dt * 18); MATS.whirl.opacity = Math.max(0, Math.min(0.72, (Math.abs(v) - 7) / 14)); if (g.under) UNDER.opacity += ((grounded ? 0.85 : 0) - UNDER.opacity) * Math.min(1, dt * 14);
    if (g.windup) g.windup.rotation.x += dt * (1.5 + Math.abs(v)); if (g.neon) { const o = g.neon.material; o.opacity += ((grounded ? GLOWING : 0) - o.opacity) * Math.min(1, dt * 12); g.neon.visible = o.opacity > 0.01; if (neon === 'rainbow') { o.color.setHSL(performance.now() / 9000 % 1, 0.85, 0.58); g.strips?.material.color.copy(o.color).multiplyScalar(0.85); } } if (spec.wobble) { sway += dt * (3 + Math.abs(v)); shell.rotation.x += Math.sin(sway) * 0.035; shell.rotation.z += Math.sin(sway * 1.7) * 0.012; }
  };
  g.drop = k => { dipV -= k; };
  g.free = () => { new Set(geos).forEach(x => { if (!kept(x)) x.dispose(); }); g.neon?.material.dispose(); g.strips?.material.dispose(); PANES.delete(see); see?.dispose(); PANES.delete(tinted); tinted?.dispose(); };
  return g;
}
