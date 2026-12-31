import {STORAGE_KEY,STOCK_ITEMS,BUNDLES,LOCATIONS,UPGRADES,STAFF,clamp,money,round,forecast,newGame,dailyCosts,changeRecipe,buyStock,chooseLocation,setAdvertising,setPrice,buyUpgrade,toggleStaff,costEstimate,startValidation,simulateDay,isValidSave,locationById,cupsReady,expectedPassers,targetCups,setTarget,cheapestPacks,rentOf,canGo,likes,taste,streetTarget,booking,jobToday,jobProblem,takeJob,socialToday,choosePost,branchPlaces,branchLevel,branchPrice,branchDay,branchesDay,canBranch,growBranch,BRANCH_SIZES,restockPlan,restock,rushOrder,idealIce,satisfactionOf,comments,verdict,upgradeWorth} from './engine.mjs';
import {sceneSVG} from './scene.mjs';
import {STAND_FEATURES,standTier,standFeatures} from './stand-art.mjs';
import {makeStage} from './stage.mjs';
import {icon,lineIcon,weatherIcon} from './icons.mjs';
import {bump,buzz,coins,confetti,countUp} from './juice.mjs';
import {POSTS,postById,postIdeas,postToday,fanBoost,followersOf,hasPage,hasApp,starsOf,ordersToday,influencerToday,ORDER_WAIT} from './online.mjs';
import {goalsFor,goalDone,checkGoals,bestRun,nextBuy,fasterBuy} from './goals.mjs';
import {setSound,unlock,play,street as streetSound} from './sound.mjs';

const $=id=>document.getElementById(id);
const e=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cap=s=>s[0].toUpperCase()+s.slice(1);
const PHONE='(max-width:830px),(max-height:500px)';      // the same query as style.css
const DAY=20000,MINUTES=480,RUSH_TIME=15;
const TIPS=['A higher price earns more on each cup, but fewer people buy.','Hot days call for more ice. On cool days, use less.','Leftover ice melts overnight, so buy only what you need.','Each place remembers you. Happy customers come back.','A busy place needs fast service, or the queue walks away.','A good recipe is about balance. More isn’t always better.'];

// ---- Saved things ----
const SETTINGS='lemonade-inc-settings';
const settings={sound:true,music:true,buzz:true,speed:1,guide:true,...(()=>{try{return JSON.parse(localStorage.getItem(SETTINGS))||{};}catch{return {};}})()};
if(![1,2].includes(settings.speed))settings.speed=1;
function set(o){Object.assign(settings,o);try{localStorage.setItem(SETTINGS,JSON.stringify(settings));}catch{}setSound(settings);}
function load(){try{const raw=localStorage.getItem(STORAGE_KEY);if(raw){const obj=JSON.parse(raw);if(isValidSave(obj))return obj;}}catch{}return newGame('career',20261017);}
const store=()=>{try{localStorage.setItem(STORAGE_KEY,JSON.stringify(game));}catch{notify('This browser won’t save. Use Export in Settings.');}};
let firstRun=(()=>{try{return !localStorage.getItem(STORAGE_KEY);}catch{return true;}})();
let game=load(),phase='planning',activeTab='recipe',mobileView='home',preview=null,installEvent=null;
let feedbackTimer=0,toastTimer=0,notificationTimer=0;

// ---- The open day ----
let sim=null,start=null,events=[],playback=[],playbackIndex=0,minute=0,speed=1,simFrame=0,lastFrame=0,played=0,lastVisualAt=-1000,lastFeedbackAt=-1000;
let live={visitors:0,sold:0,left:0,out:0,takings:0,served:0,orders:new Set(),orderPay:0},streak=0,closing=0,won=[];
const career=()=>game.mode==='career';
const wxNow=()=>forecast(game.seed,game.day);

function notify(message){const n=$('notification');n.textContent=message;n.classList.add('visible');clearTimeout(notificationTimer);notificationTimer=setTimeout(()=>n.classList.remove('visible'),2900);}
const heading=(name,title,sub)=>`<div class="panel-title">${icon(name,44)}<div><h2>${e(title)}</h2><p>${sub}</p></div></div>`;
const tip=(name,title,body)=>`<div class="tip">${icon(name,34)}<div>${title?`<b>${e(title)}</b>`:''}${e(body)}</div></div>`;
const locked=()=>phase!=='planning';
const stepper=(label,value,down,up,item='')=>`<div class="stepper"><button type="button" class="step" data-action="${down}" data-item="${item}" aria-label="Less ${label}" ${locked()?'disabled':''}>${lineIcon('minus')}</button><output aria-label="${label}">${e(value)}</output><button type="button" class="step" data-action="${up}" data-item="${item}" aria-label="More ${label}" ${locked()?'disabled':''}>${lineIcon('plus')}</button></div>`;

