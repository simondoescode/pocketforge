/* The lemonade stand. The yellow cart is always the start, and each upgrade adds its own real thing.
   `side` is the end where the vendor stands: 1 is +x, -1 is -x. The counter faces +z. */
import {Build,K,mul,move,turnX,turnZ} from './build.mjs';
const GOLD='#ffc928',DEEP='#e8a01c';
export function spots(upgrades,side){const sh=upgrades.includes('shop'),v=!sh&&upgrades.includes('van'),k=sh||v||upgrades.includes('kiosk');return{
  vendor:k?[side*.62,-.35]:[side*1.42,.12],helper:k?[-side*.62,-.4]:[side*.35,-.95],taster:sh?[side*.05,-1.05]:v?[side*2.7,-.95]:k?[side*2.45,-.75]:[-side*.6,-1.05],crier:sh?[-side*3.5,1]:v?[-side*4.15,.7]:k?[-side*3.4,.7]:[-side*3.4,.75],
  cashier:sh?[side*2.45,.95]:v?[side*2.45,.35]:k?[side*2.05,.5]:[side*2.25,-.5],mascot:[side*(v?3.6:k?3.35:3.3),sh?1.15:k?.35:.5],
  rider:sh?[side*4.55,1.2]:v?[side*4.6,.75]:k?[side*4.35,.7]:[side*4.3,.75],
  buyer:[0,1.45],step:[-side*.82,.1],coin:[0,2.4,.4]};}
/** A glass jug, `full` from 0 to 1, with the drink in its real colour. */
const pitcher=(B,x,y,z,full=1,col='#ffdf3c',cubes=0)=>{const h=.34*full,r=k=>.13+.02*k/.34;
  B.part(()=>{if(h>.02)B.tube(x,y,z,.13,r(h),h,col,0,{n:9,lid:'#fff9d0'});if(h<.33)B.tube(x,y+h,z,r(h),.15,.34-h,'#cfe6ec',0,{n:9,lid:'#a9c9d2'});B.tube(x,y+.33,z,.16,.14,.05,'#eaf8ff',0,{n:9,lid:full>.9?'#fff9d0':'#a9c9d2'});
    if(full>.9)for(let i=0;i<Math.min(3,cubes);i++)B.box(x-.05+i%2*.09,y+.35,z-.05+(i>1?.08:i*.03),.07,.07,.07,'#dff5ff');});B.box(x+.18,y+.08,z,.05,.2,.05,'#eaf8ff');};
