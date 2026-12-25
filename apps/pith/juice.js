// Juice. Three things together: drops that melt into one another, thin sheets that tear into threads, and fine spray.
// Drops and sheets are drawn as soft weights into a small picture of their own, which the last pass turns into liquid.
import * as T from './vendor/three.js';
import { LIGHT } from './fruit.js';
import { FRUIT } from './shapes.js';

const R = Math.random, COLS = {};
for (const k in FRUIT) { const c = new T.Color(FRUIT[k].drop); COLS[k] = [c.r, c.g, c.b]; }
// A flat square drawn many times, with a few numbers for each copy.
function copies(most, names) {
  const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(2, 2), out = { g }; g.index = q.index; g.setAttribute('position', q.getAttribute('position')); g.instanceCount = 0;
  for (const n in names) { const a = out[n] = new T.InstancedBufferAttribute(new Float32Array(most * names[n]), names[n]); a.setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); }
  out.show = n => { g.instanceCount = n; if (n) for (const k in names) out[k].needsUpdate = true; }; return out;
}
const FIELD = { depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor };

const DROPS = 900;
export class Juice {
  constructor(room) {
    this.a = Array.from({ length: DROPS }, () => ({ life: 0 })); this.next = 0; Object.assign(this, copies(DROPS, { at: 4, go: 2, tint: 3 })); this.cols = COLS;
    this.mesh = new T.Mesh(this.g, new T.ShaderMaterial({ ...FIELD,
      vertexShader: `attribute vec4 at;attribute vec2 go;attribute vec3 tint;varying vec2 q;varying vec3 c;void main(){q=position.xy;c=tint;float s=length(go);vec2 d=s>.01?go/s:vec2(1.,0.);float k=min(s*.055,1.7);vec2 o=d*position.x*(1.+k)+vec2(-d.y,d.x)*position.y/(1.+k*.35);gl_Position=projectionMatrix*viewMatrix*vec4(at.xyz+vec3(o*at.w,0.),1.);}`,
      fragmentShader: `varying vec2 q;varying vec3 c;void main(){float d=1.-dot(q,q);if(d<=0.)discard;d*=d;gl_FragColor=vec4(c*d,d);}` })); this.mesh.frustumCulled = false; room.add(this.mesh);
  }
  get max() { return this.cap || DROPS; }
  drop(x, y, z, vx, vy, size, col, life = 1.6) { const p = this.a[this.next]; this.next = (this.next + 1) % this.max; Object.assign(p, { x, y, z, vx, vy, size, col, life, full: life, land: this.counter && R() < 0.4 ? this.counter() : 0 }); }
  // A cut: drops thrown out of the far side the way the blade went, and strings that break into beads.
  burst(info) {
    const { b, dir, n, off, speed } = info, f = FRUIT[b.k], c = COLS[b.k], amt = f.juice * (b.piece ? 0.35 : 1) * (this.cap ? 0.6 : 1), r = Math.min(1.3, b.r) * (b.piece ? 0.8 : 1), cx = b.x + n[0] * off, cy = b.y + n[1] * off, push = Math.min(speed, 30) * 0.05;
    for (let i = 0; i < 22 * amt; i++) { const u = R(), sp = 3 + u * u * 12, a = (R() - 0.5) * (1.2 - u * 0.8), c0 = Math.cos(a), s0 = Math.sin(a), dx = dir.x * c0 - dir.y * s0, dy = dir.y * c0 + dir.x * s0, t = r * (0.2 + R() * 0.6); this.drop(cx + dir.x * t, cy + dir.y * t, 0.3, b.vx * 0.4 + dx * sp, b.vy * 0.4 + dy * sp + 0.6, r * (0.03 + (1 - u) * R() * 0.085), c, 1.5); }
    for (let i = 0; i < 20 * amt; i++) { const t = (R() * 2 - 1) * r * 0.85, s = R() < 0.5 ? -1 : 1, out = (0.6 + R() * R() * 6) * s, along = push * (0.4 + R() * 2.2) + t * 1.3; this.drop(cx + dir.x * t, cy + dir.y * t, 0.3, b.vx * 0.5 + dir.x * along + n[0] * out, b.vy * 0.5 + dir.y * along + n[1] * out + 0.8, r * (0.035 + R() ** 3 * 0.12), c); }
    for (let k = 0; k < 4 * amt; k++) { const t = (R() * 2 - 1) * r * 0.6, s = R() < 0.5 ? -1 : 1, a = 2 + R() * 4.5, al = push * (1 + R() * 2.5), N = 8 + Math.floor(R() * 6); for (let i = 0; i < N; i++) { const u = (i + R() * 0.9) / N; this.drop(cx + dir.x * t, cy + dir.y * t, 0.35, b.vx * 0.5 + (dir.x * al + n[0] * a * s) * (0.5 + u * 0.5), b.vy * 0.5 + (dir.y * al + n[1] * a * s) * (0.5 + u * 0.5) + 0.9, r * (0.022 + R() * 0.03 + 0.03 * (u > 0.88 ? 1.6 : 0.3)), c, 1.2 + R() * 0.5); } }
  }
  // Halves keep dripping from their lowest wet edge for a second or so.
  drip(b, dt) {
    if (!(b.drip > 0) || b.vol < 0.08) return; const f = FRUIT[b.k]; b.drip -= dt * 0.75; if (R() > f.juice * b.drip * dt * 46) return;
    const r = b.r * Math.cbrt(b.vol) * 0.85, a = -Math.PI / 2 + (R() - 0.5) * 1.9; this.drop(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r, 0.2, b.vx * 0.75 + (R() - 0.5) * 0.4, b.vy * 0.75 - 0.2, 0.025 + R() * 0.035, COLS[b.k], 1.7);
  }
  step(dt, gravity) {
    let n = 0; const { at, go, tint } = this;
    for (const p of this.a) {
      if (p.life <= 0) continue; p.life -= dt; if (p.life <= 0 || p.y < -8) { p.life = 0; continue; }
      p.vy -= gravity * dt; const d = 1 - dt * 0.55; p.vx *= d; p.vy *= d; p.x += p.vx * dt; p.y += p.vy * dt; if (p.land && p.vy < 0 && p.y < p.land) { p.life = 0; this.onLand?.(p); continue; }
      at.array.set([p.x, p.y, p.z, p.size * (0.4 + 0.6 * Math.min(1, p.life / 0.35)) * 1.75], n * 4); go.array[n * 2] = p.vx; go.array[n * 2 + 1] = p.vy; tint.array.set(p.col, n * 3); n++;
    }
    this.show(n); this.live = n;
  }
  clear() { for (const p of this.a) p.life = 0; this.live = 0; }
}

