/* The lemonade stand. The yellow cart is always the start, and each upgrade adds its own real thing.
   `side` is the end where the vendor stands: 1 is +x, -1 is -x. The counter faces +z. */
import {Build,K,mul,move,turnZ} from './build.mjs';
const GOLD='#ffc928',DEEP='#e8a01c';
export function spots(upgrades,side){const k=upgrades.includes('kiosk');return{
  vendor:k?[side*.62,-.35]:[side*1.42,.12],helper:k?[-side*.62,-.4]:[side*.35,-.95],cashier:k?[side*2.05,.5]:[side*2.25,-.5],mascot:[side*(k?3.35:3.3),k?.35:.5],
  buyer:[0,1.45],step:[-side*.82,.1],coin:[0,2.4,.4]};}
const pitcher=(B,x,y,z)=>{B.part(()=>{B.tube(x,y,z,.13,.15,.34,'#ffdf3c',0,{n:9,lid:'#fff9d0'});B.tube(x,y+.33,z,.16,.14,.05,'#eaf8ff',0,{n:9});});B.box(x+.18,y+.08,z,.05,.2,.05,'#eaf8ff');};
const lemon=(B,x,y,z,s=1)=>B.ball(x,y,z,.13*s,.1*s,.1*s,'#ffd42e',0,{n:7,m:5});
const crest=(B,x,y,z,s)=>B.part(()=>{B.ball(x,y,z,.24*s,.17*s,.04,'#fff7d0',0,{n:14,m:6});B.ball(x,y,z+.02,.17*s,.115*s,.04,'#ffb400',0,{n:12,m:6});B.ball(x+.15*s,y+.12*s,z+.03,.1*s,.05*s,.03,'#2f9a3c',0,{n:8,m:4});},0);
export function buildStand(upgrades,side=1,stock={}){
  const B=new Build(),has=id=>upgrades.includes(id),kiosk=has('kiosk');B.n=20;
  if(!kiosk){
    B.box(0,.42,0,1.6,.72,.95,GOLD,K.WOOD);B.box(0,1.12,0,1.78,.12,1.12,'#ffe07a',0);B.box(0,.4,0,1.68,.1,1.02,DEEP);crest(B,0,.76,.49,1.15);
    for(const x of [-.72,.72])B.box(x,.5,.49,.09,.62,.05,DEEP);
    B.with(mul(move(side*.88,.36,.0),turnZ(Math.PI/2)),()=>{B.tube(0,-.06,0,.38,.38,.12,'#33262a',0,{n:18});B.tube(0,-.08,0,.28,.28,.16,'#ffc928',0,{n:16});B.tube(0,-.1,0,.09,.09,.2,'#33262a',0,{n:8});});
    B.box(-side*.68,0,.32,.12,.42,.12,'#8a4a26');B.box(-side*.68,0,-.32,.12,.42,.12,'#8a4a26');
    pitcher(B,-.42,1.24,.1);pitcher(B,.02,1.24,.16);
    if(!has('awning')){B.tube(-side*.45,1.2,-.3,.045,.045,1.35,'#8a4a26',0,{n:6});B.tube(-side*.45,2.3,-.3,1.02,.05,.5,'#2a62c4',0,{n:16,cols:['#2a62c4','#2a62c4','#ffd02e','#ffd02e'],scallop:.12});B.ball(-side*.45,2.83,-.3,.07,.08,.07,'#ffd02e');}
  }else{
    B.box(0,0,-.35,3.1,.12,1.9,'#a4602f',K.WOOD);B.box(0,.1,.45,2.9,1.02,.36,'#f5bd61',K.WOOD);B.box(0,.24,.64,2.5,.72,.04,'#2c8a80',K.SIDING);B.box(0,1.12,.5,3.1,.12,.62,'#ffe9a8');crest(B,0,.62,.69,1.4);
    for(const x of [-1.38,1.38]){B.box(x,.1,-.35,.16,1.02,1.4,'#f5bd61',K.WOOD);for(const z of [.45,-1.15])B.box(x,.1,z,.14,has('awning')?3:2.5,.14,'#80524f');}
    B.box(0,.1,-1.2,2.9,2.45,.1,'#ffe9a8',K.SIDING);B.box(0,1.45,-1.12,2.2,.07,.24,'#80524f');for(let i=0;i<5;i++)B.tube(-.9+i*.45,1.52,-1.1,.08,.08,.24,i%2?'#ffdf3c':'#fff7e0',0,{n:7});
    if(!has('awning')){B.box(0,2.6,-.35,3.3,.16,2,'#ffe9a8');B.box(0,2.5,.66,3.3,.22,.06,'#e98058');}
    pitcher(B,-side*.95,1.24,.5);pitcher(B,-side*.5,1.24,.54);
  }
  if(has('awning')){
    const w=kiosk?3.7:3.3,y=3,z0=-1.25,z1=1.05,id=B.next();
    if(!kiosk)for(const x of [-1.45,1.45])for(const z of [-.95,.75])B.box(x,0,z,.1,y+.2,.1,'#815456');
    B.face([[-w/2,y-.18,z1],[w/2,y-.18,z1],[w/2,y+.55,-.15],[-w/2,y+.55,-.15]],'#f36f61',K.STRIPE,{id});B.face([[-w/2,y+.1,z0],[w/2,y+.1,z0],[w/2,y+.55,-.15],[-w/2,y+.55,-.15]],'#f36f61',K.STRIPE,{id});
    B.face([[-w/2,y-.42,z1],[w/2,y-.42,z1],[w/2,y-.18,z1],[-w/2,y-.18,z1]],'#f36f61',K.STRIPE);for(const x of [-w/2,w/2])B.face([[x,y-.18,z1],[x,y+.55,-.15],[x,y+.1,z0]],'#ffcf69');
  }
  if(has('sign')){const y=has('awning')?3.55:kiosk?2.95:2.95,z=has('awning')?0:kiosk?.45:-.55;
    for(const x of [-1.2,1.2]){const from=has('awning')?3.2:kiosk?2.6:0;B.box(x,from,z-.08,.09,y+.3-from,.09,'#77504b');};
    B.box(0,y,z,3.5,.78,.14,'#754360');B.box(0,y+.08,z+.05,3.34,.62,.08,'#2c8666');B.word('LEMONADE',0,y+.17,z+.1,.42,'#fff27a',K.NEON);
    B.part(()=>{for(let i=0;i<9;i++)for(const q of [0,.78])B.box(-1.68+i*.42,y+q-.05,z+.08,.1,.1,.08,'#ffe36b',K.LAMP);},0);}
  if(has('blender')){const x=kiosk?side*1.15:side*.55,y=1.24,z=kiosk?.45:.05;B.box(x,y,z,.3,.16,.3,'#467c86',K.JUICE);B.part(()=>{B.tube(x,y+.16,z,.1,.15,.32,'#ffb52e',K.JUICE,{n:9});B.tube(x,y+.48,z,.16,.14,.07,'#e8483c',K.JUICE,{n:9});});}
  if(has('cooler')){const x=-side*2.05,z=.35;B.box(x,0,z,1,.55,.62,'#66c5df');B.box(x,.55,z,1.06,.16,.68,'#eaf8f6');B.box(x,.18,z+.32,.4,.22,.03,'#f6f8ef',0,{id:0});B.box(x,.2,z+.34,.12,.18,.03,'#3a9fd0',0,{id:0});}
  if(has('fridge')){const x=-side*2.1,z=-.7;B.box(x,0,z,.95,1.85,.75,'#fff5d9');B.box(x,.55,z+.39,.7,1.1,.04,'#8fe0d2',K.GLASS);B.part(()=>{for(let i=0;i<6;i++)lemon(B,x-.2+(i%3)*.2,.75+(i>2?.45:0),z+.43,.75);},0);B.box(x+.38,.8,z+.42,.05,.5,.05,'#f7bf59');}
  // Lemon crates grow with what is in the pantry
  const crates=stock.lemons>=48?3:stock.lemons>=18?2:stock.lemons>0?1:0;
  for(let i=0;i<crates;i++){const x=side*(kiosk?-.6:-.55)+side*(i%2)*.78,y=i===2?.42:0,z=kiosk?1:.92;B.at(x+(i===2?-side*.5:0),y,z,i*.12,()=>{B.box(0,0,0,.66,.34,.46,'#b9702f',K.WOOD);B.part(()=>{for(let j=0;j<6;j++)lemon(B,-.2+(j%3)*.2,.37+(j%2)*.03,-.1+(j>2?.2:0));});});}
  return B.arrays();
}
