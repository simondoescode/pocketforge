// Screens, turns and taps. rules.js knows the game, board.js draws it, ai.js plays against you.
import * as R from './rules.js';
import { createBoard } from './board.js';
import * as sound from './sound.js';

const $ = id => document.getElementById(id);
const NAMES = ['White', 'Black'];
const RANKS = { lehrling: 'Lehrling', geselle: 'Geselle', meister: 'Meister' };
const STORE = 'muehle';
let saved = {};
try { saved = JSON.parse(localStorage.getItem(STORE)) || {}; } catch { /* start fresh */ }
const settings = { rival: 'geselle', you: 0, turnBoard: false, muted: false, chances: true, ...saved.settings };
const keep = () => { try { localStorage.setItem(STORE, JSON.stringify({ settings, game: saved.game })); } catch { /* private browsing */ } };

let board;
try { board = createBoard($('board')); } catch (e) {
  console.error(e);
  $('menu').innerHTML = '<div class="card"><p>Mühle needs 3D graphics (WebGL), and this browser has it turned off.</p><p><a href="../../">All apps</a></p></div>';
  throw e;
}

// ---- computer player ------------------------------------------------------------------------
let worker = null, askId = 0, answer = null;
function think(history, level) {
  const id = ++askId;
  return new Promise(done => {
    answer = done;
    if (!worker) {
      worker = new Worker('./ai.js', { type: 'module' });
      worker.onmessage = e => { if (e.data.id === askId) answer(e.data.move); };
      worker.onerror = async () => {                                 // no module workers: think on this thread instead
        worker = { postMessage: async d => { const ai = await import('./ai.js'); if (d.id === askId) answer(ai.choose(d.history, d.level)); } };
        if (askId === id) worker.postMessage({ id, history, level });
      };
    }
    worker.postMessage({ id, history, level });
  });
}

// ---- game -----------------------------------------------------------------------------------
// game: { rival: level or 'two', you, history }. The rest is where the current turn has got to.
let game = null, sel = -1, closing = null, busy = false, over = null, run = 0;
const state = () => game.history[game.history.length - 1];
const human = () => game && !over && !busy && (game.rival === 'two' || state().turn === game.you);
const who = side => game.rival === 'two' ? NAMES[side] : side === game.you ? 'You' : RANKS[game.rival];
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

function start(g) {
  run++; askId++;
  game = g; sel = -1; closing = null; busy = false; over = R.result(g.history);
  document.body.dataset.screen = 'game';
  layout();
  board.sync(state());
  board.face(game.rival === 'two' ? (settings.turnBoard ? state().turn : 0) : game.you);
  board.arrive(); evening(true);
  save(); next();
}
// The light moves from morning to evening as a game goes on.
function evening(now) {
  // each stone taken is a mill closed, and each one adds to the wind
  const s = game && state();
  board.breeze(s ? 18 - s.hand[0] - s.hand[1] - R.count(s.b[0]) - R.count(s.b[1]) : 0);
  board.hour(game ? Math.min(1, Math.max(0, game.history.length - 8) / 46) : 0.12, now);
}
function save() { saved.game = over ? null : { ...game }; keep(); }

function next() {
  sel = -1; closing = null;
  evening(); show();
  if (over) return finish();
  if (game.rival !== 'two' && state().turn !== game.you) computer();
}

async function computer() {
  const me = run;
  busy = true; show();
  const [m] = await Promise.all([think(game.history, game.rival), board.wait(0.55)]);
  if (me !== run) return;
  const mid = R.play(state(), { ...m, take: -1 });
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
  busy = true; sel = -1; board.mark();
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
  busy = true; closing = null;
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
  if (closing) { closing = null; run++; busy = false; board.sync(state()); return show(); }
  const h = game.history;
  let n = h.length - 1;
  if (game.rival === 'two') n--;
  else do n--; while (n > 0 && h[n].turn !== game.you);
  if (n < 0 || h[n].turn !== game.you && game.rival !== 'two') return;
  run++; askId++; busy = false; over = null;
  h.length = n + 1;
  board.sync(state()); sound.play('pick');
  if (game.rival === 'two' && settings.turnBoard) board.face(state().turn);
  save(); next();
}
const canUndo = () => !!closing || game.history.length > (game.rival === 'two' || game.you === 0 ? 1 : 2);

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
  const says = (title, hint) => {
    if ($('turn').textContent !== title) { $('status').classList.remove('fresh'); void $('status').offsetWidth; $('status').classList.add('fresh'); }
    $('turn').textContent = title; $('hint').textContent = hint;
  };
  const name = game.rival === 'two' ? `${NAMES[t]}’s turn` : 'Your turn';
  const foe = game.rival === 'two' ? `${NAMES[1 - t]}’s` : 'their';
  if (!over) {
    if (closing) says('Mühle!', `Take one of ${foe} stones`);
    else if (!mine) says(`${RANKS[game.rival]} is thinking`, ph === 'fly' ? 'Down to three stones, so they can jump' : `Playing ${NAMES[t].toLowerCase()}`);
    else if (ph === 'place') says(name, `Place a stone · ${s.hand[t]} to go`);
    else if (sel >= 0) says(name, ph === 'fly' ? 'Jump to any empty point' : 'Slide along a path');
    else says(name, ph === 'fly' ? 'Three stones left: jump anywhere' : 'Pick a stone to move');
  }
  if (human()) board.mark({
    go: closing ? 0 : ph === 'place' ? R.targets(s, -1) : sel >= 0 ? R.targets(s, sel) : 0,
    take: closing ? closing.take : 0, last: closing ? null : lastMove(), sel,
    mine: settings.chances && !closing ? R.chances(s, t) : [], theirs: settings.chances && !closing ? R.chances(s, 1 - t) : [],
  });
  else board.mark({ last: lastMove() });
  $('play').hidden = !!over; $('end').hidden = !over;
  layout();
}

