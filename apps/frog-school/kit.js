// The parts every game shares: the screen, touch, speech, waiting and movement.
// A game is written as a story: `await k.say(...)`, then `await k.ask(...)`. Leaving a game simply never answers it.
import { paper, shapes, mix, shade, drawHand, drawPlace, TAU } from './art.js';
import { VISITORS, drawVisitor } from './cast.js';
import { drawFrog } from './frog.js';
import { play, unlock, setSide, speak, hush, decode, ready } from './sound.js';
import { CLIPS } from './voice.js';
const { circ, box, poly } = shapes;

export const canvas = document.getElementById('game'), DEBUG = new URLSearchParams(location.search).has('debug');
export let c = canvas.getContext('2d');
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
export const shuffle = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const pick = list => list[Math.floor(Math.random() * list.length)];
export const NUM = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'], big = s => s[0].toUpperCase() + s.slice(1);
export const who = id => VISITORS.find(v => v.id === id);
export const ease = u => 1 - (1 - u) ** 3, soft = u => u * u * (3 - 2 * u), boing = u => 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2, flat = u => u;
CanvasRenderingContext2D.prototype.roundRect ??= function (x, y, w, h, r = 0) { r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };

/* ---------- Saved on this device only ---------- */
const KEY = 'frog-school', FRESH = { level: {}, done: {}, flowers: [], music: true, sound: true, words: true, calm: false, rest: 30 };
export let save = { ...FRESH };
try { save = { ...FRESH, ...JSON.parse(localStorage.getItem(KEY)) }; } catch {}
export const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
export function forget() { Object.assign(save, { level: {}, done: {}, flowers: [] }); store(); }
const less = matchMedia('(prefers-reduced-motion: reduce)');
export const calm = () => less.matches || save.calm;

/* ---------- Layout. The short side is 400 units on phones and up to 600 on tablets ---------- */
export let W = 400, H = 800, z = 1, wide = false, stage = { x: 0, y: 0, w: 0, h: 0 }, tray = { x: 0, y: 0, w: 0, h: 0 }, top = 0, safe = [0, 0, 0, 0];
let scale = 1, sharp = 2, late = 0, backs = {};
export function layout() {
  const cs = getComputedStyle(document.documentElement), w = innerWidth, h = innerHeight, short = clamp(Math.min(w, h) / 1.35, 400, 600), d = Math.min(devicePixelRatio || 1, sharp);
  z = Math.min(1.35, short / 400); scale = Math.min(w, h) / short; W = w / scale; H = h / scale; wide = W > H;
  safe = ['--st', '--sr', '--sb', '--sl'].map(n => (parseFloat(cs.getPropertyValue(n)) || 0) / scale);
  canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); top = safe[0] + 66 * z; backs = {};
  const foot = safe[2] + (save.words ? 44 * z : 12);
  if (wide) { const tw = 210 * z; tray = { x: W - tw - safe[1], y: 0, w: tw, h: H }; stage = { x: safe[3], y: top, w: tray.x - safe[3], h: H - top - foot }; }
  else { const th = Math.min(210 * z, H * 0.3); tray = { x: 0, y: H - th - foot, w: W, h: th }; stage = { x: 0, y: top, w: W, h: tray.y - top }; }
}
// Where the nth of `n` things goes in the tray, and how big it can be.
export function slot(i, n) {
  const cols = wide ? (n > 3 ? 2 : 1) : n > 4 ? 3 : n, rows = Math.ceil(n / cols), row = Math.floor(i / cols), pad = wide ? top * 0.9 : 8, h = tray.h - pad * (wide ? 2 : 1.6);
  const cw = (tray.w - 14) / cols, ch = h / rows, inRow = row === rows - 1 ? n - row * cols : cols;
  return { x: tray.x + tray.w / 2 + (i % cols - (inRow - 1) / 2) * cw, y: tray.y + pad + (row + 0.5) * ch, r: Math.min(cw, ch, 124 * z) / 2 - 5 };
}

