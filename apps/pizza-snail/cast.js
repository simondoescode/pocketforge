// The characters: six visitors and the snail. Bodies are painted once with all their texture and kept as pictures;
// everything that moves (leaves, tails, arms, faces) is drawn live on top.
import { TAU, OVEN, mix, shade, paper, gloss, line, lumpy, keep, shapes, gift, shellArt } from './art.js';
const { circ, ell, box, poly, leaf } = shapes, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), INK = '#33233c';

// fy: face height, ex: half the gap between the eyes, top: where a hat would sit, voice: pitch, arm: shoulder x and y,
// reach: how far out they hold the table, floats: they don't hold it at all.
export const VISITORS = [
  { id: 'bramble', name: 'Bramble', skin: '#f6dcb2', iris: '#4fa35d', brow: '#7d4f35', hand: '#8d6545', arm: [50, 36], likes: ['blueberry', 'spinach'], fy: 14, ex: 21, top: -66, voice: 330, sky: '#b1e9cc', hills: ['#79d299', '#51b87e', '#2c9566'], table: '#ffb954' },
  { id: 'grumbold', name: 'Grumbold', skin: '#b9aec2', iris: '#8a5fc0', brow: '#5f8a45', hand: '#a297ad', arm: [48, 18], likes: ['mushroom', 'onion'], fy: -34, ex: 21, top: -88, voice: 130, sky: '#ffd097', hills: ['#f29b56', '#d07049', '#964c4a'], table: '#9ec7af' },
  { id: 'drizzle', name: 'Drizzle', skin: '#f1f6fb', iris: '#3a8fd8', brow: '#7f9fc4', hand: '#e6eff8', arm: [64, 26], likes: ['fish', 'corn'], fy: 2, ex: 23, top: -62, voice: 440, sky: '#93d7fb', hills: ['#cbeffc', '#a9e0fb', '#7bc8ef'], table: '#ff9975' },
  { id: 'lint', name: 'Lint', skin: '#f2915f', iris: '#2f9f9a', brow: '#a8472f', hand: '#4fa3a5', arm: [36, -4], reach: 60, likes: ['chilli', 'olive'], fy: -42, ex: 18, cheek: 11, top: -98, voice: 520, sky: '#ffb2ad', hills: ['#f8818b', '#dc567d', '#983c78'], table: '#7dcdd2' },
  { id: 'blink', name: 'Blink', skin: '#fbf4e8', iris: '#d9803a', brow: '#33507d', hand: '#ffffff', arm: [36, 34], reach: 64, likes: ['egg', 'broccoli'], fy: 8, ex: 18, cheek: 11, top: -98, voice: 220, sky: '#3b3b89', hills: ['#4b5eae', '#2b4e98', '#1b3674'], table: '#ff7f49' },
  { id: 'tatters', name: 'Tatters', skin: '#f6ad45', iris: '#b04a8c', brow: '#a04a35', hand: '#4fa3a5', arm: [58, -20], floats: true, likes: ['tomato', 'pepper'], fy: -30, ex: 21, top: -96, voice: 390, sky: '#ffe395', hills: ['#d8e162', '#95bf4f', '#549248'], table: '#d084b9' }
];

