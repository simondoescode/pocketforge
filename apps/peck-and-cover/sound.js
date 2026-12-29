// All sound is made on the spot. The mood is a sunny cartoon farm: a light tune, a bright gun that cuts through everything,
// and hens that squeak and cluck. Nothing drones, growls or hangs about in an echo.
let C = null, out, gunBus, fxBus, bandBus, landBus, room, noiseBuf, duck, sfx = true, music = true; const LOUD = 1, BAND = 0.34;
const rnd = (a, b) => a + Math.random() * (b - a);
export function wake() { if (!C) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; wire(new A()); } if (C.state !== 'running') C.resume?.().catch(() => {}); }
export function rest() { C?.suspend?.().catch(() => {}); }
function wire(ctx) {
  C = ctx; const gain = (v, to) => { const g = C.createGain(); g.gain.value = v; g.connect(to); return g; };
  // A soft ceiling. (A compressor node would quietly turn everything up in Chrome.)
  const lid = C.createWaveShaper(), curve = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 2, a = Math.abs(x); curve[i] = Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.36 * Math.tanh((a - 0.6) / 0.36)); } lid.curve = curve; lid.connect(C.destination);
  out = gain(0.5, lid); duck = gain(1, out); gunBus = gain(sfx ? LOUD : 0, out); fxBus = gain(sfx ? LOUD : 0, duck); landBus = gain(sfx ? LOUD : 0, duck); bandBus = gain(music ? BAND : 0, duck);
  noiseBuf = C.createBuffer(1, C.sampleRate * 2, C.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  room = C.createConvolver(); room.buffer = space(0.45, 4, 0.55); room.connect(gain(0.2, fxBus));
}
// A small sunny yard to play things in: a short, bright echo that is gone almost at once.
function space(len, fade, bright) {
  const n = Math.floor(C.sampleRate * len), b = C.createBuffer(2, n, C.sampleRate);
  for (let c = 0; c < 2; c++) { const q = b.getChannelData(c); let low = 0; for (let i = 0; i < n; i++) { low += (Math.random() * 2 - 1 - low) * bright; q[i] = low * (1 - i / n) ** fade * 0.6; } } return b;
}
export function set(what, on) { if (what === 'sfx') { sfx = on; if (C) for (const b of [gunBus, fxBus, landBus]) b.gain.setTargetAtTime(on ? LOUD : 0, C.currentTime, 0.02); } else { music = on; if (C) bandBus.gain.setTargetAtTime(on ? BAND : 0, C.currentTime, 0.05); } }

