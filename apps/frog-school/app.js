// Frog School: seven small learning games for ages three and four. This file is the front door: home, endings, rest and grown-ups.
import * as k from './kit.js';
import { paper, play } from './kit.js';
import { setOn, setScene } from './sound.js';
import { MOVES, HELLO, WHAT, AWAY, DONE, SLEEPY, TALK, WIGGLE, base } from './lines.js';
import bus from './games/bus.js';
import socks from './games/socks.js';
import sounds from './games/sounds.js';
import hen from './games/hen.js';
import bridge from './games/bridge.js';
import feelings from './games/feelings.js';
import garden from './games/garden.js';
export const GAMES = [bus, socks, sounds, hen, bridge, feelings, garden];
export const allLines = () => [...new Set([...base(GAMES.map(g => g.name)), ...GAMES.flatMap(g => [...g.chat, ...g.lines()])])];
const { box, circ, poly } = k.shapes, save = k.save;
let screen = 'home', game = null, round = 0, armed = -9, hello = false, wipe = 0, gear = 0, gearing = false, party = {}, played = 0, idleHello = 0;
setOn('music', save.music); setOn('sound', save.sound);

async function start(g) {
  if (wipe) return; game = g; k.play.pop(); k.say(`${g.name}!`); await close(); screen = 'game'; round = 0; setScene(g.quiet ? 'pick' : 'visit', g.host); open();
  for (; round < g.rounds; round++) {
    // Two clean goes in a row move a game up a step, and two wobbly ones bring it back.
    const level = save.level[g.id] ?? 1, clean = await g.round(round, level); save.level[g.id] = k.clamp(level + (clean ? 0.25 : -0.2), 1, 3); k.store();
  }
  save.done[g.id] = (save.done[g.id] || 0) + 1; if (save.flowers.length < 60) save.flowers.push(GAMES.indexOf(g)); k.store(); finale(g);
}
async function finale(g) {
  screen = 'end'; setScene('gift', g.host); const n = save.done[g.id]; party = { talk: g.chat[n % g.chat.length], move: MOVES[(save.flowers.length + n) % MOVES.length], show: '' }; k.play.fanfare(); k.confetti(); await k.say(k.pick(DONE), 0.6);
  party.show = 'talk'; await k.say(TALK); await k.say(party.talk, 3.5); party.show = 'move'; await k.say(WIGGLE); await k.say(party.move, 1); party.ready = true;
}
// A curtain of colour while the screen changes. It has its own clock, because leaving a game stops everything else.
let curtain = null;
const close = () => new Promise(res => { curtain = { to: 1, res }; }), open = () => { curtain = { to: 0 }; };
async function home(quiet) { armed = -9; if (screen !== 'home') { k.clear(); await close(); } k.clear(); screen = 'home'; game = null; setScene('home', null); open(); if (tired()) { screen = 'rest'; setScene('home', null); k.say(SLEEPY); } else if (!quiet) k.say(WHAT); }
const tired = () => save.rest && played > save.rest * 60;

