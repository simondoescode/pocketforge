// Mini Golf Mischief: menus, turns at the screen, and what each thing that happens looks and sounds like.
// The rules and physics are in sim.js, keeping phones in step in match.js, drawing in stage.js.
import * as stage from './stage.js';
import * as net from './net.js';
import { Hole } from './match.js';
import { COURSES, HOLES } from './holes.js';
import { FIRST, numberFor, newSeed, tidy, title } from './random.js';
import { build, along, routeAt, number, holeOf, holesIn, COUNT } from './course.js';
import { start, step, act, copy, canShoot, canPlace, swapWith, active, most, HZ, MAX_SPEED, MAX_STROKES, LAST_CALL, FEATS, ON_SELF, ON_ALL, PLACED, REST, MOVE, RAIL, SUNK, WAIT, OUT } from './sim.js';
import { think, wobble } from './bot.js';
import { CHARS, EMOTES, HATS, TRAILS, THROWS, throwIcon, hatIcon, trailIcon, duckIcon, picture, prankIcon, PRANK_TEXT } from './chars.js';
import * as remote from './remote.js';
import * as news from './announce.js';
import { hear, setOn, setTune, setMood, unlock } from './sound.js';
import { postcard, swiper } from './menu.js';
import { giantName } from './giants.js';

