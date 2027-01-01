// The knife, the crowbar and the cricket bat: how they look in the hand, how they swing and what they hit.
// Each stands upright in the fist: the handle runs up through y = -.12 to -.04, and the business end is above it. Forwards is -z, in metres.
import * as T from './vendor/three.js';
import { plate, run, tube, tint, steel, worn, rubber, black, brass, screw, fist } from './gun.js';
import { BLADES } from './rules.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = t => t * t * (3 - 2 * t);
/** Cross-section [[x, forwards]...] stood up from y0 to y1. */
const stand = (pts, y0, y1, bevel = .001) => { const g = run(pts, y0, y1, bevel); g.rotateX(-Math.PI / 2); return g; };
/** A skin stretched over cross-sections [[y, [[x, z]...]]...], closed at both ends. */
function loft(rings) {
  const P = [], tri = (...q) => q.forEach(v => P.push(...v)), at = (i, k) => { const [y, c] = rings[i], q = c[(k + c.length) % c.length]; return [q[0], y, q[1]]; }, n = rings[0][1].length;
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < n; k++) tri(at(i, k), at(i, k + 1), at(i + 1, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k));
  for (let k = 1; k < n - 1; k++) { tri(at(0, 0), at(0, k + 1), at(0, k)); const e = rings.length - 1; tri(at(e, 0), at(e, k), at(e, k + 1)); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.computeVertexNormals(); return g;
}
const oval = (a, b, n = 20) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * 6.2832) * a, .055 + Math.sin(i / n * 6.2832) * b]);
const willow = g => tint(g, 'straw', -1, .5), blued = g => tint(g, 'blued', .9, .3, .9), bright = g => tint(g, 'bright', .95, .2);
const SHAPES = {
  knife() {
    const p = [rubber(stand(oval(.0098, .0145), -.128, -.036, .002))];
    for (let i = 0; i < 7; i++) p.push(rubber(stand(oval(.0108, .0155), -.12 + i * .0125, -.114 + i * .0125, .0012)));
    p.push(black(plate([[-.082, -.036], [-.026, -.036], [-.029, -.029], [-.079, -.028]], .019, .002)), black(stand(oval(.0108, .0155), -.137, -.127, .002)));
    // The blade: a thick spine, a long bevel down to the edge, a saw back near the guard and a clipped point
    p.push(steel(plate([[-.036, -.03], [-.036, .09], [-.05, .128], [-.062, .145], [-.058, .1], [-.056, -.03]], .0046, .0008)));
    p.push(bright(plate([[-.055, -.028], [-.055, .104], [-.062, .145], [-.0715, .112], [-.0735, .09], [-.0735, -.018], [-.07, -.022], [-.068, -.028]], .0022, .0009)));
    for (let i = 0; i < 6; i++) p.push(steel(plate([[-.0365, -.016 + i * .0095], [-.0325, -.013 + i * .0095], [-.0365, -.008 + i * .0095]], .0036, .0004)));
    p.push(rubber(plate([[-.0455, -.02], [-.0455, .076], [-.05, .084], [-.05, -.02]], .005, 0)));
    return T.mergeGeometries(p);
  },
  crowbar() {
    const hex = Array.from({ length: 6 }, (_, i) => [Math.cos(i / 6 * 6.2832) * .0112, .055 + Math.sin(i / 6 * 6.2832) * .0112]), p = [blued(stand(hex, -.2, .37, .0012))], c = pts => new T.CatmullRomCurve3(pts.map(q => V(...q)));
    p.push(blued(new T.TubeGeometry(c([[0, .36, -.055], [0, .41, -.055], [0, .443, -.072], [0, .448, -.1], [0, .43, -.125], [0, .408, -.138]]), 26, .0112, 6)));
    // The claw, split down the middle, and the flat end
    for (const s of [-1, 1]) p.push(bright(plate([[-.128, .425], [-.148, .41], [-.166, .36], [-.163, .357], [-.143, .385], [-.126, .408]], .0085, .0016, s * .0072)));
    p.push(bright(plate([[-.047, -.196], [-.063, -.196], [-.058, -.246], [-.054, -.246]], .024, .0016)));
    for (let i = 0; i < 3; i++) p.push(worn(stand(hex.map(([x, y]) => [x * 1.04, .055 + (y - .055) * 1.04]), .16 + i * .03, .166 + i * .03, .0006)));
    return T.mergeGeometries(p);
  },
  bat() {
    const p = [rubber(stand(oval(.0158, .0175), -.17, .1, .002))]; for (let i = 0; i < 18; i++) p.push(rubber(stand(oval(.0168, .0185), -.166 + i * .0148, -.158 + i * .0148, .0012)));
    p.push(willow(stand(oval(.0175, .019), -.182, -.168, .003)));
    // One blade from shoulder to toe: flat in front, with a spine behind that swells towards the middle and thins out again.
    const L = [[.092, .017, .014, .014], [.104, .03, .016, .016], [.122, .046, .016, .019], [.14, .0535, .016, .021], [.3, .054, .016, .026], [.5, .054, .0162, .037], [.59, .054, .016, .033], [.625, .051, .015, .024], [.637, .044, .012, .016]];
    p.push(willow(loft(L.map(([y, w, f, b]) => [y, [[-w, -.055 - f + .003], [-w + .005, -.055 - f], [w - .005, -.055 - f], [w, -.055 - f + .003], [w, -.055 - f + .018], [w * .34, -.055 + b * .8], [w * .14, -.055 + b], [-w * .14, -.055 + b], [-w * .34, -.055 + b * .8], [-w, -.055 - f + .018]]]))));
    for (const [y0, y1] of [[.16, .172], [.18, .24], [.248, .26]]) p.push(tint(stand([[-.0535, .0712], [.0535, .0712], [.0535, .0705], [-.0535, .0705]], y0, y1, .0002), 'red', 0, .5));
    // A few dents, and a split bound up with tape
    for (const [x, y] of [[.018, .44], [-.022, .5], [.006, .53], [-.01, .41]]) { const g = new T.CircleGeometry(.011, 14); g.rotateY(Math.PI); g.translate(x, y, -.0718); p.push(tint(g, 'walnut', -1, .6)); }
    p.push(tint(loft([.545, .572].map(y => [y, [[-.0555, -.0725], [.0555, -.0725], [.0555, -.052], [.019, -.0235], [.0076, -.0165], [-.0076, -.0165], [-.019, -.0235], [-.0555, -.052]]])), 'paint', 0, .8));
    return T.mergeGeometries(p);
  },
};
const WRIST = [.036, -.111, .056], ARM = V(.104, -.229, .304).normalize(), SHOULDER = V(.34, -.42, .12), D = V(), M = new T.Matrix4();
/** [time, x, y, z, tip forwards, turn, lean]. One sweep for each, from the right shoulder across to the left. */
const SWINGS = {
  knife: [[0, .2, -.34, -.2, -.5, 0, -.4], [.16, .2, -.06, -.26, -.5, -.3, -.6], [.34, .03, -.05, -.38, -1.2, .3, .6], [.5, -.17, -.12, -.34, -1.3, .5, .95], [1, -.3, -.55, -.2, -1, .4, .8]],
  crowbar: [[0, .24, -.42, -.2, -.2, 0, -.5], [.22, .23, -.02, -.28, .25, -.2, -.6], [.42, .05, -.08, -.4, -1.15, .1, .5], [.56, -.1, -.19, -.38, -1.4, .2, .8], [1, -.24, -.65, -.2, -1.1, .2, .7]],
  bat: [[0, .26, -.5, -.2, -.1, 0, -.6], [.26, .26, -.06, -.3, .1, -.4, -.8], [.44, .08, -.13, -.44, -1, .15, .6], [.6, -.13, -.17, -.42, -1.15, .6, 1.05], [1, -.34, -.7, -.2, -.9, .6, .95]],
};

