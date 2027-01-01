// The figures in every place: soldiers of no army in particular. They are sculpted in sources/popshot/people.mjs and kept in people.bin.
// Each is a body, a head, a pair of arms with a gun, and four leg pieces, with hit zones worked out from the same joints.
import * as T from './vendor/three.js';
import { lighter } from './solid.js';
import { rayCapsule } from './rules.js';
import { lightAt, lampAt } from './room.js';

// What things are made of: [roughness, how much it is cloth]
const KIND = { coat: [.94, 1], legs: [.95, 1], vest: [.88, .75], strap: [.8, .5], scarf: [.97, .6], hat: [.95, .8], skin: [.56, 0], flush: [.52, 0], lip: [.42, 0], hair: [.8, 0], beard: [.85, .02], white: [.16, 0], iris: [.1, 0], glove: [.78, .35], boot: [.62, .1], hard: [.5, 0], lens: [.07, 0], dark: [.7, 0], rot: [.52, 0], gore: [.24, 0], bone: [.5, 0], glow: [.01, 0], rag: [.95, .52], ragLeg: [.95, .52], tie: [.8, .5] };
export const ROLES = Object.keys(KIND);
// Three ways to dress, for the desert and for indoors. All stay darker than the walls behind them.
const DRESS = {
  out: [{ coat: [.2, .165, .11], legs: [.17, .14, .1], vest: [.115, .105, .07], scarf: [.3, .1, .07], hat: [.19, .16, .11] }, { coat: [.12, .135, .085], legs: [.2, .17, .12], vest: [.15, .12, .08], scarf: [.33, .29, .21], hat: [.33, .29, .21], skin: [.3, .165, .1], flush: [.34, .16, .1], iris: [.05, .025, .012] }, { coat: [.1, .125, .15], legs: [.16, .14, .11], vest: [.12, .11, .08], scarf: [.09, .15, .16], hat: [.12, .11, .08] }],
  in: [{ coat: [.085, .1, .115], legs: [.06, .068, .075], vest: [.045, .05, .05], scarf: [.16, .045, .04], hat: [.07, .08, .085] }, { coat: [.1, .115, .08], legs: [.075, .08, .065], vest: [.055, .055, .045], scarf: [.16, .15, .12], hat: [.16, .15, .12], skin: [.3, .165, .1], flush: [.34, .16, .1], iris: [.05, .025, .012] }, { coat: [.09, .09, .1], legs: [.055, .065, .09], vest: [.06, .05, .04], scarf: [.07, .12, .13], hat: [.05, .055, .06] }],
};
const REST = { strap: [.06, .052, .04], skin: [.42, .245, .165], flush: [.46, .225, .15], lip: [.37, .185, .135], hair: [.05, .03, .018], beard: [.06, .036, .022], white: [.34, .31, .27], iris: [.06, .11, .13], glove: [.055, .05, .042], boot: [.075, .055, .038], hard: [.035, .036, .034], lens: [.02, .03, .035], dark: [.012, .011, .01] };
const DUST = { out: [.42, .33, .22], in: [.2, .2, .19] };

