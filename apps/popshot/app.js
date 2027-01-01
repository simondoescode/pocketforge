// Popshot, step 1: the test room. One gun, moving targets, and a slider for everything that makes shooting feel good.
import * as T from './vendor/three.js';
import { KNOBS, GUNS, SIDES, BLADES, SLOTS, ALL, loadout, picAt, defaults, fit, damageAt, hitsToKill, timeToKill, kick, score, heal, rayBox, finishAt } from './rules.js';
import { makeLook, baked, GRADE } from './look.js';
import { BLOCKS, THINGS, LAMPS, LANES, FITTINGS, START, PAINT, HALL, SKY, use, build, lightAt, lampAt, SHEET } from './room.js';
import { drawSigns } from './signs.js';
import { makeGun, worldGun, carried, TRACER } from './gun.js';
import { DEFS } from './guns.js';
import { PISTOLS } from './pistols.js';
import { makeBreaks } from './breaks.js';
import { makeBlades } from './blades.js';
import { Person, footing } from './people.js';
import { makeSquad, LEVELS } from './brain.js';
import { makeZombies } from './zmode.js';
import { makePickups, shield, MENDS } from './pickups.js';
import { Effects } from './fx.js';
import { Input } from './input.js';
import { place as placeButtons, editor } from './layout.js';
import { makeStreaks, ICONS } from './streaks.js';
import { makeArmoury } from './armoury.js';
import { makeDuel } from './duel.js';
import { passed } from './age.js';
import * as load from './loading.js';
import * as snd from './sound.js';

const $ = id => document.getElementById(id), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = t => t * t * (3 - 2 * t), R = (a, b) => a + Math.random() * (b - a);
const store = { get(k, d) { try { return { ...d, ...JSON.parse(localStorage.getItem(k)) }; } catch (e) { return { ...d }; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const VERSION = 'popshot-v25', SMALL = matchMedia('(pointer: coarse)').matches;
const DEMO = new URLSearchParams(location.search).has('demo');

const tune = store.get('popshot-tune', defaults());
const opts = store.get('popshot-opts', { full: false, tough: false, strafe: true, shootBack: false, assist: 2, style: 1, look: 1, lookAim: 1, layout: 'three', moved: {}, fade: .75, fixStick: false, toggleAim: true, gyro: 0, invert: false, buzz: true, blood: 1, volume: .9, buttons: 1, dead: .12, sharp: 1, best: 0, zbest: 0, room: 'arcade', scrap: 0, gun: 'l85', kit: {}, kills: {}, paint: {}, seen: {}, mirror: true, gfx: 0, calm: matchMedia('(prefers-reduced-motion: reduce)').matches ? 2 : 0, soft: false, foes: 2, slow: (navigator.deviceMemory || 8) <= 4 });
if (opts.simple) opts.style = 0; delete opts.simple; if (typeof opts.assist === 'boolean') opts.assist = opts.assist ? 2 : 0; opts.gyro = +opts.gyro;
if (opts.parts) { opts.kit = { l85: opts.parts, ...opts.kit }; delete opts.parts; } if (!GUNS[opts.gun]) opts.gun = 'l85';
opts.load = loadout(opts.load || { [GUNS[opts.gun].side ? 'side' : 'main']: opts.gun });
// Older versions cut the sharpness for good each time the phone took the graphics away, which Android does to any page left in the background. This puts it back, once.
if (!opts.mended) { opts.mended = 21; opts.sharp = 1; opts.slow = 0; opts.scale = 1; opts.gauged = {}; } opts.gauged ||= {};
if (opts.mended < 23) { opts.mended = 23; for (const k in opts.gauged) if (opts.gauged[k].fast > 24) { delete opts.gauged[k]; opts.slow = 2; opts.scale = .7; } } // v23 has a lighter look to try on these
let breaks = null, blades = null, streaks = null, duel = null, zed = null, picks = null; const has = () => opts.kit[opts.gun] || {}, full = () => opts.full && !duel?.live, tuned = () => duel?.live ? duel.tune(tune) : tune;
/** The parts on the gun in hand. In a duel with plain guns, none until a Supply Drop. */
const fitted = () => full() || streaks?.boost || picks?.found.has(opts.gun) ? ALL : duel?.live && !duel.own ? {} : has();
let gun = fit(tuned(), fitted(), opts.gun);

/* ---------- picture ---------- */
const canvas = $('view'), renderer = new T.WebGLRenderer({ canvas, antialias: !(+opts.gfx === 3 || (!+opts.gfx && +opts.slow === 2)), powerPreference: 'high-performance' });
renderer.toneMapping = T.CustomToneMapping; renderer.toneMappingExposure = 1.12; renderer.autoClear = false;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
const look = makeLook(renderer);
/** 0 picks for itself, 1 is the full look, 2 the fast one. */
const pick = () => { look.full = look.able && (+opts.gfx === 1 || (!+opts.gfx && !+opts.slow)); look.light = +opts.gfx === 3 || (!+opts.gfx && +opts.slow === 2); look.plainly(look.light); }; pick();
const scene = new T.Scene(), camera = new T.PerspectiveCamera(50, 1, .05, 80), gunScene = new T.Scene(), gunCam = new T.PerspectiveCamera(50, 1, .012, 12);
renderer.setClearColor(new T.Color(.012, .018, .026), 1); scene.fog = new T.FogExp2(new T.Color(.03, .042, .058), .016);

function environment() {
  const s = new T.Scene(); s.background = new T.Color(.05, .062, .08);
  const panel = (c, k, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(...c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  panel([1, .66, .34], 15, 1.3, 1.3, -3, 4, -1.5); panel([1, .66, .34], 11, 1.2, 1.2, 3.2, 4, 2); panel([.5, .74, 1], 3.4, 5, 1.6, -6, 2.2, 3); panel([.5, .74, 1], 4.2, 4, 1.4, 6, 2, -3);
  panel([.4, .36, .3], .28, 12, 12, 0, -3, 0); panel([.5, .74, 1], 2.4, 7, .8, 0, 2.5, -7);
  const g = new T.PMREMGenerator(renderer), t = g.fromScene(s, .035).texture; g.dispose(); return t;
}
let env = environment(); scene.environment = env; scene.environmentIntensity = .55; gunScene.environment = env; gunScene.environmentIntensity = .95;
/** The sun, drawn live so that people cast shadows too. Only some places have one. */
const sunlight = new T.DirectionalLight(0xffffff, 0), HERE = { uLow: { value: V() }, uHigh: { value: V() }, uEye: { value: V() }, uSun: { value: V() }, uSunTone: { value: new T.Color(0) } }; sunlight.castShadow = true; sunlight.visible = false; sunlight.shadow.autoUpdate = false; scene.add(sunlight, sunlight.target);
/**
 * The sun's shadows come in two halves. What stands still is drawn once and kept. People are then drawn over a copy of it, every second frame, and the
 * shadows on your own gun take the frames between, so that every frame costs about the same.
 */
const casts = {
  still: null, moving: null, copy: false, odd: 0,
  stale() { const s = sunlight.shadow; if (this.copy) { this.copy = false; s.map = this.still; } s.camera.layers.set(1); s.needsUpdate = true; },
  drop() { this.still?.dispose(); this.moving?.dispose(); this.still = this.moving = sunlight.shadow.map = null; this.copy = false; },
  next(gun) { const s = sunlight.shadow, k = gun.shadow; k.autoUpdate = false; this.odd ^= 1; if (this.odd || !sunlight.visible || !look.full) k.needsUpdate = true; if (!sunlight.visible || s.needsUpdate) return; if (!this.copy) this.still = s.map; else this.moving = s.map; if (!look.full || (this.odd && this.copy)) return; s.map = this.moving; s.camera.layers.set(2); this.copy = s.needsUpdate = true; },
};
{ const clear = renderer.clear; renderer.clear = function (...a) {
  const to = renderer.getRenderTarget(); if (!casts.copy || !to || to !== sunlight.shadow.map || !casts.still) return clear.apply(renderer, a);
  const gl = renderer.getContext(), { width: w, height: h } = to; renderer.state.bindFramebuffer(gl.READ_FRAMEBUFFER, renderer.properties.get(casts.still).__webglFramebuffer); WebGL2RenderingContext.prototype.blitFramebuffer.call(gl, 0, 0, w, h, 0, 0, w, h, gl.DEPTH_BUFFER_BIT, gl.NEAREST); renderer.state.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
}; }
let mirrorBall = null, sheet = null, shade = 0;

/** Cloudy greys with cracks and stains, plus how shiny and how bumpy each spot is. */
function surface(kind) {
  const n = 512, make = () => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
  const h = new Float32Array(n * n); let amp = 1;
  for (let o = 0; o < 7; o++) {
    const c = 4 << o, g = new Float32Array(c * c).map(() => Math.random()), sx = kind === 'wood' ? .12 : 1, sy = kind === 'boards' || kind === 'panel' ? .1 : 1;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * c * sx, v = y / n * c * sy, i = u | 0, j = v | 0, a = smooth(u - i), b = smooth(v - j), q = (e, f) => g[(f % c) * c + e % c]; h[y * n + x] += amp * (lerp(lerp(q(i, j), q(i + 1, j), a), lerp(q(i, j + 1), q(i + 1, j + 1), a), b) - .5); }
    amp *= kind === 'metal' ? .5 : .62;
  }
  const map = make(), rough = make(), m = map.getContext('2d'), r = rough.getContext('2d'), a = m.createImageData(n, n), b = r.createImageData(n, n);
  for (let i = 0; i < n * n; i++) {
    const x = i % n, y = i / n | 0, v = h[i]; let c = 208 + v * 40, s = 200 + v * 60;
    if (kind === 'floor') { const wet = smooth(clamp((v + .1) * -2, 0, 1)); c = 200 + v * 34; c *= 1 - wet * .5; s = lerp(s, 40, wet); }
    if (kind === 'wood') { const p = y % 128; c = 190 + v * 120 + Math.sin(v * 26) * 13; if (p < 3) c = 45; s = 205; }
    if (kind === 'metal') { c = 215 + v * 60; s = 118 + v * 90; if (v > .52) { a.data.set([c * .6, c * .47, c * .37, 255], i * 4); b.data.set([0, 230, 0, 255], i * 4); continue; } }
    if (kind === 'lino') { const chk = ((x >> 6) + (y >> 6)) % 2, seam = x % 64 < 1.5 || y % 64 < 1.5, scuff = smooth(clamp((v + .02) * 2.4, 0, 1)); c = (chk ? 205 : 66) + v * 46; c = lerp(c, 120, scuff * .35); if (seam) c *= .55; s = 60 + scuff * 95 + v * 40; }
    if (kind === 'plaster') { const bare = v > .36; c = 214 + v * 46; s = 175 + v * 40; if (v > .335 && !bare) c = 250; if (bare) { a.data.set([232, 205, 168, 255], i * 4); b.data.set([0, 225, 0, 255], i * 4); continue; } }
    if (kind === 'boards' || kind === 'panel') { const p = x % 64; c = 196 + v * 70 + Math.sin(v * 24 + y * .02) * 8; if (p < 2.5) c = 62; else if (p < 5) c += 26; s = kind === 'panel' ? 88 + v * 60 : 180; }
    if (kind === 'concrete') { if (y % 256 < 2 || x % 512 < 2) c *= .55; c -= Math.max(0, v - .3) * 90; }
    a.data.set([c, c * .995, c * .985, 255], i * 4); b.data.set([0, clamp(s, 0, 255), 0, 255], i * 4);
  }
  m.putImageData(a, 0, 0); r.putImageData(b, 0, 0);
  if (kind === 'concrete') for (let k = 0; k < 8; k++) { m.fillStyle = 'rgba(30,28,26,.5)'; m.beginPath(); m.arc(64 + (k % 4) * 128, k < 4 ? 42 : 298, 4, 0, 7); m.fill(); }
  const t = (c, col) => { const q = new T.CanvasTexture(c); q.wrapS = q.wrapT = T.RepeatWrapping; q.anisotropy = 8; if (col) q.colorSpace = T.SRGBColorSpace; return q; };
  return { map: t(map, true), roughnessMap: t(rough) };
}
/** The desert's surfaces are painted ahead of time by sources/popshot/skins.mjs. Each has a colour picture and a bump picture. */
const SKIN = { sand: 'sand', adobe: 'plaster', lime: 'plaster', rose: 'plaster', stone: 'stone', paving: 'paving', wood: 'planks', grit: 'grit' }, skins = {};
async function unpack() {
  await Promise.all([...new Set(Object.values(SKIN))].filter(k => !skins[k]).map(async k => { const [map, normalMap] = await Promise.all([['', true], ['-n', false]].map(async ([e, colour]) => { const i = new Image(); i.src = `./skin-${k}${e}.webp`; await i.decode(); const t = new T.CanvasTexture(i); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (colour) t.colorSpace = T.SRGBColorSpace; else t.format = T.RGFormat; return t; })); skins[k] = { map, normalMap }; }));
}
/** Soft cloudy noise, to break up anything that repeats. */
const clouds = (() => { const n = 128, h = new Float32Array(n * n); let a = .5; for (let o = 0; o < 5; o++) { const c = 4 << o, g = Float32Array.from({ length: c * c }, () => Math.random()); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * c, v = y / n * c, i = u | 0, j = v | 0, e = smooth(u - i), f = smooth(v - j), q = (k, l) => g[(l % c) * c + k % c]; h[y * n + x] += a * lerp(lerp(q(i, j), q(i + 1, j), e), lerp(q(i, j + 1), q(i + 1, j + 1), e), f); } a *= .55; } let lo = 9, hi = -9; h.forEach(v => { lo = Math.min(lo, v); hi = Math.max(hi, v); }); const d = new Uint8Array(n * n * 4); h.forEach((v, i) => { d.fill((v - lo) / (hi - lo) * 255, i * 4, i * 4 + 4); }); const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return { value: t }; })();
Person.noise = clouds;
const WILD_MAP = `
#ifdef PLAIN
  float side = 1. - smoothstep(.4, .8, abs(transformNormalByInverseViewMatrix(normalize(vNormal), viewMatrix).y)), n1 = texture2D(uClouds, vec2(vAt.x + vAt.z + vAt.y * .3, vAt.y + (vAt.z - vAt.x) * (1. - side)) * .07).r; diffuseColor.rgb *= mix(.8, 1.12, n1);
  float foot = side * (1. - smoothstep(.05, .8, vAt.y)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.47, .36, .24) * .8, foot * .5);
  #ifdef SANDY
    diffuseColor.rgb = mix(diffuseColor.rgb, uSand * .94, (1. - side) * smoothstep(.55, .75, n1) * .8);
  #endif
#else
  vec3 up3 = transformNormalByInverseViewMatrix(normalize(vNormal), viewMatrix); float side = 1. - smoothstep(.4, .8, abs(up3.y)), run = abs(up3.x) > .5 ? vAt.z : vAt.x, sandy = 0.;
  float n1 = texture2D(uClouds, vec2(run + vAt.y * .3, vAt.y + vAt.z * (1. - side)) * .09).r, n2 = texture2D(uClouds, vec2(run, vAt.y + vAt.z * (1. - side)) * .41 + .3).r;
  float drip = texture2D(uClouds, vec2(run * .55, vAt.y * .035)).r;
  vec3 dust = vec3(.47, .36, .24);
  diffuseColor.rgb *= mix(.8, 1.16, n1);
  // Walls: rain stains from the top, and a dusty, damp foot.
  diffuseColor.rgb *= mix(vec3(1.), vec3(.68, .62, .56), side * smoothstep(.52, .85, drip) * .6);
  float foot = side * (1. - smoothstep(.05, .35 + n2 * .9, vAt.y)); diffuseColor.rgb = mix(diffuseColor.rgb, dust * (.62 + n2 * .35), foot * .62);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.06, .93, .8), side * smoothstep(.45, .8, n2) * .5);
  #ifdef SANDY
    vec2 rim = abs(vAt.xz - vec2(0., -10.8)) - vec2(7.2, 6.4); float edge = smoothstep(-1.5, -.02, max(rim.x, rim.y)); sandy = (1. - side) * smoothstep(.5, .72, n1 * .62 + n2 * .4 + edge * .55 - .06);
    diffuseColor.rgb = mix(diffuseColor.rgb, uSand * (.74 + .4 * n2), sandy);
  #else
    sandy = (1. - side) * .35 * smoothstep(.35, .7, n2); diffuseColor.rgb = mix(diffuseColor.rgb, dust, sandy);
  #endif
#endif
`;
let probes, people = [], feet, fx, model, place = new T.Group(), tick = { value: 0 }, DIM = { value: new T.Vector3(1, 1, 1) }; scene.add(place);
/** Teaches a material to use the light worked out ahead of time. `own` parts also carry their own metalness and roughness. */
function prelit(m, own, floor, wild) {
  m.onBeforeCompile = q => {
    Object.assign(q.uniforms, HERE); baked(q); const worn = own && !wild; if (worn) q.uniforms.uClouds = clouds; if (wild) { q.uniforms.uClouds = clouds; q.uniforms.uSand = { value: new T.Color(...PAINT.sand).multiplyScalar(.9) }; } const fine = !own && sheet; if (fine) q.uniforms.uSheet = { value: sheet }; q.uniforms.uDim = DIM; q.vertexShader = q.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt; uniform vec3 uDim; attribute vec3 bake; varying vec3 vBake;${fine ? ' attribute vec2 spot; varying vec2 vSpot;' : ''}${own ? ' attribute vec2 mr; varying vec2 vMr;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvAt = (modelMatrix * vec4(position, 1.)).xyz; vBake = bake * uDim;${fine ? ' vSpot = spot;' : ''}${own ? ' vMr = mr;' : ''}`);
    q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt, vBake; uniform vec3 uDim, uLow, uHigh, uEye, uSun, uSunTone;${wild ? ' uniform sampler2D uClouds; uniform vec3 uSand;' : worn ? ' uniform sampler2D uClouds; float wornTo = 0.;' : ''}${fine ? ' uniform sampler2D uSheet; varying vec2 vSpot;' : ''}${own ? ' varying vec2 vMr;' : ''}`)
      // Reflections line up with the room's own walls, instead of being the same everywhere.
      .replace('#include <envmap_physical_pars_fragment>', T.ShaderChunk.envmap_physical_pars_fragment.replace('reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );', 'reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix ); { vec3 a = (uHigh - vAt) / reflectVec, b = (uLow - vAt) / reflectVec, c = max(a, b); reflectVec = normalize(vAt + reflectVec * max(.05, min(c.x, min(c.y, c.z))) - uEye); }'))
      // A second, finer helping of the same pattern, so surfaces hold up close to.
      .replace('#include <map_fragment>', `#include <map_fragment>\nvec3 bk = vBake;${fine ? ' { vec3 s = texture2D(uSheet, vSpot).rgb; bk += s * s * 4. * uDim; }' : ''}${wild && own ? ' ' : own ? '' : wild ? ' \n#ifdef PLAIN\nconst float speck = .75;\n#else\nfloat speck = texture2D(map, vMapUv * 4.3 + .37).g;\n#endif\n diffuseColor.rgb *= .62 + speck * .46;' + WILD_MAP : ' \n#ifdef PLAIN\nconst float speck = .75, broad = .72;\n#else\nfloat speck = texture2D(map, vMapUv * 5.3 + .37).g, broad = texture2D(map, vMapUv * .21 + .11).g;\n#endif\ndiffuseColor.rgb *= (' + (m.userData.calm ? '.8 + speck * .25' : '.55 + speck * .62') + ') * (.72 + broad * .4);'}`)
      // The bumps catch the baked light too, as if it came mostly from above.
      .replace('#include <emissivemap_fragment>', 'vec3 flatN = normalize(vNormal);\n#ifdef PLAIN\nconst float tilt = 0.;\n#else\nfloat tilt = dot(normal - flatN, normalize((viewMatrix * vec4(.35, .8, .3, 0.)).xyz));\n#endif\ntotalEmissiveRadiance += diffuseColor.rgb * (1. - metalnessFactor * .75) * bk * (1.12 + clamp(tilt * 1.5, -.45, .6));' + (own ? '\nif (vMr.x < 0.) { vec3 wn = transformNormalByInverseViewMatrix(flatN, viewMatrix); totalEmissiveRadiance += diffuseColor.rgb * uSunTone * max(0., -dot(wn, uSun)) * .55; }' : ''))
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nfloat lum = dot(bk, vec3(.33)); reflectedLight.indirectDiffuse *= 0.; reflectedLight.indirectSpecular *= clamp(.3 + lum * 1.2, 0., 1.) * mix(vec3(1.), bk / max(lum, .02), .25);');
    // A second helping of the bumps, smaller, for close to. Sand lying on a surface hides what is under it.
    if (wild) q.fragmentShader = q.fragmentShader.replace('#include <normal_fragment_maps>', T.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', own ? 'mapN.xy *= normalScale * smoothstep(.1, .5, vMr.y) * step(0., vMr.x + .01);' : 'mapN.xy += (texture2D(normalMap, vNormalMapUv * 4.3 + .37).xy * 2. - 1.) * .5; mapN.xy *= normalScale * (1. - sandy * .8);'));
    if (wild && own) q.fragmentShader = q.fragmentShader.replace('#include <map_fragment>', 'vec4 grain = texture2D(map, vMapUv); if (vMr.y > .2) diffuseColor.rgb *= vMr.x < -.01 ? .9 + grain.g * .1 : .45 + grain.g * .62; else diffuseColor.rgb *= .9;');
    if (own) q.fragmentShader = q.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vMr.y;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = max(0., vMr.x);');
    // Painted metal and wood that people have leant on for years: lacquer that shines unevenly, scuffs down to the undercoat, and grime near the floor.
    if (worn) q.fragmentShader = q.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
#ifndef PLAIN
  { vec3 f = abs(transformNormalByInverseViewMatrix(normalize(vNormal), viewMatrix)); vec2 w = f.y > .7 ? vAt.xz : f.x > f.z ? vAt.zy : vAt.xy; float a = texture2D(uClouds, w * .8).r, b = texture2D(uClouds, w * (f.y > .7 ? vec2(3., 11.) : vec2(13., 2.1)) + .37).r, paint = step(0., vMr.x) * (1. - smoothstep(.3, .7, vMr.x)), low = f.y > .7 ? 0. : 1. - smoothstep(.02, .75, vAt.y);
    float scuff = smoothstep(.68, .74, a * .34 + b * .66 + low * .1) * paint; diffuseColor.rgb *= mix(.8, 1.1, a * .7 + b * .3); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .5 + vec3(.03, .027, .024), scuff * .4); diffuseColor.rgb *= 1. - low * .45 * (.5 + b);
    wornTo = mix((b - .5) * .3, (a - .5) * .34 - .06 * paint, paint) + scuff * .34; }
#endif`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n#ifndef PLAIN\nroughnessFactor = clamp(roughnessFactor + wornTo, .1, 1.);\n#endif');
    // A polished floor is partly see-through, and an upside-down room hangs beneath it.
    if (floor) q.fragmentShader = q.fragmentShader.replace('#include <opaque_fragment>', '\n#ifndef PLAIN\nfloat glance = pow(1. - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.), 3.); diffuseColor.a = 1. - clamp((.07 + glance * .62) * smoothstep(.62, .2, roughnessFactor), 0., .72);\n#endif\n#include <opaque_fragment>');
  };
  return m;
}
function dress(geo) {
  for (const k in geo) {
    if (SKY && SKIN[k]) { const m = new T.MeshStandardMaterial({ ...skins[SKIN[k]], color: new T.Color(...PAINT[k]).multiplyScalar(k === 'wood' ? 1.7 : 1), normalScale: new T.Vector2(1, 1).multiplyScalar(k === 'sand' ? 1.3 : 1), metalness: 0, roughness: k === 'paving' ? .82 : .94 }); m.defines.MATT = 1; if (k === 'paving') m.defines.SANDY = 1; const mesh = new T.Mesh(geo[k], prelit(m, false, false, true)); mesh.name = k; mesh.castShadow = mesh.receiveShadow = true; mesh.layers.enable(1); mesh.renderOrder = 5; place.add(mesh); continue; }
    const s = surface(k), m = new T.MeshStandardMaterial({ ...s, color: new T.Color(...PAINT[k]).multiplyScalar(k === 'floor' ? 1.55 : 1.25), bumpMap: s.map, bumpScale: k === 'floor' || k === 'lino' ? .12 : k === 'panel' ? .6 : 1.1, metalness: k === 'metal' ? .55 : 0, roughness: 1 });
    const shiny = k === 'lino' && opts.mirror; m.userData.calm = k === 'floor'; if (k === 'lino' || k === 'floor') m.defines.EVEN = '.3'; else if (k !== 'metal') m.defines.MATT = 1; if (shiny) m.transparent = true; prelit(m, false, shiny);
    const mesh = new T.Mesh(geo[k], m); mesh.name = k; mesh.castShadow = mesh.receiveShadow = !!SKY; mesh.layers.enable(1); mesh.renderOrder = shiny ? -1 : 5; place.add(mesh);
  }
}
function fittings() {
  const shade = [], glow = [], cold = [];
  for (const l of LAMPS) {
    if (l.kind === 'sign' || l.kind === 'window' || l.kind === 'sun') continue;
    if (l.kind === 'amber') {
      const g = new T.CylinderGeometry(.07, .3, .2, 24, 1, true); g.translate(l.p[0], l.p[1] + .16, l.p[2]); shade.push(g);
      const c = new T.CylinderGeometry(.012, .012, HALL.h - l.p[1] - .24, 6); c.translate(l.p[0], (HALL.h + l.p[1] + .24) / 2, l.p[2]); shade.push(c.toNonIndexed ? c : c);
      const b = new T.SphereGeometry(.095, 14, 10); b.translate(l.p[0], l.p[1] + .1, l.p[2]); glow.push(b);
    } else if (l.kind === 'high') { const b = new T.BoxGeometry(.05, 1.1, 3); b.translate(Math.sign(l.p[0]) * 8.98, l.p[1], l.p[2]); cold.push(b); }
    else { const b = new T.BoxGeometry(2.4, .06, .14); b.translate(l.p[0], 5.12, l.p[2]); cold.push(b); }
  }
  if (SKY) sky(); if (shade.length) place.add(new T.Mesh(T.mergeGeometries(shade), new T.MeshStandardMaterial({ color: 0x1c2421, roughness: .5, metalness: .6, side: T.DoubleSide, emissive: 0x0a0704 })));
  if (glow.length) place.add(new T.Mesh(T.mergeGeometries(glow), new T.MeshBasicMaterial({ color: new T.Color(6, 3.6, 1.6), fog: false })));
  if (cold.length) place.add(new T.Mesh(T.mergeGeometries(cold), new T.MeshBasicMaterial({ color: new T.Color(1.3, 2.1, 3.2), fog: false })));
  // Dust hanging in the light under each lamp.
  const am = LAMPS.filter(l => l.kind === 'amber'); if (am.length) beams(am);
  if (FITTINGS) furnish();
  if (built === 'range') distances();
}
function beams(am) {
  const tall = am[0].p[1] - .25, cone = new T.CylinderGeometry(.16, tall * .4, tall, 30, 1, true); cone.translate(0, -tall / 2, 0);
  const beam = new T.InstancedMesh(cone, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    vertexShader: 'varying float h; varying vec3 n, v; void main(){ h = uv.y; vec4 p = modelViewMatrix * instanceMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying float h; varying vec3 n, v; void main(){ float e = pow(abs(dot(normalize(n), normalize(v))), 2.6); gl_FragColor = vec4(vec3(1., .62, .3) * e * (pow(h, 1.7) * .08 + .005), 1.);\n#include <colorspace_fragment>\n}' }), am.length);
  const o = new T.Object3D(); am.forEach((l, i) => { o.position.set(...l.p); o.updateMatrix(); beam.setMatrixAt(i, o.matrix); }); beam.frustumCulled = false; beam.renderOrder = 3; place.add(beam);
}
function distances() {
  // Distances from the firing line, stencilled on the floor.
  const top = new T.Color(), side = new T.Color();
  for (const d of [5, 10, 15, 20, 25]) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#d8a13a'; x.fillRect(0, 108, 512, 9); x.font = '600 96px "Barlow Condensed", sans-serif'; x.fillText(d + ' m', 14, 92); x.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(0,0,0,${R(.2, .9)})`; x.fillRect(R(0, 512), R(0, 128), R(1, 7), R(1, 4)); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; lightAt(probes, -6, LINE - d, top, side);
    const m = new T.Mesh(new T.PlaneGeometry(4, 1), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, color: top.clone().multiplyScalar(.75) })); m.rotation.x = -Math.PI / 2; m.position.set(-6.1, .006, LINE - d - .37); m.renderOrder = 1; place.add(m);
  }
}


