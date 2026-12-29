import { STEP, Tower, reach } from './sim.js';
import { ITEMS, KINDS } from './items.js';
import { Match, RULES, SABOTAGE, TRICKS } from './rules.js';
import { Stage, tape } from './stage.js';
import { Hand } from './hand.js';
import { Fx } from './fx.js';
import { Scenery } from './scenery.js';
import { Crew, EXTRAS, HATS, OUTFITS, ROUND, TALL, Worker, fresh } from './workers.js';
import { Easel, PAINTS, add as addArt, data as artData, ready as artReady, store as storeArt, whenReady } from './paint.js';
import { Party } from './party.js';
import { Spy } from './spy.js';
import { Finale } from './finale.js';
import { Bot } from './bot.js';
import * as sound from './sound.js';
import { Fun } from './fun.js';
import * as net from './net.js';
import { PLAYER, itemIcon, setIcon, trickIcon } from './look.js';

const $ = id => document.getElementById(id), body = document.body, params = new URLSearchParams(location.search), KEY = 'wobble-tower';
const el = (tag, cls = '', html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
const esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), plural = (n, w) => `${n} ${w}${Math.abs(n) === 1 ? '' : 's'}`;
const first = Math.floor(Math.random() * 4), save = { names: [0, 1, 2, 3].map(i => ['Dot', 'Bert', 'Olga', 'Stan'][(i + first) % 4]), many: 2, game: null, looks: [0, 1, 2, 3].map(i => ({ ...fresh((i + first) % 4), auto: true })), mic: false, mute: false, sound: true, music: true, buzz: true, shake: true, plain: false };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY))); } catch { /* a new player */ }
if (!save.game?.S?.seq) save.game = null;                                    // from before version 10, when players took turns
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* storage is off */ } };

$('home').querySelector('h1').innerHTML = ['WOBBLE', 'TOWER'].map(w => [...w].map((c, i) => `<span style="transform:rotate(${[-6, 5, -3, 7, -5, 4][i]}deg) translateY(${[0, 4, -3, 3, -2, 2][i]}%)">${c}</span>`).join('')).join('<br>');
const stage = new Stage($('view')); stage.addPlain(); const fx = new Fx(stage), crew = new Crew(stage), street = new Scenery(stage), finale = new Finale(stage, crew, street); addEventListener('resize', () => stage.resize());

// This player, wherever they join from. Tabs on one computer (?local) each count as somebody else.
const box = params.has('local') ? sessionStorage : localStorage; let pid = ''; try { pid = box.getItem('wobble-tower-me') || ''; if (!pid) box.setItem('wobble-tower-me', pid = Math.random().toString(36).slice(2)); } catch { pid = Math.random().toString(36).slice(2); }

// ---- the game being shown ---------------------------------------------------------------------
let M = null, screen = 'home', acc = 0, was = new Map(), tick = 0;
const party = new Party({ art: { data: artData, add: d => addArt(d) }, me: () => ({ pid, name: save.names[0], look: save.looks[0] }), lobby, begin: m => begin(m), back: () => { net.done(); if (screen === 'pair') show('play'); showHalt(); }, halt: () => showHalt(), ended: why => { M = null; crew.clear(); fx.clear(); party.open(null, why); show('pair'); }, said: (from, m) => { if (from === S()?.players[m.i]?.seat) fun.got(m); } });
const S = () => M?.S, own = () => party.on || M?.mode === 'live', me = () => party.on ? party.me : 0, actor = () => own() ? me() : S().who;   // when one phone goes round, whoever's turn it is acts
const mine = () => !own() || S().who === me();                         // is it this phone's turn to stack?
const act = (m, i = actor()) => { M?.input(i, m); };
const hand = new Hand($('view'), stage, {
  moved() { land(); }, drop, turned() { sound.hear('turn'); },
  // A touch on a pigeon shoos it, and a wrecker's touch is for aiming.
  press(x, y) { if (!M || !mine()) { if (M) spy.tap(x, y); return true; } for (const [id, bx, by] of now?.birds || []) { const [sx, sy] = stage.toScreen(bx, by + 0.3); if (Math.hypot(sx - x, sy - y) < 52) { act({ k: 'shoo', id }); fx.burst(bx, by + 0.4, 5, { c: '#fff' }, 1.6); return true; } } return false; },
  wipe(x, y, d) { if (!fx.cloud) return; const [wx, wy] = stage.toWorld(x, y); fx.fan(wx, wy); act({ k: 'fan', by: d / stage.w * 0.55 }); } });
let now = null;                                                               // what is drawn: { items, birds, shoes }
const spy = new Spy(stage, { strike: m => { act(m, rival()); sound.buzz(20); } });
// Reactions and throws. On one shared phone they wait for the collapse and the scores, and you say who you are.
let asker = 0, funOwn = null; const sparkly = new Set(), funTime = () => !!M && (screen === 'play' || screen === 'scores') && (['result', 'final'].includes(S().phase) || own() && !mine());
const fun = new Fun({
  me: () => M?.mode === 'pass' ? asker : me(), players: () => S()?.players || [], face: i => portrait(S().players[i].look), own: i => party.on || M.mode !== 'pass' ? i === fun.on.me() : true, muted: () => save.mute, mute: on => { save.mute = on; keep(); }, send: m => { if (party.on) net.send(m); }, sound: sound.hear,
  safe: i => { const s = S(); return !!s && screen === 'play' && s.who === i && ['count', 'build', 'hold'].includes(s.phase); },
  spot: i => { const [x, y, z] = crew.heart(i), [a, b] = stage.toScreen(x, y, z); return [Math.max(24, Math.min(innerWidth - 24, a)), Math.max(90, Math.min(innerHeight - 40, b)), z > -3 ? 1.1 : 0.8]; },
  act: (i, k, more) => { const w = crew.get(i); if (!w) return; if (k === 'feel') w.feel(more, 2.4); if (k === 'play' && !(w.left > 0 && w.pose in SABOTAGE)) w.play(more); if (k === 'hit') { w.hit(1.1, more.way); w.feel(more.mood, 2.2); if (more.k === 'glitter') sparkly.add(i); } } });
