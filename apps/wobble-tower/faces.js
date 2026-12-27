// The faces, drawn flat. They started out in Rumpus Green, whose eight reactions these match.
export const EMOTES = [['laugh', 'Ha ha!'], ['cheer', 'Woo hoo!'], ['shock', 'What?!'], ['cry', 'Oh no'], ['angry', 'Grr!'], ['love', 'Aww'], ['sleepy', 'Hurry up'], ['cheeky', 'Nyah nyah']];
const INK = '#2a1a3e';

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
const made = new Map();
// A see-through square with just the face on it.
export function face(mood, px = 256) {
  const key = mood + px; if (made.has(key)) return made.get(key); const v = document.createElement('canvas'); v.width = v.height = px; const c = v.getContext('2d'); c.translate(px / 2, px / 2); c.scale(px * 0.42, px * 0.42); features(c, mood); made.set(key, v); return v;
}
