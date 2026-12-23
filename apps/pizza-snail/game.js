import { FOODS, DOUGHS, INNER, VISITORS, OVEN, paper, shapes, mix, reach, doughPath, drawFood, drawPiece, drawPizza, drawVisitor, drawSnail, drawPlace, drawTable, drawHand, gift } from './art.js';
import { play, unlock, setMuted, isMuted } from './sound.js';

const { circ, box, poly } = shapes, TAU = Math.PI * 2;
const canvas = document.getElementById('game'), c = canvas.getContext('2d');
const DEBUG = new URLSearchParams(location.search).has('debug');
const SAUCES = [['tomato', '#d9482f'], ['pesto', '#6f9e3f'], ['squash', '#f0a030']];
const MAX_PICKS = 4, MAX_BITS = 70, SLICES = 6;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
const ease = k => 1 - (1 - k) ** 3;
const back = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;

/* ---------- Saved progress ---------- */
const KEY = 'pizza-snail';
let save = { gifts: {}, seen: {}, muted: false };
try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY)) }; } catch {}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
setMuted(save.muted);

/* ---------- Layout: the short side is 400 units on phones, up to 600 on tablets. U is how much roomier than a phone it is ---------- */
let W = 400, H = 800, U = 1, scale = 1, dpr = 1, wide = false, st = 0, sb = 0, sl = 0, sr = 0, tray, spot;
function layout() {
  const cs = getComputedStyle(document.documentElement), inset = n => parseFloat(cs.getPropertyValue(n)) || 0;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = innerWidth, h = innerHeight;
  const short = clamp(Math.min(w, h) / 1.35, 400, 600); U = short / 400;
  scale = Math.min(w, h) / short; W = w / scale; H = h / scale; wide = W > H;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  [st, sb, sl, sr] = ['--st', '--sb', '--sl', '--sr'].map(n => inset(n) / scale);
  if (wide) {
    const tw = 172 * traySize(); tray = { x: W - tw - sr, y: 0, w: tw + sr, h: H };
    spot = { x: sl + (tray.x - sl) / 2, y: H / 2 + 8, r: Math.min((tray.x - sl) * 0.4, H * 0.42) };
  } else {
    const th = 122 * traySize(); tray = { x: 0, y: H - th - sb, w: W, h: th + sb };
    const top = st + 84, room = tray.y - top - 84;
    spot = { x: W / 2, y: top + room / 2, r: Math.min(W * 0.43, room / 2) };
  }
  backdrop = null;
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
let time = 0, idle = 0, tweens = [], bits = [], hits = [], shake = 0;
const tween = (dur, step, done) => tweens.push({ t: 0, dur, step, done });
const after = (dur, fn) => tween(dur, null, fn);
function burst(x, y, n, make) { for (let i = 0; i < n && bits.length < 220; i++) bits.push({ x, y, vx: 0, vy: 0, g: 0, life: 1, t: 0, rot: rnd(0, 6), vr: rnd(-5, 5), s: 6, ...make(i) }); }
const CONFETTI = ['#e4695a', '#f9d976', '#4fa3a5', '#b79ad9', '#f0a13c', '#fff3d8'];
const confetti = (x, y, n = 36) => burst(x, y, n, i => ({ vx: rnd(-190, 190), vy: rnd(-360, -90), g: 480, life: rnd(1, 1.8), kind: i % 5 ? 'paper' : 'heart', color: CONFETTI[i % 6], s: rnd(5, 9) }));
const puff = (x, y, color = '#fff8ea', n = 10) => burst(x, y, n, () => { const a = rnd(0, TAU), v = rnd(30, 120); return { vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5, kind: 'dot', color, s: rnd(4, 9) }; });
function drawBit(p) {
  c.save(); c.globalAlpha = Math.min(1, (1 - p.t / p.life) * 3); c.translate(p.x, p.y);
  if (p.kind === 'dot') { c.fillStyle = p.color; c.beginPath(); c.arc(0, 0, p.s * (1 + p.t / p.life * 0.5), 0, TAU); c.fill(); }
  else if (p.kind === 'bubble') { c.strokeStyle = 'rgba(255,255,255,.95)'; c.fillStyle = 'rgba(150,215,235,.45)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, p.s, 0, TAU); c.fill(); c.stroke(); }
  else if (p.kind === 'popcorn') { c.rotate(p.rot); paper(c, '#fff8ea', c => { circ(-5, 0, 7)(c); circ(5, -2, 7)(c); circ(1, 6, 6)(c); }, { edge: 0, shadow: 1.5 }); paper(c, '#f6cf45', circ(0, 1, 3), { shadow: 0, edge: 0 }); }
  else if (p.kind === 'heart') { c.rotate(p.rot * 0.1); c.scale(p.s / 7, p.s / 7); heart('#e4506a'); }
  else { c.rotate(p.rot); c.scale(1, Math.cos(p.rot * 2)); c.fillStyle = p.color; c.fillRect(-p.s, -p.s * 0.6, p.s * 2, p.s * 1.2); }
  c.restore();
}
function heart(color) { paper(c, color, c => { c.moveTo(0, 9); c.bezierCurveTo(-16, -3, -8, -14, 0, -5); c.bezierCurveTo(8, -14, 16, -3, 0, 9); }, { shadow: 1.5 }); }

/* ---------- Buttons. Drawn fresh each frame, and the drawing registers the touch area ---------- */
function button(x, y, r, color, draw, tap, { pulse = 0, square = false } = {}) {
  const k = 1 + pulse * 0.07 * Math.sin(time * 5);
  c.save(); c.translate(x, y); c.scale(k, k);
  paper(c, color, square ? box(-r, -r, r * 2, r * 2, r * 0.42) : circ(0, 0, r), { shadow: 4 });
  draw(r); c.restore();
  hits.push({ x, y, r: Math.max(r + 5, 30), tap });
}
const arrow = r => paper(c, '#fff8ea', poly(-r * 0.32, -r * 0.5, r * 0.55, 0, -r * 0.32, r * 0.5), { shadow: 2 });
function nextButton(tap) { const [x, y] = nextSpot(); button(x, y, 38, '#3f9b62', arrow, () => { play.pop(); tap(); }, { pulse: 1 }); }
let homeArmed = -9;
function corner() {
  const armed = time - homeArmed < 3, x = 38 + sl, y = 40 + st;
  // Two taps to leave, so a stray palm doesn't lose the pizza.
  if (stage === 'home') button(x + 6, y + 6, 32, '#b79ad9', r => bookIcon(r), () => { play.pop(); go('book'); }, { pulse: save.fresh ? 1 : 0 });
  else button(x + (armed ? 8 : 0), y + (armed ? 8 : 0), armed ? 36 : 25, armed ? '#e4695a' : '#fff3d8', r => { const k = r / 25, col = armed ? '#fff8ea' : '#7d5a3c'; c.scale(k, k); paper(c, col, poly(-14, 0, 0, -13, 14, 0), { shadow: 0 }); paper(c, col, c => { c.rect(-9, 0, 18, 11); }, { shadow: 0, edge: 0 }); }, () => { play.tap(); if (armed || stage === 'book') go('home'); else homeArmed = time; }, { pulse: armed ? 1 : 0 });
  button(W - 38 - (wide && stage !== 'home' && usesTray() ? tray.w : sr), y, 25, '#fff3d8', () => {
    paper(c, '#7d5a3c', poly(-14, -5, -7, -5, 1, -12, 1, 12, -7, 5, -14, 5), { shadow: 0, edge: 0 }); c.strokeStyle = isMuted() ? '#e4695a' : '#7d5a3c'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath();
    if (isMuted()) { c.moveTo(6, -5); c.lineTo(15, 5); c.moveTo(15, -5); c.lineTo(6, 5); } else { c.arc(2, 0, 7, -0.8, 0.8); c.moveTo(11, -9); c.arc(2, 0, 13, -0.75, 0.75); } c.stroke();
  }, () => { save.muted = !isMuted(); setMuted(save.muted); store(); play.tap(); });
}
const usesTray = () => ['dough', 'sauce', 'top'].includes(stage);
function drawTray() { paper(c, '#fff3d8', wide ? box(tray.x, -20, tray.w + 20, H + 40, 26) : box(-10, tray.y, W + 20, tray.h + 30, 26), { shadow: -5 }); }
function text(s, x, y, size, color = '#4a2a50', align = 'center') { c.font = `800 ${size}px Grandstander, system-ui, sans-serif`; c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(s, x, y); }

/* ---------- The pizza being made ---------- */
let stage = 'home', v = VISITORS[0], pizza, g = {}; // g holds whatever the current stage needs
function newPizza() { const s = document.createElement('canvas'); s.width = s.height = 400; return { shape: 'round', sauce: s, bits: [], baked: 0, picks: [], cells: new Set() }; }
const toPizza = (x, y) => [(x - spot.x) / spot.r * 100, (y - spot.y) / spot.r * 100];
function pullInside(x, y, edge = 0.78) { const a = Math.atan2(y, x), d = Math.hypot(x, y), m = 100 * INNER * edge * reach(pizza.shape, a); return d > m ? [Math.cos(a) * m, Math.sin(a) * m] : [x, y]; }
const sauceCells = shape => { const n = []; for (let y = -90; y <= 90; y += 18) for (let x = -90; x <= 90; x += 18) if (Math.hypot(x, y) < 100 * INNER * reach(shape, Math.atan2(y, x)) - 4) n.push([x, y]); return n; };
function atPizza(fn) { c.save(); c.translate(spot.x, spot.y); c.scale(spot.r / 100, spot.r / 100); fn(); c.restore(); }
function board() { atPizza(() => { paper(c, '#c98f58', circ(0, 0, 112), { shadow: 6 }); c.strokeStyle = '#b97e4a'; c.lineWidth = 2; for (const r of [104, 60, 24]) { c.beginPath(); c.arc(r / 9, 0, r, 0, TAU); c.stroke(); } }); }

function visitorAt(x, y, s, f = {}) { c.save(); c.translate(x, y); c.rotate(f.rot || 0); c.scale(s * (f.sx || 1), s * (f.sy || 1)); drawVisitor(c, f.who || v, { t: time, ...f }); if (f.extra) f.extra(); c.restore(); }
function wish(x, y, s, tail = -1) { // speech bubble with two pictures
  c.save(); c.translate(x, y); c.scale(s, s);
  paper(c, '#fff8ea', c => { c.roundRect(-74, -38, 148, 76, 30); }, { shadow: 4 });
  paper(c, '#fff8ea', poly(tail * 20 - 12, 34, tail * 20 + 12, 34, tail * 42, 58), { shadow: 0, edge: 0 });
  v.likes.forEach((id, i) => { c.save(); c.translate(i ? 33 : -33, 0); const k = 0.56 + 0.04 * Math.sin(time * 4 + i * 2); c.scale(k, k); drawFood(c, id); c.restore(); });
  c.restore();
}

/* ---------- Surprises: what each topping, and each pair, does to whoever eats it. q is where they stand ---------- */
const COMBOS = [['chilli', 'corn'], ['blueberry', 'spinach'], ['mushroom', 'egg'], ['fish', 'onion'], ['tomato', 'olive'], ['pepper', 'broccoli'], ['chilli', 'fish'], ['mushroom', 'blueberry']];
// Would adding this topping to the ones picked make a pair nobody has seen yet?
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
  if (id === 'corn') return { sy: 1 + Math.sin(time * 34) * 0.05 * hold, mouth: 0.5 };
  if (id === 'olive') return { eyes: 1 + hold * 1.1, look: Math.sin(k * 22), mouth: 0.25 };
  if (id === 'broccoli') return { ...grow(s => { c.scale(s, s); c.translate(0, -38); drawFood(c, 'broccoli'); }), down: -1, mouth: 0.4 };
  if (id === 'blueberry') return { tint: '#4d63b8', tintK: hold * 0.75, sx: 1 + hold * 0.42, sy: 1 - hold * 0.04, mouth: 0.2, rot: Math.sin(k * 20) * 0.1 * hold };
  if (id === 'fish') return { mouth: 0.3 + 0.3 * Math.sin(k * 40), look: Math.sin(k * 9) };
  if (id === 'spinach') return { dy: -hill * 70, rot: Math.sin(k * 12) * 0.12, happy: true };
  if (id === 'egg') return { ...grow(s => { c.scale(s * 0.85, s * 0.85); c.translate(0, -34); if (k < 0.32) { c.rotate(Math.sin(k * 90) * 0.12); drawFood(c, 'egg'); } else chick(k); }), down: -1, mouth: 0.4 };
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
  if (f.id === 'mushroom+blueberry') for (const d of [-1, 1]) { c.save(); c.translate(d * 88 * hold, 44 * hold - Math.abs(Math.sin(k * 20 + d)) * 26 * hold); c.scale(1 - hold * 0.48, 1 - hold * 0.48); if (hold > 0.05) drawVisitor(c, v, { t: time + d, happy: true, tint: d > 0 ? '#4d63b8' : '#e2b893', tintK: 0.4 }); c.restore(); }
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
// Draw a visitor in the middle of a surprise, or just as they are when f is empty.
function perform(f, q, base = {}) { const l = surpriseLook(f, q.who); surpriseBehind(f, q); visitorAt(q.x + (l.dx || 0) * q.s, q.y + (l.dy || 0) * q.s + (base.dy || 0), q.s, { who: q.who, ...base, ...l }); }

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
let backdrop = null, wipe = 0;
function go(name, instant) {
  const swap = () => { tweens = []; bits = []; g = {}; stage = name; idle = 0; homeArmed = -9; backdrop = null; stages[name].enter?.(); if (!instant) tween(0.32, k => wipe = 1 - ease(k), () => wipe = 0); };
  if (instant) return swap();
  if (wipe) return;
  play.whoosh(); wipe = 0.001; tween(0.28, k => wipe = Math.max(0.001, k * k), swap);
}
function start(who) { v = who; pizza = newPizza(); play.babble(v.voice); go('visit'); }

const stages = {
  home: {
    place: () => VISITORS[0],
    draw() {
      const n = Object.keys(save.gifts).length, sx = wide ? W * 0.27 + sl / 2 : W / 2, sy = wide ? H * 0.88 : st + 84 + (H - st) * 0.37, s = wide ? Math.min(0.92 * U, W * 0.5 / 320) : Math.min(U, (H - st) / 620);
      const ty = st + (wide ? 44 : 52);
      for (const [d, col] of [[4, '#3b2233'], [0, '#fff8ea']]) { c.lineJoin = 'round'; c.font = '800 44px Grandstander, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeStyle = '#3b2233'; c.lineWidth = 10; c.strokeText('Pizza Snail', sx, ty + d); if (!d) text('Pizza Snail', sx, ty, 44, col); }
      const hop = g.hop || 0;
      c.save(); c.translate(sx, sy - Math.sin(hop * Math.PI) * 30); c.scale(s, s); drawSnail(c, { t: time, fire: 0.5, gifts: save.gifts, happy: hop > 0, walk: 1 }); c.restore();
      hits.push({ x: sx, y: sy - 90 * s, r: 110 * s, tap: () => { play.babble(300); if (!g.hop) tween(0.5, k => g.hop = k, () => g.hop = 0); confetti(sx, sy - 180 * s, 8); } });
      const cols = 3, area = wide ? { x: W * 0.52, w: W * 0.48 - sr - 14, y: 76, h: H - 92 } : { x: 8, w: W - 16, y: sy + 22, h: H - sb - sy - 34 };
      const cw = area.w / cols, r = Math.min(cw / 2 - 6, area.h / 4 - 6), row = Math.min(area.h / 2, r * 2 + 34);
      VISITORS.forEach((o, i) => {
        const x = area.x + cw * (i % cols + 0.5), y = area.y + area.h / 2 + (Math.floor(i / cols) - 0.5) * row;
        const lead = i === g.lead;
        button(x, y, r, o.table, r => { paper(c, o.sky, box(-r * 0.88, -r * 0.88, r * 1.76, r * 1.76, r * 0.34), { shadow: 0 }); c.save(); c.translate(0, r * 0.02 + Math.sin(time * 2.4 + i) * 2); c.scale(r / 128, r / 128); drawVisitor(c, o, { t: time + i, look: Math.sin(time * 0.7 + i) }); c.restore(); }, () => start(o), { square: true, pulse: lead ? 0.6 : 0 });
        if (save.gifts[o.id]) { c.save(); c.translate(x + r * 0.76, y - r * 0.76); c.scale(1.3, 1.3); heart('#e4506a'); c.restore(); }
        if (lead) g.at = { x, y };
      });
    },
    enter() { const i = VISITORS.findIndex(o => !save.gifts[o.id]); g.lead = i < 0 ? Math.floor(rnd(0, 6)) : i; },
    hint: () => g.at
  },
  visit: {
    place: () => v,
    enter() { g.x = 1; tween(1.1, k => g.x = 1 - ease(k), () => { g.ask = 0.01; play.babble(v.voice); tween(0.5, k => g.ask = back(k)); }); },
    draw() {
      const s = (wide ? 1.35 : 1.45) * U, y = H * (wide ? 0.6 : 0.58), x = (wide ? W * 0.62 : W / 2) + g.x * W;
      const talk = g.ask && idle < 1.5 ? Math.abs(Math.sin(time * 9)) * 0.5 : 0;
      visitorAt(x, y - Math.abs(Math.sin(g.x * 14)) * 24, s, { mouth: talk, rot: g.x * -0.15 });
      if (g.ask) { wish(wide ? W * 0.36 : W / 2, wide ? H * 0.36 : y - 148 * s, 1.12 * U * g.ask, wide ? 1 : -1); nextButton(() => go('dough')); text(v.name, wide ? W * 0.36 : x, wide ? H * 0.62 : y + s * 124, 28, v.id === 'blink' ? '#fff8ea' : '#4a2a50'); }
      hits.unshift({ x, y, r: 90 * s, tap: () => { play.babble(v.voice); idle = 0; } });
    }
  },
  dough: { // squash the ball flat, then pick a cutter
    enter() { g.flat = 0; g.want = 0; g.pin = null; g.wob = 0; },
    press(x, y, amount) {
      if (g.want >= 1) return; g.want = Math.min(1, g.want + amount); g.wob = 1;
      if (g.want >= 1) after(0.35, () => { play.ding(); g.ready = true; confetti(spot.x, spot.y, 14); });
    },
    down(x, y) { g.pin = { x, y }; if (g.want < 1) { play.squish(); puff(x, y, '#fff3d8', 6); } this.press(x, y, 0.16); g.run = 0; },
    move(x, y) { if (!g.pin) return; g.run += Math.hypot(x - g.pin.x, y - g.pin.y); g.pin = { x, y }; if (g.run > 60) { g.run = 0; if (g.want < 1) play.squish(); this.press(x, y, 0.07); } },
    up() { g.pin = null; },
    update(dt) { g.flat += (g.want - g.flat) * Math.min(1, dt * 9); g.wob *= Math.exp(-dt * 5); },
    draw() {
      board();
      const w = Math.sin(time * 24) * g.wob * 0.07, k = 0.5 + 0.5 * g.flat + (g.stamp || 0);
      atPizza(() => { c.scale(k + w, k - w);
        if (g.flat < 0.97) { const d = 1 - g.flat; paper(c, '#f4dcae', circ(0, 0, 97), { shadow: 5 + d * 14 }); paper(c, '#faeac9', circ(-12 * d, -14 * d, 97 - 10 - d * 26), { shadow: 0, edge: 0 }); if (!g.ready) face(d); }
        else { drawPizza(c, pizza, { top: false }); if (!g.ready) face(0); } });
      if (g.pin && g.want < 1) { c.save(); c.translate(g.pin.x, g.pin.y - 6); c.scale(U, U); paper(c, '#8b5a3c', box(-92, -7, 184, 14, 7), { shadow: 6 }); paper(c, '#d9a066', box(-64, -19, 128, 38, 12), { shadow: 6 }); c.restore(); }
      drawTray();
      DOUGHS.forEach((d, i) => { const p = slot(i, 5), on = pizza.shape === d && g.ready; c.save(); c.globalAlpha = g.ready ? 1 : 0.35;
        const draw = r => { c.scale(r / 140, r / 140); paper(c, '#f4dcae', doughPath(d, 100), { shadow: 6 }); paper(c, '#faeac9', doughPath(d, 80), { shadow: 0 }); };
        button(p.x, p.y, p.r, on ? '#3f9b62' : '#eec79a', draw, () => { if (!g.ready) return; pizza.shape = d; play.puff(); puff(spot.x, spot.y, '#fff3d8', 22); tween(0.3, k => g.stamp = 0.12 * Math.sin(k * Math.PI), () => g.stamp = 0); }); c.restore(); });
      if (g.ready) nextButton(() => go('sauce'));
    },
    hint: () => g.ready ? null : { x: spot.x - 50, y: spot.y, x2: spot.x + 50, y2: spot.y }
  },
  sauce: {
    enter() { g.col = 0; g.cells = sauceCells(pizza.shape); },
    paint(x, y) {
      const [px, py] = toPizza(x, y); if (Math.hypot(px, py) > 112) return;
      const s = pizza.sauce.getContext('2d'); s.save(); s.translate(200, 200); s.scale(2, 2); s.beginPath(); doughPath(pizza.shape, 100 * INNER)(s); s.clip();
      s.fillStyle = SAUCES[g.col][1];
      const from = g.last || [px, py], n = Math.ceil(Math.hypot(px - from[0], py - from[1]) / 6) || 1;
      for (let i = 1; i <= n; i++) { const qx = from[0] + (px - from[0]) * i / n, qy = from[1] + (py - from[1]) * i / n;
        s.beginPath(); s.arc(qx, qy, 21, 0, TAU); s.arc(qx + rnd(-16, 16), qy + rnd(-16, 16), 10, 0, TAU); s.fill();
        g.cells.forEach(([a, b], j) => { if (Math.hypot(a - qx, b - qy) < 24) pizza.cells.add(j); }); }
      s.strokeStyle = mix(SAUCES[g.col][1], '#ffffff', 0.25); s.lineWidth = 2; s.beginPath(); s.arc(px, py, 13, rnd(0, 6), rnd(0, 6)); s.stroke(); s.restore();
      g.last = [px, py];
      if (!g.done && pizza.cells.size > g.cells.length * 0.7) { g.done = true; play.ding(); }
    },
    down(x, y) { g.last = null; g.spoon = { x, y }; g.on = true; play.splat(); this.paint(x, y); g.run = 0; },
    move(x, y) { if (!g.on) return; g.run += Math.hypot(x - g.spoon.x, y - g.spoon.y); g.spoon = { x, y }; if (g.run > 45) { g.run = 0; play.splat(); } this.paint(x, y); },
    up() { g.on = false; },
    draw() {
      board(); atPizza(() => drawPizza(c, pizza)); drawTray();
      SAUCES.forEach(([id, col], i) => { const p = slot(i, 3); button(p.x, p.y, p.r, g.col === i ? '#3f9b62' : '#eec79a', r => { paper(c, '#fff8ea', circ(0, 0, r * 0.86), { shadow: 2 }); paper(c, col, circ(0, 0, r * 0.7), { shadow: 0 }); c.scale(r / 110, r / 110); drawFood(c, ['tomato', 'spinach', 'pepper'][i]); }, () => { g.col = i; play.plop(); }); });
      if (g.on) { c.save(); c.translate(g.spoon.x, g.spoon.y); c.scale(U, U); c.rotate(0.6); paper(c, '#8b5a3c', box(-6, -120, 12, 106, 6), { shadow: 6 }); paper(c, '#d9a066', circ(0, 0, 23), { shadow: 6 }); paper(c, SAUCES[g.col][1], circ(0, 0, 16), { shadow: 0 }); c.restore(); }
      if (g.done) nextButton(() => { // fill any gaps they left
        const s = pizza.sauce.getContext('2d'); s.save(); s.globalCompositeOperation = 'destination-over'; s.translate(200, 200); s.scale(2, 2); s.fillStyle = SAUCES[g.col][1]; s.beginPath(); doughPath(pizza.shape, 100 * INNER - 2)(s); s.fill(); s.restore(); go('pick'); });
    },
    hint: () => g.done ? null : { x: spot.x - spot.r * 0.55, y: spot.y, x2: spot.x + spot.r * 0.55, y2: spot.y, wave: 26 }
  },
  pick: { // choose up to four things from the shelf
    draw() {
      const cols = wide ? 6 : W / H > 0.62 ? 4 : 3, rows = 12 / cols, left = 10 + sl, top = st + (wide ? 84 : U > 1 ? 170 : 190) * (U > 1 ? 1.2 : 1), bottom = H - sb - (wide ? 92 : 100);
      const cw = (W - left - 10 - sr) / cols, ch = (bottom - top) / rows, r = Math.min(cw, ch) / 2 - 5;
      const z = U > 1 ? 1.2 : 1, vx = wide ? sl + 130 : W / 2 - 122 * z;
      visitorAt(vx, st + (wide ? 45 : 118) * z, (wide ? 0.36 : 0.55) * z, { look: 0.6 }); wish(vx + (wide ? 106 : 158) * z, st + (wide ? 42 : 106) * z, (wide ? 0.82 : 1.15) * z, -1);
      for (let i = 0; i < rows; i++) paper(c, '#a86c43', box(left - 4, top + ch * (i + 1) - Math.max(4, ch / 2 - r) - 2, W - left - sr - 2, 11, 4), { shadow: 5 });
      FOODS.forEach((id, i) => {
        const x = left + cw * (i % cols + 0.5), y = top + ch * (Math.floor(i / cols) + 0.5), on = pizza.picks.includes(id), want = v.likes.includes(id);
        button(x, y, r, on ? '#3f9b62' : want ? '#f9d976' : '#fff3d8', r => { c.scale(r / 66, r / 66); c.rotate(on ? Math.sin(time * 7 + i) * 0.09 : 0); drawFood(c, id); if (save.seen[id]) star(44, -44, 13); if (!on && mystery(id)) { c.rotate(Math.sin(time * 4) * 0.15); paper(c, '#8a63b8', circ(-42, -42, 17), { shadow: 2 }); text('?', -42, -40, 26, '#fff8ea'); } }, () => {
          if (on) { pizza.picks = pizza.picks.filter(p => p !== id); play.plop(); }
          else if (pizza.picks.length < MAX_PICKS) { pizza.picks.push(id); play.pop(); puff(x, y, '#fff8ea', 8); if (want) play.babble(v.voice); }
          else { play.plop(); shake = 0.3; }
        }, { square: true, pulse: want && !on && pizza.picks.length < MAX_PICKS ? 0.5 : 0 });
        if (want && !on && !g.at) g.at = { x, y };
      });
      const y = H - sb - 48, x0 = wide || U > 1 ? W / 2 - 100 : 48;
      for (let i = 0; i < MAX_PICKS; i++) { const x = x0 + i * 66 + (shake ? Math.sin(time * 60) * 5 : 0); paper(c, '#fff3d8', circ(x, y, 30), { shadow: 3 }); if (pizza.picks[i]) { c.save(); c.translate(x, y); c.scale(0.44, 0.44); drawFood(c, pizza.picks[i]); c.restore(); } }
      if (pizza.picks.length) button(W - 50 - sr, y, 38, '#3f9b62', arrow, () => { play.pop(); go('chop'); }, { pulse: 1 });
    },
    hint: () => pizza.picks.length ? null : g.at
  },
  chop: { // three chops each
    enter() { g.i = 0; g.cuts = 0; g.inn = 0; tween(0.4, k => g.inn = back(k)); g.knife = 0; g.run = 0; },
    chop() {
      if (g.busy || g.inn < 0.8) return; g.cuts++; play.chop(); shake = 0.12; navigator.vibrate?.(12); g.knife = 1; tween(0.22, k => g.knife = 1 - k);
      puff(spot.x + (g.cuts - 2) * 40, spot.y, '#fff8ea', 5);
      if (g.cuts < 3) return;
      g.busy = true; after(0.4, () => { play.pop(); tween(0.45, k => g.away = k, () => { g.away = 0; g.cuts = 0; g.i++; if (g.i >= pizza.picks.length) { g.i = 99; play.cheer(); after(0.5, () => go('top')); return; } g.busy = false; g.inn = 0; tween(0.35, k => g.inn = back(k)); }); });
    },
    down() { g.run = 0; g.p = true; this.chop(); },
    move(x, y, dx, dy) { if (!g.p) return; g.run += Math.hypot(dx, dy); if (g.run > 110) { g.run = 0; this.chop(); } },
    up() { g.p = false; },
    draw() {
      const r = spot.r, by = Math.min(H - sb - 52, spot.y + r + (wide ? 0 : 110)), n = pizza.picks.length;
      c.save(); c.translate(spot.x, spot.y); paper(c, '#c98f58', box(-r * 1.02, -r * 0.8, r * 2.04, r * 1.6, 26), { shadow: 8 }); paper(c, v.table, circ(r * 0.86, -r * 0.62, 9), { shadow: 0 }); c.strokeStyle = '#b97e4a'; c.lineWidth = 2.5; for (const y of [-0.4, 0.02, 0.46]) { c.beginPath(); c.moveTo(-r * 0.9, r * y); c.quadraticCurveTo(0, r * (y + 0.1), r * 0.9, r * y); c.stroke(); } c.restore();
      const bowl = i => wide ? [W - sr - 64, H / 2 + (i - (n - 1) / 2) * 90] : [W / 2 + (i - (n - 1) / 2) * 92, by];
      const id = pizza.picks[g.i];
      pizza.picks.forEach((p, i) => { const [x, y] = bowl(i); bowlAt(x, y, 38, p, i < g.i); });
      if (id) {
        const [bx, bq] = bowl(g.i), a = ease(g.away || 0), k = r / 82 * g.inn * (1 - a * 0.8), sw = 100 / (g.cuts + 1);
        c.save(); c.translate(spot.x + (bx - spot.x) * a, spot.y + (bq - spot.y) * a - Math.sin(a * Math.PI) * 60); c.scale(k, k);
        for (let i = 0; i <= g.cuts; i++) { c.save(); c.translate((i - g.cuts / 2) * 9, (i % 2 ? 3 : -3) * Math.min(1, g.cuts)); c.beginPath(); c.rect(-50 + i * sw - (i ? 0 : 20), -70, sw + (i && i < g.cuts ? 0 : g.cuts ? 20 : 40), 140); c.clip(); drawFood(c, id); c.restore(); }
        c.restore();
        if (!g.busy || g.knife > 0) { const kx = spot.x + (Math.min(g.cuts, 2) - 1) * r * 0.32, ky = spot.y - r * (0.95 - g.knife * 0.6) + Math.sin(time * 4) * 5; c.save(); c.translate(kx, ky); paper(c, '#dfe7ee', c => { c.roundRect(-9, -62, 18, 104, [3, 3, 9, 9]); }, { shadow: 7 }); paper(c, '#4fa3a5', box(-13, -124, 26, 68, 12), { shadow: 7 }); c.restore(); }
      }
    },
    hint: () => ({ x: spot.x, y: spot.y })
  },
  top: {
    enter() { g.sel = 'cheese'; g.list = ['cheese', ...pizza.picks]; },
    drop(x, y) {
      let [px, py] = toPizza(x, y); if (Math.hypot(px, py) > 118 || pizza.bits.length >= MAX_BITS) return; [px, py] = pullInside(px, py);
      const b = { id: g.sel, x: px, y: py, rot: rnd(0, TAU), s: rnd(0.92, 1.12), fall: 50 }; pizza.bits.push(b); g.last = { x, y }; play.plop(); tween(0.16, k => b.fall = 50 * (1 - k * k), () => b.fall = 0);
    },
    down(x, y) { g.on = true; g.pos = { x, y }; g.last = null; this.drop(x, y); },
    grab(id, x, y) { g.sel = id; g.on = true; g.pos = { x, y }; g.last = null; play.pop(); },
    move(x, y) { if (!g.on) return; g.pos = { x, y }; if (!g.last) { if (Math.hypot(x - spot.x, y - spot.y) < spot.r * 0.9) this.drop(x, y); } else if (Math.hypot(x - g.last.x, y - g.last.y) > 34) this.drop(x, y); },
    up() { g.on = false; },
    draw() {
      board(); atPizza(() => drawPizza(c, pizza)); drawTray();
      g.list.forEach((id, i) => { const p = slot(i, g.list.length); g['p' + i] = p; const on = g.sel === id; c.save(); if (on) { c.beginPath(); c.arc(p.x, p.y, p.r + 4, 0, TAU); c.fillStyle = '#3f9b62'; c.fill(); } bowlAt(p.x, p.y, p.r - 2, id, true); c.restore(); hits.push({ x: p.x, y: p.y, r: p.r + 4, tap: (x, y) => stages.top.grab(id, x, y) }); });
      if (g.on && g.pos) { c.save(); c.translate(g.pos.x, g.pos.y - 26); const k = spot.r / 100 * 1.2; c.scale(k, k); drawPiece(c, g.sel); c.restore(); }
      if (pizza.bits.length >= 4) nextButton(() => go('bake'));
    },
    hint: () => pizza.bits.length ? null : { x: g.p0.x, y: g.p0.y, x2: spot.x, y2: spot.y }
  },
  bake: {
    place: () => v,
    enter() { g.p = 0; g.inn = 0; g.heat = 0.55; },
    slide() { if (g.go) return; g.go = true; play.whoosh(); tween(0.7, k => g.inn = ease(k), () => { g.hot = true; play.puff(); }); },
    down(x, y) { if (!g.go) return this.slide(); if (g.hot && !g.done) { g.heat = 1.15; g.p += 0.05; play.crackle(); burst(g.ox, g.oy, 6, () => ({ vx: rnd(-90, 90), vy: rnd(-200, -80), g: 240, life: 0.7, kind: 'dot', color: '#f9c04e', s: rnd(2, 4) })); } },
    update(dt) {
      if (g.hot && !g.done) { g.p += dt / 6; g.heat += (0.6 - g.heat) * dt * 2; if (Math.random() < dt * 2) play.crackle();
        if (g.p >= 1) { g.done = true; g.heat = 0.25; pizza.baked = 1; play.ding(); play.cheer(); tween(0.8, k => g.out = back(k)); confetti(g.ox, g.oy, 24); } }
    },
    draw() {
      const s = wide ? Math.min(1.35 * U, (W - 200) / 330) : 1.18 * U, x = W / 2 + (wide ? (U > 1 ? 50 : 0) : 6), y = wide ? H * 0.88 : H * 0.6, ox = g.ox = x + OVEN.x * s, oy = g.oy = y + OVEN.y * s;
      c.save(); c.translate(x, y); c.scale(s, s); drawSnail(c, { t: time, fire: g.hot ? g.heat : 0.35, gifts: save.gifts, happy: g.done || g.heat > 0.8 }); c.restore();
      const from = stages.bake.from();
      const show = (px, py, r) => { c.save(); c.translate(px, py); c.scale(r / 100, r / 100); drawPizza(c, pizza); c.restore(); };
      if (!g.done) {
        if (g.inn < 1) { const a = g.inn, r = from.r * (1 - a) + 34 * s * a; if (!g.go) { c.save(); c.translate(from.x, from.y); paper(c, '#c98f58', circ(0, 0, from.r * 1.14), { shadow: 6 }); c.restore(); } show(from.x + (ox - from.x) * a, from.y + (oy - from.y) * a - Math.sin(a * Math.PI) * 40, r); }
        else { pizza.baked = Math.min(1, g.p); c.save(); c.globalAlpha = 0.95; show(ox, oy + 4, 33 * s); c.restore();
          const bw = 200, bx = wide ? W / 2 - 100 : W / 2 - 100, by = wide ? 26 + st : H - sb - 100; paper(c, '#fff3d8', box(bx - 8, by - 8, bw + 16, 36, 18)); paper(c, '#f0a13c', box(bx, by, Math.max(20, bw * Math.min(1, g.p)), 20, 10), { shadow: 0 }); }
      } else { const a = g.out || 0; show(ox + (from.x - ox) * a, oy + (from.y - oy) * a, 34 * s * (1 - a) + from.r * a); nextButtonBake(); }
      hits.unshift({ x: from.x, y: from.y, r: from.r * 1.2, tap: () => g.done ? go('eat') : stages.bake.down(ox, oy) });
    },
    from: () => wide ? { x: 112 + sl, y: H * 0.45, r: 82 } : { x: W / 2, y: H - sb - 104 * traySize(), r: 88 * traySize() },
    hint() { const f = this.from(); return g.done ? null : g.go ? (g.hot ? { x: g.ox, y: g.oy } : null) : { x: f.x, y: f.y, x2: g.ox, y2: g.oy }; }
  },
  eat: {
    place: () => v,
    enter() {
      g.cuts = 0; g.left = [...Array(SLICES).keys()]; g.mouth = 0; g.off = Array(SLICES).fill(0); g.used = {};
      const s = document.createElement('canvas'); s.width = s.height = 480; const x = s.getContext('2d'); x.translate(240, 240); x.scale(2.2, 2.2); drawPizza(x, pizza); g.pic = s;
    },
    geo() { return wide ? { px: W * 0.72 - sr, py: H * 0.52, r: Math.min(H * 0.4, W * 0.22), x: W * 0.27 + sl, y: H * 0.56, s: 1.25 * U, who: v } : { px: W / 2, py: H - sb - Math.min(150 * U, H * 0.2) - 14, r: Math.min(150 * U, H * 0.2), x: W / 2, y: st + (H - st) * 0.33, s: Math.min(1.3 * U, H / 580), who: v }; },
    sliceAt(x, y) { const q = this.geo(); if (Math.hypot(x - q.px, y - q.py) > q.r * 1.25) return -1; const a = (Math.atan2(y - q.py, x - q.px) + TAU) % TAU, i = Math.floor(a / TAU * SLICES);
      return g.left.includes(i) ? i : g.left.length ? g.left.reduce((m, j) => { const d = j => Math.abs(((j + 0.5) * TAU / SLICES - a + Math.PI * 3) % TAU - Math.PI); return d(j) < d(m) ? j : m; }) : -1; },
    down(x, y) {
      if (g.end) return;
      const q = this.geo();
      if (g.cuts < SLICES / 2) { if (g.cut) return; g.cut = 0.01; play.whoosh(); tween(0.35, k => g.cut = k, () => { g.cut = 0; g.cuts++; play.chop(); if (g.cuts === SLICES / 2) { play.pop(); tween(0.3, k => g.gap = back(k)); } }); return; }
      if (g.hold || g.busy) return; // one mouthful at a time
      let i = this.sliceAt(x, y); if (i < 0 && Math.hypot(x - q.x, y - q.y) < 105 * q.s) i = g.left[0]; if (i === undefined || i < 0) return;
      g.hold = { i, x, y, moved: 0 }; play.pop();
    },
    move(x, y, dx, dy) { if (g.hold) { g.hold.x = x; g.hold.y = y; g.hold.moved += Math.hypot(dx, dy); } },
    up() { // a tap or a drag both feed the visitor
      const h = g.hold; if (!h) return; g.hold = null; const q = this.geo(), mx = q.x, my = q.y + (v.fy + 16) * q.s;
      g.busy = true; g.fly = { i: h.i, x: h.x, y: h.y }; tween(0.4, k => { const e = ease(k); g.fly.x = h.x + (mx - h.x) * e; g.fly.y = h.y + (my - h.y) * e; g.fly.k = 1 - e * 0.45; }, () => {
        g.fly = null; g.left = g.left.filter(j => j !== h.i); play.chomp(); g.chew = 0.6; navigator.vibrate?.(20);
        burst(mx, my, 10, () => ({ vx: rnd(-110, 110), vy: rnd(-140, 0), g: 420, life: 0.6, kind: 'dot', color: '#eebf77', s: rnd(2, 5) }));
        after(0.6, () => this.effect(h.i));
      });
    },
    // The surprise comes from what is on the slice, preferring one not seen yet on this pizza.
    effect(i) {
      const on = {}; for (const b of pizza.bits) { const a = (Math.atan2(b.y, b.x) + TAU) % TAU; if (Math.floor(a / TAU * SLICES) === i) on[b.id] = 1; }
      let ids = Object.keys(on); if (!ids.length) ids = [...new Set(pizza.bits.map(b => b.id))];
      ids.push(...COMBOS.filter(([a, b]) => on[a] && on[b]).map(p => p.join('+')));
      const tried = id => g.used[id] || 0, known = id => id === 'cheese' || !!save.seen[id];
      ids.sort((a, b) => tried(a) - tried(b) || known(a) - known(b) || b.includes('+') - a.includes('+') || (a === 'cheese') - (b === 'cheese') || Math.random() - 0.5);
      const id = ids[0]; g.used[id] = tried(id) + 1;
      if (!known(id)) { save.seen[id] = 1; save.fresh = 1; store(); g.card = { id, k: 0 }; after(0.5, () => play.ding()); tween(2.6, k => g.card.k = k, () => g.card = null); }
      g.fx = { id, k: 0 }; play.fx[id](); tween(id.includes('+') ? 3.4 : 2.3, k => { g.fx.k = k; }, () => { g.fx = null; g.busy = false; if (!g.left.length) this.finish(); });
    },
    finish() { g.end = true; play.cheer(); play.babble(v.voice); const q = this.geo(); confetti(q.x, q.y, 50); after(1.5, () => go('gift')); },
    update(dt) { if (g.chew > 0) g.chew -= dt; if (g.fx) surpriseBits(dt, g.fx, this.geo()); },
    draw() {
      const q = this.geo(), chew = g.chew > 0, open = g.hold || g.fly;
      perform(g.fx, q, { dy: g.end ? -Math.abs(Math.sin(time * 8)) * 26 : 0, mouth: open ? 1 : chew ? Math.abs(Math.sin(time * 18)) * 0.5 : 0, down: open ? 0 : 0.8, happy: chew || g.end });
      if (g.fx?.id === 'cheese' && g.fx.k < 0.32) { const my = q.y + (v.fy + 18) * q.s, d = g.fx.k / 0.32; c.strokeStyle = '#fbd365'; c.lineCap = 'round'; for (const s of [-1, 0, 1]) { c.lineWidth = 7 - d * 4; c.beginPath(); c.moveTo(q.x + s * 7, my); c.quadraticCurveTo(q.x + s * 30, (my + q.py) / 2 + 30 * (1 - d), q.x + (q.px - q.x) * d + s * 24, my + (q.py - my) * d); c.stroke(); } }
      c.save(); c.translate(q.px, q.py); paper(c, '#fff8ea', circ(0, 0, q.r * 1.1), { shadow: 7 }); paper(c, mix(v.table, '#ffffff', 0.3), circ(0, 0, q.r * 0.98), { shadow: 0 }); c.restore();
      const gap = (g.gap || 0) * 9;
      const wedge = (i, x, y, k) => { const a0 = i / SLICES * TAU, a1 = (i + 1) / SLICES * TAU, m = (a0 + a1) / 2, z = q.r / 110 * k; c.save(); c.translate(x, y); c.scale(z, z); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 118, a0, a1); c.closePath(); c.clip(); c.drawImage(g.pic, -109, -109, 218, 218); c.restore(); return m; };
      const mid = i => (i + 0.5) / SLICES * TAU, carried = g.hold || g.fly;
      if (!g.gap) { c.save(); c.translate(q.px, q.py); c.scale(q.r / 110, q.r / 110); c.drawImage(g.pic, -109, -109, 218, 218); c.strokeStyle = 'rgba(120,60,30,.55)'; c.lineWidth = 3; for (let i = 0; i < g.cuts; i++) { const a = i / SLICES * TAU; c.beginPath(); c.moveTo(Math.cos(a) * 100, Math.sin(a) * 100); c.lineTo(-Math.cos(a) * 100, -Math.sin(a) * 100); c.stroke(); } c.restore(); }
      else for (const i of g.left) if (!carried || carried.i !== i) wedge(i, q.px + Math.cos(mid(i)) * gap, q.py + Math.sin(mid(i)) * gap, 1);
      if (carried) { const k = carried.k || 1.08, d = 58 * q.r / 110 * k; wedge(carried.i, carried.x - Math.cos(mid(carried.i)) * d, carried.y - Math.sin(mid(carried.i)) * d, k); }
      if (g.cut) { const a = g.cuts / SLICES * TAU, d = (g.cut * 2 - 1) * q.r; c.save(); c.translate(q.px + Math.cos(a) * d, q.py + Math.sin(a) * d); paper(c, '#4fa3a5', box(-9, -78, 18, 66, 9), { shadow: 6 }); c.rotate(g.cut * 12); paper(c, '#dfe7ee', circ(0, 0, 25), { shadow: 5 }); paper(c, '#4fa3a5', circ(0, 0, 7), { shadow: 0 }); paper(c, '#b9c6d1', circ(15, 0, 3), { shadow: 0, edge: 0 }); c.restore(); }
      surpriseFront(g.fx, q);
      if (g.card) { const k = g.card.k, z = back(clamp(k * 5, 0, 1)) * clamp((1 - k) * 6, 0, 1), r = 40 * traySize(); if (z > 0.01) { c.save(); c.translate(wide ? W / 2 : W - 58 * traySize(), wide ? st + r + 12 : st + 84 + r); c.scale(z, z); c.rotate(0.06 + Math.sin(time * 6) * 0.05); paper(c, '#f9d976', box(-r, -r, r * 2, r * 2, r * 0.4), { shadow: 5 }); bookTile(g.card.id, r); c.restore(); } } // straight into the book
    },
    hint() { const q = this.geo(); return g.end || g.busy ? null : g.cuts < 3 ? { x: q.px, y: q.py } : { x: q.px + Math.cos(mid0()) * q.r * 0.5, y: q.py + Math.sin(mid0()) * q.r * 0.5, x2: q.x, y2: q.y + v.fy * q.s }; }
  },
  gift: {
    place: () => v,
    open() { if (g.open) return; g.open = 0.01; play.pop(); play.cheer(); save.gifts[v.id] = 1; store(); confetti(W / 2, H * 0.6, 40); tween(0.5, k => g.open = k, () => after(0.7, () => { play.whoosh(); tween(0.7, k => g.wear = k, () => { g.worn = true; play.ding(); confetti(W / 2, H * 0.3, 20); }); })); },
    down() { this.open(); },
    enter() { g.had = !!save.gifts[v.id]; play.babble(v.voice); },
    draw() {
      const u = Math.min(U, wide ? 1.2 : 1.4), s = (wide ? 0.95 : 1.05) * u, sx = wide ? W * 0.3 : W / 2, sy = wide ? H * 0.9 : H * 0.44 + st / 2, gx = wide ? W * 0.62 : W / 2 + 60 * u, gy = wide ? H * 0.76 : H * 0.74;
      const gifts = { ...save.gifts }; if (!g.had && !g.worn) delete gifts[v.id];
      c.save(); c.translate(sx, sy); c.scale(s, s); drawSnail(c, { t: time, fire: 0.4, gifts, happy: !!g.open }); c.restore();
      visitorAt(wide ? W * 0.83 : W * 0.25, wide ? H * 0.6 : H * 0.73, 0.85 * u, { happy: true, sy: 1 + Math.sin(time * 7) * 0.03 });
      const o = g.open || 0, wob = o ? 0 : Math.sin(time * 9) * 0.05 * (Math.sin(time * 2) > 0);
      c.save(); c.translate(gx, gy); c.rotate(wob); c.scale(1.1 * u, 1.1 * u); paper(c, '#e4695a', box(-44, -18, 88, 66, 8), { shadow: 6 }); paper(c, '#f9d976', box(-9, -18, 18, 66, 0), { shadow: 0 });
      c.save(); c.translate(o * 70, -20 - o * 40); c.rotate(o * 1.1); paper(c, '#d8574c', box(-51, -18, 102, 24, 8), { shadow: 4 }); paper(c, '#f9d976', shapes.leaf(0, -18, 34, 14, -0.6)); paper(c, '#f9d976', shapes.leaf(0, -18, 34, 14, -2.54)); c.restore(); c.restore();
      if (o && !g.worn) { const w = ease(g.wear || 0), y0 = gy - o * 90; gift(c, v.id, gx + (sx - gx) * w, y0 + (sy - 170 * s - y0) * w - Math.sin(w * Math.PI) * 40, 1.7 * back(o) * (1 - w * 0.5), time); }
      if (g.worn) nextButton(() => go('home'));
    },
    hint: () => g.open ? null : wide ? { x: W * 0.62, y: H * 0.78 } : { x: W / 2 + 60 * U, y: H * 0.75 }
  },
  book: { // everything found so far; tap one to see it again
    enter() { save.fresh = 0; store(); },
    show(id) {
      if (g.fx) return; if (!save.seen[id]) { play.plop(); g.no = id; tween(0.4, null, () => g.no = null); return; }
      const who = VISITORS[Math.floor(rnd(0, 6))]; g.who = who; g.fx = { id, k: 0 }; play.fx[id](); tween(id.includes('+') ? 3.4 : 2.3, k => { if (g.fx) g.fx.k = k; }, () => g.fx = null);
    },
    geo: () => ({ x: W / 2, y: H * 0.54, s: Math.min(1.5 * U, H / 330, W / 300), who: g.who }),
    update(dt) { if (g.fx) surpriseBits(dt, g.fx, this.geo()); },
    draw() {
      const pairs = COMBOS.map(p => p.join('+')), m = 12, top = st + 82, bottom = H - sb - m;
      const page = (x, y, w, h, list, cols, col) => {
        paper(c, '#fff8ea', box(x, y, w, h, 22), { shadow: 6 }); const rows = Math.ceil(list.length / cols), cw = (w - 16) / cols, ch = (h - 16) / rows, r = Math.min(cw, ch) / 2 - 5;
        list.forEach((id, i) => { const row = Math.floor(i / cols), short = row === rows - 1 ? (cols * rows - list.length) / 2 : 0; button(x + 8 + cw * (i % cols + 0.5 + short) + (g.no === id ? Math.sin(time * 50) * 5 : 0), y + 8 + ch * (row + 0.5), r, save.seen[id] ? col : '#e6dcec', r => bookTile(id, r), () => stages.book.show(id), { square: true }); });
      };
      if (wide) { const w = W - sl - sr - m * 3, a = w * 0.55; page(sl + m, top, a, bottom - top, FOODS, 4, '#bfe3d0'); page(sl + m * 2 + a, top, w - a, bottom - top, pairs, 3, '#f9d976'); }
      else { const h = bottom - top - m, a = h * 0.6; page(m, top, W - m * 2, a, FOODS, 4, '#bfe3d0'); page(m, top + a + m, W - m * 2, h - a, pairs, 4, '#f9d976'); }
      c.save(); c.translate(W / 2, st + 42); c.scale(1.5, 1.5); paper(c, '#b79ad9', circ(0, 0, 24)); bookIcon(26); c.restore();
      if (g.fx) { c.fillStyle = 'rgba(59,34,51,.55)'; c.fillRect(0, 0, W, H); const q = this.geo(); paper(c, g.who.sky, circ(q.x, q.y, Math.min(170 * q.s, W * 0.47, H * 0.45)), { shadow: 6 }); perform(g.fx, q); surpriseFront(g.fx, q); hits.push({ x: W / 2, y: H / 2, r: 9999, tap: () => {} }); }
    }
  }
};
const mid0 = () => ((g.left[0] ?? 0) + 0.5) / SLICES * TAU;
function nextButtonBake() { const x = W - 52 - sr, y = H - sb - 52; button(x, y, 38, '#3f9b62', arrow, () => { play.pop(); go('eat'); }, { pulse: 1 }); }
function face(d) { const y = -8 * d; c.fillStyle = '#5a3a35'; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 24, y - 4, 6, 0, TAU); c.fill(); paper(c, '#f2b89a', shapes.ell(s * 42, y + 12, 9, 6), { shadow: 0, edge: 0 }); } c.strokeStyle = '#5a3a35'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); if (g.wob > 0.3) { c.ellipse(0, y + 15, 8, 10, 0, 0, TAU); } else c.arc(0, y + 5, 12, 0.4, Math.PI - 0.4); c.stroke(); }
function star(x, y, r) { paper(c, '#f0a13c', c => { for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, k = i % 2 ? r * 0.5 : r; c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } c.closePath(); }, { shadow: 1.5 }); }
function chick(k) { c.translate(0, -Math.abs(Math.sin(k * 30)) * 8); paper(c, '#f9d349', circ(0, 14, 26)); paper(c, '#f0a13c', poly(-6, 14, 6, 14, 0, 23), { shadow: 1 }); c.fillStyle = '#33233c'; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 10, 8, 3.6, 0, TAU); c.fill(); paper(c, '#eebb2e', shapes.leaf(s * 22, 14, 18, 7, s > 0 ? -0.5 : Math.PI + 0.5), { shadow: 1 }); } paper(c, '#fbf1df', poly(-24, -6, -14, -22, 0, -28, 14, -22, 24, -6, 12, -12, 0, -4, -12, -12), { shadow: 1.5 }); }
function bowlAt(x, y, r, id, full) {
  c.save(); c.translate(x, y); c.scale(r / 40, r / 40); paper(c, '#4fa3a5', circ(0, 0, 40), { shadow: 4 }); paper(c, '#3a7f86', circ(0, 0, 32), { shadow: 0 });
  if (full) for (const [a, b, k] of [[-12, -9, 1], [12, -7, 3], [0, 11, 5]]) { c.save(); c.translate(a, b); c.rotate(k); drawPiece(c, id); c.restore(); } else { c.globalAlpha = 0.5; c.scale(0.42, 0.42); drawFood(c, id); } c.restore();
}

