// The penny arcade: every machine in it is invented for Popshot. Built from boxes, side profiles and tubes, then merged into a few big meshes.
// Like room.js it has no page in it, so the light baker can run it.
import * as T from './vendor/three.js';

const C = { teal: [.055, .16, .165], navy: [.035, .06, .11], cream: [.5, .44, .33], plum: [.13, .06, .12], green: [.06, .13, .08], mustard: [.42, .27, .07], black: [.02, .021, .023], brass: [.6, .4, .15], steel: [.32, .34, .36], wood: [.2, .115, .06], dark: [.075, .045, .028], rubber: [.02, .02, .022], blue: [.09, .17, .3], pale: [.42, .5, .5] };
/** Where each picture sits on the sign sheet, in eighths: [x, y, w, h]. drawSigns() in signs.js paints them. */
const GLOWS = { moth: [1.5, .82, .22], crab: [.2, 1.3, .95], fog: [.95, .5, 1.75] };
export const CELLS = { penny: [0, 0, 4, 1], gull: [4, 0, 4, 1], moth: [0, 1, 4, 1], crab: [4, 1, 4, 1], fog: [0, 2, 4, 1], change: [4, 2, 4, 1], sMoth: [0, 3, 2, 2], sCrab: [2, 3, 2, 2], sFog: [4, 3, 2, 2], white: [6, 3, 1, 1], teal: [7, 3, 1, 1], amber: [6, 4, 1, 1], art: [7, 4, 1, 1], teller: [0, 5, 4, 1], reels: [4, 5, 2, 1], out: [6, 5, 2, 1], pier: [0, 6, 8, 1], play: [0, 7, 4, 1], coins: [4, 7, 2, 1], chart: [6, 7, 2, 1] };

let solid, glow, glass, panes, M, things = [];
/**
 * Something that can be broken. `fn` builds it and returns the blocks that stand for it. The shapes it adds are noted, so that they can be taken
 * out of the finished meshes later. It must add exactly what it would have added anyway, in the same order, or the baked light no longer fits.
 */
