// The unicorn's body: skin, bones, face, mane and tail. It knows how to move, not what to do: brain.js decides that.
import { Bone, BufferAttribute, BufferGeometry, Color, DataTexture, Euler, FloatType, Group, LatheGeometry, NearestFilter, RGBAFormat, Matrix4, Mesh, Quaternion, Skeleton, SkinnedMesh, Vector2, Vector3 } from './vendor/three.js';
import { shadowOf, vinyl } from './light.js';
import { isFine } from './shapes.js';

const JOINT = { hips: [0, 0.57, -0.24], chest: [0, 0.57, 0.05], neck: [0, 0.74, 0.24], head: [0, 1.0, 0.36], earL: [0.2, 1.47, 0.36], earR: [-0.2, 1.47, 0.36], legFL: [0.155, 0.48, 0.23], legFR: [-0.155, 0.48, 0.23], legBL: [0.165, 0.48, -0.33], legBR: [-0.165, 0.48, -0.33], hoofFL: [0.166, 0.13, 0.245], hoofFR: [-0.166, 0.13, 0.245], hoofBL: [0.176, 0.13, -0.315], hoofBR: [-0.176, 0.13, -0.315] };
const PARENT = { chest: 'hips', neck: 'chest', head: 'neck', earL: 'head', earR: 'head' };
export const BIG = 1.24;                            // her head, compared with how it was shaped
const LEGS = ['FL', 'FR', 'BL', 'BR'];
const V = a => new Vector3(...a), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lidOf = x => clamp(x * 1.25 - 0.25, 0, 1);   // a little droop doesn't show: half-shut eyes look cross

