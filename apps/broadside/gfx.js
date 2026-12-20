// Broadside: pixel drawing helpers. Everything is drawn at a low internal
// resolution with whole-pixel rectangles, then scaled up with no smoothing.
export let W = 240;
export let H = 427;
export function setH(h) { H = h; }
export function setSize(w, h) { W = w; H = h; }

export let X = null;
export function setCtx(c) { X = c; }

export const PAL = {
  ol: '#141833', navy: '#1b1f3b', ink: '#232a55', panel: '#2a3270', panelL: '#3d4a9a', panelD: '#1f2556',
  white: '#ffffff', foam: '#e8f6ff', sea0: '#174a96', sea1: '#2468c0', sea2: '#3f8ee0', sea3: '#7fc4f5',
  yel: '#ffd23f', yelL: '#fff3a0', yelD: '#d99a14', orng: '#ff8a1f', red: '#e0402a', redD: '#9c2420',
  smoke: '#4a4658', smokeL: '#7d7890', grey: '#9aa5b8', greyL: '#d6dde9', greyD: '#5d6780',
  cyan: '#7ff6ff', mint: '#86ecd9', pink: '#ff7f9e', soft: '#aab4d8',
};

export const R = (x, y, w, h, c) => { X.fillStyle = c; X.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
export const px = (x, y, c) => { X.fillStyle = c; X.fillRect(Math.round(x), Math.round(y), 1, 1); };

export function disc(cx, cy, r, c) {
  cx = Math.round(cx); cy = Math.round(cy); r = Math.round(r);
  if (r <= 0) return px(cx, cy, c);
  X.fillStyle = c;
  for (let y = -r; y <= r; y++) {
    const w = Math.floor(Math.sqrt(r * r + r * 0.6 - y * y));
    X.fillRect(cx - w, cy + y, w * 2 + 1, 1);
  }
}
export function ring(cx, cy, r, c) {
  cx = Math.round(cx); cy = Math.round(cy); r = Math.round(r);
  X.fillStyle = c;
  for (let a = 0; a < 64; a++) { const t = a / 64 * Math.PI * 2; X.fillRect(Math.round(cx + Math.cos(t) * r), Math.round(cy + Math.sin(t) * r), 1, 1); }
}

// Scanline polygon fill on pixel centres: crisp, no anti-aliasing.
export function poly(pts, c) {
  X.fillStyle = c;
  let y0 = Infinity, y1 = -Infinity;
  for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
    const sy = y + 0.5, xs = [];
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
      if ((ay <= sy && by > sy) || (by <= sy && ay > sy)) xs.push(ax + (sy - ay) / (by - ay) * (bx - ax));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const a = Math.round(xs[i]), b = Math.round(xs[i + 1]);
      if (b > a) X.fillRect(a, y, b - a, 1);
    }
  }
}

export function line(x0, y0, x1, y1, c, t = 1) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let e = dx + dy; X.fillStyle = c;
  for (let n = 0; n < 2000; n++) {
    X.fillRect(x0, y0, t, t);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * e;
    if (e2 >= dy) { e += dy; x0 += sx; }
    if (e2 <= dx) { e += dx; y0 += sy; }
  }
}

// Draw into a small canvas, then add a 1px dark outline round everything opaque.
export function sprite(w, h, fn, ol = PAL.ol) {
  const s = document.createElement('canvas'); s.width = w + 2; s.height = h + 2;
  const sx = s.getContext('2d', { willReadFrequently: true });
  const keep = X; X = sx; sx.translate(1, 1); fn(); X = keep;
  if (!ol) return s;
  const d = sx.getImageData(0, 0, w + 2, h + 2), a = d.data, o = new Uint8ClampedArray(a);
  const oc = [1, 3, 5].map(i => parseInt(ol.slice(i, i + 2), 16));
  const W2 = w + 2, H2 = h + 2;
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    const i = (y * W2 + x) * 4; if (a[i + 3] > 40) continue;
    if ((x > 0 && a[i - 1] > 40) || (x < W2 - 1 && a[i + 7] > 40) || (y > 0 && a[i - W2 * 4 + 3] > 40) || (y < H2 - 1 && a[i + W2 * 4 + 3] > 40)) {
      o[i] = oc[0]; o[i + 1] = oc[1]; o[i + 2] = oc[2]; o[i + 3] = 255;
    }
  }
  sx.putImageData(new ImageData(o, W2, H2), 0, 0);
  return s;
}
export const put = (s, x, y) => X.drawImage(s, Math.round(x) - 1, Math.round(y) - 1);
// Draw a sprite rotated by quarter turns (exact on pixels).
export function putRot(s, x, y, quarter) {
  X.save(); X.translate(Math.round(x), Math.round(y)); X.rotate(quarter * Math.PI / 2);
  X.drawImage(s, -1, -1); X.restore();
}
export function putFlip(s, x, y) {
  X.save(); X.translate(Math.round(x) + s.width - 1, Math.round(y) - 1); X.scale(-1, 1); X.drawImage(s, 0, 0); X.restore();
}
export function putScaled(s, x, y, k) { X.drawImage(s, Math.round(x) - k, Math.round(y) - k, s.width * k, s.height * k); }

