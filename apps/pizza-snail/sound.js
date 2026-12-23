// Every sound is synthesised, so there are no audio files.
let ac, out, musicBus, muted = false, timer, nextBeat = 0, beat = 0;
export const isMuted = () => muted;
export function setMuted(m) { muted = m; if (out) out.gain.setTargetAtTime(m ? 0 : 0.7, ac.currentTime, 0.03); }
export function unlock() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); out = ac.createGain(); out.gain.value = muted ? 0 : 0.7;
    const lim = ac.createDynamicsCompressor(); out.connect(lim); lim.connect(ac.destination);
    musicBus = ac.createGain(); musicBus.gain.value = 0.3; musicBus.connect(out);
    timer = setInterval(music, 120);
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });

function tone(f, to, dur, { type = 'sine', vol = 0.25, at = 0, bus = out, attack = 0.006 } = {}) {
  if (!ac || ac.state !== 'running') return;
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.02);
}
let noiseBuf;
function noise(freq, dur, { vol = 0.25, at = 0, q = 1, type = 'bandpass', to = freq } = {}) {
  if (!ac || ac.state !== 'running') return;
  if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur);
}
const r = (a, b) => a + Math.random() * (b - a);
export const play = {
  tap: () => tone(520, 760, 0.09, { vol: 0.2 }),
  pop: () => tone(r(300, 380), r(700, 900), 0.1, { vol: 0.25 }),
  squish: () => { tone(r(150, 190), 70, 0.2, { vol: 0.4 }); noise(500, 0.12, { vol: 0.12, to: 200 }); },
  splat: () => noise(r(500, 800), 0.09, { vol: 0.09, to: 250 }),
  plop: () => tone(r(420, 560), r(200, 260), 0.1, { vol: 0.22 }),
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
  roll: () => noise(r(1100, 1700), 0.07, { vol: 0.12, q: 3 }),
  whoosh: () => noise(400, 0.35, { vol: 0.25, to: 1800 }),
  puff: () => noise(300, 0.4, { vol: 0.4, to: 120, type: 'lowpass' }),
  crackle: () => { for (let i = 0; i < 3; i++) noise(r(1500, 4000), 0.03, { vol: 0.12, at: r(0, 0.3), q: 4 }); },
  ding: () => { tone(1320, 1318, 1, { vol: 0.25 }); tone(1980, 1978, 0.8, { vol: 0.12, at: 0.01 }); },
  chomp: () => { for (const at of [0, 0.16, 0.32]) { noise(900, 0.08, { vol: 0.4, at, to: 400 }); tone(150, 90, 0.08, { type: 'triangle', vol: 0.3, at }); } },
  cheer: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.35, { type: 'triangle', vol: 0.22, at: i * 0.09 })),
  babble: v => { for (let i = 0; i < 4; i++) { const f = v * r(0.85, 1.35); tone(f, f * r(0.8, 1.3), 0.12, { type: 'triangle', vol: 0.22, at: i * 0.13, attack: 0.02 }); } },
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
// A slow wandering tune: soft plucked notes picked from each bar's chord, over a two-note bass.
const chords = [[0, 4, 7, 9], [5, 9, 12, 16], [2, 5, 9, 12], [7, 11, 14, 17]], st = n => 261.63 * 2 ** (n / 12);
function music() {
  if (!ac || ac.state !== 'running' || muted) { nextBeat = 0; return; }
  if (nextBeat < ac.currentTime) nextBeat = ac.currentTime + 0.05;
  while (nextBeat < ac.currentTime + 0.3) {
    const ch = chords[Math.floor(beat / 8) % 4], at = nextBeat - ac.currentTime;
    if (beat % 4 === 0) tone(st(ch[beat % 8 ? 2 : 0] - 24), st(ch[beat % 8 ? 2 : 0] - 24), 0.5, { type: 'triangle', vol: 0.4, at, bus: musicBus });
    if (beat % 2 === 0 ? Math.random() < 0.75 : Math.random() < 0.3) { const f = st(ch[Math.floor(Math.random() * 4)] + (Math.random() < 0.3 ? 12 : 0)); tone(f, f, 0.45, { vol: 0.3, at, bus: musicBus }); }
    nextBeat += beat % 2 ? 0.2 : 0.28; beat++;
  }
}