/** One blade on its own, for pictures and for the hand. */
export function bladeForm(id) { const g = SHAPES[id](); return g; }

/** g: what this needs from the game. See the call in app.js. */
export function makeBlades(g) {
  const { me, arm, fwd, eye } = g, root = new T.Group(), made = {}; root.visible = false; g.scene.add(root); let id = 'knife', t = 9, landed = true, lights = null;
  const B = () => BLADES[id];
  function model(k) {
    if (made[k]) return made[k]; const { metal, hand } = fist(), o = new T.Group(), q = bladeForm(k);
    // Held a metre off to the side in its own space, clear of the map that shades the gun's corners.
    // And lying down, so that the grain of the wood runs along it.
    q.rotateX(Math.PI / 2); q.translate(1, 0, 0); const m = new T.Mesh(q, metal); m.position.x = -1; m.rotation.x = -Math.PI / 2; m.castShadow = m.receiveShadow = true; o.add(m, hand);
    // The sleeve turns about the wrist, so the arm always comes from the shoulder however the fist is turned.
    const s = hand.children[1]; s.geometry = s.geometry.clone().translate(...WRIST.map(v => -v)); s.position.set(...WRIST); s.castShadow = s.receiveShadow = true; o.sleeve = s; o.visible = false; root.add(o); return made[k] = o;
  }
  const api = {
    get id() { return id; }, get busy() { return t < 1; }, root,
    take(k) { id = k; for (const q in made) made[q].visible = false; model(k).visible = true; },
    swing() {
      if (t < 1 || me.dead) return; t = 0; landed = false; g.start(); g.sound('whoosh', { gain: id === 'bat' ? .75 : .5, pitch: .06, slow: { knife: 1.25, crowbar: 1, bat: .8 }[id] });
      // A short step carries you onto whoever is just out of reach.
      const q = reach(3.3, .86)[0]; if (q && q.d > 1.25) { const v = Math.min(12, (q.d - 1.15) * 12); me.v.x += q.x * v; me.v.z += q.z * v; }
    },
    busy: () => t < 1,
    /** Moves the swing on. Returns how far the gun is out of the way, 0 to 1. */
    update(dt) {
      if (t >= 1) return 0; t += dt / B().time; if (me.dead) t = 9; if (t >= 1) { root.visible = false; return 0; } if (!landed && t >= B().lands) { landed = true; land(); }
      const K = SWINGS[id]; let i = 0; while (i < K.length - 2 && K[i + 1][0] < t) i++; const a = K[i], b = K[i + 1], r = clamp((t - a[0]) / (b[0] - a[0]), 0, 1), k = i === 1 ? r * r * (1.6 - .6 * r) : smooth(r), m = a.map((v, n) => v + (b[n] - v) * k);
      root.visible = true; root.position.set(m[1], m[2] - me.dip * .1, m[3]); root.rotation.set(m[4], m[5], m[6], 'YXZ'); root.updateMatrix(); const s = made[id].sleeve; D.copy(SHOULDER).applyMatrix4(M.copy(root.matrix).invert()).sub(s.position).normalize(); s.quaternion.setFromUnitVectors(ARM, D); return smooth(clamp(Math.min(t / .1, (1 - t) / .22), 0, 1));
    },
    /** Every shape, so the first swing doesn't stutter. */
    warm(v) { if (v) Object.keys(BLADES).forEach(k => { model(k).visible = true; }); else Object.keys(made).forEach(k => { made[k].visible = k === id; }); root.visible = v; root.position.set(0, -.1, -.5); },
    picture(k) { for (const q in made) made[q].visible = false; const o = model(k); o.visible = true; root.visible = true; root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); return o; },
  };
  /** Everyone within reach, nearest first. */
  function reach(far, arc) {
    const out = [], h = Math.hypot(fwd.x, fwd.z) || 1; for (const q of g.people()) { if (q.dead || q.in === false || !q.root.visible) continue; const x = q.p.x - me.p.x, z = q.p.z - me.p.z, d = Math.hypot(x, z) || .01; if (d > far || Math.abs(q.p.y - me.p.y) > 1.7 || (x * fwd.x + z * fwd.z) / d / h < (d < .9 ? .2 : arc)) continue; const at = q.mark ? q.mark(0, V()) : V(...q.at(0, 1.25 - (q.crouch || 0), 0)); if (g.clear(eye, at)) out.push({ q, d, x: x / d, z: z / d, at }); } return out.sort((a, b) => a.d - b.d);
  }
  function land() {
    const b = B(), l = reach(b.reach + .25, b.arc), hits = b.all ? l : l.slice(0, 1); me.rollV += .35; me.dipV -= .05;
    for (const h of hits) {
      const { q } = h, zed = q.in !== undefined, behind = -Math.sin(q.yaw) * h.x - Math.cos(q.yaw) * h.z > .5; let dmg = b.damage * (behind && !zed ? b.back : 1); if (zed) dmg = b.damage * .9 + q.max * .25;
      const dir = V(h.x, 0, h.z); g.wound(q, { zone: 'body', t: h.d }, dir, h.at, dmg, true); q.flinch = 1; if (zed) q.stagger = Math.max(q.stagger || 0, .3 + b.push * .12); g.nudge(q, dir, b.push * .2); g.sound(id === 'knife' ? 'flesh' : 'thud', { at: h.at.toArray(), gain: .9 });
    }
    if (hits.length) { g.rumble(.8, .8, 90); return; }
    const h = g.trace(eye, fwd, b.reach); if (h.block) { g.smash(h, V().copy(eye).addScaledVector(fwd, h.t), b.breaks); g.rumble(.5, .6, 60); me.rollV -= .3; }
  }
  return api;
}
