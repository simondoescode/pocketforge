// Bluff Run: screens, turn flow and input. Rules live in engine.js, the 3D table in scene.js.
import '@fontsource/bebas-neue/latin-400.css';
import '@fontsource/barlow-condensed/latin-500.css';
import '@fontsource/barlow-condensed/latin-700.css';
import './style.css';
import { Run, aiDecide, dieCount, rng, CHARMS, TRICKS, DIE_TYPES, BOSSES, RUN, PERSONALITIES, PERKS, STAKES, TICS, repWord } from './engine.js';
import { TableScene, DIE_LOOK } from './scene.js';
import { sfx, unlockAudio, setMuted, setMusic, setBuzz, buzz, tavern, setTension, mumble } from './sfx.js';
import { records, TROPHIES, trophyFor, locked, award, bump, setTrophyListener, finishRun, finishCards, today, dailySeed } from './progress.js';
import { SPECIES, HATS, EYES, NECK, JACKETS, DEFAULT_AVATAR, LOOKS, portrait, livePreview } from './characters.js';
import { createTables } from './multi.js';
import { hintHtml, openingPick, quickRaises, stripHtml, revealText, countingDice, coach, clearCoach, tipOnce } from './hints.js';
import { createLearn, LEARNED } from './learn.js';

const $ = s => document.querySelector(s);
const wait = ms => new Promise(r => setTimeout(r, ms));
const SAVE = 'bluff-run-save', SAVE_DAILY = 'bluff-run-save-daily', OPTS = 'bluff-run-opts', AVATAR = 'bluff-run-avatar';
const FAST = new URLSearchParams(location.search).has('fast'); // used by automated tests
const SPEED = { slow: 1.35, normal: 1, quick: 0.55 };
const pause = ms => wait(FAST ? Math.min(ms, 30) : ms * SPEED[opts.speed] * (scene.hurry ? 0.25 : 1));

const scene = new TableScene($('#scene'));
let run = null, table = null;
let opts = { sound: true, music: true, buzz: true, hints: true, speed: 'normal', gfx: 'auto' };
try { opts = { ...opts, ...JSON.parse(localStorage.getItem(OPTS) || '{}') }; } catch {}
if (!SPEED[opts.speed]) opts.speed = 'normal';
function applyOpts() {
  setMuted(!opts.sound); setMusic(opts.music); setBuzz(opts.buzz);
  scene.rate = FAST ? 0.3 : SPEED[opts.speed];
  if (scene.gfx !== opts.gfx) scene.setDetail(opts.gfx);
  try { localStorage.setItem(OPTS, JSON.stringify(opts)); } catch {}
}
applyOpts(); tavern(true);
let avatar = null;
try { avatar = JSON.parse(localStorage.getItem(AVATAR)); } catch {}
const lookOf = p => p.human ? (avatar || DEFAULT_AVATAR) : (LOOKS[p.boss] || LOOKS[p.name] || LOOKS.Moss);
addEventListener('pointerdown', unlockAudio, { capture: true });
const lookByName = n => LOOKS[n] || LOOKS[Object.keys(BOSSES).find(k => BOSSES[k].name === n)] || LOOKS.Moss;
/** Have a regular mumble something, in character. */
const speak = (id, mood, syl) => { const p = table?.players.find(q => q.id === id); if (p) mumble((scene.character(id)?.look || lookOf(p)).species, mood, syl); };

/* ------------------------------------------------------------ helpers */

/** A die drawn as inline SVG: same colours as the 3D dice. */
export function dieSvg(d, size = 34, face) {
  const look = DIE_LOOK[d.type] || DIE_LOOK.standard;
  const f = face ?? (d.type === 'lead' ? 1 : d.face ?? (d.type === 'loaded' ? d.loadedFace : 5));
  const P = { 1: [[.5, .5]], 2: [[.28, .28], [.72, .72]], 3: [[.28, .28], [.5, .5], [.72, .72]], 4: [[.28, .28], [.72, .28], [.28, .72], [.72, .72]],
    5: [[.28, .28], [.72, .28], [.5, .5], [.28, .72], [.72, .72]], 6: [[.28, .25], [.72, .25], [.28, .5], [.72, .5], [.28, .75], [.72, .75]] };
  const pips = (v, x0, w, r, col) => (P[v] || []).map(([x, y]) => `<rect x="${x0 + x * w - r}" y="${y * 32 - r}" width="${2 * r}" height="${2 * r}" fill="${col}"/>`).join('');
  let inner;
  if (d.type === 'split' && d.face2) inner = pips(f, 0, 16, 2, look.pip) + pips(d.face2, 16, 16, 2, look.pip) + `<rect x="15.5" y="4" width="1" height="24" fill="#0004"/>`;
  else if (face === '?') inner = `<text x="16" y="23" font-size="20" font-family="monospace" font-weight="700" text-anchor="middle" fill="${look.pip}">?</text>`;
  else inner = pips(f, 0, 32, 3, d.type === 'loaded' && f === d.loadedFace ? look.hot : look.pip);
  const glass = d.type === 'glass' ? ' fill-opacity=".75"' : '';
  return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" style="display:block"><rect x="1" y="1" width="30" height="30" rx="5" fill="${look.body}"${glass} stroke="#0006" stroke-width="2"/>${inner}</svg>`;
}
const faceSvg = (f, size = 30) => dieSvg({ type: 'standard' }, size, f);

function toast(text, ms = 2200) {
  const t = $('#toast'); t.textContent = text; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), ms);
}
function plus(text, x = innerWidth / 2, y = innerHeight * 0.45) {
  const e = document.createElement('div'); e.className = 'plus'; e.textContent = text;
  e.style.left = x + 'px'; e.style.top = y + 'px'; document.body.appendChild(e);
  setTimeout(() => e.remove(), 1200);
}
function stamp(kind) {
  const el = document.createElement('div'); el.className = 'stamp ' + kind;
  el.innerHTML = `<span>${kind === 'liar' ? 'LIAR!' : 'SPOT ON!'}</span>`;
  document.body.appendChild(el); setTimeout(() => el.remove(), 950);
}
function flash() {
  const el = document.createElement('div'); el.className = 'flash'; document.body.appendChild(el);
  setTimeout(() => el.remove(), 1250); buzz([40, 60, 40]);
}
/* ------------------------------------------------------------ emotes */
// Quick reactions, like the ones you send from your phone in Netflix Minigolf. Plain data, so pf-link can carry them in multiplayer.
export const EMOTES = {
  smirk: { e: '😏', t: 'Trust me' }, hmm: { e: '🤔', t: 'Hmm…' }, lol: { e: '😂', t: 'Ha!' }, shock: { e: '😱', t: 'No way!' },
  roll: { e: '🙄', t: 'Sure…' }, grr: { e: '😤', t: 'Grr' }, eyes: { e: '👀', t: 'I see you' }, hot: { e: '🌶️', t: 'Spicy!' }
};
const REPLIES = { cautious: ['hmm', 'shock', 'eyes'], bluffer: ['smirk', 'roll', 'lol'], statistician: ['hmm', 'roll', 'eyes'], copycat: null, boss: ['smirk', 'roll', 'grr'] };
let emoteCool = 0;
function showEmote(id, key) {
  const em = EMOTES[key]; if (!em) return;
  if (id === 'you' || id === tables?.mp?.me) {
    const el = document.createElement('div'); el.className = 'my-emote';
    el.innerHTML = `<span>${em.e}</span><b>${em.t}</b>`; document.body.appendChild(el);
    setTimeout(() => el.remove(), 1700);
  } else {
    bubble(id, `<span style="font-size:26px;line-height:1">${em.e}</span> ${em.t}`, 'emote');
    const c = scene.character(id);
    c?.feel({ smirk: 'smug', lol: 'happy', shock: 'shock', grr: 'angry', hot: 'worried', eyes: 'think', roll: 'smug' }[key] || 'think');
    speak(id, { smirk: 'smug', lol: 'happy', shock: 'worried', grr: 'angry' }[key], 2);
    if (c && !c.busy) (key === 'lol' || key === 'smirk' ? c.cheer(scene) : c.tapBid(scene));
    setTimeout(() => { const el = tagEls.get(id); const b = el?.querySelector('.bubble.emote'); if (b) b.remove(); }, 1800);
  }
  sfx.pop?.();
}
function sendEmote(key) {
  if (Date.now() < emoteCool) return;
  emoteCool = Date.now() + 1200;
  showEmote('you', key);
  closeEmotes();
  // At a table game the host phone decides the regulars' replies and sends emotes to every phone.
  if (tables?.active()) return tables.sendEmote(key);
  // The regulars sometimes answer back.
  if (!table) return;
  const others = table.players.filter(p => !p.human && !p.out);
  others.forEach((p, i) => {
    if (Math.random() > 0.45) return;
    const pool = REPLIES[p.personality];
    const reply = pool ? pool[Math.floor(Math.random() * pool.length)] : key; // the copycat copies you
    setTimeout(() => showEmote(p.id, reply), 700 + i * 450 + Math.random() * 400);
  });
}
/** Regulars react to big moments by themselves. */
function aiEmote(id, key, chance = 0.5) { if (Math.random() < chance) setTimeout(() => showEmote(id, key), 350 + Math.random() * 500); }
function emoteButton() {
  if ($('#emote-btn')) return;
  const b = document.createElement('button'); b.id = 'emote-btn'; b.textContent = '😏'; b.title = 'Send an emote';
  const tray = document.createElement('div'); tray.id = 'emote-tray'; tray.hidden = true;
  tray.innerHTML = Object.entries(EMOTES).map(([k, v]) => `<button data-em="${k}" title="${v.t}"><span>${v.e}</span><small>${v.t}</small></button>`).join('');
  document.body.append(tray, b);
  b.onclick = () => { sfx.click(); tray.hidden = !tray.hidden; };
  for (const x of tray.querySelectorAll('[data-em]')) x.onclick = () => sendEmote(x.dataset.em);
}
function closeEmotes() { const t = $('#emote-tray'); if (t) t.hidden = true; }