// ---- building blocks ----
const env = (t, peak, a, d) => { const g = C.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); return g; };
// Somewhere on the farm: left or right, and near (0) or far (1). Far things are quieter and a little softer, never muffled.
function spot(pan = 0, far = 0, bus = fxBus) {
  const p = C.createStereoPanner ? C.createStereoPanner() : C.createGain(), g = C.createGain(), f = C.createBiquadFilter(); if (p.pan) p.pan.value = Math.max(-0.7, Math.min(0.7, pan)); f.type = 'lowpass'; f.frequency.value = 15000 - 8500 * far; g.gain.value = 1 - 0.55 * far; f.connect(g); g.connect(p); p.connect(bus);
  if (bus === fxBus) { const a = C.createGain(); a.gain.value = 0.35; g.connect(a); a.connect(room); } return f;
}
function tone(to, type, f0, f1, t, len, peak, a = 0.004) { const o = C.createOscillator(), g = env(t, peak, a, len); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len); o.connect(g); g.connect(to); o.start(t); o.stop(t + a + len + 0.03); }
function hiss(to, type, f0, f1, q, t, len, peak, a = 0.003) { const n = C.createBufferSource(), f = C.createBiquadFilter(), g = env(t, peak, a, len); n.buffer = noiseBuf; n.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + len); n.connect(f); f.connect(g); g.connect(to); n.start(t, Math.random() * 1.6); n.stop(t + a + len + 0.03); }
// A cartoon hen, half bird and half squeaky toy. path is [seconds, pitch, loudness, how open the beak is] all the way through.
// The tone is smooth and high, with a touch of breath at the front and a quick flutter. No rasp: a hoarse voice sounds like distress.
function voice(to, t, path, peak, { v = 1, flutter = 0 } = {}) {
  const end = path[path.length - 1][0], g = C.createGain(), mix = C.createGain(), beak = C.createBiquadFilter(), body = C.createGain(), all = []; g.gain.setValueAtTime(0.0001, t);
  for (const [type, k, amp] of [['triangle', 1, 0.8], ['square', 1, 0.16], ['sine', 2, 0.3]]) { const o = C.createOscillator(), a = C.createGain(); o.type = type; a.gain.value = amp; o.connect(a); a.connect(mix); o.frequency.setValueAtTime(path[0][1] * v * k, t); for (const [s, f] of path.slice(1)) o.frequency.exponentialRampToValueAtTime(f * v * k, t + s); all.push(o); }
  if (flutter) { const w = C.createOscillator(), k = C.createGain(); w.frequency.value = 17; k.gain.value = flutter * 1200; w.connect(k); for (const o of all) k.connect(o.detune); all.push(w); }
  beak.type = 'peaking'; beak.Q.value = 1.6; beak.gain.value = 11; beak.frequency.setValueAtTime(1100 + 1100 * path[0][3], t); body.gain.value = 0.5; mix.connect(beak); beak.connect(body); body.connect(g);
  for (const [s, , loud, open] of path.slice(1)) { g.gain.linearRampToValueAtTime(Math.max(0.0001, loud * peak), t + s); beak.frequency.linearRampToValueAtTime(1100 + 1100 * open, t + s); }
  g.connect(to); for (const o of all) { o.start(t); o.stop(t + end + 0.03); } hiss(to, 'bandpass', 2600, 1700, 1.5, t, 0.02, peak * 0.3, 0.002);
}
const VOICE = { strutter: 1, flapper: 1.1, peeker: 1.22, flyer: 1.3, nosy: 0.82, hidden: 1.35, balloon: 0.9, ghost: 1.1 };
const cluck = (to, t, peak, v = 1, up = 1) => voice(to, t, [[0, 520, 0, 0.2], [0.012, 640, 1, 0.8], [0.045, 470 * up, 0.6, 0.4], [0.07, 380 * up, 0, 0.1]], peak, { v });
const bagawk = (to, t, peak, v = 1) => { cluck(to, t, peak * 0.7, v); cluck(to, t + 0.12, peak * 0.7, v * 1.05); voice(to, t + 0.25, [[0, 560, 0, 0.2], [0.02, 780, 1, 1], [0.09, 1080, 1, 1.1], [0.17, 860, 0.5, 0.6], [0.21, 700, 0, 0.2]], peak, { v }); };
// What a hen says when a cork lands. Short and more surprised than hurt. Never the same one twice running.
const CRIES = [
  { path: [[0, 620, 0, 0.3], [0.012, 760, 1, 1], [0.05, 600, 0.2, 0.3], [0.075, 980, 1, 1.1], [0.16, 1320, 0.9, 1.2], [0.23, 1000, 0, 0.5]] },   // ba-GAWK
  { path: [[0, 1500, 0, 1], [0.01, 1750, 1, 1.2], [0.06, 1250, 0.7, 0.8], [0.09, 1100, 0.1, 0.4], [0.12, 1450, 0.9, 1], [0.2, 1900, 0, 0.6]] },   // squeaky toy, in and out
  { path: [[0, 700, 0, 0.4], [0.015, 820, 1, 1], [0.06, 640, 0.15, 0.3], [0.08, 860, 1, 1], [0.125, 680, 0.15, 0.3], [0.145, 1180, 1, 1.2], [0.25, 900, 0, 0.4]] },   // bok-bok-BOK
  { path: [[0, 900, 0, 0.6], [0.012, 1250, 1, 1.2], [0.1, 1400, 0.9, 1.2], [0.22, 980, 0.6, 0.8], [0.28, 820, 0, 0.3]], flutter: 0.08 },   // bwaaak, with a wobble
  { path: [[0, 520, 0, 0.1], [0.02, 700, 0.9, 0.5], [0.13, 1650, 1, 1.3], [0.17, 1500, 0, 0.8]] }   // whoop
];
let lastCry = -1; const cry = () => { let i; do i = Math.floor(Math.random() * CRIES.length); while (i === lastCry); return lastCry = i; };
const boing = (s, t, f, peak) => { const o = C.createOscillator(), w = C.createOscillator(), k = C.createGain(), g = env(t, peak, 0.006, 0.26); o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.9, t + 0.26); w.frequency.setValueAtTime(26, t); w.frequency.linearRampToValueAtTime(15, t + 0.26); k.gain.value = f * 0.28; w.connect(k); k.connect(o.frequency); o.connect(g); g.connect(s); for (const q of [o, w]) { q.start(t); q.stop(t + 0.3); } };