let shown = null;                                                             // the item in the stacker's hand, whoever that is
function land() { const h = hand.item; if (!h || !M) return; const l = M.T.below(h.kind, h.x, h.y, h.a); h.land = l.y; h.ok = l.ok; h.neat = l.ok && !stage.blind && M.T.neat(h.kind, h.x, l.y, h.a); act({ k: 'aim', x: h.x, y: h.y, a: h.a }); }
function drop() { const h = hand.item; if (!h || S()?.phase !== 'build') return; const from = { ...h, a: hand.goal }; if (M.far) { const l = M.T.below(h.kind, h.x, h.y, hand.goal); falling = { ...from, land: l.y, t: 0, last: Math.max(0, ...M.T.items.map(i => i.id)) }; } act({ k: 'drop', x: h.x, y: h.y, a: hand.goal }); hand.let(); sound.buzz(12); }
// On a phone that isn't running the game, what you let go of starts falling at once, and joins up with the host's when that arrives.
let falling = null;
function catchUp(dt) { const f = falling; if (!f) return; f.t += dt; const v = Math.max(3, (f.y - f.land) * 7); f.y = Math.max(f.land, f.y - v * dt); let q = now.items.find(q => q.id > f.last && q.kind === f.kind); if (f.t > 1.2 || q && (q.y <= f.y + 0.03 || !M.T.get(q.id)?.air)) { falling = null; return; } if (!q) now.items.push(q = { id: 'f', kind: f.kind, grease: f.grease }); q.x = f.x; q.y = f.y; q.a = f.a; }

// ---- screens ----------------------------------------------------------------------------------
function show(at) { screen = at; body.dataset.at = at; if (at === 'home') greet(); if (at === 'home') { $('goBack').hidden = !save.game; $('goBack').textContent = save.game?.net ? 'Get back in' : 'Carry on last game'; } }
const text = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; }, hide = (id, h) => { const e = $(id); if (e.hidden !== h) e.hidden = h; };
function pop(t, ms = 1000) { const e = $('say'); e.textContent = t; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); clearTimeout(pop.t); pop.t = setTimeout(() => { e.textContent = ''; }, ms); }

function people() {
  const box = $('people'); box.innerHTML = '';
  for (let i = 0; i < save.many; i++) {
    const row = el('div', 'who', `<button class="pic" type="button" aria-label="Dress up ${esc(save.names[i])}" style="--p:${PLAYER[save.looks[i].c].c}"><img src="${portrait(save.looks[i])}" alt=""></button><input maxlength="12" autocomplete="off" spellcheck="false" enterkeyhint="done" aria-label="Name of player ${i + 1}" value="${esc(save.names[i])}">`), box2 = row.querySelector('input');
    box2.onfocus = () => box2.select(); box2.onkeydown = e => { if (e.key === 'Enter') box2.blur(); }; box2.onchange = () => { save.names[i] = box2.value.trim() || ['Dot', 'Bert', 'Olga', 'Stan'][i]; box2.value = save.names[i]; keep(); };
    row.querySelector('.pic').onclick = () => dress(i);
    if (save.many > 2) { const x = el('button', 'x', '✕'); x.type = 'button'; x.ariaLabel = `Remove ${save.names[i]}`; x.onclick = () => { save.names.push(save.names.splice(i, 1)[0]); save.looks.push(save.looks.splice(i, 1)[0]); save.many--; keep(); people(); }; row.append(x); } box.append(row);
  }
  $('addOne').hidden = save.many > 3;
}
// A picture of each thing in the van, for the cards. The flat ones do until the first is needed.
const album = [...KINDS]; let frames = 0;   // one at a time while the first screen is up, because all twelve at once would hold up a slow phone
function photo() { const k = album.shift(), d = ITEMS[k]; setIcon(k, stage.snap(stage.mesh(k), 240, 150, Math.max(d.w, d.h * 1.45, 1.05) * 1.18, 0, -0.45)); }
// A picture of a worker from the chest up. Made once for each look.
const pics = new Map();
function portrait(look, mood = 'calm') { const key = JSON.stringify(look) + mood; if (!pics.has(key)) { const w = new Worker(look); w.always = mood; w.pose = 'wave'; w.t = 0; for (let i = 0; i < 30; i++) w.step(0.03); const url = stage.snap(w.root, 200, 200, 1.72, 1.12 * w.spine, 0.12); if (look.p && !artReady(look.p)) return url; pics.set(key, url); } return pics.get(key); }

// ---- dressing up ----
let model = null, dressing = 0;
const RAILS = [['hat', 'Hat', HATS], ['outfit', 'Outfit', OUTFITS], ['extra', 'Extra', EXTRAS], ['tall', 'Height', TALL], ['round', 'Shape', ROUND]];
function dress(i) {
  dressing = i; const L = save.looks[i]; if (model) stage.scene.remove(model.root); model = new Worker(L); model.root.position.set(0, 0, 0); stage.scene.add(model.root); model.play('wave', 2);
  $('dressName').textContent = save.names[i]; const free = c => !save.looks.slice(0, save.many).some((q, k) => k !== i && q.c === c);
  $('colours').replaceChildren(...PLAYER.map((p, c) => { const b = el('button', 'blob'); b.type = 'button'; b.style.background = p.c; b.setAttribute('aria-label', p.name); b.setAttribute('aria-pressed', L.c === c); b.onclick = () => { const other = save.looks.findIndex((q, k) => k !== i && q.c === c); if (other >= 0) save.looks[other] = { ...save.looks[other], c: L.c }; change({ c }); }; if (!free(c)) b.classList.add('taken'); return b; }));
  $('rails').replaceChildren(...RAILS.map(([k, name, list]) => { const r = el('div', 'rail', `<span>${name}</span><button type="button" aria-label="Previous ${name.toLowerCase()}">‹</button><b>${list[L[k]]}</b><button type="button" aria-label="Next ${name.toLowerCase()}">›</button>`), [a, b] = r.querySelectorAll('button'); a.onclick = () => change({ [k]: (L[k] + list.length - 1) % list.length }); b.onclick = () => change({ [k]: (L[k] + 1) % list.length }); return r; })); show('dress');
}
// ---- painting ----
const easel = new Easel(stage); let brush = 'big';
function studio() {
  const L = save.looks[dressing]; stage.scene.remove(model.root); model = new Worker({ ...L, hat: 0, outfit: 0, extra: 0, p: 'live' }); model.rest('still'); model.pose = 'still'; model.root.position.set(0, 0, 0); stage.scene.add(model.root); easel.open(L.p, model); tools(); show('paint');
}
function tools() {
  $('paints').replaceChildren(...PAINTS.map(([name, c]) => { const b = el('button', 'blob'); b.type = 'button'; b.style.background = c; b.setAttribute('aria-label', name); b.setAttribute('aria-pressed', easel.colour === c); b.onclick = () => { easel.colour = c; tools(); }; return b; }));
  for (const [id, k] of [['brushBig', 'big'], ['brushSmall', 'small'], ['brushFill', 'fill']]) { $(id).setAttribute('aria-pressed', brush === k); $(id).onclick = () => { brush = k; easel.fill = k === 'fill'; easel.r = k === 'small' ? 0.028 : 0.075; tools(); }; } $('paintUndo').disabled = !easel.past.length; $('paintBin').hidden = !easel.touched; body.style.setProperty('--pick', easel.colour);
}
{ const s = $('paint'); let finger = null; s.addEventListener('pointerdown', e => { if (e.target !== s || finger !== null) return; if (easel.down(e.clientX, e.clientY)) { finger = e.pointerId; try { s.setPointerCapture(finger); } catch { /* a made-up touch */ } if (easel.fill) { model.hit(0.3); sound.hear('drop'); } } });
  s.addEventListener('pointermove', e => { if (e.pointerId === finger) for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) easel.move(q.clientX, q.clientY); }); const end = e => { if (e.pointerId !== finger) return; finger = null; easel.up(); tools(); }; s.addEventListener('pointerup', end); s.addEventListener('pointercancel', end); }
