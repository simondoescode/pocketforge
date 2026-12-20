// Broadside: screens, battle flow and input. Everything is drawn on one small
// pixel canvas that is scaled up by a whole number so the pixels stay crisp.
import { W, H, setH, setCtx, X, R, px, disc, ring, line, poly, put, putRot, text, textC, tw, wrap, panel, button, inside, backdrop, PAL } from './gfx.js';
import { TYPES, TYPE, FACTIONS, topSprite, sideSprite, DESIGN } from './ships.js';
import { COMMANDERS, CMD_LIST, portrait } from './portraits.js';
import { Board, View, N, COLS, cellName, shipCells, plus } from './rules.js';
import { pickShot, pickPower, LEVELS } from './ai.js';
import { battleScene, powerScene, flame, sonarRings } from './scenes.js';
import { sfx, buzz, unlock, prefs } from './audio.js';
import { MISSIONS, starsFor } from './campaign.js';
import * as Net from './net.js';

export const BUILD = 'broadside-10'; // keep in step with VERSION in sw.js
const MAXC = 5;                      // power meter size
const SEAS = ['day', 'dusk', 'night', 'storm', 'ice'];

/* ---------------------------------------------------------------- storage */
// ?slot=x keeps a separate save, so two tabs on one computer can act as two phones when testing.
const SLOT = 'broadside-' + (new URLSearchParams(location.search).get('slot') ? new URLSearchParams(location.search).get('slot') + '-' : '');
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(SLOT + k)); return v ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(SLOT + k, JSON.stringify(v)); } catch {} },
};
const settings = Object.assign({ scenes: 'all', speed: 1, sound: true, buzz: true }, store.get('settings', {}));
if (settings.speed === 1.8) settings.speed = 2.5;
const applyPrefs = () => { prefs.sound = settings.sound; prefs.buzz = settings.buzz; store.set('settings', settings); };
applyPrefs();
const progress = Object.assign({ stars: [] }, store.get('progress', {}));
// A two-phone battle in progress: its start and a log of every action, so it can be rebuilt after a drop or reload.
const NETSAVE = 'netbattle';
const loadNet = () => { const s = store.get(NETSAVE, null); return s && !s.over && Date.now() - s.t < 24 * 3600e3 ? s : null; };
const saveNet = s => { s.t = Date.now(); store.set(NETSAVE, s); };
const clearNet = () => store.set(NETSAVE, null);
const rid = () => Math.random().toString(36).slice(2, 10);

/* ---------------------------------------------------------------- canvas + loop */
const cv = document.getElementById('screen');
const out = cv.getContext('2d');
const buf = document.createElement('canvas');
buf.width = W;
setCtx(buf.getContext('2d'));
let scale = 1;
function resize() {
  const dpr = window.devicePixelRatio || 1;
  const dw = Math.floor(window.innerWidth * dpr), dh = Math.floor(window.innerHeight * dpr);
  scale = Math.max(1, Math.min(Math.floor(dw / W), Math.floor(dh / 414)));
  const h = Math.max(414, Math.min(560, Math.floor(dh / scale)));
  setH(h); buf.height = h;
  cv.width = W * scale; cv.height = h * scale;
  cv.style.width = (W * scale / dpr) + 'px'; cv.style.height = (h * scale / dpr) + 'px';
  setCtx(buf.getContext('2d'));
  screen?.layout?.();
}
window.addEventListener('resize', resize);

let screen = null, scene = null, dialog = null, last = performance.now();
function go(s) { screen = s; s.layout?.(); s.enter?.(); }
function playScene(s) { return new Promise(res => { s.resolve = res; scene = s; }); }
const wait = ms => new Promise(r => setTimeout(r, ms / (settings.speed || 1)));

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (screen) { screen.update?.(dt); screen.draw(); }
  if (dialog) { dialog.update(dt); dialog.draw(); }
  if (scene) { scene.update(dt); scene.draw(); if (scene.done) { const s = scene; scene = null; s.resolve(); } }
  out.imageSmoothingEnabled = false;
  out.drawImage(buf, 0, 0, cv.width, cv.height);
  requestAnimationFrame(frame);
}

/* ---------------------------------------------------------------- input */
const toLocal = e => { const r = cv.getBoundingClientRect(); return [Math.floor((e.clientX - r.left) / r.width * W), Math.floor((e.clientY - r.top) / r.height * H)]; };
cv.addEventListener('pointerdown', e => {
  unlock(); cv.setPointerCapture?.(e.pointerId);
  const [x, y] = toLocal(e);
  if (scene) return scene.skip();
  if (dialog) return dialog.tap();
  screen?.down?.(x, y);
});
cv.addEventListener('pointermove', e => { if (!scene && !dialog) { const [x, y] = toLocal(e); screen?.move?.(x, y); } });
cv.addEventListener('pointerup', e => { if (!scene && !dialog) { const [x, y] = toLocal(e); screen?.up?.(x, y); } });
cv.addEventListener('contextmenu', e => e.preventDefault());

/* ---------------------------------------------------------------- shared drawing */
function bg(t) {
  R(0, 0, W, H, PAL.navy);
  X.fillStyle = PAL.ink;
  for (let y = 0; y < H; y += 8) for (let x = ((y / 8) % 2) * 4; x < W; x += 8) X.fillRect(x, y, 1, 1);
}
function stars(n, x, y, s = 2) { for (let i = 0; i < 3; i++) text('*', x + i * (6 * s + 2), y, i < n ? PAL.yel : PAL.ink, s, PAL.ol); }