const LINE = .6;
const glowMat = map => { const m = new T.MeshBasicMaterial({ map, fog: false }); m.onBeforeCompile = q => { q.uniforms.uT = tick; q.uniforms.uDim = DIM; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 kb; varying float vK; uniform float uT; uniform vec3 uDim;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK = kb.x * (kb.y > .5 ? .35 + .65 * step(.34, fract(uT * .9 + kb.y / 3.)) : 1.) * uDim.x;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vK;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= vK * 1.35;'); }; return m; };
/** Rain running down old glass, with a cold sky and a black sea behind it. */
const rain = () => new T.ShaderMaterial({ uniforms: { uT: tick }, vertexShader: 'varying vec2 q; varying vec3 w; void main(){ q = uv; w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform float uT; varying vec2 q; varying vec3 w; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
  void main(){ vec2 p = vec2(w.z * 1.1, w.y); float drop = 0., bend = 0.; for (int i = 0; i < 2; i++) { float s = 16. + float(i) * 11.; vec2 g = vec2(p.x * s, p.y * 3.2); float col = floor(g.x), k = h(vec2(col, float(i))); g.y += uT * (.25 + k * .55) + k * 9.; float cell = floor(g.y), on = step(.62, h(vec2(col, cell))); vec2 f = fract(g) - vec2(.5, .3); float d = smoothstep(.16, 0., length(f * vec2(1., .42))), trail = smoothstep(.12, 0., abs(f.x)) * smoothstep(-.1, .7, f.y) * .35; drop += on * (d + trail); bend += on * d * f.x; }
  float y = q.y + bend * .3; vec3 sky = mix(vec3(.22, .36, .52), vec3(.07, .13, .24), smoothstep(.3, 1., y)); vec3 c = mix(vec3(.012, .024, .042), sky, smoothstep(.27, .3, y)); c += vec3(.5, .62, .7) * exp(-abs(y - .3) * 26.) * .28; c *= .82 + .3 * h(floor(p * 60.)) * smoothstep(.4, .0, min(min(q.x, 1. - q.x), min(q.y, 1. - q.y)) * 2.4); gl_FragColor = vec4(c * 1.5 + drop * vec3(.3, .42, .52) * .55, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
/** A hot, hazy sky with a low line of hills. It darkens with the lamps, as if something had crossed the sun. */
function sky() {
  const sun = LAMPS.find(l => l.kind === 'sun'), m = new T.Mesh(new T.SphereGeometry(60, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { uDim: DIM, uClouds: clouds, s: { value: V(...sun.p) } }, vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 uDim, s; uniform sampler2D uClouds; varying vec3 d; void main(){ vec3 n = normalize(d); float y = max(0., n.y), k = max(0., dot(n, s)), a = atan(n.x, n.z);
      vec3 c = mix(vec3(.86, .8, .7), vec3(.34, .55, .82), smoothstep(0., .22, y)); c = mix(c, vec3(.075, .2, .5), smoothstep(.12, .95, y));
      // Thin high cloud, drawn out by the wind, brighter towards the sun.
      vec2 p = n.xz / (y + .16); float w = texture2D(uClouds, p * vec2(.09, .17) + .2).r * .6 + texture2D(uClouds, p * vec2(.24, .5) + .7).r * .28 + texture2D(uClouds, p * vec2(.9, 1.9)).r * .12; w = smoothstep(.5, .86, w) * smoothstep(.02, .2, y); c = mix(c, vec3(1.05, 1., .94) * (1. + pow(k, 6.) * .6), w * .8);
      c += vec3(1., .84, .58) * (pow(k, 6.) * .28 + pow(k, 60.) * .5 + smoothstep(.9988, .9994, k) * 9.);
      float far = .05 + .03 * sin(a * 3. + .6) + .012 * sin(a * 11.) + .005 * sin(a * 31.), mid = .03 + .02 * sin(a * 4. + 2.) + .01 * sin(a * 17. + 1.); c = mix(vec3(.6, .6, .62), c, smoothstep(far - .003, far + .003, n.y)); c = mix(vec3(.66, .55, .43), c, smoothstep(mid - .003, mid + .003, n.y));
      gl_FragColor = vec4(c * 1.15 * uDim * mix(.35, 1., uDim.x), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); m.frustumCulled = false; m.renderOrder = 9; m.name = 'sky'; place.add(m);
}
/** The colouring of each place, as a film would have it: dark parts one way, bright parts the other, then how strong the colours and the contrast are. */
const HAZE = { in: [new T.Color(.03, .042, .058), .016], out: [new T.Color(.62, .58, .52), .007] };
/** Cuts a big place into patches, so that only what you face is drawn. Trims too small to throw a shadow are kept apart, and left out when far away on the fast look. */
function pieces(F, m) {
  const sets = new Map(), ix = F.solid.index.array, { x0, x1, z0, z1 } = HALL;
  for (const p of F.parts) { const s = p.max.map((v, i) => v - p.min[i]).sort((a, b) => b - a), x = (p.min[0] + p.max[0]) / 2, z = (p.min[2] + p.max[2]) / 2, small = s[0] < .5 || s[1] < .13, tiny = s[0] < .26, k = `${clamp(Math.floor((x - x0) / (x1 - x0) * 3), -1, 3)} ${clamp(Math.floor((z - z0) / (z1 - z0) * 4), -1, 4)} ${small ? tiny ? 2 : 1 : 0}`; if (!sets.has(k)) sets.set(k, { size: small ? tiny ? 2 : 1 : 0, list: [], min: [9e9, 9e9, 9e9], max: [-9e9, -9e9, -9e9] }); const e = sets.get(k); e.list.push(p); for (let i = 0; i < 3; i++) { e.min[i] = Math.min(e.min[i], p.min[i]); e.max[i] = Math.max(e.max[i], p.max[i]); } }
  for (const e of sets.values()) { const n = e.list.reduce((t, p) => t + p.n, 0), I = new Uint32Array(n); let o = 0; for (const p of e.list) { p.o = o; I.set(ix.subarray ? ix.subarray(p.at, p.at + p.n) : ix.slice(p.at, p.at + p.n), o); o += p.n; }
    const g = new T.BufferGeometry(); for (const k in F.solid.attributes) g.setAttribute(k, F.solid.attributes[k]); g.setIndex(new T.BufferAttribute(I, 1)); for (const p of e.list) p.index = g.index; const a = V(...e.min), b = V(...e.max); F.solid.boundingSphere || F.solid.computeBoundingSphere(); g.boundingSphere = F.solid.boundingSphere.clone(); g.boundingSphere.center.copy(a).add(b).multiplyScalar(.5); g.boundingSphere.radius = a.distanceTo(b) / 2;
    const q = new T.Mesh(g, m); q.castShadow = !!SKY && !e.size; q.receiveShadow = !!SKY; q.layers.enable(1); q.name = 'piece'; q.size = e.size; place.add(q); }
}
/** Lights with a soft halo. The pools of colour on the floor have none. */
const haloed = l => l.kind === 'window' || l.kind === 'sign' && l.p[1] > .8;
/** Small trims are only drawn near you. */
function tidy() {
  const far = look.full ? [99, 99, 20] : look.light ? [99, 15, 7] : [99, 24, 11], low = look.full ? [99, 11, 5] : [99, 7, 3]; for (const q of place.children) if (q.name === 'piece') near(q, far); else if (q.name === 'flip' && (q.visible = !look.light)) for (const c of q.children) if (c.name === 'piece') near(c, low);
}
/** Nearest first, so that what they hide is never coloured in. */
function near(q, far) { const s = q.geometry.boundingSphere, d = s.center.distanceTo(camera.position) - s.radius; q.visible = d < far[q.size]; if (!q.under) q.renderOrder = 1 + clamp(Math.round(d / 6), 0, 3); }
function furnish() {
  const F = FITTINGS, paintwork = prelit(new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, ...(SKY ? skins.grit : {}) }), true, false, !!SKY);
  pieces(F, paintwork); if (!F.glow) return;
  const signs = drawSigns(), glow = new T.Mesh(F.glow, glowMat(signs)), panes = new T.Mesh(F.panes, rain());
  const glass = new T.Mesh(F.glass, new T.MeshStandardMaterial({ color: 0x9fc4cc, transparent: true, opacity: .1, roughness: .06, metalness: 0, depthWrite: false, side: T.DoubleSide, envMapIntensity: 1.5 })); glass.renderOrder = 3; place.add(glow, panes, glass);
  // Soft halos round the bright signs, instead of a costly blur over the whole picture.
  const h = document.createElement('canvas'); h.width = h.height = 64; const x = h.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(.4, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const lights = LAMPS.filter(haloed), halo = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { m: { value: new T.CanvasTexture(h) } },
    vertexShader: 'varying vec2 q; varying vec3 c; void main(){ q = uv; c = instanceColor; vec4 p = modelViewMatrix * instanceMatrix * vec4(0., 0., 0., 1.); float s = length(instanceMatrix[0].xyz); p.xy += position.xy * s; p.z += .25; gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform sampler2D m; varying vec2 q; varying vec3 c; void main(){ gl_FragColor = vec4(c * texture2D(m, q).a, 1.); }' }), lights.length), o = new T.Object3D(), k = new T.Color();
  lights.forEach((l, i) => { const w = l.kind === 'window'; o.position.set(...l.p); o.scale.setScalar(w ? 4.2 : 1.5 + l.r * 2.6); o.updateMatrix(); halo.setMatrixAt(i, o.matrix); const top = Math.max(...l.c); halo.setColorAt(i, k.setRGB(...l.c.map(v => v / top * (w ? .16 : .11 + Math.min(.12, top * .05))))); }); halo.frustumCulled = false; halo.renderOrder = 5; halo.name = 'halo'; place.add(halo);
  if (!opts.mirror) return;
  const flip = new T.Group(); flip.scale.y = -1; for (const c of [...place.children]) if (c.isMesh && !c.isInstancedMesh && c.name !== 'lino') { const m = new T.Mesh(c.geometry, c.material); m.name = c.name; m.size = c.size; m.under = true; m.renderOrder = 7; flip.add(m); } flip.name = 'flip'; place.add(flip);
}
/** 1 = lamps on, 0 = lamps off, when only a cold gleam is left and people stand out to you alone. */
let dusk = 1;
function dim(k, blind) {
  dim.at = [k, blind];  const w = k; k *= dusk; Person.level = lerp(.35, 1, k);
  DIM.value.set(lerp(.085, 1, k), lerp(.14, 1, k), lerp(.19, 1, k)); const h = SKY ? HAZE.out : HAZE.in; scene.fog.density = h[1]; scene.fog.color.copy(h[0]).multiplyScalar(SKY ? lerp(.06, 1, k) : 1); Person.night = blind ? 0 : 1 - w; room = k; scene.environmentIntensity = lerp(.12, .55, k);
  HERE.uSunTone.value.copy(sunlight.color).multiplyScalar(sunlight.visible ? k : 0); sunlight.intensity = 3.5 * k;
  for (const m of place.children) if (m.name === 'halo') m.visible = w > .5 && !look.full; else if (m.isInstancedMesh || (m.material?.isMeshBasicMaterial && !m.material.map)) m.visible = w > .5;
}
let room = 1;
/** The fine sheet of lamp light, for places with lamps. */
async function unroll(name, tall) {
  sheet?.dispose(); sheet = null;
  const px = new Uint8Array(await new Response((await fetch(`./${name}.sheet`)).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), four = new Uint8Array(SHEET * tall * 4); for (let i = 0, j = 0; i < four.length; i += 4, j += 3) { four[i] = px[j]; four[i + 1] = px[j + 1]; four[i + 2] = px[j + 2]; four[i + 3] = 255; }
  sheet = new T.DataTexture(four, SHEET, tall); sheet.minFilter = sheet.magFilter = T.LinearFilter; sheet.needsUpdate = true;
}
/** Sets the sun where this place has it, with its shadows covering the whole of it. */
function daylight() {
  const l = LAMPS.find(q => q.kind === 'sun'), { x0, x1, z0, z1, h } = HALL, s = sunlight, c = s.shadow.camera; HERE.uLow.value.set(x0, 0, z0); HERE.uHigh.value.set(x1, SKY ? 40 : h, z1); HERE.uEye.value.set((x0 + x1) / 2 + (SKY ? 3 : 0), 1.9, (z0 + z1) / 2 + (SKY ? 4 : 0)); renderer.toneMappingExposure = SKY ? BRIGHT : 1.5; look.over = SKY ? 2.4 : .75; look.glow = SKY ? .09 : .17; look.grade = SKY ? GRADE.sun : built === 'range' ? GRADE.cellar : GRADE.pier;
  s.visible = Person.sunny = !!l; Person.wear(!!SKY); if (!l) return; HERE.uSun.value.set(...l.p); s.color.setRGB(...l.c); s.target.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); s.position.copy(s.target.position).addScaledVector(HERE.uSun.value, 40); s.updateMatrixWorld(); s.target.updateMatrixWorld();
  // Only as wide as the place looks from the sun, so no shadow detail is wasted.
  c.position.copy(s.position); c.lookAt(s.target.position); c.updateMatrixWorld(); const m = c.matrixWorld.clone().invert(), b = [9e9, -9e9, 9e9, -9e9, 9e9, -9e9], p = V(); for (const x of [x0 - .5, x1 + .5]) for (const y of [0, h]) for (const z of [z0 - .5, z1 + .5]) { p.set(x, y, z).applyMatrix4(m); [p.x, p.y, -p.z].forEach((v, i) => { b[i * 2] = Math.min(b[i * 2], v); b[i * 2 + 1] = Math.max(b[i * 2 + 1], v); }); }
  Object.assign(c, { left: b[0], right: b[1], bottom: b[2], top: b[3], near: Math.max(.5, b[4] - 6), far: b[5] + 1 }); c.updateProjectionMatrix(); s.shadow.mapSize.setScalar(SMALL && !look.full ? 1536 : 2048); casts.drop(); s.shadow.bias = -.0004; s.shadow.normalBias = .03; s.shadow.radius = 1.6; s.shadow.needsUpdate = true;
}
/** What shiny things see: this place, from its middle, with the lamps made large enough to count. */
function surroundings() {
  const hide = scene.children.filter(c => c !== place && c !== sunlight && c !== sunlight.target && c.visible), balls = new T.Group(), old = mirrorBall, flip = place.getObjectByName('flip'); hide.forEach(c => { c.visible = false; }); if (flip) flip.visible = false;
  for (const l of LAMPS) if (l.kind !== 'sun' && l.kind !== 'sign' && l.kind !== 'window') { const m = new T.Mesh(new T.SphereGeometry(l.kind === 'amber' ? .26 : .4, 12, 8), new T.MeshBasicMaterial({ color: new T.Color(...l.c).multiplyScalar(1.5), fog: false })); m.position.set(...l.p); balls.add(m); }
  scene.add(balls); scene.environment = env; scene.environmentIntensity = .2; const fog = scene.fog.density; scene.fog.density = 0; casts.stale(); mirrorBall = look.capture(scene, HERE.uEye.value); scene.fog.density = fog; scene.remove(balls); balls.children.forEach(m => { m.geometry.dispose(); m.material.dispose(); });
  hide.forEach(c => { c.visible = true; }); if (flip) flip.visible = true; scene.environment = mirrorBall.texture; scene.environmentIntensity = .9; old?.dispose(); casts.stale();
}
const keyDir = V(), keyTone = new T.Color(), turnBack = new T.Quaternion(), spinE = new T.Euler(), lean = V(...[-.7, 1.3, .55]).normalize(), DAY = new T.Color(1, .81, .6); let inSun = 1, sunTick = 0;
/** Lights the gun from where the light really is, and turns its reflections as you turn. */
function gunLight(dt) {
  lampAt(eyeV.x, eyeV.y, eyeV.z, keyDir, keyTone); const n = keyDir.length(), sun = sunlight.visible; if (sun && ++sunTick % 4 === 0) shade = clear(eyeV, V().copy(eyeV).addScaledVector(keyDir, 45)) ? 1 : 0; inSun = lerp(inSun, sun ? shade : 1, 1 - Math.exp(-dt * 7));
  turnBack.copy(camera.quaternion).invert(); keyDir.normalize().applyQuaternion(turnBack); keyDir.y = Math.max(.3, keyDir.y); keyDir.normalize().lerp(lean, sun ? .25 : 1 - clamp(n, .2, .7)).normalize(); key.position.lerp(tmp.copy(keyDir).multiplyScalar(1.6), 1 - Math.exp(-dt * 10));
  const top = Math.max(keyTone.r, keyTone.g, keyTone.b, .01); key.color.lerp(keyTone.multiplyScalar(1 / top).lerp(DAY, .35), 1 - Math.exp(-dt * 5)); if (sun) { key.intensity = (.5 + inSun * 5.2) * room + .1; gunScene.environmentIntensity = (.35 + glow * .5) * lerp(.15, 1, room); } else { key.intensity *= 1.25; gunScene.environmentIntensity *= 1.5; }
  gunScene.environment = mirrorBall.texture; gunScene.environmentRotation.setFromQuaternion(turnBack);
}
/** The plain studio light, for the armoury and its pictures. */
function studio() { key.shadow.autoUpdate = true; gunScene.environment = env; gunScene.environmentRotation.copy(spinE.set(0, 0, 0)); }
/** Puts up a room, taking down the one before. */
/** The place that is really there. `opts.room` is the one chosen for the next game. */
let built = '';
async function enter(name, step = async () => {}) {
  await step('Fetching the light', .1); const bin = new Uint8Array(await (await fetch(`./${name}.bin`)).arrayBuffer()); await step({ range: 'Pouring the concrete', arcade: 'Setting up the machines', desert: 'Filling the dye vats' }[name], .22); use(name); built = name;
  place.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { m.map?.dispose(); m.normalMap?.dispose(); m.roughnessMap?.dispose(); m.dispose(); } }); place.clear();
  const r = build(bin); probes = r.probes; await Promise.all([unroll(name, r.tall), SKY && unpack()]); daylight(); dress(r.geo); fittings(); breaks.enter(THINGS, r.geo, FITTINGS, place); dim(1); surroundings(); squad.enter(HALL, BLOCKS, START); fx?.wipe(); streaks?.reset(); me.p.set(START[0], 0, START[1]); if (people.length) people.forEach(spawn);
}

/** What can be broken, and what the rest of the game has to do about it. */
breaks = makeBreaks({ shake: (p, k) => rumble({ x: p[0], z: p[2] }, k), scene, blocks: () => BLOCKS, lamps: () => LAMPS.filter(haloed), sound: (n, o) => snd.play(n, o), shadows: () => { casts.stale(); }, tell: (i, s) => { if (duel?.live) duel.send({ t: 'b', i, s }); },
  light: (x, z, a, b) => { lightAt(probes, x, z, a, b); a.lerp(b, .4); if (sunlight.visible) a.add(b.copy(sunlight.color).multiplyScalar(.5)); return a.multiplyScalar(1.5 * DIM.value.x); }, marks: (lo, hi) => { fx.holes.clear(lo, hi); fx.blood.clear(lo, hi); }, sparks: (p, n) => { for (let i = 0; i < n; i++) fx.wall(p, V(R(-1, 1), R(0, 1), R(-1, 1)).normalize(), 'metal', 0); },
  dust: (lo, hi, c, l) => { for (let i = 0; i < 26; i++) { const p = V(R(lo[0], hi[0]), R(lo[1], hi[1]), R(lo[2], hi[2])); fx.dust.add(p, V(R(-1.4, 1.4), R(.1, 1.3), R(-1.4, 1.4)), { life: R(.6, 1.7), s0: .12, s1: R(.5, 1.1), a: .26, drag: 2.4, g: .25, c: c.map(v => v * Math.min(1, .35 + l * .6)) }); } } });

/* ---------- the player ---------- */
const me = { armour: 0, p: V(), v: V(), yaw: 0, pitch: 0, eye: 1.62, ground: true, crouch: false, hp: 100, calm: 9, dead: 0, dip: 0, dipV: 0, walked: 0, stepAt: 0, rollK: 0, rollV: 0 };
const arm = { aim: 0, ready: 1, run: 0, ammo: gun.mag, reload: 0, empty: false, next: 0, burst: 0, idle: 9, recUp: 0, recSide: 0, z: 0, zv: 0, rx: 0, rxv: 0, ry: 0, ryv: 0, lagX: 0, lagY: 0, wall: 0, counted: true };
const game = { mode: 'free', on: false, time: 0, points: 0, kills: 0, shots: 0, hits: 0, heads: 0, first: null };
const maxHp = () => zed?.on() && !streaks?.boost ? zed.health() : full() || streaks?.boost ? 160 : 100;
Object.assign(DEFS, PISTOLS);
const input = new Input(canvas, opts); input.gyro = opts.gyro;

const squad = makeSquad(), smart = () => +opts.foes > 0 && game.mode !== 'zombies' && game.on && !duel?.live, pay = () => (game.mode !== 'zombies' && +opts.foes && LEVELS[+opts.foes]?.pay) || 1;
/** What the enemies can do to the world. */
const WORLD = { dark: false, say() {}, shoot(q, dmg, at, open) {
  const from = V(...at); q.shot(); fx.enemy(from, eyeV); snd.play('enemy', { at, gain: 1.5, echo: .35, blocked: !open });
  // A miss goes past you, where you can see it and what it hits.
  const d = V().copy(eyeV).sub(from).normalize(), to = V().copy(eyeV); if (!dmg) { const side = V(-d.z, 0, d.x).multiplyScalar(R(.25, .9) * (Math.random() < .5 ? -1 : 1)); to.add(side); to.y += R(-.3, .5); d.copy(to).sub(from).normalize(); } const O = from.toArray(), D = d.toArray(); let t = 60, n = null, kind = '', wall = null; for (const b of BLOCKS) { const h = rayBox(O, D, b, t); if (h) { t = h.t; n = V(h.axis === 0 ? h.sign : 0, h.axis === 1 ? h.sign : 0, h.axis === 2 ? h.sign : 0); kind = b.sound; wall = b; } }
  const end = from.clone().addScaledVector(d, dmg ? from.distanceTo(eyeV) - .5 : t); fx.tracer(from, end, [1, .62, .25]); if (n && !dmg) { breaks.hit(wall, 14, end, d); lightAt(probes, end.x, end.z, topC, sideC); fx.wall(end, n, kind, clamp((topC.g + sideC.g) * .9, .12, 1.1)); } if (dmg) hurt(q, dmg);
} };
function spawn(q) {
  if (q.pose0 !== undefined || zed?.pool.includes(q)) return;
  if (smart()) { squad.setLevel(+opts.foes); squad.spawn(q, me.p, people, opts.tough ? 160 : 100); return; }
  const l = LANES[q.lane]; q.reset(R(l[1], l[2]), l[3], l[0], opts.tough ? 160 : 100);
  q.want = R(-1, 1) > 0 ? 1.9 : -1.9; q.turn = R(.5, 1.5); q.shootIn = R(1.5, 3.2); q.burst = 0; q.home = l;
}

/* ---------- shooting ---------- */
const fwd = V(), rightV = V(), upV = V(), eyeV = V(), tmp = V(), muzzleW = V();
function trace(o, d, far = 80) {
  const O = [o.x, o.y, o.z], D = [d.x, d.y, d.z]; let best = { t: far };
  for (const b of BLOCKS) { const h = rayBox(O, D, b, best.t); if (h && h.t < best.t) best = { t: h.t, block: b, n: V(h.axis === 0 ? h.sign : 0, h.axis === 1 ? h.sign : 0, h.axis === 2 ? h.sign : 0) }; }
  for (const q of people) { const h = q.ray(O, D); if (h && h.t < best.t) best = { t: h.t, who: q, zone: h.zone }; }
  return best;
}
const clear = (a, b) => { const d = tmp.copy(b).sub(a), l = d.length(); d.divideScalar(l); const D = [d.x, d.y, d.z], O = [a.x, a.y, a.z]; return !BLOCKS.some(k => { const h = rayBox(O, D, k, l - .05); return h; }); };
let shotStamp = 0, lagMs = [];
const topC = new T.Color(), sideC = new T.Color();
function shoot() {
  arm.ammo--; arm.idle = 0; game.shots++;
  const a = smooth(arm.aim), moving = Math.hypot(me.v.x, me.v.z) / 4, spread = gun.spread * (1 - a) * (1 + moving * .9 + (me.ground ? 0 : 1.2) - (me.crouch ? .3 : 0)) * Math.PI / 180;
  const ang = Math.random() * 6.283, off = Math.sqrt(Math.random()) * spread, d = fwd.clone().addScaledVector(rightV, Math.cos(ang) * off).addScaledVector(upV, Math.sin(ang) * off).normalize();
  // A shotgun sends several pellets, which stay in a cone of their own even when aimed. Each person's share is added up first.
  let first = null; const struck = new Map(), cone = gun.cone * Math.PI / 180;
  for (let i = 0; i < gun.pellets; i++) {
    const r = d.clone(); if (cone) { const w = i / gun.pellets * 6.283 + Math.random(), o = cone * (i ? R(.35, 1) : R(0, .3)); r.addScaledVector(rightV, Math.cos(w) * o).addScaledVector(upV, Math.sin(w) * o).normalize(); }
    const h = trace(eyeV, r), at = eyeV.clone().addScaledVector(r, h.t); first ||= { at, wall: h.block && { n: h.n, m: h.block.sound } }; if (duel.live && streaks.hitGhost(eyeV, r, h.t)) duel.shotGull();
    if (h.block?.thing) breaks.hit(h.block, damageAt(gun, h.t, 'body'), at, r);
    if (h.who) { const e = struck.get(h.who) || { h, at, dmg: 0, n: 0, heads: 0 }; e.dmg += damageAt(gun, h.t, h.zone); e.n++; if (h.zone === 'head') e.heads++; if (e.n > 1 && e.n < 5) fx.gore(at, r, false, opts.blood * .5); struck.set(h.who, e); }
    else if (h.block) { lightAt(probes, at.x, at.z, topC, sideC); fx.wall(at, h.n, h.block.sound, clamp((topC.g + sideC.g) * .9, .12, 1.1)); if (i > 1) continue; if (h.block.sound === 'machine' && Math.random() < .5) snd.play('coins', { gain: .5, at: at.toArray(), echo: .2, delay: .06 }); snd.play(h.block.sound === 'metal' || h.block.sound === 'machine' ? 'metal' : 'wall', { gain: .5, at: at.toArray(), echo: .2 }); }
  }
  if (duel.live) duel.shot(first.at, gun.quiet, first.wall); else if (smart()) { squad.noise(me.p.x, me.p.y, me.p.z, gun.quiet ? 8 : 40); squad.passed(eyeV.toArray(), d.toArray(), first.at.distanceTo(eyeV)); }
  for (const [q, e] of struck) wound(q, { ...e.h, zone: e.heads * 2 > e.n ? 'head' : e.h.zone === 'head' ? 'body' : e.h.zone }, d, e.at, e.dmg);
  // The gun: flash, noise and a casing in the same frame, then the kick.
  model.root.updateMatrixWorld(true); const set = model.gun; muzzleW.set(0, 0, model.tip - .02); set.localToWorld(muzzleW); fx.flash.position.copy(muzzleW); gunLightAt(muzzleW); muzzleW.applyMatrix4(camera.matrixWorld);
  fx.shoot(muzzleW, d, gun.parts > 2 || gun.pellets > 1, gun.quiet); if (fitted().ammo) fx.tracer(muzzleW, first.at, TRACER[gun.id]); arm.boltK = 1;
  if (model.D.cycle) { if (arm.ammo > 0) arm.cyc = { t: 0, wait: model.D.cycle.wait }; } else eject();
  snd.play(`${gun.id}.${gun.quiet ? 'quiet' : gun.parts > 2 ? 'full' : 'shot'}`, { gain: gun.quiet ? .7 : .92, echo: gun.quiet ? .12 : .3, pitch: .025 });
  const k = kick(gun, arm.burst++), low = me.crouch ? .8 : 1; arm.recUp += k.up * low; arm.recSide += k.side * low;
  me.pitch += k.up * low * Math.PI / 180 * .55; me.yaw -= k.side * low * Math.PI / 180 * .55; arm.kickP = (arm.kickP || 0) + k.up * low * .45; arm.kickY = (arm.kickY || 0) + k.side * low * .45;
  const p = tune.punch * clamp(gun.rise / tune.rise * .55, 1, 2.1); arm.zv += 1.35 * p; arm.rxv += lerp(1.5, .34, a) * p; arm.ryv += R(-1, 1) * lerp(.9, .16, a) * p; arm.rollV = (arm.rollV || 0) + R(-1, 1) * lerp(2.4, .8, a) * p; me.rollV += R(-1, 1) * .16 * tune.shake * stir(); me.dipV -= .03 * tune.shake * stir();
  input.rumble(.35, .7, 70);
  if (shotStamp) { arm.measure = shotStamp; shotStamp = 0; }
}
/** Your eyes get used to the shade, and to the sun again when you step out. */
function adjust(dt) { if (!SKY) return; lightAt(probes, me.p.x, me.p.z, topC, sideC); const open = smooth(clamp((topC.g - .03) / .32, 0, 1)), want = me.p.y > 2 ? BRIGHT : lerp(BRIGHT * 3.6, BRIGHT, open); renderer.toneMappingExposure = lerp(renderer.toneMappingExposure, want, 1 - Math.exp(-dt * 2.2)); }
const BRIGHT = .54;
/** The laser points where the gun does, so it only shows while the gun is up and ready. */
function laserDot() { const on = model.beam.visible && !me.dead && !arm.act && arm.run < .3 && arm.aim < .9; if (!on) { fx?.spot(null); return; } const h = trace(eyeV, fwd, 60), hit = h.who || h.block; fx.spot(hit ? V().copy(eyeV).addScaledVector(fwd, h.t) : null, h.n || V().copy(fwd).negate(), model.tone, h.t); }
/** The spent case leaves by the right-hand side. */
function eject() {
  const D = model.D, port = V(.024, .006, D.id === 'l85' ? .12 : D.id === 'k98' ? -.06 : -.11); model.gun.localToWorld(port).applyMatrix4(camera.matrixWorld); const slow = D.cycle ? .75 : 1;
  fx.casing(port, rightV.clone().multiplyScalar(R(1.7, 2.5) * slow).addScaledVector(upV, R(.9, 1.6)).addScaledVector(fwd, R(-.2, .5)).add(tmp.set(me.v.x, 0, me.v.z)), gun.id);
}
const gunLightAt = p => fx.gunLight.position.copy(p).add(tmp.set(0, .03, .06));
function wound(q, h, d, at, dmg, melee) {
  const head = h.zone === 'head'; if (duel.live) duel.hit(dmg, h.zone, h.t, melee ? 'melee' : undefined); else { if (zed.on()) zed.struck(q, h.zone, dmg); else q.hp -= dmg; if (q.mind) squad.hurt(q); } game.hits++; if (head) game.heads++; q.hit(d, h.zone);
  fx.gore(at, d, head, opts.blood);
  if (opts.blood) { const b = trace2(at, d, 2.6); if (b) fx.blood.add(b.p, b.n, (head ? R(.7, 1.05) : R(.35, .7)) * (opts.blood < 1 ? .6 : 1), .55); }
  game.first ??= game.clock; const dead = !duel.live && q.hp <= 0;
  snd.play('flesh', { at: at.toArray(), gain: .75, echo: .1 }); snd.play(head ? 'head' : 'hit', { gain: head ? .62 : .42, echo: .04 });
  mark(head, dead); if (head && !dead) jolt(...WEIGHT.head);
  if (dead) {
    streaks.kill(); if (!melee) tally(); felled(head, melee, q.kind === 'brute'); if (head && opts.blood) fx.gore(at, d, false, opts.blood); q.kill(d); q.back = game.mode === 'run' ? 1.6 : 2.4; game.kills++; picks.fell(q); if (zed.on()) { zed.fell(q, h.zone); return; }
    const s = score(h.zone, h.t, melee).map(([n, v]) => [n, Math.round(v * pay() / 5) * 5]); s.forEach(([n, v], i) => pop(n, v, i)); const won = s.reduce((n, e) => n + e[1], 0); game.points += won; if (game.mode === 'run') opts.scrap += won;
    const secs = (performance.now() - q.first) / 1000; $('ttk').textContent = `Down in ${secs.toFixed(2)} s · ${q.hits} ${q.hits === 1 ? 'hit' : 'hits'} · ${h.t.toFixed(0)} m`; $('ttk').animate([{ opacity: 1 }, { opacity: 1, offset: .7 }, { opacity: 0 }], { duration: 3000, fill: 'forwards' });
  }
}
/** Points for someone we felled in a duel. Their phone decides that they fell. */
function credit(list, own, head, melee) {
  if (own) { streaks.kill(); if (!melee) tally(); } felled(head, melee); mark(head, true); game.kills++; list.forEach(([n, v], i) => pop(n, v, i)); const won = list.reduce((n, e) => n + e[1], 0); game.points += won; opts.scrap += won; save();
}
/** The wall or floor behind someone, for the stain. */
function trace2(o, d, far) {
  let best = null; for (const dir of [d, tmp.clone().copy(d).add(V(0, -.8, 0)).normalize()]) { const O = o.toArray(), D = dir.toArray(); for (const b of BLOCKS) { const h = rayBox(O, D, b, best ? best.t : far); if (h) best = { t: h.t, p: o.clone().addScaledVector(dir, h.t), n: V(h.axis === 0 ? h.sign : 0, h.axis === 1 ? h.sign : 0, h.axis === 2 ? h.sign : 0) }; } if (best) return best; }
  return null;
}

/** A blow that lands on a wall, a crate or a machine. */
function smash(h, at, force) {
  const s = h.block.sound, hard = s === 'metal' || s === 'machine'; lightAt(probes, at.x, at.z, topC, sideC); fx.wall(at, h.n, s, clamp((topC.g + sideC.g) * .9, .12, 1.1)); snd.play(hard ? 'metal' : 'wall', { gain: .8, at: at.toArray(), echo: .2 }); snd.play('thud', { gain: .5 }); breaks.hit(h.block, force, at, fwd);
}
/* ---------- weight ---------- */
/**
 * How hard each thing lands: [shake, hold, closer]. Ordinary hits only have their mark, sound and flinch, so that what matters stands out. Shake adds up and
 * is curved, so small ones hardly show. `hold` stops everyone else for a blink; your own hands, aim and gun never wait. Never in a duel, where the two phones must agree.
 */
const WEIGHT = { head: [.14, .025, 0], kill: [.3, .05, .5], clean: [.42, .08, 1], blade: [.46, .09, .8], big: [.85, .13, 1.4] };
const blow = { shake: 0, t: 0, hold: 0, rest: 0, zoom: 0, row: 0, since: 9 };
function jolt(shake, hold = 0, zoom = 0) { blow.shake = Math.min(1, blow.shake + shake); blow.zoom = Math.max(blow.zoom, zoom); if (hold && !duel?.live && blow.rest <= 0) { blow.hold = hold; blow.rest = .25; } }
/** Something heavy, so far away. */
const rumble = (p, shake) => { const d = Math.hypot(p.x - me.p.x, p.z - me.p.z); jolt(shake / (1 + (d / 5) ** 2)); };
/** Someone went down. Each one soon after another rings a little higher. */
function felled(head, melee, big) { const w = WEIGHT[big ? 'big' : melee ? 'blade' : head ? 'clean' : 'kill']; jolt(...w); blow.row = blow.since < 1.8 ? Math.min(6, blow.row + 1) : 0; blow.since = 0; input.rumble(.7, .9, 110, true); snd.play('kill', { gain: big ? 1 : .8, echo: big ? .4 : .1, delay: .02, pitch: 0, slow: (big ? .7 : 1) * (1 + blow.row * .07) }); }
/** Called last in a frame: the picture shakes, but where you aim does not. */
function shaken(dt) {
  blow.since += dt; blow.rest -= dt; blow.zoom *= Math.exp(-dt * 11); if (blow.shake <= 0) return; blow.shake = Math.max(0, blow.shake - dt * 1.7); blow.t += dt;
  const s = blow.shake ** 1.5 * tune.shake * stir() * (1 - .6 * smooth(arm.aim)), w = (a, b) => Math.sin(blow.t * a + b) * .6 + Math.sin(blow.t * a * 2.1 + b * 2) * .4; if (s < 1e-5) return;
  camera.rotation.x += w(37, 1) * .022 * s; camera.rotation.y += w(31, 4) * .02 * s; camera.rotation.z += w(27, 2) * .07 * s; camera.updateMatrixWorld(true);
}

/* ---------- being shot ---------- */
function hurt(q, dmg = 14) {
  if (me.dead) return; const had = me.armour; if (had > 0) { [me.armour, dmg] = shield(had, dmg); snd.play(me.armour > 0 ? 'clink' : 'crack', { gain: .7, echo: .05 }); } me.hp -= dmg; me.calm = 0; jolt(clamp(dmg / 40, .12, .6)); snd.play('hurt', { gain: .9, echo: .05 }); input.rumble(.6, .5, 120);
  const a = Math.atan2(q.p.x - me.p.x, -(q.p.z - me.p.z)) + me.yaw; me.rollV += (Math.sin(a) > 0 ? -1 : 1) * .5 * tune.shake * stir(); me.dipV -= .12 * tune.shake * stir(); me.pitch += R(.002, .008); me.yaw += R(-.006, .006);
  const e = document.createElement('i'); e.className = 'arc'; $('arcs').append(e); e.animate([{ opacity: .95, transform: `rotate(${a}rad) scale(1.06)` }, { opacity: .8, transform: `rotate(${a}rad) scale(1)`, offset: .2 }, { opacity: 0, transform: `rotate(${a}rad) scale(1)` }], { duration: 1100, easing: 'ease-out' }).onfinish = () => e.remove();
  if (opts.blood) flecks(Math.sin(a), -Math.cos(a));
  if (me.hp <= 0) die();
}
function die() { me.hp = 0; jolt(.8); me.dead = 1e-6; snd.play('down', { gain: .9 }); endReload(); arm.cyc = null; arm.aim = 0; const b = streaks.boost; streaks.died(); if (b) refit(opts.full, true); }
const fleck = $('flecks').getContext('2d');
/** An empty sheet over the whole picture still costs a weak tablet, so it is put away when it is clean. */
function wipeFlecks() { flecks.left = 0; fleck.clearRect(0, 0, 640, 360); $('flecks').hidden = true; }
function flecks(sx, sy) {
  flecks.left = 50; $('flecks').hidden = false;
  const c = $('flecks'), w = c.width, h = c.height;
  for (let i = 0; i < 9 * (opts.blood < 1 ? .5 : 1); i++) {
    const x = w * (.5 + clamp(sx * R(.3, .52) + R(-.2, .2), -.5, .5)), y = h * (.5 + clamp(sy * R(.3, .5) + R(-.3, .3), -.5, .5)); if (Math.hypot(x / w - .5, y / h - .5) < .3) continue;
    const r = R(1.5, 11); fleck.fillStyle = `rgba(${R(105, 150) | 0},6,6,${R(.45, .85)})`; fleck.beginPath(); fleck.ellipse(x, y, r, r * R(.6, 1), R(0, 3), 0, 7); fleck.fill();
    if (Math.random() < .4) { const l = R(12, 46); fleck.beginPath(); fleck.moveTo(x - r * .5, y); fleck.lineTo(x + R(-1, 1), y + l); fleck.lineTo(x + r * .5, y); fleck.fill(); }
    for (let k = 0; k < 5; k++) { fleck.beginPath(); fleck.arc(x + R(-28, 28), y + R(-28, 28), R(.6, 2.6), 0, 7); fleck.fill(); }
  }
}

/* ---------- on-screen bits ---------- */
const marker = $('mark'); let markA;
function mark(head, dead) { marker.setAttribute('class', (head ? 'head ' : '') + (dead ? 'dead' : '')); markA?.cancel(); markA = marker.animate([{ opacity: 1, transform: `scale(${dead ? 1.7 : 1.3})` }, { opacity: 1, transform: 'scale(1)', offset: .25 }, { opacity: 0, transform: 'scale(.94)' }], { duration: dead ? 520 : 260, easing: 'cubic-bezier(.2,.8,.3,1)' }); }
function pop(name, v, i) { const e = document.createElement('p'); e.innerHTML = `<b>+${v}</b> ${name}`; if (name === 'Headshot') e.className = 'gold'; $('pops').append(e); e.animate([{ opacity: 0, transform: 'translateX(-14px)' }, { opacity: 1, transform: 'none', offset: .08 }, { opacity: 1, offset: .75 }, { opacity: 0, transform: 'translateY(-8px)' }], { duration: 1500, delay: i * 90, fill: 'backwards' }).onfinish = () => e.remove(); while ($('pops').children.length > 6) $('pops').firstChild.remove(); }
const last = {}; const text = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } };
let hudT = 0;
/** Health, and armour over it. */
function vitals() { const h = Math.ceil(Math.max(0, me.hp)), a = Math.ceil(me.armour), key = `${h} ${a} ${maxHp()}`; if (last.vitals === key) return; last.vitals = key; $('hpBar').style.transform = `scaleX(${Math.min(1, h / maxHp())})`; $('apBar').style.transform = `scaleX(${a / 100})`; $('hpNum').textContent = h; $('apNum').textContent = a || ''; $('vitals').classList.toggle('low', h < maxHp() * .35); $('vitals').classList.toggle('bare', !a); }
/** Changes a style only when it is really different, so the page has nothing to work out in between. */
function styled(id, k, v) { const n = id + k; if (last[n] === v) return; last[n] = v; $(id).style.setProperty(k, v); }
function hud(dt) {
  text('ammo', arm.ammo); $('ammoBox').classList.toggle('low', arm.ammo <= Math.max(1, gun.mag * .2)); if (!zed.on()) text('mag', `/ ${gun.mag}`); const rb = $('reloadBtn'), rl = arm.reload ? Math.round(arm.reload * 100) : 0; if (rb.p !== rl) { rb.p = rl; rb.style.setProperty('--p', rl + '%'); rb.classList.toggle('busy', !!rl); } rb.classList.toggle('low', !rl && arm.ammo <= gun.mag * .25);
  if (zed.on()) { text('mag', `/ ${zed.spare}`); text('clock', zed.clock()); text('points', game.points.toLocaleString('en-GB')); zed.hud(); } else if (game.mode === 'run') { text('clock', Math.max(0, game.time).toFixed(1)); text('points', game.points.toLocaleString('en-GB')); } else if (game.mode === 'duel') { text('clock', `First to ${duel.to}`); text('points', duel.score()); } else { text('clock', 'Free practice'); text('points', game.points.toLocaleString('en-GB')); }
  vitals(); const k = me.hp / maxHp(), red = me.dead ? 1 : clamp((.72 - k) / .6, 0, 1); me.red = lerp(me.red || 0, red, 1 - Math.exp(-dt * (red > (me.red || 0) ? 16 : 5)));
  const pulse = k < .35 && !me.dead ? .5 + .5 * Math.sin(performance.now() / 1000 * 5.2) : 0; styled('red', 'opacity', clamp(me.red * (.82 + pulse * .18), 0, 1).toFixed(2));
  look.pale = me.red > .5 ? 1 - (me.red - .5) * 1.1 : 1;
  if (flecks.left && (me.calm > 5 || !k)) { me.wash = (me.wash || 0) + dt; if (me.wash > .05) { me.wash = 0; if (!--flecks.left) wipeFlecks(); fleck.globalCompositeOperation = 'destination-out'; fleck.fillStyle = 'rgba(0,0,0,.09)'; fleck.fillRect(0, 0, 640, 360); fleck.globalCompositeOperation = 'source-over'; } }
  snd.wounded(me.dead ? .1 : clamp(k / .6, .12, 1)); if (k < .35 && !me.dead) { me.beat = (me.beat || 0) - dt; if (me.beat <= 0) { me.beat = 1.05; snd.play('beat', { gain: .8, echo: 0, pitch: 0 }); } }
  const a = smooth(arm.aim), gap = 7 + gun.spread * (1 + Math.hypot(me.v.x, me.v.z) / 4) * innerHeight / 95 + arm.z * 260; styled('cross', 'opacity', me.dead ? 0 : clamp(1 - a * 2.2 - arm.run * 2 - (arm.reload ? .75 : 0), 0, 1).toFixed(2)); styled('cross', '--g', gap.toFixed(1) + 'px');
  hudT -= dt; if (hudT > 0) return; hudT = .4;
  const acc = game.shots ? Math.round(game.hits / game.shots * 100) : 0; text('stats', `${acc}% on target · ${game.heads} head · ${Math.round(1000 / frameMs)} fps${lagMs.length ? ` · ${Math.round(lagMs.reduce((s, v) => s + v, 0) / lagMs.length)} ms press to flash` : ''}`);
}

/* ---------- each frame ---------- */
/** How much the view may bob, shake and lean. The gun's kick stays, because it is part of aiming. */
const stir = () => [1, .4, 0][opts.calm] ?? 1;
/** A press that comes a moment too early still counts, as soon as it can. Without this, a reload pressed while the bolt is moving is lost. */
function due(k, can, ms = 220) { const at = input.pressed[k]; if (at === undefined) return false; if (can) { input.took(k); return true; } if (performance.now() - at > ms) input.took(k); return false; }
const spring = (o, x, v, k, c, dt) => { o[v] += (-k * o[x] - c * o[v]) * dt; o[x] += o[v] * dt; };
const aimAt = V();
function assist(dt, lx, ly) {
  assist.near = null; if (input.kind === 'mouse') { assist.who = null; return [1, 0, 0]; }
  const touch = input.kind === 'touch', strong = (touch ? 1 : .67) * [0, .55, 1][opts.assist], arc = tune.slowArc * (touch ? 1.5 : 1); let best = null, ba = 1e9;
  for (const q of people) {
    if (q.dead) continue;
    for (const y of [1.62, 1.25]) { const a = q.mark ? q.mark(y > 1.5 ? 1 : 0, aimAt).toArray() : q.at(0, y - (q.crouch || 0), 0), d = tmp.set(a[0] - eyeV.x, a[1] - eyeV.y, a[2] - eyeV.z), L = d.length(); if (L > gun.long * 1.3) continue; const wide = Math.atan(.2 / L) * 57.3, ang = Math.max(0, Math.acos(clamp(d.dot(fwd) / L, -1, 1)) * 57.3 - wide); if (ang < ba) { ba = ang; best = { q, L, a }; } }
  }
  if (!best || ba > Math.max(10, arc * 1.8) || !clear(eyeV, V(...best.a))) { assist.who = null; arm.snap = 0; return [1, 0, 0]; } assist.near = { q: best.q, L: best.L, ba };
  const near = clamp(1 - (ba - arc * .5) / (arc * .8), 0, 1), flick = clamp((Math.hypot(lx, ly) / dt - 2.5) / 3, 0, 1); let s = 1 - (1 - tune.slow) * near * strong * (1 - flick);
  // Follow: turn by part of how far the target has moved across our view since the last frame.
  const yaw = Math.atan2(-(best.q.p.x - eyeV.x), -(best.q.p.z - eyeV.z)); let f = 0;
  if (assist.who === best.q && (Math.hypot(input.mx, input.my) > .15 || arm.aim > .5 || input.fire)) { let d = yaw - assist.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) < .1) f = d * tune.follow * strong * clamp(1.4 - ba / arc, 0, 1); }
  assist.who = best.q; assist.yaw = yaw;
  // A pull onto the target: quick as the sights come up, gentle while aiming or firing, and gone as soon as you look away.
  // It settles on the chest, or higher if that is where you were looking, so a climbing gun comes back down.
  const q = best.q, flat = Math.hypot(q.p.x - eyeV.x, q.p.z - eyeV.z), ty = Math.atan2(Math.sin(yaw - me.yaw), Math.cos(yaw - me.yaw)), low = q.mark ? q.mark(0, aimAt).y - eyeV.y : q.p.y - (q.crouch || 0) - eyeV.y + 1.15, high = q.mark ? Math.max(low, q.mark(1, aimAt).y - eyeV.y) : low + .35, tp = Math.atan2(clamp(flat * Math.tan(me.pitch), low, high), flat) - me.pitch, busy = Math.hypot(lx, ly), away = busy > .0015 && -lx * ty - ly * tp < 0; if (away) arm.snap = 0; arm.snap = Math.max(0, (arm.snap || 0) - dt);
  const pull = away ? 0 : arm.snap > 0 ? 13 : ba > arc * 1.6 ? 0 : input.fire || arm.on > 0 ? 7 : arm.aim > .5 ? 4 : busy > .0005 ? 1.1 : 0, p = (1 - Math.exp(-pull * dt)) * strong; if (away) s = lerp(s, 1, .6);
  return [s, f + ty * p, tp * p];
}
function move(dt) {
  const back = input.my < 0, wantRun = input.sprint && input.my > .5 && !input.aim && !(arm.hold > 0) && !me.crouch && !arm.reload; if (input.took('crouch') !== undefined) me.crouch = !me.crouch; if (wantRun) me.crouch = false;
  arm.run = clamp(arm.run + (wantRun && me.ground ? dt : -dt) / (wantRun ? .22 : Math.max(.001, gun.ready / 1000)), 0, 1);
  const speed = gun.walk * (full() ? 1.05 : 1) * (zed.on() ? zed.pace() : 1) * (wantRun ? tuned().sprint : 1) * lerp(1, Math.min(1, gun.aimWalk), smooth(arm.aim)) * (me.crouch ? .5 : 1) * (back ? .85 : 1), s = Math.sin(me.yaw), c = Math.cos(me.yaw);
  const tx = (input.mx * c - input.my * s) * speed, tz = (-input.mx * s - input.my * c) * speed, k = 1 - Math.exp(-dt * (me.ground ? 13 : 2.2)); me.v.x = lerp(me.v.x, tx, k); me.v.z = lerp(me.v.z, tz, k);
  if (due('jump', me.ground)) { me.v.y = 4.3; me.ground = false; me.crouch = false; snd.play('step', { gain: .3 }); }
  me.v.y -= 12.5 * dt; const rad = .33, tall = me.crouch ? 1.2 : 1.78;
  for (const ax of ['x', 'z']) { me.p[ax] += me.v[ax] * dt; for (const b of BLOCKS) { if (b.max[1] <= me.p.y + .36 || b.min[1] >= me.p.y + tall) continue; const ox = Math.min(me.p.x + rad - b.min[0], b.max[0] - me.p.x + rad), oz = Math.min(me.p.z + rad - b.min[2], b.max[2] - me.p.z + rad); if (ox <= 0 || oz <= 0) continue; const i = ax === 'x' ? 0 : 2, o = ax === 'x' ? ox : oz; me.p[ax] += me.p[ax] > (b.min[i] + b.max[i]) / 2 ? o : -o; me.v[ax] = 0; } }
  const was = me.v.y; me.p.y += me.v.y * dt; let floor = -9; for (const b of BLOCKS) if (b.max[1] <= me.p.y + .37 && me.p.x > b.min[0] - .2 && me.p.x < b.max[0] + .2 && me.p.z > b.min[2] - .2 && me.p.z < b.max[2] + .2) floor = Math.max(floor, b.max[1]);
  if (me.p.y <= floor + (me.ground ? .06 : 0) && me.v.y <= 0) { const up = floor - me.p.y; if (up > .05) me.dip -= up; if (!me.ground && was < -2) { me.dipV += was * .28 * stir(); snd.play('land', { gain: clamp(-was / 9, .2, .8) }); arm.zv -= was * .03; } me.p.y = floor; me.v.y = 0; me.ground = true; } else if (me.p.y > floor + .06) me.ground = false;
  me.p.x = clamp(me.p.x, HALL.x0 + rad, HALL.x1 - rad); me.p.z = clamp(me.p.z, HALL.z0 + rad, HALL.z1 - rad);
  const sp = Math.hypot(me.v.x, me.v.z); if (me.ground) me.walked += sp * dt; if (me.walked > me.stepAt) { me.stepAt = me.walked + lerp(1.55, 2.1, arm.run); if (sp > 1) snd.play('step', { gain: .1 + sp * .035, echo: .1 }); }
}
/** Where everything is at time t (0 to 1) of a movement. L, R: hands. M: magazine. G: the whole gun. B: bolt or pump. C: the thing held. */
function pose(keys, t, out = {}) {
  for (const c in keys) { const K = keys[c]; let i = 0; while (i < K.length - 2 && K[i + 1][0] < t) i++; const a = K[i], b = K[i + 1], k = smooth(clamp((t - a[0]) / (b[0] - a[0] || 1), 0, 1)); out[c] = a.slice(1).map((v, q) => lerp(v, b[q + 1], k)); }
  return out;
}
/** Rounds not in the gun. Only zombies counts them. */
const spare = () => zed.on() ? zed.spare : Infinity, load1 = n => { n = Math.min(n, spare(), gun.mag - arm.ammo); arm.ammo += n; if (zed.on()) zed.spare -= n; };
const HIP = [.092, -.142, -.235], STILL = [0, 0, 0, 0], sound = (n, g = .55) => snd.play(`${gun.id}.${n}`, { gain: g, echo: .08 });
function startReload() {
  const D = model.D; if (arm.act || arm.cyc || arm.ammo >= gun.mag || me.dead || spare() <= 0) return; arm.empty = arm.ammo <= 0; arm.counted = false; arm.stop = false;
  const e = arm.empty; arm.clips = D.once ? Math.ceil(Math.min(spare(), gun.mag - arm.ammo) / 5) : 1;
  arm.act = D.loop ? { k: 'start', t: 0, ...D.start } : { k: 'main', t: 0, keys: e && D.keysEmpty || D.keys, time: D.time[e ? 1 : 0], hold: e && D.holdEmpty || D.hold, gone: e && D.goneEmpty || D.gone, on: e && D.onEmpty || D.on, bare: D.bare }; arm.reload = 1e-6;
}
function endReload() { arm.act = null; arm.reload = 0; }
function reloading(dt) {
  const D = model.D, a = arm.act, was = a.t; a.t += dt / a.time * (zed.on() ? zed.quick() : 1);
  for (const [t, n, act] of a.on || []) {
    if (was >= t || a.t < t || (act === 'chamber' && !arm.empty && !D.once)) continue; sound(n); if (arm.empty && (n === 'boltBack' || n === 'pumpBack')) eject();
    if (act === 'full') { load1(D.once ? 5 : gun.mag); arm.clips--; arm.counted = arm.clips <= 0; arm.rxv -= .8; arm.zv += .25; if (navigator.vibrate) input.rumble(.2, .3, 30); }
    if (act === 'one') { load1(1); if (spare() <= 0) arm.stop = true; arm.counted = true; arm.rxv -= .5; input.rumble(.2, .2, 20); } if (act === 'chamber') { arm.zv += .35; arm.locked = false; }
  }
  // A second clip goes back to the start of the pushing, with the bolt still open.
  if (a.k === 'main' && D.once && arm.clips > 0 && a.t > .72) a.t = .3;
  if (a.k === 'one' && (input.fire || input.sprint) && arm.ammo > 0) arm.stop = true;
  if (a.t >= 1) {
    if (a.k === 'start' || (a.k === 'one' && arm.ammo < gun.mag && !arm.stop)) arm.act = { k: 'one', t: 0, ...D.one }; else if (a.k === 'one') arm.act = { k: 'end', t: 0, ...(arm.empty ? D.endEmpty : D.end) }; else { endReload(); return; }
  }
  // Once the magazine is in, sprinting or firing cuts the rest short.
  if (a.k === 'main' && arm.counted && a.t > (D.once ? .95 : arm.empty ? .87 : .74) && (input.fire || input.sprint)) { endReload(); return; }
  arm.reload = Math.max(1e-6, D.loop ? Math.min(.999, (arm.ammo + (a.k === 'one' ? a.t : 0)) / gun.mag) : a.t);
}
function weapon(dt, lx, ly) {
  const D = model.D, press = input.took('fire'); if (press !== undefined) shotStamp = press; if (!input.fire) shotStamp = press === undefined ? 0 : shotStamp;
  // On touch, one press of Fire brings the sights up and then shoots. Easy controls do that by themselves when someone is near the middle.
  if (due('melee', !blades.busy())) blades.swing(); const swung = blades.update(dt); if (swung && arm.queue) arm.queue = 0;
  const style = input.kind === 'touch' ? +opts.style : 2, near = assist.near, main = style < 2 && input.mainFire; if (style < 2 && press !== undefined && input.mainTap) arm.queue = .7; arm.queue = Math.max(0, (arm.queue || 0) - dt); arm.hold = Math.max(0, (arm.hold || 0) - dt); if (main || arm.queue > 0) arm.hold = .4; if (!style && near && !input.sprint && near.ba < 5.5 && near.L < gun.long * (gun.pellets > 1 ? .7 : 1.25)) arm.hold = .5;
  input.aiming = arm.aim > .3; const wantAim = (input.aim || arm.hold > 0) && !arm.reload && !me.dead && !swung && arm.run < .5, was = arm.aim; arm.aim = clamp(arm.aim + (wantAim ? dt : -dt * 1.25) / (gun.raise / 1000), 0, 1); if (was < .1 && arm.aim >= .1 && wantAim) snd.play('raise', { gain: .5, echo: .03 }); if (was <= 0 && arm.aim > 0 && near && near.ba < 9) arm.snap = .24;
  arm.idle += dt; if (arm.idle > .16) arm.burst = Math.max(0, arm.burst - dt * 30); if (arm.idle > .35) arm.burst = 0;
  // Working the pump or bolt between shots
  if (arm.cyc) { const c = arm.cyc, C = D.cycle, quick = gun.rpm / GUNS[gun.id].set.rpm; if (c.wait > 0) c.wait -= dt * quick; else { const w = c.t; c.t += dt / C.time * quick; for (const [t, n, act] of C.on) if (w < t && c.t >= t) { sound(n, .6); if (act === 'eject') eject(); } if (c.t >= 1) arm.cyc = null; } }
  if (due('reload', !arm.cyc && !swung, 1200) || (arm.ammo <= 0 && arm.idle > .22 && !swung)) startReload(); if (arm.act) reloading(dt); if (arm.ammo <= 0 && D.boltThrow) arm.locked = true;
  arm.next -= dt; let trigger = input.fire || press !== undefined; const raised = arm.aim > .6 || (near && near.L < 5 && near.ba < 1.5); if (main || arm.queue > 0) { trigger = raised; if (raised) arm.queue = 0; }
  // Easy controls fire by themselves once the sights have been on someone for a moment.
  if (!style && !trigger && !me.dead) { const h = trace(eyeV, fwd); arm.on = h.who && h.t < gun.long * (gun.pellets > 1 ? .7 : 1.25) && (arm.aim > .8 || h.t < gun.near * 1.2) ? (arm.on || 0) + dt : 0; if (arm.on > .07) trigger = true; }
  if (trigger && !me.dead && !swung && arm.run < .25 && !arm.reload) { if (arm.ammo > 0) { arm.next = Math.max(arm.next, -dt); while (arm.next <= 0 && arm.ammo > 0) { shoot(); arm.next += 60 / gun.rpm; arm.fresh = true; } } else if (press !== undefined) { snd.play('dry', { gain: .5 }); if (zed.on() && spare() <= 0) blades.swing(); } }
  // The view drifts back down after a burst, but only by what the kick added.
  if (arm.idle > .07) { const k = 1 - Math.exp(-gun.recover * dt); arm.recUp -= arm.recUp * k; const rs = arm.recSide * k; arm.recSide -= rs; }
  arm.kickP = (arm.kickP || 0) * Math.exp(-gun.recover * 1.5 * dt); arm.kickY = (arm.kickY || 0) * Math.exp(-gun.recover * 1.5 * dt);
  const n = Math.max(1, Math.ceil(dt / .004)), s = dt / n, K = tune.spring; for (let i = 0; i < n; i++) { spring(arm, 'z', 'zv', K, 19, s); spring(arm, 'rx', 'rxv', K * .9, 16, s); spring(arm, 'ry', 'ryv', K, 17, s); arm.roll ??= 0; arm.rollV ??= 0; spring(arm, 'roll', 'rollV', K, 15, s); spring(me, 'dip', 'dipV', 150, 19, s); spring(me, 'rollK', 'rollV', 170, 17, s); }
  const lag = 1 - Math.exp(-dt * 11); arm.lagX = lerp(arm.lagX, clamp(lx / dt * .011, -.075, .075), lag); arm.lagY = lerp(arm.lagY, clamp(ly / dt * .011, -.06, .06), lag);
  // Close to a wall the gun is drawn back.
  laserDot(); adjust(dt); let w = 0; for (const b of BLOCKS) { const h = rayBox(eyeV.toArray(), fwd.toArray(), b, .85); if (h) w = Math.max(w, 1 - h.t / .85); } arm.wall = lerp(arm.wall, w, 1 - Math.exp(-dt * 12));

  const a = smooth(arm.aim), sw = gun.sway * lerp(1, .22, a), t = performance.now() / 1000, sp = Math.hypot(me.v.x, me.v.z) / 4, bob = me.walked * 3.7, run = smooth(arm.run), side = (me.v.x * Math.cos(me.yaw) - me.v.z * Math.sin(me.yaw)) / 4;
  const H = D.hip || HIP, act = arm.act, q = act ? pose(act.keys, act.t) : arm.cyc && arm.cyc.t > 0 ? pose(D.cycle.keys, arm.cyc.t) : {}, G = (q.G || STILL).map(v => v * (act ? 1 : lerp(1, .55, a))), L = q.L || STILL, Rh = q.R || STILL, M = q.M || STILL, B = q.B || STILL, show = D.show;
  const up = !act ? 0 : act.k === 'main' ? smooth(clamp(Math.min(act.t / .2, (1 - act.t) / .22), 0, 1)) : act.k === 'start' ? smooth(clamp(act.t, 0, 1)) : act.k === 'end' ? 1 - smooth(clamp(act.t * 1.2, 0, 1)) : 1, m = model.root;
  m.position.set(
    lerp(H[0], 0, a) - swung * .05 + Math.cos(bob) * .007 * sp * sw + arm.lagX * .22 * sw + run * .03 + G[0] + up * show[0] - arm.wall * .02 * (1 - a),
    lerp(H[1], -model.sightY, a) - swung * .3 - Math.abs(Math.sin(bob)) * .009 * sp * sw + Math.sin(t * 1.55) * .0014 * sw + arm.lagY * .16 * sw - run * .055 + G[1] + up * show[1] - me.dip * .16 - me.v.y * .004 - arm.wall * .05,
    lerp(H[2], model.relief, a) + arm.z * lerp(1, .8, a) + arm.wall * .2 + run * .04 + up * show[2]);
  m.rotation.set(arm.rx - swung * .7 + arm.lagY * .9 * sw + run * -.3 + G[3] + up * (show[5] || 0) + Math.sin(t * 1.55 + .6) * .0022 * sw + arm.wall * .42, arm.ry + arm.lagX * 1.1 * sw + run * .72 + up * show[3] + arm.wall * .25 * (1 - a) + lerp(.012, 0, a), arm.roll * .5 - side * .05 * sw + run * .22 - G[2] * 1.35 + up * show[4] + arm.lagX * .7 * sw, 'YXZ');
  model.left.position.set(L[0], L[1], L[2] + (D.pump ? B[0] : 0)); model.left.rotation.set(0, 0, 0); pivot(model.left, V(-.02, -.05, -.232), L[3]); model.right.position.set(Rh[0], Rh[1], Rh[2]); model.right.rotation.x = -Rh[3];
  model.mag.position.set(0, M[0], M[1]); model.mag.rotation.x = M[2]; model.mag.visible = !(act?.gone && act.t > act.gone[0] && act.t < act.gone[1]);
  arm.boltK = (arm.boltK || 0) * Math.exp(-dt * 42); if (D.bolt) { model.bolt.position.set(D.boltAt[0], D.boltAt[1], D.boltAt[2] + B[0] + D.boltThrow * Math.max(arm.locked ? 1 : 0, arm.boltK)); model.bolt.rotation.z = B[1]; }
  // A hand lets go of the gun and takes hold of the magazine, shell or clip.
  const holding = !!act?.hold && act.t > act.hold[0] && act.t < act.hold[1]; model.hold.visible = holding; model.left.visible = !holding || D.pinch === 'right'; model.right.visible = !(holding && D.pinch === 'right');
  if (D.item) { model.item.visible = holding; if (q.C) { model.item.position.set(q.C[0], q.C[1], q.C[2]); model.item.rotation.x = q.C[3]; } model.thing.visible = !(act?.bare && act.t > act.bare); }
  model.dot.material.opacity = clamp((arm.aim - .55) * 3, 0, 1); const scope = model.scoped ? clamp((arm.aim - .72) / .2, 0, 1) : 0; if (scope !== arm.scope) { arm.scope = scope; $('scope').style.opacity = scope; } m.visible = scope < .6;
}
const pv = V(); function pivot(o, p, a) { o.rotation.x = -a * .5; o.rotation.z = a * .25; pv.copy(p).applyEuler(o.rotation); o.position.add(p).sub(pv); }

