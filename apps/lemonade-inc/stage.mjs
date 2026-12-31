/* Draws the street in three.js: the place, the stand, the crew and the customers.
   It only shows what app.mjs tells it. Sales, queues and money are decided in engine.mjs. */
import {BufferAttribute,BufferGeometry,DepthTexture,DoubleSide,Matrix4,Mesh,NearestFilter,NoBlending,OrthographicCamera,Scene,ShaderMaterial,UnsignedIntType,Vector2,Vector3,WebGLRenderer,WebGLRenderTarget} from './vendor/three.js';
import {WORLD_VERT,WORLD_FRAG,LINE_VERT,LINE_FRAG} from './shaders.mjs';
import {buildPlace,buildCar,buildSpin,buildTrain} from './places.mjs';
import {buildPerson,crowd,LOOKS,pose} from './people.mjs';
import {Life} from './life.mjs';
import {Build} from './build.mjs';
import {buildStand,buildGoods,levels,spots} from './stand.mjs';

const WIDE=22,TALL=12.4,NEAR=1,RANGE=140,ART=38,UP=new Vector3(0,1,0),TAU=Math.PI*2;
const SKY={'Sunny':{sunny:1,cloud:0,rain:0,heat:0},'Partly cloudy':{sunny:1,cloud:1,rain:0,heat:0},'Cloudy':{sunny:.35,cloud:.4,rain:0,heat:0},'Rainy':{sunny:.12,cloud:0,rain:1,heat:0},'Heatwave':{sunny:1,cloud:0,rain:0,heat:1}};
// How close the camera stands by itself, on an upright phone and on anything wider. Your own pinch comes on top.
const CLOSE={planning:[1.62,1.3],running:[1.72,1.38],report:[1.85,1.6],peek:[2.2,2.2]},FAR=[1.18,1.08];
const mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix3=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const target=(w,h)=>{const d=new DepthTexture(w,h);d.type=UnsignedIntType;d.minFilter=d.magFilter=NearestFilter;return new WebGLRenderTarget(w,h,{minFilter:NearestFilter,magFilter:NearestFilter,depthTexture:d,depthBuffer:true,generateMipmaps:false});};
const geometry=a=>{const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(a.position,3));g.setAttribute('normal',new BufferAttribute(a.normal,3));g.setAttribute('tint',new BufferAttribute(a.tint,3,true));g.setAttribute('meta',new BufferAttribute(a.meta,4));return g;};

