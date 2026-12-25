// Screens, touch, the main loop, and what happens on screen when something happens in the round.
import { Stage, LIGHT, DETAIL } from './stage.js';
import { Round } from './rules.js';
import { PLACES, LEVELS, levelPlan, endlessPlan, sixtyPlan, calmPlan, banquetPlan, dailyPlan, duelPlan, DUEL, today, dayBefore, goalText } from './levels.js';
import { BLADES } from './blades.js';
import { FRUIT, NAMES } from './shapes.js';
import * as S from './sound.js';
import * as net from './net.js';
import { AWARDS, won as awardsWon } from './awards.js';

const $ = id => document.getElementById(id), body = document.body, now = () => performance.now() / 1000;
const KEY = 'pith-v1', save = Object.assign({ stars: {}, scores: {}, endless: 0, sixty: 0, banquet: 0, daily: { day: 0, best: 0, run: 0 }, book: {}, lost: {}, detail: {}, look: 'auto', blade: 'steel', sfx: true, music: true, buzz: true }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })());
// Running totals for the awards. The fruit book already knows how many fruit were cut before these were kept.
save.tally = { cuts: Object.values(save.book).reduce((a, b) => a + b.n, 0), quarters: 0, thawed: 0, combo: 0, streak: 0, days: save.daily.run || 0, duels: 0, won: 0, ...save.tally };
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
const buzz = p => { if (save.buzz && navigator.vibrate) navigator.vibrate(p); };
const calmMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
// How finely to draw. 'auto' is measured once while loading, then follows how play goes; once a week it tries one step better.
const LOOKS = { auto: 'Graphics: auto', best: 'Graphics: best', smooth: 'Graphics: smooth' }, DAY = Date.now() / 864e5 | 0, measured = () => save.detail.v === 2;
const detail = () => { if (save.look === 'best') return 0; if (save.look === 'smooth') return DETAIL.length - 2; if (!measured()) return 0; const d = save.detail; if (DAY - d.day > 6 && d.level > 0) { d.level--; d.day = DAY; } return d.level; };
const settle = level => { save.detail = { v: 2, level, day: DAY }; keep(); };
let stage; try { stage = new Stage($('view'), detail()); } catch (e) { $('loadText').innerHTML = 'This browser can\u2019t show Pith\u2019s graphics. Update it, or try Chrome or Safari. <a href="../../">All apps</a>'; $('bar').remove(); throw e; }
stage.still = calmMotion; stage.onSplat = p => { if (at === 'play') S.fx.splat(p.x / stage.halfW, p.size); };
let round = null, plan = null, start = null, at = 'load', hold = 0, passed = false, lastWant = null;

