/* Street furniture, plants, houses and cars. Everything faces +z, which is down and to the left on screen. */
import {K,dice,turnX,turnZ,move,mul} from './build.mjs';
const TAU=Math.PI*2,INK='#26343a',IRON='#1f4a44',STONE='#cfc4b4',WOOD='#a85a2a';

export function tree(B,x,z,s=1,seed=1){const r=dice(seed*7919+13);
  B.at(x,0,z,r()*TAU,()=>{
    B.part(()=>{B.tube(0,0,0,.26,.16,1.7,'#8a4a22',K.WOOD,{n:7});for(let i=0;i<4;i++){const a=i*TAU/4+.4;B.with(mul(move(Math.cos(a)*.16,0,Math.sin(a)*.16),turnZ(-Math.cos(a)*.7)),()=>B.tube(0,0,0,.11,.05,.35,'#7a3f1d',0,{n:5}));}});
    B.part(()=>{B.ball(0,2.55,0,1.15,1,1.15,'#3fae1f',K.LEAF,{n:12,m:8});
      for(let i=0;i<7;i++){const a=i*TAU/7+r()*.5,h=1.95+(i%2)*.75+r()*.2;B.ball(Math.cos(a)*.82,h,Math.sin(a)*.82,.62+r()*.12,.55,.62+r()*.12,'#3fae1f',K.LEAF,{n:9,m:6});}
      B.ball(.1,3.35,0,.68,.52,.68,'#46b723',K.LEAF,{n:9,m:6});});
  },s);
}
export function bush(B,x,z,s=1,k=K.LEAF,seed=3){const r=dice(seed*331+7);B.part(()=>{for(let i=0;i<4;i++){const a=i*TAU/4+r();B.ball(x+Math.cos(a)*.28*s,.3*s,z+Math.sin(a)*.28*s,.4*s,.38*s,.4*s,'#37a01f',k,{n:8,m:5});}});}
export function cone(B,x,y,z,s=1){B.part(()=>{B.tube(x,y,z,.36*s,.24*s,.5*s,'#2f8f2a',K.LEAF,{n:9});B.tube(x,y+.42*s,z,.3*s,.03,.85*s,'#339a2b',K.LEAF,{n:9});});}
/** A clipped hedge from corner to corner. */
export function hedge(B,x0,z0,x1,z1,h=.75,k=K.LEAF){B.box((x0+x1)/2,0,(z0+z1)/2,x1-x0,h,z1-z0,'#3aa821',k,{top:[.96,.94]});}
export function planter(B,x,z,w,d,k=K.WHITE,h=.42,col=STONE){B.box(x,0,z,w,h,d,col,K.STONE);B.box(x,h-.02,z,w-.2,.34,d-.2,'#35a01f',k,{top:[.85,.8]});}
export function treeBox(B,x,z,s=.8,seed=5){B.box(x,0,z,1.2,.4,1.2,STONE,K.STONE);B.box(x,.38,z,1,.16,1,'#35a01f',K.LEAF);tree(B,x,z,s,seed);}
export function palm(B,x,z,s=1,seed=2){const r=dice(seed*97+5);
  B.at(x,0,z,r()*TAU,()=>{B.part(()=>{for(let i=0;i<8;i++)B.tube(i*i*.008,i*.44,0,.21-i*.01,.15-i*.007,.46,i%2?'#a86a35':'#8f5527',0,{n:7});});
    B.part(()=>{for(let i=0;i<9;i++){const a=i*TAU/9;B.at(.5,3.5,0,a,()=>{let py=0,pz=0,w=.1;for(let j=1;j<=5;j++){const z2=j*.36,y2=.32*Math.sin(j*.8)-j*j*.055,w2=[0,.26,.32,.29,.2,.03][j];
        for(const q of [1,-1])B.face([[0,py+.04,pz],[q*w,py-.1,pz],[q*w2,y2-.1,z2],[0,y2+.04,z2]],i%2?'#2f9c33':'#46b83a',K.LEAF);
        py=y2;pz=z2;w=w2;}});}});
    B.ball(.5,3.4,.16,.14,.14,.14,'#7a4a22');B.ball(.62,3.38,-.1,.14,.14,.14,'#7a4a22');},s);
}
export function lamp(B,x,z,blue){
  B.tube(x,0,z,.17,.1,.3,IRON,0,{n:8});B.tube(x,.28,z,.06,.05,2.3,IRON,0,{n:6});
  B.box(x,2.56,z,.3,.42,.3,blue?'#cfe9ff':'#fff0b8',K.LAMP,{top:[1.3,1.3]});B.tube(x,2.98,z,.3,.04,.24,IRON,0,{n:4});
  B.lamps.push(B.spot(x,2.5,z));
}
export function bench(B,x,z,ry=0){B.at(x,0,z,ry,()=>{for(const q of [-.65,.65]){B.box(q,0,0,.09,.45,.5,INK);B.box(q,.45,-.22,.09,.5,.09,INK);}
  B.part(()=>{for(let i=0;i<3;i++)B.box(0,.45,-.14+i*.17,1.6,.07,.13,WOOD);});B.part(()=>{for(let i=0;i<3;i++)B.box(0,.62+i*.15,-.25,1.6,.11,.06,WOOD);});});}
