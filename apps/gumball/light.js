// How everything is lit. Two real skies, photographed with all their brightness (HDRI, sources/gumball/skies.mjs), light the materials and show in
// whatever shines; mist lies along the ground and glows towards the sun; and at night the road is wet and mirrors the neon.
// This file changes a few of Three.js's own shader pieces, so it must be loaded before anything is drawn.
import * as T from './vendor/three.js';

// Shared by every material: one change here reaches them all. `shot` is the bright part of the picture before this one, for the wet road.
export const AIR = { airFog: { value: new T.Color('#fff') }, airSpan: { value: new T.Vector2(60, 320) }, airSun: { value: new T.Vector3(1, 0.25, 0) }, airGlow: { value: new T.Color('#000') }, airMist: { value: 0.004 }, airWet: { value: 0 }, airShot: { value: null }, airView: { value: new T.Matrix4() }, airMirror: { value: 0 } };
Object.defineProperty(T.Material.prototype, 'onBeforeCompile', { configurable: true, set(f) { this.ownShader = f; }, get() { return s => { Object.assign(s.uniforms, AIR); this.ownShader?.(s); }; } });
T.Material.prototype.customProgramCacheKey = function () { return String(this.ownShader || ''); };
// A dot whose sums went wrong on some phone's chip (not a number, or endlessly bright) must never reach the finishing pass: the glow would spread it, and the
// wet road would hand it on to the next picture, until the whole screen is black. Such a dot becomes plain dark, on its own, for one picture.
export const SANE = 'vec3 sane(vec3 c){return vec3(c.r>0.?min(c.r,60.):0.,c.g>0.?min(c.g,60.):0.,c.b>0.?min(c.b,60.):0.);}\n';
// Distance fades into the haze, low ground holds a thin mist, and both catch the light when you look towards it. In brightness as it really is, before the
// colours are made film-like (Three.js would do it after).
export const HAZE = `uniform vec3 airFog,airSun,airGlow;uniform vec2 airSpan;uniform float airMist;
vec3 haze(vec3 c,vec3 ray){float d=length(ray);vec3 e=ray/max(d,.001);float h=e.y*d*.15,col=abs(h)<.002?1.:(1.-exp(-h))/h,m=(1.-exp(-airMist*d*min(col,4.)))*.8,f=smoothstep(airSpan.x,airSpan.y,d),s=clamp(dot(e,airSun),.0001,1.);
return mix(c,airFog+airGlow*(s*s*.22+pow(s,9.)*.8),1.-(1.-f)*(1.-m));}\n`;
const K = T.ShaderChunk;
K.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vRay;\n#endif'; K.fog_vertex = '#ifdef USE_FOG\nvRay=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;\n#endif';
K.fog_pars_fragment = '#ifdef USE_FOG\nvarying vec3 vRay;\n' + HAZE + '#endif'; K.fog_fragment = ''; K.common += '\n' + SANE; K.opaque_fragment += '\ngl_FragColor.rgb=sane(gl_FragColor.rgb);\n#ifdef USE_FOG\ngl_FragColor.rgb=haze(gl_FragColor.rgb,vRay);\n#endif\n';

