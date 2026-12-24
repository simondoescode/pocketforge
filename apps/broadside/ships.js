// Broadside: the anime mech warships. Side views for battle scenes, top views for the grid.
// Colours come in roles so every fleet uses the same drawings with its own paint.
import { sprite, poly, R, px, line, disc, mix, PAL } from './gfx.js';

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
  // Fleet paints unlocked by rank. They only change the player's ships.
  steel:    { A: '#c9d1dc', a: '#98a3b4', s: '#687387', C: '#7d8ba3', c: '#4b566c', G: '#9ff3ff', D: '#262c3e', d: '#3f475e', Y: '#ffd23f', W: '#ffffff' },
  navy:     { A: '#eef2f8', a: '#bcc6d8', s: '#8390aa', C: '#2a56c8', c: '#173378', G: '#8fd0ff', D: '#1a2140', d: '#33406e', Y: '#ffd23f', W: '#ffffff' },
  sakura:   { A: '#fff0f4', a: '#e7c3cf', s: '#b6909f', C: '#ff7fa8', c: '#c2406c', G: '#fff07a', D: '#3a2440', d: '#5c3c62', Y: '#ffffff', W: '#ffffff' },
  jungle:   { A: '#b8c49a', a: '#8c9a70', s: '#636f4c', C: '#5f8a2e', c: '#3a5a1a', G: '#ffd23f', D: '#262b1c', d: '#40482e', Y: '#ffb02e', W: '#e8f0d0' },
  midnight: { A: '#4a4e6a', a: '#363a52', s: '#25283c', C: '#b04cff', c: '#5c1fa0', G: '#ff6af0', D: '#141626', d: '#262a44', Y: '#7ff6ff', W: '#a8acd0' },
  arctic:   { A: '#ffffff', a: '#d4e6f2', s: '#9fbcd2', C: '#6fd6ff', c: '#2f8ab8', G: '#d8ffff', D: '#28405a', d: '#3e5e7e', Y: '#ffffff', W: '#ffffff' },
  gold:     { A: '#fff1b8', a: '#e8c76a', s: '#b08a30', C: '#ffcf2e', c: '#b07a10', G: '#ffffff', D: '#3a2a14', d: '#5e4620', Y: '#ff6a4a', W: '#ffffff' },
};
// Paints in unlock order, with the rank that unlocks each. 'own' keeps the commander's colours.
export const PAINTS = [
  { id: 'own', name: 'OWN COLOURS', rank: 0 }, { id: 'steel', name: 'GUNMETAL', rank: 1 }, { id: 'navy', name: 'NAVY', rank: 2 },
  { id: 'sakura', name: 'SAKURA', rank: 3 }, { id: 'jungle', name: 'JUNGLE', rank: 4 }, { id: 'midnight', name: 'MIDNIGHT', rank: 5 },
  { id: 'arctic', name: 'ARCTIC', rank: 6 }, { id: 'gold', name: 'GOLD', rank: 7 },
];

const cache = new Map();
const memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };

// Each design: canvas size, waterline (y where the sea meets the hull), muzzle point, head point.
// Plus optional secondary muzzle for multi-turret broadsides.
export const DESIGN = {
  battleship: { w: 132, h: 78, water: 70, muzzle: [120, 27], muzzle2: [99, 13], head: [26, 22], bowX: 112 },
  carrier:    { w: 142, h: 70, water: 62, muzzle: [122, 32], head: [54, 16], bowX: 120 },
  cruiser:    { w: 116, h: 76, water: 68, muzzle: [66, 30], gunMuzzle: [92, 34], head: [28, 22], bowX: 98 },
  submarine:  { w: 108, h: 60, water: 48, muzzle: [98, 42], head: [48, 22], bowX: 92 },
  interceptor:{ w: 90, h: 62, water: 54, muzzle: [81, 22], head: [38, 16], bowX: 74 },
};

// Warm contrasting wooden/brass deck ramp shared across fleets (classic GBA naval palette).
const DECK = { hi: '#f6d488', top: '#dfa250', mid: '#ba7e34', lo: '#7e5020' };