// Her face and markings are painted straight onto the skin, in the shape's own coordinates (the numbers in bake.mjs).
const PARS = `
uniform vec3 dots, belly, hoof, earIn, blushCol, iris0, iris1, sock; uniform vec2 lids, gaze; uniform float happy, wide, blush, smile, mouth, wrinkle, pattern, socks, hornGlow;
float seg(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0)); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }`;
const PAINT = `
  vec3 B = vB, V_; { vec3 x = dFdx(vP), y = dFdy(vP), n0 = cross(x, y), bx = dFdx(vB), by = dFdy(vB), n1_ = cross(bx, by); float ln = max(length(n0), 1e-12); vec3 n = n0 / ln; float xx = dot(x, x), xy = dot(x, y), yy = dot(y, y), dt = max(xx * yy - xy * xy, 1e-16), vx = dot(V, x), vy = dot(V, y); V_ = normalize((bx * (yy * vx - xy * vy) + by * (xx * vy - xy * vx)) / dt + normalize(n1_) * dot(V, n)); }   // which way the eye looks from, on her own shape
  float side = B.x < 0.0 ? -1.0 : 1.0, ax = abs(B.x);
  float legs = smoothstep(0.56, 0.40, B.y);
  base = mix(base, belly, 0.85 * smoothstep(0.27, 0.13, length(vec3(B.x, (B.y - 0.40) * 1.0, (B.z + 0.02) * 0.45))) * (1.0 - smoothstep(0.0, 0.05, 0.30 - B.y)));
  base = mix(base, belly, 0.9 * smoothstep(0.24, 0.13, length((B - vec3(0.0, 1.050, 0.77)) * vec3(0.95, 1.35, 0.9))));
  if (pattern > 2.5) { vec2 g = vec2(atan(B.x, B.z + 0.1) * 5.0, B.y * 11.0), c = floor(g), f = fract(g) - 0.5; float h = hash(c); vec2 o = f - (vec2(h, fract(h * 7.0)) - 0.5) * 0.5; float s = length(o), k = 1.0; if (pattern > 4.5) { k = 1.55; s *= 1.0 - 0.24 * cos(atan(o.x, o.y) * 5.0); } else if (pattern > 3.5) { k = 1.7; o.y -= sqrt(abs(o.x)) * 0.36 - 0.05; s = length(o); } else if (pattern > 3.0) { k = 1.0; } base = mix(base, dots, step(0.55, h) * smoothstep(0.13 * k, 0.07 * k + 0.03 * (k - 1.0), s) * smoothstep(1.0, 0.8, B.y) * step(0.2, B.y)); }
  else if (pattern > 0.5 && pattern < 1.5) { vec3 d = vec3(ax - 0.24, B.y - 0.74, B.z + 0.34); float s = min(min(length(d) - 0.055, length(d - vec3(0.03, -0.10, 0.12)) - 0.04), min(length(d - vec3(0.0, -0.13, -0.05)) - 0.045, length(d - vec3(-0.07, 0.06, 0.13)) - 0.034)); base = mix(base, belly, smoothstep(0.006, -0.006, s)); }
  if (socks > 1.5) { float st = (B.y - 0.14) / 0.042; vec3 rb = 0.55 + 0.45 * cos(6.28318 * (floor(st) * 0.19 + vec3(0.0, 0.67, 0.33))); base = mix(base, mix(vec3(1.0), rb, 0.92), smoothstep(0.347, 0.341, B.y)); } else base = mix(base, sock, socks * smoothstep(0.36, 0.20, B.y));
  float hf = smoothstep(0.150, 0.143, B.y); base = mix(base, hoof, hf); shine += hf * 0.6; base *= 1.0 - hf * 0.16 * smoothstep(0.03, 0.0, B.y); base = mix(base, base * 1.12, hf * smoothstep(0.10, 0.145, B.y)); thin = 0.6 * smoothstep(1.46, 1.6, B.y) * step(0.17, ax);
  vec3 ec = B - vec3(side * 0.268, 1.635, 0.41); base = mix(base, earIn, step(0.36, B.z) * smoothstep(1.0, 0.75, length(vec2(ec.x + side * ec.y * 0.42, ec.y) / vec2(0.060, 0.145))) * step(1.45, B.y));
  float bl = length((B - vec3(side * 0.318, 1.030, 0.62)) * vec3(0.9, 1.45, 0.7)); base = mix(base, blushCol, blush * smoothstep(0.090, 0.035, bl) * 0.75);
  // eyes
  vec3 en = normalize(vec3(side * 0.50, -0.02, 0.86)), er = normalize(vec3(en.z, 0.0, -en.x)) * side, eu = cross(en, er) * side; vec3 e = B - vec3(side * 0.208, 1.170, 0.70);
  if (B.z > 0.42 && B.y > 0.95 && B.y < 1.46 && ax > 0.03) {
    vec2 p = vec2(dot(e, er), dot(e, eu)) / (vec2(0.101, 0.128) * (1.0 + wide * 0.1)); float lid = side > 0.0 ? lids.x : lids.y, px = max(fwidth(p.y), 0.001) * 1.2;
    float r = length(p), line = mix(-0.42 + 0.34 * p.x * p.x, 0.22 - 0.62 * p.x * p.x, happy);
    line += 0.10 * p.x * (1.0 - happy) * (1.0 - lid); float top = mix(1.35, line, lid) + (0.25 - 2.4 * p.x * p.x) * lid * (1.0 - lid), low = mix(-1.35, line, max(lid * lid, 0.0)); low = max(low, mix(-1.35, -0.62 - 0.25 * p.x * p.x, happy * 0.8 * (1.0 - lid)));
    float open = smoothstep(px, -px, r - 1.0) * smoothstep(px, -px, p.y - top) * smoothstep(px, -px, low - p.y);
    float rim = smoothstep(px, -px, r - 1.02 - 0.075 * smoothstep(0.0, 0.9, p.y)) * smoothstep(px, -px, p.y - top - 0.13) * smoothstep(px, -px, low - 0.09 - p.y) * max(smoothstep(0.05, 0.5, p.y), smoothstep(0.75, 1.0, lid));
    float ta = min(top, 0.70), up = mix(1.0, -0.5, lid * (1.0 - happy));
    float lash = min(seg(p, vec2(0.74, ta), vec2(1.02, ta + 0.20 * up)), seg(p, vec2(0.90, ta - 0.26), vec2(1.18, ta - 0.17 + 0.05 * up)));   // two short lashes
    float ink = max(rim, smoothstep(px, -px, lash - 0.045) * (1.0 - smoothstep(0.3, 0.7, happy * lid)));
    vec3 v3 = vec3(dot(V_, er), dot(V_, eu), max(dot(V_, en), 0.45)); vec2 deep_ = v3.xy / v3.z * vec2(0.055, 0.05) * open;   // the iris sits behind the glass
    // one big dark shiny eye: no white ring, deep at the top, glowing at the bottom, and light in it that stays put
    vec2 q = p - vec2(gaze.x * side, gaze.y) * vec2(0.13, 0.11) + deep_ * 0.6; float ir = length(q);
    vec3 eye = mix(iris1 * 1.15, iris0 * 0.42, smoothstep(-0.85, 0.25, q.y)); eye = mix(eye, iris0 * 0.16, smoothstep(0.60, 0.50, length((q - vec2(0.0, 0.10)) * vec2(1.0, 0.9))) * 0.85);
    eye = mix(eye, mix(iris1, vec3(1.0), 0.45), smoothstep(0.50, 0.0, length((q - vec2(0.0, -0.66)) * vec2(0.75, 1.35))) * 0.75); eye = mix(eye, iris0 * 0.30, smoothstep(0.86, 1.0, r) * 0.8);
    vec2 g_ = vec2(p.x * side, p.y) - gaze * 0.05; float hi = max(smoothstep(0.33 + px, 0.33 - px, length((g_ - vec2(-0.26, 0.40)) * vec2(1.0, 0.88))), max(smoothstep(0.165 + px, 0.165 - px, length(g_ - vec2(0.36, -0.30))), smoothstep(0.075 + px, 0.075 - px, length(g_ - vec2(0.10, -0.62)))));
    base = mix(base, iris0 * 0.34, ink); base = mix(base, eye * 0.72, open); vec3 Re = reflect(-V, N); extra += (eye * 0.30 + vec3(hi) * 1.5 + seen(Re, 0.12) * (0.025 + 0.16 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 4.0)) * (1.0 - hi)) * open; shine = mix(shine * (1.0 - ink * 0.7), 0.0, open);
  }
  // nose and mouth
  if (B.z > 0.66 && B.y < 1.2) {
    vec2 m = vec2(ax, B.y); float px = max(fwidth(B.y), 0.0004) * 1.2; vec3 ink = blushCol * 0.42;
    float no = length((m - vec2(0.026, 1.112 + wrinkle * 0.010)) * vec2(1.0, 0.85)) - 0.0082; base = mix(base, ink, smoothstep(px, -px, no) * 0.65);   // two tiny dots
    float wd = 0.043 + max(smile, 0.0) * 0.006 + mouth * 0.006, cu = m.x / wd * 2.0 - 1.0; float y0 = 1.066 + (smile > 0.0 ? smile * 0.0115 * (min(cu * cu, 1.5) - 0.5) : smile * m.x * m.x * 9.0 - smile * 0.008); float d = length(vec2(max(m.x - wd, 0.0), m.y - y0)) - 0.0054;   // a small cat smile
    float gape = mouth * 0.062 * sqrt(max(0.0, 1.0 - (m.x / wd) * (m.x / wd))); float in_ = smoothstep(px, -px, m.y - y0) * smoothstep(px, -px, y0 - gape - m.y) * step(m.x, wd) * step(0.02, mouth);
    vec3 inside = mix(vec3(0.42, 0.03, 0.13), vec3(1.0, 0.42, 0.52), smoothstep(px, -px, length((m - vec2(0.0, y0 - gape - 0.010)) * vec2(1.0, 1.2)) - 0.028)); base = mix(base, inside, in_); shine *= 1.0 - in_;
    base = mix(base, ink, smoothstep(px, -px, d)); if (mouth > 0.02) base = mix(base, ink, step(m.x, wd + 0.006) * smoothstep(0.0055 + px, 0.0055 - px, abs(m.y - (y0 - gape))));
  }
  { // a short velvety coat: fine nap that lies back along her, soft and pale at the edges
    float nap = (1.0 - hf) * (1.0 - smoothstep(0.02, 0.2, 1.0 - clamp(shine / max(gloss, 0.01), 0.0, 1.0))); vec3 q = vec3(B.x * 270.0, B.y * 62.0 + B.z * 60.0, B.z * 170.0 - B.y * 40.0); vec3 qw = fwidth(q); float far_ = smoothstep(1.6, 0.4, max(qw.x, max(qw.y, qw.z)));
    float h1 = far_ > 0.02 ? n3(q) : 0.5, h2 = rich > 0.5 ? n3(B * vec3(26.0, 17.0, 20.0)) : 0.5; base *= 1.0 + nap * ((h1 - 0.5) * 0.17 * far_ + (h2 - 0.5) * 0.07); if (rich > 0.5 && far_ > 0.02) N = tilt(N, dFdx(h1) * 0.0007 * nap * far_, dFdy(h1) * 0.0007 * nap * far_);
    shine *= 1.0 - 0.45 * nap; float e_ = 1.0 - clamp(dot(N, V), 0.0, 1.0); extra += mix(base, vec3(1.0), 0.45) * (skyCol * 0.42 + sunCol * 0.20 * max(0.0, 0.4 + 0.6 * dot(N, sunDir))) * e_ * e_ * e_ * nap * occ; }
  extra += vec3(1.0, 0.85, 0.5) * hornGlow * 0.35 * smoothstep(0.42, 0.0, length(B - vec3(0.0, 1.6, 0.66)));`;

