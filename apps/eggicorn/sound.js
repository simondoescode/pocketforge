// Every sound is made here, so there are no audio files. Her voice comes first, touch second, music underneath.
let ctx = null, master, sfx, voice, music, hiss, on = true, strokeG, strokeF, humG, humO, next = 0, beat = 0, duckTill = 0;
const mood = { bpm: 92, style: 'room', night: 0, party: false, fade: 1 }, plucks = {};
export const FIVE = [0, 2, 4, 7, 9];                // five notes that sound good in any order
export const note = i => 523.25 * 2 ** ((Math.floor(i / 5) * 12 + FIVE[((i % 5) + 5) % 5]) / 12);
const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
export const isOn = () => on;
export function setOn(v) { on = v; if (ctx) master.gain.setTargetAtTime(v ? 0.9 : 0, ctx.currentTime, 0.04); }
export function setMood(o) { Object.assign(mood, o); }
export const context = () => ctx;
export function build(c) {
  ctx = c; const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.004; comp.connect(c.destination); master = G(on ? 0.9 : 0, comp); sfx = G(0.8, master); voice = G(1.0, master); music = G(0.30, master);
  hiss = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // a little room round everything
  const ir = c.createBuffer(2, c.sampleRate * 1.1, c.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3.5; } const rv = c.createConvolver(); rv.buffer = ir; rv.connect(G(0.20, master)); voice.connect(rv); music.connect(rv); G(0.4, rv); sfx.connect(rv);
  const s = c.createBufferSource(); s.buffer = hiss; s.loop = true; strokeF = c.createBiquadFilter(); strokeF.type = 'bandpass'; strokeF.frequency.value = 1800; strokeF.Q.value = 0.7; strokeG = G(0, sfx); s.connect(strokeF); strokeF.connect(strokeG); s.start();
  humO = c.createOscillator(); humO.type = 'triangle'; humO.frequency.value = 330; const lf = c.createOscillator(), lg = c.createGain(); lf.frequency.value = 5.2; lg.gain.value = 5; lf.connect(lg); lg.connect(humO.frequency); lf.start(); const hf = c.createBiquadFilter(); hf.type = 'lowpass'; hf.frequency.value = 900; humG = G(0, voice); humO.connect(hf); hf.connect(humG); humO.start();
}
export function unlock() { try { if (!ctx) { build(new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' })); next = ctx.currentTime + 0.2; setInterval(() => ctx.state === 'running' && !document.hidden && schedule(ctx.currentTime + 0.35), 110); } if (ctx.state !== 'running') ctx.resume(); } catch { ctx = null; } }
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden) ctx?.suspend(); else ctx?.resume(); });
export const buzz = p => { try { navigator.vibrate?.(p); } catch { /* not allowed */ } };

function tone(hz, { at = 0, len = 0.3, vol = 0.2, type = 'sine', to = hz, a = 0.006, out = sfx } = {}) { if (!ctx) return; if (out === sfx) vol *= 1.7; const o = ctx.createOscillator(), t = ctx.currentTime + at, g = G(0, out); o.type = type; o.frequency.setValueAtTime(hz, t); if (to !== hz) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(vol * 0.03, t + len * 0.9); g.gain.linearRampToValueAtTime(0, t + len); o.connect(g); o.start(t); o.stop(t + len + 0.03); }
function puff(hz, { at = 0, len = 0.2, vol = 0.2, q = 1, to = hz, a = 0.005, out = sfx, type = 'bandpass' } = {}) { if (!ctx) return; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = G(0, out), t = ctx.currentTime + at; s.buffer = hiss; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(hz, t); if (to !== hz) f.frequency.exponentialRampToValueAtTime(to, t + len); if (type === 'bandpass') vol *= 2.6 * Math.sqrt(Math.max(1, 1400 / hz)) ** 0.8; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(a, len / 2)); g.gain.exponentialRampToValueAtTime(vol * 0.04, t + len * 0.9); g.gain.linearRampToValueAtTime(0, t + len); s.connect(f); f.connect(g); s.start(t, Math.random() * 1.5); s.stop(t + len + 0.03); }
const box = (hz, at = 0, vol = 0.16, out = sfx, len = 1.1) => { tone(hz, { at, len, vol, out }); tone(hz * 2, { at, len: len * 0.5, vol: vol * 0.35, out }); tone(hz * 5.4, { at, len: len * 0.16, vol: vol * 0.16, out }); };