function targets(dt) {
  if (duel?.live) { duel.step(dt); return; }
  Person.eye.copy(camera.position); if (people === zed?.pool) { if (zed.on()) zed.step(dt); return; }
  if (smart()) {
    for (const q of people) { if (q.dead && q.dead > q.back || !q.mind) spawn(q); }
    WORLD.dark = room < .5; const speed = Math.hypot(me.v.x, me.v.z); if (arm.run > .5 && speed > 2 && (me.loud = (me.loud || 0) - dt) <= 0) { me.loud = .5; squad.noise(me.p.x, me.p.y, me.p.z, 7); }
    squad.update(dt, { x: me.p.x, y: me.p.y, z: me.p.z, eye: eyeV.y, fx: -Math.sin(me.yaw), fz: -Math.cos(me.yaw), speed, crouch: me.crouch, dead: me.dead }, WORLD); for (const q of people) q.update(dt, probes); return;
  }
  for (const q of people) {
    if (q.mind) spawn(q); if (q.dead) { if (q.dead > q.back) { spawn(q); } q.update(dt, probes); continue; }
    q.turn -= dt; if (q.turn <= 0) { q.turn = R(.45, 1.7); q.want = opts.strafe ? (Math.random() < .5 ? -1 : 1) * R(1.2, 2.9) : 0; }
    if (!opts.strafe) q.want = 0; if (q.p.x < q.home[1]) q.want = Math.abs(q.want) || 1; if (q.p.x > q.home[2]) q.want = -(Math.abs(q.want) || 1);
    q.v = lerp(q.v, q.want, 1 - Math.exp(-dt * 7)); q.p.x += q.v * dt * (q.flinch > .3 ? .5 : 1); const y = Math.atan2(-(me.p.x - q.p.x), -(me.p.z - q.p.z)); q.yaw = y;
    const along = q.v; q.v = along * Math.cos(y); q.update(dt, probes); q.v = along;
    if (opts.shootBack && !me.dead && game.on) {
      q.shootIn -= dt; if (q.shootIn <= 0) {
        const from = V(...q.at(.085, 1.43, -.84)); if (!q.burst) { q.burst = 3 + (Math.random() * 3 | 0); if (!clear(from, eyeV)) { q.burst = 0; q.shootIn = R(.4, 1); continue; } }
        q.burst--; q.shootIn = q.burst ? .1 : R(1.3, 3); q.shot(); const d = from.distanceTo(eyeV); fx.enemy(from, eyeV); snd.play('enemy', { at: from.toArray(), gain: 1.5, echo: .35, blocked: !clear(from, eyeV) });
        if (Math.random() < (room < .5 ? .15 : 1) * clamp(.62 - d * .014 - Math.hypot(me.v.x, me.v.z) * .045 - (me.crouch ? .1 : 0), .07, .6) && clear(from, eyeV)) hurt(q);
      }
    }
  }
}
/** How sharp the picture may get, when a phone has strength to spare. 1 is the usual. */
const TOP = 1.25;
let cpuMs = 0, frameMs = 16.7, prev = 0, scale = clamp(+opts.scale || 1, .7, TOP), paused = true, W = 0, H = 0;
function size() { W = innerWidth; H = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, SMALL ? 1.6 : 2) * scale * opts.sharp); renderer.setSize(W, H, false); look.fit(); camera.aspect = gunCam.aspect = W / H; const h = H * renderer.getPixelRatio() / .85; if (fx) fx.dust.m.uniforms.h.value = fx.spark.m.uniforms.h.value = h; }
const vfov = h => 2 * Math.atan(Math.tan(h * Math.PI / 360) * 9 / 16) * 180 / Math.PI;
function step(dt) {
  input.poll(dt); if (input.took('menu') !== undefined) { openMenu(); return; } if (input.took('fit') !== undefined) refit(!opts.full); if (input.took('gun') !== undefined) nextGun(); if (input.took('tune') !== undefined) panel(!$('panel').classList.contains('open'));
  if (me.dead) { me.dead += dt; me.eye = lerp(me.eye, .28, 1 - Math.exp(-dt * 6)); me.rollK = lerp(me.rollK, .7, 1 - Math.exp(-dt * 4)); input.look(); input.mx = input.my = 0; input.fire = input.aim = false; if (me.dead > 2.2) { if (duel.live) duel.spawn(); else if (zed.on()) { if (!zed.saved()) { finish(); return; } } else respawn(); } }
  let [dx, dy] = input.look(); if (opts.invert) dy = -dy;
  const [slow, follow, lift] = assist(dt, dx, dy), k = tune.look * lerp(1, (input.kind === 'touch' ? opts.lookAim : 1) * tune.aimLook * (gun.zoom ? .55 : 1), smooth(arm.aim)) * slow; dx *= k; dy *= k; me.yaw -= dx - follow; me.pitch = clamp(me.pitch - dy + lift, -1.5, 1.5);
  // Pulling down against the kick uses it up, so the view doesn't then sink too low.
  if (dy > 0) arm.recUp = Math.max(0, arm.recUp - dy * 57.3);
  const r0 = arm.recUp, s0 = arm.recSide; if (!me.dead) move(dt); else move(dt * .0001);
  me.eye = me.dead ? me.eye : lerp(me.eye, me.crouch ? 1.02 : 1.62, 1 - Math.exp(-dt * 13));
  const calm = stir(), view = () => { const sp = Math.hypot(me.v.x, me.v.z) / 4, bob = me.walked * 3.7; camera.position.set(me.p.x, me.p.y + me.eye + me.dip * .5 + Math.abs(Math.sin(bob)) * .022 * sp * (1 - arm.aim * .7) * calm, me.p.z); camera.rotation.set(me.pitch + (arm.kickP || 0) * Math.PI / 180, me.yaw - (arm.kickY || 0) * Math.PI / 180, (me.rollK * .5 - (me.v.x * Math.cos(me.yaw) - me.v.z * Math.sin(me.yaw)) * .0028) * calm, 'YXZ'); camera.updateMatrixWorld(true); camera.matrixWorld.extractBasis(rightV, upV, fwd); fwd.negate(); eyeV.copy(camera.position); };
  view(); weapon(dt, dx, dy); if (arm.idle > .07) { me.pitch -= (r0 - arm.recUp) * Math.PI / 180 * .5 * (arm.recUp < r0 ? 1 : 0); me.yaw += (s0 - arm.recSide) * Math.PI / 180 * .5; } view();
  shaken(dt); targets(blow.hold > 0 ? dt * .04 : dt); blow.hold -= dt; if (input.took('streak') !== undefined && !me.dead) streaks.use(); streaks.update(dt, tick.value); streakHud(); breaks.update(dt); me.calm += dt; const hp = me.hp; if (!me.dead) { const top = maxHp() * (picks.on() ? MENDS : 1); if (me.hp < top) me.hp = heal(me.hp, top, me.calm, dt); } picks.update(dt); if (input.took('use') !== undefined && !picks.use() && zed.on()) $('openShop').click(); if (hp < maxHp() && me.hp >= maxHp() && !me.dead) wipeFlecks();
  if (game.on) { game.clock = (game.clock || 0) + dt; if (game.mode === 'run') { const w = Math.ceil(game.time); game.time -= dt; if (w <= 4 && Math.ceil(game.time) < w && game.time > 0) snd.play('go', { gain: .5 }); if (game.time <= 0) finish(); } }
  snd.listen(eyeV, fwd); lightAt(probes, me.p.x, me.p.z, topC, sideC); const l = clamp((topC.r + topC.g + sideC.g) * .75 * room, .16, 1.15); glow = lerp(glow, l, 1 - Math.exp(-dt * 6)); gunScene.environmentIntensity = .25 + glow * .95; key.intensity = .35 + glow * 2.3; gunLight(dt);
  const f = vfov(lerp(tune.fov * (1 + arm.run * .05 * stir()), gun.zoom || tune.aimFov, smooth(arm.aim)) * (1 - blow.zoom * .045 * stir())); if (Math.abs(f - camera.fov) > .01) { camera.fov = f; } camera.updateProjectionMatrix(); gunCam.fov = lerp(43, 34, smooth(arm.aim)); gunCam.updateProjectionMatrix();
}
let glow = .6; const key = new T.DirectionalLight(0xffcf9a, 2);
let ticket = 0;
/** True while the phone has taken the graphics away. */
let gone = false;
function frame(now) {
  cancelAnimationFrame(ticket); ticket = requestAnimationFrame(frame); const raw = now - prev; prev = now; if (raw <= 0) return; const dt = Math.min(.05, raw / 1000);
  lastFrame = performance.now();
  try { turn(dt, raw); } catch (e) { trouble(e); } cpuMs = lerp(cpuMs, performance.now() - lastFrame, .05);
}
/** One bad frame must not end the game: note what went wrong, put everything back in order, and carry on. */
let lastFrame = 0, troubles = 0, lastTrouble = '';
function trouble(e) {
  console.error(e); troubles++; lastTrouble = `${e?.message || e} ${(e?.stack || '').split('\n').slice(0, 3).join(' < ')}`.slice(0, 400);
  if (troubles === 1) say('Something went wrong, but the game carried on. Tune > Copy my numbers includes the details.');
  if (!paused && troubles % 20 === 0) { respawn(); people.forEach(spawn); }
}
function say(t) { $('oops').textContent = t; $('oops').hidden = false; clearTimeout(say.t); say.t = setTimeout(() => { $('oops').hidden = true; }, 7000); }
function turn(dt, raw) {
  tick.value = (tick.value + dt) % 600; if (depot?.on) { studio(); depot.draw(dt); return; }
  if (paused) { if (idleShow) attract(dt); return; }
  if (![me.yaw, me.pitch, me.p.x, me.p.y, me.p.z, arm.rx, arm.z].every(Number.isFinite)) { Object.assign(arm, { z: 0, zv: 0, rx: 0, rxv: 0, ry: 0, ryv: 0, roll: 0, rollV: 0, lagX: 0, lagY: 0 }); Object.assign(me, { dip: 0, dipV: 0 }); respawn(); trouble(new Error('A number went missing')); }
  frameMs = lerp(frameMs, raw, .06); arm.fresh = false;
  // A slow device gets the game's real speed too: a long frame is played as several short steps, and drawn once.
  const time = Math.min(.2, raw / 1000), steps = Math.ceil(time / .05); for (let i = 0; i < steps && !paused; i++) step(time / steps); fx.update(time, arm.fresh); hud(time); draw();
  if (arm.measure) { const ms = performance.now() - arm.measure + Math.min(frameMs, 17); if (ms > 0 && ms < 400) { lagMs.push(ms); if (lagMs.length > 12) lagMs.shift(); } arm.measure = 0; }
  if (!DEMO) pace.note(raw);
}
/**
 * Keeps the picture as sharp as the phone can manage. A hitch or a busy moment changes nothing: it takes ten slow seconds, judged by the middle
 * frame of each spell. Then the picture waits for a break (a menu, a death, the next game), because a picture that softens in the middle of a fight
 * looks far worse than a few missing frames. Only a real crawl is dealt with on the spot.
 */
