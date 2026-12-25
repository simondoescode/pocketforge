// Tiny synthesized sound effects: no audio files.
let ctx = null, master = null, room = null, muted = false, musicOn = true, buzzOn = true;
export function unlockAudio() {
  if (!ctx) {
    try { ctx = new AudioContext(); master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination); room = ctx.createGain(); room.gain.value = 0; room.connect(ctx.destination); } catch { return; }
    if (wanted) startTavern();
  }
  if (!document.hidden) ctx.resume?.();
}
export function setMuted(m) { muted = m; level(); }
export function isMuted() { return muted; }
export function setMusic(on) { musicOn = on; level(); }
export function setBuzz(on) { buzzOn = on; }
export function buzz(p) { if (buzzOn) navigator.vibrate?.(p); }
document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });

/* ------------------------------------------------------------ the tavern: a slow band and a murmuring crowd */

let wanted = false, crowd = null, beat = 0, nextAt = 0, timer = 0, tense = 0;
const level = () => { if (room) room.gain.setTargetAtTime(!muted && musicOn && wanted ? 0.5 : 0, ctx.currentTime, 0.5); };
/** Start or stop the tavern. Menus and tables both have it; only turning music off stops it. */
export function tavern(on) { wanted = on; if (ctx) { if (on) startTavern(); level(); } }
/** 0 is relaxed; 1 brings in the brushes and a busier bass, for big bids. */
export function setTension(x) { tense = x; }

// A minor-key walk, 4 bars, written for this game. Roots in semitones above low D.
const BARS = [[0, [0, 3, 7, 10]], [5, [5, 8, 12, 15]], [-4, [-4, 3, 8, 12]], [7, [7, 11, 14, 17]], [0, [0, 3, 7, 14]], [3, [3, 7, 10, 14]], [8, [8, 12, 15, 19]], [7, [7, 11, 13, 17]]];
const hz = n => 73.42 * 2 ** (n / 12);
function pluck(t, f, dur, vol, type = 'triangle', cut = 900) {
  const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
  o.type = type; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.setValueAtTime(cut * 2, t); lp.frequency.exponentialRampToValueAtTime(cut * .5, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(lp).connect(g).connect(room); o.start(t); o.stop(t + dur + .02);
}
function brush(t, vol, dur = .09) {
  const src = ctx.createBufferSource(); src.buffer = hiss(); const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 5200; const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); src.connect(hp).connect(g).connect(room); src.start(t, Math.random()); src.stop(t + dur + .02);
}
let noiseBuf = null;
function hiss() { if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return noiseBuf; }
function startTavern() {
  if (crowd) return;
  // Crowd: noise shaped into two mumbling voices' worth of formants that drift up and down.
  crowd = [[320, 5, .05, .11], [720, 6, .028, .17], [1500, 5, .01, .07]].map(([f, q, v, rate]) => {
    const src = ctx.createBufferSource(); src.buffer = hiss(); src.loop = true; src.playbackRate.value = .5 + rate;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
    const g = ctx.createGain(); g.gain.value = v; const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = rate * 7; lg.gain.value = v * .55;
    lfo.connect(lg).connect(g.gain); lfo.start(); src.connect(bp).connect(g).connect(room); src.start(); return src;
  });
  nextAt = ctx.currentTime + .2; level();
  clearInterval(timer);
  timer = setInterval(() => {
    if (!ctx || ctx.state !== 'running') return;
    if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + .05;
    while (nextAt < ctx.currentTime + .5) { if (!muted && musicOn && wanted) playBeat(nextAt); nextAt += .62; beat++; }
  }, 180);
}
function playBeat(t) {
  const [root, ch] = BARS[(beat >> 2) % BARS.length], q = beat % 4, next = BARS[((beat >> 2) + 1) % BARS.length][0];
  const line = [root, ch[1], ch[2], next + (Math.random() < .5 ? 1 : -1)];
  pluck(t, hz(line[q]), .55, .3, 'triangle', 420);
  if (tense > .5) pluck(t + .41, hz(line[q] + 12), .2, .1, 'triangle', 500);
  brush(t, q % 2 ? .05 : .025); if (q % 2 || tense > .5) brush(t + .41, .03, .06);
  // Sparse, muted piano: chords off the beat and the odd little answer up high.
  if (q === 1 && Math.random() < .75) for (const n of ch.slice(1)) pluck(t + .41, hz(n + 24), .9, .045, 'sine', 1800);
  if (q === 3 && Math.random() < .35) for (let i = 0; i < 3; i++) pluck(t + i * .205, hz(ch[Math.floor(Math.random() * 4)] + 36), .5, .04, 'sine', 2600);
  if (Math.random() < .03) for (const k of [0, .07]) pluck(t + k, 2300 + Math.random() * 900, .25, .02, 'sine', 6000); // glasses
}

/* ------------------------------------------------------------ voices */

