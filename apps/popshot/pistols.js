// The two pistols. Same space and the same shape of description as guns.js: the bore is at y = 0, forwards is -z, in metres, trigger near z = -.094.
// The slide is the part called `bolt`: it runs back with every shot and stays back when the magazine is empty. Both hands go round the grip.
import * as T from './vendor/three.js';
import { plate, tube, box, run, at, screw, cap, tint, steel, worn, black, rubber, brass, copper, tan, pistol, rows, LASER } from './gun.js';
import { can, reflex } from './guns.js';

const poly = g => tint(g, 'poly', 0, .62, .35), satin = g => tint(g, 'bright', .95, .3, .3), join = p => T.mergeGeometries(p);
const dot = (p, x, y, z, r = .0011) => { const g = new T.CircleGeometry(r, 12); p.push(tint(at(g, x, y, z), 'paint', 0, .4)); };
const trigger = p => p.push(worn(plate([[-.098, -.018], [-.09, -.018], [-.0905, -.028], [-.0945, -.038], [-.1025, -.047], [-.1062, -.0455], [-.1, -.036], [-.0985, -.027]], .0075, .0016)));
const guard = (p, m, w = .012) => p.push(m(plate([[-.062, -.02], [-.142, -.02], [-.142, -.026], [-.131, -.034], [-.127, -.056], [-.12, -.0615], [-.074, -.0605], [-.064, -.053]], w, .002, 0, [[[-.07, -.024], [-.07, -.051], [-.077, -.0555], [-.117, -.0565], [-.1215, -.053], [-.1255, -.03], [-.122, -.024]]])));
/** A square back notch and a front post, each with white dots. */
function notch(p, y, top, zb, zf, m = black) {
  p.push(m(run([[-.0105, y], [.0105, y], [.0095, top], [.0024, top], [.0024, top - .0052], [-.0024, top - .0052], [-.0024, top], [-.0095, top]], zb, zb - .01, .0006))); for (const s of [-1, 1]) dot(p, s * .006, top - .0028, zb + .0004);
  p.push(m(plate([[zf + .005, y - .001], [zf - .005, y - .001], [zf - .003, top - .0004], [zf + .003, top - .0004]], .0034, .0004))); dot(p, 0, top - .0026, zf + .0054);
}
/** The laser under the barrel, a wire stock, and three spare rounds on the side. */
function extras(id, x, tip) {
  const [y, z, h] = LASER[id], l = [], w = .024, top = y + h; l.push(black(plate([[z + .024, y + .002], [z - .024, y], [z - .028, y + h * .25], [z - .028, top - .001], [z + .024, top - .001]], w, .002)), black(box(w * .7, .006, .04, 0, top, z)));
  l.push(black(tube(h * .3, h * .32, z - .024, z - .0325, y + h * .58, -.0055, 20)), worn(tube(h * .2, h * .2, z - .032, z - .0328, y + h * .58, -.0055, 18)), black(tube(h * .2, h * .22, z - .024, z - .03, y + h * .58, .0066, 16))); for (const s of [-1, 1]) { screw(l, s * w / 2, y + h * .5, z + .012, .0026); for (let i = 0; i < 4; i++) l.push(rubber(box(.0012, h * .5, .0022, s * w / 2, y + h * .5, z - .012 + i * .0046))); }
  const k = [], wire = pts => { for (const s of [-1, 1]) k.push(steel(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(([a, b]) => new T.Vector3(s * .0095, a, b)), false, 'catmullrom', .25), 36, .0026, 8))); }; wire([[-.03, -.004], [-.036, .03], [-.04, .1], [-.044, .17], [-.06, .182], [-.125, .182], [-.135, .17], [-.12, .08], [-.112, -.004], [-.108, -.03]]);
  k.push(rubber(plate([[.177, -.05], [.19, -.052], [.193, -.09], [.19, -.132], [.177, -.134]], .03, .004)), black(box(.027, .012, .016, 0, -.033, .002)), black(box(.026, .014, .012, 0, -.11, -.018)));
  const a = [], r = id === 'deagle' ? .0062 : .005; a.push(rubber(box(.0016, .02, 3 * (r * 2 + .0026) + .006, -x - .0008, -.016, -.136))); for (let i = 0; i < 3; i++) { const q = -.136 + (i - 1) * (r * 2 + .0026), up = g => { g.rotateX(Math.PI / 2); return at(g, -x - .0012 - r, -.016, q); }; a.push(brass(up(tube(r, r, .013, -.008, 0, 0, 16))), brass(up(tube(r * 1.07, r * 1.07, .0145, .0125, 0, 0, 16))), tip(up(tube(r * .92, r * .3, -.008, -.0165, 0, 0, 14))), rubber(at(new T.BoxGeometry(r * 2.3, .009, r * 2.2), -x - .0012 - r, -.0165, q))); }
  return { laser: join(l), stock: join(k), ammo: join(a) };
}
/** The magazine, leaning with the grip. `low`: how far down it reaches. */
function clip(low, w, foot, m, holes) {
  const lean = y => (-.018 - y) * .125, p = [m(plate([[-.067 + lean(-.03), -.03], [-.033 + lean(-.03), -.03], [-.033 + lean(low), low], [-.067 + lean(low), low]], w, .002))]; p.push(foot(plate([[-.072 + lean(low), low + .001], [-.026 + lean(low), low + .001], [-.025 + lean(low), low - .007], [-.071 + lean(low), low - .009]], w + .0075, .002)));
  for (const s of [-1, 1]) for (let i = 0; i < holes; i++) { const y = -.045 - i * .0105, g = new T.CircleGeometry(.0017, 10); g.rotateY(s * Math.PI / 2); p.push(brass(at(g, s * (w / 2 + .0002), y, -.041 + lean(y)))); }
  p.push(brass(tube(.0046, .0046, -.036, -.053, -.0265)), copper(tube(.0044, .0015, -.053, -.064, -.0265))); return join(p);
}
/** Out, down to the belt and back. With nothing left, the left hand then comes over the top and lets the slide go. */
const change = empty => rows([
  [0, [0, 0, 0, 0], [0, 0, 0], [0, 0, 0, 0]], [.12, [-.03, -.05, .03, .3], [0, 0, 0], [.004, .012, .2, .1]], [.2, [-.05, -.14, .05, .4], [-.03, .004, 0], [.008, .016, .3, .16]], [.27, [-.06, -.3, .1, .5], [-.16, .02, .05], [.004, .006, .22, .08]], [.35, [-.06, -.4, .1, .5], [-.4, .06, .2], [0, .008, .22, .1]],
  [.44, [-.06, -.4, .1, .5], [-.36, .06, .2], [.002, .012, .28, .14]], [.53, [-.05, -.24, .07, .4], [-.14, .018, .05], [.006, .016, .32, .17]], [.59, [-.05, -.14, .05, .4], [-.045, .006, 0], [.008, .02, .32, .18]], [.63, [-.05, -.1, .05, .4], [0, 0, 0], [.008, .038, .36, .22]], [.68, [-.05, -.1, .05, .4], [0, 0, 0], [.006, .02, .28, .13]],
  ...(empty ? [[.76, [.02, .1, .03, -.1], [0, 0, 0], [.006, .004, .2, .02]], [.81, [.032, .088, .012, -.1], [0, 0, 0], [.006, .002, .2, .0]], [.86, [.03, .1, .075, -.1], [0, 0, 0], [.004, .01, .16, .05]], [1, [0, 0, 0, 0], [0, 0, 0], [0, 0, 0, 0]]] : [[.8, [-.02, -.02, .02, .2], [0, 0, 0], [.003, .01, .14, .05]], [1, [0, 0, 0, 0], [0, 0, 0], [0, 0, 0, 0]]]),
]);
const SHARED = { cup: true, left: [0, 0, 0], holdAt: [0, -.05, -.145], show: [-.02, .06, .03, .26, -.3, .2], boltAt: [0, 0, 0], empty: true, keys: change(false), keysEmpty: change(true), hold: [.17, .7], gone: [.34, .42], on: [[.16, 'out'], [.62, 'in', 'full']], onEmpty: [[.16, 'out'], [.62, 'in', 'full'], [.83, 'slide', 'chamber']] };

