// Pocket Notes: what the app does. The screens are React components (app.jsx and the rest), which show what is in ui.js.
// The list and the editor show either this device's notes (LocalStore) or a connected phone's (RemoteStore).
import { flushSync } from 'react-dom';
import { LocalStore, RemoteStore, newId, COLOURS } from './store.js';
import { Computer, Phone, serve, newCode, isCode } from './link.js';
import { createEditor, hush } from './editor.js';
import { outline, searchable, fold, hitsIn, slips, asText, tidyLink, details, retag, addTag, isTag, isBlank, fromShare } from './md.js';
import { shrink, ENDINGS } from './pics.js';
import { readText, isReady } from './ocr.js';
import { record, SOUNDS } from './voice.js';
import { pdf } from './pdf.js';
import { videoTitle, videoPicture } from './cards.js';
import { zip, unzip } from './zip.js';
import { Lock, canLock, goodPin } from './lock.js';
import { Backup, canPick, fromFolder } from './backup.js';
import qrcode from './vendor/qrcode.mjs';
import { ui, set, beat, layer, dismiss, topLayer } from './ui.js';
import { readRoute, linkTo, ownRoute, startRoutes } from './routes.js';

const $ = id => document.getElementById(id);
/** Put what has just changed on the screen now, as the next line needs it there. */
const draw = () => flushSync(() => {});

const keep = { get(s, k) { try { return s.getItem('pocket-notes-' + k); } catch { return null; } }, set(s, k, v) { try { v == null ? s.removeItem('pocket-notes-' + k) : s.setItem('pocket-notes-' + k, v); } catch {} } };
const memo = (k, v) => (v === undefined ? keep.get(localStorage, k) : keep.set(localStorage, k, v));
const brief = (k, v) => (v === undefined ? keep.get(sessionStorage, k) : keep.set(sessionStorage, k, v));

let store, link = null, unserve = null, open = null, spot = 'notes', only = new Set(), picks = null, wake = null;
set({ cards: memo('view') === 'cards' });

const wide = matchMedia('(min-width:760px) and (min-height:481px)'), low = matchMedia('(max-height:480px)');   // room for the list beside a note, and a phone on its side
const sizes = () => { set({ wide: wide.matches, low: low.matches, more: false }); if (stale) drawSoon(); };

/* ---- list ---- */

// Making one of these is slow, so each is made once.
const CLOCK = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }), DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }), OLD = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
export function when(t) {
  const d = new Date(t), now = new Date();
  return (d.toDateString() === now.toDateString() ? CLOCK : d.getFullYear() === now.getFullYear() ? DATE : OLD).format(d);
}

/** What a search looks through: the note, and any words read in its pictures. */
const plain = new WeakMap();   // a note is replaced, never altered, when it changes, so what was worked out for it stays true
const wordsOf = n => { let t = plain.get(n); if (t === undefined) plain.set(n, t = searchable(n.text)); return t; };
const found = n => wordsOf(n) + details(n).pics.map(id => '\n' + fold(store.words.get(id) || '')).join('');
const spotOf = n => (n.deleted ? 'bin' : n.archived ? 'archive' : 'notes');