const pace = {
  ms: [], run: 0, good: 0, want: 0, bad: 9, last: [],
  slow() { const l = [...this.last].sort((a, b) => b - a); return l[l.length / 20 | 0] || frameMs; },
  note(raw) {
    this.last.push(raw); if (this.last.length > 600) this.last.shift();
    this.ms.push(raw); if (this.ms.length < 150) return; const mid = this.ms.sort((a, b) => a - b)[75]; this.ms = [];
    if (mid > 24) { this.run++; this.good = 0; } else { this.run = 0; if (mid < 18) this.good++; }
    if (this.run >= 3) { this.want = -1; this.bad = Math.min(this.bad, scale); } if (mid > 36 && this.run >= 2) this.rest();
    if (this.good > 15 && scale < 1 && scale + .1 < this.bad - .01) this.want = 1;
  },
  /** A break in play: now is the time. */
  rest() {
    const w = this.want || (this.run >= 2 ? -1 : 0); this.ms = []; this.run = this.good = this.want = 0; if (!w) return;
    if (w < 0 && scale < .85 && look.full && !+opts.gfx) { opts.slow = 1; scale = opts.scale = 1; this.bad = 9; settle(); relook(); return; }
    if (w < 0 && scale < .85 && !look.light && !+opts.gfx) { opts.slow = 2; scale = opts.scale = .8; this.bad = 9; settle(); relook(); return; }
    const s = clamp(Math.round((scale + w * .1) * 20) / 20, look.light ? .5 : .7, Math.max(1, scale)); if (s !== scale) { scale = opts.scale = s; settle(); size(); }
  },
};
/** Keeps what was found out about this phone in this place. */
function settle() { const g = opts.gauged[built]; if (g) Object.assign(g, { slow: +opts.slow, scale }); save(); }
/**
 * Tries the phone out, the first time it loads each place: draws the full look a few times as fast as it can, and picks the best picture that leaves
 * room for a fight. Better to find out behind the loading screen than in the middle of a game. `pace` still has the last word.
 */
