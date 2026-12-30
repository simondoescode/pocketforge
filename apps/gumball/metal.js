// The band. Six songs of our own, written as notes and worked out in the background before they are needed: two guitars, bass, drums and a lead.
// The guitars are plucked strings pushed through a made-up amplifier: the whole riff goes through in one go, so notes growl into each other as they do in a real one.
import { SR, buf, hiss, gain, drive, add, filt, peak, env, puff, note, ring, setDice, between, level } from './bake.js';
import { CLUB, clubPart } from './club.js';
const TAU = Math.PI * 2, hz = n => 82.41 * 2 ** (n / 12);                    // notes are counted in semitones from the lowest string, an E

// Each bar is 16 steps. m3: note 3, damped with the hand. C3: note 3 as a full power chord. '-' lets the last one ring, '.' is silence.
// kick, snare: which steps · k2: the double bass drum when it really gets going · mel: the tune over part b, [note, steps]... · solo: how the lead runs over part a when a power-up is on
export const SONGS = [
  { name: 'Gallop', bpm: 164, scale: [0, 2, 3, 5, 7, 8, 10], root: 0,
    a: ['m0 - m0 m0 m0 - m0 m0 C3 - - - C5 - - -', 'm0 - m0 m0 m0 - m0 m0 C7 - C5 - C3 - - -', 'm0 - m0 m0 m0 - m0 m0 C3 - - - C5 - - -', 'm0 - m0 m0 C10 - - - C8 - - - C7 - - -', 'm0 - m0 m0 m0 - m0 m0 C3 - - - C5 - - -', 'm0 - m0 m0 m0 - m0 m0 C7 - C5 - C3 - - -', 'm8 - m8 m8 m8 - m8 m8 m10 - m10 m10 m10 - m10 m10', 'C0 - - - . . C0 - C0 - C3 - C5 - C7 -'],
    b: ['C0 - - - - - m0 m0 C0 - - - - - m0 m0', 'C8 - - - - - m8 m8 C8 - - - - - m8 m8', 'C3 - - - - - m3 m3 C3 - - - - - m3 m3', 'C10 - - - - - m10 m10 C10 - - - - - m10 m10', 'C0 - - - - - m0 m0 C0 - - - - - m0 m0', 'C8 - - - - - m8 m8 C8 - - - - - m8 m8', 'C5 - - - - - m5 m5 C5 - - - - - m5 m5', 'C7 - - - C7 - - - C7 - C7 - C7 - C7 -'],
    mel: [[31, 6], [31, 2], [34, 4], [36, 4], [32, 6], [31, 2], [27, 8], [31, 6], [34, 2], [39, 4], [38, 4], [34, 12], [38, 4], [39, 6], [38, 2], [36, 4], [34, 4], [36, 6], [34, 2], [32, 8], [32, 6], [36, 2], [41, 4], [39, 4], [38, 8], [35, 8]],
    kick: [0, 6, 8, 14], snare: [4, 12], k2: 'gallop', runs: ['up', 'tap', 'down', 'bend', 'up', 'trill', 'down', 'bend'] },
  { name: 'Overdrive', bpm: 184, scale: [0, 1, 3, 5, 7, 8, 10], root: 0,
    a: ['m0 m0 m0 m0 C1 - m0 m0 m0 m0 C3 - m0 m0 C1 -', 'm0 m0 m0 m0 C6 - m0 m0 C5 - C3 - C1 - - -', 'm0 m0 m0 m0 C1 - m0 m0 m0 m0 C3 - m0 m0 C1 -', 'C8 - m0 m0 C7 - m0 m0 C6 - m0 m0 C5 - C3 -', 'm0 m0 m0 m0 C1 - m0 m0 m0 m0 C3 - m0 m0 C1 -', 'm0 m0 m0 m0 C6 - m0 m0 C5 - C3 - C1 - - -', 'm0 m0 m0 m0 m1 m1 m1 m1 m3 m3 m3 m3 m5 m5 m5 m5', 'C6 - - - C5 - - - C3 - C3 - C1 - C1 -'],
    b: ['C0 - - - m0 m0 m0 m0 C0 - - - m0 m0 m0 m0', 'C1 - - - m1 m1 m1 m1 C1 - - - m1 m1 m1 m1', 'C5 - - - m5 m5 m5 m5 C5 - - - m5 m5 m5 m5', 'C3 - - - m3 m3 m3 m3 C1 - - - m1 m1 m1 m1', 'C0 - - - m0 m0 m0 m0 C0 - - - m0 m0 m0 m0', 'C8 - - - m8 m8 m8 m8 C8 - - - m8 m8 m8 m8', 'C5 - - - m5 m5 m5 m5 C6 - - - m6 m6 m6 m6', 'C7 - C7 - . . C7 - C7 - . . C7 C7 C7 C7'],
    mel: [[36, 8], [31, 4], [34, 4], [32, 8], [29, 4], [32, 4], [32, 4], [36, 4], [41, 8], [39, 6], [37, 2], [37, 8], [36, 8], [39, 4], [43, 4], [44, 8], [43, 4], [39, 4], [41, 6], [39, 2], [42, 8], [43, 16]],
    kick: [0, 2, 8, 10], snare: [4, 12], k2: 'all', runs: ['tap', 'down', 'up', 'trill', 'tap', 'down', 'up', 'bend'] },
  { name: 'Wrecking ball', bpm: 126, scale: [0, 2, 3, 5, 7, 9, 10], root: -2,
    a: ['C0 - . m0 . m0 C0 - . m0 m0 . C3 - C5 -', 'C0 - . m0 . m0 C0 - . m0 C6 - C5 - C3 -', 'C0 - . m0 . m0 C0 - . m0 m0 . C3 - C5 -', 'C10 - . m0 C7 - . m0 C6 - C5 - C3 - m0 m0', 'C0 - . m0 . m0 C0 - . m0 m0 . C3 - C5 -', 'C0 - . m0 . m0 C0 - . m0 C6 - C5 - C3 -', 'C0 - . m0 . m0 C0 - . m0 m0 . C3 - C5 -', 'C0 - - - . . . . C10 - C10 - C12 - - -'],
    b: ['C5 - - - - - C5 - C5 - - - m5 m5 m5 m5', 'C3 - - - - - C3 - C3 - - - m3 m3 m3 m3', 'C0 - - - - - C0 - C0 - - - m0 m0 m0 m0', 'C10 - - - - - C10 - C8 - - - m8 m8 m8 m8', 'C5 - - - - - C5 - C5 - - - m5 m5 m5 m5', 'C3 - - - - - C3 - C3 - - - m3 m3 m3 m3', 'C8 - - - - - C8 - C10 - - - - - C10 -', 'C12 - - - . . C12 - C12 - C10 - C12 - - -'],
    mel: [[33, 6], [36, 2], [41, 8], [39, 6], [36, 2], [34, 8], [36, 6], [34, 2], [31, 4], [34, 4], [34, 8], [32, 8], [33, 6], [36, 2], [41, 4], [43, 4], [46, 6], [43, 2], [39, 8], [44, 8], [46, 8], [48, 16]],
    kick: [0, 3, 6, 10], snare: [4, 12], k2: 'eights', runs: ['bend', 'up', 'tap', 'down', 'bend', 'trill', 'up', 'tap'] },
  { name: 'Sunburn', bpm: 152, scale: [0, 2, 4, 5, 7, 9, 10], root: -1,
    a: ['C0 - C0 . m0 m0 C3 - C5 - . C0 - m0 m0 m0', 'C0 - C0 . m0 m0 C3 - C5 - C7 - C5 - C3 -', 'C0 - C0 . m0 m0 C3 - C5 - . C0 - m0 m0 m0', 'C10 - - - C7 - - - C5 - C3 - C5 - - -', 'C0 - C0 . m0 m0 C3 - C5 - . C0 - m0 m0 m0', 'C0 - C0 . m0 m0 C3 - C5 - C7 - C5 - C3 -', 'C0 - C0 . m0 m0 C3 - C5 - . C0 - m0 m0 m0', 'C10 - - - C7 - - - C5 - C3 - C5 - - -'],
    b: ['C0 - - - m0 m0 C0 - - - m0 m0 C0 - m0 m0', 'C10 - - - m10 m10 C10 - - - m10 m10 C10 - m10 m10', 'C5 - - - m5 m5 C5 - - - m5 m5 C5 - m5 m5', 'C0 - - - m0 m0 C0 - - - C3 - C5 - C7 -', 'C0 - - - m0 m0 C0 - - - m0 m0 C0 - m0 m0', 'C10 - - - m10 m10 C10 - - - m10 m10 C10 - m10 m10', 'C5 - - - m5 m5 C5 - - - m5 m5 C5 - m5 m5', 'C0 - - - m0 m0 C0 - - - C3 - C5 - C7 -'],
    mel: [[28, 6], [31, 2], [36, 8], [34, 6], [31, 2], [26, 8], [29, 6], [33, 2], [36, 4], [33, 4], [31, 12], [33, 4], [40, 6], [38, 2], [36, 8], [38, 6], [34, 2], [31, 8], [33, 4], [36, 4], [41, 8], [40, 4], [38, 4], [36, 8]],
    kick: [0, 3, 8, 11], snare: [4, 12], k2: 'eights', runs: ['bend', 'tap', 'up', 'down', 'trill', 'up', 'tap', 'bend'] },
  { name: 'Frostbite', bpm: 200, scale: [0, 2, 3, 5, 7, 8, 11], root: 2,
    a: ['m0 m0 m0 m0 m0 m0 m0 m0 C8 - - - C7 - - -', 'm0 m0 m0 m0 m0 m0 m0 m0 C3 - - - C2 - - -', 'm0 m0 m0 m0 m0 m0 m0 m0 C8 - - - C7 - - -', 'C5 - m5 m5 C3 - m3 m3 C2 - m2 m2 C-1 - C-1 -', 'm0 m0 m0 m0 m0 m0 m0 m0 C8 - - - C7 - - -', 'm0 m0 m0 m0 m0 m0 m0 m0 C3 - - - C2 - - -', 'm0 m0 m0 m0 m0 m0 m0 m0 C8 - - - C7 - - -', 'C5 - m5 m5 C3 - m3 m3 C2 - m2 m2 C-1 - C-1 -'],
    b: ['C0 - - - - - - - m0 m0 m0 m0 m0 m0 m0 m0', 'C8 - - - - - - - m8 m8 m8 m8 m8 m8 m8 m8', 'C3 - - - - - - - m3 m3 m3 m3 m3 m3 m3 m3', 'C7 - - - - - - - m7 m7 m7 m7 m7 m7 m7 m7', 'C0 - - - - - - - m0 m0 m0 m0 m0 m0 m0 m0', 'C5 - - - - - - - m5 m5 m5 m5 m5 m5 m5 m5', 'C8 - - - - - - - m8 m8 m8 m8 m8 m8 m8 m8', 'C7 - - - C7 - - - C-1 - C-1 - C2 - C2 -'],
    mel: [[36, 8], [31, 4], [36, 4], [39, 12], [36, 4], [39, 8], [43, 8], [38, 12], [35, 4], [43, 8], [36, 8], [41, 12], [44, 4], [44, 8], [39, 8], [38, 8], [35, 8]],
    kick: [0, 4, 8, 12], snare: [4, 12], k2: 'all', runs: ['up', 'up', 'trill', 'down', 'tap', 'up', 'trill', 'bend'] },
  { name: 'Hellhound', bpm: 138, scale: [0, 1, 4, 5, 7, 8, 10], root: -3,
    a: ['m0 m0 C1 - m0 m0 C4 - m0 m0 C1 - C0 - - -', 'm0 m0 C1 - m0 m0 C4 - C5 - C4 - C1 - m0 m0', 'm0 m0 C1 - m0 m0 C4 - m0 m0 C1 - C0 - - -', 'C8 - - m8 C7 - - m7 C5 - C4 - C1 - C1 -', 'm0 m0 C1 - m0 m0 C4 - m0 m0 C1 - C0 - - -', 'm0 m0 C1 - m0 m0 C4 - C5 - C4 - C1 - m0 m0', 'm0 m0 C1 - m0 m0 C4 - m0 m0 C1 - C0 - - -', 'C8 - - m8 C7 - - m7 C5 - C4 - C1 - C1 -'],
    b: ['C0 - - - - - - - C0 - . m0 m0 . m0 m0', 'C1 - - - - - - - C1 - . m1 m1 . m1 m1', 'C5 - - - - - - - C5 - . m5 m5 . m5 m5', 'C4 - - - - - - - C1 - . m1 m1 . m1 m1', 'C0 - - - - - - - C0 - . m0 m0 . m0 m0', 'C8 - - - - - - - C8 - . m8 m8 . m8 m8', 'C10 - - - - - - - C10 - . m10 m10 . m10 m10', 'C1 - C1 - C4 - C4 - C1 - C1 - . . C1 C1'],
    mel: [[31, 8], [36, 4], [40, 4], [41, 6], [40, 2], [37, 8], [36, 8], [41, 8], [40, 4], [37, 4], [34, 8], [36, 12], [40, 4], [44, 8], [43, 4], [41, 4], [43, 8], [46, 8], [44, 4], [40, 4], [41, 4], [37, 4]],
    kick: [0, 2, 6, 10, 12], snare: [4, 12], k2: 'gallop', runs: ['down', 'bend', 'tap', 'trill', 'down', 'up', 'tap', 'bend'] },
  // London in the rain: a heavy, swinging stomp.
  { name: 'Mind the gap', bpm: 142, scale: [0, 2, 3, 5, 7, 8, 10], root: 1,
    a: ['C0 - - m0 m0 - C3 - - m0 C5 - m0 m0 C3 -', 'C0 - - m0 m0 - C3 - C7 - C5 - C3 - - -', 'C0 - - m0 m0 - C3 - - m0 C5 - m0 m0 C3 -', 'C8 - - m8 m8 - C7 - - m7 C5 - C3 - - -', 'C0 - - m0 m0 - C3 - - m0 C5 - m0 m0 C3 -', 'C0 - - m0 m0 - C3 - C7 - C5 - C3 - - -', 'C8 - - m8 m8 - C8 - C10 - - m10 m10 - C10 -', 'C12 - - - . . C10 - C7 - C5 - C3 - C2 -'],
    b: ['C0 - - - - - - - m0 m0 C0 - m0 m0 C0 -', 'C8 - - - - - - - m8 m8 C8 - m8 m8 C8 -', 'C10 - - - - - - - m10 m10 C10 - m10 m10 C10 -', 'C7 - - - - - - - m7 m7 C7 - m7 m7 C7 -', 'C0 - - - - - - - m0 m0 C0 - m0 m0 C0 -', 'C3 - - - - - - - m3 m3 C3 - m3 m3 C3 -', 'C8 - - - m8 m8 C8 - C10 - - - m10 m10 C10 -', 'C7 - - - C7 - - - C7 - C7 - C10 - C10 -'],
    mel: [[31, 6], [36, 2], [34, 8], [32, 6], [31, 2], [27, 8], [34, 6], [38, 2], [41, 4], [38, 4], [35, 8], [31, 8], [36, 6], [39, 2], [43, 8], [39, 6], [38, 2], [36, 8], [36, 4], [39, 4], [38, 4], [41, 4], [43, 8], [38, 8]],
    kick: [0, 6, 10], snare: [4, 12], k2: 'gallop', runs: ['bend', 'down', 'up', 'tap', 'bend', 'up', 'trill', 'down'] },
  // The candy factory: bright, bouncy, major.
  { name: 'Sugar rush', bpm: 176, scale: [0, 2, 4, 5, 7, 9, 11], root: 3,
    a: ['C0 - m0 m0 C0 - m0 m0 C5 - m5 m5 C7 - m7 m7', 'C0 - m0 m0 C0 - m0 m0 C9 - C7 - C5 - C4 -', 'C0 - m0 m0 C0 - m0 m0 C5 - m5 m5 C7 - m7 m7', 'C9 - m9 m9 C7 - m7 m7 C5 - - - C7 - - -', 'C0 - m0 m0 C0 - m0 m0 C5 - m5 m5 C7 - m7 m7', 'C0 - m0 m0 C0 - m0 m0 C9 - C7 - C5 - C4 -', 'C5 - m5 m5 C5 - m5 m5 C7 - m7 m7 C7 - m7 m7', 'C12 - . . C7 - . . C12 - C11 - C9 - C7 -'],
    b: ['C0 - - - m0 m0 m0 m0 C0 - - - m0 m0 m0 m0', 'C7 - - - m7 m7 m7 m7 C7 - - - m7 m7 m7 m7', 'C9 - - - m9 m9 m9 m9 C9 - - - m9 m9 m9 m9', 'C5 - - - m5 m5 m5 m5 C5 - - - C7 - - -', 'C0 - - - m0 m0 m0 m0 C0 - - - m0 m0 m0 m0', 'C7 - - - m7 m7 m7 m7 C7 - - - m7 m7 m7 m7', 'C5 - - - m5 m5 m5 m5 C7 - - - m7 m7 m7 m7', 'C12 - - - C7 - C7 - C12 - C7 - C12 - - -'],
    mel: [[36, 4], [40, 4], [43, 6], [40, 2], [38, 4], [43, 4], [47, 8], [45, 6], [43, 2], [40, 4], [36, 4], [41, 4], [45, 4], [43, 8], [48, 6], [47, 2], [43, 4], [40, 4], [38, 4], [43, 4], [47, 4], [50, 4], [48, 4], [45, 4], [47, 4], [43, 4], [48, 16]],
    kick: [0, 3, 8, 10], snare: [4, 12], k2: 'eights', runs: ['up', 'tap', 'up', 'bend', 'tap', 'up', 'trill', 'down'] },
  // The mountain pass: fast, on a scale from Japan.
  { name: 'Lantern run', bpm: 192, scale: [0, 2, 3, 7, 8, 12, 14], root: -3,
    a: ['m0 m0 C3 - m0 m0 C2 - m0 m0 C0 - C2 - C3 -', 'm0 m0 C8 - m0 m0 C7 - m0 m0 C3 - C2 - C0 -', 'm0 m0 C3 - m0 m0 C2 - m0 m0 C0 - C2 - C3 -', 'C8 - m8 m8 C7 - m7 m7 C3 - C2 - C0 - - -', 'm0 m0 C3 - m0 m0 C2 - m0 m0 C0 - C2 - C3 -', 'm0 m0 C8 - m0 m0 C7 - m0 m0 C3 - C2 - C0 -', 'm8 m8 m8 m8 C8 - - - m7 m7 m7 m7 C7 - - -', 'C12 - - - C8 - C7 - C3 - C2 - C0 - C0 -'],
    b: ['C0 - - - m0 m0 m0 m0 C0 - - - m0 m0 m0 m0', 'C8 - - - m8 m8 m8 m8 C8 - - - m8 m8 m8 m8', 'C10 - - - m10 m10 m10 m10 C10 - - - m10 m10 m10 m10', 'C7 - - - m7 m7 m7 m7 C7 - - - m7 m7 m7 m7', 'C0 - - - m0 m0 m0 m0 C0 - - - m0 m0 m0 m0', 'C8 - - - m8 m8 m8 m8 C8 - - - m8 m8 m8 m8', 'C5 - - - m5 m5 m5 m5 C5 - - - m5 m5 m5 m5', 'C7 - - - C7 - C7 - C7 - C8 - C7 - - -'],
    mel: [[36, 4], [38, 4], [39, 8], [43, 6], [44, 2], [43, 8], [39, 4], [38, 4], [36, 4], [32, 4], [31, 16], [36, 4], [38, 4], [39, 4], [43, 4], [48, 8], [44, 4], [43, 4], [44, 6], [43, 2], [39, 4], [38, 4], [43, 16]],
    kick: [0, 4, 8, 12], snare: [4, 12], k2: 'all', runs: ['tap', 'up', 'trill', 'up', 'down', 'tap', 'up', 'bend'] },
  ...CLUB,
];
export const BARS = 8, stepOf = s => 60 / s.bpm / 4, lengthOf = s => BARS * 16 * stepOf(s);

