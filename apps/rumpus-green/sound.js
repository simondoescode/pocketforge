// Every sound is made here, so there are no audio files. The tunes and the band are in music.js.
import { Band, ORDER } from './music.js';
let ctx = null, sfx, music, hiss, band = null, tune = 'theme', how = {}; const on = { sfx: true, music: true };
const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
export function setOn(k, v) { on[k] = v; if (ctx) (k === 'music' ? music : sfx).gain.setTargetAtTime(v ? (k === 'music' ? 0.18 : 0.9) : 0, ctx.currentTime, 0.05); }
// place: as in COURSES, or one more than the last for the menus. Each place has two tunes, and which picks one.
export function setTune(place, which = 0) { tune = ORDER[place][which % 2]; band?.play(tune); }
export function setMood(m) { how = m; band?.mood(m); }
export const nowPlaying = () => band;
export function unlock() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
      const c = ctx.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 5; c.attack.value = 0.003; c.connect(ctx.destination);
      sfx = gain(on.sfx ? 0.9 : 0, c); music = gain(on.music ? 0.18 : 0, c);
      hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      band = new Band(ctx, music); band.want = ''; band.play(tune); band.mood(how); band.next = ctx.currentTime + 0.15; setInterval(play, 90);
    }
    if (ctx.state !== 'running') ctx.resume();
  } catch { ctx = null; }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) ctx?.suspend(); else ctx?.resume(); });

