// Odd Sock Out: say a pattern, carry it on, spot the mistake, and make one.
import * as k from '../kit.js';
import { big } from '../kit.js';
import { sock, PATTERNS } from '../pictures.js';
const { circ, box, poly } = k.shapes, KINDS = Object.keys(PATTERNS), N = 6, g = {};
const spot = i => { const s = k.stage, m = s.w * 0.92, step = m / N, x = s.x + s.w / 2 + (i - (N - 1) / 2) * step, u = (i + 0.5) / N; return { x, y: s.y + s.h * 0.4 + Math.sin(u * Math.PI) * s.h * 0.09, s: Math.min(step / 92, s.h / 260) }; };
async function chant(upto = N) { for (let i = 0; i < upto; i++) { g.lit = i; k.play.drop(i % 2 ? 2 : 0); await k.say(big(g.line[i]) + '.', 0); } g.lit = -1; }
const two = () => k.shuffle(KINDS).slice(0, 2), fresh = (line, extra) => { Object.assign(g, { line, lit: -1, opts: [], bird: null, no: [], pop: line.map(() => 0), ...extra }); line.forEach((_, i) => { g.pop[i] = -i * 0.12; }); g.t = k.time; k.play.whoosh(); };

async function next(level) {
  const [a, b] = two(), unit = level > 2.4 && Math.random() < 0.5 ? [a, a, b] : [a, b], full = Array.from({ length: N }, (_, i) => unit[i % unit.length]); let clean = true;
  const rest = KINDS.filter(q => q !== a && q !== b); fresh([...full.slice(0, 5), null], { opts: k.shuffle(level < 1.6 ? [a, b] : [a, b, rest[0]]), kind: 'next' }); const good = full[5];
  await k.wait(0.8); await k.say('Look at the socks. Say the pattern with me.'); await chant(5);
  let q = 'What comes next?';
  for (;;) {
    const v = await k.ask(q, { help: !clean, hint: () => k.slot(g.opts.indexOf(good), g.opts.length) }); g.line[5] = v; k.play.pop(); await k.wait(0.35);
    if (v === good) break; clean = false; k.play.wiggle(); await k.say(`${big(v)}? Let's hear it.`); await chant(6); await k.say('That doesn\'t fit the pattern. Let\'s try again.'); g.line[5] = null; await chant(5); q = 'What comes next?';
  }
  k.play.cheer(); await k.say('Yes! Listen.'); await chant(); k.confetti(); await k.say('That\'s a pattern!'); return clean;
}
async function odd(level) {
  const [a, b] = two(), line = Array.from({ length: N }, (_, i) => i % 2 ? b : a), i = 1 + Math.floor(Math.random() * 4), right = line[i], rest = KINDS.filter(q => q !== a && q !== b); let clean = true;
  fresh([...line], { kind: 'odd' }); await k.wait(0.8); await chant(); const from = spot(i); g.bird = { x: k.W + 60, y: from.y - 80, i: -1 }; k.play.peck();
  await k.say('Oh no! Here comes the cheeky bird.'); await k.move(g.bird, { x: from.x, y: from.y - 40 * from.s }, 0.9); g.line[i] = level < 1.7 ? rest[0] : right === a ? b : a; k.play.whoosh(); g.pop[i] = k.time - g.t; k.stars(from.x, from.y); await k.move(g.bird, { x: k.stage.x + 40, y: k.stage.y + k.stage.h * 0.18 }, 0.9);
  for (;;) {
    const v = await k.ask('The bird swapped a sock! Which sock is wrong? Tap it.', { help: !clean, hint: () => spot(i) }); if (v === i) break;
    clean = false; k.play.wiggle(); await k.say(`${big(g.line[v])} is in the right place. Let's say the pattern.`); await chant();
  }
  k.play.ding(); g.line[i] = right; g.pop[i] = k.time - g.t; k.stars(from.x, from.y); await k.say('You found it! Now it\'s fixed.'); await chant(); k.confetti(); await k.say('That\'s a pattern!'); return clean;
}
async function make() {
  const [a, b] = two(); fresh(Array(N).fill(null), { opts: [a, b], kind: 'make' }); let q = 'Now make your own pattern. Hang up the socks!';
  for (let i = 0; i < N; i++) { g.line[i] = await k.ask(i ? '' : q, { hint: () => k.slot(i % 2, 2) }); g.pop[i] = k.time - g.t; k.play.pop(); await k.wait(0.2); }
  g.opts = []; await chant(); const l = g.line, fits = [2, 3].some(p => l.every((v, i) => v === l[i % p])) && new Set(l).size > 1;
  if (fits) { k.play.cheer(); k.confetti(); await k.say('You made a pattern! It goes again and again.'); return true; }
  await k.say(new Set(l).size === 1 ? 'They are all the same! A pattern can take turns, like this.' : 'What a lovely jumble! A pattern takes turns, like this.'); g.line = Array.from({ length: N }, (_, i) => i % 2 ? b : a); k.play.whoosh(); await chant(); await k.say('That\'s a pattern!'); return true;
}
function bird(c) { k.paper(c, '#4f7fc4', c => { c.moveTo(-34, 4); c.lineTo(-58, -8); c.lineTo(-54, 14); c.closePath(); }); k.paper(c, '#5f94dc', c => { c.ellipse(0, 0, 38, 28, 0, 0, k.TAU); }); k.paper(c, '#f0a03c', poly(34, -8, 54, 0, 34, 7)); k.paper(c, '#fff', circ(18, -8, 9), { shadow: 0 }); c.fillStyle = '#33233c'; c.beginPath(); c.arc(21, -8, 5, 0, k.TAU); c.fill(); c.save(); c.translate(-6, 0); c.rotate(Math.sin(k.time * 16) * (g.bird?.y < k.stage.y + k.stage.h * 0.19 ? 0 : 0.6)); k.paper(c, '#3f6bb0', c => { c.ellipse(-8, 4, 22, 13, 0.3, 0, k.TAU); }); c.restore(); k.c.strokeStyle = '#e89a2c'; }
export default {
  id: 'socks', name: 'Odd Sock Out', host: 'lint', color: '#f0a03c', rounds: 5, about: 'Repeating patterns: saying them, carrying them on, spotting a mistake and making new ones.',
  chat: ['Can you see a pattern on somebody\'s clothes?', 'Can you make a pattern with your shoes and socks?'],
  emblem(c) { ['stripy', 'spotty', 'stripy'].forEach((q, i) => { c.save(); c.translate(-36 + i * 34, 2 + (i % 2) * 5); c.scale(0.52, 0.52); sock(c, q); c.restore(); }); },
  round: (i, level) => [next, odd, next, odd, make][i](level),
  draw() {
    const c = k.c, s = k.stage; if (!g.line) return; const a = spot(0), h = s.y + s.h; const up = 52 * a.s, y0 = a.y - up - 20;
    for (const x of [s.x + 12, s.x + s.w - 12]) k.paper(c, '#a87848', box(x - 7, y0 - 24, 14, h - y0 + 10, 5)); c.strokeStyle = '#fff8ea'; c.lineWidth = 4; c.beginPath(); c.moveTo(s.x + 12, y0 - 6); for (let i = 0; i < N; i++) { const q = spot(i); c.lineTo(q.x, q.y - up - 2); } c.lineTo(s.x + s.w - 12, y0 - 6); c.stroke();
    const low = spot(2).y + 58 * a.s, hs = Math.min(0.78 * a.s, (h - low) / 200); k.friend('lint', s.x + s.w * 0.5, h - 96 * hs, hs, { mouth: k.mouth(), key: 'host', look: g.lit >= 0 ? (g.lit - 2.5) / 2.5 : 0, down: -0.6, wave: false });
    g.line.forEach((q, i) => {
      const p = spot(i), lit = g.lit === i, u = k.clamp((k.time - g.t - g.pop[i]) / 0.35, 0.01, 1);
      if (!q) { c.strokeStyle = 'rgba(255,248,234,.95)'; c.lineWidth = 4; c.setLineDash([9, 8]); c.beginPath(); c.roundRect(p.x - 32 * p.s, p.y - 50 * p.s, 64 * p.s, 98 * p.s, 14); c.stroke(); c.setLineDash([]); }
      else k.at(p.x, p.y, p.s * (lit ? 1.2 : 1) * k.boing(u), c => sock(c, q), Math.sin(k.time * 1.6 + i) * 0.05);
      k.paper(c, '#ffd27a', box(p.x - 5, p.y - up - 13, 10, 24, 4), { shadow: 1 });
      if (g.kind === 'odd') k.hit(p.x, p.y, 46 * p.s, () => { if (k.answer(i)) k.play.tap(); }, 'peg' + i);
    });
    if (g.bird) k.at(g.bird.x, g.bird.y, 0.8 * k.z, bird);
    if (g.opts.length || g.kind === 'next') k.trayBack(); g.opts.forEach((q, i) => { const t = k.slot(i, g.opts.length); k.thing('o' + i + q, t.x, t.y, t.r, c => { k.paper(c, '#ffffff', circ(0, 0, t.r * 0.96)); k.at(0, 0, t.r / 72, c => sock(c, q)); }, { tap: () => k.answer(q), drop: (x, y) => { if (y < s.y + s.h && x < s.x + s.w) k.answer(q); } }); });
  },
  lines: () => KINDS.flatMap(q => [big(q) + '.', `${big(q)}? Let's hear it.`, `${big(q)} is in the right place. Let's say the pattern.`]).concat('Look at the socks. Say the pattern with me.', 'What comes next?', 'That doesn\'t fit the pattern. Let\'s try again.', 'Yes! Listen.', 'That\'s a pattern!', 'Oh no! Here comes the cheeky bird.', 'The bird swapped a sock! Which sock is wrong? Tap it.', 'You found it! Now it\'s fixed.', 'Now make your own pattern. Hang up the socks!', 'You made a pattern! It goes again and again.', 'They are all the same! A pattern can take turns, like this.', 'What a lovely jumble! A pattern takes turns, like this.')
};
