// Pictures: made smaller before they are kept, and shown full screen.
import { SOUNDS } from './voice.js';

export const KINDS = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };
/** Every kind of file a note can hold, and its ending. */
export const ENDINGS = { ...KINDS, ...SOUNDS };
const BIG = 2000, SMALL = 640;

/** Turn a photo or picture file into { blob, thumb }. Redrawing it also drops hidden details such as where it was taken. */
export async function shrink(file) {
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const draw = (side, quality) => new Promise((res, rej) => {
    const k = Math.min(1, side / Math.max(img.width, img.height)), c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height);
    c.toBlob(b => (b ? res(b) : rej(new Error('picture'))), 'image/jpeg', quality);
  });
  try {
    // A small moving picture stays as it is, or it would stop moving.
    const blob = file.type === 'image/gif' && file.size < 4e6 ? new Blob([file], { type: file.type }) : await draw(BIG, .85);
    return { blob, thumb: await draw(SMALL, .78) };
  } finally { img.close(); }
}

export const toText = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
export function fromText(data, type) {
  if (!(KINDS[type] || SOUNDS[type]) || typeof data !== 'string') throw new Error('picture');
  const s = atob(data), u8 = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i);
  return new Blob([u8], { type });
}

/** Pinch, wheel, double tap and drag on a picture inside `box`. Gives back a function that puts it back to normal. */
export function zoomable(box, img) {
  let k = 1, x = 0, y = 0, last = 0, moved = 0; const on = new Map();
  const put = () => {
    const w = Math.max(0, (img.offsetWidth * k - box.clientWidth) / 2), h = Math.max(0, (img.offsetHeight * k - box.clientHeight) / 2);
    x = Math.max(-w, Math.min(w, x)); y = Math.max(-h, Math.min(h, y)); img.style.transform = `translate(${x}px,${y}px) scale(${k})`;
  };
  const zoom = (to, cx, cy) => {   // keep the point under the fingers still
    const r = box.getBoundingClientRect(), px = cx - r.left - r.width / 2, py = cy - r.top - r.height / 2; to = Math.max(1, Math.min(8, to));
    x = px - (px - x) * to / k; y = py - (py - y) * to / k; k = to; put();
  };
  const two = () => { const [a, b] = [...on.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  box.onpointerdown = e => { box.setPointerCapture(e.pointerId); on.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (on.size === 1) moved = 0; };
  box.onpointermove = e => {
    const p = on.get(e.pointerId); if (!p) return;
    const was = on.size > 1 && two(), dx = e.clientX - p.x, dy = e.clientY - p.y; moved += Math.abs(dx) + Math.abs(dy); p.x = e.clientX; p.y = e.clientY;
    if (was) { const now = two(); x += now.x - was.x; y += now.y - was.y; zoom(k * now.d / was.d, now.x, now.y); } else { x += dx; y += dy; put(); }
  };
  box.onpointerup = box.onpointercancel = e => {
    if (!on.delete(e.pointerId) || on.size || moved > 12 || e.type !== 'pointerup') return;
    if (e.timeStamp - last < 320) { zoom(k > 1 ? 1 : 2.5, e.clientX, e.clientY); last = 0; } else last = e.timeStamp;
  };
  box.onwheel = e => { e.preventDefault(); zoom(k * Math.exp(-e.deltaY / 400), e.clientX, e.clientY); };
  return () => { k = 1; x = y = 0; on.clear(); img.style.transform = ''; };
}
