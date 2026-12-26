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