// Rich 5-tone cel-shaded faction ramp derived from FACTIONS roles (keeps every fleet's paint).
function ramp(f) {
  return {
    // Warm painted-steel hulls; faction colors stay in lamps and markings.
    ol: '#17233a',
    deep: mix(f.c, PAL.ol, 0.35),
    shade: f.c,
    mid: mix(f.C, f.A, 0.30),
    lit: mix(f.C, f.A, 0.58),
    hi: mix(f.A, '#ffffff', 0.55),
    glow: f.G,
    dark: f.D,
  };
}

function outlinePoly(pts, c = PAL.ol) {
  for (let i = 0; i < pts.length; i++) line(pts[i][0], pts[i][1], pts[(i + 1) % pts.length][0], pts[(i + 1) % pts.length][1], c);
}
function boxOL(x, y, w, h, fill, c = PAL.ol) {
  R(x, y, w, h, c);
  R(x + 1, y + 1, w - 2, h - 2, fill);
}
function ditherSpan(x, y, w, h, c) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  for (let yy = 0; yy < h; yy++) for (let xx = (yy & 1); xx < w; xx += 2) px(x + xx, y + yy, c);
}

// Angled 3/4 cylindrical gun barrel with dark outline, specular crest, recoil collar & dark bore.
function barrel34(p, x0, y0, len, r, mount = true) {
  const h = Math.max(5, Math.round(r * 2 + 2));
  const y = Math.round(y0 - h / 2), x = Math.round(x0), end = Math.round(x0 + len);
  if (mount) cannonMount(p, x - 7, y - 3, 12, h + 6);
  R(x - 3, y, 3, h, p.shade); R(x - 2, y + 1, 1, h - 2, p.lit);
  R(x, y + 1, 3, h - 2, p.mid); R(x + 3, y, 2, h, p.ol);
  R(x + 5, y, Math.max(1, end - x - 10), h, p.ol);
  R(x + 6, y + 1, Math.max(1, end - x - 11), h - 2, p.mid);
  R(x + 7, y + 1, Math.max(1, end - x - 14), Math.max(1, Math.floor(h / 3)), p.hi);
  R(x + 7, y + Math.floor(h / 2), Math.max(1, end - x - 12), 1, p.lit);
  R(end - 9, y - 1, 2, h + 2, p.deep);
  R(end - 5, y - 1, 3, h + 2, p.dark); R(end - 2, y, 2, h, p.ol);
  R(end, y + 1, 2, h - 2, p.dark);
}
// Fine plate work used across hulls and deckhouses: rivets, seams, vents,
// access hatches and ladder rungs at the same scale as the silhouette.
function plateDetail(p, x, y, w, h, step = 8) {
  R(x + 2, y + 2, Math.max(2, w - 4), 1, p.hi);
  R(x + 2, y + h - 3, Math.max(2, w - 4), 1, p.deep);
  for (let sx = x + step; sx < x + w - 3; sx += step) {
    R(sx, y + 3, 1, Math.max(2, h - 6), p.deep);
    px(sx + 1, y + 4, p.lit);
  }
  for (const sx of [x + 3, x + w - 4]) for (const sy of [y + 4, y + h - 5]) px(sx, sy, p.hi);
}
function turretDeck(p, x, y, w) {
  boxOL(x, y, w, 8, p.dark, p.ol);
  R(x + 2, y + 1, w - 4, 2, p.deep);
  R(x + 3, y + 2, w - 6, 1, p.hi);
  for (let tx = x + 4; tx < x + w - 3; tx += 5) px(tx, y + 5, p.lit);
  R(x + 2, y + 7, w - 4, 2, p.ol);
}
function cannonMount(p, x, y, w, h) {
  boxOL(x, y, w, h, p.dark, p.ol);
  R(x + 2, y + 1, w - 4, 2, p.shade);
  R(x + 2, y + h - 3, w - 4, 1, p.deep);
  px(x + 2, y + 2, p.hi); px(x + w - 3, y + 2, p.lit);
}function ladder(p, x, y, h) {
  R(x, y, 2, h, p.ol); R(x + 5, y, 2, h, p.ol);
  for (let ry = y + 2; ry < y + h - 1; ry += 3) R(x + 1, ry, 5, 1, p.hi);
  R(x + 2, y + 1, 1, h - 2, p.mid);
}
function turretHousing(p, x, y, w, h) {
  // Flat armored turret with a stepped roof, cheek plates and service hatch.
  const pts = [[x, y + 5], [x + 5, y], [x + w - 6, y], [x + w, y + 5], [x + w, y + h], [x, y + h]];
  poly(pts, p.mid);
  poly([[x + 2, y + 5], [x + 6, y + 2], [x + w - 7, y + 2], [x + w - 3, y + 5]], p.lit);
  R(x + 2, y + 7, 3, h - 9, p.shade);
  R(x + 6, y + h - 4, w - 9, 2, p.deep);
  outlinePoly(pts, p.ol);
  plateDetail(p, x + 5, y + 5, w - 10, h - 7, 9);
  boxOL(x + Math.floor(w * .58), y + 5, 7, 5, p.dark, p.ol);
  R(x + Math.floor(w * .58) + 1, y + 6, 4, 1, p.glow);
}
// Chunky 3/4 superstructure block with crisp internal dark outline & optional window row.
function block34(p, x, y, w, h, d, winRows = 0) {
  const top = [[x, y], [x + d, y - d], [x + w + d, y - d], [x + w, y]];
  const side = [[x + w, y], [x + w + d, y - d], [x + w + d, y + h - d], [x + w, y + h]];
  // Fill planes
  poly(top, p.lit);
  R(x, y, w, h, p.mid);
  poly(side, p.shade);
  // Crisp edge lighting
  R(x + 1, y + 1, w - 2, 1, p.hi);
  R(x + 1, y + 1, 1, h - 2, p.lit);
  R(x + 1, y + h - 2, w - 2, 1, p.shade);
  // Internal crisp 1px dark linework separating faces
  outlinePoly(top, p.ol);
  outlinePoly(side, p.ol);
  line(x, y, x, y + h, p.ol);
  line(x, y + h, x + w, y + h, p.ol);
  line(x + w, y, x + w, y + h, p.ol);
  // Recessed black rectangular bridge windows
  for (let r = 0; r < winRows; r++) {
    const wy = y + 3 + r * 5;
    for (let wx = x + 3; wx < x + w - 4; wx += 4) {
      R(wx, wy, 2, 3, p.ol);
      if (r === 0) px(wx, wy, p.glow);
    }
  }
  // Face plates, inset access panels and a few bright rivets break up the
  // broad flat walls without making the silhouette noisy.
  if (w > 17 && h > 14) {
    R(x + 4, y + 9, Math.max(3, Math.floor(w * .34)), 1, p.shade);
    R(x + 4, y + 10, 1, Math.max(2, h - 15), p.hi);
    boxOL(x + w - 10, y + h - 9, 6, 5, p.shade, p.ol);
    R(x + w - 9, y + h - 8, 4, 1, p.lit);
    px(x + 3, y + h - 4, p.hi);
  }
}

