// The shaders. One draws a jar (or, with VAULT, the big striped keepsake), one draws loose grains.
const SHAPES = `
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 hash3(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yxz+33.33); return fract((q.xxy+q.yzz)*q.zyx); }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,s,-s,c); }
float seg(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,d=b-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.)); }
float box(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
// The flake that goes with each colour, about one unit across from the middle. Negative is inside.
float shape(int i,vec2 p){
  if(i==0){ p.y+=.55; p.x=abs(p.x); p*=.78; float d=p.y+p.x>1. ? length(p-vec2(.25,.75))-.3536 : sqrt(min(dot(p-vec2(0,1),p-vec2(0,1)),dot(p-.5*max(p.x+p.y,0.),p-.5*max(p.x+p.y,0.))))*sign(p.x-p.y); return d/.78; }
  if(i==1){ const vec2 a=vec2(.809,-.588),b=vec2(-.809,-.588); p.x=abs(p.x); p-=2.*max(dot(a,p),0.)*a; p-=2.*max(dot(b,p),0.)*b; p.x=abs(p.x); p.y-=1.08;
const vec2 e=vec2(.294,-.5955); return length(p-e*clamp(dot(p,e)/dot(e,e),0.,1.08))*sign(p.y*e.x-p.x*e.y); }
  if(i==2) return max(length(p)-.98,.78-length(p-vec2(.5,.22)));
  if(i==3){ p.y+=.12; const float k=1.732; p.x=abs(p.x)-.95; p.y+=.95/k; if(p.x+k*p.y>0.) p=vec2(p.x-k*p.y,-k*p.x-p.y)/2.; p.x-=clamp(p.x,-1.9,0.); return -length(p)*sign(p.y); }
  if(i==4) return (abs(p.x)*1.35+abs(p.y)-1.08)*.6;
  if(i==5) return abs(length(p)-.7)-.24;
  if(i==6) return box(p,vec2(.78),.1);
  if(i==7){ p.x=abs(p.x); p.y*=.92; return length(p+vec2(.55,0))-1.1; }
  if(i==8){ p=abs(p); return max(p.x*.866+p.y*.5,p.y)-.84; }
  if(i==9){ p=abs(p); if(p.y>p.x) p=p.yx; return box(p,vec2(.98,.34),.06); }
  float d=p.x<0.&&p.y<.35?9.:abs(length(p-vec2(0,.35))-.48)-.16; // a question mark, for mysteries
  return min(min(d,seg(p,vec2(0,-.13),vec2(0,-.3))-.16),length(p-vec2(0,-.8))-.2);
}
vec3 rainbow(float t){ return .62+.38*cos(6.2832*(t+vec3(0,.33,.67))); }
`;

export const JAR_VS = `#version 300 es
in vec2 q; uniform vec2 uView,uBase; uniform vec4 uBox; uniform vec2 uTurn,uScale; out vec2 p;
void main(){ p=mix(uBox.xy,uBox.zw,q); vec2 s=p*uScale;
  vec2 w=uBase+vec2(s.x*uTurn.x+s.y*uTurn.y, s.x*uTurn.y-s.y*uTurn.x);
  gl_Position=vec4(w/uView*2.-1.,0,1); gl_Position.y*=-1.; }`;