// Sea tiles for a grid
function seaGrid(ox, oy, cs, t) {
  R(ox - 2, oy - 2, cs * N + 4, cs * N + 4, PAL.ol);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const cx = ox + x * cs, cy = oy + y * cs;
    R(cx, cy, cs, cs, (x + y) % 2 ? '#2a6fc4' : '#2766b8');
    if (cs >= 14) {
      const ph = (x * 7 + y * 13) % 10, k = Math.floor(t * 2 + ph) % 6;
      R(cx + 3 + ((ph + k) % (cs - 10)), cy + 5 + (ph % (cs - 10)), 4, 1, '#4f97e4');
      if (k === 0) px(cx + cs - 6, cy + cs - 6, '#a8d8ff');
    }
  }
  X.fillStyle = '#1b4f99';
  for (let i = 1; i < N; i++) { X.fillRect(ox + i * cs, oy, 1, cs * N); X.fillRect(ox, oy + i * cs, cs * N, 1); }
}
function labels(ox, oy, cs) {
  for (let i = 0; i < N; i++) { text(COLS[i], ox + i * cs + cs / 2 - 2, oy - 10, PAL.soft); const s = String(i + 1); text(s, ox - 4 - tw(s), oy + i * cs + cs / 2 - 3, PAL.soft); }
}
function drawShip(s, fac, ox, oy, cs) {
  const sp = topSprite(s.type, fac, cs);
  if (s.dir === 'h') put(sp, ox + s.x * cs + 2, oy + s.y * cs + 3);
  else putRot(sp, ox + s.x * cs + 3 + (cs - 6), oy + s.y * cs + 2, 1);
}
function missMark(cx, cy, cs, t) {
  const r = Math.max(2, Math.round(cs * 0.2));
  disc(cx, cy, r + 1, PAL.foam); disc(cx, cy, r - 1, PAL.sea2); px(cx, cy, PAL.foam);
}
function hitMark(cx, cy, cs, t) {
  if (cs < 14) { R(cx - 2, cy - 2, 4, 4, PAL.orng); px(cx - 1, cy - 1, PAL.yel); return; }
  flame(cx, cy + 3, t + cx * 0.1);
}
// Enemy waters as you know them.
function drawView(v, fac, ox, oy, cs, t, sel) {
  seaGrid(ox, oy, cs, t);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (v.m[y][x] === 4) { R(ox + x * cs + 1, oy + y * cs + 1, cs - 1, cs - 1, '#1d4f92'); px(ox + x * cs + cs / 2, oy + y * cs + cs / 2, '#5d8fd0'); }
  for (const s of v.sunk) { drawShip(s, fac, ox, oy, cs); for (const [x, y] of shipCells(s)) { X.fillStyle = 'rgba(20,24,51,0.45)'; X.fillRect(ox + x * cs + 1, oy + y * cs + 1, cs - 1, cs - 1); } }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const m = v.m[y][x], cx = ox + x * cs + cs / 2, cy = oy + y * cs + cs / 2;
    if (m === 1) missMark(cx, cy, cs, t);
    else if (m === 2) hitMark(cx, cy, cs, t);
    else if (m === 3) { disc(cx, cy + 1, 2, PAL.smoke); if ((x + y) % 2 === 0) disc(cx + 2, cy - 4 - ((t * 10 + x) % 5), 2, PAL.smokeL); }
  }
  for (const [cx, cy] of v.contacts) {
    const on = Math.floor(t * 4) % 2;
    const x0 = ox + (cx - 1) * cs, y0 = oy + (cy - 1) * cs, s = cs * 3;
    X.fillStyle = on ? PAL.orng : PAL.yel;
    for (let i = 0; i < s; i += 4) { X.fillRect(x0 + i, y0, 2, 1); X.fillRect(x0 + i, y0 + s - 1, 2, 1); X.fillRect(x0, y0 + i, 1, 2); X.fillRect(x0 + s - 1, y0 + i, 1, 2); }
  }
}
// Your own fleet.
function drawFleet(b, fac, ox, oy, cs, t, mini = false) {
  if (mini) {
    R(ox - 1, oy - 1, cs * N + 2, cs * N + 2, PAL.ol); R(ox, oy, cs * N, cs * N, PAL.sea0);
    X.fillStyle = '#123c7a'; for (let i = 1; i < N; i++) { X.fillRect(ox + i * cs, oy, 1, cs * N); X.fillRect(ox, oy + i * cs, cs * N, 1); }
    const f = FACTIONS[fac];
    for (const s of b.ships) {
      const cells = shipCells(s), sunk = b.isSunk(s);
      const x0 = Math.min(...cells.map(c => c[0])), y0 = Math.min(...cells.map(c => c[1]));
      const w = s.dir === 'h' ? cells.length : 1, h = s.dir === 'v' ? cells.length : 1;
      R(ox + x0 * cs + 1, oy + y0 * cs + 1, w * cs - 1, h * cs - 1, PAL.ol);
      R(ox + x0 * cs + 2, oy + y0 * cs + 2, w * cs - 3, h * cs - 3, sunk ? PAL.greyD : f.C);
      if (!sunk) R(ox + x0 * cs + 2, oy + y0 * cs + 2, w * cs - 3, 1, f.A);
    }
  } else {
    seaGrid(ox, oy, cs, t);
    for (const s of b.ships) drawShip(s, fac, ox, oy, cs);
    for (const s of b.ships) if (b.isSunk(s)) for (const [x, y] of shipCells(s)) { X.fillStyle = 'rgba(20,24,51,0.5)'; X.fillRect(ox + x * cs + 1, oy + y * cs + 1, cs - 1, cs - 1); }
  }
  for (const k of b.shots) {
    const [x, y] = k.split(',').map(Number), cx = ox + x * cs + cs / 2, cy = oy + y * cs + cs / 2;
    const s = b.shipAt(x, y);
    if (s && s.hits.includes(k)) hitMark(cx, cy, cs, t);
    else if (!s) { if (mini) { R(cx - 1, cy, 3, 1, PAL.foam); R(cx, cy - 1, 1, 3, PAL.foam); } else missMark(cx, cy, cs, t); }
  }
}
function reticle(ox, oy, cs, x, y, t, col = PAL.yel) {
  const cx = ox + x * cs, cy = oy + y * cs, o = Math.round(Math.sin(t * 8) * 1.5) + 1;
  X.fillStyle = 'rgba(255,210,63,0.18)';
  X.fillRect(ox, cy, cs * N, cs); X.fillRect(cx, oy, cs, cs * N);
  for (const [dx, dy, sx, sy] of [[-o, -o, 1, 1], [cs + o - 1, -o, -1, 1], [-o, cs + o - 1, 1, -1], [cs + o - 1, cs + o - 1, -1, -1]]) {
    R(cx + dx + (sx < 0 ? -4 : 0), cy + dy - (sy < 0 ? 0 : 0), 5, 2, PAL.ol); R(cx + dx + (sx < 0 ? -4 : 0), cy + dy, 5, 1, col);
    R(cx + dx, cy + dy + (sy < 0 ? -4 : 0), 1, 5, col);
  }
  R(cx + cs / 2 - 1, cy + cs / 2 - 4, 2, 8, col); R(cx + cs / 2 - 4, cy + cs / 2 - 1, 8, 2, col);
}

/* ---------------------------------------------------------------- screen base */
class Screen {
  constructor() { this.t = 0; this.btns = []; this.pressed = null; }
  update(dt) { this.t += dt; }
  drawBtns() { for (const b of this.btns) if (!b.hidden) button(b, typeof b.label === 'function' ? b.label() : b.label, { on: typeof b.on === 'function' ? b.on() : b.on !== false, pressed: this.pressed === b, col: b.col, hi: b.hi, lo: b.lo, ink: b.ink, s: b.s }); }
  down(x, y) {
    const b = this.btns.find(b => !b.hidden && inside(b, x, y));
    if (b) { const on = typeof b.on === 'function' ? b.on() : b.on !== false; if (on) { this.pressed = b; sfx('tap'); } else sfx('bad'); return; }
    this.tapAt?.(x, y);
  }
  up(x, y) { const b = this.pressed; this.pressed = null; if (b && inside(b, x, y)) b.fn(); this.release?.(x, y); }
}
const BLUE = { col: '#7fc4f5', hi: '#c6ecff', lo: '#2f78d0' };
const GREY = { col: PAL.panelL, hi: '#6a78c8', lo: PAL.panelD, ink: '#ffffff' };

/* ---------------------------------------------------------------- dialogue */
function talk(lines) {
  return new Promise(res => {
    let i = 0, t = 0;
    dialog = {
      update(dt) { t += dt; },
      tap() { const full = lines[i][2].length; if (t * 40 < full) { t = 99; return; } sfx('blip'); i++; t = 0; if (i >= lines.length) { dialog = null; res(); } },
      draw() {
        const [who, mood, str] = lines[i], c = COMMANDERS[who], f = FACTIONS[c.fac];
        X.fillStyle = 'rgba(10,12,30,0.55)'; X.fillRect(0, 0, W, H);
        const by = H - 112;
        panel(4, by, W - 8, 104, PAL.panel, f.C);
        put(portrait(who, mood), 12, by - 30);
        R(56, by - 12, tw(c.name) + 10, 14, PAL.ol); R(57, by - 11, tw(c.name) + 8, 12, f.C); text(c.name, 61, by - 8, '#ffffff');
        const shown = str.slice(0, Math.floor(t * 40));
        wrap(shown, 36).forEach((l, k) => text(l, 12, by + 20 + k * 11, '#ffffff'));
        if (t * 40 >= str.length && Math.floor(t * 3) % 2) text('>', W - 18, by + 90, PAL.yel);
      },
    };
  });
}

/* ---------------------------------------------------------------- title */
class Title extends Screen {
  layout() {
    const bw = 172, bx = (W - bw) / 2; let y = Math.round(H * 0.38);
    const b = (label, fn, o = {}) => { const r = { x: bx, y, w: bw, h: 30, label, fn, ...o }; y += 36; return r; };
    this.btns = [
      b('CAMPAIGN', () => go(new Campaign())),
      b('QUICK BATTLE', () => go(new Quick())),
      b('PASS AND PLAY', () => go(new PnpSetup()), BLUE),
      b('TWO PHONES', () => openNet(), BLUE),
      b('SETTINGS', () => go(new Settings(() => go(new Title()))), { ...GREY, s: 1, h: 22 }),
    ];
    this.btns[4].h = 22;
    const saved = loadNet();
    if (saved) this.btns.unshift({ x: bx, y: Math.round(H * 0.38) - 40, w: bw, h: 30, label: 'REJOIN BATTLE', fn: () => openNet(), col: '#7dff8a', hi: '#d0ffd6', lo: '#2f9a3c' });
    this.home = { x: 4, y: H - 18, w: 70, h: 16 };
  }
  draw() {
    const t = this.t;
    backdrop('day', 0, H, Math.round(H * 0.3), t);
    const sp = sideSprite('battleship', 'teal'), d = DESIGN.battleship;
    const sx = ((t * 12) % (W + d.w + 40)) - d.w - 20, wy = H - 30;
    put(sp, sx, wy - d.water + Math.round(Math.sin(t * 2))); for (let x = sx; x < sx + d.w; x += 3) px(x, wy + 1, PAL.foam);
    put(sideSprite('cruiser', 'crimson'), W - ((t * 7) % (W + 160)) + 40, H - 82 - DESIGN.cruiser.water);
    textC('BROADSIDE', W / 2, 26, PAL.yel, 4, PAL.ol, PAL.ol);
    R(26, 60, W - 52, 12, PAL.ol); R(27, 61, W - 54, 10, '#e8344c'); textC('MECH FLEET BATTLES', W / 2, 62, '#ffffff');
    for (const b of this.btns) { R(b.x - 2, b.y - 2, b.w + 4, b.h + 4, 'rgba(20,24,51,0.35)'); }
    this.drawBtns();
    text('< ALL APPS', 6, H - 14, '#ffffff', 1, PAL.ol);
    text('V1', W - 16, H - 14, '#ffffff', 1, PAL.ol);
  }
  tapAt(x, y) { if (inside(this.home, x, y)) location.href = '../../'; }
}

