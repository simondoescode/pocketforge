// The figures in the test room: dockworkers' oilskins, a wool hat and a scarf, all modelled in code.
// Each is a body and four leg pieces, with hit zones worked out from the same joints.
import * as T from './vendor/three.js';
import { solid } from './solid.js';
import { rayCapsule } from './rules.js';
import { lightAt, lampAt } from './room.js';

const COAT = [[.078, .1, .118], [.052, .054, .056], [.32, .21, .15], [.075, .13, .19], [.03, .03, .033]];   // oilskin, webbing, skin, wool, boots
const fold = (x, y, z) => (Math.sin(y * 46 + x * 17) * Math.sin(y * 23 - z * 30)) * .0045;
const bodyRods = () => [
  [0, .98, .01, 0, 1.1, .01, .155, .155, .05, 0], [-.07, 1.3, .015, .07, 1.3, .015, .15, .15, .08, 0], [-.05, 1.12, .015, .05, 1.12, .015, .145, .145, .06, 0],
  [-.15, 1.42, .02, .15, 1.42, .02, .085, .085, .05, 0], [-.062, .95, .012, -.085, .7, .015, .118, .128, .05, 0], [.062, .95, .012, .085, .7, .015, .118, .128, .05, 0], [-.05, .72, .0, .05, .72, .0, .1, .1, .05, 0],
  [-.1, 1.16, -.1, .1, 1.16, -.1, .05, .05, .02, 1], [-.09, 1.3, -.105, .09, 1.3, -.105, .045, .045, .02, 1], [0, 1.0, 0, 0, 1.02, 0, .168, .168, .01, 1],
  [0, 1.48, .01, 0, 1.53, -.002, .075, .072, .04, 3], [0, 1.625, -.012, 0, 1.655, .002, .094, .1, .03, 2], [0, 1.585, -.045, 0, 1.585, -.045, .058, .058, .03, 2], [0, 1.628, -.098, 0, 1.6, -.112, .014, .019, .02, 2], [-.05, 1.648, -.088, .05, 1.648, -.088, .017, .017, .02, 2], [-.036, 1.632, -.098, -.036, 1.632, -.098, .0135, .0135, .003, 4], [.036, 1.632, -.098, .036, 1.632, -.098, .0135, .0135, .003, 4], [0, 1.545, -.028, 0, 1.5, -.02, .085, .1, .02, 3],
  [0, 1.7, .008, 0, 1.715, .012, .104, .098, .012, 4], [0, 1.66, .006, 0, 1.672, .006, .111, .111, .006, 4],
  // Arms, bent to hold a rifle.
  [.2, 1.41, .02, .27, 1.2, -.05, .066, .055, .03, 0], [.27, 1.2, -.05, .1, 1.2, -.2, .053, .042, .02, 0], [.1, 1.2, -.2, .07, 1.22, -.23, .04, .036, .01, 4],
  [-.2, 1.41, .02, -.25, 1.24, -.16, .066, .055, .03, 0], [-.25, 1.24, -.16, .02, 1.26, -.4, .053, .042, .02, 0], [.02, 1.26, -.4, .05, 1.28, -.42, .04, .036, .01, 4],
];
const thigh = () => [[0, 0, 0, 0, -.4, .0, .078, .068, .03, 1], [0, -.2, -.01, 0, -.24, -.012, .086, .082, .02, 1]];
const shin = () => [[0, 0, 0, 0, -.33, .012, .067, .05, .02, 1], [0, -.22, .008, 0, -.34, .012, .068, .064, .008, 4], [0, -.375, -.03, 0, -.385, -.115, .055, .045, .03, 4], [0, -.385, .02, 0, -.385, .02, .052, .052, .02, 4]];

let geo; const NIGHT = new T.Color(.5, 1.05, 1.25);
function lit(m, u) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.uniforms.uDry = Person.dry;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTop, uSide, uDir; uniform float uHurt, uDry;').replace('#include <color_fragment>', '#include <color_fragment>\n// In the desert the same clothes are a little sun-bleached, but still dark enough to pick out against the walls.\ndiffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(2.5, 2., 1.55) + vec3(.03, .026, .02), uDry * (1. - step(.24, diffuseColor.r)));')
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

