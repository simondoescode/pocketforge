// Where every sound in the game is made. Nothing here is a recording: each sound is built from pulses, noise, plucked strings and ringing
// metal, layer by layer, once, by a worker in the background. While driving, sound.js only has to play the finished result.
import { riff, hugeChord } from './metal.js';
export const SR = 32000;
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dice = seed => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
let R = dice(1); export const setDice = n => { R = dice(n); };
export const between = (a, b) => a + (b - a) * R(), pick = l => l[Math.floor(R() * l.length)];

// ---- building blocks. Each works on a plain list of samples and gives it back.
export const buf = sec => new Float32Array(Math.round(sec * SR));
export const hiss = sec => { const x = buf(sec); for (let i = 0; i < x.length; i++) x[i] = R() * 2 - 1; return x; };
export const gain = (x, k) => { for (let i = 0; i < x.length; i++) x[i] *= k; return x; };
export const drive = (x, k) => { const n = 1 / Math.tanh(k); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * k) * n; return x; };
export const add = (to, x, at = 0, k = 1) => { const o = Math.round(at * SR), n = Math.min(x.length, to.length - o); for (let i = Math.max(0, -o); i < n; i++) to[o + i] += x[i] * k; return to; };
// The filters everyone uses. `to` slides the pitch of the filter over the length of the sound; `st` carries on from an earlier piece.
export function filt(x, type, f, q = 0.7, to = f, st = [0, 0, 0, 0], db = 0) {
  let b0 = 1, b1 = 0, b2 = 0, a1 = 0, a2 = 0, [x1, x2, y1, y2] = st;
  for (let i = 0; i < x.length; i++) {
    if (i % 64 === 0 && (i === 0 || to !== f)) {
      const w = TAU * clamp(f * (to / f) ** (i / x.length), 10, SR * 0.47) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q); let a0 = 1 + al; a1 = -2 * c; a2 = 1 - al;
      if (type === 'low') { b0 = b2 = (1 - c) / 2; b1 = 1 - c; } else if (type === 'high') { b0 = b2 = (1 + c) / 2; b1 = -1 - c; } else if (type === 'band') { b0 = al; b1 = 0; b2 = -al; }
      else if (type === 'peak') { const A = 10 ** (db / 40); b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a2 = 1 - al / A; }
      else { const A = 10 ** (db / 40), s = 2 * Math.sqrt(A) * al; b0 = A * (A + 1 + (A - 1) * c + s); b1 = -2 * A * (A - 1 + (A + 1) * c); b2 = A * (A + 1 + (A - 1) * c - s); a0 = A + 1 - (A - 1) * c + s; a1 = 2 * (A - 1 - (A + 1) * c); a2 = A + 1 - (A - 1) * c - s; }
      b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0;
    }
    const v = x[i], y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y + 1e-20; x[i] = y;
  }
  st[0] = x1; st[1] = x2; st[2] = y1; st[3] = y2; return x;
}
export const peak = (x, f, db, q = 1, st) => filt(x, 'peak', f, q, f, st, db);
// Fade in over `a` seconds, hold for `h`, then die away: `d` is how long it takes to lose about two thirds. The very end is always silent.
export const env = (x, a, d, h = 0) => { const A = a * SR, H = A + h * SR, D = d * SR, n = x.length, F = Math.min(n * 0.2, 0.02 * SR); for (let i = 0; i < n; i++) x[i] *= (i < A ? i / A : i < H ? 1 : Math.exp((H - i) / D)) * Math.min(1, (n - i) / F); return x; };
// A burst of filtered noise, the start of most bangs and whooshes.
export const puff = (sec, type, f, q, a, d, to, h) => env(filt(hiss(sec), type, f, q, to), a, d, h);
// A note. `bend` is where its pitch ends up, as a share of where it began.
export function note(sec, f, shape = 'sine', bend = 1, a = 0.004, d = sec / 3, h = 0, wob = 0, rate = 6) {
  const x = buf(sec); let p = R();
  for (let i = 0; i < x.length; i++) {
    const u = i / x.length, w = f * bend ** u * (1 + (wob ? wob * Math.sin(TAU * rate * i / SR) : 0)) / SR; p += w; if (p >= 1) p -= 1;
    let s; if (shape === 'sine') s = Math.sin(TAU * p); else if (shape === 'tri') s = 1 - 4 * Math.abs(p - 0.5);
    else { const edge = q => q < w ? (q /= w, q + q - q * q - 1) : q > 1 - w ? (q = (q - 1) / w, q * q + q + q + 1) : 0; s = shape === 'saw' ? 2 * p - 1 - edge(p) : (p < 0.5 ? 1 : -1) + edge(p) - edge((p + 0.5) % 1); }
    x[i] = s;
  }
  return env(x, a, d, h);
}
// Something struck: a handful of tones that each ring for their own time.
export function ring(sec, tones) { const x = buf(sec); for (const [f, d, k = 1] of tones) { if (f > SR * 0.46) continue; const c = 2 * Math.cos(TAU * f / SR), e = Math.exp(-1 / (d * SR)); let s1 = 0, s0 = Math.sin(TAU * f / SR), g = k; for (let i = 0; i < x.length; i++) { x[i] += s0 * g; const s = c * s0 - s1; s1 = s0; s0 = s; g *= e; } } return env(x, 0.0006, 1e9); }
// A plucked string: a loop of noise that softens every time it goes round.
function pluck(sec, f, bright = 0.5, hold = 0.996) { const N = Math.round(SR / f - 0.5), l = filt(hiss((N + 1) / SR), 'low', 1200 + bright * 9000).slice(0, N), x = buf(sec); let was = 0; for (let i = 0; i < x.length; i++) { const k = i % N, v = l[k], y = v * (0.5 + bright * 0.35) + was * (0.5 - bright * 0.35); was = v; l[k] = y * hold; x[i] = v; } return env(filt(x, 'high', 60), 0.001, 1e9); }
// Many little sounds scattered over time: rubble, gravel, sparks, applause.
function scatter(sec, n, make, when = R, k = () => between(0.3, 1)) { const x = buf(sec); for (let i = 0; i < n; i++) add(x, make(i), when(i) * sec, k(i)); return x; }
// Make the end run into the beginning, so a sound can go round for ever.
const loop = (x, fade = 0.4) => { const n = Math.round(fade * SR), l = x.length - n, y = x.slice(0, l); for (let i = 0; i < n; i++) { const u = i / n; y[i] = x[i] * Math.sqrt(u) + x[l + i] * Math.sqrt(1 - u); } return y; };
const swell = (x, f) => { for (let i = 0; i < x.length; i++) x[i] *= f(i / x.length); return x; };
// How loud something seems, in LUFS: the loudest four tenths of a second, with the ear's own weighting.
export function loudness(chans) {
  const w = Math.round(0.4 * SR), n = chans[0].length; let e = new Float32Array(Math.ceil(n / 800) + 1);
  for (const c of chans) { const k = filt(filt(c.slice(), 'shelf', 1500, 0.7, 1500, undefined, 4), 'high', 38, 0.5); for (let i = 0; i < n; i++) e[i / 800 | 0] += k[i] * k[i]; }
  const m = w / 800; let s = 0, top = 0; for (let i = 0; i < e.length; i++) { s += e[i] - (i >= m ? e[i - m] : 0); top = Math.max(top, s); } return 10 * Math.log10(top * (chans.length > 1 ? 1 : 2) / w + 1e-12) - 0.69;
}
// Bring a sound to its loudness in the mix. Peaks that would go over are rounded off rather than cut.
export function level(x, lufs) { const c = Array.isArray(x) ? x : [x]; for (let t = 0; t < 2; t++) { const k = 10 ** ((lufs - loudness(c)) / 20); for (const y of c) for (let i = 0; i < y.length; i++) { const v = y[i] * k, a = Math.abs(v); y[i] = a < 0.6 ? v : Math.sign(v) * (0.6 + 0.35 * Math.tanh((a - 0.6) / 0.35)); } } return x; }

