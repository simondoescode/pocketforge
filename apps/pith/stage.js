// Everything that is drawn apart from the fruit itself: the place behind, the blade, the juice, and the finishing pass.
import * as T from './vendor/three.js';
import { LIGHT, Piece, noiseTexture } from './fruit.js';
import { FRUIT } from './shapes.js';
import { Juice, Sheets, Spray } from './juice.js';

const FLAT = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
// Each place: its lights, and a picture painted once in a shader and kept.
const LOOK = {
  slate: { key: [1.25, 1.2, 1.12], rim: [0.95, 1.05, 1.25], sky: [0.2, 0.21, 0.24], ground: [0.05, 0.05, 0.055], dir: [-0.5, 0.72, 0.5], beam: [0.24, 0.86, 0.30, 0.75], n: 0 },
  orchard: { key: [1.45, 1.08, 0.66], rim: [1.35, 0.95, 0.5], sky: [0.24, 0.25, 0.24], ground: [0.09, 0.08, 0.04], dir: [0.62, 0.5, 0.42], rimDir: [-0.85, 0.35, -0.35], beam: [0.72, 1.05, 0.34, -0.5], n: 1 },
  market: { key: [1.4, 1.32, 1.18], rim: [1.2, 1.0, 0.8], sky: [0.3, 0.31, 0.34], ground: [0.13, 0.1, 0.075], dir: [-0.3, 0.88, 0.4], beam: [0.5, 1.1, 0.16, -0.35], n: 2 },
  monsoon: { key: [0.92, 1.08, 1.2], rim: [0.7, 1.05, 1.2], sky: [0.17, 0.22, 0.26], ground: [0.03, 0.06, 0.065], dir: [-0.2, 0.75, 0.62], n: 3 },
  midnight: { key: [1.6, 1.28, 0.92], rim: [0.4, 0.6, 1.25], sky: [0.07, 0.09, 0.16], ground: [0.03, 0.03, 0.05], dir: [-0.35, 0.6, 0.72], n: 4 },
  glasshouse: { key: [1.35, 1.34, 1.16], rim: [1.0, 1.2, 0.95], sky: [0.29, 0.33, 0.3], ground: [0.08, 0.1, 0.06], dir: [0.35, 0.82, 0.45], rimDir: [-0.8, 0.45, -0.35], beam: [0.66, 1.05, 0.26, -0.35], n: 5 },
  snow: { key: [1.02, 1.12, 1.35], rim: [1.35, 0.92, 0.6], sky: [0.22, 0.27, 0.38], ground: [0.13, 0.15, 0.2], dir: [-0.4, 0.78, 0.52], rimDir: [0.85, 0.15, -0.3], n: 6 },
};
// beam: where the light comes in (0 to 1 across and up), how strong, and which way it slants.
const PAINT = `precision highp sampler3D;varying vec2 v;uniform sampler3D uNoise;uniform float asp;uniform int n;
vec3 C(float r,float g,float b){return pow(vec3(r,g,b)/255.,vec3(2.2));}
float N(vec2 p,float z){return texture(uNoise,vec3(p*.12,z)).r*.6+texture(uNoise,vec3(p*.31,z+.3)).g*.4;}
vec3 R(float i){return fract(sin(vec3(i*12.9898,i*78.233,i*37.719))*43758.5453);}
float disc(vec2 p,float r){float d=length(p)/r;return smoothstep(1.,.9,d)*(.72+.28*smoothstep(.5,.96,d));}
vec3 lights(vec2 p,float seed,float lo,float hi,float size,vec3 a,vec3 b,float amt){vec3 c=vec3(0.);for(int i=0;i<46;i++){vec3 r=R(float(i)+seed);vec3 q=R(float(i)*1.7+seed+9.);vec2 at=vec2((r.x-.5)*asp*1.3,mix(lo,hi,r.y)-.5);c+=mix(a,b,q.x)*disc(p-at,size*(.45+q.y))*amt*(.25+q.z*q.z);}return c;}
float pts(vec2 p,float seed,float lo,float hi,float size,float amt){float c=0.;for(int i=0;i<34;i++){vec3 r=R(float(i)*1.31+seed);c+=smoothstep(size,size*.6,length(p-vec2((r.x-.5)*asp*1.15,mix(lo,hi,r.y))))*amt*(.2+r.z*r.z);}return c;}
float slab(vec2 p,vec2 s,float e){vec2 d=abs(p)-s;return smoothstep(e,-e,max(d.x,d.y));}
vec3 ball(vec3 c,vec2 p,float r,vec3 k,float a){float d=length(p)/r;if(d>1.)return c;vec3 n=vec3(p/r,sqrt(max(0.,1.-d*d)));float l=max(dot(n,normalize(vec3(-.4,.8,.5))),0.);return mix(c,k*(.22+l)+pow(l,24.)*.5,smoothstep(1.,.93,d)*a);}
void main(){vec2 p=(v-.5)*vec2(asp,1.);vec3 c;
 if(n==0){float g=N(p*5.,.1),sp=texture(uNoise,vec3(p*vec2(.5,1.6)+g*.12,.2)).r;vec2 win=p-vec2(-asp*.20,.185),l1=p-vec2(asp*.17,.17),l2=p-vec2(asp*.43,.25);
  c=mix(C(30.,36.,42.),C(74.,80.,84.),g*.45+sp*.6)*(.45+1.5*exp(-dot(win,win)*9.));c+=C(255.,168.,92.)*(.34*exp(-length(l1)*7.5)+.30*exp(-length(l2)*8.));
  // The window, with a cold morning outside it.
  float pane=slab(win,vec2(.112,.155),.002);vec3 day=mix(C(196.,214.,226.),C(255.,244.,224.),smoothstep(-.12,.16,win.y+win.x*.5))*.80*(.8+.4*N(p*4.,.6));day=mix(day,C(92.,116.,92.),smoothstep(.02,-.05,win.y+.045+(N(p*9.,.3)-.5)*.12)*.8);float bar=max(smoothstep(.0055,.004,abs(win.x)),max(smoothstep(.005,.0035,abs(win.y-.052)),smoothstep(.005,.0035,abs(win.y+.052))));
  c=mix(c,C(38.,34.,32.),slab(win,vec2(.122,.165),.002));c=mix(c,mix(day,C(38.,34.,32.),bar),pane);
  // Tiles below the shelf, each catching the light a little differently.
  vec2 tq=vec2(p.x*15.+step(1.,mod(floor(p.y*30.),2.))*.5,p.y*30.),ti=floor(tq),tf=abs(fract(tq)-.5);float tr=R(ti.x*3.1+ti.y*7.7+4.).x;vec3 tile=mix(C(22.,46.,52.),C(58.,96.,98.),tr*.7+.2*sp);tile+=vec3(.5,.52,.5)*step(.93,tr)*.5+C(255.,168.,92.)*.35*exp(-abs(p.x-asp*.17)*9.)*tr;tile*=mix(1.,.35,smoothstep(.43,.47,max(tf.x,tf.y)));c=mix(c,tile*(.55+.45*smoothstep(-.34,-.06,p.y)),step(p.y,-.066));
  c=mix(c,mix(C(70.,44.,26.),C(150.,100.,58.),N(vec2(p.x*2.,p.y*30.),.3)),slab(p-vec2(0.,-.062),vec2(2.,.010),.002));
  for(int i=0;i<10;i++){vec3 r=R(float(i)+21.);vec2 at=p-vec2((float(i)/9.-.5)*asp*1.12+(r.y-.5)*.02,-.052);if(i%3==1){float h2=.05+r.x*.035,w=.017+r.z*.006;vec3 gl=r.x<.35?C(196.,120.,40.):r.x<.7?C(70.,110.,70.):C(150.,60.,44.);float bod=slab(at-vec2(0.,h2),vec2(w,h2),.003);c=mix(c,gl*(.35+1.4*smoothstep(w,-w,at.x)),bod*.9);c+=vec3(2.4)*slab(at-vec2(-w*.55,h2*1.2),vec2(.0016,h2*.45),.001);c=mix(c,C(150.,110.,70.),slab(at-vec2(0.,h2*2.+.006),vec2(w*.6,.007),.002));}
   else{float rr=.026+r.y*.012;c=ball(c,at-vec2(0.,rr),rr,r.x<.4?C(236.,132.,20.):r.x<.7?C(186.,32.,26.):C(150.,170.,50.),1.);c+=vec3(1.8)*smoothstep(.006,.002,length(at-vec2(-rr*.35,rr*1.4)));}}
  // Copper lamps over the counter.
  for(int i=0;i<2;i++){vec2 o=i==0?l1:l2;float dome=length(vec2(o.x,max(o.y,0.)*1.25))/.062;c=mix(c,C(24.,20.,18.),slab(o-vec2(0.,.27),vec2(.0016,.22),.001));c=mix(c,mix(C(96.,46.,24.),C(236.,150.,96.),smoothstep(.05,-.05,o.x+.012))*(.7+.6*smoothstep(.0,.05,o.y)),smoothstep(1.,.97,dome)*step(0.,o.y));c+=C(255.,186.,112.)*2.*slab(o+vec2(0.,.004),vec2(.046,.0045),.002);}
  c+=C(255.,190.,120.)*pts(p,33.,-.30,-.07,.0032,3.);c*=.92;}
 else if(n==1){float y=v.y,m=N(p*3.,.2);c=mix(C(96.,92.,44.),C(255.,214.,132.),smoothstep(.25,.85,y+m*.2-.1));vec2 sun=p-vec2(.17,.22);c+=C(255.,214.,140.)*exp(-dot(sun,sun)*30.)*1.6;c=mix(c,C(120.,116.,60.),smoothstep(.40,.34,y+m*.05)*.8);
  for(int k=0;k<3;k++){float f=float(k),far=1.-f/3.;for(int i=0;i<4;i++){vec3 r=R(float(i)+f*7.+3.);float x=((float(i)+r.x*.7)/3.4-.55)*asp*1.5,w=.008+.012*f,base=.33-.03*f;vec3 tr=mix(C(58.,42.,26.),C(190.,150.,90.),far*.7);c=mix(c,tr,smoothstep(w,w*.4,abs(p.x-x-(m-.5)*.03))*smoothstep(base-.01,base+.01,y)*smoothstep(.72,.6,y));float leaf=N((p-vec2(x,.0))*(13.-f*3.)+f*3.,.7+f*.1);vec2 o=(p-vec2(x,.17+.05*f+r.y*.05))/vec2(.17+.05*f,.13+.05*f);float crown=smoothstep(.12,-.04,length(o)-.75-(leaf-.5)*1.1);vec3 gr=mix(C(56.,72.,20.),C(196.,190.,70.),clamp(leaf*.8+far*.35-.1+o.y*.15,0.,1.));c=mix(c,gr,crown*.95);for(int j=0;j<5;j++){vec3 a=R(float(j)+float(i)*5.+f*31.);vec2 ap=p-vec2(x,.17+.05*f+r.y*.05)-(a.xy-.5)*vec2(.26,.2)*(.9+f*.3);c=ball(c,ap,.009+.004*f,C(200.,40.,24.),1.);}}}
  c+=C(255.,226.,140.)*(pts(p,1.,-.02,.46,.0038,9.)+pts(p,71.,.05,.5,.003,8.))+C(210.,230.,120.)*pts(p,41.,-.16,.2,.0032,5.);c*=.62;}
 else if(n==2){float y=v.y;c=mix(C(110.,88.,66.),C(176.,196.,214.),smoothstep(.45,.72,y));for(int i=0;i<5;i++){vec3 r=R(float(i)+60.);float x=(float(i)/4.-.5)*asp*1.25;vec2 q=p-vec2(x,.05+r.y*.05);c=mix(c,mix(C(168.,116.,84.),C(222.,196.,150.),r.x)*(.7+r.z*.3),slab(q,vec2(.075,.2),.004));c=mix(c,C(60.,66.,74.),slab(q-vec2(0.,.06),vec2(.018,.034),.004));c=mix(c,C(60.,66.,74.),slab(q-vec2(0.,-.05),vec2(.018,.034),.004));}
  float w=sin((p.x+p.y*.12)*46.),ed=.755+.016*cos(p.x*46.);c=mix(c,mix(C(206.,52.,40.),C(250.,240.,220.),smoothstep(-.3,.3,w))*(.7+1.2*(y-.72)),smoothstep(ed-.004,ed+.004,y));c*=mix(1.,.5,smoothstep(ed+.0,ed-.09,y)*smoothstep(ed-.2,ed-.09,y)*step(y,ed));
  for(int i=0;i<4;i++){vec2 at=vec2((float(i)/3.-.5)*asp*.92,.17+.012*sin(float(i)*3.));float d=length(p-at);c+=C(255.,206.,130.)*(smoothstep(.02,.012,d)*2.2+.10*exp(-d*22.));c=mix(c,C(30.,26.,24.),slab(p-at-vec2(0.,.055),vec2(.0012,.04),.001));}
  for(int k=0;k<3;k++){float f=float(k),top=-.055-f*.062;c=mix(c,mix(C(120.,80.,44.),C(168.,120.,70.),N(vec2(p.x*2.,p.y*20.),.3)),slab(p-vec2(0.,top-.032),vec2(2.,.03),.002));for(int i=0;i<13;i++){vec3 r=R(float(i)+f*17.+5.);float x=(float(i)/12.-.5)*asp*1.15;float bay=floor((x/asp+.5)*3.)+f;vec3 k2=mod(bay,4.)<1.?C(230.,130.,24.):mod(bay,4.)<2.?C(120.,160.,40.):mod(bay,4.)<3.?C(196.,36.,34.):C(240.,200.,52.);c=ball(c,p-vec2(x+(r.x-.5)*.01,top+.010+r.y*.014),.026+.003*f,k2,1.);}}c+=C(255.,214.,150.)*(pts(p,9.,-.2,-.04,.003,6.)+pts(p,63.,.05,.24,.0035,7.));c*=.6;}
 else if(n==3){float y=v.y,m=N(p*3.,.4);c=mix(C(30.,58.,62.),C(142.,178.,182.),smoothstep(.2,.95,y*.8+m*.3));for(int k=0;k<3;k++){float f=float(k),e=.44+.07*f*-1.+.07*N(vec2(p.x*4.+f*5.,f),.2+f*.2);c=mix(c,mix(C(92.,136.,134.),C(38.,84.,74.),f/2.)*(.75+.7*smoothstep(.45,.15,y)),smoothstep(e+.012,e-.012,y-.12+f*.0));}
  for(int i=0;i<9;i++){vec3 r=R(float(i)+80.);float sd=i%2==0?-1.:1.;vec2 o=p-vec2(sd*asp*.54,-.05+r.x*.5);float a=(r.y-.5)*1.5+sd*.15;vec2 dl=vec2(-sd*cos(a),sin(a));float t=dot(o,dl)/.27,s=dot(o,vec2(-dl.y,dl.x))+t*t*.05;float wd=.035*sin(clamp(t,0.,1.)*3.14159);vec3 gr=mix(C(12.,48.,30.),C(56.,120.,66.),r.z*.7+smoothstep(0.,.02,s)*.3);c=mix(c,gr,smoothstep(wd,wd-.004,abs(s))*step(0.,t)*step(t,1.));c=mix(c,gr*1.8,smoothstep(.0025,.0,abs(s))*step(0.,t)*step(t,.95)*.6);}
  vec2 l=p-vec2(asp*.24,.2);c+=C(255.,170.,80.)*(1.5*slab(l,vec2(.02,.03),.006)+.22*exp(-length(l)*13.));c=mix(c,C(40.,30.,22.),slab(p-vec2(0.,.47),vec2(2.,.045),.004));c+=C(190.,240.,240.)*(pts(p,5.,-.25,.4,.003,7.)+pts(p,83.,-.3,.1,.0026,6.))+C(255.,180.,90.)*pts(p,29.,-.02,.16,.0036,7.);c*=.72;}
 else if(n==5){float y=v.y,m=N(p*3.,.6),far=N(p*vec2(7.,5.),.25);c=mix(C(132.,158.,104.),mix(C(222.,232.,206.),C(120.,176.,196.),smoothstep(.62,1.,y)),smoothstep(.3,.8,y+m*.25-.1));c=mix(c,mix(C(70.,104.,52.),C(150.,176.,96.),far),smoothstep(.62,.40,y+(far-.5)*.3)*.85);
  vec2 q=p-vec2(0.,.06);float rad=length(q),up=step(0.,q.y);float ribs=up*max(smoothstep(.015,.008,abs(rad-.24)),smoothstep(.013,.007,abs(rad-.39)))+up*step(.1,rad)*smoothstep(.012,.006,abs(fract(atan(q.x,q.y)*1.9+.5)-.5)*rad/1.9)+(1.-up)*smoothstep(.007,.003,abs(fract(p.x/.115)-.5)*.115)+(1.-up)*smoothstep(.006,.003,abs(q.y+.012));c=mix(c,C(38.,62.,52.),clamp(ribs,0.,1.)*.9);c+=C(255.,248.,214.)*exp(-dot(p-vec2(.12,.33),p-vec2(.12,.33))*16.)*.8;
  for(int i=0;i<5;i++){vec3 r=R(float(i)+140.);float x=(float(i)/4.-.5)*asp*1.05;vec2 o=p-vec2(x,-.045);float lf=N(o*24.+float(i)*4.,.4);float bush=smoothstep(.02,-.02,length((o-vec2(0.,.055+r.x*.03))/vec2(1.,1.2))-.052-r.y*.02-(lf-.5)*.09);c=mix(c,mix(C(26.,64.,24.),C(134.,172.,66.),lf*.8+o.y*2.),bush);float w=.034+o.y*.14;c=mix(c,mix(C(130.,64.,36.),C(206.,116.,72.),smoothstep(-.04,.03,-o.x)),slab(o-vec2(0.,-.02),vec2(w,.034),.003));}
  c=mix(c,C(96.,92.,78.),slab(p-vec2(0.,-.096),vec2(2.,.016),.003));
  for(int i=0;i<12;i++){vec3 r=R(float(i)+170.);float sd=i%2==0?-1.:1.;vec2 o=p-vec2(sd*asp*(.36+r.x*.2),.52-r.y*.12);float a=-1.57+(r.z-.5)*1.7-sd*.25;vec2 dl=vec2(cos(a),sin(a));float t=dot(o,dl)/(.2+r.x*.12),s=dot(o,vec2(-dl.y,dl.x))+t*t*.03*sd;float wd=.026*sin(clamp(t,0.,1.)*3.14159);c=mix(c,mix(C(20.,62.,28.),C(110.,164.,62.),r.y*.6+smoothstep(0.,.015,s)*.4),smoothstep(wd,wd-.004,abs(s))*step(0.,t)*step(t,1.));}c+=C(240.,255.,200.)*(pts(p,13.,-.05,.42,.0032,8.)+pts(p,57.,-.12,.12,.003,6.));c*=.58;}
 else if(n==6){float y=v.y,m=N(p*3.,.7);c=mix(C(226.,186.,176.),C(70.,92.,146.),smoothstep(.42,.95,y+m*.12));for(int k=0;k<2;k++){float f=float(k),e=.55-.06*f+.05*N(vec2(p.x*3.+f*6.,f),.3);c=mix(c,mix(C(150.,168.,204.),C(206.,218.,238.),f),smoothstep(e+.006,e-.006,y));}
  for(int i=0;i<9;i++){vec3 r=R(float(i)+210.);float x=(float(i)/8.-.5)*asp*1.3+(r.x-.5)*.05,b=-.06,hh=.24+r.y*.16;vec2 o=p-vec2(x,b);float t=o.y/hh,saw=abs(fract(t*4.5)-.0)*.35;float w=(.085+.03*r.z)*(1.-t)*(1.15-saw);float tr=smoothstep(w,w-.006,abs(o.x))*step(0.,t)*step(t,1.);vec3 k=mix(C(24.,52.,54.),C(236.,242.,252.),smoothstep(.62,.95,1.-fract(t*4.5)+(N(o*30.,.2)-.5)*.5));c=mix(c,k*(.7+.3*r.z),tr);}
  for(int i=0;i<3;i++){vec3 r=R(float(i)+240.);float x=(float(i)-1.)*asp*.36+(r.x-.5)*.04;vec2 o=p-vec2(x,-.02);float hw=.062+r.y*.012;c=mix(c,mix(C(92.,54.,44.),C(140.,86.,64.),r.z),slab(o,vec2(hw,.05),.002));float rf=.052+(hw+.016-abs(o.x))*.75;c=mix(c,C(234.,240.,252.),step(.044,o.y)*smoothstep(rf,rf-.004,o.y)*step(abs(o.x),hw+.016));for(int j=0;j<2;j++){vec2 g=o-vec2((float(j)-.5)*hw*.95,.002);float in_=slab(g,vec2(.015,.02),.002);c=mix(c,C(255.,196.,96.)*1.7,in_*(1.-.6*smoothstep(.0025,.001,min(abs(g.x),abs(g.y)))));c+=C(255.,170.,80.)*.10*exp(-length(g)*22.);}}
  for(int k=0;k<2;k++)for(int i=0;i<11;i++){float f=(float(i)+.5)/11.,x=(f-.5)*asp*1.15;vec2 at=vec2(x,.36-.10*float(k)-.055*(1.-pow(abs(f*2.-1.),2.))+.03*float(k)*x);vec3 r=R(float(i)+float(k)*20.+260.);float d=length(p-at);vec3 k2=r.x<.33?C(255.,190.,90.):r.x<.66?C(255.,110.,80.):C(130.,220.,170.);c+=k2*(smoothstep(.0085,.005,d)*1.9+.09*exp(-d*30.));}
  c=mix(c,mix(C(196.,210.,236.),C(240.,244.,252.),N(p*9.,.5)),smoothstep(-.058,-.066,p.y+.006*sin(p.x*30.)));
  for(int k=0;k<3;k++){float f=float(k),e=-.10-.075*f+.03*sin(p.x*(9.-f*2.)+f*2.4);c=mix(c,mix(C(104.,126.,176.),C(236.,240.,250.),smoothstep(-.09,.0,p.y-e))*(1.-.12*f),smoothstep(e+.005,e-.005,p.y));}
  for(int i=0;i<4;i++){float x=(float(i)/3.-.5)*asp*.9;vec2 o=p-vec2(x,-.135-.02*float(i%2));c=mix(c,C(54.,40.,40.),slab(o+vec2(0.,.03),vec2(.0035,.045),.002));c+=C(255.,186.,96.)*(1.5*slab(o-vec2(0.,.022),vec2(.011,.014),.004)+.20*exp(-length(o-vec2(0.,.015))*13.));}
  for(int i=0;i<4;i++){vec3 r=R(float(i)+290.);float sd=i%2==0?-1.:1.,hh=.5+r.y*.12;vec2 o=p-vec2(sd*asp*(.5+r.x*.06),-.3+.05*float(i/2));float t=o.y/hh,fr=fract(t*6.);float w=.17*(1.-t)*(1.15-fr*.4);c=mix(c,mix(C(34.,58.,72.),C(150.,172.,212.),smoothstep(.62,.95,1.-fr+(N(o*22.,.3)-.5)*.6))*.8,smoothstep(w,w-.006,abs(o.x))*step(0.,t)*step(t,1.));}c*=.55;}
 else{float y=v.y,m=N(p*3.,.5);c=mix(C(66.,54.,96.),C(18.,24.,58.),smoothstep(.3,.95,y+m*.1));vec2 mo=p-vec2(-asp*.24,.33);c+=C(236.,232.,214.)*smoothstep(.042,.038,length(mo))*1.3+C(120.,130.,190.)*.3*exp(-length(mo)*9.);
  for(int k=0;k<3;k++){float f=float(k);for(int i=0;i<9;i++){vec3 r=R(float(i)+f*13.+100.);float x=(float(i)/8.-.5)*asp*1.25+(r.x-.5)*.03,tp=.02+r.y*.17-f*.055;float in_=slab(p-vec2(x,tp-.4),vec2(.03+r.z*.022,.4),.002);vec3 b=mix(C(44.,46.,86.),C(14.,16.,32.),f/2.);vec2 g=vec2((p.x-x)*95.,(p.y-tp)*70.),id=floor(g);vec3 q=R(id.x*7.3+id.y*3.1+float(i)*19.+f*5.);vec2 fr=abs(fract(g)-.5);float lit=step(.86,q.x)*step(fr.x,.32)*step(fr.y,.3)*step(g.y,-1.);b+=mix(C(255.,180.,84.),C(255.,222.,170.),q.y)*lit*(.45+q.z*.9);c=mix(c,b,in_);}}c+=lights(p,5.,.30,.5,.012,C(255.,170.,80.),C(120.,160.,255.),.25);c+=C(255.,176.,88.)*pts(p,17.,-.28,.06,.004,12.)+C(120.,170.,255.)*pts(p,51.,-.26,.02,.0035,8.)+C(255.,90.,80.)*pts(p,91.,-.24,-.02,.003,8.);c*=.72;}
 gl_FragColor=vec4(c,1.);}`;