/* The list. With thousands of notes, only the rows near the screen are made, and only rows that changed are made again. */
const PAGE = 60; let rows = new Map(), room = PAGE, view = '', stale = false;
const listSeen = () => wide.matches || !document.body.classList.contains('reading');
function drawList() {
  if (!store) return;
  set({ spot, only: same(ui.only, [...only]), picks: picks && new Set(picks) });
  // Behind an open note on a phone, nobody can see the list. It is drawn on the way back.
  if (open && !listSeen()) { stale = true; return; }
  stale = false;
  const typed = fold(ui.find).split(/\s+/).filter(Boolean), inBin = spot === 'bin';
  drawChips();

  // A search from the main list looks in the archive as well.
  const here = [...store.notes.values()].filter(n => (spotOf(n) === spot || (typed.length && spot === 'notes' && spotOf(n) === 'archive')) && (inBin || fits(n)));
  const look = ways => (typed.length ? here.filter(n => { const t = found(n); return ways.every(w => w.some(x => t.includes(x))); }) : here);
  let ways = typed.map(w => [w]), hit = look(ways), near = '';
  // Nothing at all? Then allow for a slip of the finger.
  if (!hit.length && typed.length) { const other = nearly(here, typed); if (other) { ways = other; hit = look(ways); if (hit.length) near = ways.filter((w, i) => w[0] !== typed[i]).map(w => '“' + w[0] + '”').join(' and '); } }

  const words = seeking = hit.length ? ways.flat() : typed;
  const shown = hit
    .sort((a, b) => (inBin ? b.deleted - a.deleted : only.has('reminders') ? a.remind - b.remind : !!b.pinned - !!a.pinned || b.updated - a.updated));
  if (picks) for (const id of picks) { const n = store.notes.get(id); if (!n || n.deleted) picks.delete(id); }
  // A different search or place starts from the top, with one screenful or so.
  const now = [spot, ui.cards, ...typed, '|', ...only].join(' ');
  if (now !== view) { view = now; room = PAGE; if ($('list')) $('list').scrollTop = 0; }
  const kept = new Map(), here_ = shown.slice(0, room).map(n => { const r = row(n, words, ways, inBin); kept.set(n.id, r); return r; }); more = shown.length > room; rows = kept;
  const plainly = !typed.length && !only.size, had = document.activeElement?.closest?.('#list') && document.activeElement.dataset.id;
  set({
    rows: same(ui.rows, here_), near: near && `Nothing matches exactly. Showing notes with ${near}.`, picks: picks && new Set(picks), only: same(ui.only, [...only]),
    welcome: !shown.length && spot === 'notes' && plainly && !store.remote && ([...store.notes.values()].some(n => n.archived && !n.deleted) ? 'All clear' : 'What’s on your mind?'),
    empty: shown.length ? '' : words.length || (only.size && !inBin) ? 'No notes match that.' : inBin ? 'The bin is empty. Notes stay here for 30 days.' : store.remote && !store.loaded ? 'Fetching your notes…'
      : spot === 'archive' ? 'Nothing archived. Archive a note when you’re finished with it but want to keep it.' : 'No notes yet. Tap New note to write one.'
  });
  if (had) { draw(); if (document.activeElement?.dataset?.id !== had) $('list').querySelector(`[data-id="${had}"]`)?.focus(); }
}
/** The old list if the new one holds the same things, so that nothing is drawn again for no reason. */
const same = (a, b) => (a?.length === b.length && a.every((x, i) => x === b[i]) ? a : b);
let more = false, seeking = [];   // seeking: the words the list was last searched for
/** Open a new note, ready for one kind of thing. */
export function begin(k) {
  if (ui.find) set({ find: '' }); show(newId());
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

const flat = new WeakMap(), flatOf = n => { let t = flat.get(n); if (t === undefined) flat.set(n, t = asText(n.text).split('\n').map(l => l.trim()).filter(Boolean).slice(1).join(' ')); return t; };
/** The part of a note around the first word found, or '' if it is only in the title. */
function snippet(n, words) {
  const t = flatOf(n), h = hitsIn(t, words)[0]; if (!h) return '';
  const from = h[0] < 30 ? 0 : t.indexOf(' ', h[0] - 26) + 1; return (from ? '…' : '') + t.slice(Math.min(from, h[0]), h[0] + 140);
}

/** Near the end of the rows made so far, make some more. */
export function scrolled(l) { if (more && l.scrollTop + l.clientHeight * 3 > l.scrollHeight) { room += PAGE; drawList(); } }
/** What one note's row shows. The same object comes back until something in it changes. */
function row(n, words, ways, inBin) {
  const o = outline(n), f = details(n), cards = ui.cards, done = f.total && `${f.done} of ${f.total} done`, put = n.archived && spot === 'notes' && 'Archived';
  const inPic = ways.length && !ways.every(w => w.some(x => wordsOf(n).includes(x))) && 'Found in a picture';
  const part = words.length ? snippet(n, words) : '', line = [put, inPic, done, when(n.updated), !cards && (part || o.rest)].filter(Boolean).join('  ·  '), bell = n.remind && !inBin ? soon(n) : '', pic = f.pics[0] || (f.video && 'yt-' + f.video) || '';
  const now = { n, line, bell, due: !!bell && isDue(n), pressed: picks ? picks.has(n.id) : null, current: !picks && n.id === open, cards, pinned: !!n.pinned && !inBin, picture: pic ? pictureUrl(pic, 'thumb') : null, pictureId: pic, key: words.join(' ') };
  const old = rows.get(n.id); if (old && Object.keys(now).every(k => old[k] === now[k])) return old;
  // A card shows what is left to do, and its tags on a line of their own.
  const lines = o.lines.filter(l => !l.startsWith('☑') && !/^(#\S+\s*)+$/.test(l));
  return { ...now, title: o.title, words, part, body: cards && !part ? lines.join('\n') : '', tags: cards ? [...f.tags.values()].slice(0, 4) : [] };
}

/* The chips that narrow the list: 'todo', 'reminders', 'pictures', 'links', 'colour:red' or '#tag'. Several can be on at once. */
export const isDue = n => n.remind <= Date.now();
const has = (n, what) => (what[0] === '#' ? details(n).tags.has(what.slice(1)) : what === 'todo' ? details(n).total > details(n).done : what === 'reminders' ? !!n.remind
  : what === 'pictures' ? details(n).pics.length > 0 : what === 'sounds' ? details(n).sounds.length > 0 : what === 'links' ? details(n).links > 0 : 'colour:' + n.colour === what);
function fits(n) {
  const on = [...only], hues = on.filter(k => k.startsWith('colour:'));   // a note has one colour, so any of the chosen ones will do
  return (!hues.length || hues.some(k => has(n, k))) && on.every(k => hues.includes(k) || has(n, k));
}
export function soon(n) {
  const d = new Date(n.remind), days = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5);
  const t = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const day = days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : days === -1 ? 'Yesterday' : d.toLocaleDateString('en-GB', { ...(days > 0 && days < 7 && { weekday: 'short' }), ...((days < 0 || days > 6) && { day: 'numeric', month: 'short' }) });
  return `${day} ${t}` + (n.repeat ? { day: ', daily', week: ', weekly', month: ', monthly' }[n.repeat] : '');
}
export function allTags() {
  const count = new Map();
  for (const n of store.notes.values()) if (!n.deleted) for (const [k, v] of details(n).tags) { const c = count.get(k) || { word: v, n: 0 }; c.n++; count.set(k, c); }
  return byUse(count);
}
const byUse = count => [...count].sort((a, b) => b[1].n - a[1].n || (a[0] < b[0] ? -1 : 1));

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

  const now = chips.map(([k, label, n]) => ({ k, label, n, on: only.has(k) })), was = ui.chips;
  if (spot === 'bin') set({ chips: same(was, []) }); else set({ chips: same(was, now.map((c, i) => (was[i] && Object.keys(c).every(x => was[i][x] === c[x]) ? was[i] : c))) });
}
export function flip(k) { if (!only.delete(k)) only.add(k); drawList(); }
export function search(t) { set({ find: t }); drawList(); }
export function look() { const cards = !ui.cards; memo('view', cards ? 'cards' : null); set({ cards }); drawList(); }

// On a phone, a tap on a button while the keyboard is open can be lost as the keyboard closes. So a finger on a button never
// takes the focus from the words. Buttons that lead away from the note put the keyboard away themselves, once the tap has counted.
let finger = false;
document.addEventListener('pointerdown', e => { finger = e.pointerType === 'touch'; }, true);
document.addEventListener('mousedown', e => { if (finger && e.target.closest?.('button, [role=button]') && document.activeElement?.matches('input, textarea, [contenteditable=true]')) e.preventDefault(); }, true);
const keyboardAway = () => document.activeElement?.blur?.();

/** Press and hold with a finger, or right-click. The tap that ends the hold doesn't count as a tap. */
export function hold(el, sel, act) {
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
export function pictureUrl(id, size) {
  const k = id + ' ' + size, from = store;
  if (!urls.has(k)) urls.set(k, from.picture(id, size).then(b => (b ? URL.createObjectURL(b) : null), () => null).then(u => { known.set(k, u); return u; }));
  return urls.get(k);
}
const forget = id => { for (const s of ['thumb', 'full']) { urls.delete(id + ' ' + s); known.delete(id + ' ' + s); } };

const known = new Map();   // the addresses found so far, so a picture can be there from the first drawing
export const pictureNow = (id, size) => known.get(id + ' ' + size);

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
  let make; try { make = (await import('./scan.js')).scanner; } catch (e) { console.error(e); return toast('The scanner couldn’t start.'); }
  const pages = await new Promise(done => layer('scanner', { files, make, done }));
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

/** Where the picture or card is now, as the note may have changed around it. */
export function whereIs(node, pos) { let at = -1; editor.view.state.doc.forEach((n, off) => { if (n.type === node.type && (n.attrs.id ?? n.attrs.href) === (node.attrs.id ?? node.attrs.href) && (at < 0 || Math.abs(off - pos) < Math.abs(at - pos))) at = off; }); return at; }

const openPicture = (node, pos) => layer('viewer', { node, pos, gone: !!store.notes.get(open)?.deleted });
async function pictureFile(node) {

  const { id, caption } = node.attrs, b = await store.picture(id, 'full'); if (!b) { toast('That’s missing from this device.'); return null; }
  return new File([b], (caption.replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 60) || (SOUNDS[b.type] ? 'voice note' : 'picture')) + '.' + (ENDINGS[b.type] || 'jpg'), { type: b.type });
}

export const picture = {
  async share(node) { const f = await pictureFile(node); if (f) try { if (navigator.canShare({ files: [f] })) await navigator.share({ files: [f] }); else download(f); } catch {} },
  async save(node) { const f = await pictureFile(node); if (f) { download(f); toast('Saved to your downloads'); } },
  drop(node, pos, said) { const at = whereIs(node, pos); if (at >= 0) { editor.swap(at, null); toast(said, 'Undo', () => editor.tools.undo[0]()); } },
  /** Change the caption. Gives back the picture as it is now, or null if it has gone. */
  name(node, pos, caption) { const at = whereIs(node, pos); if (at < 0) return null; editor.swap(at, { caption }); return editor.view.state.doc.nodeAt(at); }
};

/* ---- the words in pictures ---- */

/** Read a picture's words, telling say() how it is going. */
export async function readPicture(id, say) {
  const from = store; if (from.words.get(id)) return from.words.get(id);
  say(await isReady() ? 'Reading…' : 'Fetching the text reader, about 4 MB. This happens once, then it works offline.');
  try { const b = await from.picture(id, 'full'), t = b ? await readText(b) : ''; from.setWords(id, t); return t; }
  catch (e) { console.error(e); say(await isReady() ? 'That picture couldn’t be read.' : 'The text reader needs the internet the first time.'); return null; }
}
export function addWords(node, pos, t) { const at = whereIs(node, pos); if (at >= 0 && t.trim()) { editor.addWords(at, t); toast('Text added under the picture', 'Undo', () => editor.tools.undo[0]()); } }
export const copy = (t, said) => navigator.clipboard.writeText(t).then(() => toast(said), () => toast('Copying isn’t allowed in this browser.'));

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

function drawVoice() { const r = voice?.rec; set({ recording: r ? { secs: r.secs(), paused: r.paused, level: r.level() } : null }); }

async function endVoice() { const v = voice; voice = null; clearInterval(v.tick); drawVoice(); stayAwake(); return { ...v, ...await v.rec.stop() }; }
const dropParts = id => pfDb.within('inbox', 'readwrite', s => { s.openCursor().onsuccess = e => { const c = e.target.result; if (!c) return; if (c.value.rec === id) c.delete(); c.continue(); }; });
const soundId = secs => `au${Math.max(1, Math.round(secs))}-${newId()}`;
export async function saveVoice() {
  if (!voice?.rec) return; const v = await endVoice();
  if (v.blob.size < 200) { toast('Nothing was recorded.'); return dropParts(v.id); }
  const id = soundId(v.secs);
  try { await v.into.addPicture(id, { blob: v.blob, thumb: null }); } catch (e) { console.error(e); return toast('There’s no room for that recording.'); }
  if (v.into === store) putIn(v.to, [id]); if (!v.into.remote) await dropParts(v.id).catch(console.error);
  if (open !== v.to) toast('Voice note saved', 'Open it', () => show(v.to));
}

export function pauseVoice() { const r = voice?.rec; if (r) { if (r.paused) r.resume(); else r.pause(); drawVoice(); } }
export const dropVoice = () => ask('Throw this recording away?', 'Discard', async () => { if (!voice?.rec) return; const v = await endVoice(); if (!v.into.remote) dropParts(v.id); });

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
  sheet([['Save to this device', '', () => picture.save(node)], ...(navigator.canShare ? [['Share', '', () => picture.share(node)]] : []),
    ...(gone ? [] : [['Name', node.attrs.caption, () => layer('captioner', { title: 'Name', now: node.attrs.caption, done: t => picture.name(node, pos, t) })], ['Delete', '', () => picture.drop(node, pos, 'Recording deleted')]])], node.attrs.caption || 'Voice note');
}
addEventListener('beforeunload', e => { if (voice) e.preventDefault(); });

