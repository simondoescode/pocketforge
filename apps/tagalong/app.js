// The screens. What a tag holds is in ndef.js, the phone's NFC reader and the writing steps are in radio.js.
import { KINDS, READY, FORMS, encode, decode, describe, refusal, isBlank, hex, fits, toForm, freeze, thaw, maker, utf8, text, aboutSerial, sticker, asWritten } from './ndef.js';
import { uses, hasBlanks, fill, build, plainSerial, parseList, lines, guess, fromShare, toCsv, toQr, serialForms } from './batch.js';
import { icon, tagArt } from './art.js';
import qrcode from './qrcode.mjs';
import { SEALED, makeKey, parseKey, keyText, isKeyText, isSealed, keyIdOf, seal, unseal, secureLink, openLink, looksEncrypted } from './secret.js';

if (new URLSearchParams(location.search).has('sim')) await import('./sim.js');
const { Radio, Job, Batch, LockJob } = await import('./radio.js');

const $ = id => document.getElementById(id);
// Everything read from a tag goes on the page as text, never as HTML. Only pictures drawn here use `html`.
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el[k] = v;
    else if (k === 'value' || k === 'checked') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(Infinity).filter(k => k != null && k !== false));
  return el;
}
const art = (records, small) => h('span', { class: 'art', html: tagArt(records, { small }) });
// The large picture of a tag. The rings of one that has just been read appear one after another.
const bigArt = (records, mark) => h('span', { class: 'art big' + (arriving ? ' arrive' : ''), html: tagArt(records, { mark }) });
const button = (label, onclick, cls = '') => h('button', { type: 'button', class: cls, onclick }, label);
const plural = (n, one) => `${n.toLocaleString()} ${one}${n === 1 ? '' : 's'}`;
const titleOf = records => { const r = records.find(x => x.type !== 'empty'); return r ? describe(r).title.trim().slice(0, 200) || 'Empty text' : 'Empty tag'; };
// Long addresses break after a slash rather than in the middle of a word.
const soft = s => s.split(/(?<=[/?&])(?=.)/).flatMap(part => [h('wbr'), part]);
const buzz = pattern => navigator.vibrate?.(pattern);

const store = {
  get(key, or) { try { return JSON.parse(localStorage.getItem('tagalong-' + key)) ?? or; } catch (e) { return or; } },
  set(key, v) { try { localStorage.setItem('tagalong-' + key, JSON.stringify(v)); return true; } catch (e) { return false; } }
};

/* ---------- state ---------- */

let tab = 'read';
let seen = null;        // The tag on the Read screen: { serial, records }.
let arriving = false;   // Whether the tag on the screen has only just been read, so its rings are drawn in.
let trouble = 0;        // How many taps in a row couldn't be read.
let openId = null;      // The saved tag or history entry being looked at.
let adding = null;      // The form that's open on the Write screen: { kind, values, at, error }.
let job = null;
let saved = store.get('saved', []);
let shelf = 'saved';     // Which list the Library shows: saved or history.
let listAt = 0;          // How far down that list was scrolled when something in it was opened.
let converting = null;  // What's typed into the serial number converter.
let keys = store.get('keys', []);   // Your secret keys: { id, name, key }. They never leave this device unless you show or copy one.
let keying = null;      // The secret keys screen: {}, or { loading: true, name, key } while adding one. `from` is the tab to go back to.
let sealWith = store.get('sealwith', '');   // The id of the key to encrypt with, or ''.
let tagNames = store.get('names', {});   // What you call each tag, by its serial number.
let comparing = null;   // The comparing screen: { a, b, from }, two tags as they were read. `from` is the tab to go back to.
let batch = null;       // The settings on the bulk writing screen.
// Newest first: { at, act, serial, records }, where act is read, written, replaced, wiped or locked.
let history = store.get('history', []), keeping = store.get('keeping', true);
// What's being put together on the Write screen: one entry per record, either { kind, values } or { raw }.
let draft = store.get('draft', []).map(d => d.raw ? { raw: thaw([d.raw])[0] } : d);

// Stands in for what changes from tag to tag when showing what will be written.
const SAMPLE = { number: '1', serial: '04A2196BC15E80' };
function recordOf(d) {
  try { return build([d], SAMPLE)[0]; } catch (e) { return { type: 'text', id: '', bytes: utf8(Object.values(d.values).filter(Boolean).join(' ')) }; }
}
// Ready to be written one at a time: nothing in it needs a number or a column from a list.
const complete = () => { try { build(draft, SAMPLE); return !uses(draft, 'number'); } catch (e) { return false; } };
const keepDraft = () => store.set('draft', draft.map(d => d.raw ? { raw: freeze([d.raw])[0] } : d));

const radio = new Radio({
  onTag(tag) {
    if (job) return job.tag(tag);
    if (tab === 'tools' && keying?.loading) return toast('Finish with the key first, then hold the tag up again.');
    if (tab === 'tools' && converting && tag.serial) { converting = { input: tag.serial, how: 'hex' }; draw(); return toast('Filled in from that tag'); }
    if (tab === 'tools' && comparing) return compareWith(tag);
    if (tab === 'write') return toast('That’s a tag. Press Write to a tag when you’re ready.');
    seen = tag; trouble = 0; openId = null;
    seen.before = tag.serial ? history.filter(x => x.serial === tag.serial && x.act !== 'replaced') : [];
    if (!isBlank(tag.records)) note('read', tag);
    arriving = true; show('read'); arriving = false;
  },
  onUnreadable() {
    if (job) return job.unreadable();
    if (tab === 'write' || (tab === 'tools' && (keying?.loading || converting))) return;
    if (tab === 'tools' && comparing) return toast('That one can’t be read. Hold it still and try again.');
    seen = null; trouble++;
    arriving = true; show('read'); arriving = false;
  },
  onState() { if (job) drawJob(); if (tab === 'read' || (tab === 'tools' && comparing)) draw(); }
});

/* ---------- Read ---------- */

const STATES = {
  unsupported: ['This browser can’t use NFC', 'Reading and writing tags needs Chrome on an Android phone. iPhones don’t let web apps use NFC.'],
  none: ['No NFC here', 'This device doesn’t have an NFC reader. Many tablets don’t. Try it on your phone.'],
  'switched-off': ['NFC is switched off', 'Turn on NFC in your phone’s settings, then try again.', 'Try again'],
  blocked: ['Chrome is blocking NFC', 'Allow NFC for this site in Chrome’s site settings, then try again.', 'Try again'],
  off: ['Read a tag', 'See what’s on it, then copy it, change it or save it.', 'Start reading'],
  starting: ['Read a tag', 'Say yes when Chrome asks to use NFC.'],
  on: ['Hold a tag to your phone', 'The reader is usually near the top of the back.']
};

function readScreen() {
  if (seen) return tagScreen(seen.records, seen.serial);
  const [title, line, action] = STATES[radio.state];
  if (trouble && radio.state === 'on') return protectedScreen();
  return [h('section', { class: 'hero' },
    h('div', { class: 'stage' + (radio.state === 'on' ? ' live' : '') }, bigArt([], 'read')),
    h('h2', {}, title), h('p', {}, line),
    action && button(action, () => radio.start(), 'main'),
    history.length > 0 && !trouble && h('div', { class: 'recent' }, h('h3', {}, 'Last tag'), h('ul', { class: 'saved' }, pastRow(history[0]))))];
}

// Chrome only says that a tap failed. It gives no serial number and no reason, so this explains what it could be.
const GUARDED = [
  ['Bank card or phone wallet', 'Made to talk to payment terminals. Chrome doesn’t let web pages near them.'],
  ['Passport or ID card', 'The chip stays locked until it’s given the details printed on the document.'],
  ['Travel card', 'The balance and trips are locked with keys that only the operator has.'],
  ['Door fob, hotel or work card', 'Usually locked with keys held by the building. Some hold nothing but a serial number.'],
  ['Security key', 'Chrome blocks these on purpose, so that a page can’t take a sign-in code from one.'],
  ['Damaged or half-written tag', 'Write something new on it: on the Write screen, choose what to write, hold it up, then choose Write over it anyway.']
];
function protectedScreen() {
  const sure = trouble > 1;
  return [h('section', { class: 'top lead' }, bigArt([{ type: 'mime', mediaType: SEALED, bytes: new Uint8Array(0) }]), h('div', {},
    h('h2', {}, sure ? 'This is probably protected' : 'Couldn’t read that one'),
    h('p', {}, sure ? `It has answered ${trouble} times without sharing anything.` : 'Hold it still and try once more. If it fails again, it’s probably protected.'))),
  h('dl', { class: 'card' }, [['Found', 'Yes, there’s a chip in it'], ['Serial number', 'Not shared'], ['Contents', 'Not shared']].map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))),
  h('div', { class: 'guide' }, h('h3', {}, 'What it could be'), h('dl', {}, GUARDED.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v))))),
  h('p', { class: 'quiet' }, 'Chrome tells web pages nothing more about these, and has no way to send a key to a chip. NXP’s free TagInfo app can name the chip and show more.'),
  h('div', { class: 'links' }, h('a', { href: 'https://play.google.com/store/apps/details?id=com.nxp.taginfolite', target: '_blank', rel: 'noopener noreferrer' }, 'Get TagInfo'))];
}