/* ---------- Home ---------- */
const icons = { bg: '#fff3d8' };
function drawHome() {
  const c = k.c, { W, H, z, wide, safe } = k; k.place('bramble');
  const head = wide ? 88 * z : 150 * z, cols = wide ? 4 : 2, rows = Math.ceil(7 / cols), gap = 12 * z, x0 = safe[3] + gap, w = W - safe[1] - x0 - gap, y0 = safe[0] + head, h = H - safe[2] - y0 - 14 - (save.words ? 40 * z : 0), cw = (w - gap * (cols - 1)) / cols, ch = (h - gap * (rows - 1)) / rows;
  k.text('Frog School', W / 2 + (wide ? 0 : 0), safe[0] + (wide ? 44 : 38) * z, (wide ? 40 : 38) * z, '#7a3f8a', 'center', '#fff8ea');
  const sx = wide ? x0 + w - cw / 2 : W / 2, sy = wide ? y0 + h - 20 * z : safe[0] + 142 * z, ss = wide ? Math.min(cw / 330, ch / 270) : 0.36 * z; k.frog(sx, sy, ss, { happy: k.time - idleHello < 1.2 }); k.hit(sx, sy - 90 * ss, 110 * ss, () => { idleHello = k.time; play.talk('frog', 3); }, 'frog');
  save.flowers.slice(-14).forEach((n, i) => { const a = i * 2.4, x = (i * 0.618 % 1) * W, y = H - 12 - (i % 3) * 14; bloom(c, x, y, 8 * z, GAMES[n]?.color || '#fff'); });
  GAMES.forEach((g, i) => {
    const row = Math.floor(i / cols), lone = !wide && i === 6, x = x0 + (lone ? w / 2 : (i % cols + 0.5) * (cw + gap) - gap / 2), y = y0 + row * (ch + gap) + ch / 2, W2 = lone ? w : cw, r = Math.min(cw, ch) * 0.3, tall = !lone && ch > cw * 0.62;
    k.at(x, y + Math.sin(k.time * 1.5 + i) * 1.5, 1, c => {
      paper(c, k.shade(g.color, 1.7), box(-W2 / 2, -ch / 2 + 5, W2, ch, 22), { shadow: 4, edge: 0 }); paper(c, g.color, box(-W2 / 2, -ch / 2, W2, ch, 22), { shadow: 0 });
      const ex = tall ? 0 : -W2 * 0.28, ey = tall ? -ch * 0.13 : 0, er = tall ? Math.min(W2 * 0.4, ch * 0.33) : Math.min(ch * 0.42, W2 * 0.24); c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.arc(ex, ey, er, 0, k.TAU); c.fill(); k.at(ex, ey, er / 66, c => g.emblem(c));
      if (tall) k.words(g.name, 0, ch / 2 - 21 * z, W2 - 14, Math.min(17 * z, W2 / 9.6), '#fff', k.shade(g.color, 2.4)); else k.words(g.name, W2 * 0.17, 0, W2 * 0.5, Math.min(24 * z, W2 * (lone ? 0.07 : 0.12)), '#fff', k.shade(g.color, 2.4));
      const n = Math.min(5, save.done[g.id] || 0); for (let j = 0; j < n; j++) bloom(c, W2 / 2 - 14 - j * 13, -ch / 2 + 14, 5, '#fff3a0');
    });
    k.hit(x, y, Math.min(W2, ch) * 0.55, () => start(g), g.id); if (W2 > ch * 1.3) for (const s of [-1, 1]) k.hit(x + s * W2 * 0.3, y, ch * 0.5, () => start(g), g.id);
  });
  const gx = W - safe[1] - 34 * z, gy = safe[0] + 34 * z; k.button(gx, gy, 23 * z, '#d8c8e6', r => cog(r), () => { gearing = true; play.tap(); }, { key: 'gear' });
  if (gear > 0) { c.strokeStyle = '#7a3f8a'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.arc(gx, gy, 31 * z, -Math.PI / 2, -Math.PI / 2 + k.TAU * gear); c.stroke(); k.text('hold', gx, gy + 44 * z, 14 * z, '#4a2a50', 'center', '#fff8ea'); }
}
const bloom = (c, x, y, r, col) => { for (let i = 0; i < 5; i++) { c.fillStyle = col; c.beginPath(); c.arc(x + Math.cos(i * 1.257) * r * 0.7, y + Math.sin(i * 1.257) * r * 0.7, r * 0.55, 0, k.TAU); c.fill(); } c.fillStyle = '#ffb93a'; c.beginPath(); c.arc(x, y, r * 0.42, 0, k.TAU); c.fill(); };
function cog(r) { const c = k.c, s = r / 25; paper(c, '#7d5a3c', c => { for (let i = 0; i < 32; i++) { const a = i / 32 * k.TAU, q = (i % 4 < 2 ? 15 : 11) * s; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); }, { shadow: 0, edge: 0 }); paper(c, '#d8c8e6', circ(0, 0, 5 * s), { shadow: 0, edge: 0 }); }

