// Every sound is made here, so there are no audio files to load.
let band0 = null, ctx = null, out = null, muted = false, engine = null, tune = null;
const wantMusic = { on: false };
export const isMuted = () => muted;
export function setMuted(m) { muted = m; if (out) out.gain.setTargetAtTime(m ? 0 : 0.8, ctx.currentTime, 0.03); }
export function unlock() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const squash = ctx.createDynamicsCompressor(); squash.connect(ctx.destination);
      out = ctx.createGain(); out.gain.value = muted ? 0 : 0.8; out.connect(squash);
      const osc = type => { const o = ctx.createOscillator(); o.type = type; o.start(); return o; }, gain = v => { const g = ctx.createGain(); g.gain.value = v; return g; }, band = (type, hz, q) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = q; return f; };
      const o = osc('sawtooth'), o2 = osc('square'), o3 = osc('sawtooth'), f = band('lowpass', 400, 2.5), g = gain(0), sub = gain(1), quiet = gain(0.35), dirt = ctx.createWaveShaper(); dirt.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 3));
      o.connect(f); o2.connect(sub).connect(f); o3.connect(quiet).connect(f); f.connect(dirt).connect(g).connect(out);
      const n = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const hiss = ctx.createBufferSource(); hiss.buffer = n; hiss.loop = true; hiss.start();
      const wind = gain(0), tyres = gain(0), jet = gain(0); hiss.connect(band('lowpass', 1100, 1.5)).connect(jet).connect(out); hiss.connect(band('bandpass', 650, 0.5)).connect(wind).connect(out); hiss.connect(band('bandpass', 1500, 9)).connect(tyres).connect(out); engine = { o, o2, o3, f, g, sub, quiet, wind, tyres, jet };
      band0 = ctx.createGain(); band0.gain.value = 0.9; band0.connect(out);
      tune = setInterval(music, 200);
    }
    if (ctx.state !== 'running') ctx.resume();
  } catch { ctx = null; }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) ctx?.suspend(); else ctx?.resume(); });