const read = bars => { const out = []; bars.join(' ').split(/\s+/).forEach((t, i) => { if (t === '-') { if (out.length) out.at(-1).len++; } else if (t !== '.') out.push({ at: i, len: 1, damp: t[0] === 'm', n: +t.slice(1) }); }); return out; };
// A plucked steel string. `damp` is the side of the hand resting on it.
function string(x, at, sec, f, bright, damp, k) {
  const N = SR / f - 0.5, n0 = Math.floor(N), fr = N - n0, line = filt(hiss((n0 + 2) / SR), 'low', damp ? 1500 : 2600 + bright * 2400).slice(0, n0 + 1), hold = damp ? 0.955 : 0.9985, o = Math.round(at * SR), n = Math.min(Math.round((sec + 0.02) * SR), x.length - o), rel = Math.round(sec * SR); let p = 0, was = 0;
  for (let i = 0; i < n; i++) { const a = line[p], b = line[(p + 1) % (n0 + 1)], v = a * (1 - fr) + b * fr, y = (v * 0.5 + was * 0.5) * hold; was = v; line[p] = y; p = (p + 1) % (n0 + 1); x[o + i] += v * k * (i > rel ? Math.max(0, 1 - (i - rel) / 400) : 1); }
}
// The amplifier: a lot of gain at twice the sample rate, then the cone of a big loudspeaker.
function amp(x, push, tone = 1) {
  filt(x, 'high', 110, 0.7); peak(x, 750, 5, 0.8); const n = x.length, up = new Float32Array(n * 2); for (let i = 0; i < n; i++) { up[i * 2] = x[i]; up[i * 2 + 1] = (x[i] + (x[i + 1] || 0)) / 2; }
  for (let i = 0; i < up.length; i++) up[i] = Math.tanh(up[i] * push + 0.12); filt(up, 'high', 45, 0.7); for (let i = 0; i < up.length; i++) up[i] = Math.tanh(up[i] * 2.6); filt(up, 'low', 5200, 0.7); filt(up, 'low', 5200, 0.7); for (let i = 0; i < n; i++) x[i] = up[i * 2];
  filt(x, 'high', 80, 0.8); peak(x, 125, 3.5, 1); peak(x, 420, -5, 0.8); peak(x, 1700 * tone, 3, 0.9); peak(x, 3100 * tone, 5, 1); filt(x, 'low', 5400 * tone, 0.8); return filt(x, 'low', 6400 * tone, 0.7);
}
function rhythm(song, bars) { const st = stepOf(song), x = buf(lengthOf(song) + 0.4); for (const e of read(bars)) { const f = hz(e.n + song.root), at = e.at * st + between(0, 0.007), sec = e.len * st * (e.damp ? 0.92 : 0.97), t = between(0.9985, 1.0015); string(x, at, sec, f * t, 0.7, e.damp, 1); string(x, at + 0.002, sec, f * 1.4983 * between(0.999, 1.001), 0.7, e.damp, 0.8); if (!e.damp) string(x, at + 0.004, sec, f * 2 * between(0.999, 1.001), 0.8, false, 0.6); } return amp(x, 26); }
function bass(song, bars) { const st = stepOf(song), x = buf(lengthOf(song) + 0.4); for (const e of read(bars)) string(x, e.at * st, e.len * st * 0.95, hz(e.n + song.root) / (e.n + song.root > 6 ? 2 : 1), 1, false, 1); drive(x, 3); const grit = drive(filt(x.slice(), 'high', 500), 7); return peak(add(filt(x, 'low', 900), filt(grit, 'low', 3200), 0, 0.4), 180, 4); }

