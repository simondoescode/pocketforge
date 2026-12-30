// All the light. A soft key from the front, the sun (or moon) coming through the window behind, the room's own colours
// bouncing back, shadows on everything, and one glow (the lamp or an egg).
// U is shared by every shiny thing, so changing a number here changes them all at once.
import { Color, Matrix4, ShaderMaterial, Vector3, Vector4 } from './vendor/three.js';

export const U = {
  sunDir: { value: new Vector3(-0.55, 0.75, 0.62).normalize() }, sunCol: { value: new Color(1.5, 1.4, 1.25) },
  skyCol: { value: new Color(0.8, 0.6, 0.7) }, floorCol: { value: new Color(0.6, 0.5, 0.4) },
  rimDir: { value: new Vector3(0.45, 0.5, -0.85).normalize() }, rimCol: { value: new Color(0.7, 0.6, 1.1) },
  glowPos: { value: new Vector3(0, 1, 0) }, glowCol: { value: new Color(0, 0, 0) }, time: { value: 0 },
  winDir: { value: new Vector3(-0.20, 0.86, -1.0).normalize() }, winCol: { value: new Color(0, 0, 0) },        // light through the window; walls sets where it can come in
  env: { value: null }, envOn: { value: 0 }, envAt: { value: new Vector3(0, 1.3, 0.6) }, indoors: { value: 1 },   // a small picture of the room in every direction
  shadowMap: { value: null }, shadowAt: { value: new Matrix4() }, shadowOn: { value: 0 },
  balls: { value: Array.from({ length: 7 }, () => new Vector4(0, -9, 0, 0.01)) },                               // her hooves, body and head, for soft shade on the floor
  rich: { value: 1 }, expose: { value: 0.90 }, toned: { value: 1 },
};

const VERT = `
#include <common>
#include <skinning_pars_vertex>
attribute float ao; attribute vec3 tint; attribute float lit; attribute vec3 mat;
uniform vec3 poke; uniform float pokeBy, time;
varying vec3 vN, vP, vB, vT, vM; varying float vA, vL; varying vec2 vU;
#ifdef HAIR
  uniform highp sampler2D strands; attribute vec4 lockA, lockB; varying vec3 vDir; varying vec3 vH;
  vec4 at_(float r, float row) { float i = floor(r); int y = int(row + 0.5); return mix(texelFetch(strands, ivec2(int(i), y), 0), texelFetch(strands, ivec2(min(int(i) + 1, HAIR - 1), y), 0), r - i); }
#endif
void main() {
  #ifdef HAIR
    // lockA: lock, how far along, angle round, wisp's own number. lockB: angle and distance from the middle, thickness, length.
    float f = lockA.y * lockB.w, r = min(f, 1.0) * float(HAIR - 1), row = lockA.x * 3.0; vec4 c = at_(r, row), a = at_(r, row + 1.0), b = at_(r, row + 2.0), past = at_(max(r - 1.0, 0.0), row), next = at_(min(r + 1.0, float(HAIR - 1)), row);
    vec3 dir = normalize(next.xyz - past.xyz); c.xyz += dir * max(f - 1.0, 0.0) * 0.9 * a.w; float taper = sin(3.14159 * min(1.0, 0.12 + 0.88 * lockA.y)), wisp = step(0.001, lockB.y);
    float rad = mix(c.w, a.w * lockB.z * pow(max(taper, 0.0), 0.75) * 0.62 + 0.004, wisp), an = lockA.z + f * 2.2;
    vec3 mid = c.xyz + (a.xyz * cos(lockB.x + f * 1.5) + b.xyz * sin(lockB.x + f * 1.5)) * lockB.y * mix(c.w, a.w, smoothstep(0.5, 1.1, f) * 0.45) * wisp;
    float g = (cos(an * 5.0) + 0.45 * cos(an * 9.0 + 1.0)) * mix(1.0, 0.5, wisp), dg = (-5.0 * sin(an * 5.0) - 4.05 * sin(an * 9.0 + 1.0)) * mix(1.0, 0.5, wisp);
    vec3 out_ = a.xyz * cos(an) + b.xyz * sin(an), side_ = b.xyz * cos(an) - a.xyz * sin(an); float tilt = clamp((past.w - next.w) * 5.5, -0.7, 1.0) * (1.0 - wisp);
    vec3 transformed = mid + out_ * rad * (0.955 + 0.045 * g), objectNormal = normalize(out_ - side_ * dg * 0.085 + dir * tilt); vB = vec3(lockA.x, f, lockA.w); vDir = dir; vH = vec3(an, f, lockA.w); vec4 w = vec4(transformed, 1.0); vN = objectNormal;
  #else
  #include <skinbase_vertex>
  #include <beginnormal_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vB = position; vec4 w = modelMatrix * vec4(transformed, 1.0); vN = normalize(mat3(modelMatrix) * objectNormal);
  #endif
  vA = 1.0; vT = vec3(1.0); vL = 0.0; vM = vec3(0.0); vU = vec2(0.0);
  #ifdef BAKED
    vA = ao;
  #endif
  #ifdef TINTED
    vT = tint;
  #endif
  #ifdef LITBITS
    vL = lit;
  #endif
  #ifdef MADE
    vM = mat;
  #endif
  #ifdef MAPPED
    vU = uv;
  #endif
  #ifdef POKED
    vec3 away = w.xyz - poke; w.xyz -= vN * pokeBy * exp(-dot(away, away) * 55.0);
  #endif
  #BEND
  vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FRAG = `