// How fast (0 to 1), how hard the pedal is down, whether the engine is running at all, how much the tyres are slipping, and whether the nitro is burning.
// How each kind of car sounds: how high, how much rumble and howl, how open the exhaust is, how loud, and how much it putters.
const VOICES = { City: [1.18, 0.7, 0.3, 0.9, 0.9, 0], Classic: [0.92, 1.1, 0.15, 0.7, 1, 0.5], Muscle: [0.78, 1.7, 0.2, 1.15, 1.15, 0.35], Sports: [1.2, 0.8, 0.6, 1.3, 0.95, 0], Street: [1.12, 1, 0.8, 1.2, 1, 0.1], Super: [1.42, 0.6, 1, 1.7, 0.85, 0], Racer: [1.6, 0.45, 1.1, 2, 0.75, 0], Truck: [0.7, 1.6, 0.1, 0.75, 1.15, 0.2], 'Off-road': [0.8, 1.4, 0.15, 0.8, 1.1, 0.25], Monster: [0.56, 2, 0.3, 0.95, 1.3, 0.45] };
let voice = VOICES.City; export const setEngine = kind => { voice = VOICES[kind] || VOICES.City; };
export function rev(speed, push, on, slip = 0, nitro = false) {
  if (!engine) return;
  const t = ctx.currentTime, gear = Math.min(4, Math.floor(speed * 5)), up = Math.min(1, speed * 5 - gear), [pitch, rumble, howl, open, loud, putter] = voice, low = pitch * (nitro ? 1.14 : 1), hz = (46 + gear * 9 + up * 62 + push * 14) * low;   // the note climbs through each gear, then drops
  engine.o.frequency.setTargetAtTime(hz, t, 0.05); engine.o2.frequency.setTargetAtTime(hz * 0.501, t, 0.05); engine.o3.frequency.setTargetAtTime(hz * 1.503, t, 0.05);
  engine.f.frequency.setTargetAtTime((230 + speed * 800 + push * 520) * open, t, 0.06); engine.sub.gain.setTargetAtTime(rumble, t, 0.1); engine.quiet.gain.setTargetAtTime(0.35 * howl * (0.6 + speed), t, 0.1); engine.jet.gain.setTargetAtTime(on && nitro ? 0.34 : 0, t, 0.06); engine.g.gain.setTargetAtTime(on ? (0.055 + push * 0.055) * loud * (1 - putter * Math.max(0, 0.7 - speed) * (0.5 + 0.5 * Math.sin(t * 38))) : 0, t, putter ? 0.02 : 0.08);
  engine.wind.gain.setTargetAtTime(on ? speed * speed * 0.16 : 0, t, 0.15); engine.tyres.gain.setTargetAtTime(on ? slip * 0.1 : 0, t, 0.05);
}
function tone(freq, start, len, vol, type = 'sine', slide = 1) {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + start;
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * slide, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
}
function noise(freq, start, len, vol, q = 1, slide = 1) {
  const n = ctx.sampleRate * len | 0, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), t = ctx.currentTime + start;
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq * slide, t + len); f.Q.value = q; g.gain.value = vol;
  s.connect(f).connect(g).connect(out); s.start(t);
}
const bell = (f, at, vol) => { tone(f, at, 0.5, vol, 'triangle'); tone(f * 3, at, 0.12, vol * 0.3); };
const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];
let climb = 0, lastStar = 0;
const blare = (notes, times, len) => times.forEach(t => notes.forEach(f => tone(f, t, len, 0.17, 'sawtooth')));
const HORNS = {
  blaze() { blare([311, 392], [0, 0.22], 0.3); }, sprinkles() { blare([494, 622], [0, 0.14], 0.12); }, chomp() { blare([165, 208, 247], [0], 0.8); },
  scoop() { blare([262, 330], [0, 0.3], 0.24); }, stomper() { blare([110, 139, 165], [0], 1); }, bolt() { blare([440, 554], [0, 0.12, 0.24], 0.1); }, comet() { blare([587, 740], [0], 0.4); },
  crumpet() { [0, 0.2, 0.34].forEach((t, i) => { tone(340 + i * 40, t, 0.12, 0.3, 'square', 0.55); tone(700, t + 0.02, 0.07, 0.1, 'sine', 1.6); }); }, button() { blare([392, 494], [0, 0.18], 0.12); }, poppy() { blare([440, 523, 659], [0], 0.3); }, apex() { blare([415, 523], [0, 0.16], 0.13); },
  jukebox() { [0, 0.16, 0.32, 0.48].forEach((t, i) => blare([[262, 330], [330, 392], [392, 494], [523, 659]][i], [t], 0.17)); }, nightfall() { blare([466, 587], [0, 0.11, 0.22, 0.44], 0.09); }, tempest() { blare([294, 370], [0, 0.24], 0.32); }, monarch() { blare([349, 440, 523], [0, 0.3], 0.24); }, razor() { blare([523, 698], [0, 0.13], 0.1); },
};
const SOUNDS = {
  nitro() { noise(500, 0, 0.5, 0.5, 0.7, 5); tone(90, 0, 0.35, 0.4, 'sawtooth', 2.6); }, ready() { [660, 880, 1320].forEach((f, i) => tone(f, i * 0.06, 0.16, 0.12, 'triangle')); }, level() { [523, 659, 784, 1047, 1319].forEach((f, i) => bell(f, i * 0.08, 0.2)); }, pass() { noise(1800, 0, 0.35, 0.3, 1.2, 0.3); },
  horn() { [0, 0.2].forEach(t => { tone(415, t, 0.15, 0.25, 'square'); tone(523, t, 0.15, 0.2, 'square'); }); },
  star() { const n = ctx.currentTime; climb = n - lastStar < 1.2 ? Math.min(climb + 1, SCALE.length - 1) : 0; lastStar = n; bell(SCALE[climb], 0, 0.3); },
  key() { [1047, 1319, 1568, 2093].forEach((f, i) => bell(f, i * 0.07, 0.3)); },
  jump() { noise(500, 0, 0.6, 0.45, 0.8, 3); },
  boost() { noise(700, 0, 0.7, 0.7, 0.8, 3.5); tone(180, 0, 0.5, 0.18, 'sawtooth', 3); },
  bounce() { tone(170, 0, 0.45, 0.5, 'sine', 3.2); tone(340, 0.02, 0.3, 0.15, 'triangle', 2.6); },
  land() { noise(220, 0, 0.16, 0.9, 0.7); tone(95, 0, 0.16, 0.5, 'sine', 0.6); },
  flip() { [659, 880, 1175].forEach((f, i) => bell(f, i * 0.06, 0.28)); },
  neat() { bell(988, 0, 0.2); bell(1319, 0.07, 0.2); },
  whee() { tone(420, 0, 0.35, 0.18, 'triangle', 2.2); },
  smash() { for (let i = 0; i < 6; i++) { noise(700 + Math.random() * 1500, i * 0.035, 0.08, 0.8, 3); tone(260 + Math.random() * 300, i * 0.04, 0.09, 0.2, 'triangle', 0.7); } },
  // A crack, a deep thump that sinks, a long rumble and bits raining down.
  boom(k = 1) {
    noise(2400, 0, 0.09, 1.2, 0.5); noise(240, 0, 0.9, 2.2, 0.4, 0.25); noise(90, 0.03, 1.9, 2.6 * Math.min(1.4, k), 0.5, 0.5); tone(120, 0, 0.7, 0.9, 'sine', 0.22);
    for (let i = 0; i < 8; i++) noise(900 + Math.random() * 2600, 0.35 + Math.random() * 1.1, 0.05, 0.22, 4);
  },
  crunch() { noise(500, 0, 0.22, 1.4, 0.6, 0.5); noise(2600, 0.01, 0.12, 0.8, 2); for (let i = 0; i < 4; i++) tone(700 + Math.random() * 1400, i * 0.03, 0.09, 0.08, 'square', 0.8); },
  splash() { noise(900, 0, 0.8, 1.3, 0.5, 2.2); noise(3000, 0.08, 0.7, 0.5, 0.6, 0.6); },
  pop() { noise(180, 0, 0.35, 1, 0.5, 0.5); for (let i = 0; i < 7; i++) noise(3500 + Math.random() * 3000, 0.12 + Math.random() * 0.6, 0.03, 0.18, 3); },
  plank() { noise(420, 0, 0.09, 0.8, 2, 0.6); tone(190 + Math.random() * 90, 0, 0.12, 0.25, 'triangle', 0.6); },
  fire() { noise(500, 0, 0.7, 1.3, 0.5, 3); noise(180, 0, 0.5, 1.2, 0.5, 0.6); },
  wind() { noise(300, 0, 1.6, 0.9, 0.7, 4); noise(900, 0.2, 1.8, 0.4, 0.6, 1.6); tone(140, 0, 1.2, 0.08, 'triangle', 2.4); },
  sweep() { noise(400, 0, 0.45, 0.5, 0.8, 6); },
  cheer() { [[900, 0, 1.5, 0.5], [1500, 0.08, 1.7, 0.36], [2300, 0.16, 1.3, 0.16]].forEach(([f, t, l, v]) => noise(f, t, l, v, 0.9, 1.25)); for (let i = 0; i < 5; i++) tone(520 + Math.random() * 500, 0.05 + Math.random() * 0.5, 0.35 + Math.random() * 0.3, 0.025, 'triangle', 1.35); },
  stop() { tone(330, 0, 0.14, 0.3, 'triangle', 0.8); tone(247, 0.12, 0.2, 0.3, 'triangle', 0.8); }, clear() { tone(523, 0, 0.1, 0.25, 'triangle'); tone(784, 0.09, 0.18, 0.3, 'triangle'); },
  slam() { noise(140, 0, 0.35, 1.2, 0.6, 0.5); tone(70, 0, 0.3, 0.5, 'sine', 0.5); noise(1800, 0, 0.07, 0.25, 2); },
  bump() { noise(160, 0, 0.2, 0.9, 0.6); },
  crash() { noise(300, 0, 0.5, 1, 0.5, 0.4); [392, 330, 262].forEach((f, i) => tone(f, 0.1 + i * 0.12, 0.18, 0.2, 'triangle', 0.9)); },
  cp() { bell(784, 0, 0.22); bell(1047, 0.1, 0.22); },
  tick() { tone(440, 0, 0.16, 0.3, 'square'); }, go() { tone(880, 0, 0.45, 0.3, 'square'); },
  tap() { tone(520, 0, 0.08, 0.25, 'triangle', 1.3); }, no() { tone(180, 0, 0.16, 0.3, 'triangle', 0.8); },
  win() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => { bell(f, i * 0.12, 0.32); tone(f / 2, i * 0.12, 0.2, 0.12, 'square'); }); for (let i = 0; i < 5; i++) noise(1800, 0.85 + i * 0.09, 0.15, 0.25, 0.6); },
};
export function play(name, car) {
  if (muted || !ctx || ctx.state !== 'running') return;
  (name === 'horn' && HORNS[car] || SOUNDS[name])(name === 'boom' ? car : undefined);
}
let still = false; export const setStill = s => { still = s; };
export function buzz(p) { if (!muted && !still) navigator.vibrate?.(p); }

