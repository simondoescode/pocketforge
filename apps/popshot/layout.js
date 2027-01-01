// Where the touch buttons sit. Each place is [side, across, edge, up or down, size], in pixels from the nearest corner, so it holds on any screen.
export const SIZES = { fire: 96, fire2: 74, aim: 68, reload: 60, crouch: 58, jump: 58, streak: 62, melee: 60, gun: 54, stick: 116 };
const thumbs = { fire: ['r', 122, 'b', 108, 1], aim: ['r', 40, 'b', 176, 1], reload: ['r', 222, 'b', 56, 1], crouch: ['r', 224, 'b', 130, 1], jump: ['r', 128, 'b', 194, 1], fire2: null, streak: ['r', 40, 'b', 262, 1], melee: ['r', 212, 'b', 204, 1], gun: ['r', 298, 'b', 50, 1], stick: ['l', 116, 'b', 112, 1] };
export const LAYOUTS = {
  two: { name: 'Two thumbs', at: thumbs },
  three: { name: 'Three fingers', at: { ...thumbs, fire2: ['l', 76, 't', 176, 1] } },
  four: { name: 'Four fingers', at: { ...thumbs, fire2: ['l', 76, 't', 176, 1], aim: ['r', 76, 't', 130, 1.1], fire: ['r', 110, 'b', 100, 1], jump: ['r', 34, 'b', 170, 1], streak: ['r', 216, 'b', 204, 1], melee: ['r', 300, 'b', 126, 1] } },
};
const spot = (o, k) => (k in (o.moved || {}) ? o.moved[k] : LAYOUTS[o.layout].at[k]);
const els = () => document.querySelectorAll('.pad [data-act]');
/** Puts every button in its place. */
export function place(o, editing) {
  if (!LAYOUTS[o.layout]) o.layout = 'three'; const cs = getComputedStyle(document.documentElement), pad = document.querySelector('.pad');
  pad.style.setProperty('--fade', o.fade);
  const put = (e, k) => { const s = spot(o, k); e.hidden = !s; if (!s) return; const d = SIZES[k] * s[4] * o.buttons; e.style.setProperty('--s', d + 'px'); e.style.inset = 'auto'; e.style[s[0] === 'r' ? 'right' : 'left'] = `calc(${s[0] === 'r' ? 'env(safe-area-inset-right)' : 'env(safe-area-inset-left)'} + ${s[1] - d / 2}px)`; e.style[s[2] === 'b' ? 'bottom' : 'top'] = `calc(${s[2] === 'b' ? 'env(safe-area-inset-bottom)' : 'env(safe-area-inset-top)'} + ${s[3] - d / 2}px)`; };
  els().forEach(e => put(e, e.dataset.act)); const base = document.getElementById('stickBase'); put(base, 'stick'); base.hidden = !o.fixStick;
}
/** Dragging buttons about. Calls done() on the way out. */
export function editor(o, save, done) {
  const box = document.getElementById('layout'), $ = s => box.querySelector(s); let pick = 'fire', drag = null; const all = [...els(), document.getElementById('stickBase')], key = e => e.dataset.act || 'stick';
  const NAMES = { fire: 'Fire', fire2: 'Fire from the hip', aim: 'Aim', reload: 'Reload', crouch: 'Crouch', jump: 'Jump', streak: 'Streak', melee: 'Melee', gun: 'Swap guns', stick: 'Stick' };
  const show = () => { place(o, true); all.forEach(e => e.classList.toggle('picked', key(e) === pick && !e.hidden)); const s = spot(o, pick); $('#pickName').textContent = NAMES[pick]; $('#pickSize').value = s ? s[4] : 1; $('#pickSize').disabled = !s; $('#allFade').value = o.fade; box.querySelectorAll('[data-layout]').forEach(b => b.setAttribute('aria-pressed', b.dataset.layout === o.layout && !Object.keys(o.moved || {}).length)); $('#fixStick').checked = !!o.fixStick; };
  $('#presets').innerHTML = Object.entries(LAYOUTS).map(([k, l]) => `<button type="button" class="chip" data-layout="${k}">${l.name}</button>`).join('');
  box.querySelectorAll('[data-layout]').forEach(b => { b.onclick = () => { o.layout = b.dataset.layout; o.moved = {}; save(); show(); }; });
  $('#pickSize').oninput = e => { const s = spot(o, pick); if (!s) return; o.moved = { ...o.moved, [pick]: [...s.slice(0, 4), +e.target.value] }; save(); show(); };
  $('#allFade').oninput = e => { o.fade = +e.target.value; save(); show(); }; $('#fixStick').onchange = e => { o.fixStick = e.target.checked; if (o.fixStick) pick = 'stick'; save(); show(); }; $('#layoutDone').onclick = () => done();
  const open = () => document.body.dataset.screen === 'layout';
  all.forEach(e => {
    e.addEventListener('pointerdown', v => { if (!open()) return; v.preventDefault(); v.stopPropagation(); pick = key(e); const r = e.getBoundingClientRect(); drag = { id: v.pointerId, dx: r.x + r.width / 2 - v.clientX, dy: r.y + r.height / 2 - v.clientY, d: r.width }; e.setPointerCapture(v.pointerId); show(); });
    e.addEventListener('pointermove', v => {
      if (!drag || drag.id !== v.pointerId || !open()) return; const W = innerWidth, H = innerHeight, h = drag.d / 2, x = Math.min(W - h, Math.max(h, v.clientX + drag.dx)), y = Math.min(H - h, Math.max(h, v.clientY + drag.dy)), cs = getComputedStyle(box), inset = k => parseFloat(cs.getPropertyValue(k)) || 0;
      const s = spot(o, pick), r = x > W / 2, b = y > H / 2; o.moved = { ...o.moved, [pick]: [r ? 'r' : 'l', Math.round(r ? W - x - inset('padding-right') : x - inset('padding-left')), b ? 'b' : 't', Math.round(b ? H - y - inset('padding-bottom') : y - inset('padding-top')), s[4]] }; show();
    });
    const up = () => { if (drag) { drag = null; save(); } }; e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up);
  });
  return show;
}