uniform vec3 sunDir, sunCol, skyCol, floorCol, rimDir, rimCol, glowPos, glowCol, color, emissive, winDir, winCol, envAt;
uniform float gloss, alpha, time, envOn, shadowOn, rich, expose, toned, indoors; uniform vec4 balls[7];
uniform samplerCube env; uniform sampler2DShadow shadowMap; uniform mat4 shadowAt;
varying vec3 vN, vP, vB, vT, vM; varying float vA, vL; varying vec2 vU;
#ifdef MAPPED
  uniform sampler2D map, bump; uniform float bumpBy;
#endif
#ifdef HAIR
  varying vec3 vDir, vH;
#endif
float n1(vec3 p) { return fract(sin(dot(p, vec3(12.989, 78.233, 37.719))) * 43758.5453); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(n1(i), n1(i + vec3(1, 0, 0)), f.x), mix(n1(i + vec3(0, 1, 0)), n1(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(n1(i + vec3(0, 0, 1)), n1(i + vec3(1, 0, 1)), f.x), mix(n1(i + vec3(0, 1, 1)), n1(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
// Leans the surface by the slope of a height, so fine detail catches the light without any more shape.
vec3 tilt(vec3 N, float hx, float hy) { vec3 dx = dFdx(vP), dy = dFdy(vP), a = cross(dy, N), b = cross(N, dx); float det = dot(dx, a); return normalize(abs(det) * N - sign(det) * (hx * a + hy * b)); }
vec3 lean(vec3 N, float h) { return tilt(N, dFdx(h), dFdy(h)); }
// Fine grain, faded out where it would only shimmer.
vec3 grain(vec3 N, vec3 p, float by) { vec3 px = dFdx(p), py = dFdy(p); float k = smoothstep(1.0, 0.3, length(px) + length(py)); if (k < 0.01) return N; float h = n3(p); return tilt(N, (n3(p + px) - h) * by * k, (n3(p + py) - h) * by * k); }
// What a shiny thing sees that way. Indoors the picture is stretched onto the walls, so reflections sit where they should.
vec3 seen(vec3 R, float rough) {
  if (envOn < 0.5) return mix(floorCol, skyCol, R.y * 0.5 + 0.5) * 0.8;
  if (indoors > 0.5) { vec3 a = (vec3(3.75, 4.7, 5.5) - vP) / R, b = (vec3(-3.75, 0.0, -2.5) - vP) / R, m = max(a, b); float t = clamp(min(min(m.x, m.y), m.z), 0.0, 9.0); R = vP + R * t - envAt; }
  return min(textureLod(env, R, rough * 6.0).rgb, vec3(8.0));
}
float shaded(vec3 N) {
  if (shadowOn < 0.01) return 1.0; vec3 s = (shadowAt * vec4(vP + N * 0.028, 1.0)).xyz; if (abs(s.x - 0.5) > 0.49 || abs(s.y - 0.5) > 0.49 || s.z > 1.0) return 1.0; s.z -= 0.0022;
  float r = 0.0; vec2 px = vec2(0.0011);
  if (rich > 0.5) { float a = 6.2832 * fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584)))); for (int i = 0; i < 9; i++) { float q = sqrt((float(i) + 0.5) / 9.0) * 3.4, b = float(i) * 2.39996 + a; r += texture(shadowMap, vec3(s.xy + vec2(cos(b), sin(b)) * q * px, s.z)); } r /= 9.0; }
  else r = 0.5 * (texture(shadowMap, vec3(s.xy + px * vec2(0.7, 0.4), s.z)) + texture(shadowMap, vec3(s.xy - px * vec2(0.7, 0.4), s.z)));
  vec2 e = smoothstep(vec2(0.49), vec2(0.42), abs(s.xy - 0.5)); return mix(1.0, r, shadowOn * e.x * e.y);
}
// How much window light lands here: trace back towards the panes, with softer edges further from the glass.
float beam(vec3 p) { float t = (-2.5 - p.z) / winDir.z; vec2 h = p.xy + winDir.xy * t - vec2(-0.15, 2.62); float s = 0.018 + t * 0.028; vec2 a = smoothstep(vec2(0.71, 0.81) + s, vec2(0.71, 0.81) - s, abs(h)); float bars = smoothstep(0.0, 0.022 + s, abs(h.x)) * smoothstep(0.0, 0.022 + s, abs(h.y - 0.1)); return a.x * a.y * (0.12 + 0.88 * bars) * step(-2.49, p.z); }
#PARS
void main() {
  vec3 base = color * vT, extra = emissive * mix(1.0, vL, LITMIX); float shine = gloss, clear = alpha, metal = vM.x, cloth = vM.y, wood = vM.z, thin = 0.0, occ = vA;
  vec3 N = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), V = normalize(cameraPosition - vP);
  #ifdef MAPPED
    vec4 tex = texture2D(map, vU); base *= tex.rgb; if (rich > 0.5) { vec2 ux = dFdx(vU), uy = dFdy(vU); float h0 = texture2D(bump, vU).r; N = tilt(N, (texture2D(bump, vU + ux).r - h0) * bumpBy, (texture2D(bump, vU + uy).r - h0) * bumpBy); }
  #endif
  if (wood > 0.01) { float g = n3(vec3(vB.x * 5.0, vB.y * 34.0 + (rich > 0.5 ? n3(vB * 4.0) * 3.0 : 0.0), vB.z * 5.0)), l = rich > 0.5 ? n3(vec3(vB.x * 14.0, vB.y * 120.0, vB.z * 14.0)) : 0.5; base *= 1.0 - wood * (0.16 * g + 0.07 * l); if (rich > 0.5) N = grain(N, vec3(vB.x * 5.0, vB.y * 60.0, vB.z * 5.0), -0.002 * wood); }
  if (cloth > 0.01 && rich > 0.5) N = grain(N, vB * 26.0, 0.007 * cloth);
  {
  #PAINT
  }
  float rough = clamp(0.78 - shine * 0.32, 0.10, 0.85); rough = mix(rough, 0.92, cloth); rough = mix(rough, 0.24, metal);
  float nl = dot(N, sunDir), nv = clamp(dot(N, V), 0.0, 1.0), sh = shaded(N), wrap = smoothstep(-0.35, 1.0, nl); wrap *= wrap; float key = wrap * mix(1.0, sh, smoothstep(-0.35, 0.25, nl)), deep = max(base.r, max(base.g, base.b));
  #ifdef GROUND
    for (int i = 0; i < 7; i++) { vec3 d = balls[i].xyz - vP; float l2 = max(dot(d, d), 0.0001), l = sqrt(l2), r = balls[i].w; occ *= 1.0 - clamp(dot(N, d / l) * r * r / l2, 0.0, 0.86); }
  #endif
  vec3 warmth = mix(vec3(1.0), 0.5 + 0.65 * base / max(0.25, deep), 0.8 * (1.0 - abs(key * 2.0 - 0.75)));    // colour glows a little where light turns to shade
  vec3 round_ = mix(floorCol, skyCol, N.y * 0.5 + 0.5), bounce = envOn > 0.5 && rich > 0.5 ? min(textureLod(env, N, 5.2).rgb, vec3(3.0)) : round_, light = sunCol * key * warmth * mix(0.8, 1.0, occ) + mix(round_, bounce, 0.32 * indoors) * 0.80 * occ * (0.55 + 0.45 * occ);
  vec3 toG = glowPos - vP; float gd = dot(toG, toG); light += glowCol * (max(0.0, dot(N, toG / sqrt(gd)) * 0.7 + 0.3) + thin * 0.4) / (0.35 + gd) * mix(0.6, 1.0, occ);
  // The window behind: a bright edge on her, and panes of light on the floor.
  float back = 0.0; if (indoors > 0.5 && winCol.r + winCol.b > 0.01) { back = beam(vP);
    #ifdef GROUND
      for (int i = 4; i < 7; i++) { vec3 d = balls[i].xyz - vP; float t = dot(d, winDir); back *= mix(1.0, smoothstep(0.72, 1.18, length(d - winDir * t) / balls[i].w), step(0.0, t)); }
    #endif
  } float bl = dot(N, winDir); light += winCol * back * (max(0.0, bl) + thin * (0.35 + 0.65 * max(0.0, -bl)));
  vec3 R = reflect(-V, N), H = normalize(sunDir + V); float nh = max(dot(N, H), 0.0), fres = pow(1.0 - nv, 5.0), a2 = rough * rough, dd = nh * nh * (a2 * a2 - 1.0) + 1.0, lobe = min(a2 * a2 / (dd * dd) * 0.055 / max(a2, 0.05), 3.0);
  vec3 f0 = mix(vec3(0.030), base, metal), see = seen(R, rough * 0.9), H2 = normalize(winDir + V); float edge_ = pow(1.0 - nv, 2.6);
  vec3 spec = see * (f0 + (max(vec3(0.8 - rough * 0.8), f0) - f0) * fres) * mix(0.5, 1.0, occ) * (1.0 - cloth * 0.8) + sunCol * lobe * mix(vec3(1.0), base * 2.2, metal) * sh * step(0.0, nl) * (1.0 - cloth) + winCol * back * pow(max(dot(N, H2), 0.0), 60.0 * (1.0 - rough) + 6.0) * (1.0 - rough) * 0.8;
  #ifdef HAIR
    // Hair shines in bands across the strands, one pale and one tinted.
    vec3 T = normalize(vDir + N * (n3(vec3(vH.x * 7.0, vH.y * 2.0, vH.z)) - 0.5) * 0.5); float th = dot(T, H), t2 = dot(normalize(T + N * 0.22), H), t3 = dot(T, H2); float on = smoothstep(-0.2, 0.5, nl) * mix(0.35, 1.0, sh);
    spec = see * (0.035 + 0.30 * fres) * occ + sunCol * on * (pow(max(0.0, 1.0 - th * th), 70.0) * 0.20 * shine + base * pow(max(0.0, 1.0 - t2 * t2), 14.0) * 0.30) + winCol * back * pow(max(0.0, 1.0 - t3 * t3), 24.0) * (0.12 + base * 0.5);
  #endif
  vec3 rim = rimCol * edge_ * smoothstep(-0.35, 0.7, dot(N, rimDir)) * 0.7 + skyCol * edge_ * (0.06 + cloth * 0.30);
  spec *= mix(0.12, 1.0, clamp(shine * 1.25 + metal, 0.0, 1.0));
  float grey = dot(base, vec3(0.3, 0.55, 0.15)); base = max(vec3(0.0), mix(vec3(grey), base, 1.30));
  vec3 c = base * light * (1.0 - metal * 0.72) + spec * GLOSSY + rim * (0.25 + 0.75 * occ) * RIMMED + extra;
  c = clamp(c, 0.0, 12.0); if (c.r != c.r || c.g != c.g || c.b != c.b) c = vec3(0.5);
  if (toned > 0.5) { c *= expose; float lo = min(c.r, min(c.g, c.b)), off = lo < 0.08 ? lo - 6.25 * lo * lo : 0.04; c -= off * 0.7; float pk = max(c.r, max(c.g, c.b)); if (pk > 0.82) { float q = 1.0 - 0.0324 / (pk + 0.18 - 0.82); c *= q / pk; c = mix(vec3(q), c, 1.0 / (0.05 * (pk - q) + 1.0)); } c += (fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584)))) - 0.5) / 300.0; }
  gl_FragColor = vec4(c, clear);
  #include <colorspace_fragment>
}`;

const idle = { poke: { value: new Vector3(0, -9, 0) }, pokeBy: { value: 0 } };
const fill = (o, s) => s.replace('#BEND', o.bend || '').replace('LITMIX', o.litbits ? '1.0' : '0.0').replace('GLOSSY', (o.glossy ?? 1).toFixed(2)).replace('RIMMED', (o.rimmed ?? 1).toFixed(2)).replace('#PARS', o.pars || '').replace('#PAINT', o.paint || '');
// o: color, gloss, emissive, alpha, plus paint (extra lines of shader), pars and uniforms for things with a pattern.
// map and bump put a picture on it; ground adds her soft shade underfoot; hair is the number of rings in a lock.
export function vinyl(o = {}) {
  const defines = {}; for (const k of ['BAKED', 'TINTED', 'LITBITS', 'POKED', 'MADE', 'GROUND']) if (o[k.toLowerCase()]) defines[k] = ''; if (o.map) defines.MAPPED = ''; if (o.hair) defines.HAIR = o.hair;
  return new ShaderMaterial({
    defines, transparent: (o.alpha ?? 1) < 1, side: o.side ?? 0, depthWrite: o.depthWrite ?? true,
    uniforms: { ...U, ...idle, color: { value: new Color(o.color ?? '#ffffff') }, emissive: { value: new Color(o.emissive ?? '#000000') }, gloss: { value: o.gloss ?? 1 }, alpha: { value: o.alpha ?? 1 }, ...(o.map && { map: { value: o.map === true ? null : o.map }, bump: { value: o.bump ?? null }, bumpBy: { value: o.bumpBy ?? 0 } }), ...o.uniforms },
    vertexShader: fill(o, VERT), fragmentShader: fill(o, FRAG),
  });
}
// The same shape, for drawing its shadow.
export const shadowOf = (o, uniforms) => new ShaderMaterial({ defines: o.hair ? { HAIR: o.hair } : {}, uniforms: { ...U, ...idle, ...uniforms }, vertexShader: fill(o, VERT), fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }' });

// The room's mood through the day. h is the hour, as a fraction. Colours are what the eye sees; strength is separate.
const MOODS = [
  { h: 0, win: '#9fb4ff', w: 1.5, sun: '#8fa4ff', s: 0.9, sky: '#b9aef4', f: 0.82, floor: '#8f88d8', rim: '#a9b4ff', r: 0.9, wall: '#8d8fd0', top: '#20245e', low: '#5b5aa8', patch: 0.12, night: 1 },
  { h: 5.5, win: '#9fb4ff', w: 1.5, sun: '#8fa4ff', s: 0.9, sky: '#b9aef4', f: 0.82, floor: '#8f88d8', rim: '#a9b4ff', r: 0.9, wall: '#8d8fd0', top: '#2c3274', low: '#8f7fc0', patch: 0.12, night: 1 },
  { h: 7.5, win: '#ffcf8a', w: 3.3, sun: '#ffe9c8', s: 1.28, sky: '#ffd9dc', f: 0.64, floor: '#ffe6c4', rim: '#cdbdff', r: 0.8, wall: '#fff', top: '#8ec9f5', low: '#ffe6bf', patch: 0.7, night: 0 },
  { h: 10.5, win: '#fff0cf', w: 3.2, sun: '#fff6ec', s: 1.30, sky: '#ffdfea', f: 0.74, floor: '#fff5ee', rim: '#c9bcff', r: 0.75, wall: '#fff', top: '#6cc0f7', low: '#d9f1ff', patch: 0.55, night: 0 },
  { h: 15.5, win: '#fff0cf', w: 3.2, sun: '#fff6ec', s: 1.30, sky: '#ffdfea', f: 0.74, floor: '#fff5ee', rim: '#c9bcff', r: 0.75, wall: '#fff', top: '#6cc0f7', low: '#d9f1ff', patch: 0.55, night: 0 },
  { h: 18, win: '#ff9d62', w: 3.4, sun: '#ffd3b0', s: 1.18, sky: '#f3c9e6', f: 0.72, floor: '#ffdcc8', rim: '#d3a6ff', r: 0.95, wall: '#fff', top: '#f59bb4', low: '#ffd59a', patch: 0.6, night: 0.25 },
  { h: 20, win: '#9fb4ff', w: 1.5, sun: '#8fa4ff', s: 0.9, sky: '#b9aef4', f: 0.82, floor: '#8f88d8', rim: '#a9b4ff', r: 0.9, wall: '#8d8fd0', top: '#20245e', low: '#6f63b4', patch: 0.12, night: 1 },
  { h: 24, win: '#9fb4ff', w: 1.5, sun: '#8fa4ff', s: 0.9, sky: '#b9aef4', f: 0.82, floor: '#8f88d8', rim: '#a9b4ff', r: 0.9, wall: '#8d8fd0', top: '#20245e', low: '#5b5aa8', patch: 0.12, night: 1 },
].map(m => ({ ...m, win: new Color(m.win), sun: new Color(m.sun), sky: new Color(m.sky), floor: new Color(m.floor), rim: new Color(m.rim), top: new Color(m.top), low: new Color(m.low) }));
export function moodAt(h) {
  let i = 1; while (i < MOODS.length - 1 && MOODS[i].h < h) i++; const a = MOODS[i - 1], b = MOODS[i]; let t = Math.min(1, Math.max(0, (h - a.h) / (b.h - a.h))); t = t * t * (3 - 2 * t);
  const o = {}; for (const k in a) o[k] = a[k].isColor ? a[k].clone().lerp(b[k], t) : typeof a[k] === 'number' ? a[k] + (b[k] - a[k]) * t : a[k]; return o;
}
