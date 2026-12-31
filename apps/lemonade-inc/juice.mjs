/* Small rewards drawn over the game: coins that fly to your cash, confetti, numbers that count up, and a buzz.
   None of it changes the game, and none of it moves for people who ask their device for less motion. */
import {icon} from './icons.mjs';
export const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
let layer=null;
function over(){if(!layer){layer=document.createElement('div');layer.className='juice';layer.setAttribute('aria-hidden','true');document.body.append(layer);}return layer;}
export function buzz(on,pattern){if(on)try{navigator.vibrate?.(pattern);}catch{}}
export function bump(el,big=1.14){if(!calm())el?.animate?.([{transform:'scale(1)'},{transform:`scale(${big})`,offset:.35},{transform:'scale(1)'}],{duration:240,easing:'ease-out'});}
/** Coins jump out of a spot on the page and land on an element. */
export function coins(from,el,n,landed){
  if(calm()||!el.animate){landed?.();return;}
  const box=el.getBoundingClientRect(),to=[box.left+box.width/2,box.top+box.height/2],room=over();
  for(let i=0;i<n&&room.childElementCount<18;i++){
    const c=document.createElement('span');c.innerHTML=icon('coin',22);room.append(c);
    const [x,y]=from,ox=x+(i-(n-1)/2)*26+Math.random()*10-5,oy=y-34-Math.random()*22,at=(a,b,s)=>`translate(${a-11}px,${b-11}px) scale(${s})`;
    const run=c.animate([{transform:at(x,y,.4),easing:'cubic-bezier(.2,.8,.4,1)'},{transform:at(ox,oy,1.15),offset:.34,easing:'cubic-bezier(.6,0,.8,.5)'},{transform:at(...to,.7)}],{duration:560+i*70,fill:'both'});
    const done=()=>{c.remove();if(i===0)landed?.();};run.onfinish=done;run.oncancel=done;
  }
}
const PAPER=['#ffd83d','#0f7350','#ff7f5c','#3b86d8','#ffffff','#ff9ec2'];
/** Square paper falls over everything for a moment. `n` pieces from a point, given as shares of the window. */
export function confetti(n=70,x=.5,y=.3){
  if(calm()||!document.body.animate)return;const room=over(),w=innerWidth,h=innerHeight;
  for(let i=0;i<n&&room.childElementCount<120;i++){
    const p=document.createElement('i'),a=Math.random()*Math.PI*2,r=(.25+Math.random()*.75)*Math.min(w,h)*.5,s=6+Math.random()*7,px=x*w+Math.cos(a)*r,py=y*h+Math.sin(a)*r*.7-h*.06,turn=Math.random()*900-450;
    p.style.cssText=`width:${s}px;height:${s*(.5+Math.random()*.6)}px;background:${PAPER[i%PAPER.length]}`;room.append(p);
    const run=p.animate([{transform:`translate(${x*w}px,${y*h}px) scale(.3)`,opacity:1,easing:'cubic-bezier(.1,.8,.3,1)'},{transform:`translate(${px}px,${py}px) rotate(${turn*.5}deg)`,opacity:1,offset:.3,easing:'cubic-bezier(.4,0,.8,.7)'},{transform:`translate(${px+Math.random()*60-30}px,${py+h*(.35+Math.random()*.3)}px) rotate(${turn}deg)`,opacity:0}],{duration:1500+Math.random()*900,fill:'both'});
    run.onfinish=run.oncancel=()=>p.remove();
  }
}
/** Counts an element's number up from nothing. Calls `tick` now and then, for a sound. */
export function countUp(el,to,show,tick,done){
  if(calm()||!to){el.textContent=show(to);done?.();return;}
  const t0=performance.now(),len=Math.min(1100,500+Math.abs(to)*6);let last=0;el.textContent=show(0);
  const step=t=>{if(!el.isConnected)return;const k=Math.min(1,Math.max(0,t-t0)/len),v=1-(1-k)**3;el.textContent=show(k<1?Math.round(to*v*100)/100:to);if(t-last>75&&k<1){last=t;tick?.(v);}if(k<1)requestAnimationFrame(step);else done?.();};requestAnimationFrame(step);
}
