// Markdown in, Markdown out. Notes are stored as Markdown text; the editor works on the document made here.
// Whatever a note says must survive being opened and saved, so anything this can't show as formatting
// (tables, images, HTML) stays as the plain text it was. `npm test` in sources/pocket-notes checks that.
import { MarkdownIt, MarkdownParser, MarkdownSerializer, MarkdownSerializerState, Schema } from './vendor/editor.mjs';

const safe = href => /^(https?:|mailto:|tel:)/i.test(href);

export const schema = new Schema({
  nodes: {
    doc: { content: 'block+' },
    paragraph: { content: 'inline*', group: 'block', parseDOM: [{ tag: 'p' }], toDOM: () => ['p', 0] },
    blockquote: { content: 'block+', group: 'block', defining: true, parseDOM: [{ tag: 'blockquote' }], toDOM: () => ['blockquote', 0] },
    horizontal_rule: { group: 'block', parseDOM: [{ tag: 'hr' }], toDOM: () => ['hr'] },
    heading: {
      attrs: { level: { default: 1 } }, content: 'text*', group: 'block', defining: true,
      parseDOM: [1, 2, 3, 4, 5, 6].map(level => ({ tag: 'h' + level, attrs: { level } })), toDOM: n => ['h' + n.attrs.level, 0]
    },
    code_block: { content: 'text*', group: 'block', marks: '', code: true, defining: true, attrs: { params: { default: '' } }, parseDOM: [{ tag: 'pre', preserveWhitespace: 'full' }], toDOM: () => ['pre', ['code', 0]] },
    ordered_list: {
      content: 'list_item+', group: 'block', attrs: { order: { default: 1 }, tight: { default: true } },
      parseDOM: [{ tag: 'ol', getAttrs: d => ({ order: d.hasAttribute('start') ? +d.getAttribute('start') || 0 : 1 }) }], toDOM: n => ['ol', n.attrs.order === 1 ? {} : { start: n.attrs.order }, 0]
    },
    bullet_list: { content: 'list_item+', group: 'block', attrs: { tight: { default: true } }, parseDOM: [{ tag: 'ul' }], toDOM: () => ['ul', 0] },
    // checked: null for an ordinary item, true or false for one in a checklist
    list_item: {
      content: 'block+', defining: true, attrs: { checked: { default: null } },
      parseDOM: [{ tag: 'li', getAttrs: d => ({ checked: d.dataset.checked ? d.dataset.checked === 'true' : null }) }],
      toDOM: n => ['li', n.attrs.checked === null ? {} : { 'data-checked': String(n.attrs.checked) }, 0]
    },
    text: { group: 'inline' },
    hard_break: { inline: true, group: 'inline', selectable: false, linebreakReplacement: true, leafText: () => '\n', parseDOM: [{ tag: 'br' }], toDOM: () => ['br'] }
  },
  marks: {
    link: {
      attrs: { href: {}, title: { default: null } }, inclusive: false,
      parseDOM: [{ tag: 'a[href]', getAttrs: d => (safe(d.getAttribute('href')) ? { href: d.getAttribute('href'), title: d.getAttribute('title') } : false) }],
      toDOM: m => ['a', { ...(safe(m.attrs.href) && { href: m.attrs.href }), title: m.attrs.title, rel: 'noopener noreferrer', target: '_blank' }, 0]
    },
    em: { parseDOM: [{ tag: 'i' }, { tag: 'em' }, { style: 'font-style=italic' }], toDOM: () => ['em', 0] },
    strong: { parseDOM: [{ tag: 'strong' }, { tag: 'b', getAttrs: d => d.style.fontWeight !== 'normal' && null }, { style: 'font-weight', getAttrs: v => /^(bold(er)?|[6-9]\d\d)$/.test(v) && null }], toDOM: () => ['strong', 0] },
    strike: { parseDOM: [{ tag: 's' }, { tag: 'del' }, { tag: 'strike' }], toDOM: () => ['s', 0] },
    code: { code: true, parseDOM: [{ tag: 'code' }], toDOM: () => ['code', 0] }
  }
});

/* ---- reading ---- */