// Chunky locks: which bone each hangs from, the path it takes, how thick it is along the way, and its colour.
const LOCKS = [
  { b: 'head', c: 0, p: [[0.02, 1.56, 0.48], [0.09, 1.665, 0.64], [0.255, 1.565, 0.755], [0.385, 1.40, 0.72], [0.455, 1.22, 0.60]], r: [0.10, 0.145, 0.145, 0.105, 0.014], k: 1.5 },
  { b: 'head', c: 1, p: [[-0.03, 1.56, 0.46], [-0.14, 1.655, 0.61], [-0.30, 1.545, 0.70], [-0.42, 1.34, 0.64]], r: [0.10, 0.135, 0.125, 0.014], k: 1.6 },
  { b: 'head', c: 2, p: [[0.03, 1.57, 0.32], [0.19, 1.61, 0.13], [0.37, 1.47, 0.12], [0.44, 1.28, 0.22], [0.40, 1.05, 0.27]], r: [0.10, 0.14, 0.135, 0.10, 0.012], k: 1.0 },
  { b: 'head', c: 0, p: [[-0.03, 1.56, 0.30], [-0.20, 1.60, 0.11], [-0.37, 1.45, 0.10], [-0.43, 1.27, 0.20], [-0.40, 1.10, 0.25]], r: [0.10, 0.14, 0.13, 0.09, 0.012], k: 1.0 },
  { b: 'head', c: 1, p: [[0, 1.52, 0.20], [0.05, 1.57, 0.02], [0.16, 1.36, -0.08], [0.24, 1.08, -0.08], [0.33, 0.88, -0.02]], r: [0.12, 0.16, 0.155, 0.115, 0.012], k: 0.8 },
  { b: 'head', c: 2, p: [[-0.07, 1.58, 0.50], [-0.105, 1.625, 0.66], [-0.155, 1.535, 0.765], [-0.21, 1.42, 0.78]], r: [0.07, 0.095, 0.085, 0.012], k: 1.8 },   // the bit of fringe on her forehead
  { b: 'neck', c: 2, p: [[-0.01, 1.32, 0.10], [-0.08, 1.26, -0.06], [-0.19, 1.06, -0.12], [-0.27, 0.86, -0.08], [-0.34, 0.74, -0.02]], r: [0.12, 0.145, 0.13, 0.09, 0.012], k: 0.8 },
  { b: 'head', c: 1, p: [[0.05, 1.56, 0.22], [0.17, 1.56, 0.02], [0.29, 1.38, -0.02], [0.35, 1.16, 0.0], [0.38, 0.98, 0.06]], r: [0.10, 0.14, 0.14, 0.10, 0.012], k: 0.9 },
  { b: 'head', c: 0, p: [[-0.03, 1.55, 0.20], [-0.13, 1.54, 0.0], [-0.26, 1.36, -0.03], [-0.34, 1.14, 0.0], [-0.37, 0.95, 0.06]], r: [0.10, 0.14, 0.14, 0.10, 0.012], k: 0.9 },
  { b: 'neck', c: 0, p: [[0, 1.10, 0.10], [0.05, 1.02, -0.08], [0.12, 0.90, -0.20], [0.22, 0.80, -0.22]], r: [0.10, 0.115, 0.09, 0.012], k: 1.0 },
  { b: 'hips', c: 0, p: [[0, 0.74, -0.48], [0.02, 0.93, -0.66], [0.06, 0.86, -0.90], [0.12, 0.58, -1.00], [0.10, 0.34, -0.92], [0.02, 0.26, -0.84]], r: [0.05, 0.12, 0.165, 0.155, 0.10, 0.012], k: 0.55 },
  { b: 'hips', c: 1, p: [[0, 0.73, -0.47], [-0.06, 0.88, -0.64], [-0.15, 0.76, -0.82], [-0.20, 0.50, -0.86], [-0.12, 0.33, -0.80]], r: [0.05, 0.11, 0.135, 0.11, 0.012], k: 0.6 },
  { b: 'hips', c: 2, p: [[0, 0.72, -0.47], [0.09, 0.84, -0.62], [0.20, 0.70, -0.76], [0.25, 0.46, -0.78], [0.33, 0.34, -0.72]], r: [0.05, 0.10, 0.12, 0.095, 0.012], k: 0.6 },
];
const NODES = 6, RINGS = 24, SIDES = 28;
// Thin wisps that lie along each lock: angle round it, how far out, thickness, length.
const WISPS = [[0.5, 0.74, 0.50, 0.97], [2.3, 0.78, 0.44, 0.93], [4.1, 0.72, 0.52, 1.0], [5.4, 0.80, 0.36, 0.9]];
const spline = (P, t) => { const n = P.length - 1, f = clamp(t, 0, 1) * n, i = Math.min(n - 1, f | 0), u = f - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n, i + 2)]; const one = (a, b, c, d) => 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u); return Array.isArray(b) ? b.map((_, k) => one(a[k], b[k], c[k], d[k])) : one(a, b, c, d); };