/* ---------- Clock and waiting. Everything a game waits for belongs to its run, and dies with it ---------- */
export let time = 0, idle = 0, quick = 1;
let waits = [], tweens = [], bits = [], hits = [], asking = null, held = null, homes = {};
export const wait = s => new Promise(res => waits.push({ at: time + s, res }));
// Move numbers on an object to new values.
export const move = (o, to, dur = 0.5, how = soft) => new Promise(res => { for (const t of tweens) if (t.o === o) for (const n in to) delete t.to[n]; const from = {}; for (const n in to) from[n] = o[n] ?? 0; tweens.push({ o, to, from, dur, how, t: 0, res }); });
export function clear() { waits = []; tweens = []; bits = []; asking = null; held = null; homes = {}; born = {}; hush(); caption = null; }
export function update(dt) {
  dt *= quick; time += dt; idle += dt;
  for (const t of [...tweens]) { t.t = Math.min(1, t.t + dt / t.dur); const u = t.how(t.t); for (const n in t.to) t.o[n] = t.from[n] + (t.to[n] - t.from[n]) * u; if (t.t >= 1) { tweens.splice(tweens.indexOf(t), 1); t.res(); } }
  for (const w of waits.filter(w => time >= w.at)) { const i = waits.indexOf(w); if (i >= 0) { waits.splice(i, 1); w.res(); } }
  for (const p of bits) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; } bits = bits.filter(p => p.t < p.life);
  if (caption && time > caption.end + 1.2 && !asking) caption = null;
  // Nobody answered: ask again, and the second time the hand shows the way.
  if (asking && !held && idle > 9 && time > (caption?.end || 0) + 1) { idle = 0; asking.repeats++; if (asking.repeats < 4) voice(asking.q); }
}

/* ---------- Speech ---------- */
export let caption = null; export const missing = new Set();
let pack = null; const kept = new Map();
const load = () => pack ??= fetch(new URL('voice.bin', import.meta.url)).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).catch(() => { pack = null; return null; });
export const talking = () => !!caption && time < caption.end;
export const mouth = () => talking() ? Math.abs(Math.sin(time * 13)) * 0.45 * (0.6 + 0.4 * Math.sin(time * 5.3)) : 0;
const shown = s => s.replace(/\{(\w+)\}/g, '“$1”');
let turn = 0;
async function voice(text, look = shown(text)) {
  const clip = CLIPS[text]; if (!clip) { missing.add(text); if (DEBUG) console.warn('no clip: ' + text); }
  const my = ++turn; caption = { text: look, end: time + (clip ? clip[2] : 0.5 + text.length * 0.06) }; hush();
  if (!clip || !ready() || quick > 1) return;
  try { let b = kept.get(text); if (!b) { const p = await load(); if (!p) return; b = await decode(p.slice(clip[0], clip[0] + clip[1])); if (kept.size > 60) kept.delete(kept.keys().next().value); kept.set(text, b); } if (my === turn) speak(b); } catch {}
}
export async function say(text, gap = 0.12, look) { voice(text, look); await wait((caption.end - time) + gap); }
export const warm = () => { load(); };
// Ask something, and wait for k.answer(). hint() gives where the hand should point; help shows it straight away.
export const ask = (q, { hint, help = false } = {}) => new Promise(res => { if (q) voice(q); idle = 0; asking = { q: q || caption?.text || '', hint, help, res, repeats: 0 }; });
export function answer(v) { if (!asking) return false; const a = asking; asking = null; idle = 0; a.res(v); return true; }
export const isAsking = () => !!asking;
export const again = () => { if (asking) { idle = 0; voice(asking.q); } };

/* ---------- Drawing helpers ---------- */
export function at(x, y, s, fn, rot = 0) { c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(s, s); fn(c); c.restore(); }
export function text(s, x, y, size, color = '#4a2a50', align = 'center', rim) { c.font = `800 ${size}px Grandstander, system-ui, sans-serif`; c.textAlign = align; c.textBaseline = 'middle'; if (rim) { c.lineJoin = 'round'; c.lineWidth = size * 0.28; c.strokeStyle = rim; c.strokeText(s, x, y); } c.fillStyle = color; c.fillText(s, x, y); }
// Words over several lines, centred on y.
export function words(s, x, y, w, size, color, rim) { c.font = `800 ${size}px Grandstander, system-ui, sans-serif`; const rows = ['']; for (const q of s.split(' ')) { const n = rows.at(-1) + (rows.at(-1) ? ' ' : '') + q; if (c.measureText(n).width > w && rows.at(-1)) rows.push(q); else rows[rows.length - 1] = n; } rows.forEach((r, i) => text(r, x, y + (i - (rows.length - 1) / 2) * size * 1.2, size, color, 'center', rim)); return rows.length; }
export function shadow(x, y, w) { c.fillStyle = 'rgba(45,15,65,.15)'; c.beginPath(); c.ellipse(x, y, w, w * 0.18, 0, 0, TAU); c.fill(); }
export function friend(id, x, y, s, f = {}) { at(x, y, s, () => { if (f.feet !== false) shadow(0, 93, 66); if (f.sx) c.scale(f.sx, f.sy); drawVisitor(c, who(id), { t: time, look: Math.sin(time * 0.7 + x) * 0.6, ...f }); }, f.rot); }
export const frog = (x, y, s, f = {}) => at(x, y, s, () => { shadow(0, 2, 104); drawFrog(c, { t: time, mouth: mouth(), ...f }); });
// Scenery is painted once and kept, because redrawing it every frame is too much for a small tablet.
export function place(id) {
  const key = id + W + H; if (!backs[key]) { const b = backs[key] = document.createElement('canvas'), q = Math.min(canvas.width / W, 1.6); b.width = W * q; b.height = H * q; const x = b.getContext('2d'); x.scale(q, q); drawPlace(x, who(id), W, H); }
  c.drawImage(backs[key], 0, 0, W, H);
}
export function trayBack(color = '#fff3d8') { paper(c, color, wide ? box(tray.x, -30, tray.w + safe[1] + 30, H + 60, 26) : box(-12, tray.y, W + 24, H - tray.y + 40, 26), { shadow: -4 }); }

