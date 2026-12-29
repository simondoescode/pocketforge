// Draws the road, the land and everything on it. The road is built in pieces of 40 m, ahead of the car, and thrown away behind it.
// The numbers on the road grow for ever, so everything is drawn relative to an origin that jumps along with the car now and then.
import * as T from './vendor/three.js';
import { STEP, HALF, LONG, LAP, PLACES, placeAt, dice } from './road.js';
import { TRICKY } from './tricks.js';
import { Stage } from './stage.js';
import { Traffic } from './traffic.js';
import { Weather } from './weather.js';
import { UP as ADS_UP } from './ads.js';
import { LOOKS, lookAt, isNight, DRESS, EXTRA, SEA, land, soft, clamp, noise, WALLS } from './places.js';
import { PROPS, VEHICLES, THINGS, POWER, face, adverts, sideAd, lights, tarmac, globe } from './models.js';
import { grain, foliage, wind, fbm } from './nature.js';
import { coarse } from './shapes.js';
const PIECE = 20, M = new T.Matrix4(), M2 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), S = new T.Vector3(), C = new T.Color(), ONE = new T.Vector3(1, 1, 1), UP = new T.Vector3(0, 1, 0), X1 = new T.Vector3(), Z1 = new T.Vector3(), TRACK = 21;
const OUTS = [0.4, 2.2, 5, 9, 15, 23, 33, 46, 64, 90, 128, 180], COLS = OUTS.length * 2 + 1;       // metres out from the edge of the road
const std = o => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, ...o }), lam = o => new T.MeshLambertMaterial({ vertexColors: true, ...o });
// Parts marked with `mask` take the colour of each car.
const painted = m => { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float mask;').replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb=color.rgb*mix(vec3(1.),instanceColor.rgb,mask);'); }; m.customProgramCacheKey = () => 'painted'; return m; };

// Many copies of one shape in one draw. begin(), put(), done(), every time they change.
class Many {
  constructor(parent, geo, mat, max, coloured) { this.m = new T.InstancedMesh(geo, mat, max); this.max = max; this.m.count = 0; this.m.frustumCulled = false; if (coloured) this.m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); parent.add(this.m); this.n = 0; }
  begin() { this.n = 0; }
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
const PAL = Object.fromEntries(PLACES.map(p => [p, { g: LOOKS[p].ground.map(flat), road: flat(LOOKS[p].road) }]));