function openCard(node, pos) {
  const { href, title } = node.attrs, gone = !!store.notes.get(open)?.deleted, at = () => whereIs(node, pos), go = fn => () => { const p = at(); if (p >= 0) fn(p); };
  sheet([['Open link', href, () => visit(href)],
    ['Copy address', '', () => copy(href, 'Address copied')],
    ...(gone ? [] : [['Change title or address', '', () => editLink({ node, pos, href, title })],
      ['Show as a plain link', 'Keeps it in the text, without the card', go(p => editor.unCard(p))], ['Remove', '', go(p => { editor.swap(p, null); toast('Link removed', 'Undo', () => editor.tools.undo[0]()); })]])], title || 'Link');
}

let drawing = 0;
const drawSoon = () => { if (!drawing) drawing = requestAnimationFrame(() => { drawing = 0; drawList(); }); };

/* ---- one note ---- */

let shown = null;   // the note the editor was last given
export const text = document.createElement('div'); text.id = 'text';   // the editor lives in here, and NotePage puts it on the page
export const editor = createEditor(text, {
  placeholder: 'Title',
  change: t => { if (open) store.edit(open, { text: t }); },
  moved: () => drawTools(),
  files: addFiles,
  ui: { picture: id => pictureUrl(id, store?.remote ? 'thumb' : 'full'), video, openPicture, openCard, openSound, sound: id => pictureUrl(id, 'full'), visit, named: href => { const r = ownRoute(href), n = r?.note && store?.notes.get(r.note); return n ? outline(n).title : ''; } }
});
export const ACTS = { link: () => editLink(), picture: askPicture, mic: startVoice };   // buttons that don't change the words by themselves
export const useTool = k => (ACTS[k] || editor.tools[k][0])();
const TESTS = Object.entries(editor.tools).filter(([, t]) => t[1] || t[2]);
function drawTools() {
  if (!open) return;
  const gone = !!store?.notes.get(open)?.deleted, link = editor.link(), tools = { link: { on: !!link } };
  for (const [k, [, on, can]] of TESTS) tools[k] = { on: on ? !!on() : undefined, off: can ? !can() : false };
  const tag = !gone && editor.typing();
  const ideas = tag ? allTags().filter(([k]) => k.startsWith(tag.word.toLowerCase()) && k !== tag.word.toLowerCase()).slice(0, 12).map(([, c]) => c.word) : [];
  set({ tools: alike(ui.tools, tools), ideas: same(ui.ideas, ideas), link: alike(ui.link, link && !gone ? { href: link.href, alone: editor.alone() } : null) });
}
const alike = (a, b) => (JSON.stringify(a) === JSON.stringify(b) ? a : b);
/** Open an address: a link to somewhere in this app goes there, and anything else gets its own tab. */
export function visit(href) { const r = ownRoute(href); if (r) go(r); else window.open(href, '_blank', 'noopener'); }
document.addEventListener('click', e => { const a = e.target.closest?.('a[href]'), r = a && !(a.closest('.ProseMirror') && !a.closest('.lcard')) && ownRoute(a.href); if (r && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); go(r); } });
/** Put a link in the note, or change the one at the cursor. card: a link card to change instead. */
export function editLink(card) {
  const now = card ? null : editor.link();
  layer('linker', { href: card?.href || now?.href || '', label: card?.title || '', named: !!card || (!now && !editor.picked()), old: !!now, drop: () => editor.setLink(null), save(typed, label) {
    const href = tidyLink(typed); if (!href) return 'Type a web address, email or phone link.';
    if (!card) { editor.setLink(href, label); return ''; }
    if (!/^https?:/i.test(href)) return 'A card needs a web address.';
    const at = whereIs(card.node, card.pos); if (at >= 0) editor.swap(at, { href, title: label === href ? '' : label }); return '';
  } });
}