// ---- her voice. pts: [time, pitch] pairs; trill makes a nicker; breath is how airy it is; chime adds a bell on top.
const SAY = {
  hum: { pts: [[0, 480], [0.12, 560], [0.42, 500]], breath: 0.10, vol: 0.30, chime: 0 },
  nicker: { pts: [[0, 760], [0.10, 900], [0.55, 560]], breath: 0.34, trill: 13, vol: 0.34, chime: 0.03 },
  happy: { pts: [[0, 620], [0.10, 980], [0.20, 860], [0.34, 1180]], breath: 0.16, vol: 0.32, chime: 0.06 },
  giggle: { pts: [[0, 900], [0.52, 1080]], breath: 0.22, trill: 9, vol: 0.32, chime: 0.05 },
  ask: { pts: [[0, 640], [0.12, 620], [0.34, 900]], breath: 0.12, vol: 0.30, chime: 0.03 },
  gasp: { pts: [[0, 700], [0.09, 1250], [0.22, 1180]], breath: 0.5, vol: 0.26, chime: 0.05 },
  yawn: { pts: [[0, 520], [0.35, 760], [1.05, 380]], breath: 0.30, vol: 0.26, chime: 0 },
  sigh: { pts: [[0, 620], [0.6, 400]], breath: 0.5, vol: 0.20, chime: 0 },
};
// A recording of the child's own. It goes through the same bus as her voice, so the sound button mutes it too.
export function playBack(b, rate = 1) { if (!ctx) return; const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; s.connect(G(0.8, voice)); s.start(); duck(b.duration / rate); }
export function hold(v) { if (ctx) master.gain.setTargetAtTime(v || !on ? 0 : 0.9, ctx.currentTime, 0.03); }
let own = null; export const setOwn = f => { own = f; };      // may play something instead of a made-up giggle
let pitch = 1; export const setPitch = p => { pitch = p; };
export function say(name, by = 1) {
  if (!ctx || (name === 'giggle' && own?.())) return; const v = SAY[name], t = ctx.currentTime + 0.01, len = v.pts.at(-1)[0] + 0.12, k = pitch * by * (0.94 + Math.random() * 0.12), out = G(0, voice);
  out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(v.vol, t + 0.035); out.gain.setValueAtTime(v.vol, t + len * 0.55); out.gain.exponentialRampToValueAtTime(0.0001, t + len);
  let bus = out; if (v.trill) { const m = ctx.createGain(), lfo = ctx.createOscillator(), d = ctx.createGain(); m.gain.value = 0.55; d.gain.value = 0.45; lfo.type = 'sine'; lfo.frequency.setValueAtTime(v.trill * 1.15, t); lfo.frequency.linearRampToValueAtTime(v.trill * 0.75, t + len); lfo.connect(d); d.connect(m.gain); m.connect(out); lfo.start(t); lfo.stop(t + len + 0.1); bus = m; }
  const line = (o, mul) => { v.pts.forEach(([a, hz], i) => i ? o.frequency.exponentialRampToValueAtTime(hz * k * mul, t + a) : o.frequency.setValueAtTime(hz * k * mul, t)); };
  const mouth = [[900, 1.6, 0.5], [2300, 3, 0.30]].map(([hz, q, g]) => { const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(hz * 0.8, t); f.frequency.linearRampToValueAtTime(hz * 1.15, t + len * 0.4); f.frequency.linearRampToValueAtTime(hz * 0.85, t + len); f.Q.value = q; f.connect(G(g, bus)); return f; });
  for (const [type, mul, g] of [['sine', 1, 0.62], ['triangle', 1.003, 0.30], ['sawtooth', 1, 0.34]]) { const o = ctx.createOscillator(); o.type = type; line(o, mul); const q = G(g, type === 'sawtooth' ? mouth[0] : bus); if (type === 'sawtooth') q.connect(mouth[1]); o.connect(q); o.start(t); o.stop(t + len + 0.05); }
  const n = ctx.createBufferSource(), nf = ctx.createBiquadFilter(); n.buffer = hiss; n.loop = true; nf.type = 'bandpass'; nf.Q.value = 0.9; line(nf, 2.6); n.connect(nf); nf.connect(G(v.breath, bus)); n.start(t, Math.random()); n.stop(t + len + 0.05);
  if (v.chime) { box(v.pts.at(-1)[1] * k * 2, 0.06, v.chime, voice, 0.7); box(v.pts.at(-1)[1] * k * 3, 0.13, v.chime * 0.6, voice, 0.6); } duck(len);
}
function duck(len) { const t = ctx.currentTime; duckTill = Math.max(duckTill, t + len); music.gain.cancelScheduledValues(t); music.gain.setTargetAtTime(0.11, t, 0.04); music.gain.setTargetAtTime(0.30, t + len, 0.35); }