// ---- screens ----
// The phone's back button goes back one screen. One extra history entry is kept while away from the menu to catch it.
let guard = false; addEventListener('popstate', () => {
  if (location.hash.startsWith('#j=')) return;   // a duel invite arriving, not the back button: the page reloads to take it
  guard = false; if (at === 'home' || at === 'load') { history.back(); return; }
  if (at === 'play') { if (round.over) show('play'); else pause(); } else if (at === 'paused') leave(); else if (at === 'done') $('out').click(); else home();
});
function show(name) { at = name; if (name !== 'home' && !guard) { history.pushState({ pith: 1 }, ''); guard = true; } body.dataset.at = name; stage.dim = name === 'paused' ? 0.35 : name === 'done' ? 0.25 : name === 'journey' ? 0.4 : 0; }
const starsOf = i => save.stars[i] || 0, totalStars = () => Object.values(save.stars).reduce((a, b) => a + b, 0), open = i => i === 0 || starsOf(i - 1) > 0, nextLevel = () => (LEVELS.find(l => !starsOf(l.i)) || LEVELS.find(l => starsOf(l.i) < 3) || LEVELS[0]).i;   // the first not passed, then the first without three stars
const PLURAL = n => n.toLocaleString('en-GB');
const inHand = () => BLADES.find(b => b.id === save.blade && b.stars <= totalStars()) || BLADES[0], wear = (b = inHand()) => { stage.wear(b); S.setBlade(b.id); };
const css = v => { const k = Math.max(...v, 0.5); return `rgb(${v.map(c => Math.round(255 * (c / k) ** 0.6)).join()})`; };
function blades() {
  show('blades'); $('bTotal').textContent = `${totalStars()} stars`;
  $('rack').replaceChildren(...BLADES.map(b => { const e = document.createElement('button'), ok = b.stars <= totalStars(), held = b === inHand(); e.type = 'button'; e.className = held ? 'on' : ok ? '' : 'locked'; e.setAttribute('aria-pressed', held); e.innerHTML = `<div><b>${b.name}<small>${held ? 'In hand' : ok ? '' : `${b.stars} stars`}</small></b><em>${b.hear}</em></div><i style="background:linear-gradient(90deg,transparent,${css(b.body)} 35%,${css(b.edge)} 85%)"></i>`; e.onclick = tap(() => { if (!ok) { begin(() => ({ ...calmPlan(Math.floor(Math.random() * 1e9)), trial: b })); return; } save.blade = b.id; keep(); wear(); S.fx.sample(); blades(); }); return e; }));
}
// The fruit book: every fruit cut so far, and how even the best half was.
const PERFECT = 95;
function book() {
  const kinds = NAMES, B = save.book, met = kinds.filter(k => B[k]), perfect = met.filter(k => B[k].even >= PERFECT);
  show('book'); $('kTotal').textContent = `${perfect.length} of ${kinds.length} perfect`;
  $('shelf').replaceChildren(...kinds.map(k => { const e = document.createElement('div'), b = B[k], c = document.createElement('canvas'); c.width = c.height = photos[k].width; c.getContext('2d').drawImage(photos[k], 0, 0); e.className = b ? '' : 'new'; e.innerHTML = `<b>${b ? FRUIT[k].name : 'Not cut yet'}</b>${b ? `<span>${PLURAL(b.n)} cut</span><span class="${b.even >= PERFECT ? 'perfect' : ''}">Best half ${b.even}% even</span>` : ''}`; e.prepend(c); return e; }));
}
function awards() {
  const got = awardsWon(save); show('awards'); $('aTotal').textContent = `${got.length} of ${AWARDS.length}`;
  $('wall').replaceChildren(...AWARDS.map(a => { const e = document.createElement('div'), far = Math.min(a.n, a.far(save)), done = far >= a.n; e.className = done ? 'on' : ''; e.innerHTML = `<b>${a.name}</b><p>${a.text}</p>${done ? '<span>Won</span>' : `<span>${PLURAL(far)} of ${PLURAL(a.n)}</span><i><i style="transform:scaleX(${far / a.n})"></i></i>`}`; return e; }));
}
function home() {
  if (net.connected()) net.send({ t: 'bye' }); net.leave(); const T = save.tally; $('hDuel').textContent = T.duels ? `Won ${T.won} of ${T.duels}` : 'Two phones';
  const D = save.daily; $('hDaily').textContent = D.day === today() ? `Best ${PLURAL(D.best)}${D.run > 1 ? `, ${D.run} days running` : ''}` : D.day === dayBefore(today()) && D.run > 1 ? `Keep your ${D.run} days going` : 'One board, new each day';
  show('home'); $('hJourney').textContent = totalStars() ? `${totalStars()} of ${LEVELS.length * 3} stars` : `${LEVELS.length} levels`; $('hEndless').textContent = save.endless ? `Best ${PLURAL(save.endless)}` : 'Until you slip'; $('hSixty').textContent = save.sixty ? `Best ${PLURAL(save.sixty)}` : 'One minute'; $('hBanquet').textContent = save.banquet ? `Best ${PLURAL(save.banquet)}` : 'Giant fruit to order'; $('hAwards').textContent = `${awardsWon(save).length} of ${AWARDS.length}`;
  const l = LEVELS[nextLevel()]; $('nLevel').textContent = `Level ${l.i + 1}`; $('nName').textContent = l.name;
  attract(); S.setMood(0);
}
const views = {};   // a picture of each place, made the first time Journey is opened
function journey() {
  show('journey'); $('total').textContent = `${totalStars()} / ${LEVELS.length * 3}`; const now_ = nextLevel();
  $('places').replaceChildren(...PLACES.map((p, k) => {
    const a = document.createElement('article'), mine = LEVELS.slice(k * 6, k * 6 + 6), got = mine.reduce((n, l) => n + starsOf(l.i), 0), shut = !open(k * 6); a.className = shut ? 'shut' : ''; a.innerHTML = `<div class="card"><div><h3>${p.name}</h3><p>${shut ? `Finish ${PLACES[k - 1].name} to open it` : p.about}</p></div><span>${shut ? '' : `${got} / 18`}</span></div><div class="six"></div>`;
    a.firstChild.prepend(views[p.id] ||= stage.postcard(p.id));
    a.lastChild.append(...mine.map((l, j) => { const b = document.createElement('button'), s = starsOf(l.i); b.type = 'button'; b.disabled = !open(l.i); b.className = `${l.i === now_ ? 'now' : ''} ${j === 5 ? 'big' : ''}`; b.setAttribute('aria-label', `Level ${l.i + 1}, ${l.name}${j === 5 ? ', the Centrepiece' : ''}, ${s} of 3 stars`); b.innerHTML = `<b>${l.i + 1}</b><span class="pips">${[1, 2, 3].map(n => `<i class="${n <= s ? 'on' : ''}"></i>`).join('')}</span>`; if (j === 5) { const c = document.createElement('canvas'); c.width = c.height = 150; c.getContext('2d').drawImage(photos[p.big], 0, 0, 150, 150); b.prepend(c); } b.onclick = () => { S.unlock(); S.fx.tap(); begin(() => levelPlan(l)); }; return b; })); return a;
  }));
  document.querySelector('.now')?.scrollIntoView({ block: 'center' });
}
// Behind the menu a slow, endless film plays: fruit floats up and is cut by nobody.
function attract() {
  wear();
  const p = calmPlan(Math.floor(Math.random() * 1e6)); let i = 0; plan = { mode: 'film', lose: false, calm: true, g: 0.16, next() { const cast = ['orange', 'watermelon', 'kiwi', 'pomegranate', 'grapefruit', 'pineapple', 'dragonfruit', 'mango', 'peach', 'strawberry']; return { items: [{ f: cast[i++ % cast.length], x: (i % 2 ? 0.2 : -0.15) + (innerWidth < innerHeight ? 0 : innerHeight > 520 ? 0.5 : -0.45), up: 0.72, size: 1.5 }], gap: 3.3 }; } };
  const here = LEVELS[nextLevel()].place.id; stage.place(here); S.setPlace(here); LIGHT.uLamp.value.w = 0; played = -9; reset(new Round(plan, stage.playW, stage.H, happen, Math.floor(Math.random() * 1e6))); round.wait = 0.2;
}
const NAME = { duel: 'Duel', daily: 'Today', endless: 'Endless', banquet: 'Banquet', sixty: 'Sixty', calm: 'Calm' };
// The ghost stroke that shows a first-time player what to do, gone after their first cut.
let teach = false; const ghost = on => { teach = on; if (!on) $('ghost').classList.remove('on'); };
// The photo of the best cut this round, taken in the middle of its close-up.
let best = null; function photo(even, text = `${even}% even`) { const v = $('view'), c = document.createElement('canvas'), g = c.getContext('2d'), s = Math.min(v.width, v.height * 0.8), [a, b] = stage.toScreen(stage.close.x, stage.close.y), h = s * 1.25, x = Math.max(0, Math.min(v.width - s, (a * 0.5 + 0.5) * v.width - s / 2)), y = Math.max(0, Math.min(v.height - h, (0.5 - b * 0.5) * v.height - h / 2)); c.width = 720; c.height = 900; g.drawImage(v, x, y, s, h, 0, 0, 720, 900); g.fillStyle = '#f6f1e7'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 14; g.font = "800 72px 'Sofia XC', sans-serif"; g.fillText('Pith', 36, 860); g.textAlign = 'right'; g.fillText(text, 684, 860); best = { canvas: c, even, text }; S.fx.shutter(); }
$('photo').onclick = () => best?.canvas.toBlob(async blob => { const file = new File([blob], 'pith-cut.jpg', { type: 'image/jpeg' }); try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return; } } catch (e) { if (e.name === 'AbortError') return; } const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }, 'image/jpeg', 0.92);
function reset(r) { round = r; count = 0; stage.sync([]); stage.clear(); shot = null; stage.slow = false; S.fx.slow(false); S.fx.hang(false); $('pops').replaceChildren(); pops.length = 0; hold = 0; }
// Keep an Endless score even if the round is left or the app is closed half way.
let before = 0; function bank() { if (plan?.mode === 'endless' && round && !round.over && round.score > save.endless) save.endless = round.score; if (plan && plan.mode !== 'film') keep(); }
function begin(make) {
  bank(); start = make; plan = make(); if (plan.level && save.lost[plan.level.i] >= 2) plan.extra = 1; before = save[plan.mode] || 0; const blade = plan.trial || inHand(); wear(blade); const l = plan.level, place = l?.place || plan.place; stage.place(place.id); S.setPlace(place.id); LIGHT.uLamp.value.w = 0; plan.lamp = l ? l.lamp : 0; passed = false; lastWant = null;
  reset(new Round(plan, stage.playW, stage.H, happen, l ? l.i + 1 : plan.day || Math.floor(Math.random() * 1e9))); round.wait = plan.mode === 'duel' ? plan.starts() : l ? 2.3 : 1.6; best = null; ghost(l?.i === 0 && !starsOf(0)); show('play'); S.setMood(0);
  $('iPlace').textContent = l ? `${place.name}, level ${l.i + 1}` : ''; $('iName').textContent = l ? l.name : plan.trial ? plan.trial.name : NAME[plan.mode]; $('iGoal').textContent = l ? goalText(l.goal) : { daily: plan.place.name, endless: 'Three edges. How far?', sixty: 'Sixty seconds', duel: `${DUEL} seconds`, banquet: 'Slice what each guest asks for', calm: 'Take your time' }[plan.mode]; $('iHint').textContent = plan.extra ? 'You have an extra edge this time' : l?.hint || { daily: 'Everyone gets this board today', endless: '25 clean halves mend a lost edge', sixty: 'Stones cost 30 points', banquet: 'The right number, and all the same size', duel: 'Three or more in one swipe throws a stone at them', calm: plan.trial ? plan.trial.hear : '' }[plan.mode] || '';
  $('intro').classList.add('on'); clearTimeout(begin.t); begin.t = setTimeout(() => $('intro').classList.remove('on'), l ? 2600 : 1900);
  $('edges').style.display = plan.mode === 'level' || plan.mode === 'endless' || plan.mode === 'banquet' || plan.mode === 'daily' ? '' : 'none'; $('streak').style.display = plan.calm ? 'none' : ''; $('order').classList.toggle('on', !!plan.want); hud();
}
function finish({ done, goal }) {
  const r = round, l = plan.level; stage.slow = false; S.fx.slow(false); S.fx.hang(false); S.setMood(0); let stars = 0, top = false; const had = totalStars(), D = save.daily, T = save.tally, held = awardsWon(save), first = l && !starsOf(l.i); ghost(false); if (plan.mode === 'duel') duelOver(r);
  T.cuts += r.cuts; T.quarters += r.quarters; T.thawed += r.thawed; T.served = Math.max(T.served || 0, r.served); T.combo = Math.max(T.combo, r.bestCombo); if (!plan.calm) T.streak = Math.max(T.streak, r.best);
  if (l) { stars = goal ? 1 + (r.score >= l.stars[0]) + (r.score >= l.stars[1]) : 0; top = r.score > (save.scores[l.i] || 0); if (top) save.scores[l.i] = r.score; if (goal) delete save.lost[l.i]; else save.lost[l.i] = (save.lost[l.i] || 0) + 1; save.stars[l.i] = Math.max(starsOf(l.i), stars); if (!save.stars[l.i]) delete save.stars[l.i]; } else if (plan.mode === 'daily') { if (D.day !== plan.day) { D.run = D.day === dayBefore(plan.day) ? D.run + 1 : 1; D.day = plan.day; D.best = 0; } top = r.score > D.best; if (top) D.best = r.score; } else if (plan.mode !== 'calm' && plan.mode !== 'duel') { top = r.score > before; save[plan.mode] = Math.max(save[plan.mode], r.score); }
  const fresh_ = first && goal && l.i % 6 === 5 && PLACES[(l.i + 1) / 6];
  T.days = Math.max(T.days, D.run);
  const won = BLADES.find(b => b.stars > had && b.stars <= totalStars()), record = plan.mode === 'daily' ? D.best : save[plan.mode], prize = awardsWon(save).find(a => !held.includes(a));
  keep();
  setTimeout(() => {
    if (round !== r) return; show('done'); S.fx.over(l ? goal : top || done); $('dKind').textContent = l ? `${l.place.name}, level ${l.i + 1}` : NAME[plan.mode]; $('out').onclick = tap(() => { if (l) { attract(); journey(); } else if (plan.trial) { attract(); blades(); } else home(); }); $('dTitle').textContent = l ? (goal ? (stars === 3 ? 'Perfect service' : 'Nicely cut') : done ? 'Not quite' : 'Blade blunted') : plan.mode === 'banquet' ? (r.served === 1 ? '1 guest served' : `${r.served} guests served`) : plan.mode === 'endless' ? 'Blade blunted' : plan.mode === 'sixty' ? 'Time' : plan.mode === 'daily' && !done ? 'Blade blunted' : 'All done';
    $('dNew').textContent = won ? `New blade: ${won.name}` : fresh_ ? `New place: ${fresh_.name}` : prize ? `Award: ${prize.name}. ${prize.text}` : plan.mode === 'daily' && D.run > 1 ? `${D.run} days running` : ''; const ph = $('photo'); ph.classList.toggle('on', !!best); ph.querySelector('canvas')?.remove(); if (best) { ph.prepend(best.canvas); ph.querySelector('span').textContent = `${best.text}. Save`; }
    $('stars').style.display = l ? '' : 'none'; const list = [...$('stars').children]; list.forEach(s => s.classList.remove('on')); for (let i = 0; i < stars; i++) setTimeout(() => { if (at === 'done') { list[i].classList.add('on'); S.fx.star(i); buzz(12); } }, 950 + i * 300);
    countUp(r.score); const [got, need] = r.progress(); $('dBest').textContent = l && !goal ? `Goal: ${goalText(l.goal)}. You got ${PLURAL(got)}` : l && stars < 3 ? `Next star at ${PLURAL(l.stars[stars - 1])}` : top && r.score ? 'Your best yet' : l ? `Best ${PLURAL(save.scores[l.i])}` : record ? `Best ${PLURAL(record)}` : '';
    $('dFacts').innerHTML = [['Guests served', r.served], ['Perfect plates', r.perfect], ['Fruit cut', r.cuts], ['Clean halves', r.clean], ['Biggest combo', r.bestCombo > 2 ? r.bestCombo : 0], ['Special combos', r.specials], ['Quartered', r.quarters], ['Centrepiece slices', r.served ? 0 : r.slices], ['Frozen fruit', r.thawed], ['Longest streak', r.best]].filter(f => f[1]).map(f => `<dt>${f[0]}</dt><dd>${f[1]}</dd>`).join('');
    const more = l && goal && l.i < LEVELS.length - 1; $('next').textContent = more ? 'Next level' : 'Play again'; $('next').onclick = tap(more ? () => begin(() => levelPlan(LEVELS[l.i + 1])) : () => begin(start)); $('retry').style.display = more ? '' : 'none'; $('share').style.display = plan.mode === 'daily' && r.score ? 'block' : 'none'; $('done').scrollTop = 0; $('out').textContent = l ? 'All levels' : plan.trial ? 'Blades' : 'Home'; if (plan.mode === 'duel') { duel.shown = true; verdict(); }
  }, done ? 700 : 1100);
}
// The score runs up to its total, with a tick every so often.
function countUp(n) { const e = $('dScore'), from = now(), T = calmMotion || n < 50 ? 0 : 0.9; let last = 0; clearInterval(countUp.t); const step = () => { const u = T ? Math.min(1, (now() - from) / T) : 1, k = 1 - (1 - u) ** 3; e.textContent = PLURAL(Math.round(n * k)); if (u < 1 && now() - last > 0.055) { last = now(); S.fx.roll(k); } if (u === 1 || at !== 'done') { clearInterval(countUp.t); e.textContent = PLURAL(n); if (T) { e.classList.remove('land'); void e.offsetWidth; e.classList.add('land'); buzz(16); } } }; step(); if (T) countUp.t = setInterval(step, 16); }
const tap = f => () => { S.unlock(); S.fx.tap(); f(); };