// ---- the two skies
let SKY = null; const E = [new T.Color(), new T.Color()];
export async function loadSkies(url) {
  const b = new Uint8Array(await (await fetch(url)).arrayBuffer()), W = 256, H = 128, n = W * H * 4;
  SKY = [0, 1].map(k => { const t = new T.DataTexture(b.slice(k * n, k * n + n), W, H); t.wrapS = T.RepeatWrapping; t.needsUpdate = true; return t; });
}
// What this place's light looks like from the road: the photograph, tinted for the place, its ground in the colour of the land and, at night, neon all round.
const NEON = ['#ff2e88', '#1fe0ff', '#ffb02f', '#7d5bff'];
export function skyScene(L) {
  const s = new T.Scene(), day = !L.night, own = (c, k = 1) => new T.Color(c).multiplyScalar(k), trash = [], sun = new T.Vector3(...L.sun).normalize();
  const dome = new T.Mesh(new T.SphereGeometry(400, 48, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, toneMapped: false, uniforms: { t: { value: SKY?.[day ? 0 : 1] || null }, has: { value: SKY ? 1 : 0 }, top: { value: own(L.sky[0]) }, low: { value: own(L.sky[1]) }, land: { value: own(L.bounce) }, sun: { value: sun }, glow: { value: own(L.sunC) }, k: { value: day ? 1 : 0 } },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform sampler2D t;uniform vec3 top,low,land,sun,glow;uniform float has,k;vec3 at(vec2 p){vec4 c=texture2D(t,p);return c.rgb*exp2(c.a*255.-128.);}
      void main(){vec3 e=normalize(d);float turn=atan(sun.z,sun.x);vec2 p=vec2((atan(e.z,e.x)-turn)/6.2831853+.5,asin(clamp(e.y,-1.,1.))/3.1415927+.5);vec3 sky=mix(low,top,smoothstep(0.,.7,e.y)),h=has>.5?at(p):vec3(1.);float l=dot(h,vec3(.3,.59,.11));
      vec3 c=mix(h*vec3(1.05,.95,.82),l*sky*1.9,k>.5?.45:.8);if(k<.5)c*=.55;vec3 g=land*(.25+.5*l);c=mix(g,c,smoothstep(-.04,.03,e.y));c+=glow*pow(clamp(dot(e,sun),.0001,1.),60.)*(k>.5?9.:1.2);gl_FragColor=vec4(c,1.);}` })); s.add(dome); trash.push(dome);
  if (!day) for (let i = 0; i < 10; i++) { const m = new T.Mesh(new T.PlaneGeometry(i % 3 ? 26 : 90, i % 3 ? 90 : 16), new T.MeshBasicMaterial({ color: own(NEON[i % 4], 5.5), side: T.DoubleSide, toneMapped: false, fog: false })), a = i / 10 * 6.283 + 0.35; m.position.set(Math.cos(a) * 210, 34 + (i * 37 % 60), Math.sin(a) * 210); m.lookAt(0, 0, 0); s.add(m); trash.push(m); }
  const roof = new T.Mesh(new T.PlaneGeometry(330, day ? 26 : 14), new T.MeshBasicMaterial({ color: own(L.sky[2], day ? 2.2 : 3), side: T.DoubleSide, toneMapped: false, fog: false })); roof.position.set(0, 150, 70); roof.lookAt(0, 0, 0); s.add(roof); trash.push(roof);
  return [s, () => { for (const m of trash) { m.geometry.dispose(); m.material.dispose(); } }];
}

// ---- the road and the land close to
// A bumpy surface as a picture of which way it leans, made from any height drawing that joins up at its edges.
export function bumps(size, height, strong = 1) {
  const h = new Float32Array(size * size), px = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) h[y * size + x] = height(x, y, size); const at = (x, y) => h[((y + size) % size) * size + (x + size) % size];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const dx = (at(x - 1, y) - at(x + 1, y)) * strong, dy = (at(x, y - 1) - at(x, y + 1)) * strong, l = Math.hypot(dx, dy, 1), i = (y * size + x) * 4; px[i] = (dx / l * 0.5 + 0.5) * 255; px[i + 1] = (dy / l * 0.5 + 0.5) * 255; px[i + 2] = (1 / l * 0.5 + 0.5) * 255; px[i + 3] = at(x, y) * 255; }
  const t = new T.DataTexture(px, size, size); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const hash = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
// Noise that joins up: `n` cells across.
export const cells = (x, y, size, n, s) => { const u = x / size * n, v = y / size * n, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, f = a * a * (3 - 2 * a), g = b * b * (3 - 2 * b), q = (p, r) => hash(p % n, r % n, s); return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - g) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * g; };
// Tar with stones in it. In the picture's fourth channel, slow hills and dips: that is where the puddles lie.
export const tarBumps = () => { const t = bumps(256, (x, y, s) => cells(x, y, s, 64, 1) * 0.5 + cells(x, y, s, 128, 2) * 0.5, 1.5), d = t.image.data; for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) d[(y * 256 + x) * 4 + 3] = (cells(x, y, 256, 4, 5) * 0.55 + cells(x, y, 256, 9, 6) * 0.3 + cells(x, y, 256, 24, 7) * 0.15) * 255; return t; };
export const dirtBumps = () => bumps(256, (x, y, s) => cells(x, y, s, 8, 1) * 0.5 + cells(x, y, s, 20, 2) * 0.3 + cells(x, y, s, 56, 3) * 0.2, 5);
// Tar that is matt when dry; wet at night, with puddles that mirror the sky, and long smears of whatever glows ahead.
export function wetRoad(m, tar) {
  m.normalMap = tar; m.normalScale = new T.Vector2(0.55, 0.55); m.customProgramCacheKey = () => 'road';
  m.onBeforeCompile = s => { s.uniforms.tar = { value: tar }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tar,airShot;uniform mat4 airView;uniform float airWet,airMirror;float puddle;')
    .replace('#include <map_fragment>', '#include <map_fragment>\nvec2 rm=vMapUv*vec2(15.6,20.);puddle=smoothstep(.5,.6,texture2D(tar,rm*vec2(.031,.025)).a)*airWet;diffuseColor.rgb*=mix(1.,.5,airWet)*mix(1.,.6,puddle);')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.92,.3,airWet)-.12*texture2D(tar,rm*.11).a,.03,puddle);')
    .replace('#include <normal_fragment_maps>', 'vec2 nu=rm*.62;vec3 mapN=texture2D(tar,nu).xyz*2.-1.;mapN.xy*=normalScale*(1.-puddle*.96)*(1.-smoothstep(12.,55.,length(vRay)))*mix(1.,.45,airWet);normal=normalize(tbn*mapN);')
    .replace('#include <opaque_fragment>', `if(airMirror>.01&&airWet>.01){vec3 p=-vViewPosition,e=normalize(p),r=reflect(e,normalize(mix(nonPerturbedNormal,normal,.35)));vec3 g=vec3(0.);float jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));for(int i=0;i<7;i++){float d=1.4*pow(1.9,float(i)+jit);vec4 q=airView*vec4(p+r*d,1.);vec2 o=q.xy/max(q.w,.01)*.5+.5;float in2=step(0.,q.w)*smoothstep(0.,.06,o.x)*smoothstep(1.,.94,o.x)*smoothstep(1.,.92,o.y);g=max(g,sane(texture2D(airShot,clamp(o,0.,1.)).rgb)*in2);}
      float fr=.22+.78*pow(clamp(1.-dot(-e,normal),.0001,1.),4.);outgoingLight+=g*fr*airWet*airMirror*mix(.55,1.25,puddle);}\n#include <opaque_fragment>`); };
  return m;
}