// Sheets. kind 0 is a fan thrown forward by the blade, kind 1 is the web that joins two halves as they part.
const SHEETS = 26;
export class Sheets {
  constructor(room) {
    this.a = Array.from({ length: SHEETS }, () => ({ t: 1 })); this.next = 0; Object.assign(this, copies(SHEETS, { at: 4, turn: 4, tint: 4 }));
    this.mesh = new T.Mesh(this.g, new T.ShaderMaterial({ ...FIELD, uniforms: { uNoise: LIGHT.uNoise },
      vertexShader: `attribute vec4 at,turn,tint;varying vec2 q;varying vec3 c;varying float t,kind,seed;void main(){q=position.xy;c=tint.rgb;t=turn.w;kind=tint.a;seed=turn.z;vec2 d=turn.xy;vec2 s=kind>.5?vec2(at.z,at.w):vec2(at.w);vec2 o=d*q.x*s.x+vec2(-d.y,d.x)*q.y*s.y;gl_Position=projectionMatrix*viewMatrix*vec4(at.xy+o,.3,1.);}`,
      fragmentShader: `precision highp sampler3D;uniform sampler3D uNoise;varying vec2 q;varying vec3 c;varying float t,kind,seed;
      void main(){float k;
        if(kind<.5){float u=q.x*.5+.5,w=.10+u*(.72+.2*t),a=q.y/w;if(abs(a)>1.)discard;a+=(texture(uNoise,vec3(q*.35,seed+.7)).r-.5)*.3;
          vec4 f=texture(uNoise,vec3(a*.30,seed,.1)),g=texture(uNoise,vec3(a*.7,seed+.3,.4)),h=texture(uNoise,vec3(q.x*.55-t*.25,a*.6,seed));
          float grow=1.-(1.-t)*(1.-t),e=grow*(.40+.62*smoothstep(.2,.8,f.r)*(.6+.5*g.g))*(1.-.35*a*a),s=u-t*t*.85*(.7+.6*f.b);
          float film=smoothstep(e,e-.03,u)*smoothstep(0.,.06,s),rim=smoothstep(.055,.0,abs(u-e+.03));
          float web=abs(h.g-.5)*2.;float tear=smoothstep(t*1.15-.18,t*1.15+.10,h.r*.75+h.b*.35+.10-web*.18);
          k=film*tear*(.50+.35*h.b)*(1.-.45*t)+rim*smoothstep(0.,.06,s)*(.62+.5*g.g)*smoothstep(.72,.40,t);k*=smoothstep(1.,.86,abs(a))*smoothstep(1.,.72,t);}
        else{float x=q.x,env=sqrt(max(0.,1.-x*x)),y=q.y/max(env,.05);if(abs(y)>1.)discard;vec4 b=texture(uNoise,vec3(x*.3,y*.22,seed+.5));float wx=x+(b.r-.5)*.34*(1.-y*y);vec4 f=texture(uNoise,vec3(wx*.40,seed,.2)),g=texture(uNoise,vec3(wx*.95,y*.06,seed));
          float neck=1.-y*y,thin=neck*(.25+t*1.25),strand=smoothstep(.10+thin*.12,.0,abs(f.r-.5)*.8)*.75+smoothstep(.075,.0,abs(g.g-.5)*(.7+thin))*.62;
          float film=smoothstep(t*1.5-.05,t*1.5+.25,.42+y*y*.5+(g.b-.5)*1.2+(b.g-.5)*.8);k=(strand*(1.-.35*thin)*smoothstep(1.25,.5,t+neck*g.a*.8)+film*(.40+.3*b.b))*smoothstep(1.,.82,abs(y))*smoothstep(.0,.3,env)*smoothstep(1.,.7,t);}
        k=min(k,1.2);if(k<.02)discard;gl_FragColor=vec4(c*k,k);}` })); this.mesh.frustumCulled = false; room.add(this.mesh);
  }
  add(o) { Object.assign(this.a[this.next], { t: 0, seed: R(), z: 1, ...o }); this.next = (this.next + 1) % (this.few ? 12 : SHEETS); }
  burst(info) {
    const { b, dir, n, off, speed } = info, f = FRUIT[b.k], amt = f.juice, r = Math.min(1.5, b.r), c = COLS[b.k], cx = b.x + n[0] * off, cy = b.y + n[1] * off, go = 0.6 + Math.min(1, speed / 26) * 0.6; if (amt < 0.25) return;
    const fan = (a, size, sp, back) => { const x = dir.x * Math.cos(a) - dir.y * Math.sin(a), y = dir.y * Math.cos(a) + dir.x * Math.sin(a); this.add({ kind: 0, x: cx + dir.x * r * back, y: cy + dir.y * r * back, dx: x, dy: y, vx: b.vx * 0.5 + x * sp, vy: b.vy * 0.5 + y * sp, size: size * r * go * (0.55 + 0.45 * amt), fast: 2.1 + R() * 0.7, col: c }); };
    if (b.piece) { if (R() < 0.6) fan((R() - 0.5) * 0.8, 0.8, 1, 0.1); return; }
    fan((R() - 0.5) * 0.3, 1.55, 1.6, 0.35); if (!this.few) fan(0.5 + R() * 0.4, 1.15, 1.2, 0); if (!this.few) fan(-0.5 - R() * 0.4, 1.15, 1.2, 0); if (!this.few && R() < 0.6) fan(Math.PI + (R() - 0.5) * 0.7, 0.75, 0.6, -0.3);
    if (info.bits?.length === 2) this.add({ kind: 1, x: cx, y: cy, dx: dir.x, dy: dir.y, vx: b.vx * 0.85, vy: b.vy * 0.85 + 0.4, size: r, wide: r * 0.86, fast: 2.6, col: c, open: info.bits, n });
  }
  step(dt, gravity) {
    let n = 0; for (const p of this.a) {
      if (p.t >= 1) continue; p.t += dt * p.fast; if (p.t >= 1) continue; p.vy -= gravity * dt * 0.8; p.x += p.vx * dt; p.y += p.vy * dt; let z = p.size, w = 0;
      if (p.kind) { w = p.wide; const [a, b] = p.open; p.x = (a.x + b.x) / 2; p.y = (a.y + b.y) / 2; z = Math.max(0.1, Math.abs((a.x - b.x) * p.n[0] + (a.y - b.y) * p.n[1]) * 0.42); }
      this.at.array.set([p.kind ? p.x : p.x + p.dx * z * 0.9, p.kind ? p.y : p.y + p.dy * z * 0.9, w, z], n * 4); this.turn.array.set([p.dx, p.dy, p.seed, p.t], n * 4); this.tint.array.set([...p.col, p.kind], n * 4); n++;
    }
    this.show(n); this.live = n;
  }
  clear() { for (const p of this.a) p.t = 1; this.live = 0; }
}

