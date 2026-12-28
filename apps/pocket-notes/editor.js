// The note editor: shows the formatting, hands back Markdown.
import {
  EditorState, Plugin, TextSelection, EditorView, Decoration, DecorationSet, Slice, canSplit, baseKeymap, toggleMark, setBlockType, wrapIn, lift,
  history, undo, redo, undoDepth, redoDepth, inputRules, InputRule, wrappingInputRule, textblockTypeInputRule, keymap, wrapInList, splitListItem, liftListItem, sinkListItem
} from './vendor/editor.mjs';
import { schema as S, parse, serialize, TAG, PLAIN, para, hitsIn } from './md.js';
import { face, videoId } from './cards.js';
import { soundLength, clock } from './voice.js';

const { nodes: N, marks: M } = S;

/* ---- where the cursor is ---- */

const above = (state, test) => { const { $from } = state.selection; for (let d = $from.depth; d > 0; d--) if (test($from.node(d))) return { node: $from.node(d), pos: $from.before(d) }; return null; };
const isList = n => n.type === N.bullet_list || n.type === N.ordered_list;
const kindOf = list => (list.type === N.ordered_list ? 'ol' : list.firstChild.attrs.checked !== null ? 'task' : 'ul');
const listKind = state => { const l = above(state, isList); return l && kindOf(l.node); };
const linkAt = state => {
  const { $from, empty, to } = state.selection, mark = M.link.isInSet($from.marks()) || M.link.isInSet($from.nodeAfter?.marks || []);
  if (!mark || (!empty && !state.doc.rangeHasMark($from.pos, to, M.link))) return null;
  let i = Math.min($from.index(), $from.parent.childCount - 1);
  if (!mark.isInSet($from.parent.child(i).marks) && i > 0) i--;
  let a = i, b = i + 1; const p = $from.parent;
  while (a > 0 && mark.isInSet(p.child(a - 1).marks)) a--;
  while (b < p.childCount && mark.isInSet(p.child(b).marks)) b++;
  let from = $from.start(), k = 0; for (; k < a; k++) from += p.child(k).nodeSize;
  let end = from; for (; k < b; k++) end += p.child(k).nodeSize;
  return { href: mark.attrs.href, from, to: end };
};

/* ---- commands ---- */

