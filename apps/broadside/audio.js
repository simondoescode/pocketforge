// Broadside: synthesised sound effects (no audio files) and vibration.
let ctx = null, master = null, noiseBuf = null;
export const prefs = { sound: true, buzz: true };
export function unlock() {
  if (!prefs.sound) return;
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
  } catch {}
}
function tone(type, f0, f1, dur, vol = 0.3, when = 0) {
  const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol, filt, f0, f1, when = 0) {
  const t = ctx.currentTime + when, s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; fl.type = filt; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(fl); fl.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.02);
}
const SFX = {
  blip: () => tone('square', 660, 880, 0.06, 0.12),
  tap: () => tone('square', 520, 520, 0.04, 0.08),
  lock: () => tone('square', 1100, 780, 0.04, 0.08),
  bad: () => tone('square', 200, 140, 0.12, 0.12),
  charge: () => tone('sawtooth', 200, 1400, 0.3, 0.08),
  beam: () => { tone('sawtooth', 900, 120, 0.45, 0.16); noise(0.3, 0.2, 'lowpass', 3000, 400); },
  rail: () => { tone('square', 1800, 90, 0.25, 0.14); noise(0.15, 0.3, 'highpass', 4000, 800); },
  missile: () => { for (let i = 0; i < 4; i++) noise(0.35, 0.15, 'bandpass', 1500, 400, i * 0.06); },
  torpedo: () => { noise(0.6, 0.2, 'lowpass', 600, 200); tone('sine', 300, 120, 0.4, 0.1); },
  drone: () => { tone('sawtooth', 300, 500, 0.5, 0.06); tone('sawtooth', 305, 520, 0.5, 0.06, 0.1); },
  boom: () => { noise(0.8, 0.6, 'lowpass', 1200, 60); tone('sine', 120, 40, 0.5, 0.4); },
  sink: () => { noise(1.2, 0.6, 'lowpass', 900, 40); tone('sine', 100, 30, 1.0, 0.4); for (let i = 0; i < 6; i++) tone('sine', 400 + i * 60, 900, 0.08, 0.05, 0.5 + i * 0.1); },
  splash: () => { noise(0.6, 0.35, 'bandpass', 2500, 300); },
  sting: () => { tone('square', 523, 523, 0.08, 0.1); tone('square', 784, 784, 0.14, 0.1, 0.08); },
  power: () => { [523, 659, 784, 1046].forEach((f, i) => tone('square', f, f, 0.12, 0.1, i * 0.07)); noise(0.5, 0.15, 'highpass', 2000, 6000, 0.28); },
  win: () => { [523, 659, 784, 659, 784, 1046].forEach((f, i) => tone('square', f, f, 0.16, 0.1, i * 0.13)); },
  lose: () => { [392, 349, 311, 262].forEach((f, i) => tone('triangle', f, f, 0.3, 0.15, i * 0.25)); },
  ping: () => { tone('sine', 1200, 1180, 0.8, 0.15); tone('sine', 1200, 1180, 0.6, 0.06, 0.5); },
  repair: () => { [440, 554, 659].forEach((f, i) => tone('triangle', f, f * 1.02, 0.12, 0.12, i * 0.09)); },
};
export function sfx(name) { if (!prefs.sound || !ctx || !SFX[name]) return; try { SFX[name](); } catch {} }
export function buzz(p) { if (prefs.buzz) try { navigator.vibrate?.(p); } catch {} }