const hearts = n => '❤'.repeat(Math.max(0, n)) + '🖤'.repeat(Math.max(0, 3 - n));
const nameOf = id => table.players.find(p => p.id === id)?.name ?? id;
const verb = (id, you, they) => (id === 'you' ? you : they);

const saveKey = r => (r?.daily ? SAVE_DAILY : SAVE);
function saveRun() { try { if (run && ['map', 'shop', 'table'].includes(run.status)) localStorage.setItem(saveKey(run), JSON.stringify(run)); else if (run) localStorage.removeItem(saveKey(run)); } catch {} }
function loadRun(key = SAVE) { try { const o = JSON.parse(localStorage.getItem(key)); return o ? Run.fromJSON(o) : null; } catch { return null; } }
function carryOn(r) { run = r; run.status === 'table' ? playTable(true) : run.status === 'shop' ? shopScreen() : mapScreen(); }

const strip = document.createElement('div'); strip.id = 'strip'; strip.hidden = true; document.body.appendChild(strip);
let page = '';
function showScreen(html, name = '') { page = name; $('#toast').hidden = true; $('#screen').className = name; tally(null); if (name !== 'title') guardBack(); scene.paused = true; document.body.classList.add('menus'); closeEmotes(); clearCoach(); strip.hidden = true; const s = $('#screen'); s.innerHTML = `<div class="in">${html}</div>`; s.hidden = false; s.scrollTop = 0; $('#hud').hidden = true; $('#panel').hidden = true; $('#tags').hidden = true; }
function hideScreen() { page = 'table'; guardBack(); scene.paused = false; document.body.classList.remove('menus'); emoteButton(); $('#screen').hidden = true; $('#hud').hidden = false; $('#panel').hidden = false; $('#tags').hidden = false; strip.hidden = false; }
function panel(html) { $('#panel').innerHTML = html; }
const on = (sel, fn) => { const e = typeof sel === 'string' ? $(sel) : sel; if (e) e.onclick = ev => { sfx.click(); fn(ev); }; };

/* ------------------------------------------------------------ title */

function title() {
  run = null; table = null; setTension(0);
  document.body.classList.add('full');
  const saved = loadRun(), day = today(), dailySaved = loadRun(SAVE_DAILY), rec = records();
  const daily = dailySaved?.daily === day ? dailySaved : null, done = rec.daily[day];
  const me = avatar || DEFAULT_AVATAR;
  showScreen(`
    <div class="side">
      <div class="logo">BLUFF<br><span>RUN</span><small>Read them before they read you</small></div>
      <button class="card" id="who" style="flex-direction:row;align-items:center;gap:12px;text-align:left;color:var(--ink)">
        <img src="${portrait(me)}" width="72" height="72" style="border-radius:50%;border:2px solid var(--brass);background:#2a1a10">
        <span style="flex:1"><span class="tagline">Playing as</span><br><span style="font:400 28px var(--head)">${SPECIES[me.species].name}</span></span>
        <span style="color:var(--brass);font-weight:700">Change ›</span>
      </button>
    </div>
    <div class="main">
      ${saved ? `<button class="btn" id="cont">Continue · table ${saved.index + 1} of 9</button>` : ''}
      <button class="btn ${saved ? 'ghost' : ''}" id="new">New run · liar’s dice</button>
      <button class="btn ghost" id="daily">📅 ${daily ? `Daily run · table ${daily.index + 1} of 9` : done != null ? `Daily run · ${done} points` : 'Daily run'}</button>
      <div class="row"><button class="btn ghost" id="cards" style="flex:1">🃏 Card table</button><button class="btn ghost" id="friends" style="flex:1">👥 Friends</button></div>
      <div class="row"><button class="btn ghost" id="learn" style="flex:1">🎓 Learn</button><button class="btn ghost" id="recs" style="flex:1">🏆 Records</button></div>
      <div class="row" style="justify-content:center">
        <button class="link" id="how">Rules</button>
        <button class="link" id="set">Settings</button>
        <a class="link" href="../../">All apps</a>
      </div>
    </div>`, 'title');
  const begin = (o, seed) => {
    localStorage.removeItem(o?.daily ? SAVE_DAILY : SAVE);
    const go = () => { run = new Run(seed, o); mapScreen(); };
    // The first New run on a phone starts with the practice table (skippable).
    const first = () => (localStorage.getItem(LEARNED) || FAST ? go() : startLearn(go));
    avatar ? first() : picker(first);
  };
  on('#who', () => picker(title));
  on('#new', () => (rec.stake > 0 ? pickStake(rec.stake, stake => begin({ stake })) : begin()));
  on('#cont', () => carryOn(saved));
  on('#daily', () => {
    if (daily) return carryOn(daily);
    modal(`<h2>Daily run</h2><p>Everybody who plays today gets the same bosses, tables and shops. Only your <b>first</b> go today counts.</p>${done != null ? `<p>You scored <b style="color:var(--brass)">${done}</b> today. You can play it again for practice.</p>` : ''}`,
      [['Not now', 'btn ghost', c => c()], ['Play', 'btn', c => { c(); begin({ daily: day }, dailySeed(day)); }]]);
  });
  on('#cards', () => (avatar ? tables.soloCards() : picker(() => tables.soloCards())));
  on('#friends', () => (avatar ? tables.menu() : picker(() => tables.menu())));
  on('#how', () => howTo());
  on('#recs', recordsScreen);
  on('#learn', () => (avatar ? startLearn(title, true) : picker(() => startLearn(title, true))));
  on('#set', settings);
}

function pickStake(top, go) {
  const m = modal(`<h2>How hard?</h2><p>Each one also includes the ones above it, and scores 25% more.</p>
    <div class="stakes">${STAKES.map((s, i) => `<button class="stake" data-stake="${i}" ${i > top ? 'disabled' : ''}><b>${i > top ? '🔒 ' : ''}${s.name}</b><span>${i > top ? 'Win a run on the one before' : s.desc}</span></button>`).join('')}</div>`, [['Cancel', 'btn ghost', c => c()]]);
  for (const b of m.querySelectorAll('[data-stake]')) on(b, () => { m.remove(); go(+b.dataset.stake); });
}

/* ------------------------------------------------------------ settings, pause, records */

function settings() {
  const m = modal('<h2>Settings</h2><div id="setlist"></div>', [['Done', 'btn', c => c()]]);
  const pickRow = (key, label, choices) => `<div class="setrow"><span>${label}</span><div class="choices">${choices.map(([v, n]) => `<button class="choice ${opts[key] === v ? 'on' : ''}" data-set="${key}" data-v="${v}">${n}</button>`).join('')}</div></div>`;
  const yes = [[true, 'On'], [false, 'Off']];
  const draw = () => {
    m.querySelector('#setlist').innerHTML = pickRow('sound', 'Sound', yes) + pickRow('music', 'Music and crowd', yes) + pickRow('buzz', 'Vibration', yes)
      + pickRow('speed', 'Table speed', [['slow', 'Slow'], ['normal', 'Normal'], ['quick', 'Quick']])
      + pickRow('hints', 'Expected count', [[true, 'Show'], [false, 'Hide']])
      + pickRow('gfx', 'Picture', [['auto', 'Auto'], ['smooth', 'Smooth'], ['sharp', 'Sharp']]);
    for (const b of m.querySelectorAll('[data-set]')) on(b, () => { const v = b.dataset.v; opts[b.dataset.set] = v === 'true' ? true : v === 'false' ? false : v; applyOpts(); draw(); if (myTurn()) renderHuman(); });
  };
  draw();
}

function pauseMenu() {
  if ($('.modal')) return;
  const solo = !learn && run;
  modal(`<h2>Paused</h2>${solo ? `<p>Table ${run.index + 1} of 9, round ${table?.round || 1}. Your place is saved at the start of this round.</p>` : ''}`, [
    ['Carry on', 'btn', c => c()],
    ['Settings', 'btn ghost', c => { c(); settings(); }],
    ['Rules', 'btn ghost', c => { c(); howTo(); }],
    ...(solo ? [['Everyone’s habits', 'btn ghost', c => { c(); notebook(); }]] : []),
    [learn ? 'Leave practice' : 'Save and leave', 'btn ghost', c => { c(); if (learn) return learn.skip(); abortTable(); title(); }]
  ], 'stack');
}

