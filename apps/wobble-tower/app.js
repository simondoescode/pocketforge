import { STEP, Tower } from './sim.js';
import { ITEMS, TYPES } from './items.js';
import { Match, RULES } from './rules.js';
import { Stage, outline } from './stage.js';
import { Hand } from './hand.js';
import { PLAYER, itemIcon } from './look.js';

const $ = id => document.getElementById(id), body = document.body, params = new URLSearchParams(location.search), KEY = 'wobble-tower';
const el = (tag, cls = '', html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
const esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), plural = (n, w) => `${n} ${w}${Math.abs(n) === 1 ? '' : 's'}`;
const save = { names: ['Player 1', 'Player 2', 'Player 3', 'Player 4'], many: 2, game: null };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY))); } catch { /* a new player */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* storage is off */ } };

$('home').querySelector('h1').innerHTML = ['WOBBLE', 'TOWER'].map(w => [...w].map((c, i) => `<span style="transform:rotate(${[-6, 5, -3, 7, -5, 4][i]}deg) translateY(${[0, 4, -3, 3, -2, 2][i]}%)">${c}</span>`).join('')).join('<br>');
const stage = new Stage($('view')); stage.addPlain(); addEventListener('resize', () => stage.resize());

// ---- the game being shown ---------------------------------------------------------------------
let M = null, screen = 'home', acc = 0, was = new Map(), tick = 0;
const S = () => M?.S, actor = () => S().who;                                // one phone goes round, so whoever's turn it is acts
const act = (m, i = actor()) => { M?.input(i, m); };
const hand = new Hand($('view'), stage, { moved() { land(); }, tap() {}, wipe() {} });
hand.high = () => M.T.top() + 3.4;
function land() { const h = hand.item; if (!h || !M) return; const l = M.T.below(h.kind, h.x, h.y, h.a); h.land = l.y; h.ok = l.ok; act({ k: 'aim', x: h.x, y: h.y, a: h.a }); }
function drop() { const h = hand.item; if (h && S()?.phase === 'place' && !M.locked()) act({ k: 'drop', x: h.x, y: h.y, a: hand.goal }); }

// ---- screens ----------------------------------------------------------------------------------
function show(at) { screen = at; body.dataset.at = at; if (at === 'home') { $('goBack').hidden = !save.game; } }
const text = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; }, hide = (id, h) => { const e = $(id); if (e.hidden !== h) e.hidden = h; };
function pop(t, ms = 1000) { const e = $('say'); e.textContent = t; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); clearTimeout(pop.t); pop.t = setTimeout(() => { e.textContent = ''; }, ms); }

function people() {
  const box = $('people'); box.innerHTML = '';
  for (let i = 0; i < save.many; i++) {
    const row = el('div', 'who', `<i style="background:${PLAYER[i].c}"></i><input maxlength="12" autocomplete="off" spellcheck="false" enterkeyhint="done" aria-label="Name of player ${i + 1}" value="${esc(save.names[i])}">`), box2 = row.querySelector('input');
    box2.onfocus = () => box2.select(); box2.onkeydown = e => { if (e.key === 'Enter') box2.blur(); }; box2.onchange = () => { save.names[i] = box2.value.trim() || `Player ${i + 1}`; box2.value = save.names[i]; keep(); };
    if (save.many > 2) { const x = el('button', 'x', '✕'); x.type = 'button'; x.ariaLabel = `Remove ${save.names[i]}`; x.onclick = () => { save.names.push(save.names.splice(i, 1)[0]); save.many--; keep(); people(); }; row.append(x); } box.append(row);
  }
  $('addOne').hidden = save.many > 3;
}
$('goPass').onclick = () => { people(); show('setup'); };
$('addOne').onclick = () => { save.many++; keep(); people(); };
$('start').onclick = () => begin(new Match({ players: save.names.slice(0, save.many).map((name, i) => ({ name, look: i })), mode: 'pass', sabotage: false }));
$('goBack').onclick = () => { try { begin(Match.load(save.game)); } catch { save.game = null; keep(); show('home'); } };
$('setupBack').onclick = $('howBack').onclick = () => show('home'); $('goHow').onclick = () => show('how');
function begin(m) { M = m; acc = 0; hand.let(); chips(true); show('play'); seen = ''; refresh(); }
function leave(forget) { M = null; hand.let(); if (forget) { save.game = null; keep(); } show('home'); }
$('pause').onclick = () => show('paused'); $('resume').onclick = () => show('play'); $('quit').onclick = () => leave(false); $('sQuit').onclick = () => leave(true);
$('next').onclick = () => { if (S().phase === 'final') begin(new Match({ players: S().players.map(({ name, look, bot }) => ({ name, look, bot })), mode: M.mode, sabotage: M.sabotage })); else { act({ k: 'next' }); show('play'); } };
$('readyGo').onclick = () => act({ k: 'go' }); $('turn').onclick = () => hand.turn(); $('drop').onclick = drop;
addEventListener('keydown', e => { if (e.key === ' ' && screen === 'play' && hand.item) { e.preventDefault(); drop(); } });
window.pfBack = { deep: () => screen !== 'home', go: () => ({ play: () => $('pause').click(), paused: () => $('resume').click(), scores: () => leave(S().phase === 'final') }[screen] || (() => show('home')))() };

