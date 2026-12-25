// Every sound is made here, so there are no audio files. A cut is four layers: blade, skin, body and juice.
import { FRUIT } from './shapes.js';
let ctx = null, sfx, music, bed, wetVerb, duck, lowpass; const on = { sfx: true, music: true };
const bank = {}, last = {}; let voices = 0;
const RATE = 32000, noise = () => Math.random() * 2 - 1;

// A resonator: rings at `hz`, wider for lower `q`.
function ring(x, hz, q) { const w = 2 * Math.PI * hz / RATE, a = Math.sin(w) / (2 * q), b1 = -2 * Math.cos(w), n = 1 + a, y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = (a * x[i] - a * x2 - b1 * y1 - (1 - a) * y2) / n; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; }
const VOICE = {   // skin: [pitch, ring, length, loud], body: [pitch, length, loud], juice: [grains, lowest, highest, loud, spread], crack: extra snaps
  zest: { len: 0.6, skin: [3100, 1.1, 0.035, 1.5], body: [150, 0.09, 0.7], juice: [34, 700, 3600, 0.9, 0.34], fizz: 0.22 },
  hollow: { len: 0.95, skin: [900, 1.6, 0.05, 1.5], body: [74, 0.26, 1.35], knock: 188, juice: [58, 260, 1900, 1.0, 0.6], crack: 3 },
  crisp: { len: 0.4, skin: [2300, 0.9, 0.05, 2.0], body: [190, 0.06, 0.7], juice: [8, 900, 2600, 0.4, 0.15], crack: 11 },
  soft: { len: 0.55, skin: [1100, 0.8, 0.06, 1.0], body: [125, 0.11, 0.85], juice: [30, 340, 1700, 1.05, 0.3] },
  fibre: { len: 0.7, skin: [1300, 0.7, 0.09, 1.7], body: [120, 0.13, 0.9], juice: [40, 420, 2200, 0.9, 0.36], crack: 9 },
  shell: { len: 0.6, skin: [1050, 2.2, 0.03, 2.1], body: [165, 0.07, 1.0], knock: 410, juice: [22, 500, 1800, 0.45, 0.34], crack: 7 },
  pop: { len: 0.36, skin: [1700, 1.2, 0.03, 1.0], body: [240, 0.05, 0.7], juice: [16, 600, 2600, 0.95, 0.18] },
  crackle: { len: 0.75, skin: [1500, 1.0, 0.045, 1.5], body: [140, 0.1, 0.75], juice: [36, 500, 3000, 0.9, 0.42], crack: 20 },
};
function cutSound(v) {
  const N = Math.floor(v.len * RATE), out = new Float32Array(N), add = (y, at, g) => { const s = Math.floor(at * RATE); for (let i = 0; i < y.length && s + i < N; i++) out[s + i] += y[i] * g; }, burst = (len, f) => Float32Array.from({ length: Math.floor(len * RATE) }, (_, i) => noise() * f(i / RATE)), r = Math.random;
  { const b = burst(v.skin[2] * 5, t => Math.min(1, t / 0.001) * Math.exp(-t / v.skin[2])); add(ring(b, v.skin[0] * (0.92 + r() * 0.16), v.skin[1]), 0.008, v.skin[3]); add(ring(b, v.skin[0] * 1.9, 0.8), 0.008, v.skin[3] * 0.4); }
  { const hz = v.body[0] * (0.95 + r() * 0.1); let ph = 0; for (let i = 0; i < N; i++) { const t = i / RATE - 0.01; if (t < 0) continue; ph += 2 * Math.PI * hz * (1 + 1.1 * Math.exp(-t / 0.014)) / RATE; out[i] += Math.sin(ph) * v.body[2] * 0.75 * Math.min(1, t / 0.002) * Math.exp(-t / v.body[1]); if (v.knock) out[i] += Math.sin(2 * Math.PI * v.knock * t) * 0.5 * Math.exp(-t / 0.07); } }
  // Juice: many tiny bubbles, each a chirp that rises as it closes, over a wet hiss.
  const [n, lo, hi, loud, spread] = v.juice;
  for (let k = 0; k < n; k++) { const at = 0.035 + spread * r() ** 1.9, len = 0.008 + r() * 0.035, f0 = lo * (hi / lo) ** r(), M = Math.floor(len * RATE), y = new Float32Array(M), up = 1 + r() * 1.3; let ph = 0; for (let i = 0; i < M; i++) { const u = i / M; ph += 2 * Math.PI * f0 * (1 + (up - 1) * u * u) / RATE; y[i] = (Math.sin(ph) + noise() * 0.35) * Math.sin(Math.PI * u) ** 1.5; } add(y, at, loud * 0.3 * (0.3 + r()) * Math.exp(-(at - 0.035) / (spread * 0.8))); }
  add(ring(burst(spread * 1.2, t => Math.min(1, t / 0.02) * Math.exp(-t / (spread * 0.33)) * (0.55 + 0.45 * Math.sin(t * 190 + Math.sin(t * 47) * 5))), (lo + hi) * 0.42, 0.7), 0.03, loud * 0.85);
  if (v.fizz) add(ring(burst(0.4, t => Math.exp(-t / 0.11) * (r() < 0.12 ? 2 : 0.25)), 6800, 1.2), 0.03, v.fizz * 2);
  for (let k = 0; k < (v.crack || 0); k++) add(ring(burst(0.02, t => Math.exp(-t / 0.003)), 1200 + r() * 3200, 2.5), 0.012 + r() * r() * (v.crack > 15 ? 0.32 : 0.09), 1.1 * (0.3 + r() * 0.7));
  let peak = 0; for (const y of out) peak = Math.max(peak, Math.abs(y)); for (let i = 0; i < N; i++) out[i] = Math.tanh(out[i] / peak * 1.5) * 0.82 * Math.min(1, (N - i) / 600);
  return out;
}
const buffer = d => { const b = ctx.createBuffer(1, d.length, RATE); b.copyToChannel(d, 0); return b; };
const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
const filter = (type, hz, q, to) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = q; if (to) f.connect(to); return f; };
let hiss;