/* ---------------------------------------------------------------- settings */
class Settings extends Screen {
  constructor(back) { super(); this.back = back; }
  layout() {
    const opts = [
      ['BATTLE SCENES', () => ({ all: 'ALL SHOTS', hits: 'HITS ONLY', off: 'OFF' })[settings.scenes], () => { settings.scenes = { all: 'hits', hits: 'off', off: 'all' }[settings.scenes]; }],
      ['SCENE SPEED', () => settings.speed >= 2.5 ? 'FAST' : settings.speed > 1 ? 'NORMAL' : 'CINEMATIC', () => { settings.speed = settings.speed >= 2.5 ? 1 : settings.speed > 1 ? 2.5 : 1.5; }],
      ['SOUND', () => settings.sound ? 'ON' : 'OFF', () => { settings.sound = !settings.sound; }],
      ['VIBRATION', () => settings.buzz ? 'ON' : 'OFF', () => { settings.buzz = !settings.buzz; }],
    ];
    this.btns = opts.map(([name, val, fn], i) => ({ x: 128, y: 70 + i * 40, w: 104, h: 26, label: val, fn: () => { fn(); applyPrefs(); }, ...BLUE, s: 1, name }));
    this.btns.push({ x: 40, y: H - 50, w: 160, h: 30, label: 'BACK', fn: this.back });
  }
  draw() {
    bg(this.t);
    textC('SETTINGS', W / 2, 24, PAL.yel, 3, PAL.ol);
    for (const b of this.btns) if (b.name) text(b.name, 10, b.y + 9, '#ffffff');
    this.drawBtns();
  }
}

/* ---------------------------------------------------------------- campaign map */
class Campaign extends Screen {
  layout() {
    const rowH = Math.min(52, Math.floor((H - 100) / MISSIONS.length));
    this.rowH = rowH;
    this.btns = [{ x: 40, y: H - 40, w: 160, h: 28, label: 'BACK', fn: () => go(new Title()), ...GREY }];
  }
  unlocked(i) { return i === 0 || (progress.stars[i - 1] || 0) > 0; }
  draw() {
    bg(this.t);
    textC('CAMPAIGN', W / 2, 12, PAL.yel, 3, PAL.ol);
    MISSIONS.forEach((m, i) => {
      const y = 44 + i * this.rowH, open = this.unlocked(i), c = COMMANDERS[m.foe];
      panel(6, y, W - 12, this.rowH - 4, open ? PAL.panel : PAL.panelD, open ? FACTIONS[c.fac].C : PAL.ink);
      if (open) put(portrait(m.foe, 'n'), 10, y + Math.max(2, (this.rowH - 46) / 2));
      else { R(10, y + 4, 40, 40, PAL.ink); textC('?', 30, y + 18, PAL.soft, 2); }
      text((i + 1) + '. ' + (open ? m.title : '???'), 56, y + 8, open ? '#ffffff' : PAL.soft);
      if (open) { text('VS ' + c.short, 56, y + 19, FACTIONS[c.fac].C); text(LEVELS[m.level], 56, y + 30, PAL.soft); stars(progress.stars[i] || 0, W - 60, y + 22, 2); }
    });
    this.drawBtns();
  }
  tapAt(x, y) {
    const i = Math.floor((y - 44) / this.rowH);
    if (i >= 0 && i < MISSIONS.length && y >= 44 && this.unlocked(i)) { sfx('blip'); startMission(i); }
  }
}
async function startMission(i) {
  const m = MISSIONS[i];
  go(new Briefing(m));
  await talk(m.intro);
  go(new Placement({ cmd: 'marlow', title: 'DEPLOY YOUR FLEET', done: board => {
    go(new Battle({ mode: 'campaign', mission: i, seas: ['day', m.sea],
      sides: [{ cmd: 'marlow', board, name: 'YOU' }, { cmd: m.foe, board: Board.random(), ai: m.level, name: COMMANDERS[m.foe].short }] }));
  } }));
}
class Briefing extends Screen {
  constructor(m) { super(); this.m = m; }
  draw() { backdrop(this.m.sea, 0, H, Math.round(H * 0.45), this.t); textC(this.m.title, W / 2, 40, '#ffffff', 2, PAL.ol, PAL.ol); }
}

/* ---------------------------------------------------------------- quick battle + pass and play setup */
function cycler(list, i, d) { return (i + d + list.length) % list.length; }
class Quick extends Screen {
  constructor() { super(); const q = store.get('quick', {}); this.me = q.me ?? 0; this.foe = q.foe ?? 1; this.lvl = q.lvl ?? 1; this.sea = q.sea ?? 1; }
  layout() {
    const lv = Object.keys(LEVELS);
    const row = (y, get, set, n) => [{ x: 6, y, w: 24, h: 24, label: '<', fn: () => set(cycler(Array(n), get(), -1)), ...GREY }, { x: W - 30, y, w: 24, h: 24, label: '>', fn: () => set(cycler(Array(n), get(), 1)), ...GREY }];
    this.rows = { me: 46, foe: 118, lvl: 192, sea: 222 };
    this.btns = [
      ...row(this.rows.me + 10, () => this.me, v => this.me = v, 4),
      ...row(this.rows.foe + 10, () => this.foe, v => this.foe = v, 4),
      ...row(this.rows.lvl - 6, () => this.lvl, v => this.lvl = v, lv.length),
      ...row(this.rows.sea - 6, () => this.sea, v => this.sea = v, SEAS.length),
      { x: 20, y: H - 82, w: 200, h: 34, label: 'START', fn: () => this.start() },
      { x: 60, y: H - 40, w: 120, h: 26, label: 'BACK', fn: () => go(new Title()), ...GREY },
    ];
  }
  start() {
    store.set('quick', { me: this.me, foe: this.foe, lvl: this.lvl, sea: this.sea });
    const me = CMD_LIST[this.me], foe = CMD_LIST[this.foe], lvl = Object.keys(LEVELS)[this.lvl], sea = SEAS[this.sea];
    go(new Placement({ cmd: me, title: 'DEPLOY YOUR FLEET', done: board => go(new Battle({ mode: 'quick', seas: [sea, sea],
      sides: [{ cmd: me, board, name: 'YOU' }, { cmd: foe, board: Board.random(), ai: lvl, name: COMMANDERS[foe].short }] })) }));
  }
  cmdRow(y, label, id) {
    const c = COMMANDERS[id], f = FACTIONS[c.fac];
    text(label, 36, y - 10, PAL.soft);
    panel(34, y, W - 68, 58, PAL.panel, f.C);
    put(portrait(id, 'n'), 40, y + 9);
    text(c.name, 86, y + 8, f.C); text('POWER: ' + c.power, 86, y + 19, PAL.yel);
    wrap(c.about, 23).forEach((l, i) => text(l, 86, y + 30 + i * 9, '#ffffff'));
  }
  draw() {
    bg(this.t);
    textC('QUICK BATTLE', W / 2, 12, PAL.yel, 2, PAL.ol);
    this.cmdRow(this.rows.me, 'YOU', CMD_LIST[this.me]);
    this.cmdRow(this.rows.foe, 'ENEMY', CMD_LIST[this.foe]);
    textC('LEVEL: ' + Object.values(LEVELS)[this.lvl], W / 2, this.rows.lvl + 2, '#ffffff');
    textC('SEA: ' + SEAS[this.sea].toUpperCase(), W / 2, this.rows.sea + 2, '#ffffff');
    this.drawBtns();
  }
}
class PnpSetup extends Quick {
  constructor() { super(); const q = store.get('pnp', {}); this.me = q.me ?? 0; this.foe = q.foe ?? 1; this.sea = q.sea ?? 0; }
  layout() { super.layout(); this.btns.splice(4, 2); }
  start() {
    store.set('pnp', { me: this.me, foe: this.foe, sea: this.sea });
    const a = CMD_LIST[this.me], b = CMD_LIST[this.foe], sea = SEAS[this.sea];
    const sides = [{ cmd: a, name: 'PLAYER 1' }, { cmd: b, name: 'PLAYER 2' }];
    go(new Cover('PLAYER 1', a, 'DEPLOY YOUR FLEET. NO PEEKING, PLAYER 2!', () =>
      go(new Placement({ cmd: a, title: 'PLAYER 1: DEPLOY', done: b1 => { sides[0].board = b1;
        go(new Cover('PLAYER 2', b, 'PASS THE PHONE. DEPLOY YOUR FLEET.', () =>
          go(new Placement({ cmd: b, title: 'PLAYER 2: DEPLOY', done: b2 => { sides[1].board = b2;
            go(new Battle({ mode: 'pnp', seas: [sea, sea], sides })); } }))));
      } }))));
  }
  draw() {
    bg(this.t);
    textC('PASS AND PLAY', W / 2, 12, PAL.yel, 2, PAL.ol);
    this.cmdRow(this.rows.me, 'PLAYER 1', CMD_LIST[this.me]);
    this.cmdRow(this.rows.foe, 'PLAYER 2', CMD_LIST[this.foe]);
    textC('SEA: ' + SEAS[this.sea].toUpperCase(), W / 2, this.rows.sea + 2, '#ffffff');
    this.drawBtns();
  }
}
// Full-screen cover for handing the phone over.
class Cover extends Screen {
  constructor(who, cmd, msg, fn) { super(); this.who = who; this.cmd = cmd; this.msg = msg; this.fn = fn; }
  layout() { this.btns = [{ x: 30, y: H - 80, w: 180, h: 34, label: 'I\'M READY', fn: () => this.fn() }]; }
  draw() {
    const f = FACTIONS[COMMANDERS[this.cmd].fac];
    R(0, 0, W, H, f.c);
    for (let i = -H; i < W; i += 14) line(i, H, i + H, 0, f.C, 3);
    textC(this.who, W / 2, H * 0.2, '#ffffff', 3, PAL.ol, PAL.ol);
    put(portrait(this.cmd, 'n'), W / 2 - 20, H * 0.2 + 34);
    wrap(this.msg, 34).forEach((l, i) => textC(l, W / 2, H * 0.2 + 88 + i * 11, '#ffffff', 1, PAL.ol));
    this.drawBtns();
  }
}

