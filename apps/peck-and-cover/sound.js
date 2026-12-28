// All sound is made on the spot: the popgun, the clay, the hens and a small, cheeky brass band.
let C = null, out, fxBus, bandBus, room, noiseBuf, sfx = true, music = true; const LOUD = 2.1;
const rnd = (a, b) => a + Math.random() * (b - a);
export function wake() { if (!C) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; wire(new A()); } if (C.state !== 'running') C.resume?.().catch(() => {}); }
export function rest() { C?.suspend?.().catch(() => {}); }
function wire(ctx) {
  C = ctx; const squash = C.createDynamicsCompressor(); squash.threshold.value = -14; squash.ratio.value = 5; squash.release.value = 0.16; squash.connect(C.destination);
  out = C.createGain(); out.gain.value = 0.85; out.connect(squash); fxBus = C.createGain(); bandBus = C.createGain(); fxBus.gain.value = sfx ? LOUD : 0; bandBus.gain.value = music ? 0.34 : 0; fxBus.connect(out); bandBus.connect(out);
  noiseBuf = C.createBuffer(1, C.sampleRate, C.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const ir = C.createBuffer(2, C.sampleRate * 0.9, C.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 4; } room = C.createConvolver(); room.buffer = ir; const wet = C.createGain(); wet.gain.value = 0.22; room.connect(wet); wet.connect(out);
}
export function set(what, on) { if (what === 'sfx') { sfx = on; if (C) fxBus.gain.setTargetAtTime(on ? LOUD : 0, C.currentTime, 0.02); } else { music = on; if (C) bandBus.gain.setTargetAtTime(on ? 0.34 : 0, C.currentTime, 0.05); } }

// ---- building blocks ----
const env = (t, peak, a, d) => { const g = C.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); return g; };
const spot = pan => { const p = C.createStereoPanner ? C.createStereoPanner() : C.createGain(); if (p.pan) p.pan.value = Math.max(-0.85, Math.min(0.85, pan || 0)); p.connect(fxBus); const s = C.createGain(); s.gain.value = 0.35; p.connect(s); s.connect(room); return p; };
function tone(to, type, f0, f1, t, len, peak, a = 0.004) { const o = C.createOscillator(), g = env(t, peak, a, len); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len); o.connect(g); g.connect(to); o.start(t); o.stop(t + a + len + 0.03); }
function hiss(to, type, f0, f1, q, t, len, peak, a = 0.003) { const n = C.createBufferSource(), f = C.createBiquadFilter(), g = env(t, peak, a, len); n.buffer = noiseBuf; n.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + len); n.connect(f); f.connect(g); g.connect(to); n.start(t, Math.random() * 0.8); n.stop(t + a + len + 0.03); }
// One syllable of hen: a buzz through a throat that opens and shuts.
function cluck(to, t, f0, f1, len, peak, open = 1) { const o = C.createOscillator(), g = env(t, peak, 0.012, len); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + len * 0.45); o.frequency.linearRampToValueAtTime(f0 * 0.8, t + len); for (const [f, q, v] of [[820 * open, 5, 1], [1750 * open, 7, 0.55], [2900, 8, 0.2]]) { const b = C.createBiquadFilter(), k = C.createGain(); b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f * 0.7, t); b.frequency.linearRampToValueAtTime(f * 1.15, t + len * 0.4); b.frequency.linearRampToValueAtTime(f * 0.75, t + len); k.gain.value = v * 5; o.connect(b); b.connect(k); k.connect(g); } g.connect(to); o.start(t); o.stop(t + len + 0.05); }
const VOICE = { strutter: 1, flapper: 1.18, peeker: 1.32, flyer: 1.6, nosy: 0.66, hidden: 1.4, balloon: 0.9, ghost: 1 };