function recordsScreen() {
  const r = records(), n = Object.keys(r.trophies).length;
  const line = (a, b) => `<div class="payline"><span>${a}</span><b>${b}</b></div>`;
  const days = Object.entries(r.daily).sort().slice(-7).reverse();
  showScreen(`
    <div class="side"><h2 class="big">Records</h2>
      <div class="card">${line('Best score', r.best)}${line('Runs won', `${r.wins} of ${r.runs}`)}${line('Tables won', r.tables)}${line('Bluffs you got away with', r.bluffs)}${line('Times caught', r.caught)}${line('Correct calls', r.calls)}${line('Card tables won', `${r.cards.won} of ${r.cards.played}`)}${line('Best card streak', r.cards.best)}</div>
      ${days.length ? `<div class="card"><span class="tagline">Daily runs</span>${days.map(([d, s]) => line(d === today() ? 'Today' : new Date(d + 'T12:00').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }), s)).join('')}</div>` : ''}</div>
    <div class="main"><span class="tagline">Trophies ${n} of ${Object.keys(TROPHIES).length}</span>
      <div class="trophies">${Object.entries(TROPHIES).map(([k, t]) => `<div class="trophy ${r.trophies[k] ? 'got' : ''}"><i>${r.trophies[k] ? t.icon : '🔒'}</i><div><b>${t.name}</b><span>${t.desc}${t.opens ? ` Opens the ${({ hat: HATS, eyes: EYES, neck: NECK })[t.opens[0]][t.opens[1]].toLowerCase()}.` : ''}</span></div></div>`).join('')}</div>
      <button class="btn" id="back">Back</button></div>`, 'wide');
  on('#back', title);
}
setTrophyListener(t => {
  const el = document.createElement('div'); el.className = 'trophy got pop'; el.innerHTML = `<i>${t.icon}</i><div><b>${t.name}</b><span>${t.desc}</span></div>`;
  el.style.top = `calc(${60 + document.querySelectorAll('.trophy.pop').length * 74}px + env(safe-area-inset-top))`;
  document.body.appendChild(el); sfx.trophy(); setTimeout(() => el.remove(), 3600);
});

/* Android's back button: close what's open, pause at a table, or go back to the title. */
let guarded = false;
function guardBack() { if (guarded) return; guarded = true; history.pushState({ bluff: 1 }, ''); }
addEventListener('popstate', () => {
  if (location.hash.startsWith('#j=')) return; // an invite link opened while the game was already running: pf-link reloads into it
  guarded = false;
  const m = [...document.querySelectorAll('.modal')].at(-1);
  if (m) { m.remove(); return guardBack(); }
  if (page === 'title') return history.back();
  if (page === 'table') { guardBack(); return tables.active() ? $('#mp-quit')?.click() : pauseMenu(); }
  if (tables.mp) return tables.quit();
  preview?.stop(); preview = null; title();
});

/* ------------------------------------------------------------ character picker */

let preview = null;
function picker(done) {
  const look = { ...(avatar || DEFAULT_AVATAR) };
  preview?.stop();
  showScreen(`
    <div class="side"><h2 class="big">Pick your regular</h2>
    <canvas class="preview" id="pv"></canvas></div>
    <div class="main"><div class="card" id="opts"></div>
    <button class="btn" id="done">Take a seat</button></div>`, 'wide');
  preview = livePreview($('#pv'));
  preview.set(look);
  const draw = () => {
    const sp = SPECIES[look.species];
    const group = (title, html) => `<span class="tagline">${title}</span>${html}`;
    $('#opts').innerHTML = [
      group('Animal', `<div class="choices">${Object.keys(SPECIES).map(k => `<button class="face-btn ${k === look.species ? 'on' : ''}" data-sp="${k}" title="${SPECIES[k].name}" style="background-image:url(${portrait({ ...look, species: k, fur: 0, hat: 'none', eyes: 'none' }, 120)})"></button>`).join('')}</div>`),
      group('Fur', `<div class="choices">${sp.furs.map((c, i) => `<button class="swatch ${i === look.fur % sp.furs.length ? 'on' : ''}" data-fur="${i}" style="background:${c}"></button>`).join('')}</div>`),
      group('Jacket', `<div class="choices">${JACKETS.map((c, i) => `<button class="swatch ${i === look.jacket ? 'on' : ''}" data-jk="${i}" style="background:${c}"></button>`).join('')}</div>`),
      group('Hat', `<div class="choices">${Object.entries(HATS).map(([k, n]) => `<button class="choice ${k === look.hat ? 'on' : ''}" data-hat="${k}" ${locked('hat', k) ? 'data-lock="hat"' : ''}>${locked('hat', k) ? '🔒 ' : ''}${n}</button>`).join('')}</div>`),
      group('Eyes', `<div class="choices">${Object.entries(EYES).map(([k, n]) => `<button class="choice ${k === look.eyes ? 'on' : ''}" data-eye="${k}" ${locked('eyes', k) ? 'data-lock="eyes"' : ''}>${locked('eyes', k) ? '🔒 ' : ''}${n}</button>`).join('')}</div>`),
      group('Neck', `<div class="choices">${Object.entries(NECK).map(([k, n]) => `<button class="choice ${k === look.neck ? 'on' : ''}" data-neck="${k}" ${locked('neck', k) ? 'data-lock="neck"' : ''}>${locked('neck', k) ? '🔒 ' : ''}${n}</button>`).join('')}</div>`)
    ].join('');
    const bind = (attr, key, num) => document.querySelectorAll(`[data-${attr}]`).forEach(b => on(b, () => { if (b.dataset.lock) return toast(`Trophy needed: ${trophyFor(key, b.dataset[attr])[1].desc}`); look[key] = num ? +b.dataset[attr] : b.dataset[attr]; if (key === 'species') look.fur = 0; preview.set(look); draw(); }));
    bind('sp', 'species'); bind('fur', 'fur', true); bind('jk', 'jacket', true); bind('hat', 'hat'); bind('eye', 'eyes'); bind('neck', 'neck');
  };
  draw();
  on('#done', () => { avatar = look; localStorage.setItem(AVATAR, JSON.stringify(look)); preview.cheer(); sfx.good(); setTimeout(() => { preview.stop(); preview = null; done(); }, 500); });
}

function howTo(after) {
  modal(`<h2>How to play</h2><div class="rules">
    <p><b>Bid.</b> Everyone rolls under a cup and sees only their own dice. Say how many of one face are under <b>all</b> the cups. “4 × 5” means “at least four 5s”. <b>1s are wild.</b></p>
    <p><b>Raise or call.</b> The next player goes higher (more dice, or the same number of a higher face) or calls <b style="color:var(--red)">LIAR</b>. Whoever is wrong loses a die. No dice left and you’re out.</p>
    <p><b style="color:var(--teal)">SPOT ON</b> says the bid is exactly right. Get it right to win a die back.</p>
    <p><b>Watch them.</b> After a bid, a regular might gulp, drum the table or peek at the cup. One of those habits is their <b>tell</b>: they do it far more when they’re bluffing. Tap a name to see what you’ve noticed. Tells change every run.</p>
    <p><b>👁 Stare</b> at the last bidder. Bluffers usually crack. Honest ones sometimes do too. You get two a table.</p>
    <p><b>🤞 Swear</b> on your bid and they’re less likely to call, but <b>two</b> dice ride on it.</p>
    <p><b>Your reputation</b> goes up when your bids hold and drops when you’re caught. Trusted players get away with more.</p>
    <p><b>Chips.</b> Every bluff you get away with pays 1 (2 a round at most). So does a correct LIAR.</p></div>`,
    [['Got it', 'btn', close => { close(); after?.(); }]]);
}

function modal(html, buttons, cls = '') {
  const m = document.createElement('div'); m.className = 'modal ' + cls;
  m.innerHTML = `<div class="card">${html}<div class="row wrap btns" style="margin-top:6px"></div></div>`;
  const row = m.querySelector('.btns');
  const close = () => m.remove();
  for (const [label, cls, fn] of buttons) { const b = document.createElement('button'); b.className = cls; b.textContent = label; b.style.flex = '1'; on(b, () => fn(close)); row.appendChild(b); }
  document.body.appendChild(m);
  return m;
}

/* ------------------------------------------------------------ learn to play */

let learn = null;
function startLearn(after, replay = false) {
  run = null;
  learn = createLearn({ faceSvg, showScreen, on, FAST, R: rng((Date.now() ^ (Math.random() * 1e9)) >>> 0),
    abort: abortTable, again: () => startLearn(after, replay) }, { after: () => { learn = null; after(); }, replay });
  playTable();
}

// Everything the table loop waits on registers here, so a skipped tutorial can stop it cleanly.
const waiters = new Set();
function waitFor(setup) { return new Promise(res => { const done = () => { waiters.delete(done); res(); }; waiters.add(done); setup(done); }); }
function abortTable() { if (table) table.aborted = true; tally(null); scene.flush(); for (const w of [...waiters]) w(); humanResolve = null; pickMode = null; }

/* ------------------------------------------------------------ map */

function kitHtml() {
  const bag = run.bag.map(d => `<span title="${DIE_TYPES[d.type].name}">${dieSvg(d, 34)}</span>`).join('');
  const charms = run.charms.length ? run.charms.map(k => `<span class="pill">${CHARMS[k].icon} ${CHARMS[k].name}</span>`).join('') : '<span class="tagline">No charms yet</span>';
  const tricks = run.tricks.map(k => `<span class="pill" style="color:var(--blue)">${TRICKS[k].icon} ${TRICKS[k].name}</span>`).join('');
  return `<div class="kit">${bag}</div><div class="kit">${charms}${tricks}</div>`;
}

const repPill = r => `<span class="pill rep ${r >= 62 ? 'good' : r < 39 ? 'bad' : ''}" title="Your reputation">🤝 ${repWord(r)}</span>`;