// A very long note is saved a moment after typing stops, so save it now if the app is about to go away.
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') editor.flush(); });
addEventListener('pagehide', () => editor.flush());
// iPhones slide the page up behind the keyboard instead of making it shorter. Keep the toolbar in view.
globalThis.visualViewport?.addEventListener('resize', () => {
  const short = innerHeight - visualViewport.height > 80 && visualViewport.scale === 1;
  document.body.style.height = short ? visualViewport.height + 'px' : ''; if (short) scrollTo(0, 0);
});

function drawNote() {
  const n = open && store?.notes.get(open), gone = !!n?.deleted;
  document.body.classList.toggle('reading', !!open); if (stale && listSeen()) drawSoon();
  const due = !!n?.remind && isDue(n);
  set({ open, note: alike(ui.note, open ? { id: open, blank: !n || isBlank(n.text), gone, pinned: !!n?.pinned, colour: n?.colour || '', remind: n?.remind && !gone ? (due ? 'Reminder was due ' : 'Reminder ') + soon(n) : '', due } : null) });
  if (!open) return;
  editor.sink(!!n?.sink); editor.set(n?.text ?? '', shown !== open); shown = open;
  editor.lock(gone); if (gone) set({ more: false }); drawTools(); drawSaved();
}
let slowly = 0;
function drawSaved() {
  const n = open && store?.notes.get(open), here = store && !store.remote;
  // Saving takes a few thousandths of a second, so only mention it when it drags on.
  if (here && store.unsaved && !store.failing) { if (!slowly) slowly = setTimeout(() => { slowly = 0; if (store?.unsaved) say('Saving…'); }, 300); if (ui.saved.text && !ui.saved.bad) return; } else { clearTimeout(slowly); slowly = 0; }
  function say(text, bad = false) { set({ saved: alike(ui.saved, { text, bad }) }); }

  if (here && store.failing) say(n ? 'Not saved yet' : '', true);
  else say(!n ? '' : n.deleted ? 'In the bin' : n.archived ? 'In the archive' : here ? (store.unsaved ? 'Saving…' : 'Saved') : store.unsaved ? (link?.up ? 'Saving…' : 'Waiting for your phone') : 'Saved on your phone');
}

/** The bar that stays while this device won't save. */
function drawAlarm() {
  if (!store || store.remote || !store.failing || !(store.unsaved > 0)) return set({ alarm: '' });
  set({ alarm: (why?.name === 'QuotaExceededError' ? 'This device is full, so Pocket Notes can’t save. Free some space.' : 'This device isn’t letting Pocket Notes save just now.')
    + (store.spared ? ' A spare copy of your words is kept, and it will keep trying.' : ' It will keep trying. Don’t close the app, and copy your words somewhere safe.') });
}
let why = null;
export const saveAgain = () => store?.retry?.(), copyOwed = () => copy(store.owed().map(n => n.text).join('\n\n-----\n\n'), 'Copied. Paste it somewhere safe.');
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && store?.failing) store.retry(); });
export function show(id) {
  if (id === open) return;
  editor.flush(); tidy(); open = id;
  drawNote(); set({ more: false }); draw(); text.scrollTop = 0; mark(ui.find.trim() ? seeking : []); drawList(); keepPlace();
}
/* Words that were searched for are marked in the note, with buttons to step through them. */
let sought = [];
export function mark(words = sought, at = 0) {
  let m = { count: 0, at: 0 }; if (words.length) { set({ finder: ui.finder || m }); draw(); }   // the bar first, as it takes some of the room
  if (words.length || sought.length) m = editor.find(words, at); sought = words;
  set({ finder: words.length && m.count ? { count: m.count, at: m.at } : null });
}

// A note left with nothing in it isn't worth keeping.
function tidy() {
  const n = open && store.notes.get(open);
  if (n && !n.deleted && isBlank(n.text)) { const id = open; open = null; store.purge(id); }
}

export function closeNote() { hush(); keyboardAway(); editor.flush(); tidy(); open = null; drawNote(); drawList(); keepPlace(); }

/* A phone may drop the app from memory at any time. Coming back within the hour carries on in the same note, at the same place. */
function keepPlace() { if (store === local) memo('place', open && local?.notes.has(open) ? JSON.stringify({ id: open, at: Math.round(text.scrollTop), when: Date.now() }) : null); }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') keepPlace(); });
addEventListener('pagehide', keepPlace);
const lastPlace = () => { try { return JSON.parse(memo('place')); } catch { return null; } };
function backToPlace(was) {
  const n = was && local.notes.get(was.id); if (!n || n.deleted || !(Date.now() - was.when < 36e5)) return;
  show(was.id); const box = text; let mine = true;
  for (const k of ['pointerdown', 'wheel', 'keydown']) box.addEventListener(k, () => { mine = false; }, { once: true });
  for (const ms of [0, 150, 600]) setTimeout(() => { if (mine && open === was.id) box.scrollTop = was.at; }, ms);   // pictures push the words down as they load
}

export function tapped(id) { if (picks) pick(id); else show(id); }
export function held(id) { if (spot !== 'bin') { picks ||= new Set(); pick(id); } }
function place(to) { closeNote(); spot = to; picks = null; only.clear(); set({ find: '' }); drawList(); }
export const pin = () => { const n = store.notes.get(open); if (n) store.edit(open, { pinned: !n.pinned }); };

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

