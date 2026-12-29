// The set, the light and the puppets. Hens and the dog hang on joints (rig.js), and everything moves on every frame.
import * as T from './vendor/three.js';
import { AT, TREES, TICK, TILT, ground, camera, EYE } from './land.js';
import { dice, OPEN, EACH } from './rules.js';
import { JOINTS, HEN, DOG, REST, joints, undo, join, hen, dog, mirror } from './rig.js';

// Sharpness limits, from the best phones down to slow tablets.
export const DETAIL = [
  { ratio: 2.5, most: 2.6e6, shadow: 2048, marks: 1, lens: 1 },
  { ratio: 1.8, most: 1.6e6, shadow: 2048, marks: 1, lens: 1 },
  { ratio: 1.4, most: 1.0e6, shadow: 1024, marks: 1 },
  { ratio: 1.1, most: 0.72e6, shadow: 1024, marks: 0 },
  { ratio: 0.9, most: 0.45e6, shadow: 0, marks: 0 }
];
export const HENS = [0xf3e6cf, 0xc9743a, 0xe2b565, 0x7f93a6, 0xa5563c].map(h => new T.Color(h));
const GOLD = new T.Color(0xf2b632), SMOKE = new T.Color(0xd8cdbc), UP = new T.Vector3(0, 1, 0), lerp = (a, b, t) => a + (b - a) * t, ROWS = 64, TAU = Math.PI * 2;
const hold = new T.Matrix4(), quat = new T.Quaternion(), quat2 = new T.Quaternion(), vec = new T.Vector3(), size = new T.Vector3();

