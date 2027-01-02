// Playing the sounds. They are made in bake.js, in the background; here they are mixed, placed left or right, near or far, and joined up
// into engines, roads, places and music. Nothing is loaded from a file.
import { SONGS, lengthOf } from './metal.js';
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
let bus = null, echo = null, veil = null, soft = null, master = null;
const G = (v = 1, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
const aim = (p, v, tc = 0.05) => { if (Math.abs((p.was ?? 1e9) - v) < 0.004 * Math.max(0.02, Math.abs(v))) return; p.was = v; p.setTargetAtTime(v, ctx.currentTime, tc); };
function desk() {
  const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -9; limit.knee.value = 6; limit.ratio.value = 14; limit.attack.value = 0.003; limit.release.value = 0.16;
  const round = ctx.createWaveShaper(); round.curve = Float32Array.from({ length: 1025 }, (_, i) => { const x = (i / 512 - 1), a = Math.abs(x); return a < 0.7 ? x : Math.sign(x) * (0.7 + 0.19 * Math.tanh((a - 0.7) / 0.19)); });
  master = G(muted ? 0 : 0.8); master.connect(limit).connect(round).connect(G(0.64, ctx.destination));
  veil = ctx.createBiquadFilter(); veil.type = 'lowpass'; veil.frequency.value = 19000; veil.Q.value = 0.4; veil.connect(master);      // closes in for a pause, a wreck or slow motion
  echo = ctx.createConvolver(); echo.normalize = false; const wet = G(1, veil); echo.connect(wet);
  soft = ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 19000; soft.Q.value = 0.4; soft.connect(master); bus = { wet }; for (const [k, send, to] of [['ui', 0, master], ['big', 0.5, master], ['fx', 0.5, veil], ['car', 0.22, veil], ['world', 0.6, veil], ['music', 0.05, soft]]) { const out = G(1, to), duck = G(1, out), slide = G(1, duck); if (send) duck.connect(G(send, echo)); bus[k] = slide; bus[k].duck = duck; }
  sliders();
}
const curve = v => v * v * 1.55;                                              // 0.8 on a slider is the loudness it was mixed at
function sliders() { if (!bus) return; for (const [k, v] of [['ui', vol.effects], ['big', vol.effects], ['fx', vol.effects], ['world', vol.effects], ['car', vol.engine], ['music', vol.music]]) bus[k].gain.setTargetAtTime(curve(v), ctx.currentTime, 0.04); }
export function volumes(v) { Object.assign(vol, v); sliders(); }
function dip(names, to, hold, back) { const t = ctx.currentTime; for (const n of names) { const g = bus[n].duck.gain; g.cancelScheduledValues(t); g.setTargetAtTime(to, t, 0.012); g.setTargetAtTime(1, t + hold, back); } }
export const isMuted = () => muted;
export function setMuted(m) { muted = m; if (master) master.gain.setTargetAtTime(m ? 0 : 0.8, ctx.currentTime, 0.03); }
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
export function hush(k) { if (veil) aim(veil.frequency, 19000 * (0.028 ** k), 0.12); if (soft) aim(soft.frequency, 19000 * (0.028 ** (k * 0.45)), 0.12); }      // the music closes in less, or a small speaker would play nothing of it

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
const steps = () => [0, 3, 5, 7, 10], degree = i => steps()[i % 5] + 12 * Math.floor(i / 5), key = () => 4 + (playing >= 0 ? SONGS[playing].root : 0);
const tune = (inst, notes, gap, gain, o = {}) => notes.forEach((n, i) => shoot(inst + '0', { to: 'ui', gain, rate: semi(n + key()), at: i * gap, ...o }));
let climb = 0, starAt = 0;
const HORNS = { aria: ['Car', [466, 698], [0, 0.2], 0.22], badger: ['Car', [330, 415], [0, 0.24], 0.4], picnic: ['Car', [392, 494], [0, 0.16], 0.12], pounce: ['Car', [440, 554], [0, 0.18], 0.16], blaze: ['Car', [311, 392], [0, 0.22], 0.3], sprinkles: ['Car', [494, 622], [0, 0.14], 0.12], chomp: ['Big', [165, 208], [0], 0.8], foreman: ['Big', [208, 262], [0, 0.26], 0.4], warden: ['Car', [311, 370], [0, 0.2], 0.26], scoop: ['Car', [262, 330], [0, 0.3], 0.24], stomper: ['Big', [110, 139], [0], 1], bolt: ['Car', [440, 554], [0, 0.12, 0.24], 0.1], comet: ['Car', [587, 740], [0], 0.4], crumpet: ['Toot', [340, 520], [0, 0.2, 0.34], 0.2], button: ['Car', [392, 494], [0, 0.18], 0.12], poppy: ['Car', [440, 523], [0], 0.3], apex: ['Car', [415, 523], [0, 0.16], 0.13], jukebox: ['Car', [262, 330], [0, 0.16, 0.32, 0.48], 0.15, [0, 4, 7, 12]], nightfall: ['Car', [466, 587], [0, 0.11, 0.22, 0.44], 0.09], tempest: ['Car', [294, 370], [0, 0.24], 0.32], monarch: ['Big', [349, 440], [0, 0.3], 0.24], razor: ['Car', [523, 698], [0, 0.13], 0.1], birdie: ['Car', [415, 494], [0, 0.14], 0.1], mayfair: ['Car', [330, 415], [0], 0.35], gallop: ['Car', [277, 349], [0, 0.2], 0.34], wasp: ['Car', [554, 698], [0, 0.1, 0.2], 0.08], bubbles: ['Car', [466, 554], [0, 0.12], 0.12], agent: ['Car', [370, 466], [0, 0.26], 0.2], liberty: ['Big', [247, 311], [0, 0.24], 0.36], swan: ['Car', [494, 587], [0, 0.15], 0.12], rosetta: ['Car', [523, 659, 784], [0, 0.12, 0.24], 0.12], teardrop: ['Car', [587, 784], [0, 0.14], 0.14], prowler: ['Car', [370, 466], [0, 0.18], 0.22], duchess: ['Car', [277, 349], [0], 0.7] };
// What the car is made of and lands on decides what a landing sounds like. `k` is how hard, from 0 to 2.
const HIT = { tar: 'hitTar' };
const MANY = {
  land({ k = 1, heavy = 1, surface = 'wood' }) { const q = clamp(k, 0.25, 2), low = clamp(1.12 / heavy ** 0.45, 0.6, 1.3); if (q > 0.4) any('thump', { gain: q * 0.62, rate: low }); any(HIT[surface] || 'hitTar', { gain: 0.35 + q * 0.42, rate: clamp(low * 1.02, 0.7, 1.2) }); any('spring', { gain: 0.35 + q * 0.4, rate: low, at: 0.02 }); if (q > 0.7) any('rattle', { gain: q * 0.55, rate: low, at: 0.03 }); if (q > 0.8) dip(['music'], 0.6, 0.08, 0.16); },
  boom({ k = 1, ...o }) { any('boom', { to: 'big', gain: clamp(0.72 + k * 0.24, 0.6, 1.05), rate: clamp(1.18 - k * 0.14, 0.85, 1.15), ...o }); dip(['music', 'car', 'world'], 0.28, 0.35, 0.4); },
  star() { const t = ctx.currentTime; climb = t - starAt < 1.2 ? Math.min(climb + 1, 11) : 0; starAt = t; tune('bell', [12 + degree(climb)], 0, 0.8); shoot('count0', { to: 'ui', rate: 1.5, gain: 1.2 }); },
  // A wanted star: a warning as it flies in, then a stab of brass as it lands, a step higher for each star.
  wanted({ n = 1 }) { any('whoosh', { gain: 1, rate: 0.8, at: 0.3 }); const up = [0, 2, 3, 5, 7][n - 1] || 0; for (const [q, at, len] of [[0, 0.56, 0.1], [0, 0.7, 0], [7, 0.7, 0], [12, 0.7, 0]]) shoot('brass0', { to: 'ui', gain: 0.42, rate: semi(q + up + key()), at, len }); any('gun', { to: 'ui', gain: 0.7, at: 0.56 }); shoot('bell0', { to: 'ui', gain: 0.5, rate: semi(24 + up + key()), at: 0.7 }); dip(['music'], 0.45, 0.7, 0.3); },
  key() { tune('bell', [12, 16, 19, 24, 28], 0.065, 0.7); }, ready() { tune('bell', [19, 24], 0.07, 0.42); any('servo', { to: 'ui', gain: 0.5, rate: 1.5 }); },
  level() { tune('brass', [0, 4, 7, 12], 0.1, 0.5, { len: 0.16 }); for (const n of [4, 7, 12, 16]) shoot('brass0', { to: 'ui', gain: 0.42, rate: semi(n + key()), at: 0.42 }); tune('bell', [12, 16, 19, 24, 28, 31], 0.06, 0.4); },
  flip({ k = 1 }) { const n = Math.min(4, k); tune('bell', [0, 1, 2, 3, 4].slice(0, 2 + n).map(i => 12 + degree(i + n - 1)), 0.06, 0.6); any('whoosh', { gain: 0.9, rate: 1.2 }); },
  // One step up the scale for every step of the multiplier.
  step({ n = 2 }) { tune('bell', [[0, 4, 7, 12, 16, 19, 24, 28, 31][Math.min(8, n - 2)] + 7], 0.05, 0.5); if (n > 4) tune('mallet', [n > 7 ? 24 : 12], 0.05, 0.4); },
  neat({ k = 0 }) { tune('bell', k ? [12, 19, 24] : [12, 19], 0.07, 0.42); }, whee() { any('whoosh', { gain: 1.2, rate: 1.35 }); tune('mallet', [12, 19], 0.05, 0.5); },
  pass({ x, y, z, lead }) { any('whoosh', { gain: 1.3, rate: 0.75, ...(x !== undefined ? { pan: placed({ x, y, z }).pan } : {}) }); tune('mallet', lead ? [12, 16, 19] : [7, 3], 0.07, 0.5); },
  cp() { tune('bell', [12, 19], 0.09, 0.62); any('whoosh', { gain: 0.6 }); }, stop() { tune('mallet', [4, 0], 0.13, 0.7, { rate: semi(4) }); }, clear() { tune('mallet', [7, 12], 0.09, 0.75); },
  horn({ car }) { const [kind, f, at, len, rise] = HORNS[car] || ['Car', [415, 523], [0, 0.2], 0.15]; at.forEach((t, i) => { for (const q of kind === 'Toot' ? [f[0] + i * 40] : f) shoot(`horn${kind}0`, { to: 'fx', gain: 0.62, rate: q * semi(rise?.[i] || 0) / 440, at: t, len: kind === 'Toot' ? 0 : len }); }); dip(['music'], 0.6, 0.3, 0.3); },
  nitro() { any('nitro', { to: 'big', gain: 0.85 }); dip(['music'], 0.4, 0.15, 0.25); }, crash() { any('crunch', { to: 'big', gain: 0.95 }); any('thump', { gain: 0.9, rate: 0.8 }); any('ooh', { to: 'world', gain: 0.8, at: 0.12 }); dip(['music'], 0.35, 0.5, 0.5); },
  crunch(o) { any('crunch', { to: 'big', gain: 0.8, ...o }); }, bump() { any('bump', { gain: 1 }); any('rattle', { gain: 0.7 }); }, 
  cheer({ k = 1 }) { any('cheer', { to: 'world', gain: clamp(0.55 + k * 0.2, 0.6, 1.2), fixed: 1 }); },
  bounce() { any('boing', { gain: 0.85 }); }, sweep(o) { any('sweep', { to: 'ui', ...o }); }, light() { any('light', { to: 'ui', fixed: 1 }); }, go() { any('green', { to: 'ui', fixed: 1 }); }, perfect() { tune('brass', [7, 12], 0.09, 0.5, { len: 0.2 }); tune('bell', [19, 24, 31], 0.06, 0.5); },
  medal({ k = 0 }) { shoot('medal0', { to: 'ui', gain: 0.8 + k * 0.1, rate: semi([0, 4, 7][k] + key() * (Math.abs(key()) < 6 ? 1 : 0)) }); }, count({ k = 0 }) { shoot('count0', { to: 'ui', gain: 1.3, rate: 0.8 + k * 0.7 }); },
  // An engine with an animal in it, for every change of gear. `k` is how big.
  roar({ k = 1 }) { any('roar', { to: 'big', gain: clamp(0.55 + k * 0.4, 0.5, 1.05), rate: clamp(1.22 - k * 0.18, 0.85, 1.2) }); dip(['music'], 0.5, 0.45, 0.4); }, growl() { any('growl', { to: 'big', gain: 1 }); dip(['music', 'car'], 0.4, 0.6, 0.4); },
  chord({ gain = 1 }) { shoot('chord0', { to: 'big', gain, rate: semi(playing >= 0 ? SONGS[playing].root : 0) }); if (gain > 0.8) { any('boom', { to: 'big', gain: 0.7 }); dip(['music', 'car'], 0.25, 0.7, 0.5); } }, arrive() { if (SONGS[songNo].club) { any('sweep', { to: 'big', gain: 2 }); any('boom', { to: 'big', gain: 0.55, at: 0.35 }); } else MANY.chord({ gain: 0.6 }); }, charge() { any('charge', { to: 'big' }); },
  // Somebody leans on the horn as you squeeze past. It drops in pitch as it goes by. Ice cream vans have a tune.
  honk({ kind = 'car', side = 0, look = 0 }) { const pan = side * 0.8, big = ['lorry', 'tanker', 'tipper', 'logs', 'mixer', 'bus', 'tractor', 'ramper'].includes(kind); if (kind === 'van') { [0, 4, 7, 12, 7, 12].forEach((n, i) => shoot('bell0', { to: 'world', gain: 0.8, rate: semi(n + 7 + key()) * (1 - i * 0.008), at: i * 0.1, pan })); return; } const f = big ? [[165, 208], [123, 156], [147, 185]][look % 3] : [[415, 523], [349, 440], [466, 587]][look % 3]; for (const [at, len, drop] of big ? [[0, 0.7, 1], [0.3, 0.8, 0.89]] : [[0, 0.16, 1], [0.24, 0.5, 0.91]]) for (const q of f) shoot(big ? 'hornBig0' : 'hornCar0', { to: 'world', gain: big ? 0.6 : 0.5, rate: q * drop / 440, at, len, pan }); },
  grind({ side = 0, gain = 1 }) { any('grind', { gain, pan: side * 0.5 }); }, radio() { any('radio', { to: 'world', gain: 1 }); },
  // Now and then you hear the place itself.
  wild({ place }) { const pan = (Math.random() < 0.5 ? -1 : 1) * 0.7, o = { to: 'world', pan, gain: 1.1 }; if (place === 'alpine') any(Math.random() < 0.5 ? 'moo' : 'cowbell', o); else if (place === 'tokyo' || place === 'candy') [0, 7, 12].forEach((n, i) => shoot('bell0', { ...o, gain: 0.5, rate: semi(n + (place === 'candy' ? 19 : 0)), at: i * (place === 'candy' ? 0.09 : 0.5) })); else if (place === 'city' || place === 'london') MANY.honk({ kind: Math.random() < 0.5 ? 'car' : 'bus', side: pan, look: Math.random() * 3 | 0 }); else any({ canyon: 'hawk', beach: 'gull', snow: 'howl', inferno: 'lava' }[place], o); },
  // Coins ring higher and higher, step by step, as long as they keep coming.
  coin() { const t = ctx.currentTime; climb = t - starAt < 0.9 ? Math.min(climb + 1, 14) : 0; starAt = t; shoot('coin0', { to: 'ui', gain: 0.95, rate: semi([0, 2, 4, 5, 7, 9, 11, 12][Math.min(7, climb >> 1)]) }); },
  // The gumball machine: the coin, the handle's three clicks (each a note higher), and the gumball on its way.
  shutter() { shoot('shutter0', { to: 'ui' }); }, slot() { shoot('coin0', { to: 'ui', rate: 0.75 }); any('clank', { to: 'ui', gain: 0.5, at: 0.1 }); any('rattle', { to: 'ui', gain: 0.7, at: 0.16 }); }, ratchet({ k = 1 }) { shoot('ratchet0', { to: 'ui', rate: 0.9 + k * 0.08 }); any('gums', { to: 'ui', gain: 0.9, at: 0.05 }); shoot('bell0', { to: 'ui', gain: 0.35, rate: semi([0, 12, 16, 19][k] + key()), at: 0.26 }); }, drop() { any('bump', { to: 'ui', gain: 0.9 }); any('gums', { to: 'ui', gain: 0.5 }); }, marble() { shoot('marble0', { to: 'ui' }); }, tray() { any('clank', { to: 'ui', gain: 0.8, rate: 1.3 }); any('bump', { to: 'ui', gain: 0.6, at: 0.28, rate: 1.4 }); }, shell({ k = 1 }) { any('shell', { to: 'ui', gain: 0.8 + k * 0.1, rate: 1.15 - k * 0.1 }); shoot('bell0', { to: 'ui', gain: 0.3 + k * 0.1, rate: semi([0, 12, 16, 19][k] + key()), at: 0.05 }); }, prize({ k = 0 }) { shoot('medal0', { to: 'ui', gain: 1 }); tune('bell', [12, 16, 19, 24, 28], 0.06, 0.7); if (k) any('cheer', { to: 'world', gain: 0.9, fixed: 1 }); },
};
const UI = { tap: 1, gun: 1 };
// Play a sound by name. With x, y and z it comes from that spot; `k` says how big it is.
export function play(name, o = {}) {
  if (!live()) return; const t = ctx.currentTime; if (t - (lastAt[name] ?? -9) < 0.035) return; lastAt[name] = t;
  if (o.x !== undefined && name !== 'pass') { const { d, pan, k } = placed(o, o.reach); if (k < 0.02) return; o = { ...o, pan, gain: (o.gain ?? 1) * k, dull: d > 26 ? Math.max(700, 9000 * 26 / d - 1500) : 0 }; }
  if (MANY[name]) MANY[name](o); else any(name, UI[name] ? { to: 'ui', ...o } : o);
}
let still = false; export const setStill = s => { still = s; };
let buzzed = 0; export function buzz(p) { if (muted || still) return; buzzed = performance.now() + [p].flat().reduce((a, b) => a + b, 0); navigator.vibrate?.(p); }
// A buzz that waits its turn: it never cuts another one short.
export function throb(p) { if (performance.now() > buzzed + 120) buzz(p); }

// ---- sounds that go on for as long as something does. Each starts when it is first needed and is put away once it has been quiet for a while.
const loops = new Map();
function hum(id, name, gain, rate = 1, pan = 0, to = 'world', tc = 0.08, dull = 0) {
  let l = loops.get(id); if (!l) { if (gain < 0.003) return; const b = take(name); if (!b) return; const s = ctx.createBufferSource(), g = G(0), f = dull && !lite && ctx.createBiquadFilter(), p = id.startsWith('at:') && ctx.createStereoPanner(); s.buffer = b; s.loop = true; if (f) { f.type = 'lowpass'; f.frequency.value = dull; s.connect(f).connect(g); } else s.connect(g); if (p) g.connect(p).connect(bus[to]); else g.connect(bus[to]); s.playbackRate.value = rate; s.start(0, Math.random() * b.duration); loops.set(id, l = { s, g, p, f, quiet: 0 }); }
  l.seen = true; aim(l.g.gain, gain, tc); aim(l.s.playbackRate, rate, tc); if (l.p) aim(l.p.pan, pan, 0.08); if (l.f) aim(l.f.frequency, dull, 0.1);
}
// The police: louder the nearer they are.
export const train = (gain, rate = 1) => { if (live()) hum('train', 'train', gain, rate, 0.55, 'world', 0.4); };
// `name`: chop for the helicopter, rain, or wind.
export const weather = (name, gain, rate = 1) => { if (live()) hum('sky:' + name, name, gain, rate, 0, 'world', 0.4); };
export const siren = (gain, rate = 1) => { if (live()) hum('siren', 'siren', gain, rate, 0, 'world', 0.2); };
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

// ---- the echo off everything beside the road
let wetness = 0.2, echoed = false;
function room() {
  const r = raw.get('echo:road'); if (!ctx || !r || echoed) return; echoed = true; wetness = ECHO.road[3]; aim(bus.wet.gain, wetness, 0.1);
  // An echo has to be at the sound card's own rate. This one is stretched to fit, and cut short on a weak tablet.
  const from = r.chans, q = SR / ctx.sampleRate, n = Math.floor(Math.min(from[0].length / SR, lite ? 0.8 : 9) * ctx.sampleRate) - 2, b = ctx.createBuffer(2, n, ctx.sampleRate), end = ctx.sampleRate * 0.15;
  from.forEach((c, k) => { const to = b.getChannelData(k); for (let i = 0; i < n; i++) { const x = i * q, j = Math.floor(x); to[i] = (c[j] + (c[j + 1] - c[j]) * (x - j)) * q * Math.min(1, (n - i) / end); } }); echo.buffer = b;
}

// ---- the music. metal.js plays whole parts of songs, layer by layer, and here they are laid end to end. The band grows with the drive:
// 5 is for the menus: quieter, but never silent. 1 guitars and drums, 2 louder, 3 the double bass drum, 4 (a power-up) the solo. The next song is made while this one plays.
const LAYERS = { gtr: [0, 0.34, 0.62, 0.86, 0.74, 0.42], low: [0, 0.62, 0.84, 1, 1, 0.6], kick: [0, 0, 0, 0.9, 1, 0], lead: [0, 0, 0, 0, 1, 0] };
let songNo = 0, playing = -1, goal = 0, tier = 0, nextAt = 0, partNo = 0, desks = null, hushed = 0; const PARTS = ['a', 'b'];
const ready = (n, p) => take(`riff:${n}:${p}:gtr`) && take(`riff:${n}:${p}:lead`);
const wantSong = n => want(...PARTS.map(p => `riff:${n}:${p}`)), started = [];
// What to play, in turn, from the settings: the band, the dance floor, or one after the other.
// one song to a place, in the order of PLACES in road.js
const METAL = [0, 6, 7, 8, 3, 2, 1, 4, 5], DANCE = SONGS.flatMap((s, i) => s.club ? [i] : []), BOTH = METAL.flatMap((m, i) => [m, DANCE[i % DANCE.length]]);
let order = METAL, asking = [0, 0], ahead = null; export function taste(t) { order = { metal: METAL, dance: DANCE, both: BOTH }[t] || METAL; song(asking[0], true, asking[1]); }
// The song for a place (its number in PLACES), when it is the leg-th place of the drive: with both kinds of music on, they take turns.
const songFor = (place, leg) => (order === BOTH ? order[place * 2 + leg % 2] : order[place % order.length]), after = () => songFor(...(ahead || [asking[0] + 1, asking[1] + 1]));
// Which place is likely to be next, so that its song can be made in good time.
export function next(place, leg, now) { ahead = [place, leg]; if (now || partNo > 2) wantSong(after()); }
// `dial`: turn the radio to it, through a second of static, instead of cutting straight there.
let turning = false, seekTo = 0, landed = true, heard = () => {}; export const onTune = f => { heard = f; }; const SEEK = 1.35;
export function song(n, dial = false, leg = 0) { asking = [n, leg]; ahead = null; turning = dial; songNo = songFor(n, leg); wantSong(songNo); if (playing >= 0 && playing !== songNo) hushed = 1; }
export function band(n) { goal = n; if (n === 0) partNo = 0; }
// The next piece to lay down. While the one we want is still being made, repeat whatever there is, so there is never a gap.
function piece() { const p = PARTS[partNo % 2], q = PARTS[(partNo + 1) % 2]; for (const [n, k] of [[songNo, p], [songNo, q], [playing, p], [playing, q]]) if (n >= 0 && ready(n, k)) return [n, k]; for (let n = 0; n < SONGS.length; n++) for (const k of PARTS) if (ready(n, k)) return [n, k]; return null; }
function stopAll(fade = 0.08) { const t = ctx.currentTime; for (const q of started.splice(0)) { q.g.gain.setTargetAtTime(0, t, fade); q.s.stop(t + fade * 6); } nextAt = 0; playing = -1; }
function music() {
  if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime; if (!desks) desks = Object.fromEntries(Object.keys(LAYERS).map(k => [k, G(0, bus.music)]));
  if (goal === 0) { if (playing >= 0) stopAll(0.25); tier = 0; return; }
  if (hushed && ready(songNo, 'a')) { hushed = 0; stopAll(0.05); partNo = 0; landed = false; seekTo = 0; if (turning) { seekTo = t + SEEK; shoot('tuning0', { to: 'music' }); } heard(SONGS[songNo].name, turning ? SEEK : 0); }
  if (seekTo > t + 0.6) return;            // still between stations
  // Louder comes at once, quieter comes slowly.
  if (tier !== goal) { const was = tier; tier = goal; for (const k in LAYERS) desks[k].gain.setTargetAtTime(LAYERS[k][goal], t, goal === 4 ? 0.02 : goal > was ? 0.12 : 0.7); }
  if (nextAt > t + 2) return; const got = piece(); if (!got) return; const [no, p] = got, at = Math.max(seekTo, nextAt > t + 0.02 ? nextAt : t + 0.06), S = SONGS[no];
  for (const k in LAYERS) { const b = take(`riff:${no}:${p}:${k}`); if (!b) continue; const s = ctx.createBufferSource(), g = G(1, desks[k]); s.buffer = b; s.connect(g); s.start(at); if (k === 'lead' && p === 'b') { const own = G(0.85, bus.music); s.connect(own); started.push({ s, g: own }); g.gain.value = 0.15; } const q = { s, g }; started.push(q); s.onended = () => { const i = started.indexOf(q); if (i >= 0) started.splice(i, 1); }; }
  if (!landed) { landed = true; if (seekTo) setTimeout(() => play('arrive'), (at - t) * 1000); } playing = no; nextAt = at + lengthOf(S); partNo++; if (partNo === 2) { const n = after(); wantSong(n); for (let i = 0; i < SONGS.length; i++) if (i !== no && i !== n && i !== songNo && i !== order[0]) for (const q of PARTS) if (asked.has(`riff:${i}:${q}`)) drop(`riff:${i}:${q}`); }
}
export const quiet = () => { if (mine) { mine.out.gain.setTargetAtTime(0, ctx.currentTime, 0.05); mine.out.gain.was = undefined; } }, prepare = () => { wantSong(order[0]); };

want(...FIRST, 'echo:road'); setTimeout(() => want(...ALL), 300);      // the menu sounds first, and the rest once the first picture is up
