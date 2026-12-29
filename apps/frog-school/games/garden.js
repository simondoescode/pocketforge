// First, Then Garden: help something grow, then put its pictures in order.
import * as k from '../kit.js';
import { big } from '../kit.js';
import { LIFE } from '../pictures.js';
const { box, circ } = k.shapes, g = {}, ORD = ['first', 'then', 'next', 'last'], nm = (id, i) => LIFE[id].steps[i][1];
const start = { sunflower: 'Let\'s grow a sunflower. First, tap the seed to plant it.', butterfly: 'Look, a tiny egg on a leaf. Tap it and see.', hen: 'Look, an egg in a nest. Tap it and see.' };
const STEP = { sunflower: ['Now it needs water. Tap the watering can.', 'Next, it needs sunshine. Tap the cloud to move it.'], butterfly: ['A caterpillar! It is hungry. Tap the leaf to feed it.', 'It made a chrysalis. Shh! Tap to see what comes out.'], hen: ['Crack, crack! Tap the egg to help.', 'A fluffy chick! Tap the seeds to feed it.'] };
const END = { sunflower: 'It grew into a big yellow sunflower!', butterfly: 'It turned into a butterfly!', hen: 'The chick grew into a hen!' };
const yes = (id, v, i, n) => `${i === 0 ? 'First' : i === n - 1 ? 'Last' : i === 1 ? 'Then' : 'Next'}, ${nm(id, v)}.`, no = (id, i) => `Not yet. ${big(nm(id, i))} comes later.`;
const main = () => { const s = k.stage; return { x: s.x + s.w / 2, y: s.y + s.h * 0.56, s: Math.min(s.w / 210, s.h / 190) }; };
const tool = () => ({ x: k.tray.x + k.tray.w / 2, y: k.tray.y + k.tray.h / 2, r: Math.min(k.tray.w, k.tray.h) * 0.36 });
async function grow(id) {
  const plant = id === 'sunflower'; Object.assign(g, { id, kind: 'grow', step: 0, pop: 1, cloud: 0, tool: null, wet: 0, sun: plant ? 0 : 1, sink: 0 }); await k.wait(0.5);
  await k.ask(start[id], { hint: main }); k.play.plop(); if (plant) { await k.move(g, { sink: 1 }, 0.5); g.tool = 'can'; await k.ask(STEP[id][0], { hint: tool }); g.wet = 1; k.play.water(); await k.wait(0.9); g.sink = 0; await turnTo(1); g.wet = 0; g.tool = null; await k.ask(STEP[id][1], { hint: () => ({ x: cloudAt().x, y: cloudAt().y }) }); k.play.whoosh(); await k.move(g, { cloud: 1, sun: 1 }, 1); await turnTo(2); await k.wait(0.5); await turnTo(3); }
  else { await turnTo(1); g.tool = id === 'butterfly' ? 'leaf' : null; await k.ask(STEP[id][0], { hint: id === 'butterfly' ? tool : main }); k.play.chomp(); await k.wait(0.4); await turnTo(2); g.tool = id === 'hen' ? 'seeds' : null; await k.ask(STEP[id][1], { hint: id === 'hen' ? tool : main }); if (id === 'hen') k.play.peck(); await k.wait(0.4); await turnTo(3); }
  g.tool = null; k.play.cheer(); k.confetti(); await k.say(END[id]); await k.wait(0.3);
}
async function turnTo(i) { await k.move(g, { pop: 0.05 }, 0.2); g.step = i; k.play.stretch(); const m = main(); k.stars(m.x, m.y); await k.move(g, { pop: 1 }, 0.5, k.boing); await k.wait(0.3); }
async function order(id, level) {
  const n = level < 1.6 ? 3 : 4, set = n === 3 ? [0, id === 'hen' ? 2 : 1, 3] : [0, 1, 2, 3]; let clean = true; Object.assign(g, { kind: 'order', set, done: [], opts: k.shuffle(set) }); while (g.opts.every((v, i) => v === set[i])) g.opts = k.shuffle(set); await k.say('Now put the pictures in order.');
  while (g.done.length < n) {
    const i = g.done.length, q = i === 0 ? 'What comes first?' : i === n - 1 ? 'What comes last?' : 'What comes next?'; const v = await k.ask(q, { help: !clean, hint: () => k.slot(g.opts.indexOf(set[i]), n) });
    if (v !== set[i]) { clean = false; k.play.wiggle(); await k.say(no(id, v)); continue; } g.opts[g.opts.indexOf(v)] = null; g.done.push(v); k.play.drop(i * 2); await k.say(yes(id, v, i, n));
  }
  k.play.cheer(); k.confetti(); await k.say('That\'s the whole story! Well done.'); await k.wait(0.4); return clean;
}
const cloudAt = () => { const s = k.stage; const p = sunAt(); return { x: p.x - 6 + s.w * 0.5 * (g.cloud || 0), y: p.y + 4 }; };
// The sun sits where the scenery has it, unless the tray covers that.
const sunAt = () => { const s = k.stage; return k.wide ? { x: s.x + s.w * 0.8, y: s.y + 50 * k.z } : { x: k.W * 0.8, y: k.H * 0.2 }; };
const cell = i => { const s = k.stage, n = g.set.length, cols = !k.wide && n === 4 ? 2 : n, rows = Math.ceil(n / cols), w = s.w / cols, h = s.h / rows, r = Math.min(w, h) / 2 - 12; return { x: s.x + w * (i % cols + 0.5), y: s.y + h * (Math.floor(i / cols) + 0.5), r }; };
const tools = {
  can(c) { k.paper(c, '#4f8fc4', k.shapes.poly(-22, -6, -50, -30, -44, -36, -16, -16)); c.strokeStyle = '#356a98'; c.lineWidth = 7; c.beginPath(); c.arc(24, 4, 22, -1.4, 1.5); c.stroke(); k.paper(c, '#5fa6dc', box(-24, -18, 50, 50, 8)); k.paper(c, '#4f8fc4', box(-54, -40, 16, 10, 3)); },
  leaf(c) { k.paper(c, '#6fb858', k.shapes.leaf(-46, 20, 98, 36, -0.4)); c.strokeStyle = '#b4e49a'; c.lineWidth = 3; c.beginPath(); c.moveTo(-40, 17); c.lineTo(36, -14); c.stroke(); },
  seeds(c) { k.paper(c, '#d99a5c', c => { c.ellipse(0, 14, 46, 22, 0, 0, k.TAU); }); for (let i = 0; i < 14; i++) k.paper(c, i % 2 ? '#ffe07a' : '#f0c050', circ(-28 + (i * 23) % 58, 2 + (i * 7) % 14, 6), { shadow: 1 }); }
};
export default {
  id: 'garden', name: 'First, Then Garden', host: 'bramble', color: '#7cb84a', rounds: 3, about: 'How plants and animals grow, and the words first, then and last.',
  chat: ['What did you do first today?', 'What could you plant in a pot?'],
  emblem(c) { c.save(); c.scale(0.98, 0.98); LIFE.sunflower.steps[3][2](c); c.restore(); },
  async round(i, level) { const id = ['sunflower', 'butterfly', 'hen'][i]; await grow(id); return order(id, level); },
  draw() {
    const c = k.c, s = k.stage; if (!g.id) return; const st = LIFE[g.id].steps, m = main();
    if (g.kind === 'grow') {
      if (g.id === 'sunflower') { const q = cloudAt(), p = sunAt(); k.at(p.x, p.y, (0.8 + 0.3 * g.sun) * k.z, c => { c.save(); c.rotate(k.time * 0.2); for (let i = 0; i < 10; i++) { c.rotate(k.TAU / 10); k.paper(c, '#ffb93a', k.shapes.poly(-6, -34, 0, -48, 6, -34), { shadow: 0 }); } c.restore(); k.paper(c, '#ffd95a', circ(0, 0, 30)); });
        if (g.cloud < 1) { k.at(q.x, q.y, k.z, c => k.paper(c, '#e4ecf6', c => { circ(-34, 8, 26)(c); circ(0, -8, 34)(c); circ(36, 8, 26)(c); circ(0, 14, 26)(c); }, { edge: 0 })); if (g.step === 1) k.hit(q.x, q.y, 66 * k.z, () => k.answer('sun'), 'cloud'); } }
      const land = () => { const gy = m.y + (g.id === 'hen' ? 40 : 30) * m.s; k.paper(c, g.id === 'sunflower' ? '#a8703f' : '#7cc05c', c => { c.moveTo(s.x - 20, gy + 46 * m.s); c.quadraticCurveTo(m.x, gy - 34 * m.s, k.W + 20, gy + 46 * m.s); c.lineTo(k.W + 20, k.H + 40); c.lineTo(s.x - 20, k.H + 40); c.closePath(); }, { shadow: 0 }); }; if (g.id !== 'sunflower') land();
      k.at(m.x, m.y + 42 * m.s, m.s * g.pop, c => { c.translate(0, -42 + 44 * g.sink); st[g.step][2](c); }); if (g.id === 'sunflower') land();
      k.hit(m.x, m.y, 60 * m.s, () => { if (g.tool || (g.id === 'sunflower' && g.step === 1)) return k.play.wiggle(); k.answer('main'); }, 'main'); if (g.tool || (k.wide && g.id === 'sunflower')) k.trayBack();
      if (g.tool) { const t = tool(); if (g.wet) { k.at(m.x + 66 * m.s, m.y - 62 * m.s, m.s * 0.8, tools.can, -0.5); if (Math.random() < 0.5) k.burst(m.x + 26 * m.s, m.y - 50 * m.s, 1, () => ({ vx: k.rnd(-30, 10), vy: 40, g: 500, life: 0.5, color: '#58b4ea', s: 5, vr: 0 })); } else k.button(t.x, t.y, t.r, '#fff8ea', r => k.at(0, 0, r / 72, tools[g.tool]), () => { if (k.answer('tool')) k.play.pop(); }, { key: 'tool' + g.tool, pulse: 1 }); }
      return;
    }
    g.set.forEach((q, i) => { const p = cell(i), on = g.done.length > i; k.paper(c, on ? '#fffdf6' : 'rgba(255,255,255,.4)', box(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2, 18), { shadow: on ? 3 : 0, edge: 0 }); if (on) k.at(p.x, p.y, p.r / 62, st[q][2]); else { c.strokeStyle = i === g.done.length ? '#fff' : 'rgba(255,255,255,.7)'; c.lineWidth = i === g.done.length ? 6 : 3; c.setLineDash([10, 9]); c.beginPath(); c.roundRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2, 18); c.stroke(); c.setLineDash([]); k.text(String(i + 1), p.x, p.y, p.r * 0.7, 'rgba(255,255,255,.9)'); } });
    k.trayBack(); g.opts.forEach((q, i) => { if (q === null) return; const t = k.slot(i, g.opts.length); k.thing('g' + q, t.x, t.y, t.r, c => { k.paper(c, '#ffffff', box(-t.r * 0.94, -t.r * 0.94, t.r * 1.88, t.r * 1.88, 16)); k.at(0, 0, t.r / 66, st[q][2]); }, { tap: () => k.answer(q), drop: (x, y) => { if (y < s.y + s.h && x < s.x + s.w) k.answer(q); } }); });
  },
  lines: () => Object.keys(LIFE).flatMap(id => [start[id], ...STEP[id], END[id], ...[0, 1, 2, 3].flatMap(i => [no(id, i), yes(id, i, i, 4)]), yes(id, id === 'hen' ? 2 : 1, 1, 3)]).concat('Now put the pictures in order.', 'What comes first?', 'What comes next?', 'What comes last?', 'That\'s the whole story! Well done.')
};
