// Broadside: the anime mech warships. Side views for battle scenes, top views for the grid.
// Colours come in roles so every fleet uses the same drawings with its own paint.
import { sprite, poly, R, px, line, disc, PAL } from './gfx.js';

export const TYPES = [
  { id: 'carrier', name: 'CARRIER', len: 5, attack: 'drone', weapon: 'DRONE STRIKE' },
  { id: 'battleship', name: 'BATTLESHIP', len: 4, attack: 'beam', weapon: 'TWIN BEAM CANNON' },
  { id: 'cruiser', name: 'CRUISER', len: 3, attack: 'missile', weapon: 'MISSILE SWARM' },
  { id: 'submarine', name: 'SUBMARINE', len: 3, attack: 'torpedo', weapon: 'PLASMA TORPEDO' },
  { id: 'interceptor', name: 'INTERCEPTOR', len: 2, attack: 'rail', weapon: 'RAILGUN' },
];
export const TYPE = Object.fromEntries(TYPES.map(t => [t.id, t]));

// A = armour, a = armour shade, s = deep shade, C = accent, c = accent dark, G = glow, D = dark metal, d = dark metal light, Y = trim
export const FACTIONS = {
  teal:    { A: '#eef3fa', a: '#b9c3d8', s: '#7f8aa6', C: '#1fc8b0', c: '#0f7f72', G: '#7ff6ff', D: '#2e3558', d: '#4d5680', Y: '#ffd23f', W: '#ffffff' },
  crimson: { A: '#6a7188', a: '#4c5269', s: '#353a50', C: '#e8344c', c: '#8a1c33', G: '#ff6a4a', D: '#1d2036', d: '#33385a', Y: '#ffb02e', W: '#c8cde0' },
  violet:  { A: '#e6e2f2', a: '#b2a8cc', s: '#7c719c', C: '#9a62ff', c: '#5330b0', G: '#e2a0ff', D: '#2a2450', d: '#463e78', Y: '#7ff6ff', W: '#ffffff' },
  mustard: { A: '#d9d3c0', a: '#a8a086', s: '#77705c', C: '#f2a91f', c: '#a8690c', G: '#a6ff6a', D: '#2c3030', d: '#4a5048', Y: '#ffffff', W: '#ffffff' },
};

const cache = new Map();
const memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };

// Each design: canvas size, waterline (y where the sea meets the hull), muzzle point, head point.
export const DESIGN = {
  battleship: { w: 132, h: 54, water: 46, muzzle: [128, 25], head: [68, 13] },
  carrier: { w: 144, h: 52, water: 44, muzzle: [138, 24], head: [98, 10] },
  cruiser: { w: 112, h: 54, water: 46, muzzle: [32, 24], head: [62, 17] },
  submarine: { w: 108, h: 36, water: 26, muzzle: [104, 22], head: [55, 9] },
  interceptor: { w: 80, h: 42, water: 34, muzzle: [76, 18], head: [40, 17] },
};

