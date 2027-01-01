// The figures in every place: soldiers of no army in particular, modelled in code. Clothes are smooth blended shapes, kit is round-edged boxes.
// Each is a body, a head, a pair of arms with a gun, and four leg pieces, with hit zones worked out from the same joints.
import * as T from './vendor/three.js';
import { solid, lighter } from './solid.js';
import { rayCapsule } from './rules.js';
import { lightAt, lampAt } from './room.js';

// What things are made of: [roughness, how much it is cloth]
const KIND = { coat: [.93, 1], legs: [.95, 1], vest: [.86, .7], strap: [.8, .5], scarf: [.97, .9], skin: [.55, 0], glove: [.78, .35], boot: [.62, .1], hard: [.5, 0], lens: [.09, 0], dark: [.9, 0] };
// Three ways to dress, for the desert and for indoors. All stay darker than the walls behind them.
const DRESS = {
  out: [{ coat: [.2, .165, .11], legs: [.17, .14, .1], vest: [.115, .105, .07], scarf: [.3, .1, .07], hat: [.19, .16, .11] }, { coat: [.12, .135, .085], legs: [.2, .17, .12], vest: [.15, .12, .08], scarf: [.33, .29, .21], hat: [.33, .29, .21] }, { coat: [.1, .125, .15], legs: [.16, .14, .11], vest: [.12, .11, .08], scarf: [.09, .15, .16], hat: [.12, .11, .08] }],
  in: [{ coat: [.085, .1, .115], legs: [.06, .068, .075], vest: [.045, .05, .05], scarf: [.16, .045, .04], hat: [.07, .08, .085] }, { coat: [.1, .115, .08], legs: [.075, .08, .065], vest: [.055, .055, .045], scarf: [.16, .15, .12], hat: [.16, .15, .12] }, { coat: [.09, .09, .1], legs: [.055, .065, .09], vest: [.06, .05, .04], scarf: [.07, .12, .13], hat: [.05, .055, .06] }],
};
const REST = { strap: [.06, .052, .04], skin: [.34, .2, .135], glove: [.055, .05, .042], boot: [.075, .055, .038], hard: [.035, .036, .034], lens: [.02, .03, .035], dark: [.012, .011, .01] };
const S = Math.sin;
/** Cloth hangs in folds: across the waist and elbows, and down from the shoulders. */
const creases = k => (x, y, z) => k * (S(y * 52 + S(x * 13 + z * 9) * 2.1 + x * 11) * S(y * 19 - z * 21 + x * 5) + .45 * S(y * 97 + x * 31 - z * 23)) ;
const ROLES = [...Object.keys(KIND), 'hat'];
/** Smooth rods in one material. */
const soft = (role, rods, step, folds) => { const g = solid(rods, step, [[1, 1, 1]], folds && creases(folds)); g.deleteAttribute('uv'); return tag(g, role); };
function tag(g, role) { g = g.index ? g : g; for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a); const n = g.attributes.position.count, r = new Float32Array(n).fill(ROLES.indexOf(role)), k = new Float32Array(n * 2), [a, b] = KIND[role] || KIND.scarf; for (let i = 0; i < n; i++) { k[i * 2] = a; k[i * 2 + 1] = b; } g.setAttribute('role', new T.BufferAttribute(r, 1)); g.setAttribute('kind', new T.BufferAttribute(k, 2)); return g; }
/** A box with soft corners, bent round the body if `bend` is set. x, y, z = middle. */
function pad(role, x, y, z, w, h, d, r = .012, { rx = 0, ry = 0, rz = 0, bend = 0, n = 2 } = {}) {
  const g = new T.BoxGeometry(w, h, d, n + 2, n + 1, n), p = g.attributes.position, q = g.attributes.normal, H = [w / 2, h / 2, d / 2]; r = Math.min(r, ...H);
  for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)], c = v.map((e, k) => Math.max(-H[k] + r, Math.min(H[k] - r, Math.abs(Math.abs(e) - H[k]) < 1e-5 ? e : e))), o = v.map((e, k) => e - c[k]), l = Math.hypot(...o) || 1, m = o.map(e => e / l); p.setXYZ(i, c[0] + m[0] * r, c[1] + m[1] * r, c[2] + m[2] * r + bend * c[0] * c[0]); q.setXYZ(i, ...m); }
  if (bend) g.computeVertexNormals(); g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return tag(g, role);
}
const rod = (role, x, y, z, r, h, rx = 0, rz = 0, n = 10, r1 = r) => { const g = new T.CylinderGeometry(r1, r, h, n); g.rotateX(rx); g.rotateZ(rz); g.translate(x, y, z); return tag(g, role); };
const join = list => T.mergeGeometries(list);

