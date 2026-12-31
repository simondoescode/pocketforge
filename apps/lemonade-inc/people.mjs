/* Little townspeople. Each is one block of triangles whose corners belong to a joint, so arms and legs can swing.
   Joints: 0 body, 1 head, 2 left arm, 3 right arm, 4 left leg, 5 right leg, 6 cup, 7 umbrella, 8 to 10 plain, happy and sad mouths (one shows at a time). They stand at 0 facing +z. */
import {Build,K,mul,move,turnX,turnZ} from './build.mjs';
const SKIN=['#f2b27a','#e39a63','#b87444','#8a5230','#f7c79b'],HAIR=['#6b3a20','#3a2418','#c98a34','#1f1a1c','#a5502a','#8d8f98'];
export const JOINTS={grown:{head:1,arm:[.27,.92],leg:[.11,.48]},child:{head:.8,arm:[.21,.72],leg:[.09,.36]}};
export const LOOKS={
  vendor:{shirt:'#fff4dc',legs:'#2f62ab',shoes:'#7a3f22',skin:0,hair:'#5d3520',cap:['#ffd02e','#2a62c4'],apron:'#ffd02e'},
  cashier:{shirt:'#2e84a3',legs:'#3c3f5c',shoes:'#33323a',skin:3,hair:'#1f1a1c',cap:['#295e87','#ffd862'],apron:'#ffe7a2',long:true},
  helper:{shirt:'#fff5db',legs:'#4a4d63',shoes:'#33323a',skin:1,hair:'#c98a34',chef:true,apron:'#ffffff',jug:true},
  mascot:{lemon:true},
  crier:{shirt:'#d8372c',legs:'#2c3654',shoes:'#33201a',skin:2,hair:'#1f1a1c',cap:['#d8372c','#ffd02e'],suit:'#ffd02e',horn:true},
  taster:{shirt:'#f4fafc',dress:'#f4fafc',legs:'#8a5230',shoes:'#2f9a6c',skin:3,hair:'#5d3520',long:true,suit:'#2f9a6c',specs:true},
  rider:{shirt:'#19a58c',legs:'#33323a',shoes:'#fff4d6',skin:4,hair:'#2b1c18',helmet:'#19a58c',crate:'#ffd02e',suit:'#fff4d6'},
  influencer:{shirt:'#ff8fc0',legs:'#5a6fc4',shoes:'#fff4d6',skin:1,hair:'#d8a14a',long:true,phone:true},
  manager:{shirt:'#ff9f4a',legs:'#2f62ab',shoes:'#7a3f22',skin:2,hair:'#2b1c18',cap:['#2a62c4','#ffd02e'],apron:'#ffd02e'},
  rival:{shirt:'#2f9a6c',legs:'#33323a',shoes:'#33201a',skin:4,hair:'#a5502a',cap:['#d8372c','#fff4d6'],apron:'#d8372c'},
  major:{shirt:'#2a62c4',legs:'#fff4d6',shoes:'#33201a',skin:1,hair:'#3a2418',suit:'#ffd02e',plume:'#e8483c'},drummer:{shirt:'#d8372c',legs:'#fff4d6',shoes:'#33201a',skin:3,hair:'#1f1a1c',suit:'#ffd02e',plume:'#ffd02e',drum:true},trumpet:{shirt:'#d8372c',legs:'#fff4d6',shoes:'#33201a',skin:0,hair:'#5d3520',suit:'#ffd02e',plume:'#ffd02e',horn:true},
  man:{shirt:'#2273dc',legs:'#c9a468',shoes:'#2a62c4',skin:0,hair:'#6b3a20',shorts:true},
  boy:{child:true,shirt:'#ffc02e',band:'#fff8e8',legs:'#2a5fc4',shoes:'#dc3030',skin:0,hair:'#6b3a20',cap:['#e23a33','#2a62c4','#fbf3e6'],shorts:true,bag:'#2f9a3c'}
};
const EXTRA=[
  {shirt:'#e8483c',legs:'#3c5a8c',shoes:'#fff',skin:4,hair:'#a5502a',long:true},{shirt:'#ffcf4a',dress:'#ffcf4a',legs:'#e39a63',shoes:'#e8483c',skin:1,hair:'#3a2418',long:true},
  {shirt:'#2fa36a',legs:'#4a4d63',shoes:'#7a3f22',skin:3,hair:'#1f1a1c'},{shirt:'#c56bd0',dress:'#c56bd0',legs:'#8a5230',shoes:'#fff',skin:3,hair:'#1f1a1c',long:true},
  {shirt:'#f0f0ea',legs:'#6d7585',shoes:'#33323a',skin:2,hair:'#8d8f98'},{shirt:'#ff8a4c',legs:'#2f62ab',shoes:'#fff',skin:2,hair:'#1f1a1c',cap:['#2fa36a','#1f7a4c']},
  {child:true,shirt:'#ff7fae',dress:'#ff7fae',legs:'#f7c79b',shoes:'#7a5fd0',skin:4,hair:'#c98a34',long:true},{child:true,shirt:'#35b8b0',legs:'#3c5a8c',shoes:'#ffcf4a',skin:3,hair:'#1f1a1c',shorts:true,bag:'#e8483c'}];