function doorHtml(d, i) {
  const boss = run.boss, perk = PERKS[d.perk];
  const who = d.names.map((n, k) => `<div class="seat"><img src="${portrait(lookByName(n))}" width="60" height="60"><b>${n}</b><span>${d.dice[k]} dice</span>${run.notesOn(n).some(x => x.tell) ? '<em title="You know their tell">📖</em>' : ''}</div>`).join('');
  return `<div class="chalk door ${boss ? 'boss' : ''}">
    <div class="row" style="justify-content:space-between"><h2>${boss ? boss.name : `${perk.icon} ${perk.name}`}</h2></div>
    <p>${boss ? `<b style="color:#ff8a80">Curse:</b> ${boss.desc}` : run.spec.rookie ? 'Two easy-going regulars. A good place to start.' : perk.desc}</p>
    <div class="seats">${who}</div>
    <button class="btn ${i ? 'alt' : ''}" id="${i ? 'sit2' : 'sit'}">Sit down</button></div>`;
}

function mapScreen() {
  document.body.classList.add('full');
  table = null; setTension(0);
  run.status = 'map'; saveRun();
  const acts = [1, 2, 3].map(a => `<div class="act"><span class="lbl">Act ${a}</span>${RUN.map((r, i) => r.act !== a ? '' :
    `<div class="node ${i < run.index ? 'done' : i === run.index ? 'now' : ''} ${r.boss ? 'boss' : ''}">${i < run.index ? '✓' : r.boss ? '☠' : i + 1}</div>`).join('')}</div>`).join('');
  showScreen(`
    <div class="side"><div class="stats"><span class="pill red">${hearts(run.hearts)}</span><span class="pill gold">🪙 ${run.chips}</span>${repPill(run.rep)}${run.stake ? `<span class="pill">🔥 ${STAKES[run.stake].name}</span>` : ''}${run.daily ? '<span class="pill">📅 Daily</span>' : ''}</div>
      <div class="chalk"><span class="tagline">Tonight’s tables</span><div class="acts">${acts}</div></div>
      <div class="card kitcard"><span class="tagline">Your kit</span>${kitHtml()}</div>
    </div>
    <div class="main"><span class="tagline">${run.doors.length > 1 ? `Table ${run.index + 1}: pick one` : `Table ${run.index + 1} of 9`}</span>
      ${run.doors.map(doorHtml).join('')}
      <button class="link" id="quit">Save and leave</button></div>`, 'wide');
  const sit = async i => { run.door = i; await askMotion(); playTable(); };
  on('#sit', () => sit(0));
  on('#sit2', () => sit(1));
  on('#quit', title);
}

/* ------------------------------------------------------------ shake to roll */

let motionOk = false;
async function askMotion() {
  try {
    if (typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission) motionOk = (await DeviceMotionEvent.requestPermission()) === 'granted';
    else motionOk = typeof DeviceMotionEvent !== 'undefined';
  } catch { motionOk = false; }
}
function waitForShake() {
  return waitFor(res => {
    let last = null, done = false;
    const finish = () => { if (done) return; done = true; removeEventListener('devicemotion', onMove); res(); };
    const onMove = e => {
      const a = e.accelerationIncludingGravity; if (!a || a.x == null) return;
      if (last) { const d = Math.abs(a.x - last.x) + Math.abs(a.y - last.y) + Math.abs(a.z - last.z); if (d > 22) finish(); }
      last = { x: a.x, y: a.y, z: a.z };
    };
    if (motionOk) addEventListener('devicemotion', onMove);
    on('#roll', finish);
    if (FAST) setTimeout(finish, 10);
  });
}

/* ------------------------------------------------------------ name tags */

let tagEls = new Map(), claimEls = new Map(), tagClick = null;
function buildTags() {
  const box = $('#tags'); box.innerHTML = ''; tagEls = new Map(); claimEls = new Map();
  for (const p of table.players) {
    const claim = document.createElement('div'); claim.className = 'claim'; claim.innerHTML = '<div class="slot"></div><div class="tic"></div>';
    box.appendChild(claim); claimEls.set(p.id, claim);
    if (p.human) continue;
    const el = document.createElement('button');
    el.className = 'tag' + (p.boss ? ' boss' : '');
    el.innerHTML = `<div class="plate"><div class="nm">${p.name}</div><div class="dc"></div></div><div class="bubble-slot"></div>`;
    el.onclick = () => (tagClick ? tagClick(p.id) : aboutRegular(p.id));
    box.appendChild(el); tagEls.set(p.id, el);
  }
  updateTags();
}
function updateTags() {
  if (!table) return;
  const me = table.players.find(p => p.human)?.id;
  strip.innerHTML = stripHtml(table, me, { faceSvg, cards: !!table.cards });
  for (const p of table.players) {
    const el = tagEls.get(p.id); if (!el) continue;
    el.classList.toggle('out', p.out);
    el.classList.toggle('turn', table.phase === 'bidding' && table.players[table.turn] === p);
    el.querySelector('.dc').innerHTML = p.out ? 'OUT' : p.dice.map(() => '<i></i>').join('') + (p.shots != null ? ` <span style="font-size:12px;font-weight:700">🌶️${p.shots}</span>` : '');
  }
}
/** Emotes float by a regular's head; bids and calls sit on the table in front of their cup. */
function bubble(id, html, cls = '') {
  const slot = cls === 'emote' ? tagEls.get(id)?.querySelector('.bubble-slot') : claimEls.get(id)?.querySelector('.slot');
  if (slot) slot.innerHTML = `<div class="bubble ${cls}">${html}</div>`;
}
function ticLine(id, tic, known) {
  const el = claimEls.get(id)?.querySelector('.tic'); if (!el) return;
  el.textContent = tic ? TICS[tic].text : ''; el.classList.toggle('known', !!known);
}
function clearBubbles() { for (const el of tagEls.values()) el.querySelector('.bubble-slot').innerHTML = ''; for (const el of claimEls.values()) { el.querySelector('.slot').innerHTML = ''; el.querySelector('.tic').textContent = ''; } }
(function placeTags() {
  requestAnimationFrame(placeTags);
  if (!table || $('#tags').hidden) return;
  const r = scene.rect, up = $('#tags').classList.contains('revealing');
  for (const [id, el] of tagEls) { const p = scene.screenPos(id); if (p) el.style.transform = `translate(${Math.round(Math.min(r.right - 44, Math.max(r.left + 44, p.x)))}px, ${Math.round(Math.max(r.top + 92, p.y))}px) translate(-50%, -100%)`; }
  for (const [id, el] of claimEls) { const p = up ? scene.cupPos(id, 0, id === table.human?.id ? 1 : -0.95) : scene.cupPos(id, 0.42, 0.75); if (p) el.style.transform = `translate(${Math.round(Math.min(r.right - 50, Math.max(r.left + 50, p.x)))}px, ${Math.round(p.y)}px) translate(-50%, -50%)`; }
})();

/** The big running count in the middle of the table while the cups lift. null hides it. */
function tally(n, bid, over) {
  let el = $('#tally');
  if (n == null) return el?.remove();
  if (!el) { el = document.createElement('div'); el.id = 'tally'; document.body.appendChild(el); }
  const r = scene.rect; el.style.left = r.left + r.width / 2 + 'px'; el.style.top = r.top + r.height * .54 + 'px';
  el.className = over ? 'over' : '';
  el.innerHTML = `<b>${n}</b><span>bid ${bid.count} × ${faceSvg(bid.face, 22)}</span>`;
}

/* ------------------------------------------------------------ what you know about them */

const MANNER = { cautious: 'Careful. Calls early and rarely lies.', bluffer: 'Loves a bluff, and hates calling one.', statistician: 'Plays the odds and little else.', copycat: 'Likes to raise whatever you just bid.', boss: 'Hard to read. Watch closely.', rookie: 'New to the game, and it shows.', player: 'A friend. You know them better than I do.' };
function habitsHtml(name) {
  const list = run?.notesOn(name) || [];
  if (!list.length) return '<p>You haven’t noticed any habits yet. Watch what they do after they bid.</p>';
  return `<div class="habits">${list.map(n => `<div class="habit ${n.tell ? 'tell' : ''}"><b>${TICS[n.tic].name}</b><span>${n.shown ? `Bluffing ${n.bluffing} of ${n.shown} time${n.shown === 1 ? '' : 's'}` : 'An old friend told you'}</span>${n.tell ? '<em>Tell</em>' : ''}</div>`).join('')}</div>`;
}
function aboutRegular(id) {
  const p = table?.players.find(q => q.id === id); if (!p || learn) return;
  const solo = run && !tables.active();
  sfx.click();
  modal(`<div class="row"><img class="mug" src="${portrait(scene.character(id)?.look || lookOf(p))}" width="84" height="84"><div><h2>${p.name}</h2><p>${p.boss ? `Curse: ${BOSSES[p.boss].desc}` : MANNER[p.personality] || ''}</p></div></div>${solo ? `<span class="tagline">Habits you’ve seen this run</span>${habitsHtml(p.name)}` : ''}`, [['Close', 'btn ghost', c => c()]]);
}
function notebook() {
  const names = Object.keys(run.notes).filter(n => run.notesOn(n).length);
  modal(`<h2>Everyone’s habits</h2><div class="rules">${names.length ? names.map(n => `<div class="row" style="align-items:flex-start"><img class="mug" src="${portrait(lookByName(n))}" width="48" height="48"><div style="flex:1"><b>${n}</b>${habitsHtml(n)}</div></div>`).join('') : '<p>Nothing yet. Watch what they do after they bid.</p>'}</div>`, [['Close', 'btn ghost', c => c()]]);
}

/* ------------------------------------------------------------ HUD */

