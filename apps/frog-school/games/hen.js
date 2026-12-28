// Where's Hen? In, on, under, behind, in front of and next to, heard without any pointing.
import * as k from '../kit.js';
import { big } from '../kit.js';
import { hen, mouse, tree } from '../pictures.js';
const { box, poly, circ } = k.shapes, g = {};
// Where each place is, measured from the thing it belongs to. `back` ones are drawn before the thing.
const SPOTS = { 'on the table': ['table', 0, -74, 0], 'under the table': ['table', 0, 20, 1], 'in the box': ['box', 0, -30, 1], 'next to the box': ['box', 82, 14, 0], 'behind the tree': ['tree', 34, 2, 1], 'in front of the tree': ['tree', -6, 58, 0], 'behind the shed': ['shed', -58, -4, 1], 'in front of the shed': ['shed', 18, 62, 0], 'on the shed': ['shed', 0, -118, 0] };
const MEANS = { on: 'On means it is sitting on top.', under: 'Under means it is down below.', in: 'In means it is inside.', behind: 'Behind means it is hiding at the back.', 'in front of': 'In front of means nothing is hiding it.', 'next to': 'Next to means it is right beside.' };
const prep = p => p.replace(/ the \w+$/, '');
const SETS = [['on the table', 'under the table', 'in the box'], ['on the table', 'under the table', 'behind the tree', 'in front of the tree'], ['in the box', 'next to the box', 'behind the shed', 'in front of the shed'], ['behind the tree', 'in front of the tree', 'on the shed', 'behind the shed']];
const things = set => [...new Set(set.map(p => SPOTS[p][0]))];
function where(name) { const s = k.stage, t = things(g.set), i = t.indexOf(name), sc = Math.min(s.w / (t.length * 196), s.h / 300); return { x: s.x + s.w * (i + 0.5) / t.length, y: s.y + s.h * 0.62, s: sc }; }
const spotAt = p => { const [n, x, y] = SPOTS[p], q = where(n); return { x: q.x + x * q.s, y: q.y + y * q.s, s: q.s }; };
const ani = { hen, mouse }, find = p => `Which hen is ${p}?`, put = (a, p) => `Put ${a} ${p}.`, thatIs = p => `That's ${p}.`, there = (a, p) => `${big(a)} is ${p}!`;
const first = (p, q) => `First, put the hen ${p}. Then, put the mouse ${q}.`;
const setFor = level => k.pick(level < 1.6 ? SETS.slice(0, 1) : level < 2.3 ? SETS.slice(0, 3) : SETS.slice(1));

