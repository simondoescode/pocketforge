/** Squeeze Street — original, deterministic tycoon simulation. MIT licensed. */
import {social,hasApp,hasPage,ordersToday,starsAfter,postById,postIdeas} from './online.mjs';
export const VERSION = 1;
export const STORAGE_KEY = 'squeeze-street-save-v1';
export const STOCK_ITEMS = ['lemons','sugar','ice','cups'];
export const BUNDLES = {
  lemons: [{qty:12,price:4.8},{qty:24,price:7.2},{qty:48,price:9.6}],
  sugar:  [{qty:12,price:4.8},{qty:20,price:7},{qty:50,price:15}],
  ice:    [{qty:50,price:1},{qty:200,price:3},{qty:500,price:5}],
  cups:   [{qty:75,price:1},{qty:225,price:2.35},{qty:400,price:3.75}]
};
export const LOCATIONS = [
  {id:'suburbs',name:'The Suburbs',rent:0,traffic:35,tag:'Your first customers',desc:'Friendly neighbours, low foot traffic and absolutely no rent.',tone:'neighbourhood'},
  {id:'park',name:'Sunny Park',rent:3,traffic:55,tag:'Easy weekend crowds',desc:'Families, joggers and picnics make for cheerful business.',tone:'park'},
  {id:'beach',name:'The Beach',rent:8,traffic:78,tag:'Big on hot days',desc:'Sun-seekers will pay for a cold drink, if the weather holds.',tone:'beach'},
  {id:'station',name:'Train Station',rent:15,traffic:110,tag:'Fast-paced commuters',desc:'Plenty of customers, but nobody likes a long queue.',tone:'station'},
  {id:'downtown',name:'Downtown',rent:30,traffic:145,tag:'Higher prices, higher stakes',desc:'Office workers and shoppers make every minute count.',tone:'city'},
  {id:'mall',name:'Shopping Plaza',rent:50,traffic:192,tag:'The big leagues',desc:'Expensive rent, enormous crowds and fierce competition.',tone:'mall'},
  // Career only.
  {id:'fair',name:'The Fairground',rent:80,traffic:250,career:true,tag:'Big crowds, big rent',desc:'Rides, music and a very thirsty queue.',tone:'park'},
  {id:'shop',name:'Your Shop',rent:0,traffic:225,career:true,needs:'shop',tag:'It’s all yours',desc:'Your own front door on the High Street, with no rent.',tone:'city'},
];
export const UPGRADES = [
  {id:'sign',name:'Neon Sign',price:65,detail:'+18% foot traffic',effect:'traffic',value:.18,icon:'✨'},
  {id:'blender',name:'Turbo Juicer',price:115,detail:'Serve 25% faster',effect:'speed',value:.25,icon:'⚡'},
  {id:'cooler',name:'Chill Cabinet',price:150,detail:'Save 65% of overnight ice',effect:'preserve',value:.65,icon:'🧊'},
  {id:'awning',name:'Big Umbrella',price:105,detail:'Customers wait 35% longer',effect:'patience',value:.35,icon:'⛱️'},
  {id:'kiosk',name:'Deluxe Kiosk',price:350,detail:'Serve 40% faster, +12% traffic',effect:'kiosk',value:.4,icon:'🏪'},
  {id:'fridge',name:'Fresh Keeper',price:185,detail:'Keep lemons fresh overnight',effect:'fresh',value:1,icon:'🍋'},
  // Steps up for the whole business. Career only, so 30-day scores stay comparable. `needs` has to be bought first.
  {id:'van',name:'Mini Van',price:450,detail:'Half rent everywhere, serve 30% faster',effect:'van',value:.3,icon:'🚐',grow:true},
  {id:'catering',name:'Catering',price:900,detail:'Take one party booking a day',effect:'catering',value:1,icon:'🎉',grow:true,needs:'van'},
  {id:'shop',name:'Your Own Shop',price:2200,detail:'No rent, and two tills to serve more people',effect:'shop',value:1,icon:'🏬',grow:true,needs:'catering'},
  {id:'radio',name:'Boom Box',price:95,detail:'Customers wait 25% longer',effect:'patience',value:.25,icon:'📻',career:true},
  {id:'card',name:'Card Reader',price:140,detail:'8% more people buy',effect:'buyers',value:.08,icon:'💳',career:true},
  {id:'glass',name:'Fancy Glasses',price:170,detail:'People happily pay 10% more',effect:'price',value:.1,icon:'🍹',career:true},
  {id:'lights',name:'Party Lights',price:210,detail:'+12% foot traffic',effect:'traffic',value:.12,icon:'💡',career:true},
  // For your own shop. They only work there.
  {id:'tables',name:'Pavement Café',price:600,detail:'+20% foot traffic at your shop',effect:'shop-traffic',value:.2,icon:'☕',career:true,needs:'shop'},
  {id:'gelato',name:'Ice Cream Counter',price:850,detail:'People happily pay 15% more at your shop',effect:'shop-price',value:.15,icon:'🍦',career:true,needs:'shop'},
  {id:'bike',name:'Delivery Bike',price:1200,detail:'15% more people buy at your shop',effect:'shop-buyers',value:.15,icon:'🚲',career:true,needs:'shop'},
  // The online side. Career only, and listed under Online.
  {id:'social',name:'Social Page',price:130,detail:'Post once a day and win followers',effect:'social',value:1,icon:'📱',career:true,online:true},
  {id:'app',name:'Delivery App',price:320,detail:'Take orders from home while you’re open',effect:'app',value:1,icon:'🛵',career:true,online:true},
];
export const STAFF = [
  {id:'cashier',name:'Quick Cashier',wage:12,detail:'Serve 25% faster',icon:'💳'},
  {id:'helper',name:'Mix Master',wage:19,detail:'Serve 35% faster',icon:'👩‍🍳'},
  {id:'mascot',name:'Sunny Mascot',wage:9,detail:'Customers wait 45% longer',icon:'🌞'},
  {id:'crier',name:'Town Crier',wage:14,detail:'+15% foot traffic',icon:'📣',career:true},
  {id:'taster',name:'Taste Expert',wage:22,detail:'Taste is 6% better, up to 99%',icon:'👩‍🔬',career:true},
  {id:'rider',name:'Speedy Rider',wage:16,detail:'Takes every app order for you',icon:'🛵',career:true,needs:'app'},
];
export const NEWS = [
  {text:'A perfect day to get outside!',effect:'Park footfall surges',traffic:1.18,location:'park'},
  {text:'Street food is trending across town.',effect:'More lemonade lovers',traffic:1.13},
  {text:'Local roadworks cause minor delays.',effect:'Fewer customers today',traffic:.88},
  {text:'Neighbourhood summer fair opens!',effect:'Suburbs are buzzing',traffic:1.30,location:'suburbs'},
  {text:'Station commuters are in a hurry.',effect:'Busy train platform',traffic:1.30,location:'station'},
  {text:'A beach festival is in full swing.',effect:'Beach crowds grow',traffic:1.40,location:'beach'},
  {text:'A rival stand has opened nearby.',effect:'Customers are comparing prices',price:.90},
  {text:'Fresh lemonade wins local praise!',effect:'Customers are keen to try it',traffic:1.17},
  {text:'The city centre hosts a street market.',effect:'Downtown footfall rises',traffic:1.25,location:'downtown'},
  {text:'A quiet day around town.',effect:'Business as usual',traffic:1},
];
const SKY = ['Sunny','Partly cloudy','Cloudy','Rainy','Heatwave'];
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export const money=n=>'$'+Number(n||0).toFixed(2).replace(/\B(?=(\d{3})+\.)/g,',');
export const round=n=>Math.round(n*100)/100;
export const copy=o=>JSON.parse(JSON.stringify(o));
export const locationById=id=>LOCATIONS.find(l=>l.id===id)||LOCATIONS[0];
export const upgradeById=id=>UPGRADES.find(u=>u.id===id);
export const staffById=id=>STAFF.find(s=>s.id===id);
export function rng(seed){let n=seed>>>0||1;return()=>{n^=n<<13;n^=n>>>17;n^=n<<5;return (n>>>0)/4294967296;};}
export function forecast(seed,day){
  const r=rng((seed*2654435761+day*34183)>>>0);
  const temp=Math.round(13+r()*23);
  const pick=r();
  const kind=temp>=32&&pick>.48?'Heatwave':pick<.17?'Rainy':pick<.39?'Cloudy':pick<.66?'Partly cloudy':'Sunny';
  const weatherFactor=kind==='Rainy'?.62:kind==='Cloudy'?.84:kind==='Heatwave'?1.43:kind==='Sunny'?1.16:1;
  const news=NEWS[Math.floor(r()*NEWS.length)];
  return {temp,kind,weatherFactor,news};
}
export function newGame(mode='career',seed=2026){
  const reputation=Object.fromEntries(LOCATIONS.map(l=>[l.id,42]));
  return {version:VERSION,mode:mode==='challenge'?'challenge':'career',seed,day:1,cash:40,bankAtLastClose:40,
    inventory:{lemons:0,sugar:0,ice:0,cups:0},recipe:{lemons:5,sugar:3,ice:3},price:1.5,
    advertising:0,location:'suburbs',reputation,upgrades:[],staff:[],
    history:[],lastReport:null,totalSold:0,totalRevenue:0,pendingPurchases:0,pendingCapital:0,
    finished:false};
}
/** A van parks for half the rent. */
export const rentOf=(s,id=s.location)=>locationById(id).rent*(s.upgrades.includes('van')?.5:1);
export function dailyCosts(s){return round(rentOf(s)+s.advertising+STAFF.filter(x=>s.staff.includes(x.id)).reduce((a,x)=>a+x.wage,0));}
export function changeRecipe(s,item,qty){
  if(!['lemons','sugar','ice'].includes(item))return {error:'Unknown ingredient'};
  const max=item==='ice'?10:12;
  if(!Number.isInteger(qty)||qty<0||qty>max)return {error:'Outside recipe range'};
  const next=copy(s);next.recipe[item]=qty;return {next};
}
export function buyStock(s,item,index){
  const b=BUNDLES[item]?.[index];if(!b)return {error:'Choose an available bundle.'};
  if(s.cash+1e-9<b.price)return {error:'Not enough cash for this bundle.'};
  const next=copy(s);next.inventory[item]+=b.qty;next.cash=round(next.cash-b.price);next.pendingPurchases=round(next.pendingPurchases+b.price);
  return {next};
}
/** Places this game can use. The shop has to be bought. */
export const canGo=(s,l)=>(!l.career||s.mode==='career')&&(!l.needs||s.upgrades.includes(l.needs));
/** How much a place likes you, out of 100. Older saves don't know the newer places yet. */
export const likes=(s,id=s.location)=>s.reputation[id]??42;
export function chooseLocation(s,id){
  const l=LOCATIONS.find(x=>x.id===id);if(!l)return {error:'Unknown location.'};
  if(!canGo(s,l))return {error:l.needs?'Buy the shop first.':'That’s for Career games.'};
  const next=copy(s);next.location=l.id;return {next};
}
export function setAdvertising(s,price){
  if(![0,2,5,10,20].includes(price))return {error:'Unknown campaign.'};
  const next=copy(s);next.advertising=price;return {next};
}
export function setPrice(s,price){
  if(!Number.isFinite(price)||price<.25||price>5)return {error:'Price must be between $0.25 and $5.'};
  const next=copy(s);next.price=round(Math.round(price*20)/20);return {next};
}
export function buyUpgrade(s,id){
  const u=upgradeById(id);if(!u)return {error:'Unknown upgrade.'};
  if(s.upgrades.includes(id))return {error:'You already own this upgrade.'};
  if((u.grow||u.career)&&s.mode!=='career')return {error:'That’s for Career games.'};
  if(u.needs&&!s.upgrades.includes(u.needs))return {error:`First you need the ${upgradeById(u.needs).name}.`};
  if(s.cash+1e-9<u.price)return {error:'Not enough cash for that upgrade.'};
  const next=copy(s);next.cash=round(s.cash-u.price);next.upgrades.push(id);next.pendingCapital=round(s.pendingCapital+u.price);return {next};
}
export function toggleStaff(s,id){
  if(!staffById(id))return {error:'Unknown employee.'};
  if(staffById(id).career&&s.mode!=='career')return {error:'That’s for Career games.'};
  if(staffById(id).needs&&!s.staff.includes(id)&&!s.upgrades.includes(staffById(id).needs))return {error:`First you need the ${upgradeById(staffById(id).needs).name}.`};
  const next=copy(s);next.staff=s.staff.includes(id)?s.staff.filter(x=>x!==id):[...s.staff,id];return {next};
}
export function recipeScore(recipe,temp){
  const deviation=Math.abs(recipe.lemons-6)*9+Math.abs(recipe.sugar-3)*11+Math.abs(recipe.ice-idealIce(temp))*5;
  return clamp(Math.round(98-deviation),6,98);
}
/** The taste people get: the recipe, and the Taste Expert's touch. */
export const taste=(s,temp=forecast(s.seed,s.day).temp)=>{const q=recipeScore(s.recipe,temp);return s.staff.includes('taster')?Math.max(q,Math.min(99,q+6)):q;};
export function costEstimate(s){
  const unit={lemons:9.6/48,sugar:15/50,ice:5/500,cups:3.75/400};
  return round((s.recipe.lemons*unit.lemons+s.recipe.sugar*unit.sugar+s.recipe.ice*unit.ice)/12+unit.cups);
}
export function startValidation(s){
  if(s.finished)return 'The challenge is complete. Start a new game to play again.';
  if(dailyCosts(s)>s.cash+1e-9)return 'You need enough cash to cover rent, marketing and wages.';
  if(s.inventory.cups<=0)return 'Buy cups before opening your stand.';
  for(const i of ['lemons','sugar','ice'])if(s.recipe[i]>0&&s.inventory[i]<s.recipe[i])return `Not enough ${i} for one pitcher. Buy supplies or change your recipe.`;
  return null;
}
// ---- Catering ----
const PARTIES=['Birthday party','Office lunch','Wedding','School fair','Garden party','Sports day','Village fete','Book club picnic'];
/** The one booking on offer today, the same every time you look. A higher price comes with a fussier host. */
export function booking(s){
  if(!s.upgrades.includes('catering')||s.finished)return null;
  const r=rng((s.seed*48271+s.day*92821+77)>>>0);r();const name=PARTIES[Math.floor(r()*PARTIES.length)],cups=36+12*Math.floor(r()*8),fussy=r(),taste=Math.round((70+fussy*20)/5)*5;
  return {day:s.day,name,cups,taste,pay:Math.round(cups*(1.15+fussy*.55))};
}
export const jobToday=s=>s.job?.day===s.day&&s.upgrades.includes('catering')?s.job:null;
export function takeJob(s){const b=booking(s);if(!b)return {error:'No booking today.'};const next=copy(s);if(jobToday(s))delete next.job;else next.job=b;return {next};}
/** Why today's party can't be served yet, or nothing. */
export function jobProblem(s){const j=jobToday(s);if(!j)return '';const q=taste(s);return q<j.taste?`They want a taste of ${j.taste}%. Yours is ${q}%.`:cupsReady(s)<j.cups?`You need ${j.cups} cups ready.`:'';}
// ---- Branches ----
/** Stands other people run for you once you have the shop, in three sizes. Each earns every day you open, wherever you are. */
export const BRANCH_SIZES=['Cart','Stand','Kiosk'];
const BRANCH_PRICE={suburbs:250,park:350,beach:500,station:700,downtown:900,mall:1200,fair:1500},BRANCH_STEP=[1,2.5,5],BRANCH_SHARE=[.5,.9,1.4],BRANCH_MARGIN=.9;
export const branchPlaces=LOCATIONS.filter(l=>BRANCH_PRICE[l.id]);
/** 0 for no branch, up to 3. */
export const branchLevel=(s,id)=>{const n=s.branches?.[id];return Number.isInteger(n)?clamp(n,0,3):0;};
export const canBranch=s=>s.mode==='career'&&s.upgrades.includes('shop');
/** What the next size costs, or 0 when it can't grow. */
export const branchPrice=(s,id)=>BRANCH_PRICE[id]&&branchLevel(s,id)<3?BRANCH_PRICE[id]*BRANCH_STEP[branchLevel(s,id)]:0;
/** Cups and profit in a day, after its supplies, rent and seller are paid. Without `wx` it's an ordinary day. It uses your recipe. */
export function branchDay(s,id,level=branchLevel(s,id),wx){
  if(!level)return {id,cups:0,earned:0};
  const news=wx&&(!wx.news.location||wx.news.location===id)?wx.news.traffic||1:1,quality=wx?taste(s,wx.temp):85;
  const cups=Math.max(1,Math.round(locationById(id).traffic*(wx?wx.weatherFactor:1)*news*(.74+likes(s,id)/190)*BRANCH_SHARE[level-1]*tasteAppeal(quality)));
  return {id,cups,earned:round(cups*BRANCH_MARGIN)};
}
export const branchesDay=(s,wx)=>canBranch(s)?branchPlaces.filter(l=>branchLevel(s,l.id)).map(l=>branchDay(s,l.id,undefined,wx)):[];
export function growBranch(s,id){
  const price=branchPrice(s,id);if(!canBranch(s))return {error:'Open your own shop first.'};
  if(!price)return {error:'This branch can’t get any bigger.'};if(s.cash+1e-9<price)return {error:'Not enough cash for that branch.'};
  const next=copy(s);next.cash=round(s.cash-price);next.branches={...s.branches,[id]:branchLevel(s,id)+1};next.pendingCapital=round(s.pendingCapital+price);return {next};
}
// ---- Online ----
/** Today's social media, from the drink, the weather, the price and the crew. */
export const socialToday=(s,wx=forecast(s.seed,s.day))=>social(s,{taste:taste(s,wx.temp),temp:wx.temp,kind:wx.kind,price:s.price,staff:s.staff});
export function choosePost(s,id){
  if(!hasPage(s))return {error:'You need the Social Page first.'};if(!postById(id)||!postIdeas(s).some(p=>p.id===id))return {error:'That’s not one of today’s ideas.'};
  const next=copy(s);if(s.post?.day===s.day&&s.post.id===id)delete next.post;else next.post={day:s.day,id};return {next};
}
// ---- Planning ----
/** Cups the pantry can make with today's recipe. */
export function cupsReady(s){
  const pitchers=Math.min(...['lemons','sugar','ice'].map(i=>s.recipe[i]>0?Math.floor(s.inventory[i]/s.recipe[i]):Infinity));
  return Math.max(0,Math.min(s.inventory.cups,pitchers*12));
}
/** Things for the shop only count there. */
const atShop=(s,extra,id=s.location)=>id==='shop'&&s.upgrades.includes(extra);
/** The most people a day can bring. The challenge keeps its first limit, so scores stay comparable.
 *  In Career it sits just above what a fully equipped stand can serve, and your shop has two tills. */
