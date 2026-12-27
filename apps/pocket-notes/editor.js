// The note editor: shows the formatting, hands back Markdown.
import {
  EditorState, Plugin, TextSelection, EditorView, Decoration, DecorationSet, Slice, canSplit, baseKeymap, toggleMark, setBlockType, wrapIn, lift,
  history, undo, redo, undoDepth, redoDepth, inputRules, InputRule, wrappingInputRule, textblockTypeInputRule, keymap, wrapInList, splitListItem, liftListItem, sinkListItem
} from './vendor/editor.mjs';
import { schema as S, parse, serialize, TAG } from './md.js';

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
const needsEnd = doc => [N.horizontal_rule, N.code_block, N.blockquote].includes(doc.lastChild.type);
const withEnd = doc => (needsEnd(doc) ? doc.copy(doc.content.addToEnd(N.paragraph.create())) : doc);

class Item {
  constructor(node, view, getPos) {
    this.dom = document.createElement('li'); this.type = node.type; this.task = node.attrs.checked !== null;
    if (!this.task) { this.contentDOM = this.dom; return; }
    this.box = document.createElement('input'); this.box.type = 'checkbox'; this.box.contentEditable = 'false'; this.box.setAttribute('aria-label', 'Done');
    this.box.onmousedown = e => e.preventDefault();   // ticking a box shouldn't bring up the keyboard
    this.box.onclick = e => { e.preventDefault(); if (view.editable) setTimeout(() => view.dispatch(view.state.tr.setNodeMarkup(getPos(), null, { checked: !view.state.doc.nodeAt(getPos()).attrs.checked }))); };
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

export function createEditor(mount, { change, moved, placeholder }) {
  let text = '', saved = '', editable = true, late = 0, slow = false;
  const plugins = [
    rules, history(),
    keymap({
      'Mod-z': undo, 'Shift-Mod-z': redo, 'Mod-y': redo, 'Mod-b': toggleMark(M.strong), 'Mod-i': toggleMark(M.em), 'Mod-e': toggleMark(M.code), 'Shift-Mod-x': toggleMark(M.strike),
      'Mod-Alt-1': toggleHeading(1), 'Mod-Alt-2': toggleHeading(2), 'Shift-Mod-7': toggleList('ol'), 'Shift-Mod-8': toggleList('ul'), 'Shift-Mod-9': toggleList('task'),
      Enter: newItem, 'Shift-Enter': lineBreak, Backspace: unformat, Tab: sinkListItem(N.list_item), 'Shift-Tab': liftListItem(N.list_item)
    }),
    keymap(baseKeymap), tagPlugin,
    new Plugin({
      appendTransaction: (trs, old, state) => (trs.some(t => t.docChanged) && needsEnd(state.doc) ? state.tr.insert(state.doc.content.size, N.paragraph.create()).setMeta('addToHistory', false) : null),
      props: { decorations: s => (s.doc.childCount === 1 && s.doc.firstChild.type === N.paragraph && !s.doc.firstChild.content.size ? DecorationSet.create(s.doc, [Decoration.node(0, 2, { class: 'empty', 'data-hint': placeholder })]) : null) }
    })
  ];
  const fresh = t => EditorState.create({ doc: withEnd(parse(t)), plugins });
  const flush = () => { clearTimeout(late); late = 0; const t0 = performance.now(), t = serialize(view.state.doc); slow = performance.now() - t0 > 8; if (t !== saved) { saved = text = t; change(t); } };
  const view = new EditorView({ mount }, {
    state: fresh(''), editable: () => editable, nodeViews: { list_item: (n, v, p) => new Item(n, v, p) },
    attributes: () => ({ role: 'textbox', 'aria-multiline': 'true', 'aria-label': 'Note text', 'aria-readonly': String(!editable), autocapitalize: 'sentences', spellcheck: 'true' }),
    clipboardTextParser: t => { const d = parse(t.replace(/\r\n?/g, '\n')); return Slice.maxOpen(d.content); },
    handleClick: (v, pos, e) => { const a = e.target.closest?.('a[href]'); if (!a || (v.editable && !e.ctrlKey && !e.metaKey)) return false; window.open(a.href, '_blank', 'noopener'); return true; },
    dispatchTransaction(tr) {
      view.updateState(view.state.apply(tr));
      if (tr.docChanged && !tr.getMeta('outside')) { if (!slow) flush(); else if (!late) late = setTimeout(flush, 400); }
      moved?.();
    }
  });
  // Links would open on tap by themselves; let the cursor go in instead, and the bar above offers to open them.
  view.dom.addEventListener('click', e => { if (e.target.closest('a')) e.preventDefault(); });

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
    typing: () => typing(view.state),
    setTag(word) { const t = typing(view.state); if (t) view.dispatch(view.state.tr.insertText(word + ' ', t.from, t.to).scrollIntoView()); view.focus(); },
    link: () => linkAt(view.state),
    picked: () => { const { from, to } = view.state.selection; return view.state.doc.textBetween(from, to, ' ', ' '); },
    setLink(href, label) {
      const at = linkAt(view.state), { from, to, empty } = view.state.selection, tr = view.state.tr;
      if (at) { tr.removeMark(at.from, at.to, M.link); if (href) tr.addMark(at.from, at.to, M.link.create({ href })); }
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