/* ---------- Frame ---------- */
function update(dt) {
  time += dt; idle += dt; shake = Math.max(0, shake - dt);
  for (const w of [...tweens]) { if (!tweens.includes(w)) continue; w.t += dt; const k = Math.min(1, w.t / w.dur); w.step?.(k); if (k >= 1) { tweens = tweens.filter(x => x !== w); w.done?.(); } }
  stages[stage].update?.(dt);
  for (const p of bits) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; }
  bits = bits.filter(p => p.t < p.life);
}
function draw() {
  hits = []; const S = stages[stage];
  if (!backdrop) { backdrop = document.createElement('canvas'); backdrop.width = canvas.width; backdrop.height = canvas.height; const b = backdrop.getContext('2d'); b.scale(canvas.width / W, canvas.height / H); S.place ? drawPlace(b, S.place(), W, H) : drawTable(b, v, W, H); }
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(backdrop, 0, 0);
  c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  c.save(); if (shake && stage === 'chop') c.translate(0, Math.sin(time * 90) * 3); S.draw(); c.restore();
  corner(); bits.forEach(drawBit);
  if (idle > 3.5 && !wipe) { const h = S.hint?.(); if (h) { const k = (idle * 0.6) % 1, e = h.x2 === undefined ? 0 : clamp(k * 1.5 - 0.15, 0, 1), tap = h.x2 === undefined ? Math.abs(Math.sin(idle * 3)) * 14 : 0; c.save(); c.globalAlpha = Math.min(1, (idle - 3.5) * 2) * (h.x2 === undefined ? 1 : Math.min(1, (1 - k) * 6)); c.translate(h.x + ((h.x2 ?? h.x) - h.x) * e + tap * 0.5, h.y + ((h.y2 ?? h.y) - h.y) * e + tap + Math.sin(k * 14) * (h.wave || 0)); c.scale(U, U); drawHand(c); c.restore(); } }
  if (wipe) { // a paper circle closes over the screen between stages
    const R = Math.hypot(W, H) / 2 * (1 - wipe); c.fillStyle = '#cf6347'; c.beginPath(); c.rect(0, 0, W, H); c.arc(W / 2, H / 2, Math.max(0, R), 0, TAU, true); c.fill('evenodd'); }
}