// Chunky 3/4 hull with gracefully curved bow, warm tan deck, hawsehole & subtle hull ribs.
function hull34(p, x0, x1, deckY, bowTip, keelY, ribStep = 15) {
  const deckBack = deckY - 10;
  // Warm tan top deck surface
  const deckPts = [
    [x0, deckY - 2], [x0 + 6, deckBack], [x1 - 14, deckBack],
    [bowTip - 3, deckY - 5], [x1 - 6, deckY + 2], [x0, deckY + 2],
  ];
  poly(deckPts, DECK.top);
  for (let x = x0 + 9; x < x1 - 16; x += 7) line(x, deckBack + 1, x - 3, deckY - 1, DECK.mid);
  line(x0 + 6, deckBack + 1, x1 - 14, deckBack + 1, DECK.hi);
  // Recessed shadow lip inside raised bow coaming
  poly([[x1 - 28, deckBack + 2], [x1 - 14, deckBack], [bowTip - 4, deckY - 5], [x1 - 10, deckY + 1], [x1 - 25, deckY + 1]], DECK.lo);
  poly([[x1 - 26, deckBack + 3], [x1 - 16, deckBack + 2], [bowTip - 6, deckY - 3], [x1 - 13, deckY]], DECK.mid);
  outlinePoly(deckPts, p.ol);

  // Curved raked hull silhouette (graceful upward sweep at the bow!)
  // Raked clipper bow: a sharp prow that sweeps back in one clean line to the keel.
  const hullPts = [
    [x0, deckY], [x1 - 16, deckY], [x1 - 4, deckY - 2], [bowTip, deckY - 6],
    [bowTip - 5, deckY + 4], [x1 - 14, keelY - 3],
    [x1 - 20, keelY], [x0 + 4, keelY], [x0, keelY - 4],
  ];
  poly(hullPts, p.mid);
  // Continuous armored belt with inset maintenance panels.
  R(x0 + 3, deckY + 5, x1 - x0 - 24, 2, p.lit);
  R(x0 + 3, deckY + 7, x1 - x0 - 24, 1, p.deep);
  // Upper bevel highlight band right below the gunwale
  R(x0 + 1, deckY + 1, x1 - x0 - 15, 2, p.lit);
  R(x0 + 1, deckY + 1, x1 - x0 - 15, 1, p.hi);
  line(x1 - 16, deckY + 1, bowTip - 1, deckY - 5, p.hi);
  R(x0 + 1, deckY + 3, x1 - x0 - 15, 1, p.shade);
  // Lower waterline shade band
  poly([[x0 + 2, keelY - 5], [x1 - 11, keelY - 5], [x1 - 16, keelY], [x0 + 2, keelY]], p.shade);
  // Smooth shaded curve along the raked bow underside (NO square dither blocks!)
  poly([
    [x1 - 18, deckY + 4], [bowTip - 1, deckY - 4], [bowTip - 5, deckY + 4],
    [x1 - 14, keelY - 3], [x1 - 20, keelY], [x1 - 26, keelY],
  ], p.shade);
  // Bow wave cutter: a bright armour edge along the prow.
  line(bowTip - 1, deckY - 4, bowTip - 5, deckY + 4, p.hi);
  line(x1 - 17, deckY + 3, bowTip - 2, deckY - 4, p.lit);
  outlinePoly(hullPts, p.ol);

  // Subtle vertical hull stiffener ribs (1px lit + 1px shade — NOT blinding white!)
  for (let rx = x0 + 11; rx < x1 - 26; rx += ribStep) {
    R(rx, deckY + 8, 1, keelY - deckY - 14, p.lit);
    R(rx + 1, deckY + 8, 1, keelY - deckY - 14, p.shade);
  }
  for (let rx = x0 + 8; rx < x1 - 35; rx += ribStep * 2) {
    boxOL(rx, deckY + 12, 7, 5, p.shade, p.ol);
    R(rx + 1, deckY + 13, 5, 1, p.lit);
    px(rx + 1, deckY + 15, p.hi); px(rx + 5, deckY + 15, p.hi);
  }
  // Bow and stern fittings, framed armor panels and paired scupper notches.
  for (let rx = x0 + 5; rx < x1 - 32; rx += ribStep * 2) {
    R(rx, deckY + 5, 5, 3, p.ol); R(rx + 1, deckY + 5, 3, 1, p.lit);
    R(rx + 2, keelY - 9, 5, 2, p.deep);
  }
  boxOL(x0 + 5, deckY + 11, 7, 6, p.shade, p.ol);
  R(x0 + 7, deckY + 12, 3, 1, p.lit);
  // Raised bow bollard posts & crisp bevelled anchor hawsehole
  R(bowTip - 3, deckY - 9, 3, 5, p.ol); R(bowTip - 2, deckY - 8, 1, 3, p.hi);
  for (const bx of [x0 + 16, x0 + 30, x1 - 38]) { R(bx, deckY - 2, 3, 3, p.ol); R(bx + 1, deckY - 1, 1, 1, p.lit); }
  const hx = x1 - 21, hy = deckY + 7;
  boxOL(hx - 1, hy - 1, 7, 7, p.mid, p.ol);
  R(hx + 1, hy + 1, 3, 3, p.deep);
  R(hx, hy, 4, 1, p.hi);
  px(hx, hy + 1, p.lit);
}

