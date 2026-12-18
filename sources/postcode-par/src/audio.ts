/**
 * Every sound in the game is synthesised here while it plays: filtered noise and simple oscillators, no recordings.
 * That keeps the download small and means there is nothing to license.
 *
 * Three settings: sound effects (pp-muted), street ambience (pp-amb) and vibration (pp-haptics, in main.ts).
 */
export type Club = 'driver' | 'wedge' | 'punch' | 'putter';
export type Surface = 'rough' | 'fairway' | 'green' | 'road' | 'sand' | 'roof' | 'flatroof' | 'wall' | 'trunk' | 'tree' | 'hedge' | 'water';
export interface Ambience { day: boolean; wind: number; rain: number; snow: number }

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
// levels set by rendering each sound and measuring its peak: a full drive about 0.7, landings 0.3 to 0.6, taps and ticks 0.15 to 0.2
const HIT_LEVEL: Record<Surface, number> = { rough: 2, fairway: 1.9, green: 1.7, road: 2.15, sand: 1.6, roof: 4.2, flatroof: 3.9, wall: 1.65, trunk: 1.65, tree: 2.5, hedge: 1.6, water: 1.45 };
const UI_LEVEL = { band: 2.8, cancel: 2.4, drop: 2.85, spin: 2.4, penalty: 3 };

export class Sound {
  ctx: BaseAudioContext | null = null;
  private offline = false;
  private master!: GainNode; private fx!: GainNode; private amb!: GainNode; private out!: AudioNode;
  private noise!: AudioBuffer;
  private roll: { src: AudioBufferSourceNode; f: BiquadFilterNode; g: GainNode } | null = null;
  private bed: { wind: GainNode; windF: BiquadFilterNode; traffic: GainNode; rain: GainNode; srcs: AudioScheduledSourceNode[] } | null = null;
  private birdT = 0;
  private env: Ambience = { day: true, wind: 0, rain: 0, snow: 0 };
  /** How many sounds were asked for, by name (tests read this; it counts even while muted). */
  readonly played: Record<string, number> = {};

  constructor(public muted: boolean, public ambOn: boolean) {}