class Hair {
  constructor() {
    this.locks = LOCKS.map(l => ({ ...l, rest: Array.from({ length: NODES }, (_, i) => V(spline(l.p, i / (NODES - 1)))), at: Array.from({ length: NODES }, () => new Vector3()), v: Array.from({ length: NODES }, () => new Vector3()), rad: Array.from({ length: RINGS }, (_, i) => Math.max(0.008, spline(l.r, i / (RINGS - 1)))) }));
    // The shape never changes: the lock's middle line goes to the graphics chip as a small picture, and the chip grows the strands round it.
    const idx = [], A = [], B = [], ao = [], tints = []; let o = 0; const strand = (l, sides, rings, wisp) => { const seed = (l * 7.13 + (wisp ? wisp[0] : 0) * 3.7) % 1; for (let i = 0; i < rings; i++) for (let j = 0; j < sides; j++) { const f = i / (rings - 1), u = wisp ? 0.10 + 0.90 * f : f, a = o + i * sides + j, b = o + i * sides + (j + 1) % sides; A.push(l, u, j / sides * 6.28319, seed); B.push(...(wisp || [0, 0, 1, 1])); ao.push(0.58 + 0.42 * Math.min(1, u * 5)); tints.push([l, u]); if (i < rings - 1) idx.push(a, b, a + sides, b, b + sides, a + sides); } o += rings * sides; };
    this.locks.forEach((l, i) => { const f = isFine(); strand(i, f ? SIDES : 20, f ? RINGS : 16); WISPS.forEach((w, k) => { if (k < 3 || i > 1) strand(i, f ? 9 : 6, f ? 18 : 12, w); }); }); this.at_ = tints; const g = this.geo = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(o * 3), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(o * 3), 3)); g.setAttribute('tint', new BufferAttribute(new Float32Array(o * 3), 3)); g.setAttribute('ao', new BufferAttribute(new Float32Array(ao), 1)); g.setAttribute('lockA', new BufferAttribute(new Float32Array(A), 4)); g.setAttribute('lockB', new BufferAttribute(new Float32Array(B), 4)); g.setIndex(idx);
    this.pos = new Float32Array(RINGS * this.locks.length * 3 * 4); this.tex = new DataTexture(this.pos, RINGS, this.locks.length * 3, RGBAFormat, FloatType); this.tex.minFilter = this.tex.magFilter = NearestFilter; const uniforms = { strands: { value: this.tex } };
    this.mat = vinyl({ tinted: true, baked: true, gloss: 1.5, hair: RINGS, uniforms, paint: `float s1 = n3(vec3(vH.x * 5.0 + vH.z * 40.0, vH.y * 2.2, vB.x * 3.0)), s2 = rich > 0.5 ? n3(vec3(vH.x * 16.0, vH.y * 3.5, vB.x + vH.z * 9.0)) : s1; base *= 0.89 + 0.14 * s1 + 0.08 * s2; base = mix(base, base * base * 1.1, 0.14 * smoothstep(0.55, 0.25, s1)); base = mix(base, vec3(1.0), 0.12 * smoothstep(0.62, 0.85, s2)); if (rich > 0.5) N = grain(N, vec3(vH.x * 9.0, vH.y * 2.5, vB.x + vH.z * 9.0), 0.0022); thin = 0.35 * smoothstep(0.55, 1.0, vH.y);` });
    this.mesh = new Mesh(g, this.mat); this.mesh.customDepthMaterial = shadowOf({ hair: RINGS }, uniforms); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.fresh = true;
  }
  paint(cols) {
    const c = cols.map(x => new Color(x)), t = new Color(), T = this.geo.attributes.tint;
    this.at_.forEach(([k, u], i) => { const l = this.locks[k]; t.copy(c[l.c % c.length]).lerp(c[(l.c + 1) % c.length], u * u * 0.6); T.setXYZ(i, t.r, t.g, t.b); }); T.needsUpdate = true;
  }
  // push: { at, by } moves hair near a finger. balls: round things hair can't go through.
  step(dt, bones, bind, push, balls, wind = 0) {
    const w = new Vector3(), d = new Vector3(), n = Math.max(1, Math.ceil(dt / 0.017)), h = Math.min(dt, 0.05) / n;
    for (const l of this.locks) {
      const m = bones[l.b].matrixWorld, off = bind[l.b];
      l.goal ??= l.rest.map(() => new Vector3()); l.rest.forEach((r, i) => l.goal[i].copy(r).sub(off).applyMatrix4(m));
      if (this.fresh) l.at.forEach((p, i) => { p.copy(l.goal[i]); l.v[i].set(0, 0, 0); });
      for (let s = 0; s < n; s++) for (let i = 0; i < NODES; i++) {
        const p = l.at[i], v = l.v[i], g = l.goal[i]; if (i < 1) { p.copy(g); continue; }
        const k = 330 * l.k / (0.6 + i * 0.55), c = 2 * 0.36 * Math.sqrt(k); w.subVectors(g, p).multiplyScalar(k).addScaledVector(v, -c);
        w.y -= 1.1 * i; if (wind) w.x += Math.sin(wind * 1.7 + i * 0.6 + g.y * 3) * i * 0.9;
        if (push) { d.subVectors(p, push.at); const near = Math.exp(-d.lengthSq() * 14); if (near > 0.01) w.addScaledVector(push.by, near * 60 * Math.min(1, i / 2)); }
        v.addScaledVector(w, h); p.addScaledVector(v, h);
        d.subVectors(p, l.at[i - 1]); const len = d.length() || 1, want = l.goal[i].distanceTo(l.goal[i - 1]); p.addScaledVector(d, (clamp(len, want * 0.8, want * 1.12) - len) / len);
        for (const b of balls) { d.subVectors(p, b.at); const e = d.length(); if (e < b.r) p.addScaledVector(d, (b.r - e) / (e || 1)); } if (p.y < 0.05) p.y = 0.05;
      }
    }
    this.fresh = false; this.draw(bones);
  }
  draw(bones) {
    const D = this.pos, c = new Vector3(), t = new Vector3(), a = new Vector3(), b = new Vector3(), ref = new Vector3(), ch = [[], [], []], row = RINGS * 4; let o = 0;
    const sp = (A, f) => { const n = NODES - 1, x = f * n, i = Math.min(n - 1, x | 0), u = x - i, p0 = A[Math.max(0, i - 1)], p1 = A[i], p2 = A[i + 1], p3 = A[Math.min(n, i + 2)]; return 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u); };
    for (const l of this.locks) {
      for (let k = 0; k < 3; k++) for (let i = 0; i < NODES; i++) ch[k][i] = l.at[i].getComponent(k); const big = l.big ??= Math.max(...l.rad);
      ref.set(1, 0, 0).transformDirection(bones[l.b].matrixWorld);
      for (let i = 0; i < RINGS; i++) {
        const f = i / (RINGS - 1); c.set(sp(ch[0], f), sp(ch[1], f), sp(ch[2], f)); const e = Math.min(1, f + 0.03), g = Math.max(0, f - 0.03); t.set(sp(ch[0], e) - sp(ch[0], g), sp(ch[1], e) - sp(ch[1], g), sp(ch[2], e) - sp(ch[2], g)).normalize();
        a.copy(ref).addScaledVector(t, -ref.dot(t)); if (a.lengthSq() < 0.01) a.set(0, 0, 1).addScaledVector(t, -t.z); a.normalize(); ref.copy(a); b.crossVectors(t, a);
        let k = o + i * 4; D[k] = c.x; D[k + 1] = c.y; D[k + 2] = c.z; D[k + 3] = l.rad[i]; k += row; D[k] = a.x; D[k + 1] = a.y; D[k + 2] = a.z; D[k + 3] = big; k += row; D[k] = b.x; D[k + 1] = b.y; D[k + 2] = b.z; D[k + 3] = 0;
      }
      o += row * 3;
    }
    this.tex.needsUpdate = true;
  }
}

