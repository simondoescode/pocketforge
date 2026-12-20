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
};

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
    ol: PAL.ol,
    deep: mix(f.c, PAL.ol, 0.5),
    shade: f.c,
    mid: mix(f.C, f.c, 0.28),
    lit: mix(f.C, f.A, 0.42),
    hi: mix(f.C, '#ffffff', 0.68),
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
function barrel34(p, x0, y0, len, r, tilt = -0.34) {
  const dx = Math.cos(tilt), dy = Math.sin(tilt);
  const nx = -dy, ny = dx;
  const x1 = x0 + dx * len, y1 = y0 + dy * len;
  // Dark mounting collar / recoil jacket
  const col = [
    [x0 - nx * (r + 2), y0 - ny * (r + 2)],
    [x0 + dx * 4 - nx * (r + 2), y0 + dy * 4 - ny * (r + 2)],
    [x0 + dx * 4 + nx * (r + 2), y0 + dy * 4 + ny * (r + 2)],
    [x0 + nx * (r + 2), y0 + ny * (r + 2)],
  ];
  poly(col, p.dark); outlinePoly(col, p.ol);
  // Barrel body with crisp outer ink border
  const out = [
    [x0 + dx * 3 - nx * (r + 1), y0 + dy * 3 - ny * (r + 1)],
    [x1 - nx * (r + 1), y1 - ny * (r + 1)],
    [x1 + nx * (r + 1), y1 + ny * (r + 1)],
    [x0 + dx * 3 + nx * (r + 1), y0 + dy * 3 + ny * (r + 1)],
  ];
  poly(out, p.ol);
  const body = [
    [x0 + dx * 3 - nx * r, y0 + dy * 3 - ny * r],
    [x1 - nx * r, y1 - ny * r],
    [x1 + nx * r, y1 + ny * r],
    [x0 + dx * 3 + nx * r, y0 + dy * 3 + ny * r],
  ];
  poly(body, p.mid);
  // Shaded underside
  poly([
    [x0 + dx * 3 + nx * (r * 0.25), y0 + dy * 3 + ny * (r * 0.25)],
    [x1 + nx * (r * 0.25), y1 + ny * (r * 0.25)],
    [x1 + nx * r, y1 + ny * r],
    [x0 + dx * 3 + nx * r, y0 + dy * 3 + ny * r],
  ], p.shade);
  // Bright cylindrical highlight strip near top edge
  line(x0 + dx * 4 - nx * (r * 0.55), y0 + dy * 4 - ny * (r * 0.55), x1 - dx * 2 - nx * (r * 0.55), y1 - dy * 2 - ny * (r * 0.55), p.lit);
  line(x0 + dx * 5 - nx * (r * 0.8), y0 + dy * 5 - ny * (r * 0.8), x1 - dx * 4 - nx * (r * 0.8), y1 - dy * 4 - ny * (r * 0.8), p.hi);
  // Crisp muzzle ring & dark circular bore
  disc(x1, y1, r + 0.5, p.ol);
  disc(x1, y1, Math.max(1, r - 0.5), p.dark);
  disc(x1 + 0.5, y1 + 0.5, Math.max(1, r - 1.5), p.ol);
  px(x1 - nx * r, y1 - ny * r, p.hi);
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
  const hullPts = [
    [x0, deckY], [x1 - 16, deckY], [x1 - 4, deckY - 2], [bowTip, deckY - 6],
    [bowTip - 1, deckY + 2], [bowTip - 4, deckY + 10], [bowTip - 10, keelY - 4],
    [x1 - 16, keelY], [x0 + 2, keelY],
  ];
  poly(hullPts, p.mid);
  // Upper bevel highlight band right below the gunwale
  R(x0 + 1, deckY + 1, x1 - x0 - 15, 2, p.lit);
  R(x0 + 1, deckY + 1, x1 - x0 - 15, 1, p.hi);
  line(x1 - 16, deckY + 1, bowTip - 1, deckY - 5, p.hi);
  R(x0 + 1, deckY + 3, x1 - x0 - 15, 1, p.shade);
  // Lower waterline shade band
  poly([[x0 + 2, keelY - 5], [x1 - 11, keelY - 5], [x1 - 16, keelY], [x0 + 2, keelY]], p.shade);
  // Smooth shaded curve along the raked bow underside (NO square dither blocks!)
  poly([
    [x1 - 18, deckY + 4], [bowTip - 1, deckY - 4], [bowTip - 1, deckY + 2],
    [bowTip - 4, deckY + 10], [bowTip - 10, keelY - 4], [x1 - 16, keelY], [x1 - 24, keelY],
  ], p.shade);
  line(x1 - 17, deckY + 3, bowTip - 2, deckY - 4, p.lit);
  outlinePoly(hullPts, p.ol);

  // Subtle vertical hull stiffener ribs (1px lit + 1px shade — NOT blinding white!)
  for (let rx = x0 + 11; rx < x1 - 26; rx += ribStep) {
    R(rx, deckY + 8, 1, keelY - deckY - 14, p.lit);
    R(rx + 1, deckY + 8, 1, keelY - deckY - 14, p.shade);
  }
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

const DRAW = {
  battleship(f) {
    const p = ramp(f);
    hull34(p, 2, 126, 52, 129, 72, 16);
    // Tall tiered aft bridge tower
    block34(p, 4, 24, 26, 28, 6, 1);
    block34(p, 10, 14, 16, 11, 5, 1);
    radarPlate(p, 19, 8, 5);
    // Super-firing B turret (elevated aft)
    boxOL(32, 38, 24, 12, p.shade, p.ol);
    block34(p, 33, 20, 29, 19, 7, 0);
    // Fine vertical side access ladder on B turret
    for (let ly = 23; ly < 37; ly += 3) R(38, ly, 4, 1, p.dark);
    line(37, 22, 37, 37, p.ol); line(42, 22, 42, 37, p.ol);
    // B turret twin angled cannons
    barrel34(p, 62, 27, 36, 3.0, -0.34);
    barrel34(p, 59, 22, 34, 2.7, -0.34);
    // Main forward A turret (foreground heavy!)
    block34(p, 54, 33, 31, 19, 7, 0);
    for (let ly = 36; ly < 50; ly += 3) R(59, ly, 4, 1, p.dark);
    line(58, 35, 58, 50, p.ol); line(63, 35, 63, 50, p.ol);
    boxOL(73, 36, 6, 4, p.dark, p.ol); R(74, 37, 3, 2, p.glow);
    // A turret twin heavy angled cannons
    barrel34(p, 85, 40, 36, 3.4, -0.34);
    barrel34(p, 81, 34, 34, 3.0, -0.34);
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
    line(27, 12, 27, 5, p.ol);
    radarPlate(p, 28, 8, 6);
    // Signature oversized BRIGHT tilted 3x2 multi-cell missile pod!
    pod34(p, 42, 28, 22, 12, 3, 2);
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
    boxOL(43, 6, 5, 9, p.mid, p.ol); R(44, 7, 1, 7, p.hi);
    boxOL(43, 4, 7, 4, p.dark, p.ol); px(48, 5, p.glow);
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
    block34(p, 56, 8, 11, 8, 4, 0);
    radarPlate(p, 62, 5, 5);
  },
  interceptor(f) {
    const p = ramp(f);
    hull34(p, 2, 82, 40, 86, 56, 12);
    // Rear tilted mini-missile pod
    pod34(p, 6, 23, 14, 8, 2, 2);
    // Compact tall bridge tower with crisp dark windows
    block34(p, 28, 16, 19, 24, 5, 1);
    line(37, 16, 37, 6, p.ol);
    radarPlate(p, 38, 9, 4);
    // Chunky forward turret with twin-rail cannon
    boxOL(52, 31, 12, 8, p.shade, p.ol);
    block34(p, 50, 23, 16, 12, 5, 0);
    barrel34(p, 64, 28, 20, 2.3, -0.32);
    line(67, 27, 80, 22, p.glow);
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