function painted(p) { if (p !== null) { save.looks[dressing] = { ...save.looks[dressing], auto: undefined, p }; keep(); hang(); } dress(dressing); }
const hang = () => storeArt([...save.looks, ...S()?.players.map(p => p.look) || []].map(l => l.p).filter(Boolean));   // the paintings worth keeping on this phone
$('dressPaint').onclick = studio; $('paintUndo').onclick = () => { easel.undo(); tools(); }; $('paintBin').onclick = () => painted(undefined); $('paintDone').onclick = () => painted(easel.done());
whenReady(() => { if (screen === 'lobby') lobby(); else if (screen === 'setup') people(); });
// ---- own phones ----
function lobby(quiet) {
  if (screen === 'pair' && quiet || screen === 'dress' || screen === 'paint') return; net.done(); const L = party.list, n = L.length; $('lobbyList').replaceChildren(...L.map(p => { const me = p.pid === pid, r = el('div', 'who', `<${me ? 'button type="button" aria-label="Dress up"' : 'div'} class="pic" style="--p:${PLAYER[p.look.c].c}"><img src="${portrait(p.look)}" alt=""></${me ? 'button' : 'div'}>${me ? `<input maxlength="12" autocomplete="off" spellcheck="false" enterkeyhint="done" aria-label="Your name" value="${esc(p.name)}">` : `<b>${esc(p.name)}</b>`}`); if (me) { r.querySelector('.pic').onclick = () => dress(0); const q = r.querySelector('input'); q.onfocus = () => q.select(); q.onkeydown = e => { if (e.key === 'Enter') q.blur(); }; q.onchange = () => { save.names[0] = q.value.trim() || 'Dot'; keep(); party.changed(); }; } return r; }));
  hide('addPhone', !net.hosting() || n > 3); hide('lobbyGo', !net.hosting()); $('lobbyGo').disabled = n < 2; text('lobbySay', net.hosting() ? n < 2 ? 'Add at least one more phone.' : '' : `${L[0]?.name || 'The other phone'} starts the game when everyone’s in.`); show('lobby');
}
function pairUp(saved) { $('hostFace').src = portrait(save.looks[0], 'cheer'); party.open(saved, saved ? 'If somebody is still in the game, join them. Their code is in the pause menu. If not, start it again here.' : ''); show('pair'); }
// Somebody has paused, dropped out or locked their phone. It holds the game up for everyone.
function showHalt() {
  if (!M || !party.on) return; const H = party.halts, P = S().players, [i, why] = [...H][0] || [], who = P[i]?.name, me = i === party.me, out = P.filter(p => p.away).map(p => p.name).join(', ').replace(/, ([^,]*)$/, ' and $1');
  if (!H.size) { if (screen === 'paused') show('play'); return; } if (screen !== 'pair') { $('pauseSet').append($('switches')); show('paused'); }
  text('pTitle', why === 'alone' ? `${out || 'Everyone'} dropped out` : why === 'locked' ? `${who}’s phone is asleep` : me ? 'Paused' : `${who} paused the game`); text('pMore', why === 'alone' ? 'The tower is safe. Let them back in with one scan.' : why === 'locked' ? 'The game carries on when it wakes up.' : out ? `${out} dropped out.` : party.host ? '' : `To let somebody in, open this menu on ${P.find(p => p.seat === net.hostSeat())?.name || 'the first'}’s phone.`);
  hide('resume', why === 'alone' || why === 'locked' && P[i].seat === net.hostSeat()); hide('letIn', !(party.host && P.some(p => p.away))); $('letIn').textContent = why === 'alone' ? 'Let them back in' : 'Let a phone in';
}
$('goTogether').onclick = () => pairUp(); $('hostGame').onclick = () => { party.begin(); }; $('addPhone').onclick = () => { show('pair'); net.more(); }; $('lobbyGo').onclick = () => party.start(); $('letIn').onclick = () => { show('pair'); party.letIn(); };
$('lobbyBack').onclick = () => { party.leave(); show('home'); };
$('pairBack').onclick = () => { if (net.back()) return; if (M) { net.done(); show('paused'); showHalt(); } else if (net.hosting() && party.list.length > 1) lobby(); else { party.leave(); show('home'); } };
document.addEventListener('visibilitychange', () => { if (M && party.on) party.halt(document.hidden ? 'locked' : ''); });
function change(more) { save.looks[dressing] = { ...save.looks[dressing], auto: undefined, ...more }; keep(); dress(dressing); model.hit(0.6, Math.random() < 0.5 ? 1 : -1); }
function dressed() { if (model) stage.scene.remove(model.root); model = null; if (party.on) { screen = 'lobby'; party.changed(); if (!net.hosting()) lobby(); } else { people(); show('setup'); } }
$('dressDone').onclick = dressed; $('dressPoke').onclick = () => model?.play(['dance', 'faint', 'clap', 'wiggle'][Math.floor(Math.random() * 4)]);
// ---- practice, and settings ----
$('goBot').onclick = () => { const L = save.looks[0], c = [1, 2, 3, 0].find(c => c !== L.c); begin(new Match({ players: [{ name: save.names[0], look: L }, { name: 'Nigel', look: { ...fresh(c), hat: 4, extra: 3 }, bot: true }], mode: 'live' })); };
$('goSet').onclick = () => { $('setHere').append($('switches')); show('settings'); }; $('setBack').onclick = () => show('home');
const SWITCH = { sound: v => sound.setOn('sfx', v), music: v => sound.setOn('music', v), buzz: v => sound.setOn('buzz', v), shake: v => { stage.calm = !v; }, plain: v => { if (v) stage.setLevel(0); else if (stage.level === 0 && !stage.weak) stage.setLevel(2); } };
for (const [k, f] of Object.entries(SWITCH)) { const b = $('sw-' + k), draw = () => b.setAttribute('aria-checked', !!save[k]); b.onclick = () => { save[k] = !save[k]; draw(); f(save[k]); keep(); if (k === 'buzz') sound.buzz(40); }; draw(); f(save[k]); }
addEventListener('pointerdown', sound.unlock, true); addEventListener('click', sound.unlock, true); addEventListener('keydown', sound.unlock, true); addEventListener('click', e => { const b = e.target.closest?.('button'); if (b && !b.disabled && b.id !== 'turn' && !b.dataset.k) sound.hear('tap'); }, true);
$('goPass').onclick = () => { people(); show('setup'); };
$('addOne').onclick = () => { save.many++; keep(); people(); };
$('start').onclick = () => begin(new Match({ players: save.names.slice(0, save.many).map((name, i) => ({ name, look: save.looks[i] })), mode: 'pass' }));
$('goBack').onclick = () => { if (save.game.net) return pairUp(save.game); try { begin(Match.load(save.game)); } catch { leave(true); } };
$('setupBack').onclick = $('howBack').onclick = () => show('home'); $('goHow').onclick = () => { $('howTricks').innerHTML = TRICKS.map(k => `<div><img src="${trickIcon(k)}" alt=""><p><b>${SABOTAGE[k].name}</b>, ${plural(SABOTAGE[k].cost, 'token')}. ${SABOTAGE[k].what}. ${SABOTAGE[k].back}.</p></div>`).join(''); show('how'); };
let bots = [], rowdy = 0;
function begin(m) { falling = null; tidy(); bots = m.far ? [] : m.S.players.flatMap((p, i) => p.bot ? [new Bot(i)] : []); street.away(); fun.clear(); sparkly.clear(); fun.on.choose = m.mode === 'pass' ? i => { asker = i; } : null; spy.reset(); shown = null; if (model) { stage.scene.remove(model.root); model = null; } M = m; acc = 0; hand.let(); fx.clear(); crew.set(S().players); hang(); chips(true); if (screen !== 'pair' || m.far) show('play'); seen = ''; refresh(); if (party.on) showHalt(); }
function leave(forget) { M = null; tidy(); party.leave(); fun.clear(); spy.reset(); shown = null; crew.clear(); fx.clear(); hand.let(); if (forget) { save.game = null; keep(); } show('home'); }
$('pause').onclick = () => { if (party.on) return party.halt('paused'); hide('letIn', true); hide('resume', false); text('pTitle', 'Paused'); text('pMore', ''); $('pauseSet').append($('switches')); show('paused'); }; $('resume').onclick = () => { if (party.on) party.halt('go'); else show('play'); }; $('quit').onclick = () => leave(false); $('sQuit').onclick = () => leave(true);
$('again').onclick = () => { if (party.on) { if (party.host) party.again(); else net.toHost({ T: 'again' }); } else { const { players, order } = S(); begin(new Match({ players: players.map(({ name, look, bot, wins }) => ({ name, look, bot, wins })), mode: M.mode, order: [...order.slice(1), order[0]] })); } };
$('readyGo').onclick = () => act({ k: 'go' }); $('turn').onpointerdown = e => { e.preventDefault(); hand.turn(); }; $('turn').onclick = e => { if (!e.detail) hand.turn(); };
addEventListener('keydown', e => { if (e.key === ' ' && screen === 'play' && hand.item && !e.repeat) { e.preventDefault(); drop(); } });
window.pfBack = { deep: () => screen !== 'home', go: () => fun.shown ? fun.open(false) : ({ play: () => $('pause').click(), paused: () => $('resume').click(), dress: dressed, paint: () => $('paintDone').click(), pair: () => $('pairBack').click(), lobby: () => $('lobbyBack').click(), scores: () => leave(S().phase === 'final') }[screen] || (() => show('home')))() };

