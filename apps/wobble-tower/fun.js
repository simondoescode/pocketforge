// Reactions, throws and dance moves. They are only for laughs: this file is never given the match, only pictures of it, so
// nothing here can touch the tower, the tokens or the scores.
import { EMOTES, face as drawn } from './faces.js';
import { MOVES } from './workers.js';
import { throwIcon } from './look.js';

export const THROWS = [['pie', 'Custard pie'], ['fish', 'Wet fish'], ['tomato', 'Tomato'], ['egg', 'Egg'], ['balloon', 'Water balloon'], ['roll', 'Toilet roll'], ['chicken', 'Rubber chicken'], ['cushion', 'Whoopee cushion'], ['glitter', 'Glitter'], ['flowers', 'Flowers']];
const MOOD = { flowers: 'love', glitter: 'cheer', fish: 'dizzy', chicken: 'shock', cushion: 'shock', roll: 'shock' }, WORDS = Object.fromEntries(EMOTES), KIND = Object.fromEntries(THROWS), MOVE = Object.fromEntries(MOVES);
export const REST = 3000, FLY = 1.05, CLEAR = 3;                              // ms between throws; seconds in the air and on the glass
// A new picture of a face each time, because one canvas can only be in one place.
const face = (mood, px) => { const a = drawn(mood, px), v = document.createElement('canvas'); v.width = v.height = px; v.getContext('2d').drawImage(a, 0, 0); return v; };
const $ = id => document.getElementById(id), el = (tag, cls = '') => { const e = document.createElement(tag); if (cls) e.className = cls; return e; }, rnd = (a, b) => a + Math.random() * (b - a);