const $ = id => document.getElementById(id), at = s => { document.body.dataset.at = s; }, KEY = 'rumpus-green';
const save = { team: [{ c: 0, name: '', on: 'person' }, { c: 1, name: '', on: 'bot' }, { c: 2, name: '', on: '' }, { c: 3, name: '', on: '' }], me: 0, course: 0, mode: 'turns', pranks: true, skill: 1, sfx: true, music: true, buzz: true, look: 'auto', level: -1, len: 0, tight: true, swing: true, flip: false, ko: false, teams: false, hat: 0, trail: 0, stars: [], ducks: [], putted: false, seen: [], daily: null, seed: '', codes: [] };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY))); } catch { /* first visit, or storage is off */ }
if (!save.len) save.len = save.quick ? 3 : 6; delete save.quick;             // older saves only knew a short game
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* storage is off */ } };
const params = new URLSearchParams(location.search), buzz = p => { if (save.buzz && !tv) navigator.vibrate?.(p); };
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const iconUrl = {}; const prankPic = k => iconUrl[k] ||= prankIcon(k).toDataURL();
const clean = s => String(s ?? '').replace(/[<>&"]/g, '').slice(0, 10);
let toastT = 0;  function toast(t) { if (hole && !film && !show2 && document.body.dataset.at === 'play') return news.say('strip', `<span>${t}</span>`, 2.2, { now: true }); $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 2600); }

const ALL = 99, WILD = 98;                        // every place, one after another, and a surprise course made from a code
if (!save.v) { save.course = { 8: WILD, 9: ALL }[save.course] ?? save.course; save.v = 19; }          // up to version 18 these two were 9 and 8, which are places now
const placeOf = cfg => cfg.course === ALL ? 'Every place' : cfg.course === WILD ? title(tidy(cfg.seed)) : COURSES[cfg.course].name;
// ---- the game being played. kind: 'person' at this screen, 'bot', or 'far' on another phone
let game = null, hole = null, over = null, wifi = false, tv = false, clock = 0, paused = false, me = 0;
const now = () => wifi ? net.now() : clock, boss = () => !wifi || net.hosting();
const mine = p => game.players[p]?.kind === 'person', people = () => game.players.map((p, i) => i).filter(i => mine(i) && !isOut(i));
const isOut = p => !!(game.out & (1 << p));          // knocked out on an earlier hole
const nameOf = p => game.players[p].name;
const pic = (p, mood) => picture(game.players[p].c, mood, game.players[p].h || 0);
// Teams of two: the first and third player against the second and fourth.
const duo = () => !!game?.cfg.teams, side = i => i % 2, SIDES = ['red', 'blue'], sideSum = (list, i) => duo() ? list.reduce((t, v, k) => t + (side(k) === side(i) ? v : 0), 0) : list[i];
// Every seat has a colour. It is always shown beside the face, never by itself. In teams of two it is the side's.
const SEATS = ['#2f8fe8', '#ff8f1f', '#9a5be0', '#35a04a'], tint = i => duo() ? ['#e2483a', '#2f8fe8'][side(i)] : SEATS[i];
const sideName = i => duo() ? nameOf(side(i)) + ' and ' + nameOf(side(i) + 2) : nameOf(i);
const hues = list => list.map((p, i) => ({ ...p, hue: tint(i) }));
let swipe = null;                                  // swiping between places on the opening screen
const FLY = 6000;                                  // how long the look along the course takes before a hole

function newGame(players, cfg) {
  let holes = COURSES.flatMap((c, i) => cfg.course === ALL || cfg.course === i ? holesIn(i) : []);
  // A shorter game takes one hole from each part of the list, so it still goes from the easy ones to the hard ones. The host's deal says which.
  const len = cfg.ko || cfg.quick ? 3 : cfg.len || holes.length;
  if (len < holes.length) { const all = holes, L = all.length; holes = Array.from({ length: len }, (_, k) => { const from = Math.floor(k * L / len), many = Math.floor((k + 1) * L / len) - from; return all[from + Math.floor((cfg.deal || 0) / 3 ** k) % many]; }); }
  if (cfg.ko) holes.length = Math.max(1, Math.min(3, players.length - 1));       // one player goes on each hole
  if (cfg.course === WILD) holes = Array.from({ length: cfg.ko ? Math.max(1, Math.min(3, players.length - 1)) : Math.min(9, len || 6) }, (_, i) => numberFor(tidy(cfg.seed), i));
  else holes = cfg.day !== undefined ? [ofDay(cfg.day).n] : holes.map(k => number(k, cfg.flip));
  return { players, cfg, holes, idx: -1, out: 0, fallen: [], totals: players.map(() => 0), strokes: players.map(() => 0), tally: players.map(() => ({ ...Object.fromEntries(FEATS.map(k => [k, 0])), hit: 0 })) };
}
function startGame(players, cfg) {
  if (cfg.course === WILD) { save.codes = [cfg.seed, ...save.codes.filter(c => c !== cfg.seed)].slice(0, 5); keep(); }
  game = newGame(players, cfg); game.gid = wifi || tv ? Math.random().toString(36).slice(2, 10) : ''; stage.cast(hues(players)); nextHole(); }
function nextHole() {
  game.idx++;
  const { cfg } = game, n = game.holes[game.idx], turns = cfg.mode === 'turns';
  const line = turns && !cfg.teams && game.idx ? lineUp() : null;
  const info = { n, t0: now() + FLY, seed: Math.floor(Math.random() * 2 ** 31), players: game.players.length, opts: { mode: cfg.mode, pranks: cfg.pranks, first: turns && cfg.teams && game.idx ? leaders() : game.idx, ...(line && { order: line }), putts: cfg.tight === false || cfg.day !== undefined ? MAX_STROKES : build(n).par + 3, teams: !!cfg.teams, limit: turns ? (wifi ? 45 : 0) : 180, out: game.out, help: behind(), swing: swings(cfg), have: totals(), ...(cfg.day !== undefined && ofDay(cfg.day).twist && { twist: ofDay(cfg.day).twist }) } };
  if (wifi) { net.send({ T: 'hole', info, ...pack() }); seated(); }
  openHole(info);
}
// Who putts first: whoever has the most points, then the next. Players level on points take turns at going first.
const lineUp = () => { const { totals, players, idx } = game, n = players.length; return players.map((_, i) => (idx + i) % n).sort((a, b) => totals[b] - totals[a]); };
// In teams of two the leading side goes first, its two players in turn.
const leaders = () => { const { totals, idx } = game, d = sideSum(totals, 0) - sideSum(totals, 1); return d ? (d > 0 ? 0 : 1) + 2 * ((idx >> 1) % 2) : idx; };
// Whether points can be taken and awards are worth something. Races and knockouts keep their own way of scoring.
const swings = cfg => cfg.swing !== false && cfg.mode !== 'race' && !cfg.ko && cfg.day === undefined, totals = () => game.totals.slice();
// Whoever is clearly last gets an extra prank on the next hole. -1 for nobody.
function behind() {
  const { cfg, totals, idx } = game; if (!cfg.pranks || cfg.ko || cfg.teams || idx < 1 || totals.length < 2) return -1;
  const low = Math.min(...totals), who = totals.indexOf(low); return totals.lastIndexOf(low) === who && Math.max(...totals) - low >= (cfg.mode === 'race' ? 20 : 100) ? who : -1;
}
const wire = () => ({ get host() { return net.hosting(); }, me: net.seat(), send: m => net.hosting() ? net.send(m) : net.toHost(m) });
function openHole(info) {
  over = null; film = null; show2 = null; hold = null; slowed = 0; document.body.classList.remove('cine'); brains.clear(); aims.clear(); shots.length = 0; turnKey = ''; disarm(); fan(null); bubbles.clear(); $('float').innerHTML = ''; news.clear(); upNow = -1; taught = false; before = null; sums = veil = null; land(); $('veil').hidden = true; warned.clear(); edge.length = calm = 0; if (!game.idx) { game.prizes = null; game.told = false; } $('bars').hidden = true; document.body.classList.remove('adding');
  hole = new Hole(info, now, wifi ? wire() : null, event); const C = hole.C;
  stage.course(C); setTune(C.course, game.idx); me = wifi ? game.players.findIndex(p => p.seat === net.seat()) : people()[0] ?? 0;
  $('tCourse').textContent = game.cfg.day !== undefined ? 'Today’s hole' + ({ moon: ', on the moon', ice: ', frozen over' }[info.opts.twist] || (C.dark ? ', after dark' : '')) : (info.n >= FIRST ? placeOf(game.cfg) : COURSES[C.course].name + (C.dark ? ' after dark' : '')) + (game.holes.length > 1 ? ', hole ' + (game.idx + 1) + ' of ' + game.holes.length : ''); $('tName').textContent = C.name; $('tPar').textContent = info.opts.mode === 'race' ? 'First one in wins' : 'Par ' + C.par;
  $('title').classList.add('on'); at('play'); paused = false; free = null; far = false; drawMap(true); drawChips(true); lay(1); camera(true); if (info.opts.order && !mine(info.opts.order[0]) && totals()[info.opts.order[0]] > totals()[info.opts.order[1]]) toast(nameOf(info.opts.order[0]) + ' is in the lead, so goes first'); if (game.players[info.opts.help]) toast(nameOf(info.opts.help) + ' is last, so starts with an extra prank');
}

// ---- things that happen
const popups = [], bubbles = new Map();
function pop(text, x, y, h = 0.6) { const e = el('div', 'pts', text); $('float').append(e); popups.push({ e, x, y, h, t: 0, p: about }); }
const lately = {}; let about = -1;
const FEEL = { shot: 1, sunk: 1, splash: 1, bump: 1, duck: 1, gotcha: 1 };
function event(e) {
  about = e.p ?? -1; if (tv && FEEL[e.k]) feel(e.k === 'bump' ? e.q : e.p, e.k);
  const S = hole.S, h = e.x === undefined ? 0 : Math.max(-1, hole.C.floorAt(e.x, e.y)), own = e.p !== undefined && mine(e.p);
  if (e.k === 'shot') { hear('putt', e.v); if (S.opts.mode === 'turns') { free = null; far = false; stage.refocus(); }      // everyone watches the putt
    if (own) { buzz(12); far = false; if (!save.putted) { save.putted = true; keep(); } } }
  else if (e.k === 'wall') { hear('wall', e.v); stage.squash(e.p, e.v); if (e.v > 5) stage.burst('dust', e.x, e.y, h, 4); }
  else if (e.k === 'land') { hear('land', e.v); stage.squash(e.p, e.v * 1.5); stage.burst('dust', e.x, e.y, h, 7); }
  else if (e.k === 'bumper') { hear(e.z ? 'jelly' : 'bumper'); if (!e.z) stage.hitBumper(e.x, e.y); stage.burst('dust', e.x, e.y, h + 0.3, 8, '#ffd23e'); if (own) buzz(10); }
  else if (e.k === 'bump') { hear('bump', e.v); stage.squash(e.p, e.v); stage.squash(e.q, e.v); stage.burst('dust', e.x, e.y, h, 8); if (e.pts) { pop('Bump! +' + e.pts, e.x, e.y); earn(e.p, e.pts, e.x, e.y, h); } if (own || mine(e.q)) buzz(18); react(e.q, 'angry', 0.45); }
  else if (e.k === 'splash') { const lie = stage.ground(e.x, e.y); hear(lie === null ? 'fall' : 'thud'); if (lie === null) stage.burst('splash', e.x, e.y, hole.C.low - 1.1, 26); if (!hole.C.cracks.length || !hole.C.near(e.x, e.y).f.some(f => f.tile !== undefined)) pop((lie !== null ? 'Off the course!' : hole.C.course === 4 ? 'Lost in space!' : 'Into the clouds!') + (e.pay ? ' +1 stroke' : ''), e.x, e.y); if (own) buzz([20, 40, 30]); react(e.p, 'cry', 0.6); linger(e.p, 700); }
  else if (e.k === 'sunk' && racing()) { const first = e.place === 1; hear(first ? 'ace' : 'sunk'); stage.burst('confetti', e.x, e.y, h, first ? 90 : 35); stage.cheer(e.x, e.y, first); stage.finish(e.p, first); earn(e.p, e.pts, e.x, e.y, h); pop(['First!', 'Second!', 'Third!', 'Fourth!'][e.place - 1] + ' +' + e.pts, e.x, e.y, 1.2); if (first) { stage.jolt(0.12); if (!own && game.players.length > 2) toast(nameOf(e.p) + ' is in first. ' + LAST_CALL + ' seconds left'); } if (own) buzz([20, 30, 60]); react(e.p, 'cheer', 0.7); }
  else if (e.k === 'sunk') { const ace = e.ace, d = e.n - hole.C.par; hear(ace ? 'ace' : 'sunk'); stage.burst('confetti', e.x, e.y, h, ace ? 90 : 45); stage.cheer(e.x, e.y, ace); stage.finish(e.p, ace); earn(e.p, e.pts, e.x, e.y, h); { const word = ace ? 'Hole in one!' : d < -1 ? 'Eagle!' : d < 0 ? 'Birdie!' : d === 0 ? 'Par' : d === 1 ? 'One over par' : 'In at last'; if (split) pop(word + ' +' + e.pts, e.x, e.y, 1.2); else result(e.p, word, e.n === 1 ? '1 putt' : e.n + ' putts', e.pts, d <= 0 ? 'cheer' : 'cheeky'); } if (ace) stage.jolt(0.12); if (own) buzz([20, 30, 60]); react(e.p, 'cheer', 0.7); linger(e.p, ace ? 3300 : 2500); }
  else if (e.k === 'warp') { hear('warp'); const c = ['#ff6fd8', '#4fe3ff', '#ffb03a', '#8dff6a'][e.i >> 1]; stage.burst('dust', e.x, e.y, h + 0.5, 12, c); stage.burst('dust', e.x2, e.y2, hole.C.floorAt(e.x2, e.y2) + 0.5, 12, c); if (own) buzz(15); }
  else if (e.k === 'duck') { hear('duck'); stage.burst('confetti', e.x, e.y, h, 40); earn(e.p, e.pts, e.x, e.y, h); pop('Golden duck!' + (e.pts ? ' +' + e.pts : ''), e.x, e.y); react(e.p, 'love', 0.7); if (own) { buzz([15, 30, 15]); found(hole.info.n); } }
  else if (e.k === 'lip') { stage.gasp(); hear('lip'); pop('Too fast!', e.x, e.y); }
  else if (e.k === 'boost') { hear('boost'); } else if (e.k === 'in') hear('rail'); else if (e.k === 'out') hear('out');
  else if (e.k === 'box') { hear('box'); stage.burst('confetti', e.x, e.y, h + 0.4, 14); if (e.pts) { pop('+' + e.pts, e.x, e.y); earn(e.p, e.pts, e.x, e.y, h); } if (own) toast(e.kind ? (tv ? nameOf(e.p) : 'You') + ' found ' + PRANK_TEXT[e.kind][0] + ': ' + PRANK_TEXT[e.kind][1].toLowerCase() : 'Your hands are full, but the points are yours'); }
  else if (e.k === 'prank') { hear(e.kind); if (PLACED[e.kind]) stage.burst('dust', e.x, e.y, h, 10); news.say('strip', `<img alt="" src="${pic(e.p, 'cheeky')}"><span>${e.kind === 'turbo' ? 'Everyone’s next putt is faster' : e.kind === 'boom' ? 'Bomb! The next putt sets it off' : nameOf(e.p) + ' used ' + PRANK_TEXT[e.kind][0]}</span><img class="tool" alt="" src="${prankPic(e.kind)}">`, 2, { color: tint(e.p) }); buzz(15); }
  else if (e.k === 'turbo') { hear('turbo'); stage.burst('dust', e.x, e.y, h, 18, '#ff8a2f'); stage.jolt(0.08); react(e.p, 'shock', 0.6); }
  else if (e.k === 'fuse') { hear('fuse'); pop('Tick, tick...', e.x, e.y, 1.2); if (own) buzz([10, 60, 10, 60, 10]); }
  else if (e.k === 'boom') { hear('boom'); stage.burst('dust', e.x, e.y, h + 0.2, 34, '#ff8a2f'); stage.burst('dust', e.x, e.y, h + 0.3, 22, '#5a6178'); stage.burst('confetti', e.x, e.y, h, 20); stage.jolt(0.35); stage.gasp(); pop('Boom!', e.x, e.y, 2.3); buzz([40, 30, 60]); react(e.p, 'shock', 0.8); }
  else if (e.k === 'slip') { hear('banana'); pop('Whoops!', e.x, e.y); react(e.p, 'shock', 0.5); }
  else if (e.k === 'dizzy') { hear('shroom'); pop('Dizzy!', e.x, e.y); stage.burst('dust', e.x, e.y, h + 0.3, 12, '#ff8fd6'); }
  else if (e.k === 'jet') { stage.hitJet(e.x, e.y); hear(e.every ? 'geyser' : 'boing'); stage.squash(e.p, 6); if (e.every) stage.burst('splash', e.x, e.y, h, 16, '#d8f7fb'); if (own) buzz(20); react(e.p, 'cheer', 0.5); }
  else if (e.k === 'crack') { hear('crack'); stage.burst('dust', e.x, e.y, h, 16, '#e8d2ae'); stage.gasp(); pop('Crack!', e.x, e.y); if (own) buzz([12, 20, 30]); react(e.p, 'shock', 0.6); }
  else if (e.k === 'lit') { hear('lit', hole.lit = (hole.lit || 0) + 1); }
  else if (e.k === 'seen') { hear('seen'); stage.spotted(); stage.burst('dust', e.x, e.y, h, 10, '#ffe27a'); stage.squash(e.p, 6); pop(giantName(hole.C.course) + ' saw you!', e.x, e.y, 1.2); if (own) buzz([15, 30, 15]); react(e.p, 'shock', 0.6); }
  else if (e.k === 'swap') { pop('Swapped!', e.x, e.y); for (const [x, y] of [[e.x, e.y], [e.x2, e.y2]]) stage.burst('confetti', x, y, Math.max(-1, hole.C.floorAt(x, y)), 18); react(e.p, 'cheeky', 0.7); react(e.q, 'angry', 0.7); }
  else if (e.k === 'hop') { hear('spring'); stage.burst('dust', e.x, e.y, h, 8); }
  else if (e.k === 'gotcha') { hear('gotcha'); if (e.pts) earn(e.p, e.pts, e.x, e.y, h); pop('Gotcha!' + (e.pts ? ' +' + e.pts : ''), e.x, e.y); react(e.p, 'cheeky', 0.7); react(e.q, 'shock', 0.5); }
  else if (e.k === 'steal') { hear('steal'); if (own || mine(e.q)) buzz([30, 40, 30]); if (e.pts) { earn(e.p, e.pts, e.x, e.y, h, e.q); if (split) pop(nameOf(e.p) + ' takes ' + e.pts, e.x, e.y, 1.6); else news.say('result', `<img alt="" src="${pic(e.p, 'cheeky')}"><div><b>Knocked in!</b><small>${nameOf(e.p)} takes ${e.pts} from ${nameOf(e.q)}</small></div><img alt="" src="${pic(e.q, 'cry')}"><em>+${e.pts}</em>`, 2.2, { color: tint(e.p) }); } react(e.p, 'cheeky', 0.8); react(e.q, 'angry', 0.8); linger(e.q, 3400); }
  else if (e.k === 'slow') toast(nameOf(e.p) + ' ran out of time');
  else if (e.k === 'pickup') { hear('nomore'); stage.burst('dust', e.x, e.y, h, 16, tint(e.p)); if (split) pop('Out of putts', e.x, e.y); else result(e.p, 'Out of putts', 'not in after ' + most(S), 0, 'cry'); if (own) buzz([40, 40, 40]); react(e.p, 'cry', 0.7); linger(e.p, 1700); }
  else if (e.k === 'turn') { free = null; far = false; if (own) { me = e.p; hear('turn'); if (wifi) buzz(30); } drawHand(); }
}
// How a player finished, with their face, for two seconds.
const result = (p, word, small, pts, mood) => news.say('result', `<img alt="" src="${pic(p, mood)}"><div><b>${word}</b><small>${nameOf(p)}, ${small}</small></div><em>${pts ? '+' + pts : '0'}</em>`, 2, { color: tint(p) });
// The next player's card, once the view has moved on to them. Only when it is somebody else's turn than before.
let upNow = -1, taught = false; const warned = new Set();       // warned: who has been told that this is their last putt
const lastPutt = (S, p) => { const b = S.balls[p]; return !racing() && b.n === most(S) - 1 && active(b); };
function introduce(S) {
  if (split && S.t > 0 && !paused) for (const q of pads) if (canShoot(S, q.p) && lastPutt(S, q.p) && !warned.has(q.p)) { warned.add(q.p); hear('last'); about = q.p; pop('Last putt!', S.balls[q.p].x, S.balls[q.p].y, 1); }
  if (S.t < 1 || S.over || hold || split || paused) return; const turns = S.opts.mode === 'turns', aiming = !turns || S.phase === 'aim', p = turns ? S.turn : me;
  const last = aiming && canShoot(S, p) && lastPutt(S, p) && !warned.has(p);
  if (last) { warned.add(p); upNow = turns ? S.turn : upNow; hear('last'); if (mine(p)) buzz([20, 60, 20]); news.say('turn', `<img alt="" src="${pic(p, 'shock')}"><div><small>${nameOf(p)}</small><b>Last putt!</b></div>`, 1.3, { color: '#d8342a', still: () => !!hole && !hole.S.over && canShoot(hole.S, p) }); }
  else if (turns && aiming && S.turn !== upNow) { upNow = S.turn; if (S.balls.length > 1) news.say('turn', `<img alt="" src="${pic(p, mine(p) ? 'cheer' : 'calm')}"><div><small>${nameOf(p)}</small><b>${mine(p) ? 'Your turn!' : 'is up'}</b></div>`, mine(p) ? 1.1 : 0.8, { color: tint(p), still: () => !!hole && !hole.S.over && hole.S.turn === p && hole.S.phase === 'aim' }); }
  // Something new on this hole is explained once on this device, one thing a hole, and never in a race.
  if (taught || racing() || !save.putted || !aiming || !mine(p)) return; taught = true;
  const L = news.LESSONS.find(([k, , has]) => !save.seen.includes(k) && has(hole.C, S)); if (!L) return; save.seen.push(L[0]); keep();
  const n = S.balls[p].n; news.say('lesson', `<img alt="" src="${news.lessonPic(L[0] === 'door' && hole.C.course === 8 ? 'bar' : L[0])}"><p>${typeof L[1] === 'function' ? L[1](hole.C) : L[1]}</p>`, 5, { still: () => hole?.S.balls[p]?.n === n && hole.S.balls[p].m === REST });
}
// Computer players pull faces too.
function react(p, mood, chance) { if (boss() && game.players[p].kind === 'bot' && Math.random() < chance) setTimeout(() => game && emote(p, mood), 350 + Math.random() * 500); }
function emote(p, mood) {
  if (now() - (lately[p] ?? -9e9) < 1200) return; lately[p] = now();
  showEmote(p, mood); if (wifi) net.send({ T: 'emo', p, e: mood });
}
// Stay with a player for a moment before the view moves on to the next one.
// A ball that rolls close to the cup makes the locals hold their breath, and groan if it goes past.
const edge = []; let calm = 0;
function nervous(S) {
  let tense = false; S.balls.forEach((b, i) => {
    const d = Math.hypot(b.x - hole.C.cup[0], b.y - hole.C.cup[1]), q = edge[i], close = b.m === MOVE && d < 1.5 && Math.abs(b.h - hole.C.floorAt(...hole.C.cup)) < 0.8; if (b.m === SUNK || b.m === WAIT) { edge[i] = null; return; }
    if (close && !q) edge[i] = { near: d }; else if (q) { q.near = Math.min(q.near, d); if (!close || d > q.near + 0.45) { edge[i] = null; if (q.near < 1 && S.t > calm) { calm = S.t + 2 * HZ; stage.gasp(hole.C.cup); hear('ooh'); } } }
    if (edge[i]) tense = true;
  }); stage.hush(tense);
}
// ---- racing: first in the cup wins the hole, however many putts it took
const racing = () => hole?.S.opts.mode === 'race', took = b => (b.at / HZ).toFixed(1) + ' seconds', NTH = ['1st', '2nd', '3rd', '4th'];
// Everyone in race order: those who are in, first in first, then whoever is closest to the cup along the course.
function raceOrder() { const S = hole.S, at = S.balls.map((b, i) => isOut(i) ? 1e9 : b.m === SUNK ? b.at - 1e6 : b.m === WAIT ? 1e6 : along(hole.C, b.x, b.y, b.h).left); return at.map((t, i) => i).sort((a, b) => at[a] - at[b] || a - b); }
let places = [], placesAt = 0;
function count321() { const c = $('count'), t = racing() && !hole.S.over ? (hole.info.t0 - now()) / 1000 : -9, s = t > 3 || t < -0.7 ? '' : t > 0 ? String(Math.ceil(t)) : 'Go!'; if (c.textContent === s) return; c.textContent = s; c.hidden = !s; if (s) { c.style.animation = 'none'; void c.offsetWidth; c.style.animation = ''; hear(s === 'Go!' ? 'go' : 'tick'); } }
let hold = null; const linger = (p, ms) => { if (hole.S.opts.mode === 'turns') hold = { p, left: ms / 1000 }; };
// Throw something at another player. It only makes a mess of their face.
const targets = p => game.players.map((q, i) => i).filter(i => i !== p && active(hole.S.balls[i]) && hole.S.balls[i].m !== WAIT);
// A golden duck was found: the first time on each hole counts towards trails.
const DUCKS = () => save.ducks.reduce((t, n) => t + (n || 0), 0);
function found(n) { if (save.ducks[n]) return; save.ducks[n] = 1; keep(); const have = DUCKS(), won = TRAILS.findIndex(t => t.need === have); toast(won > 0 ? 'New trail: ' + TRAILS[won].name + '. Put it on under Rewards' : 'Golden ducks found: ' + have + ' of ' + COUNT); }
function hurl(p, q, k) { if (now() - (lately['t' + p] ?? -9e9) < 1500) return; lately['t' + p] = now(); showHurl(p, q, k); if (wifi) net.send({ T: 'hurl', p, q, k }); }
function showHurl(p, q, k) {
  if (!hole || !game?.players[p] || !game.players[q] || p === q || !THROWS.some(t => t[0] === k)) return; hear('throw'); const at = hole;
  stage.hurl(p, q, k, () => { if (hole !== at) return; hear(k); if (mine(q)) buzz(25); const chip = $('chips').children[q]; if (chip) { chip.classList.remove('wow'); void chip.offsetWidth; chip.classList.add('wow'); } game.tally[q].hit++;
    if (boss() && game.players[q].kind === 'bot' && Math.random() < 0.6) setTimeout(() => { if (hole !== at || hole.S.over) return; if (k === 'flowers' || k === 'glitter') emote(q, k === 'glitter' ? 'cheer' : 'love'); else if (Math.random() < 0.6 && targets(q).includes(p)) hurl(q, p, ['tomato', 'pie', 'egg', 'slime', 'balloon', 'fish'][Math.floor(Math.random() * 6)]); else emote(q, 'angry'); }, 900); });
}
function showEmote(p, mood) {
  if (!game?.players[p] || !EMOTES.some(e => e[0] === mood)) return;
  stage.emote(p, mood); hear(mood);
  const chip = $('chips').children[p]; if (chip) { chip.classList.remove('wow'); void chip.offsetWidth; chip.classList.add('wow'); chip.querySelector('img').src = pic(p, mood); }
  bubbles.get(p)?.e.remove(); const e = el('div', 'bub', `<img alt="" src="${pic(p, mood)}">`); $('float').append(e); bubbles.set(p, { e, t: 0 });
}

// ---- points on their way. They wait beside the score, a streak flies over from where they were won, and then the number counts up.
const trips = [], owed = [0, 0, 0, 0];               // owed: what each player has won that the score doesn't show yet
function earn(p, pts, x, y, h, from = -1) {
  if (!pts || !hole || over || film) return; owed[p] += pts; const [sx, sy, r] = seen(x, y, h + 0.5, p); if (from >= 0) owed[from] -= pts; trips.push({ p, pts, left: pts, t: -0.45 - trips.filter(q => q.p === p && q.t < 0).length * 0.25, at: r && [sx, sy], from });
}
// Ends every trip at once, when the scores come up or a new hole starts.
function land() { for (const q of trips) q.e?.remove(); trips.length = 0; owed.fill(0); }
function travel(dt) {
  for (let i = trips.length - 1; i >= 0; i--) {
    const q = trips[i], chip = $('chips').children[q.p]; q.t += dt; if (!chip) return land(); if (q.t < 0) continue;
    if (!q.e && !q.home) { if (q.from >= 0) owed[q.from] += q.pts; const other = q.from >= 0 && $('chips').children[q.from]?.getBoundingClientRect(); if (other) q.at = [other.left + other.width / 2, other.top + other.height / 2]; if (!q.at) q.home = true; else { q.e = el('div', 'comet'); q.e.style.setProperty('--p', tint(q.p)); $('float').append(q.e); hear('whoosh'); } }
    if (!q.home) {
      const box = chip.getBoundingClientRect(), to = [box.left + box.width * 0.6, box.top + box.height / 2], [x0, y0] = q.at, u = Math.min(1, q.t / 0.55), k = u * u * (3 - 2 * u), mx = (x0 + to[0]) / 2 + (y0 - to[1]) * 0.28, my = (y0 + to[1]) / 2, at = v => [(1 - v) ** 2 * x0 + 2 * v * (1 - v) * mx + v * v * to[0], (1 - v) ** 2 * y0 + 2 * v * (1 - v) * my + v * v * to[1]], [x, y] = at(k), [bx, by] = at(Math.max(0, k - 0.16)), L = Math.hypot(x - bx, y - by);
      q.e.style.width = 16 + L + 'px'; q.e.style.transform = `translate(${bx - 8}px,${by - 8}px) rotate(${Math.atan2(y - by, x - bx)}rad)`; if (u < 1) continue; q.home = true; q.e.remove(); q.e = null; chip.classList.remove('got'); void chip.offsetWidth; chip.classList.add('got');
    }
    const n = Math.min(q.left, Math.max(1, Math.ceil(q.pts * dt / 0.5))); q.left -= n; owed[q.p] -= n; if (Math.floor((q.left + n) / q.pts * 8) !== Math.floor(q.left / q.pts * 8)) hear('count', 1 - q.left / q.pts); if (q.left <= 0) trips.splice(i, 1);
  }
}

// ---- the bar at the top, and your pranks
let chipKey = ''; const totalOf = i => game.totals[i] + (over ? 0 : hole.S.balls[i].pts), shownOf = i => totalOf(i) - owed[i];          // once the scores are up, the hole is in the totals
function drawChips(fresh) {
  if (!hole) return; const S = hole.S, race = racing() && S.t > 0 && over === null; if (race && (fresh || performance.now() - placesAt > 300)) { placesAt = performance.now(); raceOrder().forEach((p, i) => { places[p] = i; }); }
  const rank = game.players.map((p, i) => i).sort((a, b) => (race ? places[a] - places[b] : sideSum(game.players.map((q, k) => shownOf(k)), b) - sideSum(game.players.map((q, k) => shownOf(k)), a)) || a - b);
  const list = game.players.map((p, i) => { const b = S.balls[i]; return [shownOf(i), b.n, S.opts.mode === 'turns' ? S.turn === i && !S.over : false, !active(b), S.opts.pranks ? b.hand.length : 0, race && S.balls.length > 1 && b.n ? places[i] : -1, rank.indexOf(i), b.m === SUNK, trips.reduce((t, q) => t + (q.p === i && !q.home ? q.pts : 0), 0)]; }), key = JSON.stringify(list) + me;
  if (!fresh && key === chipKey) return; chipKey = key; const box = $('chips');
  if (fresh || box.children.length !== list.length) { box.innerHTML = ''; box.className = 'chips' + list.length; game.players.forEach((p, i) => { const c = el('button', 'chip', `<img alt="" src="${pic(i)}"><div><span>${p.name}</span><b></b><small></small></div><i></i><u>✓</u><em hidden></em>`); c.type = 'button'; c.style.setProperty('--p', tint(i)); c.onclick = () => { if (mine(i)) fan(fanFor === i ? null : i); }; box.append(c); }); }
  list.forEach(([pts, n, turn, done, hand, nth, at, home, due], i) => { const c = box.children[i], w = c.querySelector('em'); w.hidden = !due; w.textContent = '+' + due; c.style.setProperty('--r', at); c.classList.toggle('home', home); c.querySelector('b').textContent = pts; c.querySelector('small').textContent = isOut(i) ? 'out' : nth >= 0 ? NTH[nth] : n === 1 ? '1 putt' : n + ' putts'; c.classList.toggle('gone', isOut(i)); for (const k of [0, 1]) c.classList.toggle(SIDES[k], duo() && side(i) === k); c.classList.toggle('nth', nth >= 0); c.classList.toggle('turn', turn); c.classList.toggle('done', done); const k = c.querySelector('i'); k.hidden = !hand; k.textContent = hand; c.setAttribute('aria-label', `${game.players[i].name}, ${pts} points, ${n} putts`); });
}
function prankButton(p, kind) {
  const b = el('button', 'prank', `<img alt="" src="${prankPic(kind)}">${PRANK_TEXT[kind][0]}`); b.type = 'button'; b.setAttribute('aria-label', PRANK_TEXT[kind].join(': '));
  let from = null, moved = false;
  b.onpointerdown = e => { from = [e.clientX, e.clientY]; moved = false; b.setPointerCapture(e.pointerId); };
  b.onpointermove = e => { if (!from || !PLACED[kind]) return; if (!moved && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 22) { moved = true; arm(p, kind, b); armed.held = true; } if (moved) aimPrank(e.clientX, e.clientY - 46); };
  b.onpointerup = e => { if (moved) { drop(e.clientX, e.clientY - 46); } from = null; };
  b.onpointercancel = () => { from = null; if (moved) disarm(); };
  b.onclick = () => { if (moved) { moved = false; return; } if (armed?.b === b) return disarm(); if (PLACED[kind]) arm(p, kind, b); else use(p, kind, 0, 0); };
  return b;
}
// Each person at this screen has a pad: a face for emotes, their pranks, and a pointer to the cup. When the screen is
// split every pad covers its own part.
let pads = [], split = false, fanFor = null, armed = null;
function lay(n, force) {
  const list = n > 1 ? people() : [me], key = list.join(); split = n > 1;
  if (!force && pads.length === n && (split ? pads.key === key : true)) return;
  stage.split(n > 2 ? 4 : n, game.players.map((p, i) => split ? Math.max(0, list.indexOf(i)) : 0)); if (!force) { fan(null); aims.clear(); disarm(); }
  document.body.classList.toggle('split', split); $('pads').innerHTML = '';
  pads = list.map((p, i) => {
    const e = el('div', 'pad', '<button class="emo" type="button" aria-label="Emotes"><img alt=""></button><div class="hand"></div><div class="nix" hidden>✕</div><div class="power" hidden><b></b><i></i></div><div class="toCup" hidden><i></i><svg viewBox="0 0 24 24"><path d="M7 21V3l12 5-10 5v8z"/></svg></div>'), [x, y, w, h] = stage.rect(i); e.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
    const q = { p, e, emo: e.children[0], hand: e.children[1], nix: e.children[2], bar: e.children[3], cup: e.children[4], key: '' }; if (!i) q.emo.id = 'emoteBtn'; q.emo.onclick = () => { const who = split ? p : me; fan(fanFor === who ? null : who); }; $('pads').append(e); return q;
  });
  pads.key = key; $('map').hidden = pads.length === 3; drawHand(true);
}
let fanKey = '';
function drawHand(force) {
  if (!hole) return; const S = hole.S; if (armed && !S.balls[armed.p].hand.includes(armed.kind)) disarm();
  for (const q of pads) {
    if (!split) q.p = me; const b = S.balls[q.p], own = b && mine(q.p), show = game.cfg.pranks && own && active(b) ? b.hand : [], key = q.p + show.join();
    if (key === q.key && !force) continue; q.key = key; q.hand.innerHTML = ''; for (const k of show) q.hand.append(prankButton(q.p, k)); q.emo.hidden = !own; if (own) q.emo.firstChild.src = pic(q.p, 'laugh');
  }
  const more = fanFor !== null && fanFor !== me && !split && game.cfg.pranks ? S.balls[fanFor].hand : [], key = fanFor + more.join(); if (key === fanKey && !force) return; fanKey = key;
  $('fanHand').innerHTML = ''; for (const k of more) $('fanHand').append(prankButton(fanFor, k));
}
function fan(p) {
  fanFor = p; $('fan').hidden = p === null; if (p === null) return;
  const r = stage.rect(split ? Math.max(0, pads.findIndex(q => q.p === p)) : 0); $('fan').style.left = Math.max(8, Math.min(innerWidth - 300, r[0] + 12)) + 'px'; $('fan').style.bottom = `calc(${innerHeight - r[1] - r[3] + (innerWidth >= 700 && innerHeight >= 700 && !split ? 112 : 94)}px + var(--b))`;
  $('fanThrow').innerHTML = ''; const them = targets(p); $('fanThrow').hidden = game.players.length < 2; $('fanThrow').classList.toggle('dim', !them.length);
  for (const [k, word] of THROWS) { const b = el('button', '', `<img alt="Throw ${word.toLowerCase()}" src="${throwIcon(k).toDataURL()}">`); b.type = 'button'; b.onclick = () => { const list = targets(p); if (!list.length) return toast('Nobody to throw at yet'); if (list.length < 2) { if (list.length) hurl(p, list[0], k); return fan(null); } $('fanThrow').innerHTML = ''; $('fanThrow').append(el('span', '', 'At whom?')); for (const q of list) { const t = el('button', '', `<img alt="${nameOf(q)}" src="${pic(q)}">`); t.type = 'button'; t.onclick = () => { hurl(p, q, k); fan(null); }; $('fanThrow').append(t); } }; $('fanThrow').append(b); }
  $('fanFaces').innerHTML = ''; for (const [mood, word] of EMOTES) { const b = el('button', '', `<img alt="${word}" src="${pic(p, mood)}">`); b.type = 'button'; b.onclick = () => { emote(p, mood); fan(null); }; $('fanFaces').append(b); }
  drawHand(true);
}
// Where to show something about player p: in their own part of the screen, or in the first one it can be seen from.
function seen(x, y, h, p) {
  const own = split ? pads.findIndex(q => q.p === p) : 0; if (own >= 0) return [...stage.project(x, y, h, own).slice(0, 2), stage.rect(own)];
  for (let i = 0; i < pads.length; i++) { const [a, b, on] = stage.project(x, y, h, i); if (on) return [a, b, stage.rect(i)]; } return [];
}
// A flag at the edge of the screen while the cup is out of sight.
function pointers() {
  const S = hole.S, C = hole.C; pads.forEach((q, i) => {
    const [x, y, on] = stage.project(C.cup[0], C.cup[1], C.floorAt(...C.cup) + 0.6, i), hide = on || S.t < 1 || !!S.over || far || ['turn', 'result', 'lesson', innerWidth < 560 && 'strip'].includes(news.showing()); q.cup.hidden = hide; if (hide) return;
    const [rx, ry, w, h] = stage.rect(i), r = $('map').getBoundingClientRect(), py = Math.max(ry < 9 ? 154 : 34, Math.min(h - 114, y - ry)); let px = Math.max(34, Math.min(w - 34, x - rx));
    if (px + rx > r.left - 34 && px + rx < r.right + 34 && py + ry < r.bottom + 34) px = r.left - rx - 34;             // not on top of the map
    if (!split && innerWidth >= 700 && py < 40 + 56 * S.balls.length) px = Math.max(232, px);                                // or of the list of scores
    q.cup.style.transform = `translate(${px}px,${py}px)`; q.cup.firstChild.style.transform = `rotate(${Math.atan2(y - ry - py, x - rx - px)}rad)`;
  });
}
// The small map. Tapping it shows the whole hole.
let base = null, far = false, mapAt = 0;
// A plan of the hole that fits in w by h pixels. at() gives the place of a point of the course on it.
function plan(C, w, h) {
  const [x0, y0, x1, y1] = C.box, pad = 1.6, W = x1 - x0 + pad * 2, D = y1 - y0 + pad * 2, z = Math.min(w / W, h / D), dp = 2, at = (x, y) => [(x - x0 + pad) * z * dp, (y1 + pad - y) * z * dp];
  const v = document.createElement('canvas'); v.width = W * z * dp; v.height = D * z * dp; v.style.width = W * z + 'px'; v.style.height = D * z + 'px'; const c = v.getContext('2d'); c.lineJoin = 'round';
  const lay = (f, grow) => { c.beginPath(); f.p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...at(...q))); c.closePath(); if (grow) { c.lineWidth = grow; c.stroke(); } c.fill(); };
  // Slopes are darker, with an arrow pointing downhill.
  const hill = f => {
    const g = Math.hypot(f.gx, f.gy); if (g < 0.01) return; c.fillStyle = c.strokeStyle = 'rgba(42,33,64,.2)'; lay(f); const mx = f.p.reduce((t, q) => t + q[0], 0) / f.p.length, my = f.p.reduce((t, q) => t + q[1], 0) / f.p.length, [x, y] = at(mx, my), dx = -f.gx / g, dy = f.gy / g, s = Math.min(5.5, z * 1.1);
    c.strokeStyle = '#fff'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x - dx * s * 0.5 - dy * s, y - dy * s * 0.5 + dx * s); c.lineTo(x + dx * s * 0.5, y + dy * s * 0.5); c.lineTo(x - dx * s * 0.5 + dy * s, y - dy * s * 0.5 - dx * s); c.stroke();
  };
  const low = C.floors.filter(f => !f.over), high = C.floors.filter(f => f.over); for (const list of [low, high]) { c.fillStyle = c.strokeStyle = '#2a2140'; list.forEach(f => lay(f, 9)); for (const f of list) { c.fillStyle = c.strokeStyle = f.belt ? '#a9adbd' : f.s === 'ice' ? '#a9e2fa' : ['#6fd06a', '#a7b9f7', '#4dc09a', '#9a72c4', '#ea7f9c', '#b4cf45', '#ffcf4f', '#7fd06a', '#e0645c', '#3fc9bc'][C.course]; lay(f, 1); hill(f); } }
  c.strokeStyle = '#fff'; c.lineWidth = 3; C.mirrors.forEach((m, i) => { const [x, y] = at(m.x, m.y); c.fillStyle = ['#ff6fd8', '#4fe3ff', '#ffb03a', '#8dff6a'][i >> 1]; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); c.stroke(); }); c.setLineDash([5, 6]); for (const r of C.rails) { c.beginPath(); r.pts.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...at(q[0], q[1]))); c.stroke(); }
  c.setLineDash([]); return { v, at };
}
const flagAt = (c, [x, y]) => { c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 20); c.stroke(); c.fillStyle = '#ff5c4d'; c.beginPath(); c.moveTo(x, y - 22); c.lineTo(x + 15, y - 16); c.lineTo(x, y - 9); c.fill(); };
function drawMap(fresh) {
  const C = hole.C, S = hole.S, v = $('map'); if (fresh) { base = plan(C, 92, 124); v.width = base.v.width; v.height = base.v.height; v.style.width = base.v.style.width; v.style.height = base.v.style.height; } const P = base.at;
  v.classList.toggle('on', far); if (!fresh && ++mapAt % 4) return; const c = v.getContext('2d'); c.clearRect(0, 0, v.width, v.height); c.drawImage(base.v, 0, 0); flagAt(c, P(...C.cup));
  S.balls.forEach((b, i) => { if (b.m === WAIT || !active(b)) return; const [x, y] = P(b.x, b.y), big = split ? mine(i) : i === (S.opts.mode === 'turns' ? S.turn : me); c.beginPath(); c.arc(x, y, big ? 8 : 6, 0, 7); c.fillStyle = CHARS[game.players[i].c].body; c.fill(); c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke(); });
}
function arm(p, kind, b) { disarm(); armed = { p, kind, b }; b.classList.add('on'); hear('tap'); }
function disarm() { armed?.b.classList.remove('on'); armed = null; stage.place(null); }
// The highest floor under the finger.
function spotFor(px, py) { const C = hole.C, v = stage.viewAt(px, py); let best = stage.pick(px, py, 0, v), top = -1e9; for (let h = C.low; h < C.low + 6; h += 0.05) { const q = stage.pick(px, py, h, v), at = C.floorAt(...q); if (at > top && Math.abs(at - h) < 0.06) { top = at; best = q; } } return best; }
function aimPrank(px, py) { const [x, y] = spotFor(px, py), h = hole.C.floorAt(x, y); stage.place(armed.kind, x, y, h < -99 ? hole.C.low : h, canPlace(hole.C, hole.S, armed.kind, x, y)); }
function drop(px, py) { const a = armed, [x, y] = spotFor(px, py); if (!a) return; if (!canPlace(hole.C, hole.S, a.kind, x, y)) { hear('no'); toast(a.kind === 'whirl' ? 'Drop it on the course' : 'Not there. Try further from the cup, tee and balls'); disarm(); return; } disarm(); use(a.p, a.kind, x, y); }
function use(p, kind, x, y) {
  if (hole.S.over || hole.S.t < 1) return;
  if (ON_SELF[kind]) { if (!canShoot(hole.S, p)) return toast('Save it for your own putt'); const b = hole.S.balls[p]; if (kind === 'swap') { if (swapWith(hole.C, hole.S, p) < 0) return toast('You’re already the closest to the cup'); } else if (b.mag || b.hvy || b.spr) return toast('One at a time'); }
  if (ON_ALL[kind] && !canPlace(hole.C, hole.S, kind, x, y, p)) return toast(kind === 'turbo' ? 'Everyone is fired up already' : hole.S.boom || hole.S.balls.some(b => b.fuse) ? 'There is a bomb about already' : 'Nobody is left to set it off');
  hole.do({ k: 'prank', p, kind, x, y }); fan(null);
}

