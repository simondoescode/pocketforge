import * as R from './rules.js';
import * as D from './deal.js';
import { LEARN, LESSONS, SPARE } from './boards.js';
import { COLOURS, STYLES, FULL, PACES, styles } from './looks.js';
import { PICTURES } from './pictures.js';
import { createStage, TALL } from './stage.js';
import { createScene, glitterTile, NIGHTS } from './scene.js';
import { createSound } from './sound.js';
import { load, store, today, toCode, fromCode, seal as sealUp, nextPic, BOARD } from './save.js';

const $ = id => document.getElementById(id), plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
let s = load();
const sound = createSound();
let stage = null;
try { stage = createStage($('view'), { cue: (n, o) => { sound.play(n, o); if (n === 'cork') pop(o.i); } }); } catch (e) { console.warn(e); }

// ---- the scene around the jars ----
const scene = createScene($('sky'), $('set'), $('stars')); document.documentElement.style.setProperty('--glitter', glitterTile());
const night = () => screen === 'board' && mode === 'daily' ? 1 + today() % (NIGHTS.length - 1) : s.learnt && D.waveOf(s.endless.n) - 1;
function pop(i) { const j = stage?.jars[i]; if (j && !calm()) scene.burst(j.x, j.y - j.h, 9, j.w * .9); }
// Where a twinkle may appear: mostly on glitter, now and then in the sky.
const anywhere = () => ({ x: Math.random() * innerWidth, y: Math.random() * innerHeight * .8, s: 7 + Math.random() * 9 });
function onHome() {
  const pick = Math.random(), v = stage?.vault; if (pick < .3 || !v) { const r = document.querySelectorAll('h1 span')[Math.random() * 2 | 0].getBoundingClientRect(); return { x: r.left + Math.random() * r.width, y: r.top + r.height * (.15 + Math.random() * .7), s: 12 + Math.random() * 16, quick: true }; }
  if (pick < .75) { const full = v.h * .84 * v.layers.length / FULL; return full > 20 ? { x: v.x + (Math.random() - .5) * v.w * .86, y: v.y - 6 - Math.random() * full, s: 10 + Math.random() * 16, quick: true } : { x: v.x + (Math.random() < .5 ? -.46 : .46) * v.w, y: v.y - v.h * (.1 + Math.random() * .7), s: 10 + Math.random() * 10 }; }
  return anywhere();
}
function onBoard() {
  if (Math.random() < .25 || !b || ending) return anywhere(); const all = stage?.jars || [], i = Math.random() * all.length | 0, j = all[i]; if (!j || !b.jars[i]?.length || R.shut(b, i)) return anywhere();
  return { x: j.x + (Math.random() - .5) * j.w * .8, y: j.y - 6 - Math.random() * (j.h - 26) * b.jars[i].length / b.caps[i], s: 9 + Math.random() * 13, quick: true };
}

// ---- the worker, with the same jobs run here if it can't start ----
let worker = null, count = 0; const waiting = new Map();
function hire() {
  try {
    worker = new Worker('worker.js', { type: 'module' });
    worker.onmessage = ({ data: { id, ok, bad } }) => { const w = waiting.get(id); waiting.delete(id); bad ? w?.no(Error(bad)) : w?.yes(ok); };
    worker.onerror = e => { e.preventDefault?.(); worker = null; const all = [...waiting.values()]; waiting.clear(); all.forEach(w => here(w.job, w.args).then(w.yes, w.no)); };
  } catch (e) { worker = null; }
}
const here = (job, args) => import('./worker.js').then(m => m.jobs[job](...args));
const work = (job, ...args) => worker ? new Promise((yes, no) => { const id = ++count; waiting.set(id, { yes, no, job, args }); worker.postMessage({ id, job, args }); }) : here(job, args);
hire();

// ---- screens ----
let screen = 'home', from = 'home';
const calm = () => s.set.calm ?? matchMedia('(prefers-reduced-motion: reduce)').matches;
function go(to) {
  if (to !== screen) from = to === 'board' || to === 'home' ? 'home' : screen;
  screen = to; document.body.dataset.screen = to;
  document.querySelectorAll('.screen').forEach(e => { e.hidden = e.id !== to; });
  $('view').hidden = $('set').hidden = $('stars').hidden = to !== 'home' && to !== 'board';
  scene.paint(night()); if (to !== 'home') scene.shelves([]);
  ({ home, shelf, calendar, settings }[to])?.();
}
const back = () => { if (screen === 'board') return go('home'); if (from !== 'board') return go(from); if (b && !R.won(b)) resume(); else go('home'); };
window.pfBack = { deep: () => screen !== 'home', go: back };
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.go) { sound.play('tap'); go(b.dataset.go); } else if ('back' in b.dataset) { sound.play('tap'); back(); }
});
for (const t of ['pointerup', 'click', 'keydown']) addEventListener(t, () => sound.unlock(), true);