export class Fun {
  // on: { me() → player, players() → [{ name, away }], spot(i) → [x, y, size], face(i) → picture, safe(i) → true while nothing may cover
  //       their screen, own(i) → is that player's screen this one?, act(i, kind, more) → move the worker, send(message), sound(name), muted(), mute(on) }
  constructor(on) {
    this.on = on; this.flights = []; this.glass = null; this.parp = 0; this.last = -REST; this.id = 0; this.pick = ''; this.grow = null; this.open(false);
    const faces = $('funFaces'); for (const [m, words] of EMOTES) {
      const b = el('button'); b.type = 'button'; b.append(face(m, 128)); b.setAttribute('aria-label', words); const go = () => { if (!this.grow) return; const big = Math.min(1, (performance.now() - this.grow.t) / 1400); this.grow = null; $('funGrow').hidden = true; this.open(false); this.do({ a: 'say', mood: m, big }); };
      b.onpointerdown = e => { try { b.setPointerCapture(e.pointerId); } catch { /* a made-up touch */ } this.grow = { t: performance.now(), m }; $('funGrow').replaceChildren(face(m, 512)); }; b.onpointerup = go; b.onpointercancel = () => { this.grow = null; $('funGrow').hidden = true; }; b.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { this.grow = { t: performance.now(), m }; go(); } }; faces.append(b);
    }
    for (const [k, name] of THROWS) { const b = el('button'); b.type = 'button'; b.innerHTML = `<img src="${throwIcon(k)}" alt="">`; b.setAttribute('aria-label', name); b.dataset.k = k; b.onclick = () => { const L = this.targets(); if (L.length === 1) this.toss(k, L[0]); else { this.pick = k; this.panel(); } }; $('funThrows').append(b); }
    for (const [k, name] of MOVES) { const b = el('button'); b.type = 'button'; b.textContent = name; b.onclick = () => { this.open(false); this.do({ a: 'move', k }); }; $('funMoves').append(b); }
    $('funBtn').append(face('laugh', 128)); $('funBtn').onclick = () => this.open(!this.shown); $('funClose').onclick = () => this.open(false); $('funMute').onclick = () => { on.mute(!on.muted()); if (on.muted()) this.clear(); this.panel(); };
    addEventListener('pointerdown', e => this.touch(e), true); addEventListener('pointermove', e => { if (this.glass && (e.buttons || e.pointerType === 'touch')) this.wipe(e.clientX, e.clientY); }, true);
    addEventListener('click', e => { if (this.swallow > performance.now()) { this.swallow = 0; e.stopPropagation(); e.preventDefault(); } }, true);
  }
  targets() { const me = this.on.me(); return this.on.players().map((p, i) => i).filter(i => i !== me && !this.on.players()[i].away); }
  open(on) { this.shown = on; $('fun').hidden = !on; this.pick = ''; if (on) this.panel(); }
  panel() {
    const P = this.on.players(), from = $('funFrom'), pic = (i, go, on) => { const b = el('button'); b.type = 'button'; b.innerHTML = `<img src="${this.on.face(i)}" alt="">`; b.append(P[i].name); if (on !== undefined) b.setAttribute('aria-pressed', on); b.onclick = go; return b; };
    from.hidden = !this.on.choose; if (this.on.choose) from.replaceChildren('From', ...P.map((p, i) => pic(i, () => { this.on.choose(i); this.panel(); }, i === this.on.me())));
    const who = $('funWho'); who.hidden = !this.pick; $('funThrows').hidden = !!this.pick; if (this.pick) who.replaceChildren(`${KIND[this.pick]} for`, ...this.targets().map(i => pic(i, () => this.toss(this.pick, i))));
    $('funMute').setAttribute('aria-pressed', this.on.muted()); $('funMute').textContent = this.on.muted() ? 'Turn these back on' : 'Turn these off on this phone';
  }
  wait() { return Math.max(0, REST - (performance.now() - this.last)); }
  toss(k, to) { if (this.wait() > 0) return; this.last = performance.now(); this.open(false); this.do({ a: 'throw', k, to, id: `${this.on.me()}-${++this.id}` }); }
  // Something this player does: show it here and tell the others.
  do(m) { m = { T: 'fun', i: this.on.me(), ...m }; this.show(m, true); this.on.send(m); }
  // Something another player did.
  got(m) { const n = this.on.players().length, ok = i => Number.isInteger(i) && i >= 0 && i < n; if (this.on.muted() || !ok(m.i) || m.to !== undefined && !ok(m.to)) return; this.show(m); }
  show(m, mine) {
    if (m.a === 'say' && WORDS[m.mood]) { this.bubble(m.i, m.mood, this.on.safe(this.on.me()) ? 0 : Math.max(0, Math.min(1, +m.big || 0)));   // small while this player is building
      this.on.act(m.i, 'feel', m.mood); this.on.sound('say-' + m.mood, +m.big || 0); }
    else if (m.a === 'move' && MOVE[m.k]) { this.on.act(m.i, 'play', m.k); this.on.sound('move-' + m.k); }
    else if (m.a === 'throw' && KIND[m.k] && this.flights.length < 12) { const img = el('img', 'thing'); img.src = throwIcon(m.k); img.alt = ''; $('funSky').append(img); this.flights.push({ ...m, img, t: 0, spin: rnd(-1, 1) < 0 ? -1 : 1, secs: FLY + (this.on.own(m.to) ? 0 : 0.25) }); this.on.act(m.i, 'play', 'smoke'); this.on.sound('toss'); }
    else if (m.a === 'catch') { const f = this.flights.find(f => f.id === m.id); if (!f) return; this.drop(f); this.on.act(f.to, 'play', 'cheer'); this.on.sound('catch'); this.show({ a: 'throw', k: f.k, i: f.to, to: f.i, id: f.id + 'b' }, mine); }
  }
  bubble(i, mood, big) {
    const b = el('div', 'bubble'), [x, y] = this.on.spot(i), size = 92 + big * Math.max(0, Math.min(innerWidth, innerHeight) * 0.75 - 92); b.append(face(mood, big > 0.3 ? 512 : 128)); const w = el('b'); w.textContent = WORDS[mood]; b.append(w); b.style.width = `${size}px`;
    b.style.left = `${Math.max(8, Math.min(innerWidth - size - 8, x - size / 2))}px`; b.style.top = `${Math.max(66, Math.min(innerHeight - size * 1.2 - 10, y - size * 1.25))}px`; b.dataset.i = i; for (const o of $('funSky').querySelectorAll(`.bubble[data-i="${i}"]`)) o.remove(); $('funSky').append(b); setTimeout(() => b.remove(), 1700 + big * 900);
  }
  drop(f) { f.img.remove(); this.flights = this.flights.filter(q => q !== f); }
  // Catching: a tap on the thing in the second half of its flight.
  touch(e) {
    if (this.parp) { this.parp = 0; this.on.sound('parp'); const [x, y] = [e.clientX, e.clientY], b = el('div', 'parp'); b.textContent = 'Parp!'; b.style.left = `${Math.min(innerWidth - 150, Math.max(10, x - 60))}px`; b.style.top = `${Math.max(70, y - 90)}px`; $('funSky').append(b); setTimeout(() => b.remove(), 1200); }
    if (this.glass) this.wipe(e.clientX, e.clientY, 1);
    for (const f of this.flights) if (this.on.own(f.to) && f.t > f.secs * 0.45 && Math.hypot(f.x - e.clientX, f.y - e.clientY) < 74) { this.swallow = performance.now() + 500; const m = { T: 'fun', a: 'catch', i: f.to, id: f.id }; this.show(m, true); this.on.send(m); return; }
  }
  land(f) {
    this.drop(f); const [x] = this.on.spot(f.to); this.on.act(f.to, 'hit', { k: f.k, way: x < innerWidth / 2 ? -1 : 1, mood: MOOD[f.k] || 'cry' }); this.on.sound('hit-' + f.k);
    if (!this.on.own(f.to) || this.on.safe(f.to)) return; if (f.k === 'cushion') this.parp = 1; else if (f.k !== 'glitter') this.splat(f.k);
  }

  // ---- on the glass ----
  splat(k) { const v = $('glass'), w = v.width = Math.round(innerWidth / 2), h = v.height = Math.round(innerHeight / 2), m = document.createElement('canvas'); m.width = w; m.height = h; const S = Array.from({ length: 26 }, () => [Math.random(), Math.random(), Math.random()]); this.glass = { k, t: 0, m, S, wiped: 0 }; v.hidden = false; }
  wipe(x, y, r = 1) { const g = this.glass; if (!g || g.k === 'chicken') return; const c = g.m.getContext('2d'); c.lineCap = 'round'; c.lineWidth = 58 * r; c.beginPath(); c.moveTo(...(g.at && performance.now() - g.when < 120 ? g.at : [x / 2, y / 2])); c.lineTo(x / 2, y / 2); c.stroke(); g.at = [x / 2, y / 2]; g.when = performance.now(); if (++g.wiped > 45) g.t = Math.max(g.t, CLEAR - 0.35); }
  wash() { this.glass = null; this.parp = 0; $('glass').hidden = true; }
  clear() { for (const f of [...this.flights]) this.drop(f); this.wash(); $('funSky').replaceChildren(); this.open(false); this.grow = null; $('funGrow').hidden = true; }
  frame(dt) {
    const w = this.wait(); if (this.shown) $('funThrows').classList.toggle('wait', w > 0);
    if (this.grow) { const u = Math.min(1, (performance.now() - this.grow.t) / 1400), g = $('funGrow'); if (u > 0.12) { g.hidden = false; g.style.width = `${92 + u * Math.max(0, Math.min(innerWidth, innerHeight) * 0.75 - 92)}px`; } }
    for (const f of [...this.flights]) { f.t += dt; const u = Math.min(1, f.t / f.secs), [x, y, s = 1] = this.on.spot(f.i), [X, Y, Z = 1] = this.on.spot(f.to); f.x = x + (X - x) * u; f.y = y + (Y - y) * u - Math.sin(u * Math.PI) * Math.min(130, innerHeight * 0.18); f.img.style.transform = `translate(${f.x - 34}px, ${f.y - 34}px) rotate(${f.spin * u * 620}deg) scale(${(s + (Z - s) * u) * (1 + Math.sin(u * Math.PI) * 0.5)})`; if (u >= 1) this.land(f); }
    const g = this.glass; if (g) { g.t += dt; const own = this.on.players().findIndex((p, i) => this.on.own(i) && this.on.safe(i)); if (g.t >= CLEAR || !this.on.choose && own >= 0) this.wash(); else { const c = $('glass').getContext('2d'); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, g.m.width, g.m.height); smear(c, g, g.m.width, g.m.height); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'destination-out'; c.drawImage(g.m, 0, 0); $('glass').style.opacity = Math.min(1, (CLEAR - g.t) / 0.4); } }
  }
}

