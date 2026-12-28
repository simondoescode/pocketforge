import { REGISTRY, PRICES, PRICES_ON, SETS, PACKS } from './data.js';
import { newRun, lookUpEnding, restUntil } from './check.js';
import { fourLetters, similar } from './words.js';

const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const MOST = 300, KEY = 'dibs';

const save = { words: '', ends: ['link', 'page', 'fun', 'surf'], extra: [], match: false, show: 'free', sort: 'price', under: 'std', real: false, mode: 'mine', kind: 'made', at: ['', '', '', ''], found: [], when: 0, stars: [] };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY))); } catch {}
if (!save.real) { save.real = true; save.under = 'std'; }   // saved before Dibs knew real prices
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };

let wide = false, run = null, tab = 'find', total = 0, done = 0;

/* ---- names ---- */
const clean = w => w.toLowerCase().replace(/^https?:\/\//, '').replace(/[^a-z0-9.-]/g, '').replace(/^[-.]+|[-.]+$/g, '');
const good = w => /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/.test(w);
function split(full) {
  const bits = full.split('.'), two = bits.length > 2 && /^(co|org|me)\.uk$/.test(bits.slice(-2).join('.'));
  const end = bits.slice(two ? -2 : -1).join('.');
  return { word: bits[bits.length - (two ? 3 : 2)], end };
}
// Every word with every ending. Something typed with a dot, like faff.fun, is checked just as it is.
function pairs() {
  if (save.mode === 'four') return fours();
  const out = new Map();
  const add = (word, end) => { if (good(word)) out.set(word + '.' + end, { name: word + '.' + end, word, end }); };
  for (const raw of save.words.split(/[\s,;]+/)) {
    const w = clean(raw);
    if (!w) continue;
    if (w.includes('.')) { const s = split(w); add(s.word, s.end); continue; }
    for (const end of save.ends) if (!save.match || w[0] === end[0]) add(w, end);
  }
  return [...out.values()];
}

/* ---- four letters ---- */
// There can be thousands, so each search takes the next few hundred that haven't been tried since the page opened.
const tried = new Set();
let pool = [], poolFor = '';
const fourKey = () => save.kind + save.at.map(c => c || '_').join('');
function fours() {
  if (poolFor !== fourKey()) { poolFor = fourKey(); pool = fourLetters(save.kind, save.at); }
  const out = [];
  for (const word of pool) {
    for (const end of save.ends) {
      const name = word + '.' + end;
      if ((!save.match || word[0] === end[0]) && !tried.has(name)) out.push({ name, word, end });
    }
    if (out.length > MOST) break;
  }
  return out;
}
const searchKey = () => save.mode === 'four' ? [fourKey(), save.match, ...save.ends].join() : '';
let lastKey = '';
const boxes = [...$('at').children];
boxes.forEach((b, i) => {
  b.value = save.at[i];
  b.oninput = () => {
    const c = b.value.toLowerCase().replace(/[^a-z]/g, '').slice(-1);
    b.value = save.at[i] = c;
    keep(); drawGo();
    if (c) boxes[i + 1]?.focus();
  };
  b.onfocus = () => b.select();
  b.onkeydown = e => { if (e.key === 'Backspace' && !b.value && i) { e.preventDefault(); boxes[i - 1].focus(); } };
});
$('anyat').onclick = () => { save.at = ['', '', '', '']; boxes.forEach(b => { b.value = ''; }); keep(); drawGo(); };
const KINDS = { made: 'Invented words you can say, like bova or zeek. The best chance of a cheap one.', real: 'Words from the dictionary. Most are taken or premium.', any: 'Any four letters, like xqof.' };
function drawMode() {
  for (const b of $('mode').children) b.setAttribute('aria-pressed', b.dataset.m === save.mode);
  for (const b of $('kind').children) b.setAttribute('aria-pressed', b.dataset.k === save.kind);
  $('mine').hidden = save.mode === 'four'; $('four').hidden = save.mode !== 'four';
  $('kindsay').textContent = KINDS[save.kind];
}
for (const b of $('mode').children) b.onclick = () => { save.mode = b.dataset.m; drawMode(); changed(); grow(); };
for (const b of $('kind').children) b.onclick = () => { save.kind = b.dataset.k; drawMode(); changed(); };

/* ---- similar words ---- */
let about = '';
const typed = () => [...new Set(save.words.split(/[\s,;]+/).map(w => clean(w).split('.')[0]).filter(Boolean))];
function setWords(list) { save.words = $('words').value = list.join(' '); grow(); keep(); drawGo(); }
async function drawLike() {
  if ($('like').hidden) return;
  const mine = typed();
  if (!mine.includes(about)) about = mine[mine.length - 1] || '';
  const now = about;
  $('about').replaceChildren(...mine.map(w => {
    const b = el('button', 'end', w); b.type = 'button'; b.setAttribute('aria-pressed', w === now);
    b.onclick = () => { about = w; drawLike(); };
    return b;
  }));
  if (!now) { $('alike').replaceChildren(); $('likesay').textContent = 'Type a word above first.'; return; }
  let got;
  try { got = await similar(now); } catch { $('alike').replaceChildren(); $('likesay').textContent = 'Couldn’t open the thesaurus. Check your connection and try again.'; return; }
  if (now !== about || $('like').hidden) return;
  $('likesay').textContent = got.length ? `Like “${now}”. Tap to add a word, or tap again to take it out.` : `Nothing like “${now}” in the thesaurus. Try another word.`;
  $('alike').replaceChildren(...got.map(w => {
    const b = el('button', 'chip', w); b.type = 'button'; b.setAttribute('aria-pressed', mine.includes(w));
    b.onclick = () => {
      const on = b.getAttribute('aria-pressed') === 'true', raw = save.words.split(/[\s,;]+/).filter(Boolean);
      setWords(on ? raw.filter(x => clean(x) !== w) : [...raw, w]);
      b.setAttribute('aria-pressed', !on);
    };
    return b;
  }));
}
$('alikes').onclick = () => {
  const on = $('like').hidden;
  $('like').hidden = !on; $('alikes').setAttribute('aria-expanded', on);
  if (on) { about = ''; $('likesay').textContent = 'Opening the thesaurus…'; }
  drawLike();
};

/* ---- the form ---- */
function drawForm() {
  $('packs').replaceChildren(...PACKS.map(([name, list]) => {
    const b = el('button', 'chip', '+ ' + name); b.type = 'button';
    b.onclick = () => {
      const have = new Set(save.words.split(/[\s,;]+/).filter(Boolean));
      list.forEach(w => have.add(w));
      save.words = $('words').value = [...have].join(' '); grow(); changed(); drawLike();
    };
    return b;
  }));
  $('sets').replaceChildren(...SETS.map(([name, list]) => {
    const all = list.every(e => save.ends.includes(e)), b = el('button', 'chip', name);
    b.type = 'button'; b.setAttribute('aria-pressed', all);
    b.onclick = () => { save.ends = all ? save.ends.filter(e => !list.includes(e)) : [...new Set([...save.ends, ...list])]; changed(); };
    return b;
  }));
  const known = [...new Set([...save.extra, ...SETS.flatMap(s => s[1])])];
  // Only the picked ones show until asked, so the Check button stays close.
  const all = el('button', 'chip', wide ? 'Show fewer' : `Show all ${known.length}`); all.type = 'button'; all.setAttribute('aria-expanded', wide);
  all.onclick = () => { wide = !wide; drawForm(); $('ends').lastChild.focus({ preventScroll: !wide }); };
  $('ends').replaceChildren(...known.filter(e => wide || save.ends.includes(e)).map(end => {
    const on = save.ends.includes(end), b = el('button', 'end', '.' + end);
    b.type = 'button'; b.setAttribute('aria-pressed', on);
    b.onclick = () => { save.ends = on ? save.ends.filter(e => e !== end) : [...save.ends, end]; changed(end); };
    return b;
  }), all);
}
function drawGo() {
  const n = pairs().length, b = $('go');
  b.classList.toggle('stop', !!run);
  const four = save.mode === 'four';
  b.textContent = run ? 'Stop' : four ? (n && searchKey() === lastKey ? 'Find more' : 'Find 4-letter names') : n ? `Check ${Math.min(n, MOST)} name${n === 1 ? '' : 's'}` : 'Check names';
  b.disabled = !run && !n;
  $('picked').textContent = save.ends.length ? `${save.ends.length} picked` : 'none picked';
  $('hint').textContent = run ? '' : four ? (n ? '' : !save.ends.length ? 'Pick at least one ending.' : !pool.length ? 'No word fits those letters.' : save.match && !pool.some(w => save.ends.some(e => e[0] === w[0])) ? 'No word starts with the same letter as an ending you picked.' : 'That’s all of them. Change the letters or endings for more.') : n > MOST ? `That makes ${n}. Dibs checks the first ${MOST}, so trim the words or endings to reach the rest.`
    : !n && save.words.trim() ? (save.match && save.ends.length ? 'No word starts with the same letter as an ending you picked.' : 'Pick at least one ending.') : '';
}
function changed(focus) {
  keep(); drawForm(); drawGo();
  if (focus) [...$('ends').children].find(b => b.textContent === '.' + focus)?.focus({ preventScroll: true });
}
const grow = () => { const t = $('words'); t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 2, 220) + 'px'; };

