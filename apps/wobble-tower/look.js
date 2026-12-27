// Small flat pictures for buttons and cards.
import { ITEMS } from './items.js';
import { COLOURS } from './furniture.js';
export const PLAYER = [{ name: 'Red', c: '#e23c33', d: '#a82823', t: '#fff' }, { name: 'Blue', c: '#2f70e4', d: '#1f4ea8', t: '#fff' }, { name: 'Yellow', c: '#ffc531', d: '#d29410', t: '#35204d' }, { name: 'Green', c: '#168a4c', d: '#0f6236', t: '#fff' }];
const made = new Map(), INK = '#35204d';
export function itemIcon(kind, px = 200) {
  if (made.has(kind)) return made.get(kind); const v = document.createElement('canvas'), d = ITEMS[kind], c = v.getContext('2d'), k = px * 0.84 / Math.max(d.w, d.h, 1.2); v.width = px; v.height = Math.round(px * 0.62); c.translate(px / 2, v.height / 2); c.scale(k, -k); c.lineJoin = 'round';
  const path = p => { c.beginPath(); if (p.circle) c.arc(p.circle[0], p.circle[1], p.circle[2], 0, 7); else if (p.poly) { p.poly.forEach(q => c.lineTo(...q)); c.closePath(); } else { const [x, y, w, h, t = 0] = p.box; c.save(); c.translate(x, y); c.rotate(t); c.rect(-w / 2, -h / 2, w, h); c.restore(); } };
  c.strokeStyle = INK; c.lineWidth = 0.09; for (const p of d.parts) { path(p); c.stroke(); } c.fillStyle = COLOURS[kind]; for (const p of d.parts) { path(p); c.fill(); }
  const url = v.toDataURL(); made.set(kind, url); return url;
}
export const setIcon = (kind, url) => made.set(kind, url);

// The six sabotages, in a box from -1 to 1.
export function trickIcon(k, px = 120) {
  const key = 't-' + k; if (made.has(key)) return made.get(key); const v = document.createElement('canvas'); v.width = v.height = px; const c = v.getContext('2d'); c.scale(px / 2, px / 2); c.translate(1, 1); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 0.1;
  const el = (x, y, rx, ry, f, a = 0, line = true) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); if (line) c.stroke(); c.fill(); }, poly = (f, ...p) => { c.fillStyle = f; c.beginPath(); p.forEach(q => c.lineTo(...q)); c.closePath(); c.stroke(); c.fill(); };
  if (k === 'pigeon') { poly('#5d6a92', [-0.85, -0.1], [-0.4, 0.05], [-0.5, 0.35]); el(-0.05, 0.2, 0.52, 0.4, '#8b93ad'); el(0.38, -0.32, 0.27, 0.27, '#5d6a92'); poly('#ffb03a', [0.62, -0.38], [0.9, -0.26], [0.62, -0.2]); el(-0.15, 0.14, 0.32, 0.2, '#6f79a0', 0.3); el(0.46, -0.38, 0.09, 0.09, '#fff', 0, false); el(0.49, -0.38, 0.045, 0.045, INK, 0, false); c.strokeStyle = '#ff7f6b'; c.beginPath(); c.moveTo(-0.1, 0.62); c.lineTo(-0.1, 0.82); c.moveTo(0.14, 0.62); c.lineTo(0.14, 0.82); c.stroke(); }
  if (k === 'gust') { for (const [w, col] of [[0.3, INK], [0.16, '#8fd0f2']]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.moveTo(-0.75, -0.2); c.lineTo(0.3, -0.2); c.arc(0.3, -0.44, 0.24, Math.PI / 2, -Math.PI * 0.9, true); c.stroke(); c.beginPath(); c.moveTo(-0.55, 0.12); c.lineTo(0.55, 0.12); c.arc(0.55, 0.36, 0.24, -Math.PI / 2, Math.PI * 0.9); c.stroke(); c.beginPath(); c.moveTo(-0.75, 0.45); c.lineTo(0.05, 0.45); c.stroke(); } }
  if (k === 'smoke') { el(0, 0.22, 0.5, 0.5, '#5a4a78'); poly('#5a4a78', [-0.14, -0.42], [0.14, -0.42], [0.14, -0.2], [-0.14, -0.2]); c.beginPath(); c.moveTo(0, -0.44); c.quadraticCurveTo(0.1, -0.75, 0.42, -0.66); c.stroke(); el(0.5, -0.64, 0.15, 0.15, '#ffc531'); el(-0.18, 0.06, 0.1, 0.14, 'rgba(255,255,255,.7)', 0.5, false); }
  if (k === 'grease') { poly('#ffc531', [-0.12, -0.85], [0.12, -0.85], [0.2, -0.45], [-0.2, -0.45]); c.fillStyle = '#7ccf3f'; c.beginPath(); c.roundRect(-0.36, -0.45, 0.72, 1.05, 0.16); c.stroke(); c.fill(); c.fillStyle = '#fff'; c.fillRect(-0.36, -0.12, 0.72, 0.34); el(0.62, 0.62, 0.17, 0.2, '#7ccf3f'); el(0.62, 0.2, 0.09, 0.12, '#7ccf3f'); }
  if (k === 'swap') { for (const [s, f] of [[1, '#ff7f6b'], [-1, '#3a7df0']]) { c.save(); c.scale(s, s); for (const [w, col] of [[0.36, INK], [0.2, f]]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.arc(0, 0, 0.52, Math.PI * 1.08, Math.PI * 1.72); c.stroke(); } c.lineWidth = 0.1; c.strokeStyle = INK; poly(f, [0.74, -0.58], [0.68, 0.02], [0.16, -0.24]); c.restore(); } }
  if (k === 'shoe') { c.save(); c.rotate(-0.25); c.fillStyle = '#f0463c'; c.beginPath(); c.moveTo(-0.7, -0.45); c.lineTo(-0.2, -0.45); c.quadraticCurveTo(-0.05, -0.1, 0.4, -0.02); c.quadraticCurveTo(0.8, 0.06, 0.76, 0.34); c.lineTo(-0.7, 0.34); c.closePath(); c.stroke(); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-0.76, 0.28, 1.56, 0.2, 0.08); c.stroke(); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 0.08; for (const x of [-0.12, 0.06, 0.24]) { c.beginPath(); c.moveTo(x, -0.18 + x * 0.3); c.lineTo(x - 0.14, 0.02 + x * 0.3); c.stroke(); } c.restore(); }
  const url = v.toDataURL(); made.set(key, url); return url;
}
