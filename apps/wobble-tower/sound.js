// Every sound is made here, so there are no audio files. The tunes and the band are in music.js.
import { Band } from './music.js';
import { ITEMS } from './items.js';
let ctx = null, sfx, music, hiss, band = null, tune = 'van', how = {}; const on = { sfx: true, music: true, buzz: true };
const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
export function setOn(k, v) { on[k] = v; if (ctx && k !== 'buzz') (k === 'music' ? music : sfx).gain.setTargetAtTime(v ? (k === 'music' ? 0.17 : 0.9) : 0, ctx.currentTime, 0.05); }
export function setTune(id, mood) { if (id !== tune) { tune = id; band?.play(id); } const k = JSON.stringify(mood); if (k !== JSON.stringify(how)) { how = mood; band?.mood(mood); } }
export function unlock() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); const c = ctx.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 5; c.attack.value = 0.003; c.connect(ctx.destination); sfx = gain(on.sfx ? 0.9 : 0, c); music = gain(on.music ? 0.17 : 0, c);
      hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; band = new Band(ctx, music); band.want = ''; band.play(tune); band.mood(how); band.next = ctx.currentTime + 0.15; setInterval(play, 90);
    } if (ctx.state !== 'running') ctx.resume();
  } catch { ctx = null; }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) ctx?.suspend(); else ctx?.resume(); });