const lemon=(B,x,y,z,s=1)=>B.ball(x,y,z,.13*s,.1*s,.1*s,'#ffd42e',0,{n:7,m:5});
const crest=(B,x,y,z,s)=>B.part(()=>{B.ball(x,y,z,.24*s,.17*s,.04,'#fff7d0',0,{n:14,m:6});B.ball(x,y,z+.02,.17*s,.115*s,.04,'#ffb400',0,{n:12,m:6});B.ball(x+.15*s,y+.12*s,z+.03,.1*s,.05*s,.03,'#2f9a3c',0,{n:8,m:4});},0);
/** The colour of the drink: pale with few lemons, deep yellow with many, and warmer with more sugar. */
export function drink(r={lemons:6,sugar:3}){const k=Math.min(1,r.lemons/9),s=Math.min(1,r.sugar/9),hex=v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0');return'#'+hex(250+5*k)+hex(246-44*k-34*s)+hex(214-190*k-40*s);}
/** What the stand shows of the pantry, in steps, so it is only built again when you could see the difference.
    `cups` is how many can still be poured. Without it both jugs are full, which suits a picture. */
export function levels({cups=24,lemons=0,ice=0,recipe}={}){const jug=n=>n<=0?0:Math.ceil(Math.min(12,n)/3)/4;return{jugs:cups>12?[jug(cups%12||12),1]:[jug(cups),0],lemons:Math.min(18,Math.ceil(lemons/4)),ice:Math.min(5,Math.ceil(ice/20)),col:drink(recipe),cubes:recipe?Math.ceil(recipe.ice/3):0};}
function goods(B,upgrades,side,v){
  const kiosk=upgrades.includes('kiosk')||upgrades.includes('van')||upgrades.includes('shop'),jugs=kiosk?[[-side*.95,.5],[-side*.5,.54]]:[[-.42,.1],[.02,.16]];
  jugs.forEach(([x,z],i)=>pitcher(B,x,1.24,z,v.jugs[i],v.col,v.cubes));
  // An ice bucket that empties
  const [x,z]=kiosk?[side*.35,.52]:[-side*.72,.36];
  B.part(()=>{B.tube(x,1.24,z,.13,.17,.2,'#4aa3cf',0,{n:10,lid:v.ice?'#dff5ff':'#2f7ea8'});});if(v.ice)B.part(()=>{for(let i=0;i<v.ice;i++)B.at(x+Math.cos(i*2.4)*(i?.075:0),1.42+(i>2?.06:0),z+Math.sin(i*2.4)*(i?.075:0),i,()=>B.box(0,0,0,.1,.1,.1,'#c9f0ff'));});
  // Lemon crates, six to a layer. There is always one, so you can see when it is empty.
  for(let i=0;i<Math.max(1,Math.ceil(v.lemons/6));i++){const cx=side*(kiosk?-.6:-.55)+side*(i%2)*.78,y=i===2?.42:0,cz=kiosk?1:.92,n=Math.min(6,v.lemons-i*6);
    B.at(cx+(i===2?-side*.5:0),y,cz,i*.12,()=>{B.box(0,0,0,.66,.34,.46,'#b9702f',K.WOOD,n<4?{lid:'#5f3819'}:undefined);if(n>0)B.part(()=>{for(let j=0;j<n;j++)lemon(B,-.2+(j%3)*.2,.37+(j%2)*.03,-.1+(j>2?.2:0));});});}
}
/** Your own shop: a yellow building with a wide open counter, a glass door and a flat upstairs. */
function front(B,side,wide,striped){
  const Y='#ffc928',C='#fff4d6',W=8.4,F=.28,D=4.4,back=F-D,id=B.next(),o={id},g=side;
  B.box(0,0,F-D/2,W+.1,.14,D+.1,'#c9b89f',K.STONE);
  // Walls round a room that is open at the front
  B.box(0,.1,back+.1,W,4.6,.2,Y,K.SIDING,o);for(const q of [-1,1])B.box(q*(W/2-.1),.1,F-D/2,.2,4.6,D,Y,K.SIDING,o);
  B.box(0,2.6,F-.12,W,2.1,.24,Y,K.SIDING,o);B.box(g*3.05,.1,F-.12,2.3,2.5,.24,Y,K.SIDING,o);B.box(-g*3.05,.1,F-.12,2.3,2.5,.24,Y,K.SIDING,o);
  B.box(0,.1,F-D/2,W-.4,.05,D-.3,'#c98f55',K.WOOD);B.box(0,.1,back+.24,3.7,2.5,.08,C,K.SIDING);
  for(const y of [1.35,1.95]){B.box(0,y,back+.42,3.2,.07,.3,'#80524f');for(let i=0;i<8;i++)B.tube(-1.4+i*.4,y+.07,back+.42,.09,.09,.28,['#ffdf3c','#ff8fb0','#8fe0ff'][i%3],0,{n:7});}
  // Counter
  B.box(0,.1,.42,3.7,1.02,.34,'#2c8a80',K.SIDING);B.box(0,1.12,.5,3.9,.12,.62,'#fff0c8');crest(B,0,.62,.62,1.4);
  // Door, window, upstairs windows and roof
  B.box(g*3.05,.14,F+.02,1.3,2.15,.08,C);B.box(g*3.05,.2,F+.06,1.05,1.95,.06,'#8fd0ea',K.GLASS);B.box(g*2.68,1.1,F+.12,.06,.3,.05,'#e8a01c');B.box(g*3.05,1.72,F+.12,.62,.26,.03,'#e8483c');
  B.box(-g*3.05,.75,F+.02,1.7,1.45,.08,C);B.box(-g*3.05,.85,F+.06,1.45,1.25,.06,'#8fd0ea',K.GLASS);
  for(const x of [-2.9,0,2.9]){B.box(x,3.95-.55,F+.02,1.05,1.1,.08,C);B.box(x,3.5,F+.06,.82,.9,.06,'#8fd0ea',K.GLASS);}
  B.box(0,4.7,F-D/2,W+.5,.3,D+.5,C);B.box(0,5,F-D/2,W-.1,.1,D-.1,'#c9583f',K.ROAD);
  B.part(()=>{B.ball(0,5.75,F-1.3,.9,.68,.68,'#ffd42e',0,{n:16,m:10});B.ball(.86,5.75,F-1.3,.2,.16,.16,'#f3b51f');},B.next());B.ball(-.62,6.3,F-1.3,.36,.12,.2,'#3ca840');
  const a=2.05,k=striped?K.STRIPE:0,c=striped?'#f36f61':'#2c8a80',f=B.next();B.face([[-a,2.25,1.35],[a,2.25,1.35],[a,2.72,F],[-a,2.72,F]],c,k,{id:f});B.face([[-a,2.03,1.35],[a,2.03,1.35],[a,2.25,1.35],[-a,2.25,1.35]],c,k);
  if(wide)for(const q of [-1,1]){B.box(q*3.9,0,1.05,.5,.42,.5,'#a4602f',K.WOOD);B.ball(q*3.9,.62,1.05,.34,.36,.34,'#35a01f',K.PINK,{n:9,m:7});}
}
/** The mini van: a two-tone camper with its side open. The cab is at the far end from the seller. */
function camper(B,side,wide,striped){
  const cream='#fff4d6',Y='#ffc928',cab=-side,z=-.45,D=1.7,F=z+D/2,id=B.next(),o={id};
  B.box(0,.34,z,3.7,.8,D,Y,0,o);B.box(0,.98,F-.01,3.72,.09,.06,cream);B.box(0,.3,z,3.8,.12,D+.06,'#8d8f98');
  // Back wall, ends and roof leave the side open
  B.box(0,1.14,z-D/2+.05,3.6,1.12,.1,cream,0,o);B.box(side*1.78,1.14,z,.1,1.12,D-.04,cream,0,o);
  B.box(cab*1.5,1.14,z,.64,1.12,D-.04,cream,0,{id,top:[.72,.96]});B.box(cab*1.83,1.3,z,.06,.66,D-.4,'#8fd0ea',K.GLASS,{id:0});B.box(cab*1.52,1.36,F-.05,.4,.56,.06,'#8fd0ea',K.GLASS);
  B.box(side*1.6,1.14,F-.06,.4,1.12,.08,cream,0,o);
  B.box(-side*.05,2.24,z,3.62,.14,D+.08,cream);B.box(-side*.05,2.36,z,3.2,.08,D-.35,Y);
  B.box(0,1.14,z-D/2+.12,2.3,.5,.05,'#a4602f',K.WOOD);for(let i=0;i<5;i++)B.tube(-.9*side+i*.38*side,1.64,z-D/2+.24,.07,.07,.22,i%2?'#ffdf3c':'#7cc8d8',0,{n:7});
  // Counter, crest, lights and wheels
  B.box(side*.12,1.12,.55,2.5,.12,.46,'#a4602f',K.WOOD);crest(B,side*.12,.7,F+.03,1.25);
  for(const q of [-.55,.55]){B.with(mul(move(cab*1.86,.74,z+q),turnZ(-cab*Math.PI/2)),()=>B.tube(0,0,0,.14,.12,.07,'#fff7d0',K.LAMP,{n:10}));}B.box(cab*1.92,.4,z,.12,.14,D-.1,'#d7dbe0');
  for(const x of [-1.12,1.12])for(const q of [F-.1,z-D/2-.06])B.with(mul(move(x,.33,q),turnX(Math.PI/2)),()=>{B.tube(0,0,0,.33,.33,.16,'#2b2730',0,{n:16,lid:'#2b2730'});B.tube(0,.13,0,.18,.18,.06,'#e6e9ee',0,{n:12});});
  // The side flap, or the striped awning
  const a=1.27,x0=side*.12,k=striped?K.STRIPE:0,c=striped?'#f36f61':Y,f=B.next(),out=striped?1.55:1.15;
  B.face([[x0-a,striped?2.02:2.42,out],[x0+a,striped?2.02:2.42,out],[x0+a,2.3,F],[x0-a,2.3,F]],c,k,{id:f});if(striped)B.face([[x0-a,1.8,out],[x0+a,1.8,out],[x0+a,2.02,out],[x0-a,2.02,out]],c,k);
  // The Deluxe Kiosk becomes a menu board and bunting
  if(wide){B.box(side*1.62,1.3,F+.02,.34,.7,.04,'#2c3a33');for(let i=0;i<3;i++)B.box(side*1.62,1.44+i*.16,F+.05,.22,.04,.02,'#ffe37a',0,{id:0});for(let i=0;i<9;i++)B.face([[x0-a+i*.28,2.24,out+.02],[x0-a+i*.28+.24,2.24,out+.02],[x0-a+i*.28+.12,2.02,out+.02]],['#e8483c','#ffd83d','#2f86e0'][i%3],0,{id:0});}
}
const parasol=(B,x,y,z,r,a,b)=>{B.tube(x,y,z,.035,.035,1.5,'#8a4a26',0,{n:6});B.tube(x,y+1.4,z,r,.04,.36,a,0,{n:14,cols:[a,a,b,b],scallop:.09});};
/** A round table with two stools and a parasol. */
export function buildTable(B,x,z,a='#2c8a80'){B.tube(x,0,z,.2,.16,.05,'#33323a',0,{n:10});B.tube(x,.05,z,.05,.05,.6,'#33323a',0,{n:6});B.tube(x,.64,z,.46,.46,.06,'#fff4d6',0,{n:16,lid:'#fffaf0'});
  for(const q of [-1,1]){B.tube(x+q*.72,0,z+.06,.05,.05,.38,'#33323a',0,{n:6});B.tube(x+q*.72,.38,z+.06,.2,.2,.07,'#e8483c',0,{n:10});}B.tube(x-.2,.7,z+.16,.055,.075,.17,'#ffd834',0,{n:8});B.tube(x+.18,.7,z+.18,.055,.075,.17,'#ff8fb0',0,{n:8});parasol(B,x,.64,z-.02,.86,a,'#fff4d6');}
/** An ice cream cone with two scoops, standing at x,y,z. */
export function buildCone(B,x,y,z,s=1){B.tube(x,y,z,.03*s,.26*s,.62*s,'#d9964a',K.WOOD,{n:12});B.ball(x,y+.72*s,z,.3*s,.26*s,.3*s,'#ff9fc0',0,{n:14,m:9});B.ball(x,y+1.04*s,z,.25*s,.24*s,.25*s,'#fff2b0',0,{n:14,m:9});B.ball(x,y+1.3*s,z,.075*s,.075*s,.075*s,'#d8372c');}
/** The delivery bike, seen from the side, with a crate of lemonade. `f` is the way it points along x. */
export function buildBike(B,x,z,f=1){
  const bar=(x0,y0,x1,y1,r=.035,c='#e8483c')=>B.with(mul(move(x+f*x0,y0,z),turnZ(-Math.atan2(f*(x1-x0),y1-y0))),()=>B.tube(0,0,0,r,r,Math.hypot(x1-x0,y1-y0),c,0,{n:6}));
  for(const w of [-.58,.6])B.with(mul(move(x+f*w,.34,z-.03),turnX(Math.PI/2)),()=>{B.tube(0,0,0,.34,.34,.06,'#33262a',0,{n:18,lid:'#33262a'});B.tube(0,-.01,0,.27,.27,.08,'#dfe6ea',0,{n:18,lid:'#dfe6ea'});B.tube(0,-.02,0,.07,.07,.1,'#33262a',0,{n:8});});
  bar(-.58,.34,0,.3);bar(-.58,.34,-.2,.86);bar(0,.3,-.24,.98);bar(0,.3,.44,.86);bar(-.2,.84,.44,.86);bar(.6,.34,.4,1.06);B.box(x-f*.25,.98,z,.3,.07,.16,'#33262a');B.box(x+f*.38,1.06,z,.06,.05,.5,'#33262a');
  B.box(x+f*.76,.72,z,.52,.4,.5,'#b9702f',K.WOOD,{lid:'#5f3819'});for(const [a,b] of [[-.13,-.11],[.13,-.11],[-.13,.12],[.13,.12]])B.tube(x+f*.76+a,.86,z+b,.08,.1,.36,'#ffdf3c',0,{n:8,lid:'#eaf8ff'});
}
/** What you add to your own shop: tables on both sides of the pavement, an ice cream counter and a bike by the door. */
function extras(B,side,has){
  if(has('tables')){buildTable(B,-side*5.5,1.15);buildTable(B,-side*1.35,4.5,'#e8483c');buildTable(B,side*1.3,4.6,'#2f73d0');}
  if(has('gelato')){B.box(-side*3.05,2.42,.62,.5,.08,.7,'#77504b');buildCone(B,-side*3.05,2.5,.78,1.15);B.box(side*1.42,1.24,.58,.78,.2,.4,'#eaf8ff');B.part(()=>['#ff9fc0','#fff2b0','#a7e0b4'].forEach((c,i)=>B.ball(side*1.42-.25+i*.25,1.45,.58,.12,.08,.16,c,0,{n:9,m:6})));}
  if(has('bike'))buildBike(B,side*5.35,1.2,side);
}
/** Only the things that run out, so they can change while the stand stays as it is. */
export function buildGoods(upgrades,side,v){const B=new Build();B.n=5;goods(B,upgrades,side,v);return B.arrays();}
export function buildStand(upgrades,side=1,stock={}){
  const B=new Build(),has=id=>upgrades.includes(id),shop=has('shop'),van=!shop&&has('van'),kiosk=has('kiosk')||van||shop;B.n=20;
  if(shop){front(B,side,has('kiosk'),has('awning'));extras(B,side,has);}
  else if(van)camper(B,side,has('kiosk'),has('awning'));
  else if(!kiosk){
    B.box(0,.42,0,1.6,.72,.95,GOLD,K.WOOD);B.box(0,1.12,0,1.78,.12,1.12,'#ffe07a',0);B.box(0,.4,0,1.68,.1,1.02,DEEP);crest(B,0,.76,.49,1.15);
    for(const x of [-.72,.72])B.box(x,.5,.49,.09,.62,.05,DEEP);
    B.with(mul(move(side*.88,.36,.0),turnZ(Math.PI/2)),()=>{B.tube(0,-.06,0,.38,.38,.12,'#33262a',0,{n:18});B.tube(0,-.08,0,.28,.28,.16,'#ffc928',0,{n:16});B.tube(0,-.1,0,.09,.09,.2,'#33262a',0,{n:8});});
    B.box(-side*.68,0,.32,.12,.42,.12,'#8a4a26');B.box(-side*.68,0,-.32,.12,.42,.12,'#8a4a26');
    if(!has('awning')){B.tube(-side*.45,1.2,-.3,.045,.045,1.35,'#8a4a26',0,{n:6});B.tube(-side*.45,2.3,-.3,1.02,.05,.5,'#2a62c4',0,{n:16,cols:['#2a62c4','#2a62c4','#ffd02e','#ffd02e'],scallop:.12});B.ball(-side*.45,2.83,-.3,.07,.08,.07,'#ffd02e');}
  }else{
    B.box(0,0,-.35,3.1,.12,1.9,'#a4602f',K.WOOD);B.box(0,.1,.45,2.9,1.02,.36,'#f5bd61',K.WOOD);B.box(0,.24,.64,2.5,.72,.04,'#2c8a80',K.SIDING);B.box(0,1.12,.5,3.1,.12,.62,'#ffe9a8');crest(B,0,.62,.69,1.4);
    for(const x of [-1.38,1.38]){B.box(x,.1,-.35,.16,1.02,1.4,'#f5bd61',K.WOOD);for(const z of [.45,-1.15])B.box(x,.1,z,.14,has('awning')?3:2.5,.14,'#80524f');}
    B.box(0,.1,-1.2,2.9,2.45,.1,'#ffe9a8',K.SIDING);B.box(0,1.45,-1.12,2.2,.07,.24,'#80524f');for(let i=0;i<5;i++)B.tube(-.9+i*.45,1.52,-1.1,.08,.08,.24,i%2?'#ffdf3c':'#fff7e0',0,{n:7});
    if(!has('awning')){B.box(0,2.6,-.35,3.3,.16,2,'#ffe9a8');B.box(0,2.5,.66,3.3,.22,.06,'#e98058');}
  }
  if(has('awning')&&!van&&!shop){
    const w=kiosk?3.7:3.3,y=3,z0=-1.25,z1=1.05,id=B.next();
    if(!kiosk)for(const x of [-1.45,1.45])for(const z of [-.95,.75])B.box(x,0,z,.1,y+.2,.1,'#815456');
    B.face([[-w/2,y-.18,z1],[w/2,y-.18,z1],[w/2,y+.55,-.15],[-w/2,y+.55,-.15]],'#f36f61',K.STRIPE,{id});B.face([[-w/2,y+.1,z0],[w/2,y+.1,z0],[w/2,y+.55,-.15],[-w/2,y+.55,-.15]],'#f36f61',K.STRIPE,{id});
    B.face([[-w/2,y-.42,z1],[w/2,y-.42,z1],[w/2,y-.18,z1],[-w/2,y-.18,z1]],'#f36f61',K.STRIPE);for(const x of [-w/2,w/2])B.face([[x,y-.18,z1],[x,y+.55,-.15],[x,y+.1,z0]],'#ffcf69');
  }
  if(has('sign')){const y=shop?3.05:van?2.75:has('awning')?3.55:2.95,z=shop?.5:van?-.1:has('awning')?0:kiosk?.45:-.55;
    for(const x of [-1.2,1.2]){const from=shop?2.95:van?2.4:has('awning')?3.2:kiosk?2.6:0;B.box(x,from,z-.08,.09,y+.3-from,.09,'#77504b');};
    B.box(0,y,z,3.5,.78,.14,'#754360');B.box(0,y+.08,z+.05,3.34,.62,.08,'#2c8666');B.word('LEMONADE',0,y+.17,z+.1,.42,'#fff27a',K.NEON);
    B.part(()=>{for(let i=0;i<9;i++)for(const q of [0,.78])B.box(-1.68+i*.42,y+q-.05,z+.08,.1,.1,.08,'#ffe36b',K.LAMP);},0);}
  if(has('radio')){const x=-side*(kiosk?1.32:.05),z=kiosk?.52:-.32,y=1.24;B.box(x,y,z,.42,.26,.16,'#e8483c');for(const q of [-.12,.12])B.with(mul(move(x+q,y+.13,z+.08),turnX(Math.PI/2)),()=>B.tube(0,0,0,.075,.075,.02,'#33323a',K.JUICE,{n:9,id:0}));B.box(x,y+.26,z,.3,.05,.05,'#33323a');}
  if(has('card')){const x=kiosk?side*.8:side*.22,z=kiosk?.68:.42;B.with(mul(move(x,1.24,z),turnX(-.5)),()=>{B.box(0,.02,0,.17,.27,.06,'#2f3d57');B.box(0,.17,.035,.12,.08,.02,'#8fe0d2',0,{id:0});});}
  if(has('glass')){const x0=kiosk?-side*.05:-side*.2,z=kiosk?.62:.44;for(let i=0;i<3;i++){const x=x0-side*i*.17*(kiosk?-.55:1);B.part(()=>{B.tube(x,1.24,z,.055,.02,.05,'#e9f6ff',0,{n:7});B.tube(x,1.29,z,.02,.075,.17,'#ffd834',0,{n:8});B.ball(x+.06,1.47,z,.035,.045,.03,'#e8483c',0,{n:6,m:4});});}}
  if(has('lights')){const y=shop?2.75:van?2.55:kiosk?2.75:2.35,z=shop?1.75:van?1.3:1.2,w=shop?3.4:van?1.9:2,P=[[-w,z],[w,z]];
    if(!shop)for(const [x,q] of P)B.box(x,0,q,.07,y+.05,.07,'#77504b');else for(const [x,q] of P)B.box(x,y,q-.75,.05,.05,1.5,'#77504b');
    B.part(()=>{for(let i=0;i<=12;i++){const t=i/12,x=-w+2*w*t,dip=Math.sin(t*Math.PI)*.34;B.ball(x,y-dip-.07,z,.075,.09,.075,['#ffe36b','#ff8fb0','#8fe0ff','#a8f08a'][i%4],K.LAMP,{n:6,m:4});if(i<12){const d2=Math.sin((i+1)/12*Math.PI)*.34;B.face([[x,y-dip,z],[x+w/6,y-d2,z],[x+w/6,y-d2+.03,z],[x,y-dip+.03,z]],'#33323a',0,{id:0});}}},0);}
  if(has('blender')){const x=kiosk?side*1.15:side*.55,y=1.24,z=kiosk?.45:.05;B.box(x,y,z,.3,.16,.3,'#467c86',K.JUICE);B.part(()=>{B.tube(x,y+.16,z,.1,.15,.32,'#ffb52e',K.JUICE,{n:9});B.tube(x,y+.48,z,.16,.14,.07,'#e8483c',K.JUICE,{n:9});});}
  if(has('cooler')){const x=-side*(shop?2.5:van?2.65:2.05),z=shop?.75:.35;B.box(x,0,z,1,.55,.62,'#66c5df');B.box(x,.55,z,1.06,.16,.68,'#eaf8f6');B.box(x,.18,z+.32,.4,.22,.03,'#f6f8ef',0,{id:0});B.box(x,.2,z+.34,.12,.18,.03,'#3a9fd0',0,{id:0});}
  if(has('fridge')){const x=-side*(shop?-1.05:van?2.7:2.1),z=shop?-1.6:-.7;B.box(x,0,z,.95,1.85,.75,'#fff5d9');B.box(x,.55,z+.39,.7,1.1,.04,'#8fe0d2',K.GLASS);B.part(()=>{for(let i=0;i<6;i++)lemon(B,x-.2+(i%3)*.2,.75+(i>2?.45:0),z+.43,.75);},0);B.box(x+.38,.8,z+.42,.05,.5,.05,'#f7bf59');}
  if(stock)goods(B,upgrades,side,levels(stock));
  return B.arrays();
}