const VOICE = { bear: 88, raccoon: 190, owl: 240, cat: 300, goat: 170, badger: 125, rabbit: 340, croc: 78, fox: 230, frog: 110, rooster: 270 };
/** A mumbled line in an animal's own voice. mood bends the tune: calm, smug, angry, worried, happy. */
export function mumble(species, mood = 'calm', syl = 3) {
  if (!ctx || muted) return;
  const base = VOICE[species] || 180; let t = ctx.currentTime + .02;
  const bend = { calm: 0, smug: -.08, angry: -.15, worried: .16, happy: .12 }[mood] || 0;
  for (let i = 0; i < syl; i++) {
    const d = mood === 'angry' ? .1 : .085 + Math.random() * .05, f = base * (1 + bend * i + (Math.random() - .5) * .16);
    const o = ctx.createOscillator(), g = ctx.createGain(), f1 = ctx.createBiquadFilter(), f2 = ctx.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.06, t); o.frequency.linearRampToValueAtTime(f * .94, t + d);
    f1.type = f2.type = 'bandpass'; f1.Q.value = 5; f2.Q.value = 7; f1.frequency.value = 350 + Math.random() * 450 + base * .6; f2.frequency.value = 1100 + Math.random() * 1100;
    const vol = mood === 'angry' ? .5 : .28;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + .02); g.gain.linearRampToValueAtTime(0.0001, t + d);
    o.connect(f1).connect(g); o.connect(f2).connect(g); g.connect(master); o.start(t); o.stop(t + d + .02);
    t += d + .025;
  }
}

const ok = () => ctx && !muted;

function noiseBurst(t, dur, freq, vol) {
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = 4;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(bp).connect(g).connect(master); src.start(t);
}
function tone(t, freq, dur, type = 'square', vol = 0.12, slide = 0) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02);
}

export const sfx = {
  rattle() { if (!ok()) return; const t = ctx.currentTime; for (let i = 0; i < 16; i++) noiseBurst(t + i * 0.04 + Math.random() * 0.02, 0.03, 1800 + Math.random() * 1600, 0.5); },
  thud() { if (!ok()) return; const t = ctx.currentTime; tone(t, 140, 0.18, 'sine', 0.35, -80); noiseBurst(t, 0.05, 400, 0.4); },
  click() { if (!ok()) return; tone(ctx.currentTime, 880, 0.04, 'square', 0.05); },
  bid() { if (!ok()) return; const t = ctx.currentTime; tone(t, 520, 0.07, 'square', 0.07); tone(t + 0.07, 690, 0.09, 'square', 0.07); },
  liar() { if (!ok()) return; const t = ctx.currentTime; tone(t, 330, 0.16, 'sawtooth', 0.12); tone(t + 0.12, 220, 0.3, 'sawtooth', 0.12, -60); },
  // One matching die, a step higher each time, so the count climbs towards the bid.
  count(n, over) { if (!ok()) return; const t = ctx.currentTime, f = 330 * 2 ** (Math.min(n, 18) / 12); tone(t, f, .13, 'triangle', .2); if (over) tone(t, f * 1.5, .22, 'sine', .14); noiseBurst(t, .025, 2200, .3); },
  lift() { if (!ok()) return; const t = ctx.currentTime; noiseBurst(t, .09, 700, .25); tone(t, 180, .1, 'sine', .12, 120); },
  heart() { if (!ok()) return; const t = ctx.currentTime; for (const k of [0, .2]) tone(t + k, 62, .16, 'sine', .5, -20); },
  swear() { if (!ok()) return; const t = ctx.currentTime; tone(t, 196, .35, 'triangle', .16); tone(t + .02, 294, .4, 'triangle', .12); tone(t + .16, 392, .5, 'sine', .12); },
  trophy() { if (!ok()) return; const t = ctx.currentTime; [659, 784, 988, 1319].forEach((f, i) => tone(t + i * .09, f, .3, 'triangle', .13)); },
  good() { if (!ok()) return; const t = ctx.currentTime; [523, 659, 784].forEach((f, i) => tone(t + i * 0.08, f, 0.14, 'square', 0.08)); },
  bad() { if (!ok()) return; const t = ctx.currentTime; [392, 330, 262].forEach((f, i) => tone(t + i * 0.1, f, 0.18, 'triangle', 0.14)); },
  chip() { if (!ok()) return; const t = ctx.currentTime; tone(t, 1760 + Math.random() * 200, 0.06, 'triangle', 0.08); },
  shatter() { if (!ok()) return; const t = ctx.currentTime; for (let i = 0; i < 10; i++) { noiseBurst(t + i * 0.015, 0.06, 4000 + Math.random() * 3000, 0.35); tone(t + i * 0.02, 2400 + Math.random() * 2000, 0.05, 'sine', 0.04); } },
  win() { if (!ok()) return; const t = ctx.currentTime; [523, 659, 784, 1046].forEach((f, i) => tone(t + i * 0.11, f, 0.22, 'square', 0.09)); },
  pop() { if (!ok()) return; const t = ctx.currentTime; tone(t, 620, 0.06, 'sine', 0.12, 500); },
  buy() { if (!ok()) return; const t = ctx.currentTime; tone(t, 988, 0.06, 'square', 0.07); tone(t + 0.06, 1318, 0.12, 'square', 0.07); }
};
