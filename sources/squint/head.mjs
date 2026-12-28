// A pretend head for the tests: modelled and lit in 3D, sat in front of a pretend selfie camera, so it can lean, nod, turn and
// roll about its neck the way a real one does. It is nobody's face. Runs inside the page, before the game's own code.
//   __face = { x, y, z, yaw, pitch, roll, on, sway }   centimetres from the starting pose (z is towards the screen) and degrees.
//   nod and shake are how many degrees each way, at the brisk pace people do it.
export function pretend() {
  const W = 240, H = 320, FAR = 40, LENS = 0.95 * H;   // the camera sees about what a phone held at 40 cm does
  window.__face = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, on: true, sway: 1, nod: 0, shake: 0 };
  const SHADER = `#version 300 es
  precision highp float; out vec4 o; uniform vec3 at; uniform mat3 turn; uniform float on;
  float sm(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
  float el(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/b;}
  float cap(vec3 p,vec3 a,vec3 b,float r,float s){vec3 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(r,s,h);}
  vec2 pick(vec2 a,vec2 b){return a.x<b.x?a:b;}
  // The eyes sit at the origin's height. The neck joint is 11 below them and 9 behind.
  vec2 map(vec3 w){
    vec3 n=vec3(0,-11,-9), p=(w-at-n)*turn+n, m=vec3(abs(p.x),p.yz);
    float skin=sm(el(p-vec3(0,1.5,-7.5),vec3(7.4,10.,9.)),el(p-vec3(0,-5.5,-4.5),vec3(5.6,6.8,6.4)),2.5);
    skin=sm(skin,el(m-vec3(3.6,-3.,-1.8),vec3(2.4,2.2,2.2)),1.5);
    skin=-sm(-skin,length(m-vec3(3.15,.1,2.1))-1.7,1.2);
    skin=sm(skin,cap(p,vec3(0,.6,.9),vec3(0,-3.,2.9),.55,1.),.8);
    skin=sm(skin,length(m-vec3(1.,-3.4,1.9))-.65,.6);
    skin=sm(skin,el(m-vec3(7.6,-1.,-8.),vec3(.8,2.8,1.7)),.4);
    vec2 d=vec2(skin,0.);
    d=pick(d,vec2(length(m-vec3(3.15,0,-.55))-1.35,1.));
    d=pick(d,vec2(sm(el(p-vec3(0,-6.1,1.35),vec3(2.4,.45,.8)),el(p-vec3(0,-6.9,1.3),vec3(2.,.55,.8)),.15),2.));
    d=pick(d,vec2(cap(m,vec3(1.6,1.9,1.45),vec3(4.7,2.,.1),.42,.25),3.));
    d=pick(d,vec2(max(el(p-vec3(0,3.2,-8.6),vec3(8.3,10.2,9.6)),-(p.z*.75-p.y+8.2)*.8),3.));
    vec3 b=w-vec3(at.x*.6,at.y*.6,at.z*.8);
    d=pick(d,vec2(cap(b,vec3(0,-9,-9),vec3(0,-20,-10),4.8,5.4),0.));
    d=pick(d,vec2(el(b-vec3(0,-32,-11),vec3(22,14,10)),4.));
    return d;
  }
  void main(){
    vec2 uv=(gl_FragCoord.xy-vec2(${W / 2}.,${H / 2}.))/${LENS.toFixed(1)}; vec3 c=vec3(0,0,${FAR}.),r=normalize(vec3(uv,-1)); float t=max(8.,${FAR}.-at.z-12.),id=-1.;
    if(on>.5)for(int i=0;i<48;i++){vec2 d=map(c+r*t);if(d.x<.03){id=d.y;break;}t+=d.x*.9;if(t>75.)break;}
    vec3 col=mix(vec3(.42,.45,.5),vec3(.62,.6,.56),uv.y+.5+.2*step(.12,uv.x));
    if(id>-1.){
      vec3 p=c+r*t; vec2 e=vec2(.04,0); vec3 n=normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));
      vec3 k=vec3(0,-11,-9),q=(p-at-k)*turn+k; q.x=abs(q.x);
      col=id<.5?vec3(.86,.63,.51):id<1.5?(length(q.xy-vec2(3.15,0))<.62?vec3(.09,.06,.05):vec3(.93)):id<2.5?vec3(.7,.3,.29):id<3.5?vec3(.16,.1,.07):vec3(.2,.32,.5);
      if(id<1.5&&id>.5&&q.y>.62)col=vec3(.5,.33,.27);
      float ao=clamp(map(p+n*1.5).x/1.5,.35,1.);
      col*=ao*(.42+.62*max(0.,dot(n,normalize(vec3(-.45,.7,.75))))+.18*max(0.,dot(n,normalize(vec3(.8,.1,.5)))));
    }
    o=vec4(pow(col,vec3(.85)),1);
  }`;
  window.__camera = () => {
    const cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = cv.getContext('webgl2', { preserveDrawingBuffer: true }), pr = g.createProgram();
    for (const [k, s] of [[g.VERTEX_SHADER, '#version 300 es\nvoid main(){gl_Position=vec4(vec2(gl_VertexID==1?3:-1,gl_VertexID==2?3:-1),0,1);}'], [g.FRAGMENT_SHADER, SHADER]]) {
      const x = g.createShader(k); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) console.error(g.getShaderInfoLog(x)); g.attachShader(pr, x);
    }
    g.linkProgram(pr); g.useProgram(pr); const u = n => g.getUniformLocation(pr, n), [at, turn, on] = [u('at'), u('turn'), u('on')];
    const now = { ...window.__face }, began = performance.now();
    const paint = (jump) => {
      const f = window.__face, s = (performance.now() - began) / 1000 * f.sway, D = Math.PI / 180;
      for (const k of ['x', 'y', 'z', 'yaw', 'pitch', 'roll']) now[k] += (f[k] - now[k]) * (jump === true ? 1 : 0.3);
      // Nobody is ever quite still, and nor is the hand holding the phone.
      const q = f.sway * 0.12, x = now.x + q * (Math.sin(s * 1.7) + Math.sin(s * 4.3) * 0.4), y = now.y + q * (Math.sin(s * 1.3 + 1) + Math.sin(s * 5.1) * 0.4), z = now.z + q * Math.sin(s * 0.9) * 1.5;
      const wag = Math.sin((performance.now() - began) / 1000 * 10), [a, b, c] = [(now.yaw + f.shake * wag) * D, (now.pitch + f.nod * wag) * D, now.roll * D], [ca, sa, cb, sb, cc, sc] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)];
      // Turn, then nod, then roll. Columns are where the head's own right, up and forward point. Pitch down is positive.
      const m = [ca * cc + sa * sb * sc, cb * sc, -sa * cc + ca * sb * sc, -ca * sc + sa * sb * cc, cb * cc, sa * sc + ca * sb * cc, sa * cb, -sb, ca * cb];
      g.uniform3f(at, x, y, z); g.uniformMatrix3fv(turn, false, m); g.uniform1f(on, f.on ? 1 : 0); g.drawArrays(g.TRIANGLES, 0, 3);
    };
    paint(true); return { canvas: cv, paint };
  };
  navigator.mediaDevices.getUserMedia = async () => {
    const { canvas, paint } = window.__camera(), id = setInterval(paint, 40), s = canvas.captureStream(25);
    s.getTracks()[0].addEventListener('ended', () => clearInterval(id)); window.__off = () => s.getTracks().every(t => t.readyState === 'ended');
    return s;
  };
}