/* ---------- Secret keys ---------- */

// Answers that take a moment to work out. The screen is drawn again when one arrives.
let known = new Map();
function lookup(name, work) {
  if (!known.has(name)) {
    const mine = known;
    mine.set(name, undefined);
    work().catch(() => null).then(v => { mine.set(name, v); if (mine === known) draw(); });
  }
  return known.get(name);
}
const opened = r => lookup('sealed ' + hex(r.bytes).join(''), () => unseal(r, keys));
function setKeys(list) {
  const before = keys;
  keys = list;
  if (!store.set('keys', keys)) { keys = before; toast('There’s no room left to save on this device'); return false; }
  if (!keys.some(k => k.id === sealWith)) sealWith = '';
  known = new Map();
  return true;
}
async function addKey(name, bytes) {
  const k = await makeKey(name.trim().slice(0, 40) || `Key ${keys.length + 1}`, bytes), had = keys.find(x => x.id === k.id && x.key === k.key);
  if (had) return toast(`You already have that key, called ${had.name}`);
  if (!setKeys([...keys, k])) return;
  // Back to what needed the key, if something did.
  const from = keying?.from || keying?.up?.from;
  if (from === 'write') { sealWith = k.id; store.set('sealwith', sealWith); }
  keying = from ? null : {}; show(from || 'tools', -1);
  toast(bytes ? 'Key loaded' : 'Key made. Keep a copy somewhere safe.');
}
function takeKey(s) {
  try { const { name, bytes } = parseKey(s); addKey(name, bytes); } catch (e) { toast(e.message); }
}

function removeKey(k) {
  const box = $('qr');
  box.replaceChildren(h('div', {}, h('h2', {}, `Delete ${k.name}?`), h('p', {}, 'Without a copy of this key, nobody can read the tags it encrypted, including you.'),
    h('div', { class: 'actions' }, button('Keep it', () => box.close(), 'main'), button('Delete it', () => { box.close(); setKeys(keys.filter(x => x !== k)); draw(true); toast('Key deleted'); }, 'danger'))));
  box.showModal();
}

