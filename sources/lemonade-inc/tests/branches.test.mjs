import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,simulateDay,growBranch,branchLevel,branchPrice,branchPlaces,branchDay,branchesDay,isValidSave,forecast,likes} from '../../../apps/lemonade-inc/engine.mjs';
import {nextBuy,checkGoals} from '../../../apps/lemonade-inc/goals.mjs';
import {RIVAL,buildBranch} from '../../../apps/lemonade-inc/life.mjs';
import {UPGRADES} from '../../../apps/lemonade-inc/engine.mjs';
const rich=o=>({...newGame('career',77),day:4,cash:90000,price:1.2,location:'shop',upgrades:['van','catering','shop'],recipe:{lemons:6,sugar:3,ice:4},inventory:{lemons:900,sugar:900,ice:900,cups:900},...o});
test('a branch needs the shop, costs its price and stops at three sizes',()=>{
 assert.match(growBranch(rich({upgrades:[]}),'mall').error,/shop/);assert.match(growBranch(rich({mode:'challenge'}),'mall').error,/shop/);assert.ok(growBranch(rich(),'shop').error);assert.ok(growBranch(rich({cash:5}),'mall').error);
 let g=rich();for(let i=1;i<4;i++){const price=branchPrice(g,'mall'),r=growBranch(g,'mall').next;assert.equal(r.cash,g.cash-price);assert.equal(branchLevel(r,'mall'),i);assert.ok(isValidSave(r));g=r;}
 assert.equal(branchPrice(g,'mall'),0);assert.ok(growBranch(g,'mall').error);
});
test('branches pay every day, add up in the books, and change nothing on your own street',()=>{
 const g=rich(),b={...g,branches:{mall:3,park:1,suburbs:2}},x=simulateDay(g),y=simulateDay(b);assert.deepEqual(y.timeline,x.timeline);
 const pay=y.report.branches.pay;assert.ok(pay>0);assert.equal(Math.round((y.next.cash-x.next.cash)*100),Math.round(pay*100));assert.equal(Math.round((y.report.profit-x.report.profit)*100),Math.round(pay*100));
 assert.equal(y.next.totalSold-x.next.totalSold,y.report.branches.cups);assert.equal(x.report.branches,undefined);assert.ok(likes(y.next,'mall')>likes(g,'mall'));
 for(const l of branchPlaces)assert.ok(branchDay(g,l.id,1).earned<branchDay(g,l.id,2).earned&&branchDay(g,l.id,2).earned<branchDay(g,l.id,3).earned);
 assert.deepEqual(branchesDay({...b,branches:{mall:'x',park:-4,beach:99}},forecast(77,4)).map(q=>q.id),['beach']);
});
test('branches come after everything else, have a spot in the street and count as goals',()=>{
 const all=rich({upgrades:UPGRADES.map(u=>u.id)});assert.equal(nextBuy(all).id,'suburbs');assert.equal(nextBuy({...all,branches:Object.fromEntries(branchPlaces.map(l=>[l.id,3]))}),null);
 assert.ok(checkGoals({...all,branches:{park:1}}).fresh.some(x=>x.id==='branch'));for(const l of branchPlaces)assert.ok(RIVAL[l.id]);
 const n=[1,2,3].map(i=>buildBranch(i).position.length);assert.ok(n[0]<n[1]&&n[1]<n[2]);
});