/** The one change that would help the recipe most today. */
function recipeTip(short){
  const r=game.recipe,ice=idealIce(wxNow().temp),off=[['lemons',6-r.lemons,9],['sugar',3-r.sugar,11],['ice',ice-r.ice,5]].filter(x=>x[1]).sort((a,b)=>Math.abs(b[1]*b[2])-Math.abs(a[1]*a[2]))[0];
  if(!off)return short?'perfect':'Perfect for today’s weather.';
  const [item,n]=off,unit=item;
  return short?(n>0?'add ':'less ')+unit:n>0?`Try more ${item==='lemons'?'lemons':item}${item==='ice'?', it’s '+wxNow().temp+'°C today':''}.`:`Try less ${item==='lemons'?'lemon':item}${item==='ice'?', it’s only '+wxNow().temp+'°C today':''}.`;
}
function recipePanel(){
  const q=taste(game);
  return heading('recipe','Recipe','For one jug, which fills 12 cups.')+
    [['lemons','Sour and fresh'],['sugar','Sweet'],['ice','Cold']].map(([n,sub])=>`<div class="row">${icon(n,40)}<div class="grow"><strong>${cap(n)}</strong><small>${sub}</small></div>${stepper(n,game.recipe[n],'recipe-down','recipe-up',n)}</div>`).join('')+
    `<div class="row"><div class="grow"><div class="line"><span>Taste today</span><span>${q}%</span></div><div class="meter"><i style="width:${q}%"></i></div><div class="line"><small>Ingredients for one cup</small><span>${money(costEstimate(game))}</span></div></div></div>`+
    tip('bulb','',recipeTip());
}
const cupsOf=item=>item==='cups'?game.inventory.cups:game.recipe[item]?Math.floor(game.inventory[item]/game.recipe[item])*12:null;
function supplyPanel(){
  const want=targetCups(game),street=streetTarget(game),party=want-street,ready=cupsReady(game),plan=restockPlan(game,want);
  const buy=ready>=want?`<p class="line"><span>You have everything for ${want} cups.</span></p>`:plan?`<button type="button" class="primary-button wide" data-action="restock">Buy what’s missing · ${money(plan.cost)}<small>${plan.short?`Your cash covers ${plan.cups} cups`:`Makes you ready for ${plan.cups} cups`}</small></button>`:`<p class="line negative"><span>Not enough cash for another jug.</span></p>`;
  return heading('stock','Stock',`You can make <b>${ready} cups</b> now.`)+
    `<div class="ready"><div class="row"><div class="grow"><strong>Cups for today</strong><small>About ${expectedPassers(game)} people will pass by${party?`. The party needs ${party} more`:''}</small></div>${stepper('cups for today',street,'target-down','target-up')}</div>${buy}</div>`+
    STOCK_ITEMS.map(item=>{
      const n=cupsOf(item),need=(item==='cups'?want:want/12*game.recipe[item])-game.inventory[item],packs=cheapestPacks(item,need).packs,best=need>0?packs.findIndex(x=>x):-1;
      return `<div class="stock-row"><div class="stock-head">${icon(item,34)}<span><strong>${cap(item)}: ${game.inventory[item]}</strong><small class="${n!==null&&n<want?'short':''}">${n===null?'Not in your recipe':`Enough for ${n} cups`}${item==='ice'&&!game.upgrades.includes('cooler')?', melts tonight':''}</small></span></div><div class="bundle-options">${BUNDLES[item].map((b,j)=>`<button type="button" class="bundle ${j===best?'best':''}" data-action="buy-stock" data-item="${item}" data-index="${j}" ${locked()||game.cash<b.price?'disabled':''}>${j===best?'<em>Best value</em>':''}+${b.qty}<span>${money(b.price)}</span><small>${(b.price/b.qty*100).toFixed(b.price/b.qty<.02?1:0)}¢ each</small></button>`).join('')}</div></div>`;}).join('');
}
function pricePanel(){
  const wx=wxNow(),h=game.lastReport,mood=h?.fairPrice?(game.price>h.fairPrice*1.25?'Yesterday’s customers would call this dear.':game.price<=h.fairPrice?'Yesterday’s customers would call this a bargain.':'Yesterday’s customers would call this fair.'):wx.temp>=26?'Thirsty weather. People pay a little more.':wx.temp<18?'Cool weather. Keep the price friendly.':'Pleasant weather. A normal price does well.';
  return heading('price','Price and adverts',career()?'You can change the price while you’re open, too.':'Fixed for the day once you open.')+
    `<div class="price-zone"><div><button type="button" class="step" data-action="price-down" aria-label="Lower price" ${locked()?'disabled':''}>${lineIcon('minus')}</button><span class="big-price">${money(game.price)}</span><button type="button" class="step" data-action="price-up" aria-label="Higher price" ${locked()?'disabled':''}>${lineIcon('plus')}</button></div><p>A cup costs you ${money(costEstimate(game))}, so you earn <b>${money(game.price-costEstimate(game))}</b> on each.</p><p>${mood}</p></div>`+
    `<strong>Adverts for today</strong><div class="ad-list">${[[0,'None'],[2,'Flyers'],[5,'Posters'],[10,'Radio'],[20,'TV']].map(([a,n])=>`<button type="button" data-action="ad" data-value="${a}" ${locked()?'disabled':''} class="ad-button ${a===game.advertising?'selected':''}" aria-pressed="${a===game.advertising}">$${a}<small>${n}</small></button>`).join('')}</div>`+
    tip('megaphone','',`About ${expectedPassers(game)} people will pass by today${game.advertising?`, ${Math.max(0,expectedPassers(game)-expectedPassers({...game,advertising:0}))} of them thanks to adverts`:''}.`);
}
function newsFor(id){const n=wxNow().news;if(n.location===id)return ['+'+Math.round((n.traffic-1)*100)+'% '+({park:'sunny outing',suburbs:'summer fair',station:'rush hour',beach:'beach festival',downtown:'street market'}[id]||'event'),''];return null;}
function placesPanel(){
  const wx=wxNow(),w=Math.round((wx.weatherFactor-1)*100),n=wx.news,all=!n.location&&n.traffic&&n.traffic!==1?Math.round((n.traffic-1)*100):0,signed=x=>(x>0?'+':'−')+Math.abs(x)+'%';
  return heading('suburbs','Places',`${wx.kind} today${w?`: ${signed(w)} people everywhere`:''}${all?`, town news ${signed(all)}`:''}.`)+
    LOCATIONS.filter(l=>canGo(game,l)).sort((a,b)=>(b.id===game.location)-(a.id===game.location)||(b.id==='shop')-(a.id==='shop')).map(l=>{const here=game.location===l.id,p=expectedPassers(game,l.id),event=newsFor(l.id),level=clamp(Math.round(p/45),1,5),mine=rentOf(game,l.id),dear=mine>rentOf(game)&&mine>game.cash;   // you can always move somewhere cheaper, however little cash is left
      return `<div class="option ${here?'on':''}"><img src="./assets/place-${l.id}.webp" alt="" loading="lazy" width="192" height="120"><div class="grow"><strong>${e(l.name)}</strong><small><span class="busy" aria-hidden="true">${[1,2,3,4,5].map(i=>`<i class="${i<=level?'f':''}"></i>`).join('')}</span>about ${p} people</small><small>${Math.round(likes(game,l.id))}% like you here${canBranch(game)&&branchLevel(game,l.id)?`, branch: ${BRANCH_SIZES[branchLevel(game,l.id)-1].toLowerCase()}`:''}</small>${event?`<small class="chip">${event[0]}</small>`:''}</div><button type="button" class="tiny-button ${here?'plain':''}" data-action="location" data-id="${l.id}" ${locked()||here||dear?'disabled':''}>${here?'Here':mine?money(mine).replace('.00','')+'<small>a day</small>':'Free'}</button></div>`;}).join('');
}
function upgradePanel(){
  const own=id=>game.upgrades.includes(id),stand=x=>!x.grow&&!x.needs&&!x.online&&(career()||!x.career),yours=UPGRADES.filter(x=>own(x.id)),left=f=>UPGRADES.filter(x=>f(x)&&!own(x.id)).map(upgradeRow).join('');
  const u=UPGRADES.find(x=>x.id===preview&&!game.upgrades.includes(x.id));
  return heading('awning','Upgrades','Tap one to see it on your stand.')+
    `<div class="upgrade-showcase">${stage?`<canvas class="upgrade-showcase-art" id="stand-portrait" width="380" height="210" aria-hidden="true"></canvas>`:''}<b>${u?`With the ${e(u.name)}`:`Yours now: ${e(standTier(game.upgrades))}, ${standFeatures(game.upgrades).length} of ${career()?STAND_FEATURES.length:6} stand upgrades`}</b></div>`+
    nextRow()+(career()?(left(x=>x.grow)?`<h3>Grow the business</h3>${left(x=>x.grow)}<p class="done">With your own shop you can open branches all over town.</p>`:'')+(own('shop')?branchPanel():'')+(own('shop')&&left(x=>x.needs==='shop')?`<h3>For your shop</h3>${left(x=>x.needs==='shop')}`:'')+(left(stand)?'<h3>For your stand</h3>':''):'')+left(stand)+
    (yours.length?`<h3>Yours</h3><div class="badges">${yours.map(x=>`<span>${icon(x.id,22)}${e(x.name)}<small>${e(x.detail)}</small></span>`).join('')}</div>`:'');
}
/** One row for each place you can open a branch in. */
function branchPanel(){
  const all=branchesDay(game),pay=all.reduce((a,b)=>a+b.earned,0),usd=n=>'$'+Math.round(n).toLocaleString('en-GB');
  return `<h3>Branches</h3><p class="done">${all.length?`${all.length} open, earning about ${usd(pay)} a day.`:'Someone else runs the stand, and you get the profit every day you open.'}</p>`+branchPlaces.map(l=>{
    const n=branchLevel(game,l.id),price=branchPrice(game,l.id),lack=price-game.cash,now=branchDay(game,l.id).earned,next=n<3?branchDay(game,l.id,n+1).earned:0;
    return `<div class="option ${n?'on':''}">${icon(l.id,44)}<div class="grow"><strong>${e(l.name)}</strong><small>${n?`${BRANCH_SIZES[n-1]}, earns about ${usd(now)} a day`:`Earns about ${usd(next)} a day`}</small>${n&&next?`<small class="positive">${usd(next-now)} more as a ${BRANCH_SIZES[n].toLowerCase()}</small>`:''}</div><button type="button" class="tiny-button ${price?'':'plain'}" data-action="branch" data-id="${l.id}" aria-label="${n?'Grow':'Open'} the branch: ${e(l.name)}" ${locked()||!price||lack>1e-9?'disabled':''}>${price?`${usd(price)}<small>${lack>1e-9?usd(Math.ceil(lack))+' short':n?'Grow':'Open'}</small>`:'Full size'}</button></div>`;}).join('');
}
function upgradeRow(x){
  const own=game.upgrades.includes(x.id),worth=own?'':upgradeWorth(x.id,game.lastReport),lack=x.price-game.cash,first=x.needs&&!game.upgrades.includes(x.needs)?UPGRADES.find(u=>u.id===x.needs):null;
  return `<div class="option ${own?'on':''} ${preview===x.id&&!own?'seen':''}"><button type="button" class="see" data-action="preview-upgrade" data-id="${x.id}" aria-label="See the ${e(x.name)}">${icon(x.id,44)}<span class="grow"><strong>${e(x.name)}</strong><small>${e(x.detail)}</small>${first?`<small>Comes after the ${e(first.name)}</small>`:worth?`<small class="positive">${e(worth)}</small>`:''}</span></button><button type="button" class="tiny-button ${own?'plain':''}" data-action="upgrade" data-id="${x.id}" ${locked()||own||first||lack>1e-9?'disabled':''}>${own?'Yours':'$'+x.price.toLocaleString('en-GB')+(lack>1e-9?`<small>${money(lack)} short</small>`:'')}</button></div>`;
}
function staffPanel(){
  const wage=STAFF.filter(s=>game.staff.includes(s.id)).reduce((a,s)=>a+s.wage,0);
  return heading('helper','Crew',wage?`They cost ${money(wage)} a day.`:'Paid each day you open.')+
    STAFF.filter(s=>(career()||!s.career)&&(!s.needs||game.upgrades.includes(s.needs))).map(s=>{const on=game.staff.includes(s.id);return `<div class="option ${on?'on':''}">${icon(s.id,48)}<div class="grow"><strong>${e(s.name)}</strong><small>${e(s.detail)}</small><small>$${s.wage} a day</small></div><button type="button" class="tiny-button ${on?'plain':''}" data-action="staff" data-id="${s.id}" ${locked()?'disabled':''}>${on?'Let go':'Hire'}</button></div>`;}).join('')+
    tip('clock','',game.lastReport?.queueWalks?`${game.lastReport.queueWalks} people left the queue last time. Faster hands help.`:'Crew pay off once people start leaving the queue.');
}
/** A bar towards the next thing to buy. */
function nextRow(){
  const u=nextBuy(game);if(!u)return '';const lack=u.price-game.cash,part=clamp(game.cash/u.price*100,2,100);
  return `<div class="next">${icon(u.id,36)}<div class="grow"><div class="line"><span>${e(u.name)}</span><span>${lack>1e-9?`${money(lack)} to go`:'You can buy it'}</span></div><div class="meter"><i style="width:${part}%"></i></div></div></div>`;
}
/** The nearest goals first, then the ones already reached. */
function goalList(){
  const all=goalsFor(game),done=all.filter(x=>goalDone(game,x)),open=all.filter(x=>!goalDone(game,x)).slice(0,4);
  return `<h3>Goals: ${done.length} of ${all.length}</h3>`+open.map(x=>{const at=Math.min(x.of,Math.max(0,Math.floor(x.at(game))));return `<div class="goal">${icon(x.icon,34)}<div class="grow"><div class="line"><span>${e(x.name)}</span>${x.of>1?`<small>${at.toLocaleString('en-GB')} of ${x.of.toLocaleString('en-GB')}</small>`:''}</div><div class="meter"><i style="width:${at/x.of*100}%"></i></div></div></div>`;}).join('')+
    (done.length?`<div class="badges">${done.map(x=>`<span>${icon(x.icon,22)}${e(x.name)}</span>`).join('')}</div>`:'');
}
function resultsPanel(){
  const h=game.history.slice(-12),top=Math.max(15,...h.map(x=>Math.abs(Number(x.profit)||0))),best=game.history.length?Math.max(...game.history.map(x=>Number(x.profit)||0)):0,r=game.lastReport;
  return heading('stats','Stats',career()?'Career: no time limit.':`30-day challenge: ${Math.max(0,31-game.day)} days left.`)+
    `<div class="result-top"><div><small>Cups sold</small><b>${game.totalSold.toLocaleString()}</b></div><div><small>All sales</small><b>${money(game.totalRevenue)}</b></div><div><small>Best profit</small><b>${money(best)}</b></div></div>${goalList()}<h3>Profit each day</h3>`+
    (h.length?`<div class="stat-bar">${h.map(d=>{const p=Number(d.profit)||0;return `<div class="stat-column" title="Day ${Number(d.day)}: ${money(p)}"><i class="${p<0?'loss':''}" style="height:${Math.max(3,Math.round(Math.abs(p)/top*100))}%"></i><span>${Number(d.day)}</span></div>`;}).join('')}</div>${h.some(d=>d.profit<0)?'<p class="muted">Red days lost money.</p>':''}`:'<p class="muted">Your first day will show up here.</p>')+
    (r?tip('report',`Day ${Number(r.day)}, ${locationById(r.location).name}`,`${r.sold} cups, ${money(r.profit)} profit, ${r.satisfaction}% happy.`)+`<button type="button" class="secondary-button wide" style="margin-top:14px" data-action="last-report">See the last report</button>`:'');
}
/** Posts, followers and the delivery app. */
function onlinePanel(){
  const own=id=>game.upgrades.includes(id),up=id=>upgradeRow(UPGRADES.find(u=>u.id===id)),r=game.lastReport,n=followersOf(game),num=x=>Math.round(x).toLocaleString('en-GB');let out=heading('social','Online','Get known, and sell to people at home.');
  if(!hasPage(game))out+=up('social');
  else{
    const chosen=postToday(game),wx=wxNow(),ctx={taste:taste(game),temp:wx.temp,kind:wx.kind,price:game.price,staff:game.staff},was=r?.social,p=was?.post&&postById(was.post);
    out+=`<div class="fans"><div><b>${num(n)}</b><small>followers</small></div><div><b>+${Math.round((socialToday(game).expected-1)*100)}%</b><small>more people today</small></div></div>`+
      (influencerToday(game)?`<p class="done">An influencer is in town today. They post about you if the taste is 85% or more. Yours is ${ctx.taste}%.</p>`:'')+
      `<h3>Today’s post</h3>${postIdeas(game).map(x=>{const on=chosen===x,ok=x.fits(ctx);return `<button type="button" class="option post ${on?'on':''}" data-action="post" data-id="${x.id}" aria-pressed="${on}" ${locked()?'disabled':''}>${icon(x.icon,40)}<span class="grow"><strong>${e(x.name)}</strong><small class="${ok?'positive':''}">${ok?'A great fit today: about 12% more people':e(x.hint)}</small></span><em>${on?'Posted':'Post'}</em></button>`;}).join('')}`+
      (was?`<div class="feed">${icon(was.viral?'flame':p?p.icon:'social',30)}<span><b>${was.viral?'Your post went viral!':p?`Yesterday: ${e(p.name)}`:'You didn’t post yesterday'}</b>${was.gain?`${num(was.gain)} new followers`:'No new followers'}${was.loved?', helped by an influencer':''}</span></div>`:'');
  }
  out+='<h3>Delivery app</h3>';
  if(!hasApp(game))return out+up('app');
  const a=r?.app,rider=game.staff.includes('rider'),s=STAFF.find(x=>x.id==='rider');
  return out+`<div class="fans"><div><b>${icon('star',26)}${starsOf(game).toFixed(1)}</b><small>good drinks raise it</small></div><div><b>${ordersToday(game).length}</b><small>orders coming today</small></div></div>`+
    (a?`<p class="done">Yesterday you packed ${a.packed.length} of ${a.offered} orders for ${money(a.pay)}.</p>`:'<p class="done">Tap an order when it pops up over the street. It uses cups from your stand.</p>')+
    `<div class="option ${rider?'on':''}">${icon('rider',48)}<div class="grow"><strong>${s.name}</strong><small>${s.detail}</small><small>$${s.wage} a day</small></div><button type="button" class="tiny-button ${rider?'plain':''}" data-action="staff" data-id="rider" ${locked()?'disabled':''}>${rider?'Let go':'Hire'}</button></div>`;
}
const PANEL={recipe:recipePanel,supplies:supplyPanel,pricing:pricePanel,locations:placesPanel,upgrades:upgradePanel,staff:staffPanel,online:onlinePanel,results:resultsPanel};
const TABS=[['recipe','recipe','Recipe'],['supplies','stock','Stock'],['pricing','price','Price'],['locations','place','Places'],['upgrades','upgrade','Upgrades'],['staff','crew','Crew'],['online','phone','Online'],['results','stats','Stats']];
const BUSINESS=new Set(['pricing','locations','upgrades','staff','online']);
const viewOf=tab=>BUSINESS.has(tab)?'business':tab;
$('game-tabs').innerHTML=TABS.map(([id,ic,name])=>`<button type="button" class="tab" role="tab" data-tab="${id}" ${BUSINESS.has(id)?'data-business':''}>${lineIcon(ic)}${name}</button>`).join('');
$('mobile-bottom-nav').innerHTML=[['home','stand','Stand'],['recipe','recipe','Recipe'],['supplies','stock','Stock'],['business','business','Business'],['results','stats','Stats']].map(([v,ic,name])=>`<button type="button" data-mobile-nav="${v}">${lineIcon(ic)}${name}</button>`).join('');
$('metric-day-icon').innerHTML=icon('day',22);$('metric-sold-icon').innerHTML=icon('cups',22);$('metric-cash-icon').innerHTML=icon('cash',22);$('settings-button').innerHTML=lineIcon('settings',22);$('queue-icon').innerHTML=icon('people',24);$('streak-icon').innerHTML=icon('flame',22);

