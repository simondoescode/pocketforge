// The L85A2 and the hands that hold it, all built from shapes. Gun space: the bore is at y = 0, forwards is -z, in metres.
import * as T from './vendor/three.js';
import { solid } from './solid.js';

export const SIGHT_Y = .098, MUZZLE = -.5;
const S = (pts, holes = []) => { const s = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))); s.holes = holes.map(h => new T.Shape(h.map(p => new T.Vector2(p[0], p[1])))); return s; };

/** A side profile [[z, y]...] pressed out to a width, with rounded edges. */
function plate(pts, width, bevel = .003, x = 0, holes) {
  const g = new T.ExtrudeGeometry(S(pts, holes), { depth: width - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 6 });
  g.translate(0, 0, -(width - bevel * 2) / 2); g.rotateY(-Math.PI / 2); g.scale(1, 1, 1);
  g.translate(x, 0, 0);
  return g;
}
const tube = (r0, r1, z0, z1, y = 0, x = 0, seg = 20) => { const g = new T.CylinderGeometry(r1, r0, Math.abs(z0 - z1), seg); g.rotateX(-Math.PI / 2); g.translate(x, y, (z0 + z1) / 2); return g; };
const box = (w, h, d, x, y, z, rx = 0) => { const g = plate([[-d / 2, -h / 2], [d / 2, -h / 2], [d / 2, h / 2], [-d / 2, h / 2]], w, Math.min(w, h, d) * .16); if (rx) g.rotateX(rx); g.translate(x, y, z); return g; };
const pin = (r, w, y, z) => { const g = new T.CylinderGeometry(r, r, w, 12); g.rotateZ(Math.PI / 2); g.translate(0, y, z); return g; };

const TONES = { steel: [.105, .11, .115], worn: [.23, .23, .235], black: [.035, .036, .038], green: [.075, .088, .052], rubber: [.025, .025, .026], brass: [.62, .42, .16] };
function tint(g, tone, metal, rough) {
  const n = g.attributes.position.count, c = new Float32Array(n * 3), m = new Float32Array(n * 2), t = TONES[tone];
  for (let i = 0; i < n; i++) { c.set(t, i * 3); m[i * 2] = metal; m[i * 2 + 1] = rough; }
  g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('mr', new T.BufferAttribute(m, 2));
  if (!g.index) { const a = new Uint32Array(n); for (let i = 0; i < n; i++) a[i] = i; g.setIndex(new T.BufferAttribute(a, 1)); }
  const p = g.attributes.position, nn = g.attributes.normal, uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const ax = Math.abs(nn.getX(i)), ay = Math.abs(nn.getY(i)); uv[i * 2] = p.getZ(i) * 7; uv[i * 2 + 1] = (ax > ay ? p.getY(i) : p.getX(i)) * 7; }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  return g;
}
const steel = g => tint(g, 'steel', .82, .42), worn = g => tint(g, 'worn', .95, .3), black = g => tint(g, 'black', .55, .5), green = g => tint(g, 'green', 0, .62), rubber = g => tint(g, 'rubber', 0, .88), brass = g => tint(g, 'brass', 1, .28);