export function setOn(k, v) { on[k] = v; if (!ctx) return; const g = k === 'music' ? music : sfx; g.gain.setTargetAtTime(v ? (k === 'music' ? 0.5 : 0.95) : 0, ctx.currentTime, 0.04); if (k === 'sfx') bed.gain.setTargetAtTime(v ? 1 : 0, ctx.currentTime, 0.1); }
export function unlock() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
      const squash = ctx.createDynamicsCompressor(); squash.threshold.value = -14; squash.ratio.value = 5; squash.attack.value = 0.002; squash.release.value = 0.16; squash.connect(ctx.destination);
      lowpass = filter('lowpass', 19000, 0.4, squash); duck = gain(1, lowpass); sfx = gain(on.sfx ? 0.95 : 0, squash); music = gain(on.music ? 0.5 : 0, duck); bed = gain(on.sfx ? 1 : 0, duck);
      // A small stone room, for a little space around everything.
      const len = Math.floor(ctx.sampleRate * 1.3), ir = ctx.createBuffer(2, len, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < len; i++) { y += (noise() - y) * (0.75 - 0.6 * i / len); d[i] = y * Math.exp(-i / len * 6.5); } } const v = ctx.createConvolver(); v.buffer = ir; v.connect(squash); wetVerb = gain(0.2, v);
      hiss = buffer(Float32Array.from({ length: RATE * 2 }, noise)); for (const k in VOICE) bank[k] = Array.from({ length: 4 }, () => buffer(cutSound(VOICE[k])));
      setInterval(play, 60); setPlace(placeNow, true);
    }
    if (ctx.state !== 'running') ctx.resume();
  } catch { ctx = null; }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) ctx?.suspend(); else ctx?.resume(); });
