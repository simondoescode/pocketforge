import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,cupsReady,cheapestPacks,restock,restockPlan,targetCups,setTarget,simulateDay,startValidation,verdict,comments,isValidSave,rushOrder,dailyCosts,round} from '../../../apps/lemonade-inc/engine.mjs';
import {ICONS,icon} from '../../../apps/lemonade-inc/icons.mjs';
const beach=()=>{const s=newGame('career',77);Object.assign(s,{day:3,cash:100,location:'beach',price:1,recipe:{lemons:6,sugar:3,ice:4},inventory:{lemons:12,sugar:6,ice:8,cups:24}});return s;};

test('one tap buys what is missing, and never spends the rent',()=>{
 for(let seed=1;seed<40;seed++){const s=newGame('career',seed);s.location=seed%2?'suburbs':'beach';const plan=restockPlan(s),r=restock(s,targetCups(s));
  assert.equal(r.next.cash,round(s.cash-plan.cost));assert.ok(cupsReady(r.next)>=plan.cups);assert.ok(r.next.cash>=dailyCosts(s));assert.equal(startValidation(r.next),null);}
 assert.deepEqual(cheapestPacks('lemons',30).packs,[0,0,1],'48 for 9.60 beats 24 and 12');
 const s=newGame();s.cash=1;assert.equal(restockPlan(s),null);
 const chosen=setTarget(newGame(),60).next;assert.equal(targetCups(chosen),60);assert.ok(isValidSave(chosen));chosen.location='park';assert.notEqual(chosen.target.place,chosen.location);
});
test('changing things while open never rewrites what already happened',()=>{
 const s=beach(),plain=simulateDay(s);
 for(const event of [{at:200,price:2},{at:200,rush:true}]){const d=simulateDay(s,[event]);
  assert.deepEqual(d.timeline.filter(x=>x.at<200),plain.timeline.filter(x=>x.at<200));
  assert.equal(d.report.revenue,round(d.timeline.reduce((a,x)=>a+(x.price||0),0)));
  assert.equal(d.next.cash,round(s.cash+d.report.revenue-d.report.overhead-d.report.rushes*rushOrder(s).cost));assert.ok(isValidSave(d.next));}
 assert.ok(simulateDay(s,[{at:200,rush:true}]).report.sold>plain.report.sold);
});
test('the report blames the right thing',()=>{
 assert.equal(verdict(simulateDay(beach()).report).why,'stock');
 const dear=beach();dear.price=4;dear.inventory={lemons:600,sugar:300,ice:900,cups:900};const r=simulateDay(dear).report;assert.equal(verdict(r).why,'price');assert.ok(comments(r).some(c=>/dear/.test(c.say)));
 const sour=beach();sour.recipe.lemons=12;sour.inventory={lemons:900,sugar:300,ice:900,cups:900};assert.ok(comments(simulateDay(sour).report).some(c=>/sour/.test(c.say)));
});
test('every icon is on the sheet',()=>{assert.equal(new Set(ICONS).size,ICONS.length);for(const n of ICONS)assert.match(icon(n),/background-position:[\d.]+% [\d.]+%/);});
