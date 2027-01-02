// Playing on a laptop: which of touch, mouse or keys you are using, and arrow keys that work every menu. app.js keeps the keys for driving.
// `on` is true while somebody is at a keyboard. It starts true where there is a mouse, and follows whatever was used last.
const $ = id => document.getElementById(id), fine = matchMedia('(hover:hover) and (pointer:fine)');
export const desk = { on: false };
let changed = () => {};
function at(on) { if (desk.on === on) return; desk.on = on; document.body.classList.toggle('desk', on); changed(); }

// The button that Enter means on each screen, best first.
const MAIN = { home: ['easy'], settings: ['vol-music', 'closeSettings'], garage: ['deal'], paused: ['resume'], over: ['again'], learned: ['toDrive'], lobby: ['startRace'], result: ['rematch'], pair: ['hostGame', 'showNext', 'matchYes', 'wifiRetry', 'typedGo', 'scanBack', 'copyCode'] };
const STEP = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
let name = 'load', since = 0;
const usable = el => el && !el.disabled && el.getClientRects().length > 0;
const all = () => [...($(name)?.querySelectorAll('button,a[href],input,textarea') || [])].filter(usable);
const main = () => (MAIN[name] || []).map($).find(usable) || all()[0];
const here = () => { const el = document.activeElement; return el && $(name)?.contains(el) && usable(el) ? el : null; };
export function focus(el) { if (!el) return; el.focus({ preventScroll: true, focusVisible: true }); if (el.closest('#knobs')) el.scrollIntoView({ block: 'nearest' }); const s = el.closest('#strip'); if (s) { const a = s.getBoundingClientRect(), b = el.getBoundingClientRect(); if (b.top < a.top || b.bottom > a.bottom) s.scrollTop += (b.top + b.bottom - a.top - a.bottom) / 2; if (b.left < a.left + 8 || b.right > a.right - 8) s.scrollLeft += (b.left + b.right - a.left - a.right) / 2; } }

// A new screen. Its main button is ready for Enter, and nothing from the last one is still listening.
export function entered(screen) { name = screen; since = performance.now(); document.activeElement?.blur?.(); if (desk.on && screen !== 'play' && screen !== 'load') setTimeout(() => { if (name === screen && !here()) focus(screen === 'garage' ? document.querySelector('#strip .on') || main() : main()); }); }

// The nearest thing that way. Going straight counts for more than being close.
function towards(from, [dx, dy]) {
  const a = from.getBoundingClientRect(); let best = null, least = 1e9;
  for (const el of all()) {
    if (el === from) continue; const b = el.getBoundingClientRect(), along = dx ? dx * (b.left + b.right - a.left - a.right) / 2 : dy * (b.top + b.bottom - a.top - a.bottom) / 2; if (along < 6) continue;
    const level = dx ? Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) : 1; if (level <= 0) continue;      // sideways stays in its row
    const miss = dx ? 0 : Math.max(0, Math.max(a.left, b.left) - Math.min(a.right, b.right)) * 0.6 + Math.abs(b.left + b.right - a.left - a.right) * 0.05, d = along + miss; if (d < least) { least = d; best = el; }
  }
  return best;
}
const chosen = () => $(name).querySelector('#strip .on') || $(name).querySelector('#strip button');
// Returns true if the key was for a menu. `browse` changes the car on the front screen.
export function menu(e, browse) {
  const step = STEP[e.code], el = here(), typing = el?.tagName === 'TEXTAREA' || el?.type === 'text' && !step?.[1], enter = e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space'; if (typing) return e.code !== 'Escape';
  if (enter) {
    if (e.repeat || performance.now() - since < 450) { e.preventDefault(); return true; }       // still held from the drive that has just ended
    if (el?.parentElement?.id === 'strip' && el.classList.contains('on') && usable($('deal'))) { e.preventDefault(); focus($('deal')); return true; }
    if (!el) { e.preventDefault(); main()?.click(); return true; } return true;
  }
  if (!step) return false; const side = step[0];
  if (el?.type === 'range' && side) return true; e.preventDefault();
  if (name === 'home' && side && (!el || el.id === 'easy' || el.closest('#who'))) { browse(side); return true; }
  if (!el) { focus(name === 'garage' && chosen() || main()); return true; }
  if (name === 'garage') {                                          // the shelves and what is on them change as you move along
    if (side && el.closest('#tabs,#subs,#strip')) { const to = side < 0 ? el.previousElementSibling : el.nextElementSibling, b = to?.tagName === 'HR' ? side < 0 ? to.previousElementSibling : to.nextElementSibling : to; if (b) { b.click(); focus(b.isConnected ? b : chosen()); } return true; }
    if (!side && el.parentElement?.id === 'strip') {               // on a big screen the shelf has several rows
      const next = [...el.parentElement.children].filter(b => step[1] > 0 ? b.offsetTop > el.offsetTop + 9 : b.offsetTop < el.offsetTop - 9), row = next.length && (step[1] > 0 ? next[0] : next.at(-1)).offsetTop, b = next.filter(b => b.offsetTop === row).sort((a, b) => Math.abs(a.offsetLeft - el.offsetLeft) - Math.abs(b.offsetLeft - el.offsetLeft))[0]; if (b) { b.click(); focus(b.isConnected ? b : chosen()); return true; }
    }
    if (!side && chosen() && (step[1] > 0 ? el.closest('#subs') || el.closest('#tabs') && !$('subs').childElementCount : el.id === 'deal')) { focus(chosen()); return true; }
    if (step[1] < 0 && el.closest('#strip') || step[1] > 0 && el.closest('#tabs')) { focus(document.querySelector('#subs .on') || document.querySelector('#tabs .on')); return true; }
    if (step[1] < 0 && el.closest('#subs')) { focus(document.querySelector('#tabs .on')); return true; }
    if (step[1] < 0 && el.closest('#tabs')) { focus($('leaveGarage')); return true; }
    if (step[1] > 0 && el.id === 'leaveGarage') { focus(document.querySelector('#tabs .on')); return true; }
  }
  const to = towards(el, step); if (to) focus(to); return true;
}

export const canFill = () => !!document.documentElement.requestFullscreen && document.fullscreenEnabled;
export const fill = () => { if (document.fullscreenElement) document.exitFullscreen?.(); else if (canFill()) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); };

export function start(then) {
  changed = then; at(fine.matches); fine.addEventListener?.('change', () => at(fine.matches));
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') at(false); else if (e.pointerType === 'mouse' && fine.matches) at(true); }, true);
  addEventListener('keydown', e => { if (e.isTrusted && (STEP[e.code] || /^(Key[WASD]|Space|Enter|Escape)$/.test(e.code))) at(true); }, true);
  // A mouse has no way to swipe the shelf, so its wheel does it. Arrows and swiping on a trackpad work as they are.
  $('strip').addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && $('strip').scrollHeight < $('strip').clientHeight + 8) { $('strip').scrollLeft += e.deltaY * (e.deltaMode ? 30 : 1); e.preventDefault(); } }, { passive: false });
  addEventListener('mousemove', () => document.body.classList.remove('unseen'));
}