// Angled 3/4 radar dish plate with subtle crisp checkerboard glint.
function radarPlate(p, cx, cy, r = 5) {
  const pts = [[cx - r, cy - r + 2], [cx + 2, cy - r], [cx + r, cy + r - 2], [cx - 2, cy + r]];
  poly(pts, p.lit);
  ditherSpan(cx - r + 2, cy - r + 2, r + 1, r, p.hi);
  outlinePoly(pts, p.ol);
  R(cx - 1, cy + r, 2, 4, p.dark);
}

// Bright tilted multi-cell missile launcher pod on rotating pedestal (NEVER a black blob!).
function pod34(p, x, y, w = 22, h = 11, cols = 3, rows = 2) {
  // Base plate & pedestal
  boxOL(x + 2, y + h + 8, w + 4, 6, p.dark, p.ol);
  R(x + 4, y + h + 9, w, 1, p.lit);
  boxOL(x + Math.round(w / 2), y + h + 1, 7, 9, p.shade, p.ol);
  R(x + Math.round(w / 2) + 1, y + h + 2, 2, 6, p.lit);
  // Tilted box faces angled up-right!
  const dx = 10, dy = -6;
  const top = [[x, y], [x + w, y + dy], [x + w + dx, y + dy + 5], [x + dx, y + 5]];
  const side = [[x, y], [x + dx, y + 5], [x + dx, y + 5 + h], [x, y + h]];
  const front = [[x + dx, y + 5], [x + w + dx, y + dy + 5], [x + w + dx, y + dy + 5 + h], [x + dx, y + 5 + h]];
  poly(top, p.hi);
  poly(side, p.shade);
  poly(front, p.mid);
  // Crisp highlight lines & tube divider grid inside the front face!
  line(x + 1, y + 1, x + w - 1, y + dy + 1, '#ffffff');
  // Individual recessed dark tube openings (bright frame between every cell!)
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const u = (c + 0.5) / cols, v = (r + 0.5) / rows;
    const tx = Math.round(x + dx + u * w - 2);
    const ty = Math.round(y + 5 + u * dy + v * h - 2);
    R(tx, ty, 4, 4, p.ol);
    R(tx + 1, ty + 1, 2, 2, p.deep);
    px(tx, ty + 3, p.lit);
  }
  // Crisp internal dark outlines separating every face
  outlinePoly(top, p.ol);
  outlinePoly(side, p.ol);
  outlinePoly(front, p.ol);
}

