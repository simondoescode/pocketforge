// All sound is made on the spot. A round sounds the way the old chicken shoots did: no music, just open countryside,
// a big gun with an echo, a heavy reload and birds that complain loudly. The band plays for the menus and the talent show.
let C = null, out, fxBus, bandBus, landBus, room, valley, noiseBuf, sfx = true, music = true; const LOUD = 1, BAND = 0.34;
const rnd = (a, b) => a + Math.random() * (b - a);
export function wake() { if (!C) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; wire(new A()); } if (C.state !== 'running') C.resume?.().catch(() => {}); }
export function rest() { C?.suspend?.().catch(() => {}); }
function wire(ctx) {
  C = ctx; const gain = (v, to) => { const g = C.createGain(); g.gain.value = v; g.connect(to); return g; };
  // A soft ceiling. (A compressor node would quietly turn everything up in Chrome.)
  const lid = C.createWaveShaper(), curve = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 2, a = Math.abs(x); curve[i] = Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.36 * Math.tanh((a - 0.6) / 0.36)); } lid.curve = curve; lid.connect(C.destination);
  out = gain(0.5, lid); fxBus = gain(sfx ? LOUD : 0, out); landBus = gain(sfx ? LOUD : 0, out); bandBus = gain(music ? BAND : 0, out);
  noiseBuf = C.createBuffer(1, C.sampleRate * 2, C.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  room = C.createConvolver(); room.buffer = space(0.7, 5, 0.3); room.connect(gain(0.2, fxBus)); valley = C.createConvolver(); valley.buffer = space(2.6, 2.6, 0.09, true); valley.connect(gain(0.5, fxBus));
}
// An echo to play things in. Open country answers late, darkly, and in a few separate claps from the far hills.
function space(len, fade, bright, hills) {
  const n = Math.floor(C.sampleRate * len), b = C.createBuffer(2, n, C.sampleRate);
  for (let c = 0; c < 2; c++) { const q = b.getChannelData(c); let low = 0; for (let i = 0; i < n; i++) { const t = i / C.sampleRate; let e = (1 - i / n) ** fade; if (hills) { e *= 0.22 * Math.min(1, t / 0.12); for (const [at, v] of [[0.21 + c * 0.03, 0.9], [0.46 - c * 0.05, 0.6], [0.83 + c * 0.06, 0.4], [1.3, 0.2]]) if (t > at) e += v * Math.exp(-(t - at) * 15); } const k = hills ? bright * Math.exp(-t * 0.9) + 0.012 : bright; low += (Math.random() * 2 - 1 - low) * k; q[i] = low * e * (hills ? 0.9 : 0.6); } }
  return b;
}
export function set(what, on) { if (what === 'sfx') { sfx = on; if (C) for (const b of [fxBus, landBus]) b.gain.setTargetAtTime(on ? LOUD : 0, C.currentTime, 0.02); } else { music = on; if (C) bandBus.gain.setTargetAtTime(on ? BAND : 0, C.currentTime, 0.05); } }

