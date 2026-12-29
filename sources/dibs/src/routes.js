// Links to places in the app. The address always says what is on the screen, and opening it goes straight back there.
//
//   #/?words=tinker,faff&ends=link,page     the words and endings to check (&match=1 for the same first letter)
//   #/?words=apple*,*berry,apple%2Bpay      patterns: starts with, ends with, both words
//   #/four?kind=real&letters=z__y&ends=fun  four-letter names; kind is made, real or any
//   #/endings                               picking endings
//   #/similar  #/similar/tinker             words like one of yours
//   #/results?show=taken&sort=az&price=10   the last results; price is std (no premium), any, 10, 15 or 30
//   #/name/faff.page                        one name, looked up when it opens
//   #/shortlist  #/about
import { save, set, watch, clean, cleanTerm, split, SHOWS, SORTS, LIMITS } from './core.js';

const OVER = ['endings', 'similar', 'name', 'about'];   // these open on top of the screen below
const keys = l => l.map(x => x[0]), undo = t => { try { return decodeURIComponent(t); } catch { return ''; } };

// Where you are, as the steps that back goes through. The first is always the search.
let steps = [{ at: 'search' }];
export const top = () => steps[steps.length - 1];
export const base = () => steps.findLast(s => !OVER.includes(s.at)).at;
export const over = () => OVER.includes(top().at) ? top() : null;

export function go(at, more) {
  const next = { at, ...more };
  if (at === 'search') steps = [next];
  else if (!OVER.includes(at)) steps = [steps[0], next];
  else if (top().at === at) steps = [...steps.slice(0, -1), next];
  else steps = [...steps, next];
  put(); set({});
}
export function back() { if (steps.length > 1) { steps = steps.slice(0, -1); put(); set({}); } }

/** Goes where a link says, filling in the search or the filters it carries. Gives false if it isn't one of ours. */
function follow(hash) {
  const [, path, query] = /^#\/([^?]*)(?:\?(.*))?$/.exec(hash || '') || [];
  if (path === undefined) return false;
  const [first = '', rest = ''] = path.split('/').filter(Boolean).map(undo), q = new URLSearchParams(query), change = {};
  const ends = q.get('ends')?.split(',').map(clean).filter(Boolean);
  if (first === '' || first === 'four') {
    change.mode = first ? 'four' : 'mine';
    if (q.has('words')) change.words = q.get('words').split(/[\s,;]+/).map(cleanTerm).filter(Boolean).join(' ');
    if (ends) {
      change.ends = [...new Set(ends)];
      change.extra = [...new Set([...save.extra, ...ends])];
    }
    if (q.has('words') || q.has('letters') || ends) change.match = q.get('match') === '1';
    if (['made', 'real', 'any'].includes(q.get('kind'))) change.kind = q.get('kind');
    if (q.has('letters')) change.at = [0, 1, 2, 3].map(i => /[a-z]/.exec((q.get('letters')[i] || '').toLowerCase())?.[0] || '');
    set(change); go('search');
  } else if (first === 'results') {
    const price = q.get('price') === 'any' ? '0' : q.get('price');
    if (keys(SHOWS).includes(q.get('show'))) change.show = q.get('show');
    if (keys(SORTS).includes(q.get('sort'))) change.sort = q.get('sort');
    if (keys(LIMITS).includes(price)) change.under = price;
    set(change); go('results');
  } else if (first === 'shortlist') go('shortlist');
  else if (first === 'name') { const p = split(rest); if (!p) return false; go('name', { name: p.name }); }
  else if (first === 'similar') go('similar', { word: clean(rest) });
  else if (first === 'endings' || first === 'about') go(first);
  else return false;
  return true;
}

const enc = t => encodeURIComponent(t).replace(/%2C/g, ',');
export function searchRoute() {
  const four = save.mode === 'four', words = save.words.split(/[\s,;]+/).map(cleanTerm).filter(Boolean).join(',');
  const q = [!four && words && 'words=' + enc(words), four && 'kind=' + save.kind, four && save.at.some(Boolean) && 'letters=' + save.at.map(c => c || '_').join(''), save.ends.length && 'ends=' + enc(save.ends.join(',')), save.match && 'match=1'].filter(Boolean).join('&');
  const all = (four ? '#/four' : '#/') + (q && '?' + q);
  return all.length > 1800 ? (four ? '#/four' : '#/') : all;   // too long for an address, so it is only kept on the device
}
function now() {
  const s = top();
  if (s.at === 'search') return searchRoute();
  if (s.at === 'results') return `#/results?show=${save.show}&sort=${save.sort}&price=${save.under === '0' ? 'any' : save.under}`;
  return '#/' + s.at + (s.name ? '/' + s.name : s.word ? '/' + enc(s.word) : '');
}
const HOME = new URL('./', location.href).href;
export const linkTo = hash => HOME + hash;

/* The address is changed in place, and never added to the history: the back button has its own steps (see index.html).
   window.pfRoute is what it should say, so that moving through history can't bring an old one back. */
let later = 0;
function put() {
  clearTimeout(later); later = 0;
  const r = window.pfRoute = now();
  if (location.hash !== r) history.replaceState({ ...history.state, dibs: 1 }, '', r);
}
export function startRoutes(isWide) {
  if (!follow(location.hash)) put();
  // Browsers limit how often the address may change, so typing is followed a moment behind.
  watch(() => { if (!later && now() !== window.pfRoute) later = setTimeout(put, 400); });
  // A link that was typed or pasted in the address bar. Steps through history carry a state, and new links don't.
  addEventListener('hashchange', () => { if (history.state) return; const h = location.hash; history.replaceState({ dibs: 1 }, ''); if (!follow(h)) put(); });
  // On a wide screen the results sit beside the search, so going from one to the other isn't a step.
  window.pfBack = { deep: () => steps.length > 1 && !(top().at === 'results' && isWide()), go: back };
}
