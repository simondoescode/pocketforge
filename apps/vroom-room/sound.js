// Playing the sounds. They are made in bake.js, in the background; here they are mixed, placed left or right, near or far, and joined up
// into engines, roads, places and music. Nothing is loaded from a file.
import { MOTORS, STEPS, stepAt, COUNT, ECHO, FIRST, ALL, SR } from './bake.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = l => l[Math.floor(Math.random() * l.length)];
let ctx = null, muted = false, lite = false;
const vol = { music: 0.8, engine: 0.8, effects: 0.8 };

// ---- the shelf of finished sounds. Ask for one with want(); until it is ready, playing it does nothing.
const raw = new Map(), shelf = new Map(), asked = new Set(); let maker = null, waiting = 0;
const stock = (what, got) => { waiting--; if (!asked.has(what)) return; for (const [name, chans, round] of got) raw.set(name, { chans, round, what }); if (what.startsWith('echo:')) room(); };
async function byHand(list) { const { bake } = await import('./bake.js'); for (const what of list) { stock(what, bake(what)); await new Promise(r => setTimeout(r, 30)); } }     // where a browser has no workers
function want(...list) {
  list = list.filter(w => !asked.has(w)); if (!list.length) return; waiting += list.length; for (const w of list) asked.add(w);
  if (maker === null) try { maker = new Worker(new URL('./bake.js', import.meta.url), { type: 'module' }); maker.onmessage = e => stock(e.data.what, e.data.got); maker.onerror = () => { const left = [...asked].filter(w => ![...raw.values()].some(r => r.what === w)); maker = false; byHand(left); }; } catch { maker = false; }
  if (maker) maker.postMessage(list); else byHand(list);
}
const drop = what => { asked.delete(what); for (const [k, r] of raw) if (r.what === what) { raw.delete(k); shelf.delete(k); } };
function take(name) {
  let b = shelf.get(name); if (b) return b; const r = raw.get(name); if (!r) return null;
  b = ctx.createBuffer(r.chans.length, r.chans[0].length, SR); r.chans.forEach((c, i) => b.copyToChannel(c, i)); r.chans = r.chans.map(() => []); shelf.set(name, b); return b;
}
export const pending = () => waiting;

// ---- the mixing desk: a slider for each group, one shared echo, and a limiter so that nothing ever crackles
let bus = null, echo = null, veil = null, master = null;
const G = (v = 1, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
const aim = (p, v, tc = 0.05) => { if (Math.abs((p.was ?? 1e9) - v) < 0.004 * Math.max(0.02, Math.abs(v))) return; p.was = v; p.setTargetAtTime(v, ctx.currentTime, tc); };
function desk() {
  const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -9; limit.knee.value = 6; limit.ratio.value = 14; limit.attack.value = 0.003; limit.release.value = 0.16;
  const round = ctx.createWaveShaper(); round.curve = Float32Array.from({ length: 1025 }, (_, i) => { const x = (i / 512 - 1), a = Math.abs(x); return a < 0.7 ? x : Math.sign(x) * (0.7 + 0.19 * Math.tanh((a - 0.7) / 0.19)); });
  master = G(muted ? 0 : 1); master.connect(limit).connect(round).connect(G(0.64, ctx.destination));
  veil = ctx.createBiquadFilter(); veil.type = 'lowpass'; veil.frequency.value = 19000; veil.Q.value = 0.4; veil.connect(master);      // closes in for a pause, a wreck or slow motion
  echo = ctx.createConvolver(); echo.normalize = false; const wet = G(1, veil); echo.connect(wet);
  bus = { wet }; for (const [k, send, to] of [['ui', 0, master], ['big', 0.5, master], ['fx', 0.5, veil], ['car', 0.22, veil], ['world', 0.6, veil], ['music', 0.05, veil]]) { const out = G(1, to), duck = G(1, out), slide = G(1, duck); if (send) duck.connect(G(send, echo)); bus[k] = slide; bus[k].duck = duck; }
  sliders();
}
const curve = v => v * v * 1.55;                                              // 0.8 on a slider is the loudness it was mixed at
function sliders() { if (!bus) return; for (const [k, v] of [['ui', vol.effects], ['big', vol.effects], ['fx', vol.effects], ['world', vol.effects], ['car', vol.engine], ['music', vol.music]]) bus[k].gain.setTargetAtTime(curve(v), ctx.currentTime, 0.04); }
export function volumes(v) { Object.assign(vol, v); sliders(); }
function dip(names, to, hold, back) { const t = ctx.currentTime; for (const n of names) { const g = bus[n].duck.gain; g.cancelScheduledValues(t); g.setTargetAtTime(to, t, 0.012); g.setTargetAtTime(1, t + hold, back); } }
export const isMuted = () => muted;
export function setMuted(m) { muted = m; if (master) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.03); }
// A weak tablet gets a shorter echo and a simpler engine, which are the parts that cost the most.
export function setLite(on) { lite = on; }
export function unlock() {
  try {
    if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); desk(); room(); setInterval(music, 200); }
    if (ctx.state !== 'running') ctx.resume();
  } catch { ctx = null; }
}
const live = () => ctx && ctx.state === 'running' && !muted;
document.addEventListener('visibilitychange', () => { if (document.hidden) ctx?.suspend(); else ctx?.resume(); });
// How closed-in everything sounds: 0 is clear, 1 is behind a door.
export function hush(k) { if (veil) aim(veil.frequency, 19000 * (0.028 ** k), 0.12); }