/* ---------- the pieces. f: 1 for close up, 2 for far away ---------- */
const body = f => join([
  soft('coat', [[0, 1.03, .012, 0, 1.12, .012, .142, .14, .05, 0], [-.075, 1.3, .012, .075, 1.3, .012, .138, .138, .08, 0], [-.05, 1.14, .012, .05, 1.14, .012, .132, .132, .06, 0], [-.15, 1.405, .016, .15, 1.405, .016, .075, .075, .06, 0], [-.05, .97, .012, .05, .97, .012, .142, .142, .05, 0], [0, 1.44, .02, 0, 1.49, .012, .08, .074, .04, 0]], .0145 * f, .003),
  soft('legs', [[-.05, .93, .012, .05, .93, .012, .134, .134, .05, 0], [-.068, .9, .012, -.088, .79, .014, .108, .1, .05, 0], [.068, .9, .012, .088, .79, .014, .108, .1, .05, 0]], .0165 * f, .0018),
  // Plate carrier front and back, shoulder straps, side panels
  pad('vest', 0, 1.255, -.133, .27, .31, .05, .02, { bend: .9 }), pad('vest', 0, 1.27, .16, .27, .32, .05, .02, { bend: -.9 }), ...[-1, 1].flatMap(s => [pad('strap', s * .098, 1.43, .012, .05, .03, .24, .012, { rz: -s * .22, n: 3 }), pad('vest', s * .158, 1.18, .012, .035, .13, .2, .014), pad('strap', s * .098, 1.395, -.118, .045, .09, .022, .008, { rx: -.35 })]),
  // Three magazine pouches with their flaps, and a row of webbing above
  ...[-1, 0, 1].flatMap(s => [pad('vest', s * .084, 1.165, -.176 + Math.abs(s) * .008, .072, .135, .042, .01, { ry: -s * .16 }), pad('strap', s * .084, 1.222, -.18 + Math.abs(s) * .008, .074, .04, .046, .01, { ry: -s * .16 }), pad('hard', s * .084, 1.2, -.204 + Math.abs(s) * .008, .018, .022, .006, .002)]),
  ...(f < 2 ? [1.29, 1.325, 1.36].map(y => pad('strap', 0, y, -.158, .2, .014, .008, .003, { bend: .9 })) : []),
  // Radio with its aerial, a torch, a medical pouch and a roll on the back
  pad('hard', -.12, 1.33, -.158, .05, .1, .036, .008, { ry: .2 }), rod('hard', -.137, 1.47, -.15, .0045, .19, -.06, .05, 6), pad('vest', .115, 1.345, -.155, .055, .06, .034, .01, { ry: -.2 }), pad('vest', 0, 1.27, .212, .22, .24, .085, .03), pad('strap', 0, 1.31, .258, .2, .03, .014, .005), pad('strap', 0, 1.2, .258, .2, .03, .014, .005), rod('scarf', 0, 1.12, .215, .045, .25, 0, Math.PI / 2, 12),
  // Belt, buckle, holster and pouches
  ...(() => { const g = new T.CylinderGeometry(.15, .152, .046, 24, 1, true); g.scale(1.17, 1, .98); g.translate(0, .985, .012); return [tag(g, 'strap')]; })(), pad('hard', 0, .985, -.138, .05, .036, .014, .004), pad('vest', -.165, .955, .05, .05, .1, .09, .014), pad('vest', -.12, .955, .14, .08, .09, .05, .014, { ry: .7 }), pad('vest', .1, .955, .15, .09, .1, .05, .014, { ry: -.6 }), pad('hard', .19, .9, .01, .042, .16, .075, .01, { rz: -.06 }), pad('hard', .195, .985, .03, .034, .07, .05, .01, { rx: .25 }),
]);
// Arms and gun turn about the shoulders, which are at y 1.4
const arms = f => { const g = join([
  soft('coat', [[.19, 1.4, .012, .285, 1.215, -.12, .07, .057, .03, 0], [.285, 1.215, -.12, .115, 1.325, -.36, .056, .043, .025, 0]], .0125 * f, .0029), soft('coat', [[-.19, 1.4, .012, -.17, 1.2, -.225, .07, .056, .03, 0], [-.17, 1.2, -.225, .02, 1.335, -.475, .055, .042, .025, 0]], .0125 * f, .0029),
  soft('glove', [[.118, 1.322, -.355, .1, 1.345, -.39, .036, .034, .02, 0], [.11, 1.35, -.395, .088, 1.366, -.43, .03, .024, .015, 0], ...[0, 1, 2].map(i => [.108, 1.372 - i * .021, -.425, .066, 1.37 - i * .021, -.42, .0125, .011, .006, 0]), [.104, 1.4, -.41, .07, 1.405, -.44, .013, .01, .008, 0]], .0085 * f), soft('glove', [[.012, 1.33, -.468, .045, 1.362, -.52, .036, .034, .02, 0], [.05, 1.372, -.53, .088, 1.37, -.545, .031, .026, .015, 0], ...[0, 1, 2, 3].map(i => [.085, 1.366, -.515 - i * .022, .122, 1.398, -.515 - i * .022, .012, .01, .006, 0]), [.05, 1.39, -.52, .052, 1.42, -.54, .013, .01, .008, 0]], .0085 * f),
  // Cuffs, elbow pads, a patch on each shoulder
  pad('hard', .298, 1.212, -.112, .04, .1, .1, .02, { rx: .7, rz: .35 }), pad('hard', -.19, 1.185, -.222, .05, .09, .095, .02, { rx: .8, rz: -.2 }), pad('scarf', .262, 1.345, -.02, .012, .06, .05, .004, { rz: .46, rx: .3 }), pad('scarf', -.252, 1.345, -.03, .012, .06, .05, .004, { rz: -.1, rx: .4 }),
]); return g.translate(0, -1.4, 0); };
// Heads turn about the neck, at y 1.5
const face = (f, low) => [soft('skin', [[0, 1.46, .012, 0, 1.56, .004, .056, .054, .03, 0], [0, 1.655, .012, 0, 1.665, .018, .091, .094, .03, 0], [0, 1.585, -.03, 0, 1.6, -.03, .052, .06, .04, 0], [0, 1.637, -.092, 0, 1.607, -.11, .011, .0165, .018, 0], [-.045, 1.66, -.07, .045, 1.66, -.07, .0215, .0215, .02, 0], [-.045, 1.615, -.062, -.04, 1.615, -.062, .026, .026, .02, 0], [.045, 1.615, -.062, .04, 1.615, -.062, .026, .026, .02, 0], [0, 1.572, -.08, 0, 1.567, -.078, .02, .018, .02, 0], [-.02, 1.588, -.088, .02, 1.588, -.088, .0095, .0095, .01, 0], [-.095, 1.632, .01, -.097, 1.61, .006, .016, .012, .01, 0], [.095, 1.632, .01, .097, 1.61, .006, .016, .012, .01, 0]], .0088 * f), ...[-1, 1].map(s => { const g = new T.SphereGeometry(.0125, 8, 6); g.translate(s * .034, 1.64, -.0775); return tag(g, 'dark'); })];
const wrap = (f, top) => soft('scarf', [[0, 1.475, .01, 0, 1.515, .002, .088, .083, .03, 0], [0, 1.52, -.012, 0, top, -.03, .074, .074, .03, 0], [-.05, 1.47, -.05, .06, 1.49, -.06, .045, .04, .03, 0], [0, 1.59, -.085, 0, 1.6, -.085, .034, .034, .03, 0]], .0105 * f, .0045);
const goggles = y => [pad('hard', 0, y, -.098, .155, .068, .04, .018, { bend: 2.6, n: 3 }), pad('lens', 0, y, -.112, .132, .05, .024, .014, { bend: 2.6, n: 3 }), (() => { const g = new T.CylinderGeometry(.108, .108, .03, 20, 1, true); g.scale(1, 1, 1.08); g.translate(0, y + .004, .012); return tag(g, 'strap'); })()];
const heads = [
  // A covered helmet, goggles down, scarf over the nose
  f => [...face(f), wrap(f, 1.585), ...goggles(1.645), (() => { const g = new T.SphereGeometry(.123, 22, 12, 0, 7, 0, 1.62); g.scale(1, 1.03, 1.16); g.translate(0, 1.678, .016); return tag(g, 'hat'); })(), (() => { const g = new T.TorusGeometry(.1225, .0055, 6, 26); g.rotateX(Math.PI / 2); g.scale(1, 1, 1.16); g.translate(0, 1.674, .016); return tag(g, 'strap'); })(), ...[-1, 1].flatMap(s => [pad('hat', s * .112, 1.648, .035, .024, .07, .1, .012), pad('hard', s * .124, 1.7, .01, .012, .02, .12, .004), pad('hard', s * .118, 1.628, .012, .03, .06, .05, .012), rod('strap', s * .075, 1.57, -.02, .006, .13, .25, s * .5, 6)]), pad('hard', 0, 1.735, -.114, .036, .045, .016, .005, { rx: .35 }), pad('strap', 0, 1.75, .15, .07, .05, .016, .006, { rx: -.5 })],
  // A wrapped headcloth with its tail down the back
  f => [...face(f), soft('hat', [[0, 1.69, .016, 0, 1.7, .02, .109, .106, .02, 0], [-.07, 1.7, -.055, .075, 1.725, -.05, .036, .036, .02, 0], [-.095, 1.69, .0, -.06, 1.72, .09, .035, .038, .02, 0], [.095, 1.71, .0, .06, 1.69, .09, .038, .035, .02, 0], [0, 1.64, .07, .03, 1.5, .1, .075, .05, .04, 0], [.03, 1.5, .1, .05, 1.38, .13, .055, .035, .03, 0]], .0105 * f, .005), wrap(f, 1.6)],
  // A cap, dark glasses, a headset and a neck scarf
  f => [...face(f), soft('scarf', [[0, 1.475, .01, 0, 1.505, .004, .09, .084, .03, 0], [-.05, 1.46, -.05, .06, 1.475, -.058, .042, .038, .03, 0]], .0105 * f, .0045), (() => { const g = new T.SphereGeometry(.106, 20, 9, 0, 7, 0, 1.5); g.scale(1, .98, 1.1); g.translate(0, 1.683, .014); return tag(g, 'hat'); })(), pad('hat', 0, 1.688, -.142, .15, .012, .11, .006, { bend: 0, rx: .14, n: 3 }), pad('lens', 0, 1.642, -.094, .142, .036, .014, .007, { bend: 3, n: 3 }), ...[-1, 1].flatMap(s => [pad('hard', s * .106, 1.63, .016, .034, .068, .058, .014), pad('hard', s * .095, 1.648, -.05, .006, .008, .1, .002)]), (() => { const g = new T.TorusGeometry(.112, .008, 6, 18, Math.PI); g.translate(0, 1.665, .02); return tag(g, 'hard'); })(), rod('hard', -.085, 1.59, -.06, .0035, .1, 1.3, .5, 6)],
];
const thigh = f => join([soft('legs', [[0, .03, 0, 0, -.4, 0, .096, .07, .03, 0], [-.01, -.3, .004, .01, -.42, .004, .074, .07, .03, 0]], .0155 * f, .0024), pad('legs', .088, -.19, .01, .03, .14, .12, .012, { rz: .04 }), pad('legs', .1, -.13, .01, .016, .035, .125, .006, { rz: .04 })]);
const shin = f => join([soft('legs', [[0, .01, .002, 0, -.24, .012, .068, .064, .03, 0], [0, -.22, .012, 0, -.25, .012, .068, .066, .03, 0]], .0155 * f, .0026), pad('hard', 0, -.005, -.062, .095, .125, .035, .018, { bend: 3, n: 3 }), pad('strap', 0, .012, .01, .14, .02, .125, .01), pad('strap', 0, -.04, .01, .135, .02, .125, .01),
  soft('boot', [[0, -.25, .014, 0, -.35, .014, .058, .05, .02, 0], [0, -.385, .012, 0, -.39, -.09, .05, .042, .035, 0], [0, -.392, -.1, 0, -.395, -.13, .04, .032, .02, 0]], .0105 * f), pad('dark', 0, -.43, -.045, .098, .028, .25, .012, { n: 3 }), ...(f < 2 ? [-.27, -.3, -.33, -.36].map((y, i) => pad('strap', 0, y, -.042 - i * .009, .05, .008, .012, .003)) : [])]);