/* ---------- Glock 17 ---------- */
const g17 = {
  ...SHARED, id: 'g17', hip: [.07, -.092, -.35], ends: [-.168, -.19], tips: [.004, .125], sightY: [.0238, .0455], relief: [-.3, -.28], boltThrow: .038, lens: { w: .028, h: .024, z: -.081 }, time: [1.45, 1.75],
  marks: { x: -.0107, y: -.0155, z: -.14, w: .036, h: .0085, text: ['AUSTRIA  PSL 318'] },
  base() {
    const p = []; p.push(poly(plate([[.012, -.0105], [.014, -.019], [-.004, -.024], [-.07, -.023], [-.158, -.023], [-.161, -.0105]], .0225, .0022)));
    // A notched rail under the front, metal rails for the slide, pins and the slide catch
    for (let i = 0; i < 2; i++) p.push(rubber(box(.02, .003, .0042, 0, -.0235, -.147 + i * .009 - .003))); for (const s of [-1, 1]) { p.push(steel(box(.002, .0016, .1, s * .0112, -.0098, -.06))); for (const [y, z] of [[-.0165, -.083], [-.0155, -.108]]) screw(p, s * .0112, y, z, .0018); }
    p.push(worn(plate([[-.062, -.014], [-.092, -.0135], [-.094, -.0105], [-.062, -.0105]], .0022, .0007, -.0122)), black(box(.0024, .006, .007, -.0122, -.026, -.078)));
    guard(p, poly); trigger(p); pistol(p, poly); p.push(poly(plate([[.016, -.018], [-.006, -.0185], [-.03, -.019], [-.028, -.034], [-.012, -.026], [.014, -.0245]], .024, .003))); return join(p);
  },
  /** Plain: two smooth side panels. Fitted: a tan sleeve, stippled all over, with a wider mouth for the magazine. */
  grip(b) {
    const p = []; if (!b) { for (const s of [-1, 1]) p.push(poly(plate([[-.058, -.03], [-.034, -.03], [-.024, -.108], [-.046, -.108]], .0016, .0006, s * .0172))); return join(p); }
    p.push(tan(plate([[-.066, -.034], [-.03, -.032], [-.021, -.062], [-.0115, -.113], [-.05, -.1165], [-.057, -.1], [-.063, -.07]], .0365, .006))); for (const s of [-1, 1]) for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) { const g = new T.SphereGeometry(.0013, 5, 4); g.scale(.6, 1, 1); p.push(tan(at(g, s * .0182, -.044 - i * .0082, -.054 + j * .0058 + i * .0011))); } p.push(tan(plate([[-.061, -.11], [-.008, -.11], [-.004, -.1215], [-.062, -.1215]], .0385, .004))); return join(p);
  },
  barrel(b) { const L = b ? -.19 : -.168, p = [steel(tube(.0068, .0068, -.05, L, 0, 0, 26)), worn(box(.0165, .013, .034, 0, .0035, -.078))]; if (b) for (let i = 0; i < 6; i++) p.push(worn(tube(.0074, .0074, -.172 - i * .0026, -.1733 - i * .0026, 0, 0, 24))); return join(p); },
  muzzle(b) { if (b) return can(.0155, .125); const r = new T.RingGeometry(.0044, .0068, 24), h = new T.CircleGeometry(.0045, 20); r.rotateY(Math.PI); h.rotateY(Math.PI); return join([worn(tube(.0068, .0062, .003, -.0015, 0, 0, 26)), worn(at(r, 0, 0, -.0017)), rubber(at(h, 0, 0, -.0016))]); },
  mag: b => b ? clip(-.19, .021, black, black, 12) : clip(-.1205, .021, poly, black, 6),
  sight(b) { if (!b) return join([black(box(.006, .002, .006, 0, -.012, -.05))]); const p = reflex(.0455, .0285, -.072); p.push(black(box(.0285, .0045, .046, 0, .0262, -.066)), black(plate([[-.046, .028], [-.09, .028], [-.088, -.004], [-.082, -.02], [-.056, -.02], [-.05, -.004]], .0036, .001, -.0158))); for (const z of [-.06, -.076]) screw(p, -.0177, -.014, z, .0028); return join(p); },
  bolt() {
    const p = [], s0 = [[-.0112, -.0095], [.0112, -.0095], [.0128, -.0075], [.0128, .0125], [.0095, .0165], [-.0095, .0165], [-.0128, .0125], [-.0128, -.0075]]; p.push(black(run(s0, .012, -.164, .0012)));
    for (const s of [-1, 1]) { for (let i = 0; i < 7; i++) p.push(rubber(box(.0012, .019, .0016, s * .0127, .0025, .006 - i * .0044))); p.push(black(plate([[-.1, -.007], [-.158, -.007], [-.158, .009], [-.104, .0125]], .0012, .0005, s * .0128))); }
    p.push(worn(box(.0022, .0105, .034, .0122, .0078, -.078)), worn(box(.014, .0022, .034, .003, .0158, -.078)), steel(box(.0016, .0034, .03, .0132, .0015, -.05)), black(tube(.0058, .0058, -.16, -.1648, -.0045, 0, 20))); { const g = new T.CircleGeometry(.0078, 24); g.rotateY(Math.PI); p.push(rubber(at(g, 0, .0005, -.1643))); }
    notch(p, .0162, .0246, .007, -.155); return join(p);
  },
  more: () => extras('g17', .0113, copper),
};

