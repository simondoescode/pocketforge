import { Glow, C, mix } from './glow.js';
import { LEVELS, room, drift, critic, title, octagon, badge } from './levels.js';
import { eye, head, look, useCamera, useFinger, stopCamera, cameraOn, centre, newReach, push, pull, middle, degrees, away, snapshot, fresh, quick, FAR } from './eye.js';
import * as sound from './sound.js';
import { certificate, results, save } from './ending.js';

const $ = id => document.getElementById(id), HOLD = 0.6, debug = new URLSearchParams(location.search).has('debug');
const show = (id, v) => { $(id).hidden = !v; };
let g;
try { g = new Glow($('view')); } catch (e) { document.body.innerHTML = '<p style="padding:40px;text-align:center">Squint needs WebGL 2, and this browser doesn’t have it switched on.</p>'; throw e; }

let screen = 'home', t = 0, before = 0, go = 0, rush = 0;
let n = 0, level = null, hold = 0, heat = 0, done = 0, arrive = 1, stuck = 0, still = 0, quiet = 0, peak = 0, said = new Set(), last = { x: 0, y: 0, z: FAR };
let steady = 0, asking = 0, waited = 0, picked = '';
let speed = localStorage.getItem('squint-speed') === '1';
// How far the head has travelled this run is what dignity is lost by.
let from = 0, travel = 0, trail = { ...eye }, faces = [];
let photos = localStorage.getItem('squint-photos') === '1', reached = Math.min(LEVELS.length, +localStorage.getItem('squint-reached') || 0);
const dignity = (far = travel) => Math.max(0, Math.round(100 * Math.exp(-far / (party ? 130 : 420))));

// ---- Passing the phone: everybody plays the same three levels, taking turns at going first ----
const SHAPES = [['Triangle', 3, C.red, '#ff2d55'], ['Square', 4, C.cyan, '#00e5ff'], ['Pentagon', 5, C.yellow, '#ffd400'], ['Hexagon', 6, C.pink, '#ff3df2']];
const TURN = 60, LATE = 30;            // seconds for a turn, and what running out of them costs
const ROUNDS = [[1, 2, 5], [3, 6, 7, 9], [4, 8, 11]].map(r => r.map(l => l - 1));      // one from each: line it up, move about, do as he says
let party = null;
const whose = () => party.players[(party.turn + Math.floor(party.turn / party.players.length)) % party.players.length];
const round = () => Math.floor(party.turn / party.players.length);
function gather(many) {
  party = { turn: 0, levels: ROUNDS.map(r => r[Math.floor(Math.random() * r.length)]), players: SHAPES.slice(0, many).map(([name, sides, colour, css]) => ({ name, sides, colour, css, travel: 0, faces: [] })) };
  Object.assign(count, { frames: 0, time: 0 }); head.reads = 0; newReach(); level = null; pass('');
}
function pass(news) {
  const p = whose(), first = party.turn === 0;
  to('pass'); awake(true);
  $('round').textContent = `Round ${round() + 1} of ${ROUNDS.length}`; $('whose').textContent = p.name; $('whose').style.color = p.css;
  $('news').textContent = [news, first ? 'Take the phone. Everybody else, watch and learn.' : party.last === p ? 'You again. Keep hold of the phone.' : `Pass the phone to ${p.name}.`, first && photos ? 'Faces get snapped for the end.' : ''].filter(Boolean).join(' ');
  $('mine').textContent = `I’m ${p.name}`; show('touch3', false);
}
function turnOver(late) {
  const p = whose(); if (late) { travel += LATE; sound.nope(); }
  p.travel = travel; party.last = p; party.turn++; level = null; heat = 0;
  if (party.turn < ROUNDS.length * party.players.length) pass(late ? `${p.name} ran out of time. ${dignity(p.travel)}% dignity left.` : `${p.name} has ${dignity(p.travel)}% dignity left.`);
  else finish();
}
const count = { frames: 0, time: 0, reads: 0, slow: 0, n: 0 }, rate = { fps: 0, reads: 0, at: 0, f: 0, r: 0 };