// ---- drums
const kit = () => ({
  kick: (() => { const x = drive(note(0.26, 170, 'sine', 0.27, 0.001, 0.055), 2.6); add(x, puff(0.03, 'band', 3600, 1.1, 0.0003, 0.005), 0, 1.5); return add(x, puff(0.05, 'low', 700, 0.8, 0.0005, 0.012), 0, 0.8); })(),
  snare: (() => { const x = puff(0.4, 'band', 3000, 0.4, 0.0005, 0.06); add(x, ring(0.25, [[188, 0.05], [334, 0.035, 0.7], [512, 0.02, 0.4]]), 0, 1); add(x, puff(0.36, 'band', 1300, 0.6, 0.004, 0.09), 0.006, 0.5); return drive(x, 2.2); })(),
  hat: puff(0.06, 'high', 7600, 0.8, 0.0003, 0.013), open: puff(0.34, 'high', 6600, 0.8, 0.0004, 0.1), ride: add(ring(0.7, [[3100, 0.12, 0.5], [4630, 0.16, 0.5], [6120, 0.1, 0.4], [8200, 0.08, 0.3]]), puff(0.5, 'high', 6500, 0.7, 0.0004, 0.06), 0, 0.5),
  crash: (() => { const x = puff(2, 'high', 4300, 0.6, 0.001, 0.42); return add(x, ring(1.8, [[2310, 0.3, 0.2], [3270, 0.36, 0.24], [4410, 0.3, 0.2], [5790, 0.25, 0.2], [7330, 0.2, 0.2]]), 0, 0.5); })(), tom: f => drive(add(note(0.4, f, 'sine', 0.55, 0.001, 0.1), puff(0.05, 'band', 2200, 0.8, 0.0004, 0.008), 0, 0.8), 1.8),
});
const put = (x, d, at, k) => add(x, d, at + between(-0.002, 0.003), k * between(0.92, 1.05));
function beat(song, part) { const st = stepOf(song), K = kit(), x = buf(lengthOf(song) + 2), toms = [190, 160, 125, 98].map(f => K.tom(f)); for (let b = 0; b < BARS; b++) for (let i = 0; i < 16; i++) { const at = Math.max(0, (b * 16 + i) * st + 0.003), fill = b === BARS - 1 && i >= 8; if (song.kick.includes(i) && !fill) put(x, K.kick, at, 0.95); if (song.snare.includes(i) && !fill) put(x, K.snare, at, 0.85); if (fill) { put(x, i < 10 ? K.snare : toms[Math.min(3, (i - 10) >> 1)], at, 0.7 + (i % 2 ? -0.1 : 0.12)); if (i % 4 === 0) put(x, K.kick, at, 0.8); } if (!fill && i % 2 === 0) put(x, part === 'b' ? (i % 4 === 0 ? K.open : K.hat) : K.hat, at, i % 4 === 0 ? 0.42 : 0.28); if (i === 0 && b % 4 === 0) put(x, K.crash, at, 0.5); } return x; }
function blast(song, part) { const st = stepOf(song), K = kit(), x = buf(lengthOf(song) + 2); for (let b = 0; b < BARS; b++) for (let i = 0; i < 16; i++) { const at = Math.max(0, (b * 16 + i) * st + 0.003), on = song.k2 === 'all' ? 1 : song.k2 === 'gallop' ? i % 4 !== 1 : i % 2 === 0; if (on && !song.kick.includes(i)) put(x, K.kick, at, i % 2 ? 0.62 : 0.75); if (i % 4 === 0) put(x, K.ride, at, 0.55); if (i === 0 && b % 2 === 0) put(x, K.crash, at, part === 'b' ? 0.42 : 0.3); if (i === 8 && b % 4 === 3) put(x, K.crash, at, 0.4); } return x; }