// Lines typed one under another share a paragraph. Before making some of them a heading or a list, give each its own.
function ownLines(state, all) {
  const { from, to } = state.selection, cuts = [];
  state.doc.nodesBetween(from, to, (n, pos) => {
    if (n.type !== N.paragraph) return;
    let before = -1, after = -1;
    n.forEach((c, off) => {
      if (c.type !== N.hard_break) return;
      const at = pos + 1 + off;
      if (at < from) before = at; else if (at >= to) { if (after < 0) after = at; } else if (all) cuts.push(at);
    });
    cuts.push(...[before, after].filter(x => x >= 0));
    return false;
  });
  const tr = state.tr;
  for (const at of cuts.sort((a, b) => b - a)) {
    const last = !state.doc.resolve(at + 1).nodeAfter;   // browsers leave a spare break at the end of a line
    tr.delete(at, at + 1); if (!last && canSplit(tr.doc, at)) tr.split(at);
  }
  return tr;
}
const lined = (cmd, all = true) => (state, dispatch, view) => {
  const tr = ownLines(state, all);
  if (!tr.docChanged) return cmd(state, dispatch, view);
  const next = state.apply(tr);
  return cmd(next, dispatch && (t => { t.steps.forEach(s => tr.step(s)); tr.setSelection(TextSelection.create(tr.doc, t.selection.from, t.selection.to)); dispatch(tr); }), view);
};
function marked(tr, on) {
  const { from, to } = tr.selection;
  tr.doc.nodesBetween(from, to, (n, pos) => { if (n.type === N.list_item && (n.attrs.checked !== null) !== on) tr.setNodeMarkup(pos, null, { checked: on ? false : null }); });
  return tr;
}
const toggleList = kind => (state, dispatch, view) => {
  const list = above(state, isList), type = kind === 'ol' ? N.ordered_list : N.bullet_list;
  if (list && kindOf(list.node) === kind) return liftListItem(N.list_item)(state, dispatch, view);
  if (list) {
    if (dispatch) {
      const tr = state.tr.setNodeMarkup(list.pos, type);
      list.node.forEach((item, off) => tr.setNodeMarkup(list.pos + 1 + off, null, { checked: kind === 'task' ? item.attrs.checked ?? false : null }));
      dispatch(tr);
    }
    return true;
  }
  return lined(wrapInList(type))(state, dispatch && (tr => dispatch(marked(tr, kind === 'task'))), view);
};
const toggleHeading = level => (state, dispatch, view) => {
  const h = state.selection.$from.parent;
  if (h.type === N.heading && h.attrs.level === level) return setBlockType(N.paragraph)(state, dispatch, view);
  // A heading made from a list item comes out of the list.
  for (let i = 0; view && dispatch && i < 9 && above(view.state, isList); i++) if (!liftListItem(N.list_item)(view.state, dispatch, view)) break;
  return lined(setBlockType(N.heading, { level }))(view ? view.state : state, dispatch, view);
};
const toggleQuote = (state, dispatch, view) => {
  const q = above(state, n => n.type === N.blockquote);
  if (!q) return wrapIn(N.blockquote)(state, dispatch, view);
  if (dispatch) {
    const tr = state.tr.replaceWith(q.pos, q.pos + q.node.nodeSize, q.node.content);
    dispatch(tr.setSelection(TextSelection.between(tr.doc.resolve(state.selection.from - 1), tr.doc.resolve(state.selection.to - 1))).scrollIntoView());
  }
  return true;
};
const toggleCode = (state, dispatch, view) => setBlockType(state.selection.$from.parent.type === N.code_block ? N.paragraph : N.code_block)(state, dispatch, view);
const addRule = (state, dispatch) => {
  const { $to } = state.selection;
  if ($to.depth !== 1) return false;
  if (dispatch) {
    const at = $to.after(1), tr = state.tr.insert(at, [N.horizontal_rule.create(), N.paragraph.create()]);
    dispatch(tr.setSelection(TextSelection.create(tr.doc, at + 2)).scrollIntoView());
  }
  return true;
};
const newItem = (state, dispatch) => { const item = above(state, n => n.type === N.list_item); return !!item && splitListItem(N.list_item, { checked: item.node.attrs.checked === null ? null : false })(state, dispatch); };
// Backspace at the start of a list item or heading takes the formatting off first.
const unformat = (state, dispatch, view) => {
  const { $from, empty } = state.selection;
  if (!empty || $from.parentOffset > 0) return false;
  if ($from.depth > 1 && $from.node(-1).type === N.list_item && $from.index(-1) === 0) return liftListItem(N.list_item)(state, dispatch, view);
  if ($from.parent.type === N.heading || $from.parent.type === N.code_block) return setBlockType(N.paragraph)(state, dispatch, view);
  if ($from.depth > 1 && $from.node(-1).type === N.blockquote && $from.index(-1) === 0) return lift(state, dispatch);
  return false;
};
const lineBreak = (state, dispatch) => {
  if (state.selection.$from.parent.type !== N.paragraph) return false;
  dispatch?.(state.tr.replaceSelectionWith(N.hard_break.create()).scrollIntoView()); return true;
};

/* ---- pictures and link cards ---- */

const isUrl = t => /^https?:\/\/[^\s<>]+$/i.test(t);
// Put nodes where the cursor is: in place of an empty line, or under the paragraph, list or quote it is in.
function place(state, nodes) {
  const { $from, $to } = state.selection, spare = $from.depth === 1 && $from.parent.type === N.paragraph && !$from.parent.content.size;
  const from = spare ? $from.before(1) : $to.depth ? $to.after(1) : $to.pos, tr = state.tr;
  if (spare) tr.replaceWith(from, $from.after(1), nodes); else tr.insert(from, nodes);
  const end = from + nodes.reduce((n, x) => n + x.nodeSize, 0), next = tr.doc.nodeAt(end);
  if (!next || next.type !== N.paragraph) tr.insert(end, N.paragraph.create());
  return tr.setSelection(TextSelection.create(tr.doc, end + 1)).scrollIntoView();
}
// Enter after an address on its own line turns that line into a card.
const enterCard = (state, dispatch) => {
  const { $from, empty } = state.selection; if (!empty || $from.depth !== 1 || $from.parent.type !== N.paragraph || $from.parentOffset < $from.parent.content.size) return false;
  let start = 0; $from.parent.forEach((n, off) => { if (n.type === N.hard_break) start = off + 1; });
  const t = $from.parent.textBetween(start, $from.parentOffset).trim(); if (!isUrl(t) || $from.nodeBefore?.marks.some(m => m.type !== M.link || m.attrs.title || m.attrs.href !== t)) return false;
  if (dispatch) {
    const tr = state.tr, card = N.card.create({ href: t });
    if (!start) tr.replaceWith($from.before(), $from.after(), [card, N.paragraph.create()]);
    else { tr.insert($from.after(), [card, N.paragraph.create()]); tr.delete($from.start() + start - 1, $from.end()); }
    const at = tr.mapping.map($from.after(), 1);
    dispatch(tr.setSelection(TextSelection.create(tr.doc, at - 1)).scrollIntoView());
  }
  return true;
};