let lastDice = null;
function diceHud(n) {
  // Your dice count ticks down with a shake when you lose one.
  const drop = lastDice != null && n < lastDice;
  lastDice = n;
  return `<span class="pill dice ${drop ? 'drop' : ''} ${n <= 1 ? 'low' : ''}" id="mydice" title="Your dice">🎲 ${n}${drop ? '<em>−1</em>' : ''}</span>`;
}

function hud() {
  const menu = '<button class="menu" id="menu" aria-label="Pause">☰</button>';
  if (learn) {
    $('#hud').innerHTML = `${menu}<span class="pill">🎓 Practice · nothing at risk</span>${diceHud(table.human.dice.length)}`;
    on('#menu', pauseMenu);
    return;
  }
  const usable = k => {
    if (!table || !myTurn() || staring) return false;
    if (['shake', 'swap', 'nudge'].includes(k)) return table.canPreBid();
    if (k === 'truth') return !!table.readable();
    return true;
  };
  $('#hud').innerHTML = `${menu}
    <span class="pill red" title="Hearts">❤ ${run.hearts}</span>
    <span class="pill gold" id="chips">🪙 ${run.chips}</span>
    ${diceHud(table.human.dice.length)}
    ${repPill(run.rep)}
    ${run.tricks.map(k => `<button class="trick ${freezeArmed && k === 'freeze' ? 'on' : ''}" data-t="${k}" ${usable(k) ? '' : 'disabled'}>${TRICKS[k].icon} ${TRICKS[k].name}</button>`).join('')}
    <div class="charms">${run.charms.map(k => `<button class="charm" data-c="${k}">${CHARMS[k].icon}</button>`).join('')}</div>`;
  on('#menu', pauseMenu);
  for (const b of document.querySelectorAll('[data-c]')) on(b, () => toast(`${CHARMS[b.dataset.c].name}: ${CHARMS[b.dataset.c].desc}`, 3000));
  for (const b of document.querySelectorAll('[data-t]')) on(b, () => useTrick(b.dataset.t));
}

/* ------------------------------------------------------------ table flow */

let freezeArmed = false, swearArmed = false, staring = false, stareRes = null, pickMode = null, humanResolve = null;
// One action per tap: a double tap can't bid twice, spend Double Down, or call LIAR twice.
let lockUntil = 0;
const tapOk = () => { const now = performance.now(); if (now < lockUntil) return false; lockUntil = now + 380; return true; };
const myTurn = () => !!humanResolve && !staring && table && !table.aborted && table.phase === 'bidding' && table.players[table.turn]?.human;

async function playTable(resume = false) {
  document.body.classList.remove('full');
  const t = table = learn ? learn.makeTable() : resume && run.table ? run.table : run.newTable();
  if (!learn) saveRun();
  lastDice = null; staring = false; scene.hurry = false;
  const startDice = t.human.dice.length;
  scene.resize();
  scene.setup(t);
  scene.setView('seat', 0);
  hideScreen(); buildTags(); hud();
  if (!learn) {
    toast(resume ? `Welcome back. Round ${t.round + 1}` : run.boss ? `${run.boss.name}: ${run.boss.desc}` : `Table ${run.index + 1}: ${t.players.length - 1} opponents`, 2600);
    if (run.boss) setTimeout(() => { if (table === t && !t.aborted) { speak('ai0', 'smug', 5); scene.character('ai0')?.feel('smug', 3); } }, 700);
    if (!FAST) {
      if (run.boss) tipOnce('boss-' + run.spec.boss, `<b>${run.boss.name}</b> is a boss. ${run.boss.desc} The curse only lasts for this table.`);
      if (run.charms.length) tipOnce('charms', `Your <b>charms</b> (top right) work by themselves. Tap one to read what it does.`);
      if (run.tricks.length) tipOnce('tricks', `<b>Tricks</b> are one-use. Tap one on your turn, before you bid for Shake Again and Swap.`);
    }
  }
  while (!t.over) {
    t.startRound(); freezeArmed = false; swearArmed = false; stareRes = null; pickMode = null; setTension(0); scene.allLook(null);
    $('#tags').classList.remove('revealing');
    scene.setView('seat'); tally(null);
    clearBubbles(); updateTags(); hud();
    panel(`<div class="center"><p style="font-size:20px">Round ${t.round}</p><p style="color:var(--soft)">${motionOk ? 'Shake your phone or tap to roll' : 'Tap to roll'}</p>
      <button class="btn" id="roll" style="min-width:60%">🎲 Roll</button></div>`);
    learn?.onRollPrompt();
    await waitForShake();
    if (t.aborted) return;
    clearCoach();
    panel('<div class="center"><p>Rolling…</p></div>');
    sfx.rattle();
    await scene.roll(t);
    sfx.thud(); buzz(25);
    if (t.aborted) return;
    scene.showKnown(t);
    if (t.known.size) toast('Card Sharp: you can see one of their dice');
    if (learn && t.round === 1) {
      panel(`<div class="center"><p style="font:400 26px var(--head);letter-spacing:.04em">Your dice</p>${myDiceHtml(null)}</div>`);
      await learn.afterRoll(); if (t.aborted) return;
    }
    while (t.phase === 'bidding') {
      updateTags(); hud();
      const p = t.players[t.turn];
      if (p.human) await humanTurn();
      else await aiTurn(p);
      if (t.aborted) return;
    }
  }
  await endTable(startDice);
}

function bidLine() {
  const b = table.bid;
  if (!b) return `<div class="bidline">No bid yet: ${table.players[table.turn].human ? 'you open' : nameOf(table.players[table.turn].id) + ' opens'}</div>`;
  return `<div class="bidline">${verb(b.by, 'You bid', nameOf(b.by) + ' bids')} <b>${b.count} ×</b> ${faceSvg(b.face, 28)}${b.swear ? ' <span style="color:var(--brass)">🤞 sworn: two dice</span>' : ''}${table.frozen ? ' <span style="color:var(--blue)">🧊 frozen</span>' : ''}</div>`;
}

async function aiTurn(p) {
  const t = table;
  panel(`${bidLine()}<div class="center"><p style="color:var(--soft)">${p.name} is thinking…</p></div>`);
  learn?.onAiTurn();
  const ch = scene.character(p.id);
  if (ch) ch.thinking = true;
  await pause(700 + Math.random() * 800);
  if (ch) ch.thinking = false;
  if (t.aborted) return;
  scene.allLook(p.id);
  const a = learn?.aiAction() || aiDecide(t);
  if (a.action === 'bid') {
    const r = t.doBid(p.id, a.count, a.face, { swear: a.swear });
    if (ch) ch.tapBid(scene).then(() => r.tic && !t.aborted && t.phase === 'bidding' && ch.tic(scene, r.tic));
    const known = r.tic && run?.notesOn(p.name).some(n => n.tell && n.tic === r.tic);
    speak(p.id, r.swear ? 'angry' : 'calm', r.swear ? 5 : 3);
    stareRes = null;
    setTension(a.count > t.totalDice() * 0.42 ? 1 : 0);
    if (a.count >= Math.ceil(t.totalDice() * 0.5)) { const other = t.alive().find(q => !q.human && q.id !== p.id); if (other) aiEmote(other.id, 'eyes', 0.5); }
    sfx.bid();
    for (const q of t.players) if (q.id !== p.id) claimEls.get(q.id)?.classList.add('old');
    claimEls.get(p.id)?.classList.remove('old');
    bubble(p.id, `${r.swear ? '🤞 ' : ''}${a.count} × ${faceSvg(a.face, 22)}`);
    ticLine(p.id, r.tic, known);
    if (r.swear) { sfx.swear(); toast(`${p.name} swears on it: two dice ride on this bid`); }
    updateTags();
    if (r.tic && !FAST && !learn) tipOnce('tell', `Did you see that? <b>${p.name} ${TICS[r.tic].text}</b>. It could be nerves, or just a habit. One habit is their <b>tell</b>: tap a name to see what you’ve noticed.`);
    await pause(r.tic ? 1000 : 450);
  } else {
    const kind = a.action === 'spot' ? 'spot' : 'liar';
    clearCoach();
    bubble(p.id, kind === 'liar' ? 'LIAR!' : 'SPOT ON!', kind);
    ch?.slam(scene);
    stamp(kind);
    sfx.liar(); buzz(t.bid.by === 'you' ? [30, 50, 90] : 30); speak(p.id, 'angry', 3);
    scene.closeUp(p.id); scene.allLook(t.bid.by === 'you' ? null : t.bid.by);
    await pause(1000);
    if (t.aborted) return;
    await reveal(settle(t.challenge(p.id, kind)));
  }
}

/** Book the result at once, so closing the game during the reveal can't undo it. */
function settle(res) { if (!learn) { run.applyRound(res); saveRun(); } return res; }

function humanTurn() {
  return waitFor(res => {
    humanResolve = res; scene.allLook(null);
    const preset = learn?.humanPick();
    pick = preset || (table.bid ? { ...table.minBid() } : openingPick(table, 'you'));
    pick.touched = false;
    renderHuman();
    learn?.onHumanTurn();
  });
}
let pick = { count: 1, face: 2 };

function myDiceHtml(focus) {
  const h = table.human, lit = countingDice(table, h, focus);
  return `<div class="mydice ${pickMode ? 'pick' : ''}">${h.dice.map((d, i) => `<button data-i="${i}" class="${lit[i] ? 'lit' : ''}">${dieSvg(d, 40, table.isHidden(d) ? '?' : undefined)}</button>`).join('')}</div>`;
}

