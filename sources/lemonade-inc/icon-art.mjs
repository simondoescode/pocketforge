// The models behind each icon. bake.mjs draws them with the game's own shaders. `front` looks straight at +z, otherwise from the street's angle.
import {Build,K,mul,move,turnX,turnY,turnZ} from '/apps/lemonade-inc/build.mjs';
import * as P from '/apps/lemonade-inc/props.mjs';
import {buildStand,buildTable,buildCone,buildBike} from '/apps/lemonade-inc/stand.mjs';
import {buildMoped} from '/apps/lemonade-inc/life.mjs';
import {buildPerson,LOOKS} from '/apps/lemonade-inc/people.mjs';
const lemon=(B,x,y,z,s=1)=>{B.part(()=>{B.ball(x,y,z,.5*s,.38*s,.38*s,'#ffd42e',0,{n:14,m:9});B.ball(x+.46*s,y,z,.12*s,.1*s,.1*s,'#f3b51f');});B.ball(x-.42*s,y+.24*s,z,.2*s,.07*s,.12*s,'#3ca840',0,{n:8,m:4});};
const cup=(B,x,y,z,s=1)=>{B.tube(x,y,z,.26*s,.36*s,.85*s,'#ffd834',0,{n:14});B.tube(x,y+.82*s,z,.41*s,.38*s,.12*s,'#eef8ff',0,{n:14});B.with(mul(move(x+.05*s,y+.85*s,z),turnZ(-.2)),()=>B.tube(0,0,0,.05*s,.05*s,.55*s,'#2a86e0',0,{n:6}));};
const coin=(B,x,y,z,r=.42)=>{B.tube(x,y,z,r,r,.13,'#f5b41f',0,{n:16,lid:'#ffdc55'});};
const cloudy=(B,x,y,s,col='#f4f8fb')=>B.part(()=>{B.ball(x,y,0,.5*s,.42*s,.3*s,col);B.ball(x-.5*s,y-.12*s,.05,.36*s,.3*s,.28*s,col);B.ball(x+.52*s,y-.1*s,.05,.4*s,.32*s,.28*s,col);B.ball(x+.2*s,y+.2*s,0,.36*s,.34*s,.3*s,col);});
const sun=(B,x,y,s)=>{B.ball(x,y,-.3,.5*s,.5*s,.2,'#ffcf3a',0,{n:18,m:10});for(let i=0;i<8;i++)B.with(mul(move(x,y,-.35),turnZ(i*Math.PI/4)),()=>B.box(0,.62*s,0,.16*s,.26*s,.12,'#ffb01f'));};
const face=(B,col,mood)=>{B.ball(0,0,0,.8,.8,.5,col,0,{n:20,m:12});B.part(()=>{for(const q of [-.28,.28])B.ball(q,.16,.45,.09,.14,.08,'#2b2029');
  if(mood>0){B.ball(0,-.2,.46,.32,.22,.06,'#7a2a26',0,{from:.5});B.box(0,-.22,.5,.6,.05,.04,'#fff');}else if(mood===0)B.box(0,-.32,.46,.44,.08,.06,'#7a2a26');else for(const q of [-1,1])B.with(mul(move(q*.15,-.34,.44),turnZ(-q*.5)),()=>B.box(0,0,0,.34,.09,.08,'#7a2a26'));},0);};
const put=(B,a)=>{for(let i=0;i<a.position.length;i++){B.pos.push(a.position[i]);B.nor.push(a.normal[i]);B.col.push(a.tint[i]);}for(let i=0;i<a.meta.length;i++)B.meta.push(a.meta[i]);};
/** People carry a cup and an umbrella that the game hides, so leave those joints out. */
const person=(B,look)=>{const a=buildPerson(look),keep=[];for(let v=0;v<a.meta.length/4;v+=3)if(![6,7,9,10].includes(a.meta[v*4+2]))keep.push(v,v+1,v+2);
  const pick=(s,n)=>keep.flatMap(v=>[...s.subarray(v*n,v*n+n)]);put(B,{position:pick(a.position,3),normal:pick(a.normal,3),tint:pick(a.tint,3),meta:pick(a.meta,4)});};