/** Gives a piece its colours. Every outfit shares the same shapes. */
function dye(g, tones) { const r = g.attributes.role, c = new Float32Array(r.count * 3); for (let i = 0; i < r.count; i++) { const k = ROLES[r.getX(i)], t = tones[k] || REST[k]; c.set(t, i * 3); } const o = new T.BufferGeometry(); for (const k of ['position', 'normal', 'kind']) o.setAttribute(k, g.attributes[k]); o.setAttribute('color', new T.BufferAttribute(c, 3)); o.setIndex(g.index); o.boundingSphere = g.boundingSphere; return o; }

let geo; const NIGHT = new T.Color(.5, 1.05, 1.25);
function lit(m, u) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTop, uSide, uDir; uniform float uHurt;')
      .replace('#include <emissivemap_fragment>', `
        vec3 wn = inverseTransformDirection(normal, viewMatrix);
        vec3 near = mix(uSide * .75, uTop, smoothstep(-.35, 1., wn.y));
        // Brighter towards the nearest lamp and darker away from it, wrapped round so no side goes black.
        float agree = min(1., length(uDir)), wrap = dot(wn, uDir / max(agree, .01)) * .5 + .5; near *= mix(1., .35 + wrap * wrap * 1.9, agree);
        float edge = pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.);
        totalEmissiveRadiance += diffuseColor.rgb * near * 1.35 / (1. + max(near.r, max(near.g, near.b)) * .75) + edge * (min(uSide, vec3(.4)) * .1 + vec3(.012, .02, .03));`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= 0.; reflectedLight.indirectSpecular *= .35;');
  };
  return m;
}
/** Cloth up close: a faded pattern, a weave and small creases. They fade out with distance, so they never shimmer. */
function woven(m, u) {
  const first = m.onBeforeCompile; m.onBeforeCompile = s => {
    first(s); s.uniforms.uNoise = Person.noise;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 kind; varying vec2 vKind; varying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind = kind; vL = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vKind; varying vec3 vL; uniform sampler2D uNoise;
      float crease(vec3 p) { return texture2D(uNoise, vec2(p.x * 1.3 + p.z * 1.7, p.y * 2.9)).r * .7 + texture2D(uNoise, vec2(p.x * 5.1 - p.z * 4.3, p.y * 7.7)).g * .3; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float blot = texture2D(uNoise, vL.xy * vec2(1.5, 1.1) + vL.z * vec2(1.2, .7)).r, blot2 = texture2D(uNoise, vL.yx * 2.1 + vL.z * 1.9 + .4).r, grainy = texture2D(uNoise, vL.xy * 9. + vL.z * 7.).r;
      diffuseColor.rgb *= mix(1., mix(.58, 1., smoothstep(.44, .5, blot)) * mix(1.32, 1., smoothstep(.36, .42, blot2)), vKind.y * .8) * mix(.8, 1.18, grainy);
      diffuseColor.rgb *= mix(1., .7 + .6 * crease(vL), vKind.y);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vKind.x;')
      .replace('#include <normal_fragment_maps>', `{ float close = clamp(1.3 - length(fwidth(vL)) * 90., 0., 1.); if (close > 0. && vKind.y > .05) { vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition), u1 = cross(b, normal), u2 = cross(normal, a); float e = dot(a, u1), h0 = crease(vL); vec2 dh = vec2(crease(vL + dFdx(vL)) - h0, crease(vL + dFdy(vL)) - h0) * .03 * vKind.y * close; normal = normalize(abs(e) * normal - sign(e) * (dh.x * u1 + dh.y * u2)); } }`);
  };
  return m;
}

export class Person {
  static noise = { value: null }; static all = []; static outside = false; static eye = new T.Vector3();
  /** Dresses everyone for the desert or for indoors. */
  static wear(outside) { Person.outside = outside; for (const q of Person.all) q.dressUp(); }
  dressUp() {
    const way = this.look, key = (Person.outside ? 'out' : 'in') + way, made = geo.dyed[key] ||= Object.fromEntries(Object.entries({ body: geo.body, arms: geo.arms, head: geo.heads[way], thigh: geo.thigh, shin: geo.shin }).map(([k, two]) => [k, two.map(g => dye(g, DRESS[Person.outside ? 'out' : 'in'][way]))]));
    this.pieces.forEach(([m, k]) => { m.two = made[k]; m.geometry = made[k][this.far ? 1 : 0]; }); this.marks.forEach((m, i) => { m.geometry = this.pieces[i][0].two[1]; });
  }
  constructor(scene, gunGeo, gunMat) {
    const two = make => [make(1.3), lighter(make(2), .024)]; geo ||= { body: two(body), arms: two(arms), heads: heads.map(h => two(f => join(h(f)).translate(0, -1.5, 0))), thigh: two(thigh), shin: two(shin), dyed: {}, guns: new Map() };
    this.look = Person.all.length % 3; Person.all.push(this); this.pieces = []; this.far = false; this.phase = Math.random() * 9; this.ready = 1; this.raise = 1; this.kick = 0;
    this.u = { uTop: { value: new T.Color() }, uSide: { value: new T.Color() }, uDir: { value: new T.Vector3() }, uHurt: { value: 0 } };
    this.paint = { value: 0 };
    const m = woven(lit(new T.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: 0 }), this.u)), piece = (k, on) => { const e = new T.Mesh(geo.thigh[0], m); this.pieces.push([e, k]); on.add(e); return e; };
    this.root = new T.Group(); this.tilt = new T.Group(); this.root.add(this.tilt); scene.add(this.root);
    this.torso = new T.Group(); this.tilt.add(this.torso); piece('body', this.torso); this.arms = new T.Group(); this.arms.position.y = 1.4; this.torso.add(this.arms); piece('arms', this.arms); this.head = new T.Group(); this.head.position.y = 1.5; this.torso.add(this.head); piece('head', this.head);
    const gm = lit(gunMat.clone(), this.u); gm.onBeforeCompile = this.gunPatch(gm.onBeforeCompile, gunMat.onBeforeCompile);
    const gun = new T.Mesh(gunGeo, gm); this.hold(gun, gunGeo); gun.position.set(.085, .04, -.37); this.arms.add(gun); this.gun = gun;
    this.legs = [-1, 1].map(s => {
      const hip = new T.Group(), knee = new T.Group(); hip.position.set(s * .092, .87, .01); knee.position.y = -.42;
      hip.add(knee); piece('thigh', hip); piece('shin', knee); this.tilt.add(hip); return { hip, knee };
    });
    this.blob = new T.Mesh(new T.PlaneGeometry(1.15, 1.15), Person.shadow()); this.blob.rotation.x = -Math.PI / 2; this.blob.renderOrder = 1; scene.add(this.blob);
    // The same shapes again, flat amber and drawn over everything, for when walls stop mattering.
    Person.mark ||= new T.MeshBasicMaterial({ color: 0xffa02a, transparent: true, opacity: .42, depthTest: false, depthWrite: false, fog: false, toneMapped: false }); this.marks = this.pieces.map(([e]) => { const k = new T.Mesh(e.geometry, Person.mark); k.visible = false; k.renderOrder = 8; e.parent.add(k); return k; }); this.dressUp();
    this.p = new T.Vector3(); this.v = 0; this.vf = 0; this.pitch = 0; this.crouch = 0; this.walked = 0; this.dead = 0; this.yaw = 0; this.flinch = 0; this.flash = 0;
  }
  gunPatch(a, b) { return s => { b(s); s.uniforms.uPaint = this.paint; a(s); }; }
  /** Live shadows from the sun, in the full look. */
  shades(on) { this.live = on; this.root.traverse(m => { if (m.isMesh) { m.castShadow = on && m.material !== Person.mark; m.receiveShadow = m.material !== Person.mark; } }); }
  static shadow() {
    if (this._s) return this._s;
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31);
    g.addColorStop(0, 'rgba(0,0,0,.8)'); g.addColorStop(.45, 'rgba(0,0,0,.42)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return this._s = new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false });
  }
  reset(x, y, z, hp) { this.p.set(x, y, z); this.hp = this.max = hp; this.dead = 0; this.v = 0; this.flinch = 0; this.first = 0; this.root.visible = this.blob.visible = true; this.tilt.rotation.set(0, 0, 0); this.tilt.position.set(0, 0, 0); this.hits = 0; this.kick = 0; this.crouch = 0; this.pitch = 0; this.vf = 0; this.arms.rotation.set(0, 0, 0); this.head.rotation.set(0, 0, 0); this.mind = null; this.ready = this.raise = 1; }
  seen(on) { if (this.isSeen !== on) { this.isSeen = on; this.marks.forEach(k => { k.visible = on; }); } }
  /** Local space (feet at 0) to the world. */
  at(x, y, z) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw); return [this.p.x + x * c + z * s, this.p.y + y, this.p.z - x * s + z * c]; }
  /** Nearest hit: { t, zone } or null. The head is checked with the rest, so a raised arm can still stop a bullet. */
  ray(o, d) {
    if (this.dead) return null;
    let best = null; const c = this.crouch || 0;
    const T1 = (zone, a, b, r) => { const t = rayCapsule(o, d, this.at(...a), this.at(...b), r); if (t !== null && (!best || t < best.t)) best = { t, zone }; };
    T1('head', [0, 1.6 - c, -.012], [0, 1.68 - c, .004], .115);
    T1('body', [0, 1.0 - c, .01], [0, 1.36 - c, .015], .2);
    for (const s of [-1, 1]) { T1('body', [s * .2, 1.4 - c, .02], [s * (s > 0 ? .285 : .17), 1.21 - c, s > 0 ? -.12 : -.22], .062); T1('legs', [s * .092, .84 - c, .01], [s * .1, .1, 0], .1); }
    return best;
  }
  hit(dir, zone) { this.flinch = 1; this.flinchSide = zone === 'legs' ? .4 : 1; this.push = dir; this.first ||= performance.now(); this.hits++; }
  kill(dir) { this.seen(false); this.dead = 1e-6; this.fallDir = Math.atan2(dir.x, dir.z) - this.yaw; this.fallV = 1.1 + Math.random() * .6; this.fall = .05; this.landed = false; }
  /** Puts a gun in their hands, with a light copy for far away. */
  hold(gun, g) { if (!geo.guns.has(g)) geo.guns.set(g, [lighter(g, .0035), lighter(g, .013)]); gun.two = geo.guns.get(g); gun.whole = g; gun.geometry = gun.two[this.far ? 1 : 0]; }
  /** One round fired: the shoulder takes the knock. */
  shot() { this.kick = Math.min(1.4, this.kick + .7); }
  update(dt, probes) {
    // Far away, a much simpler version stands in.
    const gap = this.root.position.distanceTo(Person.eye), far = this.far ? gap > 6 : gap > 7; if (far !== this.far) { this.far = far; for (const [m] of this.pieces) m.geometry = m.two[far ? 1 : 0]; this.gun.geometry = this.gun.two[far ? 1 : 0]; }
    if (this.dead) {
      this.dead += dt;
      // A stiff fall in the bullet's direction, a small bounce, knees giving way as it goes.
      this.fallV += (this.landed ? 0 : 6.2 * Math.sin(Math.max(.12, this.fall))) * dt; this.fall += this.fallV * dt;
      if (this.fall > 1.5) { this.fall = 1.5; if (!this.landed) { this.landed = true; this.onLand?.(this); } this.fallV = 0; }
      const f = this.fall, a = this.fallDir;
      this.tilt.rotation.set(Math.cos(a) * f, 0, -Math.sin(a) * f, 'XYZ'); this.tilt.position.y = Math.sin(f) * .13;
      const k = Math.min(1, this.dead * 3.2); this.legs[0].hip.rotation.x = .5 * k; this.legs[0].knee.rotation.x = -1.05 * k; this.legs[1].hip.rotation.x = .16 * k; this.legs[1].knee.rotation.x = -.35 * k;
      this.torso.rotation.set(-.12 * k, .25 * k, 0); this.arms.rotation.x = .7 * k; this.arms.rotation.z = .2 * k; this.head.rotation.set(-.5 * k, .5 * k, .2 * k);
      if (this.dead > 2.2) this.root.visible = this.blob.visible = false;
    } else {
      const both = Math.hypot(this.v, this.vf); this.walked += both * dt; this.flinch = Math.max(0, this.flinch - dt * 5);
      const s = Math.min(1, Math.abs(this.v) / 2.6), w = this.walked * 2.6, side = Math.sign(this.v);
      this.legs.forEach((l, i) => { const q = w + i * Math.PI; l.hip.rotation.z = Math.sin(q) * .34 * s * side; l.hip.rotation.x = Math.max(0, Math.cos(q)) * .34 * s; l.knee.rotation.x = -Math.max(0, Math.cos(q)) * .75 * s - .05; });
      // Running forwards or back swings the legs the other way, and crouching folds them.
      const f1 = Math.max(-1, Math.min(1, this.vf / 3)), low = this.crouch / .5; if (this.vf || low) this.legs.forEach((l, i) => { const q = w + i * Math.PI; l.hip.rotation.x += Math.sin(q) * .62 * f1 * (1 - low * .5) + low * 1.12; l.knee.rotation.x -= Math.max(0, Math.cos(q) * Math.sign(f1)) * 1.05 * Math.abs(f1) + low * 2.1; });
      this.tilt.position.y = Math.abs(Math.sin(w)) * .022 * s - this.crouch; this.tilt.rotation.z = -this.v * .018;
      const f = this.flinch * (this.flinchSide || 1), run = Math.min(1, both / 3.2), t = (this.time = (this.time || this.phase) + dt), breath = Math.sin(t * 1.7); this.kick *= Math.exp(-dt * 16); this.raise += (this.ready * (1 - Math.max(0, run - .75) * 1.6) - this.raise) * (1 - Math.exp(-dt * 7)); const slack = 1 - this.raise;
      this.torso.rotation.set(f * .09 + this.pitch * .1 - Math.max(0, this.vf) * .035 - low * .22, Math.sin(w) * .07 * s + Math.sin(w) * .06 * Math.abs(f1) + f * .16, -this.v * .012); this.torso.position.y = breath * .0025;
      // The gun comes up to the shoulder to shoot, and hangs low across the chest to walk or run.
      this.arms.rotation.set(this.pitch * .85 + low * .2 - slack * .62 + this.kick * .035 + breath * .006 + Math.sin(w * 2) * .025 * run, slack * .42 + Math.sin(w) * .05 * run, slack * .1); this.arms.position.z = this.kick * .018; this.arms.position.y = 1.4 - slack * .03;
      this.head.rotation.set(this.pitch * .6 + low * .2 - this.raise * .07 - f * .2, (this.raise * -.05) + slack * Math.sin(t * .8) * .35, -this.raise * .09);
    }
    this.root.position.copy(this.p); this.root.rotation.y = this.yaw; 
    // Indoors the soft patch of shade leans away from the lamps. Out in the sun the real shadow does most of it.
    const d = this.u.uDir.value; lampAt(this.p.x, this.p.y + 1.1, this.p.z, d, Person.tone ||= new T.Color()); const sun = Person.sunny, l = sun && this.live ? 0 : Math.min(1.1, Math.hypot(d.x, d.z) / Math.max(.3, d.y)), a = Math.atan2(d.x, d.z), w = sun && this.live ? .62 : 1; this.blob.position.set(this.p.x - Math.sin(a) * l * .42, this.p.y + .012, this.p.z - Math.cos(a) * l * .42); this.blob.rotation.z = a; this.blob.scale.set(w, w + l * .75, 1); if (sun) d.multiplyScalar(.15);
    lightAt(probes, this.p.x, this.p.z, this.u.uTop.value, this.u.uSide.value); const n = Person.night || 0; if (n) { this.u.uTop.value.lerp(NIGHT, n); this.u.uSide.value.lerp(NIGHT, n); }
  }
}