// Thumb smears and finger whorls, kept as slopes so the shader can tilt the surface with them.
function prints() {
  const n = 256, h = new Float32Array(n * n), r = dice(77), wrap = d => d - n * Math.round(d / n);
  for (let k = 0; k < 46; k++) {
    const x = r() * n, y = r() * n, R = r.in(20, 40), a = r() * 6.28, c = Math.cos(a), s = Math.sin(a), whorl = k < 30, deep = r.in(0.5, 1);
    for (let j = -44; j <= 44; j++) for (let i = -44; i <= 44; i++) {
      const u = (i * c + j * s) / R, v = (-i * s + j * c) / (R * 0.68), d = Math.hypot(u, v); if (d > 1) continue;
      const m = (1 - d * d) ** 1.5, at = ((y + j | 0) + n * 2) % n * n + ((x + i | 0) + n * 2) % n;
      h[at] += whorl ? m * deep * 0.5 * Math.sin((Math.hypot(u * 1.0, v + 0.25 * u * u) * 34)) - m * 0.7 * deep : -m * 0.9 * deep;
    }
  }
  const out = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const at = (a, b) => h[((b + n) % n) * n + (a + n) % n], i = (y * n + x) * 4;
    out[i] = Math.max(0, Math.min(255, 128 + (at(x + 1, y) - at(x - 1, y)) * 95)); out[i + 1] = Math.max(0, Math.min(255, 128 + (at(x, y + 1) - at(x, y - 1)) * 95)); out[i + 2] = Math.max(0, Math.min(255, 128 + h[y * n + x] * 50)); out[i + 3] = 255;
  }
  const t = new T.DataTexture(out, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// Vertices of a jointed model: each hangs on one joint, or bends between two. hang is the row of its pose and how dented it is.
const JOINTED = `
  uniform sampler2D bones; attribute vec4 bone; attribute vec2 hang;
  mat4x3 one(float b) { ivec2 at = ivec2(int(b + .5) * 3, int(hang.x + .5)); vec4 a = texelFetch(bones, at, 0), c = texelFetch(bones, at + ivec2(1, 0), 0), d = texelFetch(bones, at + ivec2(2, 0), 0); return mat4x3(a.x, c.x, d.x, a.y, c.y, d.y, a.z, c.z, d.z, a.w, c.w, d.w); }
  mat4x3 joint() { mat4x3 m = one(bone.x); return bone.z > .5 ? m * (1. - bone.z / 255.) + one(bone.y) * (bone.z / 255.) : m; }
`;

// ---- poses ----  Ages are in twelfths of a second. A walk or a wingbeat takes six.
const SET = joints(), MOVE = new Float64Array(12);
const walk = t => { const a = t / 6 * TAU, s = Math.sin(a), c = Math.cos(a), n = Math.cos(2 * a); return { yaw: 1.02, head: -0.62, legL: s * 0.75, legR: -s * 0.75, liftL: Math.max(0, c) * 0.13, liftR: Math.max(0, -c) * 0.13, bob: 0.035 * Math.abs(c), lean: -0.08 + 0.05 * n, roll: 0.05 * s, wingL: 0.2 + 0.08 * s, wingR: 0.2 - 0.08 * s, sweepL: -s * 0.3, sweepR: s * 0.3, tip: 0.07 * n, brow: 0.16, browUp: 0.01, quick: 32 }; };
const flap = t => { const a = t / 6 * TAU, w = 0.15 + 0.98 * Math.cos(a), k = 0.25 * Math.sin(a * 0.5); return { fly: 1, yaw: 1.12, head: -0.6, lean: 0.62, tip: -0.5, wingL: w, wingR: w, legL: 0.9 + k, legR: 0.9 - k, brow: -0.4, browUp: 0.03, eye: 1.12, beak: 0.35, bob: -0.05 * Math.sin(a), quick: 40 }; };
const peek = (f, t) => { if (f === 0) return { wingL: 1.9 + 0.15 * Math.sin(t * 1.3), wingR: 1.9 - 0.15 * Math.sin(t * 1.3), browUp: 0.03, brow: 0.28, tongue: 1, beak: 0.5, tip: 0.05, roll: 0.1 * Math.cos(t * 0.6) }; if (f === 2) return { wingL: 0.3, wingR: 2.4 + 0.25 * Math.sin(t * 1.2), brow: 0.42, beak: 0.15, head: 0.25, roll: 0.06 }; const k = Math.sin(t * 1.3); return { wingL: 2.25 + 0.3 * k, wingR: 2.25 - 0.3 * k, browUp: 0.05, brow: -0.35, eye: 1.18, beak: 0.48 + 0.12 * k, roll: -0.12 * k }; };
const PROUD = { yaw: 0.52, head: -0.47, lean: -0.22, wingL: 0.75, wingR: 0.75, sweepL: 0.5, sweepR: 0.5, legR: -0.2, brow: 0.22, browUp: 0.02, beak: 0.25, neck: 0.03, quick: 14 };
const SLIP = { yaw: 0.8, head: -0.5, sit: 1, bob: -0.2, lean: -0.35, wingL: 1.7, wingR: 1.7, brow: -0.45, browUp: 0.05, eye: 1.2, beak: 0.5 };
const OUCH = { wingL: 1.8, wingR: 1.8, eye: 1.35, browUp: 0.09, brow: -0.5, beak: 0.7 }, CROSS = { wingL: 0.85, wingR: 0.85, sweepL: 0.4, sweepR: 0.4, brow: 0.62, browUp: -0.02, beak: 0.2, tip: 0.1, quick: 16 };

export class Stage {
  constructor(canvas, level = 0) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.deep = !!r.getContext().getExtension('EXT_color_buffer_float'); r.toneMapping = 7; r.toneMappingExposure = 1.12; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(30, 1, 0.5, 220); this.cam.rotation.order = 'YXZ'; this.scene.fog = new T.Fog(0xe0b080, 30, 130);
    this.level = level; this.pan = 0; this.bits = []; this.dirty = true; this.shake = 0; this.dusk = -1; this.shot = null;
    this.bones = new Float32Array(ROWS * JOINTS * 12); this.boneMap = new T.DataTexture(this.bones, JOINTS * 3, ROWS, T.RGBAFormat, T.FloatType); this.boneMap.magFilter = this.boneMap.minFilter = T.NearestFilter; this.boneMap.needsUpdate = true; this.rows = 0; this.poses = new WeakMap(); this.beats = 0;
    this.u = { prints: { value: prints() }, bones: { value: this.boneMap }, rim: { value: new T.Color() }, lamp: { value: 0 }, key: { value: new T.Vector3() }, sheen: { value: new T.Color() }, marks: { value: 1 }, rich: { value: 1 } };
    this.sun = new T.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; this.sun.shadow.bias = -0.0012; this.sun.shadow.normalBias = 0.05; this.sky = new T.HemisphereLight(0xffffff, 0x806040, 1); this.glow = new T.PointLight(0xffa850, 0, 22, 1.6); this.glow.position.set(AT.barn.x, 2.6, AT.barn.z + 6.5);
    const c = this.sun.shadow.camera; c.left = -26; c.right = 26; c.top = 15; c.bottom = -15; c.near = 1; c.far = 90;
    this.scene.add(this.sun, this.sun.target, this.sky, this.glow); this.sun.target.position.set(0, 0, -19);
    this.material = this.clay(); this.jointed = this.clay(true); this.shade = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); this.shade.onBeforeCompile = s => { s.uniforms.bones = this.u.bones; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + JOINTED).replace('#include <begin_vertex>', `mat4x3 jm = joint(); vec3 transformed = jm * vec4(position - vec3(0., 0., bone.w * .14 * hang.y), 1.);`); }; this.models = {}; this.crowd = {}; this.lens = this.glass(); this.kick = 0; this.near = 1;
  }

  // One material for everything: warm clay with finger marks, dark creases and a bright edge on the birds.
  clay(rig = false) {
    const m = new T.MeshLambertMaterial({ color: 0xffffff }); if (rig) m.defines = { RIG: 1 };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec4 paint; attribute float tint; attribute vec4 skin;
        varying vec4 vPaint; varying vec4 vSkin; varying float vTint; varying vec3 vObj, vN0, vA, vB, vC;` + (rig ? JOINTED : ''))
        .replace('#include <beginnormal_vertex>', rig ? 'mat4x3 jm = joint(); vec3 objectNormal = mat3(jm) * normal;' : '#include <beginnormal_vertex>')
        .replace('#include <begin_vertex>', `${rig ? 'vec3 transformed = jm * vec4(position - vec3(0., 0., bone.w * .14 * hang.y), 1.);' : '#include <begin_vertex>'}
        vPaint = paint; vTint = tint; vSkin = skin; vObj = position; vN0 = normal;
        mat3 iM = mat3(instanceMatrix);
        #ifdef RIG
        iM = iM * mat3(jm); vObj *= 1.15;
        #else
        vObj *= length(iM[1]);
        #endif
        float iS = 1. / max(1e-4, length(iM[1])); vA = normalMatrix * iM[0] * iS; vB = normalMatrix * iM[1] * iS; vC = normalMatrix * iM[2] * iS;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D prints; uniform float lamp, marks, rich; uniform vec3 rim, key, sheen;
        varying vec4 vPaint; varying vec4 vSkin; varying float vTint; varying vec3 vObj, vN0, vA, vB, vC;`)
        .replace('#include <color_fragment>', `vec3 base = vPaint.rgb * vPaint.rgb; base = mix(base, base * vSkin.rgb * 1.12, clamp(vTint, 0., 1.)); diffuseColor.rgb = base;`)
        .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        float smear = 0.;
        if (marks > .5) {
          vec3 n0 = normalize(vN0), w = pow(abs(n0), vec3(4.)); w /= w.x + w.y + w.z; vec3 q = vObj * .82;
          vec3 a = texture2D(prints, q.zy).xyz - .5, b = texture2D(prints, q.xz).xyz - .5, c = texture2D(prints, q.xy).xyz - .5;
          vec3 g = w.x * vec3(0., a.y, a.x) + w.y * vec3(b.x, 0., b.y) + w.z * vec3(c.x, c.y, 0.);
          smear = w.x * a.z + w.y * b.z + w.z * c.z; vec3 no = n0 - g * .8; normal = normalize(vA * no.x + vB * no.y + vC * no.z);
          diffuseColor.rgb *= 1. + smear * .22;
        }`)
        .replace('#include <opaque_fragment>', `float ao = vPaint.a; vec3 V = normalize(vViewPosition); float edge = pow(1. - clamp(dot(normal, V), 0., 1.), 3.);
        outgoingLight = reflectedLight.indirectDiffuse * ao + reflectedLight.directDiffuse * mix(ao, 1., .45);
        vec3 H = normalize(key + V); outgoingLight += sheen * pow(max(dot(normal, H), 0.), 22.) * .16 * ao;
        // Light soaks into clay and comes out warmer: a soft glow where the light turns to shade, and through thin edges lit from behind.
        if (rich > .5) { float nl = dot(normal, key), turn = (nl + .08) / .42, soft = clamp(vTint, 0., 1.) * .55 + .45; vec3 deep = pow(base, vec3(.62, .9, 1.15));
        outgoingLight += deep * sheen * vec3(1., .5, .32) * exp(-turn * turn) * .34 * soft * ao; outgoingLight += deep * sheen * pow(clamp(-dot(V, key) * .6 + .4, 0., 1.), 2.) * edge * .9 * soft; }
        // Three lights, as on a film set: the sun is the key, the sky fills, and this one sits high behind to pick out the edges.
        float back = .4 + .9 * clamp(dot(normal, normalize(vec3(-key.x * .8, .75, -.35))), 0., 1.);
        outgoingLight += rim * edge * back * (.12 + vSkin.w * .95) * ao; if (vTint < -.5) outgoingLight = mix(outgoingLight, vec3(2.1, 1.05, .32) * vPaint.g * 1.5, lamp);
        #include <opaque_fragment>`);
    };
    return m;
  }

  async load(url) {
    const res = await fetch(url); if (!res.ok) throw new Error('models');
    let raw = await res.arrayBuffer(); if (new Uint8Array(raw, 0, 2).join() === '31,139') raw = await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();   // some servers unpack it themselves
    const head = new DataView(raw).getUint32(0, true), table = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, head))), off = 4 + head;
    for (const [name, m] of Object.entries(table)) {
      const p = new Int16Array(raw, off + m.p, m.n * 4), q = new Int8Array(raw, off + m.q, m.n * 4), c = new Uint8Array(raw, off + m.c, m.n * 4), x = new Uint16Array(raw, off + m.x, m.i);
      for (let i = 4; i < p.length; i++) p[i] += p[i - 4]; for (let i = 1; i < x.length; i++) x[i] += x[i - 1];   // stored as steps
      const pos = new Float32Array(m.n * 3), nor = new Int8Array(m.n * 4), tint = new Int8Array(m.n);
      for (let i = 0; i < m.n; i++) { for (let k = 0; k < 3; k++) { pos[i * 3 + k] = p[i * 4 + k] / 32760 * m.size; nor[i * 4 + k] = q[i * 4 + k]; } tint[i] = q[i * 4 + 3]; }
      this.models[name] = this.shape(pos, nor, c, tint, x);
      if (m.b !== undefined) this.models[name].setAttribute('bone', new T.BufferAttribute(new Uint8Array(raw, off + m.b, m.n * 4), 4, false));
      if (name === 'ghost') { const fp = pos.slice(), fn = nor.slice(), fx = x.slice(); for (let i = 0; i < m.n; i++) { fp[i * 3] *= -1; fn[i * 4] *= -1; } for (let i = 0; i < fx.length; i += 3) { const t = fx[i]; fx[i] = fx[i + 1]; fx[i + 1] = t; } this.models[name + '<'] = this.shape(fp, fn, c, tint, fx); }
    }
    this.build(); this.resize();
  }
  shape(pos, nor, paint, tint, idx) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, nor.length / (pos.length / 3), true)); g.setAttribute('paint', new T.BufferAttribute(paint, 4, true)); g.setAttribute('tint', new T.BufferAttribute(tint, 1, true)); g.setIndex(new T.BufferAttribute(idx, 1)); g.computeBoundingSphere(); return g; }
  // A pool of copies of one model.
  pool(name, most, geo = this.models[name], shadow = true) {
    const g = new T.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index); g.boundingSphere = geo.boundingSphere;
    const skin = new T.InstancedBufferAttribute(new Float32Array(most * 4).fill(1), 4); skin.setUsage(T.DynamicDrawUsage); g.setAttribute('skin', skin);
    const rig = !!geo.attributes.bone, m = new T.InstancedMesh(g, rig ? this.jointed : this.material, most); m.count = 0; if (rig) { m.hang = new T.InstancedBufferAttribute(new Float32Array(most * 2), 2); m.hang.setUsage(T.DynamicDrawUsage); g.setAttribute('hang', m.hang); m.customDepthMaterial = this.shade; } m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = true; m.skin = skin; m.most = most; this.scene.add(m); return m;
  }
  put(m, x, y, z, s, ry = 0, rz = 0, rx = 0, col = null, rim = 0) {
    if (m.count >= m.most) return; quat.setFromAxisAngle(UP, ry); if (rz || rx) { quat2.setFromAxisAngle(vec.set(0, 0, 1), rz); quat.multiply(quat2); quat2.setFromAxisAngle(vec.set(1, 0, 0), rx); quat.multiply(quat2); }
    typeof s === 'number' ? size.set(s, s, s) : size.set(...s); hold.compose(vec.set(x, y, z), quat, size); const i = m.count++; m.setMatrixAt(i, hold); m.skin.setXYZW(i, col ? col.r : 1, col ? col.g : 1, col ? col.b : 1, rim); m.instanceMatrix.needsUpdate = m.skin.needsUpdate = true;
  }

  build() {
    const fixed = (name, spots, shadow = true) => { const m = this.pool(name, spots.length, undefined, shadow); for (const s of spots) this.put(m, ...s); m.computeBoundingSphere?.(); m.frustumCulled = true; return m; }, G = ground, r = dice(12);
    this.scene.add(this.land()); this.scene.add(this.dome());
    fixed('barn', [[AT.barn.x, 0, AT.barn.z, 1]]); fixed('coop', [[AT.coop.x, 0, AT.coop.z, 1, 0.25]]); fixed('mill', [[AT.windmill.x, AT.windmill.hub - 5, AT.windmill.z, 1]], false); fixed('tower', [[AT.tower.x, G(AT.tower.x, AT.tower.z) * 0 + 0, AT.tower.z, 1]], false);
    fixed('tractor', [[AT.tractor.x, 0, AT.tractor.z, 1]]); fixed('hedge', [[-19.5, 0, AT.hedge.z, 1]]); fixed('wall', [[-16.3, 0, AT.wall.z, 1]]); fixed('bale', [[AT.bale.x, 0, AT.bale.z, 1], [6.9, 0, -21.6, 1, 0.5], [7.4, 0, -20.3, 0.9, 1.2]]); fixed('barrel', [[AT.barrel.x, 0, AT.barrel.z + 0.25, 1], [1.2, 0, -22.4, 0.95, 1], [-19.8, 0, -18.6, 0.9]]); fixed('trough', [[AT.trough.x, 0, AT.trough.z, 1]]);
    fixed('post', [[AT.line.x0, 0, AT.line.z, 1], [AT.line.x1, 0, AT.line.z, 1]]); fixed('hub', [[AT.windmill.x, AT.windmill.hub, AT.windmill.front, 1.2]], false); fixed('sign', [[2.2, 0, -14.2, 1, -0.1]]);
    fixed('oak', TREES.map(([x, z, s], i) => [x, G(x, z) - 0.05, z, s, i]));
    fixed('poplar', Array.from({ length: 30 }, (_, i) => { const row = i % 3, x = -58 + i * 4.1 + r() * 2.4, z = -52 - row * 8 - r() * 4; return [x, G(x, z) - 0.1, z, 0.85 + r() * 0.5, r() * 6]; }), false);
    const rails = []; for (let i = 0; i < 26; i++) { const x = -25 + i * 2.02; if (x < -10 && x > -29 || x > -1 && x < 9.3) continue; rails.push([x, 0, -30.4, 1, r.in(-0.05, 0.05)]); } for (const x of [18.6, 20.6, 22.6]) rails.push([x, 0, -14.6, 1, r.in(-0.05, 0.05)]); fixed('fence', rails);
    const tufts = [], fl = this.pool('flower', 46, undefined, false); for (let i = 0; i < 130; i++) { const near = i < 50, x = r.in(-24, 24), z = near ? r.in(-8.6, -4.5) : r.in(-29, -12.4); if (z > -12.2 && z < -9) continue; tufts.push([x, G(x, z), z, r.in(0.8, 1.7), r() * 6]); if (i % 3 === 0) this.put(fl, x + 0.3, G(x, z), z + 0.15, r.in(0.9, 1.3), r.in(-0.5, 0.5), 0, 0, r.pick([HENS[0], GOLD, new T.Color(0xe58a9a)])); } fixed('tuft', tufts, false);
    this.clouds = fixed('cloud', [[-30, 17, -95, 3.4], [24, 22, -98, 2.8], [62, 16, -80, 3], [-72, 20, -70, 3.2]], false);
    for (const n of ['sail', 'cloth']) this.crowd[n] = this.pool(n, 4, undefined, false);
    for (const n of ['bell', 'sheet', 'crow']) this.crowd[n] = this.pool(n, 1); this.crowd.peg = this.pool('peg', 2); this.crowd.balloon = this.pool('balloon', 1); this.crowd.crumb = this.pool('crumb', 90, undefined, false); this.crowd.feather = this.pool('feather', 50, undefined, false); this.crowd.puff = this.pool('puff', 40, undefined, false); this.crowd.drop = this.pool('drop', 60, undefined, false); this.crowd.cork = this.pool('cork', 14, undefined, false); this.crowd.feed = this.pool('cork', 8, undefined, false); for (const n of ['barrel2', 'stock']) this.crowd[n] = this.pool(n, 1, undefined, false); for (const n of ['feed', 'barrel2', 'stock']) this.crowd[n].receiveShadow = false;
    this.crowd.hen = this.pool('hen', 48); this.crowd.henfar = this.pool('henfar', 48, undefined, false); this.crowd.hennear = this.pool('hennear', 3, undefined, false); for (const n of ['dog', 'ghost', 'ghost<']) this.crowd[n] = this.pool(n, 2);
    this.touch = this.blots(110); const under = (x, z, w, d, k = 0.68) => this.blot(x, z, w, d, k); under(AT.barn.x, AT.barn.z, 4.9, 3.9, 0.62); under(AT.coop.x, AT.coop.z, 2.2, 1.7); under(AT.tractor.x, AT.tractor.z, 2.3, 1.2); under(-19.5, AT.hedge.z, 9.2, 1.3); under(-16.3, AT.wall.z, 4.1, 0.55); under(AT.bale.x, AT.bale.z, 1.3, 0.8); under(6.9, -21.6, 1.3, 1); under(7.4, -20.3, 1.1, 1.1); under(AT.barrel.x, AT.barrel.z + 0.25, 0.7, 0.65); under(1.2, -22.4, 0.7, 0.65); under(AT.trough.x, AT.trough.z, 1.45, 0.65); under(2.2, -14.2, 0.24, 0.2); under(AT.scarecrow.x, AT.scarecrow.z, 0.26, 0.22); for (const x of [AT.line.x0, AT.line.x1]) under(x, AT.line.z, 0.28, 0.24); for (const [x, z, s] of TREES) under(x, z, 0.75 * s, 0.6 * s); this.fixedBlots = this.touch.count;
    this.flash = this.spark(); this.scene.add(this.flash); this.mud = this.puddle(); this.scene.add(this.mud);
  }
  land() {
    const X = 150, Z = 104, pos = [], paint = [], idx = [], smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    const GRASS = [128, 146, 76], LUSH = [88, 122, 72], DIRT = [198, 152, 106], CROPS = [[196, 166, 82], [122, 142, 64], [150, 118, 70], [88, 120, 66], [208, 184, 104], [136, 150, 82]], n = (x, z) => 0.5 + 0.25 * Math.sin(x * 0.9 + z * 0.4) + 0.25 * Math.sin(x * 0.31 - z * 1.1 + 2);
    for (let j = 0; j <= Z; j++) for (let i = 0; i <= X; i++) {
      const k = j / Z, z = 3 - 85 * (0.45 * k + 0.55 * k * k), w = 34 + (3 - z) * 0.72, x = (i / X * 2 - 1) * w, y = ground(x, z); pos.push(x, y - 0.0 + 0.03 * Math.sin(x * 2.1) * Math.sin(z * 2.7), z);
      let c = mix(LUSH, GRASS, n(x, z)); const road = smooth(-12.6, -11.6, z) * (1 - smooth(-9.2, -8.2, z)), yard = smooth(-1.5, 1, x) * (1 - smooth(8, 11, x)) * smooth(-24, -22.5, z) * (1 - smooth(-12, -10, z)) * 0.85; c = mix(c, DIRT, Math.min(1, Math.max(road, yard) * (0.75 + 0.4 * n(z * 2, x * 2))));
      if (z < -40) { const a = Math.floor((x + z * 0.35 + 200) / 13), b = Math.floor((z - x * 0.12 + 200) / 9), f = CROPS[((a * 7 + b * 13) % 6 + 6) % 6], u = ((x + z * 0.35 + 200) / 13) % 1, v = ((z - x * 0.12 + 200) / 9) % 1, line = Math.min(u, 1 - u) < 0.035 || Math.min(v, 1 - v) < 0.06; c = mix(c, line ? [62, 88, 50] : f, smooth(-40, -44, z)); }
      const g = 0.96 + 0.08 * Math.sin(x * 5.3 + z * 3.1); paint.push(...c.map(v => Math.round(Math.min(255, v * g))), 255);
    }
    for (let j = 0; j < Z; j++) for (let i = 0; i < X; i++) { const a = j * (X + 1) + i, b = a + X + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = this.shape(new Float32Array(pos), new Int8Array(pos.length / 3 * 4), new Uint8Array(paint), new Int8Array(pos.length / 3), new Uint16Array(idx)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(pos.length), 3)); g.computeVertexNormals(); g.setAttribute('skin', new T.InstancedBufferAttribute(new Float32Array([1, 1, 1, 0]), 4));
    const m = new T.InstancedMesh(g, this.material, 1); m.setMatrixAt(0, hold.identity()); m.receiveShadow = true; m.frustumCulled = false; return m;
  }
  // Soft dark patches where things meet the ground, so they sit on it. Cheap enough for every device.
  blots(most) {
    const g = new T.PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2); const dark = new T.InstancedBufferAttribute(new Float32Array(most), 1); dark.setUsage(T.DynamicDrawUsage); g.setAttribute('dark', dark);
    const m = new T.InstancedMesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'attribute float dark;varying vec2 v;varying float k;void main(){v=position.xz;k=dark;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;varying float k;void main(){vec2 q=v*v;float r=pow(dot(q,q),.25);gl_FragColor=vec4(.07,.035,.05,k*smoothstep(1.,.35,r));}' }), most);
    m.count = 0; m.frustumCulled = false; m.dark = dark; this.scene.add(m); return m;
  }
  blot(x, z, w, d, k) { const m = this.touch; if (k <= 0.01 || m.count >= 110) return; hold.makeScale(w * 1.25, 1, d * 1.25).setPosition(x, ground(x, z) + 0.045, z); m.setMatrixAt(m.count, hold); m.dark.setX(m.count++, k); m.instanceMatrix.needsUpdate = m.dark.needsUpdate = true; }
  // The flash at the end of the popgun: a ragged star that is gone in a blink.
  spark() { const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: 2, uniforms: { k: { value: 0 }, spin: { value: 0 }, tone: { value: new T.Color() } }, vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float k,spin;uniform vec3 tone;void main(){float a=atan(v.y,v.x)+spin,r=length(v),s=.42+.34*pow(abs(cos(a*3.5)),3.)+.2*pow(abs(cos(a*2.+1.)),6.);float f=smoothstep(s,s*.35,r),c=smoothstep(.42,.05,r);gl_FragColor=vec4((tone*f+vec3(1.,.9,.7)*c*1.6)*k,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); m.visible = false; m.renderOrder = 9; m.frustumCulled = false; return m; }
  // The camera's lens, on phones that can spare the time: the hills and the flowers by the camera go soft, as they would on a tabletop set.
  // Everything you can shoot stays sharp. Colours arrive here untouched and are developed at the end.
  glass() {
    const m = new T.Mesh(new T.BufferGeometry(), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { pic: { value: null }, far: { value: null }, px: { value: new T.Vector2() }, near: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 v;uniform sampler2D pic,far;uniform vec2 px;uniform float near;
      float blur(vec2 p){float z=110./(220.-texture2D(far,p).x*219.5);return max(smoothstep(60.,92.,z)*.8,smoothstep(9.4,6.2,z)*near*step(3.,z));}
      void main(){float c=blur(v);vec3 sum=texture2D(pic,v).rgb;float all=1.;
        if(c>.02){for(int i=0;i<20;i++){float f=float(i)+.5,a=f*2.39996,r=sqrt(f/20.)*c;vec2 q=v+vec2(cos(a),sin(a))*r*px;float w=clamp(blur(q)/max(r,.05),0.,1.);sum+=texture2D(pic,q).rgb*w;all+=w;}}
        vec2 d=(v-.5)*vec2(1.,.85);gl_FragColor=vec4(sum/all*(1.-.55*dot(d,d)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
    m.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); m.frustumCulled = false; const s = new T.Scene(); s.add(m); return { scene: s, u: m.material.uniforms, target: null };
  }
  // The popgun comes up from below to be reloaded, side on, in front of everything. It sits in front of the camera, so it is placed after the camera has moved.
  gun(round) {
    const C = this.crowd, f = round?.fill; C.barrel2.count = C.stock.count = C.feed.count = 0; if (!round || !(round.reloading > 0)) return;
    const t = f.long - round.reloading, end = f.long, ease = (a, b) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); }, far = 1.7, half = far * Math.tan(this.cam.fov / 114.6);
    const since = t - (OPEN + f.fed * EACH), bump = f.fed ? Math.exp(-since * 16) * Math.sin(Math.min(3.14, since * 30)) : 0, snap = t - (end - 0.26), kick = snap > 0 ? Math.exp(-snap * 14) * Math.cos(snap * 40) : 0;
    const wide = Math.min(0.42, half * this.cam.aspect * 0.8), up = ease(0, 0.24) - ease(end - 0.17, end), y = -half * (1 - 290 / this.h) + wide * 0.2 - (1 - up) * 0.75 - bump * 0.018 + kick * 0.02;
    const bend = 1.32 * (ease(0.18, 0.4) + 0.12 * Math.sin(Math.max(0, Math.min(1, (t - 0.36) / 0.2)) * 3.14)) * (1 - Math.min(1, Math.max(0, (t - end + 0.34) / 0.08)) ** 2) + bump * 0.05 - (snap > 0 ? kick * 0.04 : 0);
    // Everything hangs on the camera: across, up, towards you, with a slight turn to show the side.
    const base = this.gunAt ||= new T.Matrix4(), part = this.gunPart ||= new T.Matrix4(), turnBy = (x, y0, z) => hold.makeRotationFromEuler(this.gunTurn ||= new T.Euler()).setPosition(x, y0, z);
    this.gunTurn ||= new T.Euler(); this.gunTurn.set(0.16, 0.22, -0.1 - 0.2 * (1 - up) + kick * 0.05); base.copy(this.cam.matrixWorld).multiply(turnBy(-0.02, y, -far)).scale(size.set(wide, wide, wide));
    const place = (m, x, y0, z, rz, s, col) => { if (m.count >= m.most) return; this.gunTurn.set(0, 0, rz); part.copy(base).multiply(turnBy(x, y0, z)).scale(size.set(s, s, s)); const i = m.count++; m.setMatrixAt(i, part); m.skin.setXYZW(i, col?.r ?? 1, col?.g ?? 1, col?.b ?? 1, 0.45); m.instanceMatrix.needsUpdate = m.skin.needsUpdate = true; };
    const hx = 0, hy = -0.13, c = Math.cos(bend), s = Math.sin(bend), at = (x, y0) => [hx + c * (x - hx) - s * (y0 - hy), hy + s * (x - hx) + c * (y0 - hy)]; place(C.stock, 0, 0, 0, 0, 1); const [bx, by] = at(0, 0); place(C.barrel2, bx, by, 0, bend, 1);
    for (let i = 0; i < f.n; i++) {   // each cork hops up from the tin, lines up with the barrel and slides in
      const k = (t - (OPEN + (i + 1) * EACH) + 0.3) / 0.3; if (k <= 0 || k >= 1.15) continue; const [mx, my] = at(0.46, 0), [ix, iy] = at(-0.16, 0), a = Math.min(1, k / 0.68), b = Math.min(1, Math.max(0, (k - 0.68) / 0.32)), j = 1 - (1 - a) ** 2;
      const x = b ? lerp(mx, ix, b * b) : lerp(1.7, mx, j), v = b ? lerp(my, iy, b * b) : lerp(-0.7, my, j) + Math.sin(a * 3.14) * 0.42; place(C.feed, x, v, 0.05 * (1 - b), bend - Math.PI / 2 + (1 - a) * 5, 0.175, round.gold ? GOLD : null);
    }
  }
  puddle() { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 0 }, sky: { value: new T.Color() } }, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float k;uniform vec3 sky;void main(){float a=atan(v.y,v.x),r=length(v)*(1.+.12*sin(a*3.)+.07*sin(a*7.+1.));float e=smoothstep(k,k-.08,r);gl_FragColor=vec4(mix(vec3(.16,.09,.05),sky*.6,.16+.16*v.y),e*.85);\n#include <colorspace_fragment>\n}' })); m.rotation.x = -Math.PI / 2; m.position.set(12.4, 0.06, -11.2); m.scale.set(6, 2.9, 1); m.renderOrder = 1; m.visible = false; return m; }
  dome() {
    this.air = { top: { value: new T.Color() }, low: { value: new T.Color() }, disc: { value: new T.Color() }, orb: { value: new T.Vector3() }, night: { value: 0 }, prints: this.u.prints };
    const m = new T.Mesh(new T.SphereGeometry(150, 32, 20), new T.ShaderMaterial({ side: 1, depthWrite: false, uniforms: this.air, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform vec3 top,low,disc,orb;uniform float night;uniform sampler2D prints;float H(vec2 p){return fract(sin(dot(p,vec2(41.7,289.3)))*4375.5);}
      void main(){vec3 n=normalize(d);float a=atan(n.x,-n.z),h=n.y;float br=texture2D(prints,vec2(a*.55+h*.6,h*2.6)).z-.5,b2=texture2D(prints,vec2(a*.21-h*.3,h*1.1+.4)).z-.5;float t=smoothstep(-.02,.42,h+br*.05+b2*.05);vec3 c=mix(low,top,t)*(1.+br*.09);
      vec2 g=vec2(a,h)*34.,i=floor(g),f=fract(g)-.5;float s=H(i);f-=(vec2(H(i+3.),H(i+7.))-.5)*.5;c+=night*step(.83,s)*smoothstep(.12,.05,length(f))*vec3(1.,.93,.75)*(.5+.5*H(i+9.))*smoothstep(.05,.14,h);
      float o=acos(clamp(dot(n,normalize(orb)),-1.,1.));float dm=smoothstep(.062,.058,o);c=mix(c,disc*(1.+br*.3+b2*.35),dm);c+=disc*.22*exp(-o*7.);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); m.renderOrder = -1; m.frustumCulled = false; return m;
  }

  // 0 is golden evening, 1 is blue night.
  light(k) {
    k = Math.min(1, Math.max(0, k)); if (Math.abs(k - this.dusk) < 0.004) return; this.dusk = k; this.dirty = true;
    const mix = (list) => { const x = k * (list.length - 1), i = Math.min(list.length - 2, Math.floor(x)); return new T.Color(list[i]).lerp(new T.Color(list[i + 1]), x - i); }, num = list => { const x = k * (list.length - 1), i = Math.min(list.length - 2, Math.floor(x)); return lerp(list[i], list[i + 1], x - i); };
    this.sun.color.copy(mix([0xffd49a, 0xff9a5c, 0x9db8f0])); this.sun.intensity = num([3.5, 2.7, 1.75]); const a = k < 0.6 ? lerp(-0.9, -1.25, k / 0.6) : lerp(-1.25, 0.55, (k - 0.6) / 0.4), high = num([0.62, 0.36, 0.8]);
    this.sun.position.set(Math.sin(a) * 40, high * 40, -19 + Math.cos(a) * 34); this.sky.color.copy(mix([0xbfd4ea, 0xc79ab0, 0x4a62a8])); this.sky.groundColor.copy(mix([0x9a7a50, 0x7a5048, 0x2c3050])); this.sky.intensity = num([1.35, 1.25, 1.3]);
    this.scene.fog.color.copy(mix([0xf0cf9c, 0xe09a7a, 0x33426f])); this.air.top.value.copy(mix([0x5f9fc4, 0x6f6aa6, 0x131c40])); this.air.low.value.copy(mix([0xffdc9e, 0xff9d6a, 0x3d4d85])); this.air.disc.value.copy(mix([0xfff0c0, 0xffb070, 0xfff4d8])); this.air.night.value = Math.max(0, k * 2.2 - 1.2);
    this.air.orb.value.set(-0.13, lerp(0.17, 0.055, Math.min(1, k * 2)), -1); if (k > 0.5) this.air.orb.value.set(0.2, lerp(0.02, 0.175, Math.min(1, (k - 0.5) * 2.4)), -1);
    this.u.lamp.value = Math.min(1, Math.max(0, k * 2.4 - 0.5)); this.glow.intensity = 46 * this.u.lamp.value; this.u.rim.value.copy(mix([0xffd9a0, 0xffb48c, 0xa8c0ff])); this.u.sheen.value.copy(this.sun.color); this.mud.material.uniforms.sky.value.copy(this.air.low.value);
  }
  resize() {
    const w = innerWidth, h = innerHeight, D = DETAIL[this.level], ratio = Math.min(devicePixelRatio || 1, D.ratio, Math.sqrt(D.most / (w * h))); this.r.setPixelRatio(ratio); this.r.setSize(w, h, false); this.w = w; this.h = h;
    const aspect = w / h, tall = 2 * Math.atan(Math.tan(0.27) / aspect); this.cam.aspect = aspect; this.cam.fov = Math.max(27, tall * 57.3); this.cam.updateProjectionMatrix(); this.tilt = TILT + (this.cam.fov > 40 ? (this.cam.fov - 40) * 0.005 : 0);
    this.u.marks.value = D.marks; this.u.rich.value = this.level < 4 ? 1 : 0; const sh = !!D.shadow; if (sh && this.sun.shadow.mapSize.x !== D.shadow) { this.sun.shadow.mapSize.set(D.shadow, D.shadow); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; } if (this.sun.castShadow !== sh) this.sun.castShadow = sh; this.dirty = true;
    const L = this.lens, on = !!D.lens && this.deep; if (L.target) { L.target.depthTexture.dispose(); L.target.dispose(); L.target = null; } if (on) { const W = Math.floor(w * ratio), H = Math.floor(h * ratio), z = new T.DepthTexture(W, H); L.target = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, samples: 4, depthTexture: z }); L.u.pic.value = L.target.texture; L.u.far.value = z; L.u.px.value.set(0.015 * H / W, 0.015); }
  }
  // The line of sight through a point on the screen, and how many radians one CSS pixel covers.
  aim(x, y) { this.look(); vec.set(x / this.w * 2 - 1, 1 - y / this.h * 2, 0.5).unproject(this.cam).sub(this.cam.position).normalize(); return { x: vec.x, y: vec.y, z: vec.z }; }
  get perPixel() { return this.cam.fov / 57.3 / this.h; }
  where(p) { vec.set(p.x, p.y, p.z).project(this.cam); return { x: (vec.x + 1) / 2 * this.w, y: (1 - vec.y) / 2 * this.h, on: vec.z < 1 }; }
  look() { const c = camera(this.pan); this.cam.position.set(c.x, c.y, c.z); this.cam.rotation.set(this.tilt + this.kick * this.kick * 0.012 + this.shake * Math.sin(this.shake * 90) * 0.02, -c.a, 0); this.cam.updateMatrixWorld(); }

  // ---- bits that fly off ----
  burst(p, kind, n, o = {}) { const { col = null, v = 3, up = 2.5, s = 0.1, life = 12, fall = 9, grow = 1 } = o; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = Math.random() * v; this.bits.push({ kind, x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * q, vy: up * (0.4 + Math.random()), vz: Math.sin(a) * q * 0.5 + 0.6, s: s * (0.6 + Math.random() * 0.8), col, life: life * (0.7 + Math.random() * 0.6), fall, r: Math.random() * 6, w: (Math.random() - 0.5) * 9, grow }); } }
  fire(from, to, gold) { this.shot = { from, to, t: 0, gold }; this.kick = 1; const f = this.flash; f.position.set(from.x, from.y, from.z); f.quaternion.copy(this.cam.quaternion); f.material.uniforms.spin.value = Math.random() * 6; f.material.uniforms.tone.value.setHex(gold ? 0xffc42e : 0xff8a30).multiplyScalar(1.5); this.burst({ x: lerp(from.x, to.x, 0.02), y: lerp(from.y, to.y, 0.02), z: lerp(from.z, to.z, 0.02) }, 'puff', 3, { s: 0.05, v: 0.25, up: 0.35, fall: -0.4, life: 7, col: SMOKE }); }

  get shadeEvery() { return [1, 1, 2, 3, 3][this.level]; }   // slower devices redraw the shadows less often
  // Set out the whole scene as it is right now. dt is the time since the last call; a long one lets every pose settle.
  tick(round, dt = 1) {
    this.round = round;
    const C = this.crowd, n = round.now, beats = Math.min(12, dt * 12), beat = round.n !== this.lastBeat; this.lastBeat = round.n; for (const k in C) C[k].count = 0; this.touch.count = this.fixedBlots; this.rows = 0; this.dirty = true; if (dt >= 1 || ++this.beats % this.shadeEvery === 0) this.r.shadowMap.needsUpdate = true;
    const w = AT.windmill; for (let i = 0; i < 4; i++) { const a = round.turned + i * Math.PI / 2; this.put(C.sail, w.x, w.hub, w.front + 0.05, w.sail / 3.1, 0, a); if (round.sails[i]) this.put(C.cloth, w.x, w.hub, w.front + 0.05, w.sail / 3.1, 0, a); }
    if (round.show) { this.glow.color.setHSL(Math.floor(n / 6) * 0.17 % 1, 0.85, 0.6); this.glow.intensity = 90 + 30 * Math.cos(n * TAU / 6); this.party = true; } else if (this.party) { this.party = false; this.glow.color.setHex(0xffa850); this.glow.intensity = 46 * this.u.lamp.value; }
    const ring = Math.max(0, n - round.bellAt); this.put(C.bell, AT.bell.x, AT.bell.y - 0.05, AT.bell.z + 0.15, 1.1, 0, ring < 40 ? Math.sin(ring * 1.05) * 0.9 * (1 - ring / 40) : 0);
    const facing = [0, -1.4, 1.5, 0.75][round.crow]; this.crowTurn = dt >= 1 || this.crowTurn === undefined ? facing : this.crowTurn + (facing - this.crowTurn) * (1 - Math.exp(-dt * 9)); this.put(C.crow, AT.scarecrow.x, 0, AT.scarecrow.z, 1, this.crowTurn + Math.sin(n * 0.1) * 0.02, Math.sin(n * 0.13) * 0.02);
    if (round.sheet === 'line') { const L = AT.line, mid = (L.x0 + L.x1) / 2 + 0.1, [a, b] = round.pegs, sag = a && b ? 0 : a ? -0.5 : 0.5; this.put(C.sheet, mid, L.y - 0.02 - Math.abs(sag) * 0.5, L.z, 1, 0.05 * Math.sin(n * 0.3), sag + 0.03 * Math.sin(n * 0.22)); if (a) this.put(C.peg, L.x0 + 0.75, L.y, L.z, 1.7); if (b) this.put(C.peg, L.x1 - 0.55, L.y, L.z, 1.7); }
    if (round.wet) { const T0 = AT.tower.tap; for (let i = 0; i < 7; i++) { const f = ((n * 0.13 + i / 7) % 1); this.put(C.drop, T0.x, T0.y - 0.2 - f * f * 3.6, T0.z + 0.2 + f * 0.5, 0.42); } for (let i = 0; i < 6; i++) { const f = (n * 0.11 + i / 6) % 1; this.put(C.drop, AT.trough.x + 1.1 * Math.sin(i * 2.1 + 1), 0.55 - 0.5 * f, AT.trough.z + 0.45, 0.22); } }
    this.mud.visible = round.wet; const k = this.mud.material.uniforms.k; k.value = round.wet ? Math.min(0.9, k.value + 0.05 * beats) : 0;
    if (beat && round.backfire && round.backfire % 2) this.burst({ x: AT.tractor.pipe.x, y: 2.9, z: AT.tractor.pipe.z }, 'puff', 2, { s: 0.45, v: 1, up: 2, fall: -1, life: 16, col: new T.Color(0x8a8078) });
    const close = round.live.some(b => b.kind === 'nosy') ? 0 : 1; this.near = dt >= 1 ? close : this.near + (close - this.near) * (1 - Math.exp(-dt * 12));   // focus pulls to a face at the lens
    for (const b of round.live) this.puppet(b, round, dt);
    const go = beats * TICK, drag = 0.6 ** beats; for (const q of this.bits) { q.x += q.vx * go; q.y += q.vy * go; q.z += q.vz * go; q.vy -= q.fall * go; if (q.kind === 'feather') { q.vy = Math.max(q.vy, -0.7); q.x += Math.sin(q.life * 0.7 + q.w) * 0.9 * go; } q.r += q.w * go; q.life -= beats; if (q.fall > 0 && q.y < 0.05 && q.z > -30) { q.y = 0.05; q.vy = 0; q.vx *= drag; q.vz *= drag; q.w = 0; } const m = C[q.kind], s = q.s * (q.life < 4 ? Math.max(0, q.life / 4) : 1); if (s > 0) this.put(m, q.x, q.y, q.z, s, q.r, q.r * 0.7, 0, q.col); }
    this.bits = this.bits.filter(q => q.life > 0).slice(-150); this.boneMap.needsUpdate = true;
  }
  // Put a jointed puppet in the scene. The pose asked for is eased into from wherever the puppet was, so nothing ever jumps.
  hang(key, rig, model, want, dt, flip, x, y, z, s, ry, rz, col, dent = 0) {
    const m = this.crowd[model]; if (m.count >= m.most || this.rows >= ROWS) return; const rest = rig === hen ? REST.hen : REST.dog, base = rig === hen ? HEN : DOG; let q = this.poses.get(key);
    if (!q) { q = { ...base, ...want, mode: want.mode, bend: 0, fast: 0 }; this.poses.set(key, q); } else { const k = 1 - Math.exp(-dt * (want.quick || 24)); for (const n in base) q[n] += ((want[n] ?? base[n]) - q[n]) * k; }
    // Whenever a puppet starts something new it dips first, then overshoots and settles, and its head trails a little behind.
    if (q.mode !== want.mode) { q.mode = want.mode; q.fast -= 5.5; } for (let left = Math.min(dt, 0.1); left > 0; left -= 0.01) { const h = Math.min(left, 0.01); q.fast += (-q.bend * 420 - q.fast * 13) * h; q.bend += q.fast * h; } if (dt >= 1) q.bend = q.fast = 0;
    if (rig === hen) { const g = 1 + q.bend + (want.push || 0), [sx, sy, sz] = typeof s === 'number' ? [s, s, s] : s; s = [sx * g ** -0.5, sy * g, sz * g ** -0.5]; const tip = q.tip; q.tip -= q.fast * 0.045; rig(flip ? mirror({ ...q }) : q, SET); q.tip = tip; } else rig(flip ? mirror({ ...q }) : q, SET); const row = this.rows++, o = this.bones; for (let i = 0, at = row * JOINTS * 12; i < JOINTS; i++, at += 12) { join(MOVE, SET[i], rest[i]); o.set(MOVE, at); }
    const i = m.count; this.put(m, x, y, z, s, ry, rz, 0, col, 1); m.hang.setXY(i, row, dent); m.hang.needsUpdate = true;
  }
  puppet(b, round, dt) {
    const C = this.crowd, p = round.at(b), on = b.state === 'on', hit = b.state === 'hit', a = Math.max(0, b.st - 1 + round.part), age = Math.max(0, b.age - 1 + round.part), col = b.kind === 'hidden' ? GOLD : HENS[b.look % 5], face = -Math.atan2(p.x * 0.75, -p.z), y = p.y + ground(p.x, p.z), flip = b.dir < 0;
    if (b.kind === 'dog') {
      if (b.sheet && b.state !== 'hurt') { const step = Math.sin(age * 1.4); return this.put(C[flip ? 'ghost<' : 'ghost'], p.x, y + (b.posing ? 0 : 0.05 * Math.abs(step)), p.z, b.s, face, (b.posing ? 0 : 0.05 * step) + (hit ? Math.sin(a * 0.9) * 0.2 : 0), 0, col, 1); }
      const t = age * (b.shy ? 1.57 : 1.05), g = b.posing ? 0 : 1, sad = b.state === 'hurt' ? 1 : 0, s = Math.sin(t) * g * (1 - sad), wag = Math.sin(age * 1.5) * 0.35;
      this.blot(p.x, p.z, 0.8, 0.5, 0.8); return this.hang(b, dog, 'dog', { yaw: 1.1, bob: sad ? -0.1 : 0.03 * Math.abs(Math.cos(t)) * g, nod: sad ? 0.5 : 0.05 * Math.cos(2 * t) * g, head: -0.7, cock: sad * 0.15, a: s * 0.45, b: -s * 0.45, tail: sad ? 0 : wag, sad, quick: 14 }, dt, flip, p.x, y, p.z, b.s, face, 0, col);
    }
    if (b.kind === 'balloon') {
      const down = hit ? [1 + a * 0.02, Math.max(0.15, 1 - a * 0.055), 1] : [1 - (3 - b.hp) * 0.05, 1 - (3 - b.hp) * 0.09, 1]; this.put(C.balloon, p.x, y, p.z, down, face, (p.sway || 0) * 0.05, 0, null, 0.6); if (hit) return;
      b.crew ||= [{}, {}, {}]; b.crew.forEach((c, i) => this.hang(c, hen, 'hen', peek([1, 0, 1][(i + Math.floor(age / 14)) % 3], age + i * 5), dt, false, p.x - 0.45 + i * 0.45, y + 0.12, p.z + 0.1 * (i % 2), 0.62, face, 0, HENS[i])); return;
    }
    // Hit: freeze with a dent, squash flat, spring back up with a wobble, then sulk.
    const air = b.kind === 'flapper' || b.kind === 'flyer', up = b.kind === 'peeker' || b.kind === 'hidden' ? 6 : b.kind === 'nosy' ? 99 : 8.5; let tall = 1, dent = 0, want, rz = 0;
    if (hit) { tall = a < 1.2 ? 1 + 0.05 * Math.sin(a * 2.6) : a < up ? 0.25 + 0.75 * Math.exp(-((a - 1.2) ** 2) * 1.6) : 1 - 0.75 * Math.exp(-(a - up) / 2.6) * Math.cos((a - up) * 1.3); dent = a < up ? 1 : Math.max(0, 1 - (a - up) / 2); if (a < up + 1.5) want = { ...OUCH, dent, quick: 60 }; }
    const s = [b.s * tall ** -0.32, b.s * tall, b.s * tall ** -0.32];
    if (b.kind === 'nosy') { const q = round.spot(b), base = q.y - b.cy * b.s - 0.32, f = Math.floor(age / 7) % 2; want ||= { wingL: 0.4, wingR: 0.4, browUp: 0.035, brow: f ? 0.35 : -0.3, eye: 1.2, beak: f ? 0.55 : 0.2, tip: 0.11 + 0.04 * Math.sin(age * 0.5), head: f * 0.2, roll: f * 0.05, quick: 12 }; return this.hang(b, hen, 'hennear', want, dt, false, q.x, base, q.z, s.map(v => v * 1.05), -camera(round.pan).a + 0.1 * Math.sin(age * 0.4), 0.05 * Math.sin(age * 0.6), col, dent); }
    if (b.kind === 'peeker' || b.kind === 'hidden') { want ||= hit ? CROSS : peek(b.face, age); if (!hit) rz = 0.06 * Math.sin(age * 0.8); }
    else if (b.kind === 'strutter') {
      if (b.state === 'slip') { want = SLIP; if (a < 6) rz = 0.2 * Math.sin(a) * (1 - a / 6); }
      else if (hit) want ||= a < 16 ? { ...CROSS, legR: -0.45 * Math.max(0, Math.sin(a * 1.6)), liftR: 0.1 * Math.max(0, Math.sin(a * 1.6)), roll: 0.08 * Math.sin(a * 1.6) } : walk(a);
      else want = b.posing ? (b.look % 2 ? { ...PROUD, brow: -0.25, wingL: 0.9, wingR: 0.9, roll: 0.08 } : { ...PROUD, bob: 0.012 * Math.sin(age * 0.7) }) : walk((b.run ? age : age * 0.75) + b.phase);
    } else {
      if (hit && a < 13) { if (a > 2 && a < 12) rz = Math.sin(a * 0.9) * 0.45 * Math.min(1, a - 2, 12 - a); }
      else { const settle = hit ? Math.min(1, (a - 13) / 4) : 1; rz = Math.sin((age + b.phase) * 0.32 + 1.5) * 0.12 * b.dir * settle; } want ||= flap(age * (b.kind === 'flyer' ? 1.25 : 1.4) + b.phase);
    }
    want.mode = `${b.state}${b.posing ? 1 : 0}${hit && a >= 16 ? 2 : 0}`; if (!hit && b.kind === 'peeker') want.push = Math.max(-0.2, Math.min(0.28, (b.y - b.py) * 0.42)); if (!hit && air) want.push = 0.045 * Math.sin((age * 1.4 + b.phase) / 6 * TAU + 2);
    if (!air) this.blot(p.x, p.z + 0.05, 0.5 * b.s * tall ** -0.32, 0.4 * b.s, 0.85 * Math.max(0, 1 - Math.abs(p.y) * 1.5));
    this.hang(b, hen, air && (b.kind === 'flyer' || this.level > 2) ? 'henfar' : 'hen', want, dt, flip && b.kind !== 'peeker' && b.kind !== 'hidden', p.x, y, p.z, s, face, rz, col, dent);
  }

  // Draw, if anything has changed.
  frame(dt) {
    const c = this.crowd.cork; if (this.shot) { const s = this.shot; s.t += dt / 0.11; c.count = 0; if (s.t < 1) { const k = s.t; this.put(c, lerp(s.from.x, s.to.x, k), lerp(s.from.y, s.to.y, k) + Math.sin(k * 3.14) * 0.15, lerp(s.from.z, s.to.z, k), lerp(0.09, 0.22, k), 0, k * 9, 0, s.gold ? GOLD : null); } else this.shot = null; this.dirty = true; }
    const F = this.flash; if (this.kick > 0) { this.kick = Math.max(0, this.kick - dt * 7); F.visible = this.kick > 0.45; F.material.uniforms.k.value = Math.min(1, (this.kick - 0.45) * 3); F.scale.setScalar(0.27 - 0.08 * this.kick); this.dirty = true; } else F.visible = false;
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 3); this.dirty = true; }
    if (this.pan !== this.lastPan) { this.lastPan = this.pan; this.dirty = true; } if (!this.dirty) return false;
    this.look(); this.gun(this.round); this.u.key.value.copy(this.sun.position).sub(this.sun.target.position).normalize().transformDirection(this.cam.matrixWorldInverse); const L = this.lens; if (L.target) { this.r.setRenderTarget(L.target); this.r.render(this.scene, this.cam); this.r.setRenderTarget(null); L.u.near.value = this.near; this.r.render(L.scene, this.cam); } else this.r.render(this.scene, this.cam); this.dirty = false; return true;
  }
  // Time a few frames at each detail level, from the best down, and keep the first that is fast enough.
  async choose(round) {
    const gl = this.r.getContext(), px = new Uint8Array(4), wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    for (let l = 0; l < DETAIL.length; l++) { this.level = l; this.resize(); this.tick(round); this.frame(0); wait(); await new Promise(f => setTimeout(f, 30)); const t = performance.now(); for (let i = 0; i < 4; i++) { this.pan = 0.05 * i; if (i % this.shadeEvery === 0) this.r.shadowMap.needsUpdate = true; this.dirty = true; this.frame(0); wait(); } if ((performance.now() - t) / 4 < 10 || l === DETAIL.length - 1) return l; }
  }
}
export { GOLD };