export function rail(B,x0,z0,x1,z1,h=.75,col='#26443f'){
  const L=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(L/.3));
  B.at(x0,0,z0,Math.atan2(-(z1-z0),x1-x0),()=>B.part(()=>{B.box(L/2,h-.06,0,L,.07,.07,col);B.box(L/2,.12,0,L,.06,.06,col);for(let i=0;i<=n;i++)B.box(i*L/n,0,0,.05,h+(i%4?0:.12),.05,col);}));
}
export function fence(B,x0,z0,x1,z1,col='#f6f4ec',h=.8,gap=.24){
  const L=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(L/gap));
  B.at(x0,0,z0,Math.atan2(-(z1-z0),x1-x0),()=>B.part(()=>{B.box(L/2,.25,0,L,.08,.05,col);B.box(L/2,h-.25,0,L,.08,.05,col);for(let i=0;i<=n;i++)B.box(i*L/n,0,.04,gap*.62,h,.05,col,0,{top:[.5,1]});}));
}
export function fountain(B,x,z,s=1,square){B.at(x,0,z,0,()=>{const n=square?8:20;
  B.tube(0,0,0,1.75,1.75,.55,'#d9cdbb',K.STONE,{n,lid:'#e9dfce'});B.tube(0,.5,0,1.5,1.5,.08,'#2f9fe8',K.WATER,{n,lid:'#2f9fe8'});
  B.tube(0,.5,0,.3,.2,.85,'#cbbfae',K.STONE,{n:8});B.tube(0,1.3,0,.25,.82,.2,'#d9cdbb',K.STONE,{n:14,lid:'#7fd2ff',lidK:K.WATER});
  B.tube(0,.56,0,.95,.8,.86,'#bfeaff',K.FALL,{n:14,open:true,id:0});
  B.tube(0,1.5,0,.14,.1,.5,'#cbbfae',K.STONE,{n:8});B.tube(0,2,0,.12,.4,.12,'#d9cdbb',K.STONE,{n:12,lid:'#a5e2ff',lidK:K.WATER});
  B.tube(0,1.55,0,.5,.38,.52,'#d2f1ff',K.FALL,{n:12,open:true,id:0});B.tube(0,2.1,0,.12,.02,.75,'#eefaff',K.FALL,{n:7,id:0});},s);}
/** A window on a wall facing +z. (x, y) is the middle of its sill. */
export function win(B,x,y,z,w,h,o={}){const f=o.frame||'#fbf7ec';
  B.box(x,y-.07,z+.04,w+.2,h+.14,.08,f);B.face([[x-w/2,y,z+.09],[x+w/2,y,z+.09],[x+w/2,y+h,z+.09],[x-w/2,y+h,z+.09]],'#3f97ea',K.GLASS);
  if(!o.bare)B.part(()=>{B.box(x,y,z+.1,.06,h,.04,f);B.box(x,y+h*.5,z+.1,w,.06,.04,f);},0);
  if(o.flowers){B.box(x,y-.3,z+.22,w+.2,.24,.32,o.box||'#8a4a26',K.WOOD);B.box(x,y-.08,z+.22,w+.12,.22,.28,'#35a01f',o.flowers===1?K.WHITE:o.flowers);}
}
export function door(B,x,z,col,o={}){const h=o.h||1.75,w=o.w||.85;B.box(x,.12,z+.04,w+.24,h+.12,.08,o.frame||'#fbf7ec');B.box(x,.12,z+.08,w,h,.08,col,o.glass?K.GLASS:0);
  if(!o.glass){B.part(()=>{B.box(x-w*.2,.95,z+.14,w*.26,.7,.02,'#ffffff');B.box(x+w*.2,.95,z+.14,w*.26,.7,.02,'#ffffff');},0);}else B.box(x,.12,z+.12,.05,h,.06,'#f2ead8',0,{id:0});
  B.box(x,0,z+.45,w+.5,.14,.7,'#d8cfc0',K.STONE);}
export function awning(B,x,y,z,w,col,o={}){const d=o.d||.85,h=o.h||.5,k=o.plain?0:K.STRIPE,id=B.next();
  B.face([[x-w/2,y,z+d],[x+w/2,y,z+d],[x+w/2,y+h,z],[x-w/2,y+h,z]],col,k,{id});B.face([[x-w/2,y-.2,z+d],[x+w/2,y-.2,z+d],[x+w/2,y,z+d],[x-w/2,y,z+d]],col,k,{id});
  for(const q of [-1,1])B.face([[x+q*w/2,y,z],[x+q*w/2,y,z+d],[x+q*w/2,y+h,z]],col);}
