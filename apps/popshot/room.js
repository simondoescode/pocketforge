// The places to play, as plain blocks with real light. Lamps, shadows and one bounce are worked out ahead of time by
// sources/popshot/bake.mjs and kept in range.bin and arcade.bin, one colour per corner. This file has no page in it, so the baker can run it too.
import { BufferGeometry, BufferAttribute } from './vendor/three.js';

import { arcade } from './arcade.js';
import { desert } from './desert.js';

export let HALL, BLOCKS, LAMPS, LANES, START, FITTINGS;
/** Light from an open sky, straight up and at the horizon. Nothing indoors. */
export let SKY;
/** x, z = middle; y = bottom. Solid blocks stop people and bullets. A block with no material is only felt, not drawn. */
const add = (mat, x, y, z, w, h, d, sound) => BLOCKS.push({ mat, sound: sound || mat, min: [x - w / 2, y, z - d / 2], max: [x + w / 2, y + h, z + d / 2] });
const amber = (x, y, z, k = 1) => LAMPS.push({ kind: 'amber', p: [x, y, z], c: [12.5 * k, 7.7 * k, 4 * k], r: .22 });
const cold = (kind, x, y, z, c, r) => LAMPS.push({ kind, p: [x, y, z], c, r });
/** Floor, ceiling and four walls. */
function shell(floor, wall, roof) {
  const { x0, x1, z0, z1, h } = HALL, cz = (z0 + z1) / 2, W = x1 - x0, D = z1 - z0;
  add(floor, 0, -.4, cz, W + 1, .4, D + 1); add(roof, 0, h, cz, W + 1, .4, D + 1);
  add(wall, x0 - .25, 0, cz, .5, h, D + 1); add(wall, x1 + .25, 0, cz, .5, h, D + 1); add(wall, 0, 0, z0 - .25, W, h, .5); add(wall, 0, 0, z1 + .25, W, h, .5);
}
const PLACES = {
  range() {
    HALL = { x0: -9, x1: 9, z0: -32, z1: 5, h: 5.4 }; START = [0, .6]; const { h, z0, z1 } = HALL, cz = (z0 + z1) / 2, D = z1 - z0;
    LANES = [[-10, -3.4, 7.4, 0], [-14.7, -7.4, 7.4, 0], [-18.4, -7.2, 7.2, 0], [-23.7, -7.4, 7.4, 0], [-28.7, -5.2, 5.2, .6]];
    shell('floor', 'concrete', 'concrete');
    for (const z of [-3, -11, -19, -27]) for (const x of [-8.6, 8.6]) add('concrete', x, 0, z, .8, h, .8);
    for (const z of [-7, -15, -23]) add('metal', 0, h - .55, z, 18, .36, .3);         // roof beams
    for (const x of [-6.4, 6.4]) add('metal', x, h - .32, cz, .3, .12, D);            // pipes
    // Cover
    add('concrete', -4.6, 0, -4.5, 2.4, 1.05, .5); add('concrete', 4.4, 0, -6.5, 2.6, 1.05, .5);
    add('wood', -6.4, 0, -9.2, 1.2, 1.2, 1.2); add('wood', -5.15, 0, -9.5, 1.1, .8, 1.1); add('wood', -6.2, 1.2, -9.25, .8, .8, .8);
    add('wood', 5.6, 0, -13, 1.3, 1.3, 1.3); add('metal', 1.6, 0, -11.2, 2.2, .95, .7);
    add('concrete', -2.2, 0, -16.4, .7, 2.6, .7); add('concrete', 3.4, 0, -20.4, 3.2, 1.05, .5); add('wood', -5.6, 0, -21.4, 1.4, 1, 1.4);
    // A low stage at the far end with one step up
    add('concrete', 0, 0, -29.4, 12, .6, 5.2); add('concrete', 0, 0, -26.55, 4, .3, .5);
    for (const z of [1, -7.4, -15.4, -23.4]) for (const x of [-4.2, 4.2]) amber(x, 4.55, z);
    for (const x of [-4.5, 0, 4.5]) cold('strip', x, 5.1, -30.4, [6, 10, 15.5], .7);
    cold('high', -8.3, 4.3, -12, [5, 9.5, 16], .9); cold('high', 8.3, 4.3, -1, [5, 9.5, 16], .9);   // dusk from high windows
  },
  arcade() { HALL = { x0: -8, x1: 8, z0: -20, z1: 4, h: 4 }; START = [.4, 2.6]; ({ LANES, FITTINGS } = arcade({ add, amber, cold, shell, HALL })); },
  desert() { HALL = { x0: -13, x1: 13, z0: -27, z1: 6, h: 7.6 }; START = [0, 4.2]; SKY = [[.3, .52, .86], [.74, .68, .58]]; ({ LANES, FITTINGS } = desert({ add, HALL, sun: (p, c) => { const l = Math.hypot(...p); LAMPS.push({ kind: 'sun', p: p.map(v => v / l), c, r: .02 }); } })); },
};
export function use(name) { BLOCKS = []; LAMPS = []; FITTINGS = null; SKY = null; PLACES[name](); const w = HALL.x1 - HALL.x0, d = HALL.z1 - HALL.z0; PROBE = { nx: w + 1, nz: d + 1, y: 1.1 }; }

