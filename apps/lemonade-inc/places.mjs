/* The six places, laid out around the stand, which is always at 0, 0.
   On screen +x runs down to the right, +z down to the left. Paths start by the stand and lead off the screen. */
import {Build,K,dice,move,mul,turnX,turnZ} from './build.mjs';
import * as P from './props.mjs';
const H=Math.PI/2,FAR=46;
const grassy=B=>B.flat(-FAR,-FAR,FAR,FAR,0,'#3dbb2c',K.GRASS,{id:0});
const slab=(B,x0,z0,x1,z1,k=K.PAVE,col='#dccfbd',h=.09)=>B.box((x0+x1)/2,0,(z0+z1)/2,x1-x0,h,z1-z0,col,k);
const road=(B,x0,z0,x1,z1)=>B.flat(x0,z0,x1,z1,.015,'#4b4954',K.ROAD,{id:41});
const lawn=(B,x0,z0,x1,z1)=>B.box((x0+x1)/2,0,(z0+z1)/2,x1-x0,.13,z1-z0,'#3dbb2c',K.GRASS);

function suburbs(B){
  grassy(B);
  road(B,-FAR,-9,FAR,-4.4);road(B,4,-5,8.4,FAR);
  slab(B,-FAR,-4.4,4,-2.8);slab(B,2.2,-2.8,4,FAR);slab(B,8.4,-4.4,FAR,-2.8);slab(B,8.4,-2.8,10,FAR);slab(B,-FAR,-10.6,FAR,-9);
  for(let i=-8;i<8;i++)if(i<1||i>3)B.mark(i*3-1,-6.76,i*3+.6,-6.66,'#77747f');for(let i=0;i<8;i++)B.mark(6.15,i*3-2,6.25,i*3-.4,'#77747f');
  P.manhole(B,5.6,2.4);
  // Blue house with a red roof
  B.at(-6.4,0,2.6,0,()=>{B.box(0,0,0,5,.3,5.6,'#a9a39a',K.STONE);
    B.at(0,0,0,H,()=>{B.box(0,.25,0,5.4,4.1,4.8,'#3f7fd0',K.SIDING);B.at(0,.25,0,0,()=>B.gable(5.4,4.8,4.1,2.2,'#b83a2b','#3f7fd0'));
      for(const x of [-1.6,1.55]){P.win(B,x,2.75,2.4,.95,1.15);}P.win(B,1.5,.75,2.4,1.5,1.25,{flowers:K.PINK});
      P.door(B,-1.3,2.4,'#7c3f22');B.box(-1.3,0,3.1,1.7,.2,1.3,'#c9c1b4',K.STONE);for(const x of [-2,-.6])B.box(x,.2,3.6,.14,1.95,.14,'#fbf7ec');B.at(-1.3,2.15,3.05,H,()=>B.gable(1.3,1.7,0,.6,'#b83a2b','#3f7fd0',{over:.18}));});
    P.win(B,-1.1,.8,2.7,1.1,1.25,{flowers:K.WHITE});P.win(B,1.1,.8,2.7,1.1,1.25);P.win(B,0,2.9,2.7,1,1.15);});
  slab(B,-3.2,3.35,2.2,4.5,K.PAVE,'#d2c8ba',.07);
  P.fence(B,-3.6,-2.2,1,-2.2);P.bush(B,-3.2,-1.4,1,K.PINK);P.bush(B,-2.3,-1.5,.9);P.bush(B,-3.3,5.4,1.1,K.PINK,4);P.bush(B,-3.2,.2,.8,K.WHITE,6);
  P.tree(B,-1.6,9,1.1,3);P.tree(B,-9.5,-1.6,1,8);P.hedge(B,-1.4,5.4,1.6,6.2,.7);P.hedge(B,-5,11.5,1.6,12.3,.8);
  // Orange house over the road
  B.at(-1.6,0,-15.2,0,()=>{B.box(0,0,0,7.4,3.4,4.8,'#e08a3c',K.BRICK);B.at(0,0,0,0,()=>B.gable(7.4,4.8,3.4,2,'#2c7a4c','#e08a3c',{wallK:K.BRICK}));
    P.door(B,-.6,2.4,'#1f8a78');P.win(B,-2.5,.9,2.4,1.3,1.3,{flowers:K.WHITE});P.win(B,1.9,.9,2.4,1.6,1.3,{flowers:K.PINK});B.at(3.7,0,0,H,()=>P.win(B,0,.9,0,1.4,1.3));});
  slab(B,-2.8,-12.6,-1.6,-10.6,K.PAVE,'#d2c8ba',.07);P.hedge(B,-9,-11.8,-3.4,-11,.85);P.hedge(B,-1,-12.4,2.2,-11.7,.6,K.WHITE);P.mailbox(B,-.4,-11.2);
  P.tree(B,-7.4,-14,1.15,5);P.tree(B,4.6,-15,1.05,7);P.hedge(B,3,-11.9,3.8,-20,.95);P.hedge(B,5.4,-12,12,-11.2,.9);P.tree(B,9.5,-13.6,1.1,9);P.tree(B,-13.5,-12.6,1.1,2);
  P.tree(B,14,-14,1.2,12);P.fence(B,12,-16,20,-16,'#b5652f',1.2,.3);
  // Yellow house with a blue roof
  B.at(14.4,0,3.4,0,()=>{B.at(0,0,0,H,()=>{B.box(0,0,0,6.8,3.1,5,'#f0c65a',K.SIDING);B.gable(6.8,5,3.1,2.2,'#3a6fa6','#f0c65a');
      P.win(B,-2,.8,2.5,1.4,1.3,{flowers:K.PINK});P.win(B,2,.8,2.5,1.4,1.3,{flowers:K.WHITE});P.door(B,0,2.5,'#8a4a26');P.chimney(B,2.2,4,-.6);
      for(const x of [-1.5,1.5])B.at(x,3.3,1.55,0,()=>{B.box(0,0,0,1.2,1,1.3,'#f0c65a',K.SIDING);P.win(B,0,.15,.65,.7,.75);B.at(0,0,0,H,()=>B.gable(1.4,1.2,1,.6,'#3a6fa6','#f0c65a',{over:.15}));});});
    for(const x of [-1.2,1.2])P.win(B,x,.8,3.4,1.2,1.3);});
  P.fence(B,10.4,9.4,18,9.4,'#b5652f',1,.3);P.tree(B,11.6,8.2,1,15);P.bush(B,10.9,-1.6,1,K.PINK,8);P.hedge(B,10.4,-2.4,18,-1.7,.7);P.tree(B,12,14,1.1,21);
  P.mailbox(B,10.7,.9,H);P.tree(B,-13,5,1.2,31);P.tree(B,-6,15,1.1,33);
  return{side:-1,face:H,view:[2.6,.5],paths:[[[2.95,0],[2.95,20]],[[2.95,0],[2.95,-3.6],[-26,-3.6]]],out:.65,
    cars:[{from:[-26,-7.8],to:[26,-7.8],col:'#e2483a',every:11,at:2},{from:[26,-5.6],to:[-26,-5.6],col:'#3b86d8',every:13,at:8}]};
}
function park(B){
  grassy(B);const FX=5.4,FZ=-5.4;
  slab(B,-FAR,1.6,FAR,3.8);slab(B,FX-1.1,3.8,FX+1.1,FAR);slab(B,FX-1.1,-FAR,FX+1.1,1.6);slab(B,FX,FZ-1.1,FAR,FZ+1.1);slab(B,-1.7,-1.4,1.7,1.7);
  slab(B,-FAR,-9.6,FX,-8);
  B.tube(FX,0,FZ,4.3,4.3,.11,'#dccfbd',K.PAVE,{n:32});B.tube(FX,.1,FZ,3.1,3.05,.34,'#36a31f',K.WHITE,{n:26});B.tube(FX,.1,FZ,2.5,2.5,.36,'#36a31f',K.PINK,{n:24});
  P.fountain(B,FX,FZ,1.25);
  // Pond
  B.part(()=>{B.tube(-1,.02,-15,5.4,5.4,.02,'#2f9fe8',K.WATER,{n:26});B.tube(3.5,.02,-16.5,4.6,4.6,.02,'#2f9fe8',K.WATER,{n:22});});
  const r=dice(41);for(let i=0;i<20;i++){const a=.1+i*.17;P.rock(B,-1+Math.cos(a)*5.5,-15+Math.sin(a)*5.5,.42+r()*.35,i+1);}for(let i=0;i<7;i++){const a=.15+i*.2;P.rock(B,3.7+Math.cos(a)*4.7,-16.3+Math.sin(a)*4.7,.4+r()*.3,i+40);}
  for(const [x,z] of [[-2,-13],[0,-12.6],[1.2,-14.4]])B.tube(x,.05,z,.34,.34,.03,'#4fbf3a',0,{n:9});
  for(const [x,z] of [[-1.1,-13.6],[-.3,-13.1]]){B.part(()=>{B.ball(x,.18,z,.3,.18,.2,'#fff7e6');B.ball(x+.22,.42,z,.13,.13,.13,'#fff7e6');B.box(x+.37,.37,z,.12,.05,.08,'#f59a23');});}
  P.hedge(B,-4.6,-3.2,-.4,-2.4,.8);P.bush(B,-2.6,-.7,1,K.PINK);P.bush(B,-2.9,.5,.9,K.WHITE,5);P.bush(B,2.6,-1.6,1,K.PINK,9);
  P.tree(B,-6.6,-1.6,1.15,2);P.tree(B,-5.2,-5.6,1.1,4);P.tree(B,-10.5,-4.5,1.2,6);P.tree(B,-.8,-6.1,1.15,8);P.tree(B,-9,-12,1.2,10);P.tree(B,-11.5,.2,1.1,14);
  P.tree(B,11,6.4,1.2,3);P.tree(B,13.4,8.4,1.1,5);P.tree(B,1.6,13.5,1.2,12);P.tree(B,-4.4,8.8,1.15,13);P.tree(B,-8.4,6.4,1.1,15);P.tree(B,15,-11,1.15,18);P.tree(B,16,1,1.1,19);
  P.lamp(B,-3.4,1.1);P.lamp(B,2.6,-3.3);P.lamp(B,3.6,-10.3);P.lamp(B,9.9,-3.6);P.lamp(B,-6.4,-7.5);P.lamp(B,7.2,4.4);
  P.bench(B,1.2,-9.9,0);P.bush(B,-.4,-10.2,1,K.PINK,3);P.bush(B,2.7,-10.2,.9,K.WHITE,3);P.bench(B,8.6,-9.2,-.75);P.bench(B,9.2,-1.6,-2.3);P.bush(B,10.6,-2,1.1,K.PINK,7);P.bush(B,8.3,-.6,1.1,K.WHITE,2);P.bench(B,-6.2,1.1,0);
  P.hedge(B,-13,-7.6,-7.2,-6.8,.8);P.hedge(B,-9,4.2,-3.4,5,.7,K.WHITE);P.hedge(B,8,4.4,14,5.2,.7,K.PINK);P.hedge(B,-1,4.3,3.6,5,.55,K.PINK);
  for(const x of [3.9,6.9])  {B.box(x,0,10.4,.8,1.4,.8,'#b98a72',K.BRICK);B.box(x,1.4,10.4,1,.2,1,'#d9cdbb');}P.rail(B,-6,10.4,3.5,10.4,.95);P.rail(B,7.3,10.4,17,10.4,.95);
  return{side:1,face:0,view:[2.7,.6],paths:[[[0,2.55],[-24,2.55]],[[0,2.55],[24,2.55]]],out:.75,cars:[]};
}
function beach(B){
  B.flat(-FAR,4,FAR,FAR,0,'#f4d387',K.SHORE,{id:0});B.flat(-FAR,-FAR,FAR,-2.6,0,'#f0d08a',K.STONE,{id:0});
  slab(B,-FAR,-2.6,FAR,4.2);slab(B,-FAR,-.95,FAR,-.35,K.REDPAVE,'#cf6f4e',.1);slab(B,-FAR,-9,FAR,-2.6,K.PAVE,'#e3d6bf',.06);
  // Sea wall with steps
  const wall=(a,b)=>{B.box((a+b)/2,0,4.4,b-a,.42,.4,'#cbbfa9',K.STONE);B.part(()=>{for(let x=a+.4;x<b-.2;x+=1.5)B.box(x,.42,4.4,.12,.4,.12,'#a4552b');B.box((a+b)/2,.74,4.4,b-a-.3,.1,.12,'#a4552b');});for(const x of [a,b])B.box(x,0,4.4,.6,.72,.6,'#d6cbb6',K.STONE);};
  wall(-24,-8.6);wall(-6.8,4.2);wall(6,24);for(const x of [-7.7,5.1])for(let i=0;i<3;i++)B.box(x,0,4.4+i*.4,1.3,.3-i*.09,.4,'#d9cfbc',K.STONE);
  P.parasol(B,-6,6.6,'#2f73d0','#ffffff');P.lounger(B,-4.9,7,-.5);P.parasol(B,1.2,7,'#2f73d0','#ffffff');P.lounger(B,2.4,7.1,-.4);P.lounger(B,3.6,7,-.4);P.parasol(B,9.2,7.1,'#e8483c','#ffffff');P.lounger(B,10.4,7.3,-.5,'#e8483c');P.parasol(B,-13,6.6,'#f5b92e','#ffffff');P.lounger(B,-11.8,7,-.5,'#f5b92e');
  B.box(2.95,0,8.2,.6,.36,.4,'#3a8fd8',0,{lid:'#fff'});B.ball(-1.9,.28,6.6,.28,.28,.28,'#ff7a5c',K.STRIPE);
  B.at(-3.2,.04,8.9,.5,()=>B.part(()=>{for(let i=0;i<5;i++)B.at(0,0,0,i*Math.PI*.4,()=>B.face([[0,.06,0],[.08,.03,.1],[0,.03,.27],[-.08,.03,.1]],'#f07a3c'));}));
  B.at(-1.6,0,8.4,0,()=>{B.box(0,0,0,.9,.4,.7,'#e9c26e',K.STONE);for(const x of [-.3,.3])B.tube(x,.4,0,.18,.14,.35,'#e9c26e',K.STONE,{n:8});B.box(0,.4,0,.03,.75,.03,'#fff');B.box(.15,.95,0,.28,.2,.03,'#e8483c');});
  // Ice-cream shack
  B.at(3.6,0,-7,0,()=>{B.box(0,0,1.9,6.6,.32,3.4,'#a4602f',K.WOOD);B.box(.3,.2,-.9,5,2.9,3.4,'#f6d267',K.SIDING);B.at(.3,.2,-.9,0,()=>B.gable(5,3.4,2.9,1.7,'#2f74c4','#f6d267'));
    P.win(B,.2,1.25,.8,2.7,1.15,{bare:true});B.box(.2,1.1,1.05,3,.12,.5,'#fbf7ec');P.awning(B,.2,2.35,.84,3.2,'#2f86e0');B.word('ICES',.2,3.1,1.22,.6,'#ffffff');
    B.at(2.8,.2,-.9,H,()=>P.win(B,0,1,0,1.3,1.2,{flowers:K.PINK}));P.fence(B,-3.2,3.5,-.9,3.5,'#a4602f',1,.3);P.fence(B,1.5,3.5,3.2,3.5,'#a4602f',1,.3);
    for(const [x,c,s] of [[3.75,'#e8483c','#fff3df'],[4.4,'#2f86e0','#fff3df']])B.with(mul(move(x,.1,.6),turnX(-.12)),()=>{B.part(()=>{B.ball(0,1.15,0,.32,1.15,.07,c,0,{n:12,m:9});B.box(0,.25,.05,.09,1.8,.05,s);});});});
  B.at(13,0,-6,0,()=>{B.box(0,0,0,4.6,2.8,3.4,'#35b8b0',K.SIDING);B.gable(4.6,3.4,2.8,1.5,'#d8432f','#35b8b0');P.win(B,-.3,.9,1.7,2.6,1.2,{bare:true});P.awning(B,-.3,2.15,1.74,3.2,'#e8483c');B.word('SURF',-.3,2.85,2.06,.55,'#fff');});
  P.palm(B,-3.4,-3.5,1.1,2);P.palm(B,-8.6,-3.4,1.2,3);P.palm(B,-13.5,-3.5,1.1,5);P.palm(B,8.6,-4.2,1.1,7);P.palm(B,-5,-10,1.25,9);P.palm(B,9,-11,1.2,11);P.palm(B,17.5,-3,1.1,4);P.palm(B,-11,-10,1.1,14);
  P.planter(B,-3.4,-3.5,2.4,1.3);P.planter(B,-8.6,-3.4,2.6,1.4,K.PINK);P.planter(B,-13.5,-3.5,2.4,1.3);P.planter(B,8.6,-4.2,2.2,1.3,K.PINK);P.planter(B,3.4,-1.75,2.4,.9);P.planter(B,-5.8,-7,4,1.6,K.WHITE);
  P.lamp(B,-5.6,3.6);P.lamp(B,6.9,-1.8);P.lamp(B,6.9,3.6);P.lamp(B,-11,-1.8);P.lamp(B,12,3.6);P.bench(B,-3.2,3.5,Math.PI);P.bench(B,8.6,3.5,Math.PI);
  B.box(9.6,0,-2.9,.9,.5,.7,'#a4602f',K.WOOD);B.ball(9.4,.55,-2.9,.2,.18,.2,'#f8cf34');B.ball(9.8,.55,-2.8,.2,.18,.2,'#f59a23');
  for(let i=0;i<5;i++)P.rock(B,14+i*1.1,6+i%2*1.2,1.1+i%3*.3,i+3);P.bush(B,-1.2,-3.4,.9,K.PINK,3);
  return{side:1,face:0,view:[-1.1,-.1],paths:[[[0,2.15],[-24,2.15]],[[0,2.15],[24,2.15]]],out:.6,cars:[]};
}
function station(B){
  grassy(B);slab(B,-FAR,-5,FAR,4.2);road(B,-FAR,4.2,FAR,8.8);slab(B,-FAR,8.8,FAR,10.8);
  for(let i=-9;i<9;i++)B.mark(i*2.8,6.45,i*2.8+1.5,6.57,'#f3f0e8');P.zebra(B,6.2,4.3,9.2,8.7,'x');P.zebra(B,-10.4,4.3,-7.4,8.7,'x');
  // Tracks and platform
  B.flat(-FAR,-16.4,FAR,-11.6,.02,'#8f7f74',K.STONE,{id:0});for(let i=-26;i<27;i++)B.box(i*.85,.02,-13,.3,.08,2.1,'#7a4a2c',K.WOOD);for(const z of [-13.65,-12.35])B.box(0,.1,z,60,.1,.12,'#c5cbd3',K.METAL);
  slab(B,-FAR,-11.6,FAR,-9.4,K.PAVE,'#d5cabb',.4);B.box(0,.4,-11.4,60,.03,.28,'#f7c92f',0,{id:0});
  for(const x of [-9,-3,13]){for(const q of [-1.6,1.6])B.box(x+q,.4,-10.3,.16,2.4,.16,'#1f5c4a');B.box(x,2.8,-10.3,4.6,.22,2,'#2b8a63',K.STRIPE);}
  P.rail(B,-20,-9.2,1.8,-9.2,1);
  // Station house
  B.at(7,0,-6.6,0,()=>{B.box(0,0,0,8,.3,4.6,'#c9b89f',K.STONE);B.box(.6,.2,-.2,6.6,2.8,4,'#c9532f',K.BRICK);B.at(.6,.2,-.2,0,()=>B.gable(6.6,4,2.8,1.7,'#2d5673','#c9532f',{wallK:K.BRICK}));
    B.at(-1.5,.2,.4,H,()=>{B.box(0,0,0,4.6,3.7,3.4,'#c9532f',K.BRICK);B.gable(4.6,3.4,3.7,1.6,'#2d5673','#c9532f',{wallK:K.BRICK});});
    B.at(-1.5,.2,2.7,0,()=>{P.door(B,0,.02,'#5fb0ee',{glass:true,w:1.5,h:1.9});P.win(B,0,2.6,.02,1.7,1.05);B.with(mul(move(0,4.35,.02),turnX(H)),()=>{B.tube(0,0,0,.46,.46,.1,'#2b2b33',0,{n:18,lid:'#fff8e2'});});B.part(()=>{B.box(0,4.33,.13,.05,.32,.02,'#2b2b33');B.box(.1,4.33,.13,.24,.05,.02,'#2b2b33');},0);
      B.box(0,2.12,.8,3.6,.16,1.6,'#2b8a63');B.box(0,2.12,1.62,3.6,.36,.06,'#1f6e4e');B.word('STATION',0,2.18,1.67,.26,'#fff3c4',K.NEON);for(const x of [-1.6,1.6])B.box(x,0,1.45,.13,2.15,.13,'#1f5c4a');});
    for(const x of [1.5,3])P.win(B,x,.85,1.8,1.05,1.5);B.at(3.9,0,-.2,H,()=>P.win(B,0,.85,0,1.8,1.5));B.box(4.2,0,2.3,.1,.1,.1,'#fff');});
  P.hedge(B,7.7,-3.8,11.4,-3,.6,K.WHITE);
  // Car park
  road(B,-15,-8.4,-4.6,-4.4);for(let i=0;i<5;i++)B.mark(-14+i*2.3,-8.2,-13.9+i*2.3,-5.4);P.hedge(B,-15,-4.3,-4.4,-3.6,.75);P.hedge(B,-4.5,-8.6,-3.8,-3.6,.75);B.at(-10.5,0,-6.8,0,()=>P.car(B,'#f0c02e'));
  P.treeBox(B,-9.6,-1.4,.95,3);P.bench(B,-6.8,-2.6);P.planter(B,-4.6,-2.4,1.5,.9,K.PINK);P.planter(B,-2.9,-1.6,1.4,1.1);P.planter(B,2.7,-1.9,1.3,1.2);P.hedge(B,-2.6,-3.4,1.4,-2.7,.75);
  B.part(()=>{for(let i=0;i<4;i++)B.at(1.6+i*.5,.05,-3.4,0,()=>{for(const q of [-.25,.25])B.box(0,0,q,.07,.7,.07,'#7b8790');B.box(0,.66,0,.07,.07,.57,'#7b8790');});});
  P.lamp(B,-7.9,-.3);P.lamp(B,-12,3.9);P.lamp(B,11.6,-1);P.lamp(B,-3.6,3.9);P.lamp(B,-1.2,-7);
  P.planter(B,9.6,.5,2.6,1.3,K.PINK,.42,'#b5583a');P.planter(B,13.6,.5,3,1.4,K.WHITE,.42,'#b5583a');P.treeBox(B,14.5,-2.6,1,6);P.tree(B,-14,-1.4,1.1,14);
  P.shop(B,-3.2,14,6,4.6,3,'#c9532f',K.BRICK,{awning:'#2f73d0',door:1});P.tree(B,2.2,12.6,1.15,8);P.tree(B,5.2,13.6,1.1,9);P.tree(B,-9,13,1.1,10);P.hedge(B,7,11.2,16,12,.7,K.WHITE);P.bush(B,3.6,11.6,1,K.PINK,3);P.tree(B,12,15,1.2,12);
  P.tree(B,-2,-19,1.2,20);P.tree(B,4,-19.5,1.2,21);P.tree(B,-10,-19,1.1,22);
  return{side:1,face:0,view:[2.4,.7],paths:[[[0,2.5],[-24,2.5]],[[0,2.5],[24,2.5]]],out:.6,train:{z:-13,every:16},
    cars:[{from:[26,5.4],to:[-26,5.4],col:'#2fa36a',every:9,at:1},{from:[-26,7.6],to:[26,7.6],col:'#e2483a',every:11,at:5}]};
}
function downtown(B){
  slab(B,-FAR,-FAR,FAR,FAR);
  B.flat(4,-FAR,8.6,FAR,.1,'#4b4954',K.ROAD,{id:41});B.flat(-FAR,-8.6,FAR,-4,.1,'#4b4954',K.ROAD,{id:41});
  const M=(a,b,c,d,col)=>B.mark(a,b,c,d,col,.12);
  for(const z of [[-3.6,30],[-30,-9]])for(const x of [6.18,6.42])M(x,z[0],x+.1,z[1],'#f2b52c');for(const x of [[-30,3.6],[9,30]])for(const z of [-6.42,-6.18])M(x[0],z,x[1],z+.1,'#f2b52c');
  B.at(0,.09,0,0,()=>{P.zebra(B,4.1,-3.4,8.5,-1.7,'x');P.zebra(B,4.1,-11,8.5,-9.3,'x');P.zebra(B,1.7,-8.5,3.4,-4.1,'z');P.zebra(B,9.2,-8.5,10.9,-4.1,'z');P.manhole(B,6.2,4.4);});
  B.at(0,.09,0,0,()=>{
  P.shop(B,-7.6,.4,5.6,6,7.4,'#eac88c',K.STONE,{floors:3,awning:'#1f9a63',flowers:1,door:1,frame:'#8a5a34'});
  P.shop(B,-9,-12.8,8,5,5.4,'#b9462f',K.BRICK,{floors:2,awning:'#1f8a5c',plainAwning:true,flowers:1,door:1});P.shop(B,-.4,-13.4,5.8,5,5.6,'#d9b27c',K.STONE,{floors:2,awning:'#e8483c',flowers:3-2,door:0});
  P.shop(B,13.6,4.6,7,6.4,4.9,'#b9462f',K.BRICK,{floors:2,awning:'#e8483c',awning2:'#1f8a5c',flowers:1,door:1});
  P.shop(B,-3.4,14.6,6.4,5,3.2,'#d9b27c',K.STONE,{awning:'#2f73d0',door:1});P.shop(B,14.4,-14,6,6,6,'#5d9bb8',K.SIDING,{floors:2,awning:'#f5b92e',flowers:1});
  P.treeBox(B,-3.4,-2.2,1,3);P.treeBox(B,-3,5.4,1,4);P.treeBox(B,.4,9.6,1.05,6);P.treeBox(B,3,-9.9,.95,8);P.treeBox(B,10.1,9.4,1,9);P.treeBox(B,10,-10,1,12);P.treeBox(B,-9,5.4,1,13);
  P.planter(B,-2.1,-1.4,.9,2);P.planter(B,-1.7,2.6,.9,1.8,K.PINK);P.bench(B,-3.6,2.7,H);P.cone(B,-4.3,0,4.2,1.2);P.planter(B,10,-1.4,.9,2,K.PINK);
  P.lamp(B,3.7,-3.7);P.lamp(B,3.8,9.6);P.lamp(B,-6.4,-3.8);P.lamp(B,9.2,-1.2);P.lamp(B,-1.2,-9.2);P.lamp(B,9.2,8);P.lamp(B,-2.4,9);
  B.at(1.2,0,6.6,.5,()=>{for(const q of [1,-1])B.with(mul(move(0,0,q*.22),turnX(-q*.24)),()=>{B.box(0,0,0,.7,1,.06,'#8a4a26',K.WOOD);B.box(0,.14,q*.04,.55,.7,.03,'#2c3b3a',0,{id:0});});});
  B.box(3.78,0,1.6,.4,.8,.4,'#e2483a',0,{top:[.9,.9]});B.ball(3.78,.8,1.6,.2,.16,.2,'#e2483a');
  });
  return{side:-1,face:H,view:[2.4,.4],y:.09,paths:[[[2.6,0],[2.6,20]],[[2.6,0],[2.6,-3.1],[-26,-3.1]]],out:.55,
    cars:[{from:[5.1,-28],to:[5.1,28],col:'#f5b92e',every:9,at:1,y:.1},{from:[7.5,28],to:[7.5,-28],col:'#3b86d8',every:12,at:6,y:.1},{from:[28,-7.5],to:[-28,-7.5],col:'#e9e6de',every:14,at:10,y:.1}]};
}
function mall(B){
  slab(B,-FAR,-FAR,FAR,5.4);grassy(B);
  const red=(a,b,c,d)=>B.flat(a,b,c,d,.1,'#cf6f4e',K.REDPAVE,{id:40});red(-30,1.9,30,2.4);red(4.6,-9.6,5.2,5.4);red(8.8,-9.6,9.4,5.4);red(-30,-4.6,4.6,-4.1);red(9.4,-4.6,30,-4.1);
  road(B,-FAR,5.4,9.2,FAR);B.at(0,.0,0,0,()=>{for(let i=-7;i<4;i++)B.mark(i*2.5,6.4,i*2.5+.12,10.2);for(let i=-7;i<4;i++)B.mark(i*2.5,13.6,i*2.5+.12,17);});slab(B,9.2,5.4,FAR,FAR);
  B.at(-5,0,8.4,Math.PI,()=>P.car(B,'#2f74c4'));B.at(-10,0,8.3,Math.PI,()=>P.car(B,'#f2ede2'));B.at(2.6,0,8.4,Math.PI,()=>P.car(B,'#d8372c'));B.at(0,0,15.2,0,()=>P.car(B,'#2fa36a'));P.zebra(B,5.4,5.5,8.6,8.4,'x');
  P.hedge(B,-16,4.4,-3.2,5.1,.6);P.hedge(B,-.2,4.4,4.2,5.1,.6);
  B.at(0,.09,0,0,()=>{
  P.shop(B,-6.6,-8.8,6.4,5,4,'#b9532f',K.BRICK,{awning:'#e8483c',door:1});P.shop(B,-13.4,-8,6.6,5.4,3.4,'#e6c088',K.STONE,{awning:'#2f73d0',door:1});
  // Glass entrance
  B.at(7,0,-13,0,()=>{B.box(-6.6,0,0,4,6,6,'#dba268',K.STONE);B.box(6.6,0,0,4,6,6,'#dba268',K.STONE);for(const x of [-4.4,4.4]){B.box(x,0,2.6,1.3,6.6,1.6,'#c0603a',K.BRICK);B.box(x,6.6,2.6,1.6,.4,1.9,'#efd9ae',K.STONE);}
    for(const x of [-6.6,6.6]){B.box(x,6,0,4.3,.4,6.3,'#efd9ae',K.STONE);P.win(B,x,.9,3,2.4,1.9);P.win(B,x,3.6,3,2.4,1.4);}
    B.box(0,0,0,7.6,5.4,5.4,'#69b4ee',K.GLASS);B.at(0,5.4,0,H,()=>{const id=B.next();for(const q of [1,-1])B.face([[-2.9,0,q*4],[2.9,0,q*4],[2.9,2,0],[-2.9,2,0]],'#5aa9ea',K.GLASS,{id});B.face([[-2.75,0,4],[-2.75,0,-4],[-2.75,2,0]],'#8fd0fb',K.GLASS,{id});});
    B.part(()=>{for(let i=-3;i<=3;i++)B.box(i*1.2,0,2.72,.12,5.4,.08,'#f4ead2');for(const y of [2.7,4,5.3])B.box(0,y,2.74,7.6,.13,.08,'#f4ead2');},0);
    B.box(0,2.3,3.6,4.8,.7,2,'#efd9ae',K.STONE);B.word('PLAZA',0,2.42,4.63,.46,'#d8432f',K.NEON);for(const x of [-2.1,2.1])B.box(x,0,4.3,.5,2.3,.5,'#efd9ae',K.STONE);P.door(B,-.7,2.76,'#5fb0ee',{glass:true,w:1.2,h:1.9});P.door(B,.7,2.76,'#5fb0ee',{glass:true,w:1.2,h:1.9});});
  P.treeBox(B,-3.6,-3,.95,3);P.planter(B,-1.8,-2.4,1.7,.9,K.PINK);P.hedge(B,1.8,-2.2,4,-1.5,.6);P.treeBox(B,6.9,-4.6,1,5);P.planter(B,6.9,-1.6,2,1.3,K.PINK);P.bench(B,6.9,-3.4);P.treeBox(B,12.4,-1,1,7);P.planter(B,14,.6,1.5,1.5,K.PINK);P.bench(B,11.4,.8,H);
  for(const x of [-9.4,-4])P.cone(B,x,0,-5.4,1.2);P.cone(B,2.4,0,-8.7,1.4);P.cone(B,11.6,0,-8.7,1.4);P.planter(B,-7,-3.4,2.2,.9);P.treeBox(B,-9.8,-1.8,.9,10);P.planter(B,2,-7.2,2,1);P.planter(B,12,-7.2,2,1);
  P.lamp(B,4,-3.2,1);P.lamp(B,10,-3.2,1);P.lamp(B,-3.8,4,1);P.lamp(B,8,4,1);P.lamp(B,-6.6,-2.2,1);P.lamp(B,13,4,1);P.lamp(B,2,-5.6,1);
  P.shop(B,15,9,7,5,3.4,'#b9532f',K.BRICK,{awning:'#1f8a5c',plainAwning:true,door:1});P.treeBox(B,10.6,12.4,1,12);
  });
  P.tree(B,-12,11.8,1.1,3);
  return{side:1,face:0,view:[2.6,.5],y:.09,paths:[[[0,2.9],[-24,2.9]],[[0,2.9],[24,2.9]]],out:.5,cars:[]};
}
/** The High Street, round a gap that your own shop fills. stand.mjs builds the shop. */
function shop(B){
  slab(B,-FAR,-FAR,FAR,5.4);road(B,-FAR,5.4,FAR,11);slab(B,-FAR,11,FAR,FAR);
  for(let i=-9;i<9;i++)B.mark(i*3-1,8.12,i*3+.6,8.24,'#e9e6de');B.flat(-30,1.95,30,2.2,.1,'#cf6f4e',K.REDPAVE,{id:40});P.zebra(B,8.4,5.6,11.4,10.8,'x');
  B.at(0,.09,0,0,()=>{
  P.shop(B,-8.1,-2.1,7,4.6,3.6,'#b9462f',K.BRICK,{floors:1,awning:'#2f73d0',door:1});P.shop(B,-15.6,-2.3,7,5,5.6,'#d9b27c',K.STONE,{floors:2,awning:'#1f8a5c',flowers:1,door:0});
  P.shop(B,8.2,-2.2,7.2,4.6,5.6,'#5d9bb8',K.SIDING,{floors:2,awning:'#e8483c',flowers:1,door:1});P.shop(B,16.2,-2.4,7.4,5,3.8,'#e6c088',K.STONE,{awning:'#8c62b8',door:0});
  P.tree(B,-5,-9,1.2,4);P.tree(B,1.5,-9.6,1.3,6);P.tree(B,7,-9,1.1,9);P.tree(B,-12,-9.4,1.2,11);P.tree(B,13.6,-9.2,1.2,15);
  P.planter(B,-7.2,4.75,1.7,.7);P.planter(B,7.4,4.75,1.7,.7,K.PINK);P.planter(B,-14.4,4.75,1.7,.7);P.planter(B,15.4,4.75,1.7,.7);
  P.bench(B,-9.8,4.4,Math.PI);P.planter(B,-3.6,4.7,1.7,.7,K.PINK);P.planter(B,3.4,4.7,1.7,.7);P.mailbox(B,9.4,4.4);
  P.lamp(B,-5,4.5);P.lamp(B,5.1,4.5);P.lamp(B,-11.6,4.5);P.lamp(B,12.4,4.5);
  });
  P.hedge(B,-22,12.2,-1.4,13,.7);P.hedge(B,1.6,12.2,22,13,.7,K.WHITE);P.lamp(B,0,11.8);
  return{side:1,face:0,view:[1.2,1.2],y:.09,paths:[[[0,2.9],[-24,2.9]],[[0,2.9],[24,2.9]]],out:.5,
    cars:[{from:[-28,9.6],to:[28,9.6],col:'#e2483a',every:9,at:2},{from:[28,6.8],to:[-28,6.8],col:'#3b86d8',every:12,at:7}]};
}
/** The fairground. The big wheel turns, so stage.mjs draws it as its own piece. */
function fair(B){
  grassy(B);slab(B,-FAR,1.6,FAR,4);slab(B,-2.2,-1.8,2.2,1.7);slab(B,4.6,-FAR,7.2,1.6);
  const tent=(x,z,a,b,r=2.2,h=2)=>{B.tube(x,0,z,r*.94,r*.94,h,a,0,{n:14,cols:[a,a,b,b]});B.tube(x,h-.05,z,r*1.12,.06,r*.95,a,0,{n:14,cols:[b,b,a,a],scallop:.18});B.box(x,h+r*.85,z,.05,.7,.05,'#8a4a26');B.box(x+.24,h+r*.85+.42,z,.44,.26,.04,'#ffd83d',0,{id:0});B.box(x,0,z+r*.92,.9,1.4,.12,'#5a3148');};
  tent(1.6,-7.6,'#e8483c','#fff4d6',2.3,2);tent(11.4,-3.6,'#2f73d0','#fff4d6',2.1,1.9);tent(-12.4,-3.4,'#8c62b8','#ffe37a',2,1.8);tent(-1.4,-15,'#2f9a6c','#fff4d6',2.4,2.1);
  // Wheel stand
  for(const q of [-.8,.8])for(const s of [-1,1])B.with(mul(move(-5.2,0,-6.2+q),turnZ(s*.3)),()=>B.box(0,0,0,.22,4.6,.16,'#e9e6de'));B.box(-5.2,0,-6.2,3.4,.3,2.6,'#805b67',K.WOOD);
  // Hook-a-duck and a popcorn cart
  B.at(-2.9,0,5.6,0,()=>{B.tube(0,0,0,1.05,1.05,.5,'#e8483c',0,{n:16,lid:'#2f9fe8',lidK:K.WATER});B.part(()=>{for(let i=0;i<5;i++){const a=i*1.26;B.ball(Math.cos(a)*.62,.6,Math.sin(a)*.62,.17,.12,.12,'#ffd83d');B.ball(Math.cos(a)*.62+.1,.75,Math.sin(a)*.62,.08,.08,.08,'#ffd83d');}});});
  B.at(9.4,0,5.8,0,()=>{B.box(0,.4,0,1.3,.7,.8,'#e8483c');B.box(0,1.1,0,1.1,.7,.65,'#fff0b8',K.GLASS);B.box(0,1.8,0,1.4,.12,.95,'#e8483c');for(const x of [-.4,.4])B.with(mul(move(x,.3,.36),turnX(Math.PI/2)),()=>B.tube(0,0,0,.3,.3,.08,'#33262a',0,{n:14}));});
  B.word('FUN FAIR',12.6,3.2,2.02,.6,'#ffe37a',K.NEON);B.box(12.6,2.95,1.86,5.2,1.1,.12,'#754360');for(const x of [10.1,15.1])B.box(x,0,1.82,.2,4,.2,'#e8483c');
  P.fence(B,-18,7.6,-4.6,7.6,'#e9e6de',.8,.3);P.fence(B,-1,7.6,18,7.6,'#e9e6de',.8,.3);
  P.tree(B,-10.6,-11.6,1.2,4);P.tree(B,9.4,-11,1.2,7);P.tree(B,16.4,-8,1.2,9);P.tree(B,-16.4,-9,1.1,13);P.tree(B,-9,11,1.1,21);P.tree(B,6,12,1.2,25);P.bush(B,-3.2,-1.6,.9,K.PINK);P.bush(B,3.4,-1.5,.9,K.WHITE,6);P.bush(B,-9,.6,.9,K.PINK,8);
  P.bench(B,6.6,6.2,Math.PI);P.bench(B,-7.2,6.1,Math.PI);P.lamp(B,-5,5);P.lamp(B,5.4,5);P.lamp(B,-4.4,-2);P.lamp(B,8.2,.8);P.lamp(B,-11,5);P.lamp(B,13,5);
  return{side:1,face:0,view:[1.6,1],paths:[[[0,2.55],[-24,2.55]],[[0,2.55],[24,2.55]]],out:.65,cars:[],spin:{at:[-5.2,4.5,-6.2],speed:.28,make:wheel}};
}
function wheel(B){
  const R=3.5,n=10;for(const q of [-.55,.55]){B.part(()=>{for(let i=0;i<n*2;i++)B.with(mul(move(0,0,q),turnZ(i*Math.PI/n)),()=>B.box(0,R-.06,0,R*Math.PI/n+.06,.14,.1,'#e8483c'));});for(let i=0;i<n;i++)B.with(mul(move(0,0,q),turnZ(i*2*Math.PI/n)),()=>B.box(0,0,0,.08,R,.06,'#fff4d6',0,{id:0}));}
  B.with(turnX(Math.PI/2),()=>B.tube(0,-.75,0,.34,.34,1.5,'#ffd83d',0,{n:12}));
  for(let i=0;i<n;i++){const a=i*2*Math.PI/n;B.with(mul(move(-Math.sin(a)*R,Math.cos(a)*R,0),turnZ(0)),()=>{B.ball(0,0,0,.42,.42,.42,['#ffd83d','#2f86e0','#2fa36a','#ff8fb0','#8c62b8'][i%5],0,{n:9,m:7});B.ball(0,0,.5,.1,.1,.1,'#fff6c0',K.LAMP,{n:6,m:4});});}
}
const MAKE={suburbs,park,beach,station,downtown,mall,fair,shop};
export const PLACE_IDS=Object.keys(MAKE);
export function buildPlace(id){const B=new Build(),info=(MAKE[id]||suburbs)(B);return{...info,y:info.y||(id==='beach'||id==='station'?.09:.0),lamps:B.lamps.slice(0,8),arrays:B.arrays(),triangles:B.triangles};}
export function buildSpin(spin){const B=new Build();spin.make(B);return B.arrays();}
export function buildCar(col){const B=new Build();P.car(B,col);return B.arrays();}
export function buildTrain(){const B=new Build();
  for(let i=0;i<3;i++)B.at(i*8.4,0,0,0,()=>{B.box(0,.35,0,8.1,.55,1.9,'#2f6fc4',K.METAL);B.box(0,.9,0,8.1,1.45,1.9,'#e6e9ee',K.METAL);B.box(0,2.35,0,8.1,.28,1.9,'#aeb6c2',K.METAL,{top:[.98,.7]});B.box(0,.92,.96,8.1,.14,.03,'#f7c92f',0,{id:0});
    for(let j=0;j<5;j++)B.face([[-3.5+j*1.5,1.3,.97],[-2.4+j*1.5,1.3,.97],[-2.4+j*1.5,2.05,.97],[-3.5+j*1.5,2.05,.97]],'#3f97ea',K.GLASS,{id:0});for(const x of [-2.6,2.6])B.box(x,.05,0,1.4,.35,1.6,'#33323a');});
  return B.arrays();}