const crowdCap=(s,id=s.location)=>s.mode!=='career'?340:id!=='shop'?480:atShop(s,'tables',id)?720:600;
/** People who would pass on an average day like this one. The real day lands within 14% of it. */
export function footfall(s,id,wx=forecast(s.seed,s.day),played=false){
  const web=socialToday(s,wx);
  const loc=locationById(id),newsFactor=wx.news.location&&wx.news.location!==loc.id?1:(wx.news.traffic||1),adFactor=1+Math.sqrt(s.advertising)*.17;
  return loc.traffic*wx.weatherFactor*newsFactor*adFactor*(.74+likes(s,loc.id)/190)*(s.upgrades.includes('sign')?1.18:1)*(s.upgrades.includes('kiosk')?1.12:1)*(s.upgrades.includes('lights')?1.12:1)*(s.staff.includes('crier')?1.15:1)*(atShop(s,'tables',id)?1.2:1)*(web?played?web.boost:web.expected:1);
}
export const expectedPassers=(s,id=s.location)=>clamp(Math.round(footfall(s,id)),8,crowdCap(s,id));
const most=s=>Math.floor(crowdCap(s)/12)*12;
/** What people think is fair for a cup today. */
const fairFor=(s,wx)=>clamp((.9+(wx.temp-16)*.028)*(1+(likes(s)-42)/350)*(wx.news.price||1),.6,1.85)*(s.upgrades.includes('glass')?1.1:1)*(atShop(s,'gelato')?1.15:1);
const appealOf=(price,fair)=>clamp(1.03-Math.max(0,price-fair)*.35,.10,1);
const tasteAppeal=quality=>clamp(.12+quality/112,.16,.98);
/** The share of people passing who want a cup. */
const keen=(s,quality,priceAppeal)=>clamp(tasteAppeal(quality)*priceAppeal*(.76+likes(s)/200)*(s.upgrades.includes('card')?1.08:1)*(atShop(s,'bike')?1.15:1),.06,.96);
/** Minutes to serve one cup. */
function serviceTime(s){
  let t=7.6;const has=id=>s.upgrades.includes(id);
  if(has('blender'))t*=.75;
  if(has('kiosk'))t*=.60;
  if(has('van'))t*=.70;
  if(atShop(s,'shop'))t*=.6;
  if(s.staff.includes('cashier'))t*=.75;
  if(s.staff.includes('helper'))t*=.65;
  return t;
}
/** The most cups today could sell: a busy day's keen people, or as many as you can serve before closing. */
export function likelyCups(s){
  const wx=forecast(s.seed,s.day),want=Math.min(expectedPassers(s)*1.1,crowdCap(s))*keen(s,taste(s,wx.temp),appealOf(s.price,fairFor(s,wx)));
  return clamp(Math.ceil((Math.min(want+4,480/serviceTime(s))+ordersToday(s).reduce((a,o)=>a+o.cups,0))/12)*12,12,most(s));
}
/** Cups to be ready for: what the player chose for today, or what today could sell. */
export function streetTarget(s){
  if(s.target?.place===s.location&&s.target.day===s.day&&Number.isInteger(s.target.cups))return clamp(s.target.cups,12,most(s));
  return likelyCups(s);
}
/** Cups to have ready in all: the street and today's party. */
export const targetCups=s=>streetTarget(s)+(jobToday(s)?.cups||0);
export function setTarget(s,cups){const next=copy(s);next.target={place:s.location,day:s.day,cups:clamp(Math.round(cups/12)*12,12,most(s))};return {next};}
/** The cheapest packs that cover what is missing. */
export function cheapestPacks(item,need){
  const [a,b,c]=BUNDLES[item];let best={cost:0,packs:[0,0,0],qty:0};if(need<=0)return best;best=null;
  for(let k=0;k<=Math.ceil(need/c.qty);k++)for(let j=0;j<=Math.ceil(Math.max(0,need-k*c.qty)/b.qty);j++){
    const i=Math.ceil(Math.max(0,need-k*c.qty-j*b.qty)/a.qty),cost=round(i*a.price+j*b.price+k*c.price),qty=i*a.qty+j*b.qty+k*c.qty;
    if(!best||cost<best.cost||(cost===best.cost&&qty>best.qty))best={cost,packs:[i,j,k],qty};
  }
  return best;
}
/** One shopping trip that makes the stand ready for `cups`, or for as many as today's cash allows. */
export function restockPlan(s,cups=targetCups(s)){
  const purse=s.cash-dailyCosts(s);
  for(let want=cups;want>=12;want-=12){
    const items={};let cost=0;
    for(const i of STOCK_ITEMS){const need=(i==='cups'?want:want/12*s.recipe[i])-s.inventory[i];items[i]=cheapestPacks(i,need);cost=round(cost+items[i].cost);}
    if(cost<=purse+1e-9)return {cups:want,cost,items,short:want<cups};
  }
  return null;
}
export function restock(s,cups){
  const plan=restockPlan(s,cups);if(!plan)return {error:'Not enough cash for supplies.'};
  const next=copy(s);for(const i of STOCK_ITEMS)next.inventory[i]+=plan.items[i].qty;
  next.cash=round(next.cash-plan.cost);next.pendingPurchases=round(next.pendingPurchases+plan.cost);return {next,plan};
}
/** Extra supplies sent for while the stand is open. Quick, and about three times the price. */
export function rushOrder(s){return {cups:24,cost:Math.max(6,Math.ceil(24*costEstimate(s)*3*4)/4)};}
export function idealIce(temp){return temp>=29?5:temp>=23?4:temp>=17?3:2;}
export function satisfactionOf(quality,priceAppeal,queueWalks,visitors,stockouts){
  return clamp(Math.round(quality*.53+priceAppeal*31+Math.max(0,1-queueWalks/Math.max(visitors,1)) * 17-(stockouts>0?14:0)),5,99);
}