const BEACH=[{shirt:'#f2b27a',bare:true,legs:'#e8483c',shoes:'#ffcf4a',skin:0,hair:'#6b3a20',shorts:true},{shirt:'#2fb6c8',dress:'#2fb6c8',legs:'#e39a63',shoes:'#fff',skin:1,hair:'#3a2418',long:true,sun:'#f4dc92'},{shirt:'#ffcf4a',legs:'#2a62c4',shoes:'#fff',skin:3,hair:'#1f1a1c',shorts:true,sun:'#f4dc92'}];
const CITY=[{shirt:'#3a4a78',legs:'#2c3654',shoes:'#33201a',skin:0,hair:'#3a2418',suit:'#d8372c',brief:'#8a4a26'},{shirt:'#7a5a86',legs:'#3a3148',shoes:'#33201a',skin:3,hair:'#1f1a1c',suit:'#f5b92e',long:true},{shirt:'#6b7484',legs:'#474f5e',shoes:'#33201a',skin:2,hair:'#8d8f98',suit:'#2f86e0',brief:'#33323a'}];
// More neighbours, mixed from parts, so the same face doesn't keep coming back.
const MIXED=['#4f8a5b','#d9508a','#5a6fd6','#f0b02c','#3aa6a0','#b5483a','#8c62b8','#e9e2d2','#2f4f7f','#f08a5a'].map((shirt,i)=>({shirt,...(i%4===1?{dress:shirt}:{}),...(i%5===3?{child:true,bag:'#5a6fd6'}:{}),
  legs:i%4===1?SKIN[(i*2+1)%5]:['#4a4d63','#c9a468','#2f62ab','#6b4a3a'][i%4],shoes:['#ffffff','#7a3f22','#33323a','#dc3030'][(i+1)%4],skin:(i*2+1)%5,hair:HAIR[(i*5+2)%6],long:i%3===1,shorts:i%4===3,...(i%5===2?{cap:['#f0b02c','#8a4a26']}:{}),...(i%6===4?{sun:'#f4dc92'}:{})}));
/** Who walks by here. The first two are the man in blue and the boy with the backpack from the original game. */
export function crowd(place){const local=place==='beach'?[...BEACH,...BEACH]:place==='station'||place==='downtown'?[...CITY,...CITY]:[];return[LOOKS.man,LOOKS.boy,...local,...EXTRA,...MIXED];}