const untried = () => !opts.gauged[built] && !+opts.gfx && (!DEMO || /gauge/.test(location.search));
async function gauge() {
  const wasSlow = opts.slow, wasScale = scale;
  const known = opts.gauged[built], auto = !+opts.gfx; if (known && known.v === 1) { if (auto && (+known.slow !== +opts.slow || known.scale !== scale)) { opts.slow = known.slow; scale = opts.scale = known.scale; await relook(); } return; }
  if (!untried() || document.hidden) return; await load.bar('Trying out your phone', .86);
  const gl = renderer.getContext(), px = new Uint8Array(4), ROOM = 11, take = n => { draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t = performance.now(); for (let i = 0; i < n; i++) draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return (performance.now() - t) / n; }, cost = () => { take(3); const one = Math.min(take(2), take(2)); return one > 60 ? one : Math.min(take(8), take(8)); };
  camera.position.set(START[0], 1.62, START[1]); camera.rotation.set(0, 0, 0); camera.fov = vfov(tune.fov); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  // A device that was far too slow for the full look somewhere else is not asked again.
  const weak = Object.values(opts.gauged).some(g => g.light) || +opts.slow === 2; let full = 999;
  if (!weak) { opts.slow = 0; scale = 1; await relook(); full = look.full ? cost() : 99; } const fit = (c, lo) => clamp(Math.round(Math.sqrt(ROOM / c) * 20) / 20, lo, TOP); let fast = 0; scale = fit(full, .7);
  if (Math.sqrt(ROOM / full) < .78) { if (full > 100) fast = full; else { opts.slow = 1; scale = 1; await relook(); fast = cost(); scale = fit(fast, .75); } }
  // Still far too much: the light look, and as few dots as it takes. A tablet like this is happy with a steady 30 to 60.
  let light = 0; if (fast && Math.sqrt(ROOM / fast) < .7) { opts.slow = 2; scale = 1; await relook(); light = cost(); scale = clamp(Math.round(Math.sqrt(15 / light) * 20) / 20, .5, 1); }
  if (gl.isContextLost()) { opts.slow = wasSlow; scale = wasScale; return; } // nothing was drawn, so nothing was learned
  opts.scale = scale; opts.gauged[built] = { v: 1, slow: +opts.slow, scale, full: weak ? 0 : +full.toFixed(1), fast: fast === full ? 0 : +fast.toFixed(1), light: +light.toFixed(1) }; pace.bad = 9; size(); save();
}
function draw() { if (gone) return; tidy(); feet.update(); casts.next(key); look.draw([scene, camera], me.dead < .3 && [gunScene, gunCam]); }
/** How sharp a surface stays when seen at a slant. Costly on a weak tablet. */
function fine() { const n = look.light ? 2 : 8; place.traverse(o => { for (const m of [o.material].flat()) for (const k of ['map', 'normalMap', 'roughnessMap']) { const t = m?.[k]; if (t && t.anisotropy !== n) { t.anisotropy = n; t.needsUpdate = true; } } }); }
/** Changes between the full, the fast and the light look. */
function relook() { pick(); people.concat(rival || [], people === crowd ? [] : crowd, zed && people !== zed.pool ? zed.pool : []).forEach(q => q.shades(look.full)); fx?.bright(look.full ? 3.2 : 1); key.castShadow = !look.light; fine(); size(); casts.stale(); dim(...dim.at); return look.warm([[scene, camera], [gunScene, gunCam]]); }
let idleShow = true, at = 0;
/** Behind the menu: a slow look down the room. */
function attract(dt) { if (gone) return; at += dt; camera.position.set(Math.sin(at * .11) * (built === 'range' ? 2.6 : 1.5) - .4, 1.7, START[1] + Math.cos(at * .09) * .7 - .3); camera.rotation.set(-.05, Math.sin(at * .07) * .16 + .03, 0, 'YXZ'); camera.fov = vfov(66); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); targets(dt); fx.update(dt); tidy(); feet.update(); casts.next(key); look.draw([scene, camera]); }

