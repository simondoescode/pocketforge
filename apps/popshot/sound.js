// Every sound is made here in the browser: no recordings. A gunshot is five layers (crack, body, thump, mechanism, tail),
// each built a few times over so automatic fire never sounds like a loop.
let ac, out, wet, dry, muffle, noise, bank = {}, vol = .9;
const rnd = (a, b) => a + Math.random() * (b - a);
const live = [];

function buffer(secs, fill, channels = 1) {
  const b = ac.createBuffer(channels, Math.ceil(secs * ac.sampleRate), ac.sampleRate);
  for (let c = 0; c < channels; c++) fill(b.getChannelData(c), ac.sampleRate, c);
  return b;
}
/** Noise through a one-pole low-pass whose cutoff falls from f0 to f1, with a sharp start and an exponential fade. */
function burst(d, sr, at, decay, f0, f1, gain, hp = 0) {
  let lp = 0, lp2 = 0, low = 0;
  for (let i = Math.floor(at * sr); i < d.length; i++) {
    const t = i / sr - at, e = Math.exp(-t / decay);
    if (e < 1e-4) break;
    const f = f1 + (f0 - f1) * Math.exp(-t / (decay * .6)), k = 1 - Math.exp(-6.283 * f / sr);
    lp += k * (Math.random() * 2 - 1 - lp); lp2 += k * (lp - lp2);
    low += (1 - Math.exp(-6.283 * hp / sr)) * (lp2 - low);
    d[i] += (lp2 - (hp ? low : 0)) * e * gain;
  }
}
function ring(d, sr, at, freqs, decay, gain) {
  for (let i = Math.floor(at * sr); i < d.length; i++) {
    const t = i / sr - at, e = Math.exp(-t / decay);
    if (e < 1e-4) break;
    let s = 0;
    freqs.forEach((f, k) => { s += Math.sin(6.283 * f * t + k) / (k + 1) * Math.exp(-t * k * 14); });
    d[i] += s * e * gain * Math.min(1, t * 4000);
  }
}
function shape(d, drive, peak) {
  let m = 0;
  for (let i = 0; i < d.length; i++) { d[i] = Math.tanh(d[i] * drive); m = Math.max(m, Math.abs(d[i])); }
  for (let i = 0; i < d.length; i++) d[i] *= peak / (m || 1);
}