$('words').value = save.words;
$('words').oninput = () => { save.words = $('words').value; grow(); keep(); drawGo(); };
$('words').onchange = drawLike;
$('clear').onclick = () => { save.words = $('words').value = ''; grow(); changed(); drawLike(); $('words').focus(); };
$('match').checked = save.match;
$('match').onchange = () => { save.match = $('match').checked; changed(); };
$('none').onclick = () => { save.ends = []; changed(); };
$('add').onsubmit = async e => {
  e.preventDefault();
  const end = clean($('more').value);
  if (!end) return;
  $('addsay').textContent = 'Looking up .' + end + '…';
  const { ok, base } = await lookUpEnding(end);
  if (!ok) { $('addsay').textContent = ok === false ? `.${end} isn’t a real ending.` : `Couldn’t look up .${end}. Check your connection.`; return; }
  if (!SETS.some(s => s[1].includes(end)) && !save.extra.includes(end)) save.extra.unshift(end);
  if (!save.ends.includes(end)) save.ends.push(end);
  $('more').value = '';
  $('addsay').textContent = `Added .${end}.` + (base ? ' Some endings belong to one company or country, so check who can buy it.' : ' It has no public lookup, so names will say “maybe” at best.');
  changed();
};

/* ---- searching ---- */
$('go').onclick = async () => {
  if (run) { run.stop(); return; }
  if (!navigator.onLine) { $('hint').textContent = 'You’re offline. Your shortlist and last results are still here.'; return; }
  const list = pairs().slice(0, MOST);
  if (!list.length) return;
  $('words').blur();
  // "Find more" keeps what the last search found.
  const four = save.mode === 'four', key = searchKey();
  save.found = four && key === lastKey ? save.found.filter(p => p.is === 'free' || p.is === 'maybe') : [];
  lastKey = key; $('limit').textContent = ''; save.when = Date.now(); total = list.length; done = 0;
  const mine = run = newRun(list, four);
  drawGo(); draw();
  $('results').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  await Promise.race([mine.over, Promise.all(list.map(async p => {
    const got = await mine.check(p.name, p.end).catch(() => ({ is: 'unknown' }));
    if (!got || mine.stopped) return;
    done++;
    if (four && got.is !== 'unknown') tried.add(p.name);
    save.found.push({ ...p, ...got });
    const star = save.stars.find(s => s.name === p.name);
    if (star) update(star, got);
    soon();
  }))]);
  run = null; keep(); drawGo(); draw();
  const till = restUntil();
  if (till && !mine.stopped) {
    const at = new Date(till + 30e3).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    $('limit').textContent = four ? `Vercel only checks so many names at once, so this search stopped at ${done} of ${total}. Carry on after ${at}.` : `Vercel only prices so many names at once. Check again after ${at} for the real prices of the rest.`;
  }
};
const update = (s, got) => { delete s.cost; delete s.premium; Object.assign(s, got, { when: Date.now() }); };
let due = 0;
const soon = () => { due ||= setTimeout(() => { due = 0; draw(); }, 150); };