// ---- what's on screen while playing -------------------------------------------------------------
let seen = '', ticked = 0;
const high = h => `${h.toFixed(1)} m`, rival = () => own() ? me() : M.here.find(i => i !== S().who) ?? -1;   // who the wrecking buttons belong to
function tidy() { finale.clear(); flying.clear(); neats.clear(); slow = 0; stage.rays = 0; $('floats').replaceChildren(); $('stands').replaceChildren(); $('scores').classList.remove('told'); }
// Words that rise from a place on the tower and fade.
function float(t, x, y, cls = '') { const e = el('b', 'float ' + cls, esc(t)), [a, b] = stage.toScreen(x, y, 0.5); $('floats').append(e); const w = e.offsetWidth / 2, X = Math.max(8 + w, Math.min(innerWidth - 8 - w, a)), at = (up, k) => `translate(${X - w}px, ${Math.max(110, b) - 20 - up}px) scale(${k})`; e.animate([{ transform: at(0, 0.4), opacity: 0 }, { transform: at(20, 1.15), opacity: 1, offset: 0.18 }, { transform: at(26, 1), opacity: 1, offset: 0.7 }, { transform: at(54, 0.95), opacity: 0 }], { duration: 950, easing: 'ease-out', fill: 'both' }).onfinish = () => e.remove(); }
// Something has touched down: dust, a thump that runs down the tower, and a cheer if it was right in the middle.
const flying = new Set(), neats = new Map(); let slow = 0;
function touchdowns(T) {
  for (const it of T.items) { if (it.air) { flying.add(it.id); if (Math.random() < 0.6) { const p = it.body.getPosition(), r = reach(it.kind, it.body.getAngle()); fx.puff(p.x + (Math.random() - 0.5) * r.x * 2, p.y + r.up, 0, { c: '#ffffff', r: 0.05, life: 0.28, vy: 2 }); } continue; } if (!flying.delete(it.id) || T.fallen.has(it.id)) continue;
    const p = it.body.getPosition(), r = reach(it.kind, it.body.getAngle()), y = p.y + r.down, big = Math.min(1, ITEMS[it.kind].mass / 6), n = neats.get(it.id); neats.delete(it.id); stage.hit(it.id, 8 + big * 5); stage.wave(y, 5 + big * 6); stage.kick = Math.max(stage.kick, 0.006 + big * 0.012);
    for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1; fx.puff(p.x + s * r.x * 0.9, y + 0.03, Math.random() * 0.8 - 0.3, { vx: s * (0.8 + Math.random() * 1.8), vy: 0.2 + Math.random() * 0.6, r: 0.06 + Math.random() * 0.07 * (1 + big), life: 0.35 + Math.random() * 0.25, c: n ? ['#ffc814', '#fff3c4'][i % 4 >> 1] : '#ffffff' }); } if (!M) continue;
    sound.hear('thump', 0.4 + big * 0.6); if (!n) continue; float(n > 1 ? `Perfect ×${n}` : 'Perfect!', p.x, p.y, 'gold'); sound.hear('perfect', n); fx.burst(p.x, y, 14 + Math.min(4, n) * 5, { c: ['#ffc814', '#ffffff', '#ff9b2f'], r: 0.07, life: 0.7, g: -3 }, 3.4); stage.kick = 0.028; if (mine()) sound.buzz([15, 30, 25]); crew.get(S().who)?.feel('cheer', 1); if (n % 3 === 0) street.react('cheer', 2);
  }
}
function chips(fresh) {
  const box = $('chips'), P = S().players; if (fresh || box.children.length !== P.length) box.replaceChildren(...P.map(p => { const c = el('div', 'chip', `<img src="${portrait(p.look)}" alt=""><b></b><span class="tok"></span>`); c.style.setProperty('--p', PLAYER[p.look.c].c); c.style.setProperty('--pt', PLAYER[p.look.c].t); return c; }));
  P.forEach((p, i) => { const c = box.children[i], on = S().who === i && S().phase !== 'final', key = [p.name, p.h, p.wins, on, p.away].join(); if (c.dataset.key === key) return; c.dataset.key = key; c.children[1].textContent = p.h === null ? p.name : p.h.toFixed(1); c.children[1].classList.toggle('done', p.h !== null); c.children[2].textContent = p.wins || ''; c.children[2].title = plural(p.wins, 'win'); c.classList.toggle('on', on); c.classList.toggle('away', !!p.away); });
}
function saveGame(over) { save.game = over ? null : { ...M.save(), ...(party.on ? { net: { me: party.me } } : {}) }; keep(); }
function phase() {                                                         // once, whenever the game moves on
  const s = S(), p = s.players[s.who], c = PLAYER[p.look.c], my = mine();
  body.style.setProperty('--me', c.c); body.style.setProperty('--med', c.d); body.style.setProperty('--met', c.t); if (screen === 'scores' && s.phase !== 'final') show('play'); spy.quick = !own();
  const live = ['count', 'build'].includes(s.phase); for (const [id, on] of [['ready', s.phase === 'ready'], ['place', s.phase === 'build' && my], ['spy', live && M.sabotage && (!own() || !my)], ['clock', ['build', 'hold'].includes(s.phase)], ['tall', ['build', 'hold'].includes(s.phase)], ['waiting', s.phase === 'count' || s.phase === 'hold'], ['done', s.phase === 'result']]) hide(id, !on);
  if (s.phase !== 'build') { hand.let(); shown = null; falling = null; } if (!live) spy.reset(); ticked = 0; fx.smoke(false); $('edge').classList.remove('on'); stage.rays = s.phase === 'result' && p.h > 0 && p.h === M.best ? 0.9 : 0; if (s.phase !== 'final' && finale.on) tidy();
  if (s.phase === 'ready') { $('readyFace').src = portrait(p.look, 'cheer'); text('readyName', `${p.name} builds`); text('readyMore', `${RULES.build} seconds. ${s.players.length > 2 ? 'Everyone else' : s.players[M.here.find(i => i !== s.who) ?? 0].name} wrecks it with the buttons at the top.`); }
  if (s.phase === 'count') { text('waiting', own() && my ? 'Your turn! Build it high' : `${p.name} is building`); if (!M.far || !my) saveGame(); }
  if (s.phase === 'hold') text('waiting', 'Time’s up! Will it stand?');
  if (s.phase === 'result') { const W = s.players.filter(q => q !== p && q.h !== null), top = Math.max(0, ...W.map(q => q.h)); $('doneFace').src = portrait(p.look, p.h > top ? 'cheer' : 'cry'); text('doneHigh', high(0)); text('doneSay', !p.h ? 'Nothing left standing' : !W.length ? `${p.name} sets the height to beat` : p.h > top ? `${p.name} takes the lead` : p.h === top ? 'Dead level' : `${high(top - p.h)} short`); saveGame(); }
  if (s.phase === 'final') { saveGame(true); show('scores'); scores(); }
}
function refresh() {
  const s = S(); if (!s) return; const key = [s.phase, s.who].join(); if (key !== seen) { seen = key; phase(); } if (!M) return; chips(); if (['count', 'build'].includes(s.phase)) spy.frame(M, rival());
  if (s.phase === 'count') { const n = RULES.count - Math.floor(s.t / 60); if (n !== ticked && n > 0) { ticked = n; pop(n, 900); sound.hear('late'); } return; }
  if (s.phase === 'result') { const h = s.players[s.who].h || 0, u = Math.min(1, s.t / 50), n = Math.floor(h * u * 4); text('doneHigh', high(h * (1 - (1 - u) ** 3))); if (n !== ticked) { ticked = n; if (u < 1) sound.hear('tock'); } return; }
  if (s.phase === 'hold') text('tall', high(M.height));
  if (s.phase !== 'build') return; const left = Math.ceil(s.left / 60), h = M.height, c = $('clock').classList; text('left', left); if (h > high.was + 0.05) { $('tall').classList.remove('up'); void $('tall').offsetWidth; $('tall').classList.add('up'); } high.was = h; text('tall', high(h)); $('ring').style.strokeDashoffset = 100 - s.left / RULES.build / 0.6; c.toggle('late', left <= 10); c.toggle('last', left <= 5);
  const best = M.best; if (best && h > best && !happened.lead) { happened.lead = true; pop('In the lead!', 900); sound.hear('lead'); street.react('cheer', 2); fx.confetti(0, h + 1, 24); }
  if (left !== ticked) { ticked = left; if (left === RULES.build) { pop('Go!', 700); sound.hear('go'); sound.buzz([30, 60, 30]); } if (left <= 10) sound.hear('late'); if (left === 10) pop('10 seconds!', 900); if (left <= 5 && left) { pop(left, 800); $('edge').classList.add('on'); } }
  if (!mine()) { const q = s.item; fx.smoke(false); if (!q) shown = null; else if (!shown || shown.kind !== q.kind || Math.abs(shown.x - q.x) + Math.abs(shown.y - q.y) + Math.abs(shown.a - q.a) > 0.002) { const l = M.T.below(q.kind, q.x, q.y, q.a); shown = { kind: q.kind, x: q.x, y: q.y, a: q.a, land: l.y, ok: l.ok }; } return; }
  fx.smoke(s.smoke > 0); if (fx.cloud) fx.cloud.left = s.smoke / 40; const q = s.item, id = q && `${s.who}-${s.n}`;
  if (!q) hand.let(); else if (hand.item?.id !== id) { hand.take(q.kind, M.T.top() + 1.5); hand.item.id = id; $('next').src = itemIcon(M.kind(s.n + 1)); hide('hint', s.n > 1); } else if (hand.item.kind !== q.kind) hand.item.kind = q.kind;
}
// The dotted line across the tower at the height to beat.
function target() { const s = S(), b = s && s.phase !== 'final' && s.phase !== 'result' && screen === 'play' ? M.best : 0; hide('beat', !b); if (s && !$('tall').hidden) { const t = stage.toScreen(0, M.T.top())[1], up = b && M.height > b; $('tall').style.transform = `translateY(${Math.max(110, Math.min(stage.h - 150, t - (up ? 43 : 0)))}px)`; } if (!b) return; const y = stage.toScreen(0, b + 1)[1]; $('beat').style.transform = `translateY(${Math.max(128, Math.min(stage.h + 40, y))}px)`; $('beat').classList.toggle('below', M.height > b); text('beatBy', `${s.players.find(p => p.h === b)?.name || ''} ${high(b)}`); }
// The face and name behind a sabotage, and how to fight back.
function culprit(i, k, back) { const p = S().players[i], who = own() || S().players.length < 3 ? `${esc(p.name)}: ` : '', c = $('culprit'); c.style.setProperty('--p', PLAYER[p.look.c].c); c.style.setProperty('--pt', PLAYER[p.look.c].t); c.innerHTML = `<img src="${trickIcon(k)}" alt=""><span><b>${who}${SABOTAGE[k].name}!</b>${back ? `<small>${SABOTAGE[k].back}</small>` : ''}</span>`; hide('culprit', false); clearTimeout(culprit.t); culprit.t = setTimeout(() => hide('culprit', true), 1900); }

