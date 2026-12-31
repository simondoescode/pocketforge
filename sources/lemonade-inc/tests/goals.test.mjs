import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,simulateDay,isValidSave} from '../../../apps/lemonade-inc/engine.mjs';
import {GOALS,goalsFor,checkGoals,bestRun,nextBuy} from '../../../apps/lemonade-inc/goals.mjs';
import {ICONS} from '../../../apps/lemonade-inc/icons.mjs';
import {PLACE_IDS} from '../../../apps/lemonade-inc/places.mjs';
import {RIVAL,buildBird,buildDog,buildRival} from '../../../apps/lemonade-inc/life.mjs';
const rich=o=>({...newGame('career',77),cash:900,price:1,recipe:{lemons:6,sugar:3,ice:4},inventory:{lemons:900,sugar:900,ice:900,cups:900},...o});
test('goals start open, are reached once, and never pay money',()=>{
 for(const mode of ['career','challenge'])assert.deepEqual(checkGoals(newGame(mode,3)).fresh,[]);
 const day=simulateDay(rich({location:'mall',day:8})).next,a=checkGoals(day);assert.ok(a.fresh.length>1);assert.equal(a.next.cash,day.cash);assert.ok(isValidSave(a.next));assert.deepEqual(checkGoals(a.next).fresh,[]);
 assert.equal(new Set(GOALS.map(x=>x.id)).size,GOALS.length);for(const x of GOALS)assert.ok(ICONS.includes(x.icon),x.icon);
 assert.ok(goalsFor({mode:'challenge'}).every(x=>!x.career));
});
test('a run of happy customers ends when somebody gives up, not when they walk by',()=>{
 const s={type:'sold',reaction:'happy'};assert.equal(bestRun([s,s,{type:'pass'},s,{type:'queue'},s]),3);assert.equal(bestRun([]),0);
});
test('the next thing to buy is one you can really buy',()=>{
 assert.equal(nextBuy(newGame()).id,'sign');const all=['sign','radio','awning','blender','card','cooler','glass','fridge','lights','kiosk','social','app'];
 assert.equal(nextBuy(rich({upgrades:all})).id,'van');assert.equal(nextBuy({...rich({upgrades:['sign','awning','blender','cooler','fridge','kiosk']}),mode:'challenge'}),null);
});
test('the rival has a spot in every place, and the animals are small',()=>{
 assert.deepEqual(Object.keys(RIVAL).sort(),[...PLACE_IDS].sort());for(const a of [buildBird(true),buildBird(false,1),buildDog(1),buildRival()])assert.ok(a.position.length/9<1200&&a.position.every(Number.isFinite));
});