// ---- where things are. The ear is at the camera, or close to it.
const ear = { x: 0, y: 0, z: 0, rx: 1, rz: 0 };
export function listen(camera) { const e = camera.matrixWorld.elements; ear.x = e[12]; ear.y = e[13]; ear.z = e[14]; ear.rx = e[0]; ear.rz = e[2]; }
function placed(p, reach = 20) { const x = p.x - ear.x, y = (p.y ?? ear.y) - ear.y, z = (p.z ?? ear.z) - ear.z, d = Math.hypot(x, y, z); return { d, pan: clamp((x * ear.rx + z * ear.rz) / (d + 5), -0.85, 0.85), k: 1 / (1 + (Math.max(0, d - 8) / reach) ** 2) }; }

// ---- single sounds
const lastOf = {}, lastAt = {}; let voices = 0;
function shoot(name, { to = 'fx', gain = 1, rate = 1, pan = 0, at = 0, len = 0, dull = 0 } = {}) {
  const b = take(name); if (!b || voices > 44) return null; const s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime + at; s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain; let end = g;
  s.connect(g); if (dull) { end = ctx.createBiquadFilter(); end.type = 'lowpass'; end.frequency.value = dull; g.connect(end); } if (pan) { const q = ctx.createStereoPanner(); q.pan.value = pan; end.connect(q); end = q; } end.connect(bus[to]);
  if (len) { g.gain.setValueAtTime(gain, t + len); g.gain.setTargetAtTime(0, t + len, 0.025); } s.start(t); if (len) s.stop(t + len + 0.2); voices++; s.onended = () => { voices--; end.disconnect(); }; return s;
}
// One of the versions of a sound, never the same twice running, a little higher or lower each time.
function any(name, o = {}) { const n = COUNT[name] || 1; let i = Math.floor(Math.random() * n); if (n > 1 && i === lastOf[name]) i = (i + 1) % n; lastOf[name] = i; const f = o.fixed ? 1 : 1 + (Math.random() - 0.5) * 0.09; return shoot(name + i, { ...o, rate: (o.rate || 1) * f }); }
const semi = n => 2 ** (n / 12);
// Notes from the tune that is playing, so that stars and flips belong to the music.
const steps = () => (song.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]), degree = i => steps()[i % 5] + 12 * Math.floor(i / 5), key = () => (vol.music && band.on ? song.key : 0);
const tune = (inst, notes, gap, gain, o = {}) => notes.forEach((n, i) => shoot(inst + '0', { to: 'ui', gain, rate: semi(n + key()), at: i * gap, ...o }));
let climb = 0, starAt = 0;
const HORNS = { blaze: ['Car', [311, 392], [0, 0.22], 0.3], sprinkles: ['Car', [494, 622], [0, 0.14], 0.12], chomp: ['Big', [165, 208], [0], 0.8], scoop: ['Car', [262, 330], [0, 0.3], 0.24], stomper: ['Big', [110, 139], [0], 1], bolt: ['Car', [440, 554], [0, 0.12, 0.24], 0.1], comet: ['Car', [587, 740], [0], 0.4], crumpet: ['Toot', [340, 520], [0, 0.2, 0.34], 0.2], button: ['Car', [392, 494], [0, 0.18], 0.12], poppy: ['Car', [440, 523], [0], 0.3], apex: ['Car', [415, 523], [0, 0.16], 0.13], jukebox: ['Car', [262, 330], [0, 0.16, 0.32, 0.48], 0.15, [0, 4, 7, 12]], nightfall: ['Car', [466, 587], [0, 0.11, 0.22, 0.44], 0.09], tempest: ['Car', [294, 370], [0, 0.24], 0.32], monarch: ['Big', [349, 440], [0, 0.3], 0.24], razor: ['Car', [523, 698], [0, 0.13], 0.1] };
// What the car is made of and lands on decides what a landing sounds like. `k` is how hard, from 0 to 2.
const HIT = { wood: 'hitWood', dirt: 'hitDirt', tar: 'hitTar', metal: 'hitMetal', snow: 'hitSnow', sand: 'hitSand' };
const MANY = {
  land({ k = 1, heavy = 1, surface = 'wood' }) { const q = clamp(k, 0.25, 2), low = clamp(1.12 / heavy ** 0.45, 0.6, 1.3); if (q > 0.4) any('thump', { gain: q * 0.62, rate: low }); any(HIT[surface] || 'hitWood', { gain: 0.35 + q * 0.42, rate: clamp(low * 1.02, 0.7, 1.2) }); any('spring', { gain: 0.35 + q * 0.4, rate: low, at: 0.02 }); if (q > 0.7) any('rattle', { gain: q * 0.55, rate: low, at: 0.03 }); if (q > 0.8) dip(['music'], 0.6, 0.08, 0.16); },
  boom({ k = 1, ...o }) { any('boom', { to: 'big', gain: clamp(0.72 + k * 0.24, 0.6, 1.05), rate: clamp(1.18 - k * 0.14, 0.85, 1.15), ...o }); dip(['music', 'car', 'world'], 0.28, 0.35, 0.4); },
  star() { const t = ctx.currentTime; climb = t - starAt < 1.2 ? Math.min(climb + 1, 11) : 0; starAt = t; tune('bell', [12 + degree(climb)], 0, 0.8); shoot('count0', { to: 'ui', rate: 1.5, gain: 1.2 }); },
  key() { tune('bell', [12, 16, 19, 24, 28], 0.065, 0.7); }, ready() { tune('bell', [19, 24], 0.07, 0.42); any('servo', { to: 'ui', gain: 0.5, rate: 1.5 }); },
  level() { tune('brass', [0, 4, 7, 12], 0.1, 0.5, { len: 0.16 }); for (const n of [4, 7, 12, 16]) shoot('brass0', { to: 'ui', gain: 0.42, rate: semi(n + key()), at: 0.42 }); tune('bell', [12, 16, 19, 24, 28, 31], 0.06, 0.4); },
  flip({ k = 1 }) { const n = Math.min(4, k); tune('bell', [0, 1, 2, 3, 4].slice(0, 2 + n).map(i => 12 + degree(i + n - 1)), 0.06, 0.6); any('whoosh', { gain: 0.9, rate: 1.2 }); },
  neat({ k = 0 }) { tune('bell', k ? [12, 19, 24] : [12, 19], 0.07, 0.42); }, whee() { any('whoosh', { gain: 1.2, rate: 1.35 }); tune('mallet', [12, 19], 0.05, 0.5); },
  pass({ x, y, z, lead }) { any('whoosh', { gain: 1.3, rate: 0.75, ...(x !== undefined ? { pan: placed({ x, y, z }).pan } : {}) }); tune('mallet', lead ? [12, 16, 19] : [7, 3], 0.07, 0.5); },
  cp() { tune('bell', [12, 19], 0.09, 0.62); any('whoosh', { gain: 0.6 }); }, stop() { tune('mallet', [4, 0], 0.13, 0.7, { rate: semi(4) }); }, clear() { tune('mallet', [7, 12], 0.09, 0.75); },
  horn({ car }) { const [kind, f, at, len, rise] = HORNS[car] || ['Car', [415, 523], [0, 0.2], 0.15]; at.forEach((t, i) => { for (const q of kind === 'Toot' ? [f[0] + i * 40] : f) shoot(`horn${kind}0`, { to: 'fx', gain: 0.62, rate: q * semi(rise?.[i] || 0) / 440, at: t, len: kind === 'Toot' ? 0 : len }); }); dip(['music'], 0.6, 0.3, 0.3); },
  nitro() { any('nitro', { to: 'big', gain: 0.85 }); dip(['music'], 0.4, 0.15, 0.25); }, crash() { any('crunch', { to: 'big', gain: 0.95 }); any('thump', { gain: 0.9, rate: 0.8 }); any('ooh', { to: 'world', gain: 0.8, at: 0.12 }); dip(['music'], 0.35, 0.5, 0.5); },
  crunch(o) { any('crunch', { to: 'big', gain: 0.8, ...o }); }, bump() { any('bump', { gain: 1 }); any('rattle', { gain: 0.7 }); }, bonk() { any('bonk', { gain: 1 }); any('bump', { gain: 0.8 }); any('ooh', { to: 'world', gain: 0.5, at: 0.1 }); },
  slam(o) { any('slam', o); any('servo', { ...o, gain: (o.gain ?? 1) * 0.6, at: 0.55 }); }, cheer({ k = 1 }) { any('cheer', { to: 'world', gain: clamp(0.55 + k * 0.2, 0.6, 1.2), fixed: 1 }); },
  bounce() { any('boing', { gain: 0.85 }); }, sweep(o) { any('sweep', { to: 'ui', ...o }); }, light() { any('light', { to: 'ui', fixed: 1 }); }, go() { any('green', { to: 'ui', fixed: 1 }); }, perfect() { tune('brass', [7, 12], 0.09, 0.5, { len: 0.2 }); tune('bell', [19, 24, 31], 0.06, 0.5); },
  medal({ k = 0 }) { shoot('medal0', { to: 'ui', gain: 0.8 + k * 0.1, rate: semi([0, 4, 7][k] + key() * (Math.abs(key()) < 6 ? 1 : 0)) }); }, count({ k = 0 }) { shoot('count0', { to: 'ui', gain: 1.3, rate: 0.8 + k * 0.7 }); },
  // The end of a track: the band stops, and a last phrase lands with the crowd.
  win() { hold(4.4); for (const [t, l, n] of [[0, 0.13, [0, 4, 7]], [0.17, 0.13, [0, 4, 7]], [0.34, 0.3, [5, 9, 12]], [0.7, 0.3, [7, 11, 14]], [1.06, 1.2, [12, 16, 19]]]) for (const q of n) shoot('brass0', { to: 'big', gain: 0.36, rate: semi(q + key()), at: t, len: l }); for (const [t, n] of [[0, 0], [0.34, 5], [0.7, 7], [1.06, 0]]) shoot('bassPick0', { to: 'big', gain: 0.7, rate: semi(n + key()), at: t }); for (const t of [0, 0.17, 0.34, 0.7, 1.06]) { shoot('kick0', { to: 'big', gain: 0.7, at: t }); shoot('clap0', { to: 'big', gain: 0.6, at: t }); } [12, 16, 19, 24, 28, 31].forEach((n, i) => shoot('bell0', { to: 'big', gain: 0.4, rate: semi(n + key()), at: 1.06 + i * 0.07 })); any('roar', { to: 'big', gain: 0.8, at: 0.25, fixed: 1 }); },
};
const UI = { tap: 1, back: 1, on: 1, off: 1, no: 1, gun: 1, spray: 1, neon: 1, latch: 1 };
// Play a sound by name. With x, y and z it comes from that spot; `k` says how big it is.
export function play(name, o = {}) {
  if (!live()) return; const t = ctx.currentTime; if (t - (lastAt[name] ?? -9) < 0.035) return; lastAt[name] = t;
  if (o.x !== undefined && name !== 'pass') { const { d, pan, k } = placed(o, o.reach); if (k < 0.02) return; o = { ...o, pan, gain: (o.gain ?? 1) * k, dull: d > 26 ? Math.max(700, 9000 * 26 / d - 1500) : 0 }; }
  if (MANY[name]) MANY[name](o); else any(name, UI[name] ? { to: 'ui', ...o } : o);
}
let still = false; export const setStill = s => { still = s; };
export function buzz(p) { if (!muted && !still) navigator.vibrate?.(p); }

