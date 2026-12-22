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
export function mix(c1, c2, t) {
  const a = [1, 3, 5].map(i => parseInt(c1.slice(i, i + 2), 16));
  const b = [1, 3, 5].map(i => parseInt(c2.slice(i, i + 2), 16));
  return '#' + [0, 1, 2].map(i => Math.round(a[i] + (b[i] - a[i]) * t).toString(16).padStart(2, '0')).join('');
}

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
  day:   { sky: ['#2e90ee', '#5cb4f8', '#9bd8ff', '#dcf4ff'], sea: ['#3ca4ea', '#227cd0', '#1658aa', '#0d3478'], glint: '#9ee4ff', crest: '#e4f8ff', trough: '#0b2b68', cloud: ['#ffffff', '#cce8ff', '#9cccf4'], hill: ['#4c8a55', '#6fae6a'] },
  dusk:  { sky: ['#e87458', '#f8a06e', '#ffc892', '#ffebd0'], sea: ['#6c6ec4', '#4652a8', '#2a3884', '#182460'], glint: '#c6b0ee', crest: '#ffe8d8', trough: '#141c4c', cloud: ['#fff2e0', '#ffd0ac', '#e6a694'], hill: ['#6a4a7a', '#8a5f8a'], sun: '#fff2c0' },
  night: { sky: ['#0c102e', '#141b48', '#1e2864', '#2e3a7e'], sea: ['#263a7c', '#192962', '#111d4a', '#0a1234'], glint: '#4e68b4', crest: '#9cb2e8', trough: '#060c24', cloud: ['#3c4a8a', '#2c376c', '#202956'], hill: ['#121838', '#1a2250'], stars: true, moon: '#f4f0d0' },
  storm: { sky: ['#323a52', '#424c66', '#545f7a', '#687490'], sea: ['#4e6880', '#364d66', '#24384e', '#162436'], glint: '#88a2ba', crest: '#c4d8e8', trough: '#0f1a28', cloud: ['#7e889e', '#5e6880', '#48526a'], hill: ['#2c3a40', '#3c4a50'], rain: true },
  ice:   { sky: ['#7ac0f8', '#a0d8ff', '#c8eeff', '#eefcff'], sea: ['#5cb8e2', '#368cc2', '#22669c', '#144270'], glint: '#a8e4fa', crest: '#f0fcff', trough: '#0e3056', cloud: ['#ffffff', '#cceeff', '#a2d4f0'], hill: ['#e8f6ff', '#bfe3f5'], berg: true },
};
// Fast deterministic integer hash (zero diagonal linear striping!)
function h2(x, y) {
  let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function sampleRamp(cols, t) {
  t = Math.max(0, Math.min(1, t));
  const f = t * (cols.length - 1), i = Math.min(cols.length - 2, Math.floor(f));
  return mix(cols[i], cols[i + 1], f - i);
}
function cloudBank(x, y, w, h, cols) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  // Soft layered cumulus silhouette: shaded bottom, mid body, bright sunlit puffy top
  const bumps = Math.max(2, Math.floor(w / 14));
  R(x, y, w, Math.max(2, Math.round(h * 0.45)), cols[2]);
  R(x + 2, y - 1, Math.max(1, w - 4), Math.max(2, Math.round(h * 0.45)), cols[1]);
  for (let i = 0; i < bumps; i++) {
    const bx = x + Math.round((i + 0.5) * w / bumps);
    const br = Math.max(3, Math.round(h * (0.45 + h2(i * 13, w) * 0.35)));
    disc(bx, y - Math.round(br * 0.4), br, cols[1]);
    disc(bx - 1, y - Math.round(br * 0.55), Math.max(2, br - 1), cols[0]);
  }
  R(x, y + Math.max(1, Math.round(h * 0.25)), w, 1, cols[2]);
}
export function cloud(x, y, s, cols) {
  const parts = [[0, 0, 6], [7, -3, 8], [15, 0, 6], [8, 2, 6]];
  for (const [a, b, r] of parts) disc(x + a * s, y + b * s, r * s, cols[1]);
  for (const [a, b, r] of parts) disc(x + a * s, y + b * s - 1, r * s - 1, cols[0]);
}
// Draw a smooth GBA-style sky & organic dappled ocean backdrop between y0 and y1.
export function backdrop(name, y0, y1, hz, t, seed = 0) {
  const b = BACKDROPS[name] || BACKDROPS.day;
  const skyH = Math.max(1, hz - y0);
  // Smooth stepped sky gradient (quantized in 2px bands for crisp pixel-art feel)
  for (let y = y0; y < hz; y += 2) {
    const k = (y - y0) / skyH;
    R(0, y, W, 2, sampleRamp(b.sky, k * k * 0.45 + k * 0.55));
  }
  if (b.stars) {
    const nStars = Math.max(40, Math.round(W / 6));
    for (let i = 0; i < nStars; i++) {
      const sx = Math.floor(h2(i + seed * 17, 1) * W), sy = y0 + Math.floor(h2(i + seed * 17, 2) * Math.max(1, skyH - 6));
      px(sx, sy, (i + Math.floor(t * 3)) % 7 ? '#c8d0ff' : '#ffffff');
    }
  }
  if (b.sun) { disc(W * 0.25, hz - 14, 14, b.sun); disc(W * 0.25, hz - 14, 11, '#fffbe6'); }
  if (b.moon) { disc(W * 0.78, y0 + 22, 9, b.moon); disc(W * 0.78 + 4, y0 + 19, 7, b.sky[0]); }
  if (b.cloud && !b.stars && skyH > 18) {
    // Organic distant wispy cumulus banks tucked along the horizon (zero castle-tooth repeating!)
    const drift = t * 2.4 + seed * 43;
    const span = W + 160;
    const nBanks = Math.max(3, Math.round(W / 110));
    for (let i = 0; i < nBanks; i++) {
      const bw = 46 + Math.round(h2(i + seed, 11) * 52);
      const bh = 8 + Math.round(h2(i + seed, 12) * 8);
      const bx = ((h2(i + seed, 13) * span + drift * (0.55 + (i % 3) * 0.2)) % span) - 80;
      const by = hz - 4 - Math.round(h2(i + seed, 14) * Math.min(20, skyH * 0.28));
      cloudBank(bx, by, bw, bh, b.cloud);
    }
    // Soft high drifting cirrus/cumulus wisps
    const nHigh = Math.max(2, Math.round(W / 160));
    for (let i = 0; i < nHigh; i++) {
      const bw = 38 + Math.round(h2(i + seed, 21) * 44);
      const bx = ((h2(i + seed, 22) * span + drift * (0.85 + (i % 2) * 0.25)) % span) - 60;
      const by = y0 + Math.round(skyH * (0.26 + h2(i + seed, 23) * 0.24));
      R(bx, by, bw, 3, b.cloud[1]);
      R(bx + 6, by - 2, Math.round(bw * 0.65), 2, b.cloud[0]);
      R(bx + 12, by - 4, Math.round(bw * 0.32), 2, b.cloud[0]);
    }
    // Broader mid-sky cumulus adds depth between the fine high wisps and
    // horizon cloud bank. Each bank drifts at its own slow speed.
    const nMid = Math.max(2, Math.round(W / 190));
    for (let i = 0; i < nMid; i++) {
      const bw = 58 + Math.round(h2(i + seed, 31) * 78);
      const bh = 10 + Math.round(h2(i + seed, 32) * 10);
      const bx = ((h2(i + seed, 33) * span + drift * (0.22 + (i % 3) * 0.11)) % span) - 80;
      const by = y0 + Math.round(skyH * (0.34 + h2(i + seed, 34) * 0.24));
      cloudBank(bx, by, bw, bh, b.cloud);
      // Broken sunlit tops and cool shadow pixels keep the clouds painterly.
      R(bx + Math.round(bw * 0.18), by - bh + 2, Math.round(bw * 0.22), 1, b.cloud[0]);
      R(bx + Math.round(bw * 0.58), by - bh + 4, Math.round(bw * 0.16), 1, b.cloud[0]);
      R(bx + Math.round(bw * 0.12), by + Math.round(bh * 0.32), Math.round(bw * 0.28), 1, b.cloud[2]);
    }
    // Gentle misty glow right on the horizon line
    R(0, hz - 3, W, 3, mix(b.sky[3], b.cloud[0], 0.55));
    R(0, hz - 1, W, 1, b.cloud[0]);
  }
  // Icebergs if ice theme
  if (b.berg) {
    const bx1 = Math.round(W * 0.08), bx2 = Math.round(W * 0.74);
    poly([[bx1, hz], [bx1 + 14, hz - 12], [bx1 + 24, hz - 8], [bx1 + 36, hz]], b.hill[0]);
    poly([[bx1 + 14, hz - 12], [bx1 + 24, hz - 8], [bx1 + 20, hz]], b.hill[1]);
    poly([[bx2, hz], [bx2 + 16, hz - 9], [bx2 + 30, hz]], b.hill[0]);
  }
  // Smooth continuous perspective ocean gradient (no harsh band seams!)
  const seaH = Math.max(1, y1 - hz);
  for (let y = hz; y < y1; y++) {
    const d = (y - hz) / seaH;
    // Slightly faster darkening near horizon for deep water feel
    R(0, y, W, 1, sampleRamp(b.sea, Math.pow(d, 0.72)));
  }
  R(0, hz, W, 1, b.glint);
  // Organic hash-driven perspective ocean swells & sunlit glints
  // Row-by-row perspective spacing: thin delicate ripples far away, broader rolling waves closer!
  let wy = hz + 1, row = 0;
  while (wy < y1) {
    const d = (wy - hz) / seaH; // 0 at horizon -> 1 at bottom
    const rowH = d < 0.22 ? 1 : 2;
    const stepY = d < 0.16 ? 2 : d < 0.45 ? 3 : 4;
    const speed = 2.5 + d * 11;
    const shift = t * speed * (row % 2 ? 1 : -0.7) + seed * 31;
    // Subtle blended colours so glints feel painted into the water (not harsh TV static!)
    const baseCol = sampleRamp(b.sea, Math.pow(d, 0.72));
    const litCol = mix(baseCol, b.glint, 0.35 + (1 - d) * 0.25);
    const brightCol = mix(baseCol, b.crest, 0.28 + (1 - d) * 0.18);
    const darkCol = mix(baseCol, b.trough, 0.38 + d * 0.24);
    const cellW = Math.round(14 + d * 24);
    const xStart = -Math.floor(((shift % cellW) + cellW) % cellW) - cellW;
    for (let x = xStart; x < W + cellW; x += cellW) {
      const idx = Math.floor((x - xStart + Math.floor(shift / cellW) * cellW) / cellW);
      const r1 = h2(idx + seed * 19, row * 7 + 3);
      const r2 = h2(idx + seed * 19, row * 7 + 9);
      const wx = x + Math.round(r1 * (cellW * 0.55));
      const wlen = Math.round((5 + d * 15) * (0.65 + r2 * 0.7));
      // Soft dark wave trough right under the swell
      R(wx + 1, wy + (rowH > 1 ? 1 : 0), Math.max(3, wlen - 1), 1, darkCol);
      // Horizontal sunlit ripple body
      R(wx, wy, wlen, rowH > 1 && r1 > 0.45 ? 2 : 1, litCol);
      // Occasional tiny bright sparkle on the wave crest
      if (r2 > 0.62) {
        R(wx + Math.round(wlen * 0.25), wy, Math.max(2, Math.round(wlen * 0.38)), 1, brightCol);
      }
      // Occasional long broken crests give the sea broad, directional movement.
      if (r1 > 0.86 && d < 0.82) {
        const longX = wx - Math.round(wlen * 0.45), longW = Math.round(wlen * (1.7 + r2));
        R(longX, wy - 1, longW, 1, mix(baseCol, b.crest, 0.46 + (1 - d) * 0.18));
        if (r2 > 0.72) R(longX + Math.round(longW * 0.62), wy, Math.max(3, Math.round(longW * 0.2)), 1, b.glint);
      }
    }
    wy += stepY;
    row++;
  }
  if (b.rain) {
    const nRain = Math.max(60, Math.round(W / 4));
    X.fillStyle = 'rgba(220,230,255,0.45)';
    for (let i = 0; i < nRain; i++) {
      const rx = (Math.floor(h2(i, 41) * W) + Math.floor(t * 160)) % W;
      const ry = y0 + ((Math.floor(h2(i, 42) * (y1 - y0)) + Math.floor(t * 280)) % Math.max(1, y1 - y0));
      X.fillRect(rx, ry, 1, 4);
    }
  }
}