/* ---------- In a game ---------- */
function goHome() { if (k.time - armed < 3) return home(); armed = k.time; play.tap(); }
function bar() {
  const c = k.c, { z, safe } = k, y = safe[0] + 34 * z, on = k.time - armed < 3;
  k.button(safe[3] + 36 * z, y, (on ? 28 : 24) * z, on ? '#e4695a' : '#fff3d8', r => { const s = r / 25, col = on ? '#fff8ea' : '#7d5a3c'; paper(c, col, poly(-14 * s, 1, 0, -13 * s, 14 * s, 1), { shadow: 0 }); paper(c, col, box(-9 * s, 0, 18 * s, 11 * s, 2), { shadow: 0 }); }, goHome, { key: 'home', pulse: on ? 1 : 0 });
  const ex = k.wide ? k.tray.x - 36 * z : k.W - 36 * z; k.button(ex, y, 24 * z, '#fff3d8', r => { const s = r / 25; paper(c, '#7d5a3c', poly(-13 * s, -5 * s, -7 * s, -5 * s, 1 * s, -12 * s, 1 * s, 12 * s, -7 * s, 5 * s, -13 * s, 5 * s), { shadow: 0, edge: 0 }); c.strokeStyle = '#7d5a3c'; c.lineWidth = 3 * s; c.lineCap = 'round'; for (const q of [7, 13]) { c.beginPath(); c.arc(1 * s, 0, q * s, -0.8, 0.8); c.stroke(); } }, () => k.again(), { key: 'again' });
  const mid = k.wide ? (k.tray.x + safe[3]) / 2 : k.W / 2; for (let i = 0; i < game.rounds; i++) { const x = mid + (i - (game.rounds - 1) / 2) * 30 * z; if (i < round) bloom(c, x, y, 13 * z, game.color); else { c.fillStyle = i === round ? '#fff' : 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(x, y, (i === round ? 9 : 7) * z, 0, k.TAU); c.fill(); } }
}
function drawEnd() {
  const { W, H, z, wide } = k, c = k.c, base = wide ? H * 0.62 : H * 0.42, s = wide ? H / 400 : 0.95 * z; k.place(game.host); const jump = -Math.abs(Math.sin(k.time * 4)) * 22;
  k.friend(game.host, W * (wide ? 0.15 : 0.3), base - 60 * s + jump, 0.9 * s, { key: 'end', happy: true }); k.frog(W * (wide ? 0.37 : 0.72), base + 28 * s, 0.52 * s, { happy: !k.talking() });
  const px = wide ? W * 0.74 : W / 2, py = wide ? H * 0.36 : H * 0.6, pw = wide ? W * 0.42 : W * 0.88, ph = wide ? H * 0.44 : H * 0.18;
  if (party.show) { paper(c, party.show === 'talk' ? '#fff8ea' : '#e0f4c8', box(px - pw / 2, py - ph / 2, pw, ph, 24), { shadow: 4 }); k.text(party.show === 'talk' ? 'Talk about it' : 'Get moving', px, py - ph / 2 + 24 * z, 15 * z, '#8a6a90'); k.words(party[party.show], px, py + 10 * z, pw - 36, 22 * z, '#4a2a50'); }
  const by = wide ? H * 0.75 : H * 0.8, bx = wide ? px : W / 2; k.button(bx - 62 * z, by, 40 * z, '#f0a03c', r => { c.strokeStyle = '#fff8ea'; c.lineWidth = r * 0.2; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, r * 0.42, -0.4, 4.4); c.stroke(); paper(c, '#fff8ea', poly(r * 0.14, -r * 0.22, r * 0.68, -r * 0.2, r * 0.42, r * 0.2), { shadow: 0 }); }, () => { if (tired()) return home(); const g = game; k.clear(); start(g); }, { key: 'replay' });
  k.button(bx + 62 * z, by, 40 * z, '#3f9b62', r => { const q = r / 25; paper(c, '#fff8ea', poly(-14 * q, 1, 0, -13 * q, 14 * q, 1), { shadow: 0 }); paper(c, '#fff8ea', box(-9 * q, 0, 18 * q, 11 * q, 2), { shadow: 0 }); }, () => { play.pop(); home(); }, { key: 'out', pulse: party.ready ? 1 : 0 });
}
function drawRest() {
  const { W, H, z } = k, c = k.c; k.place('blink'); const s = Math.min(W / 400, H / 520); k.at(W / 2, H * 0.55, s, c => { c.fillStyle = 'rgba(20,20,70,.3)'; c.beginPath(); c.ellipse(0, 14, 172, 36, 0, 0, k.TAU); c.fill(); paper(c, '#4f9a58', c => { c.ellipse(0, 4, 165, 32, 0, 0.12, k.TAU - 0.12); c.lineTo(40, 4); c.closePath(); }, { shadow: 3 }); }); k.frog(W / 2, H * 0.55, s * 1.05, { asleep: true, mouth: 0, look: 0 }); for (let i = 0; i < 3; i++) { const u = (k.time * 0.25 + i / 3) % 1; c.globalAlpha = Math.sin(u * Math.PI); k.text('z', W / 2 + (90 + u * 50) * s, H * 0.55 - (150 + u * 110) * s, (18 + u * 22) * s, '#fff8ea'); } c.globalAlpha = 1;
  const y = H * 0.76; k.button(W / 2, y, 30 * z, '#d8c8e6', r => cog(r), () => { gearing = true; }, { key: 'gear' }); if (gear > 0) { c.strokeStyle = '#ffd24a'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.arc(W / 2, y, 40 * z, -Math.PI / 2, -Math.PI / 2 + k.TAU * gear); c.stroke(); } k.text('Grown-ups: hold to carry on', W / 2, y + 56 * z, 15 * z, '#fff8ea');
}
function draw() {
  k.begin(); if (screen === 'home') drawHome(); else if (screen === 'rest') drawRest(); else if (screen === 'end') drawEnd(); else { k.place(game.host); game.draw(); bar(); } k.finish(!(screen === 'end' && party.show));
  if (wipe > 0) { const { W, H } = k, c = k.c, R = Math.hypot(W, H) / 2 * (1 - wipe); c.fillStyle = game?.color || '#6fbf5a'; c.beginPath(); c.rect(0, 0, W, H); c.arc(W / 2, H / 2, Math.max(0, R), 0, k.TAU, true); c.fill('evenodd'); }
}
function update(dt) {
  if (curtain) { const q = curtain; wipe = k.clamp(wipe + (q.to ? dt : -dt) * k.quick / 0.35, 0, 1); if (wipe === q.to) { curtain = null; q.res?.(); } }
  if (screen !== 'rest' && k.idle < 60) played += dt; if (gearing) { gear += dt / 1.2; if (gear >= 1) { gearing = false; gear = 0; panelOpen(); } } else gear = 0; k.update(dt);
}
k.onTouch({ down: () => { if (wipe) return true; if (!hello) { hello = true; setTimeout(() => { if (screen === 'home' && !wipe) k.say(HELLO); }, 250); } }, up: () => { gearing = false; } });
window.pfBack = { deep: () => screen !== 'home' && screen !== 'rest', go: () => screen === 'game' ? goHome() : home() };

