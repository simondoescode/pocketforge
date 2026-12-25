// The fruit: one radius for every direction (used for the outside and for the cut face, so edges meet exactly),
// a skin recipe, and a 3D recipe for the inside, so a cut at any angle shows the right section.
// Everything here is in the fruit's own space, about 1 unit in radius, with the stem towards +y.
import * as T from './vendor/three.js';
import { FRUIT } from './shapes.js';
// ---- GLSL ----
const COMMON = `
precision highp float; precision highp sampler3D;
uniform sampler3D uNoise; uniform vec4 uPl[3]; uniform int uCount; uniform vec3 uKey,uRim,uSky,uGround; uniform vec3 uKeyDir,uRimDir; uniform vec4 uLamp; uniform float uFlash;uniform vec4 uCrack;uniform vec4 uHeat;uniform float uIce;
vec3 C(float r,float g,float b){return pow(vec3(r,g,b)/255.,vec3(2.2));}
float shape(vec3 d){float x=d.x,y=d.y,z=d.z;return SHAPE;}
vec4 n3(vec3 p){return texture(uNoise,p);}
float hash(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
vec3 hash3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
// Nearest cell among the closest eight: cheap, and good enough for pores and juice sacs. x = distance, y = gap to the next one.
vec3 cells(vec3 p){vec3 b=floor(p-.5);float a=9.,c=9.,id=0.;for(int i=0;i<8;i++){vec3 o=b+vec3(i&1,(i>>1)&1,(i>>2)&1);vec3 h=hash3(o);vec3 q=o+.2+.6*h-p;float d=dot(q,q);if(d<a){c=a;a=d;id=h.x;}else if(d<c)c=d;}a=sqrt(a);return vec3(a,sqrt(c)-a,id);}
vec3 cells27(vec3 p){vec3 b=floor(p);float a=9.,c=9.,id=0.;for(int k=-1;k<2;k++)for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec3 o=b+vec3(i,j,k);vec3 h=hash3(o);vec3 q=o+.15+.7*h-p;float d=dot(q,q);if(d<a){c=a;a=d;id=h.x;}else if(d<c)c=d;}a=sqrt(a);return vec3(a,sqrt(c)-a,id);}
float egg(vec3 p,vec3 r){return length(p/r)-1.;}
float box(vec3 r,vec3 c,vec2 s,float soft){float t=dot(r,c);if(t<=.02)return 0.;vec3 u=normalize(cross(vec3(0.,1.,.001),c)),v=cross(c,u);vec3 q=r/t;vec2 e=abs(vec2(dot(q,u),dot(q,v)))-s;return smoothstep(soft,-soft,max(e.x,e.y));}
vec3 studio(vec3 r,float rough){float s=.05+rough*1.1,k=1./(1.+rough*3.);
  vec3 c=mix(uGround,uSky,smoothstep(-.6-rough,.7+rough,r.y));
  c+=uKey*box(r,uKeyDir,vec2(.62,.42),s)*2.6*k+uRim*box(r,uRimDir,vec2(.22,1.1),s)*2.8*k+uRim*box(r,normalize(vec3(-uRimDir.x,.1,.35)),vec2(.1,.9),s)*.9*k;return c;}
float lampAt(vec3 w){vec2 d=w.xy-uLamp.xy;return mix(1.,.17+1.3*smoothstep(uLamp.z,uLamp.z*.15,length(d)),uLamp.w);}
vec3 bumped(vec3 n,vec3 w,float h){vec3 sx=dFdx(w),sy=dFdy(w),r1=cross(sy,n),r2=cross(n,sx);float d=dot(sx,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);float k=length(g)/max(abs(d),1e-9);return normalize(n-g/max(abs(d),1e-9)/(1.+k*1.3));}   // steep steps are softened, or they show as blocks of four pixels
// col, how glossy (0 to 1), how rough, light passing through (sss) and its colour
vec3 light(vec3 col,vec3 n,vec3 v,vec3 w,float gloss,float rough,float sss,vec3 deep,float occ){
  float a=max(dot(n,uKeyDir)*.8+.2,0.),b=max(dot(n,uRimDir)*.8+.2,0.),up=n.y*.5+.5;
  vec3 d=col*(uKey*a*1.15+uRim*b*.75+mix(uGround,uSky,up)*1.5+uKey*.1*max(n.z,0.))*occ;
  float t1=pow(clamp(dot(v,-normalize(uRimDir+n*.35)),0.,1.),2.5),t2=pow(clamp(dot(v,-normalize(uKeyDir+n*.35)),0.,1.),2.5);
  float wrap=max(dot(n,uKeyDir)*.45+.55,0.)-a*.6;
  d+=deep*sss*(uRim*t1*2.2+uKey*(t2*1.6+wrap*.22));
  float f=.04+.96*pow(1.-clamp(dot(n,v),0.,1.),5.)*(1.-rough*.75);
  d+=studio(reflect(-v,n),rough)*f*gloss*occ;
  return d*lampAt(w)*(1.+uFlash);}
`;
const SKIN = {
  citrus: (a, b, scale, dent) => `vec3 q=cells(p*${scale});float pore=smoothstep(.12,.5,q.x);vec4 n=n3(p*.35),m=n3(p*1.7);
    col=mix(${a},${b},smoothstep(.35,.7,n.r*.7+m.g*.3));col*=.9+.1*pore;float far=smoothstep(.5,.08,length(fwidth(p))*${scale});col*=mix(.94+.06*pore,1.,far);h=(pore*.011*far+m.b*.014)*${dent};col=mix(col,C(96.,120.,40.),smoothstep(.985,1.,d.y)*.8);gloss=1.;rough=.3+.12*(1.-pore);sss=.25;deep=col;`,
};
const orange = SKIN.citrus('C(238.,122.,8.)', 'C(255.,152.,22.)', '15.', '1.');
const citrus = (rind, flesh, flesh2, sac, n, pip) => `
  float k=${rind},N=${n}.,rho=length(p.xz),th=atan(p.z,p.x);vec4 m=n3(p*.9),g=n3(p*4.);
  float wob=(m.r-.5)*.3,a=(th/6.28318+.5)*N+wob*.35,id=floor(a),f=fract(a)-.5,dm=(.5-abs(f))*6.28318/N*rho;
  float K=42.,e=-log(exp(-K*(dm-.014))+exp(-K*(k-s))+exp(-K*(rho-.085-m.g*.04)))/K;
  float in_=smoothstep(.0,.014,e);
  vec3 cc=cells(vec3(d*${sac}+s*3.4*vec3(.5,.62,.6)+id*3.7));float sacEdge=smoothstep(.0,.16,cc.y);
  vec3 fl=mix(${flesh2},${flesh},smoothstep(.1,.9,cc.z*.6+m.b*.5));fl*=.72+.34*sacEdge;fl=mix(fl,${flesh2}*1.25,smoothstep(.06,.0,e)*.35);
  vec3 pith=mix(C(255.,246.,222.),${flesh},.10+.12*g.r);pith=mix(pith,SKINC,smoothstep(.955,.972,s));pith*=.93+.1*g.g;
  col=mix(pith,fl,in_);h=in_*(.010+.010*smoothstep(.0,.4,cc.y))+(1.-in_)*(.012+g.r*.004);wet=mix(.35,1.,in_);sss=mix(.12,.95,in_);deep=mix(${flesh}*.4,${flesh},in_);rough=mix(.5,.12,in_);
  ${pip ? `float hs=hash(vec3(mod(id,N),3.,7.)+uSeed);if(hs>.42){vec3 t=vec3(rho-.27,p.y-(hs-.7)*.7,f*6.28318/N*rho);float q=egg(t,vec3(.05,.095,.034));if(q<.35){float i=smoothstep(.12,.0,q);col=mix(col*mix(.72,1.,smoothstep(0.,.35,q)),C(244.,226.,176.)*(.8+.3*smoothstep(0.,-.8,q)),i);h+=i*.018*(1.-q*q);sss*=1.-i*.7;}}` : ''}`;