/** Simulate one complete day without mutation. A timeline drives the visual animation.
 *  `events` are things done while open: {at, price}, {at, rush:true} or {at, order:id} for an app order, with `at` in minutes. Everything before an event stays as it was,
 *  so the day can be worked out again after each one. */
export function simulateDay(state,events=[]){
  const error=startValidation(state);if(error)return {error};
  const s=copy(state),day=state.day,loc=locationById(state.location),wx=forecast(s.seed,day);
  const r=rng(((s.seed+23)*783217+day*961748941)>>>0);
  const traffic=footfall(s,loc.id,wx,true),web=socialToday(s,wx);
  const visitors=clamp(Math.round(traffic*(.86+r()*.28)),8,crowdCap(s,loc.id));
  const quality=taste(s,wx.temp);
  const fairPrice=fairFor(s,wx);
  const appeal=price=>appealOf(price,fairPrice);
  let priceAppeal=appeal(s.price);
  const qualityAppeal=tasteAppeal(quality);
  const willing=()=>keen(s,quality,priceAppeal);
  let willingness=willing();
  const service=serviceTime(s);
  let patience=17;
  if(s.upgrades.includes('awning'))patience*=1.35;
  if(s.staff.includes('mascot'))patience*=1.45;
  if(s.upgrades.includes('radio'))patience*=1.25;
  const timeline=[];
  // The party is packed first thing, so its stock is gone before the first customer.
  const wanted=jobToday(s),job=wanted&&!jobProblem(s)?wanted:null;
  if(job){s.inventory.cups-=job.cups;for(const i of ['lemons','sugar','ice'])s.inventory[i]-=s.recipe[i]*job.cups/12;}
  delete s.job;const catering=job?job.pay:0;
  let sold=0,walked=0,notInterested=0,stockouts=0,queueWalks=0,remaining=0,nextAvailable=0,pitchers=0;
  let peakQueue=0,waitMinutes=0,queuedCustomers=0;
  const overhead=dailyCosts(s),unit=costEstimate(s),orders=ordersToday(s),todo=[...events,...(s.staff.includes('rider')?orders.map(o=>({at:o.at+4,order:o.id})):[])].sort((a,b)=>a.at-b.at),repriced=events.some(e=>e.price);
  let cents=0,appealSum=0,rushes=0,rushSpent=0;
  /** Pours one cup, starting a new jug when the last is empty. False when something has run out. */
  const pour=()=>{
    if(s.inventory.cups<=0)return false;
    if(remaining===0){
      if(['lemons','sugar','ice'].some(i=>s.inventory[i]<s.recipe[i]))return false;
      for(const i of ['lemons','sugar','ice'])s.inventory[i]-=s.recipe[i];
      pitchers++;remaining=12;
    }
    remaining--;s.inventory.cups--;return true;
  };
  const packed=[];let orderCents=0,orderCups=0;
  const pack=id=>{const o=orders.find(x=>x.id===id);if(!o||packed.includes(id)||Math.min(s.inventory.cups,remaining+Math.floor(cupsReady({...s,inventory:{...s.inventory,cups:1e6}})))<o.cups)return;
    for(let i=0;i<o.cups;i++)pour();packed.push(id);orderCents+=Math.round(o.pay*100);orderCups+=o.cups;};
  for(let k=0;k<visitors;k++){
    const at=(k+r()*.7)/visitors*480;
    while(todo.length&&todo[0].at<=at){
      const e=todo.shift();
      if(e.price){s.price=clamp(round(Math.round(e.price*20)/20),.25,5);priceAppeal=appeal(s.price);willingness=willing();}
      if(e.order!==undefined)pack(e.order);
      if(e.rush){const o=rushOrder(s);if(s.cash-overhead+(cents+orderCents)/100-rushSpent+1e-9>=o.cost){rushes++;rushSpent=round(rushSpent+o.cost);s.inventory.cups+=o.cups;for(const i of ['lemons','sugar','ice'])s.inventory[i]+=s.recipe[i]*o.cups/12;}}
    }
    appealSum+=priceAppeal;
    if(r()>willingness){
      notInterested++;timeline.push({type:'pass',at,reaction:'browsing'});continue;
    }
    const servedAt=Math.max(at,nextAvailable);
    const wait=Math.max(0,servedAt-at);
    // Only customers who can be served before closing can make a purchase.
    // The virtual queue uses exactly the same capacity and patience as the report.
    const queueAhead=wait>0?Math.max(1,Math.ceil(wait/service)):0;
    if(wait>patience||servedAt+service>480){
      walked++;queueWalks++;timeline.push({type:'queue',at,wait,queueAhead,reaction:'impatient'});continue;
    }
    if(!pour()){
      walked++;stockouts++;timeline.push({type:'stockout',at,wait:0,queueAhead:0,reaction:'sold-out'});continue;
    }
    sold++;cents+=Math.round(s.price*100);nextAvailable=servedAt+service;
    if(wait>0){queuedCustomers++;waitMinutes+=wait;peakQueue=Math.max(peakQueue,queueAhead);}
    const delighted=quality>=65&&s.price<=fairPrice*1.25;
    timeline.push({type:'sold',at,servedAt,wait,queueAhead,price:s.price,reaction:delighted?'happy':'okay'});
  }
  for(const e of todo)if(e.order!==undefined)pack(e.order);
  for(const e of todo)if(e.price)s.price=clamp(round(Math.round(e.price*20)/20),.25,5);
  if(repriced)priceAppeal=appealSum/visitors;
  const revenue=cents/100;
  const spentSupplies=round((pitchers*12+(job?.cups||0))*unit);
  const rushExtra=round(rushSpent-rushes*24*unit);
  delete s.post;if(web)s.followers=web.followers;if(hasApp(s))s.stars=starsAfter(s,packed.length,quality);
  const branches=branchesDay(state,wx),branchPay=round(branches.reduce((a,b)=>a+b.earned,0)),branchCups=branches.reduce((a,b)=>a+b.cups,0);
  const orderPay=orderCents/100;
  const profit=round(revenue+catering+branchPay+orderPay-overhead-spentSupplies-rushExtra);
  s.cash=round(s.cash+revenue+catering+branchPay+orderPay-overhead-rushSpent);s.pendingPurchases=round(s.pendingPurchases+rushSpent);
  const satisfaction=satisfactionOf(quality,priceAppeal,queueWalks,visitors,stockouts);
  const reputationChange=clamp((satisfaction-65)*.09+(sold>0?1.7:-2)-(walked>sold?1.5:0),-6,6);
  s.reputation[loc.id]=clamp(Math.round((likes(s,loc.id)+reputationChange)*10)/10,10,100);
  // Good lemonade slowly wins people over at the branches too.
  for(const b of branches)if(b.id!==loc.id)s.reputation[b.id]=clamp(Math.round((likes(s,b.id)+(quality-65)*.03)*10)/10,10,100);
  const expiredIce=s.upgrades.includes('cooler')?Math.floor(s.inventory.ice*.35):s.inventory.ice;
  s.inventory.ice-=expiredIce;
  const expiredLemons=s.upgrades.includes('fridge')?0:Math.floor(s.inventory.lemons*.08);
  s.inventory.lemons-=expiredLemons;
  const currentBank=round(s.cash);
  const cashFlow=round(s.cash-state.bankAtLastClose);
  const report={day,location:loc.id,locationName:loc.name,weather:wx.kind,temp:wx.temp,news:wx.news.text,
    visitors,sold,walked,notInterested,stockouts,queueWalks,queuedCustomers,peakQueue,averageWait:queuedCustomers?round(waitMinutes/queuedCustomers):0,pitchers,quality,satisfaction,
    revenue,overhead,ingredients:spentSupplies,profit,cashFlow,paidForStock:s.pendingPurchases,paidForUpgrades:s.pendingCapital,
    expiredIce,expiredLemons,bank:currentBank,rep:Math.round(s.reputation[loc.id]),fairPrice:round(fairPrice),
    price:s.price,recipe:{...s.recipe},priceAppeal:round(priceAppeal),qualityAppeal:round(qualityAppeal),rushes,rushExtra,...(wanted?{party:{name:wanted.name,cups:wanted.cups,pay:catering}}:{}),...(branches.length?{branches:{pay:branchPay,cups:branchCups,list:branches}}:{}),
    ...(hasApp(s)?{app:{offered:orders.length,packed,cups:orderCups,pay:orderPay,stars:s.stars}}:{}),...(web?{social:{post:web.post,fits:web.fits,viral:web.viral,star:web.star,loved:web.loved,gain:web.gain,followers:web.followers}}:{})};
  s.totalSold+=sold+(job?.cups||0)+branchCups+orderCups;s.totalRevenue=round(s.totalRevenue+revenue+catering+branchPay+orderPay);
  s.history.push(report);if(s.history.length>365)s.history.shift();
  s.lastReport=report;s.day++;
  s.pendingPurchases=0;s.pendingCapital=0;s.bankAtLastClose=currentBank;
  s.finished=s.mode==='challenge'&&day>=30;
  return {next:s,report,timeline};
}
export function isValidSave(s){
  return !!s&&typeof s==='object'&&s.version===VERSION&&Number.isInteger(s.day)&&s.day>=1&&s.day<100000&&
    Number.isFinite(s.cash)&&s.cash>=-1000000&&Array.isArray(s.upgrades)&&Array.isArray(s.staff)&&
    Array.isArray(s.history)&&s.history.length<=365&&LOCATIONS.some(l=>l.id===s.location)&&
    ['lemons','sugar','ice','cups'].every(i=>Number.isSafeInteger(s.inventory?.[i])&&s.inventory[i]>=0)&&
    ['lemons','sugar','ice'].every(i=>Number.isInteger(s.recipe?.[i])&&s.recipe[i]>=0&&s.recipe[i]<=12)&&
    Number.isFinite(s.price)&&s.price>=.25&&s.price<=5&&
    Number.isFinite(s.seed)&&s.reputation&&typeof s.reputation==='object';
}

