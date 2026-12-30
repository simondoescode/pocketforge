// What you see through a car's windows. The glass is a flat pane laid on the body; for each dot of it, this follows your line of sight on into the
// car and works out what it meets: seats, dashboard, steering wheel, the driver when there is one, or the window on the far side. No extra shapes.
import * as T from './vendor/three.js';
const HEAD = `
uniform vec4 cSeat,cBox;uniform vec3 cCloth,cHelm;uniform float cRear,cWho,cHalf,cWheel;varying vec3 vP,vD;varying mat3 vToView;
// each returns how far along the line it is met, or 99.
float bx(vec3 p,vec3 q,vec3 c,vec3 h,out vec3 n){vec3 m=q,k=m*(c-p),e=abs(m)*h,a=k-e,b=k+e;float t=max(max(a.x,a.y),a.z),f=min(min(b.x,b.y),b.z);n=vec3(0.);if(t>f||f<0.||t<0.)return 99.;n=-sign(m)*step(a.yzx,a.xyz)*step(a.zxy,a.xyz);return t;}
float el(vec3 p,vec3 d,vec3 c,vec3 r,out vec3 n){vec3 o=(p-c)/r,v=d/r;float a=dot(v,v),b=dot(o,v),k=b*b-a*(dot(o,o)-1.);n=vec3(0.);if(k<0.)return 99.;float t=(-b-sqrt(k))/a;if(t<0.)return 99.;n=normalize((o+v*t)/r);return t;}
vec3 cabin(vec3 p,vec3 d,vec3 sky,vec3 beyond){
  vec3 q=1./(d+vec3(1e-5)),n,m,c,hi=vec3(cBox.x,cBox.z,cHalf),lo=vec3(cBox.y,cBox.w,-cHalf);float waist=cSeat.y,sx=cSeat.x,sz=cSeat.z,k;
  vec3 far3=max((lo-p)*q,(hi-p)*q);float t=min(min(far3.x,far3.y),far3.z);vec3 e=p+d*t;
  if(far3.y<=min(far3.x,far3.z)){c=d.y>0.?vec3(.34):vec3(.03);n=vec3(0.,-sign(d.y),0.);}else{n=far3.x<far3.z?vec3(-sign(d.x),0.,0.):vec3(0.,0.,-sign(d.z));c=e.y>waist+.02?vec3(-1.):mix(vec3(.035),cCloth*.5,step(abs(e.y-waist+.17),.05));}
  bool light=c.x<0.;vec3 r=light?beyond:c;
  #define MEET(D,COL) k=D;if(k<t){t=k;n=m;light=false;e=p+d*t;r=COL;}
  MEET(bx(p,q,vec3((sx+.6+cBox.x)*.5,waist-.32,0.),vec3((cBox.x-sx-.6)*.5,.31,cHalf),m),(m.x<-.5&&abs(e.z)<.13&&abs(e.y-waist+.12)<.075?vec3(.1,.55,.8)*2.:m.x<-.5&&abs(e.y-waist+.23)<.018?vec3(.35):vec3(.045)))
  for(int i=0;i<2;i++){float z=i==0?sz:-sz;
    MEET(el(p,d,vec3(sx-.05,waist-.16,z),vec3(.12,.42,.25),m),(abs(e.z-z)<.12?cCloth:cCloth*.32))
    MEET(el(p,d,vec3(sx-.11,waist+cSeat.w,z),vec3(.055,.1,.13),m),cCloth*.4)}
  if(cRear>.5){MEET(bx(p,q,vec3(sx-.82,waist-.22,0.),vec3(.09,.3,cHalf*.86),m),(abs(abs(e.z)-cHalf*.42)<cHalf*.26?cCloth:cCloth*.32))}
  if(cWho>.5){
    MEET(el(p,d,vec3(sx+.09,waist-.2,sz),vec3(.13,.33,.21),m),mix(vec3(.05),cHelm,step(abs(e.z-sz),.03)))
    MEET(el(p,d,vec3(sx+.12,waist+cSeat.w*.9,sz),vec3(.135,.14,.12),m),(m.x>.45&&abs(m.y-.05)<.32?vec3(.012):abs(m.z)<.2?vec3(.9):cHelm))
  }
  {vec3 wn=vec3(-.93,.37,0.);vec3 wc=vec3(sx+.47,waist-.03,sz);float a=dot(wc-p,wn)/dot(d,wn);if(a>0.&&a<t){vec3 o=p+d*a-wc;float l=length(o);if(abs(l-.155)<.017||(l<.15&&(abs(o.z)*cos(cWheel)<.02&&o.y<0.||abs(o.y)<.018))||l<.045){t=a;light=false;n=-wn*sign(dot(d,-wn));r=vec3(.03);}}}
  if(light)return r;float up=.35+.65*max(0.,n.y*.6+.4);vec3 at=p+d*t;return r*sky*up*(.45+.55*smoothstep(waist-.55,waist+.1,at.y));}
`;
// Window film: how much of the inside still shows, and the colour the film itself shows. Oil slick changes colour with the angle you see it from.
const FILM = { smoke: ['#8d9399', '#000000'], dark: ['#3f4347', '#000000'], limo: ['#0a0b0c', '#000000'], blue: ['#1f4f8c', '#0a3c9c'], violet: ['#4a2a86', '#4a1496'], pink: ['#8a2c58', '#a01450'], green: ['#1f6b42', '#07602c'], amber: ['#8f6420', '#8a4a00'], oil: ['#222428', '#ffffff'] };
export const film = id => FILM[id] && new T.Color(FILM[id][1]);
// `S`: the car's own measurements, already turned into the units it is drawn in.
export function pane(S, K, GROUND, colour, tint) {
  const half = S.foh + S.wb / 2, at = d => (half - d) * K, up = h => (h + (S.lift || 0)) * K + GROUND, line = (q, d) => { let i = 0; while (i < q.length - 2 && d > q[i + 1][0]) i++; const [a, b] = [q[i], q[i + 1]]; return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (d - a[0]) / (b[0] - a[0]))); };
  const c0 = S.roof[0][0], c1 = S.roof.at(-1)[0], seat = S.seat ?? c0 + Math.min(1.28, (c1 - c0) * 0.52), waist = line(S.top, seat), roof = line(S.roof, seat), wide = line(S.cab, seat), room = roof - waist, pale = new T.Color(colour), hsl = pale.getHSL({});
  const cloth = new T.Color(S.cloth || (S.chrome ? '#a8623a' : (hsl.s < 0.2 || hsl.l > 0.85) ? '#a3181f' : new T.Color('#33363b').lerp(new T.Color(colour), 0.3))).multiplyScalar(0.62), m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0, envMapIntensity: 1.1 });
  const u = m.cabin = { cSeat: { value: new T.Vector4(at(seat), up(waist), Math.min(0.37, wide * 0.5) * K, Math.min(0.2, room * 0.5) * K) }, cBox: { value: new T.Vector4(at(c0 - 0.05), at(c1 + 0.05), up(roof - 0.01), up(0.2)) }, cHalf: { value: wide * K }, cCloth: { value: cloth }, cHelm: { value: new T.Color(hsl.s < 0.2 || hsl.l > 0.85 ? '#ff5a1e' : '#f4f4f4').lerp(pale, hsl.s < 0.2 || hsl.l > 0.85 ? 0 : 0.25) }, cRear: { value: c1 - seat > 1.15 && S.doors.length > 2 || S.rear ? 1 : 0 }, cWho: { value: 0 }, cWheel: { value: 0 }, cPass: { value: new T.Color(FILM[tint]?.[0] || '#ffffff') }, cFilm: { value: film(tint) || new T.Color(0) }, cOil: { value: tint === 'oil' ? 1 : 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP,vD;varying mat3 vToView;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;mat3 mv=mat3(modelViewMatrix);vToView=mv;vD=position-(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n#define CABIN\nuniform vec3 cPass,cFilm;uniform float cOil;').replace('void main() {', HEAD + 'void main() {').replace('#include <emissivemap_fragment>', `{vec3 dl=normalize(vD),sky=vec3(.5),out3=vec3(.25);
      #ifdef USE_ENVMAP
      vec3 dv=normalize(vToView*dl);sky=getIBLIrradiance(normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz))/envMapIntensity*.9+.05;out3=getIBLRadiance(-dv,-dv,.35)/envMapIntensity*.42;
      #endif
      totalEmissiveRadiance+=cabin(vP,dl,sky,min(out3,vec3(.5)))*vec3(.56,.62,.63)*cPass;{vec3 f=cFilm;if(cOil>.5){float a=abs(dot(normal,normalize(vViewPosition)));f=(.5+.5*cos(6.2832*(a*1.5+vP.x*.22+vec3(0.,.33,.67))))*vec3(.34,.3,.42);}totalEmissiveRadiance+=f*min(sky,vec3(1.2))*.75;}diffuseColor.rgb*=.3;}`)
      // Along its very edge the glass would mirror the brightest lamp in the place, one dot at a time, and blink as the car moves. It stays calm there, and never outshines the lamps.
      .replace('#include <opaque_fragment>', 'outgoingLight=mix(vec3(.02),min(outgoingLight,vec3(.9)),smoothstep(.02,.16,dot(normalize(vNormal),normalize(vViewPosition))));\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'cabin'; return m;
}
