// Trackside adverts for the other PocketForge apps. None of the claims have been checked. The pictures are the apps' own icons, side by side in pics/ads.webp.
import { picture } from './shapes.js';
import { hash } from './nature.js';

// In the order of the pictures: name, claim, background, letters.
const ADS = [
  ['MINI GOLF MISCHIEF', 'PUTT. BUMP. SAY SORRY.', '#0f8fb0', '#ffe14a'],
  ['TAGALONG', 'TAG! YOU’RE IT.', '#1d3fb8', '#ffc62a'],
  ['PITH', 'NO FRUIT WAS SPARED', '#23262e', '#ff6a5a'],
  ['PIZZA SNAIL', 'DELIVERED BY EASTER', '#3f7f5c', '#ffe3b0'],
  ['MÜHLE', 'OLDER THAN YOUR NAN', '#5b7d2a', '#fff1bd'],
  ['VENDETTA', 'IT’S STUCK. ON PURPOSE.', '#157a72', '#ffd9d9'],
  ['BROADSIDE', 'YOU MISSED.', '#e0603a', '#ffffff'],
  ['BLUFF RUN', 'TOTALLY HONEST DICE', '#3a1f5c', '#ffcf3a'],
  ['EDGE PONG', 'MIND THE GAP', '#17191f', '#4fe0d0'],
  ['REEL TROUBLE', 'EVEN THE FISH ARE SCARED', '#0b3f9c', '#8fe9ff'],
  ['LEMONADE INC.', 'NOW WITH LEMONS', '#ffc62a', '#17544c'],
  ['POSTCODE PAR', 'SORRY ABOUT YOUR WINDOW', '#237a3a', '#ffffff'],
  ['SWARMFALL', 'IT’S BEHIND YOU', '#0c1420', '#ff5566'],
  ['UNICORN STAR CATCH', '100% REAL UNICORNS', '#8a3fd8', '#ffe14a'],
  ['POCKET NOTES', 'REMEMBER THE MILK', '#f2c230', '#2b2540'],
  ['WOBBLE TOWER', 'IT WAS LIKE THAT', '#c2452d', '#ffe9b8'],
  ['PECK AND COVER', 'THE HENS STARTED IT', '#4f9a3a', '#fff1b0'],
  ['SQUINT', 'LEFT A BIT. BIT MORE.', '#0a0a14', '#4ff0e0'],
  ['FULL METAL GUMBALL', 'CHEW LOUDER', '#5a0f1e', '#ffc21a'],
];
const icons = new Image(), waiting = []; icons.onload = () => { for (const f of waiting.splice(0)) f(); }; icons.src = 'pics/ads.webp';
const ready = () => icons.complete && icons.naturalWidth > 0;
const text = (c, s, x, y, size, colour, max) => { c.font = `${size}px Titan,sans-serif`; c.fillStyle = colour; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(s, x, y, max); };
const icon = (c, i, x, y, s) => { c.save(); c.beginPath(); c.roundRect(x, y, s, s, s * 0.2); c.fillStyle = '#fff3'; c.fill(); c.clip(); if (ready()) c.drawImage(icons, i % 7 * 176, Math.floor(i / 7) * 176, 176, 176, x, y, s, s); c.restore(); };
// Every track gets six of them, always the same six.
export const SIX = 6;
export function choose(seed) { const l = ADS.map((_, i) => i); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(hash(seed + i * 7.3, 5.1) * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l.slice(0, SIX); }
// A low board, 512 by 128.
export function strip(c, i) { const [name, says, bg, ink] = ADS[i]; c.fillStyle = bg; c.fillRect(0, 0, 512, 128); icon(c, i, 12, 14, 100); text(c, name, 126, 45, 46, ink, 374); text(c, says, 126, 90, 30, '#fff', 374); }
// A billboard, 512 by 256: the claim is the big part.
function poster(c, i) {
  const [name, says, bg, ink] = ADS[i], words = says.split(' '), lines = ['']; c.fillStyle = bg; c.fillRect(0, 0, 512, 256); c.fillStyle = '#ffffff14'; for (let k = -2; k < 6; k++) { c.beginPath(); c.moveTo(k * 110, 256); c.lineTo(k * 110 + 55, 256); c.lineTo(k * 110 + 195, 0); c.lineTo(k * 110 + 140, 0); c.fill(); }
  c.font = '54px Titan,sans-serif'; for (const w of words) { const t = (lines.at(-1) + ' ' + w).trim(); if (lines.at(-1) && c.measureText(t).width > 296) lines.push(w); else lines[lines.length - 1] = t; }
  icon(c, i, 18, 18, 158); const step = Math.min(58, 164 / lines.length); lines.forEach((l, k) => text(c, l, 194, 98 + (k - (lines.length - 1) / 2) * step, Math.min(54, step * 0.95), ink, 304));
  c.fillStyle = '#0006'; c.fillRect(0, 194, 512, 62); text(c, name, 20, 227, 40, '#fff', 472);
}
// A picture that is drawn again once the icons have arrived.
export function printed(w, h, draw) { const t = picture(w, h, draw); if (!ready()) waiting.push(() => { draw(t.image.getContext('2d'), w, h); t.needsUpdate = true; }); return t; }
// Six billboards on one picture, two across and three down. `spot` says where one of them is.
export const posters = list => printed(1024, 768, c => list.forEach((i, k) => { c.save(); c.translate(k % 2 * 512, Math.floor(k / 2) * 256); c.beginPath(); c.rect(0, 0, 512, 256); c.clip(); poster(c, i); c.restore(); }));
export const spot = k => [k % 2 / 2, 1 - (Math.floor(k / 2) + 1) / 3];
