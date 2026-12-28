// Pip the frog, who runs the school. Feet at y = 0, about 230 wide and 230 tall.
import { TAU, mix, shade, paper, gloss, line, keep, shapes } from './art.js';
import { eye, lips, blush, lids } from './cast.js';
const { ell, circ, box, poly, leaf } = shapes, SKIN = '#6cc24f', BELLY = '#e9f5b8', DARK = '#4a9a3a';
const ease = { happy: 0, t: -1 };
const glow = (c, x, y, r, col, k) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${k})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
const inside = (c, path, fn) => { c.save(); c.beginPath(); path(c); c.clip(); fn(); c.restore(); };
const HEAD = c => { c.moveTo(-88, -124); c.bezierCurveTo(-96, -168, -60, -184, -44, -184); c.quadraticCurveTo(0, -172, 44, -184); c.bezierCurveTo(60, -184, 96, -168, 88, -124); c.bezierCurveTo(82, -84, 40, -74, 0, -74); c.bezierCurveTo(-40, -74, -82, -84, -88, -124); c.closePath(); };
const BODY = c => { c.moveTo(-40, -92); c.bezierCurveTo(-68, -62, -70, -8, -40, -4); c.lineTo(40, -4); c.bezierCurveTo(70, -8, 68, -62, 40, -92); c.closePath(); };
const toes = (c, x, y, s, col) => { for (const [dx, dy] of [[-15, 1], [0, 4], [15, 1]]) { line(c, col, 8, x, y - 6, x + dx * s, y + dy); paper(c, col, circ(x + dx * s, y + dy, 7), { shadow: 1 }); } };
export function drawFrog(c, { t = 0, happy = false, mouth = 0, look = Math.sin(t * 0.6) * 0.5, down = 0.1, wave = false, tie = true, asleep = false } = {}) {
  const dt = Math.min(0.1, Math.max(0, t - ease.t)); ease.t = t; ease.happy += ((happy ? 1 : 0) - ease.happy) * (1 - Math.exp(-dt * 6)); const h = ease.happy;
  const breath = Math.sin(t * 2.1), throat = Math.max(0, Math.sin(t * 0.9)) ** 6 * (1 - h);
  // Folded back legs.
  c.drawImage(keep('frog legs', 240, 100, 120, 88, 3, c => { for (const s of [-1, 1]) { paper(c, DARK, ell(s * 68, -30, 36, 25, s * 0.5), { shadow: 3 }); paper(c, SKIN, ell(s * 70, -34, 30, 19, s * 0.5), { shadow: 0 }); for (const [x, y, r] of [[76, -40, 5], [62, -30, 4], [86, -28, 3.4]]) { c.fillStyle = 'rgba(40,110,40,.35)'; c.beginPath(); c.arc(s * x, y, r, 0, TAU); c.fill(); } toes(c, s * 74, -4, 1.25, '#7ccf5e'); } }), -120, -88, 240, 100);
  c.save(); c.scale(1 + breath * 0.012, 1 - breath * 0.012);
  c.drawImage(keep('frog body', 160, 110, 80, 100, 3, c => { paper(c, SKIN, BODY, { shadow: 3 }); inside(c, BODY, () => { paper(c, BELLY, ell(0, -34, 38, 50), { shadow: 0, edge: 0 }); glow(c, 0, -96, 60, '30,80,30', 0.4); }); }), -80, -100, 160, 110);
  // Arms: resting in front, or up in the air.
  for (const s of [-1, 1]) { const up = Math.max(h, wave && s > 0 ? 1 : 0), x = s * (34 + 62 * up), y = -10 - (96 + Math.sin(t * 11 + s) * 9) * up, mx = s * (56 + 18 * up), my = -46 - 6 * up; for (const [col, w, o] of [[DARK, 17, 0], [SKIN, 12, -1.5]]) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(s * 42, -72 + o); c.quadraticCurveTo(mx, my + o, x, y + o); c.stroke(); } c.save(); c.translate(x, y); if (up > 0.3) c.rotate(Math.PI + s * 0.5); toes(c, 0, 2, 0.9, '#7ccf5e'); c.restore(); }
  c.restore();
  if (tie) { for (const s of [-1, 1]) paper(c, '#e4574a', poly(0, -72, s * 25, -85, s * 25, -59), { shadow: 2 }); paper(c, '#ffd24a', circ(0, -72, 7), { shadow: 1 }); }
  c.save(); c.translate(0, breath * 1.4); c.rotate(Math.sin(t * 1.3) * 0.018 + (h ? Math.sin(t * 6) * 0.03 * h : 0));
  if (throat > 0.02) paper(c, BELLY, ell(0, -80, 40 + 8 * throat, 10 + 20 * throat), { shadow: 2 });
  c.drawImage(keep('frog head', 220, 150, 110, 212, 4, c => {
    for (const s of [-1, 1]) paper(c, SKIN, circ(s * 46, -174, 31), { shadow: 2 });
    paper(c, SKIN, HEAD, { shadow: 4 }); inside(c, HEAD, () => { paper(c, BELLY, ell(0, -66, 78, 42), { shadow: 0, edge: 0 }); glow(c, -40, -160, 60, '255,255,220', 0.4); for (const [x, y, r] of [[0, -164, 6], [-13, -156, 4], [14, -154, 4.5], [-74, -140, 5], [76, -138, 5], [68, -150, 3.4], [-66, -152, 3.4]]) { c.fillStyle = 'rgba(40,110,40,.35)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } });
    gloss(c, -56, -196, 10, 4, -0.4, 0.55); gloss(c, 36, -196, 10, 4, -0.4, 0.55); }), -110, -212, 220, 150);
  for (const s of [-1, 1]) { blush(c, s * 66, -116, 13 + h * 2, 0.6); eye(c, s * 46, -176, 22, 23, { look, down, open: asleep ? 0 : lids(t, 2.2), iris: '#e08a2c', skin: SKIN, happy: h, side: s, ball: true }); }
  c.fillStyle = shade(SKIN, 2.6); c.beginPath(); for (const s of [-1, 1]) c.ellipse(s * 7, -136, 2.4, 3.2, 0, 0, TAU); c.fill();
  lips(c, 0, -122, { open: mouth, happy: h, t, s: 1.75 }); c.restore();
}
