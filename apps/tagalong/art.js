// The picture of a tag: a rounded square with an antenna winding round it. The breaks in the antenna are drawn from what the tag holds, so a tag and its copy look the same.
import { encode, describe, isBlank, asWritten } from './ndef.js';

const ICON = {
  link: 'M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7l-1.3 1.3M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7l1.3-1.3',
  text: 'M5 6h14M5 10.5h14M5 15h9',
  wifi: 'M4 10a12 12 0 0 1 16 0M7 13.5a7.5 7.5 0 0 1 10 0M10 17a3 3 0 0 1 4 0',
  contact: 'M12 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM5 20a7 7 0 0 1 14 0',
  phone: 'M8 4.5 5.5 5c-1 6.5 6.5 14.5 13.5 13.5l.5-3-4-2-1.8 1.8a12 12 0 0 1-5-5L10.5 8.5Z',
  sms: 'M4.5 5.5h15v10.5H11L7 19.5V16H4.5ZM8 9.5h8M8 12.5h5',
  email: 'M4 6.5h16v11H4ZM4 7l8 6 8-6',
  place: 'M12 20.5c4-4.5 6-7.5 6-10.5a6 6 0 0 0-12 0c0 3 2 6 6 10.5ZM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  app: 'M6 5h5v5H6ZM14 5h5v5h-5ZM6 13.5h5v5H6ZM16.5 13v6M13.5 16h6',
  custom: 'M8 5 4 12l4 7M16 5l4 7-4 7',
  data: 'M8 5 4 12l4 7M16 5l4 7-4 7',
  blank: '',
  read: 'M7 9.5a4 4 0 0 1 0 5M11 7a8 8 0 0 1 0 10M15 4.5a12 12 0 0 1 0 15',
  write: 'm5 19 1-4L16 5l3 3L9 18Z',
  saved: 'M7 4.5h10V20l-5-4-5 4Z',
  history: 'M12 7.5V12l3 2M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9M4.5 5v4h4',
  many: 'M4.5 8.5h11v11h-11ZM8.5 8.5v-4h11v11h-4',
  sealed: 'M6 11h12v9H6ZM9 11V7.5a3 3 0 0 1 6 0V11',
  key: 'M8.5 19a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM11 13l8-8M15.5 8.5l3 3',
  swap: 'M5 9h13M14.5 5.5 18 9l-3.5 3.5M19 15.5H6M9.5 12 6 15.5 9.5 19',
  qr: 'M5 5h5v5H5ZM14 5h5v5h-5ZM5 14h5v5H5ZM14 14h2v2M19 14v5h-5',
  list: 'M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.5M4.5 12h.5M4.5 17.5h.5',
  wipe: 'M5 7h14M9.5 7V4.5h5V7M7 7l1 12.5h8L17 7',
  back: 'm14 6-6 6 6 6',
  close: 'm6 6 12 12M18 6 6 18',
  lock: 'M6 11h12v9H6ZM9 11V7.5a3 3 0 0 1 5.8-1',
  locked: 'M6 11h12v9H6ZM9 11V7.5a3 3 0 0 1 6 0V11',
  tick: 'm5 12.5 4.5 4.5L19 7.5'
};
export const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[name]}"/></svg>`;

// The colours every picture shares. They have to be on the page once, before any tag is drawn.
const stops = (...list) => list.map(([at, c]) => `<stop offset="${at}" stop-color="${c}"/>`).join('');
export const PAINT = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<radialGradient id="tg-blue" cx=".3" cy=".16" r="1">${stops([0, '#5b8cff'], [.42, '#1f56f5'], [1, '#0a2bb0'])}</radialGradient>
<radialGradient id="tg-dark" cx=".3" cy=".16" r="1">${stops([0, '#5d6575'], [.42, '#2f3542'], [1, '#12151c'])}</radialGradient>
<linearGradient id="tg-rim" x1=".15" y1="0" x2=".85" y2="1">${stops([0, '#fff'], [.35, '#8fb0ff'], [.7, '#0a2590'], [1, '#6f97ff'])}</linearGradient>
<linearGradient id="tg-silver" x1="0" y1="0" x2="1" y2="1">${stops([0, '#fff'], [.3, '#c3d0ea'], [.5, '#fbfdff'], [.72, '#a3b4d8'], [1, '#eef3ff'])}</linearGradient>
</defs></svg>`;

// `small` has fewer, thicker lines and a bigger symbol, so it stays clear in a list.
export function tagArt(records, { mark, small } = {}) {
  const blank = isBlank(records), kind = blank ? 'blank' : describe(records.find(r => r.type !== 'empty')).kind, dark = kind === 'sealed';
  let h = 2166136261;
  for (const b of blank ? [] : encode(records.map(asWritten))) h = Math.imul(h ^ b, 16777619);
  const next = n => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) % n; };
  let coil = '';
  for (let i = 0; i < (small ? 3 : 6); i++) {
    const at = small ? 11 + i * 8 : 9.5 + i * 5, size = 120 - at * 2, r = 34 - at;
    // Lengths are out of 100. A blank tag's coil has no breaks in it.
    const bits = [];
    for (let left = 100; !blank && left > 0;) { const on = 6 + next(24), off = (small ? 7 : 5) + next(4); bits.push(on, off); left -= on + off; }
    coil += `<rect x="${at}" y="${at}" width="${size}" height="${size}" rx="${Math.max(r, 5)}" pathLength="100"${blank ? '' : ` stroke-dasharray="${bits.join(' ')}" stroke-dashoffset="${next(100)}"`}/>`;
  }
  const symbol = small ? 40 : 32, name = dark ? 'dark' : 'blue';
  return `<svg class="tag ${kind}${small ? ' small' : ''}" viewBox="0 0 120 120" aria-hidden="true"><rect width="120" height="120" rx="34" fill="url(#tg-${name})"/>` +
    `<rect x=".7" y=".7" width="118.6" height="118.6" rx="33.3" fill="none" stroke="url(#tg-rim)" stroke-width="1.4" opacity=".7"/>` +
    `${small ? '' : `<g class="under">${coil}</g>`}<g class="coil">${coil}</g>` +
    `<svg x="${60 - symbol / 2}" y="${60 - symbol / 2}" width="${symbol}" height="${symbol}" viewBox="0 0 24 24"><path class="mark" d="${ICON[blank && mark || kind]}"/></svg></svg>`;
}
