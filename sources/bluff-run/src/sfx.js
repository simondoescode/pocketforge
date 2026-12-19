// Tiny synthesized sound effects: no audio files.
let ctx = null, master = null, muted = false;
export function unlockAudio() {
  if (!ctx) { try { ctx = new AudioContext(); master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination); } catch { return; } }
  ctx.resume?.();
}
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }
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
  good() { if (!ok()) return; const t = ctx.currentTime; [523, 659, 784].forEach((f, i) => tone(t + i * 0.08, f, 0.14, 'square', 0.08)); },
  bad() { if (!ok()) return; const t = ctx.currentTime; [392, 330, 262].forEach((f, i) => tone(t + i * 0.1, f, 0.18, 'triangle', 0.14)); },
  chip() { if (!ok()) return; const t = ctx.currentTime; tone(t, 1760 + Math.random() * 200, 0.06, 'triangle', 0.08); },
  shatter() { if (!ok()) return; const t = ctx.currentTime; for (let i = 0; i < 10; i++) { noiseBurst(t + i * 0.015, 0.06, 4000 + Math.random() * 3000, 0.35); tone(t + i * 0.02, 2400 + Math.random() * 2000, 0.05, 'sine', 0.04); } },
  win() { if (!ok()) return; const t = ctx.currentTime; [523, 659, 784, 1046].forEach((f, i) => tone(t + i * 0.11, f, 0.22, 'square', 0.09)); },
  pop() { if (!ok()) return; const t = ctx.currentTime; tone(t, 620, 0.06, 'sine', 0.12, 500); },
  buy() { if (!ok()) return; const t = ctx.currentTime; tone(t, 988, 0.06, 'square', 0.07); tone(t + 0.06, 1318, 0.12, 'square', 0.07); }
};
