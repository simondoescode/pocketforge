import { ITEMS, byCode } from './items.js';

const $ = id => document.getElementById(id);
const wait = ms => new Promise(r => setTimeout(r, ms));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(pointer: coarse)').matches;
const store = {
  get(k) { try { return localStorage.getItem('vendetta-' + k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('vendetta-' + k, v); } catch { /* private mode */ } }
};

/* ---------- sound: all synthesised ---------- */
let ac, muted = store.get('muted') === '1';
function audio() {
  if (muted) return null;
  try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch { return null; }
}
function tone(f, dur, { type = 'square', vol = .06, to = f, at = 0 } = {}) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur);
}
function noise(dur, freq, vol = .2, at = 0) {
  const a = audio(); if (!a) return;
  const n = Math.ceil(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f).connect(g).connect(a.destination); s.start(a.currentTime + at);
}
const sfx = {
  key: () => tone(880, .07, { vol: .04 }),
  no: () => { tone(200, .14); tone(150, .2, { at: .15 }); },
  coin: () => { tone(1900, .08, { type: 'triangle', vol: .14 }); tone(2500, .25, { type: 'triangle', vol: .12, at: .09 }); noise(.08, 3000, .3, .3); },
  motor: s => { for (let t = 0; t < s; t += .07) tone(72 + Math.random() * 6, .07, { type: 'sawtooth', vol: .07, at: t }); },
  snag: () => { noise(.12, 1400, .5); tone(320, .2, { to: 90, vol: .07 }); },
  thump: () => { tone(110, .2, { type: 'sine', to: 40, vol: .5 }); noise(.12, 300, .8); },
  clunk: () => { tone(150, .25, { type: 'sine', to: 45, vol: .5 }); noise(.2, 700, .8); noise(.1, 900, .4, .16); },
  open: () => [523, 659, 784].forEach((f, i) => tone(f, .16, { type: 'triangle', vol: .13, at: i * .09 })),
  claps: () => { for (let i = 0; i < 26; i++) noise(.05, 1100 + Math.random() * 900, .5, i * .11 + Math.random() * .08); }
};
const buzz = p => { try { navigator.vibrate?.(p); } catch { /* unsupported */ } };

/* ---------- gift links: everything lives after the #, which browsers never send to a server ---------- */
const clip = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
function encode(g) {
  const bytes = new TextEncoder().encode(JSON.stringify([g.code, g.line, g.level, g.to, g.from, g.msg]));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function decode(hash) {
  const m = /^#g=([\w-]+)/.exec(hash);
  if (!m) return null;
  try {
    const raw = atob(m[1].replace(/-/g, '+').replace(/_/g, '/'));
    const [code, line, level, to, from, msg] = JSON.parse(new TextDecoder().decode(Uint8Array.from(raw, c => c.charCodeAt(0))));
    const item = byCode(code); if (!item) return null;
    return { code, line: Math.abs(line | 0) % item.lines.length, level: Math.min(3, Math.max(1, level | 0)), to: clip(to, 24), from: clip(from, 24), msg: clip(msg, 140) };
  } catch { return null; }
}

/* ---------- build the machine ---------- */
const COIL = '<svg class="coil" viewBox="0 0 60 64" aria-hidden="true"><path d="M30 16a22 22 0 1 1-15 6l-5-5" fill="none" stroke="#231f3a" stroke-width="5"/><path d="M30 16a22 22 0 1 1-15 6l-5-5" fill="none" stroke="#c7cbd9" stroke-width="2.200"/></svg>';
for (let r = 0; r < 4; r++) {
  const row = document.createElement('div'); row.className = 'shelf';
  for (const it of ITEMS.slice(r * 3, r * 3 + 3)) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'slot'; b.id = 'slot-' + it.code;
    b.setAttribute('aria-label', `${it.code}: ${it.name}, ${it.price}`);
    b.innerHTML = `<span class="pic">${it.art.replace('<svg', '<svg class="item"')}${COIL}</span><span class="tag"><b>${it.code}</b>${it.price}</span>`;
    b.onclick = () => peek(it);
    row.append(b);
  }
  $('shelves').append(row);
}
for (const k of ['A', 'B', 'C', 'D', '1', '2', '3', 'Clear']) {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = k; if (k === 'Clear') b.className = 'clr';
  b.onclick = () => press(k);
  $('keys').append(b);
}