// Off: things the editor has no way to show, and old spellings that turn ordinary notes into something else.
const md = new MarkdownIt('default', { html: false, linkify: true, breaks: true }).disable(['table', 'image', 'code', 'lheading', 'reference', 'entity']);
md.linkify.set({ fuzzyLink: false, fuzzyEmail: false });
const BOX = /^\[([ xX])\](?:\s|$)/;
md.core.ruler.push('checklist', state => {
  const t = state.tokens;
  for (let i = 2; i < t.length; i++) {
    if (t[i].type !== 'inline' || t[i - 1].type !== 'paragraph_open' || t[i - 2].type !== 'list_item_open') continue;
    const hit = BOX.exec(t[i].content), first = t[i].children[0];
    if (!hit || first?.type !== 'text' || !BOX.test(first.content)) continue;
    t[i - 2].meta = { checked: hit[1] !== ' ' };
    first.content = first.content.replace(BOX, '');
  }
});
const tight = (tokens, i) => { while (++i < tokens.length) if (tokens[i].type !== 'list_item_open') return tokens[i].hidden; return true; };
const parser = new MarkdownParser(schema, md, {
  paragraph: { block: 'paragraph' }, blockquote: { block: 'blockquote' },
  list_item: { block: 'list_item', getAttrs: t => ({ checked: t.meta?.checked ?? null }) },
  bullet_list: { block: 'bullet_list', getAttrs: (_, ts, i) => ({ tight: tight(ts, i) }) },
  ordered_list: { block: 'ordered_list', getAttrs: (t, ts, i) => ({ order: +(t.attrGet('start') ?? 1), tight: tight(ts, i) }) },
  heading: { block: 'heading', getAttrs: t => ({ level: +t.tag.slice(1) }) },
  fence: { block: 'code_block', getAttrs: t => ({ params: t.info || '' }), noCloseToken: true },
  hr: { node: 'horizontal_rule' }, hardbreak: { node: 'hard_break' }, softbreak: { node: 'hard_break' },
  em: { mark: 'em' }, strong: { mark: 'strong' }, s: { mark: 'strike' }, code_inline: { mark: 'code', noCloseToken: true },
  link: { mark: 'link', getAttrs: t => ({ href: t.attrGet('href'), title: t.attrGet('title') || null }) }
});
export const parse = text => parser.parse(text);
export const tidyLink = s => {
  s = s.trim(); if (!s) return '';
  if (!/^[a-z][a-z\d+.-]*:/i.test(s)) s = (/^[^\s/@]+@[^\s/@]+\.\w+$/.test(s) ? 'mailto:' : 'https://') + s;
  return safe(s) ? md.normalizeLink(s) : '';
};

/* ---- writing ---- */

