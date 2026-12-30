/* The look: flat toon light, surfaces painted pixel by pixel, and dark lines round everything.
   The first pass writes colour plus a part number (in alpha). The second reads both and draws the lines. */
export const WORLD_VERT=`
attribute vec3 tint;attribute vec4 meta;
varying vec3 vP;varying vec3 vN;varying vec3 vW;varying vec3 vM;varying vec3 vC;varying vec4 vK;
uniform float uTime,uOpen;
#ifdef RIG
uniform mat4 uB[11];
#endif
void main(){
  vec3 p=position,n=normal;vP=position;vN=normal;vC=tint;vK=meta;
  if(meta.x>19.5&&meta.x<20.5)p.y+=step(.5,fract(uTime*7.))*.035*uOpen;
#ifdef RIG
  mat4 b=uB[int(meta.z+.5)];p=(b*vec4(p,1.)).xyz;n=mat3(b)*n;
#endif
  vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vM=mat3(modelMatrix)*n;
  gl_Position=projectionMatrix*viewMatrix*w;
}`;
export const WORLD_FRAG=`
varying vec3 vP;varying vec3 vN;varying vec3 vW;varying vec3 vM;varying vec3 vC;varying vec4 vK;
uniform float uTime,uPx,uShadowPass,uDusk,uSunny,uWet,uCloud,uOpen,uFade;
uniform vec3 uSun,uLook,uLit,uShade;uniform mat4 uSunM;uniform sampler2D uShadow;uniform vec3 uLamps[8];uniform int uLampN;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h3(vec3 p){return h1(p.xz+p.y*17.13);}
float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float seam(float v,float w){float f=fract(v/w)*w;return step(f,1.25/uPx);}
void main(){
  if(uShadowPass>.5){gl_FragColor=vec4(1.);return;}
  int k=int(vK.x+.5);vec3 c=vC,N=normalize(vM),L=normalize(vN);if(dot(N,uLook)<0.)N=-N;
  vec2 u;if(abs(L.y)>.97)u=vP.xz;else{vec3 t=normalize(vec3(L.z,0.,-L.x));u=vec2(dot(vP,t),dot(vP,cross(L,t)));}
  float glow=0.,bump=0.;vec2 g=floor(u*14.);
  if(k==1){float a=h1(g),b=soft(u*.7);c*=.95+b*.1;if(a>.9)c*=.84;else if(a<.05)c=mix(c,vec3(.55,.92,.3),.45);
    vec2 q=floor(u*3.2);if(h1(q+9.)>.8){vec2 f=fract(u*3.2)-.5;if(abs(abs(f.x)-f.y*.7-.12)<.09&&f.y>-.2&&f.y<.25)c*=.78;}}
  else if(k==2){vec2 q=floor(u/1.45);c*=.965+h1(q)*.06;if(h1(g)>.93)c*=.95;if(seam(u.x,1.45)+seam(u.y,1.45)>.5)c*=.83;}
  else if(k==3){c*=.97+h1(g)*.07;if(h1(floor(u*7.)+3.)>.975)c*=1.12;}
  else if(k==4){float f=fract(u.y/.27);c*=f<.16?.8:f>.84?1.07:1.;}
  else if(k==5){float r=floor(u.y/.3),x=u.x/.46+mod(r,2.)*.5;c*=.9+h1(vec2(floor(x),r))*.2;if(fract(u.y/.3)<.17||fract(x)*.46<1.1/uPx)c*=.72;}
  else if(k==6){float r=floor(u.y/.19),x=u.x/.46+mod(r,2.)*.5;c*=.9+h1(vec2(floor(x),r))*.2;if(fract(u.y/.19)*.19<1.1/uPx||fract(x)*.46<1.1/uPx)c=mix(c,vec3(.93,.75,.6),.32);}
  else if(k==7||k==14||k==15){vec3 q=floor(vP*10.);float a=h3(q),b=h3(floor(vP*4.6)+5.);bump=(a-.5)*.55+(b-.5)*.6;
    if(k!=7){vec3 z=floor(vP*4.2);vec3 f=fract(vP*4.2)-.5;if(h3(z+2.)>.5&&dot(f,f)<.2){c=k==14?mix(vec3(1.,.42,.62),vec3(1.,.72,.82),a):vec3(1.,.98,.9);if(dot(f,f)<.03)c=vec3(1.,.8,.2);bump=.25;}}}
  else if(k==8){float s=fract((u.x+u.y)*.62);c=mix(c*.82,vec3(.62,.89,1.),smoothstep(.0,1.,fract(u.y*.34+.1))*.55);if(s<.16||(s>.24&&s<.29))c=mix(c,vec3(.92,.98,1.),.65);
    float on=step(.35,h1(floor(vP.xz*.45+vP.y*.31)));c=mix(c,vec3(1.,.83,.42),uDusk*on*.9);glow=uDusk*on;}
  else if(k==9){float t=floor(uTime*6.)/6.;float a=soft(u*2.6+vec2(t*.5,-t*.4)),b=soft(u*3.4-vec2(t*.45,t*.3));c*=.9+a*.25;if(abs(a-b)<.045)c=mix(c,vec3(.86,.97,1.),.75);}
  else if(k==10){float t=floor(uTime*8.)/8.,e=9.4+sin(u.x*.55)*.5+sin(u.x*1.3+1.)*.22,wash=sin(t*.8)*.35,d=u.y-e-wash;
    c*=.965+h1(g)*.06;if(h1(floor(u*4.)+7.)>.985)c*=.86;
    if(d>-.7&&d<=0.)c*=.84;
    if(d>0.){float w=soft(u*1.5+vec2(t*.35,t*.2));c=mix(vec3(.28,.85,.88),vec3(.05,.45,.85),smoothstep(0.,6.5,d+w*1.6));c*=.94+floor(w*4.)*.045;
      float f=fract(d*.42-t*.12+w*.5);if(d<.3+w*.25||(f<.09+.05*w&&w>.36))c=vec3(.93,1.,1.);}
  }
  else if(k==11){c*=.93+h1(vec2(floor(u.y/.2),floor(u.x*.7)))*.12;if(seam(u.y,.2)>.5)c*=.8;}
  else if(k==12){if(fract(u.x/.62+.25)<.5)c=vec3(1.,.97,.88);}
  else if(k==13){float r=floor(u.y/.3),x=u.x/.6+mod(r,2.)*.5;c*=.92+h1(vec2(floor(x),r))*.16;if(seam(u.y,.3)>.5||fract(x)*.6<1.1/uPx)c*=.85;}
  else if(k==16){glow=.25+uDusk*.75;c=mix(c,vec3(1.,.93,.62),uDusk*.8);}
  else if(k==17){float s=h1(vec2(floor((vP.x-vP.z)*22.),floor(vP.y*9.+uTime*9.)));c=mix(vec3(.55,.83,1.),vec3(1.),step(.45,s));if(s<.22)c=vec3(.35,.7,.96);glow=.3;}
  else if(k==18){c*=.965+h1(g)*.06;if(h1(floor(u*5.)+1.)>.95)c*=.93;}
  else if(k==19){glow=.6+.4*max(uOpen*step(.25,fract(uTime*.9)),uDusk);c=mix(c,vec3(1.,1.,.8),glow*.35);}
  else if(k==21){if(fract(u.y*1.1)<.1)c*=.88;}
  float ndl=dot(N,uSun)+bump,lit=1.;
  vec4 s=uSunM*vec4(vW+N*.05,1.);vec3 q=s.xyz*.5+.5;
  if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)lit=step(q.z-.0016,texture2D(uShadow,q.xy).r);
  if(k==7&&ndl>.86&&lit>.5)c=mix(c,vec3(.62,.93,.2),.5);
  float cl=smoothstep(.5,.62,soft(vW.xz*.11+uTime*.05))*uCloud;
  vec3 sun=uLit*(vK.w>.5?(ndl>.72?1.12:ndl>.38?1.:ndl>.12?.88:.0):ndl>.02?.88+ndl*.24:0.);
  vec3 sh=uShade*(.86+.2*N.y+(vK.w>.5?floor(ndl*2.5+.5)*.09:0.));
#ifdef RIG
  sh*=1.2;
#endif
  vec3 light=max(sh,mix(sh,sun,lit*uSunny*(1.-cl*.75)));
  if(uWet>0.){light=mix(light,vec3(.8,.86,.95),.35*uWet);if(L.y>.97&&vW.y<.3&&(k==2||k==3||k==13)){float a=soft(vW.xz*.6);if(a>.6)c=mix(c,vec3(.62,.78,.9),.4*uWet);
      vec2 z=floor(vW.xz*3.);float t=floor(uTime*9.);if(h1(z+t*3.7)>.975){vec2 f=fract(vW.xz*3.)-.5;if(abs(length(f)-.28)<.1)c=vec3(.88,.96,1.);}}}
  if(uDusk>.01){float a=0.;for(int i=0;i<8;i++){if(i>=uLampN)break;vec3 d=(vW-uLamps[i])*vec3(1.,.55,1.);a=max(a,1.-dot(d,d)/9.);}a=floor(clamp(a,0.,1.)*4.+.3)/4.;light+=vec3(.6,.42,.12)*a*uDusk;}
  c*=mix(light,vec3(1.08),clamp(glow,0.,1.));
  float dir=5.;if(vK.w<.5){vec3 A=abs(N);dir=N.y>.9?0.:A.x>A.z?(N.x>0.?1.:3.):(N.z>0.?2.:4.);}
  float id=floor(vK.y+.5);
#ifdef RIG
  if(uFade<1.&&h1(floor(gl_FragCoord.xy*.5))>uFade)discard;
#endif
  gl_FragColor=vec4(clamp(c,0.,1.),(id*6.+dir)/255.);
}`;
export const LINE_VERT=`varying vec2 vU;void main(){vU=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
export const LINE_FRAG=`
varying vec2 vU;uniform sampler2D uC,uD;uniform vec2 uSize;uniform float uRange,uTime,uRain,uHeat,uWipe,uUnit;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
  vec2 px=1./uSize,at=vU;if(uHeat>0.)at.x+=sin(vU.y*70.+uTime*5.)*uHeat*px.x*.9*smoothstep(.45,1.,vU.y);
  vec4 c=texture2D(uC,at);float d=texture2D(uD,at).r*uRange,me=floor(c.a*255.+.5),id=floor(me/6.),dir=me-id*6.;
  float far=0.,seam=0.,fold=0.,edge=0.;
  for(int i=0;i<4;i++){vec2 o=i==0?vec2(1,0):i==1?vec2(-1,0):i==2?vec2(0,1):vec2(0,-1);
    vec4 n=texture2D(uC,at+o*px);float e=texture2D(uD,at+o*px).r*uRange,mn=floor(n.a*255.+.5),j=floor(mn/6.),dj=mn-j*6.;
    if(e-d>.42){if(j!=id||id<.5)far=1.;else edge=1.;}
    else if(j!=id&&j>.5&&id>.5&&abs(e-d)<.42&&(i==0||i==3))seam=1.;
    else if(j==id&&dj!=dir&&id>.5&&(i==1||i==2)&&abs(e-d)<.3)fold=1.;
  }
  vec3 k=c.rgb;
  if(fold>.5)k=min(vec3(1.),k*1.17+.03);
  if(seam>.5)k*=.52;
  if(edge>.5)k*=.55;
  if(far>.5)k=k*.2+vec3(.035,.02,.06);
  if(uRain>0.){vec2 p=floor(gl_FragCoord.xy);for(int i=0;i<2;i++){float z=1.+float(i)*.6;vec2 q=p/z;q.x+=q.y*.28;vec2 cell=vec2(floor(q.x/9.),0.);float s=h1(cell+float(i)*31.);float y=fract(q.y/(uUnit*3.4)+uTime*(2.1+s)+s*9.);
      if(mod(floor(q.x),9.)<1.&&y<.12&&s>.25)k=mix(k,vec3(.84,.94,1.),.5*uRain);}}
  if(uWipe<1.){float w=h1(floor(gl_FragCoord.xy/6.))*.35+length((vU-.5)*vec2(uSize.x/uSize.y,1.))*.6;if(w>uWipe*1.35)k=vec3(.56,.85,.72);}
  gl_FragColor=vec4(k,1.);
}`;
