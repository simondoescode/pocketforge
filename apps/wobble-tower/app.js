import { STEP, Tower } from './sim.js';
import { ITEMS, KINDS, TYPES } from './items.js';
import { CRASH, Match, RULES, SABOTAGE, TRICKS } from './rules.js';
import { Stage, outline } from './stage.js';
import { Hand } from './hand.js';
import { Fx } from './fx.js';
import { Scenery } from './scenery.js';
import { Tape } from './tape.js';
import { Crew, EXTRAS, HATS, OUTFITS, ROUND, TALL, Worker, fresh } from './workers.js';
import { Easel, PAINTS, add as addArt, data as artData, ready as artReady, store as storeArt, whenReady } from './paint.js';
import { Party } from './party.js';
import { Spy } from './spy.js';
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
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* storage is off */ } };

$('home').querySelector('h1').innerHTML = ['WOBBLE', 'TOWER'].map(w => [...w].map((c, i) => `<span style="transform:rotate(${[-6, 5, -3, 7, -5, 4][i]}deg) translateY(${[0, 4, -3, 3, -2, 2][i]}%)">${c}</span>`).join('')).join('<br>');
const stage = new Stage($('view')); stage.addPlain(); const fx = new Fx(stage), tape = new Tape(), crew = new Crew(stage), street = new Scenery(stage); addEventListener('resize', () => stage.resize());

// This player, wherever they join from. Tabs on one computer (?local) each count as somebody else.
const box = params.has('local') ? sessionStorage : localStorage; let pid = ''; try { pid = box.getItem('wobble-tower-me') || ''; if (!pid) box.setItem('wobble-tower-me', pid = Math.random().toString(36).slice(2)); } catch { pid = Math.random().toString(36).slice(2); }

// ---- the game being shown ---------------------------------------------------------------------
let M = null, screen = 'home', acc = 0, was = new Map(), tick = 0;
const party = new Party({ art: { data: artData, add: d => addArt(d) }, me: () => ({ pid, name: save.names[0], look: save.looks[0] }), lobby, begin: m => begin(m), back: () => { net.done(); if (screen === 'pair') show('play'); showHalt(); }, halt: () => showHalt(), ended: why => { M = null; crew.clear(); fx.clear(); party.open(null, why); show('pair'); }, said: (from, m) => { if (from === S()?.players[m.i]?.seat) fun.got(m); } });
const S = () => M?.S, own = () => party.on || M?.mode === 'live', me = () => party.on ? party.me : 0, actor = () => own() ? me() : S().who;   // when one phone goes round, whoever's turn it is acts
const mine = () => !own() || S().who === me();                         // is it this phone's turn to stack?
const act = (m, i = actor()) => { M?.input(i, m); };
const hand = new Hand($('view'), stage, { moved() { land(); }, 
  tap(x, y) { if (!mine()) { if (S().phase === 'place') spy.tap(x, y); return; } for (const [id, bx, by] of now?.birds || []) { const [sx, sy] = stage.toScreen(bx, by + 0.3); if (Math.hypot(sx - x, sy - y) < 64) { act({ k: 'shoo', id }); fx.burst(bx, by + 0.4, 5, { c: '#fff' }, 1.6); return; } } },
  wipe(x, y, d) {  if (!fx.cloud) return; const [wx, wy] = stage.toWorld(x, y); fx.fan(wx, wy); act({ k: 'fan', by: d / stage.w * 0.55 }); } });