const RECIPE = {
  orange: { skin: orange, inside: `const vec3 SKINC=vec3(.86,.2,.004);` + citrus('.875', 'C(255.,146.,14.)', 'C(240.,104.,2.)', '10.', 10, true) },
  lemon: { skin: SKIN.citrus('C(246.,204.,20.)', 'C(255.,226.,62.)', '13.', '1.3'), inside: `const vec3 SKINC=vec3(.9,.62,.02);` + citrus('.86', 'C(252.,232.,112.)', 'C(236.,204.,62.)', '9.', 9, true) },
  lime: { skin: SKIN.citrus('C(74.,138.,20.)', 'C(122.,176.,36.)', '14.', '.9'), inside: `const vec3 SKINC=vec3(.06,.2,.008);` + citrus('.915', 'C(206.,226.,120.)', 'C(160.,196.,66.)', '9.', 10, false) },
  grapefruit: { skin: SKIN.citrus('C(250.,166.,54.)', 'C(248.,132.,84.)', '17.', '.7'), inside: `const vec3 SKINC=vec3(.86,.33,.05);` + citrus('.865', 'C(240.,86.,74.)', 'C(206.,44.,50.)', '10.', 12, true) },
  watermelon: {
    skin: `vec4 n=n3(p*.5),m=n3(p*1.9),g=n3(p*5.);float a=atan(p.z,p.x)/6.28318*11.+(n.r-.5)*1.5+(m.r-.5)*.9+(g.r-.5)*.35,f=abs(fract(a)-.5)*2.;
      float st=smoothstep(.40,.56,f+(m.g-.5)*.4);vec3 pale=mix(C(120.,168.,72.),C(176.,206.,122.),m.b),dark=mix(C(16.,62.,24.),C(30.,88.,34.),g.g);
      col=mix(dark,mix(pale,dark,smoothstep(.62,.72,g.b)*.4),st);h=n.g*.012;gloss=1.;rough=.17;sss=.05;deep=col;`,
    inside: `float rho=length(p.xz),th=atan(p.z,p.x);vec4 m=n3(p*.8),g=n3(p*3.2),q=n3(p*8.);float e=s+(m.r-.5)*.03;
      vec3 fl=mix(C(214.,22.,34.),C(244.,58.,58.),smoothstep(.3,.75,g.r*.55+m.g*.45));fl=mix(fl,C(255.,132.,118.),smoothstep(.62,.8,q.g*.5+g.b*.5)*.45);fl=mix(fl,C(255.,150.,140.),smoothstep(.05,.0,abs(fract(th/6.28318*6.+m.b*.3)-.5)*rho)*.25);
      col=mix(fl,C(255.,176.,160.),smoothstep(.80,.87,e));col=mix(col,C(236.,240.,204.),smoothstep(.85,.905,e));col=mix(col,C(176.,206.,120.),smoothstep(.925,.96,e));col=mix(col,C(22.,70.,28.),smoothstep(.968,.982,s));
      float in_=smoothstep(.9,.82,e);h=in_*(q.r*.012+g.g*.02);wet=mix(.5,1.,in_);sss=in_*.8;deep=C(255.,50.,40.);rough=mix(.35,.2,in_);
      vec2 a=vec2((th/6.28318+.5)*11.,p.y*4.6);float row=floor(a.y);a.x+=row*.5;vec2 id=vec2(mod(floor(a.x),11.),row);vec3 r=hash3(vec3(id,2.)+uSeed);if(r.z>.22){vec3 t=vec3(s-(.56+r.x*.17),(fract(a.x)-.5-(r.y-.5)*.4)*6.28318/11.*rho,(fract(a.y)-.5)/4.6);float w=.042*(1.+t.x*5.);float z=length(vec3(t.x/.088,t.y/w,t.z/w))-1.;
        if(z<.6){float i=smoothstep(.12,.0,z);col=mix(col*mix(.6,1.,smoothstep(0.,.6,z)),mix(C(20.,10.,8.),C(54.,28.,18.),r.y),i);h+=i*.03*(1.-z*z);sss*=1.-i;rough=mix(rough,.12,i);}}`,
  },
  kiwi: {
    skin: `vec4 n=n3(p*.6),g=n3(p*vec3(9.,5.,9.)),q=n3(p*vec3(15.,8.,15.));col=mix(C(104.,72.,34.),C(150.,112.,58.),n.r*.6+g.r*.5);col*=.55+.75*q.g;h=g.g*.03+q.r*.022;gloss=.35;rough=.85;fuzz=.55;fuzzC=C(206.,164.,104.);col=mix(col,C(60.,40.,22.),smoothstep(.975,.99,abs(d.y)));sss=.05;deep=col;`,
    inside: `float rho=length(p.xz),th=atan(p.z,p.x);vec4 m=n3(p*.9),g=n3(p*4.);float cr=egg(p+(m.rgb-.5)*.05,vec3(.23,.62,.23));float x=max(cr,0.);
      float ray=n3(vec3(cos(th),sin(th),.0)*2.6+vec3(0.,p.y*.25,uSeed)).r,ray2=n3(vec3(cos(th),sin(th),.3)*6.+vec3(0.,p.y*.2,0.)).g;
      vec3 fl=mix(C(62.,122.,10.),C(150.,196.,44.),smoothstep(.30,.72,ray*.55+ray2*.45));fl=mix(fl,C(172.,208.,72.),smoothstep(.62,.95,s)*.6);fl=mix(fl,C(206.,226.,122.),smoothstep(.5,.0,x)*smoothstep(.42,.66,ray2)*.8);
      col=mix(C(244.,240.,196.),fl,smoothstep(-.12,.16,cr+(ray2-.5)*.35));col=mix(col,C(96.,66.,30.),smoothstep(.972,.985,s));h=(ray2*.02+g.r*.01)*smoothstep(-.1,.3,cr);wet=1.;sss=.75;deep=C(120.,220.,10.);rough=.18;
      vec2 a=vec2((th/6.28318+.5)*24.,p.y*6.5);float row=floor(a.y);a.x+=row*.5;vec3 r=hash3(vec3(mod(floor(a.x),24.),row,4.)+uSeed);float lim=.34*sqrt(max(0.,1.-p.y*p.y/.66));vec3 t=vec3(rho-(lim*.92+.03+r.x*.16),(fract(a.x)-.5-(r.y-.5)*.3)*6.28318/24.*rho,(fract(a.y)-.5)/6.5);
      float z=egg(t,vec3(.056,.027,.034));if(z<.7&&r.z>.12&&lim>.05){float i=smoothstep(.15,.0,z);col=mix(col*mix(.6,1.,smoothstep(0.,.7,z)),C(18.,12.,16.),i);h+=i*.022*(1.-z*z);sss*=1.-i;}`,
  },
  apple: {
    skin: `vec4 n=n3(p*.45),g=n3(vec3(d.xz*2.6,p.y*.22)),q=n3(vec3(d.xz*6.,p.y*.4));float red=smoothstep(.26,.62,n.r*.55+g.r*.35+q.g*.18+d.y*-.06+.04);col=mix(mix(C(226.,186.,66.),C(212.,96.,38.),q.r),mix(C(150.,8.,16.),C(196.,24.,26.),q.g),red);
      vec3 l=cells(p*8.);col=mix(col,C(244.,206.,150.),smoothstep(.10,.05,l.x)*.55*step(.35,l.z));col=mix(col,C(126.,120.,40.),smoothstep(.86,.985,d.y)*.75);h=n.g*.01;gloss=1.;rough=.14;sss=.08;deep=col;`,
    inside: `float rho=length(p.xz),th=atan(p.z,p.x);vec4 m=n3(p*.8),g=n3(p*5.),q=n3(p*9.);col=mix(C(250.,240.,200.),C(240.,222.,160.),m.r*.7+g.r*.3);col=mix(col,C(206.,212.,130.),smoothstep(.86,.97,s)*.45);
      float a=(th/6.28318+.5)*5.,id=floor(a),f=fract(a)-.5,line=.40+.07*cos(f*6.28318*2.);col=mix(col,C(196.,200.,116.),smoothstep(.022,.0,abs(length(vec2(rho,p.y*.72))-line))*.5);
      col=mix(col,C(190.,20.,24.),smoothstep(.972,.985,s));h=q.r*.004+g.g*.006;wet=.55;sss=.35;deep=C(255.,226.,130.);rough=.34;
      vec3 t=vec3(cos(f*1.2566)*rho-.175,p.y+.02,sin(f*1.2566)*rho);float c=egg(t,vec3(.145,.25,.062));if(c<.4){float in_=smoothstep(.03,-.04,c);col=mix(col,C(214.,190.,120.),smoothstep(.4,.0,c)*.6);col=mix(col,C(128.,92.,44.),in_);h-=in_*.03;sss*=1.-in_*.8;float z=egg(t-vec3(-.01,-.03,0.),vec3(.072,.15,.042));if(z<.05){float i=smoothstep(.05,-.05,z);col=mix(col,mix(C(70.,32.,12.),C(236.,220.,180.),smoothstep(-.25,-.4,z)),i);h+=i*.03;}}
      col=mix(col,C(150.,110.,60.),smoothstep(.03,.012,rho)*.5);`,
  },
  strawberry: {
    skin: `float lat=acos(clamp(d.y,-1.,1.))/3.14159*11.,row=floor(lat),cnt=max(3.,floor(sin((row+.5)/11.*3.14159)*17.)),a=(atan(p.z,p.x)/6.28318+.5)*cnt+row*.5;vec2 t=vec2((fract(a)-.5)/cnt*6.28318*length(p.xz),(fract(lat)-.5)/11.*3.14159);
      vec4 n=n3(p*.6),m=n3(p*3.);float pit=smoothstep(.0,.115,length(t*vec2(1.15,.85))),z=length(t/vec2(.026,.044));col=mix(C(172.,6.,16.),C(222.,22.,26.),n.r*.7+m.r*.3);col=mix(col,C(244.,170.,120.),smoothstep(.72,1.,d.y+(n.g-.5)*.3)*.6);col*=.62+.42*pit;h=pit*.05;
      float i=smoothstep(1.05,.85,z);col=mix(col,mix(C(214.,160.,58.),C(246.,214.,120.),fract(a*.37)),i);h+=i*.022;gloss=1.;rough=.2;sss=.4;deep=C(255.,30.,20.);`,
    inside: `float rho=length(p.xz),th=atan(p.z,p.x);vec4 m=n3(p*.9),g=n3(p*4.);float ray=n3(d*2.8+uSeed).r,ray2=n3(d*6.5).g;float cr=egg(p-vec3(0.,.12,0.)+(m.rgb-.5)*.08,vec3(.24,.62,.24));
      vec3 fl=mix(C(216.,24.,30.),C(250.,96.,84.),smoothstep(.98,.45,s));fl=mix(fl,C(255.,206.,188.),smoothstep(.46,.68,ray*.5+ray2*.5)*smoothstep(.98,.6,s)*.75);
      col=mix(mix(C(255.,232.,216.),C(252.,176.,156.),m.b),fl,smoothstep(-.25,.32,cr));float gap=egg(p-vec3(0.,.16,0.),vec3(.07,.36,.05));col=mix(col,C(226.,110.,96.),smoothstep(.15,-.2,gap)*.8);h=ray2*.018+g.r*.012-smoothstep(.1,-.3,gap)*.02;col=mix(col,C(176.,8.,16.),smoothstep(.955,.985,s));wet=.95;sss=.85;deep=C(255.,40.,30.);rough=.2;`,
  },
  peach: {
    skin: `vec4 n=n3(p*.4),m=n3(p*1.5),q=n3(p*10.);float bl=smoothstep(.28,.68,n.r*.7+m.r*.25+d.x*.16);col=mix(C(250.,176.,72.),C(206.,48.,40.),bl);col=mix(col,C(255.,206.,110.),smoothstep(.55,.75,m.g)*.3);col*=.9+.18*q.r;h=q.g*.006;gloss=.3;rough=.8;fuzz=.6;fuzzC=C(255.,196.,160.);sss=.25;deep=C(255.,110.,40.);`,
    inside: `float rho=length(p.xz);vec4 m=n3(p*.9),g=n3(p*4.),q=n3(p*9.);float ray=n3(d*3.4+uSeed).r,ray2=n3(d*8.).g;float z=egg(p+(g.rgb-.5)*.035,vec3(.34,.44,.27));
      vec3 fl=mix(C(255.,176.,48.),C(255.,206.,96.),m.r*.6+ray*.4);fl=mix(fl,C(214.,40.,34.),smoothstep(.75,.0,z-(ray2-.5)*1.2)*.9);fl=mix(fl,C(226.,70.,40.),smoothstep(.945,.985,s));
      vec3 st=mix(C(96.,52.,28.),C(166.,104.,60.),q.r*.6+g.r*.5);float ker=egg(p,vec3(.15,.25,.10));st=mix(mix(C(236.,214.,176.),C(150.,86.,44.),smoothstep(-.12,.0,ker)),st,smoothstep(.0,.08,ker));
      float i=smoothstep(.03,-.03,z);col=mix(fl*mix(.6,1.,smoothstep(0.,.18,z)),st,i);h=mix(ray2*.022+g.g*.01,.012+q.g*.03,i);wet=mix(1.,.4,i);sss=.9*(1.-i);deep=C(255.,140.,20.);rough=mix(.17,.5,i);`,
  },
  dragonfruit: {
    skin: `vec4 n=n3(p*.5),m=n3(p*2.);col=mix(C(196.,20.,92.),C(236.,62.,128.),n.r*.6+m.r*.4);col=mix(col,C(238.,150.,120.),smoothstep(.6,.8,m.g)*.25);h=m.b*.02;gloss=.8;rough=.36;sss=.3;deep=C(255.,40.,120.);`,
    inside: `vec4 m=n3(p*.9),g=n3(p*4.);float e=s+(m.r-.5)*.025;col=mix(C(250.,248.,248.),C(224.,224.,232.),g.r*.6+m.g*.4);float in_=smoothstep(.905,.885,e);col=mix(mix(C(244.,96.,160.),C(206.,20.,104.),smoothstep(.9,.99,e)),col,in_);col=mix(col,C(255.,190.,216.),smoothstep(.82,.9,e)*in_*.7);
      h=g.g*.016+m.b*.02;wet=mix(.5,1.,in_);sss=mix(.35,.6,in_);deep=mix(C(255.,30.,120.),C(255.,236.,244.),in_);rough=.18;
      if(e<.88){vec3 c=p*8.5,b=floor(c),r=hash3(b+uSeed),t=c-b-.28-.44*r;float z=length(t/vec3(.2,.27,.2))-1.;if(z<.9){float i=smoothstep(.2,.0,z);col=mix(col*mix(.66,1.,smoothstep(0.,.9,z)),C(20.,16.,22.),i);h+=i*.014*(1.-z*z);sss*=1.-i;}}`,
  },
  pomegranate: {
    skin: `vec4 n=n3(p*.45),m=n3(p*1.7),q=n3(p*7.);col=mix(C(150.,14.,26.),C(206.,46.,38.),n.r*.7+m.r*.3);col=mix(col,C(226.,150.,80.),smoothstep(.55,.8,m.g*.6+n.g*.4)*.55);col*=.88+.2*q.r;h=m.b*.03+q.g*.006;gloss=.9;rough=.34;sss=.06;deep=col;`,
    inside: `float rho=length(p.xz),th=atan(p.z,p.x);vec4 m=n3(p*.8),g=n3(p*4.);float a=(th/6.28318+.5)*6.+(m.r-.5)*.8,f=fract(a)-.5,dm=(.5-abs(f))*6.28318/6.*rho,lay=abs(p.y-.12+(m.g-.5)*.3);float wall=min(min(dm,lay*1.2),rho-.03+(m.b-.5)*.1);float e=.885-s+(g.r-.5)*.02;float room=min(wall-.028,e);
      vec3 cr=mix(C(248.,226.,170.),C(236.,190.,120.),g.g*.6+m.b*.3);cr=mix(cr,C(176.,30.,34.),smoothstep(.965,.985,s));
      vec3 v=cells27(p*vec3(6.4)+uSeed);float ar=smoothstep(.02,.11,v.y)*smoothstep(.0,.03,room);float seed=smoothstep(.30,.12,v.x);
      vec3 ru=mix(C(150.,2.,22.),C(226.,22.,52.),v.z*.7+smoothstep(.6,.1,v.x)*.3);ru=mix(ru,C(248.,150.,140.),seed*.55);col=mix(cr*mix(.62,1.,smoothstep(.05,.0,room)),ru,ar);h=ar*(.035*smoothstep(.0,.35,v.y)+.01)+(1.-ar)*g.r*.012;wet=mix(.4,1.,ar);sss=mix(.2,1.,ar);deep=mix(C(255.,190.,120.),C(255.,10.,40.),ar);rough=mix(.5,.08,ar);`,
  },
  pineapple: {
    skin: `float a=(atan(p.z,p.x)/6.28318+.5)*8.,v=p.y*3.4;vec2 g=vec2(a+v,a-v);vec2 id=floor(g),f=fract(g)-.5;float e=.5-max(abs(f.x),abs(f.y)),eye=length(f);vec4 n=n3(p*2.),m=n3(p*.6);vec3 r=hash3(vec3(mod(id.x,8.),mod(id.y,8.),1.));
      col=mix(C(150.,92.,22.),C(222.,150.,36.),n.r*.6+r.x*.4);col=mix(col,C(110.,122.,40.),smoothstep(-.2,.9,p.y+(m.r-.5)*1.2)*.65);col=mix(col,C(240.,196.,92.),smoothstep(.34,.1,eye)*.35);col=mix(col,C(66.,40.,16.),smoothstep(.09,.0,e)*.85);col=mix(col,C(84.,50.,24.),smoothstep(.11,.05,eye+(n.g-.5)*.06));h=smoothstep(.0,.3,e)*.075-smoothstep(.12,.03,eye)*.03+n.b*.02;gloss=.7;rough=.5;sss=.06;deep=col;`,
    inside: `float rho=length(p.xz),th=atan(p.z,p.x);vec4 m=n3(p*.8),g=n3(p*4.),q=n3(vec3(d.xz*3.4,p.y*.9)*1.6);float ray=n3(vec3(cos(th)*3.,p.y*2.2,sin(th)*3.)).r,ray2=n3(vec3(cos(th)*7.,p.y*5.,sin(th)*7.)).g;
      vec3 fl=mix(C(240.,186.,40.),C(255.,226.,110.),ray*.5+ray2*.5);fl=mix(fl,C(255.,240.,170.),smoothstep(.6,.75,ray2)*.5);float core=smoothstep(.2,.155,rho+(m.r-.5)*.05);col=mix(fl,mix(C(250.,232.,158.),C(238.,212.,120.),g.r),core);col=mix(col,C(206.,150.,30.),smoothstep(.02,.0,abs(rho-.185))*.4);
      vec2 a=vec2((th/6.28318+.5)*16.,p.y*7.);vec2 f=fract(a+vec2(floor(a.y)*.5,0.))-.5;float pit=smoothstep(.34,.12,length(f*vec2(1.,1.2)))*smoothstep(.80,.88,s)*smoothstep(.97,.93,s);col=mix(col,C(150.,92.,26.),pit*.85);float skin=smoothstep(.925,.95,s+(g.g-.5)*.04);col=mix(col,mix(C(120.,76.,26.),C(96.,104.,36.),m.g),skin);h=(ray2*.026+g.b*.014)*(1.-skin)-pit*.02+skin*g.r*.02;wet=mix(1.,.3,max(skin,core*.4));sss=.85*(1.-skin);deep=C(255.,190.,20.);rough=.2;`,
  },
  mango: {
    skin: `vec4 n=n3(p*.4),m=n3(p*1.6);float bl=smoothstep(.36,.68,n.r*.6+d.x*.2+d.y*.14+m.r*.15);col=mix(mix(C(236.,168.,30.),C(120.,146.,44.),smoothstep(.45,.7,n.g+d.y*-.12)),C(206.,54.,36.),bl);vec3 l=cells(p*11.);col=mix(col,C(250.,214.,120.),smoothstep(.09,.04,l.x)*.5*step(.4,l.z));h=n.b*.012;gloss=.9;rough=.24;sss=.12;deep=C(255.,140.,20.);`,
    inside: `vec4 m=n3(p*.9),g=n3(p*4.);float ray2=n3(d*7.).g,z=egg(p+(g.rgb-.5)*vec3(.05,.05,.03),vec3(.42,.68,.125));vec3 fl=mix(C(255.,150.,16.),C(255.,192.,52.),m.r*.5+g.g*.5);fl=mix(fl,C(255.,214.,96.),smoothstep(.6,.75,ray2)*.45);fl=mix(fl,C(238.,120.,10.),smoothstep(.35,.0,z)*.6);fl=mix(fl,C(214.,120.,30.),smoothstep(.95,.985,s));
      float hair=n3(vec3(p.x*2.,p.y*7.,p.z*2.)).r;vec3 st=mix(C(196.,158.,96.),C(240.,214.,156.),hair);float ker=egg(p,vec3(.3,.52,.06));st=mix(mix(C(232.,222.,196.),C(150.,110.,66.),smoothstep(-.2,.0,ker)),st,smoothstep(.0,.2,ker));float i=smoothstep(.05,-.05,z);col=mix(fl,st,i);h=mix(ray2*.014+g.r*.01,hair*.03,i);wet=mix(1.,.45,i);sss=.95*(1.-i);deep=C(255.,130.,0.);rough=mix(.13,.45,i);`,
  },
  avocado: {
    skin: `vec4 n=n3(p*.5),q=n3(p*6.);vec3 l=cells(p*9.);col=mix(C(30.,44.,20.),C(74.,96.,36.),n.r*.7+q.r*.3);col=mix(col,C(48.,30.,34.),smoothstep(.45,.75,n.g)*.7);col=mix(col,C(128.,150.,70.),smoothstep(.16,.04,l.x)*.35);h=smoothstep(.55,.1,l.x)*.035+q.g*.008;gloss=.8;rough=.42;sss=.04;deep=col;`,
    inside: `vec4 m=n3(p*.8),g=n3(p*4.);vec3 c0=vec3(0.,-.22,0.);float z=length(p-c0)-.36;float e=s+(m.r-.5)*.03;vec3 fl=mix(C(246.,236.,150.),C(232.,226.,126.),g.r*.6+m.g*.4);fl=mix(fl,C(196.,212.,92.),smoothstep(.62,.88,e));fl=mix(fl,C(120.,160.,52.),smoothstep(.86,.955,e));fl=mix(fl,C(42.,52.,26.),smoothstep(.962,.978,s));fl=mix(fl,C(214.,196.,110.),smoothstep(.05,.0,z)*.6);
      vec3 st=mix(C(120.,66.,34.),C(168.,104.,58.),n3((p-c0)*vec3(2.,3.,2.)).r*.7+g.g*.4);st=mix(st,C(226.,190.,140.),smoothstep(-.03,-.06,z)*.9);st=mix(st,C(206.,164.,112.),smoothstep(.02,.008,abs((p-c0).x+(g.b-.5)*.03))*smoothstep(-.03,-.06,z));float i=smoothstep(.012,-.012,z);col=mix(fl*mix(.68,1.,smoothstep(0.,.07,z)),st,i);h=mix(g.g*.006,g.r*.012-smoothstep(-.02,-.05,z)*.01,i);wet=mix(.55,.5,i);sss=.5*(1.-i);deep=C(220.,230.,90.);rough=mix(.34,.4,i);`,
  },
  fig: {
    skin: `vec4 n=n3(p*.5),q=n3(vec3(atan(p.z,p.x)*3.,p.y*.5,2.));col=mix(C(44.,24.,56.),C(92.,44.,84.),n.r*.6+q.r*.4);col=mix(col,C(120.,132.,60.),smoothstep(.55,1.05,p.y+(n.g-.5)*.4)*.8);col=mix(col,C(150.,110.,130.),smoothstep(.62,.72,q.g)*.3);h=q.r*.02;gloss=.45;rough=.6;fuzz=.35;fuzzC=C(170.,160.,210.);sss=.12;deep=C(200.,40.,90.);`,
    inside: `float th=atan(p.z,p.x);vec4 m=n3(p*.9),g=n3(p*4.);vec3 b=p-vec3(0.,-.08,0.);float L2=length(b*vec3(1.,.86,1.)),in_=smoothstep(.66,.60,L2+(m.r-.5)*.08);vec3 rind=mix(C(246.,228.,206.),C(232.,196.,190.),g.r);rind=mix(rind,C(196.,206.,130.),smoothstep(.86,.94,s)*.7);rind=mix(rind,C(70.,30.,70.),smoothstep(.955,.975,s));
      float fil=n3(vec3(normalize(b+1e-4)*5.)).r*.6+n3(vec3(normalize(b+1e-4)*11.)).g*.4;vec3 fl=mix(C(150.,18.,48.),C(232.,92.,104.),smoothstep(.35,.7,fil));fl=mix(fl,C(250.,196.,170.),smoothstep(.6,.72,fil)*.5);float hol=smoothstep(.2,.05,length(b*vec3(1.,.55,1.))+(m.g-.5)*.12);fl*=1.-hol*.6;col=mix(rind,fl,in_);h=in_*(fil*.03)-hol*.03;wet=mix(.4,1.,in_);sss=mix(.25,.85,in_);deep=C(255.,40.,80.);rough=mix(.45,.16,in_);
      if(L2<.66){vec3 c=p*11.+vec3(.37,.61,.45),k=floor(c),r=hash3(k+uSeed),t=c-k-.3-.4*r;float z=length(t/vec3(.22,.28,.22))-1.;if(z<.6&&r.z>.3){float i=smoothstep(.2,.0,z)*in_;col=mix(col*mix(.75,1.,smoothstep(0.,.6,z)),C(236.,196.,120.),i);h+=i*.014*(1.-z*z);}}`,
  },
  passionfruit: {
    skin: `vec4 n=n3(p*.5),q=n3(p*2.6),r=n3(p*7.);col=mix(C(48.,18.,46.),C(104.,36.,72.),n.r*.6+q.r*.4);col=mix(col,C(150.,90.,96.),smoothstep(.62,.8,q.g)*.35);vec3 l=cells(p*8.);col=mix(col,C(190.,150.,140.),smoothstep(.09,.04,l.x)*.4*step(.5,l.z));h=q.r*.05+r.g*.008;gloss=.8;rough=.36;sss=.05;deep=col;`,
    // A thin pale shell with black seeds, each in its own bag of golden juice.
    inside: `vec4 m=n3(p*.9),g=n3(p*4.);float e=.85-s+(g.r-.5)*.05;vec3 sh=mix(C(252.,240.,226.),C(244.,206.,200.),g.g*.6+m.r*.4);sh=mix(sh,C(214.,110.,130.),smoothstep(.90,.96,s));sh=mix(sh,C(70.,22.,56.),smoothstep(.962,.98,s));vec3 v=cells27(p*vec3(4.3)+uSeed);float in_=smoothstep(-.01,.03,e),wall=smoothstep(.0,.09,v.y);
      vec3 fl=mix(C(226.,120.,4.),C(255.,190.,30.),v.z*.5+g.b*.5);fl=mix(C(255.,214.,90.),fl,wall);float sd=v.x*(.85+.3*v.z);float i=smoothstep(.37,.33,sd);fl=mix(fl*mix(.62,1.,smoothstep(.32,.5,sd)),C(16.,12.,12.),i);col=mix(sh*mix(.7,1.,smoothstep(.02,-.06,e)),fl,in_);h=in_*(.04*smoothstep(.0,.35,v.y)+i*.02*(1.-sd*sd*7.))+(1.-in_)*g.r*.01;wet=mix(.35,1.,in_);sss=mix(.3,1.*(1.-i*.9),in_);deep=mix(C(255.,190.,170.),C(255.,150.,0.),in_);rough=mix(.5,.07,in_);`,
  },
  coconut: {
    skin: `vec4 n=n3(p*.6),f=n3(vec3(atan(p.z,p.x)*2.6,p.y*.55,1.)*vec3(1.,1.,1.)),q=n3(vec3(atan(p.z,p.x)*6.5,p.y*1.2,3.));float fib=f.r*.5+q.g*.5;col=mix(C(58.,34.,18.),C(142.,96.,54.),fib*.8+n.r*.25);col*=.6+.65*q.r;h=fib*.06+q.b*.03;gloss=.4;rough=.75;fuzz=.4;fuzzC=C(196.,146.,92.);sss=0.;deep=col;
      for(int i=0;i<3;i++){float a=float(i)*2.0944;float e=length(d-normalize(vec3(cos(a)*.27,1.,sin(a)*.27)));col=mix(col,C(26.,15.,9.),smoothstep(.13,.09,e));h-=smoothstep(.14,.08,e)*.05;}`,
    // The middle is empty, so look through the cut into the far wall.
    inside: `vec4 m=n3(p*.8),g=n3(p*5.);float shell=smoothstep(.925,.94,s+(m.r-.5)*.012),nut=.70;col=mix(C(252.,252.,246.),C(232.,236.,228.),g.r*.6+m.g*.4);col=mix(col,C(214.,190.,150.),smoothstep(.885,.925,s)*.7);col=mix(col,mix(C(70.,42.,22.),C(116.,76.,44.),g.g),shell);h=g.r*.006+shell*g.g*.03;wet=mix(.8,.2,shell);sss=.45*(1.-shell);deep=C(255.,250.,232.);rough=mix(.2,.7,shell);
      float in_=smoothstep(nut+.012,nut-.012,L);if(in_>0.){vec3 r=normalize(vO);float b=dot(p,r),t=-b+sqrt(max(0.,b*b+nut*nut-L*L));vec3 w=p+r*t;float dep=clamp(t/(nut*1.7),0.,1.),k=n3(w*2.).r;vec3 wall=mix(C(236.,238.,232.),C(150.,160.,164.),dep*.8+k*.15);wall*=mix(1.,.34,smoothstep(.0,.9,dep)*(1.-.5*dep))*(.8+.3*smoothstep(nut-.2,nut,L));col=mix(col,wall,in_);h*=1.-in_;sss*=1.-in_;wet*=1.-in_*.75;}`,
  },
  stone: {
    skin: `vec4 n=n3(p*.6),m=n3(p*2.4),q=n3(p*8.);col=mix(C(44.,50.,58.),C(82.,90.,98.),n.r*.6+m.r*.4);col*=.75+.5*q.r;float b=abs(p.y*.8+p.x*.5+(n.g-.5)*.35+(m.g-.5)*.08);col=mix(col,C(232.,232.,224.),smoothstep(.085,.055,b));h=m.b*.02+q.g*.01;gloss=1.;rough=.3;sss=0.;deep=col;`,
    inside: `col=vec3(.1);h=0.;wet=0.;sss=0.;deep=col;rough=.6;`,
  },
};
const PARTS = `if(vPart.x>.5){float t=vPart.y;vec4 g=n3(p*3.);if(vPart.x<1.5){col=mix(C(70.,46.,24.),C(120.,88.,44.),g.r);gloss=.4;rough=.7;h=g.g*.02;sss=0.;}
  else if(vPart.x<2.5){col=mix(C(54.,104.,26.),C(120.,168.,54.),t*.6+g.r*.4);gloss=.7;rough=.45;h=g.g*.01;sss=.7;deep=C(150.,220.,40.);}
  else if(vPart.x<3.5){col=mix(C(224.,44.,112.),C(122.,176.,60.),smoothstep(.3,.85,t+(g.r-.5)*.3));gloss=.8;rough=.4;h=g.g*.01;sss=.7;deep=mix(C(255.,40.,120.),C(170.,230.,60.),t);}
  else{col=mix(C(176.,40.,34.),C(206.,140.,70.),t+g.r*.3);gloss=.6;rough=.5;h=g.g*.02;sss=.3;deep=C(255.,90.,40.);}fuzz=0.;}`;

