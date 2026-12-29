import { Stage, DETAIL, HENS, GOLD } from './stage.js';
import { Round, LOAD, STARS, SECRETS, GOLD as RUN } from './rules.js';
import { AT, panTo, struck } from './land.js';
import { AWARDS } from './awards.js';
import * as S from './sound.js';
import * as net from './net.js';

const $ = id => document.getElementById(id), body = document.body, KEY = 'peck-and-cover-v1', DAY = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
const save = { best: 0, rounds: 0, awards: {}, secrets: {}, duels: 0, look: 'auto', level: -1, sfx: true, music: true, buzz: true, learned: {}, ...read(), };
save.today = { day: 0, best: 0, run: 0, ...save.today };
function read() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private browsing */ } };
const buzz = p => { if (save.buzz) navigator.vibrate?.(p); }, num = n => n.toLocaleString('en-GB'), CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NAMES = { windmill: 'Sleepy windmill', tractor: 'Backfire', tower: 'Mudbath', scarecrow: 'Tell-tale scarecrow', line: 'Ghost dog' };
const RIDDLES = { windmill: 'The windmill has four red cloths, and somebody is asleep inside.', tractor: 'The old tractor would clear its throat if something blocked its pipe.', tower: 'The water tower has a brass tap. Hens and mud don’t mix.', scarecrow: 'The scarecrow knows where someone is hiding. Knock it about until it tells.', line: 'Two pegs hold up the washing, and the sheepdog likes to nap underneath.' };

let stage, round, at = 'load', mode = 'play', want = 0, sayTimer = 0, held = null, keys = { l: false, r: false }, edge = 0, lead = 0, paused = false, shownScore = 0, lastSecond = 99, doneAt = 0;
try { stage = new Stage($('view'), 0); } catch (e) { $('loadText').innerHTML = 'This browser can’t show the farm. Update it, or try Chrome or Safari. <a href="../../" style="color:inherit">All apps</a>'; throw e; }

// ---- screens ----
const show = name => { at = name; body.dataset.at = name; };
window.pfBack = { deep: () => at !== 'home' && at !== 'load', go() { if (at === 'play') pause(); else if (at === 'paused') resume(); else if (at === 'pair') { net.leave(); home(); } else home(); } };
function home() {
  if (mode === 'duel' && net.connected()) { net.send({ t: 'bye' }); net.leave(); }
  mode = 'play'; paused = false; round = new Round(Math.floor(Math.random() * 1e9), { attract: true }); while (round.t < 8) round.tick(); round.take(); want = stage.pan = 0.12; stage.bits = []; stage.light(0.12); stage.tick(round); $('pops').textContent = '';
  $('hBest').textContent = save.best ? `Best ${num(save.best)}` : '90 seconds'; $('hToday').textContent = save.today.day === DAY ? num(save.today.best) : 'New round'; $('hAwards').textContent = `${Object.keys(save.awards).length} of ${AWARDS.length}`;
  S.country(false); S.band('home'); show('home');
}
function awards() { $('aTotal').textContent = `${Object.keys(save.awards).length} of ${AWARDS.length}`; $('wall').replaceChildren(...AWARDS.map(a => { const li = document.createElement('li'), b = document.createElement('b'); b.textContent = a.name; li.append(b, a.how); li.classList.toggle('won', !!save.awards[a.id]); return li; })); show('awards'); }
function begin(m, seed, wait = 2.4) {
  mode = m; round = new Round(seed, { mode: m }); lead = wait; paused = false; want = 0; stage.pan = 0; stage.bits = []; stage.shot = null; stage.light(0); stage.tick(round); shownScore = 0; lastSecond = 99; held = null; edge = 0;
  $('score').textContent = '0'; $('clock').textContent = '90'; $('clock').classList.remove('late'); $('them').textContent = m === 'duel' ? 'Them 0' : ''; $('pops').textContent = ''; $('shout').className = ''; $('count').textContent = ''; corks(); hint(); mood(); show('play');
}
const daySeed = () => (DAY * 2654435761) >>> 0;
const GO = { home, awards, play: () => begin('play', Math.floor(Math.random() * 1e9)), today: () => begin('today', daySeed()), duel: () => pair() };
document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { S.wake(); S.fx.tap(); if (at === 'pair') net.leave(); GO[b.dataset.go](); });
function pause() { if (at !== 'play') return; paused = mode !== 'duel'; $('again').hidden = mode === 'duel'; held = null; keys.l = keys.r = false; if (paused) { S.band('off'); S.country(false); } show('paused'); }
function resume() { if (at !== 'paused') return; paused = false; S.wake(); mood(); show('play'); }
const mood = () => { S.band(round.show ? 'show' : 'play'); S.country(!round.show, round.t / 74); };
$('pause').onclick = () => { S.fx.tap(); pause(); }; $('resume').onclick = () => { S.fx.tap(); resume(); }; $('again').onclick = () => { S.fx.tap(); begin(mode, mode === 'today' ? daySeed() : Math.floor(Math.random() * 1e9)); }; $('leave').onclick = $('out').onclick = () => { S.fx.tap(); home(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (at === 'play' && mode !== 'duel') pause(); S.rest(); } else { S.wake(); hid = performance.now(); } }); let hid = 0;
function switches() { document.querySelectorAll('[data-set]').forEach(b => { b.classList.toggle('off', !save[b.dataset.set]); b.setAttribute('aria-pressed', save[b.dataset.set]); }); document.querySelectorAll('.look').forEach(b => b.textContent = `Graphics: ${{ auto: 'auto', best: 'best', smooth: 'smooth' }[save.look]}`); }
document.querySelectorAll('[data-set]').forEach(b => b.onclick = () => { const k = b.dataset.set; save[k] = !save[k]; keep(); switches(); if (k !== 'buzz') S.set(k, save[k]); else buzz(30); S.wake(); S.fx.tap(); });
document.querySelectorAll('.look').forEach(b => b.onclick = () => { save.look = { auto: 'best', best: 'smooth', smooth: 'auto' }[save.look]; keep(); switches(); S.fx.tap(); stage.level = detail(); stage.resize(); pace.held = false; });
const detail = () => save.look === 'best' ? 0 : save.look === 'smooth' ? DETAIL.length - 1 : Math.max(0, save.level);