let toastTimer = 0;
function toast(t) { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').hidden = true; }, 3200); }
const say = t => { $('say').textContent = t; };
// One dialog for everything: choices are [words, what to do, main button?].
function ask(head, text, choices, { pic, code, cancel } = {}) {
  // A button counts only if the press began in the box, so the tap that skips a celebration can't also press what appears under it.
  let pressed = false; const d = $('ask'); d.onpointerdown = () => { pressed = true; }; d.oncancel = cancel || null; $('askhead').textContent = head; $('asktext').textContent = text; $('askcode').hidden = code === undefined; $('askcode').value = code || ''; $('askpic').hidden = !pic;
  $('askdo').replaceChildren(...choices.map(([words, act, main]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = words; if (main) b.className = 'go'; b.onclick = e => { if (e.detail && !pressed) return; d.close(); act?.(); }; return b; }));
  if (!d.open) d.showModal(); if (pic) stage?.picture($('askpic'), pic);
}

// ---- home ----
function home() {
  const e = s.endless, learning = !s.learnt, day = today();
  $('play').children[0].textContent = learning ? s.learn ? 'Carry on' : 'Play' : 'Endless';
  $('play').children[1].textContent = learning ? s.learn ? `Learn, board ${s.learn + 1} of ${LEARN.length}` : 'Starts with the basics' : `Wave ${D.waveOf(e.n)}, board ${e.n + 1}`;
  $('daily').children[1].textContent = s.stamps.includes(day) ? 'Stamped today' : s.play.daily?.id === day && s.play.daily.moves.length ? 'Carry on' : new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  $('count').textContent = s.vault.length ? `${s.vault.length} of ${FULL} jars. ${s.vault.length < 25 ? 'A picture is hiding in here' : 'Can you see it yet?'}` : 'Finished jars go in here, and slowly show a picture';
  showVault();
}
const digits = t => [...t].map(Number);
function showVault() {
  const r = $('spot').getBoundingClientRect(); if (!stage || !r.height) return;
  const w = Math.min(r.width * .62, 250, (r.height - 22) / TALL), h = w * TALL;
  const foot = r.bottom - 8 - Math.max(0, (r.height - 22 - h) / 2), wide = Math.min(r.width, w * 1.55); scene.paint(night()); scene.shelves([[r.left + (r.width - wide) / 2, foot - 5, wide]], [r.left + r.width / 2, foot - h * .5, h * .82]);
  stage.set({ style: 0, calm: calm(), bold: false });
  stage.showVault({ x: r.left + r.width / 2, y: foot, w, h, layers: digits(s.vault), style: s.style, pic: nextPic(s) }); scene.scatter(onHome);
}
$('play').onclick = () => { sound.play('tap'); s.learnt ? endless() : begin('learn'); };
$('daily').onclick = () => { sound.play('tap'); s.stamps.includes(today()) ? go('calendar') : begin('daily'); };

// ---- boards ----
let b = null, mode = '', game = null, picked = -1, plan = null, chain = 0, since = 9, ending = null, turn = 0;
const keep = () => { if (!store(s) && !keep.told) { keep.told = true; toast('This browser won’t save your progress.'); } };
const lists = () => b.jars.map(j => j.map(u => ({ id: u, c: b.col[u], hid: b.hid[u] })));
const marks = () => b.mark.map((mark, i) => ({ mark, of: b.of[i], shut: R.shut(b, i) }));
const corked = () => b.jars.map((_, i) => R.finished(b, i));

function endless() {
  const e = s.endless, week = 7 * 864e5;
  if (e.last && Date.now() - e.last > week && D.waveOf(e.n) > 1) return ask('Welcome back', `You were on wave ${D.waveOf(e.n)}. Carry on from there, or ease in from wave 1? Your best streak of ${e.best} is safe either way.`, [
    ['Carry on', () => { e.last = Date.now(); keep(); begin('endless'); }, true],
    ['Start from wave 1', () => { Object.assign(e, { seed: Math.floor(Math.random() * 2 ** 31), n: 0, streak: 0, next: {}, last: Date.now() }); delete s.play.endless; keep(); begin('endless'); }]]);
  begin('endless');
}
// Three boards are always ready ahead of the player.
let stocking = false;
async function stock() {
  if (stocking) return; stocking = true;
  try {
    const e = s.endless;
    for (let n = e.n; n <= e.n + 3; n++) if (!e.next[n]) { const seed = e.seed, m = await work('endless', seed, n); if (seed !== s.endless.seed) break; if (m) { s.endless.next[n] ||= m.code; keep(); } }
  } catch (x) { console.warn(x); }
  stocking = false;
}
async function codeFor(m, id) {
  if (m === 'learn') return LEARN[id][0];
  if (m === 'daily' || m === 'late') return (await work('daily', id)).code;
  if (m === 'lesson') return LESSONS[id][0]; if (m === 'shared') return id;
  const e = s.endless; if (e.next[id]) return e.next[id];
  stock();
  const row = SPARE[Math.min(D.waveOf(id) - D.easier(id), SPARE.length) - 1];
  for (let i = 0; i < 15; i++) { await new Promise(k => setTimeout(k, 100)); if (e.next[id]) return e.next[id]; }
  return e.next[id] = row[id % row.length];
}
async function begin(m, enter = true, at) {
  // A new kind of jar gets one short board of its own first.
  if (m === 'endless') { const n = s.endless.n, twist = D.wave(D.waveOf(n) - D.easier(n), s.endless.seed).twist; if (twist && !s.taught.includes(twist)) { m = 'lesson'; at = twist; } }
  mode = m; const mine = ++turn, id = m === 'learn' ? s.learn : m === 'daily' ? today() : m === 'endless' ? s.endless.n : at;
  ending = null; pick(-1); b = null; go('board'); hud(id); $('jars').replaceChildren(); stage?.setBoard([], []);
  if (s.play[m]?.id !== id) { const code = await codeFor(m, id); if (mine !== turn) return; s.play[m] = { id, code, moves: [], seen: [], order: [] }; keep(); }
  game = s.play[m]; if (m === 'endless') { s.endless.last = Date.now(); stock(); }
  if (!deal()) { delete s.play[m]; delete s.endless.next[id]; keep(); if (m === 'shared') return go('home'); return begin(m, enter, at); }
  resume(enter);
}
// Rebuilds the board from its code and the pours so far, so closing the app at any moment loses nothing.
function deal() {
  b = R.parse(game.code); plan = null; chain = 0; since = 9;
  for (const [i, k] of game.moves) { const p = R.pour(b, i, k); if (!p) return false; b = p.board; }
  game.seen.forEach(u => { b.hid[u] = false; }); game.order = game.order.filter(i => R.finished(b, i)); corked().forEach((c, i) => { if (c && !game.order.includes(i)) game.order.push(i); });
  return !R.won(b);
}
function resume(enter = false) {
  go('board'); hud(game.id); pick(-1);
  stage?.set({ style: s.style, calm: calm(), bold: s.set.bold }); stage?.setBoard(b.caps, lists(), corked(), enter, marks());
  $('jars').replaceChildren(...b.jars.map((_, i) => { const e = document.createElement('button'); e.type = 'button'; e.dataset.i = i; return e; }));
  layout(); label();
}
// Says why a jar wouldn't take a pour, then puts the caption back.
let said = '', saidTimer = 0;
function because(i) {
  const c = b.of[i] >= 0 && COLOURS[b.of[i]].name.toLowerCase(), t = R.shut(b, i) ? `That lid lifts once ${c} is finished.` : b.mark[i] === '=' && !R.finished(b, i) ? `That jar only takes ${c}.` : ''; if (!t) return;
  if (!said) said = $('caption').textContent || ' '; $('caption').textContent = t; say(t); clearTimeout(saidTimer); saidTimer = setTimeout(() => { if (said) $('caption').textContent = said.trim(); said = ''; }, 2600);
}
const NEW = { 3: 'New: jars of different sizes.', 5: 'New: grey glitter is a mystery until it reaches the top.', 6: 'Sizes and mysteries together.' };
function hud(id) {
  const learn = mode === 'learn', end = mode === 'endless'; $('skiplearn').hidden = !learn; $('streak').hidden = !end; $('pips').hidden = !end;
  $('where').textContent = learn ? `Learn ${id + 1} of ${LEARN.length}` : end ? `Wave ${D.waveOf(id)}` : mode === 'lesson' ? 'Something new' : mode === 'shared' ? 'A shared board' : 'Daily, ' + dayOf(id).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
  if (end) { $('streak').textContent = s.endless.streak ? `Streak ${s.endless.streak}` : ''; $('pips').replaceChildren(...[0, 1, 2, 3, 4].map(i => { const e = document.createElement('i'); e.className = i < id % 5 ? 'done' : i === id % 5 ? 'now' : ''; return e; })); }
  clearTimeout(saidTimer); $('caption').textContent = learn ? LEARN[id][1] : end ? id === 0 ? 'Give every colour its own jar.' : id % 5 === 0 ? NEW[D.waveOf(id)] || '' : D.easier(id) ? 'A breather to end the wave.' : '' : mode === 'lesson' ? LESSONS[id][1] : ''; said = '';
}
const dayOf = n => new Date(Math.floor(n / 10000), Math.floor(n / 100) % 100 - 1, n % 100);
function layout() {
  if (!stage || screen !== 'board') return;
  const r = $('jars').getBoundingClientRect(); stage.place({ x: r.left, y: r.top, w: r.width, h: r.height });
  scene.paint(night()); const feet = [...new Set(stage.jars.map(j => j.y))], wide = Math.min(innerWidth, stage.jars.length ? Math.max(...stage.jars.map(j => Math.abs(j.x - innerWidth / 2) + j.w / 2)) * 2 + 44 : 0); scene.shelves(feet.map(y => [(innerWidth - wide) / 2, y - 5, wide])); scene.scatter(onBoard);
  stage.jars.forEach((j, i) => { const e = $('jars').children[i]; if (!e) return; const w = Math.max(44, j.step - 1), h = Math.min(j.row - 4, j.h + 34); e.style.cssText = `left:${j.x - r.left - w / 2}px;top:${j.y - r.top - h + 10}px;width:${w}px;height:${h}px`; });
}
addEventListener('resize', () => { if (screen === 'home') showVault(); else if (screen === 'board' && b) layout(); });

const words = u => b.hid[u] ? 'mystery' : COLOURS[b.col[u]].name.toLowerCase();
function label() {
  [...$('jars').children].forEach((e, i) => {
    const j = b.jars[i].slice().reverse(), runs = []; for (const u of j) { const w = words(u); if (runs.at(-1)?.[0] === w) runs.at(-1)[1]++; else runs.push([w, 1]); }
    const inside = !j.length ? 'empty' : (R.finished(b, i) ? 'finished, ' : 'from the top: ') + runs.map(([w, n]) => n > 1 ? `${n} ${w}` : w).join(', ');
    e.setAttribute('aria-label', `Jar ${i + 1}, holds ${b.caps[i]}, ${b.mark[i] === '=' ? `only takes ${COLOURS[b.of[i]].name.toLowerCase()}, ` : b.mark[i] === '~' ? 'a funnel that lets through one layer at a time, ' : R.shut(b, i) ? `lid shut until ${COLOURS[b.of[i]].name.toLowerCase()} is finished, ` : ''}${inside}`); e.setAttribute('aria-pressed', i === picked);
  });
  $('undo').setAttribute('aria-disabled', !game.moves.length); $('undo').classList.toggle('glow', game.moves.length > 0 && !R.won(b) && D.stuck(b.spec, R.plain(b)));
}
function pick(i) {
  if (picked >= 0) $('jars').children[picked]?.setAttribute('aria-pressed', false);
  picked = i; if (i >= 0) $('jars').children[i]?.setAttribute('aria-pressed', true);
  stage?.pick(i, i < 0 ? [] : b.jars.map((_, k) => k).filter(k => R.amount(b, i, k)));
}
// The board changes the moment a jar is tapped, and the picture catches up. So nobody ever waits for a pour.
function tap(i) {
  if (ending) return ending(); if (!b || !b.jars[i]) return;
  const lift = () => { if (b.jars[i].length && !R.finished(b, i) && !R.shut(b, i)) { pick(i); sound.play('lift'); return true; } pick(-1); };
  if (picked < 0) { if (!lift()) { sound.play('no'); because(i); } return; }
  if (picked === i) { pick(-1); return; }
  const a = picked, p = R.pour(b, a, i);
  if (!p) { sound.play('no'); because(i); lift(); return; }
  const before = b; b = p.board; game.moves.push(p.move); note();
  plan = plan && plan[0][0] === a && plan[0][1] === i ? plan.slice(1) : null; stage?.hint(null); pick(-1);
  stage?.pour(p.move); say(`Poured ${p.move[2]} into jar ${i + 1}.`); since++;
  for (const k of [i, a]) if (R.finished(b, k) && !R.finished(before, k)) { chain = since <= 2 ? chain + 1 : 0; since = 0; game.order.push(k); stage?.cork(k, chain); say(`Jar ${k + 1} finished.`); }
  b.mark.forEach((m, j) => { if (m === '!' && R.shut(before, j) && !R.shut(b, j)) stage?.lid(j, false, i); });
  if (R.won(b)) win(); else { keep(); label(); }
}
const note = () => { b.hid.forEach((h, u) => { if (!h && !game.seen.includes(u) && game.code.replace(/\d(?:[=!][a-j]|~)?|,/g, '')[u] < 'a') game.seen.push(u); }); };
function undo(times = 1, quick = false) {
  if (ending || !game?.moves.length) return;
  pick(-1); plan = null; chain = 0; since = 9; stage?.hint(null); sound.play('undo');
  while (times-- > 0 && game.moves.length) {
    const m = game.moves.pop(), before = b; b = R.unpour(b, m);
    if (!quick) b.mark.forEach((t, j) => { if (t === '!' && !R.shut(before, j) && R.shut(b, j)) stage?.lid(j, true, m[1]); });
    for (const k of [m[0], m[1]]) if (R.finished(before, k) && !R.finished(b, k)) { game.order = game.order.filter(x => x !== k); if (!quick) stage?.uncork(k); }
    if (!quick) stage?.pour(m, { undo: true });
  }
  if (quick) stage?.setBoard(b.caps, lists(), corked(), false, marks()), layout();
  keep(); label(); say('Undone.');
}
async function hint() {
  if (ending || !b) return; const at = b; pick(-1); sound.play('tap');
  if (!plan?.length) { const r = await work('solve', b.spec, R.plain(b)); if (at !== b || screen !== 'board') return; plan = r.path || null; }
  if (plan?.length) { const [i, k] = plan[0]; stage?.hint([i, k]); say(`Pour jar ${i + 1} into jar ${k + 1}.`); return; }
  ask('No way to win from here', 'Go back to the last point where you still could?', [['Go back', async () => {
    let t = R.parse(game.code); const all = [R.plain(t)]; for (const [i, k] of game.moves) { t = R.pour(t, i, k).board; all.push(R.plain(t)); }
    const n = await work('rewind', b.spec, all); if (at !== b) return; const over = game.moves.length - n; undo(over, over > 5); toast(`Went back ${plural(over, 'pour')}`);
  }, true], ['Stay here']]);
}

function win() {
  const m = mode, id = game.id, pic = nextPic(s), kinds = styles(s.sealed), layers = game.order.map(i => b.col[b.jars[i][0]]), old = [...s.vault].map(Number), e = s.endless, again = m === 'learn' && s.learnt || m === 'shared'; let seal = null;
  // Everything is saved now, so closing the app during the celebration loses nothing.
  delete s.play[m]; label(); say('Board cleared.');
  if (m === 'learn') { s.learn++; if (s.learn >= LEARN.length) { s.learnt = true; s.learn = 0; } }
  if (m === 'endless') { delete e.next[id]; e.n++; e.streak++; e.best = Math.max(e.best, e.streak); e.far = Math.max(e.far, e.n); e.last = Date.now(); }
  if (m === 'daily' && !s.stamps.includes(id)) s.stamps.push(id);
  if (m === 'late' && !s.stamps.includes(id) && !s.late.includes(id)) s.late.push(id);
  if (m === 'lesson') s.taught.push(id);
  if (!again) { s.vault += layers.join(''); if (s.vault.length >= FULL) seal = sealUp(s); }
  keep(); if (m === 'endless') stock();
  const mine = turn, next = () => {
    if (mine !== turn || screen !== 'board') return; ending = null; const v = stage?.vault; if (v && !calm()) scene.burst(v.x, v.y - v.h * .8, 14, 130);
    const on = () => m === 'daily' || m === 'late' ? (fresh = id, go('calendar')) : m === 'lesson' ? begin('endless') : m === 'shared' ? cleared(id) : m === 'learn' && s.learnt ? again ? go('home') : begin('endless') : begin(m);
    if (!seal) return on();
    sound.play('sealed'); const n = styles(s.sealed) - 1, got = n >= kinds && STYLES[n];
    ask(PICTURES[seal.pic].name, `This vault is full and on your shelf.` + (got ? ` You’ve unlocked a new jar style: ${got.name}.` : ''), [
      ...(got ? [[`Use ${got.name}`, () => { s.style = n; keep(); on(); }, true]] : []), [got ? 'Keep my jars' : 'Carry on', on, !got]], { pic: show(seal), cancel: on });
  };
  let skip = null, done = false; ending = () => { done = true; skip ? skip() : next(); };
  if (!stage) return setTimeout(next, 600);
  // Let the last cork land first.
  const wait = () => { if (done || mine !== turn) return; if (stage.busy) return setTimeout(wait, 40); setTimeout(() => { if (done || mine !== turn) return; sound.play('clear'); skip = stage.finale(b.jars.map((_, i) => i).filter(i => b.jars[i].length).sort((x, y) => order.indexOf(x) - order.indexOf(y)), old, pic, next); }, 120); };
  const order = game.order; wait();
}

$('jars').addEventListener('pointerdown', e => { if (e.button) return; const t = e.target.closest('button'); if (t) tap(+t.dataset.i); else if (ending) ending(); else pick(-1); });
$('jars').addEventListener('click', e => { if (e.detail === 0) { const t = e.target.closest('button'); if (t) tap(+t.dataset.i); } });   // the keyboard and screen readers
$('undo').onclick = () => undo(); $('hint').onclick = hint;
$('skiplearn').onclick = () => { if (s.learnt) { s.learn = 0; delete s.play.learn; keep(); return go('home'); } ask('Skip Learn?', 'You can play it any time from Settings.', [['Skip to Endless', () => { s.learnt = true; s.learn = 0; delete s.play.learn; keep(); begin('endless'); }, true], ['Keep learning']]); };
$('menu').onclick = () => {
  if (ending) return ending(); sound.play('tap');
  ask('Paused', mode === 'endless' && s.endless.best ? `Best streak ${s.endless.best}` : '', [['Carry on', null, true], ['Start this board again', () => { if (b && game.moves.length) undo(game.moves.length, true); }],
    ...(mode === 'endless' ? [['Skip this board', () => { const e = s.endless; delete s.play.endless; delete e.next[e.n]; if (e.streak) toast('Skipped. Your streak starts again.'); e.streak = 0; e.n++; keep(); begin('endless'); }]] : []),
    ...(b && mode !== 'learn' && mode !== 'lesson' ? [['Share this board', () => share(game.code)]] : []),
    ['Settings', () => go('settings')], ['Home', () => go('home')]]);
};
// A board travels inside its own link, so sharing needs no server.
const toLink = code => new URL('./', location.href).href + '#board=' + code.replace(/,/g, '.').replace(/=/g, '-').replace(/!/g, '_');
const fromLink = t => t.replace(/\./g, ',').replace(/-/g, '=').replace(/_/g, '!');
async function share(code) {
  const url = toLink(code), text = 'Can you clear this Glitter Jars board?';
  if (navigator.share) { try { await navigator.share({ title: 'Glitter Jars', text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast('Link copied. Send it to someone.'); } catch (e) { ask('Share this board', 'Copy this link.', [['Done', null, true]], { code: url }); }
}
async function visit() {
  const m = location.hash.match(/^#board=([\w.\-~]+)$/); if (!m) return; history.replaceState(history.state, '', location.pathname + location.search);
  const code = fromLink(m[1]); let ok = BOARD.test(code);
  if (ok) { const t = R.parse(code); ok = t.col.length > 1 && !R.won(t) && !!(await work('solve', t.spec, R.plain(t))).path; }
  if (!ok) return toast('That board link doesn’t work. Ask for it to be sent again.');
  if ($('ask').open) $('ask').close(); begin('shared', true, code);
}
addEventListener('hashchange', visit);
const cleared = code => { go('home'); ask('You cleared it!', 'That was a board someone shared with you.', [[s.learnt ? 'Play Endless' : 'Learn the basics', () => s.learnt ? endless() : begin('learn'), true], ['Send it on', () => share(code)], ['Home']]); };

addEventListener('keydown', e => {
  if (screen !== 'board' || $('ask').open || e.ctrlKey || e.metaKey || e.altKey) return;
  const i = '1234567890-='.indexOf(e.key), k = e.key.toLowerCase();
  if (i >= 0) tap(i); else if (k === 'u' || k === 'z') undo(); else if (k === 'h') hint(); else if (k === 'escape') picked >= 0 ? pick(-1) : $('menu').click();
});

// ---- vaults and jar styles ----
const show = v => ({ layers: digits(v.layers), style: v.style, sealed: true, pic: v.pic, full: v.layers.length }), title = v => v.pic < 0 ? 'An early vault' : PICTURES[v.pic].name;
function shelf() {
  $('shelfnote').textContent = s.sealed.length ? `${plural(s.sealed.length, 'vault')} sealed. Tap one for a closer look.` : `Every jar you finish goes in the vault and slowly shows a hidden picture. At ${FULL} jars it’s sealed and kept here. You have ${s.vault.length} so far.`;
  $('vaults').replaceChildren(...s.sealed.map((v, i) => { const f = document.createElement('button'), c = document.createElement('canvas'), t = document.createElement('span'); f.type = 'button'; t.textContent = title(v); f.append(c, t); f.onclick = () => look(title(v), v.on ? 'Sealed on ' + dayOf(v.on).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '', show(v)); return f; }));
  $('styles').replaceChildren(...STYLES.map((st, i) => {
    const e = document.createElement('button'), c = document.createElement('canvas'), have = i < styles(s.sealed); e.type = 'button'; e.setAttribute('role', 'radio'); e.setAttribute('aria-checked', i === s.style); e.disabled = !have; e.append(c, st.name);
    if (!have) { const n = document.createElement('small'); n.textContent = `Fill ${i * 2} vaults`; e.append(n); }
    e.onclick = () => { s.style = i; keep(); sound.play('lift'); [...$('styles').children].forEach((x, k) => x.setAttribute('aria-checked', k === i)); };
    return e;
  }));
  if (!stage) return; $('view').hidden = false;
  [...$('vaults').children].forEach((f, i) => stage.picture(f.firstChild, show(s.sealed[i])));
  [...$('styles').children].forEach((e, i) => stage.picture(e.firstChild, { style: i, sealed: true, units: [0, 0, 0, 0].map((_, u) => ({ id: u + 1, c: [4, 7, 5, 1, 2, 0, 6][i], hid: false })) }));
  $('view').hidden = true;
}

// A closer look at one vault: pinch, or tap to zoom, and drag to move about.
let near = null;
function look(name, when, v) {
  if (!stage) return; const d = $('look'), c = $('lookpic'); $('lookname').textContent = name; $('lookwhen').textContent = when; near = { v, name, z: 1, x: 0, y: 0, on: new Map() }; d.showModal();
  stage.picture(c, { ...v, sharp: Math.min(4, (devicePixelRatio || 1) * 1.6) }); move();
}
function move() {
  const c = $('lookpic'), w = c.clientWidth * (near.z - 1) / 2, h = c.clientHeight * (near.z - 1) / 2; near.x = Math.max(-w, Math.min(w, near.x)); near.y = Math.max(-h, Math.min(h, near.y));
  c.style.transform = `translate(${near.x}px,${near.y}px) scale(${near.z})`;
}
const frame = $('lookframe'), spread = () => { const [a, b] = [...near.on.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
frame.addEventListener('pointerdown', e => { frame.setPointerCapture(e.pointerId); near.on.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (near.on.size === 1) near.still = true; else if (near.on.size === 2) { near.still = false; near.gap = spread() / near.z; } });
frame.addEventListener('pointermove', e => {
  const p = near.on.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; if (near.still && Math.hypot(dx, dy) < 6) return; near.still = false; p.x = e.clientX; p.y = e.clientY;
  if (near.on.size === 2) near.z = Math.max(1, Math.min(5, spread() / near.gap)); else { near.x += dx; near.y += dy; } move();
});
for (const t of ['pointerup', 'pointercancel']) frame.addEventListener(t, e => {
  if (!near.on.delete(e.pointerId) || t !== 'pointerup' || !near.still) return; const r = frame.getBoundingClientRect(), k = near.z > 1.2 ? 1 : 2.4;
  near.x = k > 1 ? (r.left + r.width / 2 - e.clientX) * (k - 1) : 0; near.y = k > 1 ? (r.top + r.height / 2 - e.clientY) * (k - 1) : 0; near.z = k; move();
});
$('lookclose').onclick = () => $('look').close();
$('looksave').onclick = async () => {
  const c = document.createElement('canvas'), j = document.createElement('canvas'), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 1500); c.width = 1080; c.height = 1500;
  g.addColorStop(0, '#262250'); g.addColorStop(.6, '#4a2f66'); g.addColorStop(1, '#6d3d68'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1500); stage.picture(j, { ...near.v, w: 540, h: 660, sharp: 2 }); x.drawImage(j, 0, 30);
  x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '64px Mochiy'; x.fillText(near.name, 540, 1400); x.fillStyle = '#d3cdee'; x.font = '34px Mochiy'; x.fillText('Glitter Jars', 540, 1456);
  const blob = await new Promise(k => c.toBlob(k, 'image/png')), file = new File([blob], near.name.toLowerCase().replace(/ /g, '-') + '-glitter-jars.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
$('spot').onclick = () => s.vault.length && look('Your vault', `${s.vault.length} of ${FULL} jars`, { layers: digits(s.vault), style: s.style, pic: nextPic(s), sealed: false });

// ---- the month's stamps. Each day's stamp is one of the flake shapes. ----
let fresh = 0;
const poly = (n, r, turn, r2) => Array.from({ length: r2 ? n * 2 : n }, (_, i, k = r2 ? n * 2 : n) => { const a = (i / k + turn) * 6.2832, q = r2 && i % 2 ? r2 : r; return `${(12 + Math.sin(a) * q).toFixed(1)} ${(12 - Math.cos(a) * q).toFixed(1)}`; }).join('L');
const STAMPS = ['M12 21C3 14 2 10 3 7a5 5 0 0 1 9-1 5 5 0 0 1 9 1c1 3 0 7-9 14Z', `M${poly(5, 11, 0, 5.6)}Z`, 'M15 2a10 10 0 1 0 7 13A8.500 8.500 0 0 1 15 2Z', 'M12 2 23 21H1Z', `M${poly(4, 11, 0)}Z`, 'M12 1a11 11 0 1 0 .01 0ZM12 8a4 4 0 1 1-.01 0Z', 'M3 3h18v18H3Z', 'M12 1c8 6 8 16 0 22C4 17 4 7 12 1Z', `M${poly(6, 11, .083)}Z`, 'M8 2h8v6h6v8h-6v6H8v-6H2V8h6Z'];
function calendar() {
  const now = new Date(), y = now.getFullYear(), m = now.getMonth(), day = today(), first = (new Date(y, m, 1).getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate(), got = s.stamps.filter(d => Math.floor(d / 100) === y * 100 + m + 1);
  $('month').textContent = now.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  const cell = (cls, html, label, act) => { const e = document.createElement(act ? 'button' : 'span'); if (act) { e.type = 'button'; e.onclick = act; } e.className = cls; e.innerHTML = html; if (label) { if (!act) e.setAttribute('role', 'img'); e.setAttribute('aria-label', label); } return e; };
  $('days').replaceChildren(...['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(d => cell('head', d)), ...Array.from({ length: first }, () => cell('gap', '')), ...Array.from({ length: n }, (_, i) => {
    const d = y * 10000 + (m + 1) * 100 + i + 1, late = s.late.includes(d), hit = late || s.stamps.includes(d), play = !hit && d <= day, k = (i * 7 + m) % 10;
    return cell([hit && 'hit', late && 'late', play && 'open', d === day && 'now', d > day && 'later', hit && d === fresh && 'new'].filter(Boolean).join(' '), (hit ? `<svg viewBox="0 0 24 24"><path fill-rule="evenodd" fill="${COLOURS[k].hex}" d="${STAMPS[k]}"/></svg>` : '') + `<b>${i + 1}</b>`, `${i + 1}${hit ? ', stamped' : play ? ', play it' : ''}${d === day ? ', today' : ''}`, play && (() => { sound.play('tap'); d === day ? begin('daily') : begin('late', true, d); }));
  }));
  $('stamped').textContent = (got.length ? `${plural(got.length, 'stamp')} this month. ` : 'Everyone gets the same board. ') + 'Mondays are gentle and Sundays are tricky. Missed a day? Tap it to play for a paler stamp.';
  $('today').firstChild.textContent = s.stamps.includes(day) ? 'Play Endless' : 'Play today’s board'; if (fresh) { sound.play('cork', { step: 2 }); fresh = 0; }
}
$('today').onclick = () => { sound.play('tap'); s.stamps.includes(today()) ? s.learnt ? endless() : begin('learn') : begin('daily'); };

// ---- settings ----
const askTilt = () => typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission;
function apply() { sound.set({ sound: s.set.sound, music: s.set.music, buzz: s.set.buzz }); document.body.classList.toggle('calm', calm()); stage?.set({ calm: calm(), bold: s.set.bold && screen !== 'home', pace: PACES[s.set.pace] }); tiltOn(s.set.tilt && !calm()); }
function settings() { document.querySelectorAll('[data-set]').forEach(e => { e.checked = e.dataset.set === 'calm' ? calm() : s.set[e.dataset.set]; }); document.querySelectorAll('[name=pace]').forEach(e => { e.checked = e.value === s.set.pace; }); }
$('settings').addEventListener('change', async e => {
  if (e.target.name === 'pace') { s.set.pace = e.target.value; keep(); apply(); sound.play('lift'); return; }
  const k = e.target.dataset.set; if (!k) return; s.set[k] = e.target.checked;
  // iPhones ask before sharing the tilt, and only from a tap.
  if (k === 'tilt' && s.set.tilt && askTilt()) { let ok = false; try { ok = await DeviceOrientationEvent.requestPermission() === 'granted'; } catch (x) {} if (!ok) { s.set.tilt = e.target.checked = false; toast('The phone didn’t allow tilt.'); } }
  keep(); apply(); sound.play('lift');
});
let level = null, listening = false;
function onTilt(e) {
  if (e.beta === null || e.gamma === null) return; let x = e.gamma, y = e.beta; const a = (globalThis.screen?.orientation?.angle ?? 0); if (a === 90) [x, y] = [y, -x]; else if (a === 270) [x, y] = [-y, x];
  // Measured from how the phone is usually held, which is followed slowly.
  level = level ? [level[0] + (x - level[0]) * .01, level[1] + (y - level[1]) * .01] : [x, y];
  const f = v => Math.max(-1, Math.min(1, v / 24)); stage?.tilt([f(x - level[0]), f(y - level[1])]);
}
function tiltOn(on) { if (on === listening) return; listening = on; level = null; on ? addEventListener('deviceorientation', onTilt) : (removeEventListener('deviceorientation', onTilt), stage?.tilt(null)); }
$('copy').onclick = async () => { const code = await toCode(s); try { await navigator.clipboard.writeText(code); toast('Copied. Paste it somewhere safe.'); } catch (e) { ask('Your code', 'Copy this and keep it somewhere safe.', [['Done', null, true]], { code }); } };
$('paste').onclick = () => ask('Use a code', 'This replaces the progress on this device.', [['Use this code', async () => {
  const got = await fromCode($('askcode').value); if (!got) return toast('That code doesn’t work. Check it was copied in full.');
  s = got; turn++; b = null; game = null; keep(); apply(); go('home'); toast('Your progress is back.');
}, true], ['Cancel']], { code: '' });
$('relearn').onclick = () => { s.learn = 0; delete s.play.learn; keep(); begin('learn'); };
matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', apply);

if (!localStorage.getItem('glitter-jars') && 'ontouchstart' in window && !askTilt()) s.set.tilt = true;
apply(); go('home'); keep(); visit(); if (s.learnt) stock(); else setTimeout(stock, 1500);
document.fonts?.ready.then(() => { if (screen === 'home') showVault(); });
if (!stage) ask('No graphics', 'Glitter Jars needs WebGL 2, and this browser has it turned off. Try updating the browser.', [['OK', null, true]]);
// Add ?fps to the address to see how well a device keeps up.
if (new URLSearchParams(location.search).has('fps') && stage) { const e = document.createElement('p'); e.id = 'fps'; document.body.append(e); let worst = 0; setInterval(() => { const t = stage.stats; if (t.anims) worst = Math.max(worst, t.ms); e.textContent = `${t.asked ? Math.round(1000 / t.ms) : 'resting,'} frames a second · slowest while pouring ${worst ? Math.round(1000 / worst) : '-'} · sharpness ${t.res.toFixed(2)}`; }, 400); }
if (new URLSearchParams(location.search).has('debug')) window.__jars = { get s() { return s; }, set s(v) { s = v; keep(); }, get b() { return b; }, get game() { return game; }, get plan() { return plan; }, get screen() { return screen; }, get ending() { return !!ending; }, stage, sound, D, R, begin, go, tap, hint, undo, win };
