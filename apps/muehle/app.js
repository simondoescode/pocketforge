// Screens, turns and taps. rules.js knows the game, board.js draws it, ai.js plays against you.
import * as R from './rules.js';
import { createBoard } from './board.js';
import * as sound from './sound.js';
import * as net from './net.js';

const $ = id => document.getElementById(id);
const NAMES = ['White', 'Black'];
const RANKS = { lehrling: 'Lehrling', geselle: 'Geselle', altgeselle: 'Altgeselle', meister: 'Meister' };
const query = new URLSearchParams(location.search);
const STORE = 'muehle' + (query.get('slot') || '');                    // ?slot=b lets two tabs keep separate games
let saved = {};
try { saved = JSON.parse(localStorage.getItem(STORE)) || {}; } catch { /* start fresh */ }
const settings = { rival: 'geselle', you: 0, turnBoard: false, above: false, muted: false, music: true, chances: true, snow: null, ...saved.settings };
const record = saved.record && typeof saved.record === 'object' ? saved.record : {};      // level -> [won, drawn, lost]
const keep = () => { try { localStorage.setItem(STORE, JSON.stringify({ settings, record, game: saved.game })); } catch { /* private browsing */ } };

let board;
try { board = createBoard($('board')); } catch (e) {
  console.error(e);
  $('menu').innerHTML = '<div class="card"><p>Mühle needs 3D graphics (WebGL), and this browser has it turned off.</p><p><a href="../../">All apps</a></p></div>';
  throw e;
}

// ---- computer player ------------------------------------------------------------------------
let worker = null, askId = 0, answer = null;
function think(history, level, only) {
  const id = ++askId;
  return new Promise(done => {
    answer = done;
    if (!worker) {
      worker = new Worker('./ai.js', { type: 'module' });
      worker.onmessage = e => { if (e.data.id === askId) answer(e.data.move); };
      worker.onerror = async () => {                                 // no module workers: think on this thread instead
        worker = { postMessage: async d => { const ai = await import('./ai.js'); if (d.id === askId) answer(ai.choose(d.history, d.level, 0, d.only)); } };
        if (askId === id) worker.postMessage({ id, history, level, only });
      };
    }
    worker.postMessage({ id, history, level, only });
  });
}

// ---- game -----------------------------------------------------------------------------------
// game: { rival, you, history }. rival is a level, 'two' for sharing this phone or 'far' for another phone.
// A 'far' game also has an id and rev, a count of its changes, to tell which phone has the newer copy.
// The rest is where the current turn has got to.
let game = null, sel = -1, closing = null, busy = false, over = null, run = 0;
const state = () => game.history[game.history.length - 1];
const human = () => game && !over && !busy && !asking && (game.rival === 'two' || state().turn === game.you);
const who = side => game.rival === 'two' ? NAMES[side] : side === game.you ? 'You' : game.rival === 'far' ? 'Friend' : RANKS[game.rival];
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

function start(g) {
  run++; askId++; inbox = []; asking = false; again = { me: false, them: false };
  game = g; sel = -1; closing = null; busy = false; over = R.result(g.history);
  document.body.dataset.screen = 'game'; hold();
  layout();
  board.sync(state());
  board.above(settings.above);
  board.face(game.rival === 'two' ? (settings.turnBoard ? state().turn : 0) : game.you);
  board.arrive(); evening(true); mute();
  save(); next();
}
// The light moves from morning to evening as a game goes on.
function evening(now) {
  // each stone taken is a mill closed, and each one adds to the wind
  const s = game && state();
  board.breeze(s ? 18 - s.hand[0] - s.hand[1] - R.count(s.b[0]) - R.count(s.b[1]) : 0);
  const hour = game ? Math.min(1, Math.max(0, game.history.length - 8) / 46) : 0.12;
  board.hour(hour, now); sound.hour(hour);
}
function save() { saved.game = over ? null : { ...game }; keep(); }

