// Where words come from: four-letter names, and words like the ones you typed.
import { FOUR, RUDE } from './four.js';

const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const list = s => s.split(' ');
const real = FOUR.match(/..../g);

// Made-up words that can be said out loud: bova, zeek, plim, runt.
function madeUp() {
  const V = [...'aeiou'], C = [...'bcdfghjklmnprstvwyz'], out = new Set(), have = new Set(real);
  const mix = (...parts) => parts.reduce((a, p) => a.flatMap(x => p.map(y => x + y)), ['']);
  for (const w of [
    ...mix(C, V, C, [...'aeioy']),
    ...mix(C, list('ai ea ee oa oo ou ia io eo'), [...'bdfgklmnprstvxz']),
    ...mix(list('bl br cl cr dr fl fr gl gr pl pr sk sl sm sn sp st sw tr tw'), V, [...'bdgkmnptxz']),
    ...mix(C, V, list('ck ff ft lk ll lm lt mp nd nk nt rb rd rk rl rm rn rt sh sk sp ss st zz')),
    ...mix(V, C, V, [...'bdklmnrstxz']),
  ]) if (!have.has(w) && !RUDE.test(w)) out.add(w);
  return [...out];
}
function anyLetters(at) {
  let out = [''];
  for (const c of at) out = out.flatMap(x => (c ? [c] : [...'abcdefghijklmnopqrstuvwxyz']).map(y => x + y));
  return out.filter(w => !RUDE.test(w));
}
// `at` is four letters, each one empty for any. The answer is in a random order.
export function fourLetters(kind, at) {
  const all = kind === 'real' ? real : kind === 'made' ? madeUp() : anyLetters(at);
  return shuffle(all.filter(w => at.every((c, i) => !c || c === w[i])));
}

/* Patterns: apple* starts with, *apple ends with, *apple* either, and apple+pay both words in either order. */
// Short words that sit well after or before another one, the most useful first.
const AFTER = list('box hub lab link kit club shop land spot ly base nest den works yard room house store world time day club bar cafe market place point path way road trail lane field farm garden tree leaf seed root bird fox bear cat dog bee fish star moon sun sky cloud wave spark light fire stone rock gold pop mix jam bite crumb crunch byte pixel deck desk pad book note card post press print page pages list map finder guide pal mate buddy crew team folk tribe hero ninja wizard smith maker craft forge mill dock port gate door key lock vault bank fund cash pay deal swap loop flow stream cast play game quest go run dash jump hop zip bolt ify ster ish able io'.replace(' club bar', ' bar'));
const BEFORE = list('my get the go try hey hello our we one all big little tiny mini super ultra mega daily happy lucky jolly bright bold swift quick easy simple smart clever kind good true pure fresh new next open free wild red blue green gold silver black white pink sunny moon star sky cloud river ocean forest garden urban city village home house pocket paper pixel magic secret hidden just only more join use meet find make build grow love shop play buy sell rent book ask tap pop snap zap hop pick mad odd royal golden royal nova neo pro re un up on in'.replace('golden royal', 'golden'));

let dictionary = null;
/** Opens the word list, which patterns use to find real words such as applesauce and pineapple. */
export const readWords = () => dictionary ? Promise.resolve() : open().then(find => { dictionary = find.words; fitted.clear(); });
/** Splits what was typed into its pattern, or gives null if it's an ordinary word. */
export function pattern(text) {
  if (text.includes('+')) { const bits = [...new Set(text.replace(/\*/g, '').split('+').filter(Boolean))].slice(0, 3); return bits.length > 1 ? { bits } : null; }
  const word = text.replace(/\*/g, '');
  return word && text !== word ? { word, after: text.endsWith('*'), before: text.startsWith('*') } : null;
}
const fitted = new Map();
export function fit(text) {
  if (!fitted.has(text)) fitted.set(text, fits(text));
  return fitted.get(text);
}
function fits(text) {
  const p = pattern(text), out = new Set();
  if (!p) return [];
  if (p.bits) {
    const all = p.bits.length === 2 ? [[0, 1], [1, 0]] : [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
    for (const by of ['', '-', 'and', 'n']) for (const order of all) out.add(order.map(i => p.bits[i]).join(by));
    return [...out];
  }
  const { word, after, before } = p, real = (dictionary || []).filter(w => w !== word && w.length < 16 && ((after && w.startsWith(word)) || (before && w.endsWith(word)))).sort((a, b) => a.length - b.length).slice(0, 40);
  real.forEach(w => out.add(w));
  for (let i = 0; i < Math.max(AFTER.length, BEFORE.length); i++) { if (after && AFTER[i]) out.add(word + AFTER[i]); if (before && BEFORE[i]) out.add(BEFORE[i] + word); }
  out.delete(word);
  return [...out].filter(w => !RUDE.test(w) || RUDE.test(word));
}

/* The thesaurus, packed by sources/dibs/words.mjs and only opened when it's first needed. */
let book;
const open = () => book ||= (async () => {
  const r = await fetch('similar.bin.gz');
  if (!r.ok) throw new Error('no thesaurus');
  const raw = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = new DataView(raw).getUint32(0, true), nums = new Uint16Array(raw, 4, n);
  const words = new TextDecoder().decode(new Uint8Array(raw, 4 + n * 2)).split(' '), heads = nums[0], from = new Map();
  for (let i = 0, at = 1 + heads; i < heads; at += nums[++i]) from.set(words[i], at);
  const find = word => {
    const at = from.get(word);
    if (at === undefined) return [];
    const i = words.indexOf(word);
    return [...nums.subarray(at, at + nums[1 + i])].map(k => words[k]);
  };
  find.words = words;
  return find;
})().catch(e => { book = null; throw e; });

export async function similar(word) {
  const find = await open();
  // Tries the word itself, then without its ending: biscuits, baking, tinkered.
  for (const w of [word, word.replace(/s$/, ''), word.replace(/(es|ed|er|ing|y)$/, ''), word.replace(/(ed|er|ing)$/, 'e'), word.replace(/(.)\1(ed|er|ing|y)$/, '$1')]) {
    const got = find(w);
    if (got.length) return got.filter(x => x !== word);
  }
  return [];
}