// ---- sounds that go on for as long as something does. Each starts when it is first needed and is put away once it has been quiet for a while.
const loops = new Map();
function hum(id, name, gain, rate = 1, pan = 0, to = 'world', tc = 0.08, dull = 0) {
  let l = loops.get(id); if (!l) { if (gain < 0.003) return; const b = take(name); if (!b) return; const s = ctx.createBufferSource(), g = G(0), f = dull && !lite && ctx.createBiquadFilter(), p = id.startsWith('at:') && ctx.createStereoPanner(); s.buffer = b; s.loop = true; if (f) { f.type = 'lowpass'; f.frequency.value = dull; s.connect(f).connect(g); } else s.connect(g); if (p) g.connect(p).connect(bus[to]); else g.connect(bus[to]); s.playbackRate.value = rate; s.start(0, Math.random() * b.duration); loops.set(id, l = { s, g, p, f, quiet: 0 }); }
  l.seen = true; aim(l.g.gain, gain, tc); aim(l.s.playbackRate, rate, tc); if (l.p) aim(l.p.pan, pan, 0.08); if (l.f) aim(l.f.frequency, dull, 0.1);
}
const near = {};
// Something in the world that makes a noise all the time. Only the nearest of each kind is heard.
export function source(name, p, gain, rate = 1, reach = 16) { if (!live()) return; const q = placed(p, reach), k = q.k * gain; if (!near[name] || near[name].k < k) near[name] = { k, rate, pan: q.pan, dull: clamp(16000 * 14 / (q.d + 1), 900, 16000) }; }
export function tidy(dt) {
  if (!ctx) return; for (const n in near) { const q = near[n]; hum('at:' + n, n, q.k, q.rate, q.pan, 'world', 0.1, q.dull); delete near[n]; }
  for (const [id, l] of loops) { if (!l.seen) { aim(l.g.gain, 0, 0.12); if ((l.quiet += dt) > 1.2) { l.s.stop(); (l.p || l.g).disconnect(); loops.delete(id); } } else l.quiet = 0; l.seen = false; }
}