function next() {
  forget(); sel = -1; closing = null;
  evening(); show();
  if (over) return finish();
  if (game.rival === 'far') friend();
  else if (game.rival !== 'two' && state().turn !== game.you) computer();
}

async function computer() {
  const me = run;
  busy = true; show();
  const [m] = await Promise.all([think(game.history, game.rival), board.wait(0.55)]);
  if (me === run) carryOut(m);
}
// Show a move made by the computer or by the other phone.
async function carryOut(m) {
  const me = run, mid = R.play(state(), { ...m, take: -1 });
  busy = true;
  await board.sync(mid);
  if (me !== run) return;
  sound.play('put');
  if (m.take >= 0) {
    await closeMill(mid, m.to);
    await board.wait(0.35);
    if (me !== run) return;
  }
  commit(m);
}

// Which mills the stone that just landed on p completes.
const closedAt = (b, p) => R.MILLS.map((_, i) => i).filter(i => R.MILL_MASKS[i] & 1 << p && (b & R.MILL_MASKS[i]) === R.MILL_MASKS[i]);
function closeMill(mid, p) {
  sound.play('mill'); sound.buzz([20, 40, 20, 40, 40]);
  call('Mühle!');
  return board.celebrate(closedAt(mid.b[1 - mid.turn], p));
}

async function step(from, to) {                                       // a person puts a stone down
  const me = run, s = state(), mid = R.play(s, { from, to, take: -1 });
  forget(); busy = true; sel = -1; board.mark();
  await board.sync(mid);
  if (me !== run) return;
  sound.play('put'); sound.buzz(8);
  if (!R.inMill(mid.b[s.turn], to)) return commit({ from, to, take: -1 });
  await closeMill(mid, to);
  if (me !== run) return;
  closing = { from, to, take: R.takeable(s.b[1 - s.turn]) };
  busy = false; show();
}

async function commit(m) {
  const me = run, s = state(), side = s.turn, after = R.play(s, m);
  const hadDouble = R.hasDoubleMill(s, side);
  forget();
  busy = true; closing = null;
  if (game.rival === 'far') { if (side === game.you) net.send({ t: 'move', rev: game.rev, m }); game.rev++; }
  game.history.push(after);
  over = R.result(game.history);
  save(); board.mark();
  if (m.take >= 0) { sound.play('take'); sound.buzz(25); await board.sync(after); if (me !== run) return; }
  if (!over && !hadDouble && R.hasDoubleMill(after, side)) call('Zwickmühle!');
  busy = false;
  if (game.rival === 'two' && settings.turnBoard && !over) board.face(after.turn);
  next();
}

function undo() {
  if (!game) return;
  forget();
  if (closing) { closing = null; run++; busy = false; board.sync(state()); return show(); }
  const h = game.history;
  let n = h.length - 1;
  if (game.rival === 'two') n--;
  else do n--; while (n > 0 && h[n].turn !== game.you);
  if (n < 0 || h[n].turn !== game.you && game.rival !== 'two') return;
  if (game.rival === 'far') {                                        // the other player has to agree
    asking = true; show();
    return net.send({ t: 'undo?', rev: game.rev, n });
  }
  goBack(n);
}
function goBack(n) {
  run++; askId++; busy = false; over = null; inbox = [];
  game.history.length = n + 1;
  board.sync(state()); sound.play('pick');
  if (game.rival === 'two' && settings.turnBoard) board.face(state().turn);
  save(); next();
}
const canUndo = () => !!closing || !asking && !(over && game.rival === 'far') && game.history.length > (game.rival === 'two' || game.you === 0 ? 1 : 2);