function hullBase(f, P, x0, x1, deck, bowTip, keel, num) {
  // armoured hull: raised bow plate, angled armour seams, accent stripe, chevrons, stern thrusters
  P([[x0, deck + 3], [x0 + 8, deck], [x1 - 16, deck], [bowTip, deck + 6], [x1 - 8, keel - 6], [x0 + 4, keel - 6], [x0, keel - 10]], 'A');
  P([[x0 + 4, keel - 9], [x1 - 6, keel - 9], [x1 - 8, keel - 6], [x0 + 4, keel - 6]], 'a');
  P([[x0 + 6, keel - 6], [x1 - 8, keel - 6], [x1 - 14, keel], [x0 + 10, keel]], 'D');
  // raised bow armour
  P([[x1 - 44, deck], [x1 - 40, deck - 4], [x1 - 20, deck - 4], [bowTip - 2, deck + 4], [x1 - 16, deck]], 'A');
  R(x1 - 40, deck - 4, 20, 1, f.W); P([[x1 - 44, deck], [x1 - 16, deck], [x1 - 14, deck + 1], [x1 - 44, deck + 1]], 's');
  P([[x0 + 8, deck + 4], [x1 - 24, deck + 4], [x1 - 22, deck + 6], [x0 + 8, deck + 6]], 'C');
  R(x0 + 8, deck, x1 - x0 - 52, 1, f.W);
  // angled armour seams
  for (let x = x0 + 18; x < x1 - 30; x += 16) { for (let k = 0; k < keel - deck - 16; k++) px(x + Math.floor(k / 3), deck + 8 + k, f.s); }
  for (let x = x0 + 12; x < x1 - 26; x += 9) px(x, keel - 8, f.G);
  // bow chevrons
  for (const o of [0, 6]) { const bx = x1 - 26 + o; for (let k = 0; k < 4; k++) { px(bx + k, deck + 8 + k, f.C); px(bx + k, deck + 15 - k, f.C); px(bx + k + 1, deck + 8 + k, f.C); px(bx + k + 1, deck + 15 - k, f.C); } }
  // stern thrusters
  for (const ty of [deck + 7, deck + 12]) { R(x0 - 2, ty, 4, 4, f.D); R(x0 - 2, ty + 1, 1, 2, f.G); }
  if (num) {
    const D3 = { 0: '####.##.####', 1: '.#.##..#.###', 2: '##..#.#.####', 3: '###.##..####', 4: '#.##.####..#', 7: '###..#.#..#.' };
    let cx = x0 + 12;
    for (const ch of num) { const m = D3[ch] || D3[0]; for (let i = 0; i < 12; i++) if (m[i] === '#') px(cx + (i % 3), deck + 9 + Math.floor(i / 3), f.D); cx += 4; }
  }
}
function finSet(P, x, y) {
  P([[x, y + 6], [x - 2, y - 8], [x + 4, y - 8], [x + 14, y + 6]], 'C');
  P([[x + 8, y + 6], [x + 8, y - 2], [x + 12, y - 2], [x + 20, y + 6]], 'c');
}
function head(f, P, cx, top, w, h, fin = true) {
  // a mecha "head" bridge: angled block, glowing visor, V-fin crest
  const l = cx - w / 2, r = cx + w / 2;
  P([[l, top + h], [l + 2, top + 3], [l + 6, top], [r - 6, top], [r - 2, top + 3], [r, top + h]], 'A');
  P([[r - 6, top], [r - 2, top + 3], [r, top + h], [r - 4, top + h]], 'a');
  R(l + 3, top + 3, w - 6, 4, f.D); R(l + 4, top + 4, w - 8, 2, f.G); px(l + 4, top + 4, f.W);
  R(cx - 3, top + h - 3, 6, 1, f.D);
  if (fin) {
    line(cx - 1, top, cx - 9, top - 7, f.Y, 2); line(cx + 1, top, cx + 9, top - 7, f.Y, 2);
    P([[cx - 2, top + 1], [cx, top - 3], [cx + 2, top + 1]], 'C');
  }
}

