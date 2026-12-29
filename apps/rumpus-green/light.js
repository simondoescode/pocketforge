// How everything is lit. Each place has a sky or a room of its own, photographed with all its brightness (HDRI, sources/rumpus-green/skies.mjs), that lights
// the course and shows in whatever shines. The colours are made film-like (ACES) as each thing is drawn, and the glow is painted round the lamps themselves.
// There is no pass over the finished picture, so one bad dot can never spread, and nothing is read back from the picture before.
// The lamps, the neon edges and the soft dark where things meet never move during a hole, so they are worked out once, see bake().
// This file changes a few of Three.js's own shader pieces, so it must be loaded before anything is drawn. LITE marks the plain materials: they look things up less often.
import * as T from './vendor/three.js';

// Shared by every material: one change here reaches them all. airBake: a map of the course from above, with the lamps in red, the neon in green, the dark round
// things in blue, and the dark on the ground in alpha, full under the lanes, where no mist may come. airMap: where on the course it lies. airDamp: how wet the lanes are. airMist: [how much, height it starts].
const V3 = c => ({ value: new T.Color(c) });
export const AIR = { airFog: V3('#fff'), airBake: { value: null }, airMap: { value: new T.Vector4(0, 0, 1, 1) }, airLamp: V3('#000'), airNeon: V3('#000'), airGrain: { value: null }, airFinish: { value: new T.Vector4(0.4, 0, 0, 0.3) }, airDamp: { value: 0 }, airMist: { value: new T.Vector2(0, 0) }, airTime: { value: 0 }, airSpark: { value: 0 }, airFuzz: V3('#000') };
Object.defineProperty(T.Material.prototype, 'onBeforeCompile', { configurable: true, set(f) { this.own = f; }, get() { return s => { Object.assign(s.uniforms, AIR); if (!s.fragmentShader.includes('#include <roughnessmap_fragment>')) s.fragmentShader = '#define LITE\n' + s.fragmentShader; this.own?.(s); }; } });
T.Material.prototype.customProgramCacheKey = function () { return String(this.own || ''); };
const K = T.ShaderChunk, PARS = `uniform sampler2D airBake,airGrain;uniform vec4 airMap,airFinish;uniform vec3 airFog,airLamp,airNeon,airFuzz;uniform vec2 airMist;uniform float airDamp,airTime,airSpark;
vec4 baked(vec2 p){vec4 b=texture2D(airBake,(p-airMap.xy)*airMap.zw);return vec4(b.rg*b.rg,b.ba);}
vec3 sane(vec3 c){return vec3(c.r>0.?min(c.r,40.):0.,c.g>0.?min(c.g,40.):0.,c.b>0.?min(c.b,40.):0.);}\n`;
K.fog_pars_vertex = '#ifdef USE_FOG\nvarying float vFogDepth;varying vec3 vWorld;\n#endif';
K.fog_vertex = '#ifdef USE_FOG\nvFogDepth=-mvPosition.z;vWorld=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz+cameraPosition;\n#endif';
K.fog_pars_fragment = '#ifdef USE_FOG\nuniform float fogNear,fogFar;varying float vFogDepth;varying vec3 vWorld;\n' + PARS + '#endif'; K.fog_fragment = '';
// The fog and the drifting mist go on before the colours are made film-like. Whatever comes out must be a number and not too bright.
K.opaque_fragment += `
#ifdef USE_FOG
#ifndef LANE
if(airMist.x>.001){vec4 q=baked(vWorld.xz);float m=texture2D(airGrain,vWorld.xz*.021+vec2(airTime*.004,airTime*.0023)).b;
#ifndef LITE
m=m*.65+texture2D(airGrain,vWorld.xz*.047-vec2(airTime*.006,0.)).b*.35;
#endif
gl_FragColor.rgb=mix(gl_FragColor.rgb,airFog+airLamp*q.r*.35,airMist.x*(1.-smoothstep(.3,.8,q.a))*smoothstep(.28,.6,m)*(1.-smoothstep(airMist.y-.2,airMist.y+2.2,vWorld.y)));}
#endif
gl_FragColor.rgb=mix(sane(gl_FragColor.rgb),airFog,smoothstep(fogNear,fogFar,vFogDepth));
#endif
`;
// Light from the lamps and the neon, and the dark where things meet.
K.lights_fragment_end += `
#ifdef USE_FOG
#ifdef LANE
#define SPILL .55
#else
#define SPILL .13
#endif
{vec4 b=baked(vWorld.xz);reflectedLight.indirectDiffuse+=diffuseColor.rgb*(airLamp*b.r+airNeon*b.g*SPILL);
#ifdef GROUND
float dark=1.-GROUND*.72;reflectedLight.indirectDiffuse*=dark;reflectedLight.indirectSpecular*=dark;reflectedLight.directDiffuse*=mix(1.,dark,.55);
#endif
}
#endif
`;
// Film-like colour, a little richer than ACES by itself, so the toys keep their bright paint.
K.tonemapping_pars_fragment = K.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', 'vec3 CustomToneMapping(vec3 c){c=ACESFilmicToneMapping(c);float l=dot(c,vec3(.3,.59,.11));return clamp(mix(vec3(l),c,1.13),0.,1.);}');

