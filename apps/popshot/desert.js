// Saffron Yard: a dye works in a desert town, invented for Popshot. Round vats of colour about a drying tower, a shaded colonnade on one side,
// and a store with a roof terrace on the other, so there are always three ways across. Like arcade.js it has no page in it, for the light baker.
import * as T from './vendor/three.js';
import { kit } from './arcade.js';

const DYES = [[.78, .36, .02], [.55, .03, .05], [.03, .13, .42], [.02, .32, .3], [.5, .08, .3], [.72, .5, .06], [.1, .3, .07], [.32, .07, .42]], LIME = [.66, .52, .36], CLAY = [.42, .19, .1], TIMBER = [.2, .11, .055], PALE = [.7, .6, .45], TEAL = [.04, .24, .26];

export function desert({ add, HALL, sun }) {
  const K = kit(), { stand, box, cut, tube, ball, R, paint } = K, { x0, x1, z0, z1 } = HALL, solid = (x, y, z, w, h, d, s = 'wood') => add(null, x, y, z, w, h, d, s);
  sun([-.5, .78, .36], [2.25, 1.8, 1.22]);
  add('sand', 0, -.4, (z0 + z1) / 2, x1 - x0 + 1, .4, z1 - z0 + 1); add('paving', 0, 0, -10.8, 14.4, .03, 12.8);
  // The town's outer walls, each house a different height
  const wall = (side, at, list) => { let a = at; for (const [l, h, m] of list) { const c = a - l / 2; if (side === 'w' || side === 'e') add(m || 'adobe', side === 'w' ? x0 - .25 : x1 + .25, 0, c, .5, h, l); else add(m || 'adobe', c, 0, side === 'n' ? z0 - .25 : z1 + .25, l, h, .5); a -= l; } };
  wall('w', z1 + .5, [[9, 5.4], [7, 6.6, 'rose'], [10, 5.8], [8, 6.9]]); wall('e', z1 + .5, [[11, 6], [6, 6.9, 'rose'], [9, 6.3], [8, 7]]); wall('n', x1, [[9, 5.6], [8, 6.8, 'rose'], [9, 5.9]]); wall('s', x1, [[10, 6.2, 'rose'], [7, 5.3], [9, 6.6]]);

  // The colonnade
  add('adobe', -10.8, 3.1, -14, 4.4, .34, 16); for (const z of [-6.4, -9.5, -12.6, -15.7, -18.8, -21.6]) { add('adobe', -8.9, 0, z, .52, 3.1, .52); stand(-8.9, z); box(LIME, 0, 2.86, 0, .74, .24, .74, 0, .9); box(LIME, 0, 0, 0, .68, .2, .68, 0, .9); } for (const z of [-11.05, -17.25]) add('adobe', -8.9, 0, z, .36, .98, 2.6);
  for (let z = -6.6; z > -21.9; z -= 1.02) { stand(-10.9, z); box(TIMBER, 0, 2.93, 0, 4.3, .16, .14, 0, .8); }
  // The drying tower, in the way of any long look down the middle
  add('rose', 0, 0, -10.4, 2.5, 5, 2.5); stand(0, -10.4); box(LIME, 0, 5, 0, 2.8, .2, 2.8, 0, .9); box(LIME, 0, 3.1, 0, 2.62, .12, 2.62, 0, .9); for (let q = 0; q < 4; q++) { stand(0, -10.4, q); for (const x of [-.6, 0, .6]) box([.05, .03, .02], x, 3.5, 1.252, .26, 1.1, .02, 0, 1); box(TEAL, 0, .03, 1.26, .9, 1.95, .05, 0, .7); box(TIMBER, 0, 1.98, 1.27, 1.14, .14, .1, 0, .8); for (const x of [-1, 1]) tube(TIMBER, .045, .045, .5, x * .9, 4.7, 1.4, 0, .8, [Math.PI / 2]); }

  // Vats of dye
  const vat = (x, z, c) => { const D = DYES[c]; stand(x, z); tube(LIME, .93, .86, .82, 0, .41, 0, 0, .95, null, 26); tube(PALE, .9, .9, .07, 0, .85, 0, 0, .9, null, 26); tube(D, .74, .74, .012, 0, .893, 0, 0, .12, null, 26); for (let i = 0; i < 5; i++) { const a = R(0, 6.28); box(D.map(v => v * .8), Math.cos(a) * .84, R(.3, .55), Math.sin(a) * .84, .1, R(.2, .34), .1, 0, .6); } solid(x, 0, z, 1.62, .88, 1.62, 'concrete'); };
  [[-4.3, -6.7, 0], [-2, -7, 2], [3.7, -7, 1], [-4.6, -10.2, 4], [4.4, -11, 3], [-3.5, -14, 5], [.5, -14.5, 7], [3.2, -15, 0]].forEach(v => vat(...v));

  // The store, with a way up at each end to its roof
  const E = [7.6, 13], top = 2.95; add('adobe', 10.3, 2.65, -13.1, 5.4, .3, 9); for (const [a, b] of [[-8.6, -9.7], [-11.2, -14.9], [-16.4, -17.6]]) add('adobe', 7.8, 0, (a + b) / 2, .4, 2.65, a - b); for (const z of [-8.8, -17.4]) add('adobe', 10.4, 0, z, 5.2, 2.65, .4);
  for (const [a, b] of [[-8.6, -11.9], [-13.2, -17.6]]) add('adobe', 7.72, top, (a + b) / 2, .24, .86, a - b); for (const z of [-8.72, -17.48]) add('adobe', 9.2, top, z, 2.8, .86, .24);
  for (let i = 0; i < 10; i++) { const h = .295 * (i + 1); add('adobe', 11.8, 0, -4.61 - i * .42, 2.2, h, .42); add('adobe', 11.8, 0, -21.59 + i * .42, 2.2, h, .42); }
  for (let z = -9.4; z > -17.2; z -= 1.1) { stand(10.3, z); box(TIMBER, 0, 2.5, 0, 5, .15, .13, 0, .8); } for (const z of [-10.45, -15.65]) { stand(7.8, z); box(TIMBER, 0, 2.48, 0, .5, .17, 1.7, 0, .8); } for (let z = -9.2; z > -17.4; z -= .82) { stand(7.5, z); tube(TIMBER, .05, .05, .42, 0, 2.79, 0, 0, .8, [0, Math.PI / 2]); }
  // Shelves of folded cloth inside
  stand(12.7, -13.1, 3); for (const y of [.5, 1.1, 1.7]) { box(TIMBER, 0, y, 0, 3.6, .05, .5, 0, .7); for (let i = 0; i < 11; i++) { let h = 0; for (let k = 0; k < 3; k++) { const t = R(.07, .13); box(DYES[Math.floor(R(0, 8))], -1.62 + i * .325, y + .05 + h, R(-.03, .03), .28, t, .4, 0, .95); h += t; } } } for (const x of [-1.8, 1.8]) box(TIMBER, x, 0, 0, .07, 2.2, .5, 0, .7); solid(12.7, 0, -13.1, .5, 2.2, 3.7);

  // Free-standing walls, with a tiled edge
  const screen = (x, z, w, h, m = 'rose') => { add(m, x, 0, z, w, h, .42); stand(x, z); box(CLAY, 0, h, 0, w + .12, .09, .58, 0, .85); for (let i = 0; i < w / .5; i++) box(LIME, -w / 2 + .25 + i * .5, h + .09, 0, .3, .16, .34, 0, .9); };
  screen(-4.9, -1.9, 4.8, 2.5); screen(4.9, -2.6, 4, 2.5, 'adobe'); screen(-3.2, -19.9, 5, 2.5, 'adobe'); screen(5.2, -20.6, 3.8, 1.02); screen(-7.4, -24.2, 2.6, 1.02);

  // Market stalls: a counter, heaped bowls of pigment and a striped awning
  const stall = (x, z, q, c) => {
    stand(x, z, q); box(TIMBER, 0, 0, 0, 3, .86, .9, 0, .75); box(LIME, 0, .86, 0, 3.12, .06, 1, 0, .8); for (const sx of [-1, 1]) for (const sz of [-.55, .75]) tube(TIMBER, .04, .035, sz > 0 ? 2.45 : 2.85, sx * 1.5, sz > 0 ? 1.22 : 1.42, sz, 0, .8);
    for (let i = 0; i < 8; i++) { const cz = [[-.65, 2.84], [1.05, 2.4], [1.05, 2.43], [-.65, 2.87]]; cut(i % 2 ? PALE : DYES[c], cz, .4, -1.4 + i * .4, 0, .95); cut(i % 2 ? PALE : DYES[c], [[1.03, 2.2], [1.05, 2.2], [1.05, 2.43], [1.03, 2.43]], .36, -1.4 + i * .4, 0, .95); }
    for (let i = 0; i < 6; i++) { const X = -1.2 + i * .48; tube(CLAY, .13, .2, .1, X, .97, .12, 0, .8, null, 16); tube(DYES[(i + c) % 8], .185, .012, .2, X, 1.11, .12, 0, 1, null, 16); }
    const [w, d] = q % 2 ? [.96, 3.06] : [3.06, .96]; solid(x, 0, z, w, .93, d); const o = q === 1 ? [.2, 0] : q === 3 ? [-.2, 0] : q === 2 ? [0, -.2] : [0, .2]; solid(x + o[0], 2.62, z + o[1], q % 2 ? 1.7 : 3.2, .05, q % 2 ? 3.2 : 1.7);
  };
  stall(-9.6, 2.9, 0, 1); stall(8.4, 1.4, 3, 2); stall(-1.2, -25.4, 0, 0); stall(-11.9, -25, 1, 3);

  // Crates, jars, a cart
  const crate = (x, z, s, y = 0) => { add('wood', x, y, z, s, s, s); stand(x, z); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(TIMBER, sx * (s / 2 - .03), y, sz * (s / 2 - .03), .1, s + .012, .1, 0, .8); };
  crate(-6.3, -17.6, 1.15); crate(-5.3, -17.9, .8); crate(6.2, -18, 1.2); crate(-10.6, -2.4, 1.2); crate(-10.5, -2.45, .75, 1.2); crate(6.4, -24.4, 1.25); crate(1.9, 1.2, 1.1); crate(8.7, -11, .9); crate(9, -23.8, .85);
  const jar = (x, z, s, c = CLAY) => { stand(x, z); ball(c, .34 * s, 0, .42 * s, 0, 0, .75, 1.15); tube(c, .17 * s, .15 * s, .2 * s, 0, .86 * s, 0, 0, .75, null, 14); tube(c, .2 * s, .2 * s, .05 * s, 0, .96 * s, 0, 0, .75, null, 14); tube([.02, .015, .01], .14 * s, .14 * s, .01, 0, .986 * s, 0, 0, 1, null, 14); };
  for (const [x, z] of [[-12.2, -9.4], [-12.2, -15.4], [12.3, -3], [-12.3, -20.6], [3.4, 5.1]]) { jar(x, z, 1.15); jar(x + .1, z - .85, .9, LIME); jar(x + .7 * (x > 0 ? -1 : 1), z - .35, .7, DYES[Math.abs(Math.round(z)) % 8].map(v => v * .5)); solid(x, 0, z - .4, .85, 1, 1.5, 'concrete'); }

  // Dyed cloth, hung out from the tower and along the walls. Each is two sheets, so both sides show.
  const cloth = (x, z, q, w, h, y, c) => { stand(x, z, q); for (const s of [0, 1]) { const g = new T.PlaneGeometry(w, h, 10, 5), p = g.attributes.position, k = R(0, 6); for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = .5 - p.getY(i) / h; p.setZ(i, Math.sin(u * 4.2 + x + z) * .07 * v + Math.sin(u * 9 + x) * .025 * v); } if (s) { g.rotateY(0); const a = g.index.array; for (let i = 0; i < a.length; i += 3) [a[i], a[i + 1]] = [a[i + 1], a[i]]; } g.computeVertexNormals(); g.translate(0, y - h / 2, 0); g.deleteAttribute('uv'); paint(g, DYES[c], 0, .95); } };
  /** A rope from one place to another, with cloths along it. */
  const line = (ax, az, bx, bz, y, list) => { const L = Math.hypot(bx - ax, bz - az), a = Math.atan2(-(bz - az), bx - ax); K.turn((ax + bx) / 2, (az + bz) / 2, a); tube(TIMBER, .012, .012, L, 0, y, 0, 0, .9, [0, Math.PI / 2], 5); list.forEach((c, i) => { const t = (i + .5) / list.length, x = ax + (bx - ax) * t, z = az + (bz - az) * t; K.at(x, z, a, () => cloth(x, z, null, L / list.length * .82, R(1, 1.5), y, c)); }); };
  line(-8.6, -8, -1.25, -9.6, 4, [0, 5, 1]); line(1.25, -11, 7.7, -12.4, 4.6, [2, 3, 7]); line(-8.6, -15.6, -1, -11.65, 3.9, [4, 1, 0, 5]); line(-6.9, -1.9, -12.9, -4.6, 3.8, [2, 6]); line(1, -11.65, 6.7, -20.4, 4.3, [0, 4, 5]); line(-5.6, -19.9, -12.9, -23.4, 4.1, [7, 2, 1]);

  // Doors, windows and beam ends on the outer walls. q: which way the wall faces.
  const door = (x, z, q, c) => { stand(x, z, q); box(LIME, 0, 0, .02, 1.5, 2.45, .1, 0, .9); box(c, 0, .02, .07, 1.14, 2.2, .07, 0, .65); for (const s of [-.28, .28]) for (const y of [.25, 1.25]) box(c.map(v => v * .7), s, y, .135, .4, .78, .02, 0, .65); tube([.5, .34, .12], .03, .03, .05, .07, 1.1, .17, .9, .35, [Math.PI / 2]); for (let i = 0; i < 7; i++) box(TIMBER, -.48 + i * .16, 2.3, .07, .05, .05, .09, 0, .8); };
  const window_ = (x, y, z, q, c) => { stand(x, z, q); box(LIME, 0, y, .02, 1.02, 1.3, .08, 0, .9); box([.02, .018, .016], 0, y + .1, .06, .8, 1.1, .05, 0, .6); for (let i = 0; i < 4; i++) box(TIMBER, -.3 + i * .2, y + .1, .11, .03, 1.1, .03, 0, .8); for (const s of [-1, 1]) { box(c, s * .7, y + .06, .07, .44, 1.18, .04, 0, .7); for (let i = 0; i < 6; i++) box(c.map(v => v * .7), s * .7, y + .16 + i * .17, .112, .34, .05, .012, 0, .7); } box(CLAY, 0, y - .06, .08, 1.16, .07, .2, 0, .85); };
  const W = x0, X = x1; for (const [z, c] of [[1.4, TEAL], [-4.2, DYES[2]], [-13.9, TEAL], [-23.6, DYES[1]]]) if (z !== -23.6) door(W, z, 1, c); for (const [z, c] of [[3.6, DYES[2]], [-2, TEAL], [-24.4, DYES[2]]]) door(X, z, 3, c); for (const [x, c] of [[-5.2, TEAL], [3.4, DYES[1]], [9.6, TEAL]]) door(x, z0, 0, c); for (const [x, c] of [[-4, DYES[2]], [6.6, TEAL]]) door(x, z1, 2, c);
  for (const z of [3.6, -1.6, -4.2]) window_(W, 3.5, z, 1, TEAL); for (const z of [-9, -14, -19, -25]) window_(W, 4, z, 1, DYES[2]); for (const z of [1, -3, -24.4]) window_(X, 3.7, z, 3, TEAL); for (const z of [-11, -15]) window_(X, 4.2, z, 3, DYES[2]); for (const x of [-9.4, -2.4, 1.2, 6.4, 10.6]) window_(x, 3.6, z0, 0, x > 0 ? TEAL : DYES[2]); for (const x of [-8.6, 0, 4, 9.6]) window_(x, 3.5, z1, 2, TEAL);
  for (let z = 5.4; z > -26.6; z -= .9) { stand(W, z); tube(TIMBER, .06, .06, .7, .05, 5.1, 0, 0, .8, [0, Math.PI / 2]); stand(X, z); tube(TIMBER, .06, .06, .7, -.05, 5.6, 0, 0, .8, [0, Math.PI / 2]); } for (let x = -12.4; x < 12.8; x += .9) { stand(x, z0); tube(TIMBER, .06, .06, .7, 0, 5.2, .05, 0, .8, [Math.PI / 2]); stand(x, z1); tube(TIMBER, .06, .06, .7, 0, 4.95, -.05, 0, .8, [Math.PI / 2]); }
  // Seen over the walls: wind towers and far roofs
  for (const [x, z, w, h] of [[-17, -12, 3, 10.5], [18, -20, 3.4, 11.5], [4, -33, 3, 10.8], [-9, -34, 5, 8.2], [19, 0, 5, 8.6], [-6, 12, 4, 9.5]]) { stand(x, z); box(LIME, 0, 0, 0, w, h, w, 0, .95, .06); box(CLAY, 0, h, 0, w + .3, .2, w + .3, 0, .9); for (let q = 0; q < 4; q++) { stand(x, z, q); for (let i = 0; i < 3; i++) box([.06, .035, .02], (i - 1) * w * .28, h - 2.1, w / 2 + .01, w * .17, 1.6, .03, 0, 1); } }
  return { LANES: [[-4.4, -6.4, 6.4, 0], [-12.55, -6.9, -1.9, .03], [-17, -4, 5, .03], [-13.1, 8.3, 12, top], [-22.6, -5.6, 7.4, 0]], FITTINGS: K.done() };
}
