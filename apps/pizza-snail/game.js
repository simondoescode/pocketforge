import { FOODS, DOUGHS, INNER, OVEN, paper, shapes, mix, shade, reach, doughPath, drawFood, drawPiece, drawPizza, drawPlace, placeLayers, drawLayers, drawTable, drawHand, gift, PAINTS, paintPot } from './art.js';
import { VISITORS, drawVisitor, drawSnail, paw, raised, eye, lips, blush, lids } from './cast.js';
import { play, unlock, setOn, isOn, setScene, setSide, setNight, beatNow, rehearse } from './sound.js';

const { circ, box, poly } = shapes, TAU = Math.PI * 2;
const canvas = document.getElementById('game'), screen = canvas.getContext('2d');
let c = screen; // everything draws to c, which is swapped for a moment when a picture is needed
const DEBUG = new URLSearchParams(location.search).has('debug');
const SAUCES = [['tomato', '#d9482f'], ['pesto', '#6f9e3f'], ['squash', '#f0a030']];
const MAX_PICKS = 4, MAX_BITS = 60, MAX_CHEESE = 60, CUTS = 3;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
const ease = k => 1 - (1 - k) ** 3;
const back = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;

/* ---------- Saved progress ---------- */
const KEY = 'pizza-snail';
let save = { gifts: {}, off: {}, paints: {}, paint: '', seen: {}, photos: [], music: true, sound: true, calm: false, buzz: true };
try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY)) }; } catch {}
// If the device is short of room, the oldest photos go first, so presents are never lost.
const buzz = ms => { if (save.buzz) navigator.vibrate?.(ms); };
const store = () => { for (;;) { try { return localStorage.setItem(KEY, JSON.stringify(save)); } catch { if (!save.photos.length) return; save.photos.pop(); } } };
// Older tablets don't know rounded boxes.
CanvasRenderingContext2D.prototype.roundRect ??= function (x, y, w, h, r = 0) { r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };
if (save.muted) { save.music = save.sound = false; } delete save.muted;
setOn('music', save.music); setOn('sound', save.sound);

/* ---------- Layout: the short side is 400 units on phones, up to 600 on tablets. U is how much roomier than a phone it is ---------- */
let W = 400, H = 800, U = 1, scale = 1, dpr = 1, wide = false, st = 0, sb = 0, sl = 0, sr = 0, edge = 0, tray, spot;
let sharp = 2, late = 0; // the sharpest picture this device can draw smoothly
function layout() {
  const cs = getComputedStyle(document.documentElement), inset = n => parseFloat(cs.getPropertyValue(n)) || 0;
  dpr = Math.min(window.devicePixelRatio || 1, sharp);
  const w = innerWidth, h = innerHeight;
  const short = clamp(Math.min(w, h) / 1.35, 400, 600); U = short / 400;
  scale = Math.min(w, h) / short; W = w / scale; H = h / scale; wide = W > H;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  [st, sb, sl, sr] = ['--st', '--sb', '--sl', '--sr'].map(n => inset(n) / scale);
  edge = wide ? 0 : st + 80 * Math.min(U, 1.2);
  if (wide) {
    const tw = 172 * traySize(); tray = { x: W - tw - sr, y: 0, w: tw + sr, h: H };
    spot = { x: sl + (tray.x - sl) / 2, y: H / 2 + 8, r: Math.min((tray.x - sl) * 0.4, H * 0.42) };
  } else {
    const th = 122 * traySize(); tray = { x: 0, y: H - th - sb, w: W, h: th + sb };
    const room = tray.y - edge - 64;
    spot = { x: W / 2, y: edge + 6 + room / 2, r: Math.min(W * 0.43, room / 2.24) };
  }
  views = {}; keys = {}; trans = null;
}
const traySize = () => Math.min(U, 1.25);
const nextSpot = () => wide ? [(usesTray() ? tray.x : W - sr) - 50, H - 50 - sb] : [W - 50, tray.y - 48];
// Where the nth thing in the tray goes, and how big it can be.
function slot(i, n) {
  const z = traySize();
  if (wide) {
    const cols = n > 4 ? 2 : 1, rows = Math.ceil(n / cols), gap = Math.min(92 * z, (H - 40) / rows);
    return { x: tray.x + 86 * z + (cols > 1 ? (i % 2 ? 40 : -40) * z : 0), y: H / 2 + (Math.floor(i / cols) - (rows - 1) / 2) * gap, r: (cols > 1 ? 36 : 40) * z };
  }
  const gap = Math.min(96 * z, (W - 12) / n); return { x: W / 2 + (i - (n - 1) / 2) * gap, y: tray.y + 60 * z, r: Math.min(42 * z, gap / 2 - 3) };
}

/* ---------- Clock, tweens, particles ---------- */
// People who ask for less motion, on the device or in the grown-ups' panel, get no shaking, flashes, tilting or slow motion.
const steady = matchMedia('(prefers-reduced-motion: reduce)'); let still = steady.matches || save.calm;
let time = 0, idle = 0, tweens = [], bits = [], hits = [], shake = 0;
const tween = (dur, step, done) => tweens.push({ t: 0, dur, step, done });
const after = (dur, fn) => tween(dur, null, fn);
function burst(x, y, n, make) { for (let i = 0; i < n && bits.length < 220; i++) bits.push({ x, y, vx: 0, vy: 0, g: 0, life: 1, t: 0, rot: rnd(0, 6), vr: rnd(-5, 5), s: 6, ...make(i) }); }
const CONFETTI = ['#e4695a', '#f9d976', '#4fa3a5', '#b79ad9', '#f0a13c', '#fff3d8'];
const confetti = (x, y, n = 36) => burst(x, y, n, i => ({ vx: rnd(-190, 190), vy: rnd(-360, -90), g: 480, life: rnd(1, 1.8), kind: i % 5 === 0 ? 'heart' : i % 5 === 1 ? 'spark' : 'paper', color: CONFETTI[i % 6], s: rnd(5, 9) }));
const puff = (x, y, color = '#fff8ea', n = 10) => burst(x, y, n, () => { const a = rnd(0, TAU), v = rnd(30, 120); return { vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5, kind: 'dot', color, s: rnd(4, 9) }; });
function drawBit(p) {
  c.save(); c.globalAlpha = Math.min(1, (1 - p.t / p.life) * 3); c.translate(p.x, p.y);
  if (p.kind === 'dot') { c.fillStyle = p.color; c.beginPath(); c.arc(0, 0, p.s * (1 + p.t / p.life * 0.5), 0, TAU); c.fill(); }
  else if (p.kind === 'spark') { const k = 1 - p.t / p.life; c.rotate(p.rot * 0.4); c.scale(p.s * k, p.s * k); c.fillStyle = p.color; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? 0.3 : 1.5; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.fill(); }
  else if (p.kind === 'flash') { const u = p.t / p.life, r = p.s * (0.5 + u), q = c.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, `rgba(255,250,215,${0.75 * (1 - u)})`); q.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = q; c.fillRect(-r, -r, r * 2, r * 2); }
  else if (p.kind === 'steam') { const u = p.t / p.life; c.globalAlpha = Math.sin(u * Math.PI) * 0.35; c.fillStyle = '#fff'; c.beginPath(); c.arc(Math.sin(u * 5 + p.rot) * 7, 0, p.s * (0.7 + u), 0, TAU); c.fill(); }
  else if (p.kind === 'bubble') { c.strokeStyle = 'rgba(255,255,255,.95)'; c.fillStyle = 'rgba(150,215,235,.45)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, p.s, 0, TAU); c.fill(); c.stroke(); }
  else if (p.kind === 'popcorn') { c.rotate(p.rot); paper(c, '#fff8ea', c => { circ(-5, 0, 7)(c); circ(5, -2, 7)(c); circ(1, 6, 6)(c); }, { edge: 0, shadow: 1.5 }); paper(c, '#f6cf45', circ(0, 1, 3), { shadow: 0, edge: 0 }); }
  else if (p.kind === 'heart') { c.rotate(p.rot * 0.1); c.scale(p.s / 7, p.s / 7); heart('#e4506a'); }
  else { const f = Math.cos(p.rot * 2); c.rotate(p.rot); c.scale(1, f); c.fillStyle = f > 0 ? p.color : mix(p.color, '#4b1f63', 0.25); c.fillRect(-p.s, -p.s * 0.6, p.s * 2, p.s * 1.2); }
  c.restore();
}
function heart(color) { paper(c, color, c => { c.moveTo(0, 9); c.bezierCurveTo(-16, -3, -8, -14, 0, -5); c.bezierCurveTo(8, -14, 16, -3, 0, 9); }, { shadow: 1.5 }); }

// Light rays turning slowly behind something special.
function rays(x, y, R, k) {
  if (k <= 0.01) return; c.save(); c.translate(x, y); const q = c.createRadialGradient(0, 0, 0, 0, 0, R); q.addColorStop(0, `rgba(255,244,190,${0.95 * k})`); q.addColorStop(0.35, `rgba(255,226,130,${0.45 * k})`); q.addColorStop(1, 'rgba(255,220,120,0)'); c.fillStyle = q;
  for (const [n, sp, w] of [[9, 0.25, 0.17], [7, -0.18, 0.12]]) { c.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU + time * sp; c.moveTo(0, 0); c.lineTo(Math.cos(a - w) * R, Math.sin(a - w) * R); c.lineTo(Math.cos(a + w) * R, Math.sin(a + w) * R); } c.fill(); }
  c.beginPath(); c.arc(0, 0, R * 0.45, 0, TAU); c.fill(); c.restore();
}
// A gleam that sweeps across the pizza when a step is finished. Drawn in the pizza's own units.
let gleam = -9, slow = 0, rips = [];
function shine(shape) { const k = (time - gleam) / 0.7; if (k < 0 || k > 1) return; c.save(); c.beginPath(); doughPath(shape, 100)(c); c.clip(); c.rotate(0.45); const x = -150 + 300 * k, q = c.createLinearGradient(x - 38, 0, x + 38, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.5, 'rgba(255,255,255,.75)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(-160, -160, 320, 320); c.restore(); }

let born = {}, pressed = null;
// The side and the top of a button, drawn once for each colour and size.
let keys = {};
function keyParts(color, r, square, d) {
  const id = color + r.toFixed(1) + square; if (keys[id]) return keys[id];
  const z = canvas.width / W * 1.1, m = r + 14, face = q => square ? box(-r, -r + q, r * 2, r * 2, r * 0.42) : circ(0, q, r);
  const make = fn => { const k = document.createElement('canvas'); k.width = k.height = Math.ceil(m * 2 * z); const x = k.getContext('2d'); x.scale(z, z); x.translate(m, m); fn(x); return k; };
  return keys[id] = [make(x => paper(x, shade(color, 1.9), face(d * 0.5), { shadow: 4, edge: 0 })), make(x => { paper(x, color, face(0), { shadow: 0, edge: 0.45 }); x.beginPath(); face(0)(x); x.clip(); x.fillStyle = 'rgba(255,255,255,.2)'; x.beginPath(); x.ellipse(0, -r * 0.82, r * 1.05, r * 0.5, 0, 0, TAU); x.fill(); })];
}
/* ---------- Buttons. Drawn fresh each frame, and the drawing registers the touch area ---------- */
function button(x, y, r, color, draw, tap, { pulse = 0, square = false, key = Math.round(x / 9) + ':' + Math.round(y / 9) } = {}) {
  // New buttons pop in one after another, and squash when pressed.
  if (!born[key]) { born[key] = Math.max(time, (born.last || 0) + 0.035); born.last = born[key]; }
  const age = time - born[key], hit = pressed && pressed.key === key ? Math.max(0, 1 - (time - pressed.t) / 0.22) : 0;
  const k = Math.max(0.01, back(clamp(age / 0.32, 0, 1))) * (1 + pulse * 0.07 * Math.max(0, Math.cos(beatNow(time) * TAU)) - Math.sin(hit * Math.PI) * 0.14);
  c.save(); c.translate(x, y); c.scale(k, k);
  if (color) { // a thick key: the top sinks onto its side when pressed
    const d = Math.min(6, r * 0.16), down = Math.sin(Math.min(1, hit * 1.3) * Math.PI / 2) * d * 0.8, [side, top] = keyParts(color, r, square, d), m = r + 14;
    c.drawImage(side, -m, -m, m * 2, m * 2); c.translate(0, -d * 0.5 + down); c.drawImage(top, -m, -m, m * 2, m * 2);
  }
  draw(r); c.restore();
  hits.push({ x, y, r: Math.max(r + 5, 30), tap, key });
}
const arrow = r => paper(c, '#fff8ea', poly(-r * 0.32, -r * 0.5, r * 0.55, 0, -r * 0.32, r * 0.5), { shadow: 2 });
const halo = (x, y) => { const u = (beatNow(time) / 2 % 1 + 1) % 1; c.strokeStyle = `rgba(255,255,255,${0.6 * (1 - u)})`; c.lineWidth = 5 * (1 - u) + 1; c.beginPath(); c.arc(x, y, 38 + u * 24, 0, TAU); c.stroke(); };
function nextButton(tap) { const [x, y] = nextSpot(); halo(x, y); button(x, y, 38, '#3f9b62', arrow, () => { play.pop(); tap(); }, { pulse: 1 }); }
let homeArmed = -9;
function corner() {
  const armed = time - homeArmed < 3, x = 38 + sl, y = 40 + st;
  // Two taps to leave, so a stray palm doesn't lose the pizza.
  if (stage === 'home') button(x + 6, y + 6, 32, '#b79ad9', r => bookIcon(r), () => { play.pop(); go('book'); }, { pulse: save.fresh ? 1 : 0 });
  else button(x + (armed ? 8 : 0), y + (armed ? 8 : 0), armed ? 36 : 25, armed ? '#e4695a' : '#fff3d8', r => { const k = r / 25, col = armed ? '#fff8ea' : '#7d5a3c'; c.scale(k, k); paper(c, col, poly(-14, 0, 0, -13, 14, 0), { shadow: 0 }); paper(c, col, c => { c.rect(-9, 0, 18, 11); }, { shadow: 0, edge: 0 }); }, () => { play.tap(); if (armed || stage === 'book') go('home'); else homeArmed = time; }, { pulse: armed ? 1 : 0 });
  const X = W - 38 - (wide && usesTray() ? tray.w : sr), quiet = !isOn('music') && !isOn('sound'), ink = off => off ? '#c9a58f' : '#7d5a3c', slash = off => { if (off) { c.strokeStyle = '#e4695a'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-14, 14); c.lineTo(14, -14); c.stroke(); } };
  const speaker = off => { paper(c, ink(off), poly(-14, -5, -7, -5, 1, -12, 1, 12, -7, 5, -14, 5), { shadow: 0, edge: 0 }); c.strokeStyle = ink(off); c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.arc(2, 0, 7, -0.8, 0.8); c.moveTo(11, -9); c.arc(2, 0, 13, -0.75, 0.75); c.stroke(); slash(off); };
  const note = off => { c.strokeStyle = ink(off); c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-5, 9); c.lineTo(-5, -10); c.lineTo(11, -13); c.lineTo(11, 6); c.stroke(); for (const [x, y] of [[-9, 9], [7, 6]]) paper(c, ink(off), shapes.ell(x, y, 5.5, 4.5, -0.4), { shadow: 0, edge: 0 }); slash(off); };
  button(X, y, 25, '#fff3d8', () => speaker(quiet), () => { play.tap(); panel = time - panel < 6 ? -9 : time; });
  if (time - panel < 6) [['music', note], ['sound', speaker]].forEach(([kind, icon], i) => button(X, y + 64 + i * 62, 27, isOn(kind) ? '#f9d976' : '#fff3d8', () => icon(!isOn(kind)), () => { panel = time; save[kind] = !isOn(kind); setOn(kind, save[kind]); store(); play.tap(); }, { key: kind }));
  if (time - panel < 6 && stage === 'home') { // held down, so it takes a grown-up
    const y2 = y + 188; button(X, y2, 27, '#d8c8e6', gearIcon, () => { panel = time; gear = 0.01; play.tap(); }, { key: 'gear' });
    if (gear) { c.strokeStyle = '#f9d976'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.arc(X, y2, 35, -Math.PI / 2, -Math.PI / 2 + TAU * gear); c.stroke(); }
  }
}
let gear = 0; // how far the grown-ups' button has been held, from 0 to 1
function gearIcon() { paper(c, '#7d5a3c', c => { for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, q = i % 4 < 2 ? 15 : 11; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); }, { shadow: 0, edge: 0 }); paper(c, '#d8c8e6', circ(0, 0, 5), { shadow: 0, edge: 0 }); }
let panel = -9; // when the sound switches were last opened
const usesTray = () => ['dough', 'sauce', 'top'].includes(stage);
function drawTray() { paper(c, '#fff3d8', wide ? box(tray.x, -20, tray.w + 20, H + 40, 26) : box(-10, tray.y, W + 20, tray.h + 30, 26), { shadow: -5 }); }
function text(s, x, y, size, color = '#4a2a50', align = 'center') { c.font = `800 ${size}px Grandstander, system-ui, sans-serif`; c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(s, x, y); }