// ---- effects ----
export const fx = {};
const make = (name, fn) => { fx[name] = (...a) => { if (!C || !sfx || C.state === 'suspended') return; fn(C.currentTime + 0.002, ...a); }; };
// The gun. It has its own way out to the speaker, and everything else dips for a moment to leave it room.
// Most of the bang sits between 300 and 3000 Hz, because a phone can't play the deep part. Then one clean slap off the barn.
make('shot', (t, gold) => {
  const dry = C.createGain(), k = rnd(0.96, 1.04), slap = C.createDelay(0.3), sg = C.createGain(), sf = C.createBiquadFilter(); dry.connect(gunBus); slap.delayTime.value = 0.13; sg.gain.value = 0.13; sf.type = 'lowpass'; sf.frequency.value = 2400; dry.connect(slap); slap.connect(sf); sf.connect(sg); sg.connect(gunBus);
  duck.gain.cancelScheduledValues(t); duck.gain.setValueAtTime(0.3, t); duck.gain.setValueAtTime(0.3, t + 0.05); duck.gain.linearRampToValueAtTime(1, t + 0.2);
  hiss(dry, 'highpass', 2200, 2200, 0.5, t, 0.012, 2.2, 0.0004);                                                        // the crack
  hiss(dry, 'bandpass', 1500 * k, 700, 0.7, t + 0.001, 0.06, 3.2, 0.0006); hiss(dry, 'bandpass', 620 * k, 300, 0.8, t + 0.002, 0.11, 2.4, 0.001);   // the bang
  tone(dry, 'triangle', 420 * k, 90, t, 0.075, 1.3, 0.0006); tone(dry, 'sine', 170 * k, 52, t, 0.14, 1.2, 0.001);       // the thump
  tone(dry, 'sine', 620, 1500, t + 0.035, 0.04, 0.35, 0.003);                                                           // and the cork popping out
  if (gold) for (const [f, v] of [[1568, 0.14], [2349, 0.1], [3136, 0.06]]) tone(dry, 'sine', f, f, t + 0.07, 0.4, v, 0.004);
});
make('empty', t => { const s = spot(0); hiss(s, 'bandpass', 3100, 2500, 5, t, 0.018, 0.9, 0.0007); tone(s, 'square', 420, 300, t, 0.018, 0.16, 0.001); hiss(s, 'bandpass', 1300, 900, 4, t + 0.055, 0.025, 0.45, 0.001); });
// Reloading, step by step: the gun comes up, the latch gives and the barrel swings open, corks thunk in one by one, each a note higher, and it slams shut.
make('lift', t => { const s = spot(0); hiss(s, 'bandpass', 500, 1500, 1.2, t, 0.14, 0.3, 0.05); });
make('open', t => { const s = spot(0); hiss(s, 'bandpass', 3200, 2400, 4, t, 0.018, 1.3, 0.0007); tone(s, 'triangle', 900, 500, t, 0.03, 0.4, 0.001); tone(s, 'triangle', 240, 420, t + 0.03, 0.12, 0.26, 0.02); hiss(s, 'bandpass', 1500, 700, 3, t + 0.17, 0.045, 1.1, 0.001); tone(s, 'sine', 260, 150, t + 0.17, 0.08, 0.6, 0.001); });
make('cork', (t, i = 1) => { const s = spot(0.05), f = 300 * 2 ** (i / 12 * 1.5); tone(s, 'sine', f * 1.7, f, t, 0.075, 0.75, 0.001); tone(s, 'triangle', f * 2.6, f * 2, t, 0.03, 0.22, 0.001); hiss(s, 'bandpass', 1900, 1100, 3, t, 0.022, 0.9, 0.0008); });
make('shut', t => { const s = spot(0); hiss(s, 'bandpass', 700, 1900, 1.5, t, 0.055, 0.4, 0.03); const q = t + 0.06; hiss(s, 'highpass', 2600, 2000, 0.7, q, 0.016, 1.5, 0.0006); hiss(s, 'bandpass', 1400, 700, 2, q, 0.06, 2, 0.001); tone(s, 'triangle', 330, 120, q, 0.09, 1.1, 0.001); hiss(s, 'bandpass', 3600, 3000, 6, q + 0.075, 0.014, 1.1, 0.0007); tone(s, 'sine', 1568, 1560, q + 0.075, 0.22, 0.12, 0.002); });
make('hit', (t, pan, far, kind, last = true, air = false) => {
  const s = spot(pan, far), c = CRIES[cry()], v = (VOICE[kind] || 1) * rnd(0.95, 1.07), d = 0.075 + far * 0.04;   // the bang first, then the hen
  tone(s, 'sine', 520, 170, t + d, 0.07, 0.7, 0.001); hiss(s, 'bandpass', 1300, 600, 2, t + d, 0.03, 0.8, 0.001);   // bonk
  voice(s, t + d + 0.05, c.path, 0.62, { v, flutter: c.flutter }); if (!last) return;
  if (air) for (let i = 0; i < 3; i++) hiss(s, 'bandpass', 900, 500, 1.4, t + d + 0.36 + i * 0.08, 0.045, 0.22, 0.012);
  const up = t + (air ? 1.02 : 0.68); boing(s, up, 230 * v, 0.34); cluck(s, up + 0.3, 0.3, v * 1.05); cluck(s, up + 0.41, 0.32, v * 1.12, 1.1);
});
// Whatever a stray cork runs into.
make('strike', (t, what, pan, far) => {
  const s = spot(pan, far * 0.8), d = t + 0.04 + far * 0.05;
  if (what === 'leaf') { for (let i = 0; i < 7; i++) hiss(s, 'bandpass', rnd(2600, 6200), rnd(1800, 3000), 1.2, d + i * rnd(0.012, 0.034), rnd(0.04, 0.12), 0.5 / (1 + i * 0.2), 0.004); }
  else if (what === 'wood') { hiss(s, 'bandpass', 1500, 700, 2.5, d, 0.05, 1.3, 0.001); tone(s, 'triangle', 330, 210, d, 0.09, 0.7, 0.001); tone(s, 'sine', 640, 560, d, 0.05, 0.3, 0.001); }
  else if (what === 'hollow') { tone(s, 'sine', 210, 165, d, 0.24, 1, 0.002); hiss(s, 'bandpass', 900, 500, 3, d, 0.05, 0.8, 0.001); }
  else if (what === 'metal') { for (const [f, v] of [[523, 0.4], [1187, 0.34], [1905, 0.24], [2893, 0.16]]) tone(s, 'sine', f * rnd(0.98, 1.02), f * 0.995, d, rnd(0.4, 0.7), v, 0.001); hiss(s, 'highpass', 3500, 2500, 0.8, d, 0.025, 0.7, 0.001); }
  else if (what === 'stone') { hiss(s, 'highpass', 3000, 1800, 0.8, d, 0.03, 1, 0.0007); if (Math.random() < 0.6) tone(s, 'sine', 2900, 900, d + 0.02, 0.34, 0.16, 0.01); for (let i = 0; i < 3; i++) hiss(s, 'bandpass', rnd(1800, 3200), 1500, 5, d + 0.12 + i * 0.07, 0.02, 0.3, 0.001); }
  else if (what === 'straw') { hiss(s, 'lowpass', 2600, 400, 0.8, d, 0.13, 1, 0.004); hiss(s, 'highpass', 4500, 3000, 0.8, d + 0.03, 0.12, 0.14, 0.02); }
  else if (what === 'earth') { hiss(s, 'lowpass', 1100, 180, 1, d, 0.09, 1.1, 0.002); tone(s, 'sine', 120, 55, d, 0.08, 0.6, 0.002); for (let i = 0; i < 3; i++) hiss(s, 'bandpass', rnd(900, 2000), 800, 2, d + 0.09 + i * rnd(0.03, 0.06), 0.03, 0.2, 0.002); }
});
make('bok', (t, pan, far, kind) => { const s = spot(pan, far), v = (VOICE[kind] || 1) * rnd(0.92, 1.08); if (Math.random() < 0.4) bagawk(s, t, 0.4, v); else { cluck(s, t, 0.36, v); if (Math.random() < 0.6) cluck(s, t + rnd(0.13, 0.2), 0.3, v, 0.9); if (Math.random() < 0.4) cluck(s, t + rnd(0.3, 0.4), 0.32, v, 1.15); } });
make('flap', (t, pan, far) => { const s = spot(pan, far); for (let i = 0; i < 5; i++) hiss(s, 'bandpass', 520, 260, 1.4, t + i * 0.085, 0.05, 0.4, 0.014); });
make('giggle', (t, pan, far) => { const s = spot(pan, far); for (let i = 0; i < 4; i++) cluck(s, t + i * 0.09, 0.3, 1.45 + (i % 2) * 0.16, 1.2); });
// A face right against the lens: a spring, then a very large "bok".
make('nosy', t => { const s = spot(0); boing(s, t, 260, 0.6); voice(s, t + 0.26, [[0, 520, 0, 0.2], [0.015, 640, 1, 0.9], [0.07, 520, 0.2, 0.4], [0.1, 760, 1, 1.1], [0.24, 980, 0.9, 1.2], [0.32, 760, 0, 0.3]], 0.75, { v: 0.85 }); });
make('knock', (t, id, pan, far = 0) => { const s = spot(pan, far * 0.7); if (id === 'bell') { for (const [f, v] of [[784, 0.6], [1570, 0.3], [2110, 0.24], [3180, 0.1]]) tone(s, 'sine', f, f * 0.998, t, 1.5, v, 0.002); return; } if (id === 'tap') { fx.strike('metal', pan, far); hiss(s, 'highpass', 1800, 2600, 0.8, t + 0.12, 1.4, 0.36, 0.1); return; } if (id === 'pipe') return fx.strike('metal', pan, far); if (id === 'crow') { fx.strike('straw', pan, far); for (let i = 0; i < 5; i++) hiss(s, 'bandpass', 900 + i * 120, 700, 14, t + 0.12 + i * 0.07, 0.03, 0.5, 0.004); return; } fx.strike('wood', pan, far); if (id === 'sail') { hiss(s, 'bandpass', 700, 2600, 3, t + 0.08, 0.2, 0.5, 0.03); for (let i = 0; i < 3; i++) tone(s, 'sawtooth', 190 + i * 14, 240 + i * 16, t + 0.3 + i * 0.24, 0.16, 0.05, 0.05); } });
make('bang', (t, pan) => { const s = spot(pan, 0.25); for (const [d, v] of [[0.08, 1.3], [0.33, 1], [0.47, 0.6]]) { hiss(s, 'lowpass', 1700, 90, 1, t + d, 0.28, v, 0.002); tone(s, 'sine', 140, 42, t + d, 0.22, v, 0.002); } });
make('slip', (t, pan) => { const s = spot(pan); tone(s, 'sine', 700, 1900, t, 0.22, 0.24, 0.02); tone(s, 'sine', 1900, 420, t + 0.22, 0.26, 0.24, 0.01); hiss(s, 'lowpass', 1400, 400, 2, t + 0.5, 0.12, 0.9); voice(s, t + 0.62, CRIES[4].path, 0.4, { v: 1.1 }); });
make('dog', (t, pan) => { const s = spot(pan); for (const [d, k] of [[0.08, 1], [0.27, 1.12]]) voice(s, t + d, [[0, 330, 0, 0.1], [0.015, 520, 1, 0.5], [0.06, 460, 0.8, 0.4], [0.11, 300, 0, 0.1]], 0.7, { v: k }); tone(s, 'triangle', 900, 620, t + 0.52, 0.2, 0.22, 0.03); });
make('gold', t => { const s = spot(); [1047, 1319, 1568, 2093].forEach((f, i) => tone(s, 'triangle', f, f, t + 0.12 + i * 0.055, 0.3, 0.26)); });
make('secret', t => { const s = spot(); [523, 659, 784, 988, 1175, 1568].forEach((f, i) => { tone(s, 'triangle', f, f, t + 0.35 + i * 0.08, 0.42, 0.28); tone(s, 'sine', f * 2, f * 2, t + 0.35 + i * 0.08, 0.3, 0.1); }); });
// The barn bell, then the whole henhouse in a panic.
make('rush', t => { for (let i = 0; i < 6; i++) for (const [f, v] of [[784, 0.42], [1570, 0.2], [2110, 0.15]]) tone(spot(0.05, 0.2), 'sine', f, f, t + i * 0.25, 0.5, v, 0.002); for (let i = 0; i < 12; i++) { const s = spot(rnd(-0.7, 0.7), rnd(0.1, 0.6)), v = rnd(0.85, 1.35); i % 3 ? cluck(s, t + 0.35 + i * 0.11, 0.4, v, 1.2) : bagawk(s, t + 0.35 + i * 0.11, 0.4, v); } });
// A clock that hurries: two ticks a second for the last five.
make('tick', (t, late, last) => { const s = spot(); for (let i = 0; i < (late ? 2 : 1); i++) { const q = t + i * 0.5, f = i ? 1500 : 2000; hiss(s, 'bandpass', f, f * 0.8, 9, q, 0.03, late ? 1.5 : 0.9, 0.0008); tone(s, 'sine', f * 0.55, f * 0.5, q, 0.035, late ? 0.3 : 0.18, 0.001); } if (last) tone(s, 'triangle', 660, 660, t, 0.25, 0.2); });
make('count', (t, go) => { const s = spot(); if (!go) { hiss(s, 'bandpass', 1000, 800, 7, t, 0.04, 1.4, 0.001); tone(s, 'sine', 620, 560, t, 0.07, 0.5, 0.001); return; } crow(spot(-0.2, 0.15), t, 0.55); });
// Cock-a-doodle-doo.
function crow(to, t, peak, v = 1) { voice(to, t, [[0, 600, 0, 0.3], [0.03, 780, 0.8, 0.9], [0.11, 760, 0.7, 0.6], [0.14, 640, 0.05, 0.3], [0.17, 880, 0.9, 1], [0.27, 900, 0.8, 0.8], [0.3, 740, 0.08, 0.3], [0.34, 1050, 1, 1], [0.45, 1240, 1, 1.2], [0.72, 1200, 0.8, 1.1], [0.86, 1000, 0, 0.4]], peak, { v, flutter: 0.03 }); }
// Time: a bright double ring, with the band coming in behind.
make('end', t => { for (const d of [0, 0.22]) for (const [f, v] of [[1047, 0.4], [2094, 0.16], [2637, 0.08]]) tone(spot(0, 0.1), 'sine', f, f, t + d, 0.7, v, 0.002); });
make('tap', t => { const s = spot(); hiss(s, 'bandpass', 1100, 700, 3, t, 0.035, 0.6, 0.001); tone(s, 'sine', 420, 300, t, 0.05, 0.25); });
make('star', (t, i) => { const s = spot(), f = [784, 988, 1175][i]; tone(s, 'triangle', f, f, t, 0.5, 0.45); tone(s, 'sine', f * 2, f * 2, t, 0.4, 0.16); hiss(s, 'highpass', 5000, 7000, 1, t, 0.12, 0.12); });

