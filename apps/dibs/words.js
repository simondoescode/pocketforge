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

/* The thesaurus, packed by sources/dibs/words.mjs and only opened when it's first needed. */
let book;
const open = () => book ||= (async () => {
  const r = await fetch('similar.bin.gz');
  if (!r.ok) throw new Error('no thesaurus');
  const raw = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = new DataView(raw).getUint32(0, true), nums = new Uint16Array(raw, 4, n);
  const words = new TextDecoder().decode(new Uint8Array(raw, 4 + n * 2)).split(' '), heads = nums[0], from = new Map();
  for (let i = 0, at = 1 + heads; i < heads; at += nums[++i]) from.set(words[i], at);
  return word => {
    const at = from.get(word);
    if (at === undefined) return [];
    const i = words.indexOf(word);
    return [...nums.subarray(at, at + nums[1 + i])].map(k => words[k]);
  };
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
