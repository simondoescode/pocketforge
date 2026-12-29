// What Dibs does: the words and endings, the searches, the shortlist, and what is saved. The screens only show this and call it.
import { useSyncExternalStore } from 'react';
import { PRICES, PRICES_ON, SETS, PACKS } from './data.js';
import { newRun, lookUpEnding, restUntil } from './check.js';
import { fit, fourLetters, pattern, readWords, similar } from './words.js';

export { PRICES, PRICES_ON, SETS, PACKS, similar };
export const MOST = 300;
const KEY = 'dibs';

/* ---- state ---- */
// `save` is kept on the device under the same key and shape as before the rewrite, so old shortlists carry over.
export const save = { words: '', ends: ['link', 'page', 'fun', 'surf'], extra: [], match: false, show: 'free', sort: 'price', under: 'std', real: false, mode: 'mine', kind: 'made', at: ['', '', '', ''], found: [], when: 0, stars: [] };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY))); } catch {}
if (!save.real) { save.real = true; save.under = 'std'; }
export const live = { run: null, total: 0, done: 0, pause: '', toast: null, rechecking: false };

let beat = 0, due = 0, kept = 0;
const ears = new Set();
export const watch = f => { ears.add(f); return () => ears.delete(f); };
const tell = () => { clearTimeout(due); due = 0; beat++; ears.forEach(f => f()); };
const soon = () => { due ||= setTimeout(tell, 200); };   // while results pour in
const store = () => { clearTimeout(kept); kept = 0; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
export function set(change) {
  Object.assign(save, change);
  kept ||= setTimeout(store, 250);
  tell();
}
addEventListener('pagehide', () => { if (kept) store(); });
export const useDibs = () => useSyncExternalStore(watch, () => beat);
export const toast = (text, label, act) => { live.toast = { text, label, act, id: Date.now() }; tell(); };
export const hush = () => { live.toast = null; tell(); };

/* ---- names ---- */
export const clean = w => w.toLowerCase().replace(/^https?:\/\//, '').replace(/[^a-z0-9.-]/g, '').replace(/^[-.]+|[-.]+$/g, '');
const good = w => /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/.test(w);
export function split(full) {
  const bits = clean(full).split('.'), two = bits.length > 2 && /^(co|org|me)\.uk$/.test(bits.slice(-2).join('.'));
  const word = bits[bits.length - (two ? 3 : 2)], end = bits.slice(two ? -2 : -1).join('.');
  return word && good(word) && /^[a-z][a-z0-9.-]+$/.test(end) ? { name: word + '.' + end, word, end } : null;
}
/** Like clean, but keeps the * and + of a pattern such as apple* or apple+pay. */
export const cleanTerm = w => {
  const bits = w.toLowerCase().split('+').map(b => { const word = clean(b); return word && !word.includes('.') ? (/^\s*\*/.test(b) ? '*' : '') + word + (/\*\s*$/.test(b) ? '*' : '') : word; }).filter(Boolean);
  return bits.join('+');
};
export const terms = () => save.words.split(/[\s,;]+/).map(cleanTerm).filter(Boolean);
export const list = () => terms().flatMap(w => w.split('+')).map(clean).filter(Boolean);
export const patterned = () => terms().some(pattern);
let reading = false;
// Real words that fit a pattern come from the thesaurus file, so the count can grow a moment after typing one.
function needWords() { if (!reading && patterned()) { reading = true; readWords().then(() => set({}), () => { reading = false; }); } }
// Every word with every ending. Something typed with a dot, like faff.fun, is checked just as it is.
// Patterns can make hundreds, so like four-letter names they leave out what has been tried since the page opened.
function pairs() {
  const out = new Map(), some = terms(), made = some.filter(pattern);
  if (made.length) needWords();
  for (const w of some.filter(w => !pattern(w))) {
    if (w.includes('.')) { const p = split(w); if (p) out.set(p.name, p); continue; }
    if (good(w)) for (const end of save.ends) if (!save.match || w[0] === end[0]) out.set(w + '.' + end, { name: w + '.' + end, word: w, end });
  }
  // One from each pattern in turn, so that the first search has some of all of them.
  const sets = made.map(fit), most = Math.max(0, ...sets.map(s => s.length));
  for (let i = 0; i < most; i++) for (const s of sets) if (s[i] && good(s[i])) for (const end of save.ends) if (!save.match || s[i][0] === end[0]) out.set(s[i] + '.' + end, { name: s[i] + '.' + end, word: s[i], end });
  if (made.length) for (const name of out.keys()) if (tried.has(name)) out.delete(name);
  return [...out.values()];
}
// There can be thousands of four-letter names, so each search takes the next few hundred not tried since the page opened.
const tried = new Set();
let pool = [], poolFor = '';
const fourKey = () => save.kind + save.at.map(c => c || '_').join('');
function fours() {
  if (poolFor !== fourKey()) { poolFor = fourKey(); pool = fourLetters(save.kind, save.at); }
  const out = [];
  for (const word of pool) {
    for (const end of save.ends) if ((!save.match || word[0] === end[0]) && !tried.has(word + '.' + end)) out.push({ name: word + '.' + end, word, end });
    if (out.length > MOST) break;
  }
  return out;
}
const names = () => save.mode === 'four' ? fours() : pairs();
const searchKey = () => save.mode === 'four' ? [fourKey(), save.match, ...save.ends].join() : patterned() ? [...terms(), save.match, ...save.ends].join() : '';
let lastKey = '';

/** What the big button says, and why it can't be pressed. */
export function plan() {
  const n = names().length, four = save.mode === 'four', more = !four && patterned(), again = searchKey() && searchKey() === lastKey;
  const label = four ? (n && again ? 'Find more' : 'Find four-letter names') : more && n && again ? 'Find more' : n ? `Check ${Math.min(n, MOST)} name${n === 1 ? '' : 's'}` : 'Check names';
  let why = '';
  if (four && !n) why = !save.ends.length ? 'Pick at least one ending.' : !pool.length ? 'No word fits those letters.' : save.match && !pool.some(w => save.ends.some(e => e[0] === w[0])) ? 'No word starts with the same letter as an ending you picked.' : 'That’s all of them. Change the letters or endings for more.';
  else if (!four && !n) why = more && again ? 'That’s all of them. Change the words or endings for more.' : !save.words.trim() ? 'Add a word to start.' : !save.ends.length ? 'Pick at least one ending.' : save.match ? 'No word starts with the same letter as an ending you picked.' : 'Use letters, numbers and hyphens in your words.';
  else if (!four && n > MOST) why = more ? `${n} names to try, ${MOST} at a time.` : `That makes ${n} names. Dibs checks the first ${MOST}.`;
  return { n, label, why };
}

/* ---- the form ---- */
export function addWords(more) { set({ words: [...new Set([...save.words.split(/[\s,;]+/).filter(Boolean), ...more])].join(' ') }); }
export function flipWord(w) { if (list().includes(w)) set({ words: save.words.split(/[\s,;]+/).filter(x => x && clean(x) !== w).join(' ') }); else addWords([w]); }
export function clearWords() { const old = save.words; if (!old) return; set({ words: '' }); toast('Words cleared', 'Undo', () => set({ words: old })); }
/** Turns the last word into a pattern, or back again. */
export function shape(kind) {
  const all = save.words.trim().split(/[\s,;]+/), last = clean(all.pop() || '').split('.')[0];
  if (!last) return;
  if (kind === 'both') { const other = all.pop(); if (!other) return; all.push(cleanTerm(other).replace(/\*/g, '') + '+' + last); } else all.push(kind === 'after' ? last + '*' : '*' + last);
  set({ words: all.join(' ') });
}
export const flipEnd = end => set({ ends: save.ends.includes(end) ? save.ends.filter(e => e !== end) : [...save.ends, end] });
export const flipSet = ends => set({ ends: ends.every(e => save.ends.includes(e)) ? save.ends.filter(e => !ends.includes(e)) : [...new Set([...save.ends, ...ends])] });
/** Adds an ending that isn't in the lists. Gives what to tell the person, and whether it worked. */
export async function addEnd(text) {
  const end = clean(text);
  if (!end) return { say: '' };
  const { ok, base } = await lookUpEnding(end);
  if (!ok) return { say: ok === false ? `.${end} isn’t a real ending.` : `Couldn’t look up .${end}. Check your connection.` };
  if (!SETS.some(s => s[1].includes(end)) && !save.extra.includes(end)) save.extra = [end, ...save.extra];
  set({ ends: [...new Set([...save.ends, end])] });
  return { ok, say: `Added .${end}.` + (base ? ' Some endings belong to one company or country, so check who can buy it.' : '') };
}

/* ---- searching ---- */
const update = (s, got) => { delete s.cost; delete s.premium; Object.assign(s, got, { when: Date.now() }); };
const clock = t => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
/** Starts the search. Gives false if it couldn't. */
export function search() {
  if (live.run) return true;
  if (!navigator.onLine) { toast('You’re offline. Your shortlist and last results are still here.'); return false; }
  const some = names().slice(0, MOST);
  if (!some.length) return false;
  // "Find more" keeps what the last search found.
  const four = save.mode === 'four', key = searchKey(), many = !!key, run = newRun(some, { quick: many });
  const found = many && key === lastKey ? save.found.filter(p => p.is === 'free' || p.is === 'maybe') : [];
  lastKey = key;
  Object.assign(live, { run, total: some.length, done: 0, pause: '' });
  set({ found, when: Date.now(), show: 'free' });
  Promise.race([run.over, Promise.all(some.map(async p => {
    const got = await run.check(p.name, p.end).catch(() => ({ is: 'unknown' }));
    if (!got || run.stopped) return;
    live.done++;
    if (many && got.is !== 'unknown') tried.add(p.name);
    found.push({ ...p, ...got });
    const star = save.stars.find(s => s.name === p.name);
    if (star) update(star, got);
    soon();
  }))]).then(() => {
    const till = restUntil();
    if (till && !run.stopped) live.pause = many ? `Vercel only checks so many names at once, so this stopped at ${live.done} of ${live.total}. Carry on after ${clock(till + 30e3)}.` : `Vercel only prices so many names at once. Check again after ${clock(till + 30e3)} for the rest of the real prices.`;
    live.run = null;
    set({});
  });
  return true;
}
export const stop = () => live.run?.stop();
/** Looks one name up on its own, for its page. */
export async function lookUp(p) {
  const got = await newRun([p], { fresh: true }).check(p.name, p.end).catch(() => null) || { is: 'unknown' };
  for (const s of [...save.stars, ...save.found]) if (s.name === p.name) update(s, got);
  set({});
  return { ...p, ...got, when: Date.now() };
}

/* ---- prices ---- */
export const money = n => '$' + n.toLocaleString('en-US', n % 1 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : {});
export const yearly = c => c[0] === c[1] ? `${money(c[0])} a year` : `${money(c[0])}, then ${money(c[1])} a year`;
export const five = c => c[0] + c[1] * 4;
export const gone = p => p.is === 'taken' || p.is === 'held';
// `p.cost` is the real price of that name. Without it, all we have is what the ending usually costs.
export const priceOf = p => p.cost || PRICES[p.end];
const total5 = p => priceOf(p) ? five(priceOf(p)) : 1e9;
export const SAY = { free: 'Free', taken: 'Taken', held: 'Not for sale', maybe: 'Maybe free', unknown: 'Couldn’t check' };

/* ---- results ---- */
export const SHOWS = [['free', 'Free'], ['maybe', 'Maybe'], ['taken', 'Taken'], ['all', 'All']];
export const SORTS = [['price', 'Cheapest over five years'], ['short', 'Shortest first'], ['az', 'A to Z']];
export const LIMITS = [['std', 'No premium names'], ['0', 'Any price'], ['10', 'Under $10 a year'], ['15', 'Under $15 a year'], ['30', 'Under $30 a year']];
const az = (a, b) => a.name < b.name ? -1 : 1;
const BY = { price: (a, b) => gone(a) - gone(b) || total5(a) - total5(b) || az(a, b), short: (a, b) => a.name.length - b.name.length || az(a, b), az };
// A name fits a limit only if no year costs more than it, the first included.
const fits = p => gone(p) || save.under === '0' || (save.under === 'std' ? !p.premium : !!priceOf(p) && Math.max(...priceOf(p)) <= +save.under);
const kind = p => p.is === 'held' ? 'taken' : p.is;
export function results() {
  const f = save.found, count = { all: f.length, free: 0, maybe: 0, taken: 0, unknown: 0 };
  for (const p of f) count[kind(p)]++;
  const some = f.filter(p => save.show === 'all' || kind(p) === save.show), rows = some.filter(fits).sort(BY[save.sort] || BY.price);
  return { rows, count, hidden: some.length - rows.length };
}

/* ---- shortlist ---- */
export const starred = name => save.stars.some(s => s.name === name);
export const stars = () => [...save.stars].sort(az);
export function star(p) {
  const old = save.stars;
  if (!starred(p.name)) return set({ stars: [...old, { name: p.name, word: p.word, end: p.end, is: p.is, cost: p.cost, premium: p.premium, when: p.when || save.when }] });
  set({ stars: old.filter(s => s.name !== p.name) });
  toast(`${p.name} removed`, 'Undo', () => set({ stars: [...save.stars.filter(s => s.name !== p.name), old.find(s => s.name === p.name)] }));
}
export async function recheck() {
  if (!navigator.onLine) return toast('You’re offline. Try again when you’re connected.');
  live.rechecking = true; tell();
  const some = save.stars, run = newRun(some, { fresh: true });
  await Promise.all(some.map(async p => { update(p, await run.check(p.name, p.end).catch(() => null) || { is: 'unknown' }); soon(); }));
  live.rechecking = false; set({}); toast('Shortlist checked');
}
export const describe = p => gone(p) ? SAY[p.is] : `${SAY[p.is]}${p.premium ? ', premium' : ''}${priceOf(p) ? `, ${p.cost ? '' : 'usually '}${yearly(priceOf(p))}` : ''}`;
export const starText = () => stars().map(p => `${p.name} (${describe(p)})`).join('\n');
export async function copy(text, say) { try { await navigator.clipboard.writeText(text); toast(say); } catch { toast('Couldn’t copy. Your browser blocked it.'); } }
/** The phone's own Share menu where there is one, or else copying. */
export async function share(data, say) {
  if (navigator.share) { try { await navigator.share(data); return; } catch (e) { if (e.name === 'AbortError') return; } }
  copy([data.text, data.url].filter(Boolean).join('\n'), say);
}
export const when = t => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