let now = null;                                                               // what is drawn: { items, birds, shoes }
hand.high = () => M.T.top() + 3.4;
const spy = new Spy($('view'), stage, { strike: m => { act(m); sound.buzz(20); }, pass: () => act({ k: 'pass' }), face: i => portrait(S().players[i].look, 'cheeky'), held: () => shown && stage.toScreen(shown.x, shown.y), mic: () => save.mic, micOn: () => { save.mic = true; keep(); } });
// Reactions and throws. On one shared phone they wait for the collapse and the scores, and you say who you are.
let asker = 0, funOwn = null; const sparkly = new Set(), funTime = () => !!M && (screen === 'play' || screen === 'scores') && (party.on || M.mode !== 'pass' || ['crash', 'scores', 'final'].includes(S().phase));
const fun = new Fun({
  me: () => M?.mode === 'pass' ? asker : me(), players: () => S()?.players || [], face: i => portrait(S().players[i].look), own: i => party.on || M.mode !== 'pass' ? i === fun.on.me() : true, muted: () => save.mute, mute: on => { save.mute = on; keep(); }, send: m => { if (party.on) net.send(m); }, sound: sound.hear,
  safe: i => { const s = S(); return !!s && screen === 'play' && (s.who === i && ['ready', 'pick', 'place', 'settle'].includes(s.phase) || M.striker === i); },
  spot: i => { const r = screen === 'scores' && $('table').querySelector(`[data-i="${i}"] img`)?.getBoundingClientRect(); if (r) return [r.x + r.width / 2, r.y + r.height / 2, 1]; const [x, y, z] = crew.heart(i), [a, b] = stage.toScreen(x, y, z); return [Math.max(24, Math.min(innerWidth - 24, a)), Math.max(90, Math.min(innerHeight - 40, b)), z > -3 ? 1.1 : 0.8]; },
  act: (i, k, more) => { const w = crew.get(i); if (!w) return; if (k === 'feel') w.feel(more, 2.4); if (k === 'play' && !(w.left > 0 && w.pose in SABOTAGE)) w.play(more); if (k === 'hit') { w.hit(1.1, more.way); w.feel(more.mood, 2.2); if (more.k === 'glitter') sparkly.add(i); const r = $('table').querySelector(`[data-i="${i}"]`); if (r && screen === 'scores') r.animate([{ transform: 'none' }, { transform: `translateX(${more.way * 14}px) rotate(${more.way * 3}deg)` }, { transform: 'none' }], { duration: 380 }); } } });
let shown = null;                                                             // the item in the stacker's hand, whoever that is
function land() { const h = hand.item; if (!h || !M) return; const l = M.T.below(h.kind, h.x, h.y, h.a); h.land = l.y; h.ok = l.ok; act({ k: 'aim', x: h.x, y: h.y, a: h.a }); }
function drop() { const h = hand.item; if (h && S()?.phase === 'place' && !M.locked()) { act({ k: 'drop', x: h.x, y: h.y, a: hand.goal }); sound.buzz(15); } }

// ---- screens ----------------------------------------------------------------------------------
function show(at) { screen = at; body.dataset.at = at; if (at === 'home') { $('goBack').hidden = !save.game; $('goBack').textContent = save.game?.net ? 'Get back in' : 'Carry on last game'; } }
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
addEventListener('pointerdown', sound.unlock, true); addEventListener('click', sound.unlock, true); addEventListener('keydown', sound.unlock, true); addEventListener('click', e => { const b = e.target.closest?.('button'); if (b && !b.disabled && b.id !== 'drop' && b.id !== 'turn') sound.hear('tap'); }, true);
$('goPass').onclick = () => { people(); show('setup'); };
$('addOne').onclick = () => { save.many++; keep(); people(); };
$('start').onclick = () => begin(new Match({ players: save.names.slice(0, save.many).map((name, i) => ({ name, look: save.looks[i] })), mode: 'pass' }));
$('goBack').onclick = () => { if (save.game.net) return pairUp(save.game); try { begin(Match.load(save.game)); } catch { leave(true); } };
$('setupBack').onclick = $('howBack').onclick = () => show('home'); $('goHow').onclick = () => { $('howTricks').innerHTML = TRICKS.map(k => `<div><img src="${trickIcon(k)}" alt=""><p><b>${SABOTAGE[k].name}</b>, ${plural(SABOTAGE[k].cost, 'token')}. ${SABOTAGE[k].what}. ${SABOTAGE[k].back}.</p></div>`).join(''); show('how'); };
let bots = [], rowdy = 0;
function begin(m) { bots = m.far ? [] : m.S.players.flatMap((p, i) => p.bot ? [new Bot(i)] : []); street.away(); fun.clear(); sparkly.clear(); fun.on.choose = m.mode === 'pass' ? i => { asker = i; } : null; spy.reset(); shown = null; if (model) { stage.scene.remove(model.root); model = null; } M = m; acc = 0; hand.let(); fx.clear(); tape.clear(); crew.set(S().players); hang(); chips(true); if (screen !== 'pair' || m.far) show('play'); seen = ''; refresh(); if (party.on) showHalt(); }
function leave(forget) { M = null; party.leave(); fun.clear(); spy.reset(); shown = null; crew.clear(); fx.clear(); hand.let(); if (forget) { save.game = null; keep(); } show('home'); }
$('pause').onclick = () => { if (party.on) return party.halt('paused'); hide('letIn', true); hide('resume', false); text('pTitle', 'Paused'); text('pMore', ''); $('pauseSet').append($('switches')); show('paused'); }; $('resume').onclick = () => { if (party.on) party.halt('go'); else show('play'); }; $('quit').onclick = () => leave(false); $('sQuit').onclick = () => leave(true);
$('next').onclick = () => { if (S().phase === 'final') if (party.on) { if (party.host) party.again(); else net.toHost({ T: 'again' }); } else begin(new Match({ players: S().players.map(({ name, look, bot }) => ({ name, look, bot })), mode: M.mode, sabotage: M.sabotage })); else { act({ k: 'next' }); if (!party.on) show('play'); } };
$('readyGo').onclick = () => act({ k: 'go' }); $('turn').onclick = () => { hand.turn(); sound.hear('turn'); }; $('drop').onclick = drop;
addEventListener('keydown', e => { if (e.key === ' ' && screen === 'play' && hand.item) { e.preventDefault(); drop(); } });
window.pfBack = { deep: () => screen !== 'home', go: () => fun.shown ? fun.open(false) : ({ play: () => $('pause').click(), paused: () => $('resume').click(), dress: dressed, paint: () => $('paintDone').click(), pair: () => $('pairBack').click(), lobby: () => $('lobbyBack').click(), scores: () => leave(S().phase === 'final') }[screen] || (() => show('home')))() };