// ---- aiming ----  One thumb on the strip looks around. A touch anywhere else fires at once.
$('view').addEventListener('pointerdown', e => {
  if (at !== 'play' || lead > 0) return; e.preventDefault(); if (e.button === 2) return load(); S.wake();
  const touch = e.pointerType !== 'mouse', dir = stage.aim(e.clientX, e.clientY), golden = round.gold; round.pan = stage.pan;
  const out = round.shoot(dir, (touch ? 21 : 9) * stage.perPixel); events();
  if (out) { S.fx.shot(golden); buzz(12); corks(); const c = stage.cam.position, d = out.b ? round.spot(out.b) : null, far = d ? Math.hypot(d.x - c.x, d.y - c.y, d.z - c.z) : 34; stage.look(); const low = stage.aim(stage.w * 0.5, stage.h * 0.98); stage.fire({ x: c.x + low.x * 1.6, y: c.y + low.y * 1.6, z: c.z + low.z * 1.6 }, { x: c.x + dir.x * far, y: c.y + dir.y * far, z: c.z + dir.z * far }, golden); learn('fire'); }
});
$('view').addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault());
$('view').addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && at === 'play') { const f = e.clientX / innerWidth; edge = f < 0.09 ? -(1 - f / 0.09) : f > 0.91 ? (f - 0.91) / 0.09 : 0; } }); document.addEventListener('mouseleave', () => { edge = 0; });
const strip = $('strip'), turn = v => { want = Math.max(-1, Math.min(1, v)); };
strip.addEventListener('pointerdown', e => { e.preventDefault(); strip.setPointerCapture(e.pointerId); S.wake(); const r = strip.getBoundingClientRect(), wide = frameWide(), x = (e.clientX - r.left) / r.width, now = (want + 1) / 2 * (1 - wide) + wide / 2; if (Math.abs(x - now) > wide / 2) turn(((x - wide / 2) / (1 - wide)) * 2 - 1); held = { id: e.pointerId, x: e.clientX, from: want, wide: r.width * (1 - wide) }; });
strip.addEventListener('pointermove', e => { if (!held || held.id !== e.pointerId) return; turn(held.from + (e.clientX - held.x) / held.wide * 2.3); if (Math.abs(e.clientX - held.x) > 30) learn('look'); });
for (const t of ['pointerup', 'pointercancel']) strip.addEventListener(t, e => { if (held?.id === e.pointerId) held = null; });
const frameWide = () => Math.min(0.5, Math.max(0.16, (2 * Math.atan(Math.tan(stage.cam.fov / 114.6) * stage.cam.aspect)) / 2.1));
const load = () => { if (at !== 'play' || lead > 0) return; round.reload(); events(); corks(); learn('load'); };
$('tin').addEventListener('pointerdown', e => { e.preventDefault(); S.wake(); load(); }); $('tin').onclick = e => { if (!e.detail) load(); };
addEventListener('keydown', e => { if (e.repeat) return; const k = e.key.toLowerCase(); if (k === 'arrowleft' || k === 'a') keys.l = true; else if (k === 'arrowright' || k === 'd') keys.r = true; else if (k === 'r') load(); else if (k === 'p' || k === 'escape') at === 'play' ? pause() : at === 'paused' && resume(); });
addEventListener('keyup', e => { const k = e.key.toLowerCase(); if (k === 'arrowleft' || k === 'a') keys.l = false; if (k === 'arrowright' || k === 'd') keys.r = false; });

