// The soundtrack: "Dumpling's Round", an original tune for marimba, pizzicato bass, ukulele and glockenspiel, played live.
// The band never stops between steps. Each step just brings players in or sends them out, so the tune is always in the same place.
const hz = n => 440 * 2 ** ((n - 69) / 12);
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 10 };             // the tune is in F, so every B is flat
export const BPM = 108, SPB = 60 / BPM;                                 // steps are quavers, eight to a bar
const LEVEL = 0.32;                                                     // well under the voices and effects
const SWING = 0.13 * SPB;

// One bar to a line: chord, then note, octave and length in quavers. "-" is a rest.
const bars = t => t.trim().split('\n').map(l => { const [chord, tune] = l.split(':'); let at = 0;
  return { chord: chord.trim(), tune: tune.trim().split(',').filter(Boolean).flatMap(x => { const [n, d] = x.trim().split(' '), long = +d, start = at; at += long; return n === '-' ? [] : [{ at: start, long, n: NOTE[n[0]] + 12 * (+n[1] + 1) }]; }) }; });
const A = `
  F: C5 1, A4 1, C5 1, D5 1, C5 2, - 2
  Dm: A4 1, F4 1, A4 1, C5 1, A4 2, - 2
  B: B4 2, D5 1, B4 1, G4 2, B4 2
  C: A4 1, G4 1, E4 1, G4 1, C5 3, - 1`;
const PARTS = {
  one: bars(A + `
  F: C5 1, A4 1, C5 1, D5 1, F5 2, - 2
  Dm: E5 1, D5 1, A4 1, D5 1, F5 2, D5 2
  C: B4 1, A4 1, G4 1, D5 1, C5 2, E4 2
  F: F4 3, - 1, C5 1, - 1, F4 1, - 1`),
  two: bars(`
  B: D5 3, F5 1, D5 2, B4 2
  F: C5 3, D5 1, C5 2, A4 2
  C: B4 1, C5 1, B4 1, A4 1, G4 2, E4 2
  F: A4 2, C5 2, F4 2, - 2
  B: D5 1, E5 1, F5 2, D5 2, B4 2
  Am: C5 1, D5 1, E5 2, C5 2, A4 2
  Gm: B4 2, D5 2, G4 2, B4 2
  C: C5 1, B4 1, A4 1, G4 1, C5 2, - 2`),
  rest: bars(`
  F:
  Dm:
  Gm:
  C:`)
};
const SONG = [...PARTS.one, ...PARTS.one, ...PARTS.two, ...PARTS.one, ...PARTS.rest, ...PARTS.two, ...PARTS.one, ...PARTS.rest];
export const STEPS = SONG.length * 8;
const CHORDS = { F: [53, 57, 60, 65], Dm: [50, 57, 62, 65], B: [46, 58, 62, 65], C: [48, 55, 60, 64], Am: [45, 57, 60, 64], Gm: [43, 58, 62, 67] };

// Who plays in each step of the game, and how loud.
const SEATS = { lead: 0, bass: 0, uke: -0.4, drums: 0.15, bells: 0.45 }; // where each part sits, left to right
const BAND = {
  home:   { lead: 1, bass: 1, uke: 1, drums: 0.8, bells: 0.5 },
  visit:  { lead: 1, bass: 0.9, uke: 0.8, drums: 0.4, bells: 0 },
  dough:  { lead: 0.7, bass: 1.2, uke: 0.7, drums: 0.9, bells: 0 },
  sauce:  { lead: 0.6, bass: 0.7, uke: 0.6, drums: 0, bells: 0.9 },
  pick:   { lead: 0.35, bass: 0.9, uke: 0.8, drums: 0.4, bells: 0 },
  chop:   { lead: 0.35, bass: 1, uke: 0.5, drums: 1.3, bells: 0 },
  top:    { lead: 0.75, bass: 0.8, uke: 0.8, drums: 0.4, bells: 0.8 },
  bake:   { lead: 0, bass: 1.1, uke: 0.3, drums: 0.9, bells: 0.7 },
  eat:    { lead: 0.5, bass: 0.9, uke: 0.8, drums: 0.7, bells: 0 },
  gift:   { lead: 1, bass: 1, uke: 1, drums: 1, bells: 1 },
  book:   { lead: 0, bass: 0, uke: 0.8, drums: 0, bells: 2 }
};
// Each visitor brings an instrument, and it takes over the tune while they are here.
const LEADS = { bramble: 'ocarina', grumbold: 'tuba', drizzle: 'glock', lint: 'kazoo', blink: 'accordion', tatters: 'whistle' };

