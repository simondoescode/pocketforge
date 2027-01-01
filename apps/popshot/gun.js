// The L85A2 and the hands that hold it, all built from shapes. Gun space: the bore is at y = 0, forwards is -z, in metres.
import * as T from './vendor/three.js';
import { solid } from './solid.js';

export const SIGHT_Y = .098, MUZZLE = -.5;
const S = (pts, holes = []) => { const s = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))); s.holes = holes.map(h => new T.Shape(h.map(p => new T.Vector2(p[0], p[1])))); return s; };

/** A side profile [[z, y]...] pressed out to a width, with rounded edges. */
export function plate(pts, width, bevel = .003, x = 0, holes) {
  const g = new T.ExtrudeGeometry(S(pts, holes), { depth: width - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 6 });
  g.translate(0, 0, -(width - bevel * 2) / 2); g.rotateY(-Math.PI / 2); g.scale(1, 1, 1);
  g.translate(x, 0, 0);
  return g;
}
export const tube = (r0, r1, z0, z1, y = 0, x = 0, seg = 20) => { const g = new T.CylinderGeometry(r1, r0, Math.abs(z0 - z1), seg); g.rotateX(-Math.PI / 2); g.translate(x, y, (z0 + z1) / 2); return g; };
export const box = (w, h, d, x, y, z, rx = 0) => { const g = plate([[-d / 2, -h / 2], [d / 2, -h / 2], [d / 2, h / 2], [-d / 2, h / 2]], w, Math.min(w, h, d) * .16); if (rx) g.rotateX(rx); g.translate(x, y, z); return g; };
export const pin = (r, w, y, z) => { const g = new T.CylinderGeometry(r, r, w, 12); g.rotateZ(Math.PI / 2); g.translate(0, y, z); return g; };