// ---- putting. Drag back like a catapult; in Scramble on one screen each finger works the ball it started on.
// Sliding back to where the finger started cancels the putt.
const aims = new Map(), fingers = new Map(); let free = null, pinch = 0;     // free: the spot on the course you dragged the view to

const SAFE = 30, FULL = v => Math.max(110, Math.min(stage.rect(v)[2], stage.rect(v)[3]) * 0.36);
const pull = a => { const dx = a.x0 - a.x, dy = a.y0 - a.y, d = Math.hypot(dx, dy), f = FULL(a.v); if (d < SAFE) return null; const k = Math.min(1, (d - SAFE + 6) / f), v = 1 + (MAX_SPEED - 1) * k ** 1.5, sway = hole.S.balls[a.p]?.diz ? 0.34 * Math.sin(now() / 330) + 0.14 * Math.sin(now() / 137) : 0, cs = Math.cos(sway), sn = Math.sin(sway), [ux, uy] = stage.toCourse(dx * cs - dy * sn, dx * sn + dy * cs, a.v), L = Math.hypot(ux, uy); return { x: ux / L * v, y: uy / L * v, k }; };
function shooterAt(x, y) {
  if (tv) return null; const S = hole.S, can = people().filter(p => canShoot(S, p) && ![...aims.values()].some(a => a.p === p)); if (!split) return can[0] ?? null;
  const p = pads[stage.viewAt(x, y)]?.p; return can.includes(p) ? p : null;
}
const cv = $('course'), dropped = () => { hear('cancel'); toast('Shot cancelled'); };
cv.onpointerdown = e => {
  if (document.body.dataset.at !== 'play' || !hole) return; unlock(); if (fanFor !== null) { fan(null); if (!armed) return; }
  try { cv.setPointerCapture(e.pointerId); } catch { /* the finger has already gone */ }
  if (film) { film.done = true; return; } if (veil) { veil.t = 9; return; } if (sums) { sums.t += 1.7; return; }
  news.skip();
  if (hold && hole.S.turn !== hold.p) { hold = null; return; }
  if (hole.S.t < 1) { if (!wifi) clock = Math.max(clock, hole.info.t0 - 250); return; }       // a tap skips the look along the course
  if (armed) { armed.finger = e.pointerId; aimPrank(e.clientX, e.clientY); return; }
  fingers.set(e.pointerId, [e.clientX, e.clientY]);
  const p = shooterAt(e.clientX, e.clientY);
  if (p !== null && !split) free = null;
  if (p !== null) aims.set(e.pointerId, { p, v: stage.viewAt(e.clientX, e.clientY), x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, k: 0 });
  else if (fingers.size === 2) { const [a, b] = [...fingers.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); if (hole.S.opts.mode === 'turns' || people().length === 1) { if ([...aims.values()].some(a => a.out)) dropped(); aims.clear(); } }
};
cv.onpointermove = e => {
  if (armed && armed.finger === e.pointerId) return aimPrank(e.clientX, e.clientY);
  const a = aims.get(e.pointerId), f = fingers.get(e.pointerId); if (!f) return;
  const dx = e.clientX - f[0], dy = e.clientY - f[1]; fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (a) { a.x = e.clientX; a.y = e.clientY; const q = pull(a), n = q ? Math.floor(q.k * 10) : 0; if (q) a.out = true; if (n !== a.k) { a.k = n; if (n) buzz(4); } }
  else if (fingers.size === 2) { const [p, q] = [...fingers.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pinch && !split) stage.zoomBy(pinch / d); pinch = d; }
  else if (!split && !far) { const k = stage.grain() * 1.15, [x, y] = stage.toCourse(-dx * k, -dy * k); free ||= stage.spot(0); [free.x, free.y] = leash(hole.C, free.x + x, free.y + y); }
};
// The dragged view stays within a few steps of the course.
const LEASH = 3.2;
function leash(C, x, y) {
  let best = 1e9, bx = x, by = y; for (let i = 1; i < C.way.length; i++) { const a = C.way[i - 1], b = C.way[i], dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))), px = a[0] + dx * u, py = a[1] + dy * u, d = Math.hypot(x - px, y - py); if (d < best) { best = d; bx = px; by = py; } }
  const k = best > LEASH ? LEASH / best : 1; return [bx + (x - bx) * k, by + (y - by) * k];
}
cv.onpointerup = cv.onpointercancel = e => {
  if (armed && armed.finger === e.pointerId) return e.type === 'pointerup' ? drop(e.clientX, e.clientY) : disarm();
  fingers.delete(e.pointerId); pinch = 0; const a = aims.get(e.pointerId); aims.delete(e.pointerId);
  if (!a || e.type !== 'pointerup' || paused) return; const q = pull(a); if (!q && a.out) dropped(); if (q && canShoot(hole.S, a.p)) { shots[a.p] = q.k; hole.do({ k: 'shot', p: a.p, x: q.x, y: q.y }); free = null; }
};
cv.addEventListener('wheel', e => { stage.zoomBy(e.deltaY > 0 ? 1.08 : 0.93); }, { passive: true });
// While somebody aims: an arrow on the ground for the direction, a bar for the power, and a ring where the finger started,
// which is where to let go to cancel. None of them says where the ball will end up. The thin line on the bar is the last putt.
const shots = [];
function preview() {
  const list = [], S = hole.S, C = hole.C;
  for (const a of aims.values()) {
    const q = pull(a); if (!q || !canShoot(S, a.p)) continue; const b = S.balls[a.p], L = Math.hypot(q.x, q.y), dx = q.x / L, dy = q.y / L, h = b.m === REST ? b.h : C.floorAt(b.x, b.y), up = (C.floorAt(b.x + dx * 0.6, b.y + dy * 0.6) - h) / 0.6;
    list.push({ x: b.x, y: b.y, h, dx, dy, k: q.k, up: Math.abs(up) < 0.8 ? up : 0 });
  }
  stage.aim(list);
  pads.forEach((q, v) => {
    const a = [...aims.values()].find(a => a.v === v && canShoot(S, a.p)), p = a && pull(a), on = !!p || !!a?.out; q.bar.hidden = q.nix.hidden = !on; if (!on) return;
    q.bar.style.setProperty('--k', p ? p.k : 0); q.bar.firstChild.style.background = `hsl(${125 - 125 * (p?.k || 0)} 90% 48%)`; const was = shots[a.p]; q.bar.lastChild.hidden = was === undefined; if (was !== undefined) q.bar.lastChild.style.bottom = was * 100 + '%';
    if (tv) q.nix.hidden = true; else { const [x, y] = stage.rect(v); q.nix.style.left = a.x0 - x + 'px'; q.nix.style.top = a.y0 - y + 'px'; q.nix.classList.toggle('on', !p); }
  });
}