function to(name) {
  screen = name;
  for (const s of ['home', 'levels', 'party', 'pass', 'centre', 'paused', 'end']) show(s, s === name);
  show('pause', name === 'play');
  if (name !== 'play') { show('say', false); show('note', false); show('far', false); show('away', false); show('act', false); show('score', false); head.press = false; sound.hush(); }
  if (name === 'home' || name === 'levels') { party = null; menu(); faces = []; stopCamera(); head.mode = 'none'; level = null; heat = 0; awake(false); }
}

// The game is played without touching the screen, so ask the phone not to doze off.
let lock = null;
async function awake(v) {
  try { if (v && !lock) { lock = await navigator.wakeLock?.request('screen'); lock?.addEventListener('release', () => { lock = null; }); } else if (!v && lock) { await lock.release(); lock = null; } } catch (e) {}
}

// ---- Starting: the camera, then a still pose to measure everything from ----
const TROUBLE = {
  NotAllowedError: 'Squint isn’t allowed to use the camera. You can allow it in the browser’s site settings, or play with a finger.',
  NotFoundError: 'There’s no camera here, so play with a finger instead.',
  NotReadableError: 'Another app is using the camera. Close it and try again, or play with a finger.'
};
async function camera(then) {
  const mine = ++asking;
  picked = then; steady = waited = 0; head.zero = null;
  to('centre'); fresh();
  if (cameraOn()) return;            // still on from the last turn
  $('find').textContent = 'Waking the camera up…';
  try { if (!await useCamera() || mine !== asking) return; awake(true); }
  catch (e) {
    if (mine !== asking) return;
    console.warn(e);
    asking++; const why = TROUBLE[e?.name] || 'The head tracker couldn’t start. Try again, or play with a finger.';
    if (party) { pass(''); $('news').textContent = why; show('touch3', true); } else { to('home'); $('why').textContent = why; show('why', true); }
  }
}
function finger() { asking++; useFinger(); awake(true); show('why', false); if (picked === 'on' && level) resume(); else run(); }
// A run starts at whichever level was picked, with full dignity.
function run() {
  if (party) { const p = whose(); travel = p.travel; faces = p.faces; return begin(party.levels[round()]); }
  travel = 0; faces = []; Object.assign(count, { frames: 0, time: 0 }); head.reads = 0; newReach(); begin(from); }

function begin(i) {
  n = i; level = LEVELS[i].make(); hold = heat = done = stuck = still = peak = 0; arrive = 0; said = new Set(); quiet = 1.2; trail = { ...eye };
  shut(); to('play');
  $('dist').value = FAR; if (head.mode === 'finger') middle();
  extras();
  const h = LEVELS[i].hint, a = party ? [LEVELS[i].name, h || 'Move as little as you can'] : LEVELS[i].act;
  show('act', !!(a || h)); $('act').innerHTML = a ? `<b>${a[0]}</b>${a[1]}` : h || ''; $('act').className = a ? '' : 'hint'; bill = a ? (party ? 2.8 : 2.2) : 4.5; if (a) quiet = bill;
}
let bill = 0;
function extras() { const f = head.mode === 'finger', L = LEVELS[n]; show('far', f && !!L.distance); show('away', f && !!L.away); show('score', true); }
function resume() { to('play'); quiet = 0.5; extras(); }
function pause() { if (screen !== 'play') return; to('paused'); $('recentre').hidden = head.mode !== 'camera'; $('mute').textContent = sound.sounding() ? 'Sound: on' : 'Sound: off'; $('gauge').textContent = speed ? 'Speed readout: on' : 'Speed readout: off'; }
function carryOn() { if (head.mode === 'camera' && !cameraOn()) camera('on'); else resume(); }