  /** Browsers only allow audio after a tap: call this from every pointerdown. (Tests pass an OfflineAudioContext.) */
  unlock(given?: OfflineAudioContext) {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const c = this.ctx = given || new AC(); this.offline = !!given;
        this.master = c.createGain(); this.master.gain.value = 0.9;
        // a soft limiter so a pile of bounces never clips: straight through below 0.7, then rounding off under 1.
        // (Not a DynamicsCompressorNode: browsers add their own make-up gain to that, which made everything far louder.)
        const pre = c.createGain(), lim = c.createWaveShaper(), N = 2048, curve = new Float32Array(N);
        for (let i = 0; i < N; i++) { const x = (i / (N - 1) * 2 - 1) * 2, ax = Math.abs(x); curve[i] = Math.sign(x) * (ax < 0.7 ? ax : 0.7 + 0.28 * Math.tanh((ax - 0.7) / 0.28)); }
        pre.gain.value = 0.5; lim.curve = curve;   // the curve covers -2..2, so halve the signal going in
        this.master.connect(pre); pre.connect(lim); lim.connect(c.destination);
        this.fx = c.createGain(); this.fx.connect(this.master);
        this.amb = c.createGain(); this.amb.gain.value = 0; this.amb.connect(this.master);
        // two seconds of white noise, shared by every noisy sound
        const n = this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        this.apply();
      } catch { this.ctx = null; return; }
    }
    if (!this.offline && this.ctx.state === 'suspended') (this.ctx as AudioContext).resume().catch(() => { /* not allowed yet */ });
  }
  /** Pause everything while the page is hidden, carry on when it comes back. */
  setHidden(hidden: boolean) {
    const c = this.ctx as AudioContext | null; if (!c || this.offline) return;
    if (hidden) c.suspend().catch(() => { /* ignore */ }); else c.resume().catch(() => { /* ignore */ });
  }
  setMuted(m: boolean) { this.muted = m; this.apply(); }
  setAmbience(on: boolean) { this.ambOn = on; this.apply(); }
  /** Ambience follows the course: birds by day, wind and rain from the live weather. `on` is false off the course. */
  setScene(on: boolean, e?: Partial<Ambience>) {
    if (e) this.env = { ...this.env, ...e };
    this.sceneOn = on; this.apply();
  }
  private sceneOn = false;
  private apply() {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime;
    this.fx.gain.setTargetAtTime(this.muted ? 0 : 1, t, 0.05);
    const amb = !this.muted && this.ambOn && this.sceneOn;
    this.amb.gain.setTargetAtTime(amb ? 0.8 : 0, t, amb ? 1.2 : 0.3);
    if (amb && !this.bed) this.startBed();
    if (this.bed) {
      const { day, wind, rain, snow } = this.env;
      // a soft wind bed that rises with the real wind, a far-off traffic rumble (quieter at night), rain hiss
      this.bed.wind.gain.setTargetAtTime(0.035 + Math.min(1, wind / 12) * 0.08 + snow * 0.02, t, 1.5);
      this.bed.windF.frequency.setTargetAtTime(260 + Math.min(1, wind / 12) * 380, t, 1.5);
      this.bed.traffic.gain.setTargetAtTime(day ? 0.05 : 0.025, t, 2);
      this.bed.rain.gain.setTargetAtTime(Math.min(1, rain * 4) * 0.05, t, 1.5);
    }
  }

  // ---------- building blocks ----------
  private noiseSrc(loop = false) {
    const s = this.ctx!.createBufferSource(); s.buffer = this.noise; s.loop = loop;
    return s;
  }
  /** A burst of filtered noise with a quick attack and an exponential tail. */
  private burst(at: number, dur: number, type: BiquadFilterType, f: number, q: number, gain: number, fTo?: number, out: AudioNode = this.out) {
    const c = this.ctx!, s = this.noiseSrc(), fl = c.createBiquadFilter(), g = c.createGain();
    fl.type = type; fl.frequency.setValueAtTime(f, at); fl.Q.value = q;
    if (fTo) fl.frequency.exponentialRampToValueAtTime(fTo, at + dur);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(gain, at + Math.min(0.006, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    s.connect(fl); fl.connect(g); g.connect(out);
    s.start(at, Math.random() * 1.5); s.stop(at + dur + 0.02);
  }
  /** A pitched blip, optionally gliding. */
  private tone(at: number, dur: number, type: OscillatorType, f: number, gain: number, fTo?: number, attack = 0.003, out: AudioNode = this.out) {
    const c = this.ctx!, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, at);
    if (fTo) o.frequency.exponentialRampToValueAtTime(fTo, at + dur);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(gain, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g); g.connect(out); o.start(at); o.stop(at + dur + 0.02);
  }
  /** Counts the sound, and if it can play, routes it through its own level (balanced by ear against a full drive). */
  private ready(name: string, level: number) {
    this.played[name] = (this.played[name] || 0) + 1;
    const c = this.ctx;
    if (!c || this.muted || !(this.offline || c.state === 'running')) return false;
    const g = c.createGain(); g.gain.value = level; g.connect(this.fx); this.out = g;
    // let go of the level node once its sound is over
    setTimeout(() => g.disconnect(), 2500);
    return true;
  }

  // ---------- the sounds ----------
  /** Club meets ball. `p` is 0..1 power. */
  strike(club: Club, p: number) {
    if (!this.ready('strike-' + club, club === 'driver' ? 1.6 : club === 'putter' ? 1.7 : 2.05)) return;
    const t = this.ctx!.currentTime, k = 0.45 + 0.55 * Math.min(1, p);
    if (club === 'putter') {
      // a soft, woody tock
      this.tone(t, 0.06, 'sine', 1050, 0.22 * k, 820);
      this.burst(t, 0.018, 'highpass', 3500, 0.7, 0.12 * k);
      return;
    }
    if (club === 'driver') {
      // the crack, a bright ring off the face, the thump through the ball, then a whoosh as it leaves
      this.burst(t, 0.045, 'bandpass', 3800, 1.1, 0.7 * k);
      this.tone(t, 0.12, 'sine', 2350, 0.12 * k, 1900);
      this.tone(t, 0.09, 'triangle', 170, 0.35 * k, 80);
      this.burst(t + 0.03, 0.35, 'bandpass', 1800, 1.4, 0.07 * k, 500);
    } else {
      // wedge and punch: a duller click and a brush of turf
      this.burst(t, 0.035, 'bandpass', club === 'punch' ? 2400 : 2900, 1.2, 0.5 * k);
      this.tone(t, 0.07, 'triangle', 210, 0.28 * k, 95);
      this.burst(t + 0.005, 0.14, 'lowpass', 1500, 0.5, 0.22 * k, 400);
      this.burst(t + 0.03, 0.25, 'bandpass', 1500, 1.4, 0.05 * k, 500);
    }
  }
  /** The ball meets something. `v` is its speed (m/s) at the moment. */
  hit(s: Surface, v: number) {
    if (!this.ready('hit-' + s, HIT_LEVEL[s])) return;
    const t = this.ctx!.currentTime, k = Math.min(1, Math.max(0.12, v / 22));
    switch (s) {
      case 'rough': case 'fairway': case 'green':
        // a soft thud into turf; greens are firmer and a touch brighter
        this.tone(t, 0.1, 'sine', s === 'green' ? 150 : 125, 0.42 * k, 55);
        this.burst(t, 0.09, 'lowpass', s === 'rough' ? 420 : 650, 0.6, 0.35 * k);
        break;
      case 'road':
        // a hard click and a short skip
        this.burst(t, 0.03, 'bandpass', 3100, 2.2, 0.5 * k);
        this.tone(t, 0.05, 'triangle', 820, 0.12 * k, 480);
        this.tone(t, 0.06, 'sine', 190, 0.2 * k, 90);
        break;
      case 'sand':
        this.burst(t, 0.2, 'lowpass', 2200, 0.5, 0.4 * k, 700);
        this.tone(t, 0.06, 'sine', 110, 0.18 * k, 60);
        break;
      case 'roof': case 'flatroof':
        // a clack on slate or a dull bump on felt
        this.burst(t, 0.05, 'bandpass', s === 'roof' ? 1900 : 900, s === 'roof' ? 4 : 1.5, 0.45 * k);
        this.tone(t, 0.04, 'square', s === 'roof' ? 520 : 260, 0.06 * k, 300);
        break;
      case 'wall': case 'trunk':
        // a knock off brick or bark
        this.tone(t, 0.08, 'triangle', s === 'wall' ? 240 : 180, 0.38 * k, 130);
        this.burst(t, 0.05, 'bandpass', s === 'wall' ? 1100 : 700, 1.8, 0.3 * k);
        break;
      case 'tree': case 'hedge':
        // a scatter of leaves
        for (let i = 0; i < 7; i++) this.burst(t + rnd(0, 0.22), rnd(0.03, 0.07), 'highpass', rnd(2500, 5000), 0.8, rnd(0.04, 0.1) * (0.5 + k));
        if (s === 'hedge') this.tone(t, 0.06, 'sine', 140, 0.12 * k, 70);
        break;
      case 'water': {
        // a splash, then a few bubbles
        this.burst(t, 0.45, 'lowpass', 3500, 0.7, 0.45 * Math.max(0.5, k), 350);
        this.tone(t, 0.12, 'sine', 160, 0.3, 60);
        for (let i = 0; i < 5; i++) { const a = t + 0.12 + i * rnd(0.05, 0.1); this.tone(a, 0.05, 'sine', rnd(450, 700), 0.05, rnd(900, 1400), 0.005); }
        break;
      }
    }
  }
  /** Call every frame while the ball moves: a rolling rumble that follows its speed and the surface. */
  rolling(on: boolean, v = 0, s: Surface = 'fairway') {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime;
    if (!this.roll && on && !this.muted) {
      const src = this.noiseSrc(true), f = c.createBiquadFilter(), g = c.createGain();
      f.type = 'bandpass'; f.Q.value = 0.8; g.gain.value = 0;
      src.connect(f); f.connect(g); g.connect(this.fx); src.start();
      this.roll = { src, f, g };
    }
    if (!this.roll) return;
    const gain = on ? Math.min(0.2, Math.max(0, v - 0.3) * (s === 'road' ? 0.026 : s === 'green' ? 0.013 : 0.017)) : 0;
    const f = s === 'road' ? 2300 : s === 'green' ? 700 : s === 'sand' ? 1500 : 500;
    this.roll.g.gain.setTargetAtTime(gain, t, 0.05);
    this.roll.f.frequency.setTargetAtTime(f * (0.8 + Math.min(1, v / 10) * 0.4), t, 0.08);
  }
  /** Into the cup: a rattle against the plastic, a plunk, then a small chime (brighter for a birdie or better). */
  cup(good = false) {
    if (!this.ready('cup', 1.95)) return;
    const t = this.ctx!.currentTime;
    [0, 0.06, 0.1, 0.13].forEach((d, i) => this.burst(t + d, 0.025, 'bandpass', 3300 - i * 300, 5, 0.35 / (1 + i * 0.6)));
    this.plunk(t + 0.15, good, false);
  }
  /** The ball clipping the plastic liner on its way down (v: how hard, m/s). */
  cupTick(v: number) {
    if (!this.ready('cup-tick', 1.95)) return;
    this.burst(this.ctx!.currentTime, 0.025, 'bandpass', 2900 + Math.random() * 600, 5, Math.min(0.35, 0.1 + v * 0.07));
  }
  /** The ball landing in the bottom of the cup: the plunk and the chime, a longer run for a hole in one. */
  cupDrop(good = false, ace = false) {
    if (!this.ready('cup', 1.95)) return;
    this.plunk(this.ctx!.currentTime, good, ace);
  }
  private plunk(t: number, good: boolean, ace: boolean) {
    this.tone(t, 0.18, 'sine', 330, 0.35, 170);
    this.burst(t, 0.08, 'lowpass', 700, 0.7, 0.2);
    const notes = ace ? [784, 988, 1175, 1568, 1976, 2349] : good ? [784, 988, 1175, 1568] : [659, 784, 988];
    notes.forEach((f, i) => this.tone(t + 0.25 + i * 0.09, 0.7, 'sine', f, 0.09, undefined, 0.01));
    notes.forEach((f, i) => this.tone(t + 0.25 + i * 0.09, 0.4, 'triangle', f * 2, 0.02, undefined, 0.01));
  }
  /** The hidden cup: the same drop, with a rising sparkle. */
  secret() {
    if (!this.ready('secret', 2.1)) return;
    const t = this.ctx!.currentTime;
    this.tone(t, 0.16, 'sine', 330, 0.3, 170);
    [988, 1175, 1319, 1568, 1976, 2349].forEach((f, i) => this.tone(t + 0.15 + i * 0.07, 0.5, 'sine', f, 0.07, undefined, 0.008));
  }
  /** Small interface sounds. */
  ui(kind: 'band' | 'cancel' | 'drop' | 'spin' | 'penalty') {
    if (!this.ready('ui-' + kind, UI_LEVEL[kind])) return;
    const t = this.ctx!.currentTime;
    if (kind === 'band') { this.tone(t, 0.05, 'sine', 1760, 0.08); this.tone(t + 0.04, 0.07, 'sine', 2350, 0.07); }
    else if (kind === 'cancel') this.tone(t, 0.1, 'sine', 520, 0.07, 330);
    else if (kind === 'drop') { this.tone(t, 0.05, 'sine', 700, 0.08); this.tone(t + 0.05, 0.06, 'sine', 940, 0.08); }
    else if (kind === 'spin') this.tone(t, 0.12, 'sine', 900, 0.07, 1500);
    else if (kind === 'penalty') { this.tone(t, 0.14, 'triangle', 330, 0.12, 250); this.tone(t + 0.12, 0.2, 'triangle', 247, 0.12, 190); }
  }

  // ---------- street ambience ----------
  private startBed() {
    const c = this.ctx!;
    const loop = (type: BiquadFilterType, f: number, q: number) => {
      const s = this.noiseSrc(true), fl = c.createBiquadFilter(), g = c.createGain();
      fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0;
      s.connect(fl); fl.connect(g); g.connect(this.amb); s.start(0, Math.random() * 1.9);
      return { s, fl, g };
    };
    const wind = loop('lowpass', 350, 0.5), traffic = loop('lowpass', 130, 0.7), rain = loop('highpass', 2500, 0.4);
    // slow swells so the wind and the far-off traffic breathe instead of hissing flat
    const swell = (target: AudioParam, hz: number, depth: number) => {
      const o = c.createOscillator(), g = c.createGain(); o.frequency.value = hz; g.gain.value = depth;
      o.connect(g); g.connect(target); o.start(); return o;
    };
    const lfo1 = swell(wind.fl.frequency, 0.07, 120), lfo2 = swell(traffic.g.gain, 0.031, 0.015);
    this.bed = { wind: wind.g, windF: wind.fl, traffic: traffic.g, rain: rain.g, srcs: [wind.s, traffic.s, rain.s, lfo1, lfo2] };
    this.apply();
    this.scheduleBird();
  }
  /** Birdsong now and then by day: two to five quick whistled notes, somewhere off to one side. */
  private scheduleBird() {
    clearTimeout(this.birdT);
    this.birdT = window.setTimeout(() => {
      this.scheduleBird();
      const c = this.ctx;
      if (!c || c.state !== 'running' || this.offline || this.muted || !this.ambOn || !this.sceneOn || !this.env.day || this.env.rain > 0.2 || this.env.snow > 0.1) return;
      const pan = c.createStereoPanner(); pan.pan.value = rnd(-0.8, 0.8);
      const g = c.createGain(); g.gain.value = rnd(0.5, 1); pan.connect(g); g.connect(this.amb);
      const base = rnd(2600, 4200), n = 2 + Math.floor(Math.random() * 4), t = c.currentTime + 0.05;
      const shape = Math.random() < 0.5 ? 1 : -1;
      for (let i = 0; i < n; i++) {
        const a = t + i * rnd(0.09, 0.16), f = base * (1 + shape * 0.08 * i);
        this.tone(a, rnd(0.06, 0.12), 'sine', f, 0.05, f * rnd(1.15, 1.4), 0.01, pan);
      }
    }, rnd(1800, 6500));
  }
}