const pan = (x, to = sfx) => { if (!ctx.createStereoPanner) return to; const p = ctx.createStereoPanner(); p.pan.value = Math.max(-0.7, Math.min(0.7, x || 0)); p.connect(to); return p; };
// How many sounds are playing. Decoration is left out when a big combo would ask a phone for too many at once.
let busy = 0; const CROWDED = 90, count = s => { busy++; s.onended = () => { busy--; }; };
function tone(hz, at, len, vol, type = 'sine', slide = 1, to = sfx, attack = 0.004) { const o = ctx.createOscillator(), g = gain(0, to), t = ctx.currentTime + at; o.type = type; o.frequency.setValueAtTime(hz, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(hz * slide, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g); count(o); o.start(t); o.stop(t + len + 0.02); return g; }
function puff(hz, at, len, vol, q = 1, slide = 1, type = 'bandpass', to = sfx) { const s = ctx.createBufferSource(), g = gain(0, to), f = filter(type, hz, q, g), t = ctx.currentTime + at; s.buffer = hiss; s.loop = true; f.frequency.setValueAtTime(hz, t); if (slide !== 1) f.frequency.exponentialRampToValueAtTime(hz * slide, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.012, len / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(f); count(s); s.start(t, Math.random()); s.stop(t + len + 0.02); return g; }

// The scale everything is tuned to: A minor pentatonic, so any note fits any chord of the tune.
let key = 1;   // each place plays in its own key, and the glassy notes of a cut follow it
const SCALE = [0, 3, 5, 7, 10], note = i => key * 440 * 2 ** ((SCALE[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5)) / 12);
const glass = (hz, vol, at = 0, to = sfx) => { for (const [m, v, l] of [[1, 1, 1.1], [2.76, 0.35, 0.5], [5.4, 0.16, 0.22]]) { const g = tone(hz * m, at, l, vol * v, 'sine', 1, to, 0.002); g.connect(wetVerb); } };
let bladeId = 'steel'; export const setBlade = id => { bladeId = id; };
// Each blade has three sounds: `swish` through the air (v is how loud), `cut` on top of the fruit's own, and `clean` for an even half.
const R = Math.random, BLADE = {
  steel: {
    swish: (o, v, s) => puff(1500 + s * 45, 0, 0.13, v, 1.1, 0.5, 'bandpass', o),
    cut: o => { tone(3350, 0, 0.14, 0.05, 'triangle', 1.01, o, 0.001); },
    clean: o => { for (const [hz, v] of [[4180, 0.05], [6270, 0.035], [8930, 0.02]]) tone(hz, 0.01, 0.32, v, 'triangle', 1.012, o, 0.001).connect(wetVerb); },
  },
  copper: {
    swish: (o, v, s) => { puff(1000 + s * 25, 0, 0.16, v * 0.9, 1.6, 0.6, 'bandpass', o); for (let i = 0; i < 3; i++) puff(5200 + R() * 2500, R() * 0.14, 0.012, v * 1.6, 2, 1, 'bandpass', o); },
    cut: o => { for (const [hz, v, l] of [[587, 0.16, 0.5], [1420, 0.09, 0.34], [2210, 0.05, 0.2]]) tone(hz, 0.004, l, v, 'triangle', 0.997, o, 0.001).connect(wetVerb); for (let i = 0; i < 11; i++) puff(4200 + R() * 4200, 0.02 + R() ** 1.6 * 0.4, 0.013, 0.26, 2, 1, 'bandpass', o); },
    clean: o => { for (const [hz, a] of [[880, 0], [1319, 0.06]]) { tone(hz, a, 0.8, 0.11, 'triangle', 0.998, o, 0.001).connect(wetVerb); tone(hz * 2.76, a, 0.3, 0.04, 'sine', 1, o, 0.001); } },
  },
  ink: {
    swish: (o, v) => { puff(520, 0, 0.2, v * 1.8, 1.2, 0.45, 'bandpass', o); tone(210, 0.02, 0.16, v * 0.7, 'sine', 0.6, o, 0.03); },
    cut: o => { puff(700, 0, 0.26, 0.42, 1.4, 0.3, 'bandpass', o); tone(300, 0.02, 0.18, 0.26, 'sine', 0.4, o); for (let i = 0; i < 4; i++) tone(330 + R() * 420, 0.1 + i * 0.055 + R() * 0.03, 0.06, 0.13, 'sine', 1.9, o); },
    clean: o => { for (const [hz, a] of [[220, 0], [330, 0.07]]) tone(hz * 1.5, a, 0.7, 0.16, 'triangle', 1, o, 0.02).connect(wetVerb); tone(620, 0.2, 0.09, 0.14, 'sine', 2, o); },
  },
  frost: {
    swish: (o, v) => { puff(6200, 0, 0.2, v * 0.8, 1.6, 0.7, 'bandpass', o); tone(3520 + R() * 900, 0.02, 0.2, v * 0.14, 'sine', 1.02, o); },
    cut: o => { for (let i = 0; i < 8; i++) puff(2600 + R() * 4200, R() * 0.1, 0.014, 0.42, 5, 1, 'bandpass', o); for (let i = 0; i < 6; i++) tone(2600 + R() * 4200, 0.03 + i * 0.035 + R() * 0.02, 0.22, 0.04, 'sine', 1, o, 0.001).connect(wetVerb); },
    clean: o => { [10, 12, 14, 15].forEach((n, i) => tone(note(n), 0.02 + i * 0.045, 0.7, 0.05, 'sine', 1, o, 0.001).connect(wetVerb)); },
  },
  ember: {
    swish: (o, v) => { puff(340, 0, 0.26, v * 2.2, 0.8, 1.9, 'bandpass', o); puff(2200, 0.02, 0.16, v * 0.5, 0.7, 0.5, 'bandpass', o); },
    cut: o => { puff(260, 0, 0.34, 0.6, 0.7, 2.1, 'bandpass', o); puff(5200, 0.04, 0.55, 0.2, 0.5, 0.6, 'highpass', o); for (let i = 0; i < 9; i++) puff(1500 + R() * 2600, 0.06 + R() * 0.45, 0.01, 0.34, 2, 1, 'bandpass', o); },
    clean: o => { puff(180, 0, 0.6, 0.7, 0.9, 2.8, 'bandpass', o); tone(110, 0, 0.6, 0.26, 'sawtooth', 1.5, filter('lowpass', 1500, 0.7, o), 0.05); },
  },
  leaf: {
    swish: (o, v) => { for (let i = 0; i < 4; i++) puff(2600 + R() * 2600, i * 0.035 + R() * 0.015, 0.05, v * 0.9, 1, 0.8, 'bandpass', o); },
    cut: o => { for (const [hz, v] of [[640, 0.34], [1510, 0.14]]) tone(hz * (0.97 + R() * 0.06), 0, 0.09, v, 'sine', 0.94, o, 0.001).connect(wetVerb); for (let i = 0; i < 8; i++) puff(2400 + R() * 3600, 0.04 + i * 0.04 + R() * 0.02, 0.045, 0.19, 1, 0.8, 'bandpass', o); },
    clean: o => { [5, 7, 8].forEach((n, i) => { tone(note(n), 0.02 + i * 0.075, 0.16, 0.17, 'sine', 0.985, o, 0.001).connect(wetVerb); tone(note(n) * 3.9, 0.02 + i * 0.075, 0.03, 0.05, 'sine', 1, o, 0.001); }); },
  },
  dusk: {
    swish: (o, v) => { for (const [d, k] of [[0, 1], [0.1, 0.5], [0.2, 0.25]]) puff(900, d, 0.13, v * k, 2, 0.45, 'bandpass', o); tone(147, 0, 0.24, v * 0.8, 'triangle', 1.1, o, 0.04); },
    cut: o => { for (const [d, k] of [[0, 1], [0.12, 0.55], [0.24, 0.28]]) { puff(1700, d, 0.13, 0.3 * k, 1.8, 0.35, 'bandpass', o); tone(196, d, 0.26, 0.2 * k, 'triangle', 0.7, o); } },
    clean: o => { const f = filter('lowpass', 1800, 0.8, o); for (const hz of [110, 110.9, 164.8]) tone(hz, 0, 0.9, 0.11, 'sawtooth', 1, f, 0.06).connect(wetVerb); },
  },
  tide: {
    swish: (o, v) => { puff(500, 0, 0.34, v * 1.5, 0.7, 3.2, 'bandpass', o); puff(3800, 0.08, 0.3, v * 0.5, 0.6, 0.5, 'highpass', o); },
    cut: o => { puff(420, 0, 0.3, 0.4, 0.8, 2.6, 'bandpass', o); for (let i = 0; i < 6; i++) tone(420 + R() * 700, 0.05 + i * 0.045 + R() * 0.03, 0.07, 0.1, 'sine', 1.8, o); },
    clean: o => { puff(900, 0, 0.6, 0.3, 0.6, 0.4, 'bandpass', o); [2, 5, 7].forEach((n, i) => tone(note(n + 5), 0.05 + i * 0.09, 0.3, 0.09, 'sine', 1.25, o, 0.01).connect(wetVerb)); },
  },
  aurora: {
    swish: (o, v) => { [7, 10, 14].forEach((n, i) => tone(note(n), i * 0.05, 0.5, v * 0.2, 'sine', 1.03, o, 0.06)); puff(6000, 0, 0.3, v * 0.4, 0.8, 1.5, 'bandpass', o); },
    cut: o => { [3, 7, 10].forEach((n, i) => tone(note(n + 2), i * 0.03, 0.6, 0.06, 'triangle', 1, o, 0.03).connect(wetVerb)); },
    clean: o => { [5, 8, 10, 13, 15, 17].forEach((n, i) => { glass(note(n), 0.04, i * 0.06, o); tone(note(n) / 2, i * 0.06, 0.9, 0.035, 'sine', 1.005, o, 0.08).connect(wetVerb); }); },
  },
  gold: {
    swish: (o, v) => { puff(7000, 0, 0.18, v * 0.5, 1.2, 1.2, 'bandpass', o); [10, 12].forEach((n, i) => tone(note(n), i * 0.04, 0.22, v * 0.16, 'sine', 1, o)); },
    cut: o => { [7, 9, 11].forEach((n, i) => glass(note(n), 0.05, 0.02 + i * 0.045, o)); },
    clean: o => { [5, 7, 10, 12, 15].forEach((n, i) => glass(note(n), 0.045, 0.02 + i * 0.05, o)); },
  },
};
// How far each one is turned up so that all ten are equally easy to hear over the fruit: [swish, cut, clean].
const LOUD = { steel: [1.5, 2, 1.4], copper: [2, 1.8, 1.9], ink: [1.6, 1.8, 1.4], frost: [2, 2.6, 2.1], ember: [2.2, 1.9, 1.3], leaf: [2, 1.6, 1.9], dusk: [1.6, 2.1, 1.4], gold: [2.4, 2, 1.9], tide: [1.6, 1.8, 1.7], aurora: [2.6, 2.2, 1.8] };
const blade = (what, to, ...a) => what !== 'swish' && busy > CROWDED ? null : BLADE[bladeId][what](gain(LOUD[bladeId][{ swish: 0, cut: 1, clean: 2 }[what]], to), ...a);
export const fx = {
  cut(info, x) {
    if (!ctx) return; const f = FRUIT[info.b.k], list = bank[f.voice], out = pan(x), soft = info.piece ? 0.5 : 1; let i = Math.floor(Math.random() * 4); if (i === last[f.voice]) i = (i + 1) % 4; last[f.voice] = i;
    puff(5200 + info.speed * 90, 0, 0.09, 0.2 * soft, 1.4, 0.4, 'bandpass', out);
    if (!info.piece) { const big = FRUIT[info.b.k].r; tone(150 / (0.5 + big), 0, 0.13 + big * 0.12, 0.55 + big * 0.35, 'sine', 0.34, out, 0.002); puff(900, 0, 0.022, 0.8, 0.5, 0.5, 'bandpass', out); }   // the thump you feel
    if (!info.piece) blade('cut', out); if (info.clean) blade('clean', out);
    if (voices < 8) { const s = ctx.createBufferSource(), g = gain((bladeId === 'steel' ? 0.9 : 0.74) * soft, out); g.connect(wetVerb); s.buffer = list[i]; s.playbackRate.value = f.pitch * (0.94 + Math.random() * 0.12) * (info.piece ? 1.35 : 1) * (slow ? 0.72 : 1) * (info.b.r > 1.5 ? 0.66 : 1); s.connect(g); voices++; s.onended = () => voices--; s.start(); }
    if (info.clean) glass(note(5 + Math.min(9, info.combo * 2)), 0.13, 0.02, out); else if (info.combo > 1) glass(note(2 + info.combo), 0.07, 0.02, out);
  },
  ice(x) { if (!ctx) return; const o = pan(x); puff(5200, 0, 0.05, 0.7, 0.8, 0.6, 'highpass', o); puff(1500, 0, 0.09, 0.6, 1.2, 0.5, 'bandpass', o); tone(260, 0, 0.09, 0.4, 'sine', 0.5, o); for (let i = 0; i < 9; i++) tone(2400 + Math.random() * 4200, 0.015 + Math.random() * 0.22, 0.09 + Math.random() * 0.12, 0.05, 'triangle', 0.99, o, 0.001).connect(wetVerb); },
  crack(x) { if (!ctx) return; const s = ctx.createBufferSource(), g = gain(0.95, pan(x)); g.connect(wetVerb); s.buffer = bank.shell[Math.floor(Math.random() * 4)]; s.playbackRate.value = 0.72; s.connect(g); s.start(); tone(210, 0, 0.12, 0.6, 'sine', 0.6); },
  swish(x, speed) { if (ctx) blade('swish', pan(x), Math.min(0.13, speed * 0.004), speed); },
  sample() { this.swish(-0.3, 40); if (ctx) setTimeout(() => this.cut({ b: { k: 'apple' }, clean: true, speed: 30, combo: 1 }, 0.1), 160); },
  combo(n) { if (ctx) for (let i = 0; i < Math.min(n, 7); i++) glass(note(3 + i), 0.12, i * 0.055); },
  special() { if (ctx) [5, 7, 8, 10].forEach((n, i) => glass(note(n), 0.11, 0.12 + i * 0.07)); },
  stone(x) {
    if (!ctx) return; const o = pan(x); for (const [hz, v, l] of [[523, 0.5, 0.5], [1417, 0.4, 0.7], [2210, 0.3, 0.5], [3671, 0.22, 0.35], [5230, 0.14, 0.2]]) tone(hz * (0.98 + Math.random() * 0.04), 0, l, v * 0.5, 'triangle', 0.995, o, 0.001).connect(wetVerb); puff(3000, 0, 0.05, 0.9, 0.7, 0.4, 'bandpass', o); tone(120, 0, 0.16, 0.7, 'sine', 0.5, o);
    duck.gain.cancelScheduledValues(ctx.currentTime); duck.gain.setTargetAtTime(0.12, ctx.currentTime, 0.01); duck.gain.setTargetAtTime(1, ctx.currentTime + 0.45, 0.35);
  },
  warn(x) { if (!ctx) return; const o = pan(x); for (let i = 0; i < 9; i++) puff(150 + Math.random() * 90, i * 0.055 + Math.random() * 0.02, 0.07, 0.5, 3, 0.7, 'bandpass', o); tone(68, 0, 0.55, 0.2, 'sine', 0.8, o, 0.08); },
  // The Centrepiece: a low swell as it rises, a step up the scale for each cut, and a full chord when it is served.
  rise() { if (!ctx) return; tone(note(0) / 8, 0, 1.6, 0.5, 'triangle', 1.5, sfx, 0.7).connect(wetVerb); puff(180, 0, 1.4, 0.5, 0.7, 5, 'bandpass'); for (let i = 0; i < 10; i++) tone(70, 0.1 + i * 0.1, 0.12, 0.10 + i * 0.03, 'sine', 0.6); tone(58, 1.12, 0.6, 0.9, 'sine', 0.5); puff(420, 1.12, 0.25, 0.5, 0.6, 0.4); },
  count(n) { if (ctx) { glass(note(4 + n), 0.16); tone(note(4 + n) / 4, 0, 0.35, 0.3, 'triangle', 1, sfx, 0.003); } },
  serve(n, even) { if (!ctx) return; tone(55, 0, 0.7, 0.9, 'sine', 0.5); puff(700, 0, 0.7, 0.5, 0.5, 3); [0, 3, 5, 7, 8, 10].slice(0, 2 + n / 2).forEach((k, i) => { glass(note(k), 0.12, 0.05 + i * 0.05); tone(note(k) / 2, 0.05 + i * 0.05, 1.5, 0.09, 'triangle', 1, sfx, 0.02).connect(wetVerb); }); if (even > 0.93) for (let i = 0; i < 8; i++) glass(note(8 + i), 0.05, 0.5 + i * 0.05); },
  drop() { if (ctx) { tone(130, 0, 0.32, 0.6, 'sine', 0.4); puff(300, 0, 0.12, 0.4, 0.8, 0.5); } },
  mend() { if (ctx) [0, 2, 4, 5].forEach((n, i) => glass(note(n + 5), 0.12, i * 0.09)); },
  times(n) { if (ctx) { tone(note(n) / 2, 0, 0.7, 0.2, 'triangle').connect(wetVerb); glass(note(n + 5), 0.1, 0.05); } },
  // Juice landing on the counter: never more than about fifteen a second.
  splat(x, size) { if (!ctx || busy > CROWDED * 0.6 || ctx.currentTime - wetAt < 0.065) return; wetAt = ctx.currentTime; const o = pan(x), f = 380 + Math.random() * 520, v = Math.min(0.12, size * 1.6); puff(f * 2.4, 0, 0.035, v, 0.9, 0.5, 'bandpass', o); tone(f, 0.004, 0.05, v * 0.8, 'sine', 1.7, o, 0.002); },
  roll(u) { if (ctx) tone(note(3) * (1 + u), 0, 0.035, 0.07, 'triangle'); },
  tick() { if (ctx) tone(1320, 0, 0.05, 0.16, 'triangle'); },
  tap() { if (ctx) { puff(2600, 0, 0.03, 0.25, 1.5); tone(620, 0, 0.06, 0.12, 'sine', 0.8); } },
  slow(yes) { slow = yes; if (!ctx) return; const t = ctx.currentTime; lowpass.frequency.cancelScheduledValues(t); lowpass.frequency.setTargetAtTime(yes ? 620 : 19000, t, yes ? 0.09 : 0.25); if (yes) { tone(320, 0, 0.9, 0.24, 'sine', 0.22).connect(wetVerb); puff(2400, 0, 0.8, 0.14, 0.8, 0.12); } else { tone(90, 0, 0.45, 0.2, 'sine', 3.4); puff(400, 0, 0.4, 0.1, 0.8, 6); } },
  hang(yes) { held = yes; if (ctx && yes) { const g = tone(note(0) / 2, 0, 2.2, 0.16, 'sine', 1, sfx, 0.3); g.connect(wetVerb); tone(note(3) / 2, 0, 2.2, 0.08, 'sine', 1, sfx, 0.5); } },
  shutter() { if (ctx) { puff(4200, 0, 0.018, 0.35, 0.8); puff(2600, 0.06, 0.025, 0.3, 0.8); } },
  star(i) { if (ctx) { glass(note(5 + i * 2), 0.2); tone(note(i * 2) / 2, 0, 0.5, 0.2, 'triangle'); } },
  over(won) { if (ctx) (won ? [0, 2, 3, 5] : [4, 3, 1, 0]).forEach((n, i) => tone(note(n) / (won ? 1 : 2), i * 0.13, 0.7, 0.16, 'triangle').connect(wetVerb)); },
};

// ---- the tune: 32 bars (A, A with an answer, B, A) for kalimba, plucked bass and brushes, with more players as the streak grows ----
// Each place has its own key (in semitones), speed, swing and ring.
const PLAY = { slate: [0, 104, 0.14, 5.9], orchard: [3, 96, 0.22, 4], market: [5, 116, 0.18, 3], monsoon: [-2, 88, 0.08, 6.8], midnight: [-4, 92, 0.26, 2.76], glasshouse: [2, 100, 0.2, 5.4], snow: [-7, 84, 0.12, 8.2] };
let slow = false, held = false, mood = 0, nextAt = 0, step = 0, placeNow = 'slate', bedNodes = [], birds = 0;
export const setMood = m => { mood = m; };
const CHORD = [0, 0, -4, -4, 3, 3, -2, -2];                                  // roots in semitones from A: Am, F, C, G
const TUNE = [[5, , , 3, , , 4, , 2, , , 3, , , , ,], [5, , , 7, , , 6, , 5, , , 3, , 2, , ,], [4, , , 2, , , 3, , 4, , , 5, , , , ,], [4, , , 2, , , 1, , 2, , , , , , 3, ,], [5, , , 6, , , 7, , 8, , , 7, , , , ,], [6, , , 5, , , 3, , 5, , , , , 6, , ,], [4, , , 5, , , 4, , 2, , , 1, , , , ,], [2, , , 3, , , 2, , 4, , , , , , , ,]];
const CHORD_B = [5, 5, 0, 0, -4, -4, -2, -2];                               // Dm, Am, F, G
const TUNE_B = [[7, , , , 6, , , 5, , , 6, , , , , ,], [7, , , , 6, , , 8, , , , , 6, , , ,], [5, , , , 3, , , 5, , , 6, , , , , ,], [5, , , , , , 3, , 2, , , , , , , ,], [3, , , , 5, , , 6, , , 7, , , , , ,], [8, , , , 7, , , 6, , , 5, , , , , ,], [4, , , , 5, , , 7, , , 6, , , , 5, ,], [4, , , , , , , , 2, , , 3, , , 4, ,]];
const ANSWER = [[, , , , , , , , , , 8, , 7, , , ,], [, , , , , , , , , , , , , , 8, ,], [, , , , , , , , , , 9, , 8, , , ,], [, , , , , , , , , , , , 7, , , ,], [, , , , , , , , , , , , 10, , , ,], [, , , , , , , , , , 10, , 9, , , ,], [, , , , , , , , , , , , 7, , , ,], [, , , , , , , , , , 7, , 6, , , ,]];
const HIGH = [[, , 10, , , , , 9, , , , , 8, , , ,], [, , , , 10, , , , , , 11, , , , 10, ,], [, , 9, , , , , 8, , , , , 7, , , ,], [, , , , 9, , , , , , 8, , , , 7, ,]];
let ringing = 5.9, wetAt = 0;
function kalimba(hz, at, v) { const t = at - ctx.currentTime; tone(hz, t, 0.9, v, 'sine', 1, music, 0.002).connect(wetVerb); tone(hz * ringing, t, 0.05, v * 0.35, 'sine', 1, music, 0.001); tone(hz * 2, t, 0.3, v * 0.14, 'triangle', 1, music, 0.002); }
let tempo = 0, lilt = 0.14;
function play() {
  if (ctx?.state !== 'running') return; if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.05;
  while (nextAt < ctx.currentTime + 0.16) {
    if (step % 16 === 0 || !tempo) { const p = PLAY[placeNow]; key = 2 ** (p[0] / 12); tempo = p[1]; lilt = p[2]; ringing = p[3]; }   // a new place changes the key at the next bar
    const beat = 60 / tempo / 4;
    const bar = Math.floor(step / 16) % 8, part = Math.floor(step / 128) % 4, chord = (part === 2 ? CHORD_B : CHORD)[bar], s = step % 16, t = nextAt - ctx.currentTime, swing = s % 2 ? beat * lilt : 0, n = (part === 2 ? TUNE_B : TUNE)[bar][s], reply = part === 1 ? ANSWER[bar][s] : undefined;
    if (!held && on.music) {
      if (n !== undefined) kalimba(note(n - 1), nextAt + swing, 0.17 + (s ? 0 : 0.05)); if (reply !== undefined) kalimba(note(reply - 1), nextAt + swing, 0.09); if (mood >= 0 && (s === 0 || s === 8)) kalimba(key * 110 * 2 ** (chord / 12) * (s ? 3 : 2), nextAt, 0.09);
      // A soft held chord under every bar, a little fuller as the streak grows.
      if (s === 0) for (const [k, v] of [[1, 0.05], [1.4983, 0.034], [2, 0.03], [2.9966, mood > 1 ? 0.018 : 0.008]]) { const g = tone(key * 110 * 2 ** (chord / 12) * k, t, beat * 17, v, 'triangle', 1, music, beat * 5); g.connect(wetVerb); }
      if (mood >= 1 && (s === 0 || s === 6 || s === 10)) { const hz = key * 55 * 2 ** (chord / 12) * (s === 10 ? 1.5 : 1); tone(hz, t, 0.42, 0.5, 'triangle', 0.995, music, 0.006); tone(hz * 2, t, 0.16, 0.14, 'sine', 1, music, 0.003); }
      if (mood >= 2) { if (s % 4 === 2 || s % 4 === 0) puff(7000, t + swing, 0.05, s % 4 ? 0.13 : 0.07, 0.7, 0.8, 'highpass', music); if (s === 4 || s === 12) puff(1900, t, 0.13, 0.32, 0.6, 0.6, 'bandpass', music); if (s === 0 || s === 7) tone(96, t, 0.15, 0.5, 'sine', 0.5, music); }
      if (mood >= 3) { const h = HIGH[bar % 4][s]; if (h !== undefined) kalimba(note(h), nextAt + swing, 0.09); if (s % 2) puff(9500, t + swing, 0.03, 0.06, 1, 1, 'highpass', music); }
    }
    step++; nextAt += beat * (slow ? 1.6 : 1);
  }
  if (placeNow === 'orchard' && ctx.currentTime > birds) { birds = ctx.currentTime + 1.6 + Math.random() * 4; const hz = 2600 + Math.random() * 1400, o = pan(Math.random() * 1.4 - 0.7, bed), k = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < k; i++) tone(hz * (1 + Math.random() * 0.2), i * 0.11, 0.08, 0.022, 'sine', 0.7 + Math.random() * 0.7, o, 0.02); }
  if (placeNow === 'midnight' && ctx.currentTime > birds) { birds = ctx.currentTime + 0.9 + Math.random() * 0.5; for (let i = 0; i < 4; i++) tone(4300, i * 0.045, 0.035, 0.012, 'sine', 1, pan(0.4, bed), 0.01); }
  if (placeNow === 'glasshouse' && ctx.currentTime > birds) { birds = ctx.currentTime + 0.5 + Math.random() * 2.2; const hz = 700 + Math.random() * 900; tone(hz, 0, 0.09, 0.03, 'sine', 1.7, pan(Math.random() * 1.6 - 0.8, bed), 0.002).connect(wetVerb); }   // drips from the glass
  if (placeNow === 'snow' && ctx.currentTime > birds) { birds = ctx.currentTime + 2.4 + Math.random() * 3; for (let i = 0; i < 5; i++) tone(3136 * (1 + (i % 2) * 0.122), i * 0.17, 0.16, 0.012, 'triangle', 1, pan(-0.5, bed), 0.002).connect(wetVerb); }   // sleigh bells, a long way off
}
// A quiet bed of sound under each place.
export function setPlace(id, force) {
  if (id === placeNow && !force) return; placeNow = id; if (!ctx) return; const t = ctx.currentTime; for (const g of bedNodes) { g.g.gain.setTargetAtTime(0, t, 0.5); g.s.stop(t + 3); } bedNodes = [];
  const lay = (type, hz, q, v) => { const s = ctx.createBufferSource(), g = gain(0, bed); s.buffer = hiss; s.loop = true; s.connect(filter(type, hz, q, g)); s.start(0, Math.random()); g.gain.setTargetAtTime(v, t, 0.8); bedNodes.push({ s, g }); };
  ({ slate: () => lay('lowpass', 180, 0.5, 0.05), orchard: () => lay('bandpass', 520, 0.4, 0.03), market: () => { lay('bandpass', 420, 2.2, 0.06); lay('bandpass', 900, 3, 0.03); }, monsoon: () => { lay('bandpass', 2600, 0.4, 0.05); lay('lowpass', 420, 0.5, 0.07); }, midnight: () => lay('lowpass', 240, 0.5, 0.05), glasshouse: () => lay('bandpass', 700, 0.4, 0.022), snow: () => { lay('bandpass', 380, 1.6, 0.06); lay('lowpass', 160, 0.5, 0.05); } })[id]?.();
}
export const debug = { play, at: v => { if (v !== undefined) step = v; return step; }, get busy() { return busy; }, blade, cutSound, VOICE, RATE };