// ---- building blocks ----
const env = (t, peak, a, d) => { const g = C.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); return g; };
// Somewhere on the farm: left or right, and near (0) or far (1). Far things are quieter, duller and echo more.
function spot(pan = 0, far = 0, bus = fxBus) {
  const p = C.createStereoPanner ? C.createStereoPanner() : C.createGain(), g = C.createGain(), f = C.createBiquadFilter(); if (p.pan) p.pan.value = Math.max(-0.85, Math.min(0.85, pan)); f.type = 'lowpass'; f.frequency.value = 15000 * (1 - far) ** 1.6 + 1700; g.gain.value = 1 - 0.62 * far; f.connect(g); g.connect(p); p.connect(bus);
  const a = C.createGain(), b = C.createGain(); a.gain.value = 0.5 * (1 - far); b.gain.value = 0.1 + 0.5 * far; if (bus === fxBus) { g.connect(a); a.connect(room); g.connect(b); b.connect(valley); } return f;
}
function tone(to, type, f0, f1, t, len, peak, a = 0.004) { const o = C.createOscillator(), g = env(t, peak, a, len); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len); o.connect(g); g.connect(to); o.start(t); o.stop(t + a + len + 0.03); }
function hiss(to, type, f0, f1, q, t, len, peak, a = 0.003) { const n = C.createBufferSource(), f = C.createBiquadFilter(), g = env(t, peak, a, len); n.buffer = noiseBuf; n.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + len); n.connect(f); f.connect(g); g.connect(to); n.start(t, Math.random() * 1.6); n.stop(t + a + len + 0.03); }
// A bird's throat. path is [seconds, pitch, loudness, how open the beak is] all the way through the sound; rasp makes it hoarse.
function squawk(to, t, path, peak, { v = 1, rasp = 0.4, wob = 0, breath = 0.25 } = {}) {
  const o = C.createOscillator(), g = C.createGain(), rough = C.createGain(), end = path[path.length - 1][0]; o.type = 'sawtooth'; g.gain.setValueAtTime(0.0001, t); o.frequency.setValueAtTime(path[0][1] * v, t);
  const am = C.createOscillator(), amt = C.createGain(); am.frequency.value = rnd(58, 74) * Math.sqrt(v); amt.gain.value = rasp * 0.5; rough.gain.value = 1 - rasp * 0.5; am.connect(amt); amt.connect(rough.gain); o.connect(rough);
  const air = C.createBufferSource(), ag = C.createGain(); air.buffer = noiseBuf; air.loop = true; ag.gain.value = breath; air.connect(ag); ag.connect(rough);
  if (wob) { const w = C.createOscillator(), k = C.createGain(); w.frequency.value = 21; k.gain.value = wob * v; w.connect(k); k.connect(o.frequency); w.start(t); w.stop(t + end + 0.05); }
  const formants = [[950, 6, 1], [1900, 8, 0.7], [3300, 9, 0.32]].map(([f, q, amp]) => { const b = C.createBiquadFilter(), k = C.createGain(); b.type = 'bandpass'; b.Q.value = q; k.gain.value = amp * 5; rough.connect(b); b.connect(k); k.connect(g); b.frequency.setValueAtTime(f * v ** 0.4 * (0.6 + 0.55 * path[0][3]), t); return [b, f * v ** 0.4]; });
  for (const [s, f, loud, open] of path.slice(1)) { o.frequency.linearRampToValueAtTime(f * v, t + s); g.gain.linearRampToValueAtTime(Math.max(0.0001, loud * peak), t + s); for (const [b, base] of formants) b.frequency.linearRampToValueAtTime(base * (0.6 + 0.55 * open), t + s); }
  g.connect(to); for (const q of [o, am, air]) { q.start(t); q.stop(t + end + 0.05); }
}
const VOICE = { strutter: 1, flapper: 1.12, peeker: 1.26, flyer: 1.34, nosy: 0.7, hidden: 1.4, balloon: 0.86, ghost: 1 };
const cluck = (to, t, peak, v = 1, up = 1) => squawk(to, t, [[0, 300, 0, 0.2], [0.02, 380, 1, 0.8], [0.055, 330 * up, 0.5, 0.5], [0.085, 260, 0, 0.1]], peak, { v, rasp: 0.25 });
const bagawk = (to, t, peak, v = 1) => { cluck(to, t, peak * 0.7, v); cluck(to, t + 0.15, peak * 0.7, v); squawk(to, t + 0.31, [[0, 330, 0, 0.2], [0.04, 520, 1, 1], [0.17, 690, 0.9, 1.1], [0.3, 430, 0.4, 0.6], [0.38, 300, 0, 0.2]], peak, { v, rasp: 0.45 }); };
// Cries of a bird that has just stopped a cork. Never the same one twice running.
const CRIES = [
  { path: [[0, 500, 0, 0.5], [0.015, 760, 1, 1.2], [0.12, 930, 1, 1.2], [0.3, 600, 0.8, 1], [0.52, 330, 0.35, 0.6], [0.62, 240, 0, 0.2]], rasp: 0.6 },
  { path: [[0, 420, 0, 0.3], [0.012, 640, 1, 1], [0.07, 380, 0.25, 0.3], [0.1, 820, 1, 1.2], [0.26, 1010, 0.9, 1.2], [0.42, 700, 0.5, 0.9], [0.5, 500, 0, 0.4]], rasp: 0.45 },
  { path: [[0, 900, 0, 1], [0.01, 1080, 1, 1.2], [0.16, 700, 1, 1], [0.2, 860, 0.8, 1.2], [0.34, 520, 0.7, 0.8], [0.38, 640, 0.6, 1], [0.6, 260, 0.25, 0.4], [0.7, 200, 0, 0.1]], rasp: 0.7, wob: 45 },
  { path: [[0, 350, 0, 0.2], [0.02, 420, 0.9, 0.9], [0.1, 400, 0.8, 0.5], [0.2, 640, 1, 1.2], [0.24, 900, 1, 1.2], [0.4, 780, 0.7, 1], [0.46, 420, 0, 0.3]], rasp: 0.55, wob: 20 },
  { path: [[0, 620, 0, 0.6], [0.012, 800, 1, 1.2], [0.06, 560, 0.4, 0.5], [0.09, 780, 1, 1.2], [0.15, 540, 0.4, 0.5], [0.18, 740, 0.9, 1.1], [0.25, 500, 0.3, 0.5], [0.28, 660, 0.7, 1], [0.46, 280, 0, 0.3]], rasp: 0.5 }
];
let lastCry = -1; const cry = () => { let i; do i = Math.floor(Math.random() * CRIES.length); while (i === lastCry); return lastCry = i; };