const HULL_V = `attribute vec2 part;varying vec3 vP,vW,vN;varying vec2 vPart;void main(){vP=position;vPart=part;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`;
const CAP_V = `uniform vec3 uC,uU,uV;varying vec3 vP,vW,vO;void main(){vP=uC+uU*position.x+uV*position.y;vec4 w=modelMatrix*vec4(vP,1.);vW=w.xyz;vO=transpose(mat3(modelMatrix))*(w.xyz-cameraPosition);gl_Position=projectionMatrix*viewMatrix*w;}`;
const hullF = k => `${COMMON.replace('SHAPE', FRUIT[k].shape)}
varying vec3 vP,vW,vN;varying vec2 vPart;
void main(){vec3 p=vP;for(int i=0;i<uCount;i++)if(dot(uPl[i].xyz,p)>uPl[i].w)discard;
  vec3 d=normalize(p),col,deep=vec3(0.),fuzzC=vec3(0.);float h=0.,gloss=1.,rough=.3,sss=0.,fuzz=0.;{${RECIPE[k].skin}}${PARTS}
  if(dot(uCrack.xyz,uCrack.xyz)>.5&&vPart.x<.5){float e=abs(dot(uCrack.xyz,p)-uCrack.w+(n3(p*2.2).r-.5)*.16+(n3(p*6.).g-.5)*.05);col=mix(col,vec3(.004),smoothstep(.055,.03,e));col=mix(col,C(246.,246.,238.),smoothstep(.018,.008,e));h-=smoothstep(.06,.0,e)*.06;fuzz*=smoothstep(.03,.08,e);}
  vec3 v=normalize(cameraPosition-vW),n=normalize(vN);if(dot(n,v)<0.&&vPart.x>.5)n=-n;n=bumped(n,vW,h*length(vW-(vW-vN)));
  vec3 c=light(col,n,v,vW,gloss,rough,sss,deep,1.);
  if(fuzz>0.){float e=pow(1.-clamp(dot(n,v),0.,1.),2.2);c+=fuzzC*fuzz*e*(uKey*.5+uRim*.7+uSky)*lampAt(vW);}
  if(uIce>0.){float k=n3(p*2.4).r*.6+n3(p*7.).g*.4;float f=smoothstep(.75-uIce*.5,.95-uIce*.45,k+.25*pow(1.-clamp(dot(n,v),0.,1.),2.));c=mix(c,vec3(.55,.8,1.)*(uSky*1.6+uKey*(.35+.45*max(dot(n,uKeyDir),0.)))*lampAt(vW),f*.75);}
  if(uHeat.w>0.&&uCount>0){float g=1e3;for(int i=0;i<uCount;i++)g=min(g,uPl[i].w-dot(uPl[i].xyz,p));c+=uHeat.rgb*uHeat.w*smoothstep(.10,.0,g+(n3(p*5.).r-.5)*.06);}
  ${k === 'stone' ? 'c+=vec3(.5,.66,1.)*pow(1.-clamp(dot(n,v),0.,1.),2.2)*(.12+.95*uLamp.w);' : ''}   // a cold edge, so a stone can be seen outside the lamp
  gl_FragColor=vec4(c,1.);}`;