// ---- hints ----------------------------------------------------------------------------------
let tip = null, tipping = false;                                      // the hint on show, and whether one is being worked out
const forget = () => { if (tipping) askId++; tip = null; tipping = false; };
async function hint() {
  if (!human() || tipping || game.rival === 'far') return;
  const me = run, s = state(), at = closing;
  tipping = true; show();
  const id = askId + 1, m = await think(game.history, 'hint', at && { from: at.from, to: at.to });
  if (me !== run || id !== askId || !tipping) return;
  tipping = false; sel = -1;
  tip = at ? { from: -1, to: m.take, take: true, why: 'Take this one' } : { from: m.from, to: m.to, why: reason(s, m) };
  sound.play('pick'); show();
}
// Why a move is a good one, in a few words.
function reason(s, m) {
  const me = s.turn, after = R.play(s, m), mask = 1 << m.to;
  if (m.take >= 0) return 'Closes a mill';
  if (R.result([after])?.winner === me) return 'Leaves them no way to move';
  if (R.chances(s, 1 - me).some(i => R.MILL_MASKS[i] & mask)) return 'Blocks their mill';
  if (R.hasDoubleMill(after, me)) return 'Makes a Zwickmühle';
  const now = R.chances(after, me);
  if (now.length > 1) return 'Threatens two mills at once';
  if (m.from >= 0 && R.inMill(s.b[me], m.from) && now.length) return 'Opens a mill, ready to close again';
  if (now.length > R.chances(s, me).length) return 'One stone short of a mill';
  return R.NEIGHBOURS[m.to].length > 3 ? 'A crossroads, with four ways out' : 'Keeps your stones free to move';
}
$('hintBtn').onclick = hint;

// ---- another phone --------------------------------------------------------------------------
let inbox = [], asking = false, again = { me: false, them: false }, resuming = false;
const farGame = () => saved.game?.rival === 'far' ? saved.game : null;

function pair(resume) {
  resuming = resume;
  document.body.dataset.screen = 'pair'; hold();
  net.open({ ready: hello, message: hear, lost }, resume ? 'Pair the two phones again and your game carries on.' : '');
  layout();
}
const hello = () => { net.send({ t: 'hello', resume: resuming, game: farGame() }); };

// Is this a real game, with every state one legal move after the last?
function sensible(g) {
  try {
    if (typeof g.id !== 'string' || !Number.isInteger(g.rev) || (g.you !== 0 && g.you !== 1) || !Array.isArray(g.history) || g.history.length > 2000) return false;
    if (R.key(g.history[0]) !== R.key(R.newState())) return false;
    return g.history.every((s, i) => !i || R.moves(g.history[i - 1]).some(m => R.key(R.play(g.history[i - 1], m)) === R.key(s)));
  } catch { return false; }
}
const adopt = g => start({ rival: 'far', you: g.you, id: g.id, rev: g.rev, history: g.history.map(s => ({ b: [...s.b], hand: [...s.hand], turn: s.turn })) });
const mirror = g => ({ ...g, you: 1 - g.you });                      // the same game seen from the other phone
const freshFar = you => ({ id: Math.random().toString(36).slice(2), rev: 0, you, history: [R.newState()] });