/* ---------- rounds and menus ---------- */
let crowd = [], rival = null;
/** Who is in the room: the practice targets, or the other player. */
function cast(list) { if (people === list) return; for (const q of people) { q.root.visible = q.blob.visible = false; q.seen(false); } people = list; if (list === crowd) list.forEach(spawn); }
/** The place is ready: clear the board for a duel. */
function beginDuel() { picks.end(); cast([rival]); Object.assign(game, { mode: 'duel', on: true, time: 0, clock: 0, points: 0, kills: 0, shots: 0, hits: 0, heads: 0, first: null }); lagMs = []; streaks.reset(); rearm(); go(); input.on = false; picks.begin(squad.map, [(HALL.x0 + HALL.x1) / 2, (HALL.z0 + HALL.z1) / 2]); }
function respawn() { pace.rest(); Object.assign(blow, { shake: 0, hold: 0, zoom: 0, row: 0, since: 9 }); held.ammo = {}; Object.assign(me, { hp: maxHp(), dead: 0, armour: 0, calm: 9, pitch: 0, yaw: 0, crouch: false, rollK: 0, rollV: 0, eye: 1.62 }); me.p.set(START[0], 0, START[1]); me.v.set(0, 0, 0); Object.assign(arm, { ammo: gun.mag, act: null, cyc: null, locked: false, reload: 0, aim: 0, burst: 0, recUp: 0, recSide: 0, kickP: 0, kickY: 0, run: 0 }); wipeFlecks(); }
/** The dead need fetching and building the first time, so that comes with the loading screen. */
async function rise() { if (rise.busy) return; rise.busy = true; snd.wake(); snd.setVolume(opts.volume); stop(); idleShow = false; if (game.mode !== 'zombies' || people !== zed.pool) { load.begin(PLACE_NAMES[opts.room], true); try { await load.bar('Listening at the door', .1); snd.undead(); await zed.load(load.bar); cast(zed.pool); await load.bar('Turning the lamps down', .7); zed.pool.slice(0, 2).forEach(q => { q.reset(START[0], 0, START[1] - 4, 1); q.root.visible = true; q.rise = 0; q.update(.01, probes); }); camera.position.set(START[0], 1.6, START[1]); camera.rotation.set(0, 0, 0); camera.updateMatrixWorld(); await look.warm([[scene, camera], [gunScene, gunCam]]); draw(); } catch (e) { trouble(e); zed.end(); cast(crowd); idleShow = true; show('home'); return; } finally { load.done(); rise.busy = false; } } rise.busy = false; start('zombies'); }
function start(mode) {
  picks.end(); breaks.mend(); if (mode !== 'zombies') { zed.end(); cast(crowd); } rearm();
  snd.wake(); snd.setVolume(opts.volume); Object.assign(game, { mode, on: true, time: 60, clock: 0, points: 0, kills: 0, shots: 0, hits: 0, heads: 0, first: null }); lagMs = []; streaks.reset(); refit(opts.full, true); respawn(); people.forEach(spawn); if (mode === 'zombies') zed.begin(); picks.begin(squad.map, START); show('play'); go();
  wide(); snd.play('go', { gain: .4, delay: .05 });
}
/** Fills the screen and turns it sideways, where the phone allows. */
function wide() {
  if (input.kind === 'touch') { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => {}); }
}
let wakeLock; function go() { paused = false; idleShow = false; input.clear(); input.pressed = {}; input.on = true; prev = performance.now(); if (input.kind === 'mouse') input.lock(); navigator.wakeLock?.request('screen').then(l => { wakeLock = l; }).catch(() => {}); }
function stop() { paused = true; input.on = false; input.clear(); if (document.pointerLockElement) document.exitPointerLock(); wakeLock?.release().catch(() => {}); }
function show(s) { document.body.dataset.screen = s; }
function openMenu() { if (document.body.dataset.screen !== 'play') return; panel(false); if (duel.live) { input.on = false; input.clear(); if (document.pointerLockElement) document.exitPointerLock(); } else { stop(); pace.rest(); } $('restart').hidden = duel.live; $('swapKit').hidden = !duel.live && game.mode !== 'free'; $('pauseHead').textContent = duel.live ? 'The duel goes on' : 'Paused'; show('pause'); $('resume').focus(); }
function home() { panel(false); stop(); if (duel.live || duel.net.connected()) duel.leave(); game.on = false; picks.end(); zed.end(); breaks.mend(); cast(crowd); streaks.reset(); refit(opts.full, true); idleShow = true; show('home'); best(); pace.rest(); }
function finish() {
  pace.rest();
  const dead = zed.on(); if (dead) opts.scrap += 50 * zed.horde.round; game.on = false; picks.end(); stop(); streaks.reset(); refit(opts.full, true); const acc = game.shots ? Math.round(game.hits / game.shots * 100) : 0, top = !dead && game.points > opts.best; if (top) { opts.best = game.points; save(); }
  $('endPoints').textContent = game.points.toLocaleString('en-GB'); save(); $('endScrap').textContent = `${opts.scrap.toLocaleString('en-GB')} scrap to spend`; $('endBest').textContent = top ? 'New best' : `Best: ${opts.best.toLocaleString('en-GB')}`; $('endStats').innerHTML = [['Kills', game.kills], ['On target', acc + '%'], ['Headshots', game.heads], ['First hit', game.first == null ? '–' : game.first.toFixed(1) + ' s']].map(([a, b]) => `<div><b>${b}</b><span>${a}</span></div>`).join(''); $('endHead').textContent = 'Time'; if (dead) { zed.handBack(); const n = zed.horde.round, won = n > opts.zbest; if (won) { opts.zbest = n; save(); } $('endHead').textContent = 'They got you'; $('endPoints').textContent = `Round ${n}`; $('endBest').textContent = won ? 'Your furthest yet' : `Furthest: round ${opts.zbest}`; $('endStats').lastElementChild.innerHTML = `<b>${zed.earned.toLocaleString('en-GB')}</b><span>Points earned</span>`; } show('end'); $('again').focus();
}
const best = () => { $('scrapHome').textContent = depot.line(); document.querySelectorAll('[data-room]').forEach(b => b.setAttribute('aria-pressed', b.dataset.room === opts.room)); $('best').textContent = opts.best ? `60 seconds · best ${opts.best.toLocaleString('en-GB')}` : 'Score all you can in 60 seconds'; $('zbest').textContent = opts.zbest ? `Furthest: round ${opts.zbest}` : 'Hold out round after round'; };
const save = () => store.set('popshot-opts', opts);
/** A kill made by a streak: points, but no step towards the next one. */
function strike(q, d, by) { rumble(q.p, .5); if (duel.live) { duel.hit(999, 'body', 0, by); return; } if (zed.on()) { snd.play('kill', { gain: .7, echo: .1 }); if (opts.blood) fx.gore(q.mark(0, V()), d, false, opts.blood); zed.streak(q, d); return; } q.hp = 0; snd.play('kill', { gain: .7, echo: .1 }); if (opts.blood) fx.gore(V(...q.at(0, 1.3, 0)), d, false, opts.blood); q.hit(d, 'body'); q.kill(d); q.back = game.mode === 'run' ? 1.6 : 2.4; game.kills++; game.points += 100; if (game.mode === 'run') opts.scrap += 100; pop('Streak kill', 100, 0); picks.fell(q); }
function banner(a, b, gold) { const e = $('banner'); e.innerHTML = `<b>${a}</b><span>${b}</span>`; e.className = gold ? 'gold' : ''; e.getAnimations().forEach(q => q.cancel()); e.animate([{ opacity: 0, transform: 'translateX(-50%) scale(1.12)' }, { opacity: 1, transform: 'translateX(-50%)', offset: .08 }, { opacity: 1, transform: 'translateX(-50%)', offset: .8 }, { opacity: 0, transform: 'translateX(-50%)' }], { duration: 2400, easing: 'ease-out' }); }
function streakHud() {
  const n = streaks.next(), t = streaks.top(), on = game.on; text('nextUp', !on ? '' : n ? `${n.left} more for ${n.name}` : 'Every streak earned'); const key = t ? `${t.id}${streaks.ready.length}` : ''; if (key === last.streak) return; last.streak = key;
  document.querySelectorAll('.streakBtn').forEach(b => { b.classList.toggle('empty', !t); b.querySelector('svg').innerHTML = ICONS[t ? t.id : 'lights']; b.querySelector('i').textContent = streaks.ready.length > 1 ? streaks.ready.length : ''; b.setAttribute('aria-label', t ? `Use ${t.name}` : 'No streak ready'); }); $('streakName').textContent = t ? t.name : '';
}
function refit(full, quiet) { opts.full = full; save(); gun = fit(tuned(), fitted(), opts.gun); model.dress(fitted()); endReload(); arm.cyc = null; arm.locked = false; arm.ammo = gun.mag; me.hp = me.dead ? 0 : maxHp(); sums(); syncOpts(); if (!paused && !quiet) { arm.rxv += 1.2; arm.zv += .5; snd.play('l85.bolt', { gain: .5 }); } }

