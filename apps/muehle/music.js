// The music: a slow country waltz for zither, flute and accordion, written for this game and played live.
// It follows the light, so mornings are brisk with a flute and evenings are slower with an accordion.
const hz = n => 440 * 2 ** ((n - 69) / 12);
const NOTES = { C: 0, D: 2, E: 4, F: 6, G: 7, A: 9, B: 11 };           // the tune is in G, so every F is sharp

// One bar to a line of the tune, as note, octave and length in beats: "D5 1" is a crotchet. A bar has three beats.
const bars = text => text.trim().split('\n').map(line => {
  const [chord, tune] = line.split(':'); let beat = 0;
  return { chord: chord.trim(), tune: tune.trim() ? tune.trim().split(',').map(x => {
    const [n, long] = x.trim().split(' '), note = { n: NOTES[n[0]] + 12 * (+n[1] + 1), beat, long: +long }; beat += +long; return note;
  }) : [] };
});
const PARTS = {
  rest: bars(`
    G:
    C:
    G:
    D:`),
  verse: bars(`
    G: D5 1, B4 1, D5 1
    G: G5 2, F5 .5, E5 .5
    C: E5 1, C5 1, E5 1
    G: D5 3
    Am: C5 1, E5 1, C5 1
    D: A4 1.5, B4 .5, C5 1
    G: B4 1, D5 1, B4 1
    D: A4 3
    G: D5 1, B4 1, D5 1
    G: G5 2, F5 .5, E5 .5
    C: E5 1, C5 1, E5 1
    G: D5 3
    Am: C5 1, E5 1, C5 1
    D: F4 1, A4 1, C5 1
    G: B4 1.5, A4 .5, B4 1
    G: G4 3`),
  high: bars(`
    D: F5 1.5, G5 .5, A5 1
    D: A5 1, F5 1, D5 1
    G: G5 1.5, F5 .5, G5 1
    G: B5 2, G5 1
    C: E5 1, G5 1, E5 1
    G: D5 1, G5 1, B4 1
    D: A4 .5, B4 .5, C5 1, A4 1
    G: G4 3`),
  quiet: bars(`
    Em: B4 2, E5 1
    Em: G5 2, F5 1
    Am: E5 2, C5 1
    Em: B4 3
    C: C5 1, D5 1, E5 1
    G: D5 2, B4 1
    Am: C5 1, B4 1, A4 1
    D: A4 3`),
};
const ORDER = ['rest', 'verse', 'high', 'rest', 'quiet', 'high', 'verse', 'rest', 'rest', 'quiet', 'verse', 'rest'];
// Each chord: two bass notes to swap between, then the notes above them.
const CHORDS = { G: [43, 50, 59, 62, 67], C: [48, 43, 60, 64, 67], D: [50, 45, 57, 60, 66], Am: [45, 52, 57, 60, 64], Em: [40, 47, 59, 64, 67] };

