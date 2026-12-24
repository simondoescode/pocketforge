// All artwork is drawn here in code, in a soft cut-out style: every shape is lit from the top left and casts a small shadow.
export const TAU = Math.PI * 2;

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
export const gloss = (c, x, y, a, b, rot = -0.5, k = 0.5) => { c.fillStyle = `rgba(255,255,255,${k})`; c.beginPath(); c.ellipse(x, y, a, b, rot, 0, TAU); c.fill(); };
// A picture w by h units, drawn once by `fn` with (0, 0) at (ox, oy), and kept.
const kept = {};
export function keep(key, w, h, ox, oy, z, fn) { if (kept[key]) return kept[key]; const k = document.createElement('canvas'); k.width = Math.ceil(w * z); k.height = Math.ceil(h * z); const x = k.getContext('2d'); x.scale(z, z); x.translate(ox, oy); fn(x); return kept[key] = k; }
const circ = (x, y, r) => c => { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); };
const ell = (x, y, a, b, rot = 0) => c => { c.moveTo(x + a * Math.cos(rot), y + a * Math.sin(rot)); c.ellipse(x, y, a, b, rot, 0, TAU); };
const box = (x, y, w, h, r) => c => c.roundRect(x, y, w, h, r);
const poly = (...p) => c => { for (let i = 0; i < p.length; i += 2) i ? c.lineTo(p[i], p[i + 1]) : c.moveTo(p[i], p[i + 1]); c.closePath(); };
// A lumpy closed outline with n bumps.
export const lumpy = (x, y, rx, ry, n, d, ph = 0) => c => {
  for (let i = 0; i <= 72; i++) {
    const a = i / 72 * TAU, k = 1 + d * Math.sin(a * n + ph);
    const px = x + Math.cos(a) * rx * k, py = y + Math.sin(a) * ry * k;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath();
};
export const line = (c, color, w, ...p) => {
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

// The oven mouth in the snail's shell.
export const OVEN = { x: -34, y: -58, r: 44 };
/* ---------- Shell paints and presents (the characters are in cast.js) ---------- */
// Shell paints, one from each visitor: four brick colours, the chimney, and a little picture on some of the bricks.
export const PAINTS = {
  '': { bricks: ['#dc7653', '#c4573f', '#d96a4b', '#e28a62'], gap: '#a8462f', top: '#a5483f' },
  bramble: { bricks: ['#7cc46e', '#5daa5c', '#8fd07a', '#6bb865'], gap: '#3d8048', top: '#4a9559', dot(c) { for (let i = 0; i < 5; i++) { c.fillStyle = '#fff8ea'; c.beginPath(); c.arc(Math.cos(i * 1.257) * 4, Math.sin(i * 1.257) * 4, 3, 0, TAU); c.fill(); } c.fillStyle = '#f2b52c'; c.beginPath(); c.arc(0, 0, 2.6, 0, TAU); c.fill(); } },
  grumbold: { bricks: ['#b8a8dc', '#9a89c6', '#c6b8e6', '#a897d0'], gap: '#6f5f9c', top: '#8574b4', dot(c) { paper(c, '#8fe0d8', poly(0, -7, 6, 0, 0, 7, -6, 0), { shadow: 1 }); } },
  drizzle: { bricks: ['#7cc8f0', '#5aaee4', '#94d6f6', '#6abcea'], gap: '#3480bc', top: '#4a96d0', dot(c) { paper(c, '#ffffff', c => { circ(-5, 1, 4)(c); circ(1, -1, 5)(c); circ(6, 1, 4)(c); }, { shadow: 1, edge: 0 }); } },
  lint: { bricks: ['#ffb84a', '#ff9d3c', '#ffc866', '#ffa94a'], gap: '#d0702a', top: '#4fa3a5', row: ['#4fb8b8', '#62c6c4', '#45aaac', '#58c0be'] },
  blink: { bricks: ['#4a5ca8', '#3c4c94', '#566ab8', '#4252a0'], gap: '#28346e', top: '#33507d', dot(c) { c.fillStyle = '#ffe58a'; c.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? 3 : 7; c.lineTo(Math.sin(i * 0.628) * q, -Math.cos(i * 0.628) * q); } c.fill(); } },
  tatters: { bricks: ['#f28db2', '#f9c94e', '#6cc5b0', '#b58ae0'], gap: '#8a5a94', top: '#e4695a' },
  // The reward for finding every surprise.
  gold: { bricks: ['#ffd24a', '#f5b62e', '#ffe27a', '#fbc43c'], gap: '#b8761c', top: '#e09a24', dot(c) { c.fillStyle = '#fffbe6'; c.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? 2 : 7.5; c.lineTo(Math.sin(i * TAU / 8) * q, -Math.cos(i * TAU / 8) * q); } c.fill(); } }
};
// A pot of shell paint.
export function paintPot(c, id) {
  const p = PAINTS[id]; paper(c, '#e8eef4', c => { c.moveTo(-26, -14); c.lineTo(26, -14); c.lineTo(23, 30); c.quadraticCurveTo(0, 37, -23, 30); c.closePath(); }, { shadow: 4 }); paper(c, p.bricks[0], box(-24.5, -2, 49, 20, 3), { shadow: 0, edge: 0 });
  paper(c, '#cfd9e4', ell(0, -14, 27, 8), { shadow: 0 }); paper(c, p.bricks[0], ell(0, -14, 23, 6), { shadow: 0, edge: 0 }); paper(c, p.bricks[0], c => { c.moveTo(6, -12); c.lineTo(20, -12); c.lineTo(19, 6); c.quadraticCurveTo(14, 13, 10, 5); c.quadraticCurveTo(8, -2, 6, -12); }, { shadow: 1 });
  c.save(); c.translate(0, 9); p.dot?.(c); c.restore();
}
export function shellArt(c, id) { // the parts of the shell that never change, with the roundness painted in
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
export function drawLayers(c, L, v, W, H, t, lean = 0) { // far hills drift a little, near ones stay put under everybody's feet
  c.drawImage(L.sky, 0, 0, W, H);
  c.save(); c.translate(W * 0.8, H * 0.2); c.rotate(t * 0.03); c.fillStyle = dark(v) ? 'rgba(210,215,255,.04)' : 'rgba(255,250,220,.11)'; const R = Math.max(W, H) * 0.7; c.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, w = 0.09 + (i % 3) * 0.05; c.moveTo(0, 0); c.lineTo(Math.cos(a - w) * R, Math.sin(a - w) * R); c.lineTo(Math.cos(a + w) * R, Math.sin(a + w) * R); } c.fill(); c.restore();
  drawClouds(c, v, W, H, t);
  L.hills.forEach((h, i) => { c.save(); c.translate(Math.sin(t * 0.13 + i * 2) * [15, 8, 0][i] - lean * [3, 8, 14][i], 0); c.drawImage(h.img, h.x, h.y, h.w, h.h); if (i < 2) drawLife(c, v, i, W, H, t); c.restore(); });
  c.drawImage(L.near, -W * 0.04 - lean * W * 0.04, -H * 0.04, W * 1.08, H * 1.08);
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