// ---- the countryside ----  Songbirds by day and a few soft crickets at dusk. No wind: a steady rumble under silence is what made the farm feel haunted.
let land = false, dusk = 0, landTimer = 0, nextBird = 0, nextCricket = 0;
const pipe = (s, t, f0, f1, len, v) => tone(s, 'sine', f0, f1, t, len, v, 0.012);
const BIRDS = [
  (s, t) => { for (let i = 0, q = t; i < 5; i++) { const f = [2350, 2640, 3140, 2640, 3520][i] * rnd(0.98, 1.02), l = rnd(0.06, 0.12); pipe(s, q, f, f * 1.06, l, 0.08); q += l + rnd(0.03, 0.07); } },
  (s, t) => { for (let i = 0; i < 3; i++) { pipe(s, t + i * 0.3, 4180, 4100, 0.08, 0.06); pipe(s, t + i * 0.3 + 0.14, 3140, 3100, 0.09, 0.06); } },
  (s, t) => { for (let i = 0; i < 6; i++) pipe(s, t + i * 0.07, 3500 + (i % 2) * 700, 3900 + (i % 2) * 700, 0.04, 0.05); }
];
function rustle() {
  if (!land || C.state !== 'running') return; const t = C.currentTime + 0.05;
  if (dusk < 0.7 && t > nextBird) { BIRDS[Math.floor(rnd(0, 3))](spot(rnd(-0.6, 0.6), rnd(0.2, 0.5), landBus), t); nextBird = t + rnd(1.6, 4); }
  if (dusk > 0.55 && t > nextCricket) { const s = spot(rnd(-0.6, 0.6), 0.3, landBus); for (let i = 0; i < 3; i++) tone(s, 'sine', 4400, 4400, t + i * 0.045, 0.02, 0.035, 0.006); nextCricket = t + rnd(0.7, 1.3); }
}
export function country(on, k = dusk) { dusk = k; if (!C || land === on) return; land = on; clearInterval(landTimer); if (on) { nextBird = C.currentTime + 1.6; nextCricket = 0; landTimer = setInterval(rustle, 160); } }