/** Unpacks the sculpted pieces from people.bin: each number there is a step from the one before. See sources/popshot/people.mjs. */
export function unpack(b) {
  const len = new DataView(b.buffer).getUint32(0, true), info = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + len))); let at = 4 + len;
  const bytes = n => b.subarray(at, at += n), pairs = n => { const a = bytes(n), c = bytes(n); return i => a[i] | c[i] << 8; }, walk = (n, read, give) => { let v = 0; for (let i = 0; i < n; i++) { const d = read(i); v += d & 1 ? -(d + 1 >> 1) : d >> 1; give(i, v); } }, small = (n, give) => { const a = bytes(n); walk(n, i => a[i], give); };
  return Object.fromEntries(Object.entries(info).map(([k, all]) => [k, all.map(({ n, i, lo }) => {
    const p = new Float32Array(n * 3), q = new Int8Array(n * 4), ix = new Uint16Array(i), role = new Uint8Array(n), tone = new Uint8Array(n), wear = new Uint8Array(n), kind = new Uint8Array(n * 2), g = new T.BufferGeometry();
    for (let c = 0; c < 3; c++) walk(n, pairs(n), (j, v) => { p[j * 3 + c] = lo[c] + v / 5000; }); const back = pairs(i); let top = 0; for (let j = 0; j < i; j++) { ix[j] = top - back(j); if (ix[j] === top) top++; }
    for (let c = 0; c < 3; c++) small(n, (j, v) => { q[j * 4 + c] = v * 3; }); small(n, (j, v) => { role[j] = v; const d = KIND[ROLES[v]]; kind[j * 2] = d[0] * 255; kind[j * 2 + 1] = d[1] * 255; }); small(n, (j, v) => { tone[j] = v << 2 | 3; }); small(n, (j, v) => { wear[j] = v << 2; });
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(q, 4, true)); g.setAttribute('kind', new T.BufferAttribute(kind, 2, true)); g.setIndex(new T.BufferAttribute(ix, 1)); g.computeBoundingSphere(); g.dress = { role, tone, wear }; return g; })]));
}
/** Gives a piece its colours: what it is made of, paler where it wears or gathers dust, darker in creases. Every outfit shares the same shapes. */
export function dye(g, tones, dust) {
  const { role, tone, wear } = g.dress, c = new Float32Array(role.length * 3); for (let i = 0; i < role.length; i++) { const k = ROLES[role[i]], t = tones[k] || REST[k], skin = k === 'skin' || k === 'flush' || k === 'rot', to = k === 'rot' ? tones.bruise : skin ? REST.hair : dust, w = wear[i] / 255 * (skin ? 1 : .55), d = tone[i] / 255; for (let j = 0; j < 3; j++) c[i * 3 + j] = (t[j] + (to[j] - t[j]) * w) * (skin ? d ** [.7, 1.1, 1.25][j] : d); }
  const o = new T.BufferGeometry(); for (const k of ['position', 'normal', 'kind']) o.setAttribute(k, g.attributes[k]); o.setAttribute('color', new T.BufferAttribute(c, 3)); o.setIndex(g.index); o.boundingSphere = g.boundingSphere; return o;
}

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
/** Cloth up close: a printed pattern in three tones, threads and a little wear. Threads fade out with distance, so they never shimmer. */
function woven(m, u) {
  const first = m.onBeforeCompile; m.onBeforeCompile = s => {
    first(s); s.uniforms.uNoise = Person.noise;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 kind; varying vec2 vKind; varying vec3 vL, vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind = kind; vL = position; vO = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vKind; varying vec3 vL, vO; uniform sampler2D uNoise; vec3 side3; vec2 flat2;
      float cloud(float k, float o) { return texture2D(uNoise, vL.zy * k + o).r * side3.x + texture2D(uNoise, vL.xz * k + o).r * side3.y + texture2D(uNoise, vL.xy * k + o).r * side3.z; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      side3 = pow(abs(normalize(vO)), vec3(5.)); side3 /= side3.x + side3.y + side3.z;
      flat2 = side3.x > side3.y && side3.x > side3.z ? vL.zy : side3.y > side3.z ? vL.xz : vL.xy;
      float print = smoothstep(.55, .95, vKind.y), thread = clamp(1.4 - length(fwidth(flat2)) * 2600., 0., 1.), weave = sin(flat2.x * 2300. + flat2.y * 2300.) * .6 + sin(flat2.x * 4100. - flat2.y * 3700.) * .4;
      float a1 = smoothstep(.505, .525, cloud(1.25, .1)), a2 = smoothstep(.54, .56, cloud(2.1, .47)), a3 = smoothstep(.6, .62, cloud(3.1, .83));
      diffuseColor.rgb *= mix(1., mix(mix(mix(1.12, .8, a1), 1.42, a2), .52, a3), print * .85) * mix(.9, 1.1, cloud(7., .3)) * (1. + weave * .13 * thread * step(.3, vKind.y));
      // The undead: shirts stiff with dirt, and skin with veins and bruises
      if (vKind.y > .48 && vKind.y < .55) diffuseColor.rgb *= mix(1.05, .34, smoothstep(.42, .72, cloud(2.3, .2) * .6 + cloud(7.7, .6) * .4));
      if (vKind.y < .01 && vKind.x > .505 && vKind.x < .525) { float vein = abs(cloud(4.1, .35) - .5); diffuseColor.rgb *= mix(vec3(.5, .42, .55), vec3(1.), smoothstep(.0, .03, vein) * .45 + .55) * mix(.62, 1.12, cloud(9., .1)); }
      // Hair: short strands
      if (vKind.y > .01 && vKind.y < .04) diffuseColor.rgb *= .55 + 1.1 * texture2D(uNoise, vec2((vL.x + vL.z) * 13., vL.y * 2.2)).r * texture2D(uNoise, vec2((vL.x - vL.z) * 9., vL.y * 3.)).r * 2.;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vKind.x; if (vKind.x < .025) totalEmissiveRadiance += diffuseColor.rgb * 5.;')
      // Small rumples the shape itself is too coarse for
      .replace('#include <normal_fragment_maps>', `if (vKind.y > .3) { vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition), u1 = cross(b, normal), u2 = cross(normal, a); float e = dot(a, u1), h = cloud(3.3, .6) * .0055; vec2 dh = vec2(dFdx(h), dFdy(h)) * vKind.y * clamp(1.5 - length(fwidth(vL)) * 110., 0., 1.) * clamp(length(fwidth(vL)) * 900. - .9, 0., 1.); normal = normalize(abs(e) * normal - sign(e) * (dh.x * u1 + dh.y * u2)); }`);
  };
  return m;
}

/** Where an elbow goes, given the shoulder, the wrist, the length of each bone and the way it hangs. */
export function elbow(s, w, la, lb, pole) { const v = w.map((e, i) => e - s[i]), far = Math.hypot(...v), d = Math.min(far, (la + lb) * .995), u = v.map(e => e / far), a = (la * la + d * d - lb * lb) / (2 * d), h = Math.sqrt(Math.max(0, la * la - a * a)), dot = pole[0] * u[0] + pole[1] * u[1] + pole[2] * u[2], p = pole.map((e, i) => e - u[i] * dot), l = Math.hypot(...p) || 1; return s.map((e, i) => e + u[i] * a + p[i] / l * h); }
// To aim they stand side on, left shoulder forward, by this much. Shoulders sit at SHOULDER on the body; wrists go where the rifle is.
export const SIDE_ON = -.44, UPPER = .292, FORE = .268, SHOULDER = [.176, 1.394, .01];
const side = x => [x * Math.cos(SIDE_ON), SHOULDER[1], SHOULDER[2] - x * Math.sin(SIDE_ON)];
export const JOINTS = [{ n: 'R', x: SHOULDER[0], w: [.122, 1.322, -.392], pole: [.55, -1, .1] }, { n: 'L', x: -SHOULDER[0], w: [.034, 1.366, -.478], pole: [-.3, -1, 0] }].map(j => { const s = side(j.x), e = elbow(s, j.w, UPPER, FORE, j.pole); return { ...j, s, e, u: new T.Vector3(...e.map((v, i) => v - s[i])).normalize(), f: new T.Vector3(...j.w.map((v, i) => v - e[i])).normalize() }; });
// Each has a slightly different wash of colour over their clothes.
const TINT = [[1, 1, 1], [.9, .97, .9], [1.06, 1, .94], [.8, .82, .86], [1.15, 1.08, .96], [.95, .9, .84]];
const UP = new T.Vector3(0, 1, 0), M1 = new T.Matrix4(), D1 = new T.Vector3(), D2 = new T.Vector3(), Q1 = new T.Quaternion(), Q2 = new T.Quaternion(), Q3 = new T.Quaternion(), mixed = (a, b, t) => a + (b - a) * t, R = (a, b) => a + Math.random() * (b - a);

export class Person {
  /** Fetches the sculpted pieces. Needed once, before anyone is made. */
  static async load(url) { if (geo) return; const g = unpack(new Uint8Array(await new Response((await fetch(url)).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())); geo = { ...g, heads: [g.head0, g.head1, g.head2], dyed: {}, guns: new Map() }; }
  static level = 1; static noise = { value: null }; static all = []; static outside = false; static eye = new T.Vector3();
  /** Dresses everyone for the desert or for indoors. */
  static wear(outside) { Person.outside = outside; for (const q of Person.all) q.dressUp(); }
  dressUp() {
    const way = this.look, cloth = this.cloth, key = (Person.outside ? 'out' : 'in') + way + cloth, made = geo.dyed[key] ||= Object.fromEntries(Object.entries({ body: geo.body, armR: geo.armR, foreR: geo.foreR, armL: geo.armL, foreL: geo.foreL, head: geo.heads[way], thigh: geo.thigh, shin: geo.shin }).map(([k, two]) => [k, two.map(g => dye(g, DRESS[Person.outside ? 'out' : 'in'][cloth], DUST[Person.outside ? 'out' : 'in']))]));
    this.pieces.forEach(([m, k]) => { m.two = made[k]; m.geometry = made[k][this.far]; }); this.marks.forEach((m, i) => { m.geometry = this.pieces[i][0].two[2]; });
  }
  constructor(scene, gunGeo, gunMat) {
    this.look = Person.all.length % 3; this.cloth = (Person.all.length + (Person.all.length / 3 | 0)) % 3; Person.all.push(this); this.pieces = []; this.far = 0; this.phase = Math.random() * 9; this.ready = 1; this.raise = 1; this.kick = 0;
    this.u = { uTop: { value: new T.Color() }, uSide: { value: new T.Color() }, uDir: { value: new T.Vector3() }, uHurt: { value: 0 } };
    this.paint = { value: 0 };
    const i = Person.all.length - 1, m = woven(lit(new T.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: 0 }), this.u)), piece = (k, on) => { const e = new T.Mesh(this.blank(), m); this.pieces.push([e, k]); on.add(e); return e; };
    m.color.setRGB(...TINT[i % TINT.length]); this.root = new T.Group(); this.tilt = new T.Group(); this.root.add(this.tilt); scene.add(this.root);
    this.torso = new T.Group(); this.tilt.add(this.torso); this.trunk = piece('body', this.torso); this.arms = new T.Group(); this.arms.position.y = 1.4; this.torso.add(this.arms); this.sides = JOINTS.map(({ s, e, n }) => { const up = new T.Group(), fore = new T.Group(); up.position.set(s[0], s[1] - 1.4, s[2]); fore.position.set(e[0] - s[0], e[1] - s[1], e[2] - s[2]); up.add(fore); this.arms.add(up); piece('arm' + n, up); piece('fore' + n, fore); return { up, fore }; }); this.head = new T.Group(); this.head.position.y = 1.5; this.torso.add(this.head); piece('head', this.head);
    if (gunGeo) { const gm = lit(gunMat.clone(), this.u); gm.onBeforeCompile = this.gunPatch(gm.onBeforeCompile, gunMat.onBeforeCompile);
    const gun = new T.Mesh(gunGeo, gm); this.hold(gun, gunGeo); gun.position.set(.085, .04, -.37); this.arms.add(gun); this.gun = gun; }
    this.stand = new T.Group(); this.tilt.add(this.stand); this.legs = [-1, 1].map(s => {
      const hip = new T.Group(), knee = new T.Group(); hip.position.set(s * .092, .87, .01); knee.position.y = -.42;
      hip.add(knee); piece('thigh', hip); piece('shin', knee); this.stand.add(hip); return { hip, knee };
    });
    this.blob = new T.Mesh(new T.PlaneGeometry(1.15, 1.15), Person.shadow()); this.blob.rotation.x = -Math.PI / 2; this.blob.renderOrder = 1; scene.add(this.blob);
    // The same shapes again, flat amber and drawn over everything, for when walls stop mattering.
    Person.mark ||= new T.MeshBasicMaterial({ color: 0xffa02a, transparent: true, opacity: .42, depthTest: false, depthWrite: false, fog: false, toneMapped: false }); this.marks = this.pieces.map(([e]) => { const k = new T.Mesh(e.geometry, Person.mark); k.visible = false; k.renderOrder = 8; if (e === this.trunk) { e.add(k); } else e.parent.add(k); return k; }); this.dressUp();
    this.p = new T.Vector3(); this.v = 0; this.vf = 0; this.pitch = 0; this.crouch = 0; this.walked = 0; this.dead = 0; this.yaw = 0; this.flinch = 0; this.flash = 0;
  }
  blank() { return geo.thigh[0]; }
  gunPatch(a, b) { return s => { b(s); s.uniforms.uPaint = this.paint; a(s); }; }
  /** Live shadows from the sun, in the full look. */
  shades(on) { this.live = on; this.root.traverse(m => { if (m.isMesh) { m.castShadow = on && m.material !== Person.mark; m.receiveShadow = m.material !== Person.mark; } }); }
  static shadow() {
    if (this._s) return this._s;
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31);
    g.addColorStop(0, 'rgba(0,0,0,.8)'); g.addColorStop(.45, 'rgba(0,0,0,.42)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return this._s = new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false });
  }
  /** Points one arm: the way the upper arm goes and the way the forearm goes, each in the space of the shoulders. k blends from the rifle hold. */
  point(i, up, fore, k) { const j = JOINTS[i], a = this.sides[i]; Q1.identity().slerp(Q2.setFromUnitVectors(j.u, D1.set(...up).normalize()), k); Q3.identity().slerp(Q2.setFromUnitVectors(j.f, D2.set(...fore).normalize()), k); a.up.quaternion.copy(Q1); a.fore.quaternion.copy(Q1.invert().multiply(Q3)); }
  /** Puts a wrist at a spot, in the space of the shoulders, with the elbow hanging towards `pole`. */
  reach(i, w, pole) { const a = this.sides[i].up.position, s = [a.x, a.y, a.z], e = elbow(s, w, UPPER, FORE, pole); this.point(i, e.map((v, k) => v - s[k]), w.map((v, k) => v - e[k]), 1); }
  /** Keeps the shoulders on the body however the rifle is held. */
  shoulders(turn) { this.trunk.rotation.y = turn; this.arms.updateMatrix(); M1.copy(this.arms.matrix).invert(); JOINTS.forEach((j, i) => { D1.set(j.x, SHOULDER[1], SHOULDER[2]).applyAxisAngle(UP, turn).applyMatrix4(M1); this.sides[i].up.position.copy(D1); }); }
  /** Leans from the hips rather than the feet. */
  lean(x, y, z) { const t = this.torso; t.rotation.set(x, y, z); t.position.set(Math.sin(z) * .93, (1 - Math.cos(x) * Math.cos(z)) * .93, -Math.sin(x) * .93); }
  /** The rifle leaves their hands and tumbles to the floor. */
  drop() { const g = this.gun; this.root.updateMatrixWorld(true); this.root.attach(g); this.loose = { t: 0, p: g.position.clone(), q: g.quaternion.clone(), to: new T.Quaternion().setFromEuler(new T.Euler(0, R(-2, 2), (Math.random() < .5 ? 1 : -1) * 1.5, 'YXZ')), vx: R(-.5, .5) + Math.sin(this.fallDir) * .5, vz: R(-.9, -.1) + Math.cos(this.fallDir) * .5, vy: R(.3, 1.1) }; }
  hug() { const g = this.gun; if (this.loose) { this.loose = null; this.arms.add(g); } g.position.set(.085, .04, -.37); g.rotation.set(0, 0, 0); g.scale.setScalar(1); for (const a of this.sides) { a.up.quaternion.identity(); a.fore.quaternion.identity(); } }
  reset(x, y, z, hp) { this.hug(); this.torso.position.set(0, 0, 0); this.loading = false; this.load = 0; this.sideOn = undefined; this.p.set(x, y, z); this.hp = this.max = hp; this.dead = 0; this.v = 0; this.flinch = 0; this.first = 0; this.root.visible = this.blob.visible = true; this.tilt.rotation.set(0, 0, 0); this.tilt.position.set(0, 0, 0); this.hits = 0; this.kick = 0; this.crouch = 0; this.pitch = 0; this.vf = 0; this.arms.rotation.set(0, 0, 0); this.head.rotation.set(0, 0, 0); this.mind = null; this.ready = this.raise = 1; }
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
    for (const s of [-1, 1]) { const j = JOINTS[s > 0 ? 0 : 1]; T1('body', [j.s[0], j.s[1] - c, j.s[2]], [j.e[0], j.e[1] - c, j.e[2]], .062); T1('legs', [s * .092, .84 - c, .01], [s * .1, .1, 0], .1); }
    return best;
  }
  hit(dir, zone) { this.flinch = 1; this.flinchSide = zone === 'legs' ? .4 : 1; this.push = dir; this.first ||= performance.now(); this.hits++; }
  kill(dir) { this.seen(false); this.dead = 1e-6; this.fallDir = Math.atan2(dir.x, dir.z) - this.yaw; this.fallV = 1.1 + Math.random() * .6; this.fall = .05; this.landed = false; const back = Math.cos(this.fallDir) * .3; this.limp = [1, -1].map(s => [[s * R(.5, 1), R(-.7, .35), back * R(.6, 1)], [s * R(-.1, .9), R(-.6, .9), back * R(.2, .9)]]); this.bend = [R(.25, .7), R(.05, .35), R(-.25, .25)]; this.drop(); }
  /** Puts a gun in their hands, with a light copy for far away. */
  hold(gun, g) { if (!geo.guns.has(g)) geo.guns.set(g, [lighter(g, .0035), lighter(g, .013)]); gun.two = geo.guns.get(g); gun.whole = g; gun.geometry = gun.two[this.far ? 1 : 0]; }
  /** A swipe at someone close by. */
  swing() { this.jab = 1; }
  /** One round fired: the shoulder takes the knock. */
  shot() { this.kick = Math.min(1.4, this.kick + .7); }
  update(dt, probes) {
    // Further off, simpler versions stand in. The plain look never uses the finest.
    const gap = this.root.position.distanceTo(Person.eye), f0 = this.far, far = gap > (f0 > 1 ? 7.5 : 8.5) ? 2 : !this.live || gap > (f0 ? 2.6 : 3.1) ? 1 : 0; if (far !== this.far) { this.far = far; for (const [m] of this.pieces) m.geometry = m.two[far]; if (this.gun) this.gun.geometry = this.gun.two[far ? 1 : 0]; }
    if (this.dead) this.fallen(dt); else this.pose(dt); this.settle(probes);
  }
  fallen(dt) {
      this.dead += dt;
      // A stiff fall in the bullet's direction, a small bounce, knees giving way as it goes.
      this.fallV += (this.landed ? 0 : 6.2 * Math.sin(Math.max(.12, this.fall))) * dt; this.fall += this.fallV * dt;
      if (this.fall > 1.5) { this.fall = 1.5; if (!this.landed) { this.landed = true; this.onLand?.(this); } this.fallV = 0; }
      const f = this.fall, a = this.fallDir;
      this.tilt.rotation.set(Math.cos(a) * f, 0, -Math.sin(a) * f, 'XYZ'); this.tilt.position.y = Math.sin(f) * .13;
      // Everything goes loose: knees fold, arms fly out and the rifle falls where it may.
      const k = Math.min(1, this.dead * 3.2), e = k * k * (3 - 2 * k), [b0, b1, twist] = this.bend; this.legs[0].hip.rotation.set(b0 * k, 0, -.12 * k); this.legs[0].knee.rotation.x = -b0 * 2.1 * k; this.legs[1].hip.rotation.set(b1 * k, 0, .14 * k); this.legs[1].knee.rotation.x = -b1 * 2.2 * k;
      this.lean(-.12 * k, twist * k, twist * .3 * k); this.arms.rotation.set(0, 0, 0); this.arms.position.set(0, 1.4, 0); this.shoulders((this.sideOn ??= this.trunk.rotation.y) * (1 - k)); this.stand.rotation.y *= 1 - k; this.limp.forEach(([u, f2], i) => this.point(i, u, f2, e)); this.head.rotation.set(-.35 * k * Math.cos(a), twist * 2.2 * k, twist * k);
      const g = this.loose; if (g && g.t < 9) { g.t += dt; const y = g.p.y + g.vy * g.t - 4.9 * g.t * g.t, down = (g.vy + Math.sqrt(g.vy * g.vy + 19.6 * Math.max(0, g.p.y - .04))) / 9.8, t = Math.min(g.t, down); this.gun.position.set(g.p.x + g.vx * t, Math.max(.04, y), g.p.z + g.vz * t); this.gun.quaternion.slerpQuaternions(g.q, g.to, Math.min(1, t / down)); if (g.t > down) g.t = 9; }
      if (this.dead > 2.2) this.root.visible = this.blob.visible = false;
  }
  pose(dt) {
      const both = Math.hypot(this.v, this.vf); this.walked += both * dt; this.flinch = Math.max(0, this.flinch - dt * 5);
      const s = Math.min(1, Math.abs(this.v) / 2.6), w = this.walked * 2.6, side = Math.sign(this.v);
      this.legs.forEach((l, i) => { const q = w + i * Math.PI; l.hip.rotation.z = Math.sin(q) * .34 * s * side; l.hip.rotation.x = Math.max(0, Math.cos(q)) * .34 * s; l.knee.rotation.x = -Math.max(0, Math.cos(q)) * .75 * s - .05; });
      // Standing still, feet apart with the left one forward.
      const still = (1 - Math.min(1, both / 1.2)) * (1 - this.crouch / .5); this.legs.forEach((l, i) => { l.hip.rotation.z += (i ? .05 : -.05) * (.4 + .6 * still); l.hip.rotation.x += (i ? -.05 : .13) * still; l.knee.rotation.x -= (i ? .02 : .1) * still; });
      // Running forwards or back swings the legs the other way, and crouching folds them.
      const f1 = Math.max(-1, Math.min(1, this.vf / 3)), low = this.crouch / .5; if (this.vf || low) this.legs.forEach((l, i) => { const q = w + i * Math.PI; l.hip.rotation.x += Math.sin(q) * .62 * f1 * (1 - low * .5) + low * 1.12; l.knee.rotation.x -= Math.max(0, Math.cos(q) * Math.sign(f1)) * 1.05 * Math.abs(f1) + low * 2.1; });
      // Stopped behind cover they kneel: left foot flat in front, right knee on the floor.
      if (low > .01) { const on = (1 - Math.min(1, both / .9)) * Math.min(1, low * 5), h = .87 - this.crouch, zf = .4 * low, D = Math.min(.868, Math.hypot(h, zf)), [l, r] = this.legs, th = Math.acos(Math.min(1, (h - .055) / .42)), hk = h - .42 * Math.cos(th); l.hip.rotation.x = mixed(l.hip.rotation.x, Math.atan2(zf, h) + Math.acos(Math.min(1, (D * D - .0261) / (.84 * D))), on); l.knee.rotation.x = mixed(l.knee.rotation.x, Math.acos(Math.max(-1, Math.min(1, (.3789 - D * D) / .378))) - Math.PI, on); r.hip.rotation.x = mixed(r.hip.rotation.x, th, on); r.knee.rotation.x = mixed(r.knee.rotation.x, -th - Math.acos(Math.min(1, hk / .45)) * (1 + .28 * low), on); }
      this.tilt.position.y = Math.abs(Math.sin(w)) * .022 * s - this.crouch; this.tilt.rotation.z = -this.v * .018;
      const f = this.flinch * (this.flinchSide || 1), run = Math.min(1, both / 3.2), t = (this.time = (this.time || this.phase) + dt), breath = Math.sin(t * 1.7); this.kick *= Math.exp(-dt * 16); this.raise += (this.ready * (1 - Math.max(0, run - .75) * 1.6) - this.raise) * (1 - Math.exp(-dt * 7)); const slack = 1 - this.raise;
      this.lean(f * .09 + this.pitch * .1 - Math.max(0, this.vf) * .075 - low * .2, Math.sin(w) * .07 * s + Math.sin(w) * .06 * Math.abs(f1) + f * .16, -this.v * .012); this.torso.position.y += breath * .0025;
      // The gun comes up to the shoulder to shoot, and hangs low across the chest to walk or run.
      this.arms.rotation.set(this.pitch * .85 + low * .2 - slack * .62 + this.kick * .035 + breath * .006 + Math.sin(w * 2) * .025 * run, slack * .42 + Math.sin(w) * .05 * run, slack * .1); this.arms.position.z = this.kick * .018; this.arms.position.y = 1.4 - slack * .03; if (this.jab > 0) { this.jab -= dt * 2.1; const j = Math.sin(Math.max(0, this.jab) * Math.PI), u = Math.cos(Math.max(0, this.jab) * Math.PI); this.arms.rotation.y += j * .5 - u * j * 1.1; this.arms.rotation.x += j * .45; this.arms.position.z -= j * .1; }
      this.head.rotation.set(Math.max(0, this.vf) * .055 + this.pitch * .6 + low * .2 - this.raise * .07 - f * .2, (this.raise * -.05) + slack * Math.sin(t * .8) * .35, -this.raise * .09);
      // Reloading: the left hand takes the old magazine down to the pouches and brings a new one up.
      const turn = this.arms.rotation.y + SIDE_ON + Math.min(0, this.vf < -.5 ? .1 : 0), busy = this.mind?.reload > 0 || this.loading, hand = JOINTS.map(j => [j.w[0], j.w[1] - 1.4, j.w[2]]); this.load = busy ? (this.load || 0) + dt : 0;
      let pole = JOINTS[1].pole; if (busy) { const c = Math.min(1, this.load / .35) * (this.mind ? Math.min(1, this.mind.reload / .3) : 1), t = (this.load % 2) / 2, down = Math.sin(Math.min(1, Math.max(0, (t - .15) / .6)) * Math.PI), h = hand[1]; this.arms.rotation.x += c * .12; this.arms.rotation.z += c * .14; h[0] = mixed(h[0], mixed(.045, -.03, down), c); h[1] = mixed(h[1], mixed(-.16, -.36, down), c); h[2] = mixed(h[2], mixed(-.27, -.22, down), c); pole = [-.5, -.7, .2]; }
      this.shoulders(turn); this.reach(0, hand[0], JOINTS[0].pole); this.reach(1, hand[1], pole);
      // The hips and feet turn with the chest when standing, and straighten up to walk.
      const hip = turn * still * .8; this.stand.rotation.y = hip;
  }
  /** Puts them where they are and lights them from around there. */
  settle(probes) {
    this.root.position.copy(this.p); this.root.rotation.y = this.yaw; 
    // Indoors the soft patch of shade leans away from the lamps. Out in the sun the real shadow does most of it.
    const d = this.u.uDir.value; lampAt(this.p.x, this.p.y + 1.1, this.p.z, d, Person.tone ||= new T.Color()); const sun = Person.sunny, l = sun && this.live ? 0 : Math.min(1.1, Math.hypot(d.x, d.z) / Math.max(.3, d.y)), a = Math.atan2(d.x, d.z), w = sun && this.live ? .62 : 1; this.blob.position.set(this.p.x - Math.sin(a) * l * .42, this.p.y + .012, this.p.z - Math.cos(a) * l * .42); this.blob.rotation.z = a; this.blob.scale.set(w, w + l * .75, 1); if (sun) d.multiplyScalar(.15);
    lightAt(probes, this.p.x, this.p.z, this.u.uTop.value, this.u.uSide.value); if (Person.level < 1) { this.u.uTop.value.multiplyScalar(Person.level); this.u.uSide.value.multiplyScalar(Person.level); } const n = Person.night || 0; if (n) { this.u.uTop.value.lerp(NIGHT, n); this.u.uSide.value.lerp(NIGHT, n); }
  }
}
