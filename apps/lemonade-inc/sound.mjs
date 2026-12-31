/* Every sound is made here with Web Audio, so there are no files to load. Nothing plays before the first touch. */
let ac=null,out,sfx,air,band,noise,want={sound:true,music:true},where=null,made='',live=[],timer=0,next=0,beat=0;
const now=()=>ac.currentTime;
export function setSound(o){want={...want,...o};if(!ac)return;sfx.gain.setTargetAtTime(want.sound?1:0,now(),.05);air.gain.setTargetAtTime(want.sound?1:0,now(),.2);band.gain.setTargetAtTime(want.music?.5:0,now(),.2);wake();}
function wake(){if(!ac)return;const on=!document.hidden&&(want.sound||want.music);if(on){if(ac.state!=='running')ac.resume().catch(()=>{});}else if(ac.state==='running')ac.suspend().catch(()=>{});}
/** Call from a tap. Browsers only allow sound after one. */
export function unlock(){
  if(!want.sound&&!want.music)return;
  if(!ac){
    const A=window.AudioContext||window.webkitAudioContext;if(!A)return;try{ac=new A();}catch{return;}
    out=ac.createDynamicsCompressor();out.connect(ac.destination);const bus=()=>{const g=ac.createGain();g.gain.value=0;g.connect(out);return g;};sfx=bus();air=bus();band=bus();
    noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    setSound({});if(where)street(...where);next=now()+.3;timer=setInterval(tick,220);
    document.addEventListener('visibilitychange',wake);
  }
  wake();
}
function tone(f,at,len,vol,{type='sine',to=f,bus=sfx,soft=.008}={}){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,at);if(to!==f)o.frequency.exponentialRampToValueAtTime(to,at+len);g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(vol,at+soft);g.gain.exponentialRampToValueAtTime(.0001,at+len);o.connect(g).connect(bus);o.start(at);o.stop(at+len+.02);}
function hiss(at,len,vol,{f=1200,to=f,q=1,type='bandpass',bus=sfx}={}){const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,at);b.frequency.exponentialRampToValueAtTime(to,at+len);g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(vol,at+Math.min(.03,len/3));g.gain.exponentialRampToValueAtTime(.0001,at+len);s.connect(b).connect(g).connect(bus);s.start(at,Math.random()*2);s.stop(at+len+.02);}
const FX={
  click:t=>tone(420,t,.07,.09,{type:'triangle',to:300}),
  up:t=>tone(440,t,.09,.1,{type:'triangle',to:620}),
  down:t=>tone(520,t,.09,.1,{type:'triangle',to:340}),
  coin:(t,k=0)=>{const up=2**(Math.min(12,k)/12);tone(988*up,t,.09,.07,{type:'square'});tone(1319*up,t+.06,.22,.06,{type:'square'});},   // k: semitones up, for a streak
  streak:t=>{for(const [i,f] of [784,988,1175,1568].entries())tone(f,t+i*.06,.22,.06,{type:'triangle'});},
  tick:(t,k=0)=>tone(700+k*700,t,.035,.035,{type:'square'}),
  ping:t=>{tone(1175,t,.09,.09,{type:'sine'});tone(1568,t+.1,.16,.09,{type:'sine'});},
  viral:t=>{[659,784,988,1319,1568].forEach((f,i)=>tone(f,t+i*.07,.2,.07,{type:'triangle'}));},
  flutter:t=>{for(let i=0;i<7;i++)hiss(t+i*.07,.05,.07,{f:1500+i*120,q:2});tone(2500,t+.12,.09,.03,{to:3200});},
  march:t=>{[523,523,659,784,784,659,523,659,784,1046].forEach((f,i)=>tone(f,t+i*.19,.17,.05,{type:'square'}));for(let i=0;i<10;i++)hiss(t+i*.19,.06,i%2?.05:.1,{f:i%2?3000:220,q:.8});},
  best:t=>{for(const [i,f] of [523,659,784,1046,784,1046,1319].entries())tone(f,t+i*.1,.34,.08,{type:'triangle'});},
  pour:t=>{hiss(t,.42,.09,{f:500,to:1500,q:3});tone(300,t,.4,.025,{to:760});},
  buy:t=>{hiss(t,.07,.16,{f:2200});tone(660,t+.05,.1,.08,{type:'triangle'});tone(880,t+.12,.16,.08,{type:'triangle'});},
  open:t=>{for(const [i,f] of [1568,1318,1568].entries())tone(f,t+i*.11,.5,.08);},
  close:t=>{for(const [i,f] of [1318,1046].entries())tone(f,t+i*.16,.7,.08);},
  sad:t=>{tone(330,t,.16,.07,{type:'triangle',to:290});tone(247,t+.14,.26,.07,{type:'triangle',to:200});},
  good:t=>{for(const [i,f] of [523,659,784,1046].entries())tone(f,t+i*.09,.3,.08,{type:'triangle'});},
  no:t=>tone(190,t,.16,.09,{type:'square',to:150}),
  truck:t=>{tone(392,t,.12,.06,{type:'square'});tone(392,t+.18,.2,.06,{type:'square'});}
};
export function play(name,k){if(!ac||!want.sound||ac.state!=='running')return;try{FX[name]?.(now()+.005,k);}catch{}}
function bed(f,vol,{type='lowpass',q=.5,sway=0,rate=.1}={}){
  const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;s.loop=true;b.type=type;b.frequency.value=f;b.Q.value=q;g.gain.value=0;g.gain.setTargetAtTime(vol,now(),.6);s.connect(b).connect(g).connect(air);s.start(0,Math.random()*2);
  const parts=[s];if(sway){const l=ac.createOscillator(),d=ac.createGain();l.frequency.value=rate;d.gain.value=vol*sway;l.connect(d).connect(g.gain);l.start();parts.push(l);}
  live.push({g,parts});
}
/** The sound of a place and its weather. */
export function street(place,weather){
  where=[place,weather];if(!ac)return;const key=place+weather;if(key===made)return;made=key;
  for(const {g,parts} of live){g.gain.cancelScheduledValues(now());g.gain.setTargetAtTime(0,now(),.25);for(const p of parts)p.stop(now()+1.5);}live=[];
  if(place==='beach'){bed(520,.09,{sway:.85,rate:.11});bed(1500,.012,{type:'bandpass',sway:.9,rate:.11});}
  else if(place==='station')bed(150,.13,{sway:.4,rate:.07});
  else if(place==='downtown'){bed(190,.16,{sway:.5,rate:.09});bed(700,.01,{type:'bandpass'});}
  else if(place==='mall')bed(620,.035,{type:'bandpass',q:.8,sway:.3,rate:.23});
  else bed(260,.035,{sway:.6,rate:.06});
  if(weather==='Rainy')bed(3200,.03,{type:'highpass'});
}
const bird=t=>{const f=2300+Math.random()*1300,n=2+Math.floor(Math.random()*3);for(let i=0;i<n;i++)tone(f,t+i*.13,.09,.016,{to:f*(Math.random()<.5?1.25:.82),bus:air});};
function chance(t){
  const [p,w]=where||[];
  if((p==='suburbs'||p==='park')&&w!=='Rainy'&&Math.random()<.09)bird(t);
  if(p==='beach'&&Math.random()<.03){tone(1250,t,.28,.014,{type:'triangle',to:820,bus:air});tone(1250,t+.34,.3,.012,{type:'triangle',to:760,bus:air});}
  if(p==='station'&&Math.random()<.014)[784,659,523].forEach((f,i)=>tone(f,t+i*.3,.6,.022,{bus:air}));
  if(p==='downtown'&&Math.random()<.02)tone(370,t,.22,.016,{type:'square',bus:air});
}
// A small plucked tune: four chords, a bass note and a wandering melody.
const CHORDS=[[261.6,329.6,392],[196,246.9,392],[220,261.6,329.6],[174.6,261.6,349.2]],TUNE=[4,-1,2,4,5,-1,4,2, 1,-1,2,1,0,-1,-1,-1, 2,-1,4,5,7,-1,5,4, 5,4,2,1,0,-1,-1,-1],SCALE=[523.3,587.3,659.3,784,880,1046.5,1174.7,1318.5];
function tick(){
  if(ac.state!=='running')return;if(where&&want.sound)chance(now()+.05);
  if(next<now())next=now()+.05;
  while(next<now()+.5){
    if(want.music){const c=CHORDS[(beat>>3)%4],b=beat%8,pluck=(f,v,l=.5)=>tone(f,next,l,v,{type:'triangle',bus:band,soft:.005});
      if(b%4===0)pluck(c[0]/2,.11,.7);if(b===2||b===5||b===7)c.forEach((f,i)=>tone(f,next+i*.012,.28,.035,{type:'triangle',bus:band}));
      const n=TUNE[beat%32],verse=(beat>>5)%4;if(n>=0&&verse!==3)pluck(SCALE[(n+(verse===2?1:0))%8],.05,.42);}
    next+=beat%2?.2:.25;beat++;
  }
}