// ---- first-round help ----
const TIPS = [['fire', 'Tap a hen to fire a cork'], ['look', 'Slide the farm below to look around'], ['load', 'Tap the cork tin to reload']];
function hint() { if (round.reloading > 0) { $('hint').textContent = ''; return; } const next = TIPS.find(([k]) => !save.learned[k]); $('hint').textContent = !next || next[0] === 'load' && round.corks > 3 ? '' : next[1]; }
function learn(k) { if (!save.learned[k]) { save.learned[k] = 1; keep(); } hint(); }
for (let i = 0; i < LOAD; i++) $('corks').append(document.createElement('i'));
function corks() { [...$('corks').children].forEach((c, i) => c.classList.toggle('out', i >= round.corks)); const t = $('tin').classList; t.toggle('gold', round.gold); t.toggle('dry', !round.corks && !round.reloading); t.toggle('busy', round.reloading > 0); $('tin').setAttribute('aria-label', `Reload, ${round.corks} corks left`); }

// ---- what just happened ----
const side = p => { const w = stage.where(p); return (w.x / stage.w - 0.5) * 1.6; }, off = p => { const c = stage.cam.position; return Math.min(1, Math.max(0, Math.hypot(p.x - c.x, p.z - c.z) - 8) / 52); };   // left to right, and near to far
function pop(p, text, cls = '') { const w = stage.where(p); if (!w.on) return; const e = document.createElement('span'); e.className = 'pop ' + cls; e.textContent = text; $('pops').append(e); e.style.transform = `translate(${Math.max(8, Math.min(stage.w - 80, w.x - 14))}px, ${Math.max(56, w.y - 30)}px)`; setTimeout(() => e.remove(), 860); }
function shout(text, small = '') { const s = $('shout'); s.textContent = text; if (small) { const m = document.createElement('small'); m.textContent = small; s.append(m); } s.className = ''; void s.offsetWidth; s.className = 'on'; }
function events() {
  for (const e of round.take()) {
    if (e.type === 'over') { finish(); return; } if (at === 'home') continue;
    const p = e.at;
    if (e.type === 'hit') { const c = e.kind === 'hidden' ? GOLD : HENS[e.b.look % 5], big = e.b.s; S.fx.hit(side(p), off(p), e.kind, e.last, p.y > 2.4 && e.kind !== 'nosy' && e.kind !== 'peeker'); buzz(e.golden ? [18, 20, 26] : 22); stage.shake = CALM ? 0 : e.kind === 'nosy' ? 1 : 0.42; holdOn(e.kind === 'nosy' ? 0.09 : e.golden ? 0.065 : 0.05); const z = { ...p, z: p.z + 0.5 * big }; stage.burst(z, 'crumb', e.kind === 'flyer' ? 5 : 9, { col: c, s: 0.085 * big, v: 2.4 * big, up: 2.6 * big }); stage.burst(z, 'feather', e.kind === 'nosy' ? 14 : 9, { col: c, s: 0.2 * big, v: 1.8 * big, up: 1.6 * big, fall: 2, life: 26 }); pop(p, e.points ? `+${e.points}` : e.kind === 'balloon' ? 'Again!' : '', e.golden ? 'gold' : e.points >= 25 ? 'big' : ''); $('score').classList.remove('bump'); void $('score').offsetWidth; $('score').classList.add('bump'); corks(); if (mode === 'duel' && round.streak % RUN === 0) { net.send({ t: 'nosy' }); shout('Nosy hen sent'); } }
    else if (e.type === 'dog') { S.fx.dog(side(p)); buzz([40, 30, 40]); pop(p, String(e.points), 'bad'); corks(); }
    else if (e.type === 'gold') { S.fx.gold(); if (mode !== 'duel') shout('Golden corks', 'Double points until you miss'); }
    else if (e.type === 'miss') { corks(); const w = struck(round.pan, e.dir); if (w) { S.fx.strike(w.what, side(w), off(w)); const far = -w.z; stage.burst({ ...w, y: w.y + 0.1 }, 'crumb', w.what === 'leaf' ? 8 : 4, { col: DUST[w.what] || GROUND, s: 0.06 + far * 0.003, v: 1.2 + far * 0.03, up: 1.6 }); } }
    else if (e.type === 'knock') { S.fx.knock(e.id, side(p), off(p)); buzz(16); stage.burst({ ...p, z: p.z + 0.3 }, 'crumb', 6, { s: 0.07 + -p.z * 0.002, v: 2, col: e.id === 'sail' ? CLOTH : GROUND }); }
    else if (e.type === 'bang') { S.fx.bang(side(p)); buzz([30, 40, 60]); stage.shake = CALM ? 0 : 0.8; stage.burst(p, 'puff', 9, { s: 0.55, v: 2.6, up: 2.6, fall: -0.6, life: 18, col: SMOKE }); }
    else if (e.type === 'secret') { S.fx.secret(); const n = round.found.length; const fresh = !save.secrets[e.id]; save.secrets[e.id] = 1; keep(); shout(NAMES[e.id], `${fresh ? 'New secret' : 'Secret'}, ${n} of 5${n === 5 && mode !== 'duel' ? '. The hens have something planned' : ''}`); }
    else if (e.type === 'slip') S.fx.slip(side(e.b)); else if (e.type === 'empty') { S.fx.empty(); corks(); } else if (e.type === 'wait') S.fx.empty(); else if (e.type === 'reload') { S.fx.lift(); corks(); hint(); } else if (e.type === 'open') { S.fx.open(); buzz(10); } else if (e.type === 'cork') { S.fx.cork(e.i); buzz(8); corks(); } else if (e.type === 'shut') { S.fx.shut(); buzz([14, 20, 26]); } else if (e.type === 'loaded') { corks(); hint(); } else if (e.type === 'last') { corks(); hint(); }
    else if (e.type === 'rush') { S.fx.rush(); shout('Everybody out!'); }
    else if (e.type === 'show') { S.fx.secret(); shout('Hen talent show', 'Thirty more seconds, double points'); want = panTo(AT.barn.x, AT.barn.z); mood(); lastSecond = 99; $('clock').classList.remove('late'); corks(); }
  }
}
const tint = h => HENS[0].clone().setHex(h), GROUND = tint(0x9a6b3e), CLOTH = tint(0xd8583a), DUST = { leaf: tint(0x5f8038), straw: tint(0xd9b35a), stone: tint(0xa9a9a6), wood: tint(0x9c5a3c), metal: tint(0x8a9a9c), hollow: tint(0x9a6f42) }, SMOKE = tint(0x9a928a);