const rt = (w, h, o = {}) => new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, depthBuffer: false, ...o });
const flat = (uniforms, fragmentShader, o = {}) => new T.ShaderMaterial({ uniforms, vertexShader: FLAT, fragmentShader, depthTest: false, depthWrite: false, ...o });

// Seeds and flecks of flesh that fly out of a cut. [how many, size, long, colour, spread of colour, glossy]
const BITS = {
  orange: [[5, 0.05, 1.7, '#f4e6b8', 0.1, 0.6], [9, 0.07, 1.6, '#ff8a10', 0.25, 1]], lemon: [[5, 0.05, 1.8, '#f6ecc4', 0.1, 0.6], [7, 0.06, 1.6, '#ffe45c', 0.2, 1]], lime: [[8, 0.055, 1.7, '#c2e070', 0.25, 1]], grapefruit: [[5, 0.05, 1.7, '#f4e6b8', 0.1, 0.6], [11, 0.075, 1.6, '#f2463e', 0.25, 1]],
  watermelon: [[15, 0.055, 1.6, '#170b08', 0.3, 1], [15, 0.1, 1.1, '#f2323a', 0.3, 0.8]], kiwi: [[22, 0.026, 1.6, '#0c080a', 0.2, 1], [6, 0.065, 1.2, '#8fc22c', 0.3, 0.9]], apple: [[3, 0.05, 1.8, '#4a200c', 0.2, 1], [8, 0.07, 1.3, '#f6ecc8', 0.1, 0.4]],
  strawberry: [[14, 0.022, 1.6, '#e8bc58', 0.2, 0.8], [6, 0.065, 1.2, '#f0323c', 0.25, 0.9]], peach: [[9, 0.075, 1.3, '#ffb23c', 0.25, 0.9]], dragonfruit: [[26, 0.022, 1.4, '#0c0a0e', 0.2, 1], [8, 0.07, 1.2, '#f6f2f6', 0.05, 0.7]], pomegranate: [[34, 0.062, 1.25, '#b8041e', 0.4, 1.4]],
  pineapple: [[14, 0.085, 1.7, '#ffd84a', 0.2, 0.9]], mango: [[10, 0.085, 1.2, '#ff9c14', 0.2, 1]], avocado: [[8, 0.08, 1.2, '#dfe08a', 0.15, 0.5]], fig: [[20, 0.024, 1.3, '#ecc47c', 0.2, 0.7], [8, 0.065, 1.4, '#c8345c', 0.3, 1]], passionfruit: [[20, 0.05, 1.5, '#120c0c', 0.2, 1.3], [10, 0.06, 1.2, '#f6a81a', 0.25, 1.2]],
  ice: [[26, 0.075, 1.5, '#cfeaff', 0.15, 1.5], [18, 0.04, 1.2, '#ffffff', 0.05, 1]],
  coconut: [[12, 0.075, 1.4, '#5a3820', 0.35, 0.1], [9, 0.07, 1.3, '#fbfaf2', 0.04, 0.5]],
};
const FLECKS = 220;
class Bits {
  constructor(scene) {
    this.a = Array.from({ length: FLECKS }, () => ({ life: 0 })); this.next = 0; const g = new T.InstancedBufferGeometry(), pos = [], idx = [], U = 10, V = 6; for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) { const a = i / U * Math.PI * 2, b = j / V * Math.PI; pos.push(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)); if (i < U && j < V) { const q = i + j * (U + 1); idx.push(q, q + U + 1, q + 1, q + 1, q + U + 1, q + U + 2); } }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); const at = n => { const b = new T.InstancedBufferAttribute(new Float32Array(FLECKS * n), n); b.setUsage(T.DynamicDrawUsage); return b; }; this.at = at(4); this.ax = at(4); this.tint = at(4); g.setAttribute('at', this.at); g.setAttribute('ax', this.ax); g.setAttribute('tint', this.tint); g.instanceCount = 0; this.g = g;
    const u = LIGHT; this.mesh = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { uKey: u.uKey, uRim: u.uRim, uSky: u.uSky, uKeyDir: u.uKeyDir, uRimDir: u.uRimDir, uLamp: u.uLamp }, vertexShader: `attribute vec4 at,ax,tint;varying vec3 n,w;varying vec4 c;void main(){vec3 u=normalize(ax.xyz),a=normalize(cross(u,vec3(.31,.2,.93))),b=cross(u,a);vec3 p=position;float lump=1.+.18*sin(p.x*5.+at.w*90.)*step(.06,at.w);vec3 q=(a*p.x+b*p.z+u*p.y*ax.w)*lump;n=normalize(a*p.x+b*p.z+u*p.y/ax.w);w=at.xyz+q*at.w;c=tint;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader: `varying vec3 n,w;varying vec4 c;uniform vec3 uKey,uRim,uSky,uKeyDir,uRimDir;uniform vec4 uLamp;void main(){vec3 N=normalize(n),v=normalize(cameraPosition-w);if(dot(N,v)<0.)N=-N;float a=max(dot(N,uKeyDir)*.7+.3,0.),b=max(dot(N,uRimDir)*.7+.3,0.),f=pow(1.-max(dot(N,v),0.),4.);vec3 k=c.rgb*(uKey*a*1.2+uRim*b*.8+uSky*1.3);k+=c.a*(uKey*pow(max(dot(N,normalize(uKeyDir+v)),0.),50.)*1.6+(uRim+uSky)*f*.35);gl_FragColor=vec4(k*mix(1.,.17+1.3*smoothstep(uLamp.z,uLamp.z*.15,length(w.xy-uLamp.xy)),uLamp.w),1.);}` })); this.mesh.frustumCulled = false; scene.add(this.mesh);
    this.cols = {}; for (const k in BITS) this.cols[k] = BITS[k].map(b => { const c = new T.Color(b[3]); return [c.r, c.g, c.b]; });
  }
  burst(info, share = 1) {
    const { b, dir, n, off } = info, R = Math.random, cx = b.x + n[0] * off, cy = b.y + n[1] * off; (BITS[b.k] || []).forEach((kind, j) => { const [many, size, long, , vary, gloss] = kind; for (let i = 0; i < many * share * (b.piece ? 0.3 : 1); i++) { const t = (R() * 2 - 1) * b.r * 0.7, s = R() < 0.5 ? -1 : 1, out = (0.4 + R() * 4.2) * s, al = 0.5 + R() * 4.5, k = 1 + (R() - 0.5) * 2 * vary; const p = this.a[this.next]; this.next = (this.next + 1) % (this.few ? 90 : FLECKS); Object.assign(p, { life: 2.4, x: cx + dir.x * t, y: cy + dir.y * t, z: (R() - 0.3) * b.r * 0.9, vx: b.vx * 0.6 + dir.x * al + n[0] * out, vy: b.vy * 0.6 + dir.y * al + n[1] * out + 1.2, vz: (R() - 0.35) * 3.5, size: size * (0.75 + R() * 0.5), long, a: R() * 7, b: R() * 7, sa: (R() - 0.5) * 22, sb: (R() - 0.5) * 16, col: this.cols[b.k][j].map(v => v * k), gloss }); } });
  }
  step(dt, g) { let n = 0; for (const p of this.a) { if (p.life <= 0) continue; p.life -= dt; if (p.y < -8) { p.life = 0; continue; } p.vy -= g * dt; const d = 1 - dt * 0.35; p.vx *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += p.sa * dt; p.b += p.sb * dt; const c = Math.cos(p.b); this.at.array.set([p.x, p.y, p.z, p.size], n * 4); this.ax.array.set([Math.cos(p.a) * c, Math.sin(p.a) * c, Math.sin(p.b), p.long], n * 4); this.tint.array.set([...p.col, p.gloss], n * 4); n++; } this.g.instanceCount = n; this.mesh.visible = n > 0; if (n) for (const a of [this.at, this.ax, this.tint]) a.needsUpdate = true; }
  clear() { for (const p of this.a) p.life = 0; }
}
// What flies off a blade: sparks, snow, leaves, ink. kind 0 = dot, 1 = star, 2 = leaf. `solid` ones cover, the rest glow.
const MOTES = 170;
class Motes {
  constructor(scene) {
    this.a = Array.from({ length: MOTES }, () => ({ life: 0 })); this.next = 0; const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.getAttribute('position')); const at = n => { const b = new T.InstancedBufferAttribute(new Float32Array(MOTES * n), n); b.setUsage(T.DynamicDrawUsage); return b; };
    this.at = at(4); this.look = at(4); this.tint = at(4); g.setAttribute('at', this.at); g.setAttribute('look', this.look); g.setAttribute('tint', this.tint); g.instanceCount = 0; this.g = g;
    this.mesh = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, vertexShader: 'attribute vec4 at,look,tint;varying vec2 q;varying vec4 c;varying float k;void main(){q=position.xy;c=tint;k=look.y;vec2 d=vec2(cos(look.x),sin(look.x));vec2 p=k>2.5?vec2(q.x*(.18+.82*abs(cos(look.w))),q.y):q*vec2(1.+look.z,k>1.5?.46*(.3+.7*abs(cos(look.w))):1.);gl_Position=projectionMatrix*viewMatrix*vec4(at.xy+(d*p.x+vec2(-d.y,d.x)*p.y)*at.w,at.z,1.);}',
      fragmentShader: 'varying vec2 q;varying vec4 c;varying float k;void main(){float r=length(q),a,g=1.;if(k<.5)a=smoothstep(1.,.35,r);else if(k<1.5){float t=atan(q.y,q.x),s=abs(cos(t*3.));a=smoothstep(1.,.0,r)*(.25+pow(s,14.)*1.1)+smoothstep(.3,.0,r);a*=step(r,1.);}else if(k>2.5){float x=abs(q.x);float u=length((vec2(x,q.y)-vec2(.46,.36))*mat2(.80,.6,-.6,.80)/vec2(.60,.40)),l=length((vec2(x,q.y)-vec2(.33,-.34))/vec2(.36,.42)),m=min(u,l);a=max(smoothstep(1.,.9,m),smoothstep(.07,.03,x)*step(abs(q.y+.05),.5));g=mix(1.,.12,max(smoothstep(.70,.86,m),smoothstep(.09,.05,x)))*(.8+.5*smoothstep(.6,.1,m));}else{float w=1.-q.x*q.x;a=smoothstep(w,w-.25,abs(q.y))*step(abs(q.x),1.);a*=.72+.28*smoothstep(.02,.1,abs(q.y));}if(a<.01)discard;gl_FragColor=vec4(c.rgb*a*g,a*c.a);}' })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 45; scene.add(this.mesh);
  }
  add(m, x, y, vx, vy, big = 1) { const p = this.a[this.next], R = Math.random; this.next = (this.next + 1) % (this.few ? 80 : MOTES); const life = 0.45 + R() * (m.kind === 0 && !m.solid ? 0.5 : 1.0); Object.assign(p, { m, x, y, vx, vy, life, full: life, size: m.size * (0.6 + R() * 0.8) * big, a: R() * 7, sa: (R() - 0.5) * 9, col: m.cols[R() < 0.6 ? 0 : 1] }); }
  burst(m, info) { const { b, dir, n, off } = info, R = Math.random; for (let i = 0; i < m.many * (b.piece ? 0.4 : 1); i++) { const t = (R() * 2 - 1) * b.r, s = R() < 0.5 ? -1 : 1, o = (0.3 + R() * 3) * s, al = 1 + R() * R() * 9; this.add(m, b.x + n[0] * off + dir.x * t, b.y + n[1] * off + dir.y * t, b.vx * 0.4 + dir.x * al + n[0] * o, b.vy * 0.4 + dir.y * al + n[1] * o, 1.25); } }
  step(dt) { let n = 0; for (const p of this.a) { if (p.life <= 0) continue; p.life -= dt; if (p.life <= 0) continue; const m = p.m, d = Math.exp(-dt * (m.rise < -3 ? 1 : 2.4)); p.vx *= d; p.vy = p.vy * d + m.rise * dt; if (m.kind === 2) p.vx += Math.sin(p.a * 1.7) * dt * 5; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.sa * dt; const u = p.life / p.full, f = Math.min(1, u * 2.2), sp = Math.hypot(p.vx, p.vy), streak = m.kind === 0 && !m.solid ? Math.min(3, sp * 0.28) : 0; this.at.array.set([p.x, p.y, 0.7, p.size * (m.solid && m.kind === 0 ? f : 1)], n * 4); this.look.array.set([m.kind === 0 ? Math.atan2(p.vy, p.vx) : p.a, m.kind, streak, p.a * 2.3], n * 4); this.tint.array.set([p.col[0] * f, p.col[1] * f, p.col[2] * f, m.solid ? f : 0], n * 4); n++; } this.g.instanceCount = n; this.mesh.visible = n > 0; if (n) for (const a of [this.at, this.look, this.tint]) a.needsUpdate = true; }
  clear() { for (const p of this.a) p.life = 0; }
}
// Two small marks either side of a fruit that show which way to cut it, where the goal asks for that.
// Small life in the air of each place, always behind the fruit. many: how many at once. go: drift in x and y. way: how much it wanders.
const AIR = {
  slate: { kind: 0, many: 16, size: 0.028, cols: [[0.9, 0.72, 0.5], [0.6, 0.55, 0.5]], go: [0.05, 0.06], way: 0.12, life: 7 },
  orchard: { kind: 2, many: 13, size: 0.13, cols: [[1.15, 0.72, 0.74], [1.2, 1.0, 0.95]], go: [0.75, -0.6], way: 0.5, life: 10, solid: 1 },
  market: { kind: 3, many: 3, size: 0.27, cols: [[1.1, 0.33, 0.02], [1.0, 0.72, 0.12]], go: [0.3, 0.02], way: 0.9, life: 13, solid: 1 },
  monsoon: { kind: 2, many: 5, size: 0.14, cols: [[0.1, 0.34, 0.07], [0.22, 0.36, 0.06]], go: [0.5, -1.5], way: 0.6, life: 6, solid: 1 },
  midnight: { kind: 0, many: 15, size: 0.11, cols: [[2.6, 2.7, 0.5], [2.4, 1.7, 0.35]], go: [0, 0.04], way: 0.5, life: 8, blink: 1 },
  glasshouse: { kind: 3, many: 4, size: 0.27, cols: [[0.03, 0.22, 1.0], [0.9, 0.35, 0.03]], go: [-0.22, 0.03], way: 0.9, life: 14, solid: 1 },
  snow: { kind: 1, many: 12, size: 0.07, cols: [[0.9, 1.15, 1.6], [1.4, 1.2, 0.9]], go: [0.1, -0.22], way: 0.15, life: 6, blink: 1 },
};
class Air extends Motes {
  constructor(scene) { super(scene); this.mesh.renderOrder = 1; this.mesh.material.depthTest = true; this.t = 0; }
  in(id, W, H) { if (this.id === id) return; this.id = id; this.m = AIR[id]; for (const p of this.a) if (p.life > 1) { p.full = 2; p.life = Math.min(1, p.life / 3); } for (let i = 0; i < this.m.many * (this.few ? 0.5 : 1); i++) this.one(W, H, true); }
  one(W, H, now) { const m = this.m, R = Math.random, p = this.a.find(p => p.life <= 0); if (!p) return; const life = m.life * (0.7 + R() * 0.6); Object.assign(p, { m, on: 0, life: life * (now ? 0.3 + R() * 0.7 : 1), full: life, x: (R() * 2.2 - 1.1) * W, y: (R() * 2 - (m.kind === 3 ? 0.5 : 1)) * H * (m.kind === 3 ? 0.35 : 0.5) + (m.go[1] < -0.4 ? H * 0.35 : 0), s: R() * 9, z: -2.2 - R() * 2, size: m.size * (0.7 + R() * 0.7), a: R() * 7, sa: (R() - 0.5) * 2.4, col: m.cols[R() < 0.6 ? 0 : 1] }); }
  drift(dt, W, H) {
    const m = this.m; let n = 0, mine = 0; this.t += dt; if (!m) return;
    for (const p of this.a) { if (p.life <= 0) continue; p.life -= dt; if (p.life <= 0) continue; const q = p.m, t = this.t + p.s; if (q === m) mine++;
      const vx = q.go[0] + q.way * Math.sin(t * 0.9 + p.s), vy = q.go[1] + q.way * 0.7 * Math.sin(t * 1.3 + p.s * 3); p.x += vx * dt; p.y += vy * dt; p.a += p.sa * dt;
      p.on = Math.min(1, p.on + dt); const on = Math.min(p.on, p.life), f = q.blink ? on * Math.max(0.04, Math.sin(t * 1.7 + p.s * 5)) ** 2 : on, bug = q.kind === 3, flap = bug ? t * 15 + Math.sin(t * 2.2) * 5 : p.a * 1.7;
      this.at.array.set([p.x, p.y, p.z, p.size], n * 4); this.look.array.set([bug ? Math.max(-0.6, Math.min(0.6, -vx * 0.5)) + 0.15 * Math.sin(t * 3) : p.a, q.kind, 0, flap], n * 4); this.tint.array.set([p.col[0] * f, p.col[1] * f, p.col[2] * f, q.solid ? f : 0], n * 4); n++; }
    if (mine < m.many * (this.few ? 0.5 : 1) && Math.random() < dt * 3) this.one(W, H);
    this.g.instanceCount = n; this.mesh.visible = n > 0; if (n) for (const a of [this.at, this.look, this.tint]) a.needsUpdate = true;
  }
}

class Marks {
  constructor(scene) {
    const g = this.g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.getAttribute('position')); this.at = new T.InstancedBufferAttribute(new Float32Array(48 * 4), 4); this.at.setUsage(T.DynamicDrawUsage); g.setAttribute('at', this.at); g.instanceCount = 0;
    this.mesh = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, vertexShader: 'attribute vec4 at;varying vec2 q;void main(){q=position.xy;vec2 d=vec2(cos(at.z),sin(at.z));gl_Position=projectionMatrix*viewMatrix*vec4(at.xy+d*q.x*at.w+vec2(-d.y,d.x)*q.y*.068,.9,1.);}', fragmentShader: 'varying vec2 q;void main(){float x=smoothstep(1.,.8,abs(q.x)),y=abs(q.y),l=smoothstep(.5,.3,y)*x,s=smoothstep(1.,.3,y)*x*.55;gl_FragColor=vec4(vec3(2.2,1.15,.12)*l,max(l,s));}' })); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 30; scene.add(this.mesh);
  }
  // Small marks around a giant fruit: where the next cuts would go to make the slices even.
  rim(x, y, r, angles) { let n = 0; for (const a of angles) for (const s of [0, Math.PI]) this.at.array.set([x + Math.cos(a + s) * r * 1.1, y + Math.sin(a + s) * r * 1.1, a, r * 0.055], n++ * 4); this.g.instanceCount = n; this.mesh.visible = n > 0; if (n) this.at.needsUpdate = true; }
  show(bodies, way) { let n = 0; for (const b of bodies) { const d = n < 46 && way(b); if (!d) continue; const a = Math.atan2(d[1], d[0]), l = b.r * 0.2 + 0.06, o = b.r * 1.16 + l; for (const s of [-1, 1]) this.at.array.set([b.x + d[0] * o * s, b.y + d[1] * o * s, a, l], n++ * 4); } this.g.instanceCount = n; this.mesh.visible = n > 0; if (n) this.at.needsUpdate = true; }
}
// The white line that runs through a fruit in the instant it is cut.
class Slits {
  constructor(scene) { this.all = Array.from({ length: 6 }, () => { const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: T.AdditiveBlending, uniforms: { p: { value: new T.Vector4() }, d: { value: new T.Vector3() }, u: { value: 1 }, c: { value: new T.Vector3(1, 0.8, 0.55) } }, vertexShader: 'varying vec2 q;uniform vec4 p;uniform vec3 d;void main(){q=position.xy;vec2 o=d.xy*q.x*p.z+vec2(-d.y,d.x)*q.y*p.w;gl_Position=projectionMatrix*viewMatrix*vec4(p.xy+o,d.z,1.);}', fragmentShader: 'varying vec2 q;uniform float u;uniform vec3 c;void main(){float run=smoothstep(-1.2,-.4,u*5.-1.2-(q.x+1.)*1.);float w=pow(max(0.,1.-q.x*q.x),.8),y=abs(q.y)/max(w,.01);float core=smoothstep(.34,.0,y),halo=pow(max(0.,1.-y),3.);float f=(1.-u)*(1.-u);gl_FragColor=vec4((mix(vec3(1.,.97,.9),c,.35)*core*6.+c*halo*1.8)*f*run*step(y,1.),1.);}' })); m.visible = false; m.frustumCulled = false; m.renderOrder = 40; scene.add(m); return m; }); this.i = 0; }
  add({ b, dir, n, off, clean }, col, late = 0, side = 0) { const m = this.all[this.i++ % 6], u = m.material.uniforms; m.visible = true; m.t = -late; if (col) { const k = Math.max(...col, 0.4); u.c.value.set(col[0] / k, col[1] / k, col[2] / k); } else u.c.value.set(1, 0.8, 0.55); off += side; u.p.value.set(b.x + n[0] * off, b.y + n[1] * off, b.r * (clean ? 2.5 : 1.9), 0.13 + b.r * 0.1); u.d.value.set(dir.x, dir.y, 0.6); }
  step(dt) { for (const m of this.all) if (m.visible) { m.t += dt / 0.2; m.material.uniforms.u.value = m.t < 0 ? 1 : m.t; if (m.t >= 1) m.visible = false; } }
}

const TRAIL = 26, FINE = 3, ROWS = (TRAIL - 1) * FINE + 1, LAST = 0.16, HANDS = 10;   // points kept, steps drawn between two of them, seconds a point lasts, fingers that can cut at once
class Blade {
  wear(b) { this.kind = b; const u = this.mesh.material.uniforms; u.edge.value.set(...b.edge); u.metal.value.set(...b.body); u.glow.value = b.glow; u.grain.value = b.motes && !b.dark ? 0.4 : 0; u.dark.value = b.dark || 0; this.wide = b.wide * (1 + b.glow * 0.4); }
  constructor(scene) {
    this.pts = []; this.tint = new T.Color(1, 1, 1); this.pos = new T.BufferAttribute(new Float32Array(ROWS * 6), 3); this.uv = new T.BufferAttribute(new Float32Array(ROWS * 6), 3); this.g = new T.BufferGeometry(); for (const a of [this.pos, this.uv]) a.setUsage(T.DynamicDrawUsage); this.g.setAttribute('position', this.pos); this.g.setAttribute('trail', this.uv);
    const idx = []; for (let i = 0; i < ROWS - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } this.g.setIndex(idx);
    this.mesh = new T.Mesh(this.g, new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { c: { value: this.tint }, edge: { value: new T.Vector3(2.6, 2.6, 2.6) }, metal: { value: new T.Vector3(0.55, 0.6, 0.68) }, glow: { value: 0 }, grain: { value: 0 }, dark: { value: 0 } }, vertexShader: 'attribute vec3 trail;varying vec3 v;void main(){v=trail;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      // A thin, very bright edge, brushed steel behind it stained by the last juice, and a soft glow around both. x = how fresh, y = across, z = half the width there (y / z runs from -1 to 1, also where the trail narrows).
      fragmentShader: `varying vec3 v;uniform vec3 c,metal;uniform vec3 edge;uniform float glow,grain,dark;void main(){float y=v.y/max(v.z,1e-5),age=v.x,e=exp(-pow((y-.10)*17.,2.)),e2=exp(-pow((y-.10)*6.5,2.)),steel=smoothstep(-.52,.08,y)*smoothstep(.17,.09,y);
        float lines=.62+.38*sin(y*46.+sin(y*17.)*4.),sp=step(.86,fract(sin(dot(floor(gl_FragCoord.xy/3.),vec2(12.99,78.23)))*43758.55))*grain,halo=pow(max(0.,1.-abs(y)),2.4);
        vec3 k=edge*(e*1.15+e2*.16+sp*steel*.8)+mix(metal,c,.35)*(steel*lines*1.05+halo*(.10+glow*.55));float a=max(e,steel*(dark>.5?1.:.55)),f=age*age*(3.-2.*age);gl_FragColor=vec4(k*f,a*f*.85);}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 50; scene.add(this.mesh);
  }
  add(x, y, t) {
    const mo = this.kind?.motes; if (mo && this.motes && Math.random() < 0.5) this.motes.add(mo, x, y, (Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 1.4, 0.8);
    const l = this.pts[this.pts.length - 1]; if (l && Math.hypot(l[0] - x, l[1] - y) < 0.05) return; this.pts.push([x, y, t]); if (this.pts.length > TRAIL) this.pts.shift(); }
  step(now) {
    this.pts = this.pts.filter(p => now - p[2] < LAST); const P = this.pts, n = P.length; this.mesh.visible = n > 1; if (n < 2) return;
    // A smooth curve through the points, so a fast turn is drawn round and not as corners.
    const m = (n - 1) * FINE + 1, at = i => { const j = Math.min(n - 2, Math.floor(i / FINE)), t = i / FINE - j, a = P[Math.max(0, j - 1)], b = P[j], c = P[j + 1], d = P[Math.min(n - 1, j + 2)], f = k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); return [f(0), f(1), b[2] + (c[2] - b[2]) * t]; }, L = Array.from({ length: m }, (_, i) => at(i));
    for (let i = 0; i < m; i++) { const p = L[i], a = L[Math.max(0, i - 1)], b = L[Math.min(m - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, u = i / (m - 1), w = 0.36 * (this.wide || 1) * Math.pow(u, 0.75) * Math.min(1, (1 - u) * 6 + 0.002) ** 0.8, age = Math.max(0, 1 - (now - p[2]) / LAST); this.pos.setXYZ(i * 2, p[0] - dy / l * w, p[1] + dx / l * w, 0); this.pos.setXYZ(i * 2 + 1, p[0] + dy / l * w, p[1] - dx / l * w, 0); this.uv.setXYZ(i * 2, age, -w, w); this.uv.setXYZ(i * 2 + 1, age, w, w); }
    this.pos.needsUpdate = this.uv.needsUpdate = true; this.g.setDrawRange(0, (m - 1) * 6);
  }
}

// How finely things are drawn, best first. ratio: most screen pixels per CSS pixel. most: most pixels in all, so a big
// tablet screen costs no more than a phone's. smooth: samples at edges. back: size of the backdrop, which is out of focus anyway.
export const DETAIL = [
  { ratio: 2, most: 2.1e6, smooth: 4, back: 1 },
  { ratio: 1.6, most: 1.25e6, smooth: 4, back: 0.6 },
  { ratio: 1.25, most: 0.85e6, smooth: 4, back: 0.5 },
  { ratio: 1, most: 0.6e6, smooth: 2, back: 0.5 },
  { ratio: 0.8, most: 0.38e6, smooth: 2, back: 0.5 },
];
export class Stage {
  constructor(canvas, level = 0) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); r.autoClear = false; LIGHT.uNoise.value = noiseTexture();
    this.scene = new T.Scene(); this.wet = new T.Scene(); this.cam = new T.PerspectiveCamera(20, 1, 1, 100); this.flatCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.flat = new T.Scene(); this.flat.add(this.quad);
    this.paint = flat({ uNoise: LIGHT.uNoise, asp: { value: 1 }, n: { value: 0 } }, PAINT); this.back = [rt(4, 4), rt(4, 4)]; this.mix = 1; this.shake = 0; this.rain = 0; this.snow = 0; this.punch = 0; this.t = 0;
    this.behind = flat({ a: { value: null }, b: { value: null }, m: { value: 1 }, t: { value: 0 }, rain: { value: 0 }, snow: { value: 0 }, asp: { value: 1 }, off: { value: new T.Vector2() }, zoom: { value: new T.Vector3(0, 0, 1) }, hy: { value: 0.2 }, beam: { value: new T.Vector4() }, focus: { value: 0 }, na: { value: 0 }, nb: { value: 0 }, uNoise: LIGHT.uNoise, spl: { value: null }, blob: { value: Array.from({ length: 8 }, () => new T.Vector4()) }, tone: { value: Array.from({ length: 8 }, () => new T.Vector3()) }, uKey: LIGHT.uKey, uLamp: LIGHT.uLamp, view: { value: new T.Vector2(1, 1) }, uFlash: LIGHT.uFlash },
      `precision highp sampler3D;varying vec2 v;uniform sampler3D uNoise;uniform sampler2D spl;uniform vec3 zoom,tone[8],uKey;uniform vec4 blob[8];uniform float hy;uniform vec4 beam;uniform float focus;uniform int na,nb;uniform sampler2D a,b;uniform float m,t,rain,snow,asp,uFlash;uniform vec2 off,view;uniform vec4 uLamp;float h(float x){return fract(sin(x*91.7)*4375.5);}
      vec3 K(float r,float g,float b){return pow(vec3(r,g,b)/255.,vec3(2.2));}
      vec3 back(vec2 q){vec2 u=(q-.5)*.94+.5+off;return mix(texture2D(a,u).rgb,texture2D(b,u).rgb,m);}
      // The counter in front of each place: slate, oak, zinc, wet teak, black marble. w = how it bends reflections.
      vec4 top(int n,vec2 p){vec4 g=texture(uNoise,vec3(p*.5,.3)),f=texture(uNoise,vec3(p*2.1,.6));
        if(n==0)return vec4(mix(K(30.,32.,36.),K(74.,78.,84.),g.r*.6+f.g*.4)*(.8+.4*f.r),(f.r-.5)*.5+(g.g-.5)*.6);
        if(n==2)return vec4(mix(K(120.,122.,124.),K(168.,166.,160.),g.r*.7+f.r*.3)*.55,(g.r-.5)*.5);
        if(n==4){float ve=smoothstep(.05,.0,abs(g.r+f.g*.3-.65))+.5*smoothstep(.03,.0,abs(g.b+f.r*.25-.6));return vec4(K(16.,17.,24.)+K(190.,150.,90.)*ve*.5,(f.r-.5)*.08);}
        if(n==5){vec2 q=p*vec2(1.3,1.9)+vec2(.5,.2),c0=abs(fract(q)-.5);float gr=smoothstep(.475,.492,max(c0.x,c0.y)),id=fract(sin(dot(floor(q),vec2(12.9,78.2)))*437.5);return vec4(mix(mix(K(150.,150.,130.),K(206.,204.,184.),g.r*.6+f.g*.3+id*.2),K(86.,92.,70.),gr)*.6,(f.r-.5)*.35+gr*.3);}
        if(n==6){vec4 gr=texture(uNoise,vec3(p.x*.18+floor(p.y*2.)*.37,p.y*2.6,.4));float e=smoothstep(.45,.49,abs(fract(p.y*2.)-.5)),ice=smoothstep(.42,.66,g.r*.7+f.g*.4);return vec4(mix(mix(K(96.,84.,84.),K(150.,136.,132.),gr.r)*mix(1.,.35,e),K(206.,218.,240.),ice*.75)*.7,(gr.g-.5)*.5*(1.-ice)+(f.r-.5)*.5*ice);}
        float pl=p.y*2.2,id=floor(pl),e=abs(fract(pl)-.5);vec4 gr=texture(uNoise,vec3(p.x*.18+id*.37,p.y*2.6,id*.21)),fi=texture(uNoise,vec3(p.x*.6,p.y*9.,.8));vec3 lo=n==1?K(96.,58.,28.):K(52.,30.,20.),hi=n==1?K(196.,134.,76.):K(112.,70.,44.);return vec4(mix(lo,hi,gr.r*.6+fi.g*.4)*mix(1.,.25,smoothstep(.46,.49,e))*(.85+.3*fract(id*.37)),(gr.g-.5)*.5+(fi.r-.5)*.3);}
      void main(){vec2 s=(v-.5)*zoom.z+.5+zoom.xy;vec3 c;
      if(s.y<hy){float d=hy-s.y,z=.085/(d+.035);vec2 p=vec2((s.x-.5)*asp*z*5.2,z*3.4);vec4 k=top(nb,p);if(m<1.)k=mix(top(na,p),k,m);float far=smoothstep(hy,.0,d);
        float wet=mix(.5,.8,rain);vec2 rip=vec2(0.);if(rain>0.){for(int i=0;i<4;i++){vec2 q=p*1.7+float(i)*3.7,id=floor(q);float r=h(id.x*3.1+id.y*7.7+float(i)),tt=fract(t*1.3+r*9.);vec2 o=fract(q)-.5-(vec2(h(r*50.),h(r*80.))-.5)*.5;float l=length(o),w=sin((l-tt*.42)*60.)*smoothstep(.07,.0,abs(l-tt*.42))*(1.-tt);rip+=o/max(l,.01)*w;}rip*=.02*rain;}
        vec4 sp=texture2D(spl,s);float st=smoothstep(.22,.42,sp.a);vec2 sg=vec2(dFdx(sp.a),dFdy(sp.a));vec3 sc=sp.rgb/max(sp.a,.01);
        vec2 bend=vec2(k.w*.05,k.w*.10)*(1.-st*.8)+rip+sg*.25;vec3 rf=back(vec2(s.x+bend.x,2.*hy-s.y+d*.5+bend.y));
        float fr=mix(.16,.62,far*far)*wet;vec3 li=uKey*(.42+.5*exp(-pow((s.x-.42)*2.6,2.)))*mix(.75,1.15,far);c=k.rgb*li;c=mix(c,rf,fr);
        for(int i=0;i<8;i++){vec4 q=blob[i];if(q.w<=0.)continue;float x=(s.x+bend.x*1.5-q.x)*asp/q.z,y=max(q.y-hy,0.);float g=exp(-x*x*1.6)*exp(-y*2.6)*q.w;c=mix(c,tone[i],g*.42*(.35+.65*far));c*=1.-g*.35*smoothstep(.0,.12,d)*exp(-y*5.);}
        c=mix(c,mix(c*sc*1.6+sc*.16*uKey,rf,.12)+uKey*pow(clamp(1.-abs(dot(normalize(vec3(-sg*30.,1.)),normalize(vec3(-.5,.6,.55)))-.95)*9.,0.,1.),4.)*.35,st);
        c=mix(back(vec2(s.x,hy+.004)),c,smoothstep(.0,.010,d));}
      else c=back(s);
      for(int i=0;i<9;i++){float r=h(float(i)+3.),r2=h(float(i)+40.);vec2 o=vec2(fract(r+t*.006*(r2-.3)+sin(t*.2+r*20.)*.02),fract(r2+t*.012*(.4+r)));float l=length((s-o)*vec2(asp,1.));c+=uKey*smoothstep(.006+r*.006,.001,l)*.03*(1.-rain);}
      // Light shafts from the window or the sun, turning slowly as if leaves or dust were passing through them.
      if(beam.z>0.){vec2 e=(s-beam.xy)*vec2(asp,1.);float an=atan(e.x,-e.y),far=length(e);vec4 q=texture(uNoise,vec3(an*.75+t*.004,t*.012,.35)),q2=texture(uNoise,vec3(an*2.1-t*.006,.7,t*.010));float ray=smoothstep(.42,.78,q.r*.65+q2.g*.4)*smoothstep(1.25,.1,far)*smoothstep(.02,.22,far)*smoothstep(beam.w+.75,beam.w,an)*smoothstep(beam.w-.75,beam.w,an);c+=uKey*ray*beam.z;}
if(snow>0.){for(int i=0;i<4;i++){float k=float(i),s2=5.+k*3.2;vec2 q=vec2(v.x*asp+sin(t*.35+k*2.+v.y*3.)*.03,v.y+t*(.13-k*.018))*s2+k*7.3,id=floor(q);float r=h(id.x*3.1+id.y*7.7+k),r2=h(r*60.+k);vec2 o=fract(q)-.5-(vec2(r2,h(r2*80.))-.5)*.6;float z=.05+.09*r2;c+=vec3(.75,.85,1.)*smoothstep(z,z*.15,length(o))*step(.38,r)*snow*(.34-k*.05);}}
if(rain>0.){for(int i=0;i<3;i++){float k=float(i),s2=26.+k*18.,x=(v.x*asp+v.y*.05)*s2,id=floor(x),r=h(id+k*17.),y=fract(v.y*(.55+k*.2)+t*(1.9+r*.9-k*.25)+r*7.);c+=vec3(.55,.75,.8)*smoothstep(.5,.0,abs(fract(x)-.5)*(3.2-k*.5))*smoothstep(.0,.03,y)*smoothstep(.16,.03,y)*step(.62,r)*rain*(.16-k*.03);}}
      vec2 d=(v-.5)*2.*view-uLamp.xy;c*=mix(1.,.42+1.25*smoothstep(uLamp.z*1.5,0.,length(d)),uLamp.w);c*=1.+uFlash*.5;if(focus>0.)c*=mix(1.,.16+.62*smoothstep(.62,.12,length((v-vec2(.5,.48))*vec2(asp,1.))),focus);gl_FragColor=vec4(c,1.);}`);
    this.lens = flat({ t: { value: null }, size: { value: 0.02 }, asp: { value: 1 }, turn: { value: 0 } }, `varying vec2 v;uniform sampler2D t;uniform float size,asp,turn;void main(){vec3 c=vec3(0.);float w=0.;for(int i=0;i<72;i++){float a=float(i)*2.39996+turn,r=sqrt((float(i)+.5)/72.)*size;vec3 k=min(texture2D(t,v+vec2(cos(a)*r/asp,sin(a)*r)).rgb,vec3(12.));float l=max(k.r,max(k.g,k.b)),q=1.+l*l*.35;c+=k*q;w+=1.+min(l*l*.35,.6);}gl_FragColor=vec4(c/w,1.);}`);
    this.copy2 = flat({ t: { value: null } }, 'varying vec2 v;uniform sampler2D t;void main(){gl_FragColor=vec4(texture2D(t,v).rgb,1.);}');
    this.distant = rt(4, 4); this.copy = flat({ t: { value: this.distant.texture } }, 'varying vec2 v;uniform sampler2D t;void main(){gl_FragColor=vec4(texture2D(t,v).rgb,1.);}');
    const bg = this.bg = new T.Mesh(this.quad.geometry, this.behind); bg.frustumCulled = false; bg.renderOrder = -100; this.scene.add(bg);
    this.juice = new Juice(this.wet); this.sheets = new Sheets(this.wet); this.spray = new Spray(this.scene); this.blades = Array.from({ length: HANDS }, () => new Blade(this.scene)); this.blade = this.blades[0]; this.bits = new Bits(this.scene); this.slits = new Slits(this.scene); this.motes = new Motes(this.scene); for (const b of this.blades) b.motes = this.motes; this.air = new Air(this.scene); this.marks = new Marks(this.scene); this.splats = []; this.floor = new T.Scene(); this.pool = new Juice(this.floor); this.kick = [0, 0]; this.close = { x: 0, y: 0, k: 0 }; this.zoom = 1; this.pieces = new Map(); this.level = level; this.spl = rt(4, 4); this.tmp = rt(4, 4); this.behind.uniforms.spl.value = this.spl.texture;
    this.juice.counter = () => -this.H / 2 + this.H * this.behind.uniforms.hy.value * (0.12 + Math.random() * 0.75); this.juice.onLand = p => { const far = (p.y + this.H / 2) / (this.H * this.behind.uniforms.hy.value); this.splats.push({ x: p.x, y: p.y, s: p.size * (1.9 - far) * (0.9 + Math.random() * 0.7), col: p.col, t: 0 }); if (this.splats.length > 110) this.splats.shift(); if (p.size > 0.03) this.spray.splash(p); this.onSplat?.(p); }; this.main = rt(4, 4, { samples: 4, depthBuffer: true }); this.field = rt(4, 4); this.half = [rt(4, 4), rt(4, 4)]; this.small = [rt(4, 4), rt(4, 4)];
    this.pick = flat({ t: { value: null }, px: { value: new T.Vector2() } }, `varying vec2 v;uniform sampler2D t;uniform vec2 px;vec3 g(vec2 o){vec3 c=min(texture2D(t,v+o*px).rgb,vec3(9.));float l=max(c.r,max(c.g,c.b));return c*smoothstep(1.,2.4,l)/(1.+l*.15);}void main(){gl_FragColor=vec4((g(vec2(-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.)))*.25,1.);}`);
    this.blur = flat({ t: { value: null }, d: { value: new T.Vector2() } }, `varying vec2 v;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.3162;c+=(texture2D(t,v+d*3.23).rgb+texture2D(t,v-d*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}`);
    // The last pass turns the blobs of juice into one lit liquid, then adds glow and a film-like finish.
    this.last = flat({ t: { value: null }, f: { value: null }, a: { value: null }, b: { value: null }, fp: { value: new T.Vector2() }, wet: { value: 1 }, slow: { value: 0 }, hurt: { value: 0 }, heat: { value: 0 }, wave: { value: new T.Vector4(0, 0, 9, 0) }, asp: this.behind.uniforms.asp, dim: { value: 0 }, key: LIGHT.uKey, rim: LIGHT.uRim, kd: LIGHT.uKeyDir, uLamp: LIGHT.uLamp, view: this.behind.uniforms.view }, `varying vec2 v;uniform sampler2D t,f,a,b;uniform vec2 fp,view;uniform vec4 wave;uniform float wet,slow,hurt,dim,heat,asp;uniform vec3 key,rim,kd;uniform vec4 uLamp;
      vec3 film(vec3 c){c*=1.7;c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
      void main(){float r=length(v-.5);vec3 c;
        // A ripple that runs out from a big combo and bends the picture as it passes.
        vec2 e=(v-wave.xy)*vec2(asp,1.);float l=length(e),k=(l-wave.z)/.075;if(wave.w>0.&&abs(k)<2.2){vec2 o=e/max(l,.001)*k*exp(-k*k)*wave.w*vec2(1./asp,1.);c=vec3(texture2D(t,v-o*1.25).r,texture2D(t,v-o).g,texture2D(t,v-o*.75).b);}else c=texture2D(t,v).rgb;
        if(wet>.5){vec4 q=texture2D(f,v);if(q.a>.10){vec2 g=vec2(min(texture2D(f,v+vec2(fp.x,0.)).a,1.5)-min(texture2D(f,v-vec2(fp.x,0.)).a,1.5),min(texture2D(f,v+vec2(0.,fp.y)).a,1.5)-min(texture2D(f,v-vec2(0.,fp.y)).a,1.5));
          // Thin juice is nearly clear and thick juice is deeply coloured, as in a glass. Edges bend the picture behind and catch the lights.
          vec3 n=normalize(vec3(-g*1.7,.42)),tint=q.rgb/q.a;float th=clamp((q.a-.3)*1.25,0.,1.6),m=smoothstep(.33,.47,q.a),lamp=mix(1.,.1+1.2*smoothstep(uLamp.z,0.,length((v-.5)*2.*view-uLamp.xy)),uLamp.w);
          vec3 under=texture2D(t,v+n.xy*.022).rgb,deep=tint/max(max(tint.r,max(tint.g,tint.b)),.05),pass=pow(deep+.03,vec3(.35+th*.95));float wrap=max(dot(n,kd)*.6+.4,0.);
          vec3 l=under*pass*(.62+.38*n.z)+tint*(key*wrap*.38+rim*max(n.x,0.)*.30)*(.22+.55*th)*lamp;
          float s=pow(max(dot(n,normalize(kd+vec3(0.,0.,1.))),0.),90.),s2=pow(max(dot(n,normalize(vec3(.75,.12,.65))),0.),40.);l+=(key*s*4.2+rim*s2*1.1+rim*pow(1.-n.z,3.)*.10)*lamp;c=mix(c,l,m);}}
        c+=texture2D(a,v).rgb*.3+texture2D(b,v).rgb*.36;c=film(c);
        float y=dot(c,vec3(.3,.59,.11));c=mix(vec3(y),c,1.08-slow*.28);c=mix(c,c*c*(3.-2.*c),.18);c*=mix(vec3(1.),vec3(.88,.98,1.12),slow*.7);
        c*=1.-smoothstep(.36,.9,r)*(.5+slow*.3);c+=vec3(1.,.42,.08)*heat*heat*smoothstep(.36,.85,r)*.30;c=mix(c,vec3(.75,.05,.04),hurt*smoothstep(.3,.85,r)*.45);c*=1.-dim;gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;}`);
    this.look = LOOK.slate; this.resize();
    // A phone can take the graphics away while another app is open. The painted backdrops are gone then, so paint them again.
    canvas.addEventListener('webglcontextrestored', () => this.resize());
  }
  resize() {
    const w = innerWidth, h = innerHeight, D = DETAIL[this.level], dpr = Math.min(devicePixelRatio || 1, D.ratio, Math.sqrt(D.most / (w * h))); this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); const W = Math.floor(w * dpr), H = Math.floor(h * dpr);
    // On a phone held upright the view is as wide as it needs to be; on a wide screen it is as tall.
    const asp = w / h; this.H = asp < 0.62 ? Math.min(11, 4.9 / asp) : Math.max(6.6, 7.9 - (asp - 0.62) * 1.6); this.halfW = this.H * asp / 2; this.playW = Math.min(this.halfW, this.H * 0.62);
    this.cam.aspect = asp; this.cam.position.set(0, 0, this.H / 2 / Math.tan(this.cam.fov * Math.PI / 360)); this.cam.updateProjectionMatrix();
    if (this.main.samples !== D.smooth) { this.main.samples = D.smooth; this.main.dispose(); }
    this.far = D.back < 1; this.distant.setSize(this.far ? Math.ceil(W * D.back) : 4, this.far ? Math.ceil(H * D.back) : 4); this.bg.material = this.far ? this.copy : this.behind;
    this.main.setSize(W, H); const s = this.level > 1 ? 3 : 2; this.field.setSize(Math.ceil(W / s), Math.ceil(H / s)); for (const t of this.half) t.setSize(W >> 2, H >> 2); for (const t of this.small) t.setSize(W >> 4, H >> 4); this.last.uniforms.fp.value.set(1 / this.field.width, 1 / this.field.height).multiplyScalar(1.5);
    for (const t of [...this.back, this.tmp]) t.setSize(Math.max(8, W >> 1), Math.max(8, H >> 1)); this.spl.setSize(Math.max(8, W >> 1), Math.max(8, H >> 1)); this.behind.uniforms.hy.value = asp < 1 ? 0.2 : 0.17; this.behind.uniforms.na.value = this.behind.uniforms.nb.value = this.look.n; this.few = this.air.few = this.motes.few = this.bits.few = this.sheets.few = this.spray.few = this.level > 1; for (const p of [this.sheets, this.spray]) p.next = 0; this.behind.uniforms.asp.value = this.paint.uniforms.asp.value = asp; this.behind.uniforms.view.value.set(this.halfW, this.H / 2); this.paintTo(this.back[0], this.look); this.paintTo(this.back[1], this.look); this.juice.cap = this.level > 1 ? 320 : 0; if (this.juice.next >= this.juice.max) this.juice.next = 0;
  }
  pass(mat, to) { this.quad.material = mat; this.r.setRenderTarget(to); this.r.render(this.flat, this.flatCam); }
  // Painted sharp, then seen through a wide open lens: every bright point spreads into an even disc. Twice, so the discs come out smooth.
  paintTo(t, look, tmp = this.tmp) { const P = this.paint.uniforms, u = this.lens.uniforms; P.n.value = look.n; this.pass(this.paint, tmp); u.asp.value = P.asp.value; u.t.value = tmp.texture; u.turn.value = 0; u.size.value = look.blur || 0.017; this.pass(this.lens, t); u.t.value = t.texture; u.turn.value = 1.3; u.size.value *= 0.34; this.pass(this.lens, tmp); this.copy2.uniforms.t.value = tmp.texture; this.pass(this.copy2, t); }
  // A picture of a place for the Journey screen.
  postcard(id, w = 640, h = 256) {
    const t = rt(w, h), tmp = rt(w, h), was = this.paint.uniforms.asp.value, c = document.createElement('canvas'); c.width = w; c.height = h; this.paint.uniforms.asp.value = 1.25; this.paintTo(t, { ...LOOK[id], blur: 0.006 }, tmp); this.paint.uniforms.asp.value = was;
    this.print ||= flat({ t: { value: null } }, 'varying vec2 v;uniform sampler2D t;void main(){vec3 c=texture2D(t,vec2(v.x,.33+v.y*.5)).rgb*1.5;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);gl_FragColor=vec4(clamp(c,0.,1.),1.);\n#include <colorspace_fragment>\n}'); this.print.uniforms.t.value = t.texture; this.pass(this.print, null); c.getContext('2d').drawImage(this.r.domElement, 0, 0, w, h); t.dispose(); tmp.dispose(); return c;
  }
  place(id, now = false) { const look = LOOK[id]; if (look === this.look && !now) return; this.back.reverse(); this.from = this.look; this.look = look; this.behind.uniforms.na.value = this.from.n; this.behind.uniforms.nb.value = look.n; if (now) this.behind.uniforms.na.value = look.n; this.splats.length = 0; this.paintTo(this.back[1], look); this.mix = now ? 1 : 0; this.light(this.mix); }
  light(m) { const a = this.from || this.look, b = this.look, k = (n, u) => u.setRGB(...a[n].map((v, i) => v + (b[n][i] - v) * m)); k('key', LIGHT.uKey.value); k('rim', LIGHT.uRim.value); k('sky', LIGHT.uSky.value); k('ground', LIGHT.uGround.value); const d = (n, dflt, u) => { const p = a[n] || dflt, q = b[n] || dflt; u.set(...p.map((v, i) => v + (q[i] - v) * m)).normalize(); }; d('dir', null, LIGHT.uKeyDir.value); d('rimDir', [0.85, 0.25, -0.35], LIGHT.uRimDir.value); }
  // Match what is drawn to the bodies in the round.
  sync(bodies, dt = 0, way = () => null) {
    this.marks.show(bodies, way);
    const seen = new Set();
    for (const b of bodies) {
      seen.add(b.id); let p = this.pieces.get(b.id); if (!p) { p = Piece.take(b.k); p.set(b.planes, b.seed); if (b.crack) p.crack.value.set(...b.crack); this.scene.add(p.group); this.pieces.set(b.id, p); }
      if (p.shell !== !!b.ice) p.freeze(!!b.ice);
      if (b.crack && !b.planes.length) p.crack.value.set(...b.crack);
      if (b.heat > 0) { b.heat -= dt * 1.1; const h = Math.max(0, b.heat); p.heat.value.set(...b.tone, h * h); if (b.ice) p.ice.value = b.ice = Math.min(0.85, b.ice + dt * 2.6); }
      const [x, y, z, w] = b.q, c = b.c, a = 2 * (y * c[2] - z * c[1]), e = 2 * (z * c[0] - x * c[2]), f = 2 * (x * c[1] - y * c[0]); p.place([b.x - (c[0] + w * a + y * f - z * e) * b.r, b.y - (c[1] + w * e + z * a - x * f) * b.r, b.z - (c[2] + w * f + x * e - y * a) * b.r], b.q, b.r);
    }
    const U = this.behind.uniforms; for (let i = 0; i < 8; i++) { const b = bodies[i], q = U.blob.value[i]; if (!b) { q.w = 0; continue; } const c = this.juice.cols[b.k]; q.set(b.x / this.halfW * 0.5 + 0.5, b.y / this.H + 0.5, b.r * 1.1 / this.H, b.k === 'stone' ? 0.4 : b.piece ? 0.7 : 1); U.tone.value[i].set(...c).multiplyScalar(0.55); }
    for (const [id, p] of this.pieces) if (!seen.has(id)) { p.free(); this.pieces.delete(id); }
  }
  // Prepare every fruit's shaders while the loading screen is up, so the first cut doesn't stutter.
  async warm(kinds, tick) {
    // One hidden cut first, so the juice, seeds, white line and blade are ready too.
    this.cut({ b: { k: 'watermelon', x: 0, y: 0, vx: 0, vy: 0, r: 1 }, dir: { x: 1, y: 0 }, n: [0, 1, 0], off: 0, speed: 10, clean: true, bits: [] }); this.motes.add({ kind: 0, cols: [[1, 1, 1], [1, 1, 1]], rise: 0, size: 0.1 }, 0, 0, 0, 0); this.marks.show([{ x: 0, y: 0, r: 1 }], () => [1, 0]); this.splats.push({ x: 0, y: -4, s: 0.2, col: [1, 1, 1], t: 0.5 }); for (let i = 0; i < 5; i++) this.blade.add(i, 0, i * 0.01); this.frame(0.016, 0.016, 5, 0.05); this.clear();
    // Every fruit's shaders are handed over at once, so a phone with several cores can build them side by side.
    const all = kinds.map(k => { const p = Piece.take(k); p.set([[0, 1, 0, 0]], 1); p.place([0, 0, 0], [0, 0, 0, 1], 0.5); this.scene.add(p.group); return p; }); this.r.compile(this.scene, this.cam); for (const p of all) p.group.removeFromParent();
    for (let i = 0; i < kinds.length; i++) { const p = all[i]; this.scene.add(p.group); try { await this.r.compileAsync(p.group, this.cam, this.scene); } catch {} this.r.setRenderTarget(this.main); this.r.render(this.scene, this.cam); p.free(); [0, 1, 2].map(() => Piece.take(kinds[i])).forEach(q => q.free()); tick((i + 1) / kinds.length); await new Promise(r => setTimeout(r)); }
  }
  // Time a busy picture (three whole fruit, two cut) at each detail level and settle on the first that is quick enough.
  // A phone at rest runs its graphics slowly for a moment, so the first few frames don't count and the best level is given extra room.
  async choose() {
    const gl = this.r.getContext(), px = new Uint8Array(4), props = ['watermelon', 'orange', 'pomegranate', 'kiwi', 'apple'].map((k, i) => { const p = Piece.take(k); p.set(i > 2 ? [[0, 1, 0, 0]] : [], 1); p.place([(i - 2) * this.playW * 0.4, (i % 2 - 0.5) * 2, 0], [0.5, 0, 0.1, 0.86], FRUIT[k].r); this.scene.add(p.group); return p; });
    const time = () => { const a = performance.now(); this.frame(0, 0, 0, 0); this.r.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - a; }, took = [];
    for (this.level = 0; ; this.level++) { this.resize(); for (let i = 0; i < (this.level ? 3 : 8); i++) if (time() > 90) break; const t = [time(), time(), time(), time(), time()].sort((a, b) => a - b)[1]; took.push(t); await new Promise(r => setTimeout(r)); if (t < (this.level ? 12 : 19) || this.level === DETAIL.length - 1) break; if (t > 45 && this.level < DETAIL.length - 2) this.level++; }
    for (const p of props) p.free(); this.took = took; return this.level;
  }
  frame(dt, simDt, gravity, now) {
    this.t += simDt; if (this.mix < 1) { this.mix = Math.min(1, this.mix + dt / 1.2); this.light(this.mix); }
    this.shake = Math.max(0, this.shake - dt * 3.2); this.punch *= Math.exp(-dt * 9); LIGHT.uFlash.value *= Math.exp(-dt * 11); const L = this.last.uniforms, k = this.shake * this.shake * 0.16, ang = now * 47; this.cam.position.x = Math.sin(ang) * k; this.cam.position.y = Math.cos(ang * 1.31) * k; 
    // A push in the direction of the blade, and a move in for a close-up. `zoom` and `mid` let touches still land in the right place.
    for (const i of [0, 1]) this.kick[i] *= Math.exp(-dt * 13); const cl = this.close; this.zoom = (1 - this.punch) * (1 - cl.k * 0.3); this.mid = [this.cam.position.x + this.kick[0] + cl.x * cl.k * 0.6, this.cam.position.y + this.kick[1] + cl.y * cl.k * 0.6]; this.cam.position.set(this.mid[0], this.mid[1], this.H / 2 / Math.tan(this.cam.fov * Math.PI / 360) * this.zoom); const bz = 1 - (1 - this.zoom) * 0.55; this.behind.uniforms.zoom.value.set(this.mid[0] / this.halfW * 0.5 * 0.55, this.mid[1] / this.H * 0.55, bz);
    const u = this.behind.uniforms; u.a.value = this.back[0].texture; u.b.value = this.back[1].texture; u.m.value = this.mix; u.t.value = this.t; const rain = this.look.n === 3 ? 1 : 0; this.rain += (rain - this.rain) * Math.min(1, dt * 2); u.rain.value = this.rain < 0.02 ? 0 : this.rain; { const g = this.look.beam, B = u.beam.value; if (g) B.set(g[0], g[1], B.z, g[3]); B.z += ((g ? g[2] : 0) - B.z) * Math.min(1, dt * 1.5); if (B.z < 0.004) B.z = 0; } this.snow += ((this.look.n === 6 ? 1 : 0) - this.snow) * Math.min(1, dt * 2); u.snow.value = this.snow < 0.02 ? 0 : this.snow; u.off.value.set(this.cam.position.x * 0.01 + Math.sin(now * 0.11) * 0.006, this.cam.position.y * 0.01);
    { const f = u.focus; f.value += ((this.spot ? 1 : 0) - f.value) * Math.min(1, dt * 3.5); if (f.value < 0.01) f.value = 0; }   // the room goes dark around the Centrepiece
    this.juice.step(simDt, gravity); this.sheets.step(simDt, gravity); this.spray.step(simDt, gravity); const wet = this.juice.live + this.sheets.live; this.bits.step(simDt, gravity); this.motes.step(simDt); if (!this.still) { this.air.in(Object.keys(LOOK).find(k => LOOK[k] === this.look), this.halfW, this.H); this.air.drift(simDt, this.halfW, this.H); } this.slits.step(dt); for (const b of this.blades) b.step(now);
    { const a = this.pool; let n = 0; for (const s of this.splats) { s.t += simDt; const f = Math.min(1, s.t * 9) * Math.min(1, Math.max(0, (11 - s.t) / 4)); if (f <= 0 && s.t > 1) continue; a.at.array.set([s.x, s.y, 0, s.s * 2.1 * (0.6 + 0.4 * f)], n * 4); a.go.array[n * 2] = 26; a.go.array[n * 2 + 1] = 0; const d = f; a.tint.array.set(s.col.map(v => v * d), n * 3); n++; } this.splats = this.splats.filter(s => s.t < 11); a.g.instanceCount = n; if (n) for (const q of [a.at, a.go, a.tint]) q.needsUpdate = true; if (n || this.hadSplats) { this.cam.position.set(0, 0, this.H / 2 / Math.tan(this.cam.fov * Math.PI / 360)); this.cam.updateMatrixWorld(); this.r.setRenderTarget(this.spl); this.r.setClearColor(0, 0); this.r.clear(); if (n) this.r.render(this.floor, this.cam); this.cam.position.set(this.mid[0], this.mid[1], this.H / 2 / Math.tan(this.cam.fov * Math.PI / 360) * this.zoom); this.cam.updateMatrixWorld(); } this.hadSplats = n > 0; } L.hurt.value *= Math.exp(-dt * 3); L.heat.value += ((this.heat || 0) - L.heat.value) * Math.min(1, dt * 2.5); { const w = L.wave.value; if (w.w > 0) { w.z += dt * 1.5; w.w -= dt * 0.045; if (w.w <= 0) w.w = 0; } } L.slow.value += ((this.slow ? 1 : 0) - L.slow.value) * Math.min(1, dt * 7); L.dim.value += ((this.dim || 0) - L.dim.value) * Math.min(1, dt * 5);
    const r = this.r; if (this.far && (this.level < 2 || (this.odd = !this.odd))) this.pass(this.behind, this.distant);   // on slower devices the blurred backdrop is drawn every other picture, which can't be seen
     r.setRenderTarget(this.main); r.setClearColor(0, 1); r.clear(); r.render(this.scene, this.cam); L.wet.value = wet ? 1 : 0;
    if (wet) { r.setRenderTarget(this.field); r.setClearColor(0, 0); r.clear(); r.render(this.wet, this.cam); }
    const glow = this.level < 4; if (glow) { this.pick.uniforms.t.value = this.main.texture; this.pick.uniforms.px.value.set(1 / this.main.width, 1 / this.main.height); this.pass(this.pick, this.half[0]); this.soften(this.half, this.half[0]); this.soften(this.small, this.half[0]); } else { for (const t of [this.half[0], this.small[0]]) { r.setRenderTarget(t); r.clear(); } }
    L.t.value = this.main.texture; L.f.value = this.field.texture; L.a.value = this.half[0].texture; L.b.value = this.small[0].texture; this.pass(this.last, null);
  }
  toWorld(nx, ny) { const m = this.mid || [0, 0]; return [m[0] + nx * this.halfW * this.zoom, m[1] + ny * this.H / 2 * this.zoom]; }
  toScreen(x, y) { const m = this.mid || [0, 0]; return [(x - m[0]) / this.halfW / this.zoom, (y - m[1]) / (this.H / 2) / this.zoom]; }
  cut(info) {
    const k0 = this.blade.kind; this.slits.add(info, k0?.cut); if (k0?.motes) this.motes.burst(k0.motes, info); if (k0?.echo) { this.slits.add(info, k0.cut, 0.35, 0.32); this.slits.add(info, [0.5, 0.15, 2], 0.7, -0.3); }
    if (k0?.cut) for (const p of info.bits) { p.heat = 1; p.ice = k0.ice ? 0.02 : 0; p.tone = k0.cut; }
    this.juice.burst(info); this.sheets.burst(info); this.spray.burst(info); this.bits.burst(info); const k = info.b.r * (info.clean ? 0.15 : 0.09); this.kick[0] -= info.dir.x * k; this.kick[1] -= info.dir.y * k; }
  ripple(x, y, k) { if (this.still) return; const [a, b] = this.toScreen(x, y); this.last.uniforms.wave.value.set(a * 0.5 + 0.5, b * 0.5 + 0.5, 0.02, 0.024 * k); }
  // The Centrepiece is served: juice out along every cut at once.
  bloom(B) { const b = { k: B.k, x: 0, y: B.y, vx: 0, vy: 1.2, r: B.r }; for (const a of B.cuts) for (const s of [0, Math.PI]) { const dir = { x: Math.cos(a + s), y: Math.sin(a + s) }, info = { b: { ...b, piece: true }, dir, n: [-dir.y, dir.x, 0], off: 0, speed: 26 }; this.sheets.burst(info); this.spray.burst(info, 1.3); this.bits.burst(info, 1.2); } this.juice.burst({ b, dir: { x: 0, y: 1 }, n: [1, 0, 0], off: 0, speed: 20 }); LIGHT.uFlash.value = 0.5; }
  // The trail for a finger that has just gone down: the free one that has rested longest, so the last swipe can fade out.
  draw() { const b = this.blades.filter(b => !b.held).sort((p, q) => (p.used || 0) - (q.used || 0))[0]; if (b) { b.held = true; b.used = this.drawn = (this.drawn || 0) + 1; b.pts.length = 0; } return b; }
  wear(kind) { for (const b of this.blades) b.wear(kind); }
  clear() { this.spot = false; this.marks.show([]); this.juice.clear(); this.sheets.clear(); this.spray.clear(); this.bits.clear(); this.motes.clear(); for (const m of this.slits.all) m.visible = false; for (const b of this.blades) b.pts.length = 0; this.splats.length = 0; this.close.k = 0; }
  soften([a, b], from) { const u = this.blur.uniforms; u.t.value = from.texture; u.d.value.set(1 / a.width, 0); this.pass(this.blur, b); u.t.value = b.texture; u.d.value.set(0, 1 / a.height); this.pass(this.blur, a); }
}
export { LIGHT };
