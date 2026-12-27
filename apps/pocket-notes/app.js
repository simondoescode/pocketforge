// Pocket Notes: the screens. The same list and editor show either this device's notes (LocalStore)
// or a connected phone's (RemoteStore).
import { LocalStore, RemoteStore, newId, COLOURS } from './store.js';
import { Computer, Phone, serve, newCode, isCode } from './link.js';
import { createEditor, hush } from './editor.js';
import { outline, searchable, fold, hitsIn, slips, asText, tidyLink, details, retag, addTag, isTag, isBlank, fromShare } from './md.js';
import { shrink, zoomable, KINDS, ENDINGS } from './pics.js';
import { readText, isReady } from './ocr.js';
import { record, clock, SOUNDS } from './voice.js';
import { pdf } from './pdf.js';
import { videoTitle, videoPicture } from './cards.js';
import { zip, unzip } from './zip.js';
import { Lock, canLock, goodPin } from './lock.js';
import { Backup, canPick, fromFolder } from './backup.js';
import qrcode from './vendor/qrcode.mjs';

const $ = id => document.getElementById(id);
const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const BACK = svg('<path d="M15 5l-7 7 7 7"/>'), PIN = svg('<path d="M9 3h6l-1 7 4 4H6l4-4zM12 14v7"/>');
$('back').innerHTML = BACK;
$('more').innerHTML = svg('<path d="M4 7h16M4 12h16M4 17h16"/>');
const PEN = svg('<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>'), SCAN = svg('<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 9h8M8 12h8M8 15h5"/>');
const BELL = svg('<path d="M6 17V11a6 6 0 0112 0v6l1.5 2h-15zM10 21.5h4"/>');
$('pin').innerHTML = PIN; $('bell').innerHTML = BELL;
const BIN = svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>'), BOX = svg('<path d="M4 4h16v5H4zM6 9v11h12V9M10 13h4"/>'), UNBOX = svg('<path d="M4 4h16v5H4zM6 9v11h12V9M12 18v-5M9.500 15.500L12 13l2.500 2.500"/>');
const PALETTE = svg('<path d="M12 3a9 9 0 100 18c1.500 0 2-1 1.500-2.200-.6-1.500.3-2.800 2-2.800H18a3 3 0 003-3c0-5.500-4-10-9-10zM7.500 12h.01M9.500 7.500h.01M14.500 7.500h.01"/>'), CROSS = svg('<path d="M6 6l12 12M18 6L6 18"/>');
const GRID = svg('<path d="M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z"/>'), ROWS = svg('<path d="M4 5h4v4H4zM4 15h4v4H4zM12 7h8M12 17h8"/>');
$('do').innerHTML = svg('<path d="M12 5h.01M12 12h.01M12 19h.01" stroke-width="3"/>'); $('unpick').innerHTML = $('findOff').innerHTML = CROSS;
$('findUp').innerHTML = svg('<path d="M6 15l6-6 6 6"/>'); $('findDown').innerHTML = svg('<path d="M6 9l6 6 6-6"/>');

const keep = { get(s, k) { try { return s.getItem('pocket-notes-' + k); } catch { return null; } }, set(s, k, v) { try { v == null ? s.removeItem('pocket-notes-' + k) : s.setItem('pocket-notes-' + k, v); } catch {} } };
const memo = (k, v) => (v === undefined ? keep.get(localStorage, k) : keep.set(localStorage, k, v));
const brief = (k, v) => (v === undefined ? keep.get(sessionStorage, k) : keep.set(sessionStorage, k, v));

let store, link = null, unserve = null, open = null, spot = 'notes', only = new Set(), picks = null, cards = memo('view') === 'cards', wake = null;

const wide = matchMedia('(min-width:760px) and (min-height:481px)'), low = matchMedia('(max-height:480px)');   // room for the list beside a note, and a phone on its side

/* ---- list ---- */

// Making one of these is slow, so each is made once.
const CLOCK = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }), DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }), OLD = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
function when(t) {
  const d = new Date(t), now = new Date();
  return (d.toDateString() === now.toDateString() ? CLOCK : d.getFullYear() === now.getFullYear() ? DATE : OLD).format(d);
}