export const fx = {};
const make = (name, fn) => { fx[name] = (...a) => { if (!C || !sfx || C.state === 'suspended') return; fn(C.currentTime + 0.002, ...a); }; };
make('pop', (t, gold) => { const s = spot(0); tone(s, 'sine', gold ? 760 : 620, 150, t, 0.085, 0.55, 0.002); hiss(s, 'bandpass', 2300, 700, 1.2, t, 0.045, 0.5, 0.001); hiss(s, 'lowpass', 420, 120, 0.8, t, 0.12, 0.4); if (gold) tone(s, 'triangle', 1568, 1560, t + 0.02, 0.22, 0.1); });
make('empty', t => { const s = spot(0.3); hiss(s, 'bandpass', 1800, 1500, 6, t, 0.03, 0.35, 0.001); tone(s, 'square', 190, 150, t, 0.03, 0.08); });
make('reload', t => { const s = spot(0.35); for (let i = 0; i < 7; i++) { const q = t + 0.05 + i * 0.1 + rnd(-0.015, 0.015); hiss(s, 'bandpass', rnd(900, 1500), 700, 5, q, 0.035, 0.32, 0.001); tone(s, 'sine', rnd(380, 520), 260, q, 0.04, 0.14, 0.001); } });
make('loaded', t => { const s = spot(0.35); hiss(s, 'bandpass', 1300, 900, 4, t, 0.05, 0.4, 0.001); tone(s, 'triangle', 330, 440, t + 0.03, 0.09, 0.16); });
make('squash', (t, pan, kind, last = true) => { const s = spot(pan), v = VOICE[kind] || 1; hiss(s, 'lowpass', 1500, 260, 3, t, 0.12, 0.6, 0.002); hiss(s, 'bandpass', 500, 1500, 4, t + 0.05, 0.1, 0.3, 0.02); tone(s, 'sine', 210, 80, t, 0.13, 0.45, 0.002); cluck(s, t + 0.06, 420 * v, 780 * v, 0.17, 0.3, 1.1); if (last) { cluck(s, t + 0.72, 250 * v, 330 * v, 0.09, 0.14, 0.8); cluck(s, t + 0.85, 260 * v, 300 * v, 0.1, 0.13, 0.8); cluck(s, t + 1.0, 240 * v, 210 * v, 0.2, 0.13, 0.7); tone(s, 'sine', 170, 520, t + 0.42, 0.14, 0.16, 0.02); } });
make('bok', (t, pan, kind) => { const s = spot(pan), v = (VOICE[kind] || 1) * rnd(0.93, 1.07); cluck(s, t, 300 * v, 390 * v, 0.07, 0.085, 0.9); if (Math.random() < 0.5) { cluck(s, t + 0.13, 300 * v, 370 * v, 0.06, 0.07, 0.9); cluck(s, t + 0.27, 330 * v, 560 * v, 0.2, 0.085, 1.1); } });
make('giggle', (t, pan) => { const s = spot(pan); for (let i = 0; i < 4; i++) cluck(s, t + i * 0.085, 480 - i * 18, 590 - i * 22, 0.055, 0.1, 1.2); });
make('miss', t => { const s = spot(0); hiss(s, 'bandpass', 900, 400, 1, t + 0.1, 0.05, 0.14); });
make('knock', (t, id, pan) => { const s = spot(pan); if (id === 'bell') { for (const [f, v] of [[784, 0.3], [1570, 0.15], [2110, 0.12], [3180, 0.05]]) tone(s, 'sine', f, f * 0.998, t, 1.3, v, 0.002); return; } if (id === 'tap') { tone(s, 'square', 900, 860, t, 0.18, 0.12, 0.001); hiss(s, 'highpass', 1800, 2600, 0.8, t + 0.08, 1.4, 0.18, 0.1); return; } if (id === 'pipe') { tone(s, 'triangle', 480, 300, t, 0.1, 0.3); return; } hiss(s, 'bandpass', 760, 420, 3, t, 0.06, 0.55, 0.001); tone(s, 'triangle', 240, 150, t, 0.09, 0.35, 0.001); if (id === 'sail') hiss(s, 'bandpass', 500, 1900, 5, t + 0.05, 0.25, 0.15, 0.04); });
make('bang', (t, pan) => { const s = spot(pan); for (const [d, v] of [[0.05, 0.9], [0.3, 0.6], [0.44, 0.35]]) { hiss(s, 'lowpass', 1400, 90, 1, t + d, 0.28, v, 0.002); tone(s, 'sine', 130, 42, t + d, 0.22, v * 0.7, 0.002); } });
make('slip', (t, pan) => { const s = spot(pan); tone(s, 'sine', 900, 260, t, 0.3, 0.14, 0.02); hiss(s, 'lowpass', 900, 200, 2, t + 0.32, 0.2, 0.45); });
make('dog', (t, pan) => { const s = spot(pan); for (const [d, a, b, l] of [[0, 620, 980, 0.16], [0.24, 900, 480, 0.4]]) { tone(s, 'triangle', a, b, t + d, l, 0.2, 0.02); tone(s, 'sine', a * 2, b * 2, t + d, l, 0.05, 0.02); } });
make('gold', t => { const s = spot(0); [1047, 1319, 1568, 2093].forEach((f, i) => tone(s, 'triangle', f, f, t + i * 0.055, 0.3, 0.14)); });
make('secret', t => { const s = spot(0); [523, 659, 784, 988, 1175, 1568].forEach((f, i) => { tone(s, 'triangle', f, f, t + 0.25 + i * 0.08, 0.42, 0.15); tone(s, 'sine', f * 2, f * 2, t + 0.25 + i * 0.08, 0.3, 0.05); }); });
make('rush', t => { const s = spot(0); for (let i = 0; i < 5; i++) for (const [f, v] of [[784, 0.2], [1570, 0.1], [2110, 0.07]]) tone(s, 'sine', f, f, t + i * 0.26, 0.5, v, 0.002); for (let i = 0; i < 9; i++) cluck(spot(rnd(-0.6, 0.6)), t + 0.3 + i * 0.13, rnd(300, 480), rnd(500, 800), 0.13, 0.12, 1.1); });
make('tick', (t, last) => tone(spot(0), 'square', last ? 1320 : 990, last ? 1320 : 990, t, last ? 0.2 : 0.05, 0.07, 0.002));
make('count', (t, go) => tone(spot(0), 'triangle', go ? 880 : 587, go ? 880 : 587, t, go ? 0.4 : 0.14, 0.24));
make('tap', t => { const s = spot(0); hiss(s, 'bandpass', 1100, 700, 3, t, 0.035, 0.28, 0.001); tone(s, 'sine', 420, 300, t, 0.05, 0.12); });
make('star', (t, i) => { const s = spot(0), f = [784, 988, 1175][i]; tone(s, 'triangle', f, f, t, 0.5, 0.22); tone(s, 'sine', f * 2, f * 2, t, 0.4, 0.08); hiss(s, 'highpass', 5000, 7000, 1, t, 0.12, 0.06); });
make('whoosh', t => hiss(spot(0), 'bandpass', 300, 1300, 1.5, t, 0.35, 0.18, 0.12));