// ---- engines. Nine loops for one engine, all turning together: five speeds, pulling and coasting. The two nearest speeds are blended.
class Engine {
  constructor(kind, to, full) { this.kind = kind; this.m = MOTORS[kind]; this.full = full; this.out = G(0); this.pan = ctx.createStereoPanner(); this.soft = ctx.createBiquadFilter(); this.soft.type = 'lowpass'; this.soft.frequency.value = 16000; this.out.connect(this.soft).connect(this.pan).connect(bus[to]); this.l = null; }
  start() {
    const names = STEPS.flatMap((s, i) => (i === 0 ? [[i, 0]] : this.full ? [[i, 1], [i, 0]] : [[i, 1]])); if (!names.every(([i, p]) => take(`${this.kind}${i}${p}`))) return false; const t = ctx.currentTime + 0.02;
    this.l = names.map(([i, p]) => { const s = ctx.createBufferSource(), g = G(0, this.out); s.buffer = take(`${this.kind}${i}${p}`); s.loop = true; s.connect(g); s.start(t); return { s, g, i, p, at: stepAt(this.m, i) }; }); return true;
  }
  // rpm: a share of the fastest it turns. pull: how hard it is working, 0 to 1.
  set(rpm, pull, gain, bend = 1, pan = 0, dull = 16000) {
    if (!this.l && !this.start()) return; const at = STEPS.map((_, i) => stepAt(this.m, i)); let i = 0; while (i < 3 && rpm > at[i + 1]) i++; const u = clamp((rpm - at[i]) / (at[i + 1] - at[i]), 0, 1);
    for (const l of this.l) { const near = l.i === i ? Math.cos(u * 1.5708) : l.i === i + 1 ? Math.sin(u * 1.5708) : 0, side = l.i === 0 || !this.full ? 0.62 + 0.38 * pull : l.p ? Math.sqrt(pull) : Math.sqrt(1 - pull) * 0.62; aim(l.g.gain, near * side, 0.025); if (near) aim(l.s.playbackRate, rpm / l.at * bend, 0.022); else l.s.playbackRate.setTargetAtTime(rpm / l.at * bend, ctx.currentTime, 0.022); }
    aim(this.out.gain, gain, 0.05); aim(this.pan.pan, pan, 0.08); aim(this.soft.frequency, this.full ? dull : dull * (0.12 + 0.88 * pull), 0.05);
  }
  free() { const l = this.l; this.l = null; this.out.gain.setTargetAtTime(0, ctx.currentTime, 0.03); setTimeout(() => { l?.forEach(q => q.s.stop()); this.pan.disconnect(); }, 300); }
}
let mine = null, theirs = null, kind = 'City'; const recent = [];
const need = k => { want('engine:' + k); const i = recent.indexOf(k); if (i >= 0) recent.splice(i, 1); recent.push(k); if (recent.length > 4) drop('engine:' + recent.shift()); };
export const setEngine = k => { kind = MOTORS[k] ? k : 'City'; need(kind); };
const FASTEST = 27;
const box = { rpm: 0.15, gear: 0, cut: 0, since: 9, pull: 0, held: 0, boost: 0, hot: 0, popAt: 0, on: false, limit: 0 };
export const dial = { rpm: 0.15, gear: 1, pop: 0 };                             // for the screen: how fast the engine turns, which gear, and whether flame just came out of the exhaust
const topOf = (g, m) => 6.2 * (FASTEST / 6.2) ** (g / (m.gears - 1));
const bang = (gain, at = 0) => { any('pops', { to: 'car', gain, at }); dial.pop = 1; };
// Once per picture: what the car is doing. The gearbox lives here, because it is only for the ear and the dial.
export function drive(c, dt) {
  dial.pop = 0; if (dt <= 0) return; const m = MOTORS[kind], b = box, v = Math.abs(c.v), gas = c.on && c.gas ? 1 : 0;
  if (c.on && !b.on) { Object.assign(b, { gear: 0, rpm: 0.1, cut: 0, since: 0, held: 0, boost: 0 }); if (c.cold && live()) any('start', { to: 'car', gain: 0.8, rate: clamp(1.25 - m.cyl * 0.035, 0.8, 1.2) }); b.wake = c.cold ? 0.42 : 0; } b.on = c.on; b.wake = Math.max(0, (b.wake || 0) - dt); b.since += dt; b.cut = Math.max(0, b.cut - dt);
  let goal; const was = b.pull;
  if (c.ground) {
    const top = topOf(b.gear, m), share = v / top;
    if (share > 0.95 && gas && b.gear < m.gears - 1 && b.since > 0.3) { b.gear++; b.since = 0; b.cut = m.shift; if (live()) { any('gear', { to: 'car', gain: 0.9 }); if (m.pops > 0.4 && Math.random() < m.pops) bang(0.5, m.shift * 0.4); if (b.boost > 0.5 && m.turbo) any('sneeze', { to: 'car', gain: 0.65 * m.turbo }); if (m.brakes) any('brakes', { to: 'car', gain: 0.45 }); } b.boost *= 0.3; }
    while (b.gear > 0 && v < topOf(b.gear - 1, m) * 0.72) { b.gear--; b.since = Math.min(b.since, 0.15); }
    goal = Math.max(m.slow, v / topOf(b.gear, m), gas ? 0.36 : 0) + (c.slip || 0) * 0.45 * gas;
  } else goal = gas ? 1.03 : Math.max(m.slow, b.rpm - 0.55 * dt * 4);                                 // the wheels are off the ground, so the engine races
  if (c.nitro) goal *= 1.08; b.rpm += (clamp(goal, m.slow, 1.06) - b.rpm) * (1 - Math.exp(-dt * (goal > b.rpm ? (c.ground ? 9 : 7) : b.cut > 0 ? 16 : 6)));
  if (b.rpm > 0.985 && gas) { b.limit = (b.limit + dt * 15) % 1; } else b.limit = 0;
  const pull = b.cut > 0 || b.limit > 0.6 || b.wake > 0 ? 0 : gas; b.pull += (pull - b.pull) * (1 - Math.exp(-dt * 26)); b.held = gas && c.ground && b.cut <= 0 && !c.nitro ? b.held + dt : 0; b.boost += ((gas ? b.rpm : 0) - b.boost) * (1 - Math.exp(-dt * (gas ? 1.6 : 5)));
  if (was > 0.6 && !gas && c.on) { b.hot = b.rpm > 0.55 ? m.pops * 0.9 : 0; if (m.turbo && b.boost > 0.45 && live()) any('sneeze', { to: 'car', gain: 0.7 * m.turbo }); b.boost = 0; }
  if (!live()) { dial.rpm = b.rpm; dial.gear = b.gear + 1; return; }
  if (b.hot > 0.05 && !gas) { b.hot -= dt * 0.8; if ((b.popAt -= dt) <= 0) { b.popAt = 0.06 + Math.random() * 0.22; if (Math.random() < b.hot) bang(0.35 + b.hot * 0.35); } } else b.hot = 0;
  if (mine?.kind !== kind) { mine?.free(); mine = new Engine(kind, 'car', !lite); }
  // On a long straight the engine makes room for the wind, the road and the music, and comes back as soon as anything happens.
  const rest = 1 - 0.32 * clamp((b.held - 2.2) / 2.5, 0, 1), fast = clamp(v / 22, 0, 1.2), loud = c.on && b.wake <= 0 ? (0.54 + 0.34 * b.rpm + 0.34 * b.pull) * rest * (c.nitro ? 1.12 : 1) : 0;
  mine.set(b.rpm * (c.slow ? 0.6 : 1), b.pull, loud); hum('spool', 'spool', c.on && m.turbo ? b.boost ** 2 * 0.16 * m.turbo : 0, 0.55 + b.boost * 0.75, 0, 'car');
  const roll = c.on && c.ground ? clamp(fast, 0, 1) ** 0.7 * (0.36 + 0.14 * (1 - rest)) : 0, on = c.surface || 'wood', name = 'roll' + on[0].toUpperCase() + on.slice(1), soft = on === 'dirt' || on === 'snow' || on === 'sand';
  if (roll) hum(name, name, roll * (on === 'metal' ? 0.8 : 1), 0.55 + fast * 0.6, 0, 'fx'); if (c.ground && c.on && (c.slip > 0.12 || c.brake && v > 4)) hum(soft ? 'soft' : 'hard', soft ? 'skidSoft' : 'skidHard', clamp(Math.max(c.slip || 0, c.brake ? 0.5 : 0) * 0.5, 0, 0.42), 0.8 + fast * 0.35 + Math.random() * 0.02, 0, 'fx', 0.04);
  if (c.on) hum('wind', 'wind', clamp(fast * fast * (c.ground ? 0.3 : 0.44) + (1 - rest) * 0.2, 0, 0.6), 0.7 + fast * 0.5, 0, 'fx', 0.15); if (c.on && c.nitro) hum('jet', 'jet', 0.5, 0.9 + fast * 0.25, 0, 'car', 0.05); if (b.burnt && !c.nitro && c.on) any('spent', { to: 'car' }); b.burnt = c.nitro;
  if (c.on && c.tube) hum('tube', 'tube', 0.25 + fast * 0.2, 0.8 + fast * 0.3, 0, 'fx'); aim(bus.wet.gain, wetness * (c.tube ? 2.6 : 1), 0.12);
  dial.rpm = b.rpm; dial.gear = b.gear + 1;
}
// The other car: the same engines, but from where it is, and higher as it comes than as it goes.
export function other(k, p, v, on, dt) {
  if (!live()) return; if (!on || !MOTORS[k]) { if (theirs) { theirs.free(); theirs = null; } return; } if (theirs?.kind !== k) { theirs?.free(); need(k); theirs = new Engine(k, 'world', false); theirs.gear = 0; }
  const m = theirs.m, q = placed(p, 11), top = topOf(theirs.gear, m); if (v > top * 0.95 && theirs.gear < m.gears - 1) theirs.gear++; else while (theirs.gear && v < topOf(theirs.gear - 1, m) * 0.7) theirs.gear--;
  theirs.rpm = (theirs.rpm ?? 0.3) + (clamp(v / topOf(theirs.gear, m), Math.max(0.2, m.slow), 1) - (theirs.rpm ?? 0.3)) * (1 - Math.exp(-dt * 8)); const closing = theirs.d === undefined ? 0 : clamp((theirs.d - q.d) / dt, -30, 30); theirs.d = q.d; theirs.c = (theirs.c || 0) + (closing - (theirs.c || 0)) * 0.15;
  theirs.set(theirs.rpm, 1, q.k * 0.62, 1 + theirs.c / 130, q.pan, clamp(16000 * 13 / (q.d + 1), 1100, 16000));
}