const TONES = { steel: [.15, .157, .165], worn: [.26, .26, .265], black: [.05, .052, .056], green: [.075, .088, .052], rubber: [.03, .03, .032], brass: [.62, .42, .16], bronze: [.23, .172, .115], tan: [.3, .235, .155], copper: [.5, .2, .1], paint: [.55, .54, .5], alu: [.068, .073, .08], poly: [.031, .033, .037], clay: [.2, .165, .115], blued: [.075, .082, .1], walnut: [.105, .04, .017], beech: [.15, .062, .026], red: [.42, .035, .03], straw: [.46, .31, .15], bright: [.5, .5, .5], lens: [.1, .2, .32] };
/** wear: how much the paint has rubbed off the edges. */
export function tint(g, tone, metal, rough, wear = 0) {
  const n = g.attributes.position.count, c = new Float32Array(n * 3), m = new Float32Array(n * 3), t = TONES[tone], p = g.attributes.position, nn = g.attributes.normal;
  if (!g.index) { const a = new Uint32Array(n); for (let i = 0; i < n; i++) a[i] = i; g.setIndex(new T.BufferAttribute(a, 1)); }
  const uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const ax = Math.abs(nn.getX(i)), ay = Math.abs(nn.getY(i)), az = Math.abs(nn.getZ(i)); c.set(t, i * 3);
    m[i * 3] = metal; m[i * 3 + 1] = rough; m[i * 3 + 2] = Math.max(ax, ay, az) < .97 ? wear : 0;
    uv[i * 2] = p.getZ(i) * 7; uv[i * 2 + 1] = (ax > ay ? p.getY(i) : p.getX(i)) * 7;
  }
  // Only thin strips are edges: a broad sloping face keeps its paint.
  if (wear) { const ix = g.index.array, thin = new Uint8Array(n), P = i => [p.getX(i), p.getY(i), p.getZ(i)]; for (let i = 0; i < ix.length; i += 3) { const [a, b, d] = [P(ix[i]), P(ix[i + 1]), P(ix[i + 2])], L = Math.max(Math.hypot(...a.map((v, k) => v - b[k])), Math.hypot(...b.map((v, k) => v - d[k])), Math.hypot(...d.map((v, k) => v - a[k]))), u = b.map((v, k) => v - a[k]), w = d.map((v, k) => v - a[k]), area = Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]); if (area / (L || 1) < .0042) thin[ix[i]] = thin[ix[i + 1]] = thin[ix[i + 2]] = 1; } for (let i = 0; i < n; i++) if (!thin[i]) m[i * 3 + 2] = 0; }
  g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('mrw', new T.BufferAttribute(m, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  return g;
}
export const steel = g => tint(g, 'steel', .85, .4, 1), worn = g => tint(g, 'worn', .95, .28), black = g => tint(g, 'black', .5, .5, .5), green = g => tint(g, 'green', 0, .6, .4), rubber = g => tint(g, 'rubber', 0, .9), brass = g => tint(g, 'brass', 1, .26), bronze = g => tint(g, 'bronze', .45, .46, .6), tan = g => tint(g, 'tan', 0, .58, .45), copper = g => tint(g, 'copper', 1, .3), red = g => tint(g, 'red', 0, .45), sand = tan;

/** A cross-section [[x, y]...] run from z0 to z1. */
export function run(pts, z0, z1, bevel = .0008, holes) { const g = new T.ExtrudeGeometry(S(pts, holes), { depth: Math.abs(z1 - z0) - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: 6 }); g.translate(0, 0, Math.min(z0, z1) + bevel); return g; }
export const at = (g, x, y, z, ry = 0) => { if (ry) g.rotateY(ry); g.translate(x, y, z); return g; };
export const round = (w, h, r, n = 5) => { const o = []; for (const [sx, sy, a] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= n; i++) { const q = (a + i / n) * Math.PI / 2; o.push([sx * (w / 2 - r) + Math.cos(q) * r, sy * (h / 2 - r) + Math.sin(q) * r]); } return o; };
/** A mounting rail: a dovetail with square-cut slots, the way real ones are machined. */
export function rail(out, z0, z1, y, face = 0, x = 0, mat = black) {
  const pitch = .01, turn = g => { if (face) g.rotateZ(face); g.translate(x, y, 0); return g; }, cross = [[-.0078, 0], [.0078, 0], [.0078, .0022], [.0106, .005], [.0088, .0074], [-.0088, .0074], [-.0106, .005], [-.0078, .0022]];
  out.push(mat(turn(run([[-.0076, -.001], [.0076, -.001], [.0076, .0042], [-.0076, .0042]], z0, z1, .0003))));
  for (let z = z1; z < z0 - .004; z += pitch) out.push(mat(turn(run(cross, z, z + .0052, .0005))));
}
/** A socket-head screw set into a side. */
export function screw(out, x, y, z, r = .0034) { const s = Math.sign(x) || 1, g = new T.CylinderGeometry(r, r * 1.06, .0016, 14); g.rotateZ(-s * Math.PI / 2); g.translate(x, y, z); out.push(worn(g)); const h = new T.CylinderGeometry(r * .52, r * .52, .0006, 6); h.rotateZ(Math.PI / 2); h.translate(x + s * .0009, y, z); out.push(rubber(h)); }
export const cap = (r, d, x, y, z, n = 18) => { const g = new T.CylinderGeometry(r, r, d, n); g.translate(x, y, z); return g; };

/** A pistol grip with panels of fine points and a finger swell. */
export function pistol(p, m) {
  p.push(m(plate([[-.075, -.018], [-.028, -.018], [-.02, -.06], [-.011, -.112], [-.018, -.122], [-.052, -.121], [-.056, -.108], [-.062, -.096], [-.058, -.082], [-.066, -.06], [-.064, -.045]], .033, .008)));
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { const g = new T.CylinderGeometry(.0003, .0022, .0014, 4); g.rotateZ(-s * Math.PI / 2); p.push(m(at(g, s * .0169, -.042 - i * .0078, -.054 + j * .0072 + i * .0014))); }
  p.push(black(plate([[-.05, -.1205], [-.02, -.1205], [-.021, -.1245], [-.049, -.1245]], .028, .001)));
}
/** What never changes: the pressed-steel body, butt, grip and trigger. */
function base() {
  const p = [];
  p.push(steel(plate([[.268, -.05], [.268, .024], [.262, .03], [.1, .034], [-.15, .034], [-.15, -.018], [-.02, -.026], [.05, -.03], [.05, -.05], [.056, -.054], [.16, -.054], [.19, -.046]], .044, .005)));
  // Raised pressings and grooves along both sides, a folded seam, and the welds where plates meet
  for (const s of [-1, 1]) {
    p.push(steel(plate([[.24, -.03], [.24, .004], [.232, .012], [.175, .012], [.168, .004], [.168, -.03], [.176, -.037], [.232, -.037]], .0034, .0012, s * .0222)));
    p.push(steel(plate([[.044, -.012], [.044, .01], [.038, .016], [-.128, .016], [-.136, .009], [-.136, -.006], [-.128, -.012]], .003, .0012, s * .0221)));
    p.push(black(plate([[.255, .0195], [.255, .0212], [-.145, .0212], [-.145, .0195]], .001, 0, s * .0223)));
    for (let i = 0; i < 9; i++) { const g = new T.SphereGeometry(.0021, 7, 5); g.scale(.5, 1, 1.5); p.push(steel(at(g, s * .0221, -.047, .062 + i * .011))); }
    for (const [y, z] of [[.004, .252], [.002, .05], [.002, -.142]]) { p.push(steel(at((() => { const g = new T.CylinderGeometry(.0062, .0062, .0014, 18); g.rotateZ(Math.PI / 2); return g; })(), s * .0226, y, z))); screw(p, s * .0238, y, z, .0036); }
  }
  p.push(steel(plate([[.255, .026], [.255, .04], [.25, .044], [.07, .047], [-.148, .047], [-.148, .026]], .031, .005)));
  // Magazine housing: flared lip, ribs, release catch
  p.push(steel(plate([[.074, -.09], [.143, -.083], [.143, -.03], [.066, -.03]], .036, .003))); p.push(steel(plate([[.071, -.092], [.146, -.0845], [.146, -.079], [.071, -.0865]], .0395, .0018)));
  for (const y of [-.049, -.0595, -.07]) p.push(steel(box(.0382, .0035, .056, 0, y, .107)));
  for (const s of [-1, 1]) p.push(black(plate([[.078, -.056], [.09, -.056], [.09, -.074], [.084, -.078], [.078, -.074]], .004, .001, s * .0192)));
  // Right side: ejection port with its bolt, spring cover, deflector and cocking slot
  p.push(rubber(box(.0032, .021, .073, .0217, .0075, .125))); p.push(worn(plate([[.158, -.0005], [.158, .015], [.094, .015], [.092, .0135], [.092, .001], [.094, -.0005]], .0016, .0006, .0236)));
  for (let i = 0; i < 4; i++) p.push(steel(box(.001, .012, .0014, .0246, .0072, .112 + i * .0042))); p.push(worn(at((() => { const g = new T.CylinderGeometry(.0026, .0026, .0016, 10); g.rotateZ(Math.PI / 2); return g; })(), .0246, .0074, .148)));
  p.push(steel(plate([[.17, -.006], [.186, -.006], [.186, .02], [.176, .02]], .014, .002, .026))); { const g = new T.CylinderGeometry(.0016, .0016, .072, 8); g.rotateX(Math.PI / 2); p.push(worn(at(g, .0236, -.0045, .125))); }
  p.push(rubber(box(.0022, .0062, .152, .0222, .028, .06)));
  { const h = new T.LatheGeometry([[0, -.0095], [.0045, -.0095], [.0056, -.007], [.0044, -.001], [.0046, .004], [.0064, .0082], [.0056, .0098], [0, .0098]].map(q => new T.Vector2(...q)), 18); h.rotateZ(-Math.PI / 2); p.push(worn(at(h, .0318, .028, -.004))); }
  // Left side: bolt release with a serrated pad, and the fire selector on its plate
  p.push(steel(plate([[.05, -.034], [.068, -.034], [.068, -.006], [.062, -.002], [.054, -.004]], .005, .0014, -.0244))); for (let i = 0; i < 5; i++) p.push(worn(box(.0014, .0012, .012, -.0272, -.03 + i * .0034, .059)));
  { const g = new T.CylinderGeometry(.0095, .0095, .0022, 22); g.rotateZ(Math.PI / 2); p.push(black(at(g, -.0238, -.013, .186))); const l = plate([[.162, -.0165], [.186, -.0185], [.1905, -.013], [.186, -.0075], [.162, -.0105]], .005, .0014, -.0268); p.push(worn(l)); }
  // Butt: ribbed rubber pad on a steel plate, cleaning-kit latch, sling loop
  p.push(steel(plate([[.262, -.062], [.27, -.062], [.27, .038], [.262, .038]], .041, .001))); p.push(rubber(plate([[.269, -.066], [.284, -.064], [.288, -.02], [.286, .04], [.269, .042]], .04, .006)));
  for (let i = 0; i < 12; i++) p.push(rubber(box(.034, .0026, .004, 0, -.056 + i * .0082, .2858))); screw(p, .0215, -.055, .2662, .0028);
  { const g = new T.TorusGeometry(.0085, .0017, 8, 18); g.rotateY(Math.PI / 2); p.push(worn(at(g, -.0262, -.036, .246))); p.push(steel(box(.005, .01, .012, -.0236, -.036, .246))); }
  pistol(p, green);
  p.push(green(plate([[-.15, -.012], [-.066, -.012], [-.066, -.062], [-.078, -.067], [-.138, -.05], [-.152, -.03]], .018, .003, 0, [[[-.14, -.02], [-.074, -.02], [-.074, -.054], [-.08, -.057], [-.132, -.043]]])));
  p.push(worn(plate([[-.098, -.018], [-.09, -.018], [-.0905, -.028], [-.0945, -.038], [-.1025, -.047], [-.1062, -.0455], [-.1, -.036], [-.0985, -.027]], .0088, .0018))); for (const s of [-1, 1]) screw(p, s * .0098, -.0165, -.094, .0024);
  return T.mergeGeometries(p);
}
function cheek(modern) {
  const p = [], m = modern ? tan : green; p.push(m(plate([[.225, .036], [.226, .05], [.221, .056], [.212, .058], [.09, .058], [.078, .054], [.07, .045], [.07, .036]], .04, .007)));
  for (const s of [-1, 1]) { p.push(rubber(plate([[.21, .041], [.21, .0455], [.09, .0455], [.09, .041]], .0008, 0, s * .0201))); screw(p, s * .0205, .0432, .2, .0026); screw(p, s * .0205, .0432, .1, .0026); }
  if (modern) for (let i = 0; i < 9; i++) p.push(tan(box(.026, .0014, .0045, 0, .0581, .1 + i * .013)));
  return T.mergeGeometries(p);
}
/** Plain: ribbed green plastic. Modern: a slim bronze tube with cut-outs, a full top rail and a laser. */
function guard(modern) {
  const p = [];
  if (!modern) {
    p.push(green(plate([[-.148, -.03], [-.148, .034], [-.16, .039], [-.352, .034], [-.36, .026], [-.36, -.02], [-.35, -.03], [-.24, -.038], [-.17, -.038]], .046, .009)));
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { p.push(green(plate([[-.18 - i * .0205, .009], [-.192 - i * .0205, .009], [-.192 - i * .0205, .025], [-.18 - i * .0205, .025]], .002, .0008, s * .0228))); p.push(rubber(plate([[-.182 - i * .0205, .012], [-.19 - i * .0205, .012], [-.19 - i * .0205, .022], [-.182 - i * .0205, .022]], .0022, 0, s * .0231))); }
    for (let i = 0; i < 11; i++) p.push(green(box(.041, .0028, .005, 0, -.038, -.172 - i * .0128))); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) p.push(green(plate([[-.165, -.022 + i * .006], [-.345, -.02 + i * .005], [-.345, -.018 + i * .005], [-.165, -.02 + i * .006]], .0014, .0004, s * .0233)));
    p.push(steel(box(.04, .055, .006, 0, .003, -.362))); for (const s of [-1, 1]) screw(p, s * .0235, -.008, -.156, .003);
  } else {
    const o = [[-.0165, -.031], [.0165, -.031], [.0232, -.021], [.0232, .02], [.0165, .031], [-.0165, .031], [-.0232, .02], [-.0232, -.021]];
    p.push(bronze(run(o, -.148, -.17, .0016))); p.push(bronze(run(o, -.352, -.368, .0016))); for (const [a, b] of [[-.198, -.207], [-.238, -.247], [-.278, -.287], [-.318, -.327]]) p.push(bronze(run(o, a, b, .001)));
    // Long struts between the windows, with the barrel and gas tube seen through them
    for (const s of [-1, 1]) { for (const y of [-.0205, -.0005, .0195]) p.push(bronze(plate([[-.15, y - .0032], [-.366, y - .0032], [-.366, y + .0032], [-.15, y + .0032]], .0028, .001, s * .0218))); p.push(bronze(at((() => { const g = run([[-.0014, -.0055], [.0014, -.0055], [.0014, .0055], [-.0014, .0055]], -.15, -.366, .0006); g.rotateZ(s * .63); return g; })(), s * .0198, -.0262, 0))); for (const z of [-.159, -.36]) screw(p, s * .0238, .01, z, .003); }
    p.push(bronze(plate([[-.15, -.0315], [-.366, -.0315], [-.366, -.0285], [-.15, -.0285]], .031, .001))); p.push(bronze(plate([[-.15, .0285], [-.366, .0285], [-.366, .0395], [-.15, .0395]], .02, .0012)));
    p.push(steel(tube(.0105, .0098, -.148, -.366, 0))); p.push(steel(tube(.0055, .0055, -.148, -.366, .019)));
    rail(p, -.15, -.366, .0385);
    // Laser and torch in one housing on the left, with a pressure pad and its cable
    p.push(tan(plate([[-.268, .001], [-.342, .001], [-.346, .006], [-.346, .026], [-.341, .031], [-.268, .031], [-.264, .026], [-.264, .006]], .02, .003, -.0345))); p.push(black(tube(.0072, .0074, -.342, -.351, .021, -.0368, 20))); p.push(black(tube(.0048, .005, -.342, -.35, .0085, -.0322, 16))); { const g = new T.CircleGeometry(.0058, 20); g.rotateY(Math.PI); p.push(worn(at(g, -.0368, .021, -.3506))); const r = new T.CircleGeometry(.003, 14); r.rotateY(Math.PI); p.push(copper(at(r, -.0322, .0085, -.3496))); }
    p.push(rubber(cap(.0042, .003, -.035, .0322, -.285))); p.push(rubber(cap(.0042, .003, -.035, .0322, -.3))); for (const z of [-.276, -.334]) screw(p, -.0452, .006, z, .0022);
    p.push(rubber(plate([[-.186, .0478], [-.236, .0478], [-.238, .0512], [-.184, .0512]], .013, .001))); { const c = new T.CatmullRomCurve3([[-.034, .029, -.265], [-.031, .037, -.254], [-.022, .043, -.247], [-.01, .0485, -.238]].map(q => new T.Vector3(...q))); p.push(rubber(new T.TubeGeometry(c, 14, .0013, 7))); }
    // Angled foregrip
    p.push(tan(plate([[-.336, -.0305], [-.258, -.0305], [-.256, -.038], [-.27, -.0445], [-.316, -.072], [-.33, -.074], [-.337, -.066]], .025, .005))); for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) p.push(tan(plate([[-.324 + i * .008, -.062 + i * .0042], [-.321 + i * .008, -.0605 + i * .0042], [-.321 + i * .008, -.043], [-.324 + i * .008, -.043]], .0014, .0004, s * .0127))); screw(p, s * .0128, -.0365, -.326, .0028); }
  }
  return T.mergeGeometries(p);
}
function barrel(long) {
  const p = [], L = long ? -.56 : -.472;
  p.push(steel(tube(.0105, .0096, -.36, -.43, 0, 0, 28))); p.push(steel(tube(.0088, .0088, -.43, L, 0, 0, 28)));
  // Gas block: clamped on with two screws, its regulator knurled and numbered
  p.push(steel(run([[-.0105, -.012], [.0105, -.012], [.0118, -.004], [.0118, .004], [.0092, .012], [.0092, .031], [.006, .0345], [-.006, .0345], [-.0092, .031], [-.0092, .012], [-.0118, .004], [-.0118, -.004]], -.39, -.416, .0012))); for (const z of [-.396, -.41]) { screw(p, .0118, -.007, z, .0022); screw(p, -.0118, -.007, z, .0022); }
  p.push(steel(tube(.0058, .0058, -.36, -.39, .023))); p.push(worn(tube(.0066, .0074, -.416, -.426, .023, 0, 20))); for (let i = 0; i < 14; i++) { const g = box(.0012, .0016, .008, 0, .0073, 0); g.rotateZ(i / 14 * 6.283); p.push(worn(at(g, 0, .023, -.421))); }
  if (long) for (let i = 0; i < 6; i++) { const g = box(.0022, .0016, .085, 0, .0084, -.5); g.rotateZ(i / 6 * 6.283); p.push(rubber(g)); }
  p.push(steel(tube(.0102, .0102, L + .012, L + .004, 0, 0, 6))); p.push(steel(box(.008, .01, .02, 0, -.0125, -.432)));
  return T.mergeGeometries(p);
}
/** At the end of a barrel that stops at z = 0. */
function muzzle(brake) {
  const p = [];
  if (!brake) { p.push(black(tube(.0104, .0108, .004, -.006, 0, 0, 24))); for (let i = 0; i < 5; i++) { const g = plate([[-.004, .0062], [-.026, .0062], [-.028, .0088], [-.026, .0112], [-.004, .0112]], .0052, .0008); g.rotateZ(i * 1.2566); p.push(black(g)); } p.push(black(tube(.0108, .0106, -.0245, -.029, 0, 0, 24))); }
  else {
    p.push(black(tube(.0118, .0132, .006, -.004, 0, 0, 28))); p.push(black(tube(.0132, .0132, -.004, -.012, 0, 0, 28))); p.push(black(tube(.0132, .0118, -.05, -.056, 0, 0, 28)));
    // Three baffles with angled side ports between them
    for (const z of [-.0215, -.034, -.0465]) p.push(black(tube(.0132, .0132, z + .0022, z - .0035, 0, 0, 28))); for (const s of [-1, 1]) for (const y of [-.0088, .0088]) p.push(black(box(.008, .0052, .046, s * .0062, y, -.031))); p.push(black(box(.007, .0036, .046, 0, .0114, -.031))); p.push(black(box(.018, .0036, .046, 0, -.0114, -.031)));
    p.push(worn(tube(.0062, .0062, -.004, -.05, 0, 0, 16))); for (let i = 0; i < 3; i++) p.push(worn(cap(.0011, .0008, 0, .0134, -.016 - i * .0128, 8)));
  }
  const g = new T.RingGeometry(.0031, .0072, 20); g.rotateY(Math.PI); p.push(worn(at(g, 0, 0, brake ? -.0562 : -.0292))); const h = new T.CircleGeometry(.0033, 16); h.rotateY(Math.PI); p.push(rubber(at(h, 0, 0, brake ? -.0563 : -.0293)));
  return T.mergeGeometries(p);
}
function irons() {
  const p = []; rail(p, .064, -.148, .0455);
  p.push(steel(plate([[-.1, .05], [.03, .05], [.026, .06], [.018, .079], [-.004, .084], [-.066, .073], [-.09, .06]], .016, .003, 0, [[[-.076, .057], [.012, .057], [.006, .071], [-.004, .0745], [-.058, .065]]])));
  for (const z of [-.084, .018]) { p.push(steel(box(.026, .008, .012, 0, .0525, z))); screw(p, .0135, .0525, z, .003); p.push(worn(box(.004, .006, .009, -.0145, .0525, z))); }
  const r = new T.TorusGeometry(.0088, .0015, 12, 36); r.translate(0, SIGHT_Y, .004); p.push(black(r)); p.push(black(plate([[.0, .078], [.0085, .078], [.0075, .0885], [.001, .0885]], .0075, .001)));
  { const g = new T.CylinderGeometry(.0052, .0052, .022, 20); g.rotateZ(Math.PI / 2); p.push(black(at(g, 0, .0805, .004))); for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const b = box(.0032, .0012, .0012, 0, .0052, 0); b.rotateX(i / 12 * 6.283); p.push(worn(at(b, s * .0098, .0805, .004))); } }
  p.push(steel(plate([[-.411, .033], [-.394, .033], [-.397, .082], [-.408, .082]], .01, .002))); p.push(steel(box(.021, .004, .012, 0, .0795, -.4025)));
  for (const s of [-1, 1]) { p.push(steel(plate([[-.41, .079], [-.395, .079], [-.397, .1], [-.401, .104], [-.408, .103]], .0024, .0008, s * .0096))); }
  p.push(black(tube(.0013, .0013, 0, 0, 0))); { const g = new T.CylinderGeometry(.00095, .0015, .018, 10); p.push(black(at(g, 0, SIGHT_Y - .009, -.4025))); const d = new T.CircleGeometry(.0009, 10); p.push(tint(at(d, 0, SIGHT_Y - .0012, -.4014), 'paint', 0, .4)); }
  return T.mergeGeometries(p);
}
/** Our own closed dot sight: a hooded square window on a riser, solar strip on top, buttons on the left, clamp lever on the right. */
function dotSight() {
  const p = [], z0 = -.03, z1 = -.064, W = .05, H = .0425, cy = SIGHT_Y; rail(p, .064, -.148, .0455);
  // Riser, open in the middle
  p.push(black(plate([[.0, .0535], [-.082, .0535], [-.082, .06], [-.078, .064], [-.068, .073], [-.028, .073], [-.004, .064], [.0, .06]], .024, .0022, 0, [[[-.062, .06], [-.024, .06], [-.032, .0685], [-.06, .0685]]])));
  for (const z of [-.014, -.07]) { p.push(black(box(.0285, .0062, .014, 0, .0525, z))); screw(p, -.0145, .0525, z, .0032); }
  p.push(worn(plate([[-.02, .0495], [-.062, .0505], [-.066, .0545], [-.06, .0575], [-.02, .0565], [-.012, .053]], .0032, .001, .0168))); { const g = new T.CylinderGeometry(.0062, .0062, .0042, 20); g.rotateZ(Math.PI / 2); p.push(black(at(g, .0165, .053, -.016))); }
  // Housing: thin at the eye end, a deeper hood at the front
  const ring = (w, h, r, t) => [round(w + t * 2, h + t * 2, r + t), [round(w, h, r)]];
  let [o, h] = ring(W, H, .009, .0015); p.push(black(at(run(o, z1, z0, .0003, h), 0, cy, 0))); [o, h] = ring(W, H, .009, .0024); p.push(black(at(run(o, z1 - .003, z1 + .007, .0005, h), 0, cy, 0))); [o, h] = ring(W, H, .009, .0019); p.push(black(at(run(o, z0 - .0035, z0 + .001, .0004, h), 0, cy, 0)));
  p.push(black(plate([[-.032, .0725], [-.063, .0725], [-.063, .0755], [-.032, .0755]], .034, .001)));
  // Solar strip, battery cap, zeroing screws, buttons
  p.push(black(plate([[-.034, cy + H / 2 + .001], [-.06, cy + H / 2 + .001], [-.059, cy + H / 2 + .0034], [-.035, cy + H / 2 + .0034]], .021, .001))); p.push(tint(plate([[-.037, cy + H / 2 + .0032], [-.057, cy + H / 2 + .0032], [-.057, cy + H / 2 + .004], [-.037, cy + H / 2 + .004]], .016, 0), 'black', .2, .12)); for (let i = 0; i < 4; i++) p.push(worn(box(.0158, .0003, .0004, 0, cy + H / 2 + .0041, -.0395 - i * .005)));
  { const g = new T.CylinderGeometry(.0085, .0088, .0056, 26); g.rotateZ(Math.PI / 2); p.push(black(at(g, W / 2 + .0048, cy - .004, -.046))); const e = box(.0008, .0014, .011, W / 2 + .0078, cy - .004, -.046); p.push(worn(e)); for (let i = 0; i < 18; i++) { const b = box(.0044, .0009, .0011, 0, .0087, 0); b.rotateX(i / 18 * 6.283); p.push(black(at(b, W / 2 + .0048, cy - .004, -.046))); } }
  p.push(rubber(plate([[-.034, cy - .012], [-.06, cy - .012], [-.06, cy + .004], [-.034, cy + .004]], .002, .0008, -W / 2 - .0026))); for (const [y, z] of [[-.0005, -.0405], [-.0005, -.0535], [-.008, -.047]]) { const g = new T.CylinderGeometry(.0031, .0033, .0014, 16); g.rotateZ(Math.PI / 2); p.push(rubber(at(g, -W / 2 - .0038, cy + y, z))); } p.push(worn(box(.0005, .0032, .0007, -W / 2 - .0046, cy - .0005, -.0405))); p.push(worn(box(.0005, .0007, .0032, -W / 2 - .0046, cy - .0005, -.0405))); p.push(worn(box(.0005, .0007, .0032, -W / 2 - .0046, cy - .0005, -.0535)));
  p.push(worn(cap(.0022, .001, .006, cy + H / 2 + .0022, -.0325, 14)));
  // Folded spare back sight; the front one needs the railed handguard, see spare()
  p.push(black(box(.022, .007, .026, 0, .056, .046))); p.push(black(plate([[.03, .059], [.062, .059], [.062, .063], [.034, .0635]], .013, .001))); { const g = new T.CylinderGeometry(.0042, .0042, .025, 16); g.rotateZ(Math.PI / 2); p.push(worn(at(g, 0, .0585, .036))); }
  return T.mergeGeometries(p);
}
/** Folded front sight, only when there is a rail under it. */
const spare = () => T.mergeGeometries([black(box(.022, .007, .022, 0, .051, -.352)), black(plate([[-.336, .054], [-.36, .054], [-.36, .058], [-.338, .0585]], .012, .001))]);
export function magazine(large, tan = sand, long = .205) {
  const p = [], len = large ? long : .155, bend = t => -.03 * t * t, side = (k0, k1, a, b, w, x, mat) => { const f = [], r = []; for (let i = 0; i <= 8; i++) { const t = k0 + (k1 - k0) * i / 8, y = -.04 - t * len; f.push([.075 + bend(t) + a, y]); r.unshift([.138 + bend(t) - b, y + t * .008]); } p.push(mat(plate([...f, ...r], w, .0012, x))); };
  if (!large) { side(0, 1, 0, 0, .022, 0, steel); for (const s of [-1, 1]) for (const [a, b] of [[.012, .046], [.044, .012]]) side(.06, .94, a, b, .0022, s * .0112, steel); p.push(black(box(.026, .007, .07, 0, -.04 - len, .0765, .1))); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const g = new T.CylinderGeometry(.0018, .0018, .0006, 10); g.rotateZ(Math.PI / 2); p.push(rubber(at(g, s * .0113, -.07 - i * .032, .108 - i * .006))); } }
  else {
    side(0, 1, 0, 0, .0235, 0, tan); side(.0, .07, -.002, -.002, .026, 0, tan); for (const s of [-1, 1]) { side(.1, .88, .008, .043, .0026, s * .0118, tan); side(.1, .88, .046, .006, .0026, s * .0118, tan); side(.14, .84, .0245, .0245, .001, s * .0122, rubber); }
    // A clear slot down each side with the rounds showing through
    for (const s of [-1, 1]) for (let i = 0; i < 15; i++) { const t = .16 + i * .046, g = new T.CylinderGeometry(.0038, .0038, .0125, 10); g.rotateX(Math.PI / 2); p.push(brass(at(g, s * .0096, -.04 - t * len + .004, .1065 + bend(t)))); }
    for (let i = 0; i < 6; i++) side(.74 + i * .035, .752 + i * .035, -.0008, -.0008, .0262, 0, tan); p.push(tan(box(.031, .012, .074, 0, -.043 - len, .0765, .1))); p.push(rubber(box(.0315, .003, .07, 0, -.05 - len, .076, .1)));
  }
  for (const [x, z] of [[.004, 0], [-.004, .001]]) { p.push(brass(tube(.0047, .0047, .134, .094, -.0335 - Math.abs(z), x))); p.push(brass(tube(.0047, .003, .094, .089, -.0335, x))); p.push(copper(tube(.0029, .0004, .089, .077, -.0335, x))); }
  return T.mergeGeometries(p);
}

