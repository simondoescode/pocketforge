(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const s of document.querySelectorAll('link[rel="modulepreload"]'))n(s);new MutationObserver(s=>{for(const r of s)if(r.type==="childList")for(const a of r.addedNodes)a.tagName==="LINK"&&a.rel==="modulepreload"&&n(a)}).observe(document,{childList:!0,subtree:!0});function t(s){const r={};return s.integrity&&(r.integrity=s.integrity),s.referrerPolicy&&(r.referrerPolicy=s.referrerPolicy),s.crossOrigin==="use-credentials"?r.credentials="include":s.crossOrigin==="anonymous"?r.credentials="omit":r.credentials="same-origin",r}function n(s){if(s.ep)return;s.ep=!0;const r=t(s);fetch(s.href,r)}})();function ms(i=Date.now()){let e=i>>>0;const t=()=>{e=e+1831565813>>>0;let n=e;return n=Math.imul(n^n>>>15,n|1),n^=n+Math.imul(n^n>>>7,n|61),((n^n>>>14)>>>0)/4294967296};return t.int=n=>Math.floor(t()*n),t.pick=n=>n[Math.floor(t()*n.length)],t.shuffle=n=>{const s=[...n];for(let r=s.length-1;r>0;r--){const a=Math.floor(t()*(r+1));[s[r],s[a]]=[s[a],s[r]]}return s},t}const Zs={standard:{name:"Standard",price:0,desc:"A normal six-sided die."},loaded:{name:"Loaded",price:4,desc:"Pick a face. It rolls that face twice as often."},glass:{name:"Glass",price:6,desc:"Counts as two of its face. Shatters if you lose a challenge while it matches the bid."},lead:{name:"Lead",price:5,desc:"Always shows 1, so it’s always wild."},echo:{name:"Echo",price:5,desc:"Copies the face you have most of."},split:{name:"Split",price:6,desc:"Shows two faces and counts as both."}},An={cardSharp:{name:"Card Sharp",price:6,icon:"🃏",desc:"See one random opponent die each round."},doubleDown:{name:"Double Down",price:5,icon:"⏫",desc:"You may raise twice in a row, once per round."},pokerFace:{name:"Poker Face",price:5,icon:"😐",desc:"+3 chips for each bluff of yours that survives a round."},thickSkin:{name:"Thick Skin",price:7,icon:"🛡️",desc:"Your first lost challenge at each table costs no die."},spotSniper:{name:"Spot Sniper",price:5,icon:"🎯",desc:"Spot on calls pay triple chips."},hoarder:{name:"Hoarder",price:4,icon:"🐷",desc:"+1 chip for every 5 you hold when you win a table, up to +5."},fidget:{name:"Fidget",price:5,icon:"🔄",desc:"Reroll one of your dice once per round, before you bid."},counter:{name:"Counter",price:4,icon:"🧮",desc:"Shows the odds that the current bid is true."},taxCollector:{name:"Tax Collector",price:6,icon:"💰",desc:"+1 chip every time an opponent loses a die."},lastStand:{name:"Last Stand",price:6,icon:"🔥",desc:"With one die left, it counts twice."}},ni={peek:{name:"Peek",price:3,icon:"👁️",desc:"See all of one player’s dice this round."},shake:{name:"Shake Again",price:3,icon:"🎲",desc:"Reroll all your dice, before you bid."},swap:{name:"Swap",price:3,icon:"🔀",desc:"Trade one of your dice blind with the next player."},freeze:{name:"Freeze",price:3,icon:"🧊",desc:"Use with a bid: the next player must call Liar or raise the count by 2."}},no={dealer:{name:"The Dealer",curse:"noWilds",desc:"No wild 1s at this table."},double:{name:"Madame Double",curse:"raiseTwo",desc:"Every raise must add at least 2 to the count."},shade:{name:"The Shade",curse:"hideSixes",desc:"Your own 6s are hidden from you."}},io={cautious:{name:"Cautious",callBelow:.48,bluff:.05,spot:.1},bluffer:{name:"Bluffer",callBelow:.3,bluff:.4,spot:.05},statistician:{name:"Statistician",callBelow:.42,bluff:.1,spot:.25},copycat:{name:"Copycat",callBelow:.4,bluff:.15,spot:.1},boss:{name:"Boss",callBelow:.44,bluff:.18,spot:.3},rookie:{name:"Rookie",callBelow:.57,bluff:.03,spot:0}},sd=[["Moss","cautious"],["Vex","bluffer"],["Abacus","statistician"],["Parrot","copycat"],["Juniper","statistician"],["Bramble","bluffer"],["Nettle","cautious"],["Tansy","copycat"]],so=[{act:1,opps:[3,3],rookie:!0},{act:1,opps:[4,3]},{act:1,opps:[4,4],boss:"dealer"},{act:2,opps:[4,4,3]},{act:2,opps:[4,4,4]},{act:2,opps:[5,4,4],boss:"double"},{act:3,opps:[5,4,4]},{act:3,opps:[5,5,4]},{act:3,opps:[5,5,5],boss:"shade"}],rd=5,ad=4,od=3;let ro=0;function Dn(i="standard",e={}){return{id:++ro,type:i,...e}}function _a(i,e){if(i.type==="lead")return i.face=1,i;if(i.type==="loaded"){const t=e()*7;if(t<2)i.face=i.loadedFace;else{const n=[1,2,3,4,5,6].filter(s=>s!==i.loadedFace);i.face=n[Math.floor(t-2)]??n[4]}return i}if(i.face=1+e.int(6),i.type==="split"){let t;do t=1+e.int(6);while(t===i.face);i.face2=t}return i}function mc(i,e){if(i.type==="lead")return[1];if(i.type==="split")return[i.face,i.face2];if(i.type==="echo"){const t={};for(const s of e)if(s!==i&&s.type!=="echo")for(const r of mc(s,e))t[r]=(t[r]||0)+1;const n=Object.entries(t).sort((s,r)=>r[1]-s[1]||r[0]-s[0])[0];return[n?+n[0]:i.face]}return[i.face]}function Sn(i,e,t,n){const s=mc(i,e);return s.includes(t)||n&&t!==1&&s.includes(1)?i.type==="glass"?2:1:0}function ao(i,e,t){let n=0;for(const s of i.dice)n+=Sn(s,i.dice,e,t);return i.charms?.includes("lastStand")&&i.dice.length===1&&(n*=2),n}function xd(i,e){let t=1;for(let n=1;n<=e;n++)t=t*(i-e+n)/n;return t}function j0(i,e,t){if(e<=0)return 1;if(e>i)return 0;let n=0;for(let s=e;s<=i;s++)n+=xd(i,s)*t**s*(1-t)**(i-s);return Math.min(1,n)}class ua{constructor({players:e,rules:t,R:n,starter:s=0,script:r=null}){this.players=e.map(a=>({...a,lost:[],out:!1,charms:a.charms||[]})),this.rules={wild:!0,raiseTwo:!1,hideSixes:!1,noSpot:!1,...t},this.script=r,this.R=n,this.starter=s,this.round=0,this.log=[],this.thickSkinUsed=!1,this.over=!1}get human(){return this.players.find(e=>e.human)}alive(){return this.players.filter(e=>!e.out)}totalDice(){return this.alive().reduce((e,t)=>e+t.dice.length,0)}faces(){return this.rules.wild?[2,3,4,5,6]:[1,2,3,4,5,6]}nextAlive(e){const t=this.players.length;for(let n=1;n<=t;n++){const s=(e+n)%t;if(!this.players[s].out)return s}return e}startRound(){this.round++;for(const n of this.alive())n.dice.forEach(s=>_a(s,this.R));const e=this.script?.[this.round-1];if(e){for(const s of this.alive()){const r=e.faces?.[s.id];r&&s.dice.forEach((a,o)=>{r[o]!=null&&a.type==="standard"&&(a.face=r[o])})}const n=this.players.findIndex(s=>s.id===e.starter);n>=0&&(this.starter=n)}this.players[this.starter].out&&(this.starter=this.nextAlive(this.starter)),this.turn=this.starter,this.bid=null,this.bids=[],this.phase="bidding",this.frozen=!1,this.doubleArmed=!1,this.rf={fidget:!1,doubleDown:!1,bidYet:!1,trickUsed:!1},this.known=new Map;const t=this.human;if(t&&!t.out&&t.charms.includes("cardSharp")){const n=this.alive().filter(s=>s!==t).flatMap(s=>s.dice);if(n.length){const s=this.R.pick(n);this.known.set(s.id,!0)}}return this}checkBid(e,t){if(!this.faces().includes(t))return"You can’t bid on that face here.";if(!Number.isInteger(e)||e<1)return"Bid at least one.";const n=this.bid;return n?this.rules.raiseTwo||this.frozen?e>=n.count+2?"":`Raise the count by at least 2 (to ${n.count+2}).`:e>n.count||e===n.count&&t>n.face?"":"Raise the count, or keep it and pick a higher face.":""}minBid(){const e=this.bid,t=this.faces();if(!e)return{count:1,face:t[0]};if(this.rules.raiseTwo||this.frozen)return{count:e.count+2,face:e.face};const n=t.find(s=>s>e.face);return n?{count:e.count,face:n}:{count:e.count+1,face:t[0]}}doBid(e,t,n,{freeze:s=!1}={}){if(this.phase!=="bidding"||this.players[this.turn].id!==e)throw new Error("Not your turn");const r=this.checkBid(t,n);if(r)throw new Error(r);const a=this.players[this.turn];return this.bid={count:t,face:n,by:e},this.bids.push({...this.bid,total:this.trueTotal(n)}),this.frozen=!!s,a.human&&(this.rf.bidYet=!0),a.human&&a.charms.includes("doubleDown")&&!this.rf.doubleDown&&!s?(this.doubleArmed=!0,this.rf.doubleDown=!0,{type:"bid",pid:e,count:t,face:n,again:!0}):(this.doubleArmed=!1,this.turn=this.nextAlive(this.turn),{type:"bid",pid:e,count:t,face:n})}passDouble(){this.doubleArmed&&(this.doubleArmed=!1,this.turn=this.nextAlive(this.turn))}trueTotal(e){return this.alive().reduce((t,n)=>t+ao(n,e,this.rules.wild),0)}challenge(e,t){if(this.phase!=="bidding"||!this.bid)throw new Error("Nothing to challenge");if(t==="spot"&&this.rules.noSpot)throw new Error("No spot on at this table");if(this.players[this.turn].id!==e)throw new Error("Not your turn");this.doubleArmed&&(this.doubleArmed=!1);const n=this.players[this.turn],s=this.players.find(f=>f.id===this.bid.by),{count:r,face:a}=this.bid,o=this.trueTotal(a),x=this.alive().map(f=>({id:f.id,n:ao(f,a,this.rules.wild)})),c={kind:t,caller:n.id,bidder:s.id,bid:{count:r,face:a},total:o,perPlayer:x,chips:0,notes:[],losers:[],gainer:null,shattered:[]},d=this.human;if(t==="liar"){const f=o>=r?n:s;c.correct=o<r,this._lose(f,c),d&&n===d&&c.correct&&(c.chips+=1,c.notes.push("+1 chip for a correct call"))}else if(c.correct=o===r,c.correct){if(this._gain(n,c),d&&n===d){const f=d.charms.includes("spotSniper")?6:2;c.chips+=f,c.notes.push(`+${f} chips for spot on`)}}else this._lose(n,c);if(d&&d.charms.includes("pokerFace")&&!c.losers.includes(d.id)){const f=this.bids.filter(E=>E.by===d.id&&E.total<E.count&&!(E===this.bids.at(-1)&&t==="liar")).length;f&&(c.chips+=3*f,c.notes.push(`+${3*f} chips: Poker Face`))}this.phase="reveal";const u=this.players.find(f=>f.id===c.losers[0]);this.starter=u?this.players.indexOf(u):this.players.indexOf(n),u?.out&&(this.starter=this.nextAlive(this.starter));const l=d&&d.out;return(this.alive().length<=1||l)&&(this.over=!0,c.over=!0,c.won=!l&&d?!0:this.alive()[0]?.id),this.log.push(c),c}_lose(e,t){const n=this.human;if(e===n&&n.charms.includes("thickSkin")&&!this.thickSkinUsed){this.thickSkinUsed=!0,t.saved=e.id,t.notes.push("Thick Skin saved your die");return}const s=this.bid.face;let r=e.dice.findIndex(o=>o.type==="glass"&&Sn(o,e.dice,s,this.rules.wild)>0);r>=0?t.shattered.push({pid:e.id,die:e.dice[r]}):(r=e.dice.findIndex(o=>o.type==="standard"),r<0&&(r=e.dice.length-1));const[a]=e.dice.splice(r,1);t.shattered.some(o=>o.die===a)||e.lost.push(a),t.losers.push(e.id),e.dice.length||(e.out=!0,t.eliminated=e.id),n&&e!==n&&n.charms.includes("taxCollector")&&(t.chips+=1,t.notes.push("+1 chip: Tax Collector"))}_gain(e,t){e.lost.length&&(e.dice.push(e.lost.pop()),t.gainer=e.id)}canPreBid(){return this.phase==="bidding"&&this.players[this.turn]?.human&&!this.rf.bidYet}fidget(e){const t=this.human;if(!t.charms.includes("fidget")||this.rf.fidget||!this.canPreBid())throw new Error("Can’t fidget now");this.rf.fidget=!0,_a(t.dice[e],this.R)}trickPeek(e){const t=this.players.find(n=>n.id===e);for(const n of t.dice)this.known.set(n.id,!0)}trickShake(){if(!this.canPreBid())throw new Error("Use it before you bid");this.human.dice.forEach(e=>_a(e,this.R))}trickSwap(e){const t=this.human,n=this.players[this.nextAlive(this.players.indexOf(t))],s=this.R.int(n.dice.length),r=t.dice[e],a=n.dice[s];return t.dice[e]=a,n.dice[s]=r,{from:n.id,got:a}}humanOdds(){const e=this.human;if(!this.bid||!e)return null;const{count:t,face:n}=this.bid,s=this.rules.wild;let r=0;const a=[];for(const x of e.dice){if(this.rules.hideSixes&&x.face===6&&x.type!=="split"){a.push(x);continue}r+=Sn(x,e.dice,n,s)}e.charms.includes("lastStand")&&e.dice.length===1&&(r*=2);for(const x of this.alive())if(x!==e)for(const c of x.dice)this.known.has(c.id)?r+=Sn(c,x.dice,n,s):a.push(c);const o=t-r;return o<=0?1:gc(a,n,s).slice(o).reduce((x,c)=>x+c,0)}}function Ec(i,e,t){const n=t&&e!==1?.3333333333333333:.16666666666666666;if(i.type==="lead")return t||e===1?[0,1,0]:[1,0,0];if(i.type==="glass")return[1-n,0,n];if(i.type==="split"){const s=t&&e!==1?.6:.3333333333333333;return[1-s,s,0]}return[1-n,n,0]}function gc(i,e,t){let n=[1];for(const s of i){const r=Ec(s,e,t),a=new Array(n.length+2).fill(0);n.forEach((o,x)=>r.forEach((c,d)=>{a[x+d]+=o*c})),n=a}return n}function x0(i,e,t){const n=i.players.find(c=>c.id===t),s=i.rules.wild;let r=0,a=0;const o=[];if(n&&!n.out){for(const c of n.dice){if(i.rules.hideSixes&&n.human&&c.face===6&&c.type!=="split"){o.push(c);continue}r+=Sn(c,n.dice,e,s)}n.charms?.includes("lastStand")&&n.dice.length===1&&(r*=2)}for(const c of i.alive())if(c!==n)for(const d of c.dice)i.known?.has(d.id)?a+=Sn(d,c.dice,e,s):o.push(d);const x=o.reduce((c,d)=>c+Ec(d,e,s).reduce((u,l,f)=>u+l*f,0),0);return{mine:r,seen:a,hidden:o.length,expected:r+a+x}}function Ac(i,e=i.R){const t=i.players[i.turn],n=io[t.personality]||io.statistician,s=i.rules.wild,r=i.alive().filter(g=>g!==t).flatMap(g=>g.dice);r.length;const a=g=>ao(t,g,s),o={},x=g=>o[g]||(o[g]=gc(r,g,s)),c=(g,h)=>{const m=g-a(h);return m<=0?1:x(h).slice(m).reduce((_,S)=>_+S,0)},d=(g,h)=>x(h)[g-a(h)]||0,u=i.bid;if(u){const g=c(u.count,u.face),h=!i.rules.noSpot;if(g<n.callBelow)return h&&d(u.count,u.face)>.3&&e()<n.spot?{action:"spot"}:{action:"liar"};if(h&&d(u.count,u.face)>.36&&e()<n.spot*.5)return{action:"spot"}}const l=i.minBid(),f=[];for(let g=l.count;g<=l.count+3;g++)for(const h of i.faces())i.checkBid(g,h)===""&&f.push({c:g,f:h,p:c(g,h),mine:a(h)});if(!f.length)return{action:"liar"};if(e()<n.bluff){const g=f.filter(h=>h.mine===0).sort((h,m)=>h.c-m.c);if(g.length){const h=g[0];return{action:"bid",count:h.c,face:h.f}}}if(t.personality==="copycat"&&u){const g=f.filter(h=>h.f===u.face).sort((h,m)=>h.c-m.c)[0];if(g&&g.p>=.45)return{action:"bid",count:g.c,face:g.f}}f.sort((g,h)=>h.p-g.p||g.c-h.c||h.mine-g.mine);const E=f[0];if(u&&E.p<n.callBelow*.9)return{action:"liar"};if(!u){const g=[...i.faces()].sort((_,S)=>a(S)-a(_)||S-_)[0],h=x(g).reduce((_,S,C)=>_+S*C,0),m=a(g)+Math.floor(h*.7);return{action:"bid",count:Math.max(1,m),face:g}}return{action:"bid",count:E.c,face:E.f}}class ha{constructor(e=(Date.now()^Math.random()*1e9)>>>0){this.seed=e,this.R=ms(e),this.index=0,this.hearts=od,this.chips=ad,this.bag=Array.from({length:rd},()=>Dn()),this.charms=[],this.tricks=[],this.stats={tablesWon:0,challengesWon:0,bluffs:0,chipsEarned:0},this.shop=null,this.status="map"}get spec(){return so[this.index]}get boss(){return this.spec.boss?no[this.spec.boss]:null}newTable(){const e=this.spec,t=this.R,n=t.shuffle(sd),s=e.opps.map((o,x)=>{const[c,d]=n[x];return{id:"ai"+x,name:c,personality:d,dice:Array.from({length:o},()=>Dn())}});if(e.rookie)for(const o of s)o.personality="rookie";e.boss&&(s[0].name=no[e.boss].name,s[0].personality="boss",s[0].boss=e.boss);const r={id:"you",name:"You",human:!0,dice:this.bag.map(o=>({...o})),charms:[...this.charms]},a={wild:e.boss!=="dealer",raiseTwo:e.boss==="double",hideSixes:e.boss==="shade",noSpot:!!e.rookie};return this.status="table",this.table=new ua({players:[r,...s],rules:a,R:t,starter:t.int(s.length+1)}),this.table}applyRound(e){e.chips&&(this.chips+=e.chips,this.stats.chipsEarned+=e.chips),e.caller==="you"&&e.correct&&this.stats.challengesWon++;for(const t of e.shattered)if(t.pid==="you"){const n=this.bag.findIndex(s=>s.id===t.die.id);n>=0&&(this.bag[n]=Dn())}}finishTable(e){if(e){const t=this.table.human,n=[["Table won",5],["Dice left",t.dice.length]];this.charms.includes("hoarder")&&n.push(["Hoarder",Math.min(5,Math.floor(this.chips/5))]);const s=n.reduce((r,a)=>r+a[1],0);return this.chips+=s,this.stats.chipsEarned+=s,this.stats.tablesWon++,this.index++,this.index>=so.length?(this.status="won",{lines:n,total:s,runWon:!0}):(this.openShop(),{lines:n,total:s})}return this.hearts--,this.status=this.hearts<=0?"lost":"map",{lost:!0,hearts:this.hearts}}openShop(){this.status="shop",this.shop={rerolls:0,offers:[],tricks:[]},this.rollShop()}rollShop(){const e=this.R,t=Object.keys(An).filter(a=>!this.charms.includes(a)),n=Object.keys(Zs).filter(a=>a!=="standard"),s=[],r=new Set;for(;s.length<3;){const a=e()<.45||!t.length,o=a?e.pick(n):e.pick(t);r.has(o)||(r.add(o),s.push(a?{kind:"die",key:o,price:Zs[o].price}:{kind:"charm",key:o,price:An[o].price}))}this.shop.offers=s,this.shop.tricks=e.shuffle(Object.keys(ni)).slice(0,2).map(a=>({kind:"trick",key:a,price:ni[a].price}))}rerollCost(){return 2+this.shop.rerolls}reroll(){const e=this.rerollCost();if(this.chips<e)throw new Error("Not enough chips");this.chips-=e,this.shop.rerolls++,this.rollShop()}buy(e,{slot:t,loadedFace:n}={}){if(e.sold)throw new Error("Sold out");if(this.chips<e.price)throw new Error("Not enough chips");if(e.kind==="charm"){if(this.charms.length>=5)throw new Error("Charm slots full: sell one first");this.charms.push(e.key)}else if(e.kind==="trick"){if(this.tricks.length>=2)throw new Error("You can hold 2 tricks");this.tricks.push(e.key)}else{if(t==null)throw new Error("Pick a die to replace");this.bag[t]=Dn(e.key,e.key==="loaded"?{loadedFace:n||6}:{})}this.chips-=e.price,e.sold=!0}sellCharm(e){const t=this.charms[e];t&&(this.chips+=Math.floor(An[t].price/2),this.charms.splice(e,1))}leaveShop(){this.status="map",this.shop=null}useTrick(e){const t=this.tricks.indexOf(e);if(t<0)throw new Error("No such trick");this.tricks.splice(t,1)}toJSON(){const{seed:e,index:t,hearts:n,chips:s,bag:r,charms:a,tricks:o,stats:x,status:c,shop:d}=this;return{v:1,seed:e,index:t,hearts:n,chips:s,bag:r,charms:a,tricks:o,stats:x,status:c==="table"?"map":c,shop:d,rState:this.R()}}static fromJSON(e){const t=new ha(e.seed);Object.assign(t,{index:e.index,hearts:e.hearts,chips:e.chips,bag:e.bag,charms:e.charms,tricks:e.tricks,stats:e.stats,status:e.status,shop:e.shop}),t.R=ms(e.rState*4294967296>>>0);for(const n of t.bag)ro=Math.max(ro,n.id);return t}}function cd(i,e){const t=["","one","two","three","four","five","six"][i],n={one:"ones",two:"twos",three:"threes",four:"fours",five:"fives",six:"sixes"}[t];return e===1?t:n}const c0="187",ld=0,ex=1,dd=2,Hs=1,ud=2,Us=3,Ui=0,en=1,pn=2,ls=0,Gs=1,tx=2,nx=3,ix=4,hd=5,rs=100,fd=101,pd=102,md=103,Ed=104,gd=200,Ad=201,Cd=202,_d=203,Cc=204,_c=205,vd=206,Bd=207,Dd=208,yd=209,Md=210,Fd=211,bd=212,Sd=213,wd=214,oo=0,xo=1,co=2,Qs=3,lo=4,uo=5,ho=6,fo=7,vc=0,Td=1,Rd=2,ei=0,Bc=1,Dc=2,yc=3,l0=4,Mc=5,Fc=6,bc=7,Sc=300,Es=301,js=302,va=303,Ba=304,er=1e3,Zn=1001,po=1002,Vt=1003,Pd=1004,fr=1005,sn=1006,Da=1007,Ai=1008,xn=1009,wc=1010,Tc=1011,tr=1012,d0=1013,Un=1014,Pn=1015,On=1016,u0=1017,h0=1018,gs=1020,Rc=35902,Pc=35899,Lc=1021,kc=1022,Ln=1023,Di=1026,Ci=1027,Ic=1028,f0=1029,Oi=1030,p0=1031,m0=1033,Or=33776,zr=33777,Hr=33778,Gr=33779,mo=35840,Eo=35841,go=35842,Ao=35843,Co=36196,_o=37492,vo=37496,Bo=37488,Do=37489,Kr=37490,yo=37491,Mo=37808,Fo=37809,bo=37810,So=37811,wo=37812,To=37813,Ro=37814,Po=37815,Lo=37816,ko=37817,Io=37818,No=37819,Uo=37820,Oo=37821,zo=36492,Ho=36494,Go=36495,Vo=36283,Wo=36284,Jr=36285,$o=36286,Ld=3200,Xo=0,kd=1,Ei="",St="srgb",Zr="srgb-linear",Qr="linear",ft="srgb",ya=7680,Id=519,Nd=512,Ud=513,Od=514,Nc=515,zd=516,Hd=517,Uc=518,Oc=519,Gd=35044,sx="300 es",Mn=2e3,nr=2001;function Vd(i){for(let e=i.length-1;e>=0;--e)if(i[e]>=65535)return!0;return!1}function jr(i){return document.createElementNS("http://www.w3.org/1999/xhtml",i)}function Wd(){const i=jr("canvas");return i.style.display="block",i}const rx={};function ax(...i){const e="THREE."+i.shift();console.log(e,...i)}function zc(i){const e=i[0];if(typeof e=="string"&&e.startsWith("TSL:")){const t=i[1];t&&t.isStackTrace?i[0]+=" "+t.getLocation():i[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return i}function Ve(...i){i=zc(i);const e="THREE."+i.shift();{const t=i[0];t&&t.isStackTrace?console.warn(t.getError(e)):console.warn(e,...i)}}function dt(...i){i=zc(i);const e="THREE."+i.shift();{const t=i[0];t&&t.isStackTrace?console.error(t.getError(e)):console.error(e,...i)}}function ds(...i){const e=i.join(" ");e in rx||(rx[e]=!0,Ve(...i))}function $d(i,e,t){return new Promise(function(n,s){function r(){switch(i.clientWaitSync(e,i.SYNC_FLUSH_COMMANDS_BIT,0)){case i.WAIT_FAILED:s();break;case i.TIMEOUT_EXPIRED:setTimeout(r,t);break;default:n()}}setTimeout(r,t)})}const Xd={[oo]:oo,[co]:ho,[lo]:lo,[Qs]:uo,[xo]:xo,[ho]:co,[fo]:fo,[uo]:Qs};class Wi{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});const n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){const n=this._listeners;return n===void 0?!1:n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){const n=this._listeners;if(n===void 0)return;const s=n[e];if(s!==void 0){const r=s.indexOf(t);r!==-1&&s.splice(r,1)}}dispatchEvent(e){const t=this._listeners;if(t===void 0)return;const n=t[e.type];if(n!==void 0){e.target=this;const s=n.slice(0);for(let r=0,a=s.length;r<a;r++)s[r].call(this,e);e.target=null}}}const Xt=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],Ma=Math.PI/180,ea=180/Math.PI;function xr(){const i=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(Xt[i&255]+Xt[i>>8&255]+Xt[i>>16&255]+Xt[i>>24&255]+"-"+Xt[e&255]+Xt[e>>8&255]+"-"+Xt[e>>16&15|64]+Xt[e>>24&255]+"-"+Xt[t&63|128]+Xt[t>>8&255]+"-"+Xt[t>>16&255]+Xt[t>>24&255]+Xt[n&255]+Xt[n>>8&255]+Xt[n>>16&255]+Xt[n>>24&255]).toLowerCase()}function it(i,e,t){return Math.max(e,Math.min(t,i))}function qd(i,e){return(i%e+e)%e}function Fa(i,e,t){return(1-t)*i+t*e}function Yd(i){return Math.pow(2,Math.floor(Math.log(i)/Math.LN2))}function E0(i){switch(i.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function Kd(i,e){if(e.constructor===Float32Array)return i;const t=E0(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(i/t,-1)}function Jd(i,e){if(e.constructor===Float32Array)return i;const t=E0(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(i*t)}const U0=class U0{constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("THREE.Vector2: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){const t=this.x,n=this.y,s=e.elements;return this.x=s[0]*t+s[3]*n+s[6],this.y=s[1]*t+s[4]*n+s[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=it(this.x,e.x,t.x),this.y=it(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=it(this.x,e,t),this.y=it(this.y,e,t),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(it(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){const t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;const n=this.dot(e)/t;return Math.acos(it(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){const t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){const n=Math.cos(t),s=Math.sin(t),r=this.x-e.x,a=this.y-e.y;return this.x=r*n-a*s+e.x,this.y=r*s+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}};U0.prototype.isVector2=!0;let Je=U0;class on{constructor(e=0,t=0,n=0,s=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=s}static slerpFlat(e,t,n,s,r,a,o){let x=n[s+0],c=n[s+1],d=n[s+2],u=n[s+3],l=r[a+0],f=r[a+1],E=r[a+2],g=r[a+3];if(u!==g||x!==l||c!==f||d!==E){let h=x*l+c*f+d*E+u*g;h<0&&(l=-l,f=-f,E=-E,g=-g,h=-h);let m=1-o;if(h<.9995){const _=Math.acos(h),S=Math.sin(_);m=Math.sin(m*_)/S,o=Math.sin(o*_)/S,x=x*m+l*o,c=c*m+f*o,d=d*m+E*o,u=u*m+g*o}else{x=x*m+l*o,c=c*m+f*o,d=d*m+E*o,u=u*m+g*o;const _=1/Math.sqrt(x*x+c*c+d*d+u*u);x*=_,c*=_,d*=_,u*=_}}e[t]=x,e[t+1]=c,e[t+2]=d,e[t+3]=u}static multiplyQuaternionsFlat(e,t,n,s,r,a){const o=n[s],x=n[s+1],c=n[s+2],d=n[s+3],u=r[a],l=r[a+1],f=r[a+2],E=r[a+3];return e[t]=o*E+d*u+x*f-c*l,e[t+1]=x*E+d*l+c*u-o*f,e[t+2]=c*E+d*f+o*l-x*u,e[t+3]=d*E-o*u-x*l-c*f,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,s){return this._x=e,this._y=t,this._z=n,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){const n=e._x,s=e._y,r=e._z,a=e._order,o=Math.cos,x=Math.sin,c=o(n/2),d=o(s/2),u=o(r/2),l=x(n/2),f=x(s/2),E=x(r/2);switch(a){case"XYZ":this._x=l*d*u+c*f*E,this._y=c*f*u-l*d*E,this._z=c*d*E+l*f*u,this._w=c*d*u-l*f*E;break;case"YXZ":this._x=l*d*u+c*f*E,this._y=c*f*u-l*d*E,this._z=c*d*E-l*f*u,this._w=c*d*u+l*f*E;break;case"ZXY":this._x=l*d*u-c*f*E,this._y=c*f*u+l*d*E,this._z=c*d*E+l*f*u,this._w=c*d*u-l*f*E;break;case"ZYX":this._x=l*d*u-c*f*E,this._y=c*f*u+l*d*E,this._z=c*d*E-l*f*u,this._w=c*d*u+l*f*E;break;case"YZX":this._x=l*d*u+c*f*E,this._y=c*f*u+l*d*E,this._z=c*d*E-l*f*u,this._w=c*d*u-l*f*E;break;case"XZY":this._x=l*d*u-c*f*E,this._y=c*f*u-l*d*E,this._z=c*d*E+l*f*u,this._w=c*d*u+l*f*E;break;default:Ve("Quaternion: .setFromEuler() encountered an unknown order: "+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){const n=t/2,s=Math.sin(n);return this._x=e.x*s,this._y=e.y*s,this._z=e.z*s,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){const t=e.elements,n=t[0],s=t[4],r=t[8],a=t[1],o=t[5],x=t[9],c=t[2],d=t[6],u=t[10],l=n+o+u;if(l>0){const f=.5/Math.sqrt(l+1);this._w=.25/f,this._x=(d-x)*f,this._y=(r-c)*f,this._z=(a-s)*f}else if(n>o&&n>u){const f=2*Math.sqrt(1+n-o-u);this._w=(d-x)/f,this._x=.25*f,this._y=(s+a)/f,this._z=(r+c)/f}else if(o>u){const f=2*Math.sqrt(1+o-n-u);this._w=(r-c)/f,this._x=(s+a)/f,this._y=.25*f,this._z=(x+d)/f}else{const f=2*Math.sqrt(1+u-n-o);this._w=(a-s)/f,this._x=(r+c)/f,this._y=(x+d)/f,this._z=.25*f}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(it(this.dot(e),-1,1)))}rotateTowards(e,t){const n=this.angleTo(e);if(n===0)return this;const s=Math.min(1,t/n);return this.slerp(e,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){const n=e._x,s=e._y,r=e._z,a=e._w,o=t._x,x=t._y,c=t._z,d=t._w;return this._x=n*d+a*o+s*c-r*x,this._y=s*d+a*x+r*o-n*c,this._z=r*d+a*c+n*x-s*o,this._w=a*d-n*o-s*x-r*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,s=e._y,r=e._z,a=e._w,o=this.dot(e);o<0&&(n=-n,s=-s,r=-r,a=-a,o=-o);let x=1-t;if(o<.9995){const c=Math.acos(o),d=Math.sin(c);x=Math.sin(x*c)/d,t=Math.sin(t*c)/d,this._x=this._x*x+n*t,this._y=this._y*x+s*t,this._z=this._z*x+r*t,this._w=this._w*x+a*t,this._onChangeCallback()}else this._x=this._x*x+n*t,this._y=this._y*x+s*t,this._z=this._z*x+r*t,this._w=this._w*x+a*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){const e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),s=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(s*Math.sin(e),s*Math.cos(e),r*Math.sin(t),r*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}}const O0=class O0{constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("THREE.Vector3: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(ox.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(ox.setFromAxisAngle(e,t))}applyMatrix3(e){const t=this.x,n=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6]*s,this.y=r[1]*t+r[4]*n+r[7]*s,this.z=r[2]*t+r[5]*n+r[8]*s,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){const t=this.x,n=this.y,s=this.z,r=e.elements,a=1/(r[3]*t+r[7]*n+r[11]*s+r[15]);return this.x=(r[0]*t+r[4]*n+r[8]*s+r[12])*a,this.y=(r[1]*t+r[5]*n+r[9]*s+r[13])*a,this.z=(r[2]*t+r[6]*n+r[10]*s+r[14])*a,this}applyQuaternion(e){const t=this.x,n=this.y,s=this.z,r=e.x,a=e.y,o=e.z,x=e.w,c=2*(a*s-o*n),d=2*(o*t-r*s),u=2*(r*n-a*t);return this.x=t+x*c+a*u-o*d,this.y=n+x*d+o*c-r*u,this.z=s+x*u+r*d-a*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){const t=this.x,n=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[4]*n+r[8]*s,this.y=r[1]*t+r[5]*n+r[9]*s,this.z=r[2]*t+r[6]*n+r[10]*s,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=it(this.x,e.x,t.x),this.y=it(this.y,e.y,t.y),this.z=it(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=it(this.x,e,t),this.y=it(this.y,e,t),this.z=it(this.z,e,t),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(it(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){const n=e.x,s=e.y,r=e.z,a=t.x,o=t.y,x=t.z;return this.x=s*x-r*o,this.y=r*a-n*x,this.z=n*o-s*a,this}projectOnVector(e){const t=e.lengthSq();if(t===0)return this.set(0,0,0);const n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return ba.copy(this).projectOnVector(e),this.sub(ba)}reflect(e){return this.sub(ba.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){const t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;const n=this.dot(e)/t;return Math.acos(it(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){const t=this.x-e.x,n=this.y-e.y,s=this.z-e.z;return t*t+n*n+s*s}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){const s=Math.sin(t)*e;return this.x=s*Math.sin(n),this.y=Math.cos(t)*e,this.z=s*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){const t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){const t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),s=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=s,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){const e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}};O0.prototype.isVector3=!0;let G=O0;const ba=new G,ox=new on,z0=class z0{constructor(e,t,n,s,r,a,o,x,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,s,r,a,o,x,c)}set(e,t,n,s,r,a,o,x,c){const d=this.elements;return d[0]=e,d[1]=s,d[2]=o,d[3]=t,d[4]=r,d[5]=x,d[6]=n,d[7]=a,d[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){const t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){const t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){const n=e.elements,s=t.elements,r=this.elements,a=n[0],o=n[3],x=n[6],c=n[1],d=n[4],u=n[7],l=n[2],f=n[5],E=n[8],g=s[0],h=s[3],m=s[6],_=s[1],S=s[4],C=s[7],D=s[2],v=s[5],p=s[8];return r[0]=a*g+o*_+x*D,r[3]=a*h+o*S+x*v,r[6]=a*m+o*C+x*p,r[1]=c*g+d*_+u*D,r[4]=c*h+d*S+u*v,r[7]=c*m+d*C+u*p,r[2]=l*g+f*_+E*D,r[5]=l*h+f*S+E*v,r[8]=l*m+f*C+E*p,this}multiplyScalar(e){const t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){const e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],a=e[4],o=e[5],x=e[6],c=e[7],d=e[8];return t*a*d-t*o*c-n*r*d+n*o*x+s*r*c-s*a*x}invert(){const e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],a=e[4],o=e[5],x=e[6],c=e[7],d=e[8],u=d*a-o*c,l=o*x-d*r,f=c*r-a*x,E=t*u+n*l+s*f;if(E===0)return this.set(0,0,0,0,0,0,0,0,0);const g=1/E;return e[0]=u*g,e[1]=(s*c-d*n)*g,e[2]=(o*n-s*a)*g,e[3]=l*g,e[4]=(d*t-s*x)*g,e[5]=(s*r-o*t)*g,e[6]=f*g,e[7]=(n*x-c*t)*g,e[8]=(a*t-n*r)*g,this}transpose(){let e;const t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){const t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,s,r,a,o){const x=Math.cos(r),c=Math.sin(r);return this.set(n*x,n*c,-n*(x*a+c*o)+a+e,-s*c,s*x,-s*(-c*a+x*o)+o+t,0,0,1),this}scale(e,t){return ds("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(Sa.makeScale(e,t)),this}rotate(e){return ds("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(Sa.makeRotation(-e)),this}translate(e,t){return ds("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(Sa.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){const t=this.elements,n=e.elements;for(let s=0;s<9;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){const n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}};z0.prototype.isMatrix3=!0;let $e=z0;const Sa=new $e,xx=new $e().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),cx=new $e().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Zd(){const i={enabled:!0,workingColorSpace:Zr,spaces:{},convert:function(s,r,a){return this.enabled===!1||r===a||!r||!a||(this.spaces[r].transfer===ft&&(s.r=ti(s.r),s.g=ti(s.g),s.b=ti(s.b)),this.spaces[r].primaries!==this.spaces[a].primaries&&(s.applyMatrix3(this.spaces[r].toXYZ),s.applyMatrix3(this.spaces[a].fromXYZ)),this.spaces[a].transfer===ft&&(s.r=us(s.r),s.g=us(s.g),s.b=us(s.b))),s},workingToColorSpace:function(s,r){return this.convert(s,this.workingColorSpace,r)},colorSpaceToWorking:function(s,r){return this.convert(s,r,this.workingColorSpace)},getPrimaries:function(s){return this.spaces[s].primaries},getTransfer:function(s){return s===Ei?Qr:this.spaces[s].transfer},getToneMappingMode:function(s){return this.spaces[s].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(s,r=this.workingColorSpace){return s.fromArray(this.spaces[r].luminanceCoefficients)},define:function(s){Object.assign(this.spaces,s)},_getMatrix:function(s,r,a){return s.copy(this.spaces[a].fromXYZ).multiply(this.spaces[r].toXYZ)},_getDrawingBufferColorSpace:function(s){return this.spaces[s].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(s=this.workingColorSpace){return this.spaces[s].workingColorSpaceConfig.unpackColorSpace}},e=[.64,.33,.3,.6,.15,.06],t=[.2126,.7152,.0722],n=[.3127,.329];return i.define({[Zr]:{primaries:e,whitePoint:n,transfer:Qr,toXYZ:xx,fromXYZ:cx,luminanceCoefficients:t,workingColorSpaceConfig:{unpackColorSpace:St},outputColorSpaceConfig:{drawingBufferColorSpace:St}},[St]:{primaries:e,whitePoint:n,transfer:ft,toXYZ:xx,fromXYZ:cx,luminanceCoefficients:t,outputColorSpaceConfig:{drawingBufferColorSpace:St}}}),i}const at=Zd();function ti(i){return i<.04045?i*.0773993808:Math.pow(i*.9478672986+.0521327014,2.4)}function us(i){return i<.0031308?i*12.92:1.055*Math.pow(i,.41666)-.055}let Xi;class Qd{static getDataURL(e,t="image/png"){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{Xi===void 0&&(Xi=jr("canvas")),Xi.width=e.width,Xi.height=e.height;const s=Xi.getContext("2d");e instanceof ImageData?s.putImageData(e,0,0):s.drawImage(e,0,0,e.width,e.height),n=Xi}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){const t=jr("canvas");t.width=e.width,t.height=e.height;const n=t.getContext("2d");n.drawImage(e,0,0,e.width,e.height);const s=n.getImageData(0,0,e.width,e.height),r=s.data;for(let a=0;a<r.length;a++)r[a]=ti(r[a]/255)*255;return n.putImageData(s,0,0),t}else if(e.data){const t=e.data.slice(0);for(let n=0;n<t.length;n++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[n]=Math.floor(ti(t[n]/255)*255):t[n]=ti(t[n]);return{data:t,width:e.width,height:e.height}}else return Ve("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}}let jd=0;class g0{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:jd++}),this.uuid=xr(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){const t=this.data;return typeof HTMLVideoElement<"u"&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<"u"&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t!==null?e.set(t.width||0,t.height||0,t.depth||0):e.set(0,0,0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){const t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];const n={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let a=0,o=s.length;a<o;a++)s[a].isDataTexture?r.push(wa(s[a].image)):r.push(wa(s[a]))}else r=wa(s);n.url=r}return t||(e.images[this.uuid]=n),n}}function wa(i){return typeof HTMLImageElement<"u"&&i instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&i instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&i instanceof ImageBitmap?Qd.getDataURL(i):i.data?{data:Array.from(i.data),width:i.width,height:i.height,type:i.data.constructor.name}:(Ve("Texture: Unable to serialize Texture."),{})}let eu=0;const Ta=new G;class Kt extends Wi{constructor(e=Kt.DEFAULT_IMAGE,t=Kt.DEFAULT_MAPPING,n=Zn,s=Zn,r=sn,a=Ai,o=Ln,x=xn,c=Kt.DEFAULT_ANISOTROPY,d=Ei){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:eu++}),this.uuid=xr(),this.name="",this.source=new g0(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=n,this.wrapT=s,this.magFilter=r,this.minFilter=a,this.anisotropy=c,this.format=o,this.internalFormat=null,this.type=x,this.offset=new Je(0,0),this.repeat=new Je(1,1),this.center=new Je(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new $e,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=d,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(e&&e.depth&&e.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Ta).x}get height(){return this.source.getSize(Ta).y}get depth(){return this.source.getSize(Ta).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(const t in e){const n=e[t];if(n===void 0){Ve(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}const s=this[t];if(s===void 0){Ve(`Texture.setValues(): property '${t}' does not exist.`);continue}s&&n&&s.isVector2&&n.isVector2||s&&n&&s.isVector3&&n.isVector3||s&&n&&s.isMatrix3&&n.isMatrix3?s.copy(n):this[t]=n}}toJSON(e){const t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];const n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==Sc)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case er:e.x=e.x-Math.floor(e.x);break;case Zn:e.x=e.x<0?0:1;break;case po:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case er:e.y=e.y-Math.floor(e.y);break;case Zn:e.y=e.y<0?0:1;break;case po:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}}Kt.DEFAULT_IMAGE=null;Kt.DEFAULT_MAPPING=Sc;Kt.DEFAULT_ANISOTROPY=1;const H0=class H0{constructor(e=0,t=0,n=0,s=1){this.x=e,this.y=t,this.z=n,this.w=s}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,s){return this.x=e,this.y=t,this.z=n,this.w=s,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("THREE.Vector4: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){const t=this.x,n=this.y,s=this.z,r=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*s+a[12]*r,this.y=a[1]*t+a[5]*n+a[9]*s+a[13]*r,this.z=a[2]*t+a[6]*n+a[10]*s+a[14]*r,this.w=a[3]*t+a[7]*n+a[11]*s+a[15]*r,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);const t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,s,r;const x=e.elements,c=x[0],d=x[4],u=x[8],l=x[1],f=x[5],E=x[9],g=x[2],h=x[6],m=x[10];if(Math.abs(d-l)<.01&&Math.abs(u-g)<.01&&Math.abs(E-h)<.01){if(Math.abs(d+l)<.1&&Math.abs(u+g)<.1&&Math.abs(E+h)<.1&&Math.abs(c+f+m-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;const S=(c+1)/2,C=(f+1)/2,D=(m+1)/2,v=(d+l)/4,p=(u+g)/4,A=(E+h)/4;return S>C&&S>D?S<.01?(n=0,s=.707106781,r=.707106781):(n=Math.sqrt(S),s=v/n,r=p/n):C>D?C<.01?(n=.707106781,s=0,r=.707106781):(s=Math.sqrt(C),n=v/s,r=A/s):D<.01?(n=.707106781,s=.707106781,r=0):(r=Math.sqrt(D),n=p/r,s=A/r),this.set(n,s,r,t),this}let _=Math.sqrt((h-E)*(h-E)+(u-g)*(u-g)+(l-d)*(l-d));return Math.abs(_)<.001&&(_=1),this.x=(h-E)/_,this.y=(u-g)/_,this.z=(l-d)/_,this.w=Math.acos((c+f+m-1)/2),this}setFromMatrixPosition(e){const t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=it(this.x,e.x,t.x),this.y=it(this.y,e.y,t.y),this.z=it(this.z,e.z,t.z),this.w=it(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=it(this.x,e,t),this.y=it(this.y,e,t),this.z=it(this.z,e,t),this.w=it(this.w,e,t),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(it(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}};H0.prototype.isVector4=!0;let Dt=H0;class tu extends Wi{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:sn,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new Dt(0,0,e,t),this.scissorTest=!1,this.viewport=new Dt(0,0,e,t),this.textures=[];const s=n.count;for(let r=0;r<s;r++)this.textures[r]=new Kt({width:e,height:t,depth:n.depth}),this.textures[r].isRenderTargetTexture=!0,this.textures[r].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){const t={minFilter:sn,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let n=0;n<this.textures.length;n++)this.textures[n].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=e,this.textures[s].image.height=t,this.textures[s].image.depth=n,this.textures[s].isData3DTexture!==!0&&(this.textures[s].isArrayTexture=this.textures[s].image.depth>1);this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;const s=Object.assign({},e.textures[t].image);this.textures[t].source=new g0(s)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null)if(e.depthTexture.renderTarget===e){const t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture;else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}}class Nn extends tu{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}}class Hc extends Kt{constructor(e=null,t=1,n=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:s},this.magFilter=Vt,this.minFilter=Vt,this.wrapR=Zn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}}class nu extends Kt{constructor(e=null,t=1,n=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:s},this.magFilter=Vt,this.minFilter=Vt,this.wrapR=Zn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}}const da=class da{constructor(e,t,n,s,r,a,o,x,c,d,u,l,f,E,g,h){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,s,r,a,o,x,c,d,u,l,f,E,g,h)}set(e,t,n,s,r,a,o,x,c,d,u,l,f,E,g,h){const m=this.elements;return m[0]=e,m[4]=t,m[8]=n,m[12]=s,m[1]=r,m[5]=a,m[9]=o,m[13]=x,m[2]=c,m[6]=d,m[10]=u,m[14]=l,m[3]=f,m[7]=E,m[11]=g,m[15]=h,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new da().fromArray(this.elements)}copy(e){const t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){const t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){const t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();const t=this.elements,n=e.elements,s=1/qi.setFromMatrixColumn(e,0).length(),r=1/qi.setFromMatrixColumn(e,1).length(),a=1/qi.setFromMatrixColumn(e,2).length();return t[0]=n[0]*s,t[1]=n[1]*s,t[2]=n[2]*s,t[3]=0,t[4]=n[4]*r,t[5]=n[5]*r,t[6]=n[6]*r,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){const t=this.elements,n=e.x,s=e.y,r=e.z,a=Math.cos(n),o=Math.sin(n),x=Math.cos(s),c=Math.sin(s),d=Math.cos(r),u=Math.sin(r);if(e.order==="XYZ"){const l=a*d,f=a*u,E=o*d,g=o*u;t[0]=x*d,t[4]=-x*u,t[8]=c,t[1]=f+E*c,t[5]=l-g*c,t[9]=-o*x,t[2]=g-l*c,t[6]=E+f*c,t[10]=a*x}else if(e.order==="YXZ"){const l=x*d,f=x*u,E=c*d,g=c*u;t[0]=l+g*o,t[4]=E*o-f,t[8]=a*c,t[1]=a*u,t[5]=a*d,t[9]=-o,t[2]=f*o-E,t[6]=g+l*o,t[10]=a*x}else if(e.order==="ZXY"){const l=x*d,f=x*u,E=c*d,g=c*u;t[0]=l-g*o,t[4]=-a*u,t[8]=E+f*o,t[1]=f+E*o,t[5]=a*d,t[9]=g-l*o,t[2]=-a*c,t[6]=o,t[10]=a*x}else if(e.order==="ZYX"){const l=a*d,f=a*u,E=o*d,g=o*u;t[0]=x*d,t[4]=E*c-f,t[8]=l*c+g,t[1]=x*u,t[5]=g*c+l,t[9]=f*c-E,t[2]=-c,t[6]=o*x,t[10]=a*x}else if(e.order==="YZX"){const l=a*x,f=a*c,E=o*x,g=o*c;t[0]=x*d,t[4]=g-l*u,t[8]=E*u+f,t[1]=u,t[5]=a*d,t[9]=-o*d,t[2]=-c*d,t[6]=f*u+E,t[10]=l-g*u}else if(e.order==="XZY"){const l=a*x,f=a*c,E=o*x,g=o*c;t[0]=x*d,t[4]=-u,t[8]=c*d,t[1]=l*u+g,t[5]=a*d,t[9]=f*u-E,t[2]=E*u-f,t[6]=o*d,t[10]=g*u+l}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(iu,e,su)}lookAt(e,t,n){const s=this.elements;return rn.subVectors(e,t),rn.lengthSq()===0&&(rn.z=1),rn.normalize(),ai.crossVectors(n,rn),ai.lengthSq()===0&&(Math.abs(n.z)===1?rn.x+=1e-4:rn.z+=1e-4,rn.normalize(),ai.crossVectors(n,rn)),ai.normalize(),pr.crossVectors(rn,ai),s[0]=ai.x,s[4]=pr.x,s[8]=rn.x,s[1]=ai.y,s[5]=pr.y,s[9]=rn.y,s[2]=ai.z,s[6]=pr.z,s[10]=rn.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){const n=e.elements,s=t.elements,r=this.elements,a=n[0],o=n[4],x=n[8],c=n[12],d=n[1],u=n[5],l=n[9],f=n[13],E=n[2],g=n[6],h=n[10],m=n[14],_=n[3],S=n[7],C=n[11],D=n[15],v=s[0],p=s[4],A=s[8],B=s[12],y=s[1],F=s[5],w=s[9],P=s[13],T=s[2],k=s[6],z=s[10],L=s[14],J=s[3],X=s[7],W=s[11],V=s[15];return r[0]=a*v+o*y+x*T+c*J,r[4]=a*p+o*F+x*k+c*X,r[8]=a*A+o*w+x*z+c*W,r[12]=a*B+o*P+x*L+c*V,r[1]=d*v+u*y+l*T+f*J,r[5]=d*p+u*F+l*k+f*X,r[9]=d*A+u*w+l*z+f*W,r[13]=d*B+u*P+l*L+f*V,r[2]=E*v+g*y+h*T+m*J,r[6]=E*p+g*F+h*k+m*X,r[10]=E*A+g*w+h*z+m*W,r[14]=E*B+g*P+h*L+m*V,r[3]=_*v+S*y+C*T+D*J,r[7]=_*p+S*F+C*k+D*X,r[11]=_*A+S*w+C*z+D*W,r[15]=_*B+S*P+C*L+D*V,this}multiplyScalar(e){const t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){const e=this.elements,t=e[0],n=e[4],s=e[8],r=e[12],a=e[1],o=e[5],x=e[9],c=e[13],d=e[2],u=e[6],l=e[10],f=e[14],E=e[3],g=e[7],h=e[11],m=e[15],_=x*f-c*l,S=o*f-c*u,C=o*l-x*u,D=a*f-c*d,v=a*l-x*d,p=a*u-o*d;return t*(g*_-h*S+m*C)-n*(E*_-h*D+m*v)+s*(E*S-g*D+m*p)-r*(E*C-g*v+h*p)}determinantAffine(){const e=this.elements,t=e[0],n=e[4],s=e[8],r=e[1],a=e[5],o=e[9],x=e[2],c=e[6],d=e[10];return t*(a*d-o*c)-n*(r*d-o*x)+s*(r*c-a*x)}transpose(){const e=this.elements;let t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){const s=this.elements;return e.isVector3?(s[12]=e.x,s[13]=e.y,s[14]=e.z):(s[12]=e,s[13]=t,s[14]=n),this}invert(){const e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],a=e[4],o=e[5],x=e[6],c=e[7],d=e[8],u=e[9],l=e[10],f=e[11],E=e[12],g=e[13],h=e[14],m=e[15],_=t*o-n*a,S=t*x-s*a,C=t*c-r*a,D=n*x-s*o,v=n*c-r*o,p=s*c-r*x,A=d*g-u*E,B=d*h-l*E,y=d*m-f*E,F=u*h-l*g,w=u*m-f*g,P=l*m-f*h,T=_*P-S*w+C*F+D*y-v*B+p*A;if(T===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);const k=1/T;return e[0]=(o*P-x*w+c*F)*k,e[1]=(s*w-n*P-r*F)*k,e[2]=(g*p-h*v+m*D)*k,e[3]=(l*v-u*p-f*D)*k,e[4]=(x*y-a*P-c*B)*k,e[5]=(t*P-s*y+r*B)*k,e[6]=(h*C-E*p-m*S)*k,e[7]=(d*p-l*C+f*S)*k,e[8]=(a*w-o*y+c*A)*k,e[9]=(n*y-t*w-r*A)*k,e[10]=(E*v-g*C+m*_)*k,e[11]=(u*C-d*v-f*_)*k,e[12]=(o*B-a*F-x*A)*k,e[13]=(t*F-n*B+s*A)*k,e[14]=(g*S-E*D-h*_)*k,e[15]=(d*D-u*S+l*_)*k,this}scale(e){const t=this.elements,n=e.x,s=e.y,r=e.z;return t[0]*=n,t[4]*=s,t[8]*=r,t[1]*=n,t[5]*=s,t[9]*=r,t[2]*=n,t[6]*=s,t[10]*=r,t[3]*=n,t[7]*=s,t[11]*=r,this}getMaxScaleOnAxis(){const e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],s=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,s))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){const t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){const n=Math.cos(t),s=Math.sin(t),r=1-n,a=e.x,o=e.y,x=e.z,c=r*a,d=r*o;return this.set(c*a+n,c*o-s*x,c*x+s*o,0,c*o+s*x,d*o+n,d*x-s*a,0,c*x-s*o,d*x+s*a,r*x*x+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,s,r,a){return this.set(1,n,r,0,e,1,a,0,t,s,1,0,0,0,0,1),this}compose(e,t,n){const s=this.elements,r=t._x,a=t._y,o=t._z,x=t._w,c=r+r,d=a+a,u=o+o,l=r*c,f=r*d,E=r*u,g=a*d,h=a*u,m=o*u,_=x*c,S=x*d,C=x*u,D=n.x,v=n.y,p=n.z;return s[0]=(1-(g+m))*D,s[1]=(f+C)*D,s[2]=(E-S)*D,s[3]=0,s[4]=(f-C)*v,s[5]=(1-(l+m))*v,s[6]=(h+_)*v,s[7]=0,s[8]=(E+S)*p,s[9]=(h-_)*p,s[10]=(1-(l+g))*p,s[11]=0,s[12]=e.x,s[13]=e.y,s[14]=e.z,s[15]=1,this}decompose(e,t,n){const s=this.elements;e.x=s[12],e.y=s[13],e.z=s[14];const r=this.determinantAffine();if(r===0)return n.set(1,1,1),t.identity(),this;let a=qi.set(s[0],s[1],s[2]).length();const o=qi.set(s[4],s[5],s[6]).length(),x=qi.set(s[8],s[9],s[10]).length();r<0&&(a=-a),_n.copy(this);const c=1/a,d=1/o,u=1/x;return _n.elements[0]*=c,_n.elements[1]*=c,_n.elements[2]*=c,_n.elements[4]*=d,_n.elements[5]*=d,_n.elements[6]*=d,_n.elements[8]*=u,_n.elements[9]*=u,_n.elements[10]*=u,t.setFromRotationMatrix(_n),n.x=a,n.y=o,n.z=x,this}makePerspective(e,t,n,s,r,a,o=Mn,x=!1){const c=this.elements,d=2*r/(t-e),u=2*r/(n-s),l=(t+e)/(t-e),f=(n+s)/(n-s);let E,g;if(x)E=r/(a-r),g=a*r/(a-r);else if(o===Mn)E=-(a+r)/(a-r),g=-2*a*r/(a-r);else if(o===nr)E=-a/(a-r),g=-a*r/(a-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+o);return c[0]=d,c[4]=0,c[8]=l,c[12]=0,c[1]=0,c[5]=u,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=E,c[14]=g,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,s,r,a,o=Mn,x=!1){const c=this.elements,d=2/(t-e),u=2/(n-s),l=-(t+e)/(t-e),f=-(n+s)/(n-s);let E,g;if(x)E=1/(a-r),g=a/(a-r);else if(o===Mn)E=-2/(a-r),g=-(a+r)/(a-r);else if(o===nr)E=-1/(a-r),g=-r/(a-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+o);return c[0]=d,c[4]=0,c[8]=0,c[12]=l,c[1]=0,c[5]=u,c[9]=0,c[13]=f,c[2]=0,c[6]=0,c[10]=E,c[14]=g,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){const t=this.elements,n=e.elements;for(let s=0;s<16;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){const n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}};da.prototype.isMatrix4=!0;let vt=da;const qi=new G,_n=new vt,iu=new G(0,0,0),su=new G(1,1,1),ai=new G,pr=new G,rn=new G,lx=new vt,dx=new on;class En{constructor(e=0,t=0,n=0,s=En.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=n,this._order=s}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,s=this._order){return this._x=e,this._y=t,this._z=n,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){const s=e.elements,r=s[0],a=s[4],o=s[8],x=s[1],c=s[5],d=s[9],u=s[2],l=s[6],f=s[10];switch(t){case"XYZ":this._y=Math.asin(it(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-d,f),this._z=Math.atan2(-a,r)):(this._x=Math.atan2(l,c),this._z=0);break;case"YXZ":this._x=Math.asin(-it(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(o,f),this._z=Math.atan2(x,c)):(this._y=Math.atan2(-u,r),this._z=0);break;case"ZXY":this._x=Math.asin(it(l,-1,1)),Math.abs(l)<.9999999?(this._y=Math.atan2(-u,f),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(x,r));break;case"ZYX":this._y=Math.asin(-it(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(l,f),this._z=Math.atan2(x,r)):(this._x=0,this._z=Math.atan2(-a,c));break;case"YZX":this._z=Math.asin(it(x,-1,1)),Math.abs(x)<.9999999?(this._x=Math.atan2(-d,c),this._y=Math.atan2(-u,r)):(this._x=0,this._y=Math.atan2(o,f));break;case"XZY":this._z=Math.asin(-it(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(l,c),this._y=Math.atan2(o,r)):(this._x=Math.atan2(-d,f),this._y=0);break;default:Ve("Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return lx.makeRotationFromQuaternion(e),this.setFromRotationMatrix(lx,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return dx.setFromEuler(this),this.setFromQuaternion(dx,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}}En.DEFAULT_ORDER="XYZ";class Gc{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}}let ru=0;const ux=new G,Yi=new on,Vn=new vt,mr=new G,Ts=new G,au=new G,ou=new on,hx=new G(1,0,0),fx=new G(0,1,0),px=new G(0,0,1),mx={type:"added"},xu={type:"removed"},Ki={type:"childadded",child:null},Ra={type:"childremoved",child:null};class Pt extends Wi{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:ru++}),this.uuid=xr(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=Pt.DEFAULT_UP.clone();const e=new G,t=new En,n=new on,s=new G(1,1,1);function r(){n.setFromEuler(t,!1)}function a(){t.setFromQuaternion(n,void 0,!1)}t._onChange(r),n._onChange(a),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new vt},normalMatrix:{value:new $e}}),this.matrix=new vt,this.matrixWorld=new vt,this.matrixAutoUpdate=Pt.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=Pt.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Gc,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return Yi.setFromAxisAngle(e,t),this.quaternion.multiply(Yi),this}rotateOnWorldAxis(e,t){return Yi.setFromAxisAngle(e,t),this.quaternion.premultiply(Yi),this}rotateX(e){return this.rotateOnAxis(hx,e)}rotateY(e){return this.rotateOnAxis(fx,e)}rotateZ(e){return this.rotateOnAxis(px,e)}translateOnAxis(e,t){return ux.copy(e).applyQuaternion(this.quaternion),this.position.add(ux.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(hx,e)}translateY(e){return this.translateOnAxis(fx,e)}translateZ(e){return this.translateOnAxis(px,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(Vn.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?mr.copy(e):mr.set(e,t,n);const s=this.parent;this.updateWorldMatrix(!0,!1),Ts.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Vn.lookAt(Ts,mr,this.up):Vn.lookAt(mr,Ts,this.up),this.quaternion.setFromRotationMatrix(Vn),s&&(Vn.extractRotation(s.matrixWorld),Yi.setFromRotationMatrix(Vn),this.quaternion.premultiply(Yi.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(dt("Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(mx),Ki.child=e,this.dispatchEvent(Ki),Ki.child=null):dt("Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}const t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(xu),Ra.child=e,this.dispatchEvent(Ra),Ra.child=null),this}removeFromParent(){const e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),Vn.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),Vn.multiply(e.parent.matrixWorld)),e.applyMatrix4(Vn),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(mx),Ki.child=e,this.dispatchEvent(Ki),Ki.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,s=this.children.length;n<s;n++){const a=this.children[n].getObjectByProperty(e,t);if(a!==void 0)return a}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);const s=this.children;for(let r=0,a=s.length;r<a;r++)s[r].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ts,e,au),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ts,ou,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);const t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);const t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);const t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverseVisible(e)}traverseAncestors(e){const t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);const e=this.pivot;if(e!==null){const t=e.x,n=e.y,s=e.z,r=this.matrix.elements;r[12]+=t-r[0]*t-r[4]*n-r[8]*s,r[13]+=n-r[1]*t-r[5]*n-r[9]*s,r[14]+=s-r[2]*t-r[6]*n-r[10]*s}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);const t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){const s=this.parent;if(e===!0&&s!==null&&s.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){const r=this.children;for(let a=0,o=r.length;a<o;a++)r[a].updateWorldMatrix(!1,!0,n)}}toJSON(e){const t=e===void 0||typeof e=="string",n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});const s={};s.uuid=this.uuid,s.type=this.type,s.name=this.name,s.castShadow=this.castShadow,s.receiveShadow=this.receiveShadow,s.visible=this.visible,s.frustumCulled=this.frustumCulled,s.renderOrder=this.renderOrder,s.static=this.static,s.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.pivot!==null&&(s.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(s.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(s.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.geometryInfo=this._geometryInfo.map(o=>({...o,boundingBox:o.boundingBox?o.boundingBox.toJSON():void 0,boundingSphere:o.boundingSphere?o.boundingSphere.toJSON():void 0})),s.instanceInfo=this._instanceInfo.map(o=>({...o})),s.availableInstanceIds=this._availableInstanceIds.slice(),s.availableGeometryIds=this._availableGeometryIds.slice(),s.nextIndexStart=this._nextIndexStart,s.nextVertexStart=this._nextVertexStart,s.geometryCount=this._geometryCount,s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.matricesTexture=this._matricesTexture.toJSON(e),s.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(s.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(s.boundingBox=this.boundingBox.toJSON()));function r(o,x){return o[x.uuid]===void 0&&(o[x.uuid]=x.toJSON(e)),x.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(e.geometries,this.geometry);const o=this.geometry.parameters;if(o!==void 0&&o.shapes!==void 0){const x=o.shapes;if(Array.isArray(x))for(let c=0,d=x.length;c<d;c++){const u=x[c];r(e.shapes,u)}else r(e.shapes,x)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(e.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){const o=[];for(let x=0,c=this.material.length;x<c;x++)o.push(r(e.materials,this.material[x]));s.material=o}else s.material=r(e.materials,this.material);if(this.children.length>0){s.children=[];for(let o=0;o<this.children.length;o++)s.children.push(this.children[o].toJSON(e).object)}if(this.animations.length>0){s.animations=[];for(let o=0;o<this.animations.length;o++){const x=this.animations[o];s.animations.push(r(e.animations,x))}}if(t){const o=a(e.geometries),x=a(e.materials),c=a(e.textures),d=a(e.images),u=a(e.shapes),l=a(e.skeletons),f=a(e.animations),E=a(e.nodes);o.length>0&&(n.geometries=o),x.length>0&&(n.materials=x),c.length>0&&(n.textures=c),d.length>0&&(n.images=d),u.length>0&&(n.shapes=u),l.length>0&&(n.skeletons=l),f.length>0&&(n.animations=f),E.length>0&&(n.nodes=E)}return n.object=s,n;function a(o){const x=[];for(const c in o){const d=o[c];delete d.metadata,x.push(d)}return x}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot!==null?e.pivot.clone():null,this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let n=0;n<e.children.length;n++){const s=e.children[n];this.add(s.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}}Pt.DEFAULT_UP=new G(0,1,0);Pt.DEFAULT_MATRIX_AUTO_UPDATE=!0;Pt.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;class Gt extends Pt{constructor(){super(),this.isGroup=!0,this.type="Group"}}const cu={type:"move"};class Pa{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Gt,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Gt,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new G,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new G),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Gt,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new G,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new G,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){const t=this._hand;if(t)for(const n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let s=null,r=null,a=null;const o=this._targetRay,x=this._grip,c=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(c&&e.hand){a=!0;for(const g of e.hand.values()){const h=t.getJointPose(g,n),m=this._getHandJoint(c,g);h!==null&&(m.matrix.fromArray(h.transform.matrix),m.matrix.decompose(m.position,m.quaternion,m.scale),m.matrixWorldNeedsUpdate=!0,m.jointRadius=h.radius),m.visible=h!==null}const d=c.joints["index-finger-tip"],u=c.joints["thumb-tip"],l=d.position.distanceTo(u.position),f=.02,E=.005;c.inputState.pinching&&l>f+E?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!c.inputState.pinching&&l<=f-E&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else x!==null&&e.gripSpace&&(r=t.getPose(e.gripSpace,n),r!==null&&(x.matrix.fromArray(r.transform.matrix),x.matrix.decompose(x.position,x.quaternion,x.scale),x.matrixWorldNeedsUpdate=!0,r.linearVelocity?(x.hasLinearVelocity=!0,x.linearVelocity.copy(r.linearVelocity)):x.hasLinearVelocity=!1,r.angularVelocity?(x.hasAngularVelocity=!0,x.angularVelocity.copy(r.angularVelocity)):x.hasAngularVelocity=!1,x.eventsEnabled&&x.dispatchEvent({type:"gripUpdated",data:e,target:this})));o!==null&&(s=t.getPose(e.targetRaySpace,n),s===null&&r!==null&&(s=r),s!==null&&(o.matrix.fromArray(s.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,s.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(s.linearVelocity)):o.hasLinearVelocity=!1,s.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(s.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(cu)))}return o!==null&&(o.visible=s!==null),x!==null&&(x.visible=r!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){const n=new Gt;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}}const Vc={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},oi={h:0,s:0,l:0},Er={h:0,s:0,l:0};function La(i,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?i+(e-i)*6*t:t<1/2?e:t<2/3?i+(e-i)*6*(2/3-t):i}class Ke{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){const s=e;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=St){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,at.colorSpaceToWorking(this,t),this}setRGB(e,t,n,s=at.workingColorSpace){return this.r=e,this.g=t,this.b=n,at.colorSpaceToWorking(this,s),this}setHSL(e,t,n,s=at.workingColorSpace){if(e=qd(e,1),t=it(t,0,1),n=it(n,0,1),t===0)this.r=this.g=this.b=n;else{const r=n<=.5?n*(1+t):n+t-n*t,a=2*n-r;this.r=La(a,r,e+1/3),this.g=La(a,r,e),this.b=La(a,r,e-1/3)}return at.colorSpaceToWorking(this,s),this}setStyle(e,t=St){function n(r){r!==void 0&&parseFloat(r)<1&&Ve("Color: Alpha component of "+e+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(e)){let r;const a=s[1],o=s[2];switch(a){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,t);if(r=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(100,parseFloat(r[1]))/100,Math.min(100,parseFloat(r[2]))/100,Math.min(100,parseFloat(r[3]))/100,t);break;case"hsl":case"hsla":if(r=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,t);break;default:Ve("Color: Unknown color model "+e)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(e)){const r=s[1],a=r.length;if(a===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,t);if(a===6)return this.setHex(parseInt(r,16),t);Ve("Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=St){const n=Vc[e.toLowerCase()];return n!==void 0?this.setHex(n,t):Ve("Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=ti(e.r),this.g=ti(e.g),this.b=ti(e.b),this}copyLinearToSRGB(e){return this.r=us(e.r),this.g=us(e.g),this.b=us(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=St){return at.workingToColorSpace(qt.copy(this),e),Math.round(it(qt.r*255,0,255))*65536+Math.round(it(qt.g*255,0,255))*256+Math.round(it(qt.b*255,0,255))}getHexString(e=St){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=at.workingColorSpace){at.workingToColorSpace(qt.copy(this),t);const n=qt.r,s=qt.g,r=qt.b,a=Math.max(n,s,r),o=Math.min(n,s,r);let x,c;const d=(o+a)/2;if(o===a)x=0,c=0;else{const u=a-o;switch(c=d<=.5?u/(a+o):u/(2-a-o),a){case n:x=(s-r)/u+(s<r?6:0);break;case s:x=(r-n)/u+2;break;case r:x=(n-s)/u+4;break}x/=6}return e.h=x,e.s=c,e.l=d,e}getRGB(e,t=at.workingColorSpace){return at.workingToColorSpace(qt.copy(this),t),e.r=qt.r,e.g=qt.g,e.b=qt.b,e}getStyle(e=St){at.workingToColorSpace(qt.copy(this),e);const t=qt.r,n=qt.g,s=qt.b;return e!==St?`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(s*255)})`}offsetHSL(e,t,n){return this.getHSL(oi),this.setHSL(oi.h+e,oi.s+t,oi.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(oi),e.getHSL(Er);const n=Fa(oi.h,Er.h,t),s=Fa(oi.s,Er.s,t),r=Fa(oi.l,Er.l,t);return this.setHSL(n,s,r),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){const t=this.r,n=this.g,s=this.b,r=e.elements;return this.r=r[0]*t+r[3]*n+r[6]*s,this.g=r[1]*t+r[4]*n+r[7]*s,this.b=r[2]*t+r[5]*n+r[8]*s,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}}const qt=new Ke;Ke.NAMES=Vc;class A0{constructor(e,t=1,n=1e3){this.isFog=!0,this.name="",this.color=new Ke(e),this.near=t,this.far=n}clone(){return new A0(this.color,this.near,this.far)}toJSON(){return{type:"Fog",name:this.name,color:this.color.getHex(),near:this.near,far:this.far}}}class C0 extends Pt{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new En,this.environmentIntensity=1,this.environmentRotation=new En,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background!==null?e.background.clone():null,this.environment=e.environment!==null?e.environment.clone():null,this.fog=e.fog!==null?e.fog.clone():null,this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial!==null?e.overrideMaterial.clone():null,this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){const t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}}const vn=new G,Wn=new G,ka=new G,$n=new G,Ji=new G,Zi=new G,Ex=new G,Ia=new G,Na=new G,Ua=new G,Oa=new Dt,za=new Dt,Ha=new Dt;class yn{constructor(e=new G,t=new G,n=new G){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,s){s.subVectors(n,t),vn.subVectors(e,t),s.cross(vn);const r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(e,t,n,s,r){vn.subVectors(s,t),Wn.subVectors(n,t),ka.subVectors(e,t);const a=vn.dot(vn),o=vn.dot(Wn),x=vn.dot(ka),c=Wn.dot(Wn),d=Wn.dot(ka),u=a*c-o*o;if(u===0)return r.set(0,0,0),null;const l=1/u,f=(c*x-o*d)*l,E=(a*d-o*x)*l;return r.set(1-f-E,E,f)}static containsPoint(e,t,n,s){return this.getBarycoord(e,t,n,s,$n)===null?!1:$n.x>=0&&$n.y>=0&&$n.x+$n.y<=1}static getInterpolation(e,t,n,s,r,a,o,x){return this.getBarycoord(e,t,n,s,$n)===null?(x.x=0,x.y=0,"z"in x&&(x.z=0),"w"in x&&(x.w=0),null):(x.setScalar(0),x.addScaledVector(r,$n.x),x.addScaledVector(a,$n.y),x.addScaledVector(o,$n.z),x)}static getInterpolatedAttribute(e,t,n,s,r,a){return Oa.setScalar(0),za.setScalar(0),Ha.setScalar(0),Oa.fromBufferAttribute(e,t),za.fromBufferAttribute(e,n),Ha.fromBufferAttribute(e,s),a.setScalar(0),a.addScaledVector(Oa,r.x),a.addScaledVector(za,r.y),a.addScaledVector(Ha,r.z),a}static isFrontFacing(e,t,n,s){return vn.subVectors(n,t),Wn.subVectors(e,t),vn.cross(Wn).dot(s)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,s){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[s]),this}setFromAttributeAndIndices(e,t,n,s){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,s),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return vn.subVectors(this.c,this.b),Wn.subVectors(this.a,this.b),vn.cross(Wn).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return yn.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return yn.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,n,s,r){return yn.getInterpolation(e,this.a,this.b,this.c,t,n,s,r)}containsPoint(e){return yn.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return yn.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){const n=this.a,s=this.b,r=this.c;let a,o;Ji.subVectors(s,n),Zi.subVectors(r,n),Ia.subVectors(e,n);const x=Ji.dot(Ia),c=Zi.dot(Ia);if(x<=0&&c<=0)return t.copy(n);Na.subVectors(e,s);const d=Ji.dot(Na),u=Zi.dot(Na);if(d>=0&&u<=d)return t.copy(s);const l=x*u-d*c;if(l<=0&&x>=0&&d<=0&&x-d>0)return a=x/(x-d),t.copy(n).addScaledVector(Ji,a);Ua.subVectors(e,r);const f=Ji.dot(Ua),E=Zi.dot(Ua);if(E>=0&&f<=E)return t.copy(r);const g=f*c-x*E;if(g<=0&&c>=0&&E<=0)return o=c/(c-E),t.copy(n).addScaledVector(Zi,o);const h=d*E-f*u;if(h<=0&&u-d>=0&&f-E>=0)return Ex.subVectors(r,s),o=(u-d)/(u-d+(f-E)),t.copy(s).addScaledVector(Ex,o);const m=1/(h+g+l);return a=g*m,o=l*m,t.copy(n).addScaledVector(Ji,a).addScaledVector(Zi,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}}class cr{constructor(e=new G(1/0,1/0,1/0),t=new G(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(Bn.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(Bn.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){const n=Bn.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);const n=e.geometry;if(n!==void 0){const r=n.getAttribute("position");if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let a=0,o=r.count;a<o;a++)e.isMesh===!0?e.getVertexPosition(a,Bn):Bn.fromBufferAttribute(r,a),Bn.applyMatrix4(e.matrixWorld),this.expandByPoint(Bn);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),gr.copy(e.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),gr.copy(n.boundingBox)),gr.applyMatrix4(e.matrixWorld),this.union(gr)}const s=e.children;for(let r=0,a=s.length;r<a;r++)this.expandByObject(s[r],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,Bn),Bn.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(Rs),Ar.subVectors(this.max,Rs),Qi.subVectors(e.a,Rs),ji.subVectors(e.b,Rs),es.subVectors(e.c,Rs),xi.subVectors(ji,Qi),ci.subVectors(es,ji),wi.subVectors(Qi,es);let t=[0,-xi.z,xi.y,0,-ci.z,ci.y,0,-wi.z,wi.y,xi.z,0,-xi.x,ci.z,0,-ci.x,wi.z,0,-wi.x,-xi.y,xi.x,0,-ci.y,ci.x,0,-wi.y,wi.x,0];return!Ga(t,Qi,ji,es,Ar)||(t=[1,0,0,0,1,0,0,0,1],!Ga(t,Qi,ji,es,Ar))?!1:(Cr.crossVectors(xi,ci),t=[Cr.x,Cr.y,Cr.z],Ga(t,Qi,ji,es,Ar))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,Bn).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(Bn).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(Xn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),Xn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),Xn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),Xn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),Xn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),Xn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),Xn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),Xn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(Xn),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}}const Xn=[new G,new G,new G,new G,new G,new G,new G,new G],Bn=new G,gr=new cr,Qi=new G,ji=new G,es=new G,xi=new G,ci=new G,wi=new G,Rs=new G,Ar=new G,Cr=new G,Ti=new G;function Ga(i,e,t,n,s){for(let r=0,a=i.length-3;r<=a;r+=3){Ti.fromArray(i,r);const o=s.x*Math.abs(Ti.x)+s.y*Math.abs(Ti.y)+s.z*Math.abs(Ti.z),x=e.dot(Ti),c=t.dot(Ti),d=n.dot(Ti);if(Math.max(-Math.max(x,c,d),Math.min(x,c,d))>o)return!1}return!0}const Rt=new G,_r=new Je;let lu=0;class _i extends Wi{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:lu++}),this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=n,this.usage=Gd,this.updateRanges=[],this.gpuType=Pn,this.version=0,this._normalizationScale=e!==void 0?E0(e):void 0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[e+s]=t.array[n+s];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)_r.fromBufferAttribute(this,t),_r.applyMatrix3(e),this.setXY(t,_r.x,_r.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)Rt.fromBufferAttribute(this,t),Rt.applyMatrix3(e),this.setXYZ(t,Rt.x,Rt.y,Rt.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)Rt.fromBufferAttribute(this,t),Rt.applyMatrix4(e),this.setXYZ(t,Rt.x,Rt.y,Rt.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)Rt.fromBufferAttribute(this,t),Rt.applyNormalMatrix(e),this.setXYZ(t,Rt.x,Rt.y,Rt.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)Rt.fromBufferAttribute(this,t),Rt.transformDirection(e),this.setXYZ(t,Rt.x,Rt.y,Rt.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,s){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this}setXYZW(e,t,n,s,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this.array[e+3]=r,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){const e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(e){const t=this._normalizationScale;return t!==void 0?Math.max(e/t,-1):Kd(e,this.array)}_normalize(e){const t=this._normalizationScale;return t!==void 0?Math.round(e*t):Jd(e,this.array)}}class Wc extends _i{constructor(e,t,n){super(new Uint16Array(e),t,n)}}class $c extends _i{constructor(e,t,n){super(new Uint32Array(e),t,n)}}class gt extends _i{constructor(e,t,n){super(new Float32Array(e),t,n)}}const du=new cr,Ps=new G,Va=new G;class fa{constructor(e=new G,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){const n=this.center;t!==void 0?n.copy(t):du.setFromPoints(e).getCenter(n);let s=0;for(let r=0,a=e.length;r<a;r++)s=Math.max(s,n.distanceToSquared(e[r]));return this.radius=Math.sqrt(s),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){const t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){const n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;Ps.subVectors(e,this.center);const t=Ps.lengthSq();if(t>this.radius*this.radius){const n=Math.sqrt(t),s=(n-this.radius)*.5;this.center.addScaledVector(Ps,s/n),this.radius+=s}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(Va.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(Ps.copy(e.center).add(Va)),this.expandByPoint(Ps.copy(e.center).sub(Va))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}}let uu=0;const ln=new vt,Wa=new Pt,ts=new G,an=new cr,Ls=new cr,Ot=new G;class tn extends Wi{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:uu++}),this.uuid=xr(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new(Vd(e)?$c:Wc)(e,1):this.index=e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){const t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);const n=this.attributes.normal;if(n!==void 0){const r=new $e().getNormalMatrix(e);n.applyNormalMatrix(r),n.needsUpdate=!0}const s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(e),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return ln.makeRotationFromQuaternion(e),this.applyMatrix4(ln),this}rotateX(e){return ln.makeRotationX(e),this.applyMatrix4(ln),this}rotateY(e){return ln.makeRotationY(e),this.applyMatrix4(ln),this}rotateZ(e){return ln.makeRotationZ(e),this.applyMatrix4(ln),this}translate(e,t,n){return ln.makeTranslation(e,t,n),this.applyMatrix4(ln),this}scale(e,t,n){return ln.makeScale(e,t,n),this.applyMatrix4(ln),this}lookAt(e){return Wa.lookAt(e),Wa.updateMatrix(),this.applyMatrix4(Wa.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(ts).negate(),this.translate(ts.x,ts.y,ts.z),this}setFromPoints(e){const t=this.getAttribute("position");if(t===void 0){const n=[];for(let s=0,r=e.length;s<r;s++){const a=e[s];n.push(a.x,a.y,a.z||0)}this.setAttribute("position",new gt(n,3))}else{const n=Math.min(e.length,t.count);for(let s=0;s<n;s++){const r=e[s];t.setXYZ(s,r.x,r.y,r.z||0)}e.length>t.count&&Ve("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new cr);const e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){dt("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new G(-1/0,-1/0,-1/0),new G(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let n=0,s=t.length;n<s;n++){const r=t[n];an.setFromBufferAttribute(r),this.morphTargetsRelative?(Ot.addVectors(this.boundingBox.min,an.min),this.boundingBox.expandByPoint(Ot),Ot.addVectors(this.boundingBox.max,an.max),this.boundingBox.expandByPoint(Ot)):(this.boundingBox.expandByPoint(an.min),this.boundingBox.expandByPoint(an.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&dt('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new fa);const e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){dt("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new G,1/0);return}if(e){const n=this.boundingSphere.center;if(an.setFromBufferAttribute(e),t)for(let r=0,a=t.length;r<a;r++){const o=t[r];Ls.setFromBufferAttribute(o),this.morphTargetsRelative?(Ot.addVectors(an.min,Ls.min),an.expandByPoint(Ot),Ot.addVectors(an.max,Ls.max),an.expandByPoint(Ot)):(an.expandByPoint(Ls.min),an.expandByPoint(Ls.max))}an.getCenter(n);let s=0;for(let r=0,a=e.count;r<a;r++)Ot.fromBufferAttribute(e,r),s=Math.max(s,n.distanceToSquared(Ot));if(t)for(let r=0,a=t.length;r<a;r++){const o=t[r],x=this.morphTargetsRelative;for(let c=0,d=o.count;c<d;c++)Ot.fromBufferAttribute(o,c),x&&(ts.fromBufferAttribute(e,c),Ot.add(ts)),s=Math.max(s,n.distanceToSquared(Ot))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&dt('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){const e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){dt("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}const n=t.position,s=t.normal,r=t.uv;let a=this.getAttribute("tangent");(a===void 0||a.count!==n.count)&&(a=new _i(new Float32Array(4*n.count),4),this.setAttribute("tangent",a));const o=[],x=[],c=new Uint8Array(n.count);for(let B=0;B<n.count;B++)o[B]=new G,x[B]=new G;const d=new G,u=new G,l=new G,f=new Je,E=new Je,g=new Je,h=new G,m=new G;function _(B,y,F){c[B]=c[y]=c[F]=1,d.fromBufferAttribute(n,B),u.fromBufferAttribute(n,y),l.fromBufferAttribute(n,F),f.fromBufferAttribute(r,B),E.fromBufferAttribute(r,y),g.fromBufferAttribute(r,F),u.sub(d),l.sub(d),E.sub(f),g.sub(f);const w=1/(E.x*g.y-g.x*E.y);isFinite(w)&&(h.copy(u).multiplyScalar(g.y).addScaledVector(l,-E.y).multiplyScalar(w),m.copy(l).multiplyScalar(E.x).addScaledVector(u,-g.x).multiplyScalar(w),o[B].add(h),o[y].add(h),o[F].add(h),x[B].add(m),x[y].add(m),x[F].add(m))}let S=this.groups;S.length===0&&(S=[{start:0,count:e.count}]);for(let B=0,y=S.length;B<y;++B){const F=S[B],w=F.start,P=F.count;for(let T=w,k=w+P;T<k;T+=3)_(e.getX(T+0),e.getX(T+1),e.getX(T+2))}const C=new G,D=new G,v=new G,p=new G;function A(B){v.fromBufferAttribute(s,B),p.copy(v);const y=o[B];C.copy(y),C.sub(v.multiplyScalar(v.dot(y))).normalize(),D.crossVectors(p,y);const w=D.dot(x[B])<0?-1:1;a.setXYZW(B,C.x,C.y,C.z,w)}for(let B=0,y=n.count;B<y;++B)c[B]&&A(B);this._transformed=!0}computeVertexNormals(){const e=this.index,t=this.getAttribute("position");if(t!==void 0){let n=this.getAttribute("normal");if(n===void 0||n.count!==t.count)n=new _i(new Float32Array(t.count*3),3),this.setAttribute("normal",n);else for(let l=0,f=n.count;l<f;l++)n.setXYZ(l,0,0,0);const s=new G,r=new G,a=new G,o=new G,x=new G,c=new G,d=new G,u=new G;if(e)for(let l=0,f=e.count;l<f;l+=3){const E=e.getX(l+0),g=e.getX(l+1),h=e.getX(l+2);s.fromBufferAttribute(t,E),r.fromBufferAttribute(t,g),a.fromBufferAttribute(t,h),d.subVectors(a,r),u.subVectors(s,r),d.cross(u),o.fromBufferAttribute(n,E),x.fromBufferAttribute(n,g),c.fromBufferAttribute(n,h),o.add(d),x.add(d),c.add(d),n.setXYZ(E,o.x,o.y,o.z),n.setXYZ(g,x.x,x.y,x.z),n.setXYZ(h,c.x,c.y,c.z)}else for(let l=0,f=t.count;l<f;l+=3)s.fromBufferAttribute(t,l+0),r.fromBufferAttribute(t,l+1),a.fromBufferAttribute(t,l+2),d.subVectors(a,r),u.subVectors(s,r),d.cross(u),n.setXYZ(l+0,d.x,d.y,d.z),n.setXYZ(l+1,d.x,d.y,d.z),n.setXYZ(l+2,d.x,d.y,d.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){const e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)Ot.fromBufferAttribute(e,t),Ot.normalize(),e.setXYZ(t,Ot.x,Ot.y,Ot.z)}toNonIndexed(){function e(o,x){const c=o.array,d=o.itemSize,u=o.normalized,l=new c.constructor(x.length*d);let f=0,E=0;for(let g=0,h=x.length;g<h;g++){o.isInterleavedBufferAttribute?f=x[g]*o.data.stride+o.offset:f=x[g]*d;for(let m=0;m<d;m++)l[E++]=c[f++]}return new _i(l,d,u)}if(this.index===null)return Ve("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;const t=new tn,n=this.index.array,s=this.attributes;for(const o in s){const x=s[o],c=e(x,n);t.setAttribute(o,c)}const r=this.morphAttributes;for(const o in r){const x=[],c=r[o];for(let d=0,u=c.length;d<u;d++){const l=c[d],f=e(l,n);x.push(f)}t.morphAttributes[o]=x}t.morphTargetsRelative=this.morphTargetsRelative;const a=this.groups;for(let o=0,x=a.length;o<x;o++){const c=a[o];t.addGroup(c.start,c.count,c.materialIndex)}return t}toJSON(){const e={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){const x=this.parameters;for(const c in x)x[c]!==void 0&&(e[c]=x[c]);return e}e.data={attributes:{}};const t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});const n=this.attributes;for(const x in n){const c=n[x];e.data.attributes[x]=c.toJSON(e.data)}const s={};let r=!1;for(const x in this.morphAttributes){const c=this.morphAttributes[x],d=[];for(let u=0,l=c.length;u<l;u++){const f=c[u];d.push(f.toJSON(e.data))}d.length>0&&(s[x]=d,r=!0)}r&&(e.data.morphAttributes=s,e.data.morphTargetsRelative=this.morphTargetsRelative);const a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));const o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;const t={};this.name=e.name;const n=e.index;n!==null&&this.setIndex(n.clone());const s=e.attributes;for(const c in s){const d=s[c];this.setAttribute(c,d.clone(t))}const r=e.morphAttributes;for(const c in r){const d=[],u=r[c];for(let l=0,f=u.length;l<f;l++)d.push(u[l].clone(t));this.morphAttributes[c]=d}this.morphTargetsRelative=e.morphTargetsRelative;const a=e.groups;for(let c=0,d=a.length;c<d;c++){const u=a[c];this.addGroup(u.start,u.count,u.materialIndex)}const o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());const x=e.boundingSphere;return x!==null&&(this.boundingSphere=x.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}}const $a=new G,hu=new G,fu=new $e;class mi{constructor(e=new G(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,s){return this.normal.set(e,t,n),this.constant=s,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){const s=$a.subVectors(n,t).cross(hu.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(s,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){const e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){const s=e.delta($a),r=this.normal.dot(s);if(r===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;const a=-(e.start.dot(this.normal)+this.constant)/r;return n===!0&&(a<0||a>1)?null:t.copy(e.start).addScaledVector(s,a)}intersectsLine(e){const t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){const n=t||fu.getNormalMatrix(e),s=this.coplanarPoint($a).applyMatrix4(e),r=this.normal.applyMatrix3(n).normalize();return this.constant=-s.dot(r),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}}let pu=0;class ys extends Wi{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:pu++}),this.uuid=xr(),this.name="",this.type="Material",this.blending=Gs,this.side=Ui,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=Cc,this.blendDst=_c,this.blendEquation=rs,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Ke(0,0,0),this.blendAlpha=0,this.depthFunc=Qs,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=Id,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=ya,this.stencilZFail=ya,this.stencilZPass=ya,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(const t in e){const n=e[t];if(n===void 0){Ve(`Material: parameter '${t}' has value of undefined.`);continue}const s=this[t];if(s===void 0){Ve(`Material: '${t}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(n):s&&s.isVector2&&n&&n.isVector2||s&&s.isEuler&&n&&n.isEuler||s&&s.isVector3&&n&&n.isVector3?s.copy(n):this[t]=n}}toJSON(e){const t=e===void 0||typeof e=="string";t&&(e={textures:{},images:{}});const n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(r=>r.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function s(r){const a=[];for(const o in r){const x=r[o];delete x.metadata,a.push(x)}return a}if(t){const r=s(e.textures),a=s(e.images);r.length>0&&(n.textures=r),a.length>0&&(n.images=a)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new Ke().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(n=>new mi().fromJSON(n))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(typeof e.vertexColors=="number"?this.vertexColors=e.vertexColors>0:this.vertexColors=e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let n=e.normalScale;Array.isArray(n)===!1&&(n=[n,n]),this.normalScale=new Je().fromArray(n)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new Je().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;const t=e.clippingPlanes;let n=null;if(t!==null){const s=t.length;n=new Array(s);for(let r=0;r!==s;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}}const qn=new G,Xa=new G,vr=new G,Br=new G;class Xc{constructor(e=new G,t=new G(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,qn)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);const n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){const t=qn.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(qn.copy(this.origin).addScaledVector(this.direction,t),qn.distanceToSquared(e))}distanceSqToSegment(e,t,n,s){Xa.copy(e).add(t).multiplyScalar(.5),vr.copy(t).sub(e).normalize(),Br.copy(this.origin).sub(Xa);const r=e.distanceTo(t)*.5,a=-this.direction.dot(vr),o=Br.dot(this.direction),x=-Br.dot(vr),c=Br.lengthSq(),d=Math.abs(1-a*a);let u,l,f,E;if(d>0)if(u=a*x-o,l=a*o-x,E=r*d,u>=0)if(l>=-E)if(l<=E){const g=1/d;u*=g,l*=g,f=u*(u+a*l+2*o)+l*(a*u+l+2*x)+c}else l=r,u=Math.max(0,-(a*l+o)),f=-u*u+l*(l+2*x)+c;else l=-r,u=Math.max(0,-(a*l+o)),f=-u*u+l*(l+2*x)+c;else l<=-E?(u=Math.max(0,-(-a*r+o)),l=u>0?-r:Math.min(Math.max(-r,-x),r),f=-u*u+l*(l+2*x)+c):l<=E?(u=0,l=Math.min(Math.max(-r,-x),r),f=l*(l+2*x)+c):(u=Math.max(0,-(a*r+o)),l=u>0?r:Math.min(Math.max(-r,-x),r),f=-u*u+l*(l+2*x)+c);else l=a>0?-r:r,u=Math.max(0,-(a*l+o)),f=-u*u+l*(l+2*x)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,u),s&&s.copy(Xa).addScaledVector(vr,l),f}intersectSphere(e,t){if(e.radius<0)return null;qn.subVectors(e.center,this.origin);const n=qn.dot(this.direction),s=qn.dot(qn)-n*n,r=e.radius*e.radius;if(s>r)return null;const a=Math.sqrt(r-s),o=n-a,x=n+a;return x<0?null:o<0?this.at(x,t):this.at(o,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){const t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;const n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){const n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){const t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,s,r,a,o,x;const c=1/this.direction.x,d=1/this.direction.y,u=1/this.direction.z,l=this.origin;return c>=0?(n=(e.min.x-l.x)*c,s=(e.max.x-l.x)*c):(n=(e.max.x-l.x)*c,s=(e.min.x-l.x)*c),d>=0?(r=(e.min.y-l.y)*d,a=(e.max.y-l.y)*d):(r=(e.max.y-l.y)*d,a=(e.min.y-l.y)*d),n>a||r>s||((r>n||isNaN(n))&&(n=r),(a<s||isNaN(s))&&(s=a),u>=0?(o=(e.min.z-l.z)*u,x=(e.max.z-l.z)*u):(o=(e.max.z-l.z)*u,x=(e.min.z-l.z)*u),n>x||o>s)||((o>n||n!==n)&&(n=o),(x<s||s!==s)&&(s=x),s<0)?null:this.at(n>=0?n:s,t)}intersectsBox(e){return this.intersectBox(e,qn)!==null}intersectTriangle(e,t,n,s,r){const a=this.origin,o=this.direction,x=o.x,c=o.y,d=o.z,u=e.x-a.x,l=e.y-a.y,f=e.z-a.z,E=t.x-a.x,g=t.y-a.y,h=t.z-a.z,m=n.x-a.x,_=n.y-a.y,S=n.z-a.z,C=Math.abs(x),D=Math.abs(c),v=Math.abs(d);let p,A,B,y,F,w,P,T,k,z,L,J;if(C>=D&&C>=v?(B=x,w=u,k=E,J=m,x>=0?(p=c,A=d,y=l,F=f,P=g,T=h,z=_,L=S):(p=d,A=c,y=f,F=l,P=h,T=g,z=S,L=_)):D>=v?(B=c,w=l,k=g,J=_,c>=0?(p=d,A=x,y=f,F=u,P=h,T=E,z=S,L=m):(p=x,A=d,y=u,F=f,P=E,T=h,z=m,L=S)):(B=d,w=f,k=h,J=S,d>=0?(p=x,A=c,y=u,F=l,P=E,T=g,z=m,L=_):(p=c,A=x,y=l,F=u,P=g,T=E,z=_,L=m)),B===0)return null;const X=p/B,W=A/B,V=1/B,ae=y-X*w,ue=F-W*w,H=P-X*k,re=T-W*k,ce=z-X*J,Ce=L-W*J,he=ce*re-Ce*H,we=ae*Ce-ue*ce,_t=H*ue-re*ae;if(s){if(he<0||we<0||_t<0)return null}else if((he<0||we<0||_t<0)&&(he>0||we>0||_t>0))return null;const Ue=he+we+_t;if(Ue===0)return null;const xt=V*(he*w+we*k+_t*J);return(Ue>0?xt<0:xt>0)?null:this.at(xt/Ue,r)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}}class ta extends ys{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new Ke(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new En,this.combine=vc,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}}const gx=new vt,Ri=new Xc,Dr=new fa,Ax=new G,yr=new G,Mr=new G,Fr=new G,qa=new G,br=new G,Cx=new G,Sr=new G;class We extends Pt{constructor(e=new tn,t=new ta){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){const t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){const s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){const o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}getVertexPosition(e,t){const n=this.geometry,s=n.attributes.position,r=n.morphAttributes.position,a=n.morphTargetsRelative;t.fromBufferAttribute(s,e);const o=this.morphTargetInfluences;if(r&&o){br.set(0,0,0);for(let x=0,c=r.length;x<c;x++){const d=o[x],u=r[x];d!==0&&(qa.fromBufferAttribute(u,e),a?br.addScaledVector(qa,d):br.addScaledVector(qa.sub(t),d))}t.add(br)}return t}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){const n=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),Dr.copy(n.boundingSphere),Dr.applyMatrix4(r),Ri.copy(e.ray).recast(e.near),!(Dr.containsPoint(Ri.origin)===!1&&(Ri.intersectSphere(Dr,Ax)===null||Ri.origin.distanceToSquared(Ax)>(e.far-e.near)**2))&&(gx.copy(r).invert(),Ri.copy(e.ray).applyMatrix4(gx),!(n.boundingBox!==null&&Ri.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(e,t,Ri)))}_computeIntersections(e,t,n){let s;const r=this.geometry,a=this.material,o=r.index,x=r.attributes.position,c=r.attributes.uv,d=r.attributes.uv1,u=r.attributes.normal,l=r.groups,f=r.drawRange;if(o!==null)if(Array.isArray(a))for(let E=0,g=l.length;E<g;E++){const h=l[E],m=a[h.materialIndex],_=Math.max(h.start,f.start),S=Math.min(o.count,Math.min(h.start+h.count,f.start+f.count));for(let C=_,D=S;C<D;C+=3){const v=o.getX(C),p=o.getX(C+1),A=o.getX(C+2);s=wr(this,m,e,n,c,d,u,v,p,A),s&&(s.faceIndex=Math.floor(C/3),s.face.materialIndex=h.materialIndex,t.push(s))}}else{const E=Math.max(0,f.start),g=Math.min(o.count,f.start+f.count);for(let h=E,m=g;h<m;h+=3){const _=o.getX(h),S=o.getX(h+1),C=o.getX(h+2);s=wr(this,a,e,n,c,d,u,_,S,C),s&&(s.faceIndex=Math.floor(h/3),t.push(s))}}else if(x!==void 0)if(Array.isArray(a))for(let E=0,g=l.length;E<g;E++){const h=l[E],m=a[h.materialIndex],_=Math.max(h.start,f.start),S=Math.min(x.count,Math.min(h.start+h.count,f.start+f.count));for(let C=_,D=S;C<D;C+=3){const v=C,p=C+1,A=C+2;s=wr(this,m,e,n,c,d,u,v,p,A),s&&(s.faceIndex=Math.floor(C/3),s.face.materialIndex=h.materialIndex,t.push(s))}}else{const E=Math.max(0,f.start),g=Math.min(x.count,f.start+f.count);for(let h=E,m=g;h<m;h+=3){const _=h,S=h+1,C=h+2;s=wr(this,a,e,n,c,d,u,_,S,C),s&&(s.faceIndex=Math.floor(h/3),t.push(s))}}}}function mu(i,e,t,n,s,r,a,o){let x;if(e.side===en?x=n.intersectTriangle(a,r,s,!0,o):x=n.intersectTriangle(s,r,a,e.side===Ui,o),x===null)return null;Sr.copy(o),Sr.applyMatrix4(i.matrixWorld);const c=t.ray.origin.distanceTo(Sr);return c<t.near||c>t.far?null:{distance:c,point:Sr.clone(),object:i}}function wr(i,e,t,n,s,r,a,o,x,c){i.getVertexPosition(o,yr),i.getVertexPosition(x,Mr),i.getVertexPosition(c,Fr);const d=mu(i,e,t,n,yr,Mr,Fr,Cx);if(d){const u=new G;yn.getBarycoord(Cx,yr,Mr,Fr,u),s&&(d.uv=yn.getInterpolatedAttribute(s,o,x,c,u,new Je)),r&&(d.uv1=yn.getInterpolatedAttribute(r,o,x,c,u,new Je)),a&&(d.normal=yn.getInterpolatedAttribute(a,o,x,c,u,new G),d.normal.dot(n.direction)>0&&d.normal.multiplyScalar(-1));const l={a:o,b:x,c,normal:new G,materialIndex:0};yn.getNormal(yr,Mr,Fr,l.normal),d.face=l,d.barycoord=u}return d}class Eu extends Kt{constructor(e=null,t=1,n=1,s,r,a,o,x,c=Vt,d=Vt,u,l){super(null,a,o,x,c,d,s,r,u,l),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}const Pi=new fa,gu=new Je(.5,.5),Tr=new G;class ir{constructor(e=new mi,t=new mi,n=new mi,s=new mi,r=new mi,a=new mi){this.planes=[e,t,n,s,r,a]}set(e,t,n,s,r,a){const o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(n),o[3].copy(s),o[4].copy(r),o[5].copy(a),this}copy(e){const t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=Mn,n=!1){const s=this.planes,r=e.elements,a=r[0],o=r[1],x=r[2],c=r[3],d=r[4],u=r[5],l=r[6],f=r[7],E=r[8],g=r[9],h=r[10],m=r[11],_=r[12],S=r[13],C=r[14],D=r[15];if(s[0].setComponents(c-a,f-d,m-E,D-_).normalize(),s[1].setComponents(c+a,f+d,m+E,D+_).normalize(),s[2].setComponents(c+o,f+u,m+g,D+S).normalize(),s[3].setComponents(c-o,f-u,m-g,D-S).normalize(),n)s[4].setComponents(x,l,h,C).normalize(),s[5].setComponents(c-x,f-l,m-h,D-C).normalize();else if(s[4].setComponents(c-x,f-l,m-h,D-C).normalize(),t===Mn)s[5].setComponents(c+x,f+l,m+h,D+C).normalize();else if(t===nr)s[5].setComponents(x,l,h,C).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),Pi.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{const t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),Pi.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(Pi)}intersectsSprite(e){Pi.center.set(0,0,0);const t=gu.distanceTo(e.center);return Pi.radius=.7071067811865476+t,Pi.applyMatrix4(e.matrixWorld),this.intersectsSphere(Pi)}intersectsSphere(e){const t=this.planes,n=e.center,s=-e.radius;for(let r=0;r<6;r++)if(t[r].distanceToPoint(n)<s)return!1;return!0}intersectsBox(e){const t=this.planes;for(let n=0;n<6;n++){const s=t[n];if(Tr.x=s.normal.x>0?e.max.x:e.min.x,Tr.y=s.normal.y>0?e.max.y:e.min.y,Tr.z=s.normal.z>0?e.max.z:e.min.z,s.distanceToPoint(Tr)<0)return!1}return!0}containsPoint(e){const t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}}const _x=new vt;class _0{constructor(){this.coordinateSystem=Mn,this._frustums=[],this._count=0}setFromArrayCamera(e){const t=e.cameras,n=this._frustums;for(let s=0;s<t.length;s++){const r=t[s];_x.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[s]===void 0&&(n[s]=new ir),n[s].setFromProjectionMatrix(_x,r.coordinateSystem,r.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){const t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsObject(e))return!0;return!1}intersectsSprite(e){const t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSprite(e))return!0;return!1}intersectsSphere(e){const t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSphere(e))return!0;return!1}intersectsBox(e){const t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsBox(e))return!0;return!1}containsPoint(e){const t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;const t=this._frustums,n=e._frustums;for(let s=0;s<e._count;s++)t[s]===void 0&&(t[s]=new ir),t[s].copy(n[s]);return this._count=e._count,this}clone(){return new _0().copy(this)}}class qc extends ys{constructor(e){super(),this.isPointsMaterial=!0,this.type="PointsMaterial",this.color=new Ke(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.size=e.size,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}}const vx=new vt,qo=new Xc,Rr=new fa,Pr=new G;class Au extends Pt{constructor(e=new tn,t=new qc){super(),this.isPoints=!0,this.type="Points",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){const n=this.geometry,s=this.matrixWorld,r=e.params.Points.threshold,a=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),Rr.copy(n.boundingSphere),Rr.applyMatrix4(s),Rr.radius+=r,e.ray.intersectsSphere(Rr)===!1)return;vx.copy(s).invert(),qo.copy(e.ray).applyMatrix4(vx);const o=r/((this.scale.x+this.scale.y+this.scale.z)/3),x=o*o,c=n.index,u=n.attributes.position;if(c!==null){const l=Math.max(0,a.start),f=Math.min(c.count,a.start+a.count);for(let E=l,g=f;E<g;E++){const h=c.getX(E);Pr.fromBufferAttribute(u,h),Bx(Pr,h,x,s,e,t,this)}}else{const l=Math.max(0,a.start),f=Math.min(u.count,a.start+a.count);for(let E=l,g=f;E<g;E++)Pr.fromBufferAttribute(u,E),Bx(Pr,E,x,s,e,t,this)}}updateMorphTargets(){const t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){const s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){const o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}}function Bx(i,e,t,n,s,r,a){const o=qo.distanceSqToPoint(i);if(o<t){const x=new G;qo.closestPointToPoint(i,x),x.applyMatrix4(n);const c=s.ray.origin.distanceTo(x);if(c<s.near||c>s.far)return;r.push({distance:c,distanceToRay:Math.sqrt(o),point:x,index:e,face:null,faceIndex:null,barycoord:null,object:a})}}class Yc extends Kt{constructor(e=[],t=Es,n,s,r,a,o,x,c,d){super(e,t,n,s,r,a,o,x,c,d),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}}class as extends Kt{constructor(e,t,n,s,r,a,o,x,c){super(e,t,n,s,r,a,o,x,c),this.isCanvasTexture=!0,this.needsUpdate=!0}}class As extends Kt{constructor(e,t,n=Un,s,r,a,o=Vt,x=Vt,c,d=Di,u=1){if(d!==Di&&d!==Ci)throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");const l={width:e,height:t,depth:u};super(l,s,r,a,o,x,d,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new g0(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){const t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}}class Kc extends As{constructor(e,t=Un,n=Es,s,r,a=Vt,o=Vt,x,c=Di){const d={width:e,height:e,depth:1},u=[d,d,d,d,d,d];super(e,e,t,n,s,r,a,o,x,c),this.image=u,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}}class Jc extends Kt{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}}class ii extends tn{constructor(e=1,t=1,n=1,s=1,r=1,a=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:n,widthSegments:s,heightSegments:r,depthSegments:a};const o=this;s=Math.floor(s),r=Math.floor(r),a=Math.floor(a);const x=[],c=[],d=[],u=[];let l=0,f=0;E("z","y","x",-1,-1,n,t,e,a,r,0),E("z","y","x",1,-1,n,t,-e,a,r,1),E("x","z","y",1,1,e,n,t,s,a,2),E("x","z","y",1,-1,e,n,-t,s,a,3),E("x","y","z",1,-1,e,t,n,s,r,4),E("x","y","z",-1,-1,e,t,-n,s,r,5),this.setIndex(x),this.setAttribute("position",new gt(c,3)),this.setAttribute("normal",new gt(d,3)),this.setAttribute("uv",new gt(u,2));function E(g,h,m,_,S,C,D,v,p,A,B){const y=C/p,F=D/A,w=C/2,P=D/2,T=v/2,k=p+1,z=A+1;let L=0,J=0;const X=new G;for(let W=0;W<z;W++){const V=W*F-P;for(let ae=0;ae<k;ae++){const ue=ae*y-w;X[g]=ue*_,X[h]=V*S,X[m]=T,c.push(X.x,X.y,X.z),X[g]=0,X[h]=0,X[m]=v>0?1:-1,d.push(X.x,X.y,X.z),u.push(ae/p),u.push(1-W/A),L+=1}}for(let W=0;W<A;W++)for(let V=0;V<p;V++){const ae=l+V+k*W,ue=l+V+k*(W+1),H=l+(V+1)+k*(W+1),re=l+(V+1)+k*W;x.push(ae,ue,re),x.push(ue,H,re),J+=6}o.addGroup(f,J,B),f+=J,l+=L}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new ii(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}}class sr extends tn{constructor(e=1,t=1,n=4,s=8,r=1){super(),this.type="CapsuleGeometry",this.parameters={radius:e,height:t,capSegments:n,radialSegments:s,heightSegments:r},t=Math.max(0,t),n=Math.max(1,Math.floor(n)),s=Math.max(3,Math.floor(s)),r=Math.max(1,Math.floor(r));const a=[],o=[],x=[],c=[],d=t/2,u=Math.PI/2*e,l=t,f=2*u+l,E=n*2+r,g=s+1,h=new G,m=new G;for(let _=0;_<=E;_++){let S=0,C=0,D=0,v=0;if(_<=n){const B=_/n,y=B*Math.PI/2;C=-d-e*Math.cos(y),D=e*Math.sin(y),v=-e*Math.cos(y),S=B*u}else if(_<=n+r){const B=(_-n)/r;C=-d+B*t,D=e,v=0,S=u+B*l}else{const B=(_-n-r)/n,y=B*Math.PI/2;C=d+e*Math.sin(y),D=e*Math.cos(y),v=e*Math.sin(y),S=u+l+B*u}const p=Math.max(0,Math.min(1,S/f));let A=0;_===0?A=.5/s:_===E&&(A=-.5/s);for(let B=0;B<=s;B++){const y=B/s,F=y*Math.PI*2,w=Math.sin(F),P=Math.cos(F);m.x=-D*P,m.y=C,m.z=D*w,o.push(m.x,m.y,m.z),h.set(-D*P,v,D*w),h.normalize(),x.push(h.x,h.y,h.z),c.push(y+A,p)}if(_>0){const B=(_-1)*g;for(let y=0;y<s;y++){const F=B+y,w=B+y+1,P=_*g+y,T=_*g+y+1;a.push(F,w,P),a.push(w,T,P)}}}this.setIndex(a),this.setAttribute("position",new gt(o,3)),this.setAttribute("normal",new gt(x,3)),this.setAttribute("uv",new gt(c,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new sr(e.radius,e.height,e.capSegments,e.radialSegments,e.heightSegments)}}class Vs extends tn{constructor(e=1,t=32,n=0,s=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:e,segments:t,thetaStart:n,thetaLength:s},t=Math.max(3,t);const r=[],a=[],o=[],x=[],c=new G,d=new Je;a.push(0,0,0),o.push(0,0,1),x.push(.5,.5);for(let u=0,l=3;u<=t;u++,l+=3){const f=n+u/t*s;c.x=e*Math.cos(f),c.y=e*Math.sin(f),a.push(c.x,c.y,c.z),o.push(0,0,1),d.x=(a[l]/e+1)/2,d.y=(a[l+1]/e+1)/2,x.push(d.x,d.y)}for(let u=1;u<=t;u++)r.push(u,u+1,0);this.setIndex(r),this.setAttribute("position",new gt(a,3)),this.setAttribute("normal",new gt(o,3)),this.setAttribute("uv",new gt(x,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new Vs(e.radius,e.segments,e.thetaStart,e.thetaLength)}}class fn extends tn{constructor(e=1,t=1,n=1,s=32,r=1,a=!1,o=0,x=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:s,heightSegments:r,openEnded:a,thetaStart:o,thetaLength:x};const c=this;s=Math.floor(s),r=Math.floor(r);const d=[],u=[],l=[],f=[];let E=0;const g=[],h=n/2;let m=0;_(),a===!1&&(e>0&&S(!0),t>0&&S(!1)),this.setIndex(d),this.setAttribute("position",new gt(u,3)),this.setAttribute("normal",new gt(l,3)),this.setAttribute("uv",new gt(f,2));function _(){const C=new G,D=new G;let v=0;const p=(t-e)/n;for(let A=0;A<=r;A++){const B=[],y=A/r,F=y*(t-e)+e;for(let w=0;w<=s;w++){const P=w/s,T=P*x+o,k=Math.sin(T),z=Math.cos(T);D.x=F*k,D.y=-y*n+h,D.z=F*z,u.push(D.x,D.y,D.z),C.set(k,p,z).normalize(),l.push(C.x,C.y,C.z),f.push(P,1-y),B.push(E++)}g.push(B)}for(let A=0;A<s;A++)for(let B=0;B<r;B++){const y=g[B][A],F=g[B+1][A],w=g[B+1][A+1],P=g[B][A+1];(e>0||B!==0)&&(d.push(y,F,P),v+=3),(t>0||B!==r-1)&&(d.push(F,w,P),v+=3)}c.addGroup(m,v,0),m+=v}function S(C){const D=E,v=new Je,p=new G;let A=0;const B=C===!0?e:t,y=C===!0?1:-1;for(let w=1;w<=s;w++)u.push(0,h*y,0),l.push(0,y,0),f.push(.5,.5),E++;const F=E;for(let w=0;w<=s;w++){const T=w/s*x+o,k=Math.cos(T),z=Math.sin(T);p.x=B*z,p.y=h*y,p.z=B*k,u.push(p.x,p.y,p.z),l.push(0,y,0),v.x=k*.5+.5,v.y=z*.5*y+.5,f.push(v.x,v.y),E++}for(let w=0;w<s;w++){const P=D+w,T=F+w;C===!0?d.push(T,T+1,P):d.push(T+1,T,P),A+=3}c.addGroup(m,A,C===!0?1:2),m+=A}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new fn(e.radiusTop,e.radiusBottom,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}}class pa extends fn{constructor(e=1,t=1,n=32,s=1,r=!1,a=0,o=Math.PI*2){super(0,e,t,n,s,r,a,o),this.type="ConeGeometry",this.parameters={radius:e,height:t,radialSegments:n,heightSegments:s,openEnded:r,thetaStart:a,thetaLength:o}}static fromJSON(e){return new pa(e.radius,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}}class v0 extends tn{constructor(e=[new Je(0,-.5),new Je(.5,0),new Je(0,.5)],t=12,n=0,s=Math.PI*2){super(),this.type="LatheGeometry",this.parameters={points:e,segments:t,phiStart:n,phiLength:s},t=Math.floor(t),s=it(s,0,Math.PI*2);const r=[],a=[],o=[],x=[],c=[],d=1/t,u=new G,l=new Je,f=new G,E=new G,g=new G;let h=0,m=0;for(let _=0;_<=e.length-1;_++)switch(_){case 0:h=e[_+1].x-e[_].x,m=e[_+1].y-e[_].y,f.x=m*1,f.y=-h,f.z=m*0,g.copy(f),f.normalize(),x.push(f.x,f.y,f.z);break;case e.length-1:g.normalize(),x.push(g.x,g.y,g.z);break;default:h=e[_+1].x-e[_].x,m=e[_+1].y-e[_].y,f.x=m*1,f.y=-h,f.z=m*0,E.copy(f),f.x+=g.x,f.y+=g.y,f.z+=g.z,f.normalize(),x.push(f.x,f.y,f.z),g.copy(E)}for(let _=0;_<=t;_++){const S=n+_*d*s,C=Math.sin(S),D=Math.cos(S);for(let v=0;v<=e.length-1;v++){u.x=e[v].x*C,u.y=e[v].y,u.z=e[v].x*D,a.push(u.x,u.y,u.z),l.x=_/t,l.y=v/(e.length-1),o.push(l.x,l.y);const p=x[3*v+0]*C,A=x[3*v+1],B=x[3*v+0]*D;c.push(p,A,B)}}for(let _=0;_<t;_++)for(let S=0;S<e.length-1;S++){const C=S+_*e.length,D=C,v=C+e.length,p=C+e.length+1,A=C+1;r.push(D,v,A),r.push(p,A,v)}this.setIndex(r),this.setAttribute("position",new gt(a,3)),this.setAttribute("uv",new gt(o,2)),this.setAttribute("normal",new gt(c,3))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new v0(e.points,e.segments,e.phiStart,e.phiLength)}}class Cs extends tn{constructor(e=1,t=1,n=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:t,widthSegments:n,heightSegments:s};const r=e/2,a=t/2,o=Math.floor(n),x=Math.floor(s),c=o+1,d=x+1,u=e/o,l=t/x,f=[],E=[],g=[],h=[];for(let m=0;m<d;m++){const _=m*l-a;for(let S=0;S<c;S++){const C=S*u-r;E.push(C,-_,0),g.push(0,0,1),h.push(S/o),h.push(1-m/x)}}for(let m=0;m<x;m++)for(let _=0;_<o;_++){const S=_+c*m,C=_+c*(m+1),D=_+1+c*(m+1),v=_+1+c*m;f.push(S,C,v),f.push(C,D,v)}this.setIndex(f),this.setAttribute("position",new gt(E,3)),this.setAttribute("normal",new gt(g,3)),this.setAttribute("uv",new gt(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new Cs(e.width,e.height,e.widthSegments,e.heightSegments)}}class hs extends tn{constructor(e=1,t=32,n=16,s=0,r=Math.PI*2,a=0,o=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:s,phiLength:r,thetaStart:a,thetaLength:o},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));const x=Math.min(a+o,Math.PI);let c=0;const d=[],u=new G,l=new G,f=[],E=[],g=[],h=[];for(let m=0;m<=n;m++){const _=[],S=m/n,C=a+S*o,D=e*Math.cos(C),v=Math.sqrt(e*e-D*D);let p=0;m===0&&a===0?p=.5/t:m===n&&x===Math.PI&&(p=-.5/t);for(let A=0;A<=t;A++){const B=A/t,y=s+B*r;u.x=-v*Math.cos(y),u.y=D,u.z=v*Math.sin(y),E.push(u.x,u.y,u.z),l.copy(u).normalize(),g.push(l.x,l.y,l.z),h.push(B+p,1-S),_.push(c++)}d.push(_)}for(let m=0;m<n;m++)for(let _=0;_<t;_++){const S=d[m][_+1],C=d[m][_],D=d[m+1][_],v=d[m+1][_+1];(m!==0||a>0)&&f.push(S,C,v),(m!==n-1||x<Math.PI)&&f.push(C,D,v)}this.setIndex(f),this.setAttribute("position",new gt(E,3)),this.setAttribute("normal",new gt(g,3)),this.setAttribute("uv",new gt(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new hs(e.radius,e.widthSegments,e.heightSegments,e.phiStart,e.phiLength,e.thetaStart,e.thetaLength)}}class kn extends tn{constructor(e=1,t=.4,n=12,s=48,r=Math.PI*2,a=0,o=Math.PI*2){super(),this.type="TorusGeometry",this.parameters={radius:e,tube:t,radialSegments:n,tubularSegments:s,arc:r,thetaStart:a,thetaLength:o},n=Math.floor(n),s=Math.floor(s);const x=[],c=[],d=[],u=[],l=new G,f=new G,E=new G;for(let g=0;g<=n;g++){const h=a+g/n*o;for(let m=0;m<=s;m++){const _=m/s*r;f.x=(e+t*Math.cos(h))*Math.cos(_),f.y=(e+t*Math.cos(h))*Math.sin(_),f.z=t*Math.sin(h),c.push(f.x,f.y,f.z),l.x=e*Math.cos(_),l.y=e*Math.sin(_),E.subVectors(f,l).normalize(),d.push(E.x,E.y,E.z),u.push(m/s),u.push(g/n)}}for(let g=1;g<=n;g++)for(let h=1;h<=s;h++){const m=(s+1)*g+h-1,_=(s+1)*(g-1)+h-1,S=(s+1)*(g-1)+h,C=(s+1)*g+h;x.push(m,_,C),x.push(_,S,C)}this.setIndex(x),this.setAttribute("position",new gt(c,3)),this.setAttribute("normal",new gt(d,3)),this.setAttribute("uv",new gt(u,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new kn(e.radius,e.tube,e.radialSegments,e.tubularSegments,e.arc,e.thetaStart,e.thetaLength)}}function _s(i){const e={};for(const t in i){e[t]={};for(const n in i[t]){const s=i[t][n];if(Dx(s))s.isRenderTargetTexture?(Ve("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][n]=null):e[t][n]=s.clone();else if(Array.isArray(s))if(Dx(s[0])){const r=[];for(let a=0,o=s.length;a<o;a++)r[a]=s[a].clone();e[t][n]=r}else e[t][n]=s.slice();else e[t][n]=s}}return e}function Zt(i){const e={};for(let t=0;t<i.length;t++){const n=_s(i[t]);for(const s in n)e[s]=n[s]}return e}function Dx(i){return i&&(i.isColor||i.isMatrix3||i.isMatrix4||i.isVector2||i.isVector3||i.isVector4||i.isTexture||i.isQuaternion)}function Cu(i){const e=[];for(let t=0;t<i.length;t++)e.push(i[t].clone());return e}function Zc(i){const e=i.getRenderTarget();return e===null?i.outputColorSpace:e.isXRRenderTarget===!0?e.texture.colorSpace:at.workingColorSpace}const _u={clone:_s,merge:Zt};var vu=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,Bu=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;class zi extends ys{constructor(e){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=vu,this.fragmentShader=Bu,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=_s(e.uniforms),this.uniformsGroups=Cu(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){const t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(const s in this.uniforms){const a=this.uniforms[s].value;a&&a.isTexture?t.uniforms[s]={type:"t",value:a.toJSON(e).uuid}:a&&a.isColor?t.uniforms[s]={type:"c",value:a.getHex()}:a&&a.isVector2?t.uniforms[s]={type:"v2",value:a.toArray()}:a&&a.isVector3?t.uniforms[s]={type:"v3",value:a.toArray()}:a&&a.isVector4?t.uniforms[s]={type:"v4",value:a.toArray()}:a&&a.isMatrix3?t.uniforms[s]={type:"m3",value:a.toArray()}:a&&a.isMatrix4?t.uniforms[s]={type:"m4",value:a.toArray()}:t.uniforms[s]={value:a}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;const n={};for(const s in this.extensions)this.extensions[s]===!0&&(n[s]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(const n in e.uniforms){const s=e.uniforms[n];switch(this.uniforms[n]={},s.type){case"t":this.uniforms[n].value=t[s.value]||null;break;case"c":this.uniforms[n].value=new Ke().setHex(s.value);break;case"v2":this.uniforms[n].value=new Je().fromArray(s.value);break;case"v3":this.uniforms[n].value=new G().fromArray(s.value);break;case"v4":this.uniforms[n].value=new Dt().fromArray(s.value);break;case"m3":this.uniforms[n].value=new $e().fromArray(s.value);break;case"m4":this.uniforms[n].value=new vt().fromArray(s.value);break;default:this.uniforms[n].value=s.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(const n in e.extensions)this.extensions[n]=e.extensions[n];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}}class Du extends zi{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}}class Mt extends ys{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new Ke(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Ke(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Xo,this.normalScale=new Je(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new En,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:""},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}}class Qc extends Mt{constructor(e){super(),this.isMeshPhysicalMaterial=!0,this.defines={STANDARD:"",PHYSICAL:""},this.type="MeshPhysicalMaterial",this.anisotropyRotation=0,this.anisotropyMap=null,this.clearcoatMap=null,this.clearcoatRoughness=0,this.clearcoatRoughnessMap=null,this.clearcoatNormalScale=new Je(1,1),this.clearcoatNormalMap=null,this.diffuseRoughnessMap=null,this.ior=1.5,Object.defineProperty(this,"reflectivity",{get:function(){return it(2.5*(this.ior-1)/(this.ior+1),0,1)},set:function(t){this.ior=(1+.4*t)/(1-.4*t)}}),this.iridescenceMap=null,this.iridescenceIOR=1.3,this.iridescenceThicknessMinimum=100,this.iridescenceThicknessMaximum=400,this.iridescenceThicknessMap=null,this.sheenColor=new Ke(0),this.sheenColorMap=null,this.sheenRoughness=1,this.sheenRoughnessMap=null,this.transmissionMap=null,this.thickness=0,this.thicknessMap=null,this.attenuationDistance=1/0,this.attenuationColor=new Ke(1,1,1),this.specularIntensity=1,this.specularIntensityMap=null,this.specularColor=new Ke(1,1,1),this.specularColorMap=null,this._anisotropy=0,this._clearcoat=0,this._diffuseRoughness=0,this._dispersion=0,this._iridescence=0,this._retroreflectivity=0,this._sheen=0,this._transmission=0,this.setValues(e)}get anisotropy(){return this._anisotropy}set anisotropy(e){this._anisotropy>0!=e>0&&this.version++,this._anisotropy=e}get clearcoat(){return this._clearcoat}set clearcoat(e){this._clearcoat>0!=e>0&&this.version++,this._clearcoat=e}get diffuseRoughness(){return this._diffuseRoughness}set diffuseRoughness(e){this._diffuseRoughness>0!=e>0&&this.version++,this._diffuseRoughness=e}get iridescence(){return this._iridescence}set iridescence(e){this._iridescence>0!=e>0&&this.version++,this._iridescence=e}get dispersion(){return this._dispersion}set dispersion(e){this._dispersion>0!=e>0&&this.version++,this._dispersion=e}get retroreflectivity(){return this._retroreflectivity}set retroreflectivity(e){this._retroreflectivity>0!=e>0&&this.version++,this._retroreflectivity=e}get sheen(){return this._sheen}set sheen(e){this._sheen>0!=e>0&&this.version++,this._sheen=e}get transmission(){return this._transmission}set transmission(e){this._transmission>0!=e>0&&this.version++,this._transmission=e}get iridescenceThicknessRange(){return ds('MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".'),[this.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum]}set iridescenceThicknessRange(e){ds('MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".'),this.iridescenceThicknessMinimum=e[0],this.iridescenceThicknessMaximum=e[1]}copy(e){return super.copy(e),this.defines={STANDARD:"",PHYSICAL:""},this.anisotropy=e.anisotropy,this.anisotropyRotation=e.anisotropyRotation,this.anisotropyMap=e.anisotropyMap,this.clearcoat=e.clearcoat,this.clearcoatMap=e.clearcoatMap,this.clearcoatRoughness=e.clearcoatRoughness,this.clearcoatRoughnessMap=e.clearcoatRoughnessMap,this.clearcoatNormalMap=e.clearcoatNormalMap,this.clearcoatNormalScale.copy(e.clearcoatNormalScale),this.diffuseRoughness=e.diffuseRoughness,this.diffuseRoughnessMap=e.diffuseRoughnessMap,this.dispersion=e.dispersion,this.ior=e.ior,this.iridescence=e.iridescence,this.iridescenceMap=e.iridescenceMap,this.iridescenceIOR=e.iridescenceIOR,this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum,this.iridescenceThicknessMap=e.iridescenceThicknessMap,this.retroreflectivity=e.retroreflectivity,this.sheen=e.sheen,this.sheenColor.copy(e.sheenColor),this.sheenColorMap=e.sheenColorMap,this.sheenRoughness=e.sheenRoughness,this.sheenRoughnessMap=e.sheenRoughnessMap,this.transmission=e.transmission,this.transmissionMap=e.transmissionMap,this.thickness=e.thickness,this.thicknessMap=e.thicknessMap,this.attenuationDistance=e.attenuationDistance,this.attenuationColor.copy(e.attenuationColor),this.specularIntensity=e.specularIntensity,this.specularIntensityMap=e.specularIntensityMap,this.specularColor.copy(e.specularColor),this.specularColorMap=e.specularColorMap,this}}class yu extends ys{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=Ld,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}}class Mu extends ys{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}}class ma extends Pt{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type="Light",this.color=new Ke(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){const t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}}class B0 extends ma{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(Pt.DEFAULT_UP),this.updateMatrix(),this.groundColor=new Ke(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){const t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}}const Ya=new vt,yx=new G,Mx=new G;class D0{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Je(512,512),this.mapType=xn,this.map=null,this.mapPass=null,this.matrix=new vt,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new ir,this._frameExtents=new Je(1,1),this._viewportCount=1,this._viewports=[new Dt(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){const t=this.camera;yx.setFromMatrixPosition(e.matrixWorld),t.position.copy(yx),Mx.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(Mx),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,n,s){Ya.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),n.setFromProjectionMatrix(Ya,e.coordinateSystem,e.reversedDepth);const r=this._frameExtents,a=s?s.z/r.x:1,o=s?s.w/r.y:1,x=s?s.x/r.x:0,c=s?s.y/r.y:0;e.coordinateSystem===nr||e.reversedDepth?t.set(.5*a,0,0,.5*a+x,0,.5*o,0,.5*o+c,0,0,1,0,0,0,0,1):t.set(.5*a,0,0,.5*a+x,0,.5*o,0,.5*o+c,0,0,.5,.5,0,0,0,1),t.multiply(Ya)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){const e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}}const Lr=new G,kr=new on,wn=new G;class jc extends Pt{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new vt,this.projectionMatrix=new vt,this.projectionMatrixInverse=new vt,this.coordinateSystem=Mn,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(Lr,kr,wn),wn.x===1&&wn.y===1&&wn.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Lr,kr,wn.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){super.updateWorldMatrix(e,t,n),this.matrixWorld.decompose(Lr,kr,wn),wn.x===1&&wn.y===1&&wn.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Lr,kr,wn.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}}const li=new G,Fx=new Je,bx=new Je;class jt extends jc{constructor(e=50,t=1,n=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=n,this.far=s,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){const t=.5*this.getFilmHeight()/e;this.fov=ea*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){const e=Math.tan(Ma*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return ea*2*Math.atan(Math.tan(Ma*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){li.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(li.x,li.y).multiplyScalar(-e/li.z),li.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(li.x,li.y).multiplyScalar(-e/li.z)}getViewSize(e,t){return this.getViewBounds(e,Fx,bx),t.subVectors(bx,Fx)}setViewOffset(e,t,n,s,r,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const e=this.near;let t=e*Math.tan(Ma*.5*this.fov)/this.zoom,n=2*t,s=this.aspect*n,r=-.5*s;const a=this.view;if(this.view!==null&&this.view.enabled){const x=a.fullWidth,c=a.fullHeight;r+=a.offsetX*s/x,t-=a.offsetY*n/c,s*=a.width/x,n*=a.height/c}const o=this.filmOffset;o!==0&&(r+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){const t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}}class Fu extends D0{constructor(){super(new jt(50,1,.5,500)),this.isSpotLightShadow=!0,this.focus=1,this.aspect=1}updateMatrices(e){const t=this.camera,n=ea*2*e.angle*this.focus,s=this.mapSize.width/this.mapSize.height*this.aspect,r=e.distance||t.far;(n!==t.fov||s!==t.aspect||r!==t.far)&&(t.fov=n,t.aspect=s,t.far=r,t.updateProjectionMatrix()),super.updateMatrices(e)}copy(e){return super.copy(e),this.focus=e.focus,this.aspect=e.aspect,this}toJSON(){const e=super.toJSON();return e.focus=this.focus,e.aspect=this.aspect,e}}class el extends ma{constructor(e,t,n=0,s=Math.PI/3,r=0,a=2){super(e,t),this.isSpotLight=!0,this.type="SpotLight",this.position.copy(Pt.DEFAULT_UP),this.updateMatrix(),this.target=new Pt,this.distance=n,this.angle=s,this.penumbra=r,this.decay=a,this.map=null,this.shadow=new Fu}get power(){return this.intensity*Math.PI}set power(e){this.intensity=e/Math.PI}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.angle=e.angle,this.penumbra=e.penumbra,this.decay=e.decay,this.target=e.target.clone(),this.map=e.map,this.shadow=e.shadow.clone(),this}toJSON(e){const t=super.toJSON(e);return t.object.distance=this.distance,t.object.angle=this.angle,t.object.decay=this.decay,t.object.penumbra=this.penumbra,t.object.target=this.target.uuid,this.map&&this.map.isTexture&&(t.object.map=this.map.toJSON(e).uuid),t.object.shadow=this.shadow.toJSON(),t}}class bu extends D0{constructor(){super(new jt(90,1,.5,500)),this.isPointLightShadow=!0}}class Sx extends ma{constructor(e,t,n=0,s=2){super(e,t),this.isPointLight=!0,this.type="PointLight",this.distance=n,this.decay=s,this.shadow=new bu}get power(){return this.intensity*4*Math.PI}set power(e){this.intensity=e/(4*Math.PI)}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.decay=e.decay,this.shadow=e.shadow.clone(),this}toJSON(e){const t=super.toJSON(e);return t.object.distance=this.distance,t.object.decay=this.decay,t.object.shadow=this.shadow.toJSON(),t}}class tl extends jc{constructor(e=-1,t=1,n=1,s=-1,r=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=s,this.near=r,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,s,r,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,s=(this.top+this.bottom)/2;let r=n-e,a=n+e,o=s+t,x=s-t;if(this.view!==null&&this.view.enabled){const c=(this.right-this.left)/this.view.fullWidth/this.zoom,d=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=c*this.view.offsetX,a=r+c*this.view.width,o-=d*this.view.offsetY,x=o-d*this.view.height}this.projectionMatrix.makeOrthographic(r,a,o,x,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){const t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}}class Su extends D0{constructor(){super(new tl(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}}class nl extends ma{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(Pt.DEFAULT_UP),this.updateMatrix(),this.target=new Pt,this.shadow=new Su}dispose(){super.dispose(),this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){const t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}}const ns=-90,is=1;class Yo extends Pt{constructor(e,t,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;const s=new jt(ns,is,e,t);s.layers=this.layers,this.add(s);const r=new jt(ns,is,e,t);r.layers=this.layers,this.add(r);const a=new jt(ns,is,e,t);a.layers=this.layers,this.add(a);const o=new jt(ns,is,e,t);o.layers=this.layers,this.add(o);const x=new jt(ns,is,e,t);x.layers=this.layers,this.add(x);const c=new jt(ns,is,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){const e=this.coordinateSystem,t=this.children.concat(),[n,s,r,a,o,x]=t;for(const c of t)this.remove(c);if(e===Mn)n.up.set(0,1,0),n.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),x.up.set(0,1,0),x.lookAt(0,0,-1);else if(e===nr)n.up.set(0,-1,0),n.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),x.up.set(0,-1,0),x.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);for(const c of t)this.add(c),c.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();const{renderTarget:n,activeMipmapLevel:s}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());const[r,a,o,x,c,d]=this.children,u=e.getRenderTarget(),l=e.getActiveCubeFace(),f=e.getActiveMipmapLevel(),E=e.xr.enabled;e.xr.enabled=!1;const g=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let h=!1;e.isWebGLRenderer===!0?h=e.state.buffers.depth.getReversed():h=e.reversedDepthBuffer,e.setRenderTarget(n,0,s),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,r),e.setRenderTarget(n,1,s),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,2,s),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,3,s),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,x),e.setRenderTarget(n,4,s),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),n.texture.mipmapsAutoUpdate=g,e.setRenderTarget(n,5,s),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,d),e.setRenderTarget(u,l,f),e.xr.enabled=E,n.texture.needsPMREMUpdate=!0}}class wu extends jt{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}}class Tu{constructor(){this._previousTime=0,this._currentTime=0,this._startTime=performance.now(),this._delta=0,this._elapsed=0,this._timescale=1,this._document=null,this._pageVisibilityHandler=null}connect(e){this._document=e,e.hidden!==void 0&&(this._pageVisibilityHandler=Ru.bind(this),e.addEventListener("visibilitychange",this._pageVisibilityHandler,!1))}disconnect(){this._pageVisibilityHandler!==null&&(this._document.removeEventListener("visibilitychange",this._pageVisibilityHandler),this._pageVisibilityHandler=null),this._document=null}getDelta(){return this._delta/1e3}getElapsed(){return this._elapsed/1e3}getTimescale(){return this._timescale}setTimescale(e){return this._timescale=e,this}reset(){return this._currentTime=performance.now()-this._startTime,this}dispose(){this.disconnect()}update(e){return this._pageVisibilityHandler!==null&&this._document.hidden===!0?this._delta=0:(this._previousTime=this._currentTime,this._currentTime=(e!==void 0?e:performance.now())-this._startTime,this._delta=(this._currentTime-this._previousTime)*this._timescale,this._elapsed+=this._delta),this}}function Ru(){this._document.hidden===!1&&this.reset()}class Pu{constructor(e=!0){this.autoStart=e,this.startTime=0,this.oldTime=0,this.elapsedTime=0,this.running=!1,Ve("Clock: This module has been deprecated. Please use THREE.Timer instead.")}start(){this.startTime=performance.now(),this.oldTime=this.startTime,this.elapsedTime=0,this.running=!0}stop(){this.getElapsedTime(),this.running=!1,this.autoStart=!1}getElapsedTime(){return this.getDelta(),this.elapsedTime}getDelta(){let e=0;if(this.autoStart&&!this.running)return this.start(),0;if(this.running){const t=performance.now();e=(t-this.oldTime)/1e3,this.oldTime=t,this.elapsedTime+=e}return e}}function wx(i,e,t,n){const s=Lu(n);switch(t){case Lc:return i*e;case Ic:return i*e/s.components*s.byteLength;case f0:return i*e/s.components*s.byteLength;case Oi:return i*e*2/s.components*s.byteLength;case p0:return i*e*2/s.components*s.byteLength;case kc:return i*e*3/s.components*s.byteLength;case Ln:return i*e*4/s.components*s.byteLength;case m0:return i*e*4/s.components*s.byteLength;case Or:case zr:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*8;case Hr:case Gr:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case Eo:case Ao:return Math.max(i,16)*Math.max(e,8)/4;case mo:case go:return Math.max(i,8)*Math.max(e,8)/2;case Co:case _o:case Bo:case Do:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*8;case vo:case Kr:case yo:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case Mo:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case Fo:return Math.floor((i+4)/5)*Math.floor((e+3)/4)*16;case bo:return Math.floor((i+4)/5)*Math.floor((e+4)/5)*16;case So:return Math.floor((i+5)/6)*Math.floor((e+4)/5)*16;case wo:return Math.floor((i+5)/6)*Math.floor((e+5)/6)*16;case To:return Math.floor((i+7)/8)*Math.floor((e+4)/5)*16;case Ro:return Math.floor((i+7)/8)*Math.floor((e+5)/6)*16;case Po:return Math.floor((i+7)/8)*Math.floor((e+7)/8)*16;case Lo:return Math.floor((i+9)/10)*Math.floor((e+4)/5)*16;case ko:return Math.floor((i+9)/10)*Math.floor((e+5)/6)*16;case Io:return Math.floor((i+9)/10)*Math.floor((e+7)/8)*16;case No:return Math.floor((i+9)/10)*Math.floor((e+9)/10)*16;case Uo:return Math.floor((i+11)/12)*Math.floor((e+9)/10)*16;case Oo:return Math.floor((i+11)/12)*Math.floor((e+11)/12)*16;case zo:case Ho:case Go:return Math.ceil(i/4)*Math.ceil(e/4)*16;case Vo:case Wo:return Math.ceil(i/4)*Math.ceil(e/4)*8;case Jr:case $o:return Math.ceil(i/4)*Math.ceil(e/4)*16}throw new Error(`Unable to determine texture byte length for ${t} format.`)}function Lu(i){switch(i){case xn:case wc:return{byteLength:1,components:1};case tr:case Tc:case On:return{byteLength:2,components:1};case u0:case h0:return{byteLength:2,components:4};case Un:case d0:case Pn:return{byteLength:4,components:1};case Rc:case Pc:return{byteLength:4,components:3}}throw new Error(`THREE.TextureUtils: Unknown texture type ${i}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:c0}}));typeof window<"u"&&(window.__THREE__?Ve("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=c0);function il(){let i=null,e=!1,t=null,n=null;function s(r,a){n=i.requestAnimationFrame(s),t(r,a)}return{start:function(){e!==!0&&t!==null&&i!==null&&(n=i.requestAnimationFrame(s),e=!0)},stop:function(){i!==null&&i.cancelAnimationFrame(n),e=!1},setAnimationLoop:function(r){t=r},setContext:function(r){i=r}}}function ku(i){const e=new WeakMap;function t(o,x){const c=o.array,d=o.usage,u=c.byteLength,l=i.createBuffer();i.bindBuffer(x,l),i.bufferData(x,c,d),o.onUploadCallback();let f;if(c instanceof Float32Array)f=i.FLOAT;else if(typeof Float16Array<"u"&&c instanceof Float16Array)f=i.HALF_FLOAT;else if(c instanceof Uint16Array)o.isFloat16BufferAttribute?f=i.HALF_FLOAT:f=i.UNSIGNED_SHORT;else if(c instanceof Int16Array)f=i.SHORT;else if(c instanceof Uint32Array)f=i.UNSIGNED_INT;else if(c instanceof Int32Array)f=i.INT;else if(c instanceof Int8Array)f=i.BYTE;else if(c instanceof Uint8Array)f=i.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)f=i.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:l,type:f,bytesPerElement:c.BYTES_PER_ELEMENT,version:o.version,size:u}}function n(o,x,c){const d=x.array,u=x.updateRanges;if(i.bindBuffer(c,o),u.length===0)i.bufferSubData(c,0,d);else{u.sort((f,E)=>f.start-E.start);let l=0;for(let f=1;f<u.length;f++){const E=u[l],g=u[f];g.start<=E.start+E.count+1?E.count=Math.max(E.count,g.start+g.count-E.start):(++l,u[l]=g)}u.length=l+1;for(let f=0,E=u.length;f<E;f++){const g=u[f];i.bufferSubData(c,g.start*d.BYTES_PER_ELEMENT,d,g.start,g.count)}x.clearUpdateRanges()}x.onUploadCallback()}function s(o){return o.isInterleavedBufferAttribute&&(o=o.data),e.get(o)}function r(o){o.isInterleavedBufferAttribute&&(o=o.data);const x=e.get(o);x&&(i.deleteBuffer(x.buffer),e.delete(o))}function a(o,x){if(o.isInterleavedBufferAttribute&&(o=o.data),o.isGLBufferAttribute){const d=e.get(o);(!d||d.version<o.version)&&e.set(o,{buffer:o.buffer,type:o.type,bytesPerElement:o.elementSize,version:o.version});return}const c=e.get(o);if(c===void 0)e.set(o,t(o,x));else if(c.version<o.version){if(c.size!==o.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(c.buffer,o,x),c.version=o.version}}return{get:s,remove:r,update:a}}var Iu=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Nu=`#ifdef USE_ALPHAHASH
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
#endif`,Uu=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,Ou=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,zu=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Hu=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Gu=`#ifdef USE_AOMAP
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
#endif`,Vu=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,Wu=`#ifdef USE_BATCHING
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
#endif`,$u=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,Xu=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,qu=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Yu=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,Ku=`#ifdef USE_IRIDESCENCE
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
#endif`,Ju=`#ifdef USE_BUMPMAP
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
#endif`,Zu=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,Qu=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,ju=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,eh=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,th=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,nh=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,ih=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,sh=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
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
#endif`,rh=`#define PI 3.141592653589793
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
} // validated`,ah=`vec3 transformedNormal = objectNormal;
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
#endif`,oh=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,xh=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,ch=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,lh=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,dh="gl_FragColor = linearToOutputTexel( gl_FragColor );",uh=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,hh=`#ifdef USE_ENVMAP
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
#endif`,fh=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,ph=`#ifdef USE_ENVMAP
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
#endif`,mh=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,Eh=`#ifdef USE_ENVMAP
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
#endif`,gh=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Ah=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Ch=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,_h=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,vh=`#ifdef USE_GRADIENTMAP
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
}`,Bh=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Dh=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,yh=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Mh=`uniform bool receiveShadow;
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
#include <lightprobes_pars_fragment>`,Fh=`#ifdef USE_ENVMAP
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
#endif`,bh=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,Sh=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,wh=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Th=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,Rh=`PhysicalMaterial material;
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
#endif`,Ph=`uniform sampler2D dfgLUT;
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
}`,Lh=`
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
#endif`,kh=`#if defined( RE_IndirectDiffuse )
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
#endif`,Ih=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,Nh=`#if NUM_LIGHT_PROBE_GRIDS > 0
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
#endif`,Uh=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,Oh=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,zh=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Hh=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,Gh=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,Vh=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Wh=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,$h=`#if defined( USE_POINTS_UV )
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
#endif`,Xh=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,qh=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Yh=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,Kh=`#if defined( USE_MORPHCOLORS )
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
#endif`,Jh=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Zh=`#ifdef USE_MORPHTARGETS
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
#endif`,Qh=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,jh=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,ef=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,tf=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,nf=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,sf=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,rf=`#ifdef USE_NORMALMAP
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
#endif`,af=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,of=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,xf=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,cf=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,lf=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,df=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,uf=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,hf=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,ff=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,pf=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,mf=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,Ef=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,gf=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Af=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Cf=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,_f=`float getShadowMask() {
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
}`,vf=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Bf=`#ifdef USE_SKINNING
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
#endif`,Df=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,yf=`#ifdef USE_SKINNING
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
#endif`,Mf=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Ff=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,bf=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Sf=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,wf=`#ifdef USE_TRANSMISSION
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
#endif`,Tf=`#ifdef USE_TRANSMISSION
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
#endif`,Rf=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Pf=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Lf=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,kf=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;const If=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Nf=`uniform sampler2D t2D;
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
}`,Uf=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Of=`uniform float backgroundBlurriness;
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
}`,zf=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Hf=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Gf=`#include <common>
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
}`,Vf=`#if DEPTH_PACKING == 3200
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
}`,Wf=`#define DISTANCE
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
}`,$f=`#define DISTANCE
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
}`,Xf=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,qf=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Yf=`uniform float scale;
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
}`,Kf=`uniform vec3 diffuse;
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
}`,Jf=`#include <common>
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
}`,Zf=`uniform vec3 diffuse;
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
}`,Qf=`#define LAMBERT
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
}`,jf=`#define LAMBERT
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
}`,ep=`#define MATCAP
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
}`,tp=`#define MATCAP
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
}`,np=`#define NORMAL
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
}`,ip=`#define NORMAL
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
}`,sp=`#define PHONG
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
}`,rp=`#define PHONG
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
}`,ap=`#define STANDARD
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
}`,op=`#define STANDARD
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
}`,xp=`#define TOON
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
}`,cp=`#define TOON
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
}`,lp=`uniform float size;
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
}`,dp=`uniform vec3 diffuse;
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
}`,up=`#include <common>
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
}`,hp=`uniform vec3 color;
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
}`,fp=`uniform float rotation;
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
}`,pp=`uniform vec3 diffuse;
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
}`,et={alphahash_fragment:Iu,alphahash_pars_fragment:Nu,alphamap_fragment:Uu,alphamap_pars_fragment:Ou,alphatest_fragment:zu,alphatest_pars_fragment:Hu,aomap_fragment:Gu,aomap_pars_fragment:Vu,batching_pars_vertex:Wu,batching_vertex:$u,begin_vertex:Xu,beginnormal_vertex:qu,bsdfs:Yu,iridescence_fragment:Ku,bumpmap_pars_fragment:Ju,clipping_planes_fragment:Zu,clipping_planes_pars_fragment:Qu,clipping_planes_pars_vertex:ju,clipping_planes_vertex:eh,color_fragment:th,color_pars_fragment:nh,color_pars_vertex:ih,color_vertex:sh,common:rh,defaultnormal_vertex:ah,displacementmap_pars_vertex:oh,displacementmap_vertex:xh,emissivemap_fragment:ch,emissivemap_pars_fragment:lh,colorspace_fragment:dh,colorspace_pars_fragment:uh,envmap_fragment:hh,envmap_common_pars_fragment:fh,envmap_pars_fragment:ph,envmap_pars_vertex:mh,envmap_physical_pars_fragment:Fh,envmap_vertex:Eh,fog_vertex:gh,fog_pars_vertex:Ah,fog_fragment:Ch,fog_pars_fragment:_h,gradientmap_pars_fragment:vh,lightmap_pars_fragment:Bh,lights_lambert_fragment:Dh,lights_lambert_pars_fragment:yh,lights_pars_begin:Mh,lights_toon_fragment:bh,lights_toon_pars_fragment:Sh,lights_phong_fragment:wh,lights_phong_pars_fragment:Th,lights_physical_fragment:Rh,lights_physical_pars_fragment:Ph,lights_fragment_begin:Lh,lights_fragment_maps:kh,lights_fragment_end:Ih,lightprobes_pars_fragment:Nh,logdepthbuf_fragment:Uh,logdepthbuf_pars_fragment:Oh,logdepthbuf_pars_vertex:zh,logdepthbuf_vertex:Hh,map_fragment:Gh,map_pars_fragment:Vh,map_particle_fragment:Wh,map_particle_pars_fragment:$h,metalnessmap_fragment:Xh,metalnessmap_pars_fragment:qh,morphinstance_vertex:Yh,morphcolor_vertex:Kh,morphnormal_vertex:Jh,morphtarget_pars_vertex:Zh,morphtarget_vertex:Qh,normal_fragment_begin:jh,normal_fragment_maps:ef,normal_pars_fragment:tf,normal_pars_vertex:nf,normal_vertex:sf,normalmap_pars_fragment:rf,clearcoat_normal_fragment_begin:af,clearcoat_normal_fragment_maps:of,clearcoat_pars_fragment:xf,iridescence_pars_fragment:cf,opaque_fragment:lf,packing:df,premultiplied_alpha_fragment:uf,project_vertex:hf,dithering_fragment:ff,dithering_pars_fragment:pf,roughnessmap_fragment:mf,roughnessmap_pars_fragment:Ef,shadowmap_pars_fragment:gf,shadowmap_pars_vertex:Af,shadowmap_vertex:Cf,shadowmask_pars_fragment:_f,skinbase_vertex:vf,skinning_pars_vertex:Bf,skinning_vertex:Df,skinnormal_vertex:yf,specularmap_fragment:Mf,specularmap_pars_fragment:Ff,tonemapping_fragment:bf,tonemapping_pars_fragment:Sf,transmission_fragment:wf,transmission_pars_fragment:Tf,uv_pars_fragment:Rf,uv_pars_vertex:Pf,uv_vertex:Lf,worldpos_vertex:kf,background_vert:If,background_frag:Nf,backgroundCube_vert:Uf,backgroundCube_frag:Of,cube_vert:zf,cube_frag:Hf,depth_vert:Gf,depth_frag:Vf,distance_vert:Wf,distance_frag:$f,equirect_vert:Xf,equirect_frag:qf,linedashed_vert:Yf,linedashed_frag:Kf,meshbasic_vert:Jf,meshbasic_frag:Zf,meshlambert_vert:Qf,meshlambert_frag:jf,meshmatcap_vert:ep,meshmatcap_frag:tp,meshnormal_vert:np,meshnormal_frag:ip,meshphong_vert:sp,meshphong_frag:rp,meshphysical_vert:ap,meshphysical_frag:op,meshtoon_vert:xp,meshtoon_frag:cp,points_vert:lp,points_frag:dp,shadow_vert:up,shadow_frag:hp,sprite_vert:fp,sprite_frag:pp},ye={common:{diffuse:{value:new Ke(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new $e},alphaMap:{value:null},alphaMapTransform:{value:new $e},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new $e}},envmap:{envMap:{value:null},envMapRotation:{value:new $e},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new $e}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new $e}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new $e},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new $e},normalScale:{value:new Je(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new $e},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new $e}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new $e}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new $e}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Ke(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new Ke(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new $e},alphaTest:{value:0},uvTransform:{value:new $e}},sprite:{diffuse:{value:new Ke(16777215)},opacity:{value:1},center:{value:new Je(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new $e},alphaMap:{value:null},alphaMapTransform:{value:new $e},alphaTest:{value:0}}},Rn={basic:{uniforms:Zt([ye.common,ye.specularmap,ye.envmap,ye.aomap,ye.lightmap,ye.fog]),vertexShader:et.meshbasic_vert,fragmentShader:et.meshbasic_frag},lambert:{uniforms:Zt([ye.common,ye.specularmap,ye.envmap,ye.aomap,ye.lightmap,ye.emissivemap,ye.bumpmap,ye.normalmap,ye.displacementmap,ye.fog,ye.lights,{emissive:{value:new Ke(0)},envMapIntensity:{value:1}}]),vertexShader:et.meshlambert_vert,fragmentShader:et.meshlambert_frag},phong:{uniforms:Zt([ye.common,ye.specularmap,ye.envmap,ye.aomap,ye.lightmap,ye.emissivemap,ye.bumpmap,ye.normalmap,ye.displacementmap,ye.fog,ye.lights,{emissive:{value:new Ke(0)},specular:{value:new Ke(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:et.meshphong_vert,fragmentShader:et.meshphong_frag},standard:{uniforms:Zt([ye.common,ye.envmap,ye.aomap,ye.lightmap,ye.emissivemap,ye.bumpmap,ye.normalmap,ye.displacementmap,ye.roughnessmap,ye.metalnessmap,ye.fog,ye.lights,{emissive:{value:new Ke(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:et.meshphysical_vert,fragmentShader:et.meshphysical_frag},toon:{uniforms:Zt([ye.common,ye.aomap,ye.lightmap,ye.emissivemap,ye.bumpmap,ye.normalmap,ye.displacementmap,ye.gradientmap,ye.fog,ye.lights,{emissive:{value:new Ke(0)}}]),vertexShader:et.meshtoon_vert,fragmentShader:et.meshtoon_frag},matcap:{uniforms:Zt([ye.common,ye.bumpmap,ye.normalmap,ye.displacementmap,ye.fog,{matcap:{value:null}}]),vertexShader:et.meshmatcap_vert,fragmentShader:et.meshmatcap_frag},points:{uniforms:Zt([ye.points,ye.fog]),vertexShader:et.points_vert,fragmentShader:et.points_frag},dashed:{uniforms:Zt([ye.common,ye.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:et.linedashed_vert,fragmentShader:et.linedashed_frag},depth:{uniforms:Zt([ye.common,ye.displacementmap]),vertexShader:et.depth_vert,fragmentShader:et.depth_frag},normal:{uniforms:Zt([ye.common,ye.bumpmap,ye.normalmap,ye.displacementmap,{opacity:{value:1}}]),vertexShader:et.meshnormal_vert,fragmentShader:et.meshnormal_frag},sprite:{uniforms:Zt([ye.sprite,ye.fog]),vertexShader:et.sprite_vert,fragmentShader:et.sprite_frag},background:{uniforms:{uvTransform:{value:new $e},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:et.background_vert,fragmentShader:et.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new $e}},vertexShader:et.backgroundCube_vert,fragmentShader:et.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:et.cube_vert,fragmentShader:et.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:et.equirect_vert,fragmentShader:et.equirect_frag},distance:{uniforms:Zt([ye.common,ye.displacementmap,{referencePosition:{value:new G},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:et.distance_vert,fragmentShader:et.distance_frag},shadow:{uniforms:Zt([ye.lights,ye.fog,{color:{value:new Ke(0)},opacity:{value:1}}]),vertexShader:et.shadow_vert,fragmentShader:et.shadow_frag}};Rn.physical={uniforms:Zt([Rn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new $e},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new $e},clearcoatNormalScale:{value:new Je(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new $e},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new $e},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new $e},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new $e},sheen:{value:0},sheenColor:{value:new Ke(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new $e},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new $e},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new $e},transmissionSamplerSize:{value:new Je},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new $e},attenuationDistance:{value:0},attenuationColor:{value:new Ke(0)},specularColor:{value:new Ke(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new $e},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new $e},anisotropyVector:{value:new Je},anisotropyMap:{value:null},anisotropyMapTransform:{value:new $e}}]),vertexShader:et.meshphysical_vert,fragmentShader:et.meshphysical_frag};const Ir={r:0,b:0,g:0},mp=new vt,sl=new $e;sl.set(-1,0,0,0,1,0,0,0,1);function Ep(i,e,t,n,s,r){const a=new Ke(0);let o=s===!0?0:1,x,c,d=null,u=0,l=null;function f(_){let S=_.isScene===!0?_.background:null;if(S&&S.isTexture){const C=_.backgroundBlurriness>0;S=e.get(S,C)}return S}function E(_){let S=!1;const C=f(_);C===null?h(a,o):C&&C.isColor&&(h(C,1),S=!0);const D=i.xr.getEnvironmentBlendMode();D==="additive"?t.buffers.color.setClear(0,0,0,1,r):D==="alpha-blend"&&t.buffers.color.setClear(0,0,0,0,r),(i.autoClear||S)&&(t.buffers.depth.setTest(!0),t.buffers.depth.setMask(!0),t.buffers.color.setMask(!0),i.clear(i.autoClearColor,i.autoClearDepth,i.autoClearStencil))}function g(_,S){const C=f(S);C&&C.isCubeTexture?(c===void 0&&(c=new We(new ii(1,1,1),new zi({name:"BackgroundCubeMaterial",uniforms:_s(Rn.backgroundCube.uniforms),vertexShader:Rn.backgroundCube.vertexShader,fragmentShader:Rn.backgroundCube.fragmentShader,side:en,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),c.geometry.deleteAttribute("uv"),c.onBeforeRender=function(D,v,p){this.matrixWorld.copyPosition(p.matrixWorld)},Object.defineProperty(c.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),n.update(c)),c.material.uniforms.envMap.value=C,c.material.uniforms.backgroundBlurriness.value=S.backgroundBlurriness,c.material.uniforms.backgroundIntensity.value=S.backgroundIntensity,c.material.uniforms.backgroundRotation.value.setFromMatrix4(mp.makeRotationFromEuler(S.backgroundRotation)).transpose(),C.isRenderTargetTexture===!1&&c.material.uniforms.backgroundRotation.value.premultiply(sl),c.material.toneMapped=at.getTransfer(C.colorSpace)!==ft,(d!==C||u!==C.version||l!==i.toneMapping)&&(c.material.needsUpdate=!0,d=C,u=C.version,l=i.toneMapping),c.layers.enableAll(),_.unshift(c,c.geometry,c.material,0,0,null)):C&&C.isTexture&&(x===void 0&&(x=new We(new Cs(2,2),new zi({name:"BackgroundMaterial",uniforms:_s(Rn.background.uniforms),vertexShader:Rn.background.vertexShader,fragmentShader:Rn.background.fragmentShader,side:Ui,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),x.geometry.deleteAttribute("normal"),Object.defineProperty(x.material,"map",{get:function(){return this.uniforms.t2D.value}}),n.update(x)),x.material.uniforms.t2D.value=C,x.material.uniforms.backgroundIntensity.value=S.backgroundIntensity,x.material.toneMapped=at.getTransfer(C.colorSpace)!==ft,C.matrixAutoUpdate===!0&&C.updateMatrix(),x.material.uniforms.uvTransform.value.copy(C.matrix),(d!==C||u!==C.version||l!==i.toneMapping)&&(x.material.needsUpdate=!0,d=C,u=C.version,l=i.toneMapping),x.layers.enableAll(),_.unshift(x,x.geometry,x.material,0,0,null))}function h(_,S){_.getRGB(Ir,Zc(i)),t.buffers.color.setClear(Ir.r,Ir.g,Ir.b,S,r)}function m(){c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),x!==void 0&&(x.geometry.dispose(),x.material.dispose(),x=void 0)}return{getClearColor:function(){return a},setClearColor:function(_,S=1){a.set(_),o=S,h(a,o)},getClearAlpha:function(){return o},setClearAlpha:function(_){o=_,h(a,o)},render:E,addToRenderList:g,dispose:m}}function gp(i,e){const t=i.getParameter(i.MAX_VERTEX_ATTRIBS),n={},s=l(null);let r=s,a=!1;function o(F,w,P,T,k){let z=!1;const L=u(F,T,P,w);r!==L&&(r=L,c(r.object)),z=f(F,T,P,k),z&&E(F,T,P,k),k!==null&&e.update(k,i.ELEMENT_ARRAY_BUFFER),(z||a)&&(a=!1,C(F,w,P,T),k!==null&&i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,e.get(k).buffer))}function x(){return i.createVertexArray()}function c(F){return i.bindVertexArray(F)}function d(F){return i.deleteVertexArray(F)}function u(F,w,P,T){const k=T.wireframe===!0;let z=n[w.id];z===void 0&&(z={},n[w.id]=z);const L=F.isInstancedMesh===!0?F.id:0;let J=z[L];J===void 0&&(J={},z[L]=J);let X=J[P.id];X===void 0&&(X={},J[P.id]=X);let W=X[k];return W===void 0&&(W=l(x()),X[k]=W),W}function l(F){const w=[],P=[],T=[];for(let k=0;k<t;k++)w[k]=0,P[k]=0,T[k]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:w,enabledAttributes:P,attributeDivisors:T,object:F,attributes:{},index:null}}function f(F,w,P,T){const k=r.attributes,z=w.attributes;let L=0;const J=P.getAttributes();for(const X in J)if(J[X].location>=0){const V=k[X];let ae=z[X];if(ae===void 0&&(X==="instanceMatrix"&&F.instanceMatrix&&(ae=F.instanceMatrix),X==="instanceColor"&&F.instanceColor&&(ae=F.instanceColor)),V===void 0||V.attribute!==ae||ae&&V.data!==ae.data)return!0;L++}return r.attributesNum!==L||r.index!==T}function E(F,w,P,T){const k={},z=w.attributes;let L=0;const J=P.getAttributes();for(const X in J)if(J[X].location>=0){let V=z[X];V===void 0&&(X==="instanceMatrix"&&F.instanceMatrix&&(V=F.instanceMatrix),X==="instanceColor"&&F.instanceColor&&(V=F.instanceColor));const ae={};ae.attribute=V,V&&V.data&&(ae.data=V.data),k[X]=ae,L++}r.attributes=k,r.attributesNum=L,r.index=T}function g(){const F=r.newAttributes;for(let w=0,P=F.length;w<P;w++)F[w]=0}function h(F){m(F,0)}function m(F,w){const P=r.newAttributes,T=r.enabledAttributes,k=r.attributeDivisors;P[F]=1,T[F]===0&&(i.enableVertexAttribArray(F),T[F]=1),k[F]!==w&&(i.vertexAttribDivisor(F,w),k[F]=w)}function _(){const F=r.newAttributes,w=r.enabledAttributes;for(let P=0,T=w.length;P<T;P++)w[P]!==F[P]&&(i.disableVertexAttribArray(P),w[P]=0)}function S(F,w,P,T,k,z,L){L===!0?i.vertexAttribIPointer(F,w,P,k,z):i.vertexAttribPointer(F,w,P,T,k,z)}function C(F,w,P,T){g();const k=T.attributes,z=P.getAttributes(),L=w.defaultAttributeValues;for(const J in z){const X=z[J];if(X.location>=0){let W=k[J];if(W===void 0&&(J==="instanceMatrix"&&F.instanceMatrix&&(W=F.instanceMatrix),J==="instanceColor"&&F.instanceColor&&(W=F.instanceColor)),W!==void 0){const V=W.normalized,ae=W.itemSize,ue=e.get(W);if(ue===void 0)continue;const H=ue.buffer,re=ue.type,ce=ue.bytesPerElement,Ce=re===i.INT||re===i.UNSIGNED_INT||W.gpuType===d0;if(W.isInterleavedBufferAttribute){const he=W.data,we=he.isInterleavedBuffer===!0?he.stride:he.itemSize,_t=W.offset;if(he.isInstancedInterleavedBuffer||he.isInstancedBufferAttribute){for(let Ue=0;Ue<X.locationSize;Ue++)m(X.location+Ue,he.meshPerAttribute);F.isInstancedMesh!==!0&&T._maxInstanceCount===void 0&&(T._maxInstanceCount=he.meshPerAttribute*he.count)}else for(let Ue=0;Ue<X.locationSize;Ue++)h(X.location+Ue);i.bindBuffer(i.ARRAY_BUFFER,H);for(let Ue=0;Ue<X.locationSize;Ue++)S(X.location+Ue,ae/X.locationSize,re,V,we*ce,(_t+ae/X.locationSize*Ue)*ce,Ce)}else{if(W.isInstancedBufferAttribute){for(let he=0;he<X.locationSize;he++)m(X.location+he,W.meshPerAttribute);F.isInstancedMesh!==!0&&T._maxInstanceCount===void 0&&(T._maxInstanceCount=W.meshPerAttribute*W.count)}else for(let he=0;he<X.locationSize;he++)h(X.location+he);i.bindBuffer(i.ARRAY_BUFFER,H);for(let he=0;he<X.locationSize;he++)S(X.location+he,ae/X.locationSize,re,V,ae*ce,ae/X.locationSize*he*ce,Ce)}}else if(L!==void 0){const V=L[J];if(V!==void 0)switch(V.length){case 2:i.vertexAttrib2fv(X.location,V);break;case 3:i.vertexAttrib3fv(X.location,V);break;case 4:i.vertexAttrib4fv(X.location,V);break;default:i.vertexAttrib1fv(X.location,V)}}}}_()}function D(){B();for(const F in n){const w=n[F];for(const P in w){const T=w[P];for(const k in T){const z=T[k];for(const L in z)d(z[L].object),delete z[L];delete T[k]}}delete n[F]}}function v(F){if(n[F.id]===void 0)return;const w=n[F.id];for(const P in w){const T=w[P];for(const k in T){const z=T[k];for(const L in z)d(z[L].object),delete z[L];delete T[k]}}delete n[F.id]}function p(F){for(const w in n){const P=n[w];for(const T in P){const k=P[T];if(k[F.id]===void 0)continue;const z=k[F.id];for(const L in z)d(z[L].object),delete z[L];delete k[F.id]}}}function A(F){for(const w in n){const P=n[w],T=F.isInstancedMesh===!0?F.id:0,k=P[T];if(k!==void 0){for(const z in k){const L=k[z];for(const J in L)d(L[J].object),delete L[J];delete k[z]}delete P[T],Object.keys(P).length===0&&delete n[w]}}}function B(){y(),a=!0,r!==s&&(r=s,c(r.object))}function y(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:o,reset:B,resetDefaultState:y,dispose:D,releaseStatesOfGeometry:v,releaseStatesOfObject:A,releaseStatesOfProgram:p,initAttributes:g,enableAttribute:h,disableUnusedAttributes:_}}function Ap(i,e,t){let n;function s(x){n=x}function r(x,c){i.drawArrays(n,x,c),t.update(c,n,1)}function a(x,c,d){d!==0&&(i.drawArraysInstanced(n,x,c,d),t.update(c,n,d))}function o(x,c,d){if(d===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,x,0,c,0,d);let l=0;for(let f=0;f<d;f++)l+=c[f];t.update(l,n,1)}this.setMode=s,this.render=r,this.renderInstances=a,this.renderMultiDraw=o}function Cp(i,e,t,n){let s;function r(){if(s!==void 0)return s;if(e.has("EXT_texture_filter_anisotropic")===!0){const p=e.get("EXT_texture_filter_anisotropic");s=i.getParameter(p.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function a(p){return!(p!==Ln&&n.convert(p)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT))}function o(p){const A=p===On&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(p!==xn&&p!==Pn&&!A&&n.convert(p)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE))}function x(p){if(p==="highp"){if(i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.HIGH_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.HIGH_FLOAT).precision>0)return"highp";p="mediump"}return p==="mediump"&&i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.MEDIUM_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=t.precision!==void 0?t.precision:"highp";const d=x(c);d!==c&&(Ve("WebGLRenderer:",c,"not supported, using",d,"instead."),c=d);const u=t.reversedDepthBuffer===!0&&e.has("EXT_clip_control"),l=t.logarithmicDepthBuffer===!0&&u===!1;t.reversedDepthBuffer===!0&&u===!1&&Ve("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."),t.logarithmicDepthBuffer===!0&&u===!0&&Ve("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");const f=i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS),E=i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS),g=i.getParameter(i.MAX_TEXTURE_SIZE),h=i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE),m=i.getParameter(i.MAX_VERTEX_ATTRIBS),_=i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS),S=i.getParameter(i.MAX_VARYING_VECTORS),C=i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS),D=i.getParameter(i.MAX_SAMPLES),v=i.getParameter(i.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:x,textureFormatReadable:a,textureTypeReadable:o,precision:c,logarithmicDepthBuffer:l,reversedDepthBuffer:u,maxTextures:f,maxVertexTextures:E,maxTextureSize:g,maxCubemapSize:h,maxAttributes:m,maxVertexUniforms:_,maxVaryings:S,maxFragmentUniforms:C,maxSamples:D,samples:v}}function _p(i){const e=this;let t=null,n=0,s=!1,r=!1;const a=new mi,o=new $e,x={value:null,needsUpdate:!1};this.uniform=x,this.numPlanes=0,this.numIntersection=0,this.init=function(u,l){const f=u.length!==0||l||n!==0||s;return s=l,n=u.length,f},this.beginShadows=function(){r=!0,d(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(u,l){t=d(u,l,0)},this.setState=function(u,l,f){const E=u.clippingPlanes,g=u.clipIntersection,h=u.clipShadows,m=i.get(u);if(!s||E===null||E.length===0||r&&!h)r?d(null):c();else{const _=r?0:n,S=_*4;let C=m.clippingState||null;x.value=C,C=d(E,l,S,f);for(let D=0;D!==S;++D)C[D]=t[D];m.clippingState=C,this.numIntersection=g?this.numPlanes:0,this.numPlanes+=_}};function c(){x.value!==t&&(x.value=t,x.needsUpdate=n>0),e.numPlanes=n,e.numIntersection=0}function d(u,l,f,E){const g=u!==null?u.length:0;let h=null;if(g!==0){if(h=x.value,E!==!0||h===null){const m=f+g*4,_=l.matrixWorldInverse;o.getNormalMatrix(_),(h===null||h.length<m)&&(h=new Float32Array(m));for(let S=0,C=f;S!==g;++S,C+=4)a.copy(u[S]).applyMatrix4(_,o),a.normal.toArray(h,C),h[C+3]=a.constant}x.value=h,x.needsUpdate=!0}return e.numPlanes=g,e.numIntersection=0,h}}class y0 extends Nn{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;const n={width:e,height:e,depth:1},s=[n,n,n,n,n,n];this.texture=new Yc(s),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;const n={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},s=new ii(5,5,5),r=new zi({name:"CubemapFromEquirect",uniforms:_s(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:en,blending:ls});r.uniforms.tEquirect.value=t;const a=new We(s,r),o=t.minFilter;return t.minFilter===Ai&&(t.minFilter=sn),new Yo(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,s=!0){const r=e.getRenderTarget();for(let a=0;a<6;a++)e.setRenderTarget(this,a),e.clear(t,n,s);e.setRenderTarget(r)}}const Tx=256,vp=3,Bp=20,rl=256,al=16,Dp=3,yp=new G,Mp=new Ke;class na{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new Yo(1,10,null),this._boxMesh=new We(new ii(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,s=100,r={}){const{size:a=256,position:o=yp}=r,x=this._renderer;this._setSize(a);const c=this._allocateTarget(),d=this._getSourceTarget(!0);t>0&&(d.texture.mipmapsAutoUpdate=!1);const u=x.autoClear,l=x.autoClearColor,f=x.autoClearDepth,E=x.autoClearStencil,g=e.background;x.autoClear=!0,x.autoClearColor=!0,x.autoClearDepth=!0,x.autoClearStencil=!0,g===null&&(e.background=x.getClearColor(Mp));const h=new Yo(n,s,d);return h.position.copy(o),h.update(x,e),x.autoClear=u,x.autoClearColor=l,x.autoClearDepth=f,x.autoClearStencil=E,e.background=g,t>0&&(d.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Lx(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Px(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(Tx,Yd(e))}_fromTexture(e,t){e.mapping===Es||e.mapping===js?this._setSize(e.image.length===0?Tx:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);const n=t||this._allocateTarget();return this._textureToCubemap(e),this._applyPMREM(n),n}_allocateTarget(){const e=this._cubeSize,t=Rx(e,!1,!1),n=Math.log2(e)-vp;for(let s=0;s<=n;s++)t.texture.mipmaps.push({width:e>>s,height:e>>s});return t.texture.name="PMREM",t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){const t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=Rx(t,!0,e)),this._sourceTarget}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(e,t,n){const s=this._boxMesh,r=this._cubeCamera;s.material=n,r.renderTarget=e,r.activeMipmapLevel=t;const a=e.width>>t;e.viewport.set(0,0,a,a),r.update(this._renderer,s),e.viewport.set(0,0,e.width,e.height)}_textureToCubemap(e){let t;e.mapping===Es||e.mapping===js?(this._cubemapMaterial===null&&(this._cubemapMaterial=Lx()),t=this._cubemapMaterial,t.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=Px()),t=this._equirectMaterial),t.uniforms.envMap.value=e,this._renderCube(this._getSourceTarget(),0,t)}_applyPMREM(e){this._ggxMaterial===null&&(this._ggxMaterial=Fp(),this._integrationMaterial=bp());const t=this._cubeSize,n=e.texture.mipmaps.length-1,s=this._ggxMaterial.uniforms;s.envMap.value=this._sourceTarget.texture;const r=this._integrationMaterial.uniforms;r.envMap.value=this._sourceTarget.texture,r.sourceLod.value=Math.log2(t/al);for(let a=0;a<=n;a++){const o=na.lodToRoughness(a,n);if(a>n-Dp)r.roughness.value=o,this._renderCube(e,a,this._integrationMaterial);else{const x=o>0?Math.log2(t)+.5*Math.log2(6/(rl*Math.pow(o,4)))+.5:0;s.roughness.value=o,s.lodBias.value=x,this._renderCube(e,a,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=Sp());const n=this._blurMaterial,s=n.uniforms,r=this._sourceTarget;s.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,s.envMap.value=r.texture,this._renderCube(e,0,n),s.envMap.value=e.texture,this._renderCube(r,0,n)}}function Rx(i,e,t){return new y0(i,{minFilter:Ai,generateMipmaps:e,type:On,colorSpace:Zr,depthBuffer:t})}function lr(i,e,t){return new zi({name:i,uniforms:e,vertexShader:et.cube_vert,fragmentShader:t,side:en,blending:ls,depthTest:!1,depthWrite:!1})}function Fp(){return lr("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${rl}u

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
	`)}function bp(){return lr("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:al}},`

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
	`)}function Sp(){return lr("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${Bp}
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
	`)}function Px(){return lr("PMREMEquirectangularToCubemap",{envMap:{value:null}},`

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
	`)}function Lx(){return lr("PMREMCubemapToCubemap",{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function wp(i){let e=new WeakMap,t=new WeakMap,n=null;function s(l,f=!1){return l==null?null:f?a(l):r(l)}function r(l){if(l&&l.isTexture){const f=l.mapping;if(f===va||f===Ba)if(e.has(l)){const E=e.get(l).texture;return o(E,l.mapping)}else{const E=l.image;if(E&&E.height>0){const g=new y0(E.height);return g.fromEquirectangularTexture(i,l),e.set(l,g),l.addEventListener("dispose",c),o(g.texture,l.mapping)}else return null}}return l}function a(l){if(l&&l.isTexture&&l.isPMREMTexture!==!0){const f=l.mapping,E=f===va||f===Ba,g=f===Es||f===js;if(E||g){let h=t.get(l);const m=h!==void 0?h.texture.pmremVersion:0;if(l.isRenderTargetTexture&&l.pmremVersion!==m)return n===null&&(n=new na(i)),h=E?n.fromEquirectangular(l,h):n.fromCubemap(l,h),h.texture.pmremVersion=l.pmremVersion,t.set(l,h),h.texture;if(h!==void 0)return h.texture;{const _=l.image;return E&&_&&_.height>0||g&&_&&x(_)?(n===null&&(n=new na(i)),h=E?n.fromEquirectangular(l):n.fromCubemap(l),h.texture.pmremVersion=l.pmremVersion,t.set(l,h),l.addEventListener("dispose",d),h.texture):null}}}return l}function o(l,f){return f===va?l.mapping=Es:f===Ba&&(l.mapping=js),l}function x(l){let f=0;const E=6;for(let g=0;g<E;g++)l[g]!==void 0&&f++;return f===E}function c(l){const f=l.target;f.removeEventListener("dispose",c);const E=e.get(f);E!==void 0&&(e.delete(f),E.dispose())}function d(l){const f=l.target;f.removeEventListener("dispose",d);const E=t.get(f);E!==void 0&&(t.delete(f),E.dispose())}function u(){e=new WeakMap,t=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:s,dispose:u}}function Tp(i){const e={};function t(n){if(e[n]!==void 0)return e[n];const s=i.getExtension(n);return e[n]=s,s}return{has:function(n){return t(n)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(n){const s=t(n);return s===null&&ds("WebGLRenderer: "+n+" extension not supported."),s}}}function Rp(i,e,t,n){const s={},r=new WeakMap,a=new FinalizationRegistry(E=>delete s[E]);function o(E){x(E.target)}function x(E){E.index!==null&&e.remove(E.index);for(const h in E.attributes)e.remove(E.attributes[h]);E.removeEventListener("dispose",o),delete s[E.id],a.unregister(E);const g=r.get(E);g&&(e.remove(g),r.delete(E)),n.releaseStatesOfGeometry(E),E.isInstancedBufferGeometry===!0&&delete E._maxInstanceCount,t.memory.geometries--}function c(E,g){return s[g.id]!==void 0||(g.addEventListener("dispose",o),s[g.id]=new WeakRef(g),a.register(g,g.id,g),t.memory.geometries++),g}function d(E){const g=E.attributes;for(const h in g)e.update(g[h],i.ARRAY_BUFFER)}function u(E){const g=E.index,h=E.attributes.position;let m=0;if(h===void 0)return;const _=g!==null?g.array.length:h.array.length/3-1,S=h.count>=65535?$c:Wc,C=new S(Math.ceil(_/3)*6,1),D=C.array;if(g!==null){const p=g.array;m=g.version;for(let A=0,B=0;A<_;A+=3){const y=p[A+0],F=p[A+1],w=p[A+2];D[B++]=y,D[B++]=F,D[B++]=F,D[B++]=w,D[B++]=w,D[B++]=y}}else{m=h.version;for(let p=0,A=0;p<_;p+=3){const B=p+0,y=p+1,F=p+2;D[A++]=B,D[A++]=y,D[A++]=y,D[A++]=F,D[A++]=F,D[A++]=B}}C.version=m;const v=r.get(E);v&&e.remove(v),r.set(E,C)}function l(E){const g=r.get(E);if(g){const h=E.index;h!==null&&g.version<h.version&&u(E)}else u(E);return r.get(E)}function f(){for(const E in s){const g=s[E].deref();g!==void 0&&x(g)}}return{get:c,update:d,getWireframeAttribute:l,dispose:f}}function Pp(i,e,t){let n;function s(u){n=u}let r,a;function o(u){r=u.type,a=u.bytesPerElement}function x(u,l){i.drawElements(n,l,r,u*a),t.update(l,n,1)}function c(u,l,f){f!==0&&(i.drawElementsInstanced(n,l,r,u*a,f),t.update(l,n,f))}function d(u,l,f){if(f===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,l,0,r,u,0,f);let g=0;for(let h=0;h<f;h++)g+=l[h];t.update(g,n,1)}this.setMode=s,this.setIndex=o,this.render=x,this.renderInstances=c,this.renderMultiDraw=d}function Lp(i){const e={geometries:0,textures:0},t={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,a,o){switch(t.calls++,a){case i.TRIANGLES:t.triangles+=o*(r/3);break;case i.LINES:t.lines+=o*(r/2);break;case i.LINE_STRIP:t.lines+=o*(r-1);break;case i.LINE_LOOP:t.lines+=o*r;break;case i.POINTS:t.points+=o*r;break;default:dt("WebGLInfo: Unknown draw mode:",a);break}}function s(){t.calls=0,t.triangles=0,t.points=0,t.lines=0}return{memory:e,render:t,programs:null,autoReset:!0,reset:s,update:n}}function kp(i,e,t){const n=new WeakMap,s=new Dt;function r(a,o,x){const c=a.morphTargetInfluences,d=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=d!==void 0?d.length:0;let l=n.get(o);if(l===void 0||l.count!==u){let y=function(){A.dispose(),n.delete(o),o.removeEventListener("dispose",y)};var f=y;l!==void 0&&l.texture.dispose();const E=o.morphAttributes.position!==void 0,g=o.morphAttributes.normal!==void 0,h=o.morphAttributes.color!==void 0,m=o.morphAttributes.position||[],_=o.morphAttributes.normal||[],S=o.morphAttributes.color||[];let C=0;E===!0&&(C=1),g===!0&&(C=2),h===!0&&(C=3);let D=o.attributes.position.count*C,v=1;D>e.maxTextureSize&&(v=Math.ceil(D/e.maxTextureSize),D=e.maxTextureSize);const p=new Float32Array(D*v*4*u),A=new Hc(p,D,v,u);A.type=Pn,A.needsUpdate=!0;const B=C*4;for(let F=0;F<u;F++){const w=m[F],P=_[F],T=S[F],k=D*v*4*F;for(let z=0;z<w.count;z++){const L=z*B;E===!0&&(s.fromBufferAttribute(w,z),p[k+L+0]=s.x,p[k+L+1]=s.y,p[k+L+2]=s.z,p[k+L+3]=0),g===!0&&(s.fromBufferAttribute(P,z),p[k+L+4]=s.x,p[k+L+5]=s.y,p[k+L+6]=s.z,p[k+L+7]=0),h===!0&&(s.fromBufferAttribute(T,z),p[k+L+8]=s.x,p[k+L+9]=s.y,p[k+L+10]=s.z,p[k+L+11]=T.itemSize===4?s.w:1)}}l={count:u,texture:A,size:new Je(D,v)},n.set(o,l),o.addEventListener("dispose",y)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)x.getUniforms().setValue(i,"morphTexture",a.morphTexture,t);else{let E=0;for(let h=0;h<c.length;h++)E+=c[h];const g=o.morphTargetsRelative?1:1-E;x.getUniforms().setValue(i,"morphTargetBaseInfluence",g),x.getUniforms().setValue(i,"morphTargetInfluences",c)}x.getUniforms().setValue(i,"morphTargetsTexture",l.texture,t),x.getUniforms().setValue(i,"morphTargetsTextureSize",l.size)}return{update:r}}function Ip(i,e,t,n,s){let r=new WeakMap;function a(c){const d=s.render.frame,u=c.geometry,l=e.get(c,u);if(r.get(l)!==d&&(e.update(l),r.set(l,d)),c.isInstancedMesh&&(c.hasEventListener("dispose",x)===!1&&c.addEventListener("dispose",x),r.get(c)!==d&&(t.update(c.instanceMatrix,i.ARRAY_BUFFER),c.instanceColor!==null&&t.update(c.instanceColor,i.ARRAY_BUFFER),r.set(c,d))),c.isSkinnedMesh){const f=c.skeleton;r.get(f)!==d&&(f.update(),r.set(f,d))}return l}function o(){r=new WeakMap}function x(c){const d=c.target;d.removeEventListener("dispose",x),n.releaseStatesOfObject(d),t.remove(d.instanceMatrix),d.instanceColor!==null&&t.remove(d.instanceColor)}return{update:a,dispose:o}}const Np={[Bc]:"LINEAR_TONE_MAPPING",[Dc]:"REINHARD_TONE_MAPPING",[yc]:"CINEON_TONE_MAPPING",[l0]:"ACES_FILMIC_TONE_MAPPING",[Fc]:"AGX_TONE_MAPPING",[bc]:"NEUTRAL_TONE_MAPPING",[Mc]:"CUSTOM_TONE_MAPPING"};function Up(i,e,t,n,s,r){const a=new Nn(e,t,{type:i,depthBuffer:s,stencilBuffer:r,samples:n?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1});let o=null,x=null,c=null;const d=new tn;d.setAttribute("position",new gt([-1,3,0,-1,-1,0,3,-1,0],3)),d.setAttribute("uv",new gt([0,2,0,0,2,0],2));const u=new Du({uniforms:{tDiffuse:{value:null}},vertexShader:`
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
			}`,depthTest:!1,depthWrite:!1}),l=new We(d,u),f=new tl(-1,1,1,-1,0,1);let E=null,g=null,h=!1,m,_=null,S=[],C=!1;this.setSize=function(D,v){a.setSize(D,v),o!==null&&o.setSize(D,v),x!==null&&x.setSize(D,v);for(let p=0;p<S.length;p++){const A=S[p];A.setSize&&A.setSize(D,v)}},this.setEffects=function(D){S=D,C=S.length>0&&S[0].isRenderPass===!0;const v=a.width,p=a.height;S.length>0&&o===null&&(o=new Nn(v,p,{type:On,depthBuffer:!1,stencilBuffer:!1}),x=new Nn(v,p,{type:On,depthBuffer:!1,stencilBuffer:!1}));const A=s===!0&&S.some(B=>B.needsDepthTexture===!0);A!==(a.depthTexture!==null)&&(A===!0&&c===null&&(c=new As(v,p),r===!0&&(c.format=Ci,c.type=gs)),a.dispose(),a.depthTexture=A?c:null,a.resolveDepthBuffer=A,a.storeMultisampledDepthBuffer=A);for(let B=0;B<S.length;B++){const y=S[B];y.setSize&&y.setSize(v,p),A&&y.needsDepthTexture===!0&&y.setDepthTexture&&y.setDepthTexture(c)}},this.begin=function(D,v){if(h||D.toneMapping===ei&&S.length===0)return!1;if(_=v,v!==null){const p=v.width,A=v.height;(a.width!==p||a.height!==A)&&this.setSize(p,A)}return C===!1&&D.setRenderTarget(a),m=D.toneMapping,D.toneMapping=ei,!0},this.hasRenderPass=function(){return C},this.end=function(D,v){D.toneMapping=m,h=!0;let p=a,A=o;for(let B=0;B<S.length;B++){const y=S[B];y.enabled!==!1&&(y.render(D,A,p,v),y.needsSwap!==!1&&(p=A,A=A===o?x:o))}if(E!==D.outputColorSpace||g!==D.toneMapping){E=D.outputColorSpace,g=D.toneMapping,u.defines={},at.getTransfer(E)===ft&&(u.defines.SRGB_TRANSFER="");const B=Np[g];B&&(u.defines[B]=""),u.needsUpdate=!0}u.uniforms.tDiffuse.value=p.texture,D.setRenderTarget(_),D.render(l,f),_=null,h=!1},this.isCompositing=function(){return h},this.dispose=function(){a.dispose(),o!==null&&o.dispose(),x!==null&&x.dispose(),d.dispose(),u.dispose()}}const ol=new Kt,xl=new As(1,1),cl=new Kc(1),ll=new Hc,dl=new nu,ul=new Yc,kx=[],Ix=[],Nx=new Float32Array(16),Ux=new Float32Array(9),Ox=new Float32Array(4);function Ms(i,e,t){const n=i[0];if(n<=0||n>0)return i;const s=e*t;let r=kx[s];if(r===void 0&&(r=new Float32Array(s),kx[s]=r),e!==0){n.toArray(r,0);for(let a=1,o=0;a!==e;++a)o+=t,i[a].toArray(r,o)}return r}function kt(i,e){if(i.length!==e.length)return!1;for(let t=0,n=i.length;t<n;t++)if(i[t]!==e[t])return!1;return!0}function It(i,e){for(let t=0,n=e.length;t<n;t++)i[t]=e[t]}function Ea(i,e){let t=Ix[e];t===void 0&&(t=new Int32Array(e),Ix[e]=t);for(let n=0;n!==e;++n)t[n]=i.allocateTextureUnit();return t}function Op(i,e){const t=this.cache;t[0]!==e&&(i.uniform1f(this.addr,e),t[0]=e)}function zp(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(kt(t,e))return;i.uniform2fv(this.addr,e),It(t,e)}}function Hp(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)(t[0]!==e.r||t[1]!==e.g||t[2]!==e.b)&&(i.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if(kt(t,e))return;i.uniform3fv(this.addr,e),It(t,e)}}function Gp(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(kt(t,e))return;i.uniform4fv(this.addr,e),It(t,e)}}function Vp(i,e){const t=this.cache,n=e.elements;if(n===void 0){if(kt(t,e))return;i.uniformMatrix2fv(this.addr,!1,e),It(t,e)}else{if(kt(t,n))return;Ox.set(n),i.uniformMatrix2fv(this.addr,!1,Ox),It(t,n)}}function Wp(i,e){const t=this.cache,n=e.elements;if(n===void 0){if(kt(t,e))return;i.uniformMatrix3fv(this.addr,!1,e),It(t,e)}else{if(kt(t,n))return;Ux.set(n),i.uniformMatrix3fv(this.addr,!1,Ux),It(t,n)}}function $p(i,e){const t=this.cache,n=e.elements;if(n===void 0){if(kt(t,e))return;i.uniformMatrix4fv(this.addr,!1,e),It(t,e)}else{if(kt(t,n))return;Nx.set(n),i.uniformMatrix4fv(this.addr,!1,Nx),It(t,n)}}function Xp(i,e){const t=this.cache;t[0]!==e&&(i.uniform1i(this.addr,e),t[0]=e)}function qp(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(kt(t,e))return;i.uniform2iv(this.addr,e),It(t,e)}}function Yp(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(kt(t,e))return;i.uniform3iv(this.addr,e),It(t,e)}}function Kp(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(kt(t,e))return;i.uniform4iv(this.addr,e),It(t,e)}}function Jp(i,e){const t=this.cache;t[0]!==e&&(i.uniform1ui(this.addr,e),t[0]=e)}function Zp(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(kt(t,e))return;i.uniform2uiv(this.addr,e),It(t,e)}}function Qp(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(kt(t,e))return;i.uniform3uiv(this.addr,e),It(t,e)}}function jp(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(kt(t,e))return;i.uniform4uiv(this.addr,e),It(t,e)}}function ga(i){return i.version===0&&(i.compareFunction=Oc,i.needsUpdate=!0),i}function em(i,e,t){const n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_2D_SHADOW?r=ga(xl):r=ol,t.setTexture2D(e||r,s)}function tm(i,e,t){const n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),t.setTexture3D(e||dl,s)}function nm(i,e,t){const n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_CUBE_SHADOW?r=ga(cl):r=ul,t.setTextureCube(e||r,s)}function im(i,e,t){const n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),t.setTexture2DArray(e||ll,s)}function sm(i){switch(i){case 5126:return Op;case 35664:return zp;case 35665:return Hp;case 35666:return Gp;case 35674:return Vp;case 35675:return Wp;case 35676:return $p;case 5124:case 35670:return Xp;case 35667:case 35671:return qp;case 35668:case 35672:return Yp;case 35669:case 35673:return Kp;case 5125:return Jp;case 36294:return Zp;case 36295:return Qp;case 36296:return jp;case 35678:case 36198:case 36298:case 36306:case 35682:return em;case 35679:case 36299:case 36307:return tm;case 35680:case 36300:case 36308:case 36293:return nm;case 36289:case 36303:case 36311:case 36292:return im}}function rm(i,e){i.uniform1fv(this.addr,e)}function am(i,e){const t=Ms(e,this.size,2);i.uniform2fv(this.addr,t)}function om(i,e){const t=Ms(e,this.size,3);i.uniform3fv(this.addr,t)}function xm(i,e){const t=Ms(e,this.size,4);i.uniform4fv(this.addr,t)}function cm(i,e){const t=Ms(e,this.size,4);i.uniformMatrix2fv(this.addr,!1,t)}function lm(i,e){const t=Ms(e,this.size,9);i.uniformMatrix3fv(this.addr,!1,t)}function dm(i,e){const t=Ms(e,this.size,16);i.uniformMatrix4fv(this.addr,!1,t)}function um(i,e){i.uniform1iv(this.addr,e)}function hm(i,e){i.uniform2iv(this.addr,e)}function fm(i,e){i.uniform3iv(this.addr,e)}function pm(i,e){i.uniform4iv(this.addr,e)}function mm(i,e){i.uniform1uiv(this.addr,e)}function Em(i,e){i.uniform2uiv(this.addr,e)}function gm(i,e){i.uniform3uiv(this.addr,e)}function Am(i,e){i.uniform4uiv(this.addr,e)}function Cm(i,e,t){const n=this.cache,s=e.length,r=Ea(t,s);kt(n,r)||(i.uniform1iv(this.addr,r),It(n,r));let a;this.type===i.SAMPLER_2D_SHADOW?a=ga(xl):a=ol;for(let o=0;o!==s;++o)t.setTexture2D(e[o]||a,r[o])}function _m(i,e,t){const n=this.cache,s=e.length,r=Ea(t,s);kt(n,r)||(i.uniform1iv(this.addr,r),It(n,r));for(let a=0;a!==s;++a)t.setTexture3D(e[a]||dl,r[a])}function vm(i,e,t){const n=this.cache,s=e.length,r=Ea(t,s);kt(n,r)||(i.uniform1iv(this.addr,r),It(n,r));let a;this.type===i.SAMPLER_CUBE_SHADOW?a=ga(cl):a=ul;for(let o=0;o!==s;++o)t.setTextureCube(e[o]||a,r[o])}function Bm(i,e,t){const n=this.cache,s=e.length,r=Ea(t,s);kt(n,r)||(i.uniform1iv(this.addr,r),It(n,r));for(let a=0;a!==s;++a)t.setTexture2DArray(e[a]||ll,r[a])}function Dm(i){switch(i){case 5126:return rm;case 35664:return am;case 35665:return om;case 35666:return xm;case 35674:return cm;case 35675:return lm;case 35676:return dm;case 5124:case 35670:return um;case 35667:case 35671:return hm;case 35668:case 35672:return fm;case 35669:case 35673:return pm;case 5125:return mm;case 36294:return Em;case 36295:return gm;case 36296:return Am;case 35678:case 36198:case 36298:case 36306:case 35682:return Cm;case 35679:case 36299:case 36307:return _m;case 35680:case 36300:case 36308:case 36293:return vm;case 36289:case 36303:case 36311:case 36292:return Bm}}class ym{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=sm(t.type)}}class Mm{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=Dm(t.type)}}class Fm{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){const s=this.seq;for(let r=0,a=s.length;r!==a;++r){const o=s[r];o.setValue(e,t[o.id],n)}}}const Ka=/(\w+)(\])?(\[|\.)?/g;function zx(i,e){i.seq.push(e),i.map[e.id]=e}function bm(i,e,t){const n=i.name,s=n.length;for(Ka.lastIndex=0;;){const r=Ka.exec(n),a=Ka.lastIndex;let o=r[1];const x=r[2]==="]",c=r[3];if(x&&(o=o|0),c===void 0||c==="["&&a+2===s){zx(t,c===void 0?new ym(o,i,e):new Mm(o,i,e));break}else{let u=t.map[o];u===void 0&&(u=new Fm(o),zx(t,u)),t=u}}}class Vr{constructor(e,t){this.seq=[],this.map={};const n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let a=0;a<n;++a){const o=e.getActiveUniform(t,a),x=e.getUniformLocation(t,o.name);bm(o,x,this)}const s=[],r=[];for(const a of this.seq)a.type===e.SAMPLER_2D_SHADOW||a.type===e.SAMPLER_CUBE_SHADOW||a.type===e.SAMPLER_2D_ARRAY_SHADOW?s.push(a):r.push(a);s.length>0&&(this.seq=s.concat(r))}setValue(e,t,n,s){const r=this.map[t];r!==void 0&&r.setValue(e,n,s)}setOptional(e,t,n){const s=t[n];s!==void 0&&this.setValue(e,n,s)}static upload(e,t,n,s){for(let r=0,a=t.length;r!==a;++r){const o=t[r],x=n[o.id];x.needsUpdate!==!1&&o.setValue(e,x.value,s)}}static seqWithValue(e,t){const n=[];for(let s=0,r=e.length;s!==r;++s){const a=e[s];a.id in t&&n.push(a)}return n}}function Hx(i,e,t){const n=i.createShader(e);return i.shaderSource(n,t),i.compileShader(n),n}const Sm=37297;let wm=0;function Tm(i,e){const t=i.split(`
`),n=[],s=Math.max(e-6,0),r=Math.min(e+6,t.length);for(let a=s;a<r;a++){const o=a+1;n.push(`${o===e?">":" "} ${o}: ${t[a]}`)}return n.join(`
`)}const Gx=new $e;function Rm(i){at._getMatrix(Gx,at.workingColorSpace,i);const e=`mat3( ${Gx.elements.map(t=>t.toFixed(4))} )`;switch(at.getTransfer(i)){case Qr:return[e,"LinearTransferOETF"];case ft:return[e,"sRGBTransferOETF"];default:return Ve("WebGLProgram: Unsupported color space: ",i),[e,"LinearTransferOETF"]}}function Vx(i,e,t){const n=i.getShaderParameter(e,i.COMPILE_STATUS),r=(i.getShaderInfoLog(e)||"").trim();if(n&&r==="")return"";const a=/ERROR: 0:(\d+)/.exec(r);if(a){const o=parseInt(a[1]);return t.toUpperCase()+`

`+r+`

`+Tm(i.getShaderSource(e),o)}else return r}function Pm(i,e){const t=Rm(e);return[`vec4 ${i}( vec4 value ) {`,`	return ${t[1]}( vec4( ${t[0]} * value.rgb, value.a ) );`,"}"].join(`
`)}const Lm={[Bc]:"Linear",[Dc]:"Reinhard",[yc]:"Cineon",[l0]:"ACESFilmic",[Fc]:"AgX",[bc]:"Neutral",[Mc]:"Custom"};function km(i,e){const t=Lm[e];return t===void 0?(Ve("WebGLProgram: Unsupported toneMapping:",e),"vec3 "+i+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+i+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}const Nr=new G;function Im(){at.getLuminanceCoefficients(Nr);const i=Nr.x.toFixed(4),e=Nr.y.toFixed(4),t=Nr.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${i}, ${e}, ${t} );`,"	return dot( weights, rgb );","}"].join(`
`)}function Nm(i){return[i.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",i.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Os).join(`
`)}function Um(i){const e=[];for(const t in i){const n=i[t];n!==!1&&e.push("#define "+t+" "+n)}return e.join(`
`)}function Om(i,e){const t={},n=i.getProgramParameter(e,i.ACTIVE_ATTRIBUTES);for(let s=0;s<n;s++){const r=i.getActiveAttrib(e,s),a=r.name;let o=1;r.type===i.FLOAT_MAT2&&(o=2),r.type===i.FLOAT_MAT3&&(o=3),r.type===i.FLOAT_MAT4&&(o=4),t[a]={type:r.type,location:i.getAttribLocation(e,a),locationSize:o}}return t}function Os(i){return i!==""}function Wx(i,e){const t=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return i.replace(/NUM_SUN_LIGHTS/g,e.numSunLights).replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,e.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,e.numLightProbeGrids)}function $x(i,e){return i.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}const zm=/^[ \t]*#include +<([\w\d./]+)>/gm;function Ko(i){return i.replace(zm,Hm)}function Hm(i,e){const t=et[e];if(t===void 0)throw new Error("THREE.WebGLProgram: Can not resolve #include <"+e+">");return Ko(t)}const Gm=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Xx(i){return i.replace(Gm,Vm)}function Vm(i,e,t,n){let s="";for(let r=parseInt(e);r<parseInt(t);r++)s+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function qx(i){let e=`precision ${i.precision} float;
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
#define LOW_PRECISION`),e}const Wm={[Hs]:"SHADOWMAP_TYPE_PCF",[Us]:"SHADOWMAP_TYPE_VSM"};function $m(i){return Wm[i.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}const Xm={[js]:"ENVMAP_MODE_REFRACTION"};function qm(i){return i.envMap===!1?"ENVMAP_MODE_REFLECTION":Xm[i.envMapMode]||"ENVMAP_MODE_REFLECTION"}const Ym={[vc]:"ENVMAP_BLENDING_MULTIPLY",[Td]:"ENVMAP_BLENDING_MIX",[Rd]:"ENVMAP_BLENDING_ADD"};function Km(i){return i.envMap===!1?"ENVMAP_BLENDING_NONE":Ym[i.combine]||"ENVMAP_BLENDING_NONE"}function Jm(i,e,t,n){const s=i.getContext(),r=t.defines;let a=t.vertexShader,o=t.fragmentShader;const x=$m(t),c=t.envMapPMREM===!0?"ENVMAP_TYPE_PMREM":"ENVMAP_TYPE_CUBE",d=qm(t),u=Km(t),l=Nm(t),f=Um(r),E=s.createProgram();let g,h,m=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(g=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,f].filter(Os).join(`
`),g.length>0&&(g+=`
`),h=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,f].filter(Os).join(`
`),h.length>0&&(h+=`
`)):(g=[qx(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,f,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.batchingColor?"#define USE_BATCHING_COLOR":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.instancingMorph?"#define USE_INSTANCING_MORPH":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+d:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.diffuseRoughnessMapUv?"#define DIFFUSE_ROUGHNESSMAP_UV "+t.diffuseRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexNormals?"#define HAS_NORMAL":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+x:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Os).join(`
`),h=[qx(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,f,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+c:"",t.envMap?"#define "+d:"",t.envMap?"#define "+u:"",t.envMapPMREM?"#define ENVMAP_MAX_LOD "+t.envMapMaxLod+".0":"",t.envMapPMREM?"#define ENVMAP_SIZE "+t.envMapSize+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.diffuseRoughness?"#define USE_DIFFUSE_ROUGHNESS":"",t.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",t.dispersion?"#define USE_DISPERSION":"",t.retroreflection?"#define USE_RETROREFLECTION":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor?"#define USE_COLOR":"",t.vertexAlphas||t.batchingColor?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+x:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==ei?"#define TONE_MAPPING":"",t.toneMapping!==ei?et.tonemapping_pars_fragment:"",t.toneMapping!==ei?km("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",et.colorspace_pars_fragment,Pm("linearToOutputTexel",t.outputColorSpace),Im(),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(Os).join(`
`)),a=Ko(a),a=Wx(a,t),a=$x(a,t),o=Ko(o),o=Wx(o,t),o=$x(o,t),a=Xx(a),o=Xx(o),t.isRawShaderMaterial!==!0&&(m=`#version 300 es
`,g=[l,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+g,h=["#define varying in",t.glslVersion===sx?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===sx?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+h);const _=m+g+a,S=m+h+o,C=Hx(s,s.VERTEX_SHADER,_),D=Hx(s,s.FRAGMENT_SHADER,S);s.attachShader(E,C),s.attachShader(E,D),t.index0AttributeName!==void 0?s.bindAttribLocation(E,0,t.index0AttributeName):t.hasPositionAttribute===!0&&s.bindAttribLocation(E,0,"position"),s.linkProgram(E);function v(y){if(i.debug.checkShaderErrors){const F=s.getProgramInfoLog(E)||"",w=s.getShaderInfoLog(C)||"",P=s.getShaderInfoLog(D)||"",T=F.trim(),k=w.trim(),z=P.trim();let L=!0,J=!0;if(s.getProgramParameter(E,s.LINK_STATUS)===!1)if(L=!1,typeof i.debug.onShaderError=="function")i.debug.onShaderError(s,E,C,D);else{const X=Vx(s,C,"vertex"),W=Vx(s,D,"fragment");dt("WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(E,s.VALIDATE_STATUS)+`

Material Name: `+y.name+`
Material Type: `+y.type+`

Program Info Log: `+T+`
`+X+`
`+W)}else T!==""?Ve("WebGLProgram: Program Info Log:",T):(k===""||z==="")&&(J=!1);J&&(y.diagnostics={runnable:L,programLog:T,vertexShader:{log:k,prefix:g},fragmentShader:{log:z,prefix:h}})}s.deleteShader(C),s.deleteShader(D),p=new Vr(s,E),A=Om(s,E)}let p;this.getUniforms=function(){return p===void 0&&v(this),p};let A;this.getAttributes=function(){return A===void 0&&v(this),A};let B=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return B===!1&&(B=s.getProgramParameter(E,Sm)),B},this.destroy=function(){n.releaseStatesOfProgram(this),s.deleteProgram(E),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=wm++,this.cacheKey=e,this.usedTimes=1,this.program=E,this.vertexShader=C,this.fragmentShader=D,this}let Zm=0;class Qm{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){const s=this._getShaderCacheForMaterial(e);return s.has(t)===!1&&(s.add(t),t.usedTimes++),s.has(n)===!1&&(s.add(n),n.usedTimes++),this}remove(e){const t=this.materialCache.get(e);for(const n of t)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){const t=this.materialCache;let n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){const t=this.shaderCache;let n=t.get(e);return n===void 0&&(n=new jm(e),t.set(e,n)),n}}class jm{constructor(e){this.id=Zm++,this.code=e,this.usedTimes=0}}function eE(i){return i===Oi||i===Kr||i===Jr}function tE(i,e,t,n,s,r){const a=new Gc,o=new Qm,x=new Set,c=[],d=new Map,u=n.logarithmicDepthBuffer,l={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function f(p){return x.add(p),p===0?"uv":`uv${p}`}function E(p,A,B,y,F,w){const P=y.fog,T=F.geometry,k=p.isMeshStandardMaterial||p.isMeshLambertMaterial||p.isMeshPhongMaterial?y.environment:null,z=p.isMeshStandardMaterial||p.isMeshLambertMaterial&&!p.envMap||p.isMeshPhongMaterial&&!p.envMap,L=e.get(p.envMap||k,z),J=l[p.type];let X=n.precision;p.precision!==null&&(X=n.getMaxPrecision(p.precision),X!==p.precision&&Ve("WebGLProgram.getParameters:",p.precision,"not supported, using",X,"instead."));const W=T.morphAttributes.position||T.morphAttributes.normal||T.morphAttributes.color,V=W!==void 0?W.length:0;let ae=0;T.morphAttributes.position!==void 0&&(ae=1),T.morphAttributes.normal!==void 0&&(ae=2),T.morphAttributes.color!==void 0&&(ae=3);let ue,H,re,ce;if(J){const De=Rn[J];ue=De.vertexShader,H=De.fragmentShader}else{ue=p.vertexShader,H=p.fragmentShader;const De=o.getVertexShaderStage(p),ht=o.getFragmentShaderStage(p);o.update(p,De,ht),re=De.id,ce=ht.id}const Ce=i.getRenderTarget(),he=i.state.buffers.depth.getReversed(),we=F.isInstancedMesh===!0,_t=F.isBatchedMesh===!0,Ue=!!p.map,xt=!!p.matcap,nt=!!L,Xe=nt&&L.isPMREMTexture===!0,pt=!!p.aoMap,mt=!!p.lightMap,yt=!!p.bumpMap&&p.wireframe===!1,I=!!p.normalMap,$=!!p.displacementMap,j=!!p.emissiveMap,oe=!!p.metalnessMap,_e=!!p.roughnessMap,Se=p.anisotropy>0,N=p.clearcoat>0,Le=p.diffuseRoughness>0,be=p.dispersion>0,Ge=p.retroreflectivity>0,ie=p.iridescence>0,qe=p.sheen>0,Ne=p.transmission>0,He=Se&&!!p.anisotropyMap,R=N&&!!p.clearcoatMap,M=N&&!!p.clearcoatNormalMap,Y=N&&!!p.clearcoatRoughnessMap,xe=Le&&!!p.diffuseRoughnessMap,se=ie&&!!p.iridescenceMap,fe=ie&&!!p.iridescenceThicknessMap,ve=qe&&!!p.sheenColorMap,ee=qe&&!!p.sheenRoughnessMap,te=!!p.specularMap,Ee=!!p.specularColorMap,U=!!p.specularIntensityMap,ne=Ne&&!!p.transmissionMap,Q=Ne&&!!p.thicknessMap,ge=!!p.gradientMap,de=!!p.alphaMap,pe=p.alphaTest>0,Oe=!!p.alphaHash,je=!!p.extensions;let le=ei;p.toneMapped&&(Ce===null||Ce.isXRRenderTarget===!0)&&(le=i.toneMapping);const ze=Xe?L.isCompressedCubeTexture?L.image[0].mipmaps:L.mipmaps:null,Ze={shaderID:J,shaderType:p.type,shaderName:p.name,vertexShader:ue,fragmentShader:H,defines:p.defines,customVertexShaderID:re,customFragmentShaderID:ce,isRawShaderMaterial:p.isRawShaderMaterial===!0,glslVersion:p.glslVersion,precision:X,batching:_t,batchingColor:_t&&F._colorsTexture!==null,instancing:we,instancingColor:we&&F.instanceColor!==null,instancingMorph:we&&F.morphTexture!==null,outputColorSpace:Ce===null?i.outputColorSpace:Ce.isXRRenderTarget===!0?Ce.texture.colorSpace:at.workingColorSpace,alphaToCoverage:!!p.alphaToCoverage,map:Ue,matcap:xt,envMap:nt,envMapMode:nt&&L.mapping,envMapPMREM:Xe,envMapMaxLod:Xe?ze.length-1:null,envMapSize:Xe?ze[0].width:null,aoMap:pt,lightMap:mt,bumpMap:yt,normalMap:I,displacementMap:$,emissiveMap:j,normalMapObjectSpace:I&&p.normalMapType===kd,normalMapTangentSpace:I&&p.normalMapType===Xo,packedNormalMap:I&&p.normalMapType===Xo&&eE(p.normalMap.format),metalnessMap:oe,roughnessMap:_e,anisotropy:Se,anisotropyMap:He,clearcoat:N,clearcoatMap:R,clearcoatNormalMap:M,clearcoatRoughnessMap:Y,diffuseRoughness:Le,diffuseRoughnessMap:xe,dispersion:be,retroreflection:Ge,iridescence:ie,iridescenceMap:se,iridescenceThicknessMap:fe,sheen:qe,sheenColorMap:ve,sheenRoughnessMap:ee,specularMap:te,specularColorMap:Ee,specularIntensityMap:U,transmission:Ne,transmissionMap:ne,thicknessMap:Q,gradientMap:ge,opaque:p.transparent===!1&&p.blending===Gs&&p.alphaToCoverage===!1,alphaMap:de,alphaTest:pe,alphaHash:Oe,combine:p.combine,mapUv:Ue&&f(p.map.channel),aoMapUv:pt&&f(p.aoMap.channel),lightMapUv:mt&&f(p.lightMap.channel),bumpMapUv:yt&&f(p.bumpMap.channel),normalMapUv:I&&f(p.normalMap.channel),displacementMapUv:$&&f(p.displacementMap.channel),emissiveMapUv:j&&f(p.emissiveMap.channel),metalnessMapUv:oe&&f(p.metalnessMap.channel),roughnessMapUv:_e&&f(p.roughnessMap.channel),anisotropyMapUv:He&&f(p.anisotropyMap.channel),clearcoatMapUv:R&&f(p.clearcoatMap.channel),clearcoatNormalMapUv:M&&f(p.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:Y&&f(p.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:xe&&f(p.diffuseRoughnessMap.channel),iridescenceMapUv:se&&f(p.iridescenceMap.channel),iridescenceThicknessMapUv:fe&&f(p.iridescenceThicknessMap.channel),sheenColorMapUv:ve&&f(p.sheenColorMap.channel),sheenRoughnessMapUv:ee&&f(p.sheenRoughnessMap.channel),specularMapUv:te&&f(p.specularMap.channel),specularColorMapUv:Ee&&f(p.specularColorMap.channel),specularIntensityMapUv:U&&f(p.specularIntensityMap.channel),transmissionMapUv:ne&&f(p.transmissionMap.channel),thicknessMapUv:Q&&f(p.thicknessMap.channel),alphaMapUv:de&&f(p.alphaMap.channel),vertexTangents:!!T.attributes.tangent&&(I||Se),vertexNormals:!!T.attributes.normal,vertexColors:p.vertexColors,vertexAlphas:p.vertexColors===!0&&!!T.attributes.color&&T.attributes.color.itemSize===4,pointsUvs:F.isPoints===!0&&!!T.attributes.uv&&(Ue||de),fog:!!P,useFog:p.fog===!0,fogExp2:!!P&&P.isFogExp2,flatShading:p.wireframe===!1&&(p.flatShading===!0||T.attributes.normal===void 0&&I===!1&&(p.isMeshLambertMaterial||p.isMeshPhongMaterial||p.isMeshStandardMaterial||p.isMeshPhysicalMaterial)),sizeAttenuation:p.sizeAttenuation===!0,logarithmicDepthBuffer:u,reversedDepthBuffer:he,skinning:F.isSkinnedMesh===!0,hasPositionAttribute:T.attributes.position!==void 0,morphTargets:T.morphAttributes.position!==void 0,morphNormals:T.morphAttributes.normal!==void 0,morphColors:T.morphAttributes.color!==void 0,morphTargetsCount:V,morphTextureStride:ae,numSunLights:A.sun.length,numDirLights:A.directional.length,numPointLights:A.point.length,numSpotLights:A.spot.length,numSpotLightMaps:A.spotLightMap.length,numRectAreaLights:A.rectArea.length,numHemiLights:A.hemi.length,numSunLightShadows:A.sunShadowMap.length,numDirLightShadows:A.directionalShadowMap.length,numPointLightShadows:A.pointShadowMap.length,numSpotLightShadows:A.spotShadowMap.length,numSpotLightShadowsWithMaps:A.numSpotLightShadowsWithMaps,numLightProbes:A.numLightProbes,numLightProbeGrids:w.filter(De=>De.texture!==null).length,numClippingPlanes:r.numPlanes,numClipIntersection:r.numIntersection,dithering:p.dithering,shadowMapEnabled:i.shadowMap.enabled&&B.length>0,shadowMapType:i.shadowMap.type,toneMapping:le,decodeVideoTexture:Ue&&p.map.isVideoTexture===!0&&at.getTransfer(p.map.colorSpace)===ft,decodeVideoTextureEmissive:j&&p.emissiveMap.isVideoTexture===!0&&at.getTransfer(p.emissiveMap.colorSpace)===ft,premultipliedAlpha:p.premultipliedAlpha,doubleSided:p.side===pn,flipSided:p.side===en,useDepthPacking:p.depthPacking>=0,depthPacking:p.depthPacking||0,index0AttributeName:p.index0AttributeName,extensionClipCullDistance:je&&p.extensions.clipCullDistance===!0&&t.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(je&&p.extensions.multiDraw===!0||_t)&&t.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:t.has("KHR_parallel_shader_compile"),customProgramCacheKey:p.customProgramCacheKey()};return Ze.vertexUv1s=x.has(1),Ze.vertexUv2s=x.has(2),Ze.vertexUv3s=x.has(3),x.clear(),Ze}function g(p){const A=[];if(p.shaderID?A.push(p.shaderID):(A.push(p.customVertexShaderID),A.push(p.customFragmentShaderID)),p.defines!==void 0)for(const B in p.defines)A.push(B),A.push(p.defines[B]);return p.isRawShaderMaterial===!1&&(h(A,p),m(A,p),A.push(i.outputColorSpace)),A.push(p.customProgramCacheKey),A.join()}function h(p,A){p.push(A.precision),p.push(A.outputColorSpace),p.push(A.envMapMode),p.push(A.envMapPMREM),p.push(A.envMapMaxLod),p.push(A.envMapSize),p.push(A.mapUv),p.push(A.alphaMapUv),p.push(A.lightMapUv),p.push(A.aoMapUv),p.push(A.bumpMapUv),p.push(A.normalMapUv),p.push(A.displacementMapUv),p.push(A.emissiveMapUv),p.push(A.metalnessMapUv),p.push(A.roughnessMapUv),p.push(A.anisotropyMapUv),p.push(A.clearcoatMapUv),p.push(A.clearcoatNormalMapUv),p.push(A.clearcoatRoughnessMapUv),p.push(A.diffuseRoughnessMapUv),p.push(A.iridescenceMapUv),p.push(A.iridescenceThicknessMapUv),p.push(A.sheenColorMapUv),p.push(A.sheenRoughnessMapUv),p.push(A.specularMapUv),p.push(A.specularColorMapUv),p.push(A.specularIntensityMapUv),p.push(A.transmissionMapUv),p.push(A.thicknessMapUv),p.push(A.combine),p.push(A.fogExp2),p.push(A.sizeAttenuation),p.push(A.morphTargetsCount),p.push(A.numSunLights),p.push(A.numDirLights),p.push(A.numPointLights),p.push(A.numSpotLights),p.push(A.numSpotLightMaps),p.push(A.numHemiLights),p.push(A.numRectAreaLights),p.push(A.numSunLightShadows),p.push(A.numDirLightShadows),p.push(A.numPointLightShadows),p.push(A.numSpotLightShadows),p.push(A.numSpotLightShadowsWithMaps),p.push(A.numLightProbes),p.push(A.numLightProbeGrids),p.push(A.shadowMapType),p.push(A.toneMapping),p.push(A.numClippingPlanes),p.push(A.numClipIntersection),p.push(A.depthPacking)}function m(p,A){a.disableAll(),A.instancing&&a.enable(0),A.instancingColor&&a.enable(1),A.instancingMorph&&a.enable(2),A.matcap&&a.enable(3),A.envMap&&a.enable(4),A.normalMapObjectSpace&&a.enable(5),A.normalMapTangentSpace&&a.enable(6),A.clearcoat&&a.enable(7),A.iridescence&&a.enable(8),A.alphaTest&&a.enable(9),A.vertexColors&&a.enable(10),A.vertexAlphas&&a.enable(11),A.vertexUv1s&&a.enable(12),A.vertexUv2s&&a.enable(13),A.vertexUv3s&&a.enable(14),A.vertexTangents&&a.enable(15),A.anisotropy&&a.enable(16),A.alphaHash&&a.enable(17),A.batching&&a.enable(18),A.dispersion&&a.enable(19),A.retroreflection&&a.enable(24),A.diffuseRoughness&&a.enable(25),A.batchingColor&&a.enable(20),A.gradientMap&&a.enable(21),A.packedNormalMap&&a.enable(22),A.vertexNormals&&a.enable(23),p.push(a.mask),a.disableAll(),A.fog&&a.enable(0),A.useFog&&a.enable(1),A.flatShading&&a.enable(2),A.logarithmicDepthBuffer&&a.enable(3),A.reversedDepthBuffer&&a.enable(4),A.skinning&&a.enable(5),A.morphTargets&&a.enable(6),A.morphNormals&&a.enable(7),A.morphColors&&a.enable(8),A.premultipliedAlpha&&a.enable(9),A.shadowMapEnabled&&a.enable(10),A.doubleSided&&a.enable(11),A.flipSided&&a.enable(12),A.useDepthPacking&&a.enable(13),A.dithering&&a.enable(14),A.transmission&&a.enable(15),A.sheen&&a.enable(16),A.opaque&&a.enable(17),A.pointsUvs&&a.enable(18),A.decodeVideoTexture&&a.enable(19),A.decodeVideoTextureEmissive&&a.enable(20),A.alphaToCoverage&&a.enable(21),A.numLightProbeGrids>0&&a.enable(22),A.hasPositionAttribute&&a.enable(23),p.push(a.mask)}function _(p){const A=l[p.type];let B;if(A){const y=Rn[A];B=_u.clone(y.uniforms)}else B=p.uniforms;return B}function S(p,A){let B=d.get(A);return B!==void 0?++B.usedTimes:(B=new Jm(i,A,p,s),c.push(B),d.set(A,B)),B}function C(p){if(--p.usedTimes===0){const A=c.indexOf(p);c[A]=c[c.length-1],c.pop(),d.delete(p.cacheKey),p.destroy()}}function D(p){o.remove(p)}function v(){o.dispose()}return{getParameters:E,getProgramCacheKey:g,getUniforms:_,acquireProgram:S,releaseProgram:C,releaseShaderCache:D,programs:c,dispose:v}}function nE(){let i=new WeakMap;function e(a){return i.has(a)}function t(a){let o=i.get(a);return o===void 0&&(o={},i.set(a,o)),o}function n(a){i.delete(a)}function s(a,o,x){i.get(a)[o]=x}function r(){i=new WeakMap}return{has:e,get:t,remove:n,update:s,dispose:r}}function iE(i,e){return i.groupOrder!==e.groupOrder?i.groupOrder-e.groupOrder:i.renderOrder!==e.renderOrder?i.renderOrder-e.renderOrder:i.material.id!==e.material.id?i.material.id-e.material.id:i.materialVariant!==e.materialVariant?i.materialVariant-e.materialVariant:i.z!==e.z?i.z-e.z:i.id-e.id}function Yx(i,e){return i.groupOrder!==e.groupOrder?i.groupOrder-e.groupOrder:i.renderOrder!==e.renderOrder?i.renderOrder-e.renderOrder:i.z!==e.z?e.z-i.z:i.id-e.id}function Kx(){const i=[];let e=0;const t=[],n=[],s=[];function r(){e=0,t.length=0,n.length=0,s.length=0}function a(l){let f=0;return l.isInstancedMesh&&(f+=2),l.isSkinnedMesh&&(f+=1),f}function o(l,f,E,g,h,m){let _=i[e];return _===void 0?(_={id:l.id,object:l,geometry:f,material:E,materialVariant:a(l),groupOrder:g,renderOrder:l.renderOrder,z:h,group:m},i[e]=_):(_.id=l.id,_.object=l,_.geometry=f,_.material=E,_.materialVariant=a(l),_.groupOrder=g,_.renderOrder=l.renderOrder,_.z=h,_.group=m),e++,_}function x(l,f,E,g,h,m,_){_.reversedDepth===!0&&(h=-h);const S=o(l,f,E,g,h,m);E.transmission>0?n.push(S):E.transparent===!0?s.push(S):t.push(S)}function c(l,f,E,g,h,m){const _=o(l,f,E,g,h,m);E.transmission>0?n.unshift(_):E.transparent===!0?s.unshift(_):t.unshift(_)}function d(l,f){t.length>1&&t.sort(l||iE),n.length>1&&n.sort(f||Yx),s.length>1&&s.sort(f||Yx)}function u(){for(let l=e,f=i.length;l<f;l++){const E=i[l];if(E.id===null)break;E.id=null,E.object=null,E.geometry=null,E.material=null,E.group=null}}return{opaque:t,transmissive:n,transparent:s,init:r,push:x,unshift:c,finish:u,sort:d}}function sE(){let i=new WeakMap;function e(n,s){const r=i.get(n);let a;return r===void 0?(a=new Kx,i.set(n,[a])):s>=r.length?(a=new Kx,r.push(a)):a=r[s],a}function t(){i=new WeakMap}return{get:e,dispose:t}}function rE(){const i={};return{get:function(e){if(i[e.id]!==void 0)return i[e.id];let t;switch(e.type){case"SunLight":case"DirectionalLight":t={direction:new G,color:new Ke};break;case"SpotLight":t={position:new G,direction:new G,color:new Ke,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new G,color:new Ke,distance:0,decay:0};break;case"HemisphereLight":t={direction:new G,skyColor:new Ke,groundColor:new Ke};break;case"RectAreaLight":t={color:new Ke,position:new G,halfWidth:new G,halfHeight:new G};break}return i[e.id]=t,t}}}function aE(){const i={};return{get:function(e){if(i[e.id]!==void 0)return i[e.id];let t;switch(e.type){case"SunLight":case"DirectionalLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Je};break;case"SpotLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Je};break;case"PointLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Je,shadowCameraNear:1,shadowCameraFar:1e3};break}return i[e.id]=t,t}}}let oE=0;function xE(i,e){return(e.castShadow?2:0)-(i.castShadow?2:0)+(e.map?1:0)-(i.map?1:0)}function cE(i){const e=new rE,t=aE(),n={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)n.probe.push(new G);const s=new G,r=new vt,a=new vt;function o(c){let d=0,u=0,l=0;for(let w=0;w<9;w++)n.probe[w].set(0,0,0);let f=0,E=0,g=0,h=0,m=0,_=0,S=0,C=0,D=0,v=0,p=0,A=0,B=0,y=0;c.sort(xE);for(let w=0,P=c.length;w<P;w++){const T=c[w],k=T.color,z=T.intensity,L=T.distance;let J=null;if(T.shadow&&T.shadow.map&&(T.shadow.map.texture.format===Oi?J=T.shadow.map.texture:J=T.shadow.map.depthTexture||T.shadow.map.texture),T.isAmbientLight)d+=k.r*z,u+=k.g*z,l+=k.b*z;else if(T.isLightProbe){for(let X=0;X<9;X++)n.probe[X].addScaledVector(T.sh.coefficients[X],z);y++}else if(T.isSunLight){const X=e.get(T);if(X.color.copy(T.color).multiplyScalar(T.intensity),T.castShadow){const W=T.shadow,V=t.get(T);V.shadowIntensity=W.intensity,V.shadowBias=W.bias,V.shadowNormalBias=W.normalBias,V.shadowRadius=W.radius,V.shadowMapSize.copy(W.mapSize).multiply(W.getFrameExtents()),n.sunShadow[E]=V,n.sunShadowMap[E]=J;const ae=W.getViewportCount();for(let ue=0;ue<ae;ue++)n.sunShadowMatrix[g+ue]=W.getMatrix(ue),n.sunShadowCascade[g+ue]=W._cascadeData[ue];g+=ae,E++}n.sun[f]=X,f++}else if(T.isDirectionalLight){const X=e.get(T);if(X.color.copy(T.color).multiplyScalar(T.intensity),T.castShadow){const W=T.shadow,V=t.get(T);V.shadowIntensity=W.intensity,V.shadowBias=W.bias,V.shadowNormalBias=W.normalBias,V.shadowRadius=W.radius,V.shadowMapSize=W.mapSize,n.directionalShadow[h]=V,n.directionalShadowMap[h]=J,n.directionalShadowMatrix[h]=T.shadow.matrix,D++}n.directional[h]=X,h++}else if(T.isSpotLight){const X=e.get(T);X.position.setFromMatrixPosition(T.matrixWorld),X.color.copy(k).multiplyScalar(z),X.distance=L,X.coneCos=Math.cos(T.angle),X.penumbraCos=Math.cos(T.angle*(1-T.penumbra)),X.decay=T.decay,n.spot[_]=X;const W=T.shadow;if(T.map&&(n.spotLightMap[A]=T.map,A++,W.updateMatrices(T),T.castShadow&&B++),n.spotLightMatrix[_]=W.matrix,T.castShadow){const V=t.get(T);V.shadowIntensity=W.intensity,V.shadowBias=W.bias,V.shadowNormalBias=W.normalBias,V.shadowRadius=W.radius,V.shadowMapSize=W.mapSize,n.spotShadow[_]=V,n.spotShadowMap[_]=J,p++}_++}else if(T.isRectAreaLight){const X=e.get(T);X.color.copy(k).multiplyScalar(z),X.halfWidth.set(T.width*.5,0,0),X.halfHeight.set(0,T.height*.5,0),n.rectArea[S]=X,S++}else if(T.isPointLight){const X=e.get(T);if(X.color.copy(T.color).multiplyScalar(T.intensity),X.distance=T.distance,X.decay=T.decay,T.castShadow){const W=T.shadow,V=t.get(T);V.shadowIntensity=W.intensity,V.shadowBias=W.bias,V.shadowNormalBias=W.normalBias,V.shadowRadius=W.radius,V.shadowMapSize=W.mapSize,V.shadowCameraNear=W.camera.near,V.shadowCameraFar=W.camera.far,n.pointShadow[m]=V,n.pointShadowMap[m]=J,n.pointShadowMatrix[m]=T.shadow.matrix,v++}n.point[m]=X,m++}else if(T.isHemisphereLight){const X=e.get(T);X.skyColor.copy(T.color).multiplyScalar(z),X.groundColor.copy(T.groundColor).multiplyScalar(z),n.hemi[C]=X,C++}}S>0&&(i.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=ye.LTC_FLOAT_1,n.rectAreaLTC2=ye.LTC_FLOAT_2):(n.rectAreaLTC1=ye.LTC_HALF_1,n.rectAreaLTC2=ye.LTC_HALF_2)),n.ambient[0]=d,n.ambient[1]=u,n.ambient[2]=l;const F=n.hash;(F.sunLength!==f||F.directionalLength!==h||F.pointLength!==m||F.spotLength!==_||F.rectAreaLength!==S||F.hemiLength!==C||F.numSunShadows!==E||F.numDirectionalShadows!==D||F.numPointShadows!==v||F.numSpotShadows!==p||F.numSpotMaps!==A||F.numLightProbes!==y)&&(n.sun.length=f,n.directional.length=h,n.spot.length=_,n.rectArea.length=S,n.point.length=m,n.hemi.length=C,n.sunShadow.length=E,n.sunShadowMap.length=E,n.sunShadowMatrix.length=g,n.sunShadowCascade.length=g,n.directionalShadow.length=D,n.directionalShadowMap.length=D,n.directionalShadowMatrix.length=D,n.pointShadow.length=v,n.pointShadowMap.length=v,n.pointShadowMatrix.length=v,n.spotShadow.length=p,n.spotShadowMap.length=p,n.spotLightMatrix.length=p+A-B,n.spotLightMap.length=A,n.numSpotLightShadowsWithMaps=B,n.numLightProbes=y,F.sunLength=f,F.directionalLength=h,F.pointLength=m,F.spotLength=_,F.rectAreaLength=S,F.hemiLength=C,F.numSunShadows=E,F.numDirectionalShadows=D,F.numPointShadows=v,F.numSpotShadows=p,F.numSpotMaps=A,F.numLightProbes=y,n.version=oE++)}function x(c,d){let u=0,l=0,f=0,E=0,g=0,h=0;const m=d.matrixWorldInverse;for(let _=0,S=c.length;_<S;_++){const C=c[_];if(C.isSunLight){const D=n.sun[u];D.direction.setFromMatrixPosition(C.matrixWorld),D.direction.transformDirection(m),u++}else if(C.isDirectionalLight){const D=n.directional[l];D.direction.setFromMatrixPosition(C.matrixWorld),s.setFromMatrixPosition(C.target.matrixWorld),D.direction.sub(s),D.direction.transformDirection(m),l++}else if(C.isSpotLight){const D=n.spot[E];D.position.setFromMatrixPosition(C.matrixWorld),D.position.applyMatrix4(m),D.direction.setFromMatrixPosition(C.matrixWorld),s.setFromMatrixPosition(C.target.matrixWorld),D.direction.sub(s),D.direction.transformDirection(m),E++}else if(C.isRectAreaLight){const D=n.rectArea[g];D.position.setFromMatrixPosition(C.matrixWorld),D.position.applyMatrix4(m),a.identity(),r.copy(C.matrixWorld),r.premultiply(m),a.extractRotation(r),D.halfWidth.set(C.width*.5,0,0),D.halfHeight.set(0,C.height*.5,0),D.halfWidth.applyMatrix4(a),D.halfHeight.applyMatrix4(a),g++}else if(C.isPointLight){const D=n.point[f];D.position.setFromMatrixPosition(C.matrixWorld),D.position.applyMatrix4(m),f++}else if(C.isHemisphereLight){const D=n.hemi[h];D.direction.setFromMatrixPosition(C.matrixWorld),D.direction.transformDirection(m),h++}}}return{setup:o,setupView:x,state:n}}function Jx(i){const e=new cE(i),t=[],n=[],s=[];function r(u){d.camera=u,t.length=0,n.length=0,s.length=0}function a(u){u.isLightProbeGrid?s.push(u):t.push(u)}function o(u){n.push(u)}function x(){e.setup(t),s.sort((u,l)=>u.priority-l.priority||u.id-l.id)}function c(u){e.setupView(t,u)}const d={lightsArray:t,shadowsArray:n,lightProbeGridArray:s,camera:null,lights:e,transmissionRenderTarget:{},textureUnits:0};return{init:r,state:d,setupLights:x,setupLightsView:c,pushLight:a,pushShadow:o}}function lE(i){let e=new WeakMap;function t(s,r=0){const a=e.get(s);let o;return a===void 0?(o=new Jx(i),e.set(s,[o])):r>=a.length?(o=new Jx(i),a.push(o)):o=a[r],o}function n(){e=new WeakMap}return{get:t,dispose:n}}const dE=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,uE=`uniform sampler2D shadow_pass;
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
}`,hE=[new G(1,0,0),new G(-1,0,0),new G(0,1,0),new G(0,-1,0),new G(0,0,1),new G(0,0,-1)],fE=[new G(0,-1,0),new G(0,-1,0),new G(0,0,1),new G(0,0,-1),new G(0,-1,0),new G(0,-1,0)],Zx=new vt,ks=new G,Ja=new G;function pE(i,e,t){let n=new ir;const s=new Je,r=new Je,a=new Dt,o=new yu,x=new Mu,c={},d=t.maxTextureSize,u={[Ui]:en,[en]:Ui,[pn]:pn},l=new zi({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Je},radius:{value:4}},vertexShader:dE,fragmentShader:uE}),f=l.clone();f.defines.HORIZONTAL_PASS=1;const E=new tn;E.setAttribute("position",new _i(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));const g=new We(E,l),h=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Hs;let m=this.type;this.render=function(v,p,A){if(h.enabled===!1||h.autoUpdate===!1&&h.needsUpdate===!1||v.length===0)return;this.type===ud&&(Ve("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."),this.type=Hs);const B=i.getRenderTarget(),y=i.getActiveCubeFace(),F=i.getActiveMipmapLevel(),w=i.state;w.setBlending(ls),w.buffers.depth.getReversed()===!0?w.buffers.color.setClear(0,0,0,0):w.buffers.color.setClear(1,1,1,1),w.buffers.depth.setTest(!0),w.setScissorTest(!1);const P=m!==this.type;P&&p.traverse(function(T){T.material&&(Array.isArray(T.material)?T.material.forEach(k=>k.needsUpdate=!0):T.material.needsUpdate=!0)});for(let T=0,k=v.length;T<k;T++){const z=v[T],L=z.shadow;if(L===void 0){Ve("WebGLShadowMap:",z,"has no shadow.");continue}if(L.autoUpdate===!1&&L.needsUpdate===!1)continue;s.copy(L.mapSize);const J=L.getFrameExtents();s.multiply(J),r.copy(L.mapSize),(s.x>d||s.y>d)&&(s.x>d&&(r.x=Math.floor(d/J.x),s.x=r.x*J.x,L.mapSize.x=r.x),s.y>d&&(r.y=Math.floor(d/J.y),s.y=r.y*J.y,L.mapSize.y=r.y));const X=i.state.buffers.depth.getReversed();if(L.camera._reversedDepth=X,L.map===null||P===!0){if(L.map!==null&&(L.map.depthTexture!==null&&(L.map.depthTexture.dispose(),L.map.depthTexture=null),L.map.dispose()),this.type===Us){if(z.isPointLight){Ve("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}L.map=new Nn(s.x,s.y,{format:Oi,type:On,minFilter:sn,magFilter:sn,generateMipmaps:!1}),L.map.texture.name=z.name+".shadowMap",L.map.depthTexture=new As(s.x,s.y,Pn),L.map.depthTexture.name=z.name+".shadowMapDepth",L.map.depthTexture.format=Di,L.map.depthTexture.compareFunction=null,L.map.depthTexture.minFilter=Vt,L.map.depthTexture.magFilter=Vt}else z.isPointLight?(L.map=new y0(s.x),L.map.depthTexture=new Kc(s.x,Un)):(L.map=new Nn(s.x,s.y),L.map.depthTexture=new As(s.x,s.y,Un)),L.map.depthTexture.name=z.name+".shadowMap",L.map.depthTexture.format=Di,this.type===Hs?(L.map.depthTexture.compareFunction=X?Uc:Nc,L.map.depthTexture.minFilter=sn,L.map.depthTexture.magFilter=sn):(L.map.depthTexture.compareFunction=null,L.map.depthTexture.minFilter=Vt,L.map.depthTexture.magFilter=Vt);L.camera.updateProjectionMatrix()}L.map.isWebGLCubeRenderTarget!==!0&&(L.map.width!==s.x||L.map.height!==s.y)&&L.map.setSize(s.x,s.y);const W=L.map.isWebGLCubeRenderTarget?6:L.getViewportCount();z.isPointLight!==!0&&L.updateMatrices(z,A);const V=(L.camera.layers.mask&4294967294)!==0?L.camera.layers:A.layers;for(let ae=0;ae<W;ae++){const ue=L.getCamera(ae);if(z.isPointLight){const H=L.camera,re=L.matrix,ce=z.distance||H.far;ce!==H.far&&(H.far=ce,H.updateProjectionMatrix()),ks.setFromMatrixPosition(z.matrixWorld),H.position.copy(ks),Ja.copy(H.position),Ja.add(hE[ae]),H.up.copy(fE[ae]),H.lookAt(Ja),H.updateMatrixWorld(),re.makeTranslation(-ks.x,-ks.y,-ks.z),Zx.multiplyMatrices(H.projectionMatrix,H.matrixWorldInverse),L._frustum.setFromProjectionMatrix(Zx,H.coordinateSystem,H.reversedDepth)}if(L.map.isWebGLCubeRenderTarget)i.setRenderTarget(L.map,ae),i.clear();else{ae===0&&(i.setRenderTarget(L.map),i.clear());const H=L.getViewport(ae);a.set(r.x*H.x,r.y*H.y,r.x*H.z,r.y*H.w),w.viewport(a)}n=L.getFrustum(ae),C(p,A,ue,z,V,this.type)}L.isPointLightShadow!==!0&&this.type===Us&&_(L,A),L.needsUpdate=!1}m=this.type,h.needsUpdate=!1,i.setRenderTarget(B,y,F)};function _(v,p){const A=e.update(g);l.defines.VSM_SAMPLES!==v.blurSamples&&(l.defines.VSM_SAMPLES=v.blurSamples,f.defines.VSM_SAMPLES=v.blurSamples,l.needsUpdate=!0,f.needsUpdate=!0),v.mapPass===null?v.mapPass=new Nn(s.x,s.y,{format:Oi,type:On}):(v.mapPass.width!==v.map.width||v.mapPass.height!==v.map.height)&&v.mapPass.setSize(v.map.width,v.map.height),l.uniforms.shadow_pass.value=v.map.depthTexture,l.uniforms.resolution.value.set(v.map.width,v.map.height),l.uniforms.radius.value=v.radius,i.setRenderTarget(v.mapPass),i.clear(),i.renderBufferDirect(p,null,A,l,g,null),f.uniforms.shadow_pass.value=v.mapPass.texture,f.uniforms.resolution.value.set(v.map.width,v.map.height),f.uniforms.radius.value=v.radius,i.setRenderTarget(v.map),i.clear(),i.renderBufferDirect(p,null,A,f,g,null)}function S(v,p,A,B){let y=null;const F=A.isPointLight===!0?v.customDistanceMaterial:v.customDepthMaterial;if(F!==void 0)y=F;else if(y=A.isPointLight===!0?x:o,i.localClippingEnabled&&p.clipShadows===!0&&Array.isArray(p.clippingPlanes)&&p.clippingPlanes.length!==0||p.displacementMap&&p.displacementScale!==0||p.alphaMap&&p.alphaTest>0||p.map&&p.alphaTest>0||p.alphaToCoverage===!0){const w=y.uuid,P=p.uuid;let T=c[w];T===void 0&&(T={},c[w]=T);let k=T[P];k===void 0&&(k=y.clone(),T[P]=k,p.addEventListener("dispose",D)),y=k}if(y.visible=p.visible,y.wireframe=p.wireframe,B===Us?y.side=p.shadowSide!==null?p.shadowSide:p.side:y.side=p.shadowSide!==null?p.shadowSide:u[p.side],y.alphaMap=p.alphaMap,y.alphaTest=p.alphaToCoverage===!0?.5:p.alphaTest,y.map=p.map,y.clipShadows=p.clipShadows,y.clippingPlanes=p.clippingPlanes,y.clipIntersection=p.clipIntersection,y.displacementMap=p.displacementMap,y.displacementScale=p.displacementScale,y.displacementBias=p.displacementBias,y.wireframeLinewidth=p.wireframeLinewidth,y.linewidth=p.linewidth,A.isPointLight===!0&&y.isMeshDistanceMaterial===!0){const w=i.properties.get(y);w.light=A}return y}function C(v,p,A,B,y,F){if(v.visible===!1)return;if(v.layers.test(y)&&(v.isMesh||v.isLine||v.isPoints)&&(v.castShadow||v.receiveShadow&&F===Us)&&(!v.frustumCulled||v.intersectsFrustum(n))){v.modelViewMatrix.multiplyMatrices(A.matrixWorldInverse,v.matrixWorld);const T=e.update(v),k=v.material;if(Array.isArray(k)){const z=T.groups;for(let L=0,J=z.length;L<J;L++){const X=z[L],W=k[X.materialIndex];if(W&&W.visible){const V=S(v,W,B,F);v.onBeforeShadow(i,v,p,A,T,V,X),i.renderBufferDirect(A,null,T,V,v,X),v.onAfterShadow(i,v,p,A,T,V,X)}}}else if(k.visible){const z=S(v,k,B,F);v.onBeforeShadow(i,v,p,A,T,z,null),i.renderBufferDirect(A,null,T,z,v,null),v.onAfterShadow(i,v,p,A,T,z,null)}}const P=v.children;for(let T=0,k=P.length;T<k;T++)C(P[T],p,A,B,y,F)}function D(v){v.target.removeEventListener("dispose",D);for(const A in c){const B=c[A],y=v.target.uuid;y in B&&(B[y].dispose(),delete B[y])}}}function mE(i,e){function t(){let U=!1;const ne=new Dt;let Q=null;const ge=new Dt(0,0,0,0);return{setMask:function(de){Q!==de&&!U&&(i.colorMask(de,de,de,de),Q=de)},setLocked:function(de){U=de},setClear:function(de,pe,Oe,je,le){le===!0&&(de*=je,pe*=je,Oe*=je),ne.set(de,pe,Oe,je),ge.equals(ne)===!1&&(i.clearColor(de,pe,Oe,je),ge.copy(ne))},reset:function(){U=!1,Q=null,ge.set(-1,0,0,0)}}}function n(){let U=!1,ne=!1,Q=null,ge=null,de=null;return{setReversed:function(pe){if(ne!==pe){const Oe=e.get("EXT_clip_control");pe?Oe.clipControlEXT(Oe.LOWER_LEFT_EXT,Oe.ZERO_TO_ONE_EXT):Oe.clipControlEXT(Oe.LOWER_LEFT_EXT,Oe.NEGATIVE_ONE_TO_ONE_EXT),ne=pe;const je=de;de=null,this.setClear(je)}},getReversed:function(){return ne},setTest:function(pe){pe?he(i.DEPTH_TEST):we(i.DEPTH_TEST)},setMask:function(pe){Q!==pe&&!U&&(i.depthMask(pe),Q=pe)},setFunc:function(pe){if(ne&&(pe=Xd[pe]),ge!==pe){switch(pe){case oo:i.depthFunc(i.NEVER);break;case xo:i.depthFunc(i.ALWAYS);break;case co:i.depthFunc(i.LESS);break;case Qs:i.depthFunc(i.LEQUAL);break;case lo:i.depthFunc(i.EQUAL);break;case uo:i.depthFunc(i.GEQUAL);break;case ho:i.depthFunc(i.GREATER);break;case fo:i.depthFunc(i.NOTEQUAL);break;default:i.depthFunc(i.LEQUAL)}ge=pe}},setLocked:function(pe){U=pe},setClear:function(pe){de!==pe&&(de=pe,ne&&(pe=1-pe),i.clearDepth(pe))},reset:function(){U=!1,Q=null,ge=null,de=null,ne=!1}}}function s(){let U=!1,ne=null,Q=null,ge=null,de=null,pe=null,Oe=null,je=null,le=null;return{setTest:function(ze){U||(ze?he(i.STENCIL_TEST):we(i.STENCIL_TEST))},setMask:function(ze){ne!==ze&&!U&&(i.stencilMask(ze),ne=ze)},setFunc:function(ze,Ze,De){(Q!==ze||ge!==Ze||de!==De)&&(i.stencilFunc(ze,Ze,De),Q=ze,ge=Ze,de=De)},setOp:function(ze,Ze,De){(pe!==ze||Oe!==Ze||je!==De)&&(i.stencilOp(ze,Ze,De),pe=ze,Oe=Ze,je=De)},setLocked:function(ze){U=ze},setClear:function(ze){le!==ze&&(i.clearStencil(ze),le=ze)},reset:function(){U=!1,ne=null,Q=null,ge=null,de=null,pe=null,Oe=null,je=null,le=null}}}const r=new t,a=new n,o=new s;let x={};const c=new WeakMap;let d={},u={},l={},f=new WeakMap,E=[],g=null,h=!1,m=null,_=null,S=null,C=null,D=null,v=null,p=null,A=new Ke(0,0,0),B=0,y=!1,F=null,w=null,P=null,T=null,k=null;const z=i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS);let L=!1,J=0;const X=i.getParameter(i.VERSION);X.indexOf("WebGL")!==-1?(J=parseFloat(/^WebGL (\d)/.exec(X)[1]),L=J>=1):X.indexOf("OpenGL ES")!==-1&&(J=parseFloat(/^OpenGL ES (\d)/.exec(X)[1]),L=J>=2);let W=null,V={};const ae=i.getParameter(i.SCISSOR_BOX),ue=i.getParameter(i.VIEWPORT),H=new Dt().fromArray(ae),re=new Dt().fromArray(ue);function ce(U,ne,Q,ge){const de=new Uint8Array(4),pe=i.createTexture();i.bindTexture(U,pe),i.texParameteri(U,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(U,i.TEXTURE_MAG_FILTER,i.NEAREST);for(let Oe=0;Oe<Q;Oe++)U===i.TEXTURE_3D||U===i.TEXTURE_2D_ARRAY?i.texImage3D(ne,0,i.RGBA,1,1,ge,0,i.RGBA,i.UNSIGNED_BYTE,de):i.texImage2D(ne+Oe,0,i.RGBA,1,1,0,i.RGBA,i.UNSIGNED_BYTE,de);return pe}const Ce={};Ce[i.TEXTURE_2D]=ce(i.TEXTURE_2D,i.TEXTURE_2D,1),Ce[i.TEXTURE_CUBE_MAP]=ce(i.TEXTURE_CUBE_MAP,i.TEXTURE_CUBE_MAP_POSITIVE_X,6),Ce[i.TEXTURE_2D_ARRAY]=ce(i.TEXTURE_2D_ARRAY,i.TEXTURE_2D_ARRAY,1,1),Ce[i.TEXTURE_3D]=ce(i.TEXTURE_3D,i.TEXTURE_3D,1,1),r.setClear(0,0,0,1),a.setClear(1),o.setClear(0),he(i.DEPTH_TEST),a.setFunc(Qs),yt(!1),I(ex),he(i.CULL_FACE),pt(ls);function he(U){d[U]!==!0&&(i.enable(U),d[U]=!0)}function we(U){d[U]!==!1&&(i.disable(U),d[U]=!1)}function _t(U,ne){return l[U]!==ne?(i.bindFramebuffer(U,ne),l[U]=ne,U===i.DRAW_FRAMEBUFFER&&(l[i.FRAMEBUFFER]=ne),U===i.FRAMEBUFFER&&(l[i.DRAW_FRAMEBUFFER]=ne),!0):!1}function Ue(U,ne){let Q=E,ge=!1;if(U){Q=f.get(ne),Q===void 0&&(Q=[],f.set(ne,Q));const de=U.textures;if(Q.length!==de.length||Q[0]!==i.COLOR_ATTACHMENT0){for(let pe=0,Oe=de.length;pe<Oe;pe++)Q[pe]=i.COLOR_ATTACHMENT0+pe;Q.length=de.length,ge=!0}}else Q[0]!==i.BACK&&(Q[0]=i.BACK,ge=!0);ge&&i.drawBuffers(Q)}function xt(U){return g!==U?(i.useProgram(U),g=U,!0):!1}const nt={[rs]:i.FUNC_ADD,[fd]:i.FUNC_SUBTRACT,[pd]:i.FUNC_REVERSE_SUBTRACT};nt[md]=i.MIN,nt[Ed]=i.MAX;const Xe={[gd]:i.ZERO,[Ad]:i.ONE,[Cd]:i.SRC_COLOR,[Cc]:i.SRC_ALPHA,[Md]:i.SRC_ALPHA_SATURATE,[Dd]:i.DST_COLOR,[vd]:i.DST_ALPHA,[_d]:i.ONE_MINUS_SRC_COLOR,[_c]:i.ONE_MINUS_SRC_ALPHA,[yd]:i.ONE_MINUS_DST_COLOR,[Bd]:i.ONE_MINUS_DST_ALPHA,[Fd]:i.CONSTANT_COLOR,[bd]:i.ONE_MINUS_CONSTANT_COLOR,[Sd]:i.CONSTANT_ALPHA,[wd]:i.ONE_MINUS_CONSTANT_ALPHA};function pt(U,ne,Q,ge,de,pe,Oe,je,le,ze){if(U===ls){h===!0&&(we(i.BLEND),h=!1);return}if(h===!1&&(he(i.BLEND),h=!0),U!==hd){if(U!==m||ze!==y){if((_!==rs||D!==rs)&&(i.blendEquation(i.FUNC_ADD),_=rs,D=rs),ze)switch(U){case Gs:i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case tx:i.blendFunc(i.ONE,i.ONE);break;case nx:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case ix:i.blendFuncSeparate(i.DST_COLOR,i.ONE_MINUS_SRC_ALPHA,i.ZERO,i.ONE);break;default:dt("WebGLState: Invalid blending: ",U);break}else switch(U){case Gs:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case tx:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE,i.ONE,i.ONE);break;case nx:dt("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case ix:dt("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:dt("WebGLState: Invalid blending: ",U);break}S=null,C=null,v=null,p=null,A.set(0,0,0),B=0,m=U,y=ze}return}de=de||ne,pe=pe||Q,Oe=Oe||ge,(ne!==_||de!==D)&&(i.blendEquationSeparate(nt[ne],nt[de]),_=ne,D=de),(Q!==S||ge!==C||pe!==v||Oe!==p)&&(i.blendFuncSeparate(Xe[Q],Xe[ge],Xe[pe],Xe[Oe]),S=Q,C=ge,v=pe,p=Oe),(je.equals(A)===!1||le!==B)&&(i.blendColor(je.r,je.g,je.b,le),A.copy(je),B=le),m=U,y=!1}function mt(U,ne){U.side===pn?we(i.CULL_FACE):he(i.CULL_FACE);let Q=U.side===en;ne&&(Q=!Q),yt(Q),U.blending===Gs&&U.transparent===!1?pt(ls):pt(U.blending,U.blendEquation,U.blendSrc,U.blendDst,U.blendEquationAlpha,U.blendSrcAlpha,U.blendDstAlpha,U.blendColor,U.blendAlpha,U.premultipliedAlpha),a.setFunc(U.depthFunc),a.setTest(U.depthTest),a.setMask(U.depthWrite),r.setMask(U.colorWrite);const ge=U.stencilWrite;o.setTest(ge),ge&&(o.setMask(U.stencilWriteMask),o.setFunc(U.stencilFunc,U.stencilRef,U.stencilFuncMask),o.setOp(U.stencilFail,U.stencilZFail,U.stencilZPass)),j(U.polygonOffset,U.polygonOffsetFactor,U.polygonOffsetUnits),U.alphaToCoverage===!0?he(i.SAMPLE_ALPHA_TO_COVERAGE):we(i.SAMPLE_ALPHA_TO_COVERAGE)}function yt(U){F!==U&&(U?i.frontFace(i.CW):i.frontFace(i.CCW),F=U)}function I(U){U!==ld?(he(i.CULL_FACE),U!==w&&(U===ex?i.cullFace(i.BACK):U===dd?i.cullFace(i.FRONT):i.cullFace(i.FRONT_AND_BACK))):we(i.CULL_FACE),w=U}function $(U){U!==P&&(L&&i.lineWidth(U),P=U)}function j(U,ne,Q){U?(he(i.POLYGON_OFFSET_FILL),(T!==ne||k!==Q)&&(T=ne,k=Q,a.getReversed()&&(ne=-ne,Q=-Q),i.polygonOffset(ne,Q))):we(i.POLYGON_OFFSET_FILL)}function oe(U){U?he(i.SCISSOR_TEST):we(i.SCISSOR_TEST)}function _e(U){U===void 0&&(U=i.TEXTURE0+z-1),W!==U&&(i.activeTexture(U),W=U)}function Se(U,ne,Q){Q===void 0&&(W===null?Q=i.TEXTURE0+z-1:Q=W);let ge=V[Q];ge===void 0&&(ge={type:void 0,texture:void 0},V[Q]=ge),(ge.type!==U||ge.texture!==ne)&&(W!==Q&&(i.activeTexture(Q),W=Q),i.bindTexture(U,ne||Ce[U]),ge.type=U,ge.texture=ne)}function N(){const U=V[W];U!==void 0&&U.type!==void 0&&(i.bindTexture(U.type,null),U.type=void 0,U.texture=void 0)}function Le(){try{i.compressedTexImage2D(...arguments)}catch(U){dt("WebGLState:",U)}}function be(){try{i.compressedTexImage3D(...arguments)}catch(U){dt("WebGLState:",U)}}function Ge(){try{i.texSubImage2D(...arguments)}catch(U){dt("WebGLState:",U)}}function ie(){try{i.texSubImage3D(...arguments)}catch(U){dt("WebGLState:",U)}}function qe(){try{i.compressedTexSubImage2D(...arguments)}catch(U){dt("WebGLState:",U)}}function Ne(){try{i.compressedTexSubImage3D(...arguments)}catch(U){dt("WebGLState:",U)}}function He(){try{i.texStorage2D(...arguments)}catch(U){dt("WebGLState:",U)}}function R(){try{i.texStorage3D(...arguments)}catch(U){dt("WebGLState:",U)}}function M(){try{i.texImage2D(...arguments)}catch(U){dt("WebGLState:",U)}}function Y(){try{i.texImage3D(...arguments)}catch(U){dt("WebGLState:",U)}}function xe(U){return u[U]!==void 0?u[U]:i.getParameter(U)}function se(U,ne){u[U]!==ne&&(i.pixelStorei(U,ne),u[U]=ne)}function fe(U){H.equals(U)===!1&&(i.scissor(U.x,U.y,U.z,U.w),H.copy(U))}function ve(U){re.equals(U)===!1&&(i.viewport(U.x,U.y,U.z,U.w),re.copy(U))}function ee(U,ne){let Q=c.get(ne);Q===void 0&&(Q=new WeakMap,c.set(ne,Q));let ge=Q.get(U);ge===void 0&&(ge=i.getUniformBlockIndex(ne,U.name),i.uniformBlockBinding(ne,ge,ge),Q.set(U,ge))}function te(U,ne,Q){const de=c.get(ne).get(U);x[de]!==Q&&(i.bindBufferBase(i.UNIFORM_BUFFER,de,Q),x[de]=Q)}function Ee(){i.disable(i.BLEND),i.disable(i.CULL_FACE),i.disable(i.DEPTH_TEST),i.disable(i.POLYGON_OFFSET_FILL),i.disable(i.SCISSOR_TEST),i.disable(i.STENCIL_TEST),i.disable(i.SAMPLE_ALPHA_TO_COVERAGE),i.blendEquation(i.FUNC_ADD),i.blendFunc(i.ONE,i.ZERO),i.blendFuncSeparate(i.ONE,i.ZERO,i.ONE,i.ZERO),i.blendColor(0,0,0,0),i.colorMask(!0,!0,!0,!0),i.clearColor(0,0,0,0),i.depthMask(!0),i.depthFunc(i.LESS),a.setReversed(!1),i.clearDepth(1),i.stencilMask(4294967295),i.stencilFunc(i.ALWAYS,0,4294967295),i.stencilOp(i.KEEP,i.KEEP,i.KEEP),i.clearStencil(0),i.cullFace(i.BACK),i.frontFace(i.CCW),i.polygonOffset(0,0),i.activeTexture(i.TEXTURE0),i.bindFramebuffer(i.FRAMEBUFFER,null),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),i.bindFramebuffer(i.READ_FRAMEBUFFER,null),i.useProgram(null),i.lineWidth(1),i.scissor(0,0,i.canvas.width,i.canvas.height),i.viewport(0,0,i.canvas.width,i.canvas.height),i.pixelStorei(i.PACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,!1),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,i.BROWSER_DEFAULT_WEBGL),i.pixelStorei(i.PACK_ROW_LENGTH,0),i.pixelStorei(i.PACK_SKIP_PIXELS,0),i.pixelStorei(i.PACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_ROW_LENGTH,0),i.pixelStorei(i.UNPACK_IMAGE_HEIGHT,0),i.pixelStorei(i.UNPACK_SKIP_PIXELS,0),i.pixelStorei(i.UNPACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_SKIP_IMAGES,0),d={},u={},W=null,V={},l={},x={},f=new WeakMap,E=[],g=null,h=!1,m=null,_=null,S=null,C=null,D=null,v=null,p=null,A=new Ke(0,0,0),B=0,y=!1,F=null,w=null,P=null,T=null,k=null,H.set(0,0,i.canvas.width,i.canvas.height),re.set(0,0,i.canvas.width,i.canvas.height),r.reset(),a.reset(),o.reset()}return{buffers:{color:r,depth:a,stencil:o},enable:he,disable:we,bindFramebuffer:_t,drawBuffers:Ue,useProgram:xt,setBlending:pt,setMaterial:mt,setFlipSided:yt,setCullFace:I,setLineWidth:$,setPolygonOffset:j,setScissorTest:oe,activeTexture:_e,bindTexture:Se,unbindTexture:N,compressedTexImage2D:Le,compressedTexImage3D:be,texImage2D:M,texImage3D:Y,pixelStorei:se,getParameter:xe,updateUBOMapping:ee,uniformBlockBinding:te,texStorage2D:He,texStorage3D:R,texSubImage2D:Ge,texSubImage3D:ie,compressedTexSubImage2D:qe,compressedTexSubImage3D:Ne,scissor:fe,viewport:ve,reset:Ee}}function EE(i,e,t,n,s,r,a){const o=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,x=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new Je,d=new WeakMap,u=new Set;let l;const f=new WeakMap,E=new Set,g=new FinalizationRegistry(R=>E.delete(R));let h=!1;try{h=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function m(R,M){return h?new OffscreenCanvas(R,M):jr("canvas")}function _(R,M,Y){let xe=1;const se=He(R);if((se.width>Y||se.height>Y)&&(xe=Y/Math.max(se.width,se.height)),xe<1)if(typeof HTMLImageElement<"u"&&R instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&R instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&R instanceof ImageBitmap||typeof VideoFrame<"u"&&R instanceof VideoFrame){const fe=Math.floor(xe*se.width),ve=Math.floor(xe*se.height);l===void 0&&(l=m(fe,ve));const ee=M?m(fe,ve):l;return ee.width=fe,ee.height=ve,ee.getContext("2d").drawImage(R,0,0,fe,ve),Ve("WebGLRenderer: Texture has been resized from ("+se.width+"x"+se.height+") to ("+fe+"x"+ve+")."),ee}else return"data"in R&&Ve("WebGLRenderer: Image in DataTexture is too big ("+se.width+"x"+se.height+")."),R;return R}function S(R){return R.generateMipmaps}function C(R){i.generateMipmap(R)}function D(R){return R.isWebGLCubeRenderTarget?i.TEXTURE_CUBE_MAP:R.isWebGL3DRenderTarget?i.TEXTURE_3D:R.isWebGLArrayRenderTarget||R.isCompressedArrayTexture?i.TEXTURE_2D_ARRAY:i.TEXTURE_2D}function v(R,M,Y,xe,se,fe=!1){if(R!==null){if(i[R]!==void 0)return i[R];Ve("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+R+"'")}let ve;xe&&(ve=e.get("EXT_texture_norm16"),ve||Ve("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));let ee=M;if(M===i.RED&&(Y===i.FLOAT&&(ee=i.R32F),Y===i.HALF_FLOAT&&(ee=i.R16F),Y===i.UNSIGNED_BYTE&&(ee=i.R8),Y===i.UNSIGNED_SHORT&&ve&&(ee=ve.R16_EXT),Y===i.SHORT&&ve&&(ee=ve.R16_SNORM_EXT)),M===i.RED_INTEGER&&(Y===i.UNSIGNED_BYTE&&(ee=i.R8UI),Y===i.UNSIGNED_SHORT&&(ee=i.R16UI),Y===i.UNSIGNED_INT&&(ee=i.R32UI),Y===i.BYTE&&(ee=i.R8I),Y===i.SHORT&&(ee=i.R16I),Y===i.INT&&(ee=i.R32I)),M===i.RG&&(Y===i.FLOAT&&(ee=i.RG32F),Y===i.HALF_FLOAT&&(ee=i.RG16F),Y===i.UNSIGNED_BYTE&&(ee=i.RG8),Y===i.UNSIGNED_SHORT&&ve&&(ee=ve.RG16_EXT),Y===i.SHORT&&ve&&(ee=ve.RG16_SNORM_EXT)),M===i.RG_INTEGER&&(Y===i.UNSIGNED_BYTE&&(ee=i.RG8UI),Y===i.UNSIGNED_SHORT&&(ee=i.RG16UI),Y===i.UNSIGNED_INT&&(ee=i.RG32UI),Y===i.BYTE&&(ee=i.RG8I),Y===i.SHORT&&(ee=i.RG16I),Y===i.INT&&(ee=i.RG32I)),M===i.RGB_INTEGER&&(Y===i.UNSIGNED_BYTE&&(ee=i.RGB8UI),Y===i.UNSIGNED_SHORT&&(ee=i.RGB16UI),Y===i.UNSIGNED_INT&&(ee=i.RGB32UI),Y===i.BYTE&&(ee=i.RGB8I),Y===i.SHORT&&(ee=i.RGB16I),Y===i.INT&&(ee=i.RGB32I)),M===i.RGBA_INTEGER&&(Y===i.UNSIGNED_BYTE&&(ee=i.RGBA8UI),Y===i.UNSIGNED_SHORT&&(ee=i.RGBA16UI),Y===i.UNSIGNED_INT&&(ee=i.RGBA32UI),Y===i.BYTE&&(ee=i.RGBA8I),Y===i.SHORT&&(ee=i.RGBA16I),Y===i.INT&&(ee=i.RGBA32I)),M===i.RGB&&(Y===i.UNSIGNED_SHORT&&ve&&(ee=ve.RGB16_EXT),Y===i.SHORT&&ve&&(ee=ve.RGB16_SNORM_EXT),Y===i.UNSIGNED_INT_5_9_9_9_REV&&(ee=i.RGB9_E5),Y===i.UNSIGNED_INT_10F_11F_11F_REV&&(ee=i.R11F_G11F_B10F)),M===i.RGBA){const te=fe?Qr:at.getTransfer(se);Y===i.FLOAT&&(ee=i.RGBA32F),Y===i.HALF_FLOAT&&(ee=i.RGBA16F),Y===i.UNSIGNED_BYTE&&(ee=te===ft?i.SRGB8_ALPHA8:i.RGBA8),Y===i.UNSIGNED_SHORT&&ve&&(ee=ve.RGBA16_EXT),Y===i.SHORT&&ve&&(ee=ve.RGBA16_SNORM_EXT),Y===i.UNSIGNED_SHORT_4_4_4_4&&(ee=i.RGBA4),Y===i.UNSIGNED_SHORT_5_5_5_1&&(ee=i.RGB5_A1)}return(ee===i.R16F||ee===i.R32F||ee===i.RG16F||ee===i.RG32F||ee===i.RGBA16F||ee===i.RGBA32F)&&e.get("EXT_color_buffer_float"),ee}function p(R,M){let Y;return R?M===null||M===Un||M===gs?Y=i.DEPTH24_STENCIL8:M===Pn?Y=i.DEPTH32F_STENCIL8:M===tr&&(Y=i.DEPTH24_STENCIL8,Ve("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):M===null||M===Un||M===gs?Y=i.DEPTH_COMPONENT24:M===Pn?Y=i.DEPTH_COMPONENT32F:M===tr&&(Y=i.DEPTH_COMPONENT16),Y}function A(R,M){return S(R)===!0||R.isFramebufferTexture&&R.minFilter!==Vt&&R.minFilter!==sn?Math.log2(Math.max(M.width,M.height))+1:R.mipmaps.length>0?R.mipmaps.length:R.isCompressedTexture&&Array.isArray(R.image)?M.mipmaps.length:1}function B(R){const M=new WeakRef(R);n.get(R).__ref=M,E.add(M),g.register(R,M,M)}function y(R){const M=n.get(R).__ref;M!==void 0&&(E.delete(M),g.unregister(M))}function F(R){P(R.target)}function w(R){T(R.target)}function P(R){R.removeEventListener("dispose",F),y(R),z(R),R.isVideoTexture&&d.delete(R),R.isHTMLTexture&&u.delete(R)}function T(R){R.removeEventListener("dispose",w),y(R),J(R)}function k(){for(const R of E){const M=R.deref();M!==void 0&&(M.isRenderTarget===!0?T(M):P(M))}E.clear(),u.clear()}function z(R){const M=n.get(R);if(M.__webglInit===void 0)return;const Y=R.source,xe=f.get(Y);if(xe){const se=xe[M.__cacheKey];se.usedTimes--,se.usedTimes===0&&L(R),Object.keys(xe).length===0&&f.delete(Y)}n.remove(R)}function L(R){const M=n.get(R);i.deleteTexture(M.__webglTexture);const Y=R.source,xe=f.get(Y);delete xe[M.__cacheKey],a.memory.textures--}function J(R){const M=n.get(R);M.__depthDisposeCallback&&M.__depthDisposeCallback();const Y=R.depthTexture;if(Y&&Y.renderTarget===R&&P(Y),R.isWebGLCubeRenderTarget)for(let se=0;se<6;se++){if(Array.isArray(M.__webglFramebuffer[se]))for(let fe=0;fe<M.__webglFramebuffer[se].length;fe++)i.deleteFramebuffer(M.__webglFramebuffer[se][fe]);else i.deleteFramebuffer(M.__webglFramebuffer[se]);M.__webglDepthbuffer&&i.deleteRenderbuffer(M.__webglDepthbuffer[se])}else{if(Array.isArray(M.__webglFramebuffer))for(let se=0;se<M.__webglFramebuffer.length;se++)i.deleteFramebuffer(M.__webglFramebuffer[se]);else i.deleteFramebuffer(M.__webglFramebuffer);if(M.__webglDepthbuffer&&i.deleteRenderbuffer(M.__webglDepthbuffer),M.__webglMultisampledFramebuffer&&i.deleteFramebuffer(M.__webglMultisampledFramebuffer),M.__webglColorRenderbuffer)for(let se=0;se<M.__webglColorRenderbuffer.length;se++)M.__webglColorRenderbuffer[se]&&i.deleteRenderbuffer(M.__webglColorRenderbuffer[se]);M.__webglDepthRenderbuffer&&i.deleteRenderbuffer(M.__webglDepthRenderbuffer)}const xe=R.textures;for(let se=0,fe=xe.length;se<fe;se++){const ve=n.get(xe[se]);ve.__webglTexture&&(i.deleteTexture(ve.__webglTexture),a.memory.textures--),n.remove(xe[se])}n.remove(R)}let X=0;function W(){X=0}function V(){return X}function ae(R){X=R}function ue(){const R=X;return R>=s.maxTextures&&Ve("WebGLTextures: Trying to use "+(R+1)+" texture units while this GPU supports only "+s.maxTextures),X+=1,R}function H(R){const M=[];return M.push(R.wrapS),M.push(R.wrapT),M.push(R.wrapR||0),M.push(R.magFilter),M.push(R.minFilter),M.push(R.anisotropy),M.push(R.internalFormat),M.push(R.format),M.push(R.type),M.push(R.generateMipmaps),M.push(R.mipmapsAutoUpdate),M.push(R.premultiplyAlpha),M.push(R.flipY),M.push(R.unpackAlignment),M.push(R.colorSpace),M.join()}function re(R,M){const Y=n.get(R);if(R.isVideoTexture&&qe(R),R.isRenderTargetTexture===!1&&R.isExternalTexture!==!0&&R.version>0&&Y.__version!==R.version){const xe=R.image;if(xe===null)Ve("WebGLRenderer: Texture marked for update but no image data found.");else if(xe.complete===!1)Ve("WebGLRenderer: Texture marked for update but image is incomplete");else{mt(Y,R,M);return}}else R.isExternalTexture&&(Y.__webglTexture=R.sourceTexture?R.sourceTexture:null);t.bindTexture(i.TEXTURE_2D,Y.__webglTexture,i.TEXTURE0+M)}function ce(R,M){const Y=n.get(R);if(R.isRenderTargetTexture===!1&&R.version>0&&Y.__version!==R.version){mt(Y,R,M);return}else R.isExternalTexture&&(Y.__webglTexture=R.sourceTexture?R.sourceTexture:null);t.bindTexture(i.TEXTURE_2D_ARRAY,Y.__webglTexture,i.TEXTURE0+M)}function Ce(R,M){const Y=n.get(R);if(R.isRenderTargetTexture===!1&&R.version>0&&Y.__version!==R.version){mt(Y,R,M);return}t.bindTexture(i.TEXTURE_3D,Y.__webglTexture,i.TEXTURE0+M)}function he(R,M){const Y=n.get(R);if(R.version>0&&Y.__version!==R.version){yt(Y,R,M);return}t.bindTexture(i.TEXTURE_CUBE_MAP,Y.__webglTexture,i.TEXTURE0+M)}const we={[er]:i.REPEAT,[Zn]:i.CLAMP_TO_EDGE,[po]:i.MIRRORED_REPEAT},_t={[Vt]:i.NEAREST,[Pd]:i.NEAREST_MIPMAP_NEAREST,[fr]:i.NEAREST_MIPMAP_LINEAR,[sn]:i.LINEAR,[Da]:i.LINEAR_MIPMAP_NEAREST,[Ai]:i.LINEAR_MIPMAP_LINEAR},Ue={[Nd]:i.NEVER,[Oc]:i.ALWAYS,[Ud]:i.LESS,[Nc]:i.LEQUAL,[Od]:i.EQUAL,[Uc]:i.GEQUAL,[zd]:i.GREATER,[Hd]:i.NOTEQUAL};function xt(R,M){if(M.type===Pn&&e.has("OES_texture_float_linear")===!1&&(M.magFilter===sn||M.magFilter===Da||M.magFilter===fr||M.magFilter===Ai||M.minFilter===sn||M.minFilter===Da||M.minFilter===fr||M.minFilter===Ai)&&Ve("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),i.texParameteri(R,i.TEXTURE_WRAP_S,we[M.wrapS]),i.texParameteri(R,i.TEXTURE_WRAP_T,we[M.wrapT]),(R===i.TEXTURE_3D||R===i.TEXTURE_2D_ARRAY)&&i.texParameteri(R,i.TEXTURE_WRAP_R,we[M.wrapR]),i.texParameteri(R,i.TEXTURE_MAG_FILTER,_t[M.magFilter]),i.texParameteri(R,i.TEXTURE_MIN_FILTER,_t[M.minFilter]),M.compareFunction&&(i.texParameteri(R,i.TEXTURE_COMPARE_MODE,i.COMPARE_REF_TO_TEXTURE),i.texParameteri(R,i.TEXTURE_COMPARE_FUNC,Ue[M.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(M.magFilter===Vt||M.minFilter!==fr&&M.minFilter!==Ai||M.type===Pn&&e.has("OES_texture_float_linear")===!1)return;if(M.anisotropy>1||n.get(M).__currentAnisotropy){const Y=e.get("EXT_texture_filter_anisotropic");i.texParameterf(R,Y.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(M.anisotropy,s.getMaxAnisotropy())),n.get(M).__currentAnisotropy=M.anisotropy}}}function nt(R,M){let Y=!1;R.__webglInit===void 0&&(R.__webglInit=!0,M.addEventListener("dispose",F),B(M));const xe=M.source;let se=f.get(xe);se===void 0&&(se={},f.set(xe,se));const fe=H(M);if(fe!==R.__cacheKey){se[fe]===void 0&&(se[fe]={texture:i.createTexture(),usedTimes:0},a.memory.textures++,Y=!0),se[fe].usedTimes++;const ve=se[R.__cacheKey];ve!==void 0&&(se[R.__cacheKey].usedTimes--,ve.usedTimes===0&&L(M)),R.__cacheKey=fe,R.__webglTexture=se[fe].texture}return Y}function Xe(R,M,Y){return Math.floor(Math.floor(R/Y)/M)}function pt(R,M,Y,xe){const fe=R.updateRanges;if(fe.length===0)t.texSubImage2D(i.TEXTURE_2D,0,0,0,M.width,M.height,Y,xe,M.data);else{fe.sort((U,ne)=>U.start-ne.start);let ve=0;for(let U=1;U<fe.length;U++){const ne=fe[ve],Q=fe[U],ge=ne.start+ne.count,de=Xe(Q.start,M.width,4),pe=Xe(ne.start,M.width,4);Q.start<=ge+1&&de===pe&&Xe(Q.start+Q.count-1,M.width,4)===de?ne.count=Math.max(ne.count,Q.start+Q.count-ne.start):(++ve,fe[ve]=Q)}fe.length=ve+1;const ee=t.getParameter(i.UNPACK_ROW_LENGTH),te=t.getParameter(i.UNPACK_SKIP_PIXELS),Ee=t.getParameter(i.UNPACK_SKIP_ROWS);t.pixelStorei(i.UNPACK_ROW_LENGTH,M.width);for(let U=0,ne=fe.length;U<ne;U++){const Q=fe[U],ge=Math.floor(Q.start/4),de=Math.ceil(Q.count/4),pe=ge%M.width,Oe=Math.floor(ge/M.width),je=de,le=1;t.pixelStorei(i.UNPACK_SKIP_PIXELS,pe),t.pixelStorei(i.UNPACK_SKIP_ROWS,Oe),t.texSubImage2D(i.TEXTURE_2D,0,pe,Oe,je,le,Y,xe,M.data)}R.clearUpdateRanges(),t.pixelStorei(i.UNPACK_ROW_LENGTH,ee),t.pixelStorei(i.UNPACK_SKIP_PIXELS,te),t.pixelStorei(i.UNPACK_SKIP_ROWS,Ee)}}function mt(R,M,Y){let xe=i.TEXTURE_2D;(M.isDataArrayTexture||M.isCompressedArrayTexture)&&(xe=i.TEXTURE_2D_ARRAY),M.isData3DTexture&&(xe=i.TEXTURE_3D);const se=nt(R,M),fe=M.source;t.bindTexture(xe,R.__webglTexture,i.TEXTURE0+Y);const ve=n.get(fe);if(fe.version!==ve.__version||se===!0){if(t.activeTexture(i.TEXTURE0+Y),(typeof ImageBitmap<"u"&&M.image instanceof ImageBitmap)===!1){const le=at.getPrimaries(at.workingColorSpace),ze=M.colorSpace===Ei?null:at.getPrimaries(M.colorSpace),Ze=M.colorSpace===Ei||le===ze?i.NONE:i.BROWSER_DEFAULT_WEBGL;t.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,M.flipY),t.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,M.premultiplyAlpha),t.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,Ze)}t.pixelStorei(i.UNPACK_ALIGNMENT,M.unpackAlignment);let te=_(M.image,!1,s.maxTextureSize);te=Ne(M,te);const Ee=r.convert(M.format,M.colorSpace),U=r.convert(M.type);let ne=v(M.internalFormat,Ee,U,M.normalized,M.colorSpace,M.isVideoTexture);xt(xe,M);let Q;const ge=M.mipmaps,de=M.isVideoTexture!==!0,pe=ve.__version===void 0||se===!0,Oe=fe.dataReady,je=A(M,te);if(M.isDepthTexture)ne=p(M.format===Ci,M.type),pe&&(de?t.texStorage2D(i.TEXTURE_2D,1,ne,te.width,te.height):t.texImage2D(i.TEXTURE_2D,0,ne,te.width,te.height,0,Ee,U,null));else if(M.isDataTexture)if(ge.length>0){de&&pe&&t.texStorage2D(i.TEXTURE_2D,je,ne,ge[0].width,ge[0].height);for(let le=0,ze=ge.length;le<ze;le++)Q=ge[le],de?Oe&&t.texSubImage2D(i.TEXTURE_2D,le,0,0,Q.width,Q.height,Ee,U,Q.data):t.texImage2D(i.TEXTURE_2D,le,ne,Q.width,Q.height,0,Ee,U,Q.data);M.generateMipmaps=!1}else de?(pe&&t.texStorage2D(i.TEXTURE_2D,je,ne,te.width,te.height),Oe&&pt(M,te,Ee,U)):t.texImage2D(i.TEXTURE_2D,0,ne,te.width,te.height,0,Ee,U,te.data);else if(M.isCompressedTexture)if(M.isCompressedArrayTexture){de&&pe&&t.texStorage3D(i.TEXTURE_2D_ARRAY,je,ne,ge[0].width,ge[0].height,te.depth);for(let le=0,ze=ge.length;le<ze;le++)if(Q=ge[le],M.format!==Ln)if(Ee!==null)if(de){if(Oe)if(M.layerUpdates.size>0){const Ze=wx(Q.width,Q.height,M.format,M.type);for(const De of M.layerUpdates){const ht=Q.data.subarray(De*Ze/Q.data.BYTES_PER_ELEMENT,(De+1)*Ze/Q.data.BYTES_PER_ELEMENT);t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,le,0,0,De,Q.width,Q.height,1,Ee,ht)}}else t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,le,0,0,0,Q.width,Q.height,te.depth,Ee,Q.data)}else t.compressedTexImage3D(i.TEXTURE_2D_ARRAY,le,ne,Q.width,Q.height,te.depth,0,Q.data,0,0);else Ve("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else de?Oe&&t.texSubImage3D(i.TEXTURE_2D_ARRAY,le,0,0,0,Q.width,Q.height,te.depth,Ee,U,Q.data):t.texImage3D(i.TEXTURE_2D_ARRAY,le,ne,Q.width,Q.height,te.depth,0,Ee,U,Q.data);M.layerUpdates.size>0&&M.clearLayerUpdates()}else{de&&pe&&t.texStorage2D(i.TEXTURE_2D,je,ne,ge[0].width,ge[0].height);for(let le=0,ze=ge.length;le<ze;le++)Q=ge[le],M.format!==Ln?Ee!==null?de?Oe&&t.compressedTexSubImage2D(i.TEXTURE_2D,le,0,0,Q.width,Q.height,Ee,Q.data):t.compressedTexImage2D(i.TEXTURE_2D,le,ne,Q.width,Q.height,0,Q.data):Ve("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):de?Oe&&t.texSubImage2D(i.TEXTURE_2D,le,0,0,Q.width,Q.height,Ee,U,Q.data):t.texImage2D(i.TEXTURE_2D,le,ne,Q.width,Q.height,0,Ee,U,Q.data)}else if(M.isDataArrayTexture)if(de){if(pe&&t.texStorage3D(i.TEXTURE_2D_ARRAY,je,ne,te.width,te.height,te.depth),Oe)if(M.layerUpdates.size>0){const le=wx(te.width,te.height,M.format,M.type);for(const ze of M.layerUpdates){const Ze=te.data.subarray(ze*le/te.data.BYTES_PER_ELEMENT,(ze+1)*le/te.data.BYTES_PER_ELEMENT);t.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,ze,te.width,te.height,1,Ee,U,Ze)}M.clearLayerUpdates()}else t.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,0,te.width,te.height,te.depth,Ee,U,te.data)}else t.texImage3D(i.TEXTURE_2D_ARRAY,0,ne,te.width,te.height,te.depth,0,Ee,U,te.data);else if(M.isData3DTexture)de?(pe&&t.texStorage3D(i.TEXTURE_3D,je,ne,te.width,te.height,te.depth),Oe&&t.texSubImage3D(i.TEXTURE_3D,0,0,0,0,te.width,te.height,te.depth,Ee,U,te.data)):t.texImage3D(i.TEXTURE_3D,0,ne,te.width,te.height,te.depth,0,Ee,U,te.data);else if(M.isFramebufferTexture){if(pe)if(de)t.texStorage2D(i.TEXTURE_2D,je,ne,te.width,te.height);else{let le=te.width,ze=te.height;for(let Ze=0;Ze<je;Ze++)t.texImage2D(i.TEXTURE_2D,Ze,ne,le,ze,0,Ee,U,null),le>>=1,ze>>=1}}else if(M.isHTMLTexture){if("texElementImage2D"in i){const le=i.canvas;if(le.hasAttribute("layoutsubtree")||le.setAttribute("layoutsubtree","true"),te.parentNode!==le){le.appendChild(te),u.add(M),le.onpaint=ze=>{const Ze=ze.changedElements;for(const De of u)Ze.includes(De.image)&&(De.needsUpdate=!0)},le.requestPaint();return}if(i.texElementImage2D.length===3)i.texElementImage2D(i.TEXTURE_2D,i.RGBA8,te);else{const Ze=i.RGBA,De=i.RGBA,ht=i.UNSIGNED_BYTE;i.texElementImage2D(i.TEXTURE_2D,0,Ze,De,ht,te)}i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE)}}else if(ge.length>0){if(de&&pe){const le=He(ge[0]);t.texStorage2D(i.TEXTURE_2D,je,ne,le.width,le.height)}for(let le=0,ze=ge.length;le<ze;le++)Q=ge[le],de?Oe&&t.texSubImage2D(i.TEXTURE_2D,le,0,0,Ee,U,Q):t.texImage2D(i.TEXTURE_2D,le,ne,Ee,U,Q);M.generateMipmaps=!1}else if(de){if(pe){const le=He(te);t.texStorage2D(i.TEXTURE_2D,je,ne,le.width,le.height)}Oe&&t.texSubImage2D(i.TEXTURE_2D,0,0,0,Ee,U,te)}else t.texImage2D(i.TEXTURE_2D,0,ne,Ee,U,te);S(M)&&M.mipmapsAutoUpdate===!0&&C(xe),ve.__version=fe.version,M.onUpdate&&M.onUpdate(M)}R.__version=M.version}function yt(R,M,Y){if(M.image.length!==6)return;const xe=nt(R,M),se=M.source;t.bindTexture(i.TEXTURE_CUBE_MAP,R.__webglTexture,i.TEXTURE0+Y);const fe=n.get(se);if(se.version!==fe.__version||xe===!0){t.activeTexture(i.TEXTURE0+Y);const ve=at.getPrimaries(at.workingColorSpace),ee=M.colorSpace===Ei?null:at.getPrimaries(M.colorSpace),te=M.colorSpace===Ei||ve===ee?i.NONE:i.BROWSER_DEFAULT_WEBGL;t.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,M.flipY),t.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,M.premultiplyAlpha),t.pixelStorei(i.UNPACK_ALIGNMENT,M.unpackAlignment),t.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,te);const Ee=M.isCompressedTexture||M.image[0].isCompressedTexture,U=M.image[0]&&M.image[0].isDataTexture,ne=[];for(let De=0;De<6;De++)!Ee&&!U?ne[De]=_(M.image[De],!0,s.maxCubemapSize):ne[De]=U?M.image[De].image:M.image[De],ne[De]=Ne(M,ne[De]);const Q=ne[0],ge=r.convert(M.format,M.colorSpace),de=r.convert(M.type);let pe=v(M.internalFormat,ge,de,M.normalized,M.colorSpace);const Oe=M.isVideoTexture!==!0,je=fe.__version===void 0||xe===!0,le=se.dataReady;let ze=A(M,Q);xt(i.TEXTURE_CUBE_MAP,M);let Ze;if(M.isDepthTexture){if(pe=p(M.format===Ci,M.type),je)if(Oe)t.texStorage2D(i.TEXTURE_CUBE_MAP,1,pe,Q.width,Q.height);else for(let De=0;De<6;De++)t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+De,0,pe,Q.width,Q.height,0,ge,de,null)}else if(Ee){Oe&&je&&t.texStorage2D(i.TEXTURE_CUBE_MAP,ze,pe,Q.width,Q.height);for(let De=0;De<6;De++){Ze=ne[De].mipmaps;for(let ht=0;ht<Ze.length;ht++){const Nt=Ze[ht];M.format!==Ln?ge!==null?Oe?le&&t.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+De,ht,0,0,Nt.width,Nt.height,ge,Nt.data):t.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+De,ht,pe,Nt.width,Nt.height,0,Nt.data):Ve("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):Oe?le&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+De,ht,0,0,Nt.width,Nt.height,ge,de,Nt.data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+De,ht,pe,Nt.width,Nt.height,0,ge,de,Nt.data)}}}else{if(Ze=M.mipmaps,Oe&&je){Ze.length>0&&ze++;const De=He(ne[0]);t.texStorage2D(i.TEXTURE_CUBE_MAP,ze,pe,De.width,De.height)}for(let De=0;De<6;De++)if(U){Oe?le&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+De,0,0,0,ne[De].width,ne[De].height,ge,de,ne[De].data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+De,0,pe,ne[De].width,ne[De].height,0,ge,de,ne[De].data);for(let ht=0;ht<Ze.length;ht++){const si=Ze[ht].image[De].image;Oe?le&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+De,ht+1,0,0,si.width,si.height,ge,de,si.data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+De,ht+1,pe,si.width,si.height,0,ge,de,si.data)}}else{Oe?le&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+De,0,0,0,ge,de,ne[De]):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+De,0,pe,ge,de,ne[De]);for(let ht=0;ht<Ze.length;ht++){const Nt=Ze[ht];Oe?le&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+De,ht+1,0,0,ge,de,Nt.image[De]):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+De,ht+1,pe,ge,de,Nt.image[De])}}}S(M)&&M.mipmapsAutoUpdate===!0&&C(i.TEXTURE_CUBE_MAP),fe.__version=se.version,M.onUpdate&&M.onUpdate(M)}R.__version=M.version}function I(R,M,Y,xe,se,fe){const ve=r.convert(Y.format,Y.colorSpace),ee=r.convert(Y.type),te=v(Y.internalFormat,ve,ee,Y.normalized,Y.colorSpace),Ee=n.get(M),U=n.get(Y);if(U.__renderTarget=M,!Ee.__hasExternalTextures){const ne=Math.max(1,M.width>>fe),Q=Math.max(1,M.height>>fe);se===i.TEXTURE_3D||se===i.TEXTURE_2D_ARRAY?t.texImage3D(se,fe,te,ne,Q,M.depth,0,ve,ee,null):t.texImage2D(se,fe,te,ne,Q,0,ve,ee,null)}t.bindFramebuffer(i.FRAMEBUFFER,R),ie(M)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,xe,se,U.__webglTexture,0,Ge(M)):(se===i.TEXTURE_2D||se>=i.TEXTURE_CUBE_MAP_POSITIVE_X&&se<=i.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&i.framebufferTexture2D(i.FRAMEBUFFER,xe,se,U.__webglTexture,fe),t.bindFramebuffer(i.FRAMEBUFFER,null)}function $(R,M,Y){if(i.bindRenderbuffer(i.RENDERBUFFER,R),M.depthBuffer){const xe=M.depthTexture,se=xe&&xe.isDepthTexture?xe.type:null,fe=p(M.stencilBuffer,se),ve=M.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;ie(M)?o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,Ge(M),fe,M.width,M.height):Y?i.renderbufferStorageMultisample(i.RENDERBUFFER,Ge(M),fe,M.width,M.height):i.renderbufferStorage(i.RENDERBUFFER,fe,M.width,M.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,ve,i.RENDERBUFFER,R)}else{const xe=M.textures;for(let se=0;se<xe.length;se++){const fe=xe[se],ve=r.convert(fe.format,fe.colorSpace),ee=r.convert(fe.type),te=v(fe.internalFormat,ve,ee,fe.normalized,fe.colorSpace);ie(M)?o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,Ge(M),te,M.width,M.height):Y?i.renderbufferStorageMultisample(i.RENDERBUFFER,Ge(M),te,M.width,M.height):i.renderbufferStorage(i.RENDERBUFFER,te,M.width,M.height)}}i.bindRenderbuffer(i.RENDERBUFFER,null)}function j(R,M,Y){const xe=M.isWebGLCubeRenderTarget===!0;if(t.bindFramebuffer(i.FRAMEBUFFER,R),!(M.depthTexture&&M.depthTexture.isDepthTexture))throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");const se=n.get(M.depthTexture);se.__renderTarget=M;const fe=xe?M.depthTexture.image[0]:M.depthTexture.image;(!se.__webglTexture||fe.width!==M.width||fe.height!==M.height)&&(fe.width=M.width,fe.height=M.height,M.depthTexture.needsUpdate=!0),xe?he(M.depthTexture,0):re(M.depthTexture,0);const ve=se.__webglTexture,ee=Ge(M),te=xe?i.TEXTURE_CUBE_MAP_POSITIVE_X+Y:i.TEXTURE_2D,Ee=M.depthTexture.format===Ci?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;if(M.depthTexture.format===Di)ie(M)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,Ee,te,ve,0,ee):i.framebufferTexture2D(i.FRAMEBUFFER,Ee,te,ve,0);else if(M.depthTexture.format===Ci)ie(M)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,Ee,te,ve,0,ee):i.framebufferTexture2D(i.FRAMEBUFFER,Ee,te,ve,0);else throw new Error("THREE.WebGLTextures: Unknown depthTexture format.")}function oe(R){const M=n.get(R),Y=R.isWebGLCubeRenderTarget===!0;if(M.__boundDepthTexture!==R.depthTexture){const xe=R.depthTexture;if(M.__depthDisposeCallback&&M.__depthDisposeCallback(),xe){const se=()=>{delete M.__boundDepthTexture,delete M.__depthDisposeCallback,xe.removeEventListener("dispose",se)};xe.addEventListener("dispose",se),M.__depthDisposeCallback=se}M.__boundDepthTexture=xe}if(R.depthTexture&&!M.__autoAllocateDepthBuffer)if(Y)for(let xe=0;xe<6;xe++)j(M.__webglFramebuffer[xe],R,xe);else R.texture.mipmaps.length>0?j(M.__webglFramebuffer[0],R,0):j(M.__webglFramebuffer,R,0);else if(Y){M.__webglDepthbuffer=[];for(let xe=0;xe<6;xe++)if(t.bindFramebuffer(i.FRAMEBUFFER,M.__webglFramebuffer[xe]),M.__webglDepthbuffer[xe]===void 0)M.__webglDepthbuffer[xe]=i.createRenderbuffer(),$(M.__webglDepthbuffer[xe],R,!1);else{const se=R.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,fe=M.__webglDepthbuffer[xe];i.bindRenderbuffer(i.RENDERBUFFER,fe),i.framebufferRenderbuffer(i.FRAMEBUFFER,se,i.RENDERBUFFER,fe)}}else if(R.texture.mipmaps.length>0?t.bindFramebuffer(i.FRAMEBUFFER,M.__webglFramebuffer[0]):t.bindFramebuffer(i.FRAMEBUFFER,M.__webglFramebuffer),M.__webglDepthbuffer===void 0)M.__webglDepthbuffer=i.createRenderbuffer(),$(M.__webglDepthbuffer,R,!1);else{const se=R.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,fe=M.__webglDepthbuffer;i.bindRenderbuffer(i.RENDERBUFFER,fe),i.framebufferRenderbuffer(i.FRAMEBUFFER,se,i.RENDERBUFFER,fe)}t.bindFramebuffer(i.FRAMEBUFFER,null)}function _e(R,M,Y){const xe=n.get(R);M!==void 0&&I(xe.__webglFramebuffer,R,R.texture,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,0),Y!==void 0&&oe(R)}function Se(R){const M=R.texture,Y=n.get(R),xe=n.get(M);R.addEventListener("dispose",w),B(R);const se=R.textures,fe=R.isWebGLCubeRenderTarget===!0,ve=se.length>1;if(ve||(xe.__webglTexture===void 0&&(xe.__webglTexture=i.createTexture()),xe.__version=M.version,a.memory.textures++),fe){Y.__webglFramebuffer=[];for(let ee=0;ee<6;ee++)if(M.mipmaps.length>0){Y.__webglFramebuffer[ee]=[];for(let te=0;te<M.mipmaps.length;te++)Y.__webglFramebuffer[ee][te]=i.createFramebuffer()}else Y.__webglFramebuffer[ee]=i.createFramebuffer()}else{if(M.mipmaps.length>0){Y.__webglFramebuffer=[];for(let ee=0;ee<M.mipmaps.length;ee++)Y.__webglFramebuffer[ee]=i.createFramebuffer()}else Y.__webglFramebuffer=i.createFramebuffer();if(ve)for(let ee=0,te=se.length;ee<te;ee++){const Ee=n.get(se[ee]);Ee.__webglTexture===void 0&&(Ee.__webglTexture=i.createTexture(),a.memory.textures++)}if(R.samples>0&&ie(R)===!1){Y.__webglMultisampledFramebuffer=i.createFramebuffer(),Y.__webglColorRenderbuffer=[],t.bindFramebuffer(i.FRAMEBUFFER,Y.__webglMultisampledFramebuffer);for(let ee=0;ee<se.length;ee++){const te=se[ee];Y.__webglColorRenderbuffer[ee]=i.createRenderbuffer(),i.bindRenderbuffer(i.RENDERBUFFER,Y.__webglColorRenderbuffer[ee]);const Ee=r.convert(te.format,te.colorSpace),U=r.convert(te.type),ne=v(te.internalFormat,Ee,U,te.normalized,te.colorSpace,R.isXRRenderTarget===!0),Q=Ge(R);i.renderbufferStorageMultisample(i.RENDERBUFFER,Q,ne,R.width,R.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+ee,i.RENDERBUFFER,Y.__webglColorRenderbuffer[ee])}i.bindRenderbuffer(i.RENDERBUFFER,null),R.depthBuffer&&(Y.__webglDepthRenderbuffer=i.createRenderbuffer(),$(Y.__webglDepthRenderbuffer,R,!0)),t.bindFramebuffer(i.FRAMEBUFFER,null)}}if(fe){t.bindTexture(i.TEXTURE_CUBE_MAP,xe.__webglTexture),xt(i.TEXTURE_CUBE_MAP,M);for(let ee=0;ee<6;ee++)if(M.mipmaps.length>0)for(let te=0;te<M.mipmaps.length;te++)I(Y.__webglFramebuffer[ee][te],R,M,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+ee,te);else I(Y.__webglFramebuffer[ee],R,M,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+ee,0);S(M)?C(i.TEXTURE_CUBE_MAP):M.mipmaps.length>0&&i.texParameteri(i.TEXTURE_CUBE_MAP,i.TEXTURE_MAX_LEVEL,M.mipmaps.length-1),t.unbindTexture()}else if(ve){for(let ee=0,te=se.length;ee<te;ee++){const Ee=se[ee],U=n.get(Ee);let ne=i.TEXTURE_2D;(R.isWebGL3DRenderTarget||R.isWebGLArrayRenderTarget)&&(ne=R.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),t.bindTexture(ne,U.__webglTexture),xt(ne,Ee),I(Y.__webglFramebuffer,R,Ee,i.COLOR_ATTACHMENT0+ee,ne,0),S(Ee)&&C(ne)}t.unbindTexture()}else{let ee=i.TEXTURE_2D;if((R.isWebGL3DRenderTarget||R.isWebGLArrayRenderTarget)&&(ee=R.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),t.bindTexture(ee,xe.__webglTexture),xt(ee,M),M.mipmaps.length>0)for(let te=0;te<M.mipmaps.length;te++)I(Y.__webglFramebuffer[te],R,M,i.COLOR_ATTACHMENT0,ee,te);else I(Y.__webglFramebuffer,R,M,i.COLOR_ATTACHMENT0,ee,0);S(M)?C(ee):M.mipmaps.length>0&&i.texParameteri(ee,i.TEXTURE_MAX_LEVEL,M.mipmaps.length-1),t.unbindTexture()}R.depthBuffer&&oe(R)}function N(R){const M=R.textures;for(let Y=0,xe=M.length;Y<xe;Y++){const se=M[Y];if(S(se)&&se.mipmapsAutoUpdate===!0){const fe=D(R),ve=n.get(se).__webglTexture;t.bindTexture(fe,ve),C(fe),t.unbindTexture()}}}const Le=[];function be(R){if(R.samples>0){if(ie(R)===!1){const M=R.textures,Y=R.width,xe=R.height;let se=i.COLOR_BUFFER_BIT;const fe=R.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,ve=n.get(R),ee=M.length>1;if(ee)for(let Ee=0;Ee<M.length;Ee++)t.bindFramebuffer(i.FRAMEBUFFER,ve.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+Ee,i.RENDERBUFFER,null),t.bindFramebuffer(i.FRAMEBUFFER,ve.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+Ee,i.TEXTURE_2D,null,0);t.bindFramebuffer(i.READ_FRAMEBUFFER,ve.__webglMultisampledFramebuffer),R.texture.mipmaps.length>0?t.bindFramebuffer(i.DRAW_FRAMEBUFFER,ve.__webglFramebuffer[0]):t.bindFramebuffer(i.DRAW_FRAMEBUFFER,ve.__webglFramebuffer);for(let Ee=0;Ee<M.length;Ee++){if(R.resolveDepthBuffer&&(R.depthBuffer&&(se|=i.DEPTH_BUFFER_BIT),R.stencilBuffer&&R.resolveStencilBuffer&&(se|=i.STENCIL_BUFFER_BIT)),ee){i.framebufferRenderbuffer(i.READ_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.RENDERBUFFER,ve.__webglColorRenderbuffer[Ee]);const U=n.get(M[Ee]).__webglTexture;i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,U,0)}i.blitFramebuffer(0,0,Y,xe,0,0,Y,xe,se,i.NEAREST),x===!0&&(Le.length=0,Le.push(i.COLOR_ATTACHMENT0+Ee),R.depthBuffer&&R.storeMultisampledDepthBuffer===!1&&Le.push(fe),i.invalidateFramebuffer(i.READ_FRAMEBUFFER,Le))}if(t.bindFramebuffer(i.READ_FRAMEBUFFER,null),t.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),ee)for(let Ee=0;Ee<M.length;Ee++){t.bindFramebuffer(i.FRAMEBUFFER,ve.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+Ee,i.RENDERBUFFER,ve.__webglColorRenderbuffer[Ee]);const U=n.get(M[Ee]).__webglTexture;t.bindFramebuffer(i.FRAMEBUFFER,ve.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+Ee,i.TEXTURE_2D,U,0)}t.bindFramebuffer(i.DRAW_FRAMEBUFFER,ve.__webglMultisampledFramebuffer)}else if(R.depthBuffer&&R.storeMultisampledDepthBuffer===!1&&x){const M=R.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,[M])}}}function Ge(R){return Math.min(s.maxSamples,R.samples)}function ie(R){const M=n.get(R);return R.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&M.__useRenderToTexture!==!1}function qe(R){const M=a.render.frame;d.get(R)!==M&&(d.set(R,M),R.update())}function Ne(R,M){const Y=R.colorSpace,xe=R.format,se=R.type;return R.isCompressedTexture===!0||R.isVideoTexture===!0||Y!==Zr&&Y!==Ei&&(at.getTransfer(Y)===ft?(xe!==Ln||se!==xn)&&Ve("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):dt("WebGLTextures: Unsupported texture color space:",Y)),M}function He(R){return typeof HTMLImageElement<"u"&&R instanceof HTMLImageElement?(c.width=R.naturalWidth||R.width,c.height=R.naturalHeight||R.height):typeof VideoFrame<"u"&&R instanceof VideoFrame?(c.width=R.displayWidth,c.height=R.displayHeight):(c.width=R.width,c.height=R.height),c}this.allocateTextureUnit=ue,this.resetTextureUnits=W,this.getTextureUnits=V,this.setTextureUnits=ae,this.setTexture2D=re,this.setTexture2DArray=ce,this.setTexture3D=Ce,this.setTextureCube=he,this.rebindTextures=_e,this.setupRenderTarget=Se,this.updateRenderTargetMipmap=N,this.updateMultisampleRenderTarget=be,this.setupDepthRenderbuffer=oe,this.setupFrameBufferTexture=I,this.useMultisampledRTT=ie,this.dispose=k}function gE(i,e){function t(n,s=Ei){let r;const a=at.getTransfer(s);if(n===xn)return i.UNSIGNED_BYTE;if(n===u0)return i.UNSIGNED_SHORT_4_4_4_4;if(n===h0)return i.UNSIGNED_SHORT_5_5_5_1;if(n===Rc)return i.UNSIGNED_INT_5_9_9_9_REV;if(n===Pc)return i.UNSIGNED_INT_10F_11F_11F_REV;if(n===wc)return i.BYTE;if(n===Tc)return i.SHORT;if(n===tr)return i.UNSIGNED_SHORT;if(n===d0)return i.INT;if(n===Un)return i.UNSIGNED_INT;if(n===Pn)return i.FLOAT;if(n===On)return i.HALF_FLOAT;if(n===Lc)return i.ALPHA;if(n===kc)return i.RGB;if(n===Ln)return i.RGBA;if(n===Di)return i.DEPTH_COMPONENT;if(n===Ci)return i.DEPTH_STENCIL;if(n===Ic)return i.RED;if(n===f0)return i.RED_INTEGER;if(n===Oi)return i.RG;if(n===p0)return i.RG_INTEGER;if(n===m0)return i.RGBA_INTEGER;if(n===Or||n===zr||n===Hr||n===Gr)if(a===ft)if(r=e.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===Or)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===zr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===Hr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===Gr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=e.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===Or)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===zr)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===Hr)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===Gr)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===mo||n===Eo||n===go||n===Ao)if(r=e.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===mo)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===Eo)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===go)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===Ao)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===Co||n===_o||n===vo||n===Bo||n===Do||n===Kr||n===yo)if(r=e.get("WEBGL_compressed_texture_etc"),r!==null){if(n===Co||n===_o)return a===ft?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===vo)return a===ft?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC;if(n===Bo)return r.COMPRESSED_R11_EAC;if(n===Do)return r.COMPRESSED_SIGNED_R11_EAC;if(n===Kr)return r.COMPRESSED_RG11_EAC;if(n===yo)return r.COMPRESSED_SIGNED_RG11_EAC}else return null;if(n===Mo||n===Fo||n===bo||n===So||n===wo||n===To||n===Ro||n===Po||n===Lo||n===ko||n===Io||n===No||n===Uo||n===Oo)if(r=e.get("WEBGL_compressed_texture_astc"),r!==null){if(n===Mo)return a===ft?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===Fo)return a===ft?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===bo)return a===ft?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===So)return a===ft?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===wo)return a===ft?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===To)return a===ft?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===Ro)return a===ft?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===Po)return a===ft?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===Lo)return a===ft?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===ko)return a===ft?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===Io)return a===ft?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===No)return a===ft?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===Uo)return a===ft?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===Oo)return a===ft?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===zo||n===Ho||n===Go)if(r=e.get("EXT_texture_compression_bptc"),r!==null){if(n===zo)return a===ft?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===Ho)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===Go)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===Vo||n===Wo||n===Jr||n===$o)if(r=e.get("EXT_texture_compression_rgtc"),r!==null){if(n===Vo)return r.COMPRESSED_RED_RGTC1_EXT;if(n===Wo)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===Jr)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===$o)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===gs?i.UNSIGNED_INT_24_8:i[n]!==void 0?i[n]:null}return{convert:t}}const AE=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,CE=`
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

}`;class _E{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){const n=new Jc(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){const t=e.cameras[0].viewport,n=new zi({vertexShader:AE,fragmentShader:CE,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new We(new Cs(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}}class vE extends Wi{constructor(e,t){super();const n=this;let s=null,r=1,a=null,o="local-floor",x=1,c=null,d=null,u=null,l=null,f=null,E=null;const g=typeof XRWebGLBinding<"u",h=new _E,m={},_=t.getContextAttributes();let S=null,C=null;const D=[],v=[],p=new Je;let A=null,B=null;const y=new jt;y.viewport=new Dt;const F=new jt;F.viewport=new Dt;const w=[y,F],P=new wu;let T=null,k=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(H){let re=D[H];return re===void 0&&(re=new Pa,D[H]=re),re.getTargetRaySpace()},this.getControllerGrip=function(H){let re=D[H];return re===void 0&&(re=new Pa,D[H]=re),re.getGripSpace()},this.getHand=function(H){let re=D[H];return re===void 0&&(re=new Pa,D[H]=re),re.getHandSpace()};function z(H){const re=v.indexOf(H.inputSource);if(re===-1)return;const ce=D[re];ce!==void 0&&(ce.update(H.inputSource,H.frame,c||a),ce.dispatchEvent({type:H.type,data:H.inputSource}))}function L(){s.removeEventListener("select",z),s.removeEventListener("selectstart",z),s.removeEventListener("selectend",z),s.removeEventListener("squeeze",z),s.removeEventListener("squeezestart",z),s.removeEventListener("squeezeend",z),s.removeEventListener("end",L),s.removeEventListener("inputsourceschange",J);for(let H=0;H<D.length;H++){const re=v[H];re!==null&&(v[H]=null,D[H].disconnect(re))}T=null,k=null,h.reset();for(const H in m)delete m[H];if(e.setRenderTarget(S),f=null,l=null,u=null,s=null,C=null,ue.stop(),n.isPresenting=!1,e.setPixelRatio(A),e.setSize(p.width,p.height,!1),B!==null){const H=B.camera;H.fov=B.fov,H.zoom=B.zoom,H.updateProjectionMatrix(),B=null}n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(H){r=H,n.isPresenting===!0&&Ve("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(H){o=H,n.isPresenting===!0&&Ve("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(H){c=H},this.getBaseLayer=function(){return l!==null?l:f},this.getBinding=function(){return u===null&&g&&(u=new XRWebGLBinding(s,t)),u},this.getFrame=function(){return E},this.getSession=function(){return s},this.setSession=async function(H){if(s=H,s!==null){if(S=e.getRenderTarget(),s.addEventListener("select",z),s.addEventListener("selectstart",z),s.addEventListener("selectend",z),s.addEventListener("squeeze",z),s.addEventListener("squeezestart",z),s.addEventListener("squeezeend",z),s.addEventListener("end",L),s.addEventListener("inputsourceschange",J),_.xrCompatible!==!0&&await t.makeXRCompatible(),A=e.getPixelRatio(),e.getSize(p),g&&"createProjectionLayer"in XRWebGLBinding.prototype){let ce=null,Ce=null,he=null;_.depth&&(he=_.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,ce=_.stencil?Ci:Di,Ce=_.stencil?gs:Un);const we={colorFormat:t.RGBA8,depthFormat:he,scaleFactor:r};u=this.getBinding(),l=u.createProjectionLayer(we),s.updateRenderState({layers:[l]}),e.setPixelRatio(1),e.setSize(l.textureWidth,l.textureHeight,!1),C=new Nn(l.textureWidth,l.textureHeight,{format:Ln,type:xn,depthTexture:new As(l.textureWidth,l.textureHeight,Ce,void 0,void 0,void 0,void 0,void 0,void 0,ce),stencilBuffer:_.stencil,colorSpace:e.outputColorSpace,samples:_.antialias?4:0,resolveDepthBuffer:l.ignoreDepthValues===!1,resolveStencilBuffer:l.ignoreDepthValues===!1,storeMultisampledDepthBuffer:l.ignoreDepthValues===!1,storeMultisampledStencilBuffer:l.ignoreDepthValues===!1})}else{const ce={antialias:_.antialias,alpha:!0,depth:_.depth,stencil:_.stencil,framebufferScaleFactor:r};f=new XRWebGLLayer(s,t,ce),s.updateRenderState({baseLayer:f}),e.setPixelRatio(1),e.setSize(f.framebufferWidth,f.framebufferHeight,!1),C=new Nn(f.framebufferWidth,f.framebufferHeight,{format:Ln,type:xn,colorSpace:e.outputColorSpace,stencilBuffer:_.stencil,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}C.isXRRenderTarget=!0,this.setFoveation(x),c=null,a=await s.requestReferenceSpace(o),ue.setContext(s),ue.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return h.getDepthTexture()};function J(H){for(let re=0;re<H.removed.length;re++){const ce=H.removed[re],Ce=v.indexOf(ce);Ce>=0&&(v[Ce]=null,D[Ce].disconnect(ce))}for(let re=0;re<H.added.length;re++){const ce=H.added[re];let Ce=v.indexOf(ce);if(Ce===-1){for(let we=0;we<D.length;we++)if(we>=v.length){v.push(ce),Ce=we;break}else if(v[we]===null){v[we]=ce,Ce=we;break}if(Ce===-1)break}const he=D[Ce];he&&he.connect(ce)}}function X(H,re){re===null?H.matrixWorld.copy(H.matrix):H.matrixWorld.multiplyMatrices(re.matrixWorld,H.matrix),H.matrixWorldInverse.copy(H.matrixWorld).invert()}this.updateCamera=function(H){if(s===null)return;let re=H.near,ce=H.far;h.texture!==null&&(h.depthNear>0&&(re=h.depthNear),h.depthFar>0&&(ce=h.depthFar)),P.near=F.near=y.near=re,P.far=F.far=y.far=ce,(T!==P.near||k!==P.far)&&(s.updateRenderState({depthNear:P.near,depthFar:P.far}),T=P.near,k=P.far),P.layers.mask=H.layers.mask|6,y.layers.mask=P.layers.mask&-5,F.layers.mask=P.layers.mask&-3;const Ce=H.parent,he=P.cameras;X(P,Ce);for(let we=0;we<he.length;we++)X(he[we],Ce);P.projectionMatrix.copy(y.projectionMatrix),P.projectionMatrixInverse.copy(y.projectionMatrixInverse),B===null&&H.isPerspectiveCamera&&(B={camera:H,fov:H.fov,zoom:H.zoom}),W(H,P,Ce)};function W(H,re,ce){ce===null?H.matrix.copy(re.matrixWorld):(H.matrix.copy(ce.matrixWorld),H.matrix.invert(),H.matrix.multiply(re.matrixWorld)),H.matrix.decompose(H.position,H.quaternion,H.scale),H.updateMatrixWorld(!0),H.projectionMatrix.copy(re.projectionMatrix),H.projectionMatrixInverse.copy(re.projectionMatrixInverse),H.isPerspectiveCamera&&(H.fov=ea*2*Math.atan(1/H.projectionMatrix.elements[5]),H.zoom=1)}this.getCamera=function(){return P},this.getFoveation=function(){if(!(l===null&&f===null))return x},this.setFoveation=function(H){x=H,l!==null&&(l.fixedFoveation=H),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=H)},this.hasDepthSensing=function(){return h.texture!==null},this.getDepthSensingMesh=function(){return h.getMesh(P)},this.getCameraTexture=function(H){return m[H]};let V=null;function ae(H,re){if(d=re.getViewerPose(c||a),E=re,d!==null){const ce=d.views;f!==null&&(e.setRenderTargetFramebuffer(C,f.framebuffer),e.setRenderTarget(C));let Ce=!1;ce.length!==P.cameras.length&&(P.cameras.length=0,Ce=!0);for(let Ue=0;Ue<ce.length;Ue++){const xt=ce[Ue];let nt=null;if(f!==null)nt=f.getViewport(xt);else{const pt=u.getViewSubImage(l,xt);nt=pt.viewport,Ue===0&&(e.setRenderTargetTextures(C,pt.colorTexture,pt.depthStencilTexture),e.setRenderTarget(C))}let Xe=w[Ue];Xe===void 0&&(Xe=new jt,Xe.layers.enable(Ue),Xe.viewport=new Dt,w[Ue]=Xe),Xe.matrix.fromArray(xt.transform.matrix),Xe.matrix.decompose(Xe.position,Xe.quaternion,Xe.scale),Xe.projectionMatrix.fromArray(xt.projectionMatrix),Xe.projectionMatrixInverse.copy(Xe.projectionMatrix).invert(),Xe.viewport.set(nt.x,nt.y,nt.width,nt.height),Ue===0&&(P.matrix.copy(Xe.matrix),P.matrix.decompose(P.position,P.quaternion,P.scale)),Ce===!0&&P.cameras.push(Xe)}const he=s.enabledFeatures;if(he&&he.includes("depth-sensing")&&s.depthUsage=="gpu-optimized"&&g){u=n.getBinding();const Ue=u.getDepthInformation(ce[0]);Ue&&Ue.isValid&&Ue.texture&&h.init(Ue,s.renderState)}if(he&&he.includes("camera-access")&&g){e.state.unbindTexture(),u=n.getBinding();for(let Ue=0;Ue<ce.length;Ue++){const xt=ce[Ue].camera;if(xt){let nt=m[xt];nt||(nt=new Jc,m[xt]=nt);const Xe=u.getCameraImage(xt);nt.sourceTexture=Xe}}}}for(let ce=0;ce<D.length;ce++){const Ce=v[ce],he=D[ce];Ce!==null&&he!==void 0&&he.update(Ce,re,c||a)}V&&V(H,re),re.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:re}),E=null}const ue=new il;ue.setAnimationLoop(ae),this.setAnimationLoop=function(H){V=H},this.dispose=function(){}}}const BE=new vt,hl=new $e;hl.set(-1,0,0,0,1,0,0,0,1);function DE(i,e){function t(h,m){h.matrixAutoUpdate===!0&&h.updateMatrix(),m.value.copy(h.matrix)}function n(h,m){m.color.getRGB(h.fogColor.value,Zc(i)),m.isFog?(h.fogNear.value=m.near,h.fogFar.value=m.far):m.isFogExp2&&(h.fogDensity.value=m.density)}function s(h,m,_,S,C){m.isNodeMaterial?m.uniformsNeedUpdate=!1:m.isMeshBasicMaterial?r(h,m):m.isMeshLambertMaterial?(r(h,m),m.envMap&&(h.envMapIntensity.value=m.envMapIntensity)):m.isMeshToonMaterial?(r(h,m),u(h,m)):m.isMeshPhongMaterial?(r(h,m),d(h,m),m.envMap&&(h.envMapIntensity.value=m.envMapIntensity)):m.isMeshStandardMaterial?(r(h,m),l(h,m),m.isMeshPhysicalMaterial&&f(h,m,C)):m.isMeshMatcapMaterial?(r(h,m),E(h,m)):m.isMeshDepthMaterial?r(h,m):m.isMeshDistanceMaterial?(r(h,m),g(h,m)):m.isMeshNormalMaterial?r(h,m):m.isLineBasicMaterial?(a(h,m),m.isLineDashedMaterial&&o(h,m)):m.isPointsMaterial?x(h,m,_,S):m.isSpriteMaterial?c(h,m):m.isShadowMaterial?(h.color.value.copy(m.color),h.opacity.value=m.opacity):m.isShaderMaterial&&(m.uniformsNeedUpdate=!1)}function r(h,m){h.opacity.value=m.opacity,m.color&&h.diffuse.value.copy(m.color),m.emissive&&h.emissive.value.copy(m.emissive).multiplyScalar(m.emissiveIntensity),m.map&&(h.map.value=m.map,t(m.map,h.mapTransform)),m.alphaMap&&(h.alphaMap.value=m.alphaMap,t(m.alphaMap,h.alphaMapTransform)),m.bumpMap&&(h.bumpMap.value=m.bumpMap,t(m.bumpMap,h.bumpMapTransform),h.bumpScale.value=m.bumpScale,m.side===en&&(h.bumpScale.value*=-1)),m.normalMap&&(h.normalMap.value=m.normalMap,t(m.normalMap,h.normalMapTransform),h.normalScale.value.copy(m.normalScale),m.side===en&&h.normalScale.value.negate()),m.displacementMap&&(h.displacementMap.value=m.displacementMap,t(m.displacementMap,h.displacementMapTransform),h.displacementScale.value=m.displacementScale,h.displacementBias.value=m.displacementBias),m.emissiveMap&&(h.emissiveMap.value=m.emissiveMap,t(m.emissiveMap,h.emissiveMapTransform)),m.specularMap&&(h.specularMap.value=m.specularMap,t(m.specularMap,h.specularMapTransform)),m.alphaTest>0&&(h.alphaTest.value=m.alphaTest);const _=e.get(m),S=_.envMap,C=_.envMapRotation;S&&(h.envMap.value=S,h.envMapRotation.value.setFromMatrix4(BE.makeRotationFromEuler(C)).transpose(),S.isCubeTexture&&S.isRenderTargetTexture===!1&&h.envMapRotation.value.premultiply(hl),h.reflectivity.value=m.reflectivity,h.ior.value=m.ior,h.refractionRatio.value=m.refractionRatio),m.lightMap&&(h.lightMap.value=m.lightMap,h.lightMapIntensity.value=m.lightMapIntensity,t(m.lightMap,h.lightMapTransform)),m.aoMap&&(h.aoMap.value=m.aoMap,h.aoMapIntensity.value=m.aoMapIntensity,t(m.aoMap,h.aoMapTransform))}function a(h,m){h.diffuse.value.copy(m.color),h.opacity.value=m.opacity,m.map&&(h.map.value=m.map,t(m.map,h.mapTransform))}function o(h,m){h.dashSize.value=m.dashSize,h.totalSize.value=m.dashSize+m.gapSize,h.scale.value=m.scale}function x(h,m,_,S){h.diffuse.value.copy(m.color),h.opacity.value=m.opacity,h.size.value=m.size*_,h.scale.value=S*.5,m.map&&(h.map.value=m.map,t(m.map,h.uvTransform)),m.alphaMap&&(h.alphaMap.value=m.alphaMap,t(m.alphaMap,h.alphaMapTransform)),m.alphaTest>0&&(h.alphaTest.value=m.alphaTest)}function c(h,m){h.diffuse.value.copy(m.color),h.opacity.value=m.opacity,h.rotation.value=m.rotation,m.map&&(h.map.value=m.map,t(m.map,h.mapTransform)),m.alphaMap&&(h.alphaMap.value=m.alphaMap,t(m.alphaMap,h.alphaMapTransform)),m.alphaTest>0&&(h.alphaTest.value=m.alphaTest)}function d(h,m){h.specular.value.copy(m.specular),h.shininess.value=Math.max(m.shininess,1e-4)}function u(h,m){m.gradientMap&&(h.gradientMap.value=m.gradientMap)}function l(h,m){h.metalness.value=m.metalness,m.metalnessMap&&(h.metalnessMap.value=m.metalnessMap,t(m.metalnessMap,h.metalnessMapTransform)),h.roughness.value=m.roughness,m.roughnessMap&&(h.roughnessMap.value=m.roughnessMap,t(m.roughnessMap,h.roughnessMapTransform)),m.envMap&&(h.envMapIntensity.value=m.envMapIntensity)}function f(h,m,_){h.ior.value=m.ior,m.diffuseRoughness>0&&(h.diffuseRoughness.value=m.diffuseRoughness,m.diffuseRoughnessMap&&(h.diffuseRoughnessMap.value=m.diffuseRoughnessMap,t(m.diffuseRoughnessMap,h.diffuseRoughnessMapTransform))),m.sheen>0&&(h.sheenColor.value.copy(m.sheenColor).multiplyScalar(m.sheen),h.sheenRoughness.value=m.sheenRoughness,m.sheenColorMap&&(h.sheenColorMap.value=m.sheenColorMap,t(m.sheenColorMap,h.sheenColorMapTransform)),m.sheenRoughnessMap&&(h.sheenRoughnessMap.value=m.sheenRoughnessMap,t(m.sheenRoughnessMap,h.sheenRoughnessMapTransform))),m.clearcoat>0&&(h.clearcoat.value=m.clearcoat,h.clearcoatRoughness.value=m.clearcoatRoughness,m.clearcoatMap&&(h.clearcoatMap.value=m.clearcoatMap,t(m.clearcoatMap,h.clearcoatMapTransform)),m.clearcoatRoughnessMap&&(h.clearcoatRoughnessMap.value=m.clearcoatRoughnessMap,t(m.clearcoatRoughnessMap,h.clearcoatRoughnessMapTransform)),m.clearcoatNormalMap&&(h.clearcoatNormalMap.value=m.clearcoatNormalMap,t(m.clearcoatNormalMap,h.clearcoatNormalMapTransform),h.clearcoatNormalScale.value.copy(m.clearcoatNormalScale),m.side===en&&h.clearcoatNormalScale.value.negate())),m.dispersion>0&&(h.dispersion.value=m.dispersion),m.retroreflectivity>0&&(h.retroreflectivity.value=m.retroreflectivity),m.iridescence>0&&(h.iridescence.value=m.iridescence,h.iridescenceIOR.value=m.iridescenceIOR,h.iridescenceThicknessMinimum.value=m.iridescenceThicknessMinimum,h.iridescenceThicknessMaximum.value=m.iridescenceThicknessMaximum,m.iridescenceMap&&(h.iridescenceMap.value=m.iridescenceMap,t(m.iridescenceMap,h.iridescenceMapTransform)),m.iridescenceThicknessMap&&(h.iridescenceThicknessMap.value=m.iridescenceThicknessMap,t(m.iridescenceThicknessMap,h.iridescenceThicknessMapTransform))),m.transmission>0&&(h.transmission.value=m.transmission,h.transmissionSamplerMap.value=_.texture,h.transmissionSamplerSize.value.set(_.width,_.height),m.transmissionMap&&(h.transmissionMap.value=m.transmissionMap,t(m.transmissionMap,h.transmissionMapTransform)),h.thickness.value=m.thickness,m.thicknessMap&&(h.thicknessMap.value=m.thicknessMap,t(m.thicknessMap,h.thicknessMapTransform)),h.attenuationDistance.value=m.attenuationDistance,h.attenuationColor.value.copy(m.attenuationColor)),m.anisotropy>0&&(h.anisotropyVector.value.set(m.anisotropy*Math.cos(m.anisotropyRotation),m.anisotropy*Math.sin(m.anisotropyRotation)),m.anisotropyMap&&(h.anisotropyMap.value=m.anisotropyMap,t(m.anisotropyMap,h.anisotropyMapTransform))),h.specularIntensity.value=m.specularIntensity,h.specularColor.value.copy(m.specularColor),m.specularColorMap&&(h.specularColorMap.value=m.specularColorMap,t(m.specularColorMap,h.specularColorMapTransform)),m.specularIntensityMap&&(h.specularIntensityMap.value=m.specularIntensityMap,t(m.specularIntensityMap,h.specularIntensityMapTransform))}function E(h,m){m.matcap&&(h.matcap.value=m.matcap)}function g(h,m){const _=e.get(m).light;h.referencePosition.value.setFromMatrixPosition(_.matrixWorld),h.nearDistance.value=_.shadow.camera.near,h.farDistance.value=_.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:s}}function yE(i,e,t,n){let s={},r={};function a(_,S){const C=S.program;n.uniformBlockBinding(_,C,s[_.id])}function o(_,S){let C=s[_.id];C===void 0&&(E(_),C=x(_),s[_.id]=C,_.addEventListener("dispose",h));const D=S.program;n.updateUBOMapping(_,D);const v=e.render.frame;r[_.id]!==v&&(c(_),r[_.id]=v)}function x(_){const S=i.createBuffer(),C=_.__size,D=_.usage;return i.bindBuffer(i.UNIFORM_BUFFER,S),i.bufferData(i.UNIFORM_BUFFER,C,D),i.bindBuffer(i.UNIFORM_BUFFER,null),S}function c(_){const S=s[_.id],C=_.uniforms,D=_.__cache;i.bindBuffer(i.UNIFORM_BUFFER,S);for(let v=0,p=C.length;v<p;v++){const A=C[v];if(Array.isArray(A))for(let B=0,y=A.length;B<y;B++)d(A[B],v,B,D);else d(A,v,0,D)}i.bindBuffer(i.UNIFORM_BUFFER,null)}function d(_,S,C,D){if(l(_,S,C,D)===!0){const v=_.__offset,p=_.value;if(Array.isArray(p)){let A=0;for(let B=0;B<p.length;B++){const y=p[B],F=g(y,!0);u(y,_.__data,A),A+=F.storage/Float32Array.BYTES_PER_ELEMENT}}else u(p,_.__data,0);i.bufferSubData(i.UNIFORM_BUFFER,v,_.__data)}}function u(_,S,C){typeof _=="number"||typeof _=="boolean"?S[C]=_:_.isMatrix3?(S[C]=_.elements[0],S[C+1]=_.elements[1],S[C+2]=_.elements[2],S[C+3]=0,S[C+4]=_.elements[3],S[C+5]=_.elements[4],S[C+6]=_.elements[5],S[C+7]=0,S[C+8]=_.elements[6],S[C+9]=_.elements[7],S[C+10]=_.elements[8],S[C+11]=0):ArrayBuffer.isView(_)?S.set(_.subarray(0,S.length-C),C):_.toArray(S,C)}function l(_,S,C,D){const v=_.value,p=S+"_"+C;if(Array.isArray(v)){D[p]===void 0&&(D[p]=[]);const A=D[p];let B=!1;for(let y=0;y<v.length;y++)f(v[y],A,y)===!0&&(B=!0);return B}return f(v,D,p)}function f(_,S,C){if(S[C]===void 0)return typeof _=="number"||typeof _=="boolean"?S[C]=_:ArrayBuffer.isView(_)?S[C]=_.slice():S[C]=_.clone(),!0;{const D=S[C];if(typeof _=="number"||typeof _=="boolean"){if(D!==_)return S[C]=_,!0}else{if(ArrayBuffer.isView(_))return!0;if(D.equals(_)===!1)return D.copy(_),!0}}return!1}function E(_){const S=_.uniforms;let C=0;const D=16;for(let p=0,A=S.length;p<A;p++){const B=Array.isArray(S[p])?S[p]:[S[p]];for(let y=0,F=B.length;y<F;y++){const w=B[y],P=Array.isArray(w.value)?w.value:[w.value],T=Array.isArray(S[p])||Array.isArray(w.value);let k=C;for(let L=0,J=P.length;L<J;L++){const X=P[L],W=g(X,T),V=C%D,ae=V%W.boundary,ue=V+ae;C+=ae,ue!==0&&D-ue<W.storage&&(C+=D-ue),L===0&&(k=C),C+=W.storage}const z=w.type==="int"?Int32Array:w.type==="uint"?Uint32Array:Float32Array;w.__data=new z((C-k)/Float32Array.BYTES_PER_ELEMENT),w.__offset=k}}const v=C%D;return v>0&&(C+=D-v),_.__size=C,_.__cache={},this}function g(_,S){const C={boundary:0,storage:0};return typeof _=="number"||typeof _=="boolean"?(C.boundary=4,C.storage=4):_.isVector2?(C.boundary=8,C.storage=8):_.isVector3||_.isColor?(C.boundary=16,C.storage=12):_.isVector4?(C.boundary=16,C.storage=16):_.isMatrix3?(C.boundary=16,C.storage=48):_.isMatrix4?(C.boundary=16,C.storage=64):_.isTexture?Ve("WebGLRenderer: Texture samplers can not be part of an uniforms group."):ArrayBuffer.isView(_)?(C.boundary=16,C.storage=_.byteLength):Ve("WebGLRenderer: Unsupported uniform value type.",_),S===!0&&(C.boundary=16,C.storage=Math.ceil(C.storage/16)*16),C}function h(_){const S=_.target;S.removeEventListener("dispose",h),i.deleteBuffer(s[S.id]),delete s[S.id],delete r[S.id]}function m(){for(const _ in s)i.deleteBuffer(s[_]);s={},r={}}return{bind:a,update:o,dispose:m}}const ME=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]);let Tn=null;function FE(){return Tn===null&&(Tn=new Eu(ME,16,16,Oi,On),Tn.name="DFG_LUT",Tn.minFilter=sn,Tn.magFilter=sn,Tn.wrapS=Zn,Tn.wrapT=Zn,Tn.generateMipmaps=!1,Tn.needsUpdate=!0),Tn}class M0{constructor(e={}){const{canvas:t=Wd(),context:n=null,depth:s=!0,stencil:r=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:x=!0,preserveDrawingBuffer:c=!1,powerPreference:d="default",failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:l=!1,outputBufferType:f=xn}=e;this.isWebGLRenderer=!0;let E;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");E=n.getContextAttributes().alpha}else E=a;const g=f,h=new Set([m0,p0,f0]),m=new Set([xn,Un,tr,gs,u0,h0]),_=new Uint32Array(4),S=new Int32Array(4),C={textures:[],min:[],max:[],resolution:[]};let D=null,v=null;const p=[],A=[];let B=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=ei,this.toneMappingExposure=1,this.transmissionResolutionScale=1;const y=this;let F=!1,w=null,P=null,T=null,k=null;this._outputColorSpace=St;let z=0,L=0,J=null,X=-1,W=null;const V=new Dt,ae=new Dt;let ue=null;const H=new Ke(0);let re=0,ce=t.width,Ce=t.height,he=1,we=null,_t=null;const Ue=new Dt(0,0,ce,Ce),xt=new Dt(0,0,ce,Ce);let nt=!1;const Xe=new ir,pt=new _0;let mt=!1,yt=!1;const I=new vt,$=new G,j=new Dt,oe={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0};let _e=!1;function Se(){return J===null?he:1}let N=n;function Le(b,O){return t.getContext(b,O)}let be,Ge,ie,qe,Ne,He,R,M,Y,xe,se,fe,ve,ee,te,Ee,U,ne,Q,ge,de,pe,Oe;try{const b={alpha:!0,depth:s,stencil:r,antialias:o,premultipliedAlpha:x,preserveDrawingBuffer:c,powerPreference:d,failIfMajorPerformanceCaveat:u};if("setAttribute"in t&&t.setAttribute("data-engine",`three.js r${c0}`),t.addEventListener("webglcontextlost",ze,!1),t.addEventListener("webglcontextrestored",Ze,!1),t.addEventListener("webglcontextcreationerror",De,!1),N===null){const O="webgl2";if(N=Le(O,b),N===null)throw Le(O)?new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes."):new Error("THREE.WebGLRenderer: Error creating WebGL context.")}je()}catch(b){throw t.removeEventListener("webglcontextlost",ze,!1),t.removeEventListener("webglcontextrestored",Ze,!1),t.removeEventListener("webglcontextcreationerror",De,!1),dt("WebGLRenderer: "+b.message),b}function je(){be=new Tp(N),be.init(),de=new gE(N,be),Ge=new Cp(N,be,e,de),ie=new mE(N,be),Ge.reversedDepthBuffer&&l&&ie.buffers.depth.setReversed(!0),P=N.createFramebuffer(),T=N.createFramebuffer(),k=N.createFramebuffer(),qe=new Lp(N),Ne=new nE,He=new EE(N,be,ie,Ne,Ge,de,qe),R=new wp(y),M=new ku(N),pe=new gp(N,M),Y=new Rp(N,M,qe,pe),xe=new Ip(N,Y,M,pe,qe),ne=new kp(N,Ge,He),te=new _p(Ne),se=new tE(y,R,be,Ge,pe,te),fe=new DE(y,Ne),ve=new sE,ee=new lE(be),U=new Ep(y,R,ie,xe,E,x),Ee=new pE(y,xe,Ge),Oe=new yE(N,qe,Ge,ie),Q=new Ap(N,be,qe),ge=new Pp(N,be,qe),qe.programs=se.programs,y.capabilities=Ge,y.extensions=be,y.properties=Ne,y.renderLists=ve,y.shadowMap=Ee,y.state=ie,y.info=qe}g!==xn&&(B=new Up(g,t.width,t.height,o,s,r));const le=new vE(y,N);this.xr=le,this.getContext=function(){return N},this.getContextAttributes=function(){return N.getContextAttributes()},this.forceContextLoss=function(){const b=be.get("WEBGL_lose_context");b&&b.loseContext()},this.forceContextRestore=function(){const b=be.get("WEBGL_lose_context");b&&b.restoreContext()},this.getPixelRatio=function(){return he},this.setPixelRatio=function(b){b!==void 0&&(he=b,this.setSize(ce,Ce,!1))},this.getSize=function(b){return b.set(ce,Ce)},this.setSize=function(b,O,Z=!0){if(le.isPresenting){Ve("WebGLRenderer: Can't change size while VR device is presenting.");return}ce=b,Ce=O,t.width=Math.floor(b*he),t.height=Math.floor(O*he),Z===!0&&(t.style.width=b+"px",t.style.height=O+"px"),B!==null&&B.setSize(t.width,t.height),this.setViewport(0,0,b,O)},this.getDrawingBufferSize=function(b){return b.set(ce*he,Ce*he).floor()},this.setDrawingBufferSize=function(b,O,Z){ce=b,Ce=O,he=Z,t.width=Math.floor(b*Z),t.height=Math.floor(O*Z),this.setViewport(0,0,b,O)},this.setEffects=function(b){if(g===xn){dt("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(b){for(let O=0;O<b.length;O++)if(b[O].isOutputPass===!0){Ve("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}B.setEffects(b||[])},this.getCurrentViewport=function(b){return b.copy(V)},this.getViewport=function(b){return b.copy(Ue)},this.setViewport=function(b,O,Z,q){b.isVector4?Ue.set(b.x,b.y,b.z,b.w):Ue.set(b,O,Z,q),ie.viewport(V.copy(Ue).multiplyScalar(Se()).round())},this.getScissor=function(b){return b.copy(xt)},this.setScissor=function(b,O,Z,q){b.isVector4?xt.set(b.x,b.y,b.z,b.w):xt.set(b,O,Z,q),ie.scissor(ae.copy(xt).multiplyScalar(Se()).round())},this.getScissorTest=function(){return nt},this.setScissorTest=function(b){ie.setScissorTest(nt=b)},this.setOpaqueSort=function(b){we=b},this.setTransparentSort=function(b){_t=b},this.getClearColor=function(b){return b.copy(U.getClearColor())},this.setClearColor=function(){U.setClearColor(...arguments)},this.getClearAlpha=function(){return U.getClearAlpha()},this.setClearAlpha=function(){U.setClearAlpha(...arguments)},this.clear=function(b=!0,O=!0,Z=!0){let q=0;if(b){let K=!1;if(J!==null){const Be=J.texture.format;K=h.has(Be)}if(K){const Be=J.texture.type,Te=m.has(Be),Ae=U.getClearColor(),Me=U.getClearAlpha(),Ie=Ae.r,Ye=Ae.g,st=Ae.b;Te?(_[0]=Ie,_[1]=Ye,_[2]=st,_[3]=Me,N.clearBufferuiv(N.COLOR,0,_)):(S[0]=Ie,S[1]=Ye,S[2]=st,S[3]=Me,N.clearBufferiv(N.COLOR,0,S))}else q|=N.COLOR_BUFFER_BIT}O&&(q|=N.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),Z&&(q|=N.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),q!==0&&N.clear(q)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(b){b.setRenderer(this),w=b},this.dispose=function(){t.removeEventListener("webglcontextlost",ze,!1),t.removeEventListener("webglcontextrestored",Ze,!1),t.removeEventListener("webglcontextcreationerror",De,!1),U.dispose(),ve.dispose(),ee.dispose(),He.dispose(),Ne.dispose(),R.dispose(),xe.dispose(),Y.dispose(),pe.dispose(),Oe.dispose(),se.dispose(),le.dispose(),le.removeEventListener("sessionstart",V0),le.removeEventListener("sessionend",W0),Fi.stop()};function ze(b){b.preventDefault(),ax("WebGLRenderer: Context Lost."),F=!0}function Ze(){ax("WebGLRenderer: Context Restored."),F=!1;const b=qe.autoReset,O=Ee.enabled,Z=Ee.autoUpdate,q=Ee.needsUpdate,K=Ee.type;je(),qe.autoReset=b,Ee.enabled=O,Ee.autoUpdate=Z,Ee.needsUpdate=q,Ee.type=K}function De(b){dt("WebGLRenderer: A WebGL context could not be created. Reason: ",b.statusMessage)}function ht(b){const O=b.target;O.removeEventListener("dispose",ht),Nt(O)}function Nt(b){si(b),Ne.remove(b)}function si(b){const O=Ne.get(b).programs;O!==void 0&&(O.forEach(function(Z){se.releaseProgram(Z)}),b.isShaderMaterial&&se.releaseShaderCache(b))}this.renderBufferDirect=function(b,O,Z,q,K,Be){O===null&&(O=oe);const Te=K.isMesh&&K.matrixWorld.determinantAffine()<0,Ae=td(b,O,Z,q,K);ie.setMaterial(q,Te);let Me=Z.index,Ie=1;if(q.wireframe===!0){if(Me=Y.getWireframeAttribute(Z),Me===void 0)return;Ie=2}const Ye=Z.drawRange,st=Z.attributes.position;let Re=Ye.start*Ie,rt=(Ye.start+Ye.count)*Ie;Be!==null&&(Re=Math.max(Re,Be.start*Ie),rt=Math.min(rt,(Be.start+Be.count)*Ie)),Me!==null?(Re=Math.max(Re,0),rt=Math.min(rt,Me.count)):st!=null&&(Re=Math.max(Re,0),rt=Math.min(rt,st.count));const Tt=rt-Re;if(Tt<0||Tt===1/0)return;pe.setup(K,q,Ae,Z,Me);let At,Et=Q;if(Me!==null&&(At=M.get(Me),Et=ge,Et.setIndex(At)),K.isMesh)q.wireframe===!0?(ie.setLineWidth(q.wireframeLinewidth*Se()),Et.setMode(N.LINES)):Et.setMode(N.TRIANGLES);else if(K.isLine){let Wt=q.linewidth;Wt===void 0&&(Wt=1),ie.setLineWidth(Wt*Se()),K.isLineSegments?Et.setMode(N.LINES):K.isLineLoop?Et.setMode(N.LINE_LOOP):Et.setMode(N.LINE_STRIP)}else K.isPoints?Et.setMode(N.POINTS):K.isSprite&&Et.setMode(N.TRIANGLES);if(K.isBatchedMesh)if(be.get("WEBGL_multi_draw"))Et.renderMultiDraw(K._multiDrawStarts,K._multiDrawCounts,K._multiDrawCount);else{const Wt=K._multiDrawStarts,Pe=K._multiDrawCounts,Jt=K._multiDrawCount,lt=Me?M.get(Me).bytesPerElement:1,bi=Ne.get(q).currentProgram.getUniforms();for(let $t=0;$t<Jt;$t++)bi.setValue(N,"_gl_DrawID",$t),Et.render(Wt[$t]/lt,Pe[$t])}else if(K.isInstancedMesh)Et.renderInstances(Re,Tt,K.count);else if(Z.isInstancedBufferGeometry){const Wt=Z._maxInstanceCount!==void 0?Z._maxInstanceCount:1/0,Pe=Math.min(Z.instanceCount,Wt);Et.renderInstances(Re,Tt,Pe)}else Et.render(Re,Tt)};function G0(b,O,Z,q){w!==null&&b.isNodeMaterial&&w.setObject(q,b),mt===!0&&te.setState(b,Z,!1),b.transparent===!0&&b.side===pn&&b.forceSinglePass===!1?(b.side=en,b.needsUpdate=!0,ws(b,O,q),b.side=Ui,b.needsUpdate=!0,ws(b,O,q),b.side=pn):ws(b,O,q)}this.compile=function(b,O,Z=null){Z===null&&(Z=b),w!==null&&w.renderStart(b,O,Z),v=ee.get(Z),v.init(O),A.push(v),Z.traverseVisible(function(K){K.isLight&&K.layers.test(O.layers)&&(v.pushLight(K),K.castShadow&&v.pushShadow(K))}),b!==Z&&b.traverseVisible(function(K){K.isLight&&K.layers.test(O.layers)&&(v.pushLight(K),K.castShadow&&v.pushShadow(K))}),v.setupLights(),w!==null&&w.updateLights(v.state.lightsArray),yt=this.localClippingEnabled,mt=te.init(this.clippingPlanes,yt),mt===!0&&te.setGlobalState(this.clippingPlanes,O),w!==null&&Ee.render(v.state.shadowsArray,Z,O);const q=new Set;return b.traverse(function(K){if(!(K.isMesh||K.isPoints||K.isLine||K.isSprite))return;const Be=K.material;if(Be)if(Array.isArray(Be))for(let Te=0;Te<Be.length;Te++){const Ae=Be[Te];G0(Ae,Z,O,K),q.add(Ae)}else G0(Be,Z,O,K),q.add(Be)}),v=A.pop(),w!==null&&w.renderEnd(),q},this.compileAsync=function(b,O,Z=null){const q=this.compile(b,O,Z);return new Promise(K=>{function Be(){if(q.forEach(function(Te){const Me=Ne.get(Te).currentProgram;(Me===void 0||Me.isReady())&&q.delete(Te)}),q.size===0){K(b);return}setTimeout(Be,10)}be.get("KHR_parallel_shader_compile")!==null?Be():setTimeout(Be,10)})};let Aa=null;function jl(b){Aa&&Aa(b)}function V0(){Fi.stop()}function W0(){Fi.start()}const Fi=new il;Fi.setAnimationLoop(jl),typeof self<"u"&&Fi.setContext(self),this.setAnimationLoop=function(b){Aa=b,le.setAnimationLoop(b),b===null?Fi.stop():Fi.start()},le.addEventListener("sessionstart",V0),le.addEventListener("sessionend",W0),this.render=function(b,O){if(O!==void 0&&O.isCamera!==!0){dt("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(F===!0)return;w!==null&&w.renderStart(b,O);const Z=le.enabled===!0&&le.isPresenting===!0,q=B!==null&&(J===null||Z)&&B.begin(y,J);if(b.matrixWorldAutoUpdate===!0&&b.updateMatrixWorld(),O.parent===null&&O.matrixWorldAutoUpdate===!0&&O.updateMatrixWorld(),le.enabled===!0&&le.isPresenting===!0&&(B===null||B.isCompositing()===!1)&&(le.cameraAutoUpdate===!0&&le.updateCamera(O),O=le.getCamera()),b.isScene===!0&&b.onBeforeRender(y,b,O,J),v=ee.get(b,A.length),v.init(O),v.state.textureUnits=He.getTextureUnits(),A.push(v),I.multiplyMatrices(O.projectionMatrix,O.matrixWorldInverse),O.isArrayCamera?pt.setFromArrayCamera(O):Xe.setFromProjectionMatrix(I,Mn,O.reversedDepth),yt=this.localClippingEnabled,mt=te.init(this.clippingPlanes,yt),D=ve.get(b,p.length),D.init(),p.push(D),this.info.render.frame++,le.enabled===!0&&le.isPresenting===!0){const Te=y.xr.getDepthSensingMesh();Te!==null&&Ca(Te,O,-1/0,y.sortObjects)}Ca(b,O,0,y.sortObjects),D.finish(),w!==null&&w.updateLights(v.state.lightsArray),y.sortObjects===!0&&D.sort(we,_t),_e=le.enabled===!1||le.isPresenting===!1||le.hasDepthSensing()===!1,_e&&U.addToRenderList(D,b),this.info.autoReset===!0&&this.info.reset(),mt===!0&&te.beginShadows();const K=v.state.shadowsArray;if(Ee.render(K,b,O),mt===!0&&te.endShadows(),(q&&B.hasRenderPass())===!1){const Te=D.opaque,Ae=D.transmissive;if(v.setupLights(),O.isArrayCamera){const Me=O.cameras;if(Ae.length>0)for(let Ie=0,Ye=Me.length;Ie<Ye;Ie++){const st=Me[Ie];X0(Te,Ae,b,st)}_e&&U.render(b);for(let Ie=0,Ye=Me.length;Ie<Ye;Ie++){const st=Me[Ie];$0(D,b,st,st.viewport)}}else Ae.length>0&&X0(Te,Ae,b,O),_e&&U.render(b),$0(D,b,O)}J!==null&&L===0&&(He.updateMultisampleRenderTarget(J),He.updateRenderTargetMipmap(J)),q&&B.end(y),b.isScene===!0&&b.onAfterRender(y,b,O),pe.resetDefaultState(),X=-1,W=null,A.pop(),A.length>0?(v=A[A.length-1],He.setTextureUnits(v.state.textureUnits),mt===!0&&te.setGlobalState(y.clippingPlanes,v.state.camera)):v=null,p.pop(),p.length>0?D=p[p.length-1]:D=null,w!==null&&w.renderEnd()};function Ca(b,O,Z,q){if(b.visible===!1)return;if(b.layers.test(O.layers)){if(b.isGroup)Z=b.renderOrder;else if(b.isLOD)b.autoUpdate===!0&&b.update(O);else if(b.isLight)v.pushLight(b),b.castShadow&&v.pushShadow(b);else if(b.isSprite){const Te=O.isArrayCamera?pt:Xe;if(!b.frustumCulled||b.intersectsFrustum(Te)){q&&j.setFromMatrixPosition(b.matrixWorld).applyMatrix4(I);const Ae=xe.update(b),Me=b.material;Me.visible&&D.push(b,Ae,Me,Z,j.z,null,O)}}else if(b.isMesh||b.isLine||b.isPoints){const Te=O.isArrayCamera?pt:Xe;if(!b.frustumCulled||b.intersectsFrustum(Te)){const Ae=xe.update(b),Me=b.material;if(q&&(b.boundingSphere!==void 0?(b.boundingSphere===null&&b.computeBoundingSphere(),j.copy(b.boundingSphere.center)):(Ae.boundingSphere===null&&Ae.computeBoundingSphere(),j.copy(Ae.boundingSphere.center)),j.applyMatrix4(b.matrixWorld).applyMatrix4(I)),Array.isArray(Me)){const Ie=Ae.groups;for(let Ye=0,st=Ie.length;Ye<st;Ye++){const Re=Ie[Ye],rt=Me[Re.materialIndex];rt&&rt.visible&&D.push(b,Ae,rt,Z,j.z,Re,O)}}else Me.visible&&D.push(b,Ae,Me,Z,j.z,null,O)}}}const Be=b.children;for(let Te=0,Ae=Be.length;Te<Ae;Te++)Ca(Be[Te],O,Z,q)}function $0(b,O,Z,q){const{opaque:K,transmissive:Be,transparent:Te}=b;v.setupLightsView(Z),mt===!0&&te.setGlobalState(y.clippingPlanes,Z),q&&ie.viewport(V.copy(q)),K.length>0&&ur(K,O,Z),Be.length>0&&ur(Be,O,Z),Te.length>0&&ur(Te,O,Z),ie.buffers.depth.setTest(!0),ie.buffers.depth.setMask(!0),ie.buffers.color.setMask(!0),ie.setPolygonOffset(!1)}function X0(b,O,Z,q){if((Z.isScene===!0?Z.overrideMaterial:null)!==null)return;if(v.state.transmissionRenderTarget[q.id]===void 0){const Re=be.has("EXT_color_buffer_half_float")||be.has("EXT_color_buffer_float");v.state.transmissionRenderTarget[q.id]=new Nn(1,1,{generateMipmaps:!0,type:Re?On:xn,minFilter:Ai,samples:Math.max(4,Ge.samples),stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:at.workingColorSpace})}const Be=v.state.transmissionRenderTarget[q.id],Te=q.viewport||V;Be.setSize(Te.z*y.transmissionResolutionScale,Te.w*y.transmissionResolutionScale);const Ae=y.getRenderTarget(),Me=y.getActiveCubeFace(),Ie=y.getActiveMipmapLevel();y.setRenderTarget(Be),y.getClearColor(H),re=y.getClearAlpha(),re<1&&y.setClearColor(16777215,.5),y.clear(),_e&&U.render(Z);const Ye=y.toneMapping;y.toneMapping=ei;const st=q.viewport;if(q.viewport!==void 0&&(q.viewport=void 0),v.setupLightsView(q),mt===!0&&te.setGlobalState(y.clippingPlanes,q),ur(b,Z,q),He.updateMultisampleRenderTarget(Be),He.updateRenderTargetMipmap(Be),be.has("WEBGL_multisampled_render_to_texture")===!1){let Re=!1;for(let rt=0,Tt=O.length;rt<Tt;rt++){const At=O[rt],{object:Et,geometry:Wt,material:Pe,group:Jt}=At;if(Pe.side===pn&&Et.layers.test(q.layers)){const lt=Pe.side;Pe.side=en,Pe.needsUpdate=!0,q0(Et,Z,q,Wt,Pe,Jt),Pe.side=lt,Pe.needsUpdate=!0,Re=!0}}Re===!0&&(He.updateMultisampleRenderTarget(Be),He.updateRenderTargetMipmap(Be))}y.setRenderTarget(Ae,Me,Ie),y.setClearColor(H,re),st!==void 0&&(q.viewport=st),y.toneMapping=Ye}function ur(b,O,Z){const q=O.isScene===!0?O.overrideMaterial:null;for(let K=0,Be=b.length;K<Be;K++){const Te=b[K],{object:Ae,geometry:Me,group:Ie}=Te;let Ye=Te.material;Ye.allowOverride===!0&&q!==null&&(Ye=q),Ae.layers.test(Z.layers)&&q0(Ae,O,Z,Me,Ye,Ie)}}function q0(b,O,Z,q,K,Be){w!==null&&K.isNodeMaterial&&w.setObject(b,K),b.onBeforeRender(y,O,Z,q,K,Be),b.modelViewMatrix.multiplyMatrices(Z.matrixWorldInverse,b.matrixWorld),b.normalMatrix.getNormalMatrix(b.modelViewMatrix),K.onBeforeRender(y,O,Z,q,b,Be),K.transparent===!0&&K.side===pn&&K.forceSinglePass===!1?(K.side=en,K.needsUpdate=!0,y.renderBufferDirect(Z,O,q,K,b,Be),K.side=Ui,K.needsUpdate=!0,y.renderBufferDirect(Z,O,q,K,b,Be),K.side=pn):y.renderBufferDirect(Z,O,q,K,b,Be),b.onAfterRender(y,O,Z,q,K,Be)}function Y0(b){let O=0;for(const Z of b)Z.texture!==null&&O++;return O}function ws(b,O,Z){O.isScene!==!0&&(O=oe);const q=Ne.get(b),K=v.state.lights,Be=v.state.shadowsArray,Te=K.state.version,Ae=se.getParameters(b,K.state,Be,O,Z,v.state.lightProbeGridArray),Me=se.getProgramCacheKey(Ae);let Ie=q.programs;q.environment=b.isMeshStandardMaterial||b.isMeshLambertMaterial||b.isMeshPhongMaterial?O.environment:null,q.fog=O.fog;const Ye=b.isMeshStandardMaterial||b.isMeshLambertMaterial&&!b.envMap||b.isMeshPhongMaterial&&!b.envMap;q.envMap=R.get(b.envMap||q.environment,Ye),q.envMapRotation=q.environment!==null&&b.envMap===null?O.environmentRotation:b.envMapRotation,Ie===void 0&&(b.addEventListener("dispose",ht),Ie=new Map,q.programs=Ie,q.programVariants=new Map);let st=Ie.get(Me);if(st!==void 0){if(q.currentProgram===st&&q.lightsStateVersion===Te)return J0(b,Ae),st}else Ae.uniforms=se.getUniforms(b),w!==null&&b.isNodeMaterial&&w.build(b,Z,Ae),b.onBeforeCompile(Ae,y),st=se.acquireProgram(Ae,Me),Ie.set(Me,st),q.uniforms=Ae.uniforms;const Re=q.uniforms;return(!b.isShaderMaterial&&!b.isRawShaderMaterial||b.clipping===!0)&&(Re.clippingPlanes=te.uniform),J0(b,Ae),q.needsLights=id(b),q.lightsStateVersion=Te,q.needsLights&&(Re.ambientLightColor.value=K.state.ambient,Re.lightProbe.value=K.state.probe,Re.sunLights.value=K.state.sun,Re.sunLightShadows.value=K.state.sunShadow,Re.directionalLights.value=K.state.directional,Re.directionalLightShadows.value=K.state.directionalShadow,Re.spotLights.value=K.state.spot,Re.spotLightShadows.value=K.state.spotShadow,Re.rectAreaLights.value=K.state.rectArea,Re.ltc_1.value=K.state.rectAreaLTC1,Re.ltc_2.value=K.state.rectAreaLTC2,Re.pointLights.value=K.state.point,Re.pointLightShadows.value=K.state.pointShadow,Re.hemisphereLights.value=K.state.hemi,Re.sunShadowMatrix.value=K.state.sunShadowMatrix,Re.sunShadowCascade.value=K.state.sunShadowCascade,Re.directionalShadowMatrix.value=K.state.directionalShadowMatrix,Re.spotLightMatrix.value=K.state.spotLightMatrix,Re.spotLightMap.value=K.state.spotLightMap,Re.pointShadowMatrix.value=K.state.pointShadowMatrix),q.numLightProbeGrids=Y0(v.state.lightProbeGridArray),q.currentProgram=st,q.uniformsList=null,st}function ed(b,O,Z,q,K){const Be=Ne.get(b),Te=Be.currentProgram.id+","+q+","+K;let Ae=Be.programVariants.get(Te);return Ae===void 0?(Ae=ws(b,O,Z),Be.programVariants.set(Te,Ae)):(Be.currentProgram=Ae,Be.uniformsList=null,Be.outputColorSpace=q,Be.toneMapping=K),Ae}function K0(b){if(b.uniformsList===null){const O=b.currentProgram.getUniforms();b.uniformsList=Vr.seqWithValue(O.seq,b.uniforms)}return b.uniformsList}function J0(b,O){const Z=Ne.get(b);Z.outputColorSpace=O.outputColorSpace,Z.batching=O.batching,Z.batchingColor=O.batchingColor,Z.instancing=O.instancing,Z.instancingColor=O.instancingColor,Z.instancingMorph=O.instancingMorph,Z.skinning=O.skinning,Z.morphTargets=O.morphTargets,Z.morphNormals=O.morphNormals,Z.morphColors=O.morphColors,Z.morphTargetsCount=O.morphTargetsCount,Z.numClippingPlanes=O.numClippingPlanes,Z.numIntersection=O.numClipIntersection,Z.vertexAlphas=O.vertexAlphas,Z.vertexTangents=O.vertexTangents,Z.toneMapping=O.toneMapping}function td(b,O,Z,q,K){O.isScene!==!0&&(O=oe),He.resetTextureUnits();const Be=O.fog,Te=q.isMeshStandardMaterial||q.isMeshLambertMaterial||q.isMeshPhongMaterial?O.environment:null,Ae=J===null?y.outputColorSpace:J.isXRRenderTarget===!0?J.texture.colorSpace:at.workingColorSpace,Me=q.isMeshStandardMaterial||q.isMeshLambertMaterial&&!q.envMap||q.isMeshPhongMaterial&&!q.envMap,Ie=R.get(q.envMap||Te,Me),Ye=q.vertexColors===!0&&!!Z.attributes.color&&Z.attributes.color.itemSize===4,st=!!Z.attributes.tangent&&(!!q.normalMap||q.anisotropy>0),Re=!!Z.morphAttributes.position,rt=!!Z.morphAttributes.normal,Tt=!!Z.morphAttributes.color;let At=ei;q.toneMapped&&(J===null||J.isXRRenderTarget===!0)&&(At=y.toneMapping);const Et=Z.morphAttributes.position||Z.morphAttributes.normal||Z.morphAttributes.color,Wt=Et!==void 0?Et.length:0,Pe=Ne.get(q),Jt=v.state.lights;if(mt===!0&&(yt===!0||b!==W)){const Bt=b===W&&q.id===X;te.setState(q,b,Bt)}let lt=!1,bi=!1;q.version===Pe.__version?Pe.needsLights&&Pe.lightsStateVersion!==Jt.state.version||K.isBatchedMesh&&Pe.batching===!1||!K.isBatchedMesh&&Pe.batching===!0||K.isBatchedMesh&&Pe.batchingColor===!0&&K._colorsTexture===null||K.isBatchedMesh&&Pe.batchingColor===!1&&K._colorsTexture!==null||K.isInstancedMesh&&Pe.instancing===!1||!K.isInstancedMesh&&Pe.instancing===!0||K.isSkinnedMesh&&Pe.skinning===!1||!K.isSkinnedMesh&&Pe.skinning===!0||K.isInstancedMesh&&Pe.instancingColor===!0&&K.instanceColor===null||K.isInstancedMesh&&Pe.instancingColor===!1&&K.instanceColor!==null||K.isInstancedMesh&&Pe.instancingMorph===!0&&K.morphTexture===null||K.isInstancedMesh&&Pe.instancingMorph===!1&&K.morphTexture!==null||Pe.envMap!==Ie||q.fog===!0&&Pe.fog!==Be||Pe.numClippingPlanes!==void 0&&(Pe.numClippingPlanes!==te.numPlanes||Pe.numIntersection!==te.numIntersection)||Pe.vertexAlphas!==Ye||Pe.vertexTangents!==st||Pe.morphTargets!==Re||Pe.morphNormals!==rt||Pe.morphColors!==Tt||Pe.morphTargetsCount!==Wt||Pe.numLightProbeGrids!==Y0(v.state.lightProbeGridArray)?lt=!0:(Pe.outputColorSpace!==Ae||Pe.toneMapping!==At)&&(bi=!0):(lt=!0,Pe.__version=q.version);let $t=Pe.currentProgram;(lt===!0||bi===!0)&&($t=bi===!0?ed(q,O,K,Ae,At):ws(q,O,K),w&&q.isNodeMaterial&&w.onUpdateProgram(q,$t,Pe));let hr=!1,ri=!1,Si=!1;const ct=$t.getUniforms(),Ht=Pe.uniforms;if(ie.useProgram($t.program)&&(hr=!0,ri=!0,Si=!0),q.id!==X&&(X=q.id,ri=!0),hr||W!==b){ie.buffers.depth.getReversed()&&b.reversedDepth!==!0&&(b._reversedDepth=!0,b.updateProjectionMatrix()),ct.setValue(N,"projectionMatrix",b.projectionMatrix),ct.setValue(N,"viewMatrix",b.matrixWorldInverse);const Ut=ct.map.cameraPosition;Ut!==void 0&&Ut.setValue(N,$.setFromMatrixPosition(b.matrixWorld)),Ge.logarithmicDepthBuffer&&ct.setValue(N,"logDepthBufFC",2/(Math.log(b.far+1)/Math.LN2)),(q.isMeshPhongMaterial||q.isMeshToonMaterial||q.isMeshLambertMaterial||q.isMeshBasicMaterial||q.isMeshStandardMaterial||q.isShaderMaterial)&&ct.setValue(N,"isOrthographic",b.isOrthographicCamera===!0),W!==b&&(W=b,ri=!0,Si=!0)}if(Pe.needsLights&&(Jt.state.sunShadowMap.length>0&&ct.setValue(N,"sunShadowMap",Jt.state.sunShadowMap,He),Jt.state.directionalShadowMap.length>0&&ct.setValue(N,"directionalShadowMap",Jt.state.directionalShadowMap,He),Jt.state.spotShadowMap.length>0&&ct.setValue(N,"spotShadowMap",Jt.state.spotShadowMap,He),Jt.state.pointShadowMap.length>0&&ct.setValue(N,"pointShadowMap",Jt.state.pointShadowMap,He)),K.isSkinnedMesh){ct.setOptional(N,K,"bindMatrix"),ct.setOptional(N,K,"bindMatrixInverse");const Bt=K.skeleton;Bt&&(Bt.boneTexture===null&&Bt.computeBoneTexture(),ct.setValue(N,"boneTexture",Bt.boneTexture,He))}K.isBatchedMesh&&(ct.setOptional(N,K,"batchingTexture"),ct.setValue(N,"batchingTexture",K._matricesTexture,He),ct.setOptional(N,K,"batchingIdTexture"),ct.setValue(N,"batchingIdTexture",K._indirectTexture,He),ct.setOptional(N,K,"batchingColorTexture"),K._colorsTexture!==null&&ct.setValue(N,"batchingColorTexture",K._colorsTexture,He));const Cn=Z.morphAttributes;if((Cn.position!==void 0||Cn.normal!==void 0||Cn.color!==void 0)&&ne.update(K,Z,$t),(ri||Pe.receiveShadow!==K.receiveShadow)&&(Pe.receiveShadow=K.receiveShadow,ct.setValue(N,"receiveShadow",K.receiveShadow)),(q.isMeshStandardMaterial||q.isMeshLambertMaterial||q.isMeshPhongMaterial)&&q.envMap===null&&O.environment!==null&&(Ht.envMapIntensity.value=O.environmentIntensity),Ht.dfgLUT!==void 0&&(Ht.dfgLUT.value=FE()),ri){if(ct.setValue(N,"toneMappingExposure",y.toneMappingExposure),Pe.needsLights&&nd(Ht,Si),Be&&q.fog===!0&&fe.refreshFogUniforms(Ht,Be),fe.refreshMaterialUniforms(Ht,q,he,Ce,v.state.transmissionRenderTarget[b.id]),Pe.needsLights&&Pe.numLightProbeGrids>0){const Bt=C;let Ut=0;for(const Gn of v.state.lightProbeGridArray)Gn.texture!==null&&(Bt.textures[Ut]=Gn.texture,Bt.min[Ut]=Gn.boundingBox.min,Bt.max[Ut]=Gn.boundingBox.max,Bt.resolution[Ut]=Gn.resolution,Ut++);for(const Gn in Bt)Bt[Gn].length=Ut;Ht.probesSH.value=Bt.textures,Ht.probesMin.value=Bt.min,Ht.probesMax.value=Bt.max,Ht.probesResolution.value=Bt.resolution}Vr.upload(N,K0(Pe),Ht,He)}if(q.isShaderMaterial&&q.uniformsNeedUpdate===!0&&(Vr.upload(N,K0(Pe),Ht,He),q.uniformsNeedUpdate=!1),q.isSpriteMaterial&&ct.setValue(N,"center",K.center),ct.setValue(N,"modelViewMatrix",K.modelViewMatrix),ct.setValue(N,"normalMatrix",K.normalMatrix),ct.setValue(N,"modelMatrix",K.matrixWorld),q.uniformsGroups!==void 0){const Bt=q.uniformsGroups;for(let Ut=0,Gn=Bt.length;Ut<Gn;Ut++){const Q0=Bt[Ut];Oe.update(Q0,$t),Oe.bind(Q0,$t)}}return $t}function nd(b,O){b.ambientLightColor.needsUpdate=O,b.lightProbe.needsUpdate=O,b.sunLights.needsUpdate=O,b.sunLightShadows.needsUpdate=O,b.directionalLights.needsUpdate=O,b.directionalLightShadows.needsUpdate=O,b.pointLights.needsUpdate=O,b.pointLightShadows.needsUpdate=O,b.spotLights.needsUpdate=O,b.spotLightShadows.needsUpdate=O,b.rectAreaLights.needsUpdate=O,b.hemisphereLights.needsUpdate=O}function id(b){return b.isMeshLambertMaterial||b.isMeshToonMaterial||b.isMeshPhongMaterial||b.isMeshStandardMaterial||b.isShadowMaterial||b.isShaderMaterial&&b.lights===!0}this.getActiveCubeFace=function(){return z},this.getActiveMipmapLevel=function(){return L},this.getRenderTarget=function(){return J},this.setRenderTargetTextures=function(b,O,Z){const q=Ne.get(b);q.__autoAllocateDepthBuffer=b.resolveDepthBuffer===!1,q.__autoAllocateDepthBuffer===!1&&(q.__useRenderToTexture=!1),Ne.get(b.texture).__webglTexture=O,Ne.get(b.depthTexture).__webglTexture=q.__autoAllocateDepthBuffer?void 0:Z,q.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(b,O){const Z=Ne.get(b);Z.__webglFramebuffer=O,Z.__useDefaultFramebuffer=O===void 0},this.setRenderTarget=function(b,O=0,Z=0){J=b,z=O,L=Z;let q=null,K=!1,Be=!1;if(b){const Ae=Ne.get(b);if(Ae.__useDefaultFramebuffer!==void 0){ie.bindFramebuffer(N.FRAMEBUFFER,Ae.__webglFramebuffer),V.copy(b.viewport),ae.copy(b.scissor),ue=b.scissorTest,ie.viewport(V),ie.scissor(ae),ie.setScissorTest(ue),X=-1;return}else if(Ae.__webglFramebuffer===void 0)He.setupRenderTarget(b);else if(Ae.__hasExternalTextures)He.rebindTextures(b,Ne.get(b.texture).__webglTexture,Ne.get(b.depthTexture).__webglTexture);else if(b.depthBuffer){const Ye=b.depthTexture;if(Ae.__boundDepthTexture!==Ye){if(Ye!==null&&Ne.has(Ye)&&(b.width!==Ye.image.width||b.height!==Ye.image.height))throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");He.setupDepthRenderbuffer(b)}}const Me=b.texture;(Me.isData3DTexture||Me.isDataArrayTexture||Me.isCompressedArrayTexture)&&(Be=!0);const Ie=Ne.get(b).__webglFramebuffer;b.isWebGLCubeRenderTarget?(Array.isArray(Ie[O])?q=Ie[O][Z]:q=Ie[O],K=!0):b.samples>0&&He.useMultisampledRTT(b)===!1?q=Ne.get(b).__webglMultisampledFramebuffer:Array.isArray(Ie)?q=Ie[Z]:q=Ie,V.copy(b.viewport),ae.copy(b.scissor),ue=b.scissorTest}else V.copy(Ue).multiplyScalar(he).floor(),ae.copy(xt).multiplyScalar(he).floor(),ue=nt;if(Z!==0&&(q=P),ie.bindFramebuffer(N.FRAMEBUFFER,q)&&ie.drawBuffers(b,q),ie.viewport(V),ie.scissor(ae),ie.setScissorTest(ue),K){const Ae=Ne.get(b.texture);N.framebufferTexture2D(N.FRAMEBUFFER,N.COLOR_ATTACHMENT0,N.TEXTURE_CUBE_MAP_POSITIVE_X+O,Ae.__webglTexture,Z)}else if(Be){const Ae=O;for(let Me=0;Me<b.textures.length;Me++){const Ie=Ne.get(b.textures[Me]);N.framebufferTextureLayer(N.FRAMEBUFFER,N.COLOR_ATTACHMENT0+Me,Ie.__webglTexture,Z,Ae)}}else if(b!==null&&Z!==0){const Ae=Ne.get(b.texture);N.framebufferTexture2D(N.FRAMEBUFFER,N.COLOR_ATTACHMENT0,N.TEXTURE_2D,Ae.__webglTexture,Z)}X=-1};function Z0(b){const O=Ne.get(b);return(O.__readFormat!==b.format||O.__readType!==b.type)&&(O.__readFormat=b.format,O.__readType=b.type,O.__formatReadable=Ge.textureFormatReadable(b.format),O.__typeReadable=Ge.textureTypeReadable(b.type)),O}this.readRenderTargetPixels=function(b,O,Z,q,K,Be,Te,Ae=0){if(!(b&&b.isWebGLRenderTarget)){dt("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let Me=Ne.get(b).__webglFramebuffer;if(b.isWebGLCubeRenderTarget&&Te!==void 0&&(Me=Me[Te],Array.isArray(Me)&&(Me=Me[0])),Me){ie.bindFramebuffer(N.FRAMEBUFFER,Me);try{const Ie=b.textures[Ae],Ye=Ie.format,st=Ie.type;b.textures.length>1&&N.readBuffer(N.COLOR_ATTACHMENT0+Ae);const Re=Z0(Ie);if(Re.__formatReadable===!1){dt("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(Re.__typeReadable===!1){dt("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}O>=0&&O<=b.width-q&&Z>=0&&Z<=b.height-K&&N.readPixels(O,Z,q,K,de.convert(Ye),de.convert(st),Be)}finally{const Ie=J!==null?Ne.get(J).__webglFramebuffer:null;ie.bindFramebuffer(N.FRAMEBUFFER,Ie)}}},this.readRenderTargetPixelsAsync=async function(b,O,Z,q,K,Be,Te,Ae=0){if(!(b&&b.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Me=Ne.get(b).__webglFramebuffer;if(b.isWebGLCubeRenderTarget&&Te!==void 0&&(Me=Me[Te],Array.isArray(Me)&&(Me=Me[0])),Me)if(O>=0&&O<=b.width-q&&Z>=0&&Z<=b.height-K){ie.bindFramebuffer(N.FRAMEBUFFER,Me);const Ie=b.textures[Ae],Ye=Ie.format,st=Ie.type;b.textures.length>1&&N.readBuffer(N.COLOR_ATTACHMENT0+Ae);const Re=Z0(Ie);if(Re.__formatReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(Re.__typeReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");const rt=N.createBuffer();N.bindBuffer(N.PIXEL_PACK_BUFFER,rt),N.bufferData(N.PIXEL_PACK_BUFFER,Be.byteLength,N.STREAM_READ),N.readPixels(O,Z,q,K,de.convert(Ye),de.convert(st),0),N.bindBuffer(N.PIXEL_PACK_BUFFER,null);const Tt=J!==null?Ne.get(J).__webglFramebuffer:null;ie.bindFramebuffer(N.FRAMEBUFFER,Tt);const At=N.fenceSync(N.SYNC_GPU_COMMANDS_COMPLETE,0);return N.flush(),await $d(N,At,4),N.bindBuffer(N.PIXEL_PACK_BUFFER,rt),N.getBufferSubData(N.PIXEL_PACK_BUFFER,0,Be),N.bindBuffer(N.PIXEL_PACK_BUFFER,null),N.deleteBuffer(rt),N.deleteSync(At),Be}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(b,O=null,Z=0){const q=Math.pow(2,-Z),K=Math.floor(b.image.width*q),Be=Math.floor(b.image.height*q),Te=O!==null?O.x:0,Ae=O!==null?O.y:0;He.setTexture2D(b,0),N.copyTexSubImage2D(N.TEXTURE_2D,Z,0,0,Te,Ae,K,Be),ie.unbindTexture()},this.copyTextureToTexture=function(b,O,Z=null,q=null,K=0,Be=0){let Te,Ae,Me,Ie,Ye,st,Re,rt,Tt;const At=b.isCompressedTexture?b.mipmaps[Be]:b.image;if(Z!==null)Te=Z.max.x-Z.min.x,Ae=Z.max.y-Z.min.y,Me=Z.isBox3?Z.max.z-Z.min.z:1,Ie=Z.min.x,Ye=Z.min.y,st=Z.isBox3?Z.min.z:0;else{const ct=Math.pow(2,-K);Te=Math.floor(At.width*ct),Ae=Math.floor(At.height*ct),b.isDataArrayTexture?Me=At.depth:b.isData3DTexture?Me=Math.floor(At.depth*ct):Me=1,Ie=0,Ye=0,st=0}q!==null?(Re=q.x,rt=q.y,Tt=q.z):(Re=0,rt=0,Tt=0);const Et=de.convert(O.format),Wt=de.convert(O.type);let Pe;O.isData3DTexture?(He.setTexture3D(O,0),Pe=N.TEXTURE_3D):O.isDataArrayTexture||O.isCompressedArrayTexture?(He.setTexture2DArray(O,0),Pe=N.TEXTURE_2D_ARRAY):(He.setTexture2D(O,0),Pe=N.TEXTURE_2D),ie.activeTexture(N.TEXTURE0),ie.pixelStorei(N.UNPACK_FLIP_Y_WEBGL,O.flipY),ie.pixelStorei(N.UNPACK_PREMULTIPLY_ALPHA_WEBGL,O.premultiplyAlpha),ie.pixelStorei(N.UNPACK_ALIGNMENT,O.unpackAlignment);const Jt=ie.getParameter(N.UNPACK_ROW_LENGTH),lt=ie.getParameter(N.UNPACK_IMAGE_HEIGHT),bi=ie.getParameter(N.UNPACK_SKIP_PIXELS),$t=ie.getParameter(N.UNPACK_SKIP_ROWS),hr=ie.getParameter(N.UNPACK_SKIP_IMAGES);ie.pixelStorei(N.UNPACK_ROW_LENGTH,At.width),ie.pixelStorei(N.UNPACK_IMAGE_HEIGHT,At.height),ie.pixelStorei(N.UNPACK_SKIP_PIXELS,Ie),ie.pixelStorei(N.UNPACK_SKIP_ROWS,Ye),ie.pixelStorei(N.UNPACK_SKIP_IMAGES,st);const ri=b.isDataArrayTexture||b.isData3DTexture,Si=O.isDataArrayTexture||O.isData3DTexture;if(b.isDepthTexture){const ct=Ne.get(b),Ht=Ne.get(O),Cn=Ne.get(ct.__renderTarget),Bt=Ne.get(Ht.__renderTarget);ie.bindFramebuffer(N.READ_FRAMEBUFFER,Cn.__webglFramebuffer),ie.bindFramebuffer(N.DRAW_FRAMEBUFFER,Bt.__webglFramebuffer);for(let Ut=0;Ut<Me;Ut++)ri&&(N.framebufferTextureLayer(N.READ_FRAMEBUFFER,N.COLOR_ATTACHMENT0,Ne.get(b).__webglTexture,K,st+Ut),N.framebufferTextureLayer(N.DRAW_FRAMEBUFFER,N.COLOR_ATTACHMENT0,Ne.get(O).__webglTexture,Be,Tt+Ut)),N.blitFramebuffer(Ie,Ye,Ie+Te,Ye+Ae,Re,rt,Re+Te,rt+Ae,N.DEPTH_BUFFER_BIT,N.NEAREST);ie.bindFramebuffer(N.READ_FRAMEBUFFER,null),ie.bindFramebuffer(N.DRAW_FRAMEBUFFER,null)}else if(K!==0||b.isRenderTargetTexture||Ne.has(b)){const ct=Ne.get(b),Ht=Ne.get(O);ie.bindFramebuffer(N.READ_FRAMEBUFFER,T),ie.bindFramebuffer(N.DRAW_FRAMEBUFFER,k);for(let Cn=0;Cn<Me;Cn++)ri?N.framebufferTextureLayer(N.READ_FRAMEBUFFER,N.COLOR_ATTACHMENT0,ct.__webglTexture,K,st+Cn):N.framebufferTexture2D(N.READ_FRAMEBUFFER,N.COLOR_ATTACHMENT0,N.TEXTURE_2D,ct.__webglTexture,K),Si?N.framebufferTextureLayer(N.DRAW_FRAMEBUFFER,N.COLOR_ATTACHMENT0,Ht.__webglTexture,Be,Tt+Cn):N.framebufferTexture2D(N.DRAW_FRAMEBUFFER,N.COLOR_ATTACHMENT0,N.TEXTURE_2D,Ht.__webglTexture,Be),K!==0?N.blitFramebuffer(Ie,Ye,Ie+Te,Ye+Ae,Re,rt,Re+Te,rt+Ae,N.COLOR_BUFFER_BIT,N.NEAREST):Si?N.copyTexSubImage3D(Pe,Be,Re,rt,Tt+Cn,Ie,Ye,Te,Ae):N.copyTexSubImage2D(Pe,Be,Re,rt,Ie,Ye,Te,Ae);ie.bindFramebuffer(N.READ_FRAMEBUFFER,null),ie.bindFramebuffer(N.DRAW_FRAMEBUFFER,null)}else Si?b.isDataTexture||b.isData3DTexture?N.texSubImage3D(Pe,Be,Re,rt,Tt,Te,Ae,Me,Et,Wt,At.data):O.isCompressedArrayTexture?N.compressedTexSubImage3D(Pe,Be,Re,rt,Tt,Te,Ae,Me,Et,At.data):N.texSubImage3D(Pe,Be,Re,rt,Tt,Te,Ae,Me,Et,Wt,At):b.isDataTexture?N.texSubImage2D(N.TEXTURE_2D,Be,Re,rt,Te,Ae,Et,Wt,At.data):b.isCompressedTexture?N.compressedTexSubImage2D(N.TEXTURE_2D,Be,Re,rt,At.width,At.height,Et,At.data):N.texSubImage2D(N.TEXTURE_2D,Be,Re,rt,Te,Ae,Et,Wt,At);ie.pixelStorei(N.UNPACK_ROW_LENGTH,Jt),ie.pixelStorei(N.UNPACK_IMAGE_HEIGHT,lt),ie.pixelStorei(N.UNPACK_SKIP_PIXELS,bi),ie.pixelStorei(N.UNPACK_SKIP_ROWS,$t),ie.pixelStorei(N.UNPACK_SKIP_IMAGES,hr),Be===0&&O.generateMipmaps===!0&&O.mipmapsAutoUpdate===!0&&N.generateMipmap(Pe),ie.unbindTexture()},this.initRenderTarget=function(b){Ne.get(b).__webglFramebuffer===void 0&&He.setupRenderTarget(b)},this.initTexture=function(b){b.isCubeTexture?He.setTextureCube(b,0):b.isData3DTexture?He.setTexture3D(b,0):b.isDataArrayTexture||b.isCompressedArrayTexture?He.setTexture2DArray(b,0):He.setTexture2D(b,0),ie.unbindTexture()},this.resetState=function(){z=0,L=0,J=null,ie.reset(),pe.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Mn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;const t=this.getContext();t.drawingBufferColorSpace=at._getDrawingBufferColorSpace(e),t.unpackColorSpace=at._getUnpackColorSpace()}}const Is=new G;function dn(i,e,t,n,s,r){const a=2*Math.PI*s/4,o=Math.max(r-2*s,0),x=Math.PI/4;Is.copy(e),Is[n]=0,Is.normalize();const c=.5*a/(a+o),d=1-Is.angleTo(i)/x;return Math.sign(Is[t])===1?d*c:o/(a+o)+c+c*(1-d)}class F0 extends ii{constructor(e=1,t=1,n=1,s=2,r=.1){const a=s*2+1;if(r=Math.min(e/2,t/2,n/2,r),super(1,1,1,a,a,a),this.type="RoundedBoxGeometry",this.parameters={width:e,height:t,depth:n,segments:s,radius:r},a===1)return;const o=this.toNonIndexed();this.index=null,this.attributes.position=o.attributes.position,this.attributes.normal=o.attributes.normal,this.attributes.uv=o.attributes.uv;const x=new G,c=new G,d=new G(e,t,n).divideScalar(2).subScalar(r),u=this.attributes.position.array,l=this.attributes.normal.array,f=this.attributes.uv.array,E=u.length/6,g=new G,h=.5/a;for(let m=0,_=0;m<u.length;m+=3,_+=2)switch(x.fromArray(u,m),c.copy(x),c.x-=Math.sign(c.x)*h,c.y-=Math.sign(c.y)*h,c.z-=Math.sign(c.z)*h,c.normalize(),u[m+0]=d.x*Math.sign(x.x)+c.x*r,u[m+1]=d.y*Math.sign(x.y)+c.y*r,u[m+2]=d.z*Math.sign(x.z)+c.z*r,l[m+0]=c.x,l[m+1]=c.y,l[m+2]=c.z,Math.floor(m/E)){case 0:g.set(1,0,0),f[_+0]=dn(g,c,"z","y",r,n),f[_+1]=1-dn(g,c,"y","z",r,t);break;case 1:g.set(-1,0,0),f[_+0]=1-dn(g,c,"z","y",r,n),f[_+1]=1-dn(g,c,"y","z",r,t);break;case 2:g.set(0,1,0),f[_+0]=1-dn(g,c,"x","z",r,e),f[_+1]=dn(g,c,"z","x",r,n);break;case 3:g.set(0,-1,0),f[_+0]=1-dn(g,c,"x","z",r,e),f[_+1]=1-dn(g,c,"z","x",r,n);break;case 4:g.set(0,0,1),f[_+0]=1-dn(g,c,"x","y",r,e),f[_+1]=1-dn(g,c,"y","x",r,t);break;case 5:g.set(0,0,-1),f[_+0]=dn(g,c,"x","y",r,e),f[_+1]=1-dn(g,c,"y","x",r,t);break}}static fromJSON(e){return new F0(e.width,e.height,e.depth,e.segments,e.radius)}}const Ii={bear:{name:"Bear",furs:["#6b4a33","#3b2a20","#c9b8a0"],snout:"muzzle",ears:"round",light:"#d8b58f"},raccoon:{name:"Raccoon",furs:["#7d7a78","#5f5a57"],snout:"short",ears:"pointy",light:"#e9e4de",mask:"#23201f"},owl:{name:"Owl",furs:["#8a6a4a","#b9b2a6","#4e4a52"],snout:"beak",ears:"tufts",light:"#e8d6b4",bigEyes:!0},cat:{name:"Cat",furs:["#e08a3a","#2c2a2e","#d9d4cc"],snout:"short",ears:"pointy",light:"#f3e6d6",whiskers:!0},goat:{name:"Goat",furs:["#d9ccb2","#7a6248"],snout:"long",ears:"side",light:"#efe6d4",horns:!0,beard:!0},badger:{name:"Badger",furs:["#3a3a3f"],snout:"long",ears:"round",light:"#f2f2f2",stripe:!0},rabbit:{name:"Rabbit",furs:["#e8e2da","#8a7360","#555"],snout:"short",ears:"long",light:"#fff6ee"},croc:{name:"Crocodile",furs:["#4f7a3a","#3a5f45"],snout:"croc",ears:"none",light:"#c9d18f",eyesTop:!0}},bE={none:"No hat",bowler:"Bowler",top:"Top hat",cap:"Cap",beanie:"Beanie",cowboy:"Cowboy hat",crown:"Crown"},SE={none:"Nothing",specs:"Round specs",shades:"Shades",monocle:"Monocle",patch:"Eyepatch"},wE={none:"Nothing",bowtie:"Bow tie",scarf:"Scarf",chain:"Gold chain",kerchief:"Neckerchief"},Jo=["#2e3b55","#5a1f24","#2f4a33","#3b2b4f","#1d1d22","#7a5a2a","#c9c2b0","#9a3b18"],Hi={species:"raccoon",fur:0,hat:"cap",eyes:"none",neck:"kerchief",jacket:0},vi={Moss:{species:"bear",fur:0,hat:"beanie",eyes:"none",neck:"scarf",jacket:2},Vex:{species:"raccoon",fur:1,hat:"cap",eyes:"shades",neck:"chain",jacket:4},Abacus:{species:"owl",fur:1,hat:"none",eyes:"specs",neck:"bowtie",jacket:0},Parrot:{species:"cat",fur:0,hat:"bowler",eyes:"none",neck:"kerchief",jacket:7},Juniper:{species:"goat",fur:0,hat:"cowboy",eyes:"none",neck:"kerchief",jacket:5},Bramble:{species:"badger",fur:0,hat:"none",eyes:"patch",neck:"chain",jacket:1},Nettle:{species:"rabbit",fur:1,hat:"top",eyes:"none",neck:"bowtie",jacket:3},Tansy:{species:"croc",fur:1,hat:"cap",eyes:"specs",neck:"scarf",jacket:6},dealer:{species:"croc",fur:0,hat:"top",eyes:"monocle",neck:"bowtie",jacket:4},double:{species:"cat",fur:1,hat:"crown",eyes:"none",neck:"chain",jacket:3},shade:{species:"owl",fur:2,hat:"beanie",eyes:"shades",neck:"scarf",jacket:4}},Ft=(i,e={})=>new Mt({color:i,roughness:.75,metalness:0,...e}),Wr=()=>Ft("#d4a93c",{metalness:.85,roughness:.3}),Lt=(i,e,t=16)=>new We(new hs(i,t,Math.round(t*.75)),e),Qt=(i,e,t,n,s=16)=>new We(new fn(i,e,t,s),n),Yn=(i,e,t,n)=>new We(new ii(i,e,t),n),Kn=(i,e,t,n=12)=>new We(new pa(i,e,n),t),ke=(i,e,t,n)=>(i.position.set(e,t,n),i);function TE(i,e){const t=i.furs[e.fur%i.furs.length],n=Ft(t),s=Ft(i.light),r=Ft("#141010",{roughness:.4}),a=new Gt,o=Lt(.48,n,20);o.scale.set(1,i.snout==="croc"?.82:.95,.95),a.add(o);const x=new Gt;a.add(x);const c=i.bigEyes?.15:.1,d=i.eyesTop?.26:.08,u=i.bigEyes?.2:.17;for(const h of[-1,1]){const m=ke(Lt(c,Ft(i.bigEyes?"#f6c945":"#fbf6ea",{roughness:.3})),h*u,d,.38),_=ke(Lt(c*.5,r),h*u,d,.38+c*.7);x.add(m,_)}if(a.userData.eyes=x,i.mask){const h=ke(Yn(.78,.18,.2,Ft(i.mask)),0,.08,.3);a.add(h)}if(i.stripe){const h=ke(Yn(.14,.12,.8,s),0,.42,0);h.scale.set(1,1,1),a.add(h)}if(i.snout==="muzzle"){const h=ke(Lt(.22,s),0,-.12,.38);h.scale.set(1.1,.8,1),a.add(h,ke(Lt(.08,r),0,-.05,.58))}else if(i.snout==="short")a.add(ke(Lt(.15,s),0,-.13,.4),ke(Lt(.05,Ft("#d77a8a")),0,-.07,.54));else if(i.snout==="long"){const h=Kn(.17,.42,s);h.rotation.x=Math.PI/2,a.add(ke(h,0,-.1,.55),ke(Lt(.06,r),0,-.1,.76))}else if(i.snout==="beak"){const h=Kn(.09,.26,Ft("#e0a23a"));h.rotation.x=Math.PI/2+.5,a.add(ke(h,0,-.08,.5))}else if(i.snout==="croc"){const h=ke(Yn(.42,.16,.7,n),0,-.05,.58),m=ke(Yn(.38,.1,.62,s),0,-.18,.52);a.add(h,m);for(let _=0;_<5;_++)for(const S of[-1,1]){const C=Kn(.025,.06,Ft("#fff"));C.rotation.x=Math.PI,a.add(ke(C,S*.18,-.15,.35+_*.11))}a.add(ke(Lt(.04,r),-.08,.04,.9),ke(Lt(.04,r),.08,.04,.9))}if(i.whiskers)for(const h of[-1,1])for(const m of[-1,1]){const _=Qt(.006,.006,.34,Ft("#eee"),4);_.rotation.z=Math.PI/2+m*.15*h,a.add(ke(_,h*.24,-.1+m*.03,.46))}if(i.ears==="round")for(const h of[-1,1]){const m=ke(Lt(.14,n),h*.34,.38,0);m.scale.set(1,1,.5),a.add(m)}if(i.ears==="pointy")for(const h of[-1,1]){const m=ke(Kn(.15,.3,n,4),h*.3,.48,0);m.rotation.z=-h*.3,a.add(m)}if(i.ears==="long")for(const h of[-1,1]){const m=ke(new We(new sr(.09,.55,4,8),n),h*.17,.82,-.02);m.rotation.z=-h*.12,a.add(m)}if(i.ears==="side")for(const h of[-1,1]){const m=ke(Lt(.16,n),h*.5,.12,0);m.scale.set(1.6,.5,.7),m.rotation.z=h*.4,a.add(m)}if(i.ears==="tufts")for(const h of[-1,1]){const m=ke(Kn(.08,.24,n,5),h*.28,.5,0);m.rotation.z=-h*.5,a.add(m)}if(i.horns)for(const h of[-1,1]){const m=new We(new kn(.16,.05,6,12,Math.PI*1.1),Ft("#bfae8a"));ke(m,h*.24,.42,-.08),m.rotation.set(0,h*Math.PI/2,0),a.add(m)}if(i.beard){const h=Kn(.1,.26,s,6);h.rotation.x=Math.PI,a.add(ke(h,0,-.42,.34))}const l=i.ears==="long"?.42:.4,f=new Gt;ke(f,0,l,0),a.add(f);const E=h=>Ft(h,{roughness:.6});if(e.hat==="bowler"){const h=ke(Lt(.32,E("#1b1714")),0,.06,0);h.scale.y=.75,f.add(h,ke(Qt(.48,.48,.04,E("#1b1714"),20),0,0,0),ke(Qt(.325,.325,.06,E("#5a1f24"),20),0,.06,0))}if(e.hat==="top"&&f.add(ke(Qt(.29,.31,.62,E("#151216"),20),0,.33,0),ke(Qt(.5,.5,.04,E("#151216"),20),0,.02,0),ke(Qt(.315,.315,.09,E("#7a1f2a"),20),0,.1,0)),e.hat==="cap"){const h=ke(Lt(.42,E("#c8322f")),0,-.04,0);h.scale.y=.6;const m=ke(Yn(.42,.04,.34,E("#c8322f")),0,-.07,.42);f.add(h,m)}if(e.hat==="beanie"){const h=ke(Lt(.46,E(e===vi.shade?"#18161b":"#2f6b8a")),0,-.05,0);h.scale.y=.72,f.add(h,ke(new We(new kn(.43,.06,8,20),E("#e9dcc0")),0,-.12,0)),f.children.at(-1).rotation.x=Math.PI/2,e!==vi.shade&&f.add(ke(Lt(.1,E("#e9dcc0")),0,.3,0))}if(e.hat==="cowboy"){const h=ke(Qt(.62,.62,.04,E("#7a5233"),24),0,0,0),m=ke(Qt(.26,.32,.34,E("#7a5233"),16),0,.18,0);f.add(h,m,ke(Qt(.325,.325,.06,E("#3a2416"),16),0,.06,0))}if(e.hat==="crown"){const h=Wr();f.add(ke(Qt(.3,.3,.2,h,16),0,.06,0));for(let m=0;m<6;m++){const _=m/6*Math.PI*2;f.add(ke(Kn(.06,.16,h,4),Math.sin(_)*.27,.22,Math.cos(_)*.27))}f.add(ke(Lt(.05,Ft("#c8322f",{roughness:.2})),0,.08,.3))}const g=.38+c*.9;if(e.eyes==="specs")for(const h of[-1,1]){const m=new We(new kn(c*1.25,.018,6,16),Ft("#b08a3a",{metalness:.7,roughness:.3}));a.add(ke(m,h*u,d,g))}if(e.eyes==="shades"){const h=Ft("#0b0b0d",{roughness:.15,metalness:.4});for(const m of[-1,1])a.add(ke(Yn(c*2.6,c*1.6,.04,h),m*u,d,g));a.add(ke(Yn(.5,.03,.03,h),0,d+c*.5,g))}if(e.eyes==="monocle"){a.add(ke(new We(new kn(c*1.35,.02,6,16),Wr()),u,d,g));const h=Qt(.008,.008,.4,Wr(),4);h.rotation.z=.3,a.add(ke(h,u+.08,d-.25,g-.02))}if(e.eyes==="patch"){a.add(ke(Qt(c*1.3,c*1.3,.03,r,12),-u,d,g-.01)),a.children.at(-1).rotation.x=Math.PI/2;const h=Yn(.9,.025,.02,r);h.rotation.z=-.5,a.add(ke(h,0,d+.12,.33))}return a.userData.fur=n,a}class b0{constructor(e=Hi,{scale:t=1.35}={}){this.look=e;const n=Ii[e.species]||Ii.bear,s=this.group=new Gt;s.scale.setScalar(t);const r=Ft(Jo[e.jacket%Jo.length],{roughness:.85}),a=Ft("#e9dcc0"),o=this.body=new Gt;s.add(o);const x=new We(new sr(.5,.6,6,16),r);x.scale.set(1,1,.72),ke(x,0,.35,0),x.castShadow=!0;const c=ke(Yn(.36,.5,.08,a),0,.55,.33);if(o.add(x,c),e.neck==="bowtie")for(const f of[-1,1]){const E=Kn(.09,.16,Ft("#8a1c22"),4);E.rotation.z=f*Math.PI/2,o.add(ke(E,f*.08,.85,.37))}if(e.neck==="scarf"){const f=new We(new kn(.3,.09,8,20),Ft("#b8452f"));f.rotation.x=Math.PI/2,o.add(ke(f,0,.95,.02))}if(e.neck==="chain"){const f=new We(new kn(.28,.025,6,24),Wr());f.rotation.x=Math.PI/2-.5,o.add(ke(f,0,.82,.12))}if(e.neck==="kerchief"){const f=Kn(.18,.26,Ft("#c8322f"),3);f.rotation.x=Math.PI,o.add(ke(f,0,.8,.36))}const d=this.head=TE(n,e);ke(d,0,1.45,.05),d.traverse(f=>{f.isMesh&&(f.castShadow=!0)}),o.add(d);const u=d.userData.fur;this.arms=[-1,1].map(f=>{const E=new Gt;ke(E,f*.56,.82,.02);const g=new We(new sr(.13,.85,4,10),r);g.rotation.x=Math.PI/2,ke(g,0,0,.5),g.castShadow=!0;const h=ke(Lt(.15,u),0,0,1.02);return h.castShadow=!0,E.add(g,h),o.add(E),E.userData.hand=h,E}),this.rest=[this.aim(this.arms[0],new G(-.42,-.02,1)),this.aim(this.arms[1],new G(.42,-.02,1))],this.arms.forEach((f,E)=>f.quaternion.copy(this.rest[E]));const l=this.glass=new Gt;l.add(Qt(.09,.075,.18,new Qc({color:"#ffffff",transparent:!0,opacity:.35,roughness:.05}),12)),l.add(ke(Qt(.075,.068,.12,Ft("#d2281e",{emissive:"#5a0800",roughness:.3}),12),0,-.02,0)),ke(l,.85,.09,1.05),s.add(l),this.glassHome=l.position.clone(),this.puffs=Array.from({length:6},()=>{const f=Lt(.07,new ta({color:"#ffffff",transparent:!0,opacity:0}),8);return d.add(f),f}),this.t=Math.random()*10,this.blinkAt=2+Math.random()*3,this.busy=null,this.flush=0,this.thinking=!1}aim(e,t){const n=new G(0,0,1),s=t.clone().sub(e.position).normalize();return new on().setFromUnitVectors(n,s)}update(e){this.t+=e;const t=this.t;this.busy||(this.body.position.y=Math.sin(t*1.6)*.015,this.head.rotation.y=Math.sin(t*.5)*.12+(this.thinking?Math.sin(t*2.2)*.08:0),this.head.rotation.z=this.thinking?.18:Math.sin(t*.7)*.03,this.body.rotation.x=this.thinking?.12:0);const n=this.head.userData.eyes;t>this.blinkAt&&(n.scale.y=.1,t>this.blinkAt+.12&&(n.scale.y=1,this.blinkAt=t+2+Math.random()*4)),this.flush>0&&(this.flush=Math.max(0,this.flush-e*.35),this.head.userData.fur.emissive.setRGB(this.flush*.8,0,0),this.puffs.forEach((s,r)=>{const a=(t*.8+r/6)%1;s.position.set(Math.sin(r*2.1)*.35,.3+a*.9,-.1+Math.cos(r)*.2),s.scale.setScalar(.6+a*1.4),s.material.opacity=this.flush*(1-a)*.7}))}async anim(e,t,n){await e.tween(t,n)}async tapBid(e){if(this.busy)return;this.busy="tap";const t=this.arms[1],n=this.rest[1],s=this.aim(t,new G(.3,.5,.95));await e.tween(160,r=>t.quaternion.slerpQuaternions(n,s,r)),await e.tween(120,r=>t.quaternion.slerpQuaternions(s,n,r*r)),this.head.rotation.x=.15,await e.tween(160,r=>{this.head.rotation.x=.15*(1-r)}),this.busy=null}async slam(e){this.busy="slam";const t=this.arms.map((n,s)=>this.aim(n,new G(s?.5:-.5,.9,.8)));await e.tween(220,n=>{this.arms.forEach((s,r)=>s.quaternion.slerpQuaternions(this.rest[r],t[r],n)),this.body.position.y=n*.15,this.body.rotation.x=n*.25}),await e.tween(110,n=>{this.arms.forEach((s,r)=>s.quaternion.slerpQuaternions(t[r],this.rest[r],n)),this.body.position.y=.15*(1-n)}),e.shake(.35),await e.tween(420,n=>{this.head.rotation.y=Math.sin(n*Math.PI*4)*.35*(1-n)}),this.body.rotation.x=0,this.busy=null}async drink(e){this.busy="drink";const t=this.arms[1],n=this.rest[1],s=new G(.12,1.25,.55),r=this.aim(t,s),a=t.userData.hand,o=this.glass,x=this.glassHome.clone();await e.tween(260,c=>{t.quaternion.slerpQuaternions(n,this.aim(t,new G(.6,.05,1)),c)}),await e.tween(420,c=>{t.quaternion.slerpQuaternions(this.aim(t,new G(.6,.05,1)),r,c);const d=new G;a.getWorldPosition(d),this.group.worldToLocal(d),o.position.lerpVectors(x,d.add(new G(0,.1,.05)),Math.min(1,c*1.3)),this.head.rotation.x=-.45*c}),await e.tween(260,()=>{}),this.flush=1,await e.tween(300,c=>{t.quaternion.slerpQuaternions(r,n,c),o.position.lerpVectors(o.position.clone(),x,c),this.head.rotation.x=-.45*(1-c)}),o.position.copy(x),await e.tween(500,c=>{this.body.position.x=Math.sin(c*60)*.03*(1-c)}),this.body.position.x=0,this.busy=null}async cheer(e){this.busy="cheer";const t=this.arms.map((n,s)=>this.aim(n,new G(s?.7:-.7,2,.3)));await e.tween(260,n=>this.arms.forEach((s,r)=>s.quaternion.slerpQuaternions(this.rest[r],t[r],n))),await e.tween(500,n=>{this.body.position.y=Math.abs(Math.sin(n*Math.PI*2))*.12}),await e.tween(260,n=>this.arms.forEach((s,r)=>s.quaternion.slerpQuaternions(t[r],this.rest[r],n))),this.busy=null}async slump(e){this.busy="slump",await e.tween(500,t=>{this.body.rotation.x=.35*t,this.head.rotation.x=.4*t}),this.busy="out"}}let un=null;const Za=new Map;function Qn(i,e=160){const t=JSON.stringify(i)+e;if(Za.has(t))return Za.get(t);if(!un){const a=document.createElement("canvas"),o=new M0({canvas:a,alpha:!0,antialias:!0,preserveDrawingBuffer:!0});o.outputColorSpace=St;const x=new C0;x.add(new B0("#fff1dc","#2a1a20",1.6));const c=new nl("#ffd9a0",2.2);c.position.set(2,3,4),x.add(c);const d=new jt(30,1,.1,50);un={renderer:o,scene:x,cam:d}}un.renderer.setPixelRatio(1),un.renderer.setSize(e,e,!1);const n=new b0(i,{scale:1});un.scene.add(n.group);const s=i.hat==="top"||i.species==="rabbit";un.cam.position.set(.9,1.75+(s?.2:0),3.4),un.cam.lookAt(0,1.45+(s?.2:0),0),un.renderer.render(un.scene,un.cam);const r=un.renderer.domElement.toDataURL();return un.scene.remove(n.group),n.group.traverse(a=>{a.isMesh&&a.geometry.dispose()}),Za.set(t,r),r}function RE(i){const e=new M0({canvas:i,alpha:!0,antialias:!0});e.outputColorSpace=St,e.setPixelRatio(Math.min(devicePixelRatio,2));const t=new C0;t.add(new B0("#fff1dc","#2a1a20",1.4));const n=new el("#ffd9a0",40,20,.6,.5);n.position.set(1.5,5,4),t.add(n);const s=new jt(32,1,.1,50);s.position.set(0,1.5,4.6),s.lookAt(0,1.05,0);const r=Qt(.9,.9,.08,Ft("#3a2416"),32);r.position.y=-.62,t.add(r);let a=null,o=!0,x=performance.now();const c={tween:(l,f)=>new Promise(E=>{const g=performance.now(),h=()=>{const m=Math.min(1,(performance.now()-g)/l);f(m),m<1?requestAnimationFrame(h):E()};h()}),shake(){}},d=l=>{a&&t.remove(a.group),a=new b0(l,{scale:1}),a.group.position.y=-.55,a.glass.visible=!1,t.add(a.group)},u=()=>{if(!o)return;requestAnimationFrame(u);const l=i.clientWidth,f=i.clientHeight;i.width!==Math.round(l*e.getPixelRatio())&&(e.setSize(l,f,!1),s.aspect=l/f,s.updateProjectionMatrix());const E=performance.now(),g=(E-x)/1e3;x=E,a&&(a.update(g),a.group.rotation.y=Math.sin(E/1400)*.5),e.render(t,s)};return u(),{set:d,cheer:()=>a?.cheer(c),stop:()=>{o=!1,e.dispose()}}}const Qx={1:[[.5,.5]],2:[[.27,.27],[.73,.73]],3:[[.27,.27],[.5,.5],[.73,.73]],4:[[.27,.27],[.73,.27],[.27,.73],[.73,.73]],5:[[.27,.27],[.73,.27],[.5,.5],[.27,.73],[.73,.73]],6:[[.27,.25],[.73,.25],[.27,.5],[.73,.5],[.27,.75],[.73,.75]]},ia={standard:{body:"#efe6cf",pip:"#1d1a17"},loaded:{body:"#b3262d",pip:"#fff4e0",hot:"#ffcc33"},glass:{body:"#9fd8ff",pip:"#ffffff"},lead:{body:"#555a61",pip:"#e7e2da"},echo:{body:"#6a4bcf",pip:"#f3eaff"},split:{body:"#1f9c95",pip:"#fff6e6"}},Zo=[3,4,1,6,2,5],PE=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];function fl(i,e,t={}){const s=document.createElement("canvas");s.width=s.height=128;const r=s.getContext("2d");r.fillStyle=i.body,r.fillRect(0,0,128,128);const a=r.createRadialGradient(128*.35,128*.3,128*.1,128*.5,128*.5,128*.75);a.addColorStop(0,"rgba(255,255,255,.12)"),a.addColorStop(1,"rgba(0,0,0,.12)"),r.fillStyle=a,r.fillRect(0,0,128,128);const o=(x,c,d,u)=>{r.fillStyle=u,r.beginPath(),r.arc(x,c,d,0,Math.PI*2),r.fill(),r.fillStyle="rgba(0,0,0,.25)",r.beginPath(),r.arc(x+d*.15,c+d*.2,d*.8,0,Math.PI*2),r.fill(),r.fillStyle=u,r.beginPath(),r.arc(x,c,d*.82,0,Math.PI*2),r.fill()};if(t.question)return r.fillStyle=i.pip,r.font="700 88px Georgia, serif",r.textAlign="center",r.textBaseline="middle",r.fillText("?",128/2,128/2+4),s;if(t.split){r.fillStyle="rgba(0,0,0,.3)",r.fillRect(128/2-2,10,4,108);for(const[x,c]of t.split.entries())for(const[d,u]of Qx[c])o(x*128/2+d*128/2,u*128,6.5,i.pip);return s}for(const[x,c]of Qx[e])o(x*128,c*128,e===1?15:11,t.hot?i.hot:i.pip);return s}function pl(i){const e=new as(i);return e.anisotropy=4,e.colorSpace=St,e}const Qa=new Map;function jx(i){const e=i.type+(i.type==="loaded"?i.loadedFace:"");if(Qa.has(e))return Qa.get(e);const t=ia[i.type],n=Zo.map(s=>{const r=i.type==="lead"?1:s,a=pl(fl(t,r,{hot:i.type==="loaded"&&s===i.loadedFace}));return i.type==="glass"?new Qc({map:a,transparent:!0,opacity:.72,roughness:.08,clearcoat:1,clearcoatRoughness:.05}):i.type==="lead"?new Mt({map:a,metalness:.75,roughness:.35}):new Mt({map:a,roughness:.45,metalness:.02})});return Qa.set(e,n),n}const ec=i=>1-Math.pow(1-i,3),ja=i=>i<.5?4*i*i*i:1-Math.pow(-2*i+2,3)/2;class LE{constructor(e){this.canvas=e;const t=this.renderer=new M0({canvas:e,antialias:!0,powerPreference:"high-performance"});t.setPixelRatio(Math.min(devicePixelRatio||1,1.75)),t.shadowMap.enabled=!0,t.shadowMap.type=Hs,t.outputColorSpace=St,t.toneMapping=l0,t.toneMappingExposure=1.05;const n=this.scene=new C0;n.background=new Ke("#0b0807"),n.fog=new A0("#0b0807",9,26),this.camera=new jt(55,1,.1,60),this.mode="seat",this.camPos=new G,this.camAt=new G,this.views={},n.add(new B0("#ffd7a8","#120a10",.35));const s=this.lamp=new el("#ffcf8a",160,18,.72,.5,1.4);s.position.set(0,6.2,0),s.target.position.set(0,0,.2),s.castShadow=!0,s.shadow.mapSize.set(1024,1024),s.shadow.bias=-4e-4,s.shadow.radius=4,n.add(s,s.target);const r=new nl("#ffd9b0",.9);r.position.set(0,4,9),n.add(r);const a=new We(new fn(.02,.02,4,6),new Mt({color:"#111"}));a.position.set(0,9,0),n.add(a);const o=new We(new pa(.9,.6,24,1,!0),new Mt({color:"#2f5a3e",side:pn,roughness:.5,metalness:.3}));o.position.set(0,6.8,0),n.add(o);const x=new We(new hs(.2,12,8),new ta({color:"#fff1c8"}));x.position.set(0,6.55,0),n.add(x);const c=document.createElement("canvas");c.width=256,c.height=256;const d=c.getContext("2d");d.fillStyle="#2a1712",d.fillRect(0,0,256,256);for(let W=0;W<16;W++)for(let V=0;V<8;V++){const ae=W%2*16,ue=30+Math.random()*18;d.fillStyle=`hsl(${10+Math.random()*10},${35+Math.random()*15}%,${ue*.55}%)`,d.fillRect(V*32+ae-16+1,W*16+1,30,14)}const u=new as(c);u.colorSpace=St,u.wrapS=u.wrapT=er,u.repeat.set(10,3);const l=new We(new fn(14,14,12,48,1,!0),new Mt({map:u,side:en,roughness:.95}));l.position.y=3.5,n.add(l);const f=(W,V,ae,ue)=>{const H=document.createElement("canvas");H.width=W,H.height=V;const re=H.getContext("2d");re.fillStyle=ae,re.fillRect(0,0,W,V);for(let Ce=0;Ce<ue;Ce++){re.strokeStyle=`rgba(0,0,0,${.08+Math.random()*.12})`,re.lineWidth=1+Math.random()*2,re.beginPath();const he=Math.random()*V;re.moveTo(0,he);for(let we=0;we<=W;we+=16)re.lineTo(we,he+Math.sin(we/30+Ce)*3);re.stroke()}for(let Ce=0;Ce<40;Ce++){re.strokeStyle="rgba(255,230,190,.05)",re.beginPath();const he=Math.random()*W,we=Math.random()*V;re.moveTo(he,we),re.lineTo(he+Math.random()*40-20,we+Math.random()*6),re.stroke()}const ce=new as(H);return ce.colorSpace=St,ce.wrapS=ce.wrapT=er,ce},E=f(256,256,"#3a2418",60);E.repeat.set(6,6);const g=new We(new Vs(14,48),new Mt({map:E,roughness:.9}));g.rotation.x=-Math.PI/2,g.position.y=-2.6,g.receiveShadow=!0,n.add(g);const h=new Gt;h.position.set(0,-2.6,-10.5),n.add(h);const m=new We(new ii(14,2.2,1.2),new Mt({map:f(256,64,"#4a2c1a",20),roughness:.6}));m.position.y=1.1,h.add(m);const _=["#2f6b3a","#7a3b12","#9ab8c9","#5a1f24","#c9a24a","#2b4a6a"];for(let W=0;W<3;W++){const V=new We(new ii(12,.12,.7),new Mt({color:"#3a2214"}));V.position.set(0,3.6+W*1.3,-.9),h.add(V);for(let ae=0;ae<18;ae++){const ue=_[(ae*7+W*3)%_.length],H=new Mt({color:ue,roughness:.15,metalness:.1,emissive:ue,emissiveIntensity:.25,transparent:!0,opacity:.9}),re=.6+(ae*13+W)%5*.08,ce=new We(new fn(.13,.15,re,10),H);ce.position.set(-5.5+ae*.65,3.66+W*1.3+re/2,-.9);const Ce=new We(new fn(.04,.06,.25,8),H);Ce.position.set(ce.position.x,ce.position.y+re/2+.12,-.9),h.add(ce,Ce)}}const S=(W,V,ae)=>{const ue=document.createElement("canvas");ue.width=512,ue.height=128;const H=ue.getContext("2d");H.font='700 92px "Bebas Neue", Impact, sans-serif',H.textAlign="center",H.textBaseline="middle",H.shadowColor=V,H.shadowBlur=28,H.fillStyle=V,H.fillText(W,256,68),H.shadowBlur=8,H.fillStyle="#fff",H.globalAlpha=.55,H.fillText(W,256,68);const re=new as(ue);return re.colorSpace=St,new We(new Cs(ae,ae/4),new ta({map:re,transparent:!0,depthWrite:!1}))};this.neonA=S("BLUFF","#ff4f8b",4.2),this.neonA.position.set(-2.6,7.6,-10.9),n.add(this.neonA),this.neonB=S("RUN","#39d0c0",3),this.neonB.position.set(2.8,7.6,-10.9),n.add(this.neonB);const C=new Sx("#ff4f8b",18,12,1.6);C.position.set(-3,7,-9.5),n.add(C);const D=new Sx("#39d0c0",14,12,1.6);D.position.set(3,7,-9.5),n.add(D),this.neonLights=[C,D];const v=new We(new fn(4.3,4.3,.3,64),new Mt({map:f(512,512,"#4a2a17",90),roughness:.55}));v.position.y=-.15,v.receiveShadow=!0,v.castShadow=!0,n.add(v);const p=document.createElement("canvas");p.width=p.height=256;const A=p.getContext("2d"),B=A.createRadialGradient(128,128,20,128,128,128);B.addColorStop(0,"#2b6a46"),B.addColorStop(1,"#173d29"),A.fillStyle=B,A.fillRect(0,0,256,256);for(let W=0;W<5e3;W++)A.fillStyle=Math.random()<.5?"rgba(0,0,0,.08)":"rgba(255,255,255,.035)",A.fillRect(Math.random()*256,Math.random()*256,1,1);for(let W=0;W<14;W++){A.strokeStyle="rgba(0,0,0,.18)",A.lineWidth=2,A.beginPath();const V=Math.random()*256,ae=Math.random()*256;A.arc(V,ae,10+Math.random()*8,0,6.3),A.stroke()}const y=new as(p);y.colorSpace=St;const F=new We(new Vs(3.7,64),new Mt({map:y,roughness:.95}));F.rotation.x=-Math.PI/2,F.position.y=.006,F.receiveShadow=!0,n.add(F);const w=new We(new kn(3.72,.04,6,96),new Mt({color:"#c9a24a",metalness:.85,roughness:.3}));w.rotation.x=Math.PI/2,w.position.y=.02,n.add(w);const P=new We(new fn(.5,.9,2.4,16),new Mt({color:"#2a1810"}));P.position.y=-1.4,n.add(P);const T=(W,V,ae)=>{const ue=new Mt({color:ae,roughness:.1,transparent:!0,opacity:.85}),H=new We(new fn(.17,.19,.7,12),ue);H.position.set(W,.35,V),H.castShadow=!0;const re=new We(new fn(.06,.09,.35,10),ue);re.position.set(W,.87,V),re.castShadow=!0,n.add(H,re)};T(-3.2,1.2,"#2f6b3a"),T(3.3,.9,"#7a3b12"),T(2.9,-1.8,"#2f6b3a");const k=new We(new hs(.42,16,8,0,Math.PI*2,Math.PI/2,Math.PI/2),new Mt({color:"#7a4a28",side:pn}));k.rotation.x=Math.PI,k.position.set(-2.8,.42,-1.2),n.add(k);for(let W=0;W<14;W++){const V=new We(new hs(.07,6,4),new Mt({color:"#c99a5a"}));V.position.set(-2.8+(Math.random()-.5)*.45,.3+Math.random()*.1,-1.2+(Math.random()-.5)*.45),n.add(V)}const z=new tn,L=220,J=new Float32Array(L*3);for(let W=0;W<L;W++){const V=Math.random()*6.28,ae=Math.random()*3;J.set([Math.cos(V)*ae,Math.random()*6,Math.sin(V)*ae],W*3)}z.setAttribute("position",new _i(J,3)),this.dust=new Au(z,new qc({color:"#ffe2b0",size:.035,transparent:!0,opacity:.55,depthWrite:!1})),n.add(this.dust),this.cupGeo=new v0([[.62,0],[.66,.05],[.6,.85],[.52,.95],[.5,.95],[.56,.84],[.6,.06],[.58,.02]].map(([W,V])=>new Je(W,V)),24),this.cupMat=new Mt({color:"#6b3a22",roughness:.7,side:pn}),this.dieGeo=new F0(.6,.6,.6,3,.09),this.seats=[],this.tweens=[],this.shakeT=0,this.shakeAmp=0,this.clock=new Tu?{t:performance.now(),getDelta(){const W=performance.now(),V=(W-this.t)/1e3;return this.t=W,Math.min(V,.1)}}:new Pu,this.resize(),this.setView("seat",0),addEventListener("resize",()=>this.resize());const X=()=>{requestAnimationFrame(X),this.frame()};X()}resize(){const e=this.canvas.clientWidth||innerWidth,t=this.canvas.clientHeight||innerHeight;this.renderer.setSize(e,t,!1),this.camera.aspect=e/t;const n=e/t<1.05;if(this.views={seat:{pos:new G(0,n?4.6:4,n?7.9:7.2),at:new G(0,1.25,-1.6),fov:n?60:46},top:{pos:new G(0,n?11.4:9.5,n?6.2:5.6),at:new G(0,0,-.4),fov:n?56:44}},!this.tweening){const s=this.views[this.mode];this.camPos.copy(s.pos),this.camAt.copy(s.at),this.camera.fov=s.fov}this.camera.updateProjectionMatrix()}async setView(e,t=650){this.mode=e;const n=this.views[e],s=this.camPos.clone(),r=this.camAt.clone(),a=this.camera.fov;if(!t){this.camPos.copy(n.pos),this.camAt.copy(n.at),this.camera.fov=n.fov,this.camera.updateProjectionMatrix();return}this.tweening=!0,await this.tween(t,o=>{const x=ja(o);this.camPos.lerpVectors(s,n.pos,x),this.camAt.lerpVectors(r,n.at,x),this.camera.fov=a+(n.fov-a)*x,this.camera.updateProjectionMatrix()}),this.tweening=!1}setup(e,{looks:t={}}={}){for(const s of this.seats)this.scene.remove(s.group),s.char&&this.scene.remove(s.char.group);this.seats=[];const n=e.players.length-1;e.players.forEach((s,r)=>{let a,o,x;if(s.human)a=-.3,o=2.45,x=0;else{const h=r-1,m=n===1?0:n===2?.62:.95;x=n===1?0:-m+2*m*h/(n-1),a=Math.sin(x)*2.25,o=-Math.cos(x)*2.25}const c=new Gt;c.position.set(a,0,o),c.rotation.y=-x,this.scene.add(c);const d=new Gt,u=new We(this.cupGeo,this.cupMat);u.castShadow=!0;const l=new We(new Vs(.52,24),this.cupMat);l.rotation.x=-Math.PI/2,l.position.y=.95;const f=new We(new kn(.645,.03,6,24),new Mt({color:s.boss?"#c9a24a":"#3b1d10",metalness:s.boss?.8:0,roughness:.4}));f.rotation.x=Math.PI/2,f.position.y=.12,d.add(u,l,f),d.scale.setScalar(1.15),c.add(d);const E=new Gt;c.add(E);let g=null;if(!s.human){const h=t[s.id]||vi[s.boss]||vi[s.name]||vi.Moss;g=new b0(h,{scale:1.5});const m=4.15;g.group.position.set(Math.sin(x)*m,-.05,-Math.cos(x)*m),g.group.rotation.y=-x,g.group.traverse(_=>{_.isMesh&&(_.castShadow=!0)}),this.scene.add(g.group)}this.seats.push({id:s.id,human:!!s.human,group:c,cup:d,dice:E,meshes:[],lifted:!1,char:g})})}character(e){return this.seat(e)?.char||null}cardTexture(e){if(this._ctex=this._ctex||new Map,this._ctex.has(e))return this._ctex.get(e);const t=256,n=360,s=document.createElement("canvas");s.width=t,s.height=n;const r=s.getContext("2d"),a=(x,c,d,u,l)=>{r.beginPath(),r.moveTo(x+l,c),r.arcTo(x+d,c,x+d,c+u,l),r.arcTo(x+d,c+u,x,c+u,l),r.arcTo(x,c+u,x,c,l),r.arcTo(x,c,x+d,c,l),r.closePath()};if(e==="back"){r.fillStyle="#6e1a1d",a(0,0,t,n,22),r.fill(),r.strokeStyle="#d4a93c",r.lineWidth=6,a(14,14,t-28,n-28,14),r.stroke(),r.globalAlpha=.25,r.strokeStyle="#f1d27a",r.lineWidth=2;for(let x=-n;x<t+n;x+=18)r.beginPath(),r.moveTo(x,20),r.lineTo(x+n,n-20),r.stroke(),r.beginPath(),r.moveTo(x+n,20),r.lineTo(x,n-20),r.stroke();r.globalAlpha=1,r.fillStyle="#6e1a1d",r.beginPath(),r.arc(t/2,n/2,46,0,7),r.fill(),r.strokeStyle="#d4a93c",r.lineWidth=5,r.stroke(),r.fillStyle="#d4a93c",r.font='400 58px "Bebas Neue", Impact, sans-serif',r.textAlign="center",r.textBaseline="middle",r.fillText("BR",t/2,n/2+3)}else{const x={K:"#1d2a44",Q:"#8a1c22",A:"#1d1a17",J:"#5a2a8a"}[e];r.fillStyle="#f2e7cf",a(0,0,t,n,22),r.fill(),r.strokeStyle="#c9b28a",r.lineWidth=4,a(10,10,t-20,n-20,14),r.stroke(),r.fillStyle=x,r.textAlign="center",r.textBaseline="middle",r.font='400 64px "Bebas Neue", Impact, sans-serif';const c=e==="J"?"★":e;if(r.fillText(c,40,50),r.save(),r.translate(t-40,n-50),r.rotate(Math.PI),r.fillText(c,0,0),r.restore(),r.save(),r.translate(t/2,n/2),e==="K"&&(r.beginPath(),r.moveTo(-60,30),r.lineTo(-60,-30),r.lineTo(-30,5),r.lineTo(0,-45),r.lineTo(30,5),r.lineTo(60,-30),r.lineTo(60,30),r.closePath(),r.fill(),r.fillRect(-60,38,120,14)),e==="Q"){for(let d=0;d<6;d++)r.rotate(Math.PI/3),r.beginPath(),r.ellipse(0,-30,18,34,0,0,7),r.fill();r.fillStyle="#f2e7cf",r.beginPath(),r.arc(0,0,16,0,7),r.fill()}if(e==="A"&&(r.beginPath(),r.moveTo(0,-70),r.lineTo(52,0),r.lineTo(0,70),r.lineTo(-52,0),r.closePath(),r.fill()),e==="J"){r.beginPath();for(let d=0;d<10;d++){const u=d%2?30:72,l=d*Math.PI/5-Math.PI/2;r.lineTo(Math.cos(l)*u,Math.sin(l)*u)}r.closePath(),r.fill()}r.restore(),r.font='400 38px "Bebas Neue", Impact, sans-serif',r.fillText({K:"KING",Q:"QUEEN",A:"ACE",J:"JOKER"}[e],t/2,n-52)}const o=new as(s);return o.colorSpace=St,o.anisotropy=4,this._ctex.set(e,o),o}makeCard(e=null){const t=new Gt,n=this._cgeo||(this._cgeo=new Cs(.72,1.01)),s=new We(n,new Mt({map:this.cardTexture("back"),roughness:.6})),r=new We(n,new Mt({map:this.cardTexture(e||"A"),roughness:.5}));return r.rotation.y=Math.PI,r.visible=!!e,s.castShadow=r.castShadow=!0,t.add(s,r),t.userData={front:r,back:s},t}setCardFace(e,t){e.userData.front.material.map=this.cardTexture(t),e.userData.front.material.needsUpdate=!0,e.userData.front.visible=!0}cardMode(e){this.cards=e;for(const t of this.seats)t.cup.visible=!e,t.dice.visible=!e&&t.human;this.cardRoot||(this.cardRoot=new Gt,this.scene.add(this.cardRoot)),this.clearCards()}clearCards(){this.cardRoot&&(this.cardRoot.clear(),this.fans=new Map,this.pile=[],this.lastPlay=[],this.tableCard&&(this.scene.remove(this.tableCard),this.tableCard=null))}dealCards(e,t){this.clearCards();for(const n of this.seats){if(n.human)continue;const s=e[n.id]||0,r=[];for(let a=0;a<s;a++){const o=this.makeCard();this.cardRoot.add(o),r.push(o)}this.fans.set(n.id,r),this.layoutFan(n)}if(t){const n=this.tableCard=this.makeCard(t);n.scale.setScalar(1.25),n.position.set(0,.03,-.55),n.rotation.set(-Math.PI/2,0,0),n.rotateY(Math.PI),this.scene.add(n)}}layoutFan(e){e.group.updateMatrixWorld(!0);const t=this.fans.get(e.id)||[];t.forEach((n,s)=>{const r=s-(t.length-1)/2,a=new G(r*.2,1.05+Math.abs(r)*-.03,-1.25-Math.abs(r)*.01);n.position.copy(a.applyMatrix4(e.group.matrixWorld)),n.scale.setScalar(.85),n.quaternion.copy(e.group.quaternion).multiply(new on().setFromEuler(new En(-.25,0,-r*.12)))})}async playCards(e,t){const n=this.seat(e);if(!n)return;const s=this.fans.get(e)||[],r=[];for(let c=0;c<t;c++){let d=s.pop();d||(d=this.makeCard(),d.position.set(n.group.position.x,.6,n.group.position.z+(n.human?.6:0)),d.rotation.set(-1.2,0,0),this.cardRoot.add(d)),r.push(d)}n&&!n.human&&this.layoutFan(n);const a=this.pile.length,o=r.map(c=>({p:c.position.clone(),q:c.quaternion.clone()})),x=r.map((c,d)=>{const u=a+d;return{p:new G((this.R2(u)-.5)*.5,.02+u*.006,.35+(this.R2(u+7)-.5)*.4),q:new on().setFromEuler(new En(-Math.PI/2,0,(this.R2(u+3)-.5)*1.2))}});await this.tween(420,c=>{const d=ec(c);r.forEach((u,l)=>{u.position.lerpVectors(o[l].p,x[l].p,d),u.position.y+=Math.sin(c*Math.PI)*.5,u.quaternion.slerpQuaternions(o[l].q,x[l].q,d)})}),this.pile.push(...r),this.lastPlay=r}R2(e){const t=Math.sin(e*127.1+311.7)*43758.5453;return t-Math.floor(t)}async revealPlay(e,t,n){const s=this.lastPlay.length?this.lastPlay:this.pile.slice(-e.length);s.forEach((c,d)=>this.setCardFace(c,e[d]?.rank||"A"));const r=s.map(c=>c.quaternion.clone()),a=s.map(c=>c.position.clone()),o=s.map((c,d)=>new on().setFromEuler(new En(-Math.PI/2-.5,Math.PI,(d-(s.length-1)/2)*.15))),x=s.map((c,d)=>new G((d-(s.length-1)/2)*.85,.9,.7));await this.tween(600,c=>{const d=ja(c);s.forEach((u,l)=>{u.quaternion.slerpQuaternions(r[l],o[l],d),u.position.lerpVectors(a[l],x[l],d)})}),s.forEach((c,d)=>{const u=e[d]&&(e[d].rank===t||e[d].rank==="J"),l=c.userData.front.material;l.emissive=new Ke(u?"#1f8a4a":"#a3211a"),l.emissiveIntensity=u?.25:.45}),n&&this.shake(.25)}seat(e){return this.seats.find(t=>t.id===e)}screenPos(e,t=1.4){const n=this.seat(e);if(!n)return null;const s=n.char?n.char.group:n.group,r=new G(0,n.char?2.45:t,0).applyMatrix4(s.matrixWorld).project(this.camera),a=this.canvas.getBoundingClientRect();return{x:a.left+(r.x*.5+.5)*a.width,y:a.top+(-r.y*.5+.5)*a.height}}tween(e,t,n){return new Promise(s=>this.tweens.push({t0:performance.now(),ms:e,fn:t,done:()=>{n?.(),s()}}))}shake(e=.25,t=400){this.shakeAmp=e,this.shakeT=t}layout(e,t=.56){const n=[],s=Math.min(e,e>4?3:e);for(let r=0;r<e;r++){const a=Math.floor(r/s),o=r%s,x=Math.min(s,e-a*s);n.push([(o-(x-1)/2)*t,(a-(Math.ceil(e/s)-1)/2)*t])}return n}quatFor(e,t){const n=Zo.indexOf(e),s=new G(...PE[n]),r=new on().setFromUnitVectors(s,new G(0,1,0));return new on().setFromAxisAngle(new G(0,1,0),t).multiply(r)}buildDice(e,t,{hideSixes:n=!1}={}){e.dice.clear(),e.meshes=[];const s=this.layout(t.length,e.human?.8:.66);t.forEach((r,a)=>{let o=jx(r);const x=r.type==="lead"?1:r.face;if(r.type==="split"||n&&r.face===6&&r.type!=="split"){const d=Zo.indexOf(x);o=[...o];const u=ia[r.type],l=o[d].clone();l.map=pl(fl(u,x,r.type==="split"?{split:[r.face,r.face2]}:{question:!0})),o[d]=l}const c=new We(this.dieGeo,o);c.castShadow=!0,c.receiveShadow=!0,c.position.set(s[a][0],.3,s[a][1]),c.quaternion.copy(this.quatFor(x,(Math.random()-.5)*.5)),c.userData={die:r,base:c.position.clone()},e.dice.add(c),e.meshes.push(c)})}async liftCup(e,t=!0,n=420){if(e.lifted===t)return;e.lifted=t;const s=e.cup,a=(e.human?new G(2.25,0,.55):new G(0,1.4,-.95)).applyQuaternion(e.group.quaternion.clone().invert()),o=s.position.clone(),x=s.rotation.x,c=t?a:new G(0,0,0),d=t?e.human?0:-.35:0;await this.tween(n,u=>{const l=ja(u);s.position.lerpVectors(o,c,l),s.rotation.x=x+(d-x)*l})}async roll(e){const t=e.human;await Promise.all(this.seats.map(s=>this.liftCup(s,!1,260)));for(const s of this.seats){const r=e.players.find(a=>a.id===s.id);this.buildDice(s,r.out?[]:r.dice,{hideSixes:s.human&&e.rules.hideSixes}),s.dice.visible=!r.out&&s.human,s.cup.visible=!r.out}await this.tween(700,s=>{for(const r of this.seats)r.cup.position.x=Math.sin(s*60+r.group.position.x*3)*.08*(1-s),r.cup.rotation.z=Math.sin(s*47+r.group.position.z)*.12*(1-s)},()=>this.seats.forEach(s=>{s.cup.position.x=0,s.cup.rotation.z=0}));const n=this.seat(t.id);if(!t.out){const s=n.meshes.map(r=>({q0:new on().setFromEuler(new En(Math.random()*6,Math.random()*6,Math.random()*6)),q1:r.quaternion.clone(),p:r.userData.base.clone()}));n.meshes.forEach((r,a)=>r.quaternion.copy(s[a].q0)),this.liftCup(n,!0,380),await this.tween(620,r=>{n.meshes.forEach((a,o)=>{const x=s[o],c=ec(Math.min(1,r*1.1+o*.03));a.quaternion.slerpQuaternions(x.q0,x.q1,c),a.position.y=.3+Math.abs(Math.sin(c*Math.PI*2.2))*.6*(1-c)})})}}async refreshMine(e){const t=this.seat(e.human.id),n=t.meshes.map(s=>s.userData.die.face);this.buildDice(t,e.human.dice,{hideSixes:e.rules.hideSixes}),await this.tween(360,s=>t.meshes.forEach((r,a)=>{n[a]===r.userData.die.face&&r.userData.die.type!=="split"||(r.position.y=.3+Math.sin(s*Math.PI)*.6,r.rotation.x+=.4,s===1&&r.quaternion.copy(this.quatFor(r.userData.die.type==="lead"?1:r.userData.die.face,0)))}))}showKnown(e){for(const t of this.seats){if(t.human)continue;t.group.children.filter(r=>r.userData.peek).forEach(r=>t.group.remove(r));const s=e.players.find(r=>r.id===t.id).dice.filter(r=>e.known.has(r.id));s.forEach((r,a)=>{const o=new We(this.dieGeo,jx(r));o.scale.setScalar(.8),o.position.set((a-(s.length-1)/2)*.5,1.75,.2),o.quaternion.copy(this.quatFor(r.type==="lead"?1:r.face,0)),o.rotateX(.7),o.userData.peek=!0,t.group.add(o)})}}markMine(e,t){const n=e?.human,s=n&&this.seat(n.id);if(s)for(const r of s.meshes){const a=r.userData.die;r.userData.baseMat||(r.userData.baseMat=r.material);const o=e.rules.hideSixes&&a.face===6&&a.type!=="split",x=t!=null&&!o&&Sn(a,n.dice,t,e.rules.wild)>0;x&&!r.userData.glowMat&&(r.userData.glowMat=r.userData.baseMat.map(c=>{const d=c.clone();return d.emissive=new Ke("#ffb347"),d.emissiveIntensity=.45,d})),r.material=x?r.userData.glowMat:r.userData.baseMat}}async reveal(e,t,n){for(const r of this.seats)for(const a of r.meshes)a.userData.baseMat&&(a.material=a.userData.baseMat);for(const r of this.seats)r.group.children.filter(a=>a.userData.peek).forEach(a=>r.group.remove(a));const s=this.seat(e.human.id);e.rules.hideSixes&&this.buildDice(s,s.meshes.map(r=>r.userData.die));for(const r of this.seats)r.dice.visible=r.meshes.length>0;await Promise.all(this.seats.map(r=>r.cup.visible?this.liftCup(r,!0,480):null));for(const r of this.seats)for(const a of r.meshes){const o=n(a.userData.die,r.id);a.userData.counts=o;const x=Array.isArray(a.material)?a.material:[a.material];a.material=x.map(c=>{const d=c.clone();return o?(d.emissive=new Ke("#ffb347"),d.emissiveIntensity=.35):d.color=new Ke("#555"),d})}await this.tween(500,r=>{for(const a of this.seats)for(const o of a.meshes)o.userData.counts&&(o.position.y=.3+Math.sin(r*Math.PI)*.35)})}async loseDie(e,t){const n=this.seat(e);if(!n)return;const s=n.meshes.find(o=>o.userData.die.id===t.id)||n.meshes.at(-1);if(!s)return;const r=s.position.clone(),a=t.type==="glass";await this.tween(520,o=>{s.position.set(r.x+o*1.5,r.y+Math.sin(o*Math.PI)*1.2,r.z+o*1.8),s.rotation.x+=.3,s.rotation.z+=.2,a&&s.scale.setScalar(1+o*.6),s.material.forEach?.(x=>{x.transparent=!0,x.opacity=1-o})}),n.dice.remove(s),n.meshes.splice(n.meshes.indexOf(s),1)}frame(){if(this.paused){this.clock.getDelta();return}const e=performance.now();this.tweens=this.tweens.filter(x=>{const c=Math.min(1,(e-x.t0)/x.ms);return x.fn(c),c>=1?(x.done(),!1):!0});const t=this.clock.getDelta();let n=0,s=0;if(this.shakeT>0){this.shakeT-=t*1e3;const x=this.shakeAmp*Math.max(0,this.shakeT/400);n=(Math.random()-.5)*x,s=(Math.random()-.5)*x}const r=e/1e3;for(const x of this.seats)x.char?.update(t);const a=this.dust.geometry.attributes.position;for(let x=0;x<a.count;x++){let c=a.getY(x)-t*.05;c<0&&(c=6),a.setY(x,c),a.setX(x,a.getX(x)+Math.sin(r*.3+x)*t*.02)}a.needsUpdate=!0;const o=Math.random()<.015?.25:1;this.neonA.material.opacity=o,this.neonLights[0].intensity=18*o,this.camera.position.set(this.camPos.x+n+Math.sin(r*.35)*.05,this.camPos.y+s,this.camPos.z),this.camera.lookAt(this.camAt),this.renderer.render(this.scene,this.camera)}}let Ct=null,Ws=null,ml=!1;function kE(){if(!Ct)try{Ct=new AudioContext,Ws=Ct.createGain(),Ws.gain.value=.5,Ws.connect(Ct.destination)}catch{return}Ct.resume?.()}function El(i){ml=i}const hn=()=>Ct&&!ml;function eo(i,e,t,n){const s=Math.max(1,Math.floor(Ct.sampleRate*e)),r=Ct.createBuffer(1,s,Ct.sampleRate),a=r.getChannelData(0);for(let d=0;d<s;d++)a[d]=(Math.random()*2-1)*(1-d/s);const o=Ct.createBufferSource();o.buffer=r;const x=Ct.createBiquadFilter();x.type="bandpass",x.frequency.value=t,x.Q.value=4;const c=Ct.createGain();c.gain.value=n,o.connect(x).connect(c).connect(Ws),o.start(i)}function nn(i,e,t,n="square",s=.12,r=0){const a=Ct.createOscillator(),o=Ct.createGain();a.type=n,a.frequency.setValueAtTime(e,i),r&&a.frequency.exponentialRampToValueAtTime(Math.max(30,e+r),i+t),o.gain.setValueAtTime(s,i),o.gain.exponentialRampToValueAtTime(1e-4,i+t),a.connect(o).connect(Ws),a.start(i),a.stop(i+t+.02)}const tt={rattle(){if(!hn())return;const i=Ct.currentTime;for(let e=0;e<16;e++)eo(i+e*.04+Math.random()*.02,.03,1800+Math.random()*1600,.5)},thud(){if(!hn())return;const i=Ct.currentTime;nn(i,140,.18,"sine",.35,-80),eo(i,.05,400,.4)},click(){hn()&&nn(Ct.currentTime,880,.04,"square",.05)},bid(){if(!hn())return;const i=Ct.currentTime;nn(i,520,.07,"square",.07),nn(i+.07,690,.09,"square",.07)},liar(){if(!hn())return;const i=Ct.currentTime;nn(i,330,.16,"sawtooth",.12),nn(i+.12,220,.3,"sawtooth",.12,-60)},good(){if(!hn())return;const i=Ct.currentTime;[523,659,784].forEach((e,t)=>nn(i+t*.08,e,.14,"square",.08))},bad(){if(!hn())return;const i=Ct.currentTime;[392,330,262].forEach((e,t)=>nn(i+t*.1,e,.18,"triangle",.14))},chip(){if(!hn())return;const i=Ct.currentTime;nn(i,1760+Math.random()*200,.06,"triangle",.08)},shatter(){if(!hn())return;const i=Ct.currentTime;for(let e=0;e<10;e++)eo(i+e*.015,.06,4e3+Math.random()*3e3,.35),nn(i+e*.02,2400+Math.random()*2e3,.05,"sine",.04)},win(){if(!hn())return;const i=Ct.currentTime;[523,659,784,1046].forEach((e,t)=>nn(i+t*.11,e,.22,"square",.09))},pop(){if(!hn())return;const i=Ct.currentTime;nn(i,620,.06,"sine",.12,500)},buy(){if(!hn())return;const i=Ct.currentTime;nn(i,988,.06,"square",.07),nn(i+.06,1318,.12,"square",.07)}},cs=1;class gl{constructor(){this._h=new Map}on(e,t){return this._h.has(e)||this._h.set(e,new Set),this._h.get(e).add(t),()=>this.off(e,t)}once(e,t){const n=this.on(e,(...s)=>{n(),t(...s)});return n}off(e,t){this._h.get(e)?.delete(t)}emit(e,...t){for(const n of[...this._h.get(e)||[]])try{n(...t)}catch(s){console.error("[pf-link]",e,s)}}}const Ni=new TextEncoder,S0=new TextDecoder,fi=()=>performance.timeOrigin+performance.now(),Al=i=>crypto.getRandomValues(new Uint8Array(i)),w0=()=>[...Al(8)].map(i=>i.toString(16).padStart(2,"0")).join(""),fs=i=>[...i].map(e=>e.toString(16).padStart(2,"0")).join("");async function Qo(i){return new Uint8Array(await crypto.subtle.digest("SHA-256",i))}const os="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";function IE(i){let e="";for(let t=0;t<i.length;t+=2)if(t+1<i.length){let n=i[t]*256+i[t+1];const s=n%45;n=(n-s)/45;const r=n%45,a=(n-r)/45;e+=os[s]+os[r]+os[a]}else{const n=i[t];e+=os[n%45]+os[Math.floor(n/45)]}return e}function NE(i){const e=[...i].map(n=>{const s=os.indexOf(n);if(s<0)throw new Error("Not a valid code");return s}),t=[];for(let n=0;n<e.length;n+=3)if(n+2<e.length){const s=e[n]+e[n+1]*45+e[n+2]*2025;if(s>65535)throw new Error("Not a valid code");t.push(s>>8,s&255)}else if(n+1<e.length){const s=e[n]+e[n+1]*45;if(s>255)throw new Error("Not a valid code");t.push(s)}else throw new Error("Not a valid code");return new Uint8Array(t)}const jo="ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";function UE(i){let e="",t=0,n=0;for(const s of i)for(t=(t&31)<<8|s,n+=8;n>=5;)n-=5,e+=jo[t>>n&31];return n?e+jo[t<<5-n&31]:e}function OE(i){const e=[];let t=0,n=0;for(const s of i){const r=jo.indexOf(s);if(r<0)throw new Error("Not a valid code");t=(t&255)<<5|r,n+=5,n>=8&&(n-=8,e.push(t>>n&255))}return new Uint8Array(e)}function zE(i){let e="";for(const t of i)e+=String.fromCharCode(t);return btoa(e).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function HE(i){const e=atob(i.replace(/-/g,"+").replace(/_/g,"/"));return Uint8Array.from(e,t=>t.charCodeAt(0))}const Cl=["actpass","active","passive"],GE=/^([0-9a-f]{8})-([0-9a-f]{4})-([0-9a-f]{4})-([0-9a-f]{4})-([0-9a-f]{12})\.local$/i;function _l(i){let[e,t]=i.split("::");const n=e?e.split(":"):[],s=t!==void 0?t?t.split(":"):[]:null,r=s===null?n:[...n,...Array(8-n.length-s.length).fill("0"),...s];if(r.length!==8)return null;const a=new Uint8Array(16);return r.forEach((o,x)=>{const c=parseInt(o,16);a[x*2]=c>>8,a[x*2+1]=c&255}),a}function VE(i){const e=[];for(let t=0;t<16;t+=2)e.push((i[t]<<8|i[t+1]).toString(16));return e.join(":")}function sa(i){const e=i.split(/\r?\n/),t=x=>e.find(c=>c.startsWith("a="+x+":"))?.slice(x.length+3).trim(),n=t("fingerprint")||"",[s,r]=n.split(" ");if((s||"").toLowerCase()!=="sha-256")throw new Error("Unsupported fingerprint: "+s);const a=Uint8Array.from(r.split(":").map(x=>parseInt(x,16))),o=[];for(const x of e){if(!x.startsWith("a=candidate:"))continue;const c=x.slice(12).split(" "),[,d,u,,l,f,,E]=c;if(d!=="1"||u.toLowerCase()!=="udp"||E!=="host")continue;let g=null;/^\d+\.\d+\.\d+\.\d+$/.test(l)?g={kind:0,addr:l,port:+f}:GE.test(l)?g={kind:2,addr:l.toLowerCase(),port:+f}:l.includes(":")&&_l(l)&&(g={kind:1,addr:l,port:+f}),g&&!o.some(h=>h.addr===g.addr&&h.port===g.port)&&o.push(g)}return o.sort((x,c)=>(x.kind===1)-(c.kind===1)),{setup:t("setup")||"actpass",ufrag:t("ice-ufrag"),pwd:t("ice-pwd"),fp:a,cands:o.slice(0,4)}}function vl({role:i,setup:e,ufrag:t,pwd:n,fp:s,cands:r,tag:a}){const o=[];o.push(16|i<<2|Math.max(0,Cl.indexOf(e))),o.push(a>>>24&255,a>>>16&255,a>>>8&255,a&255);for(const x of[t,n]){const c=Ni.encode(x);o.push(c.length,...c)}o.push(...s),o.push(r.length);for(const x of r)o.push(x.kind),x.kind===0?o.push(...x.addr.split(".").map(Number)):x.kind===1?o.push(..._l(x.addr)):o.push(...x.addr.slice(0,36).replace(/-/g,"").match(/../g).map(c=>parseInt(c,16))),o.push(x.port>>8,x.port&255);return new Uint8Array(o)}function tc(i){let e=0;const t=f=>{if(e+f>i.length)throw new Error("Not a valid code")};t(5);const n=i[e++];if(n>>4!==1)throw new Error("Not a pf-link code");const s=n>>2&3,r=Cl[n&3],a=(i[e]<<24|i[e+1]<<16|i[e+2]<<8|i[e+3])>>>0;e+=4;const o=()=>{t(1);const f=i[e++];t(f);const E=S0.decode(i.subarray(e,e+f));return e+=f,E},x=o(),c=o();t(33);const d=i.slice(e,e+32);e+=32;const u=i[e++],l=[];for(let f=0;f<u;f++){t(1);const E=i[e++];let g;if(E===0)t(6),g=[...i.subarray(e,e+4)].join("."),e+=4;else if(E===1)t(18),g=VE(i.subarray(e,e+16)),e+=16;else if(E===2){t(18);const m=fs(i.subarray(e,e+16));g=`${m.slice(0,8)}-${m.slice(8,12)}-${m.slice(12,16)}-${m.slice(16,20)}-${m.slice(20)}.local`,e+=16}else throw new Error("Not a valid code");const h=i[e]<<8|i[e+1];e+=2,l.push({kind:E,addr:g,port:h})}return{role:s,setup:r,tag:a,ufrag:x,pwd:c,fp:d,cands:l}}function Bl(i){const e=[...i.fp].map(n=>n.toString(16).padStart(2,"0").toUpperCase()).join(":"),t=["v=0","o=- 4215775240449105457 2 IN IP4 127.0.0.1","s=-","t=0 0","a=group:BUNDLE 0","m=application 9 UDP/DTLS/SCTP webrtc-datachannel","c=IN IP4 0.0.0.0","a=ice-ufrag:"+i.ufrag,"a=ice-pwd:"+i.pwd,"a=ice-options:trickle","a=fingerprint:sha-256 "+e,"a=setup:"+i.setup,"a=mid:0","a=sctp-port:5000","a=max-message-size:262144"];return i.cands.forEach((n,s)=>t.push(`a=candidate:${s+1} 1 udp ${2122260223-s*256} ${n.addr} ${n.port} typ host generation 0`)),t.push("a=end-of-candidates"),t.join(`\r
`)+`\r
`}const rr="#j=",nc=(i,e)=>location.origin+location.pathname.replace(/[^/]*$/,"")+(e?"?local":"")+rr+i;function e0(){globalThis.location?.hash.startsWith(rr)&&history.replaceState(history.state,"",location.pathname+location.search)}function Dl(i){const e=i.indexOf(rr),t=e>=0;if(t&&(i=i.slice(e+rr.length).trim()),i.startsWith("LOCAL:")){const[,r,a,o]=i.trim().split(":");return{local:!0,role:+r,tab:a,tag:+o}}if(t)return tc(OE(i));const n=i.trim(),s=n.startsWith("pf1.")?HE(n.slice(4)):NE(i);return tc(s)}function yl(i){const e=vl(i);return{qr:IE(e),text:"pf1."+zE(e),bytes:e.length}}const WE=["🍎","🍌","🍇","🍉","🍒","🍋","🥕","🌽","🍄","🌵","🌻","🌲","🍀","🌙","⭐","☀️","🌈","⚡","🔥","💧","❄️","🎈","🎁","🎲","🎸","🎺","🥁","🚀","🚲","⛵","🚂","🏠","🐶","🐱","🦊","🐻","🐼","🐸","🐵","🐔","🐧","🐢","🐙","🦀","🐳","🦋","🐝","🦄","⚽","🏀","🎯","🧩","🪁","🔔","🔑","💎","👑","🎩","👓","🧢","🧸","🪐","🍩","🍕"];async function Ml(i,e){const[t,n]=[i,e].sort((r,a)=>fs(r)<fs(a)?-1:1),s=await Qo(new Uint8Array([...t,...n]));return[0,1,2,3].map(r=>WE[s[r]&63]).join(" ")}const $E=1024,XE=12*1024,Ur=9;async function ic(i,e){return new Uint8Array(await new Response(new Blob([i]).stream().pipeThrough(e)).arrayBuffer())}const qE=typeof CompressionStream<"u";class Fl extends gl{constructor(){super(),this.open=!1,this.closed=!1,this._q=Promise.resolve(),this._rx=new Map,this._mid=0}_opened(){this.open||this.closed||(this.open=!0,this.emit("open"))}_closed(){this.closed||(this.closed=!0,this.open=!1,this.emit("close"))}sendCtrl(e){return this._q=this._q.then(()=>this._sendCtrl(e)).catch(t=>console.warn("[pf-link] send failed",t)),this._q}async _sendCtrl(e){if(this.closed)return;const t=JSON.stringify(e);if(t.length<$E)return this._raw("ctrl",t);let n=Ni.encode(t),s=2;qE&&(n=await ic(n,new CompressionStream("gzip")),s=1);const r=++this._mid,a=XE-Ur,o=Math.ceil(n.length/a);for(let x=0;x<o;x++){const c=n.subarray(x*a,(x+1)*a),d=new Uint8Array(Ur+c.length),u=new DataView(d.buffer);u.setUint8(0,s),u.setUint32(1,r),u.setUint16(5,x),u.setUint16(7,o),d.set(c,Ur),this._raw("ctrl",d.buffer)}}async _rxCtrl(e){if(typeof e=="string")return this.emit("ctrl",JSON.parse(e));const t=new Uint8Array(e),n=new DataView(t.buffer,t.byteOffset),s=n.getUint8(0),r=n.getUint32(1),a=n.getUint16(5),o=n.getUint16(7);let x=this._rx.get(r);if(x||this._rx.set(r,x={parts:new Array(o),got:0}),x.parts[a]||(x.parts[a]=t.slice(Ur),x.got++),x.got<o)return;this._rx.delete(r);const c=x.parts.reduce((l,f)=>l+f.length,0),d=new Uint8Array(c);let u=0;for(const l of x.parts)d.set(l,u),u+=l.length;this._rq=(this._rq||Promise.resolve()).then(async()=>{const l=s===1?await ic(d,new DecompressionStream("gzip")):d;this.emit("ctrl",JSON.parse(S0.decode(l)))}).catch(l=>console.warn("[pf-link] bad message",l))}_deliverCtrl(e){if(typeof e=="string"&&this._rq){this._rq=this._rq.then(()=>this.emit("ctrl",JSON.parse(e)));return}this._rxCtrl(e)}sendFast(e){this._raw("fast",e)}}class $r extends Fl{constructor(){super();const e=this.pc=new RTCPeerConnection({iceServers:[]});this.ctrl=e.createDataChannel("ctrl",{negotiated:!0,id:0}),this.fast=e.createDataChannel("fast",{negotiated:!0,id:1,ordered:!1,maxRetransmits:0});for(const t of[this.ctrl,this.fast])t.binaryType="arraybuffer";this.ctrl.onopen=()=>this._opened(),this.ctrl.onclose=()=>this._closed(),this.ctrl.onmessage=t=>this._deliverCtrl(t.data),this.fast.onmessage=t=>this.emit("fast",t.data),e.onconnectionstatechange=()=>{["failed","closed"].includes(e.connectionState)&&this._closed()}}_raw(e,t){const n=e==="ctrl"?this.ctrl:this.fast;n.readyState==="open"&&n.send(t)}async fingerprints(){return[sa(this.pc.localDescription.sdp).fp,sa(this.pc.remoteDescription.sdp).fp]}close(){try{this.pc.close()}catch{}this._closed()}}async function bl(i,e=2500){i.iceGatheringState!=="complete"&&await new Promise(t=>{const n=setTimeout(t,e);i.addEventListener("icegatheringstatechange",()=>{i.iceGatheringState==="complete"&&(clearTimeout(n),t())})})}let Li=null;function $s(){if(Li)return Li;const i=new BroadcastChannel("pf-link-local");return Li={bc:i,tab:w0(),links:new Map},i.onmessage=e=>{const t=e.data;if(t.to!==Li.tab)return;const n=Li.links.get(t.lid+"|"+t.from);n&&n._rx_local(t)},addEventListener("pagehide",()=>{for(const e of Li.links.values())e._post("sys","bye")}),Li}class Xr extends Fl{constructor(e,t){super();const n=this.h=$s();this.peerTab=e,this.lid=t,n.links.set(t+"|"+e,this),this._post("sys","hi")}_post(e,t){this.h.bc.postMessage({to:this.peerTab,from:this.h.tab,lid:this.lid,ch:e,data:t})}_rx_local(e){if(e.ch==="sys"){e.data==="hi"?(this.open||this._post("sys","hi2"),this._opened()):e.data==="hi2"?this._opened():e.data==="bye"&&this._closed();return}this.open&&(e.ch==="ctrl"?this._deliverCtrl(e.data):this.emit("fast",e.data))}_raw(e,t){this.open&&this._post(e,t)}async fingerprints(){return[Ni.encode(this.h.tab),Ni.encode(this.peerTab)]}close(){this._post("sys","bye"),this.h.links.delete(this.lid+"|"+this.peerTab),this._closed()}}const YE=2e3,KE=6e3,JE=8e3;class Sl extends gl{constructor(e){super(),this.game=e.game,this.build=e.build||"dev",this.name=e.name||"Player",this.maxPlayers=Math.min(e.maxPlayers||6,8),this.transport=e.transport==="local"?"local":"rtc",this.autoAdmit=!!e.autoAdmit,this.seat=null,this.hostSeat=0,this.players=new Map,this.links=new Map,this.state=null,this.offset=0,this.rtt=0,this._seq=0,this._seen=new Set,this._seenQ=[],this._commits=new Map,this._mine=new Map,this._samples=[],this._lastSeen=new Map,this._timers=[],this.closed=!1}get isHost(){return this.seat!==null&&this.seat===this.hostSeat}now(){return fi()+this.offset}roster(){return[...this.players.values()].sort((e,t)=>e.seat-t.seat)}_env(e,t,n){return{v:cs,t:e,from:this.seat,to:t,seq:++this._seq,at:this.now(),body:n}}_route(e){if(e.to==="all"){const n=[];for(const s of this.players.values()){if(s.seat===this.seat||!s.connected)continue;const r=this.links.get(s.seat);r?.open?r.sendCtrl(e):n.push(s.seat)}n.length&&!this.isHost&&this.links.get(this.hostSeat)?.sendCtrl({...e,relay:n});return}const t=this.links.get(e.to);if(t?.open)return t.sendCtrl(e);this.isHost||this.links.get(this.hostSeat)?.sendCtrl(e)}send(e,t){this._route(this._env("msg",e,t))}broadcast(e){this._route(this._env("msg","all",e))}sendFast(e,t){this._fast(1<<e,t)}broadcastFast(e){let t=0;for(const n of this.players.values())n.seat!==this.seat&&n.connected&&(t|=1<<n.seat);this._fast(t,e)}_fast(e,t,n=this.seat,s){let r,a=s??0;s!==void 0?r=t:t instanceof ArrayBuffer?r=new Uint8Array(t):ArrayBuffer.isView(t)?r=new Uint8Array(t.buffer,t.byteOffset,t.byteLength):(r=Ni.encode(JSON.stringify(t)),a=1);let o=0;for(let x=0;x<8;x++){if(!(e&1<<x)||x===this.seat)continue;const c=this.links.get(x);c?.open?c.sendFast(this._fastFrame(n,1<<x,a,r)):o|=1<<x}o&&!this.isHost&&this.links.get(this.hostSeat)?.sendFast(this._fastFrame(n,o,a,r))}_fastFrame(e,t,n,s){const r=new Uint8Array(3+s.length);return r[0]=e,r[1]=t,r[2]=n,r.set(s,3),r.buffer}_onFast(e){const t=new Uint8Array(e),n=t[0],s=t[1],r=t[2],a=t.slice(3);if(this.isHost){const o=s&~(1<<this.seat);o&&this._fast(o,a,n,r)}s&1<<this.seat&&this.emit("fast",n,r&1?JSON.parse(S0.decode(a)):a.buffer)}_attach(e,t){this.links.set(e,t),t.on("ctrl",n=>this._onEnv(n,e)),t.on("fast",n=>this._onFast(n)),t.on("close",()=>{this.links.get(e)===t&&(this.links.delete(e),this._linkLost(e))}),this._lastSeen.set(e,fi())}_onEnv(e,t){if(this._lastSeen.set(t,fi()),e.v!==cs&&e.t!=="$hello")return;if(e.to!=="all"&&e.to!==this.seat){this.isHost&&this._route(e);return}if(e.to==="all"){const s=e.from+":"+e.seq;if(this._seen.has(s))return;if(this._seen.add(s),this._seenQ.push(s),this._seenQ.length>1e3&&this._seen.delete(this._seenQ.shift()),this.isHost&&e.relay)for(const r of e.relay)r!==this.seat&&this.links.get(r)?.sendCtrl({...e,relay:void 0,to:"all"})}const n=e.body;switch(e.t){case"msg":return this.emit("message",e.from,n,e);case"$ping":return this.links.get(t)?.sendCtrl(this._env("$pong",t,{t0:n.t0,th:this.now()}));case"$pong":return this._onPong(n);case"$state":return this.state=n,this.emit("state",n);case"$roster":return this._onRoster(n);case"$link":return this._startMesh(n.peer);case"$sig":return this._onSig(e.from,n);case"$newhost":return this._onNewHost(n.seat);case"$commit":return this._commits.set(e.from+"|"+n.key,n.hash),this.emit("commit",e.from,n.key);case"$reveal":return this._onReveal(e.from,n);case"$bye":{const s=this.players.get(e.from);s&&(s.left=!0),this.links.get(e.from)?.close();return}}}_startTimers(){this._timers.push(setInterval(()=>{if(this.closed)return;this.isHost||this.links.get(this.hostSeat)?.sendCtrl(this._env("$ping",this.hostSeat,{t0:fi()}));const e=fi();for(const[t,n]of this.links)(this.isHost||t===this.hostSeat)&&e-(this._lastSeen.get(t)||e)>KE&&n.close()},YE))}_onPong({t0:e,th:t}){const n=fi(),s=n-e;this._samples.push({rtt:s,off:t-(e+n)/2}),this._samples.length>8&&this._samples.shift();const r=this._samples.reduce((a,o)=>o.rtt<a.rtt?o:a);this.offset=r.off,this.rtt=r.rtt}_onRoster({players:e,hostSeat:t}){for(const n of e){const s=this.players.get(n.seat);this.players.set(n.seat,{...s,...n})}this.hostSeat=t,this.emit("roster",this.roster())}_sendRoster(){if(!this.isHost)return;const e={players:this.roster().map(({seat:t,name:n,connected:s})=>({seat:t,name:n,connected:s})),hostSeat:this.hostSeat};this._route(this._env("$roster","all",e)),this.emit("roster",this.roster())}_startMesh(e){if(e===this.seat||this.links.get(e)?.open)return;const t=this._mesh||(this._mesh=new Map);if(this.transport==="local"){const s="mesh-"+w0();t.set(e,{lid:s}),this._route(this._env("$sig",e,{kind:"local",tab:$s().tab,lid:s}));return}const n=new $r;t.set(e,{link:n}),this._meshWatch(e,n),n.pc.onicecandidate=s=>{s.candidate&&this._route(this._env("$sig",e,{kind:"cand",c:s.candidate.toJSON()}))},n.pc.createOffer().then(s=>n.pc.setLocalDescription(s)).then(()=>{this._route(this._env("$sig",e,{kind:"offer",sdp:n.pc.localDescription.sdp}))})}_meshWatch(e,t){t.once("open",()=>{this._mesh?.delete(e),this._attach(e,t);const n=this.players.get(e);n&&(n.direct=!0),this.emit("mesh",e,!0)}),setTimeout(()=>{!t.open&&this._mesh?.get(e)?.link===t&&(this._mesh.delete(e),t.close(),this.emit("mesh",e,!1))},JE)}async _onSig(e,t){const n=this._mesh||(this._mesh=new Map);if(t.kind==="local"){const r=new Xr(t.tab,t.lid);this._meshWatch(e,r),n.set(e,{link:r}),this._route(this._env("$sig",e,{kind:"local-ok",tab:$s().tab,lid:t.lid}));return}if(t.kind==="local-ok"){const r=n.get(e);if(!r||r.lid!==t.lid)return;const a=new Xr(t.tab,t.lid);n.set(e,{link:a}),this._meshWatch(e,a);return}if(t.kind==="offer"){const r=new $r;n.set(e,{link:r,cands:[]}),this._meshWatch(e,r),r.pc.onicecandidate=a=>{a.candidate&&this._route(this._env("$sig",e,{kind:"cand",c:a.candidate.toJSON()}))},await r.pc.setRemoteDescription({type:"offer",sdp:t.sdp}),await r.pc.setLocalDescription(await r.pc.createAnswer()),this._route(this._env("$sig",e,{kind:"answer",sdp:r.pc.localDescription.sdp}));for(const a of n.get(e)?.cands||[])r.pc.addIceCandidate(a).catch(()=>{});return}const s=n.get(e);if(!(!s||!s.link.pc))if(t.kind==="answer"){await s.link.pc.setRemoteDescription({type:"answer",sdp:t.sdp});for(const r of s.cands||[])s.link.pc.addIceCandidate(r).catch(()=>{})}else t.kind==="cand"&&(s.link.pc.remoteDescription?s.link.pc.addIceCandidate(t.c).catch(()=>{}):(s.cands||(s.cands=[])).push(t.c))}_linkLost(e){if(this.closed)return;const t=this.players.get(e);this.isHost?(t&&(t.connected=!1,t.direct=!1),this.emit("lost",e),this._sendRoster()):e===this.hostSeat?this._hostLost():(t&&(t.direct=!1),this.emit("mesh",e,!1))}_hostLost(){const e=this.hostSeat,t=this.players.get(e);t&&(t.connected=!1);const n=this.roster().filter(r=>r.connected&&r.seat!==e&&!r.left);if(n.length<2)return this._end("host-lost");const s=n[0].seat;if(s!==this.seat&&!this.links.get(s)?.open)return this._end("host-lost");if(this.hostSeat=s,this._samples=[],this.offset=s===this.seat?0:this.offset,this.emit("host-changed",s,e),this.isHost){for(const r of this.links.keys())this._lastSeen.set(r,fi());for(const r of this.players.values())r.seat!==this.seat&&!this.links.get(r.seat)?.open&&(r.connected=!1);for(const r of this.links.values())r.sendCtrl(this._env("$newhost","all",{seat:this.seat}));this._sendRoster()}}_onNewHost(e){if(e===this.hostSeat)return;const t=this.hostSeat;this.hostSeat=e,this.emit("host-changed",e,t)}_end(e){this.closed=!0,this._timers.forEach(clearInterval),this.emit("closed",e)}setState(e){if(!this.isHost)throw new Error("Only the host sets state");this.state=e,this._route(this._env("$state","all",e))}async commit(e,t){const n=fs(Al(16)),s=fs(await Qo(Ni.encode(JSON.stringify(t)+n)));return this._mine.set(e,{secret:t,salt:n}),this._route(this._env("$commit","all",{key:e,hash:s})),s}reveal(e){const t=this._mine.get(e);if(!t)throw new Error("Nothing committed for "+e);this._route(this._env("$reveal","all",{key:e,...t}))}async _onReveal(e,{key:t,secret:n,salt:s}){const r=this._commits.get(e+"|"+t),a=fs(await Qo(Ni.encode(JSON.stringify(n)+s)));this.emit("reveal",e,t,n,r===a)}async invite(){if(!this.isHost)throw new Error("Only the host can invite");const e=crypto.getRandomValues(new Uint32Array(1))[0];let t,n;if(this.transport==="local"){const a="LOCAL:0:"+$s().tab+":"+e;n={qr:nc(a,!0),text:a}}else{t=new $r,await t.pc.setLocalDescription(await t.pc.createOffer()),await bl(t.pc);const a=sa(t.pc.localDescription.sdp);n=yl({...a,role:0,tag:e}),n.qr=nc(UE(vl({...a,role:0,tag:e}))),n.candidates=a.cands.length}let s=!1;return{...n,accept:async a=>{const o=Dl(a);if(o.role!==1)throw new Error("That is an invite, not a reply code");if(o.tag!==e)throw new Error("That reply is for a different invite");return s=!0,o.local?t=new Xr(o.tab,"inv-"+e):await t.pc.setRemoteDescription({type:"answer",sdp:Bl(o)}),this._pending(t),new Promise((x,c)=>{const d=setTimeout(()=>c(new Error("No connection. Are both phones on the same Wi-Fi?")),1e4);t.once("open",()=>{clearTimeout(d),x()})})},cancel:()=>{s||t?.close()}}}_pending(e){e.once("ctrl",async t=>{if(t.t!=="$hello")return e.close();const n=t.body,s=u=>{e.sendCtrl({v:cs,t:"$reject",body:{reason:u,build:this.build}}),setTimeout(()=>e.close(),300)};if(n.proto!==cs||n.game!==this.game||n.build!==this.build)return this.emit("version-mismatch",n),s("version");let r=null;const a=n.rejoin&&n.rejoin.sessionId===this.sessionId?this.players.get(n.rejoin.seat):null;if(a&&!a.connected)r=a.seat;else for(let u=1;u<this.maxPlayers;u++)if(!this.players.has(u)){r=u;break}if(r===null)return s("full");const[o,x]=await e.fingerprints(),c=await Ml(o,x),d=()=>this._admit(e,r,n,!!a);if(this.autoAdmit)return d();this.emit("request",{name:n.name,emoji:c,rejoin:!!a,admit:d,reject:()=>s("declined")})})}_admit(e,t,n,s){this.players.set(t,{seat:t,name:n.name,connected:!0,direct:!0}),this._attach(t,e),e.sendCtrl(this._env("$welcome",t,{seat:t,sessionId:this.sessionId,hostSeat:this.hostSeat,state:this.state,players:this.roster().map(({seat:r,name:a,connected:o})=>({seat:r,name:a,connected:o}))})),this._sendRoster();for(const r of this.players.values())r.seat===this.seat||r.seat===t||!r.connected||this.links.get(r.seat)?.sendCtrl(this._env("$link",r.seat,{peer:t}));this.emit(s?"rejoined":"joined",t,n.name)}leave(){e0(),this._route(this._env("$bye","all",{})),setTimeout(()=>{for(const e of this.links.values())e.close();this._end("left")},100)}}class ZE extends Sl{constructor(e){super(e),this.seat=0,this.hostSeat=0,this.sessionId=w0(),this.players.set(0,{seat:0,name:this.name,connected:!0}),this._startTimers()}}class QE extends Sl{constructor(e){super(e),this.rejoin=e.rejoin||null}async answer(e){let t;try{if(t=Dl(e),t.role!==0)throw new Error("That is a reply code. Scan the host’s invite instead")}catch(r){throw e0(),r}let n,s;if(t.local){this.transport="local",n=new Xr(t.tab,"inv-"+t.tag);const r="LOCAL:1:"+$s().tab+":"+t.tag;s={qr:r,text:r}}else{n=new $r,await n.pc.setRemoteDescription({type:"offer",sdp:Bl(t)}),await n.pc.setLocalDescription(await n.pc.createAnswer()),await bl(n.pc);const r=sa(n.pc.localDescription.sdp);s=yl({...r,role:1,tag:t.tag})}return n.once("open",async()=>{e0();const[r,a]=await n.fingerprints();this.emoji=await Ml(r,a),this.emit("paired",this.emoji),n.sendCtrl({v:cs,t:"$hello",body:{proto:cs,game:this.game,build:this.build,name:this.name,rejoin:this.rejoin}})}),n.once("ctrl",r=>{if(r.t==="$reject"){this.emit("rejected",r.body.reason,r.body);return}if(r.t!=="$welcome")return;const a=r.body;this.seat=a.seat,this.hostSeat=a.hostSeat,this.sessionId=a.sessionId,this.state=a.state;for(const o of a.players)this.players.set(o.seat,o);this._attach(a.hostSeat,n),this._startTimers(),this.links.get(a.hostSeat).sendCtrl(this._env("$ping",a.hostSeat,{t0:fi()})),this.emit("welcome",{seat:a.seat,sessionId:a.sessionId,state:a.state}),this.emit("roster",this.roster())}),this._inviteLink=n,s}}const to={host:i=>new ZE(i),guest:i=>new QE(i),openedInvite(){const i=()=>location.hash.startsWith(rr);return addEventListener("hashchange",()=>{i()&&location.reload()}),i()?location.href:null},async keepAwake(){let i=null,e=!0;const t=async()=>{try{e&&document.visibilityState==="visible"&&(i=await navigator.wakeLock?.request("screen"))}catch{}},n=()=>t();return document.addEventListener("visibilitychange",n),await t(),()=>{e=!1,document.removeEventListener("visibilitychange",n),i?.release().catch(()=>{})}},saveSession(i,e){try{sessionStorage.setItem("pf-link:"+i,JSON.stringify(e))}catch{}},loadSession(i){try{return JSON.parse(sessionStorage.getItem("pf-link:"+i))}catch{return null}}},Fs=function(i,e){let s=i;const r=zs[e];let a=null,o=0,x=null;const c=[],d={},u=function(p,A){o=s*4+17,a=(function(B){const y=new Array(B);for(let F=0;F<B;F+=1){y[F]=new Array(B);for(let w=0;w<B;w+=1)y[F][w]=null}return y})(o),l(0,0),l(o-7,0),l(0,o-7),g(),E(),m(p,A),s>=7&&h(p),x==null&&(x=C(s,r,c)),_(x,A)},l=function(p,A){for(let B=-1;B<=7;B+=1)if(!(p+B<=-1||o<=p+B))for(let y=-1;y<=7;y+=1)A+y<=-1||o<=A+y||(0<=B&&B<=6&&(y==0||y==6)||0<=y&&y<=6&&(B==0||B==6)||2<=B&&B<=4&&2<=y&&y<=4?a[p+B][A+y]=!0:a[p+B][A+y]=!1)},f=function(){let p=0,A=0;for(let B=0;B<8;B+=1){u(!0,B);const y=ui.getLostPoint(d);(B==0||p>y)&&(p=y,A=B)}return A},E=function(){for(let p=8;p<o-8;p+=1)a[p][6]==null&&(a[p][6]=p%2==0);for(let p=8;p<o-8;p+=1)a[6][p]==null&&(a[6][p]=p%2==0)},g=function(){const p=ui.getPatternPosition(s);for(let A=0;A<p.length;A+=1)for(let B=0;B<p.length;B+=1){const y=p[A],F=p[B];if(a[y][F]==null)for(let w=-2;w<=2;w+=1)for(let P=-2;P<=2;P+=1)w==-2||w==2||P==-2||P==2||w==0&&P==0?a[y+w][F+P]=!0:a[y+w][F+P]=!1}},h=function(p){const A=ui.getBCHTypeNumber(s);for(let B=0;B<18;B+=1){const y=!p&&(A>>B&1)==1;a[Math.floor(B/3)][B%3+o-8-3]=y}for(let B=0;B<18;B+=1){const y=!p&&(A>>B&1)==1;a[B%3+o-8-3][Math.floor(B/3)]=y}},m=function(p,A){const B=r<<3|A,y=ui.getBCHTypeInfo(B);for(let F=0;F<15;F+=1){const w=!p&&(y>>F&1)==1;F<6?a[F][8]=w:F<8?a[F+1][8]=w:a[o-15+F][8]=w}for(let F=0;F<15;F+=1){const w=!p&&(y>>F&1)==1;F<8?a[8][o-F-1]=w:F<9?a[8][15-F-1+1]=w:a[8][15-F-1]=w}a[o-8][8]=!p},_=function(p,A){let B=-1,y=o-1,F=7,w=0;const P=ui.getMaskFunction(A);for(let T=o-1;T>0;T-=2)for(T==6&&(T-=1);;){for(let k=0;k<2;k+=1)if(a[y][T-k]==null){let z=!1;w<p.length&&(z=(p[w]>>>F&1)==1),P(y,T-k)&&(z=!z),a[y][T-k]=z,F-=1,F==-1&&(w+=1,F=7)}if(y+=B,y<0||o<=y){y-=B,B=-B;break}}},S=function(p,A){let B=0,y=0,F=0;const w=new Array(A.length),P=new Array(A.length);for(let L=0;L<A.length;L+=1){const J=A[L].dataCount,X=A[L].totalCount-J;y=Math.max(y,J),F=Math.max(F,X),w[L]=new Array(J);for(let ue=0;ue<w[L].length;ue+=1)w[L][ue]=255&p.getBuffer()[ue+B];B+=J;const W=ui.getErrorCorrectPolynomial(X),ae=ar(w[L],W.getLength()-1).mod(W);P[L]=new Array(W.getLength()-1);for(let ue=0;ue<P[L].length;ue+=1){const H=ue+ae.getLength()-P[L].length;P[L][ue]=H>=0?ae.getAt(H):0}}let T=0;for(let L=0;L<A.length;L+=1)T+=A[L].totalCount;const k=new Array(T);let z=0;for(let L=0;L<y;L+=1)for(let J=0;J<A.length;J+=1)L<w[J].length&&(k[z]=w[J][L],z+=1);for(let L=0;L<F;L+=1)for(let J=0;J<A.length;J+=1)L<P[J].length&&(k[z]=P[J][L],z+=1);return k},C=function(p,A,B){const y=sc.getRSBlocks(p,A),F=rc();for(let P=0;P<B.length;P+=1){const T=B[P];F.put(T.getMode(),4),F.put(T.getLength(),ui.getLengthInBits(T.getMode(),p)),T.write(F)}let w=0;for(let P=0;P<y.length;P+=1)w+=y[P].dataCount;if(F.getLengthInBits()>w*8)throw"code length overflow. ("+F.getLengthInBits()+">"+w*8+")";for(F.getLengthInBits()+4<=w*8&&F.put(0,4);F.getLengthInBits()%8!=0;)F.putBit(!1);for(;!(F.getLengthInBits()>=w*8||(F.put(236,8),F.getLengthInBits()>=w*8));)F.put(17,8);return S(F,y)};d.addData=function(p,A){A=A||"Byte";let B=null;switch(A){case"Numeric":B=jE(p);break;case"Alphanumeric":B=e9(p);break;case"Byte":B=t9(p);break;case"Kanji":B=n9(p);break;default:throw"mode:"+A}c.push(B),x=null},d.isDark=function(p,A){if(p<0||o<=p||A<0||o<=A)throw p+","+A;return a[p][A]},d.getModuleCount=function(){return o},d.make=function(){if(s<1){let p=1;for(;p<40;p++){const A=sc.getRSBlocks(p,r),B=rc();for(let F=0;F<c.length;F++){const w=c[F];B.put(w.getMode(),4),B.put(w.getLength(),ui.getLengthInBits(w.getMode(),p)),w.write(B)}let y=0;for(let F=0;F<A.length;F++)y+=A[F].dataCount;if(B.getLengthInBits()<=y*8)break}s=p}u(!1,f())},d.createTableTag=function(p,A){p=p||2,A=typeof A>"u"?p*4:A;let B="";B+='<table style="',B+=" border-width: 0px; border-style: none;",B+=" border-collapse: collapse;",B+=" padding: 0px; margin: "+A+"px;",B+='">',B+="<tbody>";for(let y=0;y<d.getModuleCount();y+=1){B+="<tr>";for(let F=0;F<d.getModuleCount();F+=1)B+='<td style="',B+=" border-width: 0px; border-style: none;",B+=" border-collapse: collapse;",B+=" padding: 0px; margin: 0px;",B+=" width: "+p+"px;",B+=" height: "+p+"px;",B+=" background-color: ",B+=d.isDark(y,F)?"#000000":"#ffffff",B+=";",B+='"/>';B+="</tr>"}return B+="</tbody>",B+="</table>",B},d.createSvgTag=function(p,A,B,y){let F={};typeof arguments[0]=="object"&&(F=arguments[0],p=F.cellSize,A=F.margin,B=F.alt,y=F.title),p=p||2,A=typeof A>"u"?p*4:A,B=typeof B=="string"?{text:B}:B||{},B.text=B.text||null,B.id=B.text?B.id||"qrcode-description":null,y=typeof y=="string"?{text:y}:y||{},y.text=y.text||null,y.id=y.text?y.id||"qrcode-title":null;const w=d.getModuleCount()*p+A*2;let P,T,k,z,L="",J;for(J="l"+p+",0 0,"+p+" -"+p+",0 0,-"+p+"z ",L+='<svg version="1.1" xmlns="http://www.w3.org/2000/svg"',L+=F.scalable?"":' width="'+w+'px" height="'+w+'px"',L+=' viewBox="0 0 '+w+" "+w+'" ',L+=' preserveAspectRatio="xMinYMin meet"',L+=y.text||B.text?' role="img" aria-labelledby="'+D([y.id,B.id].join(" ").trim())+'"':"",L+=">",L+=y.text?'<title id="'+D(y.id)+'">'+D(y.text)+"</title>":"",L+=B.text?'<description id="'+D(B.id)+'">'+D(B.text)+"</description>":"",L+='<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>',L+='<path d="',k=0;k<d.getModuleCount();k+=1)for(z=k*p+A,P=0;P<d.getModuleCount();P+=1)d.isDark(k,P)&&(T=P*p+A,L+="M"+T+","+z+J);return L+='" stroke="transparent" fill="black"/>',L+="</svg>",L},d.createDataURL=function(p,A){p=p||2,A=typeof A>"u"?p*4:A;const B=d.getModuleCount()*p+A*2,y=A,F=B-A;return a9(B,B,function(w,P){if(y<=w&&w<F&&y<=P&&P<F){const T=Math.floor((w-y)/p),k=Math.floor((P-y)/p);return d.isDark(k,T)?0:1}else return 1})},d.createImgTag=function(p,A,B){p=p||2,A=typeof A>"u"?p*4:A;const y=d.getModuleCount()*p+A*2;let F="";return F+="<img",F+=' src="',F+=d.createDataURL(p,A),F+='"',F+=' width="',F+=y,F+='"',F+=' height="',F+=y,F+='"',B&&(F+=' alt="',F+=D(B),F+='"'),F+="/>",F};const D=function(p){let A="";for(let B=0;B<p.length;B+=1){const y=p.charAt(B);switch(y){case"<":A+="&lt;";break;case">":A+="&gt;";break;case"&":A+="&amp;";break;case'"':A+="&quot;";break;default:A+=y;break}}return A},v=function(p){p=typeof p>"u"?2:p;const B=d.getModuleCount()*1+p*2,y=p,F=B-p;let w,P,T,k,z;const L={"██":"█","█ ":"▀"," █":"▄","  ":" "},J={"██":"▀","█ ":"▀"," █":" ","  ":" "};let X="";for(w=0;w<B;w+=2){for(T=Math.floor((w-y)/1),k=Math.floor((w+1-y)/1),P=0;P<B;P+=1)z="█",y<=P&&P<F&&y<=w&&w<F&&d.isDark(T,Math.floor((P-y)/1))&&(z=" "),y<=P&&P<F&&y<=w+1&&w+1<F&&d.isDark(k,Math.floor((P-y)/1))?z+=" ":z+="█",X+=p<1&&w+1>=F?J[z]:L[z];X+=`
`}return B%2&&p>0?X.substring(0,X.length-B-1)+Array(B+1).join("▀"):X.substring(0,X.length-1)};return d.createASCII=function(p,A){if(p=p||1,p<2)return v(A);p-=1,A=typeof A>"u"?p*2:A;const B=d.getModuleCount()*p+A*2,y=A,F=B-A;let w,P,T,k;const z=Array(p+1).join("██"),L=Array(p+1).join("  ");let J="",X="";for(w=0;w<B;w+=1){for(T=Math.floor((w-y)/p),X="",P=0;P<B;P+=1)k=1,y<=P&&P<F&&y<=w&&w<F&&d.isDark(T,Math.floor((P-y)/p))&&(k=0),X+=k?z:L;for(T=0;T<p;T+=1)J+=X+`
`}return J.substring(0,J.length-1)},d.renderTo2dContext=function(p,A){A=A||2;const B=d.getModuleCount();for(let y=0;y<B;y++)for(let F=0;F<B;F++)p.fillStyle=d.isDark(y,F)?"black":"white",p.fillRect(F*A,y*A,A,A)},d};Fs.stringToBytes=function(i){const e=[];for(let t=0;t<i.length;t+=1){const n=i.charCodeAt(t);e.push(n&255)}return e};Fs.createStringToBytes=function(i,e){const t=(function(){const s=s9(i),r=function(){const x=s.read();if(x==-1)throw"eof";return x};let a=0;const o={};for(;;){const x=s.read();if(x==-1)break;const c=r(),d=r(),u=r(),l=String.fromCharCode(x<<8|c),f=d<<8|u;o[l]=f,a+=1}if(a!=e)throw a+" != "+e;return o})(),n=63;return function(s){const r=[];for(let a=0;a<s.length;a+=1){const o=s.charCodeAt(a);if(o<128)r.push(o);else{const x=t[s.charAt(a)];typeof x=="number"?(x&255)==x?r.push(x):(r.push(x>>>8),r.push(x&255)):r.push(n)}}return r}};const Yt={MODE_NUMBER:1,MODE_ALPHA_NUM:2,MODE_8BIT_BYTE:4,MODE_KANJI:8},zs={L:1,M:0,Q:3,H:2},di={PATTERN000:0,PATTERN001:1,PATTERN010:2,PATTERN011:3,PATTERN100:4,PATTERN101:5,PATTERN110:6,PATTERN111:7},ui=(function(){const i=[[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50],[6,30,54],[6,32,58],[6,34,62],[6,26,46,66],[6,26,48,70],[6,26,50,74],[6,30,54,78],[6,30,56,82],[6,30,58,86],[6,34,62,90],[6,28,50,72,94],[6,26,50,74,98],[6,30,54,78,102],[6,28,54,80,106],[6,32,58,84,110],[6,30,58,86,114],[6,34,62,90,118],[6,26,50,74,98,122],[6,30,54,78,102,126],[6,26,52,78,104,130],[6,30,56,82,108,134],[6,34,60,86,112,138],[6,30,58,86,114,142],[6,34,62,90,118,146],[6,30,54,78,102,126,150],[6,24,50,76,102,128,154],[6,28,54,80,106,132,158],[6,32,58,84,110,136,162],[6,26,54,82,110,138,166],[6,30,58,86,114,142,170]],e=1335,t=7973,n=21522,s={},r=function(a){let o=0;for(;a!=0;)o+=1,a>>>=1;return o};return s.getBCHTypeInfo=function(a){let o=a<<10;for(;r(o)-r(e)>=0;)o^=e<<r(o)-r(e);return(a<<10|o)^n},s.getBCHTypeNumber=function(a){let o=a<<12;for(;r(o)-r(t)>=0;)o^=t<<r(o)-r(t);return a<<12|o},s.getPatternPosition=function(a){return i[a-1]},s.getMaskFunction=function(a){switch(a){case di.PATTERN000:return function(o,x){return(o+x)%2==0};case di.PATTERN001:return function(o,x){return o%2==0};case di.PATTERN010:return function(o,x){return x%3==0};case di.PATTERN011:return function(o,x){return(o+x)%3==0};case di.PATTERN100:return function(o,x){return(Math.floor(o/2)+Math.floor(x/3))%2==0};case di.PATTERN101:return function(o,x){return o*x%2+o*x%3==0};case di.PATTERN110:return function(o,x){return(o*x%2+o*x%3)%2==0};case di.PATTERN111:return function(o,x){return(o*x%3+(o+x)%2)%2==0};default:throw"bad maskPattern:"+a}},s.getErrorCorrectPolynomial=function(a){let o=ar([1],0);for(let x=0;x<a;x+=1)o=o.multiply(ar([1,pi.gexp(x)],0));return o},s.getLengthInBits=function(a,o){if(1<=o&&o<10)switch(a){case Yt.MODE_NUMBER:return 10;case Yt.MODE_ALPHA_NUM:return 9;case Yt.MODE_8BIT_BYTE:return 8;case Yt.MODE_KANJI:return 8;default:throw"mode:"+a}else if(o<27)switch(a){case Yt.MODE_NUMBER:return 12;case Yt.MODE_ALPHA_NUM:return 11;case Yt.MODE_8BIT_BYTE:return 16;case Yt.MODE_KANJI:return 10;default:throw"mode:"+a}else if(o<41)switch(a){case Yt.MODE_NUMBER:return 14;case Yt.MODE_ALPHA_NUM:return 13;case Yt.MODE_8BIT_BYTE:return 16;case Yt.MODE_KANJI:return 12;default:throw"mode:"+a}else throw"type:"+o},s.getLostPoint=function(a){const o=a.getModuleCount();let x=0;for(let u=0;u<o;u+=1)for(let l=0;l<o;l+=1){let f=0;const E=a.isDark(u,l);for(let g=-1;g<=1;g+=1)if(!(u+g<0||o<=u+g))for(let h=-1;h<=1;h+=1)l+h<0||o<=l+h||g==0&&h==0||E==a.isDark(u+g,l+h)&&(f+=1);f>5&&(x+=3+f-5)}for(let u=0;u<o-1;u+=1)for(let l=0;l<o-1;l+=1){let f=0;a.isDark(u,l)&&(f+=1),a.isDark(u+1,l)&&(f+=1),a.isDark(u,l+1)&&(f+=1),a.isDark(u+1,l+1)&&(f+=1),(f==0||f==4)&&(x+=3)}for(let u=0;u<o;u+=1)for(let l=0;l<o-6;l+=1)a.isDark(u,l)&&!a.isDark(u,l+1)&&a.isDark(u,l+2)&&a.isDark(u,l+3)&&a.isDark(u,l+4)&&!a.isDark(u,l+5)&&a.isDark(u,l+6)&&(x+=40);for(let u=0;u<o;u+=1)for(let l=0;l<o-6;l+=1)a.isDark(l,u)&&!a.isDark(l+1,u)&&a.isDark(l+2,u)&&a.isDark(l+3,u)&&a.isDark(l+4,u)&&!a.isDark(l+5,u)&&a.isDark(l+6,u)&&(x+=40);let c=0;for(let u=0;u<o;u+=1)for(let l=0;l<o;l+=1)a.isDark(l,u)&&(c+=1);const d=Math.abs(100*c/o/o-50)/5;return x+=d*10,x},s})(),pi=(function(){const i=new Array(256),e=new Array(256);for(let n=0;n<8;n+=1)i[n]=1<<n;for(let n=8;n<256;n+=1)i[n]=i[n-4]^i[n-5]^i[n-6]^i[n-8];for(let n=0;n<255;n+=1)e[i[n]]=n;const t={};return t.glog=function(n){if(n<1)throw"glog("+n+")";return e[n]},t.gexp=function(n){for(;n<0;)n+=255;for(;n>=256;)n-=255;return i[n]},t})(),ar=function(i,e){if(typeof i.length>"u")throw i.length+"/"+e;const t=(function(){let s=0;for(;s<i.length&&i[s]==0;)s+=1;const r=new Array(i.length-s+e);for(let a=0;a<i.length-s;a+=1)r[a]=i[a+s];return r})(),n={};return n.getAt=function(s){return t[s]},n.getLength=function(){return t.length},n.multiply=function(s){const r=new Array(n.getLength()+s.getLength()-1);for(let a=0;a<n.getLength();a+=1)for(let o=0;o<s.getLength();o+=1)r[a+o]^=pi.gexp(pi.glog(n.getAt(a))+pi.glog(s.getAt(o)));return ar(r,0)},n.mod=function(s){if(n.getLength()-s.getLength()<0)return n;const r=pi.glog(n.getAt(0))-pi.glog(s.getAt(0)),a=new Array(n.getLength());for(let o=0;o<n.getLength();o+=1)a[o]=n.getAt(o);for(let o=0;o<s.getLength();o+=1)a[o]^=pi.gexp(pi.glog(s.getAt(o))+r);return ar(a,0).mod(s)},n},sc=(function(){const i=[[1,26,19],[1,26,16],[1,26,13],[1,26,9],[1,44,34],[1,44,28],[1,44,22],[1,44,16],[1,70,55],[1,70,44],[2,35,17],[2,35,13],[1,100,80],[2,50,32],[2,50,24],[4,25,9],[1,134,108],[2,67,43],[2,33,15,2,34,16],[2,33,11,2,34,12],[2,86,68],[4,43,27],[4,43,19],[4,43,15],[2,98,78],[4,49,31],[2,32,14,4,33,15],[4,39,13,1,40,14],[2,121,97],[2,60,38,2,61,39],[4,40,18,2,41,19],[4,40,14,2,41,15],[2,146,116],[3,58,36,2,59,37],[4,36,16,4,37,17],[4,36,12,4,37,13],[2,86,68,2,87,69],[4,69,43,1,70,44],[6,43,19,2,44,20],[6,43,15,2,44,16],[4,101,81],[1,80,50,4,81,51],[4,50,22,4,51,23],[3,36,12,8,37,13],[2,116,92,2,117,93],[6,58,36,2,59,37],[4,46,20,6,47,21],[7,42,14,4,43,15],[4,133,107],[8,59,37,1,60,38],[8,44,20,4,45,21],[12,33,11,4,34,12],[3,145,115,1,146,116],[4,64,40,5,65,41],[11,36,16,5,37,17],[11,36,12,5,37,13],[5,109,87,1,110,88],[5,65,41,5,66,42],[5,54,24,7,55,25],[11,36,12,7,37,13],[5,122,98,1,123,99],[7,73,45,3,74,46],[15,43,19,2,44,20],[3,45,15,13,46,16],[1,135,107,5,136,108],[10,74,46,1,75,47],[1,50,22,15,51,23],[2,42,14,17,43,15],[5,150,120,1,151,121],[9,69,43,4,70,44],[17,50,22,1,51,23],[2,42,14,19,43,15],[3,141,113,4,142,114],[3,70,44,11,71,45],[17,47,21,4,48,22],[9,39,13,16,40,14],[3,135,107,5,136,108],[3,67,41,13,68,42],[15,54,24,5,55,25],[15,43,15,10,44,16],[4,144,116,4,145,117],[17,68,42],[17,50,22,6,51,23],[19,46,16,6,47,17],[2,139,111,7,140,112],[17,74,46],[7,54,24,16,55,25],[34,37,13],[4,151,121,5,152,122],[4,75,47,14,76,48],[11,54,24,14,55,25],[16,45,15,14,46,16],[6,147,117,4,148,118],[6,73,45,14,74,46],[11,54,24,16,55,25],[30,46,16,2,47,17],[8,132,106,4,133,107],[8,75,47,13,76,48],[7,54,24,22,55,25],[22,45,15,13,46,16],[10,142,114,2,143,115],[19,74,46,4,75,47],[28,50,22,6,51,23],[33,46,16,4,47,17],[8,152,122,4,153,123],[22,73,45,3,74,46],[8,53,23,26,54,24],[12,45,15,28,46,16],[3,147,117,10,148,118],[3,73,45,23,74,46],[4,54,24,31,55,25],[11,45,15,31,46,16],[7,146,116,7,147,117],[21,73,45,7,74,46],[1,53,23,37,54,24],[19,45,15,26,46,16],[5,145,115,10,146,116],[19,75,47,10,76,48],[15,54,24,25,55,25],[23,45,15,25,46,16],[13,145,115,3,146,116],[2,74,46,29,75,47],[42,54,24,1,55,25],[23,45,15,28,46,16],[17,145,115],[10,74,46,23,75,47],[10,54,24,35,55,25],[19,45,15,35,46,16],[17,145,115,1,146,116],[14,74,46,21,75,47],[29,54,24,19,55,25],[11,45,15,46,46,16],[13,145,115,6,146,116],[14,74,46,23,75,47],[44,54,24,7,55,25],[59,46,16,1,47,17],[12,151,121,7,152,122],[12,75,47,26,76,48],[39,54,24,14,55,25],[22,45,15,41,46,16],[6,151,121,14,152,122],[6,75,47,34,76,48],[46,54,24,10,55,25],[2,45,15,64,46,16],[17,152,122,4,153,123],[29,74,46,14,75,47],[49,54,24,10,55,25],[24,45,15,46,46,16],[4,152,122,18,153,123],[13,74,46,32,75,47],[48,54,24,14,55,25],[42,45,15,32,46,16],[20,147,117,4,148,118],[40,75,47,7,76,48],[43,54,24,22,55,25],[10,45,15,67,46,16],[19,148,118,6,149,119],[18,75,47,31,76,48],[34,54,24,34,55,25],[20,45,15,61,46,16]],e=function(s,r){const a={};return a.totalCount=s,a.dataCount=r,a},t={},n=function(s,r){switch(r){case zs.L:return i[(s-1)*4+0];case zs.M:return i[(s-1)*4+1];case zs.Q:return i[(s-1)*4+2];case zs.H:return i[(s-1)*4+3];default:return}};return t.getRSBlocks=function(s,r){const a=n(s,r);if(typeof a>"u")throw"bad rs block @ typeNumber:"+s+"/errorCorrectionLevel:"+r;const o=a.length/3,x=[];for(let c=0;c<o;c+=1){const d=a[c*3+0],u=a[c*3+1],l=a[c*3+2];for(let f=0;f<d;f+=1)x.push(e(u,l))}return x},t})(),rc=function(){const i=[];let e=0;const t={};return t.getBuffer=function(){return i},t.getAt=function(n){const s=Math.floor(n/8);return(i[s]>>>7-n%8&1)==1},t.put=function(n,s){for(let r=0;r<s;r+=1)t.putBit((n>>>s-r-1&1)==1)},t.getLengthInBits=function(){return e},t.putBit=function(n){const s=Math.floor(e/8);i.length<=s&&i.push(0),n&&(i[s]|=128>>>e%8),e+=1},t},jE=function(i){const e=Yt.MODE_NUMBER,t=i,n={};n.getMode=function(){return e},n.getLength=function(a){return t.length},n.write=function(a){const o=t;let x=0;for(;x+2<o.length;)a.put(s(o.substring(x,x+3)),10),x+=3;x<o.length&&(o.length-x==1?a.put(s(o.substring(x,x+1)),4):o.length-x==2&&a.put(s(o.substring(x,x+2)),7))};const s=function(a){let o=0;for(let x=0;x<a.length;x+=1)o=o*10+r(a.charAt(x));return o},r=function(a){if("0"<=a&&a<="9")return a.charCodeAt(0)-48;throw"illegal char :"+a};return n},e9=function(i){const e=Yt.MODE_ALPHA_NUM,t=i,n={};n.getMode=function(){return e},n.getLength=function(r){return t.length},n.write=function(r){const a=t;let o=0;for(;o+1<a.length;)r.put(s(a.charAt(o))*45+s(a.charAt(o+1)),11),o+=2;o<a.length&&r.put(s(a.charAt(o)),6)};const s=function(r){if("0"<=r&&r<="9")return r.charCodeAt(0)-48;if("A"<=r&&r<="Z")return r.charCodeAt(0)-65+10;switch(r){case" ":return 36;case"$":return 37;case"%":return 38;case"*":return 39;case"+":return 40;case"-":return 41;case".":return 42;case"/":return 43;case":":return 44;default:throw"illegal char :"+r}};return n},t9=function(i){const e=Yt.MODE_8BIT_BYTE,t=Fs.stringToBytes(i),n={};return n.getMode=function(){return e},n.getLength=function(s){return t.length},n.write=function(s){for(let r=0;r<t.length;r+=1)s.put(t[r],8)},n},n9=function(i){const e=Yt.MODE_KANJI,t=Fs.stringToBytes;(function(r,a){const o=t(r);if(o.length!=2||(o[0]<<8|o[1])!=a)throw"sjis not supported."})("友",38726);const n=t(i),s={};return s.getMode=function(){return e},s.getLength=function(r){return~~(n.length/2)},s.write=function(r){const a=n;let o=0;for(;o+1<a.length;){let x=(255&a[o])<<8|255&a[o+1];if(33088<=x&&x<=40956)x-=33088;else if(57408<=x&&x<=60351)x-=49472;else throw"illegal char at "+(o+1)+"/"+x;x=(x>>>8&255)*192+(x&255),r.put(x,13),o+=2}if(o<a.length)throw"illegal char at "+(o+1)},s},wl=function(){const i=[],e={};return e.writeByte=function(t){i.push(t&255)},e.writeShort=function(t){e.writeByte(t),e.writeByte(t>>>8)},e.writeBytes=function(t,n,s){n=n||0,s=s||t.length;for(let r=0;r<s;r+=1)e.writeByte(t[r+n])},e.writeString=function(t){for(let n=0;n<t.length;n+=1)e.writeByte(t.charCodeAt(n))},e.toByteArray=function(){return i},e.toString=function(){let t="";t+="[";for(let n=0;n<i.length;n+=1)n>0&&(t+=","),t+=i[n];return t+="]",t},e},i9=function(){let i=0,e=0,t=0,n="";const s={},r=function(o){n+=String.fromCharCode(a(o&63))},a=function(o){if(o<0)throw"n:"+o;if(o<26)return 65+o;if(o<52)return 97+(o-26);if(o<62)return 48+(o-52);if(o==62)return 43;if(o==63)return 47;throw"n:"+o};return s.writeByte=function(o){for(i=i<<8|o&255,e+=8,t+=1;e>=6;)r(i>>>e-6),e-=6},s.flush=function(){if(e>0&&(r(i<<6-e),i=0,e=0),t%3!=0){const o=3-t%3;for(let x=0;x<o;x+=1)n+="="}},s.toString=function(){return n},s},s9=function(i){const e=i;let t=0,n=0,s=0;const r={};r.read=function(){for(;s<8;){if(t>=e.length){if(s==0)return-1;throw"unexpected end of file./"+s}const x=e.charAt(t);if(t+=1,x=="=")return s=0,-1;if(x.match(/^\s$/))continue;n=n<<6|a(x.charCodeAt(0)),s+=6}const o=n>>>s-8&255;return s-=8,o};const a=function(o){if(65<=o&&o<=90)return o-65;if(97<=o&&o<=122)return o-97+26;if(48<=o&&o<=57)return o-48+52;if(o==43)return 62;if(o==47)return 63;throw"c:"+o};return r},r9=function(i,e){const t=i,n=e,s=new Array(i*e),r={};r.setPixel=function(c,d,u){s[d*t+c]=u},r.write=function(c){c.writeString("GIF87a"),c.writeShort(t),c.writeShort(n),c.writeByte(128),c.writeByte(0),c.writeByte(0),c.writeByte(0),c.writeByte(0),c.writeByte(0),c.writeByte(255),c.writeByte(255),c.writeByte(255),c.writeString(","),c.writeShort(0),c.writeShort(0),c.writeShort(t),c.writeShort(n),c.writeByte(0);const d=2,u=o(d);c.writeByte(d);let l=0;for(;u.length-l>255;)c.writeByte(255),c.writeBytes(u,l,255),l+=255;c.writeByte(u.length-l),c.writeBytes(u,l,u.length-l),c.writeByte(0),c.writeString(";")};const a=function(c){const d=c;let u=0,l=0;const f={};return f.write=function(E,g){if(E>>>g)throw"length over";for(;u+g>=8;)d.writeByte(255&(E<<u|l)),g-=8-u,E>>>=8-u,l=0,u=0;l=E<<u|l,u=u+g},f.flush=function(){u>0&&d.writeByte(l)},f},o=function(c){const d=1<<c,u=(1<<c)+1;let l=c+1;const f=x();for(let _=0;_<d;_+=1)f.add(String.fromCharCode(_));f.add(String.fromCharCode(d)),f.add(String.fromCharCode(u));const E=wl(),g=a(E);g.write(d,l);let h=0,m=String.fromCharCode(s[h]);for(h+=1;h<s.length;){const _=String.fromCharCode(s[h]);h+=1,f.contains(m+_)?m=m+_:(g.write(f.indexOf(m),l),f.size()<4095&&(f.size()==1<<l&&(l+=1),f.add(m+_)),m=_)}return g.write(f.indexOf(m),l),g.write(u,l),g.flush(),E.toByteArray()},x=function(){const c={};let d=0;const u={};return u.add=function(l){if(u.contains(l))throw"dup key:"+l;c[l]=d,d+=1},u.size=function(){return d},u.indexOf=function(l){return c[l]},u.contains=function(l){return typeof c[l]<"u"},u};return r},a9=function(i,e,t){const n=r9(i,e);for(let o=0;o<e;o+=1)for(let x=0;x<i;x+=1)n.setPixel(x,o,t(x,o));const s=wl();n.write(s);const r=i9(),a=s.toByteArray();for(let o=0;o<a.length;o+=1)r.writeByte(a[o]);return r.flush(),"data:image/gif;base64,"+r};Fs.stringToBytes;function o9(i){return i&&i.__esModule&&Object.prototype.hasOwnProperty.call(i,"default")?i.default:i}var qr={exports:{}},x9=qr.exports,ac;function c9(){return ac||(ac=1,(function(i,e){(function(n,s){i.exports=s()})(typeof self<"u"?self:x9,function(){return(function(t){var n={};function s(r){if(n[r])return n[r].exports;var a=n[r]={i:r,l:!1,exports:{}};return t[r].call(a.exports,a,a.exports,s),a.l=!0,a.exports}return s.m=t,s.c=n,s.d=function(r,a,o){s.o(r,a)||Object.defineProperty(r,a,{configurable:!1,enumerable:!0,get:o})},s.n=function(r){var a=r&&r.__esModule?function(){return r.default}:function(){return r};return s.d(a,"a",a),a},s.o=function(r,a){return Object.prototype.hasOwnProperty.call(r,a)},s.p="",s(s.s=3)})([(function(t,n,s){Object.defineProperty(n,"__esModule",{value:!0});var r=(function(){function a(o,x){this.width=x,this.height=o.length/x,this.data=o}return a.createEmpty=function(o,x){return new a(new Uint8ClampedArray(o*x),o)},a.prototype.get=function(o,x){return o<0||o>=this.width||x<0||x>=this.height?!1:!!this.data[x*this.width+o]},a.prototype.set=function(o,x,c){this.data[x*this.width+o]=c?1:0},a.prototype.setRegion=function(o,x,c,d,u){for(var l=x;l<x+d;l++)for(var f=o;f<o+c;f++)this.set(f,l,!!u)},a})();n.BitMatrix=r}),(function(t,n,s){Object.defineProperty(n,"__esModule",{value:!0});var r=s(2);function a(x,c){return x^c}n.addOrSubtractGF=a;var o=(function(){function x(c,d,u){this.primitive=c,this.size=d,this.generatorBase=u,this.expTable=new Array(this.size),this.logTable=new Array(this.size);for(var l=1,f=0;f<this.size;f++)this.expTable[f]=l,l=l*2,l>=this.size&&(l=(l^this.primitive)&this.size-1);for(var f=0;f<this.size-1;f++)this.logTable[this.expTable[f]]=f;this.zero=new r.default(this,Uint8ClampedArray.from([0])),this.one=new r.default(this,Uint8ClampedArray.from([1]))}return x.prototype.multiply=function(c,d){return c===0||d===0?0:this.expTable[(this.logTable[c]+this.logTable[d])%(this.size-1)]},x.prototype.inverse=function(c){if(c===0)throw new Error("Can't invert 0");return this.expTable[this.size-this.logTable[c]-1]},x.prototype.buildMonomial=function(c,d){if(c<0)throw new Error("Invalid monomial degree less than 0");if(d===0)return this.zero;var u=new Uint8ClampedArray(c+1);return u[0]=d,new r.default(this,u)},x.prototype.log=function(c){if(c===0)throw new Error("Can't take log(0)");return this.logTable[c]},x.prototype.exp=function(c){return this.expTable[c]},x})();n.default=o}),(function(t,n,s){Object.defineProperty(n,"__esModule",{value:!0});var r=s(1),a=(function(){function o(x,c){if(c.length===0)throw new Error("No coefficients.");this.field=x;var d=c.length;if(d>1&&c[0]===0){for(var u=1;u<d&&c[u]===0;)u++;if(u===d)this.coefficients=x.zero.coefficients;else{this.coefficients=new Uint8ClampedArray(d-u);for(var l=0;l<this.coefficients.length;l++)this.coefficients[l]=c[u+l]}}else this.coefficients=c}return o.prototype.degree=function(){return this.coefficients.length-1},o.prototype.isZero=function(){return this.coefficients[0]===0},o.prototype.getCoefficient=function(x){return this.coefficients[this.coefficients.length-1-x]},o.prototype.addOrSubtract=function(x){var c;if(this.isZero())return x;if(x.isZero())return this;var d=this.coefficients,u=x.coefficients;d.length>u.length&&(c=[u,d],d=c[0],u=c[1]);for(var l=new Uint8ClampedArray(u.length),f=u.length-d.length,E=0;E<f;E++)l[E]=u[E];for(var E=f;E<u.length;E++)l[E]=r.addOrSubtractGF(d[E-f],u[E]);return new o(this.field,l)},o.prototype.multiply=function(x){if(x===0)return this.field.zero;if(x===1)return this;for(var c=this.coefficients.length,d=new Uint8ClampedArray(c),u=0;u<c;u++)d[u]=this.field.multiply(this.coefficients[u],x);return new o(this.field,d)},o.prototype.multiplyPoly=function(x){if(this.isZero()||x.isZero())return this.field.zero;for(var c=this.coefficients,d=c.length,u=x.coefficients,l=u.length,f=new Uint8ClampedArray(d+l-1),E=0;E<d;E++)for(var g=c[E],h=0;h<l;h++)f[E+h]=r.addOrSubtractGF(f[E+h],this.field.multiply(g,u[h]));return new o(this.field,f)},o.prototype.multiplyByMonomial=function(x,c){if(x<0)throw new Error("Invalid degree less than 0");if(c===0)return this.field.zero;for(var d=this.coefficients.length,u=new Uint8ClampedArray(d+x),l=0;l<d;l++)u[l]=this.field.multiply(this.coefficients[l],c);return new o(this.field,u)},o.prototype.evaluateAt=function(x){var c=0;if(x===0)return this.getCoefficient(0);var d=this.coefficients.length;if(x===1)return this.coefficients.forEach(function(l){c=r.addOrSubtractGF(c,l)}),c;c=this.coefficients[0];for(var u=1;u<d;u++)c=r.addOrSubtractGF(this.field.multiply(x,c),this.coefficients[u]);return c},o})();n.default=a}),(function(t,n,s){Object.defineProperty(n,"__esModule",{value:!0});var r=s(4),a=s(5),o=s(11),x=s(12);function c(l){var f=x.locate(l);if(!f)return null;for(var E=0,g=f;E<g.length;E++){var h=g[E],m=o.extract(l,h),_=a.decode(m.matrix);if(_)return{binaryData:_.bytes,data:_.text,chunks:_.chunks,version:_.version,location:{topRightCorner:m.mappingFunction(h.dimension,0),topLeftCorner:m.mappingFunction(0,0),bottomRightCorner:m.mappingFunction(h.dimension,h.dimension),bottomLeftCorner:m.mappingFunction(0,h.dimension),topRightFinderPattern:h.topRight,topLeftFinderPattern:h.topLeft,bottomLeftFinderPattern:h.bottomLeft,bottomRightAlignmentPattern:h.alignmentPattern}}}return null}var d={inversionAttempts:"attemptBoth"};function u(l,f,E,g){g===void 0&&(g={});var h=d;Object.keys(h||{}).forEach(function(p){h[p]=g[p]||h[p]});var m=h.inversionAttempts==="attemptBoth"||h.inversionAttempts==="invertFirst",_=h.inversionAttempts==="onlyInvert"||h.inversionAttempts==="invertFirst",S=r.binarize(l,f,E,m),C=S.binarized,D=S.inverted,v=c(_?D:C);return!v&&(h.inversionAttempts==="attemptBoth"||h.inversionAttempts==="invertFirst")&&(v=c(_?C:D)),v}u.default=u,n.default=u}),(function(t,n,s){Object.defineProperty(n,"__esModule",{value:!0});var r=s(0),a=8,o=24;function x(u,l,f){return u<l?l:u>f?f:u}var c=(function(){function u(l,f){this.width=l,this.data=new Uint8ClampedArray(l*f)}return u.prototype.get=function(l,f){return this.data[f*this.width+l]},u.prototype.set=function(l,f,E){this.data[f*this.width+l]=E},u})();function d(u,l,f,E){if(u.length!==l*f*4)throw new Error("Malformed data passed to binarizer.");for(var g=new c(l,f),h=0;h<l;h++)for(var m=0;m<f;m++){var _=u[(m*l+h)*4+0],S=u[(m*l+h)*4+1],C=u[(m*l+h)*4+2];g.set(h,m,.2126*_+.7152*S+.0722*C)}for(var D=Math.ceil(l/a),v=Math.ceil(f/a),p=new c(D,v),A=0;A<v;A++)for(var B=0;B<D;B++){for(var y=0,F=1/0,w=0,m=0;m<a;m++)for(var h=0;h<a;h++){var P=g.get(B*a+h,A*a+m);y+=P,F=Math.min(F,P),w=Math.max(w,P)}var T=y/Math.pow(a,2);if(w-F<=o&&(T=F/2,A>0&&B>0)){var k=(p.get(B,A-1)+2*p.get(B-1,A)+p.get(B-1,A-1))/4;F<k&&(T=k)}p.set(B,A,T)}var z=r.BitMatrix.createEmpty(l,f),L=null;E&&(L=r.BitMatrix.createEmpty(l,f));for(var A=0;A<v;A++)for(var B=0;B<D;B++){for(var J=x(B,2,D-3),X=x(A,2,v-3),y=0,W=-2;W<=2;W++)for(var V=-2;V<=2;V++)y+=p.get(J+W,X+V);for(var ae=y/25,W=0;W<a;W++)for(var V=0;V<a;V++){var h=B*a+W,m=A*a+V,ue=g.get(h,m);z.set(h,m,ue<=ae),E&&L.set(h,m,!(ue<=ae))}}return E?{binarized:z,inverted:L}:{binarized:z}}n.binarize=d}),(function(t,n,s){Object.defineProperty(n,"__esModule",{value:!0});var r=s(0),a=s(6),o=s(9),x=s(10);function c(C,D){for(var v=C^D,p=0;v;)p++,v&=v-1;return p}function d(C,D){return D<<1|C}var u=[{bits:21522,formatInfo:{errorCorrectionLevel:1,dataMask:0}},{bits:20773,formatInfo:{errorCorrectionLevel:1,dataMask:1}},{bits:24188,formatInfo:{errorCorrectionLevel:1,dataMask:2}},{bits:23371,formatInfo:{errorCorrectionLevel:1,dataMask:3}},{bits:17913,formatInfo:{errorCorrectionLevel:1,dataMask:4}},{bits:16590,formatInfo:{errorCorrectionLevel:1,dataMask:5}},{bits:20375,formatInfo:{errorCorrectionLevel:1,dataMask:6}},{bits:19104,formatInfo:{errorCorrectionLevel:1,dataMask:7}},{bits:30660,formatInfo:{errorCorrectionLevel:0,dataMask:0}},{bits:29427,formatInfo:{errorCorrectionLevel:0,dataMask:1}},{bits:32170,formatInfo:{errorCorrectionLevel:0,dataMask:2}},{bits:30877,formatInfo:{errorCorrectionLevel:0,dataMask:3}},{bits:26159,formatInfo:{errorCorrectionLevel:0,dataMask:4}},{bits:25368,formatInfo:{errorCorrectionLevel:0,dataMask:5}},{bits:27713,formatInfo:{errorCorrectionLevel:0,dataMask:6}},{bits:26998,formatInfo:{errorCorrectionLevel:0,dataMask:7}},{bits:5769,formatInfo:{errorCorrectionLevel:3,dataMask:0}},{bits:5054,formatInfo:{errorCorrectionLevel:3,dataMask:1}},{bits:7399,formatInfo:{errorCorrectionLevel:3,dataMask:2}},{bits:6608,formatInfo:{errorCorrectionLevel:3,dataMask:3}},{bits:1890,formatInfo:{errorCorrectionLevel:3,dataMask:4}},{bits:597,formatInfo:{errorCorrectionLevel:3,dataMask:5}},{bits:3340,formatInfo:{errorCorrectionLevel:3,dataMask:6}},{bits:2107,formatInfo:{errorCorrectionLevel:3,dataMask:7}},{bits:13663,formatInfo:{errorCorrectionLevel:2,dataMask:0}},{bits:12392,formatInfo:{errorCorrectionLevel:2,dataMask:1}},{bits:16177,formatInfo:{errorCorrectionLevel:2,dataMask:2}},{bits:14854,formatInfo:{errorCorrectionLevel:2,dataMask:3}},{bits:9396,formatInfo:{errorCorrectionLevel:2,dataMask:4}},{bits:8579,formatInfo:{errorCorrectionLevel:2,dataMask:5}},{bits:11994,formatInfo:{errorCorrectionLevel:2,dataMask:6}},{bits:11245,formatInfo:{errorCorrectionLevel:2,dataMask:7}}],l=[function(C){return(C.y+C.x)%2===0},function(C){return C.y%2===0},function(C){return C.x%3===0},function(C){return(C.y+C.x)%3===0},function(C){return(Math.floor(C.y/2)+Math.floor(C.x/3))%2===0},function(C){return C.x*C.y%2+C.x*C.y%3===0},function(C){return(C.y*C.x%2+C.y*C.x%3)%2===0},function(C){return((C.y+C.x)%2+C.y*C.x%3)%2===0}];function f(C){var D=17+4*C.versionNumber,v=r.BitMatrix.createEmpty(D,D);v.setRegion(0,0,9,9,!0),v.setRegion(D-8,0,8,9,!0),v.setRegion(0,D-8,9,8,!0);for(var p=0,A=C.alignmentPatternCenters;p<A.length;p++)for(var B=A[p],y=0,F=C.alignmentPatternCenters;y<F.length;y++){var w=F[y];B===6&&w===6||B===6&&w===D-7||B===D-7&&w===6||v.setRegion(B-2,w-2,5,5,!0)}return v.setRegion(6,9,1,D-17,!0),v.setRegion(9,6,D-17,1,!0),C.versionNumber>6&&(v.setRegion(D-11,0,3,6,!0),v.setRegion(0,D-11,6,3,!0)),v}function E(C,D,v){for(var p=l[v.dataMask],A=C.height,B=f(D),y=[],F=0,w=0,P=!0,T=A-1;T>0;T-=2){T===6&&T--;for(var k=0;k<A;k++)for(var z=P?A-1-k:k,L=0;L<2;L++){var J=T-L;if(!B.get(J,z)){w++;var X=C.get(J,z);p({y:z,x:J})&&(X=!X),F=d(X,F),w===8&&(y.push(F),w=0,F=0)}}P=!P}return y}function g(C){var D=C.height,v=Math.floor((D-17)/4);if(v<=6)return x.VERSIONS[v-1];for(var p=0,A=5;A>=0;A--)for(var B=D-9;B>=D-11;B--)p=d(C.get(B,A),p);for(var y=0,B=5;B>=0;B--)for(var A=D-9;A>=D-11;A--)y=d(C.get(B,A),y);for(var F=1/0,w,P=0,T=x.VERSIONS;P<T.length;P++){var k=T[P];if(k.infoBits===p||k.infoBits===y)return k;var z=c(p,k.infoBits);z<F&&(w=k,F=z),z=c(y,k.infoBits),z<F&&(w=k,F=z)}if(F<=3)return w}function h(C){for(var D=0,v=0;v<=8;v++)v!==6&&(D=d(C.get(v,8),D));for(var p=7;p>=0;p--)p!==6&&(D=d(C.get(8,p),D));for(var A=C.height,B=0,p=A-1;p>=A-7;p--)B=d(C.get(8,p),B);for(var v=A-8;v<A;v++)B=d(C.get(v,8),B);for(var y=1/0,F=null,w=0,P=u;w<P.length;w++){var T=P[w],k=T.bits,z=T.formatInfo;if(k===D||k===B)return z;var L=c(D,k);L<y&&(F=z,y=L),D!==B&&(L=c(B,k),L<y&&(F=z,y=L))}return y<=3?F:null}function m(C,D,v){var p=D.errorCorrectionLevels[v],A=[],B=0;if(p.ecBlocks.forEach(function(X){for(var W=0;W<X.numBlocks;W++)A.push({numDataCodewords:X.dataCodewordsPerBlock,codewords:[]}),B+=X.dataCodewordsPerBlock+p.ecCodewordsPerBlock}),C.length<B)return null;C=C.slice(0,B);for(var y=p.ecBlocks[0].dataCodewordsPerBlock,F=0;F<y;F++)for(var w=0,P=A;w<P.length;w++){var T=P[w];T.codewords.push(C.shift())}if(p.ecBlocks.length>1)for(var k=p.ecBlocks[0].numBlocks,z=p.ecBlocks[1].numBlocks,F=0;F<z;F++)A[k+F].codewords.push(C.shift());for(;C.length>0;)for(var L=0,J=A;L<J.length;L++){var T=J[L];T.codewords.push(C.shift())}return A}function _(C){var D=g(C);if(!D)return null;var v=h(C);if(!v)return null;var p=E(C,D,v),A=m(p,D,v.errorCorrectionLevel);if(!A)return null;for(var B=A.reduce(function(L,J){return L+J.numDataCodewords},0),y=new Uint8ClampedArray(B),F=0,w=0,P=A;w<P.length;w++){var T=P[w],k=o.decode(T.codewords,T.codewords.length-T.numDataCodewords);if(!k)return null;for(var z=0;z<T.numDataCodewords;z++)y[F++]=k[z]}try{return a.decode(y,D.versionNumber)}catch{return null}}function S(C){if(C==null)return null;var D=_(C);if(D)return D;for(var v=0;v<C.width;v++)for(var p=v+1;p<C.height;p++)C.get(v,p)!==C.get(p,v)&&(C.set(v,p,!C.get(v,p)),C.set(p,v,!C.get(p,v)));return _(C)}n.decode=S}),(function(t,n,s){Object.defineProperty(n,"__esModule",{value:!0});var r=s(7),a=s(8),o;(function(g){g.Numeric="numeric",g.Alphanumeric="alphanumeric",g.Byte="byte",g.Kanji="kanji",g.ECI="eci"})(o=n.Mode||(n.Mode={}));var x;(function(g){g[g.Terminator=0]="Terminator",g[g.Numeric=1]="Numeric",g[g.Alphanumeric=2]="Alphanumeric",g[g.Byte=4]="Byte",g[g.Kanji=8]="Kanji",g[g.ECI=7]="ECI"})(x||(x={}));function c(g,h){for(var m=[],_="",S=[10,12,14][h],C=g.readBits(S);C>=3;){var D=g.readBits(10);if(D>=1e3)throw new Error("Invalid numeric value above 999");var v=Math.floor(D/100),p=Math.floor(D/10)%10,A=D%10;m.push(48+v,48+p,48+A),_+=v.toString()+p.toString()+A.toString(),C-=3}if(C===2){var D=g.readBits(7);if(D>=100)throw new Error("Invalid numeric value above 99");var v=Math.floor(D/10),p=D%10;m.push(48+v,48+p),_+=v.toString()+p.toString()}else if(C===1){var D=g.readBits(4);if(D>=10)throw new Error("Invalid numeric value above 9");m.push(48+D),_+=D.toString()}return{bytes:m,text:_}}var d=["0","1","2","3","4","5","6","7","8","9","A","B","C","D","E","F","G","H","I","J","K","L","M","N","O","P","Q","R","S","T","U","V","W","X","Y","Z"," ","$","%","*","+","-",".","/",":"];function u(g,h){for(var m=[],_="",S=[9,11,13][h],C=g.readBits(S);C>=2;){var D=g.readBits(11),v=Math.floor(D/45),p=D%45;m.push(d[v].charCodeAt(0),d[p].charCodeAt(0)),_+=d[v]+d[p],C-=2}if(C===1){var v=g.readBits(6);m.push(d[v].charCodeAt(0)),_+=d[v]}return{bytes:m,text:_}}function l(g,h){for(var m=[],_="",S=[8,16,16][h],C=g.readBits(S),D=0;D<C;D++){var v=g.readBits(8);m.push(v)}try{_+=decodeURIComponent(m.map(function(p){return"%"+("0"+p.toString(16)).substr(-2)}).join(""))}catch{}return{bytes:m,text:_}}function f(g,h){for(var m=[],_="",S=[8,10,12][h],C=g.readBits(S),D=0;D<C;D++){var v=g.readBits(13),p=Math.floor(v/192)<<8|v%192;p<7936?p+=33088:p+=49472,m.push(p>>8,p&255),_+=String.fromCharCode(a.shiftJISTable[p])}return{bytes:m,text:_}}function E(g,h){for(var m,_,S,C,D=new r.BitStream(g),v=h<=9?0:h<=26?1:2,p={text:"",bytes:[],chunks:[],version:h};D.available()>=4;){var A=D.readBits(4);if(A===x.Terminator)return p;if(A===x.ECI)D.readBits(1)===0?p.chunks.push({type:o.ECI,assignmentNumber:D.readBits(7)}):D.readBits(1)===0?p.chunks.push({type:o.ECI,assignmentNumber:D.readBits(14)}):D.readBits(1)===0?p.chunks.push({type:o.ECI,assignmentNumber:D.readBits(21)}):p.chunks.push({type:o.ECI,assignmentNumber:-1});else if(A===x.Numeric){var B=c(D,v);p.text+=B.text,(m=p.bytes).push.apply(m,B.bytes),p.chunks.push({type:o.Numeric,text:B.text})}else if(A===x.Alphanumeric){var y=u(D,v);p.text+=y.text,(_=p.bytes).push.apply(_,y.bytes),p.chunks.push({type:o.Alphanumeric,text:y.text})}else if(A===x.Byte){var F=l(D,v);p.text+=F.text,(S=p.bytes).push.apply(S,F.bytes),p.chunks.push({type:o.Byte,bytes:F.bytes,text:F.text})}else if(A===x.Kanji){var w=f(D,v);p.text+=w.text,(C=p.bytes).push.apply(C,w.bytes),p.chunks.push({type:o.Kanji,bytes:w.bytes,text:w.text})}}if(D.available()===0||D.readBits(D.available())===0)return p}n.decode=E}),(function(t,n,s){Object.defineProperty(n,"__esModule",{value:!0});var r=(function(){function a(o){this.byteOffset=0,this.bitOffset=0,this.bytes=o}return a.prototype.readBits=function(o){if(o<1||o>32||o>this.available())throw new Error("Cannot read "+o.toString()+" bits");var x=0;if(this.bitOffset>0){var c=8-this.bitOffset,d=o<c?o:c,u=c-d,l=255>>8-d<<u;x=(this.bytes[this.byteOffset]&l)>>u,o-=d,this.bitOffset+=d,this.bitOffset===8&&(this.bitOffset=0,this.byteOffset++)}if(o>0){for(;o>=8;)x=x<<8|this.bytes[this.byteOffset]&255,this.byteOffset++,o-=8;if(o>0){var u=8-o,l=255>>u<<u;x=x<<o|(this.bytes[this.byteOffset]&l)>>u,this.bitOffset+=o}}return x},a.prototype.available=function(){return 8*(this.bytes.length-this.byteOffset)-this.bitOffset},a})();n.BitStream=r}),(function(t,n,s){Object.defineProperty(n,"__esModule",{value:!0}),n.shiftJISTable={32:32,33:33,34:34,35:35,36:36,37:37,38:38,39:39,40:40,41:41,42:42,43:43,44:44,45:45,46:46,47:47,48:48,49:49,50:50,51:51,52:52,53:53,54:54,55:55,56:56,57:57,58:58,59:59,60:60,61:61,62:62,63:63,64:64,65:65,66:66,67:67,68:68,69:69,70:70,71:71,72:72,73:73,74:74,75:75,76:76,77:77,78:78,79:79,80:80,81:81,82:82,83:83,84:84,85:85,86:86,87:87,88:88,89:89,90:90,91:91,92:165,93:93,94:94,95:95,96:96,97:97,98:98,99:99,100:100,101:101,102:102,103:103,104:104,105:105,106:106,107:107,108:108,109:109,110:110,111:111,112:112,113:113,114:114,115:115,116:116,117:117,118:118,119:119,120:120,121:121,122:122,123:123,124:124,125:125,126:8254,33088:12288,33089:12289,33090:12290,33091:65292,33092:65294,33093:12539,33094:65306,33095:65307,33096:65311,33097:65281,33098:12443,33099:12444,33100:180,33101:65344,33102:168,33103:65342,33104:65507,33105:65343,33106:12541,33107:12542,33108:12445,33109:12446,33110:12291,33111:20189,33112:12293,33113:12294,33114:12295,33115:12540,33116:8213,33117:8208,33118:65295,33119:92,33120:12316,33121:8214,33122:65372,33123:8230,33124:8229,33125:8216,33126:8217,33127:8220,33128:8221,33129:65288,33130:65289,33131:12308,33132:12309,33133:65339,33134:65341,33135:65371,33136:65373,33137:12296,33138:12297,33139:12298,33140:12299,33141:12300,33142:12301,33143:12302,33144:12303,33145:12304,33146:12305,33147:65291,33148:8722,33149:177,33150:215,33152:247,33153:65309,33154:8800,33155:65308,33156:65310,33157:8806,33158:8807,33159:8734,33160:8756,33161:9794,33162:9792,33163:176,33164:8242,33165:8243,33166:8451,33167:65509,33168:65284,33169:162,33170:163,33171:65285,33172:65283,33173:65286,33174:65290,33175:65312,33176:167,33177:9734,33178:9733,33179:9675,33180:9679,33181:9678,33182:9671,33183:9670,33184:9633,33185:9632,33186:9651,33187:9650,33188:9661,33189:9660,33190:8251,33191:12306,33192:8594,33193:8592,33194:8593,33195:8595,33196:12307,33208:8712,33209:8715,33210:8838,33211:8839,33212:8834,33213:8835,33214:8746,33215:8745,33224:8743,33225:8744,33226:172,33227:8658,33228:8660,33229:8704,33230:8707,33242:8736,33243:8869,33244:8978,33245:8706,33246:8711,33247:8801,33248:8786,33249:8810,33250:8811,33251:8730,33252:8765,33253:8733,33254:8757,33255:8747,33256:8748,33264:8491,33265:8240,33266:9839,33267:9837,33268:9834,33269:8224,33270:8225,33271:182,33276:9711,33359:65296,33360:65297,33361:65298,33362:65299,33363:65300,33364:65301,33365:65302,33366:65303,33367:65304,33368:65305,33376:65313,33377:65314,33378:65315,33379:65316,33380:65317,33381:65318,33382:65319,33383:65320,33384:65321,33385:65322,33386:65323,33387:65324,33388:65325,33389:65326,33390:65327,33391:65328,33392:65329,33393:65330,33394:65331,33395:65332,33396:65333,33397:65334,33398:65335,33399:65336,33400:65337,33401:65338,33409:65345,33410:65346,33411:65347,33412:65348,33413:65349,33414:65350,33415:65351,33416:65352,33417:65353,33418:65354,33419:65355,33420:65356,33421:65357,33422:65358,33423:65359,33424:65360,33425:65361,33426:65362,33427:65363,33428:65364,33429:65365,33430:65366,33431:65367,33432:65368,33433:65369,33434:65370,33439:12353,33440:12354,33441:12355,33442:12356,33443:12357,33444:12358,33445:12359,33446:12360,33447:12361,33448:12362,33449:12363,33450:12364,33451:12365,33452:12366,33453:12367,33454:12368,33455:12369,33456:12370,33457:12371,33458:12372,33459:12373,33460:12374,33461:12375,33462:12376,33463:12377,33464:12378,33465:12379,33466:12380,33467:12381,33468:12382,33469:12383,33470:12384,33471:12385,33472:12386,33473:12387,33474:12388,33475:12389,33476:12390,33477:12391,33478:12392,33479:12393,33480:12394,33481:12395,33482:12396,33483:12397,33484:12398,33485:12399,33486:12400,33487:12401,33488:12402,33489:12403,33490:12404,33491:12405,33492:12406,33493:12407,33494:12408,33495:12409,33496:12410,33497:12411,33498:12412,33499:12413,33500:12414,33501:12415,33502:12416,33503:12417,33504:12418,33505:12419,33506:12420,33507:12421,33508:12422,33509:12423,33510:12424,33511:12425,33512:12426,33513:12427,33514:12428,33515:12429,33516:12430,33517:12431,33518:12432,33519:12433,33520:12434,33521:12435,33600:12449,33601:12450,33602:12451,33603:12452,33604:12453,33605:12454,33606:12455,33607:12456,33608:12457,33609:12458,33610:12459,33611:12460,33612:12461,33613:12462,33614:12463,33615:12464,33616:12465,33617:12466,33618:12467,33619:12468,33620:12469,33621:12470,33622:12471,33623:12472,33624:12473,33625:12474,33626:12475,33627:12476,33628:12477,33629:12478,33630:12479,33631:12480,33632:12481,33633:12482,33634:12483,33635:12484,33636:12485,33637:12486,33638:12487,33639:12488,33640:12489,33641:12490,33642:12491,33643:12492,33644:12493,33645:12494,33646:12495,33647:12496,33648:12497,33649:12498,33650:12499,33651:12500,33652:12501,33653:12502,33654:12503,33655:12504,33656:12505,33657:12506,33658:12507,33659:12508,33660:12509,33661:12510,33662:12511,33664:12512,33665:12513,33666:12514,33667:12515,33668:12516,33669:12517,33670:12518,33671:12519,33672:12520,33673:12521,33674:12522,33675:12523,33676:12524,33677:12525,33678:12526,33679:12527,33680:12528,33681:12529,33682:12530,33683:12531,33684:12532,33685:12533,33686:12534,33695:913,33696:914,33697:915,33698:916,33699:917,33700:918,33701:919,33702:920,33703:921,33704:922,33705:923,33706:924,33707:925,33708:926,33709:927,33710:928,33711:929,33712:931,33713:932,33714:933,33715:934,33716:935,33717:936,33718:937,33727:945,33728:946,33729:947,33730:948,33731:949,33732:950,33733:951,33734:952,33735:953,33736:954,33737:955,33738:956,33739:957,33740:958,33741:959,33742:960,33743:961,33744:963,33745:964,33746:965,33747:966,33748:967,33749:968,33750:969,33856:1040,33857:1041,33858:1042,33859:1043,33860:1044,33861:1045,33862:1025,33863:1046,33864:1047,33865:1048,33866:1049,33867:1050,33868:1051,33869:1052,33870:1053,33871:1054,33872:1055,33873:1056,33874:1057,33875:1058,33876:1059,33877:1060,33878:1061,33879:1062,33880:1063,33881:1064,33882:1065,33883:1066,33884:1067,33885:1068,33886:1069,33887:1070,33888:1071,33904:1072,33905:1073,33906:1074,33907:1075,33908:1076,33909:1077,33910:1105,33911:1078,33912:1079,33913:1080,33914:1081,33915:1082,33916:1083,33917:1084,33918:1085,33920:1086,33921:1087,33922:1088,33923:1089,33924:1090,33925:1091,33926:1092,33927:1093,33928:1094,33929:1095,33930:1096,33931:1097,33932:1098,33933:1099,33934:1100,33935:1101,33936:1102,33937:1103,33951:9472,33952:9474,33953:9484,33954:9488,33955:9496,33956:9492,33957:9500,33958:9516,33959:9508,33960:9524,33961:9532,33962:9473,33963:9475,33964:9487,33965:9491,33966:9499,33967:9495,33968:9507,33969:9523,33970:9515,33971:9531,33972:9547,33973:9504,33974:9519,33975:9512,33976:9527,33977:9535,33978:9501,33979:9520,33980:9509,33981:9528,33982:9538,34975:20124,34976:21782,34977:23043,34978:38463,34979:21696,34980:24859,34981:25384,34982:23030,34983:36898,34984:33909,34985:33564,34986:31312,34987:24746,34988:25569,34989:28197,34990:26093,34991:33894,34992:33446,34993:39925,34994:26771,34995:22311,34996:26017,34997:25201,34998:23451,34999:22992,35e3:34427,35001:39156,35002:32098,35003:32190,35004:39822,35005:25110,35006:31903,35007:34999,35008:23433,35009:24245,35010:25353,35011:26263,35012:26696,35013:38343,35014:38797,35015:26447,35016:20197,35017:20234,35018:20301,35019:20381,35020:20553,35021:22258,35022:22839,35023:22996,35024:23041,35025:23561,35026:24799,35027:24847,35028:24944,35029:26131,35030:26885,35031:28858,35032:30031,35033:30064,35034:31227,35035:32173,35036:32239,35037:32963,35038:33806,35039:34915,35040:35586,35041:36949,35042:36986,35043:21307,35044:20117,35045:20133,35046:22495,35047:32946,35048:37057,35049:30959,35050:19968,35051:22769,35052:28322,35053:36920,35054:31282,35055:33576,35056:33419,35057:39983,35058:20801,35059:21360,35060:21693,35061:21729,35062:22240,35063:23035,35064:24341,35065:39154,35066:28139,35067:32996,35068:34093,35136:38498,35137:38512,35138:38560,35139:38907,35140:21515,35141:21491,35142:23431,35143:28879,35144:32701,35145:36802,35146:38632,35147:21359,35148:40284,35149:31418,35150:19985,35151:30867,35152:33276,35153:28198,35154:22040,35155:21764,35156:27421,35157:34074,35158:39995,35159:23013,35160:21417,35161:28006,35162:29916,35163:38287,35164:22082,35165:20113,35166:36939,35167:38642,35168:33615,35169:39180,35170:21473,35171:21942,35172:23344,35173:24433,35174:26144,35175:26355,35176:26628,35177:27704,35178:27891,35179:27945,35180:29787,35181:30408,35182:31310,35183:38964,35184:33521,35185:34907,35186:35424,35187:37613,35188:28082,35189:30123,35190:30410,35191:39365,35192:24742,35193:35585,35194:36234,35195:38322,35196:27022,35197:21421,35198:20870,35200:22290,35201:22576,35202:22852,35203:23476,35204:24310,35205:24616,35206:25513,35207:25588,35208:27839,35209:28436,35210:28814,35211:28948,35212:29017,35213:29141,35214:29503,35215:32257,35216:33398,35217:33489,35218:34199,35219:36960,35220:37467,35221:40219,35222:22633,35223:26044,35224:27738,35225:29989,35226:20985,35227:22830,35228:22885,35229:24448,35230:24540,35231:25276,35232:26106,35233:27178,35234:27431,35235:27572,35236:29579,35237:32705,35238:35158,35239:40236,35240:40206,35241:40644,35242:23713,35243:27798,35244:33659,35245:20740,35246:23627,35247:25014,35248:33222,35249:26742,35250:29281,35251:20057,35252:20474,35253:21368,35254:24681,35255:28201,35256:31311,35257:38899,35258:19979,35259:21270,35260:20206,35261:20309,35262:20285,35263:20385,35264:20339,35265:21152,35266:21487,35267:22025,35268:22799,35269:23233,35270:23478,35271:23521,35272:31185,35273:26247,35274:26524,35275:26550,35276:27468,35277:27827,35278:28779,35279:29634,35280:31117,35281:31166,35282:31292,35283:31623,35284:33457,35285:33499,35286:33540,35287:33655,35288:33775,35289:33747,35290:34662,35291:35506,35292:22057,35293:36008,35294:36838,35295:36942,35296:38686,35297:34442,35298:20420,35299:23784,35300:25105,35301:29273,35302:30011,35303:33253,35304:33469,35305:34558,35306:36032,35307:38597,35308:39187,35309:39381,35310:20171,35311:20250,35312:35299,35313:22238,35314:22602,35315:22730,35316:24315,35317:24555,35318:24618,35319:24724,35320:24674,35321:25040,35322:25106,35323:25296,35324:25913,35392:39745,35393:26214,35394:26800,35395:28023,35396:28784,35397:30028,35398:30342,35399:32117,35400:33445,35401:34809,35402:38283,35403:38542,35404:35997,35405:20977,35406:21182,35407:22806,35408:21683,35409:23475,35410:23830,35411:24936,35412:27010,35413:28079,35414:30861,35415:33995,35416:34903,35417:35442,35418:37799,35419:39608,35420:28012,35421:39336,35422:34521,35423:22435,35424:26623,35425:34510,35426:37390,35427:21123,35428:22151,35429:21508,35430:24275,35431:25313,35432:25785,35433:26684,35434:26680,35435:27579,35436:29554,35437:30906,35438:31339,35439:35226,35440:35282,35441:36203,35442:36611,35443:37101,35444:38307,35445:38548,35446:38761,35447:23398,35448:23731,35449:27005,35450:38989,35451:38990,35452:25499,35453:31520,35454:27179,35456:27263,35457:26806,35458:39949,35459:28511,35460:21106,35461:21917,35462:24688,35463:25324,35464:27963,35465:28167,35466:28369,35467:33883,35468:35088,35469:36676,35470:19988,35471:39993,35472:21494,35473:26907,35474:27194,35475:38788,35476:26666,35477:20828,35478:31427,35479:33970,35480:37340,35481:37772,35482:22107,35483:40232,35484:26658,35485:33541,35486:33841,35487:31909,35488:21e3,35489:33477,35490:29926,35491:20094,35492:20355,35493:20896,35494:23506,35495:21002,35496:21208,35497:21223,35498:24059,35499:21914,35500:22570,35501:23014,35502:23436,35503:23448,35504:23515,35505:24178,35506:24185,35507:24739,35508:24863,35509:24931,35510:25022,35511:25563,35512:25954,35513:26577,35514:26707,35515:26874,35516:27454,35517:27475,35518:27735,35519:28450,35520:28567,35521:28485,35522:29872,35523:29976,35524:30435,35525:30475,35526:31487,35527:31649,35528:31777,35529:32233,35530:32566,35531:32752,35532:32925,35533:33382,35534:33694,35535:35251,35536:35532,35537:36011,35538:36996,35539:37969,35540:38291,35541:38289,35542:38306,35543:38501,35544:38867,35545:39208,35546:33304,35547:20024,35548:21547,35549:23736,35550:24012,35551:29609,35552:30284,35553:30524,35554:23721,35555:32747,35556:36107,35557:38593,35558:38929,35559:38996,35560:39e3,35561:20225,35562:20238,35563:21361,35564:21916,35565:22120,35566:22522,35567:22855,35568:23305,35569:23492,35570:23696,35571:24076,35572:24190,35573:24524,35574:25582,35575:26426,35576:26071,35577:26082,35578:26399,35579:26827,35580:26820,35648:27231,35649:24112,35650:27589,35651:27671,35652:27773,35653:30079,35654:31048,35655:23395,35656:31232,35657:32e3,35658:24509,35659:35215,35660:35352,35661:36020,35662:36215,35663:36556,35664:36637,35665:39138,35666:39438,35667:39740,35668:20096,35669:20605,35670:20736,35671:22931,35672:23452,35673:25135,35674:25216,35675:25836,35676:27450,35677:29344,35678:30097,35679:31047,35680:32681,35681:34811,35682:35516,35683:35696,35684:25516,35685:33738,35686:38816,35687:21513,35688:21507,35689:21931,35690:26708,35691:27224,35692:35440,35693:30759,35694:26485,35695:40653,35696:21364,35697:23458,35698:33050,35699:34384,35700:36870,35701:19992,35702:20037,35703:20167,35704:20241,35705:21450,35706:21560,35707:23470,35708:24339,35709:24613,35710:25937,35712:26429,35713:27714,35714:27762,35715:27875,35716:28792,35717:29699,35718:31350,35719:31406,35720:31496,35721:32026,35722:31998,35723:32102,35724:26087,35725:29275,35726:21435,35727:23621,35728:24040,35729:25298,35730:25312,35731:25369,35732:28192,35733:34394,35734:35377,35735:36317,35736:37624,35737:28417,35738:31142,35739:39770,35740:20136,35741:20139,35742:20140,35743:20379,35744:20384,35745:20689,35746:20807,35747:31478,35748:20849,35749:20982,35750:21332,35751:21281,35752:21375,35753:21483,35754:21932,35755:22659,35756:23777,35757:24375,35758:24394,35759:24623,35760:24656,35761:24685,35762:25375,35763:25945,35764:27211,35765:27841,35766:29378,35767:29421,35768:30703,35769:33016,35770:33029,35771:33288,35772:34126,35773:37111,35774:37857,35775:38911,35776:39255,35777:39514,35778:20208,35779:20957,35780:23597,35781:26241,35782:26989,35783:23616,35784:26354,35785:26997,35786:29577,35787:26704,35788:31873,35789:20677,35790:21220,35791:22343,35792:24062,35793:37670,35794:26020,35795:27427,35796:27453,35797:29748,35798:31105,35799:31165,35800:31563,35801:32202,35802:33465,35803:33740,35804:34943,35805:35167,35806:35641,35807:36817,35808:37329,35809:21535,35810:37504,35811:20061,35812:20534,35813:21477,35814:21306,35815:29399,35816:29590,35817:30697,35818:33510,35819:36527,35820:39366,35821:39368,35822:39378,35823:20855,35824:24858,35825:34398,35826:21936,35827:31354,35828:20598,35829:23507,35830:36935,35831:38533,35832:20018,35833:27355,35834:37351,35835:23633,35836:23624,35904:25496,35905:31391,35906:27795,35907:38772,35908:36705,35909:31402,35910:29066,35911:38536,35912:31874,35913:26647,35914:32368,35915:26705,35916:37740,35917:21234,35918:21531,35919:34219,35920:35347,35921:32676,35922:36557,35923:37089,35924:21350,35925:34952,35926:31041,35927:20418,35928:20670,35929:21009,35930:20804,35931:21843,35932:22317,35933:29674,35934:22411,35935:22865,35936:24418,35937:24452,35938:24693,35939:24950,35940:24935,35941:25001,35942:25522,35943:25658,35944:25964,35945:26223,35946:26690,35947:28179,35948:30054,35949:31293,35950:31995,35951:32076,35952:32153,35953:32331,35954:32619,35955:33550,35956:33610,35957:34509,35958:35336,35959:35427,35960:35686,35961:36605,35962:38938,35963:40335,35964:33464,35965:36814,35966:39912,35968:21127,35969:25119,35970:25731,35971:28608,35972:38553,35973:26689,35974:20625,35975:27424,35976:27770,35977:28500,35978:31348,35979:32080,35980:34880,35981:35363,35982:26376,35983:20214,35984:20537,35985:20518,35986:20581,35987:20860,35988:21048,35989:21091,35990:21927,35991:22287,35992:22533,35993:23244,35994:24314,35995:25010,35996:25080,35997:25331,35998:25458,35999:26908,36e3:27177,36001:29309,36002:29356,36003:29486,36004:30740,36005:30831,36006:32121,36007:30476,36008:32937,36009:35211,36010:35609,36011:36066,36012:36562,36013:36963,36014:37749,36015:38522,36016:38997,36017:39443,36018:40568,36019:20803,36020:21407,36021:21427,36022:24187,36023:24358,36024:28187,36025:28304,36026:29572,36027:29694,36028:32067,36029:33335,36030:35328,36031:35578,36032:38480,36033:20046,36034:20491,36035:21476,36036:21628,36037:22266,36038:22993,36039:23396,36040:24049,36041:24235,36042:24359,36043:25144,36044:25925,36045:26543,36046:28246,36047:29392,36048:31946,36049:34996,36050:32929,36051:32993,36052:33776,36053:34382,36054:35463,36055:36328,36056:37431,36057:38599,36058:39015,36059:40723,36060:20116,36061:20114,36062:20237,36063:21320,36064:21577,36065:21566,36066:23087,36067:24460,36068:24481,36069:24735,36070:26791,36071:27278,36072:29786,36073:30849,36074:35486,36075:35492,36076:35703,36077:37264,36078:20062,36079:39881,36080:20132,36081:20348,36082:20399,36083:20505,36084:20502,36085:20809,36086:20844,36087:21151,36088:21177,36089:21246,36090:21402,36091:21475,36092:21521,36160:21518,36161:21897,36162:22353,36163:22434,36164:22909,36165:23380,36166:23389,36167:23439,36168:24037,36169:24039,36170:24055,36171:24184,36172:24195,36173:24218,36174:24247,36175:24344,36176:24658,36177:24908,36178:25239,36179:25304,36180:25511,36181:25915,36182:26114,36183:26179,36184:26356,36185:26477,36186:26657,36187:26775,36188:27083,36189:27743,36190:27946,36191:28009,36192:28207,36193:28317,36194:30002,36195:30343,36196:30828,36197:31295,36198:31968,36199:32005,36200:32024,36201:32094,36202:32177,36203:32789,36204:32771,36205:32943,36206:32945,36207:33108,36208:33167,36209:33322,36210:33618,36211:34892,36212:34913,36213:35611,36214:36002,36215:36092,36216:37066,36217:37237,36218:37489,36219:30783,36220:37628,36221:38308,36222:38477,36224:38917,36225:39321,36226:39640,36227:40251,36228:21083,36229:21163,36230:21495,36231:21512,36232:22741,36233:25335,36234:28640,36235:35946,36236:36703,36237:40633,36238:20811,36239:21051,36240:21578,36241:22269,36242:31296,36243:37239,36244:40288,36245:40658,36246:29508,36247:28425,36248:33136,36249:29969,36250:24573,36251:24794,36252:39592,36253:29403,36254:36796,36255:27492,36256:38915,36257:20170,36258:22256,36259:22372,36260:22718,36261:23130,36262:24680,36263:25031,36264:26127,36265:26118,36266:26681,36267:26801,36268:28151,36269:30165,36270:32058,36271:33390,36272:39746,36273:20123,36274:20304,36275:21449,36276:21766,36277:23919,36278:24038,36279:24046,36280:26619,36281:27801,36282:29811,36283:30722,36284:35408,36285:37782,36286:35039,36287:22352,36288:24231,36289:25387,36290:20661,36291:20652,36292:20877,36293:26368,36294:21705,36295:22622,36296:22971,36297:23472,36298:24425,36299:25165,36300:25505,36301:26685,36302:27507,36303:28168,36304:28797,36305:37319,36306:29312,36307:30741,36308:30758,36309:31085,36310:25998,36311:32048,36312:33756,36313:35009,36314:36617,36315:38555,36316:21092,36317:22312,36318:26448,36319:32618,36320:36001,36321:20916,36322:22338,36323:38442,36324:22586,36325:27018,36326:32948,36327:21682,36328:23822,36329:22524,36330:30869,36331:40442,36332:20316,36333:21066,36334:21643,36335:25662,36336:26152,36337:26388,36338:26613,36339:31364,36340:31574,36341:32034,36342:37679,36343:26716,36344:39853,36345:31545,36346:21273,36347:20874,36348:21047,36416:23519,36417:25334,36418:25774,36419:25830,36420:26413,36421:27578,36422:34217,36423:38609,36424:30352,36425:39894,36426:25420,36427:37638,36428:39851,36429:30399,36430:26194,36431:19977,36432:20632,36433:21442,36434:23665,36435:24808,36436:25746,36437:25955,36438:26719,36439:29158,36440:29642,36441:29987,36442:31639,36443:32386,36444:34453,36445:35715,36446:36059,36447:37240,36448:39184,36449:26028,36450:26283,36451:27531,36452:20181,36453:20180,36454:20282,36455:20351,36456:21050,36457:21496,36458:21490,36459:21987,36460:22235,36461:22763,36462:22987,36463:22985,36464:23039,36465:23376,36466:23629,36467:24066,36468:24107,36469:24535,36470:24605,36471:25351,36472:25903,36473:23388,36474:26031,36475:26045,36476:26088,36477:26525,36478:27490,36480:27515,36481:27663,36482:29509,36483:31049,36484:31169,36485:31992,36486:32025,36487:32043,36488:32930,36489:33026,36490:33267,36491:35222,36492:35422,36493:35433,36494:35430,36495:35468,36496:35566,36497:36039,36498:36060,36499:38604,36500:39164,36501:27503,36502:20107,36503:20284,36504:20365,36505:20816,36506:23383,36507:23546,36508:24904,36509:25345,36510:26178,36511:27425,36512:28363,36513:27835,36514:29246,36515:29885,36516:30164,36517:30913,36518:31034,36519:32780,36520:32819,36521:33258,36522:33940,36523:36766,36524:27728,36525:40575,36526:24335,36527:35672,36528:40235,36529:31482,36530:36600,36531:23437,36532:38635,36533:19971,36534:21489,36535:22519,36536:22833,36537:23241,36538:23460,36539:24713,36540:28287,36541:28422,36542:30142,36543:36074,36544:23455,36545:34048,36546:31712,36547:20594,36548:26612,36549:33437,36550:23649,36551:34122,36552:32286,36553:33294,36554:20889,36555:23556,36556:25448,36557:36198,36558:26012,36559:29038,36560:31038,36561:32023,36562:32773,36563:35613,36564:36554,36565:36974,36566:34503,36567:37034,36568:20511,36569:21242,36570:23610,36571:26451,36572:28796,36573:29237,36574:37196,36575:37320,36576:37675,36577:33509,36578:23490,36579:24369,36580:24825,36581:20027,36582:21462,36583:23432,36584:25163,36585:26417,36586:27530,36587:29417,36588:29664,36589:31278,36590:33131,36591:36259,36592:37202,36593:39318,36594:20754,36595:21463,36596:21610,36597:23551,36598:25480,36599:27193,36600:32172,36601:38656,36602:22234,36603:21454,36604:21608,36672:23447,36673:23601,36674:24030,36675:20462,36676:24833,36677:25342,36678:27954,36679:31168,36680:31179,36681:32066,36682:32333,36683:32722,36684:33261,36685:33311,36686:33936,36687:34886,36688:35186,36689:35728,36690:36468,36691:36655,36692:36913,36693:37195,36694:37228,36695:38598,36696:37276,36697:20160,36698:20303,36699:20805,36700:21313,36701:24467,36702:25102,36703:26580,36704:27713,36705:28171,36706:29539,36707:32294,36708:37325,36709:37507,36710:21460,36711:22809,36712:23487,36713:28113,36714:31069,36715:32302,36716:31899,36717:22654,36718:29087,36719:20986,36720:34899,36721:36848,36722:20426,36723:23803,36724:26149,36725:30636,36726:31459,36727:33308,36728:39423,36729:20934,36730:24490,36731:26092,36732:26991,36733:27529,36734:28147,36736:28310,36737:28516,36738:30462,36739:32020,36740:24033,36741:36981,36742:37255,36743:38918,36744:20966,36745:21021,36746:25152,36747:26257,36748:26329,36749:28186,36750:24246,36751:32210,36752:32626,36753:26360,36754:34223,36755:34295,36756:35576,36757:21161,36758:21465,36759:22899,36760:24207,36761:24464,36762:24661,36763:37604,36764:38500,36765:20663,36766:20767,36767:21213,36768:21280,36769:21319,36770:21484,36771:21736,36772:21830,36773:21809,36774:22039,36775:22888,36776:22974,36777:23100,36778:23477,36779:23558,36780:23567,36781:23569,36782:23578,36783:24196,36784:24202,36785:24288,36786:24432,36787:25215,36788:25220,36789:25307,36790:25484,36791:25463,36792:26119,36793:26124,36794:26157,36795:26230,36796:26494,36797:26786,36798:27167,36799:27189,36800:27836,36801:28040,36802:28169,36803:28248,36804:28988,36805:28966,36806:29031,36807:30151,36808:30465,36809:30813,36810:30977,36811:31077,36812:31216,36813:31456,36814:31505,36815:31911,36816:32057,36817:32918,36818:33750,36819:33931,36820:34121,36821:34909,36822:35059,36823:35359,36824:35388,36825:35412,36826:35443,36827:35937,36828:36062,36829:37284,36830:37478,36831:37758,36832:37912,36833:38556,36834:38808,36835:19978,36836:19976,36837:19998,36838:20055,36839:20887,36840:21104,36841:22478,36842:22580,36843:22732,36844:23330,36845:24120,36846:24773,36847:25854,36848:26465,36849:26454,36850:27972,36851:29366,36852:30067,36853:31331,36854:33976,36855:35698,36856:37304,36857:37664,36858:22065,36859:22516,36860:39166,36928:25325,36929:26893,36930:27542,36931:29165,36932:32340,36933:32887,36934:33394,36935:35302,36936:39135,36937:34645,36938:36785,36939:23611,36940:20280,36941:20449,36942:20405,36943:21767,36944:23072,36945:23517,36946:23529,36947:24515,36948:24910,36949:25391,36950:26032,36951:26187,36952:26862,36953:27035,36954:28024,36955:28145,36956:30003,36957:30137,36958:30495,36959:31070,36960:31206,36961:32051,36962:33251,36963:33455,36964:34218,36965:35242,36966:35386,36967:36523,36968:36763,36969:36914,36970:37341,36971:38663,36972:20154,36973:20161,36974:20995,36975:22645,36976:22764,36977:23563,36978:29978,36979:23613,36980:33102,36981:35338,36982:36805,36983:38499,36984:38765,36985:31525,36986:35535,36987:38920,36988:37218,36989:22259,36990:21416,36992:36887,36993:21561,36994:22402,36995:24101,36996:25512,36997:27700,36998:28810,36999:30561,37e3:31883,37001:32736,37002:34928,37003:36930,37004:37204,37005:37648,37006:37656,37007:38543,37008:29790,37009:39620,37010:23815,37011:23913,37012:25968,37013:26530,37014:36264,37015:38619,37016:25454,37017:26441,37018:26905,37019:33733,37020:38935,37021:38592,37022:35070,37023:28548,37024:25722,37025:23544,37026:19990,37027:28716,37028:30045,37029:26159,37030:20932,37031:21046,37032:21218,37033:22995,37034:24449,37035:24615,37036:25104,37037:25919,37038:25972,37039:26143,37040:26228,37041:26866,37042:26646,37043:27491,37044:28165,37045:29298,37046:29983,37047:30427,37048:31934,37049:32854,37050:22768,37051:35069,37052:35199,37053:35488,37054:35475,37055:35531,37056:36893,37057:37266,37058:38738,37059:38745,37060:25993,37061:31246,37062:33030,37063:38587,37064:24109,37065:24796,37066:25114,37067:26021,37068:26132,37069:26512,37070:30707,37071:31309,37072:31821,37073:32318,37074:33034,37075:36012,37076:36196,37077:36321,37078:36447,37079:30889,37080:20999,37081:25305,37082:25509,37083:25666,37084:25240,37085:35373,37086:31363,37087:31680,37088:35500,37089:38634,37090:32118,37091:33292,37092:34633,37093:20185,37094:20808,37095:21315,37096:21344,37097:23459,37098:23554,37099:23574,37100:24029,37101:25126,37102:25159,37103:25776,37104:26643,37105:26676,37106:27849,37107:27973,37108:27927,37109:26579,37110:28508,37111:29006,37112:29053,37113:26059,37114:31359,37115:31661,37116:32218,37184:32330,37185:32680,37186:33146,37187:33307,37188:33337,37189:34214,37190:35438,37191:36046,37192:36341,37193:36984,37194:36983,37195:37549,37196:37521,37197:38275,37198:39854,37199:21069,37200:21892,37201:28472,37202:28982,37203:20840,37204:31109,37205:32341,37206:33203,37207:31950,37208:22092,37209:22609,37210:23720,37211:25514,37212:26366,37213:26365,37214:26970,37215:29401,37216:30095,37217:30094,37218:30990,37219:31062,37220:31199,37221:31895,37222:32032,37223:32068,37224:34311,37225:35380,37226:38459,37227:36961,37228:40736,37229:20711,37230:21109,37231:21452,37232:21474,37233:20489,37234:21930,37235:22766,37236:22863,37237:29245,37238:23435,37239:23652,37240:21277,37241:24803,37242:24819,37243:25436,37244:25475,37245:25407,37246:25531,37248:25805,37249:26089,37250:26361,37251:24035,37252:27085,37253:27133,37254:28437,37255:29157,37256:20105,37257:30185,37258:30456,37259:31379,37260:31967,37261:32207,37262:32156,37263:32865,37264:33609,37265:33624,37266:33900,37267:33980,37268:34299,37269:35013,37270:36208,37271:36865,37272:36973,37273:37783,37274:38684,37275:39442,37276:20687,37277:22679,37278:24974,37279:33235,37280:34101,37281:36104,37282:36896,37283:20419,37284:20596,37285:21063,37286:21363,37287:24687,37288:25417,37289:26463,37290:28204,37291:36275,37292:36895,37293:20439,37294:23646,37295:36042,37296:26063,37297:32154,37298:21330,37299:34966,37300:20854,37301:25539,37302:23384,37303:23403,37304:23562,37305:25613,37306:26449,37307:36956,37308:20182,37309:22810,37310:22826,37311:27760,37312:35409,37313:21822,37314:22549,37315:22949,37316:24816,37317:25171,37318:26561,37319:33333,37320:26965,37321:38464,37322:39364,37323:39464,37324:20307,37325:22534,37326:23550,37327:32784,37328:23729,37329:24111,37330:24453,37331:24608,37332:24907,37333:25140,37334:26367,37335:27888,37336:28382,37337:32974,37338:33151,37339:33492,37340:34955,37341:36024,37342:36864,37343:36910,37344:38538,37345:40667,37346:39899,37347:20195,37348:21488,37349:22823,37350:31532,37351:37261,37352:38988,37353:40441,37354:28381,37355:28711,37356:21331,37357:21828,37358:23429,37359:25176,37360:25246,37361:25299,37362:27810,37363:28655,37364:29730,37365:35351,37366:37944,37367:28609,37368:35582,37369:33592,37370:20967,37371:34552,37372:21482,37440:21481,37441:20294,37442:36948,37443:36784,37444:22890,37445:33073,37446:24061,37447:31466,37448:36799,37449:26842,37450:35895,37451:29432,37452:40008,37453:27197,37454:35504,37455:20025,37456:21336,37457:22022,37458:22374,37459:25285,37460:25506,37461:26086,37462:27470,37463:28129,37464:28251,37465:28845,37466:30701,37467:31471,37468:31658,37469:32187,37470:32829,37471:32966,37472:34507,37473:35477,37474:37723,37475:22243,37476:22727,37477:24382,37478:26029,37479:26262,37480:27264,37481:27573,37482:30007,37483:35527,37484:20516,37485:30693,37486:22320,37487:24347,37488:24677,37489:26234,37490:27744,37491:30196,37492:31258,37493:32622,37494:33268,37495:34584,37496:36933,37497:39347,37498:31689,37499:30044,37500:31481,37501:31569,37502:33988,37504:36880,37505:31209,37506:31378,37507:33590,37508:23265,37509:30528,37510:20013,37511:20210,37512:23449,37513:24544,37514:25277,37515:26172,37516:26609,37517:27880,37518:34411,37519:34935,37520:35387,37521:37198,37522:37619,37523:39376,37524:27159,37525:28710,37526:29482,37527:33511,37528:33879,37529:36015,37530:19969,37531:20806,37532:20939,37533:21899,37534:23541,37535:24086,37536:24115,37537:24193,37538:24340,37539:24373,37540:24427,37541:24500,37542:25074,37543:25361,37544:26274,37545:26397,37546:28526,37547:29266,37548:30010,37549:30522,37550:32884,37551:33081,37552:33144,37553:34678,37554:35519,37555:35548,37556:36229,37557:36339,37558:37530,37559:38263,37560:38914,37561:40165,37562:21189,37563:25431,37564:30452,37565:26389,37566:27784,37567:29645,37568:36035,37569:37806,37570:38515,37571:27941,37572:22684,37573:26894,37574:27084,37575:36861,37576:37786,37577:30171,37578:36890,37579:22618,37580:26626,37581:25524,37582:27131,37583:20291,37584:28460,37585:26584,37586:36795,37587:34086,37588:32180,37589:37716,37590:26943,37591:28528,37592:22378,37593:22775,37594:23340,37595:32044,37596:29226,37597:21514,37598:37347,37599:40372,37600:20141,37601:20302,37602:20572,37603:20597,37604:21059,37605:35998,37606:21576,37607:22564,37608:23450,37609:24093,37610:24213,37611:24237,37612:24311,37613:24351,37614:24716,37615:25269,37616:25402,37617:25552,37618:26799,37619:27712,37620:30855,37621:31118,37622:31243,37623:32224,37624:33351,37625:35330,37626:35558,37627:36420,37628:36883,37696:37048,37697:37165,37698:37336,37699:40718,37700:27877,37701:25688,37702:25826,37703:25973,37704:28404,37705:30340,37706:31515,37707:36969,37708:37841,37709:28346,37710:21746,37711:24505,37712:25764,37713:36685,37714:36845,37715:37444,37716:20856,37717:22635,37718:22825,37719:23637,37720:24215,37721:28155,37722:32399,37723:29980,37724:36028,37725:36578,37726:39003,37727:28857,37728:20253,37729:27583,37730:28593,37731:3e4,37732:38651,37733:20814,37734:21520,37735:22581,37736:22615,37737:22956,37738:23648,37739:24466,37740:26007,37741:26460,37742:28193,37743:30331,37744:33759,37745:36077,37746:36884,37747:37117,37748:37709,37749:30757,37750:30778,37751:21162,37752:24230,37753:22303,37754:22900,37755:24594,37756:20498,37757:20826,37758:20908,37760:20941,37761:20992,37762:21776,37763:22612,37764:22616,37765:22871,37766:23445,37767:23798,37768:23947,37769:24764,37770:25237,37771:25645,37772:26481,37773:26691,37774:26812,37775:26847,37776:30423,37777:28120,37778:28271,37779:28059,37780:28783,37781:29128,37782:24403,37783:30168,37784:31095,37785:31561,37786:31572,37787:31570,37788:31958,37789:32113,37790:21040,37791:33891,37792:34153,37793:34276,37794:35342,37795:35588,37796:35910,37797:36367,37798:36867,37799:36879,37800:37913,37801:38518,37802:38957,37803:39472,37804:38360,37805:20685,37806:21205,37807:21516,37808:22530,37809:23566,37810:24999,37811:25758,37812:27934,37813:30643,37814:31461,37815:33012,37816:33796,37817:36947,37818:37509,37819:23776,37820:40199,37821:21311,37822:24471,37823:24499,37824:28060,37825:29305,37826:30563,37827:31167,37828:31716,37829:27602,37830:29420,37831:35501,37832:26627,37833:27233,37834:20984,37835:31361,37836:26932,37837:23626,37838:40182,37839:33515,37840:23493,37841:37193,37842:28702,37843:22136,37844:23663,37845:24775,37846:25958,37847:27788,37848:35930,37849:36929,37850:38931,37851:21585,37852:26311,37853:37389,37854:22856,37855:37027,37856:20869,37857:20045,37858:20970,37859:34201,37860:35598,37861:28760,37862:25466,37863:37707,37864:26978,37865:39348,37866:32260,37867:30071,37868:21335,37869:26976,37870:36575,37871:38627,37872:27741,37873:20108,37874:23612,37875:24336,37876:36841,37877:21250,37878:36049,37879:32905,37880:34425,37881:24319,37882:26085,37883:20083,37884:20837,37952:22914,37953:23615,37954:38894,37955:20219,37956:22922,37957:24525,37958:35469,37959:28641,37960:31152,37961:31074,37962:23527,37963:33905,37964:29483,37965:29105,37966:24180,37967:24565,37968:25467,37969:25754,37970:29123,37971:31896,37972:20035,37973:24316,37974:20043,37975:22492,37976:22178,37977:24745,37978:28611,37979:32013,37980:33021,37981:33075,37982:33215,37983:36786,37984:35223,37985:34468,37986:24052,37987:25226,37988:25773,37989:35207,37990:26487,37991:27874,37992:27966,37993:29750,37994:30772,37995:23110,37996:32629,37997:33453,37998:39340,37999:20467,38e3:24259,38001:25309,38002:25490,38003:25943,38004:26479,38005:30403,38006:29260,38007:32972,38008:32954,38009:36649,38010:37197,38011:20493,38012:22521,38013:23186,38014:26757,38016:26995,38017:29028,38018:29437,38019:36023,38020:22770,38021:36064,38022:38506,38023:36889,38024:34687,38025:31204,38026:30695,38027:33833,38028:20271,38029:21093,38030:21338,38031:25293,38032:26575,38033:27850,38034:30333,38035:31636,38036:31893,38037:33334,38038:34180,38039:36843,38040:26333,38041:28448,38042:29190,38043:32283,38044:33707,38045:39361,38046:40614,38047:20989,38048:31665,38049:30834,38050:31672,38051:32903,38052:31560,38053:27368,38054:24161,38055:32908,38056:30033,38057:30048,38058:20843,38059:37474,38060:28300,38061:30330,38062:37271,38063:39658,38064:20240,38065:32624,38066:25244,38067:31567,38068:38309,38069:40169,38070:22138,38071:22617,38072:34532,38073:38588,38074:20276,38075:21028,38076:21322,38077:21453,38078:21467,38079:24070,38080:25644,38081:26001,38082:26495,38083:27710,38084:27726,38085:29256,38086:29359,38087:29677,38088:30036,38089:32321,38090:33324,38091:34281,38092:36009,38093:31684,38094:37318,38095:29033,38096:38930,38097:39151,38098:25405,38099:26217,38100:30058,38101:30436,38102:30928,38103:34115,38104:34542,38105:21290,38106:21329,38107:21542,38108:22915,38109:24199,38110:24444,38111:24754,38112:25161,38113:25209,38114:25259,38115:26e3,38116:27604,38117:27852,38118:30130,38119:30382,38120:30865,38121:31192,38122:32203,38123:32631,38124:32933,38125:34987,38126:35513,38127:36027,38128:36991,38129:38750,38130:39131,38131:27147,38132:31800,38133:20633,38134:23614,38135:24494,38136:26503,38137:27608,38138:29749,38139:30473,38140:32654,38208:40763,38209:26570,38210:31255,38211:21305,38212:30091,38213:39661,38214:24422,38215:33181,38216:33777,38217:32920,38218:24380,38219:24517,38220:30050,38221:31558,38222:36924,38223:26727,38224:23019,38225:23195,38226:32016,38227:30334,38228:35628,38229:20469,38230:24426,38231:27161,38232:27703,38233:28418,38234:29922,38235:31080,38236:34920,38237:35413,38238:35961,38239:24287,38240:25551,38241:30149,38242:31186,38243:33495,38244:37672,38245:37618,38246:33948,38247:34541,38248:39981,38249:21697,38250:24428,38251:25996,38252:27996,38253:28693,38254:36007,38255:36051,38256:38971,38257:25935,38258:29942,38259:19981,38260:20184,38261:22496,38262:22827,38263:23142,38264:23500,38265:20904,38266:24067,38267:24220,38268:24598,38269:25206,38270:25975,38272:26023,38273:26222,38274:28014,38275:29238,38276:31526,38277:33104,38278:33178,38279:33433,38280:35676,38281:36e3,38282:36070,38283:36212,38284:38428,38285:38468,38286:20398,38287:25771,38288:27494,38289:33310,38290:33889,38291:34154,38292:37096,38293:23553,38294:26963,38295:39080,38296:33914,38297:34135,38298:20239,38299:21103,38300:24489,38301:24133,38302:26381,38303:31119,38304:33145,38305:35079,38306:35206,38307:28149,38308:24343,38309:25173,38310:27832,38311:20175,38312:29289,38313:39826,38314:20998,38315:21563,38316:22132,38317:22707,38318:24996,38319:25198,38320:28954,38321:22894,38322:31881,38323:31966,38324:32027,38325:38640,38326:25991,38327:32862,38328:19993,38329:20341,38330:20853,38331:22592,38332:24163,38333:24179,38334:24330,38335:26564,38336:20006,38337:34109,38338:38281,38339:38491,38340:31859,38341:38913,38342:20731,38343:22721,38344:30294,38345:30887,38346:21029,38347:30629,38348:34065,38349:31622,38350:20559,38351:22793,38352:29255,38353:31687,38354:32232,38355:36794,38356:36820,38357:36941,38358:20415,38359:21193,38360:23081,38361:24321,38362:38829,38363:20445,38364:33303,38365:37610,38366:22275,38367:25429,38368:27497,38369:29995,38370:35036,38371:36628,38372:31298,38373:21215,38374:22675,38375:24917,38376:25098,38377:26286,38378:27597,38379:31807,38380:33769,38381:20515,38382:20472,38383:21253,38384:21574,38385:22577,38386:22857,38387:23453,38388:23792,38389:23791,38390:23849,38391:24214,38392:25265,38393:25447,38394:25918,38395:26041,38396:26379,38464:27861,38465:27873,38466:28921,38467:30770,38468:32299,38469:32990,38470:33459,38471:33804,38472:34028,38473:34562,38474:35090,38475:35370,38476:35914,38477:37030,38478:37586,38479:39165,38480:40179,38481:40300,38482:20047,38483:20129,38484:20621,38485:21078,38486:22346,38487:22952,38488:24125,38489:24536,38490:24537,38491:25151,38492:26292,38493:26395,38494:26576,38495:26834,38496:20882,38497:32033,38498:32938,38499:33192,38500:35584,38501:35980,38502:36031,38503:37502,38504:38450,38505:21536,38506:38956,38507:21271,38508:20693,38509:21340,38510:22696,38511:25778,38512:26420,38513:29287,38514:30566,38515:31302,38516:37350,38517:21187,38518:27809,38519:27526,38520:22528,38521:24140,38522:22868,38523:26412,38524:32763,38525:20961,38526:30406,38528:25705,38529:30952,38530:39764,38531:40635,38532:22475,38533:22969,38534:26151,38535:26522,38536:27598,38537:21737,38538:27097,38539:24149,38540:33180,38541:26517,38542:39850,38543:26622,38544:40018,38545:26717,38546:20134,38547:20451,38548:21448,38549:25273,38550:26411,38551:27819,38552:36804,38553:20397,38554:32365,38555:40639,38556:19975,38557:24930,38558:28288,38559:28459,38560:34067,38561:21619,38562:26410,38563:39749,38564:24051,38565:31637,38566:23724,38567:23494,38568:34588,38569:28234,38570:34001,38571:31252,38572:33032,38573:22937,38574:31885,38575:27665,38576:30496,38577:21209,38578:22818,38579:28961,38580:29279,38581:30683,38582:38695,38583:40289,38584:26891,38585:23167,38586:23064,38587:20901,38588:21517,38589:21629,38590:26126,38591:30431,38592:36855,38593:37528,38594:40180,38595:23018,38596:29277,38597:28357,38598:20813,38599:26825,38600:32191,38601:32236,38602:38754,38603:40634,38604:25720,38605:27169,38606:33538,38607:22916,38608:23391,38609:27611,38610:29467,38611:30450,38612:32178,38613:32791,38614:33945,38615:20786,38616:26408,38617:40665,38618:30446,38619:26466,38620:21247,38621:39173,38622:23588,38623:25147,38624:31870,38625:36016,38626:21839,38627:24758,38628:32011,38629:38272,38630:21249,38631:20063,38632:20918,38633:22812,38634:29242,38635:32822,38636:37326,38637:24357,38638:30690,38639:21380,38640:24441,38641:32004,38642:34220,38643:35379,38644:36493,38645:38742,38646:26611,38647:34222,38648:37971,38649:24841,38650:24840,38651:27833,38652:30290,38720:35565,38721:36664,38722:21807,38723:20305,38724:20778,38725:21191,38726:21451,38727:23461,38728:24189,38729:24736,38730:24962,38731:25558,38732:26377,38733:26586,38734:28263,38735:28044,38736:29494,38737:29495,38738:30001,38739:31056,38740:35029,38741:35480,38742:36938,38743:37009,38744:37109,38745:38596,38746:34701,38747:22805,38748:20104,38749:20313,38750:19982,38751:35465,38752:36671,38753:38928,38754:20653,38755:24188,38756:22934,38757:23481,38758:24248,38759:25562,38760:25594,38761:25793,38762:26332,38763:26954,38764:27096,38765:27915,38766:28342,38767:29076,38768:29992,38769:31407,38770:32650,38771:32768,38772:33865,38773:33993,38774:35201,38775:35617,38776:36362,38777:36965,38778:38525,38779:39178,38780:24958,38781:25233,38782:27442,38784:27779,38785:28020,38786:32716,38787:32764,38788:28096,38789:32645,38790:34746,38791:35064,38792:26469,38793:33713,38794:38972,38795:38647,38796:27931,38797:32097,38798:33853,38799:37226,38800:20081,38801:21365,38802:23888,38803:27396,38804:28651,38805:34253,38806:34349,38807:35239,38808:21033,38809:21519,38810:23653,38811:26446,38812:26792,38813:29702,38814:29827,38815:30178,38816:35023,38817:35041,38818:37324,38819:38626,38820:38520,38821:24459,38822:29575,38823:31435,38824:33870,38825:25504,38826:30053,38827:21129,38828:27969,38829:28316,38830:29705,38831:30041,38832:30827,38833:31890,38834:38534,38835:31452,38836:40845,38837:20406,38838:24942,38839:26053,38840:34396,38841:20102,38842:20142,38843:20698,38844:20001,38845:20940,38846:23534,38847:26009,38848:26753,38849:28092,38850:29471,38851:30274,38852:30637,38853:31260,38854:31975,38855:33391,38856:35538,38857:36988,38858:37327,38859:38517,38860:38936,38861:21147,38862:32209,38863:20523,38864:21400,38865:26519,38866:28107,38867:29136,38868:29747,38869:33256,38870:36650,38871:38563,38872:40023,38873:40607,38874:29792,38875:22593,38876:28057,38877:32047,38878:39006,38879:20196,38880:20278,38881:20363,38882:20919,38883:21169,38884:23994,38885:24604,38886:29618,38887:31036,38888:33491,38889:37428,38890:38583,38891:38646,38892:38666,38893:40599,38894:40802,38895:26278,38896:27508,38897:21015,38898:21155,38899:28872,38900:35010,38901:24265,38902:24651,38903:24976,38904:28451,38905:29001,38906:31806,38907:32244,38908:32879,38976:34030,38977:36899,38978:37676,38979:21570,38980:39791,38981:27347,38982:28809,38983:36034,38984:36335,38985:38706,38986:21172,38987:23105,38988:24266,38989:24324,38990:26391,38991:27004,38992:27028,38993:28010,38994:28431,38995:29282,38996:29436,38997:31725,38998:32769,38999:32894,39e3:34635,39001:37070,39002:20845,39003:40595,39004:31108,39005:32907,39006:37682,39007:35542,39008:20525,39009:21644,39010:35441,39011:27498,39012:36036,39013:33031,39014:24785,39015:26528,39016:40434,39017:20121,39018:20120,39019:39952,39020:35435,39021:34241,39022:34152,39023:26880,39024:28286,39025:30871,39026:33109,39071:24332,39072:19984,39073:19989,39074:20010,39075:20017,39076:20022,39077:20028,39078:20031,39079:20034,39080:20054,39081:20056,39082:20098,39083:20101,39084:35947,39085:20106,39086:33298,39087:24333,39088:20110,39089:20126,39090:20127,39091:20128,39092:20130,39093:20144,39094:20147,39095:20150,39096:20174,39097:20173,39098:20164,39099:20166,39100:20162,39101:20183,39102:20190,39103:20205,39104:20191,39105:20215,39106:20233,39107:20314,39108:20272,39109:20315,39110:20317,39111:20311,39112:20295,39113:20342,39114:20360,39115:20367,39116:20376,39117:20347,39118:20329,39119:20336,39120:20369,39121:20335,39122:20358,39123:20374,39124:20760,39125:20436,39126:20447,39127:20430,39128:20440,39129:20443,39130:20433,39131:20442,39132:20432,39133:20452,39134:20453,39135:20506,39136:20520,39137:20500,39138:20522,39139:20517,39140:20485,39141:20252,39142:20470,39143:20513,39144:20521,39145:20524,39146:20478,39147:20463,39148:20497,39149:20486,39150:20547,39151:20551,39152:26371,39153:20565,39154:20560,39155:20552,39156:20570,39157:20566,39158:20588,39159:20600,39160:20608,39161:20634,39162:20613,39163:20660,39164:20658,39232:20681,39233:20682,39234:20659,39235:20674,39236:20694,39237:20702,39238:20709,39239:20717,39240:20707,39241:20718,39242:20729,39243:20725,39244:20745,39245:20737,39246:20738,39247:20758,39248:20757,39249:20756,39250:20762,39251:20769,39252:20794,39253:20791,39254:20796,39255:20795,39256:20799,39257:20800,39258:20818,39259:20812,39260:20820,39261:20834,39262:31480,39263:20841,39264:20842,39265:20846,39266:20864,39267:20866,39268:22232,39269:20876,39270:20873,39271:20879,39272:20881,39273:20883,39274:20885,39275:20886,39276:20900,39277:20902,39278:20898,39279:20905,39280:20906,39281:20907,39282:20915,39283:20913,39284:20914,39285:20912,39286:20917,39287:20925,39288:20933,39289:20937,39290:20955,39291:20960,39292:34389,39293:20969,39294:20973,39296:20976,39297:20981,39298:20990,39299:20996,39300:21003,39301:21012,39302:21006,39303:21031,39304:21034,39305:21038,39306:21043,39307:21049,39308:21071,39309:21060,39310:21067,39311:21068,39312:21086,39313:21076,39314:21098,39315:21108,39316:21097,39317:21107,39318:21119,39319:21117,39320:21133,39321:21140,39322:21138,39323:21105,39324:21128,39325:21137,39326:36776,39327:36775,39328:21164,39329:21165,39330:21180,39331:21173,39332:21185,39333:21197,39334:21207,39335:21214,39336:21219,39337:21222,39338:39149,39339:21216,39340:21235,39341:21237,39342:21240,39343:21241,39344:21254,39345:21256,39346:30008,39347:21261,39348:21264,39349:21263,39350:21269,39351:21274,39352:21283,39353:21295,39354:21297,39355:21299,39356:21304,39357:21312,39358:21318,39359:21317,39360:19991,39361:21321,39362:21325,39363:20950,39364:21342,39365:21353,39366:21358,39367:22808,39368:21371,39369:21367,39370:21378,39371:21398,39372:21408,39373:21414,39374:21413,39375:21422,39376:21424,39377:21430,39378:21443,39379:31762,39380:38617,39381:21471,39382:26364,39383:29166,39384:21486,39385:21480,39386:21485,39387:21498,39388:21505,39389:21565,39390:21568,39391:21548,39392:21549,39393:21564,39394:21550,39395:21558,39396:21545,39397:21533,39398:21582,39399:21647,39400:21621,39401:21646,39402:21599,39403:21617,39404:21623,39405:21616,39406:21650,39407:21627,39408:21632,39409:21622,39410:21636,39411:21648,39412:21638,39413:21703,39414:21666,39415:21688,39416:21669,39417:21676,39418:21700,39419:21704,39420:21672,39488:21675,39489:21698,39490:21668,39491:21694,39492:21692,39493:21720,39494:21733,39495:21734,39496:21775,39497:21780,39498:21757,39499:21742,39500:21741,39501:21754,39502:21730,39503:21817,39504:21824,39505:21859,39506:21836,39507:21806,39508:21852,39509:21829,39510:21846,39511:21847,39512:21816,39513:21811,39514:21853,39515:21913,39516:21888,39517:21679,39518:21898,39519:21919,39520:21883,39521:21886,39522:21912,39523:21918,39524:21934,39525:21884,39526:21891,39527:21929,39528:21895,39529:21928,39530:21978,39531:21957,39532:21983,39533:21956,39534:21980,39535:21988,39536:21972,39537:22036,39538:22007,39539:22038,39540:22014,39541:22013,39542:22043,39543:22009,39544:22094,39545:22096,39546:29151,39547:22068,39548:22070,39549:22066,39550:22072,39552:22123,39553:22116,39554:22063,39555:22124,39556:22122,39557:22150,39558:22144,39559:22154,39560:22176,39561:22164,39562:22159,39563:22181,39564:22190,39565:22198,39566:22196,39567:22210,39568:22204,39569:22209,39570:22211,39571:22208,39572:22216,39573:22222,39574:22225,39575:22227,39576:22231,39577:22254,39578:22265,39579:22272,39580:22271,39581:22276,39582:22281,39583:22280,39584:22283,39585:22285,39586:22291,39587:22296,39588:22294,39589:21959,39590:22300,39591:22310,39592:22327,39593:22328,39594:22350,39595:22331,39596:22336,39597:22351,39598:22377,39599:22464,39600:22408,39601:22369,39602:22399,39603:22409,39604:22419,39605:22432,39606:22451,39607:22436,39608:22442,39609:22448,39610:22467,39611:22470,39612:22484,39613:22482,39614:22483,39615:22538,39616:22486,39617:22499,39618:22539,39619:22553,39620:22557,39621:22642,39622:22561,39623:22626,39624:22603,39625:22640,39626:27584,39627:22610,39628:22589,39629:22649,39630:22661,39631:22713,39632:22687,39633:22699,39634:22714,39635:22750,39636:22715,39637:22712,39638:22702,39639:22725,39640:22739,39641:22737,39642:22743,39643:22745,39644:22744,39645:22757,39646:22748,39647:22756,39648:22751,39649:22767,39650:22778,39651:22777,39652:22779,39653:22780,39654:22781,39655:22786,39656:22794,39657:22800,39658:22811,39659:26790,39660:22821,39661:22828,39662:22829,39663:22834,39664:22840,39665:22846,39666:31442,39667:22869,39668:22864,39669:22862,39670:22874,39671:22872,39672:22882,39673:22880,39674:22887,39675:22892,39676:22889,39744:22904,39745:22913,39746:22941,39747:20318,39748:20395,39749:22947,39750:22962,39751:22982,39752:23016,39753:23004,39754:22925,39755:23001,39756:23002,39757:23077,39758:23071,39759:23057,39760:23068,39761:23049,39762:23066,39763:23104,39764:23148,39765:23113,39766:23093,39767:23094,39768:23138,39769:23146,39770:23194,39771:23228,39772:23230,39773:23243,39774:23234,39775:23229,39776:23267,39777:23255,39778:23270,39779:23273,39780:23254,39781:23290,39782:23291,39783:23308,39784:23307,39785:23318,39786:23346,39787:23248,39788:23338,39789:23350,39790:23358,39791:23363,39792:23365,39793:23360,39794:23377,39795:23381,39796:23386,39797:23387,39798:23397,39799:23401,39800:23408,39801:23411,39802:23413,39803:23416,39804:25992,39805:23418,39806:23424,39808:23427,39809:23462,39810:23480,39811:23491,39812:23495,39813:23497,39814:23508,39815:23504,39816:23524,39817:23526,39818:23522,39819:23518,39820:23525,39821:23531,39822:23536,39823:23542,39824:23539,39825:23557,39826:23559,39827:23560,39828:23565,39829:23571,39830:23584,39831:23586,39832:23592,39833:23608,39834:23609,39835:23617,39836:23622,39837:23630,39838:23635,39839:23632,39840:23631,39841:23409,39842:23660,39843:23662,39844:20066,39845:23670,39846:23673,39847:23692,39848:23697,39849:23700,39850:22939,39851:23723,39852:23739,39853:23734,39854:23740,39855:23735,39856:23749,39857:23742,39858:23751,39859:23769,39860:23785,39861:23805,39862:23802,39863:23789,39864:23948,39865:23786,39866:23819,39867:23829,39868:23831,39869:23900,39870:23839,39871:23835,39872:23825,39873:23828,39874:23842,39875:23834,39876:23833,39877:23832,39878:23884,39879:23890,39880:23886,39881:23883,39882:23916,39883:23923,39884:23926,39885:23943,39886:23940,39887:23938,39888:23970,39889:23965,39890:23980,39891:23982,39892:23997,39893:23952,39894:23991,39895:23996,39896:24009,39897:24013,39898:24019,39899:24018,39900:24022,39901:24027,39902:24043,39903:24050,39904:24053,39905:24075,39906:24090,39907:24089,39908:24081,39909:24091,39910:24118,39911:24119,39912:24132,39913:24131,39914:24128,39915:24142,39916:24151,39917:24148,39918:24159,39919:24162,39920:24164,39921:24135,39922:24181,39923:24182,39924:24186,39925:40636,39926:24191,39927:24224,39928:24257,39929:24258,39930:24264,39931:24272,39932:24271,4e4:24278,40001:24291,40002:24285,40003:24282,40004:24283,40005:24290,40006:24289,40007:24296,40008:24297,40009:24300,40010:24305,40011:24307,40012:24304,40013:24308,40014:24312,40015:24318,40016:24323,40017:24329,40018:24413,40019:24412,40020:24331,40021:24337,40022:24342,40023:24361,40024:24365,40025:24376,40026:24385,40027:24392,40028:24396,40029:24398,40030:24367,40031:24401,40032:24406,40033:24407,40034:24409,40035:24417,40036:24429,40037:24435,40038:24439,40039:24451,40040:24450,40041:24447,40042:24458,40043:24456,40044:24465,40045:24455,40046:24478,40047:24473,40048:24472,40049:24480,40050:24488,40051:24493,40052:24508,40053:24534,40054:24571,40055:24548,40056:24568,40057:24561,40058:24541,40059:24755,40060:24575,40061:24609,40062:24672,40064:24601,40065:24592,40066:24617,40067:24590,40068:24625,40069:24603,40070:24597,40071:24619,40072:24614,40073:24591,40074:24634,40075:24666,40076:24641,40077:24682,40078:24695,40079:24671,40080:24650,40081:24646,40082:24653,40083:24675,40084:24643,40085:24676,40086:24642,40087:24684,40088:24683,40089:24665,40090:24705,40091:24717,40092:24807,40093:24707,40094:24730,40095:24708,40096:24731,40097:24726,40098:24727,40099:24722,40100:24743,40101:24715,40102:24801,40103:24760,40104:24800,40105:24787,40106:24756,40107:24560,40108:24765,40109:24774,40110:24757,40111:24792,40112:24909,40113:24853,40114:24838,40115:24822,40116:24823,40117:24832,40118:24820,40119:24826,40120:24835,40121:24865,40122:24827,40123:24817,40124:24845,40125:24846,40126:24903,40127:24894,40128:24872,40129:24871,40130:24906,40131:24895,40132:24892,40133:24876,40134:24884,40135:24893,40136:24898,40137:24900,40138:24947,40139:24951,40140:24920,40141:24921,40142:24922,40143:24939,40144:24948,40145:24943,40146:24933,40147:24945,40148:24927,40149:24925,40150:24915,40151:24949,40152:24985,40153:24982,40154:24967,40155:25004,40156:24980,40157:24986,40158:24970,40159:24977,40160:25003,40161:25006,40162:25036,40163:25034,40164:25033,40165:25079,40166:25032,40167:25027,40168:25030,40169:25018,40170:25035,40171:32633,40172:25037,40173:25062,40174:25059,40175:25078,40176:25082,40177:25076,40178:25087,40179:25085,40180:25084,40181:25086,40182:25088,40183:25096,40184:25097,40185:25101,40186:25100,40187:25108,40188:25115,40256:25118,40257:25121,40258:25130,40259:25134,40260:25136,40261:25138,40262:25139,40263:25153,40264:25166,40265:25182,40266:25187,40267:25179,40268:25184,40269:25192,40270:25212,40271:25218,40272:25225,40273:25214,40274:25234,40275:25235,40276:25238,40277:25300,40278:25219,40279:25236,40280:25303,40281:25297,40282:25275,40283:25295,40284:25343,40285:25286,40286:25812,40287:25288,40288:25308,40289:25292,40290:25290,40291:25282,40292:25287,40293:25243,40294:25289,40295:25356,40296:25326,40297:25329,40298:25383,40299:25346,40300:25352,40301:25327,40302:25333,40303:25424,40304:25406,40305:25421,40306:25628,40307:25423,40308:25494,40309:25486,40310:25472,40311:25515,40312:25462,40313:25507,40314:25487,40315:25481,40316:25503,40317:25525,40318:25451,40320:25449,40321:25534,40322:25577,40323:25536,40324:25542,40325:25571,40326:25545,40327:25554,40328:25590,40329:25540,40330:25622,40331:25652,40332:25606,40333:25619,40334:25638,40335:25654,40336:25885,40337:25623,40338:25640,40339:25615,40340:25703,40341:25711,40342:25718,40343:25678,40344:25898,40345:25749,40346:25747,40347:25765,40348:25769,40349:25736,40350:25788,40351:25818,40352:25810,40353:25797,40354:25799,40355:25787,40356:25816,40357:25794,40358:25841,40359:25831,40360:33289,40361:25824,40362:25825,40363:25260,40364:25827,40365:25839,40366:25900,40367:25846,40368:25844,40369:25842,40370:25850,40371:25856,40372:25853,40373:25880,40374:25884,40375:25861,40376:25892,40377:25891,40378:25899,40379:25908,40380:25909,40381:25911,40382:25910,40383:25912,40384:30027,40385:25928,40386:25942,40387:25941,40388:25933,40389:25944,40390:25950,40391:25949,40392:25970,40393:25976,40394:25986,40395:25987,40396:35722,40397:26011,40398:26015,40399:26027,40400:26039,40401:26051,40402:26054,40403:26049,40404:26052,40405:26060,40406:26066,40407:26075,40408:26073,40409:26080,40410:26081,40411:26097,40412:26482,40413:26122,40414:26115,40415:26107,40416:26483,40417:26165,40418:26166,40419:26164,40420:26140,40421:26191,40422:26180,40423:26185,40424:26177,40425:26206,40426:26205,40427:26212,40428:26215,40429:26216,40430:26207,40431:26210,40432:26224,40433:26243,40434:26248,40435:26254,40436:26249,40437:26244,40438:26264,40439:26269,40440:26305,40441:26297,40442:26313,40443:26302,40444:26300,40512:26308,40513:26296,40514:26326,40515:26330,40516:26336,40517:26175,40518:26342,40519:26345,40520:26352,40521:26357,40522:26359,40523:26383,40524:26390,40525:26398,40526:26406,40527:26407,40528:38712,40529:26414,40530:26431,40531:26422,40532:26433,40533:26424,40534:26423,40535:26438,40536:26462,40537:26464,40538:26457,40539:26467,40540:26468,40541:26505,40542:26480,40543:26537,40544:26492,40545:26474,40546:26508,40547:26507,40548:26534,40549:26529,40550:26501,40551:26551,40552:26607,40553:26548,40554:26604,40555:26547,40556:26601,40557:26552,40558:26596,40559:26590,40560:26589,40561:26594,40562:26606,40563:26553,40564:26574,40565:26566,40566:26599,40567:27292,40568:26654,40569:26694,40570:26665,40571:26688,40572:26701,40573:26674,40574:26702,40576:26803,40577:26667,40578:26713,40579:26723,40580:26743,40581:26751,40582:26783,40583:26767,40584:26797,40585:26772,40586:26781,40587:26779,40588:26755,40589:27310,40590:26809,40591:26740,40592:26805,40593:26784,40594:26810,40595:26895,40596:26765,40597:26750,40598:26881,40599:26826,40600:26888,40601:26840,40602:26914,40603:26918,40604:26849,40605:26892,40606:26829,40607:26836,40608:26855,40609:26837,40610:26934,40611:26898,40612:26884,40613:26839,40614:26851,40615:26917,40616:26873,40617:26848,40618:26863,40619:26920,40620:26922,40621:26906,40622:26915,40623:26913,40624:26822,40625:27001,40626:26999,40627:26972,40628:27e3,40629:26987,40630:26964,40631:27006,40632:26990,40633:26937,40634:26996,40635:26941,40636:26969,40637:26928,40638:26977,40639:26974,40640:26973,40641:27009,40642:26986,40643:27058,40644:27054,40645:27088,40646:27071,40647:27073,40648:27091,40649:27070,40650:27086,40651:23528,40652:27082,40653:27101,40654:27067,40655:27075,40656:27047,40657:27182,40658:27025,40659:27040,40660:27036,40661:27029,40662:27060,40663:27102,40664:27112,40665:27138,40666:27163,40667:27135,40668:27402,40669:27129,40670:27122,40671:27111,40672:27141,40673:27057,40674:27166,40675:27117,40676:27156,40677:27115,40678:27146,40679:27154,40680:27329,40681:27171,40682:27155,40683:27204,40684:27148,40685:27250,40686:27190,40687:27256,40688:27207,40689:27234,40690:27225,40691:27238,40692:27208,40693:27192,40694:27170,40695:27280,40696:27277,40697:27296,40698:27268,40699:27298,40700:27299,40768:27287,40769:34327,40770:27323,40771:27331,40772:27330,40773:27320,40774:27315,40775:27308,40776:27358,40777:27345,40778:27359,40779:27306,40780:27354,40781:27370,40782:27387,40783:27397,40784:34326,40785:27386,40786:27410,40787:27414,40788:39729,40789:27423,40790:27448,40791:27447,40792:30428,40793:27449,40794:39150,40795:27463,40796:27459,40797:27465,40798:27472,40799:27481,40800:27476,40801:27483,40802:27487,40803:27489,40804:27512,40805:27513,40806:27519,40807:27520,40808:27524,40809:27523,40810:27533,40811:27544,40812:27541,40813:27550,40814:27556,40815:27562,40816:27563,40817:27567,40818:27570,40819:27569,40820:27571,40821:27575,40822:27580,40823:27590,40824:27595,40825:27603,40826:27615,40827:27628,40828:27627,40829:27635,40830:27631,40832:40638,40833:27656,40834:27667,40835:27668,40836:27675,40837:27684,40838:27683,40839:27742,40840:27733,40841:27746,40842:27754,40843:27778,40844:27789,40845:27802,40846:27777,40847:27803,40848:27774,40849:27752,40850:27763,40851:27794,40852:27792,40853:27844,40854:27889,40855:27859,40856:27837,40857:27863,40858:27845,40859:27869,40860:27822,40861:27825,40862:27838,40863:27834,40864:27867,40865:27887,40866:27865,40867:27882,40868:27935,40869:34893,40870:27958,40871:27947,40872:27965,40873:27960,40874:27929,40875:27957,40876:27955,40877:27922,40878:27916,40879:28003,40880:28051,40881:28004,40882:27994,40883:28025,40884:27993,40885:28046,40886:28053,40887:28644,40888:28037,40889:28153,40890:28181,40891:28170,40892:28085,40893:28103,40894:28134,40895:28088,40896:28102,40897:28140,40898:28126,40899:28108,40900:28136,40901:28114,40902:28101,40903:28154,40904:28121,40905:28132,40906:28117,40907:28138,40908:28142,40909:28205,40910:28270,40911:28206,40912:28185,40913:28274,40914:28255,40915:28222,40916:28195,40917:28267,40918:28203,40919:28278,40920:28237,40921:28191,40922:28227,40923:28218,40924:28238,40925:28196,40926:28415,40927:28189,40928:28216,40929:28290,40930:28330,40931:28312,40932:28361,40933:28343,40934:28371,40935:28349,40936:28335,40937:28356,40938:28338,40939:28372,40940:28373,40941:28303,40942:28325,40943:28354,40944:28319,40945:28481,40946:28433,40947:28748,40948:28396,40949:28408,40950:28414,40951:28479,40952:28402,40953:28465,40954:28399,40955:28466,40956:28364,161:65377,162:65378,163:65379,164:65380,165:65381,166:65382,167:65383,168:65384,169:65385,170:65386,171:65387,172:65388,173:65389,174:65390,175:65391,176:65392,177:65393,178:65394,179:65395,180:65396,181:65397,182:65398,183:65399,184:65400,185:65401,186:65402,187:65403,188:65404,189:65405,190:65406,191:65407,192:65408,193:65409,194:65410,195:65411,196:65412,197:65413,198:65414,199:65415,200:65416,201:65417,202:65418,203:65419,204:65420,205:65421,206:65422,207:65423,208:65424,209:65425,210:65426,211:65427,212:65428,213:65429,214:65430,215:65431,216:65432,217:65433,218:65434,219:65435,220:65436,221:65437,222:65438,223:65439,57408:28478,57409:28435,57410:28407,57411:28550,57412:28538,57413:28536,57414:28545,57415:28544,57416:28527,57417:28507,57418:28659,57419:28525,57420:28546,57421:28540,57422:28504,57423:28558,57424:28561,57425:28610,57426:28518,57427:28595,57428:28579,57429:28577,57430:28580,57431:28601,57432:28614,57433:28586,57434:28639,57435:28629,57436:28652,57437:28628,57438:28632,57439:28657,57440:28654,57441:28635,57442:28681,57443:28683,57444:28666,57445:28689,57446:28673,57447:28687,57448:28670,57449:28699,57450:28698,57451:28532,57452:28701,57453:28696,57454:28703,57455:28720,57456:28734,57457:28722,57458:28753,57459:28771,57460:28825,57461:28818,57462:28847,57463:28913,57464:28844,57465:28856,57466:28851,57467:28846,57468:28895,57469:28875,57470:28893,57472:28889,57473:28937,57474:28925,57475:28956,57476:28953,57477:29029,57478:29013,57479:29064,57480:29030,57481:29026,57482:29004,57483:29014,57484:29036,57485:29071,57486:29179,57487:29060,57488:29077,57489:29096,57490:29100,57491:29143,57492:29113,57493:29118,57494:29138,57495:29129,57496:29140,57497:29134,57498:29152,57499:29164,57500:29159,57501:29173,57502:29180,57503:29177,57504:29183,57505:29197,57506:29200,57507:29211,57508:29224,57509:29229,57510:29228,57511:29232,57512:29234,57513:29243,57514:29244,57515:29247,57516:29248,57517:29254,57518:29259,57519:29272,57520:29300,57521:29310,57522:29314,57523:29313,57524:29319,57525:29330,57526:29334,57527:29346,57528:29351,57529:29369,57530:29362,57531:29379,57532:29382,57533:29380,57534:29390,57535:29394,57536:29410,57537:29408,57538:29409,57539:29433,57540:29431,57541:20495,57542:29463,57543:29450,57544:29468,57545:29462,57546:29469,57547:29492,57548:29487,57549:29481,57550:29477,57551:29502,57552:29518,57553:29519,57554:40664,57555:29527,57556:29546,57557:29544,57558:29552,57559:29560,57560:29557,57561:29563,57562:29562,57563:29640,57564:29619,57565:29646,57566:29627,57567:29632,57568:29669,57569:29678,57570:29662,57571:29858,57572:29701,57573:29807,57574:29733,57575:29688,57576:29746,57577:29754,57578:29781,57579:29759,57580:29791,57581:29785,57582:29761,57583:29788,57584:29801,57585:29808,57586:29795,57587:29802,57588:29814,57589:29822,57590:29835,57591:29854,57592:29863,57593:29898,57594:29903,57595:29908,57596:29681,57664:29920,57665:29923,57666:29927,57667:29929,57668:29934,57669:29938,57670:29936,57671:29937,57672:29944,57673:29943,57674:29956,57675:29955,57676:29957,57677:29964,57678:29966,57679:29965,57680:29973,57681:29971,57682:29982,57683:29990,57684:29996,57685:30012,57686:30020,57687:30029,57688:30026,57689:30025,57690:30043,57691:30022,57692:30042,57693:30057,57694:30052,57695:30055,57696:30059,57697:30061,57698:30072,57699:30070,57700:30086,57701:30087,57702:30068,57703:30090,57704:30089,57705:30082,57706:30100,57707:30106,57708:30109,57709:30117,57710:30115,57711:30146,57712:30131,57713:30147,57714:30133,57715:30141,57716:30136,57717:30140,57718:30129,57719:30157,57720:30154,57721:30162,57722:30169,57723:30179,57724:30174,57725:30206,57726:30207,57728:30204,57729:30209,57730:30192,57731:30202,57732:30194,57733:30195,57734:30219,57735:30221,57736:30217,57737:30239,57738:30247,57739:30240,57740:30241,57741:30242,57742:30244,57743:30260,57744:30256,57745:30267,57746:30279,57747:30280,57748:30278,57749:30300,57750:30296,57751:30305,57752:30306,57753:30312,57754:30313,57755:30314,57756:30311,57757:30316,57758:30320,57759:30322,57760:30326,57761:30328,57762:30332,57763:30336,57764:30339,57765:30344,57766:30347,57767:30350,57768:30358,57769:30355,57770:30361,57771:30362,57772:30384,57773:30388,57774:30392,57775:30393,57776:30394,57777:30402,57778:30413,57779:30422,57780:30418,57781:30430,57782:30433,57783:30437,57784:30439,57785:30442,57786:34351,57787:30459,57788:30472,57789:30471,57790:30468,57791:30505,57792:30500,57793:30494,57794:30501,57795:30502,57796:30491,57797:30519,57798:30520,57799:30535,57800:30554,57801:30568,57802:30571,57803:30555,57804:30565,57805:30591,57806:30590,57807:30585,57808:30606,57809:30603,57810:30609,57811:30624,57812:30622,57813:30640,57814:30646,57815:30649,57816:30655,57817:30652,57818:30653,57819:30651,57820:30663,57821:30669,57822:30679,57823:30682,57824:30684,57825:30691,57826:30702,57827:30716,57828:30732,57829:30738,57830:31014,57831:30752,57832:31018,57833:30789,57834:30862,57835:30836,57836:30854,57837:30844,57838:30874,57839:30860,57840:30883,57841:30901,57842:30890,57843:30895,57844:30929,57845:30918,57846:30923,57847:30932,57848:30910,57849:30908,57850:30917,57851:30922,57852:30956,57920:30951,57921:30938,57922:30973,57923:30964,57924:30983,57925:30994,57926:30993,57927:31001,57928:31020,57929:31019,57930:31040,57931:31072,57932:31063,57933:31071,57934:31066,57935:31061,57936:31059,57937:31098,57938:31103,57939:31114,57940:31133,57941:31143,57942:40779,57943:31146,57944:31150,57945:31155,57946:31161,57947:31162,57948:31177,57949:31189,57950:31207,57951:31212,57952:31201,57953:31203,57954:31240,57955:31245,57956:31256,57957:31257,57958:31264,57959:31263,57960:31104,57961:31281,57962:31291,57963:31294,57964:31287,57965:31299,57966:31319,57967:31305,57968:31329,57969:31330,57970:31337,57971:40861,57972:31344,57973:31353,57974:31357,57975:31368,57976:31383,57977:31381,57978:31384,57979:31382,57980:31401,57981:31432,57982:31408,57984:31414,57985:31429,57986:31428,57987:31423,57988:36995,57989:31431,57990:31434,57991:31437,57992:31439,57993:31445,57994:31443,57995:31449,57996:31450,57997:31453,57998:31457,57999:31458,58e3:31462,58001:31469,58002:31472,58003:31490,58004:31503,58005:31498,58006:31494,58007:31539,58008:31512,58009:31513,58010:31518,58011:31541,58012:31528,58013:31542,58014:31568,58015:31610,58016:31492,58017:31565,58018:31499,58019:31564,58020:31557,58021:31605,58022:31589,58023:31604,58024:31591,58025:31600,58026:31601,58027:31596,58028:31598,58029:31645,58030:31640,58031:31647,58032:31629,58033:31644,58034:31642,58035:31627,58036:31634,58037:31631,58038:31581,58039:31641,58040:31691,58041:31681,58042:31692,58043:31695,58044:31668,58045:31686,58046:31709,58047:31721,58048:31761,58049:31764,58050:31718,58051:31717,58052:31840,58053:31744,58054:31751,58055:31763,58056:31731,58057:31735,58058:31767,58059:31757,58060:31734,58061:31779,58062:31783,58063:31786,58064:31775,58065:31799,58066:31787,58067:31805,58068:31820,58069:31811,58070:31828,58071:31823,58072:31808,58073:31824,58074:31832,58075:31839,58076:31844,58077:31830,58078:31845,58079:31852,58080:31861,58081:31875,58082:31888,58083:31908,58084:31917,58085:31906,58086:31915,58087:31905,58088:31912,58089:31923,58090:31922,58091:31921,58092:31918,58093:31929,58094:31933,58095:31936,58096:31941,58097:31938,58098:31960,58099:31954,58100:31964,58101:31970,58102:39739,58103:31983,58104:31986,58105:31988,58106:31990,58107:31994,58108:32006,58176:32002,58177:32028,58178:32021,58179:32010,58180:32069,58181:32075,58182:32046,58183:32050,58184:32063,58185:32053,58186:32070,58187:32115,58188:32086,58189:32078,58190:32114,58191:32104,58192:32110,58193:32079,58194:32099,58195:32147,58196:32137,58197:32091,58198:32143,58199:32125,58200:32155,58201:32186,58202:32174,58203:32163,58204:32181,58205:32199,58206:32189,58207:32171,58208:32317,58209:32162,58210:32175,58211:32220,58212:32184,58213:32159,58214:32176,58215:32216,58216:32221,58217:32228,58218:32222,58219:32251,58220:32242,58221:32225,58222:32261,58223:32266,58224:32291,58225:32289,58226:32274,58227:32305,58228:32287,58229:32265,58230:32267,58231:32290,58232:32326,58233:32358,58234:32315,58235:32309,58236:32313,58237:32323,58238:32311,58240:32306,58241:32314,58242:32359,58243:32349,58244:32342,58245:32350,58246:32345,58247:32346,58248:32377,58249:32362,58250:32361,58251:32380,58252:32379,58253:32387,58254:32213,58255:32381,58256:36782,58257:32383,58258:32392,58259:32393,58260:32396,58261:32402,58262:32400,58263:32403,58264:32404,58265:32406,58266:32398,58267:32411,58268:32412,58269:32568,58270:32570,58271:32581,58272:32588,58273:32589,58274:32590,58275:32592,58276:32593,58277:32597,58278:32596,58279:32600,58280:32607,58281:32608,58282:32616,58283:32617,58284:32615,58285:32632,58286:32642,58287:32646,58288:32643,58289:32648,58290:32647,58291:32652,58292:32660,58293:32670,58294:32669,58295:32666,58296:32675,58297:32687,58298:32690,58299:32697,58300:32686,58301:32694,58302:32696,58303:35697,58304:32709,58305:32710,58306:32714,58307:32725,58308:32724,58309:32737,58310:32742,58311:32745,58312:32755,58313:32761,58314:39132,58315:32774,58316:32772,58317:32779,58318:32786,58319:32792,58320:32793,58321:32796,58322:32801,58323:32808,58324:32831,58325:32827,58326:32842,58327:32838,58328:32850,58329:32856,58330:32858,58331:32863,58332:32866,58333:32872,58334:32883,58335:32882,58336:32880,58337:32886,58338:32889,58339:32893,58340:32895,58341:32900,58342:32902,58343:32901,58344:32923,58345:32915,58346:32922,58347:32941,58348:20880,58349:32940,58350:32987,58351:32997,58352:32985,58353:32989,58354:32964,58355:32986,58356:32982,58357:33033,58358:33007,58359:33009,58360:33051,58361:33065,58362:33059,58363:33071,58364:33099,58432:38539,58433:33094,58434:33086,58435:33107,58436:33105,58437:33020,58438:33137,58439:33134,58440:33125,58441:33126,58442:33140,58443:33155,58444:33160,58445:33162,58446:33152,58447:33154,58448:33184,58449:33173,58450:33188,58451:33187,58452:33119,58453:33171,58454:33193,58455:33200,58456:33205,58457:33214,58458:33208,58459:33213,58460:33216,58461:33218,58462:33210,58463:33225,58464:33229,58465:33233,58466:33241,58467:33240,58468:33224,58469:33242,58470:33247,58471:33248,58472:33255,58473:33274,58474:33275,58475:33278,58476:33281,58477:33282,58478:33285,58479:33287,58480:33290,58481:33293,58482:33296,58483:33302,58484:33321,58485:33323,58486:33336,58487:33331,58488:33344,58489:33369,58490:33368,58491:33373,58492:33370,58493:33375,58494:33380,58496:33378,58497:33384,58498:33386,58499:33387,58500:33326,58501:33393,58502:33399,58503:33400,58504:33406,58505:33421,58506:33426,58507:33451,58508:33439,58509:33467,58510:33452,58511:33505,58512:33507,58513:33503,58514:33490,58515:33524,58516:33523,58517:33530,58518:33683,58519:33539,58520:33531,58521:33529,58522:33502,58523:33542,58524:33500,58525:33545,58526:33497,58527:33589,58528:33588,58529:33558,58530:33586,58531:33585,58532:33600,58533:33593,58534:33616,58535:33605,58536:33583,58537:33579,58538:33559,58539:33560,58540:33669,58541:33690,58542:33706,58543:33695,58544:33698,58545:33686,58546:33571,58547:33678,58548:33671,58549:33674,58550:33660,58551:33717,58552:33651,58553:33653,58554:33696,58555:33673,58556:33704,58557:33780,58558:33811,58559:33771,58560:33742,58561:33789,58562:33795,58563:33752,58564:33803,58565:33729,58566:33783,58567:33799,58568:33760,58569:33778,58570:33805,58571:33826,58572:33824,58573:33725,58574:33848,58575:34054,58576:33787,58577:33901,58578:33834,58579:33852,58580:34138,58581:33924,58582:33911,58583:33899,58584:33965,58585:33902,58586:33922,58587:33897,58588:33862,58589:33836,58590:33903,58591:33913,58592:33845,58593:33994,58594:33890,58595:33977,58596:33983,58597:33951,58598:34009,58599:33997,58600:33979,58601:34010,58602:34e3,58603:33985,58604:33990,58605:34006,58606:33953,58607:34081,58608:34047,58609:34036,58610:34071,58611:34072,58612:34092,58613:34079,58614:34069,58615:34068,58616:34044,58617:34112,58618:34147,58619:34136,58620:34120,58688:34113,58689:34306,58690:34123,58691:34133,58692:34176,58693:34212,58694:34184,58695:34193,58696:34186,58697:34216,58698:34157,58699:34196,58700:34203,58701:34282,58702:34183,58703:34204,58704:34167,58705:34174,58706:34192,58707:34249,58708:34234,58709:34255,58710:34233,58711:34256,58712:34261,58713:34269,58714:34277,58715:34268,58716:34297,58717:34314,58718:34323,58719:34315,58720:34302,58721:34298,58722:34310,58723:34338,58724:34330,58725:34352,58726:34367,58727:34381,58728:20053,58729:34388,58730:34399,58731:34407,58732:34417,58733:34451,58734:34467,58735:34473,58736:34474,58737:34443,58738:34444,58739:34486,58740:34479,58741:34500,58742:34502,58743:34480,58744:34505,58745:34851,58746:34475,58747:34516,58748:34526,58749:34537,58750:34540,58752:34527,58753:34523,58754:34543,58755:34578,58756:34566,58757:34568,58758:34560,58759:34563,58760:34555,58761:34577,58762:34569,58763:34573,58764:34553,58765:34570,58766:34612,58767:34623,58768:34615,58769:34619,58770:34597,58771:34601,58772:34586,58773:34656,58774:34655,58775:34680,58776:34636,58777:34638,58778:34676,58779:34647,58780:34664,58781:34670,58782:34649,58783:34643,58784:34659,58785:34666,58786:34821,58787:34722,58788:34719,58789:34690,58790:34735,58791:34763,58792:34749,58793:34752,58794:34768,58795:38614,58796:34731,58797:34756,58798:34739,58799:34759,58800:34758,58801:34747,58802:34799,58803:34802,58804:34784,58805:34831,58806:34829,58807:34814,58808:34806,58809:34807,58810:34830,58811:34770,58812:34833,58813:34838,58814:34837,58815:34850,58816:34849,58817:34865,58818:34870,58819:34873,58820:34855,58821:34875,58822:34884,58823:34882,58824:34898,58825:34905,58826:34910,58827:34914,58828:34923,58829:34945,58830:34942,58831:34974,58832:34933,58833:34941,58834:34997,58835:34930,58836:34946,58837:34967,58838:34962,58839:34990,58840:34969,58841:34978,58842:34957,58843:34980,58844:34992,58845:35007,58846:34993,58847:35011,58848:35012,58849:35028,58850:35032,58851:35033,58852:35037,58853:35065,58854:35074,58855:35068,58856:35060,58857:35048,58858:35058,58859:35076,58860:35084,58861:35082,58862:35091,58863:35139,58864:35102,58865:35109,58866:35114,58867:35115,58868:35137,58869:35140,58870:35131,58871:35126,58872:35128,58873:35148,58874:35101,58875:35168,58876:35166,58944:35174,58945:35172,58946:35181,58947:35178,58948:35183,58949:35188,58950:35191,58951:35198,58952:35203,58953:35208,58954:35210,58955:35219,58956:35224,58957:35233,58958:35241,58959:35238,58960:35244,58961:35247,58962:35250,58963:35258,58964:35261,58965:35263,58966:35264,58967:35290,58968:35292,58969:35293,58970:35303,58971:35316,58972:35320,58973:35331,58974:35350,58975:35344,58976:35340,58977:35355,58978:35357,58979:35365,58980:35382,58981:35393,58982:35419,58983:35410,58984:35398,58985:35400,58986:35452,58987:35437,58988:35436,58989:35426,58990:35461,58991:35458,58992:35460,58993:35496,58994:35489,58995:35473,58996:35493,58997:35494,58998:35482,58999:35491,59e3:35524,59001:35533,59002:35522,59003:35546,59004:35563,59005:35571,59006:35559,59008:35556,59009:35569,59010:35604,59011:35552,59012:35554,59013:35575,59014:35550,59015:35547,59016:35596,59017:35591,59018:35610,59019:35553,59020:35606,59021:35600,59022:35607,59023:35616,59024:35635,59025:38827,59026:35622,59027:35627,59028:35646,59029:35624,59030:35649,59031:35660,59032:35663,59033:35662,59034:35657,59035:35670,59036:35675,59037:35674,59038:35691,59039:35679,59040:35692,59041:35695,59042:35700,59043:35709,59044:35712,59045:35724,59046:35726,59047:35730,59048:35731,59049:35734,59050:35737,59051:35738,59052:35898,59053:35905,59054:35903,59055:35912,59056:35916,59057:35918,59058:35920,59059:35925,59060:35938,59061:35948,59062:35960,59063:35962,59064:35970,59065:35977,59066:35973,59067:35978,59068:35981,59069:35982,59070:35988,59071:35964,59072:35992,59073:25117,59074:36013,59075:36010,59076:36029,59077:36018,59078:36019,59079:36014,59080:36022,59081:36040,59082:36033,59083:36068,59084:36067,59085:36058,59086:36093,59087:36090,59088:36091,59089:36100,59090:36101,59091:36106,59092:36103,59093:36111,59094:36109,59095:36112,59096:40782,59097:36115,59098:36045,59099:36116,59100:36118,59101:36199,59102:36205,59103:36209,59104:36211,59105:36225,59106:36249,59107:36290,59108:36286,59109:36282,59110:36303,59111:36314,59112:36310,59113:36300,59114:36315,59115:36299,59116:36330,59117:36331,59118:36319,59119:36323,59120:36348,59121:36360,59122:36361,59123:36351,59124:36381,59125:36382,59126:36368,59127:36383,59128:36418,59129:36405,59130:36400,59131:36404,59132:36426,59200:36423,59201:36425,59202:36428,59203:36432,59204:36424,59205:36441,59206:36452,59207:36448,59208:36394,59209:36451,59210:36437,59211:36470,59212:36466,59213:36476,59214:36481,59215:36487,59216:36485,59217:36484,59218:36491,59219:36490,59220:36499,59221:36497,59222:36500,59223:36505,59224:36522,59225:36513,59226:36524,59227:36528,59228:36550,59229:36529,59230:36542,59231:36549,59232:36552,59233:36555,59234:36571,59235:36579,59236:36604,59237:36603,59238:36587,59239:36606,59240:36618,59241:36613,59242:36629,59243:36626,59244:36633,59245:36627,59246:36636,59247:36639,59248:36635,59249:36620,59250:36646,59251:36659,59252:36667,59253:36665,59254:36677,59255:36674,59256:36670,59257:36684,59258:36681,59259:36678,59260:36686,59261:36695,59262:36700,59264:36706,59265:36707,59266:36708,59267:36764,59268:36767,59269:36771,59270:36781,59271:36783,59272:36791,59273:36826,59274:36837,59275:36834,59276:36842,59277:36847,59278:36999,59279:36852,59280:36869,59281:36857,59282:36858,59283:36881,59284:36885,59285:36897,59286:36877,59287:36894,59288:36886,59289:36875,59290:36903,59291:36918,59292:36917,59293:36921,59294:36856,59295:36943,59296:36944,59297:36945,59298:36946,59299:36878,59300:36937,59301:36926,59302:36950,59303:36952,59304:36958,59305:36968,59306:36975,59307:36982,59308:38568,59309:36978,59310:36994,59311:36989,59312:36993,59313:36992,59314:37002,59315:37001,59316:37007,59317:37032,59318:37039,59319:37041,59320:37045,59321:37090,59322:37092,59323:25160,59324:37083,59325:37122,59326:37138,59327:37145,59328:37170,59329:37168,59330:37194,59331:37206,59332:37208,59333:37219,59334:37221,59335:37225,59336:37235,59337:37234,59338:37259,59339:37257,59340:37250,59341:37282,59342:37291,59343:37295,59344:37290,59345:37301,59346:37300,59347:37306,59348:37312,59349:37313,59350:37321,59351:37323,59352:37328,59353:37334,59354:37343,59355:37345,59356:37339,59357:37372,59358:37365,59359:37366,59360:37406,59361:37375,59362:37396,59363:37420,59364:37397,59365:37393,59366:37470,59367:37463,59368:37445,59369:37449,59370:37476,59371:37448,59372:37525,59373:37439,59374:37451,59375:37456,59376:37532,59377:37526,59378:37523,59379:37531,59380:37466,59381:37583,59382:37561,59383:37559,59384:37609,59385:37647,59386:37626,59387:37700,59388:37678,59456:37657,59457:37666,59458:37658,59459:37667,59460:37690,59461:37685,59462:37691,59463:37724,59464:37728,59465:37756,59466:37742,59467:37718,59468:37808,59469:37804,59470:37805,59471:37780,59472:37817,59473:37846,59474:37847,59475:37864,59476:37861,59477:37848,59478:37827,59479:37853,59480:37840,59481:37832,59482:37860,59483:37914,59484:37908,59485:37907,59486:37891,59487:37895,59488:37904,59489:37942,59490:37931,59491:37941,59492:37921,59493:37946,59494:37953,59495:37970,59496:37956,59497:37979,59498:37984,59499:37986,59500:37982,59501:37994,59502:37417,59503:38e3,59504:38005,59505:38007,59506:38013,59507:37978,59508:38012,59509:38014,59510:38017,59511:38015,59512:38274,59513:38279,59514:38282,59515:38292,59516:38294,59517:38296,59518:38297,59520:38304,59521:38312,59522:38311,59523:38317,59524:38332,59525:38331,59526:38329,59527:38334,59528:38346,59529:28662,59530:38339,59531:38349,59532:38348,59533:38357,59534:38356,59535:38358,59536:38364,59537:38369,59538:38373,59539:38370,59540:38433,59541:38440,59542:38446,59543:38447,59544:38466,59545:38476,59546:38479,59547:38475,59548:38519,59549:38492,59550:38494,59551:38493,59552:38495,59553:38502,59554:38514,59555:38508,59556:38541,59557:38552,59558:38549,59559:38551,59560:38570,59561:38567,59562:38577,59563:38578,59564:38576,59565:38580,59566:38582,59567:38584,59568:38585,59569:38606,59570:38603,59571:38601,59572:38605,59573:35149,59574:38620,59575:38669,59576:38613,59577:38649,59578:38660,59579:38662,59580:38664,59581:38675,59582:38670,59583:38673,59584:38671,59585:38678,59586:38681,59587:38692,59588:38698,59589:38704,59590:38713,59591:38717,59592:38718,59593:38724,59594:38726,59595:38728,59596:38722,59597:38729,59598:38748,59599:38752,59600:38756,59601:38758,59602:38760,59603:21202,59604:38763,59605:38769,59606:38777,59607:38789,59608:38780,59609:38785,59610:38778,59611:38790,59612:38795,59613:38799,59614:38800,59615:38812,59616:38824,59617:38822,59618:38819,59619:38835,59620:38836,59621:38851,59622:38854,59623:38856,59624:38859,59625:38876,59626:38893,59627:40783,59628:38898,59629:31455,59630:38902,59631:38901,59632:38927,59633:38924,59634:38968,59635:38948,59636:38945,59637:38967,59638:38973,59639:38982,59640:38991,59641:38987,59642:39019,59643:39023,59644:39024,59712:39025,59713:39028,59714:39027,59715:39082,59716:39087,59717:39089,59718:39094,59719:39108,59720:39107,59721:39110,59722:39145,59723:39147,59724:39171,59725:39177,59726:39186,59727:39188,59728:39192,59729:39201,59730:39197,59731:39198,59732:39204,59733:39200,59734:39212,59735:39214,59736:39229,59737:39230,59738:39234,59739:39241,59740:39237,59741:39248,59742:39243,59743:39249,59744:39250,59745:39244,59746:39253,59747:39319,59748:39320,59749:39333,59750:39341,59751:39342,59752:39356,59753:39391,59754:39387,59755:39389,59756:39384,59757:39377,59758:39405,59759:39406,59760:39409,59761:39410,59762:39419,59763:39416,59764:39425,59765:39439,59766:39429,59767:39394,59768:39449,59769:39467,59770:39479,59771:39493,59772:39490,59773:39488,59774:39491,59776:39486,59777:39509,59778:39501,59779:39515,59780:39511,59781:39519,59782:39522,59783:39525,59784:39524,59785:39529,59786:39531,59787:39530,59788:39597,59789:39600,59790:39612,59791:39616,59792:39631,59793:39633,59794:39635,59795:39636,59796:39646,59797:39647,59798:39650,59799:39651,59800:39654,59801:39663,59802:39659,59803:39662,59804:39668,59805:39665,59806:39671,59807:39675,59808:39686,59809:39704,59810:39706,59811:39711,59812:39714,59813:39715,59814:39717,59815:39719,59816:39720,59817:39721,59818:39722,59819:39726,59820:39727,59821:39730,59822:39748,59823:39747,59824:39759,59825:39757,59826:39758,59827:39761,59828:39768,59829:39796,59830:39827,59831:39811,59832:39825,59833:39830,59834:39831,59835:39839,59836:39840,59837:39848,59838:39860,59839:39872,59840:39882,59841:39865,59842:39878,59843:39887,59844:39889,59845:39890,59846:39907,59847:39906,59848:39908,59849:39892,59850:39905,59851:39994,59852:39922,59853:39921,59854:39920,59855:39957,59856:39956,59857:39945,59858:39955,59859:39948,59860:39942,59861:39944,59862:39954,59863:39946,59864:39940,59865:39982,59866:39963,59867:39973,59868:39972,59869:39969,59870:39984,59871:40007,59872:39986,59873:40006,59874:39998,59875:40026,59876:40032,59877:40039,59878:40054,59879:40056,59880:40167,59881:40172,59882:40176,59883:40201,59884:40200,59885:40171,59886:40195,59887:40198,59888:40234,59889:40230,59890:40367,59891:40227,59892:40223,59893:40260,59894:40213,59895:40210,59896:40257,59897:40255,59898:40254,59899:40262,59900:40264,59968:40285,59969:40286,59970:40292,59971:40273,59972:40272,59973:40281,59974:40306,59975:40329,59976:40327,59977:40363,59978:40303,59979:40314,59980:40346,59981:40356,59982:40361,59983:40370,59984:40388,59985:40385,59986:40379,59987:40376,59988:40378,59989:40390,59990:40399,59991:40386,59992:40409,59993:40403,59994:40440,59995:40422,59996:40429,59997:40431,59998:40445,59999:40474,6e4:40475,60001:40478,60002:40565,60003:40569,60004:40573,60005:40577,60006:40584,60007:40587,60008:40588,60009:40594,60010:40597,60011:40593,60012:40605,60013:40613,60014:40617,60015:40632,60016:40618,60017:40621,60018:38753,60019:40652,60020:40654,60021:40655,60022:40656,60023:40660,60024:40668,60025:40670,60026:40669,60027:40672,60028:40677,60029:40680,60030:40687,60032:40692,60033:40694,60034:40695,60035:40697,60036:40699,60037:40700,60038:40701,60039:40711,60040:40712,60041:30391,60042:40725,60043:40737,60044:40748,60045:40766,60046:40778,60047:40786,60048:40788,60049:40803,60050:40799,60051:40800,60052:40801,60053:40806,60054:40807,60055:40812,60056:40810,60057:40823,60058:40818,60059:40822,60060:40853,60061:40860,60062:40864,60063:22575,60064:27079,60065:36953,60066:29796,60067:20956,60068:29081}}),(function(t,n,s){Object.defineProperty(n,"__esModule",{value:!0});var r=s(1),a=s(2);function o(u,l,f,E){var g;l.degree()<f.degree()&&(g=[f,l],l=g[0],f=g[1]);for(var h=l,m=f,_=u.zero,S=u.one;m.degree()>=E/2;){var C=h,D=_;if(h=m,_=S,h.isZero())return null;m=C;for(var v=u.zero,p=h.getCoefficient(h.degree()),A=u.inverse(p);m.degree()>=h.degree()&&!m.isZero();){var B=m.degree()-h.degree(),y=u.multiply(m.getCoefficient(m.degree()),A);v=v.addOrSubtract(u.buildMonomial(B,y)),m=m.addOrSubtract(h.multiplyByMonomial(B,y))}if(S=v.multiplyPoly(_).addOrSubtract(D),m.degree()>=h.degree())return null}var F=S.getCoefficient(0);if(F===0)return null;var w=u.inverse(F);return[S.multiply(w),m.multiply(w)]}function x(u,l){var f=l.degree();if(f===1)return[l.getCoefficient(1)];for(var E=new Array(f),g=0,h=1;h<u.size&&g<f;h++)l.evaluateAt(h)===0&&(E[g]=u.inverse(h),g++);return g!==f?null:E}function c(u,l,f){for(var E=f.length,g=new Array(E),h=0;h<E;h++){for(var m=u.inverse(f[h]),_=1,S=0;S<E;S++)h!==S&&(_=u.multiply(_,r.addOrSubtractGF(1,u.multiply(f[S],m))));g[h]=u.multiply(l.evaluateAt(m),u.inverse(_)),u.generatorBase!==0&&(g[h]=u.multiply(g[h],m))}return g}function d(u,l){var f=new Uint8ClampedArray(u.length);f.set(u);for(var E=new r.default(285,256,0),g=new a.default(E,f),h=new Uint8ClampedArray(l),m=!1,_=0;_<l;_++){var S=g.evaluateAt(E.exp(_+E.generatorBase));h[h.length-1-_]=S,S!==0&&(m=!0)}if(!m)return f;var C=new a.default(E,h),D=o(E,E.buildMonomial(l,1),C,l);if(D===null)return null;var v=x(E,D[0]);if(v==null)return null;for(var p=c(E,D[1],v),A=0;A<v.length;A++){var B=f.length-1-E.log(v[A]);if(B<0)return null;f[B]=r.addOrSubtractGF(f[B],p[A])}return f}n.decode=d}),(function(t,n,s){Object.defineProperty(n,"__esModule",{value:!0}),n.VERSIONS=[{infoBits:null,versionNumber:1,alignmentPatternCenters:[],errorCorrectionLevels:[{ecCodewordsPerBlock:7,ecBlocks:[{numBlocks:1,dataCodewordsPerBlock:19}]},{ecCodewordsPerBlock:10,ecBlocks:[{numBlocks:1,dataCodewordsPerBlock:16}]},{ecCodewordsPerBlock:13,ecBlocks:[{numBlocks:1,dataCodewordsPerBlock:13}]},{ecCodewordsPerBlock:17,ecBlocks:[{numBlocks:1,dataCodewordsPerBlock:9}]}]},{infoBits:null,versionNumber:2,alignmentPatternCenters:[6,18],errorCorrectionLevels:[{ecCodewordsPerBlock:10,ecBlocks:[{numBlocks:1,dataCodewordsPerBlock:34}]},{ecCodewordsPerBlock:16,ecBlocks:[{numBlocks:1,dataCodewordsPerBlock:28}]},{ecCodewordsPerBlock:22,ecBlocks:[{numBlocks:1,dataCodewordsPerBlock:22}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:1,dataCodewordsPerBlock:16}]}]},{infoBits:null,versionNumber:3,alignmentPatternCenters:[6,22],errorCorrectionLevels:[{ecCodewordsPerBlock:15,ecBlocks:[{numBlocks:1,dataCodewordsPerBlock:55}]},{ecCodewordsPerBlock:26,ecBlocks:[{numBlocks:1,dataCodewordsPerBlock:44}]},{ecCodewordsPerBlock:18,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:17}]},{ecCodewordsPerBlock:22,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:13}]}]},{infoBits:null,versionNumber:4,alignmentPatternCenters:[6,26],errorCorrectionLevels:[{ecCodewordsPerBlock:20,ecBlocks:[{numBlocks:1,dataCodewordsPerBlock:80}]},{ecCodewordsPerBlock:18,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:32}]},{ecCodewordsPerBlock:26,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:24}]},{ecCodewordsPerBlock:16,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:9}]}]},{infoBits:null,versionNumber:5,alignmentPatternCenters:[6,30],errorCorrectionLevels:[{ecCodewordsPerBlock:26,ecBlocks:[{numBlocks:1,dataCodewordsPerBlock:108}]},{ecCodewordsPerBlock:24,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:43}]},{ecCodewordsPerBlock:18,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:15},{numBlocks:2,dataCodewordsPerBlock:16}]},{ecCodewordsPerBlock:22,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:11},{numBlocks:2,dataCodewordsPerBlock:12}]}]},{infoBits:null,versionNumber:6,alignmentPatternCenters:[6,34],errorCorrectionLevels:[{ecCodewordsPerBlock:18,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:68}]},{ecCodewordsPerBlock:16,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:27}]},{ecCodewordsPerBlock:24,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:19}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:15}]}]},{infoBits:31892,versionNumber:7,alignmentPatternCenters:[6,22,38],errorCorrectionLevels:[{ecCodewordsPerBlock:20,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:78}]},{ecCodewordsPerBlock:18,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:31}]},{ecCodewordsPerBlock:18,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:14},{numBlocks:4,dataCodewordsPerBlock:15}]},{ecCodewordsPerBlock:26,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:13},{numBlocks:1,dataCodewordsPerBlock:14}]}]},{infoBits:34236,versionNumber:8,alignmentPatternCenters:[6,24,42],errorCorrectionLevels:[{ecCodewordsPerBlock:24,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:97}]},{ecCodewordsPerBlock:22,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:38},{numBlocks:2,dataCodewordsPerBlock:39}]},{ecCodewordsPerBlock:22,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:18},{numBlocks:2,dataCodewordsPerBlock:19}]},{ecCodewordsPerBlock:26,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:14},{numBlocks:2,dataCodewordsPerBlock:15}]}]},{infoBits:39577,versionNumber:9,alignmentPatternCenters:[6,26,46],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:116}]},{ecCodewordsPerBlock:22,ecBlocks:[{numBlocks:3,dataCodewordsPerBlock:36},{numBlocks:2,dataCodewordsPerBlock:37}]},{ecCodewordsPerBlock:20,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:16},{numBlocks:4,dataCodewordsPerBlock:17}]},{ecCodewordsPerBlock:24,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:12},{numBlocks:4,dataCodewordsPerBlock:13}]}]},{infoBits:42195,versionNumber:10,alignmentPatternCenters:[6,28,50],errorCorrectionLevels:[{ecCodewordsPerBlock:18,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:68},{numBlocks:2,dataCodewordsPerBlock:69}]},{ecCodewordsPerBlock:26,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:43},{numBlocks:1,dataCodewordsPerBlock:44}]},{ecCodewordsPerBlock:24,ecBlocks:[{numBlocks:6,dataCodewordsPerBlock:19},{numBlocks:2,dataCodewordsPerBlock:20}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:6,dataCodewordsPerBlock:15},{numBlocks:2,dataCodewordsPerBlock:16}]}]},{infoBits:48118,versionNumber:11,alignmentPatternCenters:[6,30,54],errorCorrectionLevels:[{ecCodewordsPerBlock:20,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:81}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:1,dataCodewordsPerBlock:50},{numBlocks:4,dataCodewordsPerBlock:51}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:22},{numBlocks:4,dataCodewordsPerBlock:23}]},{ecCodewordsPerBlock:24,ecBlocks:[{numBlocks:3,dataCodewordsPerBlock:12},{numBlocks:8,dataCodewordsPerBlock:13}]}]},{infoBits:51042,versionNumber:12,alignmentPatternCenters:[6,32,58],errorCorrectionLevels:[{ecCodewordsPerBlock:24,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:92},{numBlocks:2,dataCodewordsPerBlock:93}]},{ecCodewordsPerBlock:22,ecBlocks:[{numBlocks:6,dataCodewordsPerBlock:36},{numBlocks:2,dataCodewordsPerBlock:37}]},{ecCodewordsPerBlock:26,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:20},{numBlocks:6,dataCodewordsPerBlock:21}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:7,dataCodewordsPerBlock:14},{numBlocks:4,dataCodewordsPerBlock:15}]}]},{infoBits:55367,versionNumber:13,alignmentPatternCenters:[6,34,62],errorCorrectionLevels:[{ecCodewordsPerBlock:26,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:107}]},{ecCodewordsPerBlock:22,ecBlocks:[{numBlocks:8,dataCodewordsPerBlock:37},{numBlocks:1,dataCodewordsPerBlock:38}]},{ecCodewordsPerBlock:24,ecBlocks:[{numBlocks:8,dataCodewordsPerBlock:20},{numBlocks:4,dataCodewordsPerBlock:21}]},{ecCodewordsPerBlock:22,ecBlocks:[{numBlocks:12,dataCodewordsPerBlock:11},{numBlocks:4,dataCodewordsPerBlock:12}]}]},{infoBits:58893,versionNumber:14,alignmentPatternCenters:[6,26,46,66],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:3,dataCodewordsPerBlock:115},{numBlocks:1,dataCodewordsPerBlock:116}]},{ecCodewordsPerBlock:24,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:40},{numBlocks:5,dataCodewordsPerBlock:41}]},{ecCodewordsPerBlock:20,ecBlocks:[{numBlocks:11,dataCodewordsPerBlock:16},{numBlocks:5,dataCodewordsPerBlock:17}]},{ecCodewordsPerBlock:24,ecBlocks:[{numBlocks:11,dataCodewordsPerBlock:12},{numBlocks:5,dataCodewordsPerBlock:13}]}]},{infoBits:63784,versionNumber:15,alignmentPatternCenters:[6,26,48,70],errorCorrectionLevels:[{ecCodewordsPerBlock:22,ecBlocks:[{numBlocks:5,dataCodewordsPerBlock:87},{numBlocks:1,dataCodewordsPerBlock:88}]},{ecCodewordsPerBlock:24,ecBlocks:[{numBlocks:5,dataCodewordsPerBlock:41},{numBlocks:5,dataCodewordsPerBlock:42}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:5,dataCodewordsPerBlock:24},{numBlocks:7,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:24,ecBlocks:[{numBlocks:11,dataCodewordsPerBlock:12},{numBlocks:7,dataCodewordsPerBlock:13}]}]},{infoBits:68472,versionNumber:16,alignmentPatternCenters:[6,26,50,74],errorCorrectionLevels:[{ecCodewordsPerBlock:24,ecBlocks:[{numBlocks:5,dataCodewordsPerBlock:98},{numBlocks:1,dataCodewordsPerBlock:99}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:7,dataCodewordsPerBlock:45},{numBlocks:3,dataCodewordsPerBlock:46}]},{ecCodewordsPerBlock:24,ecBlocks:[{numBlocks:15,dataCodewordsPerBlock:19},{numBlocks:2,dataCodewordsPerBlock:20}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:3,dataCodewordsPerBlock:15},{numBlocks:13,dataCodewordsPerBlock:16}]}]},{infoBits:70749,versionNumber:17,alignmentPatternCenters:[6,30,54,78],errorCorrectionLevels:[{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:1,dataCodewordsPerBlock:107},{numBlocks:5,dataCodewordsPerBlock:108}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:10,dataCodewordsPerBlock:46},{numBlocks:1,dataCodewordsPerBlock:47}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:1,dataCodewordsPerBlock:22},{numBlocks:15,dataCodewordsPerBlock:23}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:14},{numBlocks:17,dataCodewordsPerBlock:15}]}]},{infoBits:76311,versionNumber:18,alignmentPatternCenters:[6,30,56,82],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:5,dataCodewordsPerBlock:120},{numBlocks:1,dataCodewordsPerBlock:121}]},{ecCodewordsPerBlock:26,ecBlocks:[{numBlocks:9,dataCodewordsPerBlock:43},{numBlocks:4,dataCodewordsPerBlock:44}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:17,dataCodewordsPerBlock:22},{numBlocks:1,dataCodewordsPerBlock:23}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:14},{numBlocks:19,dataCodewordsPerBlock:15}]}]},{infoBits:79154,versionNumber:19,alignmentPatternCenters:[6,30,58,86],errorCorrectionLevels:[{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:3,dataCodewordsPerBlock:113},{numBlocks:4,dataCodewordsPerBlock:114}]},{ecCodewordsPerBlock:26,ecBlocks:[{numBlocks:3,dataCodewordsPerBlock:44},{numBlocks:11,dataCodewordsPerBlock:45}]},{ecCodewordsPerBlock:26,ecBlocks:[{numBlocks:17,dataCodewordsPerBlock:21},{numBlocks:4,dataCodewordsPerBlock:22}]},{ecCodewordsPerBlock:26,ecBlocks:[{numBlocks:9,dataCodewordsPerBlock:13},{numBlocks:16,dataCodewordsPerBlock:14}]}]},{infoBits:84390,versionNumber:20,alignmentPatternCenters:[6,34,62,90],errorCorrectionLevels:[{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:3,dataCodewordsPerBlock:107},{numBlocks:5,dataCodewordsPerBlock:108}]},{ecCodewordsPerBlock:26,ecBlocks:[{numBlocks:3,dataCodewordsPerBlock:41},{numBlocks:13,dataCodewordsPerBlock:42}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:15,dataCodewordsPerBlock:24},{numBlocks:5,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:15,dataCodewordsPerBlock:15},{numBlocks:10,dataCodewordsPerBlock:16}]}]},{infoBits:87683,versionNumber:21,alignmentPatternCenters:[6,28,50,72,94],errorCorrectionLevels:[{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:116},{numBlocks:4,dataCodewordsPerBlock:117}]},{ecCodewordsPerBlock:26,ecBlocks:[{numBlocks:17,dataCodewordsPerBlock:42}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:17,dataCodewordsPerBlock:22},{numBlocks:6,dataCodewordsPerBlock:23}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:19,dataCodewordsPerBlock:16},{numBlocks:6,dataCodewordsPerBlock:17}]}]},{infoBits:92361,versionNumber:22,alignmentPatternCenters:[6,26,50,74,98],errorCorrectionLevels:[{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:111},{numBlocks:7,dataCodewordsPerBlock:112}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:17,dataCodewordsPerBlock:46}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:7,dataCodewordsPerBlock:24},{numBlocks:16,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:24,ecBlocks:[{numBlocks:34,dataCodewordsPerBlock:13}]}]},{infoBits:96236,versionNumber:23,alignmentPatternCenters:[6,30,54,74,102],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:121},{numBlocks:5,dataCodewordsPerBlock:122}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:47},{numBlocks:14,dataCodewordsPerBlock:48}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:11,dataCodewordsPerBlock:24},{numBlocks:14,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:16,dataCodewordsPerBlock:15},{numBlocks:14,dataCodewordsPerBlock:16}]}]},{infoBits:102084,versionNumber:24,alignmentPatternCenters:[6,28,54,80,106],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:6,dataCodewordsPerBlock:117},{numBlocks:4,dataCodewordsPerBlock:118}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:6,dataCodewordsPerBlock:45},{numBlocks:14,dataCodewordsPerBlock:46}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:11,dataCodewordsPerBlock:24},{numBlocks:16,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:30,dataCodewordsPerBlock:16},{numBlocks:2,dataCodewordsPerBlock:17}]}]},{infoBits:102881,versionNumber:25,alignmentPatternCenters:[6,32,58,84,110],errorCorrectionLevels:[{ecCodewordsPerBlock:26,ecBlocks:[{numBlocks:8,dataCodewordsPerBlock:106},{numBlocks:4,dataCodewordsPerBlock:107}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:8,dataCodewordsPerBlock:47},{numBlocks:13,dataCodewordsPerBlock:48}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:7,dataCodewordsPerBlock:24},{numBlocks:22,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:22,dataCodewordsPerBlock:15},{numBlocks:13,dataCodewordsPerBlock:16}]}]},{infoBits:110507,versionNumber:26,alignmentPatternCenters:[6,30,58,86,114],errorCorrectionLevels:[{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:10,dataCodewordsPerBlock:114},{numBlocks:2,dataCodewordsPerBlock:115}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:19,dataCodewordsPerBlock:46},{numBlocks:4,dataCodewordsPerBlock:47}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:28,dataCodewordsPerBlock:22},{numBlocks:6,dataCodewordsPerBlock:23}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:33,dataCodewordsPerBlock:16},{numBlocks:4,dataCodewordsPerBlock:17}]}]},{infoBits:110734,versionNumber:27,alignmentPatternCenters:[6,34,62,90,118],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:8,dataCodewordsPerBlock:122},{numBlocks:4,dataCodewordsPerBlock:123}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:22,dataCodewordsPerBlock:45},{numBlocks:3,dataCodewordsPerBlock:46}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:8,dataCodewordsPerBlock:23},{numBlocks:26,dataCodewordsPerBlock:24}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:12,dataCodewordsPerBlock:15},{numBlocks:28,dataCodewordsPerBlock:16}]}]},{infoBits:117786,versionNumber:28,alignmentPatternCenters:[6,26,50,74,98,122],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:3,dataCodewordsPerBlock:117},{numBlocks:10,dataCodewordsPerBlock:118}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:3,dataCodewordsPerBlock:45},{numBlocks:23,dataCodewordsPerBlock:46}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:24},{numBlocks:31,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:11,dataCodewordsPerBlock:15},{numBlocks:31,dataCodewordsPerBlock:16}]}]},{infoBits:119615,versionNumber:29,alignmentPatternCenters:[6,30,54,78,102,126],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:7,dataCodewordsPerBlock:116},{numBlocks:7,dataCodewordsPerBlock:117}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:21,dataCodewordsPerBlock:45},{numBlocks:7,dataCodewordsPerBlock:46}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:1,dataCodewordsPerBlock:23},{numBlocks:37,dataCodewordsPerBlock:24}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:19,dataCodewordsPerBlock:15},{numBlocks:26,dataCodewordsPerBlock:16}]}]},{infoBits:126325,versionNumber:30,alignmentPatternCenters:[6,26,52,78,104,130],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:5,dataCodewordsPerBlock:115},{numBlocks:10,dataCodewordsPerBlock:116}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:19,dataCodewordsPerBlock:47},{numBlocks:10,dataCodewordsPerBlock:48}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:15,dataCodewordsPerBlock:24},{numBlocks:25,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:23,dataCodewordsPerBlock:15},{numBlocks:25,dataCodewordsPerBlock:16}]}]},{infoBits:127568,versionNumber:31,alignmentPatternCenters:[6,30,56,82,108,134],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:13,dataCodewordsPerBlock:115},{numBlocks:3,dataCodewordsPerBlock:116}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:46},{numBlocks:29,dataCodewordsPerBlock:47}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:42,dataCodewordsPerBlock:24},{numBlocks:1,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:23,dataCodewordsPerBlock:15},{numBlocks:28,dataCodewordsPerBlock:16}]}]},{infoBits:133589,versionNumber:32,alignmentPatternCenters:[6,34,60,86,112,138],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:17,dataCodewordsPerBlock:115}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:10,dataCodewordsPerBlock:46},{numBlocks:23,dataCodewordsPerBlock:47}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:10,dataCodewordsPerBlock:24},{numBlocks:35,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:19,dataCodewordsPerBlock:15},{numBlocks:35,dataCodewordsPerBlock:16}]}]},{infoBits:136944,versionNumber:33,alignmentPatternCenters:[6,30,58,86,114,142],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:17,dataCodewordsPerBlock:115},{numBlocks:1,dataCodewordsPerBlock:116}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:14,dataCodewordsPerBlock:46},{numBlocks:21,dataCodewordsPerBlock:47}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:29,dataCodewordsPerBlock:24},{numBlocks:19,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:11,dataCodewordsPerBlock:15},{numBlocks:46,dataCodewordsPerBlock:16}]}]},{infoBits:141498,versionNumber:34,alignmentPatternCenters:[6,34,62,90,118,146],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:13,dataCodewordsPerBlock:115},{numBlocks:6,dataCodewordsPerBlock:116}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:14,dataCodewordsPerBlock:46},{numBlocks:23,dataCodewordsPerBlock:47}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:44,dataCodewordsPerBlock:24},{numBlocks:7,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:59,dataCodewordsPerBlock:16},{numBlocks:1,dataCodewordsPerBlock:17}]}]},{infoBits:145311,versionNumber:35,alignmentPatternCenters:[6,30,54,78,102,126,150],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:12,dataCodewordsPerBlock:121},{numBlocks:7,dataCodewordsPerBlock:122}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:12,dataCodewordsPerBlock:47},{numBlocks:26,dataCodewordsPerBlock:48}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:39,dataCodewordsPerBlock:24},{numBlocks:14,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:22,dataCodewordsPerBlock:15},{numBlocks:41,dataCodewordsPerBlock:16}]}]},{infoBits:150283,versionNumber:36,alignmentPatternCenters:[6,24,50,76,102,128,154],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:6,dataCodewordsPerBlock:121},{numBlocks:14,dataCodewordsPerBlock:122}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:6,dataCodewordsPerBlock:47},{numBlocks:34,dataCodewordsPerBlock:48}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:46,dataCodewordsPerBlock:24},{numBlocks:10,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:2,dataCodewordsPerBlock:15},{numBlocks:64,dataCodewordsPerBlock:16}]}]},{infoBits:152622,versionNumber:37,alignmentPatternCenters:[6,28,54,80,106,132,158],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:17,dataCodewordsPerBlock:122},{numBlocks:4,dataCodewordsPerBlock:123}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:29,dataCodewordsPerBlock:46},{numBlocks:14,dataCodewordsPerBlock:47}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:49,dataCodewordsPerBlock:24},{numBlocks:10,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:24,dataCodewordsPerBlock:15},{numBlocks:46,dataCodewordsPerBlock:16}]}]},{infoBits:158308,versionNumber:38,alignmentPatternCenters:[6,32,58,84,110,136,162],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:4,dataCodewordsPerBlock:122},{numBlocks:18,dataCodewordsPerBlock:123}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:13,dataCodewordsPerBlock:46},{numBlocks:32,dataCodewordsPerBlock:47}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:48,dataCodewordsPerBlock:24},{numBlocks:14,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:42,dataCodewordsPerBlock:15},{numBlocks:32,dataCodewordsPerBlock:16}]}]},{infoBits:161089,versionNumber:39,alignmentPatternCenters:[6,26,54,82,110,138,166],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:20,dataCodewordsPerBlock:117},{numBlocks:4,dataCodewordsPerBlock:118}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:40,dataCodewordsPerBlock:47},{numBlocks:7,dataCodewordsPerBlock:48}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:43,dataCodewordsPerBlock:24},{numBlocks:22,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:10,dataCodewordsPerBlock:15},{numBlocks:67,dataCodewordsPerBlock:16}]}]},{infoBits:167017,versionNumber:40,alignmentPatternCenters:[6,30,58,86,114,142,170],errorCorrectionLevels:[{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:19,dataCodewordsPerBlock:118},{numBlocks:6,dataCodewordsPerBlock:119}]},{ecCodewordsPerBlock:28,ecBlocks:[{numBlocks:18,dataCodewordsPerBlock:47},{numBlocks:31,dataCodewordsPerBlock:48}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:34,dataCodewordsPerBlock:24},{numBlocks:34,dataCodewordsPerBlock:25}]},{ecCodewordsPerBlock:30,ecBlocks:[{numBlocks:20,dataCodewordsPerBlock:15},{numBlocks:61,dataCodewordsPerBlock:16}]}]}]}),(function(t,n,s){Object.defineProperty(n,"__esModule",{value:!0});var r=s(0);function a(d,u,l,f){var E=d.x-u.x+l.x-f.x,g=d.y-u.y+l.y-f.y;if(E===0&&g===0)return{a11:u.x-d.x,a12:u.y-d.y,a13:0,a21:l.x-u.x,a22:l.y-u.y,a23:0,a31:d.x,a32:d.y,a33:1};var h=u.x-l.x,m=f.x-l.x,_=u.y-l.y,S=f.y-l.y,C=h*S-m*_,D=(E*S-m*g)/C,v=(h*g-E*_)/C;return{a11:u.x-d.x+D*u.x,a12:u.y-d.y+D*u.y,a13:D,a21:f.x-d.x+v*f.x,a22:f.y-d.y+v*f.y,a23:v,a31:d.x,a32:d.y,a33:1}}function o(d,u,l,f){var E=a(d,u,l,f);return{a11:E.a22*E.a33-E.a23*E.a32,a12:E.a13*E.a32-E.a12*E.a33,a13:E.a12*E.a23-E.a13*E.a22,a21:E.a23*E.a31-E.a21*E.a33,a22:E.a11*E.a33-E.a13*E.a31,a23:E.a13*E.a21-E.a11*E.a23,a31:E.a21*E.a32-E.a22*E.a31,a32:E.a12*E.a31-E.a11*E.a32,a33:E.a11*E.a22-E.a12*E.a21}}function x(d,u){return{a11:d.a11*u.a11+d.a21*u.a12+d.a31*u.a13,a12:d.a12*u.a11+d.a22*u.a12+d.a32*u.a13,a13:d.a13*u.a11+d.a23*u.a12+d.a33*u.a13,a21:d.a11*u.a21+d.a21*u.a22+d.a31*u.a23,a22:d.a12*u.a21+d.a22*u.a22+d.a32*u.a23,a23:d.a13*u.a21+d.a23*u.a22+d.a33*u.a23,a31:d.a11*u.a31+d.a21*u.a32+d.a31*u.a33,a32:d.a12*u.a31+d.a22*u.a32+d.a32*u.a33,a33:d.a13*u.a31+d.a23*u.a32+d.a33*u.a33}}function c(d,u){for(var l=o({x:3.5,y:3.5},{x:u.dimension-3.5,y:3.5},{x:u.dimension-6.5,y:u.dimension-6.5},{x:3.5,y:u.dimension-3.5}),f=a(u.topLeft,u.topRight,u.alignmentPattern,u.bottomLeft),E=x(f,l),g=r.BitMatrix.createEmpty(u.dimension,u.dimension),h=function(v,p){var A=E.a13*v+E.a23*p+E.a33;return{x:(E.a11*v+E.a21*p+E.a31)/A,y:(E.a12*v+E.a22*p+E.a32)/A}},m=0;m<u.dimension;m++)for(var _=0;_<u.dimension;_++){var S=_+.5,C=m+.5,D=h(S,C);g.set(_,m,d.get(Math.floor(D.x),Math.floor(D.y)))}return{matrix:g,mappingFunction:h}}n.extract=c}),(function(t,n,s){Object.defineProperty(n,"__esModule",{value:!0});var r=4,a=.5,o=1.5,x=function(S,C){return Math.sqrt(Math.pow(C.x-S.x,2)+Math.pow(C.y-S.y,2))};function c(S){return S.reduce(function(C,D){return C+D})}function d(S,C,D){var v,p,A,B,y=x(S,C),F=x(C,D),w=x(S,D),P,T,k;return F>=y&&F>=w?(v=[C,S,D],P=v[0],T=v[1],k=v[2]):w>=F&&w>=y?(p=[S,C,D],P=p[0],T=p[1],k=p[2]):(A=[S,D,C],P=A[0],T=A[1],k=A[2]),(k.x-T.x)*(P.y-T.y)-(k.y-T.y)*(P.x-T.x)<0&&(B=[k,P],P=B[0],k=B[1]),{bottomLeft:P,topLeft:T,topRight:k}}function u(S,C,D,v){var p=(c(f(S,D,v,5))/7+c(f(S,C,v,5))/7+c(f(D,S,v,5))/7+c(f(C,S,v,5))/7)/4;if(p<1)throw new Error("Invalid module size");var A=Math.round(x(S,C)/p),B=Math.round(x(S,D)/p),y=Math.floor((A+B)/2)+7;switch(y%4){case 0:y++;break;case 2:y--;break}return{dimension:y,moduleSize:p}}function l(S,C,D,v){var p=[{x:Math.floor(S.x),y:Math.floor(S.y)}],A=Math.abs(C.y-S.y)>Math.abs(C.x-S.x),B,y,F,w;A?(B=Math.floor(S.y),y=Math.floor(S.x),F=Math.floor(C.y),w=Math.floor(C.x)):(B=Math.floor(S.x),y=Math.floor(S.y),F=Math.floor(C.x),w=Math.floor(C.y));for(var P=Math.abs(F-B),T=Math.abs(w-y),k=Math.floor(-P/2),z=B<F?1:-1,L=y<w?1:-1,J=!0,X=B,W=y;X!==F+z;X+=z){var V=A?W:X,ae=A?X:W;if(D.get(V,ae)!==J&&(J=!J,p.push({x:V,y:ae}),p.length===v+1))break;if(k+=T,k>0){if(W===w)break;W+=L,k-=P}}for(var ue=[],H=0;H<v;H++)p[H]&&p[H+1]?ue.push(x(p[H],p[H+1])):ue.push(0);return ue}function f(S,C,D,v){var p,A=C.y-S.y,B=C.x-S.x,y=l(S,C,D,Math.ceil(v/2)),F=l(S,{x:S.x-B,y:S.y-A},D,Math.ceil(v/2)),w=y.shift()+F.shift()-1;return(p=F.concat(w)).concat.apply(p,y)}function E(S,C){var D=c(S)/c(C),v=0;return C.forEach(function(p,A){v+=Math.pow(S[A]-p*D,2)}),{averageSize:D,error:v}}function g(S,C,D){try{var v=f(S,{x:-1,y:S.y},D,C.length),p=f(S,{x:S.x,y:-1},D,C.length),A={x:Math.max(0,S.x-S.y)-1,y:Math.max(0,S.y-S.x)-1},B=f(S,A,D,C.length),y={x:Math.min(D.width,S.x+S.y)+1,y:Math.min(D.height,S.y+S.x)+1},F=f(S,y,D,C.length),w=E(v,C),P=E(p,C),T=E(B,C),k=E(F,C),z=Math.sqrt(w.error*w.error+P.error*P.error+T.error*T.error+k.error*k.error),L=(w.averageSize+P.averageSize+T.averageSize+k.averageSize)/4,J=(Math.pow(w.averageSize-L,2)+Math.pow(P.averageSize-L,2)+Math.pow(T.averageSize-L,2)+Math.pow(k.averageSize-L,2))/L;return z+J}catch{return 1/0}}function h(S,C){for(var D=Math.round(C.x);S.get(D,Math.round(C.y));)D--;for(var v=Math.round(C.x);S.get(v,Math.round(C.y));)v++;for(var p=(D+v)/2,A=Math.round(C.y);S.get(Math.round(p),A);)A--;for(var B=Math.round(C.y);S.get(Math.round(p),B);)B++;var y=(A+B)/2;return{x:p,y}}function m(S){for(var C=[],D=[],v=[],p=[],A=function(V){for(var ae=0,ue=!1,H=[0,0,0,0,0],re=function(Ce){var he=S.get(Ce,V);if(he===ue)ae++;else{H=[H[1],H[2],H[3],H[4],ae],ae=1,ue=he;var we=c(H)/7,_t=Math.abs(H[0]-we)<we&&Math.abs(H[1]-we)<we&&Math.abs(H[2]-3*we)<3*we&&Math.abs(H[3]-we)<we&&Math.abs(H[4]-we)<we&&!he,Ue=c(H.slice(-3))/3,xt=Math.abs(H[2]-Ue)<Ue&&Math.abs(H[3]-Ue)<Ue&&Math.abs(H[4]-Ue)<Ue&&he;if(_t){var nt=Ce-H[3]-H[4],Xe=nt-H[2],pt={startX:Xe,endX:nt,y:V},mt=D.filter(function($){return Xe>=$.bottom.startX&&Xe<=$.bottom.endX||nt>=$.bottom.startX&&Xe<=$.bottom.endX||Xe<=$.bottom.startX&&nt>=$.bottom.endX&&H[2]/($.bottom.endX-$.bottom.startX)<o&&H[2]/($.bottom.endX-$.bottom.startX)>a});mt.length>0?mt[0].bottom=pt:D.push({top:pt,bottom:pt})}if(xt){var yt=Ce-H[4],I=yt-H[3],pt={startX:I,y:V,endX:yt},mt=p.filter(function(oe){return I>=oe.bottom.startX&&I<=oe.bottom.endX||yt>=oe.bottom.startX&&I<=oe.bottom.endX||I<=oe.bottom.startX&&yt>=oe.bottom.endX&&H[2]/(oe.bottom.endX-oe.bottom.startX)<o&&H[2]/(oe.bottom.endX-oe.bottom.startX)>a});mt.length>0?mt[0].bottom=pt:p.push({top:pt,bottom:pt})}}},ce=-1;ce<=S.width;ce++)re(ce);C.push.apply(C,D.filter(function(Ce){return Ce.bottom.y!==V&&Ce.bottom.y-Ce.top.y>=2})),D=D.filter(function(Ce){return Ce.bottom.y===V}),v.push.apply(v,p.filter(function(Ce){return Ce.bottom.y!==V})),p=p.filter(function(Ce){return Ce.bottom.y===V})},B=0;B<=S.height;B++)A(B);C.push.apply(C,D.filter(function(V){return V.bottom.y-V.top.y>=2})),v.push.apply(v,p);var y=C.filter(function(V){return V.bottom.y-V.top.y>=2}).map(function(V){var ae=(V.top.startX+V.top.endX+V.bottom.startX+V.bottom.endX)/4,ue=(V.top.y+V.bottom.y+1)/2;if(S.get(Math.round(ae),Math.round(ue))){var H=[V.top.endX-V.top.startX,V.bottom.endX-V.bottom.startX,V.bottom.y-V.top.y+1],re=c(H)/H.length,ce=g({x:Math.round(ae),y:Math.round(ue)},[1,1,3,1,1],S);return{score:ce,x:ae,y:ue,size:re}}}).filter(function(V){return!!V}).sort(function(V,ae){return V.score-ae.score}).map(function(V,ae,ue){if(ae>r)return null;var H=ue.filter(function(ce,Ce){return ae!==Ce}).map(function(ce){return{x:ce.x,y:ce.y,score:ce.score+Math.pow(ce.size-V.size,2)/V.size,size:ce.size}}).sort(function(ce,Ce){return ce.score-Ce.score});if(H.length<2)return null;var re=V.score+H[0].score+H[1].score;return{points:[V].concat(H.slice(0,2)),score:re}}).filter(function(V){return!!V}).sort(function(V,ae){return V.score-ae.score});if(y.length===0)return null;var F=d(y[0].points[0],y[0].points[1],y[0].points[2]),w=F.topRight,P=F.topLeft,T=F.bottomLeft,k=_(S,v,w,P,T),z=[];k&&z.push({alignmentPattern:{x:k.alignmentPattern.x,y:k.alignmentPattern.y},bottomLeft:{x:T.x,y:T.y},dimension:k.dimension,topLeft:{x:P.x,y:P.y},topRight:{x:w.x,y:w.y}});var L=h(S,w),J=h(S,P),X=h(S,T),W=_(S,v,L,J,X);return W&&z.push({alignmentPattern:{x:W.alignmentPattern.x,y:W.alignmentPattern.y},bottomLeft:{x:X.x,y:X.y},topLeft:{x:J.x,y:J.y},topRight:{x:L.x,y:L.y},dimension:W.dimension}),z.length===0?null:z}n.locate=m;function _(S,C,D,v,p){var A,B,y;try{A=u(v,D,p,S),B=A.dimension,y=A.moduleSize}catch{return null}var F={x:D.x-v.x+p.x,y:D.y-v.y+p.y},w=(x(v,p)+x(v,D))/2/y,P=1-3/w,T={x:v.x+P*(F.x-v.x),y:v.y+P*(F.y-v.y)},k=C.map(function(L){var J=(L.top.startX+L.top.endX+L.bottom.startX+L.bottom.endX)/4,X=(L.top.y+L.bottom.y+1)/2;if(S.get(Math.floor(J),Math.floor(X))){var W=[L.top.endX-L.top.startX,L.bottom.endX-L.bottom.startX,L.bottom.y-L.top.y+1];c(W)/W.length;var V=g({x:Math.floor(J),y:Math.floor(X)},[1,1,1],S),ae=V+x({x:J,y:X},T);return{x:J,y:X,score:ae}}}).filter(function(L){return!!L}).sort(function(L,J){return L.score-J.score}),z=w>=15&&k.length?k[0]:T;return{alignmentPattern:z,dimension:B}}})]).default})})(qr)),qr.exports}var l9=c9();const d9=o9(l9),Tl=["K","Q","A"],u9={K:"Kings",Q:"Queens",A:"Aces",J:"Joker"},h9=5,t0=6,vs=3;function f9(){const i=[];let e=0;for(const t of Tl)for(let n=0;n<6;n++)i.push({id:++e,rank:t});return i.push({id:++e,rank:"J"},{id:++e,rank:"J"}),i}const ra=(i,e)=>i.rank===e||i.rank==="J";class p9{constructor({players:e,R:t=ms(),starter:n=0}){this.R=t,this.players=e.map(s=>({...s,hand:[],out:!1,shots:this.newShots(),shotsTaken:0})),this.starter=n,this.round=0,this.over=!1,this.log=[]}newShots(){const e=Array(t0).fill("blank");return e[this.R.int(t0)]="ghost",e}alive(){return this.players.filter(e=>!e.out)}byId(e){return this.players.find(t=>t.id===e)}nextWithCards(e){const t=this.players.length;for(let n=1;n<=t;n++){const s=(e+n)%t,r=this.players[s];if(!r.out&&r.hand.length)return s}return-1}nextAlive(e){const t=this.players.length;for(let n=1;n<=t;n++){const s=(e+n)%t;if(!this.players[s].out)return s}return e}deal(){this.round++;const e=this.R.shuffle(f9());for(const t of this.players)t.hand=t.out?[]:e.splice(0,h9);return this.tableRank=this.R.pick(Tl),this.players[this.starter]?.out&&(this.starter=this.nextAlive(this.starter)),this.turn=this.starter,this.last=null,this.pile=0,this.phase="play",this}options(){const e=this.players[this.turn],t=this.alive().filter(s=>s!==e&&s.hand.length),n=!!this.last&&!t.length&&this.last.by!==e.id;return{canPlay:e.hand.length>0&&!n,canCall:!!this.last&&this.last.by!==e.id,mustCall:n}}play(e,t){const n=this.players[this.turn];if(this.phase!=="play"||n.id!==e)throw new Error("Not your turn");if(!this.options().canPlay)throw new Error("You must call Liar");if(!t.length||t.length>vs)throw new Error(`Play 1 to ${vs} cards`);const s=t.map(a=>n.hand.find(o=>o.id===a));if(s.some(a=>!a))throw new Error("You don’t hold that card");n.hand=n.hand.filter(a=>!t.includes(a.id)),this.last={by:e,cards:s},this.pile+=s.length;const r=this.nextWithCards(this.turn);return this.turn=r>=0?r:this.nextAlive(this.turn),{type:"play",by:e,n:s.length,left:n.hand.length}}call(e){const t=this.players[this.turn];if(this.phase!=="play"||t.id!==e)throw new Error("Not your turn");if(!this.options().canCall)throw new Error("Nothing to call");const n=this.byId(this.last.by),s=this.last.cards.some(o=>!ra(o,this.tableRank)),r=s?n:t,a={type:"call",caller:t.id,accused:n.id,cards:this.last.cards,tableRank:this.tableRank,lie:s,shooter:r.id};return Object.assign(a,this.shoot(r)),this.phase="reveal",this.starter=r.out?this.nextAlive(this.players.indexOf(r)):this.players.indexOf(r),this.alive().length<=1&&(this.over=!0,a.over=!0,a.winner=this.alive()[0]?.id),this.log.push(a),a}shoot(e){const t=e.shots.shift();return e.shotsTaken++,t==="ghost"&&(e.out=!0,e.hand=[]),{shot:t,shotsLeft:e.shots.length}}}const oc={cautious:{callAt:.62,bluff:.05,dump:1},bluffer:{callAt:.72,bluff:.45,dump:2},statistician:{callAt:.55,bluff:.12,dump:2},copycat:{callAt:.6,bluff:.2,dump:1},boss:{callAt:.52,bluff:.25,dump:2}};function xc(i,e){if(e<0||e>i)return 0;let t=1;for(let n=1;n<=e;n++)t=t*(i-e+n)/n;return t}function m9(i,e){const t=i.last.cards.length,n=e.hand.filter(c=>ra(c,i.tableRank)).length,s=20-e.hand.length-(i.pile-t),r=Math.max(0,8-n),a=xc(r,t)/Math.max(1,xc(s,t));let o=1-Math.min(1,a*2.2);return i.byId(i.last.by).hand.length===0&&(o+=.12),t===3&&(o+=.1),Math.max(0,Math.min(1,o))}function E9(i,e=i.R){const t=i.players[i.turn],n=oc[t.personality]||oc.statistician,s=i.options();if(s.mustCall)return{action:"call"};if(s.canCall){const x=m9(i,t),c=(t0-t.shots.length)*.03;if(x>n.callAt-c||!t.hand.length)return{action:"call"}}const r=t.hand.filter(x=>ra(x,i.tableRank)),a=t.hand.filter(x=>!ra(x,i.tableRank));let o;if(r.length&&!(a.length&&e()<n.bluff))o=r.slice(0,Math.min(r.length,n.dump+(e()<.3?1:0),vs)),o.sort((x,c)=>(x.rank==="J")-(c.rank==="J"));else{const x=Math.min(a.length||r.length,e()<.6?1:2);o=(a.length?a:r).slice(0,Math.max(1,x)),r.length&&e()<.5&&(o=[...o.slice(0,1),r[0]])}return{action:"play",cards:o.slice(0,vs).map(x=>x.id)}}const g9=5;class A9{constructor({mode:e,seats:t,io:n,seed:s=(Date.now()^Math.random()*1e9)>>>0,timing:r={}}){this.mode=e,this.seats=t.map(a=>({...a})),this.io=n,this.R=ms(s),this.t={think:[900,1800],ready:2e4,reveal:12e3,...r},this.timers=new Set,this.over=!1}seat(e){return this.seats.find(t=>t.id===e)}isAI(e){return this.seat(e)?.kind==="ai"}humansIn(){return this.table.players.filter(e=>!this.isAI(e.id)&&!e.out).map(e=>e.id)}humans(){return this.seats.filter(e=>e.kind!=="ai"&&!e.gone).map(e=>e.id)}later(e,t){const n=setTimeout(()=>{this.timers.delete(n),this.over||t()},e);return this.timers.add(n),n}clear(e){clearTimeout(e),this.timers.delete(e)}stop(){this.over=!0;for(const e of this.timers)clearTimeout(e);this.timers.clear()}think(){const[e,t]=this.t.think;return e+this.R()*(t-e)}start(){const e=this.seats.map(n=>({id:n.id,name:n.name,personality:n.personality||"statistician"})),t=this.R.int(e.length);this.table=this.mode==="cards"?new p9({players:e,R:this.R,starter:t}):new ua({players:e.map(n=>({...n,dice:Array.from({length:g9},()=>Dn())})),rules:{wild:!0},R:this.R,starter:t}),this.io.broadcast({t:"start",mode:this.mode,seats:this.seats.map(({id:n,name:s,look:r,kind:a,personality:o})=>({id:n,name:s,look:r,ai:a==="ai",personality:o}))}),this.nextRound()}dropToAI(e){const t=this.seat(e);if(!t||t.kind==="ai")return;t.kind="ai",t.gone=!0,t.personality=t.personality||"statistician";const n=this.table?.players.find(s=>s.id===e);n&&(n.personality="statistician"),this.io.broadcast({t:"note",text:`${t.name} left. An AI regular takes their seat.`}),this.waitingReveal&&this.humansIn().every(s=>this.reveals.has(s))&&this.finishCall(),this.readyFn&&this.onReady(e),this.table&&!this.over&&this.currentId()===e&&this.turn()}currentId(){return this.table.players[this.table.turn]?.id}nextRound(){if(this.mode==="cards")return this.dealCards();const e=this.table;e.startRound(),this.reveals=new Map,this.io.broadcast({t:"round",round:e.round,counts:Object.fromEntries(e.players.map(t=>[t.id,t.dice.length])),out:e.players.filter(t=>t.out).map(t=>t.id)}),this.turn()}dealCards(){const e=this.table;e.deal(),this.io.broadcast({t:"deal",round:e.round,tableRank:e.tableRank,counts:Object.fromEntries(e.players.map(t=>[t.id,t.hand.length])),shots:Object.fromEntries(e.players.map(t=>[t.id,t.shots.length])),out:e.players.filter(t=>t.out).map(t=>t.id)});for(const t of e.players)!this.isAI(t.id)&&!t.out&&this.io.sendTo(t.id,{t:"hand",cards:t.hand});this.turn()}turn(){const e=this.table;if(this.over)return;const t=e.players[e.turn];if(this.mode==="cards"){if(e.phase!=="play")return;const n=e.options();this.io.broadcast({t:"turn",turn:t.id,last:e.last?{by:e.last.by,n:e.last.cards.length}:null,mustCall:n.mustCall,canCall:n.canCall,canPlay:n.canPlay})}else{if(e.phase!=="bidding")return;this.io.broadcast({t:"turn",turn:t.id,bid:e.bid,min:e.minBid()})}this.isAI(t.id)&&this.later(this.think(),()=>this.aiMove(t.id))}aiMove(e){if(this.currentId()!==e)return;const t=this.table;if(this.mode==="cards"){const n=E9(t,this.R);n.action==="call"?this.cardCall(e):this.cardPlay(e,n.cards)}else{const n=Ac(t,this.R);n.action==="bid"?this.diceBid(e,n.count,n.face):this.diceCall(e,n.action==="spot"?"spot":"liar")}}onAction(e,t){if(!(this.over||this.isAI(e))&&!(this.waitingReveal||this.readyFn))try{if(this.currentId()!==e)throw new Error("Not your turn");this.mode==="cards"?t.k==="play"?this.cardPlay(e,t.cards):t.k==="call"&&this.cardCall(e):t.k==="bid"?this.diceBid(e,t.count,t.face):(t.k==="liar"||t.k==="spot")&&this.diceCall(e,t.k)}catch(n){this.io.sendTo(e,{t:"error",text:n.message})}}diceBid(e,t,n){this.table.doBid(e,t,n),this.io.broadcast({t:"bid",by:e,count:t,face:n}),this.turn()}diceCall(e,t){const n=this.table;if(!n.bid)throw new Error("Nothing to challenge");if(n.players[n.turn].id!==e)throw new Error("Not your turn");this.pending={id:e,kind:t},this.waitingReveal=!0,this.io.broadcast({t:"call",by:e,kind:t,on:n.bid.by,round:n.round}),this.revealTimer=this.later(this.t.reveal,()=>this.finishCall()),this.humansIn().length||this.finishCall()}onReveal(e,t,n){this.waitingReveal&&(this.reveals.set(e,{faces:t,ok:n}),this.humansIn().every(s=>this.reveals.has(s))&&this.finishCall())}finishCall(){if(!this.waitingReveal)return;this.waitingReveal=!1,this.clear(this.revealTimer);const e=this.table,t=[];for(const a of this.humansIn()){const o=e.players.find(d=>d.id===a),x=this.reveals.get(a),c=x&&x.ok!==!1&&Array.isArray(x.faces)&&x.faces.length===o.dice.length&&x.faces.every(d=>Number.isInteger(d)&&d>=1&&d<=6);o.dice.forEach((d,u)=>{d.face=c?x.faces[u]:0}),c||t.push(a)}const n=Object.fromEntries(e.alive().map(a=>[a.id,a.dice.map(o=>o.face)])),s=e.challenge(this.pending.id,this.pending.kind),r=(({kind:a,caller:o,bidder:x,bid:c,total:d,correct:u,losers:l,gainer:f,eliminated:E,over:g})=>({kind:a,caller:o,bidder:x,bid:c,total:d,correct:u,losers:l,gainer:f,eliminated:E,over:g}))(s);if(this.io.broadcast({t:"result",res:r,dice:n,cheats:t,counts:Object.fromEntries(e.players.map(a=>[a.id,a.dice.length]))}),e.over)return this.finish(e.alive()[0]?.id);this.waitReady(()=>this.nextRound())}cardPlay(e,t){const n=this.table,s=n.play(e,t);this.io.broadcast({t:"played",by:e,n:s.n,left:s.left}),this.isAI(e)||this.io.sendTo(e,{t:"hand",cards:n.players.find(r=>r.id===e).hand}),this.turn()}cardCall(e){const t=this.table,n=t.call(e);if(this.io.broadcast({t:"called",...n,shots:Object.fromEntries(t.players.map(s=>[s.id,s.shots.length]))}),t.over)return this.finish(n.winner);this.waitReady(()=>this.nextRound())}waitReady(e){this.ready=new Set,this.readyFn=e,this.readyTimer=this.later(this.t.ready,()=>this.goReady()),this.humans().length||this.later(1500,()=>this.goReady())}onReady(e){this.readyFn&&(this.ready.add(e),this.humans().every(t=>this.ready.has(t))&&this.goReady())}goReady(){const e=this.readyFn;e&&(this.readyFn=null,this.clear(this.readyTimer),e())}finish(e){this.io.broadcast({t:"over",winner:e}),this.over=!0;for(const t of this.timers)clearTimeout(t)}}const C9=i=>(Math.round(i*10)/10).toFixed(1).replace(/\.0$/,""),_9=(i,e,t)=>i===1?e:t;function Rl(i,e,t){return t==null||!e?e?.dice.map(()=>!1)||[]:e.dice.map(n=>!(i.rules.hideSixes&&e.human&&n.face===6&&n.type!=="split")&&Sn(n,e.dice,t,i.rules.wild)>0)}function Pl(i,e,t,{bid:n=null,faceSvg:s}){if(t==null)return"";const r=x0(i,t,e),a=r.mine+r.seen,o=`You have <b>${r.mine}</b> ${s(t,18)}${r.seen?` <span style="opacity:.8">(+${r.seen} peeked)</span>`:""}`,x=`Expected on table <b>~${C9(r.expected)}</b>`;if(n&&n.face===t){const c=n.count-a,d=c<=0?'<span class="good">the bid is already true from what you see</span>':`bid needs <b>${c}</b> more from ${r.hidden} hidden ${_9(r.hidden,"die","dice")}`;return`<div class="hint">${o} · ${d}<br>${x}</div>`}return`<div class="hint">${o} · ${x}</div>`}function Ll(i,e){const t=i.faces();let n=null;for(const s of t){const r=x0(i,s,e);(!n||r.mine>n.mine||r.mine===n.mine&&s>n.face)&&(n={face:s,mine:r.mine,extra:r.expected-r.mine-r.seen})}return{count:Math.max(1,n.mine+Math.floor(n.extra*.5)),face:n.face}}function kl(i){const e=i.bid;if(!e)return{more:null,higher:null};const t=i.rules.raiseTwo||i.frozen?2:1,n={count:e.count+t,face:e.face},s=i.faces().find(a=>a>e.face),r=s&&t===1?{count:e.count,face:s}:null;return{more:i.checkBid(n.count,n.face)?null:n,higher:r&&!i.checkBid(r.count,r.face)?r:null}}function v9(i,e,{faceSvg:t,cards:n=!1}={}){if(!i||!i.players?.length)return"";const s=l=>l.id===e?"You":l.name,r=l=>i.players.find(f=>f.id===l);let a="";if(!n){const l=(i.bids||[]).slice(-6),f=(i.bids||[]).length-l.length;a=`<div class="hist">${l.length?(f?'<span class="more">…</span>':"")+l.map((E,g)=>`<span class="hb ${E.by===e?"me":""} ${g===l.length-1?"last":""}">${s(r(E.by)||{id:E.by,name:E.by})} <b>${E.count}×</b>${t(E.face,16)}</span>`).join("<i>›</i>"):'<span class="none">No bids yet this round</span>'}</div>`}const o=i.players.length,x=Math.max(0,i.players.findIndex(l=>l.id===e)),c=Array.from({length:o},(l,f)=>i.players[(x+f)%o]).filter(l=>!l.out),d=i.phase==="bidding"?i.players[i.turn]?.id:null,u=`<div class="order"><span class="lbl">Turn</span>${c.map(l=>`<span class="op ${l.id===d?"now":""}">${l.id===d?"▶ ":""}${s(l)}</span>`).join("<i>→</i>")}<i class="loop">↺</i></div>`;return a+u}function Il(i,{meId:e,nameOf:t,faceSvg:n,wild:s}){const r=h=>h===e?"You":t(h),a=(h,m,_)=>h===e?m:_,{count:o,face:x}=i.bid,d=`${(i.perPlayer||[]).map(h=>`${r(h.id)} <b>${h.n}</b>`).join(" · ")} = <b>${i.total}</b> × ${n(x,20)} <span style="opacity:.75">(bid ${o}${s?", 1s wild":""})</span>`,u=r(i.caller),l=r(i.bidder),f=h=>h===e?"you":t(h),E=h=>`${a(h,"lose","loses")} a die`;let g;return i.kind==="liar"?g=i.correct?`${l} bid ${o}, but there ${i.total===1?"was":"were"} only ${i.total}. The bid was a lie, so ${f(i.bidder)} ${E(i.bidder)}.`:`There ${i.total===1?"was":"were"} ${i.total}, so the bid of ${o} was true. ${u} called LIAR wrongly and ${E(i.caller)}.`:g=i.correct?`Exactly ${o}! ${u} called it spot on${i.gainer?` and ${a(i.gainer,"win","wins")} a die back`:""}.`:`${u} called spot on, but there ${i.total===1?"was":"were"} ${i.total}, not exactly ${o}, so ${f(i.caller)} ${E(i.caller)}.`,i.saved&&(g=g.replace(/ (lose|loses) a die\.$/," would lose a die, but Thick Skin saved it.")),{counts:d,why:g}}let aa=[],Xs=null;function T0(i,e=[["ok","Got it","btn small"]],{quiet:t=!1,top:n=!1}={}){return n0(),new Promise(s=>{const r=document.createElement("div");r.id="coach",r.className="coach"+(t?" quiet":"")+(n?" top":""),r.innerHTML=`<div class="who">🍺</div><div class="body"><div class="txt">${i}</div>${e.length?`<div class="row">${e.map(([a,o,x])=>`<button data-co="${a}" class="${x||"btn small"}">${o}</button>`).join("")}</div>`:""}</div>`,document.body.appendChild(r),Xs={el:r,res:s};for(const a of r.querySelectorAll("[data-co]"))a.onclick=()=>{n0(a.dataset.co)}})}function n0(i="closed"){if(!Xs)return;const{el:e,res:t}=Xs;if(Xs=null,e.remove(),t(i),i!=="closed"&&aa.length){const[n]=aa.shift();T0(n)}}function In(){aa=[],n0()}const Nl="bluff-run-tips",B9=()=>{try{return JSON.parse(localStorage.getItem(Nl)||"{}")}catch{return{}}};function qs(i,e){const t=B9();if(t[i])return!1;t[i]=1;try{localStorage.setItem(Nl,JSON.stringify(t))}catch{}return Xs?aa.push([e]):T0(e),!0}const cc="bluff-run-table",lc="bluff-run-3",dc=[["Moss","cautious"],["Vex","bluffer"],["Abacus","statistician"],["Parrot","copycat"],["Juniper","statistician"],["Bramble","bluffer"],["Nettle","cautious"],["Tansy","copycat"]],Ns=4,ss={K:"KINGS",Q:"QUEENS",A:"ACES"};function D9(i){const{scene:e,$:t,on:n}=i;let s=null;const a=new URLSearchParams(location.search).has("local")?"local":"rtc";function o(I,$){const j=Fs(0,"L"),[,oe,_e]=$.match(/^(.*?)([0-9A-Z $%*+\-./:]*)$/);oe&&j.addData(oe,"Byte"),_e&&j.addData(_e,"Alphanumeric"),j.make();const Se=j.getModuleCount(),N=4,Le=Se+N*2,be=Math.max(4,Math.floor(520/Le));I.width=I.height=Le*be;const Ge=I.getContext("2d");Ge.fillStyle="#fff",Ge.fillRect(0,0,I.width,I.height),Ge.fillStyle="#000";for(let ie=0;ie<Se;ie++)for(let qe=0;qe<Se;qe++)j.isDark(ie,qe)&&Ge.fillRect((qe+N)*be,(ie+N)*be,be,be)}let x=null;async function c(I){d();const $=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"},audio:!1});I.srcObject=$,await I.play().catch(()=>{});const j=document.createElement("canvas"),oe=j.getContext("2d",{willReadFrequently:!0});let _e=!0,Se=0;x={stop:()=>{_e=!1,clearTimeout(Se),$.getTracks().forEach(Le=>Le.stop()),I.srcObject=null}};const N=await new Promise(Le=>{const be=()=>{if(_e){if(I.videoWidth){const ie=Math.round(480*I.videoHeight/I.videoWidth);j.width=480,j.height=ie,oe.drawImage(I,0,0,480,ie);const qe=d9(oe.getImageData(0,0,480,ie).data,480,ie,{inversionAttempts:"dontInvert"});if(qe&&qe.data)return navigator.vibrate?.(30),Le(qe.data)}Se=setTimeout(be,140)}};be()});return d(),N}function d(){x?.stop(),x=null}async function u(){try{(await navigator.mediaDevices.getUserMedia({video:!0})).getTracks().forEach(I=>I.stop())}catch{}}async function l(I){try{await navigator.clipboard.writeText(I),i.toast("Code copied")}catch{prompt("Copy this code",I)}}const f=()=>i.avatar()||Hi,E=()=>Ii[f().species].name;function g(){y(),i.showScreen(`
      <h2 style="margin:10px 0 0;font:400 48px var(--head);text-align:center">Play with friends</h2>
      <p style="text-align:center;color:var(--soft);margin:0">Up to 4 phones at one table. Pair by scanning QR codes: no internet needed, just the same Wi-Fi or one phone’s hotspot.</p>
      <button class="btn" id="mp-host">Host a table</button>
      <button class="btn ghost" id="mp-join">Join a table</button>
      <button class="link" id="mp-back">Back</button>`),n("#mp-host",h),n("#mp-join",()=>p()),n("#mp-back",i.title)}async function h(){const I=to.host({game:cc,build:lc,name:E(),maxPlayers:Ns,transport:a});s={room:I,me:"s0",hostSide:!0,mode:"dice",aiFill:!0,players:new Map([["s0",{id:"s0",name:E(),look:f()}]])};let $=null;const j=()=>{const Le=[...s.players.values()];i.showScreen(`
        <h2 style="margin:0;font:400 44px var(--head);text-align:center">Your table</h2>
        <div class="card"><span class="tagline">Game</span>
          <div class="choices"><button class="choice ${s.mode==="dice"?"on":""}" data-mode="dice">🎲 Liar’s dice</button><button class="choice ${s.mode==="cards"?"on":""}" data-mode="cards">🃏 Liar’s cards</button></div>
          <label class="row" style="gap:8px"><input type="checkbox" id="mp-ai" ${s.aiFill?"checked":""} style="width:22px;height:22px"> Fill empty seats with AI regulars</label>
        </div>
        <div class="card"><span class="tagline">At the table (${Le.length}/${Ns})</span>
          <div class="kit">${Le.map(be=>`<span class="pill"><img src="${Qn(be.look,64)}" width="28" height="28" style="border-radius:50%">${be.name}${be.id==="s0"?" (you)":""}</span>`).join("")}</div></div>
        ${Le.length<Ns?`<div class="card" id="mp-invite">
          <span class="tagline">Invite a phone</span>
          <p>Scan this with their phone’s camera. It opens Bluff Run there. Already in the game? Play with friends → Join, then scan.</p>
          <div style="background:#fff;border-radius:12px;padding:8px"><canvas id="mp-qr" style="width:100%;image-rendering:pixelated"></canvas></div>
          <div class="row"><button class="btn small ghost" id="mp-copy" style="flex:1">Copy code</button><button class="btn small" id="mp-scan" style="flex:1">Scan their reply</button></div>
          <div class="scanner-box" id="mp-scanbox" hidden><video playsinline muted style="width:100%;border-radius:12px"></video><button class="btn small ghost" id="mp-scanstop" style="width:100%;margin-top:6px">Cancel</button></div>
          <button class="link" id="mp-paste-t">Paste their code instead</button>
          <div id="mp-paste" hidden><textarea id="mp-paste-text" placeholder="Paste their reply code" style="width:100%;min-height:70px;border-radius:10px;background:#120a06;color:var(--ink);border:1px solid var(--line);padding:8px"></textarea><button class="btn small" id="mp-paste-go" style="width:100%;margin-top:6px">Connect</button></div>
          <p class="msg" id="mp-status"></p>
        </div>`:""}
        <button class="btn" id="mp-start" ${Le.length<2&&!s.aiFill?"disabled":""}>Start · ${s.mode==="cards"?"cards":"dice"}</button>
        <button class="link" id="mp-leave">Close the table</button>`);for(const be of document.querySelectorAll("[data-mode]"))n(be,()=>{s.mode=be.dataset.mode,j()});t("#mp-ai").onchange=be=>{s.aiFill=be.target.checked,j()},n("#mp-leave",g),n("#mp-start",()=>C()),$&&t("#mp-qr")&&(o(t("#mp-qr"),$.qr),Se())},oe=(Le,be)=>{const Ge=t("#mp-status");Ge&&(Ge.textContent=Le||"",Ge.classList.toggle("err",!!be))},_e=async Le=>{oe("Connecting…");try{await $.accept(Le),oe("Connected. Checking the codes…")}catch(be){oe(/same Wi-Fi/.test(be.message)?"No connection. Put both phones on the same Wi-Fi, or turn on this phone’s hotspot and have them join it. Then try again.":be.message,!0),N()}},Se=()=>{n("#mp-copy",()=>l($.text)),n("#mp-paste-t",()=>{t("#mp-paste").hidden=!t("#mp-paste").hidden}),n("#mp-paste-go",()=>_e(t("#mp-paste-text").value)),n("#mp-scan",async()=>{t("#mp-scanbox").hidden=!1;try{const Le=await c(t("#mp-scanbox video"));t("#mp-scanbox").hidden=!0,_e(Le)}catch{t("#mp-scanbox").hidden=!0,t("#mp-paste").hidden=!1,oe("Camera not available. Paste their code instead.",!0)}}),n("#mp-scanstop",()=>{d(),t("#mp-scanbox").hidden=!0})},N=async()=>{$?.cancel?.(),$=s.players.size<Ns?await I.invite():null,s.invite=$,j()};I.on("request",Le=>{const be=i.modal(`<h2>Check both phones</h2><p>Their phone should show the same four pictures:</p><div style="font-size:40px;text-align:center;letter-spacing:6px">${Le.emoji}</div>`,[["No","btn ghost",Ge=>{Ge(),Le.reject(),N()}],["They match","btn",Ge=>{Ge(),Le.admit()}]]);i.FAST&&setTimeout(()=>be.querySelector(".btn:not(.ghost)")?.click(),50)}),I.on("joined",()=>{oe("Joined!")}),I.on("message",(Le,be)=>{const Ge="s"+Le;be?.t==="hello"?(s.players.set(Ge,{id:Ge,name:m(be.name),look:be.look}),_(),N(),tt.good()):S(Ge,be)}),I.on("lost",Le=>{const be="s"+Le;s.host?s.host.dropToAI(be):(s.players.delete(be),_(),j())}),I.on("reveal",(Le,be,Ge,ie)=>{const qe="s"+Le;s.verified[qe]=ie,s.host?.onReveal(qe,Ge,ie)}),s.verified={},a==="rtc"&&await u(),await N()}const m=I=>{const $=[...s.players.values()].map(_e=>_e.name);let j=I,oe=2;for(;$.includes(j);)j=`${I} ${oe++}`;return j};function _(){s.room.broadcast({t:"lobby",mode:s.mode,players:[...s.players.values()]})}function S(I,$){$&&($.t==="act"?s.host?.onAction(I,$.a):$.t==="ready"?s.host?.onReady(I):$.t==="emote"&&(i.showEmote(I,$.key),v($.key)))}function C(){const I=[...s.players.values()].map($=>({id:$.id,name:$.name,look:$.look,kind:$.id===s.me?"local":"remote"}));if(s.aiFill){const $=[...dc].sort(()=>Math.random()-.5);let j=0;for(;I.length<Ns;){const[oe,_e]=$[j++];I.push({id:"ai"+j,name:oe,look:vi[oe],kind:"ai",personality:_e})}}if(I.length<2)return i.toast("Invite a phone or turn on AI regulars");s.invite?.cancel?.(),D(I)}function D(I){const $=s.room;s.seats=I,s.queue=Promise.resolve();const j={broadcast:oe=>{$?.broadcast(oe),w(oe)},sendTo:(oe,_e)=>{oe===s.me?w(_e):$?.send(+oe.slice(1),_e)}};s.host=new A9({mode:s.mode,seats:I,io:j,timing:i.FAST?{think:[80,160],ready:4e3,reveal:6e3}:{}}),s.api={act:oe=>s.host.onAction(s.me,oe),ready:()=>s.host.onReady(s.me),commit:(oe,_e)=>$?.commit("r"+oe,_e),reveal:(oe,_e)=>{try{$?.reveal("r"+oe)}catch{}s.host.onReveal(s.me,_e,!0)},emote:oe=>{$?.broadcast({t:"emote",by:s.me,key:oe}),v(oe)}},s.host.start()}function v(I){if(!s?.host)return;const $={cautious:["hmm","shock","eyes"],bluffer:["smirk","roll","lol"],statistician:["hmm","roll","eyes"],copycat:null};s.seats.filter(j=>j.kind==="ai").forEach((j,oe)=>{if(Math.random()>.45)return;const _e=$[j.personality],Se=_e?_e[Math.floor(Math.random()*_e.length)]:I;setTimeout(()=>{s?.room?.broadcast({t:"emote",by:j.id,key:Se}),i.showEmote(j.id,Se)},700+oe*450+Math.random()*400)})}async function p(I){const $=to.guest({game:cc,build:lc,name:E(),transport:a});s={room:$,hostSide:!1,verified:{},queue:Promise.resolve()},i.showScreen(`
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
      <button class="link" id="j-back">Back</button>`);const j=(_e,Se)=>{t("#j-status").textContent=_e||"",t("#j-status").classList.toggle("err",!!Se)};n("#j-back",g),n("#j-paste-t",()=>{t("#j-paste").hidden=!t("#j-paste").hidden});const oe=async _e=>{d(),j("Preparing your reply…");try{const Se=await $.answer(_e);return s.reply=Se,t("#j-scan").hidden=!0,t("#j-reply").hidden=!1,o(t("#j-qr"),Se.qr),n("#j-copy",()=>l(Se.text)),j(""),!0}catch(Se){j(Se.message||"That code didn’t work.",!0)}};if(n("#j-paste-go",()=>oe(t("#j-paste-text").value)),$.on("paired",_e=>{t("#j-reply").hidden=!0,t("#j-check").hidden=!1,t("#j-emoji").textContent=_e}),$.on("rejected",_e=>j({version:"This phone has a different version of Bluff Run. Reload it on both phones.",full:"That table is full.",declined:"The host said the codes didn’t match."}[_e]||"Could not join.",!0)),$.on("welcome",_e=>{s.me="s"+_e.seat,$.send($.hostSeat,{t:"hello",name:E(),look:f()}),A()}),$.on("message",(_e,Se)=>{Se?.t==="emote"?Se.by!==s.me&&i.showEmote(Se.by,Se.key):Se?.t==="lobby"?A(Se):w(Se)}),$.on("reveal",(_e,Se,N,Le)=>{s.verified["s"+_e]=Le}),$.on("closed",()=>B()),$.on("host-changed",()=>B()),s.api={act:_e=>$.send($.hostSeat,{t:"act",a:_e}),ready:()=>$.send($.hostSeat,{t:"ready"}),commit:(_e,Se)=>$.commit("r"+_e,Se),reveal:_e=>{try{$.reveal("r"+_e)}catch{}},emote:_e=>$.broadcast({t:"emote",by:s.me,key:_e})},!(I&&await oe(I)))try{const _e=await c(document.querySelector("#j-scan video"));oe(_e)}catch{t("#j-paste").hidden=!1,j("Camera not available. Paste the host’s code instead.",!0)}}function A(I){if(s.started)return;const $=I?.players||[];i.showScreen(`<h2 style="margin:10px 0 0;font:400 44px var(--head);text-align:center">You’re in</h2>
      <div class="card"><span class="tagline">${I?I.mode==="cards"?"Liar’s cards":"Liar’s dice":"Waiting for the host"}</span>
      <div class="kit">${$.map(j=>`<span class="pill"><img src="${Qn(j.look,64)}" width="28" height="28" style="border-radius:50%">${j.name}${j.id===s.me?" (you)":""}</span>`).join("")}</div>
      <p>Waiting for the host to start…</p></div><button class="link" id="g-leave">Leave</button>`),n("#g-leave",g)}function B(){!s||s.hostSide||s.finished||i.modal("<h2>The host left</h2><p>This table has closed.</p>",[["Back","btn",I=>{I(),g()}]])}function y(){d(),s?.host&&s.host.stop(),s?.invite?.cancel?.(),s?.room&&!s.room.closed&&s.room.leave(),s=null}function F(){y(),s={room:null,me:"you",hostSide:!0,mode:"cards",verified:{}};const I=[...dc].sort(()=>Math.random()-.5).slice(0,3);D([{id:"you",name:"You",look:f(),kind:"local"},...I.map(([$,j],oe)=>({id:"ai"+oe,name:$,look:vi[$],kind:"ai",personality:j}))])}function w(I){s&&(s.queue=s.queue.then(()=>J(I)).catch($=>console.error("[bluff-run view]",$)))}const P=()=>i.table(),T=I=>P().players.findIndex($=>$.id===I),k=I=>I===s.me?"You":P().players.find($=>$.id===I)?.name||I,z=(I,$,j)=>I===s.me?$:j,L=(I,$)=>Array.from({length:$},(j,oe)=>({id:`${I}-${oe}-${Math.random().toString(36).slice(2,6)}`,type:"standard",face:1}));async function J(I){switch(I.t){case"start":return X(I);case"round":return ae(I);case"turn":return ue(I);case"bid":return Ce(I);case"call":return he(I);case"result":return we(I);case"deal":return Ue(I);case"hand":s.hand=I.cards,s.myTurn&&nt();return;case"played":return Xe(I);case"called":return pt(I);case"over":return mt(I);case"error":i.toast(I.text),s.turnInfo?.turn===s.me&&P().phase==="bidding"&&(s.myTurn=!0,s.mode==="cards"?nt():ce());return;case"note":i.toast(I.text,3e3);return}}function X(I){s.started=!0,s.mode=I.mode,s.seats=I.seats;const $=I.seats,j=Math.max(0,$.findIndex(Se=>Se.id===s.me)),oe=[...$.slice(j),...$.slice(0,j)],_e=new ua({players:oe.map(Se=>({id:Se.id,name:Se.id===s.me?"You":Se.name,human:Se.id===s.me,personality:Se.personality||(Se.ai?"statistician":"player"),ai:Se.ai,dice:[]})),rules:{wild:!0},R:ms(1)});Object.assign(_e,{phase:"wait",turn:0,bid:null,bids:[],frozen:!1,known:new Map,rf:{},round:0,cards:I.mode==="cards"}),i.resetDiceHud(),document.body.classList.remove("full"),i.setTable(_e,{multi:!0}),s.looks=Object.fromEntries(I.seats.map(Se=>[Se.id,Se.look])),e.setup(_e,{looks:s.looks}),e.cardMode(I.mode==="cards"),i.hideScreen(),e.resize(),e.setView("seat",0),i.buildTags(),W(),i.panel(`<div class="center"><p style="font:400 30px var(--head)">${I.mode==="cards"?"Liar’s cards":"Liar’s dice"}</p><p style="color:var(--soft)">${I.seats.length} at the table</p></div>`)}function W(){const I=P(),$=I.players.find(j=>j.id===s.me);t("#hud").innerHTML=`<span class="me" style="background-image:url(${Qn(f(),96)})"></span>
      <span class="pill">${s.mode==="cards"?"🃏 Cards":"🎲 Dice"} · round ${I.round||1}</span>
      ${s.mode==="cards"&&s.tableRank?`<span class="pill gold">${ss[s.tableRank]}</span>`:""}
      ${s.mode==="cards"&&$?`<span class="pill red">🌶️ ${$.shots??6}</span>`:""}
      ${s.mode==="dice"&&$&&I.round?i.diceHud($.dice.length):""}
      <button class="pill" id="mp-quit" style="margin-left:auto">Leave</button>`,n("#mp-quit",()=>i.modal("<h2>Leave the table?</h2>",[["Stay","btn ghost",j=>j()],["Leave","btn red",j=>{j(),V()}]]))}function V(){y(),i.setTable(null),i.title()}async function ae(I){const $=P();$.round=I.round,$.phase="bidding",$.bid=null,$.bids=[],$.frozen=!1;for(const oe of $.players)oe.out=I.out.includes(oe.id),oe.dice=oe.out?[]:L(oe.id,I.counts[oe.id]);t("#tags").classList.remove("revealing"),i.clearBubbles(),e.setView("seat");const j=$.players.find(oe=>oe.id===s.me);j&&!j.out?(s.myFaces=j.dice.map(()=>1+crypto.getRandomValues(new Uint32Array(1))[0]%6),j.dice.forEach((oe,_e)=>{oe.face=s.myFaces[_e]}),s.api.commit(I.round,s.myFaces)):s.myFaces=null,i.updateTags(),W(),i.panel('<div class="center"><p>Rolling…</p></div>'),tt.rattle(),await e.roll($),tt.thud()}function ue(I){const $=P();$.turn=Math.max(0,T(I.turn)),s.mode==="dice"&&($.bid=I.bid?{...I.bid}:null),s.turnInfo=I,s.myTurn=I.turn===s.me;for(const j of $.players){const oe=e.character(j.id);oe&&(oe.thinking=j.id===I.turn)}if(i.updateTags(),s.mode==="cards")return nt();s.myTurn?(s.pick=$.bid?{...I.min}:Ll($,s.me),s.pick.touched=!1,ce()):i.panel(`${H()}<div class="center"><p style="color:var(--soft)">${k(I.turn)} ${z(I.turn,"are","is")} thinking…</p></div>`)}function H(){const I=P().bid;return I?`<div class="bidline">${z(I.by,"You bid",k(I.by)+" bids")} <b>${I.count} ×</b> ${i.faceSvg(I.face,28)}</div>`:'<div class="bidline">No bid yet</div>'}function re(I,$="…"){s.myTurn&&(s.myTurn=!1,s.api.act(I),s.mode==="cards"?nt():(e.markMine(P(),null),i.panel(`${H()}<div class="center"><p style="color:var(--soft)">${$}</p></div>`)))}function ce(){if(!s.myTurn)return;const I=P(),$=s.pick,j=I.checkBid($.count,$.face),oe=I.bid,_e=oe&&!$.touched?oe.face:$.face,Se=Rl(I,I.human,_e),N=kl(I);e.markMine(I,_e),i.panel(`${H()}
      ${Pl(I,s.me,_e,{bid:oe&&_e===oe.face?oe:null,faceSvg:i.faceSvg})}
      <div class="mydice">${I.human.dice.map((be,Ge)=>`<button class="${Se[Ge]?"lit":""}" tabindex="-1">${i.dieSvg(be,40)}</button>`).join("")}</div>
      <div class="picker"><div class="count"><button id="minus">−</button><span class="n">${$.count}</span><button id="plus">+</button></div>
      <div class="faces">${I.faces().map(be=>`<button data-f="${be}" class="${be===$.face?"sel":""}">${i.faceSvg(be,30)}</button>`).join("")}</div></div>
      ${oe?`<div class="quick"><button id="q-more" ${N.more?"":"disabled"}>+1 count${N.more?` · ${N.more.count}×${i.faceSvg(N.more.face,16)}`:""}</button><button id="q-higher" ${N.higher?"":"disabled"}>Same count, higher face${N.higher?` · ${N.higher.count}×${i.faceSvg(N.higher.face,16)}`:""}</button></div>`:""}
      <div class="msg ${j?"err":"tipmsg"}">${j||(oe?"Think there are fewer? Call LIAR. Otherwise, bid higher.":"You open: guess how many of one face are under all the cups.")}</div>
      <div class="actions"><button class="btn" id="bid" ${j?"disabled":""}>Bid ${$.count} × ${$.face}</button>
      <button class="btn red" id="liar" ${oe?"":"disabled"}>LIAR</button><button class="btn felt" id="spot" ${oe?"":"disabled"}>SPOT ON</button></div>`);const Le=(be,Ge=!0)=>{s.pick={...be,touched:Ge},ce()};n("#minus",()=>Le({...$,count:Math.max(1,$.count-1)},$.touched)),n("#plus",()=>Le({...$,count:Math.min(I.totalDice()*2,$.count+1)},$.touched));for(const be of document.querySelectorAll("[data-f]"))n(be,()=>Le({...$,face:+be.dataset.f}));n("#q-more",()=>N.more&&Le(N.more)),n("#q-higher",()=>N.higher&&Le(N.higher)),n("#bid",()=>re({k:"bid",count:$.count,face:$.face})),n("#liar",()=>re({k:"liar"},"Calling…")),n("#spot",()=>re({k:"spot"},"Calling…"))}async function Ce(I){const $=P();$.bid={count:I.count,face:I.face,by:I.by},$.bids.push({...$.bid}),tt.bid(),I.by!==s.me&&(i.bubble(I.by,`${I.count} × ${i.faceSvg(I.face,22)}`),e.character(I.by)?.tapBid(e)),i.updateTags()}async function he(I){s.myTurn=!1,P().phase="reveal",e.markMine(P(),null),i.updateTags(),i.clearBubbles(),i.stamp(I.kind),tt.liar(),I.by!==s.me?(i.bubble(I.by,I.kind==="liar"?"LIAR!":"SPOT ON!",I.kind),e.character(I.by)?.slam(e)):e.shake(.3),i.panel(`${H()}<div class="center"><p>Everyone shows their dice…</p></div>`);const $=P().players.find(j=>j.id===s.me);$&&!$.out&&s.myFaces&&s.api.reveal(I.round,s.myFaces),await i.pause(700)}async function we(I){const $=P(),j=I.res,oe=j.bid.face;for(const ie of $.players){const qe=I.dice[ie.id];if(!qe)continue;ie.dice=qe.map((He,R)=>({id:`${ie.id}-r${$.round}-${R}`,type:"standard",face:He}));const Ne=e.seat(ie.id);Ne&&e.buildDice(Ne,ie.dice)}t("#tags").classList.add("revealing"),await e.setView("top"),await e.reveal($,{shattered:[]},(ie,qe)=>{const Ne=e.seat(qe);return Sn(ie,Ne.meshes.map(He=>He.userData.die),oe,!0)});const _e=$.players.filter(ie=>I.dice[ie.id]).map(ie=>({id:ie.id,n:ie.dice.reduce((qe,Ne)=>qe+Sn(Ne,ie.dice,oe,!0),0)})),Se=Il({...j,perPlayer:_e},{meId:s.me,nameOf:ie=>k(ie),faceSvg:i.faceSvg,wild:!0}),N=[Se.counts,Se.why+(j.losers.length?" 🌶️":"")];j.eliminated===s.me?N.push('<b style="color:var(--red)">You’re out of dice.</b> You can watch the rest of the game.'):j.eliminated&&N.push(`${k(j.eliminated)} is out!`);for(const ie of I.cheats||[])N.push(`⚠️ ${k(ie)}’s dice didn’t match ${z(ie,"your","their")} sealed roll, so they counted for nothing.`);const Le=Object.keys(s.verified||{}).length,be=j.kind==="liar"?`${k(j.caller)} ${z(j.caller,"were","was")} ${j.correct?"right":"wrong"}!`:j.correct?"Spot on!":"Not spot on",Ge=j.losers.includes(s.me);i.panel(`<div class="result center"><h3 style="color:${Ge?"var(--red)":"var(--teal)"}">${be}</h3>
      ${N.map(ie=>`<p class="bidline small" style="min-height:0">${ie}</p>`).join("")}
      ${s.room?`<p class="msg">🔒 ${Le?"Sealed rolls checked on this phone":"Rolls were sealed before bidding"}</p>`:""}
      <button class="btn" id="ready" style="min-width:60%">Ready</button></div>`);for(const ie of j.losers){const qe=e.character(ie);qe?qe.drink(e):i.flash();const He=e.seat(ie)?.meshes.at(-1)?.userData.die;He&&e.loseDie(ie,He)}Ge?tt.bad():tt.good();for(const ie of $.players){const qe=I.counts[ie.id];ie.dice=L(ie.id,qe),ie.out=qe===0}i.updateTags(),W(),_t()}function _t(){let I=!1;const $=()=>{if(I)return;I=!0,s.api.ready();const j=t("#ready");j&&(j.disabled=!0,j.textContent="Waiting for the others…")};n("#ready",$),i.FAST&&setTimeout($,300)}async function Ue(I){const $=P();$.round=I.round,$.phase="bidding",s.tableRank=I.tableRank,s.hand=[],s.sel=new Set,s.myTurn=!1;for(const j of $.players)j.out=I.out.includes(j.id),j.shots=I.shots[j.id],j.dice=L(j.id,I.counts[j.id]);t("#tags").classList.remove("revealing"),i.clearBubbles(),e.setView("seat"),e.dealCards(I.counts,I.tableRank),tt.rattle(),i.updateTags(),W(),i.toast(`This round: ${ss[I.tableRank]}`,2200),await i.pause(400)}const xt=(I,$)=>`<button class="pcard ${$?"sel":""} r${I.rank}" data-c="${I.id}"><b>${I.rank==="J"?"★":I.rank}</b><small>${u9[I.rank]}</small></button>`;function nt(){const I=P(),$=s.turnInfo||{},j=$.last?`${z($.last.by,"You",k($.last.by))} played <b>${$.last.n}</b> card${$.last.n>1?"s":""} as ${ss[s.tableRank]?.toLowerCase()}`:"No cards played yet",oe=I.players.find(N=>N.id===s.me),_e=(s.hand||[]).map(N=>xt(N,s.sel?.has(N.id))).join("")||'<span class="tagline">No cards left</span>';if(!s.myTurn){i.panel(`<div class="bidline">${j}</div><div class="hand">${_e}</div>
        <div class="center"><p style="color:var(--soft)">${oe?.out?"You’re out. Watching…":$.turn===s.me?"…":`${k($.turn)} is thinking…`}</p></div>`);return}const Se=s.sel.size;i.panel(`<div class="bidline">${j}</div>
      <div class="msg">${$.mustCall?"Nobody else has cards: you have to call LIAR.":`Play 1–${vs} cards face down as <b style="color:var(--brass)">${ss[s.tableRank]}</b>. Jokers are always true.`}</div>
      <div class="hand pick">${_e}</div>
      <div class="actions" style="grid-template-columns:1.4fr 1fr">
        <button class="btn" id="cplay" ${!$.canPlay||!Se?"disabled":""}>Play ${Se||""} as ${ss[s.tableRank]?.toLowerCase()}</button>
        <button class="btn red" id="ccall" ${$.canCall?"":"disabled"}>LIAR!</button></div>`);for(const N of document.querySelectorAll(".hand.pick .pcard"))n(N,()=>{const Le=+N.dataset.c;s.sel.has(Le)?s.sel.delete(Le):s.sel.size<vs&&s.sel.add(Le),nt()});n("#cplay",()=>{const N=[...s.sel];N.length&&(s.sel=new Set,re({k:"play",cards:N}))}),n("#ccall",()=>re({k:"call"}))}async function Xe(I){const j=P().players.find(oe=>oe.id===I.by);j&&(j.dice=L(j.id,I.left)),tt.bid(),I.by!==s.me&&(i.bubble(I.by,`${I.n} × ${ss[s.tableRank]?.slice(0,-1)}`),e.character(I.by)?.tapBid(e)),i.updateTags(),await e.playCards(I.by,I.n)}async function pt(I){const $=P();s.myTurn=!1,$.phase="reveal",i.updateTags(),i.clearBubbles(),i.stamp("liar"),tt.liar(),I.caller!==s.me?(i.bubble(I.caller,`LIAR, ${I.accused===s.me?"you":k(I.accused)}!`,"liar"),e.character(I.caller)?.slam(e)):e.shake(.3),await i.pause(800),await e.revealPlay(I.cards,I.tableRank,I.lie);const j=I.shooter,oe=[`${z(I.accused,"Your",k(I.accused)+"’s")} cards: ${I.cards.map(Le=>`<span class="mini r${Le.rank}">${Le.rank==="J"?"★":Le.rank}</span>`).join(" ")}`,I.lie?`${z(I.accused,"You were","That was")} a lie! ${k(j)} ${z(j,"take","takes")} a shot.`:`All true! ${k(j)} ${z(j,"take","takes")} a shot for the wrong call.`];i.panel(`<div class="result center"><h3 style="color:${I.lie?"var(--red)":"var(--teal)"}">${I.lie?"Caught lying!":"Honest play!"}</h3>${oe.map(Le=>`<p class="bidline" style="min-height:0">${Le}</p>`).join("")}
      <p id="shotline" class="bidline" style="min-height:0">🌶️ …</p><button class="btn" id="ready" style="min-width:60%" hidden>Ready</button></div>`);const _e=e.character(j);_e?await _e.drink(e):await i.pause(900);const Se=I.shot==="ghost";Se?(_e?_e.slump(e):i.flash(),tt.bad()):_e||navigator.vibrate?.(30),Se||tt.good();const N=$.players.find(Le=>Le.id===j);N&&(N.shots=I.shotsLeft,Se&&(N.out=!0,N.dice=[])),t("#shotline").innerHTML=Se?`<b style="color:var(--red)">GHOST PEPPER!</b> ${k(j)} ${z(j,"are","is")} out.`:`Just hot sauce. ${k(j)} ${z(j,"have","has")} ${I.shotsLeft} shot${I.shotsLeft===1?"":"s"} left, and one is a ghost pepper.`,i.updateTags(),W(),I.over||(t("#ready").hidden=!1,_t())}async function mt(I){s.finished=!0,await i.pause(1600);const $=I.winner===s.me,j=s.looks?.[I.winner]||Hi;$?tt.win():tt.bad(),i.showScreen(`<div class="logo" style="font-size:72px;margin-top:20px">${$?"YOU<br><span>WIN</span>":"GAME<br><span>OVER</span>"}</div>
      <div class="card" style="align-items:center;text-align:center"><img src="${Qn(j,160)}" width="120" height="120" style="border-radius:50%;border:3px solid var(--brass)">
      <h2>${$?"Last one standing":`${k(I.winner)} wins`}</h2></div>
      ${s.hostSide?'<button class="btn" id="again">Play again</button>':'<p style="text-align:center;color:var(--soft)">Waiting for the host to start another game…</p>'}
      <button class="link" id="done">Leave the table</button>`),n("#again",()=>{s.finished=!1,s.queue=Promise.resolve(),D(s.seats.map(oe=>({...oe,kind:oe.kind==="ai"||oe.gone?"ai":oe.kind})))}),n("#done",V)}const yt=to.openedInvite();return{menu:g,soloCards:F,invited:yt,accept:()=>p(yt),get mp(){return s},quit:V,sendEmote:I=>s?.api?.emote(I),active:()=>!!s?.started}}const i0="bluff-run-learned",y9=[{starter:"you",faces:{you:[5,5,1],moss:[5,3,2]}},{starter:"moss",faces:{you:[2,4,4],moss:[6,3,2]}}],hi=i=>["no","one","two","three","four","five","six","seven","eight","nine","ten"][i]??String(i);function M9(i,{after:e,replay:t=!1}){const{faceSvg:n}=i,s=(l,f=20)=>`<span class="ic">${n(l,f)}</span>`;let r=null,a=!0,o=!1;const x=["skip","Skip tutorial","link"],c=(l,f=[x],E)=>T0(l,f,E).then(g=>(g==="skip"&&u(),g));function d(l){const f=r.human,E=r.rules.wild&&l!==1,g=f.dice.filter(_=>_.face===l).length,h=E?f.dice.filter(_=>_.face===1).length:0,m=[];return g&&m.push(`${hi(g)} ${g===1?l:l+"s"}`),h&&m.push(`${h===1?"a 1":hi(h)+" 1s"} (wild)`),m.length?m.join(" and "):`no ${l}s and no 1s`}function u(){if(!o){o=!0;try{localStorage.setItem(i0,"1")}catch{}In(),i.abort(),e()}}return{get active(){return!o},skip:u,makeTable(){return r=new ua({players:[{id:"you",name:"You",human:!0,dice:[Dn(),Dn(),Dn()],charms:[]},{id:"moss",name:"Moss",personality:"rookie",dice:[Dn(),Dn(),Dn()]}],rules:{wild:!0,noSpot:!0},R:i.R,starter:0,script:y9}),r.learning=!0,r},onRollPrompt(){r.round===1?c("Welcome to the tavern! Everyone shakes their dice under a cup. Tap <b>Roll</b>."):r.round===2?c("New round, fresh dice. Moss opens this time. Tap <b>Roll</b>."):In()},async afterRoll(){r.round===1&&await c(`These are <b>your dice</b>, on the table and below. Only you can see them. Moss has ${hi(r.players[1].dice.length)} dice hidden under that cup, and can't see yours either.`,[["next","Next ›","btn small"],x],{top:!0})},humanPick(){return r.round===1&&!r.bid?{count:3,face:5}:null},onHumanTurn(){const l=r.bid;if(r.round===1&&!l)return c(`Bid how many ${s(5)} are under <b>ALL</b> the cups together, yours and Moss's. <b>1s are wild</b> and count as any face. You hold ${d(5)}, so <b>3 × 5</b> is safe. Tap <b>Bid</b>.`);if(l&&l.by!=="you"&&r.round<=2){const f=x0(r,l.face,"you"),E=l.count-f.mine,g=l.by==="moss"?"Moss":l.by,h=`${g} bid <b>${l.count} × ${l.face}</b>. You see ${d(l.face)}`;if(E<=0)return c(`${h}, so the bid is already true. Don't call LIAR: raise instead.`);if(E>f.hidden)return c(`${h}. ${g} only has ${hi(f.hidden)} ${f.hidden===1?"die":"dice"}, so ${l.count} is impossible. Call <b>LIAR</b>!`);const m=Math.round(100*j0(f.hidden,E,r.rules.wild&&l.face!==1?1/3:1/6));return r.round===1?c(`${h}, so you need <b>${E} more</b> from ${g}'s ${hi(f.hidden)} dice. Liar or raise?<br><span class="soft">Each hidden die is a ${l.face} or a 1 about a third of the time. Raising means more dice, or the same count of a higher face.</span>`):c(`${h}, so all ${hi(E)} would have to be under ${g}'s cup. <b>Expected on table: ~${Math.round(f.expected)}</b>, and the odds of ${l.count}+ are only about ${m}%. That smells like a bluff: call <b>LIAR</b>!`)}if(r.round>=3&&a)return a=!1,c("You're on your own now. Check <b>You have</b> and <b>Expected on table</b> before each bid.",[["ok","Got it","btn small"],x],{quiet:!0});In()},aiAction(){const l=r.bid;return r.round===1&&l&&l.by==="you"&&!r.checkBid(4,5)?{action:"bid",count:4,face:5}:r.round===2&&!l?{action:"bid",count:3,face:6}:null},onAiTurn(){r.round<=2&&c("Moss's turn: bid higher, or call you a liar…",[x],{quiet:!0,top:!0})},afterReveal(l){if(r.round>2&&!r.over)return;const f=l.losers.includes("you"),E=l.caller==="you",{count:g,face:h}=l.bid;let m;if(E&&!f)m="The bid was a lie, so the <b>bidder</b> loses a die. LIAR pays off when a bid needs more than the hidden dice are likely to have.";else if(E){const S=r.players[1].dice.length,C=g-(l.perPlayer.find(v=>v.id==="you")?.n||0),D=Math.round(100*j0(S,C,1/3));m=`The bid was true, so the <b>caller</b> loses a die. Moss only needed ${hi(C)} from ${hi(S)} dice, which happens about ${D}% of the time, so LIAR was a gamble.`}else f?m=`Moss called LIAR and there weren't ${g} ${cd(h,g)}, so <b>you</b> lose a die. Bid close to what you see plus about a third of the hidden dice.`:m="Your bid was true, so Moss loses a die for calling LIAR.";r.over?m+=" That's the table!":m+=" Lose all your dice and you're out.";const _=document.querySelector("#panel .result #next");_&&(_.insertAdjacentHTML("beforebegin",`<div class="lesson"><span>🍺</span><div>${m} <button class="link" id="learn-skip">Skip tutorial</button></div></div>`),i.on("#learn-skip",u))},finish(l){if(!o){o=!0;try{localStorage.setItem(i0,"1")}catch{}In(),i.showScreen(`<div class="logo" style="font-size:72px;margin-top:20px">YOU’RE<br><span>READY</span></div>
        <p style="text-align:center;color:var(--soft);margin:0">${l?"You beat Moss.":"Moss won this time. No harm done: it was practice."}</p>
        <div class="card">
          <p><b>Bid</b> how many of one face are under <b>all</b> the cups. 1s are wild.</p>
          <p>Next player <b>raises</b> (more dice, or a higher face) or calls <b style="color:var(--red)">LIAR</b>.</p>
          <p>Wrong side loses a die. Lose them all and you’re out.</p>
          <p>In a run you start with <b>5 dice</b> and <b>3 hearts</b>. Lose a table, lose a heart, and you can retry it.</p>
        </div>
        <button class="btn" id="go">${t?"Back to the title":"Start the run"}</button>
        ${t?"":'<button class="link" id="again">Practise again</button>'}`),i.on("#go",e),i.on("#again",()=>i.again())}}}}const ut=i=>document.querySelector(i),Ul=i=>new Promise(e=>setTimeout(e,i)),Bs="bluff-run-save",Ol="bluff-run-opts",zl="bluff-run-avatar",zn=new URLSearchParams(location.search).has("fast"),ps=i=>Ul(zn?Math.min(i,30):i),ot=new LE(ut("#scene"));let Fe=null,me=null,gi={sound:!0};try{gi={...gi,...JSON.parse(localStorage.getItem(Ol)||"{}")}}catch{}El(!gi.sound);let mn=null;try{mn=JSON.parse(localStorage.getItem(zl))}catch{}addEventListener("pointerdown",kE,{capture:!0});function $i(i,e=34,t){const n=ia[i.type]||ia.standard,s=t??(i.type==="lead"?1:i.face??(i.type==="loaded"?i.loadedFace:5)),r={1:[[.5,.5]],2:[[.28,.28],[.72,.72]],3:[[.28,.28],[.5,.5],[.72,.72]],4:[[.28,.28],[.72,.28],[.28,.72],[.72,.72]],5:[[.28,.28],[.72,.28],[.5,.5],[.28,.72],[.72,.72]],6:[[.28,.25],[.72,.25],[.28,.5],[.72,.5],[.28,.75],[.72,.75]]},a=(c,d,u,l,f)=>(r[c]||[]).map(([E,g])=>`<rect x="${d+E*u-l}" y="${g*32-l}" width="${2*l}" height="${2*l}" fill="${f}"/>`).join("");let o;i.type==="split"&&i.face2?o=a(s,0,16,2,n.pip)+a(i.face2,16,16,2,n.pip)+'<rect x="15.5" y="4" width="1" height="24" fill="#0004"/>':t==="?"?o=`<text x="16" y="23" font-size="20" font-family="monospace" font-weight="700" text-anchor="middle" fill="${n.pip}">?</text>`:o=a(s,0,32,3,i.type==="loaded"&&s===i.loadedFace?n.hot:n.pip);const x=i.type==="glass"?' fill-opacity=".75"':"";return`<svg width="${e}" height="${e}" viewBox="0 0 32 32" style="display:block"><rect x="1" y="1" width="30" height="30" rx="5" fill="${n.body}"${x} stroke="#0006" stroke-width="2"/>${o}</svg>`}const Fn=(i,e=30)=>$i({type:"standard"},e,i);function cn(i,e=2200){const t=ut("#toast");t.textContent=i,t.hidden=!1,clearTimeout(cn.t),cn.t=setTimeout(()=>t.hidden=!0,e)}function Hl(i,e=innerWidth/2,t=innerHeight*.45){const n=document.createElement("div");n.className="plus",n.textContent=i,n.style.left=e+"px",n.style.top=t+"px",document.body.appendChild(n),setTimeout(()=>n.remove(),1200)}function R0(i){const e=document.createElement("div");e.className="stamp "+i,e.innerHTML=`<span>${i==="liar"?"LIAR!":"SPOT ON!"}</span>`,document.body.appendChild(e),setTimeout(()=>e.remove(),950)}function Gl(){const i=document.createElement("div");i.className="flash",document.body.appendChild(i),setTimeout(()=>i.remove(),1250),navigator.vibrate?.([40,60,40])}const Vl={smirk:{e:"😏",t:"Trust me"},hmm:{e:"🤔",t:"Hmm…"},lol:{e:"😂",t:"Ha!"},shock:{e:"😱",t:"No way!"},roll:{e:"🙄",t:"Sure…"},grr:{e:"😤",t:"Grr"},eyes:{e:"👀",t:"I see you"},hot:{e:"🌶️",t:"Spicy!"}},F9={cautious:["hmm","shock","eyes"],bluffer:["smirk","roll","lol"],statistician:["hmm","roll","eyes"],copycat:null,boss:["smirk","roll","grr"]};let uc=0;function oa(i,e){const t=Vl[e];if(t){if(i==="you"||i===bn?.mp?.me){const n=document.createElement("div");n.className="my-emote",n.innerHTML=`<span>${t.e}</span><b>${t.t}</b>`,document.body.appendChild(n),setTimeout(()=>n.remove(),1700)}else{la(i,`<span style="font-size:26px;line-height:1">${t.e}</span> ${t.t}`,"emote");const n=ot.character(i);n&&!n.busy&&(e==="lol"||e==="smirk"?n.cheer(ot):n.tapBid(ot)),setTimeout(()=>{const r=yi.get(i)?.querySelector(".bubble.emote");r&&r.remove()},1800)}tt.pop?.()}}function b9(i){if(Date.now()<uc)return;if(uc=Date.now()+1200,oa("you",i),Wl(),bn?.active())return bn.sendEmote(i);if(!me)return;me.players.filter(t=>!t.human&&!t.out).forEach((t,n)=>{if(Math.random()>.45)return;const s=F9[t.personality],r=s?s[Math.floor(Math.random()*s.length)]:i;setTimeout(()=>oa(t.id,r),700+n*450+Math.random()*400)})}function s0(i,e,t=.5){Math.random()<t&&setTimeout(()=>oa(i,e),350+Math.random()*500)}function S9(){if(ut("#emote-btn"))return;const i=document.createElement("button");i.id="emote-btn",i.textContent="😏",i.title="Send an emote";const e=document.createElement("div");e.id="emote-tray",e.hidden=!0,e.innerHTML=Object.entries(Vl).map(([t,n])=>`<button data-em="${t}" title="${n.t}"><span>${n.e}</span><small>${n.t}</small></button>`).join(""),document.body.append(e,i),i.onclick=()=>{tt.click(),e.hidden=!e.hidden};for(const t of e.querySelectorAll("[data-em]"))t.onclick=()=>b9(t.dataset.em)}function Wl(){const i=ut("#emote-tray");i&&(i.hidden=!0)}const P0=i=>"❤".repeat(Math.max(0,i))+"🖤".repeat(Math.max(0,3-i)),Jn=i=>me.players.find(e=>e.id===i)?.name??i,r0=(i,e,t)=>i==="you"?e:t;function L0(){try{Fe&&["map","shop"].includes(Fe.status)?localStorage.setItem(Bs,JSON.stringify(Fe)):localStorage.removeItem(Bs)}catch{}}function hc(){try{const i=JSON.parse(localStorage.getItem(Bs));return i?ha.fromJSON(i):null}catch{return null}}const bs=document.createElement("div");bs.id="strip";bs.hidden=!0;document.body.appendChild(bs);function Hn(i){ot.paused=!0,document.body.classList.add("menus"),Wl(),In(),bs.hidden=!0;const e=ut("#screen");e.innerHTML=`<div class="in">${i}</div>`,e.hidden=!1,e.scrollTop=0,ut("#hud").hidden=!0,ut("#panel").hidden=!0,ut("#tags").hidden=!0}function $l(){ot.paused=!1,document.body.classList.remove("menus"),S9(),ut("#screen").hidden=!0,ut("#hud").hidden=!1,ut("#panel").hidden=!1,ut("#tags").hidden=!1,bs.hidden=!1}function Bi(i){ut("#panel").innerHTML=i}const Qe=(i,e)=>{const t=typeof i=="string"?ut(i):i;t&&(t.onclick=n=>{tt.click(),e(n)})};function jn(){Fe=null,me=null,document.body.classList.add("full");const i=hc(),e=mn||Hi;Hn(`
    <div class="logo">BLUFF<br><span>RUN</span><small>Liar’s dice · nine tables · one lamp</small></div>
    <button class="card" id="who" style="flex-direction:row;align-items:center;gap:12px;text-align:left;color:var(--ink)">
      <img src="${Qn(e)}" width="72" height="72" style="border-radius:50%;border:2px solid var(--brass);background:#2a1a10">
      <span style="flex:1"><span class="tagline">Playing as</span><br><span style="font:400 28px var(--head)">${Ii[e.species].name}</span></span>
      <span style="color:var(--brass);font-weight:700">Change ›</span>
    </button>
    <button class="btn" id="new">New run · liar’s dice</button>
    ${i?`<button class="btn ghost" id="cont">Continue · table ${i.index+1} of 9</button>`:""}
    <div class="row"><button class="btn ghost" id="cards" style="flex:1">🃏 Card table</button><button class="btn ghost" id="friends" style="flex:1">👥 With friends</button></div>
    <button class="btn ghost" id="learn">🎓 Learn to play</button>
    <div class="row" style="justify-content:center">
      <button class="link" id="how">Rules</button>
      <button class="link" id="snd">Sound: ${gi.sound?"on":"off"}</button>
      <a class="link" href="../../">All apps</a>
    </div>`),Qe("#who",()=>xs(jn)),Qe("#new",()=>{localStorage.removeItem(Bs);const t=()=>{Fe=new ha,ca()},n=()=>localStorage.getItem(i0)||zn?t():Yr(t);mn?n():xs(n)}),Qe("#cont",()=>{Fe=hc(),Fe.status==="shop"?or():ca()}),Qe("#cards",()=>mn?bn.soloCards():xs(()=>bn.soloCards())),Qe("#friends",()=>mn?bn.menu():xs(()=>bn.menu())),Qe("#how",()=>w9()),Qe("#learn",()=>mn?Yr(jn,!0):xs(()=>Yr(jn,!0))),Qe("#snd",()=>{gi.sound=!gi.sound,El(!gi.sound),localStorage.setItem(Ol,JSON.stringify(gi)),jn()})}let ki=null;function xs(i){const e={...mn||Hi};ki?.stop(),Hn(`
    <h2 style="margin:0;font:400 40px var(--head);text-align:center">Pick your regular</h2>
    <canvas class="preview" id="pv"></canvas>
    <div class="card" id="opts"></div>
    <button class="btn" id="done">Take a seat</button>`),ki=RE(ut("#pv")),ki.set(e);const t=()=>{const n=Ii[e.species],s=(a,o)=>`<span class="tagline">${a}</span>${o}`;ut("#opts").innerHTML=[s("Animal",`<div class="choices">${Object.keys(Ii).map(a=>`<button class="face-btn ${a===e.species?"on":""}" data-sp="${a}" title="${Ii[a].name}" style="background-image:url(${Qn({...e,species:a,fur:0,hat:"none",eyes:"none"},120)})"></button>`).join("")}</div>`),s("Fur",`<div class="choices">${n.furs.map((a,o)=>`<button class="swatch ${o===e.fur%n.furs.length?"on":""}" data-fur="${o}" style="background:${a}"></button>`).join("")}</div>`),s("Jacket",`<div class="choices">${Jo.map((a,o)=>`<button class="swatch ${o===e.jacket?"on":""}" data-jk="${o}" style="background:${a}"></button>`).join("")}</div>`),s("Hat",`<div class="choices">${Object.entries(bE).map(([a,o])=>`<button class="choice ${a===e.hat?"on":""}" data-hat="${a}">${o}</button>`).join("")}</div>`),s("Eyes",`<div class="choices">${Object.entries(SE).map(([a,o])=>`<button class="choice ${a===e.eyes?"on":""}" data-eye="${a}">${o}</button>`).join("")}</div>`),s("Neck",`<div class="choices">${Object.entries(wE).map(([a,o])=>`<button class="choice ${a===e.neck?"on":""}" data-neck="${a}">${o}</button>`).join("")}</div>`)].join("");const r=(a,o,x)=>document.querySelectorAll(`[data-${a}]`).forEach(c=>Qe(c,()=>{e[o]=x?+c.dataset[a]:c.dataset[a],o==="species"&&(e.fur=0),ki.set(e),t()}));r("sp","species"),r("fur","fur",!0),r("jk","jacket",!0),r("hat","hat"),r("eye","eyes"),r("neck","neck")};t(),Qe("#done",()=>{mn=e,localStorage.setItem(zl,JSON.stringify(e)),ki.cheer(),tt.good(),setTimeout(()=>{ki.stop(),ki=null,i()},500)})}function w9(i){xa(`<h2>How to play</h2>
    <p><b>1.</b> Everyone rolls dice under a cup. You only see your own.</p>
    <p><b>2.</b> On your turn, guess how many of one face are under <b>all</b> the cups together. “4 × 5” means “there are at least four 5s on the table”. <b>1s are wild</b> and count as every face.</p>
    <p><b>3.</b> The next player must go higher (more dice, or the same number of a higher face), or call <b style="color:var(--red)">LIAR</b>.</p>
    <p><b>4.</b> On LIAR, every cup lifts. Bid too high? The bidder loses a die. Bid true? The caller loses one.</p>
    <p style="color:var(--soft)">Tip: you have 5 dice and each face (counting 1s) turns up about a third of the time. With 11 dice in play, about 4 of any face is a safe guess.</p>
    <p>Lose all your dice and you lose the table and a heart, then try it again. Last one with dice wins the table. <b style="color:var(--teal)">SPOT ON</b> (from table 2) is optional: call it when you think the bid is exactly right, to win a die back.</p>`,[["Got it","btn",e=>{e()}]])}function xa(i,e){const t=document.createElement("div");t.className="modal",t.innerHTML=`<div class="card">${i}<div class="row wrap" style="margin-top:6px"></div></div>`;const n=t.querySelector(".row"),s=()=>t.remove();for(const[r,a,o]of e){const x=document.createElement("button");x.className=a,x.textContent=r,x.style.flex="1",Qe(x,()=>o(s)),n.appendChild(x)}return document.body.appendChild(t),t}let wt=null;function Yr(i,e=!1){Fe=null,wt=M9({faceSvg:Fn,showScreen:Hn,on:Qe,FAST:zn,R:ms((Date.now()^Math.random()*1e9)>>>0),abort:T9,again:()=>Yr(i,e)},{after:()=>{wt=null,i()},replay:e}),Yl()}const a0=new Set;function k0(i){return new Promise(e=>{const t=()=>{a0.delete(t),e()};a0.add(t),i(t)})}function T9(){me&&(me.aborted=!0);for(const i of[...a0])i();Ds=null,zt=null}function R9(){const i=Fe.bag.map(n=>`<span title="${Zs[n.type].name}">${$i(n,34)}</span>`).join(""),e=Fe.charms.length?Fe.charms.map(n=>`<span class="pill">${An[n].icon} ${An[n].name}</span>`).join(""):'<span class="tagline">No charms yet</span>',t=Fe.tricks.map(n=>`<span class="pill" style="color:var(--blue)">${ni[n].icon} ${ni[n].name}</span>`).join("");return`<div class="kit">${i}</div><div class="kit">${e}${t}</div>`}function ca(){document.body.classList.add("full"),Fe.status="map",L0();const i=Fe.spec,e=Fe.boss,t=[1,2,3].map(n=>`<div class="act"><span class="lbl">Act ${n}</span>${so.map((s,r)=>s.act!==n?"":`<div class="node ${r<Fe.index?"done":r===Fe.index?"now":""} ${s.boss?"boss":""}">${r<Fe.index?"✓":s.boss?"☠":r+1}</div>`).join("")}</div>`).join("");Hn(`
    <div class="stats"><span class="pill red">${P0(Fe.hearts)}</span><span class="pill gold">🪙 ${Fe.chips}</span></div>
    <div class="chalk"><span class="tagline">Tonight’s tables</span><div class="acts">${t}</div></div>
    <div class="chalk">
      <span class="tagline">Next: table ${Fe.index+1} of 9</span>
      <div class="row">${e?`<img src="${Qn(vi[i.boss])}" width="72" height="72" style="border-radius:50%;border:2px solid #ff8a80;background:#2a1a10">`:""}
      <div><h2>${e?e.name:i.opps.length+" regulars"}</h2>
      <p>${i.opps.length} opponent${i.opps.length>1?"s":""} with ${i.opps.join(", ")} dice. You have ${Fe.bag.length}.</p></div></div>
      ${e?`<p style="color:#ff8a80">Curse: ${e.desc}</p>`:""}
    </div>
    <div class="card"><span class="tagline">Your kit</span>${R9()}</div>
    <button class="btn" id="sit">Sit down</button>
    <button class="link" id="quit">Back to title</button>`),Qe("#sit",async()=>{await P9(),Yl()}),Qe("#quit",jn)}let Ys=!1;async function P9(){try{typeof DeviceMotionEvent<"u"&&DeviceMotionEvent.requestPermission?Ys=await DeviceMotionEvent.requestPermission()==="granted":Ys=typeof DeviceMotionEvent<"u"}catch{Ys=!1}}function L9(){return k0(i=>{let e=null,t=!1;const n=()=>{t||(t=!0,removeEventListener("devicemotion",s),i())},s=r=>{const a=r.accelerationIncludingGravity;!a||a.x==null||(e&&Math.abs(a.x-e.x)+Math.abs(a.y-e.y)+Math.abs(a.z-e.z)>22&&n(),e={x:a.x,y:a.y,z:a.z})};Ys&&addEventListener("devicemotion",s),Qe("#roll",n),zn&&setTimeout(n,10)})}let yi=new Map;function Xl(){const i=ut("#tags");i.innerHTML="",yi=new Map;for(const e of me.players){if(e.human)continue;const t=document.createElement("div");t.className="tag"+(e.boss?" boss":""),t.innerHTML=`<div class="plate"><div class="nm">${e.name}</div><div class="ps">${e.boss?no[e.boss].desc:e.ai===!1?"Friend":io[e.personality]?.name||"Regular"}</div><div class="dc"></div></div><div class="bubble-slot" style="position:relative"></div>`,t.onclick=()=>ql?.(e.id),i.appendChild(t),yi.set(e.id,t)}Gi()}let ql=null;function Gi(){if(!me)return;const i=me.players.find(e=>e.human)?.id;bs.innerHTML=v9(me,i,{faceSvg:Fn,cards:!!me.cards});for(const e of me.players){const t=yi.get(e.id);t&&(t.classList.toggle("out",e.out),t.classList.toggle("turn",me.phase==="bidding"&&me.players[me.turn]===e),t.querySelector(".dc").innerHTML=e.out?"OUT":e.dice.map(()=>"<i></i>").join("")+(e.shots!=null?` <span style="font-size:12px;font-weight:700">🌶️${e.shots}</span>`:""))}}function la(i,e,t=""){const n=yi.get(i);n&&(n.querySelector(".bubble-slot").innerHTML=`<div class="bubble ${t}">${e}</div>`)}function I0(){for(const i of yi.values())i.querySelector(".bubble-slot").innerHTML=""}(function i(){if(requestAnimationFrame(i),!(!me||ut("#tags").hidden))for(const[e,t]of yi){const n=ot.screenPos(e,1.25);n&&(t.style.left=Math.round(Math.min(innerWidth-50,Math.max(50,n.x)))+"px",t.style.top=Math.round(Math.max(128,n.y))+"px")}})();let Ks=null;function o0(i){const e=Ks!=null&&i<Ks;return Ks=i,`<span class="pill dice ${e?"drop":""} ${i<=1?"low":""}" id="mydice" title="Your dice">🎲 ${i}${e?"<em>−1</em>":""}</span>`}function Js(){if(wt){ut("#hud").innerHTML=`<span class="me" style="background-image:url(${Qn(mn||Hi,96)})"></span>
      <span class="pill">🎓 Practice · nothing at risk</span>${o0(me.human.dice.length)}`;return}const i=e=>!me||me.phase!=="bidding"||!me.players[me.turn]?.human||me.aborted||!Ds?!1:e==="shake"||e==="swap"?me.canPreBid():!0;ut("#hud").innerHTML=`
    <span class="me" style="background-image:url(${Qn(mn||Hi,96)})"></span>
    <span class="pill red">${P0(Fe.hearts)}</span>
    <span class="pill gold" id="chips">🪙 ${Fe.chips}</span>
    <span class="pill">${Fe.index+1}/9${Fe.boss?" ☠":""}</span>
    ${o0(me.human.dice.length)}
    ${Fe.tricks.map((e,t)=>`<button class="trick ${Mi&&e==="freeze"?"on":""}" data-t="${e}" ${i(e)?"":"disabled"}>${ni[e].icon} ${ni[e].name}</button>`).join("")}
    <div class="charms">${Fe.charms.map(e=>`<button class="charm" data-c="${e}">${An[e].icon}</button>`).join("")}</div>`;for(const e of document.querySelectorAll("[data-c]"))Qe(e,()=>cn(`${An[e.dataset.c].name}: ${An[e.dataset.c].desc}`,3e3));for(const e of document.querySelectorAll("[data-t]"))Qe(e,()=>z9(e.dataset.t))}let Mi=!1,zt=null,Ds=null,fc=0;const Ss=()=>{const i=performance.now();return i<fc?!1:(fc=i+380,!0)},Vi=()=>!!Ds&&me&&!me.aborted&&me.phase==="bidding"&&me.players[me.turn]?.human;async function Yl(){document.body.classList.remove("full");const i=me=wt?wt.makeTable():Fe.newTable();for(Ks=null,ot.resize(),ot.setup(i),ot.setView("seat",0),$l(),Xl(),Js(),wt||(cn(Fe.boss?`${Fe.boss.name}: ${Fe.boss.desc}`:`Table ${Fe.index+1}: ${i.players.length-1} opponents`,2600),zn||(Fe.boss&&qs("boss-"+Fe.spec.boss,`<b>${Fe.boss.name}</b> is a boss. ${Fe.boss.desc} The curse only lasts for this table.`),Fe.charms.length&&qs("charms","Your <b>charms</b> (top right) work by themselves. Tap one to read what it does."),Fe.tricks.length&&qs("tricks","<b>Tricks</b> are one-use. Tap one on your turn, before you bid for Shake Again and Swap.")));!i.over;){if(i.startRound(),Mi=!1,zt=null,ut("#tags").classList.remove("revealing"),ot.setView("seat"),I0(),Gi(),Js(),Bi(`<div class="center"><p style="font-size:20px">Round ${i.round}</p><p style="color:var(--soft)">${Ys?"Shake your phone or tap to roll":"Tap to roll"}</p>
      <button class="btn" id="roll" style="min-width:60%">🎲 Roll</button></div>`),wt?.onRollPrompt(),await L9(),i.aborted||(In(),Bi('<div class="center"><p>Rolling…</p></div>'),tt.rattle(),await ot.roll(i),tt.thud(),i.aborted)||(ot.showKnown(i),i.known.size&&cn("Card Sharp: you can see one of their dice"),wt&&i.round===1&&(Bi(`<div class="center"><p style="font:400 26px var(--head);letter-spacing:.04em">Your dice</p>${Jl(null)}</div>`),await wt.afterRoll(),i.aborted)))return;for(;i.phase==="bidding";){Gi(),Js();const e=i.players[i.turn];if(e.human?await I9():await k9(e),i.aborted)return}}await H9()}function Kl(){const i=me.bid;return i?`<div class="bidline">${r0(i.by,"You bid",Jn(i.by)+" bids")} <b>${i.count} ×</b> ${Fn(i.face,28)}${me.frozen?' <span style="color:var(--blue)">🧊 frozen</span>':""}</div>`:`<div class="bidline">No bid yet: ${me.players[me.turn].human?"you open":Jn(me.players[me.turn].id)+" opens"}</div>`}async function k9(i){const e=me;Bi(`${Kl()}<div class="center"><p style="color:var(--soft)">${i.name} is thinking…</p></div>`),wt?.onAiTurn();const t=ot.character(i.id);if(t&&(t.thinking=!0),await ps(700+Math.random()*800),t&&(t.thinking=!1),e.aborted)return;const n=wt?.aiAction()||Ac(e);if(n.action==="bid"){if(e.doBid(i.id,n.count,n.face),t?.tapBid(ot),n.count>=Math.ceil(e.totalDice()*.5)){const s=e.alive().find(r=>!r.human&&r.id!==i.id);s&&s0(s.id,"eyes",.5)}tt.bid(),la(i.id,`${n.count} × ${Fn(n.face,22)}`),Gi(),await ps(450)}else{const s=n.action==="spot"?"spot":"liar";if(In(),la(i.id,s==="liar"?"LIAR!":"SPOT ON!",s),t?.slam(ot),R0(s),tt.liar(),await ps(900),e.aborted)return;await Zl(e.challenge(i.id,s))}}function I9(){return k0(i=>{Ds=i,bt=wt?.humanPick()||(me.bid?{...me.minBid()}:Ll(me,"you")),bt.touched=!1,gn(),wt?.onHumanTurn()})}let bt={count:1,face:2};function Jl(i){const e=me.human,t=Rl(me,e,i);return`<div class="mydice ${zt?"pick":""}">${e.dice.map((n,s)=>`<button data-i="${s}" class="${t[s]?"lit":""}">${$i(n,40,me.rules.hideSixes&&n.face===6&&n.type!=="split"?"?":void 0)}</button>`).join("")}</div>`}function gn(){if(!Vi())return;const i=me.human,e=me.doubleArmed,t=me.bid,n=me.checkBid(bt.count,bt.face),s=i.charms.includes("counter")&&t?me.humanOdds():null,r=i.charms.includes("fidget")&&!me.rf.fidget&&me.canPreBid(),a=!me.rules.noSpot,o=t&&!bt.touched?t.face:bt.face,x=kl(me),c=me.rules.raiseTwo||me.frozen?2:1;ot.markMine(me,o),Bi(`
    ${Kl()}
    ${Pl(me,"you",o,{bid:t&&o===t.face?t:null,faceSvg:Fn})}
    ${s!=null?`<div class="odds">🧮 Odds this bid is true: ${Math.round(s*100)}%</div>`:""}
    ${Jl(o)}
    ${zt?`<div class="msg" style="color:var(--blue)">${zt==="fidget"?"Tap a die to reroll it":zt==="swap"?"Tap a die to swap away":"Tap an opponent to peek"} · <u id="cancelpick">cancel</u></div>`:""}
    <div class="picker">
      <div class="count"><button id="minus" aria-label="One fewer">−</button><span class="n">${bt.count}</span><button id="plus" aria-label="One more">+</button></div>
      <div class="faces">${me.faces().map(u=>`<button data-f="${u}" class="${u===bt.face?"sel":""}">${Fn(u,30)}</button>`).join("")}</div>
    </div>
    ${t?`<div class="quick"><button id="q-more" ${x.more?"":"disabled"}>+${c} count${x.more?` · ${x.more.count}×${Fn(x.more.face,16)}`:""}</button><button id="q-higher" ${x.higher?"":"disabled"}>Same count, higher face${x.higher?` · ${x.higher.count}×${Fn(x.higher.face,16)}`:""}</button></div>`:""}
    <div class="msg ${n?"err":!e&&!Mi&&!r?"tipmsg":""}">${n||(e?"Double Down: raise again, or pass.":Mi?"🧊 Freeze is on for this bid":r?'<u id="fidget">🔄 Fidget: reroll a die</u>':t?"Think there are fewer? Call LIAR. Otherwise, bid higher.":"You open: guess how many of one face are under all the cups.")}</div>
    <div class="actions ${a?"":"two"}">
      <button class="btn" id="bid" ${n?"disabled":""}>Bid ${bt.count} × ${bt.face}</button>
      ${e?`<button class="btn ghost" id="pass" style="grid-column:span ${a?2:1}">Pass</button>`:`<button class="btn red" id="liar" ${t?"":"disabled"}>LIAR</button>
      ${a?`<button class="btn felt" id="spot" ${t?"":"disabled"}>SPOT ON</button>`:""}`}
    </div>`);const d=(u,l=!0)=>{bt={...u,touched:l},gn()};Qe("#minus",()=>d({...bt,count:Math.max(1,bt.count-1)},bt.touched)),Qe("#plus",()=>d({...bt,count:Math.min(me.totalDice()*2,bt.count+1)},bt.touched));for(const u of document.querySelectorAll("[data-f]"))Qe(u,()=>d({...bt,face:+u.dataset.f}));Qe("#q-more",()=>x.more&&d(x.more)),Qe("#q-higher",()=>x.higher&&d(x.higher));for(const u of document.querySelectorAll(".mydice button"))Qe(u,()=>U9(+u.dataset.i));Qe("#cancelpick",()=>{zt=null,dr(!1),gn()}),Qe("#fidget",()=>{zt="fidget",gn()}),Qe("#bid",N9),Qe("#pass",()=>{!Vi()||!me.doubleArmed||!Ss()||(me.passDouble(),N0())}),Qe("#liar",()=>pc("liar")),Qe("#spot",()=>pc("spot")),Js(),!wt&&!zn&&(e?qs("double","<b>Double Down</b>: you may raise again straight away, once per round. Or tap <b>Pass</b>."):a&&t&&qs("spot",'New call: <b style="color:var(--teal)">SPOT ON</b>. Call it when you think the bid is <b>exactly</b> right. Right: win a lost die back. Wrong: lose a die.'))}function N0(){zt=null,dr(!1),ot.markMine(me,null),In();const i=Ds;Ds=null,i?.()}function N9(){if(!(!Vi()||!Ss()))try{const i=Mi,e=me.doBid("you",bt.count,bt.face,{freeze:i});if(i&&(Fe.useTrick("freeze"),Mi=!1,cn("🧊 Frozen: they must call Liar or raise by 2")),tt.bid(),Gi(),e.again){bt={...me.minBid(),touched:!1},gn();return}N0()}catch(i){cn(i.message)}}async function pc(i){if(!Vi()||!me.bid||me.doubleArmed||!Ss()||i==="spot"&&me.rules.noSpot)return;R0(i),tt.liar(),ot.shake(.3),In();const e=me.challenge("you",i);zt=null,dr(!1),ot.markMine(me,null),Bi('<div class="center"><p>Lifting the cups…</p></div>'),await Zl(e),N0()}async function U9(i){if(!(!Vi()||!Ss())){if(zt==="fidget")me.fidget(i),zt=null,tt.rattle(),await ot.refreshMine(me),gn();else if(zt==="swap"){const e=me.trickSwap(i);Fe.useTrick("swap"),zt=null,cn(`Swapped with ${Jn(e.from)}`),tt.rattle(),await ot.refreshMine(me),gn()}}}function dr(i){if(me){for(const[e,t]of yi)t.classList.toggle("pick",i&&!me.players.find(n=>n.id===e).out);ql=i?O9:null}}function O9(i){!Vi()||zt!=="peek"||(me.trickPeek(i),Fe.useTrick("peek"),zt=null,dr(!1),ot.showKnown(me),cn(`You peek under ${Jn(i)}’s cup`),gn())}function z9(i){if(!(!Vi()||!Fe.tricks.includes(i))){if(i==="freeze"){Mi=!Mi,gn();return}if(i==="shake"){if(!me.canPreBid())return cn("Use it before you bid");if(!Ss())return;me.trickShake(),Fe.useTrick("shake"),tt.rattle(),ot.refreshMine(me).then(gn);return}if(i==="swap"){zt="swap",gn();return}i==="peek"&&(zt="peek",dr(!0),gn())}}async function Zl(i){const e=me;I0(),ut("#tags").classList.add("revealing");const t=i.bid.face,n=(l,f)=>{const g=ot.seat(f).meshes.map(h=>h.userData.die);return Sn(l,g,t,e.rules.wild)};if(await ot.setView("top"),await ot.reveal(e,i,n),e.aborted)return;wt||Fe.applyRound(i);let s;const r=Jn(i.caller);i.kind==="liar"?s=`${r} ${r0(i.caller,"were","was")} ${i.correct?"right":"wrong"}!`:s=i.correct?"Spot on!":"Not spot on";const a=i.caller==="you"&&i.correct||i.bidder==="you"&&i.kind==="liar"&&!i.correct||!i.losers.includes("you")&&i.losers.length,o=i.losers.includes("you")&&!i.saved?"var(--red)":"var(--teal)",x=Il(i,{meId:"you",nameOf:l=>Jn(l),faceSvg:Fn,wild:e.rules.wild}),c=[x.counts,x.why+(i.losers.length?" 🌶️":"")];i.gainer&&i.kind!=="spot"&&c.push(`${Jn(i.gainer)} ${r0(i.gainer,"win","wins")} a die back.`);for(const l of i.shattered)c.push(`${Jn(l.pid)}’s glass die shattered!`);i.eliminated==="you"?c.push('<b style="color:var(--red)">You’re out of dice!</b>'):i.eliminated&&c.push(`${Jn(i.eliminated)} is out!`),Bi(`<div class="result center">
    <h3 style="color:${o}">${s}</h3>
    ${c.map(l=>`<p class="bidline small" style="min-height:0">${l}</p>`).join("")}
    ${i.notes.length&&!wt?`<p class="notes">${i.notes.join(" · ")}</p>`:""}
    <button class="btn" id="next" style="min-width:60%;margin-top:6px">${e.over?"Continue":"Next round"}</button></div>`),i.shattered.length&&tt.shatter(),i.losers.includes("you")&&!i.saved?(tt.bad(),ut("#panel").classList.add("shake"),setTimeout(()=>ut("#panel").classList.remove("shake"),600)):a&&tt.good(),i.chips&&!wt&&(Hl(`+${i.chips} 🪙`),tt.chip()),Js(),Gi();const d=[];for(const l of i.losers){const f=ot.character(l);f?d.push(f.drink(ot).then(()=>{if(e.players.find(E=>E.id===l).out)return f.slump(ot)})):Gl()}const u=i.correct?i.caller:i.bidder;i.losers.includes(u)||ot.character(u)?.cheer(ot),u!=="you"&&!i.losers.includes(u)&&s0(u,i.losers.includes("you")?"lol":"smirk",.6);for(const l of i.losers)l!=="you"&&s0(l,Math.random()<.5?"hot":"grr",.45);for(const l of i.losers){const f=e.players.find(h=>h.id===l),E=i.shattered.find(h=>h.pid===l),g=E?E.die:f.lost.at(-1);g&&d.push(ot.loseDie(l,g))}wt?.afterReveal(i),await k0(l=>{Qe("#next",()=>{if(!Ss())return;const f=ut("#next");f&&(f.disabled=!0),l()}),zn&&setTimeout(l,900)}),await Promise.race([Promise.all(d).catch(()=>{}),Ul(zn?50:2500)]),In()}async function H9(){const i=!me.human.out;if(wt){const t=wt;return document.body.classList.add("full"),t.finish(i)}const e=Fe.finishTable(i);if(L0(),document.body.classList.add("full"),i){tt.win(),Hn(`<div class="logo" style="font-size:72px;margin-top:20px">TABLE<br><span>WON</span></div>
      <div class="card" id="pay"></div>
      <div class="big-chips" id="total">🪙 ${Fe.chips-e.total}</div>
      <button class="btn" id="go" hidden>${e.runWon?"Finish the run":"To the shop"}</button>`);let t=Fe.chips-e.total;for(const[n,s]of e.lines){await ps(420),ut("#pay").insertAdjacentHTML("beforeend",`<div class="payline"><span>${n}</span><b>+${s}</b></div>`);for(let r=0;r<s;r++)t++,ut("#total").textContent=`🪙 ${t}`,tt.chip(),await ps(60)}ut("#go").hidden=!1,Qe("#go",()=>e.runWon?W9():or()),zn&&setTimeout(()=>ut("#go")?.click(),20)}else Fe.status==="lost"?$9():(tt.bad(),Hn(`<div class="logo" style="font-size:80px;margin-top:30px">BUSTED</div>
      <div class="card"><h2>You’re out of dice</h2><p>Table lost, <b style="color:#ff6a5f">−1 heart</b>. You can retry this table${Fe.hearts===1?", but it’s your last heart":""}.</p><p class="pill red" style="align-self:flex-start">${P0(Fe.hearts)}</p></div>
      <button class="btn" id="go">Back to the map · retry</button>`),Qe("#go",ca))}function G9(i,e){const t=i.kind==="charm"?An[i.key]:i.kind==="trick"?ni[i.key]:Zs[i.key],n=i.kind==="die"?$i({type:i.key,face:5,face2:2,loadedFace:5},44):t.icon,s=i.kind==="die"?"Die":i.kind==="trick"?"Trick":"Charm";return`<div class="offer ${i.sold?"sold":""}"><span class="tagline">${s}</span><div class="ic">${n}</div><div class="nm">${t.name}</div><div class="ds">${t.desc}</div>
    <button class="btn small" data-buy="${e}" ${i.sold||Fe.chips<i.price?"disabled":""}>${i.sold?"Sold":`Buy · ${i.price} 🪙`}</button></div>`}function or(){document.body.classList.add("full"),Fe.status="shop",L0();const i=[...Fe.shop.offers,...Fe.shop.tricks];Hn(`
    <div class="row" style="justify-content:space-between"><h2 style="margin:0;font:400 46px var(--head);letter-spacing:.04em">THE BACK ROOM</h2><span class="pill gold" style="font-size:20px">🪙 ${Fe.chips}</span></div>
    <div class="offers">${i.map(G9).join("")}</div>
    <button class="btn ghost" id="reroll" ${Fe.chips<Fe.rerollCost()?"disabled":""}>Reroll the shop · ${Fe.rerollCost()} 🪙</button>
    <div class="card"><span class="tagline">Your dice</span><div class="kit">${Fe.bag.map(e=>$i(e,38)).join("")}</div>
      <span class="tagline">Charms ${Fe.charms.length}/5</span>
      <div class="kit">${Fe.charms.map((e,t)=>`<button class="btn ghost small" data-sell="${t}">${An[e].icon} ${An[e].name} · sell +${Math.floor(An[e].price/2)}</button>`).join("")||'<span class="tagline">None</span>'}</div>
      <span class="tagline">Tricks ${Fe.tricks.length}/2</span>
      <div class="kit">${Fe.tricks.map(e=>`<span class="pill" style="color:var(--blue)">${ni[e].icon} ${ni[e].name}</span>`).join("")||'<span class="tagline">None</span>'}</div></div>
    <button class="btn" id="next">Next table →</button>`);for(const e of document.querySelectorAll("[data-buy]"))Qe(e,()=>V9(i[+e.dataset.buy]));for(const e of document.querySelectorAll("[data-sell]"))Qe(e,()=>{Fe.sellCharm(+e.dataset.sell),tt.chip(),or()});Qe("#reroll",()=>{try{Fe.reroll(),tt.rattle(),or()}catch(e){cn(e.message)}}),Qe("#next",()=>{Fe.leaveShop(),ca()})}function V9(i){const e=n=>{try{Fe.buy(i,n),tt.buy(),Hl(`-${i.price} 🪙`),or()}catch(s){cn(s.message)}};if(i.kind!=="die")return e();const t=xa(`<h2>Replace which die?</h2><p>Your new ${Zs[i.key].name} die takes its place.</p>
    <div class="kit" style="justify-content:center">${Fe.bag.map((n,s)=>`<button class="btn ghost small" data-slot="${s}" style="padding:4px">${$i(n,40)}</button>`).join("")}</div>`,[["Cancel","btn ghost",n=>n()]]);for(const n of t.querySelectorAll("[data-slot]"))Qe(n,()=>{const s=+n.dataset.slot;if(t.remove(),i.key!=="loaded")return e({slot:s});const r=xa(`<h2>Which face?</h2><p>Your Loaded die will roll it twice as often.</p>
      <div class="faces" style="justify-content:center">${[1,2,3,4,5,6].map(a=>`<button data-lf="${a}">${Fn(a,40)}</button>`).join("")}</div>`,[["Cancel","btn ghost",a=>a()]]);for(const a of r.querySelectorAll("[data-lf]"))Qe(a,()=>{r.remove(),e({slot:s,loadedFace:+a.dataset.lf})})})}function Ql(){const i=Fe.stats;return`<div class="card"><div class="payline"><span>Tables won</span><b>${i.tablesWon}</b></div><div class="payline"><span>Correct calls</span><b>${i.challengesWon}</b></div><div class="payline"><span>Chips earned</span><b>${i.chipsEarned}</b></div></div>`}function W9(){localStorage.removeItem(Bs),tt.win(),Hn(`<div class="logo" style="margin-top:30px">YOU<br>WIN</div><p style="text-align:center">You cleared all nine tables. Nobody calls your bluff.</p>${Ql()}<button class="btn" id="go">New run</button>`),Qe("#go",jn)}function $9(){localStorage.removeItem(Bs),tt.bad(),Hn(`<div class="logo" style="margin-top:30px;color:var(--red)">RUN<br>OVER</div><p style="text-align:center">You ran out of dice at table ${Fe.index+1} of 9, and that was your last heart.</p>${Ql()}<button class="btn" id="go">Try again</button>`),Qe("#go",jn)}const bn=D9({scene:ot,$:ut,on:Qe,showScreen:Hn,hideScreen:$l,panel:Bi,toast:cn,stamp:R0,flash:Gl,bubble:la,clearBubbles:I0,buildTags:Xl,updateTags:Gi,faceSvg:Fn,dieSvg:$i,showEmote:oa,modal:xa,pause:ps,FAST:zn,diceHud:i=>o0(i),resetDiceHud:()=>{Ks=null},title:()=>jn(),avatar:()=>mn,table:()=>me,setTable:i=>{me=i}});jn();bn.invited&&(mn?bn.accept():xs(bn.accept));window.__bluff={get run(){return Fe},get table(){return me},get tables(){return bn},get learn(){return wt},scene:ot};
