// The other sound system. Four dance tracks of our own: garage, house, techno and breaks, in the same parts and layers as metal.js, so the game mixes them alike:
// gtr is chords and voices, low is drums and bass, kick is the extra percussion, lead is the tune over part b and the ride over part a when a power-up is on.
import { SR, buf, hiss, gain, drive, add, filt, peak, env, puff, note, ring, between, level } from './bake.js';
const TAU = Math.PI * 2, hz = n => 82.41 * 2 ** (n / 12), hits = s => [...s.replace(/ /g, '')].flatMap((c, i) => c === '.' ? [] : [[i, c === 'x' ? 1 : c === 'o' ? 0.55 : 0.3]]);

// Drum lines are one or two bars of 16 steps: x loud, o soft, - a ghost. chords: one for each bar, in semitones from the root. swing: how late the off steps come.
// bass: [step, steps long, semitones above the chord]. stabs: where the chord is played. chops: the voice in part a, [step, note, vowel]. hook: the tune, [note or null, steps].
export const CLUB = [
  { name: 'Night bus', club: 1, bpm: 134, root: -3, swing: 0.17, keys: 'glass', pump: 0.55,
    chords: [[0, 7, 10, 15], [0, 7, 10, 15], [-4, 3, 8, 12], [-4, 3, 8, 12], [-7, 5, 8, 15], [-7, 5, 8, 15], [-2, 5, 10, 14], [-2, 5, 10, 14]],
    kick: 'x......... x..... x..o...... x.....', snare: '....x.......x... ....x.......x..-', hat: 'x.xo..x.x.xo.ox. x.xo..x.x.xox.x.', perc: '...x..x...-x..x. ..x...x..-.x...x',
    bass: [[0, 3, 0], [6, 1, 12], [7, 3, 0], [11, 1, 0], [13, 3, 7]], growl: 1, stabs: [0, 3, 6, 11, 14], chops: [[0, 24, 'ooh'], [3, 27, 'aah'], [6, 24, 'ooh'], [10, 31, 'aah'], [13, 29, 'ooh'], [15, 27, 'ooh']],
    hook: [[31, 3], [34, 3], [36, 6], [null, 4], [34, 3], [31, 3], [27, 6], [null, 4], [32, 3], [31, 3], [27, 6], [null, 4], [36, 3], [34, 3], [31, 8], [null, 2], [29, 3], [32, 3], [36, 6], [null, 4], [39, 3], [36, 3], [32, 8], [null, 2], [34, 3], [38, 3], [41, 6], [null, 4], [38, 3], [34, 3], [29, 10]] },
  { name: 'Rooftop', club: 1, bpm: 128, root: 1, swing: 0.1, keys: 'piano', pump: 0.65,
    chords: [[-4, 3, 7, 12], [-4, 3, 7, 12], [-2, 5, 10, 14], [-2, 5, 10, 14], [0, 7, 10, 15], [0, 7, 10, 15], [-5, 2, 7, 10], [-5, 2, 7, 10]],
    kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x. ..x...x...x..ox.', perc: '-.oo-.-o-.oo-.oo',
    bass: [[2, 2, 0], [6, 2, 0], [10, 1, 12], [11, 2, 0], [14, 2, 7]], stabs: [0, 3, 6, 10, 13], chops: [[0, 27, 'aah'], [4, 27, 'ooh'], [6, 29, 'aah'], [8, 31, 'aah'], [14, 24, 'ooh']],
    hook: [[27, 4], [27, 2], [29, 2], [31, 6], [null, 2], [34, 4], [31, 4], [29, 6], [null, 2], [29, 4], [29, 2], [31, 2], [34, 6], [null, 2], [36, 4], [34, 4], [31, 6], [null, 2], [31, 4], [34, 2], [36, 2], [39, 6], [null, 2], [36, 4], [34, 4], [31, 6], [null, 2], [31, 4], [29, 2], [27, 2], [26, 6], [null, 2], [24, 14], [null, 2]] },
  { name: 'Warehouse', club: 1, bpm: 140, root: 0, swing: 0, keys: 'stab', pump: 0.5,
    chords: [[0, 3, 7, 12], [0, 3, 7, 12], [0, 3, 7, 12], [0, 3, 7, 12], [1, 5, 8, 13], [1, 5, 8, 13], [0, 3, 7, 12], [-2, 3, 5, 10]],
    kick: 'x...x...x...x...', snare: '............x... ....x.......x..o', hat: '..x...x...x...x.', perc: 'o-xo-ox-o-xo-oxo',
    bass: [[1, 1, 0], [2, 1, 0], [3, 1, 0], [5, 1, 0], [6, 1, 0], [7, 1, 0], [9, 1, 0], [10, 1, 0], [11, 1, 0], [13, 1, 0], [14, 1, 0], [15, 1, 0]], acid: 1, stabs: [3, 11], chops: [[6, 24, 'aah'], [14, 24, 'ooh']],
    hook: [[24, 2], [36, 1], [24, 1], [27, 2], [24, 2], [31, 2], [24, 1], [30, 1], [29, 2], [27, 2], [24, 2], [36, 1], [24, 1], [27, 2], [24, 2], [34, 2], [31, 1], [24, 1], [29, 2], [27, 2], [24, 2], [36, 1], [24, 1], [27, 2], [24, 2], [31, 2], [24, 1], [30, 1], [29, 2], [27, 2], [36, 2], [39, 2], [36, 2], [34, 2], [31, 4], [30, 4], [25, 2], [37, 1], [25, 1], [29, 2], [25, 2], [32, 2], [25, 1], [31, 1], [29, 2], [25, 2], [25, 2], [37, 1], [25, 1], [29, 2], [25, 2], [41, 2], [37, 2], [32, 4], [24, 2], [36, 1], [24, 1], [27, 2], [24, 2], [31, 2], [24, 1], [30, 1], [29, 2], [27, 2], [34, 4], [31, 4], [29, 4], [27, 4]] },
  { name: 'First light', club: 1, bpm: 136, root: -1, swing: 0.06, keys: 'pad', pump: 0.6,
    chords: [[0, 7, 12, 16], [0, 7, 11, 16], [-3, 4, 12, 16], [-3, 4, 7, 12], [-7, 5, 9, 12], [-7, 5, 9, 16], [-5, 7, 11, 14], [-5, 7, 11, 17]],
    kick: 'x..x......x..... x..x......xo..o.', snare: '....x..-.-..x..- ....x..-.-..x.oo', hat: 'x.o.x.o.x.o.x.o.', perc: '..x..x..-.x..x.-',
    bass: [[0, 3, 0], [3, 3, 0], [8, 2, 12], [10, 4, 0], [14, 2, 7]], stabs: [0], chops: [[2, 28, 'aah'], [5, 31, 'ooh'], [8, 28, 'aah'], [11, 24, 'ooh'], [14, 26, 'ooh']],
    hook: [[36, 6], [35, 2], [31, 4], [28, 4], [31, 8], [35, 8], [36, 6], [35, 2], [33, 4], [28, 4], [33, 12], [31, 4], [33, 6], [36, 2], [41, 4], [40, 4], [36, 8], [33, 8], [35, 6], [38, 2], [43, 4], [41, 4], [38, 8], [35, 8]] },
];
const BARS = 8, stepOf = s => 60 / s.bpm / 4, long = s => BARS * 16 * stepOf(s);
const when = (s, i) => (i + (i % 2 ? s.swing : 0)) * stepOf(s);
// One line of drums right through the part.
const line = (s, x, pat, make, k = 1, loose = 0.002) => { const h = hits(pat), n = Math.round(pat.replace(/ /g, '').length / 16); for (let b = 0; b < BARS; b += n) for (const [i, v] of h) add(x, typeof make === 'function' ? make(v) : make, Math.max(0, b * 16 * stepOf(s) + when(s, i) + between(-loose, loose)), v * k); return x; };
// Everything but the drums ducks out of the way of the kick, which is what makes it breathe.
function pump(s, x) { const st = stepOf(s), h = hits(s.kick), n = Math.round(s.kick.replace(/ /g, '').length / 16), at = []; for (let b = 0; b < BARS; b += n) for (const [i, v] of h) if (v > 0.5) at.push(Math.round((b * 16 * st + when(s, i)) * SR)); let j = -1, t = 1e9; for (let i = 0; i < x.length; i++) { while (j + 1 < at.length && at[j + 1] <= i) { j++; t = 0; } x[i] *= 1 - s.pump * Math.max(0, 1 - t / SR / 0.23) ** 1.4; t++; } return x; }
// A room: a few echoes going round, darker each time. Different on each side.
function room(x, wet, size = 1, seed = 0) { const out = x.slice(); for (const d of [0.0297, 0.0371, 0.0411, 0.0533]) { const D = Math.round((d + seed * 0.0013) * size * SR), line = new Float32Array(D); let p = 0, lp = 0; const back = 0.8; for (let i = 0; i < x.length; i++) { const y = line[p]; lp += (y - lp) * 0.45; line[p] = x[i] + lp * back; p = (p + 1) % D; out[i] += y * wet * 0.35; } } return out; }
const echo = (x, sec, back = 0.4) => { const d = Math.round(sec * SR), y = x.slice(); for (let i = d; i < y.length; i++) y[i] += y[i - d] * back; return y; };

