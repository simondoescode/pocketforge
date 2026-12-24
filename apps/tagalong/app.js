// The screens. What a tag holds is in ndef.js, the phone's NFC reader and the writing steps are in radio.js.
import { KINDS, encode, decode, describe, refusal, isBlank, hex, fits, toForm, freeze, thaw } from './ndef.js';
import { icon, tagArt } from './art.js';

if (new URLSearchParams(location.search).has('sim')) await import('./sim.js');
const { Radio, Job, LockJob } = await import('./radio.js');

const $ = id => document.getElementById(id);
// Everything read from a tag goes on the page as text, never as HTML. Only pictures drawn here use `html`.
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el[k] = v;
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter(k => k != null && k !== false));
  return el;
}
const art = records => h('span', { class: 'art', html: tagArt(records) });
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
let trouble = false;    // The last tap was something that can't be read.
let openId = null;      // The saved tag being looked at.
let adding = null;      // The form that's open on the Write screen: { kind, values, at, error }.
let job = null;
let saved = store.get('saved', []);
// What's being put together on the Write screen: one entry per record, either { kind, values } or { raw }.
let draft = store.get('draft', []).map(d => d.raw ? { raw: thaw([d.raw])[0] } : d);

const recordOf = d => d.raw || KINDS[d.kind].make(d.values);
const keepDraft = () => store.set('draft', draft.map(d => d.raw ? { raw: freeze([d.raw])[0] } : d));