/* ---------------------------------------------------------------- fleet placement */
const GX = 34, GY = 40, CS = 20;
class Placement extends Screen {
  constructor(o) { super(); this.o = o; this.board = Board.random(); this.drag = null; }
  layout() {
    this.btns = [
      { x: 10, y: H - 44, w: 100, h: 34, label: 'SHUFFLE', fn: () => { this.board = Board.random(); sfx('blip'); }, ...BLUE },
      { x: 130, y: H - 44, w: 100, h: 34, label: 'READY!', fn: () => { sfx('sting'); this.o.done(this.board); } },
    ];
  }
  cellAt(x, y) { const cx = Math.floor((x - GX) / CS), cy = Math.floor((y - GY) / CS); return cx >= 0 && cy >= 0 && cx < N && cy < N ? [cx, cy] : null; }
  tapAt(x, y) {
    const c = this.cellAt(x, y); if (!c) return;
    const s = this.board.shipAt(...c); if (!s) return;
    this.drag = { s, gx: c[0] - s.x, gy: c[1] - s.y, moved: false, ox: s.x, oy: s.y };
  }
  move(x, y) {
    const d = this.drag; if (!d) return;
    const c = this.cellAt(x, y); if (!c) return;
    const nx = c[0] - d.gx, ny = c[1] - d.gy;
    if (nx === d.s.x && ny === d.s.y) return;
    const test = { ...d.s, x: nx, y: ny };
    if (this.board.fits(test, d.s)) { d.s.x = nx; d.s.y = ny; d.moved = true; sfx('tap'); }
  }
  release() {
    const d = this.drag; this.drag = null; if (!d || d.moved) return;
    const s = d.s, dir = s.dir === 'h' ? 'v' : 'h', g = d.gx + d.gy, ax = s.x + d.gx, ay = s.y + d.gy;
    for (const off of [0, -1, 1, -2, 2, -3, 3, -4, 4]) {
      const t = dir === 'v' ? { ...s, dir, x: ax, y: ay - g + off } : { ...s, dir, x: ax - g + off, y: ay };
      if (this.board.fits(t, s)) { Object.assign(s, t); sfx('blip'); return; }
    }
    sfx('bad');
  }
  draw() {
    const c = COMMANDERS[this.o.cmd], fac = c.fac;
    bg(this.t);
    R(0, 0, W, 20, PAL.ol); textC(this.o.title, W / 2, 7, PAL.yel);
    labels(GX, GY, CS);
    drawFleet(this.board, fac, GX, GY, CS, this.t);
    if (this.drag) { const s = this.drag.s; for (const [x, y] of shipCells(s)) { X.fillStyle = 'rgba(255,210,63,0.3)'; X.fillRect(GX + x * CS, GY + y * CS, CS, CS); } }
    const y = GY + CS * N + 8;
    textC('DRAG A SHIP TO MOVE IT. TAP TO TURN IT.', W / 2, y, '#ffffff');
    const py = y + 14, ph = H - 50 - py;
    if (ph > 50) {
      panel(6, py, W - 12, ph - 4, PAL.panel, FACTIONS[fac].C);
      put(portrait(this.o.cmd, 'h'), 12, py + 6);
      text(c.name, 58, py + 8, FACTIONS[fac].C); text('POWER: ' + c.power, 58, py + 19, PAL.yel);
      wrap(c.about, 28).forEach((l, i) => text(l, 58, py + 30 + i * 9, '#ffffff'));
    }
    if (this.o.net) drawOppStrip(H - 62);
    this.drawBtns();
  }
}

/* ---------------------------------------------------------------- battle */
class Battle extends Screen {
  constructor(m) {
    super();
    this.m = m;
    this.sides = m.sides.map(s => ({ ...s, view: new View(), charge: 0, shots: 0, hits: 0, fire: 0 }));
    this.turn = m.firstTurn ?? 0;
    this.me = m.mode === 'net' ? 0 : 0;
    this.mode = null; this.sel = null; this.salvo = []; this.showOwn = false;
    this.ticker = ''; this.tickT = 0; this.phase = 'busy'; this.over = false;
    this.inbox = []; this.flash = null; this.menu = false;
    if (m.mode === 'net') {
      if (m.restore) { this.save = m.restore; for (const e of this.save.log) this.replay(e); this.say('BATTLE RESUMED!'); }
      else { this.save = { ...m.net, log: [], seas: m.seas, firstTurn: m.firstTurn, me: { cmd: m.sides[0].cmd, board: JSON.parse(JSON.stringify(m.sides[0].board.toJSON())) }, them: { cmd: m.sides[1].cmd, pid: m.net.themPid } }; saveNet(this.save); }
      Net.setHandler(msg => this.onNet(msg));
    }
    if (this.over) { setTimeout(() => this.finish(this.winner), 300); return; }
    this.run();
  }
  get A() { return this.sides[this.me]; }
  get D() { return this.sides[1 - this.me]; }
  say(s) { this.ticker = s; this.tickT = 0; }
  layout() {
    this.py = H - 160;
    const py = this.py;
    this.btns = [
      { x: 10, y: py + 82, w: 100, h: 24, label: () => this.mode ? 'CANCEL' : this.A.charge >= MAXC ? 'POWER!' : 'CHARGING', s: 1,
        on: () => this.phase === 'aim' && (this.A.charge >= MAXC || !!this.mode), fn: () => this.powerTap(), col: PAL.pink, hi: '#ffc0d0', lo: '#b03060' },
      { x: 10, y: py + 54, w: 16, h: 16, label: '<', s: 1, on: () => this.phase === 'aim', fn: () => this.cycleShip(-1), ...GREY },
      { x: 118, y: py + 54, w: 16, h: 16, label: '>', s: 1, on: () => this.phase === 'aim', fn: () => this.cycleShip(1), ...GREY },
      { x: 14, y: H - 42, w: W - 28, h: 34, label: () => this.fireLabel(), on: () => this.canFire(), fn: () => this.fire() },
      { x: W - 44, y: 4, w: 40, h: 16, label: 'MENU', s: 1, fn: () => { this.menu = true; }, ...GREY },
    ];
    this.lostBtns = [
      { x: 30, y: H / 2 + 6, w: 180, h: 32, label: 'RECONNECT', fn: () => { this.over = true; this.lost = false; openNet(); } },
      { x: 60, y: H / 2 + 46, w: 120, h: 26, label: 'QUIT', fn: () => { this.lost = false; this.quit(); }, ...GREY },
    ];
    this.menuBtns = [
      { x: 40, y: H / 2 - 50, w: 160, h: 28, label: 'RESUME', fn: () => { this.menu = false; } },
      { x: 40, y: H / 2 - 14, w: 160, h: 28, label: 'SETTINGS', fn: () => { const me = this; go(new Settings(() => { screen = me; me.layout(); })); this.menu = false; }, ...BLUE },
      { x: 40, y: H / 2 + 22, w: 160, h: 28, label: 'QUIT', fn: () => { this.quit(); }, ...GREY },
    ];
  }
  quit() { this.over = true; if (this.m.mode === 'net') { clearNet(); Net.send({ t: 'bye' }); Net.leave(); } go(new Title()); }
  afloat(side) { return side.board.afloat(); }
  firingShip() { const a = this.afloat(this.A); if (!a.length) return 'battleship'; this.A.fire = Math.min(this.A.fire, a.length - 1); return a[this.A.fire].type; }
  cycleShip(d) { const a = this.afloat(this.A); this.A.fire = (this.A.fire + d + a.length) % a.length; }
  canFire() {
    if (this.phase !== 'aim') return false;
    if (this.mode === 'salvo') return this.salvo.length >= this.salvoNeed();
    return !!this.sel;
  }
  fireLabel() {
    if (this.phase !== 'aim') return this.over ? 'BATTLE OVER' : 'ENEMY TURN';
    const at = this.sel ? cellName(...this.sel) : '';
    if (this.mode === 'salvo') { const left = this.salvoNeed() - this.salvo.length; return left > 0 ? 'PICK ' + left + ' MORE' : 'FIRE SALVO!'; }
    if (this.mode === 'barrage') return this.sel ? 'BARRAGE ' + at + '!' : 'PICK CENTRE';
    if (this.mode === 'ping') return this.sel ? 'PING ' + at : 'PICK AREA';
    return this.sel ? 'FIRE AT ' + at + '!' : 'PICK A SQUARE';
  }
  // Full Salvo fires three shots: all three must be picked (fewer only if fewer squares are left).
  salvoNeed() { return Math.min(3, this.A.view.unknownLeft()); }
  powerTap() {
    if (this.mode) { this.mode = null; this.salvo = []; return; }
    const id = COMMANDERS[this.A.cmd].powerId;
    if (id === 'patch') return this.doPatch(this.me);
    const keep = this.sel && this.A.view.canShoot(...this.sel) ? this.sel : null;
    this.mode = id; this.salvo = id === 'salvo' && keep ? [keep] : []; this.sel = id === 'salvo' ? null : keep; this.showOwn = false;
    this.say({ salvo: 'PICK 3 SQUARES TO FIRE AT', barrage: 'PICK THE CENTRE OF THE CROSS', ping: 'PICK A 3X3 AREA TO PING' }[id]);
  }
  tapAt(x, y) {
    if (this.menu) return;
    // mini fleet toggles the big grid
    const mx = 140, my = this.py + 16;
    if (x >= mx && y >= my && x < mx + 90 && y < my + 90) { this.showOwn = !this.showOwn; sfx('blip'); return; }
    if (this.phase !== 'aim' || this.showOwn) { if (this.showOwn && this.phase === 'aim') { this.showOwn = false; } return; }
    const cx = Math.floor((x - GX) / CS), cy = Math.floor((y - GY) / CS);
    if (cx < 0 || cy < 0 || cx >= N || cy >= N) return;
    const v = this.A.view;
    if (this.mode === 'salvo') {
      if (!v.canShoot(cx, cy)) return sfx('bad');
      const i = this.salvo.findIndex(c => c[0] === cx && c[1] === cy);
      if (i >= 0) this.salvo.splice(i, 1); else if (this.salvo.length < 3) this.salvo.push([cx, cy]);
      sfx('tap'); return;
    }
    if (this.mode === 'ping') { this.sel = [Math.max(1, Math.min(N - 2, cx)), Math.max(1, Math.min(N - 2, cy))]; sfx('tap'); return; }
    if (!v.canShoot(cx, cy) && this.mode !== 'barrage') return sfx('bad');
    if (this.sel && this.sel[0] === cx && this.sel[1] === cy && !this.mode) { this.fire(); return; }
    this.sel = [cx, cy]; sfx('tap');
  }
  down(x, y) {
    if (this.lost) { const b = this.lostBtns.find(b => inside(b, x, y)); if (b) { sfx('tap'); b.fn(); } return; }
    if (this.menu) { const b = this.menuBtns.find(b => inside(b, x, y)); if (b) { sfx('tap'); b.fn(); } return; }
    super.down(x, y);
  }
  async fire() {
    if (!this.canFire()) return;
    const ship = this.firingShip();
    let a;
    if (this.mode === 'salvo') a = { cells: this.salvo.slice(), ship, power: 'salvo' };
    else if (this.mode === 'barrage') a = { cells: plus(...this.sel).filter(([x, y]) => this.A.view.canShoot(x, y)), ship, power: 'barrage' };
    else if (this.mode === 'ping') { const at = this.sel; this.mode = null; this.sel = null; return this.doPing(this.me, at); }
    else a = { cells: [this.sel], ship };
    if (!a.cells.length) return sfx('bad');
    this.mode = null; this.salvo = []; this.sel = null; this.phase = 'busy';
    this.resolveAct?.(a);
  }

