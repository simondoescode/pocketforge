// Broadside: anime-style commander portraits, 40x40, in three moods.
import { sprite, poly, R, px, line, PAL } from './gfx.js';
import { FACTIONS } from './ships.js';

export const COMMANDERS = {
  marlow:   { id: 'marlow', name: 'CAPT MARLOW', short: 'MARLOW', fac: 'teal', power: 'FULL SALVO', powerId: 'salvo',
              about: 'STEADY HERO. FIRES THREE SHOTS IN ONE TURN.', hair: '#7a4a2a', hairL: '#a8683c', eye: '#2e8fd8', skin: '#f7d0ae', skinD: '#dba07c' },
  kestrel:  { id: 'kestrel', name: 'ADM KESTREL', short: 'KESTREL', fac: 'crimson', power: 'BARRAGE', powerId: 'barrage',
              about: 'HOT-HEADED RIVAL. BLASTS A CROSS OF FIVE SQUARES.', hair: '#e8ecf8', hairL: '#ffffff', eye: '#e8344c', skin: '#f2c6a2', skinD: '#d29a78' },
  nettle:   { id: 'nettle', name: 'CDRE NETTLE', short: 'NETTLE', fac: 'violet', power: 'SONAR PING', powerId: 'ping',
              about: 'SNEAKY ANALYST. PINGS A 3X3 AREA FOR SHIPS.', hair: '#5a3aa8', hairL: '#8a62e0', eye: '#9a62ff', skin: '#fbd9c0', skinD: '#e0aa8c' },
  barnacle: { id: 'barnacle', name: 'OLD BARNACLE', short: 'BARNACLE', fac: 'mustard', power: 'PATCH UP', powerId: 'patch',
              about: 'GRIZZLED ENGINEER. REPAIRS A DAMAGED SECTION.', hair: '#b8bcc8', hairL: '#e2e5ee', eye: '#4a8a4a', skin: '#e9b48e', skinD: '#c48a66' },
};
export const CMD_LIST = ['marlow', 'kestrel', 'nettle', 'barnacle'];

const cache = new Map();
export function portrait(id, mood = 'n') {
  const k = id + mood;
  if (cache.has(k)) return cache.get(k);
  const c = COMMANDERS[id], f = FACTIONS[c.fac];
  const s = sprite(40, 40, () => {
    // background with anime speed lines
    R(0, 0, 40, 40, mood === 's' ? '#ffd0d0' : '#cfe8ff');
    R(0, 0, 40, 40, f.C); R(0, 20, 40, 20, f.c);
    for (let i = -40; i < 40; i += 7) line(i, 40, i + 40, 0, f.A === '#6a7188' ? '#ff8a9a' : 'rgba(255,255,255,0.35)');
    if (mood === 's') for (let i = 0; i < 40; i += 3) R(i, 0, 1, 40, 'rgba(255,255,255,0.25)');
    // shoulders, armour pads, collar
    poly([[0, 40], [3, 32], [12, 29], [28, 29], [37, 32], [40, 40]], f.D);
    poly([[0, 40], [2, 33], [10, 30], [12, 36], [8, 40]], f.C); poly([[40, 40], [38, 33], [30, 30], [28, 36], [32, 40]], f.C);
    poly([[13, 29], [20, 35], [27, 29], [26, 26], [14, 26]], f.A); R(19, 33, 3, 3, f.Y);
    // neck + face
    R(16, 24, 9, 5, c.skinD);
    poly([[10, 11], [30, 11], [31, 19], [28, 25], [20, 29], [12, 25], [9, 19]], c.skin);
    poly([[25, 11], [30, 11], [31, 19], [28, 25], [24, 27]], c.skinD);
    poly([[25, 11], [30, 11], [30.5, 18], [27, 23], [25, 15]], c.skin);
    R(8, 16, 2, 5, c.skinD); R(30, 16, 2, 5, c.skinD);
    hair(c, f, 'back');
    eyes(c, mood, f);
    mouth(c, mood);
    hair(c, f, 'front');
    if (mood === 's') { poly([[33, 8], [35, 12], [33, 14], [31, 12]], '#bfe8ff'); px(32, 11, '#ffffff'); }
    if (mood === 'h') { R(10, 21, 3, 1, '#ff9a9a'); R(27, 21, 3, 1, '#ff9a9a'); }
  });
  cache.set(k, s);
  return s;
}