function keysScreen() {
  if (keying.loading) {
    const error = h('small', { class: 'bad' }), name = h('input', { id: 'k-name', value: keying.name || '', maxlength: 40, placeholder: `Key ${keys.length + 1}`, autocomplete: 'off', oninput: e => { keying.name = e.target.value; } });
    const key = h('textarea', { id: 'k-key', rows: 3, value: keying.key || '', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', oninput: e => { keying.key = e.target.value; } });
    return [h('h2', {}, 'Load a key'), h('form', { novalidate: true, onsubmit: e => {
      e.preventDefault();
      try { const p = parseKey(key.value); addKey(name.value || p.name, p.bytes); } catch (err) { error.textContent = err.message; key.focus(); }
    } }, h('div', { class: 'field' }, h('label', { for: 'k-name' }, 'Name'), name),
      h('div', { class: 'field' }, h('label', { for: 'k-key' }, 'Key'), key, h('small', {}, '16 or 32 bytes, in hex or Base64'), error),
      h('div', { class: 'actions' }, h('button', { class: 'main' }, 'Load it'), button('Open a file', () => pickFile('.txt,.key,.hex,text/*', s => { key.value = keying.key = s.trim(); })), canScan && button('Scan a QR code', () => scanQr(takeKey))))];
  }
  return [h('h2', {}, 'Secret keys'),
    h('p', {}, 'Encrypt what you write, so only a phone with the same key in Tagalong can read it. Keys can also check links from secure chips you’ve set up yourself.'),
    h('div', { class: 'actions' }, button('Make a new key', () => addKey(''), 'main'), button('Load a key', () => { keying = { loading: true, up: keying }; draw(true, 1); })),
    keys.length > 0 && h('ul', { class: 'records' }, keys.map(k => h('li', {}, h('div', { class: 'head sealed' }, h('span', { html: icon('key') }), k.name),
      h('p', {}, 'Key ID ', h('code', {}, k.id), `, ${k.key.length * 4} bit`),
      h('div', { class: 'links' }, button('Show as a QR code', () => qrDialog(keyText(k), k.name, 'Scan this in Tagalong on another phone to load the key there. Anyone who gets it can read what it encrypted.', 'tagalong-key'), 'plain'),
        button('Copy the key', () => copyText(k.key), 'plain'), button('Delete', () => removeKey(k), 'plain'))))),
    h('p', { class: 'quiet' }, 'Keys are kept in this browser and aren’t part of your exports. Clearing Chrome’s data deletes them, so keep a copy. They can’t unlock bank cards, travel cards or door fobs, because Chrome can’t send a key to a chip.')];
}

// The part of a record that is about encryption: what's inside, or what can be said about it.
function secretView(r) {
  if (isSealed(r)) {
    const o = opened(r);
    if (o === undefined) return h('p', { class: 'quiet' }, 'Opening it…');
    if (o?.records) return h('div', { class: 'opened' }, h('p', {}, `Opened with ${o.key.name}`), o.records.map(x => h('div', {}, recordView(x))));
    if (o?.missing) return [h('p', {}, 'You need the key that made it, with the ID ', h('code', {}, o.missing), '.'), h('div', { class: 'actions' }, button('Load a key', () => { keying = { loading: true, from: tab }; converting = null; show('tools'); }))];
    return h('p', { class: 'note' }, 'This has been damaged or changed, so it can’t be opened.');
  }
  const link = r.type === 'url' && secureLink(text(r.bytes));
  if (link) {
    const o = keys.length ? lookup('link ' + text(r.bytes), () => openLink(link, keys)) : null;
    return pairs([['Protection', 'A secure chip, such as NTAG 424 DNA. The code in the link changes on every tap.'],
      ...o ? [['Real serial', o.serial], ['Taps so far', o.taps.toLocaleString()], ['Signature', o.genuine ? `Genuine, checked with ${o.key.name}` : 'Your keys don’t match it']]
        : [...link.picc ? [['Hidden', 'The serial number and tap count are encrypted']] : [], ['Signature', keys.length ? 'None of your keys match it' : 'Only checkable with the chip’s key']]]);
  }
  const guess = looksEncrypted(r);
  return guess && pairs([['Protection', guess]]);
}

/* ---------- Converters ---------- */

const formList = forms => h('ul', { class: 'forms' }, forms.map(([name, value]) => h('li', {}, h('span', {}, h('small', {}, name), h('code', {}, value)), button('Copy', () => copyText(value), 'plain'))));

function converterScreen() {
  const out = h('div', { 'aria-live': 'polite' });
  const refresh = () => {
    const forms = converting.input.trim() ? serialForms(converting.input, converting.how) : [];
    out.replaceChildren(forms ? formList(forms) : h('p', { class: 'note' }, converting.how === 'hex' ? 'Hex is pairs of 0 to 9 and A to F, up to 10 pairs.' : 'Decimal is digits only, up to 20 of them.'));
  };
  const field = (id, label, el) => h('div', { class: 'field' }, h('label', { for: id }, label), el);
  refresh();
  return [
    h('h2', {}, 'Convert a serial number'), radio.state === 'on' && h('p', {}, 'Type one in, or hold a tag to your phone to fill it in.'),
    field('c-in', 'Serial number', h('input', { id: 'c-in', value: converting.input, placeholder: '04:A2:19:6B', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', oninput: e => { converting.input = e.target.value; refresh(); } })),
    field('c-how', 'Written in', h('select', { id: 'c-how', onchange: e => { converting.how = e.target.value; refresh(); } }, [['hex', 'Hex'], ['decimal', 'Decimal']].map(([v, name]) => h('option', { value: v, selected: v === converting.how }, name)))),
    out,
    h('p', { class: 'quiet' }, 'Systems that list the same tag differently are usually using one of these. Reversed means the bytes are in the opposite order.')];
}

async function copyText(s) { try { await navigator.clipboard.writeText(s); toast('Copied'); } catch (e) { toast('Couldn’t copy that'); } }

qrcode.stringToBytes = s => [...utf8(s)];
function showQr(r) {
  const d = describe(r);
  qrDialog(toQr(r), d.title || 'QR code', d.kind === 'wifi' ? 'Scan it to join. It has the password in it.' : 'Scan it with another phone’s camera.', 'tagalong-qr');
}
function qrDialog(content, title, line, file) {
  const box = $('qr');
  let code;
  try { code = qrcode(0, 'M'); code.addData(content); code.make(); }
  catch (e) { return toast('That’s too much for a QR code'); }
  // Whole pixels for each square, with the blank edge scanners need.
  const n = code.getModuleCount(), scale = Math.max(4, Math.floor(960 / (n + 8))), canvas = h('canvas', { width: (n + 8) * scale, height: (n + 8) * scale, role: 'img', 'aria-label': 'QR code' }), c = canvas.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0, 0, canvas.width, canvas.height);
  c.fillStyle = '#000';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (code.isDark(y, x)) c.fillRect((x + 4) * scale, (y + 4) * scale, scale, scale);
  box.replaceChildren(h('div', {}, canvas, h('h2', { class: 'clip' }, soft(title)), h('p', {}, line),
    h('div', { class: 'actions' }, button('Save the picture', () => canvas.toBlob(b => download(file + '.png', b, 'image/png')), 'main'), button('Close', () => box.close()))));
  box.showModal();
}

/* ---------- Names for tags ---------- */

const nameOf = serial => Object.hasOwn(tagNames, serial) ? tagNames[serial] : '';
// Some chips make up a new serial number on every tap, so a name would never be found again.
const canName = serial => !!serial && !/^08(:..){3}$/i.test(serial);
function setName(serial, name) {
  const before = tagNames;
  tagNames = { ...tagNames };
  if (name) tagNames[serial] = name; else delete tagNames[serial];
  if (!store.set('names', tagNames)) { tagNames = before; toast('There’s no room left to save on this device'); return; }
  draw();
  toast(name ? `Named ${name}` : 'Name removed', ['Undo', () => { tagNames = before; store.set('names', tagNames); draw(); }]);
}
function askName(serial) {
  const box = $('qr'), now = nameOf(serial), input = h('input', { id: 'n-name', value: now, maxlength: 40, placeholder: 'Kitchen', autocomplete: 'off', enterkeyhint: 'done' });
  box.replaceChildren(h('form', { onsubmit: e => { e.preventDefault(); box.close(); if (input.value.trim() !== now) setName(serial, input.value.trim()); } },
    h('h2', {}, now ? 'Rename this tag' : 'Name this tag'), h('p', {}, 'You’ll see this name whenever you tap it. It’s kept on this phone, not on the tag.'),
    h('div', { class: 'field' }, h('label', { for: 'n-name' }, 'Name'), input),
    h('div', { class: 'actions' }, h('button', { class: 'main' }, 'Save'), button('Cancel', () => box.close()), now && button('Remove', () => { box.close(); setName(serial, ''); }))));
  box.showModal(); input.focus(); input.select();
}

/* ---------- Comparing two tags ---------- */

function compareWith(tag) {
  const { a } = comparing;
  if (!a) comparing.a = tag;
  else if (a.serial && a.serial === tag.serial) return toast('That’s the first one. Hold up the other tag.');
  else { comparing.b = tag; buzz(sameTag(a, tag) ? [40, 60, 40] : 350); }
  draw(true);
}
const bytesOf = r => r ? hex(encode([asWritten(r)])).join('') : '';
const sameTag = (a, b) => isBlank(a.records) && isBlank(b.records) || a.records.length === b.records.length && a.records.every((r, i) => bytesOf(r) === bytesOf(b.records[i]));

function compareScreen() {
  const { a, b } = comparing, called = tag => nameOf(tag.serial) || titleOf(tag.records);
  if (radio.state !== 'on') {
    const [title, line, action] = STATES[radio.state === 'off' ? 'starting' : radio.state];
    return [h('section', { class: 'hero' }, h('div', { class: 'stage' }, bigArt([], 'read')), h('h2', {}, radio.state === 'off' ? 'Compare two tags' : title), h('p', {}, line), (action || radio.state === 'off') && button(action || 'Start reading', () => radio.start(), 'main'))];
  }
  if (!b) return [h('section', { class: 'hero' },
    a ? h('div', { class: 'pair live' }, art(a.records), art([])) : h('div', { class: 'stage live' }, bigArt([], 'read')),
    h('h2', {}, a ? 'Now hold up the other tag' : 'Hold up the first tag'), h('p', {}, a ? `The first is “${called(a).slice(0, 80)}”.` : 'You’ll see whether two tags have the same things on them.'))];
  const match = sameTag(a, b), ra = a.records.filter(r => r.type !== 'empty'), rb = b.records.filter(r => r.type !== 'empty'), count = Math.max(ra.length, rb.length);
  const say = r => r ? `${describe(r).label}: ${describe(r).title || 'Empty text'}` : 'Nothing';
  return [h('section', { class: 'top lead' }, h('div', { class: 'pair' + (match ? ' done' : '') }, art(a.records), h('span', { class: match ? 'arrow' : 'differ', html: icon(match ? 'tick' : 'close') }), art(b.records)),
    h('div', {}, h('h2', {}, match ? 'They match' : 'They’re different'), h('p', {}, match ? (isBlank(a.records) ? 'Both are empty.' : 'Everything on them is the same.') : `${plural(encode(a.records).length, 'byte')} on the first, ${encode(b.records).length.toLocaleString()} on the second.`))),
    h('div', { class: 'card' }, pairs([['First', called(a) + (a.serial ? '\n' + a.serial : '')], ['Second', called(b) + (b.serial ? '\n' + b.serial : '')]])),
    !match && h('ol', { class: 'records' }, Array.from({ length: count }, (_, i) => {
      const x = ra[i], y = rb[i], same = bytesOf(x) === bytesOf(y), alike = say(x) === say(y);
      return h('li', {}, h('div', { class: 'head' }, h('span', { html: icon(describe(x || y).kind) }), same ? 'The same on both' : alike ? 'Looks the same, but stored differently' : 'Different'),
        same || alike ? h('p', { class: 'value clip' }, describe(x).title) : pairs([['First', say(x)], ['Second', say(y)]]));
    })),
    h('div', { class: 'actions' }, button('Compare two others', () => { comparing = { from: comparing.from }; draw(true); })),
    h('p', { class: 'quiet' }, 'Or hold up another tag to compare it with the first.')];
}

/* ---------- One tag ---------- */

// `entry` is a saved tag, `past` a line from the history. With neither, it's a tag that has just been read.
function tagScreen(records, serial, entry, past) {
  const blank = isBlank(records), size = encode(records).length;
  const stuck = records.map(r => refusal(r)), rest = records.filter((r, i) => !stuck[i]);
  const old = entry || past, source = old ? null : { serial, records }, made = serial && maker(serial);
  // A saved tag can have {number} or {serial} in it, so that goes back through the Write screen.
  const write = () => old && ['number', 'serial'].some(n => uses(rest.map(r => toForm(r) || {}), n)) ? edit(rest) : startJob(rest, { original: source });
  const name = entry && h('input', { class: 'title', 'aria-label': 'Name', value: entry.name, maxlength: 80, onchange: e => { entry.name = e.target.value.trim() || titleOf(records); e.target.value = entry.name; keep(); } });
  const known = nameOf(serial);
  return [
    h('section', { class: 'top lead' }, bigArt(records), h('div', {},
      name || h('h2', { class: 'clip' }, known || soft(titleOf(records))),
      known && h('p', { class: 'clip' }, soft(titleOf(records))),
      h('p', {}, blank ? 'Ready to be written.' : `${plural(records.length, 'record')}, ${plural(size, 'byte')}`, made && `. Chip by ${made}.`),
      past && h('p', {}, `${ACTS[past.act]} ${when(past.at)}`),
      serial && h('p', { class: 'serial' }, h('code', { 'aria-label': 'Serial number ' + serial }, serial)))),
    !blank && stuck.some(Boolean) && h('p', { class: 'note' }, rest.length
      ? `${plural(records.length - rest.length, 'record')} can’t be copied because ${stuck.find(Boolean)}.`
      : `This tag can’t be copied because ${stuck.find(Boolean)}.`),
    !old && records.some(r => r.type === 'url' && secureLink(text(r.bytes))) && h('p', { class: 'note' }, 'A copy of this tag won’t behave like the original. It would hold this one code for good, and the website would probably reject it.'),
    h('div', { class: 'actions' },
      blank ? button('Write something on it', () => show('write'), 'main')
        : rest.length > 0 && button(old ? 'Write to a tag' : rest.length < records.length ? 'Copy the rest' : 'Copy to another tag', write, 'main'),
      !blank && button('Edit', () => edit(records)),
      !blank && !entry && button('Save', () => save(records)),
      entry && button('Delete', () => { saved = saved.filter(x => x !== entry); openId = null; keep(); draw(); toast('Deleted', ['Undo', () => { saved.unshift(entry); keep(); draw(); }]); })),
    !blank && h('ol', { class: 'records' }, records.map((r, i) => h('li', {}, recordView(r)))),
    !entry && h('details', { class: 'card' }, h('summary', {}, 'Tag details'), pairs(tagFacts(records, serial, !past && seen?.before)), serial && [h('h3', {}, 'Serial number in other formats'), formList(serialForms(serial) || [])]),
    !entry && rows(canName(serial) && act('tag', known ? 'Rename this tag' : 'Name this tag', known ? '' : 'So you know it when you tap it again', () => askName(serial)),
      !old && row('compare', 'Compare with another tag', 'See if they hold the same things', () => { comparing = { a: source, from: 'read' }; keying = converting = null; show('tools'); }),
      !blank && !old && radio.canLock && act('locked', 'Lock this tag', 'So nobody can ever change it', () => startLock(source))),
    !old && h('p', { class: 'quiet' }, 'Hold another tag to your phone to read that one.')];
}

const pairs = rows => h('dl', {}, rows.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v))));

// Everything that can be worked out. Chrome only gives pages the serial number and the records.
function tagFacts(records, serial, before) {
  const facts = aboutSerial(serial);
  if (!isBlank(records)) {
    const size = encode(records).length;
    facts.push(['Data on it', plural(size, 'byte')], ['Smallest sticker', sticker(size)]);
  }
  if (before?.length) {
    const last = before[0], first = before[before.length - 1], then = thaw(last.records);
    const same = isBlank(records) ? isBlank(then) : hex(encode(then)).join() === hex(encode(records)).join();
    facts.push(['First seen', when(first.at)], ['Last seen', when(last.at)], ['Since then', same ? 'Nothing has changed' : `Changed. It had “${titleOf(then).slice(0, 60)}”`]);
  } else if (before && serial && keeping) facts.push(['Seen before', 'No, not in your history']);
  return facts;
}

function recordView(r) {
  const d = describe(r), kids = r.type === 'smart-poster' ? decode(r.bytes) : null;
  return [
    h('div', { class: 'head ' + d.kind }, h('span', { html: icon(d.kind) }), d.label),
    h('p', { class: 'value' }, d.title || 'Empty text'),
    secretView(r),
    d.rows.length > 0 && h('dl', {}, d.rows.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))),
    h('div', { class: 'links' },
      d.open && h('a', { href: d.open[1], target: /^https?:/i.test(d.open[1]) ? '_blank' : null, rel: 'noopener noreferrer' }, d.open[0]),
      !isSealed(r) && button('Copy the text', () => {
        const all = d.rows.find(x => x[0] === 'Full address')?.[1] || [d.title, ...d.rows.map(x => x[0] + ': ' + x[1])].join('\n');
        copyText(all);
      }, 'plain'),
      toQr(r) && button('Show as a QR code', () => showQr(r), 'plain')),
    h('details', {}, h('summary', {}, 'Inspect'),
      h('dl', {}, [['Record type', r.type], ['Media type', r.mediaType], ['Id', r.id], ['Language', r.lang], ['Encoding', r.encoding], ['Content', plural(r.bytes.length, 'byte')], ['Characters', r.type === 'text' && [...d.title].length.toLocaleString()], ['On the tag', plural(encode([r]).length, 'byte')]]
        .filter(x => x[1]).map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, h('code', {}, v))))),
      kids && kids.map(k => h('div', { class: 'inner' }, h('b', {}, k.type), ' ', k.type[0] === ':' ? hex(k.bytes).join(' ') : describe(k).title)),
      dump(encode([r])))];
}