// The body mesh from body.bin (made by sources/eggicorn/bake.mjs), shared by every unicorn.
export function readBody(buf) {
  const d = new DataView(buf), n = d.getUint32(0, true), m = d.getUint32(4, true); let o = 8; const pos = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++, o += 2) pos[i] = d.getInt16(o, true) / 16000;
  const nor = new Float32Array(n * 3), ao = new Float32Array(n); for (let i = 0; i < n; i++, o += 4) { for (let k = 0; k < 3; k++) nor[i * 3 + k] = d.getInt8(o + k) / 127; ao[i] = d.getInt8(o + 3) / 127; }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('normal', new BufferAttribute(nor, 3)); g.setAttribute('ao', new BufferAttribute(ao, 1));
  g.setAttribute('skinIndex', new BufferAttribute(new Uint8Array(buf.slice(o, o += n * 4)), 4)); g.setAttribute('skinWeight', new BufferAttribute(new Uint8Array(buf.slice(o, o += n * 4)), 4, true)); g.setIndex(new BufferAttribute(new Uint16Array(buf.slice(o, o + m * 2)), 1)); return g;
}

// Everything that bends, with how fast it follows (turns a second) and how bouncy it is (1 is not at all).
const SPRINGS = { y: [3.2, 0.5], pitch: [2.6, 0.6], roll: [2.2, 0.62], twist: [2.4, 0.7], sway: [2, 0.7], squash: [4.5, 0.32], neck: [2.6, 0.6], hYaw: [1.9, 0.72], hPitch: [2.1, 0.68], hRoll: [2.2, 0.5], nod: [3.6, 0.5], earL: [4.6, 0.32], earR: [4.6, 0.32], earOut: [3.4, 0.45], lid: [5.5, 0.9], happy: [5, 1], wide: [4, 0.6], smile: [4, 0.8], mouth: [7, 0.7], blush: [1.6, 1], glow: [2.4, 0.9], gx: [5.5, 0.85], gy: [5.5, 0.85], wrinkle: [6, 0.8], stickF: [3, 1], stickB: [3, 1], spread: [3, 0.7] };
const FEET = LEGS.flatMap(l => ['x', 'y', 'z'].map(a => l + a)); for (const f of FEET) SPRINGS[f] = [5, 0.72];
// Ways to hold herself. Anything not named goes back to standing.
export const POSES = {
  stand: {},
  sit: { pitch: -0.62, y: -0.235, BLz: 0.34, BRz: 0.34, BLx: 0.11, BRx: -0.11, FLz: -0.02, FRz: -0.02, FLx: -0.02, FRx: 0.02 },
  lie: { y: -0.31, pitch: -0.03, FLz: 0.26, FRz: 0.22, FLx: 0.03, FRx: -0.05, BLz: 0.20, BRz: 0.22, BLx: 0.13, BRx: -0.10 },
  sleep: { y: -0.32, pitch: 0.05, roll: 0.10, neck: 0.95, nod: 0.2, hRoll: 0.34, smile: 0.7, FLz: 0.26, FRz: 0.20, FLx: 0.05, FRx: -0.05, BLz: 0.20, BRz: 0.22, BLx: 0.13, BRx: -0.10, lid: 1, earL: 0.35, earR: 0.35 },
  back: { y: -0.285, roll: 2.05, pitch: -0.20, stickF: 1, stickB: 1, neck: 1.0, FLy: 0.12, FRy: 0.12, BLy: 0.10, BRy: 0.10, FLz: 0.05, FRz: 0.05, spread: 0.06 },
  bow: { pitch: 0.42, y: -0.10, FLz: 0.20, FRz: 0.20, neck: 0.1 },
  eat: { pitch: 0.14, y: 0.02, neck: 0.38, nod: 0.24, FLx: 0.05, FRx: -0.05, FLz: 0.03, FRz: 0.03 },
  rear: { pitch: -0.75, y: 0.06, stickF: 1, FLy: 0.14, FRy: 0.08, FLz: 0.10, FRz: 0.10, BLz: 0.06, BRz: 0.06 },
  tuck: { y: -0.02, stickF: 1, stickB: 1, FLy: 0.16, FRy: 0.16, BLy: 0.14, BRy: 0.14, FLz: 0.05, FRz: 0.05, BLz: -0.05, BRz: -0.05 },
};