// ---- touch: brushing follows the finger, and a hum grows the longer she is stroked
export function stroke(speed, calm) { if (!ctx) return; const t = ctx.currentTime; strokeG.gain.setTargetAtTime(Math.min(0.13, speed * 0.05), t, 0.05); strokeF.frequency.setTargetAtTime(1300 + Math.min(2200, speed * 900), t, 0.06); humG.gain.setTargetAtTime(calm > 0.25 ? 0.10 * Math.min(1, calm) : 0, t, 0.35); humO.frequency.setTargetAtTime((300 + 45 * calm) * pitch, t, 0.4); if (calm > 0.4 && duckTill < t) music.gain.setTargetAtTime(0.17, t, 0.4), duckTill = t + 0.3; else if (duckTill < t && calm < 0.1) music.gain.setTargetAtTime(0.30, t, 0.5); }
export const horn = i => { if (!ctx) return; const f = note(i); box(f, 0, 0.20, sfx, 1.8); tone(f * 0.5, { len: 1.6, vol: 0.10, a: 0.03 }); tone(f * 1.004, { len: 1.8, vol: 0.10, a: 0.08 }); };
export const S = {
  hoof: (soft, v = 1) => soft ? puff(260, { len: 0.06, vol: 0.26 * v, q: 0.8 }) : (tone(430 + Math.random() * 90, { len: 0.05, vol: 0.15 * v, to: 240 }), puff(1500, { len: 0.025, vol: 0.05 * v })),
  land: () => puff(180, { len: 0.12, vol: 0.18, q: 0.8 }), hop: () => tone(300 * pitch, { len: 0.16, vol: 0.07, to: 620 * pitch }),
  sneeze: () => { puff(3200, { len: 0.10, vol: 0.12, q: 0.6, a: 0.06 }); tone(900 * pitch, { at: 0.11, len: 0.12, vol: 0.15, to: 520 * pitch, type: 'triangle' }); puff(4200, { at: 0.10, len: 0.22, vol: 0.20, q: 0.5 }); for (let i = 0; i < 5; i++) box(note(5 + i), 0.16 + i * 0.05, 0.05); if (ctx) duck(0.5); },
  munch: () => { puff(1300, { len: 0.07, vol: 0.20, q: 1.4 }); puff(700, { at: 0.05, len: 0.09, vol: 0.18, q: 1.2 }); puff(2600, { at: 0.02, len: 0.04, vol: 0.10 }); }, gulp: () => tone(300, { len: 0.12, vol: 0.16, to: 170 }),
  snap: () => { puff(2600, { len: 0.03, vol: 0.30, q: 1.6 }); tone(240, { len: 0.05, vol: 0.18, type: 'triangle', to: 150 }); puff(1700, { at: 0.09, len: 0.05, vol: 0.24, q: 1.2 }); box(note(7), 0.16, 0.10); box(note(9), 0.24, 0.10); },
  coin: (i = 0) => { box(1318 * 1.03 ** i, 0, 0.09, sfx, 0.35); box(1760 * 1.03 ** i, 0.06, 0.10, sfx, 0.55); }, clink: () => { tone(2900, { len: 0.10, vol: 0.08 }); tone(4300, { len: 0.16, vol: 0.05 }); tone(380, { at: 0.12, len: 0.08, vol: 0.12, to: 200 }); },
  heart: () => tone(700, { len: 0.12, vol: 0.08, to: 1050 }), click: (i = 0) => { tone(170 + i * 9, { len: 0.06, vol: 0.30, type: 'square', to: 90 }); puff(2200 + i * 130, { len: 0.03, vol: 0.28, q: 1.5 }); tone(1200 + i * 60, { at: 0.005, len: 0.035, vol: 0.10 }); },
  rumble: () => { puff(90, { len: 1.1, vol: 0.38, q: 0.7, a: 0.3 }); for (let i = 0; i < 9; i++) tone(240 + Math.random() * 160, { at: i * 0.11, len: 0.06, vol: 0.10, to: 160 }); }, roll: () => { for (let i = 0; i < 8; i++) tone(130 - i * 4, { at: 0.02 + i * 0.075 + i * i * 0.006, len: 0.07, vol: 0.20 - i * 0.015, to: 80 }); }, thud: () => { tone(150, { len: 0.18, vol: 0.4, to: 60 }); puff(300, { len: 0.08, vol: 0.2 }); },
  crack: (n = 0) => { for (let i = 0; i < 5 + n; i++) puff(2400 + Math.random() * 2800, { at: i * 0.018 + Math.random() * 0.03, len: 0.022, vol: 0.34, q: 2.2 }); tone(520 - n * 20, { len: 0.04, vol: 0.14, type: 'triangle', to: 240 }); },
  hatch: tune => { puff(1700, { len: 0.18, vol: 0.4, q: 0.6 }); puff(5200, { at: 0.05, len: 0.7, vol: 0.05, q: 0.5 }); tune.forEach((n, i) => { box(note(n), 0.35 + i * 0.27, 0.22, sfx, i === 3 ? 2.4 : 1.3); tone(note(n) / 2, { at: 0.35 + i * 0.27, len: i === 3 ? 2 : 0.7, vol: 0.10, a: 0.03 }); }); for (const n of [0, 2, 4]) tone(note(n) / 2, { at: 1.18, len: 2.4, vol: 0.06, a: 0.25 }); if (ctx) duck(2.8); },
  pop: () => { tone(620 + Math.random() * 500, { len: 0.07, vol: 0.16, to: 1700 }); puff(3000, { len: 0.03, vol: 0.10 }); }, blow: () => puff(900, { len: 0.16, vol: 0.05, to: 1500, a: 0.07 }), boing: (v = 1) => { tone(170 * v, { len: 0.34, vol: 0.22, to: 420 * v, type: 'triangle' }); tone(340 * v, { len: 0.22, vol: 0.06, to: 800 * v }); }, bounce: v => { tone(210, { len: 0.12, vol: Math.min(0.3, v * 0.08), to: 110 }); puff(700, { len: 0.04, vol: Math.min(0.12, v * 0.03) }); },
  squeak: (v = 1) => { tone(820 * v, { len: 0.10, vol: 0.14, to: 1500 * v, type: 'triangle' }); tone(1450 * v, { at: 0.11, len: 0.13, vol: 0.12, to: 760 * v, type: 'triangle' }); }, jingle: (v = 1) => { for (const f of [2637, 3520, 4186]) tone(f * (0.98 + Math.random() * 0.04), { at: Math.random() * 0.03, len: 0.22, vol: 0.022 * v }); }, swish: () => puff(1200, { len: 0.22, vol: 0.07, to: 3200, q: 0.8, a: 0.09 }), tap: () => tone(560, { len: 0.06, vol: 0.08, to: 740 }), no: () => { tone(330, { len: 0.12, vol: 0.10 }); tone(277, { at: 0.12, len: 0.18, vol: 0.10 }); },
  buy: () => [0, 2, 4, 5].forEach((n, i) => box(note(n), i * 0.075, 0.13)), unlock: () => [4, 5, 7, 9].forEach((n, i) => box(note(n), i * 0.09, 0.10)), sparkle: () => { for (let i = 0; i < 6; i++) box(note(5 + i), i * 0.045, 0.045); }, key: i => { const f = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5][i]; box(f, 0, 0.22, sfx, 1.2); tone(f / 2, { len: 0.7, vol: 0.12, type: 'triangle' }); }, creak: () => { tone(330, { len: 0.22, vol: 0.05, to: 520, type: 'triangle' }); puff(600, { len: 0.18, vol: 0.05 }); }, lamp: () => { S.tap(); box(note(6), 0.03, 0.09); }, splash: () => { puff(900, { len: 0.32, vol: 0.30, to: 2600, q: 0.5 }); for (let i = 0; i < 5; i++) tone(700 + Math.random() * 900, { at: 0.08 + i * 0.05, len: 0.05, vol: 0.06, to: 1500 }); }, rustle: () => { for (let i = 0; i < 4; i++) puff(3000 + i * 500, { at: i * 0.06, len: 0.08, vol: 0.07, q: 0.7 }); }, ring: (i = 0) => { box(note(i + 3), 0, 0.17); box(note(i + 5), 0.08, 0.12); }, cheer: () => { for (let i = 0; i < 14; i++) puff(1100 + Math.random() * 1400, { at: Math.random() * 0.9, len: 0.05, vol: 0.10, q: 1.1 }); for (let i = 0; i < 5; i++) tone(600 + Math.random() * 500, { at: 0.1 + Math.random() * 0.4, len: 0.35, vol: 0.04, to: 900 + Math.random() * 500, type: 'triangle' }); }, flap: () => puff(700, { len: 0.07, vol: 0.14, to: 400 }),
};

