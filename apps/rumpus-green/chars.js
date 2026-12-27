// The eight characters and their faces, all drawn here. The same face goes on the ball, the score chips,
// the emote buttons and the bubbles.
export const CHARS = [
  { id: 'mochi', name: 'Mochi', body: '#ff9fc0', dark: '#d95c8a', belly: '#ffd9e6', ears: 'bunny' },
  { id: 'fig', name: 'Fig', body: '#8f6be8', dark: '#5b3bb0', belly: '#c9b5ff', ears: 'cat' },
  { id: 'biscuit', name: 'Biscuit', body: '#f39a3d', dark: '#a85a16', belly: '#ffd9a3', ears: 'bear' },
  { id: 'lily', name: 'Lily', body: '#5cc653', dark: '#2c8234', belly: '#c6f2a8', ears: 'frog' },
  { id: 'puddle', name: 'Puddle', body: '#3fa9f5', dark: '#1a63b0', belly: '#b8e2ff', ears: 'fin' },
  { id: 'ziggy', name: 'Ziggy', body: '#ffd23e', dark: '#b98a00', belly: '#fff0a8', ears: 'antenna' },
  { id: 'ember', name: 'Ember', body: '#ee4b4b', dark: '#9c1f2b', belly: '#ffb3a6', ears: 'horns' },
  { id: 'nimbus', name: 'Nimbus', body: '#eef1f7', dark: '#8c97ad', belly: '#ffffff', ears: 'tuft' }
];
export const EMOTES = [['laugh', 'Ha ha!'], ['cheer', 'Woo hoo!'], ['shock', 'What?!'], ['cry', 'Oh no'], ['angry', 'Grr!'], ['love', 'Aww'], ['sleepy', 'Hurry up'], ['cheeky', 'Nyah nyah']];
const INK = '#2a2140';

