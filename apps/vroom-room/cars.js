// The garage. Every car points along +x, with its tyres touching the ground at y = -0.74.
// A car body is a smooth skin worked out from a few lines drawn along its length: the bonnet and boot
// line, how wide it is, and the roofline. Pillars, stripes and door lines are patches laid on that skin.
import * as T from './vendor/three.js';
import { part as P, merge, box, ball, tube, ring, slab, lathe } from './shapes.js';

// `stars` or `keys` it takes to unlock, and how it drives for big drivers.
export const CARS = [
  { id: 'pip', name: 'Pip', color: '#c8102e', stars: 0, speed: 1, pull: 1, spin: 1, grip: 1, heavy: 1, says: 'Easy to drive' },
  { id: 'blaze', name: 'Blaze', color: '#e8590c', stars: 3, speed: 1.05, pull: 1.3, spin: 0.92, grip: 0.62, heavy: 1.15, says: 'Lots of power, smoky tyres' },
  { id: 'sprinkles', name: 'Drifter', color: '#1f5fd0', stars: 7, speed: 1, pull: 1.05, spin: 1.3, grip: 1.15, heavy: 0.85, says: 'Light, and flips quickly' },
  { id: 'chomp', name: 'Hauler', color: '#2f6b3a', stars: 12, speed: 0.96, pull: 1.1, spin: 0.85, grip: 1.25, heavy: 1.9, says: 'Heavy and steady, smashes through' },
  { id: 'scoop', name: 'Ridge', color: '#d9a514', stars: 18, speed: 0.95, pull: 1.35, spin: 1, grip: 1.6, heavy: 1.35, soft: 1, says: 'Grips everything, soft landings' },
  { id: 'stomper', name: 'Stomper', color: '#5b2fb0', stars: 24, speed: 0.98, pull: 1.25, spin: 1, grip: 1.5, heavy: 2.6, crush: true, hop: 1, says: 'Bounces, and crushes what it drives over' },
  { id: 'bolt', name: 'Bolt', color: '#f2b705', stars: 36, speed: 1.2, pull: 1.4, spin: 1.35, grip: 1.1, heavy: 0.8, says: 'Very fast and twitchy' },
  { id: 'comet', name: 'Comet', color: '#e9edf2', keys: 5, speed: 1.18, pull: 1.3, spin: 1.25, grip: 1.3, heavy: 0.9, glide: 1, says: 'Glides, with long boosts' },
];
export const PAINTS = ['', '#c8102e', '#e8590c', '#f2b705', '#1f7a3d', '#12808f', '#1f4fc4', '#15181d', '#c9ced6'];