// Rounded 3/4 dome turret (like classic naval deck guns!) with crisp dark barrel slot.
function domeTurret34(p, cx, deckY, tilt = -0.52) {
  // Base ring plate
  boxOL(cx - 8, deckY - 4, 16, 6, p.shade, p.ol);
  R(cx - 7, deckY - 3, 14, 1, p.lit);
  // Rounded turret dome silhouette
  const pts = [[cx - 9, deckY - 3], [cx - 9, deckY - 12], [cx - 5, deckY - 16], [cx + 4, deckY - 16], [cx + 8, deckY - 12], [cx + 8, deckY - 3]];
  poly(pts, p.mid);
  // Rounded right shadow & bright left specular strip
  poly([[cx + 3, deckY - 15], [cx + 8, deckY - 12], [cx + 8, deckY - 3], [cx + 3, deckY - 3]], p.shade);
  R(cx - 7, deckY - 12, 3, 8, p.lit);
  R(cx - 6, deckY - 11, 1, 6, p.hi);
  R(cx - 5, deckY - 15, 8, 2, p.lit);
  outlinePoly(pts, p.ol);
  // Crisp vertical recessed barrel slot
  R(cx + 1, deckY - 13, 3, 8, p.ol);
  // Top hatch / sensor cup
  boxOL(cx - 4, deckY - 21, 9, 6, p.lit, p.ol);
  R(cx - 3, deckY - 20, 7, 1, p.hi);
  // Barrel angled cleanly out of the slot!
  barrel34(p, cx + 2, deckY - 9, 15, 1.9, tilt);
}

