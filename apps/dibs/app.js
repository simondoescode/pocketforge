import { REGISTRY, PRICES, PRICES_ON, SETS, PACKS } from './data.js';
import { newRun, lookUpEnding } from './check.js';

const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const MOST = 300, KEY = 'dibs';

const save = { words: '', ends: ['link', 'page', 'fun', 'surf'], extra: [], match: false, show: 'free', sort: 'price', under: '0', found: [], when: 0, stars: [] };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY))); } catch {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };

let wide = false, run = null, tab = 'find', total = 0;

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

/* ---- the form ---- */
function drawForm() {
  $('packs').replaceChildren(...PACKS.map(([name, list]) => {
    const b = el('button', 'chip', '+ ' + name); b.type = 'button';
    b.onclick = () => {
      const have = new Set(save.words.split(/[\s,;]+/).filter(Boolean));
      list.forEach(w => have.add(w));
      save.words = $('words').value = [...have].join(' '); grow(); changed();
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
  b.textContent = run ? 'Stop' : n ? `Check ${Math.min(n, MOST)} name${n === 1 ? '' : 's'}` : 'Check names';
  b.disabled = !run && !n;
  $('picked').textContent = save.ends.length ? `${save.ends.length} picked` : 'none picked';
  $('hint').textContent = run ? '' : n > MOST ? `That makes ${n}. Dibs checks the first ${MOST}, so trim the words or endings to reach the rest.`
    : !n && save.words.trim() ? (save.match && save.ends.length ? 'No word starts with the same letter as an ending you picked.' : 'Pick at least one ending.') : '';
}
function changed(focus) {
  keep(); drawForm(); drawGo();
  if (focus) [...$('ends').children].find(b => b.textContent === '.' + focus)?.focus({ preventScroll: true });
}
const grow = () => { const t = $('words'); t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 2, 220) + 'px'; };

$('words').value = save.words;
$('words').oninput = () => { save.words = $('words').value; grow(); keep(); drawGo(); };
$('clear').onclick = () => { save.words = $('words').value = ''; grow(); changed(); $('words').focus(); };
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
  save.found = []; save.when = Date.now(); total = list.length;
  const mine = run = newRun();
  drawGo(); draw();
  $('results').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  await Promise.race([mine.over, Promise.all(list.map(async p => {
    const is = await mine.check(p.name, p.end).catch(() => 'unknown');
    if (!is || mine.stopped) return;
    save.found.push({ ...p, is });
    const star = save.stars.find(s => s.name === p.name);
    if (star) { star.is = is; star.when = Date.now(); }
    soon();
  }))]);
  run = null; keep(); drawGo(); draw();
};
let due = 0;
const soon = () => { due ||= setTimeout(() => { due = 0; draw(); }, 150); };

/* ---- results ---- */
const SAY = { free: 'Not registered', taken: 'Taken', maybe: 'Maybe free', unknown: 'Couldn’t check' };
const money = n => '$' + n.toFixed(2);
const cost = end => { const p = PRICES[end]; return !p ? 'No price' : 'from ' + (p[0] === p[1] ? `${money(p[0])} a year` : `${money(p[0])}, then ${money(p[1])} a year`); };
const keepCost = p => PRICES[p.end]?.[1] ?? 1e6;
const by = {
  price: (a, b) => keepCost(a) - keepCost(b) || by.az(a, b),
  short: (a, b) => a.name.length - b.name.length || by.az(a, b),
  az: (a, b) => a.name < b.name ? -1 : 1,
};
const starred = name => save.stars.some(s => s.name === name);
function star(p) {
  save.stars = starred(p.name) ? save.stars.filter(s => s.name !== p.name) : [...save.stars, { name: p.name, word: p.word, end: p.end, is: p.is, when: save.when }];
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
    words.append(full, el('small'));
    open.append(el('i', 'dot'), words);
    r.append(open, s);
    rows[where].set(p.name, r);
  }
  const on = starred(p.name), [open, s] = r.children;
  r.dataset.is = p.is;
  open.querySelector('small').textContent = SAY[p.is] + (p.is === 'taken' ? '' : ' · ' + cost(p.end));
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
  const f = save.found, count = k => f.filter(p => p.is === k).length;
  $('results').hidden = !run && !f.length;
  for (const b of $('show').children) {
    const k = b.dataset.k;
    b.setAttribute('aria-pressed', save.show === k);
    b.textContent = `${b.dataset.say} ${k === 'all' ? f.length : count(k)}`;
  }
  $('bar').hidden = !run; $('bar').max = total || 1; $('bar').value = f.length;
  $('status').textContent = run ? `Checked ${f.length} of ${total}` : f.length ? `Checked ${day(save.when)}` : '';
  const list = f.filter(p => (save.show === 'all' || p.is === save.show) && (save.under === '0' || keepCost(p) <= +save.under)).sort(by[save.sort]);
  place($('found'), list.map(p => row('find', p)));
  $('empty').hidden = !!list.length || !!run;
  $('empty').textContent = save.under !== '0' && f.some(p => save.show === 'all' || p.is === save.show) ? 'Nothing under that price. Raise the limit to see the rest.'
    : save.show === 'free' && count('maybe') ? 'None confirmed free. Look under Maybe for names the registry wouldn’t confirm.' : 'Nothing here. Try more words or other endings.';

  const stars = [...save.stars].sort(by.az);
  place($('stars'), stars.map(p => row('list', p)));
  $('nostars').hidden = !!stars.length; $('tools').hidden = !stars.length;
  $('count').textContent = stars.length || '';
}
for (const b of $('show').children) b.onclick = () => { save.show = b.dataset.k; keep(); draw(); };
for (const k of ['sort', 'under']) { $(k).value = save[k]; $(k).onchange = () => { save[k] = $(k).value; keep(); draw(); }; }

/* ---- one name ---- */
const TELL = {
  free: 'The registry has no record of this name. It may still be reserved or sold at a premium price, so check the price before you get attached.',
  maybe: 'Nothing is set up on this name, but the registry didn’t confirm it’s free. It could be owned and unused.',
  taken: 'Someone already owns this name.',
  unknown: 'The lookup didn’t get an answer. Try again in a minute, or check at a registrar.',
};
function detail(p) {
  $('dname').replaceChildren(p.word, el('span', 'tld', '.' + p.end));
  $('dis').textContent = SAY[p.is]; $('sheet').dataset.is = p.is;
  $('dtell').textContent = TELL[p.is];
  const c = p.is !== 'taken' && PRICES[p.end];
  $('dcost').hidden = !c;
  if (c) { $('first').textContent = money(c[0]); $('after').textContent = money(c[1]); $('five').textContent = money(c[0] + c[1] * 4); }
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
  const text = [...save.stars].sort(by.az).map(p => `${p.name} (${SAY[p.is].toLowerCase()}, ${cost(p.end)})`).join('\n');
  try { await navigator.clipboard.writeText(text); $('copy').textContent = 'Copied'; } catch { $('copy').textContent = 'Couldn’t copy'; }
  setTimeout(() => { $('copy').textContent = 'Copy list'; }, 1600);
};
$('again').onclick = async () => {
  const b = $('again');
  if (!navigator.onLine) { b.textContent = 'You’re offline'; setTimeout(() => { b.textContent = 'Check again'; }, 1600); return; }
  b.disabled = true; b.textContent = 'Checking…';
  const go = newRun();
  await Promise.all(save.stars.map(async p => { p.is = await go.check(p.name, p.end).catch(() => 'unknown'); p.when = Date.now(); soon(); }));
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
drawForm(); drawGo(); draw(); grow(); goTab('find');
