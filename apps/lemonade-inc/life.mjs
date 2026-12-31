/* Life in the street that has nothing to do with sales: birds, a dog, drifting leaves, a parade on event days and the rival's cart. stage.mjs runs it. */
import {Build,K,mul,move,turnX,turnZ} from './build.mjs';
import {LOOKS} from './people.mjs';
const mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
// Clear ground beside the path, where the rival can set up without standing in a planter or in a queue.
export const RIVAL={suburbs:[1.7,5],park:[5.5,.9],beach:[5.5,.5],station:[5.5,1],downtown:[1.1,5.1],mall:[5.5,1.2],fair:[5.7,.9],shop:[6.6,1.7]};
/** A pigeon, or a gull at the beach. `up` is 0 on the ground, 1 and -1 for the two halves of a wing beat. */
export function buildBird(gull,up=0){
  const B=new Build(),a=gull?'#f7f7f2':'#8d97a8',b=gull?'#aeb8c4':'#6c7689',n=gull?'#f7f7f2':'#5b8a86';
  B.part(()=>{B.ball(0,.17,0,.1,.1,.17,a,0,{n:8,m:6});B.ball(0,.3,.13,.065,.075,.07,n,0,{n:7,m:5});B.box(0,.14,-.2,.1,.03,.14,b);},1);B.box(0,.27,.21,.03,.03,.07,'#f59a23',0,{id:0});
  if(!up)B.part(()=>{for(const q of [-1,1])B.ball(q*.085,.19,-.03,.03,.075,.15,b,0,{n:6,m:5});B.box(-.04,0,.02,.02,.09,.02,'#d8643c');B.box(.04,0,.02,.02,.09,.02,'#d8643c');},2);
  else B.part(()=>{for(const q of [-1,1])B.face([[q*.06,.22,.1],[q*.42,.22+up*.24,.0],[q*.42,.22+up*.24,-.1],[q*.06,.22,-.12]],b);},2);
  return B.arrays();
}
/** A brown dog, in one of two halves of a trot. */
export function buildDog(k){
  const B=new Build(),c='#c98a4a',d='#8a5230';
  B.part(()=>{B.ball(0,.42,0,.17,.17,.36,c,0,{n:10,m:7});B.ball(0,.47,.22,.15,.16,.16,'#fff1dc',0,{n:9,m:6});},1);
  B.part(()=>{B.ball(0,.72,.4,.17,.16,.17,c,0,{n:10,m:7});B.ball(0,.67,.56,.085,.075,.11,'#fff1dc',0,{n:8,m:5});B.ball(0,.71,.66,.035,.03,.03,'#2b2029');for(const q of [-1,1]){B.ball(q*.16,.72,.36,.05,.13,.08,d,0,{n:7,m:5});B.ball(q*.075,.77,.54,.025,.035,.02,'#2b2029');}},2);
  B.part(()=>{for(const [x,z,s] of [[-.09,.22,1],[.09,.22,-1],[-.09,-.22,-1],[.09,-.22,1]])B.with(mul(move(x,.36,z),turnX(s*k*.55)),()=>B.box(0,-.36,0,.08,.36,.08,c));},3);
  B.with(mul(move(0,.5,-.32),turnX(-.7)),()=>B.with(turnZ(k*.5),()=>B.box(0,0,0,.05,.32,.05,d)));B.box(0,.56,.27,.26,.05,.2,'#e8483c');
  return B.arrays();
}
/** The rival: a small red cart that sells something suspiciously green. */
export function buildRival(){
  const B=new Build();B.box(0,.3,0,1.05,.62,.7,'#d8372c',K.WOOD);B.box(0,.92,0,1.2,.1,.84,'#fff4d6');for(const x of [-.34,.34])B.with(mul(move(x,.26,.3),turnX(Math.PI/2)),()=>B.tube(0,0,0,.26,.26,.1,'#33262a',0,{n:14}));
  for(const x of [-.3,.02])B.part(()=>{B.tube(x,1.02,.08,.1,.12,.27,'#7fd05a',0,{n:9});B.tube(x,1.29,.08,.13,.11,.04,'#eaf8ff',0,{n:9});});B.box(.36,1.02,.1,.3,.24,.05,'#2c3a33');B.box(.36,1.1,.13,.2,.05,.02,'#ffe37a',0,{id:0});
  B.tube(-.42,1,-.24,.035,.035,1.2,'#8a4a26',0,{n:6});B.tube(-.42,2.05,-.24,.86,.05,.42,'#2f9a6c',0,{n:16,cols:['#d8372c','#d8372c','#fff4d6','#fff4d6'],scallop:.1});
  return B.arrays();
}
/** The app's courier on a moped, facing +z. */
export function buildMoped(B=new Build()){
  const T='#19a58c',D='#33262a';for(const z of [-.55,.6])B.with(mul(move(.05,.26,z),turnZ(Math.PI/2)),()=>{B.tube(0,0,0,.26,.26,.1,D,0,{n:16,lid:D});B.tube(0,-.02,0,.12,.12,.14,'#dfe6ea',0,{n:10,lid:'#dfe6ea'});});
  B.box(0,.3,-.38,.3,.36,.66,T);B.box(0,.26,.1,.3,.1,.5,T);B.box(0,.3,.42,.34,.66,.1,T);B.box(0,.66,-.34,.28,.09,.6,D);B.box(0,.98,.44,.6,.06,.07,D);B.ball(0,.86,.52,.09,.09,.05,'#fff7d0',K.LAMP,{n:9,m:6});
  B.box(0,.78,-.72,.58,.54,.5,'#ffd02e');B.ball(0,1.06,-.98,.15,.11,.03,'#fff7d0',0,{n:10,m:5});
  B.part(()=>{B.box(0,.74,-.22,.38,.56,.3,'#2f3d57');for(const q of [-1,1]){B.box(q*.13,.6,.06,.15,.16,.46,'#33323a');B.box(q*.13,.34,.24,.15,.32,.16,'#33323a');B.box(q*.24,.98,.12,.12,.13,.52,'#2f3d57');}},3);
  B.part(()=>{B.ball(0,1.5,-.18,.24,.24,.24,'#e39a63',0,{n:12,m:8});B.ball(0,1.56,-.2,.29,.25,.29,T,0,{n:14,m:7,to:.55});B.box(0,1.56,.08,.36,.07,.1,'#fff4d6');},4);
  return B.arrays();
}
/** One of your own branches: a yellow cart, then with a lemon sign, then with a side counter and bunting. */
export function buildBranch(level=1){
  const B=new Build(),wide=level>2;B.box(0,.3,0,1.05,.62,.7,'#ffc928',K.WOOD);B.box(0,.92,0,1.2,.1,.84,'#fff4d6');B.ball(0,.62,.36,.22,.15,.04,'#fff7d0',0,{n:12,m:6});B.ball(0,.62,.385,.15,.1,.04,'#ffb400',0,{n:10,m:6});
  for(const x of [-.4,.4])B.with(mul(move(x,.26,.3),turnX(Math.PI/2)),()=>B.tube(0,0,0,.26,.26,.1,'#33262a',0,{n:14}));
  for(const x of [-.3,.02])B.part(()=>{B.tube(x,1.02,.08,.1,.12,.27,'#ffdf3c',0,{n:9});B.tube(x,1.29,.08,.13,.11,.04,'#eaf8ff',0,{n:9});});
  B.tube(-.42,1,-.24,.035,.035,1.2,'#8a4a26',0,{n:6});B.tube(-.42,2.05,-.24,.86,.05,.42,'#2a62c4',0,{n:16,cols:['#2a62c4','#2a62c4','#ffd02e','#ffd02e'],scallop:.1});
  if(level>1){B.box(.5,1,-.2,.06,.95,.06,'#8a4a26');B.box(.5,1.7,-.14,.62,.5,.07,'#2c8666');B.part(()=>{B.ball(.5,1.95,-.09,.2,.15,.05,'#ffd42e',0,{n:12,m:7});},0);}
  if(wide){B.box(1.02,.02,.02,.86,.86,.6,'#2c8a80',K.SIDING);B.box(1.02,.88,.02,.96,.08,.7,'#fff0c8');for(let i=0;i<3;i++)B.ball(.8+i*.22,1.03,.1,.12,.1,.1,'#ffd42e',0,{n:7,m:5});for(let i=0;i<6;i++)B.face([[-.55+i*.34,.9,.44],[-.55+i*.34+.28,.9,.44],[-.55+i*.34+.14,.7,.45]],['#e8483c','#fff4d6','#2f86e0'][i%3],0,{id:0});}
  return B.arrays();
}
const LEAF=['#e8a03a','#d8643c','#9acb3c'];
export class Life{
  constructor(stage,geometry){this.s=stage;this.shape=new Map();this.make=geometry;this.birds=[];this.leaves=[];this.band=[];}
  put(key,build){let g=this.shape.get(key);if(!g){g=this.make(build());this.shape.set(key,g);}const m=this.s.mesh(g);this.s.scene.add(m);return m;}
  /** A new place, or a new day there. */
  move(place,rival,branch=0){
    const s=this.s;this.end();this.place=place;this.kind=place==='beach';
    const spots=[[-2.3,1.9],[-2.9,2.2],[2.6,2],[-1.9,2.5]];
    this.birds=spots.map(([x,z],i)=>{const [a,,b]=s.place3([x*(s.info.side||1),z+(i%2)*.2]),b0={at:[a,b],on:this.put('b0'+this.kind,()=>buildBird(this.kind)),up:this.put('b1'+this.kind,()=>buildBird(this.kind,1)),dn:this.put('b2'+this.kind,()=>buildBird(this.kind,-1)),t:i*1.7,fly:0,a:i*2.1,wait:0};b0.up.visible=b0.dn.visible=false;return b0;});
    if(place!=='beach'&&!s.calm)this.leaves=LEAF.concat(LEAF).map((c,i)=>{const m=this.put('leaf'+c,()=>{const B=new Build();B.face([[0,0,.13],[.07,0,0],[0,0,-.11],[-.07,0,0]],c,0,{id:0});return B.arrays();});return{m,x:i*4-10,z:i*2.7%9-5,t:i*3};});
    this.dog=[this.put('d1',()=>buildDog(1)),this.put('d2',()=>buildDog(-1))];for(const m of this.dog)m.visible=false;this.dogAt=6;
    if((branch||rival)&&RIVAL[place]){const [x,z]=RIVAL[place];this.cart=branch?this.put('branch'+branch,()=>buildBranch(branch)):this.put('rival',buildRival);this.cart.position.set(x,s.info.y,z);this.cart.rotation.y=s.info.face;
      const a=s.info.face,p=this.seller=branch?s.figure('manager',LOOKS.manager):s.figure('rival',LOOKS.rival);p.mesh.position.set(x-Math.sin(a)*.75,s.info.y,z-Math.cos(a)*.75);p.mesh.rotation.y=a+.1;}
  }
  end(){
    const s=this.s,off=m=>m&&s.scene.remove(m);off(this.ride?.m);this.ride=null;for(const b of this.birds)for(const m of [b.on,b.up,b.dn])off(m);for(const l of this.leaves)off(l.m);for(const m of this.dog||[])off(m);off(this.cart);if(this.seller){off(this.seller.mesh);this.seller.mesh.material.dispose();}this.stop();
    this.birds=[];this.leaves=[];this.dog=this.cart=this.seller=null;
  }
  stop(){for(const p of this.band){this.s.scene.remove(p.mesh);p.mesh.material.dispose();}this.band=[];}
  /** The birds take off. */
  scare(){let any=false;for(const b of this.birds)if(!b.fly&&!this.s.calm){b.fly=.01;b.a=Math.random()*6.3;any=true;}return any;}
  /** The app's courier rides off with an order. */
  courier(){
    const s=this.s;if(s.calm||this.ride)return;const off=s.info.out*1.1,m=this.put('moped',buildMoped),go=s.route(s.info.paths[0],off).reverse().concat(s.route(s.info.paths[1],off).slice(1));this.ride={m,go,i:0};m.position.set(go[0][0],s.info.y,go[0][1]);
  }
  /** A small marching band crosses in front of the stand. */
  parade(){
    const s=this.s;if(s.calm||this.band.length)return false;const off=s.info.out*1.15,go=s.route(s.info.paths[0],off).reverse().concat(s.route(s.info.paths[1],off).slice(1));
    for(let i=0;i<7;i++){const p=s.figure('band'+(i===0?0:1+i%2),LOOKS[i===0?'major':i%2?'drummer':'trumpet']);p.go=go;p.d=-i*1.25;p.mesh.visible=false;this.band.push(p);}
    this.long=go.slice(1).reduce((l,q,i)=>l+Math.hypot(q[0]-go[i][0],q[1]-go[i][1]),0);return true;
  }
  step(dt,go){
    const s=this.s,y=s.info.y;
    if(this.ride){const r=this.ride,p=r.m.position,q=r.go[r.i+1],dx=q[0]-p.x,dz=q[1]-p.z,l=Math.hypot(dx,dz),st=go*7;p.y=y+Math.abs(Math.sin(s.time*22))*.02;
      if(l<=st){p.x=q[0];p.z=q[1];if(++r.i>=r.go.length-1){s.scene.remove(r.m);this.ride=null;}}else{p.x+=dx/l*st;p.z+=dz/l*st;r.m.rotation.y=Math.atan2(dx,dz);}}
    const near=(x,z,r)=>s.people.some(p=>Math.hypot(p.mesh.position.x-x,p.mesh.position.z-z)<r)||this.dog?.[0].userData.on&&Math.hypot(this.dog[0].position.x-x,this.dog[0].position.z-z)<1.6;
    for(const b of this.birds){
      b.t+=dt;const [x,z]=b.at;
      if(!b.fly){
        if(b.wait>0){b.wait-=dt;b.on.visible=false;if(b.wait<=0&&!near(x,z,2.2)){b.fly=-1;}else if(b.wait<=0)b.wait=2;continue;}
        if(near(x,z,1)&&!s.calm){b.fly=.01;b.a=Math.random()*6.3;continue;}
        const beat=b.t%3.4,peck=beat>2.2?Math.max(0,Math.sin(beat*11))*.7:0,hop=beat<.3?Math.sin(beat/.3*Math.PI)*.08:0;if(beat<dt*1.5)b.turn=(b.turn||0)+Math.sin(b.t*7)*1.4;
        b.on.visible=true;b.up.visible=b.dn.visible=false;b.on.position.set(x,y+(s.calm?0:hop)+.09*(s.info.y?0:0),z);b.on.rotation.set(s.calm?0:peck,b.turn||b.a,0);continue;}
      // Up and away, or gliding back down
      const down=b.fly<0,k=Math.abs(b.fly);b.fly+=dt*(down?.75:.6);if(down&&b.fly>=0){b.fly=0;b.t=.1;continue;}if(!down&&b.fly>=1.2){b.fly=0;b.wait=5+Math.random()*7;b.up.visible=b.dn.visible=false;continue;}
      const far=k*k*9,h=k*7,m=Math.floor(b.t*(down&&k<.6?7:11))%2?b.up:b.dn;b.on.visible=false;b.up.visible=m===b.up;b.dn.visible=m===b.dn;m.position.set(x+Math.sin(b.a)*far,y+h,z+Math.cos(b.a)*far);m.rotation.set(0,down?b.a+Math.PI:b.a,0);
    }
    for(const l of this.leaves){l.t+=dt;l.x+=dt*(.7+Math.sin(l.t*.7)*.5);l.z+=dt*Math.sin(l.t*1.1)*.5;if(l.x>13)l.x=-13;l.m.position.set(l.x,y+.35+Math.abs(Math.sin(l.t*1.3))*1.1,l.z);l.m.rotation.set(l.t*2.1,l.t,l.t*1.7);}
    if(this.dog&&!s.calm){
      const d=this.dog,o=d[0].userData;if(!o.on){this.dogAt-=dt;if(this.dogAt<=0&&!this.band.length){const back=Math.random()<.5,off=s.info.out*.9,a=s.route(s.info.paths[back?1:0],off).reverse(),b=s.route(s.info.paths[back?0:1],off).slice(1);o.go=a.concat(b);o.at=0;o.on=true;o.sit=0;}}
      if(o.on){const next=o.go[o.at+1],m=d[0].position;if(o.at===0&&!o.moving){m.set(o.go[0][0],y,o.go[0][1]);o.moving=true;}
        const dx=next[0]-m.x,dz=next[1]-m.z,l=Math.hypot(dx,dz),st=dt*2.7;if(l<=st){m.x=next[0];m.z=next[1];o.at++;if(o.at>=o.go.length-1){o.on=o.moving=false;this.dogAt=14+Math.random()*16;}}else{m.x+=dx/l*st;m.z+=dz/l*st;d[0].rotation.y=Math.atan2(dx,dz);}
        const f=Math.floor(s.time*8)%2;m.y=y+f*.03;d[1].position.copy(m);d[1].rotation.y=d[0].rotation.y;d[0].visible=o.on&&!f;d[1].visible=o.on&&!!f;}
    }
    if(this.seller){const p=this.seller;p.t+=dt;s.pose(p,{t:p.t*4,wave:p.t%5>3.4?1:0,breath:Math.sin(p.t*3),sway:Math.sin(p.t*1.6)*.4,mood:1});}
    if(this.band.length){
      let left=0;for(const p of this.band){p.d+=go*2.5;p.t+=go*8;const on=p.d>0&&p.d<this.long;p.mesh.visible=on;if(p.d<this.long)left++;if(!on)continue;
        let d=p.d,i=1;const g=p.go;while(i<g.length-1){const l=Math.hypot(g[i][0]-g[i-1][0],g[i][1]-g[i-1][1]);if(d<=l)break;d-=l;i++;}
        const a=g[i-1],b=g[i],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,t=clamp(d/l,0,1);p.mesh.position.set(mix(a[0],b[0],t),y,mix(a[1],b[1],t));p.mesh.rotation.y=Math.atan2(b[0]-a[0],b[1]-a[1]);
        s.pose(p,{t:p.t,walk:.8,hold:p.look.drum?.55+Math.sin(p.t*2)*.2:.95,hop:Math.abs(Math.sin(p.t))*.4,mood:1});}
      if(!left)this.stop();
    }
  }
}