/* ---------- Things to touch. Drawing one also makes it touchable ---------- */
let born = {}, pressed = null;
export const hit = (x, y, r, tap, key) => hits.push({ x, y, r: Math.max(r, 30), tap, key });
export function button(x, y, r, color, draw, tap, { key = Math.round(x / 9) + ':' + Math.round(y / 9), pulse = 0, square = false } = {}) {
  born[key] ??= time; const u = clamp((time - born[key]) / 0.3, 0, 1), p = pressed?.key === key ? Math.max(0, 1 - (time - pressed.t) / 0.22) : 0, d = Math.min(6, r * 0.14);
  const s = Math.max(0.01, boing(u)) * (1 - Math.sin(p * Math.PI) * 0.12 + pulse * 0.05 * Math.max(0, Math.sin(time * 5)));
  const face = q => square ? box(-r, -r + q, r * 2, r * 2, r * 0.36) : circ(0, q, r);
  at(x, y, s, () => { paper(c, shade(color, 1.9), face(d), { shadow: 4, edge: 0 }); paper(c, color, face(0), { shadow: 0, edge: 0.45 }); draw(r); });
  hit(x, y, r + 4, tap, key);
}
export const tick = r => { c.strokeStyle = '#fff8ea'; c.lineWidth = r * 0.24; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(-r * 0.42, 0); c.lineTo(-r * 0.1, r * 0.34); c.lineTo(r * 0.46, -r * 0.34); c.stroke(); };
export const arrow = r => paper(c, '#fff8ea', poly(-r * 0.32, -r * 0.5, r * 0.55, 0, -r * 0.32, r * 0.5), { shadow: 2 });
// Something to pick up. It can be tapped, or dragged and let go: drop(x, y) is told where.
export function thing(key, x, y, r, draw, { tap, drop, s = 1 } = {}) {
  const h = homes[key] ??= { x, y, born: time }, mine = held?.key === key && held.far;
  if (mine) { h.x = held.x; h.y = held.y - 14; } else { h.x += (x - h.x) * 0.25; h.y += (y - h.y) * 0.25; }
  const u = boing(clamp((time - h.born) / 0.3, 0.01, 1)), p = pressed?.key === key ? Math.max(0, 1 - (time - pressed.t) / 0.22) : 0;
  const paint = () => at(h.x, h.y, u * s * (mine ? 1.12 : 1) * (1 - Math.sin(p * Math.PI) * 0.12), draw);
  if (mine) late2.push(paint); else paint();
  if (tap || drop) hits.push({ x, y, r: Math.max(r, 30), tap, drop, key });
}
let late2 = []; // things in the hand are drawn on top
export const drag = () => held?.far ? held : null;