// Everyone's tower goes up beside the others, shortest first, and then who won.
function scores() {
  const s = S(), W = M.winners(), P = s.players, wins = P.filter(p => p.wins); W.forEach(i => crew.get(i)?.rest('dance'));
  text('sSub', wins.reduce((n, p) => n + p.wins, 0) > 1 ? 'Wins: ' + P.map(p => `${p.name} ${p.wins}`).join(', ') : W.length ? `Tallest tower: ${high(M.best)}` : 'Every tower fell'); text('sTitle', W.length > 1 ? `${W.map(i => P[i].name).join(', ').replace(/, ([^,]*)$/, ' and $1')} share it` : W.length ? `${P[W[0]].name} wins!` : 'Nobody wins');
  const tags = P.map((p, i) => { const e = el('span', 'stand', `${esc(p.name)}<b></b>`); $('stands').append(e); return e; }); $('stands').classList.toggle('many', P.length > 2);
  finale.begin(P, W, {
    up(i, q) { sound.hear('up-gust'); sound.hear('bank', Math.min(3, Math.round(q.h / 2))); tags[i].classList.add('in'); fx.burst(q.x, 1.1, 16, { c: '#fff', r: 0.16 }, 3); stage.kick = 0.02; },
    label(i, x, y, h) { tags[i].style.transform = `translate(${x}px, ${Math.max(8, y)}px) translate(-50%, -50%)`; if (h !== null) { const t = P[i].h === null ? 'Missed' : high(h), b = tags[i].lastChild; if (b.textContent !== t) b.textContent = t; } },
    done() { $('scores').classList.add('told'); sound.hear('win'); stage.rays = W.length ? 1 : 0; street.react(W.length ? 'cheer' : 'shock', 4); const at = M; W.forEach(i => { tags[i].classList.add('won'); crew.get(i)?.play('dance', 60); }); P.forEach((p, i) => { if (!W.includes(i)) crew.get(i)?.play(i % 2 ? 'cry' : 'clap', 4); }); [0, 500, 1100, 1900].forEach((t, n) => setTimeout(() => { if (M === at && finale.on) for (const i of W) { const q = finale.L[i]; fx.confetti(q.x + (n % 2 ? 0.8 : -0.8) * (n > 0), q.top + 1, 40); } }, t)); }
  });
}
function happened(e) {
  noise(e); const s = S();
  if (e.k === 'hit') { stage.hit(e.a, e.force); stage.hit(e.b, e.force); if (e.force > 9) stage.shake = Math.min(0.1, stage.shake + e.force * 0.002); }
  if (e.k === 'windup') {
    crew.get(e.i)?.play(e.trick); const quick = Math.min(0.5, RULES.windup), wait = RULES.windup - quick;
    if (e.trick === 'shoe') fx.fly('shoe', crew.hands(e.i), [e.x - e.way * 0.35, e.y, 0], quick, wait); if (e.trick === 'pigeon') fx.fly('pigeon', crew.hands(e.i), [e.x, M.T.top(), 0.15], quick, wait); if (e.trick === 'smoke') fx.fly('smoke', crew.hands(e.i), [0, M.T.top(), 0.5], quick, wait);
  }
  if (e.k === 'strike') { if (mine()) culprit(e.i, e.trick, e.trick !== 'shoe'); if (e.trick === 'gust') fx.wind(e.way, 1.6); const h = hand.item || shown; if (e.trick === 'swap' && h) fx.burst(h.x, h.y, 26, { c: ['#fff', '#ffe08a', '#ff7fb0'], r: 0.16 }, 3); if (e.trick === 'grease' && h) fx.burst(h.x, h.y, 16, { c: '#7ccf3f', g: -6, r: 0.09 }, 2.4); }
  if (e.k === 'flap') { const b = now?.birds.find(q => q[0] === e.id); if (b) fx.burst(b[1], b[2], 4, { c: '#fff', g: -1.5, r: 0.06 }, 1.6); stage.shake = Math.max(stage.shake, 0.03); }
  if (e.k === 'fell') { const it = M?.T.get(e.id); if (it) { const q = it.body.getPosition(); fx.burst(q.x, 0.15, 14, { c: ['#fff', '#e8e0f2'], r: 0.16 }, 2.6); } falls.push(performance.now()); falls = falls.filter(t => falls.at(-1) - t < 1500); if (falls.length === 3) { street.react('shock', 2); const by = s.players[e.by] && crew.get(e.by); crew.get(s.who)?.play('panic', 1.6); (by ? [by] : crew.all.filter(w => w.i !== s.who)).forEach(w => w.play('laugh', 2)); pop('Timber!', 900); sound.hear('crash'); sound.buzz([80, 40, 160]); stage.shake = 0.12; if (!M.far) slow = 0.9; } }
  if (e.k === 'phase' && e.phase === 'count') { street.away(); falls = []; flying.clear(); neats.clear(); }
  if (e.k === 'result') { const w = crew.get(e.i); if (e.best) { w?.play('dance', 3.4); street.react('cheer', 3); fx.confetti(0, stage.look, 70); if (e.h >= 6) street.arrive(); } else { w?.play('cry', 3); crew.all.forEach(q => q !== w && q.play('laugh', 2.4)); } }
  if (e.k === 'drop') { if (e.neat) neats.set(e.id, e.neat); const h = Math.floor(M.height / 5); if (h > (happened.mark || 0) && h) { pop(`${h * 5} metres!`, 800); street.react('cheer', 2); sound.hear('bank', 3); crew.get(s.who)?.feel('cheer', 1.5); } happened.mark = Math.max(h, happened.mark || 0); }
  if (e.k === 'phase' && e.phase === 'build') { happened.mark = high.was = 0; happened.lead = false; }
}
let falls = [];

