// Draws the road, the land and everything on it. The road is built in pieces of 40 m, ahead of the car, and thrown away behind it.
// The numbers on the road grow for ever, so everything is drawn relative to an origin that jumps along with the car now and then.
import * as T from './vendor/three.js';
import { AIR, HAZE, skyScene, wetRoad, tarBumps, dirtBumps, painted, made } from './light.js';
import { STEP, HALF, LONG, LAP, PLACES, placeAt, dice } from './road.js';
import { TRICKY } from './tricks.js';
import { Stage } from './stage.js';
import { Traffic } from './traffic.js';
import { Weather } from './weather.js';
import { UP as ADS_UP } from './ads.js';
import { LOOKS, NIGHTS, NEON, lookAt, DRESS, EXTRA, SEA, land, soft, clamp, noise, WALLS } from './places.js';
import { PROPS, VEHICLES, THINGS, POWER, face, adverts, sideAd, lights, tarmac, globe } from './models.js';
import { SCENERY, WITH, LIGHTS, pipeglass } from './scenery.js';
import { grain, foliage, wind, fbm } from './nature.js';
import { coarse } from './shapes.js';
import { fineVehicle } from './trucks.js';
const PIECE = 20, M = new T.Matrix4(), M2 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), S = new T.Vector3(), C = new T.Color(), ONE = new T.Vector3(1, 1, 1), UP = new T.Vector3(0, 1, 0), X1 = new T.Vector3(), Z1 = new T.Vector3(), TRACK = 21;
const OUTS = [0.4, 2.2, 5, 9, 15, 23, 33, 46, 64, 90, 128, 180], COLS = OUTS.length * 2 + 1;       // metres out from the edge of the road
const std = o => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, ...o }), lam = o => new T.MeshLambertMaterial({ vertexColors: true, ...o });

// Many copies of one shape in one draw. begin(), put(), done(), every time they change.
class Many {
  constructor(parent, geo, mat, max, coloured) { this.m = new T.InstancedMesh(geo, mat, max); this.max = max; this.m.count = 0; this.m.frustumCulled = false; if (coloured) this.m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); parent.add(this.m); this.n = this.close = 0; Many.all.push(this); }
  static all = [];
  begin() { this.n = 0; }
  // Which copies can throw a shadow into the part of the road that has shadows? Move those to the front, and only draw those for the shadows.
  near(ax, ay, cx, cy, half) {
    const m = this.m, n = m.count, a = m.instanceMatrix.array; if (!this.round) { m.geometry.boundingSphere || m.geometry.computeBoundingSphere(); const s = m.geometry.boundingSphere; this.round = s.center.length() + s.radius; m.onBeforeShadow = () => { this.all = m.count; m.count = this.close; }; m.onAfterShadow = () => { m.count = this.all; }; }
    let k = 0, moved = false; for (let i = 0; i < n; i++) {
      const o = i * 16, x = a[o + 12], y = a[o + 13], z = a[o + 14], r = half + this.round * Math.sqrt(Math.max(a[o] ** 2 + a[o + 1] ** 2 + a[o + 2] ** 2, a[o + 4] ** 2 + a[o + 5] ** 2 + a[o + 6] ** 2, a[o + 8] ** 2 + a[o + 9] ** 2 + a[o + 10] ** 2)); if (Math.abs(x * ax.x + y * ax.y + z * ax.z - cx) > r || Math.abs(x * ay.x + y * ay.y + z * ay.z - cy) > r) continue;
      if (i !== k) { for (let j = 0; j < 16; j++) { const t = a[o + j]; a[o + j] = a[k * 16 + j]; a[k * 16 + j] = t; } const c = m.instanceColor?.array; if (c) for (let j = 0; j < 3; j++) { const t = c[i * 3 + j]; c[i * 3 + j] = c[k * 3 + j]; c[k * 3 + j] = t; } moved = true; } k++;
    }
    this.close = k; if (moved) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n * 16); m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  put(matrix, colour) { if (this.n >= this.max) return; matrix.toArray(this.m.instanceMatrix.array, this.n * 16); if (colour && this.m.instanceColor) { C.set(colour); C.toArray(this.m.instanceColor.array, this.n * 3); } this.n++; }
  done() { this.m.count = this.n; this.m.visible = this.n > 0; if (!this.n) return; this.m.instanceMatrix.clearUpdateRanges(); this.m.instanceMatrix.addUpdateRange(0, this.n * 16); this.m.instanceMatrix.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true; }
}
// Soft round lights that add to the picture.
class Glows {
  constructor(parent, max) { const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); this.a = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.c = new T.InstancedBufferAttribute(new Float32Array(max * 3), 3); g.setAttribute('a', this.a); g.setAttribute('c', this.c); g.instanceCount = 0; this.g = g; this.max = max; this.n = 0;
    this.m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'attribute vec4 a;attribute vec3 c;varying vec2 u;varying vec3 k;void main(){u=position.xy*2.;vec4 p=viewMatrix*vec4(a.xyz,1.);p.xy+=position.xy*a.w;k=c*exp(p.z*.007);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 u;varying vec3 k;void main(){float r=max(0.,1.-length(u));gl_FragColor=vec4(k*(r*r*r*.7+pow(r,10.)*.6),1.);}' })); this.m.frustumCulled = false; this.m.renderOrder = 3; parent.add(this.m); }
  begin() { this.n = 0; } put(x, y, z, size, colour) { if (this.n >= this.max) return; this.a.setXYZW(this.n, x, y, z, size); C.set(colour); this.c.setXYZ(this.n++, C.r, C.g, C.b); } done() { this.g.instanceCount = this.n; this.m.visible = this.n > 0; this.a.needsUpdate = this.c.needsUpdate = true; }
}
const flat = c => { const k = new T.Color(c); return [k.r, k.g, k.b]; };
const PAL = Object.fromEntries([...Object.values(LOOKS), ...Object.values(NIGHTS)].map(l => [l.id, { g: l.ground.map(flat), road: flat(l.road) }]));

// Fetch a big file and say how far along it is. The size is a guess that only the loading bar uses.
async function arriving(url, on, size = 2.3e6) {
  const r = await fetch(url); if (!r.body?.getReader) return r.arrayBuffer(); const parts = [], from = r.body.getReader(); let got = 0;
  for (;;) { const { done, value } = await from.read(); if (done) break; parts.push(value); got += value.length; on(Math.min(1, got / size)); }
  const all = new Uint8Array(got); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; } return all.buffer;
}