// ---- what things are made of. Nearly everything is one mesh with a colour on every corner, and beside it how that part is finished: gloss, metal, matt, glow.
const STEEL = [0.72, 0.9, 0, 0], GOLD = [0.8, 0.9, 0, 0], ENAMEL = [0.85, 0, 0, 0], MADE = {};
for (const [f, list] of [[STEEL, 'b9c0d8 8d95b5 cfd4ea dfe6f2 dfe6ee b9c4d2 8f9bb5 a9aec6 9a9eb8 aab4d8 aab6c6 8794ad 6f7c96 b9bdd3'], [[0.6, 0.75, 0, 0], '5a6178 3b4468 747a98 7b8394'], [GOLD, 'ffcf5a d9a441 ffc21a ffcf4f'], [ENAMEL, 'e8ecf5 eef1fa e6e9f5 eef3ff f1f4ff'],
  [[0.3, 0, 0, 1], 'ffe98a ffe7a0 7fe9ff 8ff0ff a9f5ff'], [[0.3, 0, 0, 0.6], 'ffb52e ff5c2e 8dff6a 7be04a']]) for (const c of list.split(' ')) MADE['#' + c] = f;
const PLAINLY = [0, 0, 0, 0]; export const finishOf = c => MADE[c] || PLAINLY;
let rich = true; export const isRich = () => rich;
// Every material has a real one, lit by the sky all round, and a plain one for weak tablets.
const pair = (a, b) => { a.twin = b; b.twin = a; a.real = true; return rich ? a : b; };
export const suit = root => root.traverse(o => { const m = o.material; if (!m) return; if (m.twin && !!m.real !== rich) { o.material = m.twin; for (const k of ['opacity', 'map']) o.material[k] = m[k]; } else if (m.isMeshBasicMaterial) m.toneMapped = false; });
export const setRich = v => { rich = v; };
const put = (s, a, b) => { if (!s.includes(a)) throw new Error('shader piece missing: ' + a); return s.replace(a, b); }, both = (m, f) => { m.onBeforeCompile = f; return m; };
const surf = own => s => {
  s.vertexShader = put(put(s.vertexShader, '#include <common>', '#include <common>\nattribute vec4 surf;varying vec4 vSurf;varying vec3 vSpot;'), '#include <begin_vertex>', '#include <begin_vertex>\nvSurf=surf;vSpot=position;');
  let f = put(put(s.fragmentShader, '#include <common>', '#include <common>\nvarying vec4 vSurf;varying vec3 vSpot;'), '#include <color_fragment>', '#include <color_fragment>\nvec3 made=diffuseColor.rgb;float grain=1.,house=.3;\n#if defined(USE_FOG)&&!defined(LITE)\nhouse=airFinish.x;grain=texture2D(airGrain,vSpot.xz*.31+vSpot.y*vec2(.37,.23)).r;diffuseColor.rgb*=.93+.14*grain;\n#endif');
  if (f.includes('#include <roughnessmap_fragment>')) f = put(put(f, '#include <roughnessmap_fragment>', 'float gloss=vSurf.x>.01?vSurf.x:house*(1.-vSurf.z),roughnessFactor=clamp(mix(.94,.1,gloss)+(grain-.5)*.22,.06,1.);'), '#include <metalnessmap_fragment>', 'float metalnessFactor=vSurf.y;');
  s.fragmentShader = put(f, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_FOG\ntotalEmissiveRadiance+=made*vSurf.w*airFinish.w;\n#endif'); own?.(s);
};
// Paint, plastic, metal: whatever each part says. `o` is for the material, `own` changes the shader further.
export const paint = (o = {}, own, key = '') => { const real = both(new T.MeshStandardMaterial({ vertexColors: true, ...o }), surf(own)), plain = both(new T.MeshLambertMaterial({ vertexColors: true, ...o }), surf(own)); real.customProgramCacheKey = () => 'paint' + key; plain.customProgramCacheKey = () => 'paint0' + key; return pair(real, plain); };
// The characters: lacquered balls with a clear coat.
export const lacquer = () => { const real = both(new T.MeshPhysicalMaterial({ vertexColors: true, clearcoat: 1, clearcoatRoughness: 0.07 }), surf()), plain = both(new T.MeshLambertMaterial({ vertexColors: true }), surf()); real.customProgramCacheKey = () => 'coat'; plain.customProgramCacheKey = () => 'paint0'; return pair(real, plain); };
// One plain colour or picture.
export const stuff = (o, rough = 0.5, metal = 0) => pair(new T.MeshStandardMaterial({ ...o, roughness: rough, metalness: metal }), new T.MeshLambertMaterial(o));

// The lanes. Felt is velvety: its pile lies the other way on every second square and catches the light at the edges. Ice shines. After dark everything is damp and
// the neon edges are mirrored in it: whatever glows a little further away is drawn out towards you. `cut`: leaves a hole for the cup. `loose`: a patch that lies on the lane.
export const lane = (kind, map, cut, loose) => {
  const f = s => {
    if (cut) s.uniforms.cup = { value: cut }; const real = s.fragmentShader.includes('#include <roughnessmap_fragment>');
    let q = put(s.fragmentShader, '#include <common>', '#define LANE\n#define GROUND b.b\n#include <common>\nuniform vec3 cup;float wet=0.,pile=0.;');
    q = put(q, '#include <map_fragment>', `${cut ? 'if(distance(vWorld.xz,cup.xy)<cup.z)discard;' : ''}\n#include <map_fragment>\nvec3 nap=texture2D(airGrain,vWorld.xz*.9).rgb;wet=airDamp*.8;
#ifndef LITE
wet=airDamp*(.55+.45*smoothstep(.42,.6,texture2D(airGrain,vWorld.xz*.052).b));
#endif
${kind === 'felt' ? 'diffuseColor.rgb*=.88+.24*nap.r;pile=1.-wet*.8;' : ''}diffuseColor.rgb*=1.-wet*.3;`);
    if (real) q = put(put(q, '#include <roughnessmap_fragment>', `float roughnessFactor=mix(${kind === 'felt' ? '.96' : kind === 'ice' ? '.13+.2*nap.r' : '.62'},.2+.16*nap.r,wet);`), '#include <normal_fragment_maps>', kind === 'felt'
      ? `vec2 sq=step(.5,fract(vWorld.xz*.25))-.5,lie=vec2(sq.x*sq.y<0.?1.:-1.,.35)*.1*pile+(nap.rg-.5)*.34*pile;normal=normalize(normal+(viewMatrix*vec4(lie.x,0.,lie.y,0.)).xyz);`
      : `normal=normalize(normal+(viewMatrix*vec4((nap.r-.5)*.09,0.,(nap.g-.5)*.09,0.)).xyz);`);
    q = put(q, '#include <opaque_fragment>', `{vec3 e=normalize(cameraPosition-vWorld);float edge=1.-clamp(e.y,0.,1.);${kind === 'felt' ? 'outgoingLight+=airFuzz*diffuseColor.rgb*(.25+edge*edge*2.2)*pile*(.6+.8*nap.r);' : kind === 'ice' ? 'float tw=texture2D(airGrain,vWorld.xz*2.3).g;outgoingLight+=airSpark*smoothstep(.8,.93,tw)*step(.55,fract(tw*37.+dot(e.xz,vec2(9.,7.))))*vec3(.8,.95,1.);' : ''}
      if(wet>.01){vec2 a=-e.xz/max(length(e.xz),.001);float j=nap.g*.22,g=baked(vWorld.xz+a*(.36+j*1.6)).g;
#ifndef LITE
g=g*.5+baked(vWorld.xz+a*(.62+j)).g*.34+baked(vWorld.xz+a*(1.15+j*2.)).g*.24;
#endif
outgoingLight+=airNeon*g*wet*(.22+edge*.8);}}\n#include <opaque_fragment>`);
    s.fragmentShader = q;
  };
  const o = { map, vertexColors: !loose, ...(loose && { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }) }, a = both(new T.MeshStandardMaterial({ ...o, roughness: 1, metalness: 0 }), f), b = both(new T.MeshLambertMaterial(o), f); for (const [m, k] of [[a, 'lane'], [b, 'lane0']]) m.customProgramCacheKey = () => k + kind + (cut ? 1 : 0); return pair(a, b);
};
// The ground beside the lanes, with a sparkle where there is snow.
export const ground = (map, low, cup) => {
  const f = s => { deep(low, cup)(s); s.fragmentShader = put(put(s.fragmentShader, '#include <common>', '#define GROUND b.a\n#include <common>'), '#include <opaque_fragment>', `\n#ifndef LITE\nif(airSpark>.01){vec3 e=normalize(cameraPosition-vWorld);float tw=texture2D(airGrain,vWorld.xz*1.7).g;outgoingLight+=airSpark*smoothstep(.84,.95,tw)*step(.6,fract(tw*41.+dot(e.xz,vec2(11.,8.))));}\n#endif\n#include <opaque_fragment>`); if (s.fragmentShader.includes('#include <roughnessmap_fragment>')) s.fragmentShader = put(s.fragmentShader, '#include <normal_fragment_maps>', 'vec3 nap=texture2D(airGrain,vWorld.xz*.23).rgb;normal=normalize(normal+(viewMatrix*vec4((nap.r-.5)*.5,0.,(nap.g-.5)*.5,0.)).xyz);'); };
  const o = { map, vertexColors: true, side: T.DoubleSide }, a = both(new T.MeshStandardMaterial({ ...o, roughness: 0.92, metalness: 0 }), f), b = both(new T.MeshLambertMaterial(o), f); a.customProgramCacheKey = () => 'ground'; b.customProgramCacheKey = () => 'ground0'; return pair(a, b);
};
// The lower something stands, the more fog there is in front of it. cup: where the ground has to leave room for it.
const deep = (low, cup) => s => { s.uniforms.top = { value: low }; s.uniforms.cup = { value: new T.Vector2(...(cup ? [cup[0], -cup[1]] : [1e6, 0])) }; s.fragmentShader = put(put(s.fragmentShader, '#include <common>', '#include <common>\nuniform float top;uniform vec2 cup;'), '#include <map_fragment>', 'if(distance(vWorld.xz,cup)<.5)discard;\n#include <map_fragment>').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,airFog,smoothstep(.8,7.5,top-vWorld.y)*.96);'); };
export const cliff = low => paint({ side: T.DoubleSide }, deep(low), 'cliff');

// ---- noise that joins up at the edges: fibres in red and green, soft clouds in blue.
function grain() {
  const N = 256, px = new Uint8Array(N * N * 4); let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, net = n => { const g = Float32Array.from({ length: n * n }, rnd); return (x, y) => { const u = x / N * n, v = y / N * n, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, f = a * a * (3 - 2 * a), h = b * b * (3 - 2 * b), q = (p, r) => g[(r % n) * n + p % n]; return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - h) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * h; }; };
  const a = net(128), b = net(64), c = net(128), d = net(6), e = net(13), h = net(29); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; px[i] = (a(x, y) * 0.65 + b(x, y) * 0.35) * 255; px[i + 1] = c(x, y) * 255; px[i + 2] = (d(x, y) * 0.55 + e(x, y) * 0.3 + h(x, y) * 0.15) * 255; px[i + 3] = 255; }
  const t = new T.DataTexture(px, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
AIR.airGrain.value = grain();

// ---- the map of the course from above. lamps: [x, y], edges: [[x, y], [x, y]] with neon along them, dents: [x, y, r] things that stand on a lane, kerbs: the same as
// edges, dark on their outer side. A light colour is squared when it is read, so faint light has enough steps.
const PX = 11, EDGE = 7;
export function bake(C, { lamps, edges, dents, kerbs }) {
  const [x0, y0, x1, y1] = C.box, w = Math.min(1024, Math.ceil((x1 - x0 + 2 * EDGE) * PX)), h = Math.min(1024, Math.ceil((y1 - y0 + 2 * EDGE) * PX)), kx = w / (x1 - x0 + 2 * EDGE), ky = h / (y1 - y0 + 2 * EDGE), X = x => (x - x0 + EDGE) * kx, Y = y => (y - y0 + EDGE) * ky;
  const sheet = draw => { const v = document.createElement('canvas'); v.width = w; v.height = h; const c = v.getContext('2d', { willReadFrequently: true }); c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'lighter'; c.lineCap = c.lineJoin = 'round'; draw(c); return c.getImageData(0, 0, w, h).data; };
  const spot = (c, x, y, r, stops) => { const g = c.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), r * kx); stops.forEach(([k, s]) => g.addColorStop(k, s)); c.fillStyle = g; c.fillRect(X(x) - r * kx, Y(y) - r * ky, 2 * r * kx, 2 * r * ky); };
  const lines = (c, list, wide, style) => { c.lineWidth = wide * kx; c.strokeStyle = style; c.beginPath(); for (const [a, b] of list) { c.moveTo(X(a[0]), Y(a[1])); c.lineTo(X(b[0]), Y(b[1])); } c.stroke(); };
  const A = sheet(c => { for (const [x, y] of lamps) spot(c, x, y, 3.4, [[0, 'rgb(200,0,0)'], [0.25, 'rgb(150,0,0)'], [0.6, 'rgb(56,0,0)'], [1, 'rgb(0,0,0)']]); for (const [wide, k] of [[1.9, 16], [1.35, 22], [0.85, 34], [0.45, 60], [0.16, 90]]) lines(c, edges, wide, `rgb(0,${k},0)`); for (const [x, y, r] of dents) spot(c, x, y, r * 1.7, [[0, 'rgb(0,0,215)'], [0.5, 'rgb(0,0,185)'], [0.62, 'rgb(0,0,110)'], [1, 'rgb(0,0,0)']]); });
  const G = sheet(c => { for (const [wide, k] of [[2.6, 26], [1.9, 34], [1.3, 44], [0.8, 60]]) lines(c, kerbs, wide, `rgb(${k},0,0)`); c.fillStyle = '#f00'; for (const { p } of C.floors) { c.beginPath(); for (const [x, y] of p) c.lineTo(X(x), Y(y)); c.fill(); } });
  const px = new Uint8Array(w * h * 4); for (let i = 0; i < px.length; i += 4) { px[i] = A[i]; px[i + 1] = A[i + 1]; px[i + 2] = A[i + 2]; px[i + 3] = G[i]; }
  AIR.airBake.value?.dispose(); const t = new T.DataTexture(px, w, h); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; AIR.airBake.value = t; AIR.airMap.value.set(x0 - EDGE, -(y0 - EDGE), 1 / (x1 - x0 + 2 * EDGE), -1 / (y1 - y0 + 2 * EDGE));
}

