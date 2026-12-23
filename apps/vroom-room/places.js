// The five places the tracks are built in: sky, light, land and what stands on it. All of it is worked out in code.
import * as T from './vendor/three.js';
import { part as P, merge, box, ball, tube, lathe, picture } from './shapes.js';

const HALF = Math.PI / 2;
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; }
const fbm = (x, y, n = 4) => { let s = 0, k = 0.5; for (let i = 0; i < n; i++) { s += noise(x, y) * k; x = x * 2.03 + 17; y = y * 2.03 + 9; k /= 2; } return s; };
const ridge = (x, y) => { let s = 0, k = 0.55; for (let i = 0; i < 5; i++) { s += (1 - Math.abs(noise(x, y) * 2 - 1)) ** 2 * k; x = x * 2.1 + 31; y = y * 2.1 + 7; k *= 0.48; } return s; };

// A grainy texture: base colour, with lighter and darker patches at several sizes.
const rgb = c => { const k = new T.Color(c); return [k.r, k.g, k.b].map(v => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055))); };
export function grain(c, amount, more, size = 256) {
  return picture(size, size, (g, w, h) => {
    const im = g.createImageData(w, h), [r, G, b] = rgb(c), wrap = (x, y, f) => { const u = x / w, v = y / h, n = (p, q) => noise(p * f, q * f); return (n(u, v) * (1 - u) + n(u - 1, v) * u) * (1 - v) + (n(u, v - 1) * (1 - u) + n(u - 1, v - 1) * u) * v; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = 1 + (wrap(x, y, 6) - 0.5) * amount * 1.4 + (wrap(x + 9, y, 24) - 0.5) * amount + (hash(x, y) - 0.5) * amount * 0.9, i = (y * w + x) * 4; im.data[i] = r * k; im.data[i + 1] = G * k; im.data[i + 2] = b * k; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0); more?.(g, w, h);
  });
}