const DRAW = {
  battleship(f, P) {
    finSet(P, 4, 26);
    hullBase(f, P, 2, 128, 32, 131, 52, '07');
    // superstructure (shoulders)
    P([[44, 32], [50, 22], [88, 22], [94, 32]], 'A'); P([[46, 28], [92, 28], [94, 32], [44, 32]], 'a');
    for (let x = 54; x < 86; x += 4) R(x, 25, 2, 1, f.D);
    P([[80, 22], [84, 16], [92, 16], [94, 22]], 'a'); R(84, 18, 6, 1, f.G);
    line(54, 22, 50, 6, f.d); R(48, 6, 5, 1, f.d); px(50, 4, f.G);
    // shoulder armour flanking the head
    P([[48, 22], [52, 14], [58, 12], [60, 22]], 'a'); R(52, 15, 5, 1, f.C); px(55, 18, f.G);
    P([[76, 22], [78, 12], [84, 14], [88, 22]], 'a'); R(79, 15, 5, 1, f.C); px(81, 18, f.G);
    head(f, P, 68, 10, 24, 12);
    // main twin beam turret, front
    P([[94, 32], [97, 24], [112, 24], [116, 32]], 'A'); P([[95, 29], [115, 29], [116, 32], [94, 32]], 'a');
    R(112, 23, 16, 3, f.D); R(112, 23, 16, 1, f.d); R(112, 28, 14, 3, f.D); R(112, 28, 14, 1, f.d); R(118, 22, 3, 10, f.s);
    R(126, 23, 3, 4, f.C); R(124, 27, 3, 3, f.C); R(101, 26, 3, 2, f.G);
    // rear turret
    P([[24, 32], [27, 26], [40, 26], [43, 32]], 'A'); R(10, 27, 16, 2, f.D); R(10, 27, 16, 1, f.d); R(32, 28, 2, 2, f.G);
  },
  carrier(f, P) {
    finSet(P, 4, 24);
    hullBase(f, P, 2, 140, 30, 143, 50, '01');
    // flight deck
    P([[4, 24], [130, 24], [142, 30], [4, 30]], 'a'); R(4, 24, 126, 1, f.A);
    for (let x = 10; x < 124; x += 10) R(x, 26, 5, 1, f.W);
    R(4, 29, 136, 1, f.C);
    // hangar lights on the side
    R(18, 36, 60, 5, f.D); for (let x = 20; x < 76; x += 6) R(x, 38, 3, 1, f.G);
    // parked drones
    for (const x of [16, 32, 48]) { P([[x, 24], [x + 4, 19], [x + 10, 22], [x + 8, 24]], 'C'); px(x + 5, 21, f.G); }
    // island tower with head
    P([[86, 24], [89, 14], [110, 14], [113, 24]], 'A'); P([[88, 20], [112, 20], [113, 24], [86, 24]], 'a');
    head(f, P, 99, 4, 20, 10);
    P([[104, 4], [108, -2 + 2], [114, 2], [110, 6]], 'd'); px(112, 1, f.G);
  },
  cruiser(f, P) {
    finSet(P, 4, 26);
    hullBase(f, P, 2, 108, 32, 111, 52, '24');
    // missile block
    P([[18, 32], [21, 24], [44, 24], [47, 32]], 'A'); P([[19, 29], [46, 29], [47, 32], [18, 32]], 'a');
    for (let x = 23; x < 43; x += 4) { R(x, 25, 3, 2, f.D); px(x + 1, 25, f.C); }
    // tower
    P([[48, 32], [52, 22], [74, 22], [78, 32]], 'A'); P([[50, 28], [76, 28], [78, 32], [48, 32]], 'a');
    head(f, P, 62, 14, 20, 10);
    line(62, 14, 62, 0, f.d); R(56, 3, 13, 1, f.d); R(58, 6, 9, 1, f.d); px(62, 0, f.G);
    // front gun
    P([[82, 32], [85, 26], [96, 26], [98, 32]], 'A'); R(96, 27, 12, 2, f.D); R(96, 27, 12, 1, f.d); R(88, 28, 2, 2, f.G);
  },
  submarine(f, P) {
    P([[2, 22], [0, 12], [6, 12], [14, 18]], 'C');
    P([[2, 22], [14, 16], [88, 16], [106, 22], [94, 32], [10, 32]], 'A');
    P([[6, 26], [100, 26], [94, 32], [10, 32]], 'a');
    P([[10, 20], [90, 20], [94, 22], [10, 22]], 'C');
    R(14, 16, 74, 1, f.W);
    for (let x = 24; x < 84; x += 14) R(x, 23, 1, 7, f.a);
    // sail with head
    P([[40, 16], [44, 6], [68, 6], [72, 16]], 'A'); P([[62, 6], [68, 6], [72, 16], [66, 16]], 'a');
    R(46, 9, 18, 3, f.D); R(47, 10, 16, 1, f.G);
    line(56, 6, 50, 0, f.Y, 1); line(58, 6, 64, 0, f.Y, 1);
    R(98, 20, 4, 3, f.G);
  },
  interceptor(f, P) {
    hullBase(f, P, 2, 76, 24, 79, 40, '3');
    P([[16, 24], [10, 8], [16, 8], [28, 24]], 'C'); P([[22, 24], [20, 14], [24, 14], [32, 24]], 'c');
    // railgun
    P([[46, 24], [49, 18], [58, 18], [60, 24]], 'a'); R(50, 15, 26, 2, f.D); R(50, 19, 24, 2, f.D); R(52, 17, 22, 2, f.G);
    head(f, P, 40, 14, 18, 10);
  },
};