// ---- the end ----
function finish() {
  const r = round; doneAt = performance.now(); save.rounds++; const best = r.score > save.best; if (best) save.best = r.score;
  let old = 0; if (mode === 'today') { if (save.today.day !== DAY) save.today = { day: DAY, best: 0, run: save.today.day === DAY - 1 ? save.today.run + 1 : 1 }; old = save.today.best; save.today.best = Math.max(old, r.score); }
  const got = mode === 'duel' ? [] : reward(); keep(); S.country(false); S.fx.end(); S.band('home');
  $('dKind').textContent = { play: 'Your round', today: 'Today’s round', duel: 'Duel' }[mode]; $('dScore').textContent = num(r.score); $('stars').hidden = mode === 'duel'; $('riddle').textContent = '';
  const stars = STARS.filter(s => r.score >= s).length; $('dTitle').textContent = mode === 'duel' ? 'Counting up' : ['The hens win', 'Not bad at all', 'Fine shooting', 'Feathers everywhere'][stars]; [...$('stars').children].forEach((s, i) => { s.className = ''; if (i < stars) setTimeout(() => { s.className = 'on'; S.fx.star(i); }, 450 + i * 330); });
  $('dBest').textContent = mode === 'duel' ? '' : mode === 'today' ? r.score > old && old ? 'Your best today' : `Best today ${num(save.today.best)}` : best ? 'New best score' : save.best ? `Best ${num(save.best)}` : ''; $('dNew').textContent = got.length ? `New award: ${got.map(a => a.name).join(', ')}` : '';
  $('dFacts').replaceChildren(...[['Shots on target', r.shots ? `${Math.round(100 * r.hits / Math.max(r.hits, r.shots))}%` : '0%'], ['Birds hit', r.hits], ['Best run', r.best]].map(([k, v]) => { const d = document.createElement('div'), t = document.createElement('dt'), x = document.createElement('dd'); t.textContent = k; x.textContent = v; d.append(t, x); return d; }));
  $('dSecrets').replaceChildren(...SECRETS.map(s => { const li = document.createElement('li'); li.textContent = r.found.includes(s) || save.secrets[s] ? NAMES[s] : '?'; li.classList.toggle('won', r.found.includes(s)); return li; }));
  const left = SECRETS.filter(s => !save.secrets[s]); if (mode !== 'duel') $('riddle').textContent = left.length ? `Riddle: ${RIDDLES[left[save.rounds % left.length]]}` : r.found.length < 5 ? 'Find all five secrets in one round for a surprise.' : '';
  $('next').textContent = mode === 'duel' ? 'Rematch' : 'Play again'; $('next').disabled = false; $('share').hidden = mode === 'duel'; show('done'); if (mode === 'duel') duelOver(r);
}
function reward() { const got = AWARDS.filter(a => !save.awards[a.id] && a.won(round, save)); got.forEach(a => save.awards[a.id] = DAY); return got; }
$('next').onclick = () => { if (performance.now() - doneAt < 600) return; S.fx.tap(); if (mode === 'duel') { if (!duel.me && duel.result !== null) { duel.me = true; net.send({ t: 'again' }); rematch(); } } else begin(mode, mode === 'today' ? daySeed() : Math.floor(Math.random() * 1e9)); };
$('share').onclick = async () => { S.fx.tap(); const text = `I scored ${num(round.score)} ${mode === 'today' ? 'in today’s round of' : 'in'} Peck and Cover, with ${round.found.length} of 5 secrets.`, url = new URL('./', location.href).href; try { if (navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); $('dNew').textContent = 'Copied. Paste it anywhere.'; } } catch { /* closed without sharing */ } };