function body(full) {
  const p = [];
  // Pressed-steel body, its stepped top cover, and the seams between them.
  p.push(steel(plate([[.268, -.05], [.268, .03], [.1, .034], [-.15, .034], [-.15, -.018], [-.02, -.026], [.05, -.03], [.05, -.052], [.165, -.052], [.19, -.044]], .044, .005)));
  p.push(steel(plate([[.255, .026], [.255, .043], [.07, .046], [-.148, .046], [-.148, .026]], .031, .005)));
  p.push(black(box(.0452, .0018, .4, 0, .021, .06)));
  for (const z of [.235, .02, -.125]) p.push(worn(pin(.0042, .048, .004, z)));
  // Magazine housing, with ribs.
  p.push(steel(plate([[.074, -.09], [.143, -.083], [.143, -.03], [.066, -.03]], .036, .003)));
  for (const y of [-.05, -.066]) p.push(steel(box(.0385, .004, .058, 0, y, .107)));
  // Right side: ejection port, deflector and cocking handle.
  p.push(black(box(.004, .02, .07, .0215, .008, .125))); p.push(worn(box(.003, .012, .05, .0228, .008, .128)));
  p.push(steel(plate([[.17, -.006], [.186, -.006], [.186, .02], [.176, .02]], .014, .002, .026)));
  p.push(black(box(.0035, .006, .15, .0222, .028, .06))); { const h = new T.CylinderGeometry(.0048, .0058, .019, 14); h.rotateZ(-Math.PI / 2); h.translate(.0305, .028, -.004); p.push(worn(h)); }
  // Left side: bolt release and fire selector.
  p.push(worn(box(.006, .018, .014, -.0245, -.022, .06))); p.push(black(box(.006, .009, .022, -.0245, -.014, .17)));
  // Rubber butt and green cheek rest.
  p.push(rubber(plate([[.264, -.066], [.284, -.064], [.286, .04], [.264, .042]], .04, .006)));
  for (let i = 0; i < 7; i++) p.push(rubber(box(.036, .004, .006, 0, -.052 + i * .0145, .285)));
  p.push(green(plate([[.225, .036], [.225, .052], [.21, .056], [.085, .056], [.07, .044], [.07, .036]], .04, .006)));
  // Grip, trigger and guard.
  p.push(green(plate([[-.075, -.018], [-.028, -.018], [-.012, -.115], [-.02, -.122], [-.052, -.12], [-.058, -.09], [-.066, -.06]], .033, .008)));
  for (let i = 0; i < 6; i++) p.push(green(box(.035, .0022, .026, 0, -.05 - i * .011, -.042 + i * .0022, -.16)));
  p.push(green(plate([[-.15, -.012], [-.066, -.012], [-.066, -.062], [-.078, -.067], [-.138, -.05], [-.152, -.03]], .018, .003, 0, [[[-.14, -.02], [-.074, -.02], [-.074, -.054], [-.08, -.057], [-.132, -.043]]])));
  p.push(worn(plate([[-.098, -.018], [-.09, -.018], [-.093, -.034], [-.101, -.046], [-.105, -.044], [-.1, -.032]], .009, .0015)));
  // Handguard: ribbed green polymer with cooling slots.
  p.push(green(plate([[-.148, -.03], [-.148, .034], [-.16, .039], [-.352, .034], [-.36, .026], [-.36, -.02], [-.35, -.03], [-.24, -.038], [-.17, -.038]], .046, .009)));
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) p.push(black(box(.003, .007, .013, s * .0226, .017, -.186 - i * .0205)));
  for (let i = 0; i < 9; i++) p.push(green(box(.04, .003, .006, 0, -.038, -.175 - i * .0145)));
  p.push(steel(box(.04, .055, .006, 0, .003, -.362)));
  // Barrel, gas block and front sight.
  p.push(steel(tube(.0105, .0095, -.36, -.44))); p.push(steel(tube(.0088, .0088, -.44, -.472)));
  p.push(steel(tube(.006, .006, -.36, -.4, .024))); p.push(steel(box(.02, .044, .024, 0, .014, -.402)));
  p.push(worn(tube(.0075, .0075, -.4, -.414, .024)));
  if (full) {
    // Long barrel with a brake, an angled foregrip, and a dot sight.
    p.push(steel(tube(.0088, .0086, -.472, -.56)));
    p.push(black(tube(.0135, .0135, -.556, -.612)));
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) p.push(worn(box(.004, .012, .008, s * .0125, 0, -.57 - i * .014)));
    p.push(rubber(plate([[-.335, -.034], [-.262, -.034], [-.268, -.044], [-.318, -.076], [-.333, -.074]], .026, .005)));
    p.push(black(box(.022, .012, .1, 0, .052, -.035)));
    for (let i = 0; i < 8; i++) p.push(worn(box(.0235, .003, .005, 0, .058, .008 - i * .0118)));
    p.push(black(plate([[-.075, .058], [.004, .058], [.008, .07], [.004, .074], [-.074, .074], [-.08, .066]], .03, .003)));
    // An open window with a thick rounded frame.
    const W = .0225, H = .0195, o = [], q = [];
    for (let i = 0; i < 28; i++) { const a = i / 28 * 6.2832, k = Math.pow(Math.abs(Math.cos(a)), .55) * Math.sign(Math.cos(a)), l = Math.pow(Math.abs(Math.sin(a)), .55) * Math.sign(Math.sin(a)); o.push([k * (W + .0026), l * (H + .0026)]); q.push([k * W, l * H]); }
    const fr = new T.ExtrudeGeometry(S(o, [q]), { depth: .026, bevelEnabled: true, bevelThickness: .0012, bevelSize: .0012, bevelSegments: 2 });
    fr.translate(0, SIGHT_Y, -.066); p.push(black(fr));
    p.push(worn(pin(.005, .052, .08, -.052)));
  } else {
    // Carrying handle with a ring to look through, and a post between two ears.
    p.push(steel(plate([[-.1, .044], [.03, .044], [.026, .058], [.018, .078], [-.004, .084], [-.066, .072], [-.09, .058]], .017, .003, 0, [[[-.076, .054], [.012, .054], [.006, .07], [-.004, .074], [-.058, .064]]])));
    const r = new T.TorusGeometry(.0088, .0016, 10, 32); r.translate(0, SIGHT_Y, .004); p.push(black(r));
    p.push(black(box(.007, .012, .009, 0, .083, .004))); p.push(worn(pin(.0045, .024, .081, .004)));
    p.push(steel(plate([[-.41, .03], [-.394, .03], [-.397, .082], [-.407, .082]], .01, .002)));
    p.push(black(box(.0022, .022, .0022, 0, SIGHT_Y - .011, -.402)));
    for (const s of [-1, 1]) { const e = plate([[-.41, .078], [-.394, .078], [-.397, .1], [-.407, .1]], .0022, .0005, s * .0098); p.push(steel(e)); }
    p.push(steel(box(.023, .004, .01, 0, .08, -.402)));
  }
  // Flash hider.
  if (!full) { p.push(black(tube(.0108, .0112, -.468, -.5))); for (let i = 0; i < 5; i++) { const g = box(.0026, .005, .022, 0, .0098, -.487); g.rotateZ(i * 1.2566); p.push(worn(g)); } }
  p.push(black(tube(.0045, .0045, full ? -.611 : -.4985, full ? -.6135 : -.5012)));
  // Sling loop and sling.
  p.push(worn(box(.004, .02, .012, -.024, -.03, .245)));
  return T.mergeGeometries(p);
}
function magazine(full) {
  const p = [], len = full ? .205 : .155, a = [], b = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8, y = -.045 - t * len, c = -.03 * t * t; a.push([.075 + c, y]); b.unshift([.138 + c, y + t * .008]); }
  p.push(steel(plate([...a, ...b], .022, .003)));
  for (const w of [.018, .044]) { const s = a.map(q => [q[0] + w - .003, q[1] - .001]), e = a.map(q => [q[0] + w + .003, q[1] - .001]).reverse(); s.shift(); e.pop(); p.push(steel(plate([...s, ...e], .0245, .001))); }
  p.push(black(box(.026, .007, .07, 0, -.045 - len, .0765, .1)));
  p.push(brass(tube(.0048, .0048, .134, .098, -.034)));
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