// Bytes as they sit on the tag, eight to a row so they fit a phone.
function dump(bytes, all = false) {
  const max = all ? bytes.length : 256, rows = [];
  for (let i = 0; i < Math.min(bytes.length, max); i += 8) {
    const b = bytes.slice(i, i + 8);
    rows.push(i.toString(16).padStart(4, '0') + '  ' + hex(b).join(' ').padEnd(23) + '  ' + [...b].map(c => c > 31 && c < 127 ? String.fromCharCode(c) : '·').join(''));
  }
  const box = h('div', { class: 'dump' }, h('pre', {}, rows.join('\n')));
  if (bytes.length > max) box.append(button(`Show all ${bytes.length.toLocaleString()} bytes`, () => box.replaceWith(dump(bytes, true)), 'plain'));
  return box;
}

/* ---------- Write ---------- */

function edit(records) {
  // Something encrypted is edited as what's inside it, and encrypted again when it's written.
  const inside = records.length === 1 && isSealed(records[0]) ? opened(records[0]) : null;
  if (inside?.records) { records = inside.records; sealWith = inside.key.id; store.set('sealwith', sealWith); }
  else if (records.some(r => r.type !== 'empty')) { sealWith = ''; store.set('sealwith', ''); }
  const go = () => {
    draft = records.filter(r => r.type !== 'empty').map(r => toForm(r) || { raw: r });
    adding = batch = null; keepDraft(); show('write');
  };
  const before = draft;
  go();
  if (before.length) toast('Replaced what you were writing', ['Undo', () => { draft = before; adding = null; keepDraft(); draw(); }]);
}

function writeScreen() {
  if (adding) return formScreen();
  if (batch) return batchScreen();
  const records = draft.map(recordOf), size = encode(records).length, stuck = records.map(r => refusal(r)).find(Boolean);
  const tiles = list => h('div', { class: 'kinds' }, Object.entries(list).map(([kind, k]) =>
    h('button', { type: 'button', class: kind, onclick: () => { adding = { kind, values: {}, at: draft.length }; draw(true, 1); } }, h('span', { html: icon(kind) }), k.name)));
  const kinds = [tiles(KINDS), h('h3', {}, 'Ready-made'), tiles(READY)];
  if (!draft.length) return [
    h('h2', {}, 'What should the tag do?'), ...kinds,
    h('h3', {}, 'Or'),
    h('div', { class: 'kinds' }, tool('qr', 'Scan a QR code', () => scanQr(s => { if (isKeyText(s)) return takeKey(s); draft = [guess(s)]; keepDraft(); draw(true); }), canScan), tool('list', 'Write from a list', openBatch), tool('wipe', 'Wipe a tag', () => startJob([{ type: 'empty', bytes: new Uint8Array(0) }])))];
  const single = complete(), cipher = single && !uses(draft, 'serial') && keys.find(k => k.id === sealWith);
  // The wrapping takes 33 bytes, plus the record's own label.
  const full = cipher ? encode([{ type: 'mime', mediaType: SEALED, bytes: new Uint8Array(size + 33) }]).length : size;
  const contents = async () => cipher ? [await seal(build(draft, {}), cipher)] : build(draft, {});
  return [
    h('section', { class: 'top' }, art(records), h('div', {}, h('h2', { class: 'clip' }, soft(titleOf(records))), h('p', {}, `${plural(full, 'byte')}. ${fits(full)}.`))),
    stuck && h('p', { class: 'note' }, `This can’t be written because ${stuck}.`),
    h('div', { class: 'actions' }, !stuck && single && button(cipher ? 'Encrypt and write' : 'Write to a tag', async () => cipher ? startJob(await contents()) : writeDraft(), 'main'), !stuck && !cipher && button('Write lots', openBatch, single ? '' : 'main'), button('Save', async () => save(await contents())),
      button('Clear', () => { const before = draft; draft = []; keepDraft(); draw(); toast('Cleared', ['Undo', () => { draft = before; keepDraft(); draw(); }]); })),
    !stuck && single && !uses(draft, 'serial') && (keys.length ? h('div', { class: 'field' }, h('label', { for: 'w-key' }, 'Encrypt with'),
      h('select', { id: 'w-key', onchange: e => { sealWith = e.target.value; store.set('sealwith', sealWith); draw(); } }, h('option', { value: '' }, 'Nothing, anyone can read it'), keys.map(k => h('option', { value: k.id, selected: k.id === sealWith }, k.name))),
      cipher && h('small', {}, 'Only a phone with this key in Tagalong can read it. Tapping the tag won’t open anything by itself.'))
      : h('div', { class: 'links' }, button('Encrypt it with a secret key', () => { keying = { from: 'write' }; converting = null; show('tools'); }, 'plain'))),
    h('ol', { class: 'records' }, draft.map((d, i) => {
      const about = describe(records[i]);
      return h('li', {}, h('div', { class: 'head ' + about.kind }, h('span', { html: icon(about.kind) }), about.label),
        h('p', { class: 'value clip' }, about.title || 'Empty text'),
        d.kind && Object.values(d.values).some(hasBlanks) && h('p', { class: 'quiet' }, 'Changes with each tag. This is an example.'),
        h('div', { class: 'links' },
          d.raw ? h('span', { class: 'quiet' }, 'Kept exactly as it was') : button('Change', () => { adding = { ...d, values: { ...d.values }, at: i }; draw(true, 1); }, 'plain'),
          i > 0 && button('Move up', () => { draft.splice(i - 1, 0, ...draft.splice(i, 1)); keepDraft(); draw(); }, 'plain'),
          button('Remove', () => { draft.splice(i, 1); keepDraft(); draw(); }, 'plain')));
    })),
    draft.length > 1 && h('p', { class: 'quiet' }, 'Phones usually act on the first record only.'),
    h('h3', {}, 'Add another'), ...kinds];
}