// Mech-style command head: a glowing visor across the bridge and a V-fin crest on top.
// (cx, top) is the top-centre of the bridge block; w its width.
function mechHead(p, cx, top, w, visorY, fin = 9) {
  // Visor: dark slot with a bright faction glow and a glint.
  const vx = Math.round(cx - w / 2) + 2, vw = Math.max(6, w - 4);
  R(vx - 1, visorY - 1, vw + 2, 5, p.ol);
  R(vx, visorY, vw, 3, p.glow);
  R(vx, visorY, vw, 1, '#ffffff');
  R(vx + vw - 3, visorY + 1, 2, 1, p.dark);
  // V-fin crest: two swept blades meeting at a central gem.
  const gy = top - 2;
  for (const sgn of [-1, 1]) {
    const blade = [[cx + sgn, gy + 1], [cx + sgn * (fin + 2), gy - fin + 1], [cx + sgn * (fin + 3), gy - fin - 1], [cx + sgn * 3, gy + 2]];
    poly(blade, CREST.mid); outlinePoly(blade, p.ol);
    line(cx + sgn * 2, gy, cx + sgn * (fin + 1), gy - fin + 1, CREST.hi);
  }
  boxOL(cx - 2, gy - 1, 5, 5, p.dark, p.ol);
  R(cx - 1, gy, 3, 3, PAL.red); px(cx - 1, gy, '#ffd0c0');
}
const CREST = { mid: '#f2c14e', hi: '#fff3a0' };