const radio = new Radio({
  onTag(tag) {
    if (job) return job.tag(tag);
    if (tab === 'write') return toast('That’s a tag. Press Write to a tag when you’re ready.');
    seen = tag; trouble = false; openId = null;
    show('read');
  },
  onUnreadable() {
    if (job) return job.unreadable();
    if (tab === 'write') return;
    seen = null; trouble = true;
    show('read');
  },
  onState() { if (job) drawJob(); if (tab === 'read') draw(); }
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
  return [h('section', { class: 'hero' },
    h('div', { class: 'stage' + (radio.state === 'on' ? ' live' : '') }, art([])),
    trouble && radio.state === 'on'
      ? [h('h2', {}, 'That one can’t be read'), h('p', {}, 'If it’s a sticker or tag, hold it still and try again. Bank cards, travel cards, passports and most door fobs are protected, so they can’t be read or copied here.')]
      : [h('h2', {}, title), h('p', {}, line)],
    action && button(action, () => radio.start(), 'main'))];
}

/* ---------- One tag ---------- */

function tagScreen(records, serial, entry) {
  const blank = isBlank(records), size = encode(records).length;
  const stuck = records.map(r => refusal(r)), rest = records.filter((r, i) => !stuck[i]);
  const source = entry ? null : { serial, records };
  const name = entry && h('input', { class: 'title', 'aria-label': 'Name', value: entry.name, maxlength: 80, onchange: e => { entry.name = e.target.value.trim() || titleOf(records); e.target.value = entry.name; keep(); } });
  return [
    entry && button([h('span', { html: icon('back') }), 'Saved'], () => { openId = null; draw(); }, 'plain back'),
    h('section', { class: 'top' }, art(records), h('div', {},
      name || h('h2', { class: 'clip' }, soft(titleOf(records))),
      h('p', {}, blank ? 'Ready to be written.' : `${plural(records.length, 'record')}, ${plural(size, 'byte')}`),
      serial && h('p', {}, 'Serial ', h('code', {}, serial)))),
    !blank && stuck.some(Boolean) && h('p', { class: 'note' }, rest.length
      ? `${plural(records.length - rest.length, 'record')} can’t be copied because ${stuck.find(Boolean)}.`
      : `This tag can’t be copied because ${stuck.find(Boolean)}.`),
    h('div', { class: 'actions' },
      blank ? button('Write something on it', () => show('write'), 'main')
        : rest.length > 0 && button(entry ? 'Write to a tag' : rest.length < records.length ? 'Copy the rest' : 'Copy to another tag', () => startJob(rest, source), 'main'),
      !blank && button('Edit', () => edit(records)),
      !blank && !entry && button('Save', () => save(records)),
      entry && button('Delete', () => { saved = saved.filter(x => x !== entry); openId = null; keep(); draw(); toast('Deleted', ['Undo', () => { saved.unshift(entry); keep(); draw(); }]); })),
    !blank && !entry && radio.canLock && h('div', { class: 'links' }, button('Lock this tag', () => startLock(source), 'plain')),
    !blank && h('ol', { class: 'records' }, records.map((r, i) => h('li', {}, recordView(r)))),
    !entry && h('p', { class: 'quiet' }, 'Hold another tag to your phone to read that one.')];
}

function recordView(r) {
  const d = describe(r), kids = r.type === 'smart-poster' ? decode(r.bytes) : null;
  return [
    h('div', { class: 'head ' + d.kind }, h('span', { html: icon(d.kind) }), d.label),
    h('p', { class: 'value' }, d.title || 'Empty text'),
    d.rows.length > 0 && h('dl', {}, d.rows.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))),
    h('div', { class: 'links' },
      d.open && h('a', { href: d.open[1], target: /^https?:/i.test(d.open[1]) ? '_blank' : null, rel: 'noopener noreferrer' }, d.open[0]),
      button('Copy the text', async () => {
        const all = d.rows.find(x => x[0] === 'Full address')?.[1] || [d.title, ...d.rows.map(x => x[0] + ': ' + x[1])].join('\n');
        try { await navigator.clipboard.writeText(all); toast('Copied'); } catch (e) { toast('Couldn’t copy that'); }
      }, 'plain')),
    h('details', {}, h('summary', {}, 'Inspect'),
      h('dl', {}, [['Record type', r.type], ['Media type', r.mediaType], ['Id', r.id], ['Language', r.lang], ['Encoding', r.encoding], ['Content', plural(r.bytes.length, 'byte')]]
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
  const go = () => {
    draft = records.filter(r => r.type !== 'empty').map(r => toForm(r) || { raw: r });
    adding = null; keepDraft(); show('write');
  };
  const before = draft;
  go();
  if (before.length) toast('Replaced what you were writing', ['Undo', () => { draft = before; adding = null; keepDraft(); draw(); }]);
}

function writeScreen() {
  if (adding) return formScreen();
  const records = draft.map(recordOf), size = encode(records).length, stuck = records.map(r => refusal(r)).find(Boolean);
  const kinds = h('div', { class: 'kinds' }, Object.entries(KINDS).map(([kind, k]) =>
    h('button', { type: 'button', class: kind, onclick: () => { adding = { kind, values: {}, at: draft.length }; draw(true); } }, h('span', { html: icon(kind) }), k.name)));
  if (!draft.length) return [
    h('h2', {}, 'What should the tag do?'), kinds,
    h('div', { class: 'actions' }, button('Wipe a tag', () => startJob([{ type: 'empty', bytes: new Uint8Array(0) }])))];
  return [
    h('section', { class: 'top' }, art(records), h('div', {}, h('h2', { class: 'clip' }, soft(titleOf(records))), h('p', {}, `${plural(size, 'byte')}. ${fits(size)}.`))),
    stuck && h('p', { class: 'note' }, `This can’t be written because ${stuck}.`),
    h('div', { class: 'actions' }, !stuck && button('Write to a tag', () => startJob(records), 'main'), button('Save', () => save(records)),
      button('Clear', () => { const before = draft; draft = []; keepDraft(); draw(); toast('Cleared', ['Undo', () => { draft = before; keepDraft(); draw(); }]); })),
    h('ol', { class: 'records' }, draft.map((d, i) => {
      const about = describe(records[i]);
      return h('li', {}, h('div', { class: 'head ' + about.kind }, h('span', { html: icon(about.kind) }), about.label),
        h('p', { class: 'value clip' }, about.title || 'Empty text'),
        h('div', { class: 'links' },
          d.raw ? h('span', { class: 'quiet' }, 'Kept exactly as it was') : button('Change', () => { adding = { ...d, values: { ...d.values }, at: i }; draw(true); }, 'plain'),
          i > 0 && button('Move up', () => { draft.splice(i - 1, 0, ...draft.splice(i, 1)); keepDraft(); draw(); }, 'plain'),
          button('Remove', () => { draft.splice(i, 1); keepDraft(); draw(); }, 'plain')));
    })),
    draft.length > 1 && h('p', { class: 'quiet' }, 'Phones usually act on the first record only.'),
    h('h3', {}, 'Add another'), kinds];
}

function formScreen() {
  const k = KINDS[adding.kind], changing = adding.at < draft.length;
  const inputs = {};
  const form = h('form', {
    novalidate: true, onsubmit: e => {
      e.preventDefault();
      const values = Object.fromEntries(k.fields.map(f => [f.key, inputs[f.key].value]));
      try { k.make(values); } catch (err) {
        for (const f of k.fields) { const bad = f.key === err.field; $('err-' + f.key).textContent = bad ? err.message : ''; inputs[f.key].setAttribute('aria-invalid', bad); }
        return inputs[err.field]?.focus();
      }
      draft[adding.at] = { kind: adding.kind, values };
      adding = null; keepDraft(); draw(true);
    }
  }, k.fields.map(f => {
    const area = f.type === 'area';
    const el = inputs[f.key] = h(area ? 'textarea' : 'input', {
      id: 'f-' + f.key, type: area ? null : 'text', inputmode: area ? null : f.type, rows: area ? 5 : null, placeholder: f.placeholder, 'aria-describedby': 'err-' + f.key,
      autocomplete: 'off', autocapitalize: f.plain || f.type && !area ? 'none' : null, spellcheck: f.plain || f.type && !area ? 'false' : null,
      value: adding.values[f.key] || '', oninput: e => { adding.values[f.key] = e.target.value; }
    });
    return h('div', { class: 'field' }, h('label', { for: 'f-' + f.key }, f.label), el, f.hint && h('small', {}, f.hint), h('small', { class: 'bad', id: 'err-' + f.key }));
  }), k.note && h('p', { class: 'quiet' }, k.note),
  h('div', { class: 'actions' }, h('button', { class: 'main' }, changing ? 'Done' : 'Add'), button('Cancel', () => { adding = null; draw(true); })));
  return [h('h2', {}, k.name), form];
}

/* ---------- Saved ---------- */

const keep = () => store.set('saved', saved);
function save(records) {
  saved.unshift({ id: Date.now().toString(36), name: titleOf(records).slice(0, 80), at: Date.now(), records: freeze(records) });
  if (keep()) toast('Saved', ['See it', () => { openId = saved[0].id; show('saved'); }]);
  else { saved.shift(); toast('There’s no room left to save on this device'); }
}

function savedScreen() {
  const entry = saved.find(x => x.id === openId);
  if (entry) return tagScreen(thaw(entry.records), '', entry);
  if (!saved.length) return [h('section', { class: 'hero' }, h('h2', {}, 'Nothing saved yet'), h('p', {}, 'Save a tag you’ve read or made, and you can write it again whenever you like. Saved tags stay on this phone.'))];
  return [h('h2', {}, 'Saved tags'), h('ul', { class: 'saved' }, saved.map(x => {
    const records = thaw(x.records);
    return h('li', {}, h('button', { type: 'button', onclick: () => { openId = x.id; draw(true); } }, art(records), h('span', {},
      h('b', {}, x.name), h('small', {}, records.map(r => describe(r).label).filter((v, i, a) => a.indexOf(v) === i).join(', ') + ', ' + new Date(x.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })))));
  }))];
}

/* ---------- Writing to a tag ---------- */

function startJob(records, original) {
  job?.close();
  job = new Job({ radio, records, original, onStep(j) { if (j !== job) return; if (j.step === 'done' && !j.checked) buzz([40, 60, 40]); if (['occupied', 'original', 'unreadable', 'failed'].includes(j.step)) buzz(350); drawJob(); } });
  $('job').showModal();
  drawJob();
  if (radio.state !== 'on') radio.start();
}

function startLock(tag) {
  endJob();
  job = new LockJob({ radio, tag, onStep(j) { if (j !== job) return; if (j.step === 'locked') buzz([40, 60, 40]); if (['other', 'changed', 'unreadable', 'failed'].includes(j.step)) buzz(350); drawJob(); } });
  if (!$('job').open) $('job').showModal();
  drawJob();
}

function endJob() { job?.close(); job = null; }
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
    warn: () => ['Lock this tag?', [h('b', { class: 'clip' }, soft(titleOf(target.records))), 'Phones will still be able to read it, but nobody will be able to change it, wipe it or use it for something else.'], '',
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

function fillJob(pictures, title, line, actions) {
  $('job').firstElementChild.replaceChildren(pictures, h('h2', { id: 'jobTitle' }, title), h('p', {}, line), h('div', { class: 'actions' }, actions));
}

function drawJob() {
  if (job instanceof LockJob && radio.state === 'on') return drawLock();
  const { step, why, original, target, checked } = job, records = job.records || target.records, wipe = isBlank(records), size = encode(records).length;
  let title, line, actions = [], right = [], look = '';
  const cancel = label => button(label || 'Cancel', closeJob);
  if (radio.state !== 'on') {
    const s = STATES[radio.state];
    title = radio.state === 'off' ? 'Turn on the reader' : s[0]; line = radio.state === 'off' ? 'Say yes when Chrome asks to use NFC.' : s[1];
    actions = [s[2] && button(radio.state === 'off' ? 'Turn it on' : s[2], () => radio.start(), 'main'), cancel()];
  } else if (step === 'waiting') {
    look = 'live';
    title = why === 'agreed' ? 'Hold the same tag to your phone' : wipe ? 'Hold the tag to wipe' : original ? 'Now hold the new tag to your phone' : 'Hold a tag to your phone';
    line = wipe ? 'You’ll be asked before anything is removed.' : why === 'agreed' ? 'It will be replaced straight away.' : `Keep it still until this says it’s done. ${fits(size)}.`;
    actions = [cancel()];
  } else if (step === 'writing') {
    look = 'live'; title = why === 'hold' ? 'Hold the tag to your phone' : 'Keep it still'; line = why === 'hold' ? 'It will be written without being read first.' : 'Writing now.'; actions = [cancel()];
  } else if (step === 'original') {
    right = original.records; look = 'warn'; title = 'That’s the original'; line = 'Take it away and hold the new tag to your phone instead.'; actions = [cancel()];
  } else if (step === 'occupied') {
    right = target.records; look = 'warn'; title = wipe ? 'Wipe this tag?' : 'Replace what’s on this tag?';
    line = [h('b', { class: 'clip' }, soft(titleOf(target.records))), wipe ? 'This will be gone for good.' : 'It will be gone for good.'];
    actions = [button(wipe ? 'Wipe it' : 'Replace it', () => job.replace(), 'main'), button('Use another tag', () => job.again())];
  } else if (step === 'unreadable') {
    look = 'warn'; title = 'That one can’t be read'; line = 'Try holding it still. A tag that was cut off half way can still be written over. Bank cards and most door fobs can’t.';
    actions = [button('Write over it anyway', () => job.anyway(), 'main'), cancel()];
  } else if (step === 'failed') {
    look = 'warn'; [title, line] = FAILED[why]; if (typeof line === 'function') line = line(size); actions = [cancel('Stop')];
  } else {
    right = records; look = 'done';
    title = step === 'already' ? (wipe ? 'This tag is already empty' : 'This tag already has that on it') : wipe ? 'Wiped' : 'Written';
    line = step === 'already' ? 'Nothing needed changing.' : checked ? (wipe ? 'Read back, and it’s empty.' : 'Read back, and it matches.') : 'To check it, lift the tag away and hold it to your phone once more.';
    actions = [button('Finish', closeJob, 'main'), button(wipe ? 'Wipe another' : 'Write another', () => job.again()),
      !wipe && radio.canLock && (checked || step === 'already') && button('Lock it', () => startLock(target))].filter(Boolean);
  }
  fillJob(h('div', { class: 'pair ' + look }, !wipe && art(records), !wipe && h('span', { class: 'arrow', html: icon(look === 'done' ? 'tick' : 'back') }), art(right)),
    title, line, actions);
}
$('job').onclose = endJob;

/* ---------- the page ---------- */

const TABS = { read: 'Read', write: 'Write', saved: 'Saved' }, SCREENS = { read: readScreen, write: writeScreen, saved: savedScreen };

function draw(top) {
  $('view').replaceChildren(...SCREENS[tab]().flat().filter(Boolean));
  $('tabs').replaceChildren(...Object.entries(TABS).map(([k, name]) => h('button', {
    type: 'button', 'aria-current': k === tab ? 'page' : null, onclick: () => { if (k === tab) { if (k === 'read') { seen = null; trouble = false; } openId = adding = null; } show(k); }
  }, h('span', { html: icon(k) }), name)));
  if (top) scrollTo(0, 0);
}
function show(name) { $('toast').classList.remove('on'); tab = name; draw(true); }

let toastTimer;
function toast(message, action) {
  $('toast').replaceChildren(message, ...(action ? [button(action[0], () => { $('toast').classList.remove('on'); action[1](); })] : []));
  $('toast').classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('on'), action ? 7000 : 3000);
}

$('home').innerHTML = icon('back');
draw();
radio.startIfAllowed();