/* ---------- state ---------- */
let state = 'idle', credit = false, typed = '', gift = decode(location.hash), now = null, resetLed;
function led(t, back) {
  clearTimeout(resetLed); $('led').textContent = t;
  if (back) resetLed = setTimeout(idleLed, back);
}
function idleLed() {
  if (state !== 'idle') return;
  led(typed ? typed + '_' : gift ? 'ENTER ' + gift.code : credit ? 'PICK A CODE' : 'INSERT COIN');
}
function peek(it) {
  if (state === 'stuck') return hit();
  if (state !== 'idle') return;
  hideNote(); sfx.key(); led(`${it.code} ${it.name}`.toUpperCase(), 2600);
}
function hideNote() { $('note').classList.add('away'); }
function askCoin() { const c = $('coin'); c.classList.remove('ask'); void c.offsetWidth; c.classList.add('ask'); }

function press(k) {
  if (state === 'stuck') { sfx.no(); return led('TRY VIOLENCE'); }
  if (state !== 'idle') return;
  hideNote(); sfx.key(); buzz(10);
  if (k === 'Clear') { typed = ''; return idleLed(); }
  if (/[A-D]/.test(k)) { typed = k; return idleLed(); }
  if (typed.length !== 1) { sfx.no(); return led('LETTER FIRST', 1500); }
  typed += k; led(typed);
  if (gift && typed !== gift.code) { typed = ''; sfx.no(); return led('NOT YOURS', 1800); }
  if (!gift && !credit) { sfx.no(); led(typed + ' INSERT COIN'); return askCoin(); }
  vend(byCode(typed));
}
$('coin').onclick = () => {
  if (state !== 'idle') return;
  hideNote();
  if (gift) return led('ALREADY PAID', 1800);
  if (credit) { sfx.no(); return led('ONE IS PLENTY', 1500); }
  credit = true; sfx.coin(); buzz(15); $('coin').classList.remove('ask');
  if (typed.length === 2) return vend(byCode(typed));
  idleLed();
};
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toUpperCase();
  if (/^[A-D1-3]$/.test(k)) press(k); else if (k === 'BACKSPACE') press('Clear');
});

/* ---------- vend, get stuck, drop ---------- */
let y = 0, rot = 0, path = 0, snags = 0, hits = 0;
const F = $('faller');
const pose = (yy, r, s = 1) => `translateY(${yy}px) rotate(${r}deg) scale(${s})`;
async function moveTo(ny, nr, ms, ease = 'ease-in', s = 1.12) {
  const a = F.animate([{ transform: pose(y, rot, F.dataset.s || 1) }, { transform: pose(ny, nr, s) }], { duration: ms, easing: ease, fill: 'forwards' });
  y = ny; rot = nr; F.dataset.s = s;
  await Promise.race([a.finished, wait(ms + 80)]);
}
async function vend(item) {
  state = 'vending';
  now = { item, line: gift ? gift.line : Math.floor(Math.random() * item.lines.length), gift };
  snags = gift ? gift.level : Math.random() < .3 ? 2 : 1;
  const slot = $('slot-' + item.code), pic = slot.querySelector('.item'), coil = slot.querySelector('.coil');
  const g = $('glass').getBoundingClientRect(), p = pic.getBoundingClientRect();
  F.style.cssText = `left:${p.left - g.left - 3}px;top:${p.top - g.top - 3}px;width:${p.width}px;height:${p.height}px`;
  F.innerHTML = item.art; F.dataset.s = 1; F.hidden = false; y = 0; rot = 0;
  path = g.bottom - p.top + 20;
  slot.classList.add('gone');
  led('VENDING ' + item.code); sfx.motor(1.5);
  coil.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(540deg)' }], { duration: 1600, easing: 'linear' });
  await moveTo(0, 0, 1300, 'linear', 1.12);
  await wait(200);
  snag(p.height * .24);
}
const GRUMBLES = [['SORRY', 'It’s stuck.'], ['OH NO', 'It’s stuck again.'], ['TYPICAL', 'Unbelievable. Stuck.']];
let grumble = 0;
async function snag(to) {
  await moveTo(to, rot > 0 ? -17 : 19, 170);
  sfx.snag(); buzz(40);
  const [l, t] = GRUMBLES[Math.min(grumble++, 2)];
  led(l); hits = 3; state = 'stuck';
  $('stuckText').textContent = `${t} ${touch && !needAsk() ? 'Shake your phone.' : 'Give the machine a thump.'}`;
  $('allow').hidden = !needAsk();
  // keep the message clear of the stuck item
  $('stuck').classList.toggle('top', F.offsetTop + y > $('glass').clientHeight * .5);
  $('stuck').hidden = false;
}
let lastHit = 0;
function hit() {
  if (state !== 'stuck' || performance.now() - lastHit < 260) return;
  lastHit = performance.now(); hits--;
  sfx.thump(); buzz(35);
  if (!calm) $('machine').animate([0, -9, 8, -5, 3, 0].map((x, i) => ({ transform: `translateX(${x}px) rotate(${i % 2 ? -.6 : .5}deg)` })), 260);
  if (hits > 0) { moveTo(y + 3, -rot * .8, 200, 'ease-out'); led(['NEARLY', 'HARDER'][hits - 1]); return; }
  $('stuck').hidden = true; snags--; state = 'dropping';
  if (snags > 0) snag(y + (path - y - F.offsetHeight) / (snags + 1) * .85);
  else drop();
}
async function drop() {
  await moveTo(path, rot * 3, 420, 'cubic-bezier(.5,0,1,.7)');
  F.hidden = true; sfx.clunk(); buzz([60, 40, 30]);
  $('tray').innerHTML = now.item.art;
  $('flap').disabled = false; $('flap').classList.add('ready'); $('flap').focus({ preventScroll: true });
  led('PLEASE COLLECT'); state = 'tray'; grumble = 0;
}
$('thump').onclick = e => { e.stopPropagation(); hit(); };
$('glass').addEventListener('click', e => { if (e.target.closest('.slot,#stuck')) return; if (!$('note').hidden) hideNote(); });

