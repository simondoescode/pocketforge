// Notes must come back the same after being saved as Markdown: thousands of random documents, and some awkward plain text.
import { parse, serialize, schema as S, outline, details, retag, addTag, fromShare } from '../../apps/pocket-notes/md.js';
let seed = 7; const r = n => (seed = (seed * 48271) % 2147483647) % n, pick = a => a[r(a.length)];
const W = ['milk', 'eggs ', ' a', '- x', '1. one', '2) two', '# no', '*star*', 'snake_case', '_u_', '[ ] box', '[x](y)', '\\', '`tick`', '~~s~~', '> q', '+', '---', '&amp; <b>', '<a@b.co>', '!', '£5 ~ ok', '***', '1986.', '|a|b|', 'C:\\dir', '#tag', '    ind', '===', '```'];
const M = ['em', 'strong', 'strike', 'code'];
const inline = (br = true) => { const out = []; for (let i = r(5); i >= 0; i--) { if (br && r(5) === 0) out.push(S.node('hard_break')); else out.push(S.text(pick(W) + (r(2) ? ' ' : ''), r(4) === 0 ? [S.mark(pick(M))] : r(12) === 0 ? [S.mark('link', { href: 'https://e.com/a_b(c)' })] : [])); } return out; };
const block = d => { const k = r(d ? 9 : 4);
  if (k < 3) return S.node('paragraph', null, inline()); if (k === 3) return S.node('heading', { level: 1 + r(3) }, inline(false));
  if (k === 4) return S.node('code_block', null, S.text(pick(W) + '\n' + pick(W))); if (k === 5) return S.node('blockquote', null, [block(d - 1), block(d - 1)]);
  const task = k === 6; return S.node(k === 8 ? 'ordered_list' : 'bullet_list', null, Array.from({ length: 1 + r(3) }, () => S.node('list_item', { checked: task ? !!r(2) : null }, [S.node('paragraph', null, inline()), ...(d > 1 && !r(3) ? [S.node('bullet_list', null, [S.node('list_item', null, [S.node('paragraph', null, inline())])])] : [])]))); };
// Links alone on a line come back as cards, so paragraphs are compared line by line.
const solo = () => (r(2) ? S.node('picture', { id: 'ab12', caption: pick(W) }) : S.node('card', { href: 'https://e.com/a_b(c)', title: r(3) ? pick(W).trim() : '' }));
const plain = d => { const o = []; d.descendants(n => { const words = n.type.name === 'card' ? n.attrs.title || n.attrs.href : n.textContent, name = n.type.name === 'card' ? 'paragraph' : n.type.name; if (n.type.name === 'picture') o.push('picture:' + n.attrs.id + n.attrs.caption); else if (n.isTextblock || name !== n.type.name) o.push(...words.replace(/[^\S\n]+/g, ' ').split('\n').map(x => name + ':' + x.trim())); }); return o.filter(x => !/:$/.test(x)).join('|').replace(/ /g, ''); };
let bad = 0, N = 20000;
for (let i = 0; i < N; i++) {
  const doc = S.node('doc', null, Array.from({ length: 1 + r(3) }, () => (r(5) ? block(2) : solo()))), a = serialize(doc), back = parse(a), b = serialize(back);
  if (plain(doc) !== plain(back) || serialize(parse(b)) !== b) { if (bad++ < 6) console.log('---\n' + a + '\n WANT ' + plain(doc) + '\n GOT  ' + plain(back)); }
}
console.log(`${N - bad} of ${N} random notes came back the same`);
for (const t of ['Shopping\nmilk\neggs', 'a\n\nb', '- [ ] one\n- [x] two\n- three', '# Hi\n\n**b** *i* ~~s~~ `c`', '1. a\n2. b\n   - c', 'see https://x.com/a_b/~me ok', 'https://example.com/path?q=1', '```js\nlet a = 1;\n\nb\n```', '> q\n> r', '| a | b |\n| --- | --- |\n| 1 | 2 |', '![pic](https://x.com/a.png)', '[label](https://x.com "t")', 'x &amp; y &lt;', '- [ ]', '[x]: https://a.com', 'Gas 0800\n111 999\n\nTel: 1) call', '<b>hi</b>', '![My \\[cat\\]](pn:ab12)', 'text\n\n![](pn:ab12)\n\nmore', '[Title](https://x.com/a)', '[Title](https://x.com/a "plain link")', '> ![a](pn:ab12)'])
  { const s = serialize(parse(t)); console.log(s === t ? 'same   ' : 'differs', JSON.stringify(t), s === t ? '' : '→ ' + JSON.stringify(s)); }
const check = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) { bad++; console.log('WRONG  ', what, '\n  got ', JSON.stringify(got), '\n  want', JSON.stringify(want)); } };
check('share a page', fromShare({ title: 'Best soup', text: 'https://food.com/soup' }), '[Best soup](https://food.com/soup)');
check('share words then link', fromShare({ text: 'Best soup - https://food.com/soup' }), '[Best soup](https://food.com/soup)');
check('share link only', fromShare({ text: 'https://youtu.be/dQw4w9WgXcQ?si=a_b' }), 'https://youtu.be/dQw4w9WgXcQ?si=a_b');
check('share a quote', fromShare({ title: 'IMG_1.jpg', text: '# not *a* heading\n\ntwo', pics: ['p1'] }), '\\# not \\*a\\* heading\n\ntwo\n\n![](pn:p1)');
check('rename', retag('Hi #Work and #workshop `#work`\n\n```\n#work\n```\n\n[#work](https://a.com) x', 'work', 'job'), 'Hi #job and #workshop `#work`\n\n```\n#work\n```\n\n[#work](https://a.com) x');
check('remove', retag('Milk #shop\n\n#shop', 'shop', ''), 'Milk');
check('add', [addTag('Milk', 'a'), addTag('Milk\n\n#a', 'b'), addTag('# Milk', 'a')], ['Milk\n\n#a', 'Milk\n\n#a #b', '# Milk\n\n#a']);
const d = details({ text: '[Clip #shorts](https://www.youtube.com/shorts/dQw4w9WgXcQ)\n\n![x #no](pn:p1)\n\n#yes' });
check('facts', [[...d.tags.keys()], d.pics, d.links, d.video], [['yes'], ['p1'], 1, 'dQw4w9WgXcQ']);
const o = outline({ text: '![](pn:p1)\n\n- [x] eggs\n- [ ] milk' }); check('outline', [o.title, o.lines], ['eggs', ['☐ milk']]);
check('outline of a card', outline({ text: 'https://www.food.com/soup/' }).title, 'food.com/soup');
check('lines become cards', parse('look\nhttps://a.com/x\nnice').content.content.map(n => n.type.name), ['paragraph', 'card', 'paragraph']);
process.exit(bad ? 1 : 0);