function renderHuman() {
  if (!myTurn()) return;
  const h = table.human, again = table.doubleArmed, b = table.bid;
  const err = table.checkBid(pick.count, pick.face);
  const odds = h.charms.includes('counter') && b ? table.humanOdds() : null;
  const canFidget = h.charms.includes('fidget') && !table.rf.fidget && table.canPreBid();
  const spotOn = !table.rules.noSpot;
  // The face in focus: the bid's face until you pick one yourself.
  const focus = b && !pick.touched ? b.face : pick.face;
  const q = quickRaises(table);
  const canSwear = table.swearing && !table.rf.sworn && !err, showStare = !!table.readable() && !learn;
  if (!canSwear) swearArmed = false;
  const lb = table.bids.at(-1), lp = lb && table.players.find(p => p.id === lb.by);
  const read = stareRes && lp?.id === stareRes.id ? { cls: stareRes.sure || (stareRes.cracked ? 'crack' : 'hold'), txt: stareRes.txt }
    : lb?.tic && lp && !lp.human ? (k => ({ cls: k ? 'crack' : '', txt: `${lp.name} ${TICS[lb.tic].text}.${k ? ' That’s their tell!' : ''}` }))(run?.notesOn(lp.name).some(n => n.tell && n.tic === lb.tic)) : null;
  const step = table.rules.raiseTwo || table.frozen ? 2 : 1;
  scene.markMine(table, focus);
  panel(`
    ${bidLine()}
    ${hintHtml(table, 'you', focus, { bid: b && focus === b.face ? b : null, faceSvg, odds: opts.hints })}
    ${odds != null ? `<div class="odds">🧮 Odds this bid is true: ${Math.round(odds * 100)}%</div>` : ''}
    ${myDiceHtml(focus)}
    ${pickMode ? `<div class="msg" style="color:var(--blue)">${pickMode === 'fidget' ? 'Tap a die to reroll it' : pickMode === 'nudge' ? 'Tap a die to turn it up by one' : pickMode === 'swap' ? 'Tap a die to swap away' : 'Tap an opponent to peek'} · <u id="cancelpick">cancel</u></div>` : ''}
    <div class="picker">
      <div class="count"><button id="minus" aria-label="One fewer">−</button><span class="n">${pick.count}</span><button id="plus" aria-label="One more">+</button></div>
      <div class="faces">${table.faces().map(f => `<button data-f="${f}" class="${f === pick.face ? 'sel' : ''}">${faceSvg(f, 30)}</button>`).join('')}</div>
    </div>
    ${b ? `<div class="quick"><button id="q-more" ${q.more ? '' : 'disabled'}>+${step} count${q.more ? ` · ${q.more.count}×${faceSvg(q.more.face, 16)}` : ''}</button><button id="q-higher" ${q.higher ? '' : 'disabled'}>Same count, higher face${q.higher ? ` · ${q.higher.count}×${faceSvg(q.higher.face, 16)}` : ''}</button></div>` : ''}
    ${!err && !again && !freezeArmed && !canFidget && (read || showStare) ? '' : `<div class="msg ${err ? 'err' : !again && !freezeArmed && !canFidget ? 'tipmsg' : ''}">${err || (again ? 'Double Down: raise again, or pass.' : freezeArmed ? '🧊 Freeze is on for this bid' : canFidget ? '<u id="fidget">🔄 Fidget: reroll a die</u>' : b ? 'Think there are fewer? Call LIAR. Otherwise, bid higher.' : 'You open: guess how many of one face are under all the cups.')}</div>`}
    ${read ? `<div class="msg read ${read.cls}">${read.txt}</div>` : ''}
    ${canSwear || showStare ? `<div class="nerve">${showStare ? `<button id="stare" ${table.canStare() ? '' : 'disabled'}>👁 Stare down <i>${table.stares}</i></button>` : ''}${canSwear ? `<button id="swear" class="${swearArmed ? 'on' : ''}">🤞 ${swearArmed ? 'Swearing: 2 dice' : 'Swear on it'}</button>` : ''}</div>` : ''}
    <div class="actions ${spotOn ? '' : 'two'}">
      <button class="btn" id="bid" ${err ? 'disabled' : ''}>Bid ${pick.count} × ${pick.face}</button>
      ${again ? `<button class="btn ghost" id="pass" style="grid-column:span ${spotOn ? 2 : 1}">Pass</button>` :
      `<button class="btn red" id="liar" ${b ? '' : 'disabled'}>LIAR${b?.swear ? ' ×2' : ''}</button>
      ${spotOn ? `<button class="btn felt" id="spot" ${b ? '' : 'disabled'}>SPOT ON</button>` : ''}`}
    </div>`);
  const setPick = (p, touched = true) => { pick = { ...p, touched }; renderHuman(); };
  on('#minus', () => setPick({ ...pick, count: Math.max(1, pick.count - 1) }, pick.touched));
  on('#plus', () => setPick({ ...pick, count: Math.min(table.totalDice() * 2, pick.count + 1) }, pick.touched));
  for (const el of document.querySelectorAll('[data-f]')) on(el, () => setPick({ ...pick, face: +el.dataset.f }));
  on('#q-more', () => q.more && setPick(q.more));
  on('#q-higher', () => q.higher && setPick(q.higher));
  for (const el of document.querySelectorAll('.mydice button')) on(el, () => pickDie(+el.dataset.i));
  on('#cancelpick', () => { pickMode = null; setPickTags(false); renderHuman(); });
  on('#fidget', () => { pickMode = 'fidget'; renderHuman(); });
  on('#bid', humanBid);
  on('#stare', stareDown);
  on('#swear', () => { swearArmed = !swearArmed; if (swearArmed) sfx.swear(); renderHuman(); });
  on('#pass', () => { if (!myTurn() || !table.doubleArmed || !tapOk()) return; table.passDouble(); finishHuman(); });
  on('#liar', () => humanChallenge('liar'));
  on('#spot', () => humanChallenge('spot'));
  hud();
  if (!learn && !FAST) {
    if (again) tipOnce('double', `<b>Double Down</b>: you may raise again straight away, once per round. Or tap <b>Pass</b>.`);
    else if (showStare && table.canStare() && run.stats.challengesWon + run.index > 0) tipOnce('stare', `Not sure? <b>👁 Stare</b> at the last bidder. Bluffers usually crack. You get ${table.stares} at each table.`);
    if (canSwear && run.index >= 1 && !b) tipOnce('swear', `New: <b>🤞 Swear on it</b>. They’ll be slower to call you, but whoever’s wrong loses <b>two</b> dice.`);
    if (!again && spotOn && b) tipOnce('spot', `New call: <b style="color:var(--teal)">SPOT ON</b>. Call it when you think the bid is <b>exactly</b> right. Right: win a lost die back. Wrong: lose a die.`);
  }
}

async function stareDown() {
  if (!myTurn() || !table.canStare() || !tapOk()) return;
  const t = table, r = t.stare(), p = t.players.find(q => q.id === r.id), ch = scene.character(r.id);
  staring = true; hud(); $('#panel').classList.add('wait'); clearCoach();
  sfx.heart(); buzz([20, 180, 20]); scene.allLook(null);
  scene.closeUp(r.id);
  await pause(550); sfx.heart();
  ch?.stared(scene, r.cracked); speak(r.id, r.cracked ? 'worried' : 'smug', r.cracked ? 4 : 2);
  await pause(1250);
  $('#panel').classList.remove('wait'); staring = false;
  if (t.aborted) return;
  scene.setView('seat');
  stareRes = { ...r, txt: r.cracked ? `${p.name} can’t meet your eye.` : `${p.name} stares right back.` };
  renderHuman();
}

function finishHuman() { pickMode = null; setPickTags(false); scene.markMine(table, null); clearCoach(); const r = humanResolve; humanResolve = null; r?.(); }

function humanBid() {
  if (!myTurn() || !tapOk()) return;
  try {
    const freeze = freezeArmed;
    const r = table.doBid('you', pick.count, pick.face, { freeze, swear: swearArmed });
    if (swearArmed) { sfx.swear(); toast('🤞 You swear on it: two dice ride on this bid'); }
    swearArmed = false; stareRes = null;
    for (const el of claimEls.values()) el.classList.add('old');
    bubble('you', `${r.swear || table.bid.swear ? '🤞 ' : ''}${pick.count} × ${faceSvg(pick.face, 22)}`); claimEls.get('you')?.classList.remove('old');
    setTension(pick.count > table.totalDice() * 0.42 ? 1 : 0);
    if (freeze) { run.useTrick('freeze'); freezeArmed = false; toast('🧊 Frozen: they must call Liar or raise by 2'); }
    sfx.bid();
    updateTags();
    if (r.again) { pick = { ...table.minBid(), touched: false }; renderHuman(); return; }
    finishHuman();
  } catch (e) { toast(e.message); }
}

async function humanChallenge(kind) {
  if (!myTurn() || !table.bid || table.doubleArmed || !tapOk()) return; // ignore double taps and stale buttons
  if (kind === 'spot' && table.rules.noSpot) return;
  stamp(kind); sfx.liar(); scene.shake(0.3); buzz(40);
  clearCoach();
  const stared = stareRes?.cracked, res = settle(table.challenge('you', kind)), t = table;
  if (!learn && res.correct) { if (stared && kind === 'liar') award('crack'); if (kind === 'spot') award('spot'); }
  pickMode = null; setPickTags(false); scene.markMine(table, null);
  panel('<div class="center"><p>Lifting the cups…</p></div>');
  if (!FAST) { const c = scene.character(res.bidder); c?.feel(res.kind === 'liar' && res.correct ? 'shock' : 'smug', 2); scene.closeUp(res.bidder); await pause(850); if (t.aborted) return; }
  // Show the reveal before handing control back, so the next round waits for “Next round”.
  await reveal(res);
  finishHuman();
}