// ---- engines. One full turn of the engine is a row of cylinders firing into the exhaust. Each kind of car has its own row, pipes and habits.
// cyl: cylinders · red: the fastest it turns · slow: ticking over, as a share of that · side: which exhaust each cylinder uses · odd: how unlike each other the cylinders are
// pipe: length of the exhaust, in thousandths of a second · grit · air: noise of the intake · clack: diesel knock · whine: gears · body: [where it resonates, how much]
export const MOTORS = {
  City: { cyl: 4, red: 6800, slow: 0.15, odd: 0.12, pipe: [5.2], grit: 1.6, air: 0.3, clack: 0.1, whine: 0.05, body: [[310, 5], [880, 5], [2100, 4]], gears: 5, shift: 0.2, pops: 0.15 },
  Classic: { cyl: 4, red: 5400, slow: 0.16, odd: 0.35, pipe: [7.1], grit: 1.9, air: 0.25, clack: 0.35, whine: 0.08, body: [[260, 6], [640, 5], [1500, 4]], gears: 4, shift: 0.32, pops: 0.35 },
  Muscle: { cyl: 8, red: 6200, slow: 0.13, odd: 0.25, side: [0, 1, 0, 0, 1, 0, 1, 1], pipe: [6.2, 7.4], grit: 2.6, air: 0.3, clack: 0.1, whine: 0.04, body: [[240, 6], [560, 6], [1300, 4]], gears: 4, shift: 0.26, pops: 0.6 },
  Sports: { cyl: 6, red: 7800, slow: 0.13, odd: 0.1, side: [0, 1, 0, 1, 0, 1], pipe: [3.9, 4.4], grit: 2.1, air: 0.4, clack: 0, whine: 0.06, body: [[420, 5], [1100, 6], [2700, 5]], gears: 6, shift: 0.13, pops: 0.5 },
  Street: { cyl: 4, red: 7600, slow: 0.14, odd: 0.2, pipe: [4.3], grit: 2.8, air: 0.5, clack: 0, whine: 0.03, body: [[350, 6], [900, 5], [2400, 5]], gears: 6, shift: 0.16, pops: 0.9, turbo: 1 },
  Super: { cyl: 10, red: 8800, slow: 0.12, odd: 0.14, side: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1], pipe: [2.9, 3.2], grit: 2.4, air: 0.45, clack: 0, whine: 0.08, body: [[520, 5], [1400, 6], [3300, 4]], gears: 7, shift: 0.07, pops: 0.7 },
  Racer: { cyl: 10, red: 11000, slow: 0.16, odd: 0.06, side: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1], pipe: [2.1, 2.3], grit: 2.9, air: 0.5, clack: 0, whine: 0.3, body: [[760, 5], [1900, 6], [3900, 4]], gears: 7, shift: 0.05, pops: 0.6 },
  Truck: { cyl: 6, red: 3300, slow: 0.2, odd: 0.18, pipe: [8.3], grit: 2, air: 0.45, clack: 0.9, whine: 0.12, body: [[220, 6], [520, 5], [1700, 5]], gears: 6, shift: 0.36, pops: 0, turbo: 0.8, brakes: 1 },
  'Off-road': { cyl: 6, red: 4800, slow: 0.16, odd: 0.25, pipe: [6.8], grit: 2.2, air: 0.4, clack: 0.5, whine: 0.18, body: [[260, 6], [610, 5], [1600, 4]], gears: 5, shift: 0.28, pops: 0.25, turbo: 0.4 },
  Monster: { cyl: 8, red: 6000, slow: 0.12, odd: 0.55, side: [0, 1, 0, 0, 1, 0, 1, 1], pipe: [5, 5.8], grit: 3.4, air: 0.35, clack: 0.15, whine: 0.35, body: [[230, 6], [480, 6], [1250, 6], [2600, 3]], gears: 3, shift: 0.3, pops: 0.8 },
};
export const STEPS = [0, 0.3, 0.5, 0.74, 1];     // engine speeds with a loop of their own; the first one is ticking over
export const stepAt = (m, i) => STEPS[i] || m.slow;
function engine(m, at, push) {
  const rpm = m.red * at, turn = 120 / rpm, turns = Math.max(8, Math.ceil(0.75 / turn)), n = Math.round(turns * turn * SR), T1 = n / turns, sides = m.pipe.length, pipes = m.pipe.map(() => new Float32Array(n)), tick = new Float32Array(n), breath = new Float32Array(n), like = Array.from({ length: m.cyl }, () => [1 + (R() - 0.5) * (0.35 + m.odd * 2.2), (R() - 0.5) * (0.012 + m.odd * 0.05), between(0.75, 1.5)]);
  const gap = T1 / m.cyl, rise = SR * 0.00008 + gap * (push ? 0.018 : 0.045), len = Math.min(n, Math.round(rise * 24));
  for (let t = 0; t < turns; t++) for (let c = 0; c < m.cyl; c++) {
    const from = Math.round((t + c / m.cyl + like[c][1] / m.cyl * 4) * T1 + n) % n, k = like[c][0] * (1 + (R() - 0.5) * (push ? 0.12 : 0.3 + m.odd * 0.5)), p = pipes[m.side ? m.side[c] : 0];
    for (let i = 0; i < len; i++) { const u = i / rise / like[c][2], e = u * Math.exp(1 - u), v = (e - 0.28 * (u / 3.2) * Math.exp(1 - u / 3.2)) * k, j = (from + i) % n; p[j] += v * (1 + (R() - 0.5) * 0.5); breath[j] += e * k; }
    if (m.clack) for (let i = 0; i < 260; i++) tick[(from + i) % n] += (R() * 2 - 1) * Math.exp(-i / 45) * k;
  }
  const x = new Float32Array(n);
  pipes.forEach((p, b) => {                                                  // down the pipe and back, upside down each time, until it settles
    const D = Math.max(2, Math.round(m.pipe[b] * 0.001 * SR)), back = new Float32Array(D); let lp = 0, w = 0; const keep = push ? 0.62 : 0.5;
    for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) { lp += (back[w] - lp) * 0.55; const y = p[i] - lp * keep; back[w] = y; w = (w + 1) % D; if (r === 2) x[i] += y / sides; }
  });
  const twice = (f, ...a) => { const st = [0, 0, 0, 0]; f(x.slice(), ...a, st); return f(x, ...a, st); };     // go round once to warm the filter up, so the join is clean
  let top = 0; for (const v of x) top = Math.max(top, Math.abs(v)); gain(x, 1 / top);
  const air = filt(hiss(n / SR), 'band', 700 + at * 1500, 0.7); for (let i = 0; i < n; i++) x[i] += air[i] * m.air * (push ? 1 : 0.35) * (0.25 + Math.min(1.5, breath[i])) * (0.35 + at * 0.65);
  if (m.clack) { filt(tick, 'band', 2300, 1.6); for (let i = 0; i < n; i++) x[i] += tick[i] * m.clack * (push ? 1.2 : 0.8) * (1.15 - at * 0.7); }
  for (const [f, db] of m.body) twice((y, st) => peak(y, f, db, 1.1, st));
  drive(x, push ? m.grit * (0.8 + at * 0.5) : m.grit * 0.45);
  if (m.whine) for (const [q, k] of [[5.35, 1], [8.1, 0.5]]) { const w = Math.round(turns * 2 * q * 1.7) * TAU / n; for (let i = 0; i < n; i++) x[i] += Math.sin(w * i) * m.whine * k * at * (push ? 0.5 : 0.7); }
  twice((y, st) => filt(y, 'low', push ? 2600 + at * 5200 : 1300 + at * 2400, 0.8, undefined, st)); twice((y, st) => filt(y, 'high', 75, 0.7, undefined, st));
  twice((y, st) => filt(y, 'shelf', 700, 0.7, 700, st, 5));                   // small speakers can't play the deep part, so the bite has to carry it
  return level(x, -20);
}