function tone(hz, at, len, vol, type = 'sine', slide = 1, to = sfx) {
  const o = ctx.createOscillator(), g = gain(0, to), t = at + (to === music ? 0 : ctx.currentTime);
  o.type = type; o.frequency.setValueAtTime(hz, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(hz * slide, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g); o.start(t); o.stop(t + len + 0.02);
}
function puff(hz, at, len, vol, q = 1, slide = 1, to = sfx) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = gain(0, to), t = at + (to === music ? 0 : ctx.currentTime);
  s.buffer = hiss; s.loop = true; f.type = 'bandpass'; f.frequency.setValueAtTime(hz, t); if (slide !== 1) f.frequency.exponentialRampToValueAtTime(hz * slide, t + len); f.Q.value = q;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.01, len / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(f); f.connect(g); s.start(t, Math.random() * 0.9); s.stop(t + len + 0.02);
}
// A little voice: a buzz through a moving mouth shape. steps: [pitch, length] pairs.
function voice(steps, vol = 0.3, open = 900, type = 'sawtooth') {
  let at = 0; for (const [hz, len, gap = 0] of steps) {
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = gain(0, sfx), t = ctx.currentTime + at; o.type = type; o.frequency.setValueAtTime(hz * 0.92, t); o.frequency.linearRampToValueAtTime(hz, t + len * 0.4); o.frequency.linearRampToValueAtTime(hz * 0.86, t + len);
    f.type = 'bandpass'; f.Q.value = 2.2; f.frequency.setValueAtTime(open * 0.6, t); f.frequency.linearRampToValueAtTime(open * 1.3, t + len * 0.5); f.frequency.linearRampToValueAtTime(open * 0.7, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.setValueAtTime(vol, t + len * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(f); f.connect(g); o.start(t); o.stop(t + len + 0.02); at += len + gap;
  }
}
const N = n => 220 * 2 ** (n / 12);
// Rising notes, counted from the A below middle C, that fit the chord the band is on.
function inKey(many) { const c = band && on.music ? band.chordNow().map(n => (n + 3) % 12) : [0, 4, 7], out = []; for (let n = 12; out.length < many; n++) if (c.includes(n % 12)) out.push(n); return out; }
const S = {
  putt: v => { puff(2400, 0, 0.03, 0.5, 1.5); tone(330 + v * 14, 0, 0.09, 0.45, 'triangle', 0.6); tone(150, 0, 0.12, 0.3, 'sine', 0.6); },
  wall: v => { const k = Math.min(1, v / 9); tone(420 + k * 160, 0, 0.07, 0.1 + 0.3 * k, 'triangle', 0.7); puff(1500, 0, 0.03, 0.1 + 0.25 * k, 1.2); },
  land: v => { tone(140, 0, 0.12, Math.min(0.5, v * 0.07), 'sine', 0.55); },
  bumper: () => { tone(300, 0, 0.26, 0.35, 'square', 2.1); tone(900, 0.01, 0.2, 0.2, 'sine', 1.5); },
  jelly: () => { tone(170, 0, 0.3, 0.45, 'sine', 2.6); tone(240, 0.09, 0.22, 0.25, 'sine', 0.5); },
  bump: v => { const k = Math.min(1, v / 9); puff(1900, 0, 0.03, 0.5, 2); tone(700, 0, 0.09, 0.25 + 0.25 * k, 'triangle', 0.7); tone(190, 0, 0.16, 0.4 * k + 0.1, 'sine', 0.5); },
  splash: () => { puff(900, 0, 0.5, 0.6, 0.7, 0.4); puff(2600, 0.02, 0.25, 0.35, 0.8, 0.5); [0.14, 0.22, 0.33].forEach((a, i) => tone(330 + i * 130, a, 0.1, 0.2, 'sine', 1.7)); },
  fall: () => { tone(980, 0, 0.75, 0.26, 'sine', 0.22); puff(700, 0.05, 0.7, 0.3, 0.8, 0.4); puff(420, 0.62, 0.4, 0.4, 0.7, 0.6); }, thud: () => { tone(130, 0, 0.16, 0.55, 'sine', 0.5); puff(420, 0, 0.12, 0.5, 0.9, 0.6); [0.12, 0.2].forEach(a => tone(300, a, 0.05, 0.12, 'triangle', 0.8)); },
  sunk: () => { [0, 0.07, 0.12].forEach((a, i) => tone(240 - i * 40, a, 0.08, 0.35, 'triangle', 0.7)); inKey(4).forEach((n, i) => tone(N(n), 0.16 + i * 0.08, 0.32, 0.24, 'triangle')); },
  ace: () => { S.sunk(); inKey(7).slice(3).concat(inKey(7).slice(5)).map(n => n + 0).forEach((n, i) => { tone(N(n), 0.55 + i * 0.1, 0.35, 0.22, 'square'); tone(N(n - 12), 0.55 + i * 0.1, 0.35, 0.2, 'triangle'); }); },
  lip: () => { [0, 0.05, 0.1].forEach(a => tone(520, a, 0.04, 0.2, 'triangle', 0.8)); tone(300, 0.18, 0.3, 0.18, 'triangle', 0.6); },
  boing: () => { tone(150, 0, 0.32, 0.5, 'triangle', 3.2); [0.06, 0.13, 0.2].forEach((a, i) => tone(300 + i * 90, a, 0.1, 0.16, 'sine', 1.6)); puff(260, 0, 0.1, 0.5, 1); }, geyser: () => { puff(500, 0, 0.7, 0.7, 0.8, 4); puff(2600, 0.05, 0.8, 0.45, 0.7, 0.6); tone(90, 0, 0.3, 0.4, 'sine', 2.4); },
  boost: () => { puff(500, 0, 0.4, 0.5, 1.4, 5); tone(260, 0, 0.35, 0.16, 'sawtooth', 3); },
  rail: () => { puff(700, 0, 0.5, 0.35, 2, 2.4); }, out: () => { tone(500, 0, 0.12, 0.25, 'sine', 1.8); },
  warp: () => { [0, 0.06, 0.12, 0.18, 0.24].forEach((a, i) => tone(520 * 1.26 ** i, a, 0.22, 0.16, 'sine', 1.5)); puff(1800, 0, 0.4, 0.2, 3, 2.4); }, duck: () => { voice([[620, 0.1, 0.05], [560, 0.16]], 0.4, 1500); [24, 28, 31, 36].forEach((n, i) => tone(N(n), 0.32 + i * 0.07, 0.3, 0.2, 'triangle')); },
  box: () => { [19, 24, 28].forEach((n, i) => tone(N(n), i * 0.06, 0.2, 0.22, 'triangle')); },
  whirl: () => { puff(300, 0, 2, 0.4, 2.5, 3); puff(700, 0.2, 1.8, 0.25, 3, 1.8); }, ice: () => { [31, 36, 43, 40].forEach((n, i) => tone(N(n), i * 0.05, 0.4, 0.12)); }, glue: () => { [0, 0.12, 0.22].forEach(a => { tone(190, a, 0.12, 0.35, 'sine', 0.5); puff(500, a, 0.08, 0.2, 3, 0.6); }); },
  cork: () => { tone(240, 0, 0.08, 0.6, 'sine', 3); puff(1200, 0, 0.03, 0.4); }, magnet: () => { tone(110, 0, 0.5, 0.2, 'sawtooth', 2); tone(112, 0, 0.5, 0.2, 'sawtooth', 2); }, heavy: () => { tone(90, 0, 0.4, 0.7, 'sine', 0.6); puff(300, 0, 0.12, 0.5); },
  banana: () => { tone(900, 0, 0.3, 0.3, 'sine', 0.3); puff(1600, 0, 0.2, 0.25, 2, 0.4); }, fan: () => { puff(500, 0, 0.9, 0.5, 1.2, 2); tone(95, 0, 0.7, 0.2, 'sawtooth', 1.5); }, shroom: () => { [0, 0.1, 0.2, 0.3].forEach((a, i) => tone(500 + (i % 2) * 160, a, 0.16, 0.2, 'sine', i % 2 ? 0.7 : 1.4)); }, fog: () => { puff(420, 0, 1.1, 0.5, 0.6, 0.7); tone(110, 0, 0.9, 0.3, 'triangle', 0.92); },
  spring: () => { tone(180, 0, 0.32, 0.35, 'square', 3.4); tone(260, 0.05, 0.26, 0.2, 'sine', 3); }, swap: () => { tone(300, 0, 0.26, 0.28, 'sine', 3); tone(900, 0.12, 0.26, 0.28, 'sine', 0.33); puff(1500, 0, 0.3, 0.2, 2, 2); },
  egg: () => { puff(3000, 0, 0.04, 0.6, 2); puff(600, 0.03, 0.14, 0.5, 1, 0.5); tone(200, 0.03, 0.12, 0.3, 'sine', 0.5); }, slime: () => { [0, 0.09, 0.2].forEach((a, i) => { tone(230 - i * 40, a, 0.16, 0.4, 'sine', 0.4); puff(480, a, 0.1, 0.3, 3, 0.5); }); }, balloon: () => { puff(2200, 0, 0.03, 0.8, 0.8); puff(1000, 0.02, 0.4, 0.6, 0.7, 0.4); [0.1, 0.18].forEach((a, i) => tone(420 + i * 160, a, 0.09, 0.18, 'sine', 1.6)); }, fish: () => { puff(1300, 0, 0.06, 0.9, 0.9); tone(260, 0, 0.09, 0.5, 'triangle', 0.5); puff(700, 0.09, 0.12, 0.3, 2, 0.6); }, glitter: () => { [31, 36, 40, 43, 48].forEach((n, i) => tone(N(n), i * 0.05, 0.35, 0.09)); },
  tick: () => tone(N(24), 0, 0.14, 0.3, 'triangle'), go: () => { tone(N(36), 0, 0.4, 0.35, 'triangle'); tone(N(31), 0, 0.4, 0.2, 'triangle'); },
  crack: () => { puff(2600, 0, 0.05, 0.6, 1.4); puff(1500, 0.05, 0.07, 0.6, 1.2); puff(700, 0.11, 0.3, 0.5, 0.9, 0.4); tone(240, 0.05, 0.25, 0.3, 'triangle', 0.4); }, lit: n => tone(N(24 + [0, 2, 4, 7, 9, 12][(n || 0) % 6]), 0, 0.3, 0.2, 'triangle'),
  seen: () => { tone(N(31), 0, 0.1, 0.2, 'square'); tone(N(37), 0.09, 0.28, 0.2, 'square'); puff(900, 0.1, 0.3, 0.45, 1.2, 2.2); tone(150, 0.12, 0.3, 0.35, 'sine', 2.6); },
  steal: () => { [24, 19, 28, 23, 31].forEach((n, i) => tone(N(n), i * 0.07, 0.14, 0.2, 'square')); puff(3200, 0.3, 0.2, 0.25, 2, 0.6); },
  turbo: () => { tone(90, 0, 0.7, 0.35, 'sawtooth', 3.4); puff(400, 0, 0.7, 0.6, 1, 4); }, fuse: () => { puff(5200, 0, 1.15, 0.28, 1.2, 1.3); [0, 0.3, 0.6, 0.8, 0.95, 1.07].forEach(a => tone(1250, a, 0.05, 0.22, 'square', 0.9)); },
  boom: () => { puff(1400, 0, 0.1, 0.9, 0.6); puff(320, 0.01, 0.9, 1, 0.5, 0.35); tone(120, 0, 0.7, 0.8, 'sine', 0.3); tone(330, 0, 0.25, 0.35, 'triangle', 0.4); },
  whoosh: () => { puff(900, 0, 0.5, 0.22, 2, 3.4); }, count: v => { tone(N(24 + Math.round(v * 12)), 0, 0.07, 0.13, 'triangle'); }, last: () => { [0, 0.17].forEach(a => { tone(N(12), a, 0.12, 0.26, 'square', 0.98); tone(N(18), a, 0.12, 0.16, 'square', 0.98); }); }, nomore: () => { [[10, 0], [9, 0.2], [8, 0.4], [7, 0.6]].forEach(([n, a], i) => tone(N(n), a, i > 2 ? 0.6 : 0.17, 0.26, 'sawtooth', i > 2 ? 0.88 : 1)); },
  ooh: () => { [[300, 0], [345, 0.03], [262, 0.05], [410, 0.02]].forEach(([hz, a]) => { tone(hz, a, 0.5, 0.11, 'sawtooth', 0.7); }); puff(700, 0, 0.45, 0.22, 2.4, 0.6); }, plop: () => { tone(420, 0, 0.09, 0.22, 'sine', 0.5); puff(800, 0, 0.06, 0.2, 1, 0.6); },
  drum: () => { for (let i = 0; i < 34; i++) { const a = i * 0.05; puff(230, a, 0.055, 0.14 + i * 0.012, 1.2, 0.8); tone(98, a, 0.05, 0.08 + i * 0.006, 'triangle', 0.9); } puff(4200, 1.75, 0.9, 0.5, 0.6, 0.7); tone(90, 1.75, 0.4, 0.6, 'sine', 0.5); }, dice: () => { [0, 0.09, 0.19, 0.31, 0.46].forEach((a, i) => { tone(520 - i * 40, a, 0.05, 0.3, 'triangle', 0.7); puff(1800, a, 0.03, 0.3, 1.4); }); },
  gotcha: () => { [12, 11, 7].forEach((n, i) => tone(N(n + 12), i * 0.09, 0.16, 0.18, 'square')); }, turn: () => { tone(N(19), 0, 0.12, 0.16, 'triangle'); tone(N(24), 0.09, 0.2, 0.16, 'triangle'); },
  cancel: () => { tone(420, 0, 0.09, 0.2, 'triangle', 0.7); tone(290, 0.07, 0.14, 0.2, 'triangle', 0.7); },
  tap: () => { tone(620, 0, 0.05, 0.2, 'triangle', 0.8); }, no: () => { tone(200, 0, 0.14, 0.25, 'square', 0.7); },
  laugh: () => voice([[430, 0.1, 0.03], [470, 0.1, 0.03], [440, 0.1, 0.03], [400, 0.1, 0.03], [360, 0.14]]), cheer: () => voice([[380, 0.16, 0.02], [660, 0.5]], 0.32, 1200), shock: () => voice([[360, 0.09, 0.02], [720, 0.32]], 0.32, 700), cry: () => voice([[520, 0.3, 0.02], [430, 0.3, 0.02], [340, 0.45]], 0.26, 800),
  throw: () => { puff(600, 0, 0.35, 0.4, 1.6, 3); tone(300, 0, 0.3, 0.12, 'sine', 2.4); }, pie: () => { puff(420, 0, 0.22, 0.8, 0.9, 0.5); tone(170, 0, 0.18, 0.5, 'sine', 0.45); puff(900, 0.12, 0.2, 0.25, 2, 0.5); }, tomato: () => { puff(700, 0, 0.12, 0.8, 1.2, 0.5); tone(240, 0, 0.12, 0.4, 'sine', 0.4); }, flowers: () => { [24, 28, 31].forEach((n, i) => tone(N(n), i * 0.08, 0.3, 0.16, 'triangle')); },
  slow: () => { [0, 0.42, 0.84].forEach(a => { tone(170, a, 0.12, 0.6, 'sine', 0.7); tone(150, a + 0.14, 0.12, 0.4, 'sine', 0.7); }); }, rewind: () => { puff(3200, 0, 0.35, 0.3, 3, 0.3); tone(900, 0, 0.35, 0.15, 'triangle', 0.35); },
  win: () => { [[12, 0], [12, 0.16], [12, 0.32], [16, 0.48], [14, 0.78], [16, 0.94], [19, 1.1], [24, 1.42]].forEach(([n, a]) => { tone(N(n), a, 0.34, 0.2, 'square'); tone(N(n - 12), a, 0.34, 0.26, 'triangle'); tone(N(n + 4), a, 0.3, 0.12, 'triangle'); }); }, star: v => { tone(N(24 + v * 4), 0, 0.35, 0.25, 'triangle'); tone(N(31 + v * 4), 0.05, 0.3, 0.12); },
  angry: () => voice([[130, 0.16, 0.01], [150, 0.14, 0.01], [120, 0.4]], 0.45, 600), love: () => voice([[430, 0.2], [540, 0.45]], 0.24, 700, 'triangle'), sleepy: () => { voice([[260, 0.5], [170, 0.5]], 0.24, 500); }, cheeky: () => voice([[520, 0.13], [430, 0.13], [520, 0.13], [430, 0.24]], 0.28, 1300)
};
export function hear(k, v) { if (ctx && on.sfx && ctx.state === 'running') try { S[k]?.(v ?? 1); } catch { /* sound is never worth a crash */ } }

// ---- the band, see music.js
function play() {
  if (!band || ctx.state !== 'running') return; band.bake(6);
  if (!on.music) { band.next = Math.max(band.next, ctx.currentTime + 0.1); return; }
  if (band.next < ctx.currentTime - 0.3) band.next = ctx.currentTime + 0.05; try { band.run(ctx.currentTime + 0.3); } catch { band.next = ctx.currentTime + 1; }
}