// ---- duels ----
// Both phones run their own round from the same seed. Scores, thrown stones and the final result go over the link.
const duel = { mine: 0, theirs: 0, them: 0, result: null, over: null, me: false, they: false, shown: false, sent: -1, sentAt: 0 }, number = v => Number.isFinite(v) ? Math.max(-1e6, Math.min(1e7, Math.round(v))) : 0;
function pair(note = '') { show('pair'); Object.assign(duel, { mine: 0, theirs: 0, them: 0, over: null }); net.open({ ready: () => { if (net.hosting()) deal(); }, message: hear, lost: () => { const mid = at === 'play' || at === 'paused' || at === 'done'; attract(); pair(mid ? 'The other phone dropped out. Pair again for another duel.' : 'The link was lost. Pair the phones again.'); } }, note); }
function deal() { const m = { t: 'start', seed: Math.floor(Math.random() * 1e9), at: net.now() + 3400 }; net.send(m); fight(m); }
function fight({ seed, at: from }) {
  Object.assign(duel, { them: 0, result: null, over: null, me: false, they: false, shown: false, sent: -1, counted: false });
  begin(() => ({ ...duelPlan(seed, () => DUEL + (from - net.now()) / 1000), starts: () => Math.max(0.2, (from - net.now()) / 1000) }));
}
function hear(m) {
  if (m.t === 'start' && !net.hosting() && Number.isFinite(m.seed) && Number.isFinite(m.at)) fight(m);
  else if (m.t === 'score') duel.them = number(m.v);
  else if (m.t === 'stone' && plan?.mode === 'duel' && !round.over) { round.pelt(m.n === 2 ? 2 : 1); shout(m.n === 2 ? 'Two stones from them' : 'Stone from them'); }
  else if (m.t === 'end') { duel.them = duel.result = number(m.v); verdict(); }
  else if (m.t === 'again') { duel.they = true; rematch(); }
  else if (m.t === 'bye') { net.leave(); attract(); pair('The other player left.'); }
}
function duelOver(r) { duel.over = r.score; net.send({ t: 'end', v: r.score }); clearTimeout(duelOver.t); duelOver.t = setTimeout(() => { if (duel.over !== null && duel.result === null && round === r) { duel.result = duel.them; verdict(); } }, 6000); }
// Both scores are in: who won? The first call with both counts it.
function verdict() {
  if (duel.over === null || plan?.mode !== 'duel') return; const a = duel.over, b = duel.result, T = save.tally;
  if (b !== null && !duel.counted) { duel.counted = true; T.duels++; if (a > b) { T.won++; duel.mine++; } else if (b > a) duel.theirs++; keep(); }
  if (!duel.shown) return; $('dTitle').textContent = b === null ? 'Time' : a > b ? 'You win' : b > a ? 'They win' : 'A draw'; $('dBest').textContent = b === null ? 'Waiting for their score' : `Them ${PLURAL(b)}`;
  if (duel.mine + duel.theirs) $('dNew').textContent = `You ${duel.mine}, them ${duel.theirs}`; $('next').textContent = duel.me ? 'Waiting for them' : 'Rematch'; $('retry').style.display = 'none'; $('next').onclick = tap(() => { if (!duel.me && duel.result !== null) { duel.me = true; net.send({ t: 'again' }); rematch(); } });
}
function rematch() { if (duel.me && duel.they) { if (net.hosting()) deal(); return; } if (at !== 'done') return; $('next').textContent = duel.me ? 'Waiting for them' : 'Rematch'; if (duel.they) $('dBest').textContent += '. They want a rematch'; }
const GO = { home, journey, next: () => begin(() => levelPlan(LEVELS[nextLevel()])), blades, book, awards, duel: () => pair(), daily: () => begin(() => dailyPlan(today())), endless: () => begin(() => endlessPlan(Math.floor(Math.random() * 1e9))), banquet: () => begin(() => banquetPlan(Math.floor(Math.random() * 1e9))), sixty: () => begin(() => sixtyPlan(Math.floor(Math.random() * 1e9))), calm: () => begin(() => calmPlan(Math.floor(Math.random() * 1e9))) };
document.querySelectorAll('[data-go]').forEach(b => { b.onclick = tap(GO[b.dataset.go]); });
const switches = [...document.querySelectorAll('[data-set]')]; switches.forEach(b => { const k = b.dataset.set, set = () => { for (const o of switches) if (o.dataset.set === k) o.setAttribute('aria-pressed', save[k]); if (k !== 'buzz') S.setOn(k, save[k]); }; if (k === 'buzz' && !navigator.vibrate) b.remove(); set(); b.onclick = tap(() => { save[k] = !save[k]; set(); keep(); if (k === 'buzz') buzz(20); }); });
for (const b of document.querySelectorAll('.look')) { b.textContent = LOOKS[save.look]; b.onclick = tap(async () => { save.look = { auto: 'best', best: 'smooth', smooth: 'auto' }[save.look]; for (const o of document.querySelectorAll('.look')) o.textContent = LOOKS[save.look]; keep(); stage.level = detail(); stage.resize(); pace = fresh(); }); }
$('retry').onclick = $('again').onclick = tap(() => begin(start)); $('leave').onclick = tap(() => leave());
const leave = () => { bank(); if (plan.level) { attract(); journey(); } else home(); };
// Coming back from a pause counts down first, so nothing falls while your finger is still on the button.
let count = 0; const COUNT = 1.8, resume = () => { show('play'); if (plan.mode !== 'duel') count = COUNT; };
// A duel's clock is shared, so it runs on behind the pause screen.
const pause = () => { if (at === 'play' && !round.over) { $('again').style.display = plan.mode === 'duel' ? 'none' : ''; if (plan.calm) { round.end(true); return; } round.up(); count = 0; const l = plan.level; $('pGoal').textContent = l ? goalText(l.goal) : NAME[plan.mode]; $('pHint').textContent = plan.mode === 'duel' ? 'The clock is still running' : l?.hint || ''; bank(); show('paused'); } }; $('pause').onclick = tap(pause); $('resume').onclick = tap(resume);
document.addEventListener('visibilitychange', () => { if (document.hidden) bank(); if (document.hidden && at === 'play' && !plan.calm && plan.mode !== 'duel') pause(); });
addEventListener('keydown', e => { if (e.key === 'Escape') { if (at === 'play') pause(); else if (at === 'paused') resume(); } });