/* ---------- shaking ---------- */
let motionOn = false, last = null;
const needAsk = () => !motionOn && typeof window.DeviceMotionEvent?.requestPermission === 'function';
function onMotion(e) {
  const a = e.accelerationIncludingGravity; if (!a || a.x == null) return;
  // track gravity with a slow average, then look for anything well beyond it
  if (!last) { last = { x: a.x, y: a.y, z: a.z }; return; }
  if (Math.hypot(a.x - last.x, a.y - last.y, a.z - last.z) > 10) hit();
  for (const k of ['x', 'y', 'z']) last[k] += (a[k] - last[k]) * .08;
}
if (window.DeviceMotionEvent && !needAsk()) addEventListener('devicemotion', onMotion);
$('allow').onclick = async () => {
  try {
    if (await DeviceMotionEvent.requestPermission() === 'granted') { motionOn = true; addEventListener('devicemotion', onMotion); $('stuckText').textContent = 'Go on then. Shake your phone.'; }
    else $('stuckText').textContent = 'Fair enough. Thump it instead.';
  } catch { $('stuckText').textContent = 'Shaking isn’t available. Thump it instead.'; }
  $('allow').hidden = true;
};

/* ---------- reveal ---------- */
let silence;
$('flap').onclick = () => {
  if (state !== 'tray') return;
  state = 'open';
  const { item, line, gift: g } = now;
  $('rFrom').textContent = g ? `${g.to ? g.to + ', this is' : 'This is'} from ${g.from || 'someone who won’t say'}` : 'You bought this yourself';
  $('rArt').innerHTML = item.art;
  $('rName').textContent = item.name; $('rBlurb').textContent = item.blurb; $('rLine').textContent = item.lines[line];
  $('rMsg').hidden = !g?.msg; $('rMsg').textContent = g?.msg || '';
  $('rSend').textContent = !g ? 'Send this to someone' : g.from ? `Get ${g.from} back` : 'Get someone back';
  const x = $('rExtra'); x.replaceChildren(); $('rLine').hidden = false;
  if (item.extra === 'pixel') { x.innerHTML = '<div class="pixel"><i></i></div>'; }
  if (item.extra === 'applause') { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Clap again'; b.onclick = () => sfx.claps(); x.append(b); }
  if (item.extra === 'silence') {
    x.innerHTML = '<div class="bar"><i></i></div>'; $('rLine').hidden = true;
    x.querySelector('i').animate([{ width: 0 }, { width: '100%' }], { duration: 10000, fill: 'forwards' });
    silence = setTimeout(() => { $('rLine').hidden = false; x.replaceChildren(); }, 10000);
  } else if (item.extra === 'applause') sfx.claps(); else sfx.open();
  $('flap').classList.remove('ready'); $('flap').disabled = true; $('tray').replaceChildren();
  $('reveal').showModal(); $('reveal').scrollTop = 0;
};
$('reveal').addEventListener('close', () => {
  clearTimeout(silence);
  $('slot-' + now.item.code).classList.remove('gone');
  gift = null; credit = false; typed = ''; state = 'idle'; idleLed();
});
$('rClose').onclick = () => $('reveal').close();
$('rSend').onclick = () => {
  const g = now.gift, code = now.item.code;
  $('reveal').close();
  if (g) { $('fTo').value = g.from; if (g.to) $('fFrom').value = g.to; } else $('fTo').value = '';
  openSender(g ? null : code);
};

/* ---------- send ---------- */
let choice = 'B2', line = 0;
for (const it of ITEMS) {
  const b = document.createElement('button');
  b.type = 'button'; b.innerHTML = it.art; b.dataset.code = it.code; b.setAttribute('aria-label', it.name);
  b.onclick = () => choose(it.code);
  $('pick').append(b);
}
function choose(code) {
  choice = code; const it = byCode(code); line = Math.floor(Math.random() * it.lines.length);
  for (const b of $('pick').children) b.setAttribute('aria-pressed', b.dataset.code === code);
  $('picked').textContent = `${it.name}. ${it.blurb}`; $('linkOut').hidden = true;
}
function openSender(code) {
  choose(code || choice);
  if (!$('fFrom').value) $('fFrom').value = store.get('from') || '';
  $('copy').textContent = 'Copy the link';
  $('sender').showModal(); $('sender').scrollTop = 0;
}
$('send').onclick = () => { if (state === 'idle' || state === 'stuck') openSender(); };
function link() {
  const from = clip($('fFrom').value, 24); store.set('from', from);
  return location.origin + location.pathname + '#g=' + encode({
    code: choice, line, level: +document.querySelector('[name=lvl]:checked').value,
    to: clip($('fTo').value, 24), from, msg: clip($('fMsg').value, 140)
  });
}
async function copy() {
  const url = link();
  try { await navigator.clipboard.writeText(url); $('copy').textContent = 'Copied. Go and send it.'; }
  catch { const o = $('linkOut'); o.hidden = false; o.value = url; o.focus(); o.select(); $('copy').textContent = 'Copy the link below'; }
}
$('copy').onclick = copy;
$('share').onclick = async () => {
  if (!navigator.share) return copy();
  const to = clip($('fTo').value, 24);
  try { await navigator.share({ text: `${to ? to + ', t' : 'T'}here’s something stuck in the machine for you.`, url: link() }); }
  catch (e) { if (e.name !== 'AbortError') copy(); }
};
if (!navigator.share) $('share').textContent = 'Copy the link', $('copy').hidden = true, $('share').onclick = async () => { await copy(); $('share').textContent = $('copy').textContent; };
$('form').addEventListener('input', () => { $('linkOut').hidden = true; if (!navigator.share) $('share').textContent = 'Copy the link'; else $('copy').textContent = 'Copy the link'; });
$('form').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.preventDefault(); });

