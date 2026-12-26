// Draws every hole from above as one SVG, to check the shapes. node plan.mjs [first]  (1000 and up draws surprise holes) > holes.svg
import { HOLES } from '../../apps/rumpus-green/holes.js'; import { build, number } from '../../apps/rumpus-green/course.js';
let out = '', X = 0, Y = 0; const W = 44, H = 48;
const first = +(process.argv[2] || 0), LAST = first < 1000 ? HOLES.length - first : 24, GLOW = ['#f0f', '#0cc', '#f80', '#06f'];
for (let n = 0; n < LAST; n++) {
  const C = build(first < 1000 ? number(n + first) : first + n), [x0, y0, x1, y1] = C.box, ox = (n % 6) * W + (W - x1 - x0) / 2, oy = Math.floor(n / 6) * H + (H + y1 + y0) / 2, P = (x, y) => `${(ox + x).toFixed(2)},${(oy - y).toFixed(2)}`;
  for (const f of C.floors) out += `<polygon points="${f.p.map(q => P(...q)).join(' ')}" fill="${f.over ? '#ffb' : f.belt ? '#aaa' : f.s === 'ice' ? '#bdf' : `hsl(130 45% ${45 + (f.c + f.gx * f.p[0][0] + f.gy * f.p[0][1]) * 12 - (f.gx || f.gy ? 6 : 0)}%)`}"/>`;
  for (const s of C.segs) out += `<line x1="${ox + s.ax}" y1="${oy - s.ay}" x2="${ox + s.bx}" y2="${oy - s.by}" stroke="${s.face ? '#e80' : '#a00'}" stroke-width=".22"/>`;
  for (const [x, y, r] of C.bumpers) out += `<circle cx="${ox + x}" cy="${oy - y}" r="${r}" fill="#e33"/>`; for (const r of C.rotors) out += `<circle cx="${ox + r.x}" cy="${oy - r.y}" r="${r.len}" fill="none" stroke="#fff" stroke-width=".15"/>`;
  for (const s of C.sliders) out += `<circle cx="${ox + s.x}" cy="${oy - s.y}" r="${s.w / 2}" fill="#63c"/>`; for (const b of C.boosts) out += `<circle cx="${ox + b.x}" cy="${oy - b.y}" r=".7" fill="#fd0"/>`; for (const [x, y] of C.boxes) out += `<circle cx="${ox + x}" cy="${oy - y}" r=".3" fill="#f0f"/>`; for (const p of C.jets) out += `<circle cx="${ox + p.x}" cy="${oy - p.y}" r=".75" fill="${p.every ? '#0af' : '#f0a'}"/>`; for (const p of C.patches) out += `<circle cx="${ox + p.x}" cy="${oy - p.y}" r="${p.r}" fill="#c808"/>`;
  for (const r of C.rails) out += `<polyline points="${r.pts.map(q => P(q[0], q[1])).join(' ')}" fill="none" stroke="#08f" stroke-width=".3"/>`; out += `<polyline points="${C.way.map(q => P(q[0], q[1])).join(' ')}" fill="none" stroke="#000" stroke-width=".08"/>`;
  C.mirrors.forEach((m, i) => { out += `<circle cx="${ox + m.x}" cy="${oy - m.y}" r=".85" fill="${GLOW[i >> 1]}"/>`; }); if (C.duck) out += `<circle cx="${ox + C.duck[0]}" cy="${oy - C.duck[1]}" r=".5" fill="#fc0" stroke="#000" stroke-width=".1"/>`;
  out += `<circle cx="${ox + C.cup[0]}" cy="${oy - C.cup[1]}" r=".5"/><text x="${(n % 6) * W + 1}" y="${Math.floor(n / 6) * H + 2.5}" font-size="2">${first < 1000 ? n + first + 1 : n} ${C.name} p${C.par} ${(x1 - x0).toFixed(0)}x${(y1 - y0).toFixed(0)}</text>`;
}
console.log(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${6 * W} ${Math.ceil(LAST / 6) * H}" width="1980" height="${Math.ceil(LAST / 6) * 360}"><rect width="100%" height="100%" fill="#eee"/>${out}</svg>`);
