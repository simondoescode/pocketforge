// Everything that is drawn apart from the fruit itself: the place behind, the blade, the juice, and the finishing pass.
import * as T from './vendor/three.js';
import { LIGHT, Piece, noiseTexture } from './fruit.js';
import { FRUIT } from './shapes.js';

const FLAT = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
// Each place: its lights, and a picture painted once in a shader and kept.
const LOOK = {
  slate: { key: [1.25, 1.2, 1.12], rim: [0.95, 1.05, 1.25], sky: [0.2, 0.21, 0.24], ground: [0.05, 0.05, 0.055], dir: [-0.5, 0.72, 0.5], n: 0 },
  orchard: { key: [1.45, 1.08, 0.66], rim: [1.35, 0.95, 0.5], sky: [0.24, 0.25, 0.24], ground: [0.09, 0.08, 0.04], dir: [0.62, 0.5, 0.42], rimDir: [-0.85, 0.35, -0.35], n: 1 },
  market: { key: [1.4, 1.32, 1.18], rim: [1.2, 1.0, 0.8], sky: [0.3, 0.31, 0.34], ground: [0.13, 0.1, 0.075], dir: [-0.3, 0.88, 0.4], n: 2 },
  monsoon: { key: [0.92, 1.08, 1.2], rim: [0.7, 1.05, 1.2], sky: [0.17, 0.22, 0.26], ground: [0.03, 0.06, 0.065], dir: [-0.2, 0.75, 0.62], n: 3 },
  midnight: { key: [1.6, 1.28, 0.92], rim: [0.4, 0.6, 1.25], sky: [0.07, 0.09, 0.16], ground: [0.03, 0.03, 0.05], dir: [-0.35, 0.6, 0.72], n: 4 },
};
const PAINT = `precision highp sampler3D;varying vec2 v;uniform sampler3D uNoise;uniform float asp;uniform int n;
vec3 C(float r,float g,float b){return pow(vec3(r,g,b)/255.,vec3(2.2));}
float N(vec2 p,float z){return texture(uNoise,vec3(p*.12,z)).r*.6+texture(uNoise,vec3(p*.31,z+.3)).g*.4;}
vec3 R(float i){return fract(sin(vec3(i*12.9898,i*78.233,i*37.719))*43758.5453);}
float disc(vec2 p,float r){float d=length(p)/r;return smoothstep(1.,.9,d)*(.72+.28*smoothstep(.5,.96,d));}
vec3 lights(vec2 p,float seed,float lo,float hi,float size,vec3 a,vec3 b,float amt){vec3 c=vec3(0.);for(int i=0;i<46;i++){vec3 r=R(float(i)+seed);vec3 q=R(float(i)*1.7+seed+9.);vec2 at=vec2((r.x-.5)*asp*1.3,mix(lo,hi,r.y)-.5);c+=mix(a,b,q.x)*disc(p-at,size*(.45+q.y))*amt*(.25+q.z*q.z);}return c;}
void main(){vec2 p=(v-.5)*vec2(asp,1.);vec3 c;
 if(n==0){float g=N(p*7.,.1),h=texture(uNoise,vec3(p*3.,.6)).b,s=texture(uNoise,vec3(p*vec2(.5,1.6)+g*.12,.2)).r;c=mix(C(30.,32.,36.),C(62.,65.,70.),g*.6+s*.5);c*=.75+.5*h;c*=.28+1.5*exp(-dot(p-vec2(-.08,.14),p-vec2(-.08,.14))*5.);}
 else if(n==1){float y=v.y,m=N(p*3.,.2);c=mix(C(58.,60.,28.),C(255.,206.,120.),smoothstep(.1,.8,y+m*.2-.1));c=mix(c,C(255.,236.,180.),exp(-dot(p-vec2(.2,.24),p-vec2(.2,.24))*16.));for(int i=0;i<5;i++){vec3 r=R(float(i)+3.);float x=(r.x-.5)*asp*1.4;c=mix(c,C(70.,52.,30.),smoothstep(.035+r.y*.02,.0,abs(p.x-x-m*.05+.03))*.55*smoothstep(.0,.3,y));}
  c=mix(c,C(66.,78.,26.),smoothstep(.52,.68,N(p*8.,.7)+(y-.62)*.7)*.75);c+=lights(p,1.,.35,1.05,.026,C(255.,200.,90.),C(180.,190.,70.),.3);c=mix(c,C(40.,50.,18.),smoothstep(.28,.0,y+m*.1)*.8);c*=.62;}
 else if(n==2){float y=v.y;c=mix(C(96.,70.,52.),C(150.,140.,130.),smoothstep(0.,.7,y));float w=sin((p.x*1.+p.y*.12)*46.);c=mix(c,mix(C(222.,70.,52.),C(250.,238.,216.),smoothstep(-.5,.5,w)),smoothstep(.735,.765,y+.018*cos(p.x*46.))*.95);c*=mix(1.,.45,smoothstep(.76,.60,y)*smoothstep(.3,.6,y));
  for(int i=0;i<60;i++){vec3 r=R(float(i)+40.),q=R(float(i)*2.3);float row=floor(r.y*4.);vec2 at=vec2((r.x-.5)*asp*1.3,-.44+row*.085);vec3 k=row<1.?C(226.,120.,24.):row<2.?C(120.,160.,40.):row<3.?C(196.,40.,40.):C(236.,196.,50.);c=mix(c,k*(.3+q.y*.55),smoothstep(1.,.45,length(p-at)/.05)*.75);}c+=lights(p,7.,.5,1.,.022,C(255.,226.,170.),C(255.,180.,110.),.4);c*=.5;}
 else if(n==3){float y=v.y,m=N(p*3.,.4);c=mix(C(14.,30.,34.),C(74.,108.,112.),smoothstep(.0,.9,y*.8+m*.35));c=mix(c,C(16.,44.,34.),smoothstep(.5,.66,N(p*vec2(9.,5.),.9)+(.5-y)*.25)*.7);c+=lights(p,3.,.15,.8,.03,C(110.,200.,196.),C(255.,176.,100.),.16);c*=.62;}
 else{float y=v.y,m=N(p*3.,.5);c=mix(C(16.,20.,38.),C(30.,42.,78.),y*.7+m*.4);c+=lights(p,5.,.08,.62,.028,C(255.,170.,80.),C(90.,140.,255.),.2);c*=.5;}
 gl_FragColor=vec4(c,1.);}`;