/** What a search looks through: the note, and any words read in its pictures. */
const plain = new WeakMap();   // a note is replaced, never altered, when it changes, so what was worked out for it stays true
const wordsOf = n => { let t = plain.get(n); if (t === undefined) plain.set(n, t = searchable(n.text)); return t; };
const found = n => wordsOf(n) + details(n).pics.map(id => '\n' + fold(store.words.get(id) || '')).join('');
const spotOf = n => (n.deleted ? 'bin' : n.archived ? 'archive' : 'notes');
const NAMES = { notes: 'Notes', archive: 'Archive', bin: 'Bin' };
/* The list. With thousands of notes, only the rows near the screen are made, and only rows that changed are made again. */
const PAGE = 60; let rows = new Map(), room = PAGE, view = '', stale = false;
const listSeen = () => wide.matches || !document.body.classList.contains('reading');
function drawList() {
  if (!store) return;
  // Behind an open note on a phone, nobody can see the list. It is drawn on the way back.
  if (open && !listSeen()) { stale = true; return; }
  stale = false;
  const typed = fold($('find').value).split(/\s+/).filter(Boolean), inBin = spot === 'bin';
  drawChips();
  // A search from the main list looks in the archive as well.
  const here = [...store.notes.values()].filter(n => (spotOf(n) === spot || (typed.length && spot === 'notes' && spotOf(n) === 'archive')) && (inBin || fits(n)));
  const look = ways => (typed.length ? here.filter(n => { const t = found(n); return ways.every(w => w.some(x => t.includes(x))); }) : here);
  let ways = typed.map(w => [w]), hit = look(ways), near = '';
  // Nothing at all? Then allow for a slip of the finger.
  if (!hit.length && typed.length) { const other = nearly(here, typed); if (other) { ways = other; hit = look(ways); if (hit.length) near = ways.filter((w, i) => w[0] !== typed[i]).map(w => '“' + w[0] + '”').join(' and '); } }
  const words = seeking = hit.length ? ways.flat() : typed;
  $('near').hidden = !near; $('near').textContent = near && `Nothing matches exactly. Showing notes with ${near}.`;
  const shown = hit
    .sort((a, b) => (inBin ? b.deleted - a.deleted : only.has('reminders') ? a.remind - b.remind : !!b.pinned - !!a.pinned || b.updated - a.updated));
  $('where').textContent = NAMES[spot];
  $('add').hidden = spot !== 'notes' || !!picks;
  $('app').classList.toggle('cards', cards); $('look').innerHTML = cards ? ROWS : GRID; $('look').setAttribute('aria-label', cards ? 'Show as a list' : 'Show as cards');
  drawPicks();
  // A different search or place starts from the top, with one screenful or so.
  const now = [spot, cards, ...typed, '|', ...only].join(' '); if (now !== view) { view = now; room = PAGE; $('list').scrollTop = 0; }
  const had = document.activeElement?.closest?.('#list') && document.activeElement.dataset.id, kept = new Map();
  let at = $('list').firstChild; more = shown.length > room;
  for (const n of shown.slice(0, room)) {
    const li = row(n, words, ways, inBin); kept.set(n.id, rows.get(n.id));
    if (li === at) at = at.nextSibling; else $('list').insertBefore(li, at);
  }
  while (at) { const next = at.nextSibling; at.remove(); at = next; }
  rows = kept;
  if (!shown.length && spot === 'notes' && !typed.length && !only.size && !store.remote) $('list').append(welcome());
  else if (!shown.length) {
    const li = document.createElement('li'); li.className = 'empty';
    li.textContent = words.length || (only.size && !inBin) ? 'No notes match that.' : inBin ? 'The bin is empty. Notes stay here for 30 days.' : store.remote && !store.loaded ? 'Fetching your notes…'
      : spot === 'archive' ? 'Nothing archived. Archive a note when you’re finished with it but want to keep it.' : 'No notes yet. Tap New note to write one.';
    $('list').append(li);
  }
  if (had && document.activeElement?.dataset?.id !== had) $('list').querySelector(`[data-id="${had}"]`)?.focus();
}
let more = false, seeking = [];   // seeking: the words the list was last searched for
/** The first screen: what this is, and four ways to begin. */
function welcome() {
  const li = document.createElement('li'); li.id = 'welcome';
  li.innerHTML = `<img src="icons/icon-192.png" alt="" width="64" height="64"><h2>${[...store.notes.values()].some(n => n.archived && !n.deleted) ? 'All clear' : 'What’s on your mind?'}</h2><p>Your notes stay on this device. You don’t need an account.</p><div></div>`;
  li.querySelector('div').append(...[['note', 'Note', PEN], ['list', 'Checklist', pictureOf('task')], ['scan', 'Scan', SCAN], ['voice', 'Voice note', pictureOf('mic')]].map(([k, label, icon]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.start = k; b.innerHTML = icon; b.append(label); return b; }));
  return li;
}
const pictureOf = k => TOOLS.find(t => t[0] === k)[2];
/** Open a new note, ready for one kind of thing. */
function begin(k) {
  $('find').value = ''; show(newId());
  if (k === 'list') editor.tools.task[0](); else if (k === 'photo') askPicture(); else if (k === 'voice') startVoice(); else if (k === 'scan') $(wide.matches ? 'scanPick' : 'scanCam').click(); else editor.focus();
}
/* Every word in the notes, for finding the nearest one to a word that isn't there. */
const tokens = new WeakMap();
function nearly(notes, typed) {
  const all = new Set();
  for (const n of notes) { let t = tokens.get(n); if (!t) tokens.set(n, t = new Set(wordsOf(n).match(/[\p{L}\p{N}]{3,}/gu) || [])); for (const w of t) all.add(w); }
  const out = typed.map(w => {
    for (const t of all) if (t.includes(w)) return [w];
    const most = w.length > 7 ? 2 : w.length > 3 ? 1 : 0, by = [];
    if (most) for (const t of all) { const d = slips(w, t, most); if (d <= most) by.push([d + Math.abs(t.length - w.length) / 100, t]); }
    return by.sort((a, b) => a[0] - b[0]).slice(0, 5).map(x => x[1]);
  });
  return out.every(w => w.length) ? out : null;
}
/** Put text in an element, with the words that were searched for marked. */
function marked(el, text, words) {
  let at = 0; for (const [a, b] of words.length ? hitsIn(text, words) : []) { const m = document.createElement('mark'); m.textContent = text.slice(a, b); el.append(text.slice(at, a), m); at = b; }
  el.append(text.slice(at)); return el;
}
const flat = new WeakMap(), flatOf = n => { let t = flat.get(n); if (t === undefined) flat.set(n, t = asText(n.text).split('\n').map(l => l.trim()).filter(Boolean).slice(1).join(' ')); return t; };
/** The part of a note around the first word found, or '' if it is only in the title. */
function snippet(n, words) {
  const t = flatOf(n), h = hitsIn(t, words)[0]; if (!h) return '';
  const from = h[0] < 30 ? 0 : t.indexOf(' ', h[0] - 26) + 1; return (from ? '…' : '') + t.slice(Math.min(from, h[0]), h[0] + 140);
}
$('list').addEventListener('scroll', () => { const l = $('list'); if (more && l.scrollTop + l.clientHeight * 3 > l.scrollHeight) { room += PAGE; drawList(); } }, { passive: true });
/** One note's row, made again only if something it shows has changed. */
function row(n, words, ways, inBin) {
  const o = outline(n), f = details(n), done = f.total && `${f.done} of ${f.total} done`, put = n.archived && spot === 'notes' && 'Archived';
  const inPic = ways.length && !ways.every(w => w.some(x => wordsOf(n).includes(x))) && 'Found in a picture';
  const part = words.length ? snippet(n, words) : '', line = [put, inPic, done, when(n.updated), !cards && (part || o.rest)].filter(Boolean).join('  ·  '), key = words.join(' '), bell = n.remind && !inBin ? soon(n) : '', due = !!bell && isDue(n), pic = thumb(n);
  const pressed = picks ? String(picks.has(n.id)) : '', current = !picks && n.id === open;
  const old = rows.get(n.id), same = old && old.n === n && old.line === line && old.bell === bell && old.due === due && old.pressed === pressed && old.current === current && old.cards === cards && old.inBin === inBin && old.pic === pic && old.key === key;
  if (same) return old.li;
  const li = document.createElement('li'), b = document.createElement('button'), t = document.createElement('b'), s = document.createElement('span'), box = document.createElement('div');
  b.type = 'button'; b.dataset.id = n.id; if (n.colour) b.dataset.colour = n.colour;
  if (pressed) b.setAttribute('aria-pressed', pressed); else if (current) b.setAttribute('aria-current', 'true');
  if (n.pinned && !inBin) t.innerHTML = PIN;
  marked(t, o.title, words); marked(s, line, part ? words : []);
  if (bell) { const r = document.createElement('em'); r.innerHTML = BELL; r.append(bell); r.classList.toggle('due', due); s.prepend(r); }
  box.append(t);
  if (cards) {
    // A card shows what is left to do, and its tags on a line of their own.
    const p = document.createElement('p'), lines = o.lines.filter(l => !l.startsWith('☑') && !/^(#\S+\s*)+$/.test(l)), tags = [...f.tags.values()].slice(0, 4);
    if (part) box.append(marked(p, part, words)); else if (lines.length) { p.textContent = lines.join('\n'); box.append(p); }
    if (tags.length) { const g = document.createElement('small'); g.textContent = tags.map(t => '#' + t).join('  '); box.append(g); }
  }
  box.append(s); b.append(box); if (pic) b[cards ? 'prepend' : 'append'](pic);
  li.append(b); rows.set(n.id, { li, n, line, bell, due, pressed, current, cards, inBin, pic, key }); return li;
}
/* The chips that narrow the list: 'todo', 'reminders', 'pictures', 'links', 'colour:red' or '#tag'. Several can be on at once. */
const isDue = n => n.remind <= Date.now();
const has = (n, what) => (what[0] === '#' ? details(n).tags.has(what.slice(1)) : what === 'todo' ? details(n).total > details(n).done : what === 'reminders' ? !!n.remind
  : what === 'pictures' ? details(n).pics.length > 0 : what === 'sounds' ? details(n).sounds.length > 0 : what === 'links' ? details(n).links > 0 : 'colour:' + n.colour === what);
function fits(n) {
  const on = [...only], hues = on.filter(k => k.startsWith('colour:'));   // a note has one colour, so any of the chosen ones will do
  return (!hues.length || hues.some(k => has(n, k))) && on.every(k => hues.includes(k) || has(n, k));
}
function soon(n) {
  const d = new Date(n.remind), days = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5);
  const t = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const day = days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : days === -1 ? 'Yesterday' : d.toLocaleDateString('en-GB', { ...(days > 0 && days < 7 && { weekday: 'short' }), ...((days < 0 || days > 6) && { day: 'numeric', month: 'short' }) });
  return `${day} ${t}` + (n.repeat ? { day: ', daily', week: ', weekly', month: ', monthly' }[n.repeat] : '');
}
function allTags() {
  const count = new Map();
  for (const n of store.notes.values()) if (!n.deleted) for (const [k, v] of details(n).tags) { const c = count.get(k) || { word: v, n: 0 }; c.n++; count.set(k, c); }
  return byUse(count);
}
const byUse = count => [...count].sort((a, b) => b[1].n - a[1].n || (a[0] < b[0] ? -1 : 1));
let chipped = '';
function drawChips() {
  const count = new Map(), tags = new Map(), add = k => count.set(k, (count.get(k) || 0) + 1);
  for (const n of store.notes.values()) {
    if (n.deleted && spot !== 'bin') continue;
    const f = details(n), here = spotOf(n) === spot;
    for (const [k, word] of f.tags) { const t = tags.get(k) || { word, n: 0 }; t.n++; tags.set(k, t); if (here) add('#' + k); }
    if (!here) continue;
    if (f.total > f.done) add('todo'); if (n.remind) add('reminders'); if (f.pics.length) add('pictures'); if (f.sounds.length) add('sounds'); if (f.links) add('links'); if (n.colour) add('colour:' + n.colour);
  }
  const chips = [['todo', 'To do'], ['reminders', 'Reminders'], ['pictures', 'Pictures'], ['sounds', 'Recordings'], ['links', 'Links'], ...COLOURS.map(c => ['colour:' + c, c[0].toUpperCase() + c.slice(1)]), ...byUse(tags).map(([k, c]) => ['#' + k, '#' + c.word])]
    .map(c => [...c, count.get(c[0]) || 0]).filter(c => c[2] || (only.has(c[0]) && [...store.notes.values()].some(n => has(n, c[0]))));
  for (const k of only) if (!chips.some(c => c[0] === k)) only.delete(k);
  $('chips').hidden = spot === 'bin' || !chips.length;
  const now = JSON.stringify([chips, [...only]]); if (now === chipped) return; chipped = now;
  const x = $('chips').scrollLeft, focus = document.activeElement?.dataset?.only;
  $('chips').replaceChildren(...chips.map(([k, label, n]) => {
    const b = document.createElement('button'), c = document.createElement('small');
    b.type = 'button'; b.dataset.only = k; b.setAttribute('aria-pressed', only.has(k)); c.textContent = n;
    if (k.startsWith('colour:')) { const d = document.createElement('i'); d.dataset.colour = k.slice(7); b.append(d); }
    b.append(label + ' ', c); return b;
  }));
  $('chips').scrollLeft = x;
  if (focus) [...$('chips').children].find(b => b.dataset.only === focus)?.focus();
}
$('chips').onclick = e => { const b = e.target.closest('button'); if (b) { const k = b.dataset.only; if (!only.delete(k)) only.add(k); drawList(); } };
hold($('chips'), 'button', b => { if (b.dataset.only[0] === '#') editTag(b.dataset.only.slice(1)); });
$('look').onclick = () => { cards = !cards; memo('view', cards ? 'cards' : null); drawList(); drawNote(); };

// On a phone, a tap on a button while the keyboard is open can be lost as the keyboard closes. So a finger on a button never
// takes the focus from the words. Buttons that lead away from the note put the keyboard away themselves, once the tap has counted.
let finger = false;
document.addEventListener('pointerdown', e => { finger = e.pointerType === 'touch'; }, true);
document.addEventListener('mousedown', e => { if (finger && e.target.closest?.('button') && document.activeElement?.matches('input, textarea, [contenteditable=true]')) e.preventDefault(); }, true);
const keyboardAway = () => document.activeElement?.blur?.();

/** Press and hold with a finger, or right-click. The tap that ends the hold doesn't count as a tap. */
function hold(el, sel, act) {
  let t = 0, x = 0, y = 0, held = false;
  const go = target => { clearTimeout(t); if (held) return; held = true; navigator.vibrate?.(12); act(target); };
  document.addEventListener('pointerdown', () => { held = false; }, true);
  el.addEventListener('pointerdown', e => { clearTimeout(t); const b = e.target.closest(sel); if (!b || e.pointerType === 'mouse') return; x = e.clientX; y = e.clientY; t = setTimeout(go, 500, b); });
  el.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - x, e.clientY - y) > 10) clearTimeout(t); });
  for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, () => clearTimeout(t));
  el.addEventListener('contextmenu', e => { const b = e.target.closest(sel); if (b) { e.preventDefault(); go(b); } });
  // On the whole page, because the finger may lift over a dialog that has just opened.
  document.addEventListener('click', e => { if (held && e.detail) { held = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
}

/* ---- pictures ---- */

let urls = new Map();   // 'id size' to a promise of an address for an <img>, or null
function pictureUrl(id, size) {
  const k = id + ' ' + size, from = store;
  if (!urls.has(k)) urls.set(k, from.picture(id, size).then(b => (b ? URL.createObjectURL(b) : null), () => null));
  return urls.get(k);
}
const forget = id => { for (const s of ['thumb', 'full']) urls.delete(id + ' ' + s); thumbs.forEach((_, k) => { if (k.endsWith(' ' + id)) thumbs.delete(k); }); };
const thumbs = new Map();   // kept between draws, so the list doesn't flicker
function thumb(n) {
  const d = details(n), id = d.pics[0] || (d.video && 'yt-' + d.video); if (!id) return null;
  const k = n.id + ' ' + id; let img = thumbs.get(k);
  if (!img) { img = new Image(); img.alt = ''; img.hidden = true; img.draggable = false; thumbs.set(k, img); pictureUrl(id, 'thumb').then(u => { if (u) { img.src = u; img.hidden = false; } }); }
  return img;
}
/** What is known about a YouTube link: the copy kept here, or YouTube itself if that is allowed. */
async function video(id, wantTitle) {
  const key = 'yt-' + id, from = store, may = memo('previews') !== 'no' && navigator.onLine !== false;
  let src = await pictureUrl(key, 'thumb');
  if (!src && may) try { const p = await shrink(await videoPicture(id)); if (from !== store) return {}; await from.addPicture(key, p); forget(key); src = await pictureUrl(key, 'thumb'); drawSoon(); } catch {}
  return { src, title: wantTitle && may ? await videoTitle(id) : '' };
}
async function addFiles(files) {
  files = [...files]; if (!files.length || !store) return;
  if (!open) show(newId());
  const to = open, into = store, ids = []; let bad = 0;
  toast(files.length > 1 ? `Adding ${files.length} pictures…` : 'Adding the picture…');
  for (const f of files) {
    let p; try { p = await shrink(f); } catch { bad++; continue; }
    const id = newId(); try { await into.addPicture(id, p); ids.push(id); } catch (e) { console.error(e); toast('There’s no room for that picture. Your words are safe.'); break; }
  }
  if (into !== store) return;
  if (ids.length) putIn(to, ids);
  if (bad) toast(bad === files.length ? 'That picture can’t be opened here.' : `${bad} of ${files.length} pictures couldn’t be opened.`); else if (ids.length === files.length) toast('');
}
/** Pictures or recordings into a note, whether or not it is still the one on screen. */
function putIn(to, ids) {
  if (open === to && !store.notes.get(to)?.deleted) return editor.addPictures(ids);
  const t = store.notes.get(to)?.text || ''; store.edit(to, { text: (t.trimEnd() + '\n\n' + ids.map(i => `![](pn:${i})`).join('\n\n')).trim() });
}
function askPicture() {
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) return sheet([['Choose pictures', 'From this computer', () => $('gallery').click()], ['Scan a document', 'From a photo of it: straightened and cleaned up', () => $('scanPick').click()]], 'Add a picture');
  sheet([['Take a photo', 'Opens the camera', () => $('camera').click()], ['Scan a document', 'Finds the page, straightens it and cleans it up', () => $('scanCam').click()], ['Choose pictures', 'From this device', () => $('gallery').click()]], 'Add a picture');
}
for (const k of ['gallery', 'camera']) $(k).onchange = () => { const f = [...$(k).files]; $(k).value = ''; addFiles(f); };
for (const k of ['scanCam', 'scanPick']) $(k).onchange = () => { const f = [...$(k).files]; $(k).value = ''; if (f.length) scanDocument(f); };
async function scanDocument(files) {
  if (!open) show(newId());
  const to = open, into = store, blank = isBlank(store.notes.get(to)?.text || ''), ids = [];
  let pages; try { pages = await (await import('./scan.js')).scanPages(files); } catch (e) { console.error(e); return toast('The scanner couldn’t start.'); }
  if (!pages.length || into !== store) return;
  try { for (const p of pages) { const id = newId(); await into.addPicture(id, p); ids.push(id); } } catch (e) { console.error(e); toast('There’s no room for all of that scan.'); }
  if (!ids.length) return;
  if (blank && open === to) editor.view.dispatch(editor.view.state.tr.insertText('Scan, ' + new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })));
  putIn(to, ids); if (ids.length === pages.length) toast(pages.length === 1 ? 'Scan saved' : pages.length + ' pages saved', 'Share as PDF', () => sharePdf(to, ids));
}
/** Pictures from a note as one PDF, a page each. */
async function sharePdf(id, ids = details(store.notes.get(id)).pics) {
  toast('Making the PDF…');
  try {
    const got = []; for (const i of ids) { const b = await store.picture(i, 'full'); if (b) got.push(b); } if (!got.length) return toast('Those pictures are missing.');
    const name = outline(store.notes.get(id)).title.replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 60) || 'Pictures', file = new File([await pdf(got)], name + '.pdf', { type: 'application/pdf' });
    // Sharing needs a fresh tap, and the work above may have used up the last one.
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) toast('The PDF is ready', 'Share or save', async () => { if (await hand(file) === 'saved') toast('Saved to your downloads'); });
    else { download(file); toast('PDF saved to your downloads'); }
  } catch (e) { console.error(e); toast('The PDF couldn’t be made.'); }
}
// A picture dropped beside the note still goes in, and never replaces the page.
document.addEventListener('dragover', e => { if ([...(e.dataTransfer?.types || [])].includes('Files')) e.preventDefault(); });
document.addEventListener('drop', e => { if (e.defaultPrevented || !e.dataTransfer?.files.length) return; e.preventDefault(); if (open) addFiles([...e.dataTransfer.files].filter(f => f.type.startsWith('image/'))); });