// ---- the lead: a singing string that slides a little into each note and shakes on the long ones
function lead(song, notes, harmony) {
  const st = stepOf(song), x = buf(lengthOf(song) + 0.5); let p = 0, p2 = 0, f = 0, f2 = 0, lp = 0;
  const third = n => { const s = song.scale, k = ((n - song.root) % 12 + 12) % 12, i = s.indexOf(k); return i < 0 ? n + 3 : n + ((s[(i + 2) % 7] - k + 12) % 12); };
  for (const [n, from, len, bend] of notes) { const want = hz(n), w2 = hz(third(n)), a = Math.round(from * st * SR), L = Math.round(len * st * SR); if (!f) { f = want; f2 = w2; } for (let i = 0; i < L && a + i < x.length; i++) { const t = i / SR, long = Math.max(0, Math.min(1, (t - 0.16) * 6)), goal = bend && t < 0.17 ? 2 ** (-2 * (1 - t / 0.17) / 12) : 1; f += (want * goal - f) * 0.006; f2 += (w2 * goal - f2) * 0.006; const vib = 1 + 0.011 * long * Math.sin(TAU * 5.8 * t); p = (p + f * vib / SR) % 1; p2 = (p2 + f2 * vib / SR) % 1; const s = 2 * p - 1 + (harmony ? 0 : 0.25 * Math.sin(TAU * p * 2)), pickT = 1 + 1.4 * Math.exp(-t * 60), e = Math.min(1, i / 60) * Math.min(1, (L - i) / 160 + 0.12) * (0.75 + 0.25 * Math.exp(-t * 3)); lp += ((harmony ? 2 * p2 - 1 : s) * e * pickT - lp) * 0.35; x[a + i] += lp * 0.5; } }
  amp(x, 7, 0.86); peak(x, 1100, 4, 0.8); const out = x.slice(), d = Math.round(st * 3 * SR); for (let i = d; i < out.length; i++) out[i] += out[i - d] * 0.34; return out;
}
const tune = (mel, root) => { let at = 0; return mel.map(([n, len]) => { const r = [n + root, at, len, len >= 8]; at += len; return r; }); };
function solo(song) {
  const s = song.scale, deg = i => song.root + 24 + s[((i % 7) + 7) % 7] + 12 * Math.floor(i / 7), out = []; let base = 4;
  song.runs.forEach((kind, b) => { const o = b * 16, put = (i, n, len = 1, bend) => out.push([n, o + i, len, bend]); if (kind === 'up') { for (let i = 0; i < 16; i++) put(i, deg(base + (i >> 2) + [0, 1, 2, 1][i % 4])); base += 3; } else if (kind === 'down') { for (let i = 0; i < 16; i++) put(i, deg(base + 7 - (i >> 2) - [0, 1, 2, 3][i % 4])); base = Math.max(3, base - 2); } else if (kind === 'tap') { const c = [[0, 2, 4], [1, 3, 5], [0, 2, 5], [2, 4, 6]]; for (let i = 0; i < 16; i++) { const q = c[(i >> 2) % 4]; put(i, deg(base + [q[2] + 3, q[0], q[1], q[2]][i % 4])); } } else if (kind === 'trill') { for (let i = 0; i < 12; i++) put(i, deg(base + 4 + (i % 2))); put(12, deg(base + 7), 4, true); } else { put(0, deg(base + 4), 6, true); put(6, deg(base + 3), 2); put(8, deg(base + 7), 8, true); } }); return out;
}

