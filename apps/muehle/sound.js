// Every sound is made here, so there are no audio files to load.
let ctx = null, muted = false;
export const setMuted = m => { muted = m; };
export function unlock() {
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state !== 'running') ctx.resume();
  } catch { /* no sound on this device */ }
}
function tone(freq, start, len, vol, type = 'sine', slide = 1) {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + start;
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * slide, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + 0.02);
}
function noise(freq, start, len, vol, q = 1) {
  const n = ctx.sampleRate * len | 0, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
  s.connect(f).connect(g).connect(ctx.destination); s.start(ctx.currentTime + start);
}
const wood = (f, at, vol) => { tone(f, at, 0.35, vol, 'triangle'); tone(f * 3.9, at, 0.08, vol * 0.35); };
const SOUNDS = {
  put() { noise(1900, 0, 0.05, 0.7, 2); tone(210, 0, 0.09, 0.4, 'sine', 0.6); },
  pick() { noise(2600, 0, 0.03, 0.3, 3); },
  no() { tone(150, 0, 0.12, 0.25, 'triangle', 0.8); },
  mill() { [392, 494, 587, 784].forEach((f, i) => wood(f, i * 0.085, 0.3)); noise(500, 0, 0.7, 0.25, 0.7); },
  take() { noise(900, 0, 0.12, 0.6, 1); tone(140, 0, 0.18, 0.45, 'sine', 0.5); },
  win() { [392, 494, 587, 784, 587, 784, 988].forEach((f, i) => wood(f, i * 0.13, 0.3)); },
  lose() { [392, 349, 311, 262].forEach((f, i) => wood(f, i * 0.18, 0.26)); },
};
export function play(name) {
  if (muted || !ctx || ctx.state !== 'running') return;
  SOUNDS[name]();
}
export function buzz(pattern) { if (!muted) navigator.vibrate?.(pattern); }