const models = {};
/** Takes up another gun. Each is built the first time it is wanted. */
function arms(id) {
  opts.gun = id; save(); if (model) gunScene.remove(model.root); model = models[id] ||= makeGun(DEFS[id]); gunScene.add(model.root); model.hold.visible = false; snd.voice(id); gun = fit(tuned(), fitted(), id); model.dress(fitted()); model.paint(opts.paint[id] || 0);
  endReload(); Object.assign(arm, { cyc: null, locked: false, ammo: gun.mag, aim: 0, next: .25, burst: 0 }); if ($('fitName').textContent) sums();
}
/** The two guns being carried, and what is left in the one that isn't in hand. Zombies keeps its own list, because ammo runs out there. */
const held = { guns: [], ammo: {} };
/** Back to both guns from the loadout, full. */
function rearm() { held.guns = [opts.load.main, opts.load.side]; held.ammo = {}; arms(opts.load.main); blades.take(opts.load.blade); }
/** Puts a found gun in the place of the one in hand. Returns the one it replaced. */
function trade(id) { const old = opts.gun, i = held.guns.indexOf(old); if (held.guns.includes(id)) { if (id !== old) { held.ammo[old] = arm.ammo; arms(id); } return null; } held.guns[i < 0 ? 0 : i] = id; delete held.ammo[id]; arms(id); return old; }
const nextGun = () => {
  if (me.dead) return; if (zed.on()) { zed.swap(); return; } const id = held.guns.find(k => k !== opts.gun); if (!id) return;
  held.ammo[opts.gun] = arm.ammo; arms(id); arm.ammo = Math.min(held.ammo[id] ?? gun.mag, gun.mag); arm.rxv += 1.4; arm.zv += .4; snd.play('raise', { gain: .6 }); if (duel.live) duel.dressed();
};

/* ---------- choosing what to carry ---------- */
const kitFor = { mode: '', go: null, back: 'home' };
function kitList() {
  const row = (k, title, list, of) => `<div role="group" aria-label="${title}"><h3>${title}</h3>${list.map(id => `<button type="button" data-pick="${k}" data-id="${id}" aria-pressed="${opts.load[k] === id}"><i class="gunPic" style="${picAt(id)}"></i><b>${of[id].name}</b><small>${of[id].note}</small></button>`).join('')}</div>`;
  $('kitRows').innerHTML = row('main', 'Primary', Object.keys(GUNS).filter(k => !GUNS[k].side), GUNS) + row('side', 'Secondary', SIDES, GUNS) + row('blade', 'Melee', Object.keys(BLADES), BLADES);
}
/** Asks for a primary, a secondary and a melee weapon, then calls `go`. The last choice is already marked, so one press is enough. */
function askKit(head, button, go, back = 'home') { Object.assign(kitFor, { go, back }); snd.wake(); $('kitHead').textContent = head; $('kitGo').textContent = button; kitList(); show('kit'); $('kitGo').focus({ preventScroll: true }); }
$('kitRows').addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (!b) return; opts.load = { ...opts.load, [b.dataset.pick]: b.dataset.id }; save(); snd.play(b.dataset.pick === 'blade' ? 'whoosh' : 'raise', { gain: .5 }); kitList(); document.querySelector(`[data-pick="${b.dataset.pick}"][data-id="${b.dataset.id}"]`)?.focus({ preventScroll: true }); });
$('kitGo').onclick = () => kitFor.go?.(); $('kitBack').onclick = () => { show(kitFor.back); if (kitFor.back === 'home') idleShow = true; };
/** Starts a game: first the place, if it isn't the one that is there, and then whatever the mode needs. */
async function play(mode) {
  if (play.busy) return; play.busy = true; try { snd.wake(); wide(); pace.rest(); if (built !== opts.room) { stop(); idleShow = false; try { await change(opts.room); } catch (e) { trouble(e); opts.room = built; home(); return; } } else if (untried()) { stop(); idleShow = false; load.begin(PLACE_NAMES[built]); try { await gauge(); } catch (e) { trouble(e); } finally { load.done(); } } if (mode === 'zombies') await rise(); else start(mode); } finally { play.busy = false; }
}
const HEADS = { zombies: 'Zombies', run: 'Timed run', free: 'Free practice' }, choose = mode => askKit(HEADS[mode], 'Start', () => play(mode));

/* ---------- the armoury ---------- */
let depot = null; const keep = id => { opts.load = { ...opts.load, [GUNS[id].side ? 'side' : 'main']: id }; save(); }, openBench = () => { const from = document.body.dataset.screen; panel(false); stop(); idleShow = false; depot.open(from); };
/** Notes a kill with the gun in hand, and says so when it earns a finish. */
function tally() { if (game.mode === 'free') return; const n = opts.kills[opts.gun] = (opts.kills[opts.gun] || 0) + 1, f = finishAt(n); if (f) setTimeout(() => { banner(f.name, `New finish for your ${GUNS[opts.gun].name}`, true); snd.play('earned', { gain: .7 }); }, 900); }
/** Choosing a place only marks it. It is fetched and built when a game there starts. */
function rooms() {
  document.querySelectorAll('[data-room]').forEach(b => { b.onclick = () => { opts.room = b.dataset.room; save(); best(); }; });
}

