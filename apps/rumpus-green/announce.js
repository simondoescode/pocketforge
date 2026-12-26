// The announcements during a hole: whose turn it is, how a player finished, who used which prank, and the cards that explain
// something the first time it turns up. There is only ever one at a time, the rest wait in line. None of them takes a touch:
// aiming works underneath, and a tap anywhere sends the big ones away (see skip in app.js).
const $ = id => document.getElementById(id), line = []; let on = null;
// kind: turn, result, strip or lesson, which are looks in style.css. still: checked before and while it shows. now: jump the line.
export function say(kind, html, secs, { still, color, now, key } = {}) {
  if (key && (on?.key === key || line.some(q => q.key === key))) return;
  const q = { kind, html, secs, still, color, key, t: 0 }; if (!now) return void line.push(q);
  if (on && on.kind !== 'strip') line.unshift(on); line.unshift(q); next();
}
function next() {
  const box = $('news'); on = null; while (line.length && !on) { const q = line.shift(); if (!q.still || q.still()) on = q; }
  if (!on) { box.hidden = true; return; }
  box.hidden = false; box.className = on.kind; box.innerHTML = on.html; box.style.setProperty('--p', on.color || 'var(--ink)'); box.style.animation = 'none'; void box.offsetWidth; box.style.animation = '';
}
export function tick(dt) { if (on) { on.t += dt; if (on.t < on.secs && (!on.still || on.still())) return; if (on.t < on.secs) on.t = on.secs; } if (on || line.length) next(); }
export const skip = () => { if (on && on.kind !== 'strip' && on.t > 0.25) next(); };
export function clear() { line.length = 0; on = null; $('news').hidden = true; }
export const showing = () => on?.kind || '';

