// The opening screen's picture: where the camera stands in each place, and swiping from one place to the next.
import { along, routeAt } from './course.js';

// A view of the giant across the lane. at: where the giant stands. tall: the screen is higher than it is wide, so the
// lower part is behind the buttons and the picture sits above them. Returns what stage.look takes, and s, how far
// along the course the lane in the picture is.
export function postcard(C, at, tall, sway = 0) {
  const [gx, gy, h] = at, s = along(C, gx, gy, h).s, [x, y, z] = routeAt(C, s), l = Math.hypot(gx - x, gy - y) || 1, yaw = Math.atan2(gx - x, gy - y) + sway;
  const dist = tall ? 21 : 17, tilt = tall ? 0.5 : 0.42, mid = 0.55, low = tall ? 5.2 : 1.2, side = tall ? 0 : 3.8;
  return { s, x: x + (gx - x) / l * l * mid - Math.sin(yaw) * low + Math.cos(yaw) * side, y: y + (gy - y) / l * l * mid - Math.cos(yaw) * low - Math.sin(yaw) * side, h: z + 0.6, dist, yaw, tilt };
}

// Swiping on box. go(way) is told -1 or 1 once a new place has been chosen. art(way) gives the picture that slides in,
// or null where there is none. The picture stays until done() is called, when the new place has been built and drawn.
export function swiper(box, sheet, { art, go, tap }) {
  let from = null, dx = 0, way = 0, busy = false; const W = () => innerWidth, put = (x, slow) => { sheet.style.transition = slow ? 'transform .26s cubic-bezier(.2,.7,.3,1)' : 'none'; sheet.style.transform = `translateX(${x}px)`; };
  const show = w => { if (w === way) return; way = w; sheet.className = 'on'; sheet.style.opacity = 1; art(w, sheet); };
  const hide = () => { sheet.className = ''; way = 0; };
  const slide = w => { if (busy) return; busy = true; show(w); if (!dx) { put(w * W()); sheet.offsetWidth; } put(0, true); dx = 0; setTimeout(() => go(w), 270); };
  box.addEventListener('pointerdown', e => { if (busy || from) return; from = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp }; dx = 0; });
  addEventListener('pointermove', e => { if (!from || e.pointerId !== from.id) return; const d = e.clientX - from.x; if (!dx && Math.abs(d) < 9) return; dx = d; const w = d < 0 ? 1 : -1; show(w); put(w * W() + d); });
  const end = e => { if (!from || e.pointerId !== from.id) return; const fast = Math.abs(dx) / Math.max(1, e.timeStamp - from.t) > 0.45; from = null; if (!dx) return e.type === 'pointerup' && tap?.(); if (e.type === 'pointerup' && (Math.abs(dx) > W() * 0.28 || (fast && Math.abs(dx) > 30))) slide(way); else { put(way * W(), true); dx = 0; busy = true; setTimeout(() => { hide(); busy = false; }, 270); } };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  return { slide, get busy() { return busy; }, done() { if (!busy) return; sheet.style.transition = 'opacity .3s'; sheet.style.opacity = 0; setTimeout(() => { hide(); busy = false; }, 300); } };
}
