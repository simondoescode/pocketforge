// Writing your own number plate, on a small keyboard of our own. A phone's keyboard guesses words, holds letters back until it is sure of them and
// covers the car, so none of that is used here. Every tap is one letter, straight away.
import { plateText } from './cars.js';
const $ = id => document.getElementById(id), ROWS = ['1234567890', 'QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'], MOST = 8;
let on = null, text = '', holding = 0;
export const writing = () => !!on;
// `own`: what the car wears when nothing is typed. `change` is called for every letter, `done` with the text or with null for "never mind".
export function write(from, own, { change, done, click }) {
  on = { own, change, done, click }; text = plateText(from).trim(); build(); $('plater').hidden = false; $('garage').classList.add('writing'); draw();
}
export function stop(keep) { if (!on) return; const { done } = on; clearInterval(holding); on = null; $('plater').hidden = true; $('garage').classList.remove('writing'); done(keep ? text.trim() : null); }
function build() {
  const box = $('keys'); if (box.childElementCount) return; const cut = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.500 5H21v14H8.500L2.500 12zM11.500 9l6 6M17.500 9l-6 6" class="ln"/></svg>';
  box.innerHTML = ROWS.map((r, i) => `<div>${[...r].map(k => `<button type="button" data-k="${k}">${k}</button>`).join('')}${i === 3 ? `<button type="button" data-k="cut" class="wide" aria-label="Delete">${cut}</button>` : ''}</div>`).join('') + '<div class="last"><button type="button" data-k="cancel">Cancel</button><button type="button" data-k=" ">Space</button><button type="button" data-k="done" class="done">Done</button></div>';
  // a key works the moment it is touched, so quick typing with two thumbs loses nothing
  box.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b || e.button) return; e.preventDefault(); const k = b.dataset.k; if (k === 'done' || k === 'cancel') return; press(k); if (k === 'cut') { clearInterval(holding); let n = 0; holding = setInterval(() => { if (++n > 4) press('cut'); }, 110); } });
  for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, () => clearInterval(holding));
  box.addEventListener('click', e => { const k = e.target.closest('button')?.dataset.k; if (!k) return; if (k === 'done' || k === 'cancel') { on?.click(); stop(k === 'done'); } else if (!e.detail) press(k); });     // no detail: Enter on a key, or a screen reader
}
function press(k) {
  if (!on) return; const was = text; text = k === 'cut' ? text.slice(0, -1) : text.length < MOST ? plateText(text + k) : text; on.click();
  if (text !== was) { draw(); on.change(text.trim()); } else if (k !== 'cut' && was.length >= MOST) { const p = $('plateNow'); p.classList.remove('full'); void p.offsetWidth; p.classList.add('full'); }
}
function draw() {
  $('plateNow').innerHTML = text ? `<b>${text.replace(/ /g, '&nbsp;')}</b><i></i>` : `<i></i><span>${on.own}</span>`; const left = MOST - text.length; $('plateLeft').textContent = !text ? `Up to ${MOST}` : left ? `${left} left` : 'Full'; $('plateLeft').classList.toggle('none', !left);
  for (const b of $('keys').querySelectorAll('button')) { const k = b.dataset.k; b.classList.toggle('off', k === 'cut' ? !text : k === ' ' ? !text || !left || text.endsWith(' ') : k.length === 1 && !left); }
}
// A real keyboard types on it too. Returns true if the key was used.
export function key(e) {
  if (!on) return false; if (e.code === 'Tab' || /^Arrow/.test(e.code)) return false; if (e.code === 'Enter' && document.activeElement?.closest?.('#keys')) return true; e.preventDefault(); document.activeElement?.blur?.();
  if (e.code === 'Enter' || e.code === 'NumpadEnter') { if (!e.repeat) stop(true); } else if (e.code === 'Escape') { if (!e.repeat) stop(false); } else if (e.code === 'Backspace') press('cut'); else if (e.key.length === 1 && plateText('A' + e.key).length === 2) press(e.key.toUpperCase()); return true;
}