export class Unicorn {
  constructor(body, scene) {
    this.root = new Group(); this.bones = {}; this.bind = {}; this.P = {}; this.t = 0; for (const k in SPRINGS) this.P[k] = { x: 0, v: 0, to: 0 };
    for (const k in JOINT) { const b = this.bones[k] = new Bone(); this.bind[k] = V(JOINT[k]); b.position.copy(this.bind[k]); if (PARENT[k]) { b.position.sub(this.bind[PARENT[k]]); this.bones[PARENT[k]].add(b); } else this.root.add(b); }
    const c = v => ({ value: new Color(v) }), f = v => ({ value: v });
    this.u = { dots: c('#fff'), belly: c('#fff'), hoof: c('#fff'), earIn: c('#fff'), blushCol: c('#fff'), iris0: c('#fff'), iris1: c('#fff'), sock: c('#fff'), lids: f(new Vector2()), gaze: f(new Vector2()), happy: f(0), wide: f(0), blush: f(0.5), smile: f(1), mouth: f(0), wrinkle: f(0), pattern: f(0), socks: f(0), hornGlow: f(0), poke: f(new Vector3(0, -9, 0)), pokeBy: f(0) };
    this.skin = vinyl({ baked: true, poked: true, gloss: 0.72, pars: PARS, paint: PAINT, uniforms: this.u });
    this.mesh = new SkinnedMesh(body, this.skin); this.mesh.castShadow = true; this.mesh.frustumCulled = false; this.root.add(this.mesh); this.root.updateMatrixWorld(true);
    const list = Object.keys(JOINT).map(k => this.bones[k]); this.mesh.bind(new Skeleton(list)); scene.add(this.root);
    // The horn: a soft twist, a little see-through at the tip.
    const pts = []; const tall = isFine() ? 90 : 54, wide = isFine() ? 48 : 28; for (let i = 0; i <= tall; i++) { const t = i / tall; pts.push(new Vector2(0.088 * (1 - t) ** 0.72 + 0.010, t * 0.30)); } const hg = new LatheGeometry(pts, wide), hp = hg.attributes.position, hn = []; for (let i = 0; i < hp.count; i++) { const x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i), a = Math.atan2(z, x), s = 1 + (0.30 * Math.abs(Math.sin(a + y * 26)) ** 0.7 - 0.19) * (1 - y * 1.3); hp.setXYZ(i, x * s, y, z * s); } hg.computeVertexNormals(); { const N = hg.attributes.normal, n = tall + 1; for (let i = 0; i < n; i++) { const j = wide * n + i, v = new Vector3().fromBufferAttribute(N, i).add(new Vector3().fromBufferAttribute(N, j)).normalize(); N.setXYZ(i, v.x, v.y, v.z); N.setXYZ(j, v.x, v.y, v.z); } }
    this.horn0 = { value: new Color() }; this.horn1 = { value: new Color() }; this.hornMat = vinyl({ gloss: 2, uniforms: { horn0: this.horn0, horn1: this.horn1, hornGlow: this.u.hornGlow }, pars: 'uniform vec3 horn0, horn1; uniform float hornGlow;', paint: 'float up = vB.y / 0.30, gr = abs(sin(atan(vB.z, vB.x) + vB.y * 26.0)); base = mix(horn0, horn1, up); base *= 0.72 + 0.34 * smoothstep(0.0, 0.5, gr); base = mix(base, 0.6 + 0.4 * cos(6.283 * (vec3(0.0, 0.33, 0.67) + dot(N, V) * 0.9 + up * 0.5)), 0.16); metal = 0.35; thin = 0.35; extra += base * hornGlow * (0.25 + 0.65 * up);' });
    this.horn = new Mesh(hg, this.hornMat); this.horn.position.set(0, 1.560, 0.575).sub(this.bind.head); this.horn.rotation.x = 0.42; this.horn.castShadow = true; this.bones.head.add(this.horn); this.tip = new Group(); this.tip.position.y = 0.30; this.horn.add(this.tip);
    this.hair = new Hair(); scene.add(this.hair.mesh); this.worn = {}; this.balls = [{ at: new Vector3(), r: 0.42, b: 'head', o: V([0, 1.24, 0.42]) }, { at: new Vector3(), r: 0.29, b: 'chest', o: V([0, 0.57, 0.08]) }, { at: new Vector3(), r: 0.29, b: 'hips', o: V([0, 0.57, -0.24]) }];
    this.pose = 'stand'; this.extra = {}; this.pos = new Vector3(); this.heading = 0; this.speed = 0; this.step = 0; this.look = null; this.aim = 1; this.blinkAt = 2; this.earAt = 1; this.shiftAt = 3; this.breath = 0; this.calm = 0; this.lift = 0; this.liftV = 0; this.size = 1; this.on = {}; this.kick = 0; this.bones.head.scale.setScalar(BIG); this.bones.head.position.y -= 0.06; this.gait = 0;
  }
  dress(f, mane) {
    const u = this.u; this.friend = f; u.dots.value.set(f.dots || '#fff5b3'); this.skin.uniforms.color.value.set(f.body); u.belly.value.set(f.belly); u.hoof.value.set(f.hoof); u.earIn.value.set(f.belly).lerp(new Color(f.blush), 0.4); u.blushCol.value.set(f.blush); u.iris0.value.set(f.iris[0]); u.iris1.value.set(f.iris[1]); u.sock.value.set(f.mane[1]); u.pattern.value = f.pattern; u.socks.value = f.pattern === 2 ? 1 : 0;
    this.horn0.value.set(f.horn[0]); this.horn1.value.set(f.horn[1]); this.hair.paint(mane || f.mane); this.hair.fresh = true;
  }
  show(v) { this.root.visible = this.hair.mesh.visible = v; if (v) this.hair.fresh = true; }
  bump(k, v) { this.P[k].v += v; }                  // a quick knock to one spring
  hop(v = 2.6) { if (this.lift <= 0.001) { this.liftV = v; this.lift = 0.002; this.bump('squash', -2.4); } }
  world(bone, p, out = new Vector3()) { return out.copy(p).sub(this.bind[bone]).applyMatrix4(this.bones[bone].matrixWorld); }
  // Where a line from the eye meets her skin, bent as she is right now: the place, the bone it moves with, and which way is out.
  onSkin({ o, d }) {
    const g = this.mesh.geometry, A = g.attributes, P = A.position.array, I = A.skinIndex.array, W = A.skinWeight.array, ix = g.index.array, n = A.position.count, out = this.bent ??= new Float32Array(n * 3), list = this.mesh.skeleton.bones, M = list.map((b, i) => new Matrix4().multiplyMatrices(b.matrixWorld, this.mesh.skeleton.boneInverses[i]).elements);
    for (let i = 0; i < n; i++) { let x = 0, y = 0, z = 0, sum = 0; const a = P[i * 3], b = P[i * 3 + 1], c = P[i * 3 + 2]; for (let k = 0; k < 4; k++) { const w = W[i * 4 + k] / 255; if (!w) continue; const m = M[I[i * 4 + k]]; sum += w; x += w * (m[0] * a + m[4] * b + m[8] * c + m[12]); y += w * (m[1] * a + m[5] * b + m[9] * c + m[13]); z += w * (m[2] * a + m[6] * b + m[10] * c + m[14]); } out[i * 3] = x / (sum || 1); out[i * 3 + 1] = y / (sum || 1); out[i * 3 + 2] = z / (sum || 1); }
    let best = 1e9, tri = -1; const a = new Vector3(), b = new Vector3(), c = new Vector3(), p = new Vector3(), q = new Vector3(), t = new Vector3(); for (let i = 0; i < ix.length; i += 3) { a.fromArray(out, ix[i] * 3); b.fromArray(out, ix[i + 1] * 3).sub(a); c.fromArray(out, ix[i + 2] * 3).sub(a); p.crossVectors(d, c); const det = b.dot(p); if (det < 1e-10) continue; t.subVectors(o, a); const u = t.dot(p) / det; if (u < 0 || u > 1) continue; q.crossVectors(t, b); const v = d.dot(q) / det; if (v < 0 || u + v > 1) continue; const far = c.dot(q) / det; if (far > 0 && far < best) { best = far; tri = i; } }
    if (tri < 0) return null; a.fromArray(out, ix[tri] * 3); b.fromArray(out, ix[tri + 1] * 3).sub(a); c.fromArray(out, ix[tri + 2] * 3).sub(a); const out_ = new Vector3().crossVectors(b, c).normalize(), at = o.clone().addScaledVector(d, best), v = ix[tri]; let k = 0; for (let j = 1; j < 4; j++) if (W[v * 4 + j] > W[v * 4 + k]) k = j; const bone = Object.keys(this.bones).find(q => this.bones[q] === list[I[v * 4 + k]]), B = this.bones[bone], local = B.worldToLocal(at.clone()), up = B.worldToLocal(at.clone().add(out_)).sub(local).normalize();
    return { at, bone, local, turn: new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), up) };
  }
  headAt(out) { return this.world('head', new Vector3(0, 1.22, 0.5), out); }
  mouthAt(out) { return this.world('head', new Vector3(0, 1.055, 0.86), out); }
  update(dt) {
    dt = Math.min(dt, 0.05); this.t += dt; const P = this.P, t = this.t, pose = POSES[this.pose], X = this.extra, sleepy = this.pose === 'sleep';
    for (const k in P) P[k].to = (pose[k] || 0) + (X[k] || 0); if (pose.lid === undefined && X.smile === undefined) P.smile.to += 1; P.blush.to += 0.45;
    // breathing, weight shifting, ear flicks, blinks
    this.breath += dt * (sleepy ? 1.5 : 2.3 + this.speed * 2); const br = Math.sin(this.breath); P.y.to += br * (sleepy ? 0.012 : 0.006); P.squash.to += br * (sleepy ? 0.014 : 0.006); P.nod.to += Math.sin(this.breath - 0.7) * 0.016;
    if ((this.shiftAt -= dt) < 0) { this.shiftAt = 2.5 + Math.random() * 4; this.shift = this.pose === 'stand' && this.speed < 0.05 ? (Math.random() - 0.5) * 0.075 : 0; this.tilt = Math.random() < 0.35 ? (Math.random() - 0.5) * 0.3 : 0; } P.sway.to += this.shift || 0; P.roll.to -= (this.shift || 0) * 0.8; if (!sleepy) P.hRoll.to += this.tilt || 0;
    if ((this.earAt -= dt) < 0) { this.earAt = 1.2 + Math.random() * 3.5; this.bump(Math.random() < 0.5 ? 'earL' : 'earR', 9); }
    if ((this.blinkAt -= dt) < -0.13) this.blinkAt = Math.random() < 0.2 ? 0.16 : 2 + Math.random() * 3.5; if (this.blinkAt < 0) P.lid.to = 1;
    // hopping
    if (this.lift > 0 || this.liftV > 0) { this.liftV -= 9.5 * dt; this.lift += this.liftV * dt; if (this.lift <= 0) { this.lift = 0; this.on.land?.(this.liftV); this.bump('squash', clamp(-this.liftV * 1.5, 0, 5)); this.liftV = 0; } }
    // walking
    const sp = this.speed; this.gait += (Math.min(1, sp / 0.5) - this.gait) * Math.min(1, dt * 9); const G = this.gait; this.step += dt * (sp > 0.02 ? 5.2 + sp * 4.6 : 0); const st = Math.min(0.17, 0.05 + sp * 0.075) * G, trot = clamp((sp - 0.7) / 0.8, 0, 1);
    P.y.to += G * Math.abs(Math.sin(this.step)) * (0.02 + 0.055 * trot); P.roll.to += G * Math.sin(this.step) * 0.045; P.pitch.to += G * Math.sin(this.step * 2 + 0.6) * 0.03; P.nod.to += G * Math.sin(this.step * 2) * 0.05; P.neck.to -= trot * 0.12;
    const foot = LEGS.map((_, i) => { const ph = this.step + (i === 0 || i === 3 ? 0 : Math.PI) + (i > 1 ? (1 - trot) * 0.7 : 0), s = Math.sin(ph), up = Math.max(0, s); const down = s > 0; if (this.down?.[i] && !down && G > 0.4) this.on.step?.(i, sp); (this.down ??= [])[i] = down; return [Math.cos(ph) * -st, up * (0.05 + 0.07 * trot) * G]; });
    // happy kicking on her back
    if (this.kick > 0) LEGS.forEach((l, i) => { P[l + 'y'].to += Math.sin(t * 15 + i * 1.7) * 0.07 * this.kick; P[l + 'z'].to += Math.cos(t * 15 + i * 1.7) * 0.10 * this.kick; });
    // looking: eyes first, then the head
    const head = this.bones.head, dir = new Vector3(); let yaw = 0, pit = 0;
    if (this.look && !sleepy) { this.root.worldToLocal(dir.copy(this.look)); const hp = this.root.worldToLocal(this.headAt(new Vector3())); dir.sub(hp); yaw = Math.atan2(dir.x, dir.z); pit = -Math.atan2(dir.y, Math.hypot(dir.x, dir.z)); const off = Math.abs(yaw) > 2.3 ? 0 : 1; yaw = clamp(yaw, -1.15, 1.15) * off; pit = clamp(pit, -0.6, 0.65) * off; }
    this.eyeYaw = (this.eyeYaw || 0) + (yaw - (this.eyeYaw || 0)) * Math.min(1, dt * 5); this.eyePit = (this.eyePit || 0) + (pit - (this.eyePit || 0)) * Math.min(1, dt * 5);
    P.hYaw.to = (P.hYaw.to + this.eyeYaw * 0.86) * this.aim + (X.hYaw || 0) * (1 - this.aim); P.hPitch.to = (P.hPitch.to + this.eyePit * 0.86) * this.aim; P.gx.to = clamp((yaw - P.hYaw.x) * 1.6, -1, 1); P.gy.to = clamp(-(pit - P.hPitch.x) * 1.8, -1, 1);
    const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; for (const k in P) { const s = P[k], [f, z] = SPRINGS[k], w = f * 6.2832; for (let i = 0; i < n; i++) { s.v += ((s.to - s.x) * w * w - 2 * z * w * s.v) * h; s.x += s.v * h; } }
    // bones
    const B = this.bones, x = k => P[k].x, q = new Quaternion(), e = new Euler(), sq = clamp(x('squash'), -0.35, 0.35); this.root.position.copy(this.pos); this.root.position.y += this.lift; this.root.rotation.y = this.heading; this.root.scale.set(this.size * (1 + sq * 0.5), this.size * (1 - sq), this.size * (1 + sq * 0.5));
    B.hips.position.set(x('sway'), this.bind.hips.y + x('y') - 0.075 * clamp(1 + x('y') / 0.2, 0, 1), this.bind.hips.z); B.hips.quaternion.setFromEuler(e.set(x('pitch'), x('twist') * 0.6, x('roll'), 'YXZ')); B.chest.quaternion.setFromEuler(e.set(sq * 0.3, x('twist') * 0.5, 0, 'YXZ'));
    const chestQ = B.hips.quaternion.clone().multiply(B.chest.quaternion), want = new Quaternion().setFromEuler(e.set(x('hPitch') + x('nod'), x('hYaw'), x('hRoll'), 'YXZ')), upside = clamp((Math.abs(x('roll')) - 0.8) / 1.2, 0, 1);
    if (upside > 0) want.slerp(q.setFromEuler(e.set(-0.12 + x('nod'), 0.95 + x('hYaw') * 0.3, 0.72 + x('hRoll'), 'YXZ')), upside); e.order = 'XYZ';
    const rel = chestQ.clone().invert().multiply(want); B.neck.quaternion.identity().slerp(rel, 0.4).premultiply(q.setFromEuler(e.set(x('neck'), 0, 0))); B.head.quaternion.copy(chestQ.clone().multiply(B.neck.quaternion).invert().multiply(want));
    B.earL.rotation.set(x('earL') * -0.6, x('earL') * 0.5, -x('earOut') - x('earL') * 0.3); B.earR.rotation.set(x('earR') * -0.6, x('earR') * -0.5, x('earOut') + x('earR') * 0.3);
    B.hips.updateMatrix(); B.chest.updateMatrix(); const hipsM = B.hips.matrix, chestM = new Matrix4().multiplyMatrices(hipsM, B.chest.matrix), a = new Vector3(), g = new Vector3(), b = new Vector3(), dn = new Vector3(0, -1, 0);
    LEGS.forEach((l, i) => {
      const front = i < 2, bone = B['leg' + l], hoof = B['hoof' + l], M = front ? chestM : hipsM, bq = front ? chestQ : B.hips.quaternion, off = this.bind[front ? 'chest' : 'hips'], s = i % 2 ? -1 : 1, stick = clamp(x(front ? 'stickF' : 'stickB'), 0, 1);
      a.copy(this.bind['leg' + l]).sub(off).applyMatrix4(M); const F = this.bind['hoof' + l], ox = x(l + 'x') + s * x('spread'), oy = x(l + 'y'), oz = x(l + 'z');
      g.set(F.x + ox, Math.max(F.y - 0.01, F.y + oy + foot[i][1]), F.z + oz + foot[i][0]); if (stick > 0.001) { b.set(F.x + ox, F.y + oy, F.z + oz).sub(off).applyMatrix4(M); g.lerp(b, stick); }
      const d = b.subVectors(g, a), len = d.length(), rest = 0.35; d.divideScalar(len || 1); bone.position.copy(a); bone.quaternion.copy(bq).multiply(q.setFromUnitVectors(dn, d.applyQuaternion(bq.clone().invert()))); const st = clamp(len / rest, 0.35, 1.7), fat = 1 + (1 - Math.min(1.2, st)) * 0.25; bone.scale.set(fat, st, fat);
      hoof.position.copy(g); hoof.quaternion.setFromEuler(e.set(foot[i][1] * 5, 0, 0)).slerp(bone.quaternion, Math.max(stick, clamp(oz * 0.0, 0, 1)));
    });
    this.root.updateMatrixWorld(true);
    const u = this.u; u.lids.value.set(lidOf(x('lid') + (X.lidL || 0)), lidOf(x('lid') + (X.lidR || 0))); u.gaze.value.set(clamp(x('gx'), -1, 1), clamp(x('gy'), -1, 1)); for (const [k, s] of [['happy', 'happy'], ['wide', 'wide'], ['smile', 'smile'], ['mouth', 'mouth'], ['blush', 'blush'], ['wrinkle', 'wrinkle'], ['hornGlow', 'glow']]) u[k].value = clamp(x(s), k === 'smile' ? -1 : 0, 1.3);
    u.pokeBy.value += ((this.poked ? 0.055 : 0) - u.pokeBy.value) * Math.min(1, dt * 12); if (this.poked) u.poke.value.lerp(this.poked, u.pokeBy.value < 0.01 ? 1 : 0.4);
    for (const k of this.balls) this.world(k.b, k.o, k.at).multiplyScalar(1), k.r0 ??= k.r, k.r = k.r0 * this.size; if (this.root.visible) this.hair.step(dt, B, this.bind, this.push, this.balls, this.windy);
  }
}