let playing = null, rate = 1;   // one recording plays at a time
export const hush = () => playing?.pause();
const RATES = [1, 1.5, 2], svg = d => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${d}"/></svg>`,
  play = svg('M8 6.820v10.360c0 .790.870 1.270 1.540.840l8.140-5.180a1 1 0 000-1.690L9.540 5.980A.998.998 0 008 6.820z'), pause = svg('M8 19c1.100 0 2-.900 2-2V7c0-1.100-.900-2-2-2s-2 .900-2 2v10c0 1.100.900 2 2 2zm6-12v10c0 1.100.900 2 2 2s2-.900 2-2V7c0-1.100-.900-2-2-2s-2 .900-2 2z'),
  dots = svg('M12 8a2 2 0 100-4 2 2 0 000 4zm0 2a2 2 0 100 4 2 2 0 000-4zm0 6a2 2 0 100 4 2 2 0 000-4z');

class Solo {
  constructor(node, view, getPos, ui) {
    this.node = node; this.ui = ui; this.dom = document.createElement(node.type === N.card ? 'div' : 'figure'); this.dom.contentEditable = 'false'; this.dom.draggable = false;
    this.act = what => { const pos = getPos(); if (pos !== undefined) ui[what](this.node, pos); };
    this.draw();
  }
  draw() { this.dom.replaceChildren(); if (this.node.type === N.card) this.card(); else if (soundLength(this.node.attrs.id) !== null) this.sound(); else this.picture(); }
  picture() {
    const b = document.createElement('button'), img = new Image(), { id, caption } = this.node.attrs; b.type = 'button'; img.alt = caption || 'Picture'; b.append(img); b.onclick = () => this.act('openPicture');
    this.ui.picture(id).then(src => { if (src) img.src = src; else { this.dom.classList.add('lost'); b.replaceChildren('This picture is missing'); } });
    this.dom.append(b); if (caption) { const c = document.createElement('figcaption'); c.textContent = caption; this.dom.append(c); }
  }
  destroy() { this.audio?.pause(); }
  sound() {
    const { id, caption } = this.node.attrs, long = Math.max(1, soundLength(id)), el = (t, c, words) => { const x = document.createElement(t); x.className = c; if (words) x.textContent = words; return x; };
    this.audio?.pause(); this.dom.className = 'sound';
    const go = el('button', 'icon go'), body = el('div', 'track'), bar = el('input', ''), time = el('small', '', clock(long)), speed = el('button', 'speed', rate + 'x'), more = el('button', 'icon'), name = el('b', '', caption || 'Voice note');
    for (const b of [go, speed, more]) b.type = 'button'; go.innerHTML = play; go.setAttribute('aria-label', 'Play'); speed.setAttribute('aria-label', 'Speed'); more.setAttribute('aria-label', 'More for this recording'); more.innerHTML = dots;
    bar.type = 'range'; bar.min = 0; bar.max = long; bar.step = .1; bar.value = 0; bar.setAttribute('aria-label', 'Place in the recording');
    let a = null; const show = () => { bar.value = a?.currentTime || 0; time.textContent = clock(+bar.value) + ' / ' + clock(long); };
    const ready = async () => {
      if (a) return a; go.disabled = true; const src = await this.ui.sound(id); go.disabled = false; if (!src) { name.textContent = 'This recording is missing'; return null; }
      a = this.audio = new Audio(src); a.preservesPitch = true; a.ontimeupdate = show;
      a.onplay = () => { if (playing !== a) playing?.pause(); playing = a; go.innerHTML = pause; go.setAttribute('aria-label', 'Pause'); };
      a.onpause = () => { go.innerHTML = play; go.setAttribute('aria-label', 'Play'); }; a.onended = () => { a.currentTime = 0; show(); }; return a;
    };
    go.onclick = async () => { const x = await ready(); if (!x) return; if (x.paused) { x.playbackRate = rate; x.play().catch(() => { name.textContent = 'This device can’t play that recording'; }); } else x.pause(); };
    bar.oninput = async () => { const to = +bar.value, x = await ready(); if (x) x.currentTime = to; };
    speed.onclick = () => { rate = RATES[(RATES.indexOf(rate) + 1) % RATES.length]; speed.textContent = rate + 'x'; if (a) a.playbackRate = rate; };
    more.onclick = () => this.act('openSound'); body.append(name, bar, time); this.dom.append(go, body, speed, more);
  }
  card() {
    const { href, title } = this.node.attrs, f = face(href), id = videoId(href), a = document.createElement('a'), tile = document.createElement('span'), t = document.createElement('b'), s = document.createElement('small'), more = document.createElement('button');
    this.dom.className = 'lcard'; a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer'; tile.className = 'tile'; tile.textContent = f.letter; tile.style.setProperty('--hue', f.hue); tile.setAttribute('aria-hidden', 'true');
    const words = document.createElement('span'); const own = this.ui.named(href); t.textContent = title || own || f.site; s.textContent = own ? 'A note' : title ? f.site : f.path || f.site; if (own) tile.textContent = own[0].toUpperCase(); words.append(t, s); a.append(tile, words);
    more.type = 'button'; more.className = 'icon'; more.innerHTML = dots; more.setAttribute('aria-label', 'Change this link'); more.onclick = () => this.act('openCard');
    this.dom.append(a, more);
    if (!id) return;
    const now = this.node;
    this.ui.video(id, !title).then(v => {
      if (this.node !== now) return;
      if (v.src) { const img = new Image(); img.alt = ''; img.src = v.src; tile.classList.add('video'); tile.replaceChildren(img); }
      if (v.title && !title) this.ui.name(this, v.title);
    });
  }
  update(node) { if (node.type !== this.node.type) return false; const same = node.sameMarkup(this.node); this.node = node; if (!same) { this.dom.classList.remove('lost'); this.draw(); } return true; }
  stopEvent() { return true; }
  ignoreMutation() { return true; }
}