/** What makes each gun's voice. crack: how sharp. body, tail: [cutoff from, to, fade, strength]. ring: the note of its metal. thump: [pitch, fade, strength]. works: when the bolt is heard. */
const VOICES = {
  l85: { crack: 5.2, body: [5200, 700, .034, 4.6], tail: [1900, 320, .055, 3.2], ring: [425, 710, .028, .32], thump: [46, .062, 1.25], works: [.031, .068], bolt: 2400 },
  m4: { crack: 6.4, body: [7600, 1050, .026, 4.8], tail: [2600, 420, .042, 2.7], ring: [610, 1130, .02, .26], thump: [58, .046, 1.05], works: [.026, .056], bolt: 3100 },
  mp5: { crack: 2.4, body: [4300, 820, .021, 4.4], tail: [1700, 480, .03, 2.1], ring: [820, 1390, .024, .4], thump: [74, .034, .8], works: [.02, .048], bolt: 2750 },
  r870: { crack: 4.4, body: [3600, 330, .062, 6.4], tail: [1200, 170, .15, 5.2], ring: [190, 310, .05, .3], thump: [36, .13, 2.5], works: [], len: .8 },
  k98: { crack: 7.8, body: [6400, 460, .048, 6], tail: [1700, 210, .12, 4.6], ring: [290, 505, .06, .3], thump: [40, .1, 2], works: [], len: .75 },
  g17: { crack: 3, body: [5000, 900, .02, 4.2], tail: [1900, 520, .028, 2], ring: [960, 1610, .018, .34], thump: [80, .03, .75], works: [.018, .042], bolt: 3300 },
  deagle: { crack: 6.2, body: [4600, 420, .042, 6], tail: [1500, 230, .09, 4], ring: [330, 560, .04, .34], thump: [42, .09, 2], works: [.034, .08], bolt: 2100, len: .6 },
};
/** full: with parts fitted. quiet: through a suppressor. */
function shot(V, full, quiet) {
  return buffer(V.len || .42, (d, sr) => {
    if (quiet) {
      // Mostly air and the working parts, with a soft knock underneath.
      burst(d, sr, 0, .016, 3400, 600, 2.4, 160); burst(d, sr, .004, .05, 1500, 260, 2.1); burst(d, sr, .002, .09, 5200, 2600, .28, 1800); const f0 = V.thump[0] * 1.6;
      for (let i = 0; i < d.length; i++) { const t = i / sr; d[i] += Math.sin(6.283 * (f0 + 60 * Math.exp(-t / .012)) * t) * Math.exp(-t / .03) * .8; }
      for (const t of V.works) { burst(d, sr, t, .005, 8000, 3000, 1.1, 1500); ring(d, sr, t, [V.bolt * rnd(.97, 1.03), V.bolt * 1.55], .016, .24); } shape(d, 1.3, .62); return;
    }
    // Crack: the supersonic N-wave, then a bright burst.
    const n = Math.floor(sr * .0011);
    for (let i = 0; i < n; i++) d[i] += (1 - 2 * i / n) * 2.6;
    burst(d, sr, .0004, .006, 15000, 5000, V.crack, 900); const B = V.body, A = V.tail, up = full ? 1.18 : 1;
    // Body: the gun's own bark. Two overlapping bursts give the L85 its flat, slightly hollow note.
    burst(d, sr, .001, B[2], B[0], B[1], B[3] * up, 120);
    burst(d, sr, .012, A[2], A[0], A[1], A[3] * (full ? 1.35 : 1));
    ring(d, sr, .001, [V.ring[0] * rnd(.965, 1.035), V.ring[1] * rnd(.97, 1.03)], V.ring[2], V.ring[3]);
    // Thump: weight on headphones.
    for (let i = 0; i < d.length; i++) {
      const t = i / sr, f = V.thump[0] + V.thump[0] * 2.6 * Math.exp(-t / .018);
      d[i] += Math.sin(6.283 * f * t) * Math.exp(-t / (V.thump[1] * (full ? 1.35 : 1))) * V.thump[2] * (full ? 1.35 : 1);
    }
    // Mechanism: bolt back, bolt home.
    V.works.forEach((t, i) => { t += rnd(-.002, .002); burst(d, sr, t, .004 + i * .002, 9000, 3500, .85, 1600); if (i) ring(d, sr, t, [V.bolt * rnd(.96, 1.04), V.bolt * 1.55, V.bolt * 2.2], .016, .16); });
    shape(d, 1.5, .95);
  });
}
/** The echo of the room: a few hard early reflections, then a dark wash. Used as a reverb for everything. */
function room() {
  return buffer(1.5, (d, sr, c) => {
    let lp = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / sr, k = 1 - Math.exp(-6.283 * (900 + 6500 * Math.exp(-t / .16)) / sr);
      lp += k * (Math.random() * 2 - 1 - lp);
      d[i] = lp * Math.exp(-t / .3) * Math.min(1, t / .02) * .55;
    }
    [.011, .019, .027, .038, .052, .071, .094].forEach((t, j) => {
      const i = Math.floor((t + c * .0017 * (j % 3)) * sr);
      for (let q = 0; q < 40; q++) d[i + q] += (Math.random() * 2 - 1) * Math.exp(-q / 12) * .9 / (1 + j * .5);
    });
  }, 2);
}
/** A voice: a rough buzz, sliding in pitch, through two hollows, with breath on top. */
function throat(d, sr, f0, slide, hollow, rough) {
  let p = 0, wob = 0; const y = hollow.map(() => [0, 0]), n = d.length, v = rnd(4, 7);
  for (let i = 0; i < n; i++) {
    const t = i / n, s = i / sr; wob += (Math.random() * 2 - 1 - wob) * .002; const f = f0 * (1 + (slide - 1) * t) * (1 + .04 * Math.sin(s * v * 6.283) + wob * 2.5 * rough); p += f / sr; const q = p % 1, x = (1 - 2 * q) * (.6 + .4 * Math.sin(p * 3.14)) + (Math.random() * 2 - 1) * (.25 + .3 * rough * t); let o = 0;
    hollow.forEach((h, k) => { const w = 6.283 * h * (1 - .25 * t) / sr, r = .985, a = y[k], z = x * .03 + 2 * r * Math.cos(w) * a[0] - r * r * a[1]; a[1] = a[0]; a[0] = z; o += z / (k + 1); });
    d[i] = o * Math.min(1, t * 7) * Math.min(1, (1 - t) * 3.2);
  }
  shape(d, 1.1, .75);
}
const clack = (parts, len = .2) => buffer(len, (d, sr) => {
  for (const [at, f, dec, g] of parts) { burst(d, sr, at, dec, f * 2.5, f, g, f * .35); ring(d, sr, at, [f, f * 1.51, f * 2.27], dec * 2.2, g * .22); }
  shape(d, 1.1, .7);
});