// ---- cars and trucks
// The parts of a model only carry a colour, so what a part is made of is read from that: paint, dark glass, bright metal, rubber, or plastic.
export const SURFACE = `float hi=max(vColor.r,max(vColor.g,vColor.b)),lo=min(vColor.r,min(vColor.g,vColor.b)),grey=1.-smoothstep(.1,.22,(hi-lo)/max(hi,.001)),pt=step(.5,vMask);
float glassy=(1.-pt)*(1.-step(.045,hi))*step(1.6,vColor.b/max(vColor.r,.0001)),steel=(1.-pt)*grey*smoothstep(.16,.26,hi)*(1.-step(.9,hi)),tyre=(1.-pt)*(1.-glassy)*grey*(1.-smoothstep(.03,.06,hi));`;
const PAINT = { rough: 'mix(mix(mix(mix(roughness,.2,pt),.04,glassy),.2,steel),.82,tyre)', metal: 'mix(mix(metalness*(1.-tyre),.25,pt),.95,steel)' };
// `mask` marks the parts that take the colour of each one. Low down it is darker and dustier, as real trucks are.
export const painted = m => { m.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float mask;varying float vMask;varying vec2 vLow;').replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb=color.rgb*mix(vec3(1.),instanceColor.rgb,mask);vMask=mask;vLow=vec2(position.y,normal.y);');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vMask;varying vec2 vLow;').replace('#include <color_fragment>', `${SURFACE}\n#include <color_fragment>\nfloat shade=mix(.42,1.,smoothstep(.05,1.1,vLow.x))*mix(1.,.55,smoothstep(.2,.9,-vLow.y));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.16,.13),(1.-smoothstep(.2,1.25,vLow.x))*.3*(1.-glassy))*shade;`)
    .replace('#include <roughnessmap_fragment>', `float roughnessFactor=${PAINT.rough};`).replace('#include <metalnessmap_fragment>', `float metalnessFactor=${PAINT.metal};`); };
  m.customProgramCacheKey = () => 'painted'; return m; };
// The same for things that come in one colour only.
export const made = m => { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vLow;').replace('#include <color_vertex>', '#include <color_vertex>\nvLow=vec2(position.y,normal.y);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vLow;').replace('#include <color_fragment>', `${SURFACE.replace('step(.5,vMask)', '0.')}\n#include <color_fragment>\ndiffuseColor.rgb*=mix(1.,.6,smoothstep(.2,.9,-vLow.y));`).replace('#include <roughnessmap_fragment>', `float roughnessFactor=${PAINT.rough};`).replace('#include <metalnessmap_fragment>', `float metalnessFactor=${PAINT.metal};`); }; m.customProgramCacheKey = () => 'made'; return m; };