/* ---------- Little celebrations ---------- */
const CONFETTI = ['#e4695a', '#f9d976', '#4fa3a5', '#b79ad9', '#f0a13c', '#fff3d8'];
export const burst = (x, y, n, make) => { for (let i = 0; i < n && bits.length < 160; i++) bits.push({ x, y, vx: 0, vy: 0, g: 0, life: 1, t: 0, rot: rnd(0, 6), vr: rnd(-4, 4), s: 6, kind: 'dot', color: '#fff', ...make(i) }); };
export const confetti = (x = W / 2, y = H * 0.4, n = 30) => burst(x, y, calm() ? 8 : n, i => ({ vx: rnd(-170, 170), vy: rnd(-330, -90), g: 420, life: rnd(1.2, 2), kind: 'paper', color: CONFETTI[i % 6], s: rnd(5, 9) }));
export const stars = (x, y, n = 8) => burst(x, y, n, i => ({ vx: Math.cos(i * TAU / n) * 90, vy: Math.sin(i * TAU / n) * 90, life: 0.7, kind: 'star', color: '#ffe27a', s: 8 }));
function drawBit(p) {
  c.save(); c.globalAlpha = Math.min(1, (1 - p.t / p.life) * 3); c.translate(p.x, p.y); c.fillStyle = p.color;
  if (p.kind === 'dot') { c.beginPath(); c.arc(0, 0, p.s, 0, TAU); c.fill(); }
  else if (p.kind === 'star') { c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = p.s * (i % 2 ? 0.35 : 1.4); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.fill(); }
  else { c.rotate(p.rot); c.scale(1, Math.cos(p.rot * 2)); c.fillRect(-p.s, -p.s * 0.6, p.s * 2, p.s * 1.2); }
  c.restore();
}

/* ---------- A frame ---------- */
export function begin() { hits = []; late2 = []; c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0); }
export function finish(showWords = true) {
  late2.forEach(f => f()); bits.forEach(drawBit);
  if (caption && save.words && showWords) {
    const size = 17 * z, w = wide ? tray.x - safe[3] - 20 : W - 20, x = wide ? (tray.x + safe[3]) / 2 : W / 2; c.font = `800 ${size}px Grandstander, system-ui, sans-serif`;
    const long = c.measureText(caption.text).width, two = long > w - 24, bw = Math.min(w, long + 28), bh = (two ? 44 : 30) * z, y = H - safe[2] - 6 * z - bh / 2;
    paper(c, '#fff8ea', box(x - bw / 2, y - bh / 2, bw, bh, 14), { shadow: 2 }); words(caption.text, x, y + 1, w - 24, two ? size * 0.93 : size, '#4a2a50');
  }
  const a = asking; if (a?.hint && !held && (a.help ? idle > 1.5 : a.repeats > 1 || (a.repeats && idle > 3))) { const p = a.hint(); if (p) at(p.x + 6, p.y + 8 + Math.abs(Math.sin(time * 3)) * 12, 1, () => drawHand(c)); }
}
export const picture = (w, h, fn) => { const k = document.createElement('canvas'), was = c; k.width = w; k.height = h; c = k.getContext('2d'); fn(c); c = was; return k; };

/* ---------- Touch: one finger at a time ---------- */
let finger = null, listen = {};
export const onTouch = o => { listen = o; };
const spot = e => [e.clientX / scale, e.clientY / scale];
export function down(x, y) {
  idle = 0; setSide(x / W * 2 - 1); if (listen.down?.(x, y)) return;
  // The nearest of the things under the finger, so that neighbours with generous edges don't steal each other's taps.
  const h = hits.filter(h => Math.hypot(x - h.x, y - h.y) < h.r).sort((a, b) => Math.hypot(x - a.x, y - a.y) / a.r - Math.hypot(x - b.x, y - b.y) / b.r)[0]; if (!h) return;
  pressed = { key: h.key, t: time }; if (h.drop) held = { key: h.key, x, y, x0: x, y0: y, far: false, h }; else h.tap?.(x, y);
}
export function moved(x, y) { idle = 0; listen.move?.(x, y); if (held) { held.x = x; held.y = y; if (Math.hypot(x - held.x0, y - held.y0) > 14) held.far = true; } }
export function up() { listen.up?.(); const q = held; held = null; if (!q) return; if (q.far) q.h.drop(q.x, q.y); else q.h.tap?.(q.x, q.y); }
canvas.addEventListener('pointerdown', e => { unlock(); warm(); if (finger !== null) return; finger = e.pointerId; try { canvas.setPointerCapture(finger); } catch {} down(...spot(e)); });
canvas.addEventListener('pointermove', e => { if (e.pointerId === finger) moved(...spot(e)); });
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { if (e.pointerId === finger) { finger = null; up(); unlock(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) { finger = null; held = null; listen.up?.(); } });
addEventListener('contextmenu', e => e.preventDefault());
export function slower(ms) { if (ms > 26 && ms < 200) late++; else late = Math.max(0, late - 1); if (late > 60 && sharp > 1.2) { late = 0; sharp = Math.min(sharp, devicePixelRatio || 1) - 0.3; layout(); } }
export const setQuick = n => { quick = n; };
export const probe = () => ({ hits, asking, held, stage, tray, W, H, scale });
export { play, paper, shapes, mix, shade, TAU };