  /* ----- turn loop ----- */
  async run() {
    await wait(300);
    if (this.m.mode === 'pnp') await this.handover(this.turn, true);
    while (!this.over) {
      const s = this.sides[this.turn];
      if (s.ai) await this.aiTurn(this.turn);
      else if (s.remote) await this.remoteTurn();
      else {
        this.me = this.turn; this.showOwn = false; this.phase = 'aim';
        this.say(this.m.mode === 'pnp' ? s.name + ': YOUR TURN' : 'YOUR TURN, ' + COMMANDERS[s.cmd].short + '!');
        const a = await new Promise(r => this.resolveAct = r);
        this.resolveAct = null;
        await this.doFire(this.turn, a);
      }
      if (this.over) break;
      this.turn = 1 - this.turn;
      if (this.m.mode === 'pnp') await this.handover(this.turn);
    }
  }
  async handover(i, first = false) {
    const s = this.sides[i];
    let msg = 'TAP WHEN READY.';
    if (!first && this.lastShot) { const { res } = this.lastShot; const h = res.results.filter(r => r.hit); const sk = res.results.find(r => r.sunk);
      msg = sk ? 'THEY SANK YOUR ' + TYPE[sk.sunk.type].name + '!' : h.length ? 'THEY HIT YOU AT ' + h.map(r => cellName(r.x, r.y)).join(' ') + '.' : 'THEY MISSED AT ' + res.results.map(r => cellName(r.x, r.y)).join(' ') + '.'; }
    const prev = screen;
    await new Promise(res => go(new Cover(s.name, s.cmd, msg, res)));
    screen = prev; this.me = i;
  }
  async aiTurn(i) {
    const A = this.sides[i], D = this.sides[1 - i];
    this.phase = 'enemy'; this.showOwn = true;
    this.say(COMMANDERS[A.cmd].short + ' IS AIMING...');
    await wait(800);
    let a = null;
    if (A.charge >= MAXC) {
      const p = pickPower(COMMANDERS[A.cmd].powerId, A.view, A.ai, A.board);
      if (p?.power === 'patch') await this.doPatch(i);
      else if (p?.power === 'ping') { await this.doPing(i, p.at); await wait(500); }
      else if (p?.power === 'salvo' && p.cells.length) a = { cells: p.cells, power: 'salvo' };
      else if (p?.power === 'barrage') a = { cells: plus(...p.at).filter(([x, y]) => A.view.canShoot(x, y)), power: 'barrage' };
    }
    if (!a) { const c = pickShot(A.view, A.ai); a = { cells: [c] }; }
    const ships = A.board.afloat(); a.ship = ships[Math.floor(Math.random() * ships.length)].type;
    await this.doFire(i, a);
  }
  async remoteTurn() {
    const R1 = this.sides[1], L = this.sides[0];
    this.phase = 'enemy'; this.showOwn = true;
    this.say(COMMANDERS[R1.cmd].short + ' IS AIMING...');
    for (;;) {
      const m = await this.next();
      if (m.t === 'patch') { this.log({ by: this.pidOf(1), k: 'patch', x: m.x, y: m.y }); R1.charge = 0; await this.playPower(R1.cmd); L.view.unhit(m.x, m.y); this.say(COMMANDERS[R1.cmd].short + ' PATCHED A HIT!'); }
      else if (m.t === 'ping') { R1.charge = 0; await this.playPower(R1.cmd); const any = L.board.anyShipIn(...m.at); this.log({ by: this.pidOf(1), k: 'ping', at: m.at, any }); R1.view.ping(...m.at, any); Net.send({ t: 'pingres', any }); }
      else if (m.t === 'act') { const res = L.board.resolve(m.a.cells); Net.send({ t: 'res', res }); await this.doFire(1, m.a, res); return; }
    }
  }
  next() { return new Promise(r => { if (this.inbox.length) r(this.inbox.shift()); else this.wake = () => { this.wake = null; r(this.inbox.shift()); }; }); }
  onNet(m) {
    if (m.t === 'res' || m.t === 'pingres') { const r = this.reply; this.reply = null; r?.(m); return; }
    if (m.t === 'lost') { if (!this.over) { this.lost = true; this.menu = false; } return; }
    if (m.t === 'bye') { clearNet(); this.over = true; scene = null; dialog = null; go(new Result({ title: 'THEY LEFT', win: true, net: true, stats: this.statText(0), cmd: this.sides[0].cmd, back: () => { Net.leave(); go(new Title()); } })); return; }
    if (m.t === 'rematch') { pendingRematch = true; return; }
    if (m.t === 'ready') { readyStash = m; return; }
    this.inbox.push(m); this.wake?.();
  }
  ask(msg) { return new Promise(r => { this.reply = r; Net.send(msg); }); }