const AXLE = 0.95, GROUND = -0.74, HALF = Math.PI / 2;
const BLACK = '#14161a', RUBBER = '#17181b', GREY = '#3a3f47', SILVER = '#d5dae0';
// Widths are half widths. top: bonnet, belt and boot. roof: the cabin, touching the belt at both ends.
const SHAPES = {
  pip: { top: [[-1.38, 0], [-1.1, 0.04], [0, 0.03], [0.6, 0], [1.1, -0.06], [1.42, -0.2]], wide: [[-1.38, 0.6], [-0.9, 0.67], [0, 0.65], [0.95, 0.67], [1.42, 0.57]], roof: [[-1.33, 0.03], [-1.14, 0.36], [-0.7, 0.47], [-0.1, 0.47], [0.22, 0.4], [0.82, 0]], cab: [0.57, 0.46], pillars: [[-0.98, -0.9, -0.12], [-0.24, -0.14, 0], [0.24, 0.34, 0.42]], r: 0.29, spokes: 5 },
  blaze: { top: [[-1.6, 0.02], [-1.3, 0.05], [-0.6, 0.05], [0.3, 0.03], [1.1, 0], [1.62, -0.08]], wide: [[-1.6, 0.61], [-0.95, 0.71], [0, 0.66], [0.95, 0.7], [1.62, 0.62]], roof: [[-1.22, 0.05], [-0.62, 0.36], [-0.3, 0.4], [0, 0.39], [0.52, 0.03]], cab: [0.56, 0.43], pillars: [[-0.72, -0.42, -0.2], [0.03, 0.11, 0.33]], r: 0.31, spokes: 5, stripe: '#111317', scoop: true, spoiler: 0.1 },
  sprinkles: { top: [[-1.52, 0.03], [-1.2, 0.07], [-0.5, 0.05], [0.4, 0.01], [1.1, -0.06], [1.55, -0.2]], wide: [[-1.52, 0.6], [-0.95, 0.73], [0, 0.63], [0.95, 0.72], [1.55, 0.58]], roof: [[-1.08, 0.06], [-0.55, 0.38], [-0.2, 0.43], [0.1, 0.4], [0.7, 0]], cab: [0.55, 0.42], pillars: [[-0.62, -0.42, -0.18], [0.12, 0.2, 0.38]], r: 0.3, spokes: 10, wing: 0.42, stripe: '#e9edf2' },
  chomp: { top: [[-1.62, 0.1], [-1.2, 0.1], [-0.4, 0.1], [0.5, 0.09], [1.2, 0.07], [1.6, 0]], wide: [[-1.62, 0.66], [-0.95, 0.72], [0, 0.69], [0.95, 0.72], [1.6, 0.66]], roof: [[-0.5, 0.1], [-0.38, 0.5], [-0.1, 0.57], [0.2, 0.55], [0.72, 0.08]], cab: [0.6, 0.5], pillars: [[-0.44, -0.3, 0], [0.24, 0.33, 0.36]], r: 0.34, spokes: 6, lift: 0.08, bed: true, lamps: true },
  scoop: { top: [[-1.42, 0.16], [-1, 0.16], [0, 0.15], [0.7, 0.13], [1.1, 0.12], [1.4, 0.08]], wide: [[-1.42, 0.67], [-0.95, 0.72], [0, 0.66], [0.95, 0.72], [1.4, 0.64]], roof: [[-1.4, 0.16], [-1.33, 0.6], [-0.9, 0.68], [0, 0.68], [0.4, 0.62], [0.62, 0.13]], cab: [0.61, 0.54], pillars: [[-1.28, -1.16, 0], [-0.62, -0.52, 0], [0.0, 0.1, 0], [0.42, 0.5, 0.12]], r: 0.36, spokes: 6, lift: 0.12, rack: true, spare: true },
  stomper: { top: [[-1.55, 0.08], [-1.2, 0.08], [-0.4, 0.08], [0.5, 0.07], [1.2, 0.05], [1.52, -0.04]], wide: [[-1.55, 0.62], [-0.95, 0.68], [0, 0.65], [0.95, 0.68], [1.52, 0.62]], roof: [[-0.55, 0.08], [-0.42, 0.44], [-0.1, 0.51], [0.2, 0.49], [0.68, 0.06]], cab: [0.57, 0.47], pillars: [[-0.48, -0.34, 0], [0.22, 0.31, 0.35]], r: 0.56, spokes: 8, lift: 0.5, bed: true, lamps: true, monster: true, stripe: '#f2b705' },
  bolt: { top: [[-1.5, 0.05], [-1.1, 0.09], [-0.6, 0.07], [0.3, -0.03], [1, -0.07], [1.62, -0.33]], wide: [[-1.5, 0.64], [-0.95, 0.74], [-0.1, 0.62], [0.95, 0.7], [1.62, 0.5]], roof: [[-1.2, 0.08], [-0.5, 0.29], [-0.1, 0.34], [0.12, 0.31], [0.82, -0.04]], cab: [0.54, 0.36], pillars: [[-0.6, -0.36, -0.35], [0.14, 0.2, 0.46]], r: 0.3, spokes: 10, spoiler: 0.16, vents: true },
  comet: { top: [[-1.6, 0.0], [-1.0, 0.02], [-0.4, -0.02], [0.4, -0.08], [1, -0.05], [1.68, -0.42]], wide: [[-1.6, 0.68], [-0.95, 0.74], [-0.1, 0.55], [0.95, 0.74], [1.68, 0.6]], roof: [[-0.95, 0.02], [-0.4, 0.26], [0, 0.3], [0.25, 0.24], [0.62, -0.07]], cab: [0.4, 0.24], pillars: [[-0.6, -0.2, -0.2]], r: 0.3, spokes: 12, wing: 0.4, fin: true, stripe: '#c8102e' },
};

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
function patch(skin, x0, x1, v0, v1, color, { nx = 10, nv = 6, lift = 0, lean = 0, both = true } = {}) {
  const out = [];
  for (const side of both ? [1, -1] : [1]) {
    const pos = [], idx = [];
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nv; j++) {
      const v = v0 + (v1 - v0) * j / nv, x = x0 + (x1 - x0) * i / nx + lean * (1 - (v - v0) / (v1 - v0 || 1)), [z, y] = skin(x, v);
      const l = Math.hypot(z, 0.6) || 1; pos.push(x, y + lift * (0.4 + 0.6 * v), side * (z + lift * z / l * 1.6));
    }
    const w = nv + 1; for (let i = 0; i < nx; i++) for (let j = 0; j < nv; j++) { const a = i * w + j; if (side > 0) idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); else idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals();
    const n = g.attributes.normal; if (v1 >= 0.999) for (let i = 0; i <= nx; i++) { const k = i * w + nv; const a = n.getX(k), b = n.getY(k), l = Math.hypot(a, b) || 1; n.setXYZ(k, a / l, b / l, 0); }   // no seam down the middle
    out.push(P(g, color));
  }
  return out;
}

