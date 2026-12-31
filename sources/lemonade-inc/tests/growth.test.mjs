import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,buyUpgrade,dailyCosts,rentOf,simulateDay,booking,takeJob,jobToday,jobProblem,targetCups,streetTarget,cupsReady,isValidSave,UPGRADES} from '../../../apps/lemonade-inc/engine.mjs';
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