const capF = k => `${COMMON.replace('SHAPE', FRUIT[k].shape)}
uniform vec3 uN;uniform int uSelf;uniform float uSeed,uScale;varying vec3 vP,vW,vO;
void main(){vec3 p=vP;for(int i=0;i<uCount;i++)if(i!=uSelf&&dot(uPl[i].xyz,p)>uPl[i].w)discard;
  float L=max(length(p),1e-4);vec3 d=p/L;float s=L/shape(d),aa=fwidth(s);float cover=1.-smoothstep(1.-aa*.5,1.+aa*.5,s);if(cover<=.01)discard;s=min(s,1.);
  vec3 col=vec3(1.),deep=vec3(0.);float h=0.,wet=1.,sss=0.,rough=.2;{${RECIPE[k].inside}}
  vec3 v=normalize(cameraPosition-vW),n0=normalize(uN);float film=n3(p*1.1+.3).r;vec3 n=bumped(n0,vW,h*uScale*.7),n2=bumped(n0,vW,(h*.45+film*.035)*uScale);
  float thin=smoothstep(.35,1.,s);vec3 c=light(col,n,v,vW,0.,1.,sss*(.42+.4*thin),deep,.94+.06*smoothstep(1.,.93,s))*.8;
  float down=clamp(.25-n0.y*.9,0.,1.);c+=(col*.62+deep*.3)*(uKey*.34+uRim*.12)*down*lampAt(vW);   // light thrown back up by the wet half below
  float f=.045+.95*pow(1.-clamp(dot(n2,v),0.,1.),5.);c+=studio(reflect(-v,n2),rough*.6)*f*wet*lampAt(vW)*.85;
  if(uIce>0.){float k=n3(p*2.1).g*.55+n3(p*8.).r*.45;c=mix(c,vec3(.62,.86,1.)*(uSky*1.8+uKey*.55)*lampAt(vW),smoothstep(.95-uIce*.6,1.05-uIce*.45,k+s*s*.42)*.7);}
  if(uHeat.w>0.)c+=uHeat.rgb*uHeat.w*(smoothstep(.80,1.,s+(n3(p*4.).r-.5)*.16)+.10);
  gl_FragColor=vec4(c,cover);}`;