// ---- duel ----  Both phones run the same seed and swap scores. A run of five sends a nosy hen across.
let duel = { mine: 0, theirs: 0 };
function pair(note = '') { show('pair'); duel = { mine: 0, theirs: 0, them: 0, over: null, result: null, me: false, they: false, sent: 0, sentAt: 0 }; net.open({ ready: () => { if (net.hosting()) deal(); }, message: hear, lost: () => { const mid = mode === 'duel'; home(); pair(mid ? 'The other phone dropped out. Pair again for another duel.' : 'The link was lost. Pair the phones again.'); } }, note); }
function deal() { const m = { t: 'start', seed: Math.floor(Math.random() * 1e9), at: net.now() + 3600 }; net.send(m); fight(m); }
function fight({ seed, at: when }) { Object.assign(duel, { them: 0, over: null, result: null, me: false, they: false, sent: 0 }); clearTimeout(duelOver.t); begin('duel', seed, Math.max(0.2, (when - net.now()) / 1000)); S.wake(); }
function hear(m) {
  if (m.t === 'start' && !net.hosting() && Number.isFinite(m.seed) && Number.isFinite(m.at)) fight(m);
  else if (m.t === 'score' && Number.isFinite(m.v)) { duel.them = m.v; if (mode === 'duel') $('them').textContent = `Them ${num(m.v)}`; }
  else if (m.t === 'nosy' && mode === 'duel' && !round.over) { round.pester(); }
  else if (m.t === 'end' && Number.isFinite(m.v)) { duel.them = m.v; duel.result = m.v; if (duel.over !== null) verdict(); }
  else if (m.t === 'again') { duel.they = true; rematch(); } else if (m.t === 'bye') { net.leave(); mode = 'play'; home(); pair('The other player left.'); }
}
function duelOver(r) { duel.over = r.score; net.send({ t: 'end', v: r.score }); if (duel.result !== null) verdict(); else duelOver.t = setTimeout(() => { if (duel.result === null && round === r) { duel.result = duel.them; verdict(); } }, 6000); }
function verdict() {
  if (duel.told === round) return; duel.told = round; clearTimeout(duelOver.t); const d = duel.over - duel.result; if (d > 0) { duel.mine++; save.duels++; } if (d < 0) duel.theirs++; const got = reward(); keep();
  $('dTitle').textContent = d > 0 ? 'You win' : d < 0 ? 'They win' : 'A dead heat'; $('dBest').textContent = `Them ${num(duel.result)}`; $('dNew').textContent = `Duels: you ${duel.mine}, them ${duel.theirs}${got.length ? `. New award: ${got.map(a => a.name).join(', ')}` : ''}`; if (d > 0) S.fx.secret();
}
function rematch() { if (duel.me && duel.they) { if (net.hosting()) deal(); return; } if (at !== 'done') return; if (duel.me) { $('next').textContent = 'Waiting for them'; $('next').disabled = true; } else if (duel.they) $('next').textContent = 'They want a rematch'; }