let viewing = null; const stage = $('stage').querySelector('img'), unzoom = zoomable($('stage'), stage);
/** Where the picture or card is now, as the note may have changed around it. */
function whereIs(node, pos) { let at = -1; editor.view.state.doc.forEach((n, off) => { if (n.type === node.type && (n.attrs.id ?? n.attrs.href) === (node.attrs.id ?? node.attrs.href) && (at < 0 || Math.abs(off - pos) < Math.abs(at - pos))) at = off; }); return at; }
async function openPicture(node, pos) {
  const mine = viewing = { node, pos }; unzoom(); stage.removeAttribute('src'); stage.alt = node.attrs.caption || 'Picture'; $('viewCaption').textContent = node.attrs.caption;
  $('picCaption').hidden = $('picDrop').hidden = $('readerAdd').hidden = !!store.notes.get(open)?.deleted; $('viewer').showModal();
  const small = await pictureUrl(node.attrs.id, 'thumb'); if (viewing === mine && small && !stage.src) stage.src = small;
  const big = await pictureUrl(node.attrs.id, 'full'); if (viewing === mine && big) stage.src = big;
}
$('viewer').addEventListener('close', () => { viewing = null; });
async function pictureFile(node = viewing.node) {
  const { id, caption } = node.attrs, b = await store.picture(id, 'full'); if (!b) { toast('That’s missing from this device.'); return null; }
  return new File([b], (caption.replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 60) || (SOUNDS[b.type] ? 'voice note' : 'picture')) + '.' + (ENDINGS[b.type] || 'jpg'), { type: b.type });
}
$('picShare').hidden = !navigator.canShare;
$('picShare').onclick = async () => { const f = await pictureFile(); if (f) try { if (navigator.canShare({ files: [f] })) await navigator.share({ files: [f] }); else download(f); } catch {} };
$('picSave').onclick = async () => { const f = await pictureFile(); if (f) { download(f); toast('Saved to your downloads'); } };
$('picDrop').onclick = () => { const { node, pos } = viewing, at = whereIs(node, pos); $('viewer').close(); if (at >= 0) { editor.swap(at, null); toast('Picture deleted', 'Undo', () => editor.tools.undo[0]()); } };
$('picCaption').onclick = () => { $('captionTitle').textContent = 'Caption'; $('caption').value = viewing.node.attrs.caption; $('captioner').showModal(); };
$('captioner').querySelector('form').onsubmit = e => {
  e.preventDefault(); $('captioner').close(); if (!viewing) return;
  const { node, pos } = viewing, at = whereIs(node, pos), caption = $('caption').value.trim(); if (at < 0) return;
  editor.swap(at, { caption }); viewing.node = editor.view.state.doc.nodeAt(at); $('viewCaption').textContent = caption;
};
$('captioner').addEventListener('close', () => { if (!$('viewer').open) setTimeout(() => { viewing = null; }); });
/* ---- the words in pictures ---- */

let reading = null;
$('picText').onclick = async () => {
  const mine = reading = { ...viewing }, id = mine.node.attrs.id, box = $('readerText'), from = store;
  const put = t => { box.value = t; box.hidden = $('readerCopy').hidden = !t; $('readerAdd').disabled = !t; $('readerNote').textContent = t ? 'Check it over, as the odd word may be wrong.' : 'No words found in this picture.'; };
  box.value = ''; box.hidden = $('readerCopy').hidden = true; $('readerAdd').disabled = true; $('reader').showModal();
  if (from.words.get(id)) return put(from.words.get(id));
  $('readerNote').textContent = await isReady() ? 'Reading…' : 'Fetching the text reader, about 4 MB. This happens once, then it works offline.';
  try { const b = await from.picture(id, 'full'), t = b ? await readText(b) : ''; from.setWords(id, t); if (reading === mine) put(t); }
  catch (e) { console.error(e); if (reading === mine) $('readerNote').textContent = await isReady() ? 'That picture couldn’t be read.' : 'The text reader needs the internet the first time.'; }
};
$('reader').addEventListener('close', () => { reading = null; });
$('readerCopy').onclick = () => navigator.clipboard.writeText($('readerText').value).then(() => toast('Text copied'), () => toast('Copying isn’t allowed in this browser.'));
$('readerAdd').onclick = () => { const { node, pos } = reading, at = whereIs(node, pos), t = $('readerText').value; $('reader').close(); $('viewer').close(); if (at >= 0 && t.trim()) { editor.addWords(at, t); toast('Text added under the picture', 'Undo', () => editor.tools.undo[0]()); } };

// On the device that keeps the notes, pictures are read quietly one by one so that search can find them.
let unread = new Set(), busy = false;
async function readQuietly() {
  if (busy || !unread.size || store !== local || memo('read') === 'no' || document.visibilityState !== 'visible') return;
  const c = navigator.connection; if (!await isReady() && (navigator.onLine === false || c?.saveData || c?.type === 'cellular')) return;   // don't use up mobile data on the reader
  busy = true;
  try {
    for (const id of unread) {
      if (memo('read') === 'no' || document.visibilityState !== 'visible' || store !== local) break;
      const b = local.words.has(id) ? null : await local.picture(id, 'full');
      if (b) { let t; try { t = await readText(b); } catch (e) { console.error(e); if (!await isReady()) break; t = ''; } if (!local.words.has(id)) await local.setWords(id, t); }
      unread.delete(id); await new Promise(r => setTimeout(r, 400));
    }
  } finally { busy = false; }
}
function startReading() {
  for (const n of local.notes.values()) if (!n.deleted) for (const id of details(n).pics) if (!local.words.has(id)) unread.add(id);
  local.on('picture', id => { if (!/^(yt-|au\d)/.test(id)) { unread.add(id); setTimeout(readQuietly, 1500); } });
  setTimeout(readQuietly, 6000); document.addEventListener('visibilitychange', () => setTimeout(readQuietly, 3000));
}

/* ---- voice notes ---- */

let voice = null;   // { rec, to, id, into }: the recording going on now
async function startVoice() {
  if (voice) return toast('Already recording. Save that one first.');
  hush(); if (!open) show(newId());
  const mine = { to: open, into: store, id: newId() }; let rec; voice = mine;
  try {
    rec = await record({
      // On the phone each few seconds go to disk, in case the app is closed. A laptop keeps nothing.
      part: mine.into.remote ? null : (blob, secs, type) => pfDb.within('inbox', 'readwrite', s => { s.add({ rec: mine.id, to: mine.to, type, secs, blob, at: Date.now() }); }).catch(console.error),
      cut: why => { if (voice !== mine || !mine.rec) return; if (why === 'ended') saveVoice(); else { mine.rec.pause(); drawVoice(); toast('Recording paused, because something else needed the microphone.'); } }
    });
  } catch (e) {
    voice = null; console.warn(e);
    return toast(e.name === 'NotAllowedError' ? 'Allow the microphone for this site to record.' : e.name === 'NotFoundError' ? 'There’s no microphone here.' : 'Recording couldn’t start.');
  }
  mine.rec = rec; drawVoice(); stayAwake(); mine.tick = setInterval(drawVoice, 120);
}
function drawVoice() {
  const r = voice?.rec; $('recbar').hidden = !r; if (!r) return;
  $('recTime').textContent = clock(r.secs()); $('recNote').textContent = r.paused ? 'Paused' : 'Recording'; $('recPause').textContent = r.paused ? 'Carry on' : 'Pause';
  $('recbar').classList.toggle('paused', r.paused); $('recLevel').style.setProperty('--level', r.level().toFixed(2));
}
async function endVoice() { const v = voice; voice = null; clearInterval(v.tick); drawVoice(); stayAwake(); return { ...v, ...await v.rec.stop() }; }
const dropParts = id => pfDb.within('inbox', 'readwrite', s => { s.openCursor().onsuccess = e => { const c = e.target.result; if (!c) return; if (c.value.rec === id) c.delete(); c.continue(); }; });
const soundId = secs => `au${Math.max(1, Math.round(secs))}-${newId()}`;
async function saveVoice() {
  if (!voice?.rec) return; const v = await endVoice();
  if (v.blob.size < 200) { toast('Nothing was recorded.'); return dropParts(v.id); }
  const id = soundId(v.secs);
  try { await v.into.addPicture(id, { blob: v.blob, thumb: null }); } catch (e) { console.error(e); return toast('There’s no room for that recording.'); }
  if (v.into === store) putIn(v.to, [id]); if (!v.into.remote) await dropParts(v.id).catch(console.error);
  if (open !== v.to) toast('Voice note saved', 'Open it', () => show(v.to));
}
$('recSave').onclick = saveVoice;
$('recPause').onclick = () => { const r = voice?.rec; if (r) { if (r.paused) r.resume(); else r.pause(); drawVoice(); } };
$('recDrop').onclick = () => ask('Throw this recording away?', 'Discard', async () => { if (!voice?.rec) return; const v = await endVoice(); if (!v.into.remote) dropParts(v.id); });
/** A recording the app was closed in the middle of. */
async function rescue() {
  const all = (await pfDb.within('inbox', 'readonly', s => s.getAll())).filter(x => x.rec), sets = new Map(); for (const p of all) { if (!sets.has(p.rec)) sets.set(p.rec, []); sets.get(p.rec).push(p); }
  for (const [rec, parts] of sets) {
    const last = parts.at(-1); if (rec === voice?.id || Date.now() - last.at < 20e3) continue;   // still going in another window
    const id = soundId(last.secs); await local.addPicture(id, { blob: new Blob(parts.map(p => p.blob), { type: last.type }), thumb: null });
    const to = local.notes.get(last.to) && !local.notes.get(last.to).deleted ? last.to : newId(); putIn(to, [id]); await dropParts(rec);
    toast('Rescued a recording that was cut short', 'Open it', () => show(to));
  }
}
function openSound(node, pos) {
  const gone = !!store.notes.get(open)?.deleted;
  sheet([['Save to this device', '', async () => { const f = await pictureFile(node); if (f) { download(f); toast('Saved to your downloads'); } }],
    ...(navigator.canShare ? [['Share', '', async () => { const f = await pictureFile(node); if (f) try { if (navigator.canShare({ files: [f] })) await navigator.share({ files: [f] }); else download(f); } catch {} }]] : []),
    ...(gone ? [] : [['Name', node.attrs.caption, () => { viewing = { node, pos }; $('caption').value = node.attrs.caption; $('captionTitle').textContent = 'Name'; $('captioner').showModal(); }],
      ['Delete', '', () => { const at = whereIs(node, pos); if (at >= 0) { editor.swap(at, null); toast('Recording deleted', 'Undo', () => editor.tools.undo[0]()); } }]])], node.attrs.caption || 'Voice note');
}
addEventListener('beforeunload', e => { if (voice) e.preventDefault(); });

let carding = null;
function openCard(node, pos) {
  const { href, title } = node.attrs, gone = !!store.notes.get(open)?.deleted, at = () => whereIs(node, pos), go = fn => () => { const p = at(); if (p >= 0) fn(p); };
  sheet([['Open link', href, () => window.open(href, '_blank', 'noopener')],
    ['Copy address', '', () => navigator.clipboard.writeText(href).then(() => toast('Address copied'), () => toast('Copying isn’t allowed in this browser.'))],
    ...(gone ? [] : [['Change title or address', '', () => { carding = { node, pos }; editLink({ href, title }); }],
      ['Show as a plain link', 'Keeps it in the text, without the card', go(p => editor.unCard(p))], ['Remove', '', go(p => { editor.swap(p, null); toast('Link removed', 'Undo', () => editor.tools.undo[0]()); })]])], title || 'Link');
}

let drawing = 0;
const drawSoon = () => { if (!drawing) drawing = requestAnimationFrame(() => { drawing = 0; drawList(); }); };

/* ---- one note ---- */

let shown = null;   // the note the editor was last given
const editor = createEditor($('text'), {
  placeholder: 'Title',
  change: t => { if (open) store.edit(open, { text: t }); },
  moved: () => drawTools(),
  files: addFiles,
  ui: { picture: id => pictureUrl(id, store?.remote ? 'thumb' : 'full'), video, openPicture, openCard, openSound, sound: id => pictureUrl(id, 'full') }
});