function eyes(c, mood, f) {
  const dark = '#1b1f3b';
  if (c.id === 'barnacle') { // narrow old eyes, bushy brows
    R(12, 14, 6, 2, c.hair); R(22, 14, 6, 2, c.hair);
    if (mood === 'h') { line(13, 18, 15, 17, dark); line(15, 17, 17, 18, dark); line(23, 18, 25, 17, dark); line(25, 17, 27, 18, dark); }
    else if (mood === 's') { R(13, 16, 4, 4, '#fff'); R(23, 16, 4, 4, '#fff'); px(14, 17, dark); px(24, 17, dark); }
    else { R(13, 17, 4, 2, dark); R(23, 17, 4, 2, dark); px(14, 17, c.eye); px(24, 17, c.eye); }
    return;
  }
  const L = [12, 16], Rr = [22, 16];
  for (const [x, y] of [L, Rr]) {
    if (c.id === 'kestrel' && x === 22) continue; // eyepatch side
    if (mood === 'h') { line(x, y + 3, x + 2, y + 1, dark, 1); line(x + 3, y + 1, x + 5, y + 3, dark, 1); continue; }
    R(x - 1, y - 1, 7, 1, dark); // lash line
    R(x, y, 5, 5, '#ffffff');
    if (mood === 's') { R(x + 2, y + 2, 2, 2, dark); continue; }
    R(x + 1, y, 3, 5, c.eye); R(x + 1, y + 3, 3, 2, dark); px(x + 1, y, '#ffffff'); px(x + 3, y + 3, '#ffffff');
  }
  // brows
  const angry = c.id === 'kestrel' || mood === 's';
  if (angry) { line(11, 12, 16, 14, c.hair === '#e8ecf8' ? '#9aa0b8' : c.hair, 1); line(29, 12, 24, 14, '#9aa0b8', 1); }
  else { R(12, 13, 5, 1, c.hair); R(23, 13, 5, 1, c.hair); }
  if (c.id === 'kestrel') { // eyepatch + strap + scar
    poly([[21, 15], [28, 15], [27, 21], [22, 21]], '#1b1f3b'); line(21, 15, 31, 11, '#1b1f3b'); line(28, 16, 10, 10, '#1b1f3b');
    line(13, 22, 15, 25, '#c0706a');
  }
  if (c.id === 'nettle') { // visor glasses
    R(10, 15, 20, 1, '#1b1f3b'); R(11, 16, 7, 4, 'rgba(226,160,255,0.45)'); R(22, 16, 7, 4, 'rgba(226,160,255,0.45)'); px(12, 16, '#ffffff'); px(23, 16, '#ffffff');
  }
}
function mouth(c, mood) {
  const dark = '#5a2230';
  if (c.id === 'barnacle') { // beard + moustache
    poly([[10, 20], [30, 20], [29, 27], [20, 32], [11, 27]], c.hair); poly([[13, 21], [27, 21], [25, 24], [15, 24]], c.hairL);
    if (mood === 's') R(18, 24, 4, 3, dark); else if (mood === 'h') R(16, 24, 8, 2, dark); else R(17, 25, 6, 1, dark);
    return;
  }
  if (mood === 'h') { R(16, 23, 8, 2, dark); R(17, 25, 6, 1, dark); R(17, 23, 6, 1, '#ffffff'); }
  else if (mood === 's') { R(18, 22, 4, 4, dark); R(19, 24, 2, 2, '#e06070'); }
  else if (c.id === 'kestrel') { line(16, 24, 23, 23, dark); px(24, 22, dark); }
  else R(18, 24, 4, 1, dark);
}
function hair(c, f, layer) {
  const H = c.hair, L = c.hairL;
  if (c.id === 'marlow') {
    if (layer === 'back') return;
    poly([[8, 18], [7, 9], [11, 4], [17, 1], [25, 2], [30, 6], [33, 10], [31, 18], [29, 11], [24, 9], [16, 10], [11, 12]], H);
    poly([[11, 11], [14, 17], [16, 10]], H); poly([[16, 10], [19, 15], [21, 9]], H); poly([[22, 9], [26, 14], [26, 9]], H);
    poly([[14, 3], [24, 2], [27, 5], [18, 5]], L); poly([[33, 10], [38, 7], [32, 5]], H);
    // headset with mic
    R(6, 13, 4, 8, '#1b1f3b'); R(7, 14, 2, 6, '#4d5680'); line(8, 21, 14, 25, '#1b1f3b'); R(14, 25, 2, 2, f.G);
  } else if (c.id === 'kestrel') {
    if (layer === 'back') { poly([[8, 12], [0, 18], [6, 20], [2, 26], [9, 22]], H); poly([[32, 12], [40, 16], [34, 20], [38, 26], [31, 22]], H); return; }
    // admiral cap
    poly([[6, 10], [8, 4], [20, 0], [32, 4], [34, 10]], f.C); R(6, 9, 28, 3, f.D); R(8, 12, 24, 1, '#1b1f3b');
    poly([[17, 3], [20, 1], [23, 3], [20, 7]], f.Y); R(8, 4, 2, 4, f.c);
    poly([[8, 13], [11, 18], [13, 13]], H); poly([[27, 13], [30, 18], [32, 13]], H);
  } else if (c.id === 'nettle') {
    if (layer === 'back') { poly([[7, 28], [6, 10], [10, 4], [20, 1], [30, 4], [34, 10], [33, 28], [29, 28], [29, 12], [11, 12], [11, 28]], H); return; }
    poly([[8, 14], [9, 6], [14, 3], [26, 3], [31, 6], [32, 14], [28, 11], [12, 11]], H);
    R(10, 11, 20, 2, H); for (let x = 11; x < 30; x += 4) R(x, 13, 2, 1, H);
    poly([[13, 4], [22, 3], [18, 6]], L); R(28, 5, 3, 3, f.G);
  } else if (c.id === 'barnacle') {
    if (layer === 'back') { R(7, 10, 4, 10, H); R(29, 10, 4, 10, H); return; }
    // captain's cap
    poly([[6, 11], [8, 5], [20, 2], [32, 5], [34, 11]], '#2c3030'); R(6, 10, 28, 2, f.C); R(9, 12, 22, 1, '#1b1f3b');
    poly([[17, 4], [20, 2], [23, 4], [20, 8]], f.Y);
  }
}

// Big version for power cutscenes
export function portraitBig(id, mood) { return portrait(id, mood); }
