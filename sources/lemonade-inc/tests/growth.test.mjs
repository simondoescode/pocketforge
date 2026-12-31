import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,buyUpgrade,dailyCosts,rentOf,chooseLocation,toggleStaff,taste,simulateDay,booking,takeJob,jobToday,jobProblem,targetCups,streetTarget,cupsReady,isValidSave,UPGRADES,STAFF,expectedPassers,setTarget,restock,likelyCups} from '../../../apps/lemonade-inc/engine.mjs';
const rich=o=>({...newGame('career',77),cash:9000,price:1.2,recipe:{lemons:6,sugar:3,ice:4},inventory:{lemons:900,sugar:900,ice:900,cups:900},...o});

test('the business grows one step at a time, and only in Career',()=>{
 assert.match(buyUpgrade(rich(),'catering').error,/Mini Van/);
 assert.match(buyUpgrade({...rich(),mode:'challenge'},'van').error,/Career/);
 const van=buyUpgrade(rich({location:'mall'}),'van').next;assert.equal(rentOf(van),25);assert.equal(dailyCosts(van),25);
 assert.ok(buyUpgrade(van,'catering').next.upgrades.includes('catering'));
});
test('a booking is the same however often you look, and can be cancelled',()=>{
 assert.equal(booking(rich()),null);
 for(let day=1;day<60;day++){const g=rich({day,upgrades:['van','catering']}),b=booking(g);assert.deepEqual(b,booking(g));assert.ok(b.cups%12===0&&b.cups>=36&&b.cups<=120&&b.taste<=90&&b.pay>b.cups);}
 const g=rich({upgrades:['van','catering']}),yes=takeJob(g).next;assert.ok(jobToday(yes));assert.equal(targetCups(yes),streetTarget(g)+booking(g).cups);assert.equal(jobToday(takeJob(yes).next),null);assert.ok(isValidSave(yes));
});
test('a party pays once, uses its own stock, and never changes who walks by',()=>{
 for(let day=1;day<20;day++){
  const g=rich({day,upgrades:['van','catering'],recipe:{lemons:6,sugar:3,ice:4}}),yes=takeJob(g).next,a=simulateDay(g),b=simulateDay(yes),j=booking(g);
  assert.deepEqual(b.timeline,a.timeline);assert.equal(b.next.job,undefined);
  if(jobProblem(yes)){assert.equal(b.report.party.pay,0);assert.equal(b.next.cash,a.next.cash);continue;}
  assert.equal(Math.round((b.next.cash-a.next.cash)*100),j.pay*100);assert.equal(a.next.inventory.cups-b.next.inventory.cups,j.cups);
  assert.equal(Math.round((yes.cash+b.report.revenue+j.pay-b.report.overhead)*100),Math.round(b.next.cash*100));
 }
});
test('a party without enough stock is not packed, and the street still opens',()=>{
 const g=takeJob(rich({upgrades:['van','catering'],inventory:{lemons:12,sugar:6,ice:8,cups:24}})).next;assert.equal(cupsReady(g),24);assert.match(jobProblem(g),/cups ready|taste/);
 const d=simulateDay(g);assert.equal(d.report.party.pay,0);assert.ok(d.report.sold>0);
});
test('every step has what it needs in the list',()=>{for(const u of UPGRADES)if(u.needs)assert.ok(UPGRADES.some(x=>x.id===u.needs));});
test('your own shop has to be bought, costs no rent, and works with an older save',()=>{
 const g=rich({upgrades:['van','catering']});assert.match(chooseLocation(g,'shop').error,/Buy the shop/);
 const s=chooseLocation(buyUpgrade(g,'shop').next,'shop').next;assert.equal(rentOf(s),0);delete s.reputation.shop;
 const d=simulateDay(s);assert.ok(d.report.sold>0&&Number.isFinite(d.next.cash)&&Number.isFinite(d.next.reputation.shop));assert.ok(isValidSave(d.next));
 assert.match(chooseLocation({...g,mode:'challenge'},'fair').error,/Career/);
});
test('the new crew and gear do what they say, and stay out of the challenge',()=>{
 const g=rich({seed:5}),run=o=>simulateDay({...g,...o}).report;
 assert.ok(run({upgrades:['lights']}).visitors>run({}).visitors);assert.ok(run({staff:['crier']}).visitors>run({}).visitors);
 assert.ok(run({upgrades:['glass']}).fairPrice>run({}).fairPrice);assert.ok(run({upgrades:['card']}).notInterested<=run({}).notInterested);
 const poor={...g,recipe:{lemons:4,sugar:3,ice:4}};assert.equal(taste({...poor,staff:['taster']}),taste(poor)+6);
 for(const id of ['radio','card','glass','lights'])assert.match(buyUpgrade({...g,mode:'challenge'},id).error,/Career/);assert.match(toggleStaff({...g,mode:'challenge'},'taster').error,/Career/);
});
test('extras for the shop need the shop, and only work there',()=>{
 const base=rich({upgrades:['van','catering','shop']});assert.match(buyUpgrade(rich(),'bike').error,/Shop/);
 const all={...base,upgrades:[...base.upgrades,'tables','gelato','bike']},day=(g,location)=>simulateDay({...g,location,price:1.7}).report;
 assert.deepEqual(day(all,'mall').profit,day(base,'mall').profit);const a=day(base,'shop'),b=day(all,'shop');assert.ok(b.visitors>a.visitors&&b.sold>a.sold);assert.ok(b.fairPrice>a.fairPrice);assert.ok(expectedPassers({...all,location:'shop',upgrades:UPGRADES.map(u=>u.id),advertising:20})<=500);
});
test('the cups for today can pass 336 in Career, step the right way with a party on, and last one day',()=>{
 const all=rich({location:'shop',advertising:20,upgrades:UPGRADES.map(u=>u.id),staff:STAFF.map(x=>x.id),reputation:{...rich().reputation,shop:100}});
 assert.equal(streetTarget(setTarget(all,9999).next),720);assert.equal(streetTarget(setTarget({...all,location:'mall'},9999).next),480);assert.equal(streetTarget(setTarget({...all,mode:'challenge',location:'mall'},9999).next),336);
 let top=0;for(let day=1;day<30;day++)top=Math.max(top,simulateDay({...all,day}).report.sold);assert.ok(top>500,'sold '+top);
 const g=takeJob(all).next;assert.ok(jobToday(g));const n=streetTarget(setTarget(g,240).next);assert.equal(streetTarget(setTarget({...g,target:undefined},n-12).next),n-12);
 const set=setTarget(all,24).next;assert.equal(streetTarget(set),24);assert.equal(streetTarget({...set,day:set.day+1}),likelyCups({...set,day:set.day+1}));
});
test('the suggested cups are enough on nearly every day',()=>{
 let short=0;for(let day=1;day<=60;day++){const g=rich({day,location:'station',upgrades:['blender','kiosk'],inventory:{lemons:0,sugar:0,ice:0,cups:0}}),r=simulateDay(restock(g).next).report;if(r.stockouts>r.visitors*.05)short++;}assert.ok(short<=3,short+' days ran out');
});