// ---- the players
// A voice with no words: a throat, and a mouth that moves from one vowel to another.
const MOUTH = { aah: [[720, 1180, 2600], [560, 1000, 2500]], ooh: [[420, 900, 2400], [330, 760, 2300]] };
function sing(f, sec, how, up = 1.03) { const v = note(sec, f, 'saw', 1, 0.018, 0.09, sec * 0.62, 0.006, 5.3), n = Math.round(0.05 * SR), x = buf(sec); let a = 0; for (let i = 0; i < n && i < v.length; i++) v[i] *= i / n; add(v, puff(sec, 'high', 2500, 0.7, 0.03, 0.08, 2500, sec * 0.5), 0, 0.09); MOUTH[how][0].forEach((q, i) => add(x, filt(v.slice(), 'band', q * up, 6 + i * 2, MOUTH[how][1][i] * up), 0, [3, 2.2, 1][i])); return x; }
function chord(kind, notes, sec) {
  const x = buf(sec + 0.5); notes.forEach((n, i) => { const f = hz(n + 24);
    if (kind === 'piano') { const y = ring(sec + 0.5, [1, 2.003, 3.01, 4.03, 5.06, 6.1].map((h, k) => [f * h, 0.5 / (1 + k * 0.6), [1, 0.7, 0.42, 0.3, 0.16, 0.1][k]])); add(y, puff(0.03, 'band', 2100, 0.9, 0.0004, 0.006), 0, 0.2); add(x, env(y, 0.002, 0.12, sec), i * 0.006, 0.5); }
    else if (kind === 'glass') add(x, env(ring(sec + 0.4, [[f, 0.3], [f * 2, 0.16, 0.6], [f * 3.98, 0.07, 0.35], [f * 7.1, 0.03, 0.14]]), 0.002, 0.15, sec * 0.7), 0, 0.5);
    else if (kind === 'stab') for (const d of [0.994, 1.006]) add(x, note(sec + 0.3, f * d, 'saw', 1, 0.002, 0.09, 0.03), 0, 0.4);
    else for (const d of [0.991, 0.997, 1.004, 1.01]) add(x, note(sec + 0.4, f * d, 'saw', 1, 0.05, 0.14, sec * 0.9), 0, 0.22); });
  return kind === 'stab' ? filt(drive(x, 1.4), 'low', 4200, 3, 700) : kind === 'pad' ? filt(x, 'low', 1500, 0.9, 3400) : kind === 'piano' ? peak(drive(x, 1.3), 1500, 4) : x;
}
function keys(s) { const st = stepOf(s), x = buf(long(s) + 0.8); s.chords.forEach((c, b) => { const made = {}; s.stabs.forEach((i, k) => { const len = Math.min(s.keys === 'pad' ? 15.5 : s.keys === 'stab' ? 1 : 2.6, (s.stabs[k + 1] ?? 16) - i) * st, y = made[len] ??= chord(s.keys, c.map(n => n + s.root), len); add(x, y, b * 16 * st + when(s, i), k ? 0.8 : 1); }); }); return x; }
function chops(s) { const st = stepOf(s), x = buf(long(s) + 0.8), made = {}; for (let b = 0; b < BARS; b++) for (const [i, n, v] of s.chops) { const low = n + s.root + (b % 4 === 3 && i > 8 ? -2 : 0); add(x, made[low + v] ??= sing(hz(low), 1.9 * st, v), b * 16 * st + when(s, i), 1); } return echo(x, 3 * st, 0.33); }
function bassline(s) {
  const st = stepOf(s), x = buf(long(s) + 0.4); s.chords.forEach((c, b) => { for (const [i, len, up] of s.bass) { let n = c[0] + s.root + up; while (n < -8) n += 12; while (n > 7) n -= 12; const f = hz(n) / 2, sec = len * st * 0.94, y = buf(sec + 0.05); if (s.growl) for (const d of [0.988, 1.012]) add(y, note(sec, f * d, 'saw', 1, 0.004, 0.05, sec * 0.8), 0, 0.5); else add(y, note(sec, f, s.acid ? 'square' : 'saw', 1, 0.004, 0.05, sec * 0.75), 0, 0.6); filt(y, 'low', s.acid ? 900 : 620, 2, s.growl ? 1500 : 420); add(y, note(sec, f * 2, 'sine', 1, 0.004, 0.05, sec * 0.8), 0, 0.5); add(x, y, b * 16 * st + when(s, i), 1); } });
  return peak(drive(x, 2.4), 420, 4, 0.8);                                    // a tablet can't play the bottom note, so the next ones up carry it
}
const kick = () => { const x = drive(note(0.32, 190, 'sine', 0.25, 0.001, 0.085), 2.8); return add(x, puff(0.02, 'band', 3000, 0.9, 0.0003, 0.004), 0, 0.9); };
const clap = () => { const x = buf(0.4); for (const t of [0, 0.01, 0.021]) add(x, puff(0.36, 'band', 1700, 1, 0.0005, t === 0.021 ? 0.07 : 0.005), t); return add(x, ring(0.12, [[205, 0.03], [340, 0.02, 0.6]]), 0.018, 0.4); };
const rim = () => add(ring(0.1, [[830, 0.012], [1720, 0.01, 0.8], [2900, 0.006, 0.4]]), puff(0.03, 'high', 3000, 0.7, 0.0003, 0.004), 0, 0.5);
function drums(s, part) { const x = buf(long(s) + 1.2), K = kick(), C = clap(), H = puff(0.06, 'high', 7800, 0.8, 0.0003, 0.014), O = puff(0.28, 'high', 7000, 0.8, 0.0005, 0.07); line(s, x, s.kick, K, 1.25, 0); line(s, x, s.snare, C, 0.75); line(s, x, s.hat, v => v === 1 && s.hat[0] === '.' ? O : H, 0.42);
  add(x, puff(1.8, 'high', 4800, 0.6, 0.001, 0.4), 0, part === 'b' ? 0.5 : 0.25); const st = stepOf(s); if (part === 'a') { add(x, env(filt(hiss(16 * st), 'band', 900, 1.4, 6500), 14 * st, 0.06, st), 7 * 16 * st, 0.45); for (let i = 0; i < 8; i++) add(x, C, (7 * 16 + 12 + i / 2) * st, 0.12 + i * 0.05); } return x; }
