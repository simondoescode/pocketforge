// Bluff Run: screens, turn flow and input. Rules live in engine.js, the 3D table in scene.js.
import '@fontsource/bebas-neue/latin-400.css';
import '@fontsource/barlow-condensed/latin-500.css';
import '@fontsource/barlow-condensed/latin-700.css';
import './style.css';
import { Run, aiDecide, dieCount, rng, CHARMS, TRICKS, DIE_TYPES, BOSSES, RUN, PERSONALITIES } from './engine.js';
import { TableScene, DIE_LOOK } from './scene.js';
import { sfx, unlockAudio, setMuted, isMuted } from './sfx.js';
import { SPECIES, HATS, EYES, NECK, JACKETS, DEFAULT_AVATAR, LOOKS, portrait, livePreview } from './characters.js';
import { createTables } from './multi.js';
import { hintHtml, openingPick, quickRaises, stripHtml, revealText, countingDice, coach, clearCoach, tipOnce } from './hints.js';
import { createLearn, LEARNED } from './learn.js';

const $ = s => document.querySelector(s);
const wait = ms => new Promise(r => setTimeout(r, ms));
const SAVE = 'bluff-run-save', OPTS = 'bluff-run-opts', AVATAR = 'bluff-run-avatar';
const FAST = new URLSearchParams(location.search).has('fast'); // used by automated tests
const pause = ms => wait(FAST ? Math.min(ms, 30) : ms);

const scene = new TableScene($('#scene'));
let run = null, table = null;
let opts = { sound: true };
try { opts = { ...opts, ...JSON.parse(localStorage.getItem(OPTS) || '{}') }; } catch {}
setMuted(!opts.sound);
let avatar = null;
try { avatar = JSON.parse(localStorage.getItem(AVATAR)); } catch {}
const lookOf = p => p.human ? (avatar || DEFAULT_AVATAR) : (LOOKS[p.boss] || LOOKS[p.name] || LOOKS.Moss);
addEventListener('pointerdown', unlockAudio, { capture: true });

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
  setTimeout(() => el.remove(), 1250); navigator.vibrate?.([40, 60, 40]);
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

function saveRun() { try { if (run && ['map', 'shop'].includes(run.status)) localStorage.setItem(SAVE, JSON.stringify(run)); else localStorage.removeItem(SAVE); } catch {} }
function loadRun() { try { const o = JSON.parse(localStorage.getItem(SAVE)); return o ? Run.fromJSON(o) : null; } catch { return null; } }

const strip = document.createElement('div'); strip.id = 'strip'; strip.hidden = true; document.body.appendChild(strip);
function showScreen(html) { scene.paused = true; document.body.classList.add('menus'); closeEmotes(); clearCoach(); strip.hidden = true; const s = $('#screen'); s.innerHTML = `<div class="in">${html}</div>`; s.hidden = false; s.scrollTop = 0; $('#hud').hidden = true; $('#panel').hidden = true; $('#tags').hidden = true; }
function hideScreen() { scene.paused = false; document.body.classList.remove('menus'); emoteButton(); $('#screen').hidden = true; $('#hud').hidden = false; $('#panel').hidden = false; $('#tags').hidden = false; strip.hidden = false; }
function panel(html) { $('#panel').innerHTML = html; }
const on = (sel, fn) => { const e = typeof sel === 'string' ? $(sel) : sel; if (e) e.onclick = ev => { sfx.click(); fn(ev); }; };

/* ------------------------------------------------------------ title */

