import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {LOCATIONS} from '../../../apps/lemonade-inc/engine.mjs';
import {PLACE_IDS,buildPlace,buildCar,buildTrain} from '../../../apps/lemonade-inc/places.mjs';
import {LOOKS,crowd,buildPerson,pose} from '../../../apps/lemonade-inc/people.mjs';
const root=new URL('../../../apps/lemonade-inc/',import.meta.url),read=p=>readFileSync(new URL(p,root),'utf8');
const sound=(a,most)=>{const n=a.position.length/3;assert.ok(n>0&&n%3===0);assert.ok(n/3<=most,n/3+' triangles is too many');assert.equal(a.normal.length,n*3);assert.equal(a.tint.length,n*3);assert.equal(a.meta.length,n*4);assert.ok(a.position.every(Number.isFinite)&&a.normal.every(Number.isFinite));};

test('every place you can rent is built in 3D, light enough for a weak tablet',()=>{
 assert.deepEqual(PLACE_IDS,LOCATIONS.map(l=>l.id));
 for(const id of PLACE_IDS){const p=buildPlace(id);sound(p.arrays,30000);assert.equal(p.paths.length,2);assert.ok(p.lamps.length<=8);}
 sound(buildCar('#e2483a'),2000);sound(buildTrain(),4000);
});
test('a town looks the same on every visit',()=>assert.deepEqual(buildPlace('park').arrays.position,buildPlace('park').arrays.position));
test('everyone in town and in the crew can be built and posed',()=>{
 for(const look of [...Object.values(LOOKS),...PLACE_IDS.flatMap(crowd)]){const a=buildPerson(look);sound(a,3500);for(let i=2;i<a.meta.length;i+=4)assert.ok(a.meta[i]<11,'joint');}
 for(const kid of [true,false]){const m=pose(kid,{t:1,walk:1,hold:1,cup:true,shade:true});assert.equal(m.length,11);assert.ok(m.flat().every(Number.isFinite));}
});
test('the offline copy holds every file, and no sprites are left',()=>{
 const sw=read('sw.js'),files=[];const walk=d=>{for(const f of readdirSync(new URL(d,root))){if(statSync(new URL(d+f,root)).isDirectory())walk(d+f+'/');else files.push(d+f);}};walk('./');
 for(const f of files)if(!/sw\.js$|LICENSE$/.test(f))assert.ok(sw.includes("'"+f+"'"),f+' missing from offline cache');
 for(const [,f] of sw.matchAll(/'(\.\/[^']+)'/g))assert.ok(files.includes(f),f+' is cached but not there');
 assert.doesNotMatch(read('style.css')+read('app.mjs'),/hd-sprite|assets\/hd/);
});
test('nobody has to walk through a planter or a lamp post',()=>{
 for(const id of PLACE_IDS){
  const {arrays:{position:p},paths,out,face}=buildPlace(id),hits=new Set(),sx=Math.sin(face),sz=Math.cos(face);
  for(let i=0;i<p.length;i+=9){
   if(Math.max(p[i+1],p[i+4],p[i+7])<.3||Math.min(p[i+1],p[i+4],p[i+7])>1.4)continue;
   for(const [a,b,c] of [[1,0,0],[0,1,0],[0,0,1],[.5,.5,0],[0,.5,.5],[.5,0,.5],[.34,.33,.33]]){
    const x=p[i]*a+p[i+3]*b+p[i+6]*c,z=p[i+2]*a+p[i+5]*b+p[i+8]*c;
    for(const path of paths)for(let j=1;j<path.length;j++)for(const off of [.1,out*.6,out*1.25]){
     const [ax,az]=path[j-1],[bx,bz]=path[j],l=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/l,uz=(bz-az)/l,X=x-ax-sx*off,Z=z-az-sz*off,d=X*ux+Z*uz;
     if(d>0&&d<Math.min(l,16)&&Math.abs(X*uz-Z*ux)<.2)hits.add(x.toFixed(1)+','+z.toFixed(1));}}}
  assert.deepEqual([...hits].slice(0,6),[],id);
 }
});