export function makeGun() {
  const metal = new T.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 1, bumpMap: grain(false), bumpScale: .35 });
  // One material for the whole gun: each part carries its own metalness and roughness.
  metal.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 mr; varying vec2 vMr;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMr = mr;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vMr;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= vMr.y;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= vMr.x;');
  };
  const cloth = new T.MeshStandardMaterial({ vertexColors: true, roughness: .92, metalness: 0, bumpMap: grain(true), bumpScale: .5 });
  const root = new T.Group(), sets = [false, true].map(full => {
    const g = new T.Group(), mag = new T.Group();
    g.add(new T.Mesh(body(full), metal)); mag.add(new T.Mesh(magazine(full), metal)); g.add(mag); g.mag = mag; g.visible = !full; root.add(g); return g;
  });
  const right = new T.Group(), left = new T.Group();
  right.add(new T.Mesh(solid(rightHand(), .0031, GLOVE, weave), cloth), new T.Mesh(sleeve([.036, -.111, .056], [.14, -.31, .36], .034, .06), cloth));
  left.add(new T.Mesh(solid(leftHand(), .0031, GLOVE, weave), cloth), new T.Mesh(sleeve([-.052, -.095, -.14], [-.24, -.34, .16], .0335, .06), cloth));
  root.add(right, left);
  // The dot floats far away on the line of sight, so it stays on the target however the gun moves. The frame hides it unless aimed.
  const glass = new T.Mesh(new T.PlaneGeometry(.04, .036), new T.MeshBasicMaterial({ color: 0x9fd0ff, transparent: true, opacity: .045, depthWrite: false }));
  glass.position.set(0, SIGHT_Y, -.054); sets[1].add(glass);
  const dot = new T.Mesh(new T.CircleGeometry(.0072, 20), new T.MeshBasicMaterial({ color: 0xff3018, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
  dot.position.set(0, SIGHT_Y, -4); dot.renderOrder = 9; sets[1].add(dot);
  root.traverse(o => { if (o.isMesh && !o.material.transparent) o.castShadow = o.receiveShadow = true; });
  return { root, sets, right, left, dot, metal, cloth };
}
/** The gun other people carry: one mesh, no hands. */
export const worldGun = () => T.mergeGeometries([body(false), magazine(false)]);