function model(id, paint) {
  const S = SHAPES[id], paintC = paint, up = S.lift || 0, base = S.monster ? -0.56 : -0.62, hub = GROUND + S.r - up;
  const top = curve(S.top), wide = curve(S.wide), roof = curve(S.roof), x0 = S.top[0][0], x1 = S.top.at(-1)[0], arch = S.monster ? 0.3 : S.r + 0.055;
  const cutAt = S.monster ? base - 0.02 : hub;
  const sill = x => { let y = base + 0.05 * Math.max(0, Math.abs(x) - 1.2); for (const a of [AXLE, -AXLE]) { const d = Math.abs(x - a); if (d < arch) y = Math.max(y, cutAt + Math.sqrt(arch * arch - d * d)); } return y; };
  const body = (x, v) => {
    const e = Math.max(0, Math.min(x - x0, x1 - x)), k = e < 0.2 ? Math.sqrt(1 - (1 - e / 0.2) ** 2) : 1, w = wide(x) * (0.8 + 0.2 * k), mid = -0.3, t0 = top(x), b0 = sill(x), t = mid + (t0 - mid) * (0.72 + 0.28 * k), b = b0 > mid ? b0 : mid + (b0 - mid) * (0.7 + 0.3 * k), h = t - b;
    const flare = Math.max(0, 1 - Math.min(Math.abs(x - AXLE), Math.abs(x + AXLE)) / 0.5) * 0.02;
    return along([[w * 0.95 + flare, b], [w + flare, b + h * 0.22], [w * 1.005, b + h * 0.5], [w * 0.985, b + h * 0.74], [w * 0.95, b + h * 0.9], [w * 0.86, b + h * 0.985], [w * 0.6, t + 0.018], [w * 0.3, t + 0.028], [0, t + 0.032]], v);
  };
  const c0 = S.roof[0][0], c1 = S.roof.at(-1)[0], [cw, rw] = S.cab;
  const cabin = (x, v) => {
    const b = top(x) - 0.03, t = Math.max(b, roof(x)), full = Math.max(...S.roof.map(p => p[1])) - b, k = Math.min(1, (t - b) / full), w = cw + (rw - cw) * k;
    return along([[cw, b], [cw + (w - cw) * 0.55, b + (t - b) * 0.55], [w + 0.015, b + (t - b) * 0.86], [w * 0.9, t - 0.02 * k], [w * 0.6, t], [0, t + 0.015]], v);
  };
  const paintw = [], glass = [], trim = [], metal = [], glow = [];
  paintw.push(patch(body, x0, x1, 0, 1, paintC, { nx: 110, nv: 24 }));
  for (const [x, d] of [[x0, -1], [x1, 1]]) {                               // nose and tail
    const pts = []; for (let j = 0; j <= 16; j++) { const [z, y] = body(x, j / 16); pts.push([z, y]); } for (let j = 15; j >= 0; j--) pts.push([-pts[j][0], pts[j][1]]);
    const pos = [x + d * 0.01, -0.3, 0], idx = []; pts.forEach(([z, y]) => pos.push(x, y, z)); for (let i = 1; i <= pts.length; i++) { const n = i % pts.length + 1; d < 0 ? idx.push(0, i, n) : idx.push(0, n, i); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals(); paintw.push(P(g, paintC));
  }
  glass.push(patch(cabin, c0, c1, 0, 1, '#0b1016', { nx: 40, nv: 15 }));
  const flat = S.roof.slice(1, -1), rf = flat.at(-1)[0], rb = flat[0][0];
  paintw.push(patch(cabin, rb, rf, 0.6, 1, paintC, { nx: 18, nv: 8, lift: 0.012 }));
  for (const [a, b, lean] of S.pillars) paintw.push(patch(cabin, a, b, 0, 0.66, paintC, { nx: 4, nv: 12, lift: 0.013, lean }));
  // Rear pillar of open cabins, shut lines, handles, sills.
  const doorA = id === 'scoop' || id === 'pip' ? [0.42, -0.2, -0.62] : [0.4, -0.42];
  for (const x of doorA) trim.push(patch(body, x, x + 0.012, 0.03, 0.62, BLACK, { nx: 1, nv: 14, lift: 0.004 }));
  trim.push(patch(body, x1 - 0.42, x1 - 0.408, 0.62, 1, BLACK, { nx: 1, nv: 8, lift: 0.004 }), patch(body, doorA.at(-1), doorA[0], 0.0, 0.07, BLACK, { nx: 12, nv: 1, lift: 0.012 }));
  metal.push(patch(body, doorA[1] + 0.05, doorA[1] + 0.18, 0.405, 0.43, SILVER, { nx: 2, nv: 1, lift: 0.014 }));
  trim.push(P(box(x1 - x0 - 0.7, 0.3, 0.8, 0.02), '#0d0e10', [(x0 + x1) / 2 - 0.05, -0.43, 0]));
  if (S.stripe) for (const [a, b] of id === 'comet' ? [[0.9, 1]] : [[0.83, 0.96]]) { paintw.push(patch(body, x0 + 0.03, c0 + 0.02, a, b, S.stripe, { nx: 16, nv: 4, lift: 0.006 }), patch(body, c1 - 0.02, x1 - 0.03, a, b, S.stripe, { nx: 30, nv: 4, lift: 0.006 }), patch(cabin, rb, rf, a === 0.9 ? 0.86 : 0.8, b, S.stripe, { nx: 12, nv: 3, lift: 0.02 })); }
  // Face: grille, headlights, bumper lip. Tail: lights, plate, exhausts.
  const fw = wide(x1) * 0.8, bw = wide(x0) * 0.8, fy = top(x1 - 0.06), by = top(x0 + 0.05), tall = S.lift ? 0.24 : 0.12;
  const nose = -0.3 + (top(x1) + 0.3) * 0.72, slim = !S.lift && id !== 'blaze', gy = slim ? Math.min(nose - 0.1, -0.41) : nose - 0.1 - tall / 2;
  trim.push(P(box(0.05, tall, fw * 1.25, 0.03), BLACK, [x1 + 0.0, gy, 0]), P(box(0.16, 0.05, fw * 1.9, 0.02), BLACK, [x1 - 0.06, base + 0.05, 0]));
  for (let i = 0; i < 3; i++) metal.push(P(box(0.02, 0.012, fw * 1.2, 0.004), GREY, [x1 + 0.028, gy + tall * (0.25 - i * 0.25), 0]));
  if (slim) { trim.push(patch(body, x1 - 0.36, x1 - 0.05, 0.56, 0.72, '#101317', { nx: 8, nv: 4, lift: 0.006 })); glow.push(patch(body, x1 - 0.32, x1 - 0.07, 0.65, 0.7, '#f3f8ff', { nx: 8, nv: 2, lift: 0.011 })); }
  for (const k of [1, -1]) {
    const hy = nose - 0.115;
    if (!slim) { metal.push(P(ring(0.085, 0.016, 20), SILVER, [x1 + 0.016, hy, k * fw * 0.78], [0, HALF, 0])); glow.push(P(tube(0.078, 0.078, 0.05, 18), '#f3f8ff', [x1 - 0.004, hy, k * fw * 0.78], [0, 0, HALF])); }
    glow.push(P(box(0.08, S.lift ? 0.18 : 0.085, S.lift ? 0.1 : 0.3, 0.02), '#d3101c', [x0 - 0.02, by - (S.lift ? 0.18 : 0.1), k * bw * (S.lift ? 0.92 : 0.7)]));
    metal.push(P(tube(0.045, 0.045, 0.14, 14), SILVER, [x0 - 0.02, base + 0.06, k * bw * 0.55], [0, 0, HALF])); trim.push(P(tube(0.034, 0.034, 0.145, 12), '#050505', [x0 - 0.022, base + 0.06, k * bw * 0.55], [0, 0, HALF]));
    paintw.push(P(ball(0.075, 12), paintC, [c1 - 0.16, top(c1 - 0.16) + 0.075, k * (cw + 0.13)], [0, 0, 0], [0.75, 0.62, 1])); trim.push(P(box(0.05, 0.03, 0.14, 0.01), BLACK, [c1 - 0.15, top(c1) + 0.045, k * (cw + 0.05)]));
  }
  trim.push(P(box(0.08, 0.13, bw * 1.5, 0.03), BLACK, [x0 + 0.015, base + 0.07, 0])); paintw.push(P(box(0.012, 0.075, 0.3, 0.004), '#eef0f2', [x0 - 0.018, by - 0.2, 0]));
  if (S.scoop) { paintw.push(P(slab([[-0.26, 0], [0.26, 0], [0.24, 0.07], [-0.2, 0.03]], 0.34, 0.03, 0.015), paintC, [0.95, top(0.95) + 0.02, 0])); trim.push(P(box(0.02, 0.05, 0.28, 0.01), BLACK, [1.205, top(1.1) + 0.05, 0])); }
  if (S.spoiler) paintw.push(P(slab([[-0.14, 0.02], [0.12, -0.02], [0.1, 0.01], [-0.14, S.spoiler * 0.7]], bw * 2.05, 0.02, 0.01), paintC, [x0 + 0.14, by, 0]));
  if (S.wing) { const y = by + S.wing * 0.75; trim.push(P(slab([[-0.17, 0.035], [0.15, -0.01], [0.15, 0.012], [-0.17, 0.062]], 1.24, 0.01, 0.006), BLACK, [x0 + 0.16, y, 0]), ...[1, -1].flatMap(k => [P(box(0.09, S.wing * 0.8, 0.025, 0.005), BLACK, [x0 + 0.2, by + S.wing * 0.36, k * 0.36], [0, 0, 0.12]), P(box(0.36, 0.15, 0.018, 0.005), BLACK, [x0 + 0.15, y + 0.03, k * 0.63])])); }
  if (S.fin) paintw.push(P(slab([[-1.5, 0], [-0.3, 0.02], [-0.5, 0.24], [-1.5, 0.4]], 0.03, 0.05, 0.01), S.stripe, [0, 0.02, 0]));
  if (S.vents) for (const k of [1, -1]) trim.push(P(slab([[-0.2, -0.12], [0.16, 0.02], [0.1, 0.08], [-0.2, 0.05]], 0.03, 0.03, 0.01), BLACK, [-0.42, -0.2, k * 0.645], [0, k * -0.12, 0]));
  if (S.bed) { const b0 = x0 + 0.1, b1 = c0 - 0.06; trim.push(P(box(b1 - b0, 0.02, cw * 1.9, 0.005), '#1c1e22', [(b0 + b1) / 2, top(-1) + 0.045, 0])); metal.push(...[1, -1].map(k => P(tube(0.026, 0.026, 0.42, 10), GREY, [c0 - 0.12, 0.29, k * cw * 0.8], [0, 0, 0.35])), P(tube(0.026, 0.026, cw * 1.66, 10), GREY, [c0 - 0.19, 0.49, 0], [HALF, 0, 0])); }
  const high = Math.max(...S.roof.map(p => p[1]));
  if (S.lamps) for (const z of [-0.33, -0.11, 0.11, 0.33]) { trim.push(P(tube(0.066, 0.06, 0.08, 16), BLACK, [rf - 0.02, high + 0.065, z], [0, 0, HALF])); glow.push(P(tube(0.054, 0.054, 0.012, 16), '#fff3cf', [rf + 0.024, high + 0.065, z], [0, 0, HALF])); }
  if (S.rack) { for (const k of [1, -1]) trim.push(P(tube(0.022, 0.022, 1.2, 8), BLACK, [-0.5, high + 0.1, k * 0.46], [0, 0, HALF])); for (let i = 0; i < 6; i++) trim.push(P(tube(0.016, 0.016, 0.92, 8), BLACK, [-1.05 + i * 0.22, high + 0.09, 0], [HALF, 0, 0])); trim.push(P(box(0.4, 0.14, 0.5, 0.03), '#4f5a3f', [-0.75, high + 0.18, 0.05])); }
  if (S.spare) trim.push(P(tube(0.29, 0.29, 0.16, 26), RUBBER, [x0 - 0.08, 0.02, 0], [0, 0, HALF])), metal.push(P(tube(0.15, 0.15, 0.17, 20), GREY, [x0 - 0.085, 0.02, 0], [0, 0, HALF]));
  if (S.lift) metal.push(P(tube(0.035, 0.035, fw * 1.6, 10), GREY, [x1 + 0.09, base + 0.2, 0], [HALF, 0, 0]), ...[1, -1].map(k => P(tube(0.03, 0.03, 0.24, 10), GREY, [x1 + 0.07, base + 0.12, k * fw * 0.5], [0, 0, 0.2])));
  if (S.monster) {
    for (const x of [AXLE, -AXLE]) { metal.push(P(tube(0.07, 0.07, 1.3, 12), GREY, [x, hub, 0], [HALF, 0, 0]), P(ball(0.14, 12), GREY, [x, hub, 0])); for (const k of [1, -1]) { trim.push(P(tube(0.035, 0.035, 0.5, 10), '#c8102e', [x + 0.1, hub + 0.26, k * 0.36], [k * 0.12, 0, 0.2])); for (let i = 0; i < 6; i++) metal.push(P(ring(0.055, 0.014, 12), SILVER, [x + 0.16 - i * 0.014, hub + 0.12 + i * 0.055, k * (0.36 + i * 0.004)], [HALF, 0, 0])); } }
    metal.push(...[1, -1].map(k => P(tube(0.045, 0.045, 1.9, 10), GREY, [0, hub + 0.2, k * 0.28], [0, 0, HALF])));
  }
  const geo = {}; for (const [k, list] of Object.entries({ paintw, glass, trim, metal, glow })) { geo[k] = merge(list); if (up) geo[k].translate(0, up, 0); }
  geo.ends = [[x1, fw], [x0, bw]].map(([x, w], i) => P(slab([[-0.09, -0.08], [0.07, -0.08], [0.09, 0.02], [0.05, 0.07], [-0.09, 0.07]], w * 1.82, 0.03, 0.02).rotateY(i ? Math.PI : 0), S.monster ? GREY : paintC, [0, 0, 0])); geo.at = [[x1 - 0.06, base + 0.08 + up, 0], [x0 + 0.05, base + 0.08 + up, 0]];
  return geo;
}

function wheel(r, w, spokes, chunky) {
  const h = w / 2, rim = chunky ? r * 0.52 : r * 0.72, spin = g => g.rotateX(HALF);
  const tyre = [P(spin(lathe([[rim, -h * 0.86], [r * 0.93, -h], [r * 0.985, -h * 0.8], [r, -h * 0.5], [r, h * 0.5], [r * 0.985, h * 0.8], [r * 0.93, h], [rim, h * 0.86]], 40)), RUBBER)];
  if (chunky) for (let i = 0; i < 22; i++) for (const k of [1, -1]) { const a = (i + (k > 0 ? 0.5 : 0)) / 22 * Math.PI * 2; tyre.push(P(box(r * 0.15, r * 0.1, h * 0.95, 0.01, 1), RUBBER, [Math.cos(a) * r * 0.985, Math.sin(a) * r * 0.985, k * h * 0.5], [0, 0, a + HALF])); }
  const metal = [P(spin(lathe([[rim * 0.92, -h * 0.8], [rim * 1.02, -h * 0.9], [rim * 1.02, h * 0.9], [rim * 0.9, h * 0.8], [rim * 0.86, h * 0.2], [rim * 0.86, -h * 0.2], [rim * 0.92, -h * 0.8]], 36)), SILVER)];
  for (const k of [1, -1]) {
    metal.push(P(tube(rim * 0.62, rim * 0.62, 0.02, 24), '#6d737c', [0, 0, k * h * 0.12], [HALF, 0, 0]), P(tube(rim * 0.2, rim * 0.24, 0.05, 16), '#aab0b8', [0, 0, k * h * 0.72], [k * HALF, 0, 0]));
    for (let i = 0; i < spokes; i++) { const a = i / spokes * Math.PI * 2; metal.push(P(box(rim * 0.84, rim * (spokes > 7 ? 0.1 : 0.2), 0.035, 0.012), SILVER, [Math.cos(a) * rim * 0.5, Math.sin(a) * rim * 0.5, k * h * 0.66], [0, 0, a])); }
  }
  return { tyre: merge([...tyre, P(tube(rim * 0.86, rim * 0.86, 0.02, 24), '#08090a', [0, 0, 0], [HALF, 0, 0])]), metal: merge(metal) };
}

// Materials every car shares.
export const TOY = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 });
TOY.shared = true;
const MATS = {
  paintw: new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.42, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.5 }),
  glass: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.04, metalness: 0.35, envMapIntensity: 2 }),
  trim: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.05 }),
  metal: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.9, envMapIntensity: 1.6 }),
  glow: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, emissive: '#ffffff', emissiveIntensity: 0.0 }),
};
MATS.glow.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance*=vColor.rgb;'); };      // lamps shine in their own colour
export const setLamps = on => { MATS.glow.emissiveIntensity = on ? 1.7 : 1.1; };