const SPECIAL = /[*~`[\]\\]|(?<!\w)_|_(?!\w)/;
function esc(str, lineStart) {
  str = str.replace(/[`*\\~[\]_]/g, (m, i) => (m === '_' && /\w/.test(str[i - 1] || '') && /\w/.test(str[i + 1] || '') ? m : '\\' + m))
    .replace(/<(?=[a-z][a-z\d+.-]*:|[^\s<>]+@)/gi, '\\<');
  if (lineStart) str = str.replace(/^(\s*)([-+>]|#{1,6}(?=\s|$))/, '$1\\$2').replace(/^(\s*\d{1,9})([.)])(?=\s|$)/, '$1\\$2');
  return str;
}
// Addresses stay clean, or go in <angle brackets> when they hold characters Markdown would read as formatting.
const URLS = /(https?:\/\/[^\s<>]*[^\s<>.,;:!?'")\]*_~`])/i;
const words = (str, lineStart, linked) => (linked ? esc(str, lineStart)
  : str.split(URLS).map((p, i) => (i % 2 ? (SPECIAL.test(p) ? `<${p}>` : p) : esc(p, lineStart && !i))).join(''));

const blank = n => !n || n.type.name === 'hard_break' || (n.isText && !n.text.trim());
const bare = (mark, parent, i) => {
  const n = parent.child(i), next = i + 1 < parent.childCount && parent.child(i + 1), prev = i > 0 && parent.child(i - 1);
  if (mark.attrs.title || n.text !== mark.attrs.href || n.marks.length !== 1 || !/^https?:/i.test(n.text)) return null;
  const clear = !SPECIAL.test(n.text) && (!prev || !prev.isText || /\s$/.test(prev.text)) && (!next || !next.isText || /^\s/.test(next.text)) && md.linkify.match(n.text)?.[0]?.raw === n.text;
  return clear ? ['', ''] : ['<', '>'];
};
const ticks = (n, side) => {
  const most = Math.max(0, ...(n.text.match(/`+/g) || []).map(t => t.length)), t = '`'.repeat(most + 1);
  return most ? (side < 0 ? t + ' ' : ' ' + t) : t;
};
const flank = s => ({ open: s, close: s, mixable: true, expelEnclosingWhitespace: true });
// Markdown only lets a list sit straight under a line of text if it starts with words (and from number 1).
const apart = (s, n) => { const f = n.firstChild; if (s.inTightList && ((f.attrs.checked === null && !f.textContent.trim()) || (n.attrs.order ?? 1) !== 1)) s.flushClose(2); };
const serializer = new MarkdownSerializer({
  paragraph(s, n) { s.renderInline(n); s.closeBlock(n); },
  heading(s, n) { s.write('#'.repeat(n.attrs.level) + ' '); s.renderInline(n, false); s.closeBlock(n); },
  blockquote(s, n) { s.wrapBlock('> ', null, n, () => s.renderContent(n)); },
  horizontal_rule(s, n) { s.write('---'); s.closeBlock(n); },
  code_block(s, n) {
    const fence = '`'.repeat(Math.max(3, ...(n.textContent.match(/`{3,}/g) || []).map(t => t.length + 1)));
    s.write(fence + n.attrs.params + '\n'); s.text(n.textContent, false); s.write('\n'); s.write(fence); s.closeBlock(n);
  },
  bullet_list(s, n) { apart(s, n); s.renderList(n, '  ', () => '- '); },
  ordered_list(s, n) { apart(s, n); const w = String(n.attrs.order + n.childCount - 1).length; s.renderList(n, ' '.repeat(w + 2), i => String(n.attrs.order + i) + '. '); },
  list_item(s, n) { if (n.attrs.checked !== null) s.write(n.attrs.checked ? '[x] ' : '[ ] '); s.renderContent(n); },
  hard_break(s, n, parent, i) {
    let more = false; for (let k = i + 1; k < parent.childCount; k++) if (!blank(parent.child(k))) more = true;
    if (more) s.write(blank(parent.maybeChild(i - 1)) || blank(parent.maybeChild(i + 1)) ? '\\\n' : '\n');
  },
  text(s, n) {
    if (s.inAutolink) return s.text(n.text, false);
    const line = s.inlineContext;
    s.text(words(n.text, line?.start && (!line.text || line.text.endsWith('\n')), n.marks.some(m => m.type.name === 'link')), false);
  }
}, {
  em: flank('*'), strong: flank('**'), strike: flank('~~'),
  link: {
    open(s, m, parent, i) { s.inAutolink = bare(m, parent, i) || undefined; return s.inAutolink ? s.inAutolink[0] : '['; },
    close(s, m) { const a = s.inAutolink; s.inAutolink = undefined; return a ? a[1] : `](${m.attrs.href.replace(/[()"]/g, '\\$&')}${m.attrs.title ? ` "${m.attrs.title.replace(/["\\]/g, '\\$&')}"` : ''})`; },
    mixable: true
  },
  code: { open: (_, m, parent, i) => ticks(parent.child(i), -1), close: (_, m, parent, i) => ticks(parent.child(i - 1), 1), escape: false }
});
export const serialize = doc => serializer.serialize(doc).replace(/\s+$/, '');

/* ---- for the list ---- */

const seen = new WeakMap();
/** A note's title and the start of the rest, as plain words. */
export function outline(note) {
  let o = seen.get(note); if (o) return o;
  const lines = [];
  parse(note.text.slice(0, 1500)).descendants(n => { if (n.isTextblock) { lines.push(...n.textContent.split('\n')); return false; } });
  const full = lines.map(l => l.trim()).filter(Boolean);
  seen.set(note, o = { title: full[0] || 'Empty note', rest: full.slice(1).join(' ').slice(0, 120) });
  return o;
}
export const searchable = text => text.replace(/\\([^\w\s])/g, '$1').toLowerCase();

/* ---- tags and to-dos ---- */

// A tag is a # with a letter straight after it. Colours such as #1a2b3c and the ends of web addresses aren't tags.
export const TAG = /(?<![\p{L}\p{N}_/&#])#(?!(?=[a-f]*\d)[\da-f]{6}\b)(\p{L}[\p{L}\p{N}_-]*)/giu;
const facts = new WeakMap();
/** The tags in a note, and how many of its to-dos are ticked. */
export function details(note) {
  let f = facts.get(note); if (f) return f;
  const text = note.text.replace(/^(`{3,})[^\n]*\n[\s\S]*?^\1`*\s*$/gm, '');
  const boxes = [...text.matchAll(/^[\s>]*(?:[-*+]|\d+[.)])[ \t]+\[([ xX])\](?=[ \t]+\S)/gm)];
  const words = text.replace(/`[^`\n]*`/g, ' ').replace(/\]\([^)\s]*[^)]*\)/g, '] ').replace(/https?:\/\/\S+/gi, ' ').replace(/\\([^\w\s])/g, '$1');
  const tags = new Map(); for (const m of words.matchAll(TAG)) if (!tags.has(m[1].toLowerCase())) tags.set(m[1].toLowerCase(), m[1]);
  facts.set(note, f = { tags, total: boxes.length, done: boxes.filter(b => b[1] !== ' ').length });
  return f;
}