function thing(kind, fn) { const a = [solid.length, glow.length, glass.length], blocks = fn().filter(Boolean); things.push({ kind, blocks, solid: [a[0], solid.length], glow: [a[1], glow.length], glass: [a[2], glass.length] }); }
/** Where each shape is in the finished mesh, and the box around it. */
const boxes = () => { let at = 0; return solid.map(g => { g.computeBoundingBox(); const n = g.attributes.position.count, b = g.boundingBox, o = { at, n, min: b.min.toArray(), max: b.max.toArray() }; at += n; return o; }); };
/** Turns lists of shapes into places in the finished meshes: [first corner, how many]. */
function tally() { const sums = l => { const o = [0]; l.forEach((g, i) => o.push(o[i] + g.attributes.position.count)); return o; }, S = { solid: sums(solid), glow: sums(glow), glass: sums(glass) }; for (const t of things) for (const k in S) { const [a, b] = t[k]; t.pieces ||= [a, b]; t[k] = [S[k][a], S[k][b] - S[k][a]]; } return things; }
let seed = 3; const R = (a = 0, b = 1) => a + (seed = seed * 16807 % 2147483647) / 2147483647 * (b - a);
/** Everything added next stands at x, z, turned a quarter `q` times. */
const stand = (x, z, q = 0) => { M = new T.Matrix4().makeRotationY(q * Math.PI / 2).setPosition(x, 0, z); };
function paint(g, tone, metal = 0, rough = .6) {
  g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, c = new Float32Array(n * 3), m = new Float32Array(n * 2), t = typeof tone === 'string' ? C[tone] : tone;
  for (let i = 0; i < n; i++) { c.set(t, i * 3); m[i * 2] = metal; m[i * 2 + 1] = rough; }
  g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('mr', new T.BufferAttribute(m, 2)); g.applyMatrix4(M);
  const p = g.attributes.position, nn = g.attributes.normal, uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const ax = Math.abs(nn.getX(i)), ay = Math.abs(nn.getY(i)); uv[i * 2] = (ax > .6 ? p.getZ(i) : p.getX(i)) * 1.4; uv[i * 2 + 1] = (ay > .6 ? p.getZ(i) : p.getY(i)) * 1.4; }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2)); solid.push(g); return g;
}
/** A box with its edges taken off, so they catch the light. x, z = middle; y = bottom. */
function box(tone, x, y, z, w, h, d, metal, rough, e = .012) {
  e = Math.min(e, w / 3, h / 3, d / 3); const P = [], N = [], H = [w / 2, h / 2, d / 2], O = [x, y + h / 2, z];
  const quad = (a, b, c, q, n) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], k = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2]; for (const s of k > 0 ? [a, b, c, a, c, q] : [a, c, b, a, q, c]) { P.push(s[0] + O[0], s[1] + O[1], s[2] + O[2]); N.push(...n); } };
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
    const u = (a + 1) % 3, v = (a + 2) % 3, pt = (i, j) => { const q = [0, 0, 0]; q[a] = s * H[a]; q[u] = i * (H[u] - e); q[v] = j * (H[v] - e); return q; }, n = [0, 0, 0]; n[a] = s; quad(pt(-1, -1), pt(1, -1), pt(1, 1), pt(-1, 1), n);
    for (const t of [-1, 1]) { const f = (k, l) => { const q = [0, 0, 0]; q[a] = s * (l ? H[a] - e : H[a]); q[u] = t * (l ? H[u] : H[u] - e); q[v] = k * (H[v] - e); return q; }, m = [0, 0, 0]; m[a] = s * .7071; m[u] = t * .7071; if (a < u || a === 2) quad(f(-1, 0), f(1, 0), f(1, 1), f(-1, 1), m); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); paint(g, tone, metal, rough);
}
/** A side view [[z, y]...] cut from a board of width w. */
function cut(tone, pts, w, x = 0, metal, rough) { const g = new T.ExtrudeGeometry(new T.Shape(pts.map(p => new T.Vector2(-p[0], p[1]))), { depth: w, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(x - w / 2, 0, 0); g.deleteAttribute('uv'); paint(g, tone, metal, rough); }
function tube(tone, r0, r1, h, x, y, z, metal = .8, rough = .35, tilt, n = 12) { const g = new T.CylinderGeometry(r1, r0, h, n); if (tilt) g.rotateX(tilt[0]), g.rotateZ(tilt[1] || 0); g.translate(x, y, z); g.deleteAttribute('uv'); paint(g, tone, metal, rough); }
function ball(tone, r, x, y, z, metal = 0, rough = .5, sy = 1) { const g = new T.SphereGeometry(r, r > .05 ? 10 : 6, r > .05 ? 7 : 5); g.scale(1, sy, 1); g.translate(x, y, z); g.deleteAttribute('uv'); paint(g, tone, metal, rough); }
/** A lit picture facing forwards (+z before turning). tip leans it back. beat: bulbs that blink in turn. */
function sign(cell, x, y, z, w, h, { k = 1, tip = 0, beat = 0, face = 0 } = {}) {
  const g = new T.PlaneGeometry(w, h).toNonIndexed(), [cx, cy, cw, ch] = CELLS[cell], u = g.attributes.uv, n = u.count, c = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { u.setXY(i, (cx + .02 + u.getX(i) * (cw - .04)) / 8, 1 - (cy + .02 + (1 - u.getY(i)) * (ch - .04)) / 8); c[i * 2] = k; c[i * 2 + 1] = beat; }
  g.rotateX(-tip); g.rotateY(face); g.translate(x, y, z); g.applyMatrix4(M); g.setAttribute('kb', new T.BufferAttribute(c, 2)); glow.push(g);
}
function pane(list, x, y, z, w, h, face = 0, tip = 0) { const g = new T.PlaneGeometry(w, h).toNonIndexed(); g.rotateX(-tip); g.rotateY(face); g.translate(x, y, z); g.applyMatrix4(M); list.push(g); }
const bulbs = (x0, x1, y, z, n, r = .018) => { for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * i / (n - 1); tube('brass', r * 1.25, r * 1.25, .012, x, y, z - .004, .9, .3, [Math.PI / 2], 8); sign('amber', x, y, z + .012, r * 2.1, r * 2.1, { k: 2.2, beat: 1 + i % 3 }); } };

/* ---------- the machines, each facing +z with its middle at 0, 0 ---------- */
/** An upright video cabinet, .72 wide, 1.84 tall, .8 deep. */
function upright(name, screen, tone, trim) {
  const side = [[-.4, 0], [.32, 0], [.32, .1], [.26, .14], [.26, .78], [.4, .92], [.4, 1.0], [.17, 1.06], [.06, 1.5], [.3, 1.62], [.3, 1.8], [.24, 1.84], [-.36, 1.84], [-.4, 1.78]];
  for (const s of [-1, 1]) { cut(tone, side, .022, s * .349, 0, .42); cut(trim, side.map(([z, y]) => [z * .5 - .05, y * .62 + .42]), .003, s * .3622, 0, .5); }
  box('black', 0, .1, -.05, .676, .72, .6, .1, .6); box(tone, 0, .14, .235, .67, .62, .02, 0, .45);
  // Coin door
  box('steel', 0, .3, .252, .3, .34, .016, .8, .42); for (const s of [-1, 1]) { box('black', s * .065, .48, .262, .07, .1, .008, .3, .5); sign('coins', s * .065, .535, .2665, .055, .024, { k: 1.1 }); box('steel', s * .065, .34, .262, .09, .07, .01, .9, .3); }
  tube('brass', .012, .012, .02, 0, .42, .266, .9, .3, [Math.PI / 2]);
  // Control deck
  cut('black', [[.26, .8], [.4, .93], [.4, .985], [.16, 1.05], [.1, 1.0]], .676, 0, .1, .5); 
  for (const s of [-1, 1]) { const x = s * .17 - .03; tube('steel', .006, .006, .06, x, 1.05, .29, .9, .3); ball(s > 0 ? 'mustard' : 'blue', .019, x, 1.085, .29, 0, .25); for (let i = 0; i < 3; i++) tube(['mustard', 'pale', 'teal'][i], .0125, .0125, .016, x + .07 + i * .034, 1.027 - (i % 2) * .004, .285 + (i % 2) * .012, 0, .3, [.27]); }
  // Screen, bezel, marquee
  cut('black', [[.15, 1.05], [.05, 1.49], [-.1, 1.49], [-.1, 1.05]], .676, 0, .1, .7); sign(screen, 0, 1.275, .112, .5, .38, { k: 1.25, tip: .225 }); pane(glass, 0, 1.275, .13, .64, .43, 0, .225);
  box(trim, 0, 1.585, .19, .676, .03, .2, 0, .5); box('black', 0, 1.62, .27, .676, .18, .05, .1, .5); sign(name, 0, 1.71, .2975, .62, .145, { k: 1.5 });
  for (let i = 0; i < 9; i++) box('black', 0, .9 + i * .05, -.4, .5, .014, .01, 0, .8);
}
/** Coins on moving shelves behind glass. A square island, 2.2 across, playable from all four sides. */
function pennyFalls() {
  const w = 2.1; box('dark', 0, 0, 0, w, .1, w, 0, .7); box('wood', 0, .1, 0, w - .08, .66, w - .08, 0, .38, .03); box('brass', 0, .76, 0, w + .02, .035, w + .02, .95, .28); box('black', 0, .795, 0, w - .06, .02, w - .06, 0, .8);
  box('dark', 0, .8, 0, .7, .72, .7, 0, .5); box('mustard', 0, 1.24, 0, .74, .05, .74, 0, .4);
  const keep = M; for (let q = 0; q < 4; q++) {
    M = keep.clone().multiply(new T.Matrix4().makeRotationY(q * Math.PI / 2));
    // Panelled front with a brass tray and coin slots
    for (const s of [-1, 1]) { box('dark', s * .5, .18, w / 2 - .04, .84, .48, .012, 0, .5); box('teal', s * .5, .21, w / 2 - .036, .76, .42, .014, 0, .4); box('steel', s * .5, .42, w / 2 - .026, .24, .14, .02, .85, .35); box('black', s * .5, .44, w / 2 - .014, .19, .07, .012, 0, .8); }
    sign('play', 0, .93, w / 2 - .31, .9, .11, { k: .9, tip: .9 }); sign('penny', 0, 1.39, .356, .6, .15, { k: 1.1 }); sign('coins', 0, 1.1, .356, .3, .15, { k: .9 });
    // Two shelves, heaped with pennies
    box('steel', 0, .815, .66, 1.72, .03, .5, .8, .3); box('steel', 0, .93, .5, 1.5, .05, .34, .85, .25);
    for (let i = 0; i < 52; i++) { const up = i % 5 === 0, a = R(-.8, .8), z = up ? R(.36, .64) : R(.52, .9), y = up ? .983 : .834; if (Math.abs(a) > z + .06) continue; tube('brass', .0165, .0165, .0042, a * (up ? .85 : 1), y + R(0, .014), z, .95, .3, [R(-.2, .2), R(-.2, .2)], 7); }
    for (let i = 0; i < 3; i++) { ball(['blue', 'cream', 'green'][i], .035, -.5 + i * .5 + R(-.1, .1), .875, .8, 0, .4, .8); }
    pane(glass, 0, 1.2, w / 2 - .055, w - .16, .8); for (const s of [-1, 1]) tube('brass', .022, .022, .82, s * (w / 2 - .055), 1.2, w / 2 - .055, .95, .28);
    // Canopy with a lit sign and running bulbs
    box('wood', 0, 1.6, w / 2 - .06, w + .06, .32, .1, 0, .38, .02); sign('penny', 0, 1.765, w / 2 - .006, 1.35, .22, { k: 1.55 }); bulbs(-.98, .98, 1.905, w / 2 - .008, 15); bulbs(-.98, .98, 1.625, w / 2 - .008, 15);
    sign('white', 0, 1.598, w / 2 - .4, 1.5, .1, { k: 1.4, tip: -Math.PI / 2 });
  }
  M = keep; box('cream', 0, 1.92, 0, w + .1, .05, w + .1, 0, .5); box('wood', 0, 1.97, 0, 1.3, .1, 1.3, 0, .4); ball('brass', .11, 0, 2.13, 0, .95, .28);
}
/** A grabber full of stitched sea creatures. .95 wide, 1.95 tall. */
function grabber() {
  box('navy', 0, 0, 0, .95, .72, .9, .1, .4, .025); box('black', 0, .72, 0, .9, .03, .85, .2, .6); box('navy', 0, 1.66, 0, .95, .28, .9, .1, .4, .025); sign('gull', 0, 1.8, .453, .86, .2, { k: 1.5 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) box('steel', x * .455, .72, z * .43, .035, .95, .035, .9, .3, .006);
  box('steel', 0, .52, .46, .95, .05, .06, .9, .3); box('black', -.25, .2, .452, .28, .24, .012, 0, .8); box('steel', .2, .3, .452, .2, .26, .012, .8, .4); tube('steel', .007, .007, .09, .1, .8, .5, .9, .3); ball('mustard', .022, .1, .85, .5, 0, .25); box('navy', .02, .72, .48, .5, .06, .12, .1, .4);
  for (let i = 0; i < 26; i++) { const t = ['mustard', 'pale', 'teal', 'blue', 'cream', 'green'][i % 6], x = R(-.34, .34), z = R(-.32, .32), y = .8 + R(0, .16), r = R(.055, .085); ball(t, r, x, y, z, 0, .95, .85); ball(t, r * .45, x + r * .8, y + r * .3, z, 0, .95); ball('black', .008, x + .02, y + r * .45, z + r * .8, 0, .3); ball('black', .008, x - .02, y + r * .45, z + r * .8, 0, .3); }
  tube('steel', .006, .006, .34, .06, 1.5, .02, .9, .3); tube('steel', .035, .03, .06, .06, 1.32, .02, .9, .25); for (let i = 0; i < 3; i++) { const a = i * 2.094; tube('steel', .005, .005, .12, .06 + Math.cos(a) * .05, 1.26, .02 + Math.sin(a) * .05, .9, .25, [Math.sin(a) * .5, -Math.cos(a) * .5], 6); }
  box('steel', 0, 1.62, 0, .86, .03, .05, .9, .3); sign('white', 0, 1.655, 0, .7, .6, { k: 1.7, tip: -Math.PI / 2 });
  pane(glass, 0, 1.19, .445, .88, .92); pane(glass, -.468, 1.19, 0, .83, .92, -Math.PI / 2); pane(glass, .468, 1.19, 0, .83, .92, Math.PI / 2);
}
/** A lighthouse keeper in a glass box who tells the tide, and your luck. */
function tideTeller() {
  box('plum', 0, 0, 0, .9, .85, .7, 0, .35, .025); box('brass', 0, .85, 0, .94, .03, .74, .95, .28); box('dark', 0, .88, -.3, .84, 1.0, .06, 0, .6); box('plum', 0, 1.86, 0, .94, .34, .74, 0, .35, .03); sign('teller', 0, 2.03, .374, .84, .21, { k: 1.4 }); bulbs(-.42, .42, 1.89, .374, 8, .014);
  for (const x of [-1, 1]) for (const z of [-1, 1]) tube('brass', .016, .016, .98, x * .43, 1.37, z * .33, .95, .28);
  // Oilskin coat, beard, cap, and a hand on a brass lamp
  tube('navy', .25, .13, .5, 0, 1.13, -.06, 0, .7, null, 16); ball('navy', .15, 0, 1.36, -.06, 0, .7, .7); ball([.4, .27, .2], .098, 0, 1.52, -.04, 0, .6, 1.12); ball('pale', .085, 0, 1.455, .0, 0, .95, 1.1); tube('navy', .108, .102, .05, 0, 1.6, -.04, 0, .6, null, 16); tube('black', .12, .12, .012, 0, 1.578, 0, 0, .4, null, 16);
  for (const s of [-1, 1]) { ball('black', .012, s * .036, 1.535, .05, 0, .2); tube('navy', .05, .042, .3, s * .2, 1.16, .06, 0, .7, [1.0, s * -.25]); ball([.4, .27, .2], .04, s * .17, 1.05, .19, 0, .6); }
  tube('brass', .05, .06, .02, .02, .905, .2, .95, .28); tube('brass', .05, .02, .05, .02, 1.05, .2, .95, .28); sign('amber', .02, .975, .235, .06, .1, { k: 2.4 }); sign('chart', -.26, .895, .2, .26, .16, { k: .35, tip: Math.PI / 2 });
  pane(glass, 0, 1.37, .335, .84, .96); box('steel', .24, .5, .352, .16, .2, .012, .85, .35); box('black', .24, .56, .36, .008, .05, .01, 0, .8); box('brass', -.18, .42, .352, .3, .06, .02, .95, .28);
}
/** A shelf of one-armed bandits, w wide. */
function bandits(n, each) {
  const w = n * .48; box('dark', 0, 0, 0, w, .5, .5, 0, .5); box('wood', 0, .5, 0, w + .06, .05, .56, 0, .35);
  for (let i = 0; i < n; i++) thing('bandit', () => { const x = -w / 2 + .24 + i * .48; box(['teal', 'plum', 'navy', 'green'][i % 4], x, .55, 0, .36, .5, .36, .2, .35, .03); box('steel', x, .8, .182, .28, .14, .012, .95, .2); sign('reels', x, .87, .19, .23, .095, { k: 1.05 }); box('brass', x, .6, .185, .22, .05, .05, .95, .28); box('black', x, .7, .183, .24, .06, .008, 0, .4); sign('coins', x, 1.0, .184, .2, .06, { k: 1.2 }); tube('steel', .009, .009, .24, x + .205, .9, .06, .95, .2, [.25]); ball('black', .024, x + .205, 1.025, .09, 0, .2); return [each(x)]; });
}
function kiosk() {
  const w = 2.6, d = 1.9; box('green', 0, 0, 0, w, 1.02, d, 0, .4, .02); box('wood', 0, 1.02, 0, w + .14, .05, d + .14, 0, .3); box('green', 0, 2.0, 0, w, .38, d, 0, .4, .02); box('cream', 0, 2.38, 0, w + .12, .05, d + .12, 0, .5);
  for (const x of [-1, 1]) for (const z of [-1, 1]) box('cream', x * (w / 2 - .05), 1.07, z * (d / 2 - .05), .09, .94, .09, 0, .45); box('dark', 0, 1.07, 0, .06, .93, d - .2, 0, .7);
  const keep = M; for (let q = 0; q < 4; q++) { M = keep.clone().multiply(new T.Matrix4().makeRotationY(q * Math.PI / 2)); const W = q % 2 ? d : w, D = q % 2 ? w : d; for (let i = 0; i < Math.round(W / .5); i++) { const n = Math.round(W / .5), x = -W / 2 + W * (i + .5) / n; box('cream', x, .12, D / 2 + .004, W / n - .1, .76, .014, 0, .45); box('green', x, .16, D / 2 + .012, W / n - .18, .68, .014, 0, .4); } sign('change', 0, 2.19, D / 2 + .006, Math.min(1.5, W * .75), .29, { k: 1.5 }); bulbs(-W / 2 + .1, W / 2 - .1, 2.35, D / 2 + .006, q % 2 ? 11 : 15); for (let i = 1; i < 7; i++) tube('brass', .008, .008, .9, -W / 2 + W * i / 7, 1.52, D / 2 - .06, .95, .28, null, 6); }
  M = keep;
}
function stool(tone) { tube('steel', .16, .15, .025, 0, .012, 0, .9, .3, null, 18); tube('steel', .02, .02, .55, 0, .29, 0, .9, .25); tube('steel', .17, .17, .03, 0, .57, 0, .95, .2, null, 20); tube(tone, .17, .165, .07, 0, .62, 0, 0, .5, null, 20); }
function bench(w) { for (const s of [-1, 1]) { cut('black', [[-.22, 0], [-.17, 0], [-.12, .42], [.17, .42], [.2, 0], [.25, 0], [.22, .47], [-.14, .47], [-.24, .92], [-.28, .92]], .05, s * (w / 2 - .18), .7, .5); } for (let i = 0; i < 4; i++) box('wood', 0, .47, -.12 + i * .1, w, .03, .085, 0, .5); for (let i = 0; i < 3; i++) box('wood', 0, .58 + i * .115, -.19 - i * .022, w, .085, .028, 0, .5); }

/** Corners that share a place, a direction and a colour are stored once. */
const weld = g => { const P = g.attributes.position, N = g.attributes.normal, K = g.attributes.color, map = new Map(), keep = [], idx = []; for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(v => Math.round(v * 2000)).join() + '|' + [N.getX(i), N.getY(i), N.getZ(i)].map(v => Math.round(v * 40)).join() + '|' + K.getX(i).toFixed(3); let j = map.get(k); if (j === undefined) { j = keep.length; map.set(k, j); keep.push(i); } idx.push(j); } const o = new T.BufferGeometry(); for (const n in g.attributes) { const a = g.attributes[n], z = a.itemSize, d = new Float32Array(keep.length * z); keep.forEach((i, j) => { for (let q = 0; q < z; q++) d[j * z + q] = a.array[i * z + q]; }); o.setAttribute(n, new T.BufferAttribute(d, z)); } o.setIndex(idx); return o; };
const all = list => { const g = T.mergeGeometries(list.map(q => { for (const k of ['color', 'mr', 'kb'].filter(k => list === glass || list === panes)) q.deleteAttribute(k); return q; })); return g; };
/** The same tools, for building somewhere else. done() gives the finished meshes. */
export function kit() {
  solid = []; glow = []; glass = []; panes = []; things = []; seed = 5; const turn = (x, z, a) => { M = new T.Matrix4().makeRotationY(a).setPosition(x, 0, z); };
  return { stand: (x, z, q) => { if (q !== null) stand(x, z, q); }, turn, at: (x, z, a, f) => { turn(x, z, a); f(); }, box, cut, tube, ball, paint, R, thing, done: () => { const list = tally(), parts = boxes(); return { solid: weld(all(solid)), parts, things: list }; } };
}

export function arcade({ add, amber, cold, shell, HALL }) {
  solid = []; glow = []; glass = []; panes = []; things = []; seed = 3; const { x0, x1, z0, z1, h } = HALL, halo = [];
  const solidBlock = (x, z, w, H, d, y = 0) => add(null, x, y, z, w, H, d, 'machine'), light = (x, y, z, c, r = .15) => cold('sign', x, y, z, c, r);
  shell('lino', 'plaster', 'boards');
  // Panelling round the walls, roof beams, and square posts
  for (const s of [-1, 1]) add('panel', s * 7.97, 0, -8, .06, 1.15, 24); add('panel', 0, 0, z0 + .03, 16, 1.15, .06); add('panel', 0, 0, z1 - .03, 16, 1.15, .06);
  for (const z of [0, -5, -10, -15]) add('boards', 0, h - .3, z, 16, .3, .22); for (const x of [-4.2, 4.2]) for (const z of [-5, -15.5]) add('panel', x, 0, z, .3, h, .3);
  stand(0, 0); box('cream', 0, 1.15, z0 + .05, 16, .06, .1, 0, .45); for (const s of [-1, 1]) box('cream', s * 7.95, 1.15, -8, .1, .06, 24, 0, .45); for (const s of [-1, 1]) box('dark', s * 7.93, 0, -8, .06, .14, 24, 0, .5);

  const row = (x, zs, q, set) => zs.forEach((z, i) => { thing('cabinet', () => { stand(x, z, q); upright(...set[i % set.length]); return [solidBlock(x, z, .82, 1.84, .8)]; }); const d = q === 1 ? 1 : -1; light(x + d * .75, 1.35, z, GLOWS[set[i % set.length][0]], .2); light(x + d * .72, .55, z, GLOWS[set[i % set.length][0]].map(v => v ** 1.4 * .85), .1); });
  // Each machine throws the colour of its own game onto whoever stands by it, and a small pool of it onto the floor.
  const cabs = [['moth', 'sMoth', 'navy', 'mustard'], ['crab', 'sCrab', 'teal', 'cream'], ['fog', 'sFog', 'plum', 'pale']];
  row(-7.55, [-1.3, -2.1, -2.9, -3.7], 1, cabs); row(-7.55, [-9.2, -10, -10.8], 1, [cabs[2], cabs[0], cabs[1]]);
  // Two islands of cabinets, back to back
  row(-3.4, [-6.7, -7.5, -8.3], 1, cabs); row(-4.24, [-6.7, -7.5, -8.3], 3, [cabs[1], cabs[2], cabs[0]]);
  row(4.24, [-8.2, -9, -9.8], 1, [cabs[2], cabs[0], cabs[1]]); row(3.4, [-8.2, -9, -9.8], 3, cabs);
  thing('penny', () => { stand(.2, -5.6); pennyFalls(); return [solidBlock(.2, -5.6, 2.12, 2.02, 2.12)]; }); for (const [x, z] of [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) light(.2 + x, 1.75, -5.6 + z, [1.5, .95, .45], .3);
  for (const z of [-2.6, -7.5, -12.5]) { thing('grabber', () => { stand(7.45, z, 3); grabber(); return [solidBlock(7.45, z, .9, 1.94, .95)]; }); light(6.8, 1.4, z, [1.5, .75, 1.35], .2); light(6.8, .55, z, [1.5, .3, 1.1], .1); }
  thing('teller', () => { stand(-7.5, -14.6, 1); tideTeller(); return [solidBlock(-7.5, -14.6, .74, 2.2, .94)]; }); light(-6.9, 1.3, -14.6, [1.5, .9, .4], .15);
  stand(-3.4, -2.1, 2); solidBlock(-3.4, -2.1, 2.46, .55, .56); bandits(5, x => solidBlock(-3.4 - x, -2.1, .46, .5, .42, .55)); light(-3.4, 1.2, -2.8, [.5, .55, .5], .3);
  stand(-.1, -12.7); kiosk(); solidBlock(-.1, -12.7, 2.7, 2.42, 2); for (const [x, z] of [[1.9, 0], [-1.9, 0], [0, 1.5], [0, -1.5]]) light(-.1 + x, 2.1, -12.7 + z, [1.3, .85, .4], .3);
  thing('bench', () => { stand(3.1, -1.7, 2); bench(1.9); return [solidBlock(3.1, -1.7, 1.9, .9, .5)]; });
  stand(0, -17.8); box('teal', 0, 0, 0, 6, 1.02, .6, 0, .4, .02); box('wood', 0, 1.02, 0, 6.12, .05, .72, 0, .3); for (let i = 0; i < 10; i++) { box('cream', -2.7 + i * .6, .14, .302, .5, .74, .014, 0, .45); box('teal', -2.7 + i * .6, .18, .31, .42, .66, .014, 0, .4); } solidBlock(0, -17.8, 6.1, 1.07, .7);
  for (const [x, z, t] of [[-6.6, -1.4, 'mustard'], [-6.5, -9.9, 'blue'], [-2.5, -7.3, 'teal'], [2.5, -8.9, 'mustard'], [2.3, -13.2, 'blue'], [5.2, -8.3, 'teal']]) thing('stool', () => { stand(x, z); stool(t); return [solidBlock(x, z, .3, .64, .3)]; });
  // Back wall: shelves of prizes, the big sign, the way out
  stand(0, z0 + .06); for (const y of [1.45, 2.0]) { box('wood', 0, y, .14, 5.6, .035, .28, 0, .4); for (let i = 0; i < 17; i++) { const x = -2.6 + i * .325, t = ['mustard', 'pale', 'teal', 'blue', 'cream', 'green'][(i * 5 + (y > 1.6 ? 2 : 0)) % 6], r = R(.07, .115); if (i % 4 === 3) { box(t, x, y + .035, .14, .16, R(.14, .26), .14, 0, .5); } else { ball(t, r, x, y + .035 + r * .8, .14, 0, .95, .85); ball(t, r * .6, x, y + .035 + r * 1.75, .15, 0, .95); } } }
  box('navy', 0, 2.72, .04, 6.4, .74, .1, .1, .4, .03); sign('pier', 0, 3.09, .097, 6, .62, { k: 1.8 }); bulbs(-3.1, 3.1, 3.42, .1, 32, .022); bulbs(-3.1, 3.1, 2.76, .1, 32, .022); for (const x of [-2, 0, 2]) light(x, 2.95, z0 + .8, [2.6, 1.75, .85], .5);
  stand(6, z0 + .04); box('dark', 0, 0, .02, 1.3, 2.3, .06, 0, .6); for (const s of [-1, 1]) box('green', s * .3, .04, .06, .56, 2.16, .05, 0, .45); sign('out', 0, 2.5, .08, .6, .22, { k: 1.4 }); light(6, 2.4, z0 + .7, [.45, 2.4, 1.4], .2);
  // Tall salt-crusted windows down the sea side
  for (const z of [.6, -5, -10, -15.4]) { stand(x1 - .02, z, 3); pane(panes, 0, 2.3, .012, 2.0, 1.8); for (const x of [-1, 0, 1]) box('cream', x * 1.0, 1.35, .03, .07, 1.9, .07, 0, .5); for (const y of [1.35, 2.3, 3.22]) box('cream', 0, y, .03, 2.1, .06, .07, 0, .5); box('cream', 0, 1.3, .08, 2.3, .05, .2, 0, .45); cold('window', x1 - .35, 2.3, z, [6.5, 12, 19.5], .75); }
  // Hanging lamps and a line of bulbs
  for (const [x, z] of [[-5.4, -.6], [4.9, -.4], [-5.7, -6.2], [1.9, -9.6], [-3.6, -11.4], [4.9, -13], [-3, -16.3], [2.6, -16.3]]) amber(x, 3.05, z, .8);
  return { LANES: [[-3.75, -5.8, 6, 0], [-11, -6.2, 6.3, 0], [-14.45, -6.2, 6.3, 0], [-16.6, -6.4, 6.4, 0], [-18.9, -2.8, 2.8, 0]], FITTINGS: { things: tally(), parts: boxes(), solid: weld(all(solid)), glow: all(glow), glass: all(glass), panes: all(panes), halo } };
}