// ---- voices. A crowd is many people at once, each with a throat (a buzz) and a mouth (three filters, for the vowel).
const VOWEL = { ah: [[760, 1], [1200, 0.6], [2600, 0.3]], eh: [[560, 1], [1800, 0.55], [2500, 0.35]], oo: [[330, 1], [800, 0.35], [2300, 0.08]], ee: [[300, 1], [2250, 0.5], [3000, 0.35]], oh: [[480, 1], [880, 0.6], [2500, 0.15]] };
function shout(sec, vowel, f, bend, a, d, h) { const v = note(sec, f, 'saw', bend, a, d, h, 0.012, between(4, 7)); add(v, puff(sec, 'band', 1500, 0.6, a, d, 1500, h), 0, 0.25); const x = buf(sec), k = f > 230 ? 1.17 : 1; for (const [q, g] of VOWEL[vowel]) add(x, filt(v.slice(), 'band', q * k * between(0.94, 1.06), 7), 0, g * 3); return x; }
function crowd(sec, n, how) { const c = [buf(sec), buf(sec)]; for (let i = 0; i < n; i++) { const [at, x, k] = how(i), p = R(), far = between(0.5, 1); add(c[0], x, at, k * Math.sqrt(1 - p) * far); add(c[1], x, at + 0.0004 * (p - 0.5), k * Math.sqrt(p) * far); } return c.map(x => filt(x, 'low', 5200, 0.6)); }
const claps = (c, sec, rate, k) => c.forEach(x => add(x, scatter(sec, Math.round(sec * rate), () => puff(0.03, 'band', between(900, 2300), 1.6, 0.0005, 0.006), R, () => between(0.2, 1) * k)));