// ---- what's on screen while playing -------------------------------------------------------------
let seen = '';
function chips(fresh) {
  const box = $('chips'), P = S().players, sum = p => p.total + (S().over ? 0 : p.pts); if (fresh || box.children.length !== P.length) box.replaceChildren(...P.map(p => { const c = el('div', 'chip', `<b></b><span class="pts"></span><span class="tok"></span>`); c.style.setProperty('--p', PLAYER[p.look].c); c.style.setProperty('--pt', PLAYER[p.look].t); return c; }));
  P.forEach((p, i) => { const c = box.children[i], key = [p.name, sum(p), p.tokens, S().who === i, p.away].join(); if (c.dataset.key === key) return; c.dataset.key = key; c.children[0].textContent = p.name; c.children[1].textContent = sum(p); c.children[2].innerHTML = '<i></i>'.repeat(M.sabotage ? p.tokens : 0); c.classList.toggle('on', S().who === i); c.classList.toggle('away', !!p.away); });
}
const row = (d, n) => `<img src="${itemIcon(d.id)}" alt=""><b>${d.name}</b><span class="worth">${plural(d.points, 'point')}${d.tokens && M.sabotage ? `<br>${plural(d.tokens, 'token')}` : ''}</span><small>${d.hint}</small>`;
function phase() {                                                         // once, whenever the game moves on
  const s = S(), p = s.players[s.who], c = PLAYER[p.look];
  body.style.setProperty('--me', c.c); body.style.setProperty('--med', c.d); body.style.setProperty('--met', c.t);
  for (const [id, on] of [['ready', s.phase === 'ready'], ['pick', s.phase === 'pick'], ['place', s.phase === 'place' || s.phase === 'pick' && false], ['tape', s.phase === 'crash' || s.phase === 'van']]) hide(id, !on);
  if (s.phase !== 'place') hand.let();
  if (s.phase === 'ready') {
    text('readyRound', s.count ? `Item ${s.count + 1} of ${RULES.items}` : `Round ${s.round} of ${RULES.rounds}`); text('readyName', M.mode === 'pass' ? `Pass the phone to ${p.name}` : `${p.name}’s turn`);
    text('readyMore', s.gift ? 'You’re in last place, so here’s a free token.' : ''); hide('readyMore', !(s.gift && M.sabotage)); text('readyGo', 'I’ve got it'); save.game = M.save(); keep();
  }
  if (s.phase === 'pick') $('offers').replaceChildren(...s.offer.map((k, n) => { const b = el('button', 'offer', row(ITEMS[k])); b.type = 'button'; b.dataset.type = TYPES[ITEMS[k].type]; b.onclick = () => act({ k: 'pick', n }); return b; }));
  if (s.phase === 'place') { hand.take(s.item.kind, s.item.x, s.item.y, s.item.a); land(); }
  if (s.phase === 'crash') { text('tapeBig', 'Timber!'); text('tapeSmall', `${p.name} loses ${plural(s.over.lost, 'point')}`); }
  if (s.phase === 'van') { text('tapeBig', 'The van’s here!'); text('tapeSmall', 'Everyone keeps their points'); }
  if (s.phase === 'scores' || s.phase === 'final') { save.game = s.phase === 'final' ? null : M.save(); keep(); scores(); show('scores'); }
}
function refresh() {
  const s = S(); if (!s) return; const key = [s.phase, s.round, s.who, s.count].join(); if (key !== seen) { seen = key; phase(); } if (!M) return;
  chips(); text('where', `Round ${s.round}, item ${Math.min(RULES.items, s.count + (['settle', 'bank', 'plot', 'crash', 'van'].includes(s.phase) ? 0 : 1))} of ${RULES.items}`);
  if (s.phase === 'pick') $('pickBar').style.transform = `scaleX(${1 - s.t / (RULES.pick * 60)})`;
  if (s.phase === 'place') {
    const d = ITEMS[s.item.as], left = Math.ceil(s.left / 60), locked = M.locked(); text('itemName', d.name); text('itemMore', plural(d.points, 'point') + (d.end ? `, or ${d.points * 2} on its end` : ''));
    $('drop').disabled = locked; text('dropWord', locked ? 'Locked' : 'Drop'); text('dropTime', `${left} s`); $('drop').classList.toggle('late', left <= 5);
  }
}
function scores() {
  const s = S(), end = s.phase === 'final', W = M.winners(), P = s.players, L = P.map((p, i) => i).sort((a, b) => P[b].total - P[a].total);
  text('sSub', end ? 'After three rounds' : `Round ${s.round} of ${RULES.rounds}`); text('sTitle', end ? W.length > 1 ? `${W.map(i => P[i].name).join(' and ')} share it` : `${P[W[0]].name} wins!` : s.over.how === 'van' ? 'The tower survived' : `${P[s.over.who].name} brought it down`);
  $('table').replaceChildren(...L.map(i => { const p = P[i], r = el('div', 'line', `<i style="background:${PLAYER[p.look].c}"></i><b>${esc(p.name)}</b><span>${s.over.how === 'collapse' && s.over.who === i ? 'lost it all' : `+${p.pts}`}</span><strong>${p.total}</strong>`); if (end && W.includes(i)) r.classList.add('won'); return r; }));
  text('next', end ? 'Play again' : s.round >= RULES.rounds ? 'See who won' : `Start round ${s.round + 1}`);
}
function happened(e) {
  if (e.k === 'hit') { stage.hit(e.a, e.force); stage.hit(e.b, e.force); if (e.force > 6) stage.shake = Math.min(0.14, stage.shake + e.force * 0.003); }
  if (e.k === 'bank') {
    const g = $('gain'); g.replaceChildren(); const L = e.v === 'slip' ? [[e.pts ? `${e.pts}` : 'No points', 'It fell off']] : [[`+${e.base}`, ITEMS[e.kind].name], ...(e.end ? [[`+${e.end}`, 'On its end']] : []), ...(e.height ? [['+1', 'New height']] : []), ...(e.tokens && M.sabotage ? [[`+${e.tokens}`, e.tokens > 1 ? 'Tokens' : 'Token']] : [])];
    L.forEach(([n, w], i) => { const q = el('div', e.v === 'slip' ? 'bad' : '', `<b>${n}</b> ${w}`); q.style.animationDelay = `${i * 0.16}s`; g.append(q); }); clearTimeout(happened.t); happened.t = setTimeout(() => g.replaceChildren(), 2100);
  }
}

