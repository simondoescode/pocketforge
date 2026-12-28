// The feeling of speed: air rushing past the car, and a blur that streaks out from the far end of the road and leaves the car sharp.
import * as T from './vendor/three.js';

// How much a spot on the screen is smeared: nothing where the road disappears, nothing on your own car, and most at the edges.
export const SMEAR = `uniform float rush;uniform vec2 at,me,girth;float smear(vec2 v){vec2 o=(v-at)*vec2(1.55,v.y<at.y?.7:1.);return rush*smoothstep(.12,.75,length(o))*smoothstep(.95,1.9,length((v-me)/girth));}`;
export const smearing = () => ({ rush: { value: 0 }, at: { value: new T.Vector2(0.5, 0.6) }, me: { value: new T.Vector2(0.5, 0.3) }, girth: { value: new T.Vector2(0.1, 0.1) } });

// For phones that skip the finishing pass in post.js: photograph the picture just drawn and lay a smeared copy over its edges.
export class Blur {
  constructor(renderer) {
    this.r = renderer; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new T.Scene(); this.shot = null;
    this.mat = new T.ShaderMaterial({ uniforms: { t: { value: null }, ...smearing() }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 v;uniform sampler2D t;${SMEAR}void main(){float k=smear(v)*.1;if(k<.002)discard;float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);vec3 c=vec3(0.);for(int i=0;i<8;i++)c+=texture2D(t,v-(v-at)*k*(float(i)+j)/8.).rgb;gl_FragColor=vec4(c/8.,1.);}` });
    const q = new T.Mesh(new T.PlaneGeometry(2, 2), this.mat); q.frustumCulled = false; this.scene.add(q); this.size = new T.Vector2(); this.nil = new T.Vector2();
  }
  render() {
    if (this.mat.uniforms.rush.value < 0.03) return; this.r.getDrawingBufferSize(this.size); const { x: w, y: h } = this.size;
    if (!this.shot || this.shot.image.width !== w || this.shot.image.height !== h) { this.shot?.dispose(); const s = this.shot = new T.DataTexture(null, w, h); s.isDataTexture = false; s.isFramebufferTexture = true; s.generateMipmaps = false; s.minFilter = s.magFilter = T.LinearFilter; s.needsUpdate = true; this.mat.uniforms.t.value = s; }
    this.r.copyFramebufferToTexture(this.shot, this.nil); const was = this.r.autoClear; this.r.autoClear = false; this.r.render(this.scene, this.cam); this.r.autoClear = was;
  }
}

// Thin streaks of air on both sides of the road, longer the faster you go. All in one draw, moved by the graphics chip.
const N = 54, LONG = 76;
export class Wind {
  constructor(scene) {
    const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); const a = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) { const side = i % 2 ? 1 : -1, high = Math.random(); a.set([side * (high > 0.75 ? 1 + Math.random() * 8 : 4.6 + Math.random() * 7), high > 0.75 ? 6 + Math.random() * 4 : 0.4 + high * 6, Math.random(), 0.5 + Math.random() * 0.5], i * 4); }
    g.setAttribute('a', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = N; this.gone = 0; this.k = 0;
    this.mesh = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { gone: { value: 0 }, far: { value: 1 }, k: { value: 0 }, tint: { value: new T.Color('#fff') } }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 a;uniform float gone,far,k;varying vec2 u;varying float f;void main(){u=position.xy*2.;float x=mod(a.z*${LONG}.-gone*(.85+.3*a.w),${LONG}.)-14.;f=k*a.w*smoothstep(${LONG - 14}.,30.,x);
        vec4 p=modelViewMatrix*vec4(x+position.x*far*a.w,a.y,a.x,1.);vec3 d=normalize((modelViewMatrix*vec4(1.,0.,0.,0.)).xyz);p.xyz+=normalize(cross(d,p.xyz))*position.y*.085;gl_Position=projectionMatrix*p;}`,
      fragmentShader: `uniform vec3 tint;varying vec2 u;varying float f;void main(){float d=(1.-abs(u.y))*(1.-u.x*u.x)*f;if(d<.004)discard;gl_FragColor=vec4(tint*d,d*.6);}` }));
    this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.renderOrder = 6; scene.add(this.mesh);
  }
  // `m`: where the car is and which way the road goes. `k`: how strong, 0 to 1.
  update(dt, m, v, k, tint) { this.k += (k - this.k) * (1 - Math.exp(-dt * 5)); this.mesh.visible = this.k > 0.02; if (!this.mesh.visible) return; this.gone = (this.gone + v * dt) % (LONG * 1e3); const u = this.mesh.material.uniforms; u.gone.value = this.gone; u.far.value = 1.5 + v * 0.12; u.k.value = this.k * 0.75; u.tint.value.set(tint); this.mesh.matrix.copy(m); this.mesh.matrixWorldNeedsUpdate = true; }
}
