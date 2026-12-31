import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,simulateDay,choosePost,toggleStaff,buyUpgrade,expectedPassers,isValidSave,socialToday} from '../../../apps/lemonade-inc/engine.mjs';
import {POSTS,postIdeas,ordersToday,starsOf,fanBoost,social} from '../../../apps/lemonade-inc/online.mjs';
import {ICONS} from '../../../apps/lemonade-inc/icons.mjs';
const rich=o=>({...newGame('career',77),day:4,cash:9000,price:1.2,location:'station',upgrades:['social','app'],recipe:{lemons:6,sugar:3,ice:4},inventory:{lemons:900,sugar:900,ice:900,cups:900},...o});
test('a post is one of three ideas, can be undone, lasts a day and brings people',()=>{
 const g=rich(),ideas=postIdeas(g);assert.equal(new Set(ideas).size,3);assert.deepEqual(ideas,postIdeas(g));for(const p of POSTS)assert.ok(ICONS.includes(p.icon));
 const yes=choosePost(g,ideas[0].id).next;assert.ok(expectedPassers(yes)>=expectedPassers(g));assert.equal(choosePost(yes,ideas[0].id).next.post,undefined);assert.ok(choosePost(g,POSTS.find(p=>!ideas.includes(p)).id).error);assert.ok(choosePost(rich({upgrades:[]}),ideas[0].id).error);
 const d=simulateDay(yes);assert.equal(d.next.post,undefined);assert.ok(d.next.followers>0);assert.ok(isValidSave(d.next));assert.equal(expectedPassers({...yes,day:5}),expectedPassers({...g,day:5}));assert.ok(fanBoost(1e9)<=.2);
});
test('going viral is rare, needs a good fit, and is not given away beforehand',()=>{
 let viral=0,fits=0;for(let day=1;day<900;day++){const g=rich({day}),p=postIdeas(g)[0],c={taste:98,temp:30,kind:'Rainy',price:1,staff:['mascot','cashier']},w=social({...g,post:{day,id:p.id}},c);fits+=w.fits;if(w.viral){viral++;assert.ok(w.boost>w.expected);}}
 assert.equal(fits,899);assert.ok(viral>70&&viral<190,'viral '+viral);
});
test('an app order pays its price once, uses its cups, and never changes who walks by',()=>{
 const g=rich(),o=ordersToday(g),a=simulateDay(g),b=simulateDay(g,[{at:o[0].at+1,order:0},{at:o[0].at+9,order:0},{at:900,order:1},{at:9,order:99}]);
 assert.deepEqual(b.report.app.packed,[0,1]);assert.equal(b.report.visitors,a.report.visitors);assert.equal(b.report.sold,a.report.sold);
 assert.equal(Math.round((b.next.cash-a.next.cash)*100),Math.round((o[0].pay+o[1].pay)*100));assert.equal(a.next.inventory.cups-b.next.inventory.cups,o[0].cups+o[1].cups);assert.ok(isValidSave(b.next));
 assert.ok(starsOf(b.next)>starsOf(g));assert.equal(starsOf(a.next),starsOf(g));
});
test('an order you cannot fill is not packed, and the rider takes the rest',()=>{
 const poor=rich({inventory:{lemons:6,sugar:3,ice:4,cups:1}});assert.deepEqual(simulateDay(poor,[{at:1,order:0}]).report.app.packed,[]);
 assert.ok(toggleStaff(rich({upgrades:[]}),'rider').error);const d=simulateDay(toggleStaff(rich(),'rider').next);assert.equal(d.report.app.packed.length,d.report.app.offered);
});
test('none of it reaches the 30-day challenge',()=>{
 const g=rich({mode:'challenge',upgrades:[]});assert.ok(buyUpgrade(g,'social').error);assert.ok(buyUpgrade(g,'app').error);const h={...g,upgrades:['social','app'],followers:9999,stars:5};assert.equal(socialToday(h),null);assert.deepEqual(ordersToday(h),[]);assert.deepEqual(simulateDay(h).timeline,simulateDay(g).timeline);
});