// Put a prank in player q's way.
function trap(p, kind, q) {
  const S = hole.S, C = hole.C, b = S.balls[q]; for (let i = 0; i < 12; i++) { const w = routeAt(C, along(C, b.x, b.y, b.h).s + (kind === 'whirl' ? Math.random() : 1.5 + Math.random() * 3)), x = w[0] + Math.random() - 0.5, y = w[1] + Math.random() - 0.5; if (canPlace(C, S, kind, x, y)) { hole.do({ k: 'prank', p, kind, x, y }); return; } }
}

// ---- computer players
const brains = new Map(); let rest = 0;
function bots(dt) {
  if (!boss() || hole.S.over || hole.S.t < 1 || hold) return; const S = hole.S, C = hole.C, moving = C.rotors.length + C.sliders.length + C.gates.length;
  const end = performance.now() + 5;
  game.players.forEach((pl, p) => {
    if (pl.kind !== 'bot') return; const b = S.balls[p];
    if (!canShoot(S, p)) { brains.delete(p); return; }
    let q = brains.get(p); if (q && (q.x !== b.x || q.y !== b.y || q.z !== S.zones.length)) { brains.delete(p); q = null; }
    if (!q) { const wait = q?.wait ?? (racing() ? [330, 210, 110][game.cfg.skill] : 170); q = { x: b.x, y: b.y, z: S.zones.length, wait, at: S.t + wait, it: think(C, S, p, wait, 18, 7) }; brains.set(p, q); }
    while (!q.res && performance.now() < end) { const r = q.it.next(); if (r.done) q.res = r.value; }
    if (!q.res || S.t < q.at) return;
    if (moving && S.t > q.at + 8 && q.wait < 700) { const wait = Math.round(q.wait * 1.8); brains.set(p, { ...q, res: null, wait, at: S.t + wait, it: think(C, S, p, wait, 18, 7) }); return; }
    const own = b.hand.find(k => ON_SELF[k]); if (own && !b.mag && !b.hvy && !b.spr && Math.random() < 0.6 && (own !== 'swap' || swapWith(C, S, p) >= 0)) { hole.do({ k: 'prank', p, kind: own, x: 0, y: 0 }); if (own === 'swap' || own === 'spring') { brains.delete(p); return; } }        // think again from the new spot
    hole.do({ k: 'shot', p, ...wobble(q.res, b.diz ? 0 : game.cfg.skill) }); brains.delete(p);
  });
  // Now and then one of them plays a prank on somebody else.
  rest -= dt; if (!S.opts.pranks || rest > 0) return; rest = 1.5 + Math.random() * 2;
  game.players.forEach((pl, p) => {
    if (pl.kind !== 'bot' || Math.random() > 0.4) return; const kind = S.balls[p].hand.find(k => !ON_SELF[k]); if (!kind) return;
    const foes = S.balls.map((b, i) => i).filter(i => i !== p && !(duo() && side(i) === side(p)) && active(S.balls[i]) && S.balls[i].n > 0 && (S.opts.mode !== 'turns' || i === S.turn)), t = foes[Math.floor(Math.random() * foes.length)]; if (t === undefined) return;
    const b = S.balls[t], d = Math.hypot(b.x - C.cup[0], b.y - C.cup[1]);
    if (kind === 'cork') { if (d < 4) hole.do({ k: 'prank', p, kind, x: 0, y: 0 }); return; }
    if (ON_ALL[kind]) { if (canPlace(C, S, kind, 0, 0, p)) hole.do({ k: 'prank', p, kind, x: 0, y: 0 }); return; }
    trap(p, kind, t);
  });
}

// ---- every frame
// Whenever somebody's turn starts, and in Scramble when your ball comes to rest, the view goes back to the ball: no
// panning, pinching or whole-hole view is left over, and a finger still down from before has to be lifted first.
let turnKey = '';
function look2ball(S) {
  const b = S.balls[me], key = S.t < 1 || S.over || hold ? '' : S.opts.mode === 'turns' ? (S.phase === 'aim' ? S.turn + ':' + S.since : '') : b && b.m === REST && !split ? 'r' + b.n : ''; if (key === turnKey) return;
  turnKey = key; if (!key) return; free = null; far = false; pinch = 0; if (!aims.size) fingers.clear(); stage.refocus();
}
let last = 0, slow = 0, count = 0, spare = 0;
const gaze = [];                                       // the way each view faces, kept still while its player aims
const TILT = v => stage.slim(v) ? 0.95 : 0.76;
function whole(C, v, now) {                              // the whole hole from high up
  const [x0, y0, x1, y1] = C.box, tilt = 1.25, up = stage.reach(x1 - x0 + 4, y1 - y0 + 6, tilt, v), side = stage.reach(y1 - y0 + 4, x1 - x0 + 6, tilt, v), turn = side < up * 0.85;
  stage.look(v, (x0 + x1) / 2, (y0 + y1) / 2, C.low, (turn ? side : up) + C.high - C.low, turn ? -Math.PI / 2 : 0, tilt, now);
}
// Look along the route from s steps in.
function along2(C, s, v) { const all = C.dist[C.dist.length - 1], a = routeAt(C, Math.min(s, all - 3)), b = routeAt(C, Math.min(s, all - 3) + 5), dx = b[0] - a[0], dy = b[1] - a[1]; if (Math.hypot(dx, dy) > 0.5) gaze[v] = Math.atan2(dx, dy); return gaze[v] ?? 0; }
// Follow a ball, unless the view was dragged away: then it stays on that spot of the course, whatever the balls do.
function follow(C, b, v, still, now) {
  if (free && !split) { const h = C.floorAt(free.x, free.y); if (h > -99) free.h += (h - free.h) * 0.1; return stage.look(v, free.x, free.y, free.h, Math.max(stage.reach(6.3, 12, TILT(v), v), 9.5), gaze[v] ?? 0, TILT(v), now); }
  const here = along(C, b.x, b.y, b.h), tilt = TILT(v), d = Math.max(stage.reach(6.3, 12, tilt, v), 9.5), yaw = still ? gaze[v] ?? 0 : along2(C, here.s, v), lead = Math.min(stage.deep(d, tilt) * 0.2, here.left + 1);
  stage.look(v, b.x + Math.sin(yaw) * lead, b.y + Math.cos(yaw) * lead, Math.max(C.low, Math.min(b.h, C.low + 12)), d, yaw, tilt, now);
}
function camera(now) {
  const S = hole.S, C = hole.C;
  if (S.t < 1) {                                         // fly from the cup back to the tee
    const all = along(C, ...C.tee, 0).all, u = Math.max(0, Math.min(1, (1 + hole.target() * 1000 / HZ / FLY - 0.16) / 0.74)), s = all * (1 - u * u * (3 - 2 * u)), [x, y, h] = routeAt(C, s), tilt = TILT(0), d = Math.max(stage.reach(6.3, 12, tilt), 9.5) * (1 + 0.35 * Math.sin(u * Math.PI)), yaw = along2(C, s, 0), lead = stage.deep(d, tilt) * 0.2 * u;
    return stage.look(0, x + Math.sin(yaw) * lead, y + Math.cos(yaw) * lead, h, d, yaw, tilt, now);
  }
  if (S.over) return pads.forEach((q, v) => stage.look(v, ...C.cup, C.floorAt(...C.cup), Math.max(9, stage.reach(5, 8, TILT(v), v)), gaze[v] ?? 0, TILT(v)));
  pads.forEach((q, v) => {
    let f = split ? q.p : S.opts.mode === 'turns' ? hold ? hold.p : S.turn : me; if (hold && S.balls[f].m === SUNK) return stage.look(v, ...C.cup, C.floorAt(...C.cup), Math.max(7.5, stage.reach(4.6, 7, TILT(v), v)), gaze[v] ?? 0, TILT(v)); if (!active(S.balls[f]) && !(hold && f === hold.p)) { const o = S.balls.findIndex(active); if (o >= 0) f = o; }
    if (far && !split) return whole(C, v); const aiming = [...aims.values()].some(a => a.v === v && pull(a)); follow(C, S.balls[f], v, aiming || S.balls[f].m === RAIL); if (slowed > 0) stage.look(v, (S.balls[f].x + C.cup[0]) / 2, (S.balls[f].y + C.cup[1]) / 2, C.floorAt(...C.cup), Math.max(6, stage.reach(3.6, 5, 0.62, v)), gaze[v] ?? 0, 0.62);
  });
  if (pads.length === 3) whole(C, 3);
}
function tick(ms) {
  requestAnimationFrame(tick); frame(Math.min(0.1, (ms - last) / 1000 || 0.016)); last = ms;
}
function frame(dt) {
  if (document.body.dataset.at === 'remote') return;
  if (!hole) return demo(dt);
  band(); if (veil) { if (tv) padOut(); return waiting(dt); } if (film || show2) { if (tv) padOut(); return film ? cinema(dt) : stand(dt); }
  if (sums) { if (tv) padOut(); return adding(dt); }
  if (hold && (hold.left -= dt) <= 0) hold = null;
  if (!paused || wifi) { clock += dt * 1000 * crawl(dt); hole.update(); bots(dt); }
  const S = hole.S;
  $('title').classList.toggle('on', S.t < 1);
  if (mine(S.turn) && S.opts.mode === 'turns') me = S.turn;
  if (S.t >= 1 && over === null && S.opts.mode !== 'turns' && people().length > 1) lay(people().length); else lay(1);
  look2ball(S); camera(); preview(); stage.keep(!!hold); stage.draw(S, dt, S.over || S.t < 1 ? [] : split ? pads.map(q => q.p) : [S.opts.mode === 'turns' ? S.turn : me]);
  introduce(S); if (!paused) news.tick(dt); $('play').classList.toggle('stack', innerWidth >= 700 && !split && game.players.length > 1);
  travel(dt); nervous(S); drawChips(); drawHand(); drawMap(); pointers(); talk(S); count321(); if (tv) padOut();
  for (let i = popups.length - 1; i >= 0; i--) { const p = popups[i]; p.t += dt; if (p.t > 1.7 || !p.e.isConnected) { p.e.remove(); popups.splice(i, 1); continue; } const [x, y, r] = seen(p.x, p.y, p.h + p.t * 0.7, p.p); p.e.hidden = !r; if (!r) continue; p.w ||= p.e.offsetWidth; p.e.style.transform = `translate(${Math.max(r[0] + 8, Math.min(r[0] + r[2] - p.w - 8, x - p.w / 2))}px,${Math.max(r[1] + 80, Math.min(r[1] + r[3] - 130, y - 30))}px) scale(${Math.min(1, p.t * 8)})`; p.e.style.opacity = Math.min(1, (1.7 - p.t) * 4); }
  for (const [p, b] of bubbles) { b.t += dt; const q = S.balls[p]; if (b.t > 2.2) { b.e.remove(); bubbles.delete(p); const c = $('chips').children[p]; if (c) { c.classList.remove('wow'); c.querySelector('img').src = pic(p); } continue; } const out = !active(q) || q.m === WAIT; const [x, y, r] = out ? [] : seen(q.x, q.y, q.h + 1.25, p); b.e.hidden = !r; if (!r) continue; const k = Math.min(1, b.t * 7, (2.2 - b.t) * 7); b.e.style.transform = `translate(${Math.max(r[0] + 50, Math.min(r[0] + r[2] - 50, x))}px,${Math.max(r[1] + (r[1] < 9 ? 200 : 130), Math.min(r[1] + r[3] - 90, y))}px) scale(${k * (1 + 0.06 * Math.sin(b.t * 14))})`; }
  // Until this device has made its first putt, show how.
  const teach = !save.putted && !aims.size && S.t > 60 && !paused && !tv && people().some(p => canShoot(S, p)); if (teach !== coached) { coached = teach; $('coach').hidden = !teach; }
  if (S.over && over === null && S.t > S.over + HZ * (racing() ? 2.2 : S.balls.some(b => b.ace) ? 3.3 : 2.5)) wrap();
  pace(dt);
}
// The band follows the game: it hushes for a short putt, hurries in a race, and plays softly behind the scores and the menu.
// In a WiFi game only the phone running it plays the tune, since four phones in one room would never quite be in time.
let moodKey = '';
function band() {
  const S = hole.S, at = document.body.dataset.at, off = wifi && !net.hosting(), race = racing() && S.t > 0 && !S.over && !film; let near = false;
  if (S.opts.mode === 'turns' && S.phase === 'aim' && aims.size) { const b = S.balls[S.turn]; near = Math.hypot(b.x - hole.C.cup[0], b.y - hole.C.cup[1]) < 4.5; }
  const m = { off, race, last: race && (S.home > 0 || S.end - S.t < 15 * HZ), quiet: at !== 'play' || show2 || sums || veil ? 2 : near ? 1 : 0 }, k = JSON.stringify(m); if (k !== moodKey) { moodKey = k; setMood(m); }
}
let said = '', where = '';
function talk(S) {
  let t = '';
  if (S.t < 1 || S.over || hold && hold.p !== S.turn) t = '';
  else if (!split && !tv && [...aims.values()].some(a => a.out && !pull(a))) t = 'Let go to cancel';
  else if (armed) t = (armed.held ? 'Let go to drop ' : 'Tap the course to drop ') + PRANK_TEXT[armed.kind][0];
  else if (!tv && S.balls[me]?.diz && mine(me) && canShoot(S, me)) t = 'You’re dizzy. Time it well';
  else if (S.opts.mode === 'turns') { if (S.phase === 'aim') { const p = S.turn, left = S.opts.limit ? S.opts.limit - (S.t - S.since) / HZ : 99; t = tv && mine(p) ? nameOf(p) + ', putt on your phone' : mine(p) ? (people().length > 1 ? nameOf(p) + ', drag back to putt' : 'Your turn. Drag back to putt') : nameOf(p) + (game.players[p].kind === 'bot' ? ' is thinking' : ' is aiming'); if (left < 15) t += ' (' + Math.ceil(left) + ')'; } }
  else { const ppl = people(); if (S.t < 3 * HZ) t = racing() ? 'First one in wins' : tv ? 'Go! Drag back on your phone' : ppl.length > 1 ? 'Go! Drag back in your own part' : 'Go! Drag back to putt'; }
  if (t !== said) $('say').textContent = said = t;
  // One small line: the hole, where it comes in the game, its par, and which putt this is.
  const b = S.balls[S.opts.mode === 'turns' ? S.turn : me], w = S.t < 1 || S.over || split || !b ? '' : hole.C.name + (game.holes.length > 1 ? ', ' + (game.idx + 1) + ' of ' + game.holes.length : '') + (racing() ? '' : ', par ' + hole.C.par + (active(b) ? ', putt ' + (b.n + (canShoot(S, S.balls.indexOf(b)) || !b.n ? 1 : 0)) + ' of ' + most(S) : '')); if (w !== where) $('where').textContent = where = w;
  const c = $('clock'), show = S.opts.mode !== 'turns' && !S.over && S.t > 0; c.hidden = !show; if (show) { const s = Math.max(0, Math.ceil((S.end - S.t) / HZ)); if (c.textContent !== String(s)) { c.textContent = s; c.classList.toggle('low', s <= 10); } }
}
// Drop some detail if frames are slow, unless the player chose a setting.
function pace(dt) {
  if (save.look !== 'auto' || document.hidden) return; count++; if (count < 40) return; slow += dt; spare++;
  if (spare < 90) return; const avg = slow / spare; slow = spare = 0; if (avg > 0.0235 && stage.getLevel() < stage.LEVELS - 1) { stage.setLevel(stage.getLevel() + 1); save.level = stage.getLevel(); keep(); count = 0; }
}
function applyLook() { stage.setLevel(save.look === 'best' ? 0 : save.look === 'smooth' ? stage.LEVELS - 1 : Math.max(stage.firstLevel(), save.level)); count = slow = spare = 0; }