// What there is to explain, the most puzzling first. has: whether a hole has it.
export const LESSONS = [
  ['crack', 'Some tiles break under a ball. The ones that hold light up for everyone.', C => C.cracks.length],
  ['watch', 'Don’t move inside the giant’s light, or you go back. Lying still is safe.', C => C.eyes.length],
  ['mirror', 'Roll into a mirror and you come out of the one with the same glow.', C => C.mirrors.length],
  ['jet', 'Roll onto the spring or the geyser and it throws you on.', C => C.jets.length],
  ['gap', 'Hit it hard enough to fly over the gap.', C => C.gaps.length],
  ['rail', 'Roll into the rails for a ride.', C => C.rails.length],
  ['slope', 'The arrows run downhill, the way your ball will roll.', C => C.floors.some(f => Math.abs(f.gx) + Math.abs(f.gy) > 0.02)],
  ['mill', 'Wait for the sails, then putt through.', C => C.gates.length],
  ['ice', 'Ice is slippery. Your ball hardly slows down.', C => C.floors.some(f => f.s === 'ice')],
  ['belt', 'The belt carries your ball along with it.', C => C.floors.some(f => f.belt)],
  ['boost', 'Roll over the yellow arrows to speed up.', C => C.boosts.length],
  ['bumper', 'Bumpers send your ball flying back.', C => C.bumpers.length],
  ['prank', 'Drag a prank onto the course, even in someone else’s turn.', (C, S) => S.opts.pranks && S.balls.length > 1],
  ['duck', 'A golden duck hides on every hole. Roll into it.', C => C.duck]
];
const pics = {};
export function lessonPic(k, px = 192) {
  if (pics[k]) return pics[k]; const v = document.createElement('canvas'); v.width = v.height = px; const c = v.getContext('2d'); c.scale(px / 2, px / 2); c.translate(1, 1); c.lineCap = c.lineJoin = 'round';
  const el = (x, y, rx, ry, col, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); c.fill(); }, line = (col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); p.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.stroke(); };
  const chev = (x, y, s, col, w = 0.13) => line(col, w, [x - s, y - s * 0.7], [x, y], [x + s, y - s * 0.7]), rect = (x, y, w, h, col, r = 0) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }, me = (x, y, r = 0.2) => { el(x, y, r, r, '#ff9fc0'); el(x - r * 0.35, y - r * 0.1, r * 0.16, r * 0.2, '#2a2140'); el(x + r * 0.35, y - r * 0.1, r * 0.16, r * 0.2, '#2a2140'); };
  rect(-1, -1, 2, 2, { ice: '#a9e2fa', gap: '#7cc3ef', rail: '#7cc3ef', duck: '#3fae52', prank: '#3fae52' }[k] || '#3fae52', 0.36);
  if (k === 'slope') { rect(-0.62, -1, 1.24, 2, '#2f8f42'); chev(-0.3, -0.2, 0.22, '#fff'); chev(0.3, -0.2, 0.22, '#fff'); chev(-0.3, 0.35, 0.22, '#fff'); chev(0.3, 0.35, 0.22, '#fff'); me(0, -0.62); }
  if (k === 'crack') { rect(-1, -1, 2, 2, '#7cc3ef', 0.36); for (const [x, y, s] of [[-0.46, -0.46, 1], [0.46, -0.46, 0], [-0.46, 0.46, 1], [0.46, 0.46, 2]]) { if (s === 2) { line('#a5743f', 0.07, [x - 0.3, y - 0.3], [x - 0.1, y - 0.1], [x - 0.16, y + 0.2]); line('#a5743f', 0.07, [x - 0.1, y - 0.1], [x + 0.26, y - 0.02]); continue; } rect(x - 0.4, y - 0.4, 0.8, 0.8, s ? '#8dff9b' : '#e2b06c', 0.1); if (s) line('#fff', 0.13, [x - 0.18, y + 0.02], [x - 0.04, y + 0.16], [x + 0.2, y - 0.14]); else line('#9c6a35', 0.06, [x - 0.36, y + 0.1], [x - 0.1, y], [x, y + 0.14], [x + 0.2, y + 0.04]); } me(-0.46, -0.72, 0.2); }
  if (k === 'watch') { c.globalAlpha = 0.45; c.fillStyle = '#fff3a0'; c.beginPath(); c.moveTo(0, -0.7); c.lineTo(-0.72, 0.4); c.lineTo(0.72, 0.4); c.fill(); c.globalAlpha = 1; el(0, 0.42, 0.72, 0.36, '#ffe45c'); el(-0.22, -0.68, 0.2, 0.2, '#fff'); el(0.22, -0.68, 0.2, 0.2, '#fff'); el(-0.2, -0.62, 0.09, 0.11, '#2a2140'); el(0.2, -0.62, 0.09, 0.11, '#2a2140'); me(0, 0.32, 0.2); }
  if (k === 'boost') { rect(-0.5, -0.55, 1, 1.1, '#2a2140', 0.1); for (const y of [-0.3, 0.1, 0.5]) line('#ffd23e', 0.17, [-0.28, y], [0, y - 0.24], [0.28, y]); me(0, 0.8, 0.18); }
  if (k === 'gap') { rect(-1, 0.1, 0.72, 0.9, '#3fae52'); rect(0.3, 0.1, 0.72, 0.9, '#3fae52'); c.setLineDash([0.02, 0.17]); c.strokeStyle = '#fff'; c.lineWidth = 0.08; c.beginPath(); c.moveTo(-0.6, -0.1); c.quadraticCurveTo(0, -1.05, 0.62, -0.1); c.stroke(); c.setLineDash([]); me(0, -0.55); }
  if (k === 'rail') { for (const d of [0, 0.22]) { c.strokeStyle = '#8b6bd8'; c.lineWidth = 0.09; c.beginPath(); c.moveTo(-0.9, 0.5 + d); c.bezierCurveTo(-0.2, 0.6 + d, 0, -0.7 + d, 0.9, -0.5 + d); c.stroke(); } me(-0.05, -0.16); }
  if (k === 'mirror') { for (const [x, col] of [[-0.45, '#4fe3ff'], [0.45, '#4fe3ff']]) { el(x, 0, 0.36, 0.62, '#ffcf4f'); el(x, 0, 0.26, 0.5, col); } me(-0.45, 0.1, 0.17); me(0.45, 0.1, 0.17); }
  if (k === 'jet') { el(0, 0.6, 0.6, 0.22, '#5a6178'); line('#fff', 0.1, [-0.3, 0.5], [0.3, 0.36], [-0.3, 0.2], [0.3, 0.06]); el(0, 0, 0.5, 0.13, '#ff5c4d'); line('#fff', 0.08, [-0.55, -0.2], [-0.55, -0.6]); line('#fff', 0.08, [0.55, -0.2], [0.55, -0.6]); me(0, -0.5); }
  if (k === 'mill') { rect(-0.34, -0.2, 0.68, 1, '#fff3df'); rect(-0.15, 0.4, 0.3, 0.4, '#2a2140', 0.12); for (let i = 0; i < 4; i++) { c.save(); c.translate(0, -0.2); c.rotate(i * 1.571 + 0.5); rect(-0.09, 0, 0.18, 0.66, i % 2 ? '#ffd23e' : '#ff5c4d', 0.04); c.restore(); } el(0, -0.2, 0.1, 0.1, '#2a2140'); }
  if (k === 'ice') { line('#fff', 0.08, [-0.7, 0.5], [-0.1, 0.1]); line('#fff', 0.08, [-0.5, 0.75], [0.1, 0.35]); me(0.36, -0.12, 0.26); el(-0.5, -0.5, 0.2, 0.06, '#e9f9ff', -0.5); }
  if (k === 'belt') { rect(-1, -0.4, 2, 0.8, '#6c7186'); for (const x of [-0.6, 0, 0.6]) line('#ffd23e', 0.13, [x - 0.14, -0.2], [x + 0.1, 0], [x - 0.14, 0.2]); me(-0.32, -0.55); }
  if (k === 'bumper') { el(0, 0.25, 0.62, 0.42, '#fff'); el(0, 0.08, 0.6, 0.4, '#ff5c4d'); el(0, -0.06, 0.24, 0.15, '#fff'); line('#fff', 0.08, [0.4, -0.45], [0.55, -0.6]); me(0.72, -0.7, 0.17); }
  if (k === 'prank') { rect(-0.42, -0.62, 0.84, 0.84, '#6a4bc4', 0.24); line('#ffd23e', 0.2, [-0.18, -0.02], [0, -0.34], [0.2, -0.04]); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0.1, 0.1); c.lineTo(0.1, 0.8); c.lineTo(0.28, 0.64); c.lineTo(0.42, 0.88); c.lineTo(0.54, 0.8); c.lineTo(0.42, 0.58); c.lineTo(0.64, 0.54); c.closePath(); c.fill(); }
  if (k === 'duck') { el(-0.06, 0.28, 0.6, 0.4, '#ffc21a'); el(0.24, -0.24, 0.33, 0.33, '#ffd23e'); el(0.62, -0.18, 0.17, 0.09, '#ff8a2a'); el(0.33, -0.32, 0.06, 0.07, '#2a2140'); el(-0.16, 0.22, 0.28, 0.17, '#ffe27a', -0.3); }
  return pics[k] = v.toDataURL();
}