/* ---- results ---- */
const SAY = { free: 'Not registered', taken: 'Taken', held: 'Not for sale', maybe: 'Maybe free', unknown: 'Couldn’t check' };
const money = n => '$' + n.toLocaleString('en-US', n % 1 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : {});
// `p.cost` is the real price of that name. Without it, all we have is what the ending usually costs.
const yearly = c => c[0] === c[1] ? `${money(c[0])} a year` : `${money(c[0])}, then ${money(c[1])} a year`;
const cost = p => p.cost ? yearly(p.cost) : PRICES[p.end] ? 'usually ' + yearly(PRICES[p.end]) + ', not checked' : 'no price';
const gone = p => p.is === 'taken' || p.is === 'held';
const five = c => c[0] + c[1] * 4;
const priceOf = p => p.cost || PRICES[p.end];
const total5 = p => priceOf(p) ? five(priceOf(p)) : 1e9;
// A name fits a limit only if no year costs more than it, the first included.
const fits = p => gone(p) || save.under === '0' || (save.under === 'std' ? !p.premium : !!priceOf(p) && Math.max(...priceOf(p)) <= +save.under);
const kind = p => p.is === 'held' ? 'taken' : p.is;
const by = {
  price: (a, b) => gone(a) - gone(b) || total5(a) - total5(b) || by.az(a, b),
  short: (a, b) => a.name.length - b.name.length || by.az(a, b),
  az: (a, b) => a.name < b.name ? -1 : 1,
};
const starred = name => save.stars.some(s => s.name === name);
function star(p) {
  save.stars = starred(p.name) ? save.stars.filter(s => s.name !== p.name) : [...save.stars, { name: p.name, word: p.word, end: p.end, is: p.is, cost: p.cost, premium: p.premium, when: save.when }];
  keep(); draw();
}