// A quiet game between computer players behind the menus.
let show = null;
// The live picture behind the opening screen: the chosen place, seen from where its giant looks best, with three balls at play.
const FRONT = [31, 8, 38, 23, 42, 46, 62, 79, 87, 97], front = () => { const c = save.course; if (c === WILD && tidy(save.seed)) return numberFor(tidy(save.seed), 0); return number(FRONT[c] ?? FRONT[Math.floor(Date.now() / 86400000) % FRONT.length], save.flip); };
function demo(dt) {
  if (!show) { const C = build(front()); stage.split(1); const S = start(C, 3, 5, { mode: 'scramble', pranks: false, first: 0, limit: 999 }); stage.cast([0, 4, 6]); stage.course(C); show = { C, S, t: 0, n: 0, spot: postcard(C, stage.giantAt(), stage.slim()) }; S.balls.forEach((b, i) => tee(b, i)); }
  function tee(b, i) { const [x, y] = routeAt(show.C, Math.max(0.01, show.spot.s - 1.6 + i * 1.1)); b.m = REST; b.x = b.lx = x; b.y = b.ly = y; b.h = b.lh = show.C.floorAt(x, y); b.vx = b.vy = b.vh = 0; }
  const { C, S } = show; clock += dt * 1000; show.t += dt; let n = Math.min(12, Math.floor(show.t * HZ)); show.t -= n / HZ; while (n--) step(C, S);
  S.balls.forEach((b, i) => {
    if (b.m !== MOVE && b.m !== RAIL && Math.abs(along(C, b.x, b.y, b.h).s - show.spot.s) > 6) tee(b, i);
    else if (canShoot(S, i) && Math.random() < 0.012) { b.n = 0; const here = along(C, b.x, b.y, b.h).s, back = here > show.spot.s ? -3 : 3, w = routeAt(C, Math.max(0.01, here + back)), a = Math.atan2(w[1] - b.y, w[0] - b.x) + (Math.random() - 0.5) * 0.5, v = 3 + Math.random() * 3; act(C, S, { k: 'shot', p: i, x: Math.cos(a) * v, y: Math.sin(a) * v }); if (Math.random() < 0.4) stage.emote(i, EMOTES[Math.floor(Math.random() * 8)][0]); }
    if (b.m === SUNK && S.t - b.at > 200) tee(b, i);
  });
  free = null; const q = postcard(C, stage.giantAt(), stage.slim(), Math.sin(clock / 5200) * 0.16); stage.look(0, q.x, q.y, q.h, q.dist, q.yaw, q.tilt, !show.n);
  S.over = 0; stage.draw(S, dt); if (++show.n === 2) swipe?.done(); pace(dt);
}

// ---- drama
// Time slows when a putt is about to drop, or only just miss. Never over WiFi, where everyone shares one clock.
let slowed = 0, asked = 0;
function crawl(dt) {
  const S = hole.S, C = hole.C; if (wifi || split || S.opts.mode !== 'turns' || S.over) { slowed = 0; return 1; }
  const b = S.balls[S.turn], d = Math.hypot(b.x - C.cup[0], b.y - C.cup[1]);
  if (slowed > 0) { slowed -= dt; if (b.m !== MOVE || d > 2.4) slowed = Math.min(slowed, 0.15); return 0.3; }
  if (b.m !== MOVE || !b.own || d > 1.7 || asked === S.since) return 1;
  asked = S.since; const T = copy(S), q = T.balls[S.turn], v = Math.hypot(b.vx, b.vy); let near = d; for (let i = 0; i < HZ * 1.4 && q.m === MOVE; i++) { step(C, T); near = Math.min(near, Math.hypot(q.x - C.cup[0], q.y - C.cup[1])); }
  if (v > 1 && (q.m === SUNK || near < 0.6)) { slowed = 1.7; hear('slow'); } return 1;
}
// Between a hole ending and the score card: add up the awards, and show the best putt again if it was a good one.
let film = null, show2 = null, coached = false, before = null;      // before: what everyone had done before this hole, for a phone that comes back
function wrap() {
  const C = hole.C, tale = hole.story(); lay(1); let best = null; news.clear(); $('where').textContent = where = '';
  before = game.tally; game.tally = game.tally.map((t, i) => { const b = hole.S.balls[i], q = { ...t }; for (const k of FEATS) q[k] = k === 'long' ? Math.max(t.long, b.long) : t[k] + b[k]; return q; });
  if (tale) for (const q of tale.shots) if (q.sunk && q.sunk.by < 0) { const b = q.S.balls[q.p]; q.from = Math.round(along(C, b.x, b.y, b.h).left); if (q.from >= 6 && (!best || q.from > best.from)) best = q; }
  if (!best) return after();
  const T = copy(best.S); let i = hole.log.findIndex(a => a.t >= T.t); if (i < 0) i = hole.log.length;
  film = { T, i, best, t: 0, step: 0, yaw: along2(C, along(C, T.balls[best.p].x, T.balls[best.p].y, T.balls[best.p].h).s, 0), first: true };
  while (T.t < best.sunk.t - HZ * 5) roll(film); hear('rewind'); aims.clear(); disarm(); fan(null); document.body.classList.add('cine'); $('say').textContent = said = 'Replay: ' + nameOf(best.p) + ' from ' + best.from + ' steps away';
}
function roll(f, ev) { while (f.i < hole.log.length && hole.log[f.i].t <= f.T.t) act(hole.C, f.T, hole.log[f.i++], ev); step(hole.C, f.T, ev); }
function cinema(dt) {
  const f = film, C = hole.C, T = f.T, b = T.balls[f.best.p], ev = [], left = f.best.sunk.t - T.t, d = Math.hypot(b.x - C.cup[0], b.y - C.cup[1]); f.t += dt; if (paused && !wifi) return;
  if (wifi) hole.update();
  if (!T.over) { f.step += dt * HZ * (left > 0 && d < 2.2 && left < HZ * 1.2 ? 0.35 : 1); let n = Math.min(16, Math.floor(f.step)); f.step -= n; while (n-- && !T.over) roll(f, ev); } else T.t += Math.floor(dt * HZ);
  for (const e of ev) { hear({ shot: 'putt', land: 'land', wall: 'wall', bumper: 'bumper', bump: 'bump', sunk: 'sunk', boost: 'boost', in: 'rail', out: 'out' }[e.k] || '', e.v); if (e.k === 'sunk') { stage.burst('confetti', e.x, e.y, C.floorAt(e.x, e.y), 70); stage.finish(e.p, e.ace); } }
  if (T.t > f.best.sunk.t + HZ * 2.1) f.done = true;
  if (b.m !== RAIL && left > 0) { const want = along2(C, along(C, b.x, b.y, b.h).s, 0); f.yaw = want; }
  stage.look(0, b.x + Math.sin(f.yaw) * 1.4, b.y + Math.cos(f.yaw) * 1.4, Math.max(C.low, b.h) + 0.2, Math.max(7, stage.reach(4, 6, 0.5)), f.yaw + 0.35, 0.5, f.first); f.first = false;
  stage.draw(T, dt); if (f.done) after();
}
const prizeOf = i => (game.prizes || []).reduce((t, q) => t + (q.p === i ? q.pts : 0), 0);
// In a knockout: whoever is still in, best on this hole first, then the ones who fell, last to fall first.
const standing = () => { if (racing()) return [...raceOrder().filter(i => !isOut(i)), ...[...game.fallen].reverse()]; const S = hole.S, pts = i => over ? over[i] : S.balls[i].pts; return [...game.players.map((p, i) => i).filter(i => !isOut(i)).sort((a, b) => pts(b) - pts(a) || S.balls[a].n - S.balls[b].n || game.totals[b] - game.totals[a] || a - b), ...[...game.fallen].reverse()]; };
// The awards at the end: up to three for something done well and one for bad luck, nobody more than two. Each goes to whoever did
// it most, if that is one player. In most games they are worth points, more in a longer game. Every phone works out the same ones.
const many = (one, more) => n => n === 1 ? one : n + ' ' + more, GOOD = [['ace', 'Sharpshooter', many('A hole in one', 'holes in one')], ['stole', 'Pickpocket', many('Knocked a rival in', 'rivals knocked in')], ['gotcha', 'Prankster', many('One victim', 'victims')], ['bumps', 'Bully', many('One bump', 'bumps')], ['long', 'Long shot', n => 'In from ' + n + ' steps'], ['ducks', 'Duck finder', many('A golden duck', 'golden ducks')], ['gifts', 'Present hunter', many('One present', 'presents')]],
  BAD = [['lost', 'Easy target', many('Knocked in once', 'times knocked in')], ['wet', 'Free faller', many('Fell off once', 'falls')], ['walls', 'Pinball', many('Hit a kerb once', 'kerbs hit')]];
function prizes() {
  const worth = !swings(game.cfg) ? 0 : game.holes.length <= 3 ? 100 : game.holes.length <= 6 ? 150 : 250, out = [], has = game.players.map(() => 0);
  const give = (list, most) => { let n = 0; for (const [k, title, say] of list) { if (n >= most) return; const top = Math.max(...game.tally.map(t => t[k] || 0)), who = game.tally.map((t, i) => i).filter(i => (game.tally[i][k] || 0) === top); if (!top || who.length > 1 || has[who[0]] > 1) continue; has[who[0]]++; n++; out.push({ p: who[0], title, say: say(top), pts: worth, bad: list === BAD }); } };
  give(GOOD, 3); give(worth ? BAD : [...BAD, ['hit', 'Messiest face', many('Hit once', 'throws in the face')]], 1); return out;
}
// The scores as bars. The awards come in one after another and make them grow, so the winner is only sure at the very end.
let sums = null;
function addUp(list) {
  const each = game.totals.map((t, i) => t + hole.S.balls[i].pts); sums = { list, each, t: 0, n: 0 }; const box = $('bars'); box.hidden = false; $('barsPrize').innerHTML = ''; $('barsList').innerHTML = '';
  game.players.forEach((q, i) => { const e = el('div', 'bar', `<img alt="" src="${pic(i)}"><div><span>${nameOf(i)}</span><i></i></div><b></b>`); e.style.setProperty('--p', tint(i)); $('barsList').append(e); }); grow(); hear('tick'); document.body.classList.add('cine', 'adding');
}
function grow() { const max = Math.max(1, ...sums.each.map((v, i) => v + sums.list.filter(q => q.p === i).reduce((t, q) => t + q.pts, 0))); sums.each.forEach((v, i) => { const e = $('barsList').children[i]; e.style.setProperty('--w', Math.max(0, v) / max); e.lastChild.textContent = v; }); }
function adding(dt) {
  const s = sums; if (wifi) hole.update(); if (!paused || wifi) s.t += dt; const c = hole.C.cup; stage.look(0, ...c, hole.C.floorAt(...c), 12, (gaze[0] ?? 0) + s.t * 0.05, 0.6); stage.draw(hole.S, dt);
  const k = Math.floor((s.t - 0.9) / 1.7); while (s.n <= Math.min(k, s.list.length - 1)) { const q = s.list[s.n++]; s.each[q.p] += q.pts; $('barsPrize').innerHTML = `<div style="--p:${tint(q.p)}"><img alt="" src="${pic(q.p, q.bad ? 'cry' : 'cheer')}"><div><b>${q.title}</b><small>${nameOf(q.p)}: ${q.say}</small></div><em>+${q.pts}</em></div>`; hear('star', s.n); grow(); const e = $('barsList').children[q.p]; e.classList.remove('up'); void e.offsetWidth; e.classList.add('up'); }
  if (s.t > 0.9 + s.list.length * 1.7 + 0.7) { sums = null; $('bars').hidden = true; document.body.classList.remove('adding'); after(); }
}
// After the last hole the players line up on a stage before the scores come up.
function after() {
  const all = film; film = null; document.body.classList.remove('cine'); $('say').textContent = said = '';
  if (game.idx < game.holes.length - 1 || game.cfg.day !== undefined || game.players.length < 2) { if (all) { const c = hole.C.cup; stage.look(0, ...c, hole.C.floorAt(...c), 10, gaze[0] ?? 0, TILT(0), true); } return card(); }
  if (!game.prizes) { game.prizes = prizes(); if (game.prizes.some(q => q.pts)) return addUp(game.prizes); }
  if (!game.told) { game.told = true; return suspense(); }
  const each = game.totals.map((t, i) => t + hole.S.balls[i].pts + prizeOf(i)), total = i => sideSum(each, i), putts = i => sideSum(game.strokes.map((t, k) => t + hole.S.balls[k].n), i), order = game.cfg.ko ? standing() : game.players.map((p, i) => i).sort((a, b) => total(b) - total(a) || (racing() ? raceOrder().indexOf(a) - raceOrder().indexOf(b) : putts(a) - putts(b)) || (duo() ? side(a) - side(b) || each[b] - each[a] : 0)), deck = stage.podium(order), T = copy(hole.S);
  for (const q of deck.at) Object.assign(T.balls[q.p], { x: q.x, y: q.y, h: q.h, m: REST, vx: 0, vy: 0 }); T.zones = []; show2 = { T, deck, order, t: 0, next: 0, card: false }; document.body.classList.add('cine'); hear('win'); stage.burst('confetti', deck.x, deck.y, deck.h + 1, 90);
}
// Everything goes quiet for a moment before the winner is shown.
let veil = null;
function suspense() { veil = { t: 0 }; land(); $('veil').innerHTML = `<b>${duo() ? 'The winners are' : 'The winner is'}<i>.</i><i>.</i><i>.</i></b>`; $('veil').hidden = false; document.body.classList.add('cine'); hear('drum'); }
function waiting(dt) {
  if (wifi) hole.update(); if (!paused || wifi) veil.t += dt; const c = hole.C.cup; stage.look(0, ...c, hole.C.floorAt(...c), 10, gaze[0] ?? 0, TILT(0)); stage.draw(hole.S, dt);
  if (veil.t > 1.9) { veil = null; $('veil').hidden = true; after(); }
}
function stand(dt) {
  const s = show2, f = s.deck; s.t += dt; s.T.t++; s.next -= dt; if (wifi) hole.update();
  if (s.next <= 0) { s.next = 2.2; s.order.forEach((p, i) => stage.emote(p, i === 0 ? 'cheer' : i === s.order.length - 1 ? 'cry' : 'laugh')); if (s.t < 12) stage.burst('confetti', f.x + Math.random() * 3 - 1.5, f.y, f.h + 1.6, 40); }
  stage.look(0, f.x, f.y, f.h + (s.card && stage.slim() ? -2.6 : 0.5), Math.max(8, stage.reach(6.6, 6, 0.36)), Math.sin(s.t * 0.4) * 0.35, 0.36, s.t <= dt); stage.draw(s.T, dt);
  if (!s.card && (s.t > 4.5 || paused)) { s.card = true; document.body.classList.remove('cine'); card(); }
}