// Plays into out. fill(t) books every note that starts before time t.
export function createMusic(ctx, out, { hour = () => 0 } = {}) {
  const sr = ctx.sampleRate, dry = ctx.createGain(), room = ctx.createConvolver(), wet = ctx.createGain();
  const echo = ctx.createBuffer(2, sr * 1.6 | 0, sr);
  for (const c of [0, 1]) { const d = echo.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += (Math.random() * 2 - 1 - low) * 0.35; d[i] = low * (1 - i / d.length) ** 3; } }
  room.buffer = echo; wet.gain.value = 0.5;
  dry.connect(out); dry.connect(room).connect(wet).connect(out);

  // A plucked string: a burst of noise going round a loop as long as one wave, losing its brightness as it goes.
  const strings = new Map();
  function string(n) {
    if (strings.has(n)) return strings.get(n);
    const f = hz(n), secs = n < 55 ? 2.4 : 1.9, len = sr * secs | 0, buf = ctx.createBuffer(1, len, sr), d = buf.getChannelData(0);
    const loop = sr / f - 0.5, whole = Math.floor(loop), part = loop - whole, keep = 0.001 ** (1 / (f * secs * 1.1));
    let low = 0, before = 0, peak = 0;
    for (let i = 0; i < len; i++) {
      let x = 0;
      if (i < whole) { low += (Math.random() * 2 - 1 - low) * 0.3; x = low; }
      const a = i > whole ? d[i - whole] * (1 - part) + d[i - whole - 1] * part : 0;
      d[i] = x + keep * 0.5 * (a + before); before = a;
      peak = Math.max(peak, Math.abs(d[i]));
    }
    for (let i = 0; i < len; i++) d[i] *= Math.min(1, i / 40) * Math.min(1, (len - i) / (sr * 0.2)) / peak;
    strings.set(n, buf);
    return buf;
  }
  function pluck(n, t, vol, side = 0) {
    const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner();
    s.buffer = string(n); g.gain.value = vol; p.pan.value = side;
    s.connect(g).connect(p).connect(dry); s.start(t);
  }
  function flute(n, t, long, vol) {
    const g = ctx.createGain(), shake = ctx.createOscillator(), depth = ctx.createGain(), end = t + long;
    shake.frequency.value = 4.8; depth.gain.setValueAtTime(0, t); depth.gain.linearRampToValueAtTime(long > 0.8 ? 9 : 2, t + Math.min(long, 0.9));
    shake.connect(depth); shake.start(t); shake.stop(end + 0.25);
    for (const [k, v] of [[1, 1], [2, 0.16], [3, 0.05]]) {
      const o = ctx.createOscillator(), h = ctx.createGain();
      o.frequency.value = hz(n) * k; h.gain.value = v; depth.connect(o.detune); o.connect(h).connect(g); o.start(t); o.stop(end + 0.25);
    }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.07); g.gain.setValueAtTime(vol, Math.max(t + 0.07, end - 0.06)); g.gain.linearRampToValueAtTime(0, end + 0.2);
    g.connect(dry);
  }
  // Two reeds a hair out of tune with each other, behind a soft filter.
  function reeds(n, t, long, vol, bright = 900) {
    const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = bright;
    for (const c of [-5, 5]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = c; o.connect(f); o.start(t); o.stop(t + long + 0.45); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.3, long * 0.4)); g.gain.setValueAtTime(vol, t + long); g.gain.linearRampToValueAtTime(0, t + long + 0.4);
    f.connect(g).connect(dry);
  }

  const loose = amount => (Math.random() - 0.5) * amount;               // nobody plays exactly in time
  let at = ctx.currentTime + 0.3, part = 0, bar = 0, held = '', swap = false;
  function playBar() {
    const k = hour(), name = ORDER[part], music = PARTS[name], { chord, tune } = music[bar], beat = 60 / (102 - k * 22);
    const [low, other, ...upper] = CHORDS[chord], t = at, last = bar === music.length - 1;
    swap = chord === held && !swap; held = chord;                       // a new chord starts from its own bass note
    pluck(swap ? other : low, t, 0.34);
    if (name === 'rest') [0, 1, 2, 1].forEach((i, j) => pluck(upper[i], t + beat * (j * 0.5 + 1) + loose(0.012), 0.15, -0.3));
    else for (const b of last ? [1] : [1, 2]) upper.forEach((n, i) => pluck(n, t + beat * b + i * 0.014 + loose(0.01), 0.1, -0.3));
    // the accordion holds the chord once the sun is getting low, and always in the quiet part
    const hold = Math.max(name === 'quiet' ? 0.6 : 0, Math.min(1, k * 1.8 - 0.4));
    if (hold > 0) upper.forEach(n => reeds(n - (n > 64 ? 12 : 0), t, beat * 2.9, 0.016 * hold));
    const lead = name === 'quiet' ? (k > 0.55 ? 'reeds' : 'flute') : name === 'high' && k < 0.7 ? 'flute' : 'zither';
    for (const { n, beat: b, long } of tune) {
      const when = t + b * beat + loose(0.014), secs = long * beat;
      if (lead === 'flute') flute(n, when, secs * 0.92, 0.055);
      else if (lead === 'reeds') reeds(n, when, secs * 0.9, 0.05, 1500);
      else {
        pluck(n, when, 0.42, 0.2);
        if (long >= 2) pluck(n === 67 ? n : n - 3, when + beat * 1.5, 0.13, 0.35);      // an answer under a long note
      }
    }
    at += beat * 3 * (last && name !== 'rest' ? 1.06 : 1);      // a small breath at the end of a part
    if (last) { bar = 0; part = (part + 1) % ORDER.length; } else bar++;
  }
  return {
    fill(until) {
      if (at < ctx.currentTime) at = ctx.currentTime + 0.1;               // fell behind, so pick up from here
      while (at < until) playBar();
    },
  };
}