const rt = (w, h, o = {}) => new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, depthBuffer: false, ...o });
const flat = (uniforms, fragmentShader, o = {}) => new T.ShaderMaterial({ uniforms, vertexShader: FLAT, fragmentShader, depthTest: false, depthWrite: false, ...o });

const DROPS = 640;
class Juice {
  constructor(room) {
    this.a = Array.from({ length: DROPS }, () => ({ life: 0 })); this.next = 0; const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.getAttribute('position'));
    this.at = new T.InstancedBufferAttribute(new Float32Array(DROPS * 4), 4); this.go = new T.InstancedBufferAttribute(new Float32Array(DROPS * 2), 2); this.tint = new T.InstancedBufferAttribute(new Float32Array(DROPS * 3), 3);
    for (const [n, a] of [['at', this.at], ['go', this.go], ['tint', this.tint]]) { a.setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); } g.instanceCount = 0; this.g = g;
    this.mesh = new T.Mesh(g, new T.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor,
      vertexShader: `attribute vec4 at;attribute vec2 go;attribute vec3 tint;varying vec2 q;varying vec3 c;void main(){q=position.xy;c=tint;float s=length(go);vec2 d=s>.01?go/s:vec2(1.,0.);float k=min(s*.055,1.7);vec2 o=d*position.x*(1.+k)+vec2(-d.y,d.x)*position.y/(1.+k*.35);gl_Position=projectionMatrix*viewMatrix*vec4(at.xyz+vec3(o*at.w,0.),1.);}`,
      fragmentShader: `varying vec2 q;varying vec3 c;void main(){float d=1.-dot(q,q);if(d<=0.)discard;d*=d;gl_FragColor=vec4(c*d,d);}` })); this.mesh.frustumCulled = false; room.add(this.mesh);
    this.cols = {}; for (const k in FRUIT) { const c = new T.Color(FRUIT[k].drop); this.cols[k] = [c.r, c.g, c.b]; }
  }
  drop(x, y, z, vx, vy, size, col, life = 1.6, stick = false) { const p = this.a[this.next]; this.next = (this.next + 1) % this.max; Object.assign(p, { x, y, z, vx, vy, size, col, life, full: life, stick }); }
  get max() { return this.cap || DROPS; }
  // A cut: a sheet of drops along the blade, strings that break into beads, and a few that land on the lens.
  burst(info) {
    const { b, dir, n, off, speed } = info, f = FRUIT[b.k], c = this.cols[b.k], amt = f.juice * (b.piece ? 0.35 : 1) * (this.cap ? 0.6 : 1), r = b.r, R = Math.random, cx = b.x + n[0] * off, cy = b.y + n[1] * off, push = Math.min(speed, 30) * 0.05;
    for (let i = 0; i < 15 * amt; i++) { const t = (R() * 2 - 1) * r * 0.85, s = R() < 0.5 ? -1 : 1, out = (0.6 + R() * R() * 5.5) * s, along = push * (0.4 + R() * 2.2) + t * 1.3; this.drop(cx + dir.x * t, cy + dir.y * t, 0.3, b.vx * 0.5 + dir.x * along + n[0] * out, b.vy * 0.5 + dir.y * along + n[1] * out + 0.8, r * (0.06 + R() * R() * 0.16), c); }
    for (let k = 0; k < 4 * amt; k++) { const t = (R() * 2 - 1) * r * 0.6, s = R() < 0.5 ? -1 : 1, a = 2 + R() * 4.5, al = push * (1 + R() * 2.5), N = 6 + Math.floor(R() * 5); for (let i = 0; i < N; i++) { const u = i / N; this.drop(cx + dir.x * t, cy + dir.y * t, 0.35, b.vx * 0.5 + (dir.x * al + n[0] * a * s) * (0.35 + u * 0.65), b.vy * 0.5 + (dir.y * al + n[1] * a * s) * (0.35 + u * 0.65) + 0.9, r * (0.05 + 0.055 * (u > 0.85 ? 1.9 : 1 - u * 0.4)), c, 1.3 + R() * 0.5); } }
    for (let i = 0; i < 8 * amt; i++) { const t = (R() * 2 - 1) * r * 0.8; this.drop(cx + dir.x * t, cy + dir.y * t, 0.2, b.vx + (R() - 0.5) * 1.4 + dir.x * push * 0.4, b.vy + (R() - 0.3) * 1.6, r * (0.14 + R() * 0.13), c, 0.5 + R() * 0.3); }   // the wet middle that joins the halves for a moment
  }
  lens(k, x, y, n) { for (let i = 0; i < n; i++) this.drop(x + (Math.random() - 0.5) * 3, y + (Math.random() - 0.5) * 3, 3, 0, 0, 0.08 + Math.random() * 0.16, this.cols[k], 2.4 + Math.random(), true); }
  step(dt, gravity) {
    let n = 0; const { at, go, tint } = this;
    for (const p of this.a) {
      if (p.life <= 0) continue; p.life -= dt; if (p.life <= 0 || p.y < -8) { p.life = 0; continue; }
      if (p.stick) { p.vy = -Math.max(0, p.full - p.life - 0.5) * p.size * 2.2; } else { p.vy -= gravity * dt; const d = 1 - dt * 0.55; p.vx *= d; p.vy *= d; }
      p.x += p.vx * dt; p.y += p.vy * dt; const left = Math.min(1, p.life / (p.stick ? 0.8 : 0.35)), s = p.size * (p.stick ? left : 0.4 + 0.6 * left) * 1.75;
      at.array.set([p.x, p.y, p.z, s], n * 4); go.array[n * 2] = p.stick ? 0 : p.vx; go.array[n * 2 + 1] = p.stick ? 0 : p.vy; tint.array.set(p.col, n * 3); n++;
    }
    this.g.instanceCount = n; this.live = n; if (n) for (const a of [at, go, tint]) a.needsUpdate = true;
  }
  clear() { for (const p of this.a) p.life = 0; }
}