function finish() {
  const { winner, why } = over, loser = 1 - winner, two = game.rival === 'two';
  const lost = two ? NAMES[loser] : loser === game.you ? 'You' : RANKS[game.rival];
  $('endTitle').textContent = winner < 0 ? 'A draw' : who(winner) + (!two && winner === game.you ? ' win' : ' wins');
  $('endWhy').textContent = {
    stones: `${lost} ${lost === 'You' ? 'have' : 'has'} only two stones left.`,
    stuck: `${lost} ${lost === 'You' ? 'have' : 'has'} no way to move.`,
    repeat: 'The same position came up three times.',
    quiet: 'Fifty moves each without a stone taken.',
  }[why];
  if (winner >= 0) {
    board.win(winner);
    const good = two || winner === game.you;
    sound.play(good ? 'win' : 'lose'); if (good) sound.buzz([30, 60, 30, 60, 80]);
  }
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
  run++; askId++; game = null; over = null; busy = false; closing = null;
  document.body.dataset.screen = 'menu';
  board.mark(); board.idle(true); evening(first);
  const g = saved.game;
  $('resume').hidden = !g;
  if (g) $('resume').querySelector('small').textContent = g.rival === 'two' ? 'Two players' : `Against ${RANKS[g.rival]}`;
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
  $('colour').hidden = settings.rival === 'two'; $('table').hidden = settings.rival !== 'two';
}
$('form').addEventListener('change', e => {
  if (e.target.name === 'rival') settings.rival = e.target.value;
  if (e.target.name === 'you') settings.you = +e.target.value;
  if (e.target.id === 'turnBoard') settings.turnBoard = e.target.checked;
  options(); keep(); layout();
});
$('form').addEventListener('submit', e => { e.preventDefault(); fresh(settings.rival, settings.you); });
const fresh = (rival, you) => start({ rival, you, history: [R.newState()] });
$('resume').onclick = () => start(saved.game);
$('again').onclick = () => fresh(game.rival, game.rival === 'two' ? 0 : 1 - game.you);
$('toMenu').onclick = $('back').onclick = () => menu();
$('undo').onclick = $('undoEnd').onclick = undo;
$('left').onclick = () => board.turn(-1);
$('right').onclick = () => board.turn(1);
$('help').onclick = $('helpMenu').onclick = () => $('rules').showModal();
$('rulesClose').onclick = () => $('rules').close();
$('rules').onclick = e => { if (e.target === $('rules')) $('rules').close(); };

$('chances').checked = settings.chances;
$('chances').onchange = e => { settings.chances = e.target.checked; keep(); show(); };
function mute() {
  sound.setMuted(settings.muted);
  $('sound').setAttribute('aria-pressed', settings.muted);
  $('sound').setAttribute('aria-label', settings.muted ? 'Turn sound on' : 'Turn sound off');
}
$('sound').onclick = () => { settings.muted = !settings.muted; mute(); keep(); };
addEventListener('pointerdown', sound.unlock, true);
addEventListener('keydown', e => {
  if (e.target.matches('input') || $('rules').open || !game) return;
  if (e.key === 'ArrowLeft') board.turn(-1);
  if (e.key === 'ArrowRight') board.turn(1);
  if (e.key === 'z') undo();
});

// Tell the board how much of the screen the signs cover, so it sits in the space that is left.
function layout() {
  const inGame = document.body.dataset.screen === 'game';
  const [head, foot] = (inGame ? [$('bar'), $('foot')] : [$('title'), $('panel')]).map(el => el.getBoundingClientRect());
  const beside = matchMedia(inGame ? '(orientation:landscape) and (max-height:520px)' : '(orientation:landscape) and (min-width:640px)').matches;
  const i = beside ? { top: 0, bottom: 0, left: inGame ? head.right : 0, right: innerWidth - foot.left }
    : { top: head.bottom, bottom: innerHeight - foot.top, left: 0, right: 0 };
  board.inset(i);
}
addEventListener('resize', layout);
document.fonts?.ready.then(layout);

mute(); menu(true);
if (new URLSearchParams(location.search).has('debug')) window.__m = { board, R, get game() { return game; }, get over() { return over; }, start, fresh, get busy() { return busy; }, get closing() { return closing; } };
