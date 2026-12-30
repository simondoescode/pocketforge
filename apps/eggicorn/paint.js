// Painting the egg: a finger puts colour and stickers on the shell, and whoever hatches wears those colours.
import { CanvasTexture, Color, LinearFilter, RepeatWrapping, Vector3 } from './vendor/three.js';
import { S, buzz } from './sound.js';
export const COLOURS = ['#f0437f', '#ff8a3d', '#ffd02e', '#7ad03c', '#1fc2a5', '#3fa9ff', '#8a5cf0', '#ff9ccf', '#a8663f', '#ffffff'];
export const STICKERS = ['star', 'heart', 'flower'];
const GOES = [2, 6, 5, 6, 0, 2, 7, 6, 7, 0];        // a mane that looks good with each body, when only one colour was used
const W = 1024, H = 512, GW = 64, GH = 32, R = 0.36, TOP = 1.28, $ = id => document.getElementById(id);
const wide = v => { const k = v / TOP; return R * Math.sqrt(Math.max(0.0004, 1 - k * k)) * (1 - 0.16 * k - 0.05 * k * k); };   // how far out the shell is at each height
const hex = c => '#' + c.getHexString(), mix = (a, b, k) => hex(new Color(a).lerp(new Color(b), k)), far = (a, b) => { const p = new Color(a), q = new Color(b); return Math.hypot(p.r - q.r, p.g - q.g, p.b - q.b); };