// ---- time ---------------------------------------------------------------------------------------
const demo = { T: null, t: 0, n: 0 };                                        // the tower behind the first screen
const DEMO = [['sofa', 0, 0], ['washer', -0.5, 0], ['bathtub', 0.1, 0], ['mattress', 0.1, 0], ['piano', 0, 0], ['cat', 0.35, 0]];
function idle(dt) { if (!demo.T) { demo.T = new Tower(); demo.t = 0.6; demo.n = 0; } demo.t -= dt; if (demo.t < 0 && demo.n < DEMO.length) { const [k, x, a] = DEMO[demo.n++]; demo.T.release(k, x, demo.T.top() + 1.5, a); demo.t = 1.5; } return demo.T; }
function advance(T) {
  was = new Map(T.items.map(i => { const p = i.body.getPosition(); return [i.id, [p.x, p.y, i.body.getAngle()]]; }));
  if (M && T === M.T) { M.step(); const L = M.events.splice(0); L.forEach(happened); } else { T.step(); T.events.splice(0).forEach(e => { if (e.k === 'hit') happened(e); }); }
}
let last = 0;
function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; const playing = screen === 'play' && M, front = !M;
  let T = M ? M.T : idle(dt); if (playing || front) { acc += dt; while (acc >= STEP) { acc -= STEP; advance(T); T = M ? M.T : T; } if (playing) refresh(); T = M ? M.T : T; }
  hand.step(dt); const u = acc / STEP, list = T.items.map(i => { const p = i.body.getPosition(), a = i.body.getAngle(), w = was.get(i.id) || [p.x, p.y, a]; return { id: i.id, kind: i.kind, x: w[0] + (p.x - w[0]) * u, y: w[1] + (p.y - w[1]) * u, a: w[2] + (a - w[2]) * u, grease: i.grease }; });
  stage.sway += (T.lean() - stage.sway) * dt * 2; stage.hold(hand.item); stage.sync(list, dt); stage.frame(dt, T.top()); if (M && ++tick % 4 === 0) outline($('side'), list, hand.item, [stage.look - stage.tall / 2, stage.look + stage.tall / 2]);
}
show('home');
if (params.has('tune')) import('./tune.js').then(m => m.panel());
if (params.has('debug')) window.__w = { get M() { return M; }, stage, hand, drop, begin, Match };
requestAnimationFrame(loop);