function selectMobileView(view){mobileView=view;if(view==='business'){if(!BUSINESS.has(activeTab))activeTab='pricing';}else if(view!=='home')activeTab=view;preview=null;$('control-panel').scrollTop=0;renderPanel();renderCoach();}
function openTab(tab){activeTab=tab;mobileView=viewOf(tab);preview=null;$('control-panel').scrollTop=0;renderPanel();renderCoach();}
// On an upright phone these screens keep a live strip of the street above them. Upgrades and Places have their own pictures.
const PEEK=new Set(['recipe','supplies','pricing','staff','results']),upright=matchMedia('(max-width:830px) and (min-height:690px)');
function peek(){
  const on=!!stage&&upright.matches&&mobileView!=='home'&&PEEK.has(activeTab);document.body.classList.toggle('peek',on);if(!stage)return;
  stage.peek=on;if(on||phase!=='report'){const h=$('scene-stage').clientHeight;stage.clearOf(on&&h?(h+20)/2/h:0);}
}
function renderPanel(){
  document.body.dataset.mobileView=mobileView;peek();
  document.querySelectorAll('[data-mobile-nav]').forEach(b=>{if(b.dataset.mobileNav===mobileView)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
  if(activeTab==='online'&&!career())activeTab='upgrades';
  document.querySelectorAll('[data-tab]').forEach(t=>{t.hidden=t.dataset.tab==='online'&&!career();const on=t.dataset.tab===activeTab;t.classList.toggle('active',on);t.setAttribute('aria-selected',String(on));});
  $('control-panel').innerHTML=(locked()?`<p class="tip" style="margin:0 0 10px">${icon('clock',26)}${phase==='running'?'You’re open. Changes wait until closing time.':'Start the next day to make changes.'}</p>`:'')+PANEL[activeTab]();
  const art=$('stand-portrait');if(art)stage?.portrait(art,game.upgrades.includes(preview)?null:preview);
}

// ---- The street ----
// Drawn in 3D. Without WebGL the older drawn scene stands in, and the game plays the same.
const stage=makeStage($('scene-stage'),$('scene-people'));if(stage)stage.heard=play;
function shortNews(wx){const n=wx.news;if(n.location)return locationById(n.location).name.replace('The ','').replace('Sunny ','').replace('Train ','')+' is busy';if(n.price)return 'A rival is in town';return n.traffic>1?'More people about':n.traffic<1?'Fewer people about':'';}
/** What is left to sell, for the jugs, the ice bucket and the crates. */
function pantry(){
  const open=phase==='running'&&start,s=open?start:game,r=s.recipe,jugs=open?Math.ceil(live.served/12)-rushes(minute)*2+(party()?.cups||0)/12:0,left=i=>Math.max(0,s.inventory[i]-jugs*r[i]);
  return {cups:open?cupsLeft():phase==='report'?0:cupsReady(s),lemons:left('lemons'),ice:left('ice'),recipe:r};
}
function renderScene(){
  const report=phase==='report'?game.lastReport:null,id=report?.location||game.location,wx=wxNow(),weather=report?.weather||wx.kind,place=locationById(id);
  $('scene-stage').setAttribute('aria-label',`${place.name}. ${standTier(game.upgrades)}, crew of ${game.staff.length}.`);
  if(stage){stage.show({place:id,upgrades:game.upgrades,staff:game.staff,weather,phase,stock:pantry(),rival:!!wx.news.price,branch:game&&canBranch(game)?branchLevel(game,id):0});stage.speed=phase==='running'?speed:1;}
  else $('scene-art').innerHTML=sceneSVG(id,weather);
  const temp=report?.temp??wx.temp;$('weather').innerHTML=icon(weatherIcon(weather),24)+`<b>${temp}°</b>`;$('weather').setAttribute('aria-label',`${temp}°C, ${weather}`);
  const news=shortNews(wx);$('pill-news').hidden=phase!=='planning'||!news;$('pill-news').innerHTML=icon('news',26)+`<span>${e(news)}</span>`;
  $('pill-place').innerHTML=icon(id,28)+`<span>${e(place.name)}</span>`;$('pill-place').disabled=locked();
  $('scene-queue').hidden=phase!=='running';
  if(phase!=='running'){setStreak(0);$('scene-feedback').classList.remove('visible');$('scene-toast').classList.remove('show');}
  streetSound({shop:'downtown',fair:'mall'}[id]||id,weather);
}

// ---- Under the street ----
/** What the big button does now: open, restock and open, or lead you to whatever stops you. */
function mainButton(){
  const ready=cupsReady(game),want=targetCups(game),plan=ready<want?restockPlan(game,want):null,costs=dailyCosts(game),rent=rentOf(game);
  const go=(title,sub,tab)=>({html:`${title}<small>${sub}</small>`,action:'go',tab});
  if(costs>game.cash+1e-9){
    if(rent&&(game.cash<rent||costs-rent<=game.cash))return go('Pick a cheaper place',`${costs>rent?`Today costs ${money(costs)}`:`Rent here is ${money(rent)}`} and you have ${money(game.cash)}`,'locations');
    if(game.staff.length)return go('Trim your costs',`Today costs ${money(costs)} and you have ${money(game.cash)}`,'staff');
    return go('Trim your costs',`Today costs ${money(costs)} and you have ${money(game.cash)}`,'pricing');
  }
  if(ready>=want&&!startValidation(game))return {html:`Open<small>Ready for ${ready} cups</small>`,action:'open-day'};
  if(plan&&plan.cups>ready)return {html:`Restock &amp; open · ${money(plan.cost)}<small>Ready for ${plan.cups} cups</small>`,action:'restock-open',also:ready?`Open with ${ready}`:''};
  if(ready&&!startValidation(game))return {html:`Open<small>Ready for ${ready} cups</small>`,action:'open-day'};
  return {...go('Change the plan',`No jug you can afford with ${money(game.cash)}`,'recipe'),broke:true};
}
/** Today's booking, once you do catering. */
function partyRow(){
  const b=booking(game);if(!b)return '';const on=!!jobToday(game),bad=on&&jobProblem(game);
  return `<button type="button" class="party ${on?'on':''}" data-action="job" aria-pressed="${on}">${icon('catering',34)}<span class="grow"><b>${e(b.name)}: ${b.cups} cups for $${b.pay}</b><small>${bad?e(bad):on?'Booked. It leaves when you open.':`They want a taste of ${b.taste}% or more`}</small></span><em>${on?'Cancel':'Take it'}</em></button>`;
}
function renderDock(){
  const d=$('dock');
  if(phase==='planning'){
    const wx=wxNow(),ready=cupsReady(game),want=targetCups(game),q=taste(game),b=mainButton(),costs=dailyCosts(game);
    const card=(tab,ic,name,value,bad='')=>`<button type="button" class="card ${bad}" data-action="go" data-tab-to="${tab}">${icon(ic,36)}<span><small>${name}</small><b>${value}</b></span></button>`;
    d.innerHTML=`<div class="cards">${card('recipe','recipe','Recipe',`${q}%, ${recipeTip(true)}`)}${card('pricing','price','Price',money(game.price)+' a cup')}${card('supplies','stock','Stock',ready?`For ${ready} cups`:'Nothing ready',ready<Math.min(want,12)?'bad':'')}${card('locations','people','Expected',`About ${expectedPassers(game)} people`)}</div>`+
      partyRow()+`<div class="action-row"><button type="button" class="primary-button" id="main-button" data-action="${b.action}" ${b.tab?`data-tab-to="${b.tab}"`:''}>${b.html}</button>${b.also?`<button type="button" class="secondary-button" data-action="open-day">${b.also}</button>`:b.broke?`<button type="button" class="secondary-button" data-action="new-game">New game</button>`:''}</div>`+
      (hasPage(game)&&!postToday(game)?`<button type="button" class="dock-hint nudge" data-action="go" data-tab-to="online">${influencerToday(game)?'An influencer is in town. ':''}Choose today’s post</button>`:`<p class="dock-hint">${costs?`Today’s rent, adverts and wages: ${money(costs)}`:e(TIPS[game.day%TIPS.length])}</p>`);
  }else if(phase==='running'){
    d.innerHTML=`<div class="day-clock" id="day-clock"><i></i></div><div class="live"><div><small>Passed by</small><b id="live-visitors">0</b></div><div><small>Sold</small><b id="live-sold">0</b></div><div><small>Sales</small><b id="live-revenue">$0.00</b></div><div><small>Happy</small><b id="live-satisfaction">…</b></div></div>`+
      `<div class="live-tools">${career()?`<div class="live-price"><button type="button" class="step" data-action="live-price" data-value="-1" aria-label="Lower price">${lineIcon('minus')}</button><output><span id="live-price">${money(start.price)}</span><small>a cup</small></output><button type="button" class="step" data-action="live-price" data-value="1" aria-label="Higher price">${lineIcon('plus')}</button></div>`:''}<div class="speeds" role="group" aria-label="Speed">${[[0,'Pause'],[1,'1×'],[2,'2×']].map(([v,n])=>`<button type="button" data-action="speed" data-value="${v}" aria-pressed="${v===speed}" aria-label="${n}">${v?n:lineIcon('pause')}</button>`).join('')}</div></div>`+
      `<div class="action-row">${career()?`<button type="button" class="rush" id="rush" data-action="rush" hidden></button>`:''}<button type="button" class="secondary-button wide" id="skip" data-action="skip-day">Skip to closing time</button></div><p class="dock-hint" id="live-left"></p>`;
    updateLive();
  }else d.innerHTML=game.finished?`<div class="action-row"><button type="button" class="secondary-button" data-action="last-report">Last report</button><button type="button" class="primary-button" data-action="continue-day">Challenge results</button></div>`:`<div class="action-row"><button type="button" class="secondary-button" data-action="last-report">Report</button><button type="button" class="primary-button" data-action="continue-day">Plan day ${game.day}</button></div>`;
}
/** Big sums drop the cents, so the top bar stays on one line. */
const cashText=n=>n>=1000?'$'+Math.floor(n).toLocaleString('en-GB'):money(n);
function render(){
  $('metric-day').textContent='Day '+(phase==='report'?game.day-1:game.day)+(career()?'':'/30');$('metric-sold').textContent=game.totalSold.toLocaleString();
  $('metric-cash').textContent=cashText(phase==='running'?cashNow():game.cash);$('metric-cash').parentElement.classList.toggle('low',phase==='planning'&&game.cash<dailyCosts(game));
  renderPanel();renderScene();renderDock();renderCoach();
}
function saveAndRender(next){game=next;store();render();}
function apply(result,sound='click'){if(result?.error){notify(result.error);play('no');return false;}if(result?.next){saveAndRender(result.next);play(sound);}return true;}

// ---- First day guide ----
let step=0;
const guiding=()=>settings.guide&&game.day===1&&phase!=='report'&&!game.history.length;
function renderCoach(){
  const c=$('coach'),phone=matchMedia(PHONE).matches;document.querySelectorAll('.point').forEach(x=>x.classList.remove('point'));
  c.hidden=!guiding()||!$('overlay').hidden||phone&&mobileView!=='home'&&(phase==='running'||step<2&&activeTab!==['recipe','supplies'][step]);if(c.hidden)return;
  const home=mobileView==='home'&&phone,point=s=>document.querySelector(s)?.classList.add('point');let title,text;
  if(phase==='running'){title='You’re open!';text=career()?'Watch the queue. Change the price or speed any time.':'Watch the queue. Pause or speed up any time.';}
  else if(step===0){title='1 of 3: Mix';text=activeTab==='recipe'&&!home?'Use + and − until the taste is good, then tap Next.':'Tap Recipe to mix your first jug.';if(home||activeTab!=='recipe')point('.cards [data-tab-to=recipe]');}
  else if(step===1){title='2 of 3: Buy';text=cupsReady(game)?'You have enough to start. Tap Next.':activeTab==='supplies'&&!home?'The yellow button buys everything you need.':'Tap Stock to buy lemons, sugar, ice and cups.';if(!cupsReady(game))point(activeTab==='supplies'&&!home?'.ready .primary-button':'.cards [data-tab-to=supplies]');}
  else{title='3 of 3: Open';text=home||!phone?'Tap the big button to open your stand.':'Go back to your stand and open it.';point(home||!phone?'#main-button':'[data-mobile-nav=home]');}
  c.innerHTML=`${icon('vendor',36)}<p><small>${title}</small><br>${text}</p>${phase==='running'||step>1?'':'<button type="button" data-action="coach-next">Next</button>'}${phase==='running'?'':'<button type="button" data-action="coach-skip">Skip</button>'}`;
}

// ---- Boxes over the game ----
function showDialog(markup,kind=''){$('dialog').className='dialog '+kind;$('dialog').innerHTML=markup;$('dialog').scrollTop=0;$('overlay').hidden=false;$('dialog').querySelector('.primary-button,button')?.focus({preventScroll:true});}
function hideDialog(){$('overlay').hidden=true;$('overlay').classList.remove('see-through');stage?.clearOf(0);renderCoach();}
function chooseGameDialog(first=false){
  showDialog(`<img src="./assets/lemonade-inc-icon.webp" alt="" class="logo"><h2>${first?'Lemonade Inc.':'Start a new game?'}</h2><p>${first?'You have $40, a table and a jug. Which game?':`This ends the game you’re playing now, on day ${game.day} with ${money(game.cash)}.`}</p>`+
    `<button type="button" class="mode-card" data-action="select-mode" data-id="career">${icon('stand',48)}<span><b>Career</b><small>No time limit. Change the price and send for supplies while you’re open.</small></span></button>`+
    `<button type="button" class="mode-card" data-action="select-mode" data-id="challenge">${icon('trophy',48)}<span><b>30-day challenge</b><small>Earn all you can in 30 days. Your plan is fixed once you open.</small></span></button>`+
    (first?'':`<div class="dialog-actions"><button type="button" class="secondary-button" data-action="close-dialog">Keep playing</button></div>`),'pair');
}
function settingsDialog(){
  const toggle=(key,ic,name,sub)=>`<button type="button" class="set" data-action="toggle" data-id="${key}" aria-pressed="${settings[key]}">${lineIcon(ic)}<span>${name}<small>${sub}</small></span><em>${settings[key]?'On':'Off'}</em></button>`;
  const act=(action,ic,name,sub='')=>`<button type="button" class="set" data-action="${action}">${lineIcon(ic)}<span>${name}${sub?`<small>${sub}</small>`:''}</span></button>`;
  showDialog(`<h2>Settings</h2>${toggle('sound','sound','Sounds','Street, coins and customers')}${toggle('music','music','Music','A quiet tune')}${'vibrate' in navigator?toggle('buzz','phone','Buzz','A tiny shake for each sale'):''}`+
    `<div class="set-pair">${act('export','export','Export','Save a copy')}${act('import','import','Import','Load a copy')}</div>${act('new-game','restart','New game','Career or 30-day challenge')}`+
    (!settings.guide?act('guide','help','First-day guide','Show it in the next new game'):'')+(installEvent?act('install','phone','Install','Add to your home screen'):'')+
    `<div class="dialog-actions"><button type="button" class="primary-button" data-action="close-dialog">Done</button></div>`,'pair');
}
const FIX={stock:'supplies',queue:'upgrades',price:'pricing',taste:'recipe',costs:'locations',grow:'locations'},FIX_ICON={stock:'stock',queue:'clock',price:'price',taste:'recipe',costs:'cash',grow:'trophy'};
const moodIcon=v=>v>=70?'happy':v>=50?'okay':'sad';
/** One line of advice for the day, and the screen that puts it right. */
function reportAdvice(r){
  const v=verdict(r),a={...v,tab:FIX[v.why],icon:FIX_ICON[v.why]};
  // Only point at something that is still there to buy or hire. With all of it, a higher price is what shortens the queue.
  if(v.why==='queue'&&!fasterBuy(game))return ['cashier','helper'].some(x=>!game.staff.includes(x))?{...a,tab:'staff',fix:'See faster crew'}:{...a,tab:'pricing',fix:'Raise the price'};
  if(v.why==='grow'&&canBranch(game)&&branchPlaces.some(l=>branchPrice(game,l.id)))return {...a,tab:'upgrades',text:'Time to grow your branches.',fix:'See branches'};
  return a;
}
function reportDialog(fresh=false){
  const r=game.lastReport,a=reportAdvice(r),said=comments(r),extra=r.rushExtra?` − extra for quick delivery ${money(r.rushExtra)}`:'',bought=round((r.paidForStock||0)+(r.paidForUpgrades||0)),minus=n=>n<0?'−'+money(-n):money(n),last=phase==='report',best=bestDay(r);
  showDialog(`<div class="r-left"><p class="eyebrow">Day ${Number(r.day)}, ${e(locationById(r.location).name)}</p>${best?`<p class="badge">${icon('trophy',22)}Best day yet</p>`:''}<p class="big-profit ${r.profit>=0?'positive':'negative'}" id="big-profit" style="margin:0">${minus(r.profit)}</p><p class="muted" style="margin:0">${r.profit>=0?'profit':'loss'} today</p>`+
    `<div class="dialog-grid"><div class="dialog-stat"><small>Cups sold</small><b>${icon('cups',22)}${r.sold}</b></div><div class="dialog-stat"><small>Passed by</small><b>${icon('people',22)}${r.visitors}</b></div><div class="dialog-stat"><small>Happy</small><b>${icon(moodIcon(r.satisfaction),22)}${r.satisfaction}%</b></div></div></div>`+
    `<div class="verdict">${icon(a.icon,40)}<div class="grow"><b>${e(a.title)}</b>${e(a.text)}</div>${game.finished?'':`<button type="button" class="tiny-button" data-action="fix" data-tab-to="${a.tab}">${e(a.fix)}</button>`}</div>`+
    (last&&won.length?`<div class="won">${icon('flag',30)}<span><b>${won.length>1?won.length+' goals reached':'Goal reached'}</b>${won.slice(0,2).map((x,i)=>e(i?x.name[0].toLowerCase()+x.name.slice(1):x.name)).join(', ')}${won.length>2?` and ${won.length-2} more`:''}</span></div>`:'')+
    `<div class="says">${(last?said.slice(0,2):said).map(c=>`<span>${icon(c.mood,26)}“${e(c.say)}”</span>`).join('')}</div>`+
    (r.party&&!r.party.pay?`<p class="muted">The ${e(r.party.name).toLowerCase()} got no drinks, so nobody paid.</p>`:'')+
    (r.app||r.social?.gain||r.social?.viral?`<div class="branches web"><b>${[r.app?`App: ${r.app.packed.length} of ${r.app.offered} orders${r.app.pay?`, +${money(r.app.pay)}`:''}`:'',r.social?.gain?`${r.social.viral?'Viral! ':''}+${r.social.gain.toLocaleString('en-GB')} followers`:''].filter(Boolean).join(' · ')}</b></div>`:'')+
    (r.branches?`<div class="branches"><b>Branches: +${money(r.branches.pay)}</b><span>${r.branches.list.map(b=>`<i>${icon(b.id,24)}$${Math.round(b.earned)}</i>`).join('')}</span></div>`:'')+
    `<div class="sum">Sales ${money(r.revenue)}${r.party?.pay?` + ${e(r.party.name).toLowerCase()} ${money(r.party.pay)}`:''}${r.app?.pay?` + app orders ${money(r.app.pay)}`:''}${r.branches?` + branches ${money(r.branches.pay)}`:''} − ingredients ${money(r.ingredients)} − rent, adverts and wages ${money(r.overhead)}${extra} = <b>${minus(r.profit)}</b><br>Your cash is now <b>${money(r.bank)}</b>${bought?`, after ${money(bought)} spent on ${r.paidForUpgrades?(r.paidForStock?'supplies and upgrades':'upgrades'):'supplies'}`:''}.</div>`+
    (last&&!game.finished?nextRow():'')+`<div class="dialog-actions">${last?`<button type="button" class="primary-button" data-action="continue-day">${game.finished?'Challenge results':`Plan day ${game.day}`}</button>`:`<button type="button" class="primary-button" data-action="close-dialog">Close</button>`}</div>`,'report'+(last?' closing':''));
  $('overlay').classList.toggle('see-through',last);
  if(last&&stage){const d=$('dialog'),s=$('scene-stage').getBoundingClientRect(),right=d.offsetLeft+d.offsetWidth,top=d.offsetTop;
    if(top>90&&s.left<10)stage.clearOf((top/2+26)/s.height);else if(s.right-right>200)stage.clearOf(0,(right/2+s.right/2-s.left)/s.width);}
  if(!fresh)return;
  if(won.length&&!best){confetti(50,.5,.35);buzz(settings.buzz,[20,60,20]);}
  countUp($('big-profit'),r.profit,minus,v=>play('tick',v),()=>{
    if(won.length&&!best)play('best');else if(best){confetti(80,.5,.3);play('best');buzz(settings.buzz,[20,60,20,60,40]);}else play(r.profit>=0?'good':'sad');
    if($('big-profit'))bump($('big-profit'),1.12);
  });
}
function challengeDialog(){
  const total=game.history.reduce((a,b)=>a+(Number(b.profit)||0),0);
  showDialog(`${icon('trophy',72)}<h2>30 days done!</h2><p>Here’s what your stand made.</p><div class="dialog-grid two"><div class="dialog-stat"><small>Profit</small><b>${money(total)}</b></div><div class="dialog-stat"><small>Cash</small><b>${money(game.cash)}</b></div><div class="dialog-stat"><small>Cups sold</small><b>${game.totalSold}</b></div><div class="dialog-stat"><small>Sales</small><b>${money(game.totalRevenue)}</b></div></div><div class="dialog-actions"><button type="button" class="secondary-button" data-action="report-stats">Stats</button><button type="button" class="primary-button" data-action="new-game">Play again</button></div>`);
}
function newRun(mode){firstRun=false;stopDay();game=newGame(mode,Math.floor(Date.now()%2147483647));phase='planning';activeTab='recipe';mobileView='home';step=0;hideDialog();store();render();}

// ---- While open ----
function showStreetFeedback(message){const el=$('scene-feedback');el.textContent=message;el.classList.add('visible');clearTimeout(feedbackTimer);feedbackTimer=setTimeout(()=>el.classList.remove('visible'),1400);}
const REGULARS=['Otis','Pip','Mabel'];let paraded=false,known=0;
const LINES={happy:['Yum!','So good!','Lovely!','Refreshing!','Mmm!'],okay:['Thanks!','Cheers.','Not bad.','It’s all right.'],queue:['Too slow!','I can’t wait.','What a queue!'],stockout:['Sold out?','None left?','Oh no!'],dear:['Too dear!','How much?','No thanks.']};
function spawnVisitor(ev,index){
  const pick=k=>LINES[k][index%LINES[k].length],dear=ev.type==='pass'&&sim.report.priceAppeal<.86&&index%3===0;
  // Once a place likes you, the same faces come back every day: one at 50%, two at 62%, all three at 74%.
  const friends=clamp(Math.floor((likes(start)-38)/12),0,3),regular=ev.type==='sold'&&ev.reaction==='happy'&&known<friends&&live.visitors>3+known*5?known++:undefined;
  stage?.spawn({type:ev.type,reaction:ev.reaction,regular,say:regular!==undefined?`${REGULARS[regular]}: The usual!`:ev.type==='sold'?pick(ev.reaction==='happy'?'happy':'okay'):ev.type==='pass'?(dear?pick('dear'):''):pick(ev.type),index:index+start.day,rain:forecast(start.seed,start.day).kind==='Rainy'});
}
/** Happy customers in a row. Someone leaving the queue, or a so-so cup, ends it. It's for show and never changes your sales. */
function setStreak(n){
  const el=$('streak'),was=streak;streak=n;el.hidden=n<5;if(n<5||n===was)return;
  $('streak-count').textContent=n;if([10,25,50,100,150,200].includes(n)){bump(el,1.35);confetti(16+Math.min(40,n/2),.78,.2);play('streak');buzz(settings.buzz,[15,40,25]);showStreetFeedback(n+' happy customers in a row!');}
}
function flashSale(price){
  const from=stage?.shown&&stage.till();if(from)coins(from,$('metric-cash-icon'),price>=2?3:2,()=>bump($('metric-cash')));buzz(settings.buzz,12);const el=$('scene-toast');el.innerHTML=icon('cash',20)+'+'+money(price);el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),650);}