const TRAIL = 26;
class Blade {
  constructor(scene) {
    this.pts = []; this.tint = new T.Color(1, 1, 1); this.pos = new T.BufferAttribute(new Float32Array(TRAIL * 6), 3); this.uv = new T.BufferAttribute(new Float32Array(TRAIL * 4), 2); this.g = new T.BufferGeometry(); for (const a of [this.pos, this.uv]) a.setUsage(T.DynamicDrawUsage); this.g.setAttribute('position', this.pos); this.g.setAttribute('uv', this.uv);
    const idx = []; for (let i = 0; i < TRAIL - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } this.g.setIndex(idx);
    this.mesh = new T.Mesh(this.g, new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { c: { value: this.tint } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      // A hollow-ground edge: bright line on one side, soft steel behind it, stained by the last juice.
      fragmentShader: `varying vec2 v;uniform vec3 c;void main(){float y=v.y,age=v.x,edge=exp(-pow((y-.62)*9.,2.)),steel=smoothstep(0.,.55,y)*smoothstep(1.,.62,y);vec3 k=vec3(2.6)*edge+mix(vec3(.55,.6,.68),c,.35)*steel*.8;float a=(edge*.95+steel*.45)*age*age;gl_FragColor=vec4(k*age*age,a*.85);}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 50; scene.add(this.mesh);
  }
  add(x, y, t) { const l = this.pts[this.pts.length - 1]; if (l && Math.hypot(l[0] - x, l[1] - y) < 0.05) return; this.pts.push([x, y, t]); if (this.pts.length > TRAIL) this.pts.shift(); }
  step(now) {
    this.pts = this.pts.filter(p => now - p[2] < 0.13); const n = this.pts.length; this.mesh.visible = n > 1; if (n < 2) return;
    for (let i = 0; i < n; i++) { const p = this.pts[i], a = this.pts[Math.max(0, i - 1)], b = this.pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, u = i / (n - 1), w = 0.13 * Math.sin(Math.min(1, u * 1.12) * Math.PI * 0.86 + 0.02) ** 0.8, age = Math.max(0, 1 - (now - p[2]) / 0.13); this.pos.setXYZ(i * 2, p[0] - dy / l * w, p[1] + dx / l * w, 0); this.pos.setXYZ(i * 2 + 1, p[0] + dy / l * w, p[1] - dx / l * w, 0); this.uv.setXY(i * 2, age, 0); this.uv.setXY(i * 2 + 1, age, 1); }
    this.pos.needsUpdate = this.uv.needsUpdate = true; this.g.setDrawRange(0, (n - 1) * 6);
  }
}

export class Stage {
  constructor(canvas) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); r.autoClear = false; LIGHT.uNoise.value = noiseTexture();
    this.scene = new T.Scene(); this.wet = new T.Scene(); this.cam = new T.PerspectiveCamera(20, 1, 1, 100); this.flatCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.flat = new T.Scene(); this.flat.add(this.quad);
    this.paint = flat({ uNoise: LIGHT.uNoise, asp: { value: 1 }, n: { value: 0 } }, PAINT); this.back = [rt(4, 4), rt(4, 4)]; this.mix = 1; this.shake = 0; this.rain = 0; this.punch = 0; this.t = 0;
    this.behind = flat({ a: { value: null }, b: { value: null }, m: { value: 1 }, t: { value: 0 }, rain: { value: 0 }, asp: { value: 1 }, off: { value: new T.Vector2() }, uLamp: LIGHT.uLamp, view: { value: new T.Vector2(1, 1) }, uFlash: LIGHT.uFlash },
      `varying vec2 v;uniform sampler2D a,b;uniform float m,t,rain,asp,uFlash;uniform vec2 off,view;uniform vec4 uLamp;float h(float x){return fract(sin(x*91.7)*4375.5);}
      void main(){vec2 u=(v-.5)*.94+.5+off;vec3 c=mix(texture2D(a,u).rgb,texture2D(b,u).rgb,m);if(rain>0.){for(int i=0;i<3;i++){float k=float(i),s=26.+k*18.,x=(v.x*asp+v.y*.05)*s,id=floor(x),r=h(id+k*17.),y=fract(v.y*(.55+k*.2)+t*(1.9+r*.9-k*.25)+r*7.);c+=vec3(.55,.75,.8)*smoothstep(.5,.0,abs(fract(x)-.5)*(3.2-k*.5))*smoothstep(.0,.03,y)*smoothstep(.16,.03,y)*step(.62,r)*rain*(.16-k*.03);}}
      vec2 d=(v-.5)*2.*view-uLamp.xy;c*=mix(1.,.22+1.5*smoothstep(uLamp.z*1.5,0.,length(d)),uLamp.w);c*=1.+uFlash*.5;gl_FragColor=vec4(c,1.);}`);
    const bg = new T.Mesh(this.quad.geometry, this.behind); bg.frustumCulled = false; bg.renderOrder = -100; this.scene.add(bg);
    this.juice = new Juice(this.wet); this.blade = new Blade(this.scene); this.pieces = new Map(); this.level = 0; this.main = rt(4, 4, { samples: 4, depthBuffer: true }); this.field = rt(4, 4); this.half = [rt(4, 4), rt(4, 4)]; this.small = [rt(4, 4), rt(4, 4)];
    this.pick = flat({ t: { value: null }, px: { value: new T.Vector2() } }, `varying vec2 v;uniform sampler2D t;uniform vec2 px;vec3 g(vec2 o){vec3 c=min(texture2D(t,v+o*px).rgb,vec3(9.));float l=max(c.r,max(c.g,c.b));return c*smoothstep(1.,2.4,l)/(1.+l*.15);}void main(){gl_FragColor=vec4((g(vec2(-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.)))*.25,1.);}`);
    this.blur = flat({ t: { value: null }, d: { value: new T.Vector2() } }, `varying vec2 v;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.3162;c+=(texture2D(t,v+d*3.23).rgb+texture2D(t,v-d*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}`);
    // The last pass turns the blobs of juice into one lit liquid, then adds glow and a film-like finish.
    this.last = flat({ t: { value: null }, f: { value: null }, a: { value: null }, b: { value: null }, fp: { value: new T.Vector2() }, wet: { value: 1 }, slow: { value: 0 }, hurt: { value: 0 }, dim: { value: 0 }, key: LIGHT.uKey, rim: LIGHT.uRim, kd: LIGHT.uKeyDir, uLamp: LIGHT.uLamp, view: this.behind.uniforms.view }, `varying vec2 v;uniform sampler2D t,f,a,b;uniform vec2 fp,view;uniform float wet,slow,hurt,dim;uniform vec3 key,rim,kd;uniform vec4 uLamp;
      vec3 film(vec3 c){c*=1.7;c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
      void main(){float r=length(v-.5);vec3 c=texture2D(t,v).rgb;
        if(wet>.5){vec4 q=texture2D(f,v);if(q.a>.12){vec2 g=vec2(min(texture2D(f,v+vec2(fp.x,0.)).a,1.6)-min(texture2D(f,v-vec2(fp.x,0.)).a,1.6),min(texture2D(f,v+vec2(0.,fp.y)).a,1.6)-min(texture2D(f,v-vec2(0.,fp.y)).a,1.6));
          vec3 n=normalize(vec3(-g*1.5,.55)),tint=q.rgb/q.a;float th=min(q.a,2.),m=smoothstep(.34,.56,q.a),lamp=mix(1.,.1+1.2*smoothstep(uLamp.z,0.,length((v-.5)*2.*view-uLamp.xy)),uLamp.w);
          vec3 under=texture2D(t,v+g*.05).rgb,l=under*mix(vec3(1.),tint,.55+.2*th)*1.05+tint*(key*(max(dot(n,kd),0.)*.42+.16)+rim*max(n.x,0.)*.25)*(.45+.35*th)*lamp;
          float s=pow(max(dot(n,normalize(kd+vec3(0.,0.,1.))),0.),70.);l+=key*s*3.*lamp+rim*pow(1.-n.z,3.)*.35*lamp;c=mix(c,l,m);}}
        c+=texture2D(a,v).rgb*.3+texture2D(b,v).rgb*.36;c=film(c);
        float y=dot(c,vec3(.3,.59,.11));c=mix(vec3(y),c,1.08-slow*.28);c=mix(c,c*c*(3.-2.*c),.18);c*=mix(vec3(1.),vec3(.88,.98,1.12),slow*.7);
        c*=1.-smoothstep(.36,.9,r)*(.5+slow*.3);c=mix(c,vec3(.75,.05,.04),hurt*smoothstep(.3,.85,r)*.45);c*=1.-dim;gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;}`);
    this.look = LOOK.slate; this.resize();
  }
  resize() {
    const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, [2, 1.6, 1.25, 1][this.level]); this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); const W = Math.floor(w * dpr), H = Math.floor(h * dpr);
    // On a phone held upright the view is as wide as it needs to be; on a wide screen it is as tall.
    const asp = w / h; this.H = asp < 0.62 ? Math.min(11, 4.9 / asp) : Math.max(6.6, 7.9 - (asp - 0.62) * 1.6); this.halfW = this.H * asp / 2; this.playW = Math.min(this.halfW, this.H * 0.62);
    this.cam.aspect = asp; this.cam.position.set(0, 0, this.H / 2 / Math.tan(this.cam.fov * Math.PI / 360)); this.cam.updateProjectionMatrix();
    this.main.setSize(W, H); const s = this.level > 1 ? 3 : 2; this.field.setSize(Math.ceil(W / s), Math.ceil(H / s)); for (const t of this.half) t.setSize(W >> 2, H >> 2); for (const t of this.small) t.setSize(W >> 4, H >> 4); this.last.uniforms.fp.value.set(1 / this.field.width, 1 / this.field.height).multiplyScalar(1.5);
    for (const t of this.back) t.setSize(Math.max(8, W >> 1), Math.max(8, H >> 1)); this.behind.uniforms.asp.value = this.paint.uniforms.asp.value = asp; this.behind.uniforms.view.value.set(this.halfW, this.H / 2); this.paintTo(this.back[0], this.look); this.paintTo(this.back[1], this.look); this.juice.cap = this.level > 1 ? 320 : 0; if (this.juice.next >= this.juice.max) this.juice.next = 0;
  }
  pass(mat, to) { this.quad.material = mat; this.r.setRenderTarget(to); this.r.render(this.flat, this.flatCam); }
  paintTo(t, look) { this.paint.uniforms.n.value = look.n; this.pass(this.paint, t); }
  place(id, now = false) { const look = LOOK[id]; if (look === this.look && !now) return; this.back.reverse(); this.from = this.look; this.look = look; this.paintTo(this.back[1], look); this.mix = now ? 1 : 0; this.light(this.mix); }
  light(m) { const a = this.from || this.look, b = this.look, k = (n, u) => u.setRGB(...a[n].map((v, i) => v + (b[n][i] - v) * m)); k('key', LIGHT.uKey.value); k('rim', LIGHT.uRim.value); k('sky', LIGHT.uSky.value); k('ground', LIGHT.uGround.value); const d = (n, dflt, u) => { const p = a[n] || dflt, q = b[n] || dflt; u.set(...p.map((v, i) => v + (q[i] - v) * m)).normalize(); }; d('dir', null, LIGHT.uKeyDir.value); d('rimDir', [0.85, 0.25, -0.35], LIGHT.uRimDir.value); }
  // Match what is drawn to the bodies in the round.
  sync(bodies) {
    const seen = new Set();
    for (const b of bodies) {
      seen.add(b.id); let p = this.pieces.get(b.id); if (!p) { p = Piece.take(b.k); p.set(b.planes, b.seed); this.scene.add(p.group); this.pieces.set(b.id, p); }
      const [x, y, z, w] = b.q, c = b.c, a = 2 * (y * c[2] - z * c[1]), e = 2 * (z * c[0] - x * c[2]), f = 2 * (x * c[1] - y * c[0]); p.place([b.x - (c[0] + w * a + y * f - z * e) * b.r, b.y - (c[1] + w * e + z * a - x * f) * b.r, b.z - (c[2] + w * f + x * e - y * a) * b.r], b.q, b.r);
    }
    for (const [id, p] of this.pieces) if (!seen.has(id)) { p.free(); this.pieces.delete(id); }
  }
  // Prepare every fruit's shaders while the loading screen is up, so the first cut doesn't stutter.
  async warm(kinds, tick) { for (let i = 0; i < kinds.length; i++) { const p = Piece.take(kinds[i]); p.set([[0, 1, 0, 0]], 1); p.place([0, 0, 0], [0, 0, 0, 1], 0.5); this.scene.add(p.group); try { await this.r.compileAsync(this.scene, this.cam); } catch {} this.r.setRenderTarget(this.main); this.r.render(this.scene, this.cam); p.free(); tick((i + 1) / kinds.length); await new Promise(r => setTimeout(r)); } }
  frame(dt, simDt, gravity, now) {
    this.t += simDt; if (this.mix < 1) { this.mix = Math.min(1, this.mix + dt / 1.2); this.light(this.mix); }
    this.shake = Math.max(0, this.shake - dt * 3.2); this.punch *= Math.exp(-dt * 9); LIGHT.uFlash.value *= Math.exp(-dt * 11); const L = this.last.uniforms, k = this.shake * this.shake * 0.16, ang = now * 47; this.cam.position.x = Math.sin(ang) * k; this.cam.position.y = Math.cos(ang * 1.31) * k; this.cam.position.z = this.H / 2 / Math.tan(this.cam.fov * Math.PI / 360) * (1 - this.punch);
    const u = this.behind.uniforms; u.a.value = this.back[0].texture; u.b.value = this.back[1].texture; u.m.value = this.mix; u.t.value = this.t; const rain = this.look.n === 3 ? 1 : 0; this.rain += (rain - this.rain) * Math.min(1, dt * 2); u.rain.value = this.rain < 0.02 ? 0 : this.rain; u.off.value.set(this.cam.position.x * 0.01 + Math.sin(now * 0.11) * 0.006, this.cam.position.y * 0.01);
    this.juice.step(simDt, gravity); this.blade.step(now); L.hurt.value *= Math.exp(-dt * 3); L.slow.value += ((this.slow ? 1 : 0) - L.slow.value) * Math.min(1, dt * 7); L.dim.value += ((this.dim || 0) - L.dim.value) * Math.min(1, dt * 5);
    const r = this.r; r.setRenderTarget(this.main); r.setClearColor(0, 1); r.clear(); r.render(this.scene, this.cam); L.wet.value = this.juice.live ? 1 : 0;
    if (this.juice.live) { r.setRenderTarget(this.field); r.setClearColor(0, 0); r.clear(); r.render(this.wet, this.cam); }
    const glow = this.level < 3; if (glow) { this.pick.uniforms.t.value = this.main.texture; this.pick.uniforms.px.value.set(1 / this.main.width, 1 / this.main.height); this.pass(this.pick, this.half[0]); this.soften(this.half, this.half[0]); this.soften(this.small, this.half[0]); } else { for (const t of [this.half[0], this.small[0]]) { r.setRenderTarget(t); r.clear(); } }
    L.t.value = this.main.texture; L.f.value = this.field.texture; L.a.value = this.half[0].texture; L.b.value = this.small[0].texture; this.pass(this.last, null);
  }
  soften([a, b], from) { const u = this.blur.uniforms; u.t.value = from.texture; u.d.value.set(1 / a.width, 0); this.pass(this.blur, b); u.t.value = b.texture; u.d.value.set(0, 1 / a.height); this.pass(this.blur, a); }
}
export { LIGHT };