/* ---------- Kept pictures ---------- */
let wash = null; // each picture comes in two sizes, so small characters are quick to draw
// Draw a kept picture that fills the box [x, y, w, h], washed with the tint when a surprise changes somebody's colour.
function pic(c, key, [x, y, w, h], fn, f) {
  const now = c.getTransform(), z = Math.hypot(now.a, now.b) > 2.1 ? 3.6 : 1.8, img = keep(`cast ${z} ${key}`, w, h, -x, -y, z, fn); if (!f?.tint || !(f.tintK > 0)) return c.drawImage(img, x, y, w, h);
  if (!wash) { wash = document.createElement('canvas'); wash.width = wash.height = 900; } const q = wash.getContext('2d'), W = img.width, H = img.height;
  q.clearRect(0, 0, W + 1, H + 1); q.drawImage(img, 0, 0); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = f.tintK; q.fillStyle = f.tint; q.fillRect(0, 0, W, H); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over';
  c.drawImage(wash, 0, 0, W, H, x, y, w, h);
}
const inside = (c, path, fn) => { c.save(); c.beginPath(); path(c); c.clip(); fn(); c.restore(); };
// A soft round patch of light or shade.
function glow(c, x, y, r, color, k, ky = 1) { c.save(); c.translate(x, y); c.scale(1, ky); const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(${color},${k})`); g.addColorStop(1, `rgba(${color},0)`); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore(); }
// Round off a painted shape: bounce light along the bottom edge, a shadow just inside it and a bright patch at the top left.
function round(c, path, x, y, r, sky = '190,225,255') { inside(c, path, () => { glow(c, x - r * 0.4, y - r * 0.55, r * 0.9, '255,255,255', 0.38, 0.8); c.lineWidth = 9; c.strokeStyle = 'rgba(60,20,80,.1)'; c.beginPath(); path(c); c.stroke(); c.save(); c.translate(-2.5, -3.5); c.lineWidth = 3; c.strokeStyle = `rgba(${sky},.42)`; c.beginPath(); path(c); const g = c.createLinearGradient(0, y, 0, y + r); g.addColorStop(0, `rgba(${sky},0)`); g.addColorStop(1, `rgba(${sky},.55)`); c.strokeStyle = g; c.stroke(); c.restore(); }); }
const seeded = n => { const x = Math.sin(n * 127.1) * 43758.5; return x - Math.floor(x); };

/* ---------- Moods: every change of face or pose eases into the next one ---------- */
const moods = {}, RATE = { happy: 15, mouth: 32, brow: 13, look: 24, down: 24, chew: 26, eyes: 17, up: 11, cheek: 13, belly: 12, hold: 14, wave: 10 };
function settle(key, t, goal, still) {
  let m = moods[key]; if (still) return { ...goal, sway: 0, v: 0 }; if (!m || t < m.t || t - m.t > 0.3) return moods[key] = { ...goal, sway: goal.sway || 0, v: 0, t };
  const dt = t - m.t; if (dt <= 0) return m; m.t = t; for (const k in RATE) if (k in goal) m[k] += (goal[k] - m[k]) * (1 - Math.exp(-dt * RATE[k]));
  for (let i = 0; i < 2; i++) { m.v += (((goal.sway || 0) - m.sway) * 130 - m.v * 6) * dt / 2; m.sway = clamp(m.sway + m.v * dt / 2, -1.4, 1.4); } return m; // loose parts swing past and come back
}
// How far somebody's hands are off the table, 0 to 1.
export const raised = id => moods[id] ? Math.max(moods[id].up, moods[id].wave, moods[id].cheek, moods[id].belly) : 0;

/* ---------- Faces ---------- */
// How open an eye is: quick blinks, now and then two together.
export const lids = (t, seed) => { const p = (t + seed) % 4.1, q = Math.floor((t + seed) / 4.1) % 3 === 0 ? (p > 0.26 ? p - 0.26 : p) : p; return q < 0.18 ? Math.abs(1 - q / 0.09) : 1; };
const irisPic = color => keep('iris ' + color, 40, 40, 20, 20, 4, c => {
  const g = c.createLinearGradient(0, -18, 0, 18); g.addColorStop(0, mix(color, '#1a0f30', 0.55)); g.addColorStop(0.5, color); g.addColorStop(1, mix(color, '#fff6c0', 0.6)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 18, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 1; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * 11, Math.sin(a) * 11); c.lineTo(Math.cos(a) * 16, Math.sin(a) * 16); c.stroke(); }
  c.strokeStyle = mix(color, '#1a0f30', 0.7); c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 17, 0, TAU); c.stroke(); c.fillStyle = '#21122c'; c.beginPath(); c.arc(0, 0, 11, 0, TAU); c.fill(); glow(c, 0, 9, 9, '255,255,255', 0.28, 0.6);
});
// One eye at (x, y). side: -1 left, 1 right. As happy grows the lower lid pushes up until only a smiling curve is left.
export function eye(c, x, y, a, b, { look = 0, down = 0, open = 1, iris, skin, wide = 1, happy = 0, side = 1, ball = false }) {
  if (ball) paper(c, '#ffffff', ell(x, y, a, b), { shadow: 2, edge: 0 });
  if (happy > 0.62) {
    const q = clamp((happy - 0.62) / 0.3, 0, 1), h = b * (0.35 + 0.6 * q), w = a * (ball ? 0.66 : 0.92); if (ball) paper(c, skin, ell(x, y, a, b), { shadow: 0, edge: 0.3 });
    c.strokeStyle = INK; c.lineWidth = ball ? 4 : 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - w, y + b * 0.3); c.bezierCurveTo(x - w * 0.75, y + b * 0.3 - h * 1.25, x + w * 0.75, y + b * 0.3 - h * 1.25, x + w, y + b * 0.3); c.stroke(); return;
  }
  const shape = ell(x, y, a, b); if (!ball) { c.fillStyle = 'rgba(70,25,70,.13)'; c.beginPath(); ell(x, y + 1, a + 2.6, b + 2.6)(c); c.fill(); } c.fillStyle = '#fffdfa'; c.beginPath(); shape(c); c.fill();
  c.save(); c.beginPath(); shape(c); c.clip();
  const q = Math.min(a, b) * 0.76 * wide, px = x + clamp(look, -1.2, 1.2) * a * 0.3, py = y + b * 0.04 + clamp(down, -1.2, 1.2) * b * 0.26; c.drawImage(irisPic(iris), px - q * 1.11, py - q * 1.11, q * 2.22, q * 2.22);
  c.fillStyle = 'rgba(70,40,110,.2)'; c.beginPath(); c.ellipse(x, y - b * 1.08, a * 1.25, b * 0.66, 0, 0, TAU); c.fill(); // shade under the lid
  c.fillStyle = '#fff'; c.beginPath(); c.arc(px + q * 0.34, py - q * 0.42, q * 0.32, 0, TAU); c.moveTo(px, py); c.arc(px - q * 0.4, py + q * 0.4, q * 0.15, 0, TAU); c.fill();
  const lid = 1 - Math.min(open, 1), y1 = y - b + b * 2 * lid, bow = b * (lid - 0.42) * 0.9, col = shade(skin, 0.22);
  if (lid > 0.02) { c.fillStyle = col; c.beginPath(); c.moveTo(x - a - 2, y - b - 2); c.lineTo(x + a + 2, y - b - 2); c.lineTo(x + a + 2, y1); c.quadraticCurveTo(x, y1 + bow, x - a - 2, y1); c.fill(); }
  if (happy > 0.03) { const y2 = y + b - b * 2 * (happy / 0.62) * 0.8; c.fillStyle = skin; c.beginPath(); c.moveTo(x - a - 2, y + b + 2); c.lineTo(x + a + 2, y + b + 2); c.lineTo(x + a + 2, y2 + 3); c.quadraticCurveTo(x, y2 - b * 0.5, x - a - 2, y2 + 3); c.fill(); }
  if (lid > 0.02) { c.strokeStyle = INK; c.lineWidth = 3.4; c.beginPath(); c.moveTo(x + a + 2, y1); c.quadraticCurveTo(x, y1 + bow, x - a - 2, y1); c.stroke(); }
  c.restore(); c.strokeStyle = 'rgba(60,28,80,.28)'; c.lineWidth = 1.3; c.beginPath(); shape(c); c.stroke();
  // The dark upper lash line, with a flick at the outer corner.
  c.strokeStyle = INK; c.lineCap = 'round'; c.lineWidth = 2.8; c.beginPath(); c.ellipse(x, y, a, b, 0, Math.PI * 1.16, Math.PI * 1.84); c.stroke();
  if (!ball) { const e = side > 0 ? Math.PI * 1.86 : Math.PI * 1.14, ex = x + Math.cos(e) * a, ey = y + Math.sin(e) * b; c.lineWidth = 2.6; c.beginPath(); c.moveTo(ex - side * 1, ey - 1.5); c.quadraticCurveTo(ex + side * 1.6, ey - 1.6, ex + side * 2.6, ey - 3.6); c.stroke(); }
}
// A mouth centred on (x, y): open is an "aah", happy a big grin, and in between they blend.
export function lips(c, x, y, { open = 0, happy = 0, chew = 0, t = 0, s = 1, fang = 0 }) {
  c.lineCap = c.lineJoin = 'round'; const o = Math.max(open, happy * (1 - Math.min(1, chew * 2.5))), h = happy * (1 - open * 0.6);
  if (chew > 0.12 && open < 0.1) { const m = Math.sin(t * 14) * 3 * s; c.strokeStyle = INK; c.lineWidth = 4 * s; c.beginPath(); c.moveTo(x - 9 * s + m, y + 3 * s); c.quadraticCurveTo(x - 4 * s + m, y + (6 + chew * 4) * s, x + m, y + 3 * s); c.quadraticCurveTo(x + 4 * s + m, y + (6 + chew * 4) * s, x + 9 * s + m, y + 3 * s); c.stroke(); return; }
  if (o < 0.07) { // a small smile with a dimple at each end
    c.strokeStyle = INK; c.lineWidth = 4 * s; c.beginPath(); c.moveTo(x - 10.5 * s, y + 1 * s); c.quadraticCurveTo(x, y + 12.5 * s, x + 10.5 * s, y + 1 * s); c.stroke(); c.lineWidth = 2.6 * s; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(x + d * 9.4 * s, y - 1.2 * s); c.quadraticCurveTo(x + d * 11.6 * s, y - 0.4 * s, x + d * 12.4 * s, y + 1.6 * s); c.stroke(); }
    if (fang) { c.fillStyle = '#fffaf0'; c.beginPath(); c.roundRect(x + 2 * s, y - 0.6 * s, 6.5 * s, 7 * s, 2); c.fill(); c.strokeStyle = 'rgba(60,28,80,.35)'; c.lineWidth = 1; c.stroke(); } return; }
  const w = (8 + h * 11 + open * 7) * s, top = y - open * 2 * s * (1 - h), d = (3 + Math.max(h * 17, open * 19)) * s * Math.min(1, o * 1.6 + 0.2), arch = (h * 3.4 - (1 - h) * open * 5) * s;
  const m = c => { c.moveTo(x - w, top); c.quadraticCurveTo(x, top + arch * 2, x + w, top); c.bezierCurveTo(x + w * 1.02, top + d * 1.28, x - w * 1.02, top + d * 1.28, x - w, top); c.closePath(); };
  c.fillStyle = '#5a1838'; c.beginPath(); m(c); c.fill(); inside(c, m, () => {
    const g = c.createLinearGradient(0, top, 0, top + d); g.addColorStop(0, 'rgba(30,5,30,.55)'); g.addColorStop(0.7, 'rgba(30,5,30,0)'); c.fillStyle = g; c.fillRect(x - w, top - 10, w * 2, d + 12);
    c.fillStyle = '#ef7284'; c.beginPath(); c.ellipse(x, top + d * 0.98, w * 0.66, d * 0.42, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.ellipse(x - w * 0.18, top + d * 0.72, w * 0.2, d * 0.06, 0, 0, TAU); c.fill();
    c.fillStyle = '#fffaf0'; c.beginPath(); if (fang) for (const q of [-0.5, 0.28]) c.roundRect(x + q * w, top - 4 * s, w * 0.26, d * 0.14 + 7 * s - arch * -0.6, 2.5 * s); else { c.moveTo(x - w * 0.84, top - 6 * s); c.lineTo(x + w * 0.84, top - 6 * s); c.lineTo(x + w * 0.74, top + arch * 0.5 + d * 0.16); c.quadraticCurveTo(x, top + arch * 1.3 + d * 0.24, x - w * 0.74, top + arch * 0.5 + d * 0.16); } c.fill(); });
  c.strokeStyle = '#451530'; c.lineWidth = 2.8 * s; c.beginPath(); m(c); c.stroke();
}
export const blush = (c, x, y, r, k = 0.62) => c.drawImage(keep('blush', 40, 40, 20, 20, 3, c => { glow(c, 0, 0, 19, '244,96,110', 1); }), x - r * 1.35, y - r * 0.95, r * 2.7, r * 1.9);
function brows(c, x, y, k, s, color) { // thick in the middle of the face and thin at the ends. k: -1 cross to 1 delighted
  const inX = s * (x - 10), outX = s * (x + 10), inY = y - k * 4 + (k < 0 ? -k * 3 : 0), outY = y + k * 1.5 + 2; c.fillStyle = color; c.beginPath(); c.moveTo(inX, inY + 2.6); c.quadraticCurveTo(s * x, Math.min(inY, outY) - 5, outX, outY); c.quadraticCurveTo(s * x, Math.min(inY, outY) - 11, inX, inY - 3); c.quadraticCurveTo(inX - s * 3, inY, inX, inY + 2.6); c.fill();
}

/* ---------- Arms ---------- */
// A bent arm from the shoulder to the hand, lit along its top.
function limb(c, k, color, x0, y0, x1, y1, w, bend) {
  const dx = x1 - x0, dy = y1 - y0, mx = (x0 + x1) / 2 - dy * bend, my = (y0 + y1) / 2 + dx * bend; c.lineCap = 'round';
  for (const [col, lw, o] of [['rgba(45,20,55,.13)', w, 2.5], [k(shade(color, 0.9)), w, 0], [k(mix(color, '#fff4d2', 0.12)), w * 0.62, -w * 0.13]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(x0 + o * 0.5, y0 + o); c.quadraticCurveTo(mx + o * 0.5, my + o, x1 + o * 0.5, y1 + o); c.stroke(); }
}
function mitten(c, k, color, x, y, r, side, rot) { c.save(); c.translate(x, y); c.rotate(rot); paper(c, k(color), ell(-side * r * 0.72, -r * 0.42, r * 0.55, r * 0.4, side * 0.7), { shadow: 1, edge: 0.4 }); paper(c, k(color), ell(0, 0, r, r * 0.95), { shadow: 1.5, edge: 0.3 }); gloss(c, -r * 0.3, -r * 0.4, r * 0.35, r * 0.2, -0.5, 0.4); c.restore(); }
// Where each hand is: hanging, waving, on the cheeks, on the tummy or holding the table.
function hands(v, m, t) {
  const [sx, sy] = v.arm, to = (p, q, w) => [p[0] + (q[0] - p[0]) * w, p[1] + (q[1] - p[1]) * w];
  return [-1, 1].map(s => {
    let p = [sx + 15 + Math.sin(t * 2.1 + s) * 2 + m.sway * s * 10, sy + 27 + Math.cos(t * 2.1 + s) * 2]; p = to(p, [m.reach, 82], m.hold);
    p = to(p, [sx + 24 + Math.sin(t * 11 + (s > 0 ? 0 : 1.4)) * 7, sy - (s > 0 ? 40 : 30) + Math.cos(t * 11) * 3], s > 0 ? Math.max(m.up, m.wave) : m.up); p = to(p, [15, sy + 17 + Math.sin(t * 14 + s) * 2], m.belly); p = to(p, [v.ex + 17, v.fy + 25], m.cheek); return { s, x: p[0] * s, y: p[1] };
  });
}

// A hand resting on the edge of a table, for when the rest of the visitor is behind it.
export function paw(c, v, x, y, s, side, k = h => h) {
  c.save(); c.translate(x, y); c.scale(s, s); if (v.id === 'grumbold') { paper(c, k(v.hand), lumpy(0, 0, 17, 13, 4, 0.05, side), { shadow: 3 }); gloss(c, -5, -6, 5, 2.4, -0.5, 0.35); } else { paper(c, k(v.hand), box(-14, -10, 28, 20, 10), { shadow: 3 }); gloss(c, -5, -5, 5, 2, -0.2, 0.45); }
  c.strokeStyle = 'rgba(60,25,60,.25)'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); for (const d of [-4.5, 4.5]) { c.moveTo(d, 2); c.lineTo(d, 8); } c.stroke(); c.restore();
}

/* ---------- Bodies. Each returns how the face moves with it: { x, y, rot, skew } ---------- */
const leafPic = i => [`leaf ${i}`, [-3, -14, 48, 28], c => { const col = ['#2f7a4a', '#4a9a58', '#6cb865'][i]; paper(c, col, leaf(0, 0, 42, 12, 0), { shadow: 1.5, edge: 0.3 }); c.strokeStyle = 'rgba(255,255,225,.32)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(4, 0); c.lineTo(36, 0); for (let x = 9; x < 32; x += 6) { c.moveTo(x, 0); c.lineTo(x + 5, -3.6); c.moveTo(x, 0); c.lineTo(x + 5, 3.6); } c.stroke(); }];
const FACE = c => { c.moveTo(0, -10); c.bezierCurveTo(14, -30, 54, -26, 54, 18); c.bezierCurveTo(54, 54, 30, 70, 0, 70); c.bezierCurveTo(-30, 70, -54, 54, -54, 18); c.bezierCurveTo(-54, -26, -14, -30, 0, -10); c.closePath(); };
const HEAD = lumpy(0, -36, 63, 47, 3, 0.035, 2), CHEST = lumpy(0, 20, 57, 29, 4, 0.035), BASE = lumpy(0, 62, 76, 32, 5, 0.03, 1);
const SOCK = c => { c.moveTo(-41, -88); c.lineTo(41, -88); c.bezierCurveTo(42, -40, 38, -6, 40, 26); c.quadraticCurveTo(42, 46, 62, 50); c.bezierCurveTo(98, 56, 94, 93, 60, 93); c.lineTo(-6, 93); c.bezierCurveTo(-32, 93, -43, 78, -41, 52); c.bezierCurveTo(-37, 10, -42, -40, -41, -88); c.closePath(); };
const TOWER = c => { c.moveTo(-35, -54); c.quadraticCurveTo(0, -46, 35, -54); c.bezierCurveTo(37, 0, 44, 50, 50, 82); c.quadraticCurveTo(0, 96, -50, 82); c.bezierCurveTo(-44, 50, -37, 0, -35, -54); c.closePath(); };
const KITE = c => { c.moveTo(0, -100); c.quadraticCurveTo(28, -58, 76, -28); c.quadraticCurveTo(32, 8, 0, 58); c.quadraticCurveTo(-32, 8, -76, -28); c.quadraticCurveTo(-28, -58, 0, -100); c.closePath(); };
const rocks = (path, x, y, r, col, n) => c => { // a boulder with worn facets, speckles and a crack
  paper(c, col, path, { shadow: 4 }); inside(c, path, () => { for (let i = 0; i < 5; i++) { const a = seeded(n + i) * TAU, d = r * (0.35 + seeded(n + i + 9) * 0.5), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.6; c.fillStyle = i % 2 ? 'rgba(255,250,255,.12)' : 'rgba(50,25,80,.08)'; c.beginPath(); for (let j = 0; j < 5; j++) { const b = j / 5 * TAU + seeded(n + j), w = r * (0.18 + seeded(n * 3 + i * 7 + j) * 0.22); c.lineTo(px + Math.cos(b) * w, py + Math.sin(b) * w * 0.7); } c.fill(); }
    for (let i = 0; i < 26; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.3)' : 'rgba(50,25,80,.2)'; c.beginPath(); c.arc(x + (seeded(n + i * 2.3) - 0.5) * r * 2, y + (seeded(n + i * 5.1) - 0.5) * r * 1.2, 0.8 + seeded(i) * 1.2, 0, TAU); c.fill(); } }); round(c, path, x, y, r, '215,200,255'); };
const drop = (x, y, s) => c => { c.moveTo(x, y - 10 * s); c.bezierCurveTo(x + 3 * s, y - 3 * s, x + 7 * s, y, x + 6.4 * s, y + 4 * s); c.arc(x, y + 4 * s, 6.4 * s, 0, Math.PI); c.bezierCurveTo(x - 7 * s, y, x - 3 * s, y - 3 * s, x, y - 10 * s); };
const bodies = {
  bramble(c, k, t, f, m) { // a hedge that is also a hedgehog
    const [k0, b0] = ['bramble feet', [-60, 70, 120, 28]]; pic(c, k0, b0, c => { for (const s of [-1, 1]) { paper(c, '#8d6545', ell(s * 30, 85, 21, 9.5)); for (const d of [-9, 0, 9]) line(c, 'rgba(60,25,30,.35)', 2, s * 30 + d, 88, s * 30 + d, 92); gloss(c, s * 30 - 6, 80, 7, 2.4, -0.1, 0.35); } }, f);
    const puff = 1 + (m.eyes - 1) * 0.6 + m.happy * 0.06; // the leaves stand up in surprise
    for (const [n, r, len, col, off] of [[17, 53, 1.2, 0, 0], [16, 50, 1.02, 1, 0.5], [13, 46, 0.82, 2, 0]]) for (let i = 0; i < n; i++) { const u = (i + off) / (n - 1 + off * 2), a = Math.PI * (0.9 + u * 1.2) + Math.sin(t * 2.3 + i * 0.9 + col) * 0.035 - m.sway * 0.22 * (0.4 + Math.abs(Math.sin(u * Math.PI))), z = len * puff * (1 + Math.sin(i * 2.4) * 0.07); c.save(); c.translate(Math.cos(a) * r, 24 + Math.sin(a) * r); c.rotate(a); c.scale(z, 0.95); pic(c, ...leafPic(col), f); c.restore(); }
    pic(c, 'bramble', [-82, -52, 164, 146], c => {
      const B = lumpy(0, 26, 72, 60, 15, 0.028); paper(c, '#4a9a58', B, { shadow: 3 }); inside(c, B, () => { for (let i = 0; i < 90; i++) { const x = (seeded(i) - 0.5) * 150, y = -32 + seeded(i + 40) * 120, a = Math.atan2(y - 20, x) + (seeded(i + 7) - 0.5); c.fillStyle = ['rgba(30,95,55,.35)', 'rgba(140,205,110,.45)', 'rgba(80,165,90,.6)'][i % 3]; c.beginPath(); leaf(x, y, 15, 5, a)(c); c.fill(); } }); round(c, B, 0, 26, 66, '200,255,190');
      for (const s of [-1, 1]) { paper(c, '#8d6545', circ(s * 47, -17, 15), { shadow: 2 }); paper(c, '#eba98f', circ(s * 46, -15, 8.5), { shadow: 0, edge: 0 }); }
      paper(c, '#f6dcb2', FACE, { shadow: 3 }); round(c, FACE, 0, 24, 50, '255,225,190'); inside(c, FACE, () => { c.strokeStyle = 'rgba(190,130,80,.3)'; c.lineWidth = 1.8; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, x = Math.cos(a) * 50, y = 22 + Math.sin(a) * 46; c.moveTo(x, y); c.lineTo(x * 0.89, 22 + (y - 22) * 0.89 + 2); } c.stroke(); });
      for (const [x, y, r] of [[-62, 12, 7], [63, 2, 6.5], [66, 46, 7], [-64, 50, 6.5], [-54, 58, 5]]) { paper(c, '#d63e62', circ(x, y, r), { shadow: 2 }); gloss(c, x - r * 0.3, y - r * 0.35, r * 0.32, r * 0.2, -0.6, 0.8); }
    }, f);
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.42 + Math.sin(t * 2.6 + i) * 0.05 - m.sway * 0.3; c.save(); c.translate((i - 2) * 11, -22 + Math.abs(i - 2) * 2); c.rotate(a); c.scale(0.66 * puff, 0.8); pic(c, ...leafPic(i % 2 + 1), f); c.restore(); } // a leafy fringe
    return {};
  },
  grumbold(c, k, t, f, m) { // a stack of boulders, each balancing on the one below
    const b = m.sway, breath = Math.sin(t * 1.7) * 1.2;
    pic(c, 'rock 1', [-92, 22, 184, 80], c => { rocks(BASE, 0, 62, 72, '#867a91', 3)(c); paper(c, '#7da356', c => { c.moveTo(24, 39); c.quadraticCurveTo(48, 30, 66, 52); c.quadraticCurveTo(58, 56, 52, 50); c.quadraticCurveTo(46, 60, 40, 48); c.quadraticCurveTo(30, 52, 24, 39); c.closePath(); }, { shadow: 1.5 }); for (const s of [-1, 1]) for (const d of [-8, 1, 10]) paper(c, '#a297ad', ell(s * 40 + d, 88, 6, 5), { shadow: 1.5 }); }, f);
    c.save(); c.translate(b * 5, breath * 0.5); c.rotate(b * 0.05); pic(c, 'rock 2', [-72, -20, 144, 84], rocks(CHEST, 0, 20, 52, '#9c90a7', 11), f); c.restore();
    const o = { x: b * 13, y: breath, rot: b * 0.13 }; c.save(); c.translate(o.x, o.y); c.rotate(o.rot);
    c.save(); c.translate(6, -86); c.rotate(b * 0.7 + Math.sin(t * 2) * 0.09); line(c, k('#5f8a45'), 4, 0, 8, 1, -8); for (const s of [-1, 1]) paper(c, k(s > 0 ? '#8fc45e' : '#7ab04f'), leaf(1, -7, 19, 8, s > 0 ? -0.55 : -2.6), { shadow: 1.5 }); c.restore();
    pic(c, 'rock 3', [-78, -100, 156, 120], c => { rocks(HEAD, 0, -36, 58, '#b9aec2', 23)(c);
      const M = c => { c.moveTo(-58, -48); c.bezierCurveTo(-62, -92, -20, -94, 2, -90); c.bezierCurveTo(34, -96, 62, -80, 58, -46); for (let i = 0; i < 7; i++) c.quadraticCurveTo(54 - i * 16.6, -44 + (i % 2) * 5 - (i > 1 && i < 5 ? 12 : 0), 42 - i * 16.6, -58 - (i > 0 && i < 5 ? 9 : 0)); c.closePath(); };
      paper(c, '#7da356', M, { shadow: 3 }); inside(c, M, () => { for (let i = 0; i < 80; i++) { c.fillStyle = i % 2 ? 'rgba(190,225,120,.5)' : 'rgba(60,100,50,.35)'; c.beginPath(); c.arc(-60 + seeded(i) * 120, -96 + seeded(i + 30) * 52, 1.5 + seeded(i + 3) * 2, 0, TAU); c.fill(); } }); round(c, M, 0, -72, 50, '225,255,170');
      for (const [x, y] of [[-36, -74], [34, -80]]) { for (let i = 0; i < 5; i++) { c.fillStyle = '#fff6e6'; c.beginPath(); c.arc(x + Math.cos(i * 1.257) * 4, y + Math.sin(i * 1.257) * 4, 3, 0, TAU); c.fill(); } c.fillStyle = '#f2b52c'; c.beginPath(); c.arc(x, y, 2.6, 0, TAU); c.fill(); } }, f);
    c.restore(); return o;
  },
  drizzle(c, k, t, f, m) { // a small rain cloud whose puffs swell and settle
    const w = i => Math.sin(t * 1.9 + i * 1.7), b = m.sway * 7;
    for (let i = 0; i < 6; i++) { const u = ((t * 0.72 + i * 0.37) % 1), x = -52 + i * 21, y = 50 + u * 42; c.globalAlpha *= Math.min(1, u * 6); if (u < 0.88) { paper(c, k('#58b4ea'), drop(x, y, 0.85), { shadow: 0, edge: 0.5 }); gloss(c, x - 2, y + 1, 1.6, 2.6, 0.2, 0.7); } else { const q = (u - 0.88) / 0.12; c.strokeStyle = `rgba(230,246,255,${1 - q})`; c.lineWidth = 2; c.beginPath(); c.ellipse(x, 92, 3 + q * 9, 1 + q * 2.5, 0, 0, TAU); c.stroke(); } c.globalAlpha /= Math.min(1, u * 6) || 1; }
    const P = [[-60, 22, 27], [60, 22, 27], [-44, -8, 29], [48, -10, 29], [-15 + b * 0.6, -27, 35], [22 + b * 0.6, -31, 33], [-26, 32, 24], [26, 32, 24], [0, 28, 32], [22, 4, 34], [-22, 4, 34]].map(([x, y, r], i) => [x - (y < 0 ? 0 : b * 0.4) + w(i) * 0.9, y + w(i + 3) * 0.8, r + w(i) * 1.1]);
    const body = c => P.forEach(q => circ(...q)(c));
    c.save(); c.translate(4 + b, -61); c.rotate(m.sway * 0.8 + Math.sin(t * 2.4) * 0.06); for (const [col, lw] of [[k('#d3e2f3'), 12], [k('#f8fbfe'), 8.5]]) { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.beginPath(); c.moveTo(-6, 8); c.bezierCurveTo(-8, -8, 6, -16, 13, -8); c.bezierCurveTo(16, -3, 9, 0, 7, -3); c.stroke(); } c.restore(); // a curl on top, tucked in behind
    paper(c, k('#eaf2fa'), body, { edge: 0, shadow: 5 }); inside(c, body, () => { const r = P.slice(0, 6); c.globalAlpha *= 1 - (f.tintK || 0) * 0.7; for (const [x, y, q] of r) { c.drawImage(keep('puff light', 60, 60, 30, 30, 2, c => glow(c, 0, 0, 30, '255,255,255', 0.95)), x - q * 1.05, y - q * 1.15, q * 1.9, q * 1.9); } c.drawImage(keep('puff shade', 100, 40, 50, 20, 2, c => glow(c, 0, 0, 50, '110,140,215', 0.5, 0.4)), -98, 20, 196, 60); c.strokeStyle = 'rgba(130,160,215,.3)'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.arc(-60, 22, 22, 2.2, 3.7); c.moveTo(78, 12); c.arc(60, 22, 20, -0.5, 0.9); c.stroke(); c.globalAlpha /= 1 - (f.tintK || 0) * 0.7; });
    return { x: b * 0.4, y: w(4) * 1.2 };
  },
  lint(c, k, t, f, m) { // the odd sock from every wash. It bends from the foot up
    const skew = m.sway * 0.2 + Math.sin(t * 1.8) * 0.012; c.save(); c.translate(0, 90); c.transform(1, 0, -skew, 1, 0, 0); c.translate(0, -90);
    pic(c, 'lint', [-52, -106, 154, 208], c => {
      paper(c, '#f2915f', SOCK, { shadow: 4 }); inside(c, SOCK, () => {
        for (const y of [12, 40]) { c.fillStyle = '#ffd567'; c.beginPath(); c.moveTo(-50, y); c.quadraticCurveTo(0, y + 9, 60, y - 2); c.lineTo(60, y + 13); c.quadraticCurveTo(0, y + 24, -50, y + 15); c.fill(); }
        c.fillStyle = '#4fa3a5'; c.beginPath(); c.moveTo(60, 44); c.quadraticCurveTo(48, 72, 62, 98); c.lineTo(110, 98); c.lineTo(110, 44); c.fill(); c.beginPath(); c.moveTo(-50, 58); c.quadraticCurveTo(-14, 62, -12, 98); c.lineTo(-50, 98); c.fill();
        c.lineWidth = 1.3; c.lineCap = 'round'; for (let y = -80, r = 0; y < 96; y += 5.2, r++) { c.strokeStyle = r % 2 ? 'rgba(255,255,255,.2)' : 'rgba(110,30,40,.16)'; c.beginPath(); for (let x = -46; x < 96; x += 6.4) { c.moveTo(x, y); c.lineTo(x + 3.2, y + 4); c.lineTo(x + 6.4, y); } c.stroke(); } // stitches
        glow(c, -30, 86, 60, '120,20,60', 0.22, 0.4); }); round(c, SOCK, 10, -10, 80, '255,215,190');
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.setLineDash([4, 4]); c.lineWidth = 1.6; c.beginPath(); c.moveTo(63, 52); c.quadraticCurveTo(52, 72, 64, 91); c.moveTo(-40, 63); c.quadraticCurveTo(-18, 66, -15, 91); c.stroke(); c.setLineDash([]);
      const C = box(-47, -102, 94, 27, 11); paper(c, '#4fa3a5', C, { shadow: 4 }); inside(c, C, () => { for (let x = -44; x < 48; x += 8) { line(c, 'rgba(20,70,90,.3)', 2.4, x, -103, x, -74); line(c, 'rgba(255,255,255,.3)', 2, x + 3.4, -103, x + 3.4, -74); } }); round(c, C, 0, -90, 44, '190,255,250'); }, f);
    c.strokeStyle = k('#ffd567'); c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(38, -80); for (let i = 1; i <= 8; i++) c.lineTo(42 + i * 1.6 - m.sway * i * 2 + Math.sin(i * 1.3 + t * 3) * 3.4, -80 + i * 4.2); c.stroke(); // a loose thread
    c.restore(); return { skew };
  },
  blink(c, k, t, f, m) { // a walking lighthouse
    const w = Math.sin(t * 1.1) * 0.5 + m.sway * 0.4; for (const a of [w, w + Math.PI]) { c.save(); c.translate(0, -68); c.rotate(a); c.drawImage(keep('beam', 170, 90, 0, 45, 2, c => { const g = c.createLinearGradient(0, 0, 165, 0); g.addColorStop(0, 'rgba(255,240,170,.75)'); g.addColorStop(1, 'rgba(255,240,170,0)'); c.fillStyle = g; for (const q of [1, 0.6]) { c.beginPath(); c.moveTo(0, -5); c.lineTo(165, -38 * q); c.lineTo(165, 38 * q); c.lineTo(0, 5); c.fill(); } }), 0, -45, 170, 90); c.restore(); }
    pic(c, 'boots', [-52, 70, 104, 32], c => { for (const s of [-1, 1]) { paper(c, '#5277ad', c => { c.roundRect(s * 24 - 14, 74, 28, 20, 7); ell(s * 28, 89, 20, 7.5)(c); }, { shadow: 2 }); gloss(c, s * 28 - 6, 84, 7, 2.6, -0.1, 0.4); } }, f);
    pic(c, 'blink', [-62, -64, 124, 162], c => {
      paper(c, '#fbf4e8', TOWER, { shadow: 4 }); inside(c, TOWER, () => {
        for (const [y, h] of [[-46, 18], [52, 20]]) { c.fillStyle = '#3fa39a'; c.beginPath(); c.moveTo(-60, y); c.quadraticCurveTo(0, y + 11, 60, y); c.lineTo(60, y + h); c.quadraticCurveTo(0, y + h + 12, -60, y + h); c.fill(); }
        c.strokeStyle = 'rgba(90,50,80,.13)'; c.lineWidth = 1.6; for (let r = 0; r < 12; r++) { const y = -44 + r * 12; c.beginPath(); c.moveTo(-60, y); c.quadraticCurveTo(0, y + 11, 60, y); c.stroke(); for (const x of [-40, -29, 28, 39, r > 8 ? 0 : 60]) { const X = x + (r % 2) * 6, Y = y + 5.5 * (1 - (X / 60) ** 2); c.beginPath(); c.moveTo(X, Y); c.lineTo(X, Y + 12); c.stroke(); } }
        const g = c.createLinearGradient(-48, 0, 48, 0); g.addColorStop(0, 'rgba(60,30,110,.16)'); g.addColorStop(0.3, 'rgba(255,255,255,.3)'); g.addColorStop(0.62, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(50,25,110,.34)'); c.fillStyle = g; c.fillRect(-60, -64, 120, 170); glow(c, 0, -46, 50, '40,20,80', 0.3, 0.25); }); }, f);
    const o = m.sway * 6; c.save(); c.translate(o, 0); c.rotate(m.sway * 0.06); // the lamp room lags behind the tower
    const lit = 0.75 + 0.25 * Math.sin(t * 2.2) + m.happy * 0.2; c.drawImage(keep('lamp glow', 120, 120, 60, 60, 1, c => glow(c, 0, 0, 60, '255,225,120', 0.8)), -46 * lit, -68 - 46 * lit, 92 * lit, 92 * lit);
    pic(c, 'lamp', [-52, -122, 104, 80], c => {
      paper(c, '#ffe58a', box(-22, -84, 44, 34, 5), { shadow: 2 }); glow(c, 0, -68, 20, '255,255,255', 0.95); for (const x of [-21, -7, 7, 21]) line(c, '#33507d', 2.6, x, -84, x, -52); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); poly(-17, -80, -11, -80, -15, -56, -19, -56)(c); c.fill();
      for (let x = -38; x <= 38; x += 9.5) line(c, '#466a9e', 2.4, x, -66, x, -54); paper(c, '#466a9e', box(-43, -69, 86, 5, 2.5), { shadow: 1 }); const D = box(-45, -57, 90, 11, 5.5); paper(c, '#33507d', D, { shadow: 3 }); round(c, D, 0, -52, 40);
      const R = c => { c.moveTo(-32, -80); c.quadraticCurveTo(-12, -90, 0, -108); c.quadraticCurveTo(12, -90, 32, -80); c.quadraticCurveTo(0, -72, -32, -80); c.closePath(); }; paper(c, '#ec6a58', R, { shadow: 3 }); round(c, R, 0, -90, 26, '255,200,170'); paper(c, '#f9d976', circ(0, -110, 5.5), { shadow: 1.5 }); gloss(c, -1.6, -112, 1.6, 1.2, 0, 0.9); }, f);
    c.restore(); return {};
  },
  tatters(c, k, t, f, m) { // a patched-up kite
    const at = y => Math.sin((y - 52) / 13 - t * 3.2) * (y - 52) * 0.26 - m.sway * (y - 52) * 0.75; // the tail trails behind
    for (const [col, lw] of [['#8b5a7c', 4.4], ['#c08bb0', 1.8]]) { c.strokeStyle = k(col); c.lineWidth = lw; c.lineCap = c.lineJoin = 'round'; c.beginPath(); for (let y = 54; y <= 98; y += 3) c.lineTo(at(y), y); c.stroke(); }
    [[65, '#ec6a58', '#4fb0ae'], [80, '#ffd567', '#b57ad0'], [95, '#4fb0ae', '#ec6a58']].forEach(([y, a, b], i) => { c.save(); c.translate(at(y), y); c.rotate((at(y + 2) - at(y - 2)) * -0.25); const z = 0.86 - i * 0.08, q = 1 + Math.sin(t * 5 + i) * 0.08; c.scale(z * q, z); paper(c, k(a), c => { c.moveTo(0, 0); c.quadraticCurveTo(-8, -11, -17, -9); c.quadraticCurveTo(-14, 0, -17, 9); c.quadraticCurveTo(-8, 9, 0, 0); }, { shadow: 1.5 }); paper(c, k(b), c => { c.moveTo(0, 0); c.quadraticCurveTo(8, -11, 17, -9); c.quadraticCurveTo(14, 0, 17, 9); c.quadraticCurveTo(8, 9, 0, 0); }, { shadow: 1.5 }); paper(c, k('#fff3d8'), circ(0, 0, 3.4), { shadow: 1 }); c.restore(); });
    const flap = 1 + Math.sin(t * 2.7) * 0.014, skew = m.sway * 0.13; c.save(); c.transform(flap, 0, -skew, 1, 0, 0);
    pic(c, 'tatters', [-88, -110, 176, 178], c => {
      paper(c, '#f6ad45', KITE, { shadow: 4 }); inside(c, KITE, () => {
        c.fillStyle = '#ee7f4e'; c.beginPath(); poly(0, -104, 90, -28, 0, -28)(c); c.fill(); c.beginPath(); poly(0, 64, -90, -28, 0, -28)(c); c.fill(); c.fillStyle = '#fbc45c'; c.beginPath(); poly(0, 64, 90, -28, 0, -28)(c); c.fill();
        const F = ell(0, -24, 57, 37); c.fillStyle = 'rgba(120,40,40,.12)'; c.beginPath(); ell(1, -21, 58, 38)(c); c.fill(); paper(c, '#f6ad45', F, { shadow: 0, edge: 0.4 });
        c.strokeStyle = 'rgba(255,250,235,.8)'; c.lineWidth = 2; c.setLineDash([5, 5]); c.lineCap = 'round'; c.beginPath(); ell(0, -24, 53, 33)(c); c.moveTo(0, -96); c.lineTo(0, -62); c.moveTo(0, 12); c.lineTo(0, 52); c.stroke(); c.setLineDash([]);
        c.strokeStyle = 'rgba(120,50,40,.09)'; c.lineWidth = 1; for (let i = -30; i < 30; i++) { c.beginPath(); c.moveTo(i * 6, -110); c.lineTo(i * 6 + 60, 70); c.stroke(); } }); round(c, KITE, 0, -20, 74, '255,235,190');
      c.strokeStyle = 'rgba(150,60,50,.4)'; c.lineWidth = 2.4; c.beginPath(); KITE(c); c.stroke();
      for (const [x, y, r, w, col] of [[31, 13, -0.72, 24, '#7fc4b4']]) { c.save(); c.translate(x, y); c.rotate(r); paper(c, col, box(-w / 2, -w / 2, w, w, 3), { shadow: 2 }); for (const d of [-0.22, 0.22]) { c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(-w / 2, d * w - 1.5, w, 3); } c.strokeStyle = '#fff6e0'; c.lineWidth = 1.8; for (let i = 0; i < 3; i += 2) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * (w / 2 - 3), (i - 1) * w * 0.32); c.lineTo(s * (w / 2 + 3), (i - 1) * w * 0.32); c.stroke(); } c.restore(); }
      paper(c, '#b9793f', circ(0, -100, 4), { shadow: 1 }); }, f);
    c.restore(); return { skew };
  }
};

/* ---------- A visitor ---------- */
// f: { t, mouth 0..1, look -1..1, down, eyes scale, tint, tintK, happy, brow -1..1, chew 0..1, sway (-1..1, loose parts swing that way), wave, hold (hands on a table, this far out), still (no easing) }
export function drawVisitor(c, v, f = {}) {
  const t = f.t || 0, k = f.tint ? h => mix(h, f.tint, f.tintK) : h => h, happy = f.happy ? 1 : 0, mouth = f.mouth || 0, eyes = f.eyes || 1, wow = eyes > 1.12 ? 1 : 0, chewing = (f.chew || 0) > 0.05 ? 1 : 0;
  const m = settle(f.key || v.id, t, { happy, mouth, brow: f.brow ?? (happy ? 0.7 : Math.min(1, mouth * 1.2)), look: f.look || 0, down: f.down || 0, chew: f.chew || 0, eyes, up: happy && !chewing ? 1 : 0, cheek: wow && !happy ? 1 : 0, belly: chewing, hold: f.hold && !v.floats ? 1 - Math.max(happy, wow) : 0, wave: f.wave && !chewing && !wow ? 1 : 0, reach: Math.min(f.hold || 76, v.reach || 99), sway: f.sway || 0 }, f.still);
  const o = bodies[v.id](c, k, t, f, m), tilt = c => { if (o.skew) { c.translate(0, 90); c.transform(1, 0, -o.skew, 1, 0, 0); c.translate(0, -90); } if (o.x || o.y) c.translate(o.x || 0, o.y || 0); if (o.rot) c.rotate(o.rot); };
  // The face slides a little towards whatever it is looking at, which makes the head seem round.
  const skin = k(v.skin), gx = clamp(m.look, -1.2, 1.2) * 3.2, gy = clamp(m.down, -1.2, 1.2) * 2.2, es = Math.min(1.24, 1 + (m.eyes - 1) * 0.6), a = Math.min(15.5, v.ex * 0.8) * es, b = 18 * es;
  c.save(); tilt(c); c.translate(gx, v.fy + gy);
  for (const s of [-1, 1]) {
    const bx = s * (v.ex + (v.cheek || 14) + m.chew * (v.cheek ? 1 : 3)), by = 13 - m.happy * 2 - m.chew * 1.5;
    if (m.chew > 0.05) { c.globalAlpha *= m.chew * 0.45; c.drawImage(keep('puff light', 60, 60, 30, 30, 2, c => glow(c, 0, 0, 30, '255,255,255', 0.95)), s * (v.ex + 2) - 13, 4, 26, 22); c.globalAlpha /= m.chew * 0.45; } // a full cheek catches the light
    c.globalAlpha *= 0.6 + m.happy * 0.2; blush(c, bx, by, (9 + m.happy * 1.5 + m.chew * 2.5) * (v.cheek ? 0.85 : 1)); c.globalAlpha /= 0.6 + m.happy * 0.2;
    eye(c, s * v.ex, -8, a, b, { look: m.look, down: m.down, open: lids(t, v.voice), iris: v.iris, skin, wide: 1 + m.mouth * 0.06, happy: m.happy, side: s });
    brows(c, v.ex + 1, -31.5 - (es - 1) * 18 - m.brow * 2.5 + m.happy * 6, m.brow, s, k(v.brow));
  }
  if (v.id === 'bramble') { paper(c, '#5a3340', ell(gx * 0.4, 7, 6.5, 4.8), { shadow: 1.5, edge: 0 }); gloss(c, gx * 0.4 - 2, 5, 2.2, 1.3, -0.3, 0.75); }
  if (v.id === 'tatters') { c.fillStyle = 'rgba(170,80,40,.45)'; c.beginPath(); for (const [x, y] of [[-4, 1], [4, 1], [0, 4]]) { c.moveTo(x + 1.5, y); c.arc(x, y, 1.5, 0, TAU); } c.fill(); }
  lips(c, gx * 0.35, v.id === 'bramble' ? 16 : 12, { open: m.mouth, happy: m.happy, chew: m.chew, t, fang: v.id === 'grumbold' }); c.restore();
  if (f.arms === false) return; c.save(); if (o.skew) tilt(c);
  for (const h of hands(v, m, t)) {
    const x0 = h.s * v.arm[0], y0 = v.arm[1], rot = Math.atan2(h.x - x0, y0 - h.y) * 0.5;
    if (v.id === 'grumbold') { const mx = (x0 * 1.12 + h.x) / 2 + h.s * 5, my = (y0 + h.y) / 2 + 2; for (const [x, y, r] of [[x0, y0, 9], [mx, my, 9.5]]) paper(c, k('#8f839b'), circ(x, y, r), { shadow: 2 }); paper(c, k(v.hand), lumpy(h.x, h.y, 16, 14.5, 4, 0.05, rot), { shadow: 3 }); gloss(c, h.x - 5, h.y - 6, 5, 2.6, -0.5, 0.35); continue; }
    const w = { bramble: 13, drizzle: 0, lint: 13, blink: 9, tatters: 7 }[v.id]; if (w) limb(c, k, { bramble: '#8d6545', lint: '#f2915f', blink: '#466a9e', tatters: '#c795d8' }[v.id], x0, y0, h.x, h.y, w, -0.22 * h.s);
    if (v.id === 'drizzle') paper(c, k('#f4f8fd'), c => { circ(h.x, h.y, 12)(c); circ(h.x - h.s * 9, h.y + 4, 8)(c); circ(h.x + h.s * 7, h.y + 5, 8)(c); }, { shadow: 2.5, edge: 0 }); else mitten(c, k, v.hand, h.x, h.y, { bramble: 9.5, lint: 11, blink: 10, tatters: 9 }[v.id], h.s, rot);
  }
  c.restore();
}
/* ---------- Dumpling, the snail with a brick oven for a shell ---------- */
// About 300 wide and 240 tall, feet at y = 0. The oven mouth is at OVEN.
const SNAIL = '#b598dd';
export function drawSnail(c, f = {}) {
  const { t = 0, fire = 0, gifts = {}, walk = 0, shell = 0, puff = 1, paint = '', lights = false } = f;
  const m = settle('snail', t, { happy: f.happy ? 1 : 0, mouth: f.mouth || 0, look: f.look ?? 0.6, down: f.down ?? 0.2, sway: (f.lag || 0) / 34 }, f.still), s = Math.sin(t * 5) * walk * 4, nod = m.sway * 0.1 + Math.sin(t * 1.9) * 0.012;
  for (let i = 0; i < 4; i++) { const u = (t * 0.3 + i / 4) % 1, r = (6 + u * 15) * puff, x = -74 + Math.sin(u * 5 + i) * 9, y = -200 - u * 66 * puff; c.globalAlpha = (1 - u) * 0.75 * Math.min(1, u * 6); c.fillStyle = '#fff6ea'; c.beginPath(); circ(x, y, r)(c); circ(x + r * 0.7, y + r * 0.35, r * 0.65)(c); circ(x - r * 0.7, y + r * 0.3, r * 0.6)(c); c.fill(); } c.globalAlpha = 1; // smoke
  // The foot: a frill along the ground that ripples as the snail glides.
  const wave = x => Math.sin(x / 11 - t * (walk ? 7 : 1.6)) * (walk ? 2.4 : 1);
  paper(c, '#8f6fbd', c => { c.moveTo(-162 - s, 0); c.quadraticCurveTo(-120, -26, -70, -26); c.lineTo(100, -26); c.quadraticCurveTo(122, -14, 122 + s, 0); for (let x = 118; x > -160; x -= 7) c.lineTo(x + (x > 0 ? s : -s) * Math.abs(x) / 160, Math.min(1.5, wave(x) - 0.5)); c.closePath(); }, { shadow: 4 });
  const tail = c => { c.moveTo(-154 - s, -3); c.bezierCurveTo(-116, -20, -90, -34, -40, -32); c.lineTo(70, -32); c.lineTo(96, -7); c.closePath(); }; paper(c, SNAIL, tail, { shadow: 0 });
  c.save(); c.translate(84, -14); c.rotate(nod); c.translate(-84, 14); // neck and head lean together
  // Feelers trail behind when the snail moves, the tips most of all.
  const tips = [[94, -1], [146, 1]].map(([x, d]) => [x + Math.sin(t * 2.2 + d) * 2.5 + m.sway * 24, -152 + Math.sin(t * 1.7 + d) * 1.5 + Math.abs(m.sway) * 5 - m.happy * 3]);
  tips.forEach(([tx, ty], i) => { const x = [102, 132][i]; for (const [col, w, o] of [[shade(SNAIL, 0.8), 13, 0], [SNAIL, 10, -1], [mix(SNAIL, '#ffffff', 0.35), 3.4, -3]]) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + o, -98); c.quadraticCurveTo(x + (tx - x) * 0.15 + o, -128, tx + o, ty + 8); c.stroke(); } });
  c.drawImage(keep('snail head', 136, 136, -36, 126, 4, c => {
    const N = c => { c.moveTo(38, -34); c.bezierCurveTo(72, -40, 68, -118, 118, -118); c.bezierCurveTo(158, -118, 170, -62, 144, -38); c.bezierCurveTo(132, -26, 134, -10, 124, -4); c.quadraticCurveTo(92, 1, 38, -6); c.closePath(); };
    paper(c, SNAIL, N, { shadow: 0 }); inside(c, N, () => {
      const B = c => { c.moveTo(104, 4); c.bezierCurveTo(94, -30, 104, -44, 124, -42); c.bezierCurveTo(140, -40, 142, -20, 134, 4); c.closePath(); }; c.fillStyle = '#d9c6f0'; c.beginPath(); B(c); c.fill(); c.strokeStyle = 'rgba(120,80,170,.32)'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(97, -31 + i * 8); c.quadraticCurveTo(118, -25 + i * 8, 142, -32 + i * 8); c.stroke(); }
      for (const [x, y, r] of [[84, -72, 5], [78, -52, 6.5], [90, -40, 4], [74, -30, 4.5], [98, -108, 3.6], [90, -96, 3], [146, -98, 3.4]]) { c.fillStyle = 'rgba(140,100,195,.42)'; c.beginPath(); c.ellipse(x, y, r, r * 0.85, -0.4, 0, TAU); c.fill(); }
      glow(c, 60, -30, 40, '60,15,90', 0.35); }); round(c, N, 112, -74, 54, '235,205,255'); gloss(c, 108, -109, 13, 4, -0.25, 0.5); }), 36, -126, 136, 136);
  tips.forEach(([x, y], i) => eye(c, x, y, 18, 19, { look: m.look, down: m.down, open: lids(t, 1.3), iris: '#2fa295', skin: '#c3a9e6', happy: m.happy, side: i ? 1 : -1, ball: true }));
  const fx = m.look * 2.4, fy = m.down * 1.6; c.globalAlpha = 0.62 + m.happy * 0.2; blush(c, 97 + fx, -68 + fy, 10 + m.happy * 2); blush(c, 147 + fx * 0.5, -67 + fy, 6.5 + m.happy * 0.5); c.globalAlpha = 1;
  lips(c, 125 + fx, -79 + fy, { open: m.mouth, happy: m.happy, t, s: 1.02 });
  if (gifts.lint) { const S = c => { c.moveTo(70, -50); c.quadraticCurveTo(108, -28, 150, -46); c.lineTo(147, -27); c.quadraticCurveTo(108, -10, 66, -32); c.closePath(); }, e = m.sway * 14 + Math.sin(t * 2.6) * 2; paper(c, '#4fa3a5', c => { c.moveTo(82, -34); c.lineTo(100, -30); c.quadraticCurveTo(98 + e, -12, 99 + e * 1.4, 2); c.lineTo(80 + e * 1.4, 0); c.quadraticCurveTo(82 + e, -16, 82, -34); c.closePath(); }); line(c, '#f9d976', 4, 82 + e * 1.1, -10, 99 + e * 1.1, -8); paper(c, '#4fa3a5', S); inside(c, S, () => { for (let x = 74; x < 150; x += 15) line(c, '#f9d976', 4, x, -56, x - 5, -8); }); }
  if (gifts.bramble) gift(c, 'bramble', 86, -106, 0.72, t);
  c.restore();
  // Shell: chimney, brick dome, arch. It rocks and swells around its foot.
  c.save(); c.translate(-34, -28); c.rotate(shell * 0.05); c.scale(1 + Math.abs(shell) * 0.03, 1 + shell * 0.05); c.translate(34, 28);
  c.drawImage(keep('shell ' + paint, 230, 220, 150, 214, 4.4, x => shellArt(x, paint)), -150, -214, 230, 220);
  if (fire > 0) { c.save(); c.beginPath(); circ(OVEN.x, OVEN.y, OVEN.r)(c); c.clip();
    const f = 0.8 + Math.sin(t * 13) * 0.06 + Math.sin(t * 7.7) * 0.06, q = c.createRadialGradient(OVEN.x, OVEN.y + 34, 4, OVEN.x, OVEN.y + 34, 84); q.addColorStop(0, `rgba(255,150,50,${Math.min(1, fire * 0.9) * f})`); q.addColorStop(1, 'rgba(255,90,30,0)'); c.fillStyle = q; c.fillRect(OVEN.x - 50, OVEN.y - 50, 100, 100);
    for (const [col, h, n] of [['#e4483b', 1, 5], ['#f59a34', 0.74, 5], ['#ffe07a', 0.44, 4]]) for (let i = 0; i < n; i++) { // tongues of flame that lick and lean
      const x = OVEN.x - 40 + (i + 0.5) * 80 / n, H = fire * h * (62 + Math.sin(t * 8 + i * 2.1 + h * 5) * 14 + (i % 2) * 12), lean = Math.sin(t * 5 + i * 1.7 + h * 3) * 7, w = 15 * (1.25 - h * 0.25), y = OVEN.y + 46;
      c.fillStyle = col; c.beginPath(); c.moveTo(x - w, y); c.bezierCurveTo(x - w * 1.1, y - H * 0.5, x + lean * 0.3 - 2, y - H * 0.6, x + lean, y - H); c.bezierCurveTo(x + lean * 0.3 + 4, y - H * 0.6, x + w * 1.1, y - H * 0.5, x + w, y); c.fill(); }
    c.restore();
    const g = c.createRadialGradient(OVEN.x, OVEN.y, OVEN.r, OVEN.x, OVEN.y, OVEN.r * 2.5); g.addColorStop(0, `rgba(255,170,70,${0.42 * Math.min(1, fire) * f})`); g.addColorStop(1, 'rgba(255,140,50,0)'); c.fillStyle = g; c.beginPath(); c.arc(OVEN.x, OVEN.y, OVEN.r * 2.5, 0, TAU); c.arc(OVEN.x, OVEN.y, OVEN.r, 0, TAU, true); c.fill('evenodd'); }
  if (lights) { // little coloured bulbs in two loops across the shell, taking turns to glow
    for (const [x0, y0, x1, y1, sag] of [[-125, -84, -38, -166, 14], [-38, -166, 57, -88, 14]]) { const at = u => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * sag];
      c.strokeStyle = '#3f6b4c'; c.lineWidth = 3; c.beginPath(); for (let u = 0; u <= 1.001; u += 0.1) c.lineTo(...at(u)); c.stroke();
      for (let i = 0; i < 5; i++) { const [x, y] = at((i + 0.5) / 5), on = 0.5 + 0.5 * Math.sin(t * 3 + i * 2.1 + x0), col = ['#ff6b5e', '#ffd84f', '#5fd08a', '#5fb8ff', '#ff9ad0'][i]; c.fillStyle = col; c.globalAlpha = 0.32 * on; c.beginPath(); c.arc(x, y + 7, 15, 0, TAU); c.fill(); c.globalAlpha = 1; paper(c, mix(col, '#ffffff', on * 0.4), ell(x, y + 7, 5.5, 7.5), { shadow: 1.5 }); } }
  }
  if (gifts.blink) line(c, '#7d5a3c', 4, -114, -193, -86, -189);
  for (const [id, x, y, k] of [['drizzle', 4, -184, 0.85], ['blink', -114, -168, 0.7], ['tatters', -38, -192, 0.8]]) if (gifts[id]) gift(c, id, x, y, k, t);
  c.restore();
  if (gifts.grumbold) gift(c, 'grumbold', -132 - s, -24, 0.55, t);
}