// --- things to stand about
const rough = (geo, amount, f = 1.3, squash = 1) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (fbm(x * f + 50, y * f + z * f * 1.7 + 50, 3) - 0.45) * amount; p.setXYZ(i, x * k, y * k * squash, z * k); } geo.computeVertexNormals(); return geo; };
const leaves = (r, f) => { const g = rough(new T.IcosahedronGeometry(r, 3), 0.8, f), p = g.attributes.position, n = g.attributes.normal, v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i), p.getZ(i)).normalize(); n.setXYZ(i, n.getX(i) * 0.45 + v.x, n.getY(i) * 0.45 + v.y, n.getZ(i) * 0.45 + v.z); } return g.normalizeNormals(), g; };   // soft light, as if through leaves
const pine = snow => { const out = [P(tube(0.16, 0.3, 2.4, 7), '#4b3727', [0, 1.2, 0])]; for (let i = 0; i < 7; i++) { const r = 2.5 * (1 - i / 8), g = new T.ConeGeometry(r, 2.3, 13, 1, true), p = g.attributes.position; for (let j = 0; j < p.count; j++) if (p.getY(j) < 0) { const a = Math.atan2(p.getZ(j), p.getX(j)), k = 1 + 0.28 * Math.sin(a * 6.5 + i * 2) + 0.1 * Math.sin(a * 13 + i); p.setXYZ(j, p.getX(j) * k, p.getY(j) - 0.25 * Math.abs(Math.sin(a * 3.2 + i)), p.getZ(j) * k); } g.computeVertexNormals(); out.push(P(g, snow ? ['#dfe9f2', '#6f8b86', '#e9f1f7', '#5d7a74'][i % 4] : ['#26452b', '#2d5232', '#335b37', '#3b663d'][i % 4], [0, 2.3 + i * 1.12, 0], [0, i * 1.3, 0])); } return merge(out); };
const leafy = c => () => merge([P(tube(0.2, 0.36, 3.6, 8), '#5a4632', [0, 1.8, 0]), ...[[0, 5.1, 0, 2.1], [1.3, 4.4, 0.5, 1.5], [-1.3, 4.5, -0.3, 1.6], [0.2, 4.2, 1.2, 1.4], [0, 6.3, -0.3, 1.4]].map(([x, y, z, r], i) => P(leaves(r, 2.1), c[i % c.length], [x, y, z]))]);
const rock = (c, d = 2) => merge([P(rough(new T.IcosahedronGeometry(1.5, d), 0.95, 0.8, 0.72), c, [0, 0.6, 0]), P(rough(new T.IcosahedronGeometry(0.8, d), 0.9, 1.1, 0.8), c, [1.7, 0.3, 0.6])]);
const cactus = () => merge([P(new T.CapsuleGeometry(0.42, 4.4, 6, 12), '#4d6b3c', [0, 2.6, 0]), ...[[1, 2.5, 1.6], [-1, 3.2, 1.2]].flatMap(([k, y, h]) => [P(new T.CapsuleGeometry(0.28, 0.8, 5, 10), '#557545', [k * 0.8, y, 0], [0, 0, HALF]), P(new T.CapsuleGeometry(0.28, h, 5, 10), '#557545', [k * 1.3, y + h / 2 + 0.1, 0])])]);
const container = c => { const o = [P(box(12, 2.75, 2.6, 0.04, 1), c, [0, 1.4, 0])], dark = new T.Color(c).multiplyScalar(0.72); for (let i = 0; i < 26; i++) for (const k of [1, -1]) o.push(P(box(0.2, 2.35, 0.1, 0.01, 1), c, [-5.7 + i * 0.455, 1.4, k * 1.32])); for (const x of [-5.95, 5.95]) for (const k of [1, -1]) o.push(P(box(0.18, 2.8, 0.18, 0.01, 1), dark, [x, 1.4, k * 1.28])); for (const y of [0.1, 2.72]) for (const k of [1, -1]) o.push(P(box(12, 0.16, 0.16, 0.01, 1), dark, [0, y, k * 1.3])); return merge(o); };
const beam = (a, b, t, c) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), l = A.distanceTo(B), m = A.clone().add(B).multiplyScalar(0.5), d = B.sub(A).normalize(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d), e = new T.Euler().setFromQuaternion(q); return P(box(t, l, t, 0.01, 1), c, [m.x, m.y, m.z], [e.x, e.y, e.z]); };
const crane = () => { const c = '#c9402a', o = []; for (const x of [-7, 7]) for (const z of [-5, 5]) o.push(beam([x, 0, z], [x * 0.75, 30, z * 0.8], 1, c)); for (const y of [10, 20, 29]) for (const z of [-5, 5]) o.push(beam([-7, y, z * 0.9], [7, y, z * 0.9], 0.6, c)); for (const x of [-6, 6]) o.push(beam([x, 10, -4.6], [x, 20, 4.6], 0.5, c), beam([x, 10, 4.6], [x, 20, -4.6], 0.5, c)); o.push(beam([0, 31, -30], [0, 31, 26], 1.6, c), beam([0, 44, 0], [0, 31, 24], 0.4, c), beam([0, 44, 0], [0, 31, -26], 0.4, c), beam([0, 30, 0], [0, 45, 0], 1, c), P(box(4, 3, 4, 0.1), '#e6e8ea', [0, 28.4, 8])); for (const x of [-1, 1]) o.push(beam([x, 31, 17], [x, 17, 17], 0.1, '#222')); return merge(o); };
const shed = () => merge([P(box(34, 9, 14, 0.05, 1), '#8d979f', [0, 4.5, 0]), ...Array.from({ length: 34 }, (_, i) => P(box(0.18, 9, 0.14, 0.01, 1), '#79838b', [-16.5 + i, 4.5, 7])), P(new T.CylinderGeometry(9.2, 9.2, 34.6, 3, 1), '#5d6870', [0, 10.6, 0], [0, 0, HALF], [0.34, 1, 0.9]), ...[-9, 5].map(x => P(box(6, 6, 0.2, 0.02, 1), '#3d4f66', [x, 3, 7.05]))]);
const lamp = () => merge([P(tube(0.07, 0.13, 8, 8), '#454b52', [0, 4, 0]), beam([0, 8, 0], [0, 8.5, 1.8], 0.1, '#454b52'), P(box(0.36, 0.14, 0.9, 0.04), '#2c3036', [0, 8.5, 2])]);
const cabin = () => { const o = []; for (let i = 0; i < 9; i++) for (const k of [1, -1]) o.push(P(tube(0.28, 0.28, 8.6, 8), i % 2 ? '#6b4a2f' : '#75523a', [0, 0.3 + i * 0.5, k * 3], [0, 0, HALF]), P(tube(0.28, 0.28, 6.6, 8), i % 2 ? '#75523a' : '#6b4a2f', [k * 4, 0.3 + i * 0.5, 0], [HALF, 0, 0])); o.push(P(box(8, 4.4, 6, 0.02, 1), '#4a3524', [0, 2.2, 0]), ...[1, -1].flatMap(k => [P(box(10, 0.25, 4.9, 0.04, 1), '#4d3a2c', [0, 5.7, k * 2], [k * 0.72, 0, 0]), P(box(10.3, 0.4, 5, 0.18), '#eef4fa', [0, 5.98, k * 2.05], [k * 0.72, 0, 0])]), P(box(1.1, 4, 1.1, 0.04, 1), '#77706a', [2.4, 6.4, -1]), P(box(1.4, 2.5, 0.2, 0.02, 1), '#3b2a1c', [0, 1.4, 3.3])); return merge(o); };
const panes = () => merge([-2.4, 2.4].map(x => P(box(1.3, 1.2, 0.2, 0.02, 1), '#ffc46b', [x, 2.3, 3.3])));

