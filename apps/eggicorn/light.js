// All the light. One warm window light, a soft fill, a cool edge from behind, and one glow (the lamp or an egg).
// U is shared by every shiny thing, so changing a number here changes them all at once.
import { Color, ShaderMaterial, Vector3 } from './vendor/three.js';

export const U = {
  sunDir: { value: new Vector3(-0.55, 0.75, 0.62).normalize() }, sunCol: { value: new Color(1.5, 1.4, 1.25) },
  skyCol: { value: new Color(0.8, 0.6, 0.7) }, floorCol: { value: new Color(0.6, 0.5, 0.4) },
  rimDir: { value: new Vector3(0.45, 0.5, -0.85).normalize() }, rimCol: { value: new Color(0.7, 0.6, 1.1) },
  glowPos: { value: new Vector3(0, 1, 0) }, glowCol: { value: new Color(0, 0, 0) }, time: { value: 0 },
};

const VERT = `
#include <common>
#include <skinning_pars_vertex>
attribute float ao; attribute vec3 tint; attribute float lit;
uniform vec3 poke; uniform float pokeBy;
varying vec3 vN, vP, vB, vT; varying float vA, vL;
void main() {
  #include <skinbase_vertex>
  #include <beginnormal_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vB = position; vA = 1.0; vT = vec3(1.0); vL = 0.0;
  #ifdef BAKED
    vA = ao;
  #endif
  #ifdef TINTED
    vT = tint;
  #endif
  #ifdef LITBITS
    vL = lit;
  #endif
  vec4 w = modelMatrix * vec4(transformed, 1.0);
  vN = normalize(mat3(modelMatrix) * objectNormal);
  #ifdef POKED
    vec3 away = w.xyz - poke; w.xyz -= vN * pokeBy * exp(-dot(away, away) * 55.0);
  #endif
  vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FRAG = `