async function which(level) {
  const set = setFor(level), p = k.pick(set.filter(q => q !== g.was)); g.was = p; let clean = true; Object.assign(g, { kind: 'find', set, at: Object.fromEntries(set.map(q => [q, 'hen'])), hands: [], glow: null });
  await k.wait(0.6);
  for (;;) { const v = await k.ask(find(p), { help: !clean, hint: () => spotAt(p) }); g.glow = v; if (v === p) break; clean = false; k.play.wiggle(); await k.say(thatIs(v)); await k.say(MEANS[prep(p)]); g.glow = null; }
  k.play.peck(); const q = spotAt(p); k.stars(q.x, q.y); await k.say(there('hen', p)); k.confetti(); await k.wait(0.5); return clean;
}
async function place(level) {
  const set = setFor(level), p = k.pick(set.filter(q => q !== g.was)); g.was = p; Object.assign(g, { kind: 'put', set, at: {}, hands: ['hen'], glow: null }); await k.wait(0.4); return drop('the hen', 'hen', p, put('the hen', p));
}
async function drop(name, id, p, q) {
  let clean = true;
  for (;;) { const v = await k.ask(q, { help: !clean, hint: () => spotAt(p) }); g.hands = g.hands.filter(x => x !== v.id); g.at[v.p] = v.id; k.play.pop(); await k.wait(0.3);
    if (v.p === p && v.id === id) { k.play.peck(); const s = spotAt(p); k.stars(s.x, s.y); await k.say(there(name, p)); if (!g.hands.length) k.confetti(); await k.wait(0.3); return clean; }
    clean = false; k.play.wiggle(); if (v.id !== id) await k.say(`That's the ${v.id}. Find ${name} first.`); else { await k.say(thatIs(v.p)); await k.say(MEANS[prep(p)]); } delete g.at[v.p]; g.hands.push(v.id); q = put(name, p); }
}
async function both(level) {
  if (level < 1.6) return place(level); const set = setFor(level), [p, q] = k.shuffle(set); Object.assign(g, { kind: 'put', set, at: {}, hands: ['hen', 'mouse'], glow: null }); await k.wait(0.4);
  const a = await drop('the hen', 'hen', p, first(p, q)), b = await drop('the mouse', 'mouse', q, put('the mouse', q)); return a && b;
}
const draws = {
  table(c) { for (const x of [-62, 50]) k.paper(c, '#a8683c', box(x, -40, 13, 88, 4)); k.paper(c, '#cf8c52', box(-78, -50, 156, 18, 7)); },
  box(c) { k.paper(c, '#d9a35c', poly(-46, -12, 46, -12, 40, 48, -40, 48)); k.paper(c, '#b67f3e', box(-50, -18, 100, 14, 4)); c.fillStyle = '#e4504a'; c.beginPath(); c.arc(0, 20, 11, 0, k.TAU); c.fill(); },
  tree(c) { c.save(); c.translate(0, -44); c.scale(1.9, 1.9); tree(c); c.restore(); },
  shed(c) { k.paper(c, '#c4604a', box(-56, -52, 112, 100, 4)); for (let x = -40; x < 56; x += 18) { c.strokeStyle = 'rgba(90,30,30,.2)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, -50); c.lineTo(x, 46); c.stroke(); } k.paper(c, '#6d5a78', poly(-70, -46, -40, -88, 40, -88, 70, -46)); k.paper(c, '#fff3d8', box(-18, -14, 38, 62, 4)); }
};
draws.box.behind = c => k.paper(c, '#8a5c2c', c => { c.ellipse(0, -14, 46, 10, 0, 0, k.TAU); }, { shadow: 0 });
// Rings show where somebody can go. A ring behind something is partly hidden by it, as the hen would be.
function ring(p) { if (g.kind !== 'put' || !k.isAsking() || g.at[p]) return; const c = k.c, q = spotAt(p); c.fillStyle = 'rgba(255,255,255,.28)'; c.strokeStyle = `rgba(255,255,255,${0.75 + 0.25 * Math.sin(k.time * 4)})`; c.lineWidth = k.drag() || g.held ? 6 : 4; c.setLineDash([9, 8]); c.beginPath(); c.arc(q.x, q.y, 35 * q.s, 0, k.TAU); c.fill(); c.stroke(); c.setLineDash([]); }
function pet(p) { const id = g.at[p]; if (!id) return; const q = spotAt(p), bob = g.glow === p ? Math.abs(Math.sin(k.time * 7)) * 8 : Math.abs(Math.sin(k.time * 1.7 + q.x)) * 2; k.at(q.x, q.y - bob, q.s * 0.82, c => ani[id](c)); }
export default {
  id: 'hen', name: 'Where\'s Hen?', host: 'bramble', color: '#5fae62', rounds: 5, about: 'Position words such as under and behind, and following instructions with two parts.',
  chat: ['What is under your chair?', 'Can you stand behind somebody?'],
  emblem(c) { c.save(); c.translate(0, 8); c.scale(0.72, 0.72); draws.box.behind(c); c.save(); c.translate(0, -34); c.scale(0.9, 0.9); hen(c); c.restore(); draws.box(c); c.restore(); },
  round: (i, level) => [which, place, which, place, both][i](level),
  draw() {
    const c = k.c, s = k.stage; if (!g.set) return; if (g.kind !== 'find') k.trayBack();
    for (const n of things(g.set)) { const q = where(n), mine = g.set.filter(p => SPOTS[p][0] === n); k.shadow(q.x, q.y + 48 * q.s, 84 * q.s); if (draws[n].behind) k.at(q.x, q.y, q.s, draws[n].behind); for (const back of [1, 0]) { mine.filter(p => SPOTS[p][3] === back).forEach(p => { ring(p); pet(p); }); if (back) k.at(q.x, q.y, q.s, draws[n]); } }
    if (g.kind === 'find') g.set.forEach(p => { const q = spotAt(p); k.hit(q.x, q.y, 46 * q.s, () => { if (k.answer(p)) k.play.tap(); }, p); });
    else {
      const on = k.isAsking(); if (on) g.set.forEach(p => { if (g.at[p]) return; const q = spotAt(p); k.hit(q.x, q.y, 44 * q.s, () => { const id = g.held || g.hands[0]; if (id) { g.held = null; k.answer({ p, id }); } }, p); });
      g.hands.forEach((id, i) => { const t = k.slot(i, g.hands.length); k.thing('h' + id, t.x, t.y, t.r, c => { if (g.held === id) k.paper(c, '#fff0a0', circ(0, 0, t.r)); k.at(0, 0, t.r / 60, c => ani[id](c)); }, { tap: () => { g.held = id; k.play.tap(); }, drop: (x, y) => { const near = g.set.filter(p => !g.at[p]).map(p => [p, Math.hypot(spotAt(p).x - x, spotAt(p).y - y)]).sort((a, b) => a[1] - b[1])[0]; if (near && near[1] < 80 * k.z) { g.held = null; k.answer({ p: near[0], id }); } } }); });
    }
  },
  lines: () => Object.keys(SPOTS).flatMap(p => [find(p), put('the hen', p), put('the mouse', p), thatIs(p), there('hen', p), there('the hen', p), there('the mouse', p)]).concat(Object.values(MEANS), 'That\'s the mouse. Find the hen first.', SETS.flatMap(s => s.flatMap(p => s.filter(q => q !== p).map(q => first(p, q)))))
};