async function pickDie(i) {
  if (!myTurn() || !tapOk()) return;
  if (pickMode === 'fidget') {
    table.fidget(i); pickMode = null; sfx.rattle(); await scene.refreshMine(table); renderHuman();
  } else if (pickMode === 'nudge') {
    try { table.trickNudge(i); } catch (e) { return toast(e.message); }
    run.useTrick('nudge'); pickMode = null; sfx.pop(); await scene.refreshMine(table); renderHuman();
  } else if (pickMode === 'swap') {
    const r = table.trickSwap(i); run.useTrick('swap'); pickMode = null;
    toast(`Swapped with ${nameOf(r.from)}`); sfx.rattle(); await scene.refreshMine(table); renderHuman();
  }
}

function setPickTags(onOff) { if (!table) return; for (const [id, el] of tagEls) el.classList.toggle('pick', onOff && !table.players.find(p => p.id === id).out); tagClick = onOff ? peekAt : null; }
function peekAt(id) {
  if (!myTurn() || pickMode !== 'peek') return;
  table.trickPeek(id); run.useTrick('peek'); pickMode = null; setPickTags(false);
  scene.showKnown(table); toast(`You peek under ${nameOf(id)}’s cup`); renderHuman();
}

function useTrick(k) {
  // Tricks only work on your own turn while bidding: never during a reveal or someone else's turn.
  if (!myTurn() || !run.tricks.includes(k)) return;
  if (k === 'freeze') { freezeArmed = !freezeArmed; renderHuman(); return; }
  if (k === 'shake') {
    if (!table.canPreBid()) return toast('Use it before you bid');
    if (!tapOk()) return;
    table.trickShake(); run.useTrick('shake'); sfx.rattle();
    scene.refreshMine(table).then(renderHuman); // renderHuman does nothing if the turn has moved on
    return;
  }
  if (k === 'truth') {
    if (!table.readable()) return toast('Nobody has bid yet');
    const r = table.trickTruth(); run.useTrick('truth'); sfx.pop();
    scene.character(r.id)?.feel(r.bluffing ? 'worried' : 'smug', 3);
    stareRes = { id: r.id, cracked: r.bluffing, sure: r.bluffing ? 'crack' : 'hold', txt: r.bluffing ? `🍯 ${nameOf(r.id)}’s bid is a lie.` : `🍯 ${nameOf(r.id)}’s bid is true.` };
    renderHuman(); return;
  }
  if (k === 'nudge' || k === 'swap') { pickMode = k; renderHuman(); return; }
  if (k === 'peek') { pickMode = 'peek'; setPickTags(true); renderHuman(); }
}

/* ------------------------------------------------------------ reveal */

/** What each step of the reveal shows and plays: the running total, and each player's own count. */
function tallyStep(res) {
  tally(0, res.bid, false);
  return (run, id, n, last) => { const over = run >= res.bid.count; if (last) { bubble(id, `<b>${n}</b>`, 'num'); if (!n) sfx.lift(); } else sfx.count(run, over); tally(run, res.bid, over); };
}

async function reveal(res) {
  const t = table;
  clearBubbles();
  $('#tags').classList.add('revealing');
  const face = res.bid.face;
  const counts = (die, pid) => {
    const st = scene.seat(pid); const own = st.meshes.map(m => m.userData.die);
    return dieCount(die, own, face, t.rules.wild);
  };
  await scene.setView('top');
  if (t.aborted) return;
  scene.hurry = false; $('#panel').classList.add('skippable');
  const skip = () => { scene.hurry = true; };
  addEventListener('pointerdown', skip);
  await scene.reveal(t, res, counts, tallyStep(res));
  removeEventListener('pointerdown', skip); $('#panel').classList.remove('skippable');
  if (t.aborted) return;
  buzz(res.losers.includes('you') ? [60, 50, 60] : 20);
  let head;
  const caller = nameOf(res.caller);
  if (res.kind === 'liar') head = `${caller} ${verb(res.caller, 'were', 'was')} ${res.correct ? 'right' : 'wrong'}!`;
  else head = res.correct ? 'Spot on!' : 'Not spot on';
  const youWon = (res.caller === 'you' && res.correct) || (res.bidder === 'you' && res.kind === 'liar' && !res.correct) || (!res.losers.includes('you') && res.losers.length);
  const cls = res.losers.includes('you') && !res.saved ? 'var(--red)' : 'var(--teal)';
  const txt = revealText(res, { meId: 'you', nameOf: id => nameOf(id), faceSvg, wild: t.rules.wild });
  const lines = [txt.counts, txt.why + (res.losers.length ? ' 🌶️' : '')];
  if (res.gainer && res.kind !== 'spot') lines.push(`${nameOf(res.gainer)} ${verb(res.gainer, 'win', 'wins')} a die back.`);
  for (const s of res.shattered) lines.push(`${s.pid === 'you' ? 'Your' : nameOf(s.pid) + '’s'} glass die shattered!`);
  if (!learn) lines.push(...lookBack(t));
  if (res.eliminated === 'you') lines.push(`<b style="color:var(--red)">You’re out of dice!</b>`);
  else if (res.eliminated) lines.push(`${nameOf(res.eliminated)} is out!`);
  panel(`<div class="result center">
    <h3 style="color:${cls}">${head}</h3>
    ${lines.map(l => `<p class="bidline small" style="min-height:0">${l}</p>`).join('')}
    ${res.notes.length && !learn ? `<p class="notes">🪙 ${res.notes.join(' · ')}</p>` : ''}
    ${!learn && res.repDelta ? `<p class="notes ${res.repDelta < 0 ? 'down' : 'up'}">🤝 Reputation ${res.repDelta > 0 ? '+' : '−'}${Math.abs(res.repDelta)} · ${repWord(run.rep)}</p>` : ''}
    <button class="btn" id="next" style="min-width:60%;margin-top:6px">${t.over ? 'Continue' : 'Next round'}</button></div>`);
  tally(res.total, res.bid, res.total >= res.bid.count);
  if (res.shattered.length) sfx.shatter();
  if (res.losers.includes('you') && !res.saved) { sfx.bad(); $('#panel').classList.add('shake'); setTimeout(() => $('#panel').classList.remove('shake'), 600); }
  else if (youWon) sfx.good();
  if (res.chips && !learn) { plus(`+${res.chips} 🪙`); sfx.chip(); }
  hud();
  updateTags();
  // Losers knock back a hot-sauce shot; whoever got it right celebrates. These animations
  // finish before the next round starts, so new dice never land mid-animation.
  const anims = [];
  for (const id of res.losers) {
    const c = scene.character(id);
    if (c) anims.push(c.drink(scene).then(() => { if (t.players.find(q => q.id === id).out) return c.slump(scene); }));
    else flash();
  }
  if (!learn && res.bluffs) { bump('bluffs', res.bluffs); award('firstBluff'); if (t.bids.some((b, i) => b.by === 'you' && b.swear && b.total < b.count && !(i === t.bids.length - 1 && res.kind === 'liar'))) award('oath'); }
  if (!learn && res.correct && res.caller === 'you') bump('calls');
  if (!learn && res.correct && res.kind === 'liar' && res.bidder === 'you') bump('caught');
  const winner = res.correct ? res.caller : res.bidder;
  if (!res.losers.includes(winner)) scene.character(winner)?.cheer(scene);
  if (winner !== 'you' && !res.losers.includes(winner)) aiEmote(winner, res.losers.includes('you') ? 'lol' : 'smirk', 0.6);
  for (const id of res.losers) if (id !== 'you') aiEmote(id, Math.random() < .5 ? 'hot' : 'grr', 0.45);
  for (const id of res.losers) {
    for (const x of res.lost.filter(q => q.pid === id)) anims.push(scene.loseDie(id, x.die));
  }
  learn?.afterReveal(res);
  await waitFor(r => { on('#next', () => { if (!tapOk()) return; const b = $('#next'); if (b) b.disabled = true; r(); }); if (FAST) setTimeout(r, 900); });
  await Promise.race([Promise.all(anims).catch(() => {}), wait(FAST ? 50 : 2500)]);
  clearCoach();
}

/** What this round taught you: which habits went with a bluff, and any tell you've just worked out. */
let knownTells = new Set();
function lookBack(t) {
  const out = [];
  for (const b of t.bids) if (b.tic) {
    const name = nameOf(b.by), tell = run.notesOn(name).find(n => n.tell && n.shown);
    const key = `${run.seed}-${name}`;
    if (tell && !knownTells.has(key)) { knownTells.add(key); award('tell'); out.unshift(`<span class="learned">📖 ${name}’s tell: ${TICS[tell.tic].name.toLowerCase()}</span>`); }
    else out.push(`<span class="soft">📖 ${name} ${TICS[b.tic].text}: ${b.shaky ? 'it was a stretch' : 'they had the dice'}</span>`);
  }
  return out.slice(0, 2);
}

/* ------------------------------------------------------------ end of table, shop, results */