// ---- what's on screen while playing -------------------------------------------------------------
let seen = '';
function chips(fresh) {
  const box = $('chips'), P = S().players, sum = p => p.total + (S().over ? 0 : p.pts); if (fresh || box.children.length !== P.length) box.replaceChildren(...P.map(p => { const c = el('div', 'chip', `<b></b><span class="pts"></span><span class="tok"></span>`); c.style.setProperty('--p', PLAYER[p.look.c].c); c.style.setProperty('--pt', PLAYER[p.look.c].t); return c; }));
  P.forEach((p, i) => { const c = box.children[i], key = [p.name, sum(p), p.tokens, S().who === i, p.away].join(); if (c.dataset.key === key) return; c.dataset.key = key; c.children[0].textContent = p.name; c.children[1].textContent = sum(p); c.children[2].innerHTML = M.sabotage ? `<i></i>${p.tokens}` : ''; c.classList.toggle('on', S().who === i); c.classList.toggle('away', !!p.away); });
}
const row = (d, n) => `<img src="${itemIcon(d.id)}" alt=""><b>${d.name}</b><span class="worth">${plural(d.points, 'point')}${d.tokens && M.sabotage ? `<br>${plural(d.tokens, 'token')}` : ''}</span><small>${d.hint}</small>`;
function saveGame(over) { save.game = over ? null : { ...M.save(), ...(party.on ? { net: { me: party.me } } : {}) }; keep(); }
function phase() {                                                         // once, whenever the game moves on
  const s = S(), p = s.players[s.who], c = PLAYER[p.look.c];
  body.style.setProperty('--me', c.c); body.style.setProperty('--med', c.d); body.style.setProperty('--met', c.t);
  const my = mine(); if (screen === 'scores' && s.phase !== 'scores' && s.phase !== 'final') show('play');
  for (const [id, on] of [['ready', s.phase === 'ready'], ['pick', s.phase === 'pick' && my], ['place', s.phase === 'place' && my], ['spy', s.phase === 'place' && !my], ['waiting', s.phase === 'pick' && !my], ['plot', s.phase === 'plot'], ['tape', s.phase === 'crash' || s.phase === 'van']]) hide(id, !on);
  if (s.phase !== 'place') { hand.let(); shown = null; spy.reset(); } if (s.phase === 'pick' && !my) text('waiting', `${p.name} is choosing`);
  if (s.phase === 'ready') {
    text('readyRound', s.count ? `Item ${s.count + 1} of ${RULES.items}` : `Round ${s.round} of ${RULES.rounds}`); $('readyFace').src = portrait(p.look, s.gift ? 'cry' : 'cheer'); text('readyName', M.mode === 'pass' ? `Pass the phone to ${p.name}` : my ? 'Your turn' : `${p.name}’s turn`); hide('readyGo', M.mode !== 'pass');
    text('readyMore', s.gift ? `${my ? 'You’re' : `${p.name} is`} in last place, so here’s a free token.` : ''); hide('readyMore', !(s.gift && M.sabotage)); text('readyGo', 'I’ve got it'); saveGame(); 
  }
  if (s.phase === 'pick') $('offers').replaceChildren(...s.offer.map((k, n) => { const b = el('button', 'offer', row(ITEMS[k])); b.type = 'button'; b.dataset.type = TYPES[ITEMS[k].type]; b.onclick = () => act({ k: 'pick', n }); return b; }));
  if (s.phase === 'place' && my) { hand.take(s.item.kind, s.item.x, s.item.y, s.item.a); land(); }
  if (s.phase === 'plot') plot();
  if (s.phase === 'crash') { tape.mark(); told = 0; fx.smoke(false); hide('culprit', true); text('tapeBig', 'Timber!'); text('tapeSmall', `${p.name} loses ${plural(s.over.lost, 'point')}`); }
  if (s.phase === 'van') { text('tapeBig', 'The van’s here!'); text('tapeSmall', 'Everyone keeps their points'); }
  if (s.phase === 'ready' && !s.count) sparkly.clear(); if (fun.on.safe(fun.on.me())) fun.wash();
  if (s.phase === 'scores' || s.phase === 'final') { saveGame(s.phase === 'final'); scores(); show('scores'); }
}
function refresh() {
  const s = S(); if (!s) return; const key = [s.phase, s.round, s.who, s.count].join(); if (key !== seen) { seen = key; phase(); } if (!M) return;
  chips(); text('where', `Round ${s.round}, item ${Math.min(RULES.items, s.count + (['settle', 'bank', 'plot', 'crash', 'van'].includes(s.phase) ? 0 : 1))} of ${RULES.items}`);
  if (s.phase === 'pick') $('pickBar').style.transform = `scaleX(${1 - s.t / (RULES.pick * 60)})`;
  if (s.phase === 'place' && !mine()) { fx.smoke(false); const h = s.item; if (!shown || shown.kind !== h.kind || Math.abs(shown.x - h.x) + Math.abs(shown.y - h.y) + Math.abs(shown.a - h.a) > 0.002) { const l = M.T.below(h.kind, h.x, h.y, h.a); shown = { kind: h.kind, x: h.x, y: h.y, a: h.a, land: l.y, ok: l.ok }; } }
  if (s.phase === 'place' && mine()) {
    const d = ITEMS[s.item.as], left = Math.ceil(s.left / 60), locked = M.locked(); text('itemName', d.name); text('itemMore', plural(d.points, 'point') + (d.end ? `, or ${d.points * 2} on its end` : ''));
    fx.smoke(s.smoke > 0); if (fx.cloud) fx.cloud.left = s.smoke / 40; $('drop').disabled = locked; text('dropWord', locked ? 'Locked' : 'Drop'); if (hand.item && hand.item.kind !== s.item.kind) { const h = hand.item; hand.take(s.item.kind, h.x, h.y + 0.2, 0); land(); } text('dropTime', M.mode === 'pass' && s.lock ? `${Math.ceil((s.until - s.t) / 60)}` : `${left} s`); $('drop').classList.toggle('late', left <= 5);
  }
}
let told = 0;
// Who gets the blame, over the end of the replay.
function blame() {
  const s = S(), o = s.over, p = s.players[o.who]; if (told) return; told = 1; sound.hear('blame'); const by = o.by >= 0 && o.by !== o.who ? s.players[o.by] : null; if (by) { crew.get(o.by)?.play('bow'); crew.get(o.who)?.play('faint'); } else { crew.get(o.who)?.play('bow'); } body.style.setProperty('--me', PLAYER[(by || p).look.c].c);
  text('tapeBig', by ? `${by.name} did it` : `${p.name} did it`); text('tapeSmall', by ? `${plural(RULES.knock, 'point')} for the ${{ pigeon: 'pigeon', gust: 'gust', smoke: 'smoke bomb', grease: 'grease', swap: 'swap', shoe: 'shoe' }[o.with]}` : 'No sabotage. Nobody else to blame'); const t = $('tape'); t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
}
function plot() {
  const s = S(), p = s.players[s.who], to = s.players[M.nextPlayer()]; text('plotTitle', `Sabotage ${to.name}?`); text('plotMore', `${plural(p.tokens, 'token')} to spend. Keep it secret: it goes off in the first few seconds of the next turn, or not at all.`);
  $('tricks').replaceChildren(...TRICKS.map(k => trick(k, M.can(s.who, k), () => act({ k: 'plot', kind: k }))));
}
function trick(k, can, go) { const d = SABOTAGE[k], b = el('button', 'trick', `<img src="${trickIcon(k)}" alt=""><b>${d.name}</b><small>${d.what}</small><span class="cost">${'<i></i>'.repeat(d.cost)}</span>`); b.type = 'button'; b.disabled = !can; b.setAttribute('aria-label', `${d.name}. ${d.what}. Costs ${plural(d.cost, 'token')}`); b.onclick = go; return b; }
$('plotNo').onclick = () => act({ k: 'plot' });
// The face and name behind a sabotage, and how to fight back.
function culprit(i, k, back) { const p = S().players[i], c = $('culprit'); c.style.setProperty('--p', PLAYER[p.look.c].c); c.style.setProperty('--pt', PLAYER[p.look.c].t); c.innerHTML = `<img src="${trickIcon(k)}" alt=""><span><b>${esc(p.name)}: ${SABOTAGE[k].name}!</b>${back ? `<small>${SABOTAGE[k].back}</small>` : ''}</span>`; hide('culprit', false); clearTimeout(culprit.t); culprit.t = setTimeout(() => hide('culprit', true), 3600); }