// The music: drums, a driving bass, held chords and a lead line. Each place has its own key, speed and tune.
export const setMusic = on => { wantMusic.on = on; };
const TUNES = {
  alpine: { bpm: 128, key: 0, ch: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]], lead: [12, , , 11, 12, , 14, , 16, , , 14, 12, , 11, , 9, , , 11, 12, , 7, , 9, , 11, , 12, , , ,] },
  canyon: { bpm: 122, key: 4, ch: [[0, 3, 7], [10, 14, 17], [8, 12, 15], [10, 14, 17]], lead: [12, , 15, 12, , 10, 12, , 7, , , , 10, , 12, , 15, , 17, 15, , 12, 10, , 12, , , , 7, , 10, ,] },
  docks: { bpm: 126, key: 2, ch: [[0, 4, 7], [9, 12, 16], [2, 5, 9], [7, 11, 14]], lead: [7, , 9, , 12, , , 9, 7, , 4, , 7, , , , 9, , 12, , 14, , , 12, 11, , 7, , 9, , 11, ,] },
  city: { bpm: 118, key: -3, ch: [[0, 3, 7, 10], [8, 12, 15], [3, 7, 10], [10, 14, 17]], lead: [15, , , 14, , , 12, , 10, , , 12, , , 7, , 15, , , 17, , , 19, , 17, , 14, , 12, , 10, ,] },
  snow: { bpm: 124, key: 5, ch: [[0, 4, 7], [4, 7, 11], [5, 9, 12], [7, 11, 14]], lead: [16, , 14, , 12, , 14, , 16, , 16, , 16, , , , 14, , 14, , 14, , , , 12, , 14, , 16, , 19, ,] },
  beach: { bpm: 130, key: 7, ch: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [5, 9, 12]], lead: [7, , 12, , 12, 11, , 12, 14, , 12, , 9, , , , 7, , 11, , 14, , 11, 14, 16, , 14, , 12, , , ,] },
};
let song = TUNES.alpine; export const setTune = id => { if (song !== TUNES[id]) { song = TUNES[id] || song; step = 0; } };
const hz = n => 261.6 * 2 ** (n / 12);
// One note through its own closing filter, for bass, chords and lead.
function synth(freqs, at, len, vol, cut, type = 'sawtooth') {
  const t = ctx.currentTime + at, g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 3; f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(Math.max(120, cut * 0.35), t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.setValueAtTime(vol, t + len * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + len); f.connect(g).connect(band0);
  for (const q of freqs) for (const d of [-5, 6]) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = q; o.detune.value = d; o.connect(f); o.start(t); o.stop(t + len + 0.02); }
}
let next = 0, step = 0;
function music() {
  if (!ctx || ctx.state !== 'running' || !wantMusic.on || muted) { next = 0; return; }
  const now = ctx.currentTime, beat = 60 / song.bpm / 4, K = song.key;
  if (next < now) next = now + 0.05;
  while (next < now + 0.45) {
    const at = next - now, i = step % 16, bar = step >> 4, c = song.ch[bar % 4], part = (bar >> 2) % 4, m = song.lead[((bar % 4) * 8 + (i >> 1)) % 32], fill = bar % 8 === 7 && i > 11;
    if (i % 4 === 0) { tone(150, at, 0.16, 0.42, 'sine', 0.3); band0.gain.setTargetAtTime(0.45, next, 0.008); band0.gain.setTargetAtTime(0.9, next + 0.07, 0.07); }      // the drum pushes everything else down for a moment
    if (i % 8 === 4 || fill) { noise(1900, at, 0.13, 0.32, 0.6); tone(210, at, 0.08, 0.12, 'triangle', 0.7); }
    if (i % 2 === 0) noise(i % 4 ? 8200 : 6000, at, i % 4 ? 0.07 : 0.03, i % 4 ? 0.13 : 0.06, 0.8);
    if (i % 4 !== 0 || part === 0) synth([hz(K + c[0] - (c[0] > 6 ? 36 : 24))], at, beat * 0.95, 0.085, 380 + part * 140);
    if (i === 0 || i === 6 || i === 12) synth(c.map(n => hz(K + n)), at, beat * (i ? 4 : 5.5), 0.017, 1500 + part * 500);
    if (part && i % 2 === 0 && m !== undefined) synth([hz(K + m)], at, beat * 2.6, part === 3 ? 0.034 : 0.027, 2600);
    step++; next += beat;
  }
}
