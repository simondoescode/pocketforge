// Every sound is made here as it plays, so there are no files to load. All the notes come from one scale (D major pentatonic), so any order of
// moves sounds like a tune.
const NOTES = [0, 2, 4, 7, 9], note = n => 293.66 * 2 ** ((Math.floor(n / 5) * 12 + NOTES[((n % 5) + 5) % 5]) / 12);
const vary = (v, by) => v * (1 + (Math.random() * 2 - 1) * by);

export function createSound() {
  let ac = null, out, wet, noise, pad = null, on = { sound: true, music: false, buzz: true };

  // Browsers keep sound off until a tap, so this is called from the first button press.
  function unlock() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ac = new AC(); build(ac);
    }
    if (ac.state !== 'running') ac.resume?.().catch(() => {});
    music();
  }
  function build(c) {
    out = c.createGain(); out.gain.value = 1.6; const lim = c.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 8; out.connect(lim).connect(c.destination);
    const len = c.sampleRate * 2; noise = c.createBuffer(1, len, c.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // A short glassy room.
    const room = c.createBuffer(2, c.sampleRate * 1.6, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const r = room.getChannelData(ch); for (let i = 0; i < r.length; i++) r[i] = (Math.random() * 2 - 1) * (1 - i / r.length) ** 3.2; }
    const conv = c.createConvolver(); conv.buffer = room; wet = c.createGain(); wet.gain.value = .22; wet.connect(conv).connect(out);
  }
  const ready = () => on.sound && ac && ac.state === 'running';
  function tone(f, at, len, vol, { type = 'sine', to = 0, send = 1, attack = .003 } = {}) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len * .6);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + attack); g.gain.exponentialRampToValueAtTime(.0001, at + len);
    o.connect(g); g.connect(out); if (send) g.connect(wet); o.start(at); o.stop(at + len + .02);
  }
  // Struck glass: a note with two quieter, slightly sharp ones above it.
  function bell(n, at, vol = .16, len = .9) { const f = vary(note(n), .003); tone(f, at, len, vol); tone(f * 2.76, at, len * .45, vol * .28); tone(f * 5.4, at, len * .2, vol * .12); }
  function hiss(at, len, vol, from, to, { q = 1.2, type = 'bandpass', back = false } = {}) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + len);
    g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(vol, at + (back ? len * .8 : .03)); g.gain.setValueAtTime(vol, at + (back ? len * .8 : Math.max(.03, len - .05))); g.gain.linearRampToValueAtTime(.0001, at + len + .06);
    s.connect(f).connect(g); g.connect(out); g.connect(wet); s.start(at, Math.random() * 1.5); s.stop(at + len + .1);
  }
  const buzz = p => { if (on.buzz) try { navigator.vibrate?.(p); } catch (e) {} };

  const cues = {
    lift: { v: 8, s: t => { tone(vary(2350, .05), t, .08, .13, { attack: .001 }); tone(vary(3900, .05), t, .05, .06, { attack: .001 }); } },
    pour: { s(t, { secs, from, to, undo, wait }) {
      const at = t + wait, len = undo ? secs / 2 : secs + .06, a = 1500 + from * 3200, b = 1500 + to * 3200, vol = vary(undo ? .07 : .15, .1);
      hiss(at, len, vol, undo ? b : a, undo ? a : b, { back: undo }); hiss(at, len, vol * .4, 6500, 8500, { q: .7, back: undo });
      if (!undo) for (let i = 0; i < 5 * secs / .11; i++) tone(vary(note(17 + Math.floor(Math.random() * 6)), .01), at + Math.random() * len, .05, .012);
    } },
    land: { v: 10, s: (t, { c }) => bell(5 + c, t, .11) },
    cork: { v: 20, s(t, { step }) {
      t += .10; tone(vary(210, .04), t, .13, .42, { to: 520, send: 0 }); hiss(t, .02, .16, 900, 700, { q: .8 });
      for (let i = 0; i < 7; i++) hiss(t + .13 + i * .052, .018, .10 * (1 - i / 9), vary(5200, .15), 6200, { q: 2 });
      bell(5 + step, t + .05, .16, 1.2); if (step) bell(7 + step, t + .10, .08, 1);
    } },
    tip: { s: (t, { n }) => { bell(8 + n, t, .06, .5); hiss(t, .12, .06, 3000, 4200); } },
    lid: { v: 14, s(t) { tone(vary(300, .04), t, .12, .3, { to: 700, send: 0 }); bell(9, t + .06, .12); bell(12, t + .15, .08); } },
    clear: { v: [18, 70, 18], s: t => [5, 7, 8, 10, 12].forEach((n, i) => bell(n, t + i * .11, .15, 1.6)) },
    no: { s: t => { tone(vary(170, .05), t, .09, .16, { to: 120, send: 0 }); } },
    undo: { v: 8, s: () => {} },
    tap: { v: 6, s: t => { tone(vary(880, .02), t, .07, .13, { attack: .001 }); } },
    sealed: { v: [20, 60, 35, 60, 60], s(t) { [0, 5, 7, 8, 12].forEach((n, i) => bell(n, t + i * .03, .13, 3)); for (let i = 0; i < 26; i++) bell(12 + Math.floor(Math.random() * 9), t + .2 + i * .075, .035 * (1 - i / 30), .7); } }
  };
  function play(name, o = {}) { const c = cues[name]; if (c.v) buzz(c.v); if (ready()) c.s(ac.currentTime + .005, o); }

  // Music: slow chords that swell and fade, with a chime now and then.
  const CHORDS = [[0, 2, 5], [3, 5, 7], [-2, 2, 4], [1, 3, 6]];
  function music() {
    const want = on.music && ac && !document.hidden;
    if (want && !pad) { pad = { gain: ac.createGain(), n: 0 }; pad.gain.gain.value = .5; pad.gain.connect(out); pad.gain.connect(wet); const go = () => { swell(); pad.timer = setTimeout(go, 7000); }; go(); }
    if (!want && pad) { clearTimeout(pad.timer); pad.gain.gain.linearRampToValueAtTime(0, ac.currentTime + .6); const g = pad.gain; setTimeout(() => g.disconnect(), 900); pad = null; }
  }
  function swell() {
    const t = ac.currentTime + .05;
    for (const n of CHORDS[pad.n++ % 4]) for (const dt of [-4, 4]) {
      const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = 'triangle'; o.frequency.value = note(n) / 2; o.detune.value = dt; f.type = 'lowpass'; f.frequency.value = 900;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.045, t + 3); g.gain.linearRampToValueAtTime(0, t + 9.5); o.connect(f).connect(g).connect(pad.gain); o.start(t); o.stop(t + 9.6);
    }
    for (let i = 0; i < 2; i++) if (Math.random() < .7) { const at = t + 1 + Math.random() * 5, o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = note(5 + Math.floor(Math.random() * 8)); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.05, at + .01); g.gain.exponentialRampToValueAtTime(.0001, at + 2.2); o.connect(g).connect(pad.gain); o.start(at); o.stop(at + 2.3); }
  }
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) { music(); ac.suspend?.(); } else ac.resume?.().then(music, () => {}); });
  return { unlock, play, set(o) { on = { ...on, ...o }; if (ac) music(); }, get ready() { return ready(); }, cues };
}