function title() {
  run = null; table = null;
  document.body.classList.add('full');
  const saved = loadRun();
  const me = avatar || DEFAULT_AVATAR;
  showScreen(`
    <div class="logo">BLUFF<br><span>RUN</span><small>Liar’s dice · nine tables · one lamp</small></div>
    <button class="card" id="who" style="flex-direction:row;align-items:center;gap:12px;text-align:left;color:var(--ink)">
      <img src="${portrait(me)}" width="72" height="72" style="border-radius:50%;border:2px solid var(--brass);background:#2a1a10">
      <span style="flex:1"><span class="tagline">Playing as</span><br><span style="font:400 28px var(--head)">${SPECIES[me.species].name}</span></span>
      <span style="color:var(--brass);font-weight:700">Change ›</span>
    </button>
    <button class="btn" id="new">New run · liar’s dice</button>
    ${saved ? `<button class="btn ghost" id="cont">Continue · table ${saved.index + 1} of 9</button>` : ''}
    <div class="row"><button class="btn ghost" id="cards" style="flex:1">🃏 Card table</button><button class="btn ghost" id="friends" style="flex:1">👥 With friends</button></div>
    <button class="btn ghost" id="learn">🎓 Learn to play</button>
    <div class="row" style="justify-content:center">
      <button class="link" id="how">Rules</button>
      <button class="link" id="snd">Sound: ${opts.sound ? 'on' : 'off'}</button>
      <a class="link" href="../../">All apps</a>
    </div>`);
  on('#who', () => picker(title));
  on('#new', () => {
    localStorage.removeItem(SAVE);
    const go = () => { run = new Run(); mapScreen(); };
    // The first New run on a phone starts with the practice table (skippable).
    const first = () => (localStorage.getItem(LEARNED) || FAST ? go() : startLearn(go));
    avatar ? first() : picker(first);
  });
  on('#cont', () => { run = loadRun(); run.status === 'shop' ? shopScreen() : mapScreen(); });
  on('#cards', () => (avatar ? tables.soloCards() : picker(() => tables.soloCards())));
  on('#friends', () => (avatar ? tables.menu() : picker(() => tables.menu())));
  on('#how', () => howTo());
  on('#learn', () => (avatar ? startLearn(title, true) : picker(() => startLearn(title, true))));
  on('#snd', () => { opts.sound = !opts.sound; setMuted(!opts.sound); localStorage.setItem(OPTS, JSON.stringify(opts)); title(); });
}

/* ------------------------------------------------------------ character picker */

let preview = null;
function picker(done) {
  const look = { ...(avatar || DEFAULT_AVATAR) };
  preview?.stop();
  showScreen(`
    <h2 style="margin:0;font:400 40px var(--head);text-align:center">Pick your regular</h2>
    <canvas class="preview" id="pv"></canvas>
    <div class="card" id="opts"></div>
    <button class="btn" id="done">Take a seat</button>`);
  preview = livePreview($('#pv'));
  preview.set(look);
  const draw = () => {
    const sp = SPECIES[look.species];
    const group = (title, html) => `<span class="tagline">${title}</span>${html}`;
    $('#opts').innerHTML = [
      group('Animal', `<div class="choices">${Object.keys(SPECIES).map(k => `<button class="face-btn ${k === look.species ? 'on' : ''}" data-sp="${k}" title="${SPECIES[k].name}" style="background-image:url(${portrait({ ...look, species: k, fur: 0, hat: 'none', eyes: 'none' }, 120)})"></button>`).join('')}</div>`),
      group('Fur', `<div class="choices">${sp.furs.map((c, i) => `<button class="swatch ${i === look.fur % sp.furs.length ? 'on' : ''}" data-fur="${i}" style="background:${c}"></button>`).join('')}</div>`),
      group('Jacket', `<div class="choices">${JACKETS.map((c, i) => `<button class="swatch ${i === look.jacket ? 'on' : ''}" data-jk="${i}" style="background:${c}"></button>`).join('')}</div>`),
      group('Hat', `<div class="choices">${Object.entries(HATS).map(([k, n]) => `<button class="choice ${k === look.hat ? 'on' : ''}" data-hat="${k}">${n}</button>`).join('')}</div>`),
      group('Eyes', `<div class="choices">${Object.entries(EYES).map(([k, n]) => `<button class="choice ${k === look.eyes ? 'on' : ''}" data-eye="${k}">${n}</button>`).join('')}</div>`),
      group('Neck', `<div class="choices">${Object.entries(NECK).map(([k, n]) => `<button class="choice ${k === look.neck ? 'on' : ''}" data-neck="${k}">${n}</button>`).join('')}</div>`)
    ].join('');
    const bind = (attr, key, num) => document.querySelectorAll(`[data-${attr}]`).forEach(b => on(b, () => { look[key] = num ? +b.dataset[attr] : b.dataset[attr]; if (key === 'species') look.fur = 0; preview.set(look); draw(); }));
    bind('sp', 'species'); bind('fur', 'fur', true); bind('jk', 'jacket', true); bind('hat', 'hat'); bind('eye', 'eyes'); bind('neck', 'neck');
  };
  draw();
  on('#done', () => { avatar = look; localStorage.setItem(AVATAR, JSON.stringify(look)); preview.cheer(); sfx.good(); setTimeout(() => { preview.stop(); preview = null; done(); }, 500); });
}