// ---- Heckling ----
let line = '', shown = 0, typed = 0, stay = 0;
function say(key) {
  const s = LEVELS[n].say[key];
  if (said.has(key) && key !== 'cold') return;
  said.add(key); if (s) speech(s);
}
function speech(s, time = 2.2 + s.length * 0.045) {
  const L = LEVELS[n];
  line = s; shown = typed = 0; stay = time; quiet = 3.4;
  const b = $('say'), px = g.unit; show('say', true); b.textContent = '';
  b.classList.toggle('mid', !L.critic);
  b.style.cssText = L.critic ? `left:${Math.min(2.1 * px, innerWidth * 0.3)}px;bottom:${1.05 * px}px;max-width:${Math.min(300, innerWidth - Math.min(2.1 * px, innerWidth * 0.3) - 16)}px` : 'top:calc(76px + env(safe-area-inset-top))';
}
function shut() { line = ''; show('say', false); }
function speak(dt) {
  if (!line) return;
  if (shown < line.length) {
    typed += dt * 38;
    if (typed >= shown + 1) { shown = Math.min(line.length, Math.floor(typed)); $('say').textContent = line.slice(0, shown); if (shown % 2 && /\w/.test(line[shown - 1])) sound.talk(shown, LEVELS[n].critic ? 170 : 95); }
  } else if ((stay -= dt) < 0) shut();
}
function heckle(dt) {
  quiet -= dt;
  const moved = Math.hypot(eye.x - last.x, eye.y - last.y, (eye.z - last.z) * 0.6);
  if (moved > 1.2) { last = { ...eye }; still = 0; } else still += dt;
  if (hold > 0.25 && !said.has('hold')) return say('hold');
  if (quiet > 0 || line && shown < line.length) return;
  if (!said.has('start')) say('start');
  else if (heat > 0.55 && peak < 0.55) { peak = heat; say('warm'); }
  else if (peak > 0.55 && heat < 0.2) { peak = 0; say('cold'); }
  else if (still > 7 && heat < 0.5) say('still');
  else if (stuck > 22) say('stuck');
  else if (Math.hypot(eye.x, eye.y) > 7 && heat < 0.5) say('silly');
}

function solved() {
  done = 0.001; hold = 1; sound.snap(); navigator.vibrate?.([30, 40, 90]); say('done');
  if (!party && n + 1 > reached) { reached = n + 1; localStorage.setItem('squint-reached', reached); }
  if (photos && head.mode === 'camera') faces.push({ level: n + 1, pic: snapshot() });
  document.dispatchEvent(new Event('touchmove'));      // counts as being touched, so the hub's play time keeps running
}
function finish() {
  const r = head.reach, cam = head.mode === 'camera';
  if (party) {
    const list = party.players.map(p => ({ ...p, dignity: dignity(p.travel) })).sort((a, b) => a.travel - b.travel);
    results($('paper'), list); $('over').textContent = list[0].dignity === list[1].dignity ? 'Nobody comes out of this well' : `${list[0].name} keeps the most dignity`;
  } else { certificate($('paper'), { dignity: dignity(), from: from + 1, to: n + 1, faces }); $('over').textContent = 'You looked at everything just right'; }
  $('facts').innerHTML = [['Picture', `${Math.round(count.frames / count.time)} a second`],
    ...(cam ? [['Head readings', `${Math.round(head.reads / count.time)} a second`], ['Time to find your face', `${Math.round(head.ms)} ms`],
      ['Side to side', `${degrees(r.l)}° left, ${degrees(r.r)}° right`], ['Up and down', `${degrees(r.u)}° up, ${degrees(r.d)}° down`], ['Furthest back', `${Math.round((r.far / FAR - 1) * 100)}% further`]] : [])]
    .map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
  to('end'); stopCamera(); awake(false);
}