export function sideSprite(type, fac) {
  return memo('side:' + type + fac, () => {
    const d = DESIGN[type], f = FACTIONS[fac];
    return sprite(d.w, d.h, () => DRAW[type](f, (pts, r) => poly(pts, f[r])));
  });
}

// Generic hull section in smoke, used when you hit a ship whose type is still secret.
export function hullChunk(fac) {
  return memo('chunk:' + fac, () => {
    const f = FACTIONS[fac];
    return sprite(90, 36, () => {
      const P = (pts, r) => poly(pts, f[r]);
      P([[4, 18], [10, 14], [84, 14], [88, 20], [82, 34], [8, 34], [2, 26]], 'A');
      P([[6, 26], [86, 26], [82, 34], [8, 34]], 'a');
      P([[8, 19], [84, 19], [84, 21], [8, 21]], 'C');
      R(10, 14, 72, 1, f.W);
      P([[34, 14], [38, 6], [56, 6], [60, 14]], 'A'); R(40, 8, 14, 3, f.D); R(41, 9, 12, 1, f.G);
      for (const [x, y] of [[20, 24], [48, 28], [66, 23]]) { R(x, y, 5, 4, f.D); px(x + 2, y + 1, PAL.orng); }
      for (let y = 15; y < 34; y += 3) { px(2 + (y % 2), y, f.D); px(87 - (y % 2), y, f.D); }
    });
  });
}

// Top view: horizontal, bow to the right, cell size cs. Rotate a quarter turn for vertical ships.
export function topSprite(type, fac, cs) {
  return memo('top:' + type + fac + cs, () => {
    const f = FACTIONS[fac], n = TYPE[type].len, w = n * cs - 4, h = cs - 6, m = h / 2;
    return sprite(w, h, () => {
      const P = (pts, r) => poly(pts, f[r]);
      P([[0, 2], [4, 0], [w - 10, 0], [w, m], [w - 10, h], [4, h], [0, h - 2]], 'A');
      P([[0, m + 1], [w - 4, m + 1], [w - 10, h], [4, h], [0, h - 2]], 'a');
      R(4, m - 1, w - 14, 2, f.C);
      R(4, 0, w - 14, 1, f.W);
      if (type === 'carrier') { R(6, 2, w - 22, h - 4, f.a); for (let x = 8; x < w - 18; x += 7) R(x, m, 4, 1, f.W); R(w - 22, 1, 8, h - 2, f.A); R(w - 20, m - 1, 4, 2, f.G); }
      else {
        // turrets and the bridge
        const hx = Math.round(w * 0.45);
        R(hx - 4, 2, 9, h - 4, f.A); R(hx - 3, 3, 7, h - 6, f.a); R(hx + 1, m - 1, 3, 2, f.G);
        if (n >= 3) { R(w - 18, m - 3, 6, 6, f.D); R(w - 12, m - 2, 6, 1, f.d); R(w - 12, m + 1, 6, 1, f.d); }
        if (n >= 4) { R(8, m - 3, 6, 6, f.D); R(4, m - 2, 4, 1, f.d); R(4, m + 1, 4, 1, f.d); }
        if (type === 'submarine') { R(4, m - 1, w - 14, 2, f.D); R(hx - 3, m - 1, 7, 2, f.G); }
      }
    });
  });
}

// Little mech drone used by carriers.
export function droneSprite(fac) {
  return memo('drone:' + fac, () => {
    const f = FACTIONS[fac];
    return sprite(12, 7, () => { poly([[0, 3], [5, 0], [11, 3], [5, 6]], f.A); poly([[2, 3], [5, 1], [6, 3]], f.C); R(7, 3, 3, 1, f.G); R(0, 2, 2, 3, f.C); });
  });
}
export function missileSprite(fac) {
  return memo('missile:' + fac, () => {
    const f = FACTIONS[fac];
    return sprite(9, 3, () => { R(0, 0, 7, 3, f.A); R(7, 1, 2, 1, f.C); R(0, 0, 2, 3, f.C); });
  });
}