const priceNow=()=>{let p=start.price;for(const x of events)if(x.price&&x.at<=minute)p=x.price;return p;};
const rushes=before=>events.filter(x=>x.rush&&x.at<=before).length;
const cashNow=()=>round(start.cash-dailyCosts(start)+live.takings+live.orderPay+(live.party?party()?.pay||0:0)-rushes(MINUTES)*rushOrder(start).cost);
const party=()=>sim?.report.party?.pay?sim.report.party:null;                // a party that really goes ahead today
const cupsLeft=()=>Math.max(0,cupsReady(start)-(party()?.cups||0)+rushes(minute)*24-live.served);
function updateLive(){
  if(phase!=='running'||!$('live-sold'))return;
  const mood=satisfactionOf(sim.report.quality,sim.report.priceAppeal,live.left,live.visitors,live.out),left=cupsLeft();stage?.pantry(pantry());const coming=events.find(x=>x.rush&&x.at>minute);
  $('live-visitors').textContent=live.visitors;$('live-sold').textContent=live.sold;$('live-revenue').textContent=money(live.takings);$('metric-sold').textContent=(start.totalSold+live.sold).toLocaleString();$('metric-cash').textContent=cashText(cashNow());
  const m=live.visitors<2?'…':icon(moodIcon(mood),22)+mood+'%';if($('live-satisfaction').dataset.v!==m){$('live-satisfaction').innerHTML=m;$('live-satisfaction').dataset.v=m;}
  $('live-left').textContent=coming?'Your delivery is on its way.':left?`${left} ${left===1?'cup':'cups'} left`:'You’ve sold out.';
  const rush=$('rush');if(!rush)return;
  const order=rushOrder(start),poor=cashNow()<order.cost,show=!coming&&left<=6&&minute<430;
  $('skip').textContent=show?'Skip':'Skip to closing time';$('skip').classList.toggle('wide',!show);if(rush.hidden===show)rush.hidden=!show;
  if(show){rush.disabled=poor;const text=poor?`${left?'Nearly out':'Sold out'}. A quick delivery costs ${money(order.cost)}`:`${icon('stock',32)}<span>${left?'Nearly out!':'Sold out!'} Send for ${order.cups} more · ${money(order.cost)}</span>`;if(rush.dataset.v!==text){rush.innerHTML=text;rush.dataset.v=text;}}
}
/** Work the day out again after something is changed while open. Everything up to now stays exactly as it was. */
function replan(event){
  const next=simulateDay(start,[...events,event]);if(next.error)return false;
  if(event.rush&&next.report.rushes<=(sim.report.rushes||0))return false;
  events.push(event);sim=next;makePlayback();playbackIndex=playback.findIndex(x=>x.at>minute);if(playbackIndex<0)playbackIndex=playback.length;return true;
}
function makePlayback(){
  playback=sim.timeline.flatMap((event,index)=>[{kind:'arrival',at:event.at,event,index},...(event.type==='sold'?[{kind:'sale',at:event.servedAt,event,index}]:[])]).sort((a,b)=>a.at-b.at||(a.kind==='arrival'?-1:1));
}
function changeLivePrice(by){
  const price=clamp(round(priceNow()+by*.05),.25,5);if(price===priceNow())return;
  events=events.filter(x=>!(x.price&&x.at>minute-.5));                       // several quick taps count as one change
  if(replan({at:minute,price})){$('live-price').textContent=money(price);play(by>0?'up':'down');}
}
function sendRush(){
  if(cashNow()<rushOrder(start).cost)return;
  if(replan({at:minute+RUSH_TIME,rush:true})){play('truck');showStreetFeedback('Supplies are on their way');updateLive();}else notify('It’s too late for a delivery today.');
}
// ---- App orders ----
/** Orders wait over the street until you take them, or until the customer gives up. A rider takes them all. */
function showOrders(){
  const box=$('orders'),mine=phase==='running'&&start?ordersToday(start):[];if(!mine.length){if(box.firstChild)box.textContent='';return;}
  if(start.staff.includes('rider')){for(const o of mine)if(!live.orders.has(o.id)&&minute>o.at+6&&sim.report.app.packed.includes(o.id))packed(o);return;}
  const open=mine.filter(o=>!live.orders.has(o.id)&&minute>=o.at&&minute<o.at+ORDER_WAIT).slice(0,2),key=open.map(o=>o.id).join();
  if(box.dataset.v!==key){const fresh=open.some(o=>!(box.dataset.v||'').split(',').includes(String(o.id)));box.dataset.v=key;
    box.innerHTML=open.map(o=>`<button type="button" data-action="order" data-id="${o.id}">${icon('app',32)}<span><b>${e(o.name)}: ${o.cups} cups</b><i><u></u></i></span><em>${money(o.pay)}</em></button>`).join('');if(fresh){play('ping');buzz(settings.buzz,[10,40,10]);}}
  open.forEach((o,i)=>{box.children[i].querySelector('u').style.width=100-(minute-o.at)/ORDER_WAIT*100+'%';});
}
function packed(o){
  live.orders.add(o.id);live.orderPay=round(live.orderPay+o.pay);live.served+=o.cups;stage?.life.courier();const from=stage?.shown&&stage.till();if(from)coins(from,$('metric-cash-icon'),4,()=>bump($('metric-cash'),1.2));
  showStreetFeedback(`${o.name}’s order is on its way: +${money(o.pay)}`);play('coin',3);lastFeedbackAt=played;updateLive();
}
function takeOrder(id){
  const o=ordersToday(start).find(x=>x.id===id);if(!o||live.orders.has(id))return;const ev={at:minute,order:id},next=simulateDay(start,[...events,ev]);
  if(!next.report?.app.packed.includes(id)||cupsLeft()<o.cups){notify('You don’t have enough cups left for that order.');play('no');return;}
  replan(ev);packed(o);buzz(settings.buzz,20);showOrders();
}
function setSpeed(v){speed=v;if(v)set({speed:v});if(stage)stage.speed=v;document.querySelectorAll('[data-action=speed]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.value)===v)));}
function frame(t){
  if(phase!=='running'||!sim)return;
  const halted=!$('overlay').hidden,dt=Math.min(100,Math.max(0,t-lastFrame))*(halted?0:speed);lastFrame=t;played+=dt;if(stage)stage.speed=halted?0:speed;
  minute=Math.min(MINUTES,minute+dt/DAY*MINUTES);const progress=minute/MINUTES;
  if(!live.party&&minute>150&&party()){live.party=true;const from=stage?.shown&&stage.till();if(from)coins(from,$('metric-cash-icon'),6,()=>bump($('metric-cash'),1.3));showStreetFeedback(`${party().name} served: +$${party().pay}`);play('buy');buzz(settings.buzz,[15,30,15]);lastFeedbackAt=played;}
  while(playbackIndex<playback.length&&playback[playbackIndex].at<=minute){
    const step=playback[playbackIndex++],ev=step.event;
    if(step.kind==='arrival'){
      live.visitors++;if(ev.type==='queue')live.left++;if(ev.type==='stockout')live.out++;if(ev.type==='queue'||ev.type==='stockout')setStreak(0);if(ev.type==='sold')live.served++;
      if(played-lastVisualAt>490||live.visitors<=2){spawnVisitor(ev,step.index);lastVisualAt=played;}
      if((ev.type==='stockout'||ev.type==='queue')&&played-lastFeedbackAt>1350){showStreetFeedback(ev.type==='stockout'?'Sold out: a customer left':'Long queue: a customer left');play('sad');lastFeedbackAt=played;}
    }else{
      live.sold++;live.takings=round(live.takings+ev.price);stage?.sale();setStreak(ev.reaction==='happy'?streak+1:0);
      if(played-lastFeedbackAt>560){flashSale(ev.price);play(live.sold%3===1&&streak<5?'pour':'coin',streak>=5?Math.floor(streak/4):0);lastFeedbackAt=played;}
    }
  }
  if(!paraded&&minute>190&&minute<330&&forecast(start.seed,start.day).news.location===start.location){paraded=true;if(stage?.life.parade()){showStreetFeedback('Here comes the parade!');play('march');lastFeedbackAt=played;}}
  let queue=0;for(const ev of sim.timeline)if(ev.type==='sold'&&ev.at<=minute&&ev.servedAt>minute)queue++;
  $('queue-count').textContent=String(queue);$('day-clock').firstElementChild.style.width=progress*100+'%';
  if(!live.star&&minute>120&&sim.report.social?.star){live.star=true;const yes=sim.report.social.loved;stage?.spawn({vip:'influencer',type:yes?'sold':'pass',reaction:'happy',say:yes?'This is going online!':'Not for my page.',index:1});showStreetFeedback(yes?'An influencer loves your lemonade!':'An influencer walked on by');play(yes?'viral':'down');lastFeedbackAt=played;}
  if(!live.viral&&minute>40&&sim.report.social?.viral){live.viral=true;showStreetFeedback('Your post is going viral!');confetti(40,.5,.3);play('viral');lastFeedbackAt=played;}
  showOrders();
  stage?.progress(progress,queue);updateLive();
  if(progress<1)simFrame=requestAnimationFrame(frame);else finishDay();
}
function openDay(){
  if(phase!=='planning')return;
  const result=simulateDay(game);if(result.error){notify(result.error);play('no');return;}
  won=[];paraded=false;known=0;sim=result;start=game;events=[];phase='running';mobileView='home';speed=settings.speed;minute=played=playbackIndex=0;lastVisualAt=lastFeedbackAt=-1000;live={visitors:0,sold:0,left:0,out:0,takings:0,served:0,party:false,orders:new Set(),orderPay:0};
  makePlayback();render();play('open');lastFrame=performance.now();simFrame=requestAnimationFrame(frame);
}
function stopDay(){cancelAnimationFrame(simFrame);clearTimeout(closing);closing=0;simFrame=0;sim=start=null;events=[];playback=[];clearTimeout(feedbackTimer);clearTimeout(toastTimer);$('orders').textContent='';$('orders').dataset.v='';}
function finishDay(){
  if(phase!=='running'||!sim)return;
  const run=Math.max(sim.next.bestRun||0,bestRun(sim.timeline)),reached=checkGoals({...sim.next,bestRun:run}),next=reached.next;won=reached.fresh;stopDay();phase='report';mobileView='home';game=next;if(settings.guide)set({guide:false});
  const good=game.lastReport.profit>=0;render();store();stage?.close(good?1:-1);play('close');
  // A moment with the crew before the sums. The buttons below already work, so nobody has to wait for it.
  closing=setTimeout(showClosing,stage?1150:0);
}
function showClosing(){clearTimeout(closing);if(!closing)return;closing=0;if(phase!=='report'||!$('overlay').hidden)return;reportDialog(true);}
/** The best day so far, once there is something to beat. */
const bestDay=r=>r.profit>0&&game.history.length>1&&game.history.every(x=>x===r||x.day===r.day||(Number(x.profit)||0)<r.profit);
function continueDay(tab){
  clearTimeout(closing);closing=0;if(phase!=='report'){hideDialog();if(tab)openTab(tab);return;}
  hideDialog();
  if(game.finished){render();challengeDialog();return;}
  phase='planning';activeTab=tab||'recipe';mobileView=tab?viewOf(tab):'home';render();
}
function exportSave(){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(game,null,2)],{type:'application/json'}));a.href=url;a.download=`lemonade-inc-day-${game.day}.json`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);notify('Saved a copy of your game.');}

