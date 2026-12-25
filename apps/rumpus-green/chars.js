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
const made = new Map();
// A whole head as a canvas, for buttons and bubbles.
export function portrait(i, mood = 'calm', px = 128) {
  const key = i + mood + px; if (made.has(key)) return made.get(key);
  const v = document.createElement('canvas'); v.width = v.height = px; const c = v.getContext('2d'), ch = CHARS[i];
  c.translate(px / 2, px * 0.6); c.scale(px * 0.36, px * 0.36);
  ears(c, ch); c.fillStyle = ch.body; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill();
  c.save(); c.clip(); c.fillStyle = ch.belly; c.beginPath(); c.ellipse(0, 0.72, 0.7, 0.5, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(-0.42, -0.66, 0.3, 0.16, -0.5, 0, 7); c.fill(); c.restore();
  features(c, mood); made.set(key, v); return v;
}
const urls = new Map();
export function picture(i, mood = 'calm') { const k = i + mood; if (!urls.has(k)) urls.set(k, portrait(i, mood, 128).toDataURL()); return urls.get(k); }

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
  made.set(key, v); return v;
}
export const PRANK_TEXT = { whirl: ['Whirl', 'Throws balls about'], jelly: ['Jelly', 'Bounces balls away'], ice: ['Ice', 'A slippery patch'], glue: ['Glue', 'A sticky patch'], cork: ['Cork', 'Plugs the cup for 4 seconds'], magnet: ['Magnet', 'The cup pulls your next putt in'], heavy: ['Heavy', 'Your next putt knocks harder'] };
