// Notes must come back the same after being saved as Markdown: thousands of random documents, and some awkward plain text.
import { parse, serialize, schema as S, outline } from '../../apps/pocket-notes/md.js';
let seed = 7; const r = n => (seed = (seed * 48271) % 2147483647) % n, pick = a => a[r(a.length)];
const W = ['milk', 'eggs ', ' a', '- x', '1. one', '2) two', '# no', '*star*', 'snake_case', '_u_', '[ ] box', '[x](y)', '\\', '`tick`', '~~s~~', '> q', '+', '---', '&amp; <b>', '<a@b.co>', '!', '£5 ~ ok', '***', '1986.', '|a|b|', 'C:\\dir', '#tag', '    ind', '===', '```'];
const M = ['em', 'strong', 'strike', 'code'];
const inline = (br = true) => { const out = []; for (let i = r(5); i >= 0; i--) { if (br && r(5) === 0) out.push(S.node('hard_break')); else out.push(S.text(pick(W) + (r(2) ? ' ' : ''), r(4) === 0 ? [S.mark(pick(M))] : r(12) === 0 ? [S.mark('link', { href: 'https://e.com/a_b(c)' })] : [])); } return out; };
const block = d => { const k = r(d ? 9 : 4);
  if (k < 3) return S.node('paragraph', null, inline()); if (k === 3) return S.node('heading', { level: 1 + r(3) }, inline(false));
  if (k === 4) return S.node('code_block', null, S.text(pick(W) + '\n' + pick(W))); if (k === 5) return S.node('blockquote', null, [block(d - 1), block(d - 1)]);
  const task = k === 6; return S.node(k === 8 ? 'ordered_list' : 'bullet_list', null, Array.from({ length: 1 + r(3) }, () => S.node('list_item', { checked: task ? !!r(2) : null }, [S.node('paragraph', null, inline()), ...(d > 1 && !r(3) ? [S.node('bullet_list', null, [S.node('list_item', null, [S.node('paragraph', null, inline())])])] : [])]))); };
const plain = d => { const o = []; d.descendants(n => { if (n.isTextblock) o.push(n.type.name + ':' + n.textContent.replace(/[^\S\n]+/g, ' ').split('\n').map(x => x.trim()).filter(Boolean).join('/')); }); return o.filter(x => !/:$/.test(x)).join('|').replace(/ /g, ''); };
let bad = 0, N = 20000;
for (let i = 0; i < N; i++) {
  const doc = S.node('doc', null, Array.from({ length: 1 + r(3) }, () => block(2))), a = serialize(doc), back = parse(a), b = serialize(back);
  if (plain(doc) !== plain(back) || serialize(parse(b)) !== b) { if (bad++ < 6) console.log('---\n' + a + '\n WANT ' + plain(doc) + '\n GOT  ' + plain(back)); }
}
console.log(`${N - bad} of ${N} random notes came back the same`);
for (const t of ['Shopping\nmilk\neggs', 'a\n\nb', '- [ ] one\n- [x] two\n- three', '# Hi\n\n**b** *i* ~~s~~ `c`', '1. a\n2. b\n   - c', 'see https://x.com/a_b/~me ok', 'https://example.com/path?q=1', '```js\nlet a = 1;\n\nb\n```', '> q\n> r', '| a | b |\n| --- | --- |\n| 1 | 2 |', '![pic](https://x.com/a.png)', '[label](https://x.com "t")', 'x &amp; y &lt;', '- [ ]', '[x]: https://a.com', 'Gas 0800\n111 999\n\nTel: 1) call', '<b>hi</b>'])
  { const s = serialize(parse(t)); console.log(s === t ? 'same   ' : 'differs', JSON.stringify(t), s === t ? '' : '→ ' + JSON.stringify(s)); }
process.exit(bad ? 1 : 0);