const only=(B,id,cut)=>{const a=buildStand(id,1),base=buildStand(id.filter(x=>x!==cut),1);put(B,a);};
export const ART={
 stand:B=>put(B,buildStand([],1)),
 recipe:B=>{B.tube(0,0,0,.5,.6,1.15,'#ffd834',0,{n:16,lid:'#ffe978'});B.tube(0,1.12,0,.66,.62,.16,'#eef8ff',0,{n:16,lid:'#fff2a0'});B.box(.78,.35,0,.14,.6,.16,'#eef8ff');B.box(.66,.35,0,.3,.13,.16,'#eef8ff');B.box(.66,.85,0,.3,.13,.16,'#eef8ff');B.tube(-.15,1.25,.1,.24,.24,.08,'#ffc928',0,{n:12});B.box(.2,1.24,-.1,.24,.2,.24,'#c8efff');},
 stock:B=>{B.box(0,0,0,1.5,.75,1.1,'#c07a35',K.WOOD);for(const [x,z] of [[-.4,.2],[.2,.25],[-.1,-.2],[.45,-.2]])lemon(B,x,.95,z,.62);},
 business:B=>{B.box(0,0,0,1.5,.12,1,'#8a4a26');B.box(0,.1,0,1.4,.95,.55,'#a4602f',0,{top:[.96,.94]});B.box(0,.62,.29,.28,.26,.06,'#ffd42e');B.box(0,1.05,0,.6,.2,.16,'#6c3f22');B.box(0,1.03,0,.36,.12,.2,'#e9dcc3');},
 stats:B=>{B.box(0,0,0,1.9,.14,.8,'#805b67');for(const [x,h,c] of [[-.6,.5,'#f36f61'],[0,.95,'#ffc928'],[.6,1.45,'#2ea77b']])B.box(x,.14,0,.42,h,.45,c);},
 settings:B=>{B.with(turnX(Math.PI/2),()=>{B.tube(0,-.15,0,.62,.62,.3,'#9aa7b8',0,{n:18});for(let i=0;i<8;i++)B.at(0,0,0,i*Math.PI/4,()=>B.box(0,-.15,.7,.3,.3,.3,'#9aa7b8'));B.tube(0,.12,0,.27,.27,.08,'#54506a',0,{n:14});});},
 lemons:B=>{lemon(B,-.3,.4,0,1);lemon(B,.42,.36,.45,.85);},
 sugar:B=>{B.box(0,0,0,1,1.15,.65,'#fff8ec',0,{top:[.86,.7]});B.box(0,1.12,0,.9,.2,.18,'#f5ecdc');B.box(0,.3,.3,.7,.42,.1,'#ff8fb0');B.box(-.62,0,.55,.32,.3,.32,'#ffffff');B.box(-.2,0,.72,.3,.28,.3,'#ffffff');},
 ice:B=>{B.box(-.3,0,0,.8,.8,.8,'#9fdcf7',K.GLASS);B.box(.5,0,.35,.62,.62,.62,'#b9e8fb',K.GLASS);B.box(.05,.8,.05,.55,.55,.55,'#c9f0ff',K.GLASS);},
 cups:B=>cup(B,0,0,0),
 day:{front:1,make:B=>{B.box(0,-.75,0,1.5,1.45,.2,'#fff8ea');B.box(0,.42,.03,1.5,.36,.2,'#e8483c');for(const x of [-.42,.42])B.box(x,.66,.05,.13,.3,.2,'#54506a');B.part(()=>{for(let i=0;i<6;i++)B.box(-.42+(i%3)*.42,-.05-(i>2?.42:0),.1,.24,.24,.06,i===4?'#2ea77b':'#c9b7a6');},0);}},
 cash:B=>{for(let i=0;i<5;i++)coin(B,-.35,i*.15,0,.5);for(let i=0;i<3;i++)coin(B,.6,i*.15,.35,.5);},
 price:{front:1,make:B=>{B.with(turnZ(-.3),()=>{B.box(0,-.95,0,1.3,1.4,.16,'#2ea77b');B.box(0,.45,0,1.3,.4,.16,'#2ea77b',0,{top:[.45,1]});B.ball(0,.58,.09,.12,.12,.03,'#fff8ea',0,{id:0});B.part(()=>{const w='#fff8ea';for(const y of [-.72,-.32,.08])B.box(0,y,.09,.66,.16,.03,w);B.box(-.26,-.16,.09,.16,.3,.03,w);B.box(.26,-.6,.09,.16,.32,.03,w);B.box(0,-.86,.09,.14,1.22,.03,w);},0);});}},
 people:{front:1,make:B=>{const head=(x,y,z,c,h)=>{B.ball(x,y,z,.38,.38,.34,'#f2b27a');B.ball(x,y+.14,z-.1,.41,.33,.36,h);B.box(x,y-1.2,z,.95,.85,.4,c,0,{top:[.65,.8]});B.part(()=>{for(const q of [-.13,.13])B.ball(x+q,y-.02,z+.33,.045,.07,.04,'#2b2029');},0);};head(-.5,.45,-.5,'#e8483c','#3a2418');head(.35,.2,.3,'#2f86e0','#a5502a');}},
 news:{front:1,make:B=>B.with(turnZ(.1),()=>{B.box(.12,-.75,-.06,1.35,1.5,.1,'#d9cdbb');B.box(0,-.8,.04,1.35,1.55,.1,'#fff8ea');B.part(()=>{B.box(0,.4,.1,1.1,.2,.03,'#54506a');B.box(-.3,-.28,.1,.5,.5,.03,'#2f86e0');for(let i=0;i<4;i++)B.box(.32,-.28+i*.15,.1,.45,.07,.03,'#a99c94');for(let i=0;i<2;i++)B.box(0,-.62+i*.15,.1,1.1,.07,.03,'#a99c94');},0);})},
 sunny:{front:1,make:B=>sun(B,0,0,1)},
 partly:{front:1,make:B=>{sun(B,.35,.35,.8);cloudy(B,-.1,-.2,.85);}},
 cloudy:{front:1,make:B=>{cloudy(B,.25,.25,.75,'#b9c6d3');cloudy(B,-.1,-.15,.95);}},
 rainy:{front:1,make:B=>{cloudy(B,0,.3,1,'#a9b8c8');for(const [x,y] of [[-.5,-.35],[-.05,-.5],[.4,-.35],[-.28,-.75],[.2,-.8]])B.ball(x,y,.1,.07,.15,.07,'#2f86e0');}},
 heat:{front:1,make:B=>{sun(B,.3,.25,.85);B.box(-.45,-.45,.1,.3,1.25,.2,'#fff8ea');B.ball(-.45,-.6,.1,.3,.3,.2,'#e8483c');B.box(-.45,-.5,.2,.14,1,.08,'#e8483c');}},
 happy:{front:1,make:B=>face(B,'#ffd42e',1)},okay:{front:1,make:B=>face(B,'#ffc27a',0)},sad:{front:1,make:B=>face(B,'#f58a76',-1)},
 bulb:{front:1,make:B=>{B.ball(0,.2,0,.62,.62,.4,'#ffe15a',0,{n:18,m:12});B.box(0,-.6,0,.5,.3,.3,'#ffe15a',0,{top:[1.5,1]});B.box(0,-.92,0,.5,.32,.32,'#8d97a5');B.ball(-.2,.4,.38,.12,.16,.04,'#fffbe0',0,{id:0});}},
 trophy:{front:1,make:B=>{B.box(0,-.95,0,.95,.25,.5,'#8a4a26');B.tube(0,-.7,0,.32,.1,.35,'#f5b41f',0,{n:12});B.tube(0,-.4,0,.25,.6,1,'#ffcf3a',0,{n:16,lid:'#d99a14'});for(const q of [-1,1]){B.box(q*.7,.0,0,.12,.45,.12,'#f5b41f');B.box(q*.6,.4,0,.3,.12,.12,'#f5b41f');B.box(q*.55,-.08,0,.35,.12,.12,'#f5b41f');}B.ball(-.2,.2,.45,.08,.25,.04,'#fff3b0',0,{id:0});}},
 megaphone:{front:1,make:B=>B.with(turnZ(-1.25),()=>{B.tube(0,-.6,0,.24,.75,1.2,'#e8483c',0,{n:16,lid:'#fff8ea'});B.tube(0,-.95,0,.26,.26,.38,'#fff8ea',0,{n:12});B.box(-.3,-.7,0,.3,.2,.2,'#54506a');})},
 warning:{front:1,make:B=>{B.with(turnX(0),()=>B.box(0,-.8,0,1.9,1.6,.2,'#ffc928',0,{top:[.12,1]}));B.part(()=>{B.box(0,-.32,.12,.17,.6,.06,'#40333f');B.box(0,-.6,.12,.17,.17,.06,'#40333f');},0);}},
 report:{front:1,make:B=>{B.box(0,-.95,0,1.35,1.8,.14,'#a4602f');B.box(0,-.85,.08,1.12,1.5,.06,'#fff8ea');B.box(0,.68,.1,.5,.26,.14,'#9aa7b8');B.part(()=>{for(let i=0;i<4;i++)B.box(.1,-.6+i*.3,.13,.65,.09,.03,'#a99c94');for(let i=0;i<4;i++)B.box(-.38,-.62+i*.3,.13,.13,.13,.03,'#2ea77b');},0);}},
 suburbs:B=>{B.box(0,0,0,2.2,1.5,2,'#3f7fd0',K.SIDING);B.at(0,0,0,0,()=>B.gable(2.2,2,1.5,1,'#b83a2b','#3f7fd0',{over:.2}));P.door(B,-.45,1,'#8a4a26',{h:1,w:.5});P.win(B,.5,.45,1,.6,.6);B.at(1.1,0,0,Math.PI/2,()=>P.win(B,0,.5,0,.7,.6));},
 park:B=>P.tree(B,0,0,1,3),
 beach:B=>{B.tube(0,-.06,0,1.5,1.4,.1,'#f4d387',0,{n:16});P.parasol(B,0,0,'#2f73d0','#ffffff',2,1.15);B.ball(.75,.25,.6,.25,.25,.25,'#ff7a5c',K.STRIPE);},
 station:B=>{B.box(0,.3,0,2.6,1.2,1.2,'#2f6fc4');B.box(0,1.5,0,2.6,.2,1.2,'#aeb6c2',0,{top:[.95,.7]});B.box(0,.45,.61,2.6,.15,.03,'#f7c92f',0,{id:0});for(let i=0;i<3;i++)B.box(-.85+i*.85,.8,.6,.55,.45,.05,'#8fd0fb');B.box(1.3,.75,0,.05,.5,.8,'#8fd0fb');for(const x of [-.8,.8])B.box(x,0,0,.6,.32,1,'#33323a');},
 downtown:B=>{B.box(-.55,0,-.2,1.1,2.9,1.1,'#eac88c',K.STONE);B.box(.65,0,.3,1,1.9,1,'#b9462f',K.BRICK);for(let f=0;f<4;f++)for(const x of [-.8,-.3])B.box(x,.35+f*.62,.34,.28,.36,.05,'#4aa3ee');for(let f=0;f<3;f++)for(const x of [.42,.88])B.box(x,.3+f*.55,.79,.26,.32,.05,'#4aa3ee');for(let f=0;f<3;f++)B.box(1.14,.3+f*.55,.3,.05,.32,.5,'#4aa3ee');},
 mall:B=>{B.box(0,0,0,1.3,1.15,.6,'#e8483c',0,{top:[1.08,1]});B.part(()=>{for(const q of [-.3,.3])B.box(q,1.1,.2,.08,.45,.08,'#fff8ea');B.box(0,1.5,.2,.68,.08,.08,'#fff8ea');});B.box(.85,0,.5,.8,.8,.45,'#2f86e0',0,{top:[1.08,1]});B.part(()=>{for(const q of [.68,1.02])B.box(q,.78,.6,.07,.3,.07,'#fff8ea');B.box(.85,1.04,.6,.41,.07,.07,'#fff8ea');});},
 sign:{front:1,make:B=>{B.box(0,-.45,0,2.1,.95,.16,'#754360');B.box(0,-.33,.06,1.85,.7,.1,'#2c8666');B.word('OPEN',0,-.2,.12,.45,'#fff27a',K.NEON);for(const x of [-.6,.6])B.box(x,.5,0,.08,.45,.08,'#77504b');}},
 blender:B=>{B.box(0,0,0,.95,.5,.95,'#467c86');B.box(0,.18,.48,.3,.16,.05,'#ffd42e');B.tube(0,.5,0,.32,.48,1.05,'#ffb52e',0,{n:14});B.tube(0,1.55,0,.52,.42,.2,'#e8483c',0,{n:14});},
 cooler:B=>{B.box(0,0,0,1.7,.95,1,'#66c5df');B.box(0,.95,0,1.8,.28,1.1,'#f2fbfa');B.box(0,.35,.51,.7,.36,.03,'#f6f8ef');B.box(.88,.35,0,.04,.3,.5,'#3a9fd0');},
 awning:B=>{B.tube(0,0,0,.07,.07,1.9,'#8a4a26',0,{n:6});B.tube(0,1.6,0,1.35,.06,.75,'#f36f61',0,{n:16,cols:['#f36f61','#f36f61','#fff4dc','#fff4dc'],scallop:.15});},
 kiosk:B=>put(B,buildStand(['kiosk','awning'],1)),
 fridge:B=>{B.box(0,0,0,1.15,2.1,.95,'#fff5d9');B.box(0,.6,.48,.86,1.25,.05,'#8fe0d2',K.GLASS);B.part(()=>{for(const y of [.8,1.35])for(const x of [-.22,.22])B.ball(x,y,.53,.16,.13,.05,'#ffd42e');},0);B.box(.47,1,.53,.07,.6,.07,'#f7bf59');},
 cashier:{head:1,make:B=>person(B,LOOKS.cashier)},helper:{head:1,make:B=>person(B,LOOKS.helper)},mascot:{front:1,make:B=>person(B,LOOKS.mascot)},vendor:{head:1,make:B=>person(B,LOOKS.vendor)},
 sound:{front:1,make:B=>{B.box(-.55,-.3,0,.4,.6,.3,'#54506a');B.with(mul(move(-.35,0,0),turnZ(-Math.PI/2)),()=>B.tube(0,0,0,.25,.75,.6,'#54506a',0,{n:14,lid:'#a99cb8'}));for(const x of [.55,.85])B.box(x,-.3-(x-.55)*.6,0,.12,.6+(x-.55)*1.2,.12,'#2ea77b');}},
 music:{front:1,make:B=>B.part(()=>{for(const q of [-.45,.45]){B.ball(q,-.55,0,.32,.24,.2,'#54506a');B.box(q+.26,-.5,0,.12,1.2,.12,'#54506a');}B.box(.26,.6,0,1.02,.26,.12,'#54506a');})},
 save:{front:1,make:B=>{B.box(0,-.75,0,1.5,1.5,.2,'#2f86e0');B.box(0,.1,.06,.9,.62,.16,'#e9eef4');B.box(.2,.2,.1,.18,.42,.14,'#54506a');B.box(0,-.7,.06,1.05,.62,.16,'#fff8ea');}},
 van:B=>put(B,buildStand(['van'],-1,null)),
 catering:B=>{B.tube(0,0,0,1,1.05,.14,'#dfe6ea',0,{n:24});B.tube(0,.14,0,.8,.8,.08,'#fff',0,{n:22});B.ball(0,.2,0,.78,.78,.78,'#c9d3da',0,{n:22,m:9,to:.5});B.ball(0,1.02,0,.12,.12,.12,'#ffd83d');B.box(-.3,.55,.6,.12,.34,.1,'#f4fafc',0,{id:0});},
 shop:B=>{B.box(0,0,0,2.2,1.9,1.5,'#ffc928',K.SIDING);B.box(0,1.9,0,2.4,.2,1.7,'#fff4d6');B.box(-.45,.35,.76,.95,.85,.05,'#8fd0ea',K.GLASS);B.box(.62,0,.76,.6,1.2,.06,'#2c8a80');B.face([[-1.2,1.25,1.35],[1.2,1.25,1.35],[1.2,1.7,.76],[-1.2,1.7,.76]],'#f36f61',K.STRIPE);lemon(B,0,2.4,0,.7);},
 radio:B=>{B.box(0,0,0,1.8,1,.6,'#e8483c');for(const x of [-.5,.5])B.with(mul(move(x,.46,.3),turnX(Math.PI/2)),()=>{B.tube(0,0,0,.34,.34,.05,'#33323a',0,{n:16});B.tube(0,.05,0,.16,.16,.04,'#ffd83d',0,{n:12});});B.box(0,1.25,0,1.2,.12,.14,'#33323a');for(const x of [-.55,.55])B.box(x,1,0,.12,.3,.14,'#33323a');},
 card:{front:1,make:B=>{B.box(0,-.8,0,.95,1.5,.2,'#2f3d57');B.box(0,.1,.12,.7,.42,.05,'#8fe0d2');B.part(()=>{for(let i=0;i<9;i++)B.box(-.24+(i%3)*.24,-.18-Math.floor(i/3)*.22,.13,.15,.13,.05,i===8?'#2fa36a':'#dfe6ea');},0);B.box(0,.62,-.02,.7,.42,.08,'#ffd83d');}},
 glass:{front:1,make:B=>{B.tube(0,-.9,0,.4,.36,.08,'#eaf6ff',0,{n:16});B.tube(0,-.84,0,.07,.07,.6,'#eaf6ff',0,{n:8});B.tube(0,-.26,0,.1,.55,.95,'#ffd834',0,{n:16,lid:'#fff2a0'});B.ball(.48,.78,.1,.17,.17,.17,'#e8483c');B.with(mul(move(-.1,.5,.1),turnZ(.35)),()=>B.box(0,0,0,.09,.75,.09,'#2f86e0'));}},
 lights:{front:1,make:B=>{for(let i=0;i<5;i++){const x=-.84+i*.42,y=.35-Math.sin(i/4*Math.PI)*.45;B.ball(x,y-.28,.05,.19,.25,.19,['#ffe36b','#ff8fb0','#8fe0ff','#a8f08a','#ffb35c'][i],K.LAMP,{n:12,m:8});B.box(x,y-.08,.05,.13,.14,.13,'#33323a');if(i<4){const Y=.35-Math.sin((i+1)/4*Math.PI)*.45;B.face([[x,y+.02,0],[x+.42,Y+.02,0],[x+.42,Y+.1,0],[x,y+.1,0]],'#33323a');}}}},
 crier:{head:1,make:B=>person(B,LOOKS.crier)},taster:{head:1,make:B=>person(B,LOOKS.taster)},
 fair:B=>{B.tube(0,0,0,.9,.9,.9,'#e8483c',0,{n:14,cols:['#e8483c','#e8483c','#fff4d6','#fff4d6']});B.tube(0,.85,0,1.1,.05,.95,'#fff4d6',0,{n:14,cols:['#fff4d6','#fff4d6','#e8483c','#e8483c'],scallop:.14});B.box(0,1.75,0,.06,.5,.06,'#8a4a26');B.box(.22,1.98,0,.4,.26,.05,'#ffd83d');},
 tables:B=>B.with(move(0,-.2,0),()=>buildTable(B,0,0)),gelato:B=>buildCone(B,0,0,0,1.3),bike:B=>buildBike(B,-.1,0,1),
 app:B=>B.with(turnY(-.75),()=>buildMoped(B)),rider:{head:1,make:B=>person(B,LOOKS.rider)},
 social:{front:1,make:B=>{B.box(0,-.95,0,1.12,1.9,.16,'#2f3d57');B.box(0,-.76,.1,.94,1.52,.04,'#ff8fc0',K.LAMP,{id:0});B.part(()=>{for(const q of [-1,1])B.ball(q*.17,.12,.18,.21,.21,.05,'#ffffff',0,{n:14,m:8});B.with(mul(move(0,-.04,.18),turnZ(Math.PI/4)),()=>B.box(0,-.22,0,.42,.42,.06,'#ffffff',0,{id:0}));},0);}},
 star:{front:1,make:B=>B.part(()=>{const P=[];for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,q=i%2?.38:.92;P.push([Math.cos(a)*q,Math.sin(a)*q,0]);}for(let i=0;i<10;i++)B.face([[0,0,.16],P[i],P[(i+1)%10]],i%2?'#ffd83d':'#ffc21f',0,{id:0});})},
 coin:{front:1,make:B=>{B.ball(0,0,0,.8,.8,.2,'#e8a01c',0,{n:22,m:12});B.part(()=>B.ball(0,0,.09,.62,.62,.18,'#ffd83d',0,{n:22,m:12}),0);B.part(()=>{B.box(0,-.36,.28,.14,.72,.05,'#b9770f');for(const y of [-.28,-.06,.16])B.box(0,y,.29,.42,.12,.05,'#b9770f');},0);}},
 flame:{front:1,make:B=>{B.part(()=>{B.ball(0,-.3,0,.55,.5,.3,'#ff6a2b',0,{n:16,m:10});B.tube(0,-.18,0,.5,.02,1.05,'#ff6a2b',0,{n:14});});B.part(()=>{B.ball(0,-.38,.3,.32,.3,.14,'#ffd83d',0,{n:14,m:8});B.tube(0,-.3,.32,.27,.02,.6,'#ffd83d',0,{n:12});},0);}},
 flag:{front:1,make:B=>{B.box(-.55,-.9,0,.12,1.8,.12,'#8a4a26');B.box(.05,.05,0,1.1,.75,.08,'#2f9a6c');B.box(.05,.3,.06,1.1,.22,.05,'#ffd83d',0,{id:0});}},
 clock:{front:1,make:B=>{B.ball(0,0,0,.85,.85,.2,'#805b67',0,{n:22,m:12});B.ball(0,0,.1,.68,.68,.2,'#fff8ea',0,{n:22,m:12});B.part(()=>{B.box(0,-.05,.3,.11,.52,.05,'#40333f');B.box(.17,-.05,.3,.38,.11,.05,'#40333f');},0);}}
};
export function make(name){const a=ART[name],B=new Build();(a.make||a)(B);return{arrays:B.arrays(),front:!!a.front||!!a.head,head:!!a.head};}