function hear(m) {
  const playing = game?.rival === 'far';
  if (m.t === 'hello' && net.hosting()) {                            // the host settles which game to play
    const mine = farGame(), theirs = m.game && sensible(m.game) ? m.game : null;
    let g = freshFar(0);
    if (mine && theirs && mine.id === theirs.id && (resuming || m.resume)) g = theirs.rev > mine.rev ? mirror(theirs) : mine;
    net.send({ t: 'start', game: mirror(g) });
    adopt(g);
  } else if (m.t === 'start' && !net.hosting() && sensible(m.game)) { answered(false); adopt(m.game); }
  else if (!playing) return;
  else if (m.t === 'move') { inbox.push(m); friend(); }
  else if (m.t === 'undo?') {
    if (asking || over || m.rev !== game.rev || !Number.isInteger(m.n) || !(m.n >= 0 && m.n < game.history.length - 1)) return net.send({ t: 'undo', ok: false });
    const me = run;
    ask('Undo their move?', 'Your friend wants to take back their last move.', 'Allow', 'No').then(ok => {
      ok = ok && me === run && m.rev === game?.rev;
      net.send({ t: 'undo', ok, rev: m.rev, n: m.n });
      if (ok) { game.rev++; goBack(m.n); }
    });
  } else if (m.t === 'undo' && asking) {
    asking = false;
    if (m.ok && m.rev === game.rev && m.n >= 0 && m.n < game.history.length) { game.rev++; goBack(m.n); } else { show(); $('hint').textContent = 'Your friend said no to that undo'; }
  } else if (m.t === 'again') { again.them = true; replay(); }
  else if (m.t === 'bye') { net.leave(); gone('Your friend left', 'The game is saved, so you can pair again and carry on.'); }
}
// Play the next move that has arrived, once this phone is ready for it.
function friend() {
  if (busy || over || state().turn === game.you || !inbox.length) return;
  const { rev, m } = inbox.shift();
  const legal = m && rev === game.rev && R.moves(state()).find(x => x.from === m.from && x.to === m.to && x.take === m.take);
  if (legal) carryOut(legal);
  else { net.send({ t: 'bye' }); net.leave(); gone('The two boards don’t match', 'Pair the phones again to put them back in step.'); }
}
function replay() {
  if (again.me && again.them) { if (net.hosting()) { const g = freshFar(1 - game.you); net.send({ t: 'start', game: mirror(g) }); adopt(g); } return; }
  $('again').disabled = again.me;
  $('again').textContent = again.me ? 'Waiting…' : 'Play again';
  if (again.them) $('endWhy').textContent = 'Your friend wants to play again.';
}
const lost = () => {
  if (document.body.dataset.screen === 'pair') { pair(resuming); $('pairSay').textContent = 'The connection dropped. Try again.'; } else gone('Connection lost', 'The game is saved. Pair the phones again to carry on.');
};
function gone(title, text) {
  asking = false; answered(false);
  if (over) { $('again').disabled = true; $('again').textContent = 'Play again'; $('endWhy').textContent = `${title}.`; return; }
  show();
  ask(title, text, 'Pair again', 'Menu').then(yes => yes ? pair(true) : menu());
}

// One question with two answers. Closing it any other way counts as no.
let answered = () => {};
function ask(title, text, yes, no) {
  answered(false);
  $('askTitle').textContent = title; $('askText').textContent = text; $('askYes').textContent = yes; $('askNo').textContent = no;
  if (!$('ask').open) $('ask').showModal();
  return new Promise(done => { answered = v => { answered = () => {}; if ($('ask').open) $('ask').close(); done(v); }; });
}
$('askYes').onclick = () => answered(true);
$('askNo').onclick = () => answered(false);
$('ask').addEventListener('cancel', e => { e.preventDefault(); answered(false); });
async function back() {
  if (game?.rival === 'far' && !over && net.connected()) {
    if (!await ask('Leave this game?', 'It’s saved, but you’ll need to pair the phones again to carry on.', 'Leave', 'Keep playing') || !game) return;
  }
  if (game?.rival === 'far') net.send({ t: 'bye' });
  menu();
}