function formScreen() {
  const k = FORMS[adding.kind], changing = adding.at < draft.length;
  const inputs = {};
  let into = k.fields[0].key;
  const insert = name => {
    const el = inputs[into];
    el.setRangeText(`{${name}}`, el.selectionStart, el.selectionEnd, 'end');
    adding.values[into] = el.value;
    el.focus();
  };
  const form = h('form', {
    novalidate: true, onsubmit: e => {
      e.preventDefault();
      const values = Object.fromEntries(k.fields.map(f => [f.key, inputs[f.key].value]));
      try { k.make(fill({ kind: adding.kind, values }, SAMPLE)); } catch (err) {
        // A column like {email} can't be checked until there is a list.
        if (!hasBlanks(values[err.field] || '')) {
          for (const f of k.fields) { const bad = f.key === err.field; $('err-' + f.key).textContent = bad ? err.message : ''; inputs[f.key].setAttribute('aria-invalid', bad); }
          return inputs[err.field]?.focus();
        }
      }
      draft[adding.at] = { kind: adding.kind, values };
      adding = null; keepDraft(); draw(true, -1);
    }
  }, k.fields.map(f => {
    const area = f.type === 'area';
    if (f.options) {
      const [first] = Object.keys(f.options), now = adding.values[f.key] ||= first;
      const pick = inputs[f.key] = h('select', { id: 'f-' + f.key, onchange: e => { adding.values[f.key] = e.target.value; } }, Object.entries(f.options).map(([v, name]) => h('option', { value: v, selected: v === now }, name)));
      return h('div', { class: 'field' }, h('label', { for: 'f-' + f.key }, f.label), pick, h('small', { class: 'bad', id: 'err-' + f.key }));
    }
    const el = inputs[f.key] = h(area ? 'textarea' : 'input', {
      id: 'f-' + f.key, type: area ? null : 'text', inputmode: area ? null : f.type, rows: area ? 5 : null, placeholder: f.placeholder, 'aria-describedby': 'err-' + f.key,
      autocomplete: 'off', autocapitalize: f.plain || f.type && !area ? 'none' : null, spellcheck: f.plain || f.type && !area ? 'false' : null,
      value: adding.values[f.key] || '', oninput: e => { adding.values[f.key] = e.target.value; }, onfocus: () => { into = f.key; }
    });
    return h('div', { class: 'field' }, h('label', { for: 'f-' + f.key }, f.label), el, f.hint && h('small', {}, f.hint), h('small', { class: 'bad', id: 'err-' + f.key }));
  }), k.note && h('p', { class: 'quiet' }, k.note),
  ['link', 'text', 'sms', 'email', 'custom'].includes(adding.kind) && h('details', {}, h('summary', {}, 'Make each tag different'),
    h('p', {}, 'Put one of these in, and it’s filled in as each tag is written.'),
    h('div', { class: 'actions' }, button('A number that counts up', () => insert('number')), button('The tag’s serial number', () => insert('serial'))),
    h('p', { class: 'quiet' }, 'With a list, you can also use its columns, like {name}.')),
  h('div', { class: 'actions' }, h('button', { class: 'main' }, changing ? 'Done' : 'Add'), button('Cancel', goBack)));
  return [h('h2', {}, k.name), form];
}

/* ---------- Saved ---------- */

const keep = () => store.set('saved', saved);
function save(records) {
  saved.unshift({ id: Date.now().toString(36), name: titleOf(records).slice(0, 80), at: Date.now(), records: freeze(records) });
  if (keep()) toast('Saved', ['See it', () => { openId = saved[0].id; shelf = 'saved'; listAt = 0; show('library'); }]);
  else { saved.shift(); toast('There’s no room left to save on this device'); }
}

function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  h('a', { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60e3);
}
const today = () => new Date().toLocaleDateString('sv');
function pickFile(accept, use) {
  h('input', { type: 'file', accept, onchange: async e => { const f = e.target.files[0]; if (f) use(await f.text()); } }).click();
}

// Files made before names and history were included have only `saved` in them.
function restore(source) {
  let tags, names, past;
  const check = x => {
    const records = thaw(x.records);
    if (!records.length || records.some(r => typeof r.type !== 'string' || !r.type)) throw 0;
    records.forEach(describe); encode(records);
    return { id: String(x.id), at: Number(x.at) || Date.now(), records: x.records };
  };
  const fresh = (list, have) => list.filter((x, i) => !have.some(y => y.id === x.id) && list.findIndex(y => y.id === x.id) === i);
  try {
    const file = JSON.parse(source);
    tags = fresh(file.saved.map(x => ({ ...check(x), name: String(x.name).slice(0, 80) })), saved);
    past = fresh((file.history || []).map(x => { if (!Object.hasOwn(ACTS, x.act)) throw 0; return { ...check(x), act: x.act, serial: String(x.serial || '') }; }), history);
    names = Object.entries(file.names || {}).filter(([k, v]) => /^[\da-f]{2}(:[\da-f]{2})*$/i.test(k) && typeof v === 'string' && v.trim() && !nameOf(k)).map(([k, v]) => [k, v.trim().slice(0, 40)]);
  } catch (e) { return toast('That isn’t a Tagalong file'); }
  const before = [saved, tagNames];
  saved = [...tags, ...saved]; tagNames = { ...tagNames, ...Object.fromEntries(names) };
  if (!keep() || !store.set('names', tagNames)) { [saved, tagNames] = before; keep(); store.set('names', tagNames); return toast('There’s no room for that on this device'); }
  if (past.length) { history = [...history, ...past].sort((a, b) => b.at - a.at); keepHistory(); }
  draw();
  const added = [tags.length && plural(tags.length, 'saved tag'), names.length && plural(names.length, 'name'), past.length && plural(past.length, 'line') + ' of history'].filter(Boolean);
  toast(added.length ? 'Added ' + added.join(', ') : 'You already have all of that');
}

const openRow = (id, records, title, line) => h('li', {}, h('button', { type: 'button', onclick: () => { listAt = scrollY; openId = id; draw(true, 1); } }, art(records, true), h('span', {}, h('b', {}, title), h('small', {}, line))));
function savedRow(x) {
  const records = thaw(x.records);
  return openRow(x.id, records, x.name, records.map(r => describe(r).label).filter((v, i, a) => a.indexOf(v) === i).join(', ') + ', ' + new Date(x.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }));
}

/* ---------- Library ---------- */

const SHELVES = { saved: 'Saved', history: 'History' };
let find = '';
function libraryScreen() {
  const entry = saved.find(x => x.id === openId), past = !entry && history.find(x => x.id === openId);
  if (entry) return tagScreen(thaw(entry.records), '', entry);
  if (past) return tagScreen(thaw(past.records), past.serial, null, past);
  const isSaved = shelf === 'saved', all = isSaved ? saved : history;
  const pick = h('div', { class: 'pick', role: 'group', 'aria-label': 'What to show' }, Object.entries(SHELVES).map(([k, name]) =>
    h('button', { type: 'button', 'aria-pressed': String(k === shelf), onclick: () => { shelf = k; find = ''; draw(true); } }, name)));
  if (!all.length) return [pick, h('section', { class: 'hero' }, h('h2', {}, isSaved ? 'Nothing saved yet' : 'Nothing here yet'),
    h('p', {}, isSaved ? 'Save a tag you’ve read or made, and you can write it again whenever you like. Saved tags stay on this phone.'
      : keeping ? 'Tags you read and write are listed here. When you replace what’s on a tag, a copy of the old contents is kept here too.' : 'History is off, so nothing is kept, and replaced contents can’t be brought back. You can turn it on in Tools.'))];
  const list = h('ul', { class: 'saved' }), none = h('p', { class: 'quiet' }, 'Nothing matches that.');
  const fillList = () => {
    const words = find.trim().toLowerCase(), hits = all.filter(x => !words || [x.name, x.serial, nameOf(x.serial), titleOf(thaw(x.records))].join(' ').toLowerCase().includes(words));
    list.replaceChildren(...hits.map(isSaved ? savedRow : pastRow));
    list.hidden = !hits.length; none.hidden = !!hits.length;
  };
  fillList();
  return [pick, (all.length > 7 || find) && h('input', { type: 'search', 'aria-label': 'Search', placeholder: isSaved ? 'Search saved tags' : 'Search history', value: find, oninput: e => { find = e.target.value; fillList(); } }), list, none];
}

/* ---------- History ---------- */

const ACTS = { read: 'Read', written: 'Written', replaced: 'Backed up', wiped: 'Wiped', locked: 'Locked' };
const when = at => new Date(at).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

