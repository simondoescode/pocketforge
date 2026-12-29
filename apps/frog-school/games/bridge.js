// Bridge Builder: fit shapes into the gaps so a little car can get across.
import * as k from '../kit.js';
import { big } from '../kit.js';
import { car } from '../pictures.js';
const { box, circ, poly } = k.shapes, g = {};
// Paths are drawn in a square of 100 units, centred on 0.
const SHAPES = {
  circle: ['#e4695a', circ(0, 0, 46), 'It is round all the way. It has no corners.'],
  square: ['#4fa3d8', poly(-42, -42, 42, -42, 42, 42, -42, 42), 'It has four corners, and four sides the same.'],
  triangle: ['#f0a03c', poly(0, -46, 50, 42, -50, 42), 'It has three corners and three straight sides.'],
  rectangle: ['#62b86c', poly(-50, -27, 50, -27, 50, 27, -50, 27), 'It has two long sides and two short sides.'],
};
const HALVES = { square: [poly(-42, -42, 42, -42, -42, 42), poly(42, -42, 42, 42, -42, 42)], rectangle: [poly(-50, -27, 0, -27, 0, 27, -50, 27), poly(0, -27, 50, -27, 50, 27, 0, 27)] };
const NAMES = Object.keys(SHAPES), need = q => `The bridge has a gap. It needs a ${q}.`, which = 'Which shape fits the gap?', isA = q => `Yes! A ${q}. ${SHAPES[q][2]}`, notA = q => `That's a ${q}. ${SHAPES[q][2]} It doesn't fit.`, feel = q => `Look at the gap. ${SHAPES[q][2]}`;
const HALF = { square: 'triangles', rectangle: 'squares' };
const deck = () => { const s = k.stage; return { y: s.y + s.h * 0.42, l: s.x + s.w * 0.2, r: s.x + s.w * 0.8 }; };
const gapAt = i => { const d = deck(), n = g.gaps.length, w = (d.r - d.l) / n, s = Math.min(w / 124, k.stage.h * 0.36 / 100); return { x: d.l + w * (i + 0.5), y: d.y + 62 * s + 8, s }; };
async function drive() { k.play.engine(); g.car = 0; await k.move(g, { car: 1 }, 2, k.soft); k.play.horn(); k.confetti(); await k.say('Beep beep! The car is across. Thank you, builder!'); }
async function fill(i, want, tag) {
  let clean = true, q = tag || which;
  for (;;) {
    const v = await k.ask(q, { help: !clean, hint: () => k.slot(g.opts.findIndex(o => o && o.q === want), g.opts.length) }), o = g.opts[v], from = k.slot(v, g.opts.length), to = gapAt(i); g.fly = { q: o.q, x: from.x, y: from.y, s: from.r / 50 }; g.opts[v] = null; k.play.whoosh(); await k.move(g.fly, to, 0.45);
    if (o.q === want) { g.gaps[i].full = true; g.fly = null; k.play.ding(); k.stars(to.x, to.y); await k.say(isA(want)); return clean; }
    clean = false; k.play.wiggle(); g.shake = k.time; await k.say(notA(o.q)); await k.move(g.fly, { x: from.x, y: from.y, s: from.r / 50 }, 0.4); g.fly = null; g.opts[v] = o; await k.say(feel(want)); q = need(want);
  }
}
async function single(level) {
  const all = k.shuffle(NAMES), n = level < 1.6 ? 1 : 2, want = all.slice(0, n); let clean = true; Object.assign(g, { gaps: want.map(q => ({ q })), opts: k.shuffle(all.slice(0, level < 1.6 ? 3 : 4)).map(q => ({ q })), car: -0.02, fly: null, halves: false }); await k.wait(0.5); await k.say('The car can\'t get across. Let\'s mend the bridge!');
  for (let i = 0; i < n; i++) { g.now = i; clean = await fill(i, want[i], i ? 'What about the next gap?' : which) && clean; } g.now = -1; await drive(); return clean;
}
async function joined(level) {
  if (level < 1.6) return single(level); const q = k.pick(Object.keys(HALVES)); Object.assign(g, { gaps: [{ q, parts: [false, false] }], opts: k.shuffle([{ q, half: 0 }, { q, half: 1 }, { q: 'circle' }]), car: -0.02, fly: null, now: 0 }); let clean = true; await k.wait(0.5);
  const ask = `There is no ${q} left. Can you make one from two pieces?`; await k.say('The car can\'t get across. Let\'s mend the bridge!'); let line = ask;
  while (g.gaps[0].parts.includes(false)) {
    const v = await k.ask(line, { help: !clean, hint: () => k.slot(g.opts.findIndex(o => o && o.half !== undefined), 3) }), o = g.opts[v], from = k.slot(v, 3), to = gapAt(0); g.opts[v] = null; g.fly = { q: o.q, half: o.half, x: from.x, y: from.y, s: from.r / 50 }; k.play.whoosh(); await k.move(g.fly, to, 0.45);
    if (o.half === undefined) { clean = false; k.play.wiggle(); await k.say(notA('circle')); await k.move(g.fly, { x: from.x, y: from.y, s: from.r / 50 }, 0.4); g.opts[v] = o; } else { g.gaps[0].parts[o.half] = true; k.play.ding(); line = 'One more piece!'; } g.fly = null;
  }
  g.gaps[0].full = true; k.stars(gapAt(0).x, gapAt(0).y); k.play.cheer(); await k.say(`Two ${HALF[q]} make a ${q}!`); await drive(); return clean;
}
const solid = (c, q, half) => { const [col, path] = SHAPES[q]; k.paper(c, half ? k.mix(col, '#ffffff', 0.25) : col, half === undefined ? path : HALVES[q][half], { shadow: 3 }); };
export default {
  id: 'bridge', name: 'Bridge Builder', host: 'blink', color: '#8a7ac8', rounds: 4, about: 'Naming shapes, talking about sides and corners, and joining shapes to make new ones.',
  chat: ['Can you find something round?', 'What could you build with boxes?'],
  emblem(c) { [['triangle', -26, 14, 0.5], ['square', 26, 14, 0.5], ['circle', 0, -26, 0.42]].forEach(([q, x, y, s]) => { c.save(); c.translate(x, y); c.scale(s, s); solid(c, q); c.restore(); }); },
  round: (i, level) => [single, single, joined, single][i](level),
  draw() {
    const c = k.c, s = k.stage, d = deck(); if (!g.gaps) return; const low = s.y + s.h, G = gapAt(0), deep = G.y + 60 * G.s;
    c.fillStyle = '#4fb4e0'; c.fillRect(s.x, deep, s.w, low - deep + 40); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 4; c.lineCap = 'round'; for (let r = 0; r < 4; r++) for (let x = -40; x < s.w; x += 90) { const X = s.x + ((x + r * 37 + k.time * 14) % (s.w + 80)) - 40, Y = deep + 20 + r * 24; if (Y < low) { c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + 14, Y - 7, X + 28, Y); c.stroke(); } }
    for (const [x, w] of [[s.x - 20, d.l - s.x + 26], [d.r - 6, s.x + s.w - d.r + 30]]) { k.paper(c, '#8fc862', box(x, d.y, w, low - d.y + 40, 14)); k.paper(c, '#a97848', box(x, d.y + 20, w, low - d.y + 40, 6), { shadow: 0 }); }
    k.paper(c, '#d9c8b0', box(d.l - 6, d.y + 6, d.r - d.l + 12, deep - d.y, 6)); c.strokeStyle = 'rgba(110,80,60,.22)'; c.lineWidth = 2; for (let y = d.y + 30; y < deep; y += 24) { c.beginPath(); c.moveTo(d.l, y); c.lineTo(d.r, y); c.stroke(); }
    k.paper(c, '#6f6480', box(s.x - 10, d.y - 6, s.w + 20, 16, 5));
    g.gaps.forEach((q, i) => { const p = gapAt(i), jig = i === g.now && k.time - g.shake < 0.4 ? Math.sin(k.time * 50) * 3 : 0; k.at(p.x + jig, p.y, p.s, c => { c.beginPath(); SHAPES[q.q][1](c); c.fillStyle = '#5a4a72'; c.fill(); c.strokeStyle = i === g.now ? '#fff3a0' : '#fff8ea'; c.lineWidth = i === g.now ? 6 : 4; c.setLineDash([10, 8]); c.stroke(); c.setLineDash([]); if (q.full && !q.parts) solid(c, q.q); q.parts?.forEach((on, h) => { if (on) solid(c, q.q, h); }); }); });
    const cs = Math.min(0.85 * k.z, s.h / 330), cx = s.x + 50 * cs + (s.w - 100 * cs) * k.clamp(g.car, 0, 1); k.at(cx, d.y - 6 - 38 * cs - Math.abs(Math.sin(k.time * 12)) * (g.car > 0 && g.car < 1 ? 3 : 0.8), cs, c => { k.friend('blink', -6, -40, 0.26, { feet: false, arms: false, key: 'driver', happy: g.car > 0, mouth: k.mouth() }); car(c); });
    k.trayBack(); g.opts.forEach((o, i) => { if (!o) return; const t = k.slot(i, g.opts.length); k.thing('s' + i + o.q + (o.half ?? ''), t.x, t.y, t.r, c => k.at(0, 0, t.r / 58, c => solid(c, o.q, o.half)), { tap: () => k.answer(i), drop: (x, y) => { if (y < s.y + s.h && x < s.x + s.w) k.answer(i); } }); });
    if (g.fly) k.at(g.fly.x, g.fly.y, g.fly.s, c => solid(c, g.fly.q, g.fly.half));
  },
  lines: () => NAMES.flatMap(q => [need(q), isA(q), notA(q), feel(q)]).concat(which, 'What about the next gap?', 'One more piece!', 'The car can\'t get across. Let\'s mend the bridge!', 'Beep beep! The car is across. Thank you, builder!', Object.keys(HALVES).flatMap(q => [`There is no ${q} left. Can you make one from two pieces?`, `Two ${HALF[q]} make a ${q}!`]))
};