/* ---------- 5x7 pixel font ---------- */
const G = {
  A: '.###.#...##...#######...##...##...#', B: '####.#...##...#####.#...##...#####.', C: '.###.#...##....#....#....#...#.###.',
  D: '####.#...##...##...##...##...#####.', E: '######....#....####.#....#....#####', F: '######....#....####.#....#....#....',
  G: '.###.#...##....#.####...##...#.####', H: '#...##...##...#######...##...##...#', I: '.###...#....#....#....#....#...###.',
  J: '..###...#....#....#....#.#..#..##..', K: '#...##..#.#.#..##...#.#..#..#.#...#', L: '#....#....#....#....#....#....#####',
  M: '#...###.###.#.##.#.##...##...##...#', N: '#...##...###..##.#.##..###...##...#', O: '.###.#...##...##...##...##...#.###.',
  P: '####.#...##...#####.#....#....#....', Q: '.###.#...##...##...##.#.##..#..##.#', R: '####.#...##...#####.#.#..#..#.#...#',
  S: '.#####....#.....###.....#....#####.', T: '#####..#....#....#....#....#....#..', U: '#...##...##...##...##...##...#.###.',
  V: '#...##...##...##...##...#.#.#...#..', W: '#...##...##...##.#.##.#.##.#.#.#.#.', X: '#...##...#.#.#...#...#.#.#...##...#',
  Y: '#...##...#.#.#...#....#....#....#..', Z: '#####....#...#...#...#...#....#####',
  0: '.###.#...##..###.#.###..##...#.###.', 1: '..#...##....#....#....#....#...###.', 2: '.###.#...#....#...#...#...#...#####',
  3: '####.....#....#.###.....#....#####.', 4: '...#...##..#.#.#..#.#####...#....#.', 5: '######....####.....#....##...#.###.',
  6: '.###.#....#....####.#...##...#.###.', 7: '#####....#...#...#...#....#....#...', 8: '.###.#...##...#.###.#...##...#.###.',
  9: '.###.#...##...#.####....#....#.###.',
  '!': '..#....#....#....#....#.........#..', '?': '.###.#...#....#...#...#.........#..', '.': '................................#..',
  ',': '.........................#...#.....', "'": '..#....#...#.......................', ':': '.......#..............#............',
  '-': '...............###...............', '+': '.......#....#..#####..#....#.......', '/': '....#....#...#...#...#...#....#....',
  '<': '...#...#...#...#.....#.....#.....#.', '>': '.#.....#.....#.....#...#...#...#...', '(': '...#...#...#....#....#.....#.....#.',
  ')': '.#.....#.....#....#....#...#...#...', '*': '.....#.#.#.###.#####.###.#.#.#.....', '%': '##..###.#....#...#...#....#.###..##',
  '#': '.#.#.#####.#.#..#.#..#.#.#####.#.#.', '=': '..........#####.....#####..........', '"': '.#.#..#.#..........................',
  '^': '..#...#.#.#...#....................', '_': '..............................#####',
};
for (const k in G) G[k] = G[k].padEnd(35, '.');
export function text(str, x, y, col, s = 1, ol = null, shadow = null) {
  str = String(str).toUpperCase();
  const draw = (ox, oy, cc) => {
    X.fillStyle = cc; let cx = Math.round(x + ox);
    for (const ch of str) {
      const m = G[ch];
      if (m) for (let i = 0; i < 35; i++) if (m[i] === '#') X.fillRect(cx + (i % 5) * s, Math.round(y + oy) + Math.floor(i / 5) * s, s, s);
      cx += 6 * s;
    }
  };
  if (shadow) draw(s, s, shadow);
  if (ol) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) draw(dx, dy, ol);
  draw(0, 0, col);
}
export const tw = (str, s = 1) => String(str).length * 6 * s - s;
export const textC = (str, cx, y, col, s = 1, ol, sh) => text(str, Math.round(cx - tw(str, s) / 2), y, col, s, ol, sh);
export function wrap(str, max) {
  const out = []; let line = '';
  for (const w of String(str).split(' ')) {
    if ((line + ' ' + w).trim().length > max) { if (line) out.push(line); line = w; }
    else line = (line + ' ' + w).trim();
  }
  if (line) out.push(line);
  return out;
}