// What everything sounds and feels like.
function noise(e) {
  if (!M) return; if (e.k === 'hit') { const k = (M.T.get(e.a) || M.T.get(e.b))?.kind; if (k) sound.knock(k, e.force); if (mine() && e.force > 14) sound.buzz(Math.min(35, e.force)); return; }
  if (e.k === 'phase' && e.phase === 'hold') sound.hear('blame'); if (e.k === 'drop') sound.hear('drop'); if (e.k === 'windup') sound.hear('up-' + e.trick); if (e.k === 'strike') { sound.hear(e.trick); if (mine()) sound.buzz(60); } if (e.k === 'flap') sound.hear('flap'); if (e.k === 'shooed') sound.hear('shooed'); if (e.k === 'hop') sound.hear('meow'); if (e.k === 'fell') sound.hear('slip'); if (e.k === 'result') sound.hear(e.best ? 'van' : 'crash'); if (bots.length) tease(e);
}
// The computer enjoys itself too.
function tease(e) {
  const i = bots[0].i, mood = e.k === 'result' ? (e.i === i) === e.best ? 'cheer' : e.i === i ? 'cry' : 'laugh' : e.k === 'fell' && S().who !== i ? 'laugh' : e.k === 'strike' ? e.i === i ? 'cheeky' : 'angry' : ''; if (!mood || performance.now() < rowdy || Math.random() > 0.4) return; rowdy = performance.now() + 6000;
  const at = M; setTimeout(() => { if (M === at && screen === 'play') fun.got({ a: 'say', i, mood, big: 0 }); }, 400);
}
// The tower groans when it leans, more often and louder the further it goes.
let groan = 0;
function atmosphere(dt) {
  const s = S(), T = M?.T, lean = M && screen === 'play' ? T.lean() : 0; groan -= dt * (0.4 + lean * 2.4); if (lean > 0.25 && groan < 0 && T.items.length > 1) { groan = 1 + Math.random() * 0.6; sound.hear('creak', lean); }
  // In a game on several phones only the one running it plays the band, so they don't clash.
  const guest = party.on && !party.host; if (!M) sound.setTune('van', { off: guest }); else sound.setTune(['result', 'final', 'ready'].includes(s.phase) ? 'van' : s.phase === 'build' && s.left < 900 ? 'high' : 'stack', { off: guest || s.phase === 'hold', quiet: s.phase === 'final' || screen === 'paused' ? 2 : 0 });
}