// A buzz in the hand. iPhones can't, so nothing relies on it: there is always a sound and something to see as well.
export const buzz = p => { if (on.buzz) try { navigator.vibrate?.(p); } catch { /* not allowed yet */ } };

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
const run = (L, gap, len, vol, type = 'triangle', at = 0) => L.forEach((n, i) => tone(N(n), at + i * gap, len, vol, type));
// How each thing sounds when it's knocked. k is how hard, from 0 to 1.
const WOOD = (hz, k) => { tone(hz, 0, 0.11, 0.12 + 0.4 * k, 'triangle', 0.6); puff(hz * 5, 0, 0.03, 0.1 + 0.3 * k, 1.4); if (k > 0.4) tone(hz * 0.45, 0, 0.18, 0.4 * k, 'sine', 0.6); }, SOFT = k => { puff(260, 0, 0.16, 0.25 + 0.6 * k, 0.8, 0.5); tone(105, 0, 0.13, 0.4 * k, 'sine', 0.6); }, METAL = (hz, k) => { [1, 2.76, 4.1].forEach((m, i) => tone(hz * m, 0, 0.4 - i * 0.1, (0.05 + 0.16 * k) / (i + 1), 'sine')); tone(110, 0, 0.18, 0.2 + 0.4 * k, 'sine', 0.5); };
const KNOCK = { mattress: k => { SOFT(k); tone(180, 0.03, 0.2, 0.12 * k, 'sine', 1.9); }, table: k => WOOD(310, k), bookcase: k => { WOOD(210, k); if (k > 0.3) WOOD(340, k * 0.4); }, washer: k => METAL(290, k), sofa: SOFT, armchair: SOFT, bathtub: k => METAL(430, k), lamp: k => { WOOD(620, k * 0.6); tone(1900, 0.01, 0.2, 0.05 * k); }, piano: k => { WOOD(130, k); if (k > 0.12) [0, 3, 7, 10, 13].forEach(n => tone(N(n - 7), 0.01 * Math.random(), 0.9, 0.09 * k + 0.02, 'triangle')); }, horse: k => { WOOD(400, k); tone(260, 0.05, 0.16, 0.08, 'triangle', 1.3); }, ball: k => tone(120, 0, 0.24, 0.3 + 0.3 * k, 'sine', 2.2), cat: k => { SOFT(k * 0.5); if (k > 0.25) S.meow(); } };
const S = {
  tap: () => tone(620, 0, 0.05, 0.16, 'triangle', 0.8), go: () => run([12, 19, 24], 0.07, 0.25, 0.18), pick: () => { tone(300, 0, 0.09, 0.3, 'triangle', 1.6); puff(900, 0, 0.08, 0.2, 1.5, 2); }, turn: () => { puff(1200, 0, 0.09, 0.2, 2, 1.8); tone(420, 0.02, 0.06, 0.12, 'triangle', 1.3); },
  drop: () => { puff(1500, 0, 0.2, 0.2, 1.6, 0.35); tone(520, 0, 0.17, 0.1, 'sine', 0.45); }, late: () => tone(N(24), 0, 0.09, 0.2, 'square'), open: () => tone(N(31), 0, 0.12, 0.14, 'triangle'),
  creak: v => { const f = 95 + Math.random() * 60, t = 0.3 + Math.random() * 0.35; let at = 0; for (let i = 0; i < 9; i++) { tone(f * (1 + i * 0.045 * (v + 0.3)), at, 0.045, 0.05 + 0.13 * v, 'sawtooth', 1.1); at += t / 9 * (0.7 + Math.random() * 0.6); } puff(420, 0, t, 0.05 + 0.1 * v, 5, 1.5); },
  crash: () => { puff(300, 0, 1.3, 0.9, 0.5, 0.35); puff(2400, 0, 0.35, 0.5, 0.6, 0.4); [0, 0.08, 0.19, 0.27, 0.41, 0.6, 0.83].forEach((a, i) => { tone(230 - i * 18, a, 0.16, 0.3, 'triangle', 0.6); puff(1300 - i * 120, a, 0.07, 0.35, 1); }); tone(62, 0, 0.9, 0.7, 'sine', 0.6); [31, 27, 34].forEach((n, i) => tone(N(n), 0.95 + i * 0.13, 0.3, 0.06)); }, timber: () => [12, 11, 10, 9].forEach((n, i) => tone(N(n), i * 0.2, i === 3 ? 0.7 : 0.18, 0.16, 'sawtooth', i === 3 ? 0.9 : 1)),
  perfect: v => run([19, 23, 26, 31, 35, 38].map(n => n + Math.min(5, v - 1) * 2).slice(0, 3 + Math.min(3, v)), 0.055, 0.22, 0.15), lead: () => run([12, 16, 19, 24, 19, 24], 0.08, 0.22, 0.16), tock: () => tone(900, 0, 0.03, 0.09, 'triangle'), thump: v => { tone(95, 0, 0.16, 0.5 * v, 'sine', 0.5); puff(420, 0, 0.09, 0.35 * v, 0.8, 0.5); },
  slip: () => tone(700, 0, 0.5, 0.2, 'sine', 0.3), bank: v => run([12, 16, 19, 24, 28, 31].slice(0, 2 + (v || 0)), 0.075, 0.26, 0.17), blame: () => { run([7, 6, 5], 0.17, 0.16, 0.16, 'square'); tone(N(4), 0.51, 0.6, 0.18, 'square', 0.96); }, van: () => { [0, 0.24].forEach(a => { tone(N(5), a, 0.18, 0.16, 'square'); tone(N(9), a, 0.18, 0.16, 'square'); }); puff(120, 0, 1.6, 0.5, 1, 0.6); run([12, 16, 19, 24, 19, 24], 0.11, 0.3, 0.17, 'triangle', 0.6); }, win: () => [[12, 0], [12, 0.16], [12, 0.32], [16, 0.48], [14, 0.78], [16, 0.94], [19, 1.1], [24, 1.42]].forEach(([n, a]) => { tone(N(n), a, 0.34, 0.14, 'square'); tone(N(n - 12), a, 0.34, 0.2, 'triangle'); tone(N(n + 4), a, 0.3, 0.1, 'triangle'); }),
  // sabotage: getting ready, then what happens
  'up-pigeon': () => { WOOD(300, 0.4); S.coo(); }, 'up-gust': () => { puff(300, 0, 0.5, 0.4, 1, 2.4); puff(300, 0.55, 0.5, 0.5, 1, 2.6); }, 'up-smoke': () => { puff(3000, 0, 0.7, 0.18, 2); puff(900, 0.65, 0.3, 0.3, 1.5, 0.5); }, 'up-grease': () => [0, 0.2, 0.42].forEach(a => { tone(240, a, 0.14, 0.25, 'sine', 0.45); puff(700, a, 0.1, 0.25, 3, 0.6); }), 'up-swap': () => { puff(2600, 0, 0.6, 0.14, 6, 1.4); tone(700, 0.6, 0.14, 0.14, 'triangle', 1.6); }, 'up-shoe': () => { tone(190, 0, 0.12, 0.3, 'sine', 2.4); puff(500, 0.55, 0.45, 0.45, 1.6, 3); },
  coo: () => voice([[330, 0.12, 0.03], [390, 0.26, 0.04], [330, 0.2]], 0.24, 620, 'triangle'), pigeon: () => S.coo(), flap: () => [0, 0.07, 0.14].forEach(a => puff(700, a, 0.06, 0.45, 1, 0.6)), shooed: () => { S.flap(); voice([[620, 0.09, 0.02], [700, 0.12]], 0.2, 900, 'triangle'); }, gust: () => { puff(420, 0, 2, 0.75, 1.2, 1.7); puff(900, 0.2, 1.7, 0.3, 2.4, 0.6); }, smoke: () => { puff(240, 0, 0.6, 0.8, 0.7, 0.6); tone(80, 0, 0.3, 0.5, 'sine', 0.6); }, grease: () => { tone(300, 0, 0.3, 0.3, 'sine', 0.4); puff(600, 0.05, 0.25, 0.3, 3, 0.5); }, swap: () => { tone(300, 0, 0.26, 0.2, 'sine', 3); tone(900, 0.12, 0.26, 0.2, 'sine', 0.33); run([24, 28, 31], 0.05, 0.2, 0.1, 'triangle', 0.25); }, shoe: () => { puff(1600, 0, 0.05, 0.8, 1); tone(300, 0, 0.13, 0.5, 'triangle', 0.45); }, meow: () => voice([[640, 0.13], [520, 0.34]], 0.28, 1150),
  // reactions and throws
  'say-laugh': () => voice([[430, 0.1, 0.03], [470, 0.1, 0.03], [440, 0.1, 0.03], [400, 0.1, 0.03], [360, 0.14]]),
  'say-cheer': () => voice([[380, 0.16, 0.02], [660, 0.5]], 0.32, 1200),
  'say-shock': () => voice([[360, 0.09, 0.02], [720, 0.32]], 0.32, 700),
  'say-cry': () => voice([[520, 0.3, 0.02], [430, 0.3, 0.02], [340, 0.45]], 0.26, 800),
  'say-angry': () => voice([[130, 0.16, 0.01], [150, 0.14, 0.01], [120, 0.4]], 0.45, 600),
  'say-love': () => voice([[430, 0.2], [540, 0.45]], 0.24, 700, 'triangle'),
  'say-sleepy': () => { voice([[260, 0.5], [170, 0.5]], 0.24, 500); },
  'say-cheeky': () => voice([[520, 0.13], [430, 0.13], [520, 0.13], [430, 0.24]], 0.28, 1300),
  'hit-pie': () => { puff(420, 0, 0.22, 0.8, 0.9, 0.5); tone(170, 0, 0.18, 0.5, 'sine', 0.45); puff(900, 0.12, 0.2, 0.25, 2, 0.5); },
  'hit-tomato': () => { puff(700, 0, 0.12, 0.8, 1.2, 0.5); tone(240, 0, 0.12, 0.4, 'sine', 0.4); },
  'hit-egg': () => { puff(3000, 0, 0.04, 0.6, 2); puff(600, 0.03, 0.14, 0.5, 1, 0.5); tone(200, 0.03, 0.12, 0.3, 'sine', 0.5); },
  'hit-balloon': () => { puff(2200, 0, 0.03, 0.8, 0.8); puff(1000, 0.02, 0.4, 0.6, 0.7, 0.4); [0.1, 0.18].forEach((a, i) => tone(420 + i * 160, a, 0.09, 0.18, 'sine', 1.6)); },
  'hit-fish': () => { puff(1300, 0, 0.06, 0.9, 0.9); tone(260, 0, 0.09, 0.5, 'triangle', 0.5); puff(700, 0.09, 0.12, 0.3, 2, 0.6); },
  'hit-glitter': () => { [31, 36, 40, 43, 48].forEach((n, i) => tone(N(n), i * 0.05, 0.35, 0.09)); },
  'hit-flowers': () => { [24, 28, 31].forEach((n, i) => tone(N(n), i * 0.08, 0.3, 0.16, 'triangle')); },
  'hit-roll': () => { puff(2600, 0, 0.7, 0.3, 1.4, 0.5); [0, 0.12, 0.24, 0.36].forEach(a => tone(260, a, 0.05, 0.1, 'triangle')); }, 'hit-chicken': () => { voice([[900, 0.1], [1150, 0.5], [760, 0.45]], 0.32, 1700); tone(180, 0, 0.12, 0.4, 'sine', 0.5); }, 'hit-cushion': () => SOFT(0.6), parp: () => { voice([[92, 0.12, 0.01], [118, 0.2], [98, 0.24], [78, 0.3]], 0.6, 420); puff(180, 0, 0.8, 0.3, 1.5, 0.7); }, toss: () => { puff(600, 0, 0.35, 0.3, 1.6, 3); }, catch: () => { WOOD(520, 0.5); run([19, 24], 0.06, 0.16, 0.16); },
  'move-dance': () => run([12, 16, 19, 16, 21, 19], 0.13, 0.16, 0.13, 'square'), 'move-faint': () => { voice([[560, 0.5], [330, 0.3]], 0.24, 900); tone(80, 0.95, 0.2, 0.5, 'sine', 0.6); }, 'move-clap': () => [0, 0.62, 1.24].forEach(a => puff(1500, a, 0.05, 0.6, 1.1)), 'move-wiggle': () => [0, 0.2, 0.4, 0.6].forEach((a, i) => tone(i % 2 ? 330 : 250, a, 0.16, 0.2, 'triangle', i % 2 ? 0.7 : 1.4))
};
let lastKnock = 0;
export function hear(k, v) { if (ctx && on.sfx && ctx.state === 'running') try { S[k]?.(v ?? 1); } catch { /* sound is never worth a crash */ } }
// Two things have touched. Only the loudest few are worth hearing.
export function knock(kind, force) { if (!ctx || !on.sfx || ctx.state !== 'running' || force < 2.5) return; const t = ctx.currentTime; if (t - lastKnock < 0.05) return; lastKnock = t; try { (KNOCK[kind] || KNOCK.table)(Math.min(1, force / 22) * (ITEMS[kind]?.mass > 5 ? 1 : 0.85)); } catch { /* as above */ } }

// ---- the band, see music.js
function play() { if (!band || ctx.state !== 'running') return; band.bake(6); if (!on.music) { band.next = Math.max(band.next, ctx.currentTime + 0.1); return; } if (band.next < ctx.currentTime - 0.3) band.next = ctx.currentTime + 0.05; try { band.run(ctx.currentTime + 0.3); } catch { band.next = ctx.currentTime + 1; } }
export const SOUNDS = Object.keys(S);
export const test = () => ({ ctx, S, KNOCK, band });