// Rows are kept and moved, never rebuilt, so a tap still lands while results are coming in.
const rows = { find: new Map(), list: new Map() };
function row(where, p) {
  let r = rows[where].get(p.name);
  if (!r) {
    r = el('li', 'row');
    const open = el('button', 'name'), s = el('button', 'star'); open.type = s.type = 'button';
    const words = el('span', 'words'), full = el('b');
    full.append(el('span', '', p.word), el('span', 'tld', '.' + p.end));
    words.append(full, el('em', '', 'Premium'), el('small'));
    open.append(el('i', 'dot'), words);
    r.append(open, s);
    rows[where].set(p.name, r);
  }
  const on = starred(p.name), [open, s] = r.children;
  r.dataset.is = p.is;
  open.querySelector('small').textContent = gone(p) ? SAY[p.is] : p.is === 'free' && p.cost ? cost(p) : SAY[p.is] + ' · ' + cost(p);
  open.querySelector('em').hidden = !p.premium;
  open.onclick = () => detail(p);
  s.textContent = on ? '★' : '☆'; s.setAttribute('aria-pressed', on); s.setAttribute('aria-label', (on ? 'Remove from' : 'Add to') + ' shortlist: ' + p.name);
  s.onclick = () => star(p);
  return r;
}
function place(ul, want) {
  want.forEach((r, i) => { if (ul.children[i] !== r) ul.insertBefore(r, ul.children[i] || null); });
  while (ul.children.length > want.length) ul.lastChild.remove();
}
const day = t => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

function draw() {
  const f = save.found, count = k => f.filter(p => kind(p) === k).length;
  $('results').hidden = !run && !f.length && !total;
  for (const b of $('show').children) {
    const k = b.dataset.k;
    b.setAttribute('aria-pressed', save.show === k);
    b.textContent = `${b.dataset.say} ${k === 'all' ? f.length : count(k)}`;
  }
  $('bar').hidden = !run; $('bar').max = total || 1; $('bar').value = done;
  $('status').textContent = run ? `Checked ${done} of ${total}` : f.length ? `Checked ${day(save.when)}` : '';
  const shown = f.filter(p => save.show === 'all' || kind(p) === save.show), list = shown.filter(fits).sort(by[save.sort]);
  const less = shown.length - list.length;
  $('less').hidden = !less;
  $('less').textContent = save.under === 'std' ? `${less} premium name${less === 1 ? '' : 's'} hidden. Show ${less === 1 ? 'it' : 'them'}` : `${less} over that price hidden. Show ${less === 1 ? 'it' : 'them'}`;
  place($('found'), list.map(p => row('find', p)));
  $('empty').hidden = !!list.length || !!run;
  $('empty').textContent = !f.length ? 'No names checked yet.' : less ? (save.under === 'std' ? 'Every free name here is premium. Longer or odder words cost less.' : 'Nothing under that price.')
    : save.show === 'free' && count('maybe') ? 'None confirmed free. Look under Maybe for names the registry wouldn’t confirm.' : 'Nothing here. Try more words or other endings.';

  const stars = [...save.stars].sort(by.az);
  place($('stars'), stars.map(p => row('list', p)));
  $('nostars').hidden = !!stars.length; $('tools').hidden = !stars.length;
  $('count').textContent = stars.length || '';
}
for (const b of $('show').children) b.onclick = () => { save.show = b.dataset.k; keep(); draw(); };
for (const k of ['sort', 'under']) { $(k).value = save[k]; $(k).onchange = () => { save[k] = $(k).value; keep(); draw(); }; }

