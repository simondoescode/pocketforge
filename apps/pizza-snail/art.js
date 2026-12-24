// All artwork is drawn here in code, in a soft cut-out style: every shape is lit from the top left and casts a small shadow.
const TAU = Math.PI * 2;

export function mix(a, b, k) {
  const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const x = p(a), y = p(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('');
}

// Finds how big a path is, by running it without drawing.
const size = { x0: 0, y0: 0, x1: 0, y1: 0, at(x, y) { if (x < this.x0) this.x0 = x; if (x > this.x1) this.x1 = x; if (y < this.y0) this.y0 = y; if (y > this.y1) this.y1 = y; },
  moveTo(x, y) { this.at(x, y); }, lineTo(x, y) { this.at(x, y); }, quadraticCurveTo(a, b, x, y) { this.at((a + x) / 2, (b + y) / 2); this.at(x, y); }, bezierCurveTo(a, b, d, e, x, y) { this.at((a + d) / 2, (b + e) / 2); this.at(x, y); },
  arc(x, y, r) { this.at(x - r, y - r); this.at(x + r, y + r); }, ellipse(x, y, a, b) { const r = Math.max(a, b); this.at(x - r, y - r); this.at(x + r, y + r); }, rect(x, y, w, h) { this.at(x, y); this.at(x + w, y + h); }, roundRect(x, y, w, h) { this.rect(x, y, w, h); },
  closePath() {}, save() {}, restore() {}, translate() {}, rotate() {} };
const tones = new Map();
const tone = (color, by, k) => { const key = color + by; let t = tones.get(key); if (!t) { if (tones.size > 4000) tones.clear(); tones.set(key, t = mix(color, by, k)); } return t; };
// The same colour in shade. Warm things stay warm and cool things go a little violet, so nothing turns grey.
const dusk = new Map();
export function shade(color, k = 1) {
  const key = color + k; let t = dusk.get(key); if (t) return t; if (dusk.size > 4000) dusk.clear();
  const [r, g, b] = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16)), warm = Math.max(0, Math.min(1, (r - b) / 90)), m = [0.78 + 0.13 * warm, 0.8 - 0.05 * warm, 0.92 - 0.2 * warm];
  dusk.set(key, t = '#' + [r, g, b].map((v, i) => Math.round(v * (1 - (1 - m[i]) * k)).toString(16).padStart(2, '0')).join('')); return t;
}
// Fill a path as a soft, solid piece: warm light falls from the top left, and the underside turns cooler and deeper.
// `path` adds to an already begun path.
export function paper(c, color, path, { shadow = 3, edge = 0.32 } = {}) {
  if (shadow) {
    c.fillStyle = 'rgba(45,20,55,.12)';
    for (const k of shadow > 3.5 ? [1.7, 0.8] : [1]) { c.save(); c.translate(shadow * 0.4 * k, shadow * k); c.beginPath(); path(c); c.fill(); c.restore(); }
  }
  c.beginPath(); path(c);
  size.x0 = size.y0 = 1e9; size.x1 = size.y1 = -1e9; path(size);
  const w = size.x1 - size.x0, h = size.y1 - size.y0;
  if (w + h > 16 && color.length === 7) {
    const mx = size.x0 + w / 2, lean = Math.min(w, h) * 0.16, g = c.createLinearGradient(mx - lean, size.y0, mx + lean, size.y1); g.addColorStop(0, tone(color, '#fff4d2', 0.3)); g.addColorStop(0.42, color); g.addColorStop(1, shade(color)); c.fillStyle = g;
  } else c.fillStyle = color;
  c.fill();
  if (edge) { if (w + h > 40) { const g = c.createLinearGradient(0, size.y0, 0, size.y0 + h * 0.75); g.addColorStop(0, `rgba(255,255,255,${Math.min(1, edge * 1.9)})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.strokeStyle = g; } else c.strokeStyle = `rgba(255,255,255,${edge})`; c.lineWidth = 1.6; c.stroke(); }
}
// A wet highlight.
const gloss = (c, x, y, a, b, rot = -0.5, k = 0.5) => { c.fillStyle = `rgba(255,255,255,${k})`; c.beginPath(); c.ellipse(x, y, a, b, rot, 0, TAU); c.fill(); };
// A picture w by h units, drawn once by `fn` with (0, 0) at (ox, oy), and kept.
const kept = {};
function keep(key, w, h, ox, oy, z, fn) { if (kept[key]) return kept[key]; const k = document.createElement('canvas'); k.width = Math.ceil(w * z); k.height = Math.ceil(h * z); const x = k.getContext('2d'); x.scale(z, z); x.translate(ox, oy); fn(x); return kept[key] = k; }
const circ = (x, y, r) => c => { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); };
const ell = (x, y, a, b, rot = 0) => c => { c.moveTo(x + a * Math.cos(rot), y + a * Math.sin(rot)); c.ellipse(x, y, a, b, rot, 0, TAU); };
const box = (x, y, w, h, r) => c => c.roundRect(x, y, w, h, r);
const poly = (...p) => c => { for (let i = 0; i < p.length; i += 2) i ? c.lineTo(p[i], p[i + 1]) : c.moveTo(p[i], p[i + 1]); c.closePath(); };
// A lumpy closed outline with n bumps.
const lumpy = (x, y, rx, ry, n, d, ph = 0) => c => {
  for (let i = 0; i <= 72; i++) {
    const a = i / 72 * TAU, k = 1 + d * Math.sin(a * n + ph);
    const px = x + Math.cos(a) * rx * k, py = y + Math.sin(a) * ry * k;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath();
};
const line = (c, color, w, ...p) => {
  c.strokeStyle = color; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath();
  for (let i = 0; i < p.length; i += 2) i ? c.lineTo(p[i], p[i + 1]) : c.moveTo(p[i], p[i + 1]);
  c.stroke();
};
const leaf = (x, y, len, wid, rot) => c => {
  const ax = Math.cos(rot), ay = Math.sin(rot);
  c.moveTo(x, y);
  c.quadraticCurveTo(x + ax * len / 2 - ay * wid, y + ay * len / 2 + ax * wid, x + ax * len, y + ay * len);
  c.quadraticCurveTo(x + ax * len / 2 + ay * wid, y + ay * len / 2 - ax * wid, x, y);
};
export const shapes = { circ, ell, box, poly, leaf };

/* ---------- Ingredients ---------- */
export const FOODS = ['tomato', 'chilli', 'onion', 'mushroom', 'pepper', 'corn', 'olive', 'broccoli', 'blueberry', 'fish', 'spinach', 'egg'];

// Whole ingredient, about 50 units in radius.
const whole = {
  tomato(c) {
    paper(c, '#e4483b', ell(0, 4, 46, 41));
    paper(c, '#ef6a55', ell(-16, -8, 13, 8, -0.5), { shadow: 0, edge: 0 });
    for (let i = 0; i < 5; i++) paper(c, '#4e8c4a', leaf(0, -32, 24, 6, 0.15 + i * 0.72), { shadow: 1.5 });
    line(c, '#3d7340', 6, 0, -33, 4, -46);
  },
  chilli(c) {
    paper(c, '#d9342f', c => { c.moveTo(-34, -30); c.quadraticCurveTo(-30, 28, 44, 34); c.quadraticCurveTo(6, 8, -4, -34); c.closePath(); });
    paper(c, '#4e8c4a', box(-39, -40, 38, 14, 7));
    line(c, '#4e8c4a', 7, -20, -38, -26, -52);
  },
  onion(c) {
    paper(c, '#a24a86', c => { c.moveTo(0, -46); c.bezierCurveTo(8, -26, 48, -24, 46, 8); c.bezierCurveTo(44, 48, -44, 48, -46, 8); c.bezierCurveTo(-48, -24, -8, -26, 0, -46); });
    c.strokeStyle = '#c987b3'; c.lineWidth = 3.5; c.beginPath();
    for (const k of [-24, 0, 24]) { c.moveTo(k * 0.3, -28); c.quadraticCurveTo(k * 1.7, 6, k * 0.4, 34); } c.stroke();
    for (const k of [-6, 0, 6]) line(c, '#e8d5b5', 2.5, k * 0.5, 39, k, 48);
  },
  mushroom(c) {
    paper(c, '#f3e2c8', box(-15, -4, 30, 46, 12));
    paper(c, '#b9805a', c => { c.moveTo(-46, 6); c.bezierCurveTo(-46, -56, 46, -56, 46, 6); c.quadraticCurveTo(0, 18, -46, 6); });
    for (const [x, y, r] of [[-20, -14, 7], [8, -26, 8], [26, -6, 5]]) paper(c, '#e2b893', circ(x, y, r), { shadow: 0 });
  },
  pepper(c) {
    paper(c, '#f2b52c', c => { c.moveTo(0, -28); c.bezierCurveTo(26, -44, 50, -24, 42, 12); c.bezierCurveTo(38, 48, 16, 48, 0, 40); c.bezierCurveTo(-16, 48, -38, 48, -42, 12); c.bezierCurveTo(-50, -24, -26, -44, 0, -28); });
    line(c, '#d4932a', 3.5, -10, -20, -13, 10, -8, 32); line(c, '#d4932a', 3.5, 12, -20, 15, 10, 10, 32);
    line(c, '#4e8c4a', 10, 0, -28, 5, -46);
  },
  corn(c) {
    paper(c, '#f6cf45', ell(0, -6, 22, 42));
    c.fillStyle = '#e2ae2e';
    for (let y = -36; y < 26; y += 11) for (const x of [-11, 0, 11]) { c.beginPath(); c.arc(x, y, 3.6, 0, TAU); c.fill(); }
    paper(c, '#6da653', leaf(0, 46, 66, 24, -2.2)); paper(c, '#5b9148', leaf(0, 46, 66, 24, -0.94));
  },
  olive(c) {
    paper(c, '#5c6b34', leaf(2, -28, 40, 11, -0.4));
    paper(c, '#53405f', ell(0, 6, 33, 39)); paper(c, '#806a8d', ell(-11, -8, 8, 13, 0.4), { shadow: 0, edge: 0 });
    paper(c, '#e4483b', circ(4, 32, 8), { shadow: 0 });
  },
  broccoli(c) {
    paper(c, '#a5c76f', c => { c.moveTo(-13, 44); c.lineTo(-20, -2); c.lineTo(20, -2); c.lineTo(13, 44); c.closePath(); });
    paper(c, '#3f8650', lumpy(0, -14, 42, 28, 8, 0.09));
    paper(c, '#58a064', lumpy(-6, -20, 22, 13, 6, 0.1), { shadow: 0, edge: 0 });
  },
  blueberry(c) {
    paper(c, '#4d63b8', circ(0, 2, 40)); paper(c, '#7487d2', ell(-14, -8, 10, 7, -0.6), { shadow: 0, edge: 0 });
    paper(c, '#34458c', lumpy(6, -12, 15, 13, 5, 0.25), { shadow: 0 });
  },
  fish(c) {
    paper(c, '#4f9fb0', poly(20, 0, 50, -24, 44, 0, 50, 24));
    paper(c, '#6cbccb', ell(-8, 0, 38, 23)); paper(c, '#4f9fb0', leaf(-6, 2, 24, 8, 0.3), { shadow: 1 });
    c.fillStyle = '#fff'; c.beginPath(); c.arc(-28, -5, 6, 0, TAU); c.fill(); c.fillStyle = '#33233c'; c.beginPath(); c.arc(-29, -5, 3, 0, TAU); c.fill();
  },
  spinach(c) {
    line(c, '#6da653', 7, 0, 46, 0, 8);
    paper(c, '#4a9a55', c => { c.moveTo(0, -48); c.bezierCurveTo(34, -30, 44, 10, 0, 28); c.bezierCurveTo(-44, 10, -34, -30, 0, -48); });
    line(c, '#8cc987', 3, 0, 24, 0, -34); line(c, '#8cc987', 2.5, -18, -10, 0, 4, 18, -10);
  },
  egg(c) {
    paper(c, '#f6d9b4', c => { c.moveTo(0, -46); c.bezierCurveTo(30, -46, 52, 42, 0, 44); c.bezierCurveTo(-52, 42, -30, -46, 0, -46); });
    for (const [x, y] of [[-14, -6], [12, 10], [2, -24], [-8, 22]]) paper(c, '#c98f5e', circ(x, y, 3.5), { shadow: 0, edge: 0 });
  },
  cheese(c) {
    paper(c, '#f2b52c', poly(-46, 12, 34, -32, 46, 12)); paper(c, '#fbd365', box(-46, 10, 92, 28, 4));
    for (const [x, y, r] of [[-20, 24, 7], [14, 20, 5], [30, 28, 6]]) paper(c, '#dc9f22', circ(x, y, r), { shadow: 0, edge: 0 });
  }
};
const SHINE = { tomato: [-18, -12, 9, 5], chilli: [-19, -6, 3, 12, 0.2], onion: [-24, -4, 5, 11, 0.5], mushroom: [-22, -24, 10, 4], pepper: [-26, -10, 5, 12, 0.3], corn: [-9, -28, 4, 9, 0.3], olive: [-12, -12, 4, 9, 0.5], broccoli: [-20, -26, 8, 4], blueberry: [-16, -12, 8, 5], fish: [-14, -13, 14, 3, -0.1], egg: [-13, -22, 7, 11, 0.4], cheese: [-24, 14, 14, 2, 0] };
export const drawFood = (c, id) => { c.drawImage(keep('food ' + id, 136, 136, 68, 68, 3.6, x => { whole[id](x); if (SHINE[id]) gloss(x, ...SHINE[id]); }), -68, -68, 136, 136); };

// One chopped piece, about 14 units in radius. b is how baked it is, 0 to 1.
const o = { shadow: 1.6, edge: 0.25 };
const piece = {
  tomato(c) { paper(c, '#d8402f', circ(0, 0, 15), o); paper(c, '#f07a5c', circ(0, 0, 11), { shadow: 0, edge: 0 }); c.fillStyle = '#fbd98c'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(Math.cos(i * 1.257) * 6.5, Math.sin(i * 1.257) * 6.5, 1.8, 0, TAU); c.fill(); } },
  chilli(c) { line(c, 'rgba(45,20,55,.2)', 7, -9, 6, 0, -3, 10, 0); line(c, '#d9342f', 7, -9, 4, 0, -5, 10, -2); },
  onion(c) { for (const r of [14, 8]) { c.beginPath(); c.arc(0, 1.5, r, 0, TAU); c.strokeStyle = 'rgba(45,20,55,.2)'; c.lineWidth = 3.5; c.stroke(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.strokeStyle = r > 10 ? '#a24a86' : '#e0b3d2'; c.stroke(); } },
  mushroom(c) { paper(c, '#f3e2c8', c => { c.moveTo(-15, 1); c.bezierCurveTo(-15, -18, 15, -18, 15, 1); c.lineTo(5, 3); c.lineTo(5, 14); c.lineTo(-5, 14); c.lineTo(-5, 3); c.closePath(); }, o); line(c, '#b9805a', 3, -13, -1, -9, -9, 0, -12, 9, -9, 13, -1); },
  pepper(c) { paper(c, '#f2b52c', c => { lumpy(0, 0, 15, 15, 4, 0.12)(c); lumpy(0, 0, 9, 9, 4, 0.12)(c); }, { ...o, shadow: 0 }); c.beginPath(); lumpy(0, 0, 12, 12, 4, 0.12)(c); c.strokeStyle = '#e09a24'; c.lineWidth = 5; c.stroke(); },
  corn(c) { for (const [x, y] of [[-7, 4], [6, 6], [0, -7]]) paper(c, '#f8d349', box(x - 5.5, y - 5.5, 11, 11, 4.5), o); },
  olive(c) { c.beginPath(); c.arc(0.5, 1.5, 9, 0, TAU); c.strokeStyle = 'rgba(45,20,55,.2)'; c.lineWidth = 7; c.stroke(); c.beginPath(); c.arc(0, 0, 9, 0, TAU); c.strokeStyle = '#53405f'; c.stroke(); },
  broccoli(c) { paper(c, '#a5c76f', box(-3.5, 0, 7, 14, 3), o); paper(c, '#3f8650', lumpy(0, -4, 14, 10, 6, 0.12), o); },
  blueberry(c) { paper(c, '#4d63b8', circ(0, 0, 10), o); paper(c, '#34458c', lumpy(1, -2, 4.5, 4.5, 5, 0.3), { shadow: 0, edge: 0 }); },
  fish(c) { paper(c, '#4f9fb0', poly(7, 0, 17, -7, 17, 7), o); paper(c, '#6cbccb', ell(-3, 0, 13, 7), o); c.fillStyle = '#33233c'; c.beginPath(); c.arc(-10, -1, 1.7, 0, TAU); c.fill(); },
  spinach(c) { paper(c, '#4a9a55', leaf(-15, 0, 30, 15, 0), o); line(c, '#8cc987', 1.8, -12, 0, 10, 0); },
  egg(c) { paper(c, '#fff8ea', lumpy(0, 0, 16, 14, 5, 0.1), o); paper(c, '#f5b431', circ(1, -1, 6.5), { shadow: 1 }); },
  cheese(c, b = 0) {
    if (b > 0) { c.globalAlpha *= b; c.fillStyle = '#fbd365'; c.beginPath(); lumpy(0, 0, 21, 17, 5, 0.12)(c); c.fill(); c.globalAlpha /= b; }
    if (b < 1) { c.globalAlpha *= 1 - b; for (const p of [[-13, -5, 0, -9], [-6, 6, 10, 9], [2, -2, 14, 3], [-14, 5, -5, -1]]) line(c, '#fbd365', 4, ...p); c.globalAlpha /= 1 - b; }
  }
};
const bit = (c, key, fn) => c.drawImage(keep('piece ' + key, 52, 52, 26, 26, 4.5, fn), -26, -26, 52, 52);
export function drawPiece(c, id, b = 0) {
  if (id !== 'cheese') return bit(c, id, x => { piece[id](x, 0); gloss(x, -4, -5, 3, 1.6, -0.5, 0.45); });
  const a = c.globalAlpha;
  if (b > 0) { c.globalAlpha = a * b; bit(c, 'melted', x => { piece.cheese(x, 1); gloss(x, -6, -6, 6, 2.2, -0.4, 0.5); }); }
  if (b < 1) { c.globalAlpha = a * (1 - b); bit(c, 'cheese', x => { x.save(); x.translate(0.8, 1.8); x.globalAlpha = 0.25; for (const p of [[-13, -5, 0, -9], [-6, 6, 10, 9], [2, -2, 14, 3], [-14, 5, -5, -1]]) line(x, '#5a2a10', 4, ...p); x.restore(); x.globalAlpha = 1; piece.cheese(x, 0); }); }
  c.globalAlpha = a;
}

/* ---------- Pizza ---------- */
export const DOUGHS = ['round', 'star', 'heart', 'flower', 'square'];
// Outline radius at an angle, so every shape is safe to scale and to test points against.
export function reach(shape, a) {
  if (shape === 'star') return 0.84 + 0.16 * Math.cos(5 * (a + Math.PI / 2));
  if (shape === 'flower') return 0.89 + 0.11 * Math.cos(6 * a);
  if (shape === 'heart') { const s = Math.sin(a), k = Math.abs(Math.cos(a)); return 0.8 + 0.2 * k + (s > 0 ? 0.2 * s ** 8 : -0.32 * (-s) ** 9); }
  if (shape === 'square') return 0.82 / (Math.abs(Math.cos(a)) ** 5 + Math.abs(Math.sin(a)) ** 5) ** 0.2;
  return 0.97;
}
const rings = {}; // outlines worked out once
export const doughPath = (shape, r) => c => {
  const p = rings[shape] ??= Array.from({ length: 121 }, (_, i) => { const t = i / 120 * TAU, k = reach(shape, t); return [Math.cos(t) * k, Math.sin(t) * k]; });
  c.moveTo(p[0][0] * r, p[0][1] * r); for (let i = 1; i < 121; i++) c.lineTo(p[i][0] * r, p[i][1] * r); c.closePath();
};
export const INNER = 0.85;
// Pizza of radius 100.
export function drawPizza(c, p, { top = true } = {}) {
  const b = p.baked;
  paper(c, mix('#f4dcae', '#d9964a', b), doughPath(p.shape, 100), { shadow: 5 });
  paper(c, mix('#faeac9', '#eebf77', b), doughPath(p.shape, 100 * INNER), { shadow: 0, edge: 0.2 });
  if (b > 0.05) for (let i = 0; i < 22; i++) { // the crust blisters and browns unevenly
    const a = i * 2.399, q = reach(p.shape, a) * (90 + (i % 3) * 3); c.fillStyle = `rgba(120,58,24,${(0.1 + (i % 4) * 0.09) * b})`; c.beginPath(); c.ellipse(Math.cos(a) * q, Math.sin(a) * q, 4 + (i % 5) * 1.6, 2.6 + (i % 3), a + 1.57, 0, TAU); c.fill(); }
  c.save(); c.beginPath(); doughPath(p.shape, 100 * INNER)(c); c.clip(); c.strokeStyle = `rgba(150,90,40,${0.2 + b * 0.14})`; c.lineWidth = 9; c.beginPath(); doughPath(p.shape, 100 * INNER)(c); c.translate(-1.5, -2.5); c.stroke(); c.restore(); // the crust stands up around the middle
  for (const [a0, a1] of [[3.5, 4.2], [4.32, 4.5]]) { c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath(); for (let a = a0; a <= a1; a += 0.05) { const q = 93.5 * reach(p.shape, a); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.stroke(); }
  if (p.rim) c.drawImage(p.rim, -100, -97.6, 200, 200); // a dark copy just below makes the sauce look thick
  if (p.sauce) c.drawImage(p.sauce, -100, -100, 200, 200);
  if (!top) return;
  const list = b > 0 ? [...p.bits].sort((x, y) => (y.id === 'cheese') - (x.id === 'cheese')) : p.bits;
  for (const t of list) {
    c.save(); c.translate(t.x, t.y - (t.fall || 0)); c.rotate(t.rot); c.scale(t.s, t.s); drawPiece(c, t.id, b); c.restore();
  }
}

/* ---------- Visitors ---------- */
// fy: face height, ex: half the gap between the eyes, top: where a hat would sit, voice: pitch.
export const VISITORS = [
  { id: 'bramble', name: 'Bramble', skin: '#f2d3a4', iris: '#4f9a5b', likes: ['blueberry', 'spinach'], fy: 8, ex: 19, top: -66, voice: 330, sky: '#b1e9cc', hills: ['#79d299', '#51b87e', '#2c9566'], table: '#ffb954' },
  { id: 'grumbold', name: 'Grumbold', skin: '#b0a5b6', iris: '#7a5aa8', likes: ['mushroom', 'onion'], fy: -34, ex: 18, top: -88, voice: 130, sky: '#ffd097', hills: ['#f29b56', '#d07049', '#964c4a'], table: '#9ec7af' },
  { id: 'drizzle', name: 'Drizzle', skin: '#e9f1f7', iris: '#3a86c8', likes: ['fish', 'corn'], fy: 0, ex: 21, top: -62, voice: 440, sky: '#93d7fb', hills: ['#cbeffc', '#a9e0fb', '#7bc8ef'], table: '#ff9975' },
  { id: 'lint', name: 'Lint', skin: '#ef8354', iris: '#2f8f8c', likes: ['chilli', 'olive'], fy: -48, ex: 15, top: -98, voice: 520, sky: '#ffb2ad', hills: ['#f8818b', '#dc567d', '#983c78'], table: '#7dcdd2' },
  { id: 'blink', name: 'Blink', skin: '#f7efe2', iris: '#c9743a', likes: ['egg', 'broccoli'], fy: 6, ex: 14, top: -98, voice: 220, sky: '#3b3b89', hills: ['#4b5eae', '#2b4e98', '#1b3674'], table: '#ff7f49' },
  { id: 'tatters', name: 'Tatters', skin: '#f0a13c', iris: '#a2487f', likes: ['tomato', 'pepper'], fy: -30, ex: 17, top: -96, voice: 390, sky: '#ffe395', hills: ['#d8e162', '#95bf4f', '#549248'], table: '#d084b9' }
];
const bodies = {
  bramble(c, k, t) { // a hedge that is also a hedgehog
    paper(c, k('#7d5a3c'), ell(-32, 84, 17, 9)); paper(c, k('#7d5a3c'), ell(32, 84, 17, 9));
    for (let i = 0; i < 17; i++) { const a = Math.PI * (0.95 + i / 16 * 1.1); paper(c, k(i % 2 ? '#3f8a55' : '#57a264'), leaf(Math.cos(a) * 58, 22 + Math.sin(a) * 58, 38 + Math.sin(t * 3 + i) * 2, 11, a), { shadow: 2 }); }
    paper(c, k('#4a9559'), lumpy(0, 26, 72, 58, 13, 0.035));
    paper(c, k('#f2d3a4'), ell(0, 28, 48, 38));
    for (const [x, y] of [[-58, 2], [56, -8], [-30, -34], [34, -38], [62, 40], [-64, 44]]) paper(c, k('#c93b5b'), circ(x, y, 6.5), { shadow: 1.5 });
  },
  grumbold(c, k) { // a stack of boulders
    paper(c, k('#7f7488'), lumpy(0, 58, 74, 34, 5, 0.04, 1)); paper(c, k('#978ba0'), lumpy(0, 14, 56, 28, 4, 0.04));
    paper(c, k('#b0a5b6'), lumpy(0, -36, 58, 42, 3, 0.04, 2));
    paper(c, k('#7da356'), c => { c.moveTo(-44, -62); c.quadraticCurveTo(-30, -96, 4, -90); c.quadraticCurveTo(38, -94, 46, -58); for (let i = 0; i < 6; i++) c.quadraticCurveTo(38 - i * 15, -46 - (i % 2) * 6, 31 - i * 15, -64); c.closePath(); });
    paper(c, k('#c7bdcc'), ell(-34, 62, 13, 6, -0.3), { shadow: 0, edge: 0 }); paper(c, k('#7da356'), ell(36, 34, 15, 6, 0.2), { shadow: 1 });
  },
  drizzle(c, k, t) { // a small rain cloud
    for (let i = 0; i < 5; i++) { const y = 56 + ((t * 26 + i * 17) % 36); paper(c, k('#5aa9d6'), c => { const x = -48 + i * 24; c.moveTo(x, y - 9); c.quadraticCurveTo(x + 8, y + 5, x, y + 7); c.quadraticCurveTo(x - 8, y + 5, x, y - 9); }, { shadow: 0 }); }
    paper(c, k('#e9f1f7'), c => { circ(-50, 18, 32)(c); circ(50, 18, 32)(c); circ(-22, -16, 40)(c); circ(26, -22, 38)(c); box(-52, 0, 104, 50, 22)(c); }, { edge: 0, shadow: 4 });
    paper(c, k('#cfe0ec'), ell(0, 41, 50, 7), { shadow: 0, edge: 0 });
  },
  lint(c, k, t) { // the odd sock from every wash
    paper(c, k('#ef8354'), c => { c.moveTo(-38, -84); c.lineTo(38, -84); c.lineTo(38, 30); c.quadraticCurveTo(40, 48, 62, 52); c.bezierCurveTo(96, 58, 90, 92, 58, 92); c.lineTo(-8, 92); c.quadraticCurveTo(-38, 90, -38, 56); c.closePath(); });
    for (const y of [4, 28]) paper(c, k('#f9d976'), box(-38, y, 76, 12, 2), { shadow: 0, edge: 0 });
    paper(c, k('#4fa3a5'), box(-43, -98, 86, 22, 8)); for (let x = -32; x < 40; x += 11) line(c, k('#7cc4c3'), 3, x, -92, x, -82);
    paper(c, k('#4fa3a5'), c => { c.moveTo(60, 53); c.bezierCurveTo(96, 58, 90, 92, 58, 92); c.quadraticCurveTo(46, 72, 60, 53); }, { shadow: 0 });
    for (const s of [-1, 1]) line(c, k('#ef8354'), 9, s * 38, -14, s * 56, -4 + Math.sin(t * 4 + s) * 8);
  },
  blink(c, k, t) { // a walking lighthouse
    c.save(); c.globalAlpha *= 0.35; c.fillStyle = '#ffe58a'; const w = Math.sin(t * 1.2) * 0.5;
    for (const a of [w, w + Math.PI]) { c.beginPath(); c.moveTo(0, -70); c.lineTo(Math.cos(a - 0.16) * 150, -70 + Math.sin(a - 0.16) * 150); c.lineTo(Math.cos(a + 0.16) * 150, -70 + Math.sin(a + 0.16) * 150); c.fill(); } c.restore();
    for (const s of [-1, 1]) paper(c, k('#33507d'), ell(s * 24, 90, 19, 8));
    paper(c, k('#f7efe2'), poly(-32, -52, 32, -52, 46, 86, -46, 86));
    paper(c, k('#3fa39a'), poly(-34, -36, 34, -36, 36, -16, -36, -16), { shadow: 0 }); paper(c, k('#3fa39a'), poly(-42, 42, 42, 42, 45, 66, -45, 66), { shadow: 0 });
    paper(c, k('#ffe58a'), box(-19, -80, 38, 26, 4)); paper(c, k('#33507d'), box(-40, -58, 80, 10, 5)); paper(c, k('#e4695a'), poly(-28, -78, 0, -102, 28, -78));
  },
  tatters(c, k, t) { // a patched-up kite
    c.strokeStyle = k('#8b5a7c'); c.lineWidth = 4; c.beginPath(); c.moveTo(0, 48); for (let y = 48; y < 100; y += 4) c.lineTo(Math.sin(y / 11 + t * 3) * 12, y); c.stroke();
    for (const y of [66, 88]) { const x = Math.sin(y / 11 + t * 3) * 12; paper(c, k('#e4695a'), poly(x, y, x - 14, y - 8, x - 14, y + 8), { shadow: 1 }); paper(c, k('#4fa3a5'), poly(x, y, x + 14, y - 8, x + 14, y + 8), { shadow: 1 }); }
    paper(c, k('#f0a13c'), poly(0, -98, 70, -28, 0, 52, -70, -28));
    paper(c, k('#e97f4a'), poly(0, -98, 70, -28, 42, -28), { shadow: 0 }); paper(c, k('#e97f4a'), poly(0, 52, -70, -28, -42, -28), { shadow: 0 });
    paper(c, k('#7fb7a5'), c => { c.save(); c.translate(40, 0); c.rotate(-0.7); c.rect(-11, -10, 20, 20); c.restore(); }, { shadow: 1 });
    for (const y of [-6, 2, 10]) line(c, '#fff3d8', 2, 24, y - 4, 30, y - 2);
  }
};
// How open an eye is: quick blinks, now and then two together.
const lids = (t, seed) => { const p = (t + seed) % 4.1, q = Math.floor((t + seed) / 4.1) % 3 === 0 ? (p > 0.24 ? p - 0.24 : p) : p; return q < 0.16 ? Math.abs(1 - q / 0.08) : 1; };
// One round eye at (x, y): iris, pupil, two catchlights and a lid in the colour of the skin.
function eye(c, x, y, a, b, { look, down, open, iris, skin, wide = 1 }) {
  paper(c, '#ffffff', ell(x, y, a, b), { shadow: 1.5, edge: 0 });
  c.save(); c.beginPath(); ell(x, y, a, b)(c); c.clip();
  const px = x + look * a * 0.36, py = y + 1 + down * b * 0.32, q = a * 0.68 * wide;
  c.fillStyle = iris; c.beginPath(); c.arc(px, py, q, 0, TAU); c.fill(); c.fillStyle = '#2a1a33'; c.beginPath(); c.arc(px, py, q * 0.68, 0, TAU); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(px + q * 0.34, py - q * 0.4, q * 0.34, 0, TAU); c.moveTo(px - q * 0.3, py + q * 0.42); c.arc(px - q * 0.36, py + q * 0.42, q * 0.15, 0, TAU); c.fill();
  if (open < 1) { c.fillStyle = skin; c.fillRect(x - a - 1, y - b - 1, a * 2 + 2, (b * 2 + 2) * (1 - open)); c.fillStyle = 'rgba(70,35,60,.55)'; c.fillRect(x - a, y - b + (b * 2) * (1 - open) - 1, a * 2, 2); }
  c.restore(); c.strokeStyle = 'rgba(60,28,80,.3)'; c.lineWidth = 1.3; c.beginPath(); ell(x, y, a, b)(c); c.stroke();
}
// A big open grin with teeth and a tongue, w wide on each side.
function grin(c, x, y, w, h) {
  const m = c => { c.moveTo(x - w, y); c.quadraticCurveTo(x, y + h * 0.16, x + w, y); c.bezierCurveTo(x + w * 0.9, y + h * 1.2, x - w * 0.9, y + h * 1.2, x - w, y); c.closePath(); };
  c.fillStyle = '#5b2140'; c.beginPath(); m(c); c.fill(); c.save(); c.beginPath(); m(c); c.clip(); c.fillStyle = '#ee7480'; c.beginPath(); c.ellipse(x, y + h * 0.95, w * 0.62, h * 0.42, 0, 0, TAU); c.fill(); c.fillStyle = '#fffaf0'; c.beginPath(); c.roundRect(x - w * 0.62, y - 3, w * 1.24, h * 0.34 + 3, 3); c.fill(); c.restore();
  c.strokeStyle = '#4a1a35'; c.lineWidth = 2.6; c.lineJoin = 'round'; c.beginPath(); m(c); c.stroke();
}
// f: { t, mouth 0..1, look -1..1, down, eyes scale, tint, tintK, happy, brow -1..1, chew 0..1 }
export function drawVisitor(c, v, f = {}) {
  const t = f.t || 0, k = f.tint ? h => mix(h, f.tint, f.tintK) : h => h;
  bodies[v.id](c, k, t);
  const es = (f.eyes || 1) * 1.1, m = f.mouth || 0, brow = f.brow ?? (f.happy ? 0.7 : Math.min(1, m * 1.2)), skin = k(v.skin), chew = f.chew || 0;
  c.save(); c.translate(0, v.fy);
  for (const s of [-1, 1]) {
    c.globalAlpha *= 0.85; paper(c, k('#f2857c'), ell(s * (v.ex + 15), 11 - chew, 8 + (f.happy ? 1.5 : 0), 5 + (f.happy ? 1 : 0)), { shadow: 0, edge: 0 }); c.globalAlpha /= 0.85;
    if (chew) paper(c, skin, circ(s * 17, 15, 6 + chew * 5 * (s > 0 ? 1 : 0.6)), { shadow: 1, edge: 0.2 });
    if (f.happy) { c.strokeStyle = '#33233c'; c.lineWidth = 4.4; c.lineCap = 'round'; c.beginPath(); c.arc(s * v.ex, -2, 9, Math.PI * 1.06, Math.PI * 1.94); c.stroke(); }
    else eye(c, s * v.ex, -6, 11 * es, 12.5 * es, { look: f.look || 0, down: f.down || 0, open: lids(t, v.voice), iris: v.iris, skin, wide: 1 + m * 0.12 });
    const by = -23 - 8 * brow - (es - 1.1) * 14; c.strokeStyle = mix(v.skin, '#3a1733', 0.62); c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(s * (v.ex - 7), by + 1 - brow * 2.5); c.quadraticCurveTo(s * v.ex, by - 4, s * (v.ex + 8), by + 2 + brow * 1.5); c.stroke();
  }
  if (m > 0.05) { paper(c, '#5b2140', ell(0, 15 + m * 5, 9 + m * 7, 2 + m * 13), { shadow: 0, edge: 0 }); if (m > 0.4) { c.save(); c.beginPath(); ell(0, 15 + m * 5, 9 + m * 7, 2 + m * 13)(c); c.clip(); c.fillStyle = '#fffaf0'; c.fillRect(-9, 8 - m * 8, 18, 6 + m * 2); c.fillStyle = '#ee7480'; c.beginPath(); c.ellipse(0, 22 + m * 12, 7 + m * 4, m * 8, 0, 0, TAU); c.fill(); c.restore(); } }
  else if (f.happy && !chew) grin(c, 0, 8, 14, 15);
  else { c.strokeStyle = '#33233c'; c.lineWidth = 3.8; c.lineCap = 'round'; c.beginPath(); c.arc(0, 6, 11, 0.4, Math.PI - 0.4); c.stroke(); }
  c.restore();
}

/* ---------- Dumpling, the snail with a brick oven for a shell ---------- */
// About 300 wide and 240 tall, feet at y = 0. The oven mouth is at OVEN.
export const OVEN = { x: -34, y: -58, r: 44 };
export function drawSnail(c, { t = 0, fire = 0, gifts = {}, mouth = 0, happy = false, walk = 0, lag = 0, look = 0.6, down = 0.2, shell = 0, puff = 1, paint = '', lights = false } = {}) {
  const s = Math.sin(t * 5) * walk * 4, body = '#b79ad9', dark = '#9a7cc0';
  // Smoke
  for (let i = 0; i < 3; i++) { const u = (t * 0.35 + i / 3) % 1; c.globalAlpha = (1 - u) * 0.7 * Math.min(1, u * 6); c.fillStyle = '#fff6ea'; c.beginPath(); c.arc(-74 + Math.sin(u * 5 + i) * 8, -196 - u * 60 * puff, (7 + u * 13) * puff, 0, TAU); c.fill(); } c.globalAlpha = 1;
  paper(c, dark, c => { c.moveTo(-158 - s, 0); c.quadraticCurveTo(-110, -34, -60, -30); c.lineTo(80, -30); c.lineTo(110, 0); c.closePath(); });
  paper(c, body, c => { c.moveTo(-150 - s, 0); c.quadraticCurveTo(-90, -26, 40, -26); c.bezierCurveTo(74, -30, 66, -96, 98, -106); c.bezierCurveTo(140, -112, 152, -64, 134, -38); c.quadraticCurveTo(122, -8, 104 + s, 0); c.closePath(); });
  // Feelers and face
  const w = Math.sin(t * 2.2) * 4 + lag; // lag: the feelers trail behind when the snail moves
  for (const [x, tx] of [[104, 96], [126, 140]]) { c.strokeStyle = body; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, -98); c.quadraticCurveTo(x + (tx - x) * 0.4, -124, tx + w, -142); c.stroke(); if (happy) { paper(c, '#fff', circ(tx + w, -148, 13), { shadow: 2, edge: 0 }); c.strokeStyle = '#33233c'; c.lineWidth = 3.6; c.beginPath(); c.arc(tx + w, -145, 7, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); } else eye(c, tx + w, -148, 13, 13, { look, down, open: lids(t, 1.3), iris: '#3f8f86', skin: '#a98ace' }); }
  paper(c, '#f2857c', ell(104, -64, 9, 6), { shadow: 0, edge: 0 }); gloss(c, 112, -96, 12, 4, -0.2, 0.35);
  if (mouth > 0.05) paper(c, '#5b2140', ell(126, -66, 8, 3 + mouth * 10), { shadow: 0, edge: 0 }); else if (happy) grin(c, 124, -72, 11, 14); else { c.strokeStyle = '#33233c'; c.lineWidth = 3.6; c.lineCap = 'round'; c.beginPath(); c.arc(124, -76, 11, 0.35, 2.5); c.stroke(); }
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
    for (const [x0, y0, x1, y1, sag] of [[-136, -84, -38, -166, 16], [-38, -166, 62, -96, 16]]) { const at = u => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * sag];
      c.strokeStyle = '#3f6b4c'; c.lineWidth = 3; c.beginPath(); for (let u = 0; u <= 1.001; u += 0.1) c.lineTo(...at(u)); c.stroke();
      for (let i = 0; i < 5; i++) { const [x, y] = at((i + 0.5) / 5), on = 0.5 + 0.5 * Math.sin(t * 3 + i * 2.1 + x0), col = ['#ff6b5e', '#ffd84f', '#5fd08a', '#5fb8ff', '#ff9ad0'][i]; c.fillStyle = col; c.globalAlpha = 0.32 * on; c.beginPath(); c.arc(x, y + 7, 15, 0, TAU); c.fill(); c.globalAlpha = 1; paper(c, mix(col, '#ffffff', on * 0.4), ell(x, y + 7, 5.5, 7.5), { shadow: 1.5 }); } }
  }
  if (gifts.blink) line(c, '#7d5a3c', 4, -114, -193, -86, -189);
  for (const [id, x, y, k] of [['drizzle', 4, -184, 0.85], ['blink', -114, -168, 0.7], ['tatters', -38, -192, 0.8]]) if (gifts[id]) gift(c, id, x, y, k, t);
  c.restore();
  // Presents worn on the body
  if (gifts.lint) { paper(c, '#4fa3a5', c => { c.moveTo(80, -50); c.quadraticCurveTo(110, -30, 140, -46); c.lineTo(138, -30); c.quadraticCurveTo(108, -14, 76, -34); c.closePath(); }); paper(c, '#4fa3a5', poly(88, -38, 104, -32, 98, -2, 82, -6)); line(c, '#f9d976', 4, 86, -18, 101, -14); }
  if (gifts.bramble) gift(c, 'bramble', 92 + w, -171, 0.7, t);
  if (gifts.grumbold) gift(c, 'grumbold', -132 - s, -24, 0.55, t);
}
// Shell paints, one from each visitor: four brick colours, the chimney, and a little picture on some of the bricks.
export const PAINTS = {
  '': { bricks: ['#dc7653', '#c4573f', '#d96a4b', '#e28a62'], gap: '#a8462f', top: '#a5483f' },
  bramble: { bricks: ['#7cc46e', '#5daa5c', '#8fd07a', '#6bb865'], gap: '#3d8048', top: '#4a9559', dot(c) { for (let i = 0; i < 5; i++) { c.fillStyle = '#fff8ea'; c.beginPath(); c.arc(Math.cos(i * 1.257) * 4, Math.sin(i * 1.257) * 4, 3, 0, TAU); c.fill(); } c.fillStyle = '#f2b52c'; c.beginPath(); c.arc(0, 0, 2.6, 0, TAU); c.fill(); } },
  grumbold: { bricks: ['#b8a8dc', '#9a89c6', '#c6b8e6', '#a897d0'], gap: '#6f5f9c', top: '#8574b4', dot(c) { paper(c, '#8fe0d8', poly(0, -7, 6, 0, 0, 7, -6, 0), { shadow: 1 }); } },
  drizzle: { bricks: ['#7cc8f0', '#5aaee4', '#94d6f6', '#6abcea'], gap: '#3480bc', top: '#4a96d0', dot(c) { paper(c, '#ffffff', c => { circ(-5, 1, 4)(c); circ(1, -1, 5)(c); circ(6, 1, 4)(c); }, { shadow: 1, edge: 0 }); } },
  lint: { bricks: ['#ffb84a', '#ff9d3c', '#ffc866', '#ffa94a'], gap: '#d0702a', top: '#4fa3a5', row: ['#4fb8b8', '#62c6c4', '#45aaac', '#58c0be'] },
  blink: { bricks: ['#4a5ca8', '#3c4c94', '#566ab8', '#4252a0'], gap: '#28346e', top: '#33507d', dot(c) { c.fillStyle = '#ffe58a'; c.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? 3 : 7; c.lineTo(Math.sin(i * 0.628) * q, -Math.cos(i * 0.628) * q); } c.fill(); } },
  tatters: { bricks: ['#f28db2', '#f9c94e', '#6cc5b0', '#b58ae0'], gap: '#8a5a94', top: '#e4695a' }
};
// A pot of shell paint.
export function paintPot(c, id) {
  const p = PAINTS[id]; paper(c, '#e8eef4', c => { c.moveTo(-26, -14); c.lineTo(26, -14); c.lineTo(23, 30); c.quadraticCurveTo(0, 37, -23, 30); c.closePath(); }, { shadow: 4 }); paper(c, p.bricks[0], box(-24.5, -2, 49, 20, 3), { shadow: 0, edge: 0 });
  paper(c, '#cfd9e4', ell(0, -14, 27, 8), { shadow: 0 }); paper(c, p.bricks[0], ell(0, -14, 23, 6), { shadow: 0, edge: 0 }); paper(c, p.bricks[0], c => { c.moveTo(6, -12); c.lineTo(20, -12); c.lineTo(19, 6); c.quadraticCurveTo(14, 13, 10, 5); c.quadraticCurveTo(8, -2, 6, -12); }, { shadow: 1 });
  c.save(); c.translate(0, 9); p.dot?.(c); c.restore();
}
function shellArt(c, id) { // the parts of the shell that never change, with the roundness painted in
  const p = PAINTS[id] || PAINTS['']; paper(c, p.top, box(-88, -196, 28, 52, 4)); paper(c, '#e8b07a', box(-93, -202, 38, 13, 5));
  const dome = c => { c.arc(-34, -76, 92, Math.PI * 0.86, Math.PI * 2.14); c.closePath(); };
  paper(c, '#d9a066', box(-126, -44, 184, 24, 9), { shadow: 3 }); for (let i = 1; i < 6; i++) line(c, 'rgba(120,65,30,.3)', 2, -126 + i * 31, -40, -126 + i * 31, -24);
  paper(c, p.gap, dome, { shadow: 5 });
  c.save(); c.beginPath(); dome(c); c.clip(); c.fillStyle = p.gap; c.fillRect(-140, -180, 220, 190);
  for (let r = 0; r < 7; r++) for (let i = -1; i < 7; i++) { const x = -136 + i * 34 + (r % 2) * 17, y = -166 + r * 22; paper(c, (p.row && r % 2 ? p.row : p.bricks)[(r * 3 + i * 5 + 20) % 4], box(x, y, 31, 19, 5), { shadow: 1.5, edge: 0.3 }); if (p.dot && (r * 2 + i + 9) % 3 === 0) { c.save(); c.translate(x + 15.5, y + 9.5); p.dot(c); c.restore(); } }
  let q = c.createRadialGradient(-66, -122, 10, -34, -76, 104); q.addColorStop(0, 'rgba(255,236,190,.42)'); q.addColorStop(0.45, 'rgba(255,200,150,0)'); q.addColorStop(0.75, 'rgba(90,25,70,.12)'); q.addColorStop(1, 'rgba(70,15,70,.5)'); c.fillStyle = q; c.fillRect(-140, -180, 220, 190); c.restore();
  gloss(c, -78, -134, 20, 8, -0.75, 0.13);
  paper(c, '#f0c48f', circ(OVEN.x, OVEN.y, OVEN.r + 13), { shadow: 5 }); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; line(c, 'rgba(130,70,40,.35)', 2, OVEN.x + Math.cos(a) * (OVEN.r + 1), OVEN.y + Math.sin(a) * (OVEN.r + 1), OVEN.x + Math.cos(a) * (OVEN.r + 12), OVEN.y + Math.sin(a) * (OVEN.r + 12)); }
  c.fillStyle = '#3b2233'; c.beginPath(); circ(OVEN.x, OVEN.y, OVEN.r)(c); c.fill(); q = c.createRadialGradient(OVEN.x, OVEN.y + 8, 14, OVEN.x, OVEN.y, OVEN.r); q.addColorStop(0, 'rgba(110,50,50,.7)'); q.addColorStop(1, 'rgba(25,8,28,.75)'); c.fillStyle = q; c.fill();
}
const giftArt = {
  bramble(c) { for (let i = 0; i < 6; i++) paper(c, '#fff3d8', ell(Math.cos(i * 1.047) * 15, Math.sin(i * 1.047) * 15, 12, 9, i * 1.047), { shadow: 2 }); paper(c, '#f2b52c', circ(0, 0, 10)); },
  grumbold(c) { paper(c, '#f2b52c', c => { c.moveTo(-9, -22); c.quadraticCurveTo(0, -32, 9, -22); c.quadraticCurveTo(14, 8, 28, 16); c.lineTo(-28, 16); c.quadraticCurveTo(-14, 8, -9, -22); }); paper(c, '#b9792a', circ(0, 21, 7)); },
  drizzle(c) { line(c, '#7d5a3c', 5, 0, -26, 0, 24); paper(c, '#4d8fc4', c => { c.moveTo(-40, -2); c.bezierCurveTo(-34, -46, 34, -46, 40, -2); for (let i = 0; i < 4; i++) c.quadraticCurveTo(30 - i * 20, -14, 20 - i * 20, -2); c.closePath(); }); paper(c, '#f9d976', c => { c.moveTo(-20, -2); c.quadraticCurveTo(-14, -32, 0, -35); c.quadraticCurveTo(14, -32, 20, -2); c.quadraticCurveTo(10, -14, 0, -2); c.quadraticCurveTo(-10, -14, -20, -2); }, { shadow: 0 }); },
  lint(c) { paper(c, '#4fa3a5', box(-34, -20, 68, 24, 11)); paper(c, '#4fa3a5', poly(8, 0, 28, 0, 32, 36, 12, 36)); for (const x of [-20, -6]) line(c, '#f9d976', 5, x, -18, x, 1); },
  blink(c, t) { paper(c, '#33507d', box(-10, -34, 20, 10, 4)); paper(c, '#ffe58a', box(-17, -24, 34, 38, 8)); paper(c, '#33507d', box(-20, 12, 40, 10, 4)); paper(c, '#f59a34', leaf(0, 10, 26 + Math.sin(t * 8) * 3, 9, -Math.PI / 2), { shadow: 0, edge: 0 }); },
  tatters(c, t) { line(c, '#7d5a3c', 5, 0, 0, 0, 36); c.save(); c.rotate(t * 1.8); for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); paper(c, ['#e4695a', '#f9d976', '#4fa3a5', '#c795b8'][i], poly(0, 0, 30, -4, 20, -24), { shadow: 1 }); } c.restore(); paper(c, '#fff3d8', circ(0, 0, 5)); }
};
export function gift(c, id, x, y, s, t = 0) { c.save(); c.translate(x, y); c.scale(s, s); giftArt[id](c, t); c.restore(); }

/* ---------- Places ---------- */
const ground = (v, i, H) => { const amp = 26 - i * 5, base = H * (0.52 + i * 0.13); return x => base - Math.sin(x / (95 + i * 20) + i * 2.1 + v.voice) * amp; };
const land = v => v.land || v.id, dark = v => v.night ?? v.id === 'blink';
export function drawSky(c, v, W, H) {
  const night = dark(v), q = c.createLinearGradient(0, 0, 0, H * 0.72); q.addColorStop(0, mix(v.sky, night ? '#15153f' : parseInt(v.sky.slice(1, 3), 16) > parseInt(v.sky.slice(5), 16) + 20 ? '#f28f5c' : '#4a86e0', night ? 0.5 : 0.36)); q.addColorStop(0.55, v.sky); q.addColorStop(1, mix(v.sky, night ? '#8a78b8' : '#fff4da', 0.6)); c.fillStyle = q; c.fillRect(0, 0, W, H);
  const x = W * 0.8, y = H * 0.2, R = Math.max(W, H) * 0.5, g = c.createRadialGradient(x, y, 20, x, y, R), glow = night ? '200,205,255' : '255,246,205'; g.addColorStop(0, `rgba(${glow},.75)`); g.addColorStop(0.18, `rgba(${glow},.34)`); g.addColorStop(1, `rgba(${glow},0)`); c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (night) for (let i = 0; i < 46; i++) { c.fillStyle = `rgba(255,246,214,${0.35 + (i % 4) * 0.2})`; c.beginPath(); c.arc((i * 137.5) % W, (i * 71.3) % (H * 0.5), 0.8 + i % 3 * 0.7, 0, TAU); c.fill(); }
  paper(c, night ? '#f7efd0' : mix(v.sky, '#fff3b0', 0.85), circ(x, y, 34), { shadow: 0, edge: 0.6 });
  if (night) for (const [a, b, r] of [[-10, -8, 7], [9, 6, 5], [-4, 14, 4]]) { c.fillStyle = 'rgba(190,170,130,.35)'; c.beginPath(); c.arc(x + a, y + b, r, 0, TAU); c.fill(); }
}
const far = (v, i) => mix(v.hills[i], v.sky, [0.3, 0.1, 0][i]); // distance fades things towards the sky
function drawClouds(c, v, W, H, t) {
  if (dark(v)) return;
  for (const [x, y, s, sp] of [[0.18, 0.2, 1, 5], [0.52, 0.12, 0.7, 3], [0.95, 0.27, 0.55, 4]]) { const X = ((W * x + t * sp + 90) % (W + 180)) - 90; paper(c, mix(v.sky, '#ffffff', 0.65), c => { circ(X, H * y, 17 * s)(c); circ(X + 21 * s, H * y - 8 * s, 21 * s)(c); circ(X + 44 * s, H * y, 16 * s)(c); c.roundRect(X - 12 * s, H * y, 68 * s, 16 * s, 8 * s); }, { edge: 0 }); }
}
function drawHill(c, v, i, W, H) { // drawn a little wider than the screen so it can drift
  const y = ground(v, i, H), M = 24;
  paper(c, far(v, i), c => { c.moveTo(-M, H + 10); for (let x = -M; x <= W + M; x += 8) c.lineTo(x, y(x)); c.lineTo(W + M, H + 10); c.closePath(); }, { shadow: -5 });
  if (land(v) !== 'drizzle') for (let n = 0; n < W / 7; n++) { const x = (n * 0.618034 + i * 0.3) % 1 * (W + 40) - 20, g = y(x) + 12 + (n * 0.754878) % 1 * H * 0.17, k = 3 + n % 4; c.strokeStyle = n % 2 ? 'rgba(255,255,255,.13)' : 'rgba(50,20,70,.09)'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); if (land(v) === 'blink') { c.moveTo(x - k * 1.6, g); c.quadraticCurveTo(x - k * 0.8, g - 4, x, g); c.quadraticCurveTo(x + k * 0.8, g - 4, x + k * 1.6, g); } else { c.moveTo(x - k, g - k); c.quadraticCurveTo(x - 1, g - 1, x, g + 2); c.quadraticCurveTo(x + 1, g - 1, x + k, g - k); } c.stroke(); } // tufts and tiny stones
  if (i < 2) for (let n = 0; n < W / 90; n++) { const x = 30 + n * 90 + i * 45, g = y(x) + 4, d = v.hills[i + 1];
    if (v.snow) for (const k of [0, 1, 2]) { const w = 27 - k * 6, b = g + 4 - k * 17; if (!k) paper(c, '#8a6a5a', box(x - 4, g, 8, 14, 2), { shadow: 0 }); paper(c, mix('#4f9a7c', far(v, i), i ? 0.15 : 0.4), poly(x - w, b, x, b - 30, x + w, b)); paper(c, mix('#ffffff', v.sky, dark(v) ? 0.35 : 0.05), poly(x - w * 0.5, b - 15, x, b - 30, x + w * 0.5, b - 15, x + w * 0.2, b - 11, x - w * 0.15, b - 16), { shadow: 0, edge: 0 }); }
    else if (land(v) === 'bramble') paper(c, d, lumpy(x, g - 6, 24, 18, 7, 0.08));
    if (land(v) === 'grumbold') paper(c, d, poly(x - 24, g + 8, x - 12, g - 30, x + 6, g - 38, x + 24, g + 8));
    if (land(v) === 'drizzle') paper(c, '#ffffff', c => { circ(x - 14, g, 14)(c); circ(x + 4, g - 6, 18)(c); circ(x + 22, g, 13)(c); }, { edge: 0, shadow: 0 });
    if (land(v) === 'lint') { line(c, d, 5, x, g + 8, x, g - 42); c.strokeStyle = d; c.lineWidth = 2; c.beginPath(); c.moveTo(x, g - 38); c.quadraticCurveTo(x + 45, g - 24, x + 90, y(x + 90) - 34); c.stroke(); }
    if (land(v) === 'tatters') line(c, '#8b6a45', 4, x, g + 10, x, g - 18);
  }
}
// The parts that never keep still: washing, sunflowers and boats, plus something small passing by.
function drawLife(c, v, i, W, H, t) {
  const y = ground(v, i, H);
  for (let n = 0; n < W / 90; n++) { const x = 30 + n * 90 + i * 45, g = y(x) + 4, w = Math.sin(t * 1.3 + n * 1.7 + i);
    if (land(v) === 'lint') { c.save(); c.translate(x + 39, g - 33); c.rotate(w * 0.1); paper(c, ['#f9d976', '#fff3d8', '#4fa3a5'][n % 3], c => { c.moveTo(-11, 0); c.lineTo(11, 0); c.lineTo(11 + w * 3, 26); c.lineTo(-11 + w * 3, 26); c.closePath(); }); c.restore(); }
    if (land(v) === 'tatters') { c.save(); c.translate(x, g - 18); c.rotate(w * 0.08); paper(c, '#f2b52c', lumpy(0, -6, 14, 14, 9, 0.18)); paper(c, '#7d5a3c', circ(0, -6, 6), { shadow: 0 }); c.restore(); }
    if (land(v) === 'blink') { c.save(); c.translate(x + Math.sin(t * 0.2 + n) * 10, g + w * 2.5); c.rotate(w * 0.05); paper(c, v.hills[i + 1], poly(-32, -10, 32, -10, 20, 8, -20, 8), { edge: 0.15 }); if (n % 2) paper(c, '#e58f6b', poly(0, -48, 22, -14, 0, -14)); c.restore(); }
  }
  if (v.snow) { c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); for (let n = 0; n < 26; n++) { const u = (n * 0.618 + i * 0.3 + t * (0.045 + n % 4 * 0.012)) % 1, x = ((n * 97.3 + i * 40) % (W + 40)) - 20 + Math.sin(t * 0.8 + n) * 16, r = 1.6 + n % 4 * 0.9; c.moveTo(x + r, u * H); c.arc(x, u * H, r, 0, TAU); } c.fill(); }
  else for (let n = 0; n < 7; n++) { // pollen in the sun, or fireflies after dark
    const x = (n * 173 + i * 90 + t * (6 + n % 3 * 3)) % (W + 40) - 20, g = H * (0.3 + ((n * 0.137 + i * 0.31) % 0.55)) + Math.sin(t * 0.9 + n * 2) * 16, a = 0.35 + 0.35 * Math.sin(t * 1.7 + n * 1.9); c.fillStyle = dark(v) ? `rgba(255,232,120,${a})` : `rgba(255,253,230,${a})`; c.beginPath(); c.arc(x, g, 1.6 + n % 3, 0, TAU); c.fill(); }
  if (i) return;
  const u = (t / 17 + 0.35) % 1, X = u * (W + 120) - 60; // one passer-by at a time
  c.save(); c.translate(X, H * 0.34 + Math.sin(t * 1.1) * 14);
  if (!v.snow && (land(v) === 'bramble' || land(v) === 'tatters')) { const f = 0.35 + 0.65 * Math.abs(Math.cos(t * 7)); for (const s of [-1, 1]) paper(c, land(v) === 'bramble' ? '#e4695a' : '#c795b8', ell(s * 7 * f, -3, 8 * f + 1, 10, s * 0.4), { shadow: 1 }); line(c, '#5a3a35', 3, 0, -8, 0, 6); }
  else if (land(v) === 'blink') { const k = (t / 9) % 1; if (k < 0.12) { c.translate(-X + W * (0.15 + k * 4), -H * 0.24 + k * 420); c.globalAlpha = 1 - k / 0.12; line(c, '#f7efd0', 3, 0, 0, -34, -15); } }
  else { const f = Math.sin(t * 6) * 9; c.strokeStyle = mix(v.hills[2], '#33233c', 0.3); c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-15, -f); c.quadraticCurveTo(-6, -7, 0, 0); c.quadraticCurveTo(6, -7, 15, -f); c.stroke(); }
  c.restore();
}
// Cached pictures of the still parts. `make(w, h, draw)` returns a picture w by h units.
export function placeLayers(v, W, H, make) {
  const hill = i => { const top = H * (0.52 + i * 0.13) - 90, end = i < 2 ? H * (0.52 + (i + 1) * 0.13) + 40 : H; return { x: -24, y: top, w: W + 48, h: end - top, img: make(W + 48, end - top, c => { c.translate(24, -top); drawHill(c, v, i, W, H); }) }; };
  const near = make(W, H, c => { // big leaves close to the eye, out of focus because the picture is tiny
    const col = v.snow ? '#4a7f78' : mix(v.hills[2], '#2a1746', 0.38); for (const [x, dir] of [[-6, 1], [W + 6, -1]]) for (let i = 0; i < 5; i++) { const a = dir > 0 ? -1.45 + i * 0.34 : Math.PI + 1.45 - i * 0.34, len = Math.min(W, H) * (0.34 - i * 0.03); c.fillStyle = i % 2 ? col : mix(col, v.hills[1], 0.25); c.beginPath(); leaf(x, H + 14, len, len * 0.24, a)(c); c.fill(); }
    const q = c.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.4, W / 2, H * 0.45, Math.hypot(W, H) * 0.62); q.addColorStop(0, 'rgba(60,20,80,0)'); q.addColorStop(1, 'rgba(60,20,80,.15)'); c.fillStyle = q; c.fillRect(0, 0, W, H); }, 0.14);
  return { near, sky: make(W, H, c => drawSky(c, v, W, H)), hills: [0, 1, 2].map(hill) };
}
export function drawLayers(c, L, v, W, H, t) { // far hills drift a little, near ones stay put under everybody's feet
  c.drawImage(L.sky, 0, 0, W, H);
  c.save(); c.translate(W * 0.8, H * 0.2); c.rotate(t * 0.03); c.fillStyle = dark(v) ? 'rgba(210,215,255,.04)' : 'rgba(255,250,220,.11)'; const R = Math.max(W, H) * 0.7; c.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, w = 0.09 + (i % 3) * 0.05; c.moveTo(0, 0); c.lineTo(Math.cos(a - w) * R, Math.sin(a - w) * R); c.lineTo(Math.cos(a + w) * R, Math.sin(a + w) * R); } c.fill(); c.restore();
  drawClouds(c, v, W, H, t);
  L.hills.forEach((h, i) => { c.save(); c.translate(Math.sin(t * 0.13 + i * 2) * [15, 8, 0][i], 0); c.drawImage(h.img, h.x, h.y, h.w, h.h); if (i < 2) drawLife(c, v, i, W, H, t); c.restore(); });
  c.drawImage(L.near, 0, 0, W, H);
}
export function drawPlace(c, v, W, H, t = 4) { drawSky(c, v, W, H); drawClouds(c, v, W, H, t); for (const i of [0, 1, 2]) { drawHill(c, v, i, W, H); if (i < 2) drawLife(c, v, i, W, H, t); } }
export function drawTable(c, v, W, H, edge = 0) { // with `edge`, the far side of the table shows that far down the screen
  c.fillStyle = v.table; c.fillRect(0, 0, W, H);
  c.fillStyle = mix(v.table, '#ffffff', 0.16);
  for (let x = 0; x < W; x += 64) c.fillRect(x, 0, 32, H);
  c.fillStyle = mix(v.table, '#ffffff', 0.12);
  for (let y = 0; y < H; y += 64) c.fillRect(0, y, W, 32);
  // Light through a window, soft at the edges, with the corners falling into shade.
  const k = document.createElement('canvas'), z = 0.12, m = Math.min(W, H); k.width = Math.ceil(W * z); k.height = Math.ceil(H * z); const x = k.getContext('2d'); x.scale(z, z); x.save(); x.translate(W * 0.1, H * 0.12); x.transform(1, 0.28, -0.42, 1, m * 0.3, 0); x.fillStyle = 'rgba(255,248,214,.42)'; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) x.fillRect(a * m * 0.44, b * m * 0.54, m * 0.39, m * 0.49); x.restore();
  const q = x.createRadialGradient(W * 0.45, H * 0.42, m * 0.35, W * 0.5, H * 0.5, Math.hypot(W, H) * 0.6); q.addColorStop(0, 'rgba(70,25,80,0)'); q.addColorStop(1, 'rgba(110,40,60,.17)'); x.fillStyle = q; x.fillRect(0, 0, W, H); c.drawImage(k, 0, 0, W, H);
  if (!edge) return;
  c.save(); c.beginPath(); c.rect(0, 0, W, edge); c.clip(); c.translate(0, edge - 330); drawPlace(c, v, W, 480); c.restore();
  c.fillStyle = 'rgba(45,20,55,.2)'; c.fillRect(0, edge, W, 13); c.fillStyle = mix(v.table, '#5a3a35', 0.35); c.fillRect(0, edge - 2, W, 9); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(0, edge - 2, W, 2);
}
export function drawHand(c) { // pointing helper hand, fingertip at 0,0
  paper(c, '#fff8ea', c => { c.roundRect(-7, -2, 14, 40, 7); c.roundRect(-9, 26, 40, 34, 13); c.roundRect(7, 18, 11, 20, 5.5); c.roundRect(18, 21, 11, 20, 5.5); });
  paper(c, '#4fa3a5', box(-7, 57, 36, 15, 4));
}
