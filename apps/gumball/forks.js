// The sign where the road forks: a wide board over the road, half for each place, with its picture, its name and an arrow. The rules are `fork` in tricks.js.
import { part as P, merge, box, tube } from './shapes.js';
import { LOOKS } from './places.js';
const STEEL = '#39424f', LIGHT = '#aab3c2', both = f => [1, -1].flatMap(f);
export const WIDE = 17, TALL = 5.1, UP = 8.6;
// The posts stand clear of the road, and the board hangs on a frame between them. You come from -x.
export const frame = () => merge([...both(k => [P(tube(0.24, 0.32, 11.4, 12), STEEL, [0.25, 5.7, k * 9.3]), P(tube(0.5, 0.56, 0.5, 12), STEEL, [0.25, 0.25, k * 9.3])]), ...[6.4, 10.8].map(y => P(box(0.3, 0.3, 18.8, 0.04, 1), STEEL, [0.25, y, 0])), P(box(0.16, TALL + 0.5, WIDE + 0.5, 0.06, 1), LIGHT, [0.02, UP, 0])]);
// A small white picture of each place, drawn in a square 100 wide.
const poly = (c, ...p) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); }, dot = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const DRAW = {
  canyon(c) { poly(c, [4, 90], [14, 40], [22, 40], [26, 30], [44, 30], [50, 90]); poly(c, [54, 90], [62, 54], [84, 54], [96, 90]); dot(c, 76, 28, 11); },
  london(c) { c.fillRect(38, 34, 24, 58); poly(c, [36, 32], [50, 4], [64, 32]); c.save(); c.globalCompositeOperation = 'destination-out'; dot(c, 50, 47, 9); c.restore(); c.fillRect(48.5, 40, 3, 8); c.fillRect(49, 46, 7, 3); c.fillRect(14, 62, 20, 30); c.fillRect(66, 62, 20, 30); },
  candy(c) { c.fillRect(46, 50, 8, 44); dot(c, 50, 34, 28); c.save(); c.globalCompositeOperation = 'destination-out'; c.lineWidth = 6; c.beginPath(); for (let a = 0; a < 13; a += 0.3) c.lineTo(50 + Math.cos(a) * a * 1.6, 34 + Math.sin(a) * a * 1.6); c.stroke(); c.restore(); },
  tokyo(c) { poly(c, [6, 22], [94, 22], [90, 34], [10, 34]); c.fillRect(18, 44, 64, 8); c.fillRect(25, 30, 10, 62); c.fillRect(65, 30, 10, 62); },
  beach(c) { c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(42, 90); c.quadraticCurveTo(44, 60, 56, 36); c.stroke(); for (const a of [-2.9, -2.2, -1.2, -0.4, 0.3]) { c.beginPath(); c.moveTo(56, 34); c.quadraticCurveTo(56 + Math.cos(a) * 22, 22 + Math.sin(a) * 14, 56 + Math.cos(a) * 38, 40 + Math.sin(a) * 16); c.stroke(); } c.fillRect(10, 86, 80, 7); },
  city(c) { for (const [x, y, w] of [[6, 48, 18], [27, 22, 20], [50, 38, 16], [69, 10, 22]]) c.fillRect(x, y, w, 92 - y); c.save(); c.globalCompositeOperation = 'destination-out'; for (const [x, y] of [[32, 32], [40, 46], [32, 60], [75, 22], [83, 36], [75, 50], [83, 66], [12, 58], [56, 50], [56, 66]]) c.fillRect(x, y, 5, 7); c.restore(); },
  alpine(c) { c.fillRect(44, 76, 12, 18); poly(c, [50, 4], [72, 36], [28, 36]); poly(c, [50, 22], [80, 58], [20, 58]); poly(c, [50, 42], [88, 80], [12, 80]); },
  snow(c) { poly(c, [4, 92], [44, 14], [62, 48], [70, 36], [96, 92]); c.save(); c.globalCompositeOperation = 'destination-out'; poly(c, [30, 46], [38, 56], [45, 46], [53, 58], [59, 46], [62, 52], [52, 74], [44, 62], [36, 74], [24, 58]); c.restore(); },
  inferno(c) { c.beginPath(); c.moveTo(50, 4); c.bezierCurveTo(56, 30, 84, 40, 80, 68); c.bezierCurveTo(78, 86, 62, 94, 50, 94); c.bezierCurveTo(36, 94, 20, 84, 20, 66); c.bezierCurveTo(20, 50, 32, 46, 34, 30); c.bezierCurveTo(42, 36, 42, 42, 42, 48); c.bezierCurveTo(52, 36, 50, 20, 50, 4); c.fill(); c.save(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.ellipse(50, 78, 10, 15, 0, 0, 7); c.fill(); c.restore(); },
};
const COLOUR = { canyon: '#b4481c', london: '#3b5578', candy: '#d42a86', tokyo: '#c22a3a', beach: '#0f86a8', city: '#6a2fc4', alpine: '#2c7a34', snow: '#3f74cc', inferno: '#7e1420' };
export function paint(cv, left, right) {
  const c = cv.getContext('2d'), W = cv.width / 2, H = cv.height; c.clearRect(0, 0, W * 2, H); c.fillStyle = '#fff'; c.fillRect(0, 0, W * 2, H);
  [left, right].forEach((p, i) => {
    const x = i * W, side = i ? 1 : -1; c.fillStyle = COLOUR[p]; c.fillRect(x + (i ? 5 : 10), 10, W - 15, H - 20);
    const icon = document.createElement('canvas'), k = H * 0.5; icon.width = icon.height = Math.ceil(k); const g = icon.getContext('2d'); g.scale(k / 100, k / 100); g.fillStyle = g.strokeStyle = '#fff'; DRAW[p](g); c.drawImage(icon, x + W / 2 - side * W * 0.16 - k / 2, H * 0.09);
    c.save(); c.translate(x + W / 2 + side * W * 0.27, H * 0.35); c.rotate(side * 0.6); c.fillStyle = '#fff'; poly(c, [0, -62], [46, -8], [18, -8], [18, 58], [-18, 58], [-18, -8], [-46, -8]); c.restore();
    const name = LOOKS[p].name; c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; let size = 104; do c.font = `italic 800 ${size -= 4}px Race,sans-serif`; while (c.measureText(name).width > W - 60); c.fillText(name, x + W / 2, H * 0.79);
  });
}