$('less').onclick = () => { $('under').value = save.under = '0'; keep(); draw(); };

/* ---- one name ---- */
const TELL = {
  free: 'The registry has no record of this name, but Dibs couldn’t get its real price. It may be reserved or premium, so check before you get attached.',
  priced: 'You can register this name now, at the price below.',
  premium: 'You can register this name, but the registry charges extra for it because it’s a sought-after word.',
  held: 'Nobody has registered this name, but it isn’t for sale. The registry has probably kept it back.',
  maybe: 'Nothing is set up on this name, but the registry didn’t confirm it’s free. It could be owned and unused.',
  taken: 'Someone already owns this name.',
  unknown: 'The lookup didn’t get an answer. Try again in a minute, or check at a registrar.',
};
function detail(p) {
  $('dname').replaceChildren(p.word, el('span', 'tld', '.' + p.end));
  $('dis').textContent = SAY[p.is]; $('sheet').dataset.is = p.is;
  $('dtell').textContent = TELL[p.is === 'free' && p.cost ? p.premium ? 'premium' : 'priced' : p.is];
  const c = !gone(p) && priceOf(p), usual = PRICES[p.end];
  $('dcost').hidden = !c;
  if (c) { $('first').textContent = money(c[0]); $('after').textContent = money(c[1]); $('five').textContent = money(five(c)); }
  $('dfrom').hidden = !c;
  $('dfrom').textContent = !c ? '' : !p.cost ? `The usual price for .${p.end} at Porkbun. This name could cost more.`
    : `Vercel’s price for this exact name.` + (!usual ? '' : p.premium ? ` An ordinary .${p.end} is about ${yearly(usual)}.` : ` Porkbun usually charges ${yearly(usual)}.`);
  $('verc').href = 'https://vercel.com/domains/search?q=' + p.name;
  $('pork').href = 'https://porkbun.com/checkout/search?q=' + p.name;
  $('cheap').href = 'https://www.namecheap.com/domains/registration/results/?domain=' + p.name;
  const label = () => { $('dstar').textContent = starred(p.name) ? 'Remove from shortlist' : 'Add to shortlist'; };
  label(); $('dstar').onclick = () => { star(p); label(); };
  $('sheet').showModal();
}
$('sheet').onclick = e => { if (e.target === $('sheet')) $('sheet').close(); };
$('shut').onclick = () => $('sheet').close();

/* ---- shortlist ---- */
$('copy').onclick = async () => {
  const text = [...save.stars].sort(by.az).map(p => `${p.name} (${SAY[p.is].toLowerCase()}${gone(p) ? '' : ', ' + (p.premium ? 'premium, ' : '') + cost(p)})`).join('\n');
  try { await navigator.clipboard.writeText(text); $('copy').textContent = 'Copied'; } catch { $('copy').textContent = 'Couldn’t copy'; }
  setTimeout(() => { $('copy').textContent = 'Copy list'; }, 1600);
};
$('again').onclick = async () => {
  const b = $('again');
  if (!navigator.onLine) { b.textContent = 'You’re offline'; setTimeout(() => { b.textContent = 'Check again'; }, 1600); return; }
  b.disabled = true; b.textContent = 'Checking…';
  const go = newRun(save.stars);
  await Promise.all(save.stars.map(async p => { update(p, await go.check(p.name, p.end).catch(() => ({ is: 'unknown' }))); soon(); }));
  keep(); draw(); b.disabled = false; b.textContent = 'Check again';
};

function goTab(t) {
  tab = t;
  for (const k of ['find', 'list']) { $(k).hidden = k !== t; $('t-' + k).setAttribute('aria-current', k === t ? 'page' : 'false'); }
  scrollTo(0, 0);
}
$('t-find').onclick = () => goTab('find');
$('t-list').onclick = () => goTab('list');
window.pfBack = { deep: () => tab !== 'find', go: () => goTab('find') };

$('priced').textContent = PRICES_ON;
drawMode(); drawForm(); drawGo(); draw(); grow(); goTab('find');