// ---- Every frame ----
function frame(now) {
  requestAnimationFrame(frame);
  const real = (now - before) / 1000, dt = Math.min(0.05, Math.max(0.001, real)); before = now;
  if (document.hidden) return;
  step(dt, now, real);
  draw();
}
function step(dt, now, real) {
  t += dt;
  if (screen !== 'paused') { if (!window.__still) look(dt, t); }
  if (screen === 'centre' && cameraOn()) {
    waited += dt;
    if (!head.seen) { steady = 0; $('find').textContent = waited > 5 ? 'Can’t see you yet. Try more light, or hold it a bit further away.' : 'Looking for your face…'; }
    else { $('find').textContent = 'Found you. Hold still…'; steady += dt; if (steady > 1.4) { centre(); if (picked === 'on' && level) resume(); else run(); } }
  }
  if (screen === 'play') {
    count.frames++; count.time += real < 0.5 ? real : 0;
    if (arrive < 1) arrive = Math.min(1, arrive + dt / 0.9);
    if (bill > 0 && (bill -= dt) <= 0) show('act', false);
    const gone = !!LEVELS[n].away && away(), lost = !LEVELS[n].away && head.mode === 'camera' && !head.seen && now - head.lost > 900;
    if ($('note').hidden === lost) show('note', lost);
    const s = done || arrive < 1 ? { heat: done ? 1 : 0, hot: false } : level.update(dt, eye, stuck, speech, gone, quick());
    // Small wobbles are free. Everything else costs dignity.
    const far = Math.hypot(eye.x - trail.x, eye.y - trail.y, (eye.z - trail.z) * 0.5);
    if (far > 0.7) { if (!done && !gone && arrive === 1) travel += far; trail = { ...eye }; }
    const d = `Dignity ${dignity()}%` + (party ? `, ${Math.max(0, Math.ceil(TURN - stuck))}s` : ''); if ($('score').textContent !== d) $('score').textContent = d;
    if (s.beat) ({ step: sound.step, ding: sound.ding, no: sound.nope, boo: sound.boo }[s.beat] || sound.tap)();
    if (done) {
      done += dt; rush = Math.max(0, done - 1.3) * 60;
      if (done > 2.7) { rush = 0; if (party) turnOver(); else if (n + 1 < LEVELS.length) begin(n + 1); else finish(); }
    } else {
      heat += (s.heat - heat) * (1 - Math.exp(-dt * 10));
      if (arrive === 1 && !lost) { stuck += dt; hold = s.hot ? hold + dt / HOLD : Math.max(0, hold - dt * 3); }
      sound.warmth(heat, Math.min(1, hold), t);
      if (hold >= 1 || s.won) solved(); else if (party && stuck > TURN) turnOver(true); else if (!LEVELS[n].hush) heckle(dt);
    }
    speak(dt);
  } else { rush = 0; if (screen !== 'paused') heat *= 1 - dt * 3; }
  go += dt * (0.25 + rush);
  // Draw fewer dots if this device can't keep up.
  if (real < 0.2) { count.slow += real; if (++count.n === 90) { if (count.slow / 90 > 1 / 42 && g.scale > 0.75 && !debug) { g.scale = Math.max(0.75, g.scale * 0.8); g.resize(); } count.n = count.slow = 0; } }
  rate.f++;
  if (now - rate.at > 1000) {
    const k = 1000 / (now - rate.at); rate.fps = Math.round(rate.f * k); rate.reads = Math.round((head.reads - rate.r) * k); rate.at = now; rate.f = 0; rate.r = head.reads;
    show('speed', speed && screen === 'play');
    if (speed) $('speed').textContent = `picture ${rate.fps}/s\nhead    ${rate.reads}/s, ${Math.round(head.ms)} ms\nat      ${degrees(eye.x)}° ${degrees(eye.y)}° ${Math.round(eye.z / FAR * 100)}%\nsharp   ${g.scale.toFixed(2)}`;
  }
}
// A phone on its side: the picture goes on the left and the words on the right.
const beside = () => innerWidth > innerHeight && innerHeight <= 560;
function draw() {
  g.begin();
  const inPlay = level && (screen === 'play' || screen === 'paused' || screen === 'centre' && picked === 'on');
  room(g, t, go, inPlay ? heat : 0);
  if (inPlay) {
    const L = LEVELS[n], w = g.W / 2 - 0.05, h = g.H / 2 - 0.05, glow = Math.max(heat * heat, done ? 1.6 - done : 0);
    if (glow > 0.02) g.path([[-w, -h, 0], [w, -h, 0], [w, h, 0], [-w, h, 0]], mix(C.yellow, C.white, Math.min(1, hold)), 0.05 + 0.1 * glow, glow);
    const a = 1 - (1 - arrive) ** 3, leave = Math.max(0, done - 1.3);
    g.dz = -60 * (1 - a) + leave * leave * 45; g.fade = Math.min(arrive * 1.5, 1);
    level.draw(g, eye, t, Math.min(1, hold), done);
    g.dz = 0; g.fade = 1;
    if (L.critic) critic(g, eye, t, shown < line.length);
  } else if (screen === 'pass') { drift(g, t, true); badge(g, whose().sides, whose().colour, t, beside() ? -g.W / 4 : 0);
  } else if (screen === 'centre') {
    const k = Math.min(1, steady / 1.4), r = 0.75;
    g.line([0, 0, 0], [0, 0.001, 0], C.yellow, 0.26, 1);
    for (let i = 0; i < 24; i++) { const p = q => [r * Math.sin(q / 24 * 2 * Math.PI), r * Math.cos(q / 24 * 2 * Math.PI), 0]; g.line(p(i), p(i + 0.7), i / 24 < k ? C.yellow : C.grid, 0.06, 1); }
  } else if (screen === 'home') {
    // The octagon sits between the title and the words, if there's room for him.
    if (beside()) { const x = -g.W / 4; title(g, 1, x); octagon(g, x * (1 + 6 / FAR), -1.6, -6, 1.5, Math.sin(t * 0.8) * 0.1, eye, C.orange, t % 3.7 < 0.12 ? 1 : 0.25); g.end(eye); return; }
    const y = Math.min(g.H / 2 - 2.9, 3.6), words = (innerHeight / 2 - $('words').getBoundingClientRect().top) / g.unit, r = Math.min(1.35, (y - 0.3 - words) / 2.3);
    drift(g, t, true); title(g, y);
    if (r > 0.55) { const k = 1 + 6 / FAR; octagon(g, 0, (y - 0.3 + words) / 2 * k, -6, r * k * 0.9, Math.sin(t * 0.8) * 0.1, eye, C.orange, t % 3.7 < 0.12 ? 1 : 0.25); }
  }
  g.end(eye);
}