const T = (t, css = '') => `<span style="${css}">${t}</span>`;
// The seven used most, and the rest, which sit behind Aa where there isn't room for them all.
const TOOLS = [
  ['task', 'Checklist', svg('<path d="M3 6l2 2 3-4M3 16l2 2 3-4M12 6h9M12 17h9"/>')],
  ['picture', 'Picture', svg('<path d="M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15.500 9.500h.01"/>')],
  ['mic', 'Voice note', svg('<path d="M9 6a3 3 0 016 0v5a3 3 0 01-6 0zM5 11a7 7 0 0014 0M12 18v3"/>')],
  ['tag', 'Tag', T('#')],
  ['bold', 'Bold', T('B', 'font-weight:800')],
  ['ul', 'Bullet list', svg('<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>')],
  ['link', 'Link', svg('<path d="M10 14a4 4 0 005.700 0l3.600-3.600a4 4 0 00-5.700-5.700L12.300 6M14 10a4 4 0 00-5.700 0l-3.600 3.600a4 4 0 005.700 5.700L11.700 18"/>')]
], EXTRA = [
  ['h1', 'H1, heading', T('H1')],
  ['h2', 'H2, smaller heading', T('H2')],
  ['italic', 'Italic', T('I', 'font-style:italic;font-family:Georgia,serif')],
  ['strike', 'Strikethrough', T('S', 'text-decoration:line-through')],
  ['ol', 'Numbered list', svg('<path d="M10 6h11M10 12h11M10 18h11M4 4l1.5-.8V9M3.5 15.2c.6-1.4 3-1 2.5.6L3.6 19.5H6.3"/>')],
  ['outdent', 'Move item out', svg('<path d="M21 5H3M21 12h-9M21 19H3M7 9l-3 3 3 3"/>')],
  ['indent', 'Move item in', svg('<path d="M21 5H3M21 12h-9M21 19H3M4 9l3 3-3 3"/>')],
  ['quote', 'Quote', svg('<path d="M4 5v14M9 7h11M9 12h11M9 17h7"/>')],
  ['code', 'Code', svg('<path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/>')],
  ['pre', 'Code block', svg('<path d="M4 4h16v16H4zM10 9l-3 3 3 3M14 9l3 3-3 3"/>')],
  ['rule', 'Dividing line', svg('<path d="M3 12h18"/>')]
];
const toolButton = t => `<button type="button" data-tool="${t[0]}" aria-label="${t[1]}" title="${t[1]}">${t[2]}</button>`;
$('tools').innerHTML = TOOLS.map(toolButton).join('') + '<button type="button" id="aa" aria-label="Aa, more formatting" aria-expanded="false" aria-controls="extra">Aa</button><i></i>';
$('extra').innerHTML = EXTRA.map(toolButton).join('');
$('aa').onmousedown = e => e.preventDefault();
function moreTools(on) { $('aa').setAttribute('aria-expanded', on); $('extra').hidden = !on && !wide.matches; }
$('aa').onclick = () => moreTools($('aa').getAttribute('aria-expanded') !== 'true');
/* A wide screen shows every button in one row. A phone on its side has them in the top bar, to leave room to write. */
function placeTools() {
  if (low.matches) $('bell').before($('tools')); else $('page').querySelector('header').after($('tools'));
  if (wide.matches) $('tools').append($('extra')); else (low.matches ? $('page').querySelector('header') : $('tools')).after($('extra'));
  moreTools(false); if (stale) drawSoon();
}
for (const m of [wide, low]) m.addEventListener('change', placeTools);
placeTools();
document.querySelector('[data-tool=undo]').innerHTML = svg('<path d="M8 5L4 9l4 4M4 9h10a6 6 0 010 12h-3"/>');
document.querySelector('[data-tool=redo]').innerHTML = svg('<path d="M16 5l4 4-4 4M20 9H10a6 6 0 000 12h3"/>');
const toolButtons = [...document.querySelectorAll('[data-tool]')];
for (const b of toolButtons) {
  b.onpointerdown = b.onmousedown = e => { if (e.type === 'mousedown') e.preventDefault(); };   // keep the cursor, and the phone's keyboard, where they are
  b.onclick = () => (b.dataset.tool === 'link' ? editLink() : b.dataset.tool === 'picture' ? askPicture() : b.dataset.tool === 'mic' ? startVoice() : editor.tools[b.dataset.tool][0]());
}
function drawTools() {
  if (!open) return;
  const gone = !!store?.notes.get(open)?.deleted, link = editor.link();
  for (const b of toolButtons) {
    const [, on, can] = editor.tools[b.dataset.tool] || (b.dataset.tool === 'link' ? [0, () => !!link] : []);
    if (on) b.setAttribute('aria-pressed', on());
    if (can) b.disabled = !can();
    if (b.classList.contains('icon')) b.hidden = gone;
  }
  const tag = !gone && editor.typing();
  const ideas = tag ? allTags().filter(([k]) => k.startsWith(tag.word.toLowerCase()) && k !== tag.word.toLowerCase()).slice(0, 12) : [];
  $('tagbar').hidden = !ideas.length;
  $('tagbar').replaceChildren(...ideas.map(([, c]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = '#' + c.word; b.onmousedown = e => e.preventDefault(); b.onclick = () => editor.setTag(c.word); return b; }));
  $('linkbar').hidden = !link || gone;
  $('carded').hidden = !link || !editor.alone();
  if (link) { const a = $('linkbar').querySelector('a'); a.href = link.href; a.textContent = 'Open ' + link.href.replace(/^(https?:\/\/|mailto:|tel:)/, ''); }
}
$('carded').onmousedown = e => e.preventDefault();
$('carded').onclick = () => { editor.asCard(); drawTools(); };
$('linker').addEventListener('close', () => { carding = null; });
function editLink(card) {
  if (card?.href) {
    $('labelRow').hidden = false; $('unlink').hidden = true; $('linkNote').textContent = ''; $('label').value = card.title; $('href').value = card.href; $('linker').showModal(); return $('label').focus();
  }
  const now = editor.link();
  $('labelRow').hidden = !!now || !!editor.picked(); $('unlink').hidden = !now;
  $('label').value = $('linkNote').textContent = ''; $('href').value = now?.href || ''; $('linker').showModal();
  ($('labelRow').hidden ? $('href') : $('label')).focus();
}
$('relink').onmousedown = e => e.preventDefault();
$('relink').onclick = () => editLink();
$('unlink').onclick = () => { $('linker').close(); editor.setLink(null); };
$('linker').querySelector('form').onsubmit = e => {
  e.preventDefault();
  const href = tidyLink($('href').value); if (!href) { $('linkNote').textContent = 'Type a web address, email or phone link.'; return; }
  if (carding) {
    if (!/^https?:/i.test(href)) { $('linkNote').textContent = 'A card needs a web address.'; return; }
    const at = whereIs(carding.node, carding.pos), title = $('label').value.trim(); $('linker').close();
    if (at >= 0) editor.swap(at, { href, title: title === href ? '' : title }); return;
  }
  $('linker').close(); editor.setLink(href, $('label').value.trim());
};
// A very long note is saved a moment after typing stops, so save it now if the app is about to go away.
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') editor.flush(); });
addEventListener('pagehide', () => editor.flush());
// iPhones slide the page up behind the keyboard instead of making it shorter. Keep the toolbar in view.
globalThis.visualViewport?.addEventListener('resize', () => {
  const short = innerHeight - visualViewport.height > 80 && visualViewport.scale === 1;
  document.body.style.height = short ? visualViewport.height + 'px' : ''; if (short) scrollTo(0, 0);
});

function drawNote() {
  const n = open && store?.notes.get(open);
  $('page').classList.toggle('open', !!open);
  document.body.classList.toggle('reading', !!open);
  $('app').classList.toggle('open', !!open); if (stale && listSeen()) drawSoon(); if (n?.colour) $('page').dataset.colour = n.colour; else delete $('page').dataset.colour;
  if (!open) return;
  editor.sink(!!n?.sink); editor.set(n?.text ?? '', shown !== open); shown = open;
  const gone = !!n?.deleted;
  editor.lock(gone); $('tools').hidden = gone; if (gone) moreTools(false); drawTools(); $('binned').hidden = !gone; $('pin').hidden = $('do').hidden = $('bell').hidden = gone; $('do').disabled = !n || isBlank(n.text);
  $('bell').setAttribute('aria-pressed', !!n?.remind); $('bell').disabled = !n || isBlank(n.text);
  $('ringing').hidden = gone || !n?.remind; if (n?.remind) { $('ringing').textContent = (isDue(n) ? 'Reminder was due ' : 'Reminder ') + soon(n); $('ringing').classList.toggle('due', isDue(n)); }
  $('pin').setAttribute('aria-pressed', !!n?.pinned);
  drawSaved();
}
let slowly = 0;
function drawSaved() {
  const n = open && store?.notes.get(open), here = store && !store.remote;
  // Saving takes a few thousandths of a second, so only mention it when it drags on.
  if (here && store.unsaved && !store.failing) { if (!slowly) slowly = setTimeout(() => { slowly = 0; if (store?.unsaved) say('Saving…'); }, 300); if ($('saved').textContent && !$('saved').classList.contains('bad')) return; } else { clearTimeout(slowly); slowly = 0; }
  function say(t, bad = false) { if ($('saved').textContent !== t) $('saved').textContent = t; $('saved').classList.toggle('bad', bad); }
  if (here && store.failing) say(n ? 'Not saved yet' : '', true);
  else say(!n ? '' : n.deleted ? 'In the bin' : n.archived ? 'In the archive' : here ? (store.unsaved ? 'Saving…' : 'Saved') : store.unsaved ? (link?.up ? 'Saving…' : 'Waiting for your phone') : 'Saved on your phone');
}
/** The bar that stays while this device won't save. */
function drawAlarm() {
  const on = !!store && !store.remote && store.failing && store.unsaved > 0; $('alarm').hidden = !on; if (!on) return;
  const full = why?.name === 'QuotaExceededError';
  $('alarm').querySelector('p').textContent = (full ? 'This device is full, so Pocket Notes can’t save. Free some space.' : 'This device isn’t letting Pocket Notes save just now.')
    + (store.spared ? ' A spare copy of your words is kept, and it will keep trying.' : ' It will keep trying. Don’t close the app, and copy your words somewhere safe.');
}
let why = null;
$('alarmTry').onclick = () => store?.retry?.();
$('alarmCopy').onclick = () => navigator.clipboard.writeText(store.owed().map(n => n.text).join('\n\n-----\n\n')).then(() => toast('Copied. Paste it somewhere safe.'), () => toast('Copying isn’t allowed in this browser.'));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && store?.failing) store.retry(); });
function show(id) {
  if (id === open) return;
  editor.flush(); tidy(); open = id;
  drawNote(); $('text').scrollTop = 0; moreTools(false); mark($('find').value.trim() ? seeking : []); drawList(); keepPlace();
}
/* Words that were searched for are marked in the note, with buttons to step through them. */
let marks = { count: 0, at: 0 }, sought = [];
function mark(words, at = 0) {
  $('finder').hidden = !words.length;   // before looking, as its bar takes some of the room
  if (words.length || sought.length) marks = editor.find(words, at); sought = words;
  $('finder').hidden = !words.length || !marks.count; $('finder').firstChild.textContent = `${marks.at + 1} of ${marks.count} found`; $('findUp').disabled = $('findDown').disabled = marks.count < 2;
}
$('findUp').onclick = () => mark(sought, marks.at - 1); $('findDown').onclick = () => mark(sought, marks.at + 1); $('findOff').onclick = () => mark([]);
for (const k of ['findUp', 'findDown', 'findOff']) $(k).onmousedown = e => e.preventDefault();
// A note left with nothing in it isn't worth keeping.
function tidy() {
  const n = open && store.notes.get(open);
  if (n && !n.deleted && isBlank(n.text)) { const id = open; open = null; store.purge(id); }
}
function closeNote() { hush(); keyboardAway(); editor.flush(); tidy(); open = null; drawNote(); drawList(); keepPlace(); }
/* A phone may drop the app from memory at any time. Coming back within the hour carries on in the same note, at the same place. */
function keepPlace() { if (store === local) memo('place', open && local?.notes.has(open) ? JSON.stringify({ id: open, at: Math.round($('text').scrollTop), when: Date.now() }) : null); }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') keepPlace(); });
addEventListener('pagehide', keepPlace);
function backToPlace() {
  let was = null; try { was = JSON.parse(memo('place')); } catch {}
  const n = was && local.notes.get(was.id); if (!n || n.deleted || !(Date.now() - was.when < 36e5)) return;
  show(was.id); const box = $('text'); let mine = true;
  for (const k of ['pointerdown', 'wheel', 'keydown']) box.addEventListener(k, () => { mine = false; }, { once: true });
  for (const ms of [0, 150, 600]) setTimeout(() => { if (mine && open === was.id) box.scrollTop = was.at; }, ms);   // pictures push the words down as they load
}