function note(act, { serial, records }) {
  if (!keeping) return;
  const last = history[0], entry = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: Date.now(), act, serial, records: freeze(records) };
  if (last && last.act === act && last.serial === serial && JSON.stringify(last.records) === JSON.stringify(entry.records)) history.shift();
  history.unshift(entry);
  keepHistory();
}
function keepHistory() {
  // All of PocketForge shares a few megabytes, so keep this to 300 entries and about 400 KB.
  for (let i = 0, size = 0; i < history.length; i++) {
    size += JSON.stringify(history[i]).length;
    if (i && (i >= 300 || size > 4e5)) { history.length = i; break; }
  }
  while (!store.set('history', history) && history.length > 1) history.length = history.length >> 1;
}

const csvRow = x => { const records = Array.isArray(x.records) ? x.records : []; return [x.serial, titleOf(records), records.map(r => { const d = describe(r); return `${d.label}: ${[d.rows.find(y => y[0] === 'Full address')?.[1] || d.title, ...d.rows.filter(y => y[0] !== 'Full address').map(y => y.join(' '))].join(', ')}`; }).join(' | ')]; };

const pastRow = x => { const records = thaw(x.records); return openRow(x.id, records, nameOf(x.serial) || titleOf(records), `${ACTS[x.act]} ${when(x.at)}`); };

/* ---------- Tools ---------- */

const rows = (...list) => h('ul', { class: 'rows' }, list.filter(Boolean).map(x => h('li', {}, x)));
const row = (name, label, line, onclick) => h('button', { type: 'button', onclick }, h('span', { class: 'dot', html: icon(name) }), h('span', {}, h('b', {}, label), line && h('small', {}, line)));
// The same, for something that happens straight away instead of opening a screen.
const act = (...a) => { const el = row(...a); el.className = 'act'; return el; };

function toolsScreen() {
  if (converting) return converterScreen();
  if (keying) return keysScreen();
  if (comparing) return compareScreen();
  const exportHistory = () => download(`tagalong-history-${today()}.csv`, toCsv([['When', 'What', 'Serial', 'Title', 'Contents'], ...history.map(x => [new Date(x.at).toLocaleString('sv'), ACTS[x.act], ...csvRow({ serial: x.serial, records: thaw(x.records) })])]), 'text/csv');
  return [h('h2', {}, 'Tools'),
    rows(row('key', 'Secret keys', keys.length ? plural(keys.length, 'key') + ' on this phone' : 'Encrypt what you write to tags', () => { keying = {}; draw(true, 1); }),
      row('swap', 'Convert a serial number', 'Hex, decimal and reversed', () => { converting = { input: '', how: 'hex' }; draw(true, 1); }),
      row('compare', 'Compare two tags', 'See if they hold the same things', () => { comparing = {}; draw(true, 1); })),
    installer && rows(act('install', 'Install Tagalong', 'Then you can share links to it from other apps', async () => { const ask = installer; installer = null; await ask.prompt(); draw(); })),
    h('h3', {}, 'Backup'),
    rows(act('out', 'Back up to a file', 'Saved tags, names and history. Not secret keys.', () => download(`tagalong-backup-${today()}.json`, JSON.stringify({ app: 'tagalong', saved, names: tagNames, history }), 'application/json')),
      act('in', 'Restore from a file', 'Adds to what’s here', () => pickFile('.json,application/json', restore))),
    h('h3', {}, 'History'),
    rows(h('label', { class: 'check' }, h('span', {}, h('b', {}, 'Keep a history'), h('small', {}, 'Also keeps what was on a tag before you replaced it')), h('input', { type: 'checkbox', role: 'switch', checked: keeping, onchange: e => { keeping = e.target.checked; store.set('keeping', keeping); } })),
      history.length > 0 && act('out', 'Export history', 'As a spreadsheet', exportHistory),
      history.length > 0 && act('wipe', 'Clear history', plural(history.length, 'entry').replace('entrys', 'entries'), () => { const before = history; history = []; store.set('history', history); draw(); toast('History cleared', ['Undo', () => { history = before; store.set('history', history); draw(); }]); }))];
}

/* ---------- QR codes ---------- */

const canScan = 'BarcodeDetector' in window && !!navigator.mediaDevices;
async function scanQr(use) {
  const box = $('scan'), video = box.querySelector('video');
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); }
  catch (e) { return toast('The camera isn’t available. Check Chrome’s permission for it.'); }
  let on = true;
  box.onclose = () => { on = false; stream.getTracks().forEach(t => t.stop()); video.srcObject = null; };
  video.srcObject = stream;
  box.showModal();
  try {
    const detector = new BarcodeDetector({ formats: ['qr_code'] });
    await video.play();
    while (on) {
      const [code] = await detector.detect(video).catch(() => []);
      if (on && code?.rawValue) {
        box.close(); buzz(60);
        return use(code.rawValue);
      }
      await new Promise(r => setTimeout(r, 150));
    }
  } catch (e) { if (on) { box.close(); toast('This phone can’t scan QR codes here'); } }
}

/* ---------- Writing lots of tags ---------- */

const tool = (name, label, onclick, when = true) => when && h('button', { type: 'button', onclick }, h('span', { html: icon(name) }), label);
function openBatch() { batch = { start: '1', digits: '1', count: '', list: '', overwrite: false }; draw(true, 1); }

// Works out what goes on each tag. Gives { count, make(tag, index), example(index), needsSerial, problem, columns }.
function planBatch() {
  const start = parseInt(batch.start, 10) || 0, digits = Math.min(12, parseInt(batch.digits, 10) || 1);
  let rows = null, columns = [], drafts = () => draft;
  if (draft.length && batch.list.trim()) {
    const [head, ...body] = parseList(batch.list);
    columns = head.map(x => x.toLowerCase());
    rows = body.map(r => Object.fromEntries(columns.map((c, i) => [c, r[i] || ''])));
  } else if (!draft.length) {
    const all = lines(batch.list).map(s => [guess(s)]);
    rows = all.map(() => ({}));
    drafts = i => all[i];
  }
  const at = (i, serial) => build(drafts(i), { ...rows?.[i], number: String(start + i).padStart(digits, '0'), serial });
  const plan = {
    columns, needsSerial: uses(draft, 'serial'), problem: '',
    count: rows ? rows.length : parseInt(batch.count, 10) || Infinity,
    make: (tag, i) => at(i, tag ? plainSerial(tag.serial) : SAMPLE.serial), example: i => at(i, SAMPLE.serial)
  };
  if (rows && !rows.length) plan.problem = draft.length ? 'Add some rows under the headings.' : 'Paste or open a list first.';
  for (let i = 0; !plan.problem && i < (rows ? rows.length : 1); i++) {
    try { const no = plan.example(i).map(r => refusal(r)).find(Boolean); if (no) plan.problem = `Tag ${i + 1} can’t be written because ${no}.`; }
    catch (e) { plan.problem = rows ? `Row ${i + 1}: ${e.message}` : 'Some of this needs a list to fill it in.'; }
  }
  return plan;
}

function batchScreen() {
  const preview = h('div', { class: 'preview', 'aria-live': 'polite' }), go = button('Start', () => { const p = planBatch(); if (!p.problem) startBatch(p); }, 'main');
  const field = (key, label, hint) => h('div', { class: 'field' }, h('label', { for: 'b-' + key }, label), h('input', { id: 'b-' + key, inputmode: 'numeric', value: batch[key], oninput: e => { batch[key] = e.target.value; refresh(); } }), hint && h('small', {}, hint));
  const many = draft.length > 0 && field('count', 'How many', 'Leave empty to keep going until you stop');
  const refresh = () => {
    if (many) many.hidden = !!batch.list.trim();
    const p = planBatch(), n = Math.min(3, p.count);
    go.disabled = !!p.problem;
    preview.replaceChildren(...p.problem ? [h('p', { class: batch.list.trim() ? 'note' : 'quiet' }, p.problem)] : [
      h('h3', {}, p.count === Infinity ? 'The first few tags' : plural(p.count, 'tag')),
      h('ol', {}, Array.from({ length: n }, (_, i) => { const r = p.example(i); return h('li', {}, art(r, true), h('span', { class: 'clip' }, soft(titleOf(r)))); })),
      ...p.count > n ? [h('p', { class: 'quiet' }, p.count === Infinity ? 'And so on, until you stop.' : `And ${plural(p.count - n, 'more tag')}.`)] : [],
      ...p.columns.length ? [h('p', { class: 'quiet' }, 'Columns you can use: ' + p.columns.map(c => `{${c}}`).join(', '))] : []]);
  };
  const list = h('textarea', { id: 'b-list', rows: 6, spellcheck: 'false', autocapitalize: 'none', value: batch.list, placeholder: draft.length ? 'name,email\nAna,ana@example.com' : 'example.com/table/1\nexample.com/table/2', oninput: e => { batch.list = e.target.value; refresh(); } });
  const listBox = [h('div', { class: 'field' }, h('label', { for: 'b-list' }, draft.length ? 'List' : 'One line for each tag'), list, h('small', {}, draft.length ? 'The first row names the columns. Each row after it makes one tag.' : 'Links stay links, and anything else is written as text.')),
    h('div', { class: 'actions' }, button('Open a file', () => pickFile('.csv,.tsv,.txt,text/*', s => { batch.list = list.value = s; refresh(); })))];
  refresh();
  return [
    h('h2', {}, draft.length ? 'Write lots of tags' : 'Write from a list'),
    draft.length > 0 && uses(draft, 'number') && h('div', { class: 'two' }, field('start', 'Start at'), field('digits', 'Digits', '3 gives 001')),
    many,
    draft.length ? h('details', { open: !!batch.list.trim() || !complete() && !uses(draft, 'number') }, h('summary', {}, 'Fill in from a list'), ...listBox) : listBox,
    h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: batch.overwrite, onchange: e => { batch.overwrite = e.target.checked; } }), 'Replace what’s on used tags without asking'),
    preview, go];
}