// ---- taps and drags -------------------------------------------------------------------------
function movable() {
  const s = state(); let m = 0;
  if (s.hand[s.turn] > 0) return 0;
  for (let p = 0; p < 24; p++) if (s.b[s.turn] & 1 << p && R.targets(s, p)) m |= 1 << p;
  return m;
}
board.hooks.wants = () => {
  if (!human()) return 0;
  if (closing) return closing.take;
  const s = state();
  if (s.hand[s.turn] > 0) return R.targets(s, -1);
  return sel >= 0 ? R.targets(s, sel) : movable();
};
board.hooks.grabs = () => human() && !closing ? movable() : 0;
board.hooks.grab = p => { sel = p; sound.play('pick'); show(); };
board.hooks.drop = (from, to) => {
  if (human() && !closing && R.targets(state(), from) & 1 << to) { step(from, to); return true; }
  sel = -1; show(); return false;
};
board.hooks.tap = p => {
  if (!human()) return;
  const s = state(), bit = 1 << p;
  if (closing) {
    if (closing.take & bit) commit({ from: closing.from, to: closing.to, take: p });
    else if (s.b[1 - s.turn] & bit) { refuse(p, 'That stone is safe inside a mill'); }
    return;
  }
  if (s.hand[s.turn] > 0) { if (R.targets(s, -1) & bit) step(-1, p); return; }
  if (s.b[s.turn] & bit) {
    if (!(movable() & bit)) return refuse(p, 'That stone has nowhere to go');
    sel = sel === p ? -1 : p; sound.play('pick'); show();
  } else if (sel >= 0 && R.targets(s, sel) & bit) step(sel, p);
  else if (sel >= 0) { sel = -1; show(); }
};
const lastMove = () => { const h = game.history; return h.length > 1 ? R.between(h[h.length - 2], h[h.length - 1]) : null; };
let refusing = 0;
function refuse(p, why) {
  board.shake(p); sound.play('no');
  $('hint').textContent = why;
  clearTimeout(refusing); refusing = setTimeout(show, 1600);
}

// ---- what the screen says -------------------------------------------------------------------
function show() {
  clearTimeout(refusing);
  if (!game || document.body.dataset.screen !== 'game') return;
  const s = state(), t = s.turn, mine = game.rival === 'two' || t === game.you, ph = R.phase(s);
  for (const side of [0, 1]) {
    const el = $('p' + side), left = R.count(s.b[side]) + s.hand[side];
    el.classList.toggle('on', !over && t === side);
    el.querySelector('b').textContent = who(side);
    const n = el.querySelector('.n');
    if (n.textContent > left) { n.classList.remove('hit'); void n.offsetWidth; n.classList.add('hit'); }
    n.textContent = left;
    el.setAttribute('aria-label', `${who(side)}, ${NAMES[side].toLowerCase()}, ${plural(left, 'stone')} left`);
  }
  $('undo').disabled = !canUndo();
  $('hintBtn').hidden = game.rival === 'far' || !mine; $('hintBtn').disabled = tipping || busy;
  const says = (title, hint) => {
    if ($('turn').textContent !== title) { $('status').classList.remove('fresh'); void $('status').offsetWidth; $('status').classList.add('fresh'); }
    $('turn').textContent = title; $('hint').textContent = hint;
  };
  const name = game.rival === 'two' ? `${NAMES[t]}’s turn` : 'Your turn', far = game.rival === 'far';
  const foe = game.rival === 'two' ? `${NAMES[1 - t]}’s` : 'their';
  if (!over) {
    if (asking) says('Asking to undo', 'Waiting for your friend to agree');
    else if (closing) says('Mühle!', `Take one of ${foe} stones`);
    else if (!mine) says(far ? 'Your friend’s turn' : `${RANKS[game.rival]} is thinking`, ph === 'fly' ? 'Down to three stones, so they can jump' : `Playing ${NAMES[t].toLowerCase()}`);
    else if (ph === 'place') says(name, `Place a stone · ${s.hand[t]} to go`);
    else if (sel >= 0) says(name, ph === 'fly' ? 'Jump to any empty point' : 'Slide along a path');
    else says(name, ph === 'fly' ? 'Three stones left: jump anywhere' : 'Pick a stone to move');
    if (tipping) $('hint').textContent = 'Looking for a good move…'; else if (tip) $('hint').textContent = tip.why;
  }
  if (human()) board.mark({
    go: closing ? 0 : ph === 'place' ? R.targets(s, -1) : sel >= 0 ? R.targets(s, sel) : 0,
    take: closing ? closing.take : 0, last: closing ? null : lastMove(), sel, hint: tip,
    mine: settings.chances && !closing ? R.chances(s, t) : [], theirs: settings.chances && !closing ? R.chances(s, 1 - t) : [],
  });
  else board.mark({ last: lastMove() });
  $('play').hidden = !!over; $('end').hidden = !over;
  describe();
  layout();
}