// ---- the loop ----
const TUNED = 4;   // raise when the picture gets heavier or lighter
const pace = { t: 0, n: 0, held: false };
function watchSpeed(dt) {   // drop a detail level if play stays slow
  if (save.look !== 'auto' || pace.held || at !== 'play' || lead > 0 || performance.now() - hid < 2000 || dt > 0.25) return; pace.t += dt; pace.n++; if (pace.t < 3) return; const fps = pace.n / pace.t; pace.t = pace.n = 0;
  if (fps < 42 && stage.level < DETAIL.length - 1) { stage.level++; save.level = stage.level; keep(); stage.resize(); } else if (stage.level === DETAIL.length - 1) pace.held = true;
}
function frame(dt) {
  if (!round || at === 'load') return; const live = at === 'home' || at === 'play' || at === 'paused' && !paused || at === 'done' && mode !== 'duel'; let real = mode === 'duel' ? dt : Math.min(dt, 0.1); if (stop > 0) { const s = Math.min(stop, real); stop -= s; real -= s; }
  if (at === 'play' || at === 'paused' && mode === 'duel') {
    if (lead > 0) { const was = Math.ceil(lead / 0.8); lead -= dt; const is = Math.ceil(lead / 0.8); if (is !== was || $('count').textContent === '' && is <= 3) { if (is > 0 && is <= 3) { $('count').textContent = is; S.fx.count(false); } } if (lead <= 0) { $('count').textContent = ''; S.fx.count(true); } }
    else {
      const go = (keys.r ? 1 : 0) - (keys.l ? 1 : 0) + edge; if (go) turn(want + go * dt * 1.15); round.pan = stage.pan;
      if (round.step(real)) chatter(); stage.tick(round, real); events(); if (at !== 'play' && at !== 'paused') return;
      stage.light(round.show ? 1 : round.t / 74); S.country(!round.show, round.t / 74);
      if (shownScore !== round.score) { shownScore += Math.sign(round.score - shownScore) * Math.max(1, Math.ceil(Math.abs(round.score - shownScore) / 6)); $('score').textContent = num(shownScore); }
      const s = Math.ceil(round.left); if (s !== lastSecond) { lastSecond = s; $('clock').textContent = s; $('clock').classList.toggle('late', s <= 10); if (s <= 10 && s > 0) S.fx.tick(s <= 5, s === 1); }
      if (mode === 'duel' && round.score !== duel.sent && performance.now() - duel.sentAt > 200) { duel.sent = round.score; duel.sentAt = performance.now(); net.send({ t: 'score', v: round.score }); }
    }
  } else if (live && at === 'home') { round.step(real); stage.tick(round, real); round.take(); if (!CALM) want = 0.12 + 0.3 * Math.sin(performance.now() / 9000); }
  stage.pan += (want - stage.pan) * (1 - Math.exp(-dt * (at === 'home' ? 0.6 : 15))); if (Math.abs(want - stage.pan) < 0.0004) stage.pan = want;
  if (at === 'play' && (frame.pan !== stage.pan || frame.wide !== stage.w)) { const w = frameWide(); if (frame.wide !== stage.w) document.querySelectorAll('.mark').forEach(m => { const q = AT[m.dataset.at], x = q.x ?? (q.x0 + q.x1) / 2; m.style.left = `${((panTo(x, q.z) + 1) / 2 * (1 - w) + w / 2) * 100}%`; }); frame.wide = stage.w; frame.pan = stage.pan; $('window').style.width = `${w * 100}%`; $('window').style.transform = `translateX(${(stage.pan + 1) / 2 * (1 - w) / w * 100}%)`; strip.setAttribute('aria-valuenow', Math.round(stage.pan * 100)); }
  stage.frame(dt); watchSpeed(dt);
}
function chatter() {
  const b = round.live[Math.floor(Math.random() * round.live.length)], p = b && round.spot(b); if (b && b.state === 'on' && b.kind !== 'dog' && Math.random() < 0.06) b.kind === 'flapper' && Math.random() < 0.5 ? S.fx.flap(side(p), off(p)) : S.fx.bok(side(p), off(p), b.kind);
  for (const q of round.live) if (q.age === 2 && q.kind === 'peeker') S.fx.giggle(side(round.spot(q)), off(round.spot(q))); else if (q.age === 1 && q.kind === 'nosy') S.fx.nosy();
}
let stop = 0; const holdOn = s => { if (!CALM && mode !== 'duel') stop = Math.max(stop, s); };   // a tiny freeze when a cork lands, except in a duel, where both clocks must agree
let then = 0; function loop(now) { const dt = Math.min(30, (now - then) / 1000 || 0); then = now; frame(dt); requestAnimationFrame(loop); }
addEventListener('resize', () => { stage.resize(); frame.wide = 0; });