  /* ----- two-phone save log ----- */
  log(e) { if (this.m.mode !== 'net' || !this.save) return; this.save.log.push(e); saveNet(this.save); }
  pidOf(i) { return i === 0 ? this.save.pid : this.save.them.pid; }
  logFire(i, a, res) { this.log({ by: this.pidOf(i), k: 'fire', cells: a.cells, ship: a.ship, power: a.power || null, res }); }
  // Re-apply one logged action without any scenes. Our own board re-resolves the other phone's shots.
  replay(e) {
    const i = e.by === this.save.pid ? 0 : 1, A = this.sides[i], D = this.sides[1 - i];
    if (e.k === 'fire') {
      const res = i === 1 ? D.board.resolve(e.cells) : e.res;
      if (e.power) A.charge = 0;
      A.view.apply(res.results);
      const hits = res.results.filter(r => r.hit).length, sunk = res.results.filter(r => r.sunk).length;
      A.shots += e.cells.length; A.hits += hits; D.charge = Math.min(MAXC, D.charge + hits + sunk);
      this.lastShot = { i, a: e, res };
      this.turn = 1 - i;
      if (res.lost) { this.over = true; this.winner = i; }
    } else if (e.k === 'patch') {
      A.charge = 0;
      if (i === 0) { const r = A.board.repair(); if (r) D.view.unhit(r.x, r.y); } else if (e.x !== undefined) D.view.unhit(e.x, e.y);
    } else if (e.k === 'ping') { A.charge = 0; A.view.ping(e.at[0], e.at[1], e.any); }
  }

  playPower(cmd) { return playScene(powerScene(cmd, settings.speed)); }
  async doPatch(i) {
    const A = this.sides[i], D = this.sides[1 - i];
    A.charge = 0; this.mode = null;
    await this.playPower(A.cmd);
    const r = A.board.repair();
    sfx('repair');
    if (r) { D.view.unhit(r.x, r.y); this.say(i === this.me || this.m.mode === 'pnp' ? 'REPAIRED YOUR ' + TYPE[r.type].name + '!' : COMMANDERS[A.cmd].short + ' PATCHED A HIT!'); if (A.remote === undefined && this.m.mode === 'net') { this.log({ by: this.pidOf(i), k: 'patch', x: r.x, y: r.y }); Net.send({ t: 'patch', x: r.x, y: r.y }); } }
    else this.say('NOTHING TO REPAIR.');
  }
  async doPing(i, at) {
    const A = this.sides[i], D = this.sides[1 - i];
    A.charge = 0; this.phase = 'busy';
    await this.playPower(A.cmd);
    let any;
    if (D.remote) any = (await this.ask({ t: 'ping', at })).any; else any = D.board.anyShipIn(...at);
    A.view.ping(at[0], at[1], any);
    if (i === 0 && this.m.mode === 'net') this.log({ by: this.pidOf(0), k: 'ping', at, any });
    this.pingFx = { at, t: 0, i }; sfx('ping');
    this.say(i === this.me ? (any ? 'CONTACT NEAR ' + cellName(...at) + '!' : 'ALL CLEAR AROUND ' + cellName(...at) + '.') : COMMANDERS[A.cmd].short + ' PINGED NEAR ' + cellName(...at) + '.');
    if (!A.ai) this.phase = 'aim';
  }
  async doFire(i, a, res) {
    const A = this.sides[i], D = this.sides[1 - i];
    this.phase = 'busy';
    if (res) this.logFire(i, a, res); // the other phone's shot, already resolved on our board
    if (a.power) { A.charge = 0; await this.playPower(A.cmd); }
    if (!res) { res = D.remote ? (await this.ask({ t: 'act', a })).res : D.board.resolve(a.cells); this.logFire(i, a, res); }
    A.view.apply(res.results);
    const hits = res.results.filter(r => r.hit).length, sunk = res.results.filter(r => r.sunk);
    A.shots += a.cells.length; A.hits += hits;
    D.charge = Math.min(MAXC, D.charge + hits + sunk.length);
    this.lastShot = { i, a, res };
    // cutscene, seen by whoever is holding the phone
    const viewer = this.m.mode === 'pnp' ? i : 0;
    const showScene = settings.scenes === 'all' || (settings.scenes === 'hits' && hits);
    if (showScene) {
      await playScene(battleScene({ atk: { cmd: A.cmd, type: a.ship }, def: { cmd: D.cmd, known: (1 - i) === viewer }, results: res.results.filter(r => !r.again),
        damage: A.view.damageByType(),
        backdrops: [this.m.seas[i] || 'day', this.m.seas[1 - i] || 'day'], speed: settings.speed, cellName: a.cells.length === 1 ? cellName(...a.cells[0]) : '' }));
    } else {
      sfx(sunk.length ? 'sink' : hits ? 'boom' : 'splash'); if (hits) buzz(40);
      this.flash = { cells: a.cells, t: 0, own: i !== viewer };
      await wait(600);
    }
    const who = i === viewer ? 'YOU' : COMMANDERS[A.cmd].short;
    const at = res.results.map(r => cellName(r.x, r.y)).join(' ');
    this.say(sunk.length ? who + (i === viewer ? ' SANK THEIR ' : ' SANK YOUR ') + TYPE[sunk[0].sunk.type].name + '!' : hits ? who + ' HIT AT ' + at + '!' : who + ' MISSED AT ' + at + '.');
    if (res.lost) { this.over = true; await wait(700); this.finish(i); }
  }
  statText(i) { const s = this.sides[i]; return [['SHOTS', s.shots], ['HITS', s.hits], ['ACCURACY', s.shots ? Math.round(s.hits / s.shots * 100) + '%' : '-']]; }
  async finish(winner) {
    const m = this.m;
    const local = m.mode === 'pnp' ? winner : 0;
    const won = m.mode === 'pnp' ? true : winner === 0;
    sfx(won ? 'win' : 'lose');
    if (m.mode === 'campaign') {
      const ms = MISSIONS[m.mission];
      let st = 0;
      if (won) { st = starsFor(this.sides[0].shots); progress.stars[m.mission] = Math.max(progress.stars[m.mission] || 0, st); store.set('progress', progress); await talk(ms.outro); }
      const next = m.mission + 1 < MISSIONS.length;
      go(new Result({ title: won ? 'VICTORY!' : 'DEFEAT', win: won, cmd: 'marlow', stars: won ? st : 0, stats: this.statText(0),
        primary: won && next ? ['NEXT MISSION', () => startMission(m.mission + 1)] : ['TRY AGAIN', () => startMission(m.mission)],
        back: () => go(new Campaign()), backLabel: 'MAP', reveal: this.sides[1], view: this.sides[0].view }));
      return;
    }
    if (m.mode === 'pnp') {
      go(new Result({ title: this.sides[winner].name + ' WINS!', win: true, cmd: this.sides[winner].cmd, stats: this.statText(winner),
        primary: ['REMATCH', () => go(new PnpSetup())], back: () => go(new Title()) }));
      return;
    }
    if (m.mode === 'net') {
      clearNet();
      go(new Result({ title: won ? 'VICTORY!' : 'DEFEAT', win: won, cmd: this.sides[0].cmd, stats: this.statText(0),
        primary: ['REMATCH', () => netRematch()], back: () => { Net.send({ t: 'bye' }); Net.leave(); go(new Title()); }, backLabel: 'LEAVE' }));
      return;
    }
    go(new Result({ title: won ? 'VICTORY!' : 'DEFEAT', win: won, cmd: this.sides[0].cmd, stats: this.statText(0),
      primary: ['REMATCH', () => go(new Placement({ cmd: this.sides[0].cmd, title: 'DEPLOY YOUR FLEET', done: board => go(new Battle({ ...m,
        sides: [{ ...m.sides[0], board }, { ...m.sides[1], board: Board.random() }] })) }))],
      back: () => go(new Title()), reveal: this.sides[1], view: this.sides[0].view }));
  }