function finish() {
  const { winner, why } = over, loser = 1 - winner, two = game.rival === 'two';
  const lost = two ? NAMES[loser] : loser === game.you ? 'You' : RANKS[game.rival];
  $('endTitle').textContent = winner < 0 ? 'A draw' : (game.rival === 'far' && winner !== game.you ? 'Your friend' : who(winner)) + (!two && winner === game.you ? ' win' : ' wins');
  $('endWhy').textContent = {
    stones: `${lost} ${lost === 'You' ? 'have' : 'has'} only two stones left.`,
    stuck: `${lost} ${lost === 'You' ? 'have' : 'has'} no way to move.`,
    repeat: 'The same position came up three times.',
    quiet: 'Fifty moves each without a stone taken.',
  }[why];
  $('undoEnd').hidden = game.rival === 'far'; $('again').disabled = false; $('again').textContent = 'Play again';
  const up = Object.keys(RANKS)[Object.keys(RANKS).indexOf(game.rival) + 1];
  $('promote').hidden = true;
  if (RANKS[game.rival]) {
    const r = tally(game.rival);
    if (!game.counted) { r[winner < 0 ? 1 : winner === game.you ? 0 : 2]++; game.counted = true; keep(); }      // undoing and finishing again doesn't count twice
    $('endWhy').textContent += ` ${scoreline(game.rival)}`;
    if (up && winner === game.you) { $('promote').hidden = false; $('undoEnd').hidden = true; $('promote').textContent = `Try ${RANKS[up]}`; $('promote').onclick = () => { settings.rival = up; keep(); fresh(up, 1 - game.you); }; }
  }
  if (game.rival === 'far') replay();
  if (winner >= 0) {
    board.win(winner);
    const good = two || winner === game.you;
    sound.play(good ? 'win' : 'lose'); if (good) sound.buzz([30, 60, 30, 60, 80]);
  }
}

const tally = level => record[level] = Array.isArray(record[level]) ? record[level] : [0, 0, 0];
function scoreline(level) {
  const [won, drawn, lost] = tally(level);
  return won + drawn + lost ? `Against ${RANKS[level]}: ${won} won, ${drawn ? `${drawn} drawn, ` : ''}${lost} lost.` : '';
}

let calling = 0;
function call(word) {
  const el = $('call');
  el.textContent = word; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  clearTimeout(calling); calling = setTimeout(() => el.classList.remove('on'), 1500);
}