// ---- the shorter sounds. Each entry: [how loud, how many versions, how to make it]. The loudness is the mix, from quiet clicks
// to the one explosion. A number before the last part takes that much bass away, because a tablet's speaker can't play it and it only uses up room.
const bits = (sec, n, lo, hi, q = 3, early = 1.7) => scatter(sec, n, () => puff(0.05, 'band', between(lo, hi), q, 0.0004, between(0.004, 0.014)), () => R() ** early * 0.92);
const crack = (x, at, n, f, d, k) => { for (let i = 0; i < n; i++) { const g = between(0.7, 1.5) * f; add(x, ring(0.12, [[g, d, 1], [g * 1.7, d * 0.6, 0.6], [g * 2.9, d * 0.4, 0.35]]), at + R() * 0.16 * (n > 1), k * between(0.5, 1)); } return x; };
const SHOTS = {
  // the voice of the game: an engine flat out with an animal in it. "RAWR."
  roar: [-13, 3, 5, () => {
    const sec = 1.7, x = buf(sec), g = buf(sec), top = between(150, 175); let p = 0, q = 0, k = 1; for (let i = 0; i < x.length; i++) { const t = i / SR, u = t / sec, f = 46 + top * Math.min(1, t / 0.42) ** 0.7 * (u < 0.45 ? 1 : 1 - 0.55 * (u - 0.45) / 0.55); p += f / SR; if (p >= 1) { p -= 1; k = 0.7 + R() * 0.6; } x[i] = k * Math.exp(-p * 9) * 1.6 - 0.25 + (R() - 0.5) * 0.3 * Math.exp(-p * 5); q = (q + f * 0.5 / SR) % 1; g[i] = (2 * q - 1) * (0.6 + 0.4 * Math.sin(TAU * 27 * t)) + (R() - 0.5) * 0.9; }
    drive(peak(peak(x, 260, 7), 620, 7), 3.2); const v = buf(sec); for (const [f, to, a, w] of [[380, 720, 1, 5], [900, 1250, 0.8, 6], [2400, 2700, 0.4, 5]]) add(v, filt(g.slice(), 'band', f, w, to), 0, a * 3); drive(v, 4); add(x, v, 0, 0.75); return filt(env(x, 0.03, 0.34, 0.75), 'low', 6000, 0.7); }],
  growl: [-12, 2, 5, () => { const sec = 1.5, g = buf(sec); let q = 0, w = 0; for (let i = 0; i < g.length; i++) { const t = i / SR, f = 88 - 30 * t + 5 * Math.sin(TAU * 7 * t); q += f / SR; if (q >= 1) { q -= 1; w = R(); } g[i] = (2 * q - 1) * (0.55 + 0.45 * w) + (R() - 0.5) * 1.1; } const v = buf(sec); for (const [f, to, a, w2] of [[330, 760, 1, 4], [820, 1300, 0.9, 5], [2300, 2650, 0.55, 5], [3400, 3500, 0.3, 5]]) add(v, filt(g.slice(), 'band', f, w2, to), 0, a * 3); return env(drive(v, 5), 0.05, 0.28, 0.6); }],
  chord: [-13, 1, () => hugeChord()], charge: [-17, 1, () => { const x = add(note(0.8, 220, 'saw', 4, 0.02, 0.2, 0.3, 0.03, 13), note(0.8, 331, 'saw', 4, 0.02, 0.2, 0.3, 0.03, 13), 0, 0.6); return filt(x, 'low', 700, 2, 5000); }],
  // A coin: a clink of metal, then two bright notes, the second left to ring.
  coin: [-17, 1, () => { const x = buf(0.95); add(x, puff(0.02, 'high', 5200, 0.8, 0.0003, 0.004), 0, 0.5); add(x, ring(0.12, [[987.8, 0.05], [1975.5, 0.04, 0.5], [5320, 0.012, 0.35], [7410, 0.009, 0.22]]), 0, 0.9); add(x, ring(0.85, [[1318.5, 0.2], [2637, 0.15, 0.55], [3955, 0.09, 0.3], [5274, 0.06, 0.16], [7120, 0.02, 0.2]]), 0.07, 1); return add(x, note(0.3, 659, 'sine', 1, 0.002, 0.09), 0.07, 0.4); }],
  // The road and what lives beside it.
  grind: [-16, 2, () => { const x = buf(0.7); for (let i = 0; i < 4; i++) add(x, filt(puff(0.6, 'band', between(1400, 2600), 3, 0.01, 0.16, between(900, 1500)), 'band', between(1500, 3300), 6), i * 0.03, 1.6); add(x, ring(0.4, [[between(480, 620), 0.05], [1510, 0.05, 0.6], [2730, 0.03, 0.5]]), 0, 0.7); return add(x, bits(0.6, 22, 3000, 8000, 4), 0.02, 0.6); }],
  radio: [-21, 3, () => { const x = buf(1.15), v = note(0.72, between(120, 165), 'saw', between(0.85, 1.1), 0.02, 0.1, 0.55, 0.03, 6), talk = buf(0.72); let at = 0; while (at < 0.6) { const d = between(0.07, 0.15), [f, g] = pick([[620, 1250], [420, 1900], [760, 1150], [340, 2200]]), n = Math.round(d * SR), o = Math.round(at * SR), a = v.slice(o, o + n); add(talk, env(filt(a.slice(), 'band', f, 5), 0.01, 0.03, d * 0.6), at, 2); add(talk, env(filt(a, 'band', g, 6), 0.01, 0.03, d * 0.6), at, 1.6); at += d + (R() < 0.25 ? 0.05 : 0.005); } add(x, puff(0.07, 'band', 2600, 0.8, 0.001, 0.03), 0, 0.8); add(x, talk, 0.09, 1.6); add(x, puff(0.72, 'band', 2200, 0.6, 0.01, 0.1, 2200, 0.6), 0.09, 0.12); add(x, puff(0.16, 'band', 2900, 0.8, 0.002, 0.04, 2900, 0.07), 0.84, 0.9); return filt(filt(drive(x, 4), 'high', 450, 0.8), 'low', 3300, 0.9); }],
  // Turning a radio's dial: a click, static that swells and thins, whistles sliding past, and scraps of other stations.
  tuning: [-19, 1, () => {
    const sec = 1.5, x = buf(sec), s = hiss(sec); filt(s, 'band', 1100, 0.6, 3000); swell(s, u => 0.5 + 0.5 * Math.abs(Math.sin(u * 8.5 + Math.sin(u * 23)))); add(x, s, 0, 0.75); add(x, puff(0.05, 'high', 2200, 0.7, 0.0005, 0.008), 0, 1);
    for (const [at, f, to, d] of [[0.06, 2600, 0.22, 0.34], [0.46, 420, 6, 0.32], [0.9, 3000, 0.16, 0.42]]) add(x, note(d + 0.05, f, 'sine', to, 0.03, 0.05, d * 0.7, 0.01, 31), at, 0.34);
    for (const [at, d, chord] of [[0.2, 0.2, [330, 415, 494]], [0.72, 0.17, [262, 392, 523]]]) for (const f of chord) add(x, filt(note(d + 0.04, f, 'saw', 1, 0.01, 0.03, d), 'band', 1300, 0.8), at, 0.6);
    const v = note(0.3, 140, 'saw', 1.15, 0.01, 0.05, 0.22, 0.04, 7); add(x, filt(v.slice(), 'band', 640, 5, 420), 0.42, 1.6); add(x, filt(v, 'band', 1300, 6, 2100), 0.42, 1.3);
    return env(filt(filt(drive(x, 2), 'high', 320, 0.8), 'low', 4200, 0.8), 0.01, 0.07, 1.27); }],
  whistle: [-17, 1, () => { const x = buf(2.2); for (const f of [311, 370, 415, 494, 622]) { add(x, note(0.65, f, 'saw', 1, 0.04, 0.09, 0.48), 0, 0.4); add(x, note(1.3, f, 'saw', 0.985, 0.04, 0.16, 0.95), 0.75, 0.4); } drive(x, 2); filt(x, 'low', 2600, 0.9); return add(x, puff(2.1, 'band', 2300, 0.6, 0.05, 0.2, 2300, 1.7), 0, 0.12); }],
  moo: [-19, 2, () => { const sec = 1.5, v = buf(sec), base = between(105, 135); let p = 0; for (let i = 0; i < v.length; i++) { const u = i / v.length, f = base * (0.8 + 0.55 * Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 0.8); p = (p + f / SR) % 1; v[i] = 2 * p - 1 + (R() - 0.5) * 0.3; } const x = filt(v.slice(), 'band', 300, 3, 620); add(x, filt(v.slice(), 'band', 700, 4, 1050), 0, 0.8); add(x, filt(v, 'band', 2300, 4), 0, 0.2); return env(drive(x, 2), 0.09, 0.22, 0.8); }],
  cowbell: [-24, 2, () => scatter(1.2, 5, () => ring(0.4, [[between(610, 690), 0.07], [between(930, 990), 0.06, 0.7], [2210, 0.03, 0.4]]), () => R() * 0.75)],
  gull: [-23, 3, () => { const x = buf(1.7), n = 2 + Math.floor(R() * 3), f = between(1050, 1300); for (let i = 0; i < n; i++) { const d = i ? 0.24 : 0.5, y = note(d + 0.1, f * between(0.95, 1.1), 'saw', 0.72, 0.025, 0.06, d * 0.6, 0.02, 24); add(x, filt(y, 'band', 2300, 1.4), i ? 0.35 + i * 0.29 : 0, i ? 0.8 : 1); } return x; }],
  hawk: [-23, 2, () => { const x = note(1.4, between(2500, 2900), 'saw', 0.62, 0.03, 0.3, 0.6, 0.02, 31); add(x, puff(1.4, 'band', 3600, 1.6, 0.04, 0.3, 2100, 0.5), 0, 0.5); return filt(x, 'band', 2700, 1); }],
  howl: [-22, 2, () => { const x = buf(2.6); for (const [at, f, d] of [[0, between(330, 370), 2.1], [0.45, between(415, 460), 1.8]]) { let a = 0; const y = buf(d); for (let i = 0; i < y.length; i++) { const u = i / y.length, g = f * (0.72 + 0.42 * Math.min(1, u * 4) - 0.22 * Math.max(0, u - 0.6) * 2.5) * (1 + 0.012 * Math.sin(TAU * 5 * u * d)); a += TAU * g / SR; y[i] = Math.sin(a) + 0.35 * Math.sin(2 * a) + 0.12 * Math.sin(3 * a); } add(x, env(y, 0.18, 0.35, d * 0.55), at, at ? 0.6 : 1); } return x; }],
  lava: [-20, 2, () => { const x = buf(1.6); add(x, drive(puff(1.5, 'low', 300, 1, 0.05, 0.35, 700), 3)); for (let i = 0; i < 7; i++) add(x, note(0.16, between(140, 300), 'sine', between(1.8, 2.8), 0.004, 0.04), R() * 1.2, between(0.4, 0.9)); return x; }],
  splash: [-19, 2, () => add(puff(1.1, 'band', 900, 0.5, 0.01, 0.22, 2600), scatter(1, 26, () => note(0.06, between(700, 1900), 'sine', 1.6, 0.002, 0.014), () => 0.05 + R() * 0.7), 0, 0.5)],
  bubble: [-22, 3, () => add(note(0.12, between(480, 560), 'sine', 2.3, 0.002, 0.022), puff(0.02, 'high', 3000, 0.7, 0.0003, 0.003), 0, 0.5)],
  // menus
  tap: [-25, 2, () => add(ring(0.09, [[1250, 0.018], [2480, 0.009, 0.5]]), puff(0.02, 'high', 3500, 0.7, 0.0003, 0.003), 0, 0.35)],
  back: [-26, 1, () => { const x = ring(0.14, [[980, 0.02]]); return add(x, ring(0.09, [[700, 0.024]]), 0.045); }],
  on: [-24, 1, () => { const x = add(buf(0.22), ring(0.1, [[880, 0.03], [1760, 0.015, 0.4]])); return add(x, ring(0.14, [[1320, 0.04], [2640, 0.02, 0.4]]), 0.06); }],
  off: [-25, 1, () => { const x = add(buf(0.22), ring(0.1, [[1320, 0.03], [2640, 0.012, 0.4]])); return add(x, ring(0.14, [[880, 0.04], [1760, 0.015, 0.4]]), 0.06); }],
  no: [-24, 1, 9, () => { const f = () => filt(note(0.12, 185, 'square', 0.94, 0.003, 0.05, 0.04), 'low', 1500, 1); return add(add(buf(0.27), f()), f(), 0.12); }],
  count: [-31, 1, () => ring(0.05, [[1900, 0.008], [3300, 0.005, 0.5]])],
  sweep: [-24, 1, () => { const x = puff(0.7, 'band', 350, 0.9, 0.22, 0.14, 4200); return add(x, puff(0.35, 'low', 160, 0.8, 0.01, 0.08), 0.3, 2.4); }],
  medal: [-17, 1, () => { const x = ring(1.1, [[523, 0.3], [1046, 0.35, 0.7], [1571, 0.22, 0.5], [2630, 0.16, 0.35], [4180, 0.1, 0.2]]); add(x, note(0.25, 170, 'sine', 0.4, 0.002, 0.06), 0, 1.6); return add(x, puff(0.12, 'high', 4000, 0.7, 0.0005, 0.03), 0, 0.5); }],
  // starting lights and flags
  light: [-20, 1, () => add(filt(note(0.3, 440, 'square', 1, 0.003, 0.05, 0.12), 'low', 2600, 1), puff(0.05, 'low', 260, 0.8, 0.0005, 0.02), 0, 1.4)],
  green: [-17, 1, () => { const x = buf(0.9); for (const f of [880, 884, 1320]) add(x, filt(note(0.9, f, 'square', 1, 0.003, 0.18, 0.28), 'low', 4200, 1), 0, 0.5); return x; }],
  // knocks
  thump: [-15, 2, 7, () => { const x = note(0.4, 125, 'sine', 0.42, 0.002, 0.07); drive(x, 2.4); add(x, puff(0.25, 'low', 420, 0.9, 0.001, 0.035), 0, 2.2); return add(x, puff(0.06, 'band', 1300, 0.8, 0.0005, 0.012), 0, 0.9); }],
  spring: [-24, 2, () => { const x = puff(0.3, 'band', 900, 2.5, 0.004, 0.05, 420); add(x, ring(0.3, [[between(330, 390), 0.05], [between(780, 900), 0.035, 0.6]]), 0.015, 0.6); return add(x, note(0.16, between(1150, 1500), 'saw', 0.72, 0.03, 0.03), 0.07, 0.035); }],
  rattle: [-26, 3, () => scatter(0.42, 13, () => ring(0.07, [[between(900, 1500), 0.012], [between(2200, 3800), 0.008, 0.7]]), () => R() ** 1.6 * 0.8)],
  hitTar: [-20, 2, () => { const x = puff(0.22, 'band', 520, 0.7, 0.0007, 0.035); return add(x, puff(0.2, 'band', between(1200, 1500), 5, 0.006, 0.05, 900), 0.01, 0.9); }],
  bump: [-20, 2, 6, () => add(add(buf(0.4), note(0.2, 150, 'sine', 0.6, 0.002, 0.04)), ring(0.3, [[between(420, 480), 0.04], [1130, 0.02, 0.6]]), 0.004, 0.7)],
  crunch: [-14, 3, () => { const x = buf(0.9); add(x, drive(puff(0.4, 'low', 900, 0.8, 0.0008, 0.07, 300), 3)); for (let i = 0; i < 9; i++) { const f = between(260, 1500); add(x, ring(0.25, [[f, 0.04], [f * 1.53, 0.03, 0.7], [f * 2.77, 0.02, 0.5]]), R() ** 1.5 * 0.3, 0.5); } return add(x, bits(0.7, 30, 2800, 8000, 4), 0.06, 0.7); }],
  boom: [-9.5, 2, 11, () => {
    const x = buf(3.2), low = note(1.6, 74, 'sine', 0.42, 0.003, 0.32); add(x, drive(low, 3.4), 0, 1.1); add(x, drive(puff(1.4, 'low', 1300, 0.7, 0.001, 0.2, 160), 4), 0, 1); add(x, puff(0.09, 'high', 1500, 0.6, 0.0004, 0.018), 0, 1.2);
    add(x, drive(puff(3, 'low', 420, 0.6, 0.06, 0.65, 120), 2.2), 0.04, 0.6); add(x, puff(2.2, 'band', 900, 0.5, 0.05, 0.5, 350), 0.05, 0.7); return add(x, bits(2.6, 64, 700, 5200, 4, 1.2), 0.35, 0.55); }],
  smash: [-15, 3, () => { const x = buf(0.8); add(x, puff(0.14, 'low', 900, 0.8, 0.0006, 0.028), 0, 1.6); crack(x, 0, 11, 380, 0.035, 0.6); crack(x, 0.12, 7, 620, 0.025, 0.35); return add(x, bits(0.65, 22, 1200, 4600, 3), 0.06, 0.5); }],
  boing: [-16, 1, 9, () => { const x = buf(0.8); add(x, note(0.75, 150, 'tri', 2.6, 0.003, 0.17, 0, 0.09, 17)); add(x, note(0.6, 300, 'saw', 2.5, 0.003, 0.1, 0, 0.09, 17), 0, 0.25); return add(x, puff(0.1, 'low', 500, 0.8, 0.001, 0.03), 0, 1.2); }],
  // a storm, and a pine coming down
  thunder: [-15, 2, 8, () => { const x = buf(3.6); add(x, bits(0.5, 26, 900, 5200, 3, 0.4), 0, 0.5); for (let i = 0; i < 6; i++) add(x, drive(puff(1.8, 'low', between(260, 700), 0.8, 0.02, between(0.2, 0.5), 140), 3), i * 0.17 * between(0.7, 1.3), 1 - i * 0.12); return add(x, puff(3.4, 'band', 480, 0.6, 0.3, 0.8, 220), 0.1, 0.8); }],
  timber: [-15, 2, () => { const x = buf(1.7); for (let i = 0; i < 9; i++) crack(x, 0.5 * (i / 9) ** 0.7, 1.4 + i * 0.25, between(260, 700), 0.03, 0.6); add(x, puff(0.9, 'band', 700, 0.7, 0.35, 0.2, 2200), 0.35, 0.6); add(x, puff(0.7, 'low', 700, 0.8, 0.002, 0.12, 200), 1.02, 2.2); return add(x, bits(0.5, 20, 900, 4200, 3), 1.05, 0.4); }],
  // rushes of air and fire
  jump: [-20, 3, () => add(puff(0.8, 'band', between(420, 560), 0.8, 0.09, 0.2, 1900), crack(buf(0.2), 0, 2, 300, 0.03, 0.5), 0, 0.6)],
  whoosh: [-21, 3, () => puff(0.6, 'band', between(600, 900), 1, 0.12, 0.12, 2300)],
  boost: [-15, 1, () => { const x = puff(1.1, 'band', 500, 0.8, 0.02, 0.32, 3300); add(x, filt(note(0.8, 140, 'saw', 3.4, 0.01, 0.24), 'low', 1800, 1.5), 0, 0.5); return add(x, puff(0.2, 'low', 500, 0.8, 0.001, 0.05), 0, 1.5); }],
  nitro: [-12, 1, 11, () => { const x = buf(1.3); add(x, puff(0.08, 'high', 900, 0.6, 0.0004, 0.018), 0, 1.3); add(x, drive(puff(1.2, 'low', 380, 0.8, 0.004, 0.24, 2600), 3), 0.02); add(x, drive(note(0.7, 60, 'sine', 1.9, 0.003, 0.17), 3), 0, 0.9); return add(x, filt(note(1.1, 260, 'saw', 5, 0.05, 0.25), 'band', 1500, 1.4, 3800), 0, 0.5); }],
  spent: [-23, 1, () => add(puff(0.8, 'high', 2500, 0.7, 0.01, 0.16), puff(0.3, 'band', 420, 1, 0.004, 0.06), 0, 0.9)],
  // the gumball machine: a toothed wheel, hard sweets knocking about in glass, one of them rolling down two rails, and its shell cracking
  shutter: [-17, 1, () => { const x = buf(0.55), tick = (f, d) => add(ring(0.05, [[f, 0.007], [f * 2.3, 0.004, 0.6]]), puff(0.05, 'high', 2200, 0.7, 0.0004, d)); add(x, tick(1500, 0.012), 0.005); add(x, puff(0.2, 'high', 900, 0.6, 0.002, 0.06), 0.012, 0.5); add(x, tick(1050, 0.016), 0.085, 0.8); return add(x, ring(0.4, [[5200, 0.2, 0.05], [5236, 0.16, 0.04]]), 0.1, 0.5); }],
  ratchet: [-19, 1, () => { const x = buf(0.5); for (let i = 0; i < 7; i++) add(x, add(ring(0.08, [[between(820, 900), 0.014], [2150, 0.009, 0.7], [3900, 0.005, 0.4]]), puff(0.03, 'low', 800, 0.8, 0.0004, 0.007)), 0.01 + i * 0.038, 0.55 + i * 0.05); return add(x, ring(0.2, [[430, 0.04], [1290, 0.03, 0.6], [2700, 0.015, 0.4]]), 0.29, 1.3); }],
  gums: [-24, 3, () => scatter(0.5, 16, () => ring(0.06, [[between(1500, 2500), 0.007], [between(3200, 4700), 0.005, 0.6]]), () => R() ** 1.4 * 0.8)],
  marble: [-21, 1, () => { const sec = 1.85, x = buf(sec), s = filt(filt(hiss(sec), 'band', 520, 2.2, 1500), 'high', 260, 0.7); for (let i = 0; i < s.length; i++) { const u = i / s.length; s[i] *= Math.min(1, u * 12) * Math.min(1, (1 - u) * 14) * (0.35 + 0.65 * u) * (0.72 + 0.28 * Math.sin(TAU * (6 * u + 13 * u * u))); } add(x, s, 0, 1.6); for (let i = 0; i < 26; i++) { const u = i / 26, k = (-0.45 + Math.sqrt(0.2025 + 2.2 * u)) / 1.1; add(x, ring(0.05, [[between(1500, 1700) + u * 500, 0.008], [3600, 0.005, 0.5]]), k * 1.72, 0.3 + u * 0.25); } return x; }],
  shell: [-17, 2, () => { const x = buf(0.5); crack(x, 0, 9, 900, 0.012, 0.09); add(x, puff(0.05, 'high', 2600, 0.7, 0.0003, 0.008), 0, 1.4); add(x, note(0.12, 260, 'sine', 0.5, 0.001, 0.03), 0, 1.1); return add(x, bits(0.4, 12, 2200, 6200, 4), 0.05, 0.35); }],
  // machines
  pops: [-17, 5, 7, () => { const x = buf(0.4), n = 1 + Math.floor(R() * 3); for (let i = 0; i < n; i++) { const t = i * between(0.04, 0.09), k = between(0.5, 1); add(x, drive(puff(0.12, 'low', between(900, 2000), 1.2, 0.0004, 0.014), 5), t, k); add(x, note(0.09, between(170, 260), 'sine', 0.5, 0.001, 0.02), t, k); } return x; }],
  gear: [-27, 2, () => add(ring(0.12, [[between(560, 660), 0.014], [1500, 0.008, 0.6]]), puff(0.05, 'low', 500, 0.8, 0.0006, 0.012), 0, 1)],
  sneeze: [-21, 2, () => { const x = puff(0.5, 'band', 3200, 1.2, 0.006, 0.1, 1300); for (let i = 0; i < x.length; i++) x[i] *= 0.55 + 0.45 * Math.sin(TAU * between(27, 31) * i / SR); return x; }],
  brakes: [-22, 1, () => add(puff(0.9, 'high', 2200, 0.6, 0.004, 0.2), puff(0.2, 'band', 700, 1, 0.002, 0.04), 0, 0.8)],
  start: [-20, 1, () => { const x = buf(0.62); for (let i = 0; i < 5; i++) { add(x, filt(note(0.1, 96 + i * 5, 'saw', 1.25, 0.006, 0.05), 'band', 640, 0.8), i * 0.095, 1.2); add(x, puff(0.07, 'band', 1500, 1, 0.003, 0.016), i * 0.095, 0.7); } return x; }],
  gun: [-19, 1, () => { const x = buf(0.95), n = 17; for (let i = 0; i < n; i++) add(x, add(ring(0.06, [[between(1150, 1250), 0.012], [2700, 0.008, 0.8], [4100, 0.006, 0.5]]), puff(0.03, 'low', 900, 0.8, 0.0004, 0.006)), 0.05 + i * 0.042, i < 12 ? 0.8 : 0.5); return add(x, filt(note(0.85, 210, 'saw', 1.5, 0.05, 0.3, 0.3), 'band', 1700, 1), 0, 0.5); }],
  // horns: one note each, played at the pitches of each car's own tune
  hornCar: [-17, 1, () => { const x = buf(1.05), s = add(note(1, 440, 'saw', 1, 0.008, 0.03, 0.95), note(1, 441.5, 'square', 1, 0.008, 0.03, 0.95), 0, 0.6); add(x, filt(s.slice(), 'band', 1300, 1), 0, 1.4); return add(x, filt(s, 'band', 2700, 1.6), 0, 0.8); }],
  hornBig: [-14, 1, () => { const x = buf(1.3); for (const f of [440, 443, 554]) add(x, note(1.25, f, 'saw', 1, 0.05, 0.05, 1.05), 0, 0.5); drive(x, 2); filt(x, 'low', 2300, 1.2); return add(x, puff(1.2, 'band', 2600, 0.7, 0.03, 0.05, 2600, 1), 0, 0.12); }],
  hornToot: [-17, 1, () => { const x = filt(note(0.3, 440, 'square', 0.62, 0.006, 0.05, 0.07), 'band', 950, 1.6); return add(x, puff(0.1, 'band', 1800, 1, 0.003, 0.02), 0, 0.4); }],
  // the crowd
  cheer: [-19, 2, () => { const c = crowd(2.4, 34, () => { const f = R() < 0.5 ? between(130, 200) : between(240, 420), t = R() * 0.35, d = between(0.7, 1.7); return [t, shout(d, pick(['eh', 'ah', 'eh', 'ee']), f, between(1.05, 1.35), 0.08, 0.25, d * 0.4), 1]; }); claps(c, 2.2, 46, 1.4); return c; }],
  arena: [-15, 1, () => { const c = crowd(4.2, 72, () => { const f = R() < 0.55 ? between(120, 210) : between(250, 460), t = R() ** 1.5 * 1.1, d = between(1.2, 2.8); return [t, shout(d, pick(['eh', 'ah', 'ah', 'ee']), f, between(1, 1.3), 0.12, 0.4, d * 0.5), 1]; }); claps(c, 4, 70, 1.6); for (let i = 0; i < 3; i++) add(c[i % 2], note(0.5, between(1900, 2500), 'sine', between(1.1, 1.3), 0.03, 0.12, 0.2, 0.01, 9), between(0.4, 2.6), 0.12); return c; }],
  ooh: [-20, 1, () => crowd(1.7, 32, () => { const f = R() < 0.5 ? between(140, 190) : between(250, 330), d = between(0.8, 1.3); return [R() * 0.16, shout(d, 'oo', f, between(0.62, 0.75), 0.1, 0.25, d * 0.3), 1]; })],
  // instruments: one note each, a C, played at other speeds for other notes
  kick: [-15, 1, 6, () => { const x = note(0.34, 165, 'sine', 0.24, 0.001, 0.07); drive(x, 2.2); return add(x, puff(0.02, 'band', 2400, 0.8, 0.0003, 0.004), 0, 0.9); }],
  snare: [-18, 1, () => { const x = puff(0.28, 'band', 2600, 0.5, 0.0006, 0.05); add(x, ring(0.2, [[196, 0.04], [331, 0.03, 0.7]]), 0, 0.9); return x; }],
  clap: [-19, 1, () => { const x = buf(0.3); for (const t of [0, 0.011, 0.023]) add(x, puff(0.25, 'band', 1500, 1.4, 0.0005, t === 0.023 ? 0.05 : 0.005), t); return x; }],
  hat: [-29, 2, () => puff(0.07, 'high', 7600, 0.8, 0.0004, 0.012)], open: [-27, 1, () => puff(0.32, 'high', 7000, 0.8, 0.0005, 0.07)], shake: [-29, 2, () => puff(0.1, 'band', 5600, 1, 0.022, 0.014)],
  tom: [-19, 1, 5, () => add(note(0.45, 190, 'sine', 0.55, 0.002, 0.1), puff(0.04, 'low', 1500, 0.8, 0.0005, 0.008), 0, 0.8)],
  clank: [-22, 2, () => { const f = between(420, 640); return ring(0.4, [[f, 0.06], [f * 1.48, 0.07, 0.8], [f * 2.63, 0.05, 0.7], [f * 4.2, 0.03, 0.5]]); }], block: [-22, 1, () => ring(0.12, [[880, 0.02], [1730, 0.01, 0.5]])], sleigh: [-28, 2, () => scatter(0.2, 6, () => ring(0.16, [[between(4100, 5200), 0.03], [between(6500, 8800), 0.02, 0.7]]), () => R() * 0.2)],
  bassPick: [-18, 1, () => { const x = pluck(1.2, 65.4, 0.5, 0.997); peak(x, 700, 9); drive(x, 4); return filt(filt(env(x, 0.001, 0.4), 'low', 2600), 'shelf', 260, 0.7, 260, undefined, 5); }], bassSynth: [-18, 1, () => { const x = add(note(0.9, 65.4, 'saw', 1, 0.003, 0.25, 0.2), note(0.9, 65.8, 'square', 1, 0.003, 0.25, 0.2), 0, 0.6); return filt(drive(filt(x, 'low', 2600, 2.5, 420), 2.6), 'shelf', 260, 0.7, 260, undefined, 5); }],
  strum: [-19, 2, () => { const x = pluck(1.6, 261.6, 0.75, 0.994); return peak(peak(x, 220, 4), 2600, 4); }], twang: [-18, 1, () => { const x = pluck(2, 261.6, 0.95, 0.9965); drive(x, 2.2); peak(x, 1800, 7, 1.4); for (let i = 0; i < x.length; i++) x[i] *= 1 - 0.3 * (0.5 + 0.5 * Math.sin(TAU * 5.5 * i / SR)); return env(x, 0.001, 0.8); }],
  saws: [-19, 1, () => { const x = buf(1.6); for (const d of [-7, -3, 0, 4, 8]) add(x, note(1.6, 261.6 * 2 ** (d / 1200), 'saw', 1, 0.006, 0.35, 0.35), 0, 0.3); return filt(x, 'low', 5200, 1.2, 1500); }], pad: [-23, 1, () => { const x = buf(4.2); for (const d of [-9, -4, 3, 10]) add(x, note(4.2, 261.6 * 2 ** (d / 1200), 'saw', 1, 0.5, 0.6, 2.6), 0, 0.3); return filt(x, 'low', 1500, 0.7); }],
  bell: [-19, 1, () => ring(1.7, [[261.6, 0.3, 0.5], [523.2, 0.42], [1046.5, 0.3, 0.5], [1570, 0.16, 0.4], [2885, 0.1, 0.25], [4400, 0.05, 0.12]])], mallet: [-18, 1, () => add(ring(0.7, [[261.6, 0.16], [1031, 0.05, 0.55], [2410, 0.02, 0.35]]), puff(0.02, 'band', 1400, 1, 0.0004, 0.004), 0, 0.5)],
  pan: [-19, 1, () => ring(1.1, [[261.6, 0.24], [523.4, 0.2, 0.7], [787, 0.12, 0.45], [1312, 0.07, 0.3], [2100, 0.03, 0.2]])], brass: [-17, 1, () => { const x = buf(1.1); for (const d of [-5, 0, 6]) add(x, note(1.1, 261.6 * 2 ** (d / 1200), 'saw', 1, 0.03, 0.2, 0.35, 0.004, 5.5), 0, 0.4); return peak(filt(x, 'low', 900, 0.9, 3000), 1300, 5); }],
};