export class Stage{
  constructor(holder,bubbles){
    this.holder=holder;this.bubbles=bubbles;this.calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
    const canvas=this.canvas=document.createElement('canvas');canvas.className='stage-canvas';
    this.gl=new WebGLRenderer({canvas,antialias:false,alpha:false,stencil:false,powerPreference:'high-performance'});
    this.gl.setPixelRatio(1);this.gl.info.autoReset=true;holder.prepend(canvas);
    this.scene=new Scene();this.scene.matrixWorldAutoUpdate=true;
    this.cam=new OrthographicCamera(-1,1,1,-1,NEAR,NEAR+RANGE);this.sunCam=new OrthographicCamera(-19,19,19,-19,1,90);
    this.shadow=target(1536,1536);this.main=target(4,4);
    this.blank=new WebGLRenderTarget(1,1);
    const v=x=>({value:x});
    this.u={uTime:v(0),uOpen:v(0),uPx:v(ART),uShadowPass:v(0),uDusk:v(0),uSunny:v(1),uWet:v(0),uCloud:v(0),uSun:v(new Vector3()),uLook:v(new Vector3()),uLit:v(new Vector3(1,1,1)),uShade:v(new Vector3(.6,.6,.8)),uSunM:v(new Matrix4()),uShadow:v(this.shadow.depthTexture),uLamps:v(Array.from({length:8},()=>new Vector3())),uLampN:v(0)};
    this.world=new ShaderMaterial({uniforms:{...this.u,uFade:v(1)},vertexShader:WORLD_VERT,fragmentShader:WORLD_FRAG,side:DoubleSide,blending:NoBlending});
    this.line=new ShaderMaterial({uniforms:{uC:v(null),uD:v(null),uSize:v(new Vector2(4,4)),uRange:v(RANGE),uTime:this.u.uTime,uRain:v(0),uHeat:v(0),uWipe:v(1),uUnit:v(ART)},vertexShader:LINE_VERT,fragmentShader:LINE_FRAG,depthTest:false,depthWrite:false,blending:NoBlending});
    const tri=new BufferGeometry();tri.setAttribute('position',new BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
    this.screen=new Scene();const full=new Mesh(tri,this.line);full.frustumCulled=false;this.screen.add(full);
    this.people=[];this.crew=[];this.cars=[];this.shapes=new Map();this.turn=0;this.tip=0;this.zoom=1;this.want={turn:0,tip:0,zoom:1};this.near=1.3;this.sink=this.sinkTo=this.slide=this.slideTo=0;this.mood=0;
    this.time=0;this.day=.12;this.dayTo=.12;this.sky={...SKY.Sunny};this.skyTo=SKY.Sunny;this.phase='planning';this.wipe=1;this.last=0;this.coarse=0;this.slow=0;this.shown=true;this.key='';this.coins=0;this.speed=1;this.met=[];
    this.life=new Life(this,geometry);
    new ResizeObserver(()=>this.resize()).observe(holder);this.resize();this.touch();
    canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
    this.loop=t=>{requestAnimationFrame(this.loop);this.frame(t);};requestAnimationFrame(this.loop);
  }
  mesh(g,mat=this.world){const m=new Mesh(g,mat);m.frustumCulled=false;return m;}
  /** Show a place and stand. Only rebuilds what changed. */
  show({place,upgrades:owned,staff,weather,phase,stock,rival,branch=0}){
    const upgrades=owned.filter(x=>x!==(place==='shop'?'van':'shop'));   // the shop stays on the High Street, and the van goes everywhere else
    this.skyTo=SKY[weather]||SKY.Sunny;this.upgrades=upgrades;
    if(place!==this.place){
      if(this.town){this.scene.remove(this.town);this.town.geometry.dispose();}for(const c of this.cars){this.scene.remove(c.mesh);c.mesh.geometry.dispose();}
      this.clear();this.cars=[];this.info=buildPlace(place);this.town=this.mesh(geometry(this.info.arrays));this.info.arrays=null;this.scene.add(this.town);
      for(const c of this.info.cars){const mesh=this.mesh(geometry(buildCar(c.col)));mesh.visible=false;this.scene.add(mesh);this.cars.push({...c,mesh,speed:9});}
      if(this.wheel){this.scene.remove(this.wheel);this.wheel.geometry.dispose();this.wheel=null;}
      if(this.info.spin){this.wheel=this.mesh(geometry(buildSpin(this.info.spin)));this.wheel.position.set(...this.info.spin.at);this.scene.add(this.wheel);}
      if(this.info.train){const mesh=this.mesh(geometry(buildTrain()));mesh.visible=false;this.scene.add(mesh);this.cars.push({mesh,train:true,every:this.info.train.every,at:0,speed:10,from:[-50,-13],to:[34,-13],y:.12});}
      this.info.lamps.forEach((l,i)=>this.u.uLamps.value[i].set(...l));this.u.uLampN.value=this.info.lamps.length;
      this.crowd=crowd(place);this.met=[];if(this.place&&!this.calm)this.wipe=0;this.place=place;this.key='';this.want={turn:0,tip:0,zoom:1};if(upgrades.includes('van')&&!this.calm&&this.owned!==undefined)this.drive=1;
    }
    const around=place+(branch||rival);if(this.around!==around){this.around=around;this.life.move(place,rival,branch);}
    const key=[upgrades,staff].join('|');
    if(key!==this.key){
      const grew=this.key&&this.owned!==undefined&&upgrades.length>this.owned;this.owned=upgrades.length;this.key=key;
      if(this.stand){this.scene.remove(this.stand);this.stand.geometry.dispose();}
      this.stand=this.mesh(geometry(buildStand(upgrades,this.info.side,null)));this.stand.position.set(0,this.info.y,0);this.stand.rotation.y=this.info.face;this.scene.add(this.stand);if(grew)this.pop=1;
      this.spots=spots(upgrades,this.info.side);
      const here=this.crew.map(c=>c.role),before=this.crew.length;for(const c of this.crew)this.scene.remove(c.mesh);this.crew=[];
      for(const role of ['vendor',...staff]){if(!LOOKS[role]||!this.spots[role])continue;const p=this.figure('crew:'+role,LOOKS[role]);p.role=role;const at=this.place3(this.spots[role]);p.mesh.position.set(...at);p.home=Math.PI/4+(role==='vendor'?0:role==='mascot'?.1:-.15);p.mesh.rotation.y=p.home;p.busy=0;p.low=0;p.arrive=before&&!here.includes(role)&&!this.calm?1:0;this.crew.push(p);}
    }
    if(!this.parked&&upgrades.includes('van')&&this.parked!==undefined&&!this.calm)this.drive=1;this.parked=upgrades.includes('van');
    this.pantry(stock);
    if(phase==='planning'&&this.phase!=='planning')this.clear();
    if(phase==='running'&&this.phase!=='running'){this.clear();this.day=.12;}
    if(phase!=='report'){this.mood=0;this.sinkTo=this.slideTo=0;}
    this.phase=phase;if(phase!=='running')this.dayTo=phase==='report'?1:.12;
    this.u.uOpen.value=phase==='running'?1:0;
  }
  /** 0 to 1 through the business day, and how many are really waiting. */
  progress(p,waiting){this.dayTo=.12+p*.72;this.waiting=waiting;}
  /** Shows what is left to sell: the jugs, the ice and the lemon crates. */
  pantry(stock){
    const v=levels(stock),key=this.key+JSON.stringify(v);if(key===this.held||!this.stand)return;
    if(this.goods){this.scene.remove(this.goods);this.goods.geometry.dispose();}
    const more=this.held&&v.lemons+v.ice+v.jugs[0]+v.jugs[1]>this.had;this.had=v.lemons+v.ice+v.jugs[0]+v.jugs[1];this.held=key;
    this.goods=this.mesh(geometry(buildGoods(this.upgrades,this.info.side,v)));this.goods.position.copy(this.stand.position);this.goods.rotation.y=this.info.face;this.scene.add(this.goods);if(more)this.fresh=1;
  }
  /** How the day went, for the crew: 1 is good, -1 is a loss. */
  close(mood){
    this.mood=mood;if(mood>=0||this.gloom)return;
    const B=new Build();B.part(()=>{for(const [x,y,z,r] of [[0,0,0,.62],[-.55,-.1,.05,.45],[.6,-.08,0,.5],[.2,.22,-.1,.45]])B.ball(x,y,z,r,r*.72,r*.8,'#7d8496',0,{n:12,m:8});},1);
    for(let i=0;i<9;i++)B.box(-.7+i*.18,-.75-(i*7%4)*.3,(i%3-1)*.2,.035,.26,.035,'#7fc4f2',0,{id:0});
    this.gloom=this.mesh(geometry(B.arrays()));this.gloomAt=0;this.gloom.scale.setScalar(.01);this.scene.add(this.gloom);
  }
  /** After a loss, a small cloud follows the seller about. */
  shade(dt){
    const v=this.crew[0]?.mesh.position,on=this.mood<0&&v;this.gloomAt=clamp(this.gloomAt+(on?dt*2:-dt*4),0,1);
    if(this.gloomAt<=0&&!on){this.scene.remove(this.gloom);this.gloom.geometry.dispose();this.gloom=null;return;}
    this.gloom.scale.setScalar(.01+this.gloomAt*.95);if(v)this.gloom.position.set(v.x+Math.sin(this.time*1.3)*.1,v.y+3.25+Math.sin(this.time*2)*.06,v.z+.1);this.gloom.rotation.y=.8;
  }
  /** Keep the stand in the part of the street that a box over it leaves free. Give that part's middle, as shares from the top and the left. */
  clearOf(down,across){this.sinkTo=down?clamp(.5-down,-.1,.45):0;this.slideTo=across?clamp(across-.5,-.4,.4):0;}
  /** Where money changes hands, on the page. */
  till(){const p=this.people.find(p=>p.state==='served')||this.people.find(p=>p.state==='queue'),at=p?p.mesh.position:this.till3??=new Vector3(...this.place3([0,.6],1)),[x,y]=this.onPage(at.x,at.y+(p?1:0),at.z),b=this.holder.getBoundingClientRect();return[b.left+clamp(x,10,this.w-10),b.top+clamp(y,40,this.h-30)];}
  get upright(){return this.w<this.h*1.15?0:1;}
  /** The camera's own distance: close when it is calm, further back as the queue grows. */
  distance(){const i=this.upright;if(this.peek&&this.phase!=='running')return CLOSE.peek[i];const near=CLOSE[this.phase]?.[i]||1.3;return this.phase==='running'?mix(near,FAR[i],clamp(((this.waiting||0)-1)/6,0,1)):near;}
  place3([x,z],y=0){const a=this.info.face,c=Math.cos(a),s=Math.sin(a);return[x*c+z*s,this.info.y+y,-x*s+z*c];}
  figure(key,look){
    let g=this.shapes.get(key);if(!g){g=geometry(buildPerson(look));this.shapes.set(key,g);}
    const bones=Array.from({length:11},()=>new Matrix4()),mat=new ShaderMaterial({defines:{RIG:1},uniforms:{...this.u,uB:{value:bones},uFade:{value:1}},vertexShader:WORLD_VERT,fragmentShader:WORLD_FRAG,side:DoubleSide,blending:NoBlending});
    const mesh=this.mesh(g,mat);mesh.scale.setScalar(1.16);this.scene.add(mesh);return{mesh,bones,kid:!!look.child,look,t:Math.random()*6,walk:0,hold:0,sip:0,hop:0,wave:0,down:0,sway:0};
  }
  pose(p,o){pose(p.kid,o).forEach((m,i)=>p.bones[i].set(m[0],m[1],m[2],m[3],m[4],m[5],m[6],m[7],m[8],m[9],m[10],m[11],0,0,0,1));}

  // ---- Customers ----
  /** How far along a path you must go to be off the screen. */
  edge(path){
    let gone=0;const v=new Vector3(),w=Math.max(1,this.near/FAR[this.upright]);   // as if the camera were far back, because it may be soon
    for(let d=4;d<24;d+=.5){const [x,z]=this.along(path,d);v.set(x,.9,z).project(this.cam);if(Math.abs(v.x)>1.1*w||Math.abs(v.y)>(1.2+2/(this.cam.top||6))*w){gone=d;break;}}
    return gone||24;
  }
  along(path,d){for(let i=1;i<path.length;i++){const [a,b]=[path[i-1],path[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d<=l||i===path.length-1){const t=d/l;return[mix(a[0],b[0],t),mix(a[1],b[1],t)];}d-=l;}}
  /** Points from the stand's front to off the screen, moved sideways so people don't walk in single file. */
  route(path,off){
    const far=this.edge(path),out=[];let d=0;const sx=Math.sin(this.info.face)*off,sz=Math.cos(this.info.face)*off;
    out.push(path[0]);for(let i=1;i<path.length;i++){const l=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]);if(d+l>=far){out.push(this.along(path,far));break;}d+=l;out.push(path[i]);}
    return out.map(([x,z])=>[x+sx,z+sz]);
  }
  slot(i){const s=this.spots;return this.place3([s.buyer[0]+s.step[0]*i,s.buyer[1]+s.step[1]*i]);}
  /** `regular` is 0 to 2 for a face you know, who comes back every day. */
  spawn({type,reaction,say,index,rain,regular,vip}){
    if(!this.info||this.people.length>=14)return;
    const queue=this.people.filter(p=>p.state==='queue'),buys=type==='sold'&&queue.length<6,leaves=type==='queue'||type==='stockout';
    // Whoever has been away the longest comes next, so nobody meets their own twin.
    const free=this.crowd.map((_,i)=>i).filter(i=>!this.people.some(p=>p.who===i)&&!this.met.includes(i)&&i>2),look=free[(index*7+3)%free.length]??index%this.crowd.length;const known=regular!==undefined&&!this.people.some(p=>p.who===regular)?regular:-1;
    if(known<0)this.met.push(look);if(this.met.length>Math.max(3,this.crowd.length-16))this.met.shift();const who=vip||(known<0?look:known),p=vip?this.figure(vip,LOOKS[vip]):this.figure(this.place+':'+who,this.crowd[who]);p.who=who;p.mood=0;
    const flip=index%2,lane=buys?.15:this.info.out*(.35+(index%4)*.3),into=this.route(this.info.paths[flip],lane),away=this.route(this.info.paths[1-flip],this.info.out*(.4+(index%3)*.35));
    Object.assign(p,{state:'walk',buys,leaves,say:type==='sold'&&!buys?'':say,happy:reaction==='happy',shade:!!rain,away:away.slice(1),age:0});
    const start=into[into.length-1];p.mesh.position.set(start[0],this.info.y,start[1]);
    p.go=into.slice(1,-1).reverse();if(!buys&&!leaves)p.go.push(...p.away);
    if(buys)p.state='queue';
    if(leaves)p.go.push([this.slot(Math.min(3,queue.length+1))].map(s=>[s[0]+Math.sin(this.info.face)*.4,s[2]+Math.cos(this.info.face)*.4])[0]);
    let len=0,[x,z]=start;for(const g of p.go){len+=Math.hypot(g[0]-x,g[1]-z);[x,z]=g;}
    p.speed=buys||leaves?clamp((len+5)/1.7,4,7):clamp(len/3.6,3.2,6.2);this.people.push(p);
  }
  leave(p){p.state='walk';p.go=[...p.away];p.speed=clamp(p.speed,3.6,5.2);p.done=true;}
  drop(p){this.scene.remove(p.mesh);p.mesh.material.dispose();p.bubble?.remove();}
  clear(){for(const p of this.people)this.drop(p);this.people=[];}
  bubble(p,text,mood){const b=document.createElement('span');b.className='reaction-bubble '+(mood||'');b.textContent=text;this.bubbles.append(b);p.bubble=b;p.bubbleFor=1.5;}
  /** Everyone at the stand reacts to a real sale. */
  sale(){for(const c of this.crew)c.busy=.75;}
  walk(p,dt){
    const m=p.mesh.position,goal=p.go[0];p.age+=dt;let moving=false;
    if(goal){const dx=goal[0]-m.x,dz=goal[1]-m.z,d=Math.hypot(dx,dz),step=p.speed*dt;
      if(d<=step){m.x=goal[0];m.z=goal[1];p.go.shift();}else{m.x+=dx/d*step;m.z+=dz/d*step;}
      if(d>.02){moving=true;this.face(p,Math.atan2(dx,dz),dt);}}
    p.walk+=((moving?1:0)-p.walk)*Math.min(1,dt*12);p.t+=dt*(moving?p.speed*2.6:2);return moving;
  }
  face(p,a,dt){let d=(a-p.mesh.rotation.y)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;p.mesh.rotation.y+=d*Math.min(1,dt*14);}
  customers(dt){
    const line=this.people.filter(p=>p.state==='queue'),counter=this.info.face+Math.PI;let i=0;
    for(const p of line){
      const s=this.slot(i),m=p.mesh.position;
      if(!p.go.length&&Math.hypot(s[0]-m.x,s[2]-m.z)>.03)p.go=[[s[0],s[2]]];else if(p.go.length&&p.near)p.go=[[s[0],s[2]]];
      const near=Math.hypot(s[0]-m.x,s[2]-m.z)<.05;p.near=p.near||p.go.length<=1&&Math.hypot(s[0]-m.x,s[2]-m.z)<3;
      if(!this.walk(p,dt)||near)this.face(p,i?counter+this.info.side*.6:counter,dt);
      if(i===0&&near){p.wait=(p.wait||0)+dt;const crowdWanted=Math.min(4,this.waiting||0);
        if(p.wait>.28&&(line.length>crowdWanted||p.wait>.9)){p.state='served';p.wait=0;p.cup=true;for(const c of this.crew)if(c.role==='vendor')c.busy=.8;}}
      i++;
    }
    for(const p of [...this.people]){
      if(p.state==='served'){p.wait+=dt;this.walk(p,dt);p.hold=Math.min(1,p.hold+dt*7);this.face(p,p.wait>.3?this.info.face+.3:counter,dt);if(p.wait>.3&&!p.bubble&&p.say){this.bubble(p,p.say,p.happy?'happy':'');if(p.happy)p.hopFor=.5;}if(p.wait>.3)p.mood=p.happy?1:0;if(p.wait>.62){this.leave(p);}}
      else if(p.state==='walk'){
        const moving=this.walk(p,dt);
        if(!moving&&!p.go.length){if(p.leaves&&!p.done){p.wait=(p.wait||0)+dt;p.down=Math.min(1,p.down+dt*6);p.sway=Math.sin(p.age*16);this.face(p,counter,dt);p.mood=-1;if(!p.bubble&&p.say)this.bubble(p,p.say,'unhappy');if(p.wait>.75){p.sway=0;this.leave(p);}}else{this.people.splice(this.people.indexOf(p),1);this.drop(p);continue;}}
        if(p.cup){p.hold=1;const s=p.age%2.2;p.sip+=((s>1.1?1:0)-p.sip)*Math.min(1,dt*9);}
      }
      if(p.state==='walk'&&!p.buys&&!p.leaves&&p.say&&!p.bubble&&Math.hypot(p.mesh.position.x,p.mesh.position.z)<3.6){p.mood=-1;this.bubble(p,p.say,'');}
      if(p.hopFor>0){p.hopFor-=dt;p.hop=Math.abs(Math.sin(p.hopFor*12.5));}else p.hop=0;
      this.pose(p,{t:p.t,walk:p.walk,hold:p.hold,sip:p.sip,cup:p.cup,hop:p.hop,down:p.down,sway:p.sway,shade:p.shade,mood:p.mood});
      if(p.bubble){p.bubbleFor-=dt;if(p.bubbleFor<=0){p.bubble.remove();p.bubble=null;p.say='';}}
    }
  }
  staff(dt){
    for(const c of this.crew){
      c.busy=Math.max(0,c.busy-dt);c.t+=dt;
      if(c.arrive>0){c.arrive=Math.max(0,c.arrive-dt*.55);const a=1-c.arrive,k=Math.min(1,a*4);c.mesh.scale.setScalar(1.16*Math.max(.01,k*(1+Math.sin(k*Math.PI)*.18)));this.pose(c,{t:c.t*4,wave:1,hop:Math.abs(Math.sin(a*14))*(1-a),jug:c.role==='helper',mood:1});this.face(c,c.home,dt);continue;}const b=c.busy>0?1:0,ease=(k,v)=>{c[k]+=(v-c[k])*Math.min(1,dt*12);};
      if(c.role==='mascot'){ease('wave',1);ease('hop',b||this.mood>0?Math.abs(Math.sin(c.t*10)):0);c.sway=Math.sin(c.t*3.2);this.pose(c,{t:c.t*2.6,wave:c.wave,hop:c.hop,sway:c.sway,mood:1});continue;}
      if(this.mood){                                                       // closing time: a cheer, or a long face
        const up=this.mood>0;ease('hold',0);ease('wave',up?1:0);ease('low',up?0:1);
        this.pose(c,{t:c.t*(up?4:1),hold:0,wave:c.wave,hop:up?Math.abs(Math.sin(c.t*7+c.mesh.position.x)):0,down:c.low,breath:Math.sin(c.t*2),sway:up?0:Math.sin(c.t*1.1)*.5,jug:c.role==='helper',mood:this.mood});this.face(c,c.home,dt);continue;}
      const vend=c.role==='vendor',hello=vend&&this.phase!=='running'&&c.t%9>7.2?1:0;ease('hold',c.role==='crier'?.95+Math.sin(c.t*5)*.06:b&&c.role!=='helper'?1:0);ease('wave',hello);
      this.pose(c,{t:hello?c.t*4:0,hold:c.hold,cup:vend&&c.hold>.3,wave:c.wave,hop:0,breath:Math.sin(c.t*3),sway:Math.sin(c.t*1.4)*.35+(c.role==='helper'?b*Math.sin(c.t*22)*.8:0),jug:c.role==='helper',mood:b||hello?1:0});
      const front=vend&&b?this.info.face-this.info.side*.5:c.home;this.face(c,front,dt);
    }
  }
  traffic(dt){
    for(const c of this.cars){
      c.at-=dt;if(c.at<=0&&!c.live&&!this.calm){c.live=true;c.d=0;}
      if(!c.live){c.mesh.visible=false;continue;}
      const dx=c.to[0]-c.from[0],dz=c.to[1]-c.from[1],l=Math.hypot(dx,dz);
      if(c.train){const stop=36,gap=Math.abs(stop-c.d);if(!c.waited&&gap<.15){c.rest=(c.rest||0)+dt;if(c.rest>5){c.waited=true;}else{c.mesh.position.set(c.from[0]+c.d,c.y,c.from[1]);continue;}}c.d+=dt*clamp(gap*1.4,.6,10);}
      else c.d+=dt*c.speed;
      if(c.d>=l){c.live=c.waited=false;c.rest=0;c.at=c.every;c.mesh.visible=false;continue;}
      c.mesh.visible=true;c.mesh.position.set(c.from[0]+dx*c.d/l,c.y||.02,c.from[1]+dz*c.d/l);c.mesh.rotation.y=c.train?0:Math.atan2(dx,dz);
    }
  }