// ---- menu -----------------------------------------------------------------------------------
const bits = list => list.reduce((a, p) => a | 1 << p, 0);
const SAMPLE = { b: [bits([0, 2, 9, 11, 20]), bits([1, 10, 13, 22, 5])], hand: [3, 3], turn: 0 };
function menu(first = false) {
  net.leave(); answered(false); forget();
  if (!first) release();
  run++; askId++; game = null; over = null; busy = false; closing = null;
  document.body.dataset.screen = 'menu';
  board.mark(); board.idle(true); evening(first); mute();
  const g = saved.game;
  $('resume').hidden = !g;
  if (g) $('resume').querySelector('small').textContent = g.rival === 'two' ? 'Two players' : g.rival === 'far' ? 'Two phones' : `Against ${RANKS[g.rival]}`;
  $('start').textContent = g ? 'New game' : 'Play';
  $('start').classList.toggle('main', !g);
  // the menu shows a game half played
  board.sync(g ? g.history[g.history.length - 1] : SAMPLE, first);
  options(); layout();
}
function options() {
  for (const r of document.querySelectorAll('[name=rival]')) r.checked = r.value === settings.rival;
  for (const r of document.querySelectorAll('[name=you]')) r.checked = +r.value === settings.you;
  $('turnBoard').checked = settings.turnBoard;
  const line = RANKS[settings.rival] ? scoreline(settings.rival) : '';
  $('record').textContent = line; $('record').hidden = !line;
  $('colour').hidden = settings.rival === 'two' || settings.rival === 'far'; $('far').hidden = settings.rival !== 'far'; $('table').hidden = settings.rival !== 'two';
}
$('form').addEventListener('change', e => {
  if (e.target.name === 'rival') settings.rival = e.target.value;
  if (e.target.name === 'you') settings.you = +e.target.value;
  if (e.target.id === 'turnBoard') settings.turnBoard = e.target.checked;
  options(); keep(); layout();
});
$('form').addEventListener('submit', e => { e.preventDefault(); if (settings.rival === 'far') pair(false); else fresh(settings.rival, settings.you); });
const fresh = (rival, you) => start({ rival, you, history: [R.newState()] });
$('resume').onclick = () => farGame() ? pair(true) : start(saved.game);
$('again').onclick = () => game.rival === 'far' ? (again.me = true, net.send({ t: 'again' }), replay()) : fresh(game.rival, game.rival === 'two' ? 0 : 1 - game.you);
$('toMenu').onclick = $('back').onclick = back;
$('pairBack').onclick = () => menu();
$('undo').onclick = $('undoEnd').onclick = undo;
$('left').onclick = () => board.turn(-1);
$('right').onclick = () => board.turn(1);
function view() {
  $('view').setAttribute('aria-pressed', settings.above);
  if (game) board.above(settings.above);
}
$('view').onclick = () => { settings.above = !settings.above; view(); keep(); };
$('fit').onclick = () => board.fit();
board.hooks.zoomed = on => { $('fit').hidden = !on; };
$('help').onclick = () => { $('rules').showModal(); $('rules').scrollTop = 0; };
$('helpMenu').onclick = () => { $('rules').showModal(); $('rulesText').scrollIntoView(); };
$('rulesClose').onclick = () => $('rules').close();
$('rules').onclick = e => { if (e.target === $('rules')) $('rules').close(); };

// Snow lies from December to February unless the switch says otherwise.
const snowing = () => settings.snow ?? [11, 0, 1].includes(new Date().getMonth());
$('snow').checked = snowing(); board.snow(snowing(), true);
$('snow').onchange = e => { settings.snow = e.target.checked; board.snow(settings.snow); keep(); };

$('chances').checked = settings.chances;
$('chances').onchange = e => { settings.chances = e.target.checked; keep(); show(); };
function mute() {
  // Two phones side by side would play out of step, so in a two-phone game only the one that started it plays music.
  sound.setMusic(settings.music && !(game?.rival === 'far' && !net.hosting()));
  sound.setMuted(settings.muted);
  $('music').textContent = settings.music ? 'Music: on' : 'Music: off'; $('musicTick').checked = settings.music;
  $('sound').setAttribute('aria-pressed', settings.muted);
  $('sound').setAttribute('aria-label', settings.muted ? 'Turn sound on' : 'Turn sound off');
}
$('sound').onclick = () => { settings.muted = !settings.muted; mute(); keep(); };
function setMusic(on) {
  settings.music = on;
  if (on) settings.muted = false;
  mute(); keep();
}
$('music').onclick = () => setMusic(!settings.music);
$('musicTick').onchange = e => setMusic(e.target.checked);
addEventListener('pointerdown', sound.unlock, true);
addEventListener('pointerup', sound.unlock, true);                       // some phones only allow sound once the finger lifts
addEventListener('keydown', e => {
  if (e.target.matches('input') || document.querySelector('dialog[open]') || !game) return;
  if (e.target.parentElement === $('points') && e.key.startsWith('Arrow')) { e.preventDefault(); return roam(e.key); }
  if (e.key === 'ArrowLeft') board.turn(-1);
  if (e.key === 'ArrowRight') board.turn(1);
  if (e.key === 'z') undo();
  if (e.key === 't') $('view').click();
  if (e.key === 'h') hint();
});