function panel(open) { $('panel').classList.toggle('open', open); $('panel').inert = !open; if (open && document.pointerLockElement) document.exitPointerLock(); if (open) sums(); }
/** What the current numbers mean in a fight. */
function sums() {
  const p = fit(tune, false, opts.gun), f = fit(tune, true, opts.gun), n = g => ({ ...g, damage: g.damage * g.pellets, far: g.far * g.pellets }), row = (t, q, hp, g = n(q)) => `<tr><td>${t}</td><td>${hitsToKill(g, 10, hp)}</td><td>${hitsToKill(g, 10, hp, 'head')}</td><td>${timeToKill(g, 10, hp).toFixed(2)} s</td></tr>`;
  $('sums').innerHTML = '<tr><th>At 10 m</th><th>Body</th><th>Head</th><th>Time</th></tr>' + row('Full on plain', f, 100) + row('Plain on plain', p, 100) + row('Plain on full', p, 160);
  $('fitName').textContent = GUNS[opts.gun].name; $('fit').setAttribute('aria-pressed', opts.full);
}
const KEYS_OF = Object.fromEntries(Object.values(KNOBS).flatMap(g => Object.entries(g)));
function buildPanel() {
  const wrap = $('knobs');
  for (const [name, set] of Object.entries(KNOBS)) {
    const d = document.createElement('details'); d.innerHTML = `<summary>${name}</summary>`; if (name === 'Aim') d.open = true;
    for (const [k, [def, lo, hi, st, label, unit]] of Object.entries(set)) {
      const l = document.createElement('label'); l.className = 'knob'; l.innerHTML = `<span>${label}</span><output></output><input type="range" min="${lo}" max="${hi}" step="${st}" data-k="${k}">`; const i = l.querySelector('input'), o = l.querySelector('output');
      const put = () => { o.textContent = (+tune[k]).toFixed(st < .1 ? 2 : st < 1 ? 1 : 0) + (unit && unit !== '°' && unit !== '×' ? ' ' : '') + unit; l.classList.toggle('moved', Math.abs(tune[k] - def) > 1e-6); }; l.put = () => { i.value = tune[k]; put(); }; l.put();
      i.addEventListener('input', () => { tune[k] = +i.value; put(); gun = fit(tuned(), fitted(), opts.gun); sums(); store.set('popshot-tune', tune); }); l.addEventListener('dblclick', () => { tune[k] = def; l.put(); gun = fit(tuned(), fitted(), opts.gun); sums(); store.set('popshot-tune', tune); }); d.append(l);
    }
    wrap.append(d);
  }
  $('reset').onclick = () => { Object.assign(tune, defaults()); store.set('popshot-tune', tune); document.querySelectorAll('.knob').forEach(l => l.put?.()); gun = fit(tuned(), fitted(), opts.gun); sums(); };
  $('copy').onclick = async () => { const d = defaults(), out = Object.keys(d).filter(k => Math.abs(d[k] - tune[k]) > 1e-6).map(k => `${KEYS_OF[k][4]}: ${tune[k]} (was ${d[k]})`), s = [out.length ? 'Popshot tuning\n' + out.join('\n') : 'Popshot tuning: nothing changed', '', VERSION, `${Math.round(1000 / frameMs)} fps (slowest in twenty ${Math.round(pace.slow())} ms), ${look.full ? 'full look' : look.light ? 'light look' : 'fast look'} in ${PLACE_NAMES[built] || 'no place'}, ${['automatic', 'best', 'fast', 'fastest'][+opts.gfx]}, ${renderer.info.render.calls} draws, ${Math.round(renderer.info.render.triangles / 1000)}k triangles, ${lagMs.length ? Math.round(lagMs.reduce((a, v) => a + v, 0) / lagMs.length) + ' ms' : 'no shots yet'}, sharpness ${scale.toFixed(2)} x ${opts.sharp}, ${input.kind}`, `Script ${cpuMs.toFixed(1)} ms a frame. Tried out: ${Object.entries(opts.gauged).map(([k, g]) => `${PLACE_NAMES[k]} ${g.lost ? 'graphics lost' : `${g.full ? `full ${g.full} ms` : 'full not tried'}${g.fast ? `, fast ${g.fast} ms` : ''}${g.light ? `, light ${g.light} ms` : ''}`}`).join('; ') || 'not yet'}`, `${canvas.width}x${canvas.height} on ${innerWidth}x${innerHeight} at ${devicePixelRatio}`, navigator.userAgent, `Problems: ${troubles}${lastTrouble ? ' ' + lastTrouble : ''}${snd.play.error ? ' Sound: ' + snd.play.error : ''}${stalls ? ` Stalls: ${stalls}` : ''}${store.get('popshot-lost', {}).when ? ' Graphics lost ' + store.get('popshot-lost', {}).when : ''}`].join('\n'); let ok = true; try { await navigator.clipboard.writeText(s); } catch (e) { ok = false; } $('copy').textContent = ok ? 'Copied' : 'Could not copy'; setTimeout(() => { $('copy').textContent = 'Copy my numbers'; }, 1500); };
}
const FOES = [['Targets', 'They only move from side to side.'], ['Recruits', 'Slow to react. One shoots at a time.'], ['Soldiers', 'They take cover, flank you and share what they see. 25% more points.'], ['Veterans', 'Quick, accurate and together. 50% more points.']];
document.addEventListener('click', e => { const b = e.target.closest?.('[data-foes]'); if (!b) return; opts.foes = +b.dataset.foes; squad.setLevel(opts.foes || 2); save(); syncOpts(); if (game.on && !duel?.live) people.forEach(spawn); });
function syncOpts() { document.querySelectorAll('[data-opt]').forEach(b => { const v = opts[b.dataset.opt]; if (b.type === 'checkbox') b.checked = !!v; else if (b.type === 'range' || b.tagName === 'SELECT') b.value = v; }); placeButtons(opts); document.querySelectorAll('.foes').forEach(b => { b.innerHTML = `<div>${FOES.map(([n], i) => `<button type="button" data-foes="${i}" aria-pressed="${i === +opts.foes}">${n}</button>`).join('')}</div><p>${FOES[+opts.foes][1]}</p>`; }); document.querySelectorAll('.styles').forEach(b => { b.innerHTML = `<div>${STYLES.map(([n], i) => `<button type="button" data-style="${i}" aria-pressed="${i === +opts.style}">${n}</button>`).join('')}</div><p>${STYLES[+opts.style][1]}</p>`; b.querySelectorAll('button').forEach(q => { q.onclick = () => { opts.style = +q.dataset.style; syncOpts(); save(); }; }); }); }
/** How touch works: who aims, and who fires. */
const STYLES = [['Easy', 'Look at someone. The gun aims and fires by itself.'], ['One button', 'Hold Fire: the sights come up, then it shoots.'], ['Manual', 'You press Aim and Fire yourself.']];
function wire() {
  document.querySelectorAll('[data-opt]').forEach(b => b.addEventListener(b.type === 'range' ? 'input' : 'change', async () => {
    const k = b.dataset.opt; opts[k] = b.type === 'checkbox' ? b.checked : +b.value; if (k === 'soft') fx.soft = opts.soft; if (k === 'full') refit(opts.full); if (k === 'tough') people.forEach(q => { if (!q.dead) q.hp = opts.tough ? 160 : 100; });
    if (k === 'gyro') { if (opts.gyro && !await input.askGyro()) { opts.gyro = false; b.checked = false; } input.gyro = opts.gyro; } if (k === 'volume') { snd.wake(); snd.setVolume(opts.volume); } if (k === 'sharp') size(); if (k === 'gfx') { if (!+opts.gfx) { opts.slow = 0; opts.gauged = {}; scale = opts.scale = 1; } relook(); } if (k === 'mirror') enter(built).catch(trouble); if (k === 'toggleAim') input.touchAim = input.mouseAim = false; syncOpts(); save();
  }));
  const showLayout = editor(opts, save, () => { show(layoutFrom); if (layoutFrom === 'home') idleShow = true; }); let layoutFrom = 'home'; $('openLayout').onclick = () => { layoutFrom = document.body.dataset.screen; panel(false); if (layoutFrom === 'play') { stop(); layoutFrom = 'pause'; } document.body.dataset.input = 'touch'; show('layout'); showLayout(); };
  document.querySelectorAll('.toBench').forEach(b => { b.onclick = openBench; }); $('duel').onclick = () => { snd.wake(); duel.pair(); }; $('streakKey').onclick = () => input.tap('streak'); for (const m of ['free', 'run', 'zombies']) $(m).onclick = () => choose(m); $('endKit').onclick = () => askKit(HEADS[game.mode], 'Start', () => play(game.mode), 'end');
  $('swapKit').onclick = () => duel.live ? askKit('Loadout for your next life', 'Done', () => $('resume').click(), 'pause') : askKit('Change loadout', 'Back to it', () => { rearm(); $('resume').click(); }, 'pause'); $('takeGun').onclick = () => input.tap('use'); $('again').onclick = () => play(game.mode); $('resume').onclick = () => { snd.wake(); show('play'); if (duel.live && !duel.on) return; go(); }; $('reload').onclick = () => location.reload(); $('restart').onclick = () => start(game.mode);
  document.querySelectorAll('.toHome').forEach(b => { b.onclick = home; }); $('menuBtn').onclick = openMenu; $('tuneBtn').onclick = () => panel(!$('panel').classList.contains('open')); $('closePanel').onclick = () => { panel(false); if (document.body.dataset.screen === 'play' && input.kind === 'mouse') input.lock(); }; document.querySelectorAll('.toPanel').forEach(b => { b.onclick = () => panel(true); }); $('fit').onclick = nextGun; $('ammoBox').onclick = () => input.tap('reload');
  input.onUnlock = () => { if (!$('panel').classList.contains('open')) openMenu(); }; input.onKind = k => { document.body.dataset.input = k; }; document.body.dataset.input = input.kind = matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse';
  addEventListener('keydown', e => { if (e.code === 'Escape' && document.body.dataset.screen === 'shop') { zed.closeShop(); return; } if (e.code === 'Escape') { if ($('panel').classList.contains('open')) panel(false); else if (document.body.dataset.screen === 'play' && !document.pointerLockElement) openMenu(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (!paused && !duel.live) openMenu(); snd.hush(); } });
  window.pfBack = { deep: () => passed() && ($('panel').classList.contains('open') || document.body.dataset.screen !== 'home'), go: () => { if ($('panel').classList.contains('open')) panel(false); else if (depot.on) depot.back(); else if (document.body.dataset.screen === 'pause' && duel.live) $('resume').click(); else if (document.body.dataset.screen === 'kit') $('kitBack').click(); else if (document.body.dataset.screen === 'layout') $('layoutDone').click(); else if (document.body.dataset.screen === 'shop') zed.closeShop(); else if (document.body.dataset.screen === 'play') openMenu(); else home(); } };
  // The menus work from a controller too: A presses, up and down move, Start carries on.
  let was = []; setInterval(() => { if (!paused || !passed()) return; const p = [...(navigator.getGamepads?.() || [])].find(q => q?.connected); if (!p) return; const n = p.buttons.map(b => b.pressed), hit = i => n[i] && !was[i]; const box = $(document.body.dataset.screen), list = box ? [...box.querySelectorAll('button')].filter(b => b.offsetParent) : [], i = list.indexOf(document.activeElement);
    if (n.some(Boolean)) input.use('pad'); if (hit(13) || hit(15)) list[(i + 1) % list.length]?.focus(); if (hit(12) || hit(14)) list[(i - 1 + list.length) % list.length]?.focus(); if (hit(0)) (list[i] || list[0])?.click(); if (hit(1) && document.body.dataset.screen === 'shop') zed.closeShop(); if (hit(9) && document.body.dataset.screen === 'pause') $('resume').click(); was = n; }, 60);
}

let stalls = 0;
/**
 * The phone can take the graphics away when it runs short of memory, or just because the game was out of sight. The game itself is untouched by that,
 * so it waits, has everything sent to the graphics chip again, and goes on from the same moment. Only if they stay away is there a button to start over.
 */
const back = { to: '', since: 0, seen: 0, note(t) { store.set('popshot-lost', { when: back.what + t }); } };
canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault(); const away = document.hidden || performance.now() - shown < 4000, play = !away && document.body.dataset.screen === 'play'; gone = true; back.since = performance.now(); back.seen = 0;
  back.what = `${new Date().toISOString().slice(0, 16)}, ${away ? 'while out of sight' : play ? 'in play' : 'in a menu'}, ${game.kills} kills`; back.note(', not back yet');
  // Taken while the game was out of sight says nothing about the phone. Taken in the middle of a game, it was asked for too much.
  if (play) { scale = opts.scale = Math.min(scale, Math.max(look.light ? .5 : .7, Math.round((scale - .15) * 20) / 20)); if (look.full) opts.slow = 1; opts.gauged[built] = { v: 1, lost: true }; settle(); }
  openMenu(); if (!$('loading').hidden || document.body.dataset.screen === 'lost') return; back.to = document.body.dataset.screen; $('reload').hidden = true; show('lost');
});
canvas.addEventListener('webglcontextrestored', async () => {
  const mine = back.since, rest = ms => new Promise(r => setTimeout(r, ms));
  while (!$('loading').hidden || document.hidden) await rest(100); if (mine !== back.since) return;
  if (document.body.dataset.screen !== 'lost') { openMenu(); back.to = document.body.dataset.screen; show('lost'); }
  try {
    // What was painted on the graphics chip itself is gone for good and has to be painted again. The rest is sent again by itself.
    const at = dim.at, k = scene.environmentIntensity, d = dusk, e = renderer.toneMappingExposure; env.dispose(); env = environment(); renderer.setClearColor(new T.Color(.012, .018, .026), 1); casts.drop(); key.shadow.map?.dispose(); key.shadow.map = null; key.shadow.needsUpdate = true; look.free();
    dusk = 1; dim(1); surroundings(); dusk = d; dim.at = at; await relook(); scene.environmentIntensity = k; renderer.toneMappingExposure = e; if (mine !== back.since) return;
    gone = false; if (!idleShow && !depot.on) draw(); back.note(`, back after ${((performance.now() - mine) / 1000).toFixed(1)} s`);
  } catch (e) { gone = false; trouble(e); }
  pace.ms = []; prev = performance.now(); if (document.body.dataset.screen === 'lost') show(back.to || 'home');
});
setInterval(() => { if (gone && !document.hidden && ++back.seen === 7) { $('reload').hidden = false; if (!$('loading').hidden) show('lost'); } }, 1000);
let shown = 0; document.addEventListener('visibilitychange', () => { if (!document.hidden) shown = performance.now(); });
// If frames stop arriving while playing, note it and ask for another.
setInterval(() => { if (!paused && !document.hidden && performance.now() - lastFrame > 2500) { stalls++; lastFrame = performance.now(); requestAnimationFrame(frame); } }, 1000);
const KEY_AT = [-.7, 1.3, .55], COOL_AT = [1.4, .4, -.4];
const carries = {}, carry = (id, kit) => carries[id + SLOTS.map(k => +!!kit[k]).join('')] ||= carried(DEFS[id], kit);
const PLACE_NAMES = { arcade: 'Penny arcade', desert: 'Saffron Yard', range: 'Test room' };
/** Moves to the other place, with the loading screen up while it is built. */
async function change(name) { load.begin(PLACE_NAMES[name]); try { await enter(name, load.bar); await load.bar('Warming up the lamps', .7); await look.warm([[scene, camera]]); draw(); await gauge(); } finally { load.done(); } }
async function boot() {
  if (!PLACE_NAMES[opts.room]) opts.room = 'arcade'; load.begin(PLACE_NAMES[opts.room]); await load.bar('Unpacking', .04);
  await document.fonts?.load('600 40px "Barlow Condensed"').catch(() => {});
  await enter(opts.room, load.bar); opts.gun = opts.load.main; await load.bar(`Oiling the ${GUNS[opts.gun].name}`, .4); arms(opts.gun);
  blades = makeBlades({ scene: gunScene, me, arm, fwd, eye: eyeV, people: () => people, clear, trace, wound, sound: (n, o) => snd.play(n, o), rumble: (...a) => input.rumble(...a), start: () => { endReload(); arm.cyc = null; input.touchAim = input.mouseAim = false; if (duel.live) duel.swung(); else if (smart()) squad.noise(me.p.x, me.p.y, me.p.z, 4); },
    nudge: (q, d, far) => { if (duel.live) return; const a = V(q.p.x, q.p.y + .5, q.p.z), b = a.clone().addScaledVector(d, far + .35); if (clear(a, b)) { q.p.x += d.x * far; q.p.z += d.z * far; } }, smash });
  blades.take(opts.load.blade);
  key.position.set(...KEY_AT); key.target.position.set(.05, -.1, -.3); key.castShadow = true; key.shadow.mapSize.setScalar(SMALL ? 512 : 1024); Object.assign(key.shadow.camera, { left: -.55, right: .55, top: .55, bottom: -.55, near: .2, far: 3 }); key.shadow.bias = -.0006; key.shadow.normalBias = .003; key.shadow.radius = 2.5;
  const cool = new T.DirectionalLight(0x86b4ff, .75); cool.position.set(...COOL_AT); gunScene.add(key, key.target, cool);
  await load.bar('Waking the locals', .56); feet = footing(scene); fx = new Effects(scene, gunScene, p => snd.play('casing', { at: p.toArray(), gain: .5, echo: .1 })); fx.soft = opts.soft; gunScene.add(fx.flash);
  await Person.load('./people.bin'); const wg = worldGun(); people = [0, 1, 2, 3, 4].map(i => { const q = new Person(scene, wg, model.metal); q.lane = i; q.onLand = w => snd.play('fall', { at: w.p.toArray(), gain: .9, echo: .15 }); spawn(q); return q; });
  crowd = people; rival = new Person(scene, wg, model.metal); rival.root.visible = rival.blob.visible = false; rival.onLand = crowd[0].onLand; people.concat(rival).forEach(q => q.shades(look.full)); fx.bright(look.full ? 3.2 : 1);
  await load.bar('Winding up the gull', .7);
  streaks = makeStreaks({ shake: (p, k) => p ? rumble(p, k) : jolt(k), soft: () => opts.soft, scene, me, hall: () => HALL, blocks: () => BLOCKS, people: () => people, clear, sound: (n, o) => snd.play(n, o), banner, dim, strike, drown: theirs => { die(); if (duel.live) duel.drowned(theirs); else banner('The tide took you', 'Get onto something next time'); }, boosted: () => { refit(opts.full); me.hp = 160; }, shootBack: () => (+opts.foes || opts.shootBack) && !duel.live, duel: () => duel?.live, used: (id, x, z) => { if (duel.live) duel.used(id, x, z); }, took: () => { if (duel.live) duel.took(); }, puff: p => fx.wall(p.clone().setY(.03), V(0, 1, 0), 'wood', .5), sparks: p => { for (let i = 0; i < 3; i++) fx.wall(p, V(R(-1, 1), R(-.2, 1), R(-1, 1)).normalize(), 'metal', 0); } });
  zed = makeZombies({ scene, camera, me, arm, game, opts, fwd, hurt, wound, pop, banner, show, stop, go, arms, rearm, maxHp, gun: () => gun, fx: () => fx, streaks: () => streaks, probes: () => probes, map: () => squad.map, full: () => look.full, sky: () => !!SKY, sound: (n, o) => snd.play(n, o), fitOf: id => fit(tuned(), full() || streaks?.boost || picks.found.has(id) ? ALL : opts.kit[id] || {}, id), dusk: v => { dusk = v; dim(1); } });
  picks = makePickups({ scene, me, arm, game, opts, maxHp, arms, trade, rearm, pop, banner, zed: () => zed, map: () => squad.map, metal: () => model.metal, carry: id => carry(id, ALL), ammo: ask => zed.on() ? zed.ammo(ask) : 0, net: () => duel, sound: (n, o) => snd.play(n, o) });
  depot = makeArmoury({ opts, tune, scene: gunScene, cam: gunCam, renderer, snd, save, show, arms, model: () => model, fx: () => fx, fitted, size: () => [W, H], lights: () => ({ key, cool, low: fx.gunLight }), refresh: () => { gun = fit(tuned(), fitted(), opts.gun); arm.ammo = gun.mag; sums(); }, tryOut: async () => { const id = opts.gun; keep(id); await play('free'); if (opts.gun !== id) nextGun(); },
    left: to => { keep(opts.gun); gun = fit(tuned(), fitted(), opts.gun); fx.gunLight.intensity = 0; key.position.set(...KEY_AT); cool.position.set(...COOL_AT); cool.intensity = .75; if (to) { idleShow = true; show(to); best(); if (to === 'lobby') duel.back(); } } });
  duel = makeDuel({ opts, me, arm, rival, places: PLACE_NAMES, show, home, banner, trace, clear, credit, hurt, armoury: openBench, rearm, askKit, closeArmoury: () => depot.close(true), begin: beginDuel, picks: () => picks, breaks: () => breaks, stopPlay: () => { game.on = false; picks.end(); stop(); streaks.reset(); refit(opts.full, true); cast(crowd); idleShow = true; }, arms, at: () => document.body.dataset.screen, hall: () => HALL, blocks: () => BLOCKS, startAt: () => START, probes: () => probes, fx: () => fx, streaks: () => streaks, eye: () => eyeV, play: (n, o) => snd.play(n, o),
    wake: () => { snd.wake(); snd.setVolume(opts.volume); wide(); }, ready: () => { if (document.body.dataset.screen === 'play') go(); }, place: async name => { stop(); idleShow = false; opts.room = name; save(); if (built !== name) await change(name); breaks.mend(); },
    reborn: (x, z) => { respawn(); me.p.set(x, 0, z); if (gun.id) { gun = fit(tuned(), fitted(), opts.gun); model.dress(fitted()); arm.ammo = gun.mag; me.hp = maxHp(); } }, hold: (q, id, kit, paint) => { q.hold(q.gun, carry(id, kit)); q.paint.value = paint; snd.voice(id); snd.voice(opts.gun); } });
  buildPanel(); rooms(); wire(); syncOpts(); refit(opts.full); best(); addEventListener('resize', size); size();
  // Compile everything now, so the first shot doesn't stutter.
  await load.bar('Laying out the guns', .78); Object.keys(GUNS).forEach(id => carry(id, ALL)); await load.bar('Warming up the lamps', .8);
  fx.flash.visible = fx.far.visible = true; fx.light.intensity = fx.gunLight.intensity = 1; for (const k in model.v) model.v[k].forEach(m => { m.visible = true; }); model.hold.visible = model.item.visible = true; streaks.warm(true); depot.warm(true); picks.warm(true); blades.warm(true); breaks.warm(true); await look.warm([[scene, camera], [gunScene, gunCam]]); await load.bar('Loading the first magazine', .93); draw(); streaks.warm(false); depot.warm(false); picks.warm(false); blades.warm(false); breaks.warm(false); model.dress(fitted()); model.hold.visible = model.item.visible = false; fx.flash.visible = fx.far.visible = false; fx.light.intensity = fx.gunLight.intensity = 0;
  document.body.classList.add('ready'); requestAnimationFrame(frame); load.done(); if (duel.net.invited) { duel.pair(); duel.net.accept(); }
}
/** For sources/popshot/pictures.mjs: each part and gun on a clear background, and the loading picture. */
async function pictures() {
  const ids = Object.keys(GUNS), out = {}, make = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, was = [opts.gun, opts.paint]; stop(); studio(); renderer.setRenderTarget(null); idleShow = false; opts.paint = {}; renderer.setPixelRatio(1);
  const { key, cool, low } = depot.lights();
  /** Seen against black and then white, so what lets light through can be worked out. */
  const shot = (w, h, box, yaw = -1.571, pitch = 0, fill = .92) => {
    renderer.setSize(w * 2, h * 2, false); key.position.set(-1.2, 1.4, -.3); key.intensity = 6; cool.position.set(1.2, 1, .4); cool.intensity = 5; low.intensity = 0; gunScene.environmentIntensity = 1.7; fx.flash.visible = false; const d = 6, c = V(0, (box[2] + box[3]) / 2, (box[0] + box[1]) / 2), L = box[1] - box[0], H2 = Math.max(box[3] - box[2], L * h / w) / fill; gunCam.position.set(Math.sin(yaw) * Math.cos(pitch) * d, Math.sin(pitch) * d, Math.cos(yaw) * Math.cos(pitch) * d).add(c); gunCam.lookAt(c); gunCam.fov = 2 * Math.atan(H2 / 2 / d) * 180 / Math.PI; gunCam.aspect = w / h; gunCam.updateProjectionMatrix();
    const [a, b] = [0, 0xffffff].map(q => { renderer.setClearColor(q, 1); renderer.clear(); renderer.render(gunScene, gunCam); const k = make(w * 2, h * 2), x = k.getContext('2d'); x.drawImage(canvas, 0, 0); return x.getImageData(0, 0, w * 2, h * 2); });
    for (let i = 0; i < a.data.length; i += 4) { const al = 255 - Math.max(0, b.data[i + 1] - a.data[i + 1]); for (let j = 0; j < 3; j++) a.data[i + j] = al ? Math.min(255, a.data[i + j] * 255 / al) : 0; a.data[i + 3] = al; } const k = make(w * 2, h * 2); k.getContext('2d').putImageData(a, 0, 0); return k;
  };
  const boxOf = l => { const o = [9, -9, 9, -9]; l.forEach(m => { m.geometry.computeBoundingBox(); const q = m.geometry.boundingBox; o[0] = Math.min(o[0], q.min.z + m.position.z); o[1] = Math.max(o[1], q.max.z + m.position.z); o[2] = Math.min(o[2], q.min.y + m.position.y); o[3] = Math.max(o[3], q.max.y + m.position.y); }); return o; };
  const bare = () => { model.root.position.set(0, 0, 0); model.root.rotation.set(0, 0, 0); model.root.visible = true; model.mag.position.set(0, 0, 0); model.mag.rotation.set(0, 0, 0); model.mag.visible = true; model.hold.visible = model.left.visible = model.right.visible = model.item.visible = model.beam.visible = false; model.dot.material.opacity = 0; };
  const parts = make(SLOTS.length * 200, ids.length * 120), all = make(480, (ids.length + Object.keys(BLADES).length) * 156), px = parts.getContext('2d'), gx = all.getContext('2d'); px.imageSmoothingQuality = gx.imageSmoothingQuality = 'high';
  ids.forEach((id, r) => {
    // A pistol is shown as it is carried, without the wire stock and the long magazine.
    arms(id); if (model.D.cup) { model.dress({ sight: true, grip: true, laser: true }); bare(); gx.drawImage(shot(480, 156, boxOf([...model.gun.children.filter(o => o.isMesh && o.visible && !o.material.transparent), ...model.v.bolt.slice(0, 1)])), 0, r * 156, 480, 156); }
    model.dress(ALL); bare(); const seen = []; model.gun.traverse(o => { if (o.isMesh && o.visible && !o.material.transparent) seen.push(o); }); let list = model.gun.children.filter(o => o.isMesh && o.visible && !o.material.transparent); list = list.concat(...Object.entries(model.v).filter(([k]) => k !== 'bolt').map(([, l]) => l.filter(m => m.visible))); if (!model.D.cup) gx.drawImage(shot(480, 156, boxOf([...new Set(list)])), 0, r * 156, 480, 156);
    const kids = []; model.gun.traverse(o => { if (o.isMesh) kids.push([o, o.visible]); });
    SLOTS.forEach((k, c) => { const mine = k === 'grip' && (id === 'k98' || id === 'r870') ? model.v.bolt[1] : model.v[k].at(-1); kids.forEach(([o]) => { let q = o, ok = false; while (q) { if (q === mine) ok = true; q = q.parent; } o.visible = ok; }); const B = boxOf([mine]); if (mine.parent === model.bolt) { B[0] += model.bolt.position.z; B[1] += model.bolt.position.z; B[2] += model.bolt.position.y; B[3] += model.bolt.position.y; } px.drawImage(shot(200, 120, B, id === 'k98' && k === 'grip' ? 1.2 : -1.35, .12, .86), c * 200, r * 120, 200, 120); });
    kids.forEach(([o, v]) => { o.visible = v; });
  });
  // The blades lie on their sides, handle to the left.
  model.root.visible = false; Object.keys(BLADES).forEach((id, r) => { const o = blades.picture(id), hand = o.children[1]; hand.visible = false; o.parent.rotation.set(-Math.PI / 2, 0, 0); if (id !== 'bat') o.parent.rotation.set(-Math.PI / 2, 0, 0); o.parent.updateMatrixWorld(true); const g = o.children[0].geometry.boundingBox || (o.children[0].geometry.computeBoundingBox(), o.children[0].geometry.boundingBox), b = [-g.max.z, -g.min.z, -g.max.y, -g.min.y]; gx.drawImage(shot(480, 156, b, id === 'bat' ? -1.571 : -1.571, id === 'bat' ? 1.1 : 0), 0, (ids.length + r) * 156, 480, 156); hand.visible = true; o.parent.visible = false; }); model.root.visible = true;
  out['parts.webp'] = parts.toDataURL('image/webp', .86); out['guns.webp'] = all.toDataURL('image/webp', .86);
  // The loading picture: the M4A1 up close in the armoury's own light.
  opts.kit = { ...opts.kit, m4: ALL }; opts.gun = 'm4'; arms('m4'); W = 1440; H = 810; renderer.setSize(W, H, false); depot.open('home'); Object.assign(depot.view, { slow: 0, free: true, held: true, vy: 0 }); for (let i = 0; i < 40; i++) depot.draw(.1); Object.assign(depot.view.to, { d: .5, z: -.2, y: .02, sx: -90, sy: 60, yaw: -2.2, pitch: .1 }); Object.assign(depot.view, { yaw: -2.2, pitch: .1, vy: 0 }); for (let i = 0; i < 40; i++) depot.draw(.1); const c = make(W, H); c.getContext('2d').drawImage(canvas, 0, 0); out['loading.webp'] = c.toDataURL('image/webp', .8);
  [opts.gun, opts.paint] = was; return out;
}
if (DEMO) window.__pop = { blow, wound, breaks: () => breaks, play, choose, rearm, nextGun, held, pace, blades: () => blades, blocks2: () => BLOCKS, built: () => built, picks: () => picks, zed: () => zed, rise, get probes() { return probes; }, squad, scene, renderer, pictures, duel: () => duel, rival: () => rival, streakUse: id => { streaks.ready.push({ id, name: id, does: '' }); return streaks.use(); }, info: () => renderer.info.render, troubles: () => [troubles, lastTrouble], me, arm, game, opts, tune, input, people: () => people, step, draw, start, refit, streaks: () => streaks, dim, blocks: () => BLOCKS, arms, has, depot: () => depot, gun: () => gun, hurt, fx: () => fx, camera, model: () => model, squad, enter, openBench, spawn, trace, eyeV, fwd, tick(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) { arm.fresh = false; step(dt); fx.update(dt, arm.fresh); hud(dt); } draw(); }, hold(v) { paused = v; } };
boot().catch(e => { console.error(e); load.failed(); });