// ---- words that float up from a cut ----
let under = null;   // what the next bonus is written below
$('share').onclick = tap(async () => {
  const d = new Date(Math.floor(plan.day / 1e4), Math.floor(plan.day / 100) % 100 - 1, plan.day % 100).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }), text = `Pith, ${d}: I scored ${PLURAL(round.score)}. Same fruit for everyone today. ${location.origin}${location.pathname}`;
  try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); $('share').textContent = 'Copied'; setTimeout(() => { $('share').textContent = 'Share score'; }, 1500); } } catch {}   // closing the share sheet is not an error
});
const pops = [], px = (x, y) => { const [a, b] = stage.toScreen(x, y); return [(a * 0.5 + 0.5) * innerWidth, (0.5 - b * 0.5) * innerHeight]; };
let shot = null, lastClose = -9; const aside = b => b.y > stage.H * 0.2 ? b.y - b.r - 1.2 : b.y + b.r + 1.2;   // words go beside the fruit, never over the cut
function pop(text, x, y, cls = '', life = 0.9) { if (pops.length > 9) pops.shift().el.remove(); const el = document.createElement('div'); el.className = cls; const [big, small] = text.split('|'); el.textContent = big; if (small) { const s = document.createElement('small'); s.textContent = small; el.append(s); } $('pops').append(el); const p = px(x, y), w = el.offsetWidth / 2 + 8; for (const o of pops) if (Math.abs(o.y - p[1]) < 38 && Math.abs(o.x - p[0]) < 120) p[1] -= 40; pops.push({ el, x: Math.max(w, Math.min(innerWidth - w, p[0])), y: Math.max(plan.want && !round.big ? 205 : 130, p[1]), t: 0, life }); }
function stepPops(dt) { for (const p of pops.slice()) { p.t += dt; const u = p.t / p.life; if (u >= 1) { p.el.remove(); pops.splice(pops.indexOf(p), 1); continue; } const s = u < 0.12 ? 0.6 + u / 0.12 * 0.5 : 1.1 - Math.min(0.1, (u - 0.12) * 0.6); p.el.style.transform = `translate(${p.x}px,${p.y - u * 46}px) translate(-50%,-50%) scale(${s})`; p.el.style.opacity = u > 0.65 ? (1 - u) / 0.35 : 1; } }
function shout(text) { const e = $('shout'); e.textContent = text; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }

// ---- the Centrepiece ----
function centrepiece(name, d) {
  if (name === 'bigRise') { $('order').classList.remove('on'); stage.spot = true; if (d.order) S.fx.count(1); else { S.fx.rise(); shout('The Centrepiece'); } }
  if (name === 'bigReady' && (!d.order || round.waves < 2)) shout('Cut it open');
  if (name === 'bigOpen') { $('shout').classList.remove('on'); stage.cut(d); hold = 0.12; stage.punch = 0.05; stage.shake = 0.7; stage.ripple(0, d.b.y, 1); LIGHT.uFlash.value = 0.4; buzz([40, 30, 20]); S.fx.cut({ ...d, piece: false, combo: 1 }, 0); }
  if (name === 'bigFace') { if (!d.order) { shout('Now slice it evenly'); S.fx.special(); } }
  if (name === 'bigSlice') { stage.cut({ ...d, b: { ...d.b, piece: true } }); hold = 0.06; stage.punch = 0.035; stage.shake = Math.max(stage.shake, 0.35); buzz([22, 16, 12]); S.fx.cut({ ...d, piece: false, clean: false, combo: d.big.cuts.length + 1 }, 0); S.fx.count(d.big.cuts.length); }
  if (name === 'bigMiss') { S.fx.swish(0, 30); shout('Through the middle'); }
  if (name === 'bigServed' && d.order) { stage.bloom(d); stage.ripple(0, d.y, 0.9); hold = 0.06; const Y = stage.H * 0.3, e = `${Math.round(d.even * 100)}% even`; if (d.ok) { stage.shake = 0.35; S.fx.serve(d.n, d.even); buzz([24, 30, 24]); pop(d.even >= 0.93 ? 'Perfect plate' : 'Served', 0, Y, 'combo', 1.4); pop(`${e} +${PLURAL(d.got)}`, 0, Y - 0.7, 'special', 1.4); } else { stage.shake = 0.8; stage.last.uniforms.hurt.value = 0.8; S.fx.drop(); buzz([55, 40, 70]); pop(d.n === d.order ? 'Too uneven' : `They asked for ${d.order}`, 0, Y, 'bad big', 1.6); pop(d.n === d.order ? e : `You cut ${d.n || 'none'}`, 0, Y - 0.7, 'special', 1.6); } }
  else if (name === 'bigServed') { if (d.n) { stage.bloom(d); stage.ripple(0, d.y, 1.3); stage.shake = 0.6; hold = 0.1; S.fx.serve(d.n, d.even); buzz([30, 40, 30, 40, 60]); pop(`${d.n} slices`, 0, stage.H * 0.3, 'combo', 2.3); pop(`${Math.round(d.even * 100)}% even +${PLURAL(d.got)}`, 0, stage.H * 0.3 - 0.7, 'special', 2.3); } }
  if (name === 'bigServed') save.carved = true;
  if (name === 'bigGone') stage.spot = plan.mode === 'banquet';
}
// ---- what the round tells us ----
function happen(name, d) {
  const film = plan.mode === 'film', X = o => o.x / stage.halfW;
  if (name === 'cut') {
    stage.cut(d); (cutter || stage.blade).tint.set(FRUIT[d.b.k].drop); if (film) { if (fingers.size) { S.fx.cut(d, X(d.b)); buzz(18); hold = 0.05; stage.punch = 0.02; } return; }
    ghost(false); S.fx.cut(d, X(d.b)); const even = Math.round(d.even * 100); if (!d.piece && !d.wrong) { const k = save.book[d.b.k] ||= { n: 0, even: 0 }; k.n++; k.even = Math.max(k.even, even); }
    if (!d.piece) { hold = Math.max(hold, (d.clean ? 0.075 : 0.045) + d.b.r * 0.022); buzz(d.clean ? [24, 18, 14] : 14 + Math.round(d.b.r * 9)); stage.punch = Math.max(stage.punch, d.b.r * (d.clean ? 0.034 : 0.02));
      if (d.even > 0.9 && d.combo === 1 && !calmMotion && !round.bodies.some(b => !b.piece && b.k !== 'stone') && plan.mode !== 'sixty' && round.slow <= 0 && now() - lastClose > 9 && !round.last?.armed) { lastClose = now(); shot = { t: 0, even: Math.round(d.even * 100) }; stage.close.x = d.b.x; stage.close.y = d.b.y; } if (d.b.k === 'watermelon') stage.shake = Math.max(stage.shake, 0.45); }
    if (d.again) { hold = Math.max(hold, 0.04 + d.b.r * 0.015); buzz([12, 14, 12]); stage.punch = Math.max(stage.punch, d.b.r * 0.02); }   // turning back to quarter it lands like a cut of its own
    if (d.clean && !calmMotion) { LIGHT.uFlash.value = 0.28; }
    if (d.wrong) pop('Not ordered', d.b.x, d.b.y, 'bad'); else if (!d.piece) { const g = plan.goal?.kind, extra = g === 'wheel' && d.wheel ? 'Wheel' : g === 'long' && d.long ? 'Lengthwise' : ''; pop(d.clean ? `${d.got}|${extra || (d.cheek ? 'Cheek' : even >= PERFECT ? `Perfect, ${even}%` : 'Clean half')}` : extra ? `${d.got}|${extra}` : String(d.got), d.b.x, aside(d.b), even >= PERFECT && d.clean ? 'clean perfect' : d.clean || extra ? 'clean' : ''); }
  }
  if (name === 'crack') { stage.slits.add(d); stage.bits.burst(d.ice ? { ...d, b: { ...d.b, k: 'ice' } } : d, d.ice ? 1 : 0.6); if (!film) { if (d.ice) S.fx.ice(X(d.b)); else S.fx.crack(X(d.b)); hold = 0.05; buzz(30); stage.shake = Math.max(stage.shake, 0.4); pop(d.ice ? 'Ice broken' : 'Cracked', d.b.x, aside(d.b)); } }
  if (film) return;
  if (name.startsWith('big')) centrepiece(name, d);
  if (name === 'launch' && d.k === 'stone') S.fx.warn(X(d));
  if (name === 'combo' && plan.mode === 'duel') { net.send({ t: 'stone', n: d.n > 4 ? 2 : 1 }); shout(d.n > 4 ? 'Two stones thrown' : 'Stone thrown'); }
  if (name === 'combo') { for (const p of pops) p.el.remove(); pops.length = 0; pop(`+${d.got}|${d.n} in one`, d.x, d.y > -stage.H * 0.05 ? d.y - 2.8 : d.y + 2.8, `combo n${Math.min(6, d.n)}`, 1.3); stage.ripple(d.x, d.y, 0.5 + d.n * 0.14); if (d.n > 3) { hold = Math.max(hold, 0.07); stage.punch = Math.max(stage.punch, 0.012 * d.n); } S.fx.combo(d.n); buzz([14, 30, 14]); stage.shake = Math.max(stage.shake, 0.25 + d.n * 0.06); under = pops[0]; }   // the total replaces the separate cuts
  if (name === 'special') { pop(`${d.name} +${d.got}`, d.x, d.name === 'Quarters' ? d.y - (d.y > stage.H * 0.2 ? 4 : 2.8) : d.y + 0.2, 'special', 1.5); const p = pops.at(-1); if (under && pops.includes(under) && under.t < 0.1) { p.y = under.y + under.el.offsetHeight / 2 + p.el.offsetHeight / 2 + 4; under = p; } S.fx.special(); }
  if (name === 'stone') { S.fx.stone(X(d)); buzz([55, 40, 90]); stage.shake = 1; stage.ripple(d.x, d.y, 1); stage.last.uniforms.hurt.value = 1; hold = 0.09; pop(plan.clock ? '-30' : 'Stone', d.x, d.y, 'bad'); }
  if (name === 'drop') { if (!plan.calm) S.fx.drop(); if (!d.free) { stage.last.uniforms.hurt.value = 0.6; pop('Dropped', d.b.x, -stage.H * 0.42, 'bad'); buzz(35); } }
  if (name === 'mend') { S.fx.mend(); shout('Edge mended'); }
  if (name === 'times') { S.fx.times(d); shout(`Streak × ${d}`); }
  if (name === 'slow') { stage.slow = true; S.fx.slow(true); shout('Slow film'); } if (name === 'slowEnd') { stage.slow = false; S.fx.slow(false); }
  if (name === 'last') shout('Last shot'); if (name === 'hang') { S.fx.hang(true); stage.slow = true; } if (name === 'hangEnd') { S.fx.hang(false); stage.slow = round.slow > 0; }
  if (name === 'place') { stage.place(d.id); S.setPlace(d.id); plan.lamp = d.lamp; shout(d.name); }
  if (name === 'tick') S.fx.tick(); if (name === 'over') { hud(); finish(d); }
}
const shown = {}; const put = (id, v) => { if (shown[id] !== v) { shown[id] = v; $(id).textContent = v; } };
function hud() {
  const r = round; put('score', PLURAL(r.score)); const E = $('edges'); while (E.children.length < r.full) E.append(document.createElement('i')); while (E.children.length > Math.max(3, r.full)) E.lastChild.remove(); [...E.children].forEach((e, i) => e.classList.toggle('off', i >= r.edges)); { const B = r.big, face = B?.phase === 'carve'; put('clock', plan.clock ? String(Math.ceil(r.clock)) : face ? String(Math.max(0, Math.ceil(B.left))) : ''); $('clock').classList.toggle('low', face ? B.left < 2 : r.clock < 6); put('slices', B?.order && B.phase !== 'served' && B.phase !== 'gone' ? (face && B.cuts.length ? `${B.cuts.length * 2} of ${B.order} slices` : `${B.order} slices, please`) : face && B.cuts.length ? `${B.cuts.length * 2} slices` : ''); if (plan.mode === 'banquet') put('goal', r.served ? `${r.served} served` : 'First guest'); }
  $('way').style.display = plan.total ? 'block' : ''; if (plan.total) $('way').firstChild.style.transform = `scaleX(${Math.min(1, r.waves / plan.total)})`;
  if (plan.mode === 'duel') { const a = Math.max(0, r.score), b = Math.max(0, duel.them); $('way').style.display = 'block'; $('way').firstChild.style.transform = `scaleX(${a + b ? a / (a + b) : 0.5})`; put('goal', `Them ${PLURAL(duel.them)}`); $('goal').classList.toggle('met', a > b); if (!r.over && r.score !== duel.sent && now() - duel.sentAt > 0.2) { duel.sent = r.score; duel.sentAt = now(); net.send({ t: 'score', v: r.score }); } }   // how far through the level
  if (plan.goal) { const [g, n] = r.progress(), met = g >= n, two = plan.level?.stars; put('goal', met ? (!two ? 'Goal met' : r.score < two[0] ? `Second star at ${PLURAL(two[0])}` : r.score < two[1] ? `Third star at ${PLURAL(two[1])}` : 'Three stars') : plan.goal.kind === 'score' ? goalText(plan.goal) : plan.goal.combo ? `${plan.goal.combo} in one swipe: ${g} of ${n}` : `${goalText(plan.goal).replace(/^\d+ /, '').replace(/^./, c => c.toUpperCase())}: ${g} of ${n}`); $('goal').classList.toggle('met', met); if (met && !passed) { passed = true; S.fx.mend(); shout('Goal met'); } } else if (plan.mode !== 'duel' && plan.mode !== 'banquet') put('goal', plan.mode === 'endless' ? (before ? (r.score > before ? 'New best' : `Best ${PLURAL(before)}`) : '') : '');
  $('streak').classList.toggle('on', r.times > 1 || r.ring > 0.02 || r.slow > 0); put0($('streak').firstElementChild, r.times > 1 ? `×${r.times}` : ''); $('ring').style.strokeDashoffset = 1 - (r.slow > 0 ? r.slow / 3 : r.ring);
  if (plan.want && r.want !== lastWant) { lastWant = r.want; const o = $('order'); put0(o.querySelector('b'), FRUIT[lastWant].name); picture(lastWant); o.classList.remove('new'); void o.offsetWidth; o.classList.add('new'); S.fx.tick(); }
}
const put0 = (e, v) => { if (e.textContent !== v) e.textContent = v; };
// A small photo of the ordered fruit, taken with the game's own camera.
const photos = {}; function picture(k) { const c = $('order').querySelector('canvas'), p = photos[k]; if (p) { c.replaceWith(p); } }
async function photograph(kinds) { const { Piece } = await import('./fruit.js'); for (const k of kinds) { const p = Piece.take(k); p.set([], 1); p.place([0, 0, 0], [0.18, 0.1, -0.12, 0.97], stage.H * 0.13); stage.scene.add(p.group); stage.frame(0, 0, 0, 0); p.free(); const c = document.createElement('canvas'), v = $('view'), s = v.height * 0.32; c.width = c.height = 300; c.getContext('2d').drawImage(v, (v.width - s) / 2, (v.height - s) / 2, s, s, 0, 0, 300, 300); c.style.borderRadius = '7px'; photos[k] = c; } }