  update(dt) {
    super.update(dt); this.tickT += dt;
    if (this.flash) { this.flash.t += dt; if (this.flash.t > 0.8) this.flash = null; }
    if (this.pingFx) { this.pingFx.t += dt; if (this.pingFx.t > 1.5) this.pingFx = null; }
  }
  draw() {
    const t = this.t, A = this.A, D = this.D, af = COMMANDERS[A.cmd].fac, df = COMMANDERS[D.cmd].fac;
    bg(t);
    // top bar
    R(0, 0, W, 24, PAL.ol); R(0, 23, W, 1, FACTIONS[df].C);
    R(6, 6, 2, 13, PAL.greyL); R(8, 6, 9, 7, FACTIONS[df].C); R(8, 10, 9, 3, FACTIONS[df].c);
    text('VS ' + COMMANDERS[D.cmd].name, 22, 9, '#ffffff');
    const own = this.showOwn;
    // grid
    labels(GX, GY, CS);
    if (own) drawFleet(A.board, af, GX, GY, CS, t); else drawView(A.view, df, GX, GY, CS, t, this.sel);
    if (!own && this.phase === 'aim') {
      if (this.mode === 'salvo') for (const [x, y] of this.salvo) reticle(GX, GY, CS, x, y, t, PAL.orng);
      if (this.sel) {
        if (this.mode === 'barrage') for (const [x, y] of plus(...this.sel)) { X.fillStyle = 'rgba(255,90,90,0.4)'; X.fillRect(GX + x * CS, GY + y * CS, CS, CS); }
        if (this.mode === 'ping') { X.fillStyle = 'rgba(226,160,255,0.35)'; X.fillRect(GX + (this.sel[0] - 1) * CS, GY + (this.sel[1] - 1) * CS, CS * 3, CS * 3); }
        reticle(GX, GY, CS, this.sel[0], this.sel[1], t);
      }
    }
    if (this.phase === 'enemy' && own) { // the enemy's sight wanders over your fleet
      const x = Math.floor((Math.sin(t * 1.3) * 0.5 + 0.5) * 9.99), y = Math.floor((Math.cos(t * 0.9) * 0.5 + 0.5) * 9.99);
      reticle(GX, GY, CS, x, y, t, PAL.red);
    }
    if (this.flash && (this.flash.own === own)) for (const [x, y] of this.flash.cells) { if (Math.floor(this.flash.t * 10) % 2) { X.fillStyle = 'rgba(255,255,255,0.7)'; X.fillRect(GX + x * CS, GY + y * CS, CS, CS); } }
    if (this.pingFx && !own && this.pingFx.i === this.me) sonarRings(GX + this.pingFx.at[0] * CS + CS / 2, GY + this.pingFx.at[1] * CS + CS / 2, this.pingFx.t, '#e2a0ff');
    // grid caption
    const gb = GY + CS * N + 4;
    R(GX - 2, gb - 2, 92, 10, PAL.ol); text(own ? 'YOUR FLEET' : 'ENEMY WATERS', GX + 1, gb - 1, own ? FACTIONS[af].C : FACTIONS[df].C);
    // ticker
    const ty = gb + 10, msg = this.ticker.slice(0, Math.floor(this.tickT * 50));
    if (this.py - ty > 8) text(msg, 8, ty, this.phase === 'aim' ? PAL.yel : '#ffffff');
    // enemy fleet status, when there is room
    if (this.py - ty > 40) {
      const sy = ty + 14; text(own ? 'YOUR SHIPS' : 'ENEMY SHIPS', 8, sy, PAL.soft);
      const board = own ? A.board : null, sunkTypes = own ? A.board.ships.filter(s => A.board.isSunk(s)).map(s => s.type) : A.view.sunk.map(s => s.type);
      let x = 8;
      for (const ty2 of TYPES) {
        const sp = topSprite(ty2.id, own ? af : df, 13), gone = sunkTypes.includes(ty2.id);
        put(sp, x, sy + 11); if (gone) { X.fillStyle = 'rgba(27,31,59,0.7)'; X.fillRect(x - 1, sy + 10, sp.width, sp.height); line(x, sy + 16, x + sp.width - 3, sy + 12, PAL.red); }
        x += sp.width + 2;
      }
    }
    // bottom panel
    const py = this.py, c = COMMANDERS[A.cmd], f = FACTIONS[af];
    panel(4, py, W - 8, 112, PAL.panel, f.C);
    put(portrait(A.cmd, this.phase === 'enemy' ? 'n' : 'n'), 10, py + 6);
    text(c.short, 56, py + 8, f.C);
    text(c.power, 56, py + 18, PAL.yel);
    for (let i = 0; i < MAXC; i++) {
      const full = i < A.charge, glow = A.charge >= MAXC && Math.floor(t * 6) % 2;
      R(56 + i * 11, py + 30, 9, 10, PAL.ol); R(57 + i * 11, py + 31, 7, 8, full ? (glow ? '#fff' : PAL.yel) : PAL.ink); if (full) R(57 + i * 11, py + 31, 7, 1, PAL.yelL);
    }
    text('FIRING', 30, py + 48, PAL.soft);
    const st = this.firingShip();
    textC(TYPE[st].name, 72, py + 59, '#ffffff');
    const sp = topSprite(st, af, 12);
    put(sp, 72 - sp.width / 2 + 1, py + 70);
    // mini fleet
    text('YOUR FLEET', 140, py + 6, PAL.soft);
    drawFleet(A.board, af, 140, py + 16, 9, t, true);
    if (own) { R(139, py + 15, 92, 1, PAL.yel); R(139, py + 106, 92, 1, PAL.yel); }
    this.drawBtns();
    if (this.lost) {
      X.fillStyle = 'rgba(10,12,30,0.85)'; X.fillRect(0, 0, W, H);
      textC('CONNECTION LOST', W / 2, H / 2 - 70, '#ff8a9a', 2, PAL.ol);
      ['THE BATTLE IS SAVED ON THIS PHONE.', 'TAP RECONNECT ON BOTH PHONES AND', 'SCAN AGAIN. EITHER PHONE CAN HOST.'].forEach((l, k) => textC(l, W / 2, H / 2 - 40 + k * 11, '#ffffff'));
      for (const b of this.lostBtns) button(b, b.label, { col: b.col, hi: b.hi, lo: b.lo, ink: b.ink });
      return;
    }
    // pause menu
    if (this.menu) {
      X.fillStyle = 'rgba(10,12,30,0.8)'; X.fillRect(0, 0, W, H);
      textC('PAUSED', W / 2, H / 2 - 84, PAL.yel, 3, PAL.ol);
      for (const b of this.menuBtns) button(b, b.label, { col: b.col, hi: b.hi, lo: b.lo, ink: b.ink });
    }
  }
}

/* ---------------------------------------------------------------- result */
class Result extends Screen {
  constructor(o) { super(); this.o = o; }
  layout() {
    this.btns = [];
    if (this.o.primary) this.btns.push({ x: 20, y: H - 84, w: 200, h: 34, label: this.o.primary[0], fn: this.o.primary[1] });
    this.btns.push({ x: 60, y: H - 42, w: 120, h: 28, label: this.o.backLabel || 'MENU', fn: this.o.back, ...GREY });
  }
  draw() {
    const o = this.o, t = this.t, f = FACTIONS[COMMANDERS[o.cmd].fac];
    R(0, 0, W, H, o.win ? f.c : '#2a1830');
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + t * 0.3; poly([[W / 2, 110], [W / 2 + Math.cos(a) * 300, 110 + Math.sin(a) * 300], [W / 2 + Math.cos(a + 0.18) * 300, 110 + Math.sin(a + 0.18) * 300]], o.win ? f.C : '#3a2240'); }
    const s = tw(o.title, 3) > W - 10 ? 2 : 3;
    textC(o.title, W / 2, 24, o.win ? PAL.yel : '#ff8a9a', s, PAL.ol, PAL.ol);
    put(portrait(o.cmd, o.win ? 'h' : 's'), W / 2 - 20, 90);
    if (o.stars !== undefined) stars(o.stars, W / 2 - 22, 140, 2);
    let y = 166;
    panel(30, y, W - 60, 46, PAL.panel, f.C);
    o.stats.forEach(([k, v], i) => { text(k, 40, y + 7 + i * 12, PAL.soft); text(String(v), W - 40 - tw(String(v)), y + 7 + i * 12, '#ffffff'); });
    if (o.reveal && H > 400) { // what the enemy fleet looked like
      const cs = 9, ox = W / 2 - 45, oy = y + 56;
      if (oy + 100 < H - 90) { text('THEIR FLEET', ox, oy - 9, PAL.soft); drawFleet(o.reveal.board, COMMANDERS[o.reveal.cmd].fac, ox, oy, cs, t, true); }
    }
    this.drawBtns();
  }
}