// What a throw leaves on the glass, g.t seconds after it hit. S holds random numbers that stay the same for one splat.
function smear(c, g, w, h) {
  const { k, t, S } = g, q = Math.min(w, h), pop = Math.min(1, t * 9), run = Math.max(0, t - 0.25), dot = (x, y, r, col, sy = 1) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, Math.max(0, r), Math.max(0, r * sy), 0, 0, 7); c.fill(); }, drip = (x, y, r, len, col) => { c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = r * 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + len); c.stroke(); dot(x, y + len, r * 1.35, col, 1.15); };
  if (k === 'pie') { const slide = run * run * 9; for (const [col, dy, m] of [['#e9cf96', 5, 1.03], ['#fff6d6', 0, 1], ['#fffdf2', -6, 0.72]]) S.forEach(([a, b, r], i) => dot(w / 2 + (a - 0.5) * w * 0.86 * pop, h * 0.45 + (b - 0.5) * h * 0.62 * pop + slide * (0.4 + r) + dy, q * (0.13 + r * 0.13) * m * pop, col, 0.92)); S.slice(0, 7).forEach(([a, b, r]) => drip(w * (0.12 + a * 0.76), h * (0.55 + b * 0.12), 7 + r * 7, run * (18 + r * 40), '#fff6d6')); dot(w * 0.54, h * 0.38 + slide, q * 0.06, '#e8303f'); dot(w * 0.52, h * 0.37 + slide, q * 0.016, '#ffb3ba'); }
  if (k === 'tomato' || k === 'egg') { const col = k === 'egg' ? '#fffdf6' : '#e23b2c', dark = k === 'egg' ? '#efe6d2' : '#b92a20', X = w * 0.5, Y = h * 0.4; S.slice(0, 7).forEach(([a, b, r]) => drip(X + (a - 0.5) * q * 0.6, Y + q * 0.1, 6 + r * 9, run * (25 + b * 60), col)); for (const [p, d] of [[dark, 5], [col, 0]]) { c.fillStyle = p; c.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * 6.283, r = q * 0.31 * pop * (1 + 0.12 * Math.sin(a * 5 + S[0][0] * 6) + 0.06 * Math.sin(a * 9 + S[1][0] * 6)); c.lineTo(X + Math.cos(a) * r, Y + d + Math.sin(a) * r * 0.9); } c.fill(); } S.slice(8, 18).forEach(([a, b, r]) => dot(X + (a - 0.5) * w * 0.95 * pop, Y + (b - 0.5) * h * 0.6 * pop, 3 + r * 8, col)); if (k === 'tomato') S.slice(0, 14).forEach(([a, b]) => dot(X + (a - 0.5) * q * 0.42, Y + (b - 0.5) * q * 0.36, 3.4, '#ffd98a', 1.4)); else { drip(X + 6, Y, q * 0.05, run * 46, '#ffb400'); dot(X, Y + run * 5, q * 0.135 * pop, '#ffb400', 0.95); dot(X - q * 0.04, Y - q * 0.05 + run * 5, q * 0.035, '#ffe27a', 0.7); S.slice(18, 23).forEach(([a, b, r]) => { c.fillStyle = '#e8c9a0'; c.beginPath(); const x = X + (a - 0.5) * q * 0.9, y = Y + (b - 0.5) * q * 0.7 + run * 14; c.moveTo(x, y); c.lineTo(x + 14, y + 4 + r * 6); c.lineTo(x + 3, y + 15); c.fill(); }); } }
  if (k === 'balloon') S.forEach(([a, b, r], i) => { const x = w * (0.04 + a * 0.92), y = h * (0.06 + b * 0.8) + (r > 0.5 ? run * run * 16 * r : 0), s = (5 + r * 16) * pop; if (r > 0.5) drip(x, y - run * 26, 2.4, run * 26, 'rgba(120,200,245,.45)'); dot(x, y, s, 'rgba(70,165,235,.75)', 1.15); dot(x, y + s * 0.18, s * 0.78, 'rgba(160,220,255,.8)', 1.1); dot(x - s * 0.32, y - s * 0.35, s * 0.24, '#fff', 1.3); });
  const pic = (x, y, s, a, sx = 1) => { const i = smear.pics ??= {}; if (!i[k]) { i[k] = new Image(); i[k].src = throwIcon(k, 320); } if (!i[k].complete) return; c.save(); c.translate(x, y); c.rotate(a); c.scale(sx, 1); c.drawImage(i[k], -s / 2, -s / 2, s, s); c.restore(); };
  if (k === 'fish') { const y = h * 0.3 + run * run * h * 0.07; c.fillStyle = 'rgba(190,235,250,.55)'; c.beginPath(); c.roundRect(w / 2 - q * 0.26, h * 0.28, q * 0.52, y - h * 0.26, 20); c.fill(); pic(w / 2, y, q * 0.95 * (1.25 - 0.25 * pop), -1.15 + Math.sin(t * 16) * 0.1 * Math.exp(-t * 2)); }
  if (k === 'chicken') { const u = t / 0.95; if (u < 1) pic(w * (0.5 + u * u * 0.75), h * (0.42 - Math.sin(u * 2.6) * 0.16 + u * u * 0.5), q * (1.05 - u * 0.45), u * 7, t < 0.09 ? 0.7 : 1); else g.t = 9; }
  if (k === 'roll') { const L = Math.min(1, t / 0.8), n = 5; for (let i = 0; i < n; i++) { const u = Math.max(0, Math.min(1, L * n - i)); if (!u) break; const y0 = h * (0.08 + i * 0.17), y1 = y0 + h * 0.13, left = i % 2 === 0, x0 = left ? -20 : w + 20, x1 = x0 + (left ? 1 : -1) * (w + 40) * u, b = q * 0.085, sag = Math.sin(t * 5 + i) * 4; for (const [col, d] of [['#d9d2e6', 4], ['#ffffff', 0]]) { c.fillStyle = col; c.beginPath(); c.moveTo(x0, y0 - b + d); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 - b + sag + d, x1, y0 + (y1 - y0) * u - b + d); c.lineTo(x1, y0 + (y1 - y0) * u + b + d); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + b + sag + d, x0, y0 + b + d); c.fill(); } c.strokeStyle = '#d9d2e6'; c.lineWidth = 2; for (let s = 0.12; s < u; s += 0.17) { const x = x0 + (left ? 1 : -1) * (w + 40) * s, y = y0 + (y1 - y0) * s + sag * 0.7; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(x, y - b); c.lineTo(x, y + b); c.stroke(); } c.setLineDash([]); if (u < 1) pic(x1, y0 + (y1 - y0) * u, q * 0.34, t * 9); } }
  if (k === 'flowers') S.forEach(([a, b, r], i) => { const e = i % 4, x = e < 2 ? a * w : e === 2 ? r * w * 0.14 : w - r * w * 0.14, y = (e === 0 ? r * h * 0.12 : e === 1 ? h - r * h * 0.12 : b * h) + Math.sin(t * 2 + i) * 4, s = (9 + r * 12) * Math.min(1, t * 4 - i * 0.05); if (s <= 0) return; for (let j = 0; j < 5; j++) dot(x + Math.cos(j * 1.257 + t + i) * s * 0.7, y + Math.sin(j * 1.257 + t + i) * s * 0.7, s * 0.55, ['#ff5a8a', '#8f6be8', '#ff9b2f', '#ffffff'][i % 4]); dot(x, y, s * 0.42, '#ffd23e'); });
}