// ---- the band ----  Two eight-bar tunes in B flat, written as [step in the scale, length in eighths]. null is a rest.
const SCALE = [0, 2, 4, 5, 7, 9, 11], hz = (d, oct = 0) => 233.08 * 2 ** ((SCALE[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7)) / 12 + oct);
const TUNE_A = [[0, 1], [null, 1], [2, 1], [4, 1], [3, 1], [2, 1], [1, 2], [2, 1], [null, 1], [4, 1], [6, 1], [5, 3], [null, 1], [7, 1], [6, 1], [5, 1], [3, 1], [4, 1], [null, 1], [2, 2], [1, 1], [2, 1], [3, 1], [1, 1], [0, 1], [-3, 1], [0, 2]];
const TUNE_B = [[5, 2], [3, 1], [5, 1], [7, 2], [5, 2], [4, 1], [5, 1], [4, 1], [2, 1], [0, 4], [1, 2], [-1, 1], [1, 1], [3, 2], [5, 2], [4, 1], [3, 1], [2, 1], [1, 1], [4, 2], [null, 2]];
const CHORDS_A = [0, 0, 1, 4, 3, 0, 4, 0], CHORDS_B = [3, 3, 0, 0, 1, 1, 4, 4], FORM = ['A', 'A', 'B', 'A'];
const flat = tune => { const o = []; for (const [d, l] of tune) { o.push({ d, l }); for (let i = 1; i < l; i++) o.push(null); } return o; }, A = flat(TUNE_A), B = flat(TUNE_B);
function brass(f, t, len, peak, bright, type = 'sawtooth') { const g = env(t, peak, 0.022, len), lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.4; lp.frequency.setValueAtTime(f * 1.5, t); lp.frequency.linearRampToValueAtTime(f * bright, t + 0.05); lp.frequency.exponentialRampToValueAtTime(f * 1.8, t + len); for (const cents of [-6, 5]) { const o = C.createOscillator(); o.type = type; o.frequency.value = f; o.detune.setValueAtTime(cents - 40, t); o.detune.linearRampToValueAtTime(cents, t + 0.04); o.connect(lp); o.start(t); o.stop(t + len + 0.06); } lp.connect(g); g.connect(bandBus); const s = C.createGain(); s.gain.value = 0.3; g.connect(s); s.connect(room); }
function whistle(f, t, len, peak) { const o = C.createOscillator(), v = C.createOscillator(), k = C.createGain(), g = env(t, peak, 0.03, len); o.frequency.value = f; v.frequency.value = 5.6; k.gain.value = f * 0.012; v.connect(k); k.connect(o.frequency); o.connect(g); g.connect(bandBus); const s = C.createGain(); s.gain.value = 0.5; g.connect(s); s.connect(room); for (const q of [o, v]) { q.start(t); q.stop(t + len + 0.06); } }
let beat = 0, due = 0, mood = 'off', timer = 0;
// moods: home (whistled, sparse), play (plucked, light and quiet, so the gun and the hens stay in front) and show (faster, everyone).
function pluck(f, t, len, peak) { for (const [k, a] of [[1, 1], [2, 0.35], [3, 0.14]]) { const o = C.createOscillator(), g = env(t, peak * a, 0.003, len / k); o.type = 'triangle'; o.frequency.value = f * k; o.connect(g); g.connect(bandBus); o.start(t); o.stop(t + len + 0.05); } }
function note(i, t, step) {
  const part = FORM[Math.floor(i / 64) % 4], e = i % 64, bar = Math.floor(e / 8), q = e % 8, n = (part === 'A' ? A : B)[e % (part === 'A' ? A.length : B.length)], root = (part === 'A' ? CHORDS_A : CHORDS_B)[bar], full = mood === 'show', hot = full;
  if (mood === 'play') {   // a plucked tune over a two-step, with gaps left in it
    if (n && n.d !== null) pluck(hz(n.d, 1), t, Math.min(0.32, n.l * step), 0.3); if (q % 4 === 0) pluck(hz(q ? root + 4 - (root > 2 ? 7 : 0) : root - (root > 3 ? 7 : 0), 0), t, 0.3, 0.3); if (q % 4 === 2) for (const d of [0, 2, 4]) pluck(hz(root + d, 1), t, 0.12, 0.08); return;
  }
  if (n && n.d !== null) { const len = Math.min(n.l * step * 0.82, 0.8); if (!full || part === 'B' && !hot) whistle(hz(n.d, 2), t, len, 0.24); else { brass(hz(n.d, 1), t, len, 0.2, 5); if (hot) brass(hz(n.d + 2, 1), t, len, 0.11, 4.5); } }
  if (q % 4 === 0) brass(hz(q ? root + 4 - (root > 2 ? 7 : 0) : root - (root > 3 ? 7 : 0), -1), t, step * 1.3, full ? 0.4 : 0.2, 3.2, 'triangle');
  if (q % 4 === 2) for (const d of [0, 2, 4]) brass(hz(root + d, 0), t, step * 0.5, full ? 0.075 : 0.035, 4);
  if (!full) return; const hit = (type, f, len, v) => { const s = C.createBufferSource(), b = C.createBiquadFilter(), g = env(t, v, 0.001, len); s.buffer = noiseBuf; b.type = type; b.frequency.value = f; s.connect(b); b.connect(g); g.connect(bandBus); s.start(t, Math.random() * 0.8); s.stop(t + len + 0.03); };
  if (q % 4 === 2) hit('bandpass', 1900, 0.09, 0.34); if (hot && q % 2) hit('bandpass', 2300, 0.05, 0.14); if (q % 2 === 0) hit('highpass', 7000, 0.03, 0.07); if (q === 7 && bar % 2) hit('bandpass', 1900, 0.06, 0.2); if (e === 0) hit('highpass', 4200, 0.7, 0.2);
}
const pace = () => 30 / ({ home: 96, play: 118, show: 136 }[mood] || 112);
function ahead() { if (!C || mood === 'off' || C.state !== 'running') return; if (due < C.currentTime) due = C.currentTime + 0.06; while (due < C.currentTime + 0.3) { const step = pace(); if (music) note(beat, due, step); due += step; beat++; } }
export function band(m) { if (m === mood) return; const fresh = mood === 'off' || mood === 'home' || m === 'home'; mood = m; if (fresh) beat = 0; clearInterval(timer); if (m !== 'off') { timer = setInterval(ahead, 90); ahead(); } }
// For checking levels without a loudspeaker: plays one thing, or a list of [seconds, name, ...details], into an offline context.
export function rehearse(ctx, what) {
  wire(ctx); const at = (t, [name, ...a]) => { const real = C; C = new Proxy(ctx, { get: (o, k) => { if (k === 'currentTime') return t; if (k === 'state') return 'running'; const v = o[k]; return typeof v === 'function' ? v.bind(o) : v; }, set: (o, k, v) => { o[k] = v; return true; } });
    if (name === 'land') { dusk = a[0]; const end = ctx.length / ctx.sampleRate - 2; for (let q = t + 1; q < end; q += 2) BIRDS[Math.floor(q / 2) % 3](spot(rnd(-0.6, 0.6), 0.35, landBus), q); } else if (name === 'band') { mood = a[0]; for (let i = 0, q = t; q < t + a[1]; i++, q += pace()) note(i, q, pace()); mood = 'off'; } else fx[name](...a); C = real; };
  if (Array.isArray(what[0])) for (const [t, ...e] of what) at(t, e); else at(0.02, what);
}
