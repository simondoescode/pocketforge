// The finishing pass: soft dark where things meet, shafts of light from the sun, a gentle glow round bright things, film-like colour (ACES), and a blur
// that streaks outwards at speed.
import * as T from './vendor/three.js';
import { AIR, SANE } from './light.js';
import { SMEAR, smearing } from './speed.js';

const V = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post {
  constructor(renderer) {
    this.r = renderer; this.on = true; this.rush = 0; this.fade = 0; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new T.Scene(); this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const rt = (samples = 0, depthBuffer = false) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples, depthBuffer }), mat = (uniforms, fragmentShader) => new T.ShaderMaterial({ uniforms, vertexShader: V, fragmentShader, depthTest: false, depthWrite: false });
    this.full = true; this.main = rt(4, true); this.shade = rt(); this.rays = rt(); this.half = [rt(), rt()]; this.small = [rt(), rt()];
    // Keep only what is brighter than white paper, averaged over a few points so it doesn't flicker.
    this.pick = mat({ t: { value: null }, px: { value: new T.Vector2() } }, `varying vec2 v;uniform sampler2D t;uniform vec2 px;${SANE}vec3 g(vec2 o){vec3 c=min(sane(texture2D(t,v+o*px).rgb),vec3(12.));float l=max(c.r,max(c.g,c.b));return c*smoothstep(1.,2.4,l)/(1.+l*.16);}void main(){gl_FragColor=vec4((g(vec2(-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.)))*.25,1.);}`);
    this.blur = mat({ t: { value: null }, d: { value: new T.Vector2() } }, `varying vec2 v;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.3162;c+=(texture2D(t,v+d*3.23).rgb+texture2D(t,v-d*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}`);
    // Dark where things meet: for each spot, how much of what is around it stands in front of it. Worked out from how far away everything is, at half size.
    this.nook = mat({ z: { value: null }, px: { value: new T.Vector2() }, lens: { value: new T.Vector2() } }, `varying vec2 v;uniform highp sampler2D z;uniform vec2 px,lens;const float N=.3,F=700.;float far(vec2 p){float d=texture2D(z,p).r;return N*F/(F-d*(F-N));}vec3 at(vec2 p){float d=far(p);return vec3((p*2.-1.)*lens*d,-d);}
      void main(){float d=far(v);if(d>75.){gl_FragColor=vec4(1.);return;}vec3 p=at(v),a=at(v+vec2(px.x,0.))-p,a2=p-at(v-vec2(px.x,0.)),b=at(v+vec2(0.,px.y))-p,b2=p-at(v-vec2(0.,px.y));a=abs(a.z)<abs(a2.z)?a:a2;b=abs(b.z)<abs(b2.z)?b:b2;vec3 n=cross(a,b);n/=max(length(n),1e-9);
        float r=.95,s=min(r/(d*lens.y*2.),.12),t=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283,o=0.;for(int i=0;i<8;i++){float k=(float(i)+.6)/8.,q=t+float(i)*2.4;vec2 w=vec2(cos(q)*lens.y/lens.x,sin(q))*s*k;vec3 e=at(v+w)-p;float l=length(e);o+=max(0.,dot(n,e)/max(l,.001)-.12)*smoothstep(r*1.6,r*.3,l);}
        gl_FragColor=vec4(vec3(mix(clamp(1.-o*.3,.0,1.),1.,smoothstep(35.,75.,d))),1.);}`);
    // Shafts of light: the bright parts, smeared away from the sun.
    this.shaft = mat({ t: { value: null }, sun: { value: new T.Vector2() } }, `varying vec2 v;uniform sampler2D t;uniform vec2 sun;void main(){vec2 o=(sun-v)/14.*.85;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),k=1.;vec2 p=v+o*j;vec3 c=vec3(0.);for(int i=0;i<14;i++){c+=min(texture2D(t,p).rgb,vec3(4.))*k;k*=.93;p+=o;}gl_FragColor=vec4(c/9.,1.);}`);
    this.last = mat({ t: { value: null }, a: { value: null }, b: { value: null }, ao: { value: null }, rays: { value: null }, apx: { value: new T.Vector2() }, more: { value: 0 }, beam: { value: 0 }, ...smearing(), fade: { value: 0 }, warm: { value: 1 }, gain: { value: 1.0 } }, `varying vec2 v;uniform sampler2D t,a,b,ao,rays;uniform vec2 apx;uniform float fade,warm,gain,more,beam;${SMEAR}
      ${SANE}
      vec3 film(vec3 c){c*=gain/.6;c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
      void main(){vec2 o=v-at;float r=length(v-.5);vec3 c=sane(texture2D(t,v).rgb);
        if(rush>.01){float k=smear(v)*.1,j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);if(k>.002){for(int i=1;i<9;i++)c+=sane(texture2D(t,v-o*k*(float(i)-j)/8.).rgb);c/=9.;}}
        if(more>.5){vec2 q=apx;float k=(texture2D(ao,v+q*vec2(.5,1.5)).r+texture2D(ao,v+q*vec2(-1.5,.5)).r+texture2D(ao,v+q*vec2(1.5,-.5)).r+texture2D(ao,v+q*vec2(-.5,-1.5)).r)*.25;c*=mix(vec3(k),vec3(1.),smoothstep(.8,2.5,max(c.r,max(c.g,c.b))));c+=texture2D(rays,v).rgb*beam;}
        c+=texture2D(a,v).rgb*.26+texture2D(b,v).rgb*.34;c=film(sane(c));
        float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.16);c=mix(c,c*c*(3.-2.*c),.2);c*=mix(vec3(.96,1.,1.05),vec3(1.05,1.,.94),smoothstep(.1,.8,l)*warm);
        c*=1.-smoothstep(.42,.95,r)*.32;c*=1.-fade;gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;}`);
  }
  size(w, h) { w = Math.max(2, Math.floor(w)); h = Math.max(2, Math.floor(h)); this.main.setSize(w, h); for (const t of this.half) t.setSize(w >> 2, h >> 2); for (const t of this.small) t.setSize(w >> 4, h >> 4); this.shade.setSize(w >> 1, h >> 1); this.rays.setSize(w >> 2, h >> 2); }
  // `full`: with the dark corners and the shafts of light, for phones that can.
  setFull(full, samples) { if (this.full === full && this.main.samples === samples) return; this.full = full; this.main.dispose(); this.main.samples = samples; this.main.depthTexture = full ? new T.DepthTexture(this.main.width, this.main.height) : null; }
  pass(mat, to) { this.quad.material = mat; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  soften([a, b], from) { const u = this.blur.uniforms; u.t.value = from.texture; u.d.value.set(1 / a.width, 0); this.pass(this.blur, b); u.t.value = b.texture; u.d.value.set(0, 1 / a.height); this.pass(this.blur, a); }
  render(scene, camera) {
    if (!this.on) { AIR.airMirror.value = 0; this.r.setRenderTarget(null); this.r.render(scene, camera); return; }
    const u = this.last.uniforms, sun = this.sun ||= new T.Vector3(); AIR.airShot.value = this.half[0].texture; AIR.airView.value.copy(camera.projectionMatrix); AIR.airMirror.value = 1; this.r.setRenderTarget(this.main); this.r.render(scene, camera);
    this.pick.uniforms.t.value = this.main.texture; this.pick.uniforms.px.value.set(1 / this.main.width, 1 / this.main.height); this.pass(this.pick, this.half[0]); this.soften(this.half, this.half[0]); this.soften(this.small, this.half[0]);
    u.more.value = this.full ? 1 : 0; if (this.full) { const n = this.nook.uniforms, h = Math.tan(camera.fov * Math.PI / 360); n.z.value = this.main.depthTexture; n.px.value.set(1 / this.main.width, 1 / this.main.height); n.lens.value.set(h * camera.aspect, h); this.pass(this.nook, this.shade); u.ao.value = this.shade.texture; u.apx.value.set(1 / this.shade.width, 1 / this.shade.height);
      sun.copy(AIR.airSun.value).multiplyScalar(400).add(camera.position).project(camera); const near = sun.z < 1 ? Math.max(0, 1 - Math.max(Math.abs(sun.x), Math.abs(sun.y)) / 1.9) : 0; u.beam.value = near * (AIR.airWet.value > 0.3 ? 0.22 : 0.4); this.shaft.uniforms.t.value = this.half[0].texture; this.shaft.uniforms.sun.value.set(sun.x * 0.5 + 0.5, sun.y * 0.5 + 0.5); if (near > 0) this.pass(this.shaft, this.rays); u.rays.value = this.rays.texture; }
    u.t.value = this.main.texture; u.a.value = this.half[0].texture; u.b.value = this.small[0].texture; u.rush.value = this.rush; u.fade.value = this.fade; this.pass(this.last, null);
  }
}