function onClick(ev){
  const nav=ev.target.closest('[data-mobile-nav]');if(nav){selectMobileView(nav.dataset.mobileNav);play('click');return;}
  const tab=ev.target.closest('[data-tab]');if(tab){openTab(tab.dataset.tab);play('click');return;}
  const btn=ev.target.closest('[data-action]');if(!btn||btn.disabled)return;const {action,item,index,id,value,tabTo}=btn.dataset;
  switch(action){
    case 'settings':settingsDialog();play('click');return;
    case 'close-dialog':hideDialog();play('click');return;
    case 'toggle':set({[id]:!settings[id]});settingsDialog();$('dialog').classList.add('again');play('click');return;
    case 'order':takeOrder(Number(id));return;
    case 'export':exportSave();return;
    case 'import':$('import-file').click();return;
    case 'install':installApp();return;
    case 'guide':set({guide:true});settingsDialog();notify('The guide will show in your next new game.');return;
    case 'new-game':chooseGameDialog();return;
    case 'select-mode':newRun(id);play('good');return;
    case 'last-report':clearTimeout(closing);closing=0;if(game.lastReport?.recipe)reportDialog();else notify('That day was played before reports changed.');return;
    case 'report-stats':hideDialog();openTab('results');return;
    case 'continue-day':continueDay();play('click');return;
    case 'fix':continueDay(tabTo);play('click');return;
    case 'go':openTab(tabTo);play('click');return;
    case 'preview-upgrade':preview=id;renderPanel();if(matchMedia(PHONE).matches)$('control-panel').scrollTop=0;play('click');return;
    case 'speed':setSpeed(Number(value));play('click');return;
    case 'live-price':changeLivePrice(Number(value));return;
    case 'rush':sendRush();return;
    case 'skip-day':finishDay();return;
    case 'open-day':openDay();return;
    case 'restock-open':{const r=restock(game,targetCups(game));if(r.error){notify(r.error);return;}game=r.next;store();openDay();return;}
    case 'coach-next':step++;if(matchMedia(PHONE).matches)selectMobileView('home');else renderCoach();play('click');return;
    case 'coach-skip':set({guide:false});renderCoach();return;
  }
  if(phase!=='planning')return;
  switch(action){
    case 'recipe-down':apply(changeRecipe(game,item,game.recipe[item]-1),'down');break;
    case 'recipe-up':apply(changeRecipe(game,item,game.recipe[item]+1),'up');break;
    case 'buy-stock':apply(buyStock(game,item,Number(index)),'buy');break;
    case 'restock':apply(restock(game,targetCups(game)),'buy');break;
    case 'target-down':apply(setTarget(game,streetTarget(game)-(streetTarget(game)>240?24:12)),'down');break;
    case 'target-up':apply(setTarget(game,streetTarget(game)+(streetTarget(game)>=240?24:12)),'up');break;
    case 'price-down':apply(setPrice(game,round(game.price-.05)),'down');break;
    case 'price-up':apply(setPrice(game,round(game.price+.05)),'up');break;
    case 'ad':apply(setAdvertising(game,Number(value)));break;
    case 'location':apply(chooseLocation(game,id));break;
    case 'upgrade':if(id==='shop'){const r=buyUpgrade(game,id);if(apply(r,'best')&&!r.error){apply(chooseLocation(game,'shop'));confetti(80,.5,.3);selectMobileView('home');notify('Welcome to your own shop!');}break;}if(apply(buyUpgrade(game,id),'good'))notify(id==='van'?'Here comes your van!':id==='catering'?'Bookings will show up on your Stand screen.':id==='social'?'Your page is live. Choose your first post.':id==='app'?'Orders will pop up over the street.':'It’s on your stand.');break;
    case 'branch':{const n=branchLevel(game,id);if(apply(growBranch(game,id),n?'good':'best')){if(!n)confetti(50,.5,.35);notify(n?`Your branch is a ${BRANCH_SIZES[n].toLowerCase()} now.`:`Branch open: ${locationById(id).name}`);}break;}
    case 'post':if(apply(choosePost(game,id),'good')&&postToday(game))notify('Posted. Followers will see it today.');break;
    case 'staff':apply(toggleStaff(game,id));break;
    case 'job':apply(takeJob(game),jobToday(game)?'down':'good');break;
  }
}
// The height you can really see. CSS alone gets it wrong in some installed apps.
function fit(){const v=window.visualViewport,h=Math.min(innerHeight,v&&v.scale<1.01?v.height:innerHeight);if(h>200)document.documentElement.style.setProperty('--window',Math.floor(h)+'px');}
fit();addEventListener('resize',fit);window.visualViewport?.addEventListener('resize',fit);addEventListener('pageshow',fit);
setSound(settings);
for(const t of ['pointerup','keydown'])document.addEventListener(t,unlock,{capture:true,passive:true});
$('app').addEventListener('click',onClick);$('dialog').addEventListener('click',onClick);
$('import-file').addEventListener('change',async ev=>{
  const file=ev.target.files?.[0];if(!file)return;
  try{if(file.size>1_000_000)throw new Error('That file is too large.');const obj=JSON.parse(await file.text());if(!isValidSave(obj))throw new Error();stopDay();game=obj;firstRun=false;phase='planning';activeTab='recipe';mobileView='home';hideDialog();store();render();notify('Your game is loaded.');}
  catch(err){notify(err instanceof SyntaxError||!err.message?'That isn’t a Lemonade Inc. save.':err.message);}finally{ev.target.value='';}
});
/** Leaving the report always moves on to the next day, whichever way it's closed. */
function backOut(){if($('dialog').querySelector('[data-action="continue-day"]'))continueDay();else hideDialog();}
$('overlay').addEventListener('click',event=>{if(event.target===$('overlay')&&!firstRun)backOut();});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!firstRun&&!$('overlay').hidden)backOut();});
// The phone's back button. The snippet in index.html calls this.
window.pfBack={
  deep:()=>$('overlay').hidden?closing||phase==='running'||mobileView!=='home':!firstRun,
  go(){
    if(!$('overlay').hidden){backOut();return;}
    if(closing){showClosing();return;}
    if(mobileView!=='home'){selectMobileView('home');return;}
    if(phase==='running')notify('You’re open. You can leave at closing time.');
  }
};
matchMedia(PHONE).addEventListener('change',()=>renderCoach());upright.addEventListener('change',peek);
render();if(firstRun)chooseGameDialog(true);else if(game.finished){phase='report';render();challengeDialog();}

// Offer to install only when the browser says it can.
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installEvent=event;});
window.addEventListener('appinstalled',()=>{installEvent=null;});
async function installApp(){const event=installEvent;installEvent=null;hideDialog();await event?.prompt();}
