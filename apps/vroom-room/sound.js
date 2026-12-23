// Every sound is made here, so there are no audio files to load.
let ctx = null, out = null, muted = false, engine = null, tune = null;
const wantMusic = { on: false };
export const isMuted = () => muted;
export function setMuted(m) { muted = m; if (out) out.gain.setTargetAtTime(m ? 0 : 0.8, ctx.currentTime, 0.03); }
export function unlock() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const squash = ctx.createDynamicsCompressor(); squash.connect(ctx.destination);
      out = ctx.createGain(); out.gain.value = muted ? 0 : 0.8; out.connect(squash);
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 400; g.gain.value = 0;
      o.connect(f); o2.connect(f); f.connect(g).connect(out); o.start(); o2.start(); engine = { o, o2, f, g };
      tune = setInterval(music, 200);
    }
    if (ctx.state !== 'running') ctx.resume();
  } catch { ctx = null; }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) ctx?.suspend(); else ctx?.resume(); });
// How fast (0 to 1), how hard the pedal is down, and whether the engine is running at all.
export function rev(speed, push, on) {
  if (!engine) return;
  const t = ctx.currentTime, hz = 48 + speed * 105 + push * 16;
  engine.o.frequency.setTargetAtTime(hz, t, 0.06); engine.o2.frequency.setTargetAtTime(hz * 0.502, t, 0.06);
  engine.f.frequency.setTargetAtTime(260 + speed * 700 + push * 350, t, 0.06); engine.g.gain.setTargetAtTime(on ? 0.05 + push * 0.045 : 0, t, 0.08);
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
};
const SOUNDS = {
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
export function buzz(p) { if (!muted) navigator.vibrate?.(p); }

// A bouncy little tune: bass, plucked chords and a melody that changes every eight bars.
export const setMusic = on => { wantMusic.on = on; };
const CH = [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]], MEL = [
  [4, , 7, , 9, 7, 4, , 12, , 9, , 7, , , , 5, , 9, , 12, 9, 5, , 11, , 7, , 2, , , ,],
  [7, 7, , 4, 7, , 9, , 12, , , 9, 7, , 4, , 9, 9, , 5, 9, , 12, , 14, , 11, , 7, , , ,],
];
const hz = n => 261.6 * 2 ** (n / 12);
let next = 0, step = 0;
function music() {
  if (!ctx || ctx.state !== 'running' || !wantMusic.on || muted) { next = 0; return; }
  const now = ctx.currentTime, beat = 60 / 132 / 2;
  if (next < now) next = now + 0.05;
  while (next < now + 0.5) {
    const at = next - now, bar = (step >> 3) % 4, c = CH[bar], i = step % 8, m = MEL[(step >> 6) % 2][step % 32];
    if (i === 0 || i === 3 || i === 6) tone(hz(c[0] - 24), at, 0.2, 0.17, 'triangle');
    if (i % 4 === 2) c.forEach(n => tone(hz(n), at, 0.1, 0.035, 'square'));
    if (i % 2 === 0) noise(i % 4 ? 3200 : 6500, at, 0.04, i % 4 ? 0.12 : 0.05, 0.7);
    if (m !== undefined && (step >> 5) % 4 !== 3) tone(hz(m + 12), at, 0.2, 0.05, 'triangle');
    step++; next += beat;
  }
}