$('add').onclick = () => begin('note');
$('list').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.start) return begin(b.dataset.start); if (picks) pick(b.dataset.id); else show(b.dataset.id); };
hold($('list'), 'button[data-id]', b => { if (spot !== 'bin') { picks ||= new Set(); pick(b.dataset.id); } });
$('find').oninput = drawList;
$('back').onclick = closeNote;
function go(to) { closeNote(); spot = to; picks = null; only.clear(); $('find').value = ''; drawList(); }
$('pin').onclick = () => { const n = store.notes.get(open); if (n) store.edit(open, { pinned: !n.pinned }); };
/** Change several notes at once, with a way back. */
function change(ids, set, said) {
  const was = ids.map(id => store.notes.get(id)).filter(Boolean).map(n => [n.id, Object.fromEntries(Object.keys(set).map(k => [k, n[k]]))]);
  for (const [id] of was) store.edit(id, set);
  toast(said, 'Undo', () => { for (const [id, old] of was) if (store.notes.has(id)) store.edit(id, old); });
}
const many = (n, one, more) => (n === 1 ? one : n + ' notes ' + more);
function putAway(kind) {
  editor.flush(); const n = store.notes.get(open), id = open; if (!n || isBlank(n.text)) return closeNote();
  open = null; if (kind === 'bin') change([id], { deleted: Date.now() }, 'Moved to the bin'); else change([id], { archived: n.archived ? null : Date.now() }, n.archived ? 'Back in your notes' : 'Archived');
  drawNote(); drawList();
}
$('do').onclick = () => {
  keyboardAway(); editor.flush(); const n = store.notes.get(open), f = n && details(n); if (!n) return;
  sheet([
    ['Colour', n.colour ? n.colour[0].toUpperCase() + n.colour.slice(1) : 'None', () => chooseColour(n.colour, c => store.edit(n.id, { colour: c }))],
    ...(f.total ? [
      ['Move ticked items to the bottom', n.sink ? 'On. Tap to turn off' : 'Off. Tap to turn on for this note', () => { store.edit(n.id, { sink: !n.sink }); editor.sink(!n.sink); if (!n.sink) editor.sinkNow(); }],
      ...(f.done ? [['Untick all', 'To use the list again', () => { editor.untickAll(); toast('All unticked', 'Undo', () => editor.tools.undo[0]()); }], ['Delete ticked items', '', () => { editor.dropTicked(); toast('Ticked items deleted', 'Undo', () => editor.tools.undo[0]()); }]] : [])] : []),
    ...(f.pics.length ? [['Share pictures as a PDF', f.pics.length === 1 ? 'One page' : f.pics.length + ' pages', () => sharePdf(n.id)]] : []),
    ...(navigator.share ? [['Share', f.pics.length ? 'The words and pictures, to another app' : 'The words, to another app', () => shareNote(n)]] : []),
    ['Copy the words', 'To paste somewhere else', () => navigator.clipboard.writeText(asText(n.text)).then(() => toast('Copied'), () => toast('Copying isn’t allowed in this browser.'))],
    ['Duplicate', 'Makes a second note just like this one', () => { const id = newId(); store.edit(id, { text: n.text.replace(/^[^\n]*/, t => (/^(#{1,6} )?[^-*+>\d`!|[]/.test(t) ? t + ' (copy)' : t)), colour: n.colour, sink: n.sink }); show(id); toast('This is the copy'); }],
    ['Add to another note', 'Moves all of this to the end of a note you choose', () => addTo(n.id)],
    n.archived ? ['Take out of the archive', '', () => putAway('archive')] : ['Archive', 'Keeps it, out of the way. Search still finds it', () => putAway('archive')],
    ['Move to the bin', 'Deleted after 30 days', () => putAway('bin')]
  ], outline(n).title);
};
async function shareNote(n) {
  const text = asText(n.text), title = outline(n).title, files = [];
  for (const id of details(n).pics.slice(0, 10)) { const b = await store.picture(id, 'full').catch(() => null); if (b) files.push(new File([b], `picture-${files.length + 1}.${ENDINGS[b.type] || 'jpg'}`, { type: b.type })); }
  const all = { title, text, files }; try { await navigator.share(files.length && navigator.canShare?.(all) ? all : { title, text }); }
  catch (e) { if (e.name !== 'AbortError') { pfFault.note(e); toast('Sharing didn’t work. You can copy the words instead.'); } }
}
function chooseColour(now, act) {
  $('swatches').replaceChildren(...['', ...COLOURS].map(c => { const b = document.createElement('button'), i = document.createElement('i'); b.type = 'button'; if (c) i.dataset.colour = c; b.setAttribute('aria-pressed', c === now); b.append(i, c ? c[0].toUpperCase() + c.slice(1) : 'None'); b.onclick = () => { $('colours').close(); act(c); }; return b; }));
  $('colours').showModal();
}
/** Move one note's words to the end of another. The note they came from goes in the bin. */
function addTo(id) {
  const draw = () => {
    const words = $('chooserFind').value.toLowerCase().split(/\s+/).filter(Boolean);
    const list = [...store.notes.values()].filter(n => n.id !== id && !n.deleted && words.every(w => wordsOf(n).includes(w))).sort((a, b) => b.pinned - a.pinned || b.updated - a.updated).slice(0, 40);
    $('chooserList').replaceChildren(...list.map(n => { const li = document.createElement('li'), b = document.createElement('button'), s = document.createElement('small'); b.type = 'button'; s.textContent = outline(n).rest || when(n.updated); b.append(outline(n).title, s); b.onclick = () => { $('chooser').close(); move(n.id); }; li.append(b); return li; }));
    if (!list.length) $('chooserList').textContent = 'No other notes match.';
  };
  const move = to => {
    editor.flush(); const from = store.notes.get(id), n = store.notes.get(to); if (!from || !n) return;
    const was = n.text, text = was.trimEnd() + '\n\n' + from.text.trim();
    store.edit(to, { text }); store.edit(id, { deleted: Date.now() }); open = null; show(to);
    toast('Added to ' + outline(n).title.slice(0, 40), 'Undo', () => { editor.flush(); store.edit(id, { deleted: null }); if (store.notes.get(to)?.text === text) store.edit(to, { text: was }); show(id); });
  };
  $('chooserFind').value = ''; $('chooserFind').oninput = draw; draw(); $('chooser').showModal();
}

/* ---- selecting several notes ---- */

for (const [k, i] of [['colour', PALETTE], ['bin', BIN]]) document.querySelector(`[data-all=${k}]`).innerHTML = i;
function pick(id) { if (!picks.delete(id)) picks.add(id); if (!picks.size) picks = null; drawList(); }
function drawPicks() {
  if (picks) for (const id of picks) { const n = store.notes.get(id); if (!n || n.deleted) picks.delete(id); }
  $('picks').hidden = !picks; $('side').classList.toggle('picking', !!picks); if (!picks) return;
  $('picked').textContent = picks.size ? picks.size + ' selected' : 'Tap notes to select them';
  const b = document.querySelector('[data-all=archive]'), out = spot === 'archive'; b.innerHTML = out ? UNBOX : BOX; b.setAttribute('aria-label', out ? 'Take out of the archive' : 'Archive');
  for (const x of document.querySelectorAll('[data-all]')) x.disabled = !picks.size;
}
$('unpick').onclick = () => { picks = null; drawList(); };
$('picks').onclick = e => {
  const what = e.target.closest('[data-all]')?.dataset.all, ids = picks && [...picks]; if (!what || !ids?.length) return;
  const end = () => { picks = null; drawList(); }; editor.flush();
  if (what === 'colour') chooseColour(null, c => { change(ids, { colour: c }, many(ids.length, 'Colour changed', 'coloured')); end(); });
  else if (what === 'tag') askTag('Add a tag', 'Add', '', word => {
    const k = word.toLowerCase(), put = ids.map(id => store.notes.get(id)).filter(n => n && !details(n).tags.has(k)).map(n => [n.id, n.text, addTag(n.text, word)]); rewrite(put, `Tagged #${word}`); end();
  });
  else { if (ids.includes(open)) closeNote(); change(ids, what === 'bin' ? { deleted: Date.now() } : { archived: spot === 'archive' ? null : Date.now() }, what === 'bin' ? many(ids.length, 'Moved to the bin', 'moved to the bin') : spot === 'archive' ? 'Back in your notes' : many(ids.length, 'Archived', 'archived')); end(); }
};

/* ---- looking after tags ---- */

/** Change the words of several notes: [[id, old, new]]. Undo leaves alone any that were edited since. */
function rewrite(put, said) {
  for (const [id, , now] of put) store.edit(id, { text: now, quiet: true });
  toast(said, 'Undo', () => { for (const [id, was, now] of put) if (store.notes.get(id)?.text === now) store.edit(id, { text: was, quiet: true }); });
}
function askTag(title, yes, now, act, drop) {
  const f = $('tagger').querySelector('form'), read = () => $('tagName').value.trim().replace(/^#/, '');
  $('taggerTitle').textContent = title; $('tagSave').textContent = yes; $('tagName').value = now; $('tagNote').textContent = ''; $('untag').hidden = !drop;
  $('tagIdeas').replaceChildren(...allTags().filter(([k]) => k !== now.toLowerCase()).slice(0, 12).map(([, c]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = '#' + c.word; b.onclick = () => { $('tagName').value = c.word; $('tagName').oninput(); }; return b; }));
  $('tagName').oninput = () => { const w = read().toLowerCase(), hit = now && w !== now.toLowerCase() && allTags().find(([k]) => k === w); $('tagNote').textContent = hit ? `#${hit[1].word} already exists, so the two will become one.` : ''; };
  $('untag').onclick = () => { $('tagger').close(); drop(); };
  f.onsubmit = e => { e.preventDefault(); const w = read(); if (!isTag(w)) { $('tagNote').textContent = 'Start with a letter, then letters, numbers, - or _, with no spaces.'; return; } $('tagger').close(); act(w); };
  $('tagger').showModal(); $('tagName').select();
}
function editTag(k) {
  const c = allTags().find(t => t[0] === k)?.[1]; if (!c) return; editor.flush();
  const put = to => [...store.notes.values()].filter(n => details(n).tags.has(k)).map(n => [n.id, n.text, retag(n.text, k, to)]).filter(p => p[1] !== p[2] && p[2].trim());
  const swap = to => { if (only.delete('#' + k) && to) only.add('#' + to.toLowerCase()); };
  askTag('#' + c.word, 'Rename', c.word, w => { if (w === c.word) return; const p = put(w); swap(w); rewrite(p, `#${c.word} is now #${w}`); }, () => { const p = put(''); swap(''); rewrite(p, `#${c.word} removed from ${p.length} ${p.length === 1 ? 'note' : 'notes'}`); });
}
function listTags() {
  const t = allTags(); if (!t.length) return toast('No tags yet. Type # and a word in any note.');
  sheet(t.map(([k, c]) => ['#' + c.word, `${c.n} ${c.n === 1 ? 'note' : 'notes'}`, () => editTag(k)]), 'Tags');
}
$('undelete').onclick = () => { store.edit(open, { deleted: null }); open = null; drawNote(); drawList(); toast('Put back'); };
$('purge').onclick = () => ask('Delete this note for good? This can’t be undone.', 'Delete', () => { const id = open; open = null; store.purge(id); drawNote(); drawList(); });

function use(s) {
  $('add').disabled = false;
  store = s; open = shown = null; spot = 'notes'; only.clear(); picks = null; thumbs.clear(); for (const u of urls.values()) u.then(x => x && URL.revokeObjectURL(x)); urls = new Map(); $('find').value = '';
  s.on('change', id => { if (s !== store) return; drawSoon(); if (open && (id === null || id === open)) { if (s.remote && s.loaded && !s.notes.has(open) && editor.view.state.doc.content.size > 2) open = null; drawNote(); } });
  s.on('words', () => { if (s === store && $('find').value) drawSoon(); });
  s.on('unsaved', () => { if (s === store) { drawSaved(); drawLink(); drawAlarm(); } });
  s.on('safe', () => { why = null; if (s === store) { drawSaved(); drawAlarm(); toast('Everything is saved again'); } });
  s.on('trouble', e => { if (s.remote) toast('Your phone couldn’t save that. Check it has free space.'); else if (e) { why = e; if (s === store) drawAlarm(); } else toast('That couldn’t be saved. Check this device has free space.'); });
  drawNote(); drawList(); drawAlarm();
}

/* ---- reminders ---- */

const R = globalThis.pfRemind;
const canAlert = () => 'Notification' in globalThis && !!navigator.serviceWorker;
const forInput = t => { const d = new Date(t); return new Date(t - d.getTimezoneOffset() * 60e3).toISOString().slice(0, 16); };
const at = (days, h) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(h, 0, 0, 0); return +d; };

function editReminder() {
  keyboardAway(); editor.flush();
  const n = store.notes.get(open); if (!n) return;
  const quick = [['In 1 hour', Date.now() + 36e5], ['This evening', at(0, 18)], ['Tomorrow morning', at(1, 9)], ['Next week', at(7, 9)]].filter(q => q[1] > Date.now());
  $('quick').replaceChildren(...quick.map(([label, t]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = () => { $('at').value = forInput(t); }; return b; }));
  $('at').value = forInput(n.remind && !isDue(n) ? n.remind : at(1, 9)); $('repeat').value = n.repeat || '';
  $('unring').hidden = !n.remind; $('ringNote').textContent = ringHelp();
  $('calendar').checked = !store.remote && memo('calendar') !== 'no'; $('reminder').showModal();
}
function ringHelp() {
  if (store.remote) return 'Rings on your phone while Pocket Notes is open there. Ticking the box adds it to this computer’s calendar.';
  if (!canAlert()) return 'This browser can’t show notifications here, so use your calendar. On an iPhone, adding the app to your Home Screen can fix that.';
  if (Notification.permission === 'denied') return 'Notifications are blocked for this site, so use your calendar, or allow them in your browser’s settings.';
  return store.notes.get(open)?.remind ? 'If you change or remove it here, change it in your calendar as well.' : '';
}
$('bell').onclick = $('ringing').onclick = editReminder;
$('unring').onclick = () => { $('reminder').close(); store.edit(open, { remind: null }); };
$('reminder').querySelector('form').onsubmit = async e => {
  e.preventDefault();
  const t = +new Date($('at').value), id = open;
  if (!(t > Date.now())) { $('ringNote').textContent = 'Pick a time that hasn’t passed yet.'; return; }
  // Ask while this still counts as the person's own tap.
  if (!store.remote && canAlert() && Notification.permission === 'default') await Notification.requestPermission();
  const repeat = $('repeat').value, wanted = $('calendar').checked;
  if (!store.remote) memo('calendar', wanted ? null : 'no');
  $('reminder').close(); store.edit(id, { remind: t, repeat });
  if (wanted) {
    const how = await hand(calendarFile(store.notes.get(id), t, repeat));
    toast(how === 'saved' ? 'Reminder set. Open the downloaded file to add it to your calendar.' : how ? 'Reminder set' : 'Reminder set, but not added to your calendar');
  } else if (!store.remote && (!canAlert() || Notification.permission !== 'granted')) toast('Saved, but notifications are off, so it won’t ring.');
  else toast('Reminder set for ' + soon({ remind: t, repeat }));
};
function calendarFile(n, t, repeat) {
  const stamp = x => new Date(x).toISOString().replace(/[-:]|\.\d+/g, ''), esc = x => x.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');
  const d = new Date(t), p = x => String(x).padStart(2, '0'), here = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(d.getHours())}${p(d.getMinutes())}00`;
  const every = { day: 'DAILY', week: 'WEEKLY', month: 'MONTHLY' }[repeat], o = outline(n);
  // Lines may be at most 75 bytes, so long ones carry on after a space.
  const fold = l => { let out = '', size = 0; for (const ch of l) { const b = new TextEncoder().encode(ch).length; if (size + b > 73) { out += '\r\n '; size = 1; } out += ch; size += b; } return out; };
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PocketForge//Pocket Notes//EN', 'BEGIN:VEVENT', `UID:${n.id}-${t}@pocket-notes`, 'DTSTAMP:' + stamp(Date.now()),
    'DTSTART:' + here, 'DURATION:PT15M', ...(every ? ['RRULE:FREQ=' + every] : []), 'SUMMARY:' + esc(o.title), ...(o.rest ? ['DESCRIPTION:' + esc(o.rest)] : []),
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(o.title), 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].map(fold).join('\r\n');
  return new File([ics], 'reminder.ics', { type: 'text/calendar' });
}

// On the device that keeps the notes: ring what is due while the app is open, and anything missed when it opens again.
async function ringNow() {
  if (store !== local || !local || !canAlert() || Notification.permission !== 'granted') return;
  if (![...local.notes.values()].some(n => n.remind && !n.deleted && n.remind <= Date.now() && n.rang !== n.remind)) return;
  await R.ring(await navigator.serviceWorker.ready);
}
function startReminders() {
  let nudged = false;
  local.on('change', id => {
    // Set from the laptop, so this phone was never asked whether it may ring.
    if (nudged || !(local.notes.get(id)?.remind > Date.now()) || $('reminder').open || !canAlert() || Notification.permission !== 'default') return;
    nudged = true; toast('That reminder can’t ring until you allow notifications.', 'Allow', () => Notification.requestPermission());
  });
  ringNow();
  setInterval(() => { ringNow(); drawSoon(); }, 10e3);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') ringNow(); });
}
navigator.serviceWorker?.addEventListener('message', e => { if (e.data?.open && store?.notes.has(e.data.open)) show(e.data.open); });

/* ---- small things ---- */

let toasting = 0;
function toast(text, label, act) {
  clearTimeout(toasting); $('toast').replaceChildren(text);
  if (label) { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = () => { $('toast').replaceChildren(); act(); }; $('toast').append(b); }
  $('toast').popover = 'manual'; if (text) { $('toast').hidePopover?.(); $('toast').showPopover?.(); }   // above any open dialog
  toasting = setTimeout(() => $('toast').replaceChildren(), label ? 9000 : 4000);
}
function ask(text, yes, act) {
  $('askText').textContent = text; $('askYes').textContent = yes;
  $('askYes').onclick = () => { $('ask').close(); act(); };
  $('ask').showModal();
}
document.addEventListener('click', e => { if (e.target.closest('[data-close]')) e.target.closest('dialog').close(); else if (e.target.nodeName === 'DIALOG' && e.target.id !== 'scanner') e.target.close(); });

/* ---- lock ---- */

const lock = new Lock(memo), AWAY = 60e3; let shut = false, left = 0, opened = Promise.resolve(), letIn = null, lockable = false, byPin = false;   // byPin: the PIN was used, so the finger may not work at all
canLock().then(yes => { lockable = yes; });
/** Cover everything until the person proves who they are. */
function shutIt() {
  if (shut) return; shut = true; opened = new Promise(res => { letIn = res; });
  document.activeElement?.blur?.(); document.body.classList.add('locked'); document.body.classList.remove('covered');
  $('pinForm').hidden = true; $('usePin').hidden = false; $('pinIn').value = $('lockNote').textContent = ''; cover();
}
// An open dialog makes everything outside it dead to taps, so the lock then has to be one as well. Otherwise it isn't, so that back leaves the app as usual.
function cover() { const d = $('lock'); if (d.open || d.matches(':popover-open')) return; if (d.showPopover && !document.querySelector('dialog:modal')) d.showPopover(); else d.showModal(); }
$('lock').addEventListener('cancel', e => e.preventDefault());
$('lock').addEventListener('close', () => { if (shut) cover(); });
function openIt(pin = false) {
  if (!shut) return; shut = false; byPin = pin; $('lockNote').textContent = ''; left = 0; const d = $('lock'); if (d.open) d.close(); if (d.matches(':popover-open')) d.hidePopover();
  document.body.classList.remove('locked', 'covered'); $('pinIn').value = ''; letIn();
}
async function askFinger() {
  $('lockNote').textContent = ''; if (await lock.ask()) return openIt();
  if (shut) $('lockNote').textContent = 'That didn’t work. Try again, or use your spare PIN.';
}
/** Ask straight away, once the page has the person's attention, as the browser refuses before that. */
function askSoon() {
  const go = () => { if (shut && document.visibilityState === 'visible' && $('pinForm').hidden) askFinger(); };
  if (document.hasFocus()) go(); else addEventListener('focus', go, { once: true });
}
$('unlock').onclick = askFinger;
$('usePin').onclick = () => { $('usePin').hidden = true; $('pinForm').hidden = false; $('lockNote').textContent = ''; $('pinIn').focus(); };
$('pinForm').onsubmit = async e => {
  e.preventDefault(); const text = $('pinIn').value.trim(); if (!text) return;
  const soon = () => { const s = Math.ceil(lock.wait / 1000); return s > 90 ? `Too many tries. Wait ${Math.ceil(s / 60)} minutes.` : `Too many tries. Wait ${s} seconds.`; };
  if (lock.wait) return void ($('lockNote').textContent = soon());
  $('lockNote').textContent = 'Checking…'; $('pinIn').value = '';
  if (await lock.pin(text)) openIt(true); else $('lockNote').textContent = lock.wait ? soon() : 'That isn’t the PIN.';
};
document.addEventListener('visibilitychange', () => {
  if (!lock.on) return;
  if (document.visibilityState === 'hidden') { if (!shut) { left = Date.now(); document.body.classList.add('covered'); } return; }
  // A clock that has gone backwards counts as a long time away.
  if (!shut && left && !(Date.now() - left < AWAY && Date.now() >= left)) shutIt();
  document.body.classList.remove('covered'); left = 0; if (shut) askSoon();
});
if (lock.on) { shutIt(); askSoon(); }

function setLock() {
  if (lock.on) return ask('Turn off the fingerprint lock? Anyone using this device could then open your notes.', 'Turn off', async () => { if (byPin || await lock.ask()) { lock.clear(); toast('The lock is off'); } else toast('The lock is still on.'); });
  $('newPin').value = $('lockerNote').textContent = ''; $('locker').showModal();
}
$('locker').querySelector('form').onsubmit = async e => {
  e.preventDefault(); const pin = $('newPin').value.trim();
  if (!goodPin(pin)) return void ($('lockerNote').textContent = 'The PIN needs 6 to 12 digits.');
  try { await lock.set(pin); $('newPin').value = ''; $('locker').close(); toast('The lock is on'); }
  catch (err) { if (err.name !== 'NotAllowedError') { pfFault.note(err); console.error(err); } $('lockerNote').textContent = 'The lock wasn’t turned on. Your device didn’t confirm it was you.'; }
};

/* ---- menu and backups ---- */

$('more').onclick = () => {
  // Before the notes have opened there is little to offer, but a button should never do nothing.
  if (!store) return sheet([['Reload Pocket Notes', 'Tries again to open your notes', () => location.reload()], ['Copy details of the problem', 'To help get it fixed. It never includes your notes', copyDetails]], 'Your notes haven’t opened yet');
  const count = { notes: 0, archive: 0, bin: 0 }; for (const n of store.notes.values()) count[spotOf(n)]++;
  const place = (k, label) => [label, '', () => go(k), { count: count[k], here: spot === k }];
  const warn = !store.remote && (folder.state === 'ask' || folder.state === 'failed' || (folder.state === 'off' && !+memo('backup') && store.notes.size));
  sheet([
    place('notes', 'Notes'), place('archive', 'Archive'), place('bin', 'Bin'), ['Tags', '', listTags, { line: true }],
    ['Select notes', '', () => { if (spot === 'bin') go('notes'); picks = new Set(); if (open && !wide.matches) closeNote(); drawList(); }],
    ...(store.remote ? [] : [link ? ['Disconnect laptop', '', hangUp] : ['Connect a laptop', '', scan]]),
    ['Settings', warn ? safety() : '', settings], ...(store.remote ? [['Disconnect', 'Forget the notes shown here', leave]] : []),
    ['Exit app', '', exit, { last: true }]
  ], 'Pocket Notes', 'side');
};
/** Leave: back to the PocketForge apps, or close the window if this was opened as an app of its own. */
function exit() {
  if (voice) return toast('Still recording. Save or discard it first.');
  editor.flush(); const hub = new URL('../../', location.href).href;
  if (matchMedia('(display-mode:standalone)').matches && !document.referrer.startsWith(hub)) { window.close(); setTimeout(() => window.pfHub(), 400); } else window.pfHub();
}
function settings() {
  const items = [], mute = memo('read') === 'no', off = memo('previews') === 'no', mine = !store.remote;
  items.push(mine ? ['Backups', safety(), backups] : ['Back up notes', 'Save every note and picture in one file', backUp]);
  if (mine && (lockable || lock.on)) items.push(['Fingerprint lock: ' + (lock.on ? 'on' : 'off'), lock.on ? 'Asks when the app opens and after a minute away' : 'Keep other people out of your notes', setLock]);
  if (mine) items.push(['Read text in pictures: ' + (mute ? 'off' : 'on'), mute ? 'Tap so search can find pictures by their words' : 'Done on this device, so search finds them. Tap to stop', () => { memo('read', mute ? null : 'no'); readQuietly(); settings(); }]);
  items.push(['YouTube previews: ' + (off ? 'off' : 'on'), off ? 'Tap to fetch titles and pictures from YouTube' : 'Tap to stop contacting YouTube', () => { memo('previews', off ? null : 'no'); settings(); }]);
  if (mine && !link) items.push(['Open another device’s notes', 'Shows a code for that device to scan', () => { memo('here', null); startComputer(); }]);
  items.push(['Copy details for a problem report', 'About the app and this device. It never includes your notes', copyDetails]);
  sheet(items, 'Settings');
}
const copyDetails = async () => { const t = await pfFault.details(); navigator.clipboard.writeText(t).then(() => toast('Details copied'), () => toast('Copying isn’t allowed in this browser.')); };
// Each menu entry's icon, by its label (without any ": on" at the end).
const ICONS = (() => {
  const page = svg('<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5"/>'), tag = svg('<path d="M4 4h8l8 8-8 8-8-8zM8.500 8.500h.01"/>'), check = svg('<path d="M4 4h16v16H4zM8 12l3 3 5-6"/>'), laptop = svg('<path d="M5 5h14v10H5zM2.500 19h19"/>'), off = svg('<path d="M5 5h14v10H5zM2.500 19h19M9.500 8l5 4.500M14.500 8l-5 4.500"/>');
  const gear = svg('<path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5"/>'), out = svg('<path d="M13 4H5v16h8M10 12h11M17 8l4 4-4 4"/>'), copy = svg('<path d="M9 9h11v11H9zM5 15H4V4h11v1"/>'), two = svg('<path d="M9 9h11v11H9zM5 15H4V4h11v1M14.500 12v5M12 14.500h5"/>'), share = svg('<path d="M12 15V4M8 8l4-4 4 4M6 12H5v8h14v-8h-1"/>');
  const disk = svg('<path d="M12 4v11M8 11l4 4 4-4M4 17v3h16v-3"/>'), up = svg('<path d="M12 15V4M8 8l4-4 4 4M4 17v3h16v-3"/>'), fold = svg('<path d="M3 6h7l2 2h9v11H3z"/>'), again = svg('<path d="M20 11a8 8 0 10-2 6M20 5v6h-6"/>'), stop = svg('<path d="M12 3a9 9 0 100 18 9 9 0 000-18zM6 6l12 12"/>'), shield = svg('<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6zM9 12l2 2 4-4"/>');
  const finger = svg('<path d="M6 11a6 6 0 0112 0v2M9 20c-.8-2-1-5-1-8a4 4 0 018 0c0 3 0 5-.6 8M12 12c0 4 0 6-.4 9M4.500 15v-2M18 17l-.3 2"/>'), video = svg('<path d="M3 6h18v12H3zM10 9.500l5 2.500-5 2.500z"/>'), camera = svg('<path d="M4 7h4l1.500-2h5L16 7h4v12H4zM12 9.500a3.500 3.500 0 100 7 3.500 3.500 0 000-7z"/>'), link = svg('<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>'), down = svg('<path d="M4 6h10M4 11h10M4 16h6M18 8v11M15 16l3 3 3-3"/>'), into = svg('<path d="M6 3h9l4 4v14H6zM12.500 10v7M9 13.500h7"/>'), help = svg('<path d="M12 3a9 9 0 100 18 9 9 0 000-18zM12 11v6M12 7.500h.01"/>');
  return { Notes: page, Archive: BOX, Bin: BIN, Tags: tag, 'Select notes': check, 'Connect a laptop': laptop, 'Disconnect laptop': off, Disconnect: off, Settings: gear, 'Exit app': out, 'Reload Pocket Notes': again, 'Copy details of the problem': help, 'Copy details for a problem report': help,
    Backups: shield, 'Back up notes': disk, 'Fingerprint lock': finger, 'Read text in pictures': SCAN, 'YouTube previews': video, 'Open another device’s notes': laptop,
    'Back up now': again, 'Carry on backing up': again, 'Try again': again, 'Back up by itself': fold, 'Change folder': fold, 'Stop automatic backups': stop, 'Save a backup file': disk, 'Restore from a folder': up, 'Restore from a file': up, 'Storage is protected': shield, 'Protect storage': shield,
    Colour: PALETTE, 'Move ticked items to the bottom': down, 'Untick all': again, 'Delete ticked items': CROSS, 'Share pictures as a PDF': page, Share: share, 'Copy the words': copy, Duplicate: two, 'Add to another note': into, 'Take out of the archive': UNBOX, 'Move to the bin': BIN,
    'Take a photo': camera, 'Scan a document': SCAN, 'Choose pictures': pictureOf('picture'), 'Save to this device': disk, 'Open link': link, Delete: BIN, Remove: BIN };
})();
/** A menu: [[label, explanation, what to do, more]]. at 'side' slides it in from the left. more: a count, here (this is where you are), line (ends a group), last (sits at the bottom). */
function sheet(items, title, at = '') {
  $('menu').dataset.at = at;
  const h = document.createElement('h2'); h.textContent = title || '';
  $('menu').replaceChildren(...(title ? [h] : []), ...items.map(([a, b, act, more = {}]) => {
    const x = document.createElement('button'), s = document.createElement('small'), words = document.createElement('span'), icon = ICONS[a.split(': ')[0]];
    x.type = 'button'; s.textContent = b; words.append(a); if (b) words.append(s); if (icon) x.innerHTML = icon; x.append(words); x.classList.toggle('line', !!more.line); x.classList.toggle('last', !!more.last);
    if (more.here) x.setAttribute('aria-current', 'page'); if (more.count) { const c = document.createElement('i'); c.textContent = more.count; x.append(c); } x.onclick = () => { $('menu').close(); act(); }; return x;
  }));
  if (!$('menu').open) $('menu').showModal(); $('menu').scrollTop = 0;
}

/* Backups. One file on request, or a folder that is kept up to date by itself (backup.js). */
const folder = new Backup({ memo, tell: () => { if ($('menu').open && $('menu').dataset.at === 'backups') backups(); }, gather() {
  if (!local?.notes.size) return null;
  const notes = [...local.notes.values()], pictures = new Map(); let revs = 0;
  for (const n of notes) { revs += n.rev || 0; const d = details(n); for (const id of [...d.pics, ...d.sounds]) pictures.set(id, () => local.picture(id, 'full').catch(() => null)); }
  return { mark: `${notes.length}-${revs}-${pictures.size}-${local.words.size}`, pictures, json: device => JSON.stringify({ app: 'pocket-notes', version: 2, saved: Date.now(), device, notes, pictures: [...pictures.keys()].map(id => ({ id, words: local.words.get(id) })) }, null, 1) };
} });
const ago = t => { const m = Math.round((Date.now() - t) / 60e3); return m < 1 ? 'just now' : m < 60 ? `${m} ${m === 1 ? 'minute' : 'minutes'} ago` : when(t); };
/** One line on how safe the notes are, for the menu. */
function safety() {
  if (folder.state === 'on') return folder.last ? 'Backed up by itself, ' + ago(folder.last) : 'Backed up by itself';
  if (folder.state !== 'off') return 'Automatic backups have stopped. Tap to fix them';
  const last = +memo('backup'); return last ? 'Last backup ' + when(last) : 'Never backed up. If you lose this device, its notes go too';
}
async function backups() {
  const items = [], at = folder.state, held = await navigator.storage?.persisted?.().catch(() => false);
  if (at === 'on') items.push(['Back up now', folder.last ? `Last done ${ago(folder.last)}, to “${folder.name}”` : `Saves to “${folder.name}”`, () => folderNow()]);
  if (at === 'ask') items.push(['Carry on backing up', `This browser needs your OK to use “${folder.name}” again`, carryOn]);
  if (at === 'failed') items.push(['Try again', `The last backup to “${folder.name}” didn’t work. Check the folder is still there and the device has free space`, carryOn]);
  if (canPick()) items.push(at === 'off' ? ['Back up by itself', 'Pick a folder once, and your notes are copied there as they change', pickFolder] : ['Change folder', 'The backups in the old folder stay there', pickFolder]);
  if (at !== 'off') items.push(['Stop automatic backups', 'The backups already made stay in the folder', () => folder.stop().then(() => toast('Automatic backups are off'))]);
  items.push(['Save a backup file', 'Every note and picture in one file, to keep somewhere other than this device', backUp]);
  if (canPick()) items.push(['Restore from a folder', 'Brings back automatic backups. It never deletes any notes', fromAFolder]);
  items.push(['Restore from a file', 'Adds the notes from a backup file, and never deletes any', () => $('file').click()]);
  if (navigator.storage?.persist) items.push(held ? ['Storage is protected', 'This browser has promised not to clear your notes to make room', () => {}] : ['Protect storage', 'This browser may clear your notes if the device runs very low on space. Tap to ask it not to', async () => toast(await navigator.storage.persist() ? 'Your notes’ storage is protected' : 'The browser said no for now. Installing the app and using it often can help.')]);
  sheet(items, 'Backups', 'backups');
}
async function folderNow() {
  editor.flush(); toast('Backing up…');
  try { await folder.now(); toast(`Backed up to “${folder.name}”`); } catch { toast(folder.state === 'ask' ? 'The browser stopped the backup.' : 'The backup didn’t work.', 'Fix', backups); }
}
async function carryOn() { if (await folder.allow().catch(() => false)) folderNow(); else toast('Backups stay paused until you allow them.', 'Backups', backups); }
async function pickFolder() {
  let old; try { old = await folder.choose(); } catch (e) { pfFault.note(e); console.error(e); return toast('That folder can’t be used. Try another one.'); }
  if (!old) return;
  if (local.notes.size) await folderNow(); else toast('Your notes will be backed up there');
  // Such as on a new phone, with the folder copied over from the old one.
  const n = old.reduce((k, b) => k + b.data.notes.filter(x => !x.deleted).length, 0);
  if (n) ask(`That folder also holds a backup from another device, or from before this app was reinstalled, with ${n} ${n === 1 ? 'note' : 'notes'}. Add them here?`, 'Add them', () => bringFolder(old));
}
async function fromAFolder() {
  let found; try { found = await fromFolder(); } catch (e) { pfFault.note(e); console.error(e); return toast('That folder can’t be read. Try another one.'); }
  if (!found) return; if (!found.length) return toast('There are no Pocket Notes backups in that folder.');
  bringFolder(found);
}
async function bringFolder(found) {
  const best = new Map(), pics = new Map();
  for (const b of found) { for (const n of b.data.notes) if (n?.id && !(best.get(n.id)?.updated >= n.updated)) best.set(n.id, n); const words = new Map((b.data.pictures || []).map(p => [p.id, p.words])); for (const id of b.ids) pics.set(id, { id, words: words.get(id), read: () => b.picture(id) }); }
  const list = [...best.values()], text = list.map(n => n.text).join('\n'); await bring(list, [...pics.values()].filter(p => text.includes('pn:' + p.id)));
}
/* Look every minute whether a backup is due, and when the app is put away. */
function startBackups() {
  folder.open().then(() => {
    const look = age => { if (store === local) folder.due(age); };
    look(); setInterval(look, 60e3); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { editor.flush(); look(10 * 60e3); } else look(); });
    setTimeout(() => opened.then(() => setTimeout(nag, 500)), 1500);
  }).catch(e => { pfFault.note(e); console.error(e); });
}

async function backUp() {
  editor.flush();
  const day = new Date().toISOString().slice(0, 10), notes = [...store.notes.values()], files = [], pictures = [], from = store; let lost = 0;
  const ids = [...new Set(notes.flatMap(n => [...details(n).pics, ...details(n).sounds]))]; if (ids.length) toast('Gathering your pictures and recordings…');
  for (const id of ids) {
    const b = await from.picture(id, 'full').catch(() => null); if (!b) { lost++; continue; }
    const type = ENDINGS[b.type] ? b.type : 'image/jpeg'; pictures.push({ id, type, words: store.words.get(id) }); files.push([`pictures/${id}.${ENDINGS[type]}`, b]);
  }
  if (from !== store) return;
  const file = new File([await zip([['notes.json', new Blob([JSON.stringify({ app: 'pocket-notes', version: 2, saved: Date.now(), notes, pictures }, null, 1)])], ...files])], `pocket-notes-${day}.zip`, { type: 'application/zip' });
  const how = await hand(file); if (!how) return;
  if (!store.remote) memo('backup', Date.now());
  if (lost) toast(`Backed up, but ${lost} ${lost === 1 ? 'picture was' : 'pictures were'} missing`); else if (how === 'saved') toast('Backup saved to your downloads');
}
function download(file) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60e3);
}
/** Give the person a file: the share sheet on a phone, or a download. */
async function hand(file) {
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return ''; }
  }
  download(file); return 'saved';
}
$('file').onchange = async () => {
  const f = $('file').files[0]; $('file').value = ''; if (!f) return;
  let list, pics = [], parts = null;
  try {
    parts = await unzip(f).catch(() => null);
    const d = JSON.parse(parts ? await (await parts.get('notes.json')()).text() : await f.text()); if (d.app !== 'pocket-notes' || !Array.isArray(d.notes)) throw 0;
    list = d.notes; if (parts && Array.isArray(d.pictures)) pics = d.pictures.filter(p => p && ENDINGS[p.type] && /^[\w-]{1,64}$/.test(p.id));
  } catch { return toast('That isn’t a Pocket Notes backup.'); }
  await bring(list, pics.map(({ id, type, words }) => ({ id, words, read: async () => new Blob([await (await parts.get(`pictures/${id}.${ENDINGS[type]}`)()).arrayBuffer()], { type }) })));
};
/** Add what a backup holds. pics: [{ id, words, read() }], where read() gives the picture's blob. */
async function bring(list, pics) {
  try {
    let lost = 0; if (pics.length) toast('Restoring your pictures…');
    for (const { id, words, read } of pics) {
      if (await store.picture(id, 'full')) continue;
      let p; try { const blob = await read(); p = { blob, thumb: SOUNDS[blob.type] ? null : (await shrink(blob)).thumb }; } catch { lost++; continue; }
      if (typeof words === 'string') await store.setWords(id, words);
      await store.addPicture(id, p); forget(id);
    }
    const n = await store.restore(list); toast(lost ? `Restored, but ${lost} ${lost === 1 ? 'picture' : 'pictures'} couldn’t be read` : n ? `Restored ${n} ${n === 1 ? 'note' : 'notes'}` : 'You already have everything in that backup.'); }
  catch { toast('The backup couldn’t be saved. Check this device has free space.'); }
}

/* ---- link bar ---- */

function drawLink() {
  const bar = $('link');
  if (!link || (store?.remote !== true && link instanceof Computer)) { bar.hidden = true; return; }
  const far = link instanceof Computer, on = link.up;
  let text;
  if (far) text = on ? 'Showing the notes on your phone' : 'Lost your phone. Unlock it and open Pocket Notes' + (store.unsaved ? '. Your changes will be sent when it’s back, so keep this page open' : '');
  else text = on ? 'Connected to your laptop. Keep this open' : link.state === 'calling' ? 'Connecting to your laptop…'
    : link.why === 'gone' ? 'Can’t find the laptop. Is its page still open?' : link.why === 'offline' ? 'No internet, which is needed to connect' : 'Couldn’t reach the laptop. Try the same Wi-Fi';
  bar.classList.toggle('off', !on); bar.hidden = false;
  const dot = document.createElement('i'), s = document.createElement('span'), b = document.createElement('button');
  s.textContent = text; b.type = 'button'; b.textContent = far || on ? 'Disconnect' : 'Stop'; b.onclick = far ? leave : hangUp;
  if (bar.querySelector('span')?.textContent !== text) bar.replaceChildren(dot, s, b);
}

/* ---- phone side: scan and share ---- */

async function stayAwake() {
  if (((link instanceof Phone && link.up) || voice) && document.visibilityState === 'visible') { if (!wake || wake.released) try { wake = await navigator.wakeLock?.request('screen'); } catch {} }
  else { wake?.release().catch(() => {}); wake = null; }
}
document.addEventListener('visibilitychange', stayAwake);

async function connect(code) {
  brief('laptop', code);
  const mine = link = new Phone(code);
  link.on('state', () => { drawLink(); stayAwake(); });
  link.on('up', () => toast('Laptop connected'));
  link.on('bye', () => { ended(); toast('The laptop disconnected'); });
  link.on('retry', () => { if (link === mine && mine.tries > 25) { hangUp(); toast('Stopped looking for the laptop'); } });
  // serve() needs the id, which start() works out, and must listen before the first connection.
  await link.start(); if (link !== mine) return;
  unserve = serve(link, store); drawLink();
}
function ended() { unserve?.(); unserve = null; link = null; brief('laptop', null); drawLink(); stayAwake(); }
function hangUp() { const l = link; ended(); l?.leave(); }

let stream = null;
async function scan() {
  $('address').textContent = (location.host + location.pathname).replace(/index\.html$/, '').replace(/\/$/, '');
  $('scanNote').textContent = ''; $('paste').value = ''; $('view').hidden = false; $('scan').showModal();
  const video = $('scan').querySelector('video');
  try {
    const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } });
    if (!$('scan').open) return s.getTracks().forEach(t => t.stop());
    stream = s; video.srcObject = s; await video.play();
  } catch { $('view').hidden = true; $('scanNote').textContent = 'The camera isn’t available. Allow it for this site, or copy the code from the laptop and paste it here.'; return; }
  const { default: jsQR } = await import('./vendor/jsqr.mjs');
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
  const look = () => {
    if (!stream || !$('scan').open) return;
    if (video.videoWidth) {
      const side = Math.min(video.videoWidth, video.videoHeight), k = c.width = c.height = Math.min(side, 640);
      g.drawImage(video, (video.videoWidth - side) / 2, (video.videoHeight - side) / 2, side, side, 0, 0, k, k);
      const hit = jsQR(g.getImageData(0, 0, k, k).data, k, k, { inversionAttempts: 'dontInvert' });
      if (hit && gotCode(hit.data)) return;
    }
    setTimeout(look, 120);
  };
  look();
}
function gotCode(raw) {
  const code = raw.trim();
  if (!isCode(code)) { $('scanNote').textContent = 'That isn’t a Pocket Notes code.'; return false; }
  $('scan').close(); connect(code); return true;
}
$('scan').addEventListener('close', () => { stream?.getTracks().forEach(t => t.stop()); stream = null; });
$('typed').onsubmit = e => { e.preventDefault(); gotCode($('paste').value); };

/* ---- computer side: show a code ---- */

async function startComputer(code = newCode()) {
  $('app').hidden = true; $('link').hidden = true; $('pair').hidden = false;
  const q = qrcode(0, 'M'); q.addData(code); q.make();
  $('code').innerHTML = q.createSvgTag({ scalable: true, margin: 0 });
  $('copy').onclick = async () => { try { await navigator.clipboard.writeText(code); toast('Code copied. Paste it on your phone.'); } catch { toast('Copying isn’t allowed in this browser.'); } };
  brief('code', code);
  const l = link = new Computer(code);
  const far = new RemoteStore(l);
  l.on('state', s => {
    if (link !== l) return;
    $('pairState').textContent = { starting: 'Getting ready…', waiting: 'Waiting for your phone…', offline: 'Can’t reach the connection service. Check your internet. Trying again…' }[s] || '';
    drawLink(); drawSaved();
  });
  l.on('up', () => { if (store !== far) { use(far); $('pair').hidden = true; $('app').hidden = false; } drawLink(); });
  l.on('bye', () => { if (link !== l) return; const lost = far.unsaved; fresh(); toast(lost ? 'Your phone disconnected before the last change was saved.' : 'Your phone disconnected'); });
  await l.start();
}
function fresh() { store = null; open = shown = null; editor.set('', true); $('list').replaceChildren(); rows = new Map(); view = chipped = ''; document.body.classList.remove('reading'); startComputer(); }
function leave() {
  const go = () => { const l = link; link = null; l?.leave(); fresh(); };
  if (store?.unsaved) ask('Some changes haven’t reached your phone yet. Disconnect and lose them?', 'Disconnect', go); else go();
}
$('here').onclick = () => { const l = link; link = null; l?.stop(); brief('code', null); memo('here', '1'); startHere(); };
addEventListener('beforeunload', e => { if (store?.unsaved && (store.remote || (store.failing && !store.spared))) e.preventDefault(); });

/* ---- start ---- */

let local = null;
/** The notes haven't opened. Say so, as an empty list would look as if they had gone, and nothing can be saved yet. */
function stuck(other) {
  if (local || (!other && !$('stuck').hidden)) return;
  $('stuck').textContent = other ? 'Pocket Notes is also open somewhere else, in an older version that is holding on to your notes. Close your other Pocket Notes tabs and windows, and your notes will open here.'
    : 'Your notes are taking a long time to open. Close Pocket Notes everywhere it is open, then open it again.';
  $('stuck').hidden = false;
}
async function startHere() {
  $('pair').hidden = true; $('app').hidden = false;
  const first = !local, waiting = setTimeout(() => stuck(false), 6000);
  window.pfDb.blocked = () => { navigator.serviceWorker?.ready.then(r => r.active?.postMessage({ free: 'notes' })); setTimeout(() => { if (!local) stuck(true); }, 2500); };
  try { local ||= await new LocalStore().open(); }
  catch (e) { pfFault.note(e); console.error(e); clearTimeout(waiting); $('app').hidden = true; $('toast').textContent = 'This browser won’t let the app store notes. Private browsing can cause that.'; return; }
  clearTimeout(waiting); $('stuck').hidden = true;
  use(local); drawLink(); if (first) { startReminders(); startReading(); }
  await opened;   // a shortcut could start a recording or open a note
  await arrive().catch(e => { console.error(e); pfFault.fault(e); });
  navigator.storage?.persist?.().catch(() => {});
  if (first) startBackups();
  const code = brief('laptop'); if (code && isCode(code)) connect(code);
}

/** Opened from a notification, the Share menu or a press on the app's icon. */
async function arrive() {
  const asked = new URLSearchParams(location.search), id = asked.get('note'), fresh = asked.get('new'), shared = asked.get('shared');
  for (const k of ['note', 'new', 'shared']) asked.delete(k);
  if (id || fresh || shared) history.replaceState(history.state, '', location.pathname + (asked.size ? '?' + asked : ''));
  if (id && local.notes.has(id)) show(id);
  if (!id && !fresh && !shared) backToPlace();
  if (fresh) begin(fresh);
  // Anything left from a share that was cut short is picked up here too.
  const box = await pfDb.within('inbox', 'readonly', s => s.getAllKeys()); let last = null, lost = 0;
  for (const key of box) {
    const s = await pfDb.within('inbox', 'readonly', x => x.get(key)), pics = []; if (!s || s.rec) continue;
    for (const f of s.files || []) try { const p = await shrink(f), pid = newId(); await local.addPicture(pid, p); pics.push(pid); } catch (e) { console.error(e); lost++; }
    const text = fromShare({ ...s, pics }), nid = newId();
    if (text) { await local.apply({ id: nid, set: { text } }); last = nid; }
    await pfDb.within('inbox', 'readwrite', x => x.delete(key));
  }
  if (last) { show(last); toast(lost ? 'Saved, but a picture couldn’t be opened' : 'Saved as a new note', local.notes.size > 1 ? 'Add to another note' : '', () => addTo(last)); }
  else if (shared) toast('That couldn’t be saved. Try sharing it again.');
  else quiet = !id && !fresh;
  await rescue();
}
/** Losing the phone loses its notes. Mention backups once a week at most, or once a day if automatic ones have stopped. */
let quiet = false;
function nag() {
  if (!quiet || store !== local || folder.state === 'on') return;
  const day = 864e5, list = [...local.notes.values()].filter(n => !n.deleted), said = +memo('nagged');
  if (folder.state !== 'off') { if (Date.now() - said > day) { memo('nagged', Date.now()); toast('Automatic backups have stopped.', folder.state === 'ask' ? 'Carry on' : 'Fix', folder.state === 'ask' ? carryOn : backups); } return; }
  if (list.length < 3 || Date.now() - (Math.max(+memo('backup'), said) || Math.min(...list.map(n => n.created))) < 7 * day) return;
  memo('nagged', Date.now()); toast(+memo('backup') ? 'Your last backup is over a week old.' : 'Your notes have never been backed up.', 'Back up', canPick() ? backups : backUp);
}

const narrowed = () => !!$('find').value || only.size > 0;
const inside = () => !$('app').hidden && (!!open || !!picks || !!voice || spot !== 'notes' || narrowed());
const stepBack = () => { if (picks) { picks = null; drawList(); } else if (open) closeNote(); else if (narrowed()) { $('find').value = ''; only.clear(); keyboardAway(); drawList(); } else if (spot !== 'notes') go('notes'); else if (voice) toast('Still recording. Save or discard it first.'); };
let settled = 0;   // a second quick swipe just after a step back must not leave the app
window.pfBack = { deep: () => !shut && inside() || Date.now() < settled, go: () => { if (!shut && inside()) stepBack(); } };
// Android can hand its back button straight to the page. That doesn't depend on browser history, which stays as the second way.
if (/Android/.test(navigator.userAgent) && 'CloseWatcher' in window) {
  let ear = null;
  const listen = () => {
    if (shut || !inside()) { ear?.destroy(); ear = null; return; }
    if (ear || document.querySelector('dialog[open]')) return;   // an open dialog has its own, which has to come after this one
    ear = new CloseWatcher(); ear.onclose = () => { ear = null; if (inside()) { settled = Date.now() + 1000; stepBack(); } };
  };
  addEventListener('click', () => setTimeout(listen)); setInterval(listen, 300);
}

const code = brief('code');
const desk = matchMedia('(hover:hover) and (pointer:fine)').matches;
if (desk && /[?&](new|shared)=/.test(location.search)) memo('here', '1');   // shared to the app installed on this computer
if (code && isCode(code) && !location.search.includes('shared=')) startComputer(code);
else if (desk && !memo('here')) startComputer();
else startHere();
