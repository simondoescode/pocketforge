// Makes apps/dibs/four.js (real four-letter words) and apps/dibs/similar.bin.gz (the thesaurus), so both work offline.
// Words come from SCOWL. What they mean comes from WordNet first (close in meaning), then the Moby Thesaurus (looser).
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const from = f => readFileSync(new URL('node_modules/' + f, import.meta.url), 'utf8');
const app = f => new URL('../../apps/dibs/' + f, import.meta.url);
const MOST = 36;   // suggestions kept for each word
const RUDE = /fuck|shit|cunt|twat|wank|slut|whor|hoer|nigg|spic|kike|gook|coon|fagg?|dyke|rape|rapi|homo|paki|jizz|dick|cock|cums?$|arse|anus|piss|poof|pouf|tits?$|turd|slag|jism|puss|porn|smut|clit|dago|wops?$|nazi|heil|gimp|lech|poon|knob|bitch|bastard|negro|tart$|tarts|semen|penis|vagin|anal$|erotic|spaz|honk[iy]|yid|jap$|japs|suicid|gyps|bollo|incest|molest|paedo|pedo/;

const scowl = tops => new Set(tops.flatMap(n => ['english', 'british'].flatMap(k => JSON.parse(from(`wordlist-english/${k}-words-${n}.json`))))
  .filter(w => /^[a-z]+$/.test(w) && !RUDE.test(w)));

const four = [...scowl([10, 20, 35, 40, 50, 55, 60])].filter(w => w.length === 4).sort();
writeFileSync(app('four.js'), `// Real four-letter words, made by sources/dibs/words.mjs. Every four letters is one word.\nexport const FOUR = '${four.join('')}';\n\n// Letters that made-up words must not spell.\nexport const RUDE = ${RUDE};\n`);

// WordNet: for each sense of a word, the words that share it, then kinds of it, then what it is a kind of and its other kinds.
const senses = {}, index = new Map();
for (const pos of ['noun', 'verb', 'adj', 'adv']) {
  const p = { noun: 'n', verb: 'v', adj: 'a', adv: 'r' }[pos];
  for (const line of from('wordnet-db/dict/data.' + pos).split('\n')) {
    if (!line || line[0] === ' ') continue;
    const f = line.split(' | ')[0].split(' '), n = parseInt(f[3], 16), words = [], links = [];
    for (let i = 0; i < n; i++) words.push(f[4 + i * 2].replace(/\(.*/, ''));
    for (let i = 0, a = 4 + n * 2; i < +f[a]; i++) links.push([f[a + 1 + i * 4], f[a + 3 + i * 4].replace('s', 'a') + f[a + 2 + i * 4]]);
    senses[p + f[0]] = { words, links };
  }
  for (const line of from('wordnet-db/dict/index.' + pos).split('\n')) {
    if (!line || line[0] === ' ') continue;
    const f = line.trim().split(' ');
    index.set(f[0], [...(index.get(f[0]) || []), ...f.slice(-f[2]).map((o, i) => ({ id: p + o, i }))]);
  }
}
function meanings(head) {
  const out = new Map(), add = (id, score) => { for (const w of senses[id].words) if (w !== head && known.has(w) && w.length > 2 && w.length < 11) out.set(w, Math.max(out.get(w) || 0, score)); };
  for (const { id, i } of (index.get(head) || []).slice(0, 6)) {
    const less = 1 / (1 + i * .5);
    add(id, 4 * less);
    for (const [kind, to] of senses[id].links) {
      if (kind === '~' || kind === '&') add(to, 3 * less);
      if (kind[0] === '@') { add(to, 1.5 * less); for (const [k, sib] of senses[to].links) if (k === '~' && senses[to].links.length < 40) add(sib, less); }
    }
  }
  return [...out].sort((a, b) => b[1] - a[1]).slice(0, 20).map(x => x[0]);
}

const known = scowl([10, 20, 35, 40, 50, 55]);
const near = new Map();
for (const line of from('moby/words.txt').split(/\r?\n/)) {
  const [head, ...rest] = line.split(',').map(w => w.trim());
  if (!known.has(head)) continue;
  const set = near.get(head) || near.set(head, new Set()).get(head);
  for (const w of rest) if (w !== head && known.has(w) && w.length > 2 && w.length < 11) set.add(w);
}
// The thesaurus lists hundreds of words from A to Z. The closest ones share the most neighbours and list each other.
const lists = new Map();
for (const head of known) {
  if (head.length < 3) continue;
  const set = near.get(head) || new Set();
  const scored = [...set].map(w => {
    const other = near.get(w);
    if (!other) return [w, .02];
    let both = 0;
    for (const x of set) if (other.has(x)) both++;
    return [w, both / Math.sqrt(set.size * other.size) + (other.has(head) ? .15 : 0)];
  }).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  const all = [...new Set([...meanings(head), ...scored.map(s => s[0])])].slice(0, MOST);
  if (all.length) lists.set(head, all);
}
// Layout: how many heads there are, then for each word the count of its suggestions, then their numbers, then all words. Heads come first.
const heads = [...lists.keys()].sort(), isHead = new Set(heads);
const words = [...heads, ...[...new Set([...lists.values()].flat())].filter(w => !isHead.has(w)).sort()];
const at = new Map(words.map((w, i) => [w, i]));
if (words.length > 65535) throw new Error('too many words for 16 bits');
const nums = Uint16Array.from([heads.length, ...heads.map(h => lists.get(h).length), ...heads.flatMap(h => lists.get(h).map(w => at.get(w)))]);
const text = Buffer.from(words.join(' '));
const size = Buffer.alloc(4); size.writeUInt32LE(nums.length);
const out = gzipSync(Buffer.concat([size, Buffer.from(nums.buffer), text]), { level: 9 });
writeFileSync(app('similar.bin.gz'), out);
console.log(four.length, 'four-letter words;', heads.length, 'thesaurus words;', Math.round(out.length / 1024), 'KB');
for (const w of process.argv.slice(2)) console.log(w + ':', lists.get(w)?.join(' '));