// ---- sounds that go round and round: [how loud, seconds, how to make it]
const surface = (n, make, bed) => x => { for (let i = 0; i < n; i++) add(x, make(i), (i + R() * 0.7) / n * (x.length / SR - 0.1), between(0.35, 1)); return add(x, bed); };
const LOOPS = {
  rollWood: [-20, 1.9, () => { const x = filt(hiss(1.9), 'low', 480, 0.8); gain(x, 0.7); return surface(26, () => crack(buf(0.12), 0, 1, between(210, 300), 0.022, 0.7), puff(1.9, 'band', 1700, 0.5, 0, 9e9))(x); }],
  rollDirt: [-20, 1.9, () => surface(150, () => puff(0.03, 'band', between(900, 3800), 2, 0.0005, 0.005), gain(filt(hiss(1.9), 'low', 700, 0.7), 0.6))(buf(1.9))], rollTar: [-20, 1.9, () => add(filt(hiss(1.9), 'band', 950, 0.6), filt(hiss(1.9), 'low', 220, 0.9), 0, 1)],
  rollMetal: [-20, 1.9, () => { const x = filt(hiss(1.9), 'band', 620, 6); add(x, filt(hiss(1.9), 'band', 1480, 9), 0, 0.8); return surface(18, () => ring(0.18, [[between(500, 560), 0.03], [1330, 0.025, 0.7]]), gain(filt(hiss(1.9), 'low', 900), 0.35))(x); }],
  rollSnow: [-20, 1.9, () => surface(90, () => puff(0.05, 'band', between(1400, 4200), 0.8, 0.004, 0.008), gain(filt(hiss(1.9), 'low', 1300, 0.6), 0.45))(buf(1.9))], rollSand: [-20, 1.9, () => add(filt(hiss(1.9), 'band', 2300, 0.4), filt(hiss(1.9), 'low', 600, 0.7), 0, 0.5)],
  skidHard: [-20, 1.6, () => { const x = buf(1.6); for (const [f, k] of [[880, 1], [1130, 0.8], [1710, 0.45]]) add(x, filt(hiss(1.6), 'band', f, 22), 0, k * 2); return add(x, filt(hiss(1.6), 'band', 2300, 0.8), 0, 0.3); }], skidSoft: [-20, 1.6, () => surface(190, () => puff(0.03, 'band', between(700, 3000), 1.6, 0.0005, 0.006), gain(filt(hiss(1.6), 'band', 900, 0.5), 0.5))(buf(1.6))],
  wind: [-20, 3.4, () => swell(add(filt(hiss(3.4), 'band', 520, 0.6), filt(hiss(3.4), 'band', 1500, 1.4), 0, 0.5), u => 1 + 0.25 * Math.sin(TAU * 3 * u))],
  jet: [-20, 1.7, () => { const x = drive(filt(hiss(1.7), 'low', 1500, 1.2), 3); add(x, filt(hiss(1.7), 'band', 2900, 5), 0, 0.8); return x; }],
  // A police siren, sliding up and down and a little rough, as if through a horn on a roof.
  siren: [-20, 3.2, () => { const x = buf(3.6); let a = 0; for (let i = 0; i < x.length; i++) { a += TAU * (960 + 330 * Math.sin(TAU * i / SR / 1.6)) / SR; x[i] = Math.sin(a) + 0.45 * Math.sin(2 * a) + 0.35 * Math.sin(3 * a); } return filt(drive(x, 1.6), 'band', 1250, 0.7); }],
  // A helicopter's blades slapping the air, and rain on a car roof.
  chop: [-18, 1.2, () => { const x = buf(1.6); for (let i = 0; i < 14; i++) { add(x, drive(puff(0.11, 'low', 620, 1, 0.006, 0.026, 260), 2.5), i * 0.12, i % 2 ? 0.85 : 1); add(x, puff(0.07, 'band', 1500, 0.9, 0.004, 0.014), i * 0.12, 0.5); } return add(x, add(note(1.6, 210, 'saw', 1, 0, 9e9), filt(hiss(1.6), 'band', 2600, 1.5), 0, 0.6), 0, 0.12); }],
  rain: [-24, 2.6, () => add(add(filt(hiss(3), 'band', 2600, 0.4), filt(hiss(3), 'low', 700, 0.6), 0, 0.4), scatter(2.9, 130, () => puff(0.02, 'band', between(1500, 5200), 3, 0.0004, 0.004)), 0, 0.9)],
  spool: [-20, 1.3, () => { const x = buf(1.3); for (const [f, k] of [[2400, 1], [2416, 0.8], [4803, 0.25]]) add(x, note(1.3, f, 'sine', 1, 0, 9e9), 0, k); return add(x, filt(hiss(1.3), 'band', 2400, 7), 0, 1.2); }],
  tube: [-20, 1.6, () => { const x = filt(hiss(1.6), 'band', 240, 4); add(x, filt(hiss(1.6), 'band', 480, 6), 0, 0.7); return add(x, filt(hiss(1.6), 'band', 965, 7), 0, 0.5); }],
  fan: [-20, 1.6, () => { const x = filt(hiss(2), 'band', 700, 0.7); add(x, filt(note(2, 98, 'saw', 1, 0, 9e9), 'low', 700), 0, 0.35); return swell(x, u => 0.7 + 0.3 * Math.sin(TAU * 26 * u)); }],
  rumble: [-17, 2.2, () => { const x = drive(filt(hiss(2.6), 'low', 420, 1.1), 3.2); add(x, filt(hiss(2.6), 'band', 950, 1.2), 0, 0.5); return swell(x, u => 0.75 + 0.25 * Math.sin(TAU * 18 * u)); }],
  flames: [-20, 2.4, () => add(add(filt(hiss(2.8), 'low', 420, 0.7), filt(hiss(2.8), 'band', 1200, 0.6), 0, 0.3), scatter(2.7, 60, () => puff(0.03, 'band', between(1200, 5200), 3, 0.0004, 0.006)), 0, 0.9)],
  train: [-20, 2, () => { const x = buf(2.4); for (let i = 0; i < 10; i++) add(x, puff(0.24, 'band', i % 4 ? 640 : 480, 0.7, 0.012, 0.05), i * 0.24, i % 4 ? 0.7 : 1.1); return add(x, filt(hiss(2.4), 'low', 260, 0.8), 0, 0.5); }],
  ball: [-20, 1.2, () => filt(hiss(1.6), 'band', 380, 1.4)],
  garage: [-20, 4, () => { const x = filt(hiss(4.4), 'low', 260, 0.7); for (const [f, k] of [[100, 0.5], [200, 0.3], [400, 0.06], [610, 0.03]]) add(x, note(4.4, f, 'sine', 1, 0, 9e9), 0, k * 0.5); return add(x, filt(hiss(4.4), 'band', 1200, 0.5), 0, 0.2); }],
};