export const JAR_FS = vault => `#version 300 es
precision highp float; precision highp int;
${vault ? '#define VAULT' : ''}
in vec2 p; out vec4 o;
uniform float uW,uH,uUnit,uPx,uTime,uSlope,uMound,uFlow,uShake,uHolo,uGlow,uCork,uBold,uFade,uShadow; uniform int uN,uMarks;
uniform vec3 uCol[5]; uniform vec4 uInfo[5]; uniform float uAmt[5]; uniform vec3 uFlowCol; uniform vec2 uLight;
uniform vec4 uForm,uForm2; uniform vec3 uTint,uLid; uniform int uDeco,uMark,uMarkShape; uniform vec3 uMarkCol; uniform float uShut;
#ifdef VAULT
uniform sampler2D uLayers; uniform float uCount,uRoom,uFull,uPicOn; uniform vec3 uAll[10]; uniform sampler2D uPic;
#endif
${SHAPES}
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
// uForm: bottom corner, shoulder corner, neck half width, neck height. uForm2: waist, facets, lip, unused.
float jar(vec2 p){
  float top=uH-uForm.w, y=clamp(p.y/top,0.,1.), w=uW*(1.-uForm2.x*pow(abs(y*2.-1.),2.5));
  vec2 c=vec2(p.x,p.y-top*.5); float r=p.y<top*.5?uForm.x:uForm.y; float d;
  if(uForm2.y>.5){ vec2 a=abs(c)-vec2(w,top*.5); d=max(max(a.x,a.y),(a.x+a.y+r)*.7071); } else d=box(c,vec2(w,top*.5),r);
  d=smin(d,box(vec2(p.x,p.y-uH*.5-top*.25),vec2(uForm.z,uH*.5-top*.25),2.),7.);
  return smin(d,box(vec2(p.x,p.y-uH+2.5),vec2(uForm.z+uForm2.z,2.5),2.5),2.);
}
// Two sheets of small flakes. Each has its own tilt, and flashes when the light comes round to it.
vec3 glitter(vec2 g,vec3 base,float seed,vec2 light,inout float flash){
  vec3 c=base; 
  for(int k=0;k<2;k++){
    float cell=k==0?4.6:3.5; vec2 u=rot(float(k)*.7+.2)*g/cell+seed*17.3+float(k)*31.; vec2 id=floor(u); vec3 h=hash3(id);
    vec2 q=rot(h.x*6.28)*(fract(u)-.5-(h.yz-.5)*.22); float m=smoothstep(.46,.36,max(abs(q.x),abs(q.y)*1.25));
    vec2 n=(h.zx*2.-1.); float f=smoothstep(.50,.06,length(n-light));
    c=mix(c,base*(.80+.42*h.y),m*.85); c=mix(c,mix(base,vec3(1),.5),m*step(.84,h.z)*.8); flash=max(flash,m*f);
  }
  return c;
}
void main(){
  float d=jar(p), aa=uPx*.75; vec4 c=vec4(0); if(d>9.&&p.y>7.&&p.y<uH-20.){ o=c; return; }
  // shadow on the shelf
  if(uShadow>0.){ float s=length(vec2(p.x/(uW*1.12),(p.y+1.)/6.5)); c=vec4(.05,.03,.14,1)*uShadow*.62*smoothstep(1.,.1,s);
#ifndef VAULT
    if(uN>0) c.rgb+=mix(uCol[0],vec3(.62,.65,.75),uInfo[0].z)*uShadow*.75*smoothstep(1.,.0,length(vec2(p.x/(uW*1.05),(p.y+4.5)/4.5))); // the glitter's colour on the shelf
#endif
  }
  float inside=smoothstep(aa,-aa,d), wall=2.6, well=smoothstep(aa,-aa,d+wall);
  vec4 glass=vec4(mix(vec3(1),uTint,.55),1)*(.15+.20*uGlow); c=mix(c,glass,inside);
  if(well>0.){
    vec2 g=p; if(uShake>0.){ float a=uShake; g+=vec2(sin(p.y*.11+uTime*21.)*7.,cos(p.x*.16+uTime*17.)*9.)*a; }
    vec2 light=uLight+vec2(p.x*.006,p.y*.0045); float y=p.y-wall-1.5-p.x*uSlope, flash=0., on=0.; vec3 col=vec3(0); 
#ifdef VAULT
    // Layers of finished jars. The picture's red says how light the glitter is, and its green lifts the layers over it like sand art.
    float h=uRoom/uFull, wob=(sin(p.x*.09)*1.2+sin(p.x*.23+1.)*.5+(hash(floor(vec2(p.x*.6,1.)))-.5)*.5)*min(1.,y*.08)*min(1.,h/5.); vec4 pic=texture(uPic,vec2(p.x/uW*.5+.5,1.-y/uRoom));
    float v=(y+wob)/h-uPicOn*pic.g*1.3*min(1.,y/(h*2.)); int i=int(floor(v)); if(y>=0.&&i<0) i=0;
    if(y>=0.&&float(i)<uCount){ on=1.; int k=int(texelFetch(uLayers,ivec2(i,0),0).r*255.+.5); vec3 b=uAll[k]; 
      if(uPicOn>.5){ vec3 deep=mix(b*.46,vec3(.10,.07,.30),.45), pale=mix(mix(b,vec3(1),.62),vec3(1.,.93,.70),.28); b=mix(deep,mix(mix(b,vec3(.6,.6,.7),.25),pale,smoothstep(.5,1.,pic.r)),smoothstep(0.,.5,pic.r)); }
      col=glitter(g,b,float(k),light,flash); if(uPicOn>.5) flash*=.35+.65*pic.r;
      col*=1.-.16*smoothstep(.72,1.,fract(v))*step(1.,h/uPx); }
#else
    float bed=0.,tall=0.; for(int i=0;i<uN;i++) tall+=uAmt[i]*uUnit;
    float rough=(hash(vec2(floor(p.x*.7),3.))-.5)*1.1+sin(p.x*.31+uInfo[0].x*40.)*.8+sin(p.x*.13+uInfo[0].x*9.)*.9;
    // Find the layer first and shade it once afterwards. Shading inside the loop makes a tablet's graphics chip crawl.
    int i=-1; float a=0., lo=0., hi=0., under=0.;
    for(int n=0;n<uN;n++){
      float an=uAmt[n]*uUnit, last=float(n==uN-1); 
      float l=n==0?-99.:under+rough, t=under+an+rough*(1.-.4*last)+last*uMound*(exp(-p.x*p.x/(uW*uW*.16))-.355); // only the top layer heaps up 
      if(an>.01&&y>=l&&y<t){ i=n; a=an; lo=l; hi=t; bed=under; }
      under+=an;
    }
      if(i>=0){
        on=smoothstep(0.,aa*2.,hi-y); if(i<uN-1) on=1.;
        vec3 base=uCol[i]; float seed=uInfo[i].x, hid=uInfo[i].z; int kind=int(uInfo[i].y); vec3 real=base; if(hid>0.) base=mix(base,vec3(.60,.63,.72),hid);
        col=glitter(g+vec2(0,seed*70.),base,seed,light,flash); 
        // the few large flakes that carry the shape
        float cols=3., cw=(uW*2.-7.)/cols, ch=uUnit/3.; vec2 u=vec2(g.x+uW-3.5,g.y-wall-1.5-bed); u.x+=mod(floor(u.y/ch),2.)*cw*.5-cw*.25; vec2 id=floor(u/vec2(cw,ch)); vec3 r=hash3(id+seed*91.+.5);
        vec2 q=u-(id+.5)*vec2(cw,ch)-(r.xy-.5)*vec2(cw-10.5,2.5); float big=clamp(uW/26.,.9,1.5)*5.1; q=rot((r.z-.5)*1.3)*q/big;
        if(r.x*r.y<.62&&hid<.99&&uAmt[i]>.5){ float s=shape(kind,q)*big; float in1=smoothstep(aa,-aa,s)*(1.-hid), rim=smoothstep(aa,-aa,abs(s)-.45)*(1.-hid);
          float lum=dot(base,vec3(.3,.6,.1)), fl=smoothstep(.75,.0,length(r.yz*2.-1.-light)); vec3 face=mix(mix(base,vec3(1),lum>.62?.62:.42),vec3(1),fl*.6);
          face=mix(face,mix(face,rainbow(r.x+light.x+q.x*.2),.55),uHolo); col=mix(col,face,in1*.92); col=mix(col,base*.62,rim*.75); flash*=1.-in1*.8; }
        if(hid>0.){ col=mix(col,vec3(.72,.75,.83),hid*.5); flash*=1.-hid*.7; }
        // a fine dark line where the colour changes
        if(i>0){ float differ=step(.01,distance(uCol[i],uCol[i-1])+abs(uInfo[i].z-uInfo[i-1].z)); col*=1.-.30*differ*smoothstep(1.7,.2,y-lo); }
        if(i<uN-1){ float differ=step(.01,distance(uCol[i],uCol[i+1])+abs(uInfo[i].z-uInfo[i+1].z)); col*=1.-.22*differ*smoothstep(1.3,.1,hi-y); }
        if(uBold>.5&&uAmt[i]>.6){ vec2 b=vec2(p.x,y-bed-a*.5)/(uUnit*.33); float s=shape(hid>.5?10:kind,b)*uUnit*.33; col=mix(col,vec3(.08,.08,.2),smoothstep(aa,-aa,s-2.2)*.92); col=mix(col,vec3(1),smoothstep(aa,-aa,s)); flash*=smoothstep(-1.,4.,s); }
        else if(hid>0.){ float s=shape(10,vec2(p.x,y-bed-a*.5)/(uUnit*.27))*uUnit*.27; col=mix(col,vec3(.95,.96,1),smoothstep(aa,-aa,s)*.8*hid); }
      }
    // glitter running along the lower side to the lip
    if(uFlow!=0.){ float side=uW-wall-p.x*sign(uFlow), th=abs(uFlow)*(3.5+1.5*sin(p.y*.35+uTime*30.)); if(p.y>tall*.6&&side<th&&on<.5){ on=1.; col=glitter(g+vec2(0,uTime*600.),uFlowCol,.4,light,flash); } }
#endif
    flash*=1.-uFade; float round=p.x/uW; float side=round*round; col*=1.-.34*side*side; col*=1.+.16*smoothstep(.55,0.,abs(round+.32)); // lit from the left, darker where the glass turns away
    flash*=1.-.5*side*side;
    vec3 spark=mix(vec3(1),rainbow(hash(floor(g*.25))+uLight.x),uHolo*.8); col=mix(col,spark,min(1.,flash*(.88+uHolo)));
    c=mix(c,vec4(min(col,1.),1),on*well);
  }
  // glass over the top: soft edge, bright rim, a thin reflection
  float rim=smoothstep(wall+1.,0.,abs(d+wall*.5)), out1=smoothstep(aa*1.6,0.,abs(d+.5)); 
  c.rgb=mix(c.rgb,vec3(c.a),rim*.55*inside); c+=(1.-c)*vec4(1)*rim*.30*inside;
  c=mix(c,vec4(mix(vec3(.84,.88,1),uTint,.4),1),out1*inside*.62);
  float body=uH-uForm.w, st=box(p-vec2(-uW*.62,body*.52),vec2(1.7,body*.30),1.7); c=mix(c,vec4(1),smoothstep(aa,-aa,st)*.62*inside);
  // a wide soft reflection of a window, and light caught in the thick glass at the bottom
  c=mix(c,vec4(1),.13*inside*smoothstep(uW*.30,0.,abs(p.x+uW*.40))*smoothstep(0.,14.,p.y-4.)*smoothstep(0.,18.,body-p.y)); c=mix(c,vec4(1),.38*inside*smoothstep(5.5,.5,abs(p.y-3.2))*smoothstep(uW*.95,uW*.2,abs(p.x)));
  st=box(p-vec2(-uW*.62,body*.12),vec2(1.7,2.6),1.7); c=mix(c,vec4(1),smoothstep(aa,-aa,st)*.45*inside);
  st=box(p-vec2(uW*.74,body*.5),vec2(.7,body*.36),.7); c=mix(c,vec4(1),smoothstep(aa,-aa,st)*.30*inside);
#ifndef VAULT
  float tint=c.a>.9?1.:0.; for(int i=1;i<=uMarks;i++){ float my=wall+1.5+float(i)*uUnit; st=box(p-vec2(uW-7.,my),vec2(3.2,.6),.5); c=mix(c,vec4(vec3(1),1),smoothstep(aa,-aa,st)*mix(.6,.75,tint)*inside); }
#endif
  if(uDeco==1){ float b=min(abs(p.y-5.),abs(p.y-body+4.))-3.2; b=max(b,d); c=mix(c,vec4(uLid*(.9+.25*cos(p.x*.16+1.)),1),smoothstep(aa,-aa,b)); b=max(min(abs(p.x-uW*.5),abs(p.x+uW*.5))-.8,max(d,max(-p.y+4.,p.y-body+4.))); c=mix(c,vec4(uLid*.92,1),smoothstep(aa,-aa,b)*.55); }
  if(uDeco==2){ float b=max(abs(p.y-uH+uForm.w*.55)-1.6,d-1.); c=mix(c,vec4(uLid*.8,1),smoothstep(aa,-aa,b)); }
  if(uGlow>0.) c+=(1.-c.a)*vec4(1,.98,.86,1)*uGlow*.85*smoothstep(7.,0.,d)*(1.-inside);
#ifndef VAULT
  if(uMark==1){ // a label: takes only this colour
    float R=min(uW*.42,15.); vec2 k=p-vec2(0,uH-uForm.w-R-5.); float s=length(k)-R; c=mix(c,vec4(0,0,0,.28),smoothstep(4.,-1.,length(k+vec2(0,1.5))-R)*step(uCork,-.5)); c=mix(c,vec4(1),smoothstep(aa,-aa,s)); c=mix(c,vec4(uMarkCol,1),smoothstep(aa,-aa,abs(s+1.2)-1.)); c=mix(c,vec4(uMarkCol,1),smoothstep(aa,-aa,shape(uMarkShape,k/(R*.56))*R*.56));
  }
  if(uMark==2&&uShut>=0.){ // a lid that lifts when this colour is finished
    float a=1.-uShut/60., s; c.rgb=mix(c.rgb,vec3(.36,.34,.50)*c.a,.48*inside*step(uShut,.5)); vec2 k=p-vec2(0,uH+3.+uShut); s=box(k,vec2(uForm.z+7.,9.5),4.);
    vec3 m=uMarkCol*(1.08-.30*smoothstep(-2.,-9.,k.y)-.10*step(.5,fract(k.x/4.))*step(k.y,-5.)); c=mix(c,vec4(m,1),smoothstep(aa,-aa,s)*a); c=mix(c,vec4(1),smoothstep(aa,-aa,abs(s+.4)-.7)*.8*a); c=mix(c,vec4(1),smoothstep(aa,-aa,shape(uMarkShape,(k-vec2(0,.5))/6.2)*6.2)*a);
  }
  if(uMark==3&&uCork<0.){ // a funnel: one layer at a time
    vec2 k=p-vec2(0,uH-3.); float t=k.y/15., w=mix(uForm.z*.34,uForm.z+5.,smoothstep(.12,1.,t)), s=max(abs(k.x)-w,max(-k.y-3.,k.y-15.)); vec3 m=mix(vec3(.62,.70,.88),vec3(.97,.98,1),.5+.5*cos(k.x/w*2.6+.9)); if(k.y>12.2) m=vec3(1);
    c=mix(c,vec4(m,1),smoothstep(aa,-aa,s)*.94); c=mix(c,vec4(.30,.33,.52,1),smoothstep(aa,-aa,abs(s+.2)-.5)*.7);
  }
#endif
  if(uCork>=0.){ // the stopper, uCork px above its seat
    vec2 k=p-vec2(0,uH+3.+uCork); float w=uForm.z-1.5, s; 
    if(uDeco==3) s=min(box(k,vec2(w,6.),2.),length(k-vec2(0,13.))-9.); else if(uDeco==1) s=min(box(k-vec2(0,1.),vec2(w+4.,4.5),2.),abs(length(k-vec2(0,9.))-6.)-1.2); else if(uDeco==4) s=box(k-vec2(0,1.),vec2(uForm.z+4.,5.),2.5);
    else { vec2 t=k; t.x/=1.+t.y*.012; s=box(t,vec2(w+1.,8.),2.5); }
    vec3 cc=uLid*(1.05-.35*pow(abs(k.x)/(w+3.),3.)-.12*step(.80,hash(floor(k*.55)))*float(uDeco==0||uDeco==2)); cc=mix(cc,vec3(1),smoothstep(3.,0.,length(k-vec2(-w*.45,4.)))*.45);
    c=mix(c,vec4(cc,1),smoothstep(aa,-aa,s)); c=mix(c,vec4(uLid*.55,1),smoothstep(aa*1.5,0.,abs(s+.5))*.5);
  }
  o=c*(1.-uFade);
}`;