// ---- effects ----
export const fx = {};
const make = (name, fn) => { fx[name] = (...a) => { if (!C || !sfx || C.state === 'suspended') return; fn(C.currentTime + 0.002, ...a); }; };
// The gun: a crack, a chesty boom, and the hills answering.
make('shot', (t, gold) => {
  const dry = C.createGain(), send = C.createGain(), k = rnd(0.94, 1.06); dry.connect(fxBus); send.gain.value = 0.75; dry.connect(send); send.connect(valley);
  hiss(dry, 'highpass', 2600 * k, 1500, 0.6, t, 0.035, 1.1, 0.0008); hiss(dry, 'lowpass', 5200 * k, 260, 0.7, t, 0.17, 1.5, 0.001); hiss(dry, 'lowpass', 900, 90, 0.9, t + 0.006, 0.36, 1.25, 0.004); tone(dry, 'sine', 165 * k, 42, t, 0.24, 1.25, 0.0015); tone(dry, 'triangle', 330 * k, 70, t, 0.07, 0.6, 0.001);
  tone(dry, 'sine', 900, 240, t + 0.012, 0.06, 0.32, 0.002);   // it is still a cork
  if (gold) for (const [f, v] of [[1568, 0.12], [2349, 0.08], [3136, 0.05]]) tone(dry, 'sine', f, f * 0.998, t + 0.02, 0.5, v, 0.002);
});
make('empty', t => { const s = spot(0); hiss(s, 'bandpass', 3100, 2500, 5, t, 0.018, 0.9, 0.0007); tone(s, 'square', 420, 300, t, 0.018, 0.16, 0.001); hiss(s, 'bandpass', 1300, 900, 4, t + 0.055, 0.025, 0.45, 0.001); });
// Corks go in one after another, then a heavy pull back and slam home.
make('reload', (t, n = 8) => { const s = spot(0.1); const many = Math.max(1, Math.min(5, n)); for (let i = 0; i < many; i++) { const q = t + 0.02 + i * (0.5 / many) + rnd(-0.012, 0.012); hiss(s, 'bandpass', rnd(1500, 2100), 1100, 4, q, 0.03, 0.55, 0.001); tone(s, 'triangle', rnd(250, 300), 170, q + 0.012, 0.045, 0.4, 0.001); } });
make('rack', t => { const s = spot(0.1); hiss(s, 'bandpass', 1900, 2900, 3, t, 0.07, 0.8, 0.012); hiss(s, 'bandpass', 2600, 1900, 6, t + 0.075, 0.03, 1.1, 0.001); tone(s, 'square', 230, 170, t + 0.075, 0.03, 0.16, 0.001); hiss(s, 'bandpass', 2700, 1500, 3, t + 0.17, 0.06, 0.8, 0.008); hiss(s, 'bandpass', 1500, 800, 3, t + 0.235, 0.05, 1.5, 0.001); tone(s, 'triangle', 200, 95, t + 0.235, 0.08, 0.8, 0.001); });
make('hit', (t, pan, far, kind, last = true, air = false) => {
  const s = spot(pan, far), c = CRIES[cry()], v = (VOICE[kind] || 1) * rnd(0.93, 1.08), d = 0.045 + far * 0.05;
  hiss(s, 'lowpass', 2200, 300, 2, t + d * 0.6, 0.09, 1.1, 0.001); hiss(s, 'bandpass', 420, 1300, 4, t + d + 0.03, 0.08, 0.45, 0.015); tone(s, 'sine', 230, 75, t + d * 0.6, 0.1, 0.8, 0.002);
  squawk(s, t + d, c.path, kind === 'nosy' ? 0.95 : 0.7, { v, rasp: c.rasp, wob: c.wob || 0 }); if (!last) return;
  if (air) { tone(s, 'sine', 1500 * v, 420, t + d + 0.42, 0.5, 0.17, 0.06); }   // the long way down
  hiss(s, 'lowpass', 900, 160, 1.5, t + (air ? 1.0 : 0.3), 0.1, 0.65, 0.002); tone(s, 'sine', 130, 60, t + (air ? 1.0 : 0.3), 0.09, 0.45, 0.002);
  const up = t + (air ? 1.14 : 0.82); tone(s, 'sine', 180, 560, up, 0.11, 0.2, 0.015); cluck(s, up + 0.18, 0.4, v * 0.85); cluck(s, up + 0.3, 0.42, v * 0.8, 0.8); squawk(s, up + 0.44, [[0, 260, 0, 0.2], [0.04, 300, 1, 0.6], [0.2, 250, 0.7, 0.4], [0.28, 190, 0, 0.1]], 0.4, { v: v * 0.85, rasp: 0.8 });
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
make('giggle', (t, pan, far) => { const s = spot(pan, far); for (let i = 0; i < 5; i++) cluck(s, t + i * 0.082, 0.42, 1.5 - i * 0.05, 1.3); });
// A face right against the lens: a spring, then a very large "bok".
make('nosy', t => { const s = spot(0); for (let i = 0; i < 6; i++) tone(s, 'sine', 170 + i * 45, 330 + i * 45, t + i * 0.045, 0.06, 0.45 - i * 0.05, 0.006); hiss(s, 'lowpass', 300, 1500, 1, t, 0.22, 0.6, 0.08); squawk(s, t + 0.3, [[0, 300, 0, 0.2], [0.03, 420, 1, 1], [0.13, 380, 0.8, 0.7], [0.18, 560, 1, 1.2], [0.5, 640, 0.9, 1.1], [0.72, 340, 0.4, 0.5], [0.8, 260, 0, 0.1]], 1, { v: 0.72, rasp: 0.6 }); });
make('knock', (t, id, pan, far = 0) => { const s = spot(pan, far * 0.7); if (id === 'bell') { for (const [f, v] of [[784, 0.6], [1570, 0.3], [2110, 0.24], [3180, 0.1]]) tone(s, 'sine', f, f * 0.998, t, 1.5, v, 0.002); return; } if (id === 'tap') { fx.strike('metal', pan, far); hiss(s, 'highpass', 1800, 2600, 0.8, t + 0.12, 1.4, 0.36, 0.1); return; } if (id === 'pipe') return fx.strike('metal', pan, far); if (id === 'crow') { fx.strike('straw', pan, far); for (let i = 0; i < 5; i++) hiss(s, 'bandpass', 900 + i * 120, 700, 14, t + 0.12 + i * 0.07, 0.03, 0.5, 0.004); return; } fx.strike('wood', pan, far); if (id === 'sail') { hiss(s, 'bandpass', 700, 2600, 3, t + 0.08, 0.2, 0.5, 0.03); for (let i = 0; i < 3; i++) tone(s, 'sawtooth', 190 + i * 14, 240 + i * 16, t + 0.3 + i * 0.24, 0.16, 0.05, 0.05); } });
make('bang', (t, pan) => { const s = spot(pan, 0.25); for (const [d, v] of [[0.08, 1.3], [0.33, 1], [0.47, 0.6]]) { hiss(s, 'lowpass', 1700, 90, 1, t + d, 0.28, v, 0.002); tone(s, 'sine', 140, 42, t + d, 0.22, v, 0.002); } });
make('slip', (t, pan) => { const s = spot(pan); tone(s, 'sine', 1000, 280, t, 0.3, 0.26, 0.02); squawk(s, t + 0.05, CRIES[3].path, 0.5, { v: 1.1 }); hiss(s, 'lowpass', 900, 200, 2, t + 0.32, 0.2, 1); for (let i = 0; i < 4; i++) tone(s, 'sine', rnd(300, 500), rnd(600, 900), t + 0.38 + i * 0.05, 0.04, 0.16, 0.004); });
make('dog', (t, pan) => { const s = spot(pan); squawk(s, t + 0.04, [[0, 420, 0, 0.4], [0.02, 620, 1, 1], [0.1, 760, 0.8, 0.8], [0.15, 500, 0, 0.3]], 0.7, { rasp: 0.2, breath: 0.1 }); for (const [d, a, b, l] of [[0.26, 760, 980, 0.13], [0.48, 940, 430, 0.5]]) { tone(s, 'triangle', a, b, t + d, l, 0.4, 0.02); tone(s, 'sine', a * 2, b * 2, t + d, l, 0.1, 0.02); } });
make('gold', t => { const s = spot(); [1047, 1319, 1568, 2093].forEach((f, i) => tone(s, 'triangle', f, f, t + 0.12 + i * 0.055, 0.3, 0.26)); });
make('secret', t => { const s = spot(); [523, 659, 784, 988, 1175, 1568].forEach((f, i) => { tone(s, 'triangle', f, f, t + 0.35 + i * 0.08, 0.42, 0.28); tone(s, 'sine', f * 2, f * 2, t + 0.35 + i * 0.08, 0.3, 0.1); }); });
// The barn bell, then the whole henhouse in a panic.
make('rush', t => { for (let i = 0; i < 6; i++) for (const [f, v] of [[784, 0.42], [1570, 0.2], [2110, 0.15]]) tone(spot(0.05, 0.2), 'sine', f, f, t + i * 0.25, 0.5, v, 0.002); for (let i = 0; i < 12; i++) { const s = spot(rnd(-0.7, 0.7), rnd(0.1, 0.6)), v = rnd(0.85, 1.35); i % 3 ? cluck(s, t + 0.35 + i * 0.11, 0.6, v, 1.3) : bagawk(s, t + 0.35 + i * 0.11, 0.6, v); } });
// A clock that hurries: two ticks a second for the last five.
make('tick', (t, late, last) => { const s = spot(); for (let i = 0; i < (late ? 2 : 1); i++) { const q = t + i * 0.5, f = i ? 1500 : 2000; hiss(s, 'bandpass', f, f * 0.8, 9, q, 0.03, late ? 1.5 : 0.9, 0.0008); tone(s, 'sine', f * 0.55, f * 0.5, q, 0.035, late ? 0.3 : 0.18, 0.001); } if (last) tone(s, 'triangle', 660, 660, t, 0.25, 0.2); });
make('count', (t, go) => { const s = spot(); if (!go) { hiss(s, 'bandpass', 1000, 800, 7, t, 0.04, 1.4, 0.001); tone(s, 'sine', 620, 560, t, 0.07, 0.5, 0.001); return; } crow(spot(-0.25, 0.25), t, 0.85); });
// Cock-a-doodle-doo.
function crow(to, t, peak, v = 1) { squawk(to, t, [[0, 420, 0, 0.3], [0.03, 560, 0.8, 0.9], [0.13, 540, 0.7, 0.6], [0.17, 420, 0.05, 0.3], [0.2, 640, 0.9, 1], [0.32, 680, 0.8, 0.8], [0.36, 500, 0.08, 0.3], [0.4, 760, 1, 1], [0.55, 900, 1, 1.2], [0.95, 860, 0.9, 1.1], [1.25, 600, 0.45, 0.7], [1.42, 400, 0, 0.2]], peak, { v, rasp: 0.35, wob: 9, breath: 0.12 }); }
// Time: one toll of the bell and a tired cockerel, with the band coming in behind.
make('end', t => { for (const [f, v] of [[392, 0.6], [784, 0.4], [1055, 0.25], [1570, 0.15]]) tone(spot(0, 0.15), 'sine', f, f * 0.998, t, 2.2, v, 0.002); squawk(spot(0.3, 0.3), t + 0.55, [[0, 420, 0, 0.3], [0.05, 520, 0.8, 0.8], [0.2, 480, 0.6, 0.6], [0.26, 620, 0.9, 1], [0.6, 560, 0.7, 0.9], [1.2, 260, 0, 0.2]], 0.7, { rasp: 0.7, wob: 14 }); });
make('tap', t => { const s = spot(); hiss(s, 'bandpass', 1100, 700, 3, t, 0.035, 0.6, 0.001); tone(s, 'sine', 420, 300, t, 0.05, 0.25); });
make('star', (t, i) => { const s = spot(), f = [784, 988, 1175][i]; tone(s, 'triangle', f, f, t, 0.5, 0.45); tone(s, 'sine', f * 2, f * 2, t, 0.4, 0.16); hiss(s, 'highpass', 5000, 7000, 1, t, 0.12, 0.12); });

// ---- the countryside ----  Wind and birdsong by day, crickets and an owl once the light has gone.
let land = null, dusk = 0, landTimer = 0, nextBird = 0, nextCricket = 0;
function breeze() {
  const g = C.createGain(), a = C.createBufferSource(), f = C.createBiquadFilter(), slow = C.createOscillator(), depth = C.createGain(), leaves = C.createBufferSource(), lf = C.createBiquadFilter(), lg = C.createGain(), lfo = C.createOscillator(), ld = C.createGain();
  a.buffer = leaves.buffer = noiseBuf; a.loop = leaves.loop = true; a.playbackRate.value = 0.37; f.type = 'lowpass'; f.frequency.value = 420; slow.frequency.value = 0.11; depth.gain.value = 190; slow.connect(depth); depth.connect(f.frequency); a.connect(f); f.connect(g);
  lf.type = 'bandpass'; lf.frequency.value = 3800; lf.Q.value = 0.5; lg.gain.value = 0.035; lfo.frequency.value = 0.17; ld.gain.value = 0.025; lfo.connect(ld); ld.connect(lg.gain); leaves.connect(lf); lf.connect(lg); lg.connect(g);
  g.gain.setValueAtTime(0.0001, C.currentTime); g.gain.linearRampToValueAtTime(0.13, C.currentTime + 1.2); g.connect(landBus); for (const q of [a, slow, leaves, lfo]) q.start(); return { stop() { g.gain.setTargetAtTime(0, C.currentTime, 0.2); for (const q of [a, slow, leaves, lfo]) q.stop(C.currentTime + 1.2); } };
}
const pipe = (s, t, f0, f1, len, v) => tone(s, 'sine', f0, f1, t, len, v, 0.012);
const BIRDS = [
  (s, t) => { for (let i = 0, q = t; i < 5; i++) { const f = rnd(1900, 3000), l = rnd(0.07, 0.17); pipe(s, q, f, f * rnd(0.8, 1.25), l, 0.13); q += l + rnd(0.03, 0.1); } for (let i = 0; i < 4; i++) pipe(s, t + 0.95 + i * 0.05, rnd(4000, 5500), rnd(4000, 5500), 0.03, 0.05); },   // blackbird
  (s, t) => { for (let i = 0; i < 4; i++) { pipe(s, t + i * 0.36, 4600, 4500, 0.09, 0.08); pipe(s, t + i * 0.36 + 0.16, 3500, 3450, 0.11, 0.08); } },   // great tit
  (s, t) => { for (let i = 0; i < 14; i++) pipe(s, t + i * 0.055, 5200 - i * 130, 4300 - i * 110, 0.035, 0.06); pipe(s, t + 0.8, 3000, 4200, 0.12, 0.08); },   // chaffinch
  (s, t) => { for (let i = 0; i < 2; i++) { pipe(s, t + i * 1.25, 700, 690, 0.2, 0.17); pipe(s, t + i * 1.25 + 0.36, 556, 545, 0.3, 0.17); } },   // cuckoo
  (s, t) => squawk(s, t, [[0, 230, 0, 0.3], [0.06, 330, 0.9, 0.8], [0.5, 310, 0.8, 0.9], [0.8, 240, 0, 0.3]], 0.2, { rasp: 0.9, wob: 26, v: 1.1 }),   // sheep
  (s, t) => squawk(s, t, [[0, 95, 0, 0.1], [0.25, 140, 0.9, 0.3], [0.9, 155, 1, 0.5], [1.5, 105, 0, 0.1]], 0.32, { rasp: 0.1, breath: 0.05 }),   // cow
  (s, t) => { for (const d of [0, 0.28, 0.56]) squawk(s, t + d, [[0, 480, 0, 0.3], [0.03, 560, 1, 0.8], [0.17, 470, 0, 0.4]], 0.2, { rasp: 1, v: 1.05, breath: 0.6 }); }   // crow
];
const owl = (s, t) => { pipe(s, t, 390, 372, 0.5, 0.26); pipe(s, t + 1.15, 400, 392, 0.12, 0.18); for (let i = 0; i < 6; i++) pipe(s, t + 1.38 + i * 0.09, 402, 385, 0.085, 0.22); };
function rustle() {
  if (!land || C.state !== 'running') return; const t = C.currentTime + 0.05;
  if (t > nextBird) { const s = spot(rnd(-0.8, 0.8), rnd(0.35, 0.75), landBus); if (dusk < 0.62) { BIRDS[Math.random() < 0.72 ? Math.floor(rnd(0, 3)) : Math.floor(rnd(3, 7))](s, t); nextBird = t + rnd(1.3, 3.6) * (1 + dusk); } else { owl(s, t); nextBird = t + rnd(6, 11); } }
  if (dusk > 0.5 && t > nextCricket) { const s = spot(rnd(-0.8, 0.8), 0.3, landBus), f = rnd(4200, 4700); for (let i = 0; i < 4; i++) tone(s, 'sine', f, f, t + i * 0.042, 0.022, 0.05 * Math.min(1, (dusk - 0.5) * 3), 0.006); nextCricket = t + rnd(0.35, 0.8); }
}
export function country(on, k = dusk) { dusk = k; if (!C || !!land === on) return; if (on) { land = breeze(); nextBird = C.currentTime + 1.6; nextCricket = 0; landTimer = setInterval(rustle, 160); } else { land.stop(); land = null; clearInterval(landTimer); } }

// ---- the band ----  Two eight-bar tunes in B flat, written as [step in the scale, length in eighths]. null is a rest.
const SCALE = [0, 2, 4, 5, 7, 9, 11], hz = (d, oct = 0) => 233.08 * 2 ** ((SCALE[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7)) / 12 + oct);
const TUNE_A = [[0, 1], [null, 1], [2, 1], [4, 1], [3, 1], [2, 1], [1, 2], [2, 1], [null, 1], [4, 1], [6, 1], [5, 3], [null, 1], [7, 1], [6, 1], [5, 1], [3, 1], [4, 1], [null, 1], [2, 2], [1, 1], [2, 1], [3, 1], [1, 1], [0, 1], [-3, 1], [0, 2]];
const TUNE_B = [[5, 2], [3, 1], [5, 1], [7, 2], [5, 2], [4, 1], [5, 1], [4, 1], [2, 1], [0, 4], [1, 2], [-1, 1], [1, 1], [3, 2], [5, 2], [4, 1], [3, 1], [2, 1], [1, 1], [4, 2], [null, 2]];
const CHORDS_A = [0, 0, 1, 4, 3, 0, 4, 0], CHORDS_B = [3, 3, 0, 0, 1, 1, 4, 4], FORM = ['A', 'A', 'B', 'A'];
const flat = tune => { const o = []; for (const [d, l] of tune) { o.push({ d, l }); for (let i = 1; i < l; i++) o.push(null); } return o; }, A = flat(TUNE_A), B = flat(TUNE_B);
function brass(f, t, len, peak, bright, type = 'sawtooth') { const g = env(t, peak, 0.022, len), lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.4; lp.frequency.setValueAtTime(f * 1.5, t); lp.frequency.linearRampToValueAtTime(f * bright, t + 0.05); lp.frequency.exponentialRampToValueAtTime(f * 1.8, t + len); for (const cents of [-6, 5]) { const o = C.createOscillator(); o.type = type; o.frequency.value = f; o.detune.setValueAtTime(cents - 40, t); o.detune.linearRampToValueAtTime(cents, t + 0.04); o.connect(lp); o.start(t); o.stop(t + len + 0.06); } lp.connect(g); g.connect(bandBus); const s = C.createGain(); s.gain.value = 0.3; g.connect(s); s.connect(room); }
function whistle(f, t, len, peak) { const o = C.createOscillator(), v = C.createOscillator(), k = C.createGain(), g = env(t, peak, 0.03, len); o.frequency.value = f; v.frequency.value = 5.6; k.gain.value = f * 0.012; v.connect(k); k.connect(o.frequency); o.connect(g); g.connect(bandBus); const s = C.createGain(); s.gain.value = 0.5; g.connect(s); s.connect(room); for (const q of [o, v]) { q.start(t); q.stop(t + len + 0.06); } }
let beat = 0, due = 0, mood = 'off', timer = 0;
// moods: home (whistled, sparse) and show (faster, everyone). During a round the band rests and the countryside is heard instead.
function note(i, t, step) {
  const part = FORM[Math.floor(i / 64) % 4], e = i % 64, bar = Math.floor(e / 8), q = e % 8, n = (part === 'A' ? A : B)[e % (part === 'A' ? A.length : B.length)], root = (part === 'A' ? CHORDS_A : CHORDS_B)[bar], full = mood !== 'home', hot = mood === 'show';
  if (n && n.d !== null) { const len = Math.min(n.l * step * 0.82, 0.8); if (!full || part === 'B' && !hot) whistle(hz(n.d, 2), t, len, 0.24); else { brass(hz(n.d, 1), t, len, 0.2, 5); if (hot) brass(hz(n.d + 2, 1), t, len, 0.11, 4.5); } }
  if (q % 4 === 0) brass(hz(q ? root + 4 - (root > 2 ? 7 : 0) : root - (root > 3 ? 7 : 0), -1), t, step * 1.3, full ? 0.4 : 0.2, 3.2, 'triangle');
  if (q % 4 === 2) for (const d of [0, 2, 4]) brass(hz(root + d, 0), t, step * 0.5, full ? 0.075 : 0.035, 4);
  if (!full) return; const hit = (type, f, len, v) => { const s = C.createBufferSource(), b = C.createBiquadFilter(), g = env(t, v, 0.001, len); s.buffer = noiseBuf; b.type = type; b.frequency.value = f; s.connect(b); b.connect(g); g.connect(bandBus); s.start(t, Math.random() * 0.8); s.stop(t + len + 0.03); };
  if (q % 4 === 2) hit('bandpass', 1900, 0.09, 0.34); if (hot && q % 2) hit('bandpass', 2300, 0.05, 0.14); if (q % 2 === 0) hit('highpass', 7000, 0.03, 0.07); if (q === 7 && bar % 2) hit('bandpass', 1900, 0.06, 0.2); if (e === 0) hit('highpass', 4200, 0.7, 0.2);
}
const pace = () => 30 / ({ home: 96, show: 136 }[mood] || 112);
function ahead() { if (!C || mood === 'off' || C.state !== 'running') return; if (due < C.currentTime) due = C.currentTime + 0.06; while (due < C.currentTime + 0.3) { const step = pace(); if (music) note(beat, due, step); due += step; beat++; } }
export function band(m) { if (m === mood) return; const fresh = mood === 'off' || mood === 'home' || m === 'home'; mood = m; if (fresh) beat = 0; clearInterval(timer); if (m !== 'off') { timer = setInterval(ahead, 90); ahead(); } }
// For checking levels without a loudspeaker: plays one thing, or a list of [seconds, name, ...details], into an offline context.
export function rehearse(ctx, what) {
  wire(ctx); const at = (t, [name, ...a]) => { const real = C; C = new Proxy(ctx, { get: (o, k) => { if (k === 'currentTime') return t; if (k === 'state') return 'running'; const v = o[k]; return typeof v === 'function' ? v.bind(o) : v; }, set: (o, k, v) => { o[k] = v; return true; } });
    if (name === 'land') { dusk = a[0]; breeze(); const end = ctx.length / ctx.sampleRate - 2; for (let q = t + 1; q < end; q += dusk < 0.62 ? 2 : 5) (dusk < 0.62 ? BIRDS[a[1] !== undefined ? a[1] : Math.floor(q / 2) % BIRDS.length] : owl)(spot(rnd(-0.7, 0.7), 0.5, landBus), q); } else if (name === 'band') { mood = a[0]; for (let i = 0, q = t; q < t + a[1]; i++, q += pace()) note(i, q, pace()); mood = 'off'; } else fx[name](...a); C = real; };
  if (Array.isArray(what[0])) for (const [t, ...e] of what) at(t, e); else at(0.02, what);
}