// How each place answers back: [seconds, brightness, how strong its first bounces are and when, how much of it to use]
export const ECHO = { road: [1.6, 3000, [[0.09, 0.6], [0.21, 0.4], [0.38, 0.3]], 0.26] };
const echo = ([sec, tone, first]) => { const c = [0, 1].map(s => { const x = filt(hiss(sec), 'low', tone, 0.6, tone * 0.4); for (let i = 0; i < x.length; i++) x[i] *= Math.exp(-i / SR / sec * 6.9) * Math.min(1, i / (0.02 * SR)); for (const [t, k] of first) add(x, puff(0.012, 'low', tone * 1.4, 0.7, 0.0003, 0.003), t * (s ? 1.07 : 1), k * 5); return x; }); let e = 0; for (const x of c) for (const v of x) e += v * v; return c.map(x => gain(x, Math.sqrt(2 / e))); };

// Everything by name. Each answer is a list of [name, channels, does it loop].
const seedOf = s => { let h = 7; for (const c of s) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return h; };
export const COUNT = Object.fromEntries(Object.entries(SHOTS).map(([k, v]) => [k, v[1]]));
const one = x => Array.isArray(x) ? x : [x];
export function bake(what) {
  R = dice(seedOf(what)); const [kind, a, b] = what.split(':');
  if (kind === 'shot') { const [lufs, n, ...q] = SHOTS[a], f = q.pop(); return Array.from({ length: n }, (_, i) => [a + i, one(level(q[0] ? filt(f(), 'shelf', 300, 0.6, 300, undefined, q[0]) : f(), lufs))]); }
  if (kind === 'loop') { const [lufs, sec, f] = LOOPS[a]; return [[a, [level(loop(f(), Math.min(0.4, sec * 0.2)), lufs)], 1]]; }
  if (kind === 'engine') { const m = MOTORS[a]; return STEPS.flatMap((s, i) => (i ? [1, 0] : [0]).map(p => [`${a}${i}${p}`, [engine(m, stepAt(m, i), p)], 1])); }
  if (kind === 'echo') return [['echo:' + a, echo(ECHO[a])]];
  if (kind === 'riff') return riff(+a, b);
}
export const FIRST = ['tap', 'roar', 'coin'].map(k => 'shot:' + k);
export const ALL = [...Object.keys(SHOTS).map(k => 'shot:' + k).filter(k => !FIRST.includes(k)), ...['rollTar', 'skidHard', 'wind', 'jet', 'spool', 'siren', 'train', 'chop', 'rain'].map(k => 'loop:' + k)];

// As a worker: asked for a list of sounds, it sends each one back as soon as it is ready.
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) onmessage = e => { for (const what of e.data) { const got = bake(what); postMessage({ what, got }, got.flatMap(g => g[1].map(c => c.buffer))); } };