// ---- meshes ----
// Soft noise in a box that repeats, four different ones in the four channels.
export function noiseTexture(S = 32) {
  const a = new Uint8Array(S * S * S * 4); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, sm = t => t * t * (3 - 2 * t);
  for (let c = 0; c < 4; c++) {
    const v = new Float32Array(S * S * S);
    for (const [P, amp] of [[4, 0.5], [8, 0.3], [16, 0.2]]) {
      const g = Float32Array.from({ length: P * P * P }, rnd), at = (x, y, z) => g[(x % P) + (y % P) * P + (z % P) * P * P], k = P / S;
      for (let z = 0; z < S; z++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const X = x * k, Y = y * k, Z = z * k, i = X | 0, j = Y | 0, l = Z | 0, u = sm(X - i), w = sm(Y - j), t = sm(Z - l), m = (p, q, r) => p + (q - p) * r;
        v[x + y * S + z * S * S] += amp * m(m(m(at(i, j, l), at(i + 1, j, l), u), m(at(i, j + 1, l), at(i + 1, j + 1, l), u), w), m(m(at(i, j, l + 1), at(i + 1, j, l + 1), u), m(at(i, j + 1, l + 1), at(i + 1, j + 1, l + 1), u), w), t);
      }
    }
    for (let i = 0; i < v.length; i++) a[i * 4 + c] = Math.max(0, Math.min(255, ((v[i] - 0.5) * 1.55 + 0.5) * 255));
  }
  const t = new T.Data3DTexture(a, S, S, S); t.format = T.RGBAFormat; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
function hull(k) {
  const R = FRUIT[k].R, pos = [], nor = [], part = [], idx = [], at = (u, v) => { const x = Math.sin(v) * Math.cos(u), y = Math.cos(v), z = Math.sin(v) * Math.sin(u), r = R(x, y, z); return [x * r, y * r, z * r]; };
  const U = k === 'watermelon' ? 72 : 56, V = k === 'watermelon' ? 48 : 40, E = 0.012, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(c => c / l); };
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
    const u = i / U * 2 * Math.PI, v = j / V * Math.PI, vv = Math.max(0.02, Math.min(Math.PI - 0.02, v)), n = unit(cross(sub(at(u + E, vv), at(u - E, vv)), sub(at(u, vv + E), at(u, vv - E))));
    const p = at(u, v), s = n[0] * p[0] + n[1] * p[1] + n[2] * p[2] < 0 ? -1 : 1; pos.push(...p); nor.push(n[0] * s, n[1] * s, n[2] * s); part.push(0, 0);
    if (j < V && i < U) { const a = i + j * (U + 1), b = a + U + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  // A leaf, scale or crown point: starts at `at`, grows along `out`, bends towards `bend`.
  const leaf = (start, out, bend, len, wide, curl, kind, tipAt = 0.4) => {
    const side = unit(cross(out, bend)), base = pos.length / 3, N = 6; let c = start.slice(), dir = unit(out);
    for (let i = 0; i <= N; i++) {
      const t = i / N, w = wide * (t < tipAt ? 0.75 + 0.25 * t / tipAt : 1 - ((t - tipAt) / (1 - tipAt)) ** 1.5), up = unit(cross(side, dir));
      for (const s of [-1, 0, 1]) { pos.push(...c.map((q, a) => q + side[a] * s * w * 0.5 + up[a] * (s === 0 ? -0.12 * w : 0))); nor.push(...unit(up.map((q, a) => q + side[a] * s * 0.45))); part.push(kind, t); }
      if (i < N) for (const s of [0, 1]) { const a = base + i * 3 + s; idx.push(a, a + 1, a + 3, a + 3, a + 1, a + 4, a, a + 3, a + 1, a + 3, a + 4, a + 1); }   // both sides, because only fronts are drawn
      dir = unit(dir.map((q, a) => q + unit(bend)[a] * curl / N)); c = c.map((q, a) => q + dir[a] * len / N);
    }
  };
  const stem = (y, len, r, lean) => { const base = pos.length / 3, M = 8; for (let j = 0; j <= 4; j++) for (let i = 0; i <= M; i++) { const a = i / M * 2 * Math.PI, t = j / 4, rr = r * (1 - 0.35 * t + (t > 0.9 ? 0.35 : 0)); pos.push(Math.cos(a) * rr + lean * t * t, y + len * t, Math.sin(a) * rr); nor.push(Math.cos(a), 0.1, Math.sin(a)); part.push(1, t); if (j < 4 && i < M) { const q = base + i + j * (M + 1); idx.push(q, q + M + 1, q + 1, q + 1, q + M + 1, q + M + 2); } } const top = pos.length / 3; pos.push(lean, y + len, 0); nor.push(0, 1, 0); part.push(1, 1); for (let i = 0; i < M; i++) idx.push(top, base + 4 * (M + 1) + i + 1, base + 4 * (M + 1) + i); };
  if (k === 'apple') { stem(0.55, 0.62, 0.035, 0.14); }
  if (k === 'avocado') stem(0.99, 0.1, 0.05, 0.02);
  if (k === 'fig') stem(1.1, 0.16, 0.06, 0.05);
  if (k === 'passionfruit') stem(0.98, 0.2, 0.03, 0.06);
  if (k === 'peach') stem(0.74, 0.12, 0.05, 0.02);
  if (k === 'orange' || k === 'grapefruit') stem(0.86, 0.06, 0.06, 0);
  if (k === 'watermelon') stem(1.07, 0.22, 0.05, 0.12);
  if (k === 'strawberry') { stem(0.74, 0.34, 0.035, 0.08); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283 + (i % 2) * 0.12, c = Math.cos(a), s = Math.sin(a); leaf([c * 0.05, 0.79 + (i % 2) * 0.02, s * 0.05], [c, 0.35, s], [c * 0.2, i % 3 ? -1 : 0.6, s * 0.2], 0.62 + (i % 3) * 0.08, 0.26, i % 3 ? 1.3 : 0.7, 2); } }
  if (k === 'dragonfruit') for (let j = 0; j < 7; j++) { const lat = 0.3 + j * 0.4, n = Math.max(3, Math.round(Math.sin(lat) * 7)); for (let i = 0; i < n; i++) { const p = at((i + (j % 2) / 2) / n * 6.283 + j * 0.1, lat), d = unit(p); leaf(p.map(q => q * 0.965), [d[0] * 0.75, d[1] * 0.75 + 0.85, d[2] * 0.75], d, 0.42 + (6 - j) * 0.05, 0.36, 0.9, 3, 0.25); } }
  if (k === 'mango') stem(0.98, 0.1, 0.045, 0.02);
  if (k === 'pineapple') for (let j = 0; j < 5; j++) for (let i = 0, n = 9 - j; i < n; i++) { const a = (i + j * 0.5) / n * 6.283 + j * 0.4, c = Math.cos(a), s = Math.sin(a), t = j / 4, sp = 0.2 - t * 0.15; leaf([c * sp, 0.95 + t * 0.12, s * sp], [c * (1 - t * 0.85), 0.75 + t, s * (1 - t * 0.85)], [c * 0.6, t > 0.6 ? 0.5 : -0.35, s * 0.6], 0.5 + t * 0.5, 0.17 - t * 0.03, 0.8 - t * 0.4, 2, 0.15); }
  if (k === 'pomegranate') for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, c = Math.cos(a), s = Math.sin(a); leaf([c * 0.15, 0.93, s * 0.15], [c * 0.25, 1, s * 0.25], [c, 0, s], 0.36, 0.19, 0.9, 4, 0.3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3)); g.setAttribute('part', new T.BufferAttribute(new Float32Array(part), 2)); g.setIndex(idx); return g;
}