function howTo(after) {
  modal(`<h2>How to play</h2>
    <p><b>1.</b> Everyone rolls dice under a cup. You only see your own.</p>
    <p><b>2.</b> On your turn, guess how many of one face are under <b>all</b> the cups together. “4 × 5” means “there are at least four 5s on the table”. <b>1s are wild</b> and count as every face.</p>
    <p><b>3.</b> The next player must go higher (more dice, or the same number of a higher face), or call <b style="color:var(--red)">LIAR</b>.</p>
    <p><b>4.</b> On LIAR, every cup lifts. Bid too high? The bidder loses a die. Bid true? The caller loses one.</p>
    <p style="color:var(--soft)">Tip: you have 5 dice and each face (counting 1s) turns up about a third of the time. With 11 dice in play, about 4 of any face is a safe guess.</p>
    <p>Lose all your dice and you lose the table and a heart, then try it again. Last one with dice wins the table. <b style="color:var(--teal)">SPOT ON</b> (from table 2) is optional: call it when you think the bid is exactly right, to win a die back.</p>`,
    [['Got it', 'btn', close => { close(); after?.(); }]]);
}

function modal(html, buttons) {
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `<div class="card">${html}<div class="row wrap" style="margin-top:6px"></div></div>`;
  const row = m.querySelector('.row');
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
function abortTable() { if (table) table.aborted = true; for (const w of [...waiters]) w(); humanResolve = null; pickMode = null; }

/* ------------------------------------------------------------ map */

function kitHtml() {
  const bag = run.bag.map(d => `<span title="${DIE_TYPES[d.type].name}">${dieSvg(d, 34)}</span>`).join('');
  const charms = run.charms.length ? run.charms.map(k => `<span class="pill">${CHARMS[k].icon} ${CHARMS[k].name}</span>`).join('') : '<span class="tagline">No charms yet</span>';
  const tricks = run.tricks.map(k => `<span class="pill" style="color:var(--blue)">${TRICKS[k].icon} ${TRICKS[k].name}</span>`).join('');
  return `<div class="kit">${bag}</div><div class="kit">${charms}${tricks}</div>`;
}

function mapScreen() {
  document.body.classList.add('full');
  run.status = 'map'; saveRun();
  const s = run.spec, boss = run.boss;
  const acts = [1, 2, 3].map(a => `<div class="act"><span class="lbl">Act ${a}</span>${RUN.map((r, i) => r.act !== a ? '' :
    `<div class="node ${i < run.index ? 'done' : i === run.index ? 'now' : ''} ${r.boss ? 'boss' : ''}">${i < run.index ? '✓' : r.boss ? '☠' : i + 1}</div>`).join('')}</div>`).join('');
  showScreen(`
    <div class="stats"><span class="pill red">${hearts(run.hearts)}</span><span class="pill gold">🪙 ${run.chips}</span></div>
    <div class="chalk"><span class="tagline">Tonight’s tables</span><div class="acts">${acts}</div></div>
    <div class="chalk">
      <span class="tagline">Next: table ${run.index + 1} of 9</span>
      <div class="row">${boss ? `<img src="${portrait(LOOKS[s.boss])}" width="72" height="72" style="border-radius:50%;border:2px solid #ff8a80;background:#2a1a10">` : ''}
      <div><h2>${boss ? boss.name : s.opps.length + ' regulars'}</h2>
      <p>${s.opps.length} opponent${s.opps.length > 1 ? 's' : ''} with ${s.opps.join(', ')} dice. You have ${run.bag.length}.</p></div></div>
      ${boss ? `<p style="color:#ff8a80">Curse: ${boss.desc}</p>` : ''}
    </div>
    <div class="card"><span class="tagline">Your kit</span>${kitHtml()}</div>
    <button class="btn" id="sit">Sit down</button>
    <button class="link" id="quit">Back to title</button>`);
  on('#sit', async () => { await askMotion(); playTable(); });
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

let tagEls = new Map();
function buildTags() {
  const box = $('#tags'); box.innerHTML = ''; tagEls = new Map();
  for (const p of table.players) {
    if (p.human) continue;
    const el = document.createElement('div');
    el.className = 'tag' + (p.boss ? ' boss' : '');
    el.innerHTML = `<div class="plate"><div class="nm">${p.name}</div><div class="ps">${p.boss ? BOSSES[p.boss].desc : (p.ai === false ? 'Friend' : PERSONALITIES[p.personality]?.name || 'Regular')}</div><div class="dc"></div></div><div class="bubble-slot" style="position:relative"></div>`;
    el.onclick = () => tagClick?.(p.id);
    box.appendChild(el); tagEls.set(p.id, el);
  }
  updateTags();
}
let tagClick = null;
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
function bubble(id, html, cls = '') {
  const el = tagEls.get(id); if (!el) return;
  el.querySelector('.bubble-slot').innerHTML = `<div class="bubble ${cls}">${html}</div>`;
}
function clearBubbles() { for (const el of tagEls.values()) el.querySelector('.bubble-slot').innerHTML = ''; }
(function placeTags() {
  requestAnimationFrame(placeTags);
  if (!table || $('#tags').hidden) return;
  for (const [id, el] of tagEls) { const p = scene.screenPos(id, 1.25); if (p) { el.style.left = Math.round(Math.min(innerWidth - 50, Math.max(50, p.x))) + 'px'; el.style.top = Math.round(Math.max(128, p.y)) + 'px'; } }
})();

/* ------------------------------------------------------------ HUD */

let lastDice = null;
function diceHud(n) {
  // Your dice count ticks down with a shake when you lose one.
  const drop = lastDice != null && n < lastDice;
  lastDice = n;
  return `<span class="pill dice ${drop ? 'drop' : ''} ${n <= 1 ? 'low' : ''}" id="mydice" title="Your dice">🎲 ${n}${drop ? '<em>−1</em>' : ''}</span>`;
}

function hud() {
  if (learn) {
    $('#hud').innerHTML = `<span class="me" style="background-image:url(${portrait(avatar || DEFAULT_AVATAR, 96)})"></span>
      <span class="pill">🎓 Practice · nothing at risk</span>${diceHud(table.human.dice.length)}`;
    return;
  }
  const usable = k => {
    if (!table || table.phase !== 'bidding' || !table.players[table.turn]?.human) return false;
    if (table.aborted || !humanResolve) return false;
    if (k === 'shake' || k === 'swap') return table.canPreBid();
    if (k === 'freeze') return true;
    return true;
  };
  $('#hud').innerHTML = `
    <span class="me" style="background-image:url(${portrait(avatar || DEFAULT_AVATAR, 96)})"></span>
    <span class="pill red">${hearts(run.hearts)}</span>
    <span class="pill gold" id="chips">🪙 ${run.chips}</span>
    <span class="pill">${run.index + 1}/9${run.boss ? ' ☠' : ''}</span>
    ${diceHud(table.human.dice.length)}
    ${run.tricks.map((k, i) => `<button class="trick ${freezeArmed && k === 'freeze' ? 'on' : ''}" data-t="${k}" ${usable(k) ? '' : 'disabled'}>${TRICKS[k].icon} ${TRICKS[k].name}</button>`).join('')}
    <div class="charms">${run.charms.map(k => `<button class="charm" data-c="${k}">${CHARMS[k].icon}</button>`).join('')}</div>`;
  for (const b of document.querySelectorAll('[data-c]')) on(b, () => toast(`${CHARMS[b.dataset.c].name}: ${CHARMS[b.dataset.c].desc}`, 3000));
  for (const b of document.querySelectorAll('[data-t]')) on(b, () => useTrick(b.dataset.t));
}

/* ------------------------------------------------------------ table flow */

let freezeArmed = false, pickMode = null, humanResolve = null;
// One action per tap: a double tap can't bid twice, spend Double Down, or call LIAR twice.
let lockUntil = 0;
const tapOk = () => { const now = performance.now(); if (now < lockUntil) return false; lockUntil = now + 380; return true; };
const myTurn = () => !!humanResolve && table && !table.aborted && table.phase === 'bidding' && table.players[table.turn]?.human;

async function playTable() {
  document.body.classList.remove('full');
  const t = table = learn ? learn.makeTable() : run.newTable();
  lastDice = null;
  scene.resize();
  scene.setup(t);
  scene.setView('seat', 0);
  hideScreen(); buildTags(); hud();
  if (!learn) {
    toast(run.boss ? `${run.boss.name}: ${run.boss.desc}` : `Table ${run.index + 1}: ${t.players.length - 1} opponents`, 2600);
    if (!FAST) {
      if (run.boss) tipOnce('boss-' + run.spec.boss, `<b>${run.boss.name}</b> is a boss. ${run.boss.desc} The curse only lasts for this table.`);
      if (run.charms.length) tipOnce('charms', `Your <b>charms</b> (top right) work by themselves. Tap one to read what it does.`);
      if (run.tricks.length) tipOnce('tricks', `<b>Tricks</b> are one-use. Tap one on your turn, before you bid for Shake Again and Swap.`);
    }
  }
  while (!t.over) {
    t.startRound(); freezeArmed = false; pickMode = null;
    $('#tags').classList.remove('revealing');
    scene.setView('seat');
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
    sfx.thud();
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
  await endTable();
}

function bidLine() {
  const b = table.bid;
  if (!b) return `<div class="bidline">No bid yet: ${table.players[table.turn].human ? 'you open' : nameOf(table.players[table.turn].id) + ' opens'}</div>`;
  return `<div class="bidline">${verb(b.by, 'You bid', nameOf(b.by) + ' bids')} <b>${b.count} ×</b> ${faceSvg(b.face, 28)}${table.frozen ? ' <span style="color:var(--blue)">🧊 frozen</span>' : ''}</div>`;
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
  const a = learn?.aiAction() || aiDecide(t);
  if (a.action === 'bid') {
    t.doBid(p.id, a.count, a.face);
    ch?.tapBid(scene);
    if (a.count >= Math.ceil(t.totalDice() * 0.5)) { const other = t.alive().find(q => !q.human && q.id !== p.id); if (other) aiEmote(other.id, 'eyes', 0.5); }
    sfx.bid();
    bubble(p.id, `${a.count} × ${faceSvg(a.face, 22)}`);
    updateTags();
    await pause(450);
  } else {
    const kind = a.action === 'spot' ? 'spot' : 'liar';
    clearCoach();
    bubble(p.id, kind === 'liar' ? 'LIAR!' : 'SPOT ON!', kind);
    ch?.slam(scene);
    stamp(kind);
    sfx.liar();
    await pause(900);
    if (t.aborted) return;
    await reveal(t.challenge(p.id, kind));
  }
}

function humanTurn() {
  return waitFor(res => {
    humanResolve = res;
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
  return `<div class="mydice ${pickMode ? 'pick' : ''}">${h.dice.map((d, i) => `<button data-i="${i}" class="${lit[i] ? 'lit' : ''}">${dieSvg(d, 40, table.rules.hideSixes && d.face === 6 && d.type !== 'split' ? '?' : undefined)}</button>`).join('')}</div>`;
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
  const step = table.rules.raiseTwo || table.frozen ? 2 : 1;
  scene.markMine(table, focus);
  panel(`
    ${bidLine()}
    ${hintHtml(table, 'you', focus, { bid: b && focus === b.face ? b : null, faceSvg })}
    ${odds != null ? `<div class="odds">🧮 Odds this bid is true: ${Math.round(odds * 100)}%</div>` : ''}
    ${myDiceHtml(focus)}
    ${pickMode ? `<div class="msg" style="color:var(--blue)">${pickMode === 'fidget' ? 'Tap a die to reroll it' : pickMode === 'swap' ? 'Tap a die to swap away' : 'Tap an opponent to peek'} · <u id="cancelpick">cancel</u></div>` : ''}
    <div class="picker">
      <div class="count"><button id="minus" aria-label="One fewer">−</button><span class="n">${pick.count}</span><button id="plus" aria-label="One more">+</button></div>
      <div class="faces">${table.faces().map(f => `<button data-f="${f}" class="${f === pick.face ? 'sel' : ''}">${faceSvg(f, 30)}</button>`).join('')}</div>
    </div>
    ${b ? `<div class="quick"><button id="q-more" ${q.more ? '' : 'disabled'}>+${step} count${q.more ? ` · ${q.more.count}×${faceSvg(q.more.face, 16)}` : ''}</button><button id="q-higher" ${q.higher ? '' : 'disabled'}>Same count, higher face${q.higher ? ` · ${q.higher.count}×${faceSvg(q.higher.face, 16)}` : ''}</button></div>` : ''}
    <div class="msg ${err ? 'err' : !again && !freezeArmed && !canFidget ? 'tipmsg' : ''}">${err || (again ? 'Double Down: raise again, or pass.' : freezeArmed ? '🧊 Freeze is on for this bid' : canFidget ? '<u id="fidget">🔄 Fidget: reroll a die</u>' : b ? 'Think there are fewer? Call LIAR. Otherwise, bid higher.' : 'You open: guess how many of one face are under all the cups.')}</div>
    <div class="actions ${spotOn ? '' : 'two'}">
      <button class="btn" id="bid" ${err ? 'disabled' : ''}>Bid ${pick.count} × ${pick.face}</button>
      ${again ? `<button class="btn ghost" id="pass" style="grid-column:span ${spotOn ? 2 : 1}">Pass</button>` :
      `<button class="btn red" id="liar" ${b ? '' : 'disabled'}>LIAR</button>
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
  on('#pass', () => { if (!myTurn() || !table.doubleArmed || !tapOk()) return; table.passDouble(); finishHuman(); });
  on('#liar', () => humanChallenge('liar'));
  on('#spot', () => humanChallenge('spot'));
  hud();
  if (!learn && !FAST) {
    if (again) tipOnce('double', `<b>Double Down</b>: you may raise again straight away, once per round. Or tap <b>Pass</b>.`);
    else if (spotOn && b) tipOnce('spot', `New call: <b style="color:var(--teal)">SPOT ON</b>. Call it when you think the bid is <b>exactly</b> right. Right: win a lost die back. Wrong: lose a die.`);
  }
}

function finishHuman() { pickMode = null; setPickTags(false); scene.markMine(table, null); clearCoach(); const r = humanResolve; humanResolve = null; r?.(); }

function humanBid() {
  if (!myTurn() || !tapOk()) return;
  try {
    const freeze = freezeArmed;
    const r = table.doBid('you', pick.count, pick.face, { freeze });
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
  stamp(kind); sfx.liar(); scene.shake(0.3);
  clearCoach();
  const res = table.challenge('you', kind);
  pickMode = null; setPickTags(false); scene.markMine(table, null);
  panel('<div class="center"><p>Lifting the cups…</p></div>');
  // Show the reveal before handing control back, so the next round waits for “Next round”.
  await reveal(res);
  finishHuman();
}

async function pickDie(i) {
  if (!myTurn() || !tapOk()) return;
  if (pickMode === 'fidget') {
    table.fidget(i); pickMode = null; sfx.rattle(); await scene.refreshMine(table); renderHuman();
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
  if (k === 'swap') { pickMode = 'swap'; renderHuman(); return; }
  if (k === 'peek') { pickMode = 'peek'; setPickTags(true); renderHuman(); }
}

/* ------------------------------------------------------------ reveal */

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
  await scene.reveal(t, res, counts);
  if (t.aborted) return;
  if (!learn) run.applyRound(res);
  let head;
  const caller = nameOf(res.caller);
  if (res.kind === 'liar') head = `${caller} ${verb(res.caller, 'were', 'was')} ${res.correct ? 'right' : 'wrong'}!`;
  else head = res.correct ? 'Spot on!' : 'Not spot on';
  const youWon = (res.caller === 'you' && res.correct) || (res.bidder === 'you' && res.kind === 'liar' && !res.correct) || (!res.losers.includes('you') && res.losers.length);
  const cls = res.losers.includes('you') && !res.saved ? 'var(--red)' : 'var(--teal)';
  const txt = revealText(res, { meId: 'you', nameOf: id => nameOf(id), faceSvg, wild: t.rules.wild });
  const lines = [txt.counts, txt.why + (res.losers.length ? ' 🌶️' : '')];
  if (res.gainer && res.kind !== 'spot') lines.push(`${nameOf(res.gainer)} ${verb(res.gainer, 'win', 'wins')} a die back.`);
  for (const s of res.shattered) lines.push(`${nameOf(s.pid)}’s glass die shattered!`);
  if (res.eliminated === 'you') lines.push(`<b style="color:var(--red)">You’re out of dice!</b>`);
  else if (res.eliminated) lines.push(`${nameOf(res.eliminated)} is out!`);
  panel(`<div class="result center">
    <h3 style="color:${cls}">${head}</h3>
    ${lines.map(l => `<p class="bidline small" style="min-height:0">${l}</p>`).join('')}
    ${res.notes.length && !learn ? `<p class="notes">${res.notes.join(' · ')}</p>` : ''}
    <button class="btn" id="next" style="min-width:60%;margin-top:6px">${t.over ? 'Continue' : 'Next round'}</button></div>`);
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
  const winner = res.correct ? res.caller : res.bidder;
  if (!res.losers.includes(winner)) scene.character(winner)?.cheer(scene);
  if (winner !== 'you' && !res.losers.includes(winner)) aiEmote(winner, res.losers.includes('you') ? 'lol' : 'smirk', 0.6);
  for (const id of res.losers) if (id !== 'you') aiEmote(id, Math.random() < .5 ? 'hot' : 'grr', 0.45);
  for (const id of res.losers) {
    const p = t.players.find(q => q.id === id);
    const s = res.shattered.find(x => x.pid === id);
    const d = s ? s.die : p.lost.at(-1);
    if (d) anims.push(scene.loseDie(id, d));
  }
  learn?.afterReveal(res);
  await waitFor(r => { on('#next', () => { if (!tapOk()) return; const b = $('#next'); if (b) b.disabled = true; r(); }); if (FAST) setTimeout(r, 900); });
  await Promise.race([Promise.all(anims).catch(() => {}), wait(FAST ? 50 : 2500)]);
  clearCoach();
}

/* ------------------------------------------------------------ end of table, shop, results */

async function endTable() {
  const won = !table.human.out;
  if (learn) { const l = learn; document.body.classList.add('full'); return l.finish(won); }
  const out = run.finishTable(won);
  saveRun();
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
      $('#pay').insertAdjacentHTML('beforeend', `<div class="payline"><span>${label}</span><b>+${n}</b></div>`);
      for (let i = 0; i < n; i++) { shown++; $('#total').textContent = `🪙 ${shown}`; sfx.chip(); await pause(60); }
    }
    $('#go').hidden = false;
    on('#go', () => (out.runWon ? victory() : shopScreen()));
    if (FAST) setTimeout(() => $('#go')?.click(), 20);
  } else if (run.status === 'lost') {
    gameOver();
  } else {
    sfx.bad();
    showScreen(`<div class="logo" style="font-size:80px;margin-top:30px">BUSTED</div>
      <div class="card"><h2>You’re out of dice</h2><p>Table lost, <b style="color:#ff6a5f">−1 heart</b>. You can retry this table${run.hearts === 1 ? ', but it’s your last heart' : ''}.</p><p class="pill red" style="align-self:flex-start">${hearts(run.hearts)}</p></div>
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
    <div class="row" style="justify-content:space-between"><h2 style="margin:0;font:400 46px var(--head);letter-spacing:.04em">THE BACK ROOM</h2><span class="pill gold" style="font-size:20px">🪙 ${run.chips}</span></div>
    <div class="offers">${all.map(offerHtml).join('')}</div>
    <button class="btn ghost" id="reroll" ${run.chips < run.rerollCost() ? 'disabled' : ''}>Reroll the shop · ${run.rerollCost()} 🪙</button>
    <div class="card"><span class="tagline">Your dice</span><div class="kit">${run.bag.map(d => dieSvg(d, 38)).join('')}</div>
      <span class="tagline">Charms ${run.charms.length}/5</span>
      <div class="kit">${run.charms.map((k, i) => `<button class="btn ghost small" data-sell="${i}">${CHARMS[k].icon} ${CHARMS[k].name} · sell +${Math.floor(CHARMS[k].price / 2)}</button>`).join('') || '<span class="tagline">None</span>'}</div>
      <span class="tagline">Tricks ${run.tricks.length}/2</span>
      <div class="kit">${run.tricks.map(k => `<span class="pill" style="color:var(--blue)">${TRICKS[k].icon} ${TRICKS[k].name}</span>`).join('') || '<span class="tagline">None</span>'}</div></div>
    <button class="btn" id="next">Next table →</button>`);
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

function statsHtml() {
  const s = run.stats;
  return `<div class="card"><div class="payline"><span>Tables won</span><b>${s.tablesWon}</b></div><div class="payline"><span>Correct calls</span><b>${s.challengesWon}</b></div><div class="payline"><span>Chips earned</span><b>${s.chipsEarned}</b></div></div>`;
}
function victory() {
  localStorage.removeItem(SAVE); sfx.win();
  showScreen(`<div class="logo" style="margin-top:30px">YOU<br>WIN</div><p style="text-align:center">You cleared all nine tables. Nobody calls your bluff.</p>${statsHtml()}<button class="btn" id="go">New run</button>`);
  on('#go', title);
}
function gameOver() {
  localStorage.removeItem(SAVE); sfx.bad();
  showScreen(`<div class="logo" style="margin-top:30px;color:var(--red)">RUN<br>OVER</div><p style="text-align:center">You ran out of dice at table ${run.index + 1} of 9, and that was your last heart.</p>${statsHtml()}<button class="btn" id="go">Try again</button>`);
  on('#go', title);
}

const tables = createTables({
  scene, $, on, showScreen, hideScreen, panel, toast, stamp, flash, bubble, clearBubbles, buildTags, updateTags, faceSvg, dieSvg, showEmote, modal, pause, FAST,
  diceHud: n => diceHud(n), resetDiceHud: () => { lastDice = null; },
  title: () => title(),
  avatar: () => avatar,
  table: () => table,
  setTable: t => { table = t; }
});

title();
if (tables.invited) avatar ? tables.accept() : picker(tables.accept);

// Testing hook.
window.__bluff = { get run() { return run; }, get table() { return table; }, get tables() { return tables; }, get learn() { return learn; }, scene };