// ---- After closing ----
/** What customers would say, taken from the real recipe and price. The strongest complaint comes first. */
export function comments(r){
  const out=[],k=r.recipe,ice=idealIce(r.temp),add=(say,mood,weight)=>out.push({say,mood,weight});if(!k)return [];
  if(r.stockouts)add('None left? I came all this way!','sad',r.stockouts*2+4);
  if(r.queueWalks)add('That queue was too long for me.','sad',r.queueWalks*2+3);
  if(k.lemons>7)add('Ooh, too sour!','sad',(k.lemons-6)*9);if(k.lemons<5)add('Tastes a bit watery.','sad',(6-k.lemons)*9);
  if(k.sugar>4)add('Far too sweet.','sad',(k.sugar-3)*11);if(k.sugar<2)add('It needs more sugar.','sad',(3-k.sugar)*11);
  if(k.ice<ice-1)add('It was warm!','sad',(ice-k.ice)*6);if(k.ice>ice+1)add('Mostly ice.','sad',(k.ice-ice)*6);
  if(r.price>r.fairPrice*1.25)add('A bit dear for lemonade.','sad',Math.round((r.price/r.fairPrice-1)*40));
  out.sort((a,b)=>b.weight-a.weight);
  if(r.quality>=88)add('Best lemonade in town!','happy',0);else if(r.quality>=70)add('Lovely and fresh.','happy',0);
  if(r.price<=r.fairPrice)add('What a bargain!','happy',0);
  return out.slice(0,3);
}
/** The one thing that cost the most sales, and where to fix it. */
export function verdict(r){
  if(r.recipe){
    const lost={stock:r.stockouts,queue:r.queueWalks,price:r.notInterested*(1-r.priceAppeal),taste:r.notInterested*Math.max(0,.98-r.qualityAppeal)};
    const [why,n]=Object.entries(lost).sort((a,b)=>b[1]-a[1])[0],people=Math.round(n);
    if(people>=2&&n>=r.visitors*.03){const some=people+' people';
      return {stock:{why,people,title:'You ran out of supplies',text:some+' left with nothing.',fix:'Get more cups ready'},
        queue:{why,people,title:'The queue was too long',text:some+' gave up waiting.',fix:'See faster equipment'},
        price:{why,people,title:'The price put people off',text:'About '+some+' walked on by.',fix:'Change the price'},
        taste:{why,people,title:'The recipe can be better',text:'About '+some+' weren’t tempted.',fix:'Improve the recipe'}}[why];}
    if(r.profit<0)return {why:'costs',title:'Costs were higher than sales',text:'Rent, adverts and wages came to '+money(r.overhead)+'.',fix:'Look for a cheaper place'};
  }
  return {why:'grow',title:'Nothing held you back',text:'You’re ready for a bigger crowd.',fix:'See busier places'};
}
/** What an upgrade would have done yesterday, in plain words. */
export function upgradeWorth(id,r){
  if(!r)return '';
  if(id==='van'){const rent=locationById(r.location).rent;return rent?'Saves '+money(rent/2)+' a day where you were yesterday':'';}
  if(id==='catering'||['shop','glass','gelato','social','app'].includes(id))return '';
  if(id==='tables')return r.location==='shop'?'About '+Math.max(1,Math.round(r.visitors*.2))+' more people yesterday':'';
  if(id==='bike')return r.location==='shop'?'About '+Math.max(1,Math.round(r.sold*.15))+' more sales yesterday':'';
  if(id==='card')return 'About '+Math.max(1,Math.round(r.sold*.08))+' more sales yesterday';
  if(id==='lights')return 'About '+Math.max(1,Math.round(r.visitors*.12))+' more people yesterday';
  if(id==='sign')return 'About '+Math.max(1,Math.round(r.visitors*.18))+' more people yesterday';
  if(id==='cooler')return r.expiredIce?'Saves '+Math.round(r.expiredIce*.65)+' of yesterday’s '+r.expiredIce+' melted ice':'';
  if(id==='fridge')return r.expiredLemons?'Saves the '+r.expiredLemons+' lemons lost yesterday':'';
  return r.queueWalks?r.queueWalks+(r.queueWalks===1?' person':' people')+' left the queue yesterday':'Nobody left the queue yesterday';
}
