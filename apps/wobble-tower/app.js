import { STEP, Tower } from './sim.js';
import { ITEMS, TYPES } from './items.js';
import { CRASH, Match, RULES, SABOTAGE, TRICKS } from './rules.js';
import { Stage, outline } from './stage.js';
import { Hand } from './hand.js';
import { Fx } from './fx.js';
import { Tape } from './tape.js';
import { Crew, EXTRAS, HATS, OUTFITS, ROUND, TALL, Worker, fresh } from './workers.js';
import { PLAYER, itemIcon, trickIcon } from './look.js';

const $ = id => document.getElementById(id), body = document.body, params = new URLSearchParams(location.search), KEY = 'wobble-tower';
const el = (tag, cls = '', html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
const esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), plural = (n, w) => `${n} ${w}${Math.abs(n) === 1 ? '' : 's'}`;
const save = { names: ['Dot', 'Bert', 'Olga', 'Stan'], many: 2, game: null, looks: [0, 1, 2, 3].map(fresh) };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY))); } catch { /* a new player */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* storage is off */ } };

$('home').querySelector('h1').innerHTML = ['WOBBLE', 'TOWER'].map(w => [...w].map((c, i) => `<span style="transform:rotate(${[-6, 5, -3, 7, -5, 4][i]}deg) translateY(${[0, 4, -3, 3, -2, 2][i]}%)">${c}</span>`).join('')).join('<br>');
const stage = new Stage($('view')); stage.addPlain(); const fx = new Fx(stage), tape = new Tape(), crew = new Crew(stage); addEventListener('resize', () => stage.resize());

// ---- the game being shown ---------------------------------------------------------------------
let M = null, screen = 'home', acc = 0, was = new Map(), tick = 0;
const S = () => M?.S, actor = () => S().who;                                // one phone goes round, so whoever's turn it is acts
const act = (m, i = actor()) => { M?.input(i, m); };
const hand = new Hand($('view'), stage, { moved() { land(); }, 
  tap(x, y) { for (const [id, bx, by] of now?.birds || []) { const [sx, sy] = stage.toScreen(bx, by + 0.3); if (Math.hypot(sx - x, sy - y) < 64) { act({ k: 'shoo', id }); fx.burst(bx, by + 0.4, 5, { c: '#fff' }, 1.6); return; } } },
  wipe(x, y, d) { if (!fx.cloud) return; const [wx, wy] = stage.toWorld(x, y); fx.fan(wx, wy); act({ k: 'fan', by: d / stage.w * 0.55 }); } });
let now = null;                                                               // what is drawn: { items, birds, shoes }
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
    const row = el('div', 'who', `<button class="pic" type="button" aria-label="Dress up ${esc(save.names[i])}" style="--p:${PLAYER[save.looks[i].c].c}"><img src="${portrait(save.looks[i])}" alt=""></button><input maxlength="12" autocomplete="off" spellcheck="false" enterkeyhint="done" aria-label="Name of player ${i + 1}" value="${esc(save.names[i])}">`), box2 = row.querySelector('input');
    box2.onfocus = () => box2.select(); box2.onkeydown = e => { if (e.key === 'Enter') box2.blur(); }; box2.onchange = () => { save.names[i] = box2.value.trim() || ['Dot', 'Bert', 'Olga', 'Stan'][i]; box2.value = save.names[i]; keep(); };
    row.querySelector('.pic').onclick = () => dress(i);
    if (save.many > 2) { const x = el('button', 'x', '✕'); x.type = 'button'; x.ariaLabel = `Remove ${save.names[i]}`; x.onclick = () => { save.names.push(save.names.splice(i, 1)[0]); save.looks.push(save.looks.splice(i, 1)[0]); save.many--; keep(); people(); }; row.append(x); } box.append(row);
  }
  $('addOne').hidden = save.many > 3;
}
// A picture of a worker from the chest up. Made once for each look.
const pics = new Map();
function portrait(look, mood = 'calm') { const key = JSON.stringify(look) + mood; if (!pics.has(key)) { const w = new Worker(look); w.always = mood; w.pose = 'wave'; w.t = 0; for (let i = 0; i < 30; i++) w.step(0.03); pics.set(key, stage.snap(w.root, 200, 200, 1.72, 1.12 * w.spine, 0.12)); } return pics.get(key); }