// ---- Buttons, finger, keys ----
const press = (id, f) => $(id).addEventListener('click', () => { sound.wake(); sound.tap(); f(); });
press('start', () => { show('why', false); level = null; camera('new'); });
press('pick', () => to('levels'));
press('unpick', () => to('home'));
press('group', () => to('party'));
press('unparty', () => to('home'));
[...$('many').children].forEach((b, i) => b.addEventListener('click', () => { sound.wake(); sound.tap(); gather(i + 2); }));
press('mine', () => { if (head.mode === 'finger') run(); else camera('new'); });
press('stop', () => to('home'));
press('touch3', finger);
press('save', () => save($('paper')));
$('photos').addEventListener('change', e => { photos = e.target.checked; localStorage.setItem('squint-photos', photos ? '1' : '0'); });
{ const b = $('away'), f = v => e => { e.preventDefault(); head.press = v; }; b.addEventListener('pointerdown', f(true)); ['pointerup', 'pointercancel', 'pointerleave'].forEach(k => b.addEventListener(k, f(false))); b.addEventListener('contextmenu', e => e.preventDefault()); }
function menu() {
  if (screen === 'home') from = reached < LEVELS.length ? reached : 0;
  $('start').textContent = from ? `Carry on from level ${from + 1}` : 'Start'; $('photos').checked = photos; show('pick', reached > 0);
  $('grid').replaceChildren(...LEVELS.map((l, i) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', disabled: i > reached });
    b.innerHTML = `<b>${i + 1}</b>${i > reached ? 'Locked' : l.name}`;
    b.onclick = () => { sound.wake(); sound.tap(); from = i; chosen(); };
    return b;
  }));
}
// Back to the first screen, keeping the level that was picked.
function chosen() { const keep = from; to('home'); from = keep; $('start').textContent = keep ? `Start from level ${keep + 1}` : 'Start from the beginning'; }
press('touch', () => { level = null; picked = ''; finger(); });
press('touch2', finger);
press('pause', pause);
press('carry', carryOn);
press('recentre', () => { if (cameraOn() && head.seen) { centre(); resume(); } else camera('on'); });
press('mute', () => { sound.setSound(!sound.sounding()); $('mute').textContent = sound.sounding() ? 'Sound: on' : 'Sound: off'; });
press('gauge', () => { speed = !speed; localStorage.setItem('squint-speed', speed ? '1' : '0'); $('gauge').textContent = speed ? 'Speed readout: on' : 'Speed readout: off'; if (!speed) show('speed', false); });
press('quit', () => to('home'));
press('again', () => { level = null; if (party) return gather(party.players.length); from = 0; if (head.mode === 'finger') { picked = ''; finger(); } else camera('new'); });
press('homeward', () => to('home'));
$('dist').addEventListener('input', e => pull(+e.target.value));