export const PAINT = { floor: [.135, .145, .155], concrete: [.26, .28, .295], wood: [.27, .185, .115], metal: [.12, .15, .165], lino: [.23, .235, .225], plaster: [.2, .29, .29], boards: [.12, .15, .16], panel: [.1, .135, .14], sand: [.55, .4, .245], adobe: [.6, .43, .27], rose: [.52, .25, .155], paving: [.47, .38, .28] };
const SIZE = { lino: 2.4, plaster: 3, boards: 2, panel: 1.6, sand: 5, adobe: 3.2, rose: 3.2, paving: 2.6 };
const STEP = .42;
/** Boxes cut into small squares, so light can change across them. Faces buried in the floor or walls are left out. */
export function meshes() {
  const out = {}, { x0, x1, z0, z1, h } = HALL;
  for (const b of BLOCKS) {
    if (!b.mat) continue;
    const m = out[b.mat] ||= { p: [], n: [], u: [], i: [] };
    for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
      const u = (a + 1) % 3, v = (a + 2) % 3, at = s > 0 ? b.max[a] : b.min[a];
      if (a === 1 && s < 0 && b.min[1] <= 0) continue;
      const out1 = a === 0 ? at < x0 - .1 || at > x1 + .1 : a === 2 ? at < z0 - .1 || at > z1 + .1 : at > h + .1;
      if (out1) continue;
      const nu = Math.max(1, Math.round((b.max[u] - b.min[u]) / STEP)), nv = Math.max(1, Math.round((b.max[v] - b.min[v]) / STEP)), base = m.p.length / 3;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const q = [0, 0, 0], n = [0, 0, 0]; q[a] = at; q[u] = b.min[u] + (b.max[u] - b.min[u]) * i / nu; q[v] = b.min[v] + (b.max[v] - b.min[v]) * j / nv; n[a] = s;
        m.p.push(...q); m.n.push(...n);
        m.u.push((a === 0 ? q[2] : q[0]) / (SIZE[b.mat] || 2.2), (a === 1 ? q[2] : q[1]) / (SIZE[b.mat] || 2.2));
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const k = base + j * (nu + 1) + i, l = k + nu + 1;
        // Turn each square's diagonal towards the way the light is likely to fall, so shadows don't zigzag.
        const f = (i + j) % 2;
        const t = f ? [k, k + 1, l, k + 1, l + 1, l] : [k, k + 1, l + 1, k, l + 1, l];
        if (s < 0) for (let e = 0; e < 6; e += 3) [t[e], t[e + 1]] = [t[e + 1], t[e]];
        m.i.push(...t);
      }
    }
  }
  return out;
}
export let PROBE;   // light in mid-air, one sample a metre, for people

export function build(bin) {
  const ms = meshes(), out = {}; let o = 0;
  for (const k in ms) {
    const m = ms[k], n = m.p.length, g = new BufferGeometry(), c = new Float32Array(n);
    for (let i = 0; i < n; i++) { const v = bin[o++] / 255; c[i] = v * v * 4; }
    g.setAttribute('position', new BufferAttribute(new Float32Array(m.p), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(m.n), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(m.u), 2)); g.setAttribute('bake', new BufferAttribute(c, 3)); g.setIndex(m.i);
    out[k] = g;
  }
  let solid = null;
  if (FITTINGS) { solid = FITTINGS.solid; const n = solid.attributes.position.count * 3, c = new Float32Array(n); for (let i = 0; i < n; i++) { const v = bin[o++] / 255; c[i] = v * v * 4; } solid.setAttribute('bake', new BufferAttribute(c, 3)); }
  const probes = new Float32Array(PROBE.nx * PROBE.nz * 6);
  for (let i = 0; i < probes.length; i++) { const v = bin[o++] / 255; probes[i] = v * v * 4; }
  return { geo: out, probes, solid };
}
/** Light at a spot: fills top (from above) and side (from around). */
export function lightAt(probes, x, z, top, side) {
  const { x0, z0 } = HALL;
  const fx = Math.min(PROBE.nx - 1.001, Math.max(0, x - x0)), fz = Math.min(PROBE.nz - 1.001, Math.max(0, z - z0)), i = fx | 0, j = fz | 0, a = fx - i, b = fz - j;
  const c = [];
  for (let k = 0; k < 6; k++) { const s = (q, r) => probes[(r * PROBE.nx + q) * 6 + k]; c.push((s(i, j) * (1 - a) + s(i + 1, j) * a) * (1 - b) + (s(i, j + 1) * (1 - a) + s(i + 1, j + 1) * a) * b); }
  top.setRGB(c[0], c[1], c[2]); side.setRGB(c[3], c[4], c[5]);
}