function percussion(s) { const x = buf(long(s) + 0.6), A = rim(), S = puff(0.09, 'band', 5600, 1, 0.016, 0.014), D = puff(0.5, 'high', 6400, 0.8, 0.0004, 0.05); line(s, x, s.perc, v => v === 1 ? A : S, 0.8); line(s, x, 'o-o-o-o-o-o-o-o-', S, 0.6); line(s, x, '..x...x...x...x.', D, 0.35); return x; }
// The tune: a voice in most, a squelching box in Warehouse.
function hook(s, notes, up) {
  const st = stepOf(s), x = buf(long(s) + 0.8), made = {}; let at = 0, k = 0;
  for (const [n, len] of notes) { if (n !== null) { const id = n + ':' + len, f = hz(n + s.root) * up, sec = len * st * 0.96, y = made[id] ??= s.acid ? filt(drive(note(sec, f, 'saw', 1, 0.003, 0.07, sec * 0.7), 1.5), 'low', 3400, 9, 500) : (() => { const v = sing(f, sec, ['aah', 'ooh'][k++ % 2]); return add(v, note(sec, f, 'tri', 1, 0.01, 0.1, sec * 0.7), 0, 0.35); })(); add(x, y, at * st + (at % 2 ? s.swing * st : 0), 1); } at += len; }
  return echo(s.acid ? drive(x, 2) : x, 3 * st, 0.36);
}
// Over part a, when a power-up is on: the chord run up and down, fast and bright.
function arp(s) { const st = stepOf(s), x = buf(long(s) + 0.8); s.chords.forEach((c, b) => { for (let i = 0; i < 16; i++) { const n = c[[0, 1, 2, 3, 2, 1, 3, 2][i % 8]] + s.root + 24 + (i > 7 ? 12 : 0), f = hz(n), y = add(note(st * 1.5, f, 'saw', 1, 0.002, 0.05, st * 0.4), note(st * 1.5, f * 1.007, 'square', 1, 0.002, 0.05, st * 0.4), 0, 0.5); add(x, filt(y, 'low', 1400 + 3400 * (b + i / 16) / BARS, 2.5, 700), b * 16 * st + when(s, i), 0.7); } }); return echo(x, 3 * st, 0.4); }

export function clubPart(s, no, part) {
  const name = `riff:${no}:${part}:`, k = pump(s, keys(s)), c = pump(s, chops(s)), both = [0, 1].map(i => { const x = k.slice(); add(x, c, i * 0.011, part === 'a' ? 0.9 : 0.45); return filt(room(x, s.keys === 'stab' ? 0.55 : 0.35, 1.2, i), 'high', 150, 0.7); });
  const low = level([drums(s, part)], -15.5)[0]; add(low, level(pump(s, bassline(s)), -20), 0, 1); const l = part === 'b' ? hook(s, s.hook, 1) : arp(s);
  return [[name + 'gtr', level(both, -17.5)], [name + 'low', [low]], [name + 'kick', level([percussion(s)], -23)], [name + 'lead', level([0, 1].map(i => room(l, 0.3, 1.1, i)), -17)]];
}
