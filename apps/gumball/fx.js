// Fire, smoke, sparks and dust. Every puff is a little square that faces the camera, coloured by its age, in one draw.
// An explosion is built in layers: a white flash, a fast fireball, slow dark smoke, sparks, a shock ring and a burst of light.
import * as T from './vendor/three.js';
import { linear } from './nature.js';

const N = 640, FIRE = 0, SMOKE = 1, SPARK = 2, RING = 3, FLASH = 4, DROP = 5, STAR = 6, JET = 7;     // JET is fire in any colour: `r`, `gg` and `b` as they look on screen
export class Fx {
  constructor(scene) {
    const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position);
    this.a = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.b = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.c = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4);
    g.setAttribute('a', this.a); g.setAttribute('b', this.b); g.setAttribute('c', this.c); g.instanceCount = N;
    this.mesh = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { linear }, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 a,b,c;varying vec2 u;varying vec4 k;varying vec3 tint;void main(){u=position.xy*2.;k=b;tint=c.rgb;vec4 p=viewMatrix*vec4(a.xyz,1.);vec2 q=position.xy;
        if(b.y>2.5&&b.y<3.5){vec4 w=viewMatrix*vec4(a.xyz+vec3(q.x,0.,q.y)*a.w,1.);gl_Position=projectionMatrix*w;return;}
        if(b.y>1.5&&b.y<2.5){q.x*=c.a;}
        float s=sin(b.z),o=cos(b.z);p.xy+=mat2(o,s,-s,o)*q*a.w;p.z+=b.y<1.5||b.y>6.5?a.w*.25:0.;gl_Position=projectionMatrix*p;}`,
      fragmentShader: `uniform float linear;varying vec2 u;varying vec4 k;varying vec3 tint;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void main(){float t=k.x,r=length(u),z=k.w*41.;if(t>=1.)discard;vec4 o;
          float e=n(u*2.1+z)*.55+n(u*4.6+z*1.7)*.3+n(u*9.+z)*.15;
          if(k.y<.5){float d=smoothstep(1.,.25,r+(e-.5)*1.1+t*.35);float hot=clamp(d*1.5-t*1.25+(e-.5)*.7,0.,1.);
            vec3 f=mix(vec3(.05,.035,.03),vec3(.95,.2,.02),smoothstep(0.,.3,hot));f=mix(f,vec3(1.6,.75,.12),smoothstep(.25,.6,hot));f=mix(f,vec3(2.,1.7,1.05),smoothstep(.6,1.,hot));
            float al=d*(1.-smoothstep(.55,1.,t));o=vec4(f*al,al*mix(.9,.35,hot));}
          else if(k.y<1.5){float d=smoothstep(1.,.15,r+(e-.5)*1.0);float al=d*(1.-t)*(1.-t*.4)*smoothstep(0.,.08,t)*.75;vec3 f=tint*(.62+.6*e+.22*u.y);o=vec4(f*al,al);}
          else if(k.y<2.5){float d=smoothstep(1.,.0,abs(u.y))*smoothstep(1.,.2,abs(u.x))*(1.-t);o=vec4(mix(vec3(1.6,.5,.08),vec3(2.,1.6,.9),1.-t)*d,0.);}
          else if(k.y<3.5){float d=smoothstep(.16,0.,abs(r-.82))*(1.-t);o=vec4(vec3(1.,.85,.65)*d*.7,d*.1);}
          else if(k.y<4.5){float d=pow(max(0.,1.-r),2.)*(1.-t);o=vec4(vec3(2.2,1.8,1.2)*d*1.6,0.);}
          else if(k.y<5.5){float d=smoothstep(1.,.5,r)*(1.-t*t);o=vec4(mix(tint,vec3(1.),smoothstep(.6,.0,length(u-vec2(-.3,.4))))*d,d)*.85;}
          else if(k.y>6.5){float d=smoothstep(1.,.25,r+(e-.5)*1.1+t*.35);float hot=clamp(d*1.5-t*1.25+(e-.5)*.7,0.,1.);
            vec3 f=mix(tint*.35,tint*1.05,smoothstep(0.,.35,hot));f=mix(f,tint*1.75+.06,smoothstep(.35,.75,hot));f=mix(f,tint*1.7+.5,smoothstep(.85,1.,hot));
            float al=d*(1.-smoothstep(.55,1.,t));o=vec4(f*al,al*mix(.9,.5,hot));}
          else{float d=pow(max(0.,1.-r),2.2)*(1.-t*t);o=vec4((tint*1.7+pow(max(0.,1.-r),8.))*d*(1.+.5*sin(t*60.+k.w*40.)),0.);}
          if(linear>.5){float q=max(o.a,.0001);o.rgb=o.a>.02?pow(max(o.rgb/q,0.),vec3(2.2))*q*(k.y<.5?.42:k.y>6.5?.6:1.):pow(max(o.rgb,0.),vec3(1.8))*1.6;}gl_FragColor=o;
        }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; scene.add(this.mesh);
    this.light = new T.PointLight('#ff9a3c', 0, 60, 1.6); scene.add(this.light);
    this.p = Array.from({ length: N }, () => ({ t: 1, life: 1, kind: 0, x: 0, y: 0, z: 0, s: 0, vx: 0, vy: 0, vz: 0, grow: 0, a: 0, w: 0, g: 0, drag: 0, seed: 0, wait: 0, r: 1, gg: 1, b: 1 })); this.at = 0; this.queue = []; this.shells = []; this.shake = 0; this.floor = -60;
    for (let i = 0; i < N; i++) this.b.setX(i, 1);
  }
  add(kind, x, y, z, o) { const p = this.p[this.at = (this.at + 1) % N]; Object.assign(p, { t: 0, life: 1, kind, x, y, z, s: 1, vx: 0, vy: 0, vz: 0, grow: 0, a: Math.random() * 6.3, w: (Math.random() - 0.5) * 1.5, g: 0, drag: 1.5, seed: Math.random(), wait: 0, r: 0.5, gg: 0.5, b: 0.5 }, o); return p; }
  dust(x, y, z, n = 5, o = {}) { const r = () => Math.random() - 0.5, [cr, cg, cb] = (o.tint || [0.62, 0.56, 0.48]).map(v => v * (this.dim || 1)); for (let i = 0; i < n; i++) this.add(SMOKE, x + r() * 0.8, y, z + r() * 1.4, { life: 0.5 + Math.random() * 0.5, s: (o.size || 0.7) * 0.8 * (0.7 + Math.random() * 0.6), grow: 2.2, vx: (o.vx || 0) + r() * 2, vy: 0.7 + Math.random(), vz: r() * 2, r: cr, gg: cg, b: cb }); }
  sparks(x, y, z, n = 8, power = 7, vx = 0) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, u = Math.random(); this.add(SPARK, x, y, z, { life: 0.3 + Math.random() * 0.7, s: 0.05 + Math.random() * 0.06, long: 10, vx: vx + Math.cos(a) * power * (0.4 + u), vy: power * (0.3 + Math.random()), vz: Math.sin(a) * power * (0.4 + u), g: 14, drag: 0.6 }); } }
  // `k` is how big: a barrel is 1, a car about 1.3, the finish 2.
  explode(x, y, z, k = 1) {
    const r = () => Math.random() - 0.5;
    this.add(FLASH, x, y, z, { life: 0.13, s: 5.5 * k, grow: 14 * k }); this.add(RING, x, Math.max(y - 0.5, this.floor + 0.1), z, { life: 0.42, s: 1.5, grow: 34 * k, a: 0, w: 0, drag: 0 });
    for (let i = 0; i < 15 * k; i++) { const a = Math.random() * 6.3, q = (1.5 + Math.random() * 6) * k; this.add(FIRE, x + r() * k, y + r() * k * 0.7, z + r() * k, { life: 0.5 + Math.random() * 0.5, s: (1.1 + Math.random() * 1.5) * k, grow: 3.2 * k, vx: Math.cos(a) * q, vy: 1.5 + Math.random() * 6 * k, vz: Math.sin(a) * q, drag: 3.6 }); }
    for (let i = 0; i < 12 * k; i++) { const g = 0.09 + Math.random() * 0.1; this.add(SMOKE, x + r() * 2 * k, y + Math.random() * k, z + r() * 2 * k - 0.6, { wait: 0.1 + Math.random() * 0.22, life: 1.5 + Math.random() * 1.4, s: (1.5 + Math.random()) * k, grow: 1.9 * k, vx: r() * 4 * k, vy: 2.6 + Math.random() * 3 * k, vz: r() * 4 * k, drag: 1.3, r: g, gg: g * 0.95, b: g * 0.92 }); }
    this.sparks(x, y, z, Math.round(26 * k), 11 * Math.sqrt(k)); this.light.position.set(x, y + 1.5, z + 1); this.lit = 1; this.glow = 420 * k; this.shake = Math.min(1.6, this.shake + 0.8 * k);
    for (let i = 0; i < 2; i++) this.queue.push({ t: 0.1 + i * 0.13, x: x + r() * 3 * k, y: y + Math.random() * 1.4, z: z + r() * 2 * k, k: k * 0.5 });     // smaller blasts rolling out of the big one
  }
  // Through a pool: a sheet of drops thrown up on both sides.
  splash(x, y, z, vx = 8) { const r = () => Math.random() - 0.5; for (let i = 0; i < 70; i++) { const side = i % 2 ? 1 : -1; this.add(DROP, x + r() * 3, y + 0.2, z + side * (0.5 + Math.random()), { life: 0.7 + Math.random() * 0.7, s: 0.08 + Math.random() * 0.2, vx: vx * (0.2 + Math.random() * 0.6), vy: 4 + Math.random() * 8, vz: side * (2 + Math.random() * 6), g: 17, drag: 0.4, r: 0.62, gg: 0.85, b: 0.98 }); } this.dust(x, y, z, 10, { tint: [0.85, 0.93, 1], size: 1.5, vx: vx * 0.3 }); }
  // Fireworks: shells that climb, then burst.
  fireworks(x, y, z, n = 6) { for (let i = 0; i < n; i++) this.shells.push({ t: 0.15 + i * 0.32, x: x + 5 + (i % 3) * 5 + Math.random() * 3, y: y + 1, z: z - 6 - Math.random() * 7, up: 0.3 + Math.random() * 0.15, c: [[1, 0.25, 0.2], [0.3, 0.75, 1], [1, 0.8, 0.2], [0.45, 1, 0.4], [1, 0.4, 0.85]][i % 5] }); }
  shell(q, dt) { q.t -= dt; if (q.t > 0) return true; q.up -= dt; q.y += 17 * dt; if (Math.random() < dt * 60) this.add(STAR, q.x, q.y, q.z, { life: 0.4, s: 0.5, r: 1, gg: 0.7, b: 0.3, drag: 3 }); if (q.up > 0) return true; const [r, gg, b] = q.c; this.add(FLASH, q.x, q.y, q.z, { life: 0.12, s: 6, grow: 10 }); for (let i = 0; i < 54; i++) { const a = i * 2.4, e = Math.acos(1 - 2 * (i + 0.5) / 54), v = 8.5 + Math.random() * 1.5; this.add(STAR, q.x, q.y, q.z, { life: 1 + Math.random() * 0.5, s: 0.55, grow: -0.2, vx: Math.sin(e) * Math.cos(a) * v, vy: Math.cos(e) * v + 1.5, vz: Math.sin(e) * Math.sin(a) * v, g: 3.2, drag: 1.7, r, gg, b }); } this.onburst?.(); return false; }
  burn(x, y, z, k = 0.6) { this.add(FIRE, x, y, z, { life: 0.35 + Math.random() * 0.3, s: k, grow: 0.8, vy: 2.4, drag: 1 }); if (Math.random() < 0.35) this.add(SMOKE, x, y + 0.6, z, { life: 1.1, s: k * 1.3, grow: 1.5, vy: 3, r: 0.1, gg: 0.1, b: 0.1 }); }
  update(dt) {
    for (const q of this.queue) if ((q.t -= dt) <= 0) for (let i = 0; i < 6; i++) this.add(FIRE, q.x, q.y, q.z, { life: 0.4 + Math.random() * 0.4, s: q.k * 2, grow: 4 * q.k, vx: (Math.random() - 0.5) * 7, vy: 2 + Math.random() * 5, vz: (Math.random() - 0.5) * 7, drag: 3 });
    this.queue = this.queue.filter(q => q.t > 0); this.shells = this.shells.filter(q => this.shell(q, dt));
    this.p.forEach((p, i) => {
      if (p.t >= 1) { if (this.b.getX(i) < 1) this.b.setX(i, 1), this.a.setW(i, 0); return; }
      if (p.wait > 0) { p.wait -= dt; this.b.setX(i, 1); return; }
      p.t = Math.min(1, p.t + dt / p.life); const d = Math.exp(-p.drag * dt); p.vx *= d; p.vz *= d; p.vy = p.vy * d - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.s += p.grow * dt; p.a += p.w * dt;
      if (p.kind === SPARK && p.y < this.floor + 0.05) { p.y = this.floor + 0.05; p.vy *= -0.4; }
      this.a.setXYZW(i, p.x, p.y, p.z, p.s); this.b.setXYZW(i, p.t, p.kind, p.kind === SPARK ? Math.atan2(p.vy, p.vz + p.vx * 0.05) : p.a, p.seed); this.c.setXYZW(i, p.r, p.gg, p.b, p.kind === SPARK ? 5 + Math.hypot(p.vx, p.vy) * 0.8 : 1);
    });
    this.a.needsUpdate = this.b.needsUpdate = this.c.needsUpdate = true;
    this.lit = Math.max(0, (this.lit || 0) - dt * 2.6); this.light.intensity = (this.glow || 0) * this.lit * this.lit; this.shake = Math.max(0, this.shake - dt * 1.9);
  }
  // Everything jumps back with the world when its origin moves.
  shift(x, y, z) { for (const p of this.p) { p.x -= x; p.y -= y; p.z -= z; } for (const q of this.queue) { q.x -= x; q.y -= y; q.z -= z; } this.light.position.x -= x; this.light.position.z -= z; }
  clear() { for (const p of this.p) p.t = 1; this.queue = []; this.shells = []; this.lit = this.shake = 0; }
}