// ---- places: the bed, the odd bird or ship's horn, and the echo
let place = '', wetness = 0.2, spotIn = 4, echoed = '';
export function setPlace(id, night = false) { const now = id ? `${id}:${night ? 'night' : 'day'}` : ''; if (now === place) return; for (const w of [...asked]) if (w.startsWith('bed:') && w !== 'bed:' + now) drop(w); place = now; if (id && id !== 'garage') want('bed:' + now); if (id) want('echo:' + id); spotIn = 3; room(); }
function room() {
  const id = place.split(':')[0], r = raw.get('echo:' + id); if (!ctx || !r || echoed === id) return; echoed = id; wetness = ECHO[id][3]; aim(bus.wet.gain, wetness, 0.1);
  // An echo has to be at the sound card's own rate. This one is stretched to fit, and cut short on a weak tablet.
  const from = r.chans, q = SR / ctx.sampleRate, n = Math.floor(Math.min(from[0].length / SR, lite ? 0.8 : 9) * ctx.sampleRate) - 2, b = ctx.createBuffer(2, n, ctx.sampleRate), end = ctx.sampleRate * 0.15;
  from.forEach((c, k) => { const to = b.getChannelData(k); for (let i = 0; i < n; i++) { const x = i * q, j = Math.floor(x); to[i] = (c[j] + (c[j + 1] - c[j]) * (x - j)) * q * Math.min(1, (n - i) / end); } }); echo.buffer = b;
}
export function ambience(dt, k = 1) {
  if (!live() || !place) return; if (place.startsWith('garage')) return hum('garage', 'garage', 0.3 * k, 1, 0, 'world', 0.4); hum('bed:' + place, 'bed:' + place, 0.3 * k, 1, 0, 'world', 0.5);
  if ((spotIn -= dt) > 0) return; spotIn = 5 + Math.random() * 9; const n = [0, 1, 2].filter(i => raw.has(`spot:${place}:${i}`)); if (n.length) shoot(`spot:${place}:${pick(n)}`, { to: 'world', gain: (0.2 + Math.random() * 0.25) * k, pan: Math.random() * 1.4 - 0.7, rate: 0.93 + Math.random() * 0.14, dull: 4200 });
}