function startBatch(p) { startJob(p.make, { count: p.count, needsSerial: p.needsSerial, overwrite: batch.overwrite }); }

function saveLog(log) {
  download(`tagalong-batch-${today()}.csv`, toCsv([['Tag', 'Serial', 'Title', 'Contents'], ...log.map((x, i) => x && [i + 1, ...csvRow(x)]).filter(Boolean)]), 'text/csv');
}

/* ---------- Writing to a tag ---------- */

const writeDraft = () => startJob(uses(draft, 'serial') ? tag => build(draft, { serial: tag ? plainSerial(tag.serial) : SAMPLE.serial }) : build(draft, {}), { needsSerial: uses(draft, 'serial') });

// NFC stops when the screen does, so keep it on while there are tags to write.
let awake = null;
async function stayAwake() { try { awake ||= await navigator.wakeLock?.request('screen'); if (!job) letSleep(); } catch (e) {} }
function letSleep() { awake?.release().catch(() => {}); awake = null; }

// `what` is the records, or a function that gives them for each tag. With a `count` it carries on to the next tag.
function startJob(what, { original, needsSerial, overwrite, count } = {}) {
  job?.close();
  const make = typeof what === 'function' ? what : () => what;
  job = new (count ? Batch : Job)({ radio, make, original, needsSerial, overwrite, count,
    onReplace: tag => note('replaced', tag), onDone: tag => note(isBlank(tag.records) ? 'wiped' : 'written', tag), onStep(j) { if (j !== job) return; if (j.step === 'done' && !j.checked) buzz([40, 60, 40]); if (['occupied', 'original', 'unreadable', 'failed', 'noserial', 'repeat'].includes(j.step)) buzz(350); drawJob(); } });
  $('job').showModal();
  drawJob();
  stayAwake();
  if (radio.state !== 'on') radio.start();
}

function startLock(tag) {
  endJob();
  job = new LockJob({ radio, tag, onStep(j) { if (j !== job) return; if (j.step === 'locked') { buzz([40, 60, 40]); note('locked', j.target); } if (['other', 'changed', 'unreadable', 'failed'].includes(j.step)) buzz(350); drawJob(); } });
  if (!$('job').open) $('job').showModal();
  drawJob();
}

function endJob() {
  if (!job) return;
  job.close(); job = null; letSleep();
  if (tab === 'library' || tab === 'read') draw();
}
function closeJob() { endJob(); $('job').close(); }

const FAILED = {
  moved: ['The tag moved away', 'It may be half written. Hold it still against your phone until this screen says it’s done.'],
  refused: ['The tag didn’t take it', n => `It may be locked, or too small for ${plural(n, 'byte')}. You can hold it to your phone to try again, or use another tag.`],
  kind: ['That tag can’t be written', 'It isn’t a kind Chrome can write to. Try another tag.'],
  chrome: ['Chrome wouldn’t write this', 'Something in it isn’t allowed. Try editing it first.'],
  different: ['The tag doesn’t match', 'What’s on it now isn’t what was sent. Hold it to your phone to write it again.']
};

const LOCK_FAILED = {
  cannot: ['This tag can’t be locked', 'It may be locked already, or it’s a kind that doesn’t allow it.'],
  moved: ['The tag moved away', 'It wasn’t locked. Hold it still against your phone to try again.'],
  unsure: ['The lock didn’t finish', 'The tag may or may not be locked. Hold it still against your phone to try again.']
};

function drawLock() {
  const { step, why, target } = job, cancel = button('Cancel', closeJob);
  const [title, line, look, ...actions] = {
    warn: () => ['Lock this tag?', [h('b', { class: 'clip' }, nameOf(target.serial) && nameOf(target.serial) + ': ', soft(titleOf(target.records))), 'Phones will still be able to read it, but nobody will be able to change it, wipe it or use it for something else.'], '',
      button('Continue', () => job.go('sure'), 'main'), cancel],
    // The safe button sits where Continue was, so a double tap can't lock anything.
    sure: () => ['This can’t be undone', 'Once it’s locked, there’s no way to unlock it, not even with this app or this phone. Check that what’s on it is right first.', 'warn',
      button('Keep it unlocked', closeJob, 'main'), button('Lock it for good', () => job.sure(), 'danger')],
    waiting: () => ['Hold the same tag to your phone', 'It will be locked straight away. Any other tag will be left alone.', 'live', cancel],
    locking: () => ['Keep it still', 'Locking now.', 'live', cancel],
    other: () => ['That’s a different tag', 'It hasn’t been touched. Hold up the one you want to lock.', 'warn', cancel],
    changed: () => ['What’s on this tag has changed', 'It hasn’t been locked. Read it again and check it first.', 'warn', cancel],
    unreadable: () => ['That one can’t be read', 'Nothing has been locked. Try holding the tag still.', 'warn', cancel],
    failed: () => [...LOCK_FAILED[why], 'warn', button('Stop', closeJob)],
    locked: () => ['Locked', 'It can still be read, but never changed.', 'done', button('Finish', closeJob, 'main')]
  }[step]();
  fillJob(h('div', { class: 'pair ' + look }, h('span', { class: 'locking' }, art(target.records), h('span', { class: 'lock', html: icon(step === 'locked' ? 'locked' : 'lock') }))), title, line, actions);
}

function fillJob(pictures, title, line, actions, above) {
  $('job').firstElementChild.replaceChildren(above || '', pictures, h('h2', { id: 'jobTitle' }, title), h('p', {}, line), h('div', { class: 'actions' }, actions));
}