export function buildPerson(o){
  const B=new Build(),kid=!!o.child,J=JOINTS[kid?'child':'grown'],part=(joint,fn,id)=>{B.bone=joint;B.part(fn,id);B.bone=0;};
  const cup=(x,y,z)=>{B.part(()=>{B.tube(x,y,z,.075,.1,.24,'#ffd834',0,{n:8,lid:'#f4fbff'});B.tube(x,y+.22,z,.115,.1,.05,'#e9f6ff',0,{n:8});B.box(x+.02,y+.26,z,.035,.16,.035,'#2a86e0');});};
  if(o.lemon){
    part(0,()=>{B.ball(0,.98,0,.52,.62,.44,'#ffd42e',0,{n:14,m:10});B.ball(0,1.6,0,.14,.12,.14,'#f3bd22');},1);
    part(0,()=>{B.ball(.16,1.72,0,.24,.09,.13,'#3ca840');B.box(0,1.62,0,.06,.16,.06,'#2c7a30');},2);
    part(0,()=>{for(const q of [-.17,.17]){B.ball(q,1.14,.39,.075,.11,.05,'#2b2029');B.ball(q+.02,1.18,.435,.025,.03,.02,'#ffffff');B.ball(q*1.75,.98,.36,.08,.05,.04,'#ff9d4a');}B.ball(0,.93,.42,.13,.09,.05,'#8a2f2a');},0);
    for(const q of [-1,1]){part(q<0?2:3,()=>{B.tube(q*.5,.52,0,.06,.07,.42,'#ffe26a',0,{n:6});B.ball(q*.5,.5,0,.12,.12,.12,'#3f9562');},3+q);part(q<0?4:5,()=>{B.tube(q*.2,.08,0,.08,.08,.42,'#595067',0,{n:6});B.ball(q*.2,.09,.06,.13,.09,.2,'#3f9562');},7+q);}
    B.bone=6;cup(.5,.42,.12);B.bone=0;return B.arrays();
  }
  const skin=SKIN[o.skin||0],s=kid?.78:1,ly=J.leg[1],ay=J.arm[1],ax=J.arm[0],top=ay+.06;
  // Legs
  for(const q of [-1,1])part(q<0?4:5,()=>{const x=q*J.leg[0];if(o.shorts){B.box(x,ly*.5,0,.19*s,ly*.62,.23*s,o.legs);B.box(x,.08,0,.13*s,ly*.5,.15*s,skin);}else B.box(x,.08,0,(o.dress?.12:.18)*s,ly,(o.dress?.14:.21)*s,o.dress?skin:o.legs);B.ball(x,.075,.045,.105*s+.01,.085,.17*s,o.shoes,0,{n:8,m:5});},3+q);
  // Body
  part(0,()=>{if(o.dress)B.tube(0,ly-.12,0,.3*s,.19*s,top-ly+.1,o.dress,0,{n:10});else B.box(0,ly-.03,0,.46*s,top-ly+.03,.3*s,o.shirt,0,{top:[.86,.86]});},1);
  if(o.band)part(0,()=>B.box(0,ly+.13,0,.465*s,.09,.305*s,o.band),0);
  if(o.suit)part(0,()=>{B.box(0,ly+.2,.15,.14,top-ly-.2,.03,'#ffffff');B.box(0,ly+.16,.165,.055,top-ly-.2,.03,o.suit);},0);
  if(o.apron)part(0,()=>{B.box(0,ly-.17,.155,.4,.56,.05,o.apron);B.box(-.13,ly+.36,.14,.05,.15,.04,o.apron);B.box(.13,ly+.36,.14,.05,.15,.04,o.apron);B.ball(-.01,ly+.12,.19,.1,.075,.03,'#ffb400');B.ball(.08,ly+.19,.19,.05,.03,.03,'#2f9a3c');},7);
  if(o.bag)part(0,()=>B.box(0,ly+.05,-.24,.34*s+.04,.36,.2,o.bag,0,{top:[.85,.8]}),8);
  // Arms
  for(const q of [-1,1])part(q<0?2:3,()=>{const x=q*ax,l=.42*s;B.tube(x,ay-l*.45,0,.085*s+.01,.08*s,l*.5,o.bare?skin:o.shirt,0,{n:7});B.tube(x,ay-l,0,.06*s+.01,.065*s+.01,l*.58,o.suit?o.shirt:skin,0,{n:7});B.ball(x,ay-l,0,.08*s+.01,.08*s+.01,.08*s+.01,skin,0,{n:7,m:5});},10+q);
  if(o.brief){B.bone=2;B.box(-ax,ay-.72,0,.1,.26,.38,o.brief);B.bone=0;}
  if(o.jug){B.bone=2;B.part(()=>{B.tube(-ax,ay-.62,.1,.13,.11,.3,'#ffe04a',K.GLASS*0,{n:9,lid:'#fff7c0'});});B.bone=0;}
  if(o.phone){B.bone=3;B.part(()=>{B.box(ax,ay-.5*s,.12,.17,.3,.05,'#2f3d57');B.box(ax,ay-.47*s,.15,.13,.23,.02,'#8fe0ff',K.LAMP);});B.bone=0;}
  if(o.crate)part(0,()=>{B.box(0,ly+.12,-.36,.56,.56,.34,o.crate);B.box(0,ly+.3,-.54,.3,.2,.02,'#fff4d6');},12);
  if(o.horn){B.bone=3;B.part(()=>B.with(mul(move(ax,ay-.42*s,.04),turnX(Math.PI)),()=>{B.tube(0,-.14,0,.05,.09,.18,'#33323a',0,{n:9});B.tube(0,.04,0,.08,.26,.36,'#ffd83d',0,{n:12,lid:'#b9770f'});}));B.bone=0;}
  if(o.drum)part(0,()=>{B.tube(0,ly+.02,.34,.24,.24,.28,'#fff4d6',0,{n:14,lid:'#f7f2e4'});for(const y of [ly,ly+.26])B.tube(0,y,.34,.26,.26,.05,'#ffd02e',0,{n:14,open:true});},9);
  // Head
  const hy=J.head+.3*(kid?1:1),r=kid?.31:.285;
  part(1,()=>{B.ball(0,hy,0,r,r*.98,r*.92,skin,0,{n:14,m:10});for(const q of [-1,1])B.ball(q*r,hy-.03,0,.05,.07,.05,skin,0,{n:6,m:4});},14);
  part(1,()=>{B.ball(0,hy+.05,-.045,r*1.08,r*1.02,r*1.02,o.hair,0,{n:12,m:5,to:.5});B.ball(0,hy-.0,-.09,r*1.05,r*1.0,r*.95,o.hair,0,{n:12,m:8});
    if(!o.cap&&!o.chef&&!o.plume&&!o.helmet){B.ball(.08,hy+r*.82,.13,.2,.12,.16,o.hair);B.ball(-.1,hy+r*.8,.12,.17,.12,.16,o.hair);}
    if(o.long){B.ball(0,hy-.2,-.17,r*.95,.32,.16,o.hair);}},15);
  part(1,()=>{for(const q of [-.1,.1]){B.ball(q,hy-.01,r*.86,.04,.066,.04,'#2b2029',0,{n:7,m:5});B.ball(q+.012,hy+.02,r*.86+.035,.015,.02,.012,'#ffffff',0,{n:5,m:4});B.box(q,hy+.085,r*.83,.09,.028,.04,o.hair);B.ball(q*1.75,hy-.09,r*.76,.05,.032,.04,'#f08a64',0,{n:6,m:4});}
  },0);
  if(o.specs)part(1,()=>{for(const q of [-.11,.11])B.with(mul(move(q,hy-.01,r*.94),turnX(Math.PI/2)),()=>B.tube(0,0,0,.095,.095,.02,'#2f3d57',0,{n:10,open:true}));B.box(0,hy,r*.96,.06,.025,.02,'#2f3d57');},0);
  part(8,()=>B.box(0,hy-.135,r*.84,.11,.03,.04,'#8a2f2a'),0);
  part(9,()=>{B.ball(0,hy-.1,r*.84,.1,.085,.045,'#8a2f2a',0,{n:8,m:6,from:.5});B.box(0,hy-.118,r*.87,.15,.03,.04,'#ffffff');},0);
  part(10,()=>{for(const q of [-1,1])B.with(mul(move(q*.045,hy-.15,r*.84),turnZ(-q*.6)),()=>B.box(0,0,0,.1,.034,.04,'#8a2f2a'));},0);
  if(o.cap)part(1,()=>{B.ball(0,hy+.075,-.02,r*1.12,r*1.04,r*1.1,o.cap[0],0,{n:14,m:5,to:.5});if(o.cap[2])B.ball(0,hy+.08,.03,r*.62,r*1.05,r*1.1,o.cap[2],0,{n:12,m:5,to:.5});B.ball(0,hy+r+.09,0,.05,.04,.05,o.cap[1]);},16);
  if(o.cap)part(1,()=>B.ball(0,hy+.085,r*1.05,r*.82,.045,.21,o.cap[1],0,{n:12,m:4}),17);
  if(o.chef)part(1,()=>{B.tube(0,hy+.14,0,r*.98,r*1.02,.16,'#ffffff',0,{n:12});for(let i=0;i<5;i++){const a=i*Math.PI*.4;B.ball(Math.cos(a)*.16,hy+.42,Math.sin(a)*.16,.18,.15,.18,'#fffaf0');}B.ball(0,hy+.5,0,.2,.15,.2,'#ffffff');},16);
  if(o.helmet)part(1,()=>{B.ball(0,hy+.12,-.02,r*1.2,r*1.22,r*1.2,o.helmet,0,{n:14,m:7,to:.55});B.box(0,hy+.13,r*.98,r*1.5,.06,.2,'#fff4d6');},16);
  if(o.plume)part(1,()=>{B.tube(0,hy+.1,0,r*1.08,r*1.02,.42,o.shirt,0,{n:12});B.ball(0,hy+.12,r*.9,.2,.03,.14,'#33323a');B.box(0,hy+.24,r*1.02,.12,.12,.03,'#ffd02e');B.ball(0,hy+.66,0,.08,.17,.08,o.plume);},16);
  if(o.sun)part(1,()=>{B.tube(0,hy+.12,0,.52,.5,.04,o.sun,0,{n:16});B.ball(0,hy+.14,0,r*1.05,r*.95,r*1.05,o.sun,0,{n:12,m:5,to:.5});B.tube(0,hy+.16,0,r*1.09,r*1.06,.08,'#e8483c',0,{n:14,open:true});},16);
  const hand=ay-.42*s;B.bone=6;B.with(mul(move(ax,hand,.02),turnX(Math.PI/2)),()=>cup(0,-.02,-.02));B.bone=0;
  B.bone=7;const u=o.shirt==='#e8483c'?'#2f86e0':'#e8483c';B.tube(-ax,ay-.1,.18,.025,.025,1.15,'#5a4a44',0,{n:5});B.tube(-ax*.5,J.head+.78,.1,.72,.04,.36,u,0,{n:14,cols:[u,u,'#fff4dc','#fff4dc'],scallop:.07});B.bone=0;
  return B.arrays();
}
/** Joint matrices for a pose. `t` is the walking phase; everything else is 0 to 1. */
export function pose(kid,p){
  const J=JOINTS[kid?'child':'grown'],w=p.walk||0,sw=Math.sin(p.t||0)*.75*w,bob=Math.abs(Math.cos(p.t||0))*.05*w+(p.hop||0)*.16+(p.breath||0)*.012;
  const about=(x,y,z,m)=>mul(move(x,y,z),mul(m,move(-x,-y,-z)));
  const body=mul(move(0,bob,0),turnZ((p.sway||0)*.09)),[ax,ay]=J.arm,[lx,ly]=J.leg;
  const head=mul(body,about(0,J.head,0,mul(turnX((p.down||0)*.35-(p.sip||0)*.3),turnZ((p.sway||0)*.12))));
  const l=p.shade?-1.9:p.jug?-1.15:sw,left=mul(body,about(-ax,ay,0,mul(turnZ(-.1-(p.wave||0)*(2.5+Math.sin((p.t||0)*2)*.3)),turnX(p.shade?0:p.jug?l:sw))));
  const hold=p.hold||0,right=mul(body,about(ax,ay,0,mul(turnZ((p.sip||0)*-.45+.1),turnX(-sw*(1-hold)-hold*1.25-(p.sip||0)*.95))));
  const hide=[0,0,0,0,0,0,0,0,0,0,0,0];
  return[body,head,left,right,about(-lx,ly,0,turnX(-sw)),about(lx,ly,0,turnX(sw)),p.cup?right:hide,p.shade?body:hide,p.mood?hide:head,p.mood>0?head:hide,p.mood<0?head:hide];
}