// ---- dressing up ----
let model = null, dressing = 0;
const RAILS = [['hat', 'Hat', HATS], ['outfit', 'Outfit', OUTFITS], ['extra', 'Extra', EXTRAS], ['tall', 'Height', TALL], ['round', 'Shape', ROUND]];
function dress(i) {
  dressing = i; const L = save.looks[i]; if (model) stage.scene.remove(model.root); model = new Worker(L); model.root.position.set(0, 0, 0); stage.scene.add(model.root); model.play('wave', 2);
  $('dressName').textContent = save.names[i]; const free = c => !save.looks.slice(0, save.many).some((q, k) => k !== i && q.c === c);
  $('colours').replaceChildren(...PLAYER.map((p, c) => { const b = el('button', 'blob'); b.type = 'button'; b.style.background = p.c; b.setAttribute('aria-label', p.name); b.setAttribute('aria-pressed', L.c === c); b.onclick = () => { const other = save.looks.findIndex((q, k) => k !== i && q.c === c); if (other >= 0) save.looks[other] = { ...save.looks[other], c: L.c }; change({ c }); }; if (!free(c)) b.classList.add('taken'); return b; }));
  $('rails').replaceChildren(...RAILS.map(([k, name, list]) => { const r = el('div', 'rail', `<span>${name}</span><button type="button" aria-label="Previous ${name.toLowerCase()}">‹</button><b>${list[L[k]]}</b><button type="button" aria-label="Next ${name.toLowerCase()}">›</button>`), [a, b] = r.querySelectorAll('button'); a.onclick = () => change({ [k]: (L[k] + list.length - 1) % list.length }); b.onclick = () => change({ [k]: (L[k] + 1) % list.length }); return r; })); show('dress');
}
function change(more) { save.looks[dressing] = { ...save.looks[dressing], ...more }; keep(); dress(dressing); model.hit(0.6, Math.random() < 0.5 ? 1 : -1); }
function dressed() { if (model) stage.scene.remove(model.root); model = null; people(); show('setup'); }
$('dressDone').onclick = dressed; $('dressPoke').onclick = () => model?.play(['dance', 'faint', 'clap', 'wiggle'][Math.floor(Math.random() * 4)]);
$('goPass').onclick = () => { people(); show('setup'); };
$('addOne').onclick = () => { save.many++; keep(); people(); };
$('start').onclick = () => begin(new Match({ players: save.names.slice(0, save.many).map((name, i) => ({ name, look: save.looks[i] })), mode: 'pass' }));
$('goBack').onclick = () => { try { begin(Match.load(save.game)); } catch { leave(true); } };
$('setupBack').onclick = $('howBack').onclick = () => show('home'); $('goHow').onclick = () => { $('howTricks').innerHTML = TRICKS.map(k => `<div><img src="${trickIcon(k)}" alt=""><p><b>${SABOTAGE[k].name}</b>, ${plural(SABOTAGE[k].cost, 'token')}. ${SABOTAGE[k].what}. ${SABOTAGE[k].back}.</p></div>`).join(''); show('how'); };
function begin(m) { M = m; acc = 0; hand.let(); fx.clear(); tape.clear(); crew.set(S().players); chips(true); show('play'); seen = ''; refresh(); }
function leave(forget) { M = null; crew.clear(); fx.clear(); hand.let(); if (forget) { save.game = null; keep(); } show('home'); }
$('pause').onclick = () => show('paused'); $('resume').onclick = () => show('play'); $('quit').onclick = () => leave(false); $('sQuit').onclick = () => leave(true);
$('next').onclick = () => { if (S().phase === 'final') begin(new Match({ players: S().players.map(({ name, look, bot }) => ({ name, look, bot })), mode: M.mode, sabotage: M.sabotage })); else { act({ k: 'next' }); show('play'); } };
$('readyGo').onclick = () => act({ k: 'go' }); $('turn').onclick = () => hand.turn(); $('drop').onclick = drop;
addEventListener('keydown', e => { if (e.key === ' ' && screen === 'play' && hand.item) { e.preventDefault(); drop(); } });
window.pfBack = { deep: () => screen !== 'home', go: () => ({ play: () => $('pause').click(), paused: () => $('resume').click(), dress: dressed, scores: () => leave(S().phase === 'final') }[screen] || (() => show('home')))() };