uniform vec3 sunDir, sunCol, skyCol, floorCol, rimDir, rimCol, glowPos, glowCol, color, emissive;
uniform float gloss, alpha, time;
varying vec3 vN, vP, vB, vT; varying float vA, vL;
#PARS
void main() {
  vec3 base = color * vT, extra = emissive * mix(1.0, vL, LITMIX); float shine = gloss, clear = alpha;
  vec3 N = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), V = normalize(cameraPosition - vP);
  #PAINT
  float nl = dot(N, sunDir), wrap = smoothstep(-0.45, 1.0, nl), nv = max(dot(N, V), 0.0);
  vec3 warmth = mix(vec3(1.0), 0.55 + 0.6 * base / max(0.25, max(base.r, max(base.g, base.b))), 0.75 * (1.0 - abs(wrap * 2.0 - 0.75)));   // colour glows a little where light turns to shade
  vec3 light = sunCol * wrap * wrap * warmth * mix(0.75, 1.0, vA) + mix(floorCol, skyCol, N.y * 0.5 + 0.5) * vA;
  vec3 toG = glowPos - vP; float gd = dot(toG, toG); light += glowCol * max(0.0, dot(N, toG / sqrt(gd)) * 0.7 + 0.3) / (0.35 + gd);
  vec3 H = normalize(sunDir + V); float nh = max(dot(N, H), 0.0);
  // A soft window shape reflected in the vinyl.
  vec3 R = reflect(-V, N), sx = normalize(cross(vec3(0.0, 1.0, 0.0), sunDir)), sy = cross(sunDir, sx);
  vec2 wq = vec2(dot(R, sx), dot(R, sy)); float pane = dot(R, sunDir) > 0.0 ? smoothstep(0.34, 0.2, abs(wq.x)) * smoothstep(0.42, 0.28, abs(wq.y)) : 0.0;
  vec3 spec = sunCol * (pane * 0.16 + pow(nh, 14.0) * 0.10) * shine;
  float edge_ = pow(1.0 - nv, 2.6); vec3 rim = rimCol * edge_ * smoothstep(-0.35, 0.7, dot(N, rimDir)) + skyCol * edge_ * 0.10;
  gl_FragColor = vec4(base * light + spec + rim * (0.35 + 0.65 * vA) + extra, clear);
  #include <colorspace_fragment>
}`;

const idle = { poke: { value: new Vector3(0, -9, 0) }, pokeBy: { value: 0 } };
// o: color, gloss, emissive, alpha, plus paint (extra lines of shader), pars and uniforms for things with a pattern.
export function vinyl(o = {}) {
  const defines = {}; for (const k of ['BAKED', 'TINTED', 'LITBITS', 'POKED']) if (o[k.toLowerCase()]) defines[k] = '';
  return new ShaderMaterial({
    defines, transparent: (o.alpha ?? 1) < 1, side: o.side ?? 0, depthWrite: o.depthWrite ?? true,
    uniforms: { ...U, ...idle, color: { value: new Color(o.color ?? '#ffffff') }, emissive: { value: new Color(o.emissive ?? '#000000') }, gloss: { value: o.gloss ?? 1 }, alpha: { value: o.alpha ?? 1 }, ...o.uniforms },
    vertexShader: VERT, fragmentShader: FRAG.replace('LITMIX', o.litbits ? '1.0' : '0.0').replace('#PARS', o.pars || '').replace('#PAINT', o.paint || ''),
  });
}

// The room's mood through the day. h is the hour, as a fraction. Colours are what the eye sees; strength is separate.
const MOODS = [
  { h: 0, sun: '#8fa4ff', s: 0.9, sky: '#b9aef4', f: 0.82, floor: '#8f88d8', rim: '#a9b4ff', r: 0.9, wall: '#8d8fd0', top: '#20245e', low: '#5b5aa8', patch: 0.12, night: 1 },
  { h: 5.5, sun: '#8fa4ff', s: 0.9, sky: '#b9aef4', f: 0.82, floor: '#8f88d8', rim: '#a9b4ff', r: 0.9, wall: '#8d8fd0', top: '#2c3274', low: '#8f7fc0', patch: 0.12, night: 1 },
  { h: 7.5, sun: '#ffd792', s: 1.25, sky: '#ffd9dc', f: 0.64, floor: '#ffe6c4', rim: '#cdbdff', r: 0.8, wall: '#fff', top: '#8ec9f5', low: '#ffe6bf', patch: 0.7, night: 0 },
  { h: 10.5, sun: '#fff1d6', s: 1.22, sky: '#ffdfea', f: 0.74, floor: '#fff0dc', rim: '#c9bcff', r: 0.75, wall: '#fff', top: '#6cc0f7', low: '#d9f1ff', patch: 0.55, night: 0 },
  { h: 15.5, sun: '#fff1d6', s: 1.22, sky: '#ffdfea', f: 0.74, floor: '#fff0dc', rim: '#c9bcff', r: 0.75, wall: '#fff', top: '#6cc0f7', low: '#d9f1ff', patch: 0.55, night: 0 },
  { h: 18, sun: '#ffb27e', s: 1.2, sky: '#ffbfd2', f: 0.68, floor: '#ffd2b4', rim: '#d3a6ff', r: 0.95, wall: '#fff', top: '#f59bb4', low: '#ffd59a', patch: 0.6, night: 0.25 },
  { h: 20, sun: '#8fa4ff', s: 0.9, sky: '#b9aef4', f: 0.82, floor: '#8f88d8', rim: '#a9b4ff', r: 0.9, wall: '#8d8fd0', top: '#20245e', low: '#6f63b4', patch: 0.12, night: 1 },
  { h: 24, sun: '#8fa4ff', s: 0.9, sky: '#b9aef4', f: 0.82, floor: '#8f88d8', rim: '#a9b4ff', r: 0.9, wall: '#8d8fd0', top: '#20245e', low: '#5b5aa8', patch: 0.12, night: 1 },
].map(m => ({ ...m, sun: new Color(m.sun), sky: new Color(m.sky), floor: new Color(m.floor), rim: new Color(m.rim), top: new Color(m.top), low: new Color(m.low) }));
export function moodAt(h) {
  let i = 1; while (i < MOODS.length - 1 && MOODS[i].h < h) i++; const a = MOODS[i - 1], b = MOODS[i]; let t = Math.min(1, Math.max(0, (h - a.h) / (b.h - a.h))); t = t * t * (3 - 2 * t);
  const o = {}; for (const k in a) o[k] = a[k].isColor ? a[k].clone().lerp(b[k], t) : typeof a[k] === 'number' ? a[k] + (b[k] - a[k]) * t : a[k]; return o;
}