function scores() {
  const best = Math.max(...S().players.map(p => p.pts)); if (S().phase !== 'final' && best > 0) S().players.forEach((p, i) => { if (p.pts === best) crew.get(i)?.play('dance', 6); });
  if (S().phase === 'final') M.winners().forEach(i => crew.get(i)?.rest('dance'));
  const s = S(), end = s.phase === 'final', W = M.winners(), P = s.players, L = P.map((p, i) => i).sort((a, b) => P[b].total - P[a].total);
  text('sSub', end ? 'After three rounds' : `Round ${s.round} of ${RULES.rounds}`); text('sTitle', end ? W.length > 1 ? `${W.map(i => P[i].name).join(', ').replace(/, ([^,]*)$/, ' and $1')} share it` : `${P[W[0]].name} wins!` : s.over.how === 'van' ? 'The tower survived' : `${P[s.over.who].name} brought it down`);
  $('table').replaceChildren(...L.map(i => { const p = P[i], r = el('div', 'line', `<img src="${portrait(p.look, end && W.includes(i) ? 'cheer' : s.over.how === 'collapse' && s.over.who === i ? 'cry' : 'calm')}" alt=""><b>${esc(p.name)}</b><span>${s.over.how === 'collapse' && s.over.who === i ? 'lost it all' : `+${p.pts}`}</span><strong>${p.total}</strong>`); r.dataset.i = i; if (!end && p.pts === Math.max(...P.map(q => q.pts)) && p.pts > 0) r.classList.add('best'); if (end && W.includes(i)) r.classList.add('won'); return r; }));
  text('next', end ? 'Play again' : s.round >= RULES.rounds ? 'See who won' : `Start round ${s.round + 1}`);
}
function happened(e) {
  noise(e);
  if (e.k === 'hit') { stage.hit(e.a, e.force); stage.hit(e.b, e.force); if (e.force > 6) stage.shake = Math.min(0.14, stage.shake + e.force * 0.003); }
  if (e.k === 'window') crew.get(e.i)?.play('rub', RULES.window); if (e.k === 'shrug') crew.get(e.i)?.play('shrug');
  if (e.k === 'windup') {
    crew.get(e.i)?.play(e.trick);
    if (e.trick === 'shoe') fx.fly('shoe', crew.hands(e.i), [e.x - e.way * 0.35, e.y, 0], 0.6, RULES.windup - 0.6); if (e.trick === 'pigeon') fx.fly('pigeon', crew.hands(e.i), [e.x, M.T.top(), 0.15], 0.8, RULES.windup - 0.8);
    if (e.trick === 'smoke') fx.fly('smoke', crew.hands(e.i), [0, M.T.top(), 0.5], 0.7, RULES.windup - 0.7);
  }
  if (e.k === 'strike') { culprit(e.i, e.trick, e.trick !== 'shoe'); if (e.trick === 'gust') fx.wind(e.way, 2); const h = hand.item || shown; if (e.trick === 'swap' && h) fx.burst(h.x, h.y, 26, { c: ['#fff', '#ffe08a', '#ff7fb0'], r: 0.16 }, 3); if (e.trick === 'grease' && h) fx.burst(h.x, h.y, 16, { c: '#7ccf3f', g: -6, r: 0.09 }, 2.4); }
  if (e.k === 'flap') { const b = now?.birds.find(q => q[0] === e.id); if (b) fx.burst(b[1], b[2], 4, { c: '#fff', g: -1.5, r: 0.06 }, 1.6); stage.shake = Math.max(stage.shake, 0.03); }
  if (e.k === 'fell') { const it = M?.T.get(e.id); if (it) { const q = it.body.getPosition(); fx.burst(q.x, 0.15, 14, { c: ['#fff', '#e8e0f2'], r: 0.16 }, 2.6); } }
  if (e.k === 'phase' && e.phase === 'van') { street.arrive(); street.react('cheer', 5); }
  if (e.k === 'phase' && e.phase === 'ready' && !S().count) street.away(); if (e.k === 'crash') street.react('shock', 3); if (e.k === 'fell') street.react('shock', 1.5); if (e.k === 'bank' && e.base > 2) street.react('cheer', 2);
  if (e.k === 'phase' && e.phase === 'van') fx.confetti(0, stage.look, 90);
  if (e.k === 'crash') crew.all.forEach(w => w.i === e.who ? w.play('panic', 2.4) : w.play(w.i === e.by ? 'cheer' : 'laugh', 2.6));
  if (e.k === 'van') crew.all.forEach(w => w.play('dance', 5));
  if (e.k === 'drop') crew.get(S().who)?.play('panic', 1.2);
  if (e.k === 'bank') { const mine = crew.get(e.i); if (e.v === 'slip') { mine?.play('cry', 2.2); crew.all.forEach(w => w !== mine && w.play('laugh', 2)); } else { mine?.play('cheer', 1.8); crew.all.forEach(w => w !== mine && Math.random() < 0.6 && (e.base > 2 ? w.play('clap', 2) : w.feel('angry', 1.6))); } }
  if (e.k === 'bank') {
    const g = $('gain'); g.replaceChildren(); const L = e.v === 'slip' ? [[e.pts ? `${e.pts}` : 'No points', 'It fell off']] : [[`+${e.base}`, ITEMS[e.kind].name], ...(e.end ? [[`+${e.end}`, 'On its end']] : []), ...(e.height ? [['+1', 'New height']] : []), ...(e.tokens && M.sabotage ? [[`+${e.tokens}`, e.tokens > 1 ? 'Tokens' : 'Token']] : [])];
    L.forEach(([n, w], i) => { const q = el('div', e.v === 'slip' ? 'bad' : '', `<b>${n}</b> ${w}`); q.style.animationDelay = `${i * 0.16}s`; g.append(q); }); clearTimeout(happened.t); happened.t = setTimeout(() => g.replaceChildren(), 2100);
  }
}