// ---- the light in each place. sun: where the main light comes from, its colour and strength. env: how strong the photograph is, tint: a colour it is pulled towards and
// how far, floor: what the ground throws back. fill: soft light from above and below, for the real materials and for the plain ones. fuzz: light caught in the felt.
// finish: how glossy things are by themselves here, and how much the glowing parts glow. soft: how soft the shadows are.
const MOODS = [
  { sun: [-22, 21, 11], sunC: '#ffe0b2', sunI: 4.2, env: 0.66, tint: ['#9fcdf5', 0.45], floor: '#d8a765', fill: 0.35, plain: 2.3, fuzz: '#ffe2b0', finish: 0.45, glow: 0.25, soft: 3.2, expo: 0.92 },          // golden hour by the sea
  { sun: [-20, 24, 13], sunC: '#ffe0b8', sunI: 3.7, env: 0.72, tint: ['#ffe9d6', 0.4], floor: '#f0b9b0', fill: 0.4, plain: 2.4, fuzz: '#fff0e0', finish: 0.62, glow: 0.3, soft: 4, expo: 0.9 },             // a bakery window in the morning
  { sun: [-25, 14, 9], sunC: '#ffb79c', sunI: 4.6, env: 0.8, tint: ['#7fa2f2', 0.65], floor: '#8fb0ee', fill: 0.45, plain: 2.4, fuzz: '#c9d8ff', finish: 0.4, glow: 0.3, soft: 3, expo: 0.86, spark: 1.5, mist: 0.16 },   // low pink sun, blue shade
  { sun: [-16, 24, -14], sunC: '#a9c2ff', sunI: 2.3, env: 0.75, tint: ['#7f86ea', 0.75], floor: '#4a3a78', fill: 0.5, plain: 2, fuzz: '#a58cff', finish: 0.32, glow: 1.1, soft: 3, expo: 0.98, lamp: ['#ffb45a', 2.6], mist: 0.8 },     // moonlight, lanterns and drifting mist
  { sun: [-24, 19, 10], sunC: '#fff6ea', sunI: 5.4, env: 0.5, tint: ['#b9c4ff', 0.3], floor: '#4c4f78', fill: 0.16, plain: 1.25, fuzz: '#c6b8ff', finish: 0.6, glow: 1.2, soft: 1, expo: 0.88 },                    // one hard sun, black shadows
  { sun: [-20, 21, 12], sunC: '#ffdca2', sunI: 3.9, env: 0.55, tint: ['#d9e8b8', 0.35], floor: '#7a6a3a', fill: 0.4, plain: 2.3, fuzz: '#f4ffc0', finish: 0.3, glow: 0.5, soft: 3.4, expo: 0.9, mist: 0.2 },         // sun through the trees
  { sun: [-19, 20, 12], sunC: '#ffd8a8', sunI: 3.6, env: 0.6, tint: ['#f4e6dc', 0.6], floor: '#c9875a', fill: 0.35, plain: 2.2, fuzz: '#ffe9c4', finish: 0.9, glow: 0.4, soft: 4.5, expo: 0.9 },                     // a bedside lamp and shiny plastic
  { sun: [-22, 19, 10], sunC: '#ffeccb', sunI: 3.3, env: 0.74, tint: ['#c3d6ee', 0.5], floor: '#a9a59c', fill: 0.45, plain: 2.4, fuzz: '#f0ffd8', finish: 0.6, glow: 0.4, soft: 4, expo: 0.92, damp: 0.42 },            // it has just stopped raining
  { sun: [-21, 23, 11], sunC: '#fff2da', sunI: 4.7, env: 0.62, tint: ['#a9d4ff', 0.4], floor: '#8fbf6a', fill: 0.36, plain: 2.3, fuzz: '#ffc4b0', finish: 0.42, glow: 0.3, soft: 2.2, expo: 0.9 },                     // clear mountain air
  { sun: [-15, 26, 10], sunC: '#fff4e6', sunI: 2.9, env: 0.85, tint: ['#f2e6ff', 0.5], floor: '#f0dbe6', fill: 0.5, plain: 2.4, fuzz: '#d8fff8', finish: 0.95, glow: 0.8, soft: 5, expo: 0.9 }                         // skylights and polished marble
];
// After dark: the night photograph everywhere, moonlight, lamps, and neon along the edges in two colours that suit the lane.
const NEON = ['#2fe6ff', '#ff6fb8', '#7fd4ff', '#6dff3f', '#ff4fd0', '#ffb03a', '#5fd0ff', '#ff5a5a', '#ffe27a', '#ff7adf'], DARK = { sun: [-18, 26, 12], sunC: '#9db4ff', sunI: 1.5, env: 0.62, tint: ['#6f86e8', 0.7], floor: '#2a2c58', fill: 0.5, plain: 1.7, fuzz: '#8fa0ff', glow: 1.4, soft: 3, expo: 1.02, lamp: ['#ffc27a', 2.1], neon: 1.9, damp: 1 };
export const moodOf = (n, dark) => dark ? { ...MOODS[n], ...DARK, finish: Math.min(0.9, MOODS[n].finish + 0.15), mist: Math.max(0.24, MOODS[n].mist || 0), spark: (MOODS[n].spark || 0) * 0.4, neonC: NEON[n], sky: 3 } : { ...MOODS[n], sky: n };
export const neonOf = n => NEON[n];