function drawJob() {
  if (job instanceof LockJob && radio.state === 'on') return drawLock();
  const { step, why, original, target, checked } = job, records = job.records || target.records, wipe = isBlank(records), size = encode(records).length;
  let title, line, actions = [], right = [], look = '';
  const many = job instanceof Batch, cancel = label => button(label || (many ? 'Stop here' : 'Cancel'), many ? stopBatch : closeJob);
  if (many && job.stopped) return drawBatchEnd();
  if (radio.state !== 'on') {
    const s = STATES[radio.state];
    title = radio.state === 'off' ? 'Turn on the reader' : s[0]; line = radio.state === 'off' ? 'Say yes when Chrome asks to use NFC.' : s[1];
    actions = [s[2] && button(radio.state === 'off' ? 'Turn it on' : s[2], () => radio.start(), 'main'), cancel()];
  } else if (step === 'waiting') {
    look = 'live';
    title = why === 'agreed' ? 'Hold the same tag to your phone' : wipe ? 'Hold the tag to wipe' : original ? 'Now hold the new tag to your phone' : 'Hold a tag to your phone';
    line = wipe ? 'You’ll be asked before anything is removed.' : why === 'agreed' ? 'It will be replaced straight away.' : `Keep it still until this says it’s done. ${fits(size)}.`;
    if (many) { title = job.index ? 'Next tag, please' : 'Hold the first tag to your phone'; line = [h('b', { class: 'clip' }, soft(titleOf(records))), `${fits(size)}.`]; if (why === 'agreed') { title = 'Hold the same tag to your phone'; line = 'It will be replaced straight away.'; } }
    actions = [many && !job.last && job.count < Infinity && button('Skip this one', () => job.skip()), cancel()];
  } else if (step === 'noserial') {
    look = 'warn'; title = 'This tag has no serial number'; line = 'What you’re writing needs one. Try another tag.'; actions = [cancel()];
  } else if (step === 'repeat') {
    look = 'warn'; title = 'You’ve done that one'; line = 'It was already written in this batch. Hold up a new tag.'; actions = [cancel()];
  } else if (step === 'writing') {
    look = 'live'; title = why === 'hold' ? 'Hold the tag to your phone' : 'Keep it still'; line = why === 'hold' ? 'It will be written without being read first.' : 'Writing now.'; actions = [cancel()];
  } else if (step === 'original') {
    right = original.records; look = 'warn'; title = 'That’s the original'; line = 'Take it away and hold the new tag to your phone instead.'; actions = [cancel()];
  } else if (step === 'occupied') {
    right = target.records; look = 'warn'; title = wipe ? 'Wipe this tag?' : 'Replace what’s on this tag?';
    line = [h('b', { class: 'clip' }, nameOf(target.serial) && nameOf(target.serial) + ': ', soft(titleOf(target.records))), keeping ? 'A copy of this stays in History, so you can put it back.' : 'It will be gone for good, because history is off.'];
    actions = [button(wipe ? 'Wipe it' : 'Replace it', () => job.replace(), 'main'), many ? button('Use another tag', () => { job.reset(); job.go('waiting'); }) : button('Use another tag', () => job.again()), many && cancel()];
  } else if (step === 'unreadable') {
    look = 'warn'; title = 'That one can’t be read'; line = 'Try holding it still. A tag that was cut off half way can still be written over. Bank cards and most door fobs can’t.';
    actions = [button('Write over it anyway', () => job.anyway(), 'main'), cancel()];
  } else if (step === 'failed') {
    look = 'warn'; [title, line] = FAILED[why]; if (typeof line === 'function') line = line(size); actions = [cancel('Stop')];
  } else if (many) {
    right = records; look = 'done';
    title = job.last ? 'That’s all of them' : 'Done. Next tag, please';
    line = checked ? 'Read back, and it matches.' : 'Written. To check it, lift it away and hold it up once more.';
    actions = [button(job.last ? 'Finish' : 'Stop here', stopBatch, job.last ? 'main' : '')];
  } else {
    right = records; look = 'done';
    title = step === 'already' ? (wipe ? 'This tag is already empty' : 'This tag already has that on it') : wipe ? 'Wiped' : 'Written';
    line = step === 'already' ? 'Nothing needed changing.' : checked ? (wipe ? 'Read back, and it’s empty.' : 'Read back, and it matches.') : 'To check it, lift the tag away and hold it to your phone once more.';
    actions = [button('Finish', closeJob, 'main'), button(wipe ? 'Wipe another' : 'Write another', () => job.again()),
      !wipe && radio.canLock && (checked || step === 'already') && button('Lock it', () => startLock(target))].filter(Boolean);
  }
  fillJob(h('div', { class: 'pair ' + look }, !wipe && art(records), !wipe && h('span', { class: 'arrow', html: icon(look === 'done' ? 'tick' : 'back') }), art(right)),
    title, line, actions, many && h('p', { class: 'count' }, `Tag ${(job.index + 1).toLocaleString()}${job.count < Infinity ? ' of ' + job.count.toLocaleString() : ''}`));
}

function stopBatch() { if (!job.done) return closeJob(); job.stopped = true; job.close(); drawBatchEnd(); }
function drawBatchEnd() {
  const { log, count, done } = job, missed = count < Infinity ? count - done : 0;
  fillJob(h('div', { class: 'pair done' }, art(log.findLast(Boolean).records)), `${plural(done, 'tag')} written`,
    missed ? `${plural(missed, 'tag')} from the list ${missed === 1 ? 'wasn’t' : 'weren’t'} written.` : 'You can keep a list of which serial number got what.',
    [button('Finish', closeJob, 'main'), button('Save the list', () => saveLog(log))]);
}
$('job').onclose = endJob;

/* ---------- the page ---------- */

let installer = null;

const TABS = { read: 'Read', write: 'Write', library: 'Library', tools: 'Tools' }, SCREENS = { read: readScreen, write: writeScreen, library: libraryScreen, tools: toolsScreen };
const names = Object.keys(TABS);

// Where back goes from here: [its name, how to get there], or null on a tab's own first screen.
function backFrom() {
  const to = change => () => { change(); draw(true, -1); };
  if (tab === 'read' && (seen || trouble)) return ['Read', to(() => { seen = null; trouble = 0; })];
  if (tab === 'write' && adding) return ['Write', to(() => { adding = null; })];
  if (tab === 'write' && batch) return ['Write', to(() => { batch = null; })];
  if (tab === 'library' && openId) return [SHELVES[shelf], () => { openId = null; draw(true, -1); scrollTo(0, listAt); }];
  if (tab === 'tools' && keying?.from) return [TABS[keying.from], () => { const from = keying.from; keying = null; show(from, -1); }];
  if (tab === 'tools' && keying?.loading) return ['Secret keys', to(() => { keying = keying.up || {}; })];
  if (tab === 'tools' && comparing && !keying && !converting) return [TABS[comparing.from] || 'Tools', () => { const from = comparing.from; comparing = null; show(from || 'tools', -1); }];
  if (tab === 'tools' && (keying || converting)) return ['Tools', to(() => { keying = converting = null; })];
  return null;
}
function goBack() { const back = backFrom(); if (back) back[1](); else if (tab !== 'read') show('read'); }

// The phone's own back button does the same as the arrow, and only leaves the app from the first screen.
let watcher = null;
function watchBack() {
  const need = !!backFrom() || tab !== 'read';
  if (need && !watcher && 'CloseWatcher' in window) {
    try { watcher = new CloseWatcher(); watcher.onclose = () => { watcher = null; goBack(); watchBack(); }; } catch (e) { watcher = null; }
  } else if (!need && watcher) { watcher.onclose = null; watcher.destroy(); watcher = null; }
}

$('tabs').append(h('i'), ...Object.entries(TABS).map(([k, name]) => h('button', {
  type: 'button', onclick: () => {
    buzz(8);
    // Pressing the tab you're on goes to its first screen.
    if (k === tab) { openId = converting = keying = comparing = adding = batch = null; if (k === 'read') { seen = null; trouble = 0; } }
    else if (keying) delete keying.from;
    show(k);
  }
}, h('span', { html: icon(k) }), name)));

const still = matchMedia('(prefers-reduced-motion:reduce)');
// `way` is 1 when going further in and -1 when coming back, so the screen slides the right way.
function draw(top, way) {
  const back = backFrom(), home = $('home');
  // Chrome stops an element taking taps if it slides after a sheet has been open over it, so each slide gets a new one.
  if (way) $('view').replaceWith($('view').cloneNode());
  $('view').replaceChildren(...SCREENS[tab]().flat().filter(Boolean));
  $('back').hidden = !back; home.hidden = !!back;
  $('where').textContent = back ? back[0] : 'Tagalong';
  if (back) $('back').setAttribute('aria-label', 'Back to ' + back[0]);
  watchBack();
  if (top) { $('toast').classList.remove('on'); scrollTo(0, 0); }
  if (way && !still.matches) $('view').animate([{ opacity: 0, transform: `translateX(${way * 24}px)` }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
}
function show(name, way = Math.sign(names.indexOf(name) - names.indexOf(tab))) {
  tab = name;
  $('tabs').style.setProperty('--at', names.indexOf(tab));
  [...$('tabs').querySelectorAll('button')].forEach((b, i) => names[i] === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  draw(true, way);
}

function takeShare(shared) {
  // A key is only ever loaded when you press the button for it.
  if (isKeyText(shared.text.trim())) { keying = { loading: true, key: shared.text.trim() }; return show('tools'); }
  const d = fromShare(shared);
  if (!d) return;
  const before = draft;
  draft = [d]; adding = batch = null; keepDraft(); show('write');
  toast('Ready to write to a tag', before.length ? ['Undo', () => { draft = before; keepDraft(); draw(); }] : null);
}

let toastTimer;
function toast(message, action) {
  $('toast').replaceChildren(message, ...(action ? [button(action[0], () => { $('toast').classList.remove('on'); action[1](); })] : []));
  $('toast').classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('on'), action ? 7000 : 3000);
}

$('home').innerHTML = icon('grid');
$('back').innerHTML = icon('back');
$('back').onclick = goBack;

// Chrome offers this only when the app can be installed and isn't yet.
addEventListener('beforeinstallprompt', e => { installer = e; if (tab === 'tools') draw(); });
addEventListener('appinstalled', () => { installer = null; if (tab === 'tools') draw(); });

// How it was opened: from another app's share menu, from a shortcut on the icon, or neither.
const asked = new URLSearchParams(location.search), go = asked.get('go'), shared = ['title', 'text', 'url'].some(k => asked.get(k)) ? Object.fromEntries(['title', 'text', 'url'].map(k => [k, asked.get(k) || ''])) : null;
if (shared || asked.has('go')) {
  // Taken off the address so that reloading doesn't do it again.
  for (const k of ['title', 'text', 'url', 'go']) asked.delete(k);
  window.history.replaceState(null, '', location.pathname + (asked.size ? '?' + asked : ''));
}
show(['write', 'library'].includes(go) ? go : 'read');
if (shared) takeShare(shared);
radio.startIfAllowed();
