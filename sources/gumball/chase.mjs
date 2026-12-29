// How the police behave, with no screen.   node chase.mjs
// How long a chase lasts, how often you are shoved, and how much of the time a police car is inside you, another one, or the traffic (all three should be about 0%).
import { mkdtempSync, copyFileSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join, dirname } from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const app = join(dirname(fileURLToPath(import.meta.url)), '../../apps/gumball'), dir = mkdtempSync(join(tmpdir(), 'gum-')); writeFileSync(join(dir, 'package.json'), '{"type":"module"}'); for (const f of ['road.js', 'tricks.js', 'sim.js']) copyFileSync(join(app, f), join(dir, f));
const { Sim, robot } = await import(pathToFileURL(join(dir, 'sim.js')));
for (const easy of [true,false]) for (const mode of ['drives well','no nitro','clumsy']) {
  const len=[],n={}; let over=0,oc=0,ot=0,frames=0,chased=0,all=0,stuck=0,near=0; const N=14;
  for(let seed=1;seed<=N;seed++){ const s=new Sim({seed,easy,mods:{}}),d=robot(s,mode==='clumsy'?0.35:1); let from=0; 
    while(!s.over&&s.t<300){ const i=d(1/60); if(mode==='no nitro'){i.boost=false;s.full=0;} s.events.length=0; const had=s.stars; s.step(1/60,i); if(!had&&s.stars)from=s.t; for(const e of s.events){n[e.e]=(n[e.e]||0)+1;if(e.e==='away')len.push(s.t-from)} all++;
      if(!Number.isFinite(s.s+s.x+s.v+s.vx))throw Error('NaN');
      if(s.stars){chased++; const cops=s.things.filter(t=>t.kind==='cop'&&!t.parked&&!t.gone); let nn=0; for(const c of cops){frames++; const k=s.size; if(c.s-s.s>-9)nn=1; if(Math.abs(c.s-s.s)<3.7*(1+k)/2&&Math.abs(c.x-s.x)<1.6*(1+k)/2&&s.h<1.2)over++; for(const o of cops)if(o!==c&&Math.abs(o.s-c.s)<3.6&&Math.abs(o.x-c.x)<1.6)oc++; for(const o of s.things)if(o.rolls&&!o.gone&&Math.abs(o.s-c.s)<(o.l+3.7)/2-.3&&Math.abs(o.x-c.x)<(o.w+1.6)/2-.3)ot++;} near+=nn } } if(s.stars&&s.t-from>120)stuck++; }
  len.sort((a,b)=>a-b); const q=p=>len.length?len[Math.min(len.length-1,Math.floor(p*len.length))].toFixed(0):'-';
  console.log(easy?'easy':'hard',mode.padEnd(12),'chases',len.length,'length s',q(.1),q(.5),q(.9),'| chased',(chased/all*100).toFixed(0)+'%','cop close',(near/chased*100).toFixed(0)+'%','| shoves',((n.nudge||0)/N).toFixed(1),'wrecked',((n.copped||0)/N).toFixed(1),'| cop through you',(over/frames*100).toFixed(1)+'%','each other',(oc/frames*100).toFixed(1)+'%','traffic',(ot/frames*100).toFixed(1)+'%','| still chased >2min',stuck);
}