// A name that can be read on any scenery.
function label(s, x, y, size) { c.font = `800 ${size}px Grandstander, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = size * 0.3; c.strokeStyle = '#fff8ea'; c.strokeText(s, x, y); text(s, x, y, size); }

/* ---------- The pizza being made ---------- */
let stage = 'home', v = VISITORS[0], pizza, g = {}; // g holds whatever the current stage needs
function newPizza() { const s = document.createElement('canvas'); s.width = s.height = 400; const rim = document.createElement('canvas'); rim.width = rim.height = 400; return { shape: 'round', sauce: s, rim, bits: [], baked: 0, picks: [], cells: new Set() }; }
const toPizza = (x, y) => [(x - spot.x) / spot.r * 100, (y - spot.y) / spot.r * 100];
function pullInside(x, y, edge = 0.78) { const a = Math.atan2(y, x), d = Math.hypot(x, y), m = 100 * INNER * edge * reach(pizza.shape, a); return d > m ? [Math.cos(a) * m, Math.sin(a) * m] : [x, y]; }
const sauceCells = shape => { const n = []; for (let y = -90; y <= 90; y += 18) for (let x = -90; x <= 90; x += 18) if (Math.hypot(x, y) < 100 * INNER * reach(shape, Math.atan2(y, x)) - 4) n.push([x, y]); return n; };
function atPizza(fn) { c.save(); c.translate(spot.x, spot.y); c.scale(spot.r / 100, spot.r / 100); fn(); c.restore(); }
// Wood grain across the current clip, from -r to r.
function grain(r, n = 15) { c.lineCap = 'round'; for (let i = 0; i < n; i++) { const y = r * (-0.94 + i * 1.9 / n); c.strokeStyle = i % 3 ? 'rgba(120,65,30,.16)' : 'rgba(255,230,180,.2)'; c.lineWidth = r * (0.018 + i % 2 * 0.013); c.beginPath(); c.moveTo(-r * 1.05, y); c.bezierCurveTo(-r * 0.36, y + r * 0.08 * Math.sin(i * 1.7), r * 0.36, y - r * 0.08 * Math.cos(i), r * 1.05, y + r * 0.03); c.stroke(); } }
// The long-handled paddle that carries a pizza to the oven.
function peel(x, y, r, a = 0) { c.save(); c.translate(x, y); c.rotate(a); const p = c => { c.arc(0, 0, r, Math.PI * 0.6, Math.PI * 2.4); c.lineTo(r * 0.13, r * 1.12); c.lineTo(r * 0.13, r * 2); c.quadraticCurveTo(0, r * 2.16, -r * 0.13, r * 2); c.lineTo(-r * 0.13, r * 1.12); c.closePath(); }; paper(c, '#d9a066', p, { shadow: 7 }); c.beginPath(); p(c); c.clip(); grain(r); c.restore(); }
function board() {
  if (!keys.board) { const k = keys.board = document.createElement('canvas'); k.width = k.height = Math.ceil(spot.r * 2.6 * canvas.width / W); const was = c; c = k.getContext('2d'); c.scale(k.width / 260, k.width / 260); c.translate(130, 130); paintBoard(); c = was; }
  c.drawImage(keys.board, spot.x - spot.r * 1.3, spot.y - spot.r * 1.3, spot.r * 2.6, spot.r * 2.6);
}
// The pizza while toppings land: everything that has settled is kept as one picture, and only the rest is drawn afresh.
function layered() {
  const calm = b => !b.fall && !b.busy, n = pizza.bits.filter(calm).length, size = Math.ceil(spot.r * 2.4 * canvas.width / W); let l = pizza.layer;
  if (!l || l.n !== n || l.img.width !== size) { const img = l && l.img.width === size ? l.img : document.createElement('canvas'); img.width = img.height = size; const x = img.getContext('2d'); x.scale(size / 240, size / 240); x.translate(120, 120); drawPizza(x, { ...pizza, bits: pizza.bits.filter(calm) }); l = pizza.layer = { img, n }; }
  c.drawImage(l.img, -120, -120, 240, 240); for (const b of pizza.bits) if (!calm(b)) { c.save(); c.translate(b.x, b.y - (b.fall || 0)); c.rotate(b.rot); c.scale(b.s, b.s); drawPiece(c, b.id); c.restore(); }
}
function paintBoard() { paper(c, '#a86c43', circ(0, 4, 112), { shadow: 9, edge: 0 }); paper(c, '#cf965e', circ(0, 0, 112), { shadow: 0 }); c.save(); c.beginPath(); c.arc(0, 0, 110, 0, TAU); c.clip(); grain(110); c.restore(); c.strokeStyle = 'rgba(110,55,30,.25)'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 104, 0, TAU); c.stroke(); }

/* ---------- Acting: springs that give the star of the scene weight. Bodies squash from the feet and settle back ---------- */
const ptr = { x: 0, y: 0, t: -9 }; // where the finger last was, so characters can watch it
const actor = {
  reset() { Object.assign(this, { sq: 0, sv: 0, lean: 0, lv: 0, want: 0, y: 0, vy: 0, wind: 0, power: 0, next: 3.5, id: null, beat: -1, dance: false, hello: 0 }); },
  kick(n) { this.sv += n; },
  wiggle() { this.lv += 7; play.wiggle(); },
  // Crouch first, then leap: the wind-up is short so it still feels instant.
  jump(id, power = 520) { if (this.y < 0 || this.wind > 0) return; this.id = id; this.wind = 0.09; this.power = power; this.sv -= 3.2; },
  update(dt) {
    this.hello = Math.max(0, this.hello - dt);
    if (this.wind > 0 && (this.wind -= dt) <= 0) { this.vy = -this.power; this.y = -0.01; this.sv += 7; play.jump(); }
    if (this.y < 0) { this.vy += 2300 * dt; this.y += this.vy * dt; if (this.y >= 0) { this.y = 0; this.sv = -this.vy / 130; play.step(this.id, clamp(this.vy / 500, 0.4, 1)); } }
    this.sv += (-this.sq * 260 - this.sv * 13) * dt; this.sq = clamp(this.sq + this.sv * dt, -0.32, 0.3);
    this.lv += ((this.want - this.lean) * 150 - this.lv * 9) * dt; this.lean = clamp(this.lean + this.lv * dt, -0.5, 0.5);
    const b = Math.floor(beatNow(time)); if (this.dance && b !== this.beat) { this.beat = b; if (this.y >= 0) this.jump(this.id, b % 2 ? 300 : 420); this.lv += b % 2 ? 3 : -3; }
  },
  // Every few seconds a waiting character does something small.
  fidget(dt, id) { this.next -= dt; if (this.next > 0) return; this.next = rnd(4, 7); this.id = id; const what = Math.random(); if (what < 0.35) this.jump(id, 260); else if (what < 0.65) this.wiggle(); else { this.hello = 1.5; play.talk(id, 1, 1.25); } }
};
const breathe = () => Math.cos(beatNow(time) * TAU) * 0.018;
// Eyes follow a finger that moved lately, and otherwise drift about.
function gaze(x, y) { // idle eyes jump between things, as real ones do
  if (time - ptr.t < 2.5) return { look: clamp((ptr.x - x) / 90, -1.2, 1.2), down: clamp((ptr.y - y) / 90, -1, 1.3) };
  const n = Math.floor((time + x) / 1.6), at = m => [Math.sin(m * 12.99) * 0.9, Math.cos(m * 7.23) * 0.5], [a, b] = at(n - 1), [p, q] = at(n), k = ease(clamp((((time + x) / 1.6) % 1) * 12, 0, 1)); return { look: a + (p - a) * k, down: b + (q - b) * k };
}
// The dark patch under somebody's feet. It shrinks and fades as they leave the ground.
function footing(x, y, w, lift = 0) { const k = clamp(1 - lift / 220, 0.25, 1); c.fillStyle = `rgba(45,15,65,${0.13 * k})`; for (const q of [1, 0.76]) { c.beginPath(); c.ellipse(x, y, w * q * k, w * 0.17 * q * k, 0, 0, TAU); c.fill(); } }
// Draw with the actor's squash, lean and height, standing on feet that are `foot` below the middle.
function acted(x, y, s, foot, fn) { const q = actor.sq + breathe(); c.save(); c.translate(x, y + foot * s + actor.y * s); c.rotate(actor.lean * 0.5); c.scale(1 - q * 0.75, 1 + q); c.translate(0, -foot * s); fn(); c.restore(); }
// Loose parts trail behind whatever the body does.
const swing = () => clamp(-actor.lean * 2.4 - actor.lv * 0.07, -1.1, 1.1);
function star1(x, y, s, f = {}) { if (!f.floating) footing(x, y + 93 * s + (f.lift || 0), 78 * s, -actor.y * s + (f.lift || 0)); acted(x, y, s, 92, () => visitorAt(0, 0, s, { ...gaze(x, y), sway: swing(), wave: actor.hello > 0, ...f })); }
function dumpling(x, y, s, f) { footing(x - 5 * s, y + 1, 160 * s, -actor.y * s); acted(x, y, s, 0, () => { c.scale(s, s); drawSnail(c, { t: time, gifts: worn(), paint: save.paint, lights: festive(), lag: -actor.lean * 80 - actor.sv * 2, shell: actor.sq * 3 + Math.sin(beatNow(time) * Math.PI) * 0.25, ...gaze(x + 110 * s, y - 145 * s), ...f }); }); }

// How each visitor arrives. p runs 0 to 1. Returns distance still to go, height, and turn, with a sound for each of `steps`.
const ARRIVE = {
  bramble: { time: 1.5, steps: 5, at: p => ({ x: (1 - p) ** 1.7, y: -Math.abs(Math.sin(p * 9)) * 12 * (1 - p), rot: -((1 - p) ** 1.7) * TAU * 1.5 }) },
  grumbold: { time: 2.1, steps: 4, heavy: true, at: p => { const u = p * 4, i = Math.min(3, Math.floor(u)), f = u - i; return { x: 1 - (i + f * f * (3 - 2 * f)) / 4, y: -Math.sin(f * Math.PI) * 52, rot: Math.sin(f * Math.PI) * -0.1 }; } },
  drizzle: { time: 2, steps: 5, at: p => ({ x: ((1 - p) ** 2) * 0.5, y: -((1 - p) ** 2) * 330 + Math.sin(p * 10) * 12 * (1 - p), rot: Math.sin(p * 8) * 0.12 * (1 - p) }) },
  lint: { time: 1.7, steps: 6, at: p => { const f = (p * 6) % 1; return { x: 1 - p, y: p >= 1 ? 0 : -Math.sin(f * Math.PI) * 38, rot: p >= 1 ? 0 : (0.5 - f) * 0.3 }; } },
  blink: { time: 2, steps: 6, at: p => ({ x: 1 - p, y: -Math.abs(Math.sin(p * 6 * Math.PI)) * 9, rot: Math.sin(p * 6 * Math.PI) * 0.15 }) },
  tatters: { time: 1.8, steps: 3, at: p => { const e = (1 - p) ** 1.6; return { x: e, y: -Math.sin(p * Math.PI) * 130, rot: -e * TAU }; } }
};

function visitorAt(x, y, s, f = {}) { c.save(); c.translate(x, y); c.rotate(f.rot || 0); c.scale(s * (f.sx || 1), s * (f.sy || 1)); drawVisitor(c, f.who || v, { t: time, ...f }); if (f.extra) f.extra(); c.restore(); }
function wish(x, y, s, tail = -1) { // speech bubble with two pictures
  c.save(); c.translate(x, y); c.scale(s, s);
  paper(c, '#fff8ea', c => { c.roundRect(-74, -38, 148, 76, 30); }, { shadow: 4 });
  paper(c, '#fff8ea', poly(tail * 20 - 12, 34, tail * 20 + 12, 34, tail * 42, 58), { shadow: 0, edge: 0 });
  v.likes.forEach((id, i) => { c.save(); c.translate(i ? 33 : -33, 0); const k = 0.56 + 0.04 * Math.sin(time * 4 + i * 2) + (i && g.flip ? 0.3 * Math.max(0, 1 - (time - g.flip) / 0.3) : 0); c.scale(k, k); drawFood(c, id); c.restore(); });
  c.restore();
}

/* ---------- The hungry visitor waits at the table, watching every step ---------- */
const KITCHEN = ['dough', 'sauce', 'pick', 'chop', 'top'];
const peek = { x: null, happy: 0, talk: 0, cool: 0 };
const peekSize = () => wide ? 0.6 * Math.min(U, 1.2) : 0.52 * Math.min(U, 1.2);
const peekGoal = () => wide ? sl + 62 * Math.min(U, 1.2) : stage === 'pick' ? W / 2 - 92 * Math.min(U, 1.2) : W / 2;
const peekY = () => wide ? H - sb - (v.fy + 44) * peekSize() : edge - (v.fy + 30) * peekSize();
function paws(x, y, out, s) { if (v.floats) return; out = Math.min(out, (v.reach || 99) * s); const l = stage === 'eat' && g.fx ? surpriseLook(g.fx, v) : {}, dye = l.tint ? h => mix(h, l.tint, l.tintK) : undefined, up = raised(v.id), k = clamp(1 - up * 1.6, 0, 1); if (k <= 0) return; c.save(); c.globalAlpha *= k; for (const d of [-1, 1]) paw(c, v, x + d * out, y + up * 12, s, d, dye); c.restore(); } // they slip off the table as the arms go up
function peeker() {
  if (wide && stage === 'pick') return; const s = peekSize(), y = peekY(), x = peek.x ?? peekGoal();
  c.save(); if (!wide) { c.beginPath(); c.rect(0, -60, W, edge + 58); c.clip(); }
  star1(x, y, s, { floating: true, hold: 64, brow: peek.happy > 0 ? 1 : 0.2 + 0.3 * Math.sin(time * 0.8), happy: peek.happy > 0, mouth: peek.talk > 0 ? Math.abs(Math.sin(time * 19)) * 0.6 : 0 }); c.restore();
  if (!wide) paws(x, edge - 1, 64 * s, s * 1.1);
  hits.push({ x, y: y + v.fy * s, r: 34 * Math.min(U, 1.2), tap: () => { play.talk(v.id, 2, 1.2); peek.talk = 0.35; actor.jump(v.id, 340); } });
}
function react(yay) { // `yay` when something they love just happened
  if (!yay) return actor.kick(rnd(-1.6, 1.6)); if (peek.cool > 0) return;
  peek.cool = 1.3; peek.happy = 0.9; peek.talk = 0.35; play.talk(v.id, 2, 1.3); actor.jump(v.id, 340);
  burst(peek.x ?? W / 2, wide ? H - 120 : edge - 40, 5, () => ({ vx: rnd(-70, 70), vy: rnd(-120, -50), g: 60, life: 1, kind: 'heart', s: rnd(6, 10), vr: 0 }));
}

/* ---------- Chopping: food is a set of convex pieces, and a cut splits every piece its line crosses ---------- */
// What is inside, what flies out, and how it sounds.
const INSIDE = { tomato: ['#f28a6a', '#e4483b', 'soft'], chilli: ['#f7c9a0', '#d9342f', 'crunch'], onion: ['#f3dcea', '#c987b3', 'crunch'], mushroom: ['#fbefdc', '#d9b08c', 'soft'], pepper: ['#fbe29a', '#f2b52c', 'crunch'], corn: ['#fdf0b8', '#f6cf45', 'crunch'], olive: ['#b7a4c4', '#53405f', 'soft'], broccoli: ['#d3e6a8', '#58a064', 'crunch'], blueberry: ['#c3b6ea', '#4d63b8', 'soft'], fish: ['#f7c1b3', '#6cbccb', 'soft'], spinach: ['#b9e0a5', '#4a9a55', 'leaf'], egg: ['#f5b431', '#fff8ea', 'shell'] };
const area = p => Math.abs(p.reduce((n, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return n + x * b - a * y; }, 0)) / 2;
const girth = p => area(p) / p.reduce((n, q, i) => n + Math.hypot(q[0] - p[(i + 1) % p.length][0], q[1] - p[(i + 1) % p.length][1]), 0); // small for slivers
const centre = p => p.reduce((m, q) => [m[0] + q[0] / p.length, m[1] + q[1] / p.length], [0, 0]);
// Split a convex shape along the line through (x, y) with normal (nx, ny).
function split(poly, x, y, nx, ny) {
  const a = [], b = [];
  poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], d = (p[0] - x) * nx + (p[1] - y) * ny, e = (q[0] - x) * nx + (q[1] - y) * ny;
    (d >= 0 ? a : b).push(p); if (d * e < 0) { const t = d / (d - e), m = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; a.push(m); b.push(m); } });
  return [a, b];
}
// A picture of one piece, with the inside showing along its cut edges. null if there is no food in it.
function piecePicture(id, poly) {
  const k = document.createElement('canvas'); k.width = k.height = 320; const x = k.getContext('2d', { willReadFrequently: true }), path = () => { x.beginPath(); poly.forEach(([a, b]) => x.lineTo(a, b)); x.closePath(); };
  x.translate(160, 160); x.scale(2.4, 2.4); x.save(); path(); x.clip(); drawFood(x, id); x.restore();
  x.globalCompositeOperation = 'source-atop'; path(); x.lineJoin = 'round'; x.strokeStyle = INSIDE[id][0]; x.lineWidth = Math.min(10, girth(poly) * 1.2); x.stroke();
  const d = x.getImageData(0, 0, 320, 320).data; let n = 0; for (let i = 3; i < d.length; i += 64) if (d[i] > 200) n++;
  return n > 25 ? k : null;
}
const wholePiece = id => ({ poly: [[-64, -64], [64, -64], [64, 64], [-64, 64]], pic: piecePicture(id, [[-64, -64], [64, -64], [64, 64], [-64, 64]]), x: 0, y: 0, vx: 0, vy: 0, rot: 0, vr: 0 });

/* ---------- Surprises: what each topping, and each pair, does to whoever eats it. q is where they stand ---------- */
const COMBOS = [['chilli', 'corn'], ['blueberry', 'spinach'], ['mushroom', 'egg'], ['fish', 'onion'], ['tomato', 'olive'], ['pepper', 'broccoli'], ['chilli', 'fish'], ['mushroom', 'blueberry']];
// Would adding this topping to the ones picked make a pair nobody has seen yet?
const found = () => [...FOODS, ...COMBOS.map(p => p.join('+'))].filter(id => save.seen[id]).length;
const mystery = id => pizza.picks.length < MAX_PICKS && COMBOS.some(p => !save.seen[p.join('+')] && p.includes(id) && pizza.picks.includes(p[p[0] === id ? 1 : 0]));
function surpriseBits(dt, f, q) {
  const v = q.who, k = f.k, my = q.y + (v.fy + 16) * q.s, top = q.y + v.top * q.s, p = n => Math.random() < dt * n;
  if (f.id === 'chilli' && k < 0.65) burst(q.x, my, 2, () => ({ vx: rnd(-70, 70), vy: rnd(150, 330), life: rnd(0.35, 0.6), kind: 'dot', color: ['#e4483b', '#f59a34', '#ffe07a'][Math.floor(rnd(0, 3))], s: rnd(8, 17) }));
  if (f.id === 'onion' && k < 0.8 && p(30)) burst(q.x, q.y + v.fy * q.s, 2, i => ({ x: q.x + (i ? 1 : -1) * v.ex * q.s, vx: (i ? 1 : -1) * rnd(60, 150), vy: rnd(-200, -110), g: 620, life: 0.9, kind: 'dot', color: '#7cc7ea', s: rnd(4, 8) }));
  if (f.id === 'corn' && k < 0.75 && p(16)) { burst(q.x, top, 1, () => ({ vx: rnd(-170, 170), vy: rnd(-330, -180), g: 560, life: 1.5, kind: 'popcorn' })); }
  if (f.id === 'fish' && k < 0.8 && p(14)) burst(q.x, my, 1, () => ({ vx: rnd(-60, 60), vy: rnd(-130, -60), life: 1.5, kind: 'bubble', s: rnd(6, 17) }));
  if (f.id === 'tomato' && p(14)) burst(q.x + rnd(-80, 80), q.y, 1, () => ({ vx: rnd(-20, 20), vy: rnd(-130, -70), life: 1.1, kind: 'heart', s: rnd(6, 11), vr: 0 }));
  if (f.id === 'chilli+corn' && k > 0.12 && k < 0.8) {
    burst(q.x, top, 3, () => ({ vx: rnd(-80, 80), vy: rnd(-420, -220), g: 260, life: rnd(0.5, 0.9), kind: 'dot', color: ['#e4483b', '#f59a34', '#ffe07a'][Math.floor(rnd(0, 3))], s: rnd(8, 18) }));
    if (p(26)) burst(q.x, top, 1, () => ({ vx: rnd(-230, 230), vy: rnd(-460, -260), g: 520, life: 2, kind: 'popcorn' }));
  }
  if (f.id === 'chilli+fish' && k < 0.85 && p(26)) burst(q.x + (f.dx || 0) * q.s, top + 40 * q.s, 2, i => ({ x: q.x + (f.dx || 0) * q.s + (i ? 1 : -1) * 48 * q.s, vx: (i ? 1 : -1) * rnd(60, 130), vy: rnd(-150, -70), life: 0.9, kind: 'dot', color: '#ffffff', s: rnd(8, 15) }));
  if (f.id === 'fish+onion' && k < 0.85 && p(12)) burst(q.x, my, 1, () => ({ vx: rnd(-70, 70), vy: rnd(-130, -60), life: 1.5, kind: 'bubble', s: rnd(6, 15) }));
  if (f.id === 'pepper+broccoli' && p(9)) burst(q.x + rnd(-110, 110) * q.s, top - 30, 1, () => ({ vx: 0, vy: rnd(60, 110), life: 1.4, kind: 'paper', color: CONFETTI[Math.floor(rnd(0, 6))], s: 6 }));
}
function surpriseLook(f, v) { // how a surprise changes the visitor
  if (!f) return {}; const k = f.k, hill = Math.sin(clamp(k, 0, 1) * Math.PI), hold = clamp(Math.min(k * 6, (1 - k) * 6), 0, 1), id = f.id;
  const grow = fn => ({ extra: () => { c.save(); c.translate(0, v.top + 6); fn(back(clamp(k * 3.5, 0, 1)) * clamp((1 - k) * 8, 0, 1)); c.restore(); } });
  if (id === 'tomato') return { rot: ease(k) * TAU * 2, happy: true };
  if (id === 'chilli') return { tint: '#e4483b', tintK: hold * 0.6, mouth: k < 0.7 ? 1 : 0.3, eyes: 1.15 };
  if (id === 'onion') return { mouth: 0.6 * hold, sy: 1 + Math.sin(time * 20) * 0.02 };
  if (id === 'mushroom') return { sx: 1 + hold * 0.32, sy: 1 + hold * 0.38 + Math.sin(k * 30) * 0.05 * hold, mouth: 0.4 };
  if (id === 'pepper') return { tint: ['#e4483b', '#f0a13c', '#f9d976', '#58a064', '#4d8fc4', '#a24a86'][Math.floor(k * 18) % 6], tintK: hold * 0.65, happy: true, dy: -Math.abs(Math.sin(k * 16)) * 14 };
  if (id === 'corn') return { sy: 1 + Math.sin(time * 34) * 0.05 * hold, mouth: 0.6, eyes: 1.2, down: -0.6 };
  if (id === 'olive') return { eyes: 1 + hold * 1.1, look: Math.sin(k * 22), mouth: 0.25 };
  if (id === 'broccoli') return { ...grow(s => { c.scale(s, s); c.translate(0, -38); drawFood(c, 'broccoli'); }), down: -1, mouth: 0.5, eyes: 1.22 };
  if (id === 'blueberry') return { tint: '#4d63b8', tintK: hold * 0.75, sx: 1 + hold * 0.42, sy: 1 - hold * 0.04, mouth: 0.2, rot: Math.sin(k * 20) * 0.1 * hold };
  if (id === 'fish') return { mouth: 0.3 + 0.3 * Math.sin(k * 40), look: Math.sin(k * 9) };
  if (id === 'spinach') return { dy: -hill * 70, rot: Math.sin(k * 12) * 0.12, happy: true };
  if (id === 'egg') return { ...grow(s => { c.scale(s * 0.85, s * 0.85); c.translate(0, -34); if (k < 0.32) { c.rotate(Math.sin(k * 90) * 0.12); drawFood(c, 'egg'); } else chick(k); }), down: -1, mouth: 0.5, eyes: 1.22 };
  if (id === 'chilli+corn') return { tint: '#e4483b', tintK: hold * 0.6, mouth: 0.9 * hold, eyes: 1.2, rot: Math.sin(time * 45) * 0.04 * hold };
  if (id === 'blueberry+spinach') return { tint: '#4d63b8', tintK: hold * 0.7, sx: 1 + hold * 0.45, sy: 1 + hold * 0.12, dy: -hill * 60, dx: Math.sin(k * 11) * 34 * hold, rot: Math.sin(k * 11) * 0.12 * hold, happy: true,
    extra: () => { c.globalAlpha = hold; c.strokeStyle = '#fff8ea'; c.lineWidth = 3; c.beginPath(); for (let y = 0; y <= 80; y += 5) c.lineTo(Math.sin(y / 12 + time * 4) * 6 * (y / 80), 86 + y); c.stroke(); c.globalAlpha = 1; } };
  if (id === 'mushroom+egg') return { rot: Math.sin(k * 26) * 0.16 * hold, dy: -Math.abs(Math.sin(k * 26)) * 12 * hold, happy: true };
  if (id === 'fish+onion') return { dy: Math.sin(k * 20) * 8 * hold - 14 * hold, rot: Math.sin(k * 14) * 0.13 * hold, mouth: 0.3 + 0.2 * Math.sin(k * 30), eyes: 1.15 };
  if (id === 'tomato+olive') return { look: Math.sin(time * 6), down: -1, mouth: 0.25, dy: -Math.abs(Math.sin(time * 6)) * 5, extra: () => { c.save(); c.translate(0, v.fy + 7); c.scale(hold, hold); paper(c, '#e4483b', circ(0, 0, 12), { shadow: 2 }); c.restore(); } };
  if (id === 'pepper+broccoli') return { happy: true, dy: -Math.abs(Math.sin(k * 18)) * 16 * hold };
  if (id === 'chilli+fish') return { dx: f.dx = Math.sin(k * TAU) * 58, tint: '#e4695a', tintK: hold * 0.35, mouth: 0.6 * hold, sy: 1 + Math.sin(time * 26) * 0.06 * hold, sx: 1 - Math.sin(time * 26) * 0.05 * hold };
  if (id === 'mushroom+blueberry') return { sx: 1 - hold * 0.48, sy: 1 - hold * 0.48, dy: hold * 44 - Math.abs(Math.sin(k * 20)) * 26 * hold, happy: true };
  return { sx: 1 + Math.sin(k * 40) * 0.08 * (1 - k), sy: 1 - Math.sin(k * 40) * 0.08 * (1 - k), happy: k > 0.3, mouth: 0 };
    }
function surpriseBehind(f, q) {
  if (!f) return; const v = q.who, k = f.k, hold = clamp(Math.min(k * 5, (1 - k) * 6), 0, 1);
  c.save(); c.translate(q.x, q.y); c.scale(q.s, q.s);
  if (f.id === 'pepper+broccoli') {
    c.lineCap = 'butt'; ['#e4483b', '#f0a13c', '#f9d976', '#58a064', '#4d8fc4', '#a24a86'].forEach((col, i) => { c.strokeStyle = col; c.lineWidth = 12; c.globalAlpha = clamp((1 - k) * 6, 0, 1); c.beginPath(); c.arc(0, 40, 150 - i * 11, Math.PI, Math.PI + Math.PI * ease(clamp(k * 2.5, 0, 1))); c.stroke(); }); c.globalAlpha = 1;
    for (const [x, d] of [[-118, 0], [118, 0.1], [-82, 0.2], [82, 0.28]]) { const g = back(clamp((k - d) * 4, 0.001, 1)) * hold; c.save(); c.translate(x, 92); c.scale(g * 0.75, g * 0.75); c.translate(0, -44); drawFood(c, 'broccoli'); c.restore(); }
  }
  if (f.id === 'mushroom+blueberry') for (const d of [-1, 1]) { c.save(); c.translate(d * 88 * hold, 44 * hold - Math.abs(Math.sin(k * 20 + d)) * 26 * hold); c.scale(1 - hold * 0.48, 1 - hold * 0.48); if (hold > 0.05) drawVisitor(c, v, { t: time + d, key: v.id + d, happy: true, tint: d > 0 ? '#4d63b8' : '#e2b893', tintK: 0.4 }); c.restore(); }
  c.restore();
}
function surpriseFront(f, q) {
  if (!f) return; const v = q.who, k = f.k, hold = clamp(Math.min(k * 4, (1 - k) * 4), 0, 1);
  if (f.id === 'fish+onion') { // happy tears flood the whole screen
    const y = H + 20 - (H + 20 - q.y - 20 * q.s) * ease(hold); c.fillStyle = 'rgba(96,178,222,.62)'; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W + 12; x += 12) c.lineTo(x, y + Math.sin(x / 38 + time * 4) * 8); c.lineTo(W, H); c.fill();
    for (let i = 0; i < 4; i++) { const u = (k * 1.5 + i * 0.27) % 1, dir = i % 2 ? 1 : -1; c.save(); c.translate(dir < 0 ? W * 1.1 - u * W * 1.2 : u * W * 1.2 - W * 0.1, y + 50 + i * (H - q.y) / 6 + Math.sin(time * 3 + i) * 8); c.scale(dir < 0 ? 0.7 : -0.7, 0.7); drawFood(c, 'fish'); c.restore(); }
  }
  c.save(); c.translate(q.x, q.y); c.scale(q.s, q.s);
  if (f.id === 'mushroom+egg') for (let i = 0; i < 5; i++) { c.save(); c.translate(-190 + k * 620 - i * 62, 72); c.scale(0.8, 0.8); if (Math.abs(-190 + k * 620 - i * 62) < 165) chick(k * 1.4 + i * 0.05); c.restore(); }
  if (f.id === 'tomato+olive') for (let i = 0; i < 5; i++) { const u = (time * 0.75 + i / 5) % 1; c.save(); c.globalAlpha = hold; c.translate((u * 2 - 1) * 84, v.top + 60 - Math.sin(u * Math.PI) * 105); c.rotate(time * 5 + i); c.scale(0.4, 0.4); drawFood(c, i % 2 ? 'olive' : 'tomato'); c.restore(); }
  c.restore();
}
// The last bite: everybody has their own way of saying thank you. n is how long it has been going on, in seconds.
const RAINBOW = ['#e4483b', '#f0a13c', '#f9d976', '#58a064', '#4d8fc4', '#a24a86'];
function encoreLook(n, who) {
  const k = clamp(n / 2.3, 0, 1), hold = clamp(Math.min(n * 5, (2.5 - n) * 5), 0, 1);
  if (who.id === 'tatters') { const a = ease(k) * TAU * 2; return { dx: Math.sin(a) * 58, dy: (Math.cos(a) - 1) * 44, rot: a }; }
  if (who.id === 'lint') { const q = Math.sin(n * 11) * hold; return { sy: 1 + q * 0.26, sx: 1 - q * 0.16 }; }
  if (who.id === 'bramble') return { rot: Math.sin(n * 7) * 0.2 * hold };
  if (who.id === 'blink') { const a = Math.cos(ease(clamp(n / 1.5, 0, 1)) * TAU * 2); return { sx: (a < 0 ? -1 : 1) * Math.max(0.12, Math.abs(a)) }; } // a pirouette
  return {};
}
function encoreBehind(n, q) {
  const id = q.who.id, k = clamp(n / 0.8, 0, 1); c.save(); c.translate(q.x, q.y); c.scale(q.s, q.s);
  if (id === 'drizzle') RAINBOW.forEach((col, i) => { c.strokeStyle = col; c.lineWidth = 12.5; c.lineCap = 'butt'; c.beginPath(); c.arc(0, 40, 146 - i * 11.5, Math.PI, Math.PI * (1 + ease(k))); c.stroke(); });
  if (id === 'blink') for (let i = 0; i < 5; i++) { const a = Math.sin(n * 2.6 + i * 1.3) * 0.5 + (i - 2) * 0.42; c.save(); c.translate(0, 120); c.rotate(a); const w = c.createLinearGradient(0, 0, 0, -330); w.addColorStop(0, RAINBOW[i] + 'cc'); w.addColorStop(1, RAINBOW[i] + '00'); c.globalAlpha = k * 0.75; c.fillStyle = w; c.beginPath(); c.moveTo(-9, 0); c.lineTo(-48, -330); c.lineTo(48, -330); c.lineTo(9, 0); c.fill(); c.restore(); }
  if (id === 'bramble') for (let i = 0; i < 8; i++) { const a = Math.PI + (i + 0.5) / 8 * Math.PI, u = back(clamp(n * 2.4 - i * 0.16, 0.001, 1)), d = 104 + (i % 2) * 24; c.save(); c.translate(Math.cos(a) * d, 34 + Math.sin(a) * d); c.scale(u * 0.95, u * 0.95); c.rotate(Math.sin(n * 4 + i) * 0.25); gift(c, 'bramble', 0, 0, 1, n); c.restore(); }
  c.restore();
}
function encore(q) { // what happens once, spread over the first two seconds
  const id = q.who.id, top = q.y + q.who.top * q.s, foot = q.y + 88 * q.s;
  if (id === 'grumbold') { actor.dance = false; for (let i = 0; i < 4; i++) after(0.1 + i * 0.56, () => { actor.jump(id, 560); after(0.6, () => { shake = 0.22; play.step(id, 1.2); buzz(24); for (const d of [-1, 1]) burst(q.x + d * 60 * q.s, foot, 7, () => ({ vx: d * rnd(40, 210), vy: rnd(-90, -10), life: 0.7, kind: 'dot', color: '#fff0dc', s: rnd(6, 13) })); }); }); }
  if (id === 'drizzle') for (let i = 0; i < 9; i++) after(0.2 + i * 0.2, () => { play.blip(); burst(q.x, top, 5, () => ({ x: q.x + rnd(-150, 150) * q.s, y: top - 90 * q.s, vy: rnd(120, 200), g: 420, life: 1, kind: 'dot', color: '#5fb4e6', s: rnd(3, 6) })); });
  if (id === 'lint') for (let i = 0; i < 4; i++) after(0.05 + i * 0.57, play.stretch);
  if (id === 'bramble') for (let i = 0; i < 8; i++) after(0.12 + i * 0.07, () => play.drop(i));
  if (id === 'blink') play.twinkle();
  if (id === 'tatters') { actor.dance = false; play.whoosh(); after(1.1, play.whoosh); after(2.2, () => { play.squish(); actor.kick(-3); }); }
}
// Draw a visitor in the middle of a surprise, or just as they are when f is empty.
function perform(f, q, base = {}) { const l = f ? surpriseLook(f, q.who) : base; surpriseBehind(f, q); star1(q.x + (l.dx || 0) * q.s, q.y + (l.dy || 0) * q.s, q.s, { lift: Math.max(0, -(l.dy || 0) * q.s), who: q.who, ...base, ...l }); }

/* ---------- Surprise book pictures ---------- */
const sprites = {};
function sprite(id, hidden) { // cached picture of a topping, or its shadow if not found yet
  const key = id + hidden; if (sprites[key]) return sprites[key];
  const k = sprites[key] = document.createElement('canvas'); k.width = k.height = 180; const x = k.getContext('2d'); x.translate(90, 90); x.scale(1.45, 1.45); drawFood(x, id);
  if (hidden) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#a58fb8'; x.fillRect(0, 0, 180, 180); }
  return k;
}
function bookTile(id, r) { // fills a square button of half-size r
  const two = id.split('+'), hidden = !save.seen[id];
  if (two.length === 1) return c.drawImage(sprite(id, hidden), -r * 0.86, -r * 0.86, r * 1.72, r * 1.72);
  c.drawImage(sprite(two[0], hidden), -r * 0.95, -r * 0.95, r * 1.15, r * 1.15); c.drawImage(sprite(two[1], hidden), -r * 0.2, -r * 0.2, r * 1.15, r * 1.15);
  if (hidden) text('?', r * 0.45, -r * 0.42, r * 0.8, '#8a63b8'); else star(r * 0.48, -r * 0.48, r * 0.3);
}
function bookIcon(r) { const k = r / 32; c.scale(k, k); paper(c, '#fff8ea', c => { c.moveTo(0, -11); c.quadraticCurveTo(-10, -18, -21, -13); c.lineTo(-21, 12); c.quadraticCurveTo(-10, 7, 0, 14); c.quadraticCurveTo(10, 7, 21, 12); c.lineTo(21, -13); c.quadraticCurveTo(10, -18, 0, -11); }, { shadow: 2 }); star(-10, -1, 7); star(11, -1, 7); }

/* ---------- Stages ---------- */
let views = {}, wipe = 0, iris = null, trans = null, intro = 0;
// Pictures of the scenery, made once for each place and table.
function view(name) {
  const S = stages[name], who = S.place ? S.place() : v, key = (S.place ? 'place ' : 'table ') + who.id; if (views[key]) return views[key];
  const z = Math.min(canvas.width / W, 2.2), make = (w, h, fn, q = z) => { const k = document.createElement('canvas'); k.width = Math.ceil(w * q); k.height = Math.ceil(h * q); const x = k.getContext('2d'); x.scale(q, q); fn(x); return k; };
  const old = Object.keys(views).filter(k => !k.includes('home')); if (old.length > 1) delete views[old[0]];
  return views[key] = S.place ? { who, layers: placeLayers(who, W, H, make) } : { who, flat: make(W, H, x => drawTable(x, who, W, H, edge)) };
}
function scenery(V) { V.flat ? c.drawImage(V.flat, 0, 0, W, H) : drawLayers(c, V.layers, V.who, W, H, time, lean.x); }
// Tilting the phone shifts the near and far parts of the view against each other, as if the screen were a window.
const lean = { x: 0, want: 0, rest: null };
addEventListener('deviceorientation', e => { if (still) { lean.want = 0; return; } const flat = Math.abs(screenAngle()) === 90 ? e.beta * Math.sign(screenAngle()) : e.gamma; if (flat === null || Number.isNaN(flat)) return; lean.rest = lean.rest === null ? flat : lean.rest + (flat - lean.rest) * 0.01; lean.want = clamp((flat - lean.rest) / 22, -1, 1); });
function screenAngle() { const a = window.screen.orientation?.angle ?? window.orientation ?? 0; return a === 270 ? -90 : a; }
// Pictures that are slow to paint are made ahead of time, one by one, whenever the phone has a moment to spare.
const chores = [], spare = window.requestIdleCallback ? fn => requestIdleCallback(fn, { timeout: 1200 }) : fn => setTimeout(fn, 60); let busy = false;
function chore(...list) { chores.push(...list); if (busy || !chores.length) return; busy = true; const work = () => { if (trans || wipe || finger !== null) return setTimeout(() => spare(work), 150); chores.shift()?.(); if (chores.length) spare(work); else busy = false; }; spare(work); }
const bench = document.createElement('canvas').getContext('2d'); // things drawn here are never seen
const onBench = (z, fn) => { bench.setTransform(z, 0, 0, z, 0, 0); fn(bench); };
function getReady() { const z = canvas.width / W; for (const o of VISITORS) onBench(1, x => drawVisitor(x, o, { t: 1, still: true })); onBench(1, x => { drawSnail(x, { t: 1, still: true, fire: 0.5, gifts: worn(), paint: save.paint }); for (const id of FOODS) drawFood(x, id); });
  for (const o of VISITORS) chore(() => onBench(z * 1.4, x => drawVisitor(x, o, { t: 1, still: true }))); for (const id of FOODS) chore(() => onBench(1, x => { drawPiece(x, id); gift(x, 'bramble', 0, 0, 1); })); chore(() => onBench(1, x => drawPiece(x, 'cheese', 0.5))); }
/* ---------- A pizza that was left half made waits for its visitor, even if the phone closes the game ---------- */
const POT = 'pizza-snail-pot', POT_STEPS = ['sauce', 'pick', 'chop', 'top', 'bake', 'eat', 'gift'];
let pot = null; // who it is for, which step it had reached, and everything on it
try { const p = JSON.parse(localStorage.getItem(POT)); if (p && Date.now() - p.at < 2 * 864e5 && VISITORS.some(o => o.id === p.who) && POT_STEPS.includes(p.step) && DOUGHS.includes(p.shape)) pot = p; } catch {}
function dropPot() { pot = null; try { localStorage.removeItem(POT); } catch {} }
function keepPot(step = stage) {
  if (!POT_STEPS.includes(step) || !pizza || (step === 'gift' && g.open)) return; if (step === 'eat' && g.end) step = 'gift'; if (step === 'bake' && g.done) step = 'eat';
  pot = { at: Date.now(), who: v.id, likes: v.likes, step, shape: pizza.shape, col: pizza.col || 0, picks: pizza.picks, bits: pizza.bits.map(b => [b.id, Math.round(b.x), Math.round(b.y), +b.rot.toFixed(2), +b.s.toFixed(2)]) };
  try { localStorage.setItem(POT, JSON.stringify(pot)); } catch {}
}
function fromPot() {
  const p = pot; pizza = newPizza(); Object.assign(pizza, { shape: p.shape, col: p.col, picks: [...p.picks], baked: p.step === 'eat' || p.step === 'gift' ? 1 : 0, bits: p.bits.map(([id, x, y, rot, s]) => ({ id, x, y, rot, s })) });
  if (p.step !== 'sauce') { fillSauce(); const s = pizza.sauce.getContext('2d'); s.save(); s.globalCompositeOperation = 'source-atop'; s.translate(200, 200); for (let q = 14; q < 190; q += 15) { s.strokeStyle = mix(SAUCES[p.col][1], q % 2 ? '#ffffff' : '#4a1420', 0.12); s.lineWidth = 5; s.beginPath(); s.arc(0, 0, q, q, q + 5.4); s.stroke(); } s.restore(); }
  return { ...VISITORS.find(o => o.id === p.who), likes: p.likes };
}
// Sauce goes under whatever has been spread, so gaps close and the ridges stay.
function fillSauce() { const col = SAUCES[pizza.col || 0][1]; for (const [p, tone] of [[pizza.sauce, col], [pizza.rim, mix(col, '#4a1420', 0.45)]]) { const s = p.getContext('2d'); s.save(); s.globalCompositeOperation = 'destination-over'; s.translate(200, 200); s.scale(2, 2); s.fillStyle = tone; s.beginPath(); doughPath(pizza.shape, 100 * INNER - 2)(s); s.fill(); s.restore(); } }

// How to get from one step to the next. The kitchen steps slide along one table, and the camera tilts up from it and down to it.
function route(a, b) {
  if (a === 'dough' && b === 'sauce') return 'stay'; if (a === 'visit' && b === 'dough') return 'down'; if (a === 'top' && b === 'bake') return 'up';
  return (KITCHEN.includes(a) && KITCHEN.includes(b)) || (a === 'bake' && b === 'eat') || (a === 'eat' && b === 'gift') ? 'slide' : 'wipe';
}
function arrive(name, keep) { if (name === 'home') keepPot(); tweens = []; bits = []; g = {}; stage = name; idle = 0; homeArmed = -9; panel = -9; born = {}; pressed = null; if (!keep) actor.reset(); setScene(name, name === 'home' || name === 'book' ? null : v.id); stages[name].enter?.(); keepPot(); }
function go(name, instant) {
  if (instant) return arrive(name);
  if (wipe || trans) return;
  const how = route(stage, name);
  if (how === 'stay') { play.slide(); return arrive(name, true); }
  if (how === 'wipe') { play.whoosh(); wipe = 0.001; tween(0.28, k => wipe = Math.max(0.001, k * k), () => { arrive(name); iris = null; tween(0.32, k => wipe = 1 - ease(k), () => { wipe = 0; }); }); return; }
  // Keep a picture of the step we are leaving, without the pizza if it is coming along.
  const S = stages[stage], carry = S.pizzaAt && stages[name].pizzaAt ? S.pizzaAt() : null, k = document.createElement('canvas'); k.width = canvas.width; k.height = canvas.height;
  trans = { how, k: 0, old: view(stage), carry, snap: k }; c = k.getContext('2d'); c.scale(canvas.width / W, canvas.height / H); if (how === 'up') peeker(); S.draw(); c = screen;
  play.slide(); arrive(name, how === 'slide' && KITCHEN.includes(name)); trans.to = carry && stages[name].pizzaAt();
  const T = trans; tween(how === 'slide' ? 0.55 : 0.7, k => T.k = k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2, () => { trans = null; actor.kick(-2); });
}
// The first visit asks for their own favourites. After that they fancy something different each time.
const lastWish = {};
function order(who) { if (!save.gifts[who.id]) return who; let p; do { p = [...FOODS].sort(() => Math.random() - 0.5).slice(0, 2); } while (p.some(id => (lastWish[who.id] || who.likes).includes(id))); lastWish[who.id] = p; return { ...who, likes: p }; }
const worn = () => Object.fromEntries(Object.keys(save.gifts).filter(id => !save.off[id]).map(id => [id, 1]));
function start(who, x, y) {
  if (g.chosen) return; const back = pot?.who === who.id, to = back ? pot.step : 'visit'; if (back) v = fromPot(); else { v = order(who); pizza = newPizza(); }
  peek.x = null; play.pop(); if (x === undefined) return go(to);
  // Whoever is picked jumps for joy while the others wave, and the picture closes in around them.
  g.chosen = who.id; g.joy = 0; g.cx = x; g.cy = y; play.talk(who.id, 3, 1.35); play.jump(); buzz(14); burst(x, y - 30, 12, i => ({ vx: rnd(-150, 150), vy: rnd(-260, -110), g: 380, life: 0.9, kind: i % 2 ? 'heart' : 'spark', color: '#fff6c8', s: rnd(6, 11) }));
  tween(0.62, k => g.joy = k, () => { iris = [x, y]; go(to); });
}

// The meadow at home follows the real time of day, and it snows there around the turn of the year.
const festive = (d = new Date()) => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() < 7);
function meadow() {
  const hour = new Date().getHours(), when = hour >= 20 || hour < 6 ? 'night' : hour >= 17 ? 'evening' : 'day', night = when === 'night'; setNight(night);
  if (festive()) return { ...VISITORS[0], id: 'home snow ' + when, land: 'bramble', night, snow: true, ...{ night: { sky: '#6f78c0', hills: ['#8fa5d8', '#a9bde6', '#c9d8f5'] }, evening: { sky: '#fbcbb8', hills: ['#e3c6dc', '#ecd9ea', '#fbeef4'] }, day: { sky: '#b4dcf2', hills: ['#d3e6f7', '#e2f0fb', '#f7fbff'] } }[when] };
  return { ...VISITORS[0], id: 'home ' + when, land: 'bramble', night, ...{ night: { sky: '#6a66ad', hills: ['#6f8fb0', '#4f7f8c', '#35666f'] }, evening: { sky: '#fbcfa6', hills: ['#d9b87c', '#9fae6c', '#5f8f62'] }, day: { sky: '#aee0ea', hills: ['#a5d98c', '#7cc277', '#4fa062'] } }[when] };
}
let HOME = meadow();
// The name of the game, one bouncing letter at a time.
function logo(x, y, size, two, k) {
  let n = 0; c.save(); c.lineJoin = 'round'; c.textAlign = 'left'; c.textBaseline = 'middle';
  (two ? [['Pizza', 0], ['Snail', size * 0.9]] : [['Pizza Snail', 0]]).forEach(([word, dy], row) => {
    c.font = `800 ${size}px Grandstander, system-ui, sans-serif`; const all = [...word], at = all.map((_, i) => c.measureText(word.slice(0, i)).width), w = c.measureText(word).width;
    const spots = all.map((ch, i) => { const q = back(clamp(k * 2.2 - n++ * 0.09, 0, 1)), u = beatNow(time) / 4 - n * 0.045, hop = Math.max(0, Math.sin(u * TAU) - 0.8) * size * 0.45; return [ch, x - w / 2 + at[i], y + dy - hop + Math.abs(i - (all.length - 1) / 2) ** 2 * size * (two ? 0.012 : 0.003) - (1 - q) * 190, Math.sin(i * 1.9 + row) * 0.045]; });
    const put = fn => { for (const [ch, a, b, r] of spots) { c.save(); c.translate(a, b); c.rotate(r); fn(ch); c.restore(); } };
    put(ch => { c.strokeStyle = 'rgba(45,15,65,.25)'; c.lineWidth = size * 0.3; c.strokeText(ch, 2, size * 0.2); });
    put(ch => { c.strokeStyle = '#7d2440'; c.lineWidth = size * 0.28; for (const d of [0.12, 0.08, 0.04]) c.strokeText(ch, 0, size * d); });
    put(ch => { c.strokeStyle = '#fff8ea'; c.lineWidth = size * 0.25; c.strokeText(ch, 0, 0); });
    put(ch => { c.strokeStyle = '#a8324a'; c.lineWidth = size * 0.1; c.strokeText(ch, 0, size * 0.02); const q = c.createLinearGradient(0, -size * 0.4, 0, size * 0.36), snail = row === 1; q.addColorStop(0, snail ? '#f4e8ff' : '#fff0a0'); q.addColorStop(0.5, snail ? '#c9a8ee' : '#ffc53d'); q.addColorStop(0.52, snail ? '#b48fe0' : '#ffae2b'); q.addColorStop(1, snail ? '#9468c8' : '#f2762e'); c.fillStyle = q; c.fillText(ch, 0, 0); });
  }); c.restore();
}

// Tapping the scenery always does something: a snowman, a flower or a leaping fish on the ground, and a twinkle in the sky.
let pokes = 0;
function poke(x, y) {
  const o = stage === 'home' ? HOME : v, land = o.land || o.id; play.drop(pokes++); if (y < H * 0.56) { burst(x, y, 7, () => ({ vx: rnd(-70, 70), vy: rnd(-90, 40), g: 60, life: 0.8, kind: 'spark', color: '#fff6c8', s: rnd(6, 11) })); return; }
  puff(x, y, o.snow || land === 'drizzle' ? '#ffffff' : land === 'blink' ? '#bfe0ff' : '#fff3d8', 8); if (land === 'drizzle') { burst(x, y, 6, () => ({ vx: rnd(-40, 40), vy: rnd(-120, -60), life: 1.4, kind: 'bubble', s: rnd(6, 15) })); return; }
  (g.blooms ??= []).push({ x, y, t: time, kind: o.snow ? 'snowman' : land === 'blink' ? 'fish' : 'flower', col: CONFETTI[pokes % 5] }); if (g.blooms.length > 12) g.blooms.shift();
}
function drawBlooms() {
  for (const b of g.blooms || []) { const age = time - b.t, k = back(clamp(age / 0.4, 0.001, 1)), way = Math.sin(time * 2.2 + b.x) * 0.06; c.save(); c.translate(b.x, b.y);
    if (b.kind === 'fish') { const u = age / 0.9; if (u < 1) { c.translate((u - 0.5) * 90, -Math.sin(u * Math.PI) * 95); c.rotate((u - 0.5) * 2.2); c.scale(-0.62, 0.62); drawFood(c, 'fish'); } c.restore(); continue; }
    footing(0, 2, 20 * k); c.rotate(way); c.scale(k * 1.25 * U, k * (2 - k) * 1.25 * U);
    if (b.kind === 'flower') { c.strokeStyle = '#3f8a55'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 2); c.quadraticCurveTo(4, -14, 0, -30); c.stroke(); paper(c, '#57a264', shapes.leaf(1, -10, 17, 7, -0.5), { shadow: 1 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; paper(c, b.col, shapes.ell(Math.cos(a) * 9, -36 + Math.sin(a) * 9, 7.5, 5.5, a), { shadow: 1 }); } paper(c, '#ffd24f', circ(0, -36, 6), { shadow: 1 }); }
    else { paper(c, '#ffffff', circ(0, -13, 16), { shadow: 3, edge: 0 }); paper(c, '#ffffff', circ(0, -37, 11.5), { shadow: 2, edge: 0 }); paper(c, b.col, box(-11, -30, 22, 6, 3), { shadow: 1 }); paper(c, b.col, box(4, -29, 6, 13, 3), { shadow: 1 }); c.fillStyle = '#33233c'; c.beginPath(); for (const [x, y, r] of [[-4, -40, 1.7], [4, -40, 1.7], [0, -15, 1.7], [0, -8, 1.7]]) { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.fill(); paper(c, '#f59a34', poly(0, -38, 11, -35.5, 0, -34), { shadow: 1 }); paper(c, '#3b4a6b', box(-8, -58, 16, 11, 2), { shadow: 1 }); paper(c, '#3b4a6b', box(-12, -49, 24, 4, 2), { shadow: 1 }); }
    c.restore(); }
}
function potPicture() { const was = [pizza, v]; fromPot(); const k = document.createElement('canvas'); k.width = k.height = 160; const x = k.getContext('2d'); x.translate(80, 80); x.scale(0.72, 0.72); drawPizza(x, pizza); [pizza, v] = was; return k; }
function firework(x, y) { // a rocket climbs, then bursts into a ring of sparks
  play.whoosh(); burst(x, H * 0.62, 1, () => ({ vy: (y - H * 0.62) / 0.5, life: 0.5, kind: 'spark', color: '#fff6c8', s: 9 }));
  after(0.5, () => {
    const col = CONFETTI[Math.floor(rnd(0, 6))], n = 34, size = rnd(0.85, 1.25) * U; play.crackle(); play.pop(); if (!still) burst(x, y, 1, () => ({ life: 0.4, kind: 'flash', s: 130 * size, rot: 0, vr: 0 }));
    burst(x, y, n, i => { const outer = i % 3, a = i / n * TAU, q = [120, 235, 225][outer] * size; return { vx: Math.cos(a) * q, vy: Math.sin(a) * q, g: 110, life: rnd(1.1, 1.6), kind: 'spark', color: outer ? col : '#fffbe0', s: (outer ? 15 : 10) * size }; });
  });
}
const stages = {
  home: {
    place: () => HOME,
    draw() {
      if (g.party) { const k = clamp(Math.min(g.party, (g.last - g.party) * 2), 0, 1), q = c.createLinearGradient(0, 0, 0, H); q.addColorStop(0, `rgba(22,18,78,${0.88 * k})`); q.addColorStop(0.45, `rgba(48,34,120,${0.66 * k})`); q.addColorStop(1, `rgba(60,40,130,${0.34 * k})`); c.fillStyle = q; c.fillRect(0, 0, W, H); } // night falls for the fireworks
      drawBlooms(); const n = Object.keys(save.gifts).length, sx = wide ? W * 0.27 + sl / 2 : W / 2, sy = wide ? H * 0.88 : st + 84 + (H - st) * 0.37, s = wide ? Math.min(0.92 * U, W * 0.5 / 320) : Math.min(U, (H - st) / 620);
      const inn = intro ? ease(clamp(1 - intro / 2.4, 0, 1)) : 1, two = !wide && sy - 204 * s - st > 128;
      logo(sx + (wide ? 14 : 0), st + (two ? 46 : wide ? 44 : 50), two ? 62 : 42, two, intro ? clamp((2.4 - intro) / 1.4, 0, 1) : 1);
      dumpling(sx - (1 - inn) * W * 1.05, sy, s * (1 + Math.sin(inn * 40) * 0.015 * (inn < 1)), { fire: 0.5, happy: actor.y < 0 || inn < 1, walk: inn < 1 ? 2.5 : 1 });
      if (inn < 1) return;
      hits.push({ x: sx, y: sy - 90 * s, r: 110 * s, tap: () => { if (!g.party && n === 6) return this.party(6); play.talk('snail', 3); actor.jump('snail', 430); confetti(sx, sy - 180 * s, 8); } });
      const cols = 3, area = wide ? { x: W * 0.52, w: W * 0.48 - sr - 14, y: 76, h: H - 92 } : { x: 8, w: W - 16, y: sy + 22, h: H - sb - sy - 34 };
      const cw = area.w / cols, row = Math.min(area.h / 2, cw * 1.35), z = Math.min(cw / 188, row / 226);
      // Everybody waits on their own cushion, bobbing to the music. One of them hops now and then.
      VISITORS.forEach((o, i) => {
        const x = area.x + cw * (i % cols + 0.5), y = area.y + area.h / 2 + (Math.floor(i / cols) - 0.5) * row + (i % cols === 1 ? 0.06 : -0.04) * row, lead = i === g.lead, u = (time + i * 1.37) % 7.4, mine = g.chosen === o.id, hop = mine ? Math.abs(Math.sin(g.joy * TAU)) * 1.7 : g.party ? Math.max(0, Math.sin(beatNow(time) * Math.PI + (i % 2) * Math.PI)) * 1.1 : u < 0.5 ? Math.sin(u * TAU) : 0, up = Math.max(0, hop) * 26, b = beatNow(time) * Math.PI;
        button(x, y, 84 * z, null, () => {
          c.scale(z, z); footing(0, 104, 96); paper(c, shade(o.table, 1.5), shapes.ell(0, 98, 86, 21), { shadow: 0, edge: 0 }); paper(c, o.table, shapes.ell(0, 90, 86, 21), { shadow: 0, edge: 0.5 }); footing(0, 90, 66, up);
          c.save(); c.translate(0, 90 - up); c.rotate(Math.sin(b + i * 1.3) * 0.035); const q = Math.cos(b * 2 + i) * 0.02 + (up ? 0.05 : 0); c.scale(1 - q * 0.7, 1 + q); c.translate(0, -90); drawVisitor(c, o, { t: time + i, happy: up > 0 || mine || !!g.party, wave: g.chosen ? !mine : lead && time % 5 < 2.6, sway: -Math.sin(b + i * 1.3) * 0.12 + hop * 0.5, brow: lead ? 0.6 : 0.15, ...gaze(x, y), ...(g.chosen && !mine ? { look: clamp((g.cx - x) / 90, -1.2, 1.2), down: clamp((g.cy - y) / 90, -1, 1) } : {}) }); c.restore();
          if (save.gifts[o.id]) { c.save(); c.translate(70, 78); c.scale(2.5, 2.5); heart('#e4506a'); c.restore(); } if (save.paints[o.id]) star(-68, 80, 19);
          if (lead && !g.chosen && !g.party) { const w = 1 + Math.sin(time * 4) * 0.05; c.save(); c.translate(66, -92); c.scale(w, w); paper(c, '#fff8ea', c => { circ(0, 0, 34)(c); }, { shadow: 4 }); paper(c, '#fff8ea', circ(-30, 32, 9), { shadow: 2 }); paper(c, '#fff8ea', circ(-42, 47, 5), { shadow: 1 }); if (g.pot) c.drawImage(g.pot, -30, -30, 60, 60); else { c.translate(0, 4); slice(); } c.restore(); }
        }, () => start(o, x, y), { pulse: lead ? 0.6 : 0, key: o.id });
        if (lead) g.at = { x: x + 14 * z, y: y + 44 * z };
      });
    },
    // Fireworks and dancing for everybody, once all six presents are in, again when all the paints are, and whenever the snail is tapped after that.
    party(len) { g.party = len; g.last = len; g.bang = 0.2; actor.id = 'snail'; actor.dance = true; play.fanfare(); play.cheer(); confetti(W / 2, H * 0.4, 40); },
    update(dt) {
      if (g.party) { g.party -= dt; g.bang -= dt; if (g.bang <= 0 && g.party > 0.8) { g.bang = rnd(0.4, 0.75); firework(rnd(W * 0.15, W * 0.85), rnd(st + 50, H * 0.3)); } if (g.party <= 0) { g.party = 0; actor.dance = false; } }
      if (!intro && !g.party) return actor.fidget(dt, 'snail'); const n = Math.floor(intro * 3); intro = Math.max(0, intro - dt); if (Math.floor(intro * 3) !== n) { play.step('snail', 0.8); actor.kick(-1.8); } if (!intro) { play.twinkle(); actor.jump('snail', 420); } },
    // Finding every surprise in the book turns the shell to gold.
    golden() { if (save.paints.gold || found() < FOODS.length + COMBOS.length || intro) return false; save.paints.gold = 1; store(); after(0.9, () => { save.paint = 'gold'; store(); play.splat(); puff(W / 2, H * 0.4, '#ffd95a', 26); this.party(9); }); return true; },
    down() { if (intro) intro = 0.001; }, // a tap skips the walk in
    enter() { HOME = meadow(); const f = k => VISITORS.findIndex(o => !save[k][o.id]), i = f('gifts') < 0 ? f('paints') : f('gifts'); const waits = pot ? VISITORS.findIndex(o => o.id === pot.who) : -1; g.lead = waits >= 0 ? waits : i < 0 ? Math.floor(rnd(0, 6)) : i; if (pot) g.pot = potPicture();
      if (this.golden()) return;
      const all = k => VISITORS.every(o => save[k][o.id]), due = all('paints') ? 2 : all('gifts') ? 1 : 0; if (due > (save.party || 0) && !intro) { save.party = due; store(); after(0.7, () => this.party(9)); } },
    hint: () => g.party || g.chosen ? null : g.at
  },
  visit: {
    place: () => v,
    enter() {
      const a = ARRIVE[v.id]; g.p = 0; let n = 0; play.step(v.id, 0.5);
      tween(a.time, k => { g.p = k; const i = Math.floor(k * a.steps); if (i > n) { n = i; play.step(v.id, a.heavy ? 1 : 0.7); if (a.heavy) { shake = 0.16; actor.kick(-3); } } }, () => {
        chore(() => view('dough'), () => view('pick')); actor.kick(-4); after(0.25, () => { g.ask = 0.01; play.bubble(); play.talk(v.id, 4); g.talk = 0.7; tween(0.5, k => g.ask = back(k)); });
      });
    },
    update(dt) { g.talk = Math.max(0, (g.talk || 0) - dt); if (g.ask) actor.fidget(dt, v.id); },
    draw() {
      const s = (wide ? 1.35 : 1.45) * U, y = H * (wide ? 0.6 : 0.58), x = wide ? W * 0.62 : W / 2, a = ARRIVE[v.id].at(g.p || 0), next = ARRIVE[v.id].at(Math.min(1, (g.p || 0) + 0.02));
      drawBlooms(); star1(x + a.x * W * 0.95, y + a.y * s, s, { lift: -a.y * s, mouth: g.talk ? Math.abs(Math.sin(time * 19)) * 0.6 : 0, rot: a.rot, happy: actor.y < 0 || g.laugh > time, wave: g.talk > 0 || actor.hello > 0, sway: swing() + clamp((a.x - next.x) * 22, 0, 0.8) - clamp((next.rot - a.rot) * 1.5, -0.5, 0.5) });
      if (g.ask) { wish(wide ? W * 0.32 : W / 2, wide ? H * 0.36 : y - 148 * s, 1.12 * U * g.ask, wide ? 1 : -1); label(v.name, wide ? W * 0.32 : x, wide ? H * 0.62 : y + s * 124, 28);
        const bx = wide ? W * 0.32 : W / 2, by = wide ? H * 0.36 : y - 148 * s, bs = 1.12 * U * g.ask; if (!g.menu) { nextButton(() => go('dough')); c.save(); c.translate(bx + 70 * bs, by - 34 * bs); c.scale(bs, bs); pencil(); c.restore(); }
        for (const d of [-1, 1]) hits.push({ x: bx + d * 36 * bs, y: by, r: 46 * bs, key: 'wish', tap: () => { g.menu = g.menu ? 0 : time; play.bubble(); } }); }
      hits.unshift({ x, y, r: 90 * s, tap: (px, py) => { // they jump, and laugh if it goes on
        if (!g.ask) return; if (g.menu) { g.menu = 0; return play.tap(); } idle = 0; g.pokes = time - (g.poked ?? -9) < 1.2 ? g.pokes + 1 : 1; g.poked = time; if (g.pokes < 2) { play.talk(v.id, 2, 1.2); g.talk = 0.35; return actor.jump(v.id); }
        g.laugh = time + 0.9; play.talk(v.id, 5, 1.5); actor.wiggle(); actor.kick(3); burst(px, py, 3, () => ({ vx: rnd(-60, 60), vy: rnd(-150, -70), g: 40, life: 1, kind: 'heart', s: rnd(6, 11), vr: 0 })); } });
      if (g.menu) this.menu(s, y);
    },
    // Tapping the wish opens a menu, so somebody can order what they like and somebody else can cook it.
    menu(s, y) {
      const cols = wide || U > 1.2 ? 4 : 3, rows = 12 / cols, k = back(clamp((time - g.menu) / 0.3, 0.01, 1)), top = wide ? st + 66 : y - 148 * s + 78 * U, h = H - sb - 12 - top, w = Math.min(wide ? W * 0.5 - sr - 12 : W - 24, h * cols / rows), x0 = wide ? W - sr - 12 - w : (W - w) / 2, foot = 74, cw = (w - 16) / cols, ch = (h - foot - 12) / rows, r = Math.min(cw, ch) / 2 - 4;
      hits.push({ x: W / 2, y: H / 2, r: 9999, tap: () => { g.menu = 0; play.tap(); } }); c.fillStyle = `rgba(59,34,51,${0.3 * Math.min(1, k)})`; c.fillRect(0, 0, W, H);
      wish(wide ? W * 0.32 : W / 2, wide ? H * 0.36 : y - 148 * s, 1.12 * U, wide ? 1 : -1);
      c.save(); c.translate(x0 + w / 2, top + h / 2); c.scale(k, k); paper(c, '#fff8ea', box(-w / 2, -h / 2, w, h, 24), { shadow: 7 }); c.restore(); if (k < 0.8) return;
      FOODS.forEach((id, i) => { const on = v.likes.includes(id); button(x0 + 8 + cw * (i % cols + 0.5), top + 8 + ch * (Math.floor(i / cols) + 0.5), r, on ? '#3f9b62' : '#ffe9b8', r => { c.scale(r / 66, r / 66); drawFood(c, id); }, () => {
        if (on) return play.plop(); v = { ...v, likes: [v.likes[1], id] }; lastWish[v.id] = v.likes; g.flip = time; play.pop(); play.talk(v.id, 2, 1.25); }, { square: true, key: 'menu' + id }); });
      button(x0 + w / 2, top + h - foot / 2 - 2, 29, '#3f9b62', tick, () => { g.menu = 0; play.pop(); actor.jump(v.id); play.talk(v.id, 3, 1.3); }, { pulse: 1, key: 'menu ok' });
    }
  },
  dough: { // a ring of springs: it gives where it is pressed, then wobbles into the shape of the cutter
    enter() { const n = this.N; g.R = Array(n).fill(0.5); g.V = Array(n).fill(0); g.T = Array(n).fill(0.5); g.dents = []; g.wob = 0; g.pin = null; },
    N: 96,
    press(x, y, amount) {
      if (g.ready || g.done) return; const n = this.N, [px, py] = toPizza(x, y), d = Math.hypot(px, py) / 100, a = Math.atan2(py, px), side = clamp((d - 0.12) / 0.4, 0, 1);
      for (let i = 0; i < n; i++) { let q = Math.abs(i / n * TAU - (a + TAU) % TAU); q = Math.min(q, TAU - q); g.T[i] = Math.min(0.97, g.T[i] + amount * ((1 - side) + side * (0.28 + 2.1 * Math.exp(-q * q * 2.2)))); g.V[i] += amount * 9 * (side ? Math.exp(-q * q * 3) : 1); }
      if (d < 1) g.dents.push({ x: px, y: py, t: 0 }); g.wob = 1; const mean = g.T.reduce((p, q) => p + q, 0) / n; play.knead(mean); react(false);
      if (mean > 0.9) { g.done = true; g.T.fill(0.97); after(0.5, () => { play.ding(); gleam = time; g.ready = true; g.T = g.T.map((_, i) => reach(pizza.shape, i / n * TAU)); confetti(spot.x, spot.y, 14); react(true); }); }
    },
    toss() { // up it goes, spinning
      if (g.air !== undefined) return; g.air = 0; play.whoosh(); actor.kick(3); peek.talk = 0.5;
      tween(0.95, k => g.air = k, () => { g.air = undefined; play.squish(); play.puff(); puff(spot.x, spot.y, '#fff3d8', 18); g.V = g.V.map((_, i) => 2.6 * Math.sin(i / this.N * TAU * 4)); g.tossed = true; buzz(16); react(true); });
    },
    down(x, y) { if (g.ready) { if (Math.hypot(x - spot.x, y - spot.y) < spot.r * 1.15) this.toss(); return; } g.pin = { x, y }; if (!g.done) puff(x, y, '#fff3d8', 6); this.press(x, y, 0.075); g.run = 0; },
    move(x, y) { if (!g.pin) return; g.run += Math.hypot(x - g.pin.x, y - g.pin.y); g.pin = { x, y }; if (g.run > 55) { g.run = 0; this.press(x, y, 0.035); } },
    up() { g.pin = null; },
    update(dt) {
      g.wob *= Math.exp(-dt * 5); const n = this.N, near = i => (g.R[(i + 1) % n] + g.R[(i + n - 1) % n]) / 2, soft = g.ready ? 0 : 500, pull = g.R.map((q, i) => (g.T[i] - q) * 240 + (near(i) - q) * soft);
      for (let i = 0; i < n; i++) { g.V[i] = (g.V[i] + pull[i] * dt) * Math.exp(-dt * 11); g.R[i] = clamp(g.R[i] + g.V[i] * dt, 0.35, 1.08); }
      for (const d of g.dents) d.t += dt; g.dents = g.dents.filter(d => d.t < 1.1);
    },
    draw() {
      board();
      const n = this.N, ring = (k, ox = 0, oy = 0) => c => { for (let i = 0; i < n; i++) { const a = i / n * TAU, q = g.R[i] * 100 * k; c.lineTo(ox + Math.cos(a) * q, oy + Math.sin(a) * q); } c.closePath(); }, thick = 1 - g.R.reduce((p, q) => p + q, 0) / n;
      const air = g.air === undefined ? 0 : Math.sin(g.air * Math.PI);
      atPizza(() => {
        if (air) { c.fillStyle = `rgba(45,15,65,${0.3 - air * 0.15})`; c.beginPath(); c.ellipse(6, 10, 92 * (1 - air * 0.25), 88 * (1 - air * 0.25), 0, 0, TAU); c.fill(); c.translate(0, -air * (wide ? 44 : 78)); c.rotate(g.air * TAU * 2); c.scale(1 + air * 0.22, 1 + air * 0.22); }
        paper(c, '#f4dcae', ring(1), { shadow: air ? 0 : 5 + thick * 26 }); paper(c, '#faeac9', ring(INNER - thick * 0.12, -9 * thick, -14 * thick), { shadow: 0, edge: 0.2 });
        c.save(); c.beginPath(); ring(0.96)(c); c.clip(); for (const d of g.dents) { const q = 1 - d.t / 1.1; c.fillStyle = `rgba(196,150,92,${0.32 * q})`; c.beginPath(); c.ellipse(d.x, d.y, 19, 15, 0, 0, TAU); c.fill(); c.fillStyle = `rgba(255,248,230,${0.75 * q})`; c.beginPath(); c.ellipse(d.x + 3, d.y + 5, 15, 10, 0, 0, TAU); c.fill(); } c.restore();
        shine(pizza.shape); if (!g.ready) face(thick * 1.6);
      });
      if (g.pin && !g.done) { c.save(); c.translate(g.pin.x, g.pin.y - 6); c.scale(U, U); paper(c, '#8b5a3c', box(-92, -7, 184, 14, 7), { shadow: 6 }); paper(c, '#d9a066', box(-64, -19, 128, 38, 12), { shadow: 6 }); c.restore(); }
      drawTray();
      DOUGHS.forEach((d, i) => { const p = slot(i, 5), on = pizza.shape === d && g.ready; c.save(); c.globalAlpha = g.ready ? 1 : 0.35;
        const draw = r => { c.scale(r / 140, r / 140); paper(c, '#f4dcae', doughPath(d, 100), { shadow: 6 }); paper(c, '#faeac9', doughPath(d, 80), { shadow: 0 }); };
        button(p.x, p.y, p.r, on ? '#3f9b62' : '#eec79a', draw, () => { if (!g.ready || g.air !== undefined) return; pizza.shape = d; g.T = g.T.map((_, i) => reach(d, i / n * TAU)); g.V = g.V.map(q => q - 1.5); play.puff(); play.knead(1); react(false); puff(spot.x, spot.y, '#fff3d8', 22); }); c.restore(); });
      if (g.ready && g.air === undefined) nextButton(() => go('sauce'));
    },
    hint: () => g.ready ? (g.tossed ? null : { x: spot.x, y: spot.y }) : g.done ? null : { x: spot.x - 50, y: spot.y, x2: spot.x + 50, y2: spot.y }
  },
  sauce: {
    enter() { g.col = 0; g.cells = sauceCells(pizza.shape); },
    paint(x, y) {
      const [px, py] = toPizza(x, y); if (Math.hypot(px, py) > 112) return;
      const col = SAUCES[g.col][1], s = (pizza.col = g.col, pizza.sauce.getContext('2d')), m = pizza.rim.getContext('2d'), from = g.last || [px, py], dx = px - from[0], dy = py - from[1], len = Math.hypot(dx, dy), n = Math.ceil(len / 6) || 1;
      for (const x of [s, m]) { x.save(); x.translate(200, 200); x.scale(2, 2); x.beginPath(); doughPath(pizza.shape, 100 * INNER)(x); x.clip(); }
      s.fillStyle = col; m.fillStyle = mix(col, '#4a1420', 0.45);
      for (let i = 1; i <= n; i++) { const qx = from[0] + dx * i / n, qy = from[1] + dy * i / n, ex = qx + rnd(-16, 16), ey = qy + rnd(-16, 16);
        for (const x of [s, m]) { x.beginPath(); x.arc(qx, qy, 21, 0, TAU); x.moveTo(ex + 10, ey); x.arc(ex, ey, 10, 0, TAU); x.fill(); }
        g.cells.forEach(([a, b], j) => { if (Math.hypot(a - qx, b - qy) < 24) pizza.cells.add(j); }); }
      // The back of the spoon leaves ridges: a dark groove and a wet shine beside it, all along its path.
      if (len > 1) { const nx = -dy / len, ny = dx / len, q = g.trail; if (!q.length) q.push([...from, nx, ny]);
        // Fresh sauce covers the last bit of the ridges, so the newest stretch of the path is drawn again.
        const p = q[q.length - 1]; let ax = p[2] * 0.6 + nx * 0.4, ay = p[3] * 0.6 + ny * 0.4; const al = Math.hypot(ax, ay) || 1; q.push([px, py, ax / al, ay / al]); let far = 0, i0 = q.length - 1; while (i0 > 0 && far < 48) { far += Math.hypot(q[i0][0] - q[i0 - 1][0], q[i0][1] - q[i0 - 1][1]); i0--; } q.splice(0, i0);
        s.lineCap = s.lineJoin = 'round'; for (const [d, tone, k, w] of [[-13, '#4a1420', 0.1, 6], [-9, '#ffffff', 0.17, 3], [1, '#4a1420', 0.08, 7], [6, '#ffffff', 0.13, 2.6]]) { s.strokeStyle = mix(col, tone, k); s.lineWidth = w; s.beginPath(); for (const [x, y, m, n] of q) s.lineTo(x + m * d, y + n * d); s.stroke(); }
        if (len > 9 && Math.random() < 0.3) burst(x, y, 2, () => ({ vx: rnd(-60, 60) + dx * 5, vy: rnd(-90, -20) + dy * 5, g: 420, life: 0.45, kind: 'dot', color: col, s: rnd(2, 4) })); }
      else { s.strokeStyle = mix(col, '#ffffff', 0.4); s.lineWidth = 2.6; s.lineCap = 'round'; s.beginPath(); s.arc(px, py, 13, 3.6, 4.9); s.stroke(); }
      s.restore(); m.restore();
      g.last = [px, py];
      if (!g.done && pizza.cells.size > g.cells.length * 0.7) { g.done = true; gleam = time; play.ding(); react(true); }
    },
    down(x, y) { g.last = null; g.trail = []; g.spoon = { x, y }; g.on = true; play.splat(); this.paint(x, y); g.run = 0; },
    move(x, y) { if (!g.on) return; g.run += Math.hypot(x - g.spoon.x, y - g.spoon.y); g.spoon = { x, y }; if (g.run > 45) { g.run = 0; play.splat(); } this.paint(x, y); },
    up() { g.on = false; },
    draw() {
      board(); atPizza(() => { drawPizza(c, pizza); shine(pizza.shape); }); drawTray();
      SAUCES.forEach(([id, col], i) => { const p = slot(i, 3); button(p.x, p.y, p.r, g.col === i ? '#3f9b62' : '#eec79a', r => { paper(c, '#fff8ea', circ(0, 0, r * 0.86), { shadow: 2 }); paper(c, col, circ(0, 0, r * 0.7), { shadow: 0 }); c.scale(r / 110, r / 110); drawFood(c, ['tomato', 'spinach', 'pepper'][i]); }, () => { g.col = i; play.plop(); }); });
      if (g.on) { c.save(); c.translate(g.spoon.x, g.spoon.y); c.scale(U, U); c.rotate(0.6); paper(c, '#8b5a3c', box(-6, -120, 12, 106, 6), { shadow: 6 }); paper(c, '#d9a066', circ(0, 0, 23), { shadow: 6 }); paper(c, SAUCES[g.col][1], circ(0, 0, 16), { shadow: 0 }); c.restore(); }
      if (g.done) nextButton(() => { fillSauce(); go('pick'); });
    },
    hint: () => g.done ? null : { x: spot.x - spot.r * 0.55, y: spot.y, x2: spot.x + spot.r * 0.55, y2: spot.y, wave: 26 }
  },
  pick: { // choose up to four things from the shelf
    draw() {
      const cols = wide ? 6 : W / H > 0.62 ? 4 : 3, rows = 12 / cols, left = 10 + sl, top = wide ? st + 84 * (U > 1 ? 1.2 : 1) : edge + 14, bottom = H - sb - (wide ? 92 : 100);
      const cw = (W - left - 10 - sr) / cols, ch = (bottom - top) / rows, r = Math.min(cw, ch) / 2 - 5;
      const z = Math.min(U, 1.2);
      if (wide) star1(sl + 130, st + 45 * z, 0.36 * z, { happy: actor.y < 0 }); wish(wide ? sl + 130 + 106 * z : W / 2 + 44 * z, st + (wide ? 42 : 40) * z, (wide ? 0.82 : 0.86) * z, -1);
      for (let i = 0; i < rows; i++) paper(c, '#a86c43', box(left - 4, top + ch * (i + 1) - Math.max(4, ch / 2 - r) - 2, W - left - sr - 2, 11, 4), { shadow: 5 });
      FOODS.forEach((id, i) => {
        const x = left + cw * (i % cols + 0.5), y = top + ch * (Math.floor(i / cols) + 0.5), on = pizza.picks.includes(id), want = v.likes.includes(id);
        button(x, y, r, on ? '#3f9b62' : want ? '#f9d976' : '#fff3d8', r => { c.scale(r / 66, r / 66); c.rotate(on ? Math.sin(time * 7 + i) * 0.09 : 0); drawFood(c, id); if (save.seen[id]) star(44, -44, 13); if (!on && mystery(id)) { c.rotate(Math.sin(time * 4) * 0.15); paper(c, '#8a63b8', circ(-42, -42, 17), { shadow: 2 }); text('?', -42, -40, 26, '#fff8ea'); } }, () => {
          if (on) { pizza.picks = pizza.picks.filter(p => p !== id); play.plop(); }
          else if (pizza.picks.length < MAX_PICKS) { pizza.picks.push(id); play.pop(); puff(x, y, '#fff8ea', 8); (g.fly ??= {})[id] = { x, y, k: 0 }; const f = g.fly[id]; tween(0.38, k => f.k = k, () => { if (g.fly?.[id] === f) delete g.fly[id]; play.plop(); }); if (want) wide ? (play.talk(v.id, 2, 1.25), actor.jump(v.id, 380)) : react(true); }
          else { play.plop(); shake = 0.3; }
        }, { square: true, pulse: want && !on && pizza.picks.length < MAX_PICKS ? 0.5 : 0 });
        if (want && !on && !g.at) g.at = { x, y };
      });
      const y = H - sb - 48, x0 = wide || U > 1 ? W / 2 - 100 : 48, later = [];
      for (let i = 0; i < MAX_PICKS; i++) { const x = x0 + i * 66 + (shake ? Math.sin(time * 60) * 5 : 0); paper(c, '#fff3d8', circ(x, y, 30), { shadow: 4 }); paper(c, shade('#fff3d8', 0.7), circ(x, y, 23), { shadow: 0, edge: 0 }); const id = pizza.picks[i], f = id && g.fly?.[id]; if (id) later.push(() => { const k = f ? ease(f.k) : 1; c.save(); c.translate(f ? f.x + (x - f.x) * k : x, f ? f.y + (y - f.y) * k - Math.sin(k * Math.PI) * 60 : y); c.rotate(f ? k * TAU : 0); const z = f ? 1.1 - 0.6 * k : 0.5; c.scale(z, z); drawFood(c, id); c.restore(); }); }
      later.forEach(fn => fn());
      if (pizza.picks.length) button(W - 50 - sr, y, 38, '#3f9b62', arrow, () => { play.pop(); go('chop'); }, { pulse: 1 });
    },
    hint: () => pizza.picks.length ? null : g.at
  },
  chop: { // swipe to cut along the finger's own line, or tap for a straight chop
    enter() { g.i = 0; g.run = 0; this.next(); },
    next() { g.cuts = 0; g.busy = false; g.away = null; g.parts = [wholePiece(pizza.picks[g.i])]; g.rest = 0; g.inn = 0; tween(0.35, k => g.inn = back(k)); },
    size: () => spot.r / 82,
    // Cut along a line given on screen. It is nudged towards the food, so every try cuts something.
    slice(x, y, dx, dy) {
      const id = pizza.picks[g.i]; if (g.busy || g.inn < 0.7 || !id) return;
      const k = this.size(), len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len; let lx = (x - spot.x) / k, ly = (y - spot.y) / k;
      const off = lx * nx + ly * ny, keep = clamp(off, -30, 30); lx += nx * (keep - off); ly += ny * (keep - off);
      const cut = (p, px, py) => { const both = split(p.poly, px, py, nx, ny); if (both.some(q => q.length < 3 || area(q) < 110 || girth(q) < 3.6)) return null;
        const made = both.map((poly, i) => { const pic = piecePicture(id, poly), side = i ? -1 : 1; return pic && { ...p, poly, pic, vx: p.vx + nx * side * 62, vy: p.vy + ny * side * 62, vr: p.vr + side * rnd(0.2, 1) }; });
        return made[0] && made[1] ? made : null; };
      let hit = false; g.parts = g.parts.flatMap(p => { const m = cut(p, lx - p.x, ly - p.y); if (m) hit = true; return m || [p]; });
      if (!hit) { const big = [...g.parts].sort((a, b) => area(b.poly) - area(a.poly)); for (const p of big) { const m = cut(p, ...centre(p.poly)); if (m) { g.parts.splice(g.parts.indexOf(p), 1, ...m); hit = true; break; } } }
      g.cuts++; g.rest = 0; shake = 0.1; buzz(14); play.cut(INSIDE[id][2], g.cuts); react(false);
      const cx = spot.x + lx * k, cy = spot.y + ly * k; g.streak = { x: cx, y: cy, a: Math.atan2(dy, dx), k: 1 }; tween(0.18, q => { if (g.streak) g.streak.k = 1 - q; });
      burst(cx, cy, 12, i => { const side = i % 2 ? 1 : -1, v = rnd(60, 190), t = rnd(-45, 45) * k; return { x: cx + dx / len * t, y: cy + dy / len * t, vx: nx * side * v + rnd(-30, 30), vy: ny * side * v - rnd(20, 110), g: 520, life: rnd(0.35, 0.65), kind: 'dot', color: INSIDE[id][i % 3 ? 1 : 0], s: rnd(2, 5.5) }; });
      if (g.cuts >= 9 || g.parts.length >= 14) this.sweep();
    },
    sweep() { // everything hops into its bowl
      if (g.busy) return; g.busy = true; g.rest = 0;
      after(0.25, () => { const n = g.parts.length, gap = Math.min(0.07, 0.5 / n); g.away = g.parts.map(() => 0);
        g.parts.forEach((p, i) => after(0.001 + i * gap, () => { tween(0.36, k => { if (g.away) g.away[i] = k; }, () => { play.plop(); g.wob = 1; }); }));
        after(0.36 + n * gap + 0.12, () => { g.i++; if (g.i < pizza.picks.length) return this.next(); g.parts = []; play.cheer(); react(true); after(0.5, () => go('top')); }); });
    },
    down(x, y) { g.pin = { x, y, sx: x, sy: y }; g.run = 0; },
    move(x, y, dx, dy) {
      const p = g.pin; if (!p) return; g.run += Math.hypot(dx, dy); p.x = x; p.y = y; const lx = x - p.sx, ly = y - p.sy, len = Math.hypot(lx, ly);
      // Turning back starts a fresh stroke, so sawing up and down works too.
      if (len > spot.r * 0.75) { const near = Math.hypot((x + p.sx) / 2 - spot.x, (y + p.sy) / 2 - spot.y) < spot.r * 1.15; if (near) this.slice((x + p.sx) / 2, (y + p.sy) / 2, lx, ly); p.sx = x; p.sy = y; }
    },
    up() {
      const p = g.pin; g.pin = null; if (!p || Math.hypot(p.sx - spot.x, p.sy - spot.y) > spot.r * 1.4) return; const lx = p.x - p.sx, ly = p.y - p.sy, len = Math.hypot(lx, ly);
      if (g.run < 16) { g.tap = { x: p.sx, y: spot.y, k: 1 }; tween(0.28, k => { if (g.tap) g.tap.k = 1 - k; }, () => g.tap = null); this.slice(p.sx, p.sy, rnd(-0.12, 0.12), 1); }
      else if (len > spot.r * 0.22) this.slice((p.x + p.sx) / 2, (p.y + p.sy) / 2, lx, ly); // a short swipe still counts
    },
    update(dt) {
      g.wob = (g.wob || 0) * Math.exp(-dt * 9);
      for (const p of g.parts || []) { const d = Math.exp(-dt * 8); p.x = clamp(p.x + p.vx * dt, -46, 46); p.y = clamp(p.y + p.vy * dt, -36, 36); p.rot += p.vr * dt; p.vx *= d; p.vy *= d; p.vr *= d; }
      if (!g.busy && !g.pin && g.cuts >= 4) { g.rest += dt; if (g.rest > 0.8) this.sweep(); } // carry on chopping for as long as they like, within reason
    },
    draw() {
      const r = spot.r, by = Math.min(H - sb - 52, spot.y + r + (wide ? 0 : 110)), n = pizza.picks.length, k = this.size();
      c.save(); c.translate(spot.x, spot.y); paper(c, '#a86c43', box(-r * 1.02, -r * 0.8 + 5, r * 2.04, r * 1.6, 26), { shadow: 9, edge: 0 }); paper(c, '#d29a63', box(-r * 1.02, -r * 0.8, r * 2.04, r * 1.6, 26), { shadow: 0, edge: 0.5 }); c.save(); c.beginPath(); box(-r * 1.02, -r * 0.8, r * 2.04, r * 1.6, 26)(c); c.clip(); grain(r, 13); c.restore(); paper(c, v.table, circ(r * 0.86, -r * 0.62, 9), { shadow: 0 }); c.restore();
      const bowl = i => wide ? [W - sr - 64, H / 2 + (i - (n - 1) / 2) * 90] : [W / 2 + (i - (n - 1) / 2) * Math.min(100, (W - 20) / n), by];
      pizza.picks.forEach((p, i) => { const [x, y] = bowl(i), now = i === g.i; bowlAt(x, y, (wide ? 40 : 46) * (1 + (now ? 0.14 * g.wob : 0)), p, i < g.i || (now && g.away?.some(q => q >= 1))); });
      if (g.i < n) { const [bx, bq] = bowl(g.i);
        for (const [i, p] of g.parts.entries()) { const q = g.away?.[i] || 0; if (q >= 1) continue; const a = ease(q), z = k * Math.max(0, g.inn) * (1 - a * 0.72), m = centre(p.poly);
          c.save(); c.translate(spot.x + (bx - spot.x) * a + p.x * k * (1 - a), spot.y + (bq - spot.y) * a + p.y * k * (1 - a) - Math.sin(a * Math.PI) * 70); c.scale(z, z); c.translate(m[0] * (1 - a), m[1] * (1 - a)); c.rotate(p.rot * 0.4 + a * 3); c.translate(-m[0], -m[1]); c.drawImage(p.pic, -160 / 2.4, -160 / 2.4, 320 / 2.4, 320 / 2.4); c.restore(); } }
      if (g.streak?.k > 0) { const q = g.streak; c.save(); c.translate(q.x, q.y); c.rotate(q.a); c.globalAlpha = q.k; c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(0, 0, r * 0.95, 6 * q.k, 0, 0, TAU); c.fill(); c.restore(); }
      if (g.i < n && (!g.busy || g.pin || g.tap)) { // the knife's tip sits at the fingertip
        const q = g.pin, t = g.tap; let x = spot.x + r * 0.62, y = spot.y + r * 0.12 + Math.sin(time * 3) * 5, a = 0.5;
        if (q) { x = q.x; y = q.y; a = clamp((q.x - q.sx) / 160, -0.5, 0.5) + 0.35; if (g.run > 10) { c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 5; c.lineCap = 'round'; c.setLineDash([2, 11]); c.beginPath(); c.moveTo(q.sx, q.sy); c.lineTo(q.x, q.y); c.stroke(); c.setLineDash([]); } }
        else if (t) { x = t.x; y = t.y + r * 0.5 - t.k * r * 0.35; a = 0.08; }
        c.save(); c.translate(x, y); c.rotate(a); c.scale(U, U); paper(c, '#dfe7ee', c => { c.moveTo(0, 0); c.quadraticCurveTo(-13, -22, -12, -100); c.lineTo(9, -100); c.lineTo(9, -14); c.closePath(); }, { shadow: 7 }); paper(c, '#f7fbff', c => { c.moveTo(-1, -8); c.quadraticCurveTo(-11, -30, -10, -98); c.lineTo(-5, -98); c.quadraticCurveTo(-6, -30, -1, -8); }, { shadow: 0, edge: 0 }); paper(c, '#4fa3a5', box(-14, -166, 26, 70, 12), { shadow: 7 }); for (const h of [-148, -118]) paper(c, '#f9d976', circ(-1, h, 4), { shadow: 0, edge: 0 }); c.restore();
      }
    },
    hint: () => g.busy ? null : { x: spot.x + spot.r * 0.1, y: spot.y - spot.r * 0.75, x2: spot.x - spot.r * 0.1, y2: spot.y + spot.r * 0.7 }
  },
  top: {
    pizzaAt: () => ({ ...spot }),
    enter() { g.sel = 'cheese'; g.list = ['cheese', ...pizza.picks]; },
    drop(x, y) {
      let [px, py] = toPizza(x, y); if (Math.hypot(px, py) > 118) return; [px, py] = pullInside(px, py);
      const grated = g.sel === 'cheese', room = pizza.bits.filter(b => (b.id === 'cheese') === grated).length < (grated ? MAX_CHEESE : MAX_BITS);
      // A very full pizza says no.
      if (!room) { if (g.full) return; g.full = true; after(0.6, () => g.full = false); play.wiggle(); shake = 0.2; return; }
      const b = { id: g.sel, x: px, y: py, rot: rnd(0, TAU), s: rnd(0.92, 1.12), fall: 50, busy: true }; pizza.bits.push(b); g.last = { x, y };
      if (grated && g.shower) { b.s *= 0.8; b.x += rnd(-5, 5); b.y += rnd(-5, 5); play.sprinkle(); burst(x, y - 34, 3, () => ({ x: x + rnd(-16, 16), y: y - 40 + rnd(-8, 8), vx: rnd(-20, 20), vy: rnd(20, 90), g: 500, life: 0.32, kind: 'paper', color: '#fbd365', s: rnd(2, 4) })); } else play.drop(pizza.bits.length - 1); tween(0.16, k => b.fall = 50 * (1 - k * k), () => { b.fall = 0; react(v.likes.includes(b.id)); const s = b.s; tween(0.26, k => b.s = s * (1 - Math.sin(k * TAU) * 0.22 * (1 - k)), () => { b.s = s; b.busy = false; }); });
    },
    down(x, y) { g.on = true; g.shower = false; g.pos = { x, y }; g.last = null; this.drop(x, y); },
    grab(id, x, y) { g.sel = id; g.on = true; g.pos = { x, y }; g.last = null; play.pop(); },
    move(x, y) { if (!g.on) return; g.pos = { x, y }; if (!g.last) { if (Math.hypot(x - spot.x, y - spot.y) < spot.r * 0.9) this.drop(x, y); } else if (Math.hypot(x - g.last.x, y - g.last.y) > (g.sel === 'cheese' ? 17 : 34)) { g.shower = true; this.drop(x, y); } }, // cheese rains down when it is dragged
    up() { g.on = false; g.peck = null; },
    // A hungry chick takes back whatever landed last. Holding it down keeps it pecking.
    nest: () => wide ? [tray.x - 44, H / 2] : [46, tray.y - 44],
    undo() {
      const b = pizza.bits.pop(); if (!b) { g.peck = null; return; } if (pizza.layer) pizza.layer.n = -1; const [x, y] = this.nest(), f = { id: b.id, x: spot.x + b.x * spot.r / 100, y: spot.y + b.y * spot.r / 100, rot: b.rot, k: 0 };
      (g.back ??= []).push(f); play.peck(); tween(0.3, k => f.k = k, () => { g.back = g.back.filter(q => q !== f); g.gulp = time; puff(x, y - 8, '#ffe9a8', 4); });
    },
    update(dt) { if (g.peck && (g.peck.t -= dt) <= 0) { g.peck.t = 0.13; this.undo(); } },
    draw() {
      board(); if (!trans?.carry) atPizza(layered); drawTray();
      g.list.forEach((id, i) => { const p = slot(i, g.list.length); g['p' + i] = p; const on = g.sel === id; c.save(); if (on) { c.beginPath(); c.arc(p.x, p.y, p.r + 4, 0, TAU); c.fillStyle = '#3f9b62'; c.fill(); } bowlAt(p.x, p.y, p.r - 2, id, true); c.restore(); hits.push({ x: p.x, y: p.y, r: p.r + 4, tap: (x, y) => stages.top.grab(id, x, y) }); });
      if (g.on && g.pos) { c.save(); c.translate(g.pos.x, g.pos.y - 26); const k = spot.r / 100 * 1.2; c.scale(k, k); if (g.sel === 'cheese') { c.rotate(g.shower ? Math.sin(time * 38) * 0.14 : 0.06); grater(); } else drawPiece(c, g.sel); c.restore(); }
      if (pizza.bits.length || g.back?.length || time - g.gulp < 0.5) {
        const [x, y] = this.nest(), q = clamp((time - (g.gulp ?? -9)) / 0.35, 0, 1); g.hatch ??= time; const z = 1.05 * U ** 0.5 * back(clamp((time - g.hatch) / 0.35, 0.01, 1));
        c.save(); c.translate(x, y); footing(0, 36, 24); c.scale(z * (1 + Math.sin(q * Math.PI) * 0.14), z * (1 - Math.sin(q * Math.PI) * 0.14)); chick(q < 1 ? time : 0); c.restore();
        hits.push({ x, y: y + 6, r: 34, key: 'chick', tap: () => { g.peck = { t: 0.4 }; this.undo(); } });
      }
      for (const f of g.back || []) { const [x, y] = this.nest(), e = ease(f.k), z = spot.r / 100 * (1 - e * 0.5); c.save(); c.translate(f.x + (x - f.x) * e, f.y + (y - f.y) * e - Math.sin(f.k * Math.PI) * 46); c.rotate(f.rot + e * 4); c.scale(z, z); drawPiece(c, f.id); c.restore(); }
      if (pizza.bits.length >= 4) nextButton(() => go('bake'));
    },
    hint: () => pizza.bits.length ? null : { x: g.p0.x, y: g.p0.y, x2: spot.x, y2: spot.y }
  },
  bake: {
    place: () => v, pizzaAt() { return this.from(); },
    // The camera moves in on the oven while the pizza cooks.
    camera: () => ({ x: g.ox, y: g.oy, z: 1 + (g.zoom || 0) * (wide ? 0.75 : 1.05), k: g.zoom || 0 }),
    enter() { g.p = 0; g.inn = 0; g.heat = 0.55; },
    slide() { if (g.go) return; g.go = true; play.whoosh(); tween(0.7, k => g.inn = ease(k), () => { g.hot = true; g.pops = []; tween(0.9, k => g.zoom = k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2); play.gulp(); play.roar(); actor.kick(-5); }); },
    down(x, y) { if (!g.go) return this.slide(); if (g.hot && !g.done) { g.heat = 1.15; g.p += 0.05; play.crackle(); actor.kick(2.6); burst(g.ox, g.oy, 6, () => ({ vx: rnd(-90, 90), vy: rnd(-200, -80), g: 240, life: 0.7, kind: 'dot', color: '#f9c04e', s: rnd(2, 4) })); } },
    update(dt) {
      if (g.pops) { for (const q of g.pops) q.t += dt; g.pops = g.pops.filter(q => q.t < q.life);
        if (!g.done && Math.random() < dt * 13 * g.p) { const b = pizza.bits[Math.floor(rnd(0, pizza.bits.length))], cheesy = b?.id === 'cheese'; const [x, y] = pullInside((b?.x || 0) + rnd(-12, 12), (b?.y || 0) + rnd(-12, 12)); g.pops.push({ x, y, t: 0, life: rnd(0.4, 0.8), r: rnd(4, 9), col: cheesy ? '#fde08a' : '#f0a060' }); if (Math.random() < 0.4) play.blip(); } }
      if (g.hot && !g.done) { g.p += dt / 6; g.heat += (0.6 - g.heat) * dt * 2; if (Math.random() < dt * 2) play.crackle(); const b = Math.floor(beatNow(time)); if (b !== g.b) { g.b = b; actor.kick(1.1 + g.p * 1.6); play.step('snail', 0.25 + g.p * 0.3); }
        if (g.p >= 1) { g.done = true; const z = g.zoom || 0; tween(0.6, k => g.zoom = z * (1 - ease(k))); g.heat = 0.25; pizza.baked = 1; play.ding(); play.cheer(); actor.jump('snail', 420); tween(0.8, k => g.out = back(k), () => gleam = time); confetti(g.ox, g.oy, 24); } }
    },
    draw() {
      const s = wide ? Math.min(1.35 * U, (W - 200) / 330) : 1.18 * U, x = W / 2 + (wide ? (U > 1 ? 50 : 0) : 6), y = wide ? H * 0.88 : H * 0.6, ox = g.ox = x + OVEN.x * s, oy = g.oy = y + OVEN.y * s;
      dumpling(x, y, s, { fire: g.hot ? g.heat : 0.35, happy: g.done || g.heat > 0.8, puff: g.hot && !g.done ? 1.7 : 1, mouth: g.go && !g.hot ? 1 : 0 });
      const from = stages.bake.from();
      const show = (px, py, r) => { if (trans?.carry) return; c.save(); c.translate(px, py); c.scale(r / 100, r / 100); drawPizza(c, pizza);
        for (const q of g.pops || []) { const k = q.t / q.life, z = q.r * Math.sin(Math.min(1, k * 1.25) * Math.PI * 0.62); c.globalAlpha = k > 0.8 ? (1 - k) * 5 : 1; paper(c, q.col, circ(q.x, q.y, Math.max(0.1, z)), { shadow: 1 }); c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(q.x - z * 0.3, q.y - z * 0.35, z * 0.25, 0, TAU); c.fill(); } c.globalAlpha = 1; shine(pizza.shape); c.restore(); };
      if (!g.done) {
        if (g.inn < 1) { const a = g.inn, r = from.r * (1 - a) + 34 * s * a; peel(from.x, from.y + (g.go ? g.inn * H * 0.5 : 0), from.r * 1.14, wide ? 0.5 : 0); show(from.x + (ox - from.x) * a, from.y + (oy - from.y) * a - Math.sin(a * Math.PI) * 40, r); }
        else { pizza.baked = Math.min(1, g.p); c.save(); c.globalAlpha = 0.95; show(ox, oy + 4, (33 + g.p * 4) * s * (1 + Math.sin(time * 13) * 0.012 * g.p)); c.restore(); }
      } else { const a = g.out || 0; rays(from.x, from.y, from.r * 2.3, clamp(a, 0, 1) * 0.8); show(ox + (from.x - ox) * a, oy + (from.y - oy) * a, 34 * s * (1 - a) + from.r * a); nextButtonBake(); }
      hits.unshift({ x: from.x, y: from.y, r: from.r * 1.2, tap: () => g.done ? go('eat') : stages.bake.down(ox, oy) });
    },
    over() { // firelight, and how nearly done it is
      const k = g.zoom || 0; if (k > 0.01) { const R = Math.hypot(W, H) * 0.62, q = c.createRadialGradient(g.sx, g.sy, R * 0.12, g.sx, g.sy, R), f = 0.16 + 0.1 * g.heat + Math.sin(time * 11) * 0.02 + Math.sin(time * 7.3) * 0.02;
        q.addColorStop(0, `rgba(255,170,70,${f * k})`); q.addColorStop(0.4, `rgba(220,90,50,${0.17 * k})`); q.addColorStop(1, `rgba(95,20,45,${0.5 * k})`); c.fillStyle = q; c.fillRect(0, 0, W, H); }
      if (g.hot && !g.done) {
          const bw = 200, bx = wide ? W / 2 - 100 : W / 2 - 100, by = H - sb - (wide ? 44 : 100); paper(c, '#fff3d8', box(bx - 8, by - 8, bw + 16, 36, 18)); paper(c, '#f0a13c', box(bx, by, Math.max(20, bw * Math.min(1, g.p)), 20, 10), { shadow: 0 }); }
    },
    from: () => wide ? { x: 112 + sl, y: H * 0.45, r: 82 } : { x: W / 2, y: H - sb - 104 * traySize(), r: 88 * traySize() },
    hint() { const f = this.from(); return g.done ? null : g.go ? (g.hot ? { x: g.sx + 20, y: g.sy + 58 * U } : null) : { x: f.x, y: f.y, x2: g.ox, y2: g.oy }; }
  },
  eat: {
    place: () => v, pizzaAt() { const q = this.geo(); return { x: q.px, y: q.py, r: q.r / 1.1 }; },
    enter() {
      g.cuts = []; g.wedges = []; after(0.35, () => { actor.jump(v.id, 430); play.talk(v.id, 3, 1.2); }); g.left = []; g.used = {};
      const s = document.createElement('canvas'); s.width = s.height = 480; const x = s.getContext('2d'); x.translate(240, 240); x.scale(2.2, 2.2); drawPizza(x, pizza); g.pic = s;
    },
    geo() { return wide ? { px: W * 0.72 - sr, py: H * 0.52, r: Math.min(H * 0.4, W * 0.22), x: W * 0.27 + sl, y: H * 0.56, s: 1.25 * U, who: v } : { px: W / 2, py: H - sb - Math.min(150 * U, H * 0.2) - 14, r: Math.min(150 * U, H * 0.2), x: W / 2, y: st + (H - st) * 0.33, s: Math.min(1.3 * U, H / 580), who: v }; },
    cloth(q) { // the visitor sits at the far side of a table; on wide screens it is a round one beside them
      if (wide) { c.save(); c.translate(q.px, q.py); paper(c, shade(v.table, 1.6), circ(0, 10, q.r * 1.27), { shadow: 9, edge: 0 }); paper(c, v.table, circ(0, 0, q.r * 1.27), { shadow: 0, edge: 0.5 }); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 3; c.setLineDash([9, 9]); c.beginPath(); c.arc(0, 0, q.r * 1.2, 0, TAU); c.stroke(); c.setLineDash([]); c.restore(); return; }
      const y = Math.min(q.y + 74 * q.s, q.py - q.r * 0.82), f = view('dough').flat, k = f.width / W, from = edge + 14; c.drawImage(f, 0, from * k, f.width, (H - y) * k, 0, y, W, H - y);
      c.fillStyle = 'rgba(45,20,55,.16)'; c.fillRect(0, y + 8, W, 7); paper(c, shade(v.table, 1.2), box(-10, y - 3, W + 20, 12, 6), { shadow: 0, edge: 0.5 });
      paws(q.x, y, 76 * q.s, q.s * 0.95);
    },
    // Cuts always go through the middle, at the angle they were drawn, but never so close that a slice is too thin to hold.
    room(a) { a = ((a % Math.PI) + Math.PI) % Math.PI; const far = b => Math.min(...g.cuts.map(q => { const d = Math.abs(q - b) % Math.PI; return Math.min(d, Math.PI - d); }), 9), min = 0.6;
      for (let d = 0; d < Math.PI; d += 0.02) for (const s of [1, -1]) { const b = (a + d * s + Math.PI) % Math.PI; if (far(b) >= min) return b; } return a; },
    roll(a, from, to) { // finish the cut that was started, out to both crusts
      const q = this.geo(); g.cut = { a, from, to }; const f = from, t = to; play.roll();
      tween(0.2, k => { g.cut.from = f + (-1 - f) * k; g.cut.to = t + (1 - t) * k; }, () => {
        g.cuts.push(a); g.cut = null; play.cut('crust', g.cuts.length); buzz(18);
        for (const s of [-1, 1]) burst(q.px + Math.cos(a) * q.r * s * 0.88, q.py + Math.sin(a) * q.r * s * 0.88, 7, () => ({ vx: rnd(-90, 90), vy: rnd(-170, -30), g: 480, life: 0.6, kind: 'dot', color: '#d9964a', s: rnd(2, 5) }));
        if (g.cuts.length < CUTS) return;
        const ends = g.cuts.flatMap(b => [b, b + Math.PI]).sort((x, y) => x - y); g.wedges = ends.map((b, i) => [b, ends[i + 1] ?? ends[0] + TAU]); g.left = g.wedges.map((_, i) => i);
        play.stretch(); actor.jump(v.id, 380); tween(0.55, k => { g.gap = back(k); g.pull = k; });
      });
    },
    wedgeAt(a) { return g.wedges.findIndex(([p, q]) => { const b = p + ((a - p) % TAU + TAU) % TAU; return b < q; }); },
    sliceAt(x, y) { const q = this.geo(); if (Math.hypot(x - q.px, y - q.py) > q.r * 1.25) return -1; const a = Math.atan2(y - q.py, x - q.px), i = this.wedgeAt(a), d = j => Math.abs(((mid(j) - a) % TAU + TAU + Math.PI) % TAU - Math.PI);
      return g.left.includes(i) ? i : g.left.length ? g.left.reduce((m, j) => d(j) < d(m) ? j : m) : -1; },
    down(x, y) {
      if (g.end) return;
      const q = this.geo();
      if (g.cuts.length < CUTS) { if (!g.cut) g.wheel = { x, y, sx: x, sy: y }; return; }
      if (g.gap === undefined) return;
      if (g.hold || g.busy) { const n = this.sliceAt(x, y); if (n >= 0 && n !== g.fly?.i) { g.next = n; play.tap(); } return; } // one mouthful at a time, but they can line up the next one
      let i = this.sliceAt(x, y); if (i < 0 && Math.hypot(x - q.x, y - q.y) < 105 * q.s) i = g.left[0]; if (i === undefined || i < 0) return;
      g.hold = { i, x, y, moved: 0 }; play.pop();
    },
    move(x, y, dx, dy) {
      const w = g.wheel; if (w) { const q = this.geo(); w.x = x; w.y = y; const lx = x - w.sx, ly = y - w.sy, len = Math.hypot(lx, ly); if (len < q.r * 0.12) return;
        if (len < q.r * 0.55 || w.a === undefined) w.a = this.room(Math.atan2(ly, lx));
        const at = (px, py) => clamp(((px - q.px) * Math.cos(w.a) + (py - q.py) * Math.sin(w.a)) / q.r, -1, 1), t = at(x, y), u = at(w.sx, w.sy); w.from = Math.min(t, u); w.to = Math.max(t, u); w.t = t;
        if (Math.random() < 0.25) play.roll(); if (len > q.r * 1.25) { g.wheel = null; this.roll(w.a, w.from, w.to); } return; }
      if (g.hold) { g.hold.x = x; g.hold.y = y; g.hold.moved += Math.hypot(dx, dy); } },
    up() { // a tap or a drag both feed the visitor
      const w = g.wheel; g.wheel = null;
      if (w) { const q = this.geo(); if (Math.hypot(w.x - q.px, w.y - q.py) > q.r * 1.5) return; w.a === undefined ? this.roll(this.room(g.cuts.length ? g.cuts[g.cuts.length - 1] + Math.PI / 3 : Math.PI / 2), -1, -1) : this.roll(w.a, w.from, w.to); return; }
      const h = g.hold; if (!h) return; g.hold = null; const q = this.geo(), mx = q.x, my = q.y + (v.fy + 30) * q.s;
      g.busy = true; g.fly = { i: h.i, x: h.x, y: h.y }; tween(0.4, k => { const e = ease(k); g.fly.x = h.x + (mx - h.x) * e; g.fly.y = h.y + (my - h.y) * e; g.fly.k = 1 - e * 0.62; }, () => {
        g.fly = null; g.left = g.left.filter(j => j !== h.i); play.chomp(); if (!g.left.length) slow = 0.5; g.chew = 0.6; for (const t of [0, 0.16, 0.32]) after(t + 0.001, () => actor.kick(-2.4)); after(0.5, () => { play.gulp(); actor.kick(4); }); buzz(20);
        burst(mx, my, 10, () => ({ vx: rnd(-110, 110), vy: rnd(-140, 0), g: 420, life: 0.6, kind: 'dot', color: '#eebf77', s: rnd(2, 5) }));
        after(0.6, () => this.effect(h.i));
      });
    },
    // The surprise comes from what is on the slice, preferring one not seen yet on this pizza.
    effect(i) {
      const on = {}; for (const b of pizza.bits) { if (this.wedgeAt(Math.atan2(b.y, b.x)) === i) on[b.id] = 1; }
      let ids = Object.keys(on); if (!ids.length) ids = [...new Set(pizza.bits.map(b => b.id))];
      ids.push(...COMBOS.filter(([a, b]) => on[a] && on[b]).map(p => p.join('+')));
      const tried = id => g.used[id] || 0, known = id => id === 'cheese' || !!save.seen[id];
      ids.sort((a, b) => tried(a) - tried(b) || known(a) - known(b) || b.includes('+') - a.includes('+') || (a === 'cheese') - (b === 'cheese') || Math.random() - 0.5);
      const id = ids[0]; g.used[id] = tried(id) + 1;
      if (!known(id)) { save.seen[id] = 1; save.fresh = 1; store(); g.card = { id, k: 0 }; after(0.5, () => play.ding()); tween(2.6, k => g.card.k = k, () => g.card = null); }
      g.fx = { id, k: 0 }; play.surprise(id); actor.kick(5); tween((id.includes('+') ? 3.4 : 2.3) * (g.used[id] > 1 ? 0.62 : 1), k => { g.fx.k = k; }, () => { g.fx = null; g.busy = false; if (!g.left.length) return this.finish();
        if (g.left.includes(g.next)) { const q = this.geo(), a = mid(g.next); g.hold = { i: g.next, x: q.px + Math.cos(a) * q.r * 0.5, y: q.py + Math.sin(a) * q.r * 0.5, moved: 0 }; g.next = null; this.up(); } });
    },
    finish() { g.end = 0.001; keepPot(); play.burp(); after(0.45, () => { play.cheer(); play.talk(v.id, 5, 1.3); }); actor.id = v.id; actor.dance = true; const q = this.geo(); confetti(q.x, q.y, 50); encore(q); g.loved = v.likes.every(id => pizza.bits.some(b => b.id === id));
      if (g.loved) { play.fanfare(); for (let i = 0; i < 5; i++) after(0.25 + i * 0.3, () => burst(q.x + rnd(-80, 80), q.y + rnd(-20, 60), 6, () => ({ vx: rnd(-80, 80), vy: rnd(-190, -80), g: -30, life: 1.5, kind: 'heart', s: rnd(9, 20), vr: rnd(-1, 1) }))); } // both favourites were on it
      after(2.4, () => { g.photo = takePhoto(g.pic, g.loved); g.snap = 0; play.camera(); tween(0.45, k => g.snap = k); after(2.1, () => go('gift')); }); },
    update(dt) { const q = this.geo(), h = g.hold; actor.want = h ? clamp((h.x - q.x) / 260, -0.4, 0.4) : 0; if (!g.busy && !g.end && !h) actor.fidget(dt, v.id);
      if (g.gap && g.left.length && Math.random() < dt * 5) burst(q.px + rnd(-0.5, 0.5) * q.r, q.py - q.r * 0.3, 1, () => ({ vx: rnd(-8, 8), vy: rnd(-46, -26), life: 1.5, kind: 'steam', s: rnd(6, 11) }));
      if (g.end) g.end += dt; if (g.chew > 0) g.chew -= dt; if (g.fx) surpriseBits(dt, g.fx, this.geo()); },
    draw() {
      const q = this.geo(), chew = g.chew > 0, open = g.hold || g.fly; if (g.end) encoreBehind(g.end, q);
      perform(g.fx, q, { ...(wide ? {} : { hold: 76 }), mouth: open ? 1 : 0, chew: chew && !g.fx ? 0.4 + 0.6 * Math.abs(Math.sin(time * 14)) : 0, ...(g.busy || idle > 2.5 ? { look: wide ? 0.8 : 0, down: open ? 0 : 0.8 } : {}), happy: chew || g.end, ...(g.end ? encoreLook(g.end, v) : {}) });
      if (g.fx?.id === 'cheese' && g.fx.k < 0.32) { const my = q.y + (v.fy + 18) * q.s, d = g.fx.k / 0.32; c.strokeStyle = '#fbd365'; c.lineCap = 'round'; for (const s of [-1, 0, 1]) { c.lineWidth = 7 - d * 4; c.beginPath(); c.moveTo(q.x + s * 7, my); c.quadraticCurveTo(q.x + s * 30, (my + q.py) / 2 + 30 * (1 - d), q.x + (q.px - q.x) * d + s * 24, my + (q.py - my) * d); c.stroke(); } }
      this.cloth(q);
      c.save(); c.translate(q.px, q.py); paper(c, '#fff8ea', circ(0, 0, q.r * 1.1), { shadow: 7 }); paper(c, mix(v.table, '#ffffff', 0.78), circ(0, 0, q.r * 0.98), { shadow: 0 }); c.restore();
      const gap = (g.gap || 0) * 9;
      const wedge = (i, x, y, k) => { const [a0, a1] = g.wedges[i], z = q.r / 110 * k; c.save(); c.translate(x, y); c.scale(z, z); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 118, a0, a1); c.closePath(); c.clip(); c.drawImage(g.pic, -109, -109, 218, 218); c.restore(); };
      const carried = g.hold || g.fly;
      if (trans?.carry) ; else if (g.gap === undefined) { c.save(); c.translate(q.px, q.py); c.scale(q.r / 110, q.r / 110); c.drawImage(g.pic, -109, -109, 218, 218); const w = g.cut || (g.wheel?.a !== undefined ? g.wheel : null), lines = g.cuts.map(a => [a, -1, 1]); if (w) lines.push([w.a, w.from, w.to]);
        c.lineCap = 'round'; for (const [a, f, t] of lines) { const m = Math.cos(a), n = Math.sin(a), l = p => clamp(p * 104, -reach(pizza.shape, a + Math.PI) * 91, reach(pizza.shape, a) * 91); for (const [col, lw] of [[mix(v.table, '#ffffff', 0.78), 5], ['rgba(110,50,25,.45)', 1.5]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(m * l(f), n * l(f)); c.lineTo(m * l(t), n * l(t)); c.stroke(); } } c.restore(); }
      else for (const i of g.left) if (!carried || carried.i !== i) { const o = i === g.next ? gap + 9 + Math.sin(time * 9) * 3 : gap; wedge(i, q.px + Math.cos(mid(i)) * o, q.py + Math.sin(mid(i)) * o, 1); }
      if (carried) { const k = carried.k || 1.08, d = 58 * q.r / 110 * k; wedge(carried.i, carried.x - Math.cos(mid(carried.i)) * d, carried.y - Math.sin(mid(carried.i)) * d, k); }
      if (g.pull < 1 && pizza.bits.some(b => b.id === 'cheese')) for (const [a] of g.wedges) for (const d of [0.35, 0.55, 0.72]) { // cheese strings as the slices part
        const m = Math.cos(a), n = Math.sin(a), o = gap * 0.6; c.strokeStyle = '#fbd365'; c.globalAlpha = Math.min(1, (1 - g.pull) * 3); c.lineWidth = 6 * (1 - g.pull) + 1; c.lineCap = 'round'; c.beginPath(); c.moveTo(q.px + m * q.r * d - n * o, q.py + n * q.r * d + m * o); c.lineTo(q.px + m * q.r * d + n * o, q.py + n * q.r * d - m * o); c.stroke(); c.globalAlpha = 1; }
      if (g.cuts.length < CUTS) { // the pizza wheel
        const w = g.cut || g.wheel, a = w?.a, t = g.cut ? g.cut.to : w?.t; let x = q.px + q.r * 0.8, y = q.py - q.r * 0.75 + Math.sin(time * 3) * 5;
        if (a !== undefined && t !== undefined) { x = q.px + Math.cos(a) * t * q.r; y = q.py + Math.sin(a) * t * q.r; } else if (g.cut) { x = q.px; y = q.py; } else if (w) { x = w.x; y = w.y; }
        c.save(); c.translate(x, y); c.scale(U, U); c.save(); c.rotate(0.5); paper(c, '#4fa3a5', box(-10, -104, 20, 78, 10), { shadow: 6 }); c.restore(); c.rotate(w ? (x + y) / 26 : 0); paper(c, '#dfe7ee', circ(0, 0, 30), { shadow: 5 }); paper(c, '#4fa3a5', circ(0, 0, 8), { shadow: 0 }); for (const h of [0, 2.1, 4.2]) paper(c, '#b9c6d1', circ(Math.cos(h) * 18, Math.sin(h) * 18, 3.5), { shadow: 0, edge: 0 }); c.restore();
      }
      surpriseFront(g.fx, q);
      if (g.photo) { const k = back(clamp(g.snap * 1.3, 0, 1)), w = Math.min(W * 0.62, H * 0.52, 330), h = w * 1.2; c.fillStyle = `rgba(59,34,51,${0.45 * Math.min(1, g.snap * 2)})`; c.fillRect(0, 0, W, H); rays(W / 2, H / 2, Math.max(W, H) * 0.6, clamp(g.snap * 2 - 0.6, 0, 1) * 0.7); c.save(); c.translate(W / 2, H / 2 + (1 - k) * H * 0.7); c.rotate(-0.06 + (1 - k) * 0.5); paper(c, '#fff8ea', box(-w / 2, -h / 2, w, h, 8), { shadow: 9 }); c.drawImage(g.photo, -w / 2, -h / 2, w, h); c.restore(); if (g.snap < 0.35) { c.fillStyle = `rgba(255,255,255,${1 - g.snap / 0.35})`; c.fillRect(0, 0, W, H); } }
      if (g.card) { const k = g.card.k, z = back(clamp(k * 5, 0, 1)) * clamp((1 - k) * 6, 0, 1), r = 40 * traySize(); if (z > 0.01) { c.save(); c.translate(wide ? W / 2 : W - 58 * traySize(), wide ? st + r + 12 : st + 84 + r); c.scale(z, z); c.rotate(0.06 + Math.sin(time * 6) * 0.05); paper(c, '#f9d976', box(-r, -r, r * 2, r * 2, r * 0.4), { shadow: 5 }); bookTile(g.card.id, r); c.restore(); } } // straight into the book
    },
    hint() { const q = this.geo(); return g.end || g.busy ? null : g.cuts.length < CUTS ? (h => ({ x: q.px - Math.cos(h) * q.r * 0.9, y: q.py - Math.sin(h) * q.r * 0.9, x2: q.px + Math.cos(h) * q.r * 0.9, y2: q.py + Math.sin(h) * q.r * 0.9 }))(this.room(g.cuts.length ? g.cuts[g.cuts.length - 1] + Math.PI / 3 : 1.2)) : { x: q.px + Math.cos(mid0()) * q.r * 0.5, y: q.py + Math.sin(mid0()) * q.r * 0.5, x2: q.x, y2: q.y + v.fy * q.s }; }
  },
  gift: {
    place: () => v,
    open() {
      if (g.open) return; g.open = 0.01; dropPot(); play.lid(); play.cheer(); play.fanfare(); actor.jump('snail', 420); confetti(W / 2, H * 0.6, 40); slow = 0.35;
      if (g.what === 'gift') save.gifts[v.id] = 1; if (g.what === 'paint') save.paints[v.id] = 1; store();
      tween(0.6, k => g.open = k, () => {
        if (g.what === 'party') { g.worn = true; g.balloons = Array.from({ length: 14 }, (_, i) => ({ x: W * (0.1 + 0.8 * ((i * 0.37) % 1)), y: H * 0.72 + i * 46, r: rnd(26, 38) * Math.min(U, 1.3), sp: rnd(62, 100), ph: rnd(0, 6), col: CONFETTI[i % 5] })); return; }
        after(1.15, () => { play.whoosh(); tween(0.7, k => g.wear = k, () => { g.worn = true; if (g.what === 'paint') { save.paint = v.id; store(); puff(g.sx, g.sy - 80, PAINTS[v.id].bricks[0], 26); play.splat(); } play.twinkle(); actor.jump('snail', 330); play.talk('snail', 3, 1.3); confetti(W / 2, H * 0.3, 20); }); });
      });
    },
    down() { this.open(); },
    enter() { g.had = !!save.gifts[v.id]; g.what = !g.had ? 'gift' : !save.paints[v.id] ? 'paint' : 'party'; g.box = 0; after(0.35, () => { play.talk(v.id, 3); g.talk = 0.5; }); },
    update(dt) { g.talk = Math.max(0, (g.talk || 0) - dt); for (const b of g.balloons || []) { b.y -= b.sp * dt; if (b.y < -80) b.y = H + 70; } if (!g.open && (g.box -= dt) <= 0) { g.box = 1.9; g.shut = time; if (time - born.last > 0.3) play.wiggle(); } },
    draw() {
      const u = Math.min(U, wide ? 1.2 : 1.4), s = (wide ? 0.95 : 1.05) * u, sx = wide ? W * 0.3 : W / 2, sy = wide ? H * 0.9 : H * 0.44 + st / 2, gx = wide ? W * 0.62 : W / 2 + 60 * u, gy = wide ? H * 0.76 : H * 0.74;
      const gifts = worn(); if (!g.had && !g.worn) delete gifts[v.id]; g.sx = sx; g.sy = sy;
      dumpling(sx, sy, s, { fire: 0.4, gifts, happy: !!g.open });
      visitorAt(wide ? W * 0.83 : W * 0.25, wide ? H * 0.6 : H * 0.73, 0.85 * u, { happy: !g.talk, mouth: g.talk ? Math.abs(Math.sin(time * 19)) * 0.6 : 0, look: 0.8, sy: 1 + Math.cos(beatNow(time) * TAU) * 0.035, rot: Math.sin(beatNow(time) * Math.PI) * 0.05 });
      const o = g.open || 0, sh = clamp(1 - (time - (g.shut ?? -9)) / 0.45, 0, 1), wob = o ? 0 : Math.sin(time * 34) * 0.09 * sh;
      c.save(); c.translate(gx, gy); c.rotate(wob); c.scale(1.1 * u, 1.1 * u); paper(c, '#e4695a', box(-44, -18, 88, 66, 8), { shadow: 6 }); paper(c, '#f9d976', box(-9, -18, 18, 66, 0), { shadow: 0 });
      c.save(); c.translate(o * 70, -20 - o * 40); c.rotate(o * 1.1); paper(c, '#d8574c', box(-51, -18, 102, 24, 8), { shadow: 4 }); paper(c, '#f9d976', shapes.leaf(0, -18, 34, 14, -0.6)); paper(c, '#f9d976', shapes.leaf(0, -18, 34, 14, -2.54)); c.restore(); c.restore();
      if (o && !g.worn && g.what !== 'party') { // the present takes the whole stage before it flies to the snail
        const w = ease(g.wear || 0), e = back(o), cx = gx + (W / 2 - gx) * o, cy = gy - 40 + (H * 0.42 - gy + 40) * e, on = o * (1 - w); c.fillStyle = `rgba(45,15,65,${0.5 * on})`; c.fillRect(0, 0, W, H); rays(cx, cy, Math.min(W, H) * 0.62, on);
        if (Math.random() < 0.3 * on) burst(cx + rnd(-90, 90), cy + rnd(-90, 90), 1, () => ({ life: 0.6, kind: 'spark', color: '#fff6c8', s: rnd(6, 12) }));
        c.save(); c.translate(cx + (sx - cx) * w, cy + (sy - 170 * s - cy) * w - Math.sin(w * Math.PI) * 40); c.rotate(Math.sin(time * 3) * 0.09); const z = 3.1 * u * e * (1 - w * 0.75); if (g.what === 'paint') { c.scale(z * 0.8, z * 0.8); paintPot(c, v.id); } else gift(c, v.id, 0, 0, z, time); c.restore(); }
      for (const b of g.balloons || []) { // balloons to pop, for anybody who already has every present
        const x = b.x + Math.sin(time * 1.4 + b.ph) * 12; c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, b.y + b.r); c.quadraticCurveTo(x + Math.sin(time * 3 + b.ph) * 9, b.y + b.r + 24, x, b.y + b.r + 46); c.stroke();
        paper(c, b.col, poly(x, b.y + b.r * 1.02, x - 6, b.y + b.r * 1.28, x + 6, b.y + b.r * 1.28), { shadow: 0 }); paper(c, b.col, shapes.ell(x, b.y, b.r * 0.9, b.r * 1.08), { shadow: 4, edge: 0.5 }); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(x - b.r * 0.35, b.y - b.r * 0.45, b.r * 0.14, b.r * 0.26, 0.5, 0, TAU); c.fill();
        hits.push({ x, y: b.y, r: b.r + 12, tap: () => { g.balloons = g.balloons.filter(q => q !== b); play.pop(); play.twinkle(); actor.kick(4); if (Math.random() < 0.4) actor.jump('snail', 360); burst(x, b.y, 14, i => ({ vx: rnd(-200, 200), vy: rnd(-220, 60), g: 420, life: rnd(0.5, 0.9), kind: i % 3 ? 'paper' : 'spark', color: i % 3 ? b.col : '#fff6c8', s: rnd(4, 9) })); } });
      }
      if (g.worn) nextButton(() => go('home'));
    },
    hint: () => g.open ? null : wide ? { x: W * 0.62, y: H * 0.78 } : { x: W / 2 + 60 * U, y: H * 0.75 }
  },
  book: { // everything found so far, and the photo album; tap one to see it again
    tabs() { [['stars', bookIcon], ['photos', cameraIcon], ['snail', shellIcon]].forEach(([id, icon], i) => button(W / 2 + (i - 1) * 70, st + 42, g.tab === id ? 33 : 27, g.tab === id ? '#b79ad9' : '#d8c8e6', icon, () => { g.tab = id; g.big = null; play.pop(); }, { key: id })); },
    enter() { g.tab = save.fresh === 2 ? 'photos' : 'stars'; save.fresh = 0; store(); },
    down() { if (g.big) { g.big = null; g.keep = 0; play.pop(); } }, up() { g.keep = 0; },
    show(id) {
      if (g.fx) return; if (!save.seen[id]) { play.plop(); g.no = id; tween(0.4, null, () => g.no = null); return; }
      const who = VISITORS[Math.floor(rnd(0, 6))]; g.who = who; g.fx = { id, k: 0 }; play.surprise(id); actor.kick(5); tween(id.includes('+') ? 3.4 : 2.3, k => { if (g.fx) g.fx.k = k; }, () => g.fx = null);
    },
    geo: () => ({ x: W / 2, y: H * 0.54, s: Math.min(1.5 * U, H / 330, W / 300), who: g.who }),
    update(dt) { if (g.fx) surpriseBits(dt, g.fx, this.geo()); if (g.keep) { g.keep += dt / 1.1; if (g.keep >= 1) { g.keep = 0; play.twinkle(); g.share = g.big; } } },
    closet(top, bottom) { // dress the snail in presents and paint the shell
      const m = 12, h = bottom - top, u = wide ? Math.min((W * 0.44) / 320, h / 250) : Math.min((W - 30) / 320, h * 0.4 / 215), sx = wide ? sl + W * 0.23 : W / 2, sy = wide ? top + h * 0.86 : top + 215 * u;
      dumpling(sx, sy, u, { fire: 0.5, happy: actor.y < 0 });
      const x0 = wide ? W * 0.47 : m, w = (wide ? W - sr - m : W - m) - x0, y0 = wide ? top : sy + 16, all = [...VISITORS.map(o => ['gift', o.id]), ['paint', ''], ...VISITORS.map(o => ['paint', o.id]), ['paint', 'gold']];
      paper(c, '#fff8ea', box(x0, y0, w, bottom - y0, 22), { shadow: 6 });
      const gap = (bottom - y0 - 16) / 4, r = Math.min(gap / 2 - 5, w / 8 - 5), cell = (i, n, row, tile) => { const x = x0 + w * (i + 0.5) / n, y = y0 + 8 + gap * (row + 0.5); tile(x, y); };
      all.forEach(([kind, id], i) => {
        const paintAt = i - 6, row = kind === 'gift' ? Math.floor(i / 3) : 2 + Math.floor(paintAt / 4), n = kind === 'gift' ? 3 : 4, col = kind === 'gift' ? i % 3 : paintAt % 4;
        const have = kind === 'gift' ? save.gifts[id] : !id || save.paints[id], on = kind === 'gift' ? have && !save.off[id] : save.paint === id, who = VISITORS.find(o => o.id === id);
        cell(col, n, row, (x, y) => button(x + (g.no === kind + id ? Math.sin(time * 50) * 5 : 0), y, r, on ? '#3f9b62' : have ? '#bfe3d0' : '#e6dcec', r => {
          if (!have && id === 'gold') { c.save(); c.globalAlpha *= 0.45; c.scale(r / 50, r / 50); paintPot(c, id); c.restore(); c.lineCap = 'round'; c.lineWidth = r * 0.13; for (const [col, k] of [['rgba(125,90,60,.2)', 1], ['#f0a13c', found() / (FOODS.length + COMBOS.length)]]) { c.strokeStyle = col; c.beginPath(); c.arc(0, 0, r * 0.76, -Math.PI / 2, -Math.PI / 2 + TAU * k); c.stroke(); } return; } // how much of the book is filled in
          if (!have) { c.globalAlpha *= 0.55; c.scale(r / 135, r / 135); drawVisitor(c, who, { t: 1, still: true }); return; } // whoever will bring it
          c.scale(r / 46, r / 46); if (kind === 'gift') gift(c, id, 0, id === 'tatters' ? -6 : 0, 0.95, time); else { c.scale(0.95, 0.95); if (id) paintPot(c, id); else { for (const [a, b, k] of [[-14, -11, 0], [14, -11, 1], [0, 9, 2]]) paper(c, PAINTS[''].bricks[k], box(a - 14, b - 9, 27, 18, 4), { shadow: 2 }); } }
        }, () => {
          if (!have && id === 'gold') { g.tab = 'stars'; return play.pop(); } // the way to earn it
          if (!have) { play.plop(); g.no = kind + id; tween(0.4, null, () => g.no = null); return; }
          if (kind === 'gift') { on ? save.off[id] = 1 : delete save.off[id]; play[on ? 'plop' : 'pop'](); } else { save.paint = id; play.splat(); puff(sx - 30 * u, sy - 90 * u, PAINTS[id].bricks[0], 24); }
          store(); actor.jump('snail', 360); if (!on) play.talk('snail', 2, 1.2);
        }, { square: true, key: kind + id }));
      });
      hits.push({ x: sx, y: sy - 80 * u, r: 95 * u, tap: () => { play.talk('snail', 3); actor.jump('snail', 430); } });
    },
    album(top, bottom) {
      const m = 12, cols = wide ? 6 : 3, rows = 12 / cols, cw = (W - sl - sr - m * 2) / cols, ch = (bottom - top) / rows, w = Math.min(cw - 10, (ch - 10) / 1.2), h = w * 1.2;
      for (let i = 0; i < 12; i++) { const x = sl + m + cw * (i % cols + 0.5), y = top + ch * (Math.floor(i / cols) + 0.5), src = save.photos[i], im = src && print(src); c.save(); c.translate(x, y); c.rotate(Math.sin(i * 2.7) * 0.05);
        if (!src) { c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 3; c.setLineDash([8, 8]); c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 8); c.stroke(); c.setLineDash([]); c.globalAlpha = 0.35; cameraIcon(w * 0.26); }
        else { paper(c, '#fff8ea', box(-w / 2, -h / 2, w, h, 5), { shadow: 5 }); if (im.complete && im.width) c.drawImage(im, -w / 2, -h / 2, w, h); }
        c.restore(); if (src) hits.push({ x, y, r: w * 0.55, tap: () => { g.big = src; play.camera(); } }); }
      if (g.big) { const w = Math.min(W * 0.78, (H - 150) / 1.2), h = w * 1.2, y = H / 2 - 22, im = print(g.big); hits = []; c.fillStyle = 'rgba(59,34,51,.6)'; c.fillRect(0, 0, W, H); paper(c, '#fff8ea', box(W / 2 - w / 2, y - h / 2, w, h, 8), { shadow: 9 }); if (im.complete && im.width) c.drawImage(im, W / 2 - w / 2, y - h / 2, w, h);
        // Hold to share, so it takes a grown-up.
        const by = y + h / 2 + 40; button(W / 2, by, 30, '#8fc4c7', () => { c.strokeStyle = '#fff8ea'; c.lineWidth = 5; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, 6); c.lineTo(0, -14); c.moveTo(-8, -7); c.lineTo(0, -15); c.lineTo(8, -7); c.moveTo(-12, 3); c.lineTo(-12, 14); c.lineTo(12, 14); c.lineTo(12, 3); c.stroke(); }, () => { g.keep = 0.01; }, { key: 'share' });
        if (g.keep) { c.strokeStyle = '#f9d976'; c.lineWidth = 7; c.beginPath(); c.arc(W / 2, by, 38, -Math.PI / 2, -Math.PI / 2 + TAU * g.keep); c.stroke(); } }
    },
    draw() {
      if (g.tab === 'snail') { this.closet(st + 82, H - sb - 12); this.tabs(); return; }
      if (g.tab === 'photos') { this.album(st + 82, H - sb - 12); if (!g.big) this.tabs(); return; }
      const pairs = COMBOS.map(p => p.join('+')), m = 12, top = st + 82, bottom = H - sb - m;
      const page = (x, y, w, h, list, cols, col) => {
        paper(c, '#fff8ea', box(x, y, w, h, 22), { shadow: 6 }); const rows = Math.ceil(list.length / cols), cw = (w - 16) / cols, ch = (h - 16) / rows, r = Math.min(cw, ch) / 2 - 5;
        list.forEach((id, i) => { const row = Math.floor(i / cols), short = row === rows - 1 ? (cols * rows - list.length) / 2 : 0; button(x + 8 + cw * (i % cols + 0.5 + short) + (g.no === id ? Math.sin(time * 50) * 5 : 0), y + 8 + ch * (row + 0.5), r, save.seen[id] ? col : '#e6dcec', r => bookTile(id, r), () => stages.book.show(id), { square: true, key: id }); });
      };
      if (wide) { const w = W - sl - sr - m * 3, a = w * 0.55; page(sl + m, top, a, bottom - top, FOODS, 4, '#bfe3d0'); page(sl + m * 2 + a, top, w - a, bottom - top, pairs, 3, '#f9d976'); }
      else { const h = bottom - top - m, a = h * 0.6; page(m, top, W - m * 2, a, FOODS, 4, '#bfe3d0'); page(m, top + a + m, W - m * 2, h - a, pairs, 4, '#f9d976'); }
      this.tabs();
      if (g.fx) { c.fillStyle = 'rgba(59,34,51,.55)'; c.fillRect(0, 0, W, H); const q = this.geo(); paper(c, g.who.sky, circ(q.x, q.y, Math.min(170 * q.s, W * 0.47, H * 0.45)), { shadow: 6 }); perform(g.fx, q); surpriseFront(g.fx, q); hits.push({ x: W / 2, y: H / 2, r: 9999, tap: () => {} }); }
    }
  }
};
const mid = i => (g.wedges[i][0] + g.wedges[i][1]) / 2, mid0 = () => g.wedges.length ? mid(g.left[0] ?? 0) : 0;
// A snapshot of the visitor with the whole pizza, kept in the book. The newest twelve are saved on this device.
function takePhoto(pic, loved) {
  const k = document.createElement('canvas'); k.width = 400; k.height = 480; const x = k.getContext('2d');
  x.fillStyle = '#fff8ea'; x.fillRect(0, 0, 400, 480); x.save(); x.beginPath(); x.rect(22, 22, 356, 372); x.clip(); x.translate(22, 22); drawPlace(x, v, 356, 372, time);
  x.save(); x.translate(178, 138); x.scale(1.18, 1.18); drawVisitor(x, v, { t: 1, happy: true, still: true }); x.restore();
  x.translate(178, 318); x.scale(1, 0.62); paper(x, '#fff8ea', circ(0, 0, 146), { shadow: 6 }); x.drawImage(pic, -138, -138, 276, 276); x.restore();
  if (loved) for (const [a, b, s] of [[56, 70, 3.4], [92, 112, 2], [340, 82, 2.6], [318, 132, 1.7]]) { x.save(); x.translate(a, b); x.rotate((a - 200) / 700); x.scale(s, s); const was = c; c = x; heart('#e4506a'); c = was; x.restore(); }
  x.font = '800 40px Grandstander, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#4a2a50'; x.fillText(v.name, 200, 439);
  save.photos = [k.toDataURL('image/jpeg', 0.8), ...save.photos].slice(0, 12); save.fresh = 2; store(); return k;
}
const prints = {};
function print(src) { if (!prints[src]) { prints[src] = new Image(); prints[src].src = src; } return prints[src]; }
async function sharePhoto(src) { // hand the picture to the phone's own share sheet, or download it
  const file = new File([await (await fetch(src)).blob()], 'pizza-snail.jpg', { type: 'image/jpeg' });
  try { if (navigator.canShare?.({ files: [file] })) return await navigator.share({ files: [file] }); } catch { return; }
  const a = document.createElement('a'); a.href = src; a.download = file.name; a.click();
}
function shellIcon(r) { const k = r / 32; c.scale(k, k); const p = PAINTS[save.paint] || PAINTS['']; paper(c, p.bricks[0], c => { c.arc(0, 3, 20, Math.PI * 0.95, Math.PI * 2.05); c.closePath(); }, { shadow: 2 }); paper(c, '#3b2233', circ(0, 3, 7), { shadow: 0, edge: 0 }); paper(c, '#b79ad9', box(-23, 8, 46, 9, 4), { shadow: 1 }); star(15, -13, 8); }
function cameraIcon(r) { const k = r / 32; c.scale(k, k); paper(c, '#fff8ea', c => { c.roundRect(-21, -11, 42, 28, 7); c.roundRect(-8, -18, 16, 12, 4); }, { shadow: 2 }); paper(c, '#7d5a3c', circ(0, 3, 9), { shadow: 0 }); paper(c, '#8fc4c7', circ(0, 3, 5), { shadow: 0 }); }

function nextButtonBake() { const x = W - 52 - sr, y = H - sb - 52; halo(x, y); button(x, y, 38, '#3f9b62', arrow, () => { play.pop(); go('eat'); }, { pulse: 1 }); }
function face(d) { // the dough has a face until it is rolled flat
  const y = -8 * d, squash = clamp(g.wob * 1.6, 0, 1), at = gaze(spot.x, spot.y), done = g.done ? 1 : 0;
  for (const s of [-1, 1]) { c.globalAlpha = 0.6; blush(c, s * 33, y + 11, 11); c.globalAlpha = 1; eye(c, s * 19, y - 5, 11.5, 13.5 * (1 - squash * 0.25), { ...at, open: lids(time, 2.2), iris: '#a8683c', skin: '#faeac9', happy: Math.max(done, squash * 0.9), side: s }); }
  lips(c, 0, y + 9, { open: squash * 0.55 * (1 - done), happy: done || squash * 0.4, t: time, s: 0.86 });
}
function slice() { paper(c, '#d9964a', c => { c.moveTo(-23, -12); c.quadraticCurveTo(0, -28, 23, -12); c.lineTo(19, -4); c.quadraticCurveTo(0, -16, -19, -4); c.closePath(); }, { shadow: 1 }); paper(c, '#fbd365', c => { c.moveTo(-19, -5); c.quadraticCurveTo(0, -17, 19, -5); c.lineTo(0, 24); c.closePath(); }, { shadow: 1 }); for (const [x, y] of [[-6, -5], [7, -3], [0, 8]]) paper(c, '#d8402f', circ(x, y, 4.4), { shadow: 0 }); }
function pencil() { paper(c, '#b79ad9', circ(0, 0, 17), { shadow: 3 }); c.rotate(0.7); paper(c, '#f9d976', box(-4, -11, 8, 15, 1.5), { shadow: 0 }); paper(c, '#fff3d8', poly(-4, 4, 4, 4, 0, 12), { shadow: 0, edge: 0 }); paper(c, '#e4695a', box(-4, -13, 8, 4, 1.5), { shadow: 0, edge: 0 }); }
function tick() { c.strokeStyle = '#fff8ea'; c.lineWidth = 7; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(-12, 1); c.lineTo(-3, 10); c.lineTo(13, -9); c.stroke(); }
function star(x, y, r) { paper(c, '#f0a13c', c => { for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, k = i % 2 ? r * 0.5 : r; c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } c.closePath(); }, { shadow: 1.5 }); }
function chick(k) { c.translate(0, -Math.abs(Math.sin(k * 30)) * 8); paper(c, '#f9d349', circ(0, 14, 26)); paper(c, '#f0a13c', poly(-6, 14, 6, 14, 0, 23), { shadow: 1 }); c.fillStyle = '#33233c'; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 10, 8, 3.6, 0, TAU); c.fill(); paper(c, '#eebb2e', shapes.leaf(s * 22, 14, 18, 7, s > 0 ? -0.5 : Math.PI + 0.5), { shadow: 1 }); } paper(c, '#fbf1df', poly(-24, -6, -14, -22, 0, -28, 14, -22, 24, -6, 12, -12, 0, -4, -12, -12), { shadow: 1.5 }); }
function grater() { // a little tin grater with a lump of cheese on top
  paper(c, '#fbd365', c => { c.moveTo(-17, -46); c.lineTo(15, -50); c.lineTo(19, -34); c.lineTo(-17, -32); c.closePath(); }, { shadow: 2 }); paper(c, '#dfe7ee', c => { c.moveTo(-15, -36); c.lineTo(15, -36); c.lineTo(21, 2); c.lineTo(-21, 2); c.closePath(); }, { shadow: 4, edge: 0.7 });
  c.fillStyle = 'rgba(70,90,120,.45)'; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { c.beginPath(); c.ellipse(-11 + x * 7.4 + (y % 2) * 2 - 1, -29 + y * 8, 2, 1.3, 0.4, 0, TAU); c.fill(); }
}
function bowlAt(x, y, r, id, full) {
  c.save(); c.translate(x, y); c.scale(r / 40, r / 40); paper(c, '#5cb5b5', circ(0, 0, 40), { shadow: 5, edge: 0.7 }); paper(c, '#f4fbf4', circ(0, 0, 35), { shadow: 0, edge: 0 }); paper(c, '#2f7780', circ(0, 1, 32), { shadow: 0, edge: 0 });
  c.fillStyle = 'rgba(20,40,60,.22)'; c.beginPath(); c.arc(0, 1, 32, 0, TAU); c.arc(2, 6, 30, 0, TAU, true); c.fill('evenodd');
  if (full) for (const [a, b, k] of [[-13, -10, 1], [12, -11, 3], [-9, 12, 5], [13, 10, 2], [0, 0, 4]]) { c.save(); c.translate(a, b); c.rotate(k); drawPiece(c, id); c.restore(); } else { c.globalAlpha = 0.6; c.scale(0.42, 0.42); drawFood(c, id); } c.restore();
}

/* ---------- Frame ---------- */
let nudge = 0;
function update(dt) {
  if (still) shake = slow = 0; if (slow > 0) { slow -= dt; dt *= 0.4; } // a breath of slow motion for the big moments
  for (const q of rips) q.t += dt; rips = rips.filter(q => q.t < 0.45);
  time += dt; idle += dt; lean.x += (lean.want - lean.x) * Math.min(1, dt * 6);
  if (idle > 9 && !wipe && !trans && KITCHEN.includes(stage)) { nudge -= dt; if (nudge < 0) { nudge = 8; peek.talk = 0.4; play.talk(v.id, 2, 1.1); actor.wiggle(); } } else nudge = 0; // a friendly reminder when nothing has happened for a while
  shake = Math.max(0, shake - dt);
  for (const w of [...tweens]) { if (!tweens.includes(w)) continue; w.t += dt; const k = Math.min(1, w.t / w.dur); w.step?.(k); if (k >= 1) { tweens = tweens.filter(x => x !== w); w.done?.(); } }
  if (gear && (gear += dt / 1.2) >= 1) openPanel();
  actor.update(dt); stages[stage].update?.(dt);
  for (const k of ['happy', 'talk', 'cool']) peek[k] = Math.max(0, peek[k] - dt); const goal = peekGoal(); peek.x = peek.x === null ? goal : peek.x + (goal - peek.x) * Math.min(1, dt * 7);
  for (const p of bits) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; }
  bits = bits.filter(p => p.t < p.life);
}
function draw() {
  hits = []; const S = stages[stage], T = trans, table = KITCHEN.includes(stage);
  c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  if (T && T.how !== 'slide') { // tilt between the table and the view beyond it
    const d = T.how === 'down' ? 1 : -1; c.save(); c.translate(0, -d * H * T.k); scenery(T.old); c.drawImage(T.snap, 0, 0, W, H); c.restore();
    c.save(); c.translate(0, d * H * (1 - T.k)); scenery(view(stage)); if (table) peeker(); S.draw(); c.restore();
  } else if (T) {
    scenery(view(stage)); if (table) peeker(); c.drawImage(T.snap, -W * T.k, 0, W, H); c.save(); c.translate(W * (1 - T.k), 0); S.draw(); c.restore();
  } else {
    const q = S.camera?.(); c.save(); if (shake && ['chop', 'visit', 'top', 'eat'].includes(stage)) c.translate(0, Math.sin(time * 90) * 3);
    if (q && q.k > 0) { const mx = W / 2, my = H * 0.46; g.sx = q.x + (mx - q.x) * q.k; g.sy = q.y + (my - q.y) * q.k; c.translate(g.sx, g.sy); c.scale(q.z, q.z); c.translate(-q.x, -q.y); }
    scenery(view(stage)); if (table && !wide) peeker(); S.draw(); if (table && wide) peeker(); bits.forEach(drawBit); c.restore(); S.over?.();
  }
  if (T?.carry) { const a = T.carry, b = T.to, k = T.k, z = (a.r + (b.r - a.r) * k) * (1 + Math.sin(k * Math.PI) * 0.12) / 100; c.save(); c.translate(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k - Math.sin(k * Math.PI) * 34); c.rotate(Math.sin(k * Math.PI) * 0.12); c.scale(z, z); drawPizza(c, pizza); c.restore(); }
  if (!intro) corner();
  if (idle > 3.5 && !wipe && !T) { const h = S.hint?.(); if (h) { const k = (idle * 0.6) % 1, e = h.x2 === undefined ? 0 : clamp(k * 1.5 - 0.15, 0, 1), tap = h.x2 === undefined ? Math.abs(Math.sin(idle * 3)) * 14 : 0; c.save(); c.globalAlpha = Math.min(1, (idle - 3.5) * 2) * (h.x2 === undefined ? 1 : Math.min(1, (1 - k) * 6)); c.translate(h.x + ((h.x2 ?? h.x) - h.x) * e + tap * 0.5, h.y + ((h.y2 ?? h.y) - h.y) * e + tap + Math.sin(k * 14) * (h.wave || 0)); c.scale(U, U); drawHand(c); c.restore(); } }
  for (const q of rips) { const k = q.t / 0.45; c.strokeStyle = `rgba(255,255,255,${0.8 * (1 - k)})`; c.lineWidth = 6 * (1 - k); c.beginPath(); c.arc(q.x, q.y, 8 + ease(k) * 30, 0, TAU); c.stroke(); c.fillStyle = `rgba(255,246,200,${1 - k})`; for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + q.x, d = 14 + ease(k) * 34; c.beginPath(); c.arc(q.x + Math.cos(a) * d, q.y + Math.sin(a) * d, 3.4 * (1 - k), 0, TAU); c.fill(); } }
  if (wipe) { // a paper circle closes over the screen between stages
    const [wx, wy] = iris || [W / 2, H / 2], R = Math.hypot(Math.max(wx, W - wx), Math.max(wy, H - wy)) * (1 - wipe); c.fillStyle = '#cf6347'; c.beginPath(); c.rect(0, 0, W, H); c.arc(wx, wy, Math.max(0, R), 0, TAU, true); c.fill('evenodd'); }
}

/* ---------- Touch: one finger at a time. A new touch takes over from one that is only resting on the glass ---------- */
let finger = null, last = null, stirred = 0; // stirred: when the finger in charge last moved
const at = e => [e.clientX / scale, e.clientY / scale];
function down(x, y) { idle = 0; Object.assign(ptr, { x, y, t: time }); last = [x, y]; setSide(x / W * 2 - 1); if (rips.length < 6) rips.push({ x, y, t: 0 }); if (wipe || trans) return; if (intro) return stages.home.down(); for (let i = hits.length - 1; i >= 0; i--) { const h = hits[i]; if (Math.hypot(x - h.x, y - h.y) < h.r) { pressed = { key: h.key, t: time }; if (h.key) buzz(8); return h.tap(x, y); } } if (stage === 'visit' || (stage === 'home' && !g.chosen)) return poke(x, y); stages[stage].down?.(x, y); }
function move(x, y) { idle = 0; Object.assign(ptr, { x, y, t: time }); if (!wipe && !trans) stages[stage].move?.(x, y, x - last[0], y - last[1]); last = [x, y]; }
function up() { gear = 0; stages[stage].up?.(); }
canvas.addEventListener('pointerdown', e => { unlock(); const now = performance.now(); if (finger !== null) { if (now - stirred < 350) return; up(); } finger = e.pointerId; stirred = now; try { canvas.setPointerCapture(finger); } catch {} down(...at(e)); });
canvas.addEventListener('pointermove', e => { if (e.pointerId !== finger) return; const [x, y] = at(e); if (Math.hypot(x - last[0], y - last[1]) < 2) return; stirred = performance.now(); move(x, y); });
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { if (e.pointerId === finger) { finger = null; up(); unlock(); if (g.share) { const p = g.share; g.share = null; sharePhoto(p); } guard(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden) return; if (finger !== null) { finger = null; up(); } keepPot(); });
addEventListener('pagehide', () => keepPot());
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('touchmove', e => { if (!panelBox.open) e.preventDefault(); }, { passive: false });
// Android's back swipe is easy to do by accident. During a pizza it acts like the home button, so it takes two.
let caught = !!history.state?.pizza;
function guard() { if (!caught && stage !== 'home') { history.pushState({ pizza: 1 }, ''); caught = true; } }
addEventListener('popstate', () => {
  caught = false; if (panelBox.open) return panelBox.close(); if (stage === 'home') return history.back();
  if (time - homeArmed < 3 || stage === 'book') go('home'); else { homeArmed = time; play.tap(); } guard();
});

/* ---------- The grown-ups' panel. It is ordinary HTML, so it can be read aloud and used with a keyboard ---------- */
const panelBox = document.getElementById('grown-ups'), field = n => panelBox.querySelector(`[name=${n}]`);
function openPanel() { gear = 0; panel = -9; finger = null; for (const n of ['music', 'sound', 'calm', 'buzz']) field(n).checked = save[n]; field('photos').disabled = !save.photos.length; field('reset').textContent = 'Start again from the beginning'; panelBox.showModal(); }
panelBox.addEventListener('change', e => { const n = e.target.name; save[n] = e.target.checked; if (n === 'music' || n === 'sound') setOn(n, save[n]); if (n === 'calm') still = steady.matches || save.calm; if (n === 'buzz') buzz(20); store(); });
panelBox.addEventListener('click', e => {
  const n = e.target.name; if (n === 'done') panelBox.close();
  if (n === 'photos') { save.photos = []; if (save.fresh === 2) save.fresh = 0; store(); e.target.disabled = true; }
  if (n === 'reset') { if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = 'Tap again to clear every present, paint, surprise and photo'; return; } const { music, sound, calm, buzz } = save; save = { gifts: {}, off: {}, paints: {}, paint: '', seen: {}, photos: [], music, sound, calm, buzz }; dropPot(); pizza = null; store(); panelBox.close(); arrive('home'); }
});
panelBox.addEventListener('close', () => { delete field('reset').dataset.sure; prev = performance.now(); });
addEventListener('resize', layout);

actor.reset(); layout(); getReady(); intro = 2.4; go('home', true);
document.fonts?.load('800 40px Grandstander');
let prev = 0, live = true;
function frame(now) {
  // Slow devices get a slightly softer picture instead of a jerky one.
  if (live && now - prev < 200 && sharp > 1.5) { late = Math.max(0, late + (now - prev > 24 ? 1 : -1)); if (late > 75) { late = 0; sharp = Math.min(sharp, dpr) - 0.3; layout(); } }
  if (live && !panelBox.open) { update(Math.min(0.05, (now - prev) / 1000)); draw(); } prev = now; requestAnimationFrame(frame); }
requestAnimationFrame(frame);
// Test hooks, only with ?debug in the address.
if (DEBUG) window.__p = { play, stages, rehearse, actor, setScene, pause() { live = false; }, step(s) { for (let i = 0; i < s * 30; i++) update(1 / 30); draw(); }, down, move, up, go, start, layout, VISITORS, FOODS, get state() { return { stage, g, pizza, spot, tray, W, H, scale, next: nextSpot(), hits: hits.map(h => [h.x, h.y, h.r]), save, v }; } };
