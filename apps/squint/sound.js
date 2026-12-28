// All sound is made here: a buzzing pair of notes that climbs as you get warmer, blips for speech, and the big moment.
let ac, out, hum, filter, amp, on = localStorage.getItem('squint-mute') !== '1';
export const sounding = () => on;
export function setSound(v) { on = v; localStorage.setItem('squint-mute', v ? '0' : '1'); if (out) out.gain.setTargetAtTime(v ? 0.8 : 0, ac.currentTime, 0.03); }

export function wake() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    ac = new A(); out = ac.createGain(); out.gain.value = on ? 0.8 : 0;
    const squash = ac.createDynamicsCompressor(); out.connect(squash).connect(ac.destination);
    filter = ac.createBiquadFilter(); filter.type = 'lowpass'; filter.Q.value = 7; filter.frequency.value = 200;
    amp = ac.createGain(); amp.gain.value = 0; filter.connect(amp).connect(out);
    hum = [-6, 6].map(d => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.detune.value = d; o.frequency.value = 82; o.connect(filter); o.start(); return o; });
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
export function hush() { if (ac) { amp.gain.setTargetAtTime(0, ac.currentTime, 0.05); } }
export function sleep() { ac?.suspend().catch(() => {}); }

// heat 0 to 1; hold 0 to 1 while on the spot.
export function warmth(heat, hold, t) {
  if (!ac) return;
  const n = ac.currentTime, beat = 0.6 + 0.4 * Math.sin(t * (6 + heat * 26));
  hum.forEach(o => o.frequency.setTargetAtTime(82.4 * 2 ** (heat * 1.5 + hold * 0.5), n, 0.04));
  filter.frequency.setTargetAtTime(160 + heat * heat * 2600 + hold * 2500, n, 0.05);
  amp.gain.setTargetAtTime((0.025 + heat * heat * 0.1) * (hold ? 1 : beat), n, 0.03);
}
function note(f, at, len, type = 'square', vol = 0.12, to = f) {
  if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(to, n + len);
  g.gain.setValueAtTime(vol, n); g.gain.exponentialRampToValueAtTime(0.001, n + len);
  o.connect(g).connect(out); o.start(n); o.stop(n + len + 0.02);
}
export const talk = (n, voice = 150) => note(voice * (1 + (n * 7 % 5) * 0.09), 0, 0.05, 'square', 0.05);
export const tap = () => note(420, 0, 0.06, 'square', 0.06, 640);
export function snap() {
  hush();
  [329.6, 415.3, 493.9, 659.3, 830.6, 987.8].forEach((f, i) => { note(f, i * 0.055, 0.5, 'square', 0.09); note(f / 2, i * 0.055, 0.6, 'sawtooth', 0.05); });
  note(60, 0, 0.5, 'sine', 0.5, 34);
  note(120, 0.45, 1.3, 'sawtooth', 0.07, 1900);
}
export const step = () => { note(70, 0, 0.09, 'triangle', 0.4, 45); note(900, 0, 0.02, 'square', 0.03); };
export const ding = () => { note(659.3, 0, 0.18, 'square', 0.08); note(987.8, 0.09, 0.35, 'square', 0.08); };
export const nope = () => { note(196, 0, 0.18, 'sawtooth', 0.12, 150); note(147, 0.16, 0.35, 'sawtooth', 0.12, 98); };
export const boo = () => { note(90, 0, 0.6, 'sawtooth', 0.4, 320); note(97, 0, 0.6, 'square', 0.25, 300); };