/* ---------- The grown-ups' panel is ordinary HTML, so it can be read aloud and used with a keyboard ---------- */
const panel = document.getElementById('grown-ups'), field = n => panel.querySelector(`[name=${n}]`), STEP = ['Just starting', 'Getting there', 'Confident'];
function panelOpen() {
  for (const n of ['music', 'sound', 'words', 'calm']) field(n).checked = save[n]; field('rest').value = String(save.rest); field('reset').textContent = 'Clear all progress'; delete field('reset').dataset.sure;
  const list = document.getElementById('progress'); list.replaceChildren(...GAMES.map(g => { const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('small'), n = save.done[g.id] || 0; b.textContent = g.name; s.textContent = `${g.about} ${n ? `Finished ${n} ${n === 1 ? 'time' : 'times'}. ${STEP[Math.min(2, Math.floor((save.level[g.id] ?? 1) * 1.34 - 1.34))]}.` : 'Not played yet.'}`; li.append(b, s); return li; })); panel.showModal(); panel.scrollTop = 0;
}
panel.addEventListener('change', e => { const n = e.target.name; if (n === 'rest') save.rest = Number(e.target.value); else save[n] = e.target.checked; if (n === 'music' || n === 'sound') setOn(n, save[n]); k.store(); k.layout(); });
panel.addEventListener('click', e => { const n = e.target.name; if (n === 'done') panel.close(); if (n === 'reset') { if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = 'Tap again to clear all progress'; } else { k.forget(); panel.close(); } } });
panel.addEventListener('close', () => { if (screen === 'rest') { played = 0; screen = 'home'; k.clear(); } prev = performance.now(); });
addEventListener('touchmove', e => { if (!panel.open) e.preventDefault(); }, { passive: false });
addEventListener('resize', () => k.layout()); k.layout(); document.fonts?.load('800 40px Grandstander');
let prev = performance.now(), live = true;
function frame(now) { const ms = now - prev; prev = now; if (live && !panel.open && !document.hidden) { k.slower(ms); update(Math.min(0.05, ms / 1000)); draw(); } requestAnimationFrame(frame); }
requestAnimationFrame(frame);
if (k.DEBUG) window.__s = { k, GAMES, allLines, start, home, panelOpen, pause() { live = false; }, play() { live = true; prev = performance.now(); }, async step(s) { for (let i = 0; i < s * 30; i++) { update(1 / 30); for (let j = 0; j < 12; j++) await null; } draw(); }, rest() { played = 1e9; }, get state() { return { screen, round, game: game?.id, party, wipe }; } };