// Fine spray and a breath of mist, drawn straight into the picture. Each speck is a tiny lit bead, stretched by its speed.
const SPECKS = 420;
export class Spray {
  constructor(scene) {
    this.a = Array.from({ length: SPECKS }, () => ({ life: 0 })); this.next = 0; Object.assign(this, copies(SPECKS, { at: 4, go: 4, tint: 4 }));
    this.mesh = new T.Mesh(this.g, new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { uKey: LIGHT.uKey, uRim: LIGHT.uRim, uSky: LIGHT.uSky, uLamp: LIGHT.uLamp, uNoise: LIGHT.uNoise },
      vertexShader: `attribute vec4 at,go,tint;varying vec2 q;varying vec4 c;varying vec2 w;varying vec3 e;void main(){q=position.xy;c=tint;float s=length(go.xy),mist=go.z;vec2 d=s>.01&&mist<.5?go.xy/s:vec2(1.,0.);float k=mist<.5?min(s*.16,3.2):0.;e=vec3(k,mist,go.w);vec2 o=d*q.x*(1.+k)+vec2(-d.y,d.x)*q.y;w=at.xy;gl_Position=projectionMatrix*viewMatrix*vec4(at.xyz+vec3(o*at.w,0.),1.);}`,
      fragmentShader: `precision highp sampler3D;uniform sampler3D uNoise;uniform vec3 uKey,uRim,uSky;uniform vec4 uLamp;varying vec2 q,w;varying vec4 c;varying vec3 e;void main(){float r=dot(q,q);if(r>1.)discard;float g=mix(1.,.17+1.3*smoothstep(uLamp.z,uLamp.z*.15,length(w-uLamp.xy)),uLamp.w);
        if(e.y>.5){float n=texture(uNoise,vec3(q*.55+e.z,e.z)).r;float a=(1.-r)*(1.-r)*smoothstep(.25,.75,n)*c.a;gl_FragColor=vec4((c.rgb*.7+.12)*(uKey*.7+uRim*.35)*a*g,a*.55);return;}
        float soft=smoothstep(1.,.55,r),a=soft*c.a*mix(.92,.5,min(e.x*.3,1.));vec3 k=c.rgb*(uKey*.75+uSky)*(.55+.6*r);k+=(uKey*1.8+uRim)*smoothstep(.45,.0,length(q-vec2(-.3,.38)))*.9+uRim*c.rgb*smoothstep(.4,1.,r)*.8;gl_FragColor=vec4(k*a*g,a);}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 20; scene.add(this.mesh);
  }
  add(o) { Object.assign(this.a[this.next], { mist: 0, a: 1, seed: R(), full: o.life, ...o }); this.next = (this.next + 1) % (this.few ? 150 : SPECKS); }
  burst(info, share = 1) {
    const { b, dir, n, off, speed } = info, f = FRUIT[b.k], amt = f.juice * (b.piece ? 0.35 : 1) * (this.few ? 0.5 : 1) * share, r = Math.min(1.5, b.r), c = COLS[b.k], cx = b.x + n[0] * off, cy = b.y + n[1] * off, go = 0.5 + Math.min(1, speed / 26) * 0.5;
    for (let i = 0; i < 60 * amt; i++) { const fwd = R() < 0.6, a = fwd ? (R() - 0.5) * 1.1 : R() * 6.3, sp = (fwd ? 4 + R() * R() * 15 : 1.5 + R() * 6) * go, x = dir.x * Math.cos(a) - dir.y * Math.sin(a), y = dir.y * Math.cos(a) + dir.x * Math.sin(a), t = (R() * 1.7 - 0.8) * r; this.add({ x: cx + dir.x * t, y: cy + dir.y * t, z: 0.3 + R() * 0.8, vx: b.vx * 0.5 + x * sp, vy: b.vy * 0.5 + y * sp + 0.8, size: 0.010 + R() ** 3 * 0.034, life: 0.5 + R() * 0.8, col: c, drag: 1.6 }); }
    if (!b.piece) for (let i = 0; i < (this.few ? 1 : 5); i++) { const t = (R() * 1.6 - 0.5) * r; this.add({ mist: 1, x: cx + dir.x * t, y: cy + dir.y * t, z: 0.5, vx: b.vx * 0.6 + dir.x * (1 + R() * 2.5) + n[0] * (R() - 0.5) * 2, vy: b.vy * 0.6 + dir.y * (1 + R() * 2.5) + n[1] * (R() - 0.5) * 2, size: r * (0.35 + R() * 0.4), life: 0.32 + R() * 0.25, a: 0.30 * f.juice, col: c, drag: 2.5 }); }
  }
  // A tiny crown where a drop lands on the counter.
  splash(p) { for (let i = 0; i < 4; i++) this.add({ x: p.x, y: p.y, z: 0.2, vx: (R() - 0.5) * 2.6 + p.vx * 0.15, vy: 0.8 + R() * 1.9, size: 0.010 + R() * 0.012, life: 0.28 + R() * 0.15, col: p.col, drag: 0.5 }); }
  step(dt, gravity) {
    let n = 0; for (const p of this.a) {
      if (p.life <= 0) continue; p.life -= dt; if (p.life <= 0 || p.y < -8) { p.life = 0; continue; } const d = Math.exp(-dt * p.drag); p.vx *= d; p.vy *= d; p.vy -= gravity * dt * (p.mist ? 0.12 : 0.8); p.x += p.vx * dt; p.y += p.vy * dt; const u = p.life / p.full;
      this.at.array.set([p.x, p.y, p.z, p.mist ? p.size * (1.7 - u * 0.9) : p.size * (0.5 + 0.5 * Math.min(1, u * 3))], n * 4); this.go.array.set([p.vx, p.vy, p.mist, p.seed], n * 4); this.tint.array.set([...p.col, p.a * (p.mist ? u * Math.min(1, (1 - u) * 8) : Math.min(1, u * 4))], n * 4); n++;
    }
    this.show(n); this.mesh.visible = n > 0;
  }
  clear() { for (const p of this.a) p.life = 0; }
}
