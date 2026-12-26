import { Tower, STEP, FLOOR } from './sim.js';
import { ITEMS, offer } from './items.js';
import { Stage, outline } from './stage.js';
import { Hand } from './hand.js';

const $ = id => document.getElementById(id), body = document.body, params = new URLSearchParams(location.search);
$('home').querySelector('h1').innerHTML = ['WOBBLE', 'TOWER'].map(w => [...w].map((c, i) => `<span style="transform:rotate(${[-6, 5, -3, 7, -5, 4][i]}deg) translateY(${[0, 4, -3, 3, -2, 2][i]}%)">${c}</span>`).join('')).join('<br>');
const stage = new Stage($('view')); stage.addPlain(); addEventListener('resize', () => stage.resize());

// ---- stacking on your own, with no rules ------------------------------------------------------
let T = new Tower(), screen = 'home', recent = [], held = null, acc = 0, was = new Map(), over = false, tick = 0;
const hand = new Hand($('view'), stage, { moved() { land(); } });
hand.high = () => T.top() + 3.4;
function show(s) { screen = s; body.dataset.at = s; }
function say(text) { const e = $('say'); e.textContent = text; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }
function next() { const o = offer(T.items.length, recent, Math.random); recent = [...recent, ...o].slice(-6); const k = o[Math.random() < 0.6 ? 0 : 1]; hand.take(k, 0, T.top() + 1.3); land(); $('drop').disabled = false; $('count').textContent = `${T.items.length} stacked. Next: ${ITEMS[k].name.toLowerCase()}`; }
function land() { const h = hand.item; if (!h) return; const l = T.below(h.kind, h.x, h.y, h.a); h.land = l.y; h.ok = l.ok; }
function begin() { T = new Tower(); over = false; recent = []; say(''); show('play'); next(); }
function drop() { const h = hand.item; if (!h) return; hand.let(); T.release(h.kind, h.x, h.y, h.a); $('drop').disabled = true; }
$('goSolo').onclick = $('again').onclick = begin; $('drop').onclick = drop; $('turn').onclick = () => hand.turn(); $('pause').onclick = () => show('paused'); $('resume').onclick = () => show('play'); $('quit').onclick = () => { T = new Tower(); hand.let(); show('home'); };
window.pfBack = { deep: () => screen !== 'home', go: () => screen === 'play' ? $('pause').click() : over ? $('quit').click() : $('resume').click() };
addEventListener('keydown', e => { if (e.key === ' ' && screen === 'play') { e.preventDefault(); drop(); } });

function advance() {
  was = new Map(T.items.map(i => [i.id, [i.body.getPosition().x, i.body.getPosition().y, i.body.getAngle()]])); T.step();
  for (const e of T.events) if (e.k === 'hit') { stage.hit(e.a, e.force); stage.hit(e.b, e.force); if (e.force > 6) stage.shake = Math.min(0.12, stage.shake + e.force * 0.003); } T.events.length = 0;
  const v = T.verdict(); if (over || hand.item || v === 'falling') return;
  if (v === 'collapse') { over = true; say('Timber!'); setTimeout(() => { if (screen === 'play') { $('pTitle').textContent = `${T.items.length - 1} items high`; $('resume').hidden = true; show('paused'); } }, 2200); return; }
  T.settle(); say(v === 'slip' ? 'Lost one!' : ['Safe!', 'Solid!', 'Steady!'][T.items.length % 3]); setTimeout(() => say(''), 900); next();
}
let last = 0;
function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
  if (screen === 'play' || screen === 'home') { acc += dt; while (acc >= STEP) { acc -= STEP; advance(); } }
  hand.step(dt); const u = acc / STEP, list = T.items.map(i => { const p = i.body.getPosition(), a = i.body.getAngle(), w = was.get(i.id) || [p.x, p.y, a]; return { id: i.id, kind: i.kind, x: w[0] + (p.x - w[0]) * u, y: w[1] + (p.y - w[1]) * u, a: w[2] + (a - w[2]) * u, grease: i.grease }; });
  stage.sway += (T.lean() - stage.sway) * dt * 2; stage.hold(hand.item); stage.sync(list, dt); stage.frame(dt, T.top()); if (++tick % 4 === 0) outline($('side'), list, hand.item, [stage.look - stage.tall / 2, stage.look + stage.tall / 2]);
}
if (screen === 'home') show('home'); $('pause').addEventListener('click', () => { $('pTitle').textContent = 'Paused'; $('resume').hidden = false; });
if (params.has('tune')) import('./tune.js').then(m => m.panel());
if (params.has('debug')) window.__w = { get T() { return T; }, stage, hand, drop };
requestAnimationFrame(loop);
