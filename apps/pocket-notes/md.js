// Markdown in, Markdown out. Notes are stored as Markdown text; the editor works on the document made here.
// Whatever a note says must survive being opened and saved, so anything this can't show as formatting
// (tables, pictures on websites, HTML) stays as the plain text it was. `npm test` in sources/pocket-notes checks that.
import { MarkdownIt, MarkdownParser, MarkdownSerializer, MarkdownSerializerState, Schema, Fragment } from './vendor/editor.mjs';
import { face, videoId } from './cards.js';
import { soundLength, clock } from './voice.js';

const safe = href => /^(https?:|mailto:|tel:)/i.test(href);

export const schema = new Schema({
  nodes: {
    // Pictures and link cards stand on their own, never inside a list or a quote.
    doc: { content: '(block | solo)+' },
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
    picture: {
      group: 'solo', attrs: { id: {}, caption: { default: '' } }, leafText: n => n.attrs.caption,
      parseDOM: [{ tag: 'img[data-pn]', getAttrs: d => (/^[\w-]{1,64}$/.test(d.dataset.pn) ? { id: d.dataset.pn, caption: d.alt } : false) }], toDOM: n => ['img', { 'data-pn': n.attrs.id, alt: n.attrs.caption }]
    },
    // A web link on a line of its own. `title` is '' when all we have is the address.
    card: {
      group: 'solo', attrs: { href: {}, title: { default: '' } }, leafText: n => (n.attrs.title ? n.attrs.title + ' ' : '') + n.attrs.href,
      parseDOM: [{ tag: 'div[data-card]', getAttrs: d => (/^https?:/i.test(d.dataset.card) ? { href: d.dataset.card, title: d.dataset.title || '' } : false) }],
      toDOM: n => ['div', { 'data-card': n.attrs.href, 'data-title': n.attrs.title }, ['a', { href: n.attrs.href }, n.attrs.title || n.attrs.href]]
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
// A picture kept with the notes: ![caption](pn:id), alone on its line.
const PICTURE = /^!\[((?:\\.|[^\]\\])*)\]\(pn:([\w-]{1,64})\)\s*$/;
md.block.ruler.before('fence', 'picture', (state, line, _end, silent) => {
  if (state.level || state.sCount[line] - state.blkIndent > 3) return false;
  const hit = PICTURE.exec(state.src.slice(state.bMarks[line] + state.tShift[line], state.eMarks[line])); if (!hit) return false;
  if (!silent) { state.push('picture', '', 0).meta = { id: hit[2], caption: hit[1].replace(/\\([^\w\s])/g, '$1') }; state.line = line + 1; }
  return true;
}, { alt: ['paragraph'] });
const tight = (tokens, i) => { while (++i < tokens.length) if (tokens[i].type !== 'list_item_open') return tokens[i].hidden; return true; };
const parser = new MarkdownParser(schema, md, {
  paragraph: { block: 'paragraph' }, blockquote: { block: 'blockquote' },
  list_item: { block: 'list_item', getAttrs: t => ({ checked: t.meta?.checked ?? null }) },
  bullet_list: { block: 'bullet_list', getAttrs: (_, ts, i) => ({ tight: tight(ts, i) }) },
  ordered_list: { block: 'ordered_list', getAttrs: (t, ts, i) => ({ order: +(t.attrGet('start') ?? 1), tight: tight(ts, i) }) },
  heading: { block: 'heading', getAttrs: t => ({ level: +t.tag.slice(1) }) },
  fence: { block: 'code_block', getAttrs: t => ({ params: t.info || '' }), noCloseToken: true },
  picture: { node: 'picture', getAttrs: t => t.meta },
  hr: { node: 'horizontal_rule' }, hardbreak: { node: 'hard_break' }, softbreak: { node: 'hard_break' },
  em: { mark: 'em' }, strong: { mark: 'strong' }, s: { mark: 'strike' }, code_inline: { mark: 'code', noCloseToken: true },
  link: { mark: 'link', getAttrs: t => ({ href: t.attrGet('href'), title: t.attrGet('title') || null }) }
});
// A link that says it is plain stays in the text. Everything else alone on a line becomes a card.
export const PLAIN = 'plain link';
const cardFor = line => {
  const m = line.length && line[0].marks[0]; if (!m || m.type.name !== 'link' || m.attrs.title || !/^https?:/i.test(m.attrs.href)) return null;
  if (!line.every(n => n.isText && n.marks.length === 1 && n.marks[0].eq(m))) return null;
  const title = line.map(n => n.text).join('').trim();
  return title && schema.node('card', { href: m.attrs.href, title: title === m.attrs.href ? '' : title });
};
function withCards(doc) {
  const out = []; let any = false;
  doc.forEach(p => {
    if (p.type.name !== 'paragraph') return out.push(p);
    const lines = [[]]; p.forEach(n => { if (n.type.name === 'hard_break') lines.push([]); else lines.at(-1).push(n); });
    const cards = lines.map(cardFor); if (!cards.some(Boolean)) return out.push(p);
    any = true; let run = [];
    const end = () => { while (run.length && !run[0].length) run.shift(); while (run.length && !run.at(-1).length) run.pop(); if (run.length) out.push(p.copy(Fragment.from(run.flatMap((l, i) => (i ? [schema.node('hard_break'), ...l] : l))))); run = []; };
    lines.forEach((l, i) => { if (cards[i]) { end(); out.push(cards[i]); } else run.push(l); }); end();
  });
  return any ? doc.copy(Fragment.from(out)) : doc;
}
export const parse = (text, cards = true) => (cards ? withCards(parser.parse(text)) : parser.parse(text));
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
  picture(s, n) { s.write(`![${n.attrs.caption.replace(/\s+/g, ' ').replace(/[\\[\]]/g, '\\$&')}](pn:${n.attrs.id})`); s.closeBlock(n); },
  card(s, n) {
    const { href, title } = n.attrs;
    s.write(title ? `[${esc(title.replace(/\s+/g, ' '))}](${href.replace(/[()"]/g, '\\$&')})` : !SPECIAL.test(href) && md.linkify.match(href)?.[0]?.raw === href ? href : `<${href}>`); s.closeBlock(n);
  },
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
const lineOf = n => (n.type.name === 'card' ? n.attrs.title || (f => f.site + f.path)(face(n.attrs.href)) : n.attrs.caption || (soundLength(n.attrs.id) === null ? '' : 'Voice note ' + clock(soundLength(n.attrs.id))));
/** A note's title and the start of the rest, as plain words. */
export function outline(note) {
  let o = seen.get(note); if (o) return o;
  const lines = [];
  let box = '';
  parse(note.text.slice(0, 1500)).descendants(n => {
    if (n.type.name === 'list_item') box = n.attrs.checked === null ? '' : n.attrs.checked ? '☑ ' : '☐ ';
    else if (n.type.spec.group === 'solo') lines.push(lineOf(n));
    else if (n.isTextblock) { lines.push(...n.textContent.split('\n').map((l, i) => (l.trim() && !i ? box : '') + l)); box = ''; return false; }
  });
  const full = lines.map(l => l.trim()).filter(Boolean), bare = l => l.replace(/^[☑☐] /, '');
  seen.set(note, o = { title: bare(full[0] || '') || (details(note).pics.length ? 'Picture' : 'Empty note'), rest: full.slice(1).map(bare).join(' ').slice(0, 120), lines: full.slice(1, 9).map(l => l.slice(0, 120)) });
  return o;
}
/** Letters without capitals or accents, so that cafe finds Café. */
export const fold = s => s.toLowerCase().normalize('NFD').replace(/\p{M}+/gu, '');
export const searchable = text => fold(text.replace(/\]\(pn:[\w-]+\)/g, '] ').replace(/\\([^\w\s])/g, '$1'));
/** Where any of the folded words are in some text: [[from, to]], in order and not overlapping. */
export function hitsIn(text, words) {
  let flat = '', out = []; const at = [];   // at[i] is where the folded letter i came from
  for (let i = 0; i < text.length;) { const c = String.fromCodePoint(text.codePointAt(i)); for (const f of fold(c)) for (let k = 0; k < f.length; k++) { flat += f[k]; at.push(i); } i += c.length; }
  at.push(text.length);
  for (const w of words) if (w) for (let i = flat.indexOf(w); i >= 0; i = flat.indexOf(w, i + w.length)) out.push([at[i], Math.max(at[i + w.length], at[i] + 1)]);
  out.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  return out.filter((h, i) => !out.slice(0, i).some(o => o[1] > h[0]));
}
/** How far a typed word is from the start of another, up to `most` slips: a letter wrong, missing, extra, or two swapped. */
export function slips(typed, word, most) {
  if (word.length < typed.length - most) return most + 1;
  const t = word.slice(0, typed.length + most); let older = null, last = Array.from({ length: t.length + 1 }, (_, i) => i);
  for (let i = 1; i <= typed.length; i++) {
    const now = [i]; let low = i;
    for (let j = 1; j <= t.length; j++) {
      let d = Math.min(last[j] + 1, now[j - 1] + 1, last[j - 1] + (typed[i - 1] === t[j - 1] ? 0 : 1));
      if (older && j > 1 && typed[i - 1] === t[j - 2] && typed[i - 2] === t[j - 1]) d = Math.min(d, older[j - 2] + 1);
      now.push(d); if (d < low) low = d;
    }
    if (low > most) return most + 1; older = last; last = now;
  }
  return Math.min(...last);
}
/** The whole note as plain words, for pasting into another app. */
export function asText(text) {
  const inline = n => { let s = ''; n.forEach(c => { const link = c.marks.find(m => m.type.name === 'link'); s += c.type.name === 'hard_break' ? '\n' : c.text + (link && link.attrs.href !== c.text ? ` (${link.attrs.href})` : ''); }); return s; };
  const block = (n, pad) => {
    const k = n.type.name;
    if (k === 'bullet_list' || k === 'ordered_list') { const out = []; n.forEach((item, _, i) => { const dot = item.attrs.checked === null ? (k === 'ordered_list' ? `${n.attrs.order + i}. ` : '- ') : item.attrs.checked ? '☑ ' : '☐ '; item.forEach((c, _o, j) => { const t = block(c, pad + '  '); out.push(j ? (c.isTextblock ? pad + '  ' + t : t) : pad + dot + t); }); }); return out.join('\n'); }
    if (k === 'card') return [n.attrs.title, n.attrs.href].filter(Boolean).join('\n');
    if (k === 'horizontal_rule') return '---';
    if (n.isTextblock) return inline(n);
    if (n.type.spec.group === 'solo') return lineOf(n);
    const out = []; n.forEach(c => { out.push(block(c, pad)); }); return out.join('\n');
  };
  const out = []; parse(text).forEach(n => { const t = block(n, ''); if (t.trim()) out.push(t); }); return out.join('\n\n');
}

/* ---- tags and to-dos ---- */

// A tag is a # with a letter straight after it. Colours such as #1a2b3c and the ends of web addresses aren't tags.
export const TAG = /(?<![\p{L}\p{N}_/&#])#(?!(?=[a-f]*\d)[\da-f]{6}\b)(\p{L}[\p{L}\p{N}_-]*)/giu;
const facts = new WeakMap();
/** The tags, pictures and links in a note, and how many of its to-dos are ticked. */
export function details(note) {
  let f = facts.get(note); if (f) return f;
  const text = note.text.replace(/^(`{3,})[^\n]*\n[\s\S]*?^\1`*\s*$/gm, '');
  const boxes = [...text.matchAll(/^[\s>]*(?:[-*+]|\d+[.)])[ \t]+\[([ xX])\](?=[ \t]+\S)/gm)];
  const open = text.replace(/`[^`\n]*`/g, ' '), pics = [...open.matchAll(/^!\[(?:\\.|[^\]\\])*\]\(pn:([\w-]{1,64})\)\s*$/gm)].map(m => m[1]);
  const sounds = pics.filter(id => soundLength(id) !== null), seen = pics.filter(id => soundLength(id) === null);
  const links = open.match(/https?:\/\/[^\s<>)]+/gi) || [], video = links.map(videoId).find(Boolean);
  const words = open.replace(/\[(?:\\.|[^\]\\])*\]\([^)\s]*[^)]*\)/g, ' ').replace(/https?:\/\/\S+/gi, ' ').replace(/\\([^\w\s])/g, '$1');
  const tags = new Map(); for (const m of words.matchAll(TAG)) if (!tags.has(m[1].toLowerCase())) tags.set(m[1].toLowerCase(), m[1]);
  facts.set(note, f = { tags, pics: seen, sounds, links: links.length, video: video || '', total: boxes.length, done: boxes.filter(b => b[1] !== ' ').length });
  return f;
}

export const isTag = w => /^\p{L}[\p{L}\p{N}_-]*$/u.test(w) && !/^(?=[a-f]*\d)[\da-f]{6}$/i.test(w);
/** The same note with one tag renamed, or taken out if `to` is ''. */
export function retag(text, from, to) {
  const walk = n => {
    if (n.type.name === 'code_block') return n;
    if (!n.isText) { const kids = []; n.forEach(c => { const k = walk(c); if (k) kids.push(k); }); return n.copy(Fragment.from(kids)); }
    if (n.marks.some(m => m.type.name === 'code' || m.type.name === 'link')) return n;
    let t = '', at = 0;
    for (const m of n.text.matchAll(TAG)) if (m[1].toLowerCase() === from) { t += to ? n.text.slice(at, m.index) + '#' + to : n.text.slice(at, m.index).replace(/ $/, ''); at = m.index + m[0].length; }
    t += n.text.slice(at); return t && (t === n.text ? n : schema.text(t, n.marks));
  };
  return serialize(walk(parse(text)));
}
export function addTag(text, word) {
  const last = text.trimEnd().split('\n').at(-1), t = text.trimEnd();
  return t + (/^\s*#\S+(\s+#\S+)*\s*$/.test(last) && !/^#+\s/.test(last.trim()) ? ' ' : '\n\n') + '#' + word;
}
/** Nothing worth keeping: no words, or only empty tick boxes. */
export const isBlank = text => !text.replace(/^\s*- \[ \]\s*$/gm, '').trim();

/** Ordinary words as paragraphs, whatever Markdown they might look like. */
export const para = t => t.split(/\n{2,}/).filter(p => p.trim()).map(p => schema.node('paragraph', null, p.split('\n').flatMap((l, i) => [...(i ? [schema.node('hard_break')] : []), ...(l ? [schema.text(l)] : [])])));
/** A note made from what another app shared. The words are taken as they are, not as Markdown. */
export function fromShare({ title = '', text = '', url = '', pics = [] }) {
  title = title.replace(/\s+/g, ' ').trim(); text = text.replace(/\r\n?/g, '\n').trim();
  if (/^[\w-]+\.\w{3,4}$/.test(title)) title = '';   // a file name
  const found = text.match(/https?:\/\/[^\s<>]*[^\s<>.,;:!?'")\]]/gi) || [];
  const link = /^https?:\/\/\S+$/i.test(url.trim()) ? url.trim() : found.length === 1 ? found[0] : '';
  let rest = link ? text.replace(link, '').replace(/[\s:|–-]+$/, '').trim() : text;
  if (title === link) title = '';
  if (rest.replace(/\s+/g, ' ') === title) rest = '';
  if (link && !title && rest && !rest.includes('\n') && rest.length <= 200) { title = rest; rest = ''; }
  const out = [...(link ? [schema.node('card', { href: md.normalizeLink(link), title })] : title ? para(title) : []), ...para(rest), ...pics.map(id => schema.node('picture', { id }))];
  return out.length ? serialize(schema.node('doc', null, out)) : '';
}