const GLOVE = [[.05, .052, .047], [.095, .088, .066], [.024, .024, .025]];
const weave = (x, y, z) => Math.sin(x * 420) * Math.sin(y * 420) * Math.sin(z * 420) * .00025;
/** One finger: a chain of joints, slightly thicker at each knuckle. */
function finger(j, r, k = .004) {
  const out = [];
  for (let i = 0; i < j.length - 1; i++) { const a = r * (1 - i * .07), b = r * (1 - (i + 1) * .07); out.push([...j[i], ...j[i + 1], a, b, i ? k * .6 : k * 2.2, 0]); out.push([...j[i], ...j[i], a * 1.09, a * 1.09, .003, i ? 0 : 1]); }
  return out;
}
function rightHand() {
  const r = [];
  r.push([.03, -.052, -.028, .024, -.1, -.012, .019, .017, .02, 1]);            // back of the hand
  r.push([.012, -.045, -.006, .012, -.1, .006, .017, .016, .02, 0]);            // heel of the palm
  r.push([.022, -.082, .004, .034, -.108, .052, .024, .026, .024, 0]);          // wrist
  r.push([.033, -.106, .044, .038, -.116, .066, .031, .032, .008, 2]);          // cuff
  for (let i = 0; i < 3; i++) { const y = -.066 - i * .0205, z = i * .0042; r.push(...finger([[.03, y, -.03 + z], [.0305, y - .001, -.074 + z], [.008, y - .001, -.0885 + z], [-.0225, y, -.074 + z], [-.0255, y + .001, -.055 + z]], .0106 - i * .0005)); }
  r.push(...finger([[.03, -.045, -.034], [.0285, -.04, -.078], [.017, -.037, -.1], [.001, -.0375, -.1055]], .0098)); // trigger finger
  r.push(...finger([[.012, -.034, -.004], [-.016, -.031, -.018], [-.027, -.034, -.05], [-.026, -.037, -.066]], .0115)); // thumb
  return r;
}
/** The right hand shut round an upright handle, all four fingers and the thumb over them. */
function shutHand() {
  const r = rightHand().slice(0, 4); for (let i = 0; i < 4; i++) { const y = -.046 - i * .0208, z = i * .0035; r.push(...finger([[.03, y, -.03 + z], [.0305, y - .001, -.071 + z], [.008, y - .001, -.0865 + z], [-.0205, y, -.074 + z], [-.0235, y + .001, -.053 + z]], .0106 - i * .0004)); }
  r.push(...finger([[.012, -.036, -.006], [-.014, -.034, -.022], [-.03, -.044, -.05], [-.029, -.058, -.073]], .0115)); return r;
}
/** The left hand cupped over the front of the right, the way a pistol is held. */
function cupHand() {
  const r = [[-.037, -.058, -.034, -.035, -.1, -.02, .0165, .017, .02, 1], [-.033, -.05, -.02, -.032, -.096, -.004, .015, .016, .02, 0], [-.037, -.088, -.006, -.06, -.122, .04, .023, .026, .024, 0], [-.056, -.117, .034, -.068, -.13, .056, .031, .032, .008, 2]];
  for (let i = 0; i < 4; i++) { const y = -.061 - i * .0195, z = i * .0042; r.push(...finger([[-.036, y, -.046 + z], [-.03, y - .002, -.088 + z], [-.004, y - .003, -.1065 + z], [.027, y - .002, -.0955 + z], [.0415, y, -.073 + z]], .0102 - (i === 3 ? .001 : 0))); }
  r.push(...finger([[-.033, -.046, -.018], [-.034, -.031, -.045], [-.031, -.026, -.08], [-.027, -.0255, -.106]], .0108)); return r;
}
/** The right hand round the wrist of a rifle stock, thumb over the top. */
function stockHand() {
  const r = [[.022, -.032, -.002, .025, -.05, .046, .0155, .0165, .02, 1], [.018, -.026, .02, .024, -.046, .05, .015, .017, .02, 0], [.026, -.05, .05, .04, -.082, .098, .023, .026, .024, 0], [.038, -.078, .092, .046, -.094, .114, .031, .032, .008, 2]];
  for (let i = 0; i < 3; i++) { const z = .004 + i * .0195, y = -.004 - i * .0095; r.push(...finger([[.0275, -.045 + y, z], [.0225, -.068 + y, z - .008], [.002, -.077 + y, z - .013], [-.0185, -.066 + y, z - .01], [-.0215, -.05 + y, z - .002]], .0102 - i * .0005)); }
  r.push(...finger([[.027, -.044, -.008], [.0265, -.05, -.05], [.015, -.0535, -.082], [.0005, -.055, -.091]], .0096), ...finger([[.017, -.022, .03], [.004, -.002, .016], [-.013, -.008, .0], [-.021, -.022, -.012]], .0108)); return r;
}
/** Fingertips round something small: a shell, or a clip. The thing itself is at 0, 0, 0. s: 1 for the right hand, -1 for the left. */
function pinchHand(s, tall) {
  const r = [], y = tall ? .028 : 0; if (tall) { r.push([s * .03, .052, .03, s * .034, .056, .066, .0165, .018, .02, 0], [s * .034, .05, .06, s * .05, .034, .11, .022, .025, .022, 0], [s * .048, .038, .1, s * .055, .03, .118, .031, .032, .008, 2]); for (let i = 0; i < 4; i++) r.push(...finger([[s * .031, .055 - i * .017, .034 + i * .004], [s * .026, .052 - i * .0175, .002], [s * .015, .048 - i * .0175, -.018 + i * .002]], .0098 - (i === 3 ? .001 : 0))); r.push(...finger([[s * .02, .058, .056], [s * -.004, .054, .05], [s * -.012, .04, .036]], .011)); }
  else { r.push([s * .03, -.026, .012, s * .036, -.034, .05, .0165, .0175, .02, 0], [s * .036, -.034, .05, s * .05, -.058, .1, .021, .025, .022, 0], [s * .048, -.054, .092, s * .056, -.066, .11, .031, .032, .008, 2]); for (let i = 0; i < 4; i++) r.push(...finger([[s * .029, -.03 - i * .004, .022 - i * .0165], [s * .012, -.026 - i * .008, .012 - i * .016], [s * -.006, -.017 - i * .009, .008 - i * .014]], .0098 - (i === 3 ? .001 : 0))); r.push(...finger([[s * .028, -.014, .032], [s * .018, .006, .02], [s * .008, .0135, .006]], .011)); }
  return r;
}
function leftHand() {
  const r = [], z0 = -.232;
  r.push([-.012, -.057, z0 + .034, -.01, -.058, z0 - .032, .0165, .016, .02, 0]); // palm under the handguard
  r.push([-.028, -.046, z0 + .036, -.028, -.046, z0 - .026, .014, .013, .018, 1]);
  r.push([-.02, -.058, z0 + .036, -.05, -.092, z0 + .088, .022, .025, .024, 0]);
  r.push([-.046, -.088, z0 + .08, -.058, -.102, z0 + .102, .03, .031, .008, 2]);
  for (let i = 0; i < 4; i++) { const z = z0 + .026 - i * .0205; r.push(...finger([[-.004, -.0555, z], [.0225, -.05, z - .002], [.0345, -.026, z - .002], [.033, -.003, z - .001]], .0104 - (i === 3 ? .0011 : 0))); }
  r.push(...finger([[-.026, -.046, z0 + .03], [-.036, -.024, z0 + .008], [-.034, .002, z0 - .018], [-.03, .013, z0 - .032]], .0112));
  return r;
}
/** The left hand wrapped round a magazine. */
function magHand() {
  const r = [], x = -.0125;
  r.push([x - .014, -.098, .112, x - .016, -.15, .1, .0165, .017, .02, 0], [x - .024, -.105, .118, x - .026, -.15, .108, .013, .014, .018, 1], [x - .02, -.15, .115, x - .042, -.196, .135, .023, .026, .024, 0], [x - .04, -.19, .131, x - .05, -.21, .14, .031, .032, .008, 2]);
  for (let i = 0; i < 4; i++) { const y = -.098 - i * .0195, z = .069 - i * .004; r.push(...finger([[x - .014, y, z + .034], [x - .008, y - .001, z + .004], [.008, y - .002, z - .006], [.0215, y - .001, z + .012], [.0205, y, z + .03]], .0102 - (i === 3 ? .001 : 0))); }
  r.push(...finger([[x - .012, -.106, .124], [x - .002, -.094, .144], [.01, -.088, .15], [.0195, -.087, .14]], .0112)); return r;
}
function sleeve(from, to, r0, r1) {
  const pts = [], n = 26;
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push(new T.Vector2(r0 + (r1 - r0) * t + (Math.sin(t * 34) * .0016 + Math.sin(t * 13 + 1) * .0026) * Math.min(1, t * 5), t)); }
  const g = new T.LatheGeometry(pts, 28), p = g.attributes.position, L = Math.hypot(...to.map((v, i) => v - from[i]));
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), t = p.getY(i), k = 1 + Math.sin(a * 3 + t * 21) * .022 + Math.sin(a * 2 - t * 13) * .026; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); p.setY(i, t * L); }
  g.computeVertexNormals();
  const m = new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]).normalize()));
  g.applyMatrix4(m); g.translate(...from);
  const c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.set([.062, .07, .082], i * 3);
  g.setAttribute('color', new T.BufferAttribute(c, 3));
  return g;
}

