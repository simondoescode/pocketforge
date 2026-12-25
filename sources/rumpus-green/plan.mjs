// Draws every hole from above as one SVG, to check the shapes. node plan.mjs > holes.svg
import { build } from '../../apps/rumpus-green/course.js';
let out = '', X = 0, Y = 0; const W = 44, H = 48;
for (let n = 0; n < 18; n++) {
  const C = build(n), [x0, y0, x1, y1] = C.box, ox = (n % 6) * W + (W - x1 - x0) / 2, oy = Math.floor(n / 6) * H + (H + y1 + y0) / 2, P = (x, y) => `${(ox + x).toFixed(2)},${(oy - y).toFixed(2)}`;
  for (const f of C.floors) out += `<polygon points="${f.p.map(q => P(...q)).join(' ')}" fill="${f.over ? '#ffb' : f.belt ? '#aaa' : f.s === 'ice' ? '#bdf' : `hsl(130 45% ${45 + (f.c + f.gx * f.p[0][0] + f.gy * f.p[0][1]) * 12}%)`}"/>`;
  for (const s of C.segs) out += `<line x1="${ox + s.ax}" y1="${oy - s.ay}" x2="${ox + s.bx}" y2="${oy - s.by}" stroke="${s.face ? '#e80' : '#a00'}" stroke-width=".22"/>`;
  for (const [x, y, r] of C.bumpers) out += `<circle cx="${ox + x}" cy="${oy - y}" r="${r}" fill="#e33"/>`; for (const r of C.rotors) out += `<circle cx="${ox + r.x}" cy="${oy - r.y}" r="${r.len}" fill="none" stroke="#fff" stroke-width=".15"/>`;
  for (const s of C.sliders) out += `<circle cx="${ox + s.x}" cy="${oy - s.y}" r="${s.w / 2}" fill="#63c"/>`; for (const b of C.boosts) out += `<circle cx="${ox + b.x}" cy="${oy - b.y}" r=".7" fill="#fd0"/>`; for (const [x, y] of C.boxes) out += `<circle cx="${ox + x}" cy="${oy - y}" r=".3" fill="#f0f"/>`; for (const p of C.patches) out += `<circle cx="${ox + p.x}" cy="${oy - p.y}" r="${p.r}" fill="#c808"/>`;
  for (const r of C.rails) out += `<polyline points="${r.pts.map(q => P(q[0], q[1])).join(' ')}" fill="none" stroke="#08f" stroke-width=".3"/>`; out += `<polyline points="${C.way.map(q => P(q[0], q[1])).join(' ')}" fill="none" stroke="#000" stroke-width=".08"/>`;
  out += `<circle cx="${ox + C.cup[0]}" cy="${oy - C.cup[1]}" r=".5"/><text x="${(n % 6) * W + 1}" y="${Math.floor(n / 6) * H + 2.5}" font-size="2">${n + 1} ${C.name} ${(x1 - x0).toFixed(0)}x${(y1 - y0).toFixed(0)}</text>`;
}
console.log(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${6 * W} ${3 * H}" width="1980" height="1080"><rect width="100%" height="100%" fill="#eee"/>${out}</svg>`);