// ---- time ---------------------------------------------------------------------------------------
// What everything sounds and feels like.
function noise(e) {
  if (!M) return; const s = S(), my = mine(); if (e.k === 'hit') { const k = (M.T.get(e.a) || M.T.get(e.b))?.kind; if (k) sound.knock(k, e.force); if (e.force > 14) sound.buzz(Math.min(45, e.force * 1.5)); return; }
  if (e.k === 'phase') { if (e.phase === 'ready' && my) { sound.hear('go'); if (own()) sound.buzz([30, 60, 30]); } if (e.phase === 'final') sound.hear('win'); } if (e.k === 'chose') sound.hear('pick'); if (e.k === 'drop') sound.hear('drop'); if (e.k === 'window' && own() && e.i === me()) sound.hear('open');
  if (e.k === 'windup') sound.hear('up-' + e.trick); if (e.k === 'strike') { sound.hear(e.trick); if (my) sound.buzz(60); } if (e.k === 'flap') sound.hear('flap'); if (e.k === 'shooed') sound.hear('shooed'); if (e.k === 'hop') sound.hear('meow'); if (e.k === 'fell' && s.phase !== 'crash') sound.hear('slip');
  if (e.k === 'bank' && e.v !== 'slip') sound.hear('bank', e.base + e.end + e.height); if (e.k === 'crash') { sound.hear('crash'); sound.buzz([80, 40, 160, 40, 90]); } if (e.k === 'van') sound.hear('van'); if (bots.length) tease(e);
}
// The computer enjoys itself too.
function tease(e) {
  const i = bots[0].i, mood = e.k === 'crash' ? e.who === i ? 'cry' : 'laugh' : e.k === 'strike' ? e.i === i ? 'cheeky' : 'angry' : e.k === 'bank' ? e.i === i ? e.v === 'slip' ? 'shock' : 'cheer' : e.v === 'slip' ? 'laugh' : '' : ''; if (!mood || performance.now() < rowdy || Math.random() > 0.55) return; rowdy = performance.now() + 7000;
  const at = M; setTimeout(() => { if (M === at && screen === 'play') fun.got(e.k === 'crash' && e.who !== i && Math.random() < 0.6 ? { a: 'throw', i, to: e.who, k: ['pie', 'tomato', 'chicken', 'roll'][Math.floor(Math.random() * 4)], id: 'n' + rowdy } : { a: 'say', i, mood, big: Math.random() * 0.4 }); }, 700);
}
// The tower groans when it leans, more often and louder the further it goes. The band goes quiet to let you hear it.
let groan = 0, ticked = 0;
function atmosphere(dt) {
  const s = S(), T = M?.T, lean = M && screen === 'play' ? T.lean() : 0; groan -= dt * (0.4 + lean * 2.4); if (lean > 0.25 && groan < 0 && T.items.length > 1 && s.phase !== 'crash') { groan = 1 + Math.random() * 0.6; sound.hear('creak', lean); }
  if (s?.phase === 'place' && mine() && !M.locked()) { const left = Math.ceil(s.left / 60); if (left !== ticked && left <= 5 && left > 0) sound.hear('late'); ticked = left; }
  // In a game on several phones only the one running it plays the band, so they don't clash.
  const guest = party.on && !party.host; if (!M) sound.setTune('van', { off: guest }); else sound.setTune(['scores', 'final', 'van'].includes(s.phase) ? 'van' : T.top() > 6 || s.count > 9 ? 'high' : 'stack', { off: guest || s.phase === 'crash', quiet: ['scores', 'final'].includes(s.phase) || screen === 'paused' ? 2 : s.phase === 'place' && lean > 0.2 ? 1 : 0 });
}
const demo = { T: null, t: 0, n: 0 };                                        // the tower behind the first screen
const DEMO = [['sofa', 0, 0], ['washer', -0.5, 0], ['bathtub', 0.1, 0], ['mattress', 0.1, 0], ['piano', 0, 0], ['cat', 0.35, 0]];
function idle(dt) { if (!demo.T) { demo.T = new Tower(); demo.t = 0.6; demo.n = 0; } demo.t -= dt; if (demo.t < 0 && demo.n < DEMO.length) { const [k, x, a] = DEMO[demo.n++]; demo.T.release(k, x, demo.T.top() + 1.5, a); demo.t = 1.5; } return demo.T; }
const picture = T => ({ ...plainPicture(T), ...(M?.far && T === M.T ? M.view : {}) }), plainPicture = T => ({ items: T.items.map(i => { const p = i.body.getPosition(); return { id: i.id, kind: i.kind, x: p.x, y: p.y, a: i.body.getAngle(), grease: i.grease }; }), birds: T.birds.map(b => { const it = T.get(b.on), p = it?.body.getWorldPoint(b.at); return [b.id, p?.x ?? 0, p?.y ?? -9, b.t]; }), shoes: T.things.map(q => { const p = q.body.getPosition(); return [q.id, p.x, p.y, q.body.getAngle()]; }) });
function advance(T) {
  was = new Map(T.items.map(i => { const p = i.body.getPosition(); return [i.id, [p.x, p.y, i.body.getAngle()]]; }));
  if (M && T === M.T) { M.step(); for (const b of bots) b.step(M); const L = M.events.splice(0); if (party.host) party.after(L); L.forEach(happened); tape.add(picture(M ? M.T : T)); } else { T.step(); T.events.splice(0).forEach(e => { if (e.k === 'hit') happened(e); }); }
}
let last = 0; const speed = params.has('debug') && +params.get('speed') || 1;   // test scripts hurry it along
function loop(now) {
  requestAnimationFrame(loop); if (album.length && ++frames % 6 === 0) photo(); else stage.pace(now - last); const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; const playing = M && (party.on ? !party.halted : screen === 'play'), front = !M;
  let T = M ? M.T : idle(dt); if (playing || front) { acc += dt * speed; while (acc >= STEP) { acc -= STEP; advance(T); T = M ? M.T : T; } if (playing) refresh(); if (playing && !mine() && S().phase === 'place') spy.frame(dt, M, me()); T = M ? M.T : T; }
  hand.step(dt); const u = acc / STEP; now = picture(T); for (const q of now.items) { const w = was.get(q.id); if (w) { q.x = w[0] + (q.x - w[0]) * u; q.y = w[1] + (q.y - w[1]) * u; q.a = w[2] + (q.a - w[2]) * u; } }
  let focus = null; const s = S(), t = s?.phase === 'crash' ? s.t / 60 : 0;
  if (t > CRASH.watch) { const k = Math.min(1, (t - CRASH.watch) / CRASH.replay), f = tape.play(k); if (f) { now = f; const L = f.items, x = L.reduce((n, q) => n + q.x, 0) / (L.length || 1); focus = { x: Math.max(-1.7, Math.min(1.7, x * 0.75)), y: Math.max(2.6, Math.max(1, ...L.map(q => q.y)) * 0.62 + 0.6), near: 0.88 }; } hide('replay', k >= 1); if (k > 0.62) { hide('tape', false); blame(); } else hide('tape', true); } else hide('replay', true);
  if (s?.phase === 'van') { const far = Math.max(1, (T.top() + 1.6) / stage.tall * 1.08); focus = { x: 0, y: stage.tall * far * 0.5 - 1.2, near: far }; }
  if (model) { model.step(dt); if (screen !== 'paint') model.root.rotation.y += Math.sin(stage.time * 0.6) * 0.25; }
  if (M) { crew.holding = !!(hand.item || shown); crew.frame(dt, S().who, T.top(), stage.sway, S().players.map(p => p.away)); } if (screen === 'dress' || screen === 'paint') { const free = Math.max(0.25, 0.97 - $(screen).querySelector('.paper').offsetHeight / stage.h), see = (screen === 'dress' ? 2.15 : 2) / free; focus = { x: 0, y: (screen === 'dress' ? 0.95 : 0.72) - see * (0.5 - free / 2), near: Math.max(see, 2.1 * stage.h / stage.w) / stage.tall }; }
  const cover = !focus && screen === 'play' && !$('spy').hidden ? $('spy').offsetHeight / stage.h : screen === 'home' ? 0.45 : 0; stage.cover += (cover - stage.cover) * Math.min(1, dt * 5);
  atmosphere(dt); street.frame(dt); stage.tower.visible = stage.set.visible = screen !== 'dress' && screen !== 'paint'; stage.sway += (T.lean() - stage.sway) * dt * 2; const held = hand.item || shown; if (held && s?.item) held.grease = s.item.grease; stage.hold(held); stage.sync(now.items, focus ? 0.002 : dt); fx.sync(now.birds, now.shoes, dt); fx.frame(dt, T.top()); stage.frame(dt, T.top(), focus);
  hide('funBtn', !funTime()); if (!funTime() && fun.shown) fun.open(false); if (M) fun.frame(dt); for (const i of sparkly) if (Math.random() < dt * 9) { const [x, y, z] = crew.heart(i); fx.puff(x + Math.random() - 0.5, y + Math.random() * 1.1 - 0.4, z + 0.3, { c: ['#ff6fd8', '#ffb400', '#ffffff', '#8f6be8'][Math.floor(Math.random() * 4)], r: 0.055, g: -0.6, life: 0.8 }); }
  if (M && ++tick % 4 === 0) outline($('side'), now.items, hand.item || shown, [stage.look - stage.tall / 2, stage.look + stage.tall / 2]);
}
show('home'); if (net.invited) { party.invited(); show('pair'); }
if (params.has('tune')) import('./tune.js').then(m => m.panel());
if (params.has('debug')) window.__w = { look: more => { save.looks[0] = { ...save.looks[0], ...more }; }, crew, fun, sound, street, dress, easel, party, spy, net, RULES, CRASH, get M() { return M; }, stage, hand, drop, begin, Match };
requestAnimationFrame(loop);