// ---- what's on screen while playing -------------------------------------------------------------
let seen = '';
function chips(fresh) {
  const box = $('chips'), P = S().players, sum = p => p.total + (S().over ? 0 : p.pts); if (fresh || box.children.length !== P.length) box.replaceChildren(...P.map(p => { const c = el('div', 'chip', `<b></b><span class="pts"></span><span class="tok"></span>`); c.style.setProperty('--p', PLAYER[p.look.c].c); c.style.setProperty('--pt', PLAYER[p.look.c].t); return c; }));
  P.forEach((p, i) => { const c = box.children[i], key = [p.name, sum(p), p.tokens, S().who === i, p.away].join(); if (c.dataset.key === key) return; c.dataset.key = key; c.children[0].textContent = p.name; c.children[1].textContent = sum(p); c.children[2].innerHTML = '<i></i>'.repeat(M.sabotage ? p.tokens : 0); c.classList.toggle('on', S().who === i); c.classList.toggle('away', !!p.away); });
}
const row = (d, n) => `<img src="${itemIcon(d.id)}" alt=""><b>${d.name}</b><span class="worth">${plural(d.points, 'point')}${d.tokens && M.sabotage ? `<br>${plural(d.tokens, 'token')}` : ''}</span><small>${d.hint}</small>`;
function phase() {                                                         // once, whenever the game moves on
  const s = S(), p = s.players[s.who], c = PLAYER[p.look.c];
  body.style.setProperty('--me', c.c); body.style.setProperty('--med', c.d); body.style.setProperty('--met', c.t);
  for (const [id, on] of [['ready', s.phase === 'ready'], ['pick', s.phase === 'pick'], ['place', s.phase === 'place' || s.phase === 'pick' && false], ['plot', s.phase === 'plot'], ['tape', s.phase === 'crash' || s.phase === 'van']]) hide(id, !on);
  if (s.phase !== 'place') hand.let();
  if (s.phase === 'ready') {
    text('readyRound', s.count ? `Item ${s.count + 1} of ${RULES.items}` : `Round ${s.round} of ${RULES.rounds}`); $('readyFace').src = portrait(p.look, s.gift ? 'cry' : 'cheer'); text('readyName', M.mode === 'pass' ? `Pass the phone to ${p.name}` : `${p.name}’s turn`);
    text('readyMore', s.gift ? 'You’re in last place, so here’s a free token.' : ''); hide('readyMore', !(s.gift && M.sabotage)); text('readyGo', 'I’ve got it'); save.game = M.save(); keep();
  }
  if (s.phase === 'pick') $('offers').replaceChildren(...s.offer.map((k, n) => { const b = el('button', 'offer', row(ITEMS[k])); b.type = 'button'; b.dataset.type = TYPES[ITEMS[k].type]; b.onclick = () => act({ k: 'pick', n }); return b; }));
  if (s.phase === 'place') { hand.take(s.item.kind, s.item.x, s.item.y, s.item.a); land(); }
  if (s.phase === 'plot') plot();
  if (s.phase === 'crash') { tape.mark(); told = 0; fx.smoke(false); hide('culprit', true); text('tapeBig', 'Timber!'); text('tapeSmall', `${p.name} loses ${plural(s.over.lost, 'point')}`); }
  if (s.phase === 'van') { text('tapeBig', 'The van’s here!'); text('tapeSmall', 'Everyone keeps their points'); }
  if (s.phase === 'scores' || s.phase === 'final') { save.game = s.phase === 'final' ? null : M.save(); keep(); scores(); show('scores'); }
}
function refresh() {
  const s = S(); if (!s) return; const key = [s.phase, s.round, s.who, s.count].join(); if (key !== seen) { seen = key; phase(); } if (!M) return;
  chips(); text('where', `Round ${s.round}, item ${Math.min(RULES.items, s.count + (['settle', 'bank', 'plot', 'crash', 'van'].includes(s.phase) ? 0 : 1))} of ${RULES.items}`);
  if (s.phase === 'pick') $('pickBar').style.transform = `scaleX(${1 - s.t / (RULES.pick * 60)})`;
  if (s.phase === 'place') {
    const d = ITEMS[s.item.as], left = Math.ceil(s.left / 60), locked = M.locked(); text('itemName', d.name); text('itemMore', plural(d.points, 'point') + (d.end ? `, or ${d.points * 2} on its end` : ''));
    fx.smoke(s.smoke > 0); if (fx.cloud) fx.cloud.left = s.smoke / 40; $('drop').disabled = locked; text('dropWord', locked ? 'Locked' : 'Drop'); if (hand.item && hand.item.kind !== s.item.kind) { const h = hand.item; hand.take(s.item.kind, h.x, h.y + 0.2, 0); land(); } text('dropTime', M.mode === 'pass' && s.lock ? `${Math.ceil((s.until - s.t) / 60)}` : `${left} s`); $('drop').classList.toggle('late', left <= 5);
  }
}
let told = 0;
// Who gets the blame, over the end of the replay.
function blame() {
  const s = S(), o = s.over, p = s.players[o.who]; if (told) return; told = 1; const by = o.by >= 0 && o.by !== o.who ? s.players[o.by] : null; if (by) { crew.get(o.by)?.play('bow'); crew.get(o.who)?.play('faint'); } else { crew.get(o.who)?.play('bow'); } body.style.setProperty('--me', PLAYER[(by || p).look.c].c);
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
  if (S().phase === 'final') M.winners().forEach(i => crew.get(i)?.rest('dance'));
  const s = S(), end = s.phase === 'final', W = M.winners(), P = s.players, L = P.map((p, i) => i).sort((a, b) => P[b].total - P[a].total);
  text('sSub', end ? 'After three rounds' : `Round ${s.round} of ${RULES.rounds}`); text('sTitle', end ? W.length > 1 ? `${W.map(i => P[i].name).join(' and ')} share it` : `${P[W[0]].name} wins!` : s.over.how === 'van' ? 'The tower survived' : `${P[s.over.who].name} brought it down`);
  $('table').replaceChildren(...L.map(i => { const p = P[i], r = el('div', 'line', `<img src="${portrait(p.look, end && W.includes(i) ? 'cheer' : s.over.how === 'collapse' && s.over.who === i ? 'cry' : 'calm')}" alt=""><b>${esc(p.name)}</b><span>${s.over.how === 'collapse' && s.over.who === i ? 'lost it all' : `+${p.pts}`}</span><strong>${p.total}</strong>`); if (end && W.includes(i)) r.classList.add('won'); return r; }));
  text('next', end ? 'Play again' : s.round >= RULES.rounds ? 'See who won' : `Start round ${s.round + 1}`);
}
function happened(e) {
  if (e.k === 'hit') { stage.hit(e.a, e.force); stage.hit(e.b, e.force); if (e.force > 6) stage.shake = Math.min(0.14, stage.shake + e.force * 0.003); }
  if (e.k === 'window') crew.get(e.i)?.play('rub', RULES.window); if (e.k === 'shrug') crew.get(e.i)?.play('shrug');
  if (e.k === 'windup') {
    crew.get(e.i)?.play(e.trick);
    if (e.trick === 'shoe') fx.fly('shoe', crew.hands(e.i), [e.x - e.way * 0.35, e.y, 0], 0.6, RULES.windup - 0.6); if (e.trick === 'pigeon') fx.fly('pigeon', crew.hands(e.i), [e.x, M.T.top(), 0.15], 0.8, RULES.windup - 0.8);
    if (e.trick === 'smoke') fx.fly('smoke', crew.hands(e.i), [0, M.T.top(), 0.5], 0.7, RULES.windup - 0.7);
  }
  if (e.k === 'strike') { culprit(e.i, e.trick, e.trick !== 'shoe'); if (e.trick === 'gust') fx.wind(e.way, 2); const h = hand.item; if (e.trick === 'swap' && h) fx.burst(h.x, h.y, 26, { c: ['#fff', '#ffe08a', '#ff7fb0'], r: 0.16 }, 3); if (e.trick === 'grease' && h) fx.burst(h.x, h.y, 16, { c: '#7ccf3f', g: -6, r: 0.09 }, 2.4); }
  if (e.k === 'flap') { const b = now?.birds.find(q => q[0] === e.id); if (b) fx.burst(b[1], b[2], 4, { c: '#fff', g: -1.5, r: 0.06 }, 1.6); stage.shake = Math.max(stage.shake, 0.03); }
  if (e.k === 'fell') { const it = M?.T.get(e.id); if (it) { const q = it.body.getPosition(); fx.burst(q.x, 0.15, 14, { c: ['#fff', '#e8e0f2'], r: 0.16 }, 2.6); } }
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
const demo = { T: null, t: 0, n: 0 };                                        // the tower behind the first screen
const DEMO = [['sofa', 0, 0], ['washer', -0.5, 0], ['bathtub', 0.1, 0], ['mattress', 0.1, 0], ['piano', 0, 0], ['cat', 0.35, 0]];
function idle(dt) { if (!demo.T) { demo.T = new Tower(); demo.t = 0.6; demo.n = 0; } demo.t -= dt; if (demo.t < 0 && demo.n < DEMO.length) { const [k, x, a] = DEMO[demo.n++]; demo.T.release(k, x, demo.T.top() + 1.5, a); demo.t = 1.5; } return demo.T; }
const picture = T => ({ items: T.items.map(i => { const p = i.body.getPosition(); return { id: i.id, kind: i.kind, x: p.x, y: p.y, a: i.body.getAngle(), grease: i.grease }; }), birds: T.birds.map(b => { const it = T.get(b.on), p = it?.body.getWorldPoint(b.at); return [b.id, p?.x ?? 0, p?.y ?? -9, b.t]; }), shoes: T.things.map(q => { const p = q.body.getPosition(); return [q.id, p.x, p.y, q.body.getAngle()]; }) });
function advance(T) {
  was = new Map(T.items.map(i => { const p = i.body.getPosition(); return [i.id, [p.x, p.y, i.body.getAngle()]]; }));
  if (M && T === M.T) { M.step(); const L = M.events.splice(0); L.forEach(happened); tape.add(picture(M ? M.T : T)); } else { T.step(); T.events.splice(0).forEach(e => { if (e.k === 'hit') happened(e); }); }
}
let last = 0;
function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; const playing = screen === 'play' && M, front = !M;
  let T = M ? M.T : idle(dt); if (playing || front) { acc += dt; while (acc >= STEP) { acc -= STEP; advance(T); T = M ? M.T : T; } if (playing) refresh(); T = M ? M.T : T; }
  hand.step(dt); const u = acc / STEP; now = picture(T); for (const q of now.items) { const w = was.get(q.id); if (w) { q.x = w[0] + (q.x - w[0]) * u; q.y = w[1] + (q.y - w[1]) * u; q.a = w[2] + (q.a - w[2]) * u; } }
  let focus = null; const s = S(), t = s?.phase === 'crash' ? s.t / 60 : 0;
  if (t > CRASH.watch) { const k = Math.min(1, (t - CRASH.watch) / CRASH.replay), f = tape.play(k); if (f) { now = f; const L = f.items, x = L.reduce((n, q) => n + q.x, 0) / (L.length || 1); focus = { x: Math.max(-1.7, Math.min(1.7, x * 0.75)), y: Math.max(2.6, Math.max(1, ...L.map(q => q.y)) * 0.62 + 0.6), near: 0.88 }; } hide('replay', k >= 1); if (k > 0.62) { hide('tape', false); blame(); } else hide('tape', true); } else hide('replay', true);
  if (model) { model.step(dt); model.root.rotation.y += Math.sin(stage.time * 0.6) * 0.25; }
  if (M) { crew.holding = !!hand.item; crew.frame(dt, S().who, T.top(), stage.sway, S().players.map(p => p.away)); } if (screen === 'dress') focus = { x: 0, y: -0.25, near: 0.4 * Math.min(1, 10.6 / stage.tall) };
  stage.tower.visible = stage.set.visible = screen !== 'dress'; stage.sway += (T.lean() - stage.sway) * dt * 2; if (hand.item && s?.item) hand.item.grease = s.item.grease; stage.hold(hand.item); stage.sync(now.items, focus ? 0.002 : dt); fx.sync(now.birds, now.shoes, dt); fx.frame(dt, T.top()); stage.frame(dt, T.top(), focus);
  if (M && ++tick % 4 === 0) outline($('side'), now.items, hand.item, [stage.look - stage.tall / 2, stage.look + stage.tall / 2]);
}
show('home');
if (params.has('tune')) import('./tune.js').then(m => m.panel());
if (params.has('debug')) window.__w = { crew, dress, get M() { return M; }, stage, hand, drop, begin, Match };
requestAnimationFrame(loop);