/* ---- tidying checklists ---- */

const taskLists = doc => { const out = []; doc.descendants((n, pos) => { if (n.type === N.bullet_list && n.childCount && n.firstChild.attrs.checked !== null) out.push({ node: n, pos }); return !n.isTextblock; }); return out; };
/** Ticked items after the rest, in every checklist. Inner lists are done first, since they sit inside the outer ones. */
function sinkAll(tr) {
  for (const { pos } of taskLists(tr.doc).reverse()) {
    const list = tr.doc.nodeAt(pos), items = []; list.forEach(i => items.push(i));
    const sorted = [...items.filter(i => !i.attrs.checked), ...items.filter(i => i.attrs.checked)];
    if (sorted.some((x, i) => x !== items[i])) tr.replaceWith(pos + 1, pos + 1 + list.content.size, sorted);
  }
  return tr;
}
/** Tick or untick the item at `pos`, then move just that one so the cursor and everything else stay put. */
function tick(state, pos, sink) {
  const item = state.doc.nodeAt(pos), checked = !item.attrs.checked, tr = state.tr.setNodeMarkup(pos, null, { checked }); if (!sink) return tr;
  const $p = tr.doc.resolve(pos), list = $p.parent, start = $p.start(), i = $p.index(); let to = 0, j = 0;
  list.forEach((n, off, k) => { if (k !== i && !n.attrs.checked) j = off + n.nodeSize; }); to = start + j;   // just after the last one still to do
  if (to === pos || to === pos + item.nodeSize) return tr;
  const moved = tr.doc.nodeAt(pos); tr.delete(pos, pos + moved.nodeSize); return tr.insert(to > pos ? to - moved.nodeSize : to, moved);
}

/* ---- typing shortcuts ---- */