export class World {
  constructor(scene, renderer) {
    this.scene = scene; this.renderer = renderer; this.O = [0, 0, 0]; this.pieces = new Map(); this.time = 0; this.reach = 330; this.group = new T.Group(); scene.add(this.group); const g = this.group;
    this.sun = new T.DirectionalLight('#fff', 2.5); this.hemi = new T.HemisphereLight('#fff', '#888', 1); scene.add(this.sun, this.sun.target, this.hemi); Object.assign(this.sun.shadow.camera, { left: -34, right: 34, top: 40, bottom: -34, near: 1, far: 150 }); this.sun.shadow.bias = -0.0008; this.sun.shadow.normalBias = 0.05;
    scene.fog = new T.Fog('#fff', 60, 320); scene.background = null; this.sky = this.makeSky(); scene.add(this.sky);
    const road = tarmac(), dirt = grain('#e8e8e8', 0.5, null, 256); road.anisotropy = 8;
    this.roadMat = lam({ map: road, emissive: '#ffffff', emissiveMap: road, emissiveIntensity: 0.3 });     // glows a little, so that upside down is never pitch black
    this.groundMat = lam({ map: dirt }); this.grid = { value: new T.Color('#f0f') };
    // the same picture at two sizes, so it never looks like tiles
    this.groundMat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.rgb*=texture2D(map,vMapUv).rgb*texture2D(map,vMapUv.yx*.13+.3).rgb*1.38;').replace('#include <common>', '#include <common>\nuniform vec3 grid;').replace('#include <emissivemap_fragment>', 'vec2 gu=vMapUv*1.5,gw=fwidth(gu),gd=abs(fract(gu-.5)-.5);vec2 gl2=(1.-smoothstep(vec2(.016),vec2(.016)+gw*1.4,gd))*(1.-smoothstep(.15,.6,gw))+exp(-gd*16.)*.16;totalEmissiveRadiance+=grid*max(gl2.x,gl2.y)*.85;'); s.uniforms.grid = this.grid; };
    this.seaMat = new T.ShaderMaterial({ fog: true, uniforms: { t: { value: 0 }, c: { value: new T.Color('#2c6f93') }, lava: { value: 0 }, sky: { value: new T.Color('#fff') }, off: { value: new T.Vector2() }, fogColor: { value: new T.Color() }, fogNear: { value: 0 }, fogFar: { value: 0 } },
      vertexShader: 'varying vec2 w;varying float d;uniform vec2 off;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xz+off;p=viewMatrix*p;d=-p.z;gl_Position=projectionMatrix*p;}',
      fragmentShader: `varying vec2 w;varying float d;uniform float t,lava,fogNear,fogFar;uniform vec3 c,sky,fogColor;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void main(){vec2 q=mod(w,4096.);float a=n(q*.18+t*.25)*.6+n(q*.5-t*.4)*.4;vec3 o=mix(c*.75,mix(c,sky,.45),smoothstep(.45,.8,a));o+=smoothstep(.76,.86,a)*.35;
          if(lava>.5){float k=n(q*.12+t*.12)*.6+n(q*.42-t*.1)*.4;o=mix(vec3(1.5,.75,.1),vec3(.95,.13,.01),smoothstep(.25,.55,k));o=mix(o,vec3(.1,.02,.015),smoothstep(.55,.68,k)*.9);}
          gl_FragColor=vec4(mix(o,fogColor,smoothstep(fogNear,fogFar,d)*(1.-lava*.4)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
    this.sea = new T.Mesh(new T.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), this.seaMat); this.sea.frustumCulled = false; g.add(this.sea);
    const mats = this.mats = { solid: lam(), both: lam({ side: T.DoubleSide }), bright: new T.MeshBasicMaterial({ vertexColors: true }), glow: new T.MeshBasicMaterial({ vertexColors: true }), shiny: std({ roughness: 0.35 }), pine: foliage('pine'), snowpine: foliage('snowpine'), palm: foliage('palm'), grass: foliage('grass'), tower: lam({ vertexColors: false, emissive: '#ffffff', emissiveMap: lights() }), advert: new T.MeshLambertMaterial({ map: adverts(Math.floor(Math.random() * 500)), emissive: '#ffffff', emissiveIntensity: 0.25 }) };
    mats.advert.emissiveMap = mats.advert.map; coarse.on = true; this.props = {}; const MAX = { fir: 260, firlog: 260, snowfir: 230, palm: 130, palmlog: 130, scrub: 170, flowers: 150, fence: 120, balloon: 16, neonarch: 12, post: 80, rail: 420, cable: 260, viaduct: 60, gate: 2 };
    this.bodies = Object.fromEntries(Object.entries(PROPS).map(([k, [make, mat]]) => [k, [make(), mats[mat]]])); for (const [k, [geo, mat]] of Object.entries(this.bodies)) { this.props[k] = new Many(g, geo, mat, MAX[k] || 90, !['pine', 'snowpine', 'palm'].includes(PROPS[k][1])); this.props[k].far = PROPS[k][2] || 1; }
    this.globe = new Many(g, globe(), new T.MeshStandardMaterial({ color: '#dff2ff', transparent: true, opacity: 0.24, roughness: 0.03, metalness: 0.1, depthWrite: false }), 2); this.globe.m.renderOrder = 2; coarse.on = false;
    this.halo = new Glows(g, 120); this.shine = new Glows(g, 70); this.weather = new Weather(scene); this.bolt = 0; this.boltIn = 6;
    // the things you meet on the road
    this.gloss = std({ roughness: 0.12, metalness: 0.05 }); this.gold = std({ roughness: 0.25, metalness: 0.35, emissive: '#ff9a00', emissiveIntensity: 0.28 }); const toy = std({ roughness: 0.5 }); this.toy = toy; this.many = {}; for (const [k, make] of Object.entries(THINGS)) this.many[k] = new Many(g, make(), k === 'nitro' ? this.gloss : k === 'coin' ? this.gold : k === 'pad' || k === 'lights' ? mats.glow : k === 'rock' || k === 'roller' ? mats.solid : toy, k === 'coin' ? 190 : 44, k === 'rock' || k === 'roller');
    this.cars = painted(std({ roughness: 0.3, metalness: 0.25 })); for (const [k, make] of Object.entries(VEHICLES)) this.many[k] = new Many(g, make(), k === 'ramper' ? painted(std({ roughness: 0.85, metalness: 0 })) : this.cars, 16, true);
    this.sides = Array.from({ length: 6 }, (_, i) => sideAd(i).map(geo => new Many(g, geo, mats.advert, 6)));
    this.powers = Object.fromEntries(Object.keys(POWER).map(k => [k, new Many(g, new T.SphereGeometry(1.35, 28, 18).rotateY(Math.PI / 2 - Math.PI / 2), new T.MeshStandardMaterial({ map: face(k), roughness: 0.15, metalness: 0.1, emissive: '#ffffff', emissiveIntensity: 0.32 }), 4)])); for (const m of Object.values(this.powers)) m.m.material.emissiveMap = m.m.material.map;
    this.shadow = new Many(g, new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, map: this.blob() }), 90); this.shadow.m.renderOrder = 1;
    this.stage = new Stage(this, Many); this.kits = new Traffic(this, Many); this.wasPlace = ''; this.mix = 1; this.now = null; this.envs = {};
  }
  blob() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), k = g.createRadialGradient(32, 32, 3, 32, 32, 32); k.addColorStop(0, 'rgba(0,0,0,.62)'); k.addColorStop(0.6, 'rgba(0,0,0,.42)'); k.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); }
  // The traffic: Vroom Room's cars, thinned out (sources/gumball/traffic.mjs).
  async traffic(url) {
    const b = await (await fetch(url)).arrayBuffer(), h = new Uint32Array(b, 0, 2), [n, sizes] = h, sizesOf = new Uint32Array(b, 8, n * sizes * 2); let at = 8 + n * sizes * 8; this.models = [];
    for (let i = 0; i < n; i++) { const pair = []; for (let k = 0; k < sizes; k++) { const nv = sizesOf[(i * sizes + k) * 2], ni = sizesOf[(i * sizes + k) * 2 + 1], d = new DataView(b, at, nv * 14), p = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), mask = new Float32Array(nv); for (let v = 0; v < nv; v++) { for (let q = 0; q < 3; q++) { p[v * 3 + q] = d.getInt16(v * 14 + q * 2, true) / 8000 * 1.18 + (q === 1 ? 0.74 * 1.18 : 0); nor[v * 3 + q] = d.getInt8(v * 14 + 6 + q) / 127; col[v * 3 + q] = (d.getUint8(v * 14 + 9 + q) / 255) ** 2; } mask[v] = d.getUint8(v * 14 + 12) / 255; } at += nv * 14; const ix = new Uint16Array(b.slice(at, at + ni * 2)); at += ni * 2; const geo = new T.BufferGeometry(); for (const [name, a, z] of [['position', p, 3], ['normal', nor, 3], ['color', col, 3], ['mask', mask, 1]]) geo.setAttribute(name, new T.BufferAttribute(a, z)); geo.setIndex(new T.BufferAttribute(ix, 1)); pair.push(new Many(this.group, geo, this.cars, 12, true)); } this.models.push(pair); }
    this.kits.fit(this.models); this.setShadows(this.shadows);
  }
  makeSky() {
    const v = c => ({ value: new T.Color(c) }), m = new T.Mesh(new T.SphereGeometry(430, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { bolt: { value: 0 }, d1: v('#fff'), d2: v('#fff'), top: v('#000'), low: v('#000'), glow: v('#000'), haze: v('#000'), sun: { value: new T.Vector3(0, 1, 0) }, cloud: { value: 0 }, night: { value: 0 }, t: { value: 0 } },
      vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 top,low,glow,haze,sun,d1,d2;uniform float cloud,night,t,bolt;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float b(vec2 p){float s=0.,k=.5;for(int i=0;i<4;i++){s+=n(p)*k;p=p*2.03+17.;k*=.5;}return s;}
        void main(){vec3 e=normalize(d);float y=max(e.y,0.);vec3 c=mix(low,top,pow(smoothstep(0.,.62,y),.62));float s=max(dot(e,sun),0.);c+=glow*pow(s,14.)*.22;
          vec2 q=e.xz/(e.y+.16)*1.25+vec2(t*.006,0.);float k=smoothstep(.62-cloud*.24,.92-cloud*.16,b(q));vec3 cc=mix(mix(vec3(1.),glow,.45),mix(low,top,.45),smoothstep(.2,.9,b(q+sun.xz*.22))*.75);if(night>.5)cc=mix(low,top,.4)*1.3;c=mix(c,cc,k*smoothstep(.02,.22,e.y)*.9);
          if(night>.5&&cloud<.5)c+=vec3(step(.9975,h(floor(e.xy*260.+e.z*90.))))*smoothstep(.2,.6,e.y)*(1.-k);c=mix(haze,c,smoothstep(-.02,.13,e.y));
          // the striped sun: whole at the top, sliced thinner and thinner towards the bottom
          if(e.x>0.){vec2 o=vec2(e.z,e.y-.25)/.215;float r=length(o),w=max(fwidth(r),.004),g=clamp(.5-o.y*.5,0.,1.);float cut=g<.36?1.:smoothstep(-.04,.04,abs(fract(g*7.)-.5)-(g-.3)*.56);c+=mix(d1,d2,g)*exp(-max(r-1.,0.)*3.6)*.34;c=mix(c,mix(d1,d2,smoothstep(.05,.72,g))*1.06,(1.-smoothstep(1.-w,1.+w,r))*cut);}c+=vec3(.55,.6,.8)*bolt*(.35+k);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })); m.renderOrder = -1; m.frustumCulled = false; return m;
  }
  setShadows(on) { this.shadows = on; this.stage.shadows(on); this.kits.shadows(on); this.sun.castShadow = !!on; this.shadow.m.visible = true; const set = (m, c, r) => { m.castShadow = c && !!on; m.receiveShadow = r && !!on; }; for (const [k, m] of Object.entries(this.props)) set(m.m, !['scrub', 'glow', 'gate'].includes(k) && !k.startsWith('tower') && !k.startsWith('advert'), false); for (const m of [...Object.values(this.many), ...Object.values(this.powers), ...(this.models || []).flat()]) set(m.m, true, false); if (on) this.sun.shadow.mapSize.set(on, on); this.roadMat.needsUpdate = this.groundMat.needsUpdate = true; for (const p of this.pieces.values()) for (const m of p.meshes) m.receiveShadow = !!on; }

  // ---- one piece of road, its land, and where things stand beside it
  build(road, no) {
    const i0 = no * PIECE, at = road.sample(i0), O = [at.g[0], 0, at.g[2]], rows = []; for (let i = -1; i <= PIECE + 1; i++) rows.push(road.sample(i0 + i)); const lift = q => Math.max(0, q.p[1] - q.g[1]);
    // road: a slab with a top, two edges and an underside
    const n = PIECE + 1, pos = [], nor = [], uv = [], col = [], ix = [];
    for (let i = 0; i < n; i++) { const q = rows[i + 1], c = PAL[q.place].road, s = (i0 + i) * STEP; const put = (x, y, N, u, k) => { for (let a = 0; a < 3; a++) { pos.push(q.p[a] - O[a] + q.r[a] * x + q.u[a] * y); nor.push(N[a]); } uv.push(u, s / 20 % 64); col.push(c[0] * k, c[1] * k, c[2] * k); }; const down = q.u.map(v => -v), left = q.r.map(v => -v);
      put(-7.8, 0, q.u, 0, 1); put(7.8, 0, q.u, 1, 1); put(-7.8, 0, left, 0.02, 0.8); put(-7.8, -0.9, left, 0.02, 0.5); put(7.8, 0, q.r, 0.98, 0.8); put(7.8, -0.9, q.r, 0.98, 0.5); put(-7.8, -0.9, down, 0.3, 0.75); put(7.8, -0.9, down, 0.36, 0.75);
      if (i) { const a = (i - 1) * 8, b = i * 8; for (const [p, q2] of [[0, 1], [3, 2], [4, 5], [7, 6]]) ix.push(a + p, a + q2, b + q2, a + p, b + q2, b + p); } }
    const mk = (pos, nor, uv, col, ix, mat) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(col), 3)); g.setIndex(ix); g.computeBoundingSphere(); const m = new T.Mesh(g, mat); m.receiveShadow = !!this.shadows; this.group.add(m); return m; };
    for (let i = 1; i < uv.length; i += 2) uv[i] = uv[i] - Math.floor((i0 * STEP / 20) % 64); const roadMesh = mk(pos, nor, uv, col, ix, this.roadMat);
    // land: rows across the road, one spare at each end so the shading joins up
    const R = PIECE / 2 + 3, grid = [], tint = []; for (let j = 0; j < R; j++) {
      const q = road.sample(i0 + (j - 1) * 2), s = q.i * STEP, blend = soft((s % LONG - (LONG - 50)) / 50), a = q.place, b = placeAt(s + 60), up = lift(q), bank = q.r[1] * (1 - clamp(up / 3)) * (q.tag === 'loop' ? 0 : 1), wide = q.tag === 'span' ? clamp(up / 4) : 0, river = wide ? 13 * soft(up / 5) : up > 0 && q.tag !== 'loop' ? 7.5 * soft(up / 9) : 0;
      for (let c = 0; c < COLS; c++) { const w = c - OUTS.length, side = Math.sign(w) || 1; let d = w ? OUTS[Math.abs(w) - 1] : -HALF; const bend = q.k * side; if (w && bend > 0.0015) d = Math.min(d, 0.8 / bend - HALF); const x = w ? side * (HALF + 0.5 + d) : 0, wx = q.g[0] + q.gr[0] * x, wz = q.g[2] + q.gr[2] * x; let y = land(a, d - 2, side, wx, wz); if (blend && b !== a) y += (land(b, d - 2, side, wx, wz) - y) * blend; y = y * (1 - Math.max(0.6 * clamp(river / 7), wide)) - river + q.g[1] - 0.32 + bank * clamp(x, -8, 8) - (w ? 0 : 0.2); grid.push(wx - O[0], y, wz - O[2]);
        const pa = PAL[a].g, pb = PAL[b].g, z = noise(wx * 0.045, wz * 0.045), k = 0.86 + 0.24 * noise(wx * 0.13 + 9, wz * 0.13), m = (e) => { const f = p => p[0][e] + (p[2][e] - p[0][e]) * soft(z * 2 - 0.7); return (f(pa) + (f(pb) - f(pa)) * blend) * k; }; tint.push(m(0), m(1), m(2)); } }
    const gp = [], gn = [], gu = [], gc = [], gi = [], P = (j, c) => (j * COLS + c) * 3;
    for (let j = 1; j < R - 1; j++) { const q = road.sample(i0 + (j - 1) * 2), rock = PAL[q.place].g[1]; for (let c = 0; c < COLS; c++) { const a = P(j - 1, c), b = P(j + 1, c), l = P(j, Math.max(0, c - 1)), r = P(j, Math.min(COLS - 1, c + 1)), o = P(j, c); const ax = grid[b] - grid[a], ay = grid[b + 1] - grid[a + 1], az = grid[b + 2] - grid[a + 2], bx = grid[r] - grid[l], by = grid[r + 1] - grid[l + 1], bz = grid[r + 2] - grid[l + 2]; let nx = by * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by * ax; if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; } let L = Math.hypot(nx, ny, nz); if (L < 1e-3) { L = ny = 1; nx = nz = 0; }     // on the inside of a tight bend the rows can meet in one spot, and light needs a direction there
        const steep = soft((0.86 - ny / L) / 0.22), white = q.place === 'alpine' ? soft((grid[o + 1] - 32) / 10) : 0;
        gp.push(grid[o], grid[o + 1], grid[o + 2]); gn.push(nx / L, ny / L, nz / L); gu.push((grid[o] + O[0] % 96) / 12, (grid[o + 2] + O[2] % 96) / 12); const band = WALLS[q.place] ? 0.78 + 0.4 * noise(grid[o + 1] * 0.6, 3) : 1; for (let e = 0; e < 3; e++) { let v = tint[o + e] + (rock[e] * band - tint[o + e]) * steep; v += (0.92 - v) * white; if (LOOKS[q.place].lava) v += [0.9, 0.12, 0.01][e] * soft((-1.6 - grid[o + 1]) / 2.6) * 0.8; gc.push(v); }
        if (j > 1 && c) { const p = (j - 2) * COLS + c - 1, q2 = (j - 1) * COLS + c - 1; gi.push(p, p + 1, q2 + 1, p, q2 + 1, q2); } } }
    const landMesh = mk(gp, gn, gu, gc, gi, this.groundMat), piece = { no, O, meshes: [roadMesh, landMesh], props: [], glows: [] };
    this.dress(road, piece, i0); for (const m of piece.meshes) m.position.set(O[0] - this.O[0], O[1] - this.O[1], O[2] - this.O[2]); this.pieces.set(no, piece); this.dirty = true;
  }
  dress(road, piece, i0) {
    const R = dice(piece.no * 97 + 5), len = PIECE * STEP, s0 = i0 * STEP, place = placeAt(s0 + 1), O = piece.O, half = Math.PI;
    const put = (kind, along, out, { turn = 0, size = 1, colour = '#ffffff', y, on, sea, air = 0 } = {}) => {
      const q = road.sample(i0 + Math.min(PIECE, Math.max(0, Math.round(along / STEP)))), side = Math.sign(out) || 1, d = Math.abs(out) - HALF - 0.5; if (on !== true && (q.p[1] - q.g[1] > 0.5 || q.tag === 'near' && Math.abs(out) < 27 && kind !== 'scrub')) return; const inside = q.k * side; if (inside > 0.0015 && d > 0.6 / inside) return;
      const wx = q.g[0] + q.gr[0] * out, wz = q.g[2] + q.gr[2] * out, h = on === true ? q.p[1] + q.r[1] * out : y ?? q.g[1] - 0.35 + land(q.place, d - 2, side, wx, wz) + q.r[1] * clamp(out, -8, 8) + air; if (on !== true && !sea && h < SEA + 0.4) return; const a = Math.atan2(-q.f[2], q.f[0]) + turn, k = Array.isArray(size) ? size : [size, size, size]; M.compose(V.set(on === true ? q.p[0] + q.r[0] * out - O[0] : wx - O[0], h - O[1], wz - O[2]), Q.setFromAxisAngle(UP, a), S.set(...k)); const m = M.clone(); piece.props.push([kind, m, colour, s0 + along]);
      if (kind === 'fir' || kind === 'snowfir') piece.props.push(['firlog', m, '#ffffff', s0 + along]); if (kind === 'palm') piece.props.push(['palmlog', m, '#ffffff', s0 + along]); if (kind === 'lamp') { piece.props.push(['bulb', m, colour, s0 + along]); V.set(0, 7.2, -1.9).applyMatrix4(m); piece.glows.push([V.x, V.y, V.z, 7, colour, s0 + along]); } if (kind === 'torch') { V.set(0, 3.5, 0).applyMatrix4(m); piece.glows.push([V.x, V.y, V.z, 7, '#ff6a1e', s0 + along]); }
      if (kind === 'board') piece.props.push(['advert' + Math.floor(R() * ADS_UP), m, '#ffffff', s0 + along]); if (kind === 'gate') piece.props.push(['globe', m.clone().multiply(M2.makeTranslation(0, 17.9, 0)), '#ffffff', s0 + along]);
    };
    DRESS[place](put, R, len, this.lite); EXTRA[place](put, R, len, this.lite); const mid = road.sample(i0 + PIECE / 2);
    for (let i = 0; i < PIECE; i += 2) { const q = road.sample(i0 + i), high = q.p[1] - q.g[1]; if ((q.tag === 'bridge' || q.tag === 'span') && high > 0.6) for (const k of [-1, 1]) { const e = road.sample(i0 + i + 1), x = k * 7.6; M.set(e.f[0], e.u[0], e.r[0], e.p[0] + e.r[0] * x - O[0], e.f[1], e.u[1], e.r[1], e.p[1] + e.r[1] * x - O[1], e.f[2], e.u[2], e.r[2], e.p[2] + e.r[2] * x - O[2], 0, 0, 0, 1); piece.props.push(['rail', M.clone(), '#ffffff', s0 + i * STEP + 2]); } if (high > 3 && q.tag !== 'loop' && q.tag !== 'span' && i % 10 === 0) { M.compose(V.set(q.p[0] - O[0], q.p[1] - 0.4 - (q.tag === 'twist' ? Math.abs(q.r[1]) * 7 + (1 - Math.abs(q.u[1])) : 0), q.p[2] - O[2]), Q.setFromAxisAngle(UP, Math.atan2(-q.f[2], q.f[0])), ONE); if (q.tag !== 'twist' || q.u[1] > 0.93) piece.props.push(['leg', M.clone(), '#ffffff', s0 + i * STEP]); } }
    this.span(road, piece, i0);
    if (!mid.tag) { if (Math.abs(mid.k) > 0.0035) { const k = -Math.sign(mid.k); for (let i = 0; i < 4; i++) put('arrow', i * 10 + 3, k * 8.7, { turn: k * -0.15, size: mid.k > 0 ? [1, 1, -1] : [1, 1, 1] }); } else for (const k of [-1, 1]) put('post', 12, k * 8.4); if (R() < 0.3 && place !== 'city') put('board', 24, (R() < 0.5 ? -1 : 1) * 14.6, { turn: 0 }); }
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
  // The train crosses as you do.
  train(road, sim, dt) {
    const set = road.sets.find(q => q.kind === 'span' && q.end > sim.s - 30 && q.s < sim.s + 130); if (!set) { this.rail = null; return; } if (this.rail?.set !== set) this.rail = { set, at: 34 }; this.rail.at += dt * Math.max(20, sim.v * 0.72);
    for (let i = 0; i < 7; i++) { const s = set.s + this.rail.at - i * 11.4; if (s < set.s + 9 || s > set.end - 9 || s < sim.s - 30) continue; const q = road.at(s, {}), y = 4.62; M.makeBasis(X1.set(q.f[0], 0, q.f[2]).normalize(), UP, Z1.set(-q.f[2], 0, q.f[0]).normalize()); M.setPosition(q.p[0] + Z1.x * TRACK - this.O[0], y - this.O[1], q.p[2] + Z1.z * TRACK - this.O[2]); this.many[i ? 'wagon' : 'loco'].put(M, ['#ff2038', '#ffc400', '#19a8ff', '#2fdc5a', '#ff5fc0', '#ff7a1f', '#9a4dff'][i]); }
  }
  scrap(piece) { for (const m of piece.meshes) { this.group.remove(m); m.geometry.dispose(); } this.pieces.delete(piece.no); this.dirty = true; }
  clear() { for (const p of [...this.pieces.values()]) this.scrap(p); }
  // Put all the scenery into its lists again. Only when a piece came or went.
  fill(s) {
    for (const m of Object.values(this.props)) m.begin(); this.globe.begin(); this.halo.begin();
    for (const p of this.pieces.values()) { const dx = p.O[0] - this.O[0], dy = -this.O[1], dz = p.O[2] - this.O[2]; for (const [k, m, c, at] of p.props) { const to = k === 'globe' ? this.globe : this.props[k]; if (at < s - 30 || to.far && at - s > this.reach * to.far) continue; M.copy(m); M.elements[12] += dx; M.elements[13] += dy; M.elements[14] += dz; to.put(M, c); } for (const [x, y, z, w, c] of p.glows) this.halo.put(x + dx, y + dy, z + dz, w, c); }
    for (const m of Object.values(this.props)) m.done(); this.globe.done(); this.halo.done(); this.dirty = false;
  }
  // Where something on the road is drawn. yaw, pitch and roll are about its own middle.
  place(road, s, x, h, out, yaw = 0, pitch = 0, roll = 0, size = 1) {
    const q = road.at(s, this.tmp ||= {}); M2.set(q.f[0], q.u[0], q.r[0], q.p[0] + q.r[0] * x + q.u[0] * h - this.O[0], q.f[1], q.u[1], q.r[1], q.p[1] + q.r[1] * x + q.u[1] * h - this.O[1], q.f[2], q.u[2], q.r[2], q.p[2] + q.r[2] * x + q.u[2] * h - this.O[2], 0, 0, 0, 1);
    if (yaw || pitch || roll || size !== 1) M2.multiply(out.compose(V.set(0, 0, 0), Q.setFromEuler(E.set(roll, yaw, pitch, 'YZX')), S.setScalar(size))); return out.copy(M2);
  }

  // ---- every frame
  update(sim, dt) {
    const road = sim.road, s = sim.s; this.time += dt; wind.value = this.time; const here = road.at(s, {});
    let moved = null; if (Math.hypot(here.p[0] - this.O[0], here.p[2] - this.O[2]) > 1200 || this.road !== road) { moved = [here.p[0] - this.O[0], 0, here.p[2] - this.O[2]]; if (this.road !== road) { this.clear(); this.road = road; } this.O = [here.p[0], 0, here.p[2]]; for (const p of this.pieces.values()) for (const m of p.meshes) m.position.set(p.O[0] - this.O[0], 0, p.O[2] - this.O[2]); this.dirty = true; this.turnNo = (this.turnNo || 0) + 1; }
    const len = PIECE * STEP, a = Math.max(0, Math.floor((s - 26) / len)), b = Math.floor((s + this.reach) / len); for (const p of [...this.pieces.values()]) if (p.no < a || p.no > b + 1) this.scrap(p); let made = 0; for (let n = a; n <= b; n++) if (!this.pieces.has(n) && (this.pieces.size < 3 || made < 1 || n - a < 5)) { road.reach((n + 1) * len + 10); this.build(road, n); made++; } if (this.dirty) this.fill(s);
    this.things(sim, dt); this.air(sim, here, dt); return moved;
  }
  things(sim, dt) {
    const road = sim.road, all = [...Object.values(this.many), ...Object.values(this.powers), ...(this.models || []).flat(), ...this.sides.flat(), this.shadow]; for (const m of all) m.begin(); this.shine.begin(); this.stage.begin(sim, dt); this.kits.begin(); const near = ds => ds < 26 && !this.lite ? 0 : ds < 70 ? 1 : 2; const t = this.time, m = this.mm ||= new T.Matrix4();
    for (const q of sim.things) {
      const ds = q.s - sim.s; if (TRICKY[q.kind] && !(q.fly && q.gone)) { if (ds > -45 && ds < this.reach) this.stage.draw(q, ds, sim); continue; } if (q.gone && !q.stay && !q.fly || ds > this.reach - 15 || ds < -22) continue; let mat = m, up = 0; const flying = q.fly && q.gone;
      if (q.kind === 'coin') { this.place(road, q.s, q.x, q.h + 1.05, m, t * 3 + q.s * 0.12); this.many.coin.put(m); if (ds < 90 && !q.caught) this.blobAt(road, q.s, q.x, 0, 1, 1.5, m); continue; }
      if (q.kind === 'nitro') { this.place(road, q.s, q.x, 1.85 + Math.sin(t * 2.6 + q.id) * 0.18, m, t * 1.6, 0, 0.28); this.many.nitro.put(m); this.shine.put(m.elements[12], m.elements[13], m.elements[14], 6.5 + Math.sin(t * 6) * 0.7, '#2f7bff'); this.blobAt(road, q.s, q.x, 0, 2.2, 2.2, m); continue; }
      if (q.kind === 'power') { const bob = 1.75 + Math.sin(t * 2.6 + q.id) * 0.2 + (q.h || 0); this.place(road, q.s, q.x, bob, m, Math.sin(t * 1.6 + q.id) * 0.5, 0, 0); this.powers[q.p].put(m); this.shine.put(m.elements[12], m.elements[13], m.elements[14], 7.5 + Math.sin(t * 5) * 0.6, POWER[q.p]); this.blobAt(road, q.s, q.x, 0, 3, 3, m); continue; }
      const cop = q.kind === 'cop', car = q.kind === 'car' || cop, long = q.l;
      if (flying) { const f = q.fly, g = q.gone, h = Math.max(0, f.vh * g - 11 * g * g), low = q.h_ = h; this.place(road, q.s + (f.v - q.v) * g, q.x + f.vx * g, low + (q.kind === 'roller' ? 1.6 : 0) + (h > 0 ? 0.8 : 0), m, f.a * g, f.c * g, f.b * g); if (h <= 0 && g > 0.3) q.gone = 9; }
      else if (q.kind === 'roller') { this.place(road, q.s, q.x, 1.6, m, 0, 0, q.roll || 0); this.blobAt(road, q.s, q.x, 0, 5, 5, M); }
      else { const yaw = q.v ? -(q.side || 0) * 0.09 : 0; if (q.fall) up = q.h; this.place(road, q.s, q.x, up, m, q.parked ? Math.PI / 2 * (q.id % 2 ? 1 : -1) : yaw); if (ds < 170 && q.kind !== 'ramp' && q.kind !== 'pad') this.blobAt(road, q.s, q.x, 0, long * 1.25, q.w * 1.4, M); }
      if (TRICKY[q.kind]) { this.stage.put(q, m); continue; }
      if (cop) { if (!this.models) continue; this.models[this.kits.police(q, m, ds)][near(ds)].put(m, '#ffffff'); continue; }
      if (q.kind === 'lorry' && ds < 150) for (const n of this.sides[(q.look || 0) % 6]) n.put(m);
      if (car) { if (!this.models) continue; const no = q.look % this.models.length; this.kits.car(q, m, ds, no); this.models[no][near(ds)].put(m, q.look % 9 === 0 ? '#ffc400' : TINTS[(q.look >> 2) % TINTS.length]); } else { if (q.rolls && !flying) this.kits.lamps(q, m, ds, q.l / 2, q.l / 2, 1, 0.95); if (q.kind === 'ramper' && ds < 130) for (const k of [-1, 1]) this.kits.glow(m, -5.9, 0.25, k * 1.45, 1.8 + Math.sin(t * 9), '#19e0ff'); this.many[q.kind].put(m, q.kind === 'rock' || q.kind === 'roller' ? STONE[sim.place] : TINTS[(q.look || 0) % TINTS.length]); }
      if (q.v && !flying && lookAt(q.s).night && ds < 130 && ds > -5) for (const k of [-1, 1]) { const e = m.elements, l = -q.l / 2 - 0.1; this.shine.put(e[12] + e[0] * l + e[4] * 0.85 + e[8] * k * 0.7, e[13] + e[1] * l + e[5] * 0.85 + e[9] * k * 0.7, e[14] + e[2] * l + e[6] * 0.85 + e[10] * k * 0.7, 1.7, '#ff2414'); }
    }
    this.train(road, sim, dt); this.stage.done(sim); this.kits.done(); for (const q of all) q.done(); this.shine.done();
  }
  blobAt(road, s, x, h, l, w, out) { this.place(road, s, x, h + 0.04, out); out.scale(S.set(l, 1, w)); this.shadow.put(out); }
  // Light, fog and sky slide from one place into the next.
  air(sim, here, dt) {
    const L = lookAt(sim.s + 25), place = L.id, u = this.sky.material.uniforms, sea = this.seaMat.uniforms, fog = this.scene.fog; if (place !== this.wasPlace) { if (!this.wasPlace) this.mix = 1; else this.mix = 0; this.wasPlace = place; this.envFor(L); }
    this.mix = Math.min(1, this.mix + dt / 1.6); const k = this.mix >= 1 ? 1 : 1 - Math.exp(-dt * 3.2), to = (c, v) => c.lerp(C.set(v), k), num = (o, key, v) => { o[key] += (v - o[key]) * k; }; to(u.top.value, L.sky[0]); to(u.low.value, L.sky[1]); to(u.glow.value, L.sky[2]); to(u.d1.value, L.disc[0]); to(u.d2.value, L.disc[1]); to(this.grid.value, L.grid); to(u.haze.value, L.fog); to(fog.color, L.fog); u.sun.value.lerp(V.set(...L.sun).normalize(), k); num(u.cloud, 'value', L.cloud); u.night.value = L.night ? 1 : 0; u.t.value = this.time; to(this.sun.color, L.sunC); num(this.sun, 'intensity', L.sunK); to(this.hemi.color, L.hemi[0]); to(this.hemi.groundColor, L.hemi[1]); num(this.hemi, 'intensity', L.amb);
    fog.near = this.reach * 0.22; fog.far = this.reach * 0.94; to(sea.c.value, L.low); to(sea.sky.value, L.sky[1]); sea.lava.value = L.lava ? 1 : 0; sea.t.value = this.time; sea.fogColor.value.copy(fog.color); sea.fogNear.value = fog.near; sea.fogFar.value = fog.far; const x = here.p[0] - this.O[0], z = here.p[2] - this.O[2], y = here.p[1]; this.sea.position.set(x, SEA, z); sea.off.value.set(this.O[0] % 4096, this.O[2] % 4096);
    this.sky.position.set(x, 0, z); V.copy(u.sun.value); this.sun.target.position.set(x + here.f[0] * 14, y, z + here.f[2] * 14); this.sun.position.copy(this.sun.target.position).addScaledVector(V, 75); this.mats.advert.emissiveIntensity = L.night ? 0.9 : 0.22; this.night = !!L.night; this.weather.kind = L.falls || ''; this.storm(L, dt); if (this.time - (this.warmed || 0) > 1.5 && isNight(sim.s + LONG)) { this.warmed = this.time; for (let i = 0; i < 6; i++) { const W = lookAt((Math.floor(sim.s / LONG) + 1 + i) * LONG + 9); if (W.night && !this.envs[W.id]) { this.env(W); break; } } }
  }
  // Lightning now and then, with the thunder a moment behind it.
  storm(L, dt) { this.bolt = Math.max(0, this.bolt - dt * 2.4); if (dt && L.storm && (this.boltIn -= dt) < 0) { this.boltIn = 7 + Math.random() * 9; if (!this.calm) this.bolt = 1; this.onbolt?.(); } const k = this.bolt ** 2; this.sky.material.uniforms.bolt.value = k; if (k) this.hemi.intensity += k * 0.9; }
  // What shiny things reflect: this place's sky with long bright strips across it. Each is made once.
  env(L) {
    const place = L.id; if (!this.envs[place]) { const s = new T.Scene(), sky = this.makeSky(), u = sky.material.uniforms; u.top.value.set(L.sky[0]); u.low.value.set(L.sky[1]); u.glow.value.set(L.sky[2]); u.haze.value.set(L.fog); u.sun.value.set(...L.sun).normalize(); u.cloud.value = 0.2; const tone = c => new T.MeshBasicMaterial({ color: c, side: T.DoubleSide }), floor = new T.Mesh(new T.CircleGeometry(400, 24).rotateX(-Math.PI / 2), tone(new T.Color(L.bounce).multiplyScalar(0.5))), rim = new T.Mesh(new T.CylinderGeometry(200, 200, 40, 24, 1, true), tone(new T.Color(L.bounce).multiplyScalar(0.3))), strips = [[-70, 46], [60, 30], [150, 18]].map(([z, w]) => { const m = new T.Mesh(new T.PlaneGeometry(330, w), tone(new T.Color(L.sky[2]).lerp(new T.Color('#fff'), 0.55).multiplyScalar(2.6))); m.position.set(0, 130, z); m.lookAt(0, 0, 0); return m; }); floor.position.y = -6; rim.position.y = 8; s.add(sky, floor, rim, ...strips); this.pm ||= new T.PMREMGenerator(this.renderer); this.envs[place] = this.pm.fromScene(s, 0.04, 0.5, 500).texture; for (const m of [sky, floor, rim, ...strips]) { m.geometry.dispose(); m.material.dispose(); } }
    return this.envs[place];
  }
  envFor(L) {
    if (typeof L === 'string') L = LOOKS[L]; const e = this.env(L); for (const m of [this.cars, this.gloss, this.toy, this.gold, this.mats.shiny, this.globe.m.material, ...Object.values(this.powers).map(p => p.m.material)]) { m.envMap = e; m.envMapIntensity = 0.8; } this.onenv?.(e, !!L.night);
  }
}
const TINTS = ['#ff2038', '#1a6dff', '#ffc400', '#ffffff', '#12b85a', '#3b2bd6', '#ff7a1f', '#a02cff', '#00c2d4', '#ff4fa8', '#9be02a'], STONE = { canyon: '#e0703a', alpine: '#a39c94', city: '#8f83d8', beach: '#e0b070', snow: '#a9c0ee', inferno: '#7a4238' };