// Copies a jar painted earlier, pixel for pixel.
export const COPY_VS = `#version 300 es
in vec2 q; void main(){ gl_Position=vec4(q*2.-1.,0,1); }`;
export const COPY_FS = `#version 300 es
precision highp float; precision highp int; uniform sampler2D uFrom; uniform ivec2 uOff; out vec4 o; void main(){ o=texelFetch(uFrom,ivec2(gl_FragCoord.xy)+uOff,0); }`;

export const DOT_VS = `#version 300 es
in vec4 a; in vec4 b; uniform vec2 uView; uniform float uRes; out vec4 v; flat out int k; out float s;
void main(){ gl_Position=vec4(a.xy/uView*2.-1.,0,1); gl_Position.y*=-1.; gl_PointSize=max(a.z*1.5,2.)*uRes; s=a.z; v=vec4(b.rgb,a.w); k=int(b.a); }`;
// b.a packs the shape (0 to 9, or 10 for a plain flake) and how brightly it is flashing.
export const DOT_FS = `#version 300 es
precision highp float; precision highp int; in vec4 v; flat in int k; in float s; out vec4 o;
${SHAPES}
void main(){ vec2 p=(gl_PointCoord-.5)*vec2(3,-3); int n=k&15; float t=float(k>>4)/15., f=floor(v.a)/100., a=fract(v.a)*6.2832; 
  p=rot(a)*p; float d=n<10?shape(n,p):max(abs(p.x),abs(p.y)*1.3)-.85; float m=smoothstep(.16,-.16,d)*f; vec3 c=mix(v.rgb,vec3(1),t); if(n<10) c=mix(c,v.rgb*.7,smoothstep(.2,.0,abs(d+.1))*.6); o=vec4(c*m,m); }`;
