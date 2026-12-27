// Pocket Notes: the screens. The same list and editor show either this device's notes (LocalStore)
// or a connected phone's (RemoteStore).
import { LocalStore, RemoteStore, newId } from './store.js';
import { Computer, Phone, serve, newCode, isCode } from './link.js';
import qrcode from './vendor/qrcode.mjs';

const $ = id => document.getElementById(id);
const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const BACK = svg('<path d="M15 5l-7 7 7 7"/>'), PIN = svg('<path d="M9 3h6l-1 7 4 4H6l4-4zM12 14v7"/>');
$('home').innerHTML = $('unbin').innerHTML = $('back').innerHTML = BACK;
$('more').innerHTML = svg('<path d="M4 7h16M4 12h16M4 17h16"/>');
$('pin').innerHTML = PIN;
$('bin').innerHTML = svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>');

const keep = { get(s, k) { try { return s.getItem('pocket-notes-' + k); } catch { return null; } }, set(s, k, v) { try { v == null ? s.removeItem('pocket-notes-' + k) : s.setItem('pocket-notes-' + k, v); } catch {} } };
const memo = (k, v) => (v === undefined ? keep.get(localStorage, k) : keep.set(localStorage, k, v));
const brief = (k, v) => (v === undefined ? keep.get(sessionStorage, k) : keep.set(sessionStorage, k, v));

let store, link = null, unserve = null, open = null, inBin = false, wake = null;

/* ---- list ---- */

const title = n => n.text.trim().split('\n')[0].trim() || 'Empty note';
const snippet = n => n.text.trim().split('\n').slice(1).join(' ').trim();
function when(t) {
  const d = new Date(t), now = new Date();
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(d.getFullYear() !== now.getFullYear() && { year: 'numeric' }) });
}

function drawList() {
  if (!store) return;
  const words = $('find').value.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = [...store.notes.values()]
    .filter(n => !!n.deleted === inBin && words.every(w => n.text.toLowerCase().includes(w)))
    .sort((a, b) => (inBin ? b.deleted - a.deleted : b.pinned - a.pinned || b.updated - a.updated));
  $('where').textContent = inBin ? 'Bin' : 'Notes';
  $('home').hidden = inBin; $('unbin').hidden = !inBin; $('add').hidden = inBin;
  const had = document.activeElement?.closest?.('#list') && document.activeElement.dataset.id;
  $('list').replaceChildren(...shown.map(n => {
    const li = document.createElement('li'), b = document.createElement('button'), t = document.createElement('b'), s = document.createElement('span');
    b.type = 'button'; b.dataset.id = n.id;
    if (n.id === open) b.setAttribute('aria-current', 'true');
    if (n.pinned && !inBin) t.innerHTML = PIN;
    t.append(title(n)); s.textContent = [when(n.updated), snippet(n).slice(0, 120)].filter(Boolean).join('  ·  ');
    b.append(t, s); li.append(b); return li;
  }));
  if (!shown.length) {
    const li = document.createElement('li'); li.className = 'empty';
    li.textContent = words.length ? 'No notes match that.' : inBin ? 'The bin is empty. Notes stay here for 30 days.' : store.remote && !store.loaded ? 'Fetching your notes…' : 'No notes yet. Tap New note to write one.';
    $('list').append(li);
  }
  if (had) $('list').querySelector(`[data-id="${had}"]`)?.focus();
}
let drawing = 0;
const drawSoon = () => { if (!drawing) drawing = requestAnimationFrame(() => { drawing = 0; drawList(); }); };

/* ---- one note ---- */

function drawNote() {
  const n = open && store?.notes.get(open);
  $('page').classList.toggle('open', !!open);
  document.body.classList.toggle('reading', !!open);
  if (!open) return;
  const text = n?.text ?? '', box = $('text');
  if (box.value !== text) {
    const [a, b, y] = [box.selectionStart, box.selectionEnd, box.scrollTop];
    box.value = text;
    if (document.activeElement === box) box.setSelectionRange(a, b);
    box.scrollTop = y;
  }
  const gone = !!n?.deleted;
  box.readOnly = gone; $('binned').hidden = !gone; $('pin').hidden = $('bin').hidden = gone;
  $('pin').setAttribute('aria-pressed', !!n?.pinned);
  drawSaved();
}
function drawSaved() {
  const n = open && store?.notes.get(open);
  $('saved').textContent = !n ? '' : n.deleted ? 'In the bin' : !store.remote ? 'Saved on this device' : store.unsaved ? (link?.up ? 'Saving…' : 'Waiting for your phone') : 'Saved on your phone';
}
function show(id) {
  if (id === open) return;
  tidy(); open = id;
  $('text').value = ''; drawNote(); $('text').scrollTop = 0; drawList();
}
// A note left with nothing in it isn't worth keeping.
function tidy() {
  const n = open && store.notes.get(open);
  if (n && !n.deleted && !n.text.trim()) { const id = open; open = null; store.purge(id); }
}
function closeNote() { tidy(); open = null; drawNote(); drawList(); }

$('add').onclick = () => { $('find').value = ''; show(newId()); $('text').focus(); };
$('list').onclick = e => { const b = e.target.closest('button'); if (b) show(b.dataset.id); };
$('find').oninput = drawList;
$('back').onclick = closeNote;
$('unbin').onclick = () => { closeNote(); inBin = false; drawList(); };
$('text').oninput = () => { store.edit(open, { text: $('text').value }); };
$('pin').onclick = () => { const n = store.notes.get(open); if (n) store.edit(open, { pinned: !n.pinned }); };
$('bin').onclick = () => {
  const n = store.notes.get(open), id = open;
  if (!n || !n.text.trim()) return closeNote();
  store.edit(id, { deleted: Date.now() }); open = null; drawNote(); drawList();
  toast('Moved to the bin', 'Undo', () => store.edit(id, { deleted: null }));
};
$('undelete').onclick = () => { store.edit(open, { deleted: null }); open = null; drawNote(); drawList(); toast('Put back'); };
$('purge').onclick = () => ask('Delete this note for good? This can’t be undone.', 'Delete', () => { const id = open; open = null; store.purge(id); drawNote(); drawList(); });