// ---- music: music box over a plucked ukulele. Chords round and round; the tune is from the same five notes as her horn.
const CHORDS = [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]].map(c => c.map(n => 261.63 * 2 ** (n / 12))), TUNES = [[[4, 0, 7, 0, 5, 0, 4, 0], [2, 0, 4, 0, 0, 0, 0, -1], [3, 0, 5, 0, 4, 0, 2, 0], [1, 0, 2, 0, 3, 0, 0, -1]], [[7, 0, 0, 5, 4, 0, 5, 0], [4, 0, 0, 2, 4, 0, 0, -1], [5, 0, 0, 4, 3, 0, 5, 0], [6, 0, 3, 0, 0, 0, 0, -1]], [[0, 2, 4, 0, 5, 0, 4, 0], [5, 0, 4, 0, 2, 0, 0, -1], [0, 3, 5, 0, 7, 0, 5, 0], [6, 0, 5, 0, 3, 0, 0, -1]]];
function pluck(hz) { const k = Math.round(hz * 4); if (plucks[k]) return plucks[k]; const sr = ctx.sampleRate, n = Math.round(sr / hz), len = Math.round(sr * 0.9), b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n); for (let i = n; i < len; i++) d[i] = 0.4965 * (d[i - n] + d[i - n + 1 > 0 ? i - n + 1 : 0]); for (let i = 0; i < len; i++) d[i] *= (1 - i / len); return plucks[k] = b; }
function string(hz, at, vol) { const s = ctx.createBufferSource(), g = G(vol, music); s.buffer = pluck(hz); s.connect(g); s.start(Math.max(at, ctx.currentTime)); }
export function schedule(till) {
  while (next < till) {
    const st = mood.style, step = 60 / (mood.bpm * (1 - (mood.style === 'lull' ? 0.42 : 0.26 * mood.night))) / 2, i = beat % 8, bar = beat >> 3, ch = CHORDS[bar % 4], sec = (bar >> 2) % 6, at = next - ctx.currentTime, tune = TUNES[[0, 0, 1, 2, 0, 1][sec]][bar % 4]; if (at > -0.1) {
      if (st === 'hush') { if (i === 0) box(ch[0], at, 0.05, music, 2); }
      else if (st === 'lull') { const v = mood.fade; if (v > 0.02) { if (i === 0) { tone(ch[0] / 2, { at, len: step * 7, vol: 0.16 * v, type: 'triangle', a: 0.2, out: music }); box(ch[0], at, 0.13 * v, music, 2.4); } if (i === 3 || i === 5) box(ch[i === 3 ? 1 : 2], at, 0.07 * v, music, 2); const n = tune[i]; if (n > 0 && i % 2 === 0) box(note(n) / 2, at, 0.24 * v, music, 2.4); } }
      else {
        const quiet = mood.night > 0.6 && st === 'room'; const pick = [0, 2, 1, 2, 0, 2, 1, 2][i]; if (!quiet || i % 2 === 0) string(ch[pick] * (i === 0 ? 1 : 2), next, i % 4 === 0 ? 0.55 : 0.32); if ((st === 'walk' || st === 'show') && i % 4 === 2) ch.forEach((f, j) => string(f * 2, next + j * 0.012, 0.22)); if (i === 0 || (st === 'show' && i === 4)) tone(ch[0] / 2, { at, len: step * 3, vol: 0.20, type: 'triangle', out: music });
        const n = tune[i], play = st !== 'room' || sec !== 4 ? n > 0 || (n === 0 && i === 0) : 0; if (play && (n > 0 || i === 0)) { const f = note(n) * (st === 'show' ? 1 : 1); box(f, at, 0.30, music, 1.4); if (sec === 3 || st === 'walk') box(f * 2, at + 0.01, 0.08, music, 0.8); }
        if (mood.party || st === 'show') { if (i % 2 === 0) tone(120, { at, len: 0.14, vol: 0.45, to: 48, out: music }); if (i % 2) puff(7500, { at, len: 0.05, vol: 0.16, out: music, type: 'highpass' }); if (i === 2 || i === 6) puff(1800, { at, len: 0.10, vol: 0.16, out: music }); } else if (st === 'walk' && i % 2) puff(6500, { at, len: 0.04, vol: 0.07, out: music, type: 'highpass' });
      }
    } next += step; beat++; if (next < ctx.currentTime - 0.5) next = ctx.currentTime + 0.05;
  }
}
// For checking levels without speakers: plays one thing, or the music, into an offline context.
export async function rehearse(what, secs = 2) { const keep = [ctx, master, sfx, voice, music, hiss, strokeG, strokeF, humG, humO, next, beat], c = new OfflineAudioContext(1, 44100 * secs, 44100); build(c); next = 0.05; beat = 0; for (const k in plucks) delete plucks[k]; if (what === 'music') schedule(secs - 0.3); else if (SAY[what]) say(what); else if (what === 'horn') horn(2); else S[what](what === 'hatch' ? [0, 2, 4, 7] : 1); const b = await c.startRendering(); for (const k in plucks) delete plucks[k]; [ctx, master, sfx, voice, music, hiss, strokeG, strokeF, humG, humO, next, beat] = keep; return b.getChannelData(0); }
export const NAMES = [...Object.keys(SAY), 'horn', ...Object.keys(S)];