const SPOTS = '#fff3d0';
// sky: top, horizon, sun colour, sun direction, clouds (0 to 1). land(x, z, d): height at d metres back from the flat.
export const PLACES = {
  alpine: { icon: '#3f8f52', sky: ['#2f74c4', '#cfe4f2', '#fff4dd'], sun: [-0.45, 0.62, 0.55], sunK: 3.6, amb: 0.75, fog: ['#c4dbea', 90, 420], cloud: 0.55, ground: ['#5d7a3c', 0.5], bounce: '#5c6b40',
    land: (x, z, d) => d * 0.12 * fbm(x * 0.03, z * 0.03) + Math.max(0, d - 34) ** 1.05 * 0.95 * ridge(x * 0.0085 + 3, z * 0.011), tint: (h, s, n) => h > 62 + n * 22 && s < 1.5 ? '#f2f6fa' : s > 0.85 ? '#8a8982' : h > 34 + n * 18 ? '#8b8f78' : n > 0.55 ? '#a9bd7c' : '#ffffff', road: 'tarmac', paint: '#d8402c' },
  canyon: { icon: '#d98a3a', sky: ['#3f7fc0', '#f3d6a8', '#ffe2b0'], sun: [-0.62, 0.4, 0.5], sunK: 3.8, amb: 0.7, fog: ['#ecc99a', 80, 400], cloud: 0.25, ground: ['#c98d57', 0.4], bounce: '#b07445',
    land: (x, z, d) => { const m = fbm(x * 0.016 + 8, z * 0.02 + 4, 3), k = Math.max(0, Math.min(1, (m - 0.44) * 14)) * Math.min(1, Math.max(0, (d - 26) / 14)); return d * 0.05 * m + k * (20 + 26 * noise(x * 0.012, 5)) + Math.min(1, Math.max(0, (d - 120) / 20)) * 34 * ridge(x * 0.01, 2); }, tint: (h, s) => s > 0.8 ? ['#a14e2c', '#c46a3a', '#8d4127', '#d98a55'][Math.floor(h / 2.6 + 40) % 4] : h > 12 ? '#d79a66' : '#ffffff', road: 'timber', paint: '#e0a020' },
  docks: { icon: '#2f7fae', sky: ['#4f8fc9', '#dbe8ee', '#fffaf0'], sun: [-0.35, 0.7, 0.5], sunK: 3.3, amb: 0.85, fog: ['#cddde6', 90, 420], cloud: 0.8, ground: ['#8b8e8f', 0.28, 'slabs'], bounce: '#76797a', sea: true,
    land: (x, z, d) => d > 58 ? -4 : 0, tint: () => '#ffffff', road: 'steel', paint: '#e8b81c' },
  city: { icon: '#5a46b8', night: true, sky: ['#070b1e', '#3a2b55', '#c9b8ff'], sun: [-0.4, 0.7, 0.45], sunK: 3.2, amb: 2.1, fog: ['#2a2444', 60, 330], cloud: 0.4, ground: ['#4a4e58', 0.35, 'street'], bounce: '#3d3550', shine: 0.42,
    land: () => 0, tint: () => '#ffffff', road: 'tarmac', paint: '#22c3e6' },
  snow: { icon: '#5b86b5', night: true, sky: ['#1c2c58', '#e79a7a', '#ffc79a'], sun: [-0.7, 0.32, 0.45], sunK: 2.5, amb: 0.85, fog: ['#b48c98', 70, 380], cloud: 0.5, ground: ['#e4ebf4', 0.12], bounce: '#a8b4d0', flakes: true,
    land: (x, z, d) => d * 0.14 * fbm(x * 0.03 + 5, z * 0.03) + Math.max(0, d - 34) ** 1.06 * 0.9 * ridge(x * 0.009 + 13, z * 0.012), tint: (h, s) => s > 1.15 ? '#77788a' : '#ffffff', road: 'timber', paint: '#c62f36' },
};

