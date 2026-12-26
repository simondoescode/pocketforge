// The picture of a tag: just the rings of its antenna and a symbol for what's on it. The breaks in the rings are drawn from what the tag holds, so a tag and its copy look the same.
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
  whatsapp: 'M12 4.5a7.5 7.5 0 0 0-6.4 11.4L4.5 19.5l3.7-1A7.5 7.5 0 1 0 12 4.5ZM9 10.5h6M9 13.5h4',
  review: 'm12 4.5 2.3 4.8 5.2.7-3.8 3.6.9 5.2-4.6-2.5-4.6 2.5.9-5.2L4.5 10l5.2-.7Z',
  social: 'M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0ZM15.5 8.5v4.5a2.2 2.2 0 0 0 4 1.2 7.5 7.5 0 1 0-3 4.2',
  directions: 'M6 19.5V13a3 3 0 0 1 3-3h9M14.5 6 18.5 10l-4 4',
  tag: 'M4.5 5h7l8 8-6.5 6.5-8-8ZM8.5 9h.1',
  compare: 'M4.5 6h6v12h-6ZM13.5 6h6v12h-6Z',
  install: 'M8 4.5h8V20H8ZM12 8v6M9.8 12l2.2 2.2 2.2-2.2',
  data: 'M8 5 4 12l4 7M16 5l4 7-4 7',
  blank: '',
  read: 'M7 9.5a4 4 0 0 1 0 5M11 7a8 8 0 0 1 0 10M15 4.5a12 12 0 0 1 0 15',
  write: 'm5 19 1-4L16 5l3 3L9 18Z',
  library: 'M7 4.5h10V20l-5-4-5 4Z',
  tools: 'M4.5 8h8M16.5 8h3M4.5 16h3M11.5 16h8M14.5 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM9.5 18a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  grid: 'M5 5h5v5H5ZM14 5h5v5h-5ZM5 14h5v5H5ZM14 14h5v5h-5Z',
  out: 'M12 15V4.5M8 8.5l4-4 4 4M5 14v5.5h14V14',
  in: 'M12 4.5V15M8 11l4 4 4-4M5 14v5.5h14V14',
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

// `small` has fewer, thicker rings and a bigger symbol, so it stays clear in a list.
export function tagArt(records, { mark, small } = {}) {
  const blank = isBlank(records), kind = blank ? 'blank' : describe(records.find(r => r.type !== 'empty')).kind;
  let h = 2166136261;
  for (const b of blank ? [] : encode(records.map(asWritten))) h = Math.imul(h ^ b, 16777619);
  const next = n => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) % n; };
  let rings = '';
  for (let i = 0; i < (small ? 3 : 6); i++) {
    const at = small ? 4 + i * 11.5 : 2 + i * 6.8, size = 120 - at * 2;
    // Lengths are out of 100. An empty tag's rings have no breaks in them.
    const bits = [];
    for (let left = 100; !blank && left > 0;) { const on = 6 + next(24), off = (small ? 8 : 5) + next(4); bits.push(on, off); left -= on + off; }
    rings += `<rect x="${at}" y="${at}" width="${size}" height="${size}" rx="${Math.max(34 - at * .85, 6)}" pathLength="100"${blank ? '' : ` stroke-dasharray="${bits.join(' ')}" stroke-dashoffset="${next(100)}"`}/>`;
  }
  const symbol = small ? 52 : 32;
  // An empty tag is grey, with the same rings in colour on top to light up while the reader is on.
  return `<svg class="tag ${kind}${small ? ' small' : ''}" viewBox="0 0 120 120" aria-hidden="true">${blank ? `<g class="rest">${rings}</g>` : ''}<g class="rings">${rings}</g>` +
    `<svg x="${60 - symbol / 2}" y="${60 - symbol / 2}" width="${symbol}" height="${symbol}" viewBox="0 0 24 24"><path class="mark" d="${ICON[blank && mark || kind]}"/></svg></svg>`;
}