export function makeCar(id, paint, ghost) {
  const spec = CARS.find(c => c.id === id) || CARS[0], S = SHAPES[spec.id], g = new T.Group(), shell = new T.Group(), geos = [];
  const add = (parent, geo, mat, cast = true) => { const m = new T.Mesh(geo, ghost || mat); m.castShadow = cast && !ghost; m.receiveShadow = !ghost; parent.add(m); geos.push(geo); return m; };
  const { ends, at, ...parts } = model(spec.id, paint || spec.color); g.bumpers = ends.map((geo, i) => { const m = add(shell, geo, MATS.paintw); m.position.set(...at[i]); m.loose = 0; return m; });
  for (const [k, geo] of Object.entries(parts)) add(shell, geo, MATS[k], k === 'paintw' || k === 'trim');
  g.add(shell); g.shell = shell; g.wheels = [];
  const w = S.monster ? 0.44 : S.lift ? 0.26 : 0.22, geo = wheel(S.r, w, S.spokes, S.lift), z = S.monster ? 0.78 : Math.max(...S.wide.map(p => p[1])) - w / 2 + 0.005;
  for (const [i, x] of [AXLE, -AXLE].entries()) for (const k of [z, -z]) {
    const m = new T.Group(); add(m, geo.tyre, MATS.trim); add(m, geo.metal, MATS.metal, false);
    m.position.set(x, GROUND + S.r, k); m.home = m.position.y; m.axle = i; g.add(m); g.wheels.push(m);
  }
  g.turn = (dx, comp) => { for (const m of g.wheels) { m.rotation.z -= dx / S.r; m.position.y = m.home + Math.min(0.2, Math.max(-0.13, comp[m.axle] - 0.18)); } };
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
  g.free = () => { new Set(geos).forEach(x => x.dispose()); };
  return g;
}