export class World {
  constructor(scene, renderer) {
    this.scene = scene; this.renderer = renderer; this.O = [0, 0, 0]; this.pieces = new Map(); this.time = 0; this.reach = 330; this.group = new T.Group(); scene.add(this.group); const g = this.group;
    this.sun = new T.DirectionalLight('#fff', 2.5); this.hemi = new T.HemisphereLight('#fff', '#888', 1); scene.add(this.sun, this.sun.target, this.hemi); Object.assign(this.sun.shadow.camera, { left: -34, right: 34, top: 40, bottom: -34, near: 1, far: 150 }); this.sun.shadow.bias = -0.0008; this.sun.shadow.normalBias = 0.05;
    scene.fog = new T.Fog('#fff', 60, 320); scene.background = null; this.sky = this.makeSky(); scene.add(this.sky);
    const road = tarmac(), dirt = grain('#e8e8e8', 0.5, null, 256); road.anisotropy = 8;
    // Two of each: a plain one for weak phones, and a real one (rough, shiny or metal, lit by the sky all round) for the rest.
    this.twins = new Map(); const twin = (a, b) => { this.twins.set(a, b); return a; }, tar = tarBumps(), soil = dirtBumps(); this.grid = { value: new T.Color('#000') };
    this.roadMat = twin(lam({ map: road, emissive: '#ffffff', emissiveMap: road, emissiveIntensity: 0.12 }), wetRoad(std({ map: road, roughness: 1, emissive: '#ffffff', emissiveMap: road, emissiveIntensity: 0.05 }), tar));     // glows a little, so that upside down is never pitch black
    // the same picture at two sizes, so it never looks like tiles
    const land = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.rgb*=texture2D(map,vMapUv).rgb*texture2D(map,vMapUv.yx*.13+.3).rgb*1.38;').replace('#include <common>', '#include <common>\nuniform vec3 grid;uniform float airWet;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.95,.55,airWet);').replace('#include <emissivemap_fragment>', 'if(dot(grid,vec3(1.))>.01){vec2 gu=vMapUv*1.5,gw=fwidth(gu),gd=abs(fract(gu-.5)-.5);vec2 gl2=(1.-smoothstep(vec2(.016),vec2(.016)+gw*1.4,gd))*(1.-smoothstep(.15,.6,gw))+exp(-gd*16.)*.16;totalEmissiveRadiance+=grid*max(gl2.x,gl2.y)*.85;}'); s.uniforms.grid = this.grid; }; m.customProgramCacheKey = () => 'land' + m.type; return m; }; soil.repeat.set(2, 2);
    this.groundMat = twin(land(lam({ map: dirt })), land(std({ map: dirt, normalMap: soil, normalScale: new T.Vector2(0.9, 0.9) })));
    this.seaMat = new T.ShaderMaterial({ uniforms: { t: { value: 0 }, c: { value: new T.Color('#2c6f93') }, lava: { value: 0 }, sky: { value: new T.Color('#fff') }, off: { value: new T.Vector2() }, sunC: { value: new T.Color('#fff') } },
      vertexShader: 'varying vec2 w;varying vec3 vRay;uniform vec2 off;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xz+off;vRay=p.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `varying vec2 w;varying vec3 vRay;uniform float t,lava;uniform vec3 c,sky,sunC;${HAZE}float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        float swell(vec2 q){return n(q*.18+t*.25)*.6+n(q*.5-t*.4)*.3+n(q*1.3+t*.7)*.1;}
        void main(){vec2 q=mod(w,4096.);vec3 o,e=normalize(vRay);if(lava>.5){float k=n(q*.12+t*.12)*.6+n(q*.42-t*.1)*.4;o=mix(vec3(2.6,1.2,.15),vec3(1.5,.2,.015),smoothstep(.25,.55,k));o=mix(o,vec3(.1,.02,.015),smoothstep(.55,.68,k)*.9);}
          else{float a=swell(q),fl=1./(1.+length(vRay)*.02);vec3 N=normalize(vec3((a-swell(q+vec2(.6,0.)))*2.2*fl,1.,(a-swell(q+vec2(0.,.6)))*2.2*fl));float fr=.04+.96*pow(clamp(1.-dot(-e,N),.0001,1.),5.);o=mix(c*(.35+a*.6),sky,clamp(fr,0.,.85));o+=sunC*pow(clamp(dot(reflect(e,N),airSun),.0001,1.),180.)*7.+smoothstep(.72,.84,a)*.22*sky;}
          gl_FragColor=vec4(haze(o,lava>.5?vRay*.6:vRay),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
    this.sea = new T.Mesh(new T.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), this.seaMat); this.sea.frustumCulled = false; g.add(this.sea);
    const mats = this.mats = { solid: twin(lam(), std({ roughness: 0.82 })), both: twin(lam({ side: T.DoubleSide }), std({ roughness: 0.8, side: T.DoubleSide })), steel: made(std({ roughness: 0.6 })), bright: new T.MeshBasicMaterial({ vertexColors: true }), glow: new T.MeshBasicMaterial({ vertexColors: true }), shiny: std({ roughness: 0.35 }), pine: foliage('pine'), snowpine: foliage('snowpine'), palm: foliage('palm'), grass: foliage('grass'), tower: twin(lam({ vertexColors: false, emissive: '#ffffff', emissiveMap: lights() }), std({ vertexColors: false, roughness: 0.22, metalness: 0.55, emissive: '#ffffff' })), advert: new T.MeshLambertMaterial({ map: adverts(Math.floor(Math.random() * 500)), emissive: '#ffffff', emissiveIntensity: 0.25 }) }; this.twins.get(mats.tower).emissiveMap = mats.tower.emissiveMap;
    mats.advert.emissiveMap = mats.advert.map; coarse.on = true; this.props = {}; const MAX = { rib: 110, riblow: 110, riblamp: 110, neon: 90, fir: 260, firlog: 260, snowfir: 230, palm: 130, palmlog: 130, scrub: 170, flowers: 150, fence: 120, balloon: 16, neonarch: 12, post: 80, rail: 420, cable: 260, viaduct: 60, gate: 2, terrace0: 30, terrace1: 30, terrace2: 30, clock: 3, clockface: 3, eye: 2, tbtower: 4, tbwalk: 6, lip: 4, liplamp: 4, fuji: 3, pagoda: 8, pagodalit: 8, factory: 6, factorylit: 6, ginger: 12, torii: 10, pipearch: 8, bunting: 10, sakura: 150, bamboo: 50, cream: 16, doughnut0: 16, doughnut1: 16 };
    this.bodies = Object.fromEntries(Object.entries({ ...PROPS, ...SCENERY }).map(([k, [make, mat]]) => [k, [make(), mats[mat]]])); for (const [k, [geo, mat]] of Object.entries(this.bodies)) { this.props[k] = new Many(g, geo, mat, MAX[k] || 90, !['pine', 'snowpine', 'palm'].includes((PROPS[k] || SCENERY[k])[1])); this.props[k].far = (PROPS[k] || SCENERY[k])[2] || 1; }
    this.globe = new Many(g, globe(), new T.MeshStandardMaterial({ color: '#dff2ff', transparent: true, opacity: 0.24, roughness: 0.03, metalness: 0.1, depthWrite: false }), 2); this.globe.m.renderOrder = 2; this.pipe = new Many(g, pipeglass(), this.globe.m.material, 8); this.pipe.m.renderOrder = 2; coarse.on = false;
    this.halo = new Glows(g, 170); this.shine = new Glows(g, 70); this.weather = new Weather(scene); this.bolt = 0; this.boltIn = 6;
    // the things you meet on the road
    this.gloss = made(std({ roughness: 0.12, metalness: 0.05 })); this.gold = std({ roughness: 0.25, metalness: 0.35, emissive: '#ff9a00', emissiveIntensity: 0.28 }); const toy = made(std({ roughness: 0.5 })); this.toy = toy; this.many = {}; for (const [k, make] of Object.entries(THINGS)) this.many[k] = new Many(g, make(), k === 'nitro' ? this.gloss : k.startsWith('coin') ? this.gold : k === 'pad' || k === 'lights' ? mats.glow : k === 'rock' || k === 'roller' ? mats.solid : toy, k.startsWith('coin') ? 190 : 44, k === 'rock' || k === 'roller');
    this.cars = painted(std({ roughness: 0.55, metalness: 0.05 })); for (const [k, make] of Object.entries(VEHICLES)) this.many[k] = new Many(g, make(), this.cars, 16, true);
    this.fine = {};
    this.sides = Array.from({ length: 6 }, (_, i) => sideAd(i).map(geo => new Many(g, geo, mats.advert, 6)));
    this.powers = Object.fromEntries(Object.keys(POWER).map(k => [k, new Many(g, new T.SphereGeometry(1.35, 28, 18).rotateY(Math.PI / 2 - Math.PI / 2), new T.MeshStandardMaterial({ map: face(k), roughness: 0.15, metalness: 0.1, emissive: '#ffffff', emissiveIntensity: 0.32 }), 4)])); for (const m of Object.values(this.powers)) m.m.material.emissiveMap = m.m.material.map;
    this.shadow = new Many(g, new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, map: this.blob() }), 90); this.shadow.m.renderOrder = 1;
    this.stage = new Stage(this, Many); this.kits = new Traffic(this, Many); this.streak = new Many(g, new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, map: this.smear() }), 44, true); this.streak.m.renderOrder = 2; this.wasPlace = ''; this.mix = 1; this.now = null; this.envs = {};
  }
  blob() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), k = g.createRadialGradient(32, 32, 3, 32, 32, 32); k.addColorStop(0, 'rgba(0,0,0,.62)'); k.addColorStop(0.6, 'rgba(0,0,0,.42)'); k.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); }
  smear() { const c = document.createElement('canvas'); c.width = 128; c.height = 32; const g = c.getContext('2d'); for (let y = 0; y < 32; y++) { const a = Math.max(0, 1 - Math.abs(y - 15.5) / 15.5) ** 1.8 * (0.72 + 0.28 * Math.sin(y * 2.3)), k = g.createLinearGradient(0, 0, 128, 0); for (const [u, v] of [[0, 0], [0.25, 0.35], [0.6, 1], [0.85, 0.45], [1, 0]]) k.addColorStop(u, `rgb(${[1, 1, 1].map(() => Math.round(a * v * 255))})`); g.fillStyle = k; g.fillRect(0, y, 128, 1); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
  // The close-up trucks are made one at a time while the menu shows, so that starting is quick.
  nextFine() { const k = Object.keys(VEHICLES).find(q => !this.fine[q]); if (!k) return false; const f = this.fine[k] = new Many(this.group, fineVehicle(k), this.cars, 6, true); f.m.castShadow = !!this.shadows; return true; }
  // How things are drawn: `real` materials or plain ones.
  setReal(real) { if (this.real === real) return; this.real = real; const back = new Map([...this.twins].map(([a, b]) => [b, a])), of = m => (real ? this.twins.get(m) : back.get(m)) || m; this.group.traverse(o => { if (o.isMesh) o.material = of(o.material); }); this.use = m => (real && this.twins.get(m)) || m; if (this.wasPlace) this.wasPlace = ''; }
  // The traffic: Vroom Room's cars, thinned out (sources/gumball/traffic.mjs).
  async traffic(url, on = () => {}) {
    const b = await arriving(url, on), h = new Uint32Array(b, 0, 2), [n, sizes] = h, sizesOf = new Uint32Array(b, 8, n * sizes * 2); let at = 8 + n * sizes * 8; this.models = [];
    for (let i = 0; i < n; i++) { const pair = []; for (let k = 0; k < sizes; k++) { const nv = sizesOf[(i * sizes + k) * 2], ni = sizesOf[(i * sizes + k) * 2 + 1], d = new DataView(b, at, nv * 14), p = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), mask = new Float32Array(nv); for (let v = 0; v < nv; v++) { for (let q = 0; q < 3; q++) { p[v * 3 + q] = d.getInt16(v * 14 + q * 2, true) / 8000 * 1.18 + (q === 1 ? 0.74 * 1.18 : 0); nor[v * 3 + q] = d.getInt8(v * 14 + 6 + q) / 127; col[v * 3 + q] = (d.getUint8(v * 14 + 9 + q) / 255) ** 2; } mask[v] = d.getUint8(v * 14 + 12) / 255; } at += nv * 14; const ix = new Uint16Array(b.slice(at, at + ni * 2)); at += ni * 2; const geo = new T.BufferGeometry(); for (const [name, a, z] of [['position', p, 3], ['normal', nor, 3], ['color', col, 3], ['mask', mask, 1]]) geo.setAttribute(name, new T.BufferAttribute(a, z)); geo.setIndex(new T.BufferAttribute(ix, 1)); pair.push(new Many(this.group, geo, this.cars, 12, true)); } this.models.push(pair); }
    this.kits.fit(this.models); this.setShadows(this.shadows);
  }
  makeSky() {
    const v = c => ({ value: new T.Color(c) }), m = new T.Mesh(new T.SphereGeometry(430, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { tex: { value: null }, bolt: { value: 0 }, d1: v('#fff'), d2: v('#fff'), top: v('#000'), low: v('#000'), glow: v('#000'), haze: v('#000'), sun: { value: new T.Vector3(0, 1, 0) }, cloud: { value: 0 }, night: { value: 0 }, t: { value: 0 } },
      vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.999999;}',
      fragmentShader: `varying vec3 d;uniform vec3 top,low,glow,haze,sun,d1,d2;uniform float cloud,night,t,bolt;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float b(vec2 p){float s=0.,k=.5;for(int i=0;i<4;i++){s+=n(p)*k;p=p*2.03+17.;k*=.5;}return s;}
        void main(){vec3 e=normalize(d);float y=max(e.y,0.);vec3 c=mix(low,top,pow(smoothstep(0.,.62,y),.62));float s=clamp(dot(e,sun),.0001,1.);c+=glow*pow(s,14.)*.22;
          vec2 q=e.xz/(e.y+.16)*1.25+vec2(t*.006,0.);float k=smoothstep(.62-cloud*.24,.92-cloud*.16,b(q));vec3 cc=mix(mix(vec3(1.),glow,.45),mix(low,top,.45),smoothstep(.2,.9,b(q+sun.xz*.22))*.75);if(night>.5)cc=mix(low,top,.4)*1.3;else cc=mix(cc,glow*1.5,pow(s,3.)*.7);c=mix(c,cc,k*smoothstep(.02,.22,e.y)*.9);
          if(night>.5&&cloud<.5)c+=vec3(step(.9975,h(floor(e.xy*260.+e.z*90.))))*smoothstep(.2,.6,e.y)*(1.-k);c=mix(haze,c,smoothstep(-.02,.13,e.y));
          // by day the sun itself, with its glare; by night a striped moon: whole at the top, sliced thinner and thinner towards the bottom
          if(night<.5){float a=acos(clamp(dot(e,sun),-1.,1.));c+=d2*(exp(-a*9.)*.75+exp(-a*2.6)*.3);c=mix(c,d1*7.,smoothstep(.052,.044,a)*(1.-k*.6));}
          else if(e.x>0.){vec2 o=vec2(e.z,e.y-.25)/.215;float r=length(o),w=max(fwidth(r),.004),g=clamp(.5-o.y*.5,0.,1.);float cut=g<.36?1.:smoothstep(-.04,.04,abs(fract(g*7.)-.5)-(g-.3)*.56);c+=mix(d1,d2,g)*exp(-max(r-1.,0.)*3.6)*.34;c=mix(c,mix(d1,d2,smoothstep(.05,.72,g))*1.25,(1.-smoothstep(1.-w,1.+w,r))*cut);}c+=vec3(.55,.6,.8)*bolt*(.35+k);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); m.renderOrder = 1; m.frustumCulled = false; return m;     // last and behind everything, so its clouds are only worked out where they show
  }
  setShadows(on) { this.shadows = on; this.stage.shadows(on); this.kits.shadows(on); this.sun.castShadow = !!on; this.shadow.m.visible = true; const set = (m, c, r) => { m.castShadow = c && !!on; m.receiveShadow = r && !!on; }; for (const [k, m] of Object.entries(this.props)) set(m.m, !['scrub', 'glow', 'gate', 'fuji', 'lip', 'eye'].includes(k) && !k.startsWith('tower') && !k.startsWith('advert'), false); for (const m of [...Object.values(this.many), ...Object.values(this.fine || {}), ...Object.values(this.powers), ...(this.models || []).flat()]) set(m.m, true, false); if (on) this.sun.shadow.mapSize.set(on, on); this.roadMat.needsUpdate = this.groundMat.needsUpdate = true; for (const p of this.pieces.values()) for (const m of p.meshes) m.receiveShadow = !!on; }

  // ---- one piece of road, its land, and where things stand beside it
  build(road, no) {
    const i0 = no * PIECE, at = road.sample(i0), O = [at.g[0], 0, at.g[2]], rows = []; for (let i = -1; i <= PIECE + 1; i++) rows.push(road.sample(i0 + i)); const lift = q => Math.max(0, q.p[1] - q.g[1]);
    // road: a slab with a top, two edges and an underside
    const n = PIECE + 1, pos = [], nor = [], uv = [], col = [], ix = [];
    for (let i = 0; i < n; i++) { const q = rows[i + 1], c = PAL[lookAt((i0 + i) * STEP).id].road, s = (i0 + i) * STEP; const put = (x, y, N, u, k) => { for (let a = 0; a < 3; a++) { pos.push(q.p[a] - O[a] + q.r[a] * x + q.u[a] * y); nor.push(N[a]); } uv.push(u, s / 20 % 64); col.push(c[0] * k, c[1] * k, c[2] * k); }; const down = q.u.map(v => -v), left = q.r.map(v => -v);
      put(-7.8, 0, q.u, 0, 1); put(7.8, 0, q.u, 1, 1); put(-7.8, 0, left, 0.02, 0.8); put(-7.8, -0.9, left, 0.02, 0.5); put(7.8, 0, q.r, 0.98, 0.8); put(7.8, -0.9, q.r, 0.98, 0.5); put(-7.8, -0.9, down, 0.3, 0.75); put(7.8, -0.9, down, 0.36, 0.75);
      if (i && !(q.gap && rows[i].gap)) { const a = (i - 1) * 8, b = i * 8; for (const [p, q2] of [[0, 1], [3, 2], [4, 5], [7, 6]]) ix.push(a + p, a + q2, b + q2, a + p, b + q2, b + p); } }
    const mk = (pos, nor, uv, col, ix, mat) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(col), 3)); g.setIndex(ix); g.computeBoundingSphere(); const m = new T.Mesh(g, this.use ? this.use(mat) : mat); m.receiveShadow = !!this.shadows; this.group.add(m); return m; };
    for (let i = 1; i < uv.length; i += 2) uv[i] = uv[i] - Math.floor((i0 * STEP / 20) % 64); const roadMesh = mk(pos, nor, uv, col, ix, this.roadMat);
    // land: rows across the road, one spare at each end so the shading joins up
    const R = PIECE / 2 + 3, grid = [], tint = []; for (let j = 0; j < R; j++) {
      const q = road.sample(i0 + (j - 1) * 2), s = q.i * STEP, blend = soft((s % LONG - (LONG - 50)) / 50), a = q.place, b = placeAt(s + 60), up = lift(q), bank = q.r[1] * (1 - clamp(up / 3)) * (q.tag === 'loop' ? 0 : 1), wide = q.tag === 'span' || q.tag === 'tower' ? clamp(up / 4) : 0, river = wide ? 13 * soft(up / 5) : up > 0 && q.tag !== 'loop' ? 7.5 * soft(up / 9) : 0;
      for (let c = 0; c < COLS; c++) { const w = c - OUTS.length, side = Math.sign(w) || 1; let d = w ? OUTS[Math.abs(w) - 1] : -HALF; const bend = q.k * side; if (w && bend > 0.0015) d = Math.min(d, 0.8 / bend - HALF); const x = w ? side * (HALF + 0.5 + d) : 0, wx = q.g[0] + q.gr[0] * x, wz = q.g[2] + q.gr[2] * x; let y = land(a, d - 2, side, wx, wz); if (blend && b !== a) y += (land(b, d - 2, side, wx, wz) - y) * blend; y = y * (1 - Math.max(0.6 * clamp(river / 7), wide)) - river + q.g[1] - 0.32 + bank * clamp(x, -8, 8) - (w ? 0 : 0.2); grid.push(wx - O[0], y, wz - O[2]);
        const pa = PAL[lookAt(s).id].g, pb = PAL[lookAt(s + 60).id].g, z = noise(wx * 0.045, wz * 0.045), k = 0.86 + 0.24 * noise(wx * 0.13 + 9, wz * 0.13), m = (e) => { const f = p => p[0][e] + (p[2][e] - p[0][e]) * soft(z * 2 - 0.7); return (f(pa) + (f(pb) - f(pa)) * blend) * k; }; tint.push(m(0), m(1), m(2)); } }
    const gp = [], gn = [], gu = [], gc = [], gi = [], P = (j, c) => (j * COLS + c) * 3;
    for (let j = 1; j < R - 1; j++) { const q = road.sample(i0 + (j - 1) * 2), rock = PAL[lookAt((i0 + (j - 1) * 2) * STEP).id].g[1]; for (let c = 0; c < COLS; c++) { const a = P(j - 1, c), b = P(j + 1, c), l = P(j, Math.max(0, c - 1)), r = P(j, Math.min(COLS - 1, c + 1)), o = P(j, c); const ax = grid[b] - grid[a], ay = grid[b + 1] - grid[a + 1], az = grid[b + 2] - grid[a + 2], bx = grid[r] - grid[l], by = grid[r + 1] - grid[l + 1], bz = grid[r + 2] - grid[l + 2]; let nx = by * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by * ax; if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; } let L = Math.hypot(nx, ny, nz); if (L < 1e-3) { L = ny = 1; nx = nz = 0; }     // on the inside of a tight bend the rows can meet in one spot, and light needs a direction there
        const steep = soft((0.86 - ny / L) / 0.22), white = q.place === 'alpine' ? soft((grid[o + 1] - 32) / 10) : 0;
        gp.push(grid[o], grid[o + 1], grid[o + 2]); gn.push(nx / L, ny / L, nz / L); gu.push((grid[o] + O[0] % 96) / 12, (grid[o + 2] + O[2] % 96) / 12); const band = WALLS[q.place] ? 0.78 + 0.4 * noise(grid[o + 1] * 0.6, 3) : 1; for (let e = 0; e < 3; e++) { let v = tint[o + e] + (rock[e] * band - tint[o + e]) * steep; v += (0.92 - v) * white; if (LOOKS[q.place].lava) v += [0.9, 0.12, 0.01][e] * soft((-1.6 - grid[o + 1]) / 2.6) * 0.8; gc.push(v); }
        if (j > 1 && c) { const p = (j - 2) * COLS + c - 1, q2 = (j - 1) * COLS + c - 1; gi.push(p, p + 1, q2 + 1, p, q2 + 1, q2); } } }
    const landMesh = mk(gp, gn, gu, gc, gi, this.groundMat), piece = { no, O, meshes: [roadMesh, landMesh], props: [], glows: [] };
    this.dress(road, piece, i0); for (const m of piece.meshes) m.position.set(O[0] - this.O[0], O[1] - this.O[1], O[2] - this.O[2]); this.pieces.set(no, piece); this.dirty = true;
  }
  dress(road, piece, i0) {
    const R = dice(piece.no * 97 + 5), len = PIECE * STEP, s0 = i0 * STEP, place = placeAt(s0 + 1), O = piece.O, half = Math.PI;
    const put = (kind, along, out, { turn = 0, size = 1, colour = '#ffffff', y, on, sea, air = 0 } = {}) => {
      const q = road.sample(i0 + Math.min(PIECE, Math.max(0, Math.round(along / STEP)))), side = Math.sign(out) || 1, d = Math.abs(out) - HALF - 0.5; if (on === true && q.tag || on !== true && (q.p[1] - q.g[1] > 0.5 || q.tag === 'near' && Math.abs(out) < 27 && kind !== 'scrub')) return; const inside = q.k * side; if (inside > 0.0015 && d > 0.6 / inside) return;
      const wx = q.g[0] + q.gr[0] * out, wz = q.g[2] + q.gr[2] * out, h = on === true ? q.p[1] + q.r[1] * out : y ?? q.g[1] - 0.35 + land(q.place, d - 2, side, wx, wz) + q.r[1] * clamp(out, -8, 8) + air; if (on !== true && !sea && h < SEA + 0.4) return; const a = Math.atan2(-q.f[2], q.f[0]) + turn, k = Array.isArray(size) ? size : [size, size, size]; M.compose(V.set(on === true ? q.p[0] + q.r[0] * out - O[0] : wx - O[0], h - O[1], wz - O[2]), Q.setFromAxisAngle(UP, a), S.set(...k)); const m = M.clone(); if (kind.startsWith('tower') && !lookAt(s0 + along).night) colour = ['#c8a58c', '#a8979c', '#d8b498', '#8e98ae', '#b88a78'][Math.floor(R() * 5)]; piece.props.push([kind, m, colour, s0 + along]);
      if (WITH[kind]) piece.props.push([WITH[kind], m, '#ffffff', s0 + along]); if (kind === 'pipearch') piece.props.push(['pipe', m, '#ffffff', s0 + along]); const lit = LIGHTS[kind]; if (lit) { V.set(0, lit[0], lit[1]).applyMatrix4(m); piece.glows.push([V.x, V.y, V.z, lit[2], lit[3], s0 + along, out]); }
      if (kind === 'fir' || kind === 'snowfir') piece.props.push(['firlog', m, '#ffffff', s0 + along]); if (kind === 'palm') piece.props.push(['palmlog', m, '#ffffff', s0 + along]); if (kind === 'lamp') { piece.props.push(['bulb', m, colour, s0 + along]); V.set(0, 7.2, -1.9).applyMatrix4(m); piece.glows.push([V.x, V.y, V.z, 7, colour, s0 + along, out]); } if (kind === 'sign') piece.glows.push([m.elements[12], m.elements[13] + 7, m.elements[14], 9, colour, s0 + along, out]); if (kind === 'torch') { V.set(0, 3.5, 0).applyMatrix4(m); piece.glows.push([V.x, V.y, V.z, 7, '#ff6a1e', s0 + along, out]); }
      if (kind === 'board') piece.props.push(['advert' + Math.floor(R() * ADS_UP), m, '#ffffff', s0 + along]); if (kind === 'gate') piece.props.push(['globe', m.clone().multiply(M2.makeTranslation(0, 17.9, 0)), '#ffffff', s0 + along]);
    };
    DRESS[place](put, R, len, this.lite); EXTRA[place](put, R, len, this.lite); const mid = road.sample(i0 + PIECE / 2);
    for (let i = 0; i < PIECE; i += 2) { const q = road.sample(i0 + i), high = q.p[1] - q.g[1]; if ((q.tag === 'bridge' || q.tag === 'span' || q.tag === 'tower' && !(q.gap && road.sample(i0 + i + 1).gap)) && high > 0.6) for (const k of [-1, 1]) { const e = road.sample(i0 + i + 1), x = k * 7.6; M.set(e.f[0], e.u[0], e.r[0], e.p[0] + e.r[0] * x - O[0], e.f[1], e.u[1], e.r[1], e.p[1] + e.r[1] * x - O[1], e.f[2], e.u[2], e.r[2], e.p[2] + e.r[2] * x - O[2], 0, 0, 0, 1); piece.props.push(['rail', M.clone(), '#ffffff', s0 + i * STEP + 2]); } if (high > 3 && q.tag !== 'loop' && q.tag !== 'span' && q.tag !== 'tower' && i % 10 === 0) { M.compose(V.set(q.p[0] - O[0], q.p[1] - 0.4 - (q.tag === 'twist' ? Math.abs(q.r[1]) * 7 + (1 - Math.abs(q.u[1])) : 0), q.p[2] - O[2]), Q.setFromAxisAngle(UP, Math.atan2(-q.f[2], q.f[0])), ONE); if (q.tag !== 'twist' || q.u[1] > 0.93) piece.props.push(['leg', M.clone(), '#ffffff', s0 + i * STEP]); } }
    // loops and corkscrews hang in a steel frame, with a line of light along each edge
    for (let i = 0; i < PIECE; i += 2) { const q = road.sample(i0 + i + 1); if (q.tag !== 'loop' && q.tag !== 'twist') continue; M.set(q.f[0], q.u[0], q.r[0], q.p[0] - O[0], q.f[1], q.u[1], q.r[1], q.p[1] - O[1], q.f[2], q.u[2], q.r[2], q.p[2] - O[2], 0, 0, 0, 1); const c = NEON[(i0 + i >> 1) % 4]; piece.props.push([this.lite ? 'riblow' : 'rib', M.clone(), '#ffffff', s0 + i * STEP]); piece.props.push(['riblamp', M.clone(), lookAt(s0).night ? c : '#ffe2a0', s0 + i * STEP]); }
    this.span(road, piece, i0); this.thames(road, piece, i0);
    if (lookAt(s0 + 1).night && !mid.tag) for (let x = 0; x < len; x += 10) for (const k of [-1, 1]) { const c = NEON[(Math.floor((s0 + x) / 80) + (k > 0 ? 1 : 0)) % 4]; put('neon', x + 2, k * 8.3, { colour: c }); if (x % 20 === 0) piece.glows.push([V.x, V.y + 1.1, V.z, 3.4, c, s0 + x + 2, k * 8.3]); }
    if (!mid.tag) { if (Math.abs(mid.k) > 0.0035) { const k = -Math.sign(mid.k); for (let i = 0; i < 4; i++) put('arrow', i * 10 + 3, k * 8.7, { turn: k * -0.15, size: mid.k > 0 ? [1, 1, -1] : [1, 1, 1] }); } else for (const k of [-1, 1]) put('post', 12, k * 8.4); if (R() < 0.3 && !['city', 'candy', 'tokyo'].includes(place)) put('board', 24, (R() < 0.5 ? -1 : 1) * 14.6, { turn: 0 }); }
    if (s0 % LONG === 0 && s0) put('gate', 0, 0, { y: road.sample(i0).g[1] });
  }
  // The big bridge: red towers, their cables, and the railway on its arches beside it.
  span(road, piece, i0) {
    const O = piece.O, from = i0 * STEP, to = from + PIECE * STEP, set = road.sets.find(q => q.kind === 'span' && q.end > from && q.s < to); if (!set) return; const len = set.end - set.s, t1 = set.s + len * 0.24, t2 = set.end - len * 0.24, A = new T.Vector3(), B = new T.Vector3(), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3();
    const spot = (s, x, y, out) => { const q = road.sample(Math.round(s / STEP)); return out.set(q.g[0] + q.gr[0] * x - O[0], y, q.g[2] + q.gr[2] * x - O[2]); }, deck = s => road.sample(Math.round(s / STEP)).p[1], put = (kind, s, x, y, colour = '#ffffff') => { const q = road.sample(Math.round(s / STEP)); M.compose(spot(s, x, y, V), Q.setFromAxisAngle(UP, Math.atan2(-q.gr[0] * -1, q.gr[2])), ONE); piece.props.push([kind, M.clone(), colour, s]); };
    const line = (a, b, thick, s) => { X.subVectors(b, a); const l = X.length(); X.normalize(); Z.set(0, 1, 0); if (Math.abs(X.y) > 0.9) Z.set(1, 0, 0); Y.crossVectors(Z, X).normalize(); Z.crossVectors(X, Y); M.makeBasis(X.clone().multiplyScalar(l), Y.multiplyScalar(thick), Z.multiplyScalar(thick)); M.setPosition(a.x, a.y, a.z); piece.props.push(['cable', M.clone(), '#ff3b2e', s]); };
    const sag = s => { if (s < t1) return deck(s) + 28 * ((s - set.s) / (t1 - set.s)) ** 1.25; if (s > t2) return deck(s) + 28 * ((set.end - s) / (set.end - t2)) ** 1.25; const u = (s - t1) / (t2 - t1) * 2 - 1; return deck(s) + 3 + 25 * u * u; };
    for (const t of [t1, t2]) { const s = Math.round(t / STEP) * STEP; if (s >= from && s < to) put('mast', s, 0, deck(s)); }
    for (let s = from; s < to; s += 8) if (s >= set.s && s + 8 <= set.end) for (const k of [-1, 1]) { line(spot(s, k * 8.7, sag(s), A), spot(s + 8, k * 8.7, sag(s + 8), B), 0.42, s); if (sag(s) - deck(s) > 2) line(spot(s, k * 8.7, deck(s), A), spot(s, k * 8.7, sag(s), B), 0.12, s); }
    for (let s = Math.ceil(from / 10) * 10; s < to; s += 10) if (s >= set.s + 6 && s <= set.end - 6) put('viaduct', s, TRACK, 4); for (const s of [set.s + 6, set.end - 6]) if (s >= from && s < to) put('portal', Math.round(s / STEP) * STEP, TRACK, 4);
  }
  // London's bridge: two stone towers, the walkways high between them, blue chains to the banks, and the ends of the two open leaves.
  thames(road, piece, i0) {
    const O = piece.O, from = i0 * STEP, to = from + PIECE * STEP, set = road.sets.find(q => q.lip && q.end > from && q.s < to); if (!set) return; const mine = s => s >= from && s < to, X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), A = new T.Vector3(), B = new T.Vector3();
    const at = s => road.sample(Math.round(s / STEP)), stand = (kind, s, y, back, size = ONE) => { const q = at(s); M.compose(V.set(q.g[0] - O[0], y, q.g[2] - O[2]), Q.setFromAxisAngle(UP, Math.atan2(-q.f[2], q.f[0]) + (back ? Math.PI : 0)), size); piece.props.push([kind, M.clone(), '#ffffff', s]); }, spot = (s, x, y, out) => { const q = at(s); return out.set(q.g[0] + q.gr[0] * x - O[0], y, q.g[2] + q.gr[2] * x - O[2]); };
    const line = (a, b, thick, s, colour) => { X.subVectors(b, a); const l = X.length(); X.normalize(); Z.set(0, 1, 0); if (Math.abs(X.y) > 0.9) Z.set(1, 0, 0); Y.crossVectors(Z, X).normalize(); Z.crossVectors(X, Y); M.makeBasis(X.clone().multiplyScalar(l), Y.multiplyScalar(thick), Z.multiplyScalar(thick)); M.setPosition(a.x, a.y, a.z); piece.props.push(['cable', M.clone(), colour, s]); };
    const t1 = set.lip - 30, t2 = set.land + 30, deck = 8; for (const [s, back] of [[t1, 0], [t2, 1]]) if (mine(s)) { stand('tbtower', s, deck, back); const e = M.elements; for (const k of [-1, 1]) piece.glows.push([e[12] + e[8] * k * 8, deck + 5.6, e[14] + e[10] * k * 8, 5, '#ffc870', s, k * 8]); const far = Math.hypot(at(t2).g[0] - at(t1).g[0], at(t2).g[2] - at(t1).g[2]) / 2 / 41; stand('tbwalk', s, deck, back, S.set(far, 1, 1)); }
    for (const [s, back] of [[set.lip, 0], [set.land, 1]]) if (mine(s)) { const p = at(s).p, d = back ? -1 : 1, q = { ...at(s - 2 * STEP * d), p }; M.set(q.f[0] * d, q.u[0], q.r[0] * d, q.p[0] - O[0], q.f[1] * d, q.u[1], q.r[1] * d, q.p[1] - O[1], q.f[2] * d, q.u[2], q.r[2] * d, q.p[2] - O[2], 0, 0, 0, 1); for (const k of ['lip', 'liplamp']) piece.props.push([k, M.clone(), '#ffffff', s]); }
    const top = s => { const u = s < t1 ? (s - set.s) / (t1 - set.s) : (set.end - s) / (set.end - t2); return at(s).p[1] + 1 + 19 * u ** 1.7; };
    for (let s = from; s < to; s += 8) if (s >= set.s && s + 8 <= t1 + 2 || s >= t2 - 2 && s + 8 <= set.end) for (const k of [-1, 1]) { line(spot(s, k * 8.6, top(s), A), spot(s + 8, k * 8.6, top(s + 8), B), 0.5, s, '#2f8fd0'); line(spot(s, k * 8.6, at(s).p[1], A), spot(s, k * 8.6, top(s), B), 0.14, s, '#e8eef4'); }
  }
  // The train crosses as you do.
  train(road, sim, dt) {
    const set = road.sets.find(q => q.kind === 'span' && q.end > sim.s - 30 && q.s < sim.s + 130); if (!set) { this.rail = null; return; } if (this.rail?.set !== set) this.rail = { set, at: 34 }; this.rail.at += dt * Math.max(20, sim.v * 0.72);
    for (let i = 0; i < 7; i++) { const s = set.s + this.rail.at - i * 11.4; if (s < set.s + 9 || s > set.end - 9 || s < sim.s - 30) continue; const q = road.at(s, {}), y = 4.62; M.makeBasis(X1.set(q.f[0], 0, q.f[2]).normalize(), UP, Z1.set(-q.f[2], 0, q.f[0]).normalize()); M.setPosition(q.p[0] + Z1.x * TRACK - this.O[0], y - this.O[1], q.p[2] + Z1.z * TRACK - this.O[2]); this.many[i ? 'wagon' : 'loco'].put(M, ['#ff2038', '#ffc400', '#19a8ff', '#2fdc5a', '#ff5fc0', '#ff7a1f', '#9a4dff'][i]); }
  }
  scrap(piece) { for (const m of piece.meshes) { this.group.remove(m); m.geometry.dispose(); } this.pieces.delete(piece.no); this.dirty = true; }
  again2(from) { for (const p of [...this.pieces.values()]) if ((p.no + 1) * PIECE * STEP > from) this.scrap(p); }
  clear() { for (const p of [...this.pieces.values()]) this.scrap(p); }
  // Put all the scenery into its lists again. Only when a piece came or went.
  fill(s) {
    for (const m of Object.values(this.props)) m.begin(); this.globe.begin(); this.pipe.begin(); this.halo.begin();
    for (const p of this.pieces.values()) { const dx = p.O[0] - this.O[0], dy = -this.O[1], dz = p.O[2] - this.O[2]; for (const [k, m, c, at] of p.props) { const to = k === 'globe' ? this.globe : k === 'pipe' ? this.pipe : this.props[k]; if (at < s - 30 || to.far && at - s > this.reach * to.far) continue; M.copy(m); M.elements[12] += dx; M.elements[13] += dy; M.elements[14] += dz; to.put(M, c); } for (const [x, y, z, w, c, at] of p.glows) this.halo.put(x + dx, y + dy, z + dz, lookAt(at).night ? w : w * 0.5, c); }
    for (const m of Object.values(this.props)) m.done(); this.globe.done(); this.pipe.done(); this.halo.done(); this.dirty = false;
  }
  // Where something on the road is drawn. yaw, pitch and roll are about its own middle.
  place(road, s, x, h, out, yaw = 0, pitch = 0, roll = 0, size = 1) {
    const q = road.at(s, this.tmp ||= {}); M2.set(q.f[0], q.u[0], q.r[0], q.p[0] + q.r[0] * x + q.u[0] * h - this.O[0], q.f[1], q.u[1], q.r[1], q.p[1] + q.r[1] * x + q.u[1] * h - this.O[1], q.f[2], q.u[2], q.r[2], q.p[2] + q.r[2] * x + q.u[2] * h - this.O[2], 0, 0, 0, 1);
    if (yaw || pitch || roll || size !== 1) M2.multiply(out.compose(V.set(0, 0, 0), Q.setFromEuler(E.set(roll, yaw, pitch, 'YZX')), S.setScalar(size))); return out.copy(M2);
  }

  // The same for something standing on its wheels, `a` metres ahead of and behind its middle and `w` to each side: both ends rest on the road, so none of the
  // wheels sinks in where the road bends up, down or round.
  rest(road, s, x, h, out, yaw = 0, pitch = 0, a = 1.6, w = 0.95) {
    const A = road.at(s + a, this.ra ||= {}), B = road.at(s - a, this.rb ||= {}), f = [0, 0, 0], u = [0, 0, 0], o = [0, 0, 0], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], unit = p => { const l = Math.hypot(...p) || 1; for (let i = 0; i < 3; i++) p[i] /= l; };
    for (let i = 0; i < 3; i++) { const p = A.p[i] + A.r[i] * x, q = B.p[i] + B.r[i] * x; f[i] = p - q; o[i] = (p + q) / 2; u[i] = A.u[i] + B.u[i]; } unit(f); const k = dot(u, f); for (let i = 0; i < 3; i++) u[i] -= f[i] * k; unit(u);
    const r = [f[1] * u[2] - f[2] * u[1], f[2] * u[0] - f[0] * u[2], f[0] * u[1] - f[1] * u[0]], up = h + Math.max(Math.abs(dot(A.r, u)), Math.abs(dot(B.r, u))) * w; for (let i = 0; i < 3; i++) o[i] += u[i] * up - this.O[i];
    M2.set(f[0], u[0], r[0], o[0], f[1], u[1], r[1], o[1], f[2], u[2], r[2], o[2], 0, 0, 0, 1); if (yaw || pitch) M2.multiply(out.compose(V.set(0, 0, 0), Q.setFromEuler(E.set(0, yaw, pitch, 'YZX')), S.setScalar(1))); return out.copy(M2);
  }

  // Just before drawing: leave out of the shadows what is too far away to throw one.
  castNear() {
    if (!this.shadows || !this.group.visible) return; const s = this.sun, z = Z1.copy(s.position).sub(s.target.position).normalize(), x = X1.crossVectors(UP, z).normalize(), y = V.crossVectors(z, x), t = s.target.position, cx = t.dot(x), cy = t.dot(y);
    for (const q of Many.all) if (q.m.castShadow && q.m.visible && q.m.count) q.near(x, y, cx, cy, 41);
  }
  // ---- every frame
  update(sim, dt) {
    const road = sim.road, s = sim.s; this.time += dt; wind.value = this.time; const here = road.at(s, {});
    let moved = null; if (Math.hypot(here.p[0] - this.O[0], here.p[2] - this.O[2]) > 1200 || this.road !== road) { moved = [here.p[0] - this.O[0], 0, here.p[2] - this.O[2]]; if (this.road !== road) { this.clear(); this.road = road; this.wasPlace = ''; } this.O = [here.p[0], 0, here.p[2]]; for (const p of this.pieces.values()) for (const m of p.meshes) m.position.set(p.O[0] - this.O[0], 0, p.O[2] - this.O[2]); this.dirty = true; this.turnNo = (this.turnNo || 0) + 1; }
    const len = PIECE * STEP, a = Math.max(0, Math.floor((s - 26) / len)), b = Math.floor((s + this.reach) / len); for (const p of [...this.pieces.values()]) if (p.no < a || p.no > b + 1) this.scrap(p); let made = 0; for (let n = a; n <= b; n++) if (!this.pieces.has(n) && (this.pieces.size < 3 || made < 1 || n - a < 5)) { road.reach((n + 1) * len + 10); this.build(road, n); made++; } if (this.dirty) this.fill(s);
    this.things(sim, dt); this.air(sim, here, dt); return moved;
  }
  things(sim, dt) {
    const road = sim.road, all = [...Object.values(this.many), ...Object.values(this.powers), ...(this.models || []).flat(), ...this.sides.flat(), this.shadow, ...Object.values(this.fine)]; for (const m of all) m.begin(); this.shine.begin(); this.stage.begin(sim, dt); this.kits.begin(); const near = ds => ds < 26 && !this.lite ? 0 : ds < 70 ? 1 : 2; const t = this.time, m = this.mm ||= new T.Matrix4();
    for (const q of sim.things) {
      const ds = q.s - sim.s; if (TRICKY[q.kind] && !(q.fly && q.gone)) { if (ds > -45 && ds < this.reach) this.stage.draw(q, ds, sim); continue; } if (q.gone && !q.stay && !q.fly || ds > this.reach - 15 || ds < -22) continue; let mat = m, up = 0; const flying = q.fly && q.gone;
      if (q.kind === 'coin') { this.place(road, q.s, q.x, q.h + 1.05, m, t * 3 + q.s * 0.12); this.many[ds > 45 ? 'coinfar' : 'coin'].put(m); if (ds < 90 && !q.caught) this.blobAt(road, q.s, q.x, 0, 1, 1.5, m); continue; }
      if (q.kind === 'nitro') { this.place(road, q.s, q.x, 1.85 + Math.sin(t * 2.6 + q.id) * 0.18, m, t * 1.6, 0, 0.28); this.many.nitro.put(m); this.shine.put(m.elements[12], m.elements[13], m.elements[14], 6.5 + Math.sin(t * 6) * 0.7, '#2f7bff'); this.blobAt(road, q.s, q.x, 0, 2.2, 2.2, m); continue; }
      if (q.kind === 'power') { const bob = 1.75 + Math.sin(t * 2.6 + q.id) * 0.2 + (q.h || 0); this.place(road, q.s, q.x, bob, m, Math.sin(t * 1.6 + q.id) * 0.5, 0, 0); this.powers[q.p].put(m); this.shine.put(m.elements[12], m.elements[13], m.elements[14], 7.5 + Math.sin(t * 5) * 0.6, POWER[q.p]); this.blobAt(road, q.s, q.x, 0, 3, 3, m); continue; }
      const cop = q.kind === 'cop', car = q.kind === 'car' || cop, long = q.l;
      const over = q.v ? road.over(q.s) : -1, jump = over < 0 ? 0 : over * (1 - over) * 9;
      if (flying) { const f = q.fly, g = q.gone, h = Math.max(0, f.vh * g - 11 * g * g), low = q.h_ = h; this.place(road, q.s + (f.v - q.v) * g, q.x + f.vx * g, low + (q.kind === 'roller' ? 1.6 : 0) + (h > 0 ? 0.8 : 0), m, f.a * g, f.c * g, f.b * g); if (h <= 0 && g > 0.3) q.gone = 9; }
      else if (q.kind === 'roller') { this.place(road, q.s, q.x, 1.6, m, 0, 0, q.roll || 0); this.blobAt(road, q.s, q.x, 0, 5, 5, M); }
      else { const yaw = q.v ? -(q.side || 0) * 0.09 : 0; if (q.fall) up = q.h; up += jump; if (ds < 120 && !q.parked && (car || q.rolls) && q.kind !== 'ramper') this.rest(road, q.s, q.x, up, m, yaw, 0, long * 0.33, q.w * 0.42); else this.place(road, q.s, q.x, up, m, q.parked ? Math.PI / 2 * (q.id % 2 ? 1 : -1) : yaw); if (ds < 170 && q.kind !== 'ramp' && q.kind !== 'pad') this.blobAt(road, q.s, q.x, 0, long * 1.25, q.w * 1.4, M); }
      if (TRICKY[q.kind]) { this.stage.put(q, m); continue; }
      if (cop) { if (!this.models) continue; this.models[this.kits.police(q, m, ds)][near(ds)].put(m, '#ffffff'); continue; }
      if (q.kind === 'lorry' && ds < 150) for (const n of this.sides[(q.look || 0) % 6]) n.put(m);
      if (car) { if (!this.models) continue; const no = q.look % this.models.length; this.kits.car(q, m, ds, no); this.models[no][near(ds)].put(m, q.cab ? '#15161b' : q.look % 9 === 0 ? '#ffc400' : TINTS[(q.look >> 2) % TINTS.length]); } else { if (q.rolls && this.real) this.kits.truck(q, m, ds); if (q.rolls && !flying) this.kits.lamps(q, m, ds, q.l / 2, q.l / 2, 1, 0.95); if (q.kind === 'ramper' && ds < 130) for (const k of [-1, 1]) this.kits.glow(m, -5.9, 0.25, k * 1.45, 1.8 + Math.sin(t * 9), '#19e0ff'); (this.real && ds < 42 && this.fine[q.kind] || this.many[q.kind]).put(m, q.kind === 'rock' || q.kind === 'roller' ? STONE[sim.place] : TINTS[(q.look || 0) % TINTS.length]); }
      if (q.v && !flying && this.night && ds < 130 && ds > -5) for (const k of [-1, 1]) { const e = m.elements, l = -q.l / 2 - 0.1; this.shine.put(e[12] + e[0] * l + e[4] * 0.85 + e[8] * k * 0.7, e[13] + e[1] * l + e[5] * 0.85 + e[9] * k * 0.7, e[14] + e[2] * l + e[6] * 0.85 + e[10] * k * 0.7, 1.7, '#ff2414'); }
    }
    this.smears(sim); this.train(road, sim, dt); this.stage.done(sim); this.kits.done(); for (const q of all) q.done(); this.shine.done();
  }
  // On a wet road each lamp and sign leaves a long smear of light, always on the line between it and your eyes.
  smears(sim) {
    this.streak.begin(); const wet = AIR.airWet.value; if (wet > 0.05) for (const p of this.pieces.values()) for (const g of p.glows) { const ds = g[5] - sim.s; if (ds < 6 || ds > 150 || g[6] === undefined || Math.abs(g[6]) < 1) continue; const hl = g[4] === '#ff6a1e' ? 3.5 : 7, k = 5 / (5 + hl), s = sim.s - 7 + (ds + 7) * k, x = sim.x * 0.6 + (g[6] - sim.x * 0.6) * k; if (Math.abs(x) > 7.4 || sim.road.tag(s)) continue; this.place(sim.road, s, x, 0.05, M); C.set(g[4]).multiplyScalar(wet * (this.real ? 0.4 : 0.6) * Math.min(1, (150 - ds) / 60)); this.streak.put(M.scale(S.set(4 + ds * 0.2, 1, 1.7)), C); } this.streak.done();
  }
  blobAt(road, s, x, h, l, w, out) { if (road.over(s) >= 0) return; this.place(road, s, x, h + 0.04, out); out.scale(S.set(l, 1, w)); this.shadow.put(out); }
  // Light, fog and sky slide from one place into the next.
  air(sim, here, dt) {
    const L = lookAt(sim.s + 25), place = L.id, u = this.sky.material.uniforms, sea = this.seaMat.uniforms, A = AIR; if (place !== this.wasPlace) { if (!this.wasPlace) this.mix = 1; else this.mix = 0; this.wasPlace = place; this.envFor(L); }
    this.mix = Math.min(1, this.mix + dt / 1.6); const k = this.mix >= 1 ? 1 : 1 - Math.exp(-dt * 3.2), to = (c, v) => c.lerp(C.set(v), k), num = (o, key, v) => { o[key] += (v - o[key]) * k; }, night = L.night ? 1 : 0, real = this.real; to(u.top.value, L.sky[0]); C.set(L.sky[1]).multiplyScalar(night ? 0.6 : 1); u.low.value.lerp(C, k); to(u.glow.value, L.sky[2]); to(u.d1.value, L.disc[0]); to(u.d2.value, L.disc[1]); to(this.grid.value, L.grid); u.haze.value.copy(A.airFog.value); u.sun.value.lerp(V.set(...L.sun).normalize(), k).normalize(); num(u.cloud, 'value', L.cloud); u.night.value = night; u.t.value = this.time; to(this.sun.color, L.sunC); num(this.sun, 'intensity', L.sunK * (real || !night ? 1 : 1.1)); to(this.hemi.color, L.hemi[0]); to(this.hemi.groundColor, L.hemi[1]); num(this.hemi, 'intensity', L.amb * (real ? night ? 0.42 : 0.28 : 1)); this.scene.environmentIntensity = night ? 0.8 : 0.72;
    A.airSpan.value.set(this.reach * 0.2, this.reach * 0.94); C.set(L.fog).multiplyScalar(night ? 0.42 : 1); A.airFog.value.lerp(C, k); A.airSun.value.copy(night ? V.set(1, 0.25, 0).normalize() : u.sun.value); C.set(L.sky[2]).multiplyScalar(night ? 0.22 : 0.9); A.airGlow.value.lerp(C, k);  num(A.airMist, 'value', night ? 0.0055 : 0.0026); num(A.airWet, 'value', L.wet || 0); this.scene.fog.color.copy(A.airFog.value);
    to(sea.c.value, L.low); to(sea.sky.value, L.sky[1]); to(sea.sunC.value, L.sunC); sea.lava.value = L.lava ? 1 : 0; sea.t.value = this.time; const x = here.p[0] - this.O[0], z = here.p[2] - this.O[2], y = here.p[1]; this.sea.position.set(x, SEA, z); sea.off.value.set(this.O[0] % 4096, this.O[2] % 4096);
    this.sky.position.set(x, 0, z); V.copy(u.sun.value); if (V.y < 0.34) { V.y = 0.34; V.normalize(); } this.sun.target.position.set(x + here.f[0] * 16, y, z + here.f[2] * 16); this.sun.position.copy(this.sun.target.position).addScaledVector(V, 75); this.mats.advert.emissiveIntensity = night ? 0.9 : 0.2; for (const m of [this.mats.tower, this.twins.get(this.mats.tower)]) m.emissiveIntensity = night ? 1.5 : 0.35; this.night = !!night; this.weather.kind = L.falls || ''; this.storm(L, dt);
    if (this.time - (this.warmed || 0) > 1.5) { this.warmed = this.time; const W = lookAt((Math.floor(sim.s / LONG) + 1) * LONG + 9); if (!this.envs[W.id]) this.env(W); }      // the next place's light, ahead of time
  }
  // Lightning now and then, with the thunder a moment behind it.
  storm(L, dt) { this.bolt = Math.max(0, this.bolt - dt * 2.4); if (dt && L.storm && (this.boltIn -= dt) < 0) { this.boltIn = 7 + Math.random() * 9; if (!this.calm) this.bolt = 1; this.onbolt?.(); } const k = this.bolt ** 2; this.sky.material.uniforms.bolt.value = k; if (k) this.hemi.intensity += k * 0.9; }
  // The phone took the graphics away and gave them back: the skies' light has to be made again.
  again() { this.envs = {}; this.kept = {}; this.pm = null; this.wasPlace = ''; }
  // The light all round, as each kind of surface sees it (light.js). Each is made once, and only the last few are kept.
  env(L) {
    const place = L.id; if (!this.envs[place]) { const [s, free] = skyScene(L); this.pm ||= new T.PMREMGenerator(this.renderer); const rt = this.pm.fromScene(s, 0.01, 0.5, 500); (this.kept ||= {})[place] = rt; this.envs[place] = rt.texture; free(); const kept = Object.keys(this.envs); if (kept.length > 4) { const old = kept.find(k => k !== this.wasPlace && k !== place); if (old) { this.kept[old].dispose(); delete this.envs[old]; } } }
    return this.envs[place];
  }
  envFor(L) {
    if (typeof L === 'string') L = LOOKS[L]; const e = this.env(L); this.scene.environment = e; for (const m of [this.cars, this.gloss, this.toy, this.gold, this.mats.shiny, this.globe.m.material, ...Object.values(this.powers).map(p => p.m.material)]) { m.envMap = e; m.envMapIntensity = 0.95; } this.onenv?.(e, !!L.night);
  }
}
const TINTS = ['#ff2038', '#1a6dff', '#ffc400', '#ffffff', '#12b85a', '#3b2bd6', '#ff7a1f', '#a02cff', '#00c2d4', '#ff4fa8', '#9be02a'], STONE = { london: '#a39c94', candy: '#ff8ac0', tokyo: '#8f9484', canyon: '#e0703a', alpine: '#a39c94', city: '#8f83d8', beach: '#e0b070', snow: '#a9c0ee', inferno: '#7a4238' };