  // ---- Camera ----
  touch(){
    const at=new Map(),el=this.canvas;let gap=0,tap=0,down=0;el.style.touchAction='none';
    el.addEventListener('pointerdown',e=>{at.set(e.pointerId,[e.clientX,e.clientY]);try{el.setPointerCapture(e.pointerId);}catch{}gap=0;const n=performance.now();if(at.size===1){if(n-tap<300)this.want={turn:0,tip:0,zoom:1};tap=n;down=n;}});
    el.addEventListener('pointermove',e=>{const was=at.get(e.pointerId);if(!was)return;const now=[e.clientX,e.clientY];at.set(e.pointerId,now);
      if(Math.hypot(now[0]-was[0],now[1]-was[1])>3)tap=0;
      if(at.size===1){this.want.turn=clamp(this.want.turn-(now[0]-was[0])*.005,-.62,.62);this.want.tip=clamp(this.want.tip+(now[1]-was[1])*.004,-.1,.42);}
      else{const [a,b]=[...at.values()],g=Math.hypot(a[0]-b[0],a[1]-b[1]);if(gap)this.want.zoom=clamp(this.want.zoom*g/gap,.62,2.2);gap=g;}});
    const up=e=>{at.delete(e.pointerId);gap=0;if(e.type==='pointerup'&&tap&&performance.now()-down<250){const b=el.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;if(this.life.birds.some(q=>{const [a,c]=this.onPage(q.at[0],this.info.y+.2,q.at[1]);return!q.fly&&q.wait<=0&&Math.hypot(a-x,c-y)<44;})&&this.life.scare())this.heard?.('flutter');}};for(const t of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(t,up);
    el.addEventListener('wheel',e=>{e.preventDefault();this.want.zoom=clamp(this.want.zoom*Math.exp(-e.deltaY*.0015),.62,2.2);},{passive:false});
  }
  resize(){
    const w=this.holder.clientWidth,h=this.holder.clientHeight;if(!w||!h){this.shown=false;return;}this.shown=true;
    const dpr=Math.min(window.devicePixelRatio||1,3),unit=Math.max(w/WIDE,h/(h>w*.95?14:TALL));
    const k=Math.max(1,Math.round(unit*dpr/ART))+this.coarse,W=Math.max(2,Math.ceil(w*dpr/k)),H=Math.max(2,Math.ceil(h*dpr/k));
    this.unit=unit*dpr/k;this.w=w;this.h=h;
    if(this.main.width!==W||this.main.height!==H){this.gl.setSize(W,H,false);this.main.setSize(W,H);}
    this.canvas.style.width=W*k/dpr+'px';this.canvas.style.height=H*k/dpr+'px';if(this.town)this.frame(performance.now(),true);
  }
  aim(cam,W,H,unit,zoom,turn,tip,right,up){
    const az=Math.PI/4+turn,el=Math.PI/6+tip,look=new Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));
    const r=new Vector3().crossVectors(UP,look).normalize(),u=new Vector3().crossVectors(look,r);
    const c=new Vector3(0,.8,0).addScaledVector(r,right).addScaledVector(u,up);
    cam.right=W/unit/2/zoom;cam.left=-cam.right;cam.top=H/unit/2/zoom;cam.bottom=-cam.top;cam.position.copy(c).addScaledVector(look,70);cam.lookAt(c);cam.updateProjectionMatrix();cam.updateMatrixWorld();
    this.u.uLook.value.copy(look);this.u.uPx.value=unit*zoom;this.line.uniforms.uUnit.value=unit;return c;
  }
  light(day,sky){
    const e=clamp((day-.45)/.5,0,1),u=this.u,dark=e*e;
    const sun=u.uSun.value.set(mix(-.42,-.72,e),mix(.8,.5,e),mix(.44,.42,e)).normalize();
    const lit=mix3([1.05,1.03,.97],[1.13,.84,.62],e),shade=mix3([.63,.67,.86],[.5,.46,.74],e),grey=sky.rain*.12+(1-sky.sunny)*.06;
    if(sky.heat){lit[0]+=.05*sky.heat;lit[2]-=.09*sky.heat;}
    const dull=1-grey,base=mix(.92,1,sky.sunny);u.uLit.value.set(lit[0]*base,lit[1]*base,lit[2]*base);
    const lift=(1-sky.sunny)*.2;u.uShade.value.set((shade[0]+lift)*dull,(shade[1]+lift)*dull,(shade[2]+lift*.6)*dull);
    u.uSunny.value=sky.sunny;u.uWet.value=sky.rain;u.uCloud.value=sky.cloud*.8;u.uDusk.value=dark*.95;
    const c=this.focus;this.sunCam.position.copy(c).addScaledVector(sun,45);this.sunCam.lookAt(c);this.sunCam.updateMatrixWorld();
    u.uSunM.value.multiplyMatrices(this.sunCam.projectionMatrix,this.sunCam.matrixWorldInverse);
  }
  draw(cam,rt,out){
    const g=this.gl,u=this.u,l=this.line.uniforms;
    u.uShadow.value=this.blank.texture;u.uShadowPass.value=1;g.setRenderTarget(this.shadow);g.render(this.scene,this.sunCam);
    u.uShadow.value=this.shadow.depthTexture;u.uShadowPass.value=0;g.setRenderTarget(rt);g.render(this.scene,cam);
    l.uC.value=rt.texture;l.uD.value=rt.depthTexture;l.uSize.value.set(rt.width,rt.height);g.setRenderTarget(out);g.render(this.screen,cam);g.setRenderTarget(null);
  }
  /** A close-up of the stand for the Upgrades panel, drawn into any small canvas. `extra` is an upgrade to try on. */
  portrait(canvas,extra){
    if(!this.info)return;const real=this.stand,wide=['tables','gelato','bike'].includes(extra);   // these stand further out
   
    if(extra){this.stand=this.mesh(geometry(buildStand([...this.upgrades,...(wide?['shop']:[]),extra],this.info.side,{lemons:30})));this.stand.position.copy(real.position);this.stand.rotation.y=real.rotation.y;this.scene.add(this.stand);real.visible=false;if(this.goods)this.goods.visible=false;}
    const W=canvas.width,H=canvas.height;
    this.small??=target(W,H);this.smallOut??=new WebGLRenderTarget(W,H,{minFilter:NearestFilter,magFilter:NearestFilter,depthBuffer:false});
    const hidden=this.people.map(p=>p.mesh);hidden.forEach(m=>{m.visible=false;});this.staff(0);const l=this.line.uniforms,was=[l.uWipe.value,l.uRain.value,l.uHeat.value];l.uWipe.value=1;l.uRain.value=l.uHeat.value=0;
    const cam=this.closeup??=new OrthographicCamera(-1,1,1,-1,NEAR,NEAR+RANGE);this.focus=this.aim(cam,W,H,W/(wide?13:8.2),1,0,0,extra==='bike'?1.4:.1,extra==='bike'?-.3:1.15);this.light(.12,SKY.Sunny);this.stand.scale.setScalar(1);this.draw(cam,this.small,this.smallOut);
    const raw=new Uint8Array(W*H*4);this.gl.readRenderTargetPixels(this.smallOut,0,0,W,H,raw);const c=canvas.getContext('2d'),im=c.createImageData(W,H);for(let y=0;y<H;y++)im.data.set(raw.subarray((H-1-y)*W*4,(H-y)*W*4),y*W*4);c.putImageData(im,0,0);
    if(extra){this.scene.remove(this.stand);this.stand.geometry.dispose();this.stand=real;real.visible=true;if(this.goods)this.goods.visible=true;}
    [l.uWipe.value,l.uRain.value,l.uHeat.value]=was;hidden.forEach(m=>{m.visible=true;});
  }
  /** Where a spot in the street is on the page, in pixels from the stage's corner. */
  onPage(x,y,z){const v=(this.v??=new Vector3()).set(x,y,z).project(this.cam);return[(v.x*.5+.5)*this.w,(.5-v.y*.5)*this.h];}
  frame(now,force){
    if(!this.town||!this.shown||document.hidden||this.gl.getContext().isContextLost()){this.last=now;return;}
    // Nothing much happens between days, so save the battery then.
    const gap=now-this.last;if(!force&&this.phase!=='running'&&gap<30)return;
    const dt=force?0:Math.min(.1,Math.max(0,gap)/1000);this.last=now;
    if(this.phase==='running'&&!force&&gap<400){this.slow=mix(this.slow||16,gap,.04);if(this.slow>27&&this.coarse<2&&(this.ran=(this.ran||0)+1)>90){this.coarse++;this.ran=0;this.slow=16;this.resize();}}
    this.time+=dt;this.u.uTime.value=this.calm?0:this.time%1000;
    const k=Math.min(1,dt*(this.calm?60:7));for(const n of ['turn','tip','zoom'])this[n]+=(this.want[n]-this[n])*k;
    this.day+=(this.dayTo-this.day)*Math.min(1,dt*(this.phase==='running'?6:2.4));for(const n of Object.keys(this.sky))this.sky[n]+=(this.skyTo[n]-this.sky[n])*Math.min(1,dt*3);
    this.wipe=Math.min(1,this.wipe+dt*1.6);if(this.gloom)this.shade(dt);
    this.near+=(this.distance()-this.near)*Math.min(1,dt*(this.calm?60:this.phase==='running'?1.5:2.6));for(const n of ['sink','slide'])this[n]+=(this[n+'To']-this[n])*Math.min(1,dt*(this.calm?60:4));
    const [r,u]=this.info.view,z=this.zoom*this.near,wide=clamp(this.w/this.h/1.77,.62,1);this.focus=this.aim(this.cam,this.main.width,this.main.height,this.unit,z,this.turn,this.tip,r*wide/z*(1-Math.min(1,Math.abs(this.slide)*8))-this.slide*this.main.width/this.unit/z,u/z*(1-Math.min(1,this.sink*5))-this.sink*this.main.height/this.unit/z);
    this.light(this.day,this.sky);
    const go=dt*this.speed;if(this.wheel&&!this.calm)this.wheel.rotation.z-=go*this.info.spin.speed;this.traffic(go);this.life.step(dt*(this.speed?1:0),go);this.customers(go);this.staff(go);
    this.pop=Math.max(0,(this.pop||0)-dt*2);this.stand.scale.set(1+Math.sin(this.pop*9)*.05*this.pop,1+Math.sin(this.pop*9+2)*.12*this.pop,1+Math.sin(this.pop*9)*.05*this.pop);
    // The van drives in: from the side the cab points away from, slowing down to park.
    if(this.drive>0){
      this.drive=Math.max(0,this.drive-dt*.62);const far=this.drive**2*15*this.info.side,at=this.place3([far,0]),shake=Math.sin(this.time*38)*.018*this.drive;this.stand.position.set(at[0],this.info.y+shake,at[2]);
      for(const c of this.crew){c.mesh.visible=!this.drive;if(!this.drive)c.arrive=1;}if(this.goods)this.goods.visible=!this.drive;
    }
    this.fresh=Math.max(0,(this.fresh||0)-dt*2.4);if(this.goods){const f=1+Math.sin(this.fresh*Math.PI)*.12;this.goods.scale.set(this.stand.scale.x,this.stand.scale.y*f,this.stand.scale.z);}
    const l=this.line.uniforms;l.uRain.value=this.calm?0:this.sky.rain;l.uHeat.value=this.calm?0:this.sky.heat;l.uWipe.value=this.wipe;
    this.draw(this.cam,this.main,null);
    for(const p of this.people)if(p.bubble){const m=p.mesh.position,[x,y]=this.onPage(m.x,m.y+(p.kid?1.6:1.9),m.z);p.bubble.style.transform=`translate(${Math.round(clamp(x,36,this.w-36))}px,${Math.round(Math.max(24,y))}px) translate(-50%,-100%)`;}
    const [cx,cy]=this.onPage(0,this.owned?4.5:3.2,0);this.holder.style.setProperty('--coin-x',Math.round(cx)+'px');this.holder.style.setProperty('--coin-y',Math.round(Math.max(34,cy))+'px');
  }
}
export function makeStage(holder,bubbles){try{return new Stage(holder,bubbles);}catch{return null;}}