/* ---------- Desert Eagle ---------- */
const deagle = {
  ...SHARED, id: 'deagle', hip: [.074, -.1, -.36], ends: [-.206, -.262], tips: [.004, .058], sightY: [.0325, .051], relief: [-.31, -.29], boltThrow: .044, lens: { w: .028, h: .024, z: -.141 }, time: [1.75, 2.1],
  marks: { x: -.0136, y: -.001, z: -.172, w: .05, h: .009, text: ['DESERT EAGLE  .44 MAGNUM'] },
  base() {
    const p = []; p.push(satin(plate([[.018, -.0125], [.022, -.021], [.0, -.027], [-.07, -.026], [-.196, -.026], [-.202, -.021], [-.202, -.0125]], .0285, .0028)));
    for (const s of [-1, 1]) { p.push(steel(plate([[-.11, -.0235], [-.196, -.0235], [-.196, -.0155], [-.116, -.0155]], .0012, .0005, s * .0143))); for (const [y, z] of [[-.0195, -.02], [-.0185, -.078], [-.02, -.1]]) screw(p, s * .0143, y, z, .0026); p.push(worn(plate([[.01, -.0075], [-.012, -.005], [-.014, .001], [-.008, .0025], [.012, -.001]], .003, .001, s * .0168))); }
    p.push(worn(plate([[-.062, -.0185], [-.1, -.018], [-.102, -.0125], [-.062, -.0125]], .003, .0009, -.0155)), worn(plate([[.02, .004], [.034, .016], [.038, .013], [.032, .001], [.026, -.012], [.016, -.012]], .008, .0016)));
    guard(p, satin, .0145); trigger(p); p.push(steel(plate([[-.077, -.02], [-.026, -.02], [-.018, -.06], [-.008, -.116], [-.054, -.119], [-.06, -.1], [-.068, -.06]], .029, .004)), satin(plate([[.022, -.019], [-.006, -.02], [-.03, -.021], [-.026, -.036], [-.01, -.03], [.02, -.0255]], .026, .003))); return join(p);
  },
  grip(b) {
    const p = [], m = b ? rubber : g => tint(g, 'walnut', -1, .4); for (const s of [-1, 1]) p.push(m(plate([[-.073, -.03], [-.029, -.03], [-.021, -.06], [-.01, -.114], [-.052, -.1165], [-.058, -.1], [-.066, -.06]], .006, .0026, s * .0163))), screw(p, s * .0194, -.082, -.041, .0034);
    if (b) { for (let i = 0; i < 4; i++) p.push(rubber(plate([[-.078 + i * .0045, -.044 - i * .0195], [-.0725 + i * .0045, -.049 - i * .0195], [-.066 + i * .0045, -.042 - i * .0195]], .03, .003))); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) p.push(rubber(box(.0014, .002, .03, s * .0197, -.042 - i * .0072, -.048 + i * .0016))); } else p.push(steel(box(.02, .004, .02, 0, -.1, -.034)));
    return join(p);
  },
  barrel(b) {
    const L = b ? -.262 : -.206, s0 = [[-.0138, -.0125], [.0138, -.0125], [.0138, .0065], [.0068, .022], [-.0068, .022], [-.0138, .0065]], p = [satin(run(s0, -.112, L, .0016)), worn(box(.02, .02, .03, 0, .005, -.1))];
    for (let z = -.118; z > L + .004; z -= .0092) p.push(black(box(.0138, .0016, .0044, 0, .0222, z))); for (const s of [-1, 1]) p.push(rubber(plate([[-.124, .0095], [L + .012, .0095], [L + .012, .0135], [-.124, .0135]], .0016, .0002, s * .0112).rotateZ(0)));
    return join(p);
  },
  muzzle(b) {
    const r = new T.RingGeometry(.0058, .0088, 24), h = new T.CircleGeometry(.0059, 20); r.rotateY(Math.PI); h.rotateY(Math.PI); if (!b) return join([worn(at(r, 0, 0, -.0006)), rubber(at(h, 0, 0, -.0005))]);
    const s0 = [[-.0155, -.0135], [.0155, -.0135], [.0155, .0075], [.0078, .0238], [-.0078, .0238], [-.0155, .0075]], p = [black(run(s0, .003, -.012, .0014)), black(run(s0, -.021, -.027, .001)), black(run(s0, -.036, -.042, .001)), black(run(s0, -.05, -.0575, .0014)), black(box(.029, .007, .05, 0, -.0095, -.03)), steel(tube(.0082, .0082, 0, -.055, 0, 0, 20))]; p.push(worn(at(r, 0, 0, -.0578)), rubber(at(h, 0, 0, -.0577))); return join(p);
  },
  mag: b => b ? clip(-.148, .022, black, steel, 8) : clip(-.119, .022, black, steel, 5),
  sight(b) { if (!b) return join([black(box(.006, .002, .006, 0, -.014, -.05))]); const p = reflex(.051, .034, -.132); p.push(black(box(.027, .006, .05, 0, .0315, -.13)), black(box(.022, .008, .044, 0, .0265, -.132))); for (const s of [-1, 1]) for (const z of [-.116, -.148]) screw(p, s * .0135, .0315, z, .003); return join(p); },
  bolt() {
    const p = [], s0 = [[-.0148, -.0118], [.0148, -.0118], [.0152, .0085], [.0085, .0235], [-.0085, .0235], [-.0152, .0085]]; p.push(satin(run(s0, .02, -.082, .0018)), satin(run([[-.0152, -.0118], [-.0135, -.0118], [-.0135, .0055], [-.0152, .0055]], -.08, -.118, .0006)), satin(run([[.0135, -.0118], [.0152, -.0118], [.0152, .0], [.0135, .0]], -.08, -.118, .0006)));
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) p.push(black(box(.0012, .0165, .0017, s * .0152, -.0025, .013 - i * .0042))); p.push(worn(box(.018, .016, .01, 0, .004, -.0865)), steel(box(.0016, .0042, .026, .0155, .0025, -.06)));
    notch(p, .0232, .0332, .014, -.072); return join(p);
  },
  more: () => extras('deagle', .0144, copper),
};
export const PISTOLS = { g17, deagle };