// ---- the phone's back button ----------------------------------------------------------------
// Leaving the menu adds a step to the browser's history, so going back returns to the menu and not out of the game.
let letting = false;
const held = () => !!history.state?.muehle;
function hold() { if (!held() && !letting) history.pushState({ muehle: true }, '', location.pathname + location.search); }
function release() { if (held() && !letting) { letting = true; history.back(); } }
addEventListener('popstate', () => {
  const away = document.body.dataset.screen !== 'menu';
  if (letting) { letting = false; if (away) hold(); return; }          // our own step back, perhaps overtaken by a new game
  const open = document.querySelector('dialog[open]');
  if (open) { hold(); if (open === $('ask')) answered(false); else open.close(); } else if (document.body.dataset.screen === 'game') { hold(); back(); } else if (away) menu();
});

// ---- playing without touch ------------------------------------------------------------------
// One button for each point, unseen but reachable by keyboard and screen reader. Points are named like chess squares, a1 to g7.
const spots = R.POINTS.map((pt, p) => {
  const b = document.createElement('button');
  b.type = 'button'; b.tabIndex = p ? -1 : 0;
  b.onclick = () => board.hooks.tap(p);
  b.onfocus = () => { spots.forEach(o => { o.tabIndex = o === b ? 0 : -1; }); board.cursor(b.matches(':focus-visible') ? p : -1); };
  b.onblur = () => board.cursor(-1);
  $('points').append(b);
  return b;
});
function describe() {
  if (!game) return;
  const s = state(), wants = board.hooks.wants();
  spots.forEach((b, p) => {
    const { ring, x, z } = R.POINTS[p], what = s.b[0] & 1 << p ? 'white stone' : s.b[1] & 1 << p ? 'black stone' : 'empty';
    const can = !(wants & 1 << p) ? '' : closing ? ', can be taken' : what === 'empty' ? ', you can go here' : ', can move';
    b.setAttribute('aria-label', `${'abcdefg'[3 + x * (3 - ring)]}${4 - z * (3 - ring)}, ${what}${p === sel ? ', picked up' : can}`);
  });
}
// Go to the nearest point in the direction of an arrow key, as the board looks now.
function roam(key) {
  const from = spots.indexOf(document.activeElement), [x, y] = board.screenOf(from), [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key];
  let best = -1, least = Infinity;
  for (let p = 0; p < 24; p++) {
    const [px, py] = board.screenOf(p), along = (px - x) * dx + (py - y) * dy, aside = Math.abs((px - x) * dy) + Math.abs((py - y) * dx);
    if (along < 4 || aside > along * 1.8) continue;
    const far = along + aside * 1.5;
    if (far < least) { least = far; best = p; }
  }
  if (best >= 0) spots[best].focus();
}

// Tell the board how much of the screen the signs cover, so it sits in the space that is left.
function layout() {
  if (document.body.dataset.screen === 'pair') return;
  const inGame = document.body.dataset.screen === 'game';
  const [head, foot] = (inGame ? [$('bar'), $('foot')] : [$('title'), $('panel')]).map(el => el.getBoundingClientRect());
  const beside = matchMedia(inGame ? '(orientation:landscape) and (max-height:520px)' : '(orientation:landscape) and (min-width:640px)').matches;
  const i = beside ? { top: 0, bottom: 0, left: inGame ? head.right : 0, right: innerWidth - foot.left }
    : { top: head.bottom, bottom: innerHeight - foot.top, left: 0, right: 0 };
  board.inset(i);
}
addEventListener('resize', layout);
addEventListener('animationend', layout);                             // the signs slide in, so measure again once they are still
document.fonts?.ready.then(layout);

// A save that has been damaged is dropped, so it can't stop the game from opening.
const whole = g => g && (RANKS[g.rival] || g.rival === 'two' || g.rival === 'far') && sensible({ id: '', rev: 0, ...g });
if (!whole(saved.game)) saved.game = null;
view(); menu(true);
if (net.invited) { pair(!!farGame()); net.accept(); }
if (query.has('debug')) window.__m = { board, R, get game() { return game; }, get over() { return over; }, start, fresh, get busy() { return busy; }, get closing() { return closing; } };
