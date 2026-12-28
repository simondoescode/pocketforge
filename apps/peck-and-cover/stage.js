// The set, the light and the puppets. Birds and props change only on the beat of twelve poses a second; the camera glides.
import * as T from './vendor/three.js';
import { AT, TICK, TILT, ground, camera, EYE } from './land.js';
import { dice } from './rules.js';

// Sharpness limits, from the best phones down to slow tablets.
export const DETAIL = [
  { ratio: 2.5, most: 2.6e6, shadow: 2048, marks: 1 },
  { ratio: 1.8, most: 1.6e6, shadow: 2048, marks: 1 },
  { ratio: 1.4, most: 1.0e6, shadow: 1024, marks: 1 },
  { ratio: 1.1, most: 0.72e6, shadow: 1024, marks: 0 },
  { ratio: 0.9, most: 0.45e6, shadow: 0, marks: 0 }
];
export const HENS = [0xf3e6cf, 0xc9743a, 0xe2b565, 0x8d8a92, 0xa5563c].map(h => new T.Color(h));
const GOLD = new T.Color(0xf2b632), UP = new T.Vector3(0, 1, 0), lerp = (a, b, t) => a + (b - a) * t;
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

export class Stage {
  constructor(canvas, level = 0) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.toneMapping = 7; r.toneMappingExposure = 1.12; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(30, 1, 0.5, 220); this.cam.rotation.order = 'YXZ'; this.scene.fog = new T.Fog(0xe0b080, 30, 130);
    this.level = level; this.pan = 0; this.bits = []; this.dirty = true; this.shake = 0; this.dusk = -1; this.shot = null;
    this.u = { prints: { value: prints() }, boil: { value: 0 }, rim: { value: new T.Color() }, lamp: { value: 0 }, key: { value: new T.Vector3() }, sheen: { value: new T.Color() }, marks: { value: 1 } };
    this.sun = new T.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; this.sun.shadow.bias = -0.0012; this.sun.shadow.normalBias = 0.05; this.sky = new T.HemisphereLight(0xffffff, 0x806040, 1); this.glow = new T.PointLight(0xffa850, 0, 22, 1.6); this.glow.position.set(AT.barn.x, 2.6, AT.barn.z + 6.5);
    const c = this.sun.shadow.camera; c.left = -26; c.right = 26; c.top = 15; c.bottom = -15; c.near = 1; c.far = 90;
    this.scene.add(this.sun, this.sun.target, this.sky, this.glow); this.sun.target.position.set(0, 0, -19);
    this.material = this.clay(); this.models = {}; this.crowd = {};
  }

  // One material for everything: warm clay with finger marks, dark creases and a bright edge on the birds.
  clay() {
    const m = new T.MeshLambertMaterial({ color: 0xffffff });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec4 paint; attribute float tint; attribute vec4 skin;
        varying vec4 vPaint; varying vec4 vSkin; varying float vTint; varying vec3 vObj, vN0, vA, vB, vC;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        vPaint = paint; vTint = tint; vSkin = skin; vObj = position; vN0 = normal;
        mat3 iM = mat3(instanceMatrix); float iS = 1. / length(iM[1]); vA = normalMatrix * iM[0] * iS; vB = normalMatrix * iM[1] * iS; vC = normalMatrix * iM[2] * iS; vObj *= length(iM[1]);`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D prints; uniform float boil, lamp, marks; uniform vec3 rim, key, sheen;
        varying vec4 vPaint; varying vec4 vSkin; varying float vTint; varying vec3 vObj, vN0, vA, vB, vC;`)
        .replace('#include <color_fragment>', `vec3 base = vPaint.rgb * vPaint.rgb; base = mix(base, base * vSkin.rgb * 1.12, clamp(vTint, 0., 1.)); diffuseColor.rgb = base;`)
        .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        float smear = 0.;
        if (marks > .5) {
          vec3 n0 = normalize(vN0), w = pow(abs(n0), vec3(4.)); w /= w.x + w.y + w.z; vec3 q = vObj * .82 + boil * vec3(.37, .61, .23) * step(.01, vSkin.w);
          vec3 a = texture2D(prints, q.zy).xyz - .5, b = texture2D(prints, q.xz).xyz - .5, c = texture2D(prints, q.xy).xyz - .5;
          vec3 g = w.x * vec3(0., a.y, a.x) + w.y * vec3(b.x, 0., b.y) + w.z * vec3(c.x, c.y, 0.);
          smear = w.x * a.z + w.y * b.z + w.z * c.z; vec3 no = n0 - g * .62; normal = normalize(vA * no.x + vB * no.y + vC * no.z);
          diffuseColor.rgb *= 1. + smear * .22;
        }`)
        .replace('#include <opaque_fragment>', `float ao = vPaint.a; vec3 V = normalize(vViewPosition); float edge = pow(1. - clamp(dot(normal, V), 0., 1.), 3.);
        outgoingLight = reflectedLight.indirectDiffuse * ao + reflectedLight.directDiffuse * mix(ao, 1., .45);
        vec3 H = normalize(key + V); outgoingLight += sheen * pow(max(dot(normal, H), 0.), 22.) * .16 * ao;
        outgoingLight += rim * edge * (.12 + vSkin.w * .9) * ao; if (vTint < -.5) outgoingLight = mix(outgoingLight, vec3(2.1, 1.05, .32) * vPaint.g * 1.5, lamp);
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
      if (/^(walk|pose|slip|flap|far|ouch|flat|tall|dog|ghost|cross)/.test(name)) { const fp = pos.slice(), fn = nor.slice(), fx = x.slice(); for (let i = 0; i < m.n; i++) { fp[i * 3] *= -1; fn[i * 4] *= -1; } for (let i = 0; i < fx.length; i += 3) { const t = fx[i]; fx[i] = fx[i + 1]; fx[i + 1] = t; } this.models[name + '<'] = this.shape(fp, fn, c, tint, fx); }
    }
    this.build(); this.resize();
  }
  shape(pos, nor, paint, tint, idx) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, nor.length / (pos.length / 3), true)); g.setAttribute('paint', new T.BufferAttribute(paint, 4, true)); g.setAttribute('tint', new T.BufferAttribute(tint, 1, true)); g.setIndex(new T.BufferAttribute(idx, 1)); g.computeBoundingSphere(); return g; }
  // A pool of copies of one model.
  pool(name, most, geo = this.models[name], shadow = true) {
    const g = new T.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index); g.boundingSphere = geo.boundingSphere;
    const skin = new T.InstancedBufferAttribute(new Float32Array(most * 4).fill(1), 4); skin.setUsage(T.DynamicDrawUsage); g.setAttribute('skin', skin);
    const m = new T.InstancedMesh(g, this.material, most); m.count = 0; m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = true; m.skin = skin; m.most = most; this.scene.add(m); return m;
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
    const trees = [[-7.5, -31, 1.25], [11.5, -31, 1.15], [-12, -38, 1.3], [16, -45, 1.3], [33, -34, 1.35], [-35, -36, 1.4], [30, -28, 1.1], [-25, -22, 1.2]]; fixed('oak', trees.map(([x, z, s], i) => [x, G(x, z) - 0.05, z, s, i]));
    fixed('poplar', Array.from({ length: 30 }, (_, i) => { const row = i % 3, x = -58 + i * 4.1 + r() * 2.4, z = -52 - row * 8 - r() * 4; return [x, G(x, z) - 0.1, z, 0.85 + r() * 0.5, r() * 6]; }), false);
    const rails = []; for (let i = 0; i < 26; i++) { const x = -25 + i * 2.02; if (x < -10 && x > -29 || x > -1 && x < 9.3) continue; rails.push([x, 0, -30.4, 1, r.in(-0.05, 0.05)]); } for (const x of [18.6, 20.6, 22.6]) rails.push([x, 0, -14.6, 1, r.in(-0.05, 0.05)]); fixed('fence', rails);
    const tufts = [], fl = this.pool('flower', 46, undefined, false); for (let i = 0; i < 130; i++) { const near = i < 50, x = r.in(-24, 24), z = near ? r.in(-8.6, -4.5) : r.in(-29, -12.4); if (z > -12.2 && z < -9) continue; tufts.push([x, G(x, z), z, r.in(0.8, 1.7), r() * 6]); if (i % 3 === 0) this.put(fl, x + 0.3, G(x, z), z + 0.15, r.in(0.9, 1.3), r.in(-0.5, 0.5), 0, 0, r.pick([HENS[0], GOLD, new T.Color(0xe58a9a)])); } fixed('tuft', tufts, false);
    this.clouds = fixed('cloud', [[-30, 17, -95, 3.4], [24, 22, -98, 2.8], [62, 16, -80, 3], [-72, 20, -70, 3.2]], false);
    for (const n of ['sail', 'cloth']) this.crowd[n] = this.pool(n, 4, undefined, false);
    for (const n of ['bell', 'sheet', 'crow']) this.crowd[n] = this.pool(n, 1); this.crowd.peg = this.pool('peg', 2); this.crowd.balloon = this.pool('balloon', 1); this.crowd.crumb = this.pool('crumb', 90, undefined, false); this.crowd.feather = this.pool('feather', 50, undefined, false); this.crowd.puff = this.pool('puff', 40, undefined, false); this.crowd.drop = this.pool('drop', 60, undefined, false); this.crowd.cork = this.pool('cork', 14, undefined, false);
    for (const n in this.models) if (/^(walk|pose|slip|flap|far|ouch|flat|tall|cross|peek)/.test(n)) this.crowd[n] = this.pool(n, 14, undefined, !n.startsWith('far')); else if (/^(dog|ghost|nosy)/.test(n)) this.crowd[n] = this.pool(n, 2, undefined, !n.startsWith('nosy'));
    this.mud = this.puddle(); this.scene.add(this.mud);
  }
  land() {
    const X = 150, Z = 104, pos = [], paint = [], idx = [], smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    const GRASS = [116, 134, 62], LUSH = [92, 118, 56], DIRT = [178, 132, 84], CROPS = [[196, 166, 82], [122, 142, 64], [150, 118, 70], [88, 120, 66], [208, 184, 104], [136, 150, 82]], n = (x, z) => 0.5 + 0.25 * Math.sin(x * 0.9 + z * 0.4) + 0.25 * Math.sin(x * 0.31 - z * 1.1 + 2);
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
    this.u.marks.value = D.marks; const sh = !!D.shadow; if (sh && this.sun.shadow.mapSize.x !== D.shadow) { this.sun.shadow.mapSize.set(D.shadow, D.shadow); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; } if (this.sun.castShadow !== sh) this.sun.castShadow = sh; this.dirty = true;
  }
  // The line of sight through a point on the screen, and how many radians one CSS pixel covers.
  aim(x, y) { this.look(); vec.set(x / this.w * 2 - 1, 1 - y / this.h * 2, 0.5).unproject(this.cam).sub(this.cam.position).normalize(); return { x: vec.x, y: vec.y, z: vec.z }; }
  get perPixel() { return this.cam.fov / 57.3 / this.h; }
  where(p) { vec.set(p.x, p.y, p.z).project(this.cam); return { x: (vec.x + 1) / 2 * this.w, y: (1 - vec.y) / 2 * this.h, on: vec.z < 1 }; }
  look() { const c = camera(this.pan); this.cam.position.set(c.x, c.y, c.z); this.cam.rotation.set(this.tilt + this.shake * Math.sin(this.shake * 90) * 0.02, -c.a, 0); this.cam.updateMatrixWorld(); }

  // ---- bits that fly off ----
  burst(p, kind, n, o = {}) { const { col = null, v = 3, up = 2.5, s = 0.1, life = 12, fall = 9, grow = 1 } = o; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = Math.random() * v; this.bits.push({ kind, x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * q, vy: up * (0.4 + Math.random()), vz: Math.sin(a) * q * 0.5 + 0.6, s: s * (0.6 + Math.random() * 0.8), col, life: life * (0.7 + Math.random() * 0.6), fall, r: Math.random() * 6, w: (Math.random() - 0.5) * 9, grow }); } }
  fire(from, to, gold) { this.shot = { from, to, t: 0, gold }; }

  // Set out the whole scene for this pose.
  tick(round) {
    const C = this.crowd, n = round.n; for (const k in C) C[k].count = 0; this.u.boil.value = n % 7; this.dirty = true; this.r.shadowMap.needsUpdate = true;
    const w = AT.windmill; for (let i = 0; i < 4; i++) { const a = round.sail + i * Math.PI / 2; this.put(C.sail, w.x, w.hub, w.front + 0.05, w.sail / 3.1, 0, a); if (round.sails[i]) this.put(C.cloth, w.x, w.hub, w.front + 0.05, w.sail / 3.1, 0, a); }
    if (round.show) { this.glow.color.setHSL(Math.floor(n / 6) * 0.17 % 1, 0.85, 0.6); this.glow.intensity = n % 6 < 4 ? 120 : 60; this.party = true; } else if (this.party) { this.party = false; this.glow.color.setHex(0xffa850); this.glow.intensity = 46 * this.u.lamp.value; }
    const ring = n - round.bellAt; this.put(C.bell, AT.bell.x, AT.bell.y - 0.05, AT.bell.z + 0.15, 1.1, 0, ring < 40 ? Math.sin(ring * 1.6) * 0.9 * (1 - ring / 40) : 0);
    this.put(C.crow, AT.scarecrow.x, 0, AT.scarecrow.z, 1, [0, -1.4, 1.5, 0.75][round.crow] + Math.sin(n * 0.1) * 0.02, Math.sin(n * 0.13) * 0.02);
    if (round.sheet === 'line') { const L = AT.line, mid = (L.x0 + L.x1) / 2 + 0.1, [a, b] = round.pegs, sag = a && b ? 0 : a ? -0.5 : 0.5; this.put(C.sheet, mid, L.y - 0.02 - Math.abs(sag) * 0.5, L.z, 1, 0.05 * Math.sin(n * 0.3), sag + 0.03 * Math.sin(n * 0.22)); if (a) this.put(C.peg, L.x0 + 0.75, L.y, L.z, 1.7); if (b) this.put(C.peg, L.x1 - 0.55, L.y, L.z, 1.7); }
    if (round.wet) { const T0 = AT.tower.tap; for (let i = 0; i < 7; i++) { const f = ((n * 0.21 + i / 7) % 1); this.put(C.drop, T0.x, T0.y - 0.2 - f * f * 3.6, T0.z + 0.2 + f * 0.5, 0.42); } for (let i = 0; i < 6; i++) this.put(C.drop, AT.trough.x + 1.1 * Math.sin(n * 1.7 + i * 2.1), 0.55 - 0.5 * ((n * 0.3 + i / 6) % 1), AT.trough.z + 0.45, 0.22); }
    this.mud.visible = round.wet; const k = this.mud.material.uniforms.k; k.value = round.wet ? Math.min(0.9, k.value + 0.05) : 0;
    if (round.backfire && round.backfire % 2) this.burst({ x: AT.tractor.pipe.x, y: 2.9, z: AT.tractor.pipe.z }, 'puff', 2, { s: 0.45, v: 1, up: 2, fall: -1, life: 16, col: new T.Color(0x8a8078) });
    for (const b of round.live) this.puppet(b, round);
    for (const q of this.bits) { q.x += q.vx * TICK; q.y += q.vy * TICK; q.z += q.vz * TICK; q.vy -= q.fall * TICK; q.r += q.w * TICK; q.life--; if (q.fall > 0 && q.y < 0.05 && q.z > -30) { q.y = 0.05; q.vy = 0; q.vx *= 0.6; q.vz *= 0.6; q.w = 0; } const m = C[q.kind], s = q.s * (q.life < 4 ? Math.max(0, q.life / 4) : 1) * (q.grow > 1 ? 1 + (q.grow - 1) * (1 - q.life / 16) : 1); if (s > 0) this.put(m, q.x, q.y, q.z, s, q.r, q.r * 0.7, 0, q.col); }
    this.bits = this.bits.filter(q => q.life > 0).slice(-150);
  }
  puppet(b, round) {
    const C = this.crowd, a = b.st, side = b.dir < 0 ? '<' : '', col = b.kind === 'hidden' ? GOLD : HENS[b.look % 5], face = -Math.atan2(b.x * 0.75, -b.z), show = (name, o = {}) => this.put(C[name], o.x ?? b.x, o.y ?? b.y + ground(b.x, b.z), b.z, o.s ?? b.s, o.ry ?? face, o.rz || 0, 0, col, o.rim ?? 1), hit = b.state === 'hit';
    if (b.kind === 'nosy') { const p = round.spot(b), base = p.y - b.cy * b.s - 0.32; if (hit) return this.put(C[a < 3 ? 'ouch' : 'flat0'], p.x, base, p.z, b.s * 1.05, -camera(round.pan).a, 0, 0, col, 1); return this.put(C['nosy' + (Math.floor(b.age / 5) % 2)], p.x, base, p.z, b.s * 1.05, -camera(round.pan).a + 0.1 * Math.sin(b.age * 0.4), 0.05 * Math.sin(b.age * 0.7), 0, col, 1); }
    if (b.kind === 'dog') { if (b.state === 'hurt') return show('dogsad' + side); return show(b.sheet ? `ghost${(b.age >> 1) % 2}${side}` : `dog${b.posing ? 0 : (b.shy ? b.age : b.age * 2 / 3 | 0) % 4}${side}`, hit ? { rz: Math.sin(a) * 0.2 } : {}); }
    if (b.kind === 'balloon') { const y = b.y + ground(b.x, b.z), down = hit ? [1 + a * 0.02, Math.max(0.15, 1 - a * 0.055), 1] : [1 - (3 - b.hp) * 0.05, 1 - (3 - b.hp) * 0.09, 1]; this.put(C.balloon, b.x, y, b.z, down, face, (b.sway || 0) * 0.05, 0, null, 0.6); if (!hit) for (let i = 0; i < 3; i++) this.put(C['peek' + [1, 0, 3][(i + (b.age >> 3)) % 3]], b.x - 0.45 + i * 0.45, y + 0.12, b.z + 0.1 * (i % 2), 0.62, face, 0, 0, HENS[i], 1); return; }
    if (b.kind === 'peeker' || b.kind === 'hidden') { if (hit) return show(a < 3 ? 'ouch' : a < 5 ? 'flat0' : a < 9 ? 'flat1' : 'cross0'); const f = b.face === 0 ? 'peek0' : b.face === 1 ? (b.age >> 1) % 2 ? 'peek1' : 'peek3' : 'peek2'; return show(f, { rz: 0.06 * Math.sin(b.age * 0.8) }); }
    if (b.kind === 'strutter') {
      if (b.state === 'slip') return show('slip' + side, { rz: a < 5 ? 0.2 * Math.sin(a) : 0 });
      if (hit) return show(a < 3 ? 'ouch' + side : a < 5 ? 'flat0' + side : a < 9 ? 'flat1' + side : a < 11 ? 'tall' + side : a < 16 ? 'cross' + (a >> 1) % 2 + side : 'walk' + a % 6 + side);
      return show(b.posing ? (b.look % 2 ? 'pose1' : 'pose0') + side : `walk${((b.run ? b.age : b.age * 3 / 4) + b.phase | 0) % 6}${side}`);
    }
    const kind = b.kind === 'flyer' ? 'far' : this.level > 2 ? 'far' : 'flap';
    if (hit && a < 13) return show((a < 3 ? 'ouch' : a < 11 ? 'flat1' : 'tall') + side, { rz: a < 3 ? 0 : a < 11 ? Math.sin(a * 0.9) * 0.45 : 0 });
    show(kind + (b.age + b.phase) % 6 + side, { rz: Math.sin((b.age + b.phase) * 0.32 + 1.5) * 0.12 * b.dir });
  }

  // Draw, if anything has changed. The cork and the camera move between poses.
  frame(dt) {
    const c = this.crowd.cork; if (this.shot) { const s = this.shot; s.t += dt / 0.11; c.count = 0; if (s.t < 1) { const k = s.t; this.put(c, lerp(s.from.x, s.to.x, k), lerp(s.from.y, s.to.y, k) + Math.sin(k * 3.14) * 0.15, lerp(s.from.z, s.to.z, k), lerp(0.09, 0.22, k), 0, k * 9, 0, s.gold ? GOLD : null); } else this.shot = null; this.dirty = true; }
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 3); this.dirty = true; }
    if (this.pan !== this.lastPan) { this.lastPan = this.pan; this.dirty = true; } if (!this.dirty) return false;
    this.look(); this.u.key.value.copy(this.sun.position).sub(this.sun.target.position).normalize().transformDirection(this.cam.matrixWorldInverse); this.r.render(this.scene, this.cam); this.dirty = false; return true;
  }
  // Time a few frames at each detail level, from the best down, and keep the first that is fast enough.
  async choose(round) {
    const gl = this.r.getContext(), px = new Uint8Array(4), wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    for (let l = 0; l < DETAIL.length; l++) { this.level = l; this.resize(); this.tick(round); this.frame(0); wait(); await new Promise(f => setTimeout(f, 30)); const t = performance.now(); for (let i = 0; i < 4; i++) { this.pan = 0.05 * i; if (i === 2) this.r.shadowMap.needsUpdate = true; this.dirty = true; this.frame(0); wait(); } if ((performance.now() - t) / 4 < 10 || l === DETAIL.length - 1) return l; }
  }
}
export { GOLD };