// Eyes, mouth and extras in a box from -1 to 1.
export function features(c, mood, look = 0) {
  c.lineCap = c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = INK; c.lineWidth = 0.09;
  const line = (...p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
  const arc = (x, y, r, a, b) => { c.beginPath(); c.arc(x, y, r, a * Math.PI, b * Math.PI); c.stroke(); };
  const dot = (x, y, rx, ry = rx, col = INK) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
  const eye = (x, s = 1) => { dot(x, -0.12, 0.2 * s, 0.25 * s, '#fff'); dot(x + look * 0.06, -0.1, 0.13 * s, 0.17 * s); dot(x + 0.05 + look * 0.06, -0.17, 0.045 * s, 0.055 * s, '#fff'); };
  const mouth = (w, h, y = 0.26, tongue = true) => { c.save(); c.beginPath(); c.moveTo(-w, y); c.quadraticCurveTo(0, y - 0.06, w, y); c.quadraticCurveTo(w * 0.9, y + h, 0, y + h); c.quadraticCurveTo(-w * 0.9, y + h, -w, y); c.closePath(); c.fillStyle = '#5a1530'; c.fill(); c.clip(); if (tongue) dot(0, y + h, w * 0.6, h * 0.45, '#ff6f86'); c.restore(); };
  const blush = () => { dot(-0.58, 0.2, 0.14, 0.09, 'rgba(255,80,110,.4)'); dot(0.58, 0.2, 0.14, 0.09, 'rgba(255,80,110,.4)'); };
  if (mood === 'laugh') { arc(-0.34, -0.02, 0.17, 1.1, 1.9); arc(0.34, -0.02, 0.17, 1.1, 1.9); mouth(0.42, 0.46, 0.14); blush(); dot(-0.62, 0.02, 0.07, 0.1, '#7fd4ff'); dot(0.62, 0.02, 0.07, 0.1, '#7fd4ff'); }
  else if (mood === 'cheer') { for (const x of [-0.36, 0.36]) { c.fillStyle = '#ffb400'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 0.12 : 0.27; c.lineTo(x + Math.cos(a) * r, -0.12 + Math.sin(a) * r); } c.closePath(); c.fill(); c.lineWidth = 0.05; c.stroke(); } mouth(0.36, 0.42, 0.18); }
  else if (mood === 'shock') { dot(-0.34, -0.14, 0.26, 0.3, '#fff'); dot(0.34, -0.14, 0.26, 0.3, '#fff'); dot(-0.34, -0.12, 0.08); dot(0.34, -0.12, 0.08); dot(0, 0.44, 0.15, 0.22, '#5a1530'); line([-0.52, -0.58], [-0.24, -0.62]); line([0.24, -0.62], [0.52, -0.58]); }
  else if (mood === 'cry') { arc(-0.34, -0.2, 0.17, 0.1, 0.9); arc(0.34, -0.2, 0.17, 0.1, 0.9); c.fillStyle = '#6fcaff'; for (const x of [-0.42, 0.24]) c.fillRect(x, 0, 0.18, 0.62); line([-0.56, -0.44], [-0.24, -0.58]); line([0.56, -0.44], [0.24, -0.58]); arc(0, 0.5, 0.17, 1.12, 1.88); }
  else if (mood === 'angry') { eye(-0.32); eye(0.32); c.lineWidth = 0.13; line([-0.6, -0.5], [-0.14, -0.26]); line([0.6, -0.5], [0.14, -0.26]); c.lineWidth = 0.09; line([-0.26, 0.42], [-0.13, 0.32], [0, 0.42], [0.13, 0.32], [0.26, 0.42]); }
  else if (mood === 'love') { for (const x of [-0.36, 0.36]) { c.fillStyle = '#ff3d62'; c.beginPath(); c.moveTo(x, 0.12); c.bezierCurveTo(x - 0.42, -0.16, x - 0.2, -0.46, x, -0.24); c.bezierCurveTo(x + 0.2, -0.46, x + 0.42, -0.16, x, 0.12); c.fill(); } arc(0, 0.18, 0.2, 0.15, 0.85); blush(); }
  else if (mood === 'sleepy') { line([-0.5, -0.08], [-0.2, -0.08]); line([0.2, -0.08], [0.5, -0.08]); dot(0, 0.36, 0.11, 0.14, '#5a1530'); c.font = '900 .42px sans-serif'; c.fillStyle = INK; c.fillText('z', 0.5, -0.42); c.font = '900 .3px sans-serif'; c.fillText('z', 0.78, -0.66); }
  else if (mood === 'cheeky') { eye(-0.34); arc(0.34, -0.04, 0.16, 1.1, 1.9); arc(0, 0.12, 0.28, 0.12, 0.88); c.fillStyle = '#ff6f86'; c.beginPath(); c.ellipse(0.1, 0.5, 0.13, 0.2, 0, 0, 7); c.fill(); c.lineWidth = 0.05; c.stroke(); }
  else if (mood === 'dizzy') { c.lineWidth = 0.07; for (const x of [-0.34, 0.34]) { dot(x, -0.12, 0.25, 0.27, '#fff'); c.beginPath(); for (let i = 0; i < 26; i++) { const a = i * 0.5, r = i * 0.0088; c.lineTo(x + Math.cos(a) * r, -0.12 + Math.sin(a) * r); } c.stroke(); } line([-0.26, 0.38], [-0.13, 0.3], [0, 0.4], [0.13, 0.3], [0.26, 0.38]); }
  else if (mood === 'blink') { line([-0.46, -0.1], [-0.2, -0.1]); line([0.2, -0.1], [0.46, -0.1]); arc(0, 0.14, 0.2, 0.15, 0.85); }
  else { eye(-0.33); eye(0.33); arc(0, 0.14, 0.2, 0.15, 0.85); }
}
function ears(c, ch) {
  const blob = (x, y, rx, ry, a, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); c.fill(); }, tri = (p, col) => { c.fillStyle = col; c.beginPath(); p.forEach(q => c.lineTo(...q)); c.closePath(); c.fill(); };
  for (const s of [-1, 1]) {
    if (ch.ears === 'bunny') { blob(s * 0.36, -1.12, 0.2, 0.52, s * 0.18, ch.body); blob(s * 0.36, -1.1, 0.1, 0.36, s * 0.18, ch.belly); }
    if (ch.ears === 'cat') { tri([[s * 0.18, -0.86], [s * 0.86, -0.44], [s * 0.82, -1.24]], ch.body); tri([[s * 0.4, -0.86], [s * 0.76, -0.62], [s * 0.74, -1.04]], ch.belly); }
    if (ch.ears === 'bear') { blob(s * 0.66, -0.78, 0.3, 0.3, 0, ch.body); blob(s * 0.66, -0.78, 0.16, 0.16, 0, ch.belly); }
    if (ch.ears === 'frog') { blob(s * 0.5, -0.86, 0.32, 0.32, 0, ch.body); blob(s * 0.5, -0.9, 0.2, 0.2, 0, '#fff'); blob(s * 0.5, -0.88, 0.11, 0.13, 0, INK); }
    if (ch.ears === 'antenna') { c.strokeStyle = ch.dark; c.lineWidth = 0.09; c.beginPath(); c.moveTo(s * 0.24, -0.9); c.quadraticCurveTo(s * 0.3, -1.3, s * 0.56, -1.36); c.stroke(); blob(s * 0.58, -1.36, 0.16, 0.16, 0, '#ff5c4d'); }
    if (ch.ears === 'horns') tri([[s * 0.26, -0.9], [s * 0.68, -0.7], [s * 0.66, -1.24]], '#ffe7c2');
  }
  if (ch.ears === 'fin') tri([[-0.34, -0.9], [0.36, -0.88], [0.24, -1.44]], ch.dark);
  if (ch.ears === 'tuft') for (const [x, r] of [[-0.3, 0.26], [0, 0.36], [0.32, 0.26]]) blob(x, -0.98, r, r, 0, ch.body);
}
// Hats are won with stars. need: how many.
export const HATS = [{ name: 'No hat', need: 0 }, { name: 'Party hat', need: 4 }, { name: 'Bobble hat', need: 10 }, { name: 'Cap', need: 18 }, { name: 'Chef’s hat', need: 28 }, { name: 'Top hat', need: 40 }, { name: 'Pirate hat', need: 56 }, { name: 'Crown', need: 80 }];
// Trails are won with golden ducks, one hidden on every hole.
export const TRAILS = [{ name: 'No trail', need: 0 }, { name: 'Bubbles', need: 2 }, { name: 'Gold dust', need: 5 }, { name: 'Slime', need: 9 }, { name: 'Rainbow', need: 14 }, { name: 'Fire', need: 20 }, { name: 'Stardust', need: 28 }, { name: 'Confetti', need: 40 }];
export const TRAIL_COLS = [[], ['#ffffff', '#bfeaff', '#8fd8ff'], ['#ffd23e', '#fff2a8', '#ffb400'], ['#7be04a', '#4fbf2a', '#a9f07a'], ['#ff5c4d', '#ff9b2f', '#ffd23e', '#5cc653', '#3fa9f5', '#8f6be8'], ['#ff5c2e', '#ffb52e', '#ffe27a'], ['#c9b5ff', '#ffffff', '#8fd0ff'], ['#ff5c4d', '#ffd23e', '#3fa9f5', '#5cc653', '#ff9fc0']];
export function trailIcon(n, px = 96) {
  const key = 'r' + n; if (made.has(key)) return made.get(key); const v = document.createElement('canvas'); v.width = v.height = px; const c = v.getContext('2d'); c.scale(px / 2, px / 2); c.translate(1, 1); c.lineCap = 'round';
  const el = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }, L = TRAIL_COLS[n];
  if (n === 4) L.forEach((col, i) => { c.strokeStyle = col; c.lineWidth = 0.13; c.beginPath(); c.moveTo(-0.9, 0.55 - i * 0.12); c.quadraticCurveTo(-0.2, 0.6 - i * 0.12, 0.4, -0.1 - i * 0.1); c.stroke(); });
  else for (let i = 0; i < 15 && L.length; i++) { const u = i / 15; el(-0.85 + u * 1.2 + Math.sin(i * 5) * 0.08, 0.6 - u * u * 0.9 + Math.sin(i * 7.3) * 0.2 * (1.2 - u), 0.06 + u * 0.13, L[i % L.length]); }
  el(0.5, -0.38, 0.34, n ? '#2a2140' : '#cdb98f'); el(0.4, -0.5, 0.09, '#fff'); made.set(key, v); return v;
}
export function duckIcon(px = 64) {
  const key = 'duck' + px; if (made.has(key)) return made.get(key); const v = document.createElement('canvas'); v.width = v.height = px; const c = v.getContext('2d'); c.scale(px / 2, px / 2); c.translate(1, 1); const el = (x, y, rx, ry, col, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); c.fill(); };
  el(0.08, 0.35, 0.72, 0.46, '#ffc21a'); el(0.7, 0.08, 0.2, 0.12, '#ffc21a', -0.8); el(-0.32, -0.3, 0.4, 0.38, '#ffd23e'); el(-0.76, -0.22, 0.22, 0.11, '#ff7a2f'); el(-0.42, -0.4, 0.075, 0.09, '#2a2140'); el(0.2, 0.32, 0.34, 0.2, '#f0a800', -0.15); made.set(key, v); return v;
}
export function hat(c, n) {
  const el = (x, y, rx, ry, col, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); c.fill(); }, shape = (col, ...p) => { c.fillStyle = col; c.beginPath(); p.forEach(q => c.lineTo(...q)); c.closePath(); c.fill(); };
  if (n === 1) { shape('#8f6be8', [-0.36, -0.86], [0.36, -0.86], [0, -1.6]); shape('#ffd23e', [-0.25, -1.08], [0.25, -1.08], [0.16, -1.27], [-0.16, -1.27]); el(0, -1.56, 0.12, 0.12, '#ff5c4d'); }
  if (n === 2) { c.fillStyle = '#e8404a'; c.beginPath(); c.arc(0, -0.72, 0.62, Math.PI, 0); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-0.7, -0.86, 1.4, 0.26, 0.12); c.fill(); el(0, -1.36, 0.19, 0.19, '#fff'); }
  if (n === 3) { c.fillStyle = '#2f8fe8'; c.beginPath(); c.arc(0, -0.74, 0.58, Math.PI, 0); c.fill(); el(0.12, -0.72, 0.78, 0.13, '#1d62aa'); el(0, -1.31, 0.08, 0.06, '#fff'); }
  if (n === 4) { for (const [x, y] of [[-0.34, -1.3], [0.34, -1.3], [0, -1.45]]) el(x, y, 0.34, 0.3, '#fff'); c.fillStyle = '#eef1f7'; c.fillRect(-0.46, -1.24, 0.92, 0.46); }
  if (n === 5) { c.fillStyle = '#2a2140'; c.fillRect(-0.4, -1.62, 0.8, 0.8); el(0, -0.82, 0.78, 0.14, '#2a2140'); c.fillStyle = '#e8404a'; c.fillRect(-0.4, -1.06, 0.8, 0.16); }
  if (n === 6) { c.fillStyle = '#2a2140'; c.beginPath(); c.moveTo(-0.95, -0.78); c.quadraticCurveTo(-0.5, -1.62, 0, -1.4); c.quadraticCurveTo(0.5, -1.62, 0.95, -0.78); c.quadraticCurveTo(0, -1.02, -0.95, -0.78); c.fill(); el(0, -1.16, 0.15, 0.14, '#fff'); el(-0.05, -1.18, 0.035, 0.045, '#2a2140'); el(0.05, -1.18, 0.035, 0.045, '#2a2140'); }
  if (n === 7) { shape('#ffc21a', [-0.52, -0.8], [0.52, -0.8], [0.62, -1.46], [0.28, -1.14], [0, -1.56], [-0.28, -1.14], [-0.62, -1.46]); for (const [x, col] of [[-0.28, '#3fa9f5'], [0, '#ff5c4d'], [0.28, '#5cc653']]) el(x, -0.95, 0.08, 0.08, col); }
}
export function hatIcon(n, px = 96) { const key = 'h' + n + px; if (made.has(key)) return made.get(key); const v = document.createElement('canvas'); v.width = v.height = px; const c = v.getContext('2d'); c.translate(px / 2, px * 1.08); c.scale(px * 0.5, px * 0.5); if (n) hat(c, n); else { c.strokeStyle = '#cdb98f'; c.lineWidth = 0.1; c.setLineDash([0.16, 0.14]); c.beginPath(); c.arc(0, -1.3, 0.5, 0, 7); c.stroke(); } made.set(key, v); return v; }
export const THROWS = [['pie', 'Custard pie'], ['tomato', 'Tomato'], ['egg', 'Egg'], ['slime', 'Slime'], ['balloon', 'Water balloon'], ['fish', 'Wet fish'], ['glitter', 'Glitter'], ['flowers', 'Flowers']];
// How the face looks behind it, and what colour it bursts into.
export const SPLAT_MOOD = { flowers: 'love', glitter: 'cheer', slime: 'cry', fish: 'dizzy' }, SPLAT_COL = { pie: '#fff6d6', tomato: '#e23b2c', egg: '#ffc21a', slime: '#7be04a', balloon: '#8fd8ff', fish: '#a9dcf5' };
export function throwIcon(k, px = 96) {
  const key = 't' + k; if (made.has(key)) return made.get(key); const v = document.createElement('canvas'); v.width = v.height = px; const c = v.getContext('2d'); c.scale(px / 2, px / 2); c.translate(1, 1); const el = (x, y, rx, ry, col, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); c.fill(); };
  if (k === 'pie') { el(0, 0.32, 0.78, 0.3, '#d49a52'); el(0, 0.2, 0.74, 0.28, '#fff3c4'); for (const [x, y, r] of [[-0.36, 0.06, 0.28], [0.36, 0.06, 0.28], [0, -0.14, 0.36], [0, 0.16, 0.34]]) el(x, y, r, r * 0.8, '#fffdf2'); el(0, -0.46, 0.13, 0.13, '#e8303f'); }
  if (k === 'tomato') { el(0, 0.08, 0.66, 0.6, '#ee4b3b'); el(-0.26, -0.14, 0.17, 0.1, '#ff9d8f', -0.5); for (let i = 0; i < 5; i++) el(Math.cos(i * 1.257 - 1.57) * 0.2, -0.46 + Math.sin(i * 1.257 - 1.57) * 0.1, 0.17, 0.07, '#2c8234', i * 1.257 - 1.57); }
  if (k === 'flowers') { c.strokeStyle = '#2c8234'; c.lineWidth = 0.09; for (const [x, y] of [[-0.34, -0.26], [0.34, -0.22], [0, -0.44]]) { c.beginPath(); c.moveTo(0, 0.8); c.lineTo(x, y); c.stroke(); } for (const [x, y, col] of [[-0.36, -0.26, '#ff5a8a'], [0.36, -0.22, '#8f6be8'], [0, -0.48, '#ff9b2f']]) { for (let i = 0; i < 5; i++) el(x + Math.cos(i * 1.257) * 0.19, y + Math.sin(i * 1.257) * 0.19, 0.14, 0.14, col); el(x, y, 0.12, 0.12, '#ffd23e'); } }
  if (k === 'egg') { el(0, 0.06, 0.56, 0.7, '#fff3df'); el(-0.2, -0.24, 0.13, 0.2, '#ffffff', 0.4); el(0.2, 0.3, 0.05, 0.05, '#d9b48a'); el(-0.12, 0.42, 0.04, 0.04, '#d9b48a'); el(0.3, -0.06, 0.04, 0.04, '#d9b48a'); }
  if (k === 'slime') { el(0, 0.16, 0.66, 0.54, '#7be04a'); el(0, -0.3, 0.3, 0.34, '#7be04a'); el(-0.5, 0.56, 0.18, 0.2, '#7be04a'); el(0.44, 0.6, 0.14, 0.18, '#7be04a'); el(-0.22, 0.0, 0.14, 0.2, '#d2ffb4', 0.4); el(0.26, 0.24, 0.1, 0.1, '#4fbf2a'); el(0.02, 0.42, 0.07, 0.07, '#4fbf2a'); }
  if (k === 'balloon') { el(0, 0.12, 0.56, 0.62, '#3fa9f5'); c.fillStyle = '#1d72c4'; c.beginPath(); c.moveTo(0, -0.46); c.lineTo(-0.2, -0.76); c.lineTo(0.2, -0.76); c.closePath(); c.fill(); el(-0.2, -0.12, 0.13, 0.2, '#d5eeff', 0.5); }
  if (k === 'fish') { c.save(); c.rotate(-0.4); c.fillStyle = '#3f8fc4'; c.beginPath(); c.moveTo(0.3, 0); c.lineTo(0.88, -0.36); c.lineTo(0.88, 0.36); c.closePath(); c.fill(); el(-0.12, 0, 0.62, 0.36, '#6fbfe8'); el(-0.12, 0.14, 0.5, 0.2, '#d8f2ff'); el(-0.44, -0.08, 0.11, 0.11, '#fff'); el(-0.46, -0.08, 0.055, 0.055, '#2a2140'); el(0.06, 0.02, 0.18, 0.09, '#3f8fc4', 0.4); c.restore(); }
  if (k === 'glitter') { const s = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * 0.36 : r; c.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); } c.closePath(); c.fill(); }; s(-0.1, 0.12, 0.6, '#ff6fd8'); s(0.5, -0.4, 0.36, '#ffb400'); s(-0.56, -0.5, 0.28, '#3fa9f5'); s(0.52, 0.52, 0.26, '#8f6be8'); }
  made.set(key, v); return v;
}
// What is left on a face for a while.
export function splat(c, k) {
  const el = (x, y, rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
  if (k === 'pie') { for (const [x, y, r] of [[-0.42, -0.3, 0.3], [0.1, -0.44, 0.34], [0.5, -0.1, 0.28], [-0.1, 0.24, 0.32], [-0.6, 0.1, 0.2], [0.42, 0.4, 0.2]]) el(x, y, r, r * 0.9, '#fff6d6'); el(-0.4, 0.55, 0.09, 0.3, '#fff6d6'); el(0.14, 0.7, 0.08, 0.26, '#fff6d6'); el(-0.28, -0.24, 0.1, 0.12, '#2a2140'); el(0.32, -0.24, 0.1, 0.12, '#2a2140'); el(0.02, 0.34, 0.12, 0.1, '#5a1530'); }
  if (k === 'tomato') { for (const [x, y, r] of [[0.3, -0.4, 0.3], [-0.5, 0.02, 0.18], [0.5, 0.24, 0.2], [0.05, -0.6, 0.18]]) el(x, y, r, r * 0.85, '#e23b2c'); el(0.36, -0.02, 0.08, 0.34, '#e23b2c'); el(-0.46, 0.3, 0.06, 0.24, '#e23b2c'); for (const [x, y] of [[0.24, -0.42], [0.4, -0.34], [-0.5, 0.02]]) el(x, y, 0.04, 0.05, '#ffd98a'); }
  if (k === 'egg') { for (const [x, y, r] of [[0.02, -0.5, 0.42], [-0.44, -0.3, 0.26], [0.48, -0.32, 0.24]]) el(x, y, r, r * 0.72, '#fffdf6'); el(-0.5, 0.02, 0.08, 0.32, '#fffdf6'); el(0.5, 0.04, 0.07, 0.3, '#fffdf6'); el(0.04, -0.52, 0.21, 0.19, '#ffb400'); el(-0.02, -0.58, 0.07, 0.05, '#ffe27a'); el(0.2, -0.24, 0.05, 0.18, '#ffb400'); }
  if (k === 'slime') { el(0, -0.74, 0.86, 0.34, '#7be04a'); for (const [x, h] of [[-0.62, 0.62], [-0.3, 0.28], [0.06, 0.42], [0.4, 0.2], [0.66, 0.56]]) { c.fillStyle = '#7be04a'; c.fillRect(x - 0.1, -0.7, 0.2, h + 0.2); el(x, -0.5 + h, 0.12, 0.14, '#7be04a'); } el(-0.36, -0.72, 0.16, 0.07, '#d2ffb4'); el(0.3, -0.62, 0.06, 0.06, '#4fbf2a'); }
  if (k === 'balloon') for (const [x, y, r] of [[-0.6, -0.4, 0.1], [0.56, -0.5, 0.12], [-0.12, -0.66, 0.1], [0.66, 0.1, 0.09], [-0.66, 0.24, 0.11], [0.1, 0.62, 0.1], [0.36, -0.02, 0.06]]) { el(x, y + r * 0.4, r, r * 1.3, '#59bdf7'); el(x - r * 0.3, y, r * 0.28, r * 0.4, '#eaf8ff'); }
  if (k === 'fish') { el(0.52, 0.16, 0.24, 0.17, 'rgba(230,50,70,.5)'); for (const i of [-1, 0, 1]) el(0.66 + Math.abs(i) * -0.04, 0.16 + i * 0.15, 0.13, 0.045, 'rgba(230,50,70,.5)'); for (const [x, y] of [[-0.5, -0.46], [0.3, -0.62], [-0.56, 0.3]]) { el(x, y, 0.09, 0.07, '#a9dcf5'); el(x, y, 0.045, 0.035, '#e8f8ff'); } }
  if (k === 'glitter') { for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.3 + (i * 0.37 % 1) * 0.6; c.save(); c.translate(Math.cos(a) * r, Math.sin(a) * r * 0.9); c.rotate(i); c.fillStyle = ['#ff6fd8', '#ffb400', '#3fa9f5', '#8f6be8', '#5cc653'][i % 5]; c.fillRect(-0.05, -0.05, 0.1, 0.1); c.restore(); } }
  if (k === 'flowers') for (const [x, y, col] of [[-0.62, -0.42, '#ff5a8a'], [0.6, -0.46, '#8f6be8'], [0, -0.72, '#ff9b2f']]) { for (let i = 0; i < 5; i++) el(x + Math.cos(i * 1.257) * 0.13, y + Math.sin(i * 1.257) * 0.13, 0.1, 0.1, col); el(x, y, 0.08, 0.08, '#ffd23e'); }
}
const made = new Map();
// A whole head as a canvas, for buttons and bubbles.
export function portrait(i, mood = 'calm', px = 128, top = 0) {
  const key = i + mood + px + '/' + top; if (made.has(key)) return made.get(key);
  const v = document.createElement('canvas'); v.width = v.height = px; const c = v.getContext('2d'), ch = CHARS[i];
  c.translate(px / 2, px * 0.6); c.scale(px * 0.36, px * 0.36);
  ears(c, ch); c.fillStyle = ch.body; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill();
  c.save(); c.clip(); c.fillStyle = ch.belly; c.beginPath(); c.ellipse(0, 0.72, 0.7, 0.5, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(-0.42, -0.66, 0.3, 0.16, -0.5, 0, 7); c.fill(); c.restore();
  features(c, mood); if (top) hat(c, top); made.set(key, v); return v;
}
const urls = new Map();
export function picture(i, mood = 'calm', top = 0) { const k = i + mood + top; if (!urls.has(k)) urls.set(k, portrait(i, mood, 128, top).toDataURL()); return urls.get(k); }

// Pictures for the prank buttons.
export function prankIcon(kind, px = 96) {
  const key = 'p' + kind + px; if (made.has(key)) return made.get(key);
  const v = document.createElement('canvas'); v.width = v.height = px; const c = v.getContext('2d'); c.scale(px / 2, px / 2); c.translate(1, 1); c.lineCap = c.lineJoin = 'round';
  const el = (x, y, rx, ry, col, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); c.fill(); };
  if (kind === 'whirl') { c.strokeStyle = '#e9f0ff'; c.lineWidth = 0.17; [[-0.55, 0.62], [-0.22, 0.46], [0.1, 0.32], [0.4, 0.19]].forEach(([y, r]) => { c.beginPath(); c.ellipse(0, y, r, 0.15, 0, 0.3, 5.6); c.stroke(); }); el(0.05, 0.68, 0.1, 0.07, '#e9f0ff'); }
  if (kind === 'jelly') { c.fillStyle = '#ff5a8a'; c.beginPath(); c.moveTo(-0.7, 0.55); c.quadraticCurveTo(-0.5, -0.6, 0, -0.6); c.quadraticCurveTo(0.5, -0.6, 0.7, 0.55); c.closePath(); c.fill(); el(-0.22, -0.2, 0.1, 0.22, 'rgba(255,255,255,.6)', 0.3); el(0, 0.58, 0.82, 0.13, '#fff'); }
  if (kind === 'ice') { c.strokeStyle = '#d6f6ff'; c.lineWidth = 0.13; for (let i = 0; i < 3; i++) { c.save(); c.rotate(i * Math.PI / 3); c.beginPath(); c.moveTo(0, -0.72); c.lineTo(0, 0.72); for (const s of [-1, 1]) { c.moveTo(-0.2, s * 0.66); c.lineTo(0, s * 0.42); c.lineTo(0.2, s * 0.66); } c.stroke(); c.restore(); } }
  if (kind === 'glue') { el(0, 0.3, 0.72, 0.38, '#ffcf3f'); el(-0.4, 0.05, 0.26, 0.2, '#ffcf3f'); el(0.42, 0.1, 0.24, 0.18, '#ffcf3f'); c.fillStyle = '#ffcf3f'; c.fillRect(-0.09, -0.75, 0.18, 0.9); el(0, -0.72, 0.17, 0.17, '#ffcf3f'); el(-0.28, 0.2, 0.17, 0.07, 'rgba(255,255,255,.7)', -0.3); }
  if (kind === 'cork') { c.fillStyle = '#d99a5b'; c.beginPath(); c.moveTo(-0.5, -0.5); c.lineTo(0.5, -0.5); c.lineTo(0.36, 0.62); c.lineTo(-0.36, 0.62); c.closePath(); c.fill(); el(0, -0.5, 0.5, 0.17, '#f2c08a'); el(-0.12, 0.1, 0.07, 0.07, '#a86b30'); el(0.16, 0.32, 0.06, 0.06, '#a86b30'); el(0.2, -0.12, 0.05, 0.05, '#a86b30'); }
  if (kind === 'magnet') { c.lineCap = 'butt'; c.lineWidth = 0.32; c.strokeStyle = '#ff4d4d'; c.beginPath(); c.moveTo(-0.42, 0.2); c.lineTo(-0.42, -0.1); c.arc(0, -0.1, 0.42, Math.PI, 0); c.lineTo(0.42, 0.2); c.stroke(); c.strokeStyle = '#fff'; for (const x of [-0.42, 0.42]) { c.beginPath(); c.moveTo(x, 0.2); c.lineTo(x, 0.52); c.stroke(); } }
  if (kind === 'heavy') { c.fillStyle = '#d7dbe6'; c.beginPath(); c.moveTo(-0.42, -0.24); c.lineTo(0.42, -0.24); c.lineTo(0.68, 0.62); c.lineTo(-0.68, 0.62); c.closePath(); c.fill(); c.strokeStyle = '#d7dbe6'; c.lineWidth = 0.14; c.beginPath(); c.arc(0, -0.42, 0.2, 0, 7); c.stroke(); el(0, 0.2, 0.2, 0.2, '#5a6178'); }
  if (kind === 'banana') { c.strokeStyle = '#ffd23e'; c.lineWidth = 0.27; for (const [x, y] of [[-0.62, 0.5], [-0.02, 0.62], [0.62, 0.46]]) { c.beginPath(); c.moveTo(0, -0.24); c.quadraticCurveTo(x * 0.9, -0.18, x, y); c.stroke(); } c.strokeStyle = '#fff3b0'; c.lineWidth = 0.09; for (const [x, y] of [[-0.6, 0.44], [0.6, 0.4]]) { c.beginPath(); c.moveTo(0, -0.2); c.quadraticCurveTo(x * 0.88, -0.14, x, y); c.stroke(); } c.strokeStyle = '#a8713c'; c.lineWidth = 0.15; c.beginPath(); c.moveTo(0, -0.36); c.lineTo(0.05, -0.66); c.stroke(); }
  if (kind === 'fan') { c.strokeStyle = '#e9f0ff'; c.lineWidth = 0.1; c.beginPath(); c.arc(0, -0.16, 0.6, 0, 7); c.stroke(); for (let i = 0; i < 3; i++) el(Math.cos(i * 2.094) * 0.27, -0.16 + Math.sin(i * 2.094) * 0.27, 0.27, 0.15, '#7fe3ff', i * 2.094 + 0.35); el(0, -0.16, 0.11, 0.11, '#ffd23e'); c.beginPath(); c.moveTo(0, 0.44); c.lineTo(0, 0.7); c.moveTo(-0.32, 0.76); c.lineTo(0.32, 0.76); c.stroke(); }
  if (kind === 'shroom') { c.fillStyle = '#fff3df'; c.beginPath(); c.roundRect(-0.23, 0, 0.46, 0.7, 0.18); c.fill(); c.fillStyle = '#ff5fc0'; c.beginPath(); c.ellipse(0, 0.12, 0.76, 0.76, 0, Math.PI, 0); c.closePath(); c.fill(); el(-0.36, -0.12, 0.14, 0.12, '#fff'); el(0.08, -0.38, 0.17, 0.13, '#fff'); el(0.46, -0.06, 0.1, 0.1, '#fff'); }
  if (kind === 'fog') { for (const [x, y, r] of [[-0.42, 0.06, 0.34], [0.36, 0.1, 0.32], [-0.04, -0.18, 0.42], [0, 0.2, 0.36]]) el(x, y, r, r * 0.9, '#eef3ff'); c.strokeStyle = '#c3d0f2'; c.lineWidth = 0.1; c.beginPath(); c.moveTo(-0.5, 0.64); c.lineTo(0.28, 0.64); c.moveTo(-0.16, 0.82); c.lineTo(0.54, 0.82); c.stroke(); }
  if (kind === 'spring') { c.strokeStyle = '#d7dbe6'; c.lineWidth = 0.12; c.beginPath(); [0.72, 0.5, 0.28, 0.06].forEach((y, i) => { c.lineTo(i % 2 ? 0.34 : -0.34, y); c.lineTo(i % 2 ? -0.34 : 0.34, y - 0.11); }); c.stroke(); el(0, -0.42, 0.36, 0.36, '#ff9b2f'); el(-0.12, -0.54, 0.1, 0.08, '#ffe0b0'); }
  if (kind === 'swap') { c.lineWidth = 0.15; for (const [s, col] of [[1, '#ff9fc0'], [-1, '#7fe3ff']]) { c.save(); c.scale(s, s); c.strokeStyle = c.fillStyle = col; c.beginPath(); c.arc(0, 0, 0.52, Math.PI * 1.1, Math.PI * 1.78); c.stroke(); c.beginPath(); c.moveTo(0.68, -0.52); c.lineTo(0.62, 0.02); c.lineTo(0.18, -0.24); c.closePath(); c.fill(); c.restore(); } }
  if (kind === 'turbo') { const flame = (s, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, 0.78 - (1 - s) * 0.1); c.bezierCurveTo(-0.95 * s, 0.7, -0.62 * s, -0.1, -0.3 * s, -0.36 * s); c.bezierCurveTo(-0.28 * s, -0.02, -0.06 * s, -0.1, 0.06 * s, -0.84 * s); c.bezierCurveTo(0.5 * s, -0.36, 0.95 * s, 0.66, 0, 0.78 - (1 - s) * 0.1); c.fill(); }; flame(1, '#ff5c2e'); flame(0.68, '#ffb52e'); flame(0.36, '#fff3b0'); }
  if (kind === 'boom') { el(-0.06, 0.18, 0.56, 0.56, '#3b4468'); el(-0.26, -0.04, 0.15, 0.1, '#aab4da', -0.6); c.fillStyle = '#8d95b5'; c.save(); c.translate(0.3, -0.26); c.rotate(0.75); c.fillRect(-0.16, -0.13, 0.32, 0.2); c.restore(); c.strokeStyle = '#f2c08a'; c.lineWidth = 0.1; c.beginPath(); c.moveTo(0.36, -0.34); c.quadraticCurveTo(0.42, -0.66, 0.62, -0.62); c.stroke(); for (let i = 0; i < 6; i++) { c.strokeStyle = i % 2 ? '#ffd23e' : '#ff8a2f'; c.lineWidth = 0.08; c.beginPath(); c.moveTo(0.64 + Math.cos(i) * 0.09, -0.64 + Math.sin(i) * 0.09); c.lineTo(0.64 + Math.cos(i) * 0.24, -0.64 + Math.sin(i) * 0.24); c.stroke(); } }
  made.set(key, v); return v;
}
export const PRANK_TEXT = { whirl: ['Whirl', 'Throws balls about'], jelly: ['Jelly', 'Bounces balls away'], ice: ['Ice', 'A slippery patch'], glue: ['Glue', 'A sticky patch'], cork: ['Cork', 'Plugs the cup for 4 seconds'], magnet: ['Magnet', 'The cup pulls your next putt in'], heavy: ['Heavy', 'Your next putt knocks harder'], banana: ['Banana', 'Sends a ball skidding off sideways'], fan: ['Fan', 'Blows balls back for three putts'], shroom: ['Dizzy', 'A mushroom that makes the next aim wobble'], fog: ['Fog', 'Hides the course for three putts'], spring: ['Spring', 'Your next putt hops over things'], swap: ['Swap', 'Trade places with the ball nearest the cup'], turbo: ['Turbo', 'Everyone’s next putt is much faster'], boom: ['Bomb', 'Goes off on a rival’s next putt'] };