// ---- the music. Each place has a band and two tunes. The band grows with the drive: 0 in the menus, 1 driving, 2 going well, 3 on nitro and
// the last stretch. Times are in sixteenths of a bar; the leads are in eighths, 32 to a tune.
const _ = undefined;
const SONGS = {
  alpine: { bpm: 128, key: 0, ch: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]], a: [12, _, _, 11, 12, _, 14, _, 16, _, _, 14, 12, _, 11, _, 9, _, _, 11, 12, _, 7, _, 9, _, 11, _, 12, _, _, _], b: [16, _, 19, _, 16, 14, 12, _, 14, _, 19, _, 14, 11, 7, _, 12, _, 16, _, 12, 11, 9, _, 9, 12, 17, _, 16, 14, 12, _], lead: 'strum', chord: 'strum', bass: 'bassPick', kick: [0, 6, 8], snare: [4, 12], extra: ['shake', [2, 6, 10, 14]] },
  canyon: { bpm: 122, key: 4, minor: 1, ch: [[0, 3, 7], [-2, 2, 5], [-4, 0, 3], [-2, 2, 5]], a: [12, _, 15, 12, _, 10, 12, _, 10, _, _, _, 5, _, 10, _, 12, _, 15, 12, _, 8, 7, _, 10, _, _, _, 5, 7, 10, _], b: [7, _, 7, 10, 12, _, _, _, 14, _, 14, 10, 5, _, _, _, 15, _, 12, 8, 7, _, 8, _, 10, _, 14, _, 17, _, 14, 10], lead: 'twang', chord: 'strum', bass: 'bassPick', kick: [0, 8, 10], snare: [4, 12], extra: ['clap', [4, 12]], gallop: 1 },
  docks: { bpm: 126, key: 2, ch: [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [7, 11, 14]], a: [7, _, 9, _, 12, _, _, 9, 7, _, 4, _, 0, _, _, _, 9, _, 12, _, 17, _, _, 12, 11, _, 7, _, 14, _, 11, _], b: [12, 12, _, 7, _, 9, 7, _, 9, 9, _, 4, _, 7, 4, _, 12, 12, _, 9, _, 14, 12, _, 14, _, 11, _, 7, _, 11, 14], lead: 'brass', chord: 'saws', bass: 'bassSynth', kick: [0, 4, 8, 12], snare: [4, 12], extra: ['clank', [3, 6, 11, 14]] },
  city: { bpm: 112, key: -3, minor: 1, ch: [[0, 3, 7, 10], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]], a: [15, _, _, 14, _, _, 12, _, 12, _, _, 8, _, _, 7, _, 15, _, _, 19, _, _, 22, _, 17, _, 14, _, 10, _, 14, _], b: [19, _, 15, _, 12, _, 15, _, 20, _, 15, _, 12, _, 8, _, 19, _, 15, _, 10, _, 15, _, 17, _, 14, _, 10, 14, 17, _], lead: 'saws', chord: 'pad', bass: 'bassSynth', kick: [0, 7, 8], snare: [4, 12], extra: ['clap', [4, 12]], pulse: 1 },
  snow: { bpm: 124, key: 5, ch: [[0, 4, 7], [4, 7, 11], [5, 9, 12], [7, 11, 14]], a: [16, _, 14, _, 12, _, 7, _, 11, _, 11, _, 16, _, _, _, 14, _, 12, _, 9, _, _, _, 11, _, 14, _, 19, _, 14, _], b: [7, 12, 16, _, 19, _, 16, _, 7, 11, 16, _, 19, _, 16, _, 9, 12, 17, _, 21, _, 17, _, 11, 14, 19, _, 23, _, 19, _], lead: 'bell', chord: 'strum', bass: 'bassPick', kick: [0, 8], snare: [4, 12], extra: ['sleigh', [0, 2, 4, 6, 8, 10, 12, 14]] },
  beach: { bpm: 116, key: -5, ch: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [5, 9, 12]], a: [7, _, 12, _, 12, 16, _, 12, 17, _, 12, _, 9, _, _, _, 14, _, 11, _, 14, _, 19, 17, 16, _, 17, _, 12, _, 9, _], b: [16, _, _, 19, _, _, 16, 12, 17, _, _, 21, _, _, 17, 12, 19, _, _, 14, _, _, 11, 14, 17, _, 16, _, 14, _, 12, _], lead: 'pan', chord: 'mallet', bass: 'bassPick', kick: [0, 6, 8, 14], snare: [4, 12], extra: ['block', [3, 6, 10, 12]], offbeat: 1 },
};
const PLAIN = SONGS.alpine; let song = PLAIN, calmNight = false, step = 0, next = 0, resting = 0;
const band = { on: false, goal: 0, now: 0 };
export const setMusic = on => { band.on = on; }; export const energy = n => { band.goal = n; if (n >= 3 && band.now < 3 && band.now > 0) band.now = 3; };
export const setTune = (id, night = false) => { calmNight = night; if (song !== SONGS[id]) { song = SONGS[id] || PLAIN; step = 0; } };
const hold = sec => { resting = ctx.currentTime + sec; };
function music() {
  if (!live() || !band.on || !vol.music) { next = 0; return; } const now = ctx.currentTime, sixteenth = 60 / (song.bpm * (calmNight ? 0.93 : 1)) / 4;
  if (resting > now) { next = 0; step = 0; band.now = Math.min(band.now, 1); return; } if (next < now) next = now + 0.05;
  while (next < now + 0.45) {
    const at = next - now, i = step % 16, bar = step >> 4; if (i === 0 && (band.now < band.goal || bar % 2 === 0)) band.now = band.goal;      // grows at any bar, calms down at every second one
    const e = band.now, c = song.ch[bar % 4], K = song.key, part = (bar >> 2) % 4, lead = part % 2 ? song.b : song.a, m = i % 2 ? _ : lead[(bar % 4) * 8 + (i >> 1)], fill = e > 0 && bar % 8 === 7 && i > 11, quiet = calmNight ? 0.8 : 1;
    const hit = (n, gain, rate = 1, pan = 0, len = 0) => shoot(n, { to: 'music', gain: gain * (0.93 + Math.random() * 0.14), rate, at: Math.max(0, at + (Math.random() - 0.5) * 0.006), pan, len }), low = n => semi(((n + K + 5) % 12 + 12) % 12 - 5);
    if (e > 0) {
      if (song.kick.includes(i) || e > 2 && i % 4 === 0) hit('kick0', 0.36 * quiet); if (song.snare.includes(i) || fill && i % 2 === 0) hit(calmNight || fill && i === 14 ? 'clap0' : 'snare0', (fill && i !== 12 ? 0.3 : 0.42) * quiet); if (fill) hit('tom0', 0.4, [1.3, 1.15, 1, 0.8][i - 12]);
      if (i % 2 === 0 || e > 1 && !calmNight) hit('hat' + (i % 4 === 2 ? 1 : 0), i % 4 === 0 ? 0.8 : i % 2 ? 0.45 : 0.65, 1, 0.25); if (e > 2 && i % 4 === 2) hit('open0', 0.7, 1, 0.25);
      const beat = song.gallop ? [0, 3, 6, 8, 11, 14].includes(i) : song.pulse ? i % 2 === 0 : song.offbeat ? [0, 3, 8, 11, 14].includes(i) : [0, 4, 6, 8, 12, 14].includes(i); if (beat) hit(song.bass + '0', 0.36, low(c[0]) * (i === 14 && !song.pulse ? 1.4983 : 1), 0, sixteenth * (song.pulse ? 1.7 : 2.6));
    }
    if (e > 0 && song.extra[1].includes(i) || e === 0 && i % 4 === 2) hit(song.extra[0] + '0', e ? 0.55 : 0.28, 1, -0.3);
    const strum = song.chord === 'pad' ? i === 0 : e === 0 ? i === 0 || i === 8 : song.offbeat ? i % 4 === 2 : [0, 6, 10].includes(i); if (strum) c.forEach((n, k) => hit(song.chord + '0', (song.chord === 'pad' ? 0.62 : 0.27) * (e ? 1 : 0.9), semi(n + K), (k - 1) * 0.35, song.chord === 'pad' ? sixteenth * 15 : song.chord === 'saws' ? sixteenth * 2.2 : 0));
    if (m !== _ && (e > 1 || e === 1 && part > 0 || e === 0 && part % 2 === 0 && i % 4 === 0)) { hit(song.lead + '0', (e ? 0.56 : 0.32) * quiet, semi(m + K), 0.12, song.lead === 'saws' || song.lead === 'brass' ? sixteenth * 2.8 : 0); if (e > 2) hit(song.lead + '0', 0.16, semi(m + K + 12), -0.2, sixteenth * 2); }
    if (e > 2 && i % 2 === 1) hit('mallet0', 0.2, semi(c[(step >> 1) % c.length] + K + 12), i % 4 === 1 ? -0.5 : 0.5);
    step++; next += sixteenth;
  }
}

want(...FIRST); setTimeout(() => want(...ALL), 1200);      // the menu sounds first, and the rest once the first picture is up