export class Band {
  constructor(ac, dest) {
    this.ac = ac; this.bus = {}; this.stage = 'home'; this.who = null; this.step = 0; this.next = null; this.start = 0;
    this.main = ac.createGain(); this.main.gain.value = LEVEL; this.main.connect(dest);
    for (const p of Object.keys(BAND.home)) { const g = this.bus[p] = ac.createGain(), at = ac.createStereoPanner(); at.pan.value = SEATS[p] || 0; g.gain.value = BAND.home[p]; g.connect(at); at.connect(this.main); }
    const n = this.hiss = ac.createBuffer(1, ac.sampleRate / 4, ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  scene(stage, who) { this.stage = stage; this.who = who; const b = BAND[stage] || BAND.home; for (const p in b) this.bus[p].gain.setTargetAtTime(b[p], this.ac.currentTime, 0.35); }
  // Drop back for a moment so a voice or a surprise can be heard.
  duck(sec, to = 0.35) { const g = this.main.gain, t = this.ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(LEVEL * to, t, 0.08); g.setTargetAtTime(LEVEL, t + sec, 0.4); }
  // Write everything due before `until` on the audio clock.
  play(until) {
    if (this.next === null || this.next < this.ac.currentTime - 0.3) { const now = this.ac.currentTime + 0.08; if (this.next === null) this.start = now; else this.start += now - this.next; this.next = now; }
    while (this.next < until) { this.write(this.step, this.next + (this.step % 2 ? SWING : 0)); this.step = (this.step + 1) % STEPS; this.next += SPB / 2; }
  }
  beat() { return (this.ac.currentTime - this.start) / SPB; }
  voice(bus, t, f, dur, vol, { type = 'sine', attack = 0.005, hold = 0, slide = 0, vib = 0, lp = 0 } = {}) {
    const ac = this.ac, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(slide ? f * slide : f, t); if (slide) o.frequency.exponentialRampToValueAtTime(f, t + 0.06);
    if (vib) { const l = ac.createOscillator(), m = ac.createGain(); l.frequency.value = 5.4; m.gain.setValueAtTime(0, t); m.gain.linearRampToValueAtTime(f * vib, t + Math.min(0.3, dur)); l.connect(m); m.connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); if (hold) g.gain.setValueAtTime(vol, t + Math.max(attack, hold)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let end = o; if (lp) { const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = lp; o.connect(q); end = q; }
    end.connect(g); g.connect(this.bus[bus]); o.start(t); o.stop(t + dur + 0.03);
  }
  tap(t, freq, dur, vol, q = 1, type = 'bandpass') { const ac = this.ac, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = this.hiss; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(this.bus.drums); s.start(t); s.stop(t + dur); }
  marimba(bus, t, n, vol) { const f = hz(n); this.voice(bus, t, f, 0.55, vol); this.voice(bus, t, f * 3.93, 0.09, vol * 0.35); }
  glock(bus, t, n, vol) { const f = hz(n); this.voice(bus, t, f, 1, vol); this.voice(bus, t, f * 2.76, 0.35, vol * 0.25); }
  lead(kind, t, n, long, vol) {
    const f = hz(n), d = long * SPB / 2;
    if (kind === 'glock') return this.glock('lead', t, n + 12, vol * 0.8);
    if (kind === 'tuba') { this.voice('lead', t, hz(n - 24), d + 0.05, vol * 1.5, { type: 'triangle', attack: 0.03, hold: d * 0.7, slide: 0.94 }); return this.voice('lead', t, hz(n - 12), d, vol * 0.4, { type: 'sawtooth', attack: 0.03, hold: d * 0.6, lp: 500 }); }
    if (kind === 'ocarina') return this.voice('lead', t, f, d + 0.08, vol * 1.1, { attack: 0.03, hold: d * 0.8, vib: 0.006, slide: 0.98 });
    if (kind === 'whistle') return this.voice('lead', t, f * 2, d + 0.08, vol * 0.62, { attack: 0.03, hold: d * 0.8, vib: 0.012, slide: 0.95 });
    if (kind === 'kazoo') return this.voice('lead', t, f, d, vol * 0.55, { type: 'sawtooth', attack: 0.02, hold: d * 0.8, vib: 0.01, lp: 1700, slide: 0.96 });
    if (kind === 'accordion') { for (const k of [1, 1.005, 2]) this.voice('lead', t, f * k, d + 0.05, vol * 0.3, { type: 'sawtooth', attack: 0.04, hold: d * 0.85, lp: 2200 }); return; }
    this.marimba('lead', t, n, vol * 1.15);
  }
  write(step, t) {
    const i = step % 8, bar = Math.floor(step / 8), b = SONG[bar], ch = CHORDS[b.chord], quiet = !b.tune.length, last = (bar + 1) % 8 === 0;
    for (const n of b.tune) if (n.at === i) this.lead(this.who && this.stage !== 'home' ? LEADS[this.who] : bar >= 24 && bar < 36 ? 'whistle' : 'marimba', t, n.n, n.long, 0.3);
    // Pizzicato bass: root, fifth, and a step up into the next bar.
    const root = ch[0] - 12 < 36 ? ch[0] : ch[0] - 12;
    if (i === 0 || i === 4) this.voice('bass', t, hz(i ? root + 7 : root), 0.32, 0.5, { type: 'triangle', lp: 900 });
    if (i === 7 && bar % 2) { const nx = CHORDS[SONG[(bar + 1) % SONG.length].chord][0], r2 = nx - 12 < 36 ? nx : nx - 12; this.voice('bass', t, hz(r2 + (r2 > root ? -2 : 2)), 0.2, 0.36, { type: 'triangle', lp: 900 }); }
    // Ukulele: a short strum on the off-beats, picked instead when the tune rests.
    if (quiet ? true : i === 2 || i === 6 || i === 3) { const v = i === 3 ? 0.05 : 0.09, ns = quiet ? [ch[1 + [0, 1, 2, 1][i % 4]]] : ch.slice(1); ns.forEach((n, k) => this.voice('uke', t + k * 0.012, hz(n + 12 * (quiet || n < 60)), quiet ? 0.4 : 0.2, quiet ? 0.13 : v, { type: 'triangle', lp: 2600 })); }
    // Drums: shaker, wood block and a soft thump.
    this.tap(t, 6500, i % 2 ? 0.035 : 0.05, i % 2 ? 0.1 : 0.06, 0.8); if (i === 0 || (i === 5 && bar % 2)) this.voice('drums', t, 62, 0.16, 0.42, { slide: 1.7 });
    if (i === 2 || i === 6) this.tap(t, 1700, 0.05, 0.4, 5); if (last && i > 3) this.voice('drums', t, [740, 880, 660, 990][i - 4], 0.06, 0.14);
    // Bells: broken chords high up.
    if (i % 2 === 0 || quiet) this.glock('bells', t, ch[[0, 2, 1, 3, 2, 3, 1, 2][i]] + (ch[0] < 48 && [0].includes(i) ? 36 : 24), 0.07);
  }
}