function use(s) {
  store = s; open = null; inBin = false; $('find').value = '';
  s.on('change', id => { if (s !== store) return; drawSoon(); if (open && (id === null || id === open)) { if (s.remote && s.loaded && !s.notes.has(open) && $('text').value) open = null; drawNote(); } });
  s.on('unsaved', () => { if (s === store) { drawSaved(); drawLink(); } });
  s.on('trouble', () => toast(s.remote ? 'Your phone couldn’t save that. Check it has free space.' : 'That couldn’t be saved. Check this device has free space.'));
  drawNote(); drawList();
}

/* ---- small things ---- */

let toasting = 0;
function toast(text, label, act) {
  clearTimeout(toasting); $('toast').replaceChildren(text);
  if (label) { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = () => { $('toast').replaceChildren(); act(); }; $('toast').append(b); }
  toasting = setTimeout(() => $('toast').replaceChildren(), label ? 7000 : 4000);
}
function ask(text, yes, act) {
  $('askText').textContent = text; $('askYes').textContent = yes;
  $('askYes').onclick = () => { $('ask').close(); act(); };
  $('ask').showModal();
}
document.addEventListener('click', e => { if (e.target.closest('[data-close]')) e.target.closest('dialog').close(); else if (e.target.nodeName === 'DIALOG') e.target.close(); });

/* ---- menu and backups ---- */

$('more').onclick = () => {
  const items = [];
  const last = +memo('backup');
  if (!store.remote) items.push(link ? ['Disconnect laptop', 'Stop showing these notes there', hangUp] : ['Connect a laptop', 'Read and edit these notes with a proper keyboard', scan]);
  items.push(['Back up notes', store.remote ? 'Save a copy of every note as a file' : last ? 'Last backup ' + when(last) : 'Never backed up. If you lose this device, its notes go too', backUp]);
  if (!store.remote) items.push(['Restore a backup', 'Adds notes from a file, and never deletes any', () => $('file').click()]);
  items.push(['Bin', 'Deleted notes, kept for 30 days', () => { closeNote(); inBin = true; $('find').value = ''; drawList(); }]);
  if (store.remote) items.push(['Disconnect', 'Forget the notes shown here', leave]);
  else if (!link) items.push(['Open another device’s notes', 'Shows a code for that device to scan', () => { memo('here', null); startComputer(); }]);
  $('menu').replaceChildren(...items.map(([a, b, act]) => {
    const x = document.createElement('button'), s = document.createElement('small');
    x.type = 'button'; s.textContent = b; x.append(a, s); x.onclick = () => { $('menu').close(); act(); }; return x;
  }));
  $('menu').showModal();
};

async function backUp() {
  const day = new Date().toISOString().slice(0, 10);
  const file = new File([JSON.stringify({ app: 'pocket-notes', version: 1, saved: Date.now(), notes: [...store.notes.values()] }, null, 1)], `pocket-notes-${day}.json`, { type: 'application/json' });
  const done = () => { if (!store.remote) memo('backup', Date.now()); };
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return done(); } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60e3);
  done(); toast('Backup saved to your downloads');
}
$('file').onchange = async () => {
  const f = $('file').files[0]; $('file').value = ''; if (!f) return;
  let list;
  try { const d = JSON.parse(await f.text()); if (d.app !== 'pocket-notes' || !Array.isArray(d.notes)) throw 0; list = d.notes; } catch { return toast('That isn’t a Pocket Notes backup.'); }
  try { const n = await store.restore(list); toast(n ? `Restored ${n} ${n === 1 ? 'note' : 'notes'}` : 'You already have everything in that backup.'); }
  catch { toast('The backup couldn’t be saved. Check this device has free space.'); }
};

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
  if (link instanceof Phone && link.up && document.visibilityState === 'visible') { if (!wake || wake.released) try { wake = await navigator.wakeLock?.request('screen'); } catch {} }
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
function fresh() { store = null; open = null; $('text').value = ''; $('list').replaceChildren(); document.body.classList.remove('reading'); startComputer(); }
function leave() {
  const go = () => { const l = link; link = null; l?.leave(); fresh(); };
  if (store?.unsaved) ask('Some changes haven’t reached your phone yet. Disconnect and lose them?', 'Disconnect', go); else go();
}
$('here').onclick = () => { const l = link; link = null; l?.stop(); brief('code', null); memo('here', '1'); startHere(); };
addEventListener('beforeunload', e => { if (store?.remote && store.unsaved) e.preventDefault(); });

/* ---- start ---- */

let local = null;
async function startHere() {
  $('pair').hidden = true; $('app').hidden = false;
  try { local ||= await new LocalStore().open(); }
  catch (e) { console.error(e); $('app').hidden = true; $('toast').textContent = 'This browser won’t let the app store notes. Private browsing can cause that.'; return; }
  use(local); drawLink();
  navigator.storage?.persist?.().catch(() => {});
  const code = brief('laptop'); if (code && isCode(code)) connect(code);
}

window.pfBack = {
  deep: () => !$('app').hidden && (!!open || inBin),
  go: () => { if (open) closeNote(); else { inBin = false; drawList(); } }
};

const code = brief('code');
const desk = matchMedia('(hover:hover) and (pointer:fine)').matches;
if (code && isCode(code)) startComputer(code);
else if (desk && !memo('here')) startComputer();
else startHere();