/** Fine scratches and grain, used as a bump map on metal, polymer and cloth. */
function grain(cloth) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), d = x.createImageData(256, 256);
  for (let i = 0; i < 65536; i++) { const u = i % 256, v = i >> 8, n = cloth ? 128 + 60 * Math.sin(u * 1.571) * Math.sin(v * 1.571) + Math.random() * 40 : 118 + Math.random() * 26; d.data.set([n, n, n, 255], i * 4); }
  x.putImageData(d, 0, 0);
  if (!cloth) for (let i = 0; i < 60; i++) { x.strokeStyle = `rgba(${i % 3 ? 90 : 190},${i % 3 ? 90 : 190},${i % 3 ? 90 : 190},.35)`; x.lineWidth = .6; const a = Math.random() * 256, b = Math.random() * 256; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.random() * 34 - 6, b + Math.random() * 8 - 4); x.stroke(); }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t;
}

/** Reload rows [time, left hand, magazine, gun] split into one track each. */
export const rows = k => ({ L: k.map(r => [r[0], ...r[1]]), M: k.map(r => [r[0], ...r[2]]), G: k.map(r => [r[0], ...r[3]]) });
/** How boxed-in each spot is. The gun is filled into a coarse 3D grid and blurred, and the shader looks up how full it is just above the surface. */
const GRID = { o: [-.0495, -.158, -.632], n: [22, 62, 208] };
function crevices(geos, { o, n } = GRID) {
  const step = .0045; let v = new Float32Array(n[0] * n[1] * n[2]); const id = (x, y, z) => x + n[0] * (y + n[1] * z);
  for (const g of geos) { const p = g.attributes.position, ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const a = [0, 1, 2].map(k => [p.getX(ix[i + k]), p.getY(ix[i + k]), p.getZ(ix[i + k])]), L = Math.max(Math.hypot(...a[0].map((q, k) => q - a[1][k])), Math.hypot(...a[0].map((q, k) => q - a[2][k]))), m = Math.min(60, Math.ceil(L / step * 1.4)); for (let u = 0; u <= m; u++) for (let w = 0; w <= m - u; w++) { const q = a[0].map((s, k) => Math.round((s + (a[1][k] - s) * u / m + (a[2][k] - s) * w / m - o[k]) / step)); if (q.every((s, k) => s >= 0 && s < n[k])) v[id(...q)] = 1; } } }
  for (let pass = 0; pass < 2; pass++) for (let ax = 0; ax < 3; ax++) { const w = new Float32Array(v.length), d = [1, n[0], n[0] * n[1]][ax]; for (let z = 0; z < n[2]; z++) for (let y = 0; y < n[1]; y++) for (let x = 0; x < n[0]; x++) { const i = id(x, y, z), c = [x, y, z][ax]; w[i] = v[i] * .4 + (c ? v[i - d] : 0) * .3 + (c < n[ax] - 1 ? v[i + d] : 0) * .3; } v = w; }
  const t = new T.Data3DTexture(new Uint8Array(v.map(q => Math.min(255, q * 255))), ...n); t.format = T.RedFormat; t.minFilter = t.magFilter = T.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