const markRule = (re, type, wide) => new InputRule(re, (state, m, start, end) => {
  const inner = m[1], at = start + m[0].length - inner.length - wide * 2, close = at + wide + inner.length;
  if (state.doc.rangeHasMark(at, end, M.code)) return null;
  const tr = state.tr; if (end > close) tr.delete(close, end);
  return tr.delete(at, at + wide).addMark(at, at + inner.length, type.create()).removeStoredMark(type);
});
const rules = inputRules({ rules: [
  new InputRule(/^\s*(?:[-*]\s)?\[([ xX]?)\]\s$/, (state, m, start, end) => {
    const checked = /x/i.test(m[1]), item = above(state, n => n.type === N.list_item);
    if (item) return state.tr.delete(start, end).setNodeMarkup(item.pos, null, { checked });
    let out = null; const cut = state.apply(state.tr.delete(start, end));
    wrapInList(N.bullet_list)(cut, t => { out = state.tr.delete(start, end); t.steps.forEach(s => out.step(s)); });
    if (out) out.doc.nodesBetween(out.selection.from, out.selection.to, (n, pos) => { if (n.type === N.list_item) out.setNodeMarkup(pos, null, { checked }); });
    return out;
  }),
  wrappingInputRule(/^\s*([-+*])\s$/, N.bullet_list),
  wrappingInputRule(/^(\d+)\.\s$/, N.ordered_list, m => ({ order: +m[1] }), (m, n) => n.childCount + n.attrs.order === +m[1]),
  wrappingInputRule(/^\s*>\s$/, N.blockquote),
  textblockTypeInputRule(/^(#{1,6})\s$/, N.heading, m => ({ level: m[1].length })),
  textblockTypeInputRule(/^```$/, N.code_block),
  new InputRule(/^(?:---|\*\*\*)$/, (state, m, start, end) => { const { $from } = state.selection; return $from.depth === 1 && $from.parent.type === N.paragraph ? state.tr.replaceWith($from.before(), $from.after(), [N.horizontal_rule.create(), N.paragraph.create()]) : null; }),
  markRule(/(?:^|[^*])\*\*([^*\s](?:[^*]*[^*\s])?)\*\*$/, M.strong, 2),
  markRule(/(?:^|[^*\w])\*([^*\s](?:[^*]*[^*\s])?)\*$/, M.em, 1),
  markRule(/(?:^|[^_\w])_([^_\s](?:[^_]*[^_\s])?)_$/, M.em, 1),
  markRule(/~~([^~\s](?:[^~]*[^~\s])?)~~$/, M.strike, 2),
  markRule(/`([^`]+)`$/, M.code, 1),
  new InputRule(/(https?:\/\/[^\s<>]*[^\s<>.,;:!?'")])\s$/i, (state, m, start, end) => (state.doc.rangeHasMark(start, end, M.link) || M.code.isInSet(state.selection.$from.marks()) ? null
    : state.tr.addMark(start, start + m[1].length, M.link.create({ href: m[1] })).insertText(' ', end)))
] });

/* ---- the editor ---- */

function tagMarks(doc) {
  const out = [];
  doc.descendants((n, pos, parent) => {
    if (n.type === N.code_block) return false;
    if (n.isText && !n.marks.some(m => m.type === M.code || m.type === M.link)) for (const m of n.text.matchAll(TAG)) out.push(Decoration.inline(pos + m.index, pos + m.index + m[0].length, { class: 'tag' }));
  });
  return DecorationSet.create(doc, out);
}
const tagPlugin = new Plugin({
  state: { init: (_, s) => tagMarks(s.doc), apply: (tr, old) => (tr.docChanged ? tagMarks(tr.doc) : old) },
  props: { decorations(s) { return this.getState(s); } }
});
// The tag being typed, up to the cursor, or null.
const typing = state => {
  const { $from, empty } = state.selection; if (!empty || $from.parent.type === N.code_block) return null;
  const m = /(?:^|[^\p{L}\p{N}_/&#])#([\p{L}\p{N}_-]*)$/u.exec($from.parent.textBetween(0, $from.parentOffset, '\n', '\n'));
  return m && { word: m[1], from: $from.pos - m[1].length, to: $from.pos };
};

// After a quote, code or line at the very end there must be somewhere to tap and carry on. An empty line isn't saved.
const needsEnd = doc => [N.horizontal_rule, N.code_block, N.blockquote, N.picture, N.card].includes(doc.lastChild.type);
const withEnd = doc => (needsEnd(doc) ? doc.copy(doc.content.addToEnd(N.paragraph.create())) : doc);

class Item {
  constructor(node, view, getPos, sinks) {
    this.dom = document.createElement('li'); this.type = node.type; this.task = node.attrs.checked !== null;
    if (!this.task) { this.contentDOM = this.dom; return; }
    this.box = document.createElement('input'); this.box.type = 'checkbox'; this.box.contentEditable = 'false'; this.box.setAttribute('aria-label', 'Done');
    this.box.onmousedown = e => e.preventDefault();   // ticking a box shouldn't bring up the keyboard
    this.box.onclick = e => { e.preventDefault(); if (view.editable) setTimeout(() => view.dispatch(tick(view.state, getPos(), sinks()))); };
    this.contentDOM = document.createElement('div'); this.dom.append(this.box, this.contentDOM);
    this.update(node);
  }
  update(node) {
    if (node.type !== this.type || (node.attrs.checked !== null) !== this.task) return false;
    if (this.task) { this.dom.dataset.checked = node.attrs.checked; this.box.checked = node.attrs.checked; }
    return true;
  }
  stopEvent(e) { return e.target === this.box; }
  ignoreMutation(m) { return m.type !== 'selection' && !this.contentDOM.contains(m.target); }
}

// The first line is the note's title, so it looks like one, unless it is a heading already or as long as a paragraph.
const titlePlugin = new Plugin({ props: { decorations(s) {
  const p = s.doc.firstChild; if (p.type !== N.paragraph) return null;
  let end = 0; for (let i = 0; i < p.childCount && p.child(i).type !== N.hard_break; i++) end += p.child(i).nodeSize;
  if (end > 80 || (!end && s.doc.childCount > 1)) return null;
  return DecorationSet.create(s.doc, end === p.content.size ? [Decoration.node(0, p.nodeSize, { class: 'title' })] : end ? [Decoration.inline(1, 1 + end, { class: 'title' })] : []);
} } });

/* Words found by a search, marked in the note. */
const findPlugin = new Plugin({
  state: {
    init: () => ({ words: [], hits: [], at: 0 }),
    apply(tr, was) {
      const ask = tr.getMeta(findPlugin); if (!ask && !(tr.docChanged && was.words.length)) return was;
      const words = ask?.words || was.words, hits = [];
      if (words.length) tr.doc.descendants((n, pos) => { if (!n.isTextblock) return; for (const [a, b] of hitsIn(n.textBetween(0, n.content.size, '\n', '\n'), words)) hits.push([pos + 1 + a, pos + 1 + b]); return false; });
      const at = hits.length ? ((ask?.at ?? was.at) % hits.length + hits.length) % hits.length : 0;
      return { words, hits, at };
    }
  },
  props: { decorations(s) { const f = findPlugin.getState(s); return f.hits.length ? DecorationSet.create(s.doc, f.hits.map(([a, b], i) => Decoration.inline(a, b, { class: i === f.at ? 'hit now' : 'hit' }))) : null; } }
});

export function createEditor(mount, { change, moved, placeholder, ui, files }) {
  let sink = false, text = '', saved = '', editable = true, late = 0, slow = false;
  const plugins = [
    rules, history(),
    keymap({
      'Mod-z': undo, 'Shift-Mod-z': redo, 'Mod-y': redo, 'Mod-b': toggleMark(M.strong), 'Mod-i': toggleMark(M.em), 'Mod-e': toggleMark(M.code), 'Shift-Mod-x': toggleMark(M.strike),
      'Mod-Alt-1': toggleHeading(1), 'Mod-Alt-2': toggleHeading(2), 'Shift-Mod-7': toggleList('ol'), 'Shift-Mod-8': toggleList('ul'), 'Shift-Mod-9': toggleList('task'),
      Enter: (...a) => enterCard(...a) || newItem(...a), 'Shift-Enter': lineBreak, Backspace: unformat, Tab: sinkListItem(N.list_item), 'Shift-Tab': liftListItem(N.list_item)
    }),
    keymap(baseKeymap), tagPlugin, titlePlugin, findPlugin,
    new Plugin({
      appendTransaction: (trs, old, state) => (trs.some(t => t.docChanged) && needsEnd(state.doc) ? state.tr.insert(state.doc.content.size, N.paragraph.create()).setMeta('addToHistory', false) : null),
      props: { decorations: s => (s.doc.childCount === 1 && s.doc.firstChild.type === N.paragraph && !s.doc.firstChild.content.size ? DecorationSet.create(s.doc, [Decoration.node(0, 2, { class: 'empty', 'data-hint': placeholder })]) : null) }
    })
  ];
  // The cursor starts in the first words, so a card at the top doesn't open looking selected.
  const fresh = t => { const doc = withEnd(parse(t)); let at = -1; doc.descendants((n, pos) => { if (at < 0 && n.isTextblock) at = pos + 1; return at < 0; }); return EditorState.create({ doc, plugins, selection: at < 0 ? undefined : TextSelection.create(doc, at) }); };
  const flush = () => { clearTimeout(late); late = 0; const t0 = performance.now(), t = serialize(view.state.doc); slow = performance.now() - t0 > 8; if (t !== saved) { saved = text = t; change(t); } };
  const pictures = data => [...(data?.files || [])].filter(f => f.type.startsWith('image/'));
  const hooks = { ...ui, name: (nv, title) => {   // a title found for a card that had none
    let at = -1; view.state.doc.forEach((n, off) => { if (n === nv.node) at = off; });
    if (at >= 0 && editable) view.dispatch(view.state.tr.setNodeMarkup(at, null, { ...nv.node.attrs, title }).setMeta('addToHistory', false));
  } };
  const view = new EditorView({ mount }, {
    state: fresh(''), editable: () => editable, nodeViews: { list_item: (n, v, p) => new Item(n, v, p, () => sink), picture: (n, v, p) => new Solo(n, v, p, hooks), card: (n, v, p) => new Solo(n, v, p, hooks) },
    attributes: () => ({ role: 'textbox', 'aria-multiline': 'true', 'aria-label': 'Note text', 'aria-readonly': String(!editable), autocapitalize: 'sentences', spellcheck: 'true' }),
    clipboardTextParser: (t, $at) => {
      t = t.replace(/\r\n?/g, '\n'); const line = $at.depth === 1 && $at.parent.type === N.paragraph && !$at.parent.content.size;
      return Slice.maxOpen(parse(t, line && isUrl(t.trim())).content);
    },
    handlePaste: (v, e) => { const f = pictures(e.clipboardData); if (!f.length || !v.editable || e.clipboardData.getData('text/plain')) return false; files(f); return true; },
    handleDrop: (v, e) => {
      const f = pictures(e.dataTransfer); if (!f.length || !v.editable) return false;
      const at = v.posAtCoords({ left: e.clientX, top: e.clientY }); if (at) v.dispatch(v.state.tr.setSelection(TextSelection.near(v.state.doc.resolve(at.pos))));
      e.preventDefault(); files(f); return true;
    },
    handleClick: (v, pos, e) => { const a = e.target.closest?.('a[href]'); if (!a || (v.editable && !e.ctrlKey && !e.metaKey)) return false; ui.visit(a.href); return true; },
    dispatchTransaction(tr) {
      view.updateState(view.state.apply(tr));
      if (tr.docChanged && !tr.getMeta('outside')) { if (!slow) flush(); else if (!late) late = setTimeout(flush, 400); }
      moved?.();
    }
  });
  // Links would open on tap by themselves; let the cursor go in instead, and the bar above offers to open them.
  view.dom.addEventListener('click', e => { if (e.target.closest('a') && !e.target.closest('.lcard')) e.preventDefault(); });

  const run = cmd => { cmd(view.state, view.dispatch, view); view.focus(); };
  const has = type => { const { from, to, empty, $from } = view.state.selection; return !!(empty ? type.isInSet(view.state.storedMarks || $from.marks()) : view.state.doc.rangeHasMark(from, to, type)); };
  const inBlock = (type, attrs) => view.state.selection.$from.parent.hasMarkup(type, attrs);
  const inList = () => !!above(view.state, n => n.type === N.list_item);

  return {
    view, flush,
    /** Show a note. `other` means a different note, so undo starts afresh. */
    set(t, other) {
      if (late) flush();
      if (!other && t === text) return;
      text = t;
      if (other) { view.updateState(fresh(t)); saved = serialize(view.state.doc); return moved?.(); }
      // The same note changed on the other device: replace just the part that differs, so the cursor stays put.
      const doc = withEnd(parse(t)), now = view.state.doc, start = now.content.findDiffStart(doc.content);
      if (start !== null) {
        let { a, b } = now.content.findDiffEnd(doc.content); const over = start - Math.min(a, b); if (over > 0) { a += over; b += over; }
        const mark = tr => view.dispatch(tr.setMeta('addToHistory', false).setMeta('outside', true));
        try { const tr = view.state.tr.replace(start, a, doc.slice(start, b)); tr.doc.check(); if (!tr.doc.eq(doc)) throw 0; mark(tr); }
        catch { mark(view.state.tr.replaceWith(0, now.content.size, doc.content)); }
      }
      saved = serialize(view.state.doc);
    },
    lock(on) { if (editable === !on) return; editable = !on; view.setProps({ editable: () => editable }); },
    focus() { view.focus(); },
    sink(on) { sink = on; },
    addPictures(ids) { view.dispatch(place(view.state, ids.map(id => N.picture.create({ id })))); },
    /** Put plain words straight under the picture at `pos`. */
    addWords(pos, words) { const n = view.state.doc.nodeAt(pos), add = para(words); if (n && add.length) view.dispatch(view.state.tr.insert(pos + n.nodeSize, add)); },
    /** Change the picture or card at `pos`, or take it out. */
    swap(pos, attrs) { const n = view.state.doc.nodeAt(pos), tr = view.state.tr; if (n?.type.spec.group === 'solo') view.dispatch(attrs ? tr.setNodeMarkup(pos, null, { ...n.attrs, ...attrs }) : tr.delete(pos, pos + n.nodeSize)); },
    unCard(pos) { const { href, title } = view.state.doc.nodeAt(pos).attrs; view.dispatch(view.state.tr.replaceWith(pos, pos + 1, N.paragraph.create(null, S.text(title || href, [M.link.create({ href, title: PLAIN })])))); },
    /** Is the link at the cursor the only thing in its paragraph? */
    alone() { const at = linkAt(view.state), { $from } = view.state.selection; return !!at && $from.depth === 1 && /^https?:/i.test(at.href) && at.from === $from.start() && at.to === $from.end(); },
    asCard() { const { $from } = view.state.selection, { href } = linkAt(view.state), t = $from.parent.textContent; view.dispatch(view.state.tr.replaceWith($from.before(), $from.after(), N.card.create({ href, title: t === href ? '' : t }))); },
    sinkNow() { const tr = sinkAll(view.state.tr); if (tr.docChanged) view.dispatch(tr); },
    untickAll() { const tr = view.state.tr; view.state.doc.descendants((n, pos) => { if (n.type === N.list_item && n.attrs.checked) tr.setNodeMarkup(pos, null, { checked: false }); }); if (tr.docChanged) view.dispatch(tr); },
    /** Take out ticked items, but keep any with something still to do inside. */
    dropTicked() {
      const cuts = [], todo = i => { let t = false; i.descendants(n => { if (n.type === N.list_item && n.attrs.checked === false) t = true; }); return t; };
      view.state.doc.descendants((n, pos) => {
        if (n.type !== N.bullet_list && n.type !== N.ordered_list) return !n.isTextblock;
        const gone = []; n.forEach((i, off) => { if (i.attrs.checked && !todo(i)) gone.push([pos + 1 + off, pos + 1 + off + i.nodeSize]); });
        if (gone.length === n.childCount) { cuts.push([pos, pos + n.nodeSize]); return false; } cuts.push(...gone);
      });
      const tr = view.state.tr, done = [];
      for (const [a, b] of cuts.sort((x, y) => y[0] - x[0] || y[1] - x[1])) done.push([a, b]);
      // An item inside one that is going anyway is skipped.
      for (const [a, b] of done.filter(([a, b]) => !done.some(([c, d]) => (c < a && d >= b) || (c <= a && d > b)))) tr.delete(a, b);
      if (!tr.doc.childCount) tr.insert(0, N.paragraph.create());
      if (tr.docChanged) view.dispatch(tr.scrollIntoView());
    },
    /** Mark these words, or none. Gives back how many there are and which one is current. */
    find(words, at = 0) {
      view.dispatch(view.state.tr.setMeta(findPlugin, { words, at })); const f = findPlugin.getState(view.state);
      if (f.hits.length) view.dom.querySelector('.hit.now')?.scrollIntoView({ block: 'center' });
      return { count: f.hits.length, at: f.at };
    },
    typing: () => typing(view.state),
    setTag(word) { const t = typing(view.state); if (t) view.dispatch(view.state.tr.insertText(word + ' ', t.from, t.to).scrollIntoView()); view.focus(); },
    link: () => linkAt(view.state),
    picked: () => { const { from, to } = view.state.selection; return view.state.doc.textBetween(from, to, ' ', ' '); },
    setLink(href, label) {
      const at = linkAt(view.state), { from, to, empty } = view.state.selection, tr = view.state.tr;
      if (at) { tr.removeMark(at.from, at.to, M.link); if (href) tr.addMark(at.from, at.to, M.link.create({ href })); }
      else if (href && empty && /^https?:/i.test(href) && view.state.selection.$from.depth === 1 && view.state.selection.$from.parent.type === N.paragraph && !view.state.selection.$from.parent.content.size) { view.dispatch(place(view.state, [N.card.create({ href, title: label === href ? '' : label || '' })])); return view.focus(); }
      else if (href && empty) tr.replaceSelectionWith(S.text(label || href, [M.link.create({ href })]), false);
      else if (href) tr.addMark(from, to, M.link.create({ href }));
      tr.removeStoredMark(M.link); view.dispatch(tr); view.focus();
    },
    // name: [run, is it on, can it be used]
    tools: {
      undo: [() => run(undo), null, () => undoDepth(view.state) > 0],
      redo: [() => run(redo), null, () => redoDepth(view.state) > 0],
      h1: [() => run(toggleHeading(1)), () => inBlock(N.heading, { level: 1 })],
      h2: [() => run(toggleHeading(2)), () => inBlock(N.heading, { level: 2 })],
      bold: [() => run(toggleMark(M.strong)), () => has(M.strong)],
      italic: [() => run(toggleMark(M.em)), () => has(M.em)],
      strike: [() => run(toggleMark(M.strike)), () => has(M.strike)],
      task: [() => run(toggleList('task')), () => listKind(view.state) === 'task'],
      ul: [() => run(toggleList('ul')), () => listKind(view.state) === 'ul'],
      ol: [() => run(toggleList('ol')), () => listKind(view.state) === 'ol'],
      outdent: [() => run(liftListItem(N.list_item)), null, inList],
      indent: [() => run(sinkListItem(N.list_item)), null, () => sinkListItem(N.list_item)(view.state)],
      tag: [() => { if (!typing(view.state)) { const { $from } = view.state.selection, prev = $from.parent.textBetween(0, $from.parentOffset, '\n', '\n').slice(-1); view.dispatch(view.state.tr.insertText((prev && !/\s/.test(prev) ? ' ' : '') + '#').scrollIntoView()); } view.focus(); }, () => !!typing(view.state)],
      quote: [() => run(toggleQuote), () => !!above(view.state, n => n.type === N.blockquote)],
      code: [() => run(toggleMark(M.code)), () => has(M.code)],
      pre: [() => run(toggleCode), () => view.state.selection.$from.parent.type === N.code_block],
      rule: [() => run(addRule), null, () => addRule(view.state)]
    }
  };
}