/** The working parts of each gun: [start, note, fade, strength] for every knock. */
const WORKS = {
  l85: { out: [[[0, 1500, .006, 1], [.035, 700, .012, .8]]], in: [[[0, 620, .012, 1], [.024, 1900, .007, 1.2]]], bolt: [[[0, 2100, .007, 1], [.075, 1250, .012, 1.4], [.082, 3300, .006, .7]], .26] },
  m4: { out: [[[0, 2500, .004, .7], [.028, 1050, .012, .9], [.06, 520, .012, .35]]], in: [[[0, 480, .013, .9], [.03, 860, .01, .8], [.052, 2900, .005, 1.2]]], bolt: [[[0, 1700, .005, .6], [.022, 950, .012, 1.5], [.028, 3600, .009, 1], [.05, 1900, .02, .3]], .24] },
  mp5: { back: [[[0, 1300, .02, .45], [.03, 1700, .02, .5], [.085, 2600, .006, 1.2]], .2], out: [[[0, 1900, .005, .8], [.03, 1250, .009, .6]]], in: [[[0, 900, .009, .8], [.022, 2350, .006, 1.1]]], slap: [[[0, 340, .009, 1], [.012, 2100, .008, .8], [.05, 1050, .012, 1.7], [.054, 3900, .012, 1]], .26] },
  r870: { shell: [[[0, 1500, .006, .4], [.05, 480, .01, .7], [.1, 2700, .005, .9], [.12, 1200, .012, .9]], .24], pumpBack: [[[0, 950, .016, .7], [.03, 780, .018, .8], [.07, 1350, .012, 1.7], [.076, 3100, .006, .6]], .22], pumpFwd: [[[0, 1100, .015, .6], [.045, 760, .014, 1.6], [.05, 2300, .012, 1.1], [.062, 420, .016, .8]], .24] },
  g17: { out: [[[0, 2700, .004, .7], [.03, 1500, .008, .6]]], in: [[[0, 800, .009, .8], [.02, 2600, .005, 1.1]]], slide: [[[0, 1900, .006, .6], [.03, 1150, .01, 1.3], [.036, 3700, .007, .9]], .2] },
  deagle: { out: [[[0, 2100, .005, .8], [.035, 1000, .012, .8]]], in: [[[0, 560, .012, 1], [.026, 1900, .007, 1.2]]], slide: [[[0, 1400, .009, .8], [.045, 780, .014, 1.6], [.052, 2700, .009, 1]], .24] },
  k98: { boltUp: [[[0, 1450, .008, .9], [.03, 2600, .005, .6]]], boltBack: [[[0, 1900, .024, .35], [.045, 1600, .02, .4], [.085, 980, .014, 1.5], [.09, 2900, .006, .6]], .22], clip: [[[0, 2300, .005, .9], [.03, 1350, .008, .7]]], rounds: [[[0, 2500, .004, .5], [.028, 2350, .004, .55], [.056, 2250, .004, .6], [.084, 2100, .004, .65], [.115, 1100, .011, 1.2]], .24], boltFwd: [[[0, 1750, .022, .4], [.04, 1450, .02, .45], [.075, 860, .013, 1.3]], .2], boltDown: [[[0, 2450, .006, .9], [.016, 1250, .011, 1.2]]] },
};
let want = 'l85';
/** Makes a gun's sounds the first time it is picked up. */
export function voice(id) {
  want = id; if (!ac || bank[`${id}.shot`]) return; const V = VOICES[id], some = (n, f) => Array.from({ length: n }, f);
  bank[`${id}.shot`] = some(4, () => shot(V, false)); bank[`${id}.full`] = some(4, () => shot(V, true)); if (id === 'm4' || id === 'mp5' || id === 'g17') bank[`${id}.quiet`] = some(4, () => shot(V, false, true));
  for (const [k, a] of Object.entries(WORKS[id])) bank[`${id}.${k}`] = [clack(...a)];
}
/** The noises of zombies, made when they are first wanted. */
export function undead() {
  if (!ac || bank.groan) return; const many = (n, f) => Array.from({ length: n }, f);
  Object.assign(bank, {
    // The undead: a throat with two hollow notes in it, never quite the same twice.
    groan: many(6, v => buffer(rnd(1, 1.7), (d, sr) => throat(d, sr, rnd(62, 96), rnd(.7, 1), [rnd(420, 620), rnd(880, 1250)], .5))),
    shriek: many(3, () => buffer(rnd(.6, .9), (d, sr) => throat(d, sr, rnd(190, 260), 1.35, [rnd(900, 1200), rnd(1900, 2500)], .9))),
    swipe: many(3, () => buffer(.3, (d, sr) => { let lp = 0; for (let i = 0; i < d.length; i++) { const t = i / d.length, k = 1 - Math.exp(-6.283 * (500 + 2600 * Math.sin(t * 3.14)) / sr); lp += k * (Math.random() * 2 - 1 - lp); d[i] = lp * Math.sin(t * 3.14) ** 2; } shape(d, 1.2, .6); })),
    dig: many(3, () => buffer(1.1, (d, sr) => { for (let i = 0; i < 9; i++) burst(d, sr, rnd(0, .8), rnd(.02, .07), rnd(600, 1600), 160, rnd(.8, 2)); shape(d, 1.1, .6); })),
    toll: [buffer(2.6, (d, sr) => { ring(d, sr, 0, [98, 147, 233, 311], 1.1, .8); burst(d, sr, 0, .03, 1800, 200, 1.4); ring(d, sr, .9, [92.5, 139], 1, .5); shape(d, 1.2, .8); })],
    crate: [buffer(.5, (d, sr) => { burst(d, sr, 0, .01, 3000, 700, 1.4, 300); ring(d, sr, .01, [310, 520], .03, .4); burst(d, sr, .12, .09, 1500, 500, .6, 300); burst(d, sr, .3, .02, 900, 180, 1.8); shape(d, 1.1, .6); })],
  });
}
function build() {
  const many = (n, f) => Array.from({ length: n }, f);
  bank = {
    // Heard from the other end of the gun: less crack, more body.
    enemy: many(4, () => buffer(.4, (d, sr) => { burst(d, sr, 0, .008, 9000, 3000, 3, 500); burst(d, sr, .002, .06, 2600, 380, 4.5); ring(d, sr, 0, [92, 61], .09, 1); shape(d, 1.4, .9); })),
    dry: [clack([[0, 2600, .004, 1]], .06)],
    raise: many(2, () => buffer(.12, (d, sr) => { burst(d, sr, 0, .03, 2600, 900, .8, 500); shape(d, 1, .28); })),
    hit: many(3, () => buffer(.07, (d, sr) => { burst(d, sr, 0, .005, 7000, 3500, 1.6, 1500); ring(d, sr, 0, [rnd(1750, 1850)], .012, .5); shape(d, 1.2, .6); })),
    head: many(3, () => buffer(.34, (d, sr) => { burst(d, sr, 0, .006, 12000, 5000, 2.4, 2500); ring(d, sr, .001, [rnd(3080, 3160), 4730, 6890, 8110], .07, .75); shape(d, 1.3, .75); })),
    kill: [buffer(.3, (d, sr) => { burst(d, sr, 0, .02, 1600, 200, 2); ring(d, sr, .003, [190, 128], .07, .9); ring(d, sr, .06, [880, 1320], .05, .16); shape(d, 1.3, .8); })],
    flesh: many(3, () => buffer(.12, (d, sr) => { burst(d, sr, 0, .018, 1300, 260, 2.4); burst(d, sr, .006, .01, 4200, 1500, .7, 800); shape(d, 1.2, .7); })),
    wall: many(4, () => buffer(.2, (d, sr) => { burst(d, sr, 0, .012, 5200, 900, 2, 200); burst(d, sr, .02, .05, 3000, 1400, .25, 900); shape(d, 1.1, .6); })),
    metal: many(3, () => buffer(.4, (d, sr) => { burst(d, sr, 0, .005, 9000, 3000, 1.6, 900); const f = rnd(900, 1500); ring(d, sr, 0, [f, f * 1.47, f * 2.09, f * 2.56], .09, .8); shape(d, 1.1, .6); })),
    coins: many(3, () => buffer(.6, (d, sr) => { for (let i = 0; i < 7; i++) { const f = rnd(2900, 4700); ring(d, sr, i * rnd(.03, .07), [f, f * 1.52, f * 2.3], .05, .4 / (1 + i * .25)); } shape(d, 1, .35); })),
    casing: many(4, () => buffer(.3, (d, sr) => { const f = rnd(4300, 5400); [0, .075, .125, .16].forEach((t, i) => ring(d, sr, t + rnd(0, .012), [f * rnd(.97, 1.03), f * 1.62], .016, .5 / (i + 1))); shape(d, 1, .3); })),
    step: many(5, () => buffer(.16, (d, sr) => { burst(d, sr, 0, .014, 1100, 260, 2); burst(d, sr, .03, .016, 2600, 900, .4, 400); shape(d, 1, .5); })),
    land: [buffer(.3, (d, sr) => { burst(d, sr, 0, .03, 900, 140, 2.6); burst(d, sr, .045, .02, 1600, 400, .9); shape(d, 1.1, .8); })],
    hurt: many(3, () => buffer(.26, (d, sr) => { burst(d, sr, 0, .03, 900, 130, 3); ring(d, sr, 0, [74, 52], .07, 1.1); shape(d, 1.4, .95); })),
    beat: [buffer(.5, (d, sr) => { ring(d, sr, 0, [54, 81], .055, 1); ring(d, sr, .17, [47, 70], .06, .75); shape(d, 1.2, .9); })],
    down: [buffer(1.6, (d, sr) => { ring(d, sr, 0, [2960], .8, .16); burst(d, sr, 0, .3, 400, 60, 2.4); shape(d, 1.2, .8); })],
    fall: [buffer(.35, (d, sr) => { burst(d, sr, 0, .04, 700, 120, 2.6); burst(d, sr, .09, .035, 900, 200, 1.3); shape(d, 1.1, .7); })],
    earned: [buffer(.7, (d, sr) => { [[0, 392], [.09, 523], [.18, 784]].forEach(([t, f]) => ring(d, sr, t, [f, f * 2.01, f * 3.02], .16, .5)); burst(d, sr, 0, .02, 4000, 900, .5, 600); shape(d, 1.1, .55); })],
    spot: [buffer(.6, (d, sr) => { burst(d, sr, 0, .01, 6000, 1500, 1.6, 500); ring(d, sr, .004, [118, 236, 355], .3, .5); shape(d, 1.2, .6); })],
    powerdown: [buffer(1.9, (d, sr) => { burst(d, sr, 0, .012, 7000, 900, 2.2, 300); burst(d, sr, .22, .01, 6000, 900, 1.3, 300); let p = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, f = 100 * Math.exp(-t * 1.5) + 22; p += 6.283 * f / sr; d[i] += (Math.sin(p) + .5 * Math.sin(p * 2) + .3 * Math.sign(Math.sin(p * 3))) * .55 * Math.exp(-t * 1.5); } shape(d, 1.2, .8); })],
    powerup: [buffer(1.1, (d, sr) => { let p = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, f = 100 - 70 * Math.exp(-t * 5); p += 6.283 * f / sr; d[i] += (Math.sin(p) + .5 * Math.sin(p * 2)) * .5 * Math.min(1, t * 6) * Math.exp(-Math.max(0, t - .5) * 5); } burst(d, sr, .12, .008, 7000, 1500, 1.4, 500); burst(d, sr, .3, .008, 7000, 1500, 1.1, 500); shape(d, 1.1, .6); })],
    whoosh: [buffer(.7, (d, sr) => { let lp = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, k = 1 - Math.exp(-6.283 * (300 + 1500 * t) / sr); lp += k * (Math.random() * 2 - 1 - lp); d[i] = lp * Math.sin(Math.min(1, t / .65) * Math.PI) ** 2; } shape(d, 1.4, .6); })],
    gull: many(3, () => buffer(1, (d, sr) => { let at = 0; for (let k = 0; k < 3; k++) { const len = rnd(.17, .26), f0 = rnd(1150, 1350); let p = 0; for (let i = 0; i < len * sr; i++) { const t = i / sr / len, f = f0 * (1 + .38 * Math.sin(Math.min(1, t * 1.6) * Math.PI) - .22 * t); p += 6.283 * f / sr; d[Math.floor(at * sr) + i] += (Math.sin(p) + .6 * Math.sin(p * 2) + .45 * Math.sin(p * 3)) * Math.sin(t * Math.PI) ** .6 * (.8 + .2 * Math.sin(i * .02)); } at += len + rnd(.03, .07); } shape(d, 1.6, .55); })),
    zap: many(2, () => buffer(.5, (d, sr) => { burst(d, sr, 0, .02, 9000, 1200, 3, 400); ring(d, sr, 0, [rnd(1500, 1800), 2710, 4130], .06, .6); burst(d, sr, .03, .09, 3000, 300, 2); shape(d, 1.6, .85); })),
    siren: [buffer(1.95, (d, sr) => { let p = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, f = 210 + 330 * Math.sin(Math.min(1, t / 1.85) * Math.PI) ** .8; p += 6.283 * f / sr; d[i] = (Math.sin(p) + .55 * Math.sin(p * 2 + .3) + .3 * Math.sin(p * 3)) * Math.min(1, t * 8) * Math.min(1, (1.95 - t) * 6); } shape(d, 1.5, .6); })],
    wave: [buffer(5.2, (d, sr) => { let a = 0, b = 0, c = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, e = Math.min(1, t / 1.1) ** 2 * Math.exp(-Math.max(0, t - 2.4) * .95), n = Math.random() * 2 - 1; a += .012 * (n - a); b += .11 * (n - b); c += .45 * (n - c); d[i] = (a * 7 + b * 1.7 * (.7 + .3 * Math.sin(t * 9)) + (c - b) * .5 * Math.min(1, t / 1.6)) * e; } shape(d, 1.5, .95); })],
    thud: [buffer(1.1, (d, sr) => { burst(d, sr, 0, .02, 3000, 300, 1.8); burst(d, sr, .01, .16, 700, 70, 2.2); let p = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, f = 38 + 70 * Math.exp(-t / .03); p += 6.283 * f / sr; d[i] += Math.sin(p) * Math.exp(-t / .22) * 1.3; } shape(d, 1.3, .85); })],
    smash: many(3, () => buffer(.7, (d, sr) => { burst(d, sr, 0, .008, 14000, 4000, 2.6, 1800); burst(d, sr, .01, .07, 9000, 3800, .7, 2600); for (let i = 0; i < 16; i++) { const t = rnd(.005, .34) ** 1.3, f = rnd(2600, 7400); ring(d, sr, t, [f, f * 1.43], rnd(.012, .05), rnd(.1, .36)); } shape(d, 1.2, .75); })),
    splinter: many(3, () => buffer(.6, (d, sr) => { burst(d, sr, 0, .012, 4200, 500, 3, 120); burst(d, sr, .006, .06, 1500, 260, 2.2); for (let i = 0; i < 9; i++) { const t = rnd(.02, .34); burst(d, sr, t, rnd(.004, .012), rnd(1800, 4200), 700, rnd(.4, 1.1), 260); ring(d, sr, t, [rnd(380, 900)], .018, .22); } shape(d, 1.2, .8); })),
    clink: many(3, () => buffer(.2, (d, sr) => { burst(d, sr, 0, .012, 2400, 500, 2.2); ring(d, sr, .002, [rnd(620, 760), 1180], .03, .5); shape(d, 1.2, .7); })),
    crack: [buffer(.5, (d, sr) => { burst(d, sr, 0, .02, 5200, 900, 2.6, 300); for (let i = 0; i < 6; i++) burst(d, sr, rnd(.03, .24), .008, rnd(2600, 6000), 1200, rnd(.4, 1.1), 500); ring(d, sr, 0, [330, 211], .07, .7); shape(d, 1.3, .8); })],
    mend: [buffer(.7, (d, sr) => { burst(d, sr, 0, .05, 5200, 2400, .5, 1500); [[.08, 523], [.17, 659], [.26, 880]].forEach(([t, f]) => ring(d, sr, t, [f, f * 2], .14, .4)); shape(d, 1, .5); })],
    strap: [buffer(.45, (d, sr) => { burst(d, sr, 0, .03, 1500, 300, 1.8); burst(d, sr, .12, .05, 5200, 2600, .5, 1500); burst(d, sr, .24, .006, 4200, 1600, 1.6, 600); ring(d, sr, .24, [1350, 2100], .012, .3); shape(d, 1.1, .7); })],
    go: [buffer(.3, (d, sr) => { ring(d, sr, 0, [740, 1110], .12, .6); shape(d, 1, .4); })],
  };
}