// Turns what was painted into a unicorn. areas: how much of each colour. stuck: how many of each sticker, and in which colour.
export function lookFrom(areas, stuck, f) {
  const sum = areas.reduce((a, b) => a + b, 0), any = Object.values(stuck).some(s => s.n); if (sum <= 0 && !any) return null;
  const rank = areas.map((a, i) => [a, i]).filter(([a]) => a > sum * 0.03).sort((a, b) => b[0] - a[0]).map(q => q[1]), b = rank[0], pale = b === 9, body = pale ? '#fff3f7' : COLOURS[b], m = rank.slice(1, 4); if (!m.length) m.push(GOES[b]);
  const mane = m.map(i => COLOURS[i]); while (mane.length < 3) mane.push(mix(mane[mane.length - 1], '#ffffff', 0.38)); const deep = mane.find(c => far(c, '#ffffff') > 0.35) || body;
  const [kind, most] = Object.entries(stuck).sort((a, b) => b[1].n - a[1].n)[0], dots = most.n ? COLOURS[most.c] : null;
  return { body, belly: mix(body, '#ffffff', 0.72), mane, horn: far(f.horn[0], body) < 0.4 ? ['#ffffff', '#ffe9f4'] : f.horn, iris: [mix(deep, '#14062e', 0.8), deep], hoof: far(mane[0], body) > 0.25 ? mane[0] : mane[1], blush: mix(body, '#ff2f74', 0.6), pattern: most.n ? 3 + STICKERS.indexOf(kind) : rank.length > 3 ? 1 : 0, dots: dots && far(dots, body) > 0.3 ? dots : mix(body, '#ffffff', 0.75) };
}
function sticker(g, kind, r) {
  g.beginPath(); if (kind === 'star') for (let i = 0; i <= 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.52 : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
  else if (kind === 'heart') { g.moveTo(0, r * 0.9); g.bezierCurveTo(-r * 1.5, -r * 0.1, -r * 0.8, -r * 1.2, 0, -r * 0.4); g.bezierCurveTo(r * 0.8, -r * 1.2, r * 1.5, -r * 0.1, 0, r * 0.9); }
  else for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.5708; g.moveTo(Math.cos(a) * r * 0.55 + r * 0.42, Math.sin(a) * r * 0.55); g.arc(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.42, 0, 6.2832); } g.closePath();
}
export class Paint {
  constructor(w) {
    this.w = w; const c = this.canvas = document.createElement('canvas'); c.width = W; c.height = H; this.g = c.getContext('2d'); const t = this.tex = new CanvasTexture(c); t.wrapS = RepeatWrapping; t.minFilter = t.magFilter = LinearFilter; t.generateMipmaps = false; t.premultiplyAlpha = true; w.egg.u.art.value = t; this.cells = new Int8Array(GW * GH); this.spin = 0; this.spinTo = 0; this.tool = 'paint'; this.colour = 0; this.wire();
  }
  wire() {
    const box = $('pots'), add = (label, html, f) => { const b = document.createElement('button'); b.setAttribute('aria-label', label); b.innerHTML = html; b.addEventListener('click', () => { S.tap(); f(b); this.show(); }); box.append(b); return b; }, svg = d => `<svg viewBox="0 0 48 48">${d}</svg>`;
    this.pots = COLOURS.map((c, i) => { const b = add(['pink', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pale pink', 'brown', 'white'][i], '', () => { this.colour = i; if (this.tool === 'wash' || this.tool === 'rainbow') this.tool = 'paint'; }); b.className = 'pot'; b.style.setProperty('--c', c); return b; }); const r = add('rainbow', '', () => { this.tool = 'rainbow'; }); r.className = 'pot rainbow'; const icon = { star: '<path d="M24 5l6 12 13 2-9.500 9 2.500 13-12-6.500-12 6.500L14.500 28 5 19l13-2z"/>', heart: '<path d="M24 42C4 28 6 9 16 9c5 0 8 5 8 5s3-5 8-5c10 0 12 19-8 33z"/>', flower: '<circle cx="24" cy="12" r="8"/><circle cx="36" cy="21" r="8"/><circle cx="31" cy="35" r="8"/><circle cx="17" cy="35" r="8"/><circle cx="12" cy="21" r="8"/><circle cx="24" cy="24" r="7" fill="#fffaf2"/>' };
    this.tools = { rainbow: r }; for (const k of STICKERS) { this.tools[k] = add(k + ' stickers', svg(icon[k]), () => { this.tool = this.tool === k ? 'paint' : k; }); this.tools[k].className = 'pot stick'; } this.tools.wash = add('wash it off', svg('<path d="M6 22h36v12a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6z" fill="#ffd257"/><circle cx="14" cy="14" r="6" fill="#bfe9ff"/><circle cx="26" cy="10" r="8" fill="#bfe9ff"/><circle cx="36" cy="16" r="5" fill="#bfe9ff"/>'), () => { this.tool = 'wash'; }); this.tools.wash.className = 'pot stick';
    const turn = add('turn the egg', svg('<path class="line" d="M38 24a14 14 0 1 1-5-11"/><path d="M27 15l13 2 0-13z"/>'), () => { this.spinTo += Math.PI * 2 / 3; S.swish(); }); turn.className = 'pot stick'; $('paintOk').addEventListener('click', () => this.done());
  }
  show() { this.pots.forEach((b, i) => b.classList.toggle('on', i === this.colour && this.tool !== 'rainbow' && this.tool !== 'wash')); for (const k in this.tools) { this.tools[k].classList.toggle('on', this.tool === k); if (STICKERS.includes(k)) this.tools[k].style.color = COLOURS[this.colour] === '#ffffff' ? '#e6d8f2' : COLOURS[this.colour]; } }
  start() { this.g.clearRect(0, 0, W, H); this.tex.needsUpdate = true; this.cells.fill(-1); this.stuck = Object.fromEntries(STICKERS.map(k => [k, { n: 0, c: 0 }])); this.used = false; this.spin = this.spinTo = 0; this.hue = 0; this.last = null; this.tool = 'paint'; this.colour = Math.random() * 7 | 0; this.w.egg.u.art.value = this.tex; this.w.egg.u.arty.value = 1; $('paint').hidden = false; $('paintOk').classList.remove('ready'); this.show(); }
  // Where on the shell the finger is: how far round and how high, or null when it is off the egg.
  at(x, y) {
    const e = this.w.egg.group.position, { o, d } = this.w.stage.ray(x, y); o.sub(e); const mid = -o.dot(d), p = new Vector3(); let was = 1; for (let i = 0; i <= 48; i++) { p.copy(o).addScaledVector(d, mid - 0.55 + i * 0.55 / 48); const v = p.y / R, k = Math.abs(v) < TOP ? Math.hypot(p.x, p.z) - wide(v) : 1; if (k <= 0) { if (was < 0.2) p.addScaledVector(d, -0.55 / 48 * k / (k - was)); let u = (Math.atan2(p.x, p.z) - this.spin) / 6.28318 + 0.5; return { u: u - Math.floor(u), v: p.y / R }; } was = k; } return null;
  }
  // One dab, drawn wide enough near the ends of the egg that it stays round on the shell.
  dab(u, v, r, draw) { const g = this.g, x = u * W, y = (0.5 - v / TOP / 2) * H, sx = W / (6.28318 * wide(v)) / (H / (2 * TOP * R)), k = H / (2 * TOP * R); for (const o of [-W, 0, W]) { if (x + o < -W * 0.6 || x + o > W * 1.6) continue; g.save(); g.translate(x + o, y); g.scale(Math.min(sx, 9) * k, k); draw(g, r); g.restore(); } }
  mark(u, v, r, c) { const q = Math.ceil(r / (2 * TOP * R / GH)), cy = Math.floor((0.5 - v / TOP / 2) * GH), cw = 6.28318 * wide(v) / GW, n = Math.min(GW / 2, Math.ceil(r / cw)); for (let j = -q; j <= q; j++) for (let i = -n; i <= n; i++) if (cy + j >= 0 && cy + j < GH && Math.hypot(i * cw, j * 2 * TOP * R / GH) <= r + 0.008) this.cells[(cy + j) * GW + ((Math.floor(u * GW) + i + GW * 2) % GW)] = c; }
  brush(p) {
    const wash = this.tool === 'wash', r = wash ? 0.075 : 0.058, a = this.last || p; let du = p.u - a.u; du -= Math.round(du); const dv = p.v - a.v, far = Math.hypot(du * 6.28 * wide(p.v), dv * R), n = Math.max(1, Math.ceil(far / 0.016));
    for (let i = 1; i <= n; i++) { const u = (a.u + du * i / n + 1) % 1, v = a.v + dv * i / n; if (this.tool === 'rainbow') this.hue += Math.min(0.016, far / n) * 7; const c = wash ? -1 : this.tool === 'rainbow' ? Math.floor(this.hue) % 7 : this.colour; this.g.globalCompositeOperation = wash ? 'destination-out' : 'source-over'; this.g.fillStyle = c < 0 ? '#000' : COLOURS[c]; this.dab(u, v, r, (g, r) => { g.beginPath(); g.arc(0, 0, r, 0, 6.2832); g.fill(); }); this.mark(u, v, r, c); } this.g.globalCompositeOperation = 'source-over'; this.last = p; this.tex.needsUpdate = true; if (!wash) this.touched();
  }
  stamp(p) {
    const k = this.tool, c = this.colour, big = 0.085, turn = (Math.random() - 0.5) * 0.5; this.dab(p.u, p.v, big, g => { g.rotate(turn); g.lineJoin = 'round'; sticker(g, k, big); g.lineWidth = 0.03; g.strokeStyle = c === 9 ? '#ffd257' : '#ffffff'; g.stroke(); g.fillStyle = COLOURS[c]; g.fill(); if (k === 'flower') { g.beginPath(); g.arc(0, 0, big * 0.34, 0, 6.2832); g.fillStyle = c === 2 ? '#ff8a3d' : '#ffe27a'; g.fill(); } }); this.stuck[k].n++; this.stuck[k].c = c; this.tex.needsUpdate = true; this.w.egg.knock(); S.pop(); buzz(10); const w = this.w; w.fx.burst('spark', w.stage.plane(w.finger.x, w.finger.y, 1.35), 4, { color: '#fff3b0', size: 0.13, speed: 0.7 }); this.touched();
  }
  touched() { if (!this.used) { this.used = true; $('paintOk').classList.add('ready'); } }
  down(x, y) { const p = this.at(x, y); this.last = null; const [ex, ey] = this.w.stage.screen(this.w.egg.group.position), near = Math.hypot(ex - x, ey - y) < 0.62 / this.w.stage.now.d / this.w.stage.narrow * this.w.stage.h * 1.9; this.grab = p || near ? 0 : [x, this.spinTo]; if (!p) return;   // starting just off the egg still paints; starting well away turns it
    if (STICKERS.includes(this.tool)) this.stamp(p); else { this.brush(p); S.blow(); } this.drawn = 0; }
  move(x, y) { if (this.grab) { this.spinTo = this.spin = this.grab[1] + (x - this.grab[0]) * 0.012; return; } if (STICKERS.includes(this.tool)) return; const p = this.at(x, y); if (!p) { this.last = null; return; } const a = this.last; if (a) { this.drawn = (this.drawn || 0) + Math.abs(p.u - a.u) * 6 + Math.abs(p.v - a.v); if (this.drawn > 0.9) { this.drawn = 0; S.blow(); } } this.brush(p); }
  update(dt) { const d = this.spinTo - this.spin; this.spin += d * Math.min(1, dt * 6); for (const s of this.w.egg.skins) s.rotation.y = this.spin; }
  areas() { const a = COLOURS.map(() => 0); for (let j = 0; j < GH; j++) { const k = wide((0.5 - (j + 0.5) / GH) * 2 * TOP); for (let i = 0; i < GW; i++) { const c = this.cells[j * GW + i]; if (c >= 0) a[c] += k; } } for (const k of STICKERS) if (this.stuck[k].n) a[this.stuck[k].c] += this.stuck[k].n * 0.9; return a; }
  look(f) { return this.used ? lookFrom(this.areas(), this.stuck, f) : null; }
  done() { if (this.w.mode !== 'paint') return; $('paint').hidden = true; this.spin %= Math.PI * 2; if (this.spin > Math.PI) this.spin -= Math.PI * 2; this.spinTo = 0; S.buy(); this.w.painted(); }
}