/** Stamped and painted markings on the left side. */
function markings() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d'), f = (s, a, b, h, col = 'rgba(226,222,208,.78)') => { x.font = `600 ${h}px "Barlow Condensed", monospace`; x.fillStyle = col; x.fillText(s, a, b); };
  f('RIFLE 5.56 MM  L85A2', 30, 60, 46); f('NSN 1005-99-000-2218', 30, 104, 34, 'rgba(210,206,194,.6)'); f('PS 22 A 001 104', 30, 146, 38); x.strokeStyle = 'rgba(226,222,208,.5)'; x.lineWidth = 3; x.strokeRect(470, 26, 150, 70); f('CLEAR', 486, 76, 46);
  f('S', 720, 60, 44, 'rgba(240,238,228,.95)'); f('F', 860, 60, 44, 'rgba(240,120,60,.95)'); f('R', 720, 214, 40); f('A', 860, 214, 40);
  x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * .8})`; x.fillRect(Math.random() * 1024, Math.random() * 256, 1 + Math.random() * 5, 1 + Math.random() * 2); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}

/** Our L85A2, in the shape every gun is described in. guns.js has the rest. */
const l85 = {
  id: 'l85', ends: [-.472, -.56], tips: [.03, .058], sightY: [SIGHT_Y, SIGHT_Y], relief: [-.15, -.135], left: [0, 0, 0], holdAt: [0, 0, 0], show: [-.1, .062, -.3, .34, 0], lens: { w: .05, h: .0425, z: -.062 }, boltThrow: 0,
  base, muzzle, barrel, grip: guard, mag: magazine, sight: b => b ? dotSight() : irons(), empty: true, time: [2.1, 2.55], hold: [.235, .69], gone: [.445, .48], on: [[.27, 'out'], [.655, 'in', 'full'], [.845, 'bolt', 'chamber']],
  keys: rows([
  [0, [0, 0, 0, 0], [0, 0, 0], [0, 0, 0, 0]], [.14, [-.02, -.03, .16, .3], [0, 0, 0], [.01, .02, .3, .1]], [.25, [.01, -.095, .335, .55], [0, 0, 0], [.015, .03, .42, .16]], [.31, [.01, -.14, .345, .6], [-.045, .01, .06], [.018, .024, .46, .14]],
  [.38, [-.05, -.3, .42, .7], [-.15, .03, .22], [.014, .024, .43, .13]], [.45, [-.05, -.36, .46, .7], [-.4, .1, .6], [.012, .02, .4, .12]], [.5, [-.05, -.36, .46, .7], [-.38, .08, .5], [.012, .018, .38, .13]], [.57, [0, -.2, .4, .6], [-.13, .03, .2], [.014, .024, .41, .15]], [.62, [.008, -.15, .35, .58], [-.055, .012, .09], [.016, .026, .43, .17]], [.67, [.01, -.092, .335, .54], [0, 0, 0], [.018, .044, .47, .2]],
  [.72, [.01, -.094, .335, .54], [0, 0, 0], [.016, .03, .4, .15]], [.82, [-.022, .02, .285, .2], [0, 0, 0], [.01, .02, .24, .08]], [.86, [-.012, .02, .285, .2], [0, 0, 0], [.004, .016, .2, .06]], [1, [0, 0, 0, 0], [0, 0, 0], [0, 0, 0, 0]],
]),
};
export const PARTS = ['sight', 'muzzle', 'barrel', 'grip', 'mag'], MORE = ['laser', 'stock', 'ammo'];
/** Where the laser box sits on each gun [bottom y, middle z, height], the colour of its light, and the colour of each gun's tracers. */
export const LASER = { l85: [.0455, -.318, .018], m4: [.0325, -.3, .018], mp5: [.0385, -.27, .0165], r870: [.0105, -.42, .0145], k98: [.0165, -.4, .0135], g17: [-.044, -.15, .0165], deagle: [-.049, -.175, .018] }, BEAM = { l85: [.15, 1, .25], m4: [1, .1, .06], mp5: [1, .1, .06], r870: [1, .1, .06], k98: [1, .1, .06], g17: [.15, 1, .25], deagle: [1, .1, .06] };
export const TRACER = { l85: [.3, 1, .4], m4: [1, .75, .45], mp5: [1, .6, .2], r870: [1, .6, .2], k98: [1, .2, .1], g17: [1, .6, .2], deagle: [1, .75, .45] };
/** The three parts that fit round any gun. The stock and its cartridge holder are measured from the gun's own shape. */
function more(id, body) {
  const p = body.attributes.position, span = (z0, z1) => { const o = [9, -9, 0], ix = body.index.array; // measured where the shape's edges cross a few slices, since big flat sides have no corners in the middle
    for (let n = 0; n <= 4; n++) { const z = z0 + (z1 - z0) * n / 4; for (let i = 0; i < ix.length; i++) { const a = ix[i], b = ix[i % 3 === 2 ? i - 2 : i + 1], za = p.getZ(a), zb = p.getZ(b); if (za === zb || (za - z) * (zb - z) > 0) continue; const k = (z - za) / (zb - za), y = p.getY(a) + (p.getY(b) - p.getY(a)) * k, x = Math.abs(p.getX(a) + (p.getX(b) - p.getX(a)) * k); o[0] = Math.min(o[0], y); o[1] = Math.max(o[1], y); o[2] = Math.max(o[2], x); } } return o; }; let back = -9; for (let i = 0; i < p.count; i++) back = Math.max(back, p.getZ(i));
  const [y, z, h] = LASER[id], l = [], w = .026, m = y + h * .58;
  l.push(black(plate([[z + .03, y], [z - .03, y], [z - .033, y + h * .3], [z - .033, y + h * .8], [z - .028, y + h], [z + .026, y + h], [z + .03, y + h * .8]], w, .0022))); l.push(black(box(w + .004, .005, .02, 0, y + .0005, z + .008))); for (const s of [-1, 1]) { screw(l, s * (w / 2 + .002), y + .001, z + .008, .0026); for (let i = 0; i < 4; i++) l.push(rubber(box(.0012, h * .5, .0022, s * w / 2, y + h * .55, z + .004 + i * .0055))); }
  l.push(black(tube(h * .3, h * .32, z - .03, z - .0385, m, -.0055, 20)), worn(tube(h * .22, h * .22, z - .0375, z - .0388, m, -.0055, 18)), black(tube(h * .22, h * .24, z - .03, z - .0365, m, .0068, 16)), rubber(cap(.0036, .0026, .005, y + h + .0006, z + .012)));
  const end = span(back - .016, back - .002), mid = span(back - .15, back - .05), k = [], low = end[0], high = end[1];
  k.push(rubber(plate([[back - .006, low - .004], [back + .012, low - .001], [back + .017, (low + high) / 2], [back + .013, high + .003], [back - .006, high + .004]], end[2] * 2 + .005, .005))); for (let i = 0; i < 9; i++) k.push(rubber(box(end[2] * 1.7, .003, .004, 0, low + (high - low) * (i + .6) / 9.4, back + .0165)));
  k.push(tan(plate([[back - .035, mid[1] - .006], [back - .035, mid[1] + .009], [back - .045, mid[1] + .0135], [back - .14, mid[1] + .0135], [back - .152, mid[1] + .008], [back - .156, mid[1] - .006]], Math.min(.04, mid[2] * 2 + .005), .005))); for (const s of [-1, 1]) for (const q of [.06, .13]) k.push(rubber(box(.0022, .03, .016, s * (Math.min(.02, mid[2] + .0025) + .0002), mid[1] - .01, back - q)));
  // Spare rounds in loops on the left of the stock
  const a = [], big = id === 'r870', r = big ? .0088 : id === 'mp5' ? .0052 : .0049, x = -(mid[2] + r * .75), hi = mid[1] - (big ? .012 : .016), tall = big ? .05 : id === 'mp5' ? .03 : .052; for (let i = 0; i < 5; i++) { const q = back - .052 - i * (r * 2 + .0028), up = g => { g.rotateX(Math.PI / 2); return at(g, x, hi - .03, q); }; a.push((big ? red : brass)(up(tube(r, r, .018, -tall * .45, 0, 0, 16))), brass(up(tube(r * 1.06, r * 1.06, .02, big ? .008 : .018, 0, 0, 16)))); if (!big) a.push(({ l85: green, m4: copper, mp5: copper, k98: red }[id])(up(tube(r * .72, r * .12, -tall * .45, -tall * .45 - .014, 0, 0, 14)))); a.push(rubber(at(new T.BoxGeometry(r * 1.5, .015, r * 2.3), x - .0006, hi - .03, q))); }
  a.push(rubber(box(.002, .03, 5 * (r * 2 + .0028) + .01, -mid[2] - .0008, hi - .03, back - .052 - 2 * (r * 2 + .0028))));
  return { laser: T.mergeGeometries(l), stock: T.mergeGeometries(k), ammo: T.mergeGeometries(a) };
}
let shared;
/** One material, one pair of hands: every gun uses these. */
function kit() {
  if (shared) return shared;
  const metal = new T.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 1, bumpMap: grain(false), bumpScale: .3 }), u = { uAo: { value: null }, uBox: { value: new T.Vector3() }, uCorner: { value: new T.Vector3() }, uPaint: { value: 0 } };
  // One material for the whole gun. Each part carries its own metalness, roughness and wear, and crevices gather shade and grime.
  metal.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 mrw; varying vec3 vMrw, vGun, vGunN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMrw = mrw; vGun = position; vGunN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vMrw, vGun, vGunN; uniform mediump sampler3D uAo; uniform vec3 uBox, uCorner;
      float hash3(vec3 p){ return fract(sin(dot(p, vec3(12.98, 78.23, 37.7))) * 43758.5); }
#ifdef PLAIN
      float cloud(vec3 p){ return .5 + .5 * sin(p.x + 2. * sin(p.y * .7 + p.z)) * sin(p.z * 1.3 + p.x * .6); }
#else
      float cloud(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y), mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z); }
#endif
      float gunAo, gunWear, paintOn = 0., paintRough, paintMetal; uniform float uPaint;
      // The finishes, by number. Each sets a colour, how rough and how metallic. Rubber and glass keep their own.
      void paintGun(inout vec3 c){
        vec3 p = vGun; float a = cloud(p * vec3(30., 34., 22.)) * .65 + cloud(p * 64.) * .35, b = cloud(p * vec3(34., 30., 25.) + 7.) * .65 + cloud(p * 71. + 3.) * .35; vec3 q; paintRough = .55; paintMetal = .1;
        if (uPaint < 1.5) { q = a > .55 ? vec3(.022, .05, .062) : b > .56 ? vec3(.2, .26, .27) : vec3(.075, .12, .135); if (cloud(p * 48. + 11.) > .74) q = vec3(.01, .014, .018); }
        else if (uPaint < 2.5) { q = a > .56 ? vec3(.23, .065, .018) : b > .55 ? vec3(.36, .2, .085) : vec3(.075, .04, .026); q *= .75 + cloud(p * 300.) * .5; paintRough = .7; }
        else if (uPaint < 3.5) { float s = sin(p.z * 170. + (a - .5) * 9. + p.y * 60.) + (b - .5) * 1.6; q = mix(vec3(.55, .2, .02), vec3(.012), smoothstep(.02, .16, s)); paintRough = .34; paintMetal = .3; }
        else if (uPaint < 4.5) { vec2 w = (abs(vGunN.y) > .7 ? p.xz : p.yz) * 230.; float k = step(1., mod(floor(w.x) + floor(w.y), 2.)); q = mix(vec3(.012), vec3(.055, .06, .066), k * (.55 + .45 * sin(w.x * 3.14 + w.y * 3.14))); paintRough = .2; paintMetal = .45; }
        else if (uPaint < 5.5) { q = vec3(1., .56, .14) * (.86 + .14 * a); paintRough = .17 + b * .13; paintMetal = 1.; }
        else { float w = sin((p.y * 260. + a * 26. + sin(p.z * 34. + b * 5.) * 3.)), k = smoothstep(-.35, .35, w); vec3 hue = .5 + .5 * cos(6.283 * (vec3(0., .33, .62) + p.z * 1.7 + a * .8 + dot(vGunN, vec3(.2, .4, .1)))); q = mix(vec3(.03, .034, .045), mix(vec3(.6, .64, .7), hue, .62), k); paintRough = mix(.42, .16, k); paintMetal = 1.; }
        paintOn = vMrw.x < .3 && vMrw.y > .85 ? 0. : 1.; c = mix(c, q, paintOn);
      }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 gn = normalize(vGunN);
#ifdef PLAIN
        gunAo = clamp(1.18 - texture(uAo, (vGun + gn * .01 - uCorner) / uBox).r * 1.5, .22, 1.); gunWear = vMrw.z * .25 * smoothstep(.45, .95, gunAo);
#else
        float full = texture(uAo, (vGun + gn * .0075 - uCorner) / uBox).r * .6 + texture(uAo, (vGun + gn * .013 - uCorner) / uBox).r * .7;
        gunAo = clamp(1.18 - full * 1.15, .22, 1.);
        float patchy = cloud(vGun * 260.) * .6 + cloud(vGun * 900.) * .4;
        gunWear = vMrw.z * smoothstep(.36, .62, patchy) * smoothstep(.45, .95, gunAo);
        diffuseColor.rgb *= .97 + cloud(vGun * 60.) * .06;
#endif
        // Wood (marked by a metalness below nothing): rings drawn out along the stock, with fine pores.
        if (vMrw.x < -.5) { vec3 w = vGun * vec3(1., 1., .09); float ring = cloud(w * 95. + cloud(w * 30.) * 2.5); ring = .5 + .5 * sin(ring * 26. + vGun.y * 420.); float pore = cloud(vGun * vec3(900., 900., 45.)); diffuseColor.rgb *= mix(vec3(.62, .56, .5), vec3(1.2, 1.15, 1.05), ring * .6 + .2) * (.74 + pore * .46); }
        if (uPaint > .5) paintGun(diffuseColor.rgb);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb * 1.9 + .03, vec3(.3), max(0., vMrw.x)), gunWear * .6);
        diffuseColor.rgb *= mix(.55, 1., gunAo);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\n#ifdef PLAIN\nconst float speckle = 0.;\n#else\nfloat speckle = (cloud(vGun * 420.) - .5) * .07;\n#endif\nroughnessFactor = clamp(mix(vMrw.y, paintRough, paintOn) + speckle - gunWear * .12 + (1. - gunAo) * .25, .08, 1.);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = max(0., mix(mix(vMrw.x, paintMetal, paintOn), max(vMrw.x, .3), gunWear));')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectSpecular *= gunAo * gunAo; reflectedLight.indirectDiffuse *= gunAo; reflectedLight.directSpecular *= mix(.5, 1., gunAo);');
  };
  const cloth = new T.MeshStandardMaterial({ vertexColors: true, roughness: .92, metalness: 0, bumpMap: grain(true), bumpScale: .5 });
  const hand = (rods, from, to, r) => { const g = new T.Group(); g.add(new T.Mesh(solid(rods, .0031, GLOVE, weave), cloth), new T.Mesh(sleeve(from, to, r, .06), cloth)); return g; }, made = {};
  const hands = k => (made[k] ||= { grip: () => hand(rightHand(), [.036, -.111, .056], [.14, -.31, .36], .034), fist: () => hand(shutHand(), [.036, -.111, .056], [.14, -.34, .36], .034), cup: () => hand(cupHand(), [-.066, -.127, .05], [-.2, -.36, .3], .0335), stock: () => hand(stockHand(), [.045, -.091, .108], [.15, -.3, .4], .034), left: () => hand(leftHand(), [-.052, -.095, -.14], [-.24, -.34, .16], .0335), mag: () => hand(magHand(), [-.06, -.206, .138], [-.2, -.46, .26], .0335), pinchleft: () => hand(pinchHand(-1), [-.055, -.064, .106], [-.2, -.3, .34], .0335), pinchright: () => hand(pinchHand(1, true), [.054, .031, .114], [.16, -.16, .4], .034) }[k]()).clone();
  return shared = { metal, cloth, u, hands };
}
/** What blades.js holds its things with. */
export const fist = () => { const { metal, hands } = kit(); return { metal, hand: hands('fist') }; };
/** Stamped lines on one side of the other guns. */
function stamp(lines) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 192; const x = c.getContext('2d'), h = 180 / lines.length; x.fillStyle = 'rgba(222,220,208,.72)'; lines.forEach((t, i) => { let s = Math.min(h * .8, 74); x.font = `600 ${s}px "Barlow Condensed", monospace`; while (x.measureText(t).width > 500) x.font = `600 ${s -= 2}px "Barlow Condensed", monospace`; x.fillText(t, 6, h * (i + .75)); });
  x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * .8})`; x.fillRect(Math.random() * 512, Math.random() * 192, 1 + Math.random() * 4, 1 + Math.random() * 2); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function makeGun(D = l85) {
  const { metal, cloth, u, hands } = kit(), step = .0045, grid = D.grid || GRID; let ao = null;
  const root = new T.Group(), gun = new T.Group(), mesh = g => new T.Mesh(g, metal), body = mesh(D.base()), v = {}; root.add(gun); gun.add(body);
  for (const k of PARTS) v[k] = [false, true].map(b => mesh(D[k](b)));
  if (D === l85) { v.cheek = [false, true].map(b => mesh(cheek(b))); v.spare = [mesh(spare())]; }
  { const e = D.more ? D.more() : more(D.id, body.geometry); for (const k of MORE) v[k] = [mesh(e[k])]; }
  const mag = new T.Group(), bolt = new T.Group(), item = new T.Group(); for (const k in v) for (const m of v[k]) (k === 'mag' && !D.still ? mag : gun).add(m); gun.add(mag, bolt, item); item.visible = false;
  if (D.bolt) { v.bolt = [false, true].map(b => mesh(D.bolt(b))); bolt.position.set(...D.boltAt); bolt.add(...v.bolt); }
  const decal = map => new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .6, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const label = (mat, w, h, x, y, z, u0 = 0, v0 = 0, u1 = 1, v1 = 1) => { const g = new T.PlaneGeometry(w, h), a = g.attributes.uv; for (let i = 0; i < 4; i++) a.setXY(i, u0 + (u1 - u0) * a.getX(i), v0 + (v1 - v0) * a.getY(i)); g.rotateY(-Math.PI / 2); g.translate(x, y, z); gun.add(new T.Mesh(g, mat)); };
  if (D === l85) { const s = decal(markings()); label(s, .094, .0235, -.0241, .002, -.045, 0, .38, .625, 1); label(s, .03, .032, -.0241, -.012, .196, .68, 0, .9, 1); } else { const m = D.marks; label(decal(stamp(m.text)), m.w, m.h, m.x - .0024, m.y, m.z); }
  const right = hands(D.hand || 'grip'), left = new T.Group(), lh = hands(D.cup ? 'cup' : 'left'), hold = hands(D.item ? 'pinch' + D.pinch : 'mag'); lh.position.set(...D.left); left.add(lh); hold.visible = false; let thing = null;
  if (D.item) { thing = mesh(D.item()); item.add(thing, hold); } else { hold.position.set(...D.holdAt); mag.add(hold); }
  root.add(right, left);
  // A coated lens, and a dot that floats far away on the line of sight so it stays on the target however the gun moves.
  const dm = new T.MeshBasicMaterial({ color: 0xff3a1c, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }), dot = new T.Group(), sy = D.sightY[1];
  if (D.lens) {
    const L = D.lens, glass = new T.Mesh(L.r ? new T.CircleGeometry(L.r, 32) : new T.PlaneGeometry(L.w, L.h), new T.MeshStandardMaterial({ color: 0x2f6f9c, transparent: true, opacity: .07, roughness: .05, metalness: 0, depthWrite: false, side: T.DoubleSide })); glass.position.set(0, sy, L.z); v.sight[1].add(glass);
    if (D === l85) { dot.add(new T.Mesh(new T.CircleGeometry(.0078, 18), dm), new T.Mesh(new T.RingGeometry(.053, .0585, 56), dm)); for (let i = 0; i < 4; i++) { const t = new T.Mesh(new T.PlaneGeometry(.0055, .015), dm); t.position.set(Math.sin(i * Math.PI / 2) * .064, Math.cos(i * Math.PI / 2) * .064, 0); t.rotation.z = -i * Math.PI / 2; dot.add(t); } }
    else if (D.pump) dot.add(new T.Mesh(new T.CircleGeometry(.018, 20), dm), new T.Mesh(new T.RingGeometry(.15, .159, 60), dm)); else dot.add(new T.Mesh(new T.CircleGeometry(D.id === 'mp5' || D.cup ? .024 : .02, 24), dm));
    dot.position.set(0, sy, -4); dot.traverse(o => { o.renderOrder = 9; }); v.sight[1].add(dot);
  }
  // The laser's beam: brightest at the box, gone a metre out.
  const [ly, lz, tall] = LASER[D.id], beam = new T.Mesh(new T.CylinderGeometry(.0011, .0011, 1.2, 6, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color(...BEAM[D.id]) } }, vertexShader: 'varying float k; void main(){ k = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 c; varying float k; void main(){ gl_FragColor = vec4(c * (1. - k) * (1. - k) * .55, 1.); }' })); beam.geometry.rotateX(-Math.PI / 2); beam.position.set(-.0055, ly + tall * .58, lz - .64); beam.castShadow = false; gun.add(beam);
  root.traverse(o => { if (o.isMesh && !o.material.transparent) o.castShadow = o.receiveShadow = true; });
  const api = { root, gun, beam, tone: BEAM[D.id], mag, bolt, item, thing, hold, right, left, D, dot: { material: dm }, metal, cloth, v, tip: MUZZLE, sightY: D.sightY[0], relief: D.relief[0], scoped: false,
    /** on: { sight, muzzle, barrel, grip, mag }, each true once fitted. */
    dress(on) {
      for (const k of PARTS) v[k].forEach((m, i) => { m.visible = !!i === !!on[k]; }); if (v.cheek) { const lots = PARTS.filter(k => on[k]).length > 2; v.cheek.forEach((m, i) => { m.visible = !!i === lots; }); v.spare[0].visible = !!(on.sight && on.grip); } if (v.bolt) v.bolt.forEach((m, i) => { m.visible = !!i === !!on.grip; }); for (const k of MORE) v[k][0].visible = !!on[k]; beam.visible = !!on.laser;
      const s = on.sight ? 1 : 0, end = D.ends[on.barrel ? 1 : 0]; v.muzzle.forEach(m => { m.geometry.translate(0, 0, end - (m.userData.z || 0)); m.userData.z = end; }); api.tip = end - D.tips[on.muzzle ? 1 : 0]; api.sightY = D.sightY[s]; api.relief = D.relief[s]; api.scoped = !!(on.sight && !D.lens);
      const shown = [body.geometry]; for (const k in v) v[k].forEach(m => { if (m.visible) shown.push(k === 'bolt' ? m.geometry.clone().translate(...D.boltAt) : m.geometry); }); ao?.dispose(); ao = crevices(shown, grid); api.wear();
    },
    paint(n) { u.uPaint.value = n; },
    /** Puts this gun's shading in charge of the shared material. */
    wear() { u.uAo.value = ao; u.uBox.value.set(...grid.n).multiplyScalar(step); u.uCorner.value.set(...grid.o).subScalar(step / 2); } };
  return api;
}
/** The gun other people carry: one mesh, no hands. */
export const worldGun = () => T.mergeGeometries([base(), cheek(false), guard(false), irons(), barrel(false), muzzle(false).translate(0, 0, -.472), magazine(false)]);
/** Any gun with its parts, as one mesh for another player's hands. */
export function carried(D = l85, on = {}) {
  const end = D.ends[on.barrel ? 1 : 0], list = [D.base(), ...PARTS.map(k => { const g = D[k](!!on[k]); return k === 'muzzle' ? g.translate(0, 0, end) : g; })]; if (D === l85) list.push(cheek(false)); if (D.bolt) list.push(D.bolt(!!on.grip).translate(...D.boltAt)); { const e = D.more ? D.more() : more(D.id, list[0]); for (const k of MORE) if (on[k]) list.push(e[k]); } return T.mergeGeometries(list);
}