const DRAW = {
  battleship(f) {
    const p = ramp(f);
    hull34(p, 2, 126, 52, 129, 72, 16);
    // Aft funnel with a hot exhaust cap.
    block34(p, 6, 30, 14, 22, 5, 0);
    boxOL(7, 26, 12, 5, p.dark, p.ol); R(9, 27, 8, 1, p.glow);
    // Aft turret, facing forward like the rest of the battery.
    turretHousing(p, 20, 40, 17, 12);
    barrel34(p, 37, 45, 12, 2.2, false);
    // Command tower in the middle of the ship with the mech head on top.
    block34(p, 40, 22, 20, 30, 6, 0);
    plateDetail(p, 41, 30, 17, 20, 7);
    block34(p, 43, 12, 13, 11, 4, 0);
    mechHead(p, 50, 12, 13, 15, 9);
    line(42, 22, 42, 6, p.ol); px(42, 5, p.glow);
    // B turret: superfiring on a tall barbette so its guns clear the A turret.
    boxOL(66, 34, 18, 18, p.shade, p.ol); R(67, 35, 16, 1, p.lit); ladder(p, 70, 36, 15);
    turretHousing(p, 64, 20, 22, 15);
    barrel34(p, 86, 25, 30, 2.8, false);
    barrel34(p, 86, 31, 27, 2.4, false);
    // A turret: low and heavy at the front.
    turretHousing(p, 90, 38, 20, 14);
    barrel34(p, 110, 43, 15, 2.8, false);
  },
  cruiser(f) {
    const p = ramp(f);
    hull34(p, 2, 110, 50, 113, 70, 14);
    // Aft vertical funnel / comms block
    block34(p, 4, 26, 13, 24, 5, 0);
    boxOL(6, 22, 9, 5, p.dark, p.ol);
    // Main tall tiered bridge tower
    block34(p, 16, 22, 23, 28, 6, 0);
    // Overhanging wrap-around observation balcony with crisp black square windows!
    const balTop = [[12, 21], [19, 17], [42, 17], [38, 22]];
    const balWall = [[12, 22], [38, 22], [38, 29], [12, 29]];
    poly(balTop, p.hi);
    poly(balWall, p.mid);
    poly([[38, 22], [44, 18], [44, 25], [38, 29]], p.shade);
    outlinePoly(balTop, p.ol);
    outlinePoly(balWall, p.ol);
    for (let wx = 14; wx < 36; wx += 4) R(wx, 23, 2, 4, p.ol);
    // Upper deckhouse & angled radar plate
    block34(p, 19, 12, 14, 7, 4, 0);
    mechHead(p, 26, 12, 14, 14, 8);
    // Signature oversized BRIGHT tilted 3x2 multi-cell missile pod!
    pod34(p, 42, 28, 22, 12, 3, 2);
    ladder(p, 21, 26, 20);
    boxOL(6, 40, 8, 6, p.dark, p.ol); R(8, 42, 4, 2, p.glow);
    // Compact rounded dome forward turret!
    domeTurret34(p, 84, 48, -0.52);
  },
  submarine(f) {
    const p = ramp(f);
    // Plump rounded 3/4 bulbous bow emerging from sculpted foam
    const hullPts = [[6, 44], [18, 36], [78, 36], [96, 41], [103, 47], [96, 52], [6, 52]];
    poly(hullPts, p.mid);
    // Smooth cel-shaded curve along top ridge + specular highlight bar
    poly([[14, 38], [76, 38], [94, 43], [80, 42], [18, 42]], p.lit);
    R(22, 38, 52, 2, p.hi);
    // Rounded shaded underside
    poly([[6, 47], [100, 47], [96, 52], [6, 52]], p.shade);
    outlinePoly(hullPts, p.ol);
    // Bow hatch / torpedo bay detail
    boxOL(84, 42, 8, 4, p.dark, p.ol); R(86, 43, 3, 2, p.glow);
    R(18, 40, 5, 2, p.lit);
    // Tall sleek tapered conning tower / sail
    const sailPts = [[34, 38], [38, 17], [47, 13], [57, 16], [62, 38]];
    poly(sailPts, p.mid);
    poly([[48, 14], [57, 16], [62, 38], [52, 38]], p.shade);
    // Bold vertical specular shine strip running down the leading edge!
    poly([[38, 18], [43, 14], [46, 14], [42, 37], [37, 37]], p.lit);
    R(40, 17, 2, 18, p.hi);
    outlinePoly(sailPts, p.ol);
    // Oval side hatch detail
    boxOL(46, 27, 9, 6, p.shade, p.ol);
    R(47, 28, 7, 1, p.lit); px(48, 30, p.glow);
    // Top cap + periscope & thin antenna mast
    mechHead(p, 48, 15, 12, 19, 7);
    // Sonar bands, bow torpedo shutters and tiny hull service marks.
    for (const yy of [43, 46, 49]) R(24, yy, 2, 1, p.hi);
    for (const xx of [87, 91, 95]) { R(xx, 42, 2, 4, p.ol); px(xx, 43, p.glow); }
    boxOL(17, 45, 5, 3, p.shade, p.ol); R(18, 46, 3, 1, p.lit);
    line(36, 19, 36, 9, p.ol); px(36, 8, p.hi);
  },
  carrier(f) {
    const p = ramp(f);
    hull34(p, 2, 134, 46, 138, 64, 18);
    // Dark recessed hangar bay openings on the starboard side
    for (const hx of [16, 48, 78]) {
      boxOL(hx, 50, 19, 8, p.dark, p.ol);
      R(hx + 2, 53, 5, 1, p.glow); R(hx + 11, 53, 5, 1, p.glow);
    }
    // Wide warm-tan angled flight deck overhanging the hull
    const deck = [[4, 40], [16, 29], [122, 29], [139, 36], [124, 44], [4, 44]];
    poly(deck, DECK.top);
    line(16, 30, 122, 30, DECK.hi);
    for (let x = 18; x < 120; x += 12) R(x, 36, 6, 1, PAL.white);
    outlinePoly(deck, p.ol);
    R(4, 43, 120, 2, p.mid); line(4, 45, 124, 45, p.ol);
    // Parked miniature launch drones on deck
    for (const dx of [18, 34]) {
      const dp = [[dx, 35], [dx + 5, 31], [dx + 11, 34], [dx + 7, 36]];
      poly(dp, p.mid); outlinePoly(dp, p.ol); px(dx + 6, 33, p.glow);
    }
    // Chunky island superstructure with black window row & radar
    block34(p, 48, 15, 27, 21, 6, 1);
    plateDetail(p, 49, 17, 24, 17, 7);
    ladder(p, 70, 20, 13);
    block34(p, 56, 9, 12, 8, 4, 0);
    mechHead(p, 62, 9, 12, 11, 6);
    radarPlate(p, 76, 12, 4);
  },
  interceptor(f) {
    const p = ramp(f);
    hull34(p, 2, 82, 40, 86, 56, 12);
    // Rear tilted mini-missile pod
    pod34(p, 6, 23, 14, 8, 2, 2);
    // Compact tall bridge tower with crisp dark windows
    block34(p, 28, 16, 19, 24, 5, 1);
    ladder(p, 44, 21, 16);
    mechHead(p, 37, 16, 17, 19, 7);
    // Chunky forward turret with twin-rail cannon
    boxOL(52, 31, 12, 8, p.shade, p.ol);
    turretHousing(p, 50, 23, 16, 12);
    ladder(p, 51, 25, 8);
    barrel34(p, 64, 28, 20, 3);
  },
};