/* ---------- Touch: one finger at a time, so resting palms are ignored ---------- */
let finger = null, last = null;
const at = e => [e.clientX / scale, e.clientY / scale];
function down(x, y) { idle = 0; last = [x, y]; if (wipe) return; for (let i = hits.length - 1; i >= 0; i--) { const h = hits[i]; if (Math.hypot(x - h.x, y - h.y) < h.r) return h.tap(x, y); } stages[stage].down?.(x, y); }
function move(x, y) { idle = 0; if (!wipe) stages[stage].move?.(x, y, x - last[0], y - last[1]); last = [x, y]; }
function up() { stages[stage].up?.(); }
canvas.addEventListener('pointerdown', e => { unlock(); if (finger !== null) return; finger = e.pointerId; canvas.setPointerCapture(finger); down(...at(e)); });
canvas.addEventListener('pointermove', e => { if (e.pointerId === finger) move(...at(e)); });
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { if (e.pointerId === finger) { finger = null; up(); unlock(); } });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('touchmove', e => e.preventDefault(), { passive: false });
addEventListener('resize', layout);

layout(); go('home', true);
document.fonts?.load('800 40px Grandstander');
let prev = 0, live = true;
function frame(now) { if (live) { update(Math.min(0.05, (now - prev) / 1000)); draw(); } prev = now; requestAnimationFrame(frame); }
requestAnimationFrame(frame);
// Test hooks, only with ?debug in the address.
if (DEBUG) window.__p = { pause() { live = false; }, step(s) { for (let i = 0; i < s * 30; i++) update(1 / 30); draw(); }, down, move, up, go, start, layout, VISITORS, FOODS, get state() { return { stage, g, pizza, spot, tray, W, H, scale, next: nextSpot(), hits: hits.map(h => [h.x, h.y, h.r]), save, v }; } };
