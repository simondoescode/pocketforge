(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const s of document.querySelectorAll('link[rel="modulepreload"]'))n(s);new MutationObserver(s=>{for(const r of s)if(r.type==="childList")for(const a of r.addedNodes)a.tagName==="LINK"&&a.rel==="modulepreload"&&n(a)}).observe(document,{childList:!0,subtree:!0});function t(s){const r={};return s.integrity&&(r.integrity=s.integrity),s.referrerPolicy&&(r.referrerPolicy=s.referrerPolicy),s.crossOrigin==="use-credentials"?r.credentials="include":s.crossOrigin==="anonymous"?r.credentials="omit":r.credentials="same-origin",r}function n(s){if(s.ep)return;s.ep=!0;const r=t(s);fetch(s.href,r)}})();function zs(i=Date.now()){let e=i>>>0;const t=()=>{e=e+1831565813>>>0;let n=e;return n=Math.imul(n^n>>>15,n|1),n^=n+Math.imul(n^n>>>7,n|61),((n^n>>>14)>>>0)/4294967296};return t.int=n=>Math.floor(t()*n),t.pick=n=>n[Math.floor(t()*n.length)],t.shuffle=n=>{const s=[...n];for(let r=s.length-1;r>0;r--){const a=Math.floor(t()*(r+1));[s[r],s[a]]=[s[a],s[r]]}return s},t}const Gs={standard:{name:"Standard",price:0,desc:"A normal six-sided die."},loaded:{name:"Loaded",price:4,desc:"Pick a face. It rolls that face twice as often."},glass:{name:"Glass",price:6,desc:"Counts as two of its face. Shatters if you lose a challenge while it matches the bid."},lead:{name:"Lead",price:5,desc:"Always shows 1, so it’s always wild."},echo:{name:"Echo",price:5,desc:"Copies the face you have most of."},split:{name:"Split",price:6,desc:"Shows two faces and counts as both."}},En={cardSharp:{name:"Card Sharp",price:6,icon:"🃏",desc:"See one random opponent die each round."},doubleDown:{name:"Double Down",price:5,icon:"⏫",desc:"You may raise twice in a row, once per round."},pokerFace:{name:"Poker Face",price:5,icon:"😐",desc:"+3 chips for each bluff of yours that survives a round."},thickSkin:{name:"Thick Skin",price:7,icon:"🛡️",desc:"Your first lost challenge at each table costs no die."},spotSniper:{name:"Spot Sniper",price:5,icon:"🎯",desc:"Spot on calls pay triple chips."},hoarder:{name:"Hoarder",price:4,icon:"🐷",desc:"+1 chip for every 5 you hold when you win a table, up to +5."},fidget:{name:"Fidget",price:5,icon:"🔄",desc:"Reroll one of your dice once per round, before you bid."},counter:{name:"Counter",price:4,icon:"🧮",desc:"Shows the odds that the current bid is true."},taxCollector:{name:"Tax Collector",price:6,icon:"💰",desc:"+1 chip every time an opponent loses a die."},lastStand:{name:"Last Stand",price:6,icon:"🔥",desc:"With one die left, it counts twice."}},Xn={peek:{name:"Peek",price:3,icon:"👁️",desc:"See all of one player’s dice this round."},shake:{name:"Shake Again",price:3,icon:"🎲",desc:"Reroll all your dice, before you bid."},swap:{name:"Swap",price:3,icon:"🔀",desc:"Trade one of your dice blind with the next player."},freeze:{name:"Freeze",price:3,icon:"🧊",desc:"Use with a bid: the next player must call Liar or raise the count by 2."}},Va={dealer:{name:"The Dealer",curse:"noWilds",desc:"No wild 1s at this table."},double:{name:"Madame Double",curse:"raiseTwo",desc:"Every raise must add at least 2 to the count."},shade:{name:"The Shade",curse:"hideSixes",desc:"Your own 6s are hidden from you."}},Wa={cautious:{name:"Cautious",callBelow:.48,bluff:.05,spot:.1},bluffer:{name:"Bluffer",callBelow:.3,bluff:.4,spot:.05},statistician:{name:"Statistician",callBelow:.42,bluff:.1,spot:.25},copycat:{name:"Copycat",callBelow:.4,bluff:.15,spot:.1},boss:{name:"Boss",callBelow:.44,bluff:.18,spot:.3}},Dl=[["Moss","cautious"],["Vex","bluffer"],["Abacus","statistician"],["Parrot","copycat"],["Juniper","statistician"],["Bramble","bluffer"],["Nettle","cautious"],["Tansy","copycat"]],$a=[{act:1,opps:[3,3]},{act:1,opps:[4,3]},{act:1,opps:[4,4],boss:"dealer"},{act:2,opps:[4,4,3]},{act:2,opps:[4,4,4]},{act:2,opps:[5,4,4],boss:"double"},{act:3,opps:[5,4,4]},{act:3,opps:[5,5,4]},{act:3,opps:[5,5,5],boss:"shade"}],Ml=5,Fl=4,yl=3;let Xa=0;function bs(i="standard",e={}){return{id:++Xa,type:i,...e}}function ca(i,e){if(i.type==="lead")return i.face=1,i;if(i.type==="loaded"){const t=e()*7;if(t<2)i.face=i.loadedFace;else{const n=[1,2,3,4,5,6].filter(s=>s!==i.loadedFace);i.face=n[Math.floor(t-2)]??n[4]}return i}if(i.face=1+e.int(6),i.type==="split"){let t;do t=1+e.int(6);while(t===i.face);i.face2=t}return i}function qx(i,e){if(i.type==="lead")return[1];if(i.type==="split")return[i.face,i.face2];if(i.type==="echo"){const t={};for(const s of e)if(s!==i&&s.type!=="echo")for(const r of qx(s,e))t[r]=(t[r]||0)+1;const n=Object.entries(t).sort((s,r)=>r[1]-s[1]||r[0]-s[0])[0];return[n?+n[0]:i.face]}return[i.face]}function hi(i,e,t,n){const s=qx(i,e);return s.includes(t)||n&&t!==1&&s.includes(1)?i.type==="glass"?2:1:0}function qa(i,e,t){let n=0;for(const s of i.dice)n+=hi(s,i.dice,e,t);return i.charms?.includes("lastStand")&&i.dice.length===1&&(n*=2),n}class Ho{constructor({players:e,rules:t,R:n,starter:s=0}){this.players=e.map(r=>({...r,lost:[],out:!1,charms:r.charms||[]})),this.rules={wild:!0,raiseTwo:!1,hideSixes:!1,...t},this.R=n,this.starter=s,this.round=0,this.log=[],this.thickSkinUsed=!1,this.over=!1}get human(){return this.players.find(e=>e.human)}alive(){return this.players.filter(e=>!e.out)}totalDice(){return this.alive().reduce((e,t)=>e+t.dice.length,0)}faces(){return this.rules.wild?[2,3,4,5,6]:[1,2,3,4,5,6]}nextAlive(e){const t=this.players.length;for(let n=1;n<=t;n++){const s=(e+n)%t;if(!this.players[s].out)return s}return e}startRound(){this.round++;for(const t of this.alive())t.dice.forEach(n=>ca(n,this.R));this.players[this.starter].out&&(this.starter=this.nextAlive(this.starter)),this.turn=this.starter,this.bid=null,this.bids=[],this.phase="bidding",this.frozen=!1,this.doubleArmed=!1,this.rf={fidget:!1,doubleDown:!1,bidYet:!1,trickUsed:!1},this.known=new Map;const e=this.human;if(e&&!e.out&&e.charms.includes("cardSharp")){const t=this.alive().filter(n=>n!==e).flatMap(n=>n.dice);if(t.length){const n=this.R.pick(t);this.known.set(n.id,!0)}}return this}checkBid(e,t){if(!this.faces().includes(t))return"You can’t bid on that face here.";if(!Number.isInteger(e)||e<1)return"Bid at least one.";const n=this.bid;return n?this.rules.raiseTwo||this.frozen?e>=n.count+2?"":`Raise the count by at least 2 (to ${n.count+2}).`:e>n.count||e===n.count&&t>n.face?"":"Raise the count, or keep it and pick a higher face.":""}minBid(){const e=this.bid,t=this.faces();if(!e)return{count:1,face:t[0]};if(this.rules.raiseTwo||this.frozen)return{count:e.count+2,face:e.face};const n=t.find(s=>s>e.face);return n?{count:e.count,face:n}:{count:e.count+1,face:t[0]}}doBid(e,t,n,{freeze:s=!1}={}){if(this.phase!=="bidding"||this.players[this.turn].id!==e)throw new Error("Not your turn");const r=this.checkBid(t,n);if(r)throw new Error(r);const a=this.players[this.turn];return this.bid={count:t,face:n,by:e},this.bids.push({...this.bid,total:this.trueTotal(n)}),this.frozen=!!s,a.human&&(this.rf.bidYet=!0),a.human&&a.charms.includes("doubleDown")&&!this.rf.doubleDown&&!s?(this.doubleArmed=!0,this.rf.doubleDown=!0,{type:"bid",pid:e,count:t,face:n,again:!0}):(this.doubleArmed=!1,this.turn=this.nextAlive(this.turn),{type:"bid",pid:e,count:t,face:n})}passDouble(){this.doubleArmed&&(this.doubleArmed=!1,this.turn=this.nextAlive(this.turn))}trueTotal(e){return this.alive().reduce((t,n)=>t+qa(n,e,this.rules.wild),0)}challenge(e,t){if(this.phase!=="bidding"||!this.bid)throw new Error("Nothing to challenge");if(this.players[this.turn].id!==e)throw new Error("Not your turn");this.doubleArmed&&(this.doubleArmed=!1);const n=this.players[this.turn],s=this.players.find(p=>p.id===this.bid.by),{count:r,face:a}=this.bid,o=this.trueTotal(a),x=this.alive().map(p=>({id:p.id,n:qa(p,a,this.rules.wild)})),c={kind:t,caller:n.id,bidder:s.id,bid:{count:r,face:a},total:o,perPlayer:x,chips:0,notes:[],losers:[],gainer:null,shattered:[]},l=this.human;if(t==="liar"){const p=o>=r?n:s;c.correct=o<r,this._lose(p,c),l&&n===l&&c.correct&&(c.chips+=1,c.notes.push("+1 chip for a correct call"))}else if(c.correct=o===r,c.correct){if(this._gain(n,c),l&&n===l){const p=l.charms.includes("spotSniper")?6:2;c.chips+=p,c.notes.push(`+${p} chips for spot on`)}}else this._lose(n,c);if(l&&l.charms.includes("pokerFace")&&!c.losers.includes(l.id)){const p=this.bids.filter(E=>E.by===l.id&&E.total<E.count&&!(E===this.bids.at(-1)&&t==="liar")).length;p&&(c.chips+=3*p,c.notes.push(`+${3*p} chips: Poker Face`))}this.phase="reveal";const d=this.players.find(p=>p.id===c.losers[0]);this.starter=d?this.players.indexOf(d):this.players.indexOf(n),d?.out&&(this.starter=this.nextAlive(this.starter));const u=l&&l.out;return(this.alive().length<=1||u)&&(this.over=!0,c.over=!0,c.won=!u&&l?!0:this.alive()[0]?.id),this.log.push(c),c}_lose(e,t){const n=this.human;if(e===n&&n.charms.includes("thickSkin")&&!this.thickSkinUsed){this.thickSkinUsed=!0,t.saved=e.id,t.notes.push("Thick Skin saved your die");return}const s=this.bid.face;let r=e.dice.findIndex(o=>o.type==="glass"&&hi(o,e.dice,s,this.rules.wild)>0);r>=0?t.shattered.push({pid:e.id,die:e.dice[r]}):(r=e.dice.findIndex(o=>o.type==="standard"),r<0&&(r=e.dice.length-1));const[a]=e.dice.splice(r,1);t.shattered.some(o=>o.die===a)||e.lost.push(a),t.losers.push(e.id),e.dice.length||(e.out=!0,t.eliminated=e.id),n&&e!==n&&n.charms.includes("taxCollector")&&(t.chips+=1,t.notes.push("+1 chip: Tax Collector"))}_gain(e,t){e.lost.length&&(e.dice.push(e.lost.pop()),t.gainer=e.id)}canPreBid(){return this.phase==="bidding"&&this.players[this.turn]?.human&&!this.rf.bidYet}fidget(e){const t=this.human;if(!t.charms.includes("fidget")||this.rf.fidget||!this.canPreBid())throw new Error("Can’t fidget now");this.rf.fidget=!0,ca(t.dice[e],this.R)}trickPeek(e){const t=this.players.find(n=>n.id===e);for(const n of t.dice)this.known.set(n.id,!0)}trickShake(){if(!this.canPreBid())throw new Error("Use it before you bid");this.human.dice.forEach(e=>ca(e,this.R))}trickSwap(e){const t=this.human,n=this.players[this.nextAlive(this.players.indexOf(t))],s=this.R.int(n.dice.length),r=t.dice[e],a=n.dice[s];return t.dice[e]=a,n.dice[s]=r,{from:n.id,got:a}}humanOdds(){const e=this.human;if(!this.bid||!e)return null;const{count:t,face:n}=this.bid,s=this.rules.wild;let r=0;const a=[];for(const x of e.dice){if(this.rules.hideSixes&&x.face===6&&x.type!=="split"){a.push(x);continue}r+=hi(x,e.dice,n,s)}e.charms.includes("lastStand")&&e.dice.length===1&&(r*=2);for(const x of this.alive())if(x!==e)for(const c of x.dice)this.known.has(c.id)?r+=hi(c,x.dice,n,s):a.push(c);const o=t-r;return o<=0?1:Yx(a,n,s).slice(o).reduce((x,c)=>x+c,0)}}function Sl(i,e,t){const n=t&&e!==1?.3333333333333333:.16666666666666666;if(i.type==="lead")return t||e===1?[0,1,0]:[1,0,0];if(i.type==="glass")return[1-n,0,n];if(i.type==="split"){const s=t&&e!==1?.6:.3333333333333333;return[1-s,s,0]}return[1-n,n,0]}function Yx(i,e,t){let n=[1];for(const s of i){const r=Sl(s,e,t),a=new Array(n.length+2).fill(0);n.forEach((o,x)=>r.forEach((c,l)=>{a[x+l]+=o*c})),n=a}return n}function Kx(i,e=i.R){const t=i.players[i.turn],n=Wa[t.personality]||Wa.statistician,s=i.rules.wild,r=i.alive().filter(A=>A!==t).flatMap(A=>A.dice);r.length;const a=A=>qa(t,A,s),o={},x=A=>o[A]||(o[A]=Yx(r,A,s)),c=(A,f)=>{const m=A-a(f);return m<=0?1:x(f).slice(m).reduce((_,b)=>_+b,0)},l=(A,f)=>x(f)[A-a(f)]||0,d=i.bid;if(d){if(c(d.count,d.face)<n.callBelow)return l(d.count,d.face)>.3&&e()<n.spot?{action:"spot"}:{action:"liar"};if(l(d.count,d.face)>.36&&e()<n.spot*.5)return{action:"spot"}}const u=i.minBid(),p=[];for(let A=u.count;A<=u.count+3;A++)for(const f of i.faces())i.checkBid(A,f)===""&&p.push({c:A,f,p:c(A,f),mine:a(f)});if(!p.length)return{action:"liar"};if(e()<n.bluff){const A=p.filter(f=>f.mine===0).sort((f,m)=>f.c-m.c);if(A.length){const f=A[0];return{action:"bid",count:f.c,face:f.f}}}if(t.personality==="copycat"&&d){const A=p.filter(f=>f.f===d.face).sort((f,m)=>f.c-m.c)[0];if(A&&A.p>=.45)return{action:"bid",count:A.c,face:A.f}}p.sort((A,f)=>f.p-A.p||A.c-f.c||f.mine-A.mine);const E=p[0];if(d&&E.p<n.callBelow*.9)return{action:"liar"};if(!d){const A=[...i.faces()].sort((_,b)=>a(b)-a(_)||b-_)[0],f=x(A).reduce((_,b,C)=>_+b*C,0),m=a(A)+Math.floor(f*.7);return{action:"bid",count:Math.max(1,m),face:A}}return{action:"bid",count:E.c,face:E.f}}class ta{constructor(e=(Date.now()^Math.random()*1e9)>>>0){this.seed=e,this.R=zs(e),this.index=0,this.hearts=yl,this.chips=Fl,this.bag=Array.from({length:Ml},()=>bs()),this.charms=[],this.tricks=[],this.stats={tablesWon:0,challengesWon:0,bluffs:0,chipsEarned:0},this.shop=null,this.status="map"}get spec(){return $a[this.index]}get boss(){return this.spec.boss?Va[this.spec.boss]:null}newTable(){const e=this.spec,t=this.R,n=t.shuffle(Dl),s=e.opps.map((o,x)=>{const[c,l]=n[x];return{id:"ai"+x,name:c,personality:l,dice:Array.from({length:o},()=>bs())}});e.boss&&(s[0].name=Va[e.boss].name,s[0].personality="boss",s[0].boss=e.boss);const r={id:"you",name:"You",human:!0,dice:this.bag.map(o=>({...o})),charms:[...this.charms]},a={wild:e.boss!=="dealer",raiseTwo:e.boss==="double",hideSixes:e.boss==="shade"};return this.status="table",this.table=new Ho({players:[r,...s],rules:a,R:t,starter:t.int(s.length+1)}),this.table}applyRound(e){e.chips&&(this.chips+=e.chips,this.stats.chipsEarned+=e.chips),e.caller==="you"&&e.correct&&this.stats.challengesWon++;for(const t of e.shattered)if(t.pid==="you"){const n=this.bag.findIndex(s=>s.id===t.die.id);n>=0&&(this.bag[n]=bs())}}finishTable(e){if(e){const t=this.table.human,n=[["Table won",5],["Dice left",t.dice.length]];this.charms.includes("hoarder")&&n.push(["Hoarder",Math.min(5,Math.floor(this.chips/5))]);const s=n.reduce((r,a)=>r+a[1],0);return this.chips+=s,this.stats.chipsEarned+=s,this.stats.tablesWon++,this.index++,this.index>=$a.length?(this.status="won",{lines:n,total:s,runWon:!0}):(this.openShop(),{lines:n,total:s})}return this.hearts--,this.status=this.hearts<=0?"lost":"map",{lost:!0,hearts:this.hearts}}openShop(){this.status="shop",this.shop={rerolls:0,offers:[],tricks:[]},this.rollShop()}rollShop(){const e=this.R,t=Object.keys(En).filter(a=>!this.charms.includes(a)),n=Object.keys(Gs).filter(a=>a!=="standard"),s=[],r=new Set;for(;s.length<3;){const a=e()<.45||!t.length,o=a?e.pick(n):e.pick(t);r.has(o)||(r.add(o),s.push(a?{kind:"die",key:o,price:Gs[o].price}:{kind:"charm",key:o,price:En[o].price}))}this.shop.offers=s,this.shop.tricks=e.shuffle(Object.keys(Xn)).slice(0,2).map(a=>({kind:"trick",key:a,price:Xn[a].price}))}rerollCost(){return 2+this.shop.rerolls}reroll(){const e=this.rerollCost();if(this.chips<e)throw new Error("Not enough chips");this.chips-=e,this.shop.rerolls++,this.rollShop()}buy(e,{slot:t,loadedFace:n}={}){if(e.sold)throw new Error("Sold out");if(this.chips<e.price)throw new Error("Not enough chips");if(e.kind==="charm"){if(this.charms.length>=5)throw new Error("Charm slots full: sell one first");this.charms.push(e.key)}else if(e.kind==="trick"){if(this.tricks.length>=2)throw new Error("You can hold 2 tricks");this.tricks.push(e.key)}else{if(t==null)throw new Error("Pick a die to replace");this.bag[t]=bs(e.key,e.key==="loaded"?{loadedFace:n||6}:{})}this.chips-=e.price,e.sold=!0}sellCharm(e){const t=this.charms[e];t&&(this.chips+=Math.floor(En[t].price/2),this.charms.splice(e,1))}leaveShop(){this.status="map",this.shop=null}useTrick(e){const t=this.tricks.indexOf(e);if(t<0)throw new Error("No such trick");this.tricks.splice(t,1)}toJSON(){const{seed:e,index:t,hearts:n,chips:s,bag:r,charms:a,tricks:o,stats:x,status:c,shop:l}=this;return{v:1,seed:e,index:t,hearts:n,chips:s,bag:r,charms:a,tricks:o,stats:x,status:c==="table"?"map":c,shop:l,rState:this.R()}}static fromJSON(e){const t=new ta(e.seed);Object.assign(t,{index:e.index,hearts:e.hearts,chips:e.chips,bag:e.bag,charms:e.charms,tricks:e.tricks,stats:e.stats,status:e.status,shop:e.shop}),t.R=zs(e.rState*4294967296>>>0);for(const n of t.bag)Xa=Math.max(Xa,n.id);return t}}const Vo="187",bl=0,T0=1,wl=2,Rs=1,Tl=2,ws=3,bi=0,jt=1,pn=2,ts=0,Ls=1,P0=2,R0=3,L0=4,Pl=5,Ji=100,Rl=101,Ll=102,kl=103,Il=104,Nl=200,Ul=201,Ol=202,zl=203,Jx=204,Zx=205,Gl=206,Hl=207,Vl=208,Wl=209,$l=210,Xl=211,ql=212,Yl=213,Kl=214,Ya=0,Ka=1,Ja=2,Hs=3,Za=4,Qa=5,ja=6,eo=7,Qx=0,Jl=1,Zl=2,Wn=0,jx=1,ec=2,tc=3,Wo=4,nc=5,ic=6,sc=7,rc=300,os=301,Vs=302,la=303,da=304,Ws=1e3,Hn=1001,to=1002,zt=1003,Ql=1004,ir=1005,sn=1006,ua=1007,ci=1008,xn=1009,ac=1010,oc=1011,$s=1012,$o=1013,Pn=1014,Sn=1015,Rn=1016,Xo=1017,qo=1018,xs=1020,xc=35902,cc=35899,lc=1021,dc=1022,bn=1023,mi=1026,li=1027,uc=1028,Yo=1029,wi=1030,Ko=1031,Jo=1033,br=33776,wr=33777,Tr=33778,Pr=33779,no=35840,io=35841,so=35842,ro=35843,ao=36196,oo=37492,xo=37496,co=37488,lo=37489,Ur=37490,uo=37491,ho=37808,fo=37809,po=37810,mo=37811,Eo=37812,go=37813,Ao=37814,Co=37815,_o=37816,vo=37817,Bo=37818,Do=37819,Mo=37820,Fo=37821,yo=36492,So=36494,bo=36495,wo=36283,To=36284,Or=36285,Po=36286,jl=3200,Ro=0,ed=1,oi="",St="srgb",zr="srgb-linear",Gr="linear",ht="srgb",ha=7680,td=519,nd=512,id=513,sd=514,hc=515,rd=516,ad=517,fc=518,pc=519,od=35044,k0="300 es",Bn=2e3,Xs=2001;function xd(i){for(let e=i.length-1;e>=0;--e)if(i[e]>=65535)return!0;return!1}function Hr(i){return document.createElementNS("http://www.w3.org/1999/xhtml",i)}function cd(){const i=Hr("canvas");return i.style.display="block",i}const I0={};function N0(...i){const e="THREE."+i.shift();console.log(e,...i)}function mc(i){const e=i[0];if(typeof e=="string"&&e.startsWith("TSL:")){const t=i[1];t&&t.isStackTrace?i[0]+=" "+t.getLocation():i[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return i}function Ve(...i){i=mc(i);const e="THREE."+i.shift();{const t=i[0];t&&t.isStackTrace?console.warn(t.getError(e)):console.warn(e,...i)}}function lt(...i){i=mc(i);const e="THREE."+i.shift();{const t=i[0];t&&t.isStackTrace?console.error(t.getError(e)):console.error(e,...i)}}function ns(...i){const e=i.join(" ");e in I0||(I0[e]=!0,Ve(...i))}function ld(i,e,t){return new Promise(function(n,s){function r(){switch(i.clientWaitSync(e,i.SYNC_FLUSH_COMMANDS_BIT,0)){case i.WAIT_FAILED:s();break;case i.TIMEOUT_EXPIRED:setTimeout(r,t);break;default:n()}}setTimeout(r,t)})}const dd={[Ya]:Ya,[Ja]:ja,[Za]:Za,[Hs]:Qa,[Ka]:Ka,[ja]:Ja,[eo]:eo,[Qa]:Hs};class ki{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});const n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){const n=this._listeners;return n===void 0?!1:n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){const n=this._listeners;if(n===void 0)return;const s=n[e];if(s!==void 0){const r=s.indexOf(t);r!==-1&&s.splice(r,1)}}dispatchEvent(e){const t=this._listeners;if(t===void 0)return;const n=t[e.type];if(n!==void 0){e.target=this;const s=n.slice(0);for(let r=0,a=s.length;r<a;r++)s[r].call(this,e);e.target=null}}}const Vt=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],fa=Math.PI/180,Vr=180/Math.PI;function Zs(){const i=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(Vt[i&255]+Vt[i>>8&255]+Vt[i>>16&255]+Vt[i>>24&255]+"-"+Vt[e&255]+Vt[e>>8&255]+"-"+Vt[e>>16&15|64]+Vt[e>>24&255]+"-"+Vt[t&63|128]+Vt[t>>8&255]+"-"+Vt[t>>16&255]+Vt[t>>24&255]+Vt[n&255]+Vt[n>>8&255]+Vt[n>>16&255]+Vt[n>>24&255]).toLowerCase()}function tt(i,e,t){return Math.max(e,Math.min(t,i))}function ud(i,e){return(i%e+e)%e}function pa(i,e,t){return(1-t)*i+t*e}function hd(i){return Math.pow(2,Math.floor(Math.log(i)/Math.LN2))}function Zo(i){switch(i.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function fd(i,e){if(e.constructor===Float32Array)return i;const t=Zo(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(i/t,-1)}function pd(i,e){if(e.constructor===Float32Array)return i;const t=Zo(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(i*t)}const m0=class m0{constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("THREE.Vector2: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){const t=this.x,n=this.y,s=e.elements;return this.x=s[0]*t+s[3]*n+s[6],this.y=s[1]*t+s[4]*n+s[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=tt(this.x,e.x,t.x),this.y=tt(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=tt(this.x,e,t),this.y=tt(this.y,e,t),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(tt(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){const t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;const n=this.dot(e)/t;return Math.acos(tt(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){const t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){const n=Math.cos(t),s=Math.sin(t),r=this.x-e.x,a=this.y-e.y;return this.x=r*n-a*s+e.x,this.y=r*s+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}};m0.prototype.isVector2=!0;let Ke=m0;class on{constructor(e=0,t=0,n=0,s=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=s}static slerpFlat(e,t,n,s,r,a,o){let x=n[s+0],c=n[s+1],l=n[s+2],d=n[s+3],u=r[a+0],p=r[a+1],E=r[a+2],A=r[a+3];if(d!==A||x!==u||c!==p||l!==E){let f=x*u+c*p+l*E+d*A;f<0&&(u=-u,p=-p,E=-E,A=-A,f=-f);let m=1-o;if(f<.9995){const _=Math.acos(f),b=Math.sin(_);m=Math.sin(m*_)/b,o=Math.sin(o*_)/b,x=x*m+u*o,c=c*m+p*o,l=l*m+E*o,d=d*m+A*o}else{x=x*m+u*o,c=c*m+p*o,l=l*m+E*o,d=d*m+A*o;const _=1/Math.sqrt(x*x+c*c+l*l+d*d);x*=_,c*=_,l*=_,d*=_}}e[t]=x,e[t+1]=c,e[t+2]=l,e[t+3]=d}static multiplyQuaternionsFlat(e,t,n,s,r,a){const o=n[s],x=n[s+1],c=n[s+2],l=n[s+3],d=r[a],u=r[a+1],p=r[a+2],E=r[a+3];return e[t]=o*E+l*d+x*p-c*u,e[t+1]=x*E+l*u+c*d-o*p,e[t+2]=c*E+l*p+o*u-x*d,e[t+3]=l*E-o*d-x*u-c*p,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,s){return this._x=e,this._y=t,this._z=n,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){const n=e._x,s=e._y,r=e._z,a=e._order,o=Math.cos,x=Math.sin,c=o(n/2),l=o(s/2),d=o(r/2),u=x(n/2),p=x(s/2),E=x(r/2);switch(a){case"XYZ":this._x=u*l*d+c*p*E,this._y=c*p*d-u*l*E,this._z=c*l*E+u*p*d,this._w=c*l*d-u*p*E;break;case"YXZ":this._x=u*l*d+c*p*E,this._y=c*p*d-u*l*E,this._z=c*l*E-u*p*d,this._w=c*l*d+u*p*E;break;case"ZXY":this._x=u*l*d-c*p*E,this._y=c*p*d+u*l*E,this._z=c*l*E+u*p*d,this._w=c*l*d-u*p*E;break;case"ZYX":this._x=u*l*d-c*p*E,this._y=c*p*d+u*l*E,this._z=c*l*E-u*p*d,this._w=c*l*d+u*p*E;break;case"YZX":this._x=u*l*d+c*p*E,this._y=c*p*d+u*l*E,this._z=c*l*E-u*p*d,this._w=c*l*d-u*p*E;break;case"XZY":this._x=u*l*d-c*p*E,this._y=c*p*d-u*l*E,this._z=c*l*E+u*p*d,this._w=c*l*d+u*p*E;break;default:Ve("Quaternion: .setFromEuler() encountered an unknown order: "+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){const n=t/2,s=Math.sin(n);return this._x=e.x*s,this._y=e.y*s,this._z=e.z*s,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){const t=e.elements,n=t[0],s=t[4],r=t[8],a=t[1],o=t[5],x=t[9],c=t[2],l=t[6],d=t[10],u=n+o+d;if(u>0){const p=.5/Math.sqrt(u+1);this._w=.25/p,this._x=(l-x)*p,this._y=(r-c)*p,this._z=(a-s)*p}else if(n>o&&n>d){const p=2*Math.sqrt(1+n-o-d);this._w=(l-x)/p,this._x=.25*p,this._y=(s+a)/p,this._z=(r+c)/p}else if(o>d){const p=2*Math.sqrt(1+o-n-d);this._w=(r-c)/p,this._x=(s+a)/p,this._y=.25*p,this._z=(x+l)/p}else{const p=2*Math.sqrt(1+d-n-o);this._w=(a-s)/p,this._x=(r+c)/p,this._y=(x+l)/p,this._z=.25*p}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(tt(this.dot(e),-1,1)))}rotateTowards(e,t){const n=this.angleTo(e);if(n===0)return this;const s=Math.min(1,t/n);return this.slerp(e,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){const n=e._x,s=e._y,r=e._z,a=e._w,o=t._x,x=t._y,c=t._z,l=t._w;return this._x=n*l+a*o+s*c-r*x,this._y=s*l+a*x+r*o-n*c,this._z=r*l+a*c+n*x-s*o,this._w=a*l-n*o-s*x-r*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,s=e._y,r=e._z,a=e._w,o=this.dot(e);o<0&&(n=-n,s=-s,r=-r,a=-a,o=-o);let x=1-t;if(o<.9995){const c=Math.acos(o),l=Math.sin(c);x=Math.sin(x*c)/l,t=Math.sin(t*c)/l,this._x=this._x*x+n*t,this._y=this._y*x+s*t,this._z=this._z*x+r*t,this._w=this._w*x+a*t,this._onChangeCallback()}else this._x=this._x*x+n*t,this._y=this._y*x+s*t,this._z=this._z*x+r*t,this._w=this._w*x+a*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){const e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),s=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(s*Math.sin(e),s*Math.cos(e),r*Math.sin(t),r*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}}const E0=class E0{constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("THREE.Vector3: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(U0.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(U0.setFromAxisAngle(e,t))}applyMatrix3(e){const t=this.x,n=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6]*s,this.y=r[1]*t+r[4]*n+r[7]*s,this.z=r[2]*t+r[5]*n+r[8]*s,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){const t=this.x,n=this.y,s=this.z,r=e.elements,a=1/(r[3]*t+r[7]*n+r[11]*s+r[15]);return this.x=(r[0]*t+r[4]*n+r[8]*s+r[12])*a,this.y=(r[1]*t+r[5]*n+r[9]*s+r[13])*a,this.z=(r[2]*t+r[6]*n+r[10]*s+r[14])*a,this}applyQuaternion(e){const t=this.x,n=this.y,s=this.z,r=e.x,a=e.y,o=e.z,x=e.w,c=2*(a*s-o*n),l=2*(o*t-r*s),d=2*(r*n-a*t);return this.x=t+x*c+a*d-o*l,this.y=n+x*l+o*c-r*d,this.z=s+x*d+r*l-a*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){const t=this.x,n=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[4]*n+r[8]*s,this.y=r[1]*t+r[5]*n+r[9]*s,this.z=r[2]*t+r[6]*n+r[10]*s,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=tt(this.x,e.x,t.x),this.y=tt(this.y,e.y,t.y),this.z=tt(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=tt(this.x,e,t),this.y=tt(this.y,e,t),this.z=tt(this.z,e,t),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(tt(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){const n=e.x,s=e.y,r=e.z,a=t.x,o=t.y,x=t.z;return this.x=s*x-r*o,this.y=r*a-n*x,this.z=n*o-s*a,this}projectOnVector(e){const t=e.lengthSq();if(t===0)return this.set(0,0,0);const n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return ma.copy(this).projectOnVector(e),this.sub(ma)}reflect(e){return this.sub(ma.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){const t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;const n=this.dot(e)/t;return Math.acos(tt(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){const t=this.x-e.x,n=this.y-e.y,s=this.z-e.z;return t*t+n*n+s*s}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){const s=Math.sin(t)*e;return this.x=s*Math.sin(n),this.y=Math.cos(t)*e,this.z=s*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){const t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){const t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),s=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=s,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){const e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}};E0.prototype.isVector3=!0;let H=E0;const ma=new H,U0=new on,g0=class g0{constructor(e,t,n,s,r,a,o,x,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,s,r,a,o,x,c)}set(e,t,n,s,r,a,o,x,c){const l=this.elements;return l[0]=e,l[1]=s,l[2]=o,l[3]=t,l[4]=r,l[5]=x,l[6]=n,l[7]=a,l[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){const t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){const t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){const n=e.elements,s=t.elements,r=this.elements,a=n[0],o=n[3],x=n[6],c=n[1],l=n[4],d=n[7],u=n[2],p=n[5],E=n[8],A=s[0],f=s[3],m=s[6],_=s[1],b=s[4],C=s[7],D=s[2],v=s[5],h=s[8];return r[0]=a*A+o*_+x*D,r[3]=a*f+o*b+x*v,r[6]=a*m+o*C+x*h,r[1]=c*A+l*_+d*D,r[4]=c*f+l*b+d*v,r[7]=c*m+l*C+d*h,r[2]=u*A+p*_+E*D,r[5]=u*f+p*b+E*v,r[8]=u*m+p*C+E*h,this}multiplyScalar(e){const t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){const e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],a=e[4],o=e[5],x=e[6],c=e[7],l=e[8];return t*a*l-t*o*c-n*r*l+n*o*x+s*r*c-s*a*x}invert(){const e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],a=e[4],o=e[5],x=e[6],c=e[7],l=e[8],d=l*a-o*c,u=o*x-l*r,p=c*r-a*x,E=t*d+n*u+s*p;if(E===0)return this.set(0,0,0,0,0,0,0,0,0);const A=1/E;return e[0]=d*A,e[1]=(s*c-l*n)*A,e[2]=(o*n-s*a)*A,e[3]=u*A,e[4]=(l*t-s*x)*A,e[5]=(s*r-o*t)*A,e[6]=p*A,e[7]=(n*x-c*t)*A,e[8]=(a*t-n*r)*A,this}transpose(){let e;const t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){const t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,s,r,a,o){const x=Math.cos(r),c=Math.sin(r);return this.set(n*x,n*c,-n*(x*a+c*o)+a+e,-s*c,s*x,-s*(-c*a+x*o)+o+t,0,0,1),this}scale(e,t){return ns("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(Ea.makeScale(e,t)),this}rotate(e){return ns("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(Ea.makeRotation(-e)),this}translate(e,t){return ns("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(Ea.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){const t=this.elements,n=e.elements;for(let s=0;s<9;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){const n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}};g0.prototype.isMatrix3=!0;let Xe=g0;const Ea=new Xe,O0=new Xe().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),z0=new Xe().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function md(){const i={enabled:!0,workingColorSpace:zr,spaces:{},convert:function(s,r,a){return this.enabled===!1||r===a||!r||!a||(this.spaces[r].transfer===ht&&(s.r=$n(s.r),s.g=$n(s.g),s.b=$n(s.b)),this.spaces[r].primaries!==this.spaces[a].primaries&&(s.applyMatrix3(this.spaces[r].toXYZ),s.applyMatrix3(this.spaces[a].fromXYZ)),this.spaces[a].transfer===ht&&(s.r=is(s.r),s.g=is(s.g),s.b=is(s.b))),s},workingToColorSpace:function(s,r){return this.convert(s,this.workingColorSpace,r)},colorSpaceToWorking:function(s,r){return this.convert(s,r,this.workingColorSpace)},getPrimaries:function(s){return this.spaces[s].primaries},getTransfer:function(s){return s===oi?Gr:this.spaces[s].transfer},getToneMappingMode:function(s){return this.spaces[s].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(s,r=this.workingColorSpace){return s.fromArray(this.spaces[r].luminanceCoefficients)},define:function(s){Object.assign(this.spaces,s)},_getMatrix:function(s,r,a){return s.copy(this.spaces[a].fromXYZ).multiply(this.spaces[r].toXYZ)},_getDrawingBufferColorSpace:function(s){return this.spaces[s].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(s=this.workingColorSpace){return this.spaces[s].workingColorSpaceConfig.unpackColorSpace}},e=[.64,.33,.3,.6,.15,.06],t=[.2126,.7152,.0722],n=[.3127,.329];return i.define({[zr]:{primaries:e,whitePoint:n,transfer:Gr,toXYZ:O0,fromXYZ:z0,luminanceCoefficients:t,workingColorSpaceConfig:{unpackColorSpace:St},outputColorSpaceConfig:{drawingBufferColorSpace:St}},[St]:{primaries:e,whitePoint:n,transfer:ht,toXYZ:O0,fromXYZ:z0,luminanceCoefficients:t,outputColorSpaceConfig:{drawingBufferColorSpace:St}}}),i}const st=md();function $n(i){return i<.04045?i*.0773993808:Math.pow(i*.9478672986+.0521327014,2.4)}function is(i){return i<.0031308?i*12.92:1.055*Math.pow(i,.41666)-.055}let Ni;class Ed{static getDataURL(e,t="image/png"){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{Ni===void 0&&(Ni=Hr("canvas")),Ni.width=e.width,Ni.height=e.height;const s=Ni.getContext("2d");e instanceof ImageData?s.putImageData(e,0,0):s.drawImage(e,0,0,e.width,e.height),n=Ni}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){const t=Hr("canvas");t.width=e.width,t.height=e.height;const n=t.getContext("2d");n.drawImage(e,0,0,e.width,e.height);const s=n.getImageData(0,0,e.width,e.height),r=s.data;for(let a=0;a<r.length;a++)r[a]=$n(r[a]/255)*255;return n.putImageData(s,0,0),t}else if(e.data){const t=e.data.slice(0);for(let n=0;n<t.length;n++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[n]=Math.floor($n(t[n]/255)*255):t[n]=$n(t[n]);return{data:t,width:e.width,height:e.height}}else return Ve("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}}let gd=0;class Qo{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:gd++}),this.uuid=Zs(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){const t=this.data;return typeof HTMLVideoElement<"u"&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<"u"&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t!==null?e.set(t.width||0,t.height||0,t.depth||0):e.set(0,0,0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){const t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];const n={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let a=0,o=s.length;a<o;a++)s[a].isDataTexture?r.push(ga(s[a].image)):r.push(ga(s[a]))}else r=ga(s);n.url=r}return t||(e.images[this.uuid]=n),n}}function ga(i){return typeof HTMLImageElement<"u"&&i instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&i instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&i instanceof ImageBitmap?Ed.getDataURL(i):i.data?{data:Array.from(i.data),width:i.width,height:i.height,type:i.data.constructor.name}:(Ve("Texture: Unable to serialize Texture."),{})}let Ad=0;const Aa=new H;class qt extends ki{constructor(e=qt.DEFAULT_IMAGE,t=qt.DEFAULT_MAPPING,n=Hn,s=Hn,r=sn,a=ci,o=bn,x=xn,c=qt.DEFAULT_ANISOTROPY,l=oi){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Ad++}),this.uuid=Zs(),this.name="",this.source=new Qo(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=n,this.wrapT=s,this.magFilter=r,this.minFilter=a,this.anisotropy=c,this.format=o,this.internalFormat=null,this.type=x,this.offset=new Ke(0,0),this.repeat=new Ke(1,1),this.center=new Ke(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Xe,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=l,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(e&&e.depth&&e.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Aa).x}get height(){return this.source.getSize(Aa).y}get depth(){return this.source.getSize(Aa).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(const t in e){const n=e[t];if(n===void 0){Ve(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}const s=this[t];if(s===void 0){Ve(`Texture.setValues(): property '${t}' does not exist.`);continue}s&&n&&s.isVector2&&n.isVector2||s&&n&&s.isVector3&&n.isVector3||s&&n&&s.isMatrix3&&n.isMatrix3?s.copy(n):this[t]=n}}toJSON(e){const t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];const n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==rc)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case Ws:e.x=e.x-Math.floor(e.x);break;case Hn:e.x=e.x<0?0:1;break;case to:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case Ws:e.y=e.y-Math.floor(e.y);break;case Hn:e.y=e.y<0?0:1;break;case to:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}}qt.DEFAULT_IMAGE=null;qt.DEFAULT_MAPPING=rc;qt.DEFAULT_ANISOTROPY=1;const A0=class A0{constructor(e=0,t=0,n=0,s=1){this.x=e,this.y=t,this.z=n,this.w=s}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,s){return this.x=e,this.y=t,this.z=n,this.w=s,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("THREE.Vector4: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){const t=this.x,n=this.y,s=this.z,r=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*s+a[12]*r,this.y=a[1]*t+a[5]*n+a[9]*s+a[13]*r,this.z=a[2]*t+a[6]*n+a[10]*s+a[14]*r,this.w=a[3]*t+a[7]*n+a[11]*s+a[15]*r,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);const t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,s,r;const x=e.elements,c=x[0],l=x[4],d=x[8],u=x[1],p=x[5],E=x[9],A=x[2],f=x[6],m=x[10];if(Math.abs(l-u)<.01&&Math.abs(d-A)<.01&&Math.abs(E-f)<.01){if(Math.abs(l+u)<.1&&Math.abs(d+A)<.1&&Math.abs(E+f)<.1&&Math.abs(c+p+m-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;const b=(c+1)/2,C=(p+1)/2,D=(m+1)/2,v=(l+u)/4,h=(d+A)/4,g=(E+f)/4;return b>C&&b>D?b<.01?(n=0,s=.707106781,r=.707106781):(n=Math.sqrt(b),s=v/n,r=h/n):C>D?C<.01?(n=.707106781,s=0,r=.707106781):(s=Math.sqrt(C),n=v/s,r=g/s):D<.01?(n=.707106781,s=.707106781,r=0):(r=Math.sqrt(D),n=h/r,s=g/r),this.set(n,s,r,t),this}let _=Math.sqrt((f-E)*(f-E)+(d-A)*(d-A)+(u-l)*(u-l));return Math.abs(_)<.001&&(_=1),this.x=(f-E)/_,this.y=(d-A)/_,this.z=(u-l)/_,this.w=Math.acos((c+p+m-1)/2),this}setFromMatrixPosition(e){const t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=tt(this.x,e.x,t.x),this.y=tt(this.y,e.y,t.y),this.z=tt(this.z,e.z,t.z),this.w=tt(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=tt(this.x,e,t),this.y=tt(this.y,e,t),this.z=tt(this.z,e,t),this.w=tt(this.w,e,t),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(tt(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}};A0.prototype.isVector4=!0;let Dt=A0;class Cd extends ki{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:sn,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new Dt(0,0,e,t),this.scissorTest=!1,this.viewport=new Dt(0,0,e,t),this.textures=[];const s=n.count;for(let r=0;r<s;r++)this.textures[r]=new qt({width:e,height:t,depth:n.depth}),this.textures[r].isRenderTargetTexture=!0,this.textures[r].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){const t={minFilter:sn,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let n=0;n<this.textures.length;n++)this.textures[n].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=e,this.textures[s].image.height=t,this.textures[s].image.depth=n,this.textures[s].isData3DTexture!==!0&&(this.textures[s].isArrayTexture=this.textures[s].image.depth>1);this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;const s=Object.assign({},e.textures[t].image);this.textures[t].source=new Qo(s)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null)if(e.depthTexture.renderTarget===e){const t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture;else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}}class Tn extends Cd{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}}class Ec extends qt{constructor(e=null,t=1,n=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:s},this.magFilter=zt,this.minFilter=zt,this.wrapR=Hn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}}class _d extends qt{constructor(e=null,t=1,n=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:s},this.magFilter=zt,this.minFilter=zt,this.wrapR=Hn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}}const ea=class ea{constructor(e,t,n,s,r,a,o,x,c,l,d,u,p,E,A,f){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,s,r,a,o,x,c,l,d,u,p,E,A,f)}set(e,t,n,s,r,a,o,x,c,l,d,u,p,E,A,f){const m=this.elements;return m[0]=e,m[4]=t,m[8]=n,m[12]=s,m[1]=r,m[5]=a,m[9]=o,m[13]=x,m[2]=c,m[6]=l,m[10]=d,m[14]=u,m[3]=p,m[7]=E,m[11]=A,m[15]=f,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new ea().fromArray(this.elements)}copy(e){const t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){const t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){const t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();const t=this.elements,n=e.elements,s=1/Ui.setFromMatrixColumn(e,0).length(),r=1/Ui.setFromMatrixColumn(e,1).length(),a=1/Ui.setFromMatrixColumn(e,2).length();return t[0]=n[0]*s,t[1]=n[1]*s,t[2]=n[2]*s,t[3]=0,t[4]=n[4]*r,t[5]=n[5]*r,t[6]=n[6]*r,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){const t=this.elements,n=e.x,s=e.y,r=e.z,a=Math.cos(n),o=Math.sin(n),x=Math.cos(s),c=Math.sin(s),l=Math.cos(r),d=Math.sin(r);if(e.order==="XYZ"){const u=a*l,p=a*d,E=o*l,A=o*d;t[0]=x*l,t[4]=-x*d,t[8]=c,t[1]=p+E*c,t[5]=u-A*c,t[9]=-o*x,t[2]=A-u*c,t[6]=E+p*c,t[10]=a*x}else if(e.order==="YXZ"){const u=x*l,p=x*d,E=c*l,A=c*d;t[0]=u+A*o,t[4]=E*o-p,t[8]=a*c,t[1]=a*d,t[5]=a*l,t[9]=-o,t[2]=p*o-E,t[6]=A+u*o,t[10]=a*x}else if(e.order==="ZXY"){const u=x*l,p=x*d,E=c*l,A=c*d;t[0]=u-A*o,t[4]=-a*d,t[8]=E+p*o,t[1]=p+E*o,t[5]=a*l,t[9]=A-u*o,t[2]=-a*c,t[6]=o,t[10]=a*x}else if(e.order==="ZYX"){const u=a*l,p=a*d,E=o*l,A=o*d;t[0]=x*l,t[4]=E*c-p,t[8]=u*c+A,t[1]=x*d,t[5]=A*c+u,t[9]=p*c-E,t[2]=-c,t[6]=o*x,t[10]=a*x}else if(e.order==="YZX"){const u=a*x,p=a*c,E=o*x,A=o*c;t[0]=x*l,t[4]=A-u*d,t[8]=E*d+p,t[1]=d,t[5]=a*l,t[9]=-o*l,t[2]=-c*l,t[6]=p*d+E,t[10]=u-A*d}else if(e.order==="XZY"){const u=a*x,p=a*c,E=o*x,A=o*c;t[0]=x*l,t[4]=-d,t[8]=c*l,t[1]=u*d+A,t[5]=a*l,t[9]=p*d-E,t[2]=E*d-p,t[6]=o*l,t[10]=A*d+u}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(vd,e,Bd)}lookAt(e,t,n){const s=this.elements;return rn.subVectors(e,t),rn.lengthSq()===0&&(rn.z=1),rn.normalize(),Zn.crossVectors(n,rn),Zn.lengthSq()===0&&(Math.abs(n.z)===1?rn.x+=1e-4:rn.z+=1e-4,rn.normalize(),Zn.crossVectors(n,rn)),Zn.normalize(),sr.crossVectors(rn,Zn),s[0]=Zn.x,s[4]=sr.x,s[8]=rn.x,s[1]=Zn.y,s[5]=sr.y,s[9]=rn.y,s[2]=Zn.z,s[6]=sr.z,s[10]=rn.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){const n=e.elements,s=t.elements,r=this.elements,a=n[0],o=n[4],x=n[8],c=n[12],l=n[1],d=n[5],u=n[9],p=n[13],E=n[2],A=n[6],f=n[10],m=n[14],_=n[3],b=n[7],C=n[11],D=n[15],v=s[0],h=s[4],g=s[8],B=s[12],M=s[1],y=s[5],w=s[9],R=s[13],T=s[2],I=s[6],z=s[10],L=s[14],J=s[3],$=s[7],W=s[11],V=s[15];return r[0]=a*v+o*M+x*T+c*J,r[4]=a*h+o*y+x*I+c*$,r[8]=a*g+o*w+x*z+c*W,r[12]=a*B+o*R+x*L+c*V,r[1]=l*v+d*M+u*T+p*J,r[5]=l*h+d*y+u*I+p*$,r[9]=l*g+d*w+u*z+p*W,r[13]=l*B+d*R+u*L+p*V,r[2]=E*v+A*M+f*T+m*J,r[6]=E*h+A*y+f*I+m*$,r[10]=E*g+A*w+f*z+m*W,r[14]=E*B+A*R+f*L+m*V,r[3]=_*v+b*M+C*T+D*J,r[7]=_*h+b*y+C*I+D*$,r[11]=_*g+b*w+C*z+D*W,r[15]=_*B+b*R+C*L+D*V,this}multiplyScalar(e){const t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){const e=this.elements,t=e[0],n=e[4],s=e[8],r=e[12],a=e[1],o=e[5],x=e[9],c=e[13],l=e[2],d=e[6],u=e[10],p=e[14],E=e[3],A=e[7],f=e[11],m=e[15],_=x*p-c*u,b=o*p-c*d,C=o*u-x*d,D=a*p-c*l,v=a*u-x*l,h=a*d-o*l;return t*(A*_-f*b+m*C)-n*(E*_-f*D+m*v)+s*(E*b-A*D+m*h)-r*(E*C-A*v+f*h)}determinantAffine(){const e=this.elements,t=e[0],n=e[4],s=e[8],r=e[1],a=e[5],o=e[9],x=e[2],c=e[6],l=e[10];return t*(a*l-o*c)-n*(r*l-o*x)+s*(r*c-a*x)}transpose(){const e=this.elements;let t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){const s=this.elements;return e.isVector3?(s[12]=e.x,s[13]=e.y,s[14]=e.z):(s[12]=e,s[13]=t,s[14]=n),this}invert(){const e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],a=e[4],o=e[5],x=e[6],c=e[7],l=e[8],d=e[9],u=e[10],p=e[11],E=e[12],A=e[13],f=e[14],m=e[15],_=t*o-n*a,b=t*x-s*a,C=t*c-r*a,D=n*x-s*o,v=n*c-r*o,h=s*c-r*x,g=l*A-d*E,B=l*f-u*E,M=l*m-p*E,y=d*f-u*A,w=d*m-p*A,R=u*m-p*f,T=_*R-b*w+C*y+D*M-v*B+h*g;if(T===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);const I=1/T;return e[0]=(o*R-x*w+c*y)*I,e[1]=(s*w-n*R-r*y)*I,e[2]=(A*h-f*v+m*D)*I,e[3]=(u*v-d*h-p*D)*I,e[4]=(x*M-a*R-c*B)*I,e[5]=(t*R-s*M+r*B)*I,e[6]=(f*C-E*h-m*b)*I,e[7]=(l*h-u*C+p*b)*I,e[8]=(a*w-o*M+c*g)*I,e[9]=(n*M-t*w-r*g)*I,e[10]=(E*v-A*C+m*_)*I,e[11]=(d*C-l*v-p*_)*I,e[12]=(o*B-a*y-x*g)*I,e[13]=(t*y-n*B+s*g)*I,e[14]=(A*b-E*D-f*_)*I,e[15]=(l*D-d*b+u*_)*I,this}scale(e){const t=this.elements,n=e.x,s=e.y,r=e.z;return t[0]*=n,t[4]*=s,t[8]*=r,t[1]*=n,t[5]*=s,t[9]*=r,t[2]*=n,t[6]*=s,t[10]*=r,t[3]*=n,t[7]*=s,t[11]*=r,this}getMaxScaleOnAxis(){const e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],s=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,s))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){const t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){const n=Math.cos(t),s=Math.sin(t),r=1-n,a=e.x,o=e.y,x=e.z,c=r*a,l=r*o;return this.set(c*a+n,c*o-s*x,c*x+s*o,0,c*o+s*x,l*o+n,l*x-s*a,0,c*x-s*o,l*x+s*a,r*x*x+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,s,r,a){return this.set(1,n,r,0,e,1,a,0,t,s,1,0,0,0,0,1),this}compose(e,t,n){const s=this.elements,r=t._x,a=t._y,o=t._z,x=t._w,c=r+r,l=a+a,d=o+o,u=r*c,p=r*l,E=r*d,A=a*l,f=a*d,m=o*d,_=x*c,b=x*l,C=x*d,D=n.x,v=n.y,h=n.z;return s[0]=(1-(A+m))*D,s[1]=(p+C)*D,s[2]=(E-b)*D,s[3]=0,s[4]=(p-C)*v,s[5]=(1-(u+m))*v,s[6]=(f+_)*v,s[7]=0,s[8]=(E+b)*h,s[9]=(f-_)*h,s[10]=(1-(u+A))*h,s[11]=0,s[12]=e.x,s[13]=e.y,s[14]=e.z,s[15]=1,this}decompose(e,t,n){const s=this.elements;e.x=s[12],e.y=s[13],e.z=s[14];const r=this.determinantAffine();if(r===0)return n.set(1,1,1),t.identity(),this;let a=Ui.set(s[0],s[1],s[2]).length();const o=Ui.set(s[4],s[5],s[6]).length(),x=Ui.set(s[8],s[9],s[10]).length();r<0&&(a=-a),An.copy(this);const c=1/a,l=1/o,d=1/x;return An.elements[0]*=c,An.elements[1]*=c,An.elements[2]*=c,An.elements[4]*=l,An.elements[5]*=l,An.elements[6]*=l,An.elements[8]*=d,An.elements[9]*=d,An.elements[10]*=d,t.setFromRotationMatrix(An),n.x=a,n.y=o,n.z=x,this}makePerspective(e,t,n,s,r,a,o=Bn,x=!1){const c=this.elements,l=2*r/(t-e),d=2*r/(n-s),u=(t+e)/(t-e),p=(n+s)/(n-s);let E,A;if(x)E=r/(a-r),A=a*r/(a-r);else if(o===Bn)E=-(a+r)/(a-r),A=-2*a*r/(a-r);else if(o===Xs)E=-a/(a-r),A=-a*r/(a-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+o);return c[0]=l,c[4]=0,c[8]=u,c[12]=0,c[1]=0,c[5]=d,c[9]=p,c[13]=0,c[2]=0,c[6]=0,c[10]=E,c[14]=A,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,s,r,a,o=Bn,x=!1){const c=this.elements,l=2/(t-e),d=2/(n-s),u=-(t+e)/(t-e),p=-(n+s)/(n-s);let E,A;if(x)E=1/(a-r),A=a/(a-r);else if(o===Bn)E=-2/(a-r),A=-(a+r)/(a-r);else if(o===Xs)E=-1/(a-r),A=-r/(a-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+o);return c[0]=l,c[4]=0,c[8]=0,c[12]=u,c[1]=0,c[5]=d,c[9]=0,c[13]=p,c[2]=0,c[6]=0,c[10]=E,c[14]=A,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){const t=this.elements,n=e.elements;for(let s=0;s<16;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){const n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}};ea.prototype.isMatrix4=!0;let vt=ea;const Ui=new H,An=new vt,vd=new H(0,0,0),Bd=new H(1,1,1),Zn=new H,sr=new H,rn=new H,G0=new vt,H0=new on;class mn{constructor(e=0,t=0,n=0,s=mn.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=n,this._order=s}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,s=this._order){return this._x=e,this._y=t,this._z=n,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){const s=e.elements,r=s[0],a=s[4],o=s[8],x=s[1],c=s[5],l=s[9],d=s[2],u=s[6],p=s[10];switch(t){case"XYZ":this._y=Math.asin(tt(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-l,p),this._z=Math.atan2(-a,r)):(this._x=Math.atan2(u,c),this._z=0);break;case"YXZ":this._x=Math.asin(-tt(l,-1,1)),Math.abs(l)<.9999999?(this._y=Math.atan2(o,p),this._z=Math.atan2(x,c)):(this._y=Math.atan2(-d,r),this._z=0);break;case"ZXY":this._x=Math.asin(tt(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(-d,p),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(x,r));break;case"ZYX":this._y=Math.asin(-tt(d,-1,1)),Math.abs(d)<.9999999?(this._x=Math.atan2(u,p),this._z=Math.atan2(x,r)):(this._x=0,this._z=Math.atan2(-a,c));break;case"YZX":this._z=Math.asin(tt(x,-1,1)),Math.abs(x)<.9999999?(this._x=Math.atan2(-l,c),this._y=Math.atan2(-d,r)):(this._x=0,this._y=Math.atan2(o,p));break;case"XZY":this._z=Math.asin(-tt(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(u,c),this._y=Math.atan2(o,r)):(this._x=Math.atan2(-l,p),this._y=0);break;default:Ve("Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return G0.makeRotationFromQuaternion(e),this.setFromRotationMatrix(G0,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return H0.setFromEuler(this),this.setFromQuaternion(H0,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}}mn.DEFAULT_ORDER="XYZ";class gc{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}}let Dd=0;const V0=new H,Oi=new on,kn=new vt,rr=new H,vs=new H,Md=new H,Fd=new on,W0=new H(1,0,0),$0=new H(0,1,0),X0=new H(0,0,1),q0={type:"added"},yd={type:"removed"},zi={type:"childadded",child:null},Ca={type:"childremoved",child:null};class Tt extends ki{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Dd++}),this.uuid=Zs(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=Tt.DEFAULT_UP.clone();const e=new H,t=new mn,n=new on,s=new H(1,1,1);function r(){n.setFromEuler(t,!1)}function a(){t.setFromQuaternion(n,void 0,!1)}t._onChange(r),n._onChange(a),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new vt},normalMatrix:{value:new Xe}}),this.matrix=new vt,this.matrixWorld=new vt,this.matrixAutoUpdate=Tt.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=Tt.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new gc,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return Oi.setFromAxisAngle(e,t),this.quaternion.multiply(Oi),this}rotateOnWorldAxis(e,t){return Oi.setFromAxisAngle(e,t),this.quaternion.premultiply(Oi),this}rotateX(e){return this.rotateOnAxis(W0,e)}rotateY(e){return this.rotateOnAxis($0,e)}rotateZ(e){return this.rotateOnAxis(X0,e)}translateOnAxis(e,t){return V0.copy(e).applyQuaternion(this.quaternion),this.position.add(V0.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(W0,e)}translateY(e){return this.translateOnAxis($0,e)}translateZ(e){return this.translateOnAxis(X0,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(kn.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?rr.copy(e):rr.set(e,t,n);const s=this.parent;this.updateWorldMatrix(!0,!1),vs.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?kn.lookAt(vs,rr,this.up):kn.lookAt(rr,vs,this.up),this.quaternion.setFromRotationMatrix(kn),s&&(kn.extractRotation(s.matrixWorld),Oi.setFromRotationMatrix(kn),this.quaternion.premultiply(Oi.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(lt("Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(q0),zi.child=e,this.dispatchEvent(zi),zi.child=null):lt("Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}const t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(yd),Ca.child=e,this.dispatchEvent(Ca),Ca.child=null),this}removeFromParent(){const e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),kn.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),kn.multiply(e.parent.matrixWorld)),e.applyMatrix4(kn),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(q0),zi.child=e,this.dispatchEvent(zi),zi.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,s=this.children.length;n<s;n++){const a=this.children[n].getObjectByProperty(e,t);if(a!==void 0)return a}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);const s=this.children;for(let r=0,a=s.length;r<a;r++)s[r].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(vs,e,Md),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(vs,Fd,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);const t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);const t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);const t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverseVisible(e)}traverseAncestors(e){const t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);const e=this.pivot;if(e!==null){const t=e.x,n=e.y,s=e.z,r=this.matrix.elements;r[12]+=t-r[0]*t-r[4]*n-r[8]*s,r[13]+=n-r[1]*t-r[5]*n-r[9]*s,r[14]+=s-r[2]*t-r[6]*n-r[10]*s}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);const t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){const s=this.parent;if(e===!0&&s!==null&&s.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){const r=this.children;for(let a=0,o=r.length;a<o;a++)r[a].updateWorldMatrix(!1,!0,n)}}toJSON(e){const t=e===void 0||typeof e=="string",n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});const s={};s.uuid=this.uuid,s.type=this.type,s.name=this.name,s.castShadow=this.castShadow,s.receiveShadow=this.receiveShadow,s.visible=this.visible,s.frustumCulled=this.frustumCulled,s.renderOrder=this.renderOrder,s.static=this.static,s.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.pivot!==null&&(s.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(s.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(s.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.geometryInfo=this._geometryInfo.map(o=>({...o,boundingBox:o.boundingBox?o.boundingBox.toJSON():void 0,boundingSphere:o.boundingSphere?o.boundingSphere.toJSON():void 0})),s.instanceInfo=this._instanceInfo.map(o=>({...o})),s.availableInstanceIds=this._availableInstanceIds.slice(),s.availableGeometryIds=this._availableGeometryIds.slice(),s.nextIndexStart=this._nextIndexStart,s.nextVertexStart=this._nextVertexStart,s.geometryCount=this._geometryCount,s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.matricesTexture=this._matricesTexture.toJSON(e),s.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(s.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(s.boundingBox=this.boundingBox.toJSON()));function r(o,x){return o[x.uuid]===void 0&&(o[x.uuid]=x.toJSON(e)),x.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(e.geometries,this.geometry);const o=this.geometry.parameters;if(o!==void 0&&o.shapes!==void 0){const x=o.shapes;if(Array.isArray(x))for(let c=0,l=x.length;c<l;c++){const d=x[c];r(e.shapes,d)}else r(e.shapes,x)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(e.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){const o=[];for(let x=0,c=this.material.length;x<c;x++)o.push(r(e.materials,this.material[x]));s.material=o}else s.material=r(e.materials,this.material);if(this.children.length>0){s.children=[];for(let o=0;o<this.children.length;o++)s.children.push(this.children[o].toJSON(e).object)}if(this.animations.length>0){s.animations=[];for(let o=0;o<this.animations.length;o++){const x=this.animations[o];s.animations.push(r(e.animations,x))}}if(t){const o=a(e.geometries),x=a(e.materials),c=a(e.textures),l=a(e.images),d=a(e.shapes),u=a(e.skeletons),p=a(e.animations),E=a(e.nodes);o.length>0&&(n.geometries=o),x.length>0&&(n.materials=x),c.length>0&&(n.textures=c),l.length>0&&(n.images=l),d.length>0&&(n.shapes=d),u.length>0&&(n.skeletons=u),p.length>0&&(n.animations=p),E.length>0&&(n.nodes=E)}return n.object=s,n;function a(o){const x=[];for(const c in o){const l=o[c];delete l.metadata,x.push(l)}return x}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot!==null?e.pivot.clone():null,this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let n=0;n<e.children.length;n++){const s=e.children[n];this.add(s.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}}Tt.DEFAULT_UP=new H(0,1,0);Tt.DEFAULT_MATRIX_AUTO_UPDATE=!0;Tt.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;class Ot extends Tt{constructor(){super(),this.isGroup=!0,this.type="Group"}}const Sd={type:"move"};class _a{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Ot,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Ot,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new H,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new H),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Ot,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new H,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new H,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){const t=this._hand;if(t)for(const n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let s=null,r=null,a=null;const o=this._targetRay,x=this._grip,c=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(c&&e.hand){a=!0;for(const A of e.hand.values()){const f=t.getJointPose(A,n),m=this._getHandJoint(c,A);f!==null&&(m.matrix.fromArray(f.transform.matrix),m.matrix.decompose(m.position,m.quaternion,m.scale),m.matrixWorldNeedsUpdate=!0,m.jointRadius=f.radius),m.visible=f!==null}const l=c.joints["index-finger-tip"],d=c.joints["thumb-tip"],u=l.position.distanceTo(d.position),p=.02,E=.005;c.inputState.pinching&&u>p+E?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!c.inputState.pinching&&u<=p-E&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else x!==null&&e.gripSpace&&(r=t.getPose(e.gripSpace,n),r!==null&&(x.matrix.fromArray(r.transform.matrix),x.matrix.decompose(x.position,x.quaternion,x.scale),x.matrixWorldNeedsUpdate=!0,r.linearVelocity?(x.hasLinearVelocity=!0,x.linearVelocity.copy(r.linearVelocity)):x.hasLinearVelocity=!1,r.angularVelocity?(x.hasAngularVelocity=!0,x.angularVelocity.copy(r.angularVelocity)):x.hasAngularVelocity=!1,x.eventsEnabled&&x.dispatchEvent({type:"gripUpdated",data:e,target:this})));o!==null&&(s=t.getPose(e.targetRaySpace,n),s===null&&r!==null&&(s=r),s!==null&&(o.matrix.fromArray(s.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,s.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(s.linearVelocity)):o.hasLinearVelocity=!1,s.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(s.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(Sd)))}return o!==null&&(o.visible=s!==null),x!==null&&(x.visible=r!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){const n=new Ot;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}}const Ac={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Qn={h:0,s:0,l:0},ar={h:0,s:0,l:0};function va(i,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?i+(e-i)*6*t:t<1/2?e:t<2/3?i+(e-i)*6*(2/3-t):i}class Ye{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){const s=e;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=St){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,st.colorSpaceToWorking(this,t),this}setRGB(e,t,n,s=st.workingColorSpace){return this.r=e,this.g=t,this.b=n,st.colorSpaceToWorking(this,s),this}setHSL(e,t,n,s=st.workingColorSpace){if(e=ud(e,1),t=tt(t,0,1),n=tt(n,0,1),t===0)this.r=this.g=this.b=n;else{const r=n<=.5?n*(1+t):n+t-n*t,a=2*n-r;this.r=va(a,r,e+1/3),this.g=va(a,r,e),this.b=va(a,r,e-1/3)}return st.colorSpaceToWorking(this,s),this}setStyle(e,t=St){function n(r){r!==void 0&&parseFloat(r)<1&&Ve("Color: Alpha component of "+e+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(e)){let r;const a=s[1],o=s[2];switch(a){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,t);if(r=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(100,parseFloat(r[1]))/100,Math.min(100,parseFloat(r[2]))/100,Math.min(100,parseFloat(r[3]))/100,t);break;case"hsl":case"hsla":if(r=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,t);break;default:Ve("Color: Unknown color model "+e)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(e)){const r=s[1],a=r.length;if(a===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,t);if(a===6)return this.setHex(parseInt(r,16),t);Ve("Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=St){const n=Ac[e.toLowerCase()];return n!==void 0?this.setHex(n,t):Ve("Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=$n(e.r),this.g=$n(e.g),this.b=$n(e.b),this}copyLinearToSRGB(e){return this.r=is(e.r),this.g=is(e.g),this.b=is(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=St){return st.workingToColorSpace(Wt.copy(this),e),Math.round(tt(Wt.r*255,0,255))*65536+Math.round(tt(Wt.g*255,0,255))*256+Math.round(tt(Wt.b*255,0,255))}getHexString(e=St){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=st.workingColorSpace){st.workingToColorSpace(Wt.copy(this),t);const n=Wt.r,s=Wt.g,r=Wt.b,a=Math.max(n,s,r),o=Math.min(n,s,r);let x,c;const l=(o+a)/2;if(o===a)x=0,c=0;else{const d=a-o;switch(c=l<=.5?d/(a+o):d/(2-a-o),a){case n:x=(s-r)/d+(s<r?6:0);break;case s:x=(r-n)/d+2;break;case r:x=(n-s)/d+4;break}x/=6}return e.h=x,e.s=c,e.l=l,e}getRGB(e,t=st.workingColorSpace){return st.workingToColorSpace(Wt.copy(this),t),e.r=Wt.r,e.g=Wt.g,e.b=Wt.b,e}getStyle(e=St){st.workingToColorSpace(Wt.copy(this),e);const t=Wt.r,n=Wt.g,s=Wt.b;return e!==St?`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(s*255)})`}offsetHSL(e,t,n){return this.getHSL(Qn),this.setHSL(Qn.h+e,Qn.s+t,Qn.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(Qn),e.getHSL(ar);const n=pa(Qn.h,ar.h,t),s=pa(Qn.s,ar.s,t),r=pa(Qn.l,ar.l,t);return this.setHSL(n,s,r),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){const t=this.r,n=this.g,s=this.b,r=e.elements;return this.r=r[0]*t+r[3]*n+r[6]*s,this.g=r[1]*t+r[4]*n+r[7]*s,this.b=r[2]*t+r[5]*n+r[8]*s,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}}const Wt=new Ye;Ye.NAMES=Ac;class jo{constructor(e,t=1,n=1e3){this.isFog=!0,this.name="",this.color=new Ye(e),this.near=t,this.far=n}clone(){return new jo(this.color,this.near,this.far)}toJSON(){return{type:"Fog",name:this.name,color:this.color.getHex(),near:this.near,far:this.far}}}class e0 extends Tt{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new mn,this.environmentIntensity=1,this.environmentRotation=new mn,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background!==null?e.background.clone():null,this.environment=e.environment!==null?e.environment.clone():null,this.fog=e.fog!==null?e.fog.clone():null,this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial!==null?e.overrideMaterial.clone():null,this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){const t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}}const Cn=new H,In=new H,Ba=new H,Nn=new H,Gi=new H,Hi=new H,Y0=new H,Da=new H,Ma=new H,Fa=new H,ya=new Dt,Sa=new Dt,ba=new Dt;class vn{constructor(e=new H,t=new H,n=new H){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,s){s.subVectors(n,t),Cn.subVectors(e,t),s.cross(Cn);const r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(e,t,n,s,r){Cn.subVectors(s,t),In.subVectors(n,t),Ba.subVectors(e,t);const a=Cn.dot(Cn),o=Cn.dot(In),x=Cn.dot(Ba),c=In.dot(In),l=In.dot(Ba),d=a*c-o*o;if(d===0)return r.set(0,0,0),null;const u=1/d,p=(c*x-o*l)*u,E=(a*l-o*x)*u;return r.set(1-p-E,E,p)}static containsPoint(e,t,n,s){return this.getBarycoord(e,t,n,s,Nn)===null?!1:Nn.x>=0&&Nn.y>=0&&Nn.x+Nn.y<=1}static getInterpolation(e,t,n,s,r,a,o,x){return this.getBarycoord(e,t,n,s,Nn)===null?(x.x=0,x.y=0,"z"in x&&(x.z=0),"w"in x&&(x.w=0),null):(x.setScalar(0),x.addScaledVector(r,Nn.x),x.addScaledVector(a,Nn.y),x.addScaledVector(o,Nn.z),x)}static getInterpolatedAttribute(e,t,n,s,r,a){return ya.setScalar(0),Sa.setScalar(0),ba.setScalar(0),ya.fromBufferAttribute(e,t),Sa.fromBufferAttribute(e,n),ba.fromBufferAttribute(e,s),a.setScalar(0),a.addScaledVector(ya,r.x),a.addScaledVector(Sa,r.y),a.addScaledVector(ba,r.z),a}static isFrontFacing(e,t,n,s){return Cn.subVectors(n,t),In.subVectors(e,t),Cn.cross(In).dot(s)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,s){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[s]),this}setFromAttributeAndIndices(e,t,n,s){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,s),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return Cn.subVectors(this.c,this.b),In.subVectors(this.a,this.b),Cn.cross(In).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return vn.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return vn.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,n,s,r){return vn.getInterpolation(e,this.a,this.b,this.c,t,n,s,r)}containsPoint(e){return vn.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return vn.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){const n=this.a,s=this.b,r=this.c;let a,o;Gi.subVectors(s,n),Hi.subVectors(r,n),Da.subVectors(e,n);const x=Gi.dot(Da),c=Hi.dot(Da);if(x<=0&&c<=0)return t.copy(n);Ma.subVectors(e,s);const l=Gi.dot(Ma),d=Hi.dot(Ma);if(l>=0&&d<=l)return t.copy(s);const u=x*d-l*c;if(u<=0&&x>=0&&l<=0&&x-l>0)return a=x/(x-l),t.copy(n).addScaledVector(Gi,a);Fa.subVectors(e,r);const p=Gi.dot(Fa),E=Hi.dot(Fa);if(E>=0&&p<=E)return t.copy(r);const A=p*c-x*E;if(A<=0&&c>=0&&E<=0)return o=c/(c-E),t.copy(n).addScaledVector(Hi,o);const f=l*E-p*d;if(f<=0&&d-l>=0&&p-E>=0)return Y0.subVectors(r,s),o=(d-l)/(d-l+(p-E)),t.copy(s).addScaledVector(Y0,o);const m=1/(f+A+u);return a=A*m,o=u*m,t.copy(n).addScaledVector(Gi,a).addScaledVector(Hi,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}}class Qs{constructor(e=new H(1/0,1/0,1/0),t=new H(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(_n.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(_n.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){const n=_n.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);const n=e.geometry;if(n!==void 0){const r=n.getAttribute("position");if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let a=0,o=r.count;a<o;a++)e.isMesh===!0?e.getVertexPosition(a,_n):_n.fromBufferAttribute(r,a),_n.applyMatrix4(e.matrixWorld),this.expandByPoint(_n);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),or.copy(e.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),or.copy(n.boundingBox)),or.applyMatrix4(e.matrixWorld),this.union(or)}const s=e.children;for(let r=0,a=s.length;r<a;r++)this.expandByObject(s[r],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,_n),_n.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(Bs),xr.subVectors(this.max,Bs),Vi.subVectors(e.a,Bs),Wi.subVectors(e.b,Bs),$i.subVectors(e.c,Bs),jn.subVectors(Wi,Vi),ei.subVectors($i,Wi),_i.subVectors(Vi,$i);let t=[0,-jn.z,jn.y,0,-ei.z,ei.y,0,-_i.z,_i.y,jn.z,0,-jn.x,ei.z,0,-ei.x,_i.z,0,-_i.x,-jn.y,jn.x,0,-ei.y,ei.x,0,-_i.y,_i.x,0];return!wa(t,Vi,Wi,$i,xr)||(t=[1,0,0,0,1,0,0,0,1],!wa(t,Vi,Wi,$i,xr))?!1:(cr.crossVectors(jn,ei),t=[cr.x,cr.y,cr.z],wa(t,Vi,Wi,$i,xr))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,_n).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(_n).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(Un[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),Un[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),Un[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),Un[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),Un[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),Un[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),Un[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),Un[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(Un),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}}const Un=[new H,new H,new H,new H,new H,new H,new H,new H],_n=new H,or=new Qs,Vi=new H,Wi=new H,$i=new H,jn=new H,ei=new H,_i=new H,Bs=new H,xr=new H,cr=new H,vi=new H;function wa(i,e,t,n,s){for(let r=0,a=i.length-3;r<=a;r+=3){vi.fromArray(i,r);const o=s.x*Math.abs(vi.x)+s.y*Math.abs(vi.y)+s.z*Math.abs(vi.z),x=e.dot(vi),c=t.dot(vi),l=n.dot(vi);if(Math.max(-Math.max(x,c,l),Math.min(x,c,l))>o)return!1}return!0}const wt=new H,lr=new Ke;let bd=0;class fi extends ki{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:bd++}),this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=n,this.usage=od,this.updateRanges=[],this.gpuType=Sn,this.version=0,this._normalizationScale=e!==void 0?Zo(e):void 0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[e+s]=t.array[n+s];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)lr.fromBufferAttribute(this,t),lr.applyMatrix3(e),this.setXY(t,lr.x,lr.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)wt.fromBufferAttribute(this,t),wt.applyMatrix3(e),this.setXYZ(t,wt.x,wt.y,wt.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)wt.fromBufferAttribute(this,t),wt.applyMatrix4(e),this.setXYZ(t,wt.x,wt.y,wt.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)wt.fromBufferAttribute(this,t),wt.applyNormalMatrix(e),this.setXYZ(t,wt.x,wt.y,wt.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)wt.fromBufferAttribute(this,t),wt.transformDirection(e),this.setXYZ(t,wt.x,wt.y,wt.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,s){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this}setXYZW(e,t,n,s,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this.array[e+3]=r,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){const e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(e){const t=this._normalizationScale;return t!==void 0?Math.max(e/t,-1):fd(e,this.array)}_normalize(e){const t=this._normalizationScale;return t!==void 0?Math.round(e*t):pd(e,this.array)}}class Cc extends fi{constructor(e,t,n){super(new Uint16Array(e),t,n)}}class _c extends fi{constructor(e,t,n){super(new Uint32Array(e),t,n)}}class gt extends fi{constructor(e,t,n){super(new Float32Array(e),t,n)}}const wd=new Qs,Ds=new H,Ta=new H;class na{constructor(e=new H,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){const n=this.center;t!==void 0?n.copy(t):wd.setFromPoints(e).getCenter(n);let s=0;for(let r=0,a=e.length;r<a;r++)s=Math.max(s,n.distanceToSquared(e[r]));return this.radius=Math.sqrt(s),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){const t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){const n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;Ds.subVectors(e,this.center);const t=Ds.lengthSq();if(t>this.radius*this.radius){const n=Math.sqrt(t),s=(n-this.radius)*.5;this.center.addScaledVector(Ds,s/n),this.radius+=s}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(Ta.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(Ds.copy(e.center).add(Ta)),this.expandByPoint(Ds.copy(e.center).sub(Ta))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}}let Td=0;const ln=new vt,Pa=new Tt,Xi=new H,an=new Qs,Ms=new Qs,Nt=new H;class en extends ki{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:Td++}),this.uuid=Zs(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new(xd(e)?_c:Cc)(e,1):this.index=e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){const t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);const n=this.attributes.normal;if(n!==void 0){const r=new Xe().getNormalMatrix(e);n.applyNormalMatrix(r),n.needsUpdate=!0}const s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(e),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return ln.makeRotationFromQuaternion(e),this.applyMatrix4(ln),this}rotateX(e){return ln.makeRotationX(e),this.applyMatrix4(ln),this}rotateY(e){return ln.makeRotationY(e),this.applyMatrix4(ln),this}rotateZ(e){return ln.makeRotationZ(e),this.applyMatrix4(ln),this}translate(e,t,n){return ln.makeTranslation(e,t,n),this.applyMatrix4(ln),this}scale(e,t,n){return ln.makeScale(e,t,n),this.applyMatrix4(ln),this}lookAt(e){return Pa.lookAt(e),Pa.updateMatrix(),this.applyMatrix4(Pa.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Xi).negate(),this.translate(Xi.x,Xi.y,Xi.z),this}setFromPoints(e){const t=this.getAttribute("position");if(t===void 0){const n=[];for(let s=0,r=e.length;s<r;s++){const a=e[s];n.push(a.x,a.y,a.z||0)}this.setAttribute("position",new gt(n,3))}else{const n=Math.min(e.length,t.count);for(let s=0;s<n;s++){const r=e[s];t.setXYZ(s,r.x,r.y,r.z||0)}e.length>t.count&&Ve("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Qs);const e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){lt("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new H(-1/0,-1/0,-1/0),new H(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let n=0,s=t.length;n<s;n++){const r=t[n];an.setFromBufferAttribute(r),this.morphTargetsRelative?(Nt.addVectors(this.boundingBox.min,an.min),this.boundingBox.expandByPoint(Nt),Nt.addVectors(this.boundingBox.max,an.max),this.boundingBox.expandByPoint(Nt)):(this.boundingBox.expandByPoint(an.min),this.boundingBox.expandByPoint(an.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&lt('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new na);const e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){lt("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new H,1/0);return}if(e){const n=this.boundingSphere.center;if(an.setFromBufferAttribute(e),t)for(let r=0,a=t.length;r<a;r++){const o=t[r];Ms.setFromBufferAttribute(o),this.morphTargetsRelative?(Nt.addVectors(an.min,Ms.min),an.expandByPoint(Nt),Nt.addVectors(an.max,Ms.max),an.expandByPoint(Nt)):(an.expandByPoint(Ms.min),an.expandByPoint(Ms.max))}an.getCenter(n);let s=0;for(let r=0,a=e.count;r<a;r++)Nt.fromBufferAttribute(e,r),s=Math.max(s,n.distanceToSquared(Nt));if(t)for(let r=0,a=t.length;r<a;r++){const o=t[r],x=this.morphTargetsRelative;for(let c=0,l=o.count;c<l;c++)Nt.fromBufferAttribute(o,c),x&&(Xi.fromBufferAttribute(e,c),Nt.add(Xi)),s=Math.max(s,n.distanceToSquared(Nt))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&lt('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){const e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){lt("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}const n=t.position,s=t.normal,r=t.uv;let a=this.getAttribute("tangent");(a===void 0||a.count!==n.count)&&(a=new fi(new Float32Array(4*n.count),4),this.setAttribute("tangent",a));const o=[],x=[],c=new Uint8Array(n.count);for(let B=0;B<n.count;B++)o[B]=new H,x[B]=new H;const l=new H,d=new H,u=new H,p=new Ke,E=new Ke,A=new Ke,f=new H,m=new H;function _(B,M,y){c[B]=c[M]=c[y]=1,l.fromBufferAttribute(n,B),d.fromBufferAttribute(n,M),u.fromBufferAttribute(n,y),p.fromBufferAttribute(r,B),E.fromBufferAttribute(r,M),A.fromBufferAttribute(r,y),d.sub(l),u.sub(l),E.sub(p),A.sub(p);const w=1/(E.x*A.y-A.x*E.y);isFinite(w)&&(f.copy(d).multiplyScalar(A.y).addScaledVector(u,-E.y).multiplyScalar(w),m.copy(u).multiplyScalar(E.x).addScaledVector(d,-A.x).multiplyScalar(w),o[B].add(f),o[M].add(f),o[y].add(f),x[B].add(m),x[M].add(m),x[y].add(m))}let b=this.groups;b.length===0&&(b=[{start:0,count:e.count}]);for(let B=0,M=b.length;B<M;++B){const y=b[B],w=y.start,R=y.count;for(let T=w,I=w+R;T<I;T+=3)_(e.getX(T+0),e.getX(T+1),e.getX(T+2))}const C=new H,D=new H,v=new H,h=new H;function g(B){v.fromBufferAttribute(s,B),h.copy(v);const M=o[B];C.copy(M),C.sub(v.multiplyScalar(v.dot(M))).normalize(),D.crossVectors(h,M);const w=D.dot(x[B])<0?-1:1;a.setXYZW(B,C.x,C.y,C.z,w)}for(let B=0,M=n.count;B<M;++B)c[B]&&g(B);this._transformed=!0}computeVertexNormals(){const e=this.index,t=this.getAttribute("position");if(t!==void 0){let n=this.getAttribute("normal");if(n===void 0||n.count!==t.count)n=new fi(new Float32Array(t.count*3),3),this.setAttribute("normal",n);else for(let u=0,p=n.count;u<p;u++)n.setXYZ(u,0,0,0);const s=new H,r=new H,a=new H,o=new H,x=new H,c=new H,l=new H,d=new H;if(e)for(let u=0,p=e.count;u<p;u+=3){const E=e.getX(u+0),A=e.getX(u+1),f=e.getX(u+2);s.fromBufferAttribute(t,E),r.fromBufferAttribute(t,A),a.fromBufferAttribute(t,f),l.subVectors(a,r),d.subVectors(s,r),l.cross(d),o.fromBufferAttribute(n,E),x.fromBufferAttribute(n,A),c.fromBufferAttribute(n,f),o.add(l),x.add(l),c.add(l),n.setXYZ(E,o.x,o.y,o.z),n.setXYZ(A,x.x,x.y,x.z),n.setXYZ(f,c.x,c.y,c.z)}else for(let u=0,p=t.count;u<p;u+=3)s.fromBufferAttribute(t,u+0),r.fromBufferAttribute(t,u+1),a.fromBufferAttribute(t,u+2),l.subVectors(a,r),d.subVectors(s,r),l.cross(d),n.setXYZ(u+0,l.x,l.y,l.z),n.setXYZ(u+1,l.x,l.y,l.z),n.setXYZ(u+2,l.x,l.y,l.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){const e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)Nt.fromBufferAttribute(e,t),Nt.normalize(),e.setXYZ(t,Nt.x,Nt.y,Nt.z)}toNonIndexed(){function e(o,x){const c=o.array,l=o.itemSize,d=o.normalized,u=new c.constructor(x.length*l);let p=0,E=0;for(let A=0,f=x.length;A<f;A++){o.isInterleavedBufferAttribute?p=x[A]*o.data.stride+o.offset:p=x[A]*l;for(let m=0;m<l;m++)u[E++]=c[p++]}return new fi(u,l,d)}if(this.index===null)return Ve("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;const t=new en,n=this.index.array,s=this.attributes;for(const o in s){const x=s[o],c=e(x,n);t.setAttribute(o,c)}const r=this.morphAttributes;for(const o in r){const x=[],c=r[o];for(let l=0,d=c.length;l<d;l++){const u=c[l],p=e(u,n);x.push(p)}t.morphAttributes[o]=x}t.morphTargetsRelative=this.morphTargetsRelative;const a=this.groups;for(let o=0,x=a.length;o<x;o++){const c=a[o];t.addGroup(c.start,c.count,c.materialIndex)}return t}toJSON(){const e={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){const x=this.parameters;for(const c in x)x[c]!==void 0&&(e[c]=x[c]);return e}e.data={attributes:{}};const t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});const n=this.attributes;for(const x in n){const c=n[x];e.data.attributes[x]=c.toJSON(e.data)}const s={};let r=!1;for(const x in this.morphAttributes){const c=this.morphAttributes[x],l=[];for(let d=0,u=c.length;d<u;d++){const p=c[d];l.push(p.toJSON(e.data))}l.length>0&&(s[x]=l,r=!0)}r&&(e.data.morphAttributes=s,e.data.morphTargetsRelative=this.morphTargetsRelative);const a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));const o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;const t={};this.name=e.name;const n=e.index;n!==null&&this.setIndex(n.clone());const s=e.attributes;for(const c in s){const l=s[c];this.setAttribute(c,l.clone(t))}const r=e.morphAttributes;for(const c in r){const l=[],d=r[c];for(let u=0,p=d.length;u<p;u++)l.push(d[u].clone(t));this.morphAttributes[c]=l}this.morphTargetsRelative=e.morphTargetsRelative;const a=e.groups;for(let c=0,l=a.length;c<l;c++){const d=a[c];this.addGroup(d.start,d.count,d.materialIndex)}const o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());const x=e.boundingSphere;return x!==null&&(this.boundingSphere=x.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}}const Ra=new H,Pd=new H,Rd=new Xe;class ai{constructor(e=new H(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,s){return this.normal.set(e,t,n),this.constant=s,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){const s=Ra.subVectors(n,t).cross(Pd.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(s,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){const e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){const s=e.delta(Ra),r=this.normal.dot(s);if(r===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;const a=-(e.start.dot(this.normal)+this.constant)/r;return n===!0&&(a<0||a>1)?null:t.copy(e.start).addScaledVector(s,a)}intersectsLine(e){const t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){const n=t||Rd.getNormalMatrix(e),s=this.coplanarPoint(Ra).applyMatrix4(e),r=this.normal.applyMatrix3(n).normalize();return this.constant=-s.dot(r),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}}let Ld=0;class ms extends ki{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:Ld++}),this.uuid=Zs(),this.name="",this.type="Material",this.blending=Ls,this.side=bi,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=Jx,this.blendDst=Zx,this.blendEquation=Ji,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Ye(0,0,0),this.blendAlpha=0,this.depthFunc=Hs,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=td,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=ha,this.stencilZFail=ha,this.stencilZPass=ha,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(const t in e){const n=e[t];if(n===void 0){Ve(`Material: parameter '${t}' has value of undefined.`);continue}const s=this[t];if(s===void 0){Ve(`Material: '${t}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(n):s&&s.isVector2&&n&&n.isVector2||s&&s.isEuler&&n&&n.isEuler||s&&s.isVector3&&n&&n.isVector3?s.copy(n):this[t]=n}}toJSON(e){const t=e===void 0||typeof e=="string";t&&(e={textures:{},images:{}});const n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(r=>r.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function s(r){const a=[];for(const o in r){const x=r[o];delete x.metadata,a.push(x)}return a}if(t){const r=s(e.textures),a=s(e.images);r.length>0&&(n.textures=r),a.length>0&&(n.images=a)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new Ye().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(n=>new ai().fromJSON(n))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(typeof e.vertexColors=="number"?this.vertexColors=e.vertexColors>0:this.vertexColors=e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let n=e.normalScale;Array.isArray(n)===!1&&(n=[n,n]),this.normalScale=new Ke().fromArray(n)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new Ke().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;const t=e.clippingPlanes;let n=null;if(t!==null){const s=t.length;n=new Array(s);for(let r=0;r!==s;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}}const On=new H,La=new H,dr=new H,ur=new H;class vc{constructor(e=new H,t=new H(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,On)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);const n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){const t=On.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(On.copy(this.origin).addScaledVector(this.direction,t),On.distanceToSquared(e))}distanceSqToSegment(e,t,n,s){La.copy(e).add(t).multiplyScalar(.5),dr.copy(t).sub(e).normalize(),ur.copy(this.origin).sub(La);const r=e.distanceTo(t)*.5,a=-this.direction.dot(dr),o=ur.dot(this.direction),x=-ur.dot(dr),c=ur.lengthSq(),l=Math.abs(1-a*a);let d,u,p,E;if(l>0)if(d=a*x-o,u=a*o-x,E=r*l,d>=0)if(u>=-E)if(u<=E){const A=1/l;d*=A,u*=A,p=d*(d+a*u+2*o)+u*(a*d+u+2*x)+c}else u=r,d=Math.max(0,-(a*u+o)),p=-d*d+u*(u+2*x)+c;else u=-r,d=Math.max(0,-(a*u+o)),p=-d*d+u*(u+2*x)+c;else u<=-E?(d=Math.max(0,-(-a*r+o)),u=d>0?-r:Math.min(Math.max(-r,-x),r),p=-d*d+u*(u+2*x)+c):u<=E?(d=0,u=Math.min(Math.max(-r,-x),r),p=u*(u+2*x)+c):(d=Math.max(0,-(a*r+o)),u=d>0?r:Math.min(Math.max(-r,-x),r),p=-d*d+u*(u+2*x)+c);else u=a>0?-r:r,d=Math.max(0,-(a*u+o)),p=-d*d+u*(u+2*x)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,d),s&&s.copy(La).addScaledVector(dr,u),p}intersectSphere(e,t){if(e.radius<0)return null;On.subVectors(e.center,this.origin);const n=On.dot(this.direction),s=On.dot(On)-n*n,r=e.radius*e.radius;if(s>r)return null;const a=Math.sqrt(r-s),o=n-a,x=n+a;return x<0?null:o<0?this.at(x,t):this.at(o,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){const t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;const n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){const n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){const t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,s,r,a,o,x;const c=1/this.direction.x,l=1/this.direction.y,d=1/this.direction.z,u=this.origin;return c>=0?(n=(e.min.x-u.x)*c,s=(e.max.x-u.x)*c):(n=(e.max.x-u.x)*c,s=(e.min.x-u.x)*c),l>=0?(r=(e.min.y-u.y)*l,a=(e.max.y-u.y)*l):(r=(e.max.y-u.y)*l,a=(e.min.y-u.y)*l),n>a||r>s||((r>n||isNaN(n))&&(n=r),(a<s||isNaN(s))&&(s=a),d>=0?(o=(e.min.z-u.z)*d,x=(e.max.z-u.z)*d):(o=(e.max.z-u.z)*d,x=(e.min.z-u.z)*d),n>x||o>s)||((o>n||n!==n)&&(n=o),(x<s||s!==s)&&(s=x),s<0)?null:this.at(n>=0?n:s,t)}intersectsBox(e){return this.intersectBox(e,On)!==null}intersectTriangle(e,t,n,s,r){const a=this.origin,o=this.direction,x=o.x,c=o.y,l=o.z,d=e.x-a.x,u=e.y-a.y,p=e.z-a.z,E=t.x-a.x,A=t.y-a.y,f=t.z-a.z,m=n.x-a.x,_=n.y-a.y,b=n.z-a.z,C=Math.abs(x),D=Math.abs(c),v=Math.abs(l);let h,g,B,M,y,w,R,T,I,z,L,J;if(C>=D&&C>=v?(B=x,w=d,I=E,J=m,x>=0?(h=c,g=l,M=u,y=p,R=A,T=f,z=_,L=b):(h=l,g=c,M=p,y=u,R=f,T=A,z=b,L=_)):D>=v?(B=c,w=u,I=A,J=_,c>=0?(h=l,g=x,M=p,y=d,R=f,T=E,z=b,L=m):(h=x,g=l,M=d,y=p,R=E,T=f,z=m,L=b)):(B=l,w=p,I=f,J=b,l>=0?(h=x,g=c,M=d,y=u,R=E,T=A,z=m,L=_):(h=c,g=x,M=u,y=d,R=A,T=E,z=_,L=m)),B===0)return null;const $=h/B,W=g/B,V=1/B,re=M-$*w,ue=y-W*w,G=R-$*I,ae=T-W*I,xe=z-$*J,pe=L-W*J,he=xe*ae-pe*G,Se=re*pe-ue*xe,_t=G*ue-ae*re;if(s){if(he<0||Se<0||_t<0)return null}else if((he<0||Se<0||_t<0)&&(he>0||Se>0||_t>0))return null;const ke=he+Se+_t;if(ke===0)return null;const at=V*(he*w+Se*I+_t*J);return(ke>0?at<0:at>0)?null:this.at(at/ke,r)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}}class Wr extends ms{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new Ye(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new mn,this.combine=Qx,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}}const K0=new vt,Bi=new vc,hr=new na,J0=new H,fr=new H,pr=new H,mr=new H,ka=new H,Er=new H,Z0=new H,gr=new H;class $e extends Tt{constructor(e=new en,t=new Wr){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){const t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){const s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){const o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}getVertexPosition(e,t){const n=this.geometry,s=n.attributes.position,r=n.morphAttributes.position,a=n.morphTargetsRelative;t.fromBufferAttribute(s,e);const o=this.morphTargetInfluences;if(r&&o){Er.set(0,0,0);for(let x=0,c=r.length;x<c;x++){const l=o[x],d=r[x];l!==0&&(ka.fromBufferAttribute(d,e),a?Er.addScaledVector(ka,l):Er.addScaledVector(ka.sub(t),l))}t.add(Er)}return t}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){const n=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),hr.copy(n.boundingSphere),hr.applyMatrix4(r),Bi.copy(e.ray).recast(e.near),!(hr.containsPoint(Bi.origin)===!1&&(Bi.intersectSphere(hr,J0)===null||Bi.origin.distanceToSquared(J0)>(e.far-e.near)**2))&&(K0.copy(r).invert(),Bi.copy(e.ray).applyMatrix4(K0),!(n.boundingBox!==null&&Bi.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(e,t,Bi)))}_computeIntersections(e,t,n){let s;const r=this.geometry,a=this.material,o=r.index,x=r.attributes.position,c=r.attributes.uv,l=r.attributes.uv1,d=r.attributes.normal,u=r.groups,p=r.drawRange;if(o!==null)if(Array.isArray(a))for(let E=0,A=u.length;E<A;E++){const f=u[E],m=a[f.materialIndex],_=Math.max(f.start,p.start),b=Math.min(o.count,Math.min(f.start+f.count,p.start+p.count));for(let C=_,D=b;C<D;C+=3){const v=o.getX(C),h=o.getX(C+1),g=o.getX(C+2);s=Ar(this,m,e,n,c,l,d,v,h,g),s&&(s.faceIndex=Math.floor(C/3),s.face.materialIndex=f.materialIndex,t.push(s))}}else{const E=Math.max(0,p.start),A=Math.min(o.count,p.start+p.count);for(let f=E,m=A;f<m;f+=3){const _=o.getX(f),b=o.getX(f+1),C=o.getX(f+2);s=Ar(this,a,e,n,c,l,d,_,b,C),s&&(s.faceIndex=Math.floor(f/3),t.push(s))}}else if(x!==void 0)if(Array.isArray(a))for(let E=0,A=u.length;E<A;E++){const f=u[E],m=a[f.materialIndex],_=Math.max(f.start,p.start),b=Math.min(x.count,Math.min(f.start+f.count,p.start+p.count));for(let C=_,D=b;C<D;C+=3){const v=C,h=C+1,g=C+2;s=Ar(this,m,e,n,c,l,d,v,h,g),s&&(s.faceIndex=Math.floor(C/3),s.face.materialIndex=f.materialIndex,t.push(s))}}else{const E=Math.max(0,p.start),A=Math.min(x.count,p.start+p.count);for(let f=E,m=A;f<m;f+=3){const _=f,b=f+1,C=f+2;s=Ar(this,a,e,n,c,l,d,_,b,C),s&&(s.faceIndex=Math.floor(f/3),t.push(s))}}}}function kd(i,e,t,n,s,r,a,o){let x;if(e.side===jt?x=n.intersectTriangle(a,r,s,!0,o):x=n.intersectTriangle(s,r,a,e.side===bi,o),x===null)return null;gr.copy(o),gr.applyMatrix4(i.matrixWorld);const c=t.ray.origin.distanceTo(gr);return c<t.near||c>t.far?null:{distance:c,point:gr.clone(),object:i}}function Ar(i,e,t,n,s,r,a,o,x,c){i.getVertexPosition(o,fr),i.getVertexPosition(x,pr),i.getVertexPosition(c,mr);const l=kd(i,e,t,n,fr,pr,mr,Z0);if(l){const d=new H;vn.getBarycoord(Z0,fr,pr,mr,d),s&&(l.uv=vn.getInterpolatedAttribute(s,o,x,c,d,new Ke)),r&&(l.uv1=vn.getInterpolatedAttribute(r,o,x,c,d,new Ke)),a&&(l.normal=vn.getInterpolatedAttribute(a,o,x,c,d,new H),l.normal.dot(n.direction)>0&&l.normal.multiplyScalar(-1));const u={a:o,b:x,c,normal:new H,materialIndex:0};vn.getNormal(fr,pr,mr,u.normal),l.face=u,l.barycoord=d}return l}class Id extends qt{constructor(e=null,t=1,n=1,s,r,a,o,x,c=zt,l=zt,d,u){super(null,a,o,x,c,l,s,r,d,u),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}const Di=new na,Nd=new Ke(.5,.5),Cr=new H;class qs{constructor(e=new ai,t=new ai,n=new ai,s=new ai,r=new ai,a=new ai){this.planes=[e,t,n,s,r,a]}set(e,t,n,s,r,a){const o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(n),o[3].copy(s),o[4].copy(r),o[5].copy(a),this}copy(e){const t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=Bn,n=!1){const s=this.planes,r=e.elements,a=r[0],o=r[1],x=r[2],c=r[3],l=r[4],d=r[5],u=r[6],p=r[7],E=r[8],A=r[9],f=r[10],m=r[11],_=r[12],b=r[13],C=r[14],D=r[15];if(s[0].setComponents(c-a,p-l,m-E,D-_).normalize(),s[1].setComponents(c+a,p+l,m+E,D+_).normalize(),s[2].setComponents(c+o,p+d,m+A,D+b).normalize(),s[3].setComponents(c-o,p-d,m-A,D-b).normalize(),n)s[4].setComponents(x,u,f,C).normalize(),s[5].setComponents(c-x,p-u,m-f,D-C).normalize();else if(s[4].setComponents(c-x,p-u,m-f,D-C).normalize(),t===Bn)s[5].setComponents(c+x,p+u,m+f,D+C).normalize();else if(t===Xs)s[5].setComponents(x,u,f,C).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),Di.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{const t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),Di.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(Di)}intersectsSprite(e){Di.center.set(0,0,0);const t=Nd.distanceTo(e.center);return Di.radius=.7071067811865476+t,Di.applyMatrix4(e.matrixWorld),this.intersectsSphere(Di)}intersectsSphere(e){const t=this.planes,n=e.center,s=-e.radius;for(let r=0;r<6;r++)if(t[r].distanceToPoint(n)<s)return!1;return!0}intersectsBox(e){const t=this.planes;for(let n=0;n<6;n++){const s=t[n];if(Cr.x=s.normal.x>0?e.max.x:e.min.x,Cr.y=s.normal.y>0?e.max.y:e.min.y,Cr.z=s.normal.z>0?e.max.z:e.min.z,s.distanceToPoint(Cr)<0)return!1}return!0}containsPoint(e){const t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}}const Q0=new vt;class t0{constructor(){this.coordinateSystem=Bn,this._frustums=[],this._count=0}setFromArrayCamera(e){const t=e.cameras,n=this._frustums;for(let s=0;s<t.length;s++){const r=t[s];Q0.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[s]===void 0&&(n[s]=new qs),n[s].setFromProjectionMatrix(Q0,r.coordinateSystem,r.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){const t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsObject(e))return!0;return!1}intersectsSprite(e){const t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSprite(e))return!0;return!1}intersectsSphere(e){const t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSphere(e))return!0;return!1}intersectsBox(e){const t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsBox(e))return!0;return!1}containsPoint(e){const t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;const t=this._frustums,n=e._frustums;for(let s=0;s<e._count;s++)t[s]===void 0&&(t[s]=new qs),t[s].copy(n[s]);return this._count=e._count,this}clone(){return new t0().copy(this)}}class Bc extends ms{constructor(e){super(),this.isPointsMaterial=!0,this.type="PointsMaterial",this.color=new Ye(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.size=e.size,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}}const j0=new vt,Lo=new vc,_r=new na,vr=new H;class Ud extends Tt{constructor(e=new en,t=new Bc){super(),this.isPoints=!0,this.type="Points",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){const n=this.geometry,s=this.matrixWorld,r=e.params.Points.threshold,a=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),_r.copy(n.boundingSphere),_r.applyMatrix4(s),_r.radius+=r,e.ray.intersectsSphere(_r)===!1)return;j0.copy(s).invert(),Lo.copy(e.ray).applyMatrix4(j0);const o=r/((this.scale.x+this.scale.y+this.scale.z)/3),x=o*o,c=n.index,d=n.attributes.position;if(c!==null){const u=Math.max(0,a.start),p=Math.min(c.count,a.start+a.count);for(let E=u,A=p;E<A;E++){const f=c.getX(E);vr.fromBufferAttribute(d,f),ex(vr,f,x,s,e,t,this)}}else{const u=Math.max(0,a.start),p=Math.min(d.count,a.start+a.count);for(let E=u,A=p;E<A;E++)vr.fromBufferAttribute(d,E),ex(vr,E,x,s,e,t,this)}}updateMorphTargets(){const t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){const s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){const o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}}function ex(i,e,t,n,s,r,a){const o=Lo.distanceSqToPoint(i);if(o<t){const x=new H;Lo.closestPointToPoint(i,x),x.applyMatrix4(n);const c=s.ray.origin.distanceTo(x);if(c<s.near||c>s.far)return;r.push({distance:c,distanceToRay:Math.sqrt(o),point:x,index:e,face:null,faceIndex:null,barycoord:null,object:a})}}class Dc extends qt{constructor(e=[],t=os,n,s,r,a,o,x,c,l){super(e,t,n,s,r,a,o,x,c,l),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}}class Zi extends qt{constructor(e,t,n,s,r,a,o,x,c){super(e,t,n,s,r,a,o,x,c),this.isCanvasTexture=!0,this.needsUpdate=!0}}class cs extends qt{constructor(e,t,n=Pn,s,r,a,o=zt,x=zt,c,l=mi,d=1){if(l!==mi&&l!==li)throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");const u={width:e,height:t,depth:d};super(u,s,r,a,o,x,l,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new Qo(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){const t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}}class Mc extends cs{constructor(e,t=Pn,n=os,s,r,a=zt,o=zt,x,c=mi){const l={width:e,height:e,depth:1},d=[l,l,l,l,l,l];super(e,e,t,n,s,r,a,o,x,c),this.image=d,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}}class Fc extends qt{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}}class qn extends en{constructor(e=1,t=1,n=1,s=1,r=1,a=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:n,widthSegments:s,heightSegments:r,depthSegments:a};const o=this;s=Math.floor(s),r=Math.floor(r),a=Math.floor(a);const x=[],c=[],l=[],d=[];let u=0,p=0;E("z","y","x",-1,-1,n,t,e,a,r,0),E("z","y","x",1,-1,n,t,-e,a,r,1),E("x","z","y",1,1,e,n,t,s,a,2),E("x","z","y",1,-1,e,n,-t,s,a,3),E("x","y","z",1,-1,e,t,n,s,r,4),E("x","y","z",-1,-1,e,t,-n,s,r,5),this.setIndex(x),this.setAttribute("position",new gt(c,3)),this.setAttribute("normal",new gt(l,3)),this.setAttribute("uv",new gt(d,2));function E(A,f,m,_,b,C,D,v,h,g,B){const M=C/h,y=D/g,w=C/2,R=D/2,T=v/2,I=h+1,z=g+1;let L=0,J=0;const $=new H;for(let W=0;W<z;W++){const V=W*y-R;for(let re=0;re<I;re++){const ue=re*M-w;$[A]=ue*_,$[f]=V*b,$[m]=T,c.push($.x,$.y,$.z),$[A]=0,$[f]=0,$[m]=v>0?1:-1,l.push($.x,$.y,$.z),d.push(re/h),d.push(1-W/g),L+=1}}for(let W=0;W<g;W++)for(let V=0;V<h;V++){const re=u+V+I*W,ue=u+V+I*(W+1),G=u+(V+1)+I*(W+1),ae=u+(V+1)+I*W;x.push(re,ue,ae),x.push(ue,G,ae),J+=6}o.addGroup(p,J,B),p+=J,u+=L}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new qn(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}}class Ys extends en{constructor(e=1,t=1,n=4,s=8,r=1){super(),this.type="CapsuleGeometry",this.parameters={radius:e,height:t,capSegments:n,radialSegments:s,heightSegments:r},t=Math.max(0,t),n=Math.max(1,Math.floor(n)),s=Math.max(3,Math.floor(s)),r=Math.max(1,Math.floor(r));const a=[],o=[],x=[],c=[],l=t/2,d=Math.PI/2*e,u=t,p=2*d+u,E=n*2+r,A=s+1,f=new H,m=new H;for(let _=0;_<=E;_++){let b=0,C=0,D=0,v=0;if(_<=n){const B=_/n,M=B*Math.PI/2;C=-l-e*Math.cos(M),D=e*Math.sin(M),v=-e*Math.cos(M),b=B*d}else if(_<=n+r){const B=(_-n)/r;C=-l+B*t,D=e,v=0,b=d+B*u}else{const B=(_-n-r)/n,M=B*Math.PI/2;C=l+e*Math.sin(M),D=e*Math.cos(M),v=e*Math.sin(M),b=d+u+B*d}const h=Math.max(0,Math.min(1,b/p));let g=0;_===0?g=.5/s:_===E&&(g=-.5/s);for(let B=0;B<=s;B++){const M=B/s,y=M*Math.PI*2,w=Math.sin(y),R=Math.cos(y);m.x=-D*R,m.y=C,m.z=D*w,o.push(m.x,m.y,m.z),f.set(-D*R,v,D*w),f.normalize(),x.push(f.x,f.y,f.z),c.push(M+g,h)}if(_>0){const B=(_-1)*A;for(let M=0;M<s;M++){const y=B+M,w=B+M+1,R=_*A+M,T=_*A+M+1;a.push(y,w,R),a.push(w,T,R)}}}this.setIndex(a),this.setAttribute("position",new gt(o,3)),this.setAttribute("normal",new gt(x,3)),this.setAttribute("uv",new gt(c,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new Ys(e.radius,e.height,e.capSegments,e.radialSegments,e.heightSegments)}}class ks extends en{constructor(e=1,t=32,n=0,s=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:e,segments:t,thetaStart:n,thetaLength:s},t=Math.max(3,t);const r=[],a=[],o=[],x=[],c=new H,l=new Ke;a.push(0,0,0),o.push(0,0,1),x.push(.5,.5);for(let d=0,u=3;d<=t;d++,u+=3){const p=n+d/t*s;c.x=e*Math.cos(p),c.y=e*Math.sin(p),a.push(c.x,c.y,c.z),o.push(0,0,1),l.x=(a[u]/e+1)/2,l.y=(a[u+1]/e+1)/2,x.push(l.x,l.y)}for(let d=1;d<=t;d++)r.push(d,d+1,0);this.setIndex(r),this.setAttribute("position",new gt(a,3)),this.setAttribute("normal",new gt(o,3)),this.setAttribute("uv",new gt(x,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new ks(e.radius,e.segments,e.thetaStart,e.thetaLength)}}class fn extends en{constructor(e=1,t=1,n=1,s=32,r=1,a=!1,o=0,x=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:s,heightSegments:r,openEnded:a,thetaStart:o,thetaLength:x};const c=this;s=Math.floor(s),r=Math.floor(r);const l=[],d=[],u=[],p=[];let E=0;const A=[],f=n/2;let m=0;_(),a===!1&&(e>0&&b(!0),t>0&&b(!1)),this.setIndex(l),this.setAttribute("position",new gt(d,3)),this.setAttribute("normal",new gt(u,3)),this.setAttribute("uv",new gt(p,2));function _(){const C=new H,D=new H;let v=0;const h=(t-e)/n;for(let g=0;g<=r;g++){const B=[],M=g/r,y=M*(t-e)+e;for(let w=0;w<=s;w++){const R=w/s,T=R*x+o,I=Math.sin(T),z=Math.cos(T);D.x=y*I,D.y=-M*n+f,D.z=y*z,d.push(D.x,D.y,D.z),C.set(I,h,z).normalize(),u.push(C.x,C.y,C.z),p.push(R,1-M),B.push(E++)}A.push(B)}for(let g=0;g<s;g++)for(let B=0;B<r;B++){const M=A[B][g],y=A[B+1][g],w=A[B+1][g+1],R=A[B][g+1];(e>0||B!==0)&&(l.push(M,y,R),v+=3),(t>0||B!==r-1)&&(l.push(y,w,R),v+=3)}c.addGroup(m,v,0),m+=v}function b(C){const D=E,v=new Ke,h=new H;let g=0;const B=C===!0?e:t,M=C===!0?1:-1;for(let w=1;w<=s;w++)d.push(0,f*M,0),u.push(0,M,0),p.push(.5,.5),E++;const y=E;for(let w=0;w<=s;w++){const T=w/s*x+o,I=Math.cos(T),z=Math.sin(T);h.x=B*z,h.y=f*M,h.z=B*I,d.push(h.x,h.y,h.z),u.push(0,M,0),v.x=I*.5+.5,v.y=z*.5*M+.5,p.push(v.x,v.y),E++}for(let w=0;w<s;w++){const R=D+w,T=y+w;C===!0?l.push(T,T+1,R):l.push(T+1,T,R),g+=3}c.addGroup(m,g,C===!0?1:2),m+=g}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new fn(e.radiusTop,e.radiusBottom,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}}class ia extends fn{constructor(e=1,t=1,n=32,s=1,r=!1,a=0,o=Math.PI*2){super(0,e,t,n,s,r,a,o),this.type="ConeGeometry",this.parameters={radius:e,height:t,radialSegments:n,heightSegments:s,openEnded:r,thetaStart:a,thetaLength:o}}static fromJSON(e){return new ia(e.radius,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}}class n0 extends en{constructor(e=[new Ke(0,-.5),new Ke(.5,0),new Ke(0,.5)],t=12,n=0,s=Math.PI*2){super(),this.type="LatheGeometry",this.parameters={points:e,segments:t,phiStart:n,phiLength:s},t=Math.floor(t),s=tt(s,0,Math.PI*2);const r=[],a=[],o=[],x=[],c=[],l=1/t,d=new H,u=new Ke,p=new H,E=new H,A=new H;let f=0,m=0;for(let _=0;_<=e.length-1;_++)switch(_){case 0:f=e[_+1].x-e[_].x,m=e[_+1].y-e[_].y,p.x=m*1,p.y=-f,p.z=m*0,A.copy(p),p.normalize(),x.push(p.x,p.y,p.z);break;case e.length-1:A.normalize(),x.push(A.x,A.y,A.z);break;default:f=e[_+1].x-e[_].x,m=e[_+1].y-e[_].y,p.x=m*1,p.y=-f,p.z=m*0,E.copy(p),p.x+=A.x,p.y+=A.y,p.z+=A.z,p.normalize(),x.push(p.x,p.y,p.z),A.copy(E)}for(let _=0;_<=t;_++){const b=n+_*l*s,C=Math.sin(b),D=Math.cos(b);for(let v=0;v<=e.length-1;v++){d.x=e[v].x*C,d.y=e[v].y,d.z=e[v].x*D,a.push(d.x,d.y,d.z),u.x=_/t,u.y=v/(e.length-1),o.push(u.x,u.y);const h=x[3*v+0]*C,g=x[3*v+1],B=x[3*v+0]*D;c.push(h,g,B)}}for(let _=0;_<t;_++)for(let b=0;b<e.length-1;b++){const C=b+_*e.length,D=C,v=C+e.length,h=C+e.length+1,g=C+1;r.push(D,v,g),r.push(h,g,v)}this.setIndex(r),this.setAttribute("position",new gt(a,3)),this.setAttribute("uv",new gt(o,2)),this.setAttribute("normal",new gt(c,3))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n0(e.points,e.segments,e.phiStart,e.phiLength)}}class ls extends en{constructor(e=1,t=1,n=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:t,widthSegments:n,heightSegments:s};const r=e/2,a=t/2,o=Math.floor(n),x=Math.floor(s),c=o+1,l=x+1,d=e/o,u=t/x,p=[],E=[],A=[],f=[];for(let m=0;m<l;m++){const _=m*u-a;for(let b=0;b<c;b++){const C=b*d-r;E.push(C,-_,0),A.push(0,0,1),f.push(b/o),f.push(1-m/x)}}for(let m=0;m<x;m++)for(let _=0;_<o;_++){const b=_+c*m,C=_+c*(m+1),D=_+1+c*(m+1),v=_+1+c*m;p.push(b,C,v),p.push(C,D,v)}this.setIndex(p),this.setAttribute("position",new gt(E,3)),this.setAttribute("normal",new gt(A,3)),this.setAttribute("uv",new gt(f,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new ls(e.width,e.height,e.widthSegments,e.heightSegments)}}class ss extends en{constructor(e=1,t=32,n=16,s=0,r=Math.PI*2,a=0,o=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:s,phiLength:r,thetaStart:a,thetaLength:o},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));const x=Math.min(a+o,Math.PI);let c=0;const l=[],d=new H,u=new H,p=[],E=[],A=[],f=[];for(let m=0;m<=n;m++){const _=[],b=m/n,C=a+b*o,D=e*Math.cos(C),v=Math.sqrt(e*e-D*D);let h=0;m===0&&a===0?h=.5/t:m===n&&x===Math.PI&&(h=-.5/t);for(let g=0;g<=t;g++){const B=g/t,M=s+B*r;d.x=-v*Math.cos(M),d.y=D,d.z=v*Math.sin(M),E.push(d.x,d.y,d.z),u.copy(d).normalize(),A.push(u.x,u.y,u.z),f.push(B+h,1-b),_.push(c++)}l.push(_)}for(let m=0;m<n;m++)for(let _=0;_<t;_++){const b=l[m][_+1],C=l[m][_],D=l[m+1][_],v=l[m+1][_+1];(m!==0||a>0)&&p.push(b,C,v),(m!==n-1||x<Math.PI)&&p.push(C,D,v)}this.setIndex(p),this.setAttribute("position",new gt(E,3)),this.setAttribute("normal",new gt(A,3)),this.setAttribute("uv",new gt(f,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new ss(e.radius,e.widthSegments,e.heightSegments,e.phiStart,e.phiLength,e.thetaStart,e.thetaLength)}}class wn extends en{constructor(e=1,t=.4,n=12,s=48,r=Math.PI*2,a=0,o=Math.PI*2){super(),this.type="TorusGeometry",this.parameters={radius:e,tube:t,radialSegments:n,tubularSegments:s,arc:r,thetaStart:a,thetaLength:o},n=Math.floor(n),s=Math.floor(s);const x=[],c=[],l=[],d=[],u=new H,p=new H,E=new H;for(let A=0;A<=n;A++){const f=a+A/n*o;for(let m=0;m<=s;m++){const _=m/s*r;p.x=(e+t*Math.cos(f))*Math.cos(_),p.y=(e+t*Math.cos(f))*Math.sin(_),p.z=t*Math.sin(f),c.push(p.x,p.y,p.z),u.x=e*Math.cos(_),u.y=e*Math.sin(_),E.subVectors(p,u).normalize(),l.push(E.x,E.y,E.z),d.push(m/s),d.push(A/n)}}for(let A=1;A<=n;A++)for(let f=1;f<=s;f++){const m=(s+1)*A+f-1,_=(s+1)*(A-1)+f-1,b=(s+1)*(A-1)+f,C=(s+1)*A+f;x.push(m,_,C),x.push(_,b,C)}this.setIndex(x),this.setAttribute("position",new gt(c,3)),this.setAttribute("normal",new gt(l,3)),this.setAttribute("uv",new gt(d,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new wn(e.radius,e.tube,e.radialSegments,e.tubularSegments,e.arc,e.thetaStart,e.thetaLength)}}function ds(i){const e={};for(const t in i){e[t]={};for(const n in i[t]){const s=i[t][n];if(tx(s))s.isRenderTargetTexture?(Ve("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][n]=null):e[t][n]=s.clone();else if(Array.isArray(s))if(tx(s[0])){const r=[];for(let a=0,o=s.length;a<o;a++)r[a]=s[a].clone();e[t][n]=r}else e[t][n]=s.slice();else e[t][n]=s}}return e}function Kt(i){const e={};for(let t=0;t<i.length;t++){const n=ds(i[t]);for(const s in n)e[s]=n[s]}return e}function tx(i){return i&&(i.isColor||i.isMatrix3||i.isMatrix4||i.isVector2||i.isVector3||i.isVector4||i.isTexture||i.isQuaternion)}function Od(i){const e=[];for(let t=0;t<i.length;t++)e.push(i[t].clone());return e}function yc(i){const e=i.getRenderTarget();return e===null?i.outputColorSpace:e.isXRRenderTarget===!0?e.texture.colorSpace:st.workingColorSpace}const zd={clone:ds,merge:Kt};var Gd=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,Hd=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;class Ti extends ms{constructor(e){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=Gd,this.fragmentShader=Hd,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=ds(e.uniforms),this.uniformsGroups=Od(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){const t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(const s in this.uniforms){const a=this.uniforms[s].value;a&&a.isTexture?t.uniforms[s]={type:"t",value:a.toJSON(e).uuid}:a&&a.isColor?t.uniforms[s]={type:"c",value:a.getHex()}:a&&a.isVector2?t.uniforms[s]={type:"v2",value:a.toArray()}:a&&a.isVector3?t.uniforms[s]={type:"v3",value:a.toArray()}:a&&a.isVector4?t.uniforms[s]={type:"v4",value:a.toArray()}:a&&a.isMatrix3?t.uniforms[s]={type:"m3",value:a.toArray()}:a&&a.isMatrix4?t.uniforms[s]={type:"m4",value:a.toArray()}:t.uniforms[s]={value:a}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;const n={};for(const s in this.extensions)this.extensions[s]===!0&&(n[s]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(const n in e.uniforms){const s=e.uniforms[n];switch(this.uniforms[n]={},s.type){case"t":this.uniforms[n].value=t[s.value]||null;break;case"c":this.uniforms[n].value=new Ye().setHex(s.value);break;case"v2":this.uniforms[n].value=new Ke().fromArray(s.value);break;case"v3":this.uniforms[n].value=new H().fromArray(s.value);break;case"v4":this.uniforms[n].value=new Dt().fromArray(s.value);break;case"m3":this.uniforms[n].value=new Xe().fromArray(s.value);break;case"m4":this.uniforms[n].value=new vt().fromArray(s.value);break;default:this.uniforms[n].value=s.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(const n in e.extensions)this.extensions[n]=e.extensions[n];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}}class Vd extends Ti{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}}class Mt extends ms{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new Ye(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Ye(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Ro,this.normalScale=new Ke(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new mn,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:""},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}}class Sc extends Mt{constructor(e){super(),this.isMeshPhysicalMaterial=!0,this.defines={STANDARD:"",PHYSICAL:""},this.type="MeshPhysicalMaterial",this.anisotropyRotation=0,this.anisotropyMap=null,this.clearcoatMap=null,this.clearcoatRoughness=0,this.clearcoatRoughnessMap=null,this.clearcoatNormalScale=new Ke(1,1),this.clearcoatNormalMap=null,this.diffuseRoughnessMap=null,this.ior=1.5,Object.defineProperty(this,"reflectivity",{get:function(){return tt(2.5*(this.ior-1)/(this.ior+1),0,1)},set:function(t){this.ior=(1+.4*t)/(1-.4*t)}}),this.iridescenceMap=null,this.iridescenceIOR=1.3,this.iridescenceThicknessMinimum=100,this.iridescenceThicknessMaximum=400,this.iridescenceThicknessMap=null,this.sheenColor=new Ye(0),this.sheenColorMap=null,this.sheenRoughness=1,this.sheenRoughnessMap=null,this.transmissionMap=null,this.thickness=0,this.thicknessMap=null,this.attenuationDistance=1/0,this.attenuationColor=new Ye(1,1,1),this.specularIntensity=1,this.specularIntensityMap=null,this.specularColor=new Ye(1,1,1),this.specularColorMap=null,this._anisotropy=0,this._clearcoat=0,this._diffuseRoughness=0,this._dispersion=0,this._iridescence=0,this._retroreflectivity=0,this._sheen=0,this._transmission=0,this.setValues(e)}get anisotropy(){return this._anisotropy}set anisotropy(e){this._anisotropy>0!=e>0&&this.version++,this._anisotropy=e}get clearcoat(){return this._clearcoat}set clearcoat(e){this._clearcoat>0!=e>0&&this.version++,this._clearcoat=e}get diffuseRoughness(){return this._diffuseRoughness}set diffuseRoughness(e){this._diffuseRoughness>0!=e>0&&this.version++,this._diffuseRoughness=e}get iridescence(){return this._iridescence}set iridescence(e){this._iridescence>0!=e>0&&this.version++,this._iridescence=e}get dispersion(){return this._dispersion}set dispersion(e){this._dispersion>0!=e>0&&this.version++,this._dispersion=e}get retroreflectivity(){return this._retroreflectivity}set retroreflectivity(e){this._retroreflectivity>0!=e>0&&this.version++,this._retroreflectivity=e}get sheen(){return this._sheen}set sheen(e){this._sheen>0!=e>0&&this.version++,this._sheen=e}get transmission(){return this._transmission}set transmission(e){this._transmission>0!=e>0&&this.version++,this._transmission=e}get iridescenceThicknessRange(){return ns('MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".'),[this.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum]}set iridescenceThicknessRange(e){ns('MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".'),this.iridescenceThicknessMinimum=e[0],this.iridescenceThicknessMaximum=e[1]}copy(e){return super.copy(e),this.defines={STANDARD:"",PHYSICAL:""},this.anisotropy=e.anisotropy,this.anisotropyRotation=e.anisotropyRotation,this.anisotropyMap=e.anisotropyMap,this.clearcoat=e.clearcoat,this.clearcoatMap=e.clearcoatMap,this.clearcoatRoughness=e.clearcoatRoughness,this.clearcoatRoughnessMap=e.clearcoatRoughnessMap,this.clearcoatNormalMap=e.clearcoatNormalMap,this.clearcoatNormalScale.copy(e.clearcoatNormalScale),this.diffuseRoughness=e.diffuseRoughness,this.diffuseRoughnessMap=e.diffuseRoughnessMap,this.dispersion=e.dispersion,this.ior=e.ior,this.iridescence=e.iridescence,this.iridescenceMap=e.iridescenceMap,this.iridescenceIOR=e.iridescenceIOR,this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum,this.iridescenceThicknessMap=e.iridescenceThicknessMap,this.retroreflectivity=e.retroreflectivity,this.sheen=e.sheen,this.sheenColor.copy(e.sheenColor),this.sheenColorMap=e.sheenColorMap,this.sheenRoughness=e.sheenRoughness,this.sheenRoughnessMap=e.sheenRoughnessMap,this.transmission=e.transmission,this.transmissionMap=e.transmissionMap,this.thickness=e.thickness,this.thicknessMap=e.thicknessMap,this.attenuationDistance=e.attenuationDistance,this.attenuationColor.copy(e.attenuationColor),this.specularIntensity=e.specularIntensity,this.specularIntensityMap=e.specularIntensityMap,this.specularColor.copy(e.specularColor),this.specularColorMap=e.specularColorMap,this}}class Wd extends ms{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=jl,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}}class $d extends ms{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}}class sa extends Tt{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type="Light",this.color=new Ye(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){const t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}}class i0 extends sa{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(Tt.DEFAULT_UP),this.updateMatrix(),this.groundColor=new Ye(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){const t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}}const Ia=new vt,nx=new H,ix=new H;class s0{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Ke(512,512),this.mapType=xn,this.map=null,this.mapPass=null,this.matrix=new vt,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new qs,this._frameExtents=new Ke(1,1),this._viewportCount=1,this._viewports=[new Dt(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){const t=this.camera;nx.setFromMatrixPosition(e.matrixWorld),t.position.copy(nx),ix.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(ix),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,n,s){Ia.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),n.setFromProjectionMatrix(Ia,e.coordinateSystem,e.reversedDepth);const r=this._frameExtents,a=s?s.z/r.x:1,o=s?s.w/r.y:1,x=s?s.x/r.x:0,c=s?s.y/r.y:0;e.coordinateSystem===Xs||e.reversedDepth?t.set(.5*a,0,0,.5*a+x,0,.5*o,0,.5*o+c,0,0,1,0,0,0,0,1):t.set(.5*a,0,0,.5*a+x,0,.5*o,0,.5*o+c,0,0,.5,.5,0,0,0,1),t.multiply(Ia)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){const e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}}const Br=new H,Dr=new on,Dn=new H;class bc extends Tt{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new vt,this.projectionMatrix=new vt,this.projectionMatrixInverse=new vt,this.coordinateSystem=Bn,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(Br,Dr,Dn),Dn.x===1&&Dn.y===1&&Dn.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Br,Dr,Dn.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){super.updateWorldMatrix(e,t,n),this.matrixWorld.decompose(Br,Dr,Dn),Dn.x===1&&Dn.y===1&&Dn.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Br,Dr,Dn.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}}const ti=new H,sx=new Ke,rx=new Ke;class Qt extends bc{constructor(e=50,t=1,n=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=n,this.far=s,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){const t=.5*this.getFilmHeight()/e;this.fov=Vr*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){const e=Math.tan(fa*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return Vr*2*Math.atan(Math.tan(fa*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){ti.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(ti.x,ti.y).multiplyScalar(-e/ti.z),ti.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(ti.x,ti.y).multiplyScalar(-e/ti.z)}getViewSize(e,t){return this.getViewBounds(e,sx,rx),t.subVectors(rx,sx)}setViewOffset(e,t,n,s,r,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const e=this.near;let t=e*Math.tan(fa*.5*this.fov)/this.zoom,n=2*t,s=this.aspect*n,r=-.5*s;const a=this.view;if(this.view!==null&&this.view.enabled){const x=a.fullWidth,c=a.fullHeight;r+=a.offsetX*s/x,t-=a.offsetY*n/c,s*=a.width/x,n*=a.height/c}const o=this.filmOffset;o!==0&&(r+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){const t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}}class Xd extends s0{constructor(){super(new Qt(50,1,.5,500)),this.isSpotLightShadow=!0,this.focus=1,this.aspect=1}updateMatrices(e){const t=this.camera,n=Vr*2*e.angle*this.focus,s=this.mapSize.width/this.mapSize.height*this.aspect,r=e.distance||t.far;(n!==t.fov||s!==t.aspect||r!==t.far)&&(t.fov=n,t.aspect=s,t.far=r,t.updateProjectionMatrix()),super.updateMatrices(e)}copy(e){return super.copy(e),this.focus=e.focus,this.aspect=e.aspect,this}toJSON(){const e=super.toJSON();return e.focus=this.focus,e.aspect=this.aspect,e}}class wc extends sa{constructor(e,t,n=0,s=Math.PI/3,r=0,a=2){super(e,t),this.isSpotLight=!0,this.type="SpotLight",this.position.copy(Tt.DEFAULT_UP),this.updateMatrix(),this.target=new Tt,this.distance=n,this.angle=s,this.penumbra=r,this.decay=a,this.map=null,this.shadow=new Xd}get power(){return this.intensity*Math.PI}set power(e){this.intensity=e/Math.PI}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.angle=e.angle,this.penumbra=e.penumbra,this.decay=e.decay,this.target=e.target.clone(),this.map=e.map,this.shadow=e.shadow.clone(),this}toJSON(e){const t=super.toJSON(e);return t.object.distance=this.distance,t.object.angle=this.angle,t.object.decay=this.decay,t.object.penumbra=this.penumbra,t.object.target=this.target.uuid,this.map&&this.map.isTexture&&(t.object.map=this.map.toJSON(e).uuid),t.object.shadow=this.shadow.toJSON(),t}}class qd extends s0{constructor(){super(new Qt(90,1,.5,500)),this.isPointLightShadow=!0}}class ax extends sa{constructor(e,t,n=0,s=2){super(e,t),this.isPointLight=!0,this.type="PointLight",this.distance=n,this.decay=s,this.shadow=new qd}get power(){return this.intensity*4*Math.PI}set power(e){this.intensity=e/(4*Math.PI)}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.decay=e.decay,this.shadow=e.shadow.clone(),this}toJSON(e){const t=super.toJSON(e);return t.object.distance=this.distance,t.object.decay=this.decay,t.object.shadow=this.shadow.toJSON(),t}}class Tc extends bc{constructor(e=-1,t=1,n=1,s=-1,r=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=s,this.near=r,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,s,r,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,s=(this.top+this.bottom)/2;let r=n-e,a=n+e,o=s+t,x=s-t;if(this.view!==null&&this.view.enabled){const c=(this.right-this.left)/this.view.fullWidth/this.zoom,l=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=c*this.view.offsetX,a=r+c*this.view.width,o-=l*this.view.offsetY,x=o-l*this.view.height}this.projectionMatrix.makeOrthographic(r,a,o,x,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){const t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}}class Yd extends s0{constructor(){super(new Tc(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}}class Pc extends sa{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(Tt.DEFAULT_UP),this.updateMatrix(),this.target=new Tt,this.shadow=new Yd}dispose(){super.dispose(),this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){const t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}}const qi=-90,Yi=1;class ko extends Tt{constructor(e,t,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;const s=new Qt(qi,Yi,e,t);s.layers=this.layers,this.add(s);const r=new Qt(qi,Yi,e,t);r.layers=this.layers,this.add(r);const a=new Qt(qi,Yi,e,t);a.layers=this.layers,this.add(a);const o=new Qt(qi,Yi,e,t);o.layers=this.layers,this.add(o);const x=new Qt(qi,Yi,e,t);x.layers=this.layers,this.add(x);const c=new Qt(qi,Yi,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){const e=this.coordinateSystem,t=this.children.concat(),[n,s,r,a,o,x]=t;for(const c of t)this.remove(c);if(e===Bn)n.up.set(0,1,0),n.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),x.up.set(0,1,0),x.lookAt(0,0,-1);else if(e===Xs)n.up.set(0,-1,0),n.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),x.up.set(0,-1,0),x.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);for(const c of t)this.add(c),c.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();const{renderTarget:n,activeMipmapLevel:s}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());const[r,a,o,x,c,l]=this.children,d=e.getRenderTarget(),u=e.getActiveCubeFace(),p=e.getActiveMipmapLevel(),E=e.xr.enabled;e.xr.enabled=!1;const A=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let f=!1;e.isWebGLRenderer===!0?f=e.state.buffers.depth.getReversed():f=e.reversedDepthBuffer,e.setRenderTarget(n,0,s),f&&e.autoClear===!1&&e.clearDepth(),e.render(t,r),e.setRenderTarget(n,1,s),f&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,2,s),f&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,3,s),f&&e.autoClear===!1&&e.clearDepth(),e.render(t,x),e.setRenderTarget(n,4,s),f&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),n.texture.mipmapsAutoUpdate=A,e.setRenderTarget(n,5,s),f&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(d,u,p),e.xr.enabled=E,n.texture.needsPMREMUpdate=!0}}class Kd extends Qt{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}}class Jd{constructor(){this._previousTime=0,this._currentTime=0,this._startTime=performance.now(),this._delta=0,this._elapsed=0,this._timescale=1,this._document=null,this._pageVisibilityHandler=null}connect(e){this._document=e,e.hidden!==void 0&&(this._pageVisibilityHandler=Zd.bind(this),e.addEventListener("visibilitychange",this._pageVisibilityHandler,!1))}disconnect(){this._pageVisibilityHandler!==null&&(this._document.removeEventListener("visibilitychange",this._pageVisibilityHandler),this._pageVisibilityHandler=null),this._document=null}getDelta(){return this._delta/1e3}getElapsed(){return this._elapsed/1e3}getTimescale(){return this._timescale}setTimescale(e){return this._timescale=e,this}reset(){return this._currentTime=performance.now()-this._startTime,this}dispose(){this.disconnect()}update(e){return this._pageVisibilityHandler!==null&&this._document.hidden===!0?this._delta=0:(this._previousTime=this._currentTime,this._currentTime=(e!==void 0?e:performance.now())-this._startTime,this._delta=(this._currentTime-this._previousTime)*this._timescale,this._elapsed+=this._delta),this}}function Zd(){this._document.hidden===!1&&this.reset()}class Qd{constructor(e=!0){this.autoStart=e,this.startTime=0,this.oldTime=0,this.elapsedTime=0,this.running=!1,Ve("Clock: This module has been deprecated. Please use THREE.Timer instead.")}start(){this.startTime=performance.now(),this.oldTime=this.startTime,this.elapsedTime=0,this.running=!0}stop(){this.getElapsedTime(),this.running=!1,this.autoStart=!1}getElapsedTime(){return this.getDelta(),this.elapsedTime}getDelta(){let e=0;if(this.autoStart&&!this.running)return this.start(),0;if(this.running){const t=performance.now();e=(t-this.oldTime)/1e3,this.oldTime=t,this.elapsedTime+=e}return e}}function ox(i,e,t,n){const s=jd(n);switch(t){case lc:return i*e;case uc:return i*e/s.components*s.byteLength;case Yo:return i*e/s.components*s.byteLength;case wi:return i*e*2/s.components*s.byteLength;case Ko:return i*e*2/s.components*s.byteLength;case dc:return i*e*3/s.components*s.byteLength;case bn:return i*e*4/s.components*s.byteLength;case Jo:return i*e*4/s.components*s.byteLength;case br:case wr:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*8;case Tr:case Pr:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case io:case ro:return Math.max(i,16)*Math.max(e,8)/4;case no:case so:return Math.max(i,8)*Math.max(e,8)/2;case ao:case oo:case co:case lo:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*8;case xo:case Ur:case uo:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case ho:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case fo:return Math.floor((i+4)/5)*Math.floor((e+3)/4)*16;case po:return Math.floor((i+4)/5)*Math.floor((e+4)/5)*16;case mo:return Math.floor((i+5)/6)*Math.floor((e+4)/5)*16;case Eo:return Math.floor((i+5)/6)*Math.floor((e+5)/6)*16;case go:return Math.floor((i+7)/8)*Math.floor((e+4)/5)*16;case Ao:return Math.floor((i+7)/8)*Math.floor((e+5)/6)*16;case Co:return Math.floor((i+7)/8)*Math.floor((e+7)/8)*16;case _o:return Math.floor((i+9)/10)*Math.floor((e+4)/5)*16;case vo:return Math.floor((i+9)/10)*Math.floor((e+5)/6)*16;case Bo:return Math.floor((i+9)/10)*Math.floor((e+7)/8)*16;case Do:return Math.floor((i+9)/10)*Math.floor((e+9)/10)*16;case Mo:return Math.floor((i+11)/12)*Math.floor((e+9)/10)*16;case Fo:return Math.floor((i+11)/12)*Math.floor((e+11)/12)*16;case yo:case So:case bo:return Math.ceil(i/4)*Math.ceil(e/4)*16;case wo:case To:return Math.ceil(i/4)*Math.ceil(e/4)*8;case Or:case Po:return Math.ceil(i/4)*Math.ceil(e/4)*16}throw new Error(`Unable to determine texture byte length for ${t} format.`)}function jd(i){switch(i){case xn:case ac:return{byteLength:1,components:1};case $s:case oc:case Rn:return{byteLength:2,components:1};case Xo:case qo:return{byteLength:2,components:4};case Pn:case $o:case Sn:return{byteLength:4,components:1};case xc:case cc:return{byteLength:4,components:3}}throw new Error(`THREE.TextureUtils: Unknown texture type ${i}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:Vo}}));typeof window<"u"&&(window.__THREE__?Ve("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=Vo);function Rc(){let i=null,e=!1,t=null,n=null;function s(r,a){n=i.requestAnimationFrame(s),t(r,a)}return{start:function(){e!==!0&&t!==null&&i!==null&&(n=i.requestAnimationFrame(s),e=!0)},stop:function(){i!==null&&i.cancelAnimationFrame(n),e=!1},setAnimationLoop:function(r){t=r},setContext:function(r){i=r}}}function eu(i){const e=new WeakMap;function t(o,x){const c=o.array,l=o.usage,d=c.byteLength,u=i.createBuffer();i.bindBuffer(x,u),i.bufferData(x,c,l),o.onUploadCallback();let p;if(c instanceof Float32Array)p=i.FLOAT;else if(typeof Float16Array<"u"&&c instanceof Float16Array)p=i.HALF_FLOAT;else if(c instanceof Uint16Array)o.isFloat16BufferAttribute?p=i.HALF_FLOAT:p=i.UNSIGNED_SHORT;else if(c instanceof Int16Array)p=i.SHORT;else if(c instanceof Uint32Array)p=i.UNSIGNED_INT;else if(c instanceof Int32Array)p=i.INT;else if(c instanceof Int8Array)p=i.BYTE;else if(c instanceof Uint8Array)p=i.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)p=i.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:u,type:p,bytesPerElement:c.BYTES_PER_ELEMENT,version:o.version,size:d}}function n(o,x,c){const l=x.array,d=x.updateRanges;if(i.bindBuffer(c,o),d.length===0)i.bufferSubData(c,0,l);else{d.sort((p,E)=>p.start-E.start);let u=0;for(let p=1;p<d.length;p++){const E=d[u],A=d[p];A.start<=E.start+E.count+1?E.count=Math.max(E.count,A.start+A.count-E.start):(++u,d[u]=A)}d.length=u+1;for(let p=0,E=d.length;p<E;p++){const A=d[p];i.bufferSubData(c,A.start*l.BYTES_PER_ELEMENT,l,A.start,A.count)}x.clearUpdateRanges()}x.onUploadCallback()}function s(o){return o.isInterleavedBufferAttribute&&(o=o.data),e.get(o)}function r(o){o.isInterleavedBufferAttribute&&(o=o.data);const x=e.get(o);x&&(i.deleteBuffer(x.buffer),e.delete(o))}function a(o,x){if(o.isInterleavedBufferAttribute&&(o=o.data),o.isGLBufferAttribute){const l=e.get(o);(!l||l.version<o.version)&&e.set(o,{buffer:o.buffer,type:o.type,bytesPerElement:o.elementSize,version:o.version});return}const c=e.get(o);if(c===void 0)e.set(o,t(o,x));else if(c.version<o.version){if(c.size!==o.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(c.buffer,o,x),c.version=o.version}}return{get:s,remove:r,update:a}}var tu=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,nu=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,iu=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,su=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,ru=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,au=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,ou=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,xu=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,cu=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,lu=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,du=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,uu=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,hu=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,fu=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,pu=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,mu=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,Eu=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,gu=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Au=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Cu=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,_u=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,vu=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,Bu=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,Du=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,Mu=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,Fu=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,yu=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Su=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,bu=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,wu="gl_FragColor = linearToOutputTexel( gl_FragColor );",Tu=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Pu=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,Ru=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,Lu=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,ku=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,Iu=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,Nu=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Uu=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Ou=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,zu=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,Gu=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,Hu=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Vu=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Wu=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,$u=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif
#include <lightprobes_pars_fragment>`,Xu=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					vec3 bentNormal = cross( bitangent, viewDir );
					bentNormal = normalize( cross( bentNormal, bitangent ) );
					bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
					return getIBLRetroRadiance( viewDir, bentNormal, roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,qu=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,Yu=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Ku=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Ju=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,Zu=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,Qu=`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
 	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuse = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness ) * ( 1.0 - totalScatteringDielectric );
	#else
		vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	#endif
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,ju=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,eh=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,th=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,nh=`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5;
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = texture( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ) );
	vec4 s1 = texture( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ) );
	vec4 s2 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s3 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s4 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s5 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s6 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ) );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,ih=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,sh=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,rh=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,ah=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,oh=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,xh=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,ch=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,lh=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,dh=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,uh=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,hh=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,fh=`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,ph=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,mh=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,Eh=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,gh=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,Ah=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,Ch=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,_h=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,vh=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,Bh=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,Dh=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Mh=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Fh=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,yh=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Sh=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,bh=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,wh=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Th=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,Ph=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Rh=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Lh=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,kh=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,Ih=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureCube( shadowMap, bd3D ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,Nh=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,Uh=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,Oh=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,zh=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Gh=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,Hh=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,Vh=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,Wh=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,$h=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Xh=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,qh=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,Yh=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,Kh=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,Jh=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Zh=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Qh=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,jh=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;const ef=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,tf=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,nf=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,sf=`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,rf=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,af=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,of=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,xf=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,cf=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,lf=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,df=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,uf=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,hf=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,ff=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,pf=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,mf=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Ef=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,gf=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Af=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,Cf=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,_f=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,vf=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,Bf=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Df=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Mf=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,Ff=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,yf=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Sf=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,bf=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,wf=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Tf=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Pf=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Rf=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Lf=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,Qe={alphahash_fragment:tu,alphahash_pars_fragment:nu,alphamap_fragment:iu,alphamap_pars_fragment:su,alphatest_fragment:ru,alphatest_pars_fragment:au,aomap_fragment:ou,aomap_pars_fragment:xu,batching_pars_vertex:cu,batching_vertex:lu,begin_vertex:du,beginnormal_vertex:uu,bsdfs:hu,iridescence_fragment:fu,bumpmap_pars_fragment:pu,clipping_planes_fragment:mu,clipping_planes_pars_fragment:Eu,clipping_planes_pars_vertex:gu,clipping_planes_vertex:Au,color_fragment:Cu,color_pars_fragment:_u,color_pars_vertex:vu,color_vertex:Bu,common:Du,defaultnormal_vertex:Mu,displacementmap_pars_vertex:Fu,displacementmap_vertex:yu,emissivemap_fragment:Su,emissivemap_pars_fragment:bu,colorspace_fragment:wu,colorspace_pars_fragment:Tu,envmap_fragment:Pu,envmap_common_pars_fragment:Ru,envmap_pars_fragment:Lu,envmap_pars_vertex:ku,envmap_physical_pars_fragment:Xu,envmap_vertex:Iu,fog_vertex:Nu,fog_pars_vertex:Uu,fog_fragment:Ou,fog_pars_fragment:zu,gradientmap_pars_fragment:Gu,lightmap_pars_fragment:Hu,lights_lambert_fragment:Vu,lights_lambert_pars_fragment:Wu,lights_pars_begin:$u,lights_toon_fragment:qu,lights_toon_pars_fragment:Yu,lights_phong_fragment:Ku,lights_phong_pars_fragment:Ju,lights_physical_fragment:Zu,lights_physical_pars_fragment:Qu,lights_fragment_begin:ju,lights_fragment_maps:eh,lights_fragment_end:th,lightprobes_pars_fragment:nh,logdepthbuf_fragment:ih,logdepthbuf_pars_fragment:sh,logdepthbuf_pars_vertex:rh,logdepthbuf_vertex:ah,map_fragment:oh,map_pars_fragment:xh,map_particle_fragment:ch,map_particle_pars_fragment:lh,metalnessmap_fragment:dh,metalnessmap_pars_fragment:uh,morphinstance_vertex:hh,morphcolor_vertex:fh,morphnormal_vertex:ph,morphtarget_pars_vertex:mh,morphtarget_vertex:Eh,normal_fragment_begin:gh,normal_fragment_maps:Ah,normal_pars_fragment:Ch,normal_pars_vertex:_h,normal_vertex:vh,normalmap_pars_fragment:Bh,clearcoat_normal_fragment_begin:Dh,clearcoat_normal_fragment_maps:Mh,clearcoat_pars_fragment:Fh,iridescence_pars_fragment:yh,opaque_fragment:Sh,packing:bh,premultiplied_alpha_fragment:wh,project_vertex:Th,dithering_fragment:Ph,dithering_pars_fragment:Rh,roughnessmap_fragment:Lh,roughnessmap_pars_fragment:kh,shadowmap_pars_fragment:Ih,shadowmap_pars_vertex:Nh,shadowmap_vertex:Uh,shadowmask_pars_fragment:Oh,skinbase_vertex:zh,skinning_pars_vertex:Gh,skinning_vertex:Hh,skinnormal_vertex:Vh,specularmap_fragment:Wh,specularmap_pars_fragment:$h,tonemapping_fragment:Xh,tonemapping_pars_fragment:qh,transmission_fragment:Yh,transmission_pars_fragment:Kh,uv_pars_fragment:Jh,uv_pars_vertex:Zh,uv_vertex:Qh,worldpos_vertex:jh,background_vert:ef,background_frag:tf,backgroundCube_vert:nf,backgroundCube_frag:sf,cube_vert:rf,cube_frag:af,depth_vert:of,depth_frag:xf,distance_vert:cf,distance_frag:lf,equirect_vert:df,equirect_frag:uf,linedashed_vert:hf,linedashed_frag:ff,meshbasic_vert:pf,meshbasic_frag:mf,meshlambert_vert:Ef,meshlambert_frag:gf,meshmatcap_vert:Af,meshmatcap_frag:Cf,meshnormal_vert:_f,meshnormal_frag:vf,meshphong_vert:Bf,meshphong_frag:Df,meshphysical_vert:Mf,meshphysical_frag:Ff,meshtoon_vert:yf,meshtoon_frag:Sf,points_vert:bf,points_frag:wf,shadow_vert:Tf,shadow_frag:Pf,sprite_vert:Rf,sprite_frag:Lf},Fe={common:{diffuse:{value:new Ye(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Xe},alphaMap:{value:null},alphaMapTransform:{value:new Xe},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Xe}},envmap:{envMap:{value:null},envMapRotation:{value:new Xe},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Xe}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Xe}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Xe},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Xe},normalScale:{value:new Ke(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Xe},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Xe}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Xe}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Xe}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Ye(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new Ye(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Xe},alphaTest:{value:0},uvTransform:{value:new Xe}},sprite:{diffuse:{value:new Ye(16777215)},opacity:{value:1},center:{value:new Ke(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Xe},alphaMap:{value:null},alphaMapTransform:{value:new Xe},alphaTest:{value:0}}},Fn={basic:{uniforms:Kt([Fe.common,Fe.specularmap,Fe.envmap,Fe.aomap,Fe.lightmap,Fe.fog]),vertexShader:Qe.meshbasic_vert,fragmentShader:Qe.meshbasic_frag},lambert:{uniforms:Kt([Fe.common,Fe.specularmap,Fe.envmap,Fe.aomap,Fe.lightmap,Fe.emissivemap,Fe.bumpmap,Fe.normalmap,Fe.displacementmap,Fe.fog,Fe.lights,{emissive:{value:new Ye(0)},envMapIntensity:{value:1}}]),vertexShader:Qe.meshlambert_vert,fragmentShader:Qe.meshlambert_frag},phong:{uniforms:Kt([Fe.common,Fe.specularmap,Fe.envmap,Fe.aomap,Fe.lightmap,Fe.emissivemap,Fe.bumpmap,Fe.normalmap,Fe.displacementmap,Fe.fog,Fe.lights,{emissive:{value:new Ye(0)},specular:{value:new Ye(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:Qe.meshphong_vert,fragmentShader:Qe.meshphong_frag},standard:{uniforms:Kt([Fe.common,Fe.envmap,Fe.aomap,Fe.lightmap,Fe.emissivemap,Fe.bumpmap,Fe.normalmap,Fe.displacementmap,Fe.roughnessmap,Fe.metalnessmap,Fe.fog,Fe.lights,{emissive:{value:new Ye(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Qe.meshphysical_vert,fragmentShader:Qe.meshphysical_frag},toon:{uniforms:Kt([Fe.common,Fe.aomap,Fe.lightmap,Fe.emissivemap,Fe.bumpmap,Fe.normalmap,Fe.displacementmap,Fe.gradientmap,Fe.fog,Fe.lights,{emissive:{value:new Ye(0)}}]),vertexShader:Qe.meshtoon_vert,fragmentShader:Qe.meshtoon_frag},matcap:{uniforms:Kt([Fe.common,Fe.bumpmap,Fe.normalmap,Fe.displacementmap,Fe.fog,{matcap:{value:null}}]),vertexShader:Qe.meshmatcap_vert,fragmentShader:Qe.meshmatcap_frag},points:{uniforms:Kt([Fe.points,Fe.fog]),vertexShader:Qe.points_vert,fragmentShader:Qe.points_frag},dashed:{uniforms:Kt([Fe.common,Fe.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Qe.linedashed_vert,fragmentShader:Qe.linedashed_frag},depth:{uniforms:Kt([Fe.common,Fe.displacementmap]),vertexShader:Qe.depth_vert,fragmentShader:Qe.depth_frag},normal:{uniforms:Kt([Fe.common,Fe.bumpmap,Fe.normalmap,Fe.displacementmap,{opacity:{value:1}}]),vertexShader:Qe.meshnormal_vert,fragmentShader:Qe.meshnormal_frag},sprite:{uniforms:Kt([Fe.sprite,Fe.fog]),vertexShader:Qe.sprite_vert,fragmentShader:Qe.sprite_frag},background:{uniforms:{uvTransform:{value:new Xe},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Qe.background_vert,fragmentShader:Qe.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Xe}},vertexShader:Qe.backgroundCube_vert,fragmentShader:Qe.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Qe.cube_vert,fragmentShader:Qe.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Qe.equirect_vert,fragmentShader:Qe.equirect_frag},distance:{uniforms:Kt([Fe.common,Fe.displacementmap,{referencePosition:{value:new H},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Qe.distance_vert,fragmentShader:Qe.distance_frag},shadow:{uniforms:Kt([Fe.lights,Fe.fog,{color:{value:new Ye(0)},opacity:{value:1}}]),vertexShader:Qe.shadow_vert,fragmentShader:Qe.shadow_frag}};Fn.physical={uniforms:Kt([Fn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Xe},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Xe},clearcoatNormalScale:{value:new Ke(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Xe},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new Xe},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Xe},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Xe},sheen:{value:0},sheenColor:{value:new Ye(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Xe},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Xe},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Xe},transmissionSamplerSize:{value:new Ke},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Xe},attenuationDistance:{value:0},attenuationColor:{value:new Ye(0)},specularColor:{value:new Ye(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Xe},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Xe},anisotropyVector:{value:new Ke},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Xe}}]),vertexShader:Qe.meshphysical_vert,fragmentShader:Qe.meshphysical_frag};const Mr={r:0,b:0,g:0},kf=new vt,Lc=new Xe;Lc.set(-1,0,0,0,1,0,0,0,1);function If(i,e,t,n,s,r){const a=new Ye(0);let o=s===!0?0:1,x,c,l=null,d=0,u=null;function p(_){let b=_.isScene===!0?_.background:null;if(b&&b.isTexture){const C=_.backgroundBlurriness>0;b=e.get(b,C)}return b}function E(_){let b=!1;const C=p(_);C===null?f(a,o):C&&C.isColor&&(f(C,1),b=!0);const D=i.xr.getEnvironmentBlendMode();D==="additive"?t.buffers.color.setClear(0,0,0,1,r):D==="alpha-blend"&&t.buffers.color.setClear(0,0,0,0,r),(i.autoClear||b)&&(t.buffers.depth.setTest(!0),t.buffers.depth.setMask(!0),t.buffers.color.setMask(!0),i.clear(i.autoClearColor,i.autoClearDepth,i.autoClearStencil))}function A(_,b){const C=p(b);C&&C.isCubeTexture?(c===void 0&&(c=new $e(new qn(1,1,1),new Ti({name:"BackgroundCubeMaterial",uniforms:ds(Fn.backgroundCube.uniforms),vertexShader:Fn.backgroundCube.vertexShader,fragmentShader:Fn.backgroundCube.fragmentShader,side:jt,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),c.geometry.deleteAttribute("uv"),c.onBeforeRender=function(D,v,h){this.matrixWorld.copyPosition(h.matrixWorld)},Object.defineProperty(c.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),n.update(c)),c.material.uniforms.envMap.value=C,c.material.uniforms.backgroundBlurriness.value=b.backgroundBlurriness,c.material.uniforms.backgroundIntensity.value=b.backgroundIntensity,c.material.uniforms.backgroundRotation.value.setFromMatrix4(kf.makeRotationFromEuler(b.backgroundRotation)).transpose(),C.isRenderTargetTexture===!1&&c.material.uniforms.backgroundRotation.value.premultiply(Lc),c.material.toneMapped=st.getTransfer(C.colorSpace)!==ht,(l!==C||d!==C.version||u!==i.toneMapping)&&(c.material.needsUpdate=!0,l=C,d=C.version,u=i.toneMapping),c.layers.enableAll(),_.unshift(c,c.geometry,c.material,0,0,null)):C&&C.isTexture&&(x===void 0&&(x=new $e(new ls(2,2),new Ti({name:"BackgroundMaterial",uniforms:ds(Fn.background.uniforms),vertexShader:Fn.background.vertexShader,fragmentShader:Fn.background.fragmentShader,side:bi,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),x.geometry.deleteAttribute("normal"),Object.defineProperty(x.material,"map",{get:function(){return this.uniforms.t2D.value}}),n.update(x)),x.material.uniforms.t2D.value=C,x.material.uniforms.backgroundIntensity.value=b.backgroundIntensity,x.material.toneMapped=st.getTransfer(C.colorSpace)!==ht,C.matrixAutoUpdate===!0&&C.updateMatrix(),x.material.uniforms.uvTransform.value.copy(C.matrix),(l!==C||d!==C.version||u!==i.toneMapping)&&(x.material.needsUpdate=!0,l=C,d=C.version,u=i.toneMapping),x.layers.enableAll(),_.unshift(x,x.geometry,x.material,0,0,null))}function f(_,b){_.getRGB(Mr,yc(i)),t.buffers.color.setClear(Mr.r,Mr.g,Mr.b,b,r)}function m(){c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),x!==void 0&&(x.geometry.dispose(),x.material.dispose(),x=void 0)}return{getClearColor:function(){return a},setClearColor:function(_,b=1){a.set(_),o=b,f(a,o)},getClearAlpha:function(){return o},setClearAlpha:function(_){o=_,f(a,o)},render:E,addToRenderList:A,dispose:m}}function Nf(i,e){const t=i.getParameter(i.MAX_VERTEX_ATTRIBS),n={},s=u(null);let r=s,a=!1;function o(y,w,R,T,I){let z=!1;const L=d(y,T,R,w);r!==L&&(r=L,c(r.object)),z=p(y,T,R,I),z&&E(y,T,R,I),I!==null&&e.update(I,i.ELEMENT_ARRAY_BUFFER),(z||a)&&(a=!1,C(y,w,R,T),I!==null&&i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,e.get(I).buffer))}function x(){return i.createVertexArray()}function c(y){return i.bindVertexArray(y)}function l(y){return i.deleteVertexArray(y)}function d(y,w,R,T){const I=T.wireframe===!0;let z=n[w.id];z===void 0&&(z={},n[w.id]=z);const L=y.isInstancedMesh===!0?y.id:0;let J=z[L];J===void 0&&(J={},z[L]=J);let $=J[R.id];$===void 0&&($={},J[R.id]=$);let W=$[I];return W===void 0&&(W=u(x()),$[I]=W),W}function u(y){const w=[],R=[],T=[];for(let I=0;I<t;I++)w[I]=0,R[I]=0,T[I]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:w,enabledAttributes:R,attributeDivisors:T,object:y,attributes:{},index:null}}function p(y,w,R,T){const I=r.attributes,z=w.attributes;let L=0;const J=R.getAttributes();for(const $ in J)if(J[$].location>=0){const V=I[$];let re=z[$];if(re===void 0&&($==="instanceMatrix"&&y.instanceMatrix&&(re=y.instanceMatrix),$==="instanceColor"&&y.instanceColor&&(re=y.instanceColor)),V===void 0||V.attribute!==re||re&&V.data!==re.data)return!0;L++}return r.attributesNum!==L||r.index!==T}function E(y,w,R,T){const I={},z=w.attributes;let L=0;const J=R.getAttributes();for(const $ in J)if(J[$].location>=0){let V=z[$];V===void 0&&($==="instanceMatrix"&&y.instanceMatrix&&(V=y.instanceMatrix),$==="instanceColor"&&y.instanceColor&&(V=y.instanceColor));const re={};re.attribute=V,V&&V.data&&(re.data=V.data),I[$]=re,L++}r.attributes=I,r.attributesNum=L,r.index=T}function A(){const y=r.newAttributes;for(let w=0,R=y.length;w<R;w++)y[w]=0}function f(y){m(y,0)}function m(y,w){const R=r.newAttributes,T=r.enabledAttributes,I=r.attributeDivisors;R[y]=1,T[y]===0&&(i.enableVertexAttribArray(y),T[y]=1),I[y]!==w&&(i.vertexAttribDivisor(y,w),I[y]=w)}function _(){const y=r.newAttributes,w=r.enabledAttributes;for(let R=0,T=w.length;R<T;R++)w[R]!==y[R]&&(i.disableVertexAttribArray(R),w[R]=0)}function b(y,w,R,T,I,z,L){L===!0?i.vertexAttribIPointer(y,w,R,I,z):i.vertexAttribPointer(y,w,R,T,I,z)}function C(y,w,R,T){A();const I=T.attributes,z=R.getAttributes(),L=w.defaultAttributeValues;for(const J in z){const $=z[J];if($.location>=0){let W=I[J];if(W===void 0&&(J==="instanceMatrix"&&y.instanceMatrix&&(W=y.instanceMatrix),J==="instanceColor"&&y.instanceColor&&(W=y.instanceColor)),W!==void 0){const V=W.normalized,re=W.itemSize,ue=e.get(W);if(ue===void 0)continue;const G=ue.buffer,ae=ue.type,xe=ue.bytesPerElement,pe=ae===i.INT||ae===i.UNSIGNED_INT||W.gpuType===$o;if(W.isInterleavedBufferAttribute){const he=W.data,Se=he.isInterleavedBuffer===!0?he.stride:he.itemSize,_t=W.offset;if(he.isInstancedInterleavedBuffer||he.isInstancedBufferAttribute){for(let ke=0;ke<$.locationSize;ke++)m($.location+ke,he.meshPerAttribute);y.isInstancedMesh!==!0&&T._maxInstanceCount===void 0&&(T._maxInstanceCount=he.meshPerAttribute*he.count)}else for(let ke=0;ke<$.locationSize;ke++)f($.location+ke);i.bindBuffer(i.ARRAY_BUFFER,G);for(let ke=0;ke<$.locationSize;ke++)b($.location+ke,re/$.locationSize,ae,V,Se*xe,(_t+re/$.locationSize*ke)*xe,pe)}else{if(W.isInstancedBufferAttribute){for(let he=0;he<$.locationSize;he++)m($.location+he,W.meshPerAttribute);y.isInstancedMesh!==!0&&T._maxInstanceCount===void 0&&(T._maxInstanceCount=W.meshPerAttribute*W.count)}else for(let he=0;he<$.locationSize;he++)f($.location+he);i.bindBuffer(i.ARRAY_BUFFER,G);for(let he=0;he<$.locationSize;he++)b($.location+he,re/$.locationSize,ae,V,re*xe,re/$.locationSize*he*xe,pe)}}else if(L!==void 0){const V=L[J];if(V!==void 0)switch(V.length){case 2:i.vertexAttrib2fv($.location,V);break;case 3:i.vertexAttrib3fv($.location,V);break;case 4:i.vertexAttrib4fv($.location,V);break;default:i.vertexAttrib1fv($.location,V)}}}}_()}function D(){B();for(const y in n){const w=n[y];for(const R in w){const T=w[R];for(const I in T){const z=T[I];for(const L in z)l(z[L].object),delete z[L];delete T[I]}}delete n[y]}}function v(y){if(n[y.id]===void 0)return;const w=n[y.id];for(const R in w){const T=w[R];for(const I in T){const z=T[I];for(const L in z)l(z[L].object),delete z[L];delete T[I]}}delete n[y.id]}function h(y){for(const w in n){const R=n[w];for(const T in R){const I=R[T];if(I[y.id]===void 0)continue;const z=I[y.id];for(const L in z)l(z[L].object),delete z[L];delete I[y.id]}}}function g(y){for(const w in n){const R=n[w],T=y.isInstancedMesh===!0?y.id:0,I=R[T];if(I!==void 0){for(const z in I){const L=I[z];for(const J in L)l(L[J].object),delete L[J];delete I[z]}delete R[T],Object.keys(R).length===0&&delete n[w]}}}function B(){M(),a=!0,r!==s&&(r=s,c(r.object))}function M(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:o,reset:B,resetDefaultState:M,dispose:D,releaseStatesOfGeometry:v,releaseStatesOfObject:g,releaseStatesOfProgram:h,initAttributes:A,enableAttribute:f,disableUnusedAttributes:_}}function Uf(i,e,t){let n;function s(x){n=x}function r(x,c){i.drawArrays(n,x,c),t.update(c,n,1)}function a(x,c,l){l!==0&&(i.drawArraysInstanced(n,x,c,l),t.update(c,n,l))}function o(x,c,l){if(l===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,x,0,c,0,l);let u=0;for(let p=0;p<l;p++)u+=c[p];t.update(u,n,1)}this.setMode=s,this.render=r,this.renderInstances=a,this.renderMultiDraw=o}function Of(i,e,t,n){let s;function r(){if(s!==void 0)return s;if(e.has("EXT_texture_filter_anisotropic")===!0){const h=e.get("EXT_texture_filter_anisotropic");s=i.getParameter(h.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function a(h){return!(h!==bn&&n.convert(h)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT))}function o(h){const g=h===Rn&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(h!==xn&&h!==Sn&&!g&&n.convert(h)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE))}function x(h){if(h==="highp"){if(i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.HIGH_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.HIGH_FLOAT).precision>0)return"highp";h="mediump"}return h==="mediump"&&i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.MEDIUM_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=t.precision!==void 0?t.precision:"highp";const l=x(c);l!==c&&(Ve("WebGLRenderer:",c,"not supported, using",l,"instead."),c=l);const d=t.reversedDepthBuffer===!0&&e.has("EXT_clip_control"),u=t.logarithmicDepthBuffer===!0&&d===!1;t.reversedDepthBuffer===!0&&d===!1&&Ve("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."),t.logarithmicDepthBuffer===!0&&d===!0&&Ve("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");const p=i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS),E=i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS),A=i.getParameter(i.MAX_TEXTURE_SIZE),f=i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE),m=i.getParameter(i.MAX_VERTEX_ATTRIBS),_=i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS),b=i.getParameter(i.MAX_VARYING_VECTORS),C=i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS),D=i.getParameter(i.MAX_SAMPLES),v=i.getParameter(i.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:x,textureFormatReadable:a,textureTypeReadable:o,precision:c,logarithmicDepthBuffer:u,reversedDepthBuffer:d,maxTextures:p,maxVertexTextures:E,maxTextureSize:A,maxCubemapSize:f,maxAttributes:m,maxVertexUniforms:_,maxVaryings:b,maxFragmentUniforms:C,maxSamples:D,samples:v}}function zf(i){const e=this;let t=null,n=0,s=!1,r=!1;const a=new ai,o=new Xe,x={value:null,needsUpdate:!1};this.uniform=x,this.numPlanes=0,this.numIntersection=0,this.init=function(d,u){const p=d.length!==0||u||n!==0||s;return s=u,n=d.length,p},this.beginShadows=function(){r=!0,l(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(d,u){t=l(d,u,0)},this.setState=function(d,u,p){const E=d.clippingPlanes,A=d.clipIntersection,f=d.clipShadows,m=i.get(d);if(!s||E===null||E.length===0||r&&!f)r?l(null):c();else{const _=r?0:n,b=_*4;let C=m.clippingState||null;x.value=C,C=l(E,u,b,p);for(let D=0;D!==b;++D)C[D]=t[D];m.clippingState=C,this.numIntersection=A?this.numPlanes:0,this.numPlanes+=_}};function c(){x.value!==t&&(x.value=t,x.needsUpdate=n>0),e.numPlanes=n,e.numIntersection=0}function l(d,u,p,E){const A=d!==null?d.length:0;let f=null;if(A!==0){if(f=x.value,E!==!0||f===null){const m=p+A*4,_=u.matrixWorldInverse;o.getNormalMatrix(_),(f===null||f.length<m)&&(f=new Float32Array(m));for(let b=0,C=p;b!==A;++b,C+=4)a.copy(d[b]).applyMatrix4(_,o),a.normal.toArray(f,C),f[C+3]=a.constant}x.value=f,x.needsUpdate=!0}return e.numPlanes=A,e.numIntersection=0,f}}class r0 extends Tn{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;const n={width:e,height:e,depth:1},s=[n,n,n,n,n,n];this.texture=new Dc(s),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;const n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},s=new qn(5,5,5),r=new Ti({name:"CubemapFromEquirect",uniforms:ds(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:jt,blending:ts});r.uniforms.tEquirect.value=t;const a=new $e(s,r),o=t.minFilter;return t.minFilter===ci&&(t.minFilter=sn),new ko(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,s=!0){const r=e.getRenderTarget();for(let a=0;a<6;a++)e.setRenderTarget(this,a),e.clear(t,n,s);e.setRenderTarget(r)}}const xx=256,Gf=3,Hf=20,kc=256,Ic=16,Vf=3,Wf=new H,$f=new Ye;class $r{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new ko(1,10,null),this._boxMesh=new $e(new qn(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,s=100,r={}){const{size:a=256,position:o=Wf}=r,x=this._renderer;this._setSize(a);const c=this._allocateTarget(),l=this._getSourceTarget(!0);t>0&&(l.texture.mipmapsAutoUpdate=!1);const d=x.autoClear,u=x.autoClearColor,p=x.autoClearDepth,E=x.autoClearStencil,A=e.background;x.autoClear=!0,x.autoClearColor=!0,x.autoClearDepth=!0,x.autoClearStencil=!0,A===null&&(e.background=x.getClearColor($f));const f=new ko(n,s,l);return f.position.copy(o),f.update(x,e),x.autoClear=d,x.autoClearColor=u,x.autoClearDepth=p,x.autoClearStencil=E,e.background=A,t>0&&(l.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=dx(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=lx(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(xx,hd(e))}_fromTexture(e,t){e.mapping===os||e.mapping===Vs?this._setSize(e.image.length===0?xx:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);const n=t||this._allocateTarget();return this._textureToCubemap(e),this._applyPMREM(n),n}_allocateTarget(){const e=this._cubeSize,t=cx(e,!1,!1),n=Math.log2(e)-Gf;for(let s=0;s<=n;s++)t.texture.mipmaps.push({width:e>>s,height:e>>s});return t.texture.name="PMREM",t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){const t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=cx(t,!0,e)),this._sourceTarget}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(e,t,n){const s=this._boxMesh,r=this._cubeCamera;s.material=n,r.renderTarget=e,r.activeMipmapLevel=t;const a=e.width>>t;e.viewport.set(0,0,a,a),r.update(this._renderer,s),e.viewport.set(0,0,e.width,e.height)}_textureToCubemap(e){let t;e.mapping===os||e.mapping===Vs?(this._cubemapMaterial===null&&(this._cubemapMaterial=dx()),t=this._cubemapMaterial,t.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=lx()),t=this._equirectMaterial),t.uniforms.envMap.value=e,this._renderCube(this._getSourceTarget(),0,t)}_applyPMREM(e){this._ggxMaterial===null&&(this._ggxMaterial=Xf(),this._integrationMaterial=qf());const t=this._cubeSize,n=e.texture.mipmaps.length-1,s=this._ggxMaterial.uniforms;s.envMap.value=this._sourceTarget.texture;const r=this._integrationMaterial.uniforms;r.envMap.value=this._sourceTarget.texture,r.sourceLod.value=Math.log2(t/Ic);for(let a=0;a<=n;a++){const o=$r.lodToRoughness(a,n);if(a>n-Vf)r.roughness.value=o,this._renderCube(e,a,this._integrationMaterial);else{const x=o>0?Math.log2(t)+.5*Math.log2(6/(kc*Math.pow(o,4)))+.5:0;s.roughness.value=o,s.lodBias.value=x,this._renderCube(e,a,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=Yf());const n=this._blurMaterial,s=n.uniforms,r=this._sourceTarget;s.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,s.envMap.value=r.texture,this._renderCube(e,0,n),s.envMap.value=e.texture,this._renderCube(r,0,n)}}function cx(i,e,t){return new r0(i,{minFilter:ci,generateMipmaps:e,type:Rn,colorSpace:zr,depthBuffer:t})}function js(i,e,t){return new Ti({name:i,uniforms:e,vertexShader:Qe.cube_vert,fragmentShader:t,side:jt,blending:ts,depthTest:!1,depthWrite:!1})}function Xf(){return js("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${kc}u

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float lodBias;

		#include <common>

		// Van der Corput radical inverse
		float radicalInverse_VdC( uint bits ) {

			bits = ( bits << 16u ) | ( bits >> 16u );
			bits = ( ( bits & 0x55555555u ) << 1u ) | ( ( bits & 0xAAAAAAAAu ) >> 1u );
			bits = ( ( bits & 0x33333333u ) << 2u ) | ( ( bits & 0xCCCCCCCCu ) >> 2u );
			bits = ( ( bits & 0x0F0F0F0Fu ) << 4u ) | ( ( bits & 0xF0F0F0F0u ) >> 4u );
			bits = ( ( bits & 0x00FF00FFu ) << 8u ) | ( ( bits & 0xFF00FF00u ) >> 8u );
			return float( bits ) * 2.3283064365386963e-10; // / 0x100000000

		}

		// Hammersley sequence
		vec2 hammersley( uint i, uint N ) {

			return vec2( float( i ) / float( N ), radicalInverse_VdC( i ) );

		}

		void main() {

			vec3 N = normalize( vWorldDirection );

			// For very low roughness, just sample the environment directly
			if ( roughness < 0.001 ) {

				gl_FragColor = vec4( textureLod( envMap, N, 0.0 ).rgb, 1.0 );
				return;

			}

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			// Tangent space basis for VNDF sampling
			vec3 up = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, N ) );
			vec3 bitangent = cross( N, tangent );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			for ( uint i = 0u; i < GGX_SAMPLES; i ++ ) {

				vec2 Xi = hammersley( i, GGX_SAMPLES );

				// With V = N, sample the reflected direction directly.
				float invQ = 1.0 / ( 1.0 - Xi.x + alpha2 * Xi.x );
				float NdotL = ( 1.0 - Xi.x - alpha2 * Xi.x ) * invQ;

				if ( NdotL > 0.0 ) {

					float phi = 2.0 * PI * Xi.y;
					float sinTheta = 2.0 * alpha * sqrt( Xi.x * ( 1.0 - Xi.x ) ) * invQ;
					vec3 L = N * NdotL + ( tangent * cos( phi ) + bitangent * sin( phi ) ) * sinTheta;

					// Match the source mip to the sample's solid angle. The terms
					// independent of the sample are precomputed in lodBias.
					float d = alpha2 * invQ;
					float lod = max( log2( d ) + lodBias, 0.0 );

					// Weight by NdotL for the split-sum approximation
					prefilteredColor += textureLod( envMap, L, lod ).rgb * NdotL;
					totalWeight += NdotL;

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function qf(){return js("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:Ic}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float sourceLod;
		uniform int sourceSize;

		void main() {

			vec3 N = normalize( vWorldDirection );

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			float texelSize = 2.0 / float( sourceSize );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			// Pair opposite texels: only the one in N's hemisphere contributes.
			for ( int face = 0; face < 3; face ++ ) {

				for ( int y = 0; y < sourceSize; y ++ ) {

					for ( int x = 0; x < sourceSize; x ++ ) {

						vec2 uv = ( vec2( x, y ) + 0.5 ) * texelSize - 1.0;
						vec3 texelDirection = face == 0 ? vec3( 1.0, uv ) : ( face == 1 ? vec3( uv.x, 1.0, uv.y ) : vec3( uv, 1.0 ) );

						float invDistance = inversesqrt( 1.0 + dot( uv, uv ) );
						float NdotL = dot( N, texelDirection );
						texelDirection *= NdotL < 0.0 ? - 1.0 : 1.0;
						NdotL = abs( NdotL ) * invDistance;

						// With V = N, NdotH squared is ( 1 + NdotL ) / 2. Common factors
						// in the GGX distribution and texel solid angle cancel when normalized.
						float d = 1.0 + alpha2 + ( alpha2 - 1.0 ) * NdotL;
						float weight = NdotL * invDistance * invDistance * invDistance / ( d * d );

						prefilteredColor += textureLod( envMap, texelDirection, sourceLod ).rgb * weight;
						totalWeight += weight;

					}

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function Yf(){return js("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${Hf}
		#define GOLDEN_ANGLE 2.39996322973

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float sigma;

		#include <common>

		void main() {

			vec3 outputDirection = normalize( vWorldDirection );

			vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, outputDirection ) );
			vec3 bitangent = cross( outputDirection, tangent );

			// Truncate the kernel at three standard deviations or at the antipode.
			float thetaMax = min( 3.0 * sigma, PI );
			float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

			vec3 accumColor = vec3( 0.0 );
			float accumWeight = 0.0;

			for ( int i = 0; i < SAMPLES; i ++ ) {

				// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
				float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
				float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
				float phi = float( i ) * GOLDEN_ANGLE;

				vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
				vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

				// Correct the planar sample density to solid angle.
				float weight = sin( theta ) / theta;

				accumColor += weight * textureLod( envMap, sampleDirection, 0.0 ).rgb;
				accumWeight += weight;

			}

			gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

		}
	`)}function lx(){return js("PMREMEquirectangularToCubemap",{envMap:{value:null}},`

		varying vec3 vWorldDirection;

		uniform sampler2D envMap;

		#include <common>

		void main() {

			// Average four subpixel samples to preserve small, bright features.
			vec3 direction = normalize( vWorldDirection );
			vec3 dx = dFdx( direction ) * 0.25;
			vec3 dy = dFdy( direction ) * 0.25;

			vec3 color = textureLod( envMap, equirectUv( normalize( direction - dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction - dx + dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx + dy ) ), 0.0 ).rgb;
			gl_FragColor = vec4( color * 0.25, 1.0 );

		}
	`)}function dx(){return js("PMREMCubemapToCubemap",{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function Kf(i){let e=new WeakMap,t=new WeakMap,n=null;function s(u,p=!1){return u==null?null:p?a(u):r(u)}function r(u){if(u&&u.isTexture){const p=u.mapping;if(p===la||p===da)if(e.has(u)){const E=e.get(u).texture;return o(E,u.mapping)}else{const E=u.image;if(E&&E.height>0){const A=new r0(E.height);return A.fromEquirectangularTexture(i,u),e.set(u,A),u.addEventListener("dispose",c),o(A.texture,u.mapping)}else return null}}return u}function a(u){if(u&&u.isTexture&&u.isPMREMTexture!==!0){const p=u.mapping,E=p===la||p===da,A=p===os||p===Vs;if(E||A){let f=t.get(u);const m=f!==void 0?f.texture.pmremVersion:0;if(u.isRenderTargetTexture&&u.pmremVersion!==m)return n===null&&(n=new $r(i)),f=E?n.fromEquirectangular(u,f):n.fromCubemap(u,f),f.texture.pmremVersion=u.pmremVersion,t.set(u,f),f.texture;if(f!==void 0)return f.texture;{const _=u.image;return E&&_&&_.height>0||A&&_&&x(_)?(n===null&&(n=new $r(i)),f=E?n.fromEquirectangular(u):n.fromCubemap(u),f.texture.pmremVersion=u.pmremVersion,t.set(u,f),u.addEventListener("dispose",l),f.texture):null}}}return u}function o(u,p){return p===la?u.mapping=os:p===da&&(u.mapping=Vs),u}function x(u){let p=0;const E=6;for(let A=0;A<E;A++)u[A]!==void 0&&p++;return p===E}function c(u){const p=u.target;p.removeEventListener("dispose",c);const E=e.get(p);E!==void 0&&(e.delete(p),E.dispose())}function l(u){const p=u.target;p.removeEventListener("dispose",l);const E=t.get(p);E!==void 0&&(t.delete(p),E.dispose())}function d(){e=new WeakMap,t=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:s,dispose:d}}function Jf(i){const e={};function t(n){if(e[n]!==void 0)return e[n];const s=i.getExtension(n);return e[n]=s,s}return{has:function(n){return t(n)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(n){const s=t(n);return s===null&&ns("WebGLRenderer: "+n+" extension not supported."),s}}}function Zf(i,e,t,n){const s={},r=new WeakMap,a=new FinalizationRegistry(E=>delete s[E]);function o(E){x(E.target)}function x(E){E.index!==null&&e.remove(E.index);for(const f in E.attributes)e.remove(E.attributes[f]);E.removeEventListener("dispose",o),delete s[E.id],a.unregister(E);const A=r.get(E);A&&(e.remove(A),r.delete(E)),n.releaseStatesOfGeometry(E),E.isInstancedBufferGeometry===!0&&delete E._maxInstanceCount,t.memory.geometries--}function c(E,A){return s[A.id]!==void 0||(A.addEventListener("dispose",o),s[A.id]=new WeakRef(A),a.register(A,A.id,A),t.memory.geometries++),A}function l(E){const A=E.attributes;for(const f in A)e.update(A[f],i.ARRAY_BUFFER)}function d(E){const A=E.index,f=E.attributes.position;let m=0;if(f===void 0)return;const _=A!==null?A.array.length:f.array.length/3-1,b=f.count>=65535?_c:Cc,C=new b(Math.ceil(_/3)*6,1),D=C.array;if(A!==null){const h=A.array;m=A.version;for(let g=0,B=0;g<_;g+=3){const M=h[g+0],y=h[g+1],w=h[g+2];D[B++]=M,D[B++]=y,D[B++]=y,D[B++]=w,D[B++]=w,D[B++]=M}}else{m=f.version;for(let h=0,g=0;h<_;h+=3){const B=h+0,M=h+1,y=h+2;D[g++]=B,D[g++]=M,D[g++]=M,D[g++]=y,D[g++]=y,D[g++]=B}}C.version=m;const v=r.get(E);v&&e.remove(v),r.set(E,C)}function u(E){const A=r.get(E);if(A){const f=E.index;f!==null&&A.version<f.version&&d(E)}else d(E);return r.get(E)}function p(){for(const E in s){const A=s[E].deref();A!==void 0&&x(A)}}return{get:c,update:l,getWireframeAttribute:u,dispose:p}}function Qf(i,e,t){let n;function s(d){n=d}let r,a;function o(d){r=d.type,a=d.bytesPerElement}function x(d,u){i.drawElements(n,u,r,d*a),t.update(u,n,1)}function c(d,u,p){p!==0&&(i.drawElementsInstanced(n,u,r,d*a,p),t.update(u,n,p))}function l(d,u,p){if(p===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,u,0,r,d,0,p);let A=0;for(let f=0;f<p;f++)A+=u[f];t.update(A,n,1)}this.setMode=s,this.setIndex=o,this.render=x,this.renderInstances=c,this.renderMultiDraw=l}function jf(i){const e={geometries:0,textures:0},t={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,a,o){switch(t.calls++,a){case i.TRIANGLES:t.triangles+=o*(r/3);break;case i.LINES:t.lines+=o*(r/2);break;case i.LINE_STRIP:t.lines+=o*(r-1);break;case i.LINE_LOOP:t.lines+=o*r;break;case i.POINTS:t.points+=o*r;break;default:lt("WebGLInfo: Unknown draw mode:",a);break}}function s(){t.calls=0,t.triangles=0,t.points=0,t.lines=0}return{memory:e,render:t,programs:null,autoReset:!0,reset:s,update:n}}function ep(i,e,t){const n=new WeakMap,s=new Dt;function r(a,o,x){const c=a.morphTargetInfluences,l=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,d=l!==void 0?l.length:0;let u=n.get(o);if(u===void 0||u.count!==d){let M=function(){g.dispose(),n.delete(o),o.removeEventListener("dispose",M)};var p=M;u!==void 0&&u.texture.dispose();const E=o.morphAttributes.position!==void 0,A=o.morphAttributes.normal!==void 0,f=o.morphAttributes.color!==void 0,m=o.morphAttributes.position||[],_=o.morphAttributes.normal||[],b=o.morphAttributes.color||[];let C=0;E===!0&&(C=1),A===!0&&(C=2),f===!0&&(C=3);let D=o.attributes.position.count*C,v=1;D>e.maxTextureSize&&(v=Math.ceil(D/e.maxTextureSize),D=e.maxTextureSize);const h=new Float32Array(D*v*4*d),g=new Ec(h,D,v,d);g.type=Sn,g.needsUpdate=!0;const B=C*4;for(let y=0;y<d;y++){const w=m[y],R=_[y],T=b[y],I=D*v*4*y;for(let z=0;z<w.count;z++){const L=z*B;E===!0&&(s.fromBufferAttribute(w,z),h[I+L+0]=s.x,h[I+L+1]=s.y,h[I+L+2]=s.z,h[I+L+3]=0),A===!0&&(s.fromBufferAttribute(R,z),h[I+L+4]=s.x,h[I+L+5]=s.y,h[I+L+6]=s.z,h[I+L+7]=0),f===!0&&(s.fromBufferAttribute(T,z),h[I+L+8]=s.x,h[I+L+9]=s.y,h[I+L+10]=s.z,h[I+L+11]=T.itemSize===4?s.w:1)}}u={count:d,texture:g,size:new Ke(D,v)},n.set(o,u),o.addEventListener("dispose",M)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)x.getUniforms().setValue(i,"morphTexture",a.morphTexture,t);else{let E=0;for(let f=0;f<c.length;f++)E+=c[f];const A=o.morphTargetsRelative?1:1-E;x.getUniforms().setValue(i,"morphTargetBaseInfluence",A),x.getUniforms().setValue(i,"morphTargetInfluences",c)}x.getUniforms().setValue(i,"morphTargetsTexture",u.texture,t),x.getUniforms().setValue(i,"morphTargetsTextureSize",u.size)}return{update:r}}function tp(i,e,t,n,s){let r=new WeakMap;function a(c){const l=s.render.frame,d=c.geometry,u=e.get(c,d);if(r.get(u)!==l&&(e.update(u),r.set(u,l)),c.isInstancedMesh&&(c.hasEventListener("dispose",x)===!1&&c.addEventListener("dispose",x),r.get(c)!==l&&(t.update(c.instanceMatrix,i.ARRAY_BUFFER),c.instanceColor!==null&&t.update(c.instanceColor,i.ARRAY_BUFFER),r.set(c,l))),c.isSkinnedMesh){const p=c.skeleton;r.get(p)!==l&&(p.update(),r.set(p,l))}return u}function o(){r=new WeakMap}function x(c){const l=c.target;l.removeEventListener("dispose",x),n.releaseStatesOfObject(l),t.remove(l.instanceMatrix),l.instanceColor!==null&&t.remove(l.instanceColor)}return{update:a,dispose:o}}const np={[jx]:"LINEAR_TONE_MAPPING",[ec]:"REINHARD_TONE_MAPPING",[tc]:"CINEON_TONE_MAPPING",[Wo]:"ACES_FILMIC_TONE_MAPPING",[ic]:"AGX_TONE_MAPPING",[sc]:"NEUTRAL_TONE_MAPPING",[nc]:"CUSTOM_TONE_MAPPING"};function ip(i,e,t,n,s,r){const a=new Tn(e,t,{type:i,depthBuffer:s,stencilBuffer:r,samples:n?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1});let o=null,x=null,c=null;const l=new en;l.setAttribute("position",new gt([-1,3,0,-1,-1,0,3,-1,0],3)),l.setAttribute("uv",new gt([0,2,0,0,2,0],2));const d=new Vd({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),u=new $e(l,d),p=new Tc(-1,1,1,-1,0,1);let E=null,A=null,f=!1,m,_=null,b=[],C=!1;this.setSize=function(D,v){a.setSize(D,v),o!==null&&o.setSize(D,v),x!==null&&x.setSize(D,v);for(let h=0;h<b.length;h++){const g=b[h];g.setSize&&g.setSize(D,v)}},this.setEffects=function(D){b=D,C=b.length>0&&b[0].isRenderPass===!0;const v=a.width,h=a.height;b.length>0&&o===null&&(o=new Tn(v,h,{type:Rn,depthBuffer:!1,stencilBuffer:!1}),x=new Tn(v,h,{type:Rn,depthBuffer:!1,stencilBuffer:!1}));const g=s===!0&&b.some(B=>B.needsDepthTexture===!0);g!==(a.depthTexture!==null)&&(g===!0&&c===null&&(c=new cs(v,h),r===!0&&(c.format=li,c.type=xs)),a.dispose(),a.depthTexture=g?c:null,a.resolveDepthBuffer=g,a.storeMultisampledDepthBuffer=g);for(let B=0;B<b.length;B++){const M=b[B];M.setSize&&M.setSize(v,h),g&&M.needsDepthTexture===!0&&M.setDepthTexture&&M.setDepthTexture(c)}},this.begin=function(D,v){if(f||D.toneMapping===Wn&&b.length===0)return!1;if(_=v,v!==null){const h=v.width,g=v.height;(a.width!==h||a.height!==g)&&this.setSize(h,g)}return C===!1&&D.setRenderTarget(a),m=D.toneMapping,D.toneMapping=Wn,!0},this.hasRenderPass=function(){return C},this.end=function(D,v){D.toneMapping=m,f=!0;let h=a,g=o;for(let B=0;B<b.length;B++){const M=b[B];M.enabled!==!1&&(M.render(D,g,h,v),M.needsSwap!==!1&&(h=g,g=g===o?x:o))}if(E!==D.outputColorSpace||A!==D.toneMapping){E=D.outputColorSpace,A=D.toneMapping,d.defines={},st.getTransfer(E)===ht&&(d.defines.SRGB_TRANSFER="");const B=np[A];B&&(d.defines[B]=""),d.needsUpdate=!0}d.uniforms.tDiffuse.value=h.texture,D.setRenderTarget(_),D.render(u,p),_=null,f=!1},this.isCompositing=function(){return f},this.dispose=function(){a.dispose(),o!==null&&o.dispose(),x!==null&&x.dispose(),l.dispose(),d.dispose()}}const Nc=new qt,Uc=new cs(1,1),Oc=new Mc(1),zc=new Ec,Gc=new _d,Hc=new Dc,ux=[],hx=[],fx=new Float32Array(16),px=new Float32Array(9),mx=new Float32Array(4);function Es(i,e,t){const n=i[0];if(n<=0||n>0)return i;const s=e*t;let r=ux[s];if(r===void 0&&(r=new Float32Array(s),ux[s]=r),e!==0){n.toArray(r,0);for(let a=1,o=0;a!==e;++a)o+=t,i[a].toArray(r,o)}return r}function Rt(i,e){if(i.length!==e.length)return!1;for(let t=0,n=i.length;t<n;t++)if(i[t]!==e[t])return!1;return!0}function Lt(i,e){for(let t=0,n=e.length;t<n;t++)i[t]=e[t]}function ra(i,e){let t=hx[e];t===void 0&&(t=new Int32Array(e),hx[e]=t);for(let n=0;n!==e;++n)t[n]=i.allocateTextureUnit();return t}function sp(i,e){const t=this.cache;t[0]!==e&&(i.uniform1f(this.addr,e),t[0]=e)}function rp(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Rt(t,e))return;i.uniform2fv(this.addr,e),Lt(t,e)}}function ap(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)(t[0]!==e.r||t[1]!==e.g||t[2]!==e.b)&&(i.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if(Rt(t,e))return;i.uniform3fv(this.addr,e),Lt(t,e)}}function op(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Rt(t,e))return;i.uniform4fv(this.addr,e),Lt(t,e)}}function xp(i,e){const t=this.cache,n=e.elements;if(n===void 0){if(Rt(t,e))return;i.uniformMatrix2fv(this.addr,!1,e),Lt(t,e)}else{if(Rt(t,n))return;mx.set(n),i.uniformMatrix2fv(this.addr,!1,mx),Lt(t,n)}}function cp(i,e){const t=this.cache,n=e.elements;if(n===void 0){if(Rt(t,e))return;i.uniformMatrix3fv(this.addr,!1,e),Lt(t,e)}else{if(Rt(t,n))return;px.set(n),i.uniformMatrix3fv(this.addr,!1,px),Lt(t,n)}}function lp(i,e){const t=this.cache,n=e.elements;if(n===void 0){if(Rt(t,e))return;i.uniformMatrix4fv(this.addr,!1,e),Lt(t,e)}else{if(Rt(t,n))return;fx.set(n),i.uniformMatrix4fv(this.addr,!1,fx),Lt(t,n)}}function dp(i,e){const t=this.cache;t[0]!==e&&(i.uniform1i(this.addr,e),t[0]=e)}function up(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Rt(t,e))return;i.uniform2iv(this.addr,e),Lt(t,e)}}function hp(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Rt(t,e))return;i.uniform3iv(this.addr,e),Lt(t,e)}}function fp(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Rt(t,e))return;i.uniform4iv(this.addr,e),Lt(t,e)}}function pp(i,e){const t=this.cache;t[0]!==e&&(i.uniform1ui(this.addr,e),t[0]=e)}function mp(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Rt(t,e))return;i.uniform2uiv(this.addr,e),Lt(t,e)}}function Ep(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Rt(t,e))return;i.uniform3uiv(this.addr,e),Lt(t,e)}}function gp(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Rt(t,e))return;i.uniform4uiv(this.addr,e),Lt(t,e)}}function aa(i){return i.version===0&&(i.compareFunction=pc,i.needsUpdate=!0),i}function Ap(i,e,t){const n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_2D_SHADOW?r=aa(Uc):r=Nc,t.setTexture2D(e||r,s)}function Cp(i,e,t){const n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),t.setTexture3D(e||Gc,s)}function _p(i,e,t){const n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_CUBE_SHADOW?r=aa(Oc):r=Hc,t.setTextureCube(e||r,s)}function vp(i,e,t){const n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),t.setTexture2DArray(e||zc,s)}function Bp(i){switch(i){case 5126:return sp;case 35664:return rp;case 35665:return ap;case 35666:return op;case 35674:return xp;case 35675:return cp;case 35676:return lp;case 5124:case 35670:return dp;case 35667:case 35671:return up;case 35668:case 35672:return hp;case 35669:case 35673:return fp;case 5125:return pp;case 36294:return mp;case 36295:return Ep;case 36296:return gp;case 35678:case 36198:case 36298:case 36306:case 35682:return Ap;case 35679:case 36299:case 36307:return Cp;case 35680:case 36300:case 36308:case 36293:return _p;case 36289:case 36303:case 36311:case 36292:return vp}}function Dp(i,e){i.uniform1fv(this.addr,e)}function Mp(i,e){const t=Es(e,this.size,2);i.uniform2fv(this.addr,t)}function Fp(i,e){const t=Es(e,this.size,3);i.uniform3fv(this.addr,t)}function yp(i,e){const t=Es(e,this.size,4);i.uniform4fv(this.addr,t)}function Sp(i,e){const t=Es(e,this.size,4);i.uniformMatrix2fv(this.addr,!1,t)}function bp(i,e){const t=Es(e,this.size,9);i.uniformMatrix3fv(this.addr,!1,t)}function wp(i,e){const t=Es(e,this.size,16);i.uniformMatrix4fv(this.addr,!1,t)}function Tp(i,e){i.uniform1iv(this.addr,e)}function Pp(i,e){i.uniform2iv(this.addr,e)}function Rp(i,e){i.uniform3iv(this.addr,e)}function Lp(i,e){i.uniform4iv(this.addr,e)}function kp(i,e){i.uniform1uiv(this.addr,e)}function Ip(i,e){i.uniform2uiv(this.addr,e)}function Np(i,e){i.uniform3uiv(this.addr,e)}function Up(i,e){i.uniform4uiv(this.addr,e)}function Op(i,e,t){const n=this.cache,s=e.length,r=ra(t,s);Rt(n,r)||(i.uniform1iv(this.addr,r),Lt(n,r));let a;this.type===i.SAMPLER_2D_SHADOW?a=aa(Uc):a=Nc;for(let o=0;o!==s;++o)t.setTexture2D(e[o]||a,r[o])}function zp(i,e,t){const n=this.cache,s=e.length,r=ra(t,s);Rt(n,r)||(i.uniform1iv(this.addr,r),Lt(n,r));for(let a=0;a!==s;++a)t.setTexture3D(e[a]||Gc,r[a])}function Gp(i,e,t){const n=this.cache,s=e.length,r=ra(t,s);Rt(n,r)||(i.uniform1iv(this.addr,r),Lt(n,r));let a;this.type===i.SAMPLER_CUBE_SHADOW?a=aa(Oc):a=Hc;for(let o=0;o!==s;++o)t.setTextureCube(e[o]||a,r[o])}function Hp(i,e,t){const n=this.cache,s=e.length,r=ra(t,s);Rt(n,r)||(i.uniform1iv(this.addr,r),Lt(n,r));for(let a=0;a!==s;++a)t.setTexture2DArray(e[a]||zc,r[a])}function Vp(i){switch(i){case 5126:return Dp;case 35664:return Mp;case 35665:return Fp;case 35666:return yp;case 35674:return Sp;case 35675:return bp;case 35676:return wp;case 5124:case 35670:return Tp;case 35667:case 35671:return Pp;case 35668:case 35672:return Rp;case 35669:case 35673:return Lp;case 5125:return kp;case 36294:return Ip;case 36295:return Np;case 36296:return Up;case 35678:case 36198:case 36298:case 36306:case 35682:return Op;case 35679:case 36299:case 36307:return zp;case 35680:case 36300:case 36308:case 36293:return Gp;case 36289:case 36303:case 36311:case 36292:return Hp}}class Wp{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=Bp(t.type)}}class $p{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=Vp(t.type)}}class Xp{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){const s=this.seq;for(let r=0,a=s.length;r!==a;++r){const o=s[r];o.setValue(e,t[o.id],n)}}}const Na=/(\w+)(\])?(\[|\.)?/g;function Ex(i,e){i.seq.push(e),i.map[e.id]=e}function qp(i,e,t){const n=i.name,s=n.length;for(Na.lastIndex=0;;){const r=Na.exec(n),a=Na.lastIndex;let o=r[1];const x=r[2]==="]",c=r[3];if(x&&(o=o|0),c===void 0||c==="["&&a+2===s){Ex(t,c===void 0?new Wp(o,i,e):new $p(o,i,e));break}else{let d=t.map[o];d===void 0&&(d=new Xp(o),Ex(t,d)),t=d}}}class Rr{constructor(e,t){this.seq=[],this.map={};const n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let a=0;a<n;++a){const o=e.getActiveUniform(t,a),x=e.getUniformLocation(t,o.name);qp(o,x,this)}const s=[],r=[];for(const a of this.seq)a.type===e.SAMPLER_2D_SHADOW||a.type===e.SAMPLER_CUBE_SHADOW||a.type===e.SAMPLER_2D_ARRAY_SHADOW?s.push(a):r.push(a);s.length>0&&(this.seq=s.concat(r))}setValue(e,t,n,s){const r=this.map[t];r!==void 0&&r.setValue(e,n,s)}setOptional(e,t,n){const s=t[n];s!==void 0&&this.setValue(e,n,s)}static upload(e,t,n,s){for(let r=0,a=t.length;r!==a;++r){const o=t[r],x=n[o.id];x.needsUpdate!==!1&&o.setValue(e,x.value,s)}}static seqWithValue(e,t){const n=[];for(let s=0,r=e.length;s!==r;++s){const a=e[s];a.id in t&&n.push(a)}return n}}function gx(i,e,t){const n=i.createShader(e);return i.shaderSource(n,t),i.compileShader(n),n}const Yp=37297;let Kp=0;function Jp(i,e){const t=i.split(`
`),n=[],s=Math.max(e-6,0),r=Math.min(e+6,t.length);for(let a=s;a<r;a++){const o=a+1;n.push(`${o===e?">":" "} ${o}: ${t[a]}`)}return n.join(`
`)}const Ax=new Xe;function Zp(i){st._getMatrix(Ax,st.workingColorSpace,i);const e=`mat3( ${Ax.elements.map(t=>t.toFixed(4))} )`;switch(st.getTransfer(i)){case Gr:return[e,"LinearTransferOETF"];case ht:return[e,"sRGBTransferOETF"];default:return Ve("WebGLProgram: Unsupported color space: ",i),[e,"LinearTransferOETF"]}}function Cx(i,e,t){const n=i.getShaderParameter(e,i.COMPILE_STATUS),r=(i.getShaderInfoLog(e)||"").trim();if(n&&r==="")return"";const a=/ERROR: 0:(\d+)/.exec(r);if(a){const o=parseInt(a[1]);return t.toUpperCase()+`

`+r+`

`+Jp(i.getShaderSource(e),o)}else return r}function Qp(i,e){const t=Zp(e);return[`vec4 ${i}( vec4 value ) {`,`	return ${t[1]}( vec4( ${t[0]} * value.rgb, value.a ) );`,"}"].join(`
`)}const jp={[jx]:"Linear",[ec]:"Reinhard",[tc]:"Cineon",[Wo]:"ACESFilmic",[ic]:"AgX",[sc]:"Neutral",[nc]:"Custom"};function em(i,e){const t=jp[e];return t===void 0?(Ve("WebGLProgram: Unsupported toneMapping:",e),"vec3 "+i+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+i+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}const Fr=new H;function tm(){st.getLuminanceCoefficients(Fr);const i=Fr.x.toFixed(4),e=Fr.y.toFixed(4),t=Fr.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${i}, ${e}, ${t} );`,"	return dot( weights, rgb );","}"].join(`
`)}function nm(i){return[i.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",i.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Ts).join(`
`)}function im(i){const e=[];for(const t in i){const n=i[t];n!==!1&&e.push("#define "+t+" "+n)}return e.join(`
`)}function sm(i,e){const t={},n=i.getProgramParameter(e,i.ACTIVE_ATTRIBUTES);for(let s=0;s<n;s++){const r=i.getActiveAttrib(e,s),a=r.name;let o=1;r.type===i.FLOAT_MAT2&&(o=2),r.type===i.FLOAT_MAT3&&(o=3),r.type===i.FLOAT_MAT4&&(o=4),t[a]={type:r.type,location:i.getAttribLocation(e,a),locationSize:o}}return t}function Ts(i){return i!==""}function _x(i,e){const t=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return i.replace(/NUM_SUN_LIGHTS/g,e.numSunLights).replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,e.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,e.numLightProbeGrids)}function vx(i,e){return i.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}const rm=/^[ \t]*#include +<([\w\d./]+)>/gm;function Io(i){return i.replace(rm,am)}function am(i,e){const t=Qe[e];if(t===void 0)throw new Error("THREE.WebGLProgram: Can not resolve #include <"+e+">");return Io(t)}const om=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Bx(i){return i.replace(om,xm)}function xm(i,e,t,n){let s="";for(let r=parseInt(e);r<parseInt(t);r++)s+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function Dx(i){let e=`precision ${i.precision} float;
	precision ${i.precision} int;
	precision ${i.precision} sampler2D;
	precision ${i.precision} samplerCube;
	precision ${i.precision} sampler3D;
	precision ${i.precision} sampler2DArray;
	precision ${i.precision} sampler2DShadow;
	precision ${i.precision} samplerCubeShadow;
	precision ${i.precision} sampler2DArrayShadow;
	precision ${i.precision} isampler2D;
	precision ${i.precision} isampler3D;
	precision ${i.precision} isamplerCube;
	precision ${i.precision} isampler2DArray;
	precision ${i.precision} usampler2D;
	precision ${i.precision} usampler3D;
	precision ${i.precision} usamplerCube;
	precision ${i.precision} usampler2DArray;
	`;return i.precision==="highp"?e+=`
#define HIGH_PRECISION`:i.precision==="mediump"?e+=`
#define MEDIUM_PRECISION`:i.precision==="lowp"&&(e+=`
#define LOW_PRECISION`),e}const cm={[Rs]:"SHADOWMAP_TYPE_PCF",[ws]:"SHADOWMAP_TYPE_VSM"};function lm(i){return cm[i.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}const dm={[Vs]:"ENVMAP_MODE_REFRACTION"};function um(i){return i.envMap===!1?"ENVMAP_MODE_REFLECTION":dm[i.envMapMode]||"ENVMAP_MODE_REFLECTION"}const hm={[Qx]:"ENVMAP_BLENDING_MULTIPLY",[Jl]:"ENVMAP_BLENDING_MIX",[Zl]:"ENVMAP_BLENDING_ADD"};function fm(i){return i.envMap===!1?"ENVMAP_BLENDING_NONE":hm[i.combine]||"ENVMAP_BLENDING_NONE"}function pm(i,e,t,n){const s=i.getContext(),r=t.defines;let a=t.vertexShader,o=t.fragmentShader;const x=lm(t),c=t.envMapPMREM===!0?"ENVMAP_TYPE_PMREM":"ENVMAP_TYPE_CUBE",l=um(t),d=fm(t),u=nm(t),p=im(r),E=s.createProgram();let A,f,m=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(A=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,p].filter(Ts).join(`
`),A.length>0&&(A+=`
`),f=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,p].filter(Ts).join(`
`),f.length>0&&(f+=`
`)):(A=[Dx(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,p,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.batchingColor?"#define USE_BATCHING_COLOR":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.instancingMorph?"#define USE_INSTANCING_MORPH":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+l:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.diffuseRoughnessMapUv?"#define DIFFUSE_ROUGHNESSMAP_UV "+t.diffuseRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexNormals?"#define HAS_NORMAL":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+x:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Ts).join(`
`),f=[Dx(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,p,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+c:"",t.envMap?"#define "+l:"",t.envMap?"#define "+d:"",t.envMapPMREM?"#define ENVMAP_MAX_LOD "+t.envMapMaxLod+".0":"",t.envMapPMREM?"#define ENVMAP_SIZE "+t.envMapSize+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.diffuseRoughness?"#define USE_DIFFUSE_ROUGHNESS":"",t.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",t.dispersion?"#define USE_DISPERSION":"",t.retroreflection?"#define USE_RETROREFLECTION":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor?"#define USE_COLOR":"",t.vertexAlphas||t.batchingColor?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+x:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==Wn?"#define TONE_MAPPING":"",t.toneMapping!==Wn?Qe.tonemapping_pars_fragment:"",t.toneMapping!==Wn?em("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",Qe.colorspace_pars_fragment,Qp("linearToOutputTexel",t.outputColorSpace),tm(),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(Ts).join(`
`)),a=Io(a),a=_x(a,t),a=vx(a,t),o=Io(o),o=_x(o,t),o=vx(o,t),a=Bx(a),o=Bx(o),t.isRawShaderMaterial!==!0&&(m=`#version 300 es
`,A=[u,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+A,f=["#define varying in",t.glslVersion===k0?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===k0?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+f);const _=m+A+a,b=m+f+o,C=gx(s,s.VERTEX_SHADER,_),D=gx(s,s.FRAGMENT_SHADER,b);s.attachShader(E,C),s.attachShader(E,D),t.index0AttributeName!==void 0?s.bindAttribLocation(E,0,t.index0AttributeName):t.hasPositionAttribute===!0&&s.bindAttribLocation(E,0,"position"),s.linkProgram(E);function v(M){if(i.debug.checkShaderErrors){const y=s.getProgramInfoLog(E)||"",w=s.getShaderInfoLog(C)||"",R=s.getShaderInfoLog(D)||"",T=y.trim(),I=w.trim(),z=R.trim();let L=!0,J=!0;if(s.getProgramParameter(E,s.LINK_STATUS)===!1)if(L=!1,typeof i.debug.onShaderError=="function")i.debug.onShaderError(s,E,C,D);else{const $=Cx(s,C,"vertex"),W=Cx(s,D,"fragment");lt("WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(E,s.VALIDATE_STATUS)+`

Material Name: `+M.name+`
Material Type: `+M.type+`

Program Info Log: `+T+`
`+$+`
`+W)}else T!==""?Ve("WebGLProgram: Program Info Log:",T):(I===""||z==="")&&(J=!1);J&&(M.diagnostics={runnable:L,programLog:T,vertexShader:{log:I,prefix:A},fragmentShader:{log:z,prefix:f}})}s.deleteShader(C),s.deleteShader(D),h=new Rr(s,E),g=sm(s,E)}let h;this.getUniforms=function(){return h===void 0&&v(this),h};let g;this.getAttributes=function(){return g===void 0&&v(this),g};let B=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return B===!1&&(B=s.getProgramParameter(E,Yp)),B},this.destroy=function(){n.releaseStatesOfProgram(this),s.deleteProgram(E),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=Kp++,this.cacheKey=e,this.usedTimes=1,this.program=E,this.vertexShader=C,this.fragmentShader=D,this}let mm=0;class Em{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){const s=this._getShaderCacheForMaterial(e);return s.has(t)===!1&&(s.add(t),t.usedTimes++),s.has(n)===!1&&(s.add(n),n.usedTimes++),this}remove(e){const t=this.materialCache.get(e);for(const n of t)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){const t=this.materialCache;let n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){const t=this.shaderCache;let n=t.get(e);return n===void 0&&(n=new gm(e),t.set(e,n)),n}}class gm{constructor(e){this.id=mm++,this.code=e,this.usedTimes=0}}function Am(i){return i===wi||i===Ur||i===Or}function Cm(i,e,t,n,s,r){const a=new gc,o=new Em,x=new Set,c=[],l=new Map,d=n.logarithmicDepthBuffer,u={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function p(h){return x.add(h),h===0?"uv":`uv${h}`}function E(h,g,B,M,y,w){const R=M.fog,T=y.geometry,I=h.isMeshStandardMaterial||h.isMeshLambertMaterial||h.isMeshPhongMaterial?M.environment:null,z=h.isMeshStandardMaterial||h.isMeshLambertMaterial&&!h.envMap||h.isMeshPhongMaterial&&!h.envMap,L=e.get(h.envMap||I,z),J=u[h.type];let $=n.precision;h.precision!==null&&($=n.getMaxPrecision(h.precision),$!==h.precision&&Ve("WebGLProgram.getParameters:",h.precision,"not supported, using",$,"instead."));const W=T.morphAttributes.position||T.morphAttributes.normal||T.morphAttributes.color,V=W!==void 0?W.length:0;let re=0;T.morphAttributes.position!==void 0&&(re=1),T.morphAttributes.normal!==void 0&&(re=2),T.morphAttributes.color!==void 0&&(re=3);let ue,G,ae,xe;if(J){const Me=Fn[J];ue=Me.vertexShader,G=Me.fragmentShader}else{ue=h.vertexShader,G=h.fragmentShader;const Me=o.getVertexShaderStage(h),ut=o.getFragmentShaderStage(h);o.update(h,Me,ut),ae=Me.id,xe=ut.id}const pe=i.getRenderTarget(),he=i.state.buffers.depth.getReversed(),Se=y.isInstancedMesh===!0,_t=y.isBatchedMesh===!0,ke=!!h.map,at=!!h.matcap,rt=!!L,Ge=rt&&L.isPMREMTexture===!0,pt=!!h.aoMap,mt=!!h.lightMap,yt=!!h.bumpMap&&h.wireframe===!1,k=!!h.normalMap,Y=!!h.displacementMap,Q=!!h.emissiveMap,ee=!!h.metalnessMap,De=!!h.roughnessMap,He=h.anisotropy>0,U=h.clearcoat>0,Ie=h.diffuseRoughness>0,ge=h.dispersion>0,Ue=h.retroreflectivity>0,ce=h.iridescence>0,ot=h.sheen>0,ze=h.transmission>0,We=He&&!!h.anisotropyMap,P=U&&!!h.clearcoatMap,F=U&&!!h.clearcoatNormalMap,q=U&&!!h.clearcoatRoughnessMap,oe=Ie&&!!h.diffuseRoughnessMap,se=ce&&!!h.iridescenceMap,me=ce&&!!h.iridescenceThicknessMap,ve=ot&&!!h.sheenColorMap,te=ot&&!!h.sheenRoughnessMap,ne=!!h.specularMap,Ae=!!h.specularColorMap,N=!!h.specularIntensityMap,ie=ze&&!!h.transmissionMap,j=ze&&!!h.thicknessMap,Ce=!!h.gradientMap,de=!!h.alphaMap,Ee=h.alphaTest>0,Ne=!!h.alphaHash,Ze=!!h.extensions;let le=Wn;h.toneMapped&&(pe===null||pe.isXRRenderTarget===!0)&&(le=i.toneMapping);const Oe=Ge?L.isCompressedCubeTexture?L.image[0].mipmaps:L.mipmaps:null,Je={shaderID:J,shaderType:h.type,shaderName:h.name,vertexShader:ue,fragmentShader:G,defines:h.defines,customVertexShaderID:ae,customFragmentShaderID:xe,isRawShaderMaterial:h.isRawShaderMaterial===!0,glslVersion:h.glslVersion,precision:$,batching:_t,batchingColor:_t&&y._colorsTexture!==null,instancing:Se,instancingColor:Se&&y.instanceColor!==null,instancingMorph:Se&&y.morphTexture!==null,outputColorSpace:pe===null?i.outputColorSpace:pe.isXRRenderTarget===!0?pe.texture.colorSpace:st.workingColorSpace,alphaToCoverage:!!h.alphaToCoverage,map:ke,matcap:at,envMap:rt,envMapMode:rt&&L.mapping,envMapPMREM:Ge,envMapMaxLod:Ge?Oe.length-1:null,envMapSize:Ge?Oe[0].width:null,aoMap:pt,lightMap:mt,bumpMap:yt,normalMap:k,displacementMap:Y,emissiveMap:Q,normalMapObjectSpace:k&&h.normalMapType===ed,normalMapTangentSpace:k&&h.normalMapType===Ro,packedNormalMap:k&&h.normalMapType===Ro&&Am(h.normalMap.format),metalnessMap:ee,roughnessMap:De,anisotropy:He,anisotropyMap:We,clearcoat:U,clearcoatMap:P,clearcoatNormalMap:F,clearcoatRoughnessMap:q,diffuseRoughness:Ie,diffuseRoughnessMap:oe,dispersion:ge,retroreflection:Ue,iridescence:ce,iridescenceMap:se,iridescenceThicknessMap:me,sheen:ot,sheenColorMap:ve,sheenRoughnessMap:te,specularMap:ne,specularColorMap:Ae,specularIntensityMap:N,transmission:ze,transmissionMap:ie,thicknessMap:j,gradientMap:Ce,opaque:h.transparent===!1&&h.blending===Ls&&h.alphaToCoverage===!1,alphaMap:de,alphaTest:Ee,alphaHash:Ne,combine:h.combine,mapUv:ke&&p(h.map.channel),aoMapUv:pt&&p(h.aoMap.channel),lightMapUv:mt&&p(h.lightMap.channel),bumpMapUv:yt&&p(h.bumpMap.channel),normalMapUv:k&&p(h.normalMap.channel),displacementMapUv:Y&&p(h.displacementMap.channel),emissiveMapUv:Q&&p(h.emissiveMap.channel),metalnessMapUv:ee&&p(h.metalnessMap.channel),roughnessMapUv:De&&p(h.roughnessMap.channel),anisotropyMapUv:We&&p(h.anisotropyMap.channel),clearcoatMapUv:P&&p(h.clearcoatMap.channel),clearcoatNormalMapUv:F&&p(h.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:q&&p(h.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:oe&&p(h.diffuseRoughnessMap.channel),iridescenceMapUv:se&&p(h.iridescenceMap.channel),iridescenceThicknessMapUv:me&&p(h.iridescenceThicknessMap.channel),sheenColorMapUv:ve&&p(h.sheenColorMap.channel),sheenRoughnessMapUv:te&&p(h.sheenRoughnessMap.channel),specularMapUv:ne&&p(h.specularMap.channel),specularColorMapUv:Ae&&p(h.specularColorMap.channel),specularIntensityMapUv:N&&p(h.specularIntensityMap.channel),transmissionMapUv:ie&&p(h.transmissionMap.channel),thicknessMapUv:j&&p(h.thicknessMap.channel),alphaMapUv:de&&p(h.alphaMap.channel),vertexTangents:!!T.attributes.tangent&&(k||He),vertexNormals:!!T.attributes.normal,vertexColors:h.vertexColors,vertexAlphas:h.vertexColors===!0&&!!T.attributes.color&&T.attributes.color.itemSize===4,pointsUvs:y.isPoints===!0&&!!T.attributes.uv&&(ke||de),fog:!!R,useFog:h.fog===!0,fogExp2:!!R&&R.isFogExp2,flatShading:h.wireframe===!1&&(h.flatShading===!0||T.attributes.normal===void 0&&k===!1&&(h.isMeshLambertMaterial||h.isMeshPhongMaterial||h.isMeshStandardMaterial||h.isMeshPhysicalMaterial)),sizeAttenuation:h.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:he,skinning:y.isSkinnedMesh===!0,hasPositionAttribute:T.attributes.position!==void 0,morphTargets:T.morphAttributes.position!==void 0,morphNormals:T.morphAttributes.normal!==void 0,morphColors:T.morphAttributes.color!==void 0,morphTargetsCount:V,morphTextureStride:re,numSunLights:g.sun.length,numDirLights:g.directional.length,numPointLights:g.point.length,numSpotLights:g.spot.length,numSpotLightMaps:g.spotLightMap.length,numRectAreaLights:g.rectArea.length,numHemiLights:g.hemi.length,numSunLightShadows:g.sunShadowMap.length,numDirLightShadows:g.directionalShadowMap.length,numPointLightShadows:g.pointShadowMap.length,numSpotLightShadows:g.spotShadowMap.length,numSpotLightShadowsWithMaps:g.numSpotLightShadowsWithMaps,numLightProbes:g.numLightProbes,numLightProbeGrids:w.filter(Me=>Me.texture!==null).length,numClippingPlanes:r.numPlanes,numClipIntersection:r.numIntersection,dithering:h.dithering,shadowMapEnabled:i.shadowMap.enabled&&B.length>0,shadowMapType:i.shadowMap.type,toneMapping:le,decodeVideoTexture:ke&&h.map.isVideoTexture===!0&&st.getTransfer(h.map.colorSpace)===ht,decodeVideoTextureEmissive:Q&&h.emissiveMap.isVideoTexture===!0&&st.getTransfer(h.emissiveMap.colorSpace)===ht,premultipliedAlpha:h.premultipliedAlpha,doubleSided:h.side===pn,flipSided:h.side===jt,useDepthPacking:h.depthPacking>=0,depthPacking:h.depthPacking||0,index0AttributeName:h.index0AttributeName,extensionClipCullDistance:Ze&&h.extensions.clipCullDistance===!0&&t.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(Ze&&h.extensions.multiDraw===!0||_t)&&t.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:t.has("KHR_parallel_shader_compile"),customProgramCacheKey:h.customProgramCacheKey()};return Je.vertexUv1s=x.has(1),Je.vertexUv2s=x.has(2),Je.vertexUv3s=x.has(3),x.clear(),Je}function A(h){const g=[];if(h.shaderID?g.push(h.shaderID):(g.push(h.customVertexShaderID),g.push(h.customFragmentShaderID)),h.defines!==void 0)for(const B in h.defines)g.push(B),g.push(h.defines[B]);return h.isRawShaderMaterial===!1&&(f(g,h),m(g,h),g.push(i.outputColorSpace)),g.push(h.customProgramCacheKey),g.join()}function f(h,g){h.push(g.precision),h.push(g.outputColorSpace),h.push(g.envMapMode),h.push(g.envMapPMREM),h.push(g.envMapMaxLod),h.push(g.envMapSize),h.push(g.mapUv),h.push(g.alphaMapUv),h.push(g.lightMapUv),h.push(g.aoMapUv),h.push(g.bumpMapUv),h.push(g.normalMapUv),h.push(g.displacementMapUv),h.push(g.emissiveMapUv),h.push(g.metalnessMapUv),h.push(g.roughnessMapUv),h.push(g.anisotropyMapUv),h.push(g.clearcoatMapUv),h.push(g.clearcoatNormalMapUv),h.push(g.clearcoatRoughnessMapUv),h.push(g.diffuseRoughnessMapUv),h.push(g.iridescenceMapUv),h.push(g.iridescenceThicknessMapUv),h.push(g.sheenColorMapUv),h.push(g.sheenRoughnessMapUv),h.push(g.specularMapUv),h.push(g.specularColorMapUv),h.push(g.specularIntensityMapUv),h.push(g.transmissionMapUv),h.push(g.thicknessMapUv),h.push(g.combine),h.push(g.fogExp2),h.push(g.sizeAttenuation),h.push(g.morphTargetsCount),h.push(g.numSunLights),h.push(g.numDirLights),h.push(g.numPointLights),h.push(g.numSpotLights),h.push(g.numSpotLightMaps),h.push(g.numHemiLights),h.push(g.numRectAreaLights),h.push(g.numSunLightShadows),h.push(g.numDirLightShadows),h.push(g.numPointLightShadows),h.push(g.numSpotLightShadows),h.push(g.numSpotLightShadowsWithMaps),h.push(g.numLightProbes),h.push(g.numLightProbeGrids),h.push(g.shadowMapType),h.push(g.toneMapping),h.push(g.numClippingPlanes),h.push(g.numClipIntersection),h.push(g.depthPacking)}function m(h,g){a.disableAll(),g.instancing&&a.enable(0),g.instancingColor&&a.enable(1),g.instancingMorph&&a.enable(2),g.matcap&&a.enable(3),g.envMap&&a.enable(4),g.normalMapObjectSpace&&a.enable(5),g.normalMapTangentSpace&&a.enable(6),g.clearcoat&&a.enable(7),g.iridescence&&a.enable(8),g.alphaTest&&a.enable(9),g.vertexColors&&a.enable(10),g.vertexAlphas&&a.enable(11),g.vertexUv1s&&a.enable(12),g.vertexUv2s&&a.enable(13),g.vertexUv3s&&a.enable(14),g.vertexTangents&&a.enable(15),g.anisotropy&&a.enable(16),g.alphaHash&&a.enable(17),g.batching&&a.enable(18),g.dispersion&&a.enable(19),g.retroreflection&&a.enable(24),g.diffuseRoughness&&a.enable(25),g.batchingColor&&a.enable(20),g.gradientMap&&a.enable(21),g.packedNormalMap&&a.enable(22),g.vertexNormals&&a.enable(23),h.push(a.mask),a.disableAll(),g.fog&&a.enable(0),g.useFog&&a.enable(1),g.flatShading&&a.enable(2),g.logarithmicDepthBuffer&&a.enable(3),g.reversedDepthBuffer&&a.enable(4),g.skinning&&a.enable(5),g.morphTargets&&a.enable(6),g.morphNormals&&a.enable(7),g.morphColors&&a.enable(8),g.premultipliedAlpha&&a.enable(9),g.shadowMapEnabled&&a.enable(10),g.doubleSided&&a.enable(11),g.flipSided&&a.enable(12),g.useDepthPacking&&a.enable(13),g.dithering&&a.enable(14),g.transmission&&a.enable(15),g.sheen&&a.enable(16),g.opaque&&a.enable(17),g.pointsUvs&&a.enable(18),g.decodeVideoTexture&&a.enable(19),g.decodeVideoTextureEmissive&&a.enable(20),g.alphaToCoverage&&a.enable(21),g.numLightProbeGrids>0&&a.enable(22),g.hasPositionAttribute&&a.enable(23),h.push(a.mask)}function _(h){const g=u[h.type];let B;if(g){const M=Fn[g];B=zd.clone(M.uniforms)}else B=h.uniforms;return B}function b(h,g){let B=l.get(g);return B!==void 0?++B.usedTimes:(B=new pm(i,g,h,s),c.push(B),l.set(g,B)),B}function C(h){if(--h.usedTimes===0){const g=c.indexOf(h);c[g]=c[c.length-1],c.pop(),l.delete(h.cacheKey),h.destroy()}}function D(h){o.remove(h)}function v(){o.dispose()}return{getParameters:E,getProgramCacheKey:A,getUniforms:_,acquireProgram:b,releaseProgram:C,releaseShaderCache:D,programs:c,dispose:v}}function _m(){let i=new WeakMap;function e(a){return i.has(a)}function t(a){let o=i.get(a);return o===void 0&&(o={},i.set(a,o)),o}function n(a){i.delete(a)}function s(a,o,x){i.get(a)[o]=x}function r(){i=new WeakMap}return{has:e,get:t,remove:n,update:s,dispose:r}}function vm(i,e){return i.groupOrder!==e.groupOrder?i.groupOrder-e.groupOrder:i.renderOrder!==e.renderOrder?i.renderOrder-e.renderOrder:i.material.id!==e.material.id?i.material.id-e.material.id:i.materialVariant!==e.materialVariant?i.materialVariant-e.materialVariant:i.z!==e.z?i.z-e.z:i.id-e.id}function Mx(i,e){return i.groupOrder!==e.groupOrder?i.groupOrder-e.groupOrder:i.renderOrder!==e.renderOrder?i.renderOrder-e.renderOrder:i.z!==e.z?e.z-i.z:i.id-e.id}function Fx(){const i=[];let e=0;const t=[],n=[],s=[];function r(){e=0,t.length=0,n.length=0,s.length=0}function a(u){let p=0;return u.isInstancedMesh&&(p+=2),u.isSkinnedMesh&&(p+=1),p}function o(u,p,E,A,f,m){let _=i[e];return _===void 0?(_={id:u.id,object:u,geometry:p,material:E,materialVariant:a(u),groupOrder:A,renderOrder:u.renderOrder,z:f,group:m},i[e]=_):(_.id=u.id,_.object=u,_.geometry=p,_.material=E,_.materialVariant=a(u),_.groupOrder=A,_.renderOrder=u.renderOrder,_.z=f,_.group=m),e++,_}function x(u,p,E,A,f,m,_){_.reversedDepth===!0&&(f=-f);const b=o(u,p,E,A,f,m);E.transmission>0?n.push(b):E.transparent===!0?s.push(b):t.push(b)}function c(u,p,E,A,f,m){const _=o(u,p,E,A,f,m);E.transmission>0?n.unshift(_):E.transparent===!0?s.unshift(_):t.unshift(_)}function l(u,p){t.length>1&&t.sort(u||vm),n.length>1&&n.sort(p||Mx),s.length>1&&s.sort(p||Mx)}function d(){for(let u=e,p=i.length;u<p;u++){const E=i[u];if(E.id===null)break;E.id=null,E.object=null,E.geometry=null,E.material=null,E.group=null}}return{opaque:t,transmissive:n,transparent:s,init:r,push:x,unshift:c,finish:d,sort:l}}function Bm(){let i=new WeakMap;function e(n,s){const r=i.get(n);let a;return r===void 0?(a=new Fx,i.set(n,[a])):s>=r.length?(a=new Fx,r.push(a)):a=r[s],a}function t(){i=new WeakMap}return{get:e,dispose:t}}function Dm(){const i={};return{get:function(e){if(i[e.id]!==void 0)return i[e.id];let t;switch(e.type){case"SunLight":case"DirectionalLight":t={direction:new H,color:new Ye};break;case"SpotLight":t={position:new H,direction:new H,color:new Ye,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new H,color:new Ye,distance:0,decay:0};break;case"HemisphereLight":t={direction:new H,skyColor:new Ye,groundColor:new Ye};break;case"RectAreaLight":t={color:new Ye,position:new H,halfWidth:new H,halfHeight:new H};break}return i[e.id]=t,t}}}function Mm(){const i={};return{get:function(e){if(i[e.id]!==void 0)return i[e.id];let t;switch(e.type){case"SunLight":case"DirectionalLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ke};break;case"SpotLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ke};break;case"PointLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ke,shadowCameraNear:1,shadowCameraFar:1e3};break}return i[e.id]=t,t}}}let Fm=0;function ym(i,e){return(e.castShadow?2:0)-(i.castShadow?2:0)+(e.map?1:0)-(i.map?1:0)}function Sm(i){const e=new Dm,t=Mm(),n={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)n.probe.push(new H);const s=new H,r=new vt,a=new vt;function o(c){let l=0,d=0,u=0;for(let w=0;w<9;w++)n.probe[w].set(0,0,0);let p=0,E=0,A=0,f=0,m=0,_=0,b=0,C=0,D=0,v=0,h=0,g=0,B=0,M=0;c.sort(ym);for(let w=0,R=c.length;w<R;w++){const T=c[w],I=T.color,z=T.intensity,L=T.distance;let J=null;if(T.shadow&&T.shadow.map&&(T.shadow.map.texture.format===wi?J=T.shadow.map.texture:J=T.shadow.map.depthTexture||T.shadow.map.texture),T.isAmbientLight)l+=I.r*z,d+=I.g*z,u+=I.b*z;else if(T.isLightProbe){for(let $=0;$<9;$++)n.probe[$].addScaledVector(T.sh.coefficients[$],z);M++}else if(T.isSunLight){const $=e.get(T);if($.color.copy(T.color).multiplyScalar(T.intensity),T.castShadow){const W=T.shadow,V=t.get(T);V.shadowIntensity=W.intensity,V.shadowBias=W.bias,V.shadowNormalBias=W.normalBias,V.shadowRadius=W.radius,V.shadowMapSize.copy(W.mapSize).multiply(W.getFrameExtents()),n.sunShadow[E]=V,n.sunShadowMap[E]=J;const re=W.getViewportCount();for(let ue=0;ue<re;ue++)n.sunShadowMatrix[A+ue]=W.getMatrix(ue),n.sunShadowCascade[A+ue]=W._cascadeData[ue];A+=re,E++}n.sun[p]=$,p++}else if(T.isDirectionalLight){const $=e.get(T);if($.color.copy(T.color).multiplyScalar(T.intensity),T.castShadow){const W=T.shadow,V=t.get(T);V.shadowIntensity=W.intensity,V.shadowBias=W.bias,V.shadowNormalBias=W.normalBias,V.shadowRadius=W.radius,V.shadowMapSize=W.mapSize,n.directionalShadow[f]=V,n.directionalShadowMap[f]=J,n.directionalShadowMatrix[f]=T.shadow.matrix,D++}n.directional[f]=$,f++}else if(T.isSpotLight){const $=e.get(T);$.position.setFromMatrixPosition(T.matrixWorld),$.color.copy(I).multiplyScalar(z),$.distance=L,$.coneCos=Math.cos(T.angle),$.penumbraCos=Math.cos(T.angle*(1-T.penumbra)),$.decay=T.decay,n.spot[_]=$;const W=T.shadow;if(T.map&&(n.spotLightMap[g]=T.map,g++,W.updateMatrices(T),T.castShadow&&B++),n.spotLightMatrix[_]=W.matrix,T.castShadow){const V=t.get(T);V.shadowIntensity=W.intensity,V.shadowBias=W.bias,V.shadowNormalBias=W.normalBias,V.shadowRadius=W.radius,V.shadowMapSize=W.mapSize,n.spotShadow[_]=V,n.spotShadowMap[_]=J,h++}_++}else if(T.isRectAreaLight){const $=e.get(T);$.color.copy(I).multiplyScalar(z),$.halfWidth.set(T.width*.5,0,0),$.halfHeight.set(0,T.height*.5,0),n.rectArea[b]=$,b++}else if(T.isPointLight){const $=e.get(T);if($.color.copy(T.color).multiplyScalar(T.intensity),$.distance=T.distance,$.decay=T.decay,T.castShadow){const W=T.shadow,V=t.get(T);V.shadowIntensity=W.intensity,V.shadowBias=W.bias,V.shadowNormalBias=W.normalBias,V.shadowRadius=W.radius,V.shadowMapSize=W.mapSize,V.shadowCameraNear=W.camera.near,V.shadowCameraFar=W.camera.far,n.pointShadow[m]=V,n.pointShadowMap[m]=J,n.pointShadowMatrix[m]=T.shadow.matrix,v++}n.point[m]=$,m++}else if(T.isHemisphereLight){const $=e.get(T);$.skyColor.copy(T.color).multiplyScalar(z),$.groundColor.copy(T.groundColor).multiplyScalar(z),n.hemi[C]=$,C++}}b>0&&(i.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=Fe.LTC_FLOAT_1,n.rectAreaLTC2=Fe.LTC_FLOAT_2):(n.rectAreaLTC1=Fe.LTC_HALF_1,n.rectAreaLTC2=Fe.LTC_HALF_2)),n.ambient[0]=l,n.ambient[1]=d,n.ambient[2]=u;const y=n.hash;(y.sunLength!==p||y.directionalLength!==f||y.pointLength!==m||y.spotLength!==_||y.rectAreaLength!==b||y.hemiLength!==C||y.numSunShadows!==E||y.numDirectionalShadows!==D||y.numPointShadows!==v||y.numSpotShadows!==h||y.numSpotMaps!==g||y.numLightProbes!==M)&&(n.sun.length=p,n.directional.length=f,n.spot.length=_,n.rectArea.length=b,n.point.length=m,n.hemi.length=C,n.sunShadow.length=E,n.sunShadowMap.length=E,n.sunShadowMatrix.length=A,n.sunShadowCascade.length=A,n.directionalShadow.length=D,n.directionalShadowMap.length=D,n.directionalShadowMatrix.length=D,n.pointShadow.length=v,n.pointShadowMap.length=v,n.pointShadowMatrix.length=v,n.spotShadow.length=h,n.spotShadowMap.length=h,n.spotLightMatrix.length=h+g-B,n.spotLightMap.length=g,n.numSpotLightShadowsWithMaps=B,n.numLightProbes=M,y.sunLength=p,y.directionalLength=f,y.pointLength=m,y.spotLength=_,y.rectAreaLength=b,y.hemiLength=C,y.numSunShadows=E,y.numDirectionalShadows=D,y.numPointShadows=v,y.numSpotShadows=h,y.numSpotMaps=g,y.numLightProbes=M,n.version=Fm++)}function x(c,l){let d=0,u=0,p=0,E=0,A=0,f=0;const m=l.matrixWorldInverse;for(let _=0,b=c.length;_<b;_++){const C=c[_];if(C.isSunLight){const D=n.sun[d];D.direction.setFromMatrixPosition(C.matrixWorld),D.direction.transformDirection(m),d++}else if(C.isDirectionalLight){const D=n.directional[u];D.direction.setFromMatrixPosition(C.matrixWorld),s.setFromMatrixPosition(C.target.matrixWorld),D.direction.sub(s),D.direction.transformDirection(m),u++}else if(C.isSpotLight){const D=n.spot[E];D.position.setFromMatrixPosition(C.matrixWorld),D.position.applyMatrix4(m),D.direction.setFromMatrixPosition(C.matrixWorld),s.setFromMatrixPosition(C.target.matrixWorld),D.direction.sub(s),D.direction.transformDirection(m),E++}else if(C.isRectAreaLight){const D=n.rectArea[A];D.position.setFromMatrixPosition(C.matrixWorld),D.position.applyMatrix4(m),a.identity(),r.copy(C.matrixWorld),r.premultiply(m),a.extractRotation(r),D.halfWidth.set(C.width*.5,0,0),D.halfHeight.set(0,C.height*.5,0),D.halfWidth.applyMatrix4(a),D.halfHeight.applyMatrix4(a),A++}else if(C.isPointLight){const D=n.point[p];D.position.setFromMatrixPosition(C.matrixWorld),D.position.applyMatrix4(m),p++}else if(C.isHemisphereLight){const D=n.hemi[f];D.direction.setFromMatrixPosition(C.matrixWorld),D.direction.transformDirection(m),f++}}}return{setup:o,setupView:x,state:n}}function yx(i){const e=new Sm(i),t=[],n=[],s=[];function r(d){l.camera=d,t.length=0,n.length=0,s.length=0}function a(d){d.isLightProbeGrid?s.push(d):t.push(d)}function o(d){n.push(d)}function x(){e.setup(t),s.sort((d,u)=>d.priority-u.priority||d.id-u.id)}function c(d){e.setupView(t,d)}const l={lightsArray:t,shadowsArray:n,lightProbeGridArray:s,camera:null,lights:e,transmissionRenderTarget:{},textureUnits:0};return{init:r,state:l,setupLights:x,setupLightsView:c,pushLight:a,pushShadow:o}}function bm(i){let e=new WeakMap;function t(s,r=0){const a=e.get(s);let o;return a===void 0?(o=new yx(i),e.set(s,[o])):r>=a.length?(o=new yx(i),a.push(o)):o=a[r],o}function n(){e=new WeakMap}return{get:t,dispose:n}}const wm=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,Tm=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,Pm=[new H(1,0,0),new H(-1,0,0),new H(0,1,0),new H(0,-1,0),new H(0,0,1),new H(0,0,-1)],Rm=[new H(0,-1,0),new H(0,-1,0),new H(0,0,1),new H(0,0,-1),new H(0,-1,0),new H(0,-1,0)],Sx=new vt,Fs=new H,Ua=new H;function Lm(i,e,t){let n=new qs;const s=new Ke,r=new Ke,a=new Dt,o=new Wd,x=new $d,c={},l=t.maxTextureSize,d={[bi]:jt,[jt]:bi,[pn]:pn},u=new Ti({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Ke},radius:{value:4}},vertexShader:wm,fragmentShader:Tm}),p=u.clone();p.defines.HORIZONTAL_PASS=1;const E=new en;E.setAttribute("position",new fi(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));const A=new $e(E,u),f=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Rs;let m=this.type;this.render=function(v,h,g){if(f.enabled===!1||f.autoUpdate===!1&&f.needsUpdate===!1||v.length===0)return;this.type===Tl&&(Ve("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."),this.type=Rs);const B=i.getRenderTarget(),M=i.getActiveCubeFace(),y=i.getActiveMipmapLevel(),w=i.state;w.setBlending(ts),w.buffers.depth.getReversed()===!0?w.buffers.color.setClear(0,0,0,0):w.buffers.color.setClear(1,1,1,1),w.buffers.depth.setTest(!0),w.setScissorTest(!1);const R=m!==this.type;R&&h.traverse(function(T){T.material&&(Array.isArray(T.material)?T.material.forEach(I=>I.needsUpdate=!0):T.material.needsUpdate=!0)});for(let T=0,I=v.length;T<I;T++){const z=v[T],L=z.shadow;if(L===void 0){Ve("WebGLShadowMap:",z,"has no shadow.");continue}if(L.autoUpdate===!1&&L.needsUpdate===!1)continue;s.copy(L.mapSize);const J=L.getFrameExtents();s.multiply(J),r.copy(L.mapSize),(s.x>l||s.y>l)&&(s.x>l&&(r.x=Math.floor(l/J.x),s.x=r.x*J.x,L.mapSize.x=r.x),s.y>l&&(r.y=Math.floor(l/J.y),s.y=r.y*J.y,L.mapSize.y=r.y));const $=i.state.buffers.depth.getReversed();if(L.camera._reversedDepth=$,L.map===null||R===!0){if(L.map!==null&&(L.map.depthTexture!==null&&(L.map.depthTexture.dispose(),L.map.depthTexture=null),L.map.dispose()),this.type===ws){if(z.isPointLight){Ve("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}L.map=new Tn(s.x,s.y,{format:wi,type:Rn,minFilter:sn,magFilter:sn,generateMipmaps:!1}),L.map.texture.name=z.name+".shadowMap",L.map.depthTexture=new cs(s.x,s.y,Sn),L.map.depthTexture.name=z.name+".shadowMapDepth",L.map.depthTexture.format=mi,L.map.depthTexture.compareFunction=null,L.map.depthTexture.minFilter=zt,L.map.depthTexture.magFilter=zt}else z.isPointLight?(L.map=new r0(s.x),L.map.depthTexture=new Mc(s.x,Pn)):(L.map=new Tn(s.x,s.y),L.map.depthTexture=new cs(s.x,s.y,Pn)),L.map.depthTexture.name=z.name+".shadowMap",L.map.depthTexture.format=mi,this.type===Rs?(L.map.depthTexture.compareFunction=$?fc:hc,L.map.depthTexture.minFilter=sn,L.map.depthTexture.magFilter=sn):(L.map.depthTexture.compareFunction=null,L.map.depthTexture.minFilter=zt,L.map.depthTexture.magFilter=zt);L.camera.updateProjectionMatrix()}L.map.isWebGLCubeRenderTarget!==!0&&(L.map.width!==s.x||L.map.height!==s.y)&&L.map.setSize(s.x,s.y);const W=L.map.isWebGLCubeRenderTarget?6:L.getViewportCount();z.isPointLight!==!0&&L.updateMatrices(z,g);const V=(L.camera.layers.mask&4294967294)!==0?L.camera.layers:g.layers;for(let re=0;re<W;re++){const ue=L.getCamera(re);if(z.isPointLight){const G=L.camera,ae=L.matrix,xe=z.distance||G.far;xe!==G.far&&(G.far=xe,G.updateProjectionMatrix()),Fs.setFromMatrixPosition(z.matrixWorld),G.position.copy(Fs),Ua.copy(G.position),Ua.add(Pm[re]),G.up.copy(Rm[re]),G.lookAt(Ua),G.updateMatrixWorld(),ae.makeTranslation(-Fs.x,-Fs.y,-Fs.z),Sx.multiplyMatrices(G.projectionMatrix,G.matrixWorldInverse),L._frustum.setFromProjectionMatrix(Sx,G.coordinateSystem,G.reversedDepth)}if(L.map.isWebGLCubeRenderTarget)i.setRenderTarget(L.map,re),i.clear();else{re===0&&(i.setRenderTarget(L.map),i.clear());const G=L.getViewport(re);a.set(r.x*G.x,r.y*G.y,r.x*G.z,r.y*G.w),w.viewport(a)}n=L.getFrustum(re),C(h,g,ue,z,V,this.type)}L.isPointLightShadow!==!0&&this.type===ws&&_(L,g),L.needsUpdate=!1}m=this.type,f.needsUpdate=!1,i.setRenderTarget(B,M,y)};function _(v,h){const g=e.update(A);u.defines.VSM_SAMPLES!==v.blurSamples&&(u.defines.VSM_SAMPLES=v.blurSamples,p.defines.VSM_SAMPLES=v.blurSamples,u.needsUpdate=!0,p.needsUpdate=!0),v.mapPass===null?v.mapPass=new Tn(s.x,s.y,{format:wi,type:Rn}):(v.mapPass.width!==v.map.width||v.mapPass.height!==v.map.height)&&v.mapPass.setSize(v.map.width,v.map.height),u.uniforms.shadow_pass.value=v.map.depthTexture,u.uniforms.resolution.value.set(v.map.width,v.map.height),u.uniforms.radius.value=v.radius,i.setRenderTarget(v.mapPass),i.clear(),i.renderBufferDirect(h,null,g,u,A,null),p.uniforms.shadow_pass.value=v.mapPass.texture,p.uniforms.resolution.value.set(v.map.width,v.map.height),p.uniforms.radius.value=v.radius,i.setRenderTarget(v.map),i.clear(),i.renderBufferDirect(h,null,g,p,A,null)}function b(v,h,g,B){let M=null;const y=g.isPointLight===!0?v.customDistanceMaterial:v.customDepthMaterial;if(y!==void 0)M=y;else if(M=g.isPointLight===!0?x:o,i.localClippingEnabled&&h.clipShadows===!0&&Array.isArray(h.clippingPlanes)&&h.clippingPlanes.length!==0||h.displacementMap&&h.displacementScale!==0||h.alphaMap&&h.alphaTest>0||h.map&&h.alphaTest>0||h.alphaToCoverage===!0){const w=M.uuid,R=h.uuid;let T=c[w];T===void 0&&(T={},c[w]=T);let I=T[R];I===void 0&&(I=M.clone(),T[R]=I,h.addEventListener("dispose",D)),M=I}if(M.visible=h.visible,M.wireframe=h.wireframe,B===ws?M.side=h.shadowSide!==null?h.shadowSide:h.side:M.side=h.shadowSide!==null?h.shadowSide:d[h.side],M.alphaMap=h.alphaMap,M.alphaTest=h.alphaToCoverage===!0?.5:h.alphaTest,M.map=h.map,M.clipShadows=h.clipShadows,M.clippingPlanes=h.clippingPlanes,M.clipIntersection=h.clipIntersection,M.displacementMap=h.displacementMap,M.displacementScale=h.displacementScale,M.displacementBias=h.displacementBias,M.wireframeLinewidth=h.wireframeLinewidth,M.linewidth=h.linewidth,g.isPointLight===!0&&M.isMeshDistanceMaterial===!0){const w=i.properties.get(M);w.light=g}return M}function C(v,h,g,B,M,y){if(v.visible===!1)return;if(v.layers.test(M)&&(v.isMesh||v.isLine||v.isPoints)&&(v.castShadow||v.receiveShadow&&y===ws)&&(!v.frustumCulled||v.intersectsFrustum(n))){v.modelViewMatrix.multiplyMatrices(g.matrixWorldInverse,v.matrixWorld);const T=e.update(v),I=v.material;if(Array.isArray(I)){const z=T.groups;for(let L=0,J=z.length;L<J;L++){const $=z[L],W=I[$.materialIndex];if(W&&W.visible){const V=b(v,W,B,y);v.onBeforeShadow(i,v,h,g,T,V,$),i.renderBufferDirect(g,null,T,V,v,$),v.onAfterShadow(i,v,h,g,T,V,$)}}}else if(I.visible){const z=b(v,I,B,y);v.onBeforeShadow(i,v,h,g,T,z,null),i.renderBufferDirect(g,null,T,z,v,null),v.onAfterShadow(i,v,h,g,T,z,null)}}const R=v.children;for(let T=0,I=R.length;T<I;T++)C(R[T],h,g,B,M,y)}function D(v){v.target.removeEventListener("dispose",D);for(const g in c){const B=c[g],M=v.target.uuid;M in B&&(B[M].dispose(),delete B[M])}}}function km(i,e){function t(){let N=!1;const ie=new Dt;let j=null;const Ce=new Dt(0,0,0,0);return{setMask:function(de){j!==de&&!N&&(i.colorMask(de,de,de,de),j=de)},setLocked:function(de){N=de},setClear:function(de,Ee,Ne,Ze,le){le===!0&&(de*=Ze,Ee*=Ze,Ne*=Ze),ie.set(de,Ee,Ne,Ze),Ce.equals(ie)===!1&&(i.clearColor(de,Ee,Ne,Ze),Ce.copy(ie))},reset:function(){N=!1,j=null,Ce.set(-1,0,0,0)}}}function n(){let N=!1,ie=!1,j=null,Ce=null,de=null;return{setReversed:function(Ee){if(ie!==Ee){const Ne=e.get("EXT_clip_control");Ee?Ne.clipControlEXT(Ne.LOWER_LEFT_EXT,Ne.ZERO_TO_ONE_EXT):Ne.clipControlEXT(Ne.LOWER_LEFT_EXT,Ne.NEGATIVE_ONE_TO_ONE_EXT),ie=Ee;const Ze=de;de=null,this.setClear(Ze)}},getReversed:function(){return ie},setTest:function(Ee){Ee?he(i.DEPTH_TEST):Se(i.DEPTH_TEST)},setMask:function(Ee){j!==Ee&&!N&&(i.depthMask(Ee),j=Ee)},setFunc:function(Ee){if(ie&&(Ee=dd[Ee]),Ce!==Ee){switch(Ee){case Ya:i.depthFunc(i.NEVER);break;case Ka:i.depthFunc(i.ALWAYS);break;case Ja:i.depthFunc(i.LESS);break;case Hs:i.depthFunc(i.LEQUAL);break;case Za:i.depthFunc(i.EQUAL);break;case Qa:i.depthFunc(i.GEQUAL);break;case ja:i.depthFunc(i.GREATER);break;case eo:i.depthFunc(i.NOTEQUAL);break;default:i.depthFunc(i.LEQUAL)}Ce=Ee}},setLocked:function(Ee){N=Ee},setClear:function(Ee){de!==Ee&&(de=Ee,ie&&(Ee=1-Ee),i.clearDepth(Ee))},reset:function(){N=!1,j=null,Ce=null,de=null,ie=!1}}}function s(){let N=!1,ie=null,j=null,Ce=null,de=null,Ee=null,Ne=null,Ze=null,le=null;return{setTest:function(Oe){N||(Oe?he(i.STENCIL_TEST):Se(i.STENCIL_TEST))},setMask:function(Oe){ie!==Oe&&!N&&(i.stencilMask(Oe),ie=Oe)},setFunc:function(Oe,Je,Me){(j!==Oe||Ce!==Je||de!==Me)&&(i.stencilFunc(Oe,Je,Me),j=Oe,Ce=Je,de=Me)},setOp:function(Oe,Je,Me){(Ee!==Oe||Ne!==Je||Ze!==Me)&&(i.stencilOp(Oe,Je,Me),Ee=Oe,Ne=Je,Ze=Me)},setLocked:function(Oe){N=Oe},setClear:function(Oe){le!==Oe&&(i.clearStencil(Oe),le=Oe)},reset:function(){N=!1,ie=null,j=null,Ce=null,de=null,Ee=null,Ne=null,Ze=null,le=null}}}const r=new t,a=new n,o=new s;let x={};const c=new WeakMap;let l={},d={},u={},p=new WeakMap,E=[],A=null,f=!1,m=null,_=null,b=null,C=null,D=null,v=null,h=null,g=new Ye(0,0,0),B=0,M=!1,y=null,w=null,R=null,T=null,I=null;const z=i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS);let L=!1,J=0;const $=i.getParameter(i.VERSION);$.indexOf("WebGL")!==-1?(J=parseFloat(/^WebGL (\d)/.exec($)[1]),L=J>=1):$.indexOf("OpenGL ES")!==-1&&(J=parseFloat(/^OpenGL ES (\d)/.exec($)[1]),L=J>=2);let W=null,V={};const re=i.getParameter(i.SCISSOR_BOX),ue=i.getParameter(i.VIEWPORT),G=new Dt().fromArray(re),ae=new Dt().fromArray(ue);function xe(N,ie,j,Ce){const de=new Uint8Array(4),Ee=i.createTexture();i.bindTexture(N,Ee),i.texParameteri(N,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(N,i.TEXTURE_MAG_FILTER,i.NEAREST);for(let Ne=0;Ne<j;Ne++)N===i.TEXTURE_3D||N===i.TEXTURE_2D_ARRAY?i.texImage3D(ie,0,i.RGBA,1,1,Ce,0,i.RGBA,i.UNSIGNED_BYTE,de):i.texImage2D(ie+Ne,0,i.RGBA,1,1,0,i.RGBA,i.UNSIGNED_BYTE,de);return Ee}const pe={};pe[i.TEXTURE_2D]=xe(i.TEXTURE_2D,i.TEXTURE_2D,1),pe[i.TEXTURE_CUBE_MAP]=xe(i.TEXTURE_CUBE_MAP,i.TEXTURE_CUBE_MAP_POSITIVE_X,6),pe[i.TEXTURE_2D_ARRAY]=xe(i.TEXTURE_2D_ARRAY,i.TEXTURE_2D_ARRAY,1,1),pe[i.TEXTURE_3D]=xe(i.TEXTURE_3D,i.TEXTURE_3D,1,1),r.setClear(0,0,0,1),a.setClear(1),o.setClear(0),he(i.DEPTH_TEST),a.setFunc(Hs),yt(!1),k(T0),he(i.CULL_FACE),pt(ts);function he(N){l[N]!==!0&&(i.enable(N),l[N]=!0)}function Se(N){l[N]!==!1&&(i.disable(N),l[N]=!1)}function _t(N,ie){return u[N]!==ie?(i.bindFramebuffer(N,ie),u[N]=ie,N===i.DRAW_FRAMEBUFFER&&(u[i.FRAMEBUFFER]=ie),N===i.FRAMEBUFFER&&(u[i.DRAW_FRAMEBUFFER]=ie),!0):!1}function ke(N,ie){let j=E,Ce=!1;if(N){j=p.get(ie),j===void 0&&(j=[],p.set(ie,j));const de=N.textures;if(j.length!==de.length||j[0]!==i.COLOR_ATTACHMENT0){for(let Ee=0,Ne=de.length;Ee<Ne;Ee++)j[Ee]=i.COLOR_ATTACHMENT0+Ee;j.length=de.length,Ce=!0}}else j[0]!==i.BACK&&(j[0]=i.BACK,Ce=!0);Ce&&i.drawBuffers(j)}function at(N){return A!==N?(i.useProgram(N),A=N,!0):!1}const rt={[Ji]:i.FUNC_ADD,[Rl]:i.FUNC_SUBTRACT,[Ll]:i.FUNC_REVERSE_SUBTRACT};rt[kl]=i.MIN,rt[Il]=i.MAX;const Ge={[Nl]:i.ZERO,[Ul]:i.ONE,[Ol]:i.SRC_COLOR,[Jx]:i.SRC_ALPHA,[$l]:i.SRC_ALPHA_SATURATE,[Vl]:i.DST_COLOR,[Gl]:i.DST_ALPHA,[zl]:i.ONE_MINUS_SRC_COLOR,[Zx]:i.ONE_MINUS_SRC_ALPHA,[Wl]:i.ONE_MINUS_DST_COLOR,[Hl]:i.ONE_MINUS_DST_ALPHA,[Xl]:i.CONSTANT_COLOR,[ql]:i.ONE_MINUS_CONSTANT_COLOR,[Yl]:i.CONSTANT_ALPHA,[Kl]:i.ONE_MINUS_CONSTANT_ALPHA};function pt(N,ie,j,Ce,de,Ee,Ne,Ze,le,Oe){if(N===ts){f===!0&&(Se(i.BLEND),f=!1);return}if(f===!1&&(he(i.BLEND),f=!0),N!==Pl){if(N!==m||Oe!==M){if((_!==Ji||D!==Ji)&&(i.blendEquation(i.FUNC_ADD),_=Ji,D=Ji),Oe)switch(N){case Ls:i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case P0:i.blendFunc(i.ONE,i.ONE);break;case R0:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case L0:i.blendFuncSeparate(i.DST_COLOR,i.ONE_MINUS_SRC_ALPHA,i.ZERO,i.ONE);break;default:lt("WebGLState: Invalid blending: ",N);break}else switch(N){case Ls:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case P0:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE,i.ONE,i.ONE);break;case R0:lt("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case L0:lt("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:lt("WebGLState: Invalid blending: ",N);break}b=null,C=null,v=null,h=null,g.set(0,0,0),B=0,m=N,M=Oe}return}de=de||ie,Ee=Ee||j,Ne=Ne||Ce,(ie!==_||de!==D)&&(i.blendEquationSeparate(rt[ie],rt[de]),_=ie,D=de),(j!==b||Ce!==C||Ee!==v||Ne!==h)&&(i.blendFuncSeparate(Ge[j],Ge[Ce],Ge[Ee],Ge[Ne]),b=j,C=Ce,v=Ee,h=Ne),(Ze.equals(g)===!1||le!==B)&&(i.blendColor(Ze.r,Ze.g,Ze.b,le),g.copy(Ze),B=le),m=N,M=!1}function mt(N,ie){N.side===pn?Se(i.CULL_FACE):he(i.CULL_FACE);let j=N.side===jt;ie&&(j=!j),yt(j),N.blending===Ls&&N.transparent===!1?pt(ts):pt(N.blending,N.blendEquation,N.blendSrc,N.blendDst,N.blendEquationAlpha,N.blendSrcAlpha,N.blendDstAlpha,N.blendColor,N.blendAlpha,N.premultipliedAlpha),a.setFunc(N.depthFunc),a.setTest(N.depthTest),a.setMask(N.depthWrite),r.setMask(N.colorWrite);const Ce=N.stencilWrite;o.setTest(Ce),Ce&&(o.setMask(N.stencilWriteMask),o.setFunc(N.stencilFunc,N.stencilRef,N.stencilFuncMask),o.setOp(N.stencilFail,N.stencilZFail,N.stencilZPass)),Q(N.polygonOffset,N.polygonOffsetFactor,N.polygonOffsetUnits),N.alphaToCoverage===!0?he(i.SAMPLE_ALPHA_TO_COVERAGE):Se(i.SAMPLE_ALPHA_TO_COVERAGE)}function yt(N){y!==N&&(N?i.frontFace(i.CW):i.frontFace(i.CCW),y=N)}function k(N){N!==bl?(he(i.CULL_FACE),N!==w&&(N===T0?i.cullFace(i.BACK):N===wl?i.cullFace(i.FRONT):i.cullFace(i.FRONT_AND_BACK))):Se(i.CULL_FACE),w=N}function Y(N){N!==R&&(L&&i.lineWidth(N),R=N)}function Q(N,ie,j){N?(he(i.POLYGON_OFFSET_FILL),(T!==ie||I!==j)&&(T=ie,I=j,a.getReversed()&&(ie=-ie,j=-j),i.polygonOffset(ie,j))):Se(i.POLYGON_OFFSET_FILL)}function ee(N){N?he(i.SCISSOR_TEST):Se(i.SCISSOR_TEST)}function De(N){N===void 0&&(N=i.TEXTURE0+z-1),W!==N&&(i.activeTexture(N),W=N)}function He(N,ie,j){j===void 0&&(W===null?j=i.TEXTURE0+z-1:j=W);let Ce=V[j];Ce===void 0&&(Ce={type:void 0,texture:void 0},V[j]=Ce),(Ce.type!==N||Ce.texture!==ie)&&(W!==j&&(i.activeTexture(j),W=j),i.bindTexture(N,ie||pe[N]),Ce.type=N,Ce.texture=ie)}function U(){const N=V[W];N!==void 0&&N.type!==void 0&&(i.bindTexture(N.type,null),N.type=void 0,N.texture=void 0)}function Ie(){try{i.compressedTexImage2D(...arguments)}catch(N){lt("WebGLState:",N)}}function ge(){try{i.compressedTexImage3D(...arguments)}catch(N){lt("WebGLState:",N)}}function Ue(){try{i.texSubImage2D(...arguments)}catch(N){lt("WebGLState:",N)}}function ce(){try{i.texSubImage3D(...arguments)}catch(N){lt("WebGLState:",N)}}function ot(){try{i.compressedTexSubImage2D(...arguments)}catch(N){lt("WebGLState:",N)}}function ze(){try{i.compressedTexSubImage3D(...arguments)}catch(N){lt("WebGLState:",N)}}function We(){try{i.texStorage2D(...arguments)}catch(N){lt("WebGLState:",N)}}function P(){try{i.texStorage3D(...arguments)}catch(N){lt("WebGLState:",N)}}function F(){try{i.texImage2D(...arguments)}catch(N){lt("WebGLState:",N)}}function q(){try{i.texImage3D(...arguments)}catch(N){lt("WebGLState:",N)}}function oe(N){return d[N]!==void 0?d[N]:i.getParameter(N)}function se(N,ie){d[N]!==ie&&(i.pixelStorei(N,ie),d[N]=ie)}function me(N){G.equals(N)===!1&&(i.scissor(N.x,N.y,N.z,N.w),G.copy(N))}function ve(N){ae.equals(N)===!1&&(i.viewport(N.x,N.y,N.z,N.w),ae.copy(N))}function te(N,ie){let j=c.get(ie);j===void 0&&(j=new WeakMap,c.set(ie,j));let Ce=j.get(N);Ce===void 0&&(Ce=i.getUniformBlockIndex(ie,N.name),i.uniformBlockBinding(ie,Ce,Ce),j.set(N,Ce))}function ne(N,ie,j){const de=c.get(ie).get(N);x[de]!==j&&(i.bindBufferBase(i.UNIFORM_BUFFER,de,j),x[de]=j)}function Ae(){i.disable(i.BLEND),i.disable(i.CULL_FACE),i.disable(i.DEPTH_TEST),i.disable(i.POLYGON_OFFSET_FILL),i.disable(i.SCISSOR_TEST),i.disable(i.STENCIL_TEST),i.disable(i.SAMPLE_ALPHA_TO_COVERAGE),i.blendEquation(i.FUNC_ADD),i.blendFunc(i.ONE,i.ZERO),i.blendFuncSeparate(i.ONE,i.ZERO,i.ONE,i.ZERO),i.blendColor(0,0,0,0),i.colorMask(!0,!0,!0,!0),i.clearColor(0,0,0,0),i.depthMask(!0),i.depthFunc(i.LESS),a.setReversed(!1),i.clearDepth(1),i.stencilMask(4294967295),i.stencilFunc(i.ALWAYS,0,4294967295),i.stencilOp(i.KEEP,i.KEEP,i.KEEP),i.clearStencil(0),i.cullFace(i.BACK),i.frontFace(i.CCW),i.polygonOffset(0,0),i.activeTexture(i.TEXTURE0),i.bindFramebuffer(i.FRAMEBUFFER,null),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),i.bindFramebuffer(i.READ_FRAMEBUFFER,null),i.useProgram(null),i.lineWidth(1),i.scissor(0,0,i.canvas.width,i.canvas.height),i.viewport(0,0,i.canvas.width,i.canvas.height),i.pixelStorei(i.PACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,!1),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,i.BROWSER_DEFAULT_WEBGL),i.pixelStorei(i.PACK_ROW_LENGTH,0),i.pixelStorei(i.PACK_SKIP_PIXELS,0),i.pixelStorei(i.PACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_ROW_LENGTH,0),i.pixelStorei(i.UNPACK_IMAGE_HEIGHT,0),i.pixelStorei(i.UNPACK_SKIP_PIXELS,0),i.pixelStorei(i.UNPACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_SKIP_IMAGES,0),l={},d={},W=null,V={},u={},x={},p=new WeakMap,E=[],A=null,f=!1,m=null,_=null,b=null,C=null,D=null,v=null,h=null,g=new Ye(0,0,0),B=0,M=!1,y=null,w=null,R=null,T=null,I=null,G.set(0,0,i.canvas.width,i.canvas.height),ae.set(0,0,i.canvas.width,i.canvas.height),r.reset(),a.reset(),o.reset()}return{buffers:{color:r,depth:a,stencil:o},enable:he,disable:Se,bindFramebuffer:_t,drawBuffers:ke,useProgram:at,setBlending:pt,setMaterial:mt,setFlipSided:yt,setCullFace:k,setLineWidth:Y,setPolygonOffset:Q,setScissorTest:ee,activeTexture:De,bindTexture:He,unbindTexture:U,compressedTexImage2D:Ie,compressedTexImage3D:ge,texImage2D:F,texImage3D:q,pixelStorei:se,getParameter:oe,updateUBOMapping:te,uniformBlockBinding:ne,texStorage2D:We,texStorage3D:P,texSubImage2D:Ue,texSubImage3D:ce,compressedTexSubImage2D:ot,compressedTexSubImage3D:ze,scissor:me,viewport:ve,reset:Ae}}function Im(i,e,t,n,s,r,a){const o=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,x=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new Ke,l=new WeakMap,d=new Set;let u;const p=new WeakMap,E=new Set,A=new FinalizationRegistry(P=>E.delete(P));let f=!1;try{f=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function m(P,F){return f?new OffscreenCanvas(P,F):Hr("canvas")}function _(P,F,q){let oe=1;const se=We(P);if((se.width>q||se.height>q)&&(oe=q/Math.max(se.width,se.height)),oe<1)if(typeof HTMLImageElement<"u"&&P instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&P instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&P instanceof ImageBitmap||typeof VideoFrame<"u"&&P instanceof VideoFrame){const me=Math.floor(oe*se.width),ve=Math.floor(oe*se.height);u===void 0&&(u=m(me,ve));const te=F?m(me,ve):u;return te.width=me,te.height=ve,te.getContext("2d").drawImage(P,0,0,me,ve),Ve("WebGLRenderer: Texture has been resized from ("+se.width+"x"+se.height+") to ("+me+"x"+ve+")."),te}else return"data"in P&&Ve("WebGLRenderer: Image in DataTexture is too big ("+se.width+"x"+se.height+")."),P;return P}function b(P){return P.generateMipmaps}function C(P){i.generateMipmap(P)}function D(P){return P.isWebGLCubeRenderTarget?i.TEXTURE_CUBE_MAP:P.isWebGL3DRenderTarget?i.TEXTURE_3D:P.isWebGLArrayRenderTarget||P.isCompressedArrayTexture?i.TEXTURE_2D_ARRAY:i.TEXTURE_2D}function v(P,F,q,oe,se,me=!1){if(P!==null){if(i[P]!==void 0)return i[P];Ve("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+P+"'")}let ve;oe&&(ve=e.get("EXT_texture_norm16"),ve||Ve("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));let te=F;if(F===i.RED&&(q===i.FLOAT&&(te=i.R32F),q===i.HALF_FLOAT&&(te=i.R16F),q===i.UNSIGNED_BYTE&&(te=i.R8),q===i.UNSIGNED_SHORT&&ve&&(te=ve.R16_EXT),q===i.SHORT&&ve&&(te=ve.R16_SNORM_EXT)),F===i.RED_INTEGER&&(q===i.UNSIGNED_BYTE&&(te=i.R8UI),q===i.UNSIGNED_SHORT&&(te=i.R16UI),q===i.UNSIGNED_INT&&(te=i.R32UI),q===i.BYTE&&(te=i.R8I),q===i.SHORT&&(te=i.R16I),q===i.INT&&(te=i.R32I)),F===i.RG&&(q===i.FLOAT&&(te=i.RG32F),q===i.HALF_FLOAT&&(te=i.RG16F),q===i.UNSIGNED_BYTE&&(te=i.RG8),q===i.UNSIGNED_SHORT&&ve&&(te=ve.RG16_EXT),q===i.SHORT&&ve&&(te=ve.RG16_SNORM_EXT)),F===i.RG_INTEGER&&(q===i.UNSIGNED_BYTE&&(te=i.RG8UI),q===i.UNSIGNED_SHORT&&(te=i.RG16UI),q===i.UNSIGNED_INT&&(te=i.RG32UI),q===i.BYTE&&(te=i.RG8I),q===i.SHORT&&(te=i.RG16I),q===i.INT&&(te=i.RG32I)),F===i.RGB_INTEGER&&(q===i.UNSIGNED_BYTE&&(te=i.RGB8UI),q===i.UNSIGNED_SHORT&&(te=i.RGB16UI),q===i.UNSIGNED_INT&&(te=i.RGB32UI),q===i.BYTE&&(te=i.RGB8I),q===i.SHORT&&(te=i.RGB16I),q===i.INT&&(te=i.RGB32I)),F===i.RGBA_INTEGER&&(q===i.UNSIGNED_BYTE&&(te=i.RGBA8UI),q===i.UNSIGNED_SHORT&&(te=i.RGBA16UI),q===i.UNSIGNED_INT&&(te=i.RGBA32UI),q===i.BYTE&&(te=i.RGBA8I),q===i.SHORT&&(te=i.RGBA16I),q===i.INT&&(te=i.RGBA32I)),F===i.RGB&&(q===i.UNSIGNED_SHORT&&ve&&(te=ve.RGB16_EXT),q===i.SHORT&&ve&&(te=ve.RGB16_SNORM_EXT),q===i.UNSIGNED_INT_5_9_9_9_REV&&(te=i.RGB9_E5),q===i.UNSIGNED_INT_10F_11F_11F_REV&&(te=i.R11F_G11F_B10F)),F===i.RGBA){const ne=me?Gr:st.getTransfer(se);q===i.FLOAT&&(te=i.RGBA32F),q===i.HALF_FLOAT&&(te=i.RGBA16F),q===i.UNSIGNED_BYTE&&(te=ne===ht?i.SRGB8_ALPHA8:i.RGBA8),q===i.UNSIGNED_SHORT&&ve&&(te=ve.RGBA16_EXT),q===i.SHORT&&ve&&(te=ve.RGBA16_SNORM_EXT),q===i.UNSIGNED_SHORT_4_4_4_4&&(te=i.RGBA4),q===i.UNSIGNED_SHORT_5_5_5_1&&(te=i.RGB5_A1)}return(te===i.R16F||te===i.R32F||te===i.RG16F||te===i.RG32F||te===i.RGBA16F||te===i.RGBA32F)&&e.get("EXT_color_buffer_float"),te}function h(P,F){let q;return P?F===null||F===Pn||F===xs?q=i.DEPTH24_STENCIL8:F===Sn?q=i.DEPTH32F_STENCIL8:F===$s&&(q=i.DEPTH24_STENCIL8,Ve("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):F===null||F===Pn||F===xs?q=i.DEPTH_COMPONENT24:F===Sn?q=i.DEPTH_COMPONENT32F:F===$s&&(q=i.DEPTH_COMPONENT16),q}function g(P,F){return b(P)===!0||P.isFramebufferTexture&&P.minFilter!==zt&&P.minFilter!==sn?Math.log2(Math.max(F.width,F.height))+1:P.mipmaps.length>0?P.mipmaps.length:P.isCompressedTexture&&Array.isArray(P.image)?F.mipmaps.length:1}function B(P){const F=new WeakRef(P);n.get(P).__ref=F,E.add(F),A.register(P,F,F)}function M(P){const F=n.get(P).__ref;F!==void 0&&(E.delete(F),A.unregister(F))}function y(P){R(P.target)}function w(P){T(P.target)}function R(P){P.removeEventListener("dispose",y),M(P),z(P),P.isVideoTexture&&l.delete(P),P.isHTMLTexture&&d.delete(P)}function T(P){P.removeEventListener("dispose",w),M(P),J(P)}function I(){for(const P of E){const F=P.deref();F!==void 0&&(F.isRenderTarget===!0?T(F):R(F))}E.clear(),d.clear()}function z(P){const F=n.get(P);if(F.__webglInit===void 0)return;const q=P.source,oe=p.get(q);if(oe){const se=oe[F.__cacheKey];se.usedTimes--,se.usedTimes===0&&L(P),Object.keys(oe).length===0&&p.delete(q)}n.remove(P)}function L(P){const F=n.get(P);i.deleteTexture(F.__webglTexture);const q=P.source,oe=p.get(q);delete oe[F.__cacheKey],a.memory.textures--}function J(P){const F=n.get(P);F.__depthDisposeCallback&&F.__depthDisposeCallback();const q=P.depthTexture;if(q&&q.renderTarget===P&&R(q),P.isWebGLCubeRenderTarget)for(let se=0;se<6;se++){if(Array.isArray(F.__webglFramebuffer[se]))for(let me=0;me<F.__webglFramebuffer[se].length;me++)i.deleteFramebuffer(F.__webglFramebuffer[se][me]);else i.deleteFramebuffer(F.__webglFramebuffer[se]);F.__webglDepthbuffer&&i.deleteRenderbuffer(F.__webglDepthbuffer[se])}else{if(Array.isArray(F.__webglFramebuffer))for(let se=0;se<F.__webglFramebuffer.length;se++)i.deleteFramebuffer(F.__webglFramebuffer[se]);else i.deleteFramebuffer(F.__webglFramebuffer);if(F.__webglDepthbuffer&&i.deleteRenderbuffer(F.__webglDepthbuffer),F.__webglMultisampledFramebuffer&&i.deleteFramebuffer(F.__webglMultisampledFramebuffer),F.__webglColorRenderbuffer)for(let se=0;se<F.__webglColorRenderbuffer.length;se++)F.__webglColorRenderbuffer[se]&&i.deleteRenderbuffer(F.__webglColorRenderbuffer[se]);F.__webglDepthRenderbuffer&&i.deleteRenderbuffer(F.__webglDepthRenderbuffer)}const oe=P.textures;for(let se=0,me=oe.length;se<me;se++){const ve=n.get(oe[se]);ve.__webglTexture&&(i.deleteTexture(ve.__webglTexture),a.memory.textures--),n.remove(oe[se])}n.remove(P)}let $=0;function W(){$=0}function V(){return $}function re(P){$=P}function ue(){const P=$;return P>=s.maxTextures&&Ve("WebGLTextures: Trying to use "+(P+1)+" texture units while this GPU supports only "+s.maxTextures),$+=1,P}function G(P){const F=[];return F.push(P.wrapS),F.push(P.wrapT),F.push(P.wrapR||0),F.push(P.magFilter),F.push(P.minFilter),F.push(P.anisotropy),F.push(P.internalFormat),F.push(P.format),F.push(P.type),F.push(P.generateMipmaps),F.push(P.mipmapsAutoUpdate),F.push(P.premultiplyAlpha),F.push(P.flipY),F.push(P.unpackAlignment),F.push(P.colorSpace),F.join()}function ae(P,F){const q=n.get(P);if(P.isVideoTexture&&ot(P),P.isRenderTargetTexture===!1&&P.isExternalTexture!==!0&&P.version>0&&q.__version!==P.version){const oe=P.image;if(oe===null)Ve("WebGLRenderer: Texture marked for update but no image data found.");else if(oe.complete===!1)Ve("WebGLRenderer: Texture marked for update but image is incomplete");else{mt(q,P,F);return}}else P.isExternalTexture&&(q.__webglTexture=P.sourceTexture?P.sourceTexture:null);t.bindTexture(i.TEXTURE_2D,q.__webglTexture,i.TEXTURE0+F)}function xe(P,F){const q=n.get(P);if(P.isRenderTargetTexture===!1&&P.version>0&&q.__version!==P.version){mt(q,P,F);return}else P.isExternalTexture&&(q.__webglTexture=P.sourceTexture?P.sourceTexture:null);t.bindTexture(i.TEXTURE_2D_ARRAY,q.__webglTexture,i.TEXTURE0+F)}function pe(P,F){const q=n.get(P);if(P.isRenderTargetTexture===!1&&P.version>0&&q.__version!==P.version){mt(q,P,F);return}t.bindTexture(i.TEXTURE_3D,q.__webglTexture,i.TEXTURE0+F)}function he(P,F){const q=n.get(P);if(P.version>0&&q.__version!==P.version){yt(q,P,F);return}t.bindTexture(i.TEXTURE_CUBE_MAP,q.__webglTexture,i.TEXTURE0+F)}const Se={[Ws]:i.REPEAT,[Hn]:i.CLAMP_TO_EDGE,[to]:i.MIRRORED_REPEAT},_t={[zt]:i.NEAREST,[Ql]:i.NEAREST_MIPMAP_NEAREST,[ir]:i.NEAREST_MIPMAP_LINEAR,[sn]:i.LINEAR,[ua]:i.LINEAR_MIPMAP_NEAREST,[ci]:i.LINEAR_MIPMAP_LINEAR},ke={[nd]:i.NEVER,[pc]:i.ALWAYS,[id]:i.LESS,[hc]:i.LEQUAL,[sd]:i.EQUAL,[fc]:i.GEQUAL,[rd]:i.GREATER,[ad]:i.NOTEQUAL};function at(P,F){if(F.type===Sn&&e.has("OES_texture_float_linear")===!1&&(F.magFilter===sn||F.magFilter===ua||F.magFilter===ir||F.magFilter===ci||F.minFilter===sn||F.minFilter===ua||F.minFilter===ir||F.minFilter===ci)&&Ve("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),i.texParameteri(P,i.TEXTURE_WRAP_S,Se[F.wrapS]),i.texParameteri(P,i.TEXTURE_WRAP_T,Se[F.wrapT]),(P===i.TEXTURE_3D||P===i.TEXTURE_2D_ARRAY)&&i.texParameteri(P,i.TEXTURE_WRAP_R,Se[F.wrapR]),i.texParameteri(P,i.TEXTURE_MAG_FILTER,_t[F.magFilter]),i.texParameteri(P,i.TEXTURE_MIN_FILTER,_t[F.minFilter]),F.compareFunction&&(i.texParameteri(P,i.TEXTURE_COMPARE_MODE,i.COMPARE_REF_TO_TEXTURE),i.texParameteri(P,i.TEXTURE_COMPARE_FUNC,ke[F.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(F.magFilter===zt||F.minFilter!==ir&&F.minFilter!==ci||F.type===Sn&&e.has("OES_texture_float_linear")===!1)return;if(F.anisotropy>1||n.get(F).__currentAnisotropy){const q=e.get("EXT_texture_filter_anisotropic");i.texParameterf(P,q.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(F.anisotropy,s.getMaxAnisotropy())),n.get(F).__currentAnisotropy=F.anisotropy}}}function rt(P,F){let q=!1;P.__webglInit===void 0&&(P.__webglInit=!0,F.addEventListener("dispose",y),B(F));const oe=F.source;let se=p.get(oe);se===void 0&&(se={},p.set(oe,se));const me=G(F);if(me!==P.__cacheKey){se[me]===void 0&&(se[me]={texture:i.createTexture(),usedTimes:0},a.memory.textures++,q=!0),se[me].usedTimes++;const ve=se[P.__cacheKey];ve!==void 0&&(se[P.__cacheKey].usedTimes--,ve.usedTimes===0&&L(F)),P.__cacheKey=me,P.__webglTexture=se[me].texture}return q}function Ge(P,F,q){return Math.floor(Math.floor(P/q)/F)}function pt(P,F,q,oe){const me=P.updateRanges;if(me.length===0)t.texSubImage2D(i.TEXTURE_2D,0,0,0,F.width,F.height,q,oe,F.data);else{me.sort((N,ie)=>N.start-ie.start);let ve=0;for(let N=1;N<me.length;N++){const ie=me[ve],j=me[N],Ce=ie.start+ie.count,de=Ge(j.start,F.width,4),Ee=Ge(ie.start,F.width,4);j.start<=Ce+1&&de===Ee&&Ge(j.start+j.count-1,F.width,4)===de?ie.count=Math.max(ie.count,j.start+j.count-ie.start):(++ve,me[ve]=j)}me.length=ve+1;const te=t.getParameter(i.UNPACK_ROW_LENGTH),ne=t.getParameter(i.UNPACK_SKIP_PIXELS),Ae=t.getParameter(i.UNPACK_SKIP_ROWS);t.pixelStorei(i.UNPACK_ROW_LENGTH,F.width);for(let N=0,ie=me.length;N<ie;N++){const j=me[N],Ce=Math.floor(j.start/4),de=Math.ceil(j.count/4),Ee=Ce%F.width,Ne=Math.floor(Ce/F.width),Ze=de,le=1;t.pixelStorei(i.UNPACK_SKIP_PIXELS,Ee),t.pixelStorei(i.UNPACK_SKIP_ROWS,Ne),t.texSubImage2D(i.TEXTURE_2D,0,Ee,Ne,Ze,le,q,oe,F.data)}P.clearUpdateRanges(),t.pixelStorei(i.UNPACK_ROW_LENGTH,te),t.pixelStorei(i.UNPACK_SKIP_PIXELS,ne),t.pixelStorei(i.UNPACK_SKIP_ROWS,Ae)}}function mt(P,F,q){let oe=i.TEXTURE_2D;(F.isDataArrayTexture||F.isCompressedArrayTexture)&&(oe=i.TEXTURE_2D_ARRAY),F.isData3DTexture&&(oe=i.TEXTURE_3D);const se=rt(P,F),me=F.source;t.bindTexture(oe,P.__webglTexture,i.TEXTURE0+q);const ve=n.get(me);if(me.version!==ve.__version||se===!0){if(t.activeTexture(i.TEXTURE0+q),(typeof ImageBitmap<"u"&&F.image instanceof ImageBitmap)===!1){const le=st.getPrimaries(st.workingColorSpace),Oe=F.colorSpace===oi?null:st.getPrimaries(F.colorSpace),Je=F.colorSpace===oi||le===Oe?i.NONE:i.BROWSER_DEFAULT_WEBGL;t.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,F.flipY),t.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,F.premultiplyAlpha),t.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,Je)}t.pixelStorei(i.UNPACK_ALIGNMENT,F.unpackAlignment);let ne=_(F.image,!1,s.maxTextureSize);ne=ze(F,ne);const Ae=r.convert(F.format,F.colorSpace),N=r.convert(F.type);let ie=v(F.internalFormat,Ae,N,F.normalized,F.colorSpace,F.isVideoTexture);at(oe,F);let j;const Ce=F.mipmaps,de=F.isVideoTexture!==!0,Ee=ve.__version===void 0||se===!0,Ne=me.dataReady,Ze=g(F,ne);if(F.isDepthTexture)ie=h(F.format===li,F.type),Ee&&(de?t.texStorage2D(i.TEXTURE_2D,1,ie,ne.width,ne.height):t.texImage2D(i.TEXTURE_2D,0,ie,ne.width,ne.height,0,Ae,N,null));else if(F.isDataTexture)if(Ce.length>0){de&&Ee&&t.texStorage2D(i.TEXTURE_2D,Ze,ie,Ce[0].width,Ce[0].height);for(let le=0,Oe=Ce.length;le<Oe;le++)j=Ce[le],de?Ne&&t.texSubImage2D(i.TEXTURE_2D,le,0,0,j.width,j.height,Ae,N,j.data):t.texImage2D(i.TEXTURE_2D,le,ie,j.width,j.height,0,Ae,N,j.data);F.generateMipmaps=!1}else de?(Ee&&t.texStorage2D(i.TEXTURE_2D,Ze,ie,ne.width,ne.height),Ne&&pt(F,ne,Ae,N)):t.texImage2D(i.TEXTURE_2D,0,ie,ne.width,ne.height,0,Ae,N,ne.data);else if(F.isCompressedTexture)if(F.isCompressedArrayTexture){de&&Ee&&t.texStorage3D(i.TEXTURE_2D_ARRAY,Ze,ie,Ce[0].width,Ce[0].height,ne.depth);for(let le=0,Oe=Ce.length;le<Oe;le++)if(j=Ce[le],F.format!==bn)if(Ae!==null)if(de){if(Ne)if(F.layerUpdates.size>0){const Je=ox(j.width,j.height,F.format,F.type);for(const Me of F.layerUpdates){const ut=j.data.subarray(Me*Je/j.data.BYTES_PER_ELEMENT,(Me+1)*Je/j.data.BYTES_PER_ELEMENT);t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,le,0,0,Me,j.width,j.height,1,Ae,ut)}}else t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,le,0,0,0,j.width,j.height,ne.depth,Ae,j.data)}else t.compressedTexImage3D(i.TEXTURE_2D_ARRAY,le,ie,j.width,j.height,ne.depth,0,j.data,0,0);else Ve("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else de?Ne&&t.texSubImage3D(i.TEXTURE_2D_ARRAY,le,0,0,0,j.width,j.height,ne.depth,Ae,N,j.data):t.texImage3D(i.TEXTURE_2D_ARRAY,le,ie,j.width,j.height,ne.depth,0,Ae,N,j.data);F.layerUpdates.size>0&&F.clearLayerUpdates()}else{de&&Ee&&t.texStorage2D(i.TEXTURE_2D,Ze,ie,Ce[0].width,Ce[0].height);for(let le=0,Oe=Ce.length;le<Oe;le++)j=Ce[le],F.format!==bn?Ae!==null?de?Ne&&t.compressedTexSubImage2D(i.TEXTURE_2D,le,0,0,j.width,j.height,Ae,j.data):t.compressedTexImage2D(i.TEXTURE_2D,le,ie,j.width,j.height,0,j.data):Ve("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):de?Ne&&t.texSubImage2D(i.TEXTURE_2D,le,0,0,j.width,j.height,Ae,N,j.data):t.texImage2D(i.TEXTURE_2D,le,ie,j.width,j.height,0,Ae,N,j.data)}else if(F.isDataArrayTexture)if(de){if(Ee&&t.texStorage3D(i.TEXTURE_2D_ARRAY,Ze,ie,ne.width,ne.height,ne.depth),Ne)if(F.layerUpdates.size>0){const le=ox(ne.width,ne.height,F.format,F.type);for(const Oe of F.layerUpdates){const Je=ne.data.subarray(Oe*le/ne.data.BYTES_PER_ELEMENT,(Oe+1)*le/ne.data.BYTES_PER_ELEMENT);t.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,Oe,ne.width,ne.height,1,Ae,N,Je)}F.clearLayerUpdates()}else t.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,0,ne.width,ne.height,ne.depth,Ae,N,ne.data)}else t.texImage3D(i.TEXTURE_2D_ARRAY,0,ie,ne.width,ne.height,ne.depth,0,Ae,N,ne.data);else if(F.isData3DTexture)de?(Ee&&t.texStorage3D(i.TEXTURE_3D,Ze,ie,ne.width,ne.height,ne.depth),Ne&&t.texSubImage3D(i.TEXTURE_3D,0,0,0,0,ne.width,ne.height,ne.depth,Ae,N,ne.data)):t.texImage3D(i.TEXTURE_3D,0,ie,ne.width,ne.height,ne.depth,0,Ae,N,ne.data);else if(F.isFramebufferTexture){if(Ee)if(de)t.texStorage2D(i.TEXTURE_2D,Ze,ie,ne.width,ne.height);else{let le=ne.width,Oe=ne.height;for(let Je=0;Je<Ze;Je++)t.texImage2D(i.TEXTURE_2D,Je,ie,le,Oe,0,Ae,N,null),le>>=1,Oe>>=1}}else if(F.isHTMLTexture){if("texElementImage2D"in i){const le=i.canvas;if(le.hasAttribute("layoutsubtree")||le.setAttribute("layoutsubtree","true"),ne.parentNode!==le){le.appendChild(ne),d.add(F),le.onpaint=Oe=>{const Je=Oe.changedElements;for(const Me of d)Je.includes(Me.image)&&(Me.needsUpdate=!0)},le.requestPaint();return}if(i.texElementImage2D.length===3)i.texElementImage2D(i.TEXTURE_2D,i.RGBA8,ne);else{const Je=i.RGBA,Me=i.RGBA,ut=i.UNSIGNED_BYTE;i.texElementImage2D(i.TEXTURE_2D,0,Je,Me,ut,ne)}i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE)}}else if(Ce.length>0){if(de&&Ee){const le=We(Ce[0]);t.texStorage2D(i.TEXTURE_2D,Ze,ie,le.width,le.height)}for(let le=0,Oe=Ce.length;le<Oe;le++)j=Ce[le],de?Ne&&t.texSubImage2D(i.TEXTURE_2D,le,0,0,Ae,N,j):t.texImage2D(i.TEXTURE_2D,le,ie,Ae,N,j);F.generateMipmaps=!1}else if(de){if(Ee){const le=We(ne);t.texStorage2D(i.TEXTURE_2D,Ze,ie,le.width,le.height)}Ne&&t.texSubImage2D(i.TEXTURE_2D,0,0,0,Ae,N,ne)}else t.texImage2D(i.TEXTURE_2D,0,ie,Ae,N,ne);b(F)&&F.mipmapsAutoUpdate===!0&&C(oe),ve.__version=me.version,F.onUpdate&&F.onUpdate(F)}P.__version=F.version}function yt(P,F,q){if(F.image.length!==6)return;const oe=rt(P,F),se=F.source;t.bindTexture(i.TEXTURE_CUBE_MAP,P.__webglTexture,i.TEXTURE0+q);const me=n.get(se);if(se.version!==me.__version||oe===!0){t.activeTexture(i.TEXTURE0+q);const ve=st.getPrimaries(st.workingColorSpace),te=F.colorSpace===oi?null:st.getPrimaries(F.colorSpace),ne=F.colorSpace===oi||ve===te?i.NONE:i.BROWSER_DEFAULT_WEBGL;t.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,F.flipY),t.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,F.premultiplyAlpha),t.pixelStorei(i.UNPACK_ALIGNMENT,F.unpackAlignment),t.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,ne);const Ae=F.isCompressedTexture||F.image[0].isCompressedTexture,N=F.image[0]&&F.image[0].isDataTexture,ie=[];for(let Me=0;Me<6;Me++)!Ae&&!N?ie[Me]=_(F.image[Me],!0,s.maxCubemapSize):ie[Me]=N?F.image[Me].image:F.image[Me],ie[Me]=ze(F,ie[Me]);const j=ie[0],Ce=r.convert(F.format,F.colorSpace),de=r.convert(F.type);let Ee=v(F.internalFormat,Ce,de,F.normalized,F.colorSpace);const Ne=F.isVideoTexture!==!0,Ze=me.__version===void 0||oe===!0,le=se.dataReady;let Oe=g(F,j);at(i.TEXTURE_CUBE_MAP,F);let Je;if(F.isDepthTexture){if(Ee=h(F.format===li,F.type),Ze)if(Ne)t.texStorage2D(i.TEXTURE_CUBE_MAP,1,Ee,j.width,j.height);else for(let Me=0;Me<6;Me++)t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Me,0,Ee,j.width,j.height,0,Ce,de,null)}else if(Ae){Ne&&Ze&&t.texStorage2D(i.TEXTURE_CUBE_MAP,Oe,Ee,j.width,j.height);for(let Me=0;Me<6;Me++){Je=ie[Me].mipmaps;for(let ut=0;ut<Je.length;ut++){const kt=Je[ut];F.format!==bn?Ce!==null?Ne?le&&t.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Me,ut,0,0,kt.width,kt.height,Ce,kt.data):t.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Me,ut,Ee,kt.width,kt.height,0,kt.data):Ve("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):Ne?le&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Me,ut,0,0,kt.width,kt.height,Ce,de,kt.data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Me,ut,Ee,kt.width,kt.height,0,Ce,de,kt.data)}}}else{if(Je=F.mipmaps,Ne&&Ze){Je.length>0&&Oe++;const Me=We(ie[0]);t.texStorage2D(i.TEXTURE_CUBE_MAP,Oe,Ee,Me.width,Me.height)}for(let Me=0;Me<6;Me++)if(N){Ne?le&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Me,0,0,0,ie[Me].width,ie[Me].height,Ce,de,ie[Me].data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Me,0,Ee,ie[Me].width,ie[Me].height,0,Ce,de,ie[Me].data);for(let ut=0;ut<Je.length;ut++){const Kn=Je[ut].image[Me].image;Ne?le&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Me,ut+1,0,0,Kn.width,Kn.height,Ce,de,Kn.data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Me,ut+1,Ee,Kn.width,Kn.height,0,Ce,de,Kn.data)}}else{Ne?le&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Me,0,0,0,Ce,de,ie[Me]):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Me,0,Ee,Ce,de,ie[Me]);for(let ut=0;ut<Je.length;ut++){const kt=Je[ut];Ne?le&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Me,ut+1,0,0,Ce,de,kt.image[Me]):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Me,ut+1,Ee,Ce,de,kt.image[Me])}}}b(F)&&F.mipmapsAutoUpdate===!0&&C(i.TEXTURE_CUBE_MAP),me.__version=se.version,F.onUpdate&&F.onUpdate(F)}P.__version=F.version}function k(P,F,q,oe,se,me){const ve=r.convert(q.format,q.colorSpace),te=r.convert(q.type),ne=v(q.internalFormat,ve,te,q.normalized,q.colorSpace),Ae=n.get(F),N=n.get(q);if(N.__renderTarget=F,!Ae.__hasExternalTextures){const ie=Math.max(1,F.width>>me),j=Math.max(1,F.height>>me);se===i.TEXTURE_3D||se===i.TEXTURE_2D_ARRAY?t.texImage3D(se,me,ne,ie,j,F.depth,0,ve,te,null):t.texImage2D(se,me,ne,ie,j,0,ve,te,null)}t.bindFramebuffer(i.FRAMEBUFFER,P),ce(F)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,oe,se,N.__webglTexture,0,Ue(F)):(se===i.TEXTURE_2D||se>=i.TEXTURE_CUBE_MAP_POSITIVE_X&&se<=i.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&i.framebufferTexture2D(i.FRAMEBUFFER,oe,se,N.__webglTexture,me),t.bindFramebuffer(i.FRAMEBUFFER,null)}function Y(P,F,q){if(i.bindRenderbuffer(i.RENDERBUFFER,P),F.depthBuffer){const oe=F.depthTexture,se=oe&&oe.isDepthTexture?oe.type:null,me=h(F.stencilBuffer,se),ve=F.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;ce(F)?o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,Ue(F),me,F.width,F.height):q?i.renderbufferStorageMultisample(i.RENDERBUFFER,Ue(F),me,F.width,F.height):i.renderbufferStorage(i.RENDERBUFFER,me,F.width,F.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,ve,i.RENDERBUFFER,P)}else{const oe=F.textures;for(let se=0;se<oe.length;se++){const me=oe[se],ve=r.convert(me.format,me.colorSpace),te=r.convert(me.type),ne=v(me.internalFormat,ve,te,me.normalized,me.colorSpace);ce(F)?o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,Ue(F),ne,F.width,F.height):q?i.renderbufferStorageMultisample(i.RENDERBUFFER,Ue(F),ne,F.width,F.height):i.renderbufferStorage(i.RENDERBUFFER,ne,F.width,F.height)}}i.bindRenderbuffer(i.RENDERBUFFER,null)}function Q(P,F,q){const oe=F.isWebGLCubeRenderTarget===!0;if(t.bindFramebuffer(i.FRAMEBUFFER,P),!(F.depthTexture&&F.depthTexture.isDepthTexture))throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");const se=n.get(F.depthTexture);se.__renderTarget=F;const me=oe?F.depthTexture.image[0]:F.depthTexture.image;(!se.__webglTexture||me.width!==F.width||me.height!==F.height)&&(me.width=F.width,me.height=F.height,F.depthTexture.needsUpdate=!0),oe?he(F.depthTexture,0):ae(F.depthTexture,0);const ve=se.__webglTexture,te=Ue(F),ne=oe?i.TEXTURE_CUBE_MAP_POSITIVE_X+q:i.TEXTURE_2D,Ae=F.depthTexture.format===li?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;if(F.depthTexture.format===mi)ce(F)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,Ae,ne,ve,0,te):i.framebufferTexture2D(i.FRAMEBUFFER,Ae,ne,ve,0);else if(F.depthTexture.format===li)ce(F)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,Ae,ne,ve,0,te):i.framebufferTexture2D(i.FRAMEBUFFER,Ae,ne,ve,0);else throw new Error("THREE.WebGLTextures: Unknown depthTexture format.")}function ee(P){const F=n.get(P),q=P.isWebGLCubeRenderTarget===!0;if(F.__boundDepthTexture!==P.depthTexture){const oe=P.depthTexture;if(F.__depthDisposeCallback&&F.__depthDisposeCallback(),oe){const se=()=>{delete F.__boundDepthTexture,delete F.__depthDisposeCallback,oe.removeEventListener("dispose",se)};oe.addEventListener("dispose",se),F.__depthDisposeCallback=se}F.__boundDepthTexture=oe}if(P.depthTexture&&!F.__autoAllocateDepthBuffer)if(q)for(let oe=0;oe<6;oe++)Q(F.__webglFramebuffer[oe],P,oe);else P.texture.mipmaps.length>0?Q(F.__webglFramebuffer[0],P,0):Q(F.__webglFramebuffer,P,0);else if(q){F.__webglDepthbuffer=[];for(let oe=0;oe<6;oe++)if(t.bindFramebuffer(i.FRAMEBUFFER,F.__webglFramebuffer[oe]),F.__webglDepthbuffer[oe]===void 0)F.__webglDepthbuffer[oe]=i.createRenderbuffer(),Y(F.__webglDepthbuffer[oe],P,!1);else{const se=P.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,me=F.__webglDepthbuffer[oe];i.bindRenderbuffer(i.RENDERBUFFER,me),i.framebufferRenderbuffer(i.FRAMEBUFFER,se,i.RENDERBUFFER,me)}}else if(P.texture.mipmaps.length>0?t.bindFramebuffer(i.FRAMEBUFFER,F.__webglFramebuffer[0]):t.bindFramebuffer(i.FRAMEBUFFER,F.__webglFramebuffer),F.__webglDepthbuffer===void 0)F.__webglDepthbuffer=i.createRenderbuffer(),Y(F.__webglDepthbuffer,P,!1);else{const se=P.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,me=F.__webglDepthbuffer;i.bindRenderbuffer(i.RENDERBUFFER,me),i.framebufferRenderbuffer(i.FRAMEBUFFER,se,i.RENDERBUFFER,me)}t.bindFramebuffer(i.FRAMEBUFFER,null)}function De(P,F,q){const oe=n.get(P);F!==void 0&&k(oe.__webglFramebuffer,P,P.texture,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,0),q!==void 0&&ee(P)}function He(P){const F=P.texture,q=n.get(P),oe=n.get(F);P.addEventListener("dispose",w),B(P);const se=P.textures,me=P.isWebGLCubeRenderTarget===!0,ve=se.length>1;if(ve||(oe.__webglTexture===void 0&&(oe.__webglTexture=i.createTexture()),oe.__version=F.version,a.memory.textures++),me){q.__webglFramebuffer=[];for(let te=0;te<6;te++)if(F.mipmaps.length>0){q.__webglFramebuffer[te]=[];for(let ne=0;ne<F.mipmaps.length;ne++)q.__webglFramebuffer[te][ne]=i.createFramebuffer()}else q.__webglFramebuffer[te]=i.createFramebuffer()}else{if(F.mipmaps.length>0){q.__webglFramebuffer=[];for(let te=0;te<F.mipmaps.length;te++)q.__webglFramebuffer[te]=i.createFramebuffer()}else q.__webglFramebuffer=i.createFramebuffer();if(ve)for(let te=0,ne=se.length;te<ne;te++){const Ae=n.get(se[te]);Ae.__webglTexture===void 0&&(Ae.__webglTexture=i.createTexture(),a.memory.textures++)}if(P.samples>0&&ce(P)===!1){q.__webglMultisampledFramebuffer=i.createFramebuffer(),q.__webglColorRenderbuffer=[],t.bindFramebuffer(i.FRAMEBUFFER,q.__webglMultisampledFramebuffer);for(let te=0;te<se.length;te++){const ne=se[te];q.__webglColorRenderbuffer[te]=i.createRenderbuffer(),i.bindRenderbuffer(i.RENDERBUFFER,q.__webglColorRenderbuffer[te]);const Ae=r.convert(ne.format,ne.colorSpace),N=r.convert(ne.type),ie=v(ne.internalFormat,Ae,N,ne.normalized,ne.colorSpace,P.isXRRenderTarget===!0),j=Ue(P);i.renderbufferStorageMultisample(i.RENDERBUFFER,j,ie,P.width,P.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+te,i.RENDERBUFFER,q.__webglColorRenderbuffer[te])}i.bindRenderbuffer(i.RENDERBUFFER,null),P.depthBuffer&&(q.__webglDepthRenderbuffer=i.createRenderbuffer(),Y(q.__webglDepthRenderbuffer,P,!0)),t.bindFramebuffer(i.FRAMEBUFFER,null)}}if(me){t.bindTexture(i.TEXTURE_CUBE_MAP,oe.__webglTexture),at(i.TEXTURE_CUBE_MAP,F);for(let te=0;te<6;te++)if(F.mipmaps.length>0)for(let ne=0;ne<F.mipmaps.length;ne++)k(q.__webglFramebuffer[te][ne],P,F,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+te,ne);else k(q.__webglFramebuffer[te],P,F,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+te,0);b(F)?C(i.TEXTURE_CUBE_MAP):F.mipmaps.length>0&&i.texParameteri(i.TEXTURE_CUBE_MAP,i.TEXTURE_MAX_LEVEL,F.mipmaps.length-1),t.unbindTexture()}else if(ve){for(let te=0,ne=se.length;te<ne;te++){const Ae=se[te],N=n.get(Ae);let ie=i.TEXTURE_2D;(P.isWebGL3DRenderTarget||P.isWebGLArrayRenderTarget)&&(ie=P.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),t.bindTexture(ie,N.__webglTexture),at(ie,Ae),k(q.__webglFramebuffer,P,Ae,i.COLOR_ATTACHMENT0+te,ie,0),b(Ae)&&C(ie)}t.unbindTexture()}else{let te=i.TEXTURE_2D;if((P.isWebGL3DRenderTarget||P.isWebGLArrayRenderTarget)&&(te=P.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),t.bindTexture(te,oe.__webglTexture),at(te,F),F.mipmaps.length>0)for(let ne=0;ne<F.mipmaps.length;ne++)k(q.__webglFramebuffer[ne],P,F,i.COLOR_ATTACHMENT0,te,ne);else k(q.__webglFramebuffer,P,F,i.COLOR_ATTACHMENT0,te,0);b(F)?C(te):F.mipmaps.length>0&&i.texParameteri(te,i.TEXTURE_MAX_LEVEL,F.mipmaps.length-1),t.unbindTexture()}P.depthBuffer&&ee(P)}function U(P){const F=P.textures;for(let q=0,oe=F.length;q<oe;q++){const se=F[q];if(b(se)&&se.mipmapsAutoUpdate===!0){const me=D(P),ve=n.get(se).__webglTexture;t.bindTexture(me,ve),C(me),t.unbindTexture()}}}const Ie=[];function ge(P){if(P.samples>0){if(ce(P)===!1){const F=P.textures,q=P.width,oe=P.height;let se=i.COLOR_BUFFER_BIT;const me=P.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,ve=n.get(P),te=F.length>1;if(te)for(let Ae=0;Ae<F.length;Ae++)t.bindFramebuffer(i.FRAMEBUFFER,ve.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+Ae,i.RENDERBUFFER,null),t.bindFramebuffer(i.FRAMEBUFFER,ve.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+Ae,i.TEXTURE_2D,null,0);t.bindFramebuffer(i.READ_FRAMEBUFFER,ve.__webglMultisampledFramebuffer),P.texture.mipmaps.length>0?t.bindFramebuffer(i.DRAW_FRAMEBUFFER,ve.__webglFramebuffer[0]):t.bindFramebuffer(i.DRAW_FRAMEBUFFER,ve.__webglFramebuffer);for(let Ae=0;Ae<F.length;Ae++){if(P.resolveDepthBuffer&&(P.depthBuffer&&(se|=i.DEPTH_BUFFER_BIT),P.stencilBuffer&&P.resolveStencilBuffer&&(se|=i.STENCIL_BUFFER_BIT)),te){i.framebufferRenderbuffer(i.READ_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.RENDERBUFFER,ve.__webglColorRenderbuffer[Ae]);const N=n.get(F[Ae]).__webglTexture;i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,N,0)}i.blitFramebuffer(0,0,q,oe,0,0,q,oe,se,i.NEAREST),x===!0&&(Ie.length=0,Ie.push(i.COLOR_ATTACHMENT0+Ae),P.depthBuffer&&P.storeMultisampledDepthBuffer===!1&&Ie.push(me),i.invalidateFramebuffer(i.READ_FRAMEBUFFER,Ie))}if(t.bindFramebuffer(i.READ_FRAMEBUFFER,null),t.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),te)for(let Ae=0;Ae<F.length;Ae++){t.bindFramebuffer(i.FRAMEBUFFER,ve.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+Ae,i.RENDERBUFFER,ve.__webglColorRenderbuffer[Ae]);const N=n.get(F[Ae]).__webglTexture;t.bindFramebuffer(i.FRAMEBUFFER,ve.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+Ae,i.TEXTURE_2D,N,0)}t.bindFramebuffer(i.DRAW_FRAMEBUFFER,ve.__webglMultisampledFramebuffer)}else if(P.depthBuffer&&P.storeMultisampledDepthBuffer===!1&&x){const F=P.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,[F])}}}function Ue(P){return Math.min(s.maxSamples,P.samples)}function ce(P){const F=n.get(P);return P.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&F.__useRenderToTexture!==!1}function ot(P){const F=a.render.frame;l.get(P)!==F&&(l.set(P,F),P.update())}function ze(P,F){const q=P.colorSpace,oe=P.format,se=P.type;return P.isCompressedTexture===!0||P.isVideoTexture===!0||q!==zr&&q!==oi&&(st.getTransfer(q)===ht?(oe!==bn||se!==xn)&&Ve("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):lt("WebGLTextures: Unsupported texture color space:",q)),F}function We(P){return typeof HTMLImageElement<"u"&&P instanceof HTMLImageElement?(c.width=P.naturalWidth||P.width,c.height=P.naturalHeight||P.height):typeof VideoFrame<"u"&&P instanceof VideoFrame?(c.width=P.displayWidth,c.height=P.displayHeight):(c.width=P.width,c.height=P.height),c}this.allocateTextureUnit=ue,this.resetTextureUnits=W,this.getTextureUnits=V,this.setTextureUnits=re,this.setTexture2D=ae,this.setTexture2DArray=xe,this.setTexture3D=pe,this.setTextureCube=he,this.rebindTextures=De,this.setupRenderTarget=He,this.updateRenderTargetMipmap=U,this.updateMultisampleRenderTarget=ge,this.setupDepthRenderbuffer=ee,this.setupFrameBufferTexture=k,this.useMultisampledRTT=ce,this.dispose=I}function Nm(i,e){function t(n,s=oi){let r;const a=st.getTransfer(s);if(n===xn)return i.UNSIGNED_BYTE;if(n===Xo)return i.UNSIGNED_SHORT_4_4_4_4;if(n===qo)return i.UNSIGNED_SHORT_5_5_5_1;if(n===xc)return i.UNSIGNED_INT_5_9_9_9_REV;if(n===cc)return i.UNSIGNED_INT_10F_11F_11F_REV;if(n===ac)return i.BYTE;if(n===oc)return i.SHORT;if(n===$s)return i.UNSIGNED_SHORT;if(n===$o)return i.INT;if(n===Pn)return i.UNSIGNED_INT;if(n===Sn)return i.FLOAT;if(n===Rn)return i.HALF_FLOAT;if(n===lc)return i.ALPHA;if(n===dc)return i.RGB;if(n===bn)return i.RGBA;if(n===mi)return i.DEPTH_COMPONENT;if(n===li)return i.DEPTH_STENCIL;if(n===uc)return i.RED;if(n===Yo)return i.RED_INTEGER;if(n===wi)return i.RG;if(n===Ko)return i.RG_INTEGER;if(n===Jo)return i.RGBA_INTEGER;if(n===br||n===wr||n===Tr||n===Pr)if(a===ht)if(r=e.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===br)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===wr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===Tr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===Pr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=e.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===br)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===wr)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===Tr)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===Pr)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===no||n===io||n===so||n===ro)if(r=e.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===no)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===io)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===so)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===ro)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===ao||n===oo||n===xo||n===co||n===lo||n===Ur||n===uo)if(r=e.get("WEBGL_compressed_texture_etc"),r!==null){if(n===ao||n===oo)return a===ht?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===xo)return a===ht?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC;if(n===co)return r.COMPRESSED_R11_EAC;if(n===lo)return r.COMPRESSED_SIGNED_R11_EAC;if(n===Ur)return r.COMPRESSED_RG11_EAC;if(n===uo)return r.COMPRESSED_SIGNED_RG11_EAC}else return null;if(n===ho||n===fo||n===po||n===mo||n===Eo||n===go||n===Ao||n===Co||n===_o||n===vo||n===Bo||n===Do||n===Mo||n===Fo)if(r=e.get("WEBGL_compressed_texture_astc"),r!==null){if(n===ho)return a===ht?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===fo)return a===ht?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===po)return a===ht?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===mo)return a===ht?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===Eo)return a===ht?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===go)return a===ht?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===Ao)return a===ht?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===Co)return a===ht?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===_o)return a===ht?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===vo)return a===ht?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===Bo)return a===ht?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===Do)return a===ht?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===Mo)return a===ht?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===Fo)return a===ht?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===yo||n===So||n===bo)if(r=e.get("EXT_texture_compression_bptc"),r!==null){if(n===yo)return a===ht?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===So)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===bo)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===wo||n===To||n===Or||n===Po)if(r=e.get("EXT_texture_compression_rgtc"),r!==null){if(n===wo)return r.COMPRESSED_RED_RGTC1_EXT;if(n===To)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===Or)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===Po)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===xs?i.UNSIGNED_INT_24_8:i[n]!==void 0?i[n]:null}return{convert:t}}const Um=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,Om=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`;class zm{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){const n=new Fc(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){const t=e.cameras[0].viewport,n=new Ti({vertexShader:Um,fragmentShader:Om,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new $e(new ls(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}}class Gm extends ki{constructor(e,t){super();const n=this;let s=null,r=1,a=null,o="local-floor",x=1,c=null,l=null,d=null,u=null,p=null,E=null;const A=typeof XRWebGLBinding<"u",f=new zm,m={},_=t.getContextAttributes();let b=null,C=null;const D=[],v=[],h=new Ke;let g=null,B=null;const M=new Qt;M.viewport=new Dt;const y=new Qt;y.viewport=new Dt;const w=[M,y],R=new Kd;let T=null,I=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(G){let ae=D[G];return ae===void 0&&(ae=new _a,D[G]=ae),ae.getTargetRaySpace()},this.getControllerGrip=function(G){let ae=D[G];return ae===void 0&&(ae=new _a,D[G]=ae),ae.getGripSpace()},this.getHand=function(G){let ae=D[G];return ae===void 0&&(ae=new _a,D[G]=ae),ae.getHandSpace()};function z(G){const ae=v.indexOf(G.inputSource);if(ae===-1)return;const xe=D[ae];xe!==void 0&&(xe.update(G.inputSource,G.frame,c||a),xe.dispatchEvent({type:G.type,data:G.inputSource}))}function L(){s.removeEventListener("select",z),s.removeEventListener("selectstart",z),s.removeEventListener("selectend",z),s.removeEventListener("squeeze",z),s.removeEventListener("squeezestart",z),s.removeEventListener("squeezeend",z),s.removeEventListener("end",L),s.removeEventListener("inputsourceschange",J);for(let G=0;G<D.length;G++){const ae=v[G];ae!==null&&(v[G]=null,D[G].disconnect(ae))}T=null,I=null,f.reset();for(const G in m)delete m[G];if(e.setRenderTarget(b),p=null,u=null,d=null,s=null,C=null,ue.stop(),n.isPresenting=!1,e.setPixelRatio(g),e.setSize(h.width,h.height,!1),B!==null){const G=B.camera;G.fov=B.fov,G.zoom=B.zoom,G.updateProjectionMatrix(),B=null}n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(G){r=G,n.isPresenting===!0&&Ve("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(G){o=G,n.isPresenting===!0&&Ve("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(G){c=G},this.getBaseLayer=function(){return u!==null?u:p},this.getBinding=function(){return d===null&&A&&(d=new XRWebGLBinding(s,t)),d},this.getFrame=function(){return E},this.getSession=function(){return s},this.setSession=async function(G){if(s=G,s!==null){if(b=e.getRenderTarget(),s.addEventListener("select",z),s.addEventListener("selectstart",z),s.addEventListener("selectend",z),s.addEventListener("squeeze",z),s.addEventListener("squeezestart",z),s.addEventListener("squeezeend",z),s.addEventListener("end",L),s.addEventListener("inputsourceschange",J),_.xrCompatible!==!0&&await t.makeXRCompatible(),g=e.getPixelRatio(),e.getSize(h),A&&"createProjectionLayer"in XRWebGLBinding.prototype){let xe=null,pe=null,he=null;_.depth&&(he=_.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,xe=_.stencil?li:mi,pe=_.stencil?xs:Pn);const Se={colorFormat:t.RGBA8,depthFormat:he,scaleFactor:r};d=this.getBinding(),u=d.createProjectionLayer(Se),s.updateRenderState({layers:[u]}),e.setPixelRatio(1),e.setSize(u.textureWidth,u.textureHeight,!1),C=new Tn(u.textureWidth,u.textureHeight,{format:bn,type:xn,depthTexture:new cs(u.textureWidth,u.textureHeight,pe,void 0,void 0,void 0,void 0,void 0,void 0,xe),stencilBuffer:_.stencil,colorSpace:e.outputColorSpace,samples:_.antialias?4:0,resolveDepthBuffer:u.ignoreDepthValues===!1,resolveStencilBuffer:u.ignoreDepthValues===!1,storeMultisampledDepthBuffer:u.ignoreDepthValues===!1,storeMultisampledStencilBuffer:u.ignoreDepthValues===!1})}else{const xe={antialias:_.antialias,alpha:!0,depth:_.depth,stencil:_.stencil,framebufferScaleFactor:r};p=new XRWebGLLayer(s,t,xe),s.updateRenderState({baseLayer:p}),e.setPixelRatio(1),e.setSize(p.framebufferWidth,p.framebufferHeight,!1),C=new Tn(p.framebufferWidth,p.framebufferHeight,{format:bn,type:xn,colorSpace:e.outputColorSpace,stencilBuffer:_.stencil,resolveDepthBuffer:p.ignoreDepthValues===!1,resolveStencilBuffer:p.ignoreDepthValues===!1,storeMultisampledDepthBuffer:p.ignoreDepthValues===!1,storeMultisampledStencilBuffer:p.ignoreDepthValues===!1})}C.isXRRenderTarget=!0,this.setFoveation(x),c=null,a=await s.requestReferenceSpace(o),ue.setContext(s),ue.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return f.getDepthTexture()};function J(G){for(let ae=0;ae<G.removed.length;ae++){const xe=G.removed[ae],pe=v.indexOf(xe);pe>=0&&(v[pe]=null,D[pe].disconnect(xe))}for(let ae=0;ae<G.added.length;ae++){const xe=G.added[ae];let pe=v.indexOf(xe);if(pe===-1){for(let Se=0;Se<D.length;Se++)if(Se>=v.length){v.push(xe),pe=Se;break}else if(v[Se]===null){v[Se]=xe,pe=Se;break}if(pe===-1)break}const he=D[pe];he&&he.connect(xe)}}function $(G,ae){ae===null?G.matrixWorld.copy(G.matrix):G.matrixWorld.multiplyMatrices(ae.matrixWorld,G.matrix),G.matrixWorldInverse.copy(G.matrixWorld).invert()}this.updateCamera=function(G){if(s===null)return;let ae=G.near,xe=G.far;f.texture!==null&&(f.depthNear>0&&(ae=f.depthNear),f.depthFar>0&&(xe=f.depthFar)),R.near=y.near=M.near=ae,R.far=y.far=M.far=xe,(T!==R.near||I!==R.far)&&(s.updateRenderState({depthNear:R.near,depthFar:R.far}),T=R.near,I=R.far),R.layers.mask=G.layers.mask|6,M.layers.mask=R.layers.mask&-5,y.layers.mask=R.layers.mask&-3;const pe=G.parent,he=R.cameras;$(R,pe);for(let Se=0;Se<he.length;Se++)$(he[Se],pe);R.projectionMatrix.copy(M.projectionMatrix),R.projectionMatrixInverse.copy(M.projectionMatrixInverse),B===null&&G.isPerspectiveCamera&&(B={camera:G,fov:G.fov,zoom:G.zoom}),W(G,R,pe)};function W(G,ae,xe){xe===null?G.matrix.copy(ae.matrixWorld):(G.matrix.copy(xe.matrixWorld),G.matrix.invert(),G.matrix.multiply(ae.matrixWorld)),G.matrix.decompose(G.position,G.quaternion,G.scale),G.updateMatrixWorld(!0),G.projectionMatrix.copy(ae.projectionMatrix),G.projectionMatrixInverse.copy(ae.projectionMatrixInverse),G.isPerspectiveCamera&&(G.fov=Vr*2*Math.atan(1/G.projectionMatrix.elements[5]),G.zoom=1)}this.getCamera=function(){return R},this.getFoveation=function(){if(!(u===null&&p===null))return x},this.setFoveation=function(G){x=G,u!==null&&(u.fixedFoveation=G),p!==null&&p.fixedFoveation!==void 0&&(p.fixedFoveation=G)},this.hasDepthSensing=function(){return f.texture!==null},this.getDepthSensingMesh=function(){return f.getMesh(R)},this.getCameraTexture=function(G){return m[G]};let V=null;function re(G,ae){if(l=ae.getViewerPose(c||a),E=ae,l!==null){const xe=l.views;p!==null&&(e.setRenderTargetFramebuffer(C,p.framebuffer),e.setRenderTarget(C));let pe=!1;xe.length!==R.cameras.length&&(R.cameras.length=0,pe=!0);for(let ke=0;ke<xe.length;ke++){const at=xe[ke];let rt=null;if(p!==null)rt=p.getViewport(at);else{const pt=d.getViewSubImage(u,at);rt=pt.viewport,ke===0&&(e.setRenderTargetTextures(C,pt.colorTexture,pt.depthStencilTexture),e.setRenderTarget(C))}let Ge=w[ke];Ge===void 0&&(Ge=new Qt,Ge.layers.enable(ke),Ge.viewport=new Dt,w[ke]=Ge),Ge.matrix.fromArray(at.transform.matrix),Ge.matrix.decompose(Ge.position,Ge.quaternion,Ge.scale),Ge.projectionMatrix.fromArray(at.projectionMatrix),Ge.projectionMatrixInverse.copy(Ge.projectionMatrix).invert(),Ge.viewport.set(rt.x,rt.y,rt.width,rt.height),ke===0&&(R.matrix.copy(Ge.matrix),R.matrix.decompose(R.position,R.quaternion,R.scale)),pe===!0&&R.cameras.push(Ge)}const he=s.enabledFeatures;if(he&&he.includes("depth-sensing")&&s.depthUsage=="gpu-optimized"&&A){d=n.getBinding();const ke=d.getDepthInformation(xe[0]);ke&&ke.isValid&&ke.texture&&f.init(ke,s.renderState)}if(he&&he.includes("camera-access")&&A){e.state.unbindTexture(),d=n.getBinding();for(let ke=0;ke<xe.length;ke++){const at=xe[ke].camera;if(at){let rt=m[at];rt||(rt=new Fc,m[at]=rt);const Ge=d.getCameraImage(at);rt.sourceTexture=Ge}}}}for(let xe=0;xe<D.length;xe++){const pe=v[xe],he=D[xe];pe!==null&&he!==void 0&&he.update(pe,ae,c||a)}V&&V(G,ae),ae.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:ae}),E=null}const ue=new Rc;ue.setAnimationLoop(re),this.setAnimationLoop=function(G){V=G},this.dispose=function(){}}}const Hm=new vt,Vc=new Xe;Vc.set(-1,0,0,0,1,0,0,0,1);function Vm(i,e){function t(f,m){f.matrixAutoUpdate===!0&&f.updateMatrix(),m.value.copy(f.matrix)}function n(f,m){m.color.getRGB(f.fogColor.value,yc(i)),m.isFog?(f.fogNear.value=m.near,f.fogFar.value=m.far):m.isFogExp2&&(f.fogDensity.value=m.density)}function s(f,m,_,b,C){m.isNodeMaterial?m.uniformsNeedUpdate=!1:m.isMeshBasicMaterial?r(f,m):m.isMeshLambertMaterial?(r(f,m),m.envMap&&(f.envMapIntensity.value=m.envMapIntensity)):m.isMeshToonMaterial?(r(f,m),d(f,m)):m.isMeshPhongMaterial?(r(f,m),l(f,m),m.envMap&&(f.envMapIntensity.value=m.envMapIntensity)):m.isMeshStandardMaterial?(r(f,m),u(f,m),m.isMeshPhysicalMaterial&&p(f,m,C)):m.isMeshMatcapMaterial?(r(f,m),E(f,m)):m.isMeshDepthMaterial?r(f,m):m.isMeshDistanceMaterial?(r(f,m),A(f,m)):m.isMeshNormalMaterial?r(f,m):m.isLineBasicMaterial?(a(f,m),m.isLineDashedMaterial&&o(f,m)):m.isPointsMaterial?x(f,m,_,b):m.isSpriteMaterial?c(f,m):m.isShadowMaterial?(f.color.value.copy(m.color),f.opacity.value=m.opacity):m.isShaderMaterial&&(m.uniformsNeedUpdate=!1)}function r(f,m){f.opacity.value=m.opacity,m.color&&f.diffuse.value.copy(m.color),m.emissive&&f.emissive.value.copy(m.emissive).multiplyScalar(m.emissiveIntensity),m.map&&(f.map.value=m.map,t(m.map,f.mapTransform)),m.alphaMap&&(f.alphaMap.value=m.alphaMap,t(m.alphaMap,f.alphaMapTransform)),m.bumpMap&&(f.bumpMap.value=m.bumpMap,t(m.bumpMap,f.bumpMapTransform),f.bumpScale.value=m.bumpScale,m.side===jt&&(f.bumpScale.value*=-1)),m.normalMap&&(f.normalMap.value=m.normalMap,t(m.normalMap,f.normalMapTransform),f.normalScale.value.copy(m.normalScale),m.side===jt&&f.normalScale.value.negate()),m.displacementMap&&(f.displacementMap.value=m.displacementMap,t(m.displacementMap,f.displacementMapTransform),f.displacementScale.value=m.displacementScale,f.displacementBias.value=m.displacementBias),m.emissiveMap&&(f.emissiveMap.value=m.emissiveMap,t(m.emissiveMap,f.emissiveMapTransform)),m.specularMap&&(f.specularMap.value=m.specularMap,t(m.specularMap,f.specularMapTransform)),m.alphaTest>0&&(f.alphaTest.value=m.alphaTest);const _=e.get(m),b=_.envMap,C=_.envMapRotation;b&&(f.envMap.value=b,f.envMapRotation.value.setFromMatrix4(Hm.makeRotationFromEuler(C)).transpose(),b.isCubeTexture&&b.isRenderTargetTexture===!1&&f.envMapRotation.value.premultiply(Vc),f.reflectivity.value=m.reflectivity,f.ior.value=m.ior,f.refractionRatio.value=m.refractionRatio),m.lightMap&&(f.lightMap.value=m.lightMap,f.lightMapIntensity.value=m.lightMapIntensity,t(m.lightMap,f.lightMapTransform)),m.aoMap&&(f.aoMap.value=m.aoMap,f.aoMapIntensity.value=m.aoMapIntensity,t(m.aoMap,f.aoMapTransform))}function a(f,m){f.diffuse.value.copy(m.color),f.opacity.value=m.opacity,m.map&&(f.map.value=m.map,t(m.map,f.mapTransform))}function o(f,m){f.dashSize.value=m.dashSize,f.totalSize.value=m.dashSize+m.gapSize,f.scale.value=m.scale}function x(f,m,_,b){f.diffuse.value.copy(m.color),f.opacity.value=m.opacity,f.size.value=m.size*_,f.scale.value=b*.5,m.map&&(f.map.value=m.map,t(m.map,f.uvTransform)),m.alphaMap&&(f.alphaMap.value=m.alphaMap,t(m.alphaMap,f.alphaMapTransform)),m.alphaTest>0&&(f.alphaTest.value=m.alphaTest)}function c(f,m){f.diffuse.value.copy(m.color),f.opacity.value=m.opacity,f.rotation.value=m.rotation,m.map&&(f.map.value=m.map,t(m.map,f.mapTransform)),m.alphaMap&&(f.alphaMap.value=m.alphaMap,t(m.alphaMap,f.alphaMapTransform)),m.alphaTest>0&&(f.alphaTest.value=m.alphaTest)}function l(f,m){f.specular.value.copy(m.specular),f.shininess.value=Math.max(m.shininess,1e-4)}function d(f,m){m.gradientMap&&(f.gradientMap.value=m.gradientMap)}function u(f,m){f.metalness.value=m.metalness,m.metalnessMap&&(f.metalnessMap.value=m.metalnessMap,t(m.metalnessMap,f.metalnessMapTransform)),f.roughness.value=m.roughness,m.roughnessMap&&(f.roughnessMap.value=m.roughnessMap,t(m.roughnessMap,f.roughnessMapTransform)),m.envMap&&(f.envMapIntensity.value=m.envMapIntensity)}function p(f,m,_){f.ior.value=m.ior,m.diffuseRoughness>0&&(f.diffuseRoughness.value=m.diffuseRoughness,m.diffuseRoughnessMap&&(f.diffuseRoughnessMap.value=m.diffuseRoughnessMap,t(m.diffuseRoughnessMap,f.diffuseRoughnessMapTransform))),m.sheen>0&&(f.sheenColor.value.copy(m.sheenColor).multiplyScalar(m.sheen),f.sheenRoughness.value=m.sheenRoughness,m.sheenColorMap&&(f.sheenColorMap.value=m.sheenColorMap,t(m.sheenColorMap,f.sheenColorMapTransform)),m.sheenRoughnessMap&&(f.sheenRoughnessMap.value=m.sheenRoughnessMap,t(m.sheenRoughnessMap,f.sheenRoughnessMapTransform))),m.clearcoat>0&&(f.clearcoat.value=m.clearcoat,f.clearcoatRoughness.value=m.clearcoatRoughness,m.clearcoatMap&&(f.clearcoatMap.value=m.clearcoatMap,t(m.clearcoatMap,f.clearcoatMapTransform)),m.clearcoatRoughnessMap&&(f.clearcoatRoughnessMap.value=m.clearcoatRoughnessMap,t(m.clearcoatRoughnessMap,f.clearcoatRoughnessMapTransform)),m.clearcoatNormalMap&&(f.clearcoatNormalMap.value=m.clearcoatNormalMap,t(m.clearcoatNormalMap,f.clearcoatNormalMapTransform),f.clearcoatNormalScale.value.copy(m.clearcoatNormalScale),m.side===jt&&f.clearcoatNormalScale.value.negate())),m.dispersion>0&&(f.dispersion.value=m.dispersion),m.retroreflectivity>0&&(f.retroreflectivity.value=m.retroreflectivity),m.iridescence>0&&(f.iridescence.value=m.iridescence,f.iridescenceIOR.value=m.iridescenceIOR,f.iridescenceThicknessMinimum.value=m.iridescenceThicknessMinimum,f.iridescenceThicknessMaximum.value=m.iridescenceThicknessMaximum,m.iridescenceMap&&(f.iridescenceMap.value=m.iridescenceMap,t(m.iridescenceMap,f.iridescenceMapTransform)),m.iridescenceThicknessMap&&(f.iridescenceThicknessMap.value=m.iridescenceThicknessMap,t(m.iridescenceThicknessMap,f.iridescenceThicknessMapTransform))),m.transmission>0&&(f.transmission.value=m.transmission,f.transmissionSamplerMap.value=_.texture,f.transmissionSamplerSize.value.set(_.width,_.height),m.transmissionMap&&(f.transmissionMap.value=m.transmissionMap,t(m.transmissionMap,f.transmissionMapTransform)),f.thickness.value=m.thickness,m.thicknessMap&&(f.thicknessMap.value=m.thicknessMap,t(m.thicknessMap,f.thicknessMapTransform)),f.attenuationDistance.value=m.attenuationDistance,f.attenuationColor.value.copy(m.attenuationColor)),m.anisotropy>0&&(f.anisotropyVector.value.set(m.anisotropy*Math.cos(m.anisotropyRotation),m.anisotropy*Math.sin(m.anisotropyRotation)),m.anisotropyMap&&(f.anisotropyMap.value=m.anisotropyMap,t(m.anisotropyMap,f.anisotropyMapTransform))),f.specularIntensity.value=m.specularIntensity,f.specularColor.value.copy(m.specularColor),m.specularColorMap&&(f.specularColorMap.value=m.specularColorMap,t(m.specularColorMap,f.specularColorMapTransform)),m.specularIntensityMap&&(f.specularIntensityMap.value=m.specularIntensityMap,t(m.specularIntensityMap,f.specularIntensityMapTransform))}function E(f,m){m.matcap&&(f.matcap.value=m.matcap)}function A(f,m){const _=e.get(m).light;f.referencePosition.value.setFromMatrixPosition(_.matrixWorld),f.nearDistance.value=_.shadow.camera.near,f.farDistance.value=_.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:s}}function Wm(i,e,t,n){let s={},r={};function a(_,b){const C=b.program;n.uniformBlockBinding(_,C,s[_.id])}function o(_,b){let C=s[_.id];C===void 0&&(E(_),C=x(_),s[_.id]=C,_.addEventListener("dispose",f));const D=b.program;n.updateUBOMapping(_,D);const v=e.render.frame;r[_.id]!==v&&(c(_),r[_.id]=v)}function x(_){const b=i.createBuffer(),C=_.__size,D=_.usage;return i.bindBuffer(i.UNIFORM_BUFFER,b),i.bufferData(i.UNIFORM_BUFFER,C,D),i.bindBuffer(i.UNIFORM_BUFFER,null),b}function c(_){const b=s[_.id],C=_.uniforms,D=_.__cache;i.bindBuffer(i.UNIFORM_BUFFER,b);for(let v=0,h=C.length;v<h;v++){const g=C[v];if(Array.isArray(g))for(let B=0,M=g.length;B<M;B++)l(g[B],v,B,D);else l(g,v,0,D)}i.bindBuffer(i.UNIFORM_BUFFER,null)}function l(_,b,C,D){if(u(_,b,C,D)===!0){const v=_.__offset,h=_.value;if(Array.isArray(h)){let g=0;for(let B=0;B<h.length;B++){const M=h[B],y=A(M,!0);d(M,_.__data,g),g+=y.storage/Float32Array.BYTES_PER_ELEMENT}}else d(h,_.__data,0);i.bufferSubData(i.UNIFORM_BUFFER,v,_.__data)}}function d(_,b,C){typeof _=="number"||typeof _=="boolean"?b[C]=_:_.isMatrix3?(b[C]=_.elements[0],b[C+1]=_.elements[1],b[C+2]=_.elements[2],b[C+3]=0,b[C+4]=_.elements[3],b[C+5]=_.elements[4],b[C+6]=_.elements[5],b[C+7]=0,b[C+8]=_.elements[6],b[C+9]=_.elements[7],b[C+10]=_.elements[8],b[C+11]=0):ArrayBuffer.isView(_)?b.set(_.subarray(0,b.length-C),C):_.toArray(b,C)}function u(_,b,C,D){const v=_.value,h=b+"_"+C;if(Array.isArray(v)){D[h]===void 0&&(D[h]=[]);const g=D[h];let B=!1;for(let M=0;M<v.length;M++)p(v[M],g,M)===!0&&(B=!0);return B}return p(v,D,h)}function p(_,b,C){if(b[C]===void 0)return typeof _=="number"||typeof _=="boolean"?b[C]=_:ArrayBuffer.isView(_)?b[C]=_.slice():b[C]=_.clone(),!0;{const D=b[C];if(typeof _=="number"||typeof _=="boolean"){if(D!==_)return b[C]=_,!0}else{if(ArrayBuffer.isView(_))return!0;if(D.equals(_)===!1)return D.copy(_),!0}}return!1}function E(_){const b=_.uniforms;let C=0;const D=16;for(let h=0,g=b.length;h<g;h++){const B=Array.isArray(b[h])?b[h]:[b[h]];for(let M=0,y=B.length;M<y;M++){const w=B[M],R=Array.isArray(w.value)?w.value:[w.value],T=Array.isArray(b[h])||Array.isArray(w.value);let I=C;for(let L=0,J=R.length;L<J;L++){const $=R[L],W=A($,T),V=C%D,re=V%W.boundary,ue=V+re;C+=re,ue!==0&&D-ue<W.storage&&(C+=D-ue),L===0&&(I=C),C+=W.storage}const z=w.type==="int"?Int32Array:w.type==="uint"?Uint32Array:Float32Array;w.__data=new z((C-I)/Float32Array.BYTES_PER_ELEMENT),w.__offset=I}}const v=C%D;return v>0&&(C+=D-v),_.__size=C,_.__cache={},this}function A(_,b){const C={boundary:0,storage:0};return typeof _=="number"||typeof _=="boolean"?(C.boundary=4,C.storage=4):_.isVector2?(C.boundary=8,C.storage=8):_.isVector3||_.isColor?(C.boundary=16,C.storage=12):_.isVector4?(C.boundary=16,C.storage=16):_.isMatrix3?(C.boundary=16,C.storage=48):_.isMatrix4?(C.boundary=16,C.storage=64):_.isTexture?Ve("WebGLRenderer: Texture samplers can not be part of an uniforms group."):ArrayBuffer.isView(_)?(C.boundary=16,C.storage=_.byteLength):Ve("WebGLRenderer: Unsupported uniform value type.",_),b===!0&&(C.boundary=16,C.storage=Math.ceil(C.storage/16)*16),C}function f(_){const b=_.target;b.removeEventListener("dispose",f),i.deleteBuffer(s[b.id]),delete s[b.id],delete r[b.id]}function m(){for(const _ in s)i.deleteBuffer(s[_]);s={},r={}}return{bind:a,update:o,dispose:m}}const $m=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]);let Mn=null;function Xm(){return Mn===null&&(Mn=new Id($m,16,16,wi,Rn),Mn.name="DFG_LUT",Mn.minFilter=sn,Mn.magFilter=sn,Mn.wrapS=Hn,Mn.wrapT=Hn,Mn.generateMipmaps=!1,Mn.needsUpdate=!0),Mn}class a0{constructor(e={}){const{canvas:t=cd(),context:n=null,depth:s=!0,stencil:r=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:x=!0,preserveDrawingBuffer:c=!1,powerPreference:l="default",failIfMajorPerformanceCaveat:d=!1,reversedDepthBuffer:u=!1,outputBufferType:p=xn}=e;this.isWebGLRenderer=!0;let E;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");E=n.getContextAttributes().alpha}else E=a;const A=p,f=new Set([Jo,Ko,Yo]),m=new Set([xn,Pn,$s,xs,Xo,qo]),_=new Uint32Array(4),b=new Int32Array(4),C={textures:[],min:[],max:[],resolution:[]};let D=null,v=null;const h=[],g=[];let B=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=Wn,this.toneMappingExposure=1,this.transmissionResolutionScale=1;const M=this;let y=!1,w=null,R=null,T=null,I=null;this._outputColorSpace=St;let z=0,L=0,J=null,$=-1,W=null;const V=new Dt,re=new Dt;let ue=null;const G=new Ye(0);let ae=0,xe=t.width,pe=t.height,he=1,Se=null,_t=null;const ke=new Dt(0,0,xe,pe),at=new Dt(0,0,xe,pe);let rt=!1;const Ge=new qs,pt=new t0;let mt=!1,yt=!1;const k=new vt,Y=new H,Q=new Dt,ee={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0};let De=!1;function He(){return J===null?he:1}let U=n;function Ie(S,O){return t.getContext(S,O)}let ge,Ue,ce,ot,ze,We,P,F,q,oe,se,me,ve,te,ne,Ae,N,ie,j,Ce,de,Ee,Ne;try{const S={alpha:!0,depth:s,stencil:r,antialias:o,premultipliedAlpha:x,preserveDrawingBuffer:c,powerPreference:l,failIfMajorPerformanceCaveat:d};if("setAttribute"in t&&t.setAttribute("data-engine",`three.js r${Vo}`),t.addEventListener("webglcontextlost",Oe,!1),t.addEventListener("webglcontextrestored",Je,!1),t.addEventListener("webglcontextcreationerror",Me,!1),U===null){const O="webgl2";if(U=Ie(O,S),U===null)throw Ie(O)?new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes."):new Error("THREE.WebGLRenderer: Error creating WebGL context.")}Ze()}catch(S){throw t.removeEventListener("webglcontextlost",Oe,!1),t.removeEventListener("webglcontextrestored",Je,!1),t.removeEventListener("webglcontextcreationerror",Me,!1),lt("WebGLRenderer: "+S.message),S}function Ze(){ge=new Jf(U),ge.init(),de=new Nm(U,ge),Ue=new Of(U,ge,e,de),ce=new km(U,ge),Ue.reversedDepthBuffer&&u&&ce.buffers.depth.setReversed(!0),R=U.createFramebuffer(),T=U.createFramebuffer(),I=U.createFramebuffer(),ot=new jf(U),ze=new _m,We=new Im(U,ge,ce,ze,Ue,de,ot),P=new Kf(M),F=new eu(U),Ee=new Nf(U,F),q=new Zf(U,F,ot,Ee),oe=new tp(U,q,F,Ee,ot),ie=new ep(U,Ue,We),ne=new zf(ze),se=new Cm(M,P,ge,Ue,Ee,ne),me=new Vm(M,ze),ve=new Bm,te=new bm(ge),N=new If(M,P,ce,oe,E,x),Ae=new Lm(M,oe,Ue),Ne=new Wm(U,ot,Ue,ce),j=new Uf(U,ge,ot),Ce=new Qf(U,ge,ot),ot.programs=se.programs,M.capabilities=Ue,M.extensions=ge,M.properties=ze,M.renderLists=ve,M.shadowMap=Ae,M.state=ce,M.info=ot}A!==xn&&(B=new ip(A,t.width,t.height,o,s,r));const le=new Gm(M,U);this.xr=le,this.getContext=function(){return U},this.getContextAttributes=function(){return U.getContextAttributes()},this.forceContextLoss=function(){const S=ge.get("WEBGL_lose_context");S&&S.loseContext()},this.forceContextRestore=function(){const S=ge.get("WEBGL_lose_context");S&&S.restoreContext()},this.getPixelRatio=function(){return he},this.setPixelRatio=function(S){S!==void 0&&(he=S,this.setSize(xe,pe,!1))},this.getSize=function(S){return S.set(xe,pe)},this.setSize=function(S,O,Z=!0){if(le.isPresenting){Ve("WebGLRenderer: Can't change size while VR device is presenting.");return}xe=S,pe=O,t.width=Math.floor(S*he),t.height=Math.floor(O*he),Z===!0&&(t.style.width=S+"px",t.style.height=O+"px"),B!==null&&B.setSize(t.width,t.height),this.setViewport(0,0,S,O)},this.getDrawingBufferSize=function(S){return S.set(xe*he,pe*he).floor()},this.setDrawingBufferSize=function(S,O,Z){xe=S,pe=O,he=Z,t.width=Math.floor(S*Z),t.height=Math.floor(O*Z),this.setViewport(0,0,S,O)},this.setEffects=function(S){if(A===xn){lt("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(S){for(let O=0;O<S.length;O++)if(S[O].isOutputPass===!0){Ve("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}B.setEffects(S||[])},this.getCurrentViewport=function(S){return S.copy(V)},this.getViewport=function(S){return S.copy(ke)},this.setViewport=function(S,O,Z,X){S.isVector4?ke.set(S.x,S.y,S.z,S.w):ke.set(S,O,Z,X),ce.viewport(V.copy(ke).multiplyScalar(He()).round())},this.getScissor=function(S){return S.copy(at)},this.setScissor=function(S,O,Z,X){S.isVector4?at.set(S.x,S.y,S.z,S.w):at.set(S,O,Z,X),ce.scissor(re.copy(at).multiplyScalar(He()).round())},this.getScissorTest=function(){return rt},this.setScissorTest=function(S){ce.setScissorTest(rt=S)},this.setOpaqueSort=function(S){Se=S},this.setTransparentSort=function(S){_t=S},this.getClearColor=function(S){return S.copy(N.getClearColor())},this.setClearColor=function(){N.setClearColor(...arguments)},this.getClearAlpha=function(){return N.getClearAlpha()},this.setClearAlpha=function(){N.setClearAlpha(...arguments)},this.clear=function(S=!0,O=!0,Z=!0){let X=0;if(S){let K=!1;if(J!==null){const Be=J.texture.format;K=f.has(Be)}if(K){const Be=J.texture.type,be=m.has(Be),_e=N.getClearColor(),ye=N.getClearAlpha(),Le=_e.r,qe=_e.g,nt=_e.b;be?(_[0]=Le,_[1]=qe,_[2]=nt,_[3]=ye,U.clearBufferuiv(U.COLOR,0,_)):(b[0]=Le,b[1]=qe,b[2]=nt,b[3]=ye,U.clearBufferiv(U.COLOR,0,b))}else X|=U.COLOR_BUFFER_BIT}O&&(X|=U.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),Z&&(X|=U.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),X!==0&&U.clear(X)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(S){S.setRenderer(this),w=S},this.dispose=function(){t.removeEventListener("webglcontextlost",Oe,!1),t.removeEventListener("webglcontextrestored",Je,!1),t.removeEventListener("webglcontextcreationerror",Me,!1),N.dispose(),ve.dispose(),te.dispose(),We.dispose(),ze.dispose(),P.dispose(),oe.dispose(),q.dispose(),Ee.dispose(),Ne.dispose(),se.dispose(),le.dispose(),le.removeEventListener("sessionstart",_0),le.removeEventListener("sessionend",v0),gi.stop()};function Oe(S){S.preventDefault(),N0("WebGLRenderer: Context Lost."),y=!0}function Je(){N0("WebGLRenderer: Context Restored."),y=!1;const S=ot.autoReset,O=Ae.enabled,Z=Ae.autoUpdate,X=Ae.needsUpdate,K=Ae.type;Ze(),ot.autoReset=S,Ae.enabled=O,Ae.autoUpdate=Z,Ae.needsUpdate=X,Ae.type=K}function Me(S){lt("WebGLRenderer: A WebGL context could not be created. Reason: ",S.statusMessage)}function ut(S){const O=S.target;O.removeEventListener("dispose",ut),kt(O)}function kt(S){Kn(S),ze.remove(S)}function Kn(S){const O=ze.get(S).programs;O!==void 0&&(O.forEach(function(Z){se.releaseProgram(Z)}),S.isShaderMaterial&&se.releaseShaderCache(S))}this.renderBufferDirect=function(S,O,Z,X,K,Be){O===null&&(O=ee);const be=K.isMesh&&K.matrixWorld.determinantAffine()<0,_e=_l(S,O,Z,X,K);ce.setMaterial(X,be);let ye=Z.index,Le=1;if(X.wireframe===!0){if(ye=q.getWireframeAttribute(Z),ye===void 0)return;Le=2}const qe=Z.drawRange,nt=Z.attributes.position;let we=qe.start*Le,it=(qe.start+qe.count)*Le;Be!==null&&(we=Math.max(we,Be.start*Le),it=Math.min(it,(Be.start+Be.count)*Le)),ye!==null?(we=Math.max(we,0),it=Math.min(it,ye.count)):nt!=null&&(we=Math.max(we,0),it=Math.min(it,nt.count));const bt=it-we;if(bt<0||bt===1/0)return;Ee.setup(K,X,_e,Z,ye);let At,Et=j;if(ye!==null&&(At=F.get(ye),Et=Ce,Et.setIndex(At)),K.isMesh)X.wireframe===!0?(ce.setLineWidth(X.wireframeLinewidth*He()),Et.setMode(U.LINES)):Et.setMode(U.TRIANGLES);else if(K.isLine){let Gt=X.linewidth;Gt===void 0&&(Gt=1),ce.setLineWidth(Gt*He()),K.isLineSegments?Et.setMode(U.LINES):K.isLineLoop?Et.setMode(U.LINE_LOOP):Et.setMode(U.LINE_STRIP)}else K.isPoints?Et.setMode(U.POINTS):K.isSprite&&Et.setMode(U.TRIANGLES);if(K.isBatchedMesh)if(ge.get("WEBGL_multi_draw"))Et.renderMultiDraw(K._multiDrawStarts,K._multiDrawCounts,K._multiDrawCount);else{const Gt=K._multiDrawStarts,Te=K._multiDrawCounts,Yt=K._multiDrawCount,ct=ye?F.get(ye).bytesPerElement:1,Ai=ze.get(X).currentProgram.getUniforms();for(let Ht=0;Ht<Yt;Ht++)Ai.setValue(U,"_gl_DrawID",Ht),Et.render(Gt[Ht]/ct,Te[Ht])}else if(K.isInstancedMesh)Et.renderInstances(we,bt,K.count);else if(Z.isInstancedBufferGeometry){const Gt=Z._maxInstanceCount!==void 0?Z._maxInstanceCount:1/0,Te=Math.min(Z.instanceCount,Gt);Et.renderInstances(we,bt,Te)}else Et.render(we,bt)};function C0(S,O,Z,X){w!==null&&S.isNodeMaterial&&w.setObject(X,S),mt===!0&&ne.setState(S,Z,!1),S.transparent===!0&&S.side===pn&&S.forceSinglePass===!1?(S.side=jt,S.needsUpdate=!0,_s(S,O,X),S.side=bi,S.needsUpdate=!0,_s(S,O,X),S.side=pn):_s(S,O,X)}this.compile=function(S,O,Z=null){Z===null&&(Z=S),w!==null&&w.renderStart(S,O,Z),v=te.get(Z),v.init(O),g.push(v),Z.traverseVisible(function(K){K.isLight&&K.layers.test(O.layers)&&(v.pushLight(K),K.castShadow&&v.pushShadow(K))}),S!==Z&&S.traverseVisible(function(K){K.isLight&&K.layers.test(O.layers)&&(v.pushLight(K),K.castShadow&&v.pushShadow(K))}),v.setupLights(),w!==null&&w.updateLights(v.state.lightsArray),yt=this.localClippingEnabled,mt=ne.init(this.clippingPlanes,yt),mt===!0&&ne.setGlobalState(this.clippingPlanes,O),w!==null&&Ae.render(v.state.shadowsArray,Z,O);const X=new Set;return S.traverse(function(K){if(!(K.isMesh||K.isPoints||K.isLine||K.isSprite))return;const Be=K.material;if(Be)if(Array.isArray(Be))for(let be=0;be<Be.length;be++){const _e=Be[be];C0(_e,Z,O,K),X.add(_e)}else C0(Be,Z,O,K),X.add(Be)}),v=g.pop(),w!==null&&w.renderEnd(),X},this.compileAsync=function(S,O,Z=null){const X=this.compile(S,O,Z);return new Promise(K=>{function Be(){if(X.forEach(function(be){const ye=ze.get(be).currentProgram;(ye===void 0||ye.isReady())&&X.delete(be)}),X.size===0){K(S);return}setTimeout(Be,10)}ge.get("KHR_parallel_shader_compile")!==null?Be():setTimeout(Be,10)})};let oa=null;function Al(S){oa&&oa(S)}function _0(){gi.stop()}function v0(){gi.start()}const gi=new Rc;gi.setAnimationLoop(Al),typeof self<"u"&&gi.setContext(self),this.setAnimationLoop=function(S){oa=S,le.setAnimationLoop(S),S===null?gi.stop():gi.start()},le.addEventListener("sessionstart",_0),le.addEventListener("sessionend",v0),this.render=function(S,O){if(O!==void 0&&O.isCamera!==!0){lt("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(y===!0)return;w!==null&&w.renderStart(S,O);const Z=le.enabled===!0&&le.isPresenting===!0,X=B!==null&&(J===null||Z)&&B.begin(M,J);if(S.matrixWorldAutoUpdate===!0&&S.updateMatrixWorld(),O.parent===null&&O.matrixWorldAutoUpdate===!0&&O.updateMatrixWorld(),le.enabled===!0&&le.isPresenting===!0&&(B===null||B.isCompositing()===!1)&&(le.cameraAutoUpdate===!0&&le.updateCamera(O),O=le.getCamera()),S.isScene===!0&&S.onBeforeRender(M,S,O,J),v=te.get(S,g.length),v.init(O),v.state.textureUnits=We.getTextureUnits(),g.push(v),k.multiplyMatrices(O.projectionMatrix,O.matrixWorldInverse),O.isArrayCamera?pt.setFromArrayCamera(O):Ge.setFromProjectionMatrix(k,Bn,O.reversedDepth),yt=this.localClippingEnabled,mt=ne.init(this.clippingPlanes,yt),D=ve.get(S,h.length),D.init(),h.push(D),this.info.render.frame++,le.enabled===!0&&le.isPresenting===!0){const be=M.xr.getDepthSensingMesh();be!==null&&xa(be,O,-1/0,M.sortObjects)}xa(S,O,0,M.sortObjects),D.finish(),w!==null&&w.updateLights(v.state.lightsArray),M.sortObjects===!0&&D.sort(Se,_t),De=le.enabled===!1||le.isPresenting===!1||le.hasDepthSensing()===!1,De&&N.addToRenderList(D,S),this.info.autoReset===!0&&this.info.reset(),mt===!0&&ne.beginShadows();const K=v.state.shadowsArray;if(Ae.render(K,S,O),mt===!0&&ne.endShadows(),(X&&B.hasRenderPass())===!1){const be=D.opaque,_e=D.transmissive;if(v.setupLights(),O.isArrayCamera){const ye=O.cameras;if(_e.length>0)for(let Le=0,qe=ye.length;Le<qe;Le++){const nt=ye[Le];D0(be,_e,S,nt)}De&&N.render(S);for(let Le=0,qe=ye.length;Le<qe;Le++){const nt=ye[Le];B0(D,S,nt,nt.viewport)}}else _e.length>0&&D0(be,_e,S,O),De&&N.render(S),B0(D,S,O)}J!==null&&L===0&&(We.updateMultisampleRenderTarget(J),We.updateRenderTargetMipmap(J)),X&&B.end(M),S.isScene===!0&&S.onAfterRender(M,S,O),Ee.resetDefaultState(),$=-1,W=null,g.pop(),g.length>0?(v=g[g.length-1],We.setTextureUnits(v.state.textureUnits),mt===!0&&ne.setGlobalState(M.clippingPlanes,v.state.camera)):v=null,h.pop(),h.length>0?D=h[h.length-1]:D=null,w!==null&&w.renderEnd()};function xa(S,O,Z,X){if(S.visible===!1)return;if(S.layers.test(O.layers)){if(S.isGroup)Z=S.renderOrder;else if(S.isLOD)S.autoUpdate===!0&&S.update(O);else if(S.isLight)v.pushLight(S),S.castShadow&&v.pushShadow(S);else if(S.isSprite){const be=O.isArrayCamera?pt:Ge;if(!S.frustumCulled||S.intersectsFrustum(be)){X&&Q.setFromMatrixPosition(S.matrixWorld).applyMatrix4(k);const _e=oe.update(S),ye=S.material;ye.visible&&D.push(S,_e,ye,Z,Q.z,null,O)}}else if(S.isMesh||S.isLine||S.isPoints){const be=O.isArrayCamera?pt:Ge;if(!S.frustumCulled||S.intersectsFrustum(be)){const _e=oe.update(S),ye=S.material;if(X&&(S.boundingSphere!==void 0?(S.boundingSphere===null&&S.computeBoundingSphere(),Q.copy(S.boundingSphere.center)):(_e.boundingSphere===null&&_e.computeBoundingSphere(),Q.copy(_e.boundingSphere.center)),Q.applyMatrix4(S.matrixWorld).applyMatrix4(k)),Array.isArray(ye)){const Le=_e.groups;for(let qe=0,nt=Le.length;qe<nt;qe++){const we=Le[qe],it=ye[we.materialIndex];it&&it.visible&&D.push(S,_e,it,Z,Q.z,we,O)}}else ye.visible&&D.push(S,_e,ye,Z,Q.z,null,O)}}}const Be=S.children;for(let be=0,_e=Be.length;be<_e;be++)xa(Be[be],O,Z,X)}function B0(S,O,Z,X){const{opaque:K,transmissive:Be,transparent:be}=S;v.setupLightsView(Z),mt===!0&&ne.setGlobalState(M.clippingPlanes,Z),X&&ce.viewport(V.copy(X)),K.length>0&&tr(K,O,Z),Be.length>0&&tr(Be,O,Z),be.length>0&&tr(be,O,Z),ce.buffers.depth.setTest(!0),ce.buffers.depth.setMask(!0),ce.buffers.color.setMask(!0),ce.setPolygonOffset(!1)}function D0(S,O,Z,X){if((Z.isScene===!0?Z.overrideMaterial:null)!==null)return;if(v.state.transmissionRenderTarget[X.id]===void 0){const we=ge.has("EXT_color_buffer_half_float")||ge.has("EXT_color_buffer_float");v.state.transmissionRenderTarget[X.id]=new Tn(1,1,{generateMipmaps:!0,type:we?Rn:xn,minFilter:ci,samples:Math.max(4,Ue.samples),stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:st.workingColorSpace})}const Be=v.state.transmissionRenderTarget[X.id],be=X.viewport||V;Be.setSize(be.z*M.transmissionResolutionScale,be.w*M.transmissionResolutionScale);const _e=M.getRenderTarget(),ye=M.getActiveCubeFace(),Le=M.getActiveMipmapLevel();M.setRenderTarget(Be),M.getClearColor(G),ae=M.getClearAlpha(),ae<1&&M.setClearColor(16777215,.5),M.clear(),De&&N.render(Z);const qe=M.toneMapping;M.toneMapping=Wn;const nt=X.viewport;if(X.viewport!==void 0&&(X.viewport=void 0),v.setupLightsView(X),mt===!0&&ne.setGlobalState(M.clippingPlanes,X),tr(S,Z,X),We.updateMultisampleRenderTarget(Be),We.updateRenderTargetMipmap(Be),ge.has("WEBGL_multisampled_render_to_texture")===!1){let we=!1;for(let it=0,bt=O.length;it<bt;it++){const At=O[it],{object:Et,geometry:Gt,material:Te,group:Yt}=At;if(Te.side===pn&&Et.layers.test(X.layers)){const ct=Te.side;Te.side=jt,Te.needsUpdate=!0,M0(Et,Z,X,Gt,Te,Yt),Te.side=ct,Te.needsUpdate=!0,we=!0}}we===!0&&(We.updateMultisampleRenderTarget(Be),We.updateRenderTargetMipmap(Be))}M.setRenderTarget(_e,ye,Le),M.setClearColor(G,ae),nt!==void 0&&(X.viewport=nt),M.toneMapping=qe}function tr(S,O,Z){const X=O.isScene===!0?O.overrideMaterial:null;for(let K=0,Be=S.length;K<Be;K++){const be=S[K],{object:_e,geometry:ye,group:Le}=be;let qe=be.material;qe.allowOverride===!0&&X!==null&&(qe=X),_e.layers.test(Z.layers)&&M0(_e,O,Z,ye,qe,Le)}}function M0(S,O,Z,X,K,Be){w!==null&&K.isNodeMaterial&&w.setObject(S,K),S.onBeforeRender(M,O,Z,X,K,Be),S.modelViewMatrix.multiplyMatrices(Z.matrixWorldInverse,S.matrixWorld),S.normalMatrix.getNormalMatrix(S.modelViewMatrix),K.onBeforeRender(M,O,Z,X,S,Be),K.transparent===!0&&K.side===pn&&K.forceSinglePass===!1?(K.side=jt,K.needsUpdate=!0,M.renderBufferDirect(Z,O,X,K,S,Be),K.side=bi,K.needsUpdate=!0,M.renderBufferDirect(Z,O,X,K,S,Be),K.side=pn):M.renderBufferDirect(Z,O,X,K,S,Be),S.onAfterRender(M,O,Z,X,K,Be)}function F0(S){let O=0;for(const Z of S)Z.texture!==null&&O++;return O}function _s(S,O,Z){O.isScene!==!0&&(O=ee);const X=ze.get(S),K=v.state.lights,Be=v.state.shadowsArray,be=K.state.version,_e=se.getParameters(S,K.state,Be,O,Z,v.state.lightProbeGridArray),ye=se.getProgramCacheKey(_e);let Le=X.programs;X.environment=S.isMeshStandardMaterial||S.isMeshLambertMaterial||S.isMeshPhongMaterial?O.environment:null,X.fog=O.fog;const qe=S.isMeshStandardMaterial||S.isMeshLambertMaterial&&!S.envMap||S.isMeshPhongMaterial&&!S.envMap;X.envMap=P.get(S.envMap||X.environment,qe),X.envMapRotation=X.environment!==null&&S.envMap===null?O.environmentRotation:S.envMapRotation,Le===void 0&&(S.addEventListener("dispose",ut),Le=new Map,X.programs=Le,X.programVariants=new Map);let nt=Le.get(ye);if(nt!==void 0){if(X.currentProgram===nt&&X.lightsStateVersion===be)return S0(S,_e),nt}else _e.uniforms=se.getUniforms(S),w!==null&&S.isNodeMaterial&&w.build(S,Z,_e),S.onBeforeCompile(_e,M),nt=se.acquireProgram(_e,ye),Le.set(ye,nt),X.uniforms=_e.uniforms;const we=X.uniforms;return(!S.isShaderMaterial&&!S.isRawShaderMaterial||S.clipping===!0)&&(we.clippingPlanes=ne.uniform),S0(S,_e),X.needsLights=Bl(S),X.lightsStateVersion=be,X.needsLights&&(we.ambientLightColor.value=K.state.ambient,we.lightProbe.value=K.state.probe,we.sunLights.value=K.state.sun,we.sunLightShadows.value=K.state.sunShadow,we.directionalLights.value=K.state.directional,we.directionalLightShadows.value=K.state.directionalShadow,we.spotLights.value=K.state.spot,we.spotLightShadows.value=K.state.spotShadow,we.rectAreaLights.value=K.state.rectArea,we.ltc_1.value=K.state.rectAreaLTC1,we.ltc_2.value=K.state.rectAreaLTC2,we.pointLights.value=K.state.point,we.pointLightShadows.value=K.state.pointShadow,we.hemisphereLights.value=K.state.hemi,we.sunShadowMatrix.value=K.state.sunShadowMatrix,we.sunShadowCascade.value=K.state.sunShadowCascade,we.directionalShadowMatrix.value=K.state.directionalShadowMatrix,we.spotLightMatrix.value=K.state.spotLightMatrix,we.spotLightMap.value=K.state.spotLightMap,we.pointShadowMatrix.value=K.state.pointShadowMatrix),X.numLightProbeGrids=F0(v.state.lightProbeGridArray),X.currentProgram=nt,X.uniformsList=null,nt}function Cl(S,O,Z,X,K){const Be=ze.get(S),be=Be.currentProgram.id+","+X+","+K;let _e=Be.programVariants.get(be);return _e===void 0?(_e=_s(S,O,Z),Be.programVariants.set(be,_e)):(Be.currentProgram=_e,Be.uniformsList=null,Be.outputColorSpace=X,Be.toneMapping=K),_e}function y0(S){if(S.uniformsList===null){const O=S.currentProgram.getUniforms();S.uniformsList=Rr.seqWithValue(O.seq,S.uniforms)}return S.uniformsList}function S0(S,O){const Z=ze.get(S);Z.outputColorSpace=O.outputColorSpace,Z.batching=O.batching,Z.batchingColor=O.batchingColor,Z.instancing=O.instancing,Z.instancingColor=O.instancingColor,Z.instancingMorph=O.instancingMorph,Z.skinning=O.skinning,Z.morphTargets=O.morphTargets,Z.morphNormals=O.morphNormals,Z.morphColors=O.morphColors,Z.morphTargetsCount=O.morphTargetsCount,Z.numClippingPlanes=O.numClippingPlanes,Z.numIntersection=O.numClipIntersection,Z.vertexAlphas=O.vertexAlphas,Z.vertexTangents=O.vertexTangents,Z.toneMapping=O.toneMapping}function _l(S,O,Z,X,K){O.isScene!==!0&&(O=ee),We.resetTextureUnits();const Be=O.fog,be=X.isMeshStandardMaterial||X.isMeshLambertMaterial||X.isMeshPhongMaterial?O.environment:null,_e=J===null?M.outputColorSpace:J.isXRRenderTarget===!0?J.texture.colorSpace:st.workingColorSpace,ye=X.isMeshStandardMaterial||X.isMeshLambertMaterial&&!X.envMap||X.isMeshPhongMaterial&&!X.envMap,Le=P.get(X.envMap||be,ye),qe=X.vertexColors===!0&&!!Z.attributes.color&&Z.attributes.color.itemSize===4,nt=!!Z.attributes.tangent&&(!!X.normalMap||X.anisotropy>0),we=!!Z.morphAttributes.position,it=!!Z.morphAttributes.normal,bt=!!Z.morphAttributes.color;let At=Wn;X.toneMapped&&(J===null||J.isXRRenderTarget===!0)&&(At=M.toneMapping);const Et=Z.morphAttributes.position||Z.morphAttributes.normal||Z.morphAttributes.color,Gt=Et!==void 0?Et.length:0,Te=ze.get(X),Yt=v.state.lights;if(mt===!0&&(yt===!0||S!==W)){const Bt=S===W&&X.id===$;ne.setState(X,S,Bt)}let ct=!1,Ai=!1;X.version===Te.__version?Te.needsLights&&Te.lightsStateVersion!==Yt.state.version||K.isBatchedMesh&&Te.batching===!1||!K.isBatchedMesh&&Te.batching===!0||K.isBatchedMesh&&Te.batchingColor===!0&&K._colorsTexture===null||K.isBatchedMesh&&Te.batchingColor===!1&&K._colorsTexture!==null||K.isInstancedMesh&&Te.instancing===!1||!K.isInstancedMesh&&Te.instancing===!0||K.isSkinnedMesh&&Te.skinning===!1||!K.isSkinnedMesh&&Te.skinning===!0||K.isInstancedMesh&&Te.instancingColor===!0&&K.instanceColor===null||K.isInstancedMesh&&Te.instancingColor===!1&&K.instanceColor!==null||K.isInstancedMesh&&Te.instancingMorph===!0&&K.morphTexture===null||K.isInstancedMesh&&Te.instancingMorph===!1&&K.morphTexture!==null||Te.envMap!==Le||X.fog===!0&&Te.fog!==Be||Te.numClippingPlanes!==void 0&&(Te.numClippingPlanes!==ne.numPlanes||Te.numIntersection!==ne.numIntersection)||Te.vertexAlphas!==qe||Te.vertexTangents!==nt||Te.morphTargets!==we||Te.morphNormals!==it||Te.morphColors!==bt||Te.morphTargetsCount!==Gt||Te.numLightProbeGrids!==F0(v.state.lightProbeGridArray)?ct=!0:(Te.outputColorSpace!==_e||Te.toneMapping!==At)&&(Ai=!0):(ct=!0,Te.__version=X.version);let Ht=Te.currentProgram;(ct===!0||Ai===!0)&&(Ht=Ai===!0?Cl(X,O,K,_e,At):_s(X,O,K),w&&X.isNodeMaterial&&w.onUpdateProgram(X,Ht,Te));let nr=!1,Jn=!1,Ci=!1;const xt=Ht.getUniforms(),Ut=Te.uniforms;if(ce.useProgram(Ht.program)&&(nr=!0,Jn=!0,Ci=!0),X.id!==$&&($=X.id,Jn=!0),nr||W!==S){ce.buffers.depth.getReversed()&&S.reversedDepth!==!0&&(S._reversedDepth=!0,S.updateProjectionMatrix()),xt.setValue(U,"projectionMatrix",S.projectionMatrix),xt.setValue(U,"viewMatrix",S.matrixWorldInverse);const It=xt.map.cameraPosition;It!==void 0&&It.setValue(U,Y.setFromMatrixPosition(S.matrixWorld)),Ue.logarithmicDepthBuffer&&xt.setValue(U,"logDepthBufFC",2/(Math.log(S.far+1)/Math.LN2)),(X.isMeshPhongMaterial||X.isMeshToonMaterial||X.isMeshLambertMaterial||X.isMeshBasicMaterial||X.isMeshStandardMaterial||X.isShaderMaterial)&&xt.setValue(U,"isOrthographic",S.isOrthographicCamera===!0),W!==S&&(W=S,Jn=!0,Ci=!0)}if(Te.needsLights&&(Yt.state.sunShadowMap.length>0&&xt.setValue(U,"sunShadowMap",Yt.state.sunShadowMap,We),Yt.state.directionalShadowMap.length>0&&xt.setValue(U,"directionalShadowMap",Yt.state.directionalShadowMap,We),Yt.state.spotShadowMap.length>0&&xt.setValue(U,"spotShadowMap",Yt.state.spotShadowMap,We),Yt.state.pointShadowMap.length>0&&xt.setValue(U,"pointShadowMap",Yt.state.pointShadowMap,We)),K.isSkinnedMesh){xt.setOptional(U,K,"bindMatrix"),xt.setOptional(U,K,"bindMatrixInverse");const Bt=K.skeleton;Bt&&(Bt.boneTexture===null&&Bt.computeBoneTexture(),xt.setValue(U,"boneTexture",Bt.boneTexture,We))}K.isBatchedMesh&&(xt.setOptional(U,K,"batchingTexture"),xt.setValue(U,"batchingTexture",K._matricesTexture,We),xt.setOptional(U,K,"batchingIdTexture"),xt.setValue(U,"batchingIdTexture",K._indirectTexture,We),xt.setOptional(U,K,"batchingColorTexture"),K._colorsTexture!==null&&xt.setValue(U,"batchingColorTexture",K._colorsTexture,We));const gn=Z.morphAttributes;if((gn.position!==void 0||gn.normal!==void 0||gn.color!==void 0)&&ie.update(K,Z,Ht),(Jn||Te.receiveShadow!==K.receiveShadow)&&(Te.receiveShadow=K.receiveShadow,xt.setValue(U,"receiveShadow",K.receiveShadow)),(X.isMeshStandardMaterial||X.isMeshLambertMaterial||X.isMeshPhongMaterial)&&X.envMap===null&&O.environment!==null&&(Ut.envMapIntensity.value=O.environmentIntensity),Ut.dfgLUT!==void 0&&(Ut.dfgLUT.value=Xm()),Jn){if(xt.setValue(U,"toneMappingExposure",M.toneMappingExposure),Te.needsLights&&vl(Ut,Ci),Be&&X.fog===!0&&me.refreshFogUniforms(Ut,Be),me.refreshMaterialUniforms(Ut,X,he,pe,v.state.transmissionRenderTarget[S.id]),Te.needsLights&&Te.numLightProbeGrids>0){const Bt=C;let It=0;for(const Ln of v.state.lightProbeGridArray)Ln.texture!==null&&(Bt.textures[It]=Ln.texture,Bt.min[It]=Ln.boundingBox.min,Bt.max[It]=Ln.boundingBox.max,Bt.resolution[It]=Ln.resolution,It++);for(const Ln in Bt)Bt[Ln].length=It;Ut.probesSH.value=Bt.textures,Ut.probesMin.value=Bt.min,Ut.probesMax.value=Bt.max,Ut.probesResolution.value=Bt.resolution}Rr.upload(U,y0(Te),Ut,We)}if(X.isShaderMaterial&&X.uniformsNeedUpdate===!0&&(Rr.upload(U,y0(Te),Ut,We),X.uniformsNeedUpdate=!1),X.isSpriteMaterial&&xt.setValue(U,"center",K.center),xt.setValue(U,"modelViewMatrix",K.modelViewMatrix),xt.setValue(U,"normalMatrix",K.normalMatrix),xt.setValue(U,"modelMatrix",K.matrixWorld),X.uniformsGroups!==void 0){const Bt=X.uniformsGroups;for(let It=0,Ln=Bt.length;It<Ln;It++){const w0=Bt[It];Ne.update(w0,Ht),Ne.bind(w0,Ht)}}return Ht}function vl(S,O){S.ambientLightColor.needsUpdate=O,S.lightProbe.needsUpdate=O,S.sunLights.needsUpdate=O,S.sunLightShadows.needsUpdate=O,S.directionalLights.needsUpdate=O,S.directionalLightShadows.needsUpdate=O,S.pointLights.needsUpdate=O,S.pointLightShadows.needsUpdate=O,S.spotLights.needsUpdate=O,S.spotLightShadows.needsUpdate=O,S.rectAreaLights.needsUpdate=O,S.hemisphereLights.needsUpdate=O}function Bl(S){return S.isMeshLambertMaterial||S.isMeshToonMaterial||S.isMeshPhongMaterial||S.isMeshStandardMaterial||S.isShadowMaterial||S.isShaderMaterial&&S.lights===!0}this.getActiveCubeFace=function(){return z},this.getActiveMipmapLevel=function(){return L},this.getRenderTarget=function(){return J},this.setRenderTargetTextures=function(S,O,Z){const X=ze.get(S);X.__autoAllocateDepthBuffer=S.resolveDepthBuffer===!1,X.__autoAllocateDepthBuffer===!1&&(X.__useRenderToTexture=!1),ze.get(S.texture).__webglTexture=O,ze.get(S.depthTexture).__webglTexture=X.__autoAllocateDepthBuffer?void 0:Z,X.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(S,O){const Z=ze.get(S);Z.__webglFramebuffer=O,Z.__useDefaultFramebuffer=O===void 0},this.setRenderTarget=function(S,O=0,Z=0){J=S,z=O,L=Z;let X=null,K=!1,Be=!1;if(S){const _e=ze.get(S);if(_e.__useDefaultFramebuffer!==void 0){ce.bindFramebuffer(U.FRAMEBUFFER,_e.__webglFramebuffer),V.copy(S.viewport),re.copy(S.scissor),ue=S.scissorTest,ce.viewport(V),ce.scissor(re),ce.setScissorTest(ue),$=-1;return}else if(_e.__webglFramebuffer===void 0)We.setupRenderTarget(S);else if(_e.__hasExternalTextures)We.rebindTextures(S,ze.get(S.texture).__webglTexture,ze.get(S.depthTexture).__webglTexture);else if(S.depthBuffer){const qe=S.depthTexture;if(_e.__boundDepthTexture!==qe){if(qe!==null&&ze.has(qe)&&(S.width!==qe.image.width||S.height!==qe.image.height))throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");We.setupDepthRenderbuffer(S)}}const ye=S.texture;(ye.isData3DTexture||ye.isDataArrayTexture||ye.isCompressedArrayTexture)&&(Be=!0);const Le=ze.get(S).__webglFramebuffer;S.isWebGLCubeRenderTarget?(Array.isArray(Le[O])?X=Le[O][Z]:X=Le[O],K=!0):S.samples>0&&We.useMultisampledRTT(S)===!1?X=ze.get(S).__webglMultisampledFramebuffer:Array.isArray(Le)?X=Le[Z]:X=Le,V.copy(S.viewport),re.copy(S.scissor),ue=S.scissorTest}else V.copy(ke).multiplyScalar(he).floor(),re.copy(at).multiplyScalar(he).floor(),ue=rt;if(Z!==0&&(X=R),ce.bindFramebuffer(U.FRAMEBUFFER,X)&&ce.drawBuffers(S,X),ce.viewport(V),ce.scissor(re),ce.setScissorTest(ue),K){const _e=ze.get(S.texture);U.framebufferTexture2D(U.FRAMEBUFFER,U.COLOR_ATTACHMENT0,U.TEXTURE_CUBE_MAP_POSITIVE_X+O,_e.__webglTexture,Z)}else if(Be){const _e=O;for(let ye=0;ye<S.textures.length;ye++){const Le=ze.get(S.textures[ye]);U.framebufferTextureLayer(U.FRAMEBUFFER,U.COLOR_ATTACHMENT0+ye,Le.__webglTexture,Z,_e)}}else if(S!==null&&Z!==0){const _e=ze.get(S.texture);U.framebufferTexture2D(U.FRAMEBUFFER,U.COLOR_ATTACHMENT0,U.TEXTURE_2D,_e.__webglTexture,Z)}$=-1};function b0(S){const O=ze.get(S);return(O.__readFormat!==S.format||O.__readType!==S.type)&&(O.__readFormat=S.format,O.__readType=S.type,O.__formatReadable=Ue.textureFormatReadable(S.format),O.__typeReadable=Ue.textureTypeReadable(S.type)),O}this.readRenderTargetPixels=function(S,O,Z,X,K,Be,be,_e=0){if(!(S&&S.isWebGLRenderTarget)){lt("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let ye=ze.get(S).__webglFramebuffer;if(S.isWebGLCubeRenderTarget&&be!==void 0&&(ye=ye[be],Array.isArray(ye)&&(ye=ye[0])),ye){ce.bindFramebuffer(U.FRAMEBUFFER,ye);try{const Le=S.textures[_e],qe=Le.format,nt=Le.type;S.textures.length>1&&U.readBuffer(U.COLOR_ATTACHMENT0+_e);const we=b0(Le);if(we.__formatReadable===!1){lt("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(we.__typeReadable===!1){lt("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}O>=0&&O<=S.width-X&&Z>=0&&Z<=S.height-K&&U.readPixels(O,Z,X,K,de.convert(qe),de.convert(nt),Be)}finally{const Le=J!==null?ze.get(J).__webglFramebuffer:null;ce.bindFramebuffer(U.FRAMEBUFFER,Le)}}},this.readRenderTargetPixelsAsync=async function(S,O,Z,X,K,Be,be,_e=0){if(!(S&&S.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let ye=ze.get(S).__webglFramebuffer;if(S.isWebGLCubeRenderTarget&&be!==void 0&&(ye=ye[be],Array.isArray(ye)&&(ye=ye[0])),ye)if(O>=0&&O<=S.width-X&&Z>=0&&Z<=S.height-K){ce.bindFramebuffer(U.FRAMEBUFFER,ye);const Le=S.textures[_e],qe=Le.format,nt=Le.type;S.textures.length>1&&U.readBuffer(U.COLOR_ATTACHMENT0+_e);const we=b0(Le);if(we.__formatReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(we.__typeReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");const it=U.createBuffer();U.bindBuffer(U.PIXEL_PACK_BUFFER,it),U.bufferData(U.PIXEL_PACK_BUFFER,Be.byteLength,U.STREAM_READ),U.readPixels(O,Z,X,K,de.convert(qe),de.convert(nt),0),U.bindBuffer(U.PIXEL_PACK_BUFFER,null);const bt=J!==null?ze.get(J).__webglFramebuffer:null;ce.bindFramebuffer(U.FRAMEBUFFER,bt);const At=U.fenceSync(U.SYNC_GPU_COMMANDS_COMPLETE,0);return U.flush(),await ld(U,At,4),U.bindBuffer(U.PIXEL_PACK_BUFFER,it),U.getBufferSubData(U.PIXEL_PACK_BUFFER,0,Be),U.bindBuffer(U.PIXEL_PACK_BUFFER,null),U.deleteBuffer(it),U.deleteSync(At),Be}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(S,O=null,Z=0){const X=Math.pow(2,-Z),K=Math.floor(S.image.width*X),Be=Math.floor(S.image.height*X),be=O!==null?O.x:0,_e=O!==null?O.y:0;We.setTexture2D(S,0),U.copyTexSubImage2D(U.TEXTURE_2D,Z,0,0,be,_e,K,Be),ce.unbindTexture()},this.copyTextureToTexture=function(S,O,Z=null,X=null,K=0,Be=0){let be,_e,ye,Le,qe,nt,we,it,bt;const At=S.isCompressedTexture?S.mipmaps[Be]:S.image;if(Z!==null)be=Z.max.x-Z.min.x,_e=Z.max.y-Z.min.y,ye=Z.isBox3?Z.max.z-Z.min.z:1,Le=Z.min.x,qe=Z.min.y,nt=Z.isBox3?Z.min.z:0;else{const xt=Math.pow(2,-K);be=Math.floor(At.width*xt),_e=Math.floor(At.height*xt),S.isDataArrayTexture?ye=At.depth:S.isData3DTexture?ye=Math.floor(At.depth*xt):ye=1,Le=0,qe=0,nt=0}X!==null?(we=X.x,it=X.y,bt=X.z):(we=0,it=0,bt=0);const Et=de.convert(O.format),Gt=de.convert(O.type);let Te;O.isData3DTexture?(We.setTexture3D(O,0),Te=U.TEXTURE_3D):O.isDataArrayTexture||O.isCompressedArrayTexture?(We.setTexture2DArray(O,0),Te=U.TEXTURE_2D_ARRAY):(We.setTexture2D(O,0),Te=U.TEXTURE_2D),ce.activeTexture(U.TEXTURE0),ce.pixelStorei(U.UNPACK_FLIP_Y_WEBGL,O.flipY),ce.pixelStorei(U.UNPACK_PREMULTIPLY_ALPHA_WEBGL,O.premultiplyAlpha),ce.pixelStorei(U.UNPACK_ALIGNMENT,O.unpackAlignment);const Yt=ce.getParameter(U.UNPACK_ROW_LENGTH),ct=ce.getParameter(U.UNPACK_IMAGE_HEIGHT),Ai=ce.getParameter(U.UNPACK_SKIP_PIXELS),Ht=ce.getParameter(U.UNPACK_SKIP_ROWS),nr=ce.getParameter(U.UNPACK_SKIP_IMAGES);ce.pixelStorei(U.UNPACK_ROW_LENGTH,At.width),ce.pixelStorei(U.UNPACK_IMAGE_HEIGHT,At.height),ce.pixelStorei(U.UNPACK_SKIP_PIXELS,Le),ce.pixelStorei(U.UNPACK_SKIP_ROWS,qe),ce.pixelStorei(U.UNPACK_SKIP_IMAGES,nt);const Jn=S.isDataArrayTexture||S.isData3DTexture,Ci=O.isDataArrayTexture||O.isData3DTexture;if(S.isDepthTexture){const xt=ze.get(S),Ut=ze.get(O),gn=ze.get(xt.__renderTarget),Bt=ze.get(Ut.__renderTarget);ce.bindFramebuffer(U.READ_FRAMEBUFFER,gn.__webglFramebuffer),ce.bindFramebuffer(U.DRAW_FRAMEBUFFER,Bt.__webglFramebuffer);for(let It=0;It<ye;It++)Jn&&(U.framebufferTextureLayer(U.READ_FRAMEBUFFER,U.COLOR_ATTACHMENT0,ze.get(S).__webglTexture,K,nt+It),U.framebufferTextureLayer(U.DRAW_FRAMEBUFFER,U.COLOR_ATTACHMENT0,ze.get(O).__webglTexture,Be,bt+It)),U.blitFramebuffer(Le,qe,Le+be,qe+_e,we,it,we+be,it+_e,U.DEPTH_BUFFER_BIT,U.NEAREST);ce.bindFramebuffer(U.READ_FRAMEBUFFER,null),ce.bindFramebuffer(U.DRAW_FRAMEBUFFER,null)}else if(K!==0||S.isRenderTargetTexture||ze.has(S)){const xt=ze.get(S),Ut=ze.get(O);ce.bindFramebuffer(U.READ_FRAMEBUFFER,T),ce.bindFramebuffer(U.DRAW_FRAMEBUFFER,I);for(let gn=0;gn<ye;gn++)Jn?U.framebufferTextureLayer(U.READ_FRAMEBUFFER,U.COLOR_ATTACHMENT0,xt.__webglTexture,K,nt+gn):U.framebufferTexture2D(U.READ_FRAMEBUFFER,U.COLOR_ATTACHMENT0,U.TEXTURE_2D,xt.__webglTexture,K),Ci?U.framebufferTextureLayer(U.DRAW_FRAMEBUFFER,U.COLOR_ATTACHMENT0,Ut.__webglTexture,Be,bt+gn):U.framebufferTexture2D(U.DRAW_FRAMEBUFFER,U.COLOR_ATTACHMENT0,U.TEXTURE_2D,Ut.__webglTexture,Be),K!==0?U.blitFramebuffer(Le,qe,Le+be,qe+_e,we,it,we+be,it+_e,U.COLOR_BUFFER_BIT,U.NEAREST):Ci?U.copyTexSubImage3D(Te,Be,we,it,bt+gn,Le,qe,be,_e):U.copyTexSubImage2D(Te,Be,we,it,Le,qe,be,_e);ce.bindFramebuffer(U.READ_FRAMEBUFFER,null),ce.bindFramebuffer(U.DRAW_FRAMEBUFFER,null)}else Ci?S.isDataTexture||S.isData3DTexture?U.texSubImage3D(Te,Be,we,it,bt,be,_e,ye,Et,Gt,At.data):O.isCompressedArrayTexture?U.compressedTexSubImage3D(Te,Be,we,it,bt,be,_e,ye,Et,At.data):U.texSubImage3D(Te,Be,we,it,bt,be,_e,ye,Et,Gt,At):S.isDataTexture?U.texSubImage2D(U.TEXTURE_2D,Be,we,it,be,_e,Et,Gt,At.data):S.isCompressedTexture?U.compressedTexSubImage2D(U.TEXTURE_2D,Be,we,it,At.width,At.height,Et,At.data):U.texSubImage2D(U.TEXTURE_2D,Be,we,it,be,_e,Et,Gt,At);ce.pixelStorei(U.UNPACK_ROW_LENGTH,Yt),ce.pixelStorei(U.UNPACK_IMAGE_HEIGHT,ct),ce.pixelStorei(U.UNPACK_SKIP_PIXELS,Ai),ce.pixelStorei(U.UNPACK_SKIP_ROWS,Ht),ce.pixelStorei(U.UNPACK_SKIP_IMAGES,nr),Be===0&&O.generateMipmaps===!0&&O.mipmapsAutoUpdate===!0&&U.generateMipmap(Te),ce.unbindTexture()},this.initRenderTarget=function(S){ze.get(S).__webglFramebuffer===void 0&&We.setupRenderTarget(S)},this.initTexture=function(S){S.isCubeTexture?We.setTextureCube(S,0):S.isData3DTexture?We.setTexture3D(S,0):S.isDataArrayTexture||S.isCompressedArrayTexture?We.setTexture2DArray(S,0):We.setTexture2D(S,0),ce.unbindTexture()},this.resetState=function(){z=0,L=0,J=null,ce.reset(),Ee.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Bn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;const t=this.getContext();t.drawingBufferColorSpace=st._getDrawingBufferColorSpace(e),t.unpackColorSpace=st._getUnpackColorSpace()}}const ys=new H;function dn(i,e,t,n,s,r){const a=2*Math.PI*s/4,o=Math.max(r-2*s,0),x=Math.PI/4;ys.copy(e),ys[n]=0,ys.normalize();const c=.5*a/(a+o),l=1-ys.angleTo(i)/x;return Math.sign(ys[t])===1?l*c:o/(a+o)+c+c*(1-l)}class o0 extends qn{constructor(e=1,t=1,n=1,s=2,r=.1){const a=s*2+1;if(r=Math.min(e/2,t/2,n/2,r),super(1,1,1,a,a,a),this.type="RoundedBoxGeometry",this.parameters={width:e,height:t,depth:n,segments:s,radius:r},a===1)return;const o=this.toNonIndexed();this.index=null,this.attributes.position=o.attributes.position,this.attributes.normal=o.attributes.normal,this.attributes.uv=o.attributes.uv;const x=new H,c=new H,l=new H(e,t,n).divideScalar(2).subScalar(r),d=this.attributes.position.array,u=this.attributes.normal.array,p=this.attributes.uv.array,E=d.length/6,A=new H,f=.5/a;for(let m=0,_=0;m<d.length;m+=3,_+=2)switch(x.fromArray(d,m),c.copy(x),c.x-=Math.sign(c.x)*f,c.y-=Math.sign(c.y)*f,c.z-=Math.sign(c.z)*f,c.normalize(),d[m+0]=l.x*Math.sign(x.x)+c.x*r,d[m+1]=l.y*Math.sign(x.y)+c.y*r,d[m+2]=l.z*Math.sign(x.z)+c.z*r,u[m+0]=c.x,u[m+1]=c.y,u[m+2]=c.z,Math.floor(m/E)){case 0:A.set(1,0,0),p[_+0]=dn(A,c,"z","y",r,n),p[_+1]=1-dn(A,c,"y","z",r,t);break;case 1:A.set(-1,0,0),p[_+0]=1-dn(A,c,"z","y",r,n),p[_+1]=1-dn(A,c,"y","z",r,t);break;case 2:A.set(0,1,0),p[_+0]=1-dn(A,c,"x","z",r,e),p[_+1]=dn(A,c,"z","x",r,n);break;case 3:A.set(0,-1,0),p[_+0]=1-dn(A,c,"x","z",r,e),p[_+1]=1-dn(A,c,"z","x",r,n);break;case 4:A.set(0,0,1),p[_+0]=1-dn(A,c,"x","y",r,e),p[_+1]=1-dn(A,c,"y","x",r,t);break;case 5:A.set(0,0,-1),p[_+0]=dn(A,c,"x","y",r,e),p[_+1]=1-dn(A,c,"y","x",r,t);break}}static fromJSON(e){return new o0(e.width,e.height,e.depth,e.segments,e.radius)}}const yi={bear:{name:"Bear",furs:["#6b4a33","#3b2a20","#c9b8a0"],snout:"muzzle",ears:"round",light:"#d8b58f"},raccoon:{name:"Raccoon",furs:["#7d7a78","#5f5a57"],snout:"short",ears:"pointy",light:"#e9e4de",mask:"#23201f"},owl:{name:"Owl",furs:["#8a6a4a","#b9b2a6","#4e4a52"],snout:"beak",ears:"tufts",light:"#e8d6b4",bigEyes:!0},cat:{name:"Cat",furs:["#e08a3a","#2c2a2e","#d9d4cc"],snout:"short",ears:"pointy",light:"#f3e6d6",whiskers:!0},goat:{name:"Goat",furs:["#d9ccb2","#7a6248"],snout:"long",ears:"side",light:"#efe6d4",horns:!0,beard:!0},badger:{name:"Badger",furs:["#3a3a3f"],snout:"long",ears:"round",light:"#f2f2f2",stripe:!0},rabbit:{name:"Rabbit",furs:["#e8e2da","#8a7360","#555"],snout:"short",ears:"long",light:"#fff6ee"},croc:{name:"Crocodile",furs:["#4f7a3a","#3a5f45"],snout:"croc",ears:"none",light:"#c9d18f",eyesTop:!0}},qm={none:"No hat",bowler:"Bowler",top:"Top hat",cap:"Cap",beanie:"Beanie",cowboy:"Cowboy hat",crown:"Crown"},Ym={none:"Nothing",specs:"Round specs",shades:"Shades",monocle:"Monocle",patch:"Eyepatch"},Km={none:"Nothing",bowtie:"Bow tie",scarf:"Scarf",chain:"Gold chain",kerchief:"Neckerchief"},No=["#2e3b55","#5a1f24","#2f4a33","#3b2b4f","#1d1d22","#7a5a2a","#c9c2b0","#9a3b18"],us={species:"raccoon",fur:0,hat:"cap",eyes:"none",neck:"kerchief",jacket:0},pi={Moss:{species:"bear",fur:0,hat:"beanie",eyes:"none",neck:"scarf",jacket:2},Vex:{species:"raccoon",fur:1,hat:"cap",eyes:"shades",neck:"chain",jacket:4},Abacus:{species:"owl",fur:1,hat:"none",eyes:"specs",neck:"bowtie",jacket:0},Parrot:{species:"cat",fur:0,hat:"bowler",eyes:"none",neck:"kerchief",jacket:7},Juniper:{species:"goat",fur:0,hat:"cowboy",eyes:"none",neck:"kerchief",jacket:5},Bramble:{species:"badger",fur:0,hat:"none",eyes:"patch",neck:"chain",jacket:1},Nettle:{species:"rabbit",fur:1,hat:"top",eyes:"none",neck:"bowtie",jacket:3},Tansy:{species:"croc",fur:1,hat:"cap",eyes:"specs",neck:"scarf",jacket:6},dealer:{species:"croc",fur:0,hat:"top",eyes:"monocle",neck:"bowtie",jacket:4},double:{species:"cat",fur:1,hat:"crown",eyes:"none",neck:"chain",jacket:3},shade:{species:"owl",fur:2,hat:"beanie",eyes:"shades",neck:"scarf",jacket:4}},Ft=(i,e={})=>new Mt({color:i,roughness:.75,metalness:0,...e}),Lr=()=>Ft("#d4a93c",{metalness:.85,roughness:.3}),Pt=(i,e,t=16)=>new $e(new ss(i,t,Math.round(t*.75)),e),Jt=(i,e,t,n,s=16)=>new $e(new fn(i,e,t,s),n),zn=(i,e,t,n)=>new $e(new qn(i,e,t),n),Gn=(i,e,t,n=12)=>new $e(new ia(i,e,n),t),Re=(i,e,t,n)=>(i.position.set(e,t,n),i);function Jm(i,e){const t=i.furs[e.fur%i.furs.length],n=Ft(t),s=Ft(i.light),r=Ft("#141010",{roughness:.4}),a=new Ot,o=Pt(.48,n,20);o.scale.set(1,i.snout==="croc"?.82:.95,.95),a.add(o);const x=new Ot;a.add(x);const c=i.bigEyes?.15:.1,l=i.eyesTop?.26:.08,d=i.bigEyes?.2:.17;for(const f of[-1,1]){const m=Re(Pt(c,Ft(i.bigEyes?"#f6c945":"#fbf6ea",{roughness:.3})),f*d,l,.38),_=Re(Pt(c*.5,r),f*d,l,.38+c*.7);x.add(m,_)}if(a.userData.eyes=x,i.mask){const f=Re(zn(.78,.18,.2,Ft(i.mask)),0,.08,.3);a.add(f)}if(i.stripe){const f=Re(zn(.14,.12,.8,s),0,.42,0);f.scale.set(1,1,1),a.add(f)}if(i.snout==="muzzle"){const f=Re(Pt(.22,s),0,-.12,.38);f.scale.set(1.1,.8,1),a.add(f,Re(Pt(.08,r),0,-.05,.58))}else if(i.snout==="short")a.add(Re(Pt(.15,s),0,-.13,.4),Re(Pt(.05,Ft("#d77a8a")),0,-.07,.54));else if(i.snout==="long"){const f=Gn(.17,.42,s);f.rotation.x=Math.PI/2,a.add(Re(f,0,-.1,.55),Re(Pt(.06,r),0,-.1,.76))}else if(i.snout==="beak"){const f=Gn(.09,.26,Ft("#e0a23a"));f.rotation.x=Math.PI/2+.5,a.add(Re(f,0,-.08,.5))}else if(i.snout==="croc"){const f=Re(zn(.42,.16,.7,n),0,-.05,.58),m=Re(zn(.38,.1,.62,s),0,-.18,.52);a.add(f,m);for(let _=0;_<5;_++)for(const b of[-1,1]){const C=Gn(.025,.06,Ft("#fff"));C.rotation.x=Math.PI,a.add(Re(C,b*.18,-.15,.35+_*.11))}a.add(Re(Pt(.04,r),-.08,.04,.9),Re(Pt(.04,r),.08,.04,.9))}if(i.whiskers)for(const f of[-1,1])for(const m of[-1,1]){const _=Jt(.006,.006,.34,Ft("#eee"),4);_.rotation.z=Math.PI/2+m*.15*f,a.add(Re(_,f*.24,-.1+m*.03,.46))}if(i.ears==="round")for(const f of[-1,1]){const m=Re(Pt(.14,n),f*.34,.38,0);m.scale.set(1,1,.5),a.add(m)}if(i.ears==="pointy")for(const f of[-1,1]){const m=Re(Gn(.15,.3,n,4),f*.3,.48,0);m.rotation.z=-f*.3,a.add(m)}if(i.ears==="long")for(const f of[-1,1]){const m=Re(new $e(new Ys(.09,.55,4,8),n),f*.17,.82,-.02);m.rotation.z=-f*.12,a.add(m)}if(i.ears==="side")for(const f of[-1,1]){const m=Re(Pt(.16,n),f*.5,.12,0);m.scale.set(1.6,.5,.7),m.rotation.z=f*.4,a.add(m)}if(i.ears==="tufts")for(const f of[-1,1]){const m=Re(Gn(.08,.24,n,5),f*.28,.5,0);m.rotation.z=-f*.5,a.add(m)}if(i.horns)for(const f of[-1,1]){const m=new $e(new wn(.16,.05,6,12,Math.PI*1.1),Ft("#bfae8a"));Re(m,f*.24,.42,-.08),m.rotation.set(0,f*Math.PI/2,0),a.add(m)}if(i.beard){const f=Gn(.1,.26,s,6);f.rotation.x=Math.PI,a.add(Re(f,0,-.42,.34))}const u=i.ears==="long"?.42:.4,p=new Ot;Re(p,0,u,0),a.add(p);const E=f=>Ft(f,{roughness:.6});if(e.hat==="bowler"){const f=Re(Pt(.32,E("#1b1714")),0,.06,0);f.scale.y=.75,p.add(f,Re(Jt(.48,.48,.04,E("#1b1714"),20),0,0,0),Re(Jt(.325,.325,.06,E("#5a1f24"),20),0,.06,0))}if(e.hat==="top"&&p.add(Re(Jt(.29,.31,.62,E("#151216"),20),0,.33,0),Re(Jt(.5,.5,.04,E("#151216"),20),0,.02,0),Re(Jt(.315,.315,.09,E("#7a1f2a"),20),0,.1,0)),e.hat==="cap"){const f=Re(Pt(.42,E("#c8322f")),0,-.04,0);f.scale.y=.6;const m=Re(zn(.42,.04,.34,E("#c8322f")),0,-.07,.42);p.add(f,m)}if(e.hat==="beanie"){const f=Re(Pt(.46,E(e===pi.shade?"#18161b":"#2f6b8a")),0,-.05,0);f.scale.y=.72,p.add(f,Re(new $e(new wn(.43,.06,8,20),E("#e9dcc0")),0,-.12,0)),p.children.at(-1).rotation.x=Math.PI/2,e!==pi.shade&&p.add(Re(Pt(.1,E("#e9dcc0")),0,.3,0))}if(e.hat==="cowboy"){const f=Re(Jt(.62,.62,.04,E("#7a5233"),24),0,0,0),m=Re(Jt(.26,.32,.34,E("#7a5233"),16),0,.18,0);p.add(f,m,Re(Jt(.325,.325,.06,E("#3a2416"),16),0,.06,0))}if(e.hat==="crown"){const f=Lr();p.add(Re(Jt(.3,.3,.2,f,16),0,.06,0));for(let m=0;m<6;m++){const _=m/6*Math.PI*2;p.add(Re(Gn(.06,.16,f,4),Math.sin(_)*.27,.22,Math.cos(_)*.27))}p.add(Re(Pt(.05,Ft("#c8322f",{roughness:.2})),0,.08,.3))}const A=.38+c*.9;if(e.eyes==="specs")for(const f of[-1,1]){const m=new $e(new wn(c*1.25,.018,6,16),Ft("#b08a3a",{metalness:.7,roughness:.3}));a.add(Re(m,f*d,l,A))}if(e.eyes==="shades"){const f=Ft("#0b0b0d",{roughness:.15,metalness:.4});for(const m of[-1,1])a.add(Re(zn(c*2.6,c*1.6,.04,f),m*d,l,A));a.add(Re(zn(.5,.03,.03,f),0,l+c*.5,A))}if(e.eyes==="monocle"){a.add(Re(new $e(new wn(c*1.35,.02,6,16),Lr()),d,l,A));const f=Jt(.008,.008,.4,Lr(),4);f.rotation.z=.3,a.add(Re(f,d+.08,l-.25,A-.02))}if(e.eyes==="patch"){a.add(Re(Jt(c*1.3,c*1.3,.03,r,12),-d,l,A-.01)),a.children.at(-1).rotation.x=Math.PI/2;const f=zn(.9,.025,.02,r);f.rotation.z=-.5,a.add(Re(f,0,l+.12,.33))}return a.userData.fur=n,a}class x0{constructor(e=us,{scale:t=1.35}={}){this.look=e;const n=yi[e.species]||yi.bear,s=this.group=new Ot;s.scale.setScalar(t);const r=Ft(No[e.jacket%No.length],{roughness:.85}),a=Ft("#e9dcc0"),o=this.body=new Ot;s.add(o);const x=new $e(new Ys(.5,.6,6,16),r);x.scale.set(1,1,.72),Re(x,0,.35,0),x.castShadow=!0;const c=Re(zn(.36,.5,.08,a),0,.55,.33);if(o.add(x,c),e.neck==="bowtie")for(const p of[-1,1]){const E=Gn(.09,.16,Ft("#8a1c22"),4);E.rotation.z=p*Math.PI/2,o.add(Re(E,p*.08,.85,.37))}if(e.neck==="scarf"){const p=new $e(new wn(.3,.09,8,20),Ft("#b8452f"));p.rotation.x=Math.PI/2,o.add(Re(p,0,.95,.02))}if(e.neck==="chain"){const p=new $e(new wn(.28,.025,6,24),Lr());p.rotation.x=Math.PI/2-.5,o.add(Re(p,0,.82,.12))}if(e.neck==="kerchief"){const p=Gn(.18,.26,Ft("#c8322f"),3);p.rotation.x=Math.PI,o.add(Re(p,0,.8,.36))}const l=this.head=Jm(n,e);Re(l,0,1.45,.05),l.traverse(p=>{p.isMesh&&(p.castShadow=!0)}),o.add(l);const d=l.userData.fur;this.arms=[-1,1].map(p=>{const E=new Ot;Re(E,p*.56,.82,.02);const A=new $e(new Ys(.13,.85,4,10),r);A.rotation.x=Math.PI/2,Re(A,0,0,.5),A.castShadow=!0;const f=Re(Pt(.15,d),0,0,1.02);return f.castShadow=!0,E.add(A,f),o.add(E),E.userData.hand=f,E}),this.rest=[this.aim(this.arms[0],new H(-.42,-.02,1)),this.aim(this.arms[1],new H(.42,-.02,1))],this.arms.forEach((p,E)=>p.quaternion.copy(this.rest[E]));const u=this.glass=new Ot;u.add(Jt(.09,.075,.18,new Sc({color:"#ffffff",transparent:!0,opacity:.35,roughness:.05}),12)),u.add(Re(Jt(.075,.068,.12,Ft("#d2281e",{emissive:"#5a0800",roughness:.3}),12),0,-.02,0)),Re(u,.85,.09,1.05),s.add(u),this.glassHome=u.position.clone(),this.puffs=Array.from({length:6},()=>{const p=Pt(.07,new Wr({color:"#ffffff",transparent:!0,opacity:0}),8);return l.add(p),p}),this.t=Math.random()*10,this.blinkAt=2+Math.random()*3,this.busy=null,this.flush=0,this.thinking=!1}aim(e,t){const n=new H(0,0,1),s=t.clone().sub(e.position).normalize();return new on().setFromUnitVectors(n,s)}update(e){this.t+=e;const t=this.t;this.busy||(this.body.position.y=Math.sin(t*1.6)*.015,this.head.rotation.y=Math.sin(t*.5)*.12+(this.thinking?Math.sin(t*2.2)*.08:0),this.head.rotation.z=this.thinking?.18:Math.sin(t*.7)*.03,this.body.rotation.x=this.thinking?.12:0);const n=this.head.userData.eyes;t>this.blinkAt&&(n.scale.y=.1,t>this.blinkAt+.12&&(n.scale.y=1,this.blinkAt=t+2+Math.random()*4)),this.flush>0&&(this.flush=Math.max(0,this.flush-e*.35),this.head.userData.fur.emissive.setRGB(this.flush*.8,0,0),this.puffs.forEach((s,r)=>{const a=(t*.8+r/6)%1;s.position.set(Math.sin(r*2.1)*.35,.3+a*.9,-.1+Math.cos(r)*.2),s.scale.setScalar(.6+a*1.4),s.material.opacity=this.flush*(1-a)*.7}))}async anim(e,t,n){await e.tween(t,n)}async tapBid(e){if(this.busy)return;this.busy="tap";const t=this.arms[1],n=this.rest[1],s=this.aim(t,new H(.3,.5,.95));await e.tween(160,r=>t.quaternion.slerpQuaternions(n,s,r)),await e.tween(120,r=>t.quaternion.slerpQuaternions(s,n,r*r)),this.head.rotation.x=.15,await e.tween(160,r=>{this.head.rotation.x=.15*(1-r)}),this.busy=null}async slam(e){this.busy="slam";const t=this.arms.map((n,s)=>this.aim(n,new H(s?.5:-.5,.9,.8)));await e.tween(220,n=>{this.arms.forEach((s,r)=>s.quaternion.slerpQuaternions(this.rest[r],t[r],n)),this.body.position.y=n*.15,this.body.rotation.x=n*.25}),await e.tween(110,n=>{this.arms.forEach((s,r)=>s.quaternion.slerpQuaternions(t[r],this.rest[r],n)),this.body.position.y=.15*(1-n)}),e.shake(.35),await e.tween(420,n=>{this.head.rotation.y=Math.sin(n*Math.PI*4)*.35*(1-n)}),this.body.rotation.x=0,this.busy=null}async drink(e){this.busy="drink";const t=this.arms[1],n=this.rest[1],s=new H(.12,1.25,.55),r=this.aim(t,s),a=t.userData.hand,o=this.glass,x=this.glassHome.clone();await e.tween(260,c=>{t.quaternion.slerpQuaternions(n,this.aim(t,new H(.6,.05,1)),c)}),await e.tween(420,c=>{t.quaternion.slerpQuaternions(this.aim(t,new H(.6,.05,1)),r,c);const l=new H;a.getWorldPosition(l),this.group.worldToLocal(l),o.position.lerpVectors(x,l.add(new H(0,.1,.05)),Math.min(1,c*1.3)),this.head.rotation.x=-.45*c}),await e.tween(260,()=>{}),this.flush=1,await e.tween(300,c=>{t.quaternion.slerpQuaternions(r,n,c),o.position.lerpVectors(o.position.clone(),x,c),this.head.rotation.x=-.45*(1-c)}),o.position.copy(x),await e.tween(500,c=>{this.body.position.x=Math.sin(c*60)*.03*(1-c)}),this.body.position.x=0,this.busy=null}async cheer(e){this.busy="cheer";const t=this.arms.map((n,s)=>this.aim(n,new H(s?.7:-.7,2,.3)));await e.tween(260,n=>this.arms.forEach((s,r)=>s.quaternion.slerpQuaternions(this.rest[r],t[r],n))),await e.tween(500,n=>{this.body.position.y=Math.abs(Math.sin(n*Math.PI*2))*.12}),await e.tween(260,n=>this.arms.forEach((s,r)=>s.quaternion.slerpQuaternions(t[r],this.rest[r],n))),this.busy=null}async slump(e){this.busy="slump",await e.tween(500,t=>{this.body.rotation.x=.35*t,this.head.rotation.x=.4*t}),this.busy="out"}}let un=null;const Oa=new Map;function di(i,e=160){const t=JSON.stringify(i)+e;if(Oa.has(t))return Oa.get(t);if(!un){const a=document.createElement("canvas"),o=new a0({canvas:a,alpha:!0,antialias:!0,preserveDrawingBuffer:!0});o.outputColorSpace=St;const x=new e0;x.add(new i0("#fff1dc","#2a1a20",1.6));const c=new Pc("#ffd9a0",2.2);c.position.set(2,3,4),x.add(c);const l=new Qt(30,1,.1,50);un={renderer:o,scene:x,cam:l}}un.renderer.setPixelRatio(1),un.renderer.setSize(e,e,!1);const n=new x0(i,{scale:1});un.scene.add(n.group);const s=i.hat==="top"||i.species==="rabbit";un.cam.position.set(.9,1.75+(s?.2:0),3.4),un.cam.lookAt(0,1.45+(s?.2:0),0),un.renderer.render(un.scene,un.cam);const r=un.renderer.domElement.toDataURL();return un.scene.remove(n.group),n.group.traverse(a=>{a.isMesh&&a.geometry.dispose()}),Oa.set(t,r),r}function Zm(i){const e=new a0({canvas:i,alpha:!0,antialias:!0});e.outputColorSpace=St,e.setPixelRatio(Math.min(devicePixelRatio,2));const t=new e0;t.add(new i0("#fff1dc","#2a1a20",1.4));const n=new wc("#ffd9a0",40,20,.6,.5);n.position.set(1.5,5,4),t.add(n);const s=new Qt(32,1,.1,50);s.position.set(0,1.5,4.6),s.lookAt(0,1.05,0);const r=Jt(.9,.9,.08,Ft("#3a2416"),32);r.position.y=-.62,t.add(r);let a=null,o=!0,x=performance.now();const c={tween:(u,p)=>new Promise(E=>{const A=performance.now(),f=()=>{const m=Math.min(1,(performance.now()-A)/u);p(m),m<1?requestAnimationFrame(f):E()};f()}),shake(){}},l=u=>{a&&t.remove(a.group),a=new x0(u,{scale:1}),a.group.position.y=-.55,a.glass.visible=!1,t.add(a.group)},d=()=>{if(!o)return;requestAnimationFrame(d);const u=i.clientWidth,p=i.clientHeight;i.width!==Math.round(u*e.getPixelRatio())&&(e.setSize(u,p,!1),s.aspect=u/p,s.updateProjectionMatrix());const E=performance.now(),A=(E-x)/1e3;x=E,a&&(a.update(A),a.group.rotation.y=Math.sin(E/1400)*.5),e.render(t,s)};return d(),{set:l,cheer:()=>a?.cheer(c),stop:()=>{o=!1,e.dispose()}}}const bx={1:[[.5,.5]],2:[[.27,.27],[.73,.73]],3:[[.27,.27],[.5,.5],[.73,.73]],4:[[.27,.27],[.73,.27],[.27,.73],[.73,.73]],5:[[.27,.27],[.73,.27],[.5,.5],[.27,.73],[.73,.73]],6:[[.27,.25],[.73,.25],[.27,.5],[.73,.5],[.27,.75],[.73,.75]]},Xr={standard:{body:"#efe6cf",pip:"#1d1a17"},loaded:{body:"#b3262d",pip:"#fff4e0",hot:"#ffcc33"},glass:{body:"#9fd8ff",pip:"#ffffff"},lead:{body:"#555a61",pip:"#e7e2da"},echo:{body:"#6a4bcf",pip:"#f3eaff"},split:{body:"#1f9c95",pip:"#fff6e6"}},Uo=[3,4,1,6,2,5],Qm=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];function Wc(i,e,t={}){const s=document.createElement("canvas");s.width=s.height=128;const r=s.getContext("2d");r.fillStyle=i.body,r.fillRect(0,0,128,128);const a=r.createRadialGradient(128*.35,128*.3,128*.1,128*.5,128*.5,128*.75);a.addColorStop(0,"rgba(255,255,255,.12)"),a.addColorStop(1,"rgba(0,0,0,.12)"),r.fillStyle=a,r.fillRect(0,0,128,128);const o=(x,c,l,d)=>{r.fillStyle=d,r.beginPath(),r.arc(x,c,l,0,Math.PI*2),r.fill(),r.fillStyle="rgba(0,0,0,.25)",r.beginPath(),r.arc(x+l*.15,c+l*.2,l*.8,0,Math.PI*2),r.fill(),r.fillStyle=d,r.beginPath(),r.arc(x,c,l*.82,0,Math.PI*2),r.fill()};if(t.question)return r.fillStyle=i.pip,r.font="700 88px Georgia, serif",r.textAlign="center",r.textBaseline="middle",r.fillText("?",128/2,128/2+4),s;if(t.split){r.fillStyle="rgba(0,0,0,.3)",r.fillRect(128/2-2,10,4,108);for(const[x,c]of t.split.entries())for(const[l,d]of bx[c])o(x*128/2+l*128/2,d*128,6.5,i.pip);return s}for(const[x,c]of bx[e])o(x*128,c*128,e===1?15:11,t.hot?i.hot:i.pip);return s}function $c(i){const e=new Zi(i);return e.anisotropy=4,e.colorSpace=St,e}const za=new Map;function wx(i){const e=i.type+(i.type==="loaded"?i.loadedFace:"");if(za.has(e))return za.get(e);const t=Xr[i.type],n=Uo.map(s=>{const r=i.type==="lead"?1:s,a=$c(Wc(t,r,{hot:i.type==="loaded"&&s===i.loadedFace}));return i.type==="glass"?new Sc({map:a,transparent:!0,opacity:.72,roughness:.08,clearcoat:1,clearcoatRoughness:.05}):i.type==="lead"?new Mt({map:a,metalness:.75,roughness:.35}):new Mt({map:a,roughness:.45,metalness:.02})});return za.set(e,n),n}const Tx=i=>1-Math.pow(1-i,3),Ga=i=>i<.5?4*i*i*i:1-Math.pow(-2*i+2,3)/2;class jm{constructor(e){this.canvas=e;const t=this.renderer=new a0({canvas:e,antialias:!0,powerPreference:"high-performance"});t.setPixelRatio(Math.min(devicePixelRatio||1,1.75)),t.shadowMap.enabled=!0,t.shadowMap.type=Rs,t.outputColorSpace=St,t.toneMapping=Wo,t.toneMappingExposure=1.05;const n=this.scene=new e0;n.background=new Ye("#0b0807"),n.fog=new jo("#0b0807",9,26),this.camera=new Qt(55,1,.1,60),this.mode="seat",this.camPos=new H,this.camAt=new H,this.views={},n.add(new i0("#ffd7a8","#120a10",.35));const s=this.lamp=new wc("#ffcf8a",160,18,.72,.5,1.4);s.position.set(0,6.2,0),s.target.position.set(0,0,.2),s.castShadow=!0,s.shadow.mapSize.set(1024,1024),s.shadow.bias=-4e-4,s.shadow.radius=4,n.add(s,s.target);const r=new Pc("#ffd9b0",.9);r.position.set(0,4,9),n.add(r);const a=new $e(new fn(.02,.02,4,6),new Mt({color:"#111"}));a.position.set(0,9,0),n.add(a);const o=new $e(new ia(.9,.6,24,1,!0),new Mt({color:"#2f5a3e",side:pn,roughness:.5,metalness:.3}));o.position.set(0,6.8,0),n.add(o);const x=new $e(new ss(.2,12,8),new Wr({color:"#fff1c8"}));x.position.set(0,6.55,0),n.add(x);const c=document.createElement("canvas");c.width=256,c.height=256;const l=c.getContext("2d");l.fillStyle="#2a1712",l.fillRect(0,0,256,256);for(let W=0;W<16;W++)for(let V=0;V<8;V++){const re=W%2*16,ue=30+Math.random()*18;l.fillStyle=`hsl(${10+Math.random()*10},${35+Math.random()*15}%,${ue*.55}%)`,l.fillRect(V*32+re-16+1,W*16+1,30,14)}const d=new Zi(c);d.colorSpace=St,d.wrapS=d.wrapT=Ws,d.repeat.set(10,3);const u=new $e(new fn(14,14,12,48,1,!0),new Mt({map:d,side:jt,roughness:.95}));u.position.y=3.5,n.add(u);const p=(W,V,re,ue)=>{const G=document.createElement("canvas");G.width=W,G.height=V;const ae=G.getContext("2d");ae.fillStyle=re,ae.fillRect(0,0,W,V);for(let pe=0;pe<ue;pe++){ae.strokeStyle=`rgba(0,0,0,${.08+Math.random()*.12})`,ae.lineWidth=1+Math.random()*2,ae.beginPath();const he=Math.random()*V;ae.moveTo(0,he);for(let Se=0;Se<=W;Se+=16)ae.lineTo(Se,he+Math.sin(Se/30+pe)*3);ae.stroke()}for(let pe=0;pe<40;pe++){ae.strokeStyle="rgba(255,230,190,.05)",ae.beginPath();const he=Math.random()*W,Se=Math.random()*V;ae.moveTo(he,Se),ae.lineTo(he+Math.random()*40-20,Se+Math.random()*6),ae.stroke()}const xe=new Zi(G);return xe.colorSpace=St,xe.wrapS=xe.wrapT=Ws,xe},E=p(256,256,"#3a2418",60);E.repeat.set(6,6);const A=new $e(new ks(14,48),new Mt({map:E,roughness:.9}));A.rotation.x=-Math.PI/2,A.position.y=-2.6,A.receiveShadow=!0,n.add(A);const f=new Ot;f.position.set(0,-2.6,-10.5),n.add(f);const m=new $e(new qn(14,2.2,1.2),new Mt({map:p(256,64,"#4a2c1a",20),roughness:.6}));m.position.y=1.1,f.add(m);const _=["#2f6b3a","#7a3b12","#9ab8c9","#5a1f24","#c9a24a","#2b4a6a"];for(let W=0;W<3;W++){const V=new $e(new qn(12,.12,.7),new Mt({color:"#3a2214"}));V.position.set(0,3.6+W*1.3,-.9),f.add(V);for(let re=0;re<18;re++){const ue=_[(re*7+W*3)%_.length],G=new Mt({color:ue,roughness:.15,metalness:.1,emissive:ue,emissiveIntensity:.25,transparent:!0,opacity:.9}),ae=.6+(re*13+W)%5*.08,xe=new $e(new fn(.13,.15,ae,10),G);xe.position.set(-5.5+re*.65,3.66+W*1.3+ae/2,-.9);const pe=new $e(new fn(.04,.06,.25,8),G);pe.position.set(xe.position.x,xe.position.y+ae/2+.12,-.9),f.add(xe,pe)}}const b=(W,V,re)=>{const ue=document.createElement("canvas");ue.width=512,ue.height=128;const G=ue.getContext("2d");G.font='700 92px "Bebas Neue", Impact, sans-serif',G.textAlign="center",G.textBaseline="middle",G.shadowColor=V,G.shadowBlur=28,G.fillStyle=V,G.fillText(W,256,68),G.shadowBlur=8,G.fillStyle="#fff",G.globalAlpha=.55,G.fillText(W,256,68);const ae=new Zi(ue);return ae.colorSpace=St,new $e(new ls(re,re/4),new Wr({map:ae,transparent:!0,depthWrite:!1}))};this.neonA=b("BLUFF","#ff4f8b",4.2),this.neonA.position.set(-2.6,7.6,-10.9),n.add(this.neonA),this.neonB=b("RUN","#39d0c0",3),this.neonB.position.set(2.8,7.6,-10.9),n.add(this.neonB);const C=new ax("#ff4f8b",18,12,1.6);C.position.set(-3,7,-9.5),n.add(C);const D=new ax("#39d0c0",14,12,1.6);D.position.set(3,7,-9.5),n.add(D),this.neonLights=[C,D];const v=new $e(new fn(4.3,4.3,.3,64),new Mt({map:p(512,512,"#4a2a17",90),roughness:.55}));v.position.y=-.15,v.receiveShadow=!0,v.castShadow=!0,n.add(v);const h=document.createElement("canvas");h.width=h.height=256;const g=h.getContext("2d"),B=g.createRadialGradient(128,128,20,128,128,128);B.addColorStop(0,"#2b6a46"),B.addColorStop(1,"#173d29"),g.fillStyle=B,g.fillRect(0,0,256,256);for(let W=0;W<5e3;W++)g.fillStyle=Math.random()<.5?"rgba(0,0,0,.08)":"rgba(255,255,255,.035)",g.fillRect(Math.random()*256,Math.random()*256,1,1);for(let W=0;W<14;W++){g.strokeStyle="rgba(0,0,0,.18)",g.lineWidth=2,g.beginPath();const V=Math.random()*256,re=Math.random()*256;g.arc(V,re,10+Math.random()*8,0,6.3),g.stroke()}const M=new Zi(h);M.colorSpace=St;const y=new $e(new ks(3.7,64),new Mt({map:M,roughness:.95}));y.rotation.x=-Math.PI/2,y.position.y=.006,y.receiveShadow=!0,n.add(y);const w=new $e(new wn(3.72,.04,6,96),new Mt({color:"#c9a24a",metalness:.85,roughness:.3}));w.rotation.x=Math.PI/2,w.position.y=.02,n.add(w);const R=new $e(new fn(.5,.9,2.4,16),new Mt({color:"#2a1810"}));R.position.y=-1.4,n.add(R);const T=(W,V,re)=>{const ue=new Mt({color:re,roughness:.1,transparent:!0,opacity:.85}),G=new $e(new fn(.17,.19,.7,12),ue);G.position.set(W,.35,V),G.castShadow=!0;const ae=new $e(new fn(.06,.09,.35,10),ue);ae.position.set(W,.87,V),ae.castShadow=!0,n.add(G,ae)};T(-3.2,1.2,"#2f6b3a"),T(3.3,.9,"#7a3b12"),T(2.9,-1.8,"#2f6b3a");const I=new $e(new ss(.42,16,8,0,Math.PI*2,Math.PI/2,Math.PI/2),new Mt({color:"#7a4a28",side:pn}));I.rotation.x=Math.PI,I.position.set(-2.8,.42,-1.2),n.add(I);for(let W=0;W<14;W++){const V=new $e(new ss(.07,6,4),new Mt({color:"#c99a5a"}));V.position.set(-2.8+(Math.random()-.5)*.45,.3+Math.random()*.1,-1.2+(Math.random()-.5)*.45),n.add(V)}const z=new en,L=220,J=new Float32Array(L*3);for(let W=0;W<L;W++){const V=Math.random()*6.28,re=Math.random()*3;J.set([Math.cos(V)*re,Math.random()*6,Math.sin(V)*re],W*3)}z.setAttribute("position",new fi(J,3)),this.dust=new Ud(z,new Bc({color:"#ffe2b0",size:.035,transparent:!0,opacity:.55,depthWrite:!1})),n.add(this.dust),this.cupGeo=new n0([[.62,0],[.66,.05],[.6,.85],[.52,.95],[.5,.95],[.56,.84],[.6,.06],[.58,.02]].map(([W,V])=>new Ke(W,V)),24),this.cupMat=new Mt({color:"#6b3a22",roughness:.7,side:pn}),this.dieGeo=new o0(.6,.6,.6,3,.09),this.seats=[],this.tweens=[],this.shakeT=0,this.shakeAmp=0,this.clock=new Jd?{t:performance.now(),getDelta(){const W=performance.now(),V=(W-this.t)/1e3;return this.t=W,Math.min(V,.1)}}:new Qd,this.resize(),this.setView("seat",0),addEventListener("resize",()=>this.resize());const $=()=>{requestAnimationFrame($),this.frame()};$()}resize(){const e=this.canvas.clientWidth||innerWidth,t=this.canvas.clientHeight||innerHeight;this.renderer.setSize(e,t,!1),this.camera.aspect=e/t;const n=e/t<1.05;if(this.views={seat:{pos:new H(0,n?4.6:4,n?7.9:7.2),at:new H(0,1.25,-1.6),fov:n?60:46},top:{pos:new H(0,n?11.4:9.5,n?6.2:5.6),at:new H(0,0,-.4),fov:n?56:44}},!this.tweening){const s=this.views[this.mode];this.camPos.copy(s.pos),this.camAt.copy(s.at),this.camera.fov=s.fov}this.camera.updateProjectionMatrix()}async setView(e,t=650){this.mode=e;const n=this.views[e],s=this.camPos.clone(),r=this.camAt.clone(),a=this.camera.fov;if(!t){this.camPos.copy(n.pos),this.camAt.copy(n.at),this.camera.fov=n.fov,this.camera.updateProjectionMatrix();return}this.tweening=!0,await this.tween(t,o=>{const x=Ga(o);this.camPos.lerpVectors(s,n.pos,x),this.camAt.lerpVectors(r,n.at,x),this.camera.fov=a+(n.fov-a)*x,this.camera.updateProjectionMatrix()}),this.tweening=!1}setup(e,{looks:t={}}={}){for(const s of this.seats)this.scene.remove(s.group),s.char&&this.scene.remove(s.char.group);this.seats=[];const n=e.players.length-1;e.players.forEach((s,r)=>{let a,o,x;if(s.human)a=-.3,o=2.45,x=0;else{const f=r-1,m=n===1?0:n===2?.62:.95;x=n===1?0:-m+2*m*f/(n-1),a=Math.sin(x)*2.25,o=-Math.cos(x)*2.25}const c=new Ot;c.position.set(a,0,o),c.rotation.y=-x,this.scene.add(c);const l=new Ot,d=new $e(this.cupGeo,this.cupMat);d.castShadow=!0;const u=new $e(new ks(.52,24),this.cupMat);u.rotation.x=-Math.PI/2,u.position.y=.95;const p=new $e(new wn(.645,.03,6,24),new Mt({color:s.boss?"#c9a24a":"#3b1d10",metalness:s.boss?.8:0,roughness:.4}));p.rotation.x=Math.PI/2,p.position.y=.12,l.add(d,u,p),l.scale.setScalar(1.15),c.add(l);const E=new Ot;c.add(E);let A=null;if(!s.human){const f=t[s.id]||pi[s.boss]||pi[s.name]||pi.Moss;A=new x0(f,{scale:1.5});const m=4.15;A.group.position.set(Math.sin(x)*m,-.05,-Math.cos(x)*m),A.group.rotation.y=-x,A.group.traverse(_=>{_.isMesh&&(_.castShadow=!0)}),this.scene.add(A.group)}this.seats.push({id:s.id,human:!!s.human,group:c,cup:l,dice:E,meshes:[],lifted:!1,char:A})})}character(e){return this.seat(e)?.char||null}cardTexture(e){if(this._ctex=this._ctex||new Map,this._ctex.has(e))return this._ctex.get(e);const t=256,n=360,s=document.createElement("canvas");s.width=t,s.height=n;const r=s.getContext("2d"),a=(x,c,l,d,u)=>{r.beginPath(),r.moveTo(x+u,c),r.arcTo(x+l,c,x+l,c+d,u),r.arcTo(x+l,c+d,x,c+d,u),r.arcTo(x,c+d,x,c,u),r.arcTo(x,c,x+l,c,u),r.closePath()};if(e==="back"){r.fillStyle="#6e1a1d",a(0,0,t,n,22),r.fill(),r.strokeStyle="#d4a93c",r.lineWidth=6,a(14,14,t-28,n-28,14),r.stroke(),r.globalAlpha=.25,r.strokeStyle="#f1d27a",r.lineWidth=2;for(let x=-n;x<t+n;x+=18)r.beginPath(),r.moveTo(x,20),r.lineTo(x+n,n-20),r.stroke(),r.beginPath(),r.moveTo(x+n,20),r.lineTo(x,n-20),r.stroke();r.globalAlpha=1,r.fillStyle="#6e1a1d",r.beginPath(),r.arc(t/2,n/2,46,0,7),r.fill(),r.strokeStyle="#d4a93c",r.lineWidth=5,r.stroke(),r.fillStyle="#d4a93c",r.font='400 58px "Bebas Neue", Impact, sans-serif',r.textAlign="center",r.textBaseline="middle",r.fillText("BR",t/2,n/2+3)}else{const x={K:"#1d2a44",Q:"#8a1c22",A:"#1d1a17",J:"#5a2a8a"}[e];r.fillStyle="#f2e7cf",a(0,0,t,n,22),r.fill(),r.strokeStyle="#c9b28a",r.lineWidth=4,a(10,10,t-20,n-20,14),r.stroke(),r.fillStyle=x,r.textAlign="center",r.textBaseline="middle",r.font='400 64px "Bebas Neue", Impact, sans-serif';const c=e==="J"?"★":e;if(r.fillText(c,40,50),r.save(),r.translate(t-40,n-50),r.rotate(Math.PI),r.fillText(c,0,0),r.restore(),r.save(),r.translate(t/2,n/2),e==="K"&&(r.beginPath(),r.moveTo(-60,30),r.lineTo(-60,-30),r.lineTo(-30,5),r.lineTo(0,-45),r.lineTo(30,5),r.lineTo(60,-30),r.lineTo(60,30),r.closePath(),r.fill(),r.fillRect(-60,38,120,14)),e==="Q"){for(let l=0;l<6;l++)r.rotate(Math.PI/3),r.beginPath(),r.ellipse(0,-30,18,34,0,0,7),r.fill();r.fillStyle="#f2e7cf",r.beginPath(),r.arc(0,0,16,0,7),r.fill()}if(e==="A"&&(r.beginPath(),r.moveTo(0,-70),r.lineTo(52,0),r.lineTo(0,70),r.lineTo(-52,0),r.closePath(),r.fill()),e==="J"){r.beginPath();for(let l=0;l<10;l++){const d=l%2?30:72,u=l*Math.PI/5-Math.PI/2;r.lineTo(Math.cos(u)*d,Math.sin(u)*d)}r.closePath(),r.fill()}r.restore(),r.font='400 38px "Bebas Neue", Impact, sans-serif',r.fillText({K:"KING",Q:"QUEEN",A:"ACE",J:"JOKER"}[e],t/2,n-52)}const o=new Zi(s);return o.colorSpace=St,o.anisotropy=4,this._ctex.set(e,o),o}makeCard(e=null){const t=new Ot,n=this._cgeo||(this._cgeo=new ls(.72,1.01)),s=new $e(n,new Mt({map:this.cardTexture("back"),roughness:.6})),r=new $e(n,new Mt({map:this.cardTexture(e||"A"),roughness:.5}));return r.rotation.y=Math.PI,r.visible=!!e,s.castShadow=r.castShadow=!0,t.add(s,r),t.userData={front:r,back:s},t}setCardFace(e,t){e.userData.front.material.map=this.cardTexture(t),e.userData.front.material.needsUpdate=!0,e.userData.front.visible=!0}cardMode(e){this.cards=e;for(const t of this.seats)t.cup.visible=!e,t.dice.visible=!e&&t.human;this.cardRoot||(this.cardRoot=new Ot,this.scene.add(this.cardRoot)),this.clearCards()}clearCards(){this.cardRoot&&(this.cardRoot.clear(),this.fans=new Map,this.pile=[],this.lastPlay=[],this.tableCard&&(this.scene.remove(this.tableCard),this.tableCard=null))}dealCards(e,t){this.clearCards();for(const n of this.seats){if(n.human)continue;const s=e[n.id]||0,r=[];for(let a=0;a<s;a++){const o=this.makeCard();this.cardRoot.add(o),r.push(o)}this.fans.set(n.id,r),this.layoutFan(n)}if(t){const n=this.tableCard=this.makeCard(t);n.scale.setScalar(1.25),n.position.set(0,.03,-.55),n.rotation.set(-Math.PI/2,0,0),n.rotateY(Math.PI),this.scene.add(n)}}layoutFan(e){e.group.updateMatrixWorld(!0);const t=this.fans.get(e.id)||[];t.forEach((n,s)=>{const r=s-(t.length-1)/2,a=new H(r*.2,1.05+Math.abs(r)*-.03,-1.25-Math.abs(r)*.01);n.position.copy(a.applyMatrix4(e.group.matrixWorld)),n.scale.setScalar(.85),n.quaternion.copy(e.group.quaternion).multiply(new on().setFromEuler(new mn(-.25,0,-r*.12)))})}async playCards(e,t){const n=this.seat(e);if(!n)return;const s=this.fans.get(e)||[],r=[];for(let c=0;c<t;c++){let l=s.pop();l||(l=this.makeCard(),l.position.set(n.group.position.x,.6,n.group.position.z+(n.human?.6:0)),l.rotation.set(-1.2,0,0),this.cardRoot.add(l)),r.push(l)}n&&!n.human&&this.layoutFan(n);const a=this.pile.length,o=r.map(c=>({p:c.position.clone(),q:c.quaternion.clone()})),x=r.map((c,l)=>{const d=a+l;return{p:new H((this.R2(d)-.5)*.5,.02+d*.006,.35+(this.R2(d+7)-.5)*.4),q:new on().setFromEuler(new mn(-Math.PI/2,0,(this.R2(d+3)-.5)*1.2))}});await this.tween(420,c=>{const l=Tx(c);r.forEach((d,u)=>{d.position.lerpVectors(o[u].p,x[u].p,l),d.position.y+=Math.sin(c*Math.PI)*.5,d.quaternion.slerpQuaternions(o[u].q,x[u].q,l)})}),this.pile.push(...r),this.lastPlay=r}R2(e){const t=Math.sin(e*127.1+311.7)*43758.5453;return t-Math.floor(t)}async revealPlay(e,t,n){const s=this.lastPlay.length?this.lastPlay:this.pile.slice(-e.length);s.forEach((c,l)=>this.setCardFace(c,e[l]?.rank||"A"));const r=s.map(c=>c.quaternion.clone()),a=s.map(c=>c.position.clone()),o=s.map((c,l)=>new on().setFromEuler(new mn(-Math.PI/2-.5,Math.PI,(l-(s.length-1)/2)*.15))),x=s.map((c,l)=>new H((l-(s.length-1)/2)*.85,.9,.7));await this.tween(600,c=>{const l=Ga(c);s.forEach((d,u)=>{d.quaternion.slerpQuaternions(r[u],o[u],l),d.position.lerpVectors(a[u],x[u],l)})}),s.forEach((c,l)=>{const d=e[l]&&(e[l].rank===t||e[l].rank==="J"),u=c.userData.front.material;u.emissive=new Ye(d?"#1f8a4a":"#a3211a"),u.emissiveIntensity=d?.25:.45}),n&&this.shake(.25)}seat(e){return this.seats.find(t=>t.id===e)}screenPos(e,t=1.4){const n=this.seat(e);if(!n)return null;const s=n.char?n.char.group:n.group,r=new H(0,n.char?2.45:t,0).applyMatrix4(s.matrixWorld).project(this.camera),a=this.canvas.getBoundingClientRect();return{x:a.left+(r.x*.5+.5)*a.width,y:a.top+(-r.y*.5+.5)*a.height}}tween(e,t,n){return new Promise(s=>this.tweens.push({t0:performance.now(),ms:e,fn:t,done:()=>{n?.(),s()}}))}shake(e=.25,t=400){this.shakeAmp=e,this.shakeT=t}layout(e,t=.56){const n=[],s=Math.min(e,e>4?3:e);for(let r=0;r<e;r++){const a=Math.floor(r/s),o=r%s,x=Math.min(s,e-a*s);n.push([(o-(x-1)/2)*t,(a-(Math.ceil(e/s)-1)/2)*t])}return n}quatFor(e,t){const n=Uo.indexOf(e),s=new H(...Qm[n]),r=new on().setFromUnitVectors(s,new H(0,1,0));return new on().setFromAxisAngle(new H(0,1,0),t).multiply(r)}buildDice(e,t,{hideSixes:n=!1}={}){e.dice.clear(),e.meshes=[];const s=this.layout(t.length,e.human?.8:.66);t.forEach((r,a)=>{let o=wx(r);const x=r.type==="lead"?1:r.face;if(r.type==="split"||n&&r.face===6&&r.type!=="split"){const l=Uo.indexOf(x);o=[...o];const d=Xr[r.type],u=o[l].clone();u.map=$c(Wc(d,x,r.type==="split"?{split:[r.face,r.face2]}:{question:!0})),o[l]=u}const c=new $e(this.dieGeo,o);c.castShadow=!0,c.receiveShadow=!0,c.position.set(s[a][0],.3,s[a][1]),c.quaternion.copy(this.quatFor(x,(Math.random()-.5)*.5)),c.userData={die:r,base:c.position.clone()},e.dice.add(c),e.meshes.push(c)})}async liftCup(e,t=!0,n=420){if(e.lifted===t)return;e.lifted=t;const s=e.cup,a=(e.human?new H(2.25,0,.55):new H(0,1.4,-.95)).applyQuaternion(e.group.quaternion.clone().invert()),o=s.position.clone(),x=s.rotation.x,c=t?a:new H(0,0,0),l=t?e.human?0:-.35:0;await this.tween(n,d=>{const u=Ga(d);s.position.lerpVectors(o,c,u),s.rotation.x=x+(l-x)*u})}async roll(e){const t=e.human;await Promise.all(this.seats.map(s=>this.liftCup(s,!1,260)));for(const s of this.seats){const r=e.players.find(a=>a.id===s.id);this.buildDice(s,r.out?[]:r.dice,{hideSixes:s.human&&e.rules.hideSixes}),s.dice.visible=!r.out&&s.human,s.cup.visible=!r.out}await this.tween(700,s=>{for(const r of this.seats)r.cup.position.x=Math.sin(s*60+r.group.position.x*3)*.08*(1-s),r.cup.rotation.z=Math.sin(s*47+r.group.position.z)*.12*(1-s)},()=>this.seats.forEach(s=>{s.cup.position.x=0,s.cup.rotation.z=0}));const n=this.seat(t.id);if(!t.out){const s=n.meshes.map(r=>({q0:new on().setFromEuler(new mn(Math.random()*6,Math.random()*6,Math.random()*6)),q1:r.quaternion.clone(),p:r.userData.base.clone()}));n.meshes.forEach((r,a)=>r.quaternion.copy(s[a].q0)),this.liftCup(n,!0,380),await this.tween(620,r=>{n.meshes.forEach((a,o)=>{const x=s[o],c=Tx(Math.min(1,r*1.1+o*.03));a.quaternion.slerpQuaternions(x.q0,x.q1,c),a.position.y=.3+Math.abs(Math.sin(c*Math.PI*2.2))*.6*(1-c)})})}}async refreshMine(e){const t=this.seat(e.human.id),n=t.meshes.map(s=>s.userData.die.face);this.buildDice(t,e.human.dice,{hideSixes:e.rules.hideSixes}),await this.tween(360,s=>t.meshes.forEach((r,a)=>{n[a]===r.userData.die.face&&r.userData.die.type!=="split"||(r.position.y=.3+Math.sin(s*Math.PI)*.6,r.rotation.x+=.4,s===1&&r.quaternion.copy(this.quatFor(r.userData.die.type==="lead"?1:r.userData.die.face,0)))}))}showKnown(e){for(const t of this.seats){if(t.human)continue;t.group.children.filter(r=>r.userData.peek).forEach(r=>t.group.remove(r));const s=e.players.find(r=>r.id===t.id).dice.filter(r=>e.known.has(r.id));s.forEach((r,a)=>{const o=new $e(this.dieGeo,wx(r));o.scale.setScalar(.8),o.position.set((a-(s.length-1)/2)*.5,1.75,.2),o.quaternion.copy(this.quatFor(r.type==="lead"?1:r.face,0)),o.rotateX(.7),o.userData.peek=!0,t.group.add(o)})}}async reveal(e,t,n){for(const r of this.seats)r.group.children.filter(a=>a.userData.peek).forEach(a=>r.group.remove(a));const s=this.seat(e.human.id);e.rules.hideSixes&&this.buildDice(s,s.meshes.map(r=>r.userData.die));for(const r of this.seats)r.dice.visible=r.meshes.length>0;await Promise.all(this.seats.map(r=>r.cup.visible?this.liftCup(r,!0,480):null));for(const r of this.seats)for(const a of r.meshes){const o=n(a.userData.die,r.id);a.userData.counts=o;const x=Array.isArray(a.material)?a.material:[a.material];a.material=x.map(c=>{const l=c.clone();return o?(l.emissive=new Ye("#ffb347"),l.emissiveIntensity=.35):l.color=new Ye("#555"),l})}await this.tween(500,r=>{for(const a of this.seats)for(const o of a.meshes)o.userData.counts&&(o.position.y=.3+Math.sin(r*Math.PI)*.35)})}async loseDie(e,t){const n=this.seat(e);if(!n)return;const s=n.meshes.find(o=>o.userData.die.id===t.id)||n.meshes.at(-1);if(!s)return;const r=s.position.clone(),a=t.type==="glass";await this.tween(520,o=>{s.position.set(r.x+o*1.5,r.y+Math.sin(o*Math.PI)*1.2,r.z+o*1.8),s.rotation.x+=.3,s.rotation.z+=.2,a&&s.scale.setScalar(1+o*.6),s.material.forEach?.(x=>{x.transparent=!0,x.opacity=1-o})}),n.dice.remove(s),n.meshes.splice(n.meshes.indexOf(s),1)}frame(){if(this.paused){this.clock.getDelta();return}const e=performance.now();this.tweens=this.tweens.filter(x=>{const c=Math.min(1,(e-x.t0)/x.ms);return x.fn(c),c>=1?(x.done(),!1):!0});const t=this.clock.getDelta();let n=0,s=0;if(this.shakeT>0){this.shakeT-=t*1e3;const x=this.shakeAmp*Math.max(0,this.shakeT/400);n=(Math.random()-.5)*x,s=(Math.random()-.5)*x}const r=e/1e3;for(const x of this.seats)x.char?.update(t);const a=this.dust.geometry.attributes.position;for(let x=0;x<a.count;x++){let c=a.getY(x)-t*.05;c<0&&(c=6),a.setY(x,c),a.setX(x,a.getX(x)+Math.sin(r*.3+x)*t*.02)}a.needsUpdate=!0;const o=Math.random()<.015?.25:1;this.neonA.material.opacity=o,this.neonLights[0].intensity=18*o,this.camera.position.set(this.camPos.x+n+Math.sin(r*.35)*.05,this.camPos.y+s,this.camPos.z),this.camera.lookAt(this.camAt),this.renderer.render(this.scene,this.camera)}}let Ct=null,Is=null,Xc=!1;function eE(){if(!Ct)try{Ct=new AudioContext,Is=Ct.createGain(),Is.gain.value=.5,Is.connect(Ct.destination)}catch{return}Ct.resume?.()}function qc(i){Xc=i}const hn=()=>Ct&&!Xc;function Ha(i,e,t,n){const s=Math.max(1,Math.floor(Ct.sampleRate*e)),r=Ct.createBuffer(1,s,Ct.sampleRate),a=r.getChannelData(0);for(let l=0;l<s;l++)a[l]=(Math.random()*2-1)*(1-l/s);const o=Ct.createBufferSource();o.buffer=r;const x=Ct.createBiquadFilter();x.type="bandpass",x.frequency.value=t,x.Q.value=4;const c=Ct.createGain();c.gain.value=n,o.connect(x).connect(c).connect(Is),o.start(i)}function tn(i,e,t,n="square",s=.12,r=0){const a=Ct.createOscillator(),o=Ct.createGain();a.type=n,a.frequency.setValueAtTime(e,i),r&&a.frequency.exponentialRampToValueAtTime(Math.max(30,e+r),i+t),o.gain.setValueAtTime(s,i),o.gain.exponentialRampToValueAtTime(1e-4,i+t),a.connect(o).connect(Is),a.start(i),a.stop(i+t+.02)}const je={rattle(){if(!hn())return;const i=Ct.currentTime;for(let e=0;e<16;e++)Ha(i+e*.04+Math.random()*.02,.03,1800+Math.random()*1600,.5)},thud(){if(!hn())return;const i=Ct.currentTime;tn(i,140,.18,"sine",.35,-80),Ha(i,.05,400,.4)},click(){hn()&&tn(Ct.currentTime,880,.04,"square",.05)},bid(){if(!hn())return;const i=Ct.currentTime;tn(i,520,.07,"square",.07),tn(i+.07,690,.09,"square",.07)},liar(){if(!hn())return;const i=Ct.currentTime;tn(i,330,.16,"sawtooth",.12),tn(i+.12,220,.3,"sawtooth",.12,-60)},good(){if(!hn())return;const i=Ct.currentTime;[523,659,784].forEach((e,t)=>tn(i+t*.08,e,.14,"square",.08))},bad(){if(!hn())return;const i=Ct.currentTime;[392,330,262].forEach((e,t)=>tn(i+t*.1,e,.18,"triangle",.14))},chip(){if(!hn())return;const i=Ct.currentTime;tn(i,1760+Math.random()*200,.06,"triangle",.08)},shatter(){if(!hn())return;const i=Ct.currentTime;for(let e=0;e<10;e++)Ha(i+e*.015,.06,4e3+Math.random()*3e3,.35),tn(i+e*.02,2400+Math.random()*2e3,.05,"sine",.04)},win(){if(!hn())return;const i=Ct.currentTime;[523,659,784,1046].forEach((e,t)=>tn(i+t*.11,e,.22,"square",.09))},pop(){if(!hn())return;const i=Ct.currentTime;tn(i,620,.06,"sine",.12,500)},buy(){if(!hn())return;const i=Ct.currentTime;tn(i,988,.06,"square",.07),tn(i+.06,1318,.12,"square",.07)}},es=1;class Yc{constructor(){this._h=new Map}on(e,t){return this._h.has(e)||this._h.set(e,new Set),this._h.get(e).add(t),()=>this.off(e,t)}once(e,t){const n=this.on(e,(...s)=>{n(),t(...s)});return n}off(e,t){this._h.get(e)?.delete(t)}emit(e,...t){for(const n of[...this._h.get(e)||[]])try{n(...t)}catch(s){console.error("[pf-link]",e,s)}}}const Si=new TextEncoder,c0=new TextDecoder,si=()=>performance.timeOrigin+performance.now(),Kc=i=>crypto.getRandomValues(new Uint8Array(i)),l0=()=>[...Kc(8)].map(i=>i.toString(16).padStart(2,"0")).join(""),rs=i=>[...i].map(e=>e.toString(16).padStart(2,"0")).join("");async function Oo(i){return new Uint8Array(await crypto.subtle.digest("SHA-256",i))}const Qi="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";function tE(i){let e="";for(let t=0;t<i.length;t+=2)if(t+1<i.length){let n=i[t]*256+i[t+1];const s=n%45;n=(n-s)/45;const r=n%45,a=(n-r)/45;e+=Qi[s]+Qi[r]+Qi[a]}else{const n=i[t];e+=Qi[n%45]+Qi[Math.floor(n/45)]}return e}function nE(i){const e=[...i].map(n=>{const s=Qi.indexOf(n);if(s<0)throw new Error("Not a valid code");return s}),t=[];for(let n=0;n<e.length;n+=3)if(n+2<e.length){const s=e[n]+e[n+1]*45+e[n+2]*2025;if(s>65535)throw new Error("Not a valid code");t.push(s>>8,s&255)}else if(n+1<e.length){const s=e[n]+e[n+1]*45;if(s>255)throw new Error("Not a valid code");t.push(s)}else throw new Error("Not a valid code");return new Uint8Array(t)}function iE(i){let e="";for(const t of i)e+=String.fromCharCode(t);return btoa(e).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function sE(i){const e=atob(i.replace(/-/g,"+").replace(/_/g,"/"));return Uint8Array.from(e,t=>t.charCodeAt(0))}const Jc=["actpass","active","passive"],rE=/^([0-9a-f]{8})-([0-9a-f]{4})-([0-9a-f]{4})-([0-9a-f]{4})-([0-9a-f]{12})\.local$/i;function Zc(i){let[e,t]=i.split("::");const n=e?e.split(":"):[],s=t!==void 0?t?t.split(":"):[]:null,r=s===null?n:[...n,...Array(8-n.length-s.length).fill("0"),...s];if(r.length!==8)return null;const a=new Uint8Array(16);return r.forEach((o,x)=>{const c=parseInt(o,16);a[x*2]=c>>8,a[x*2+1]=c&255}),a}function aE(i){const e=[];for(let t=0;t<16;t+=2)e.push((i[t]<<8|i[t+1]).toString(16));return e.join(":")}function qr(i){const e=i.split(/\r?\n/),t=x=>e.find(c=>c.startsWith("a="+x+":"))?.slice(x.length+3).trim(),n=t("fingerprint")||"",[s,r]=n.split(" ");if((s||"").toLowerCase()!=="sha-256")throw new Error("Unsupported fingerprint: "+s);const a=Uint8Array.from(r.split(":").map(x=>parseInt(x,16))),o=[];for(const x of e){if(!x.startsWith("a=candidate:"))continue;const c=x.slice(12).split(" "),[,l,d,,u,p,,E]=c;if(l!=="1"||d.toLowerCase()!=="udp"||E!=="host")continue;let A=null;/^\d+\.\d+\.\d+\.\d+$/.test(u)?A={kind:0,addr:u,port:+p}:rE.test(u)?A={kind:2,addr:u.toLowerCase(),port:+p}:u.includes(":")&&Zc(u)&&(A={kind:1,addr:u,port:+p}),A&&!o.some(f=>f.addr===A.addr&&f.port===A.port)&&o.push(A)}return o.sort((x,c)=>(x.kind===1)-(c.kind===1)),{setup:t("setup")||"actpass",ufrag:t("ice-ufrag"),pwd:t("ice-pwd"),fp:a,cands:o.slice(0,4)}}function oE({role:i,setup:e,ufrag:t,pwd:n,fp:s,cands:r,tag:a}){const o=[];o.push(16|i<<2|Math.max(0,Jc.indexOf(e))),o.push(a>>>24&255,a>>>16&255,a>>>8&255,a&255);for(const x of[t,n]){const c=Si.encode(x);o.push(c.length,...c)}o.push(...s),o.push(r.length);for(const x of r)o.push(x.kind),x.kind===0?o.push(...x.addr.split(".").map(Number)):x.kind===1?o.push(...Zc(x.addr)):o.push(...x.addr.slice(0,36).replace(/-/g,"").match(/../g).map(c=>parseInt(c,16))),o.push(x.port>>8,x.port&255);return new Uint8Array(o)}function xE(i){let e=0;const t=p=>{if(e+p>i.length)throw new Error("Not a valid code")};t(5);const n=i[e++];if(n>>4!==1)throw new Error("Not a pf-link code");const s=n>>2&3,r=Jc[n&3],a=(i[e]<<24|i[e+1]<<16|i[e+2]<<8|i[e+3])>>>0;e+=4;const o=()=>{t(1);const p=i[e++];t(p);const E=c0.decode(i.subarray(e,e+p));return e+=p,E},x=o(),c=o();t(33);const l=i.slice(e,e+32);e+=32;const d=i[e++],u=[];for(let p=0;p<d;p++){t(1);const E=i[e++];let A;if(E===0)t(6),A=[...i.subarray(e,e+4)].join("."),e+=4;else if(E===1)t(18),A=aE(i.subarray(e,e+16)),e+=16;else if(E===2){t(18);const m=rs(i.subarray(e,e+16));A=`${m.slice(0,8)}-${m.slice(8,12)}-${m.slice(12,16)}-${m.slice(16,20)}-${m.slice(20)}.local`,e+=16}else throw new Error("Not a valid code");const f=i[e]<<8|i[e+1];e+=2,u.push({kind:E,addr:A,port:f})}return{role:s,setup:r,tag:a,ufrag:x,pwd:c,fp:l,cands:u}}function Qc(i){const e=[...i.fp].map(n=>n.toString(16).padStart(2,"0").toUpperCase()).join(":"),t=["v=0","o=- 4215775240449105457 2 IN IP4 127.0.0.1","s=-","t=0 0","a=group:BUNDLE 0","m=application 9 UDP/DTLS/SCTP webrtc-datachannel","c=IN IP4 0.0.0.0","a=ice-ufrag:"+i.ufrag,"a=ice-pwd:"+i.pwd,"a=ice-options:trickle","a=fingerprint:sha-256 "+e,"a=setup:"+i.setup,"a=mid:0","a=sctp-port:5000","a=max-message-size:262144"];return i.cands.forEach((n,s)=>t.push(`a=candidate:${s+1} 1 udp ${2122260223-s*256} ${n.addr} ${n.port} typ host generation 0`)),t.push("a=end-of-candidates"),t.join(`\r
`)+`\r
`}function jc(i){if(i.startsWith("LOCAL:")){const[,n,s,r]=i.trim().split(":");return{local:!0,role:+n,tab:s,tag:+r}}const e=i.trim(),t=e.startsWith("pf1.")?sE(e.slice(4)):nE(i);return xE(t)}function el(i){const e=oE(i);return{qr:tE(e),text:"pf1."+iE(e),bytes:e.length}}const cE=["🍎","🍌","🍇","🍉","🍒","🍋","🥕","🌽","🍄","🌵","🌻","🌲","🍀","🌙","⭐","☀️","🌈","⚡","🔥","💧","❄️","🎈","🎁","🎲","🎸","🎺","🥁","🚀","🚲","⛵","🚂","🏠","🐶","🐱","🦊","🐻","🐼","🐸","🐵","🐔","🐧","🐢","🐙","🦀","🐳","🦋","🐝","🦄","⚽","🏀","🎯","🧩","🪁","🔔","🔑","💎","👑","🎩","👓","🧢","🧸","🪐","🍩","🍕"];async function tl(i,e){const[t,n]=[i,e].sort((r,a)=>rs(r)<rs(a)?-1:1),s=await Oo(new Uint8Array([...t,...n]));return[0,1,2,3].map(r=>cE[s[r]&63]).join(" ")}const lE=1024,dE=12*1024,yr=9;async function Px(i,e){return new Uint8Array(await new Response(new Blob([i]).stream().pipeThrough(e)).arrayBuffer())}const uE=typeof CompressionStream<"u";class nl extends Yc{constructor(){super(),this.open=!1,this.closed=!1,this._q=Promise.resolve(),this._rx=new Map,this._mid=0}_opened(){this.open||this.closed||(this.open=!0,this.emit("open"))}_closed(){this.closed||(this.closed=!0,this.open=!1,this.emit("close"))}sendCtrl(e){return this._q=this._q.then(()=>this._sendCtrl(e)).catch(t=>console.warn("[pf-link] send failed",t)),this._q}async _sendCtrl(e){if(this.closed)return;const t=JSON.stringify(e);if(t.length<lE)return this._raw("ctrl",t);let n=Si.encode(t),s=2;uE&&(n=await Px(n,new CompressionStream("gzip")),s=1);const r=++this._mid,a=dE-yr,o=Math.ceil(n.length/a);for(let x=0;x<o;x++){const c=n.subarray(x*a,(x+1)*a),l=new Uint8Array(yr+c.length),d=new DataView(l.buffer);d.setUint8(0,s),d.setUint32(1,r),d.setUint16(5,x),d.setUint16(7,o),l.set(c,yr),this._raw("ctrl",l.buffer)}}async _rxCtrl(e){if(typeof e=="string")return this.emit("ctrl",JSON.parse(e));const t=new Uint8Array(e),n=new DataView(t.buffer,t.byteOffset),s=n.getUint8(0),r=n.getUint32(1),a=n.getUint16(5),o=n.getUint16(7);let x=this._rx.get(r);if(x||this._rx.set(r,x={parts:new Array(o),got:0}),x.parts[a]||(x.parts[a]=t.slice(yr),x.got++),x.got<o)return;this._rx.delete(r);const c=x.parts.reduce((u,p)=>u+p.length,0),l=new Uint8Array(c);let d=0;for(const u of x.parts)l.set(u,d),d+=u.length;this._rq=(this._rq||Promise.resolve()).then(async()=>{const u=s===1?await Px(l,new DecompressionStream("gzip")):l;this.emit("ctrl",JSON.parse(c0.decode(u)))}).catch(u=>console.warn("[pf-link] bad message",u))}_deliverCtrl(e){if(typeof e=="string"&&this._rq){this._rq=this._rq.then(()=>this.emit("ctrl",JSON.parse(e)));return}this._rxCtrl(e)}sendFast(e){this._raw("fast",e)}}class kr extends nl{constructor(){super();const e=this.pc=new RTCPeerConnection({iceServers:[]});this.ctrl=e.createDataChannel("ctrl",{negotiated:!0,id:0}),this.fast=e.createDataChannel("fast",{negotiated:!0,id:1,ordered:!1,maxRetransmits:0});for(const t of[this.ctrl,this.fast])t.binaryType="arraybuffer";this.ctrl.onopen=()=>this._opened(),this.ctrl.onclose=()=>this._closed(),this.ctrl.onmessage=t=>this._deliverCtrl(t.data),this.fast.onmessage=t=>this.emit("fast",t.data),e.onconnectionstatechange=()=>{["failed","closed"].includes(e.connectionState)&&this._closed()}}_raw(e,t){const n=e==="ctrl"?this.ctrl:this.fast;n.readyState==="open"&&n.send(t)}async fingerprints(){return[qr(this.pc.localDescription.sdp).fp,qr(this.pc.remoteDescription.sdp).fp]}close(){try{this.pc.close()}catch{}this._closed()}}async function il(i,e=2500){i.iceGatheringState!=="complete"&&await new Promise(t=>{const n=setTimeout(t,e);i.addEventListener("icegatheringstatechange",()=>{i.iceGatheringState==="complete"&&(clearTimeout(n),t())})})}let Mi=null;function Ns(){if(Mi)return Mi;const i=new BroadcastChannel("pf-link-local");return Mi={bc:i,tab:l0(),links:new Map},i.onmessage=e=>{const t=e.data;if(t.to!==Mi.tab)return;const n=Mi.links.get(t.lid+"|"+t.from);n&&n._rx_local(t)},addEventListener("pagehide",()=>{for(const e of Mi.links.values())e._post("sys","bye")}),Mi}class Ir extends nl{constructor(e,t){super();const n=this.h=Ns();this.peerTab=e,this.lid=t,n.links.set(t+"|"+e,this),this._post("sys","hi")}_post(e,t){this.h.bc.postMessage({to:this.peerTab,from:this.h.tab,lid:this.lid,ch:e,data:t})}_rx_local(e){if(e.ch==="sys"){e.data==="hi"?(this.open||this._post("sys","hi2"),this._opened()):e.data==="hi2"?this._opened():e.data==="bye"&&this._closed();return}this.open&&(e.ch==="ctrl"?this._deliverCtrl(e.data):this.emit("fast",e.data))}_raw(e,t){this.open&&this._post(e,t)}async fingerprints(){return[Si.encode(this.h.tab),Si.encode(this.peerTab)]}close(){this._post("sys","bye"),this.h.links.delete(this.lid+"|"+this.peerTab),this._closed()}}const hE=2e3,fE=6e3,pE=8e3;class sl extends Yc{constructor(e){super(),this.game=e.game,this.build=e.build||"dev",this.name=e.name||"Player",this.maxPlayers=Math.min(e.maxPlayers||6,8),this.transport=e.transport==="local"?"local":"rtc",this.autoAdmit=!!e.autoAdmit,this.seat=null,this.hostSeat=0,this.players=new Map,this.links=new Map,this.state=null,this.offset=0,this.rtt=0,this._seq=0,this._seen=new Set,this._seenQ=[],this._commits=new Map,this._mine=new Map,this._samples=[],this._lastSeen=new Map,this._timers=[],this.closed=!1}get isHost(){return this.seat!==null&&this.seat===this.hostSeat}now(){return si()+this.offset}roster(){return[...this.players.values()].sort((e,t)=>e.seat-t.seat)}_env(e,t,n){return{v:es,t:e,from:this.seat,to:t,seq:++this._seq,at:this.now(),body:n}}_route(e){if(e.to==="all"){const n=[];for(const s of this.players.values()){if(s.seat===this.seat||!s.connected)continue;const r=this.links.get(s.seat);r?.open?r.sendCtrl(e):n.push(s.seat)}n.length&&!this.isHost&&this.links.get(this.hostSeat)?.sendCtrl({...e,relay:n});return}const t=this.links.get(e.to);if(t?.open)return t.sendCtrl(e);this.isHost||this.links.get(this.hostSeat)?.sendCtrl(e)}send(e,t){this._route(this._env("msg",e,t))}broadcast(e){this._route(this._env("msg","all",e))}sendFast(e,t){this._fast(1<<e,t)}broadcastFast(e){let t=0;for(const n of this.players.values())n.seat!==this.seat&&n.connected&&(t|=1<<n.seat);this._fast(t,e)}_fast(e,t,n=this.seat,s){let r,a=s??0;s!==void 0?r=t:t instanceof ArrayBuffer?r=new Uint8Array(t):ArrayBuffer.isView(t)?r=new Uint8Array(t.buffer,t.byteOffset,t.byteLength):(r=Si.encode(JSON.stringify(t)),a=1);let o=0;for(let x=0;x<8;x++){if(!(e&1<<x)||x===this.seat)continue;const c=this.links.get(x);c?.open?c.sendFast(this._fastFrame(n,1<<x,a,r)):o|=1<<x}o&&!this.isHost&&this.links.get(this.hostSeat)?.sendFast(this._fastFrame(n,o,a,r))}_fastFrame(e,t,n,s){const r=new Uint8Array(3+s.length);return r[0]=e,r[1]=t,r[2]=n,r.set(s,3),r.buffer}_onFast(e){const t=new Uint8Array(e),n=t[0],s=t[1],r=t[2],a=t.slice(3);if(this.isHost){const o=s&~(1<<this.seat);o&&this._fast(o,a,n,r)}s&1<<this.seat&&this.emit("fast",n,r&1?JSON.parse(c0.decode(a)):a.buffer)}_attach(e,t){this.links.set(e,t),t.on("ctrl",n=>this._onEnv(n,e)),t.on("fast",n=>this._onFast(n)),t.on("close",()=>{this.links.get(e)===t&&(this.links.delete(e),this._linkLost(e))}),this._lastSeen.set(e,si())}_onEnv(e,t){if(this._lastSeen.set(t,si()),e.v!==es&&e.t!=="$hello")return;if(e.to!=="all"&&e.to!==this.seat){this.isHost&&this._route(e);return}if(e.to==="all"){const s=e.from+":"+e.seq;if(this._seen.has(s))return;if(this._seen.add(s),this._seenQ.push(s),this._seenQ.length>1e3&&this._seen.delete(this._seenQ.shift()),this.isHost&&e.relay)for(const r of e.relay)r!==this.seat&&this.links.get(r)?.sendCtrl({...e,relay:void 0,to:"all"})}const n=e.body;switch(e.t){case"msg":return this.emit("message",e.from,n,e);case"$ping":return this.links.get(t)?.sendCtrl(this._env("$pong",t,{t0:n.t0,th:this.now()}));case"$pong":return this._onPong(n);case"$state":return this.state=n,this.emit("state",n);case"$roster":return this._onRoster(n);case"$link":return this._startMesh(n.peer);case"$sig":return this._onSig(e.from,n);case"$newhost":return this._onNewHost(n.seat);case"$commit":return this._commits.set(e.from+"|"+n.key,n.hash),this.emit("commit",e.from,n.key);case"$reveal":return this._onReveal(e.from,n);case"$bye":{const s=this.players.get(e.from);s&&(s.left=!0),this.links.get(e.from)?.close();return}}}_startTimers(){this._timers.push(setInterval(()=>{if(this.closed)return;this.isHost||this.links.get(this.hostSeat)?.sendCtrl(this._env("$ping",this.hostSeat,{t0:si()}));const e=si();for(const[t,n]of this.links)(this.isHost||t===this.hostSeat)&&e-(this._lastSeen.get(t)||e)>fE&&n.close()},hE))}_onPong({t0:e,th:t}){const n=si(),s=n-e;this._samples.push({rtt:s,off:t-(e+n)/2}),this._samples.length>8&&this._samples.shift();const r=this._samples.reduce((a,o)=>o.rtt<a.rtt?o:a);this.offset=r.off,this.rtt=r.rtt}_onRoster({players:e,hostSeat:t}){for(const n of e){const s=this.players.get(n.seat);this.players.set(n.seat,{...s,...n})}this.hostSeat=t,this.emit("roster",this.roster())}_sendRoster(){if(!this.isHost)return;const e={players:this.roster().map(({seat:t,name:n,connected:s})=>({seat:t,name:n,connected:s})),hostSeat:this.hostSeat};this._route(this._env("$roster","all",e)),this.emit("roster",this.roster())}_startMesh(e){if(e===this.seat||this.links.get(e)?.open)return;const t=this._mesh||(this._mesh=new Map);if(this.transport==="local"){const s="mesh-"+l0();t.set(e,{lid:s}),this._route(this._env("$sig",e,{kind:"local",tab:Ns().tab,lid:s}));return}const n=new kr;t.set(e,{link:n}),this._meshWatch(e,n),n.pc.onicecandidate=s=>{s.candidate&&this._route(this._env("$sig",e,{kind:"cand",c:s.candidate.toJSON()}))},n.pc.createOffer().then(s=>n.pc.setLocalDescription(s)).then(()=>{this._route(this._env("$sig",e,{kind:"offer",sdp:n.pc.localDescription.sdp}))})}_meshWatch(e,t){t.once("open",()=>{this._mesh?.delete(e),this._attach(e,t);const n=this.players.get(e);n&&(n.direct=!0),this.emit("mesh",e,!0)}),setTimeout(()=>{!t.open&&this._mesh?.get(e)?.link===t&&(this._mesh.delete(e),t.close(),this.emit("mesh",e,!1))},pE)}async _onSig(e,t){const n=this._mesh||(this._mesh=new Map);if(t.kind==="local"){const r=new Ir(t.tab,t.lid);this._meshWatch(e,r),n.set(e,{link:r}),this._route(this._env("$sig",e,{kind:"local-ok",tab:Ns().tab,lid:t.lid}));return}if(t.kind==="local-ok"){const r=n.get(e);if(!r||r.lid!==t.lid)return;const a=new Ir(t.tab,t.lid);n.set(e,{link:a}),this._meshWatch(e,a);return}if(t.kind==="offer"){const r=new kr;n.set(e,{link:r,cands:[]}),this._meshWatch(e,r),r.pc.onicecandidate=a=>{a.candidate&&this._route(this._env("$sig",e,{kind:"cand",c:a.candidate.toJSON()}))},await r.pc.setRemoteDescription({type:"offer",sdp:t.sdp}),await r.pc.setLocalDescription(await r.pc.createAnswer()),this._route(this._env("$sig",e,{kind:"answer",sdp:r.pc.localDescription.sdp}));for(const a of n.get(e)?.cands||[])r.pc.addIceCandidate(a).catch(()=>{});return}const s=n.get(e);if(!(!s||!s.link.pc))if(t.kind==="answer"){await s.link.pc.setRemoteDescription({type:"answer",sdp:t.sdp});for(const r of s.cands||[])s.link.pc.addIceCandidate(r).catch(()=>{})}else t.kind==="cand"&&(s.link.pc.remoteDescription?s.link.pc.addIceCandidate(t.c).catch(()=>{}):(s.cands||(s.cands=[])).push(t.c))}_linkLost(e){if(this.closed)return;const t=this.players.get(e);this.isHost?(t&&(t.connected=!1,t.direct=!1),this.emit("lost",e),this._sendRoster()):e===this.hostSeat?this._hostLost():(t&&(t.direct=!1),this.emit("mesh",e,!1))}_hostLost(){const e=this.hostSeat,t=this.players.get(e);t&&(t.connected=!1);const n=this.roster().filter(r=>r.connected&&r.seat!==e&&!r.left);if(n.length<2)return this._end("host-lost");const s=n[0].seat;if(s!==this.seat&&!this.links.get(s)?.open)return this._end("host-lost");if(this.hostSeat=s,this._samples=[],this.offset=s===this.seat?0:this.offset,this.emit("host-changed",s,e),this.isHost){for(const r of this.links.keys())this._lastSeen.set(r,si());for(const r of this.players.values())r.seat!==this.seat&&!this.links.get(r.seat)?.open&&(r.connected=!1);for(const r of this.links.values())r.sendCtrl(this._env("$newhost","all",{seat:this.seat}));this._sendRoster()}}_onNewHost(e){if(e===this.hostSeat)return;const t=this.hostSeat;this.hostSeat=e,this.emit("host-changed",e,t)}_end(e){this.closed=!0,this._timers.forEach(clearInterval),this.emit("closed",e)}setState(e){if(!this.isHost)throw new Error("Only the host sets state");this.state=e,this._route(this._env("$state","all",e))}async commit(e,t){const n=rs(Kc(16)),s=rs(await Oo(Si.encode(JSON.stringify(t)+n)));return this._mine.set(e,{secret:t,salt:n}),this._route(this._env("$commit","all",{key:e,hash:s})),s}reveal(e){const t=this._mine.get(e);if(!t)throw new Error("Nothing committed for "+e);this._route(this._env("$reveal","all",{key:e,...t}))}async _onReveal(e,{key:t,secret:n,salt:s}){const r=this._commits.get(e+"|"+t),a=rs(await Oo(Si.encode(JSON.stringify(n)+s)));this.emit("reveal",e,t,n,r===a)}async invite(){if(!this.isHost)throw new Error("Only the host can invite");const e=crypto.getRandomValues(new Uint32Array(1))[0];let t,n;if(this.transport==="local"){const a="LOCAL:0:"+Ns().tab+":"+e;n={qr:a,text:a}}else{t=new kr,await t.pc.setLocalDescription(await t.pc.createOffer()),await il(t.pc);const a=qr(t.pc.localDescription.sdp);n=el({...a,role:0,tag:e}),n.candidates=a.cands.length}let s=!1;return{...n,accept:async a=>{const o=jc(a);if(o.role!==1)throw new Error("That is an invite, not a reply code");if(o.tag!==e)throw new Error("That reply is for a different invite");return s=!0,o.local?t=new Ir(o.tab,"inv-"+e):await t.pc.setRemoteDescription({type:"answer",sdp:Qc(o)}),this._pending(t),new Promise((x,c)=>{const l=setTimeout(()=>c(new Error("No connection. Are both phones on the same Wi-Fi?")),1e4);t.once("open",()=>{clearTimeout(l),x()})})},cancel:()=>{s||t?.close()}}}_pending(e){e.once("ctrl",async t=>{if(t.t!=="$hello")return e.close();const n=t.body,s=d=>{e.sendCtrl({v:es,t:"$reject",body:{reason:d,build:this.build}}),setTimeout(()=>e.close(),300)};if(n.proto!==es||n.game!==this.game||n.build!==this.build)return this.emit("version-mismatch",n),s("version");let r=null;const a=n.rejoin&&n.rejoin.sessionId===this.sessionId?this.players.get(n.rejoin.seat):null;if(a&&!a.connected)r=a.seat;else for(let d=1;d<this.maxPlayers;d++)if(!this.players.has(d)){r=d;break}if(r===null)return s("full");const[o,x]=await e.fingerprints(),c=await tl(o,x),l=()=>this._admit(e,r,n,!!a);if(this.autoAdmit)return l();this.emit("request",{name:n.name,emoji:c,rejoin:!!a,admit:l,reject:()=>s("declined")})})}_admit(e,t,n,s){this.players.set(t,{seat:t,name:n.name,connected:!0,direct:!0}),this._attach(t,e),e.sendCtrl(this._env("$welcome",t,{seat:t,sessionId:this.sessionId,hostSeat:this.hostSeat,state:this.state,players:this.roster().map(({seat:r,name:a,connected:o})=>({seat:r,name:a,connected:o}))})),this._sendRoster();for(const r of this.players.values())r.seat===this.seat||r.seat===t||!r.connected||this.links.get(r.seat)?.sendCtrl(this._env("$link",r.seat,{peer:t}));this.emit(s?"rejoined":"joined",t,n.name)}leave(){this._route(this._env("$bye","all",{})),setTimeout(()=>{for(const e of this.links.values())e.close();this._end("left")},100)}}class mE extends sl{constructor(e){super(e),this.seat=0,this.hostSeat=0,this.sessionId=l0(),this.players.set(0,{seat:0,name:this.name,connected:!0}),this._startTimers()}}class EE extends sl{constructor(e){super(e),this.rejoin=e.rejoin||null}async answer(e){const t=jc(e);if(t.role!==0)throw new Error("That is a reply code. Scan the host’s invite instead");let n,s;if(t.local){this.transport="local",n=new Ir(t.tab,"inv-"+t.tag);const r="LOCAL:1:"+Ns().tab+":"+t.tag;s={qr:r,text:r}}else{n=new kr,await n.pc.setRemoteDescription({type:"offer",sdp:Qc(t)}),await n.pc.setLocalDescription(await n.pc.createAnswer()),await il(n.pc);const r=qr(n.pc.localDescription.sdp);s=el({...r,role:1,tag:t.tag})}return n.once("open",async()=>{const[r,a]=await n.fingerprints();this.emoji=await tl(r,a),this.emit("paired",this.emoji),n.sendCtrl({v:es,t:"$hello",body:{proto:es,game:this.game,build:this.build,name:this.name,rejoin:this.rejoin}})}),n.once("ctrl",r=>{if(r.t==="$reject"){this.emit("rejected",r.body.reason,r.body);return}if(r.t!=="$welcome")return;const a=r.body;this.seat=a.seat,this.hostSeat=a.hostSeat,this.sessionId=a.sessionId,this.state=a.state;for(const o of a.players)this.players.set(o.seat,o);this._attach(a.hostSeat,n),this._startTimers(),this.links.get(a.hostSeat).sendCtrl(this._env("$ping",a.hostSeat,{t0:si()})),this.emit("welcome",{seat:a.seat,sessionId:a.sessionId,state:a.state}),this.emit("roster",this.roster())}),this._inviteLink=n,s}}const Rx={host:i=>new mE(i),guest:i=>new EE(i),async keepAwake(){let i=null,e=!0;const t=async()=>{try{e&&document.visibilityState==="visible"&&(i=await navigator.wakeLock?.request("screen"))}catch{}},n=()=>t();return document.addEventListener("visibilitychange",n),await t(),()=>{e=!1,document.removeEventListener("visibilitychange",n),i?.release().catch(()=>{})}},saveSession(i,e){try{sessionStorage.setItem("pf-link:"+i,JSON.stringify(e))}catch{}},loadSession(i){try{return JSON.parse(sessionStorage.getItem("pf-link:"+i))}catch{return null}}},gs=function(i,e){let s=i;const r=Ps[e];let a=null,o=0,x=null;const c=[],l={},d=function(h,g){o=s*4+17,a=(function(B){const M=new Array(B);for(let y=0;y<B;y+=1){M[y]=new Array(B);for(let w=0;w<B;w+=1)M[y][w]=null}return M})(o),u(0,0),u(o-7,0),u(0,o-7),A(),E(),m(h,g),s>=7&&f(h),x==null&&(x=C(s,r,c)),_(x,g)},u=function(h,g){for(let B=-1;B<=7;B+=1)if(!(h+B<=-1||o<=h+B))for(let M=-1;M<=7;M+=1)g+M<=-1||o<=g+M||(0<=B&&B<=6&&(M==0||M==6)||0<=M&&M<=6&&(B==0||B==6)||2<=B&&B<=4&&2<=M&&M<=4?a[h+B][g+M]=!0:a[h+B][g+M]=!1)},p=function(){let h=0,g=0;for(let B=0;B<8;B+=1){d(!0,B);const M=ii.getLostPoint(l);(B==0||h>M)&&(h=M,g=B)}return g},E=function(){for(let h=8;h<o-8;h+=1)a[h][6]==null&&(a[h][6]=h%2==0);for(let h=8;h<o-8;h+=1)a[6][h]==null&&(a[6][h]=h%2==0)},A=function(){const h=ii.getPatternPosition(s);for(let g=0;g<h.length;g+=1)for(let B=0;B<h.length;B+=1){const M=h[g],y=h[B];if(a[M][y]==null)for(let w=-2;w<=2;w+=1)for(let R=-2;R<=2;R+=1)w==-2||w==2||R==-2||R==2||w==0&&R==0?a[M+w][y+R]=!0:a[M+w][y+R]=!1}},f=function(h){const g=ii.getBCHTypeNumber(s);for(let B=0;B<18;B+=1){const M=!h&&(g>>B&1)==1;a[Math.floor(B/3)][B%3+o-8-3]=M}for(let B=0;B<18;B+=1){const M=!h&&(g>>B&1)==1;a[B%3+o-8-3][Math.floor(B/3)]=M}},m=function(h,g){const B=r<<3|g,M=ii.getBCHTypeInfo(B);for(let y=0;y<15;y+=1){const w=!h&&(M>>y&1)==1;y<6?a[y][8]=w:y<8?a[y+1][8]=w:a[o-15+y][8]=w}for(let y=0;y<15;y+=1){const w=!h&&(M>>y&1)==1;y<8?a[8][o-y-1]=w:y<9?a[8][15-y-1+1]=w:a[8][15-y-1]=w}a[o-8][8]=!h},_=function(h,g){let B=-1,M=o-1,y=7,w=0;const R=ii.getMaskFunction(g);for(let T=o-1;T>0;T-=2)for(T==6&&(T-=1);;){for(let I=0;I<2;I+=1)if(a[M][T-I]==null){let z=!1;w<h.length&&(z=(h[w]>>>y&1)==1),R(M,T-I)&&(z=!z),a[M][T-I]=z,y-=1,y==-1&&(w+=1,y=7)}if(M+=B,M<0||o<=M){M-=B,B=-B;break}}},b=function(h,g){let B=0,M=0,y=0;const w=new Array(g.length),R=new Array(g.length);for(let L=0;L<g.length;L+=1){const J=g[L].dataCount,$=g[L].totalCount-J;M=Math.max(M,J),y=Math.max(y,$),w[L]=new Array(J);for(let ue=0;ue<w[L].length;ue+=1)w[L][ue]=255&h.getBuffer()[ue+B];B+=J;const W=ii.getErrorCorrectPolynomial($),re=Ks(w[L],W.getLength()-1).mod(W);R[L]=new Array(W.getLength()-1);for(let ue=0;ue<R[L].length;ue+=1){const G=ue+re.getLength()-R[L].length;R[L][ue]=G>=0?re.getAt(G):0}}let T=0;for(let L=0;L<g.length;L+=1)T+=g[L].totalCount;const I=new Array(T);let z=0;for(let L=0;L<M;L+=1)for(let J=0;J<g.length;J+=1)L<w[J].length&&(I[z]=w[J][L],z+=1);for(let L=0;L<y;L+=1)for(let J=0;J<g.length;J+=1)L<R[J].length&&(I[z]=R[J][L],z+=1);return I},C=function(h,g,B){const M=Lx.getRSBlocks(h,g),y=kx();for(let R=0;R<B.length;R+=1){const T=B[R];y.put(T.getMode(),4),y.put(T.getLength(),ii.getLengthInBits(T.getMode(),h)),T.write(y)}let w=0;for(let R=0;R<M.length;R+=1)w+=M[R].dataCount;if(y.getLengthInBits()>w*8)throw"code length overflow. ("+y.getLengthInBits()+">"+w*8+")";for(y.getLengthInBits()+4<=w*8&&y.put(0,4);y.getLengthInBits()%8!=0;)y.putBit(!1);for(;!(y.getLengthInBits()>=w*8||(y.put(236,8),y.getLengthInBits()>=w*8));)y.put(17,8);return b(y,M)};l.addData=function(h,g){g=g||"Byte";let B=null;switch(g){case"Numeric":B=gE(h);break;case"Alphanumeric":B=AE(h);break;case"Byte":B=CE(h);break;case"Kanji":B=_E(h);break;default:throw"mode:"+g}c.push(B),x=null},l.isDark=function(h,g){if(h<0||o<=h||g<0||o<=g)throw h+","+g;return a[h][g]},l.getModuleCount=function(){return o},l.make=function(){if(s<1){let h=1;for(;h<40;h++){const g=Lx.getRSBlocks(h,r),B=kx();for(let y=0;y<c.length;y++){const w=c[y];B.put(w.getMode(),4),B.put(w.getLength(),ii.getLengthInBits(w.getMode(),h)),w.write(B)}let M=0;for(let y=0;y<g.length;y++)M+=g[y].dataCount;if(B.getLengthInBits()<=M*8)break}s=h}d(!1,p())},l.createTableTag=function(h,g){h=h||2,g=typeof g>"u"?h*4:g;let B="";B+='<table style="',B+=" border-width: 0px; border-style: none;",B+=" border-collapse: collapse;",B+=" padding: 0px; margin: "+g+"px;",B+='">',B+="<tbody>";for(let M=0;M<l.getModuleCount();M+=1){B+="<tr>";for(let y=0;y<l.getModuleCount();y+=1)B+='<td style="',B+=" border-width: 0px; border-style: none;",B+=" border-collapse: collapse;",B+=" padding: 0px; margin: 0px;",B+=" width: "+h+"px;",B+=" height: "+h+"px;",B+=" background-color: ",B+=l.isDark(M,y)?"#000000":"#ffffff",B+=";",B+='"/>';B+="</tr>"}return B+="</tbody>",B+="</table>",B},l.createSvgTag=function(h,g,B,M){let y={};typeof arguments[0]=="object"&&(y=arguments[0],h=y.cellSize,g=y.margin,B=y.alt,M=y.title),h=h||2,g=typeof g>"u"?h*4:g,B=typeof B=="string"?{text:B}:B||{},B.text=B.text||null,B.id=B.text?B.id||"qrcode-description":null,M=typeof M=="string"?{text:M}:M||{},M.text=M.text||null,M.id=M.text?M.id||"qrcode-title":null;const w=l.getModuleCount()*h+g*2;let R,T,I,z,L="",J;for(J="l"+h+",0 0,"+h+" -"+h+",0 0,-"+h+"z ",L+='<svg version="1.1" xmlns="http://www.w3.org/2000/svg"',L+=y.scalable?"":' width="'+w+'px" height="'+w+'px"',L+=' viewBox="0 0 '+w+" "+w+'" ',L+=' preserveAspectRatio="xMinYMin meet"',L+=M.text||B.text?' role="img" aria-labelledby="'+D([M.id,B.id].join(" ").trim())+'"':"",L+=">",L+=M.text?'<title id="'+D(M.id)+'">'+D(M.text)+"</title>":"",L+=B.text?'<description id="'+D(B.id)+'">'+D(B.text)+"</description>":"",L+='<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>',L+='<path d="',I=0;I<l.getModuleCount();I+=1)for(z=I*h+g,R=0;R<l.getModuleCount();R+=1)l.isDark(I,R)&&(T=R*h+g,L+="M"+T+","+z+J);return L+='" stroke="transparent" fill="black"/>',L+="</svg>",L},l.createDataURL=function(h,g){h=h||2,g=typeof g>"u"?h*4:g;const B=l.getModuleCount()*h+g*2,M=g,y=B-g;return ME(B,B,function(w,R){if(M<=w&&w<y&&M<=R&&R<y){const T=Math.floor((w-M)/h),I=Math.floor((R-M)/h);return l.isDark(I,T)?0:1}else return 1})},l.createImgTag=function(h,g,B){h=h||2,g=typeof g>"u"?h*4:g;const M=l.getModuleCount()*h+g*2;let y="";return y+="<img",y+=' src="',y+=l.createDataURL(h,g),y+='"',y+=' width="',y+=M,y+='"',y+=' height="',y+=M,y+='"',B&&(y+=' alt="',y+=D(B),y+='"'),y+="/>",y};const D=function(h){let g="";for(let B=0;B<h.length;B+=1){const M=h.charAt(B);switch(M){case"<":g+="&lt;";break;case">":g+="&gt;";break;case"&":g+="&amp;";break;case'"':g+="&quot;";break;default:g+=M;break}}return g},v=function(h){h=typeof h>"u"?2:h;const B=l.getModuleCount()*1+h*2,M=h,y=B-h;let w,R,T,I,z;const L={"██":"█","█ ":"▀"," █":"▄","  ":" "},J={"██":"▀","█ ":"▀"," █":" ","  ":" "};let $="";for(w=0;w<B;w+=2){for(T=Math.floor((w-M)/1),I=Math.floor((w+1-M)/1),R=0;R<B;R+=1)z="█",M<=R&&R<y&&M<=w&&w<y&&l.isDark(T,Math.floor((R-M)/1))&&(z=" "),M<=R&&R<y&&M<=w+1&&w+1<y&&l.isDark(I,Math.floor((R-M)/1))?z+=" ":z+="█",$+=h<1&&w+1>=y?J[z]:L[z];$+=`
`}return B%2&&h>0?$.substring(0,$.length-B-1)+Array(B+1).join("▀"):$.substring(0,$.length-1)};return l.createASCII=function(h,g){if(h=h||1,h<2)return v(g);h-=1,g=typeof g>"u"?h*2:g;const B=l.getModuleCount()*h+g*2,M=g,y=B-g;let w,R,T,I;const z=Array(h+1).join("██"),L=Array(h+1).join("  ");let J="",$="";for(w=0;w<B;w+=1){for(T=Math.floor((w-M)/h),$="",R=0;R<B;R+=1)I=1,M<=R&&R<y&&M<=w&&w<y&&l.isDark(T,Math.floor((R-M)/h))&&(I=0),$+=I?z:L;for(T=0;T<h;T+=1)J+=$+`
`}return J.substring(0,J.length-1)},l.renderTo2dContext=function(h,g){g=g||2;const B=l.getModuleCount();for(let M=0;M<B;M++)for(let y=0;y<B;y++)h.fillStyle=l.isDark(M,y)?"black":"white",h.fillRect(y*g,M*g,g,g)},l};gs.stringToBytes=function(i){const e=[];for(let t=0;t<i.length;t+=1){const n=i.charCodeAt(t);e.push(n&255)}return e};gs.createStringToBytes=function(i,e){const t=(function(){const s=BE(i),r=function(){const x=s.read();if(x==-1)throw"eof";return x};let a=0;const o={};for(;;){const x=s.read();if(x==-1)break;const c=r(),l=r(),d=r(),u=String.fromCharCode(x<<8|c),p=l<<8|d;o[u]=p,a+=1}if(a!=e)throw a+" != "+e;return o})(),n=63;return function(s){const r=[];for(let a=0;a<s.length;a+=1){const o=s.charCodeAt(a);if(o<128)r.push(o);else{const x=t[s.charAt(a)];typeof x=="number"?(x&255)==x?r.push(x):(r.push(x>>>8),r.push(x&255)):r.push(n)}}return r}};const $t={MODE_NUMBER:1,MODE_ALPHA_NUM:2,MODE_8BIT_BYTE:4,MODE_KANJI:8},Ps={L:1,M:0,Q:3,H:2},ni={PATTERN000:0,PATTERN001:1,PATTERN010:2,PATTERN011:3,PATTERN100:4,PATTERN101:5,PATTERN110:6,PATTERN111:7},ii=(function(){const i=[[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50],[6,30,54],[6,32,58],[6,34,62],[6,26,46,66],[6,26,48,70],[6,26,50,74],[6,30,54,78],[6,30,56,82],[6,30,58,86],[6,34,62,90],[6,28,50,72,94],[6,26,50,74,98],[6,30,54,78,102],[6,28,54,80,106],[6,32,58,84,110],[6,30,58,86,114],[6,34,62,90,118],[6,26,50,74,98,122],[6,30,54,78,102,126],[6,26,52,78,104,130],[6,30,56,82,108,134],[6,34,60,86,112,138],[6,30,58,86,114,142],[6,34,62,90,118,146],[6,30,54,78,102,126,150],[6,24,50,76,102,128,154],[6,28,54,80,106,132,158],[6,32,58,84,110,136,162],[6,26,54,82,110,138,166],[6,30,58,86,114,142,170]],e=1335,t=7973,n=21522,s={},r=function(a){let o=0;for(;a!=0;)o+=1,a>>>=1;return o};return s.getBCHTypeInfo=function(a){let o=a<<10;for(;r(o)-r(e)>=0;)o^=e<<r(o)-r(e);return(a<<10|o)^n},s.getBCHTypeNumber=function(a){let o=a<<12;for(;r(o)-r(t)>=0;)o^=t<<r(o)-r(t);return a<<12|o},s.getPatternPosition=function(a){return i[a-1]},s.getMaskFunction=function(a){switch(a){case ni.PATTERN000:return function(o,x){return(o+x)%2==0};case ni.PATTERN001:return function(o,x){return o%2==0};case ni.PATTERN010:return function(o,x){return x%3==0};case ni.PATTERN011:return function(o,x){return(o+x)%3==0};case ni.PATTERN100:return function(o,x){return(Math.floor(o/2)+Math.floor(x/3))%2==0};case ni.PATTERN101:return function(o,x){return o*x%2+o*x%3==0};case ni.PATTERN110:return function(o,x){return(o*x%2+o*x%3)%2==0};case ni.PATTERN111:return function(o,x){return(o*x%3+(o+x)%2)%2==0};default:throw"bad maskPattern:"+a}},s.getErrorCorrectPolynomial=function(a){let o=Ks([1],0);for(let x=0;x<a;x+=1)o=o.multiply(Ks([1,ri.gexp(x)],0));return o},s.getLengthInBits=function(a,o){if(1<=o&&o<10)switch(a){case $t.MODE_NUMBER:return 10;case $t.MODE_ALPHA_NUM:return 9;case $t.MODE_8BIT_BYTE:return 8;case $t.MODE_KANJI:return 8;default:throw"mode:"+a}else if(o<27)switch(a){case $t.MODE_NUMBER:return 12;case $t.MODE_ALPHA_NUM:return 11;case $t.MODE_8BIT_BYTE:return 16;case $t.MODE_KANJI:return 10;default:throw"mode:"+a}else if(o<41)switch(a){case $t.MODE_NUMBER:return 14;case $t.MODE_ALPHA_NUM:return 13;case $t.MODE_8BIT_BYTE:return 16;case $t.MODE_KANJI:return 12;default:throw"mode:"+a}else throw"type:"+o},s.getLostPoint=function(a){const o=a.getModuleCount();let x=0;for(let d=0;d<o;d+=1)for(let u=0;u<o;u+=1){let p=0;const E=a.isDark(d,u);for(let A=-1;A<=1;A+=1)if(!(d+A<0||o<=d+A))for(let f=-1;f<=1;f+=1)u+f<0||o<=u+f||A==0&&f==0||E==a.isDark(d+A,u+f)&&(p+=1);p>5&&(x+=3+p-5)}for(let d=0;d<o-1;d+=1)for(let u=0;u<o-1;u+=1){let p=0;a.isDark(d,u)&&(p+=1),a.isDark(d+1,u)&&(p+=1),a.isDark(d,u+1)&&(p+=1),a.isDark(d+1,u+1)&&(p+=1),(p==0||p==4)&&(x+=3)}for(let d=0;d<o;d+=1)for(let u=0;u<o-6;u+=1)a.isDark(d,u)&&!a.isDark(d,u+1)&&a.isDark(d,u+2)&&a.isDark(d,u+3)&&a.isDark(d,u+4)&&!a.isDark(d,u+5)&&a.isDark(d,u+6)&&(x+=40);for(let d=0;d<o;d+=1)for(let u=0;u<o-6;u+=1)a.isDark(u,d)&&!a.isDark(u+1,d)&&a.isDark(u+2,d)&&a.isDark(u+3,d)&&a.isDark(u+4,d)&&!a.isDark(u+5,d)&&a.isDark(u+6,d)&&(x+=40);let c=0;for(let d=0;d<o;d+=1)for(let u=0;u<o;u+=1)a.isDark(u,d)&&(c+=1);const l=Math.abs(100*c/o/o-50)/5;return x+=l*10,x},s})(),ri=(function(){const i=new Array(256),e=new Array(256);for(let n=0;n<8;n+=1)i[n]=1<<n;for(let n=8;n<256;n+=1)i[n]=i[n-4]^i[n-5]^i[n-6]^i[n-8];for(let n=0;n<255;n+=1)e[i[n]]=n;const t={};return t.glog=function(n){if(n<1)throw"glog("+n+")";return e[n]},t.gexp=function(n){for(;n<0;)n+=255;for(;n>=256;)n-=255;return i[n]},t})(),Ks=function(i,e){if(typeof i.length>"u")throw i.length+"/"+e;const t=(function(){let s=0;for(;s<i.length&&i[s]==0;)s+=1;const r=new Array(i.length-s+e);for(let a=0;a<i.length-s;a+=1)r[a]=i[a+s];return r})(),n={};return n.getAt=function(s){return t[s]},n.getLength=function(){return t.length},n.multiply=function(s){const r=new Array(n.getLength()+s.getLength()-1);for(let a=0;a<n.getLength();a+=1)for(let o=0;o<s.getLength();o+=1)r[a+o]^=ri.gexp(ri.glog(n.getAt(a))+ri.glog(s.getAt(o)));return Ks(r,0)},n.mod=function(s){if(n.getLength()-s.getLength()<0)return n;const r=ri.glog(n.getAt(0))-ri.glog(s.getAt(0)),a=new Array(n.getLength());for(let o=0;o<n.getLength();o+=1)a[o]=n.getAt(o);for(let o=0;o<s.getLength();o+=1)a[o]^=ri.gexp(ri.glog(s.getAt(o))+r);return Ks(a,0).mod(s)},n},Lx=(function(){const i=[[1,26,19],[1,26,16],[1,26,13],[1,26,9],[1,44,34],[1,44,28],[1,44,22],[1,44,16],[1,70,55],[1,70,44],[2,35,17],[2,35,13],[1,100,80],[2,50,32],[2,50,24],[4,25,9],[1,134,108],[2,67,43],[2,33,15,2,34,16],[2,33,11,2,34,12],[2,86,68],[4,43,27],[4,43,19],[4,43,15],[2,98,78],[4,49,31],[2,32,14,4,33,15],[4,39,13,1,40,14],[2,121,97],[2,60,38,2,61,39],[4,40,18,2,41,19],[4,40,14,2,41,15],[2,146,116],[3,58,36,2,59,37],[4,36,16,4,37,17],[4,36,12,4,37,13],[2,86,68,2,87,69],[4,69,43,1,70,44],[6,43,19,2,44,20],[6,43,15,2,44,16],[4,101,81],[1,80,50,4,81,51],[4,50,22,4,51,23],[3,36,12,8,37,13],[2,116,92,2,117,93],[6,58,36,2,59,37],[4,46,20,6,47,21],[7,42,14,4,43,15],[4,133,107],[8,59,37,1,60,38],[8,44,20,4,45,21],[12,33,11,4,34,12],[3,145,115,1,146,116],[4,64,40,5,65,41],[11,36,16,5,37,17],[11,36,12,5,37,13],[5,109,87,1,110,88],[5,65,41,5,66,42],[5,54,24,7,55,25],[11,36,12,7,37,13],[5,122,98,1,123,99],[7,73,45,3,74,46],[15,43,19,2,44,20],[3,45,15,13,46,16],[1,135,107,5,136,108],[10,74,46,1,75,47],[1,50,22,15,51,23],[2,42,14,17,43,15],[5,150,120,1,151,121],[9,69,43,4,70,44],[17,50,22,1,51,23],[2,42,14,19,43,15],[3,141,113,4,142,114],[3,70,44,11,71,45],[17,47,21,4,48,22],[9,39,13,16,40,14],[3,135,107,5,136,108],[3,67,41,13,68,42],[15,54,24,5,55,25],[15,43,15,10,44,16],[4,144,116,4,145,117],[17,68,42],[17,50,22,6,51,23],[19,46,16,6,47,17],[2,139,111,7,140,112],[17,74,46],[7,54,24,16,55,25],[34,37,13],[4,151,121,5,152,122],[4,75,47,14,76,48],[11,54,24,14,55,25],[16,45,15,14,46,16],[6,147,117,4,148,118],[6,73,45,14,74,46],[11,54,24,16,55,25],[30,46,16,2,47,17],[8,132,106,4,133,107],[8,75,47,13,76,48],[7,54,24,22,55,25],[22,45,15,13,46,16],[10,142,114,2,143,115],[19,74,46,4,75,47],[28,50,22,6,51,23],[33,46,16,4,47,17],[8,152,122,4,153,123],[22,73,45,3,74,46],[8,53,23,26,54,24],[12,45,15,28,46,16],[3,147,117,10,148,118],[3,73,45,23,74,46],[4,54,24,31,55,25],[11,45,15,31,46,16],[7,146,116,7,147,117],[21,73,45,7,74,46],[1,53,23,37,54,24],[19,45,15,26,46,16],[5,145,115,10,146,116],[19,75,47,10,76,48],[15,54,24,25,55,25],[23,45,15,25,46,16],[13,145,115,3,146,116],[2,74,46,29,75,47],[42,54,24,1,55,25],[23,45,15,28,46,16],[17,145,115],[10,74,46,23,75,47],[10,54,24,35,55,25],[19,45,15,35,46,16],[17,145,115,1,146,116],[14,74,46,21,75,47],[29,54,24,19,55,25],[11,45,15,46,46,16],[13,145,115,6,146,116],[14,74,46,23,75,47],[44,54,24,7,55,25],[59,46,16,1,47,17],[12,151,121,7,152,122],[12,75,47,26,76,48],[39,54,24,14,55,25],[22,45,15,41,46,16],[6,151,121,14,152,122],[6,75,47,34,76,48],[46,54,24,10,55,25],[2,45,15,64,46,16],[17,152,122,4,153,123],[29,74,46,14,75,47],[49,54,24,10,55,25],[24,45,15,46,46,16],[4,152,122,18,153,123],[13,74,46,32,75,47],[48,54,24,14,55,25],[42,45,15,32,46,16],[20,147,117,4,148,118],[40,75,47,7,76,48],[43,54,24,22,55,25],[10,45,15,67,46,16],[19,148,118,6,149,119],[18,75,47,31,76,48],[34,54,24,34,55,25],[20,45,15,61,46,16]],e=function(s,r){const a={};return a.totalCount=s,a.dataCount=r,a},t={},n=function(s,r){switch(r){case Ps.L:return i[(s-1)*4+0];case Ps.M:return i[(s-1)*4+1];case Ps.Q:return i[(s-1)*4+2];case Ps.H:return i[(s-1)*4+3];default:return}};return t.getRSBlocks=function(s,r){const a=n(s,r);if(typeof a>"u")throw"bad rs block @ typeNumber:"+s+"/errorCorrectionLevel:"+r;const o=a.length/3,x=[];for(let c=0;c<o;c+=1){const l=a[c*3+0],d=a[c*3+1],u=a[c*3+2];for(let p=0;p<l;p+=1)x.push(e(d,u))}return x},t})(),kx=function(){const i=[];let e=0;const t={};return t.getBuffer=function(){return i},t.getAt=function(n){const s=Math.floor(n/8);return(i[s]>>>7-n%8&1)==1},t.put=function(n,s){for(let r=0;r<s;r+=1)t.putBit((n>>>s-r-1&1)==1)},t.getLengthInBits=function(){return e},t.putBit=function(n){const s=Math.floor(e/8);i.length<=s&&i.push(0),n&&(i[s]|=128>>>e%8),e+=1},t},gE=function(i){const e=$t.MODE_NUMBER,t=i,n={};n.getMode=function(){return e},n.getLength=function(a){return t.length},n.write=function(a){const o=t;let x=0;for(;x+2<o.length;)a.put(s(o.substring(x,x+3)),10),x+=3;x<o.length&&(o.length-x==1?a.put(s(o.substring(x,x+1)),4):o.length-x==2&&a.put(s(o.substring(x,x+2)),7))};const s=function(a){let o=0;for(let x=0;x<a.length;x+=1)o=o*10+r(a.charAt(x));return o},r=function(a){if("0"<=a&&a<="9")return a.charCodeAt(0)-48;throw"illegal char :"+a};return n},AE=function(i){const e=$t.MODE_ALPHA_NUM,t=i,n={};n.getMode=function(){return e},n.getLength=function(r){return t.length},n.write=function(r){const a=t;let o=0;for(;o+1<a.length;)r.put(s(a.charAt(o))*45+s(a.charAt(o+1)),11),o+=2;o<a.length&&r.put(s(a.charAt(o)),6)};const s=function(r){if("0"<=r&&r<="9")return r.charCodeAt(0)-48;if("A"<=r&&r<="Z")return r.charCodeAt(0)-65+10;switch(r){case" ":return 36;case"$":return 37;case"%":return 38;case"*":return 39;case"+":return 40;case"-":return 41;case".":return 42;case"/":return 43;case":":return 44;default:throw"illegal char :"+r}};return n},CE=function(i){const e=$t.MODE_8BIT_BYTE,t=gs.stringToBytes(i),n={};return n.getMode=function(){return e},n.getLength=function(s){return t.length},n.write=function(s){for(let r=0;r<t.length;r+=1)s.put(t[r],8)},n},_E=function(i){const e=$t.MODE_KANJI,t=gs.stringToBytes;(function(r,a){const o=t(r);if(o.length!=2||(o[0]<<8|o[1])!=a)throw"sjis not supported."})("友",38726);const n=t(i),s={};return s.getMode=function(){return e},s.getLength=function(r){return~~(n.length/2)},s.write=function(r){const a=n;let o=0;for(;o+1<a.length;){let x=(255&a[o])<<8|255&a[o+1];if(33088<=x&&x<=40956)x-=33088;else if(57408<=x&&x<=60351)x-=49472;else throw"illegal char at "+(o+1)+"/"+x;x=(x>>>8&255)*192+(x&255),r.put(x,13),o+=2}if(o<a.length)throw"illegal char at "+(o+1)},s},rl=function(){const i=[],e={};return e.writeByte=function(t){i.push(t&255)},e.writeShort=function(t){e.writeByte(t),e.writeByte(t>>>8)},e.writeBytes=function(t,n,s){n=n||0,s=s||t.length;for(let r=0;r<s;r+=1)e.writeByte(t[r+n])},e.writeString=function(t){for(let n=0;n<t.length;n+=1)e.writeByte(t.charCodeAt(n))},e.toByteArray=function(){return i},e.toString=function(){let t="";t+="[";for(let n=0;n<i.length;n+=1)n>0&&(t+=","),t+=i[n];return t+="]",t},e},vE=function(){let i=0,e=0,t=0,n="";const s={},r=function(o){n+=String.fromCharCode(a(o&63))},a=function(o){if(o<0)throw"n:"+o;if(o<26)return 65+o;if(o<52)return 97+(o-26);if(o<62)return 48+(o-52);if(o==62)return 43;if(o==63)return 47;throw"n:"+o};return s.writeByte=function(o){for(i=i<<8|o&255,e+=8,t+=1;e>=6;)r(i>>>e-6),e-=6},s.flush=function(){if(e>0&&(r(i<<6-e),i=0,e=0),t%3!=0){const o=3-t%3;for(let x=0;x<o;x+=1)n+="="}},s.toString=function(){return n},s},BE=function(i){const e=i;let t=0,n=0,s=0;const r={};r.read=function(){for(;s<8;){if(t>=e.length){if(s==0)return-1;throw"unexpected end of file./"+s}const x=e.charAt(t);if(t+=1,x=="=")return s=0,-1;if(x.match(/^\s$/))continue;n=n<<6|a(x.charCodeAt(0)),s+=6}const o=n>>>s-8&255;return s-=8,o};const a=function(o){if(65<=o&&o<=90)return o-65;if(97<=o&&o<=122)return o-97+26;if(48<=o&&o<=57)return o-48+52;if(o==43)return 62;if(o==47)return 63;throw"c:"+o};return r},DE=function(i,e){const t=i,n=e,s=new Array(i*e),r={};r.setPixel=function(c,l,d){s[l*t+c]=d},r.write=function(c){c.writeString("GIF87a"),c.writeShort(t),c.writeShort(n),c.writeByte(128),c.writeByte(0),c.writeByte(0),c.writeByte(0),c.writeByte(0),c.writeByte(0),c.writeByte(255),c.writeByte(255),c.writeByte(255),c.writeString(","),c.writeShort(0),c.writeShort(0),c.writeShort(t),c.writeShort(n),c.writeByte(0);const l=2,d=o(l);c.writeByte(l);let u=0;for(;d.length-u>255;)c.writeByte(255),c.writeBytes(d,u,255),u+=255;c.writeByte(d.length-u),c.writeBytes(d,u,d.length-u),c.writeByte(0),c.writeString(";")};const a=function(c){const l=c;let d=0,u=0;const p={};return p.write=function(E,A){if(E>>>A)throw"length over";for(;d+A>=8;)l.writeByte(255&(E<<d|u)),A-=8-d,E>>>=8-d,u=0,d=0;u=E<<d|u,d=d+A},p.flush=function(){d>0&&l.writeByte(u)},p},o=function(c){const l=1<<c,d=(1<<c)+1;let u=c+1;const p=x();for(let _=0;_<l;_+=1)p.add(String.fromCharCode(_));p.add(String.fromCharCode(l)),p.add(String.fromCharCode(d));const E=rl(),A=a(E);A.write(l,u);let f=0,m=String.fromCharCode(s[f]);for(f+=1;f<s.length;){const _=String.fromCharCode(s[f]);f+=1,p.contains(m+_)?m=m+_:(A.write(p.indexOf(m),u),p.size()<4095&&(p.size()==1<<u&&(u+=1),p.add(m+_)),m=_)}return A.write(p.indexOf(m),u),A.write(d,u),A.flush(),E.toByteArray()},x=function(){const c={};let l=0;const d={};return d.add=function(u){if(d.contains(u))throw"dup key:"+u;c[u]=l,l+=1},d.size=function(){return l},d.indexOf=function(u){return c[u]},d.contains=function(u){return typeof c[u]<"u"},d};return r},ME=function(i,e,t){const n=DE(i,e);for(let o=0;o<e;o+=1)for(let x=0;x<i;x+=1)n.setPixel(x,o,t(x,o));const s=rl();n.write(s);const r=vE(),a=s.toByteArray();for(let o=0;o<a.length;o+=1)r.writeByte(a[o]);return r.flush(),"data:image/gif;base64,"+r};gs.stringToBytes;function FE(i){return i&&i.__esModule&&Object.prototype.hasOwnProperty.call(i,"default")?i.default:i}var Nr={exports:{}},yE=Nr.exports,Ix;function SE(){return Ix||(Ix=1,(function(i,e){(function(n,s){i.exports=s()})(typeof self<"u"?self:yE,function(){return(function(t){var n={};function s(r){if(n[r])return n[r].exports;var a=n[r]={i:r,l:!1,exports:{}};return t[r].call(a.exports,a,a.exports,s),a.l=!0,a.exports}return s.m=t,s.c=n,s.d=function(r,a,o){s.o(r,a)||Object.defineProperty(r,a,{configurable:!1,enumerable:!0,get:o})},s.n=function(r){var a=r&&r.__esModule?function(){return r.default}:function(){return r};return s.d(a,"a",a),a},s.o=function(r,a){return Object.prototype.hasOwnProperty.call(r,a)},s.p="",s(s.s=3)})([(function(t,n,s){Object.defineProperty(n,"__esModule",{value:!0});var r=(function(){function a(o,x){this.width=x,this.height=o.length/x,this.data=o}return a.createEmpty=function(o,x){return new a(new Uint8ClampedArray(o*x),o)},a.prototype.get=function(o,x){return o<0||o>=this.width||x<0||x>=this.height?!1:!!this.data[x*this.width+o]},a.prototype.set=function(o,x,c){this.data[x*this.width+o]=c?1:0},a.prototype.setRegion=function(o,x,c,l,d){for(var u=x;u<x+l;u++)for(var p=o;p<o+c;p++)this.set(p,u,!!d)},a})();n.BitMatrix=r}),(function(t,n,s){Object.defineProperty(n,"__esModule",{value:!0});var r=s(2);function a(x,c){return x^c}n.addOrSubtractGF=a;var o=(function(){function x(c,l,d){this.primitive=c,this.size=l,this.generatorBase=d,this.expTable=new Array(this.size),this.logTable=new Array(this.size);for(var u=1,p=0;p<this.size;p++)this.expTable[p]=u,u=u*2,u>=this.size&&(u=(u^this.primitive)&this.size-1);for(var p=0;p<this.size-1;p++)this.logTable[this.expTable[p]]=p;this.zero=new r.default(this,Uint8ClampedArray.from([0])),this.one=new r.default(this,Uint8ClampedArray.from([1]))}return x.prototype.multiply=function(c,l){return c===0||l===0?0:this.expTable[(this.logTable[c]+this.logTable[l])%(this.size-1)]},x.prototype.inverse=function(c){if(c===0)throw new Error("Can't invert 0");return this.expTable[this.size-this.logTable[c]-1]},x.prototype.buildMonomial=function(c,l){if(c<0)throw new Error("Invalid monomial degree less than 0");if(l===0)return this.zero;var d=new Uint8ClampedArray(c+1);return d[0]=l,new r.default(this,d)},x.prototype.log=function(c){if(c===0)throw new Error("Can't take log(0)");return this.logTable[c]},x.prototype.exp=function(c){return this.expTable[c]},x})();n.default=o}),(function(t,n,s){Object.defineProperty(n,"__esModule",{value:!0});var r=s(1),a=(function(){function o(x,c){if(c.length===0)throw new Error("No coefficients.");this.field=x;var l=c.length;if(l>1&&c[0]===0){for(var d=1;d<l&&c[d]===0;)d++;if(d===l)this.coefficients=x.zero.coefficients;else{this.coefficients=new Uint8ClampedArray(l-d);for(var u=0;u<this.coefficients.length;u++)this.coefficients[u]=c[d+u]}}else this.coefficients=c}return o.prototype.degree=function(){return this.coefficients.length-1},o.prototype.isZero=function(){return this.coefficients[0]===0},o.prototype.getCoefficient=function(x){return this.coefficients[this.coefficients.length-1-x]},o.prototype.addOrSubtract=function(x){var c;if(this.isZero())return x;if(x.isZero())return this;var l=this.coefficients,d=x.coefficients;l.length>d.length&&(c=[d,l],l=c[0],d=c[1]);for(var u=new Uint8ClampedArray(d.length),p=d.length-l.length,E=0;E<p;E++)u[E]=d[E];for(var E=p;E<d.length;E++)u[E]=r.addOrSubtractGF(l[E-p],d[E]);return new o(this.field,u)},o.prototype.multiply=function(x){if(x===0)return this.field.zero;if(x===1)return this;for(var c=this.coefficients.length,l=new Uint8ClampedArray(c),d=0;d<c;d++)l[d]=this.field.multiply(this.coefficients[d],x);return new o(this.field,l)},o.prototype.multiplyPoly=function(x){if(this.isZero()||x.isZero())return this.field.zero;for(var c=this.coefficients,l=c.length,d=x.coefficients,u=d.length,p=new Uint8ClampedArray(l+u-1),E=0;E<l;E++)for(var A=c[E],f=0;f<u;f++)p[E+f]=r.addOrSubtractGF(p[E+f],this.field.multiply(A,d[f]));return new o(this.field,p)},o.prototype.multiplyByMonomial=function(x,c){if(x<0)throw new Error("Invalid degree less than 0");if(c===0)return this.field.zero;for(var l=this.coefficients.length,d=new Uint8ClampedArray(l+x),u=0;u<l;u++)d[u]=this.field.multiply(this.coefficients[u],c);return new o(this.field,d)},o.prototype.evaluateAt=function(x){var c=0;if(x===0)return this.getCoefficient(0);var l=this.coefficients.length;if(x===1)return this.coefficients.forEach(function(u){c=r.addOrSubtractGF(c,u)}),c;c=this.coefficients[0];for(var d=1;d<l;d++)c=r.addOrSubtractGF(this.field.multiply(x,c),this.coefficients[d]);return c},o})();n.default=a}),(function(t,n,s){Object.defineProperty(n,"__esModule",{value:!0});var r=s(4),a=s(5),o=s(11),x=s(12);function c(u){var p=x.locate(u);if(!p)return null;for(var E=0,A=p;E<A.length;E++){var f=A[E],m=o.extract(u,f),_=a.decode(m.matrix);if(_)return{binaryData:_.bytes,data:_.text,chunks:_.chunks,version:_.version,location:{topRightCorner:m.mappingFunction(f.dimension,0),topLeftCorner:m.mappingFunction(0,0),bottomRightCorner:m.mappingFunction(f.dimension,f.dimension),bottomLeftCorner:m.mappingFunction(0,f.dimension),topRightFinderPattern:f.topRight,topLeftFinderPattern:f.topLeft,bottomLeftFinderPattern:f.bottomLeft,bottomRightAlignmentPattern:f.alignmentPattern}}}return null}var l={inversionAttempts:"attemptBoth"};function d(u,p,E,A){A===void 0&&(A={});var f=l;Object.keys(f||{}).forEach(function(h){f[h]=A[h]||f[h]});var m=f.inversionAttempts==="attemptBoth"||f.inversionAttempts==="invertFirst",_=f.inversionAttempts==="onlyInvert"||f.inversionAttempts==="invertFirst",b=r.binarize(u,p,E,m),C=b.binarized,D=b.inverted,v=c(_?D:C);return!v&&(f.inversionAttempts==="attemptBoth"||f.inversionAttempts==="invertFirst")&&(v=c(_?C:D)),v}d.default=d,n.default=d}),(function(t,n,s){Object.defineProperty(n,"__esModule",{value:!0});var r=s(0),a=8,o=24;function x(d,u,p){return d<u?u:d>p?p:d}var c=(function(){function d(u,p){this.width=u,this.data=new Uint8ClampedArray(u*p)}return d.prototype.get=function(u,p){return this.data[p*this.width+u]},d.prototype.set=function(u,p,E){this.data[p*this.width+u]=E},d})();function l(d,u,p,E){if(d.length!==u*p*4)throw new Error("Malformed data passed to binarizer.");for(var A=new c(u,p),f=0;f<u;f++)for(var m=0;m<p;m++){var _=d[(m*u+f)*4+0],b=d[(m*u+f)*4+1],C=d[(m*u+f)*4+2];A.set(f,m,.2126*_+.7152*b+.0722*C)}for(var D=Math.ceil(u/a),v=Math.ceil(p/a),h=new c(D,v),g=0;g<v;g++)for(var B=0;B<D;B++){for(var M=0,y=1/0,w=0,m=0;m<a;m++)for(var f=0;f<a;f++){var R=A.get(B*a+f,g*a+m);M+=R,y=Math.min(y,R),w=Math.max(w,R)}var T=M/Math.pow(a,2);if(w-y<=o&&(T=y/2,g>0&&B>0)){var I=(h.get(B,g-1)+2*h.get(B-1,g)+h.get(B-1,g-1))/4;y<I&&(T=I)}h.set(B,g,T)}var z=r.BitMatrix.createEmpty(u,p),L=null;E&&(L=r.BitMatrix.createEmpty(u,p));for(var g=0;g<v;g++)for(var B=0;B<D;B++){for(var J=x(B,2,D-3),$=x(g,2,v-3),M=0,W=-2;W<=2;W++)for(var V=-2;V<=2;V++)M+=h.get(J+W,$+V);for(var re=M/25,W=0;W<a;W++)for(var V=0;V<a;V++){var f=B*a+W,m=g*a+V,ue=A.get(f,m);z.set(f,m,ue<=re),E&&L.set(f,m,!(ue<=re))}}return E?{binarized:z,inverted:L}:{binarized:z}}n.binarize=l}),(function(t,n,s){Object.defineProperty(n,"__esModule",{value:!0});var r=s(0),a=s(6),o=s(9),x=s(10);function c(C,D){for(var v=C^D,h=0;v;)h++,v&=v-1;return h}function l(C,D){return D<<1|C}var d=[{bits:21522,formatInfo:{errorCorrectionLevel:1,dataMask:0}},{bits:20773,formatInfo:{errorCorrectionLevel:1,dataMask:1}},{bits:24188,formatInfo:{errorCorrectionLevel:1,dataMask:2}},{bits:23371,formatInfo:{errorCorrectionLevel:1,dataMask:3}},{bits:17913,formatInfo:{errorCorrectionLevel:1,dataMask:4}},{bits:16590,formatInfo:{errorCorrectionLevel:1,dataMask:5}},{bits:20375,formatInfo:{errorCorrectionLevel:1,dataMask:6}},{bits:19104,formatInfo:{errorCorrectionLevel:1,dataMask:7}},{bits:30660,formatInfo:{errorCorrectionLevel:0,dataMask:0}},{bits:29427,formatInfo:{errorCorrectionLevel:0,dataMask:1}},{bits:32170,formatInfo:{errorCorrectionLevel:0,dataMask:2}},{bits:30877,formatInfo:{errorCorrectionLevel:0,dataMask:3}},{bits:26159,formatInfo:{errorCorrectionLevel:0,dataMask:4}},{bits:25368,formatInfo:{errorCorrectionLevel:0,dataMask:5}},{bits:27713,formatInfo:{errorCorrectionLevel:0,dataMask:6}},{bits:26998,formatInfo:{errorCorrectionLevel:0,dataMask:7}},{bits:5769,formatInfo:{errorCorrectionLevel:3,dataMask:0}},{bits:5054,formatInfo:{errorCorrectionLevel:3,dataMask:1}},{bits:7399,formatInfo:{errorCorrectionLevel:3,dataMask:2}},{bits:6608,formatInfo:{errorCorrectionLevel:3,dataMask:3}},{bits:1890,formatInfo:{errorCorrectionLevel:3,dataMask:4}},{bits:597,formatInfo:{errorCorrectionLevel:3,dataMask:5}},{bits:3340,formatInfo:{errorCorrectionLevel:3,dataMask:6}},{bits:2107,formatInfo:{errorCorrectionLevel:3,dataMask:7}},{bits:13663,formatInfo:{errorCorrectionLevel:2,dataMask:0}},{bits:12392,formatInfo:{errorCorrectionLevel:2,dataMask:1}},{bits:16177,formatInfo:{errorCorrectionLevel:2,dataMask:2}},{bits:14854,formatInfo:{errorCorrectionLevel:2,dataMask:3}},{bits:9396,formatInfo:{errorCorrectionLevel:2,dataMask:4}},{bits:8579,formatInfo:{errorCorrectionLevel:2,dataMask:5}},{bits:11994,formatInfo:{errorCorrectionLevel:2,dataMask:6}},{bits:11245,formatInfo:{errorCorrectionLevel:2,dataMask:7}}],u=[function(C){return(C.y+C.x)%2===0},function(C){return C.y%2===0},function(C){return C.x%3===0},function(C){return(C.y+C.x)%3===0},function(C){return(Math.floor(C.y/2)+Math.floor(C.x/3))%2===0},function(C){return C.x*C.y%2+C.x*C.y%3===0},function(C){return(C.y*C.x%2+C.y*C.x%3)%2===0},function(C){return((C.y+C.x)%2+C.y*C.x%3)%2===0}];function p(C){var D=17+4*C.versionNumber,v=r.BitMatrix.createEmpty(D,D);v.setRegion(0,0,9,9,!0),v.setRegion(D-8,0,8,9,!0),v.setRegion(0,D-8,9,8,!0);for(var h=0,g=C.alignmentPatternCenters;h<g.length;h++)for(var B=g[h],M=0,y=C.alignmentPatternCenters;M<y.length;M++){var w=y[M];B===6&&w===6||B===6&&w===D-7||B===D-7&&w===6||v.setRegion(B-2,w-2,5,5,!0)}return v.setRegion(6,9,1,D-17,!0),v.setRegion(9,6,D-17,1,!0),C.versionNumber>6&&(v.setRegion(D-11,0,3,6,!0),v.setRegion(0,D-11,6,3,!0)),v}function E(C,D,v){for(var h=u[v.dataMask],g=C.height,B=p(D),M=[],y=0,w=0,R=!0,T=g-1;T>0;T-=2){T===6&&T--;for(var I=0;I<g;I++)for(var z=R?g-1-I:I,L=0;L<2;L++){var J=T-L;if(!B.get(J,z)){w++;var $=C.get(J,z);h({y:z,x:J})&&($=!$),y=l($,y),w===8&&(M.push(y),w=0,y=0)}}R=!R}return M}function A(C){var D=C.height,v=Math.floor((D-17)/4);if(v<=6)return x.VERSIONS[v-1];for(var h=0,g=5;g>=0;g--)for(var B=D-9;B>=D-11;B--)h=l(C.get(B,g),h);for(var M=0,B=5;B>=0;B--)for(var g=D-9;g>=D-11;g--)M=l(C.get(B,g),M);for(var y=1/0,w,R=0,T=x.VERSIONS;R<T.length;R++){var I=T[R];if(I.infoBits===h||I.infoBits===M)return I;var z=c(h,I.infoBits);z<y&&(w=I,y=z),z=c(M,I.infoBits),z<y&&(w=I,y=z)}if(y<=3)return w}function f(C){for(var D=0,v=0;v<=8;v++)v!==6&&(D=l(C.get(v,8),D));for(var h=7;h>=0;h--)h!==6&&(D=l(C.get(8,h),D));for(var g=C.height,B=0,h=g-1;h>=g-7;h--)B=l(C.get(8,h),B);for(var v=g-8;v<g;v++)B=l(C.get(v,8),B);for(var M=1/0,y=null,w=0,R=d;w<R.length;w++){var T=R[w],I=T.bits,z=T.formatInfo;if(I===D||I===B)return z;var L=c(D,I);L<M&&(y=z,M=L),D!==B&&(L=c(B,I),L<M&&(y=z,M=L))}return M<=3?y:null}function m(C,D,v){var h=D.errorCorrectionLevels[v],g=[],B=0;if(h.ecBlocks.forEach(function($){for(var W=0;W<$.numBlocks;W++)g.push({numDataCodewords:$.dataCodewordsPerBlock,codewords:[]}),B+=$.dataCodewordsPerBlock+h.ecCodewordsPerBlock}),C.length<B)return null;C=C.slice(0,B);for(var M=h.ecBlocks[0].dataCodewordsPerBlock,y=0;y<M;y++)for(var w=0,R=g;w<R.length;w++){var T=R[w];T.codewords.push(C.shift())}if(h.ecBlocks.length>1)for(var I=h.ecBlocks[0].numBlocks,z=h.ecBlocks[1].numBlocks,y=0;y<z;y++)g[I+y].codewords.push(C.shift());for(;C.length>0;)for(var L=0,J=g;L<J.length;L++){var T=J[L];T.codewords.push(C.shift())}return g}function _(C){var D=A(C);if(!D)return null;var v=f(C);if(!v)return null;var h=E(C,D,v),g=m(h,D,v.errorCorrectionLevel);if(!g)return null;for(var B=g.reduce(function(L,J){return L+J.numDataCodewords},0),M=new Uint8ClampedArray(B),y=0,w=0,R=g;w<R.length;w++){var T=R[w],I=o.decode(T.codewords,T.codewords.length-T.numDataCodewords);if(!I)return null;for(var z=0;z<T.numDataCodewords;z++)M[y++]=I[z]}try{return a.decode(M,D.versionNumber)}catch{return null}}function b(C){if(C==null)return null;var D=_(C);if(D)return D;for(var v=0;v<C.width;v++)for(var h=v+1;h<C.height;h++)C.get(v,h)!==C.get(h,v)&&(C.set(v,h,!C.get(v,h)),C.set(h,v,!C.get(h,v)));return _(C)}n.decode=b}),(function(t,n,s){Object.defineProperty(n,"__esModule",{value:!0});var r=s(7),a=s(8),o;(function(A){A.Numeric="numeric",A.Alphanumeric="alphanumeric",A.Byte="byte",A.Kanji="kanji",A.ECI="eci"})(o=n.Mode||(n.Mode={}));var x;(function(A){A[A.Terminator=0]="Terminator",A[A.Numeric=1]="Numeric",A[A.Alphanumeric=2]="Alphanumeric",A[A.Byte=4]="Byte",A[A.Kanji=8]="Kanji",A[A.ECI=7]="ECI"})(x||(x={}));function c(A,f){for(var m=[],_="",b=[10,12,14][f],C=A.readBits(b);C>=3;){var D=A.readBits(10);if(D>=1e3)throw new Error("Invalid numeric value above 999");var v=Math.floor(D/100),h=Math.floor(D/10)%10,g=D%10;m.push(48+v,48+h,48+g),_+=v.toString()+h.toString()+g.toString(),C-=3}if(C===2){var D=A.readBits(7);if(D>=100)throw new Error("Invalid numeric value above 99");var v=Math.floor(D/10),h=D%10;m.push(48+v,48+h),_+=v.toString()+h.toString()}else if(C===1){var D=A.readBits(4);if(D>=10)throw new Error("Invalid numeric value above 9");m.push(48+D),_+=D.toString()}return{bytes:m,text:_}}var l=["0","1","2","3","4","5","6","7","8","9","A","B","C","D","E","F","G","H","I","J","K","L","M","N","O","P","Q","R","S","T","U","V","W","X","Y","Z"," ","$","%","*","+","-",".","/",":"];function d(A,f){for(var m=[],_="",b=[9,11,13][f],C=A.readBits(b);C>=2;){var D=A.readBits(11),v=Math.floor(D/45),h=D%45;m.push(l[v].charCodeAt(0),l[h].charCodeAt(0)),_+=l[v]+l[h],C-=2}if(C===1){var v=A.readBits(6);m.push(l[v].charCodeAt(0)),_+=l[v]}return{bytes:m,text:_}}function u(A,f){for(var m=[],_="",b=[8,16,16][f],C=A.readBits(b),D=0;D<C;D++){var v=A.readBits(8);m.push(v)}try{_+=decodeURIComponent(m.map(function(h){return"%"+("0"+h.toString(16)).substr(-2)}).join(""))}catch{}return{bytes:m,text:_}}function p(A,f){for(var m=[],_="",b=[8,10,12][f],C=A.readBits(b),D=0;D<C;D++){var v=A.readBits(13),h=Math.floor(v/192)<<8|v%192;h<7936?h+=33088:h+=49472,m.push(h>>8,h&255),_+=String.fromCharCode(a.shiftJISTable[h])}return{bytes:m,text:_}}function E(A,f){for(var m,_,b,C,D=new r.BitStream(A),v=f<=9?0:f<=26?1:2,h={text:"",bytes:[],chunks:[],version:f};D.available()>=4;){var g=D.readBits(4);if(g===x.Terminator)return h;if(g===x.ECI)D.readBits(1)===0?h.chunks.push({type:o.ECI,assignmentNumber:D.readBits(7)}):D.readBits(1)===0?h.chunks.push({type:o.ECI,assignmentNumber:D.readBits(14)}):D.readBits(1)===0?h.chunks.push({type:o.ECI,assignmentNumber:D.readBits(21)}):h.chunks.push({type:o.ECI,assignmentNumber:-1});else if(g===x.Numeric){var B=c(D,v);h.text+=B.text,(m=h.bytes).push.apply(m,B.bytes),h.chunks.push({type:o.Numeric,text:B.text})}else if(g===x.Alphanumeric){var M=d(D,v);h.text+=M.text,(_=h.bytes).push.apply(_,M.bytes),h.chunks.push({type:o.Alphanumeric,text:M.text})}else if(g===x.Byte){var y=u(D,v);h.text+=y.text,(b=h.bytes).push.apply(b,y.bytes),h.chunks.push({type:o.Byte,bytes:y.bytes,text:y.text})}else if(g===x.Kanji){var w=p(D,v);h.text+=w.text,(C=h.bytes).push.apply(C,w.bytes),h.chunks.push({type:o.Kanji,bytes:w.bytes,text:w.text})}}if(D.available()===0||D.readBits(D.available())===0)return h}n.decode=E}),(function(t,n,s){Object.defineProperty(n,"__esModule",{value:!0});var r=(function(){function a(o){this.byteOffset=0,this.bitOffset=0,this.bytes=o}return a.prototype.readBits=function(o){if(o<1||o>32||o>this.available())throw new Error("Cannot read "+o.toString()+" bits");var x=0;if(this.bitOffset>0){var c=8-this.bitOffset,l=o<c?o:c,d=c-l,u=255>>8-l<<d;x=(this.bytes[this.byteOffset]&u)>>d,o-=l,this.bitOffset+=l,this.bitOffset===8&&(this.bitOffset=0,this.byteOffset++)}if(o>0){for(;o>=8;)x=x<<8|this.bytes[this.byteOffset]&255,this.byteOffset++,o-=8;if(o>0){var d=8-o,u=255>>d<<d;x=x<<o|(this.bytes[this.byteOffset]&u)>>d,this.bitOffset+=o}}return x},a.prototype.available=function(){return 8*(this.bytes.length-this.byteOffset)-this.bitOffset},a})();n.BitStream=r}),(function(t,n,s){Object.defineProperty(n,"__esModule",{value:!0}),n.shiftJISTable={32:32,33:33,34:34,35:35,36:36,37:37,38:38,39:39,40:40,41:41,42:42,43:43,44:44,45:45,46:46,47:47,48:48,49:49,50:50,51:51,52:52,53:53,54:54,55:55,56:56,57:57,58:58,59:59,60:60,61:61,62:62,63:63,64:64,65:65,66:66,67:67,68:68,69:69,70:70,71:71,72:72,73:73,74:74,75:75,76:76,77:77,78:78,79:79,80:80,81:81,82:82,83:83,84:84,85:85,86:86,87:87,88:88,89:89,90:90,91:91,92:165,93:93,94:94,95:95,96:96,97:97,98:98,99:99,100:100,101:101,102:102,103:103,104:104,105:105,106:106,107:107,108:108,109:109,110:110,111:111,112:112,113:113,114:114,115:115,116:116,117:117,118:118,119:119,120:120,121:121,122:122,123:123,124:124,125:125,126:8254,33088:12288,33089:12289,33090:12290,33091:65292,33092:65294,33093:12539,33094:65306,33095:65307,33096:65311,33097:65281,33098:12443,33099:12444,33100:180,33101:65344,33102:168,33103:65342,33104:65507,33105:65343,33106:12541,33107:12542,33108:12445,33109:12446,33110:12291,33111:20189,33112:12293,33113:12294,33114:12295,33115:12540,33116:8213,33117:8208,33118:65295,33119:92,33120:12316,33121:8214,33122:65372,33123:8230,33124:8229,33125:8216,33126:8217,33127:8220,33128:8221,33129:65288,33130:65289,33131:12308,33132:12309,33133:65339,33134:65341,33135:65371,33136:65373,33137:12296,33138:12297,33139:12298,33140:12299,33141:12300,33142:12301,33143:12302,33144:12303,33145:12304,33146:12305,33147:65291,33148:8722,33149:177,33150:215,33152:247,33153:65309,33154:8800,33155:65308,33156:65310,33157:8806,33158:8807,33159:8734,33160:8756,33161:9794,33162:9792,33163:176,33164:8242,33165:8243,33166:8451,33167:65509,33168:65284,33169:162,33170:163,33171:65285,33172:65283,33173:65286,33174:65290,33175:65312,33176:167,33177:9734,33178:9733,33179:9675,33180:9679,33181:9678,33182:9671,33183:9670,33184:9633,33185:9632,33186:9651,33187:9650,33188:9661,33189:9660,33190:8251,33191:12306,33192:8594,33193:8592,33194:8593,33195:8595,33196:12307,33208:8712,33209:8715,33210:8838,33211:8839,33212:8834,33213:8835,33214:8746,33215:8745,33224:8743,33225:8744,33226:172,33227:8658,33228:8660,33229:8704,33230:8707,33242:8736,33243:8869,33244:8978,33245:8706,33246:8711,33247:8801,33248:8786,33249:8810,33250:8811,33251:8730,33252:8765,33253:8733,33254:8757,33255:8747,33256:8748,33264:8491,33265:8240,33266:9839,33267:9837,33268:9834,33269:8224,33270:8225,33271:182,33276:9711,33359:65296,33360:65297,33361:65298,33362:65299,33363:65300,33364:65301,33365:65302,33366:65303,33367:65304,33368:65305,33376:65313,33377:65314,33378:65315,33379:65316,33380:65317,33381:65318,33382:65319,33383:65320,33384:65321,33385:65322,33386:65323,33387:65324,33388:65325,33389:65326,33390:65327,33391:65328,33392:65329,33393:65330,33394:65331,33395:65332,33396:65333,33397:65334,33398:65335,33399:65336,33400:65337,33401:65338,33409:65345,33410:65346,33411:65347,33412:65348,33413:65349,33414:65350,33415:65351,33416:65352,33417:65353,33418:65354,33419:65355,33420:65356,33421:65357,33422:65358,33423:65359,33424:65360,33425:65361,33426:65362,33427:65363,33428:65364,33429:65365,33430:65366,33431:65367,33432:65368,33433:65369,33434:65370,33439:12353,33440:12354,33441:12355,33442:12356,33443:12357,33444:12358,33445:12359,33446:12360,33447:12361,33448:12362,33449:12363,33450:12364,33451:12365,33452:12366,33453:12367,33454:12368,33455:12369,33456:12370,33457:12371,33458:12372,33459:12373,33460:12374,33461:12375,33462:12376,33463:12377,33464:12378,33465:12379,33466:12380,33467:12381,33468:12382,33469:12383,33470:12384,33471:12385,33472:12386,33473:12387,33474:12388,33475:12389,33476:12390,33477:12391,33478:12392,33479:12393,33480:12394,33481:12395,33482:12396,33483:12397,33484:12398,33485:12399,33486:12400,33487:12401,33488:12402,33489:12403,33490:12404,33491:12405,33492:12406,33493:12407,33494:12408,33495:12409,33496:12410,33497:12411,33498:12412,33499:12413,33500:12414,33501:12415,33502:12416,33503:12417,33504:12418,33505:12419,33506:12420,33507:12421,33508:12422,33509:12423,33510:12424,33511:12425,33512:12426,33513:12427,33514:12428,33515:12429,33516:12430,33517:12431,33518:12432,33519:12433,33520:12434,33521:12435,33600:12449,33601:12450,33602:12451,33603:12452,33604:12453,33605:12454,33606:12455,33607:12456,33608:12457,33609:12458,33610:12459,33611:12460,33612:12461,33613:12462,33614:12463,33615:12464,33616:12465,33617:12466,33618:12467,33619:12468,33620:12469,33621:12470,33622:12471,33623:12472,33624:12473,33625:12474,33626:12475,33627:12476,33628:12477,33629:12478,33630:12479,33631:12480,33632:12481,33633:12482,33634:12483,33635:12484,33636:12485,33637:12486,33638:12487,33639:12488,33640:12489,33641:12490,33642:12491,33643:12492,33644:12493,33645:12494,33646:12495,33647:12496,33648:12497,33649:12498,33650:12499,33651:12500,33652:12501,33653:12502,33654:12503,33655:12504,33656:12505,33657:12506,33658:12507,33659:12508,33660:12509,33661:12510,33662:12511,33664:12512,33665:12513,33666:12514,33667:12515,33668:12516,33669:12517,33670:12518,33671:12519,33672:12520,33673:12521,33674:12522,33675:12523,33676:12524,33677:12525,33678:12526,33679:12527,33680:12528,33681:12529,33682:12530,33683:12531,33684:12532,33685:12533,33686:12534,33695:913,33696:914,33697:915,33698:916,33699:917,33700:918,33701:919,33702:920,33703:921,33704:922,33705:923,33706:924,33707:925,33708:926,33709:927,33710:928,33711:929,33712:931,33713:932,33714:933,33715:934,33716:935,33717:936,33718:937,33727:945,33728:946,33729:947,33730:948,33731:949,33732:950,33733:951,33734:952,33735:953,33736:954,33737:955,33738:956,33739:957,33740:958,33741:959,33742:960,33743:961,33744:963,33745:964,33746:965,33747:966,33748:967,33749:968,33750:969,33856:1040,33857:1041,33858:1042,33859:1043,33860:1044,33861:1045,33862:1025,33863:1046,33864:1047,33865:1048,33866:1049,33867:1050,33868:1051,33869:1052,33870:1053,33871:1054,33872:1055,33873:1056,33874:1057,33875:1058,33876:1059,33877:1060,33878:1061,33879:1062,33880:1063,33881:1064,33882:1065,33883:1066,33884:1067,33885:1068,33886:1069,33887:1070,33888:1071,33904:1072,33905:1073,33906:1074,33907:1075,33908:1076,33909:1077,33910:1105,33911:1078,33912:1079,33913:1080,33914:1081,33915:1082,33916:1083,33917:1084,33918:1085,33920:1086,33921:1087,33922:1088,33923:1089,33924:1090,33925:1091,33926:1092,33927:1093,33928:1094,33929:1095,33930:1096,33931:1097,33932:1098,33933:1099,33934:1100,33935:1101,33936:1102,33937:1103,33951:9472,33952:9474,33953:9484,33954:9488,33955:9496,33956:9492,33957:9500,33958:9516,33959:9508,33960:9524,33961:9532,33962:9473,33963:9475,33964:9487,33965:9491,33966:9499,33967:9495,33968:9507,33969:9523,33970:9515,33971:9531,33972:9547,33973:9504,33974:9519,33975:9512,33976:9527,33977:9535,33978:9501,33979:9520,33980:9509,33981:9528,33982:9538,34975:20124,34976:21782,34977:23043,34978:38463,34979:21696,34980:24859,34981:25384,34982:23030,34983:36898,34984:33909,34985:33564,34986:31312,34987:24746,34988:25569,34989:28197,34990:26093,34991:33894,34992:33446,34993:39925,34994:26771,34995:22311,34996:26017,34997:25201,34998:23451,34999:22992,35e3:34427,35001:39156,35002:32098,35003:32190,35004:39822,35005:25110,35006:31903,35007:34999,35008:23433,35009:24245,35010:25353,35011:26263,35012:26696,35013:38343,35014:38797,35015:26447,35016:20197,35017:20234,35018:20301,35019:20381,35020:20553,35021:22258,35022:22839,35023:22996,35024:23041,35025:23561,35026:24799,35027:24847,35028:24944,35029:26131,35030:26885,35031:28858,35032:30031,35033:30064,35034:31227,35035:32173,35036:32239,35037:32963,35038:33806,35039:34915,35040:35586,35041:36949,35042:36986,35043:21307,35044:20117,35045:20133,35046:22495,35047:32946,35048:37057,35049:30959,35050:19968,35051:22769,35052:28322,35053:36920,35054:31282,35055:33576,35056:33419,35057:39983,35058:20801,35059:21360,35060:21693,35061:21729,35062:22240,35063:23035,35064:24341,35065:39154,35066:28139,35067:32996,35068:34093,35136:38498,35137:38512,35138:38560,35139:38907,35140:21515,35141:21491,35142:23431,35143:28879,35144:32701,35145:36802,35146:38632,35147:21359,35148:40284,35149:31418,35150:19985,35151:30867,35152:33276,35153:28198,35154:22040,35155:21764,35156:27421,35157:34074,35158:39995,35159:23013,35160:21417,35161:28006,35162:29916,35163:38287,35164:22082,35165:20113,35166:36939,35167:38642,35168:33615,35169:39180,35170:21473,35171:21942,35172:23344,35173:24433,35174:26144,35175:26355,35176:26628,35177:27704,35178:27891,35179:27945,35180:29787,35181:30408,35182:31310,35183:38964,35184:33521,35185:34907,35186:35424,35187:37613,35188:28082,35189:30123,35190:30410,35191:39365,35192:24742,35193:35585,35194:36234,35195:38322,35196:27022,35197:21421,35198:20870,35200:22290,35201:22576,35202:22852,35203:23476,35204:24310,35205:24616,35206:25513,35207:25588,35208:27839,35209:28436,35210:28814,35211:28948,35212:29017,35213:29141,35214:29503,35215:32257,35216:33398,35217:33489,35218:34199,35219:36960,35220:37467,35221:40219,35222:22633,35223:26044,35224:27738,35225:29989,35226:20985,35227:22830,35228:22885,35229:24448,35230:24540,35231:25276,35232:26106,35233:27178,35234:27431,35235:27572,35236:29579,35237:32705,35238:35158,35239:40236,35240:40206,35241:40644,35242:23713,35243:27798,35244:33659,35245:20740,35246:23627,35247:25014,35248:33222,35249:26742,35250:29281,35251:20057,35252:20474,35253:21368,35254:24681,35255:28201,35256:31311,35257:38899,35258:19979,35259:21270,35260:20206,35261:20309,35262:20285,35263:20385,35264:20339,35265:21152,35266:21487,35267:22025,35268:22799,35269:23233,35270:23478,35271:23521,35272:31185,35273:26247,35274:26524,35275:26550,35276:27468,35277:27827,35278:28779,35279:29634,35280:31117,35281:31166,35282:31292,35283:31623,35284:33457,35285:33499,35286:33540,35287:33655,35288:33775,35289:33747,35290:34662,35291:35506,35292:22057,35293:36008,35294:36838,35295:36942,35296:38686,35297:34442,35298:20420,35299:23784,35300:25105,35301:29273,35302:30011,35303:33253,35304:33469,35305:34558,35306:36032,35307:38597,35308:39187,35309:39381,35310:20171,35311:20250,35312:35299,35313:22238,35314:22602,35315:22730,35316:24315,35317:24555,35318:24618,35319:24724,35320:24674,35321:25040,35322:25106,35323:25296,35324:25913,35392:39745,35393:26214,35394:26800,35395:28023,35396:28784,35397:30028,35398:30342,35399:32117,35400:33445,35401:34809,35402:38283,35403:38542,35404:35997,35405:20977,35406:21182,35407:22806,35408:21683,35409:23475,35410:23830,35411:24936,35412:27010,35413:28079,35414:30861,35415:33995,35416:34903,35417:35442,35418:37799,35419:39608,35420:28012,35421:39336,35422:34521,35423:22435,35424:26623,35425:34510,35426:37390,35427:21123,35428:22151,35429:21508,35430:24275,35431:25313,35432:25785,35433:26684,35434:26680,35435:27579,35436:29554,35437:30906,35438:31339,35439:35226,35440:35282,35441:36203,35442:36611,35443:37101,35444:38307,35445:38548,35446:38761,35447:23398,35448:23731,35449:27005,35450:38989,35451:38990,35452:25499,35453:31520,35454:27179,35456:27263,35457:26806,35458:39949,35459:28511,35460:21106,35461:21917,35462:24688,35463:25324,35464:27963,35465:28167,35466:28369,35467:33883,35468:35088,35469:36676,35470:19988,35471:39993,35472:21494,35473:26907,35474:27194,35475:38788,35476:26666,35477:20828,35478:31427,35479:33970,35480:37340,35481:37772,35482:22107,35483:40232,35484:26658,35485:33541,35486:33841,35487:31909,35488:21e3,35489:33477,35490:29926,35491:20094,35492:20355,35493:20896,35494:23506,35495:21002,35496:21208,35497:21223,35498:24059,35499:21914,35500:22570,35501:23014,35502:23436,35503:23448,35504:23515,35505:24178,35506:24185,35507:24739,35508:24863,35509:24931,35510:25022,35511:25563,35512:25954,35513:26577,35514:26707,35515:26874,35516:27454,35517:27475,35518:27735,35519:28450,35520:28567,35521:28485,35522:29872,35523:29976,35524:30435,35525:30475,35526:31487,35527:31649,35528:31777,35529:32233,35530:32566,35531:32752,35532:32925,35533:33382,35534:33694,35535:35251,35536:35532,35537:36011,35538:36996,35539:37969,35540:38291,35541:38289,35542:38306,35543:38501,35544:38867,35545:39208,35546:33304,35547:20024,35548:21547,35549:23736,35550:24012,35551:29609,35552:30284,35553:30524,35554:23721,35555:32747,35556:36107,35557:38593,35558:38929,35559:38996,35560:39e3,35561:20225,35562:20238,35563:21361,35564:21916,35565:22120,35566:22522,35567:22855,35568:23305,35569:23492,35570:23696,35571:24076,35572:24190,35573:24524,35574:25582,35575:26426,35576:26071,35577:26082,35578:26399,35579:26827,35580:26820,35648:27231,35649:24112,35650:27589,35651:27671,35652:27773,35653:30079,35654:31048,35655:23395,35656:31232,35657:32e3,35658:24509,35659:35215,35660:35352,35661:36020,35662:36215,35663:36556,35664:36637,35665:39138,35666:39438,35667:39740,35668:20096,35669:20605,35670:20736,35671:22931,35672:23452,35673:25135,35674:25216,35675:25836,35676:27450,35677:29344,35678:30097,35679:31047,35680:32681,35681:34811,35682:35516,35683:35696,35684:25516,35685:33738,35686:38816,35687:21513,35688:21507,35689:21931,35690:26708,35691:27224,35692:35440,35693:30759,35694:26485,35695:40653,35696:21364,35697:23458,35698:33050,35699:34384,35700:36870,35701:19992,35702:20037,35703:20167,35704:20241,35705:21450,35706:21560,35707:23470,35708:24339,35709:24613,35710:25937,35712:26429,35713:27714,35714:27762,35715:27875,35716:28792,35717:29699,35718:31350,35719:31406,35720:31496,35721:32026,35722:31998,35723:32102,35724:26087,35725:29275,35726:21435,35727:23621,35728:24040,35729:25298,35730:25312,35731:25369,35732:28192,35733:34394,35734:35377,35735:36317,35736:37624,35737:28417,35738:31142,35739:39770,35740:20136,35741:20139,35742:20140,35743:20379,35744:20384,35745:20689,35746:20807,35747:31478,35748:20849,35749:20982,35750:21332,35751:21281,35752:21375,35753:21483,35754:21932,35755:22659,35756:23777,35757:24375,35758:24394,35759:24623,35760:24656,35761:24685,35762:25375,35763:25945,35764:27211,35765:27841,35766:29378,35767:29421,35768:30703,35769:33016,35770:33029,35771:33288,35772:34126,35773:37111,35774:37857,35775:38911,35776:39255,35777:39514,35778:20208,35779:20957,35780:23597,35781:26241,35782:26989,35783:23616,35784:26354,35785:26997,35786:29577,35787:26704,35788:31873,35789:20677,35790:21220,35791:22343,35792:24062,35793:37670,35794:26020,35795:27427,35796:27453,35797:29748,35798:31105,35799:31165,35800:31563,35801:32202,35802:33465,35803:33740,35804:34943,35805:35167,35806:35641,35807:36817,35808:37329,35809:21535,35810:37504,35811:20061,35812:20534,35813:21477,35814:21306,35815:29399,35816:29590,35817:30697,35818:33510,35819:36527,35820:39366,35821:39368,35822:39378,35823:20855,35824:24858,35825:34398,35826:21936,35827:31354,35828:20598,35829:23507,35830:36935,35831:38533,35832:20018,35833:27355,35834:37351,35835:23633,35836:23624,35904:25496,35905:31391,35906:27795,35907:38772,35908:36705,35909:31402,35910:29066,35911:38536,35912:31874,35913:26647,35914:32368,35915:26705,35916:37740,35917:21234,35918:21531,35919:34219,35920:35347,35921:32676,35922:36557,35923:37089,35924:21350,35925:34952,35926:31041,35927:20418,35928:20670,35929:21009,35930:20804,35931:21843,35932:22317,35933:29674,35934:22411,35935:22865,35936:24418,35937:24452,35938:24693,35939:24950,35940:24935,35941:25001,35942:25522,35943:25658,35944:25964,35945:26223,35946:26690,35947:28179,35948:30054,35949:31293,35950:31995,35951:32076,35952:32153,35953:32331,35954:32619,35955:33550,35956:33610,35957:34509,35958:35336,35959:35427,35960:35686,35961:36605,35962:38938,35963:40335,35964:33464,35965:36814,35966:39912,35968:21127,35969:25119,35970:25731,35971:28608,35972:38553,35973:26689,35974:20625,35975:27424,35976:27770,35977:28500,35978:31348,35979:32080,35980:34880,35981:35363,35982:26376,35983:20214,35984:20537,35985:20518,35986:20581,35987:20860,35988:21048,35989:21091,35990:21927,35991:22287,35992:22533,35993:23244,35994:24314,35995:25010,35996:25080,35997:25331,35998:25458,35999:26908,36e3:27177,36001:29309,36002:29356,36003:29486,36004:30740,36005:30831,36006:32121,36007:30476,36008:32937,36009:35211,36010:35609,36011:36066,36012:36562,36013:36963,36014:37749,36015:38522,36016:38997,36017:39443,36018:40568,36019:20803,36020:21407,36021:21427,36022:24187,36023:24358,36024:28187,36025:28304,36026:29572,36027:29694,36028:32067,36029:33335,36030:35328,36031:35578,36032:38480,36033:20046,36034:20491,36035:21476,36036:21628,36037:22266,36038:22993,36039:23396,36040:24049,36041:24235,36042:24359,36043:25144,36044:25925,36045:26543,36046:28246,36047:29392,36048:31946,36049:34996,36050:32929,36051:32993,36052:33776,36053:34382,36054:35463,36055:36328,36056:37431,36057:38599,36058:39015,36059:40723,36060:20116,36061:20114,36062:20237,36063:21320,36064:21577,36065:21566,36066:23087,36067:24460,36068:24481,36069:24735,36070:26791,36071:27278,36072:29786,36073:30849,36074:35486,36075:35492,36076:35703,36077:37264,36078:20062,36079:39881,36080:20132,36081:20348,36082:20399,36083:20505,36084:20502,36085:20809,36086:20844,36087:21151,36088:21177,36089:21246,36090:21402,36091:21475,36092:21521,36160:21518,36161:21897,36162:22353,36163:22434,36164:22909,36165:23380,36166:23389,36167:23439,36168:24037,36169:24039,36170:24055,36171:24184,36172:24195,36173:24218,36174:24247,36175:24344,36176:24658,36177:24908,36178:25239,36179:25304,36180:25511,36181:25915,36182:26114,36183:26179,36184:26356,36185:26477,36186:26657,36187:26775,36188:27083,36189:27743,36190:27946,36191:28009,36192:28207,36193:28317,36194:30002,36195:30343,36196:30828,36197:31295,36198:31968,36199:32005,36200:32024,36201:32094,36202:32177,36203:32789,36204:32771,36205:32943,36206:32945,36207:33108,36208:33167,36209:33322,36210:33618,36211:34892,36212:34913,36213:35611,36214:36002,36215:36092,36216:37066,36217:37237,36218:37489,36219:30783,36220:37628,36221:38308,36222:38477,36224:38917,36225:39321,36226:39640,36227:40251,36228:21083,36229:21163,36230:21495,36231:21512,36232:22741,36233:25335,36234:28640,36235:35946,36236:36703,36237:40633,36238:20811,36239:21051,36240:21578,36241:22269,36242:31296,36243:37239,36244:40288,36245:40658,36246:29508,36247:28425,36248:33136,36249:29969,36250:24573,36251:24794,36252:39592,36253:29403,36254:36796,36255:27492,36256:38915,36257:20170,36258:22256,36259:22372,36260:22718,36261:23130,36262:24680,36263:25031,36264:26127,36265:26118,36266:26681,36267:26801,36268:28151,36269:30165,36270:32058,36271:33390,36272:39746,36273:20123,36274:20304,36275:21449,36276:21766,36277:23919,36278:24038,36279:24046,36280:26619,36281:27801,36282:29811,36283:30722,36284:35408,36285:37782,36286:35039,36287:22352,36288:24231,36289:25387,36290:20661,36291:20652,36292:20877,36293:26368,36294:21705,36295:22622,36296:22971,36297:23472,36298:24425,36299:25165,36300:25505,36301:26685,36302:27507,36303:28168,36304:28797,36305:37319,36306:29312,36307:30741,36308:30758,36309:31085,36310:25998,36311:32048,36312:33756,36313:35009,36314:36617,36315:38555,36316:21092,36317:22312,36318:26448,36319:32618,36320:36001,36321:20916,36322:22338,36323:38442,36324:22586,36325:27018,36326:32948,36327:21682,36328:23822,36329:22524,36330:30869,36331:40442,36332:20316,36333:21066,36334:21643,36335:25662,36336:26152,36337:26388,36338:26613,36339:31364,36340:31574,36341:32034,36342:37679,36343:26716,36344:39853,36345:31545,36346:21273,36347:20874,36348:21047,36416:23519,36417:25334,36418:25774,36419:25830,36420:26413,36421:27578,36422:34217,36423:38609,36424:30352,36425:39894,36426:25420,36427:37638,36428:39851,36429:30399,36430:26194,36431:19977,36432:20632,36433:21442,36434:23665,36435:24808,36436:25746,36437:25955,36438:26719,36439:29158,36440:29642,36441:29987,36442:31639,36443:32386,36444:34453,36445:35715,36446:36059,36447:37240,36448:39184,36449:26028,36450:26283,36451:27531,36452:20181,36453:20180,36454:20282,36455:20351,36456:21050,36457:21496,36458:21490,36459:21987,36460:22235,36461:22763,36462:22987,36463:22985,36464:23039,36465:23376,36466:23629,36467:24066,36468:24107,36469:24535,36470:24605,36471:25351,36472:25903,36473:23388,36474:26031,36475:26045,36476:26088,36477:26525,36478:27490,36480:27515,36481:27663,36482:29509,36483:31049,36484:31169,36485:31992,36486:32025,36487:32043,36488:32930,36489:33026,36490:33267,36491:35222,36492:35422,36493:35433,36494:35430,36495:35468,36496:35566,36497:36039,36498:36060,36499:38604,36500:39164,36501:27503,36502:20107,36503:20284,36504:20365,36505:20816,36506:23383,36507:23546,36508:24904,36509:25345,36510:26178,36511:27425,36512:28363,36513:27835,36514:29246,36515:29885,36516:30164,36517:30913,36518:31034,36519:32780,36520:32819,36521:33258,36522:33940,36523:36766,36524:27728,36525:40575,36526:24335,36527:35672,36528:40235,36529:31482,36530:36600,36531:23437,36532:38635,36533:19971,36534:21489,36535:22519,36536:22833,36537:23241,36538:23460,36539:24713,36540:28287,36541:28422,36542:30142,36543:36074,36544:23455,36545:34048,36546:31712,36547:20594,36548:26612,36549:33437,36550:23649,36551:34122,36552:32286,36553:33294,36554:20889,36555:23556,36556:25448,36557:36198,36558:26012,36559:29038,36560:31038,36561:32023,36562:32773,36563:35613,36564:36554,36565:36974,36566:34503,36567:37034,36568:20511,36569:21242,36570:23610,36571:26451,36572:28796,36573:29237,36574:37196,36575:37320,36576:37675,36577:33509,36578:23490,36579:24369,36580:24825,36581:20027,36582:21462,36583:23432,36584:25163,36585:26417,36586:27530,36587:29417,36588:29664,36589:31278,36590:33131,36591:36259,36592:37202,36593:39318,36594:20754,36595:21463,36596:21610,36597:23551,36598:25480,36599:27193,36600:32172,36601:38656,36602:22234,36603:21454,36604:21608,36672:23447,36673:23601,36674:24030,36675:20462,36676:24833,36677:25342,36678:27954,36679:31168,36680:31179,36681:32066,36682:32333,36683:32722,36684:33261,36685:33311,36686:33936,36687:34886,36688:35186,36689:35728,36690:36468,36691:36655,36692:36913,36693:37195,36694:37228,36695:38598,36696:37276,36697:20160,36698:20303,36699:20805,36700:21313,36701:24467,36702:25102,36703:26580,36704:27713,36705:28171,36706:29539,36707:32294,36708:37325,36709:37507,36710:21460,36711:22809,36712:23487,36713:28113,36714:31069,36715:32302,36716:31899,36717:22654,36718:29087,36719:20986,36720:34899,36721:36848,36722:20426,36723:23803,36724:26149,36725:30636,36726:31459,36727:33308,36728:39423,36729:20934,36730:24490,36731:26092,36732:26991,36733:27529,36734:28147,36736:28310,36737:28516,36738:30462,36739:32020,36740:24033,36741:36981,36742:37255,36743:38918,36744:20966,36745:21021,36746:25152,36747:26257,36748:26329,36749:28186,36750:24246,36751:32210,36752:32626,36753:26360,36754:34223,36755:34295,36756:35576,36757:21161,36758:21465,36759:22899,36760:24207,36761:24464,36762:24661,36763:37604,36764:38500,36765:20663,36766:20767,36767:21213,36768:21280,36769:21319,36770:21484,36771:21736,36772:21830,36773:21809,36774:22039,36775:22888,36776:22974,36777:23100,36778:23477,36779:23558,36780:23567,36781:23569,36782:23578,36783:24196,36784:24202,36785:24288,36786:24432,36787:25215,36788:25220,36789:25307,36790:25484,36791:25463,36792:26119,36793:26124,36794:26157,36795:26230,36796:26494,36797:26786,36798:27167,36799:27189,36800:27836,36801:28040,36802:28169,36803:28248,36804:28988,36805:28966,36806:29031,36807:30151,36808:30465,36809:30813,36810:30977,36811:31077,36812:31216,36813:31456,36814:31505,36815:31911,36816:32057,36817:32918,36818:33750,36819:33931,36820:34121,36821:34909,36822:35059,36823:35359,36824:35388,36825:35412,36826:35443,36827:35937,36828:36062,36829:37284,36830:37478,36831:37758,36832:37912,36833:38556,36834:38808,36835:19978,36836:19976,36837:19998,36838:20055,36839:20887,36840:21104,36841:22478,36842:22580,36843:22732,36844:23330,36845:24120,36846:24773,36847:25854,36848:26465,36849:26454,36850:27972,36851:29366,36852:30067,36853:31331,36854:33976,36855:35698,36856:37304,36857:37664,36858:22065,36859:22516,36860:39166,36928:25325,36929:26893,36930:27542,36931:29165,36932:32340,36933:32887,36934:33394,36935:35302,36936:39135,36937:34645,36938:36785,36939:23611,36940:20280,36941:20449,36942:20405,36943:21767,36944:23072,36945:23517,36946:23529,36947:24515,36948:24910,36949:25391,36950:26032,36951:26187,36952:26862,36953:27035,36954:28024,36955:28145,36956:30003,36957:30137,36958:30495,36959:31070,36960:31206,36961:32051,36962:33251,36963:33455,36964:34218,36965:35242,36966:35386,36967:36523,36968:36763,36969:36914,36970:37341,36971:38663,36972:20154,36973:20161,36974:20995,36975:22645,36976:22764,36977:23563,36978:29978,36979:23613,36980:33102,36981:35338,36982:36805,36983:38499,36984:38765,36985:31525,36986:35535,36987:38920,36988:37218,36989:22259,36990:21416,36992:36887,36993:21561,36994:22402,36995:24101,36996:25512,36997:27700,36998:28810,36999:30561,37e3:31883,37001:32736,37002:34928,37003:36930,37004:37204,37005:37648,37006:37656,37007:38543,37008:29790,37009:39620,37010:23815,37011:23913,37012:25968,37013:26530,37014:36264,37015:38619,37016:25454,37017:26441,37018:26905,37019:33733,37020:38935,37021:38592,37022:35070,37023:28548,37024:25722,37025:23544,37026:19990,37027:28716,37028:30045,37029:26159,37030:20932,37031:21046,37032:21218,37033:22995,37034:24449,37035:24615,37036:25104,37037:25919,37038:25972,37039:26143,37040:26228,37041:26866,37042:26646,37043:27491,37044:28165,37045:29298,37046:29983,37047:30427,37048:31934,37049:32854,37050:22768,37051:35069,37052:35199,37053:35488,37054:35475,37055:35531,37056:36893,37057:37266,37058:38738,37059:38745,37060:25993,37061:31246,37062:33030,37063:38587,37064:24109,37065:24796,37066:25114,37067:26021,37068:26132,37069:26512,37070:30707,37071:31309,37072:31821,37073:32318,37074:33034,37075:36012,37076:36196,37077:36321,37078:36447,37079:30889,37080:20999,37081:25305,37082:25509,37083:25666,37084:25240,37085:35373,37086:31363,37087:31680,37088:35500,37089:38634,37090:32118,37091:33292,37092:34633,37093:20185,37094:20808,37095:21315,37096:21344,37097:23459,37098:23554,37099:23574,37100:24029,37101:25126,37102:25159,37103:25776,37104:26643,37105:26676,37106:27849,37107:27973,37108:27927,37109:26579,37110:28508,37111:29006,37112:29053,37113:26059,37114:31359,37115:31661,37116:32218,37184:32330,37185:32680,37186:33146,37187:33307,37188:33337,37189:34214,37190:35438,37191:36046,37192:36341,37193:36984,37194:36983,37195:37549,37196:37521,37197:38275,37198:39854,37199:21069,37200:21892,37201:28472,37202:28982,37203:20840,37204:31109,37205:32341,37206:33203,37207:31950,37208:22092,37209:22609,37210:23720,37211:25514,37212:26366,37213:26365,37214:26970,37215:29401,37216:30095,37217:30094,37218:30990,37219:31062,37220:31199,37221:31895,37222:32032,37223:32068,37224:34311,37225:35380,37226:38459,37227:36961,37228:40736,37229:20711,37230:21109,37231:21452,37232:21474,37233:20489,37234:21930,37235:22766,37236:22863,37237:29245,37238:23435,37239:23652,37240:21277,37241:24803,37242:24819,37243:25436,37244:25475,37245:25407,37246:25531,37248:25805,37249:26089,37250:26361,37251:24035,37252:27085,37253:27133,37254:28437,37255:29157,37256:20105,37257:30185,37258:30456,37259:31379,37260:31967,37261:32207,37262:32156,37263:32865,37264:33609,37265:33624,37266:33900,37267:33980,37268:34299,37269:35013,37270:36208,37271:36865,37272:36973,37273:37783,37274:38684,37275:39442,37276:20687,37277:22679,37278:24974,37279:33235,37280:34101,37281:36104,37282:36896,37283:20419,37284:20596,37285:21063,37286:21363,37287:24687,37288:25417,37289:26463,37290:28204,37291:36275,37292:36895,37293:20439,37294:23646,37295:36042,37296:26063,37297:32154,37298:21330,37299:34966,37300:20854,37301:25539,37302:23384,37303:23403,37304:23562,37305:25613,37306:26449,37307:36956,37308:20182,37309:22810,37310:22826,37311:27760,37312:35409,37313:21822,37314:22549,37315:22949,37316:24816,37317:25171,37318:26561,37319:33333,37320:26965,37321:38464,37322:39364,37323:39464,37324:20307,37325:22534,37326:23550,37327:32784,37328:23729,37329:24111,37330:24453,37331:24608,37332:24907,37333:25140,37334:26367,37335:27888,37336:28382,37337:32974,37338:33151,37339:33492,37340:34955,37341:36024,37342:36864,37343:36910,37344:38538,37345:40667,37346:39899,37347:20195,37348:21488,37349:22823,37350:31532,37351:37261,37352:38988,37353:40441,37354:28381,37355:28711,37356:21331,37357:21828,37358:23429,37359:25176,37360:25246,37361:25299,37362:27810,37363:28655,37364:29730,37365:35351,37366:37944,37367:28609,37368:35582,37369:33592,37370:20967,37371:34552,37372:21482,37440:21481,37441:20294,37442:36948,37443:36784,37444:22890,37445:33073,37446:24061,37447:31466,37448:36799,37449:26842,37450:35895,37451:29432,37452:40008,37453:27197,37454:35504,37455:20025,37456:21336,37457:22022,37458:22374,37459:25285,37460:25506,37461:26086,37462:27470,37463:28129,37464:28251,37465:28845,37466:30701,37467:31471,37468:31658,37469:32187,37470:32829,37471:32966,37472:34507,37473:35477,37474:37723,37475:22243,37476:22727,37477:24382,37478:26029,37479:26262,37480:27264,37481:27573,37482:30007,37483:35527,37484:20516,37485:30693,37486:22320,37487:24347,37488:24677,37489:26234,37490:27744,37491:30196,37492:31258,37493:32622,37494:33268,37495:34584,37496:36933,37497:39347,37498:31689,37499:30044,37500:31481,37501:31569,37502:33988,37504:36880,37505:31209,37506:31378,37507:33590,37508:23265,37509:30528,37510:20013,37511:20210,37512:23449,37513:24544,37514:25277,37515:26172,37516:26609,37517:27880,37518:34411,37519:34935,37520:35387,37521:37198,37522:37619,37523:39376,37524:27159,37525:28710,37526:29482,37527:33511,37528:33879,37529:36015,37530:19969,37531:20806,37532:20939,37533:21899,37534:23541,37535:24086,37536:24115,37537:24193,37538:24340,37539:24373,37540:24427,37541:24500,37542:25074,37543:25361,37544:26274,37545:26397,37546:28526,37547:29266,37548:30010,37549:30522,37550:32884,37551:33081,37552:33144,37553:34678,37554:35519,37555:35548,37556:36229,37557:36339,37558:37530,37559:38263,37560:38914,37561:40165,37562:21189,37563:25431,37564:30452,37565:26389,37566:27784,37567:29645,37568:36035,37569:37806,37570:38515,37571:27941,37572:22684,37573:26894,37574:27084,37575:36861,37576:37786,37577:30171,37578:36890,37579:22618,37580:26626,37581:25524,37582:27131,37583:20291,37584:28460,37585:26584,37586:36795,37587:34086,37588:32180,37589:37716,37590:26943,37591:28528,37592:22378,37593:22775,37594:23340,37595:32044,37596:29226,37597:21514,37598:37347,37599:40372,37600:20141,37601:20302,37602:20572,37603:20597,37604:21059,37605:35998,37606:21576,37607:22564,37608:23450,37609:24093,37610:24213,37611:24237,37612:24311,37613:24351,37614:24716,37615:25269,37616:25402,37617:25552,37618:26799,37619:27712,37620:30855,37621:31118,37622:31243,37623:32224,37624:33351,37625:35330,37626:35558,37627:36420,37628:36883,37696:37048,37697:37165,37698:37336,37699:40718,37700:27877,37701:25688,37702:25826,37703:25973,37704:28404,37705:30340,37706:31515,37707:36969,37708:37841,37709:28346,37710:21746,37711:24505,37712:25764,37713:36685,37714:36845,37715:37444,37716:20856,37717:22635,37718:22825,37719:23637,37720:24215,37721:28155,37722:32399,37723:29980,37724:36028,37725:36578,37726:39003,37727:28857,37728:20253,37729:27583,37730:28593,37731:3e4,37732:38651,37733:20814,37734:21520,37735:22581,37736:22615,37737:22956,37738:23648,37739:24466,37740:26007,37741:26460,37742:28193,37743:30331,37744:33759,37745:36077,37746:36884,37747:37117,37748:37709,37749:30757,37750:30778,37751:21162,37752:24230,37753:22303,37754:22900,37755:24594,37756:20498,37757:20826,37758:20908,37760:20941,37761:20992,37762:21776,37763:22612,37764:22616,37765:22871,37766:23445,37767:23798,37768:23947,37769:24764,37770:25237,37771:25645,37772:26481,37773:26691,37774:26812,37775:26847,37776:30423,37777:28120,37778:28271,37779:28059,37780:28783,37781:29128,37782:24403,37783:30168,37784:31095,37785:31561,37786:31572,37787:31570,37788:31958,37789:32113,37790:21040,37791:33891,37792:34153,37793:34276,37794:35342,37795:35588,37796:35910,37797:36367,37798:36867,37799:36879,37800:37913,37801:38518,37802:38957,37803:39472,37804:38360,37805:20685,37806:21205,37807:21516,37808:22530,37809:23566,37810:24999,37811:25758,37812:27934,37813:30643,37814:31461,37815:33012,37816:33796,37817:36947,37818:37509,37819:23776,37820:40199,37821:21311,37822:24471,37823:24499,37824:28060,37825:29305,37826:30563,37827:31167,37828:31716,37829:27602,37830:29420,37831:35501,37832:26627,37833:27233,37834:20984,37835:31361,37836:26932,37837:23626,37838:40182,37839:33515,37840:23493,37841:37193,37842:28702,37843:22136,37844:23663,37845:24775,37846:25958,37847:27788,37848:35930,37849:36929,37850:38931,37851:21585,37852:26311,37853:37389,37854:22856,37855:37027,37856:20869,37857:20045,37858:20970,37859:34201,37860:35598,37861:28760,37862:25466,37863:37707,37864:26978,37865:39348,37866:32260,37867:30071,37868:21335,37869:26976,37870:36575,37871:38627,37872:27741,37873:20108,37874:23612,37875:24336,37876:36841,37877:21250,37878:36049,37879:32905,37880:34425,37881:24319,37882:26085,37883:20083,37884:20837,37952:22914,37953:23615,37954:38894,37955:20219,37956:22922,37957:24525,37958:35469,37959:28641,37960:31152,37961:31074,37962:23527,37963:33905,37964:29483,37965:29105,37966:24180,37967:24565,37968:25467,37969:25754,37970:29123,37971:31896,37972:20035,37973:24316,37974:20043,37975:22492,37976:22178,37977:24745,37978:28611,37979:32013,37980:33021,37981:33075,37982:33215,37983:36786,37984:35223,37985:34468,37986:24052,37987:25226,37988:25773,37989:35207,37990:26487,37991:27874,37992:27966,37993:29750,37994:30772,37995:23110,37996:32629,37997:33453,37998:39340,37999:20467,38e3:24259,38001:25309,38002:25490,38003:25943,38004:26479,38005:30403,38006:29260,38007:32972,38008:32954,38009:36649,38010:37197,38011:20493,38012:22521,38013:23186,38014:26757,38016:26995,38017:29028,38018:29437,38019:36023,38020:22770,38021:36064,38022:38506,38023:36889,38024:34687,38025:31204,38026:30695,38027:33833,38028:20271,38029:21093,38030:21338,38031:25293,38032:26575,38033:27850,38034:30333,38035:31636,38036:31893,38037:33334,38038:34180,38039:36843,38040:26333,38041:28448,38042:29190,38043:32283,38044:33707,38045:39361,38046:40614,38047:20989,38048:31665,38049:30834,38050:31672,38051:32903,38052:31560,38053:27368,38054:24161,38055:32908,38056:30033,38057:30048,38058:20843,38059:37474,38060:28300,38061:30330,38062:37271,38063:39658,38064:20240,38065:32624,38066:25244,38067:31567,38068:38309,38069:40169,38070:22138,38071:22617,38072:34532,38073:38588,38074:20276,38075:21028,38076:21322,38077:21453,38078:21467,38079:24070,38080:25644,38081:26001,38082:26495,38083:27710,38084:27726,38085:29256,38086:29359,38087:29677,38088:30036,38089:32321,38090:33324,38091:34281,38092:36009,38093:31684,38094:37318,38095:29033,38096:38930,38097:39151,38098:25405,38099:26217,38100:30058,38101:30436,38102:30928,38103:34115,38104:34542,38105:21290,38106:21329,38107:21542,38108:22915,38109:24199,38110:24444,38111:24754,38112:25161,38113:25209,38114:25259,38115:26e3,38116:27604,38117:27852,38118:30130,38119:30382,38120:30865,38121:31192,38122:32203,38123:32631,38124:32933,38125:34987,38126:35513,38127:36027,38128:36991,38129:38750,38130:39131,38131:27147,38132:31800,38133:20633,38134:23614,38135:24494,38136:26503,38137:27608,38138:29749,38139:30473,38140:32654,38208:40763,38209:26570,38210:31255,38211:21305,38212:30091,38213:39661,38214:24422,38215:33181,38216:33777,38217:32920,38218:24380,38219:24517,38220:30050,38221:31558,38222:36924,38223:26727,38224:23019,38225:23195,38226:32016,38227:30334,38228:35628,38229:20469,38230:24426,38231:27161,38232:27703,38233:28418,38234:29922,38235:31080,38236:34920,38237:35413,38238:35961,38239:24287,38240:25551,38241:30149,38242:31186,38243:33495,38244:37672,38245:37618,38246:33948,38247:34541,38248:39981,38249:21697,38250:24428,38251:25996,38252:27996,38253:28693,38254:36007,38255:36051,38256:38971,38257:25935,38258:29942,38259:19981,38260:20184,38261:22496,38262:22827,38263:23142,38264:23500,38265:20904,38266:24067,38267:24220,38268:24598,38269:25206,38270:25975,38272:26023,38273:26222,38274:28014,38275:29238,38276:31526,38277:33104,38278:33178,38279:33433,38280:35676,38281:36e3,38282:36070,38283:36212,38284:38428,38285:38468,38286:20398,38287:25771,38288:27494,38289:33310,38290:33889,38291:34154,38292:37096,38293:23553,38294:26963,38295:39080,38296:33914,38297:34135,38298:20239,38299:21103,38300:24489,38301:24133,38302:26381,38303:31119,38304:33145,38305:35079,38306:35206,38307:28149,38308:24343,38309:25173,38310:27832,38311:20175,38312:29289,38313:39826,38314:20998,38315:21563,38316:22132,38317:22707,38318:24996,38319:25198,38320:28954,38321:22894,38322:31881,38323:31966,38324:32027,38325:38640,38326:25991,38327:32862,38328:19993,38329:20341,38330:20853,38331:22592,38332:24163,38333:24179,38334:24330,38335:26564,38336:20006,38337:34109,38338:38281,38339:38491,38340:31859,38341:38913,38342:20731,38343:22721,38344:30294,38345:30887,38346:21029,38347:30629,38348:34065,38349:31622,38350:20559,38351:22793,38352:29255,38353:31687,38354:32232,38355:36794,38356:36820,38357:36941,38358:20415,38359:21193,38360:23081,38361:24321,38362:38829,38363:20445,38364:33303,38365:37610,38366:22275,38367:25429,38368:27497,38369:29995,38370:35036,38371:36628,38372:31298,38373:21215,38374:22675,38375:24917,38376:25098,38377:26286,38378:27597,38379:31807,38380:33769,38381:20515,38382:20472,38383:21253,38384:21574,38385:22577,38386:22857,38387:23453,38388:23792,38389:23791,38390:23849,38391:24214,38392:25265,38393:25447,38394:25918,38395:26041,38396:26379,38464:27861,38465:27873,38466:28921,38467:30770,38468:32299,38469:32990,38470:33459,38471:33804,38472:34028,38473:34562,38474:35090,38475:35370,38476:35914,38477:37030,38478:37586,38479:39165,38480:40179,38481:40300,38482:20047,38483:20129,38484:20621,38485:21078,38486:22346,38487:22952,38488:24125,38489:24536,38490:24537,38491:25151,38492:26292,38493:26395,38494:26576,38495:26834,38496:20882,38497:32033,38498:32938,38499:33192,38500:35584,38501:35980,38502:36031,38503:37502,38504:38450,38505:21536,38506:38956,38507:21271,38508:20693,38509:21340,38510:22696,38511:25778,38512:26420,38513:29287,38514:30566,38515:31302,38516:37350,38517:21187,38518:27809,38519:27526,38520:22528,38521:24140,38522:22868,38523:26412,38524:32763,38525:20961,38526:30406,38528:25705,38529:30952,38530:39764,38531:40635,38532:22475,38533:22969,38534:26151,38535:26522,38536:27598,38537:21737,38538:27097,38539:24149,38540:33180,38541:26517,38542:39850,38543:26622,38544:40018,38545:26717,38546:20134,38547:20451,38548:21448,38549:25273,38550:26411,38551:27819,38552:36804,38553:20397,38554:32365,38555:40639,38556:19975,38557:24930,38558:28288,38559:28459,38560:34067,38561:21619,38562:26410,38563:39749,38564:24051,38565:31637,38566:23724,38567:23494,38568:34588,38569:28234,38570:34001,38571:31252,38572:33032,38573:22937,38574:31885,38575:27665,38576:30496,38577:21209,38578:22818,38579:28961,38580:29279,38581:30683,38582:38695,38583:40289,38584:26891,38585:23167,38586:23064,38587:20901,38588:21517,38589:21629,38590:26126,38591:30431,38592:36855,38593:37528,38594:40180,38595:23018,38596:29277,38597:28357,38598:20813,38599:26825,38600:32191,38601:32236,38602:38754,38603:40634,38604:25720,38605:27169,38606:33538,38607:22916,38608:23391,38609:27611,38610:29467,38611:30450,38612:32178,38613:32791,38614:33945,38615:20786,38616:26408,38617:40665,38618:30446,38619:26466,38620:21247,38621:39173,38622:23588,38623:25147,38624:31870,38625:36016,38626:21839,38627:24758,38628:32011,38629:38272,38630:21249,38631:20063,38632:20918,38633:22812,38634:29242,38635:32822,38636:37326,38637:24357,38638:30690,38639:21380,38640:24441,38641:32004,38642:34220,38643:35379,38644:36493,38645:38742,38646:26611,38647:34222,38648:37971,38649:24841,38650:24840,38651:27833,38652:30290,38720:35565,38721:36664,38722:21807,38723:20305,38724:20778,38725:21191,38726:21451,38727:23461,38728:24189,38729:24736,38730:24962,38731:25558,38732:26377,38733:26586,38734:28263,38735:28044,38736:29494,38737:29495,38738:30001,38739:31056,38740:35029,38741:35480,38742:36938,38743:37009,38744:37109,38745:38596,38746:34701,38747:22805,38748:20104,38749:20313,38750:19982,38751:35465,38752:36671,38753:38928,38754:20653,38755:24188,38756:22934,38757:23481,38758:24248,38759:25562,38760:25594,38761:25793,38762:26332,38763:26954,38764:27096,38765:27915,38766:28342,38767:29076,38768:29992,38769:31407,38770:32650,38771:32768,38772:33865,38773:33993,38774:35201,38775:35617,38776:36362,38777:36965,38778:38525,38779:39178,38780:24958,38781:25233,38782:27442,38784:27779,38785:28020,38786:32716,38787:32764,38788:28096,38789:32645,38790:34746,38791:35064,38792:26469,38793:33713,38794:38972,38795:38647,38796:27931,38797:32097,38798:33853,38799:37226,38800:20081,38801:21365,38802:23888,38803:27396,38804:28651,38805:34253,38806:34349,38807:35239,38808:21033,38809:21519,38810:23653,38811:26446,38812:26792,38813:29702,38814:29827,38815:30178,38816:35023,38817:35041,38818:37324,38819:38626,38820:38520,38821:24459,38822:29575,38823:31435,38824:33870,38825:25504,38826:30053,38827:21129,38828:27969,38829:28316,38830:29705,38831:30041,38832:30827,38833:31890,38834:38534,38835:31452,38836:40845,38837:20406,38838:24942,38839:26053,38840:34396,38841:20102,38842:20142,38843:20698,38844:20001,38845:20940,38846:23534,38847:26009,38848:26753,38849:28092,38850:29471,38851:30274,38852:30637,38853:31260,38854:31975,38855:33391,38856:35538,38857:36988,38858:37327,38859:38517,38860:38936,38861:21147,38862:32209,38863:20523,38864:21400,38865:26519,38866:28107,38867:29136,38868:29747,38869:33256,38870:36650,38871:38563,38872:40023,38873:40607,38874:29792,38875:22593,38876:28057,38877:32047,38878:39006,38879:20196,38880:20278,38881:20363,38882:20919,38883:21169,38884:23994,38885:24604,38886:29618,38887:31036,38888:33491,38889:37428,38890:38583,38891:38646,38892:38666,38893:40599,38894:40802,38895:26278,38896:27508,38897:21015,38898:21155,38899:28872,38900:35010,38901:24265,38902:24651,38903:24976,38904:28451,38905:29001,38906:31806,38907:32244,38908:32879,38976:34030,38977:36899,38978:37676,38979:21570,38980:39791,38981:27347,38982:28809,38983:36034,38984:36335,38985:38706,38986:21172,38987:23105,38988:24266,38989:24324,38990:26391,38991:27004,38992:27028,38993:28010,38994:28431,38995:29282,38996:29436,38997:31725,38998:32769,38999:32894,39e3:34635,39001:37070,39002:20845,39003:40595,39004:31108,39005:32907,39006:37682,39007:35542,39008:20525,39009:21644,39010:35441,39011:27498,39012:36036,39013:33031,39014:24785,39015:26528,39016:40434,39017:20121,39018:20120,39019:39952,39020:35435,39021:34241,39022:34152,39023:26880,39024:28286,39025:30871,39026:33109,39071:24332,39072:19984,39073:19989,39074:20010,39075:20017,39076:20022,39077:20028,39078:20031,39079:20034,39080:20054,39081:20056,39082:20098,39083:20101,39084:35947,39085:20106,39086:33298,39087:24333,39088:20110,39089:20126,39090:20127,39091:20128,39092:20130,39093:20144,39094:20147,39095:20150,39096:20174,39097:20173,39098:20164,39099:20166,39100:20162,39101:20183,39102:20190,39103:20205,39104:20191,39105:20215,39106:20233,39107:20314,39108:20272,39109:20315,39110:20317,39111:20311,39112:20295,39113:20342,39114:20360,39115:20367,39116:20376,39117:20347,39118:20329,39119:20336,39120:20369,39121:20335,39122:20358,39123:20374,39124:20760,39125:20436,39126:20447,39127:20430,39128:20440,39129:20443,39130:20433,39131:20442,39132:20432,39133:20452,39134:20453,39135:20506,39136:20520,39137:20500,39138:20522,39139:20517,39140:20485,39141:20252,39142:20470,39143:20513,39144:20521,39145:20524,39146:20478,39147:20463,39148:20497,39149:20486,39150:20547,39151:20551,39152:26371,39153:20565,39154:20560,39155:20552,39156:20570,39157:20566,39158:20588,39159:20600,39160:20608,39161:20634,39162:20613,39163:20660,39164:20658,39232:20681,39233:20682,39234:20659,39235:20674,39236:20694,39237:20702,39238:20709,39239:20717,39240:20707,39241:20718,39242:20729,39243:20725,39244:20745,39245:20737,39246:20738,39247:20758,39248:20757,39249:20756,39250:20762,39251:20769,39252:20794,39253:20791,39254:20796,39255:20795,39256:20799,39257:20800,39258:20818,39259:20812,39260:20820,39261:20834,39262:31480,39263:20841,39264:20842,39265:20846,39266:20864,39267:20866,39268:22232,39269:20876,39270:20873,39271:20879,39272:20881,39273:20883,39274:20885,39275:20886,39276:20900,39277:20902,39278:20898,39279:20905,39280:20906,39281:20907,39282:20915,39283:20913,39284:20914,39285:20912,39286:20917,39287:20925,39288:20933,39289:20937,39290:20955,39291:20960,39292:34389,39293:20969,39294:20973,39296:20976,39297:20981,39298:20990,39299:20996,39300:21003,39301:21012,39302:21006,39303:21031,39304:21034,39305:21038,39306:21043,39307:21049,39308:21071,39309:21060,39310:21067,39311:21068,39312:21086,39313:21076,39314:21098,39315:21108,39316:21097,39317:21107,39318:21119,39319:21117,39320:21133,39321:21140,39322:21138,39323:21105,39324:21128,39325:21137,39326:36776,39327:36775,39328:21164,39329:21165,39330:21180,39331:21173,39332:21185,39333:21197,39334:21207,39335:21214,39336:21219,39337:21222,39338:39149,39339:21216,39340:21235,39341:21237,39342:21240,39343:21241,39344:21254,39345:21256,39346:30008,39347:21261,39348:21264,39349:21263,39350:21269,39351:21274,39352:21283,39353:21295,39354:21297,39355:21299,39356:21304,39357:21312,39358:21318,39359:21317,39360:19991,39361:21321,39362:21325,39363:20950,39364:21342,39365:21353,39366:21358,39367:22808,39368:21371,39369:21367,39370:21378,39371:21398,39372:21408,39373:21414,39374:21413,39375:21422,39376:21424,39377:21430,39378:21443,39379:31762,39380:38617,39381:21471,39382:26364,39383:29166,39384:21486,39385:21480,39386:21485,39387:21498,39388:21505,39389:21565,39390:21568,39391:21548,39392:21549,39393:21564,39394:21550,39395:21558,39396:21545,39397:21533,39398:21582,39399:21647,39400:21621,39401:21646,39402:21599,39403:21617,39404:21623,39405:21616,39406:21650,39407:21627,39408:21632,39409:21622,39410:21636,39411:21648,39412:21638,39413:21703,39414:21666,39415:21688,39416:21669,39417:21676,39418:21700,39419:21704,39420:21672,39488:21675,39489:21698,39490:21668,39491:21694,39492:21692,39493:21720,39494:21733,39495:21734,39496:21775,39497:21780,39498:21757,39499:21742,39500:21741,39501:21754,39502:21730,39503:21817,39504:21824,39505:21859,39506:21836,39507:21806,39508:21852,39509:21829,39510:21846,39511:21847,39512:21816,39513:21811,39514:21853,39515:21913,39516:21888,39517:21679,39518:21898,39519:21919,39520:21883,39521:21886,39522:21912,39523:21918,39524:21934,39525:21884,39526:21891,39527:21929,39528:21895,39529:21928,39530:21978,39531:21957,39532:21983,39533:21956,39534:21980,39535:21988,39536:21972,39537:22036,39538:22007,39539:22038,39540:22014,39541:22013,39542:22043,39543:22009,39544:22094,39545:22096,39546:29151,39547:22068,39548:22070,39549:22066,39550:22072,39552:22123,39553:22116,39554:22063,39555:22124,39556:22122,39557:22150,39558:22144,39559:22154,39560:22176,39561:22164,39562:22159,39563:22181,39564:22190,39565:22198,39566:22196,39567:22210,39568:22204,39569:22209,39570:22211,39571:22208,39572:22216,39573:22222,39574:22225,39575:22227,39576:22231,39577:22254,39578:22265,39579:22272,39580:22271,39581:22276,39582:22281,39583:22280,39584:22283,39585:22285,39586:22291,39587:22296,39588:22294,39589:21959,39590:22300,39591:22310,39592:22327,39593:22328,39594:22350,39595:22331,39596:22336,39597:22351,39598:22377,39599:22464,39600:22408,39601:22369,39602:22399,39603:22409,39604:22419,39605:22432,39606:22451,39607:22436,39608:22442,39609:22448,39610:22467,39611:22470,39612:22484,39613:22482,39614:22483,39615:22538,39616:22486,39617:22499,39618:22539,39619:22553,39620:22557,39621:22642,39622:22561,39623:22626,39624:22603,39625:22640,39626:27584,39627:22610,39628:22589,39629:22649,39630:22661,39631:22713,39632:22687,39633:22699,39634:22714,39635:22750,39636:22715,39637:22712,39638:22702,39639:22725,39640:22739,39641:22737,39642:22743,39643:22745,39644:22744,39645:22757,39646:22748,39647:22756,39648:22751,39649:22767,39650:22778,39651:22777,39652:22779,39653:22780,39654:22781,39655:22786,39656:22794,39657:22800,39658:22811,39659:26790,39660:22821,39661:22828,39662:22829,39663:22834,39664:22840,39665:22846,39666:31442,39667:22869,39668:22864,39669:22862,39670:22874,39671:22872,39672:22882,39673:22880,39674:22887,39675:22892,39676:22889,39744:22904,39745:22913,39746:22941,39747:20318,39748:20395,39749:22947,39750:22962,39751:22982,39752:23016,39753:23004,39754:22925,39755:23001,39756:23002,39757:23077,39758:23071,39759:23057,39760:23068,39761:23049,39762:23066,39763:23104,39764:23148,39765:23113,39766:23093,39767:23094,39768:23138,39769:23146,39770:23194,39771:23228,39772:23230,39773:23243,39774:23234,39775:23229,39776:23267,39777:23255,39778:23270,39779:23273,39780:23254,39781:23290,39782:23291,39783:23308,39784:23307,39785:23318,39786:23346,39787:23248,39788:23338,39789:23350,39790:23358,39791:23363,39792:23365,39793:23360,39794:23377,39795:23381,39796:23386,39797:23387,39798:23397,39799:23401,39800:23408,39801:23411,39802:23413,39803:23416,39804:25992,39805:23418,39806:23424,39808:23427,39809:23462,39810:23480,39811:23491,39812:23495,39813:23497,39814:23508,39815:23504,39816:23524,39817:23526,39818:23522,39819:23518,39820:23525,39821:23531,39822:23536,39823:23542,39824:23539,39825:23557,39826:23559,39827:23560,39828:23565,39829:23571,39830:23584,39831:23586,39832:23592,39833:23608,39834:23609,39835:23617,39836:23622,39837:23630,39838:23635,39839:23632,39840:23631,39841:23409,39842:23660,39843:23662,39844:20066,39845:23670,39846:23673,39847:23692,39848:23697,39849:23700,39850:22939,39851:23723,39852:23739,39853:23734,39854:23740,39855:23735,39856:23749,39857:23742,39858:23751,39859:23769,39860:23785,39861:23805,39862:23802,39863:23789,39864:23948,39865:23786,39866:23819,39867:23829,39868:23831,39869:23900,39870:23839,39871:23835,39872:23825,39873:23828,39874:23842,39875:23834,39876:23833,39877:23832,39878:23884,39879:23890,39880:23886,39881:23883,39882:23916,39883:23923,39884:23926,39885:23943,39886:23940,39887:23938,39888:23970,39889:23965,39890:23980,39891:23982,39892:23997,39893:23952,39894:23991,39895:23996,39896:24009,39897:24013,39898:24019,39899:24018,39900:24022,39901:24027,39902:24043,39903:24050,39904:24053,39905:24075,39906:24090,39907:24089,39908:24081,39909:24091,39910:24118,39911:24119,39912:24132,39913:24131,39914:24128,39915:24142,39916:24151,39917:24148,39918:24159,39919:24162,39920:24164,39921:24135,39922:24181,39923:24182,39924:24186,39925:40636,39926:24191,39927:24224,39928:24257,39929:24258,39930:24264,39931:24272,39932:24271,4e4:24278,40001:24291,40002:24285,40003:24282,40004:24283,40005:24290,40006:24289,40007:24296,40008:24297,40009:24300,40010:24305,40011:24307,40012:24304,40013:24308,40014:24312,40015:24318,40016:24323,40017:24329,40018:24413,40019:24412,40020:24331,40021:24337,40022:24342,40023:24361,40024:24365,40025:24376,40026:24385,40027:24392,40028:24396,40029:24398,40030:24367,40031:24401,40032:24406,40033:24407,40034:24409,40035:24417,40036:24429,40037:24435,40038:24439,40039:24451,40040:24450,40041:24447,40042:24458,40043:24456,40044:24465,40045:24455,40046:24478,40047:24473,40048:24472,40049:24480,40050:24488,40051:24493,40052:24508,40053:24534,40054:24571,40055:24548,40056:24568,40057:24561,40058:24541,40059:24755,40060:24575,40061:24609,40062:24672,40064:24601,40065:24592,40066:24617,40067:24590,40068:24625,40069:24603,40070:24597,40071:24619,40072:24614,40073:24591,40074:24634,40075:24666,40076:24641,40077:24682,40078:24695,40079:24671,40080:24650,40081:24646,40082:24653,40083:24675,40084:24643,40085:24676,40086:24642,40087:24684,40088:24683,40089:24665,40090:24705,40091:24717,40092:24807,40093:24707,40094:24730,40095:24708,40096:24731,40097:24726,40098:24727,40099:24722,40100:24743,40101:24715,40102:24801,40103:24760,40104:24800,40105:24787,40106:24756,40107:24560,40108:24765,40109:24774,40110:24757,40111:24792,40112:24909,40113:24853,40114:24838,40115:24822,40116:24823,40117:24832,40118:24820,40119:24826,40120:24835,40121:24865,40122:24827,40123:24817,40124:24845,40125:24846,40126:24903,40127:24894,40128:24872,40129:24871,40130:24906,40131:24895,40132:24892,40133:24876,40134:24884,40135:24893,40136:24898,40137:24900,40138:24947,40139:24951,40140:24920,40141:24921,40142:24922,40143:24939,40144:24948,40145:24943,40146:24933,40147:24945,40148:24927,40149:24925,40150:24915,40151:24949,40152:24985,40153:24982,40154:24967,40155:25004,40156:24980,40157:24986,40158:24970,40159:24977,40160:25003,40161:25006,40162:25036,40163:25034,40164:25033,40165:25079,40166:25032,40167:25027,40168:25030,40169:25018,40170:25035,40171:32633,40172:25037,40173:25062,40174:25059,40175:25078,40176:25082,40177:25076,40178:25087,40179:25085,40180:25084,40181:25086,40182:25088,40183:25096,40184:25097,40185:25101,40186:25100,40187:25108,40188:25115,40256:25118,40257:25121,40258:25130,40259:25134,40260:25136,40261:25138,40262:25139,40263:25153,40264:25166,40265:25182,40266:25187,40267:25179,40268:25184,40269:25192,40270:25212,40271:25218,40272:25225,40273:25214,40274:25234,40275:25235,40276:25238,40277:25300,40278:25219,40279:25236,40280:25303,40281:25297,40282:25275,40283:25295,40284:25343,40285:25286,40286:25812,40287:25288,40288:25308,40289:25292,40290:25290,40291:25282,40292:25287,40293:25243,40294:25289,40295:25356,40296:25326,40297:25329,40298:25383,40299:25346,40300:25352,40301:25327,40302:25333,40303:25424,40304:25406,40305:25421,40306:25628,40307:25423,40308:25494,40309:25486,40310:25472,40311:25515,40312:25462,40313:25507,40314:25487,40315:25481,40316:25503,40317:25525,40318:25451,40320:25449,40321:25534,40322:25577,40323:25536,40324:25542,40325:25571,40326:25545,40327:25554,40328:25590,40329:25540,40330:25622,40331:25652,40332:25606,40333:25619,40334:25638,40335:25654,40336:25885,40337:25623,40338:25640,40339:25615,40340:25703,40341:25711,40342:25718,40343:25678,40344:25898,40345:25749,40346:25747,40347:25765,40348:25769,40349:25736,40350:25788,40351:25818,40352:25810,40353:25797,40354:25799,40355:25787,40356:25816,40357:25794,40358:25841,40359:25831,40360:33289,40361:25824,40362:25825,40363:25260,40364:25827,40365:25839,40366:25900,40367:25846,40368:25844,40369:25842,40370:25850,40371:25856,40372:25853,40373:25880,40374:25884,40375:25861,40376:25892,40377:25891,40378:25899,40379:25908,40380:25909,40381:25911,40382:25910,40383:25912,40384:30027,40385:25928,40386:25942,40387:25941,40388:25933,40389:25944,40390:25950,40391:25949,40392:25970,40393:25976,40394:25986,40395:25987,40396:35722,40397:26011,40398:26015,40399:26027,40400:26039,40401:26051,40402:26054,40403:26049,40404:26052,40405:26060,40406:26066,40407:26075,40408:26073,40409:26080,40410:26081,40411:26097,40412:26482,40413:26122,40414:26115,40415:26107,40416:26483,40417:26165,40418:26166,40419:26164,40420:26140,40421:26191,40422:26180,40423:26185,40424:26177,40425:26206,40426:26205,40427:26212,40428:26215,40429:26216,40430:26207,40431:26210,40432:26224,40433:26243,40434:26248,40435:26254,40436:26249,40437:26244,40438:26264,40439:26269,40440:26305,40441:26297,40442:26313,40443:26302,40444:26300,40512:26308,40513:26296,40514:26326,40515:26330,40516:26336,40517:26175,40518:26342,40519:26345,40520:26352,40521:26357,40522:26359,40523:26383,40524:26390,40525:26398,40526:26406,40527:26407,40528:38712,40529:26414,40530:26431,40531:26422,40532:26433,40533:26424,40534:26423,40535:26438,40536:26462,40537:26464,40538:26457,40539:26467,40540:26468,40541:26505,40542:26480,40543:26537,40544:26492,40545:26474,40546:26508,40547:26507,40548:26534,40549:26529,40550:26501,40551:26551,40552:26607,40553:26548,40554:26604,40555:26547,40556:26601,40557:26552,40558:26596,40559:26590,40560:26589,40561:26594,40562:26606,40563:26553,40564:26574,40565:26566,40566:26599,40567:27292,40568:26654,40569:26694,40570:26665,40571:26688,40572:26701,40573:26674,40574:26702,40576:26803,40577:26667,40578:26713,40579:26723,40580:26743,40581:26751,40582:26783,40583:26767,40584:26797,40585:26772,40586:26781,40587:26779,40588:26755,40589:27310,40590:26809,40591:26740,40592:26805,40593:26784,40594:26810,40595:26895,40596:26765,40597:26750,40598:26881,40599:26826,40600:26888,40601:26840,40602:26914,40603:26918,40604:26849,40605:26892,40606:26829,40607:26836,40608:26855,40609:26837,40610:26934,40611:26898,40612:26884,40613:26839,40614:26851,40615:26917,40616:26873,40617:26848,40618:26863,40619:26920,40620:26922,40621:26906,40622:26915,40623:26913,40624:26822,40625:27001,40626:26999,40627:26972,40628:27e3,40629:26987,40630:26964,40631:27006,40632:26990,40633:26937,40634:26996,40635:26941,40636:26969,40637:26928,40638:26977,40639:26974,40640:26973,40641:27009,40642:26986,40643:27058,40644:27054,40645:27088,40646:27071,40647:27073,40648:27091,40649:27070,40650:27086,40651:23528,40652:27082,40653:27101,40654:27067,40655:27075,40656:27047,40657:27182,40658:27025,40659:27040,40660:27036,40661:27029,40662:27060,40663:27102,40664:27112,40665:27138,40666:27163,40667:27135,40668:27402,40669:27129,40670:27122,40671:27111,40672:27141,40673:27057,40674:27166,40675:27117,40676:27156,40677:27115,40678:27146,40679:27154,40680:27329,40681:27171,40682:27155,40683:27204,40684:27148,40685:27250,40686:27190,40687:27256,40688:27207,40689:27234,40690:27225,40691:27238,40692:27208,40693:27192,40694:27170,40695:27280,40696:27277,40697:27296,40698:27268,40699:27298,40700:27299,40768:27287,40769:34327,40770:27323,40771:27331,40772:27330,40773:27320,40774:27315,40775:27308,40776:27358,40777:27345,40778:27359,40779:27306,40780:27354,40781:27370,40782:27387,40783:27397,40784:34326,40785:27386,40786:27410,40787:27414,40788:39729,40789:27423,40790:27448,40791:27447,40792:30428,40793:27449,40794:39150,40795:27463,40796:27459,40797:27465,40798:27472,40799:27481,40800:27476,40801:27483,40802:27487,40803:27489,40804:27512,40805:27513,40806:27519,40807:27520,40808:27524,40809:27523,40810:27533,40811:27544,40812:27541,40813:27550,40814:27556,40815:27562,40816:27563,40817:27567,40818:27570,40819:27569,40820:27571,40821:27575,40822:27580,40823:27590,40824:27595,40825:27603,40826:27615,40827:27628,40828:27627,40829:27635,40830:27631,40832:40638,40833:27656,40834:27667,40835:27668,40836:27675,40837:27684,40838:27683,40839:27742,40840:27733,40841:27746,40842:27754,40843:27778,40844:27789,40845:27802,40846:27777,40847:27803,40848:27774,40849:27752,40850:27763,40851:27794,40852:27792,40853:27844,40854:27889,40855:27859,40856:27837,40857:27863,40858:27845,40859:27869,40860:27822,40861:27825,40862:27838,40863:27834,40864:27867,40865:27887,40866:27865,40867:27882,40868:27935,40869:34893,40870:27958,40871:27947,40872:27965,40873:27960,40874:27929,40875:27957,40876:27955,40877:27922,40878:27916,40879:28003,40880:28051,40881:28004,40882:27994,40883:28025,40884:27993,40885:28046,40886:28053,40887:28644,40888:28037,40889:28153,40890:28181,40891:28170,40892:28085,40893:28103,40894:28134,40895:28088,40896:28102,40897:28140,40898:28126,40899:28108,40900:28136,40901:28114,40902:28101,40903:28154,40904:28121,40905:28132,40906:28117,40907:28138,40908:28142,40909:28205,40910:28270,40911:28206,40912:28185,40913:28274,40914:28255,40915:28222,40916:28195,40917:28267,40918:28203,40919:28278,40920:28237,40921:28191,40922:28227,40923:28218,40924:28238,40925:28196,40926:28415,40927:28189,40928:28216,40929:28290,40930:28330,40931:28312,40932:28361,40933:28343,40934:28371,40935:28349,40936:28335,40937:28356,40938:28338,40939:28372,40940:28373,40941:28303,40942:28325,40943:28354,40944:28319,40945:28481,40946:28433,40947:28748,40948:28396,40949:28408,40950:28414,40951:28479,40952:28402,40953:28465,40954:28399,40955:28466,40956:28364,161:65377,162:65378,163:65379,164:65380,165:65381,166:65382,167:65383,168:65384,169:65385,170:65386,171:65387,172:65388,173:65389,174:65390,175:65391,176:65392,177:65393,178:65394,179:65395,180:65396,181:65397,182:65398,183:65399,184:65400,185:65401,186:65402,187:65403,188:65404,189:65405,190:65406,191:65407,192:65408,193:65409,194:65410,195:65411,196:65412,197:65413,198:65414,199:65415,200:65416,201:65417,202:65418,203:65419,204:65420,205:65421,206:65422,207:65423,208:65424,209:65425,210:65426,211:65427,212:65428,213:65429,214:65430,215:65431,216:65432,217:65433,218:65434,219:65435,220:65436,221:65437,222:65438,223:65439,57408:28478,57409:28435,57410:28407,57411:28550,57412:28538,57413:28536,57414:28545,57415:28544,57416:28527,57417:28507,57418:28659,57419:28525,57420:28546,57421:28540,57422:28504,57423:28558,57424:28561,57425:28610,57426:28518,57427:28595,57428:28579,57429:28577,57430:28580,57431:28601,57432:28614,57433:28586,57434:28639,57435:28629,57436:28652,57437:28628,57438:28632,57439:28657,57440:28654,57441:28635,57442:28681,57443:28683,57444:28666,57445:28689,57446:28673,57447:28687,57448:28670,57449:28699,57450:28698,57451:28532,57452:28701,57453:28696,57454:28703,57455:28720,57456:28734,57457:28722,57458:28753,57459:28771,57460:28825,57461:28818,57462:28847,57463:28913,57464:28844,57465:28856,57466:28851,57467:28846,57468:28895,57469:28875,57470:28893,57472:28889,57473:28937,57474:28925,57475:28956,57476:28953,57477:29029,57478:29013,57479:29064,57480:29030,57481:29026,57482:29004,57483:29014,57484:29036,57485:29071,57486:29179,57487:29060,57488:29077,57489:29096,57490:29100,57491:29143,57492:29113,57493:29118,57494:29138,57495:29129,57496:29140,57497:29134,57498:29152,57499:29164,57500:29159,57501:29173,57502:29180,57503:29177,57504:29183,57505:29197,57506:29200,57507:29211,57508:29224,57509:29229,57510:29228,57511:29232,57512:29234,57513:29243,57514:29244,57515:29247,57516:29248,57517:29254,57518:29259,57519:29272,57520:29300,57521:29310,57522:29314,57523:29313,57524:29319,57525:29330,57526:29334,57527:29346,57528:29351,57529:29369,57530:29362,57531:29379,57532:29382,57533:29380,57534:29390,57535:29394,57536:29410,57537:29408,57538:29409,57539:29433,57540:29431,57541:20495,57542:29463,57543:29450,57544:29468,57545:29462,57546:29469,57547:29492,57548:29487,57549:29481,57550:29477,57551:29502,57552:29518,57553:29519,57554:40664,57555:29527,57556:29546,57557:29544,57558:29552,57559:29560,57560:29557,57561:29563,57562:29562,57563:29640,57564:29619,57565:29646,57566:29627,57567:29632,57568:29669,57569:29678,57570:29662,57571:29858,57572:29701,57573:29807,57574:29733,57575:29688,57576:29746,57577:29754,57578:29781,57579:29759,57580:29791,57581:29785,57582:29761,57583:29788,57584:29801,57585:29808,57586:29795,57587:29802,57588:29814,57589:29822,57590:29835,57591:29854,57592:29863,57593:29898,57594:29903,57595:29908,57596:29681,57664:29920,57665:29923,57666:29927,57667:29929,57668:29934,57669:29938,57670:29936,57671:29937,57672:29944,57673:29943,57674:29956,57675:29955,57676:29957,57677:29964,57678:29966,57679:29965,57680:29973,57681:29971,57682:29982,57683:29990,57684:29996,57685:30012,57686:30020,57687:30029,57688:30026,57689:30025,57690:30043,57691:30022,57692:30042,57693:30057,57694:30052,57695:30055,57696:30059,57697:30061,57698:30072,57699:30070,57700:30086,57701:30087,57702:30068,57703:30090,57704:30089,57705:30082,57706:30100,57707:30106,57708:30109,57709:30117,57710:30115,57711:30146,57712:30131,57713:30147,57714:30133,57715:30141,57716:30136,57717:30140,57718:30129,57719:30157,57720:30154,57721:30162,57722:30169,57723:30179,57724:30174,57725:30206,57726:30207,57728:30204,57729:30209,57730:30192,57731:30202,57732:30194,57733:30195,57734:30219,57735:30221,57736:30217,57737:30239,57738:30247,57739:30240,57740:30241,57741:30242,57742:30244,57743:30260,57744:30256,57745:30267,57746:30279,57747:30280,57748:30278,57749:30300,57750:30296,57751:30305,57752:30306,57753:30312,57754:30313,57755:30314,57756:30311,57757:30316,57758:30320,57759:30322,57760:30326,57761:30328,57762:30332,57763:30336,57764:30339,57765:30344,57766:30347,57767:30350,57768:30358,57769:30355,57770:30361,57771:30362,57772:30384,57773:30388,57774:30392,57775:30393,57776:30394,57777:30402,57778:30413,57779:30422,57780:30418,57781:30430,57782:30433,57783:30437,57784:30439,57785:30442,57786:34351,57787:30459,57788:30472,57789:30471,57790:30468,57791:30505,57792:30500,57793:30494,57794:30501,57795:30502,57796:30491,57797:30519,57798:30520,57799:30535,57800:30554,57801:30568,57802:30571,57803:30555,57804:30565,57805:30591,57806:30590,57807:30585,57808:30606,57809:30603,57810:30609,57811:30624,57812:30622,57813:30640,57814:30646,57815:30649,57816:30655,57817:30652,57818:30653,57819:30651,57820:30663,57821:30669,57822:30679,57823:30682,57824:30684,57825:30691,57826:30702,57827:30716,57828:30732,57829:30738,57830:31014,57831:30752,57832:31018,57833:30789,57834:30862,57835:30836,57836:30854,57837:30844,57838:30874,57839:30860,57840:30883,57841:30901,57842:30890,57843:30895,57844:30929,57845:30918,57846:30923,57847:30932,57848:30910,57849:30908,57850:30917,57851:30922,57852:30956,57920:30951,57921:30938,57922:30973,57923:30964,57924:30983,57925:30994,57926:30993,57927:31001,57928:31020,57929:31019,57930:31040,57931:31072,57932:31063,57933:31071,57934:31066,57935:31061,57936:31059,57937:31098,57938:31103,57939:31114,57940:31133,57941:31143,57942:40779,57943:31146,57944:31150,57945:31155,57946:31161,57947:31162,57948:31177,57949:31189,57950:31207,57951:31212,57952:31201,57953:31203,57954:31240,57955:31245,57956:31256,57957:31257,57958:31264,57959:31263,57960:31104,57961:31281,57962:31291,57963:31294,57964:31287,57965:31299,57966:31319,57967:31305,57968:31329,57969:31330,57970:31337,57971:40861,57972:31344,57973:31353,57974:31357,57975:31368,57976:31383,57977:31381,57978:31384,57979:31382,57980:31401,57981:31432,57982:31408,57984:31414,57985:31429,57986:31428,57987:31423,57988:36995,57989:31431,57990:31434,57991:31437,57992:31439,57993:31445,57994:31443,57995:31449,57996:31450,57997:31453,57998:31457,57999:31458,58e3:31462,58001:31469,58002:31472,58003:31490,58004:31503,58005:31498,58006:31494,58007:31539,58008:31512,58009:31513,58010:31518,58011:31541,58012:31528,58013:31542,58014:31568,58015:31610,58016:31492,58017:31565,58018:31499,58019:31564,58020:31557,58021:31605,58022:31589,58023:31604,58024:31591,58025:31600,58026:31601,58027:31596,58028:31598,58029:31645,58030:31640,58031:31647,58032:31629,58033:31644,58034:31642,58035:31627,58036:31634,58037:31631,58038:31581,58039:31641,58040:31691,58041:31681,58042:31692,58043:31695,58044:31668,58045:31686,58046:31709,58047:31721,58048:31761,58049:31764,58050:31718,58051:31717,58052:31840,58053:31744,58054:31751,58055:31763,58056:31731,58057:31735,58058:31767,58059:31757,58060:31734,58061:31779,58062:31783,58063:31786,58064:31775,58065:31799,58066:31787,58067:31805,58068:31820,58069:31811,58070:31828,58071:31823,58072:31808,58073:31824,58074:31832,58075:31839,58076:31844,58077:31830,58078:31845,58079:31852,58080:31861,58081:31875,58082:31888,58083:31908,58084:31917,58085:31906,58086:31915,58087:31905,58088:31912,58089:31923,58090:31922,58091:31921,58092:31918,58093:31929,58094:31933,58095:31936,58096:31941,58097:31938,58098:31960,58099:31954,58100:31964,58101:31970,58102:39739,58103:31983,58104:31986,58105:31988,58106:31990,58107:31994,58108:32006,58176:32002,58177:32028,58178:32021,58179:32010,58180:32069,58181:32075,58182:32046,58183:32050,58184:32063,58185:32053,58186:32070,58187:32115,58188:32086,58189:32078,58190:32114,58191:32104,58192:32110,58193:32079,58194:32099,58195:32147,58196:32137,58197:32091,58198:32143,58199:32125,58200:32155,58201:32186,58202:32174,58203:32163,58204:32181,58205:32199,58206:32189,58207:32171,58208:32317,58209:32162,58210:32175,58211:32220,58212:32184,58213:32159,58214:32176,58215:32216,58216:32221,58217:32228,58218:32222,58219:32251,58220:32242,58221:32225,58222:32261,58223:32266,58224:32291,58225:32289,58226:32274,58227:32305,58228:32287,58229:32265,58230:32267,58231:32290,58232:32326,58233:32358,58234:32315,58235:32309,58236:32313,58237:32323,58238:32311,58240:32306,58241:32314,58242:32359,58243:32349,58244:32342,58245:32350,58246:32345,58247:32346,58248:32377,58249:32362,58250:32361,58251:32380,58252:32379,58253:32387,58254:32213,58255:32381,58256:36782,58257:32383,58258:32392,58259:32393,58260:32396,58261:32402,58262:32400,58263:32403,58264:32404,58265:32406,58266:32398,58267:32411,58268:32412,58269:32568,58270:32570,58271:32581,58272:32588,58273:32589,58274:32590,58275:32592,58276:32593,58277:32597,58278:32596,58279:32600,58280:32607,58281:32608,58282:32616,58283:32617,58284:32615,58285:32632,58286:32642,58287:32646,58288:32643,58289:32648,58290:32647,58291:32652,58292:32660,58293:32670,58294:32669,58295:32666,58296:32675,58297:32687,58298:32690,58299:32697,58300:32686,58301:32694,58302:32696,58303:35697,58304:32709,58305:32710,58306:32714,58307:32725,58308:32724,58309:32737,58310:32742,58311:32745,58312:32755,58313:32761,58314:39132,58315:32774,58316:32772,58317:32779,58318:32786,58319:32792,58320:32793,58321:32796,58322:32801,58323:32808,58324:32831,58325:32827,58326:32842,58327:32838,58328:32850,58329:32856,58330:32858,58331:32863,58332:32866,58333:32872,58334:32883,58335:32882,58336:32880,58337:32886,58338:32889,58339:32893,58340:32895,58341:32900,58342:32902,58343:32901,58344:32923,58345:32915,58346:32922,58347:32941,58348:20880,58349:32940,58350:32987,58351:32997,58352:32985,58353:32989,58354:32964,58355:32986,58356:32982,58357:33033,58358:33007,58359:33009,58360:33051,58361:33065,58362:33059,58363:33071,58364:33099,58432:38539,58433:33094,58434:33086,58435:33107,58436:33105,58437:33020,58438:33137,58439:33134,58440:33125,58441:33126,58442:33140,58443:33155,58444:33160,58445:33162,58446:33152,58447:33154,58448:33184,58449:33173,58450:33188,58451:33187,58452:33119,58453:33171,58454:33193,58455:33200,58456:33205,58457:33214,58458:33208,58459:33213,58460:33216,58461:33218,58462:33210,58463:33225,58464:33229,58465:33233,58466:33241,58467:33240,58468:33224,58469:33242,58470:33247,58471:33248,58472:33255,58473:33274,58474:33275,58475:33278,58476:33281,58477:33282,58478:33285,58479:33287,58480:33290,58481:33293,58482:33296,58483:33302,58484:33321,58485:33323,58486:33336,58487:33331,58488:33344,58489:33369,58490:33368,58491:33373,58492:33370,58493:33375,58494:33380,58496:33378,58497:33384,58498:33386,58499:33387,58500:33326,58501:33393,58502:33399,58503:33400,58504:33406,58505:33421,58506:33426,58507:33451,58508:33439,58509:33467,58510:33452,58511:33505,58512:33507,58513:33503,58514:33490,58515:33524,58516:33523,58517:33530,58518:33683,58519:33539,58520:33531,58521:33529,58522:33502,58523:33542,58524:33500,58525:33545,58526:33497,58527:33589,58528:33588,58529:33558,58530:33586,58531:33585,58532:33600,58533:33593,58534:33616,58535:33605,58536:33583,58537:33579,58538:33559,58539:33560,58540:33669,58541:33690,58542:33706,58543:33695,58544:33698,58545:33686,58546:33571,58547:33678,58548:33671,58549:33674,58550:33660,58551:33717,58552:33651,58553:33653,58554:33696,58555:33673,58556:33704,58557:33780,58558:33811,58559:33771,58560:33742,58561:33789,58562:33795,58563:33752,58564:33803,58565:33729,58566:33783,58567:33799,58568:33760,58569:33778,58570:33805,58571:33826,58572:33824,58573:33725,58574:33848,58575:34054,58576:33787,58577:33901,58578:33834,58579:33852,58580:34138,58581:33924,58582:33911,58583:33899,58584:33965,58585:33902,58586:33922,58587:33897,58588:33862,58589:33836,58590:33903,58591:33913,58592:33845,58593:33994,58594:33890,58595:33977,58596:33983,58597:33951,58598:34009,58599:33997,58600:33979,58601:34010,58602:34e3,58603:33985,58604:33990,58605:34006,58606:33953,58607:34081,58608:34047,58609:34036,58610:34071,58611:34072,58612:34092,58613:34079,58614:34069,58615:34068,58616:34044,58617:34112,58618:34147,58619:34136,58620:34120,58688:34113,58689:34306,58690:34123,58691:34133,58692:34176,58693:34212,58694:34184,58695:34193,58696:34186,58697:34216,58698:34157,58699:34196,58700:34203,58701:34282,58702:34183,58703:34204,58704:34167,58705:34174,58706:34192,58707:34249,58708:34234,58709:34255,58710:34233,58711:34256,58712:34261,58713:34269,58714:34277,58715:34268,58716:34297,58717:34314,58718:34323,58719:34315,58720:34302,58721:34298,58722:34310,58723:34338,58724:34330,58725:34352,58726:34367,58727:34381,58728:20053,58729:34388,58730:34399,58731:34407,58732:34417,58733:34451,58734:34467,58735:34473,58736:34474,58737:34443,58738:34444,58739:34486,58740:34479,58741:34500,58742:34502,58743:34480,58744:34505,58745:34851,58746:34475,58747:34516,58748:34526,58749:34537,58750:34540,58752:34527,58753:34523,58754:34543,58755:34578,58756:34566,58757:34568,58758:34560,58759:34563,58760:34555,58761:34577,58762:34569,58763:34573,58764:34553,58765:34570,58766:34612,58767:34623,58768:34615,58769:34619,58770:34597,58771:34601,58772:34586,58773:34656,58774:34655,58775:34680,58776:34636,58777:34638,58778:34676,58779:34647,58780:34664,58781:34670,58782:34649,58783:34643,58784:34659,58785:34666,58786:34821,58787:34722,58788:34719,58789:34690,58790:34735,58791:34763,58792:34749,58793:34752,58794:34768,58795:38614,58796:34731,58797:34756,58798:34739,58799:34759,58800:34758,58801:34747,58802:34799,58803:34802,58804:34784,58805:34831,58806:34829,58807:34814,58808:34806,58809:34807,58810:34830,58811:34770,58812:34833,58813:34838,58814:34837,58815:34850,58816:34849,58817:34865,58818:34870,58819:34873,58820:34855,58821:34875,58822:34884,58823:34882,58824:34898,58825:34905,58826:34910,58827:34914,58828:34923,58829:34945,58830:34942,58831:34974,58832:34933,58833:34941,58834:34997,58835:34930,58836:34946,58837:34967,58838:34962,58839:34990,58840:34969,58841:34978,58842:34957,58843:34980,58844:34992,58845:35007,58846:34993,58847:35011,58848:35012,58849:35028,58850:35032,58851:35033,58852:35037,58853:35065,58854:35074,58855:35068,58856:35060,58857:35048,58858:35058,58859:35076,58860:35084,58861:35082,58862:35091,58863:35139,58864:35102,58865:35109,58866:35114,58867:35115,58868:35137,58869:35140,58870:35131,58871:35126,58872:35128,58873:35148,58874:35101,58875:35168,58876:35166,58944:35174,58945:35172,58946:35181,58947:35178,58948:35183,58949:35188,58950:35191,58951:35198,58952:35203,58953:35208,58954:35210,58955:35219,58956:35224,58957:35233,58958:35241,58959:35238,58960:35244,58961:35247,58962:35250,58963:35258,58964:35261,58965:35263,58966:35264,58967:35290,58968:35292,58969:35293,58970:35303,58971:35316,58972:35320,58973:35331,58974:35350,58975:35344,58976:35340,58977:35355,58978:35357,58979:35365,58980:35382,58981:35393,58982:35419,58983:35410,58984:35398,58985:35400,58986:35452,58987:35437,58988:35436,58989:35426,58990:35461,58991:35458,58992:35460,58993:35496,58994:35489,58995:35473,58996:35493,58997:35494,58998:35482,58999:35491,59e3:35524,59001:35533,59002:35522,59003:35546,59004:35563,59005:35571,59006:35559,59008:35556,59009:35569,59010:35604,59011:35552,59012:35554,59013:35575,59014:35550,59015:35547,59016:35596,59017:35591,59018:35610,59019:35553,59020:35606,59021:35600,59022:35607,59023:35616,59024:35635,59025:38827,59026:35622,59027:35627,59028:35646,59029:35624,59030:35649,59031:35660,59032:35663,59033:35662,59034:35657,59035:35670,59036:35675,59037:35674,59038:35691,59039:35679,59040:35692,59041:35695,59042:35700,59043:35709,59044:35712,59045:35724,59046:35726,59047:35730,59048:35731,59049:35734,59050:35737,59051:35738,59052:35898,59053:35905,59054:35903,59055:35912,59056:35916,59057:35918,59058:35920,59059:35925,59060:35938,59061:35948,59062:35960,59063:35962,59064:35970,59065:35977,59066:35973,59067:35978,59068:35981,59069:35982,59070:35988,59071:35964,59072:35992,59073:25117,59074:36013,59075:36010,59076:36029,59077:36018,59078:36019,59079:36014,59080:36022,59081:36040,59082:36033,59083:36068,59084:36067,59085:36058,59086:36093,59087:36090,59088:36091,59089:36100,59090:36101,59091:36106,59092:36103,59093:36111,59094:36109,59095:36112,59096:40782,59097:36115,59098:36045,59099:36116,59100:36118,59101:36199,59102:36205,59103:36209,59104:36211,59105:36225,59106:36249,59107:36290,59108:36286,59109:36282,59110:36303,59111:36314,59112:36310,59113:36300,59114:36315,59115:36299,59116:36330,59117:36331,59118:36319,59119:36323,59120:36348,59121:36360,59122:36361,59123:36351,59124:36381,59125:36382,59126:36368,59127:36383,59128:36418,59129:36405,59130:36400,59131:36404,59132:36426,59200:36423,59201:36425,59202:36428,59203:36432,59204:36424,59205:36441,59206:36452,59207:36448,59208:36394,59209:36451,59210:36437,59211:36470,59212:36466,59213:36476,59214:36481,59215:36487,59216:36485,59217:36484,59218:36491,59219:36490,59220:36499,59221:36497,59222:36500,59223:36505,59224:36522,59225:36513,59226:36524,59227:36528,59228:36550,59229:36529,59230:36542,59231:36549,59232:36552,59233:36555,59234:36571,59235:36579,59236:36604,59237:36603,59238:36587,59239:36606,59240:36618,59241:36613,59242:36629,59243:36626,59244:36633,59245:36627,59246:36636,59247:36639,59248:36635,59249:36620,59250:36646,59251:36659,59252:36667,59253:36665,59254:36677,59255:36674,59256:36670,59257:36684,59258:36681,59259:36678,59260:36686,59261:36695,59262:36700,59264:36706,59265:36707,59266:36708,59267:36764,59268:36767,59269:36771,59270:36781,59271:36783,59272:36791,59273:36826,59274:36837,59275:36834,59276:36842,59277:36847,59278:36999,59279:36852,59280:36869,59281:36857,59282:36858,59283:36881,59284:36885,59285:36897,59286:36877,59287:36894,59288:36886,59289:36875,59290:36903,59291:36918,59292:36917,59293:36921,59294:36856,59295:36943,59296:36944,59297:36945,59298:36946,59299:36878,59300:36937,59301:36926,59302:36950,59303:36952,59304:36958,59305:36968,59306:36975,59307:36982,59308:38568,59309:36978,59310:36994,59311:36989,59312:36993,59313:36992,59314:37002,59315:37001,59316:37007,59317:37032,59318:37039,59319:37041,59320:37045,59321:37090,59322:37092,59323:25160,59324:37083,59325:37122,59326:37138,59327:37145,59328:37170,59329:37168,59330:37194,59331:37206,59332:37208,59333:37219,59334:37221,59335:37225,59336:37235,59337:37234,59338:37259,59339:37257,59340:37250,59341:37282,59342:37291,59343:37295,59344:37290,59345:37301,59346:37300,59347:37306,59348:37312,59349:37313,59350:37321,59351:37323,59352:37328,59353:37334,59354:37343,59355:37345,59356:37339,59357:37372,59358:37365,59359:37366,59360:37406,59361:37375,59362:37396,59363:37420,59364:37397,59365:37393,59366:37470,59367:37463,59368:37445,59369:37449,59370:37476,59371:37448,59372:37525,59373:37439,59374:37451,59375:37456,59376:37532,59377:37526,59378:37523,59379:37531,59380:37466,59381:37583,59382:37561,59383:37559,59384:37609,59385:37647,59386:37626,59387:37700,59388:37678,59456:37657,59457:37666,59458:37658,59459:37667,59460:37690,59461:37685,59462:37691,59463:37724,59464:37728,59465:37756,59466:37742,59467:37718,59468:37808,59469:37804,59470:37805,59471:37780,59472:37817,59473:37846,59474:37847,59475:37864,59476:37861,59477:37848,59478:37827,59479:37853,59480:37840,59481:37832,59482:37860,59483:37914,59484:37908,59485:37907,59486:37891,59487:37895,59488:37904,59489:37942,59490:37931,59491:37941,59492:37921,59493:37946,59494:37953,59495:37970,59496:37956,59497:37979,59498:37984,59499:37986,59500:37982,59501:37994,59502:37417,59503:38e3,59504:38005,59505:38007,59506:38013,59507:37978,59508:38012,59509:38014,59510:38017,59511:38015,59512:38274,59513:38279,59514:38282,59515:38292,59516:38294,59517:38296,59518:38297,59520:38304,59521:38312,59522:38311,59523:38317,59524:38332,59525:38331,59526:38329,59527:38334,59528:38346,59529:28662,59530:38339,59531:38349,59532:38348,59533:38357,59534:38356,59535:38358,59536:38364,59537:38369,59538:38373,59539:38370,59540:38433,59541:38440,59542:38446,59543:38447,59544:38466,59545:38476,59546:38479,59547:38475,59548:38519,59549:38492,59550:38494,59551:38493,59552:38495,59553:38502,59554:38514,59555:38508,59556:38541,59557:38552,59558:38549,59559:38551,59560:38570,59561:38567,59562:38577,59563:38578,59564:38576,59565:38580,59566:38582,59567:38584,59568:38585,59569:38606,59570:38603,59571:38601,59572:38605,59573:35149,59574:38620,59575:38669,59576:38613,59577:38649,59578:38660,59579:38662,59580:38664,59581:38675,59582:38670,59583:38673,59584:38671,59585:38678,59586:38681,59587:38692,59588:38698,59589:38704,59590:38713,59591:38717,59592:38718,59593:38724,59594:38726,59595:38728,59596:38722,59597:38729,59598:38748,59599:38752,59600:38756,59601:38758,59602:38760,59603:21202,59604:38763,59605:38769,59606:38777,59607:38789,59608:38780,59609:38785,59610:38778,59611:38790,59612:38795,59613:38799,59614:38800,59615:38812,59616:38824,59617:38822,59618:38819,59619:38835,59620:38836,59621:38851,59622:38854,59623:38856,59624:38859,59625:38876,59626:38893,59627:40783,59628:38898,59629:31455,59630:38902,59631:38901,59632:38927,59633:38924,59634:38968,59635:38948,59636:38945,59637:38967,59638:38973,59639:38982,59640:38991,59641:38987,59642:39019,59643:39023,59644:39024,59712:39025,59713:39028,59714:39027,59715:39082,59716:39087,59717:39089,59718:39094,59719:39108,59720:39107,59721:39110,59722:39145,59723:39147,59724:39171,59725:39177,59726:39186,59727:39188,59728:39192,59729:39201,59730:39197,59731:39198,59732:39204,59733:39200,59734:39212,59735:39214,59736:39229,59737:39230,59738:39234,59739:39241,59740:39237,59741:39248,59742:39243,59743:39249,59744:39250,59745:39244,59746:39253,59747:39319,59748:39320,59749:39333,59750:39341,59751:39342,59752:39356,59753:39391,59754:39387,59755:39389,59756:39384,59757:39377,59758:39405,59759:39406,59760:39409,59761:39410,59762:39419,59763:39416,59764:39425,59765:39439,59766:39429,59767:39394,59768:39449,59769:39467,59770:39479,59771:39493,59772:39490,59773:39488,59774:39491,59776:39486,59777:39509,59778:39501,59779:39515,59780:39511,59781:39519,59782:39522,59783:39525,59784:39524,59785:39529,59786:39531,59787:39530,59788:39597,59789:39600,59790:39612,59791:39616,59792:39631,59793:39633,59794:39635,59795:39636,59796:39646,59797:39647,59798:39650,59799:39651,59800:39654,59801:39663,59802:39659,59803:39662,59804:39668,59805:39665,59806:39671,59807:39675,59808:39686,59809:39704,59810:39706,59811:39711,59812:39714,59813:39715,59814:39717,59815:39719,59816:39720,59817:39721,59818:39722,59819:39726,59820:39727,59821:39730,59822:39748,59823:39747,59824:39759,59825:39757,59826:39758,59827:39761,59828:39768,59829:39796,59830:39827,59831:39811,59832:39825,59833:39830,59834:39831,59835:39839,59836:39840,59837:39848,59838:39860,59839:39872,59840:39882,59841:39865,59842:39878,59843:39887,59844:39889,59845:39890,59846:39907,59847:39906,59848:39908,59849:39892,59850:39905,59851:39994,59852:39922,59853:39921,59854:39920,59855:39957,59856:39956,59857:39945,59858:39955,59859:39948,59860:39942,59861:39944,59862:39954,59863:39946,59864:39940,59865:39982,59866:39963,59867:39973,59868:39972,59869:39969,59870:39984,59871:40007,59872:39986,59873:40006,59874:39998,59875:40026,59876:40032,59877:40039,59878:40054,59879:40056,59880:40167,59881:40172,59882:40176,59883:40201,59884:40200,59885:40171,59886:40195,59887:40198,59888:40234,59889:40230,59890:40367,59891:40227,59892:40223,59893:40260,59894:40213,59895:40210,59896:40257,59897:40255,59898:40254,59899:40262,59900:40264,59968:40285,59969:40286,59970:40292,59971:40273,59972:40272,59973:40281,59974:40306,59975:40329,59976:40327,59977:40363,59978:40303,59979:40314,59980:40346,59981:40356,59982:40361,59983:40370,59984:40388,59985:40385,59986:40379,59987:40376,59988:40378,59989:40390,59990:40399,59991:40386,59992:40409,59993:40403,59994:40440,59995:40422,59996:40429,59997:40431,59998:40445,59999:40474,6e4:40475,60001:40478,60002:40565,60003:40569,60004:40573,60005:40577,60006:40584,60007:40587,60008:40588,60009:40594,60010:40597,60011:40593,60012:40605,60013:40613,60014:40617,60015:40632,60016:40618,60017:40621,60018:38753,60019:40652,60020:40654,60021:40655,60022:40656,60023:40660,60024:40668,60025:40670,60026:40669,60027:40672,60028:40677,60029:40680,60030:40687,60032:40692,60033:40694,60034:40695,60035:40697,60036:40699,60037:40700,60038:40701,60039:40711,60040:40712,60041:30391,60042:40725,60043:40737,60044:40748,60045:40766,60046:40778,60047:40786,60048:40788,60049:40803,60050:40799,60051:40800,60052:40801,60053:40806,60054:40807,60055:40812,60056:40810,60057:40823,60058:40818,60059:40822,60060:40853,60061:40860,60062:40864,60063:22575,60064:27079,60065:36953,60066:29796,60067:20956,60068:29081}}),(function(t,n,s){Object.defineProperty(n,"__esModule",{value:!0});var r=s(1),a=s(2);function o(d,u,p,E){var A;u.degree()<p.degree()&&(A=[p,u],u=A[0],p=A[1]);for(var f=u,m=p,_=d.zero,b=d.one;m.degree()>=E/2;){var C=f,D=_;if(f=m,_=b,f.isZero())return null;m=C;for(var v=d.zero,h=f.getCoefficient(f.degree()),g=d.inverse(h);m.degree()>=f.degree()&&!m.isZero();){var B=m.degree()-f.degree(),M=d.multiply(m.getCoefficient(m.degree()),g);v=v.addOrSubtract(d.buildMonomial(B,M)),m=m.addOrSubtract(f.multiplyByMonomial(B,M))}if(b=v.multiplyPoly(_).addOrSubtract(D),m.degree()>=f.degree())return null}var y=b.getCoefficient(0);if(y===0)return null;var w=d.inverse(y);return[b.multiply(w),m.multiply(w)]}function x(d,u){var p=u.degree();if(p===1)return[u.getCoefficient(1)];for(var E=new Array(p),A=0,f=1;f<d.size&&A<p;f++)u.evaluateAt(f)===0&&(E[A]=d.inverse(f),A++);return A!==p?null:E}function c(d,u,p){for(var E=p.length,A=new Array(E),f=0;f<E;f++){for(var m=d.inverse(p[f]),_=1,b=0;b<E;b++)f!==b&&(_=d.multiply(_,r.addOrSubtractGF(1,d.multiply(p[b],m))));A[f]=d.multiply(u.evaluateAt(m),d.inverse(_)),d.generatorBase!==0&&(A[f]=d.multiply(A[f],m))}return A}function l(d,u){var p=new Uint8ClampedArray(d.length);p.set(d);for(var E=new r.default(285,256,0),A=new a.default(E,p),f=new Uint8ClampedArray(u),m=!1,_=0;_<u;_++){var b=A.evaluateAt(E.exp(_+E.generatorBase));f[f.length-1-_]=b,b!==0&&(m=!0)}if(!m)return p;var C=new a.default(E,f),D=o(E,E.buildMonomial(u,1),C,u);if(D===null)return null;var v=x(E,D[0]);if(v==null)return null;for(var h=c(E,D[1],v),g=0;g<v.length;g++){var B=p.length-1-E.log(v[g]);if(B<0)return null;p[B]=r.addOrSubtractGF(p[B],h[g])}return p}n.decode=l}),(function(t,n,s){Object.defineProperty(n,"__esModule",{value:!0}),n.VERSIONS=[{infoBits:null,versionNumber:1,alignmentPatternCenters:[],errorCorrectionLevels:[{ecCodewordsPerBlock:7,ecBlocks:[{numBlocks:1,dataCodewordsPerBlock:19}]},{ecCodewordsPerBlock:10,ecBlocks:[{numBlocks:1,dataCodewordsPerBlock:16}]},{ecCodewordsPerBlock:13,ecBlocks:[{numBlocks:1,dataCodewordsPerBlock:13}]},{ecCodewordsPerBlock:17,ecBlocks:[{numBlocks:1,dataCodewordsPerBlock:9}]}]},{infoBits:null,versionNumber:2,alignmentPatternCenters:[6,18],errorCorrectionLevels:[{ecCodewordsPerBlock:10,ecBlocks:[{numBlocks:1,dataCodewordsPerBlock:34}]},{ecCodewordsPerBlock:16,ecBlocks:[{numBlocks:1,dataCodewordsPerBlock:28}]},{ecCodewordsPerBlock:22,ecBlocks:[{numBlocks:1,dataCodewordsPerBlock:22}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:1,dataCodewordsPerBlock:16}]}]},{infoBits:null,versionNumber:3,alignmentPatternCenters:[6,22],errorCorrectionLevels:[{ecCodewordsPerBlock:15,ecBlocks:[{numBlocks:1,dataCodewordsPerBlock:55}]},{ecCodewordsPerBlock:26,ecBlocks:[{numBlocks:1,dataCodewordsPerBlock:44}]},{ecCodewordsPerBlock:18,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:17}]},{ecCodewordsPerBlock:22,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:13}]}]},{infoBits:null,versionNumber:4,alignmentPatternCenters:[6,26],errorCorrectionLevels:[{ecCodewordsPerBlock:20,ecBlocks:[{numBlocks:1,dataCodewordsPerBlock:80}]},{ecCodewordsPerBlock:18,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:32}]},{ecCodewordsPerBlock:26,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:24}]},{ecCodewordsPerBlock:16,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:9}]}]},{infoBits:null,versionNumber:5,alignmentPatternCenters:[6,30],errorCorrectionLevels:[{ecCodewordsPerBlock:26,ecBlocks:[{numBlocks:1,dataCodewordsPerBlock:108}]},{ecCodewordsPerBlock:24,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:43}]},{ecCodewordsPerBlock:18,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:15},{numBlocks:2,dataCodewordsPerBlock:16}]},{ecCodewordsPerBlock:22,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:11},{numBlocks:2,dataCodewordsPerBlock:12}]}]},{infoBits:null,versionNumber:6,alignmentPatternCenters:[6,34],errorCorrectionLevels:[{ecCodewordsPerBlock:18,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:68}]},{ecCodewordsPerBlock:16,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:27}]},{ecCodewordsPerBlock:24,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:19}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:15}]}]},{infoBits:31892,versionNumber:7,alignmentPatternCenters:[6,22,38],errorCorrectionLevels:[{ecCodewordsPerBlock:20,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:78}]},{ecCodewordsPerBlock:18,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:31}]},{ecCodewordsPerBlock:18,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:14},{numBlocks:4,dataCodewordsPerBlock:15}]},{ecCodewordsPerBlock:26,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:13},{numBlocks:1,dataCodewordsPerBlock:14}]}]},{infoBits:34236,versionNumber:8,alignmentPatternCenters:[6,24,42],errorCorrectionLevels:[{ecCodewordsPerBlock:24,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:97}]},{ecCodewordsPerBlock:22,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:38},{numBlocks:2,dataCodewordsPerBlock:39}]},{ecCodewordsPerBlock:22,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:18},{numBlocks:2,dataCodewordsPerBlock:19}]},{ecCodewordsPerBlock:26,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:14},{numBlocks:2,dataCodewordsPerBlock:15}]}]},{infoBits:39577,versionNumber:9,alignmentPatternCenters:[6,26,46],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:116}]},{ecCodewordsPerBlock:22,ecBlocks:[{numBlocks:3,dataCodewordsPerBlock:36},{numBlocks:2,dataCodewordsPerBlock:37}]},{ecCodewordsPerBlock:20,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:16},{numBlocks:4,dataCodewordsPerBlock:17}]},{ecCodewordsPerBlock:24,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:12},{numBlocks:4,dataCodewordsPerBlock:13}]}]},{infoBits:42195,versionNumber:10,alignmentPatternCenters:[6,28,50],errorCorrectionLevels:[{ecCodewordsPerBlock:18,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:68},{numBlocks:2,dataCodewordsPerBlock:69}]},{ecCodewordsPerBlock:26,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:43},{numBlocks:1,dataCodewordsPerBlock:44}]},{ecCodewordsPerBlock:24,ecBlocks:[{numBlocks:6,dataCodewordsPerBlock:19},{numBlocks:2,dataCodewordsPerBlock:20}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:6,dataCodewordsPerBlock:15},{numBlocks:2,dataCodewordsPerBlock:16}]}]},{infoBits:48118,versionNumber:11,alignmentPatternCenters:[6,30,54],errorCorrectionLevels:[{ecCodewordsPerBlock:20,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:81}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:1,dataCodewordsPerBlock:50},{numBlocks:4,dataCodewordsPerBlock:51}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:22},{numBlocks:4,dataCodewordsPerBlock:23}]},{ecCodewordsPerBlock:24,ecBlocks:[{numBlocks:3,dataCodewordsPerBlock:12},{numBlocks:8,dataCodewordsPerBlock:13}]}]},{infoBits:51042,versionNumber:12,alignmentPatternCenters:[6,32,58],errorCorrectionLevels:[{ecCodewordsPerBlock:24,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:92},{numBlocks:2,dataCodewordsPerBlock:93}]},{ecCodewordsPerBlock:22,ecBlocks:[{numBlocks:6,dataCodewordsPerBlock:36},{numBlocks:2,dataCodewordsPerBlock:37}]},{ecCodewordsPerBlock:26,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:20},{numBlocks:6,dataCodewordsPerBlock:21}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:7,dataCodewordsPerBlock:14},{numBlocks:4,dataCodewordsPerBlock:15}]}]},{infoBits:55367,versionNumber:13,alignmentPatternCenters:[6,34,62],errorCorrectionLevels:[{ecCodewordsPerBlock:26,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:107}]},{ecCodewordsPerBlock:22,ecBlocks:[{numBlocks:8,dataCodewordsPerBlock:37},{numBlocks:1,dataCodewordsPerBlock:38}]},{ecCodewordsPerBlock:24,ecBlocks:[{numBlocks:8,dataCodewordsPerBlock:20},{numBlocks:4,dataCodewordsPerBlock:21}]},{ecCodewordsPerBlock:22,ecBlocks:[{numBlocks:12,dataCodewordsPerBlock:11},{numBlocks:4,dataCodewordsPerBlock:12}]}]},{infoBits:58893,versionNumber:14,alignmentPatternCenters:[6,26,46,66],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:3,dataCodewordsPerBlock:115},{numBlocks:1,dataCodewordsPerBlock:116}]},{ecCodewordsPerBlock:24,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:40},{numBlocks:5,dataCodewordsPerBlock:41}]},{ecCodewordsPerBlock:20,ecBlocks:[{numBlocks:11,dataCodewordsPerBlock:16},{numBlocks:5,dataCodewordsPerBlock:17}]},{ecCodewordsPerBlock:24,ecBlocks:[{numBlocks:11,dataCodewordsPerBlock:12},{numBlocks:5,dataCodewordsPerBlock:13}]}]},{infoBits:63784,versionNumber:15,alignmentPatternCenters:[6,26,48,70],errorCorrectionLevels:[{ecCodewordsPerBlock:22,ecBlocks:[{numBlocks:5,dataCodewordsPerBlock:87},{numBlocks:1,dataCodewordsPerBlock:88}]},{ecCodewordsPerBlock:24,ecBlocks:[{numBlocks:5,dataCodewordsPerBlock:41},{numBlocks:5,dataCodewordsPerBlock:42}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:5,dataCodewordsPerBlock:24},{numBlocks:7,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:24,ecBlocks:[{numBlocks:11,dataCodewordsPerBlock:12},{numBlocks:7,dataCodewordsPerBlock:13}]}]},{infoBits:68472,versionNumber:16,alignmentPatternCenters:[6,26,50,74],errorCorrectionLevels:[{ecCodewordsPerBlock:24,ecBlocks:[{numBlocks:5,dataCodewordsPerBlock:98},{numBlocks:1,dataCodewordsPerBlock:99}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:7,dataCodewordsPerBlock:45},{numBlocks:3,dataCodewordsPerBlock:46}]},{ecCodewordsPerBlock:24,ecBlocks:[{numBlocks:15,dataCodewordsPerBlock:19},{numBlocks:2,dataCodewordsPerBlock:20}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:3,dataCodewordsPerBlock:15},{numBlocks:13,dataCodewordsPerBlock:16}]}]},{infoBits:70749,versionNumber:17,alignmentPatternCenters:[6,30,54,78],errorCorrectionLevels:[{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:1,dataCodewordsPerBlock:107},{numBlocks:5,dataCodewordsPerBlock:108}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:10,dataCodewordsPerBlock:46},{numBlocks:1,dataCodewordsPerBlock:47}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:1,dataCodewordsPerBlock:22},{numBlocks:15,dataCodewordsPerBlock:23}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:14},{numBlocks:17,dataCodewordsPerBlock:15}]}]},{infoBits:76311,versionNumber:18,alignmentPatternCenters:[6,30,56,82],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:5,dataCodewordsPerBlock:120},{numBlocks:1,dataCodewordsPerBlock:121}]},{ecCodewordsPerBlock:26,ecBlocks:[{numBlocks:9,dataCodewordsPerBlock:43},{numBlocks:4,dataCodewordsPerBlock:44}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:17,dataCodewordsPerBlock:22},{numBlocks:1,dataCodewordsPerBlock:23}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:14},{numBlocks:19,dataCodewordsPerBlock:15}]}]},{infoBits:79154,versionNumber:19,alignmentPatternCenters:[6,30,58,86],errorCorrectionLevels:[{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:3,dataCodewordsPerBlock:113},{numBlocks:4,dataCodewordsPerBlock:114}]},{ecCodewordsPerBlock:26,ecBlocks:[{numBlocks:3,dataCodewordsPerBlock:44},{numBlocks:11,dataCodewordsPerBlock:45}]},{ecCodewordsPerBlock:26,ecBlocks:[{numBlocks:17,dataCodewordsPerBlock:21},{numBlocks:4,dataCodewordsPerBlock:22}]},{ecCodewordsPerBlock:26,ecBlocks:[{numBlocks:9,dataCodewordsPerBlock:13},{numBlocks:16,dataCodewordsPerBlock:14}]}]},{infoBits:84390,versionNumber:20,alignmentPatternCenters:[6,34,62,90],errorCorrectionLevels:[{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:3,dataCodewordsPerBlock:107},{numBlocks:5,dataCodewordsPerBlock:108}]},{ecCodewordsPerBlock:26,ecBlocks:[{numBlocks:3,dataCodewordsPerBlock:41},{numBlocks:13,dataCodewordsPerBlock:42}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:15,dataCodewordsPerBlock:24},{numBlocks:5,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:15,dataCodewordsPerBlock:15},{numBlocks:10,dataCodewordsPerBlock:16}]}]},{infoBits:87683,versionNumber:21,alignmentPatternCenters:[6,28,50,72,94],errorCorrectionLevels:[{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:116},{numBlocks:4,dataCodewordsPerBlock:117}]},{ecCodewordsPerBlock:26,ecBlocks:[{numBlocks:17,dataCodewordsPerBlock:42}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:17,dataCodewordsPerBlock:22},{numBlocks:6,dataCodewordsPerBlock:23}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:19,dataCodewordsPerBlock:16},{numBlocks:6,dataCodewordsPerBlock:17}]}]},{infoBits:92361,versionNumber:22,alignmentPatternCenters:[6,26,50,74,98],errorCorrectionLevels:[{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:111},{numBlocks:7,dataCodewordsPerBlock:112}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:17,dataCodewordsPerBlock:46}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:7,dataCodewordsPerBlock:24},{numBlocks:16,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:24,ecBlocks:[{numBlocks:34,dataCodewordsPerBlock:13}]}]},{infoBits:96236,versionNumber:23,alignmentPatternCenters:[6,30,54,74,102],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:121},{numBlocks:5,dataCodewordsPerBlock:122}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:47},{numBlocks:14,dataCodewordsPerBlock:48}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:11,dataCodewordsPerBlock:24},{numBlocks:14,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:16,dataCodewordsPerBlock:15},{numBlocks:14,dataCodewordsPerBlock:16}]}]},{infoBits:102084,versionNumber:24,alignmentPatternCenters:[6,28,54,80,106],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:6,dataCodewordsPerBlock:117},{numBlocks:4,dataCodewordsPerBlock:118}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:6,dataCodewordsPerBlock:45},{numBlocks:14,dataCodewordsPerBlock:46}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:11,dataCodewordsPerBlock:24},{numBlocks:16,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:30,dataCodewordsPerBlock:16},{numBlocks:2,dataCodewordsPerBlock:17}]}]},{infoBits:102881,versionNumber:25,alignmentPatternCenters:[6,32,58,84,110],errorCorrectionLevels:[{ecCodewordsPerBlock:26,ecBlocks:[{numBlocks:8,dataCodewordsPerBlock:106},{numBlocks:4,dataCodewordsPerBlock:107}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:8,dataCodewordsPerBlock:47},{numBlocks:13,dataCodewordsPerBlock:48}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:7,dataCodewordsPerBlock:24},{numBlocks:22,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:22,dataCodewordsPerBlock:15},{numBlocks:13,dataCodewordsPerBlock:16}]}]},{infoBits:110507,versionNumber:26,alignmentPatternCenters:[6,30,58,86,114],errorCorrectionLevels:[{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:10,dataCodewordsPerBlock:114},{numBlocks:2,dataCodewordsPerBlock:115}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:19,dataCodewordsPerBlock:46},{numBlocks:4,dataCodewordsPerBlock:47}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:28,dataCodewordsPerBlock:22},{numBlocks:6,dataCodewordsPerBlock:23}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:33,dataCodewordsPerBlock:16},{numBlocks:4,dataCodewordsPerBlock:17}]}]},{infoBits:110734,versionNumber:27,alignmentPatternCenters:[6,34,62,90,118],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:8,dataCodewordsPerBlock:122},{numBlocks:4,dataCodewordsPerBlock:123}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:22,dataCodewordsPerBlock:45},{numBlocks:3,dataCodewordsPerBlock:46}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:8,dataCodewordsPerBlock:23},{numBlocks:26,dataCodewordsPerBlock:24}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:12,dataCodewordsPerBlock:15},{numBlocks:28,dataCodewordsPerBlock:16}]}]},{infoBits:117786,versionNumber:28,alignmentPatternCenters:[6,26,50,74,98,122],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:3,dataCodewordsPerBlock:117},{numBlocks:10,dataCodewordsPerBlock:118}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:3,dataCodewordsPerBlock:45},{numBlocks:23,dataCodewordsPerBlock:46}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:24},{numBlocks:31,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:11,dataCodewordsPerBlock:15},{numBlocks:31,dataCodewordsPerBlock:16}]}]},{infoBits:119615,versionNumber:29,alignmentPatternCenters:[6,30,54,78,102,126],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:7,dataCodewordsPerBlock:116},{numBlocks:7,dataCodewordsPerBlock:117}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:21,dataCodewordsPerBlock:45},{numBlocks:7,dataCodewordsPerBlock:46}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:1,dataCodewordsPerBlock:23},{numBlocks:37,dataCodewordsPerBlock:24}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:19,dataCodewordsPerBlock:15},{numBlocks:26,dataCodewordsPerBlock:16}]}]},{infoBits:126325,versionNumber:30,alignmentPatternCenters:[6,26,52,78,104,130],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:5,dataCodewordsPerBlock:115},{numBlocks:10,dataCodewordsPerBlock:116}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:19,dataCodewordsPerBlock:47},{numBlocks:10,dataCodewordsPerBlock:48}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:15,dataCodewordsPerBlock:24},{numBlocks:25,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:23,dataCodewordsPerBlock:15},{numBlocks:25,dataCodewordsPerBlock:16}]}]},{infoBits:127568,versionNumber:31,alignmentPatternCenters:[6,30,56,82,108,134],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:13,dataCodewordsPerBlock:115},{numBlocks:3,dataCodewordsPerBlock:116}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:46},{numBlocks:29,dataCodewordsPerBlock:47}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:42,dataCodewordsPerBlock:24},{numBlocks:1,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:23,dataCodewordsPerBlock:15},{numBlocks:28,dataCodewordsPerBlock:16}]}]},{infoBits:133589,versionNumber:32,alignmentPatternCenters:[6,34,60,86,112,138],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:17,dataCodewordsPerBlock:115}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:10,dataCodewordsPerBlock:46},{numBlocks:23,dataCodewordsPerBlock:47}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:10,dataCodewordsPerBlock:24},{numBlocks:35,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:19,dataCodewordsPerBlock:15},{numBlocks:35,dataCodewordsPerBlock:16}]}]},{infoBits:136944,versionNumber:33,alignmentPatternCenters:[6,30,58,86,114,142],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:17,dataCodewordsPerBlock:115},{numBlocks:1,dataCodewordsPerBlock:116}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:14,dataCodewordsPerBlock:46},{numBlocks:21,dataCodewordsPerBlock:47}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:29,dataCodewordsPerBlock:24},{numBlocks:19,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:11,dataCodewordsPerBlock:15},{numBlocks:46,dataCodewordsPerBlock:16}]}]},{infoBits:141498,versionNumber:34,alignmentPatternCenters:[6,34,62,90,118,146],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:13,dataCodewordsPerBlock:115},{numBlocks:6,dataCodewordsPerBlock:116}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:14,dataCodewordsPerBlock:46},{numBlocks:23,dataCodewordsPerBlock:47}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:44,dataCodewordsPerBlock:24},{numBlocks:7,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:59,dataCodewordsPerBlock:16},{numBlocks:1,dataCodewordsPerBlock:17}]}]},{infoBits:145311,versionNumber:35,alignmentPatternCenters:[6,30,54,78,102,126,150],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:12,dataCodewordsPerBlock:121},{numBlocks:7,dataCodewordsPerBlock:122}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:12,dataCodewordsPerBlock:47},{numBlocks:26,dataCodewordsPerBlock:48}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:39,dataCodewordsPerBlock:24},{numBlocks:14,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:22,dataCodewordsPerBlock:15},{numBlocks:41,dataCodewordsPerBlock:16}]}]},{infoBits:150283,versionNumber:36,alignmentPatternCenters:[6,24,50,76,102,128,154],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:6,dataCodewordsPerBlock:121},{numBlocks:14,dataCodewordsPerBlock:122}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:6,dataCodewordsPerBlock:47},{numBlocks:34,dataCodewordsPerBlock:48}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:46,dataCodewordsPerBlock:24},{numBlocks:10,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:15},{numBlocks:64,dataCodewordsPerBlock:16}]}]},{infoBits:152622,versionNumber:37,alignmentPatternCenters:[6,28,54,80,106,132,158],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:17,dataCodewordsPerBlock:122},{numBlocks:4,dataCodewordsPerBlock:123}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:29,dataCodewordsPerBlock:46},{numBlocks:14,dataCodewordsPerBlock:47}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:49,dataCodewordsPerBlock:24},{numBlocks:10,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:24,dataCodewordsPerBlock:15},{numBlocks:46,dataCodewordsPerBlock:16}]}]},{infoBits:158308,versionNumber:38,alignmentPatternCenters:[6,32,58,84,110,136,162],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:122},{numBlocks:18,dataCodewordsPerBlock:123}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:13,dataCodewordsPerBlock:46},{numBlocks:32,dataCodewordsPerBlock:47}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:48,dataCodewordsPerBlock:24},{numBlocks:14,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:42,dataCodewordsPerBlock:15},{numBlocks:32,dataCodewordsPerBlock:16}]}]},{infoBits:161089,versionNumber:39,alignmentPatternCenters:[6,26,54,82,110,138,166],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:20,dataCodewordsPerBlock:117},{numBlocks:4,dataCodewordsPerBlock:118}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:40,dataCodewordsPerBlock:47},{numBlocks:7,dataCodewordsPerBlock:48}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:43,dataCodewordsPerBlock:24},{numBlocks:22,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:10,dataCodewordsPerBlock:15},{numBlocks:67,dataCodewordsPerBlock:16}]}]},{infoBits:167017,versionNumber:40,alignmentPatternCenters:[6,30,58,86,114,142,170],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:19,dataCodewordsPerBlock:118},{numBlocks:6,dataCodewordsPerBlock:119}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:18,dataCodewordsPerBlock:47},{numBlocks:31,dataCodewordsPerBlock:48}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:34,dataCodewordsPerBlock:24},{numBlocks:34,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:20,dataCodewordsPerBlock:15},{numBlocks:61,dataCodewordsPerBlock:16}]}]}]}),(function(t,n,s){Object.defineProperty(n,"__esModule",{value:!0});var r=s(0);function a(l,d,u,p){var E=l.x-d.x+u.x-p.x,A=l.y-d.y+u.y-p.y;if(E===0&&A===0)return{a11:d.x-l.x,a12:d.y-l.y,a13:0,a21:u.x-d.x,a22:u.y-d.y,a23:0,a31:l.x,a32:l.y,a33:1};var f=d.x-u.x,m=p.x-u.x,_=d.y-u.y,b=p.y-u.y,C=f*b-m*_,D=(E*b-m*A)/C,v=(f*A-E*_)/C;return{a11:d.x-l.x+D*d.x,a12:d.y-l.y+D*d.y,a13:D,a21:p.x-l.x+v*p.x,a22:p.y-l.y+v*p.y,a23:v,a31:l.x,a32:l.y,a33:1}}function o(l,d,u,p){var E=a(l,d,u,p);return{a11:E.a22*E.a33-E.a23*E.a32,a12:E.a13*E.a32-E.a12*E.a33,a13:E.a12*E.a23-E.a13*E.a22,a21:E.a23*E.a31-E.a21*E.a33,a22:E.a11*E.a33-E.a13*E.a31,a23:E.a13*E.a21-E.a11*E.a23,a31:E.a21*E.a32-E.a22*E.a31,a32:E.a12*E.a31-E.a11*E.a32,a33:E.a11*E.a22-E.a12*E.a21}}function x(l,d){return{a11:l.a11*d.a11+l.a21*d.a12+l.a31*d.a13,a12:l.a12*d.a11+l.a22*d.a12+l.a32*d.a13,a13:l.a13*d.a11+l.a23*d.a12+l.a33*d.a13,a21:l.a11*d.a21+l.a21*d.a22+l.a31*d.a23,a22:l.a12*d.a21+l.a22*d.a22+l.a32*d.a23,a23:l.a13*d.a21+l.a23*d.a22+l.a33*d.a23,a31:l.a11*d.a31+l.a21*d.a32+l.a31*d.a33,a32:l.a12*d.a31+l.a22*d.a32+l.a32*d.a33,a33:l.a13*d.a31+l.a23*d.a32+l.a33*d.a33}}function c(l,d){for(var u=o({x:3.5,y:3.5},{x:d.dimension-3.5,y:3.5},{x:d.dimension-6.5,y:d.dimension-6.5},{x:3.5,y:d.dimension-3.5}),p=a(d.topLeft,d.topRight,d.alignmentPattern,d.bottomLeft),E=x(p,u),A=r.BitMatrix.createEmpty(d.dimension,d.dimension),f=function(v,h){var g=E.a13*v+E.a23*h+E.a33;return{x:(E.a11*v+E.a21*h+E.a31)/g,y:(E.a12*v+E.a22*h+E.a32)/g}},m=0;m<d.dimension;m++)for(var _=0;_<d.dimension;_++){var b=_+.5,C=m+.5,D=f(b,C);A.set(_,m,l.get(Math.floor(D.x),Math.floor(D.y)))}return{matrix:A,mappingFunction:f}}n.extract=c}),(function(t,n,s){Object.defineProperty(n,"__esModule",{value:!0});var r=4,a=.5,o=1.5,x=function(b,C){return Math.sqrt(Math.pow(C.x-b.x,2)+Math.pow(C.y-b.y,2))};function c(b){return b.reduce(function(C,D){return C+D})}function l(b,C,D){var v,h,g,B,M=x(b,C),y=x(C,D),w=x(b,D),R,T,I;return y>=M&&y>=w?(v=[C,b,D],R=v[0],T=v[1],I=v[2]):w>=y&&w>=M?(h=[b,C,D],R=h[0],T=h[1],I=h[2]):(g=[b,D,C],R=g[0],T=g[1],I=g[2]),(I.x-T.x)*(R.y-T.y)-(I.y-T.y)*(R.x-T.x)<0&&(B=[I,R],R=B[0],I=B[1]),{bottomLeft:R,topLeft:T,topRight:I}}function d(b,C,D,v){var h=(c(p(b,D,v,5))/7+c(p(b,C,v,5))/7+c(p(D,b,v,5))/7+c(p(C,b,v,5))/7)/4;if(h<1)throw new Error("Invalid module size");var g=Math.round(x(b,C)/h),B=Math.round(x(b,D)/h),M=Math.floor((g+B)/2)+7;switch(M%4){case 0:M++;break;case 2:M--;break}return{dimension:M,moduleSize:h}}function u(b,C,D,v){var h=[{x:Math.floor(b.x),y:Math.floor(b.y)}],g=Math.abs(C.y-b.y)>Math.abs(C.x-b.x),B,M,y,w;g?(B=Math.floor(b.y),M=Math.floor(b.x),y=Math.floor(C.y),w=Math.floor(C.x)):(B=Math.floor(b.x),M=Math.floor(b.y),y=Math.floor(C.x),w=Math.floor(C.y));for(var R=Math.abs(y-B),T=Math.abs(w-M),I=Math.floor(-R/2),z=B<y?1:-1,L=M<w?1:-1,J=!0,$=B,W=M;$!==y+z;$+=z){var V=g?W:$,re=g?$:W;if(D.get(V,re)!==J&&(J=!J,h.push({x:V,y:re}),h.length===v+1))break;if(I+=T,I>0){if(W===w)break;W+=L,I-=R}}for(var ue=[],G=0;G<v;G++)h[G]&&h[G+1]?ue.push(x(h[G],h[G+1])):ue.push(0);return ue}function p(b,C,D,v){var h,g=C.y-b.y,B=C.x-b.x,M=u(b,C,D,Math.ceil(v/2)),y=u(b,{x:b.x-B,y:b.y-g},D,Math.ceil(v/2)),w=M.shift()+y.shift()-1;return(h=y.concat(w)).concat.apply(h,M)}function E(b,C){var D=c(b)/c(C),v=0;return C.forEach(function(h,g){v+=Math.pow(b[g]-h*D,2)}),{averageSize:D,error:v}}function A(b,C,D){try{var v=p(b,{x:-1,y:b.y},D,C.length),h=p(b,{x:b.x,y:-1},D,C.length),g={x:Math.max(0,b.x-b.y)-1,y:Math.max(0,b.y-b.x)-1},B=p(b,g,D,C.length),M={x:Math.min(D.width,b.x+b.y)+1,y:Math.min(D.height,b.y+b.x)+1},y=p(b,M,D,C.length),w=E(v,C),R=E(h,C),T=E(B,C),I=E(y,C),z=Math.sqrt(w.error*w.error+R.error*R.error+T.error*T.error+I.error*I.error),L=(w.averageSize+R.averageSize+T.averageSize+I.averageSize)/4,J=(Math.pow(w.averageSize-L,2)+Math.pow(R.averageSize-L,2)+Math.pow(T.averageSize-L,2)+Math.pow(I.averageSize-L,2))/L;return z+J}catch{return 1/0}}function f(b,C){for(var D=Math.round(C.x);b.get(D,Math.round(C.y));)D--;for(var v=Math.round(C.x);b.get(v,Math.round(C.y));)v++;for(var h=(D+v)/2,g=Math.round(C.y);b.get(Math.round(h),g);)g--;for(var B=Math.round(C.y);b.get(Math.round(h),B);)B++;var M=(g+B)/2;return{x:h,y:M}}function m(b){for(var C=[],D=[],v=[],h=[],g=function(V){for(var re=0,ue=!1,G=[0,0,0,0,0],ae=function(pe){var he=b.get(pe,V);if(he===ue)re++;else{G=[G[1],G[2],G[3],G[4],re],re=1,ue=he;var Se=c(G)/7,_t=Math.abs(G[0]-Se)<Se&&Math.abs(G[1]-Se)<Se&&Math.abs(G[2]-3*Se)<3*Se&&Math.abs(G[3]-Se)<Se&&Math.abs(G[4]-Se)<Se&&!he,ke=c(G.slice(-3))/3,at=Math.abs(G[2]-ke)<ke&&Math.abs(G[3]-ke)<ke&&Math.abs(G[4]-ke)<ke&&he;if(_t){var rt=pe-G[3]-G[4],Ge=rt-G[2],pt={startX:Ge,endX:rt,y:V},mt=D.filter(function(Y){return Ge>=Y.bottom.startX&&Ge<=Y.bottom.endX||rt>=Y.bottom.startX&&Ge<=Y.bottom.endX||Ge<=Y.bottom.startX&&rt>=Y.bottom.endX&&G[2]/(Y.bottom.endX-Y.bottom.startX)<o&&G[2]/(Y.bottom.endX-Y.bottom.startX)>a});mt.length>0?mt[0].bottom=pt:D.push({top:pt,bottom:pt})}if(at){var yt=pe-G[4],k=yt-G[3],pt={startX:k,y:V,endX:yt},mt=h.filter(function(ee){return k>=ee.bottom.startX&&k<=ee.bottom.endX||yt>=ee.bottom.startX&&k<=ee.bottom.endX||k<=ee.bottom.startX&&yt>=ee.bottom.endX&&G[2]/(ee.bottom.endX-ee.bottom.startX)<o&&G[2]/(ee.bottom.endX-ee.bottom.startX)>a});mt.length>0?mt[0].bottom=pt:h.push({top:pt,bottom:pt})}}},xe=-1;xe<=b.width;xe++)ae(xe);C.push.apply(C,D.filter(function(pe){return pe.bottom.y!==V&&pe.bottom.y-pe.top.y>=2})),D=D.filter(function(pe){return pe.bottom.y===V}),v.push.apply(v,h.filter(function(pe){return pe.bottom.y!==V})),h=h.filter(function(pe){return pe.bottom.y===V})},B=0;B<=b.height;B++)g(B);C.push.apply(C,D.filter(function(V){return V.bottom.y-V.top.y>=2})),v.push.apply(v,h);var M=C.filter(function(V){return V.bottom.y-V.top.y>=2}).map(function(V){var re=(V.top.startX+V.top.endX+V.bottom.startX+V.bottom.endX)/4,ue=(V.top.y+V.bottom.y+1)/2;if(b.get(Math.round(re),Math.round(ue))){var G=[V.top.endX-V.top.startX,V.bottom.endX-V.bottom.startX,V.bottom.y-V.top.y+1],ae=c(G)/G.length,xe=A({x:Math.round(re),y:Math.round(ue)},[1,1,3,1,1],b);return{score:xe,x:re,y:ue,size:ae}}}).filter(function(V){return!!V}).sort(function(V,re){return V.score-re.score}).map(function(V,re,ue){if(re>r)return null;var G=ue.filter(function(xe,pe){return re!==pe}).map(function(xe){return{x:xe.x,y:xe.y,score:xe.score+Math.pow(xe.size-V.size,2)/V.size,size:xe.size}}).sort(function(xe,pe){return xe.score-pe.score});if(G.length<2)return null;var ae=V.score+G[0].score+G[1].score;return{points:[V].concat(G.slice(0,2)),score:ae}}).filter(function(V){return!!V}).sort(function(V,re){return V.score-re.score});if(M.length===0)return null;var y=l(M[0].points[0],M[0].points[1],M[0].points[2]),w=y.topRight,R=y.topLeft,T=y.bottomLeft,I=_(b,v,w,R,T),z=[];I&&z.push({alignmentPattern:{x:I.alignmentPattern.x,y:I.alignmentPattern.y},bottomLeft:{x:T.x,y:T.y},dimension:I.dimension,topLeft:{x:R.x,y:R.y},topRight:{x:w.x,y:w.y}});var L=f(b,w),J=f(b,R),$=f(b,T),W=_(b,v,L,J,$);return W&&z.push({alignmentPattern:{x:W.alignmentPattern.x,y:W.alignmentPattern.y},bottomLeft:{x:$.x,y:$.y},topLeft:{x:J.x,y:J.y},topRight:{x:L.x,y:L.y},dimension:W.dimension}),z.length===0?null:z}n.locate=m;function _(b,C,D,v,h){var g,B,M;try{g=d(v,D,h,b),B=g.dimension,M=g.moduleSize}catch{return null}var y={x:D.x-v.x+h.x,y:D.y-v.y+h.y},w=(x(v,h)+x(v,D))/2/M,R=1-3/w,T={x:v.x+R*(y.x-v.x),y:v.y+R*(y.y-v.y)},I=C.map(function(L){var J=(L.top.startX+L.top.endX+L.bottom.startX+L.bottom.endX)/4,$=(L.top.y+L.bottom.y+1)/2;if(b.get(Math.floor(J),Math.floor($))){var W=[L.top.endX-L.top.startX,L.bottom.endX-L.bottom.startX,L.bottom.y-L.top.y+1];c(W)/W.length;var V=A({x:Math.floor(J),y:Math.floor($)},[1,1,1],b),re=V+x({x:J,y:$},T);return{x:J,y:$,score:re}}}).filter(function(L){return!!L}).sort(function(L,J){return L.score-J.score}),z=w>=15&&I.length?I[0]:T;return{alignmentPattern:z,dimension:B}}})]).default})})(Nr)),Nr.exports}var bE=SE();const wE=FE(bE),al=["K","Q","A"],TE={K:"Kings",Q:"Queens",A:"Aces",J:"Joker"},PE=5,zo=6,hs=3;function RE(){const i=[];let e=0;for(const t of al)for(let n=0;n<6;n++)i.push({id:++e,rank:t});return i.push({id:++e,rank:"J"},{id:++e,rank:"J"}),i}const Yr=(i,e)=>i.rank===e||i.rank==="J";class LE{constructor({players:e,R:t=zs(),starter:n=0}){this.R=t,this.players=e.map(s=>({...s,hand:[],out:!1,shots:this.newShots(),shotsTaken:0})),this.starter=n,this.round=0,this.over=!1,this.log=[]}newShots(){const e=Array(zo).fill("blank");return e[this.R.int(zo)]="ghost",e}alive(){return this.players.filter(e=>!e.out)}byId(e){return this.players.find(t=>t.id===e)}nextWithCards(e){const t=this.players.length;for(let n=1;n<=t;n++){const s=(e+n)%t,r=this.players[s];if(!r.out&&r.hand.length)return s}return-1}nextAlive(e){const t=this.players.length;for(let n=1;n<=t;n++){const s=(e+n)%t;if(!this.players[s].out)return s}return e}deal(){this.round++;const e=this.R.shuffle(RE());for(const t of this.players)t.hand=t.out?[]:e.splice(0,PE);return this.tableRank=this.R.pick(al),this.players[this.starter]?.out&&(this.starter=this.nextAlive(this.starter)),this.turn=this.starter,this.last=null,this.pile=0,this.phase="play",this}options(){const e=this.players[this.turn],t=this.alive().filter(s=>s!==e&&s.hand.length),n=!!this.last&&!t.length&&this.last.by!==e.id;return{canPlay:e.hand.length>0&&!n,canCall:!!this.last&&this.last.by!==e.id,mustCall:n}}play(e,t){const n=this.players[this.turn];if(this.phase!=="play"||n.id!==e)throw new Error("Not your turn");if(!this.options().canPlay)throw new Error("You must call Liar");if(!t.length||t.length>hs)throw new Error(`Play 1 to ${hs} cards`);const s=t.map(a=>n.hand.find(o=>o.id===a));if(s.some(a=>!a))throw new Error("You don’t hold that card");n.hand=n.hand.filter(a=>!t.includes(a.id)),this.last={by:e,cards:s},this.pile+=s.length;const r=this.nextWithCards(this.turn);return this.turn=r>=0?r:this.nextAlive(this.turn),{type:"play",by:e,n:s.length,left:n.hand.length}}call(e){const t=this.players[this.turn];if(this.phase!=="play"||t.id!==e)throw new Error("Not your turn");if(!this.options().canCall)throw new Error("Nothing to call");const n=this.byId(this.last.by),s=this.last.cards.some(o=>!Yr(o,this.tableRank)),r=s?n:t,a={type:"call",caller:t.id,accused:n.id,cards:this.last.cards,tableRank:this.tableRank,lie:s,shooter:r.id};return Object.assign(a,this.shoot(r)),this.phase="reveal",this.starter=r.out?this.nextAlive(this.players.indexOf(r)):this.players.indexOf(r),this.alive().length<=1&&(this.over=!0,a.over=!0,a.winner=this.alive()[0]?.id),this.log.push(a),a}shoot(e){const t=e.shots.shift();return e.shotsTaken++,t==="ghost"&&(e.out=!0,e.hand=[]),{shot:t,shotsLeft:e.shots.length}}}const Nx={cautious:{callAt:.62,bluff:.05,dump:1},bluffer:{callAt:.72,bluff:.45,dump:2},statistician:{callAt:.55,bluff:.12,dump:2},copycat:{callAt:.6,bluff:.2,dump:1},boss:{callAt:.52,bluff:.25,dump:2}};function Ux(i,e){if(e<0||e>i)return 0;let t=1;for(let n=1;n<=e;n++)t=t*(i-e+n)/n;return t}function kE(i,e){const t=i.last.cards.length,n=e.hand.filter(c=>Yr(c,i.tableRank)).length,s=20-e.hand.length-(i.pile-t),r=Math.max(0,8-n),a=Ux(r,t)/Math.max(1,Ux(s,t));let o=1-Math.min(1,a*2.2);return i.byId(i.last.by).hand.length===0&&(o+=.12),t===3&&(o+=.1),Math.max(0,Math.min(1,o))}function IE(i,e=i.R){const t=i.players[i.turn],n=Nx[t.personality]||Nx.statistician,s=i.options();if(s.mustCall)return{action:"call"};if(s.canCall){const x=kE(i,t),c=(zo-t.shots.length)*.03;if(x>n.callAt-c||!t.hand.length)return{action:"call"}}const r=t.hand.filter(x=>Yr(x,i.tableRank)),a=t.hand.filter(x=>!Yr(x,i.tableRank));let o;if(r.length&&!(a.length&&e()<n.bluff))o=r.slice(0,Math.min(r.length,n.dump+(e()<.3?1:0),hs)),o.sort((x,c)=>(x.rank==="J")-(c.rank==="J"));else{const x=Math.min(a.length||r.length,e()<.6?1:2);o=(a.length?a:r).slice(0,Math.max(1,x)),r.length&&e()<.5&&(o=[...o.slice(0,1),r[0]])}return{action:"play",cards:o.slice(0,hs).map(x=>x.id)}}const NE=5;class UE{constructor({mode:e,seats:t,io:n,seed:s=(Date.now()^Math.random()*1e9)>>>0,timing:r={}}){this.mode=e,this.seats=t.map(a=>({...a})),this.io=n,this.R=zs(s),this.t={think:[900,1800],ready:2e4,reveal:12e3,...r},this.timers=new Set,this.over=!1}seat(e){return this.seats.find(t=>t.id===e)}isAI(e){return this.seat(e)?.kind==="ai"}humansIn(){return this.table.players.filter(e=>!this.isAI(e.id)&&!e.out).map(e=>e.id)}humans(){return this.seats.filter(e=>e.kind!=="ai"&&!e.gone).map(e=>e.id)}later(e,t){const n=setTimeout(()=>{this.timers.delete(n),this.over||t()},e);return this.timers.add(n),n}clear(e){clearTimeout(e),this.timers.delete(e)}stop(){this.over=!0;for(const e of this.timers)clearTimeout(e);this.timers.clear()}think(){const[e,t]=this.t.think;return e+this.R()*(t-e)}start(){const e=this.seats.map(n=>({id:n.id,name:n.name,personality:n.personality||"statistician"})),t=this.R.int(e.length);this.table=this.mode==="cards"?new LE({players:e,R:this.R,starter:t}):new Ho({players:e.map(n=>({...n,dice:Array.from({length:NE},()=>bs())})),rules:{wild:!0},R:this.R,starter:t}),this.io.broadcast({t:"start",mode:this.mode,seats:this.seats.map(({id:n,name:s,look:r,kind:a,personality:o})=>({id:n,name:s,look:r,ai:a==="ai",personality:o}))}),this.nextRound()}dropToAI(e){const t=this.seat(e);if(!t||t.kind==="ai")return;t.kind="ai",t.gone=!0,t.personality=t.personality||"statistician";const n=this.table?.players.find(s=>s.id===e);n&&(n.personality="statistician"),this.io.broadcast({t:"note",text:`${t.name} left. An AI regular takes their seat.`}),this.waitingReveal&&this.humansIn().every(s=>this.reveals.has(s))&&this.finishCall(),this.readyFn&&this.onReady(e),this.table&&!this.over&&this.currentId()===e&&this.turn()}currentId(){return this.table.players[this.table.turn]?.id}nextRound(){if(this.mode==="cards")return this.dealCards();const e=this.table;e.startRound(),this.reveals=new Map,this.io.broadcast({t:"round",round:e.round,counts:Object.fromEntries(e.players.map(t=>[t.id,t.dice.length])),out:e.players.filter(t=>t.out).map(t=>t.id)}),this.turn()}dealCards(){const e=this.table;e.deal(),this.io.broadcast({t:"deal",round:e.round,tableRank:e.tableRank,counts:Object.fromEntries(e.players.map(t=>[t.id,t.hand.length])),shots:Object.fromEntries(e.players.map(t=>[t.id,t.shots.length])),out:e.players.filter(t=>t.out).map(t=>t.id)});for(const t of e.players)!this.isAI(t.id)&&!t.out&&this.io.sendTo(t.id,{t:"hand",cards:t.hand});this.turn()}turn(){const e=this.table;if(this.over)return;const t=e.players[e.turn];if(this.mode==="cards"){if(e.phase!=="play")return;const n=e.options();this.io.broadcast({t:"turn",turn:t.id,last:e.last?{by:e.last.by,n:e.last.cards.length}:null,mustCall:n.mustCall,canCall:n.canCall,canPlay:n.canPlay})}else{if(e.phase!=="bidding")return;this.io.broadcast({t:"turn",turn:t.id,bid:e.bid,min:e.minBid()})}this.isAI(t.id)&&this.later(this.think(),()=>this.aiMove(t.id))}aiMove(e){if(this.currentId()!==e)return;const t=this.table;if(this.mode==="cards"){const n=IE(t,this.R);n.action==="call"?this.cardCall(e):this.cardPlay(e,n.cards)}else{const n=Kx(t,this.R);n.action==="bid"?this.diceBid(e,n.count,n.face):this.diceCall(e,n.action==="spot"?"spot":"liar")}}onAction(e,t){if(!(this.over||this.isAI(e)))try{if(this.currentId()!==e)throw new Error("Not your turn");this.mode==="cards"?t.k==="play"?this.cardPlay(e,t.cards):t.k==="call"&&this.cardCall(e):t.k==="bid"?this.diceBid(e,t.count,t.face):(t.k==="liar"||t.k==="spot")&&this.diceCall(e,t.k)}catch(n){this.io.sendTo(e,{t:"error",text:n.message})}}diceBid(e,t,n){this.table.doBid(e,t,n),this.io.broadcast({t:"bid",by:e,count:t,face:n}),this.turn()}diceCall(e,t){const n=this.table;if(!n.bid)throw new Error("Nothing to challenge");if(n.players[n.turn].id!==e)throw new Error("Not your turn");this.pending={id:e,kind:t},this.waitingReveal=!0,this.io.broadcast({t:"call",by:e,kind:t,on:n.bid.by,round:n.round}),this.revealTimer=this.later(this.t.reveal,()=>this.finishCall()),this.humansIn().length||this.finishCall()}onReveal(e,t,n){this.waitingReveal&&(this.reveals.set(e,{faces:t,ok:n}),this.humansIn().every(s=>this.reveals.has(s))&&this.finishCall())}finishCall(){if(!this.waitingReveal)return;this.waitingReveal=!1,this.clear(this.revealTimer);const e=this.table,t=[];for(const a of this.humansIn()){const o=e.players.find(l=>l.id===a),x=this.reveals.get(a),c=x&&x.ok!==!1&&Array.isArray(x.faces)&&x.faces.length===o.dice.length&&x.faces.every(l=>Number.isInteger(l)&&l>=1&&l<=6);o.dice.forEach((l,d)=>{l.face=c?x.faces[d]:0}),c||t.push(a)}const n=Object.fromEntries(e.alive().map(a=>[a.id,a.dice.map(o=>o.face)])),s=e.challenge(this.pending.id,this.pending.kind),r=(({kind:a,caller:o,bidder:x,bid:c,total:l,correct:d,losers:u,gainer:p,eliminated:E,over:A})=>({kind:a,caller:o,bidder:x,bid:c,total:l,correct:d,losers:u,gainer:p,eliminated:E,over:A}))(s);if(this.io.broadcast({t:"result",res:r,dice:n,cheats:t,counts:Object.fromEntries(e.players.map(a=>[a.id,a.dice.length]))}),e.over)return this.finish(e.alive()[0]?.id);this.waitReady(()=>this.nextRound())}cardPlay(e,t){const n=this.table,s=n.play(e,t);this.io.broadcast({t:"played",by:e,n:s.n,left:s.left}),this.isAI(e)||this.io.sendTo(e,{t:"hand",cards:n.players.find(r=>r.id===e).hand}),this.turn()}cardCall(e){const t=this.table,n=t.call(e);if(this.io.broadcast({t:"called",...n,shots:Object.fromEntries(t.players.map(s=>[s.id,s.shots.length]))}),t.over)return this.finish(n.winner);this.waitReady(()=>this.nextRound())}waitReady(e){this.ready=new Set,this.readyFn=e,this.readyTimer=this.later(this.t.ready,()=>this.goReady()),this.humans().length||this.later(1500,()=>this.goReady())}onReady(e){this.readyFn&&(this.ready.add(e),this.humans().every(t=>this.ready.has(t))&&this.goReady())}goReady(){const e=this.readyFn;e&&(this.readyFn=null,this.clear(this.readyTimer),e())}finish(e){this.io.broadcast({t:"over",winner:e}),this.over=!0;for(const t of this.timers)clearTimeout(t)}}const Ox="bluff-run-table",zx="bluff-run-3",Gx=[["Moss","cautious"],["Vex","bluffer"],["Abacus","statistician"],["Parrot","copycat"],["Juniper","statistician"],["Bramble","bluffer"],["Nettle","cautious"],["Tansy","copycat"]],Ss=4,Ki={K:"KINGS",Q:"QUEENS",A:"ACES"};function OE(i){const{scene:e,$:t,on:n}=i;let s=null;const a=new URLSearchParams(location.search).has("local")?"local":"rtc";function o(k,Y){const Q=gs(0,"L");Q.addData(Y,/^[0-9A-Z $%*+\-./:]*$/.test(Y)?"Alphanumeric":"Byte"),Q.make();const ee=Q.getModuleCount(),De=4,He=ee+De*2,U=Math.max(4,Math.floor(520/He));k.width=k.height=He*U;const Ie=k.getContext("2d");Ie.fillStyle="#fff",Ie.fillRect(0,0,k.width,k.height),Ie.fillStyle="#000";for(let ge=0;ge<ee;ge++)for(let Ue=0;Ue<ee;Ue++)Q.isDark(ge,Ue)&&Ie.fillRect((Ue+De)*U,(ge+De)*U,U,U)}let x=null;async function c(k){l();const Y=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"},audio:!1});k.srcObject=Y,await k.play().catch(()=>{});const Q=document.createElement("canvas"),ee=Q.getContext("2d",{willReadFrequently:!0});let De=!0,He=0;x={stop:()=>{De=!1,clearTimeout(He),Y.getTracks().forEach(Ie=>Ie.stop()),k.srcObject=null}};const U=await new Promise(Ie=>{const ge=()=>{if(De){if(k.videoWidth){const ce=Math.round(480*k.videoHeight/k.videoWidth);Q.width=480,Q.height=ce,ee.drawImage(k,0,0,480,ce);const ot=wE(ee.getImageData(0,0,480,ce).data,480,ce,{inversionAttempts:"dontInvert"});if(ot&&ot.data)return navigator.vibrate?.(30),Ie(ot.data)}He=setTimeout(ge,140)}};ge()});return l(),U}function l(){x?.stop(),x=null}async function d(){try{(await navigator.mediaDevices.getUserMedia({video:!0})).getTracks().forEach(k=>k.stop())}catch{}}async function u(k){try{await navigator.clipboard.writeText(k),i.toast("Code copied")}catch{prompt("Copy this code",k)}}const p=()=>i.avatar()||us,E=()=>yi[p().species].name;function A(){M(),i.showScreen(`
      <h2 style="margin:10px 0 0;font:400 48px var(--head);text-align:center">Play with friends</h2>
      <p style="text-align:center;color:var(--soft);margin:0">Up to 4 phones at one table. Pair by scanning QR codes: no internet needed, just the same Wi-Fi or one phone’s hotspot.</p>
      <button class="btn" id="mp-host">Host a table</button>
      <button class="btn ghost" id="mp-join">Join a table</button>
      <button class="link" id="mp-back">Back</button>`),n("#mp-host",f),n("#mp-join",h),n("#mp-back",i.title)}async function f(){const k=Rx.host({game:Ox,build:zx,name:E(),maxPlayers:Ss,transport:a});s={room:k,me:"s0",hostSide:!0,mode:"dice",aiFill:!0,players:new Map([["s0",{id:"s0",name:E(),look:p()}]])};let Y=null;const Q=()=>{const Ie=[...s.players.values()];i.showScreen(`
        <h2 style="margin:0;font:400 44px var(--head);text-align:center">Your table</h2>
        <div class="card"><span class="tagline">Game</span>
          <div class="choices"><button class="choice ${s.mode==="dice"?"on":""}" data-mode="dice">🎲 Liar’s dice</button><button class="choice ${s.mode==="cards"?"on":""}" data-mode="cards">🃏 Liar’s cards</button></div>
          <label class="row" style="gap:8px"><input type="checkbox" id="mp-ai" ${s.aiFill?"checked":""} style="width:22px;height:22px"> Fill empty seats with AI regulars</label>
        </div>
        <div class="card"><span class="tagline">At the table (${Ie.length}/${Ss})</span>
          <div class="kit">${Ie.map(ge=>`<span class="pill"><img src="${di(ge.look,64)}" width="28" height="28" style="border-radius:50%">${ge.name}${ge.id==="s0"?" (you)":""}</span>`).join("")}</div></div>
        ${Ie.length<Ss?`<div class="card" id="mp-invite">
          <span class="tagline">Invite a phone</span>
          <p>On their phone: Bluff Run → Play with friends → Join, then scan this.</p>
          <div style="background:#fff;border-radius:12px;padding:8px"><canvas id="mp-qr" style="width:100%;image-rendering:pixelated"></canvas></div>
          <div class="row"><button class="btn small ghost" id="mp-copy" style="flex:1">Copy code</button><button class="btn small" id="mp-scan" style="flex:1">Scan their reply</button></div>
          <div class="scanner-box" id="mp-scanbox" hidden><video playsinline muted style="width:100%;border-radius:12px"></video><button class="btn small ghost" id="mp-scanstop" style="width:100%;margin-top:6px">Cancel</button></div>
          <button class="link" id="mp-paste-t">Paste their code instead</button>
          <div id="mp-paste" hidden><textarea id="mp-paste-text" placeholder="Paste their reply code" style="width:100%;min-height:70px;border-radius:10px;background:#120a06;color:var(--ink);border:1px solid var(--line);padding:8px"></textarea><button class="btn small" id="mp-paste-go" style="width:100%;margin-top:6px">Connect</button></div>
          <p class="msg" id="mp-status"></p>
        </div>`:""}
        <button class="btn" id="mp-start" ${Ie.length<2&&!s.aiFill?"disabled":""}>Start · ${s.mode==="cards"?"cards":"dice"}</button>
        <button class="link" id="mp-leave">Close the table</button>`);for(const ge of document.querySelectorAll("[data-mode]"))n(ge,()=>{s.mode=ge.dataset.mode,Q()});t("#mp-ai").onchange=ge=>{s.aiFill=ge.target.checked,Q()},n("#mp-leave",A),n("#mp-start",()=>C()),Y&&t("#mp-qr")&&(o(t("#mp-qr"),Y.qr),He())},ee=(Ie,ge)=>{const Ue=t("#mp-status");Ue&&(Ue.textContent=Ie||"",Ue.classList.toggle("err",!!ge))},De=async Ie=>{ee("Connecting…");try{await Y.accept(Ie),ee("Connected. Checking the codes…")}catch(ge){ee(/same Wi-Fi/.test(ge.message)?"No connection. Put both phones on the same Wi-Fi, or turn on this phone’s hotspot and have them join it. Then try again.":ge.message,!0),U()}},He=()=>{n("#mp-copy",()=>u(Y.text)),n("#mp-paste-t",()=>{t("#mp-paste").hidden=!t("#mp-paste").hidden}),n("#mp-paste-go",()=>De(t("#mp-paste-text").value)),n("#mp-scan",async()=>{t("#mp-scanbox").hidden=!1;try{const Ie=await c(t("#mp-scanbox video"));t("#mp-scanbox").hidden=!0,De(Ie)}catch{t("#mp-scanbox").hidden=!0,t("#mp-paste").hidden=!1,ee("Camera not available. Paste their code instead.",!0)}}),n("#mp-scanstop",()=>{l(),t("#mp-scanbox").hidden=!0})},U=async()=>{Y?.cancel?.(),Y=s.players.size<Ss?await k.invite():null,s.invite=Y,Q()};k.on("request",Ie=>{const ge=i.modal(`<h2>Check both phones</h2><p>Their phone should show the same four pictures:</p><div style="font-size:40px;text-align:center;letter-spacing:6px">${Ie.emoji}</div>`,[["No","btn ghost",Ue=>{Ue(),Ie.reject(),U()}],["They match","btn",Ue=>{Ue(),Ie.admit()}]]);i.FAST&&setTimeout(()=>ge.querySelector(".btn:not(.ghost)")?.click(),50)}),k.on("joined",()=>{ee("Joined!")}),k.on("message",(Ie,ge)=>{const Ue="s"+Ie;ge?.t==="hello"?(s.players.set(Ue,{id:Ue,name:m(ge.name),look:ge.look}),_(),U(),je.good()):b(Ue,ge)}),k.on("lost",Ie=>{const ge="s"+Ie;s.host?s.host.dropToAI(ge):(s.players.delete(ge),_(),Q())}),k.on("reveal",(Ie,ge,Ue,ce)=>{const ot="s"+Ie;s.verified[ot]=ce,s.host?.onReveal(ot,Ue,ce)}),s.verified={},a==="rtc"&&await d(),await U()}const m=k=>{const Y=[...s.players.values()].map(De=>De.name);let Q=k,ee=2;for(;Y.includes(Q);)Q=`${k} ${ee++}`;return Q};function _(){s.room.broadcast({t:"lobby",mode:s.mode,players:[...s.players.values()]})}function b(k,Y){Y&&(Y.t==="act"?s.host?.onAction(k,Y.a):Y.t==="ready"?s.host?.onReady(k):Y.t==="emote"&&(i.showEmote(k,Y.key),v(Y.key)))}function C(){const k=[...s.players.values()].map(Y=>({id:Y.id,name:Y.name,look:Y.look,kind:Y.id===s.me?"local":"remote"}));if(s.aiFill){const Y=[...Gx].sort(()=>Math.random()-.5);let Q=0;for(;k.length<Ss;){const[ee,De]=Y[Q++];k.push({id:"ai"+Q,name:ee,look:pi[ee],kind:"ai",personality:De})}}if(k.length<2)return i.toast("Invite a phone or turn on AI regulars");s.invite?.cancel?.(),D(k)}function D(k){const Y=s.room;s.seats=k,s.queue=Promise.resolve();const Q={broadcast:ee=>{Y?.broadcast(ee),w(ee)},sendTo:(ee,De)=>{ee===s.me?w(De):Y?.send(+ee.slice(1),De)}};s.host=new UE({mode:s.mode,seats:k,io:Q,timing:i.FAST?{think:[80,160],ready:4e3,reveal:6e3}:{}}),s.api={act:ee=>s.host.onAction(s.me,ee),ready:()=>s.host.onReady(s.me),commit:(ee,De)=>Y?.commit("r"+ee,De),reveal:(ee,De)=>{try{Y?.reveal("r"+ee)}catch{}s.host.onReveal(s.me,De,!0)},emote:ee=>{Y?.broadcast({t:"emote",by:s.me,key:ee}),v(ee)}},s.host.start()}function v(k){if(!s?.host)return;const Y={cautious:["hmm","shock","eyes"],bluffer:["smirk","roll","lol"],statistician:["hmm","roll","eyes"],copycat:null};s.seats.filter(Q=>Q.kind==="ai").forEach((Q,ee)=>{if(Math.random()>.45)return;const De=Y[Q.personality],He=De?De[Math.floor(Math.random()*De.length)]:k;setTimeout(()=>{s?.room?.broadcast({t:"emote",by:Q.id,key:He}),i.showEmote(Q.id,He)},700+ee*450+Math.random()*400)})}async function h(){const k=Rx.guest({game:Ox,build:zx,name:E(),transport:a});s={room:k,hostSide:!1,verified:{},queue:Promise.resolve()},i.showScreen(`
      <h2 style="margin:0;font:400 44px var(--head);text-align:center">Join a table</h2>
      <div class="card" id="j-scan"><span class="tagline">Step 1</span><p>Scan the QR code on the host’s phone.</p>
        <video playsinline muted style="width:100%;border-radius:12px;background:#000;aspect-ratio:1;object-fit:cover"></video>
        <button class="link" id="j-paste-t">Paste a code instead</button>
        <div id="j-paste" hidden><textarea id="j-paste-text" placeholder="Paste the host’s code" style="width:100%;min-height:70px;border-radius:10px;background:#120a06;color:var(--ink);border:1px solid var(--line);padding:8px"></textarea><button class="btn small" id="j-paste-go" style="width:100%;margin-top:6px">Connect</button></div></div>
      <div class="card" id="j-reply" hidden><span class="tagline">Step 2</span><p>Show this to the host so they can scan it.</p>
        <div style="background:#fff;border-radius:12px;padding:8px"><canvas id="j-qr" style="width:100%;image-rendering:pixelated"></canvas></div>
        <button class="btn small ghost" id="j-copy">Copy code</button></div>
      <div class="card" id="j-check" hidden><span class="tagline">Check</span><p>The host’s phone should show these:</p><div id="j-emoji" style="font-size:40px;text-align:center;letter-spacing:6px"></div><p>Waiting for the host to confirm…</p></div>
      <p class="msg" id="j-status"></p>
      <button class="link" id="j-back">Back</button>`);const Y=(ee,De)=>{t("#j-status").textContent=ee||"",t("#j-status").classList.toggle("err",!!De)};n("#j-back",A),n("#j-paste-t",()=>{t("#j-paste").hidden=!t("#j-paste").hidden});const Q=async ee=>{l(),Y("Preparing your reply…");try{const De=await k.answer(ee);s.reply=De,t("#j-scan").hidden=!0,t("#j-reply").hidden=!1,o(t("#j-qr"),De.qr),n("#j-copy",()=>u(De.text)),Y("")}catch(De){Y(De.message||"That code didn’t work.",!0)}};n("#j-paste-go",()=>Q(t("#j-paste-text").value)),k.on("paired",ee=>{t("#j-reply").hidden=!0,t("#j-check").hidden=!1,t("#j-emoji").textContent=ee}),k.on("rejected",ee=>Y({version:"This phone has a different version of Bluff Run. Reload it on both phones.",full:"That table is full.",declined:"The host said the codes didn’t match."}[ee]||"Could not join.",!0)),k.on("welcome",ee=>{s.me="s"+ee.seat,k.send(k.hostSeat,{t:"hello",name:E(),look:p()}),g()}),k.on("message",(ee,De)=>{De?.t==="emote"?De.by!==s.me&&i.showEmote(De.by,De.key):De?.t==="lobby"?g(De):w(De)}),k.on("reveal",(ee,De,He,U)=>{s.verified["s"+ee]=U}),k.on("closed",()=>B()),k.on("host-changed",()=>B()),s.api={act:ee=>k.send(k.hostSeat,{t:"act",a:ee}),ready:()=>k.send(k.hostSeat,{t:"ready"}),commit:(ee,De)=>k.commit("r"+ee,De),reveal:ee=>{try{k.reveal("r"+ee)}catch{}},emote:ee=>k.broadcast({t:"emote",by:s.me,key:ee})};try{const ee=await c(document.querySelector("#j-scan video"));Q(ee)}catch{t("#j-paste").hidden=!1,Y("Camera not available. Paste the host’s code instead.",!0)}}function g(k){if(s.started)return;const Y=k?.players||[];i.showScreen(`<h2 style="margin:10px 0 0;font:400 44px var(--head);text-align:center">You’re in</h2>
      <div class="card"><span class="tagline">${k?k.mode==="cards"?"Liar’s cards":"Liar’s dice":"Waiting for the host"}</span>
      <div class="kit">${Y.map(Q=>`<span class="pill"><img src="${di(Q.look,64)}" width="28" height="28" style="border-radius:50%">${Q.name}${Q.id===s.me?" (you)":""}</span>`).join("")}</div>
      <p>Waiting for the host to start…</p></div><button class="link" id="g-leave">Leave</button>`),n("#g-leave",A)}function B(){!s||s.hostSide||s.finished||i.modal("<h2>The host left</h2><p>This table has closed.</p>",[["Back","btn",k=>{k(),A()}]])}function M(){l(),s?.host&&s.host.stop(),s?.invite?.cancel?.(),s?.room&&!s.room.closed&&s.room.leave(),s=null}function y(){M(),s={room:null,me:"you",hostSide:!0,mode:"cards",verified:{}};const k=[...Gx].sort(()=>Math.random()-.5).slice(0,3);D([{id:"you",name:"You",look:p(),kind:"local"},...k.map(([Y,Q],ee)=>({id:"ai"+ee,name:Y,look:pi[Y],kind:"ai",personality:Q}))])}function w(k){s&&(s.queue=s.queue.then(()=>J(k)).catch(Y=>console.error("[bluff-run view]",Y)))}const R=()=>i.table(),T=k=>R().players.findIndex(Y=>Y.id===k),I=k=>k===s.me?"You":R().players.find(Y=>Y.id===k)?.name||k,z=(k,Y,Q)=>k===s.me?Y:Q,L=(k,Y)=>Array.from({length:Y},(Q,ee)=>({id:`${k}-${ee}-${Math.random().toString(36).slice(2,6)}`,type:"standard",face:1}));async function J(k){switch(k.t){case"start":return $(k);case"round":return re(k);case"turn":return ue(k);case"bid":return he(k);case"call":return Se(k);case"result":return _t(k);case"deal":return at(k);case"hand":s.hand=k.cards,s.myTurn&&Ge();return;case"played":return pt(k);case"called":return mt(k);case"over":return yt(k);case"error":i.toast(k.text),s.myTurn&&(s.mode==="cards"?Ge():pe());return;case"note":i.toast(k.text,3e3);return}}function $(k){s.started=!0,s.mode=k.mode,s.seats=k.seats;const Y=k.seats,Q=Math.max(0,Y.findIndex(He=>He.id===s.me)),ee=[...Y.slice(Q),...Y.slice(0,Q)],De=new Ho({players:ee.map(He=>({id:He.id,name:He.id===s.me?"You":He.name,human:He.id===s.me,personality:He.personality||(He.ai?"statistician":"player"),ai:He.ai,dice:[]})),rules:{wild:!0},R:zs(1)});Object.assign(De,{phase:"wait",turn:0,bid:null,bids:[],frozen:!1,known:new Map,rf:{},round:0}),document.body.classList.remove("full"),i.setTable(De,{multi:!0}),s.looks=Object.fromEntries(k.seats.map(He=>[He.id,He.look])),e.setup(De,{looks:s.looks}),e.cardMode(k.mode==="cards"),i.hideScreen(),e.resize(),e.setView("seat",0),i.buildTags(),W(),i.panel(`<div class="center"><p style="font:400 30px var(--head)">${k.mode==="cards"?"Liar’s cards":"Liar’s dice"}</p><p style="color:var(--soft)">${k.seats.length} at the table</p></div>`)}function W(){const k=R(),Y=k.players.find(Q=>Q.id===s.me);t("#hud").innerHTML=`<span class="me" style="background-image:url(${di(p(),96)})"></span>
      <span class="pill">${s.mode==="cards"?"🃏 Cards":"🎲 Dice"} · round ${k.round||1}</span>
      ${s.mode==="cards"&&s.tableRank?`<span class="pill gold">${Ki[s.tableRank]}</span>`:""}
      ${s.mode==="cards"&&Y?`<span class="pill red">🌶️ ${Y.shots??6}</span>`:""}
      <button class="pill" id="mp-quit" style="margin-left:auto">Leave</button>`,n("#mp-quit",()=>i.modal("<h2>Leave the table?</h2>",[["Stay","btn ghost",Q=>Q()],["Leave","btn red",Q=>{Q(),V()}]]))}function V(){M(),i.setTable(null),i.title()}async function re(k){const Y=R();Y.round=k.round,Y.phase="bidding",Y.bid=null,Y.bids=[],Y.frozen=!1;for(const ee of Y.players)ee.out=k.out.includes(ee.id),ee.dice=ee.out?[]:L(ee.id,k.counts[ee.id]);t("#tags").classList.remove("revealing"),i.clearBubbles(),e.setView("seat");const Q=Y.players.find(ee=>ee.id===s.me);Q&&!Q.out?(s.myFaces=Q.dice.map(()=>1+crypto.getRandomValues(new Uint32Array(1))[0]%6),Q.dice.forEach((ee,De)=>{ee.face=s.myFaces[De]}),s.api.commit(k.round,s.myFaces)):s.myFaces=null,i.updateTags(),W(),i.panel('<div class="center"><p>Rolling…</p></div>'),je.rattle(),await e.roll(Y),je.thud()}function ue(k){const Y=R();Y.turn=Math.max(0,T(k.turn)),s.mode==="dice"&&(Y.bid=k.bid?{...k.bid}:null),s.turnInfo=k,s.myTurn=k.turn===s.me;for(const Q of Y.players){const ee=e.character(Q.id);ee&&(ee.thinking=Q.id===k.turn)}if(i.updateTags(),s.mode==="cards")return Ge();s.myTurn?(s.pick=Y.bid?{...k.min}:{count:Math.max(1,Math.round(Y.totalDice()/3)),face:G()},pe()):i.panel(`${xe()}<div class="center"><p style="color:var(--soft)">${I(k.turn)} ${z(k.turn,"are","is")} thinking…</p></div>`)}const G=()=>{const k=R().human,Y=R().faces();return Y.reduce((Q,ee)=>ae(k,ee)>ae(k,Q)?ee:Q,Y.at(-1))},ae=(k,Y)=>k.dice.reduce((Q,ee)=>Q+hi(ee,k.dice,Y,!0),0);function xe(){const k=R().bid;return k?`<div class="bidline">${z(k.by,"You bid",I(k.by)+" bids")} <b>${k.count} ×</b> ${i.faceSvg(k.face,28)}</div>`:'<div class="bidline">No bid yet</div>'}function pe(){const k=R(),Y=s.pick,Q=k.checkBid(Y.count,Y.face);i.panel(`${xe()}
      <div class="mydice">${k.human.dice.map(ee=>`<span>${i.dieSvg(ee,40)}</span>`).join("")}</div>
      <div class="picker"><div class="count"><button id="minus">−</button><span class="n">${Y.count}</span><button id="plus">+</button></div>
      <div class="faces">${k.faces().map(ee=>`<button data-f="${ee}" class="${ee===Y.face?"sel":""}">${i.faceSvg(ee,30)}</button>`).join("")}</div></div>
      <div class="msg ${Q?"err":""}">${Q}</div>
      <div class="actions"><button class="btn" id="bid" ${Q?"disabled":""}>Bid ${Y.count} × ${Y.face}</button>
      <button class="btn red" id="liar" ${k.bid?"":"disabled"}>LIAR</button><button class="btn felt" id="spot" ${k.bid?"":"disabled"}>SPOT ON</button></div>`),n("#minus",()=>{Y.count=Math.max(1,Y.count-1),pe()}),n("#plus",()=>{Y.count=Math.min(k.totalDice()*2,Y.count+1),pe()});for(const ee of document.querySelectorAll("[data-f]"))n(ee,()=>{Y.face=+ee.dataset.f,pe()});n("#bid",()=>{s.myTurn=!1,s.api.act({k:"bid",count:Y.count,face:Y.face}),i.panel(`${xe()}<div class="center"><p>…</p></div>`)}),n("#liar",()=>{s.myTurn=!1,s.api.act({k:"liar"})}),n("#spot",()=>{s.myTurn=!1,s.api.act({k:"spot"})})}async function he(k){const Y=R();Y.bid={count:k.count,face:k.face,by:k.by},je.bid(),k.by!==s.me&&(i.bubble(k.by,`${k.count} × ${i.faceSvg(k.face,22)}`),e.character(k.by)?.tapBid(e)),i.updateTags()}async function Se(k){i.clearBubbles(),i.stamp(k.kind),je.liar(),k.by!==s.me?(i.bubble(k.by,k.kind==="liar"?"LIAR!":"SPOT ON!",k.kind),e.character(k.by)?.slam(e)):e.shake(.3),i.panel(`${xe()}<div class="center"><p>Everyone shows their dice…</p></div>`);const Y=R().players.find(Q=>Q.id===s.me);Y&&!Y.out&&s.myFaces&&s.api.reveal(k.round,s.myFaces),await i.pause(700)}async function _t(k){const Y=R(),Q=k.res,ee=Q.bid.face;for(const ge of Y.players){const Ue=k.dice[ge.id];if(!Ue)continue;ge.dice=Ue.map((ot,ze)=>({id:`${ge.id}-r${Y.round}-${ze}`,type:"standard",face:ot}));const ce=e.seat(ge.id);ce&&e.buildDice(ce,ge.dice)}t("#tags").classList.add("revealing"),await e.setView("top"),await e.reveal(Y,{shattered:[]},(ge,Ue)=>{const ce=e.seat(Ue);return hi(ge,ce.meshes.map(ot=>ot.userData.die),ee,!0)});const De=[`There ${Q.total===1?"was":"were"} <b>${Q.total} ×</b> ${i.faceSvg(ee,22)} for a bid of ${Q.bid.count}.`];for(const ge of Q.losers)De.push(`${I(ge)} ${z(ge,"lose","loses")} a die and ${z(ge,"down","downs")} a hot-sauce shot 🌶️.`);Q.gainer&&De.push(`${I(Q.gainer)} ${z(Q.gainer,"win","wins")} a die back.`),Q.eliminated&&De.push(`${I(Q.eliminated)} ${z(Q.eliminated,"are","is")} out!`);for(const ge of k.cheats||[])De.push(`⚠️ ${I(ge)}’s dice didn’t match ${z(ge,"your","their")} sealed roll, so they counted for nothing.`);const He=Object.keys(s.verified||{}).length,U=Q.kind==="liar"?`${I(Q.caller)} ${z(Q.caller,"were","was")} ${Q.correct?"right":"wrong"}!`:Q.correct?"Spot on!":"Not spot on",Ie=Q.losers.includes(s.me);i.panel(`<div class="result center"><h3 style="color:${Ie?"var(--red)":"var(--teal)"}">${U}</h3>
      ${De.map(ge=>`<p class="bidline" style="min-height:0">${ge}</p>`).join("")}
      ${s.room?`<p class="msg">🔒 ${He?"Sealed rolls checked on this phone":"Rolls were sealed before bidding"}</p>`:""}
      <button class="btn" id="ready" style="min-width:60%">Ready</button></div>`);for(const ge of Q.losers){const Ue=e.character(ge);Ue?Ue.drink(e):i.flash();const ot=e.seat(ge)?.meshes.at(-1)?.userData.die;ot&&e.loseDie(ge,ot)}Ie?je.bad():je.good();for(const ge of Y.players){const Ue=k.counts[ge.id];ge.dice=L(ge.id,Ue),ge.out=Ue===0}i.updateTags(),ke()}function ke(){const k=()=>{s.api.ready();const Y=t("#ready");Y&&(Y.disabled=!0,Y.textContent="Waiting for the others…")};n("#ready",k),i.FAST&&setTimeout(k,300)}async function at(k){const Y=R();Y.round=k.round,Y.phase="bidding",s.tableRank=k.tableRank,s.hand=[],s.sel=new Set,s.myTurn=!1;for(const Q of Y.players)Q.out=k.out.includes(Q.id),Q.shots=k.shots[Q.id],Q.dice=L(Q.id,k.counts[Q.id]);t("#tags").classList.remove("revealing"),i.clearBubbles(),e.setView("seat"),e.dealCards(k.counts,k.tableRank),je.rattle(),i.updateTags(),W(),i.toast(`This round: ${Ki[k.tableRank]}`,2200),await i.pause(400)}const rt=(k,Y)=>`<button class="pcard ${Y?"sel":""} r${k.rank}" data-c="${k.id}"><b>${k.rank==="J"?"★":k.rank}</b><small>${TE[k.rank]}</small></button>`;function Ge(){const k=R(),Y=s.turnInfo||{},Q=Y.last?`${z(Y.last.by,"You",I(Y.last.by))} played <b>${Y.last.n}</b> card${Y.last.n>1?"s":""} as ${Ki[s.tableRank]?.toLowerCase()}`:"No cards played yet",ee=k.players.find(U=>U.id===s.me),De=(s.hand||[]).map(U=>rt(U,s.sel?.has(U.id))).join("")||'<span class="tagline">No cards left</span>';if(!s.myTurn){i.panel(`<div class="bidline">${Q}</div><div class="hand">${De}</div>
        <div class="center"><p style="color:var(--soft)">${ee?.out?"You’re out. Watching…":`${I(Y.turn)} ${z(Y.turn,"are","is")} thinking…`}</p></div>`);return}const He=s.sel.size;i.panel(`<div class="bidline">${Q}</div>
      <div class="msg">${Y.mustCall?"Nobody else has cards: you have to call LIAR.":`Play 1–${hs} cards face down as <b style="color:var(--brass)">${Ki[s.tableRank]}</b>. Jokers are always true.`}</div>
      <div class="hand pick">${De}</div>
      <div class="actions" style="grid-template-columns:1.4fr 1fr">
        <button class="btn" id="cplay" ${!Y.canPlay||!He?"disabled":""}>Play ${He||""} as ${Ki[s.tableRank]?.toLowerCase()}</button>
        <button class="btn red" id="ccall" ${Y.canCall?"":"disabled"}>LIAR!</button></div>`);for(const U of document.querySelectorAll(".hand.pick .pcard"))n(U,()=>{const Ie=+U.dataset.c;s.sel.has(Ie)?s.sel.delete(Ie):s.sel.size<hs&&s.sel.add(Ie),Ge()});n("#cplay",()=>{const U=[...s.sel];s.sel=new Set,s.myTurn=!1,s.api.act({k:"play",cards:U})}),n("#ccall",()=>{s.myTurn=!1,s.api.act({k:"call"})})}async function pt(k){const Q=R().players.find(ee=>ee.id===k.by);Q&&(Q.dice=L(Q.id,k.left)),je.bid(),k.by!==s.me&&(i.bubble(k.by,`${k.n} × ${Ki[s.tableRank]?.slice(0,-1)}`),e.character(k.by)?.tapBid(e)),i.updateTags(),await e.playCards(k.by,k.n)}async function mt(k){const Y=R();i.clearBubbles(),i.stamp("liar"),je.liar(),k.caller!==s.me?(i.bubble(k.caller,`LIAR, ${k.accused===s.me?"you":I(k.accused)}!`,"liar"),e.character(k.caller)?.slam(e)):e.shake(.3),await i.pause(800),await e.revealPlay(k.cards,k.tableRank,k.lie);const Q=k.shooter,ee=[`${z(k.accused,"Your",I(k.accused)+"’s")} cards: ${k.cards.map(Ie=>`<span class="mini r${Ie.rank}">${Ie.rank==="J"?"★":Ie.rank}</span>`).join(" ")}`,k.lie?`${z(k.accused,"You were","That was")} a lie! ${I(Q)} ${z(Q,"take","takes")} a shot.`:`All true! ${I(Q)} ${z(Q,"take","takes")} a shot for the wrong call.`];i.panel(`<div class="result center"><h3 style="color:${k.lie?"var(--red)":"var(--teal)"}">${k.lie?"Caught lying!":"Honest play!"}</h3>${ee.map(Ie=>`<p class="bidline" style="min-height:0">${Ie}</p>`).join("")}
      <p id="shotline" class="bidline" style="min-height:0">🌶️ …</p><button class="btn" id="ready" style="min-width:60%" hidden>Ready</button></div>`);const De=e.character(Q);De?await De.drink(e):await i.pause(900);const He=k.shot==="ghost";He?(De?De.slump(e):i.flash(),je.bad()):De||navigator.vibrate?.(30),He||je.good();const U=Y.players.find(Ie=>Ie.id===Q);U&&(U.shots=k.shotsLeft,He&&(U.out=!0,U.dice=[])),t("#shotline").innerHTML=He?`<b style="color:var(--red)">GHOST PEPPER!</b> ${I(Q)} ${z(Q,"are","is")} out.`:`Just hot sauce. ${I(Q)} ${z(Q,"have","has")} ${k.shotsLeft} shot${k.shotsLeft===1?"":"s"} left, and one is a ghost pepper.`,i.updateTags(),W(),k.over||(t("#ready").hidden=!1,ke())}async function yt(k){s.finished=!0,await i.pause(1600);const Y=k.winner===s.me,Q=s.looks?.[k.winner]||us;Y?je.win():je.bad(),i.showScreen(`<div class="logo" style="font-size:72px;margin-top:20px">${Y?"YOU<br><span>WIN</span>":"GAME<br><span>OVER</span>"}</div>
      <div class="card" style="align-items:center;text-align:center"><img src="${di(Q,160)}" width="120" height="120" style="border-radius:50%;border:3px solid var(--brass)">
      <h2>${Y?"Last one standing":`${I(k.winner)} wins`}</h2></div>
      ${s.hostSide?'<button class="btn" id="again">Play again</button>':'<p style="text-align:center;color:var(--soft)">Waiting for the host to start another game…</p>'}
      <button class="link" id="done">Leave the table</button>`),n("#again",()=>{s.finished=!1,s.queue=Promise.resolve(),D(s.seats.map(ee=>({...ee,kind:ee.kind==="ai"||ee.gone?"ai":ee.kind})))}),n("#done",V)}return{menu:A,soloCards:y,get mp(){return s},quit:V,sendEmote:k=>s?.api?.emote(k),active:()=>!!s?.started}}const ft=i=>document.querySelector(i),zE=i=>new Promise(e=>setTimeout(e,i)),fs="bluff-run-save",ol="bluff-run-opts",xl="bluff-run-avatar",As=new URLSearchParams(location.search).has("fast"),as=i=>zE(As?Math.min(i,30):i),dt=new jm(ft("#scene"));let Pe=null,fe=null,xi={sound:!0};try{xi={...xi,...JSON.parse(localStorage.getItem(ol)||"{}")}}catch{}qc(!xi.sound);let Vn=null;try{Vn=JSON.parse(localStorage.getItem(xl))}catch{}addEventListener("pointerdown",eE,{capture:!0});function Ii(i,e=34,t){const n=Xr[i.type]||Xr.standard,s=t??(i.type==="lead"?1:i.face??(i.type==="loaded"?i.loadedFace:5)),r={1:[[.5,.5]],2:[[.28,.28],[.72,.72]],3:[[.28,.28],[.5,.5],[.72,.72]],4:[[.28,.28],[.72,.28],[.28,.72],[.72,.72]],5:[[.28,.28],[.72,.28],[.5,.5],[.28,.72],[.72,.72]],6:[[.28,.25],[.72,.25],[.28,.5],[.72,.5],[.28,.75],[.72,.75]]},a=(c,l,d,u,p)=>(r[c]||[]).map(([E,A])=>`<rect x="${l+E*d-u}" y="${A*32-u}" width="${2*u}" height="${2*u}" fill="${p}"/>`).join("");let o;i.type==="split"&&i.face2?o=a(s,0,16,2,n.pip)+a(i.face2,16,16,2,n.pip)+'<rect x="15.5" y="4" width="1" height="24" fill="#0004"/>':t==="?"?o=`<text x="16" y="23" font-size="20" font-family="monospace" font-weight="700" text-anchor="middle" fill="${n.pip}">?</text>`:o=a(s,0,32,3,i.type==="loaded"&&s===i.loadedFace?n.hot:n.pip);const x=i.type==="glass"?' fill-opacity=".75"':"";return`<svg width="${e}" height="${e}" viewBox="0 0 32 32" style="display:block"><rect x="1" y="1" width="30" height="30" rx="5" fill="${n.body}"${x} stroke="#0006" stroke-width="2"/>${o}</svg>`}const Cs=(i,e=30)=>Ii({type:"standard"},e,i);function cn(i,e=2200){const t=ft("#toast");t.textContent=i,t.hidden=!1,clearTimeout(cn.t),cn.t=setTimeout(()=>t.hidden=!0,e)}function cl(i,e=innerWidth/2,t=innerHeight*.45){const n=document.createElement("div");n.className="plus",n.textContent=i,n.style.left=e+"px",n.style.top=t+"px",document.body.appendChild(n),setTimeout(()=>n.remove(),1200)}function d0(i){const e=document.createElement("div");e.className="stamp "+i,e.innerHTML=`<span>${i==="liar"?"LIAR!":"SPOT ON!"}</span>`,document.body.appendChild(e),setTimeout(()=>e.remove(),950)}function ll(){const i=document.createElement("div");i.className="flash",document.body.appendChild(i),setTimeout(()=>i.remove(),1250),navigator.vibrate?.([40,60,40])}const dl={smirk:{e:"😏",t:"Trust me"},hmm:{e:"🤔",t:"Hmm…"},lol:{e:"😂",t:"Ha!"},shock:{e:"😱",t:"No way!"},roll:{e:"🙄",t:"Sure…"},grr:{e:"😤",t:"Grr"},eyes:{e:"👀",t:"I see you"},hot:{e:"🌶️",t:"Spicy!"}},GE={cautious:["hmm","shock","eyes"],bluffer:["smirk","roll","lol"],statistician:["hmm","roll","eyes"],copycat:null,boss:["smirk","roll","grr"]};let Hx=0;function Kr(i,e){const t=dl[e];if(t){if(i==="you"||i===ui?.mp?.me){const n=document.createElement("div");n.className="my-emote",n.innerHTML=`<span>${t.e}</span><b>${t.t}</b>`,document.body.appendChild(n),setTimeout(()=>n.remove(),1700)}else{Qr(i,`<span style="font-size:26px;line-height:1">${t.e}</span> ${t.t}`,"emote");const n=dt.character(i);n&&!n.busy&&(e==="lol"||e==="smirk"?n.cheer(dt):n.tapBid(dt)),setTimeout(()=>{const r=Ei.get(i)?.querySelector(".bubble.emote");r&&r.remove()},1800)}je.pop?.()}}function HE(i){if(Date.now()<Hx)return;if(Hx=Date.now()+1200,Kr("you",i),ul(),ui?.active())return ui.sendEmote(i);if(!fe)return;fe.players.filter(t=>!t.human&&!t.out).forEach((t,n)=>{if(Math.random()>.45)return;const s=GE[t.personality],r=s?s[Math.floor(Math.random()*s.length)]:i;setTimeout(()=>Kr(t.id,r),700+n*450+Math.random()*400)})}function Go(i,e,t=.5){Math.random()<t&&setTimeout(()=>Kr(i,e),350+Math.random()*500)}function VE(){if(ft("#emote-btn"))return;const i=document.createElement("button");i.id="emote-btn",i.textContent="😏",i.title="Send an emote";const e=document.createElement("div");e.id="emote-tray",e.hidden=!0,e.innerHTML=Object.entries(dl).map(([t,n])=>`<button data-em="${t}" title="${n.t}"><span>${n.e}</span><small>${n.t}</small></button>`).join(""),document.body.append(e,i),i.onclick=()=>{je.click(),e.hidden=!e.hidden};for(const t of e.querySelectorAll("[data-em]"))t.onclick=()=>HE(t.dataset.em)}function ul(){const i=ft("#emote-tray");i&&(i.hidden=!0)}const u0=i=>"❤".repeat(Math.max(0,i))+"🖤".repeat(Math.max(0,3-i)),yn=i=>fe.players.find(e=>e.id===i)?.name??i,ji=(i,e,t)=>i==="you"?e:t;function h0(){try{Pe&&["map","shop"].includes(Pe.status)?localStorage.setItem(fs,JSON.stringify(Pe)):localStorage.removeItem(fs)}catch{}}function Vx(){try{const i=JSON.parse(localStorage.getItem(fs));return i?ta.fromJSON(i):null}catch{return null}}function Yn(i){dt.paused=!0,document.body.classList.add("menus"),ul();const e=ft("#screen");e.innerHTML=`<div class="in">${i}</div>`,e.hidden=!1,e.scrollTop=0,ft("#hud").hidden=!0,ft("#panel").hidden=!0,ft("#tags").hidden=!0}function hl(){dt.paused=!1,document.body.classList.remove("menus"),VE(),ft("#screen").hidden=!0,ft("#hud").hidden=!1,ft("#panel").hidden=!1,ft("#tags").hidden=!1}function Pi(i){ft("#panel").innerHTML=i}const et=(i,e)=>{const t=typeof i=="string"?ft(i):i;t&&(t.onclick=n=>{je.click(),e(n)})};function Ri(){Pe=null,fe=null,document.body.classList.add("full");const i=Vx(),e=Vn||us;Yn(`
    <div class="logo">BLUFF<br><span>RUN</span><small>Liar’s dice · nine tables · one lamp</small></div>
    <button class="card" id="who" style="flex-direction:row;align-items:center;gap:12px;text-align:left;color:var(--ink)">
      <img src="${di(e)}" width="72" height="72" style="border-radius:50%;border:2px solid var(--brass);background:#2a1a10">
      <span style="flex:1"><span class="tagline">Playing as</span><br><span style="font:400 28px var(--head)">${yi[e.species].name}</span></span>
      <span style="color:var(--brass);font-weight:700">Change ›</span>
    </button>
    <button class="btn" id="new">New run · liar’s dice</button>
    ${i?`<button class="btn ghost" id="cont">Continue · table ${i.index+1} of 9</button>`:""}
    <div class="row"><button class="btn ghost" id="cards" style="flex:1">🃏 Card table</button><button class="btn ghost" id="friends" style="flex:1">👥 With friends</button></div>
    <button class="btn ghost" id="how">How to play</button>
    <div class="row" style="justify-content:center">
      <button class="link" id="snd">Sound: ${xi.sound?"on":"off"}</button>
      <a class="link" href="../../">All apps</a>
    </div>`),et("#who",()=>Sr(Ri)),et("#new",()=>{localStorage.removeItem(fs);const t=()=>{Pe=new ta,Zr()},n=()=>{if(localStorage.getItem("bluff-run-seen-howto")||As)return t();localStorage.setItem("bluff-run-seen-howto","1"),Wx(t)};Vn?n():Sr(n)}),et("#cont",()=>{Pe=Vx(),Pe.status==="shop"?Js():Zr()}),et("#cards",()=>Vn?ui.soloCards():Sr(()=>ui.soloCards())),et("#friends",()=>Vn?ui.menu():Sr(()=>ui.menu())),et("#how",()=>Wx()),et("#snd",()=>{xi.sound=!xi.sound,qc(!xi.sound),localStorage.setItem(ol,JSON.stringify(xi)),Ri()})}let Fi=null;function Sr(i){const e={...Vn||us};Fi?.stop(),Yn(`
    <h2 style="margin:0;font:400 40px var(--head);text-align:center">Pick your regular</h2>
    <canvas class="preview" id="pv"></canvas>
    <div class="card" id="opts"></div>
    <button class="btn" id="done">Take a seat</button>`),Fi=Zm(ft("#pv")),Fi.set(e);const t=()=>{const n=yi[e.species],s=(a,o)=>`<span class="tagline">${a}</span>${o}`;ft("#opts").innerHTML=[s("Animal",`<div class="choices">${Object.keys(yi).map(a=>`<button class="face-btn ${a===e.species?"on":""}" data-sp="${a}" title="${yi[a].name}" style="background-image:url(${di({...e,species:a,fur:0,hat:"none",eyes:"none"},120)})"></button>`).join("")}</div>`),s("Fur",`<div class="choices">${n.furs.map((a,o)=>`<button class="swatch ${o===e.fur%n.furs.length?"on":""}" data-fur="${o}" style="background:${a}"></button>`).join("")}</div>`),s("Jacket",`<div class="choices">${No.map((a,o)=>`<button class="swatch ${o===e.jacket?"on":""}" data-jk="${o}" style="background:${a}"></button>`).join("")}</div>`),s("Hat",`<div class="choices">${Object.entries(qm).map(([a,o])=>`<button class="choice ${a===e.hat?"on":""}" data-hat="${a}">${o}</button>`).join("")}</div>`),s("Eyes",`<div class="choices">${Object.entries(Ym).map(([a,o])=>`<button class="choice ${a===e.eyes?"on":""}" data-eye="${a}">${o}</button>`).join("")}</div>`),s("Neck",`<div class="choices">${Object.entries(Km).map(([a,o])=>`<button class="choice ${a===e.neck?"on":""}" data-neck="${a}">${o}</button>`).join("")}</div>`)].join("");const r=(a,o,x)=>document.querySelectorAll(`[data-${a}]`).forEach(c=>et(c,()=>{e[o]=x?+c.dataset[a]:c.dataset[a],o==="species"&&(e.fur=0),Fi.set(e),t()}));r("sp","species"),r("fur","fur",!0),r("jk","jacket",!0),r("hat","hat"),r("eye","eyes"),r("neck","neck")};t(),et("#done",()=>{Vn=e,localStorage.setItem(xl,JSON.stringify(e)),Fi.cheer(),je.good(),setTimeout(()=>{Fi.stop(),Fi=null,i()},500)})}function Wx(i){Jr(`<h2>How to play</h2>
    <p><b>1.</b> Everyone rolls dice under a cup. You only see your own.</p>
    <p><b>2.</b> On your turn, guess how many of one face are under <b>all</b> the cups together. “4 × 5” means “there are at least four 5s on the table”. <b>1s are wild</b> and count as every face.</p>
    <p><b>3.</b> The next player must go higher (more dice, or the same number of a higher face), or call <b style="color:var(--red)">LIAR</b>.</p>
    <p><b>4.</b> On LIAR, every cup lifts. Bid too high? The bidder loses a die. Bid true? The caller loses one.</p>
    <p style="color:var(--soft)">Tip: you have 5 dice and each face (counting 1s) turns up about a third of the time. With 11 dice in play, about 4 of any face is a safe guess.</p>
    <p>Lose all your dice and you lose the table and a heart, then try it again. Last one with dice wins the table. <b style="color:var(--teal)">SPOT ON</b> is optional: call it when you think the bid is exactly right, to win a die back.</p>`,[["Got it","btn",e=>{e(),i?.()}]])}function Jr(i,e){const t=document.createElement("div");t.className="modal",t.innerHTML=`<div class="card">${i}<div class="row wrap" style="margin-top:6px"></div></div>`;const n=t.querySelector(".row"),s=()=>t.remove();for(const[r,a,o]of e){const x=document.createElement("button");x.className=a,x.textContent=r,x.style.flex="1",et(x,()=>o(s)),n.appendChild(x)}return document.body.appendChild(t),t}function WE(){const i=Pe.bag.map(n=>`<span title="${Gs[n.type].name}">${Ii(n,34)}</span>`).join(""),e=Pe.charms.length?Pe.charms.map(n=>`<span class="pill">${En[n].icon} ${En[n].name}</span>`).join(""):'<span class="tagline">No charms yet</span>',t=Pe.tricks.map(n=>`<span class="pill" style="color:var(--blue)">${Xn[n].icon} ${Xn[n].name}</span>`).join("");return`<div class="kit">${i}</div><div class="kit">${e}${t}</div>`}function Zr(){document.body.classList.add("full"),Pe.status="map",h0();const i=Pe.spec,e=Pe.boss,t=[1,2,3].map(n=>`<div class="act"><span class="lbl">Act ${n}</span>${$a.map((s,r)=>s.act!==n?"":`<div class="node ${r<Pe.index?"done":r===Pe.index?"now":""} ${s.boss?"boss":""}">${r<Pe.index?"✓":s.boss?"☠":r+1}</div>`).join("")}</div>`).join("");Yn(`
    <div class="stats"><span class="pill red">${u0(Pe.hearts)}</span><span class="pill gold">🪙 ${Pe.chips}</span></div>
    <div class="chalk"><span class="tagline">Tonight’s tables</span><div class="acts">${t}</div></div>
    <div class="chalk">
      <span class="tagline">Next: table ${Pe.index+1} of 9</span>
      <div class="row">${e?`<img src="${di(pi[i.boss])}" width="72" height="72" style="border-radius:50%;border:2px solid #ff8a80;background:#2a1a10">`:""}
      <div><h2>${e?e.name:i.opps.length+" regulars"}</h2>
      <p>${i.opps.length} opponent${i.opps.length>1?"s":""} with ${i.opps.join(", ")} dice. You have ${Pe.bag.length}.</p></div></div>
      ${e?`<p style="color:#ff8a80">Curse: ${e.desc}</p>`:""}
    </div>
    <div class="card"><span class="tagline">Your kit</span>${WE()}</div>
    <button class="btn" id="sit">Sit down</button>
    <button class="link" id="quit">Back to title</button>`),et("#sit",async()=>{await $E(),qE()}),et("#quit",Ri)}let Us=!1;async function $E(){try{typeof DeviceMotionEvent<"u"&&DeviceMotionEvent.requestPermission?Us=await DeviceMotionEvent.requestPermission()==="granted":Us=typeof DeviceMotionEvent<"u"}catch{Us=!1}}function XE(){return new Promise(i=>{let e=null,t=!1;const n=()=>{t||(t=!0,removeEventListener("devicemotion",s),i())},s=r=>{const a=r.accelerationIncludingGravity;!a||a.x==null||(e&&Math.abs(a.x-e.x)+Math.abs(a.y-e.y)+Math.abs(a.z-e.z)>22&&n(),e={x:a.x,y:a.y,z:a.z})};Us&&addEventListener("devicemotion",s),et("#roll",n),As&&setTimeout(n,10)})}let Ei=new Map;function fl(){const i=ft("#tags");i.innerHTML="",Ei=new Map;for(const e of fe.players){if(e.human)continue;const t=document.createElement("div");t.className="tag"+(e.boss?" boss":""),t.innerHTML=`<div class="plate"><div class="nm">${e.name}</div><div class="ps">${e.boss?Va[e.boss].desc:e.ai===!1?"Friend":Wa[e.personality]?.name||"Regular"}</div><div class="dc"></div></div><div class="bubble-slot" style="position:relative"></div>`,t.onclick=()=>pl?.(e.id),i.appendChild(t),Ei.set(e.id,t)}ps()}let pl=null;function ps(){if(fe)for(const i of fe.players){const e=Ei.get(i.id);e&&(e.classList.toggle("out",i.out),e.classList.toggle("turn",fe.phase==="bidding"&&fe.players[fe.turn]===i),e.querySelector(".dc").innerHTML=i.out?"OUT":i.dice.map(()=>"<i></i>").join("")+(i.shots!=null?` <span style="font-size:12px;font-weight:700">🌶️${i.shots}</span>`:""))}}function Qr(i,e,t=""){const n=Ei.get(i);n&&(n.querySelector(".bubble-slot").innerHTML=`<div class="bubble ${t}">${e}</div>`)}function f0(){for(const i of Ei.values())i.querySelector(".bubble-slot").innerHTML=""}(function i(){if(requestAnimationFrame(i),!(!fe||ft("#tags").hidden))for(const[e,t]of Ei){const n=dt.screenPos(e,1.25);n&&(t.style.left=Math.round(Math.min(innerWidth-50,Math.max(50,n.x)))+"px",t.style.top=Math.round(Math.max(128,n.y))+"px")}})();function Os(){const i=e=>!fe||fe.phase!=="bidding"||!fe.players[fe.turn]?.human?!1:e==="shake"||e==="swap"?fe.canPreBid():!0;ft("#hud").innerHTML=`
    <span class="me" style="background-image:url(${di(Vn||us,96)})"></span>
    <span class="pill red">${u0(Pe.hearts)}</span>
    <span class="pill gold" id="chips">🪙 ${Pe.chips}</span>
    <span class="pill">${Pe.index+1}/9${Pe.boss?" ☠":""}</span>
    ${Pe.tricks.map((e,t)=>`<button class="trick ${Li&&e==="freeze"?"on":""}" data-t="${e}" ${i(e)?"":"disabled"}>${Xn[e].icon} ${Xn[e].name}</button>`).join("")}
    <div class="charms">${Pe.charms.map(e=>`<button class="charm" data-c="${e}">${En[e].icon}</button>`).join("")}</div>`;for(const e of document.querySelectorAll("[data-c]"))et(e,()=>cn(`${En[e.dataset.c].name}: ${En[e.dataset.c].desc}`,3e3));for(const e of document.querySelectorAll("[data-t]"))et(e,()=>e9(e.dataset.t))}let Li=!1,Xt=null,jr=null;async function qE(){for(document.body.classList.remove("full"),fe=Pe.newTable(),dt.resize(),dt.setup(fe),dt.setView("seat",0),hl(),fl(),Os(),cn(Pe.boss?`${Pe.boss.name}: ${Pe.boss.desc}`:`Table ${Pe.index+1}: ${fe.players.length-1} opponents`,2600);!fe.over;)for(fe.startRound(),Li=!1,Xt=null,ft("#tags").classList.remove("revealing"),dt.setView("seat"),f0(),ps(),Os(),Pi(`<div class="center"><p style="font-size:20px">Round ${fe.round}</p><p style="color:var(--soft)">${Us?"Shake your phone or tap to roll":"Tap to roll"}</p>
      <button class="btn" id="roll" style="min-width:60%">🎲 Roll</button></div>`),await XE(),Pi('<div class="center"><p>Rolling…</p></div>'),je.rattle(),await dt.roll(fe),je.thud(),dt.showKnown(fe),fe.known.size&&cn("Card Sharp: you can see one of their dice");fe.phase==="bidding";){ps(),Os();const i=fe.players[fe.turn];i.human?await KE():await YE(i)}await t9()}function ml(){const i=fe.bid;return i?`<div class="bidline">${ji(i.by,"You bid",yn(i.by)+" bids")} <b>${i.count} ×</b> ${Cs(i.face,28)}${fe.frozen?' <span style="color:var(--blue)">🧊 frozen</span>':""}</div>`:`<div class="bidline">No bid yet: ${fe.players[fe.turn].human?"you open":yn(fe.players[fe.turn].id)+" opens"}</div>`}async function YE(i){Pi(`${ml()}<div class="center"><p style="color:var(--soft)">${i.name} is thinking…</p></div>`);const e=dt.character(i.id);e&&(e.thinking=!0),await as(700+Math.random()*800),e&&(e.thinking=!1);const t=Kx(fe);if(t.action==="bid"){if(fe.doBid(i.id,t.count,t.face),e?.tapBid(dt),t.count>=Math.ceil(fe.totalDice()*.5)){const n=fe.alive().find(s=>!s.human&&s.id!==i.id);n&&Go(n.id,"eyes",.5)}je.bid(),Qr(i.id,`${t.count} × ${Cs(t.face,22)}`),ps(),await as(450)}else{const n=t.action==="spot"?"spot":"liar";Qr(i.id,n==="liar"?"LIAR!":"SPOT ON!",n),e?.slam(dt),d0(n),je.liar(),await as(900),await El(fe.challenge(i.id,n))}}function KE(){return new Promise(i=>{jr=i;const e=fe.minBid(),t=fe.faces(),n=t.reduce((s,r)=>$x(r)>$x(s)?r:s,t.at(-1));Zt=fe.bid?{...e}:{count:Math.max(1,Math.round(fe.totalDice()/3)),face:n},nn()})}function $x(i){const e=fe.human;return e.dice.reduce((t,n)=>t+hi(n,e.dice,i,fe.rules.wild),0)}let Zt={count:1,face:2};function JE(){const i=fe.human;return`<div class="mydice ${Xt?"pick":""}">${i.dice.map((e,t)=>`<button data-i="${t}">${Ii(e,40,fe.rules.hideSixes&&e.face===6&&e.type!=="split"?"?":void 0)}</button>`).join("")}</div>`}function nn(){const i=fe.human,e=fe.doubleArmed,t=fe.checkBid(Zt.count,Zt.face),n=i.charms.includes("counter")&&fe.bid?fe.humanOdds():null,s=i.charms.includes("fidget")&&!fe.rf.fidget&&fe.canPreBid();Pi(`
    ${ml()}
    <div class="msg" style="color:var(--soft)">${fe.bid?`Do you believe there are ${fe.bid.count}+ ${fe.bid.face}s on the whole table${fe.rules.wild?", counting 1s":""}? If not, call LIAR. If so, bid higher.`:"You start. Guess how many of one face are on the whole table."}</div>
    ${n!=null?`<div class="odds">🧮 Odds this bid is true: ${Math.round(n*100)}%</div>`:""}
    ${JE()}
    ${Xt?`<div class="msg" style="color:var(--blue)">${Xt==="fidget"?"Tap a die to reroll it":Xt==="swap"?"Tap a die to swap away":"Tap an opponent to peek"} · <u id="cancelpick">cancel</u></div>`:""}
    <div class="picker">
      <div class="count"><button id="minus">−</button><span class="n">${Zt.count}</span><button id="plus">+</button></div>
      <div class="faces">${fe.faces().map(r=>`<button data-f="${r}" class="${r===Zt.face?"sel":""}">${Cs(r,30)}</button>`).join("")}</div>
    </div>
    <div class="msg ${t?"err":""}">${t||(e?"Double Down: raise again, or pass.":Li?"🧊 Freeze is on for this bid":s?'<u id="fidget">🔄 Fidget: reroll a die</u>':"")}</div>
    <div class="actions">
      <button class="btn" id="bid" ${t?"disabled":""}>Bid ${Zt.count} × ${Zt.face}</button>
      ${e?'<button class="btn ghost" id="pass" style="grid-column:span 2">Pass</button>':`<button class="btn red" id="liar" ${fe.bid?"":"disabled"}>LIAR</button>
      <button class="btn felt" id="spot" ${fe.bid?"":"disabled"}>SPOT ON</button>`}
    </div>`),et("#minus",()=>{Zt.count=Math.max(1,Zt.count-1),nn()}),et("#plus",()=>{Zt.count=Math.min(fe.totalDice()*2,Zt.count+1),nn()});for(const r of document.querySelectorAll("[data-f]"))et(r,()=>{Zt.face=+r.dataset.f,nn()});for(const r of document.querySelectorAll(".mydice button"))et(r,()=>QE(+r.dataset.i));et("#cancelpick",()=>{Xt=null,er(!1),nn()}),et("#fidget",()=>{Xt="fidget",nn()}),et("#bid",ZE),et("#pass",()=>{fe.passDouble(),p0()}),et("#liar",()=>Xx("liar")),et("#spot",()=>Xx("spot")),Os()}function p0(){Xt=null,er(!1);const i=jr;jr=null,i?.()}function ZE(){try{const i=Li,e=fe.doBid("you",Zt.count,Zt.face,{freeze:i});if(i&&(Pe.useTrick("freeze"),Li=!1,cn("🧊 Frozen: they must call Liar or raise by 2")),je.bid(),e.again){Zt={...fe.minBid()},nn();return}p0()}catch(i){cn(i.message)}}async function Xx(i){if(fe.phase!=="bidding")return;d0(i),je.liar(),dt.shake(.3);const e=fe.challenge("you",i);Xt=null,er(!1),Pi('<div class="center"><p>Lifting the cups…</p></div>'),await El(e),p0()}async function QE(i){if(Xt==="fidget")fe.fidget(i),Xt=null,je.rattle(),await dt.refreshMine(fe),nn();else if(Xt==="swap"){const e=fe.trickSwap(i);Pe.useTrick("swap"),Xt=null,cn(`Swapped with ${yn(e.from)}`),je.rattle(),await dt.refreshMine(fe),nn()}}function er(i){for(const[e,t]of Ei)t.classList.toggle("pick",i&&!fe.players.find(n=>n.id===e).out);pl=i?jE:null}function jE(i){fe.trickPeek(i),Pe.useTrick("peek"),Xt=null,er(!1),dt.showKnown(fe),cn(`You peek under ${yn(i)}’s cup`),nn()}function e9(i){if(jr){if(i==="freeze"){Li=!Li,nn();return}if(i==="shake"){if(!fe.canPreBid())return cn("Use it before you bid");fe.trickShake(),Pe.useTrick("shake"),je.rattle(),dt.refreshMine(fe).then(nn);return}if(i==="swap"){Xt="swap",nn();return}i==="peek"&&(Xt="peek",er(!0),nn())}}async function El(i){f0(),ft("#tags").classList.add("revealing");const e=i.bid.face,t=(c,l)=>{const u=dt.seat(l).meshes.map(p=>p.userData.die);return hi(c,u,e,fe.rules.wild)};await dt.setView("top"),await dt.reveal(fe,i,t),Pe.applyRound(i);const n=yn(i.caller);yn(i.bidder);let s,r;i.kind==="liar"?s=i.correct?`${n} ${ji(i.caller,"were","was")} right!`:`${n} ${ji(i.caller,"were","was")} wrong!`:s=i.correct?"Spot on!":"Not spot on";const a=i.caller==="you"&&i.correct||i.bidder==="you"&&i.kind==="liar"&&!i.correct||!i.losers.includes("you")&&i.losers.length;r=i.losers.includes("you")&&!i.saved?"var(--red)":"var(--teal)";const o=[];o.push(`There ${i.total===1?"was":"were"} <b>${i.total} ×</b> ${Cs(e,22)} for a bid of ${i.bid.count}.`);for(const c of i.losers)o.push(`${yn(c)} ${ji(c,"lose","loses")} a die${c==="you"?" and down a hot-sauce shot 🌶️":" and downs a hot-sauce shot 🌶️"}.`);i.saved&&o.push("Thick Skin saved your die."),i.gainer&&o.push(`${yn(i.gainer)} ${ji(i.gainer,"win","wins")} a die back.`);for(const c of i.shattered)o.push(`${yn(c.pid)}’s glass die shattered!`);i.eliminated&&o.push(`${yn(i.eliminated)} ${ji(i.eliminated,"are","is")} out!`),Pi(`<div class="result center">
    <h3 style="color:${r}">${s}</h3>
    ${o.map(c=>`<p class="bidline" style="min-height:0">${c}</p>`).join("")}
    ${i.notes.length?`<p class="notes">${i.notes.join(" · ")}</p>`:""}
    <button class="btn" id="next" style="min-width:60%;margin-top:6px">${fe.over?"Continue":"Next round"}</button></div>`),i.shattered.length&&je.shatter(),i.losers.includes("you")&&!i.saved?(je.bad(),ft("#panel").classList.add("shake"),setTimeout(()=>ft("#panel").classList.remove("shake"),600)):a&&je.good(),i.chips&&(cl(`+${i.chips} 🪙`),je.chip()),Os();for(const c of i.losers){const l=dt.character(c);l?l.drink(dt).then(()=>{fe.players.find(d=>d.id===c).out&&l.slump(dt)}):ll()}const x=i.correct?i.caller:i.bidder;i.losers.includes(x)||dt.character(x)?.cheer(dt),x!=="you"&&!i.losers.includes(x)&&Go(x,i.losers.includes("you")?"lol":"smirk",.6);for(const c of i.losers)c!=="you"&&Go(c,Math.random()<.5?"hot":"grr",.45);for(const c of i.losers){const l=fe.players.find(p=>p.id===c),d=i.shattered.find(p=>p.pid===c),u=d?d.die:l.lost.at(-1);u&&dt.loseDie(c,u)}ps(),await new Promise(c=>{et("#next",c),As&&setTimeout(c,900)})}async function t9(){const i=!fe.human.out,e=Pe.finishTable(i);if(h0(),document.body.classList.add("full"),i){je.win(),Yn(`<div class="logo" style="font-size:72px;margin-top:20px">TABLE<br><span>WON</span></div>
      <div class="card" id="pay"></div>
      <div class="big-chips" id="total">🪙 ${Pe.chips-e.total}</div>
      <button class="btn" id="go" hidden>${e.runWon?"Finish the run":"To the shop"}</button>`);let t=Pe.chips-e.total;for(const[n,s]of e.lines){await as(420),ft("#pay").insertAdjacentHTML("beforeend",`<div class="payline"><span>${n}</span><b>+${s}</b></div>`);for(let r=0;r<s;r++)t++,ft("#total").textContent=`🪙 ${t}`,je.chip(),await as(60)}ft("#go").hidden=!1,et("#go",()=>e.runWon?s9():Js()),As&&setTimeout(()=>ft("#go")?.click(),20)}else Pe.status==="lost"?r9():(je.bad(),Yn(`<div class="logo" style="font-size:80px;margin-top:30px">BUSTED</div>
      <div class="card"><h2>You lost the table</h2><p>You lose a heart. Try this table again.</p><p class="pill red" style="align-self:flex-start">${u0(Pe.hearts)}</p></div>
      <button class="btn" id="go">Back to the map</button>`),et("#go",Zr))}function n9(i,e){const t=i.kind==="charm"?En[i.key]:i.kind==="trick"?Xn[i.key]:Gs[i.key],n=i.kind==="die"?Ii({type:i.key,face:5,face2:2,loadedFace:5},44):t.icon,s=i.kind==="die"?"Die":i.kind==="trick"?"Trick":"Charm";return`<div class="offer ${i.sold?"sold":""}"><span class="tagline">${s}</span><div class="ic">${n}</div><div class="nm">${t.name}</div><div class="ds">${t.desc}</div>
    <button class="btn small" data-buy="${e}" ${i.sold||Pe.chips<i.price?"disabled":""}>${i.sold?"Sold":`Buy · ${i.price} 🪙`}</button></div>`}function Js(){document.body.classList.add("full"),Pe.status="shop",h0();const i=[...Pe.shop.offers,...Pe.shop.tricks];Yn(`
    <div class="row" style="justify-content:space-between"><h2 style="margin:0;font:400 46px var(--head);letter-spacing:.04em">THE BACK ROOM</h2><span class="pill gold" style="font-size:20px">🪙 ${Pe.chips}</span></div>
    <div class="offers">${i.map(n9).join("")}</div>
    <button class="btn ghost" id="reroll" ${Pe.chips<Pe.rerollCost()?"disabled":""}>Reroll the shop · ${Pe.rerollCost()} 🪙</button>
    <div class="card"><span class="tagline">Your dice</span><div class="kit">${Pe.bag.map(e=>Ii(e,38)).join("")}</div>
      <span class="tagline">Charms ${Pe.charms.length}/5</span>
      <div class="kit">${Pe.charms.map((e,t)=>`<button class="btn ghost small" data-sell="${t}">${En[e].icon} ${En[e].name} · sell +${Math.floor(En[e].price/2)}</button>`).join("")||'<span class="tagline">None</span>'}</div>
      <span class="tagline">Tricks ${Pe.tricks.length}/2</span>
      <div class="kit">${Pe.tricks.map(e=>`<span class="pill" style="color:var(--blue)">${Xn[e].icon} ${Xn[e].name}</span>`).join("")||'<span class="tagline">None</span>'}</div></div>
    <button class="btn" id="next">Next table →</button>`);for(const e of document.querySelectorAll("[data-buy]"))et(e,()=>i9(i[+e.dataset.buy]));for(const e of document.querySelectorAll("[data-sell]"))et(e,()=>{Pe.sellCharm(+e.dataset.sell),je.chip(),Js()});et("#reroll",()=>{try{Pe.reroll(),je.rattle(),Js()}catch(e){cn(e.message)}}),et("#next",()=>{Pe.leaveShop(),Zr()})}function i9(i){const e=n=>{try{Pe.buy(i,n),je.buy(),cl(`-${i.price} 🪙`),Js()}catch(s){cn(s.message)}};if(i.kind!=="die")return e();const t=Jr(`<h2>Replace which die?</h2><p>Your new ${Gs[i.key].name} die takes its place.</p>
    <div class="kit" style="justify-content:center">${Pe.bag.map((n,s)=>`<button class="btn ghost small" data-slot="${s}" style="padding:4px">${Ii(n,40)}</button>`).join("")}</div>`,[["Cancel","btn ghost",n=>n()]]);for(const n of t.querySelectorAll("[data-slot]"))et(n,()=>{const s=+n.dataset.slot;if(t.remove(),i.key!=="loaded")return e({slot:s});const r=Jr(`<h2>Which face?</h2><p>Your Loaded die will roll it twice as often.</p>
      <div class="faces" style="justify-content:center">${[1,2,3,4,5,6].map(a=>`<button data-lf="${a}">${Cs(a,40)}</button>`).join("")}</div>`,[["Cancel","btn ghost",a=>a()]]);for(const a of r.querySelectorAll("[data-lf]"))et(a,()=>{r.remove(),e({slot:s,loadedFace:+a.dataset.lf})})})}function gl(){const i=Pe.stats;return`<div class="card"><div class="payline"><span>Tables won</span><b>${i.tablesWon}</b></div><div class="payline"><span>Correct calls</span><b>${i.challengesWon}</b></div><div class="payline"><span>Chips earned</span><b>${i.chipsEarned}</b></div></div>`}function s9(){localStorage.removeItem(fs),je.win(),Yn(`<div class="logo" style="margin-top:30px">YOU<br>WIN</div><p style="text-align:center">You cleared all nine tables. Nobody calls your bluff.</p>${gl()}<button class="btn" id="go">New run</button>`),et("#go",Ri)}function r9(){localStorage.removeItem(fs),je.bad(),Yn(`<div class="logo" style="margin-top:30px;color:var(--red)">RUN<br>OVER</div><p style="text-align:center">Out of hearts at table ${Pe.index+1} of 9.</p>${gl()}<button class="btn" id="go">Try again</button>`),et("#go",Ri)}const ui=OE({scene:dt,$:ft,on:et,showScreen:Yn,hideScreen:hl,panel:Pi,toast:cn,stamp:d0,flash:ll,bubble:Qr,clearBubbles:f0,buildTags:fl,updateTags:ps,faceSvg:Cs,dieSvg:Ii,showEmote:Kr,modal:Jr,pause:as,FAST:As,title:()=>Ri(),avatar:()=>Vn,table:()=>fe,setTable:i=>{fe=i}});Ri();window.__bluff={get run(){return Pe},get table(){return fe},get tables(){return ui},scene:dt};