async function endTable(startDice) {
  const won = !table.human.out;
  if (learn) { const l = learn; document.body.classList.add('full'); return l.finish(won); }
  if (won) {
    bump('tables'); award('firstTable'); if (run.boss) award('boss');
    if (table.human.dice.length >= startDice && !table.human.lost.length) award('clean');
    if (repWord(run.rep) === 'Crooked') award('crook'); if (repWord(run.rep) === 'Honest') award('saint');
  }
  const out = run.finishTable(won);
  saveRun(); setTension(0);
  document.body.classList.add('full');
  if (won) {
    sfx.win();
    showScreen(`<div class="logo" style="font-size:72px;margin-top:20px">TABLE<br><span>WON</span></div>
      <div class="card" id="pay"></div>
      <div class="big-chips" id="total">🪙 ${run.chips - out.total}</div>
      <button class="btn" id="go" hidden>${out.runWon ? 'Finish the run' : 'To the shop'}</button>`);
    let shown = run.chips - out.total;
    for (const [label, n] of out.lines) {
      await pause(420);
      $('#pay').insertAdjacentHTML('beforeend', `<div class="payline"><span>${label}</span><b>${n < 0 ? '−' : '+'}${Math.abs(n)}</b></div>`);
      if (n < 0) { shown += n; $('#total').textContent = `🪙 ${shown}`; }
      for (let i = 0; i < n; i++) { shown++; $('#total').textContent = `🪙 ${shown}`; sfx.chip(); await pause(60); }
    }
    for (const p of out.prizes) { await pause(300); $('#pay')?.insertAdjacentHTML('beforeend', `<div class="payline prize"><span>${p}</span></div>`); sfx.buy(); }
    if (!$('#go')) return;
    $('#go').hidden = false;
    on('#go', () => (out.runWon ? victory() : shopScreen()));
    if (FAST) setTimeout(() => $('#go')?.click(), 20);
  } else if (run.status === 'lost') {
    gameOver();
  } else {
    sfx.bad();
    showScreen(`<div class="logo" style="font-size:80px;margin-top:30px">BUSTED</div>
      <div class="card"><h2>You’re out of dice</h2><p>${out.sock ? 'Your Lucky Sock took the hit: <b>no heart lost</b>.' : 'Table lost, <b style="color:#ff6a5f">−1 heart</b>.'} You can retry this table${run.hearts === 1 ? ', but it’s your last heart' : ''}.</p><p class="pill red" style="align-self:flex-start">${hearts(run.hearts)}</p></div>
      <button class="btn" id="go">Back to the map · retry</button>`);
    on('#go', mapScreen);
  }
}

function offerHtml(o, i) {
  const info = o.kind === 'charm' ? CHARMS[o.key] : o.kind === 'trick' ? TRICKS[o.key] : DIE_TYPES[o.key];
  const icon = o.kind === 'die' ? dieSvg({ type: o.key, face: 5, face2: 2, loadedFace: 5 }, 44) : info.icon;
  const tag = o.kind === 'die' ? 'Die' : o.kind === 'trick' ? 'Trick' : 'Charm';
  return `<div class="offer ${o.sold ? 'sold' : ''}"><span class="tagline">${tag}</span><div class="ic">${icon}</div><div class="nm">${info.name}</div><div class="ds">${info.desc}</div>
    <button class="btn small" data-buy="${i}" ${o.sold || run.chips < o.price ? 'disabled' : ''}>${o.sold ? 'Sold' : `Buy · ${o.price} 🪙`}</button></div>`;
}

function shopScreen() {
  document.body.classList.add('full');
  run.status = 'shop'; saveRun();
  const all = [...run.shop.offers, ...run.shop.tricks];
  showScreen(`
    <div class="main"><div class="row" style="justify-content:space-between"><h2 style="margin:0;font:400 46px var(--head);letter-spacing:.04em">THE BACK ROOM</h2><span class="pill gold" style="font-size:20px">🪙 ${run.chips}</span></div>
    <div class="offers">${all.map(offerHtml).join('')}</div>
    <button class="btn ghost" id="reroll" ${run.chips < run.rerollCost() ? 'disabled' : ''}>New stock · ${run.rerollCost()} 🪙</button></div>
    <div class="side"><div class="card"><span class="tagline">Your dice</span><div class="kit">${run.bag.map(d => dieSvg(d, 38)).join('')}</div>
      <span class="tagline">Charms ${run.charms.length}/5</span>
      <div class="kit">${run.charms.map((k, i) => `<button class="btn ghost small" data-sell="${i}">${CHARMS[k].icon} ${CHARMS[k].name} · sell +${Math.floor(CHARMS[k].price / 2)}</button>`).join('') || '<span class="tagline">None</span>'}</div>
      <span class="tagline">Tricks ${run.tricks.length}/2</span>
      <div class="kit">${run.tricks.map(k => `<span class="pill" style="color:var(--blue)">${TRICKS[k].icon} ${TRICKS[k].name}</span>`).join('') || '<span class="tagline">None</span>'}</div></div>
    <button class="btn" id="next">Next table →</button></div>`, 'wide shop');
  for (const b of document.querySelectorAll('[data-buy]')) on(b, () => buy(all[+b.dataset.buy]));
  for (const b of document.querySelectorAll('[data-sell]')) on(b, () => { run.sellCharm(+b.dataset.sell); sfx.chip(); shopScreen(); });
  on('#reroll', () => { try { run.reroll(); sfx.rattle(); shopScreen(); } catch (e) { toast(e.message); } });
  on('#next', () => { run.leaveShop(); mapScreen(); });
}

function buy(o) {
  const done = args => { try { run.buy(o, args); sfx.buy(); plus(`-${o.price} 🪙`); shopScreen(); } catch (e) { toast(e.message); } };
  if (o.kind !== 'die') return done();
  const m = modal(`<h2>Replace which die?</h2><p>Your new ${DIE_TYPES[o.key].name} die takes its place.</p>
    <div class="kit" style="justify-content:center">${run.bag.map((d, i) => `<button class="btn ghost small" data-slot="${i}" style="padding:4px">${dieSvg(d, 40)}</button>`).join('')}</div>`,
    [['Cancel', 'btn ghost', c => c()]]);
  for (const b of m.querySelectorAll('[data-slot]')) on(b, () => {
    const slot = +b.dataset.slot; m.remove();
    if (o.key !== 'loaded') return done({ slot });
    const m2 = modal(`<h2>Which face?</h2><p>Your Loaded die will roll it twice as often.</p>
      <div class="faces" style="justify-content:center">${[1, 2, 3, 4, 5, 6].map(f => `<button data-lf="${f}">${faceSvg(f, 40)}</button>`).join('')}</div>`, [['Cancel', 'btn ghost', c => c()]]);
    for (const fb of m2.querySelectorAll('[data-lf]')) on(fb, () => { m2.remove(); done({ slot, loadedFace: +fb.dataset.lf }); });
  });
}

function resultHtml(r) {
  const s = run.stats, line = (a, b) => `<div class="payline"><span>${a}</span><b>${b}</b></div>`;
  return `<div class="big-chips">${r.score}<small> points${r.best ? ' · your best' : ''}</small></div>
    ${run.daily ? `<p class="msg">${r.counted ? 'That’s your score for today.' : `Practice go. Today’s score stays at ${records().daily[run.daily]}.`}</p>` : ''}
    ${r.opened ? `<div class="card" style="border-color:var(--brass)"><h2>🔥 ${r.opened.name} opened</h2><p>${r.opened.desc}</p></div>` : ''}
    <div class="card">${line('Tables won', `${s.tablesWon} of 9`)}${line('Bluffs you got away with', s.bluffs)}${line('Times caught', s.caught)}${line('Correct calls', s.challengesWon)}${line('Reputation', repWord(run.rep))}</div>
    <button class="btn" id="go">${run.daily ? 'Back to the title' : 'New run'}</button><button class="btn ghost" id="share">Share</button>`;
}
function share(score) {
  const text = `Bluff Run${run.daily ? ` daily, ${run.daily}` : ''}: ${score} points, ${run.stats.tablesWon} of 9 tables, ${run.stats.bluffs} bluffs got away with.`;
  if (navigator.share) navigator.share({ text }).catch(() => {});
  else navigator.clipboard?.writeText(text).then(() => toast('Copied'), () => toast(text, 5000));
}
function endScreen(head, line) {
  localStorage.removeItem(saveKey(run));
  const r = finishRun(run);
  showScreen(`${head}<p style="text-align:center;margin:0">${line}</p>${resultHtml(r)}`);
  on('#go', title); on('#share', () => share(r.score));
}
function victory() { sfx.win(); endScreen('<div class="logo" style="margin-top:20px">YOU<br>WIN</div>', 'You cleared all nine tables. Nobody calls your bluff.'); }
function gameOver() { sfx.bad(); endScreen('<div class="logo" style="margin-top:20px;color:var(--red)">RUN<br>OVER</div>', `You ran out of dice at table ${run.index + 1} of 9, and that was your last heart.`); }

const tables = createTables({
  scene, $, on, showScreen, hideScreen, panel, toast, stamp, flash, bubble, clearBubbles, buildTags, updateTags, faceSvg, dieSvg, showEmote, modal, pause, FAST,
  diceHud: n => diceHud(n), resetDiceHud: () => { lastDice = null; },
  title: () => title(), tally, tallyStep, ticLine, claims: () => claimEls, speak, settings, howTo, finishCards, buzz, setTension, hintsOn: () => opts.hints,
  avatar: () => avatar,
  table: () => table,
  setTable: t => { table = t; }
});

title();
if (tables.invited) avatar ? tables.accept() : picker(tables.accept);

// Testing hook.
window.__bluff = { get run() { return run; }, get table() { return table; }, get tables() { return tables; }, get learn() { return learn; }, scene, map: () => mapScreen(), get opts() { return opts; } };