export function makeSky(R) {
  const v = c => new T.Color(c), d = new T.Vector3(...R.sun).normalize();
  const mat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: v(R.sky[0]) }, low: { value: v(R.sky[1]) }, glow: { value: v(R.sky[2]) }, sun: { value: d }, cloud: { value: R.cloud }, night: { value: R.night ? 1 : 0 }, t: { value: 0 } },
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 top,low,glow,sun;uniform float cloud,night,t;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float b(vec2 p){float s=0.,k=.5;for(int i=0;i<5;i++){s+=n(p)*k;p=p*2.03+17.;k*=.5;}return s;}
      void main(){vec3 e=normalize(d);float y=max(e.y,0.);vec3 c=mix(low,top,pow(smoothstep(0.,.62,y),.62));float s=max(dot(e,sun),0.);
        c+=glow*(pow(s,900.)*3.*(1.-night*.6)+pow(s,18.)*.22);
        vec2 q=e.xz/(e.y+.16)*1.25+vec2(t*.004,0.);float k=smoothstep(.62-cloud*.24,.92-cloud*.16,b(q));float lit=smoothstep(.2,.9,b(q+sun.xz*.22));
        vec3 cc=mix(mix(vec3(1.),glow,.35),mix(low,top,.45)*.85,lit*.75);if(night>.5)cc=mix(low,top,.55)*1.25;
        c=mix(c,cc,k*smoothstep(.02,.22,e.y)*.9);
        if(night>.5)c+=vec3(step(.9975,h(floor(e.xy*260.+e.z*90.))))*smoothstep(.2,.6,e.y)*(1.-k);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }` });
  const m = new T.Mesh(new T.SphereGeometry(430, 32, 20), mat); m.renderOrder = -1; m.frustumCulled = false; return m;
}

export function landscape(id, track, mat, floorY) {
  const R = PLACES[id], g = new T.Group(), L = track.end + 60, own = []; let n = 11; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const flat = -15, land = (x, z) => floorY + (z > flat ? 0 : R.land(x, z, flat - z));
  // The ground: finer near the track, reaching back to the hills.
  const xs = [], zs = [55, 30, 14, 4, -6, -15]; for (let x = -150; x < L + 170; x += 5) xs.push(x); for (let z = -18; z > -60; z -= 4) zs.push(z); for (let z = -62; z > -250; z -= 7) zs.push(z);
  const pos = [], uv = [], idx = [], w = zs.length; for (const x of xs) for (const z of zs) { pos.push(x, land(x, z), z); uv.push(x / 14, z / 14); }
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < w - 1; j++) { const a = i * w + j; idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); G.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); G.setIndex(idx); G.computeVertexNormals();
  const col = [], C = new T.Color(), nn = G.attributes.normal; for (let i = 0; i < pos.length / 3; i++) { const y = nn.getY(i); C.set(R.tint(pos[i * 3 + 1] - floorY, Math.sqrt(1 - y * y) / Math.max(0.05, y), fbm(pos[i * 3] * 0.06, pos[i * 3 + 2] * 0.06, 3))); col.push(C.r, C.g, C.b); } G.setAttribute('color', new T.BufferAttribute(new Float32Array(col), 3));
  const extra = { slabs: (c, w, h) => { c.strokeStyle = '#5f6263'; c.lineWidth = 2; c.strokeRect(0, 0, w, h); c.fillStyle = '#0002'; c.beginPath(); c.ellipse(w * 0.6, h * 0.4, 30, 18, 1, 0, 7); c.fill(); }, street: (c, w, h) => { c.fillStyle = '#c9cdd4'; c.fillRect(0, h * 0.5 - 2, w * 0.5, 4); } }[R.ground[2]];
  const tex = grain(R.ground[0], R.ground[1], extra); const floor = new T.Mesh(G, new T.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: R.shine || 0.96, metalness: R.shine ? 0.25 : 0 })); floor.receiveShadow = true; g.add(floor);
  // Lots of one thing in a single draw.
  const many = (geo, list, m = mat, cast = false) => { const im = new T.InstancedMesh(geo, m, Math.max(1, list.length)), M = new T.Matrix4(), Q = new T.Quaternion(), U = new T.Vector3(0, 1, 0); im.count = list.length; list.forEach(([x, z, s, a = rnd() * 6.3, y = land(x, z), tint], i) => { const k = Array.isArray(s) ? s : [s, s, s]; im.setMatrixAt(i, M.compose(new T.Vector3(x, y, z), Q.setFromAxisAngle(U, a), new T.Vector3(...k))); im.setColorAt(i, C.set(tint || '#fff')); }); im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false; g.add(im); return im; };
  const scatter = (count, z0, z1, s0, s1, ok = () => true) => { const o = []; for (let i = 0; i < count; i++) { const x = -90 + rnd() * (L + 200), z = z0 + rnd() * (z1 - z0); if (ok(x, z)) o.push([x, z, s0 + rnd() * (s1 - s0), undefined, land(x, z) - 0.15, `hsl(0,0%,${82 + rnd() * 18}%)`]); } return o; };
  const lights = [], bulbs = (list, c, r = 0.25) => { if (list.length) { const m = new T.MeshBasicMaterial({ color: c }); many(ball(r, 8), list, m); } };
  if (id === 'alpine') {
    many(pine(false), scatter(260, -21, -105, 1, 2.3, (x, z) => fbm(x * 0.03, z * 0.03) > 0.4)); many(leafy(['#4c7a34', '#5a8a3c', '#426e30'])(), scatter(34, -15, -34, 0.9, 1.5), mat, true);
    many(rock('#8b8a83'), scatter(46, -11, -46, 0.5, 1.8), mat, true); many(rock('#8b8a83', 1), scatter(26, 9, 16, 0.25, 0.6)); many(P(rough(new T.IcosahedronGeometry(0.8, 2), 0.9, 1.7), '#4f7a35'), scatter(120, 8, -24, 0.4, 1.1, (x, z) => z > 9 || z < -8));
  } else if (id === 'canyon') {
    many(cactus(), scatter(60, -9, -48, 0.7, 1.4), mat, true); many(rock('#b4683f'), scatter(70, -10, -50, 0.6, 2.6), mat, true); many(rock('#b4683f', 1), scatter(40, 8.5, 17, 0.2, 0.7));
    many(P(rough(new T.IcosahedronGeometry(0.7, 2), 1.2, 2), '#8a8a4c'), scatter(120, 9, -45, 0.4, 1, (x, z) => z > 8.5 || z < -8));
  } else if (id === 'docks') {
    const cs = ['#a63a2b', '#2f5f8f', '#c98a22', '#3c7a55', '#7d8790'], sets = cs.map(() => []); for (let x = -60; x < L + 60; x += 14) for (const z of [-19, -24.5, -36]) { if (rnd() < 0.2) continue; const k = 1 + Math.floor(rnd() * 4); for (let i = 0; i < k; i++) sets[Math.floor(rnd() * 5)].push([x + rnd(), z, 1, 0, floorY + i * 2.8]); }
    cs.forEach((c, i) => many(container(c), sets[i], mat, false)); for (let x = 10; x < L + 60; x += 110) { const c = new T.Mesh(crane(), mat); c.position.set(x, floorY, -55); c.scale.setScalar(1.15); g.add(c); own.push(c); } for (let x = 60; x < L; x += 150) { const s = new T.Mesh(shed(), mat); s.position.set(x, floorY, -48); g.add(s); }
    many(merge([P(box(1.6, 0.9, 0.5, 0.06), '#d8d9d6', [0, 0.45, 0])]), Array.from({ length: Math.ceil(L / 6) }, (_, i) => [i * 6 - 20, 8.5, 1, 0]));
    const sea = new T.Mesh(new T.PlaneGeometry(1100, 330), new T.MeshStandardMaterial({ color: '#2f5f74', roughness: 0.16, metalness: 0.35, bumpMap: grain('#888888', 0.9), bumpScale: 1.4 })); sea.material.bumpMap.repeat.set(90, 30); sea.rotation.x = -HALF; sea.position.set(L / 2, floorY - 1.4, -240); g.add(sea); own.sea = sea;
    many(merge([P(rough(new T.SphereGeometry(40, 24, 12), 0.7, 0.05, 0.42), '#7d93a0')]), [[-60, -330, 2], [140, -350, 2.6], [360, -340, 2.2], [560, -350, 2.6]], mat);
  } else if (id === 'city') {
    const win = (seed, cols) => picture(256, 512, (c, w, h) => { c.fillStyle = '#0b0d14'; c.fillRect(0, 0, w, h); for (let y = 0; y < 32; y++) for (let x = 0; x < 12; x++) { const q = hash(x + seed * 31, y + seed * 17), run = hash(y * 3.1, seed) > 0.8; if (q < 0.4 || run) { c.globalAlpha = 0.35 + hash(y, x + seed) * 0.65; c.fillStyle = cols[Math.floor(q * 97) % cols.length]; c.fillRect(x * 21.3 + 4, y * 16 + 4, 14, 9); } } c.globalAlpha = 1; });
    const maps = [win(1, ['#ffd99a', '#ffe9c4', '#ffc677']), win(2, ['#bfe0ff', '#e6f2ff', '#8fc2ff']), win(3, ['#ffd99a', '#bfe0ff', '#ffb0d8'])];
    maps.forEach((m, k) => { const list = []; for (let x = -130 + k * 9; x < L + 130; x += 27) for (const [z, lo, hi] of [[-32 - k * 2, 14, 34], [-62 - k * 8, 34, 78], [-115 - k * 9, 50, 120]]) if (rnd() > 0.18) { const h = lo + rnd() * (hi - lo), b = 11 + rnd() * 9, q = new T.BoxGeometry(b, h, b).toNonIndexed(), u = q.attributes.uv; for (let i = 0; i < u.count; i++) { const up = i >= 12 && i < 24; u.setXY(i, up ? 0.001 : Math.round(b / 1.6) / 12 * u.getX(i), up ? 0.001 : Math.round(h / 1.9) / 32 * u.getY(i)); } q.translate(x + rnd() * 9, floorY + h / 2, z); list.push(q); } const geo = T.mergeGeometries(list), mm = new T.MeshStandardMaterial({ color: '#454a5a', roughness: 0.5, metalness: 0.3, emissiveMap: m, emissive: '#ffffff', emissiveIntensity: 0.95 }); g.add(new T.Mesh(geo, mm)); own.push({ geometry: { dispose() {} }, material: { map: m, dispose() {} } }); });
    const L1 = [], L2 = []; for (let x = -40; x < L; x += 18) { L1.push([x, -14, 1, 0]); L2.push([x, -12, [1.4, 0.4, 3], 0, floorY + 8.42]); } many(lamp(), L1); bulbs(L2, '#ffe2ad'); 
    const neon = ['#ff3d81', '#25d9ff', '#ffb52e', '#7dff6b']; neon.forEach((c, k) => many(box(1, 1, 0.3, 0.1), Array.from({ length: Math.ceil(L / 70) }, (_, i) => [i * 70 + k * 17 - 10, -24.4, k % 2 ? [1.3, 8, 1] : [7, 1.3, 1], 0, floorY + 7 + (i * 3 + k * 5) % 9]), new T.MeshBasicMaterial({ color: c })));
  } else {
    many(pine(true), scatter(250, -20, -105, 1, 2.4, (x, z) => fbm(x * 0.03 + 9, z * 0.03) > 0.38), mat); many(rock('#c9d3e2'), scatter(50, -10, -46, 0.5, 1.7), mat, true); many(P(ball(1, 14), '#ffffff', [0, 0, 0], [0, 0, 0], [1.6, 0.4, 1]), scatter(70, 9, -18, 0.4, 1.2, (x, z) => z > 9 || z < -8));
    const homes = []; for (let x = 20; x < L; x += 58) homes.push([x + rnd() * 14, -25, 1.1, (rnd() - 0.5) * 0.5]); many(cabin(), homes); many(panes(), homes, new T.MeshBasicMaterial({ color: '#ffb75c' }));
    const wire = [[], [], [], []]; for (let x = -30; x < L; x += 1.3) wire[Math.round(x / 1.3) & 3].push([x, -10.5, 1, 0, floorY + 6.4 - Math.abs(Math.sin(x * Math.PI / 13)) * -1.5 - 1.5]); ['#ff4a3d', '#ffd23f', '#4fdc78', '#58b6ff'].forEach((c, i) => bulbs(wire[i], c, 0.13)); many(P(tube(0.09, 0.12, 6.6, 8), '#4a3829', [0, 3.3, 0]), Array.from({ length: Math.ceil(L / 13) }, (_, i) => [i * 13 - 32.5, -10.5, 1]));
  }
  let snow = null; if (R.flakes) { snow = new T.InstancedMesh(ball(0.045, 4), new T.MeshBasicMaterial({ color: '#ffffff' }), 260); snow.frustumCulled = false; g.add(snow); snow.seed = Array.from({ length: 260 }, () => [rnd() * 46, rnd() * 24, rnd() * 34, 0.6 + rnd()]); }
  const M = new T.Matrix4();
  return { group: g, update(t, at) {
    if (own.sea) { own.sea.material.bumpMap.offset.set(t * 0.02, t * 0.03); }
    if (snow) { snow.seed.forEach(([x, y, z, v], i) => { const m = (a, b) => ((a % b) + b) % b; snow.setMatrixAt(i, M.makeTranslation(at.x - 18 + m(x - t * 1.2 - at.x, 46), at.y - 8 + m(y - t * 2 * v - at.y, 24), at.z - 18 + m(z + Math.sin(t + i) * 0.6 - at.z, 34))); }); snow.instanceMatrix.needsUpdate = true; }
  } };
}
export { rough, beam };