(async () => {
  const q = new URLSearchParams(location.search);
  try { await stage.load('models.bin.gz'); } catch (e) { console.error(e); $('loadText').textContent = window.DecompressionStream ? 'The farm didn’t load. Check your connection and open the game again.' : 'This browser is too old for the farm. Update it and try again.'; return; }
  S.set('sfx', save.sfx); S.set('music', save.music); switches(); stage.light(0.12);
  if (save.tuned !== TUNED) { save.tuned = TUNED; save.level = -1; }   // the drawing has changed, so measure this device again
  if (save.level < 0 && save.look === 'auto') { $('loadText').textContent = 'Setting the lights'; const r = new Round(4); while (r.t < 40) r.tick(); save.level = await stage.choose(r); keep(); stage.pan = 0; }
  stage.level = detail(); stage.resize(); home(); if (net.invited) { pair(); net.accept(); }
  addEventListener('pointerdown', () => S.wake(), { capture: true });
  if (q.has('debug')) { window.__p = { stage, get round() { return round; }, get at() { return at; }, get want() { return want; }, set want(v) { want = v; stage.pan = v; }, begin, home, frame, save, S, GO, finish, get lead() { return lead; }, set lead(v) { lead = v; } }; if (q.get('debug') === 'still') return; }
  requestAnimationFrame(loop);
})();