// ---- touch ----
// Every finger cuts, each with its own path and blade trail. `cutter` is the trail of the finger whose move is being worked out.
const fingers = new Map(); let lastSwish = 0, cutter = null; const view = $('view');
const world = e => stage.toWorld(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), live = () => at === 'play' || at === 'home';
const lift = id => { const f = fingers.get(id); if (!f) return; fingers.delete(id); f.blade.held = false; round.up(id); };
view.addEventListener('pointerdown', e => {
  S.unlock(); if (!live()) return; if (e.isPrimary) for (const [id, f] of [...fingers]) if (f.type === e.pointerType) lift(id);   // the first finger of a new touch: any left over from before were lost
  lift(e.pointerId); const blade = stage.draw(); if (!blade) return; try { view.setPointerCapture(e.pointerId); } catch {}
  const [x, y] = world(e); fingers.set(e.pointerId, { type: e.pointerType, blade, swish: 0, path: [[x, y, e.timeStamp / 1000]] }); round.down(e.pointerId);   // the fruit behind the menu can be cut too
});
view.addEventListener('pointermove', e => {
  const f = fingers.get(e.pointerId); if (!f || !live()) return; const { path, blade } = f; if (at === 'home') played = now(); if (!round.strokes.has(e.pointerId)) round.down(e.pointerId);   // still down from before a pause
  const all = e.getCoalescedEvents?.() || []; for (const m of all.length ? all : [e]) {
    const [x, y] = world(m), t = m.timeStamp / 1000, [lx, ly] = path[path.length - 1]; if (Math.hypot(x - lx, y - ly) < 0.03) continue; path.push([x, y, t]); while (path.length > 2 && (t - path[0][2] > 0.06 || path.length > 14)) path.shift();
    const a = path[0], dx = x - a[0], dy = y - a[1], l = Math.hypot(dx, dy), speed = l / Math.max(0.008, t - a[2]); blade.add(x, y, now()); if (l < 0.18 || speed < (round.big ? 1 : 3.5) || count > 0) continue;   // a giant fruit may be cut slowly and with care
    if (speed > 14 && now() - f.swish > 0.22 && now() - lastSwish > 0.06) { lastSwish = f.swish = now(); S.fx.swish(x / stage.halfW, speed); } cutter = blade; round.move(lx, ly, x, y, { x: dx / l, y: dy / l, speed }, e.pointerId); cutter = null;
  }
});
for (const n of ['pointerup', 'pointercancel']) view.addEventListener(n, e => lift(e.pointerId));
view.addEventListener('contextmenu', e => e.preventDefault());