let SKY = null; const W = 128, H = 64;
export async function loadSkies(url) { const b = new Uint8Array(await (await fetch(url)).arrayBuffer()), n = W * H * 4; SKY = Array.from({ length: b.length / n | 0 }, (_, k) => { const t = new T.DataTexture(b.slice(k * n, k * n + n), W, H); t.wrapS = T.RepeatWrapping; t.needsUpdate = true; return t; }); }
// The light all round a place, ready for the materials. Kept until the graphics chip forgets it.
let ready = {}, pm = null; export const forget = () => { ready = {}; pm = null; };
export function envOf(gl, n, dark) {
  const key = n + (dark ? 'd' : '') + (SKY ? '' : '?'); if (ready[key]) return ready[key].texture; const M = moodOf(n, dark), own = (c, k = 1) => new T.Color(c).multiplyScalar(k), s = new T.Scene(), sun = new T.Vector3(...M.sun).normalize(), trash = [];
  const dome = new T.Mesh(new T.SphereGeometry(50, 40, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, toneMapped: false, uniforms: { t: { value: SKY?.[M.sky] || null }, has: { value: SKY ? 1 : 0 }, tint: { value: own(M.tint[0]) }, much: { value: M.tint[1] }, land: { value: own(M.floor) }, sun: { value: sun } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform sampler2D t;uniform vec3 tint,land,sun;uniform float has,much;void main(){vec3 e=normalize(d);vec2 p=vec2((atan(e.z,e.x)-atan(sun.z,sun.x))/6.2831853+.5,asin(clamp(e.y,-1.,1.))/3.1415927+.5);vec4 c=texture2D(t,p);vec3 h=has>.5?c.rgb*exp2(c.a*255.-128.):vec3(1.);h=min(h,vec3(9.));float l=dot(h,vec3(.3,.59,.11));h=mix(h,l*tint*1.35,much);gl_FragColor=vec4(mix(land*(.3+.4*l),h,smoothstep(-.06,.04,e.y)),1.);}` })); s.add(dome); trash.push(dome);
  // Long lamps overhead make streaks on whatever shines. After dark they are neon.
  const bar = (c, k, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: own(c, k), side: T.DoubleSide, toneMapped: false, fog: false })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); trash.push(m); };
  if (dark) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.4; bar(i % 2 ? M.neonC : '#ff4fb0', 5, 14, 3, Math.cos(a) * 30, 14 + i % 3 * 6, Math.sin(a) * 30); } else { bar(M.sunC, n === 4 ? 9 : 12, 20, 4, -10, 26, 22); bar('#ffffff', 5, 3, 14, 26, 20, 10); }
  pm ||= new T.PMREMGenerator(gl); const rt = pm.fromScene(s, 0.012, 0.5, 100, { size: 128 }); for (const m of trash) { m.geometry.dispose(); m.material.dispose(); } if (SKY) ready[key] = rt; return rt.texture;
}