/* ---------- panels, buttons ---------- */
export function panel(x, y, w, h, fill = PAL.panel, edge = PAL.panelL) {
  R(x, y, w, h, PAL.ol); R(x + 1, y + 1, w - 2, h - 2, fill); R(x + 1, y + 1, w - 2, 1, edge);
  // tech corners
  R(x + 2, y + 2, 4, 1, edge); R(x + 2, y + 2, 1, 4, edge); R(x + w - 6, y + h - 3, 4, 1, edge); R(x + w - 3, y + h - 6, 1, 4, edge);
}
export function button(b, label, opt = {}) {
  const { x, y, w, h } = b;
  const on = opt.on !== false;
  const top = on ? (opt.col || PAL.yel) : PAL.greyD, hi = on ? (opt.hi || PAL.yelL) : PAL.grey, lo = on ? (opt.lo || PAL.yelD) : PAL.ink;
  const pressed = opt.pressed;
  R(x, y, w, h, PAL.ol);
  R(x + 1, y + 1, w - 2, h - 2, lo);
  R(x + 1, y + 1 + (pressed ? 2 : 0), w - 2, h - 5, top);
  R(x + 2, y + 2 + (pressed ? 2 : 0), w - 4, 1, hi);
  const s = opt.s || (h >= 30 ? 2 : 1);
  textC(label, x + w / 2, y + Math.round((h - 3 - 7 * s) / 2) + (pressed ? 2 : 0), on ? (opt.ink || PAL.ol) : PAL.ink, s);
}
export const inside = (b, x, y) => b && x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h;