/* ---------------------------------------------------------------- two phones */
let netSeat = null, pendingRematch = false, readyStash = null;
// What the other phone is doing before a battle: 'pick', 'deploy' or 'ready' (with their commander).
const opp = { status: 'pick', cmd: null };
Net.setTap(m => {
  if (m.t === 'status') { opp.status = m.s; if (m.s !== 'ready') opp.cmd = m.cmd || opp.cmd; }
  else if (m.t === 'ready') { opp.status = 'ready'; opp.cmd = m.cmd; opp.pid = m.pid; }
  else if (m.t === 'rematch') { opp.status = 'pick'; }
});
function oppLine() {
  return { pick: 'PICKING A COMMANDER...', deploy: 'DEPLOYING THEIR FLEET...', ready: 'READY FOR BATTLE!', playing: 'IN BATTLE' }[opp.status] || 'CONNECTING...';
}
function drawOppStrip(y) {
  const ready = opp.status === 'ready';
  R(0, y, W, 13, PAL.ol);
  const dots = ready ? '' : '...'.slice(0, Math.floor(performance.now() / 400) % 4);
  textC('OPPONENT: ' + oppLine().replace('...', dots), W / 2, y + 3, ready ? '#7dff8a' : PAL.soft);
}
function openNet() {
  const s = loadNet();
  const who = s ? COMMANDERS[s.them.cmd].short[0] + COMMANDERS[s.them.cmd].short.slice(1).toLowerCase() : '';
  Net.open(onNetReady, s ? 'Battle in progress vs ' + who + '. Pair again with the same phone (either one can host) and it carries on from where you left off.' : '');
}
function onNetReady(room) {
  netSeat = room; opp.status = 'pick'; opp.cmd = null;
  const s = loadNet();
  if (s) go(new Resume(s));
  else { Net.send({ t: 'resume', bid: null }); netSetup(); }
}
function restoreBattle(s) {
  go(new Battle({ mode: 'net', seas: s.seas, firstTurn: s.firstTurn, restore: s,
    sides: [{ cmd: s.me.cmd, board: Board.from(s.me.board), name: 'YOU' }, { cmd: s.them.cmd, remote: true, board: new Board(), name: COMMANDERS[s.them.cmd].short }] }));
}
// After pairing again, both phones compare their saved battle. If it's the same one, the phone
// with the longer action log sends the missing actions, and both rebuild the battle from the log.
class Resume extends Screen {
  constructor(s) { super(); this.s = s; this.fin = false; this.msg = 'CHECKING THE OTHER PHONE'; }
  layout() { this.btns = [{ x: 40, y: H - 50, w: 160, h: 28, label: 'NEW BATTLE INSTEAD', s: 1, fn: () => { Net.send({ t: 'resume', bid: null }); clearNet(); netSetup(); }, ...GREY }]; }
  enter() {
    Net.setHandler(m => this.onMsg(m));
    Net.send({ t: 'resume', bid: this.s.bid, pid: this.s.pid, n: this.s.log.length });
  }
  onMsg(m) {
    if (this.fin) return;
    if (m.t === 'resume') {
      if (!m.bid || m.bid !== this.s.bid || m.pid !== this.s.them.pid) { clearNet(); netSetup(); return; }
      if (this.s.log.length > m.n) Net.send({ t: 'log', from: m.n, entries: this.s.log.slice(m.n) });
      if (m.n <= this.s.log.length) this.done();
      else this.msg = 'CATCHING UP';
    } else if (m.t === 'log') {
      this.s.log = this.s.log.slice(0, m.from).concat(m.entries); saveNet(this.s); this.done();
    } else if (m.t === 'bye') { clearNet(); Net.leave(); go(new Title()); }
  }
  done() { this.fin = true; this.msg = 'BATTLE STATIONS'; Net.setHandler(null); setTimeout(() => restoreBattle(this.s), 800); }
  draw() {
    bg(this.t);
    textC('REJOINING BATTLE', W / 2, H * 0.2, PAL.yel, 2, PAL.ol);
    put(portrait(this.s.me.cmd, 'n'), W / 2 - 64, H * 0.2 + 34); textC('VS', W / 2, H * 0.2 + 50, '#ffffff', 2, PAL.ol); put(portrait(this.s.them.cmd, 'n'), W / 2 + 24, H * 0.2 + 34);
    textC(this.msg + '...'.slice(0, Math.floor(this.t * 2) % 4), W / 2, H * 0.2 + 92, '#ffffff');
    textC(this.s.log.length + ' MOVES SAVED', W / 2, H * 0.2 + 106, PAL.soft);
    if (!this.fin) this.drawBtns();
  }
}
function netSetup() {
  pendingRematch = false;
  Net.send({ t: 'status', s: 'pick' });
  go(new NetPick(cmd => {
    Net.send({ t: 'status', s: 'deploy', cmd });
    go(new Placement({ cmd, net: true, title: 'DEPLOY YOUR FLEET', done: board => {
      go(new NetWait(cmd, board));
    } }));
  }));
}
function netRematch() { Net.send({ t: 'rematch' }); netSetup(); }
class NetPick extends Quick {
  constructor(done) { super(); this.done = done; this.me = store.get('netcmd', 0); }
  layout() {
    this.rows = { me: 70 };
    this.btns = [
      { x: 6, y: 80, w: 24, h: 24, label: '<', fn: () => this.me = cycler(CMD_LIST, this.me, -1), ...GREY },
      { x: W - 30, y: 80, w: 24, h: 24, label: '>', fn: () => this.me = cycler(CMD_LIST, this.me, 1), ...GREY },
      { x: 20, y: H - 82, w: 200, h: 34, label: 'CHOOSE', fn: () => { store.set('netcmd', this.me); this.done(CMD_LIST[this.me]); } },
      { x: 60, y: H - 40, w: 120, h: 26, label: 'LEAVE', fn: () => { Net.send({ t: 'bye' }); Net.leave(); go(new Title()); }, ...GREY },
    ];
  }
  draw() {
    bg(this.t); textC('CONNECTED!', W / 2, 16, PAL.yel, 2, PAL.ol); textC('PICK YOUR COMMANDER', W / 2, 40, '#ffffff');
    this.cmdRow(this.rows.me, 'YOU', CMD_LIST[this.me]);
    drawOppStrip(H - 104);
    this.drawBtns();
  }
}
// Both phones wait here until both fleets are deployed. Set-up happens in enter(), not the
// constructor: go() only makes this the current screen after the constructor returns, so a
// battle started from inside the constructor would be covered up by this wait screen.
class NetWait extends Screen {
  constructor(cmd, board) { super(); this.cmd = cmd; this.board = board; this.them = null; this.started = false; }
  enter() {
    if (readyStash) { this.them = readyStash; readyStash = null; }
    if (opp.status === 'ready' && opp.cmd && !this.them) this.them = { t: 'ready', cmd: opp.cmd, pid: opp.pid };
    this.pid = rid();
    Net.send({ t: 'ready', cmd: this.cmd, pid: this.pid });
    Net.setHandler(m => {
      if (m.t === 'ready') { this.them = m; this.check(); }
      else if (m.t === 'start' && !Net.isHost()) this.begin(m);
      else if (m.t === 'bye') { Net.leave(); go(new Title()); }
    });
    this.check();
  }
  check() {
    if (!this.them || !Net.isHost() || this.started) return;
    const sea = SEAS[Math.floor(Math.random() * SEAS.length)];
    const msg = { t: 'start', sea, hostFirst: true, bid: rid() };
    Net.send(msg); this.begin(msg);
  }
  begin(m) {
    if (this.started || screen !== this) return;
    if (!this.them) { setTimeout(() => this.begin(m), 100); return; }
    this.started = true;
    Net.setHandler(null); // hold any early battle messages until the Battle screen takes them
    const host = Net.isHost();
    opp.status = 'playing';
    // a short "both ready" beat so each player sees the other has joined
    this.startAt = this.t;
    const net = { bid: m.bid || rid(), pid: this.pid, themPid: this.them.pid };
    setTimeout(() => go(new Battle({ mode: 'net', seas: [m.sea, m.sea], firstTurn: host ? 0 : 1, net,
      sides: [{ cmd: this.cmd, board: this.board, name: 'YOU' }, { cmd: this.them.cmd, remote: true, board: new Board(), name: COMMANDERS[this.them.cmd].short }] })), 900);
  }
  draw() {
    bg(this.t);
    const both = this.started || !!this.them;
    textC(both ? 'BOTH FLEETS READY!' : 'FLEET READY', W / 2, H * 0.16, PAL.yel, 2, PAL.ol);
    const card = (x, label, cmd, ready, sub) => {
      const f = cmd ? FACTIONS[COMMANDERS[cmd].fac] : null;
      panel(x, H * 0.3, 104, 108, PAL.panel, f ? f.C : PAL.panelL);
      textC(label, x + 52, H * 0.3 + 8, PAL.soft);
      if (cmd) put(portrait(cmd, ready ? 'h' : 'n'), x + 32, H * 0.3 + 20);
      else { R(x + 32, H * 0.3 + 20, 40, 40, PAL.ink); textC('?', x + 52, H * 0.3 + 34, PAL.soft, 2); }
      textC(cmd ? COMMANDERS[cmd].short : '???', x + 52, H * 0.3 + 66, f ? f.C : '#ffffff');
      textC(ready ? 'READY!' : sub, x + 52, H * 0.3 + 80, ready ? '#7dff8a' : PAL.soft);
      if (ready) { const k = Math.floor(this.t * 4) % 2; R(x + 20, H * 0.3 + 92, 64, 2, k ? '#7dff8a' : '#3fae4a'); }
    };
    card(12, 'YOU', this.cmd, true, '');
    const theirCmd = this.them?.cmd || opp.cmd;
    card(124, 'OPPONENT', theirCmd, both, opp.status === 'deploy' ? 'DEPLOYING' : 'PICKING');
    const dots = '...'.slice(0, Math.floor(this.t * 2) % 4);
    textC(both ? 'BATTLE STATIONS' + dots : 'WAITING FOR THE OTHER PHONE' + dots, W / 2, H * 0.3 + 124, '#ffffff');
  }
}

/* ---------------------------------------------------------------- start */
resize();
go(new Title());
requestAnimationFrame(frame);
if (new URLSearchParams(location.search).has('demo')) window.__bs = { go, Battle, Board, loadNet, store, playScene, battleScene, powerScene, talk, MISSIONS, startMission, settings, get screen() { return screen; } };