export class Person {
  static dry = { value: 0 };
  constructor(scene, gunGeo, gunMat) {
    geo ||= { body: solid(bodyRods(), .0135, COAT, fold), thigh: solid(thigh(), .0165, COAT, fold), shin: solid(shin(), .0165, COAT, fold) };
    this.u = { uTop: { value: new T.Color() }, uSide: { value: new T.Color() }, uDir: { value: new T.Vector3() }, uHurt: { value: 0 } };
    this.paint = { value: 0 };
    const m = lit(new T.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: 0 }), this.u);
    this.root = new T.Group(); this.tilt = new T.Group(); this.root.add(this.tilt); scene.add(this.root);
    this.torso = new T.Group(); this.torso.add(new T.Mesh(geo.body, m)); this.tilt.add(this.torso);
    const gm = lit(gunMat.clone(), this.u); gm.onBeforeCompile = this.gunPatch(gm.onBeforeCompile, gunMat.onBeforeCompile);
    const gun = new T.Mesh(gunGeo, gm); gun.position.set(.075, 1.31, -.19); this.torso.add(gun); this.gun = gun;
    this.legs = [-1, 1].map(s => {
      const hip = new T.Group(), knee = new T.Group(); hip.position.set(s * .092, .87, .01); knee.position.y = -.42;
      hip.add(new T.Mesh(geo.thigh, m), knee); knee.add(new T.Mesh(geo.shin, m)); this.tilt.add(hip); return { hip, knee };
    });
    this.blob = new T.Mesh(new T.PlaneGeometry(1.15, 1.15), Person.shadow()); this.blob.rotation.x = -Math.PI / 2; this.blob.renderOrder = 1; scene.add(this.blob);
    // The same shapes again, flat amber and drawn over everything, for when walls stop mattering.
    Person.mark ||= new T.MeshBasicMaterial({ color: 0xffa02a, transparent: true, opacity: .42, depthTest: false, depthWrite: false, fog: false, toneMapped: false }); this.marks = [[geo.body, this.torso], ...this.legs.flatMap(l => [[geo.thigh, l.hip], [geo.shin, l.knee]])].map(([g, on]) => { const k = new T.Mesh(g, Person.mark); k.visible = false; k.renderOrder = 8; on.add(k); return k; });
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
  reset(x, y, z, hp) { this.p.set(x, y, z); this.hp = this.max = hp; this.dead = 0; this.v = 0; this.flinch = 0; this.first = 0; this.root.visible = this.blob.visible = true; this.tilt.rotation.set(0, 0, 0); this.tilt.position.set(0, 0, 0); this.hits = 0; }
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
    for (const s of [-1, 1]) { T1('body', [s * .2, 1.4 - c, .02], [s * .26, 1.21 - c, -.1], .066); T1('legs', [s * .092, .84 - c, .01], [s * .1, .1, 0], .1); }
    return best;
  }
  hit(dir, zone) { this.flinch = 1; this.flinchSide = zone === 'legs' ? .4 : 1; this.push = dir; this.first ||= performance.now(); this.hits++; }
  kill(dir) { this.seen(false); this.dead = 1e-6; this.fallDir = Math.atan2(dir.x, dir.z) - this.yaw; this.fallV = 1.1 + Math.random() * .6; this.fall = .05; this.landed = false; }
  update(dt, probes, eye) {
    if (this.dead) {
      this.dead += dt;
      // A stiff fall in the bullet's direction, a small bounce, knees giving way as it goes.
      this.fallV += (this.landed ? 0 : 6.2 * Math.sin(Math.max(.12, this.fall))) * dt; this.fall += this.fallV * dt;
      if (this.fall > 1.5) { this.fall = 1.5; if (!this.landed) { this.landed = true; this.onLand?.(this); } this.fallV = 0; }
      const f = this.fall, a = this.fallDir;
      this.tilt.rotation.set(Math.cos(a) * f, 0, -Math.sin(a) * f, 'XYZ'); this.tilt.position.y = Math.sin(f) * .13;
      const k = Math.min(1, this.dead * 3.2); this.legs[0].hip.rotation.x = .5 * k; this.legs[0].knee.rotation.x = -1.05 * k; this.legs[1].hip.rotation.x = .16 * k; this.legs[1].knee.rotation.x = -.35 * k;
      this.torso.rotation.set(-.12 * k, .25 * k, 0);
      if (this.dead > 2.2) this.root.visible = this.blob.visible = false;
    } else {
      const both = Math.hypot(this.v, this.vf); this.walked += both * dt; this.flinch = Math.max(0, this.flinch - dt * 5);
      const s = Math.min(1, Math.abs(this.v) / 2.6), w = this.walked * 2.6, side = Math.sign(this.v);
      this.legs.forEach((l, i) => { const q = w + i * Math.PI; l.hip.rotation.z = Math.sin(q) * .34 * s * side; l.hip.rotation.x = Math.max(0, Math.cos(q)) * .34 * s; l.knee.rotation.x = -Math.max(0, Math.cos(q)) * .75 * s - .05; });
      // Running forwards or back swings the legs the other way, and crouching folds them.
      const f1 = Math.max(-1, Math.min(1, this.vf / 3)), low = this.crouch / .5; if (this.vf || low) this.legs.forEach((l, i) => { const q = w + i * Math.PI; l.hip.rotation.x += Math.sin(q) * .62 * f1 * (1 - low * .5) + low * 1.12; l.knee.rotation.x -= Math.max(0, Math.cos(q) * Math.sign(f1)) * 1.05 * Math.abs(f1) + low * 2.1; });
      this.tilt.position.y = Math.abs(Math.sin(w)) * .022 * s - this.crouch; this.tilt.rotation.z = -this.v * .018;
      const f = this.flinch * (this.flinchSide || 1); this.gun.rotation.x = this.pitch * .6; this.torso.rotation.set(f * .07 + this.pitch * .05 - Math.max(0, this.vf) * .012, Math.sin(w) * .05 * s + f * .1, 0);
    }
    this.root.position.copy(this.p); this.root.rotation.y = this.yaw; 
    // Indoors the soft patch of shade leans away from the lamps. Out in the sun the real shadow does most of it.
    const d = this.u.uDir.value; lampAt(this.p.x, this.p.y + 1.1, this.p.z, d, Person.tone ||= new T.Color()); const sun = Person.sunny, l = sun && this.live ? 0 : Math.min(1.1, Math.hypot(d.x, d.z) / Math.max(.3, d.y)), a = Math.atan2(d.x, d.z), w = sun && this.live ? .62 : 1; this.blob.position.set(this.p.x - Math.sin(a) * l * .42, this.p.y + .012, this.p.z - Math.cos(a) * l * .42); this.blob.rotation.z = a; this.blob.scale.set(w, w + l * .75, 1); if (sun) d.multiplyScalar(.15);
    lightAt(probes, this.p.x, this.p.z, this.u.uTop.value, this.u.uSide.value); const n = Person.night || 0; if (n) { this.u.uTop.value.lerp(NIGHT, n); this.u.uSide.value.lerp(NIGHT, n); }
  }
}