/* ---------- sky + sea backdrops ---------- */
export const BACKDROPS = {
  day:   { sky: ['#4fb0f2', '#6cc2f8', '#91d4ff', '#bfe8ff'], sea: ['#5fb0f0', '#2f78d0', '#2468c0', '#174a96'], cloud: ['#ffffff', '#cfeeff'], hill: ['#4c8a55', '#6fae6a'] },
  dusk:  { sky: ['#ff8f6b', '#ffab7a', '#ffc58a', '#ffe2a8'], sea: ['#9a86d4', '#6a6cc8', '#3c5bb5', '#223c8a'], cloud: ['#ffe9d0', '#ffc8a8'], hill: ['#6a4a7a', '#8a5f8a'], sun: '#fff2c0' },
  night: { sky: ['#0d1030', '#141a46', '#1d2660', '#2b3474'], sea: ['#2b3a80', '#1c2a66', '#142050', '#0c163c'], cloud: ['#3a4688', '#2c376e'], hill: ['#121838', '#1a2250'], stars: true, moon: '#f4f0d0' },
  storm: { sky: ['#3d4560', '#4d566f', '#5d6780', '#6d7790'], sea: ['#5a7088', '#3d5570', '#2c4560', '#1c3048'], cloud: ['#7a8299', '#5d6780'], hill: ['#2c3a40', '#3c4a50'], rain: true },
  ice:   { sky: ['#9fd8ff', '#b8e4ff', '#d2f0ff', '#ecfaff'], sea: ['#7ac8e8', '#4d9ccc', '#3a80b5', '#24609a'], cloud: ['#ffffff', '#e0f4ff'], hill: ['#e8f6ff', '#bfe3f5'], berg: true },
};
function bands(y0, y1, cols, w = W) {
  const n = cols.length, h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) {
    R(0, y0 + i * h, w, Math.ceil(h) + 1, cols[i]);
    if (i > 0) { const yy = Math.round(y0 + i * h); X.fillStyle = cols[i - 1]; for (let x = (i % 2); x < w; x += 2) X.fillRect(x, yy, 1, 1); }
  }
}
export function cloud(x, y, s, cols) {
  const parts = [[0, 0, 6], [7, -3, 8], [15, 0, 6], [8, 2, 6]];
  for (const [a, b, r] of parts) disc(x + a * s, y + b * s, r * s, cols[1]);
  for (const [a, b, r] of parts) disc(x + a * s, y + b * s - 1, r * s - 1, cols[0]);
}
// Draw a backdrop between y0 and y1 with the horizon at hz; t = seconds for scrolling.
export function backdrop(name, y0, y1, hz, t, seed = 0) {
  const b = BACKDROPS[name] || BACKDROPS.day;
  bands(y0, hz, b.sky);
  if (b.stars) {
    const nStars = Math.max(40, Math.round(W / 6));
    for (let i = 0; i < nStars; i++) { const sx = (i * 53 + seed * 7) % W, sy = y0 + (i * 29) % Math.max(1, hz - y0 - 6); px(sx, sy, (i + Math.floor(t * 3)) % 7 ? '#c8d0ff' : '#ffffff'); }
  }
  if (b.sun) { disc(W * 0.25, hz - 14, 14, b.sun); disc(W * 0.25, hz - 14, 11, '#fffbe6'); }
  if (b.moon) { disc(W * 0.78, y0 + 22, 9, b.moon); disc(W * 0.78 + 4, y0 + 19, 7, b.sky[0]); }
  if (b.cloud && !b.stars) {
    const off = (t * 4) % (W + 60);
    const nClouds = Math.max(2, Math.round(W / 140));
    for (let i = 0; i < nClouds; i++) {
      const sp = 1 - (i % 3) * 0.22;
      const base = (i * 130 + 20 + seed * (40 + i * 17)) % (W + 60);
      const cy = y0 + 18 + (i % 2) * 16 + (i >= 2 ? (i % 3) * 6 : 0);
      cloud(((base + off * sp) % (W + 60)) - 40, Math.min(hz - 10, cy), 1, b.cloud);
    }
  }
  // distant land
  if (b.berg) {
    const bx1 = Math.round(W * 0.08), bx2 = Math.round(W * 0.71);
    poly([[bx1, hz], [bx1 + 14, hz - 12], [bx1 + 24, hz - 8], [bx1 + 36, hz]], b.hill[0]);
    poly([[bx1 + 14, hz - 12], [bx1 + 24, hz - 8], [bx1 + 20, hz]], b.hill[1]);
    poly([[bx2, hz], [bx2 + 16, hz - 9], [bx2 + 30, hz]], b.hill[0]);
    if (W >= 440) { const bx3 = Math.round(W * 0.42); poly([[bx3, hz], [bx3 + 18, hz - 11], [bx3 + 32, hz]], b.hill[0]); poly([[bx3 + 12, hz - 11], [bx3 + 22, hz - 6], [bx3 + 20, hz]], b.hill[1]); }
  } else {
    const hills = W >= 440
      ? [[Math.round(W * 0.14), 34, 8], [Math.round(W * 0.48), 42, 7], [Math.round(W * 0.84), 28, 6]]
      : [[Math.round(W * 0.17), 30, 7], [Math.round(W * 0.82), 22, 5]];
    for (const [cx, rx, ry] of hills) { for (let yy = -ry; yy <= 0; yy++) { const w = Math.round(rx * Math.sqrt(1 - (yy * yy) / (ry * ry))); R(cx - w, hz + yy, w * 2, 1, yy < -ry / 2 ? b.hill[1] : b.hill[0]); } }
  }
  bands(hz, y1, b.sea);
  // moving foam dashes
  for (let y = hz + 3, row = 0; y < y1; y += 5, row++) {
    const sp = 6 + row * 3, off = Math.floor(t * sp) % 18;
    for (let x = ((row * 7) % 18) - off; x < W; x += 18) { R(x, y, 4 + (row > 3 ? 2 : 0), 1, '#e8f6ff'); }
  }
  if (b.rain) {
    const nRain = Math.max(60, Math.round(W / 4));
    X.fillStyle = 'rgba(220,230,255,0.55)';
    for (let i = 0; i < nRain; i++) { const rx = (i * 37 + Math.floor(t * 160) * 3) % W, ry = y0 + ((i * 53 + Math.floor(t * 300)) % Math.max(1, y1 - y0)); X.fillRect(rx, ry, 1, 4); }
  }
}