/* ---------- mute, gift note, start ---------- */
function paintMute() {
  $('mute').setAttribute('aria-pressed', muted);
  $('mute').innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/>${muted ? '<path d="M17 9l5 6M22 9l-5 6"/>' : '<path d="M17 8.500c2 2 2 5 0 7M19.500 6c3.500 3.500 3.500 8.500 0 12"/>'}</svg>`;
}
$('mute').onclick = () => { muted = !muted; store.set('muted', muted ? '1' : '0'); paintMute(); sfx.key(); };
paintMute();
if (gift) {
  const n = $('note'), c = document.createElement('strong');
  c.textContent = gift.code;
  n.append(`${gift.to ? gift.to + ', ' : ''}${gift.from || 'someone'} bought you something. Your code is`, c, 'It’s paid for.');
  n.hidden = false;
  // don't cover the slot they're looking for
  if (gift.code[1] === '3' || gift.code[1] === '2') { n.style.right = 'auto'; n.style.left = '10px'; }
  if ('AB'.includes(gift.code[0])) { n.style.top = 'auto'; n.style.bottom = '14px'; }
} else if (location.hash.startsWith('#g=')) led('BAD LINK', 3000);
if (!location.hash.startsWith('#g=') || gift) idleLed();
addEventListener('hashchange', () => location.reload());
