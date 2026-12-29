// Every sound is synthesised, so there are no audio files.
import { Band, SPB } from './music.js';
let ac, out, master, tunes, band, side, air, timer, scene = ['home', null], offline = false;
const live = () => ac && (offline || ac.state === 'running');
// Two switches, so parents can keep the sounds and lose the tune, or the other way round.
const on = { music: true, sound: true };
export const isOn = kind => on[kind];
export function setOn(kind, yes) { on[kind] = yes; const g = kind === 'music' ? tunes : out; if (g) g.gain.setTargetAtTime(yes ? 1 : 0, ac.currentTime, 0.03); }
function wire(ctx) {
  ac = ctx; master = ac.createGain(); master.gain.value = 0.95; out = ac.createGain(); out.gain.value = on.sound ? 1 : 0; tunes = ac.createGain(); tunes.gain.value = on.music ? 1 : 0; side = ac.createStereoPanner(); out.connect(side); side.connect(master); tunes.connect(master);
  // A small sunny room: a short echo that everything shares, so sounds and tune sit in the same place.
  const room = ac.createConvolver(), n = Math.floor(ac.sampleRate * 0.9), ir = ac.createBuffer(2, n, ac.sampleRate); for (const ch of [0, 1]) { const d = ir.getChannelData(ch); let low = 0; for (let i = 0; i < n; i++) { low += (Math.random() * 2 - 1 - low) * 0.45; d[i] = low * (1 - i / n) ** 3.2; } }
  room.buffer = ir; room.connect(master); for (const [from, k] of [[side, 0.2], [tunes, 0.26]]) { const send = ac.createGain(); send.gain.value = k; from.connect(send); send.connect(room); }
  // Outdoor air: breeze, rain or waves, very quiet, depending on the place.
  const wind = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), sway = ac.createGain(), slow = ac.createOscillator(), deep = ac.createGain(); wind.buffer = hiss(); wind.loop = true; sway.gain.value = 0.65; slow.frequency.value = 0.13; deep.gain.value = 0.35; slow.connect(deep); deep.connect(sway.gain); g.gain.value = 0; wind.connect(f); f.connect(sway); sway.connect(g); g.connect(out); wind.start(); slow.start(); air = { f, g, slow };
  // A soft ceiling instead of a compressor, which would turn everything up by itself in Chrome.
  const half = ac.createGain(), lim = ac.createWaveShaper(), curve = new Float32Array(2049); half.gain.value = 0.5;
  for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 2, y = Math.abs(x); curve[i] = Math.sign(x) * (y < 0.6 ? y : 0.6 + 0.35 * Math.tanh((y - 0.6) / 0.35)); }
  lim.curve = curve; master.connect(half); half.connect(lim); lim.connect(ac.destination);
  band = new Band(ac, tunes); band.scene(...scene); breeze(...scene);
}
// Filter, how high, how loud, how fast it swells, and which small creature can be heard now and then.
const AIR = { bramble: ['bandpass', 520, 0.02, 0.13, 'bird'], grumbold: ['bandpass', 300, 0.032, 0.09], drizzle: ['highpass', 3600, 0.008, 0.3], lint: ['bandpass', 680, 0.02, 0.17, 'bird'], blink: ['lowpass', 480, 0.032, 0.11], tatters: ['bandpass', 760, 0.024, 0.2, 'bird'] };
const OUTSIDE = ['home', 'visit', 'bake', 'eat', 'gift']; let creature = null, night = false;
export const setNight = yes => { night = yes; };
function breeze(stage, who) {
  const [type, freq, vol, rate, sings] = AIR[who || 'bramble'], open = OUTSIDE.includes(stage); creature = open ? (stage === 'home' && night ? 'cricket' : sings) : null; if (!air) return;
  air.f.type = type; air.f.frequency.setTargetAtTime(freq, ac.currentTime, 0.4); air.slow.frequency.value = rate; air.g.gain.setTargetAtTime(open ? vol : vol * 0.25, ac.currentTime, 0.8);
}
function sing() {
  if (!creature || Math.random() > 0.022) return; const vol = 0.018;
  if (creature === 'cricket') for (let i = 0; i < 5; i++) tone(4300, 4250, 0.035, { vol: vol * 0.6, at: i * 0.06 });
  else { const f = r(2300, 3300), n = 2 + Math.floor(r(0, 3)); for (let i = 0; i < n; i++) tone(f * r(0.9, 1.1), f * r(1.1, 1.35), 0.09, { vol, at: i * 0.13, attack: 0.02 }); }
}
// Sounds come from the side of the screen that was touched. x runs from -1 to 1.
export function setSide(x) { if (side) side.pan.setTargetAtTime(x * 0.4, ac.currentTime, 0.02); }
export function unlock() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    wire(new AC()); timer = setInterval(() => { if (live()) { band.play(ac.currentTime + 0.35); sing(); } }, 100);
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
// Which step of the game the band is playing for, and which visitor is there.
export function setScene(stage, who) { scene = [stage, who]; band?.scene(stage, who); breeze(stage, who); }
// Beats since the tune started, so characters can move in time with it. Falls back to the game's own clock.
export const beatNow = t => band && !offline && ac.state === 'running' && band.next !== null ? band.beat() : t / SPB;
// For checking levels: play into an offline context. Returns the band.
export function rehearse(ctx) { offline = true; wire(ctx); return band; }
// Speech: clips cut from one recording. The tune drops well back while somebody talks.
let talking = null;
export const ready = () => live();
export const decode = bytes => ac.decodeAudioData(bytes);
export function speak(buffer) { hush(); if (!live()) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buffer; g.gain.value = 1.25; s.connect(g); g.connect(master); s.start(); talking = { s, g }; band.duck(buffer.duration + 0.5, 0.16); }
export function hush() { if (!talking) return; const { s, g } = talking; talking = null; g.gain.setTargetAtTime(0, ac.currentTime, 0.02); s.stop(ac.currentTime + 0.1); }
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });

function tone(f, to, dur, { type = 'sine', vol = 0.25, at = 0, bus = out, attack = 0.006 } = {}) {
  if (!live()) return;
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.02);
}
let noiseBuf;
function hiss() { if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return noiseBuf; }
function noise(freq, dur, { vol = 0.25, at = 0, q = 1, type = 'bandpass', to = freq } = {}) {
  if (!live()) return;
  const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = hiss(); s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur);
}
// How each visitor speaks: pitch, then two mouth shapes.
const VOICES = { bramble: [250, 800, 1500], grumbold: [98, 450, 900], drizzle: [390, 900, 2300], lint: [330, 700, 2000], blink: [165, 600, 1200], tatters: [290, 1000, 1800], frog: [120, 480, 1300] };
const r = (a, b) => a + Math.random() * (b - a);
export const play = {
  tap: () => tone(520, 760, 0.09, { vol: 0.2 }),
  pop: () => tone(r(300, 380), r(700, 900), 0.1, { vol: 0.25 }),
  squish: () => { tone(r(150, 190), 70, 0.2, { vol: 0.4 }); noise(500, 0.12, { vol: 0.12, to: 200 }); },
  splat: () => noise(r(500, 800), 0.11, { vol: 0.4, to: 250 }),
  plop: () => tone(r(420, 560), r(200, 260), 0.1, { vol: 0.22 }),
  // Toppings climb a five-note scale in the key of the tune, so filling a pizza plays a little melody.
  drop: n => { const f = 349.2 * 2 ** ([0, 2, 4, 7, 9][n % 5] / 12 + Math.floor(n / 5) % 2); tone(f * 1.3, f, 0.09, { vol: 0.17 }); tone(f, f, 0.32, { type: 'triangle', vol: 0.1, at: 0.03 }); tone(150, 80, 0.07, { vol: 0.2 }); },
  peck: () => { tone(r(1900, 2200), r(2700, 3000), 0.07, { vol: 0.13 }); tone(r(420, 480), 240, 0.09, { type: 'triangle', vol: 0.18, at: 0.05 }); },
  sprinkle: () => noise(r(4200, 6500), 0.05, { vol: 0.16, q: 2 }),
  // One cut. Each kind of food sounds different, and the note climbs with every cut in a row.
  cut: (kind, n) => {
    const up = 1.09 ** Math.min(n, 9) * r(0.97, 1.03);
    if (kind === 'crunch') { for (let i = 0; i < 4; i++) noise(r(2200, 4200), 0.035, { vol: 0.4, at: i * 0.022, q: 2 }); tone(240 * up, 150 * up, 0.08, { type: 'triangle', vol: 0.4 }); }
    if (kind === 'soft') { noise(900, 0.13, { vol: 0.3, to: 300 }); tone(330 * up, 130 * up, 0.14, { vol: 0.35 }); }
    if (kind === 'leaf') { noise(5200, 0.16, { vol: 0.28, to: 2600 }); tone(420 * up, 300 * up, 0.07, { type: 'triangle', vol: 0.25 }); }
    if (kind === 'shell') { for (const at of [0, 0.03, 0.07]) noise(r(3000, 5000), 0.025, { vol: 0.45, at, q: 5 }); tone(520 * up, 380 * up, 0.07, { type: 'triangle', vol: 0.3 }); }
    if (kind === 'crust') { for (let i = 0; i < 6; i++) noise(r(1400, 3200), 0.03, { vol: 0.38, at: i * 0.025, q: 3 }); tone(200 * up, 120 * up, 0.12, { type: 'triangle', vol: 0.4 }); }
    tone(90, 60, 0.06, { type: 'triangle', vol: 0.4, at: 0.03 }); // knife meets board
  },
  roll: () => noise(r(1100, 1700), 0.07, { vol: 0.5, q: 3 }),
  whoosh: () => noise(400, 0.35, { vol: 0.5, to: 1800 }),
  puff: () => noise(300, 0.4, { vol: 0.4, to: 120, type: 'lowpass' }),
  crackle: () => { for (let i = 0; i < 3; i++) noise(r(1500, 4000), 0.03, { vol: 0.5, at: r(0, 0.3), q: 4 }); },
  ding: () => { tone(1320, 1318, 1, { vol: 0.25 }); tone(1980, 1978, 0.8, { vol: 0.12, at: 0.01 }); },
  chomp: () => { for (const at of [0, 0.16, 0.32]) { noise(900, 0.08, { vol: 0.4, at, to: 400 }); tone(150, 90, 0.08, { type: 'triangle', vol: 0.3, at }); } },
  cheer: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.35, { type: 'triangle', vol: 0.22, at: i * 0.09 })),
  // A visitor talking: a buzzy note through two mouth shapes, one little "wa" or "bo" at a time.
  talk: (id, n = 4, lift = 1) => {
    if (!live()) return; const [f0, a, b] = VOICES[id]; band.duck(n * 0.16 + 0.2, 0.55);
    for (let i = 0; i < n; i++) {
      const t = ac.currentTime + 0.02 + i * 0.16, f = f0 * r(0.88, 1.2) * (i === n - 1 ? 1.18 * lift : 1), o = ac.createOscillator(), g = ac.createGain(), open = r(0.75, 1.3); o.type = 'sawtooth';
      o.frequency.setValueAtTime(f * 0.9, t); o.frequency.linearRampToValueAtTime(f * 1.08, t + 0.07); o.frequency.linearRampToValueAtTime(f * 0.95, t + 0.14);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.85, t + 0.025); g.gain.setValueAtTime(0.85, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
      for (const [q, v] of [[a, 1], [b, 0.5]]) { const m = ac.createBiquadFilter(), w = ac.createGain(); m.type = 'bandpass'; m.Q.value = 6; m.frequency.setValueAtTime(q * 0.6, t); m.frequency.linearRampToValueAtTime(q * open, t + 0.06); m.frequency.linearRampToValueAtTime(q * 0.7, t + 0.15); w.gain.value = v; o.connect(m); m.connect(w); w.connect(g); }
      g.connect(out); o.start(t); o.stop(t + 0.17);
    }
  },
  // Movement. Each visitor lands and walks with a sound of what they are made of.
  step: (id, vol = 1) => ({
    bramble: () => { for (let i = 0; i < 3; i++) noise(r(3000, 5200), 0.06, { vol: 0.2 * vol, at: i * 0.03, to: 2200 }); },
    grumbold: () => { tone(95, 42, 0.28, { vol: 0.6 * vol }); noise(240, 0.16, { vol: 0.4 * vol, to: 90, type: 'lowpass' }); },
    drizzle: () => { for (const at of [0, 0.07]) tone(r(900, 1200), r(1500, 1900), 0.07, { vol: 0.13 * vol, at }); },
    lint: () => { tone(170, 420, 0.13, { type: 'triangle', vol: 0.26 * vol }); tone(420, 230, 0.12, { type: 'triangle', vol: 0.16 * vol, at: 0.1 }); },
    blink: () => { tone(r(290, 330), 200, 0.09, { type: 'triangle', vol: 0.35 * vol }); noise(1500, 0.03, { vol: 0.2 * vol, q: 4 }); },
    tatters: () => { noise(700, 0.12, { vol: 0.6 * vol, to: 1600 }); noise(1500, 0.1, { vol: 0.2 * vol, to: 600, at: 0.09 }); },
    frog: () => { noise(420, 0.16, { vol: 0.3 * vol, to: 900, q: 4 }); tone(150, 230, 0.12, { vol: 0.2 * vol }); }
  })[id](),
  clap: () => { noise(1500, 0.07, { vol: 0.9, q: 1.2 }); noise(2600, 0.04, { vol: 0.5, at: 0.012 }); },
  drum: () => { tone(190, 95, 0.22, { type: 'triangle', vol: 0.6 }); noise(700, 0.06, { vol: 0.3, to: 300 }); },
  horn: () => { for (const at of [0, 0.22]) for (const f of [349, 440]) tone(f, f, 0.16, { type: 'square', vol: 0.06, at }); },
  engine: () => { for (let i = 0; i < 14; i++) tone(70 + i * 4, 60 + i * 4, 0.1, { type: 'triangle', vol: 0.35, at: i * 0.09 }); },
  water: () => { for (let i = 0; i < 6; i++) tone(r(700, 1300), r(1300, 2000), 0.06, { vol: 0.09, at: i * 0.05 }); },
  thunder: () => { noise(180, 1.6, { vol: 1.1, to: 60, type: 'lowpass' }); noise(260, 0.5, { vol: 0.8, to: 90, type: 'lowpass', at: 0.3 }); },
  jump: () => tone(240, 620, 0.2, { type: 'triangle', vol: 0.26 }),
  roar: () => { noise(160, 0.9, { vol: 1.1, to: 420, type: 'lowpass' }); noise(900, 0.5, { vol: 0.1, to: 1800 }); },
  gulp: () => { tone(300, 110, 0.13, { vol: 0.4 }); tone(120, 260, 0.09, { vol: 0.25, at: 0.13 }); },
  burp: () => { tone(125, 82, 0.34, { type: 'sawtooth', vol: 0.12, attack: 0.03 }); tone(118, 88, 0.34, { type: 'square', vol: 0.07, attack: 0.03 }); },
  stretch: () => { tone(260, 520, 0.4, { type: 'triangle', vol: 0.16, attack: 0.05 }); noise(900, 0.35, { vol: 0.09, to: 2000, q: 5 }); },
  twinkle: () => [1047, 1319, 1568, 2093, 2637].forEach((f, i) => tone(f, f, 0.5, { vol: 0.11, at: i * 0.06 })),
  knead: k => { tone(130 + 60 * k, 62, 0.22, { vol: 0.42 }); noise(420, 0.16, { vol: 0.2, to: 160, type: 'lowpass' }); tone(320 + 160 * k, 210, 0.12, { type: 'triangle', vol: 0.07, at: 0.05 }); },
  blip: () => tone(r(260, 420), r(520, 760), 0.07, { vol: 0.13 }),
  slide: () => { noise(500, 0.4, { vol: 0.35, to: 1100, q: 0.8 }); tone(120, 90, 0.12, { type: 'triangle', vol: 0.2, at: 0.38 }); },
  fanfare: () => { [[523, 0], [523, 0.12], [698, 0.24], [880, 0.4], [1047, 0.56], [1397, 0.76]].forEach(([f, at], i) => { const d = i === 5 ? 0.9 : 0.2; tone(f, f, d, { type: 'triangle', vol: 0.2, at }); tone(f / 2, f / 2, d, { type: 'square', vol: 0.035, at }); tone(f * 1.5, f * 1.5, d * 0.8, { vol: 0.07, at }); }); },
  camera: () => { noise(3800, 0.04, { vol: 0.5, q: 3 }); noise(2600, 0.06, { vol: 0.5, at: 0.09, q: 3 }); tone(1760, 1758, 0.5, { vol: 0.1, at: 0.16 }); },
  lid: () => { tone(180, 700, 0.18, { type: 'triangle', vol: 0.32 }); noise(1200, 0.08, { vol: 0.25 }); },
  bubble: () => { tone(420, 780, 0.13, { vol: 0.2 }); tone(640, 980, 0.1, { vol: 0.13, at: 0.08 }); },
  wiggle: () => { for (let i = 0; i < 4; i++) tone(i % 2 ? 460 : 380, i % 2 ? 380 : 460, 0.08, { type: 'triangle', vol: 0.12, at: i * 0.08 }); },
  // A surprise: the band drops back so it can be heard.
  surprise: id => { band?.duck(id.includes('+') ? 3 : 2, 0.3); play.fx[id](); },
  fx: {
    tomato: () => tone(300, 1200, 0.7, { vol: 0.2 }), chilli: () => { noise(500, 1.1, { vol: 0.5, to: 1400 }); tone(200, 900, 0.5, { type: 'sawtooth', vol: 0.06 }); },
    onion: () => { for (let i = 0; i < 5; i++) tone(700 - i * 60, 420 - i * 30, 0.2, { vol: 0.16, at: i * 0.22 }); }, mushroom: () => { tone(90, 420, 0.7, { type: 'triangle', vol: 0.35 }); tone(420, 90, 0.5, { type: 'triangle', vol: 0.3, at: 1.5 }); },
    pepper: () => [523, 587, 659, 784, 880, 1047].forEach((f, i) => tone(f, f, 0.2, { vol: 0.16, at: i * 0.12 })), corn: () => { for (let i = 0; i < 12; i++) tone(r(500, 900), r(900, 1400), 0.06, { vol: 0.2, at: i * 0.13 + r(0, 0.06) }); },
    olive: () => { tone(240, 700, 0.18, { vol: 0.3 }); tone(700, 300, 0.3, { vol: 0.25, at: 1.6 }); }, broccoli: () => { for (let i = 0; i < 6; i++) tone(200 + i * 70, 260 + i * 70, 0.12, { type: 'triangle', vol: 0.25, at: i * 0.09 }); },
    blueberry: () => tone(140, 300, 0.9, { type: 'triangle', vol: 0.35 }), fish: () => { for (let i = 0; i < 9; i++) tone(r(300, 500), r(800, 1200), 0.12, { vol: 0.16, at: i * 0.17 }); },
    spinach: () => { tone(300, 1000, 1, { vol: 0.16 }); tone(1000, 300, 0.9, { vol: 0.16, at: 1.1 }); }, egg: () => { noise(3000, 0.07, { vol: 0.35, at: 0.7 }); for (const at of [0.95, 1.2, 1.5]) tone(2100, 2700, 0.09, { vol: 0.15, at }); },
    cheese: () => { tone(200, 520, 0.6, { type: 'triangle', vol: 0.25 }); tone(500, 160, 0.25, { type: 'triangle', vol: 0.35, at: 0.7 }); },
    'chilli+corn': () => { tone(60, 110, 0.5, { type: 'triangle', vol: 0.5 }); noise(300, 2.2, { vol: 0.5, to: 1200, at: 0.35 }); for (let i = 0; i < 22; i++) tone(r(500, 900), r(900, 1500), 0.06, { vol: 0.18, at: 0.4 + i * 0.1 + r(0, 0.06) }); },
    'blueberry+spinach': () => { noise(700, 0.7, { vol: 0.25, to: 1500 }); [523, 659, 784, 659, 523, 659, 784, 1047].forEach((f, i) => tone(f, f * 1.01, 0.4, { vol: 0.15, at: 0.6 + i * 0.3, attack: 0.05 })); },
    'mushroom+egg': () => { for (let i = 0; i < 12; i++) { tone(i % 4 === 3 ? 2700 : 2200, 2800, 0.08, { vol: 0.13, at: i * 0.26 }); tone(130, 80, 0.12, { type: 'triangle', vol: 0.35, at: i * 0.26 }); } },
    'fish+onion': () => { noise(250, 3, { vol: 0.35, to: 900, type: 'lowpass' }); for (let i = 0; i < 14; i++) tone(r(250, 450), r(700, 1100), 0.13, { vol: 0.14, at: 0.5 + i * 0.18 }); },
    'tomato+olive': () => [392, 494, 587, 494, 440, 523, 659, 523, 392, 494, 587, 784].forEach((f, i) => tone(f, f, 0.18, { type: 'triangle', vol: 0.2, at: i * 0.25 })),
    'pepper+broccoli': () => [262, 330, 392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.9, { vol: 0.13, at: i * 0.17, attack: 0.03 })),
    'chilli+fish': () => { for (let i = 0; i < 14; i++) noise(i % 4 ? 900 : 500, 0.12, { vol: i % 4 ? 0.2 : 0.4, at: 0.7 + i * 0.18 }); for (const at of [0, 0.35]) for (const f of [587, 740, 880]) tone(f, f * 0.98, at ? 0.6 : 0.25, { type: 'triangle', vol: 0.12, at, attack: 0.03 }); },
    'mushroom+blueberry': () => { tone(700, 1500, 0.3, { vol: 0.2 }); for (let i = 0; i < 9; i++) tone([900, 1100, 1350][i % 3], [1300, 1500, 1800][i % 3], 0.12, { type: 'triangle', vol: 0.14, at: 0.4 + i * 0.27 }); }
  }
};