// ---- stars, hats and the hole of the day
const STARS = () => save.stars.reduce((t, n) => t + (n || 0), 0), starRow = n => `<span class="stars" aria-label="${n} of 3 stars">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}">★</i>`).join('')}</span>`;
const today = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
function ofDay(d) { const n = (d * 13 + 4) % COUNT, w = n % 3; return { n, twist: holeOf(n) === 2 || (w === 1 && HOLES[holeOf(n)].jets.length) || (w === 2 && HOLES[holeOf(n)].cracks.length) ? '' : ['', 'moon', 'ice'][w] }; }       // the arcade's jump and the geysers are too wild on the moon, and nobody can stop on an icy tile
// Par or better is three stars, two over is two, and just getting it in is one.
function award() {
  const S = hole.S, n = hole.info.n, before = STARS(); let got = 0; for (const p of people()) { const b = S.balls[p]; if (b.m === SUNK) got = Math.max(got, racing() && game.players.length > 1 ? (raceOrder()[0] === p ? 3 : 1) : b.n <= hole.C.par ? 3 : b.n <= hole.C.par + 2 ? 2 : 1); }
  if (n >= FIRST) return { got, won: -1 };                 // surprise holes have no stars to keep, there is no end of them
  if (game.cfg.day === undefined) { save.stars[n] = Math.max(save.stars[n] || 0, got); }
  else if (got) { const d = game.cfg.day, b = S.balls[0].n, old = save.daily; save.daily = old?.day === d ? { ...old, best: Math.min(old.best, b) } : { day: d, best: b, run: old?.day === d - 1 ? old.run + 1 : 1 }; }
  keep(); const after = STARS(), won = HATS.findIndex(h => h.need > before && h.need <= after); return { got, won };
}
function wardrobe() {
  const have = STARS(), ducks = DUCKS(); $('starCount').textContent = have; $('duckCount').textContent = ducks + ' of ' + COUNT; $('hats').innerHTML = $('trails').innerHTML = '';
  const add = (box, list, key, count, mark, pic) => list.forEach((h, i) => { const b = el('button', '', `<img alt="" src="${pic(i)}"><b>${h.name}</b><span>${count >= h.need ? (save[key] === i ? 'Wearing it' : 'Yours') : mark + h.need}</span>`); b.type = 'button'; b.disabled = count < h.need; b.setAttribute('aria-pressed', save[key] === i); b.onclick = () => { save[key] = i; save.team[0].h = save.hat; keep(); hear('box'); wardrobe(); }; $(box).append(b); });
  add('hats', HATS, 'hat', have, '★ ', i => i ? hatIcon(i).toDataURL() : picture(save.me, 'calm')); add('trails', TRAILS, 'trail', ducks, 'Ducks: ', i => trailIcon(i).toDataURL());
  $('board').innerHTML = ''; const duck = duckIcon().toDataURL(); COURSES.forEach((c, k) => { $('board').append(el('h3', '', c.name)); const g = el('div', 'holes'); for (const dark of [0, 1]) for (const h of holesIn(k)) { const n = number(h, dark); g.append(el('div', dark ? 'dark' : '', `<b>${HOLES[h].no}${save.ducks[n] ? `<img alt="duck found" src="${duck}">` : ''}</b>${starRow(save.stars[n] || 0)}`)); } $('board').append(g); });
}
function homeBits() { $('goBack').hidden = !net.oldSeat(); const d = today(), q = save.daily; $('goStars').textContent = '★ ' + STARS() + ' Rewards'; $('daySmall').textContent = q?.day === d ? 'Best today: ' + q.best + (q.best === 1 ? ' putt' : ' putts') + (q.run > 1 ? ', ' + q.run + ' days running' : '') : q?.day === d - 1 ? 'New today. ' + q.run + (q.run > 1 ? ' days running' : ' day done') : 'A new one every day'; }

// ---- the score card
function card() {
  const S = hole.S, daily = game.cfg.day !== undefined; tallied = { totals: game.totals, strokes: game.strokes, out: game.out, fallen: game.fallen }; const won = award(); over = S.balls.map(b => b.pts); lay(1); game.totals = game.totals.map((t, i) => t + S.balls[i].pts + prizeOf(i)); game.strokes = game.strokes.map((t, i) => t + S.balls[i].n);
  land(); drawChips(); aims.clear(); disarm(); fan(null);
  const sum = i => sideSum(game.totals, i), used = i => race ? 0 : sideSum(game.strokes, i), race = racing(), ranks = race ? raceOrder() : [], end = game.idx === game.holes.length - 1, ko = game.cfg.ko, order = ko ? standing() : game.totals.map((t, i) => i).sort((a, b) => sum(b) - sum(a) || (duo() ? used(a) - used(b) || side(a) - side(b) || game.totals[b] - game.totals[a] : 0) || (race ? ranks.indexOf(a) - ranks.indexOf(b) : game.strokes[a] - game.strokes[b])), top = order[0], tie = duo() ? sum(order[0]) === sum(order[2]) && used(order[0]) === used(order[2]) : !ko && !race && order.length > 1 && game.totals[order[1]] === game.totals[top] && game.strokes[order[1]] === game.strokes[top];
  const gone = game.out, loser = ko && order.length > 1 ? order[order.length - 1 - game.fallen.length] : -1; if (loser >= 0) { game.out |= 1 << loser; game.fallen = [...game.fallen, loser]; if (!end) hear('lip'); }
  $('cSub').textContent = end ? (ko ? 'Knockout' : placeOf(game.cfg)) : hole.C.name + ', par ' + hole.C.par;
  $('cTitle').textContent = end ? (order.length === 1 ? game.totals[0] + ' points' : tie ? 'It’s a tie!' : duo() ? sideName(top) + ' win!' : mine(top) && people().length === 1 ? 'You win!' : nameOf(top) + ' wins!') : loser >= 0 ? nameOf(loser) + ' is out!' : race && ranks.length > 1 && S.balls[ranks[0]].m === SUNK ? (mine(ranks[0]) && people().length === 1 ? 'You were first!' : nameOf(ranks[0]) + ' was first!') : 'Hole ' + (game.idx + 1) + ' done';
  $('table').innerHTML = ''; order.forEach((p, i) => { const b = S.balls[p]; $('table').append(el('div', 'row' + (i === 0 && end ? ' first' : ''), `<b>${i + 1}</b><img alt="" src="${pic(p, end ? (i === 0 ? 'cheer' : i === order.length - 1 ? 'cry' : 'calm') : p === loser ? 'cry' : over[p] >= (race ? 70 : 350) ? 'love' : b.m === SUNK ? 'calm' : 'sleepy')}"><div>${nameOf(p)}<small>${p === loser && !end ? 'Knocked out' : gone & (1 << p) ? 'Out' : race && (!end || b.m === SUNK) ? (b.m === SUNK ? took(b) : 'Not in') : race ? 'Not in' : end ? game.strokes[p] + ' putts in all' : b.m === SUNK ? (b.n === 1 ? 'Hole in one' : b.n + ' putts') : 'Not in'}</small></div><em>${gone & (1 << p) ? '' : over[p] < 0 ? over[p] : '+' + over[p]}</em><b>${ko ? '' : game.totals[p]}</b>`)); });
  $('next').textContent = daily ? 'Try again' : end ? 'Play again' : 'Next hole';
  if (daily) { const b = S.balls[0]; $('cSub').textContent = hole.C.name + ', par ' + hole.C.par; $('cTitle').textContent = b.m === SUNK ? (b.n === 1 ? 'Hole in one!' : 'In with ' + b.n) : 'Not this time'; $('table').innerHTML = ''; if (save.daily?.day === game.cfg.day) $('table').append(el('p', 'note', 'Best today: ' + save.daily.best + '. Days in a row: ' + save.daily.run + '. A new hole comes tomorrow.')); }
  $('cStars').innerHTML = won.got ? starRow(won.got) : ''; if (won.got) for (let i = 0; i < won.got; i++) setTimeout(() => document.body.dataset.at === 'card' && hear('star', i), 350 + i * 180);
  $('cNew').hidden = won.won < 0; if (won.won >= 0) $('cNew').innerHTML = `<img alt="" src="${hatIcon(won.won).toDataURL()}"><span>New hat: ${HATS[won.won].name}. Put it on under Hats on the first screen.</span>`;
  $('awards').innerHTML = ''; if (end && game.players.length > 1) for (const q of game.prizes || prizes()) $('awards').append(el('div', '', `<img alt="" src="${pic(q.p, q.bad ? 'cry' : 'cheeky')}"><div><b>${q.title}${q.pts ? ' +' + q.pts : ''}</b>${q.say}</div>`));
  if (duo()) $('table').querySelectorAll('.row').forEach((r, i) => { const p = order[i]; r.classList.add(SIDES[side(p)]); r.firstChild.textContent = ''; r.classList.toggle('first', end && i < 2 && !tie); if (i % 2 === 0) r.before(el('div', 'sideRow ' + SIDES[side(p)], `<b>${sideName(p)}</b><b>${sum(p)}</b>`)); });
  $('cShare').hidden = !(end && game.cfg.course === WILD); $('onward').hidden = !end || daily || !boss(); if (end && !daily) { const from = game.cfg.course; offer(from < COURSES.length ? (from + 1) % COURSES.length : today() % COURSES.length); }
  $('next').hidden = !boss(); $('cWait').hidden = boss(); if (end) net.keepSeat(null); $('cLet').hidden = end || !(game.gid && (tv || net.hosting() || !net.connected()) && game.players.some(q => q.away)); if (letting) letting = 'card'; else at('card'); if (tv) padOut();
}
$('next').onclick = () => { unlock(); hear('tap'); if (game.idx < game.holes.length - 1) return nextHole(); if (wifi || tv) { net.send({ T: 'back' }); lobby(); } else if (game.cfg.day !== undefined) playDay(); else { const { players, cfg } = game; startGame(players, { ...cfg, deal: Math.floor(Math.random() * 1e6) }); } };
// After a game: the next place along, or a throw of the dice for any other one. The same players go straight on.
let next = 0;
function offer(c) { next = c; $('nextArt').style.backgroundImage = artOf(c); $('nextArt').classList.toggle('dark', !!game.cfg.flip); $('nextName').textContent = nameOfPlace(c); $('nextAbout').textContent = COURSES[c].blurb; }
$('goNext').onclick = () => { unlock(); hear('tap'); if (!game || !boss()) return; const { players, cfg } = game; if (!wifi && !tv) { save.course = next; keep(); } startGame(players, { ...cfg, course: next, seed: undefined, len: cfg.len ? Math.min(9, cfg.len) : undefined, deal: Math.floor(Math.random() * 1e6) }); };
$('dice').onclick = () => { unlock(); hear('dice'); const d = $('dice'), was = game; d.classList.remove('roll'); void d.offsetWidth; d.classList.add('roll'); const pool = COURSES.map((c, i) => i).filter(i => i !== next && i !== game.cfg.course); for (const ms of [90, 190, 310, 460]) setTimeout(() => { if (game === was && over) offer(pool[Math.floor(Math.random() * pool.length)]); }, ms); };
$('cShare').onclick = () => { hear('tap'); const got = people().map(p => game.strokes[p]), par = game.holes.reduce((t, n) => t + build(n).par, 0); share(game.cfg.seed, got.length && !game.cfg.ko ? `I got round ${title(tidy(game.cfg.seed))} in ${Math.min(...got)} putts, par ${par}. Can you beat it?` : ''); };
function playDay() { const d = today(); show = null; wifi = false; startGame([{ c: save.team[0].c, h: save.hat, t: save.trail, name: clean(save.team[0].name) || CHARS[save.team[0].c].name, kind: 'person', seat: 0 }], { course: ALL, mode: 'turns', pranks: false, skill: 1, day: d }); }

// ---- menus
function home() { news.clear(); setTune(COURSES.length); setMood({}); moodKey = ''; tv = false; letting = ''; document.body.classList.remove('tv'); if (hole) show = null; hole = game = null; split = false; wifi = false; $('float').innerHTML = ''; bubbles.clear(); popups.length = 0; film = show2 = hold = sums = veil = null; land(); $('veil').hidden = true; $('bars').hidden = true; document.body.classList.remove('adding'); document.body.classList.remove('cine'); homeBits(); menu(); at('home'); }
function leave() { pad = false; net.leave(); home(); }
const cfg = () => ({ ...(save.course === WILD && { seed: tidy(save.seed) || tidy(save.seed = newSeed()) }), course: save.course, mode: save.mode, pranks: save.pranks, skill: save.skill, len: save.course === ALL ? save.len : Math.min(9, save.len), tight: save.tight, swing: save.swing, flip: save.flip, ko: save.ko, teams: save.teams, deal: Math.floor(Math.random() * 1e6) });
const freeChar = (want, used) => { let c = want % 8; while (used.includes(c)) c = (c + 1) % 8; return c; };
let team = null, theirs = null;                    // the WiFi lobby: every player, and on guests the host's rules
// what: on one device this page shows either the players or the rules. Over WiFi it shows both.
function setup(far, what = 'rules') {
  wifi = far; at('setup'); $('setup').className = 'screen sheet ' + (far ? 'both' : what === 'who' ? 'onlyWho' : 'onlyRules'); $('setupTitle').textContent = far ? (tv ? 'Big screen' : 'WiFi game') : what === 'who' ? 'Who’s playing?' : 'Course and rules'; people2(); rules(); $('setup').scrollTop = 0;
  $('adds').hidden = !far || !net.hosting() || full(); $('tee').hidden = far && !net.hosting(); $('waitHost').hidden = !far || net.hosting(); $('rules').hidden = far && !net.hosting();
}
const far2 = () => wifi && !net.hosting();
// The next way of pairing four people up: the last three move round.
$('mix').onclick = () => { hear('tap'); const list = wifi ? team : save.team; list.splice(1, 0, list.pop()); keep(); if (wifi) shareLobby(); else people2(); };
function people2() {
  const box = $('people'); box.innerHTML = ''; let nth = 0; const on = far2() ? theirs : save.teams;
  const row = (c, mid, end, tapped, h = 0) => { const r = el('div', 'who', `<button class="pic" type="button" aria-label="Change character"><img alt="" src="${picture(c, 'calm', h)}"></button><div></div>`); r.children[1].append(mid); if (end) r.append(end); r.children[0].onclick = tapped || null; if (on) r.classList.add(SIDES[nth++ % 2]); box.append(r); };
  $('seats').hidden = !wifi; $('mix').hidden = !on || far2() || (wifi ? team.length : save.team.filter(p => p.on).length) !== 4;
  if (wifi) {
    team.forEach((p, i) => { const own = p.seat === net.seat() && !p.bot, mid = el('div', '', `<b>${p.name}</b> <small>${[own && 'you', p.bot ? 'computer' : p.seat === net.hostSeat() && !tv && 'host'].filter(Boolean).join(', ')}</small>`); let end = null; if (p.bot && net.hosting()) { end = el('button', 'kind', 'Remove'); end.type = 'button'; end.onclick = () => { team.splice(i, 1); shareLobby(); }; } row(p.c, mid, end, own ? () => { save.me = freeChar(p.c + 1, team.filter(q => q !== p).map(q => q.c)); keep(); hear('tap'); if (net.hosting()) { p.c = save.me; p.name = CHARS[p.c].name; shareLobby(); } else net.toHost({ T: 'hi', c: save.me, h: save.hat, t: save.trail }); } : null, p.h || 0); });
    $('seats').textContent = team.length + ' of 4'; { const h = team.find(p => p.seat === net.hostSeat() && !p.bot); $('waitWho').textContent = 'Waiting for ' + (h?.name || 'the host') + ' to start'; }
    $('tee').disabled = tv ? !team.some(p => !p.bot) : team.length < 2; return;
  }
  save.team.forEach((p, i) => {
    if (!p.on) { const r = el('div', 'who none', '<button type="button">Add a player</button>'); r.firstChild.onclick = () => { p.on = 'person'; p.c = freeChar(p.c, save.team.filter(q => q !== p && q.on).map(q => q.c)); hear('tap'); keep(); people2(); }; box.append(r); return; }
    const inp = el('input'); inp.maxLength = 10; inp.placeholder = CHARS[p.c].name; inp.value = p.name; inp.setAttribute('aria-label', 'Name'); inp.oninput = () => { p.name = clean(inp.value); keep(); };
    const end = el('button', 'kind', p.on === 'bot' ? 'Computer' : 'Person'); end.type = 'button'; end.setAttribute('aria-label', 'Person, computer or nobody'); end.onclick = () => { p.on = p.on === 'person' ? 'bot' : save.team.filter(q => q.on).length > 1 ? '' : 'person'; hear('tap'); keep(); people2(); };
    if (i === 0) p.h = save.hat; const have = STARS(), hb = el('button', 'hatBtn', `<img alt="" src="${hatIcon(p.h || 0).toDataURL()}">`); hb.type = 'button'; hb.setAttribute('aria-label', 'Change hat'); hb.onclick = () => { const own = HATS.map((h, k) => k).filter(k => HATS[k].need <= have); if (own.length < 2) return toast('Win ' + HATS[1].need + ' stars for your first hat'); p.h = own[(own.indexOf(p.h || 0) + 1) % own.length]; if (i === 0) save.hat = p.h; hear('tap'); keep(); people2(); }; const ends = el('div', 'ends'); ends.append(hb, end);
    row(p.c, inp, ends, () => { p.c = freeChar(p.c + 1, save.team.filter(q => q !== p && q.on).map(q => q.c)); hear('tap'); keep(); people2(); }, p.h || 0);
  });
  $('tee').disabled = !save.team.some(p => p.on === 'person');
}
function rules() {
  const pick = (box, list, key) => { $(box).innerHTML = ''; list.forEach(([v, a, b]) => { const e = el('button', '', `<b>${a}</b><span>${b}</span>`); e.type = 'button'; e.setAttribute('aria-pressed', save[key] === v); e.onclick = () => { save[key] = v; if (v === WILD && !tidy(save.seed)) save.seed = title(newSeed()); keep(); hear('tap'); if (key === 'course' && !hole) show = null; rules(); if (wifi) shareLobby(); }; $(box).append(e); }); };
  pick('courses', PLACES.map(c => [c, `<i class="art" style="background-image:${artOf(c)}"></i>${nameOfPlace(c)}`, bits(c)]), 'course'); wild();
  pick('modes', [['turns', 'Turns', 'One at a time'], ['scramble', 'Scramble', 'All at once, few putts score'], ['race', 'Race', 'All at once, first in wins']], 'mode');
  $('switches').innerHTML = ''; flip($('switches'), 'Pranks', save.pranks, () => { save.pranks = !save.pranks; rules(); if (wifi) shareLobby(); });
  const names = ['Easy', 'Normal', 'Sharp'], b = el('button', 'flip', `Computer players<b>${names[save.skill]}</b>`); b.type = 'button'; { const n = el('button', 'flip', `Length<b>${save.ko ? 'Until one is left' : (save.course === ALL ? save.len : Math.min(9, save.len)) + ' holes'}</b>`); n.type = 'button'; n.disabled = save.ko; n.onclick = () => { const all = save.course === ALL ? [3, 6, 9, HOLES.length] : [3, 6, 9]; save.len = all[(all.indexOf(save.len) + 1) % all.length]; keep(); hear('tap'); rules(); }; $('switches').prepend(n); } { const b = el('button', 'flip', `Putts on each hole<b>${save.tight ? 'Par plus 3' : MAX_STROKES}</b>`); b.type = 'button'; b.onclick = () => { save.tight = !save.tight; keep(); hear('tap'); rules(); if (wifi) shareLobby(); }; $('switches').append(b); } flip($('switches'), 'Bonus points: steals and awards', save.swing, () => { save.swing = !save.swing; rules(); if (wifi) shareLobby(); }); flip($('switches'), 'Knockout: last on each hole is out', save.ko, () => { save.ko = !save.ko; if (save.ko) save.teams = false; rules(); people2(); }); flip($('switches'), 'Teams of two', save.teams, () => { save.teams = !save.teams; if (save.teams) save.ko = false; rules(); if (wifi) shareLobby(); else people2(); }); flip($('switches'), 'After dark: night, and holes flipped', save.flip, () => { save.flip = !save.flip; if (!hole) show = null; rules(); }); b.onclick = () => { save.skill = (save.skill + 1) % 3; keep(); hear('tap'); rules(); }; $('switches').append(b);
}
// The surprise course: its code, a small map of each hole, and the last few codes played.
const linkTo = seed => location.origin + location.pathname + '#c=' + encodeURIComponent(tidy(seed).replace(/ /g, '-'));
async function share(seed, text) {
  const name = title(tidy(seed)), url = linkTo(seed), say = text || `Play my Mini Golf Mischief course: ${name}`;
  try { if (navigator.share) return await navigator.share({ title: 'Mini Golf Mischief', text: say, url }); await navigator.clipboard.writeText(say + ' ' + url); toast('Link copied'); } catch (e) { if (e?.name !== 'AbortError') toast('The code is ' + name); }
}
function setSeed(s, typed) { save.seed = s; keep(); if (!hole) show = null; if (typed) maps(); else wild(); if (wifi && !typed) shareLobby(); }
function wild() {
  $('wild').hidden = save.course !== WILD; if (save.course !== WILD) return; if (document.activeElement !== $('code')) $('code').value = title(save.seed); maps();
  $('codes').innerHTML = ''; for (const c of save.codes) if (c !== tidy(save.seed)) { const b = el('button'); b.type = 'button'; b.textContent = title(c); b.onclick = () => { hear('tap'); setSeed(title(c)); }; $('codes').append(b); } $('lately').hidden = !$('codes').children.length;
}
function maps() {
  $('maps').innerHTML = ''; const seed = tidy(save.seed); if (!seed) return; const many = save.ko ? 3 : Math.min(9, save.len);
  for (let i = 0; i < many; i++) { const C = build(numberFor(seed, i)), d = el('div', C.dark ? 'dark' : '', `<small>${COURSES[C.course].name.replace('The ', '')}</small>`), { v, at } = plan(C, 78, 74); flagAt(v.getContext('2d'), at(...C.cup)); d.prepend(v); d.title = C.name; $('maps').append(d); }
}
let typing = 0;
$('code').oninput = () => { clearTimeout(typing); typing = setTimeout(() => setSeed($('code').value, true), 250); };
$('code').onchange = () => { clearTimeout(typing); const s = tidy($('code').value); $('code').blur(); setSeed(s ? title(s) : title(newSeed())); };
$('code').onkeydown = e => { if (e.key === 'Enter') $('code').blur(); };
$('shuffle').onclick = () => { hear('box'); $('code').blur(); setSeed(title(newSeed())); };
$('shareCode').onclick = () => { hear('tap'); clearTimeout(typing); if (tidy($('code').value)) setSeed(title(tidy($('code').value))); share(save.seed); };
// A shared link ends in #c= and the code. It opens the list of players with that course picked.
function opened() {
  const m = /^#c=(.+)/.exec(location.hash); if (!m) return false; let s = ''; try { s = tidy(decodeURIComponent(m[1])); } catch { /* a broken link */ } history.replaceState(history.state, '', location.pathname + location.search); if (!s || hole || wifi) return false;
  save.course = WILD; save.seed = title(s); save.ko = false; keep(); show = null; setup(false); $('wild').scrollIntoView({ block: 'center' }); toast('Course: ' + title(s)); return true;
}
addEventListener('hashchange', opened);
function flip(box, text, on, f) { const b = el('button', 'flip', `${text}<b>${on ? 'On' : 'Off'}</b>`); b.type = 'button'; b.setAttribute('aria-pressed', on); b.onclick = () => { f(); keep(); hear('tap'); }; box.append(b); }
function settings() {
  const box = $('sets'); box.innerHTML = ''; for (const [k, t] of [['sfx', 'Sound'], ['music', 'Music'], ['buzz', 'Vibration']]) flip(box, t, save[k], () => { save[k] = !save[k]; if (k !== 'buzz') setOn(k, save[k]); settings(); });
  const looks = { auto: 'Auto', best: 'Best', smooth: 'Smooth' }, b = el('button', 'flip', `Graphics<b>${looks[save.look]}</b>`); b.type = 'button'; b.onclick = () => { const k = Object.keys(looks); save.look = k[(k.indexOf(save.look) + 1) % 3]; if (save.look === 'auto') save.level = -1; keep(); applyLook(); settings(); }; box.append(b);
}
// ---- the opening screen: swipe between the places, with the players along the bottom
const PLACES = [...COURSES.map((c, i) => i), ALL, WILD], nameOfPlace = c => c === ALL ? 'Every place' : c === WILD ? 'Surprise course' : COURSES[c].name;
const artOf = c => c === WILD ? 'none' : `url(places/${c === ALL ? 'all' : COURSES[c].id}.webp)`, HARD = ['Gentle', 'Tricky', 'Tough'];
// How hard a place is, from what the test robots need there, and the stars won in it.
function bits(c) {
  if (c === ALL) return `${save.len === HOLES.length ? 'All ' + HOLES.length : 'A mix of ' + save.len} holes`; if (c === WILD) return save.course === WILD ? title(tidy(save.seed)) : 'New holes from a code';
  const list = holesIn(c).map(h => number(h, save.flip)), k = COURSES[c].hard; return `<span class="hard h${k}"><i></i><i></i><i></i>${HARD[k - 1]}</span><span class="won">★ ${list.reduce((t, n) => t + (save.stars[n] || 0), 0)}/${list.length * 3}</span>`;
}
function choose(c) { save.course = c; if (c === WILD && !tidy(save.seed)) save.seed = title(newSeed()); keep(); show = null; menu(); }
const beside = way => PLACES[(PLACES.indexOf(save.course) + way + PLACES.length) % PLACES.length];
swipe = swiper($('scene'), $('slide'), {
  art(way, box) { const c = beside(way); box.style.backgroundImage = artOf(c); box.classList.toggle('dark', !!save.flip); box.classList.toggle('what', c === WILD); box.dataset.name = nameOfPlace(c); },
  go(way) { hear('tap'); choose(beside(way)); },
});
$('prevPlace').onclick = () => swipe.slide(-1); $('nextPlace').onclick = () => swipe.slide(1);
addEventListener('keydown', e => { if (document.body.dataset.at === 'home' && $('join').hidden && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) swipe.slide(e.key === 'ArrowLeft' ? -1 : 1); });
function menu() {
  const c = save.course; $('placeName').textContent = nameOfPlace(c); $('placeAbout').textContent = c === ALL ? 'One hole from here, one from there' : c === WILD ? 'New holes from a code you can share' : COURSES[c].blurb; $('placeBits').innerHTML = c === WILD ? `<span>${title(tidy(save.seed))}</span>` : typeof c === 'number' ? bits(c).replace(/^A.*/, '<span>$&</span>') : '';
  $('dots').innerHTML = ''; for (const q of PLACES) { const b = el('button'); b.type = 'button'; b.setAttribute('aria-label', nameOfPlace(q)); b.setAttribute('aria-pressed', q === c); b.onclick = () => { if (q === save.course || swipe.busy) return; hear('tap'); choose(q); }; $('dots').append(b); }
  $('rulesSmall').textContent = ({ turns: 'Turns', scramble: 'Scramble', race: 'Race' })[save.mode] + ', ' + (save.ko ? 'knockout' : cfg().len + ' holes');
  $('squad').innerHTML = ''; let nth = 0; const on = save.team.filter(p => p.on), sides = save.teams && on.length === 4;
  save.team.forEach((p, i) => {
    const b = el('button', p.on ? 'in' : '', p.on ? `<img alt="" src="${picture(p.c, 'calm', i ? p.h || 0 : save.hat)}"><b>${clean(p.name) || CHARS[p.c].name}</b><small>${p.on === 'bot' ? 'Computer' : 'Player'}</small>` : '<i>+</i><b>Add</b>'); b.type = 'button'; if (p.on) b.style.setProperty('--p', sides ? ['#e2483a', '#2f8fe8'][nth % 2] : SEATS[nth]), nth++;
    b.setAttribute('aria-label', p.on ? 'Change ' + (clean(p.name) || CHARS[p.c].name) : 'Add a player'); b.onclick = () => { unlock(); hear('tap'); if (p.on) return setup(false, 'who'); joining = i; $('join').hidden = false; }; $('squad').append(b);
  });
  $('goHere').disabled = !on.some(p => p.on === 'person');
}
let joining = 0; setTimeout(() => { for (const c of PLACES) if (c !== WILD) new Image().src = artOf(c).slice(4, -1); }, 1500);
const joined = kind => { const p = save.team[joining]; $('join').hidden = true; hear('tap'); if (!kind) return; p.on = kind; p.c = freeChar(p.c, save.team.filter(q => q !== p && q.on).map(q => q.c)); keep(); menu(); };
$('joinHere').onclick = () => joined('person'); $('joinBot').onclick = () => joined('bot'); $('joinNo').onclick = () => joined(''); $('join').onclick = e => { if (e.target === $('join')) joined(''); };
$('joinPhone').onclick = () => { joined(''); pairUp(); $('hostGame').onclick(); };

$('goRules').onclick = () => { unlock(); hear('tap'); setup(false); };
$('goWifi').onclick = () => { unlock(); hear('tap'); pairUp(); };
$('goHow').onclick = () => { unlock(); hear('tap'); at('how'); }; $('howBack').onclick = () => at('home');
$('goDay').onclick = () => { unlock(); hear('tap'); playDay(); };
$('goStars').onclick = () => { unlock(); hear('tap'); wardrobe(); at('stars'); }; $('starsBack').onclick = home;
$('goHere').onclick = () => { wifi = tv = false; $('tee').onclick(); };
$('goSet').onclick = () => { unlock(); hear('tap'); settings(); comeBack(); $('pauseTitle').textContent = 'Settings'; $('stop').hidden = true; $('resume').textContent = 'Done'; at('paused'); };
$('setupBack').onclick = () => { if (wifi) leave(); else home(); };
$('pause').onclick = () => { if (document.body.dataset.at !== 'play') return; paused = true; aims.clear(); settings(); comeBack(); $('pauseTitle').textContent = wifi ? 'Menu' : 'Paused'; $('stop').hidden = false; $('resume').textContent = 'Carry on'; at('paused'); };
$('resume').onclick = () => { paused = false; if (document.body.dataset.at === 'paused' && pad && !hole) return at('remote'); if (hole) at(over ? 'card' : 'play'); else at('home'); };
$('stop').onclick = $('quit').onclick = $('rLeave').onclick = leave;
// The phone's back button. The snippet in index.html calls this. Between holes, and on a phone used as a controller, leaving takes two presses.
let backAt = 0;
window.pfBack = {
  deep: () => !['home', 'load'].includes(document.body.dataset.at) || !$('join').hidden,
  go() {
    const b = { how: 'howBack', stars: 'starsBack', setup: 'setupBack', pair: 'pairBack', play: 'pause', paused: 'resume' }[document.body.dataset.at];
    if (document.body.dataset.at === 'home') return joined('');
    if (b) return $(b).click();
    if (Date.now() - backAt < 3000) return leave();
    backAt = Date.now(); toast('Go back again to leave the game');
  },
};
$('map').onclick = () => { if (split || !hole || hole.S.t < 1) return; far = !far; free = null; hear('tap'); };
$('tee').onclick = () => {
  unlock(); hear('tap'); show = null; if (typing) { clearTimeout(typing); save.seed = title(tidy($('code').value)) || save.seed; }
  if (save.teams && (wifi ? team : save.team.filter(p => p.on)).length !== 4) return toast('Teams of two need four players. Computers count too');
  if ((wifi ? team : save.team.filter(p => p.on)).length < 3 && save.ko) return toast('A knockout needs three players or more');
  if (wifi && tv) { net.done(); wifi = false; padKeys.clear(); return startGame(team.map(p => ({ c: p.c, h: p.h || 0, t: p.t || 0, name: p.name, seat: p.seat, kind: p.bot ? 'bot' : 'person' })), cfg()); }
  if (wifi) { net.done(); return startGame(team.map(p => ({ c: p.c, h: p.h || 0, t: p.t || 0, name: p.name, seat: p.seat, kind: p.bot ? 'bot' : p.seat === net.seat() ? 'person' : 'far' })), cfg()); }
  startGame(save.team.filter(p => p.on).map((p, i) => ({ c: p.c, h: p.h || 0, t: p.on === 'bot' ? Math.floor(Math.random() * 8) : i ? 0 : save.trail, name: clean(p.name) || CHARS[p.c].name, kind: p.on, seat: 0 })), cfg());
};
for (const k in PRANK_TEXT) $('pranks').append(el('div', '', `<span><img alt="" src="${prankPic(k)}"></span><div><b>${PRANK_TEXT[k][0]}</b>${PRANK_TEXT[k][1]}</div>`));

// ---- WiFi
function shareLobby() { people2(); $('adds').hidden = full(); net.send({ T: 'lobby', team, tv, duo: save.teams }); }
const full = () => team.length > 3 || (!tv && net.size() > 3), pack = () => ({ cfg: game.cfg, idx: game.idx, gid: game.gid, totals: game.totals, strokes: game.strokes, out: game.out, fallen: game.fallen, players: game.players.map((p, i) => ({ c: p.c, h: p.h || 0, t: p.t || 0, name: p.name, seat: p.seat, bot: p.kind === 'bot', away: p.away })) });
function lobby() { over = null; hole = game = null; show = null; $('float').innerHTML = ''; bubbles.clear(); if (net.hosting()) { const seats = team.filter(p => p.bot || p.gone !== true); team = seats; net.send({ T: 'lobby', team, tv, duo: save.teams }); } setup(true); }
function bySeat(seat) { return game ? game.players.findIndex(p => p.seat === seat && p.kind !== 'bot') : -1; }
const link = {
  joined(seat) { if (game) return doneLetting(); if (!team) team = tv ? [] : [{ c: save.me, h: save.hat, t: save.trail, name: CHARS[save.me].name, seat: 0 }]; if (!team.some(p => p.seat === seat)) { const bot = team.length > 3 ? team.findIndex(p => p.bot) : -1; if (bot >= 0) team.splice(bot, 1); const c = freeChar(save.me + 1, team.map(p => p.c)); team.push({ c, h: 0, name: CHARS[c].name, seat }); } hear('box'); setup(true); shareLobby(); },
  ready() { team = []; setup(true); const old = net.oldSeat(); net.toHost({ T: 'hi', c: save.me, h: save.hat, t: save.trail, ...(old && { gid: old.gid, p: old.p }) }); },
  message(from, m) {
    if (net.hosting()) {
      if (m.T === 'hi' && game) letBack(from, m);
      else if (m.T === 'hi') { const p = team?.find(q => q.seat === from); if (p && Number.isInteger(m.c)) { p.c = freeChar(Math.abs(m.c), team.filter(q => q !== p).map(q => q.c)); p.name = CHARS[p.c].name; p.h = HATS[m.h] ? m.h : 0; p.t = TRAILS[m.t] ? m.t : 0; shareLobby(); } }
      else if (tv) fromPad(from, m);
      else if (m.T === 'act') { if (hole && m.a && game.players[m.a.p]?.seat === from) hole.hear(m); }        // you can only play your own ball
      else if (m.T === 'ask') { if (hole && m.n === hole.info.n) net.to(from, hole.full()); }
      else if (m.T === 'hurl' && game?.players[m.p]?.seat === from) showHurl(m.p, m.q, m.k);
      else if (m.T === 'emo' && game?.players[m.p]?.seat === from) showEmote(m.p, m.e);
      return;
    }
    if (m.T === 'lobby') { team = m.team; theirs = !!m.duo; pad = !!m.tv; if (!game && document.body.dataset.at !== 'remote') setup(true); }
    else if (m.T === 'pad') { if (document.body.dataset.at !== 'remote') { hole = game = null; remote.open(net.toHost, buzz); at('remote'); net.keepSeat({ gid: m.gid, p: m.p }); setMood({ off: true }); moodKey = ''; } remote.show(m); }
    else if (m.T === 'feel') { if (document.body.dataset.at === 'remote') remote.feel(m.k); }
    else if (m.T === 'hole') { const fresh = !game || game.players.length !== m.players.length || m.idx === 0; if (!game) game = newGame([], m.cfg); Object.assign(game, { cfg: m.cfg, idx: m.idx, totals: m.totals, strokes: m.strokes, out: m.out, fallen: m.fallen, gid: m.gid, players: m.players.map(p => ({ ...p, name: clean(p.name), kind: p.bot ? 'bot' : p.seat === net.seat() ? 'person' : 'far' })) }); if (m.tally) game.tally = m.tally; else if (fresh || !game.tally.length) game.tally = newGame(game.players, m.cfg).tally; game.holes = newGame(game.players, m.cfg).holes; if (fresh) stage.cast(hues(game.players)); wifi = true; openHole(m.info); seated(); if (m.back) toast('You’re back in'); }
    else if (m.T === 'seat') { if (game?.players[m.p]) retake(m.p, m.seat, m.away); }
    else if (m.T === 'nospace') { leave(); toast('That game has no free place'); }
    else if (m.T === 'emo') { if (game && !mine(m.p)) showEmote(m.p, m.e); }
    else if (m.T === 'hurl') { if (game && !mine(m.p)) showHurl(m.p, m.q, m.k); }
    else if (m.T === 'gone') { if (game?.players[m.p]) leftUs(m.p); }
    else if (m.T === 'back') { hole = game = null; lobby(); }
    else hole?.hear(m);
  },
  lost(seat) {
    const p = bySeat(seat), t = team?.findIndex(q => q.seat === seat && !q.bot) ?? -1; if (t >= 0) team.splice(t, 1);
    if (p >= 0) { leftUs(p); net.send({ T: 'gone', p }); } else if (!game && document.body.dataset.at === 'setup') { toast('A phone left'); shareLobby(); }
  },
  host(isMe, old) {
    if (pad) { pad = false; return pairUp('The big screen left. Pair again to carry on.'); }
    const p = bySeat(old); if (p >= 0) leftUs(p);
    team = (team || []).filter(q => q.seat !== old); if (!game) return setup(true);
    if (isMe && over) { $('next').hidden = false; $('cWait').hidden = true; }
  },
  closed() { const was = document.body.dataset.at; team = null; if (game && people().length) { game.players.forEach(p => { if (p.kind === 'far') { p.kind = 'bot'; p.away = 1; } }); alone(); toast('The connection dropped. The computer plays on. Open the menu to get back together'); if (over) { $('next').hidden = false; $('cWait').hidden = true; } } else if (was !== 'home') pairUp('The connection dropped. Pair again to carry on.'); }
};
// ---- coming back. A phone that dropped out scans one code, shown by a phone that is still playing, and gets its player back.
const alone = () => { clock = hole ? hole.info.t0 + hole.S.t * 1000 / HZ : clock; wifi = false; if (hole) hole.net = null; };
const seated = () => { const p = game.players.findIndex(q => q.kind === 'person' && (tv || q.seat === net.seat())); if (!tv && p >= 0) net.keepSeat({ gid: game.gid, p }); };
function leftUs(p) { const q = game.players[p]; q.kind = 'bot'; q.away = 1; brains.delete(p); aims.delete('pad' + q.seat); padKeys.delete(p); toast(nameOf(p) + ' left. The computer plays on' + (net.hosting() ? '. The menu can let them back in' : '')); drawChips(true); }
function retake(p, seat, away) { const q = game.players[p]; Object.assign(q, { seat, away: 0, kind: seat === net.seat() || tv ? 'person' : 'far' }); brains.delete(p); padKeys.delete(p); toast(nameOf(p) + (away ? ' is back' : ' is now a person')); hear('box'); }
// On the host: give the phone in this seat its own player, or one whose phone left, or else a computer player.
function letBack(from, m) {
  const list = game.players, own = m.gid && m.gid === game.gid && list[m.p] && (tv || list[m.p].kind !== 'person') ? m.p : -1, free = f => list.findIndex((q, i) => q.kind === 'bot' && !isOut(i) && f(q)), p = own >= 0 ? own : [free(q => q.away), free(() => true)].find(i => i >= 0) ?? -1;
  if (p < 0) { net.to(from, { T: 'nospace' }); return; }
  const away = own >= 0 || !!list[p].away, old = list[p].seat; retake(p, from, away); net.send({ T: 'seat', p, seat: from, away });
  if (team) { team = team.filter(q => q.bot ? q.name !== list[p].name : q.seat !== from && q.seat !== old); team.push({ c: list[p].c, h: list[p].h || 0, t: list[p].t || 0, name: list[p].name, seat: from }); }
  net.to(from, { T: 'lobby', team, tv, duo: save.teams }); if (tv) return;
  net.setClock(from);
  // Once the scores are up, this hole's points are already in the totals, so send how it was just before that.
  const was = over && tallied;
  net.to(from, { T: 'hole', info: hole.info, ...pack(), ...(was || {}), tally: before || game.tally, back: 1 }); net.to(from, hole.full());
}
let letting = '', tallied = null;                  // letting: the screen to go back to after showing a code
function letIn() {
  hear('tap'); letting = over ? 'card' : 'play'; paused = false; const fresh = !net.connected() && !tv, at0 = now();
  at('pair'); if (fresh) { const p = game.players.findIndex((q, i) => q.kind === 'person'); net.letIn(link, hole.info.t0 + hole.S.t * 1000 / HZ); wifi = true; team = game.players.map(q => ({ c: q.c, h: q.h || 0, t: q.t || 0, name: q.name, seat: q.seat, ...(q.kind === 'bot' && { bot: 1, seat: -1 }) })); game.players.forEach((q, i) => { q.seat = i === p ? 0 : -1; }); team[p].seat = 0; hole.net = wire(); seated(); if (over) { $('next').hidden = false; $('cWait').hidden = true; } } else net.letIn(link, at0);
}
function doneLetting() { const to = letting; letting = ''; net.done(); if (to) at(to); }
// The menu's buttons for it, only in a game between phones.
function comeBack() {
  const open = !!game?.gid && game.players.some((q, i) => q.kind === 'bot' && !isOut(i)), ours = tv || net.hosting() || !net.connected();
  $('letIn').hidden = !(open && ours); $('reJoin').hidden = !(game?.gid && !tv && !net.connected()); $('letNote').hidden = !(open && !ours);
  if (open && !ours) { const h = game.players.find(q => q.seat === net.hostSeat()); $('letNote').textContent = 'To let somebody in, open this menu on ' + (h ? h.name + '’s' : 'the first') + ' phone.'; }
}
$('letIn').onclick = $('cLet').onclick = letIn;
$('reJoin').onclick = $('goBack').onclick = () => { unlock(); hear('tap'); const old = net.oldSeat(); pairUp('On a phone that is still playing, open the menu and tap “Let a player in”.'); if (old) net.rejoin(); };
let pad = false;                                   // this phone is a controller for a big screen
function pairUp(note) { tv = false; document.body.classList.remove('tv'); hole = game = null; show = null; team = null; wifi = true; net.open(link, note); if (!$('hostFaces').children.length) for (const c of [4, 0, 2]) $('hostFaces').append(Object.assign(new Image(), { src: picture(c, 'calm'), alt: '' })); at('pair'); }
$('hostTv').onclick = () => { hear('tap'); tv = true; document.body.classList.add('tv'); net.host(); };
$('hostGame').onclick = () => { tv = false; document.body.classList.remove('tv'); net.host(); };
$('pairBack').onclick = () => { if (net.back()) return; if (letting) { if (net.hosting() && net.size() < 2 && !tv) { net.leave(); alone(); } doneLetting(); return; } if (net.hosting() && team?.length > (tv ? 0 : 1)) { net.done(); setup(true); } else leave(); };
$('addBot').onclick = () => { hear('tap'); if (full()) return; const c = freeChar(1, team.map(q => q.c)); team.push({ c, name: CHARS[c].name, bot: true, seat: -1 }); shareLobby(); };
$('addPhone').onclick = () => { hear('tap'); at('pair'); net.more(); };

// ---- the big screen. The game runs here as on one device, and each player's phone sends what their finger does.
const padKeys = new Map();
const feel = (p, k) => { const q = game.players[p]; if (q?.kind === 'person') net.to(q.seat, { T: 'feel', k }); };
let padAt = 0;
function padOut() {                                  // tell each phone what it should show now, if that has changed
  const t = performance.now(); if (t - padAt < 90 && !over) return; padAt = t; const S = hole.S, end = over && game.idx === game.holes.length - 1;
  game.players.forEach((q, p) => {
    if (q.kind !== 'person') return; const b = S.balls[p], turns = S.opts.mode === 'turns', can = !over && !film && !show2 && !sums && !veil && !paused && !isOut(p) && S.t > 0 && canShoot(S, p) && !hold;
    const say = over ? (end ? 'All done' : 'Hole ' + (game.idx + 1) + ' done') : S.t < 1 ? 'Look at the big screen. Tap to skip' : film ? 'Replay' : veil ? 'And the winner is...' : sums ? 'Adding up the awards' : isOut(p) ? 'You’re out. Throw things!' : can ? 'Drag back to putt' : b.m === SUNK ? 'You’re in' : S.over || !active(b) ? 'Watch the big screen' : turns && S.turn !== p ? nameOf(S.turn) + (S.phase === 'aim' ? ' is aiming' : ' is putting') : 'Rolling';
    const m = { T: 'pad', gid: game.gid, p, name: q.name, c: q.c, h: q.h || 0, tint: tint(p), pts: totalOf(p), n: b.n, can, say, hand: over || !game.cfg.pranks || !active(b) ? [] : b.hand, foes: over ? [] : targets(p).map(i => ({ i, c: game.players[i].c, h: game.players[i].h || 0, name: nameOf(i) })), next: over ? $('next').textContent : '' }, key = JSON.stringify(m);
    if (padKeys.get(p) !== key) { padKeys.set(p, key); net.to(q.seat, m); }
  });
}
function fromPad(seat, m) {
  const p = bySeat(seat), key = 'pad' + seat; if (p < 0 || !hole) return;
  if (m.T === 'emo') return emote(p, m.e);
  if (m.T === 'hurl') { if (!over && targets(p).includes(m.q)) hurl(p, m.q, m.k); return; }
  if (m.T === 'next') { if (over) $('next').onclick(); return; }
  if (m.T === 'skip') { if (film) film.done = true; else if (veil) veil.t = 9; else if (sums) sums.t += 1.7; else if (hold) hold = null; else if (hole.S.t < 1) clock = Math.max(clock, hole.info.t0 - 250); return; }
  if (over || film || show2 || sums || veil || paused) return;
  if (m.T === 'use') { if (!hole.S.balls[p].hand.includes(m.k)) return; if (ON_SELF[m.k] || ON_ALL[m.k]) use(p, m.k, 0, 0); else if (targets(p).includes(m.q)) trap(p, m.k, m.q); return; }
  const k = Math.min(1, Math.hypot(+m.x, +m.y)); if (!(k > 0.02) || !canShoot(hole.S, p) || hold) { aims.delete(key); return; }
  const v = Math.max(0, split ? pads.findIndex(q => q.p === p) : 0), d = SAFE - 6 + Math.max(0.06, k) * FULL(v), a = { p, v, x0: 0, y0: 0, x: -m.x / k * d, y: -m.y / k * d, k: 0 };
  if (m.T === 'pull') aims.set(key, a); else if (m.T === 'let') { aims.delete(key); const q = pull(a); if (q) { shots[p] = q.k; hole.do({ k: 'shot', p, x: q.x, y: q.y }); free = null; } }
}

// ---- start
addEventListener('resize', () => { stage.size(); if (hole) lay(pads.length, true); }); addEventListener('contextmenu', e => e.preventDefault());
addEventListener('pointerdown', unlock, { capture: true });
addEventListener('visibilitychange', () => { if (document.hidden) { aims.clear(); if (!wifi && hole && document.body.dataset.at === 'play') $('pause').click(); } else count = slow = spare = 0; });
setOn('sfx', save.sfx); setOn('music', save.music);
await Promise.race([document.fonts.load('40px Lilita'), new Promise(r => setTimeout(r, 1500))]).catch(() => {});
stage.on.drop = p => { if (hole) hear('plop'); }; stage.open(cv); applyLook(); home();
if (net.invited) { pairUp(); net.accept(); } else opened();
if (params.has('debug')) window.__r = { choose, front: FRONT, stage, frame, save, news, get hole() { return hole; }, get game() { return game; }, event, emote, startGame, cfg, openHole, get tv() { return tv; } };
if (params.get('debug') !== 'still') requestAnimationFrame(tick);