/** Must be called from a tap or key press. */
export function wake() {
  if (!ac) {
    // An iPhone on silent mutes web audio unless the page says it is playing media.
    try { navigator.audioSession.type = 'playback'; } catch (e) {}
    ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    const lim = ac.createDynamicsCompressor();
    lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 9; lim.attack.value = .001; lim.release.value = .12;
    out = ac.createGain(); out.gain.value = vol;
    muffle = ac.createBiquadFilter(); muffle.type = 'lowpass'; muffle.frequency.value = 20000; muffle.Q.value = .3;
    dry = ac.createGain(); wet = ac.createConvolver(); wet.buffer = room();
    const wg = ac.createGain(); wg.gain.value = .8;
    dry.connect(muffle); wet.connect(wg).connect(muffle); muffle.connect(lim).connect(out).connect(ac.destination);
    build(); voice('l85'); voice(want);
  }
  if (ac.state !== 'running') ac.resume();
}
export const setVolume = v => { vol = v; if (out) out.gain.setTargetAtTime(v, ac.currentTime, .02); };
export const latency = () => ac ? ((ac.baseLatency || 0) + (ac.outputLatency || 0)) * 1000 : 0;
export const hush = () => { if (ac && ac.state === 'running') ac.suspend(); };

/** name, { gain, pitch, echo, at:[x,y,z], blocked } */
/** A sound that fails is only a missing sound: it must never stop the game. */
export function play(name, o) { try { sound(name, o); } catch (e) { play.error = String(e); } }
const SMALL = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
function sound(name, { gain = 1, pitch = .03, echo = .12, at, blocked, delay = 0, slow = 1 } = {}) {
  if (!ac || ac.state !== 'running' || !bank[name]) return;
  for (let i = live.length; i--;) if (live[i].end < ac.currentTime) live.splice(i, 1);
  if (live.length > (SMALL ? 16 : 26)) { // Too many at once: the faintest goes, faded so it doesn't click. It used to be the oldest, which could be a shot right beside you.
    let i = 0; for (let k = 1; k < live.length; k++) if (live[k].loud < live[i].loud) i = k; const [old] = live.splice(i, 1); try { old.g.gain.setTargetAtTime(0, ac.currentTime, .012); old.s.stop(ac.currentTime + .06); } catch (e) {} }
  const s = ac.createBufferSource(), g = ac.createGain(), set = bank[name];
  s.buffer = set[Math.floor(Math.random() * set.length)];
  s.playbackRate.value = slow * (1 + rnd(-pitch, pitch)); g.gain.value = gain * rnd(.93, 1.04);
  let end = s;
  if (at) {
    const l = ear.p, dist = Math.hypot(at[0] - l[0], at[1] - l[1], at[2] - l[2]);
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = (blocked ? 900 : 18000) / (1 + dist / 14);
    const p = ac.createPanner(); p.panningModel = SMALL && name !== 'enemy' ? 'equalpower' : 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 2.5; p.rolloffFactor = .9;
    if (p.positionX) { p.positionX.value = at[0]; p.positionY.value = at[1]; p.positionZ.value = at[2]; } else p.setPosition(...at);
    s.connect(f).connect(p); end = p; echo *= 1 + dist / 12;
  }
  end.connect(g); g.connect(dry);
  if (echo) { const e = ac.createGain(); e.gain.value = echo; g.connect(e).connect(wet); }
  s.start(ac.currentTime + delay);
  live.push({ s, g, loud: gain / (at ? 1 + Math.hypot(at[0] - ear.p[0], at[1] - ear.p[1], at[2] - ear.p[2]) / 4 : 1), end: ac.currentTime + delay + s.buffer.duration });
}

const ear = { p: [0, 0, 0] };
export function listen(p, f) {
  if (![p.x, p.y, p.z, f.x, f.y, f.z].every(Number.isFinite)) return;
  ear.p = [p.x, p.y, p.z];
  if (!ac) return;
  const l = ac.listener;
  if (l.positionX) {
    l.positionX.value = p.x; l.positionY.value = p.y; l.positionZ.value = p.z;
    l.forwardX.value = f.x; l.forwardY.value = f.y; l.forwardZ.value = f.z; l.upX.value = 0; l.upY.value = 1; l.upZ.value = 0;
  } else { l.setPosition(p.x, p.y, p.z); l.setOrientation(f.x, f.y, f.z, 0, 1, 0); }
}
/** 0 = hurt badly, 1 = fine. */
export function wounded(k) { if (muffle) muffle.frequency.setTargetAtTime(600 + 19000 * k * k, ac.currentTime, .06); }