// Lights and the lamp are shared by every fruit.
export const LIGHT = { uNoise: { value: null }, uKey: { value: new T.Color(1, 1, 1) }, uRim: { value: new T.Color(1, 1, 1) }, uSky: { value: new T.Color(0.2, 0.2, 0.2) }, uGround: { value: new T.Color(0.05, 0.05, 0.05) }, uKeyDir: { value: new T.Vector3(-0.45, 0.75, 0.55).normalize() }, uRimDir: { value: new T.Vector3(0.85, 0.25, -0.35).normalize() }, uLamp: { value: new T.Vector4(0, 0, 3, 0) }, uFlash: { value: 0 } };
const hulls = {}, pool = {};
// A cut face starts as an eight-sided shape that just holds the fruit there. The other cuts trim it, so little is drawn only to be thrown away.
const EIGHT = Array.from({ length: 8 }, (_, i) => [Math.cos((i + 0.5) * Math.PI / 4) * 1.0824, Math.sin((i + 0.5) * Math.PI / 4) * 1.0824]), EDGE = 0.02, reach = {};
const farthest = k => reach[k] ||= (() => { const g = hulls[k], p = g.getAttribute('position').array, o = g.getAttribute('part').array; let m = 0; for (let i = 0, j = 0; i < p.length; i += 3, j += 2) if (!o[j]) m = Math.max(m, p[i] ** 2 + p[i + 1] ** 2 + p[i + 2] ** 2); return m; })();   // squared
function faceShape() { const g = new T.BufferGeometry(), a = new T.BufferAttribute(new Float32Array(12 * 3), 3), idx = []; a.setUsage(T.DynamicDrawUsage); g.setAttribute('position', a); for (let i = 1; i < 11; i++) idx.push(0, i, i + 1); g.setIndex(idx); return g; }
function trim(g, c, u, v, planes, self, k) {
  const wide = Math.sqrt(Math.max(0, farthest(k) - planes[self][3] ** 2)) + EDGE; let shape = EIGHT.map(q => [q[0] * wide, q[1] * wide]); const d = ([x, y], q) => q[0] * (c.x + u.x * x + v.x * y) + q[1] * (c.y + u.y * x + v.y * y) + q[2] * (c.z + u.z * x + v.z * y) - q[3] - EDGE;
  planes.forEach((q, i) => { if (i === self) return; const out = []; shape.forEach((a, k) => { const b = shape[(k + 1) % shape.length], da = d(a, q), db = d(b, q); if (da <= 0) out.push(a); if (da <= 0 !== db <= 0) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }); shape = out; });
  const p = g.getAttribute('position'), n = Math.min(12, shape.length); for (let i = 0; i < n; i++) p.setXYZ(i, shape[i][0], shape[i][1], 0); p.needsUpdate = true; g.setDrawRange(0, Math.max(0, n - 2) * 3);
}
// The same for the skin of quarters and slices: only the triangles that can be seen are kept. The shared points stay as they are.
function part(whole, planes) {
  const pos = whole.getAttribute('position').array, idx = whole.index.array, away = new Uint8Array(pos.length / 3), keep = []; planes.forEach((q, k) => { for (let i = 0, j = 0; i < pos.length; i += 3, j++) if (q[0] * pos[i] + q[1] * pos[i + 1] + q[2] * pos[i + 2] > q[3]) away[j] |= 1 << k; });
  for (let i = 0; i < idx.length; i += 3) if (!(away[idx[i]] & away[idx[i + 1]] & away[idx[i + 2]])) keep.push(idx[i], idx[i + 1], idx[i + 2]);
  const g = new T.BufferGeometry(); for (const n of ['position', 'normal', 'part']) g.setAttribute(n, whole.getAttribute(n)); g.setIndex(keep); return g;
}
const v3 = () => ({ value: new T.Vector3() });
// One drawable piece of fruit: its outside, and up to three cut faces.
// Clear ice around a frozen fruit: the fruit's own shape, a little bigger, with chipped faces and frost at the rim.
const ICE_V = 'attribute vec2 part;varying vec3 vP,vW,vN;void main(){vP=position;vec4 w=modelMatrix*vec4(part.x>.5?vec3(0.):position*1.1+normal*.05,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}';
const iceF = () => `${COMMON.replace('SHAPE', '1.')}varying vec3 vP,vW,vN;void main(){vec3 v=normalize(cameraPosition-vW),c0=cells(vP*2.6);vec3 tilt=hash3(vec3(c0.z*91.,c0.z*37.,5.))-.5;vec3 n=normalize(normalize(vN)+tilt*.75);float f=pow(1.-clamp(dot(normalize(vN),v),0.,1.),2.),edge=smoothstep(.07,.0,c0.y),fr=n3(vP*2.2).r*.6+n3(vP*7.).g*.4;
  float a=clamp(.10+f*.62+edge*.22+smoothstep(.55,.75,fr)*.38,0.,.9);vec3 c=mix(vec3(.30,.52,.72),vec3(.78,.9,1.),f+edge*.5+smoothstep(.5,.75,fr)*.6)*(uSky*1.7+uKey*(.25+.4*max(dot(n,uKeyDir),0.)));vec3 s=studio(reflect(-v,n),.08)*(.10+.7*pow(1.-clamp(dot(n,v),0.,1.),3.));float g=lampAt(vW)*(1.+uFlash);gl_FragColor=vec4((c*a+s)*g,a);}`;