let at = null;
$('view').addEventListener('pointerdown', e => { at = [e.clientX, e.clientY]; $('view').setPointerCapture(e.pointerId); });
$('view').addEventListener('pointermove', e => {
  if (!at || head.mode !== 'finger' || screen !== 'play') return;
  push((e.clientX - at[0]) / innerWidth * 18, -(e.clientY - at[1]) / innerHeight * 22); at = [e.clientX, e.clientY];
});
['pointerup', 'pointercancel'].forEach(k => $('view').addEventListener(k, () => { at = null; }));
addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (screen === 'play') pause(); else if (screen === 'paused') carryOn(); }
  const d = { ArrowLeft: [-0.6, 0], ArrowRight: [0.6, 0], ArrowUp: [0, 0.6], ArrowDown: [0, -0.6] }[e.key];
  if (d && head.mode === 'finger' && screen === 'play' && e.target !== $('dist')) push(...d);
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) { sound.hush(); sound.sleep(); if (screen === 'play') pause(); if (screen === 'centre') leave(); stopCamera(); }
  else { before = performance.now(); if (screen !== 'home') { sound.wake(); awake(true); } }
});
addEventListener('resize', () => { g.resize(); shut(); });
// Out of finding the face, or a menu: to whatever was going on before it.
function leave() { asking++; if (screen === 'centre' && level) to('paused'); else if (screen === 'centre' && party) pass(''); else to('home'); }
window.pfBack = {
  deep: () => screen !== 'home',
  go() { if (screen === 'play') pause(); else if (screen === 'paused') carryOn(); else if (screen === 'pass') { /* a stray swipe shouldn't end everybody's game */ } else leave(); }
};
if (debug && +new URLSearchParams(location.search).get('level')) reached = Math.max(reached, +new URLSearchParams(location.search).get('level') - 1);
to('home');
if (debug) window.__squint = { get party() { return party; }, away, g, eye, head, step, draw, begin, finger, LEVELS, get state() { return { screen, n, heat, hold, done, stuck, line, robot: level?.robot?.(t), dignity: dignity(), faces: faces.length }; } };
requestAnimationFrame(x => { before = x; rate.at = x; frame(x); });