// ---- time ---------------------------------------------------------------------------------------
const demo = { T: null, t: 0, n: 0 };                                        // the tower behind the first screen, built and knocked down for ever
const DEMO = [['sofa', 0, 0], ['washer', 0.03, 0], ['bathtub', 0, 0], ['mattress', 0.05, 0], ['armchair', 0, 0], ['cat', 0.1, 0]];
function idle(dt) {
  const d = demo; if (!d.T) { d.T = new Tower(); d.t = 0.6; d.n = 0; } if (screen !== 'home') return d.T; d.t -= dt;
  if (d.t < 0 && d.n < DEMO.length) { const [k, x, a] = DEMO[d.n++]; d.T.release(k, x, d.T.top() + 2.2, a, 0, true); d.t = d.n === DEMO.length ? 4 : 1.1; }
  else if (d.t < 0 && d.n === DEMO.length) { d.n++; d.t = 4; const y = d.T.top(); for (const [k, h] of [[1, 0.5], [2.4, 1.3]]) d.T.shoe(0, y - h, 1, 5 * k); greeters[0]?.play('shoe', 0.6); setTimeout(() => { greeters[0]?.play('laugh', 2.6); greeters[1]?.play('panic', 1.6); }, 500); street.react('shock', 2.5); }
  else if (d.t < 0) { for (const it of d.T.items) { const p = it.body.getPosition(); fx.burst(p.x, p.y, 8, { c: '#fff', r: 0.16 }, 2); } d.T = new Tower(); d.t = 0.5; d.n = 0; }
  return d.T;
}
// Two of the crew stand either side of it.
let greeters = [];
function greet() { for (const w of greeters) stage.scene.remove(w.root); greeters = [0, 1].map(i => { const w = new Worker(save.looks[i]); w.root.position.set(i ? 1.86 : -1.86, 0, 0.8); w.root.scale.setScalar(1.0); w.facing = i ? -0.4 : 0.4; w.play('wave', 2 + i); stage.scene.add(w.root); return w; }); }
function hosts(dt) { const on = screen === 'home'; street.front.visible = !on && !finale.on; for (const w of greeters) { w.root.visible = on; if (!on) continue; if (!w.left && Math.random() < dt * 0.12) w.play(['wave', 'clap', 'dance', 'wiggle'][Math.floor(Math.random() * 4)], 1.8); w.step(dt); } }
const picture = T => ({ ...plainPicture(T), ...(M?.far && T === M.T ? M.view : {}) }), plainPicture = T => ({ items: T.items.map(i => { const p = i.body.getPosition(); return { id: i.id, kind: i.kind, x: p.x, y: p.y, a: i.body.getAngle(), grease: i.grease, air: i.air }; }), birds: T.birds.map(b => { const it = T.get(b.on), p = it?.body.getWorldPoint(b.at); return [b.id, p?.x ?? 0, p?.y ?? -9, b.t]; }), shoes: T.things.map(q => { const p = q.body.getPosition(); return [q.id, p.x, p.y, q.body.getAngle()]; }) });
function advance(T) {
  was = new Map(T.items.map(i => { const p = i.body.getPosition(); return [i.id, [p.x, p.y, i.body.getAngle()]]; }));
  if (M && T === M.T) { M.step(); for (const b of bots) b.step(M); const L = M.events.splice(0); if (party.host) party.after(L); L.forEach(happened); } else { T.step(); T.events.splice(0).forEach(e => { if (e.k === 'hit') happened(e); }); }
}
let last = 0; const speed = params.has('debug') && +params.get('speed') || 1;   // test scripts hurry it along
function loop(time) {
  requestAnimationFrame(loop); if (album.length && ++frames % 6 === 0) photo(); else stage.pace(time - last); const dt = Math.min(0.05, (time - last) / 1000 || 0); last = time; const playing = M && (party.on ? !party.halted : screen === 'play'), front = !M;
  let T = M ? M.T : idle(dt); if (playing || front) { slow = Math.max(0, slow - dt); acc += dt * speed * (slow > 0.15 ? 0.3 : 1); while (acc >= STEP) { acc -= STEP; advance(T); T = M ? M.T : T; } if (playing) refresh(); T = M ? M.T : T; }
  hand.step(dt, T.top()); const u = acc / STEP; now = picture(T); for (const q of now.items) { const w = was.get(q.id); if (w) { q.x = w[0] + (q.x - w[0]) * u; q.y = w[1] + (q.y - w[1]) * u; q.a = w[2] + (q.a - w[2]) * u; } }
  let focus = null; const s = S();
  if (s?.phase === 'result') { const far = Math.max(0.85, (T.top() + 2.2) / stage.tall * 1.2); focus = { x: 0, y: stage.tall * far * 0.36 - 0.2, near: far }; }
  if (finale.on) focus = finale.focus; if (screen === 'home') { const wide = stage.w > stage.h * 1.2, a = wide ? 0 : $('home').querySelector('.line').offsetTop + 44, b = wide ? stage.h : $('home').querySelector('.stack').offsetTop - 6, m = Math.min(0.06, 5 / Math.max(90, b - a)); focus = { x: 0, y: (b - stage.h / 2) * m - 0.15, near: m * stage.h / stage.tall }; }
  if (model) { model.step(dt); if (screen !== 'paint') model.root.rotation.y += Math.sin(stage.time * 0.6) * 0.25; }
  if (M) { crew.holding = !!(hand.item || shown); crew.frame(dt, S().who, T.top(), stage.sway, S().players.map(p => p.away)); } if (screen === 'dress' || screen === 'paint') { const free = Math.max(0.25, 0.97 - $(screen).querySelector('.paper').offsetHeight / stage.h), see = (screen === 'dress' ? 2.15 : 2) / free; focus = { x: 0, y: (screen === 'dress' ? 0.95 : 0.72) - see * (0.5 - free / 2), near: Math.max(see, 2.1 * stage.h / stage.w) / stage.tall }; }
  const cover = !focus && screen === 'play' && !$('spy').hidden && !spy.quick ? $('spy').offsetHeight / stage.h : 0; stage.cover += (cover - stage.cover) * Math.min(1, dt * 5);
  atmosphere(dt); street.frame(dt); touchdowns(T); finale.frame(dt); hosts(dt); stage.set.visible = screen !== 'dress' && screen !== 'paint'; stage.tower.visible = stage.set.visible && !finale.on; stage.sway += (T.lean() - stage.sway) * dt * 2; target(); catchUp(dt); const held = hand.item || shown; if (held && s?.item) held.grease = s.item.grease; stage.hold(held); stage.sync(now.items, focus ? 0.002 : dt); fx.sync(now.birds, now.shoes, dt); fx.frame(dt, T.top()); stage.frame(dt, T.top(), focus);
  hide('funBtn', !funTime()); if (!funTime() && fun.shown) fun.open(false); if (M) fun.frame(dt); for (const i of sparkly) if (Math.random() < dt * 9) { const [x, y, z] = crew.heart(i); fx.puff(x + Math.random() - 0.5, y + Math.random() * 1.1 - 0.4, z + 0.3, { c: ['#ff6fd8', '#ffb400', '#ffffff', '#8f6be8'][Math.floor(Math.random() * 4)], r: 0.055, g: -0.6, life: 0.8 }); }
  if (M && screen === 'play' && ++tick % 2 === 0) tape($('side'), stage);
}
show('home'); if (net.invited) { party.invited(); show('pair'); }
if (params.has('tune')) import('./tune.js').then(m => m.panel());
if (params.has('debug')) window.__w = { look: more => { save.looks[0] = { ...save.looks[0], ...more }; }, crew, fun, sound, street, dress, easel, party, spy, net, RULES, get M() { return M; }, stage, hand, drop, begin, Match };
requestAnimationFrame(loop);