let iceMat = null;
export class Piece {
  static take(k) { const p = pool[k]?.pop() || new Piece(k); p.group.visible = true; return p; }
  constructor(k) {
    this.k = k; this.group = new T.Group(); this.pl = { value: [new T.Vector4(), new T.Vector4(), new T.Vector4()] }; this.count = { value: 0 }; this.seed = { value: 0 }; this.scale = { value: 1 };
    this.crack = { value: new T.Vector4() }; const shared = { ...LIGHT, uPl: this.pl, uCount: this.count, uCrack: this.crack, uHeat: this.heat = { value: new T.Vector4() }, uIce: this.ice = { value: 0 } };
    this.hull = new T.Mesh(hulls[k] ||= hull(k), new T.ShaderMaterial({ uniforms: shared, vertexShader: HULL_V, fragmentShader: hullF(k) })); this.hull.frustumCulled = false; this.group.add(this.hull);
    this.caps = [0, 1, 2].map(i => { const m = new T.Mesh(faceShape(), new T.ShaderMaterial({ uniforms: { ...shared, uC: v3(), uU: v3(), uV: v3(), uN: v3(), uSelf: { value: i }, uSeed: this.seed, uScale: this.scale }, vertexShader: CAP_V, fragmentShader: capF(k), side: T.DoubleSide, alphaToCoverage: true })); m.frustumCulled = false; m.visible = false; this.group.add(m); return m; });
  }
  set(planes, seed) {
    this.freeze(false); this.crack.value.set(0, 0, 0, 0); this.heat.value.w = 0; this.ice.value = 0; this.count.value = planes.length; this.seed.value = seed;
    this.caps.forEach((m, i) => { const p = planes[i]; m.visible = !!p; if (!p) return; const u = m.material.uniforms, n = new T.Vector3(p[0], p[1], p[2]); this.pl.value[i].set(p[0], p[1], p[2], p[3]); u.uC.value.copy(n).multiplyScalar(p[3]); u.uU.value.set(n.y, n.z, n.x).cross(n).normalize(); u.uV.value.copy(n).cross(u.uU.value); m.n = n; trim(m.geometry, u.uC.value, u.uU.value, u.uV.value, planes, i, this.k); });
    if (this.own) { for (const n of ['position', 'normal', 'part']) this.own.deleteAttribute(n); this.own.dispose(); this.own = null; }   // the points are shared, so only the list of triangles goes
    this.hull.geometry = planes.length > 1 ? this.own = part(hulls[this.k], planes) : hulls[this.k];
  }
  freeze(on) {
    this.shell = on; this.ice.value = on ? 0.25 : 0; if (!on) { if (this.glaze) this.glaze.visible = false; return; }
    if (!this.glaze) { iceMat ||= new T.ShaderMaterial({ uniforms: { ...LIGHT, uPl: this.pl, uCount: { value: 0 } }, vertexShader: ICE_V, fragmentShader: iceF(), transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor }); this.glaze = new T.Mesh(hulls[this.k], iceMat); this.glaze.frustumCulled = false; this.glaze.renderOrder = 5; this.group.add(this.glaze); }
    this.glaze.visible = true;
  }
  // o: middle of the whole fruit in the world, q: [x, y, z, w], r: size
  place(o, q, r) { this.group.position.set(o[0], o[1], o[2]); this.group.quaternion.set(q[0], q[1], q[2], q[3]); this.group.scale.setScalar(r); this.scale.value = r; for (const m of this.caps) if (m.visible) m.material.uniforms.uN.value.copy(m.n).applyQuaternion(this.group.quaternion); }
  free() { this.group.removeFromParent(); (pool[this.k] ||= []).push(this); }
}