export function sideSprite(type, fac) {
  return memo('side:' + type + fac, () => {
    const d = DESIGN[type], f = FACTIONS[fac];
    return sprite(d.w, d.h, () => DRAW[type](f));
  });
}

// Animated sculpted 3-tone bow wave & wake hugging a warship's waterline.
// k = integer pixel scale (use 2 for close-up wide duels!).
export function bowWave(x, waterY, w, t, seed = 0, flip = false, k = 1) {
  const step = 3 * k;
  const dir = flip ? -1 : 1;
  const bowX = flip ? x : x + w;
  for (let i = -4 * k; i < w + 6 * k; i += step) {
    const px0 = flip ? x + w - i - step : x + i;
    const distBow = Math.abs((px0 + step / 2) - bowX);
    const wave = Math.sin(t * 7 + (i / k) * 0.28 + seed) * 1.3;
    const bowZone = 32 * k;
    const crest = distBow < bowZone
      ? Math.round(((1 - distBow / bowZone) * 7 + Math.max(0, wave)) * k)
      : Math.max(0, Math.round((1.8 + wave * 0.8) * k));
    // Cool slate-blue shadow skirt tucked under foam
    R(px0, waterY + 2 * k, step + k, (3 + (crest > 3 * k ? 1 : 0)) * k, '#2f5698');
    // Ice-blue foam body
    R(px0, waterY - Math.max(0, crest - k), step, Math.max(2 * k, crest + 2 * k), '#8fd2ff');
    // Pure white crest peaks
    if (crest >= k || ((Math.floor(i / k) + Math.floor(t * 10)) % 9 === 0)) {
      R(px0, waterY - crest, Math.max(k, step - (crest < 3 * k ? k : 0)), 2 * k, PAL.white);
    }
  }
  // Crisp spray droplets popping off the bow wave
  for (let i = 0; i < 5; i++) {
    const p = (t * 2.1 + i * 0.29 + seed) % 1;
    const sx = bowX - dir * Math.round((5 + i * 6 + p * 11) * k);
    const sy = waterY - Math.round((3 + Math.sin(p * Math.PI) * (6 + (i % 2) * 3)) * k);
    R(sx, sy, k, k, i % 2 ? PAL.white : '#c8ecff');
  }
}

// Generic 3/4 hull section in smoke, used when you hit a ship whose type is still secret.
export function hullChunk(fac) {
  return memo('chunk:' + fac, () => {
    const p = ramp(FACTIONS[fac]);
    return sprite(96, 52, () => {
      hull34(p, 4, 88, 32, 92, 48, 14);
      block34(p, 28, 14, 24, 18, 5, 1);
      for (const [x, y] of [[20, 38], [52, 40], [70, 36]]) { R(x, y, 5, 4, PAL.ol); R(x + 1, y + 1, 3, 2, PAL.orng); }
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
      // Deck painted in the fleet colour so each side reads at a glance on the grid.
      P([[2, m - 3], [w - 12, m - 3], [w - 7, m], [w - 12, m + 3], [2, m + 3]], 'C');
      R(4, m - 3, w - 16, 1, mix(f.C, '#ffffff', 0.45));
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