// One part of one song, as the layers sound.js mixes: [name, channels].
export function riff(no, part) {
  setDice(no * 31 + part.charCodeAt(0)); const song = SONGS[no]; if (song.club) return clubPart(song, no, part); const bars = song[part], name = `riff:${no}:${part}:`, wide = (l, r) => [l, r], notes = part === 'b' ? tune(song.mel, song.root) : solo(song);
  const l = lead(song, notes, false), h = part === 'b' ? lead(song, notes, true) : l, low = beat(song, part), g = level(bass(song, bars), -21); add(level([low], -15.5)[0], g, 0, 1);
  return [[name + 'gtr', level(wide(rhythm(song, bars), rhythm(song, bars)), -17)], [name + 'low', [low]], [name + 'kick', level([blast(song, part)], -20)], [name + 'lead', level(part === 'b' ? [l, h] : [l], part === 'b' ? -17.5 : -17)]];
}
// One enormous chord, for the power chord and for each new place.
export function hugeChord() { const make = () => { const x = buf(2.6); for (const [n, k] of [[0, 1], [7, 0.8], [12, 0.7], [19, 0.3]]) string(x, between(0, 0.012), 2.4, hz(n) * between(0.998, 1.002), 0.9, false, k); return env(amp(x, 24), 0.001, 0.75, 0.7); }; return [make(), make()]; }
