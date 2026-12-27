// A phone as a controller for the big screen. It draws no course: it sends the pull of a finger, and the big screen
// (app.js) does the rest. The big screen sends one message, 'pad', whenever something here should change.
import { EMOTES, THROWS, throwIcon, picture, prankIcon, PRANK_TEXT } from './chars.js';
import { hear } from './sound.js';
import { ON_SELF, ON_ALL } from './sim.js';

const $ = id => document.getElementById(id), el = (cls, html) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.innerHTML = html; return b; };
let send = null, buzz = null, st = null, pull = null, sent = 0, mood = 0, asking = null, tossing = false;
export function open(out, shake) { send = out; buzz = shake; st = null; pull = null; asking = null; tossing = false; }

export function show(m) {
  const was = st; st = m; $('rName').textContent = m.name; $('rPts').textContent = m.pts; $('rPutts').textContent = m.n === 1 ? '1 putt' : m.n + ' putts';
  if (!mood) face('calm'); $('rSay').textContent = m.say; $('remote').classList.toggle('go', m.can); $('remote').style.setProperty('--p', m.tint || '#2f8fe8'); $('rNext').hidden = !m.next; $('rNext').textContent = m.next || '';
  if (m.can && !was?.can) { hear('turn'); buzz([30, 50, 30]); } if (!m.can) { pull = null; draw(); }
  const key = q => q && JSON.stringify([q.hand, q.foes]); if (key(was) !== key(m)) { asking = null; buttons(); }
}
function face(k) { $('rFace').src = picture(st.c, k, st.h); }
// Something happened to this player's ball on the big screen.
export function feel(k) {
  hear({ shot: 'putt' }[k] || k); buzz({ shot: 12, sunk: [20, 30, 60], splash: [20, 40, 30], bump: 20, duck: [15, 30, 15] }[k] || 12);
  const f = { sunk: 'cheer', splash: 'cry', bump: 'shock', duck: 'love', gotcha: 'cheeky' }[k]; if (f && st) { face(f); clearTimeout(mood); mood = setTimeout(() => { mood = 0; face('calm'); }, 2200); }
}
// Emotes, things to throw and pranks. Anything aimed at somebody asks who first.
function buttons() {
  const faces = $('rFaces'), more = $('rMore'); faces.innerHTML = more.innerHTML = '';
  if (asking) {
    more.append(Object.assign(document.createElement('span'), { textContent: asking.say })); for (const q of st.foes) { const b = el('', `<img alt="${q.name}" src="${picture(q.c, 'calm', q.h)}">`); b.onclick = () => { send({ ...asking.m, q: q.i }); asking = null; buttons(); }; more.append(b); }
    const b = el('word', 'Cancel'); b.onclick = () => { asking = null; buttons(); }; more.append(b);
  } else {
    if (!st.foes.length) tossing = false;
    const b = el('word', tossing ? 'Faces' : `<img alt="" src="${throwIcon('pie').toDataURL()}">Throw`); b.id = 'rThrow'; b.disabled = !st.foes.length; b.onclick = () => { hear('tap'); tossing = !tossing; buttons(); }; more.append(b);
    for (const k of st.hand) { const b = el('trick', `<img alt="" src="${prankIcon(k).toDataURL()}">${PRANK_TEXT[k][0]}`), own = ON_SELF[k] || ON_ALL[k]; b.onclick = () => own ? send({ T: 'use', k }) : ask({ T: 'use', k }, 'On whom?'); more.append(b); }
  }
  if (tossing) for (const [k, word] of THROWS) { const b = el('', `<img alt="Throw ${word.toLowerCase()}" src="${throwIcon(k).toDataURL()}">`); b.onclick = () => ask({ T: 'hurl', k }, 'At whom?'); faces.append(b); }
  else for (const [k, word] of EMOTES) { const b = el('', `<img alt="${word}" src="${picture(st.c, k)}">`); b.onclick = () => { send({ T: 'emo', e: k }); hear('tap'); }; faces.append(b); }
}
function ask(m, say) { hear('tap'); if (st.foes.length === 1) return send({ ...m, q: st.foes[0].i }); if (!st.foes.length) return; asking = { m, say }; buttons(); }

// Drag back anywhere in the big area, like on the course.
const area = $('rAim'), full = () => Math.max(110, Math.min(innerWidth, innerHeight) * 0.36);
function vector() { const dx = pull.x0 - pull.x, dy = pull.y0 - pull.y, d = Math.hypot(dx, dy); if (d < 30) return null; const k = Math.min(1, (d - 24) / full()); return { x: dx / d * k, y: dy / d * k, k }; }
function draw() {
  const v = pull && vector(), a = $('rArrow'), on = !!pull?.out, r = area.getBoundingClientRect(); a.hidden = !v; $('rBar').hidden = $('rNix').hidden = !on; $('rSay').textContent = on && !v ? 'Let go to cancel' : st?.say || '';
  if (on) { $('rBar').style.setProperty('--k', v ? v.k : 0); $('rBar').firstChild.style.background = `hsl(${125 - 125 * (v?.k || 0)} 90% 48%)`; $('rNix').style.left = pull.x0 - r.left + 'px'; $('rNix').style.top = pull.y0 - r.top + 'px'; $('rNix').classList.toggle('on', !v); }
  if (!v) return $('rFace').style.transform = '';
  a.style.transform = `rotate(${Math.atan2(v.x, -v.y)}rad)`; a.firstElementChild.style.height = 40 + v.k * 110 + 'px'; a.style.color = `hsl(${125 - 125 * v.k} 90% 48%)`; $('rFace').style.transform = `translate(${-v.x * 34}px,${-v.y * 34}px)`;
}
area.onpointerdown = e => { if (!st) return; if (!st.can) { send({ T: 'skip' }); return; } try { area.setPointerCapture(e.pointerId); } catch { /* the finger has already gone */ } pull = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, n: 0 }; };
area.onpointermove = e => {
  if (!pull || pull.id !== e.pointerId) return; pull.x = e.clientX; pull.y = e.clientY; if (vector()) pull.out = true; draw(); const v = vector(), n = v ? Math.floor(v.k * 10) : 0; if (n !== pull.n) { pull.n = n; if (n) buzz(4); }
  const t = performance.now(); if (t - sent > 40) { sent = t; send({ T: 'pull', x: v?.x || 0, y: v?.y || 0 }); }
};
area.onpointerup = area.onpointercancel = e => { if (!pull || pull.id !== e.pointerId) return; const v = e.type === 'pointerup' ? vector() : null, gone = pull.out && !v; pull = null; draw(); if (gone) { hear('cancel'); buzz(10); } send(v ? { T: 'let', x: v.x, y: v.y } : { T: 'pull', x: 0, y: 0 }); };
$('rNext').onclick = () => { hear('tap'); send({ T: 'next' }); };
