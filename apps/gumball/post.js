// The finishing pass: glow round bright things, film-like colour, a darker edge, and a blur that streaks outwards at speed.
import * as T from './vendor/three.js';
import { SMEAR, smearing } from './speed.js';

const V = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post {
  constructor(renderer) {
    this.r = renderer; this.on = true; this.rush = 0; this.fade = 0; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new T.Scene(); this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const rt = (samples = 0, depthBuffer = false) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples, depthBuffer }), mat = (uniforms, fragmentShader) => new T.ShaderMaterial({ uniforms, vertexShader: V, fragmentShader, depthTest: false, depthWrite: false });
    this.main = rt(4, true); this.half = [rt(), rt()]; this.small = [rt(), rt()];
    // Keep only what is brighter than white paper, averaged over a few points so it doesn't flicker.
    this.pick = mat({ t: { value: null }, px: { value: new T.Vector2() } }, `varying vec2 v;uniform sampler2D t;uniform vec2 px;vec3 g(vec2 o){vec3 c=min(texture2D(t,v+o*px).rgb,vec3(12.));float l=max(c.r,max(c.g,c.b));return c*smoothstep(.85,1.9,l)/(1.+l*.12);}void main(){gl_FragColor=vec4((g(vec2(-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.)))*.25,1.);}`);
    this.blur = mat({ t: { value: null }, d: { value: new T.Vector2() } }, `varying vec2 v;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.3162;c+=(texture2D(t,v+d*3.23).rgb+texture2D(t,v-d*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}`);
    this.last = mat({ t: { value: null }, a: { value: null }, b: { value: null }, ...smearing(), fade: { value: 0 }, warm: { value: 1 }, gain: { value: 1.18 } }, `varying vec2 v;uniform sampler2D t,a,b;uniform float fade,warm,gain;${SMEAR}
      vec3 film(vec3 c){c*=gain/.6;c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
      void main(){vec2 o=v-at;float r=length(v-.5);vec3 c=texture2D(t,v).rgb;
        if(rush>.01){float k=smear(v)*.1,j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);if(k>.002){for(int i=1;i<9;i++)c+=texture2D(t,v-o*k*(float(i)-j)/8.).rgb;c/=9.;}}
        c+=texture2D(a,v).rgb*.5+texture2D(b,v).rgb*.6;c=film(c);
        float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.14);c=mix(c,c*c*(3.-2.*c),.22);c*=mix(vec3(.96,1.,1.05),vec3(1.05,1.,.94),smoothstep(.1,.8,l)*warm);
        c*=1.-smoothstep(.42,.95,r)*.42;c*=1.-fade;gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;}`);
  }
  size(w, h) { w = Math.max(2, Math.floor(w)); h = Math.max(2, Math.floor(h)); this.main.setSize(w, h); for (const t of this.half) t.setSize(w >> 2, h >> 2); for (const t of this.small) t.setSize(w >> 4, h >> 4); }
  pass(mat, to) { this.quad.material = mat; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  soften([a, b], from) { const u = this.blur.uniforms; u.t.value = from.texture; u.d.value.set(1 / a.width, 0); this.pass(this.blur, b); u.t.value = b.texture; u.d.value.set(0, 1 / a.height); this.pass(this.blur, a); }
  render(scene, camera) {
    if (!this.on) { this.r.setRenderTarget(null); this.r.render(scene, camera); return; }
    const u = this.last.uniforms; this.r.setRenderTarget(this.main); this.r.render(scene, camera);
    this.pick.uniforms.t.value = this.main.texture; this.pick.uniforms.px.value.set(1 / this.main.width, 1 / this.main.height); this.pass(this.pick, this.half[0]); this.soften(this.half, this.half[0]); this.soften(this.small, this.half[0]);
    u.t.value = this.main.texture; u.a.value = this.half[0].texture; u.b.value = this.small[0].texture; u.rush.value = this.rush; u.fade.value = this.fade; this.pass(this.last, null);
  }
}