// ---- the band ----  Two eight-bar tunes in B flat, written as [step in the scale, length in eighths]. null is a rest.
const SCALE = [0, 2, 4, 5, 7, 9, 11], hz = (d, oct = 0) => 233.08 * 2 ** ((SCALE[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7)) / 12 + oct);
const TUNE_A = [[0, 1], [null, 1], [2, 1], [4, 1], [3, 1], [2, 1], [1, 2], [2, 1], [null, 1], [4, 1], [6, 1], [5, 3], [null, 1], [7, 1], [6, 1], [5, 1], [3, 1], [4, 1], [null, 1], [2, 2], [1, 1], [2, 1], [3, 1], [1, 1], [0, 1], [-3, 1], [0, 2]];
const TUNE_B = [[5, 2], [3, 1], [5, 1], [7, 2], [5, 2], [4, 1], [5, 1], [4, 1], [2, 1], [0, 4], [1, 2], [-1, 1], [1, 1], [3, 2], [5, 2], [4, 1], [3, 1], [2, 1], [1, 1], [4, 2], [null, 2]];
const CHORDS_A = [0, 0, 1, 4, 3, 0, 4, 0], CHORDS_B = [3, 3, 0, 0, 1, 1, 4, 4], FORM = ['A', 'A', 'B', 'A'];
const flat = tune => { const o = []; for (const [d, l] of tune) { o.push({ d, l }); for (let i = 1; i < l; i++) o.push(null); } return o; }, A = flat(TUNE_A), B = flat(TUNE_B);
function brass(f, t, len, peak, bright, type = 'sawtooth') { const g = env(t, peak, 0.022, len), lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.4; lp.frequency.setValueAtTime(f * 1.5, t); lp.frequency.linearRampToValueAtTime(f * bright, t + 0.05); lp.frequency.exponentialRampToValueAtTime(f * 1.8, t + len); for (const cents of [-6, 5]) { const o = C.createOscillator(); o.type = type; o.frequency.value = f; o.detune.setValueAtTime(cents - 40, t); o.detune.linearRampToValueAtTime(cents, t + 0.04); o.connect(lp); o.start(t); o.stop(t + len + 0.06); } lp.connect(g); g.connect(bandBus); const s = C.createGain(); s.gain.value = 0.3; g.connect(s); s.connect(room); }
function whistle(f, t, len, peak) { const o = C.createOscillator(), v = C.createOscillator(), k = C.createGain(), g = env(t, peak, 0.03, len); o.frequency.value = f; v.frequency.value = 5.6; k.gain.value = f * 0.012; v.connect(k); k.connect(o.frequency); o.connect(g); g.connect(bandBus); const s = C.createGain(); s.gain.value = 0.5; g.connect(s); s.connect(room); for (const q of [o, v]) { q.start(t); q.stop(t + len + 0.06); } }
let beat = 0, due = 0, mood = 'off', timer = 0;
// moods: home (whistled, sparse), play, rush (faster, everyone), show
function note(i, t, step) {
  const part = FORM[Math.floor(i / 64) % 4], e = i % 64, bar = Math.floor(e / 8), q = e % 8, n = (part === 'A' ? A : B)[e % (part === 'A' ? A.length : B.length)], root = (part === 'A' ? CHORDS_A : CHORDS_B)[bar], full = mood !== 'home', hot = mood === 'rush' || mood === 'show';
  if (n && n.d !== null) { const len = Math.min(n.l * step * 0.82, 0.8); if (!full || part === 'B' && !hot) whistle(hz(n.d, 2), t, len, 0.24); else { brass(hz(n.d, 1), t, len, 0.2, 5); if (hot) brass(hz(n.d + 2, 1), t, len, 0.11, 4.5); } }
  if (q % 4 === 0) brass(hz(q ? root + 4 - (root > 2 ? 7 : 0) : root - (root > 3 ? 7 : 0), -1), t, step * 1.3, full ? 0.4 : 0.2, 3.2, 'triangle');
  if (q % 4 === 2) for (const d of [0, 2, 4]) brass(hz(root + d, 0), t, step * 0.5, full ? 0.075 : 0.035, 4);
  if (!full) return; const hit = (type, f, len, v) => { const s = C.createBufferSource(), b = C.createBiquadFilter(), g = env(t, v, 0.001, len); s.buffer = noiseBuf; b.type = type; b.frequency.value = f; s.connect(b); b.connect(g); g.connect(bandBus); s.start(t, Math.random() * 0.8); s.stop(t + len + 0.03); };
  if (q % 4 === 2) hit('bandpass', 1900, 0.09, 0.34); if (hot && q % 2) hit('bandpass', 2300, 0.05, 0.14); if (q % 2 === 0) hit('highpass', 7000, 0.03, 0.07); if (q === 7 && bar % 2) hit('bandpass', 1900, 0.06, 0.2); if (e === 0) hit('highpass', 4200, 0.7, 0.2);
}
const pace = () => 30 / ({ home: 96, play: 112, rush: 146, show: 132 }[mood] || 112);
function ahead() { if (!C || mood === 'off' || C.state !== 'running') return; if (due < C.currentTime) due = C.currentTime + 0.06; while (due < C.currentTime + 0.3) { const step = pace(); if (music) note(beat, due, step); due += step; beat++; } }
export function band(m) { if (m === mood) return; const fresh = mood === 'off' || mood === 'home' || m === 'home'; mood = m; if (fresh) beat = 0; clearInterval(timer); if (m !== 'off') { timer = setInterval(ahead, 90); ahead(); } }
// For checking levels without a loudspeaker: plays a few bars and some effects into an offline context.
export function rehearse(ctx, what) { wire(ctx); if (what === 'band') { mood = 'play'; let t = 0.05; for (let i = 0; t < ctx.length / ctx.sampleRate - 1; i++, t += pace()) note(i, t, pace()); } else fx[what[0]](...what.slice(1)); }