// ---- the loop ----
let was = 0; const fresh = () => ({ frames: 0, spent: 0, bad: 0, from: null, held: false }); let pace = fresh();
function frame(dt) {
  const t = now(); let sim = at === 'paused' && plan.mode !== 'duel' ? 0 : dt; if (count > 0 && at === 'play') { const n = Math.ceil(count / COUNT * 3); if (count === COUNT || n !== Math.ceil((count + dt) / COUNT * 3)) { shout(String(n)); S.fx.tick(); } count -= dt; sim = 0; }
  if (hold > 0) { hold -= dt; sim *= 0.05; }
  else if (shot && sim) { shot.t += dt; const u = shot.t / 0.95; stage.close.k = u >= 1 ? 0 : Math.sin(Math.min(1, u * 2.4) * Math.PI / 2) * (u < 0.62 ? 1 : 0.5 + 0.5 * Math.cos((u - 0.62) / 0.38 * Math.PI)); sim *= u < 0.62 ? 0.2 : 0.2 + 0.8 * (u - 0.62) / 0.38; if (u >= 1) shot = null; }   // the close-up
  if (sim && !round.over) { round.step(sim); if (plan.mode === 'film') film(); } const rate = round.over ? 1 : round.rate || 1; if (round.over && sim) coast(sim);
  const L = LIGHT.uLamp.value, want = at === 'play' && plan.lamp ? 1 : 0; L.w += (want - L.w) * Math.min(1, dt * 1.6); L.x = Math.sin(round.t * 0.55) * stage.playW * 0.7; L.y = stage.H * (0.06 + 0.17 * Math.sin(round.t * 0.83)); L.z = Math.max(3.1, stage.playW * 1.25);
  if (sim) for (const b of round.bodies) if (b.piece) stage.juice.drip(b, sim * rate);
  stage.sync(round.bodies, sim * rate, b => at === 'play' || at === 'paused' ? round.guide(b) : null); { const B = round.big; if (at === 'play' && B?.phase === 'carve' && B.cuts.length && (B.order ? round.waves < 5 : !save.carved)) { const n = B.order / 2 || 4, a = B.cuts[0]; stage.marks.rim(0, B.y, B.r, Array.from({ length: n }, (_, i) => a + i * Math.PI / n).filter(x => !B.cuts.some(c => Math.abs(Math.sin(x - c)) < 0.14))); } }   // help with the first few
  stage.frame(dt, sim * rate, round.gravity, t); if (shot && !shot.taken && shot.t > 0.42 && at === 'play') { shot.taken = true; if (!best || shot.even >= best.even) photo(shot.even); } stepPops(at === 'paused' ? 0 : dt);
  { const B = round.big; if (at === 'play' && B?.phase === 'served' && B.n > 2 && !B.taken && B.t > 0.75) { B.taken = true; stage.close.x = 0; stage.close.y = B.y; photo(Math.round(B.even * 100), `${B.n} slices, ${Math.round(B.even * 100)}% even`); } }
  if (teach && at === 'play') { const b = round.bodies.find(b => !b.piece && b.y > -stage.H * 0.25), g = $('ghost'); g.classList.toggle('on', !!b); if (b) { const p = px(b.x, b.y); g.style.left = `${p[0]}px`; g.style.top = `${p[1]}px`; } } const B = round.big, tense = B && B.phase !== 'clear' && B.phase !== 'gone'; stage.heat = at === 'play' ? (round.times - 1) / 3 : 0; if (at === 'play') { hud(); S.setMood(tense ? 3 : round.times - 1); }
}
// After the last cut the pieces keep falling.
function coast(dt) { const r = round; r.over = false; const keepWait = r.finished; r.finished = true; r.queue = []; const on = r.on, end = r.end, clock = r.clock, drop = r.dropped; r.on = () => {}; r.end = () => {}; r.dropped = () => {}; r.clock = 0; r.step(dt); r.on = on; r.end = end; r.dropped = drop; r.clock = clock; r.finished = keepWait; r.over = true; }
let played = -9;   // when the player last cut something on the menu; the film leaves the fruit to them for a while
function film() { if (now() - played < 5) return; for (const b of round.bodies.slice()) if (!b.piece && b.vy < round.gravity * 0.12) { const a = -0.5 + (b.id % 5) * 0.35, d = { x: Math.cos(a), y: Math.sin(a), speed: 12 }; round.down(); round.move(b.x - d.x * 2, b.y - d.y * 2, b.x, b.y, d); round.up(); } }
function loop(ms) {
  requestAnimationFrame(loop); const real = (ms - was) / 1000 || 0.016; was = ms; frame(Math.min(0.05, real)); judge(real);
}
// Once a second, see how many pictures a second we manage, and draw less finely if it is too few.
function judge(real) {
  const p = pace; if (document.hidden || at === 'load' || real > 0.7 || p.held || save.look !== 'auto') { p.frames = p.spent = 0; return; }
  p.frames++; p.spent += real; if (p.spent < 1) return; const fps = p.frames / p.spent; p.frames = p.spent = 0;
  if (fps >= 47) { p.bad = 0; p.from = null; return; } p.bad++; if (p.bad < (fps < 36 ? 2 : 3)) return; p.bad = 0;
  // Two steps down and no faster: something else sets the pace, such as a battery saver, so give the detail back.
  if (p.from && stage.level - p.from.level >= 2 && fps < p.from.fps * 1.08) { stage.level = p.from.level; p.held = true; } else if (stage.level < DETAIL.length - 1) { p.from ||= { level: stage.level, fps }; stage.level = Math.min(DETAIL.length - 1, stage.level + (fps < 36 ? 2 : 1)); } else { p.held = true; return; }
  stage.resize(); settle(stage.level);
}
addEventListener('resize', () => { stage.resize(); if (round) { round.W = stage.playW; round.H = stage.H; } });

(async () => {
  stage.place('slate', true); document.fonts?.load("800 20px 'Sofia XC'"); await stage.warm(Object.keys(FRUIT), p => { $('bar').firstChild.style.width = `${p * 100}%`; }); await photograph(NAMES); if (save.look === 'auto' && !measured()) { $('loadText').textContent = 'Setting the lights'; settle(await stage.choose()); } wear(); home(); if (net.invited) { pair(); net.accept(); }
  if (new URLSearchParams(location.search).has('debug')) { window.__p = { stage, get round() { return round; }, get at() { return at; }, begin, book, awards, duel, net, happen, judge, get pace() { return pace; }, resume, pause, bank, LEVELS, levelPlan, endlessPlan, dailyPlan, home, frame, show, save, LIGHT, S, loopOff: false }; if (new URLSearchParams(location.search).get('debug') === 'still') return; }
  requestAnimationFrame(loop);
})();