/** Flat-roofed shop. Its front faces +z and, with `o.side`, +x as well. */
export function shop(B,x,z,w,d,h,wall,k,o={}){
  B.box(x,0,z,w,h,d,wall,k);B.box(x,h,z,w+.3,.35,d+.3,'#e9dcc3',K.STONE);B.box(x,h+.3,z,w-.2,.08,d-.2,'#6b6875',K.ROAD);
  B.box(x,0,z,w+.12,.35,d+.12,'#c9b89f',K.STONE);
  B.box(x-w*.2,h+.36,z-d*.12,.9,.5,.8,'#b9bcc4',K.METAL);
  const front=(W,awn,D)=>{const n=Math.max(1,Math.round(W/2.3)),s=W/n;for(let i=0;i<n;i++){const X=-W/2+s*(i+.5);
      if(o.door===i&&!D)door(B,X,0,'#2d7a5a',{glass:true,h:1.9,w:1});else win(B,X,.55,0,s*.72,1.45,{bare:true,frame:o.frame});
      for(let f=1;f<(o.floors||1);f++)win(B,X,.6+f*2.55,0,s*.42,1.35,{flowers:o.flowers,frame:o.frame,box:'#4c5a55'});}
    if(awn)awning(B,0,2.15,.04,W-.4,awn,{plain:o.plainAwning});};
  B.at(x,0,z+d/2,0,()=>front(w,o.awning,0));if(o.side!==false)B.at(x+w/2,0,z,Math.PI/2,()=>front(d,o.awning2||o.awning,1));
}
export function chimney(B,x,y,z){B.box(x,y,z,.65,1.5,.65,'#b1492f',K.BRICK);B.box(x,y+1.5,z,.8,.18,.8,'#7b7f88');B.box(x,y+1.6,z,.4,.12,.4,'#33323a');}
export function mailbox(B,x,z,ry=0){B.at(x,0,z,ry,()=>{B.box(0,0,0,.11,.85,.11,'#6c3f22');B.part(()=>{B.box(0,.85,0,.32,.26,.56,'#c3ccd6');B.with(mul(move(0,1.11,-.28),turnX(Math.PI/2)),()=>B.tube(0,0,0,.16,.16,.56,'#d6dee6',0,{n:10}));});B.box(.19,1,.05,.04,.34,.08,'#e23b36');});}
export function car(B,col,o={}){
  B.part(()=>{B.box(0,.28,0,1.5,.5,3.3,col,0,{top:[.96,.97]});});
  B.part(()=>{B.box(0,.78,-.2,1.36,.52,1.9,'#3f8fd8',K.GLASS,{top:[.82,.72],lid:col,lidK:0});});
  B.box(0,1.29,-.2,1.14,.06,1.4,col,0,{id:0});
  for(const x of [-.72,.72])for(const z of [-1.02,1.05])B.with(mul(move(x-(x>0?-.02:.02),.32,z),turnZ(Math.PI/2)),()=>{B.tube(0,-.11,0,.32,.32,.22,'#23232b',0,{n:12,lid:'#c9ced6'});B.tube(0,.1,0,.32,.32,.02,'#23232b',0,{n:12,lid:'#23232b'});B.tube(0,-.13,0,.16,.16,.27,'#d6dbe2',0,{n:8});});
  B.part(()=>{for(const x of [-.5,.5]){B.box(x,.5,1.63,.3,.16,.06,'#fff6c8',K.LAMP);B.box(x,.5,-1.63,.3,.14,.06,'#e23b36');}B.box(0,.36,1.64,.6,.12,.05,'#2b2b33');},0);
}
export function parasol(B,x,z,a,b,h=2.1,r=1.15){B.tube(x,0,z,.045,.045,h,'#f3efe4',0,{n:6});B.tube(x,h-.12,z,r,.05,.55,a,0,{n:16,cols:[a,a,b,b],scallop:.1});B.ball(x,h+.46,z,.07,.07,.07,b);}
export function lounger(B,x,z,ry,a='#2f73d0'){B.at(x,0,z,ry,()=>{B.part(()=>{for(const q of [-.36,.36]){B.box(q,0,.7,.07,.38,.07,WOOD);B.box(q,0,-.35,.07,.4,.07,WOOD);B.box(q,.34,.2,.07,.07,1.3,WOOD);}});
  B.box(0,.38,.25,.66,.07,1.15,a,K.STRIPE);B.with(mul(move(0,.4,-.3),turnX(-.65)),()=>B.box(0,0,0,.66,1,.07,a,K.STRIPE));});}
export function rock(B,x,z,s,seed=1){const r=dice(seed*51+3);B.at(x,0,z,r()*TAU,()=>B.tube(0,-.1,0,.8*s,.35*s,.9*s,'#8d8f98',K.STONE,{n:6}));}
export function zebra(B,x0,z0,x1,z1,along){const n=Math.round((along==='x'?x1-x0:z1-z0)/.75);for(let i=0;i<n;i++){const t=i*.75+.12;along==='x'?B.mark(x0+t,z0,x0+t+.42,z1):B.mark(x0,z0+t,x1,z0+t+.42);}}
export function manhole(B,x,z){B.tube(x,.02,z,.42,.42,.02,'#5a5862',0,{n:14,id:0});B.tube(x,.045,z,.32,.32,.01,'#403e48',0,{n:14,id:0});}