export function noteMenu() {

  keyboardAway(); editor.flush(); const n = store.notes.get(open), f = n && details(n); if (!n) return;
  sheet([
    ['Colour', n.colour ? n.colour[0].toUpperCase() + n.colour.slice(1) : 'None', () => chooseColour(n.colour, c => store.edit(n.id, { colour: c }))],
    ...(f.total ? [
      ['Move ticked items to the bottom', n.sink ? 'On. Tap to turn off' : 'Off. Tap to turn on for this note', () => { store.edit(n.id, { sink: !n.sink }); editor.sink(!n.sink); if (!n.sink) editor.sinkNow(); }],
      ...(f.done ? [['Untick all', 'To use the list again', () => { editor.untickAll(); toast('All unticked', 'Undo', () => editor.tools.undo[0]()); }], ['Delete ticked items', '', () => { editor.dropTicked(); toast('Ticked items deleted', 'Undo', () => editor.tools.undo[0]()); }]] : [])] : []),
    ...(f.pics.length ? [['Share pictures as a PDF', f.pics.length === 1 ? 'One page' : f.pics.length + ' pages', () => sharePdf(n.id)]] : []),
    ...(navigator.share ? [['Share', f.pics.length ? 'The words and pictures, to another app' : 'The words, to another app', () => shareNote(n)]] : []),
    ['Copy the words', 'To paste somewhere else', () => copy(asText(n.text), 'Copied')],
    ['Copy link to this note', 'Opens it straight away, on this device', () => copy(linkTo({ note: n.id }), 'Link copied')],
    ['Duplicate', 'Makes a second note just like this one', () => { const id = newId(); store.edit(id, { text: n.text.replace(/^[^\n]*/, t => (/^(#{1,6} )?[^-*+>\d`!|[]/.test(t) ? t + ' (copy)' : t)), colour: n.colour, sink: n.sink }); show(id); toast('This is the copy'); }],
    ['Add to another note', 'Moves all of this to the end of a note you choose', () => addTo(n.id)],
    n.archived ? ['Take out of the archive', '', () => putAway('archive')] : ['Archive', 'Keeps it, out of the way. Search still finds it', () => putAway('archive')],
    ['Move to the bin', 'Deleted after 30 days', () => putAway('bin')]
  ], outline(n).title);
}

async function shareNote(n) {
  const text = asText(n.text), title = outline(n).title, files = [];
  for (const id of details(n).pics.slice(0, 10)) { const b = await store.picture(id, 'full').catch(() => null); if (b) files.push(new File([b], `picture-${files.length + 1}.${ENDINGS[b.type] || 'jpg'}`, { type: b.type })); }
  const all = { title, text, files }; try { await navigator.share(files.length && navigator.canShare?.(all) ? all : { title, text }); }
  catch (e) { if (e.name !== 'AbortError') { pfFault.note(e); toast('Sharing didn’t work. You can copy the words instead.'); } }
}

const chooseColour = (now, act) => layer('colours', { now: now || '', act });
/** Notes that another one could be added to. */
export function targets(id, typed) {
  const words = fold(typed).split(/\s+/).filter(Boolean);
  return [...store.notes.values()].filter(n => n.id !== id && !n.deleted && words.every(w => wordsOf(n).includes(w))).sort((a, b) => b.pinned - a.pinned || b.updated - a.updated).slice(0, 40).map(n => ({ id: n.id, title: outline(n).title, rest: outline(n).rest || when(n.updated) }));
}
/** Move one note's words to the end of another. The note they came from goes in the bin. */
function addTo(id) {

  const move = to => {
    editor.flush(); const from = store.notes.get(id), n = store.notes.get(to); if (!from || !n) return;
    const was = n.text, text = was.trimEnd() + '\n\n' + from.text.trim();
    store.edit(to, { text }); store.edit(id, { deleted: Date.now() }); open = null; show(to);
    toast('Added to ' + outline(n).title.slice(0, 40), 'Undo', () => { editor.flush(); store.edit(id, { deleted: null }); if (store.notes.get(to)?.text === text) store.edit(to, { text: was }); show(id); });
  };

  layer('chooser', { from: id, move });
}

/* ---- selecting several notes ---- */

function pick(id) { if (!picks.delete(id)) picks.add(id); if (!picks.size) picks = null; drawList(); }

export function unpick() { picks = null; drawList(); }
export function withPicks(what) {
  const ids = picks && [...picks]; if (!ids?.length) return;

  const end = () => { picks = null; drawList(); }; editor.flush();
  if (what === 'colour') chooseColour(null, c => { change(ids, { colour: c }, many(ids.length, 'Colour changed', 'coloured')); end(); });
  else if (what === 'tag') askTag('Add a tag', 'Add', '', word => {
    const k = word.toLowerCase(), put = ids.map(id => store.notes.get(id)).filter(n => n && !details(n).tags.has(k)).map(n => [n.id, n.text, addTag(n.text, word)]); rewrite(put, `Tagged #${word}`); end();
  });
  else { if (ids.includes(open)) closeNote(); change(ids, what === 'bin' ? { deleted: Date.now() } : { archived: spot === 'archive' ? null : Date.now() }, what === 'bin' ? many(ids.length, 'Moved to the bin', 'moved to the bin') : spot === 'archive' ? 'Back in your notes' : many(ids.length, 'Archived', 'archived')); end(); }
}

/* ---- looking after tags ---- */

/** Change the words of several notes: [[id, old, new]]. Undo leaves alone any that were edited since. */
function rewrite(put, said) {
  for (const [id, , now] of put) store.edit(id, { text: now, quiet: true });
  toast(said, 'Undo', () => { for (const [id, was, now] of put) if (store.notes.get(id)?.text === now) store.edit(id, { text: was, quiet: true }); });
}

const askTag = (title, yes, now, act, drop) => layer('tagger', { title, yes, now, act, drop, all: allTags().filter(([k]) => k !== now.toLowerCase()), check: w => (isTag(w) ? '' : 'Start with a letter, then letters, numbers, - or _, with no spaces.') });

export function editTag(k) {
  const c = allTags().find(t => t[0] === k)?.[1]; if (!c) return; editor.flush();
  const put = to => [...store.notes.values()].filter(n => details(n).tags.has(k)).map(n => [n.id, n.text, retag(n.text, k, to)]).filter(p => p[1] !== p[2] && p[2].trim());
  const swap = to => { if (only.delete('#' + k) && to) only.add('#' + to.toLowerCase()); };
  askTag('#' + c.word, 'Rename', c.word, w => { if (w === c.word) return; const p = put(w); swap(w); rewrite(p, `#${c.word} is now #${w}`); }, () => { const p = put(''); swap(''); rewrite(p, `#${c.word} removed from ${p.length} ${p.length === 1 ? 'note' : 'notes'}`); });
}

const listTags = () => layer('menu', { title: 'Tags', route: 'tags', build: () => allTags().map(([k, c]) => ['#' + c.word, `${c.n} ${c.n === 1 ? 'note' : 'notes'}`, () => editTag(k)]) });
const tags = () => { if (allTags().length) listTags(); else toast('No tags yet. Type # and a word in any note.'); };
export const undelete = () => { store.edit(open, { deleted: null }); open = null; drawNote(); drawList(); toast('Put back'); };
export const purge = () => ask('Delete this note for good? This can’t be undone.', 'Delete', () => { const id = open; open = null; store.purge(id); drawNote(); drawList(); });

function use(s) {
  store = s; open = shown = null; spot = 'notes'; only.clear(); picks = null; known.clear(); for (const u of urls.values()) u.then(x => x && URL.revokeObjectURL(x)); urls = new Map(); rows = new Map(); view = ''; set({ find: '', ready: true });
  s.on('change', id => { if (s !== store) return; drawSoon(); if (s.remote && s.loaded) arrived(); if (open && (id === null || id === open)) { if (s.remote && s.loaded && !s.notes.has(open) && editor.view.state.doc.content.size > 2) open = null; drawNote(); } });
  s.on('words', () => { if (s === store && ui.find) drawSoon(); });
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

export function remindMe() {
  keyboardAway(); editor.flush(); const n = store.notes.get(open); if (!n) return;
  layer('reminder', { noteId: open, old: !!n.remind, at: forInput(n.remind && !isDue(n) ? n.remind : at(1, 9)), repeat: n.repeat || '', calendar: !store.remote && memo('calendar') !== 'no', help: ringHelp(),
    quick: [['In 1 hour', Date.now() + 36e5], ['This evening', at(0, 18)], ['Tomorrow morning', at(1, 9)], ['Next week', at(7, 9)]].filter(q => q[1] > Date.now()).map(([label, t]) => [label, forInput(t)]) });
}

function ringHelp() {
  if (store.remote) return 'Rings on your phone while Pocket Notes is open there. Ticking the box adds it to this computer’s calendar.';
  if (!canAlert()) return 'This browser can’t show notifications here, so use your calendar. On an iPhone, adding the app to your Home Screen can fix that.';
  if (Notification.permission === 'denied') return 'Notifications are blocked for this site, so use your calendar, or allow them in your browser’s settings.';
  return store.notes.get(open)?.remind ? 'If you change or remove it here, change it in your calendar as well.' : '';
}

export const unring = id => store.edit(id, { remind: null });
/** Set a reminder. Gives back what is wrong with it, or nothing. */
export async function ring(id, when, repeat, wanted, close) {
  const t = +new Date(when); if (!(t > Date.now())) return 'Pick a time that hasn’t passed yet.';
  // Ask while this still counts as the person's own tap.
  if (!store.remote && canAlert() && Notification.permission === 'default') await Notification.requestPermission();
  if (!store.remote) memo('calendar', wanted ? null : 'no');
  close(); store.edit(id, { remind: t, repeat });

  if (wanted) {
    const how = await hand(calendarFile(store.notes.get(id), t, repeat));
    toast(how === 'saved' ? 'Reminder set. Open the downloaded file to add it to your calendar.' : how ? 'Reminder set' : 'Reminder set, but not added to your calendar');
  } else if (!store.remote && (!canAlert() || Notification.permission !== 'granted')) toast('Saved, but notifications are off, so it won’t ring.');
  else toast('Reminder set for ' + soon({ remind: t, repeat }));
}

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
    if (nudged || !(local.notes.get(id)?.remind > Date.now()) || ui.layers.some(l => l.up && l.kind === 'reminder') || !canAlert() || Notification.permission !== 'default') return;
    nudged = true; toast('That reminder can’t ring until you allow notifications.', 'Allow', () => Notification.requestPermission());
  });
  ringNow();
  setInterval(() => { ringNow(); drawSoon(); }, 10e3);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') ringNow(); });
}
navigator.serviceWorker?.addEventListener('message', e => { if (e.data?.open && store?.notes.has(e.data.open)) show(e.data.open); });

/* ---- small things ---- */

let toasting = 0;
/** A message at the bottom, with one button if label is given. It stays if act is not a function. */
export function toast(text, label, act, stay) {
  clearTimeout(toasting); set({ toast: text ? { text, label, act: () => { set({ toast: null }); act(); } } : null });
  if (!stay) toasting = setTimeout(() => set({ toast: null }), label ? 9000 : 4000);
}
const ask = (text, yes, act) => layer('ask', { text, yes, act });
/** A menu: [[label, explanation, what to do, more]]. more: a count, here (this is where you are), line (ends a group), last (sits at the bottom). A label that ends in ": on" or ": off" is a switch. */
const sheet = (items, title) => layer('menu', { title, build: () => items });

/* ---- lock ---- */

const lock = new Lock(memo), AWAY = 60e3; let shut = false, left = 0, opened = Promise.resolve(), letIn = null, lockable = false, byPin = false;   // byPin: the PIN was used, so the finger may not work at all
canLock().then(yes => { lockable = yes; beat(); });
/** Cover everything until the person proves who they are. */
function shutIt() {
  if (shut) return; shut = true; opened = new Promise(res => { letIn = res; });
  document.activeElement?.blur?.(); document.body.classList.add('locked'); document.body.classList.remove('covered');
  set({ lock: { shut: true, pin: false, note: '' } });
}

const lockSays = note => set({ lock: { ...ui.lock, note } });
function openIt(pin = false) {
  if (!shut) return; shut = false; byPin = pin; left = 0; set({ lock: { shut: false, pin: false, note: '' } });
  document.body.classList.remove('locked', 'covered'); letIn();
}
export async function askFinger() {
  lockSays(''); if (await lock.ask()) return openIt();
  if (shut) lockSays('That didn’t work. Try again, or use your spare PIN.');
}

/** Ask straight away, once the page has the person's attention, as the browser refuses before that. */
function askSoon() {
  const go = () => { if (shut && document.visibilityState === 'visible' && !ui.lock.pin) askFinger(); };
  if (document.hasFocus()) go(); else addEventListener('focus', go, { once: true });
}

export const byHand = () => set({ lock: { shut: true, pin: true, note: '' } });
export async function tryPin(text) {
  const soon = () => { const s = Math.ceil(lock.wait / 1000); return s > 90 ? `Too many tries. Wait ${Math.ceil(s / 60)} minutes.` : `Too many tries. Wait ${s} seconds.`; };
  if (lock.wait) return lockSays(soon());
  lockSays('Checking…'); if (await lock.pin(text)) openIt(true); else lockSays(lock.wait ? soon() : 'That isn’t the PIN.');
}

document.addEventListener('visibilitychange', () => {
  if (!lock.on) return;
  if (document.visibilityState === 'hidden') { if (!shut) { left = Date.now(); document.body.classList.add('covered'); } return; }
  // A clock that has gone backwards counts as a long time away.
  if (!shut && left && !(Date.now() - left < AWAY && Date.now() >= left)) shutIt();
  document.body.classList.remove('covered'); left = 0; if (shut) askSoon();
});

if (lock.on) { shutIt(); askSoon(); }

function setLock() {
  if (!lock.on) return layer('locker');
  ask('Turn off the fingerprint lock? Anyone using this device could then open your notes.', 'Turn off', async () => { if (byPin || await lock.ask()) { lock.clear(); beat(); toast('The lock is off'); } else toast('The lock is still on.'); });
}
/** Turn the lock on. Gives back what went wrong, or nothing. */
export async function lockWith(pin) {
  if (!goodPin(pin)) return 'The PIN needs 6 to 12 digits.';
  try { await lock.set(pin); beat(); toast('The lock is on'); return ''; }
  catch (err) { if (err.name !== 'NotAllowedError') { pfFault.note(err); console.error(err); } return 'The lock wasn’t turned on. Your device didn’t confirm it was you.'; }
}

/* ---- menu and backups ---- */

export function mainMenu() {

  // Before the notes have opened there is little to offer, but a button should never do nothing.
  if (!store) return layer('menu', { side: true, title: 'Your notes haven’t opened yet', build: () => [['Reload Pocket Notes', 'Tries again to open your notes', () => location.reload()], ['Copy details of the problem', 'To help get it fixed. It never includes your notes', copyDetails]] });
  layer('menu', { side: true, title: 'Pocket Notes', build() {
  const count = { notes: 0, archive: 0, bin: 0 }; for (const n of store.notes.values()) count[spotOf(n)]++;
  const to = (k, label) => [label, '', () => place(k), { count: count[k], here: spot === k }];
  const warn = !store.remote && (folder.state === 'ask' || folder.state === 'failed' || (folder.state === 'off' && !+memo('backup') && store.notes.size));
  return [
    to('notes', 'Notes'), to('archive', 'Archive'), to('bin', 'Bin'), ['Tags', '', tags, { line: true }],
    ['Select notes', '', () => { if (spot === 'bin') place('notes'); picks = new Set(); if (open && !wide.matches) closeNote(); drawList(); }],
    ...(store.remote ? [] : [link ? ['Disconnect laptop', '', hangUp] : ['Connect a laptop', '', scan]]),
    ['Copy link to this list', '', () => copy(linkTo(), 'Link copied')],
    ['Settings', warn ? safety() : '', settings], ...(store.remote ? [['Disconnect', 'Forget the notes shown here', leave]] : []),
    ['Exit app', '', exit, { last: true }]
  ];
  } });
}

/** Leave: back to the PocketForge apps, or close the window if this was opened as an app of its own. */
function exit() {
  if (voice) return toast('Still recording. Save or discard it first.');
  editor.flush(); const hub = new URL('../../', location.href).href;
  if (matchMedia('(display-mode:standalone)').matches && !document.referrer.startsWith(hub)) { window.close(); setTimeout(() => window.pfHub(), 400); } else window.pfHub();
}

const settings = () => layer('menu', { title: 'Settings', route: 'settings', build() {

  const items = [], mute = memo('read') === 'no', off = memo('previews') === 'no', mine = !store.remote;
  items.push(mine ? ['Backups', safety(), backups] : ['Back up notes', 'Save every note and picture in one file', backUp]);
  if (mine && (lockable || lock.on)) items.push(['Fingerprint lock: ' + (lock.on ? 'on' : 'off'), lock.on ? 'Asks when the app opens and after a minute away' : 'Keep other people out of your notes', setLock]);
  if (mine) items.push(['Read text in pictures: ' + (mute ? 'off' : 'on'), mute ? 'Tap so search can find pictures by their words' : 'Done on this device, so search finds them. Tap to stop', () => { memo('read', mute ? null : 'no'); readQuietly(); beat(); }]);
  items.push(['YouTube previews: ' + (off ? 'off' : 'on'), off ? 'Tap to fetch titles and pictures from YouTube' : 'Tap to stop contacting YouTube', () => { memo('previews', off ? null : 'no'); beat(); }]);
  if (mine && !link) items.push(['Open another device’s notes', 'Shows a code for that device to scan', () => { memo('here', null); startComputer(); }]);
  items.push(['Copy details for a problem report', 'About the app and this device. It never includes your notes', copyDetails]);
  return items;
} });

const copyDetails = async () => copy(await pfFault.details(), 'Details copied');

/* Backups. One file on request, or a folder that is kept up to date by itself (backup.js). */
const folder = new Backup({ memo, tell: () => { beat(); }, gather() {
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

let held_ = false;   // whether the browser has promised to keep the notes
async function backups() { held_ = await navigator.storage?.persisted?.().catch(() => false); layer('menu', { title: 'Backups', route: 'backups', build() {

  const items = [], at = folder.state;
  if (at === 'on') items.push(['Back up now', folder.last ? `Last done ${ago(folder.last)}, to “${folder.name}”` : `Saves to “${folder.name}”`, () => folderNow()]);
  if (at === 'ask') items.push(['Carry on backing up', `This browser needs your OK to use “${folder.name}” again`, carryOn]);
  if (at === 'failed') items.push(['Try again', `The last backup to “${folder.name}” didn’t work. Check the folder is still there and the device has free space`, carryOn]);
  if (canPick()) items.push(at === 'off' ? ['Back up by itself', 'Pick a folder once, and your notes are copied there as they change', pickFolder] : ['Change folder', 'The backups in the old folder stay there', pickFolder]);
  if (at !== 'off') items.push(['Stop automatic backups', 'The backups already made stay in the folder', () => folder.stop().then(() => toast('Automatic backups are off'))]);
  items.push(['Save a backup file', 'Every note and picture in one file, to keep somewhere other than this device', backUp]);
  if (canPick()) items.push(['Restore from a folder', 'Brings back automatic backups. It never deletes any notes', fromAFolder]);
  items.push(['Restore from a file', 'Adds the notes from a backup file, and never deletes any', () => $('file').click()]);
  if (navigator.storage?.persist) items.push(held_ ? ['Storage is protected', 'This browser has promised not to clear your notes to make room', () => {}] : ['Protect storage', 'This browser may clear your notes if the device runs very low on space. Tap to ask it not to', async () => toast(await navigator.storage.persist() ? 'Your notes’ storage is protected' : 'The browser said no for now. Installing the app and using it often can help.')]);
  return items;
} }); }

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
  if (!link || (store?.remote !== true && link instanceof Computer)) return set({ bar: null });

  const far = link instanceof Computer, on = link.up;
  let text;
  if (far) text = on ? 'Showing the notes on your phone' : 'Lost your phone. Unlock it and open Pocket Notes' + (store.unsaved ? '. Your changes will be sent when it’s back, so keep this page open' : '');
  else text = on ? 'Connected to your laptop. Keep this open' : link.state === 'calling' ? 'Connecting to your laptop…'
    : link.why === 'gone' ? 'Can’t find the laptop. Is its page still open?' : link.why === 'offline' ? 'No internet, which is needed to connect' : 'Couldn’t reach the laptop. Try the same Wi-Fi';

  set({ bar: alike(ui.bar, { text, on, stop: far || on ? 'Disconnect' : 'Stop', far }) });
}
export const unlinked = () => (ui.bar?.far ? leave() : hangUp());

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

const scan = () => layer('connect', { route: 'connect' });
/** Look for a laptop's code with the camera. say() gets any trouble, and found() is called once. Gives back a way to stop. */
export function lookForCode(video, say, found) {
  let stream = null, done = false; const stop = () => { done = true; stream?.getTracks().forEach(t => t.stop()); stream = null; };
  (async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } });
      if (done) return s.getTracks().forEach(t => t.stop());
      stream = s; video.srcObject = s; await video.play();
    } catch { if (!done) say('The camera isn’t available. Allow it for this site, or copy the code from the laptop and paste it here.', true); return; }
    const { default: jsQR } = await import('./vendor/jsqr.mjs');
    const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
    const look = () => {
      if (done) return;
      if (video.videoWidth) {
        const side = Math.min(video.videoWidth, video.videoHeight), k = c.width = c.height = Math.min(side, 640);
        g.drawImage(video, (video.videoWidth - side) / 2, (video.videoHeight - side) / 2, side, side, 0, 0, k, k);
        const hit = jsQR(g.getImageData(0, 0, k, k).data, k, k, { inversionAttempts: 'dontInvert' });
        if (hit) { if (gotCode(hit.data)) return found(); say('That isn’t a Pocket Notes code.'); }
      }
      setTimeout(look, 120);
    };
    look();
  })();
  return stop;
}
export function gotCode(raw) { const code = raw.trim(); if (!isCode(code)) return false; connect(code); return true; }

/* ---- computer side: show a code ---- */

async function startComputer(code = newCode()) {
  const q = qrcode(0, 'M'); q.addData(code); q.make();
  set({ view: 'pair', bar: null, pairing: { code, svg: q.createSvgTag({ scalable: true, margin: 0 }), state: '' } });

  brief('code', code);
  const l = link = new Computer(code);
  const far = new RemoteStore(l);
  l.on('state', s => {
    if (link !== l) return;
    set({ pairing: { ...ui.pairing, state: { starting: 'Getting ready…', waiting: 'Waiting for your phone…', offline: 'Can’t reach the connection service. Check your internet. Trying again…' }[s] || '' } });
    drawLink(); drawSaved();
  });
  l.on('up', () => { if (store !== far) { use(far); set({ view: 'app' }); } drawLink(); });
  l.on('bye', () => { if (link !== l) return; const lost = far.unsaved; fresh(); toast(lost ? 'Your phone disconnected before the last change was saved.' : 'Your phone disconnected'); });
  await l.start();
}

function fresh() { store = null; open = shown = null; editor.set('', true); rows = new Map(); view = ''; document.body.classList.remove('reading'); set({ ready: false, open: null, note: null, rows: [], chips: [], picks: null, layers: [] }); startComputer(); }

function leave() {
  const go = () => { const l = link; link = null; l?.leave(); fresh(); };
  if (store?.unsaved) ask('Some changes haven’t reached your phone yet. Disconnect and lose them?', 'Disconnect', go); else go();
}

export function keepHere() { const l = link; link = null; l?.stop(); brief('code', null); memo('here', '1'); startHere(); }

addEventListener('beforeunload', e => { if (store?.unsaved && (store.remote || (store.failing && !store.spared))) e.preventDefault(); });

/* ---- start ---- */

let local = null;
/** The notes haven't opened. Say so, as an empty list would look as if they had gone, and nothing can be saved yet. */
function stuck(other) {
  if (local || (!other && ui.stuck)) return;
  set({ stuck: other ? 'Pocket Notes is also open somewhere else, in an older version that is holding on to your notes. Close your other Pocket Notes tabs and windows, and your notes will open here.'
    : 'Your notes are taking a long time to open. Close Pocket Notes everywhere it is open, then open it again.' });
}

async function startHere() {
  set({ view: 'app' });
  const first = !local, waiting = setTimeout(() => stuck(false), 6000);
  window.pfDb.blocked = () => { navigator.serviceWorker?.ready.then(r => r.active?.postMessage({ free: 'notes' })); setTimeout(() => { if (!local) stuck(true); }, 2500); };
  try { local ||= await new LocalStore().open(); }
  catch (e) { pfFault.note(e); console.error(e); clearTimeout(waiting); set({ view: '' }); return toast('This browser won’t let the app store notes. Private browsing can cause that.', '', null, true); }
  clearTimeout(waiting); set({ stuck: '' });
  use(local); drawLink(); if (first) { startReminders(); startReading(); }
  await opened;   // a shortcut could start a recording or open a note
  await arrive().catch(e => { console.error(e); pfFault.fault(e); });
  navigator.storage?.persist?.().catch(() => {});
  if (first) startBackups();
  const code = brief('laptop'); if (code && isCode(code)) connect(code);
}

/* ---- links into the app ---- */

let wanted = location.hash;   // the link the app was opened with, until there are notes to show it with
/** Go to a place read from a link: a note, a list with its search and filters, a screen, or a new note. Gives back whether there was one. */
function go(r) {
  if (!r || !store) return false;
  for (const l of ui.layers) dismiss(l.id);
  if (r.fresh) { begin(r.fresh); return true; }
  if (r.note) {
    if (r.note === open) return true;
    if (!store.notes.has(r.note)) { place('notes'); toast('That note isn’t on this device.'); return true; }
    if (picks) unpick(); show(r.note); return true;
  }
  if (r.screen) { ({ settings, backups, tags, connect: () => { if (!store.remote && !link) scan(); } })[r.screen](); return true; }
  place(r.spot); for (const k of r.only) only.add(k); set({ find: r.find }); drawList(); return true;
}
/** Follow the link the app was opened with, once. */
function arrived() { const r = readRoute(wanted); wanted = ''; startRoutes(go); return !!r && go(r); }

/** Opened from a notification, the Share menu or a press on the app's icon. */
async function arrive() {
  const asked = new URLSearchParams(location.search), id = asked.get('note'), fresh = asked.get('new'), shared = asked.get('shared');
  for (const k of ['note', 'new', 'shared']) asked.delete(k);
  if (id || fresh || shared) history.replaceState(history.state, '', location.pathname + (asked.size ? '?' + asked : ''));
  if (id && local.notes.has(id)) show(id);
  const was = lastPlace(), led = !id && !fresh && !shared && arrived(); wanted = ''; startRoutes(go);
  if (!id && !fresh && !shared && (!led || open === was?.id)) backToPlace(was);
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
  else quiet = !id && !fresh && !led;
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

/* ---- back ---- */

const narrowed = () => !!ui.find || only.size > 0;
const inside = () => !!topLayer() || (ui.view === 'app' && (!!open || !!picks || !!voice || spot !== 'notes' || narrowed()));
const stepBack = () => {
  const l = topLayer();
  if (l) { if (!l.hold?.()) dismiss(l.id); }   // a screen with steps of its own may want to stay
  else if (picks) unpick(); else if (open) closeNote(); else if (narrowed()) { only.clear(); keyboardAway(); search(''); } else if (spot !== 'notes') place('notes'); else if (voice) toast('Still recording. Save or discard it first.');
};

let settled = 0;   // a second quick swipe just after a step back must not leave the app
window.pfBack = { deep: () => !shut && inside() || Date.now() < settled, go: () => { if (!shut && inside()) stepBack(); } };
// Android can hand its back button straight to the page. That doesn't depend on browser history, which stays as the second way.
if (/Android/.test(navigator.userAgent) && 'CloseWatcher' in window) {
  let ear = null;
  const listen = () => {
    if (shut || !inside()) { ear?.destroy(); ear = null; return; }
    if (ear) return;
    ear = new CloseWatcher(); ear.onclose = () => { ear = null; if (inside()) { settled = Date.now() + 1000; stepBack(); } };
  };
  addEventListener('click', () => setTimeout(listen)); setInterval(listen, 300);
}

export function start() {
  for (const m of [wide, low]) m.addEventListener('change', sizes);
  sizes();

  const code = brief('code');
  const desk = matchMedia('(hover:hover) and (pointer:fine)').matches;
  if (desk && /[?&](new|shared)=/.test(location.search)) memo('here', '1');   // shared to the app installed on this computer
  if (code && isCode(code) && !location.search.includes('shared=')) startComputer(code);
  else if (desk && !memo('here')) startComputer();
  else startHere();

}
