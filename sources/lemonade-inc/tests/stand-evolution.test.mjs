import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {STAND_FEATURES,SHOP_FEATURES,STAFF_ROLES,standTier,standFeatures} from '../../../apps/lemonade-inc/stand-art.mjs';
import {buildStand,spots} from '../../../apps/lemonade-inc/stand.mjs';
import {LOOKS,buildPerson} from '../../../apps/lemonade-inc/people.mjs';
import {newGame,buyUpgrade,toggleStaff,isValidSave,simulateDay,VERSION,STORAGE_KEY} from '../../../apps/lemonade-inc/engine.mjs';

const read=path=>readFileSync(new URL('../../../apps/lemonade-inc/'+path,import.meta.url),'utf8');

test('each existing paid upgrade adds a unique, original physical feature',()=>{
 assert.deepEqual(STAND_FEATURES,['sign','blender','cooler','awning','kiosk','fridge','radio','card','glass','lights']);
 const size=u=>buildStand(u).position.length,seen=new Set([size([])]);
 for(const id of STAND_FEATURES){const n=size([id]);assert.ok(n>0);assert.ok(!seen.has(n),id+' changes the stand in its own way');seen.add(n);}
 for(const side of [1,-1])assert.ok(buildStand(STAND_FEATURES,side,{lemons:99}).position.every(Number.isFinite));
 for(const id of SHOP_FEATURES){assert.ok(size(['shop',id])>size(['shop']));assert.equal(size([id]),size([]),id+' only shows at the shop');}
 assert.equal(standTier([]),'Classic Stand');
 assert.equal(standTier(['cooler']),'Upgraded Stand');
 assert.equal(standTier(['kiosk']),'Deluxe Kiosk');
 assert.deepEqual(standFeatures(['blender','blender','unknown','cooler']),['blender','cooler']);
});

test('every hired role has an independently recognisable costume',()=>{
 assert.deepEqual(STAFF_ROLES,['cashier','helper','mascot','crier','taster','rider']);
 const shapes=STAFF_ROLES.map(role=>buildPerson(LOOKS[role]).position.length);
 assert.equal(new Set(shapes).size,6);
 // Nobody stands inside anybody else, with either kind of stand.
 for(const upgrades of [[],['kiosk'],['van'],['shop']]){const at=spots(upgrades,1),all=['vendor',...STAFF_ROLES].map(r=>at[r]);
  all.forEach((a,i)=>all.slice(i+1).forEach(b=>assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])>.7)));}
});

test('purchasing changes rendered art without changing the save schema',()=>{
 let game=newGame('career',852);
 const oldVersion=VERSION,oldKey=STORAGE_KEY;
 game.cash=10000;
 const initial=structuredClone(game);game=buyUpgrade(game,'app').next;
 for(const id of STAND_FEATURES){
  const result=buyUpgrade(game,id);
  assert.equal(result.error,undefined,id);
  game=result.next;
  assert.ok(buildStand(game.upgrades).position.length>0,id);
 }
 for(const role of STAFF_ROLES){
  const result=toggleStaff(game,role);
  assert.equal(result.error,undefined,role);
  game=result.next;
 }
 assert.ok(isValidSave(game));
 assert.equal(game.version,oldVersion);
 assert.equal(STORAGE_KEY,oldKey);
 assert.deepEqual(initial.upgrades,[]);
 assert.deepEqual(initial.staff,[]);
 assert.equal(game.upgrades.length,STAND_FEATURES.length+1);
 assert.equal(game.staff.length,STAFF_ROLES.length);
 assert.equal(standTier(game.upgrades),'Deluxe Kiosk');
});

test('upgraded and staffed stands preserve deterministic original economics',()=>{
 let game=newGame('career',454);
 game.cash=5000;game=buyUpgrade(game,'app').next;
 game.inventory={lemons:400,sugar:400,ice:500,cups:400};
 for(const id of STAND_FEATURES)game=buyUpgrade(game,id).next;
 for(const id of STAFF_ROLES)game=toggleStaff(game,id).next;
 const snapshot=structuredClone(game);
 const day=simulateDay(game);
 assert.equal(day.error,undefined);
 assert.deepEqual(simulateDay(game),day);
 assert.deepEqual(game,snapshot);
 assert.ok(isValidSave(day.next));
 assert.ok(day.report.sold>0);
});

test('visual upgrades, live crew actions and mobile preview ship in both builds',()=>{
 const app=read('app.mjs'),css=read('style.css'),sw=read('sw.js');
 assert.match(app,/from '\.\/stand-art\.mjs'/);
 assert.match(app,/data-action="preview-upgrade"/);
 assert.match(app,/stage\.show\(\{place:id,upgrades:game\.upgrades,staff:game\.staff/);
 assert.match(app,/stage\?\.sale\(\)/);
 assert.match(app,/stage\?\.portrait/);
 assert.match(css,/\.upgrade-showcase-art/);
 assert.match(css,/prefers-reduced-motion:reduce/);
 assert.match(sw,/'\.\/stand-art\.mjs'/);
 assert.match(sw,/'\.\/app\.mjs'/);
});
