// Broadside: screens, battle flow and input. Everything is drawn on one small
// pixel canvas that is scaled up by a whole number so the pixels stay crisp.
import { W, H, setSize, setCtx, X, R, px, disc, ring, line, poly, put, putFlip, putRot, text, textC, tw, wrap, panel, button, inside, backdrop, PAL } from './gfx.js';
import { TYPES, TYPE, FACTIONS, PAINTS, topSprite, sideSprite, bowWave, DESIGN } from './ships.js';
import { COMMANDERS, CMD_LIST, portrait } from './portraits.js';
import { Board, View, N, COLS, cellName, shipCells, plus, SPECIALS, SPECIAL_BY_ID, specialCells } from './rules.js';
import { pickShot, pickPower, pickSpecial, LEVELS } from './ai.js';
import { battleScene, powerScene, specialScene, flame, sonarRings } from './scenes.js';
import { sfx, buzz, unlock, prefs } from './audio.js';
import { MISSIONS, starsFor, PARS } from './campaign.js';
import * as Net from './net.js';

export const BUILD = 'broadside-23'; // keep in step with VERSION in sw.js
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
const progress = Object.assign({ stars: [], xp: null, paint: 'own', rec: {} }, store.get('progress', {}));
progress.rec = Object.assign({ wins: 0, losses: 0, sunk: 0, best: null }, progress.rec);
// Players from before ranks existed get credit for the campaign stars they already earned.
if (progress.xp == null) { progress.xp = progress.stars.reduce((a, st) => a + (st ? 100 + st * 50 : 0), 0); store.set('progress', progress); }

/* ---------------------------------------------------------------- ranks and fleet paint */
const RANKS = [['ENSIGN', 0], ['LIEUTENANT', 300], ['LT COMMANDER', 800], ['COMMANDER', 1500], ['CAPTAIN', 2500], ['COMMODORE', 4000], ['REAR ADMIRAL', 6000], ['FLEET ADMIRAL', 9000]];
const rankOf = xp => { let i = 0; while (i + 1 < RANKS.length && xp >= RANKS[i + 1][1]) i++; return i; };
const paintsOpen = () => PAINTS.filter(p => p.rank <= rankOf(progress.xp));
// The colours of the player's own ships: their chosen paint once unlocked, else the commander's.
function myFac(cmd) { const p = paintsOpen().find(p => p.id === progress.paint); return p && p.id !== 'own' ? p.id : COMMANDERS[cmd].fac; }
function award(xp) {
  const before = rankOf(progress.xp);
  progress.xp += xp; store.set('progress', progress);
  const after = rankOf(progress.xp);
  return { xp, before, after, unlocked: after > before ? PAINTS.filter(p => p.rank > before && p.rank <= after) : [] };
}
// Draws the rank name and a bar to the next rank.
function rankBar(x, y, w, col = '#ffffff') {
  const r = rankOf(progress.xp), [name, lo] = RANKS[r], hi = RANKS[r + 1]?.[1];
  text(name, x, y, PAL.yel, 1, PAL.ol);
  const label = hi ? progress.xp + '/' + hi + ' XP' : progress.xp + ' XP';
  text(label, x + w - tw(label), y, col, 1, PAL.ol);
  R(x, y + 10, w, 5, PAL.ol); R(x + 1, y + 11, w - 2, 3, PAL.ink);
  R(x + 1, y + 11, Math.round((w - 2) * (hi ? (progress.xp - lo) / (hi - lo) : 1)), 3, PAL.yel);
}

// A solo battle in progress (campaign, quick or pass and play), saved at the start of every turn.
const SOLOSAVE = 'solobattle';
function loadSolo() { const s = store.get(SOLOSAVE, null); return s && Date.now() - s.at < 7 * 864e5 ? s : null; }
function clearSolo() { store.set(SOLOSAVE, null); }
function resumeSolo(s) {
  const sides = s.sides.map(x => ({ cmd: x.cmd, name: x.name, ai: x.ai || undefined, fac: x.fac, board: Board.fromState(x.board) }));
  go(new Battle({ mode: s.mode, mission: s.mission, seas: s.seas, firstTurn: s.turn, sides, resume: s }));
}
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
const isWide = () => W >= 440;
const TARGET_W = 720, TARGET_H = 640;
let scale = 1;
function resize() {
  const dpr = window.devicePixelRatio || 1;
  const dw = Math.floor(window.innerWidth * dpr), dh = Math.floor(window.innerHeight * dpr);
  // Largest whole-number scale that gives a playable, crisp canvas:
  // portrait >= 240x414, wide (two-column) >= 440x270.
  const preferWide = window.innerWidth > window.innerHeight;
  const maxCssPx = preferWide ? 2.5 : 2.2;
  let s = Math.max(1, Math.ceil(Math.max(dw / TARGET_W, dh / TARGET_H)));
  while (true) {
    const ns = s + 1;
    if (ns / dpr > maxCssPx && s / dpr >= 1.25) break;
    const nw = Math.floor(dw / ns), nh = Math.floor(dh / ns);
    const ok = preferWide ? (nw >= 440 && nh >= 270) : (nw >= 240 && nh >= 414);
    if (!ok) break;
    s = ns;
  }
  while (s > 1) {
    const w = Math.floor(dw / s), h = Math.floor(dh / s);
    const ok = w >= 440 ? h >= 270 : (w >= 240 && h >= 414);
    if (ok) break;
    s--;
  }
  scale = s;
  const w = Math.max(240, Math.floor(dw / scale));
  const h = Math.max(w >= 440 ? 270 : 414, Math.floor(dh / scale));
  setSize(w, h); buf.width = w; buf.height = h;
  cv.width = w * scale; cv.height = h * scale;
  cv.style.width = (w * scale / dpr) + 'px'; cv.style.height = (h * scale / dpr) + 'px';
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

/* ---------------------------------------------------------------- phone back button */
// Android's back gesture steps back a screen (or pauses a battle) instead of leaving the game.
// On the title screen it is let through, so the game can still be closed.
const btnLabel = b => typeof b.label === 'function' ? b.label() : b.label;
function goBack() {
  if (Net.paneOpen()) { Net.leave(); go(new Title()); return true; }
  if (scene) { scene.skip(); return true; }
  if (dialog) { dialog.tap(); return true; }
  if (!screen || screen instanceof Title) return false;
  if (screen.back) { screen.back(); return true; }
  const b = screen.btns?.find(b => ['BACK', 'MENU', 'MAP', 'LEAVE'].includes(btnLabel(b)));
  b?.fn();
  return true;
}
history.replaceState({ bs: 'root' }, '');
history.pushState({ bs: 'game' }, '');
window.addEventListener('popstate', () => { if (goBack()) history.pushState({ bs: 'game' }, ''); else history.back(); });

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
function missMark(cx, cy, cs) {
  const s = Math.max(2, Math.round(cs * 0.22));
  const c = '#c5d4e8';
  line(cx - s, cy - s, cx + s, cy + s, c);
  line(cx, cy + s, cx + s, cy - s, c);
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
    if (m === 1 && v.range[y][x]) { const d = v.range[y][x], s = d === 9 ? '4+' : String(d); text(s, Math.round(cx - tw(s) / 2), Math.round(cy - 3), d === 1 ? PAL.orng : d === 9 ? '#c5d4e8' : PAL.yel, 1, PAL.ol); }
    else if (m === 1) missMark(cx, cy, cs, t);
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
  drawBtns() { for (const b of this.btns) if (!btnHidden(b) && !b.ghost) button(b, typeof b.label === 'function' ? b.label() : b.label, { on: typeof b.on === 'function' ? b.on() : b.on !== false, pressed: this.pressed === b, col: b.col, hi: b.hi, lo: b.lo, ink: b.ink, s: b.s }); }
  down(x, y) {
    const b = this.btns.find(b => !btnHidden(b) && inside(b, x, y));
    if (b) { const on = typeof b.on === 'function' ? b.on() : b.on !== false; if (on) { this.pressed = b; sfx('tap'); } else sfx('bad'); return; }
    this.tapAt?.(x, y);
  }
  up(x, y) { const b = this.pressed; this.pressed = null; if (b && inside(b, x, y)) b.fn(); this.release?.(x, y); }
}
const btnHidden = b => typeof b.hidden === 'function' ? !!b.hidden() : !!b.hidden;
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
        const boxW = Math.min(480, W - 8), bx = Math.round((W - boxW) / 2);
        const bh = Math.min(104, H - 56), by = H - bh - 8;
        panel(bx, by, boxW, bh, PAL.panel, f.C);
        put(portrait(who, mood), bx + 8, by - 30);
        R(bx + 52, by - 12, tw(c.name) + 10, 14, PAL.ol); R(bx + 53, by - 11, tw(c.name) + 8, 12, f.C); text(c.name, bx + 57, by - 8, '#ffffff');
        const shown = str.slice(0, Math.floor(t * 40));
        const maxChars = Math.max(24, Math.floor((boxW - 20) / 6));
        wrap(shown, maxChars).forEach((l, k) => text(l, bx + 10, by + 18 + k * 11, '#ffffff'));
        if (t * 40 >= str.length && Math.floor(t * 3) % 2) text('>', bx + boxW - 14, by + bh - 14, PAL.yel);
      },
    };
  });
}

/* ---------------------------------------------------------------- title */
class Title extends Screen {
  layout() {
    const wide = isWide();
    if (wide && H < 340) {
      // Compact wide screen (e.g. landscape phone): 2x2 mode grid + centered settings.
      const bw = 176, gap = 12, rowW = bw * 2 + gap, lx = Math.round((W - rowW) / 2);
      const y0 = Math.round(H * 0.42);
      this.btns = [
        { x: lx, y: y0, w: bw, h: 30, label: 'CAMPAIGN', fn: () => go(new Campaign()) },
        { x: lx + bw + gap, y: y0, w: bw, h: 30, label: 'QUICK BATTLE', fn: () => go(new Quick()) },
        { x: lx, y: y0 + 38, w: bw, h: 30, label: 'PASS AND PLAY', fn: () => go(new PnpSetup()), ...BLUE },
        { x: lx + bw + gap, y: y0 + 38, w: bw, h: 30, label: 'TWO PHONES', fn: () => openNet(), ...BLUE },
        { x: lx, y: y0 + 76, w: bw, h: 22, label: 'HOW TO PLAY', fn: () => go(new HowTo(() => go(new Title()))), ...GREY, s: 1 },
        { x: lx + bw + gap, y: y0 + 76, w: bw, h: 22, label: 'SETTINGS', fn: () => go(new Settings(() => go(new Title()))), ...GREY, s: 1 },
      ];
      this.extraY = y0 - 36; this.extraW = bw; this.extraGap = gap;
    } else {
      const bw = wide ? 200 : Math.min(200, W - 40), bx = Math.round((W - bw) / 2);
      const totalH = 4 * 36 + 22;
      let y = Math.round(Math.max(wide ? 104 : 88, Math.min(H * 0.38, H - totalH - 30)));
      const b = (label, fn, o = {}) => { const r = { x: bx, y, w: bw, h: 30, label, fn, ...o }; y += 36; return r; };
      this.btns = [
        b('CAMPAIGN', () => go(new Campaign())),
        b('QUICK BATTLE', () => go(new Quick())),
        b('PASS AND PLAY', () => go(new PnpSetup()), BLUE),
        b('TWO PHONES', () => openNet(), BLUE),
        b('SETTINGS', () => go(new Settings(() => go(new Title()))), { ...GREY, s: 1, h: 22 }),
      ];
      const half = Math.floor((bw - 6) / 2), sb = this.btns[4];
      sb.h = 22; sb.w = half; sb.x = bx + bw - half;
      this.btns.push({ x: bx, y: sb.y, w: half, h: 22, label: 'HOW TO PLAY', fn: () => go(new HowTo(() => go(new Title()))), ...GREY, s: 1 });
      this.extraY = null; this.extraW = bw;
    }
    // Battles that can be picked up again go above the menu, in green.
    const extra = [];
    if (loadNet()) extra.push(['REJOIN BATTLE', () => openNet()]);
    const solo = loadSolo();
    if (solo) extra.push(['CONTINUE BATTLE', () => resumeSolo(solo)]);
    const GREEN = { col: '#7dff8a', hi: '#d0ffd6', lo: '#2f9a3c' };
    if (this.extraY != null) {
      // compact landscape: one row above the 2x2 grid
      const n = extra.length, w = n > 1 ? this.extraW : this.extraW * 2 + this.extraGap, x0 = Math.round((W - (w * n + this.extraGap * (n - 1))) / 2);
      extra.forEach(([label, fn], i) => this.btns.unshift({ x: x0 + i * (w + this.extraGap), y: this.extraY, w, h: 30, label, fn, ...GREEN }));
    } else {
      let top = Math.min(...this.btns.map(b => b.y));
      for (const [label, fn] of extra) { top -= 38; this.btns.unshift({ x: Math.round((W - this.extraW) / 2), y: top, w: this.extraW, h: 30, label, fn, ...GREEN }); }
    }
    this.btnBottom = Math.max(...this.btns.map(b => b.y + b.h));
    this.home = { x: 4, y: H - 18, w: 74, h: 16 };
  }
  draw() {
    const t = this.t, wide = isWide();
    backdrop('day', 0, H, Math.round(H * 0.3), t);
    const sp = sideSprite('battleship', 'teal'), d = DESIGN.battleship;
    const sx = ((t * 12) % (W + d.w + 40)) - d.w - 20, wy = H - (wide ? 24 : 28);
    const cx = W - ((t * 7) % (W + 160)) + 40, cwy = H - (wide ? 72 : 84);
    if (wide && H - 108 - DESIGN.interceptor.water > this.btnBottom + 4) {
      const ix = ((t * 19 + 180) % (W + 140)) - 90, iwy = H - 108;
      put(sideSprite('interceptor', 'violet'), ix, iwy - DESIGN.interceptor.water + Math.round(Math.sin(t * 2.5)));
      bowWave(ix + 2, iwy, DESIGN.interceptor.w - 4, t, 3.1);
    }
    putFlip(sideSprite('cruiser', 'crimson'), cx, cwy - DESIGN.cruiser.water + Math.round(Math.sin(t * 2 + 1)));
    bowWave(cx + 2, cwy, DESIGN.cruiser.w - 4, t, 1.7, true);
    put(sp, sx, wy - d.water + Math.round(Math.sin(t * 2)));
    bowWave(sx + 2, wy, d.w - 4, t, 0.3);
    const titleS = wide && H >= 340 ? 5 : 4;
    const titleY = wide ? (H < 340 ? 18 : 28) : 26;
    textC('BROADSIDE', W / 2, titleY, PAL.yel, titleS, PAL.ol, PAL.ol);
    const subY = titleY + titleS * 7 + 6, subW = Math.min(200, W - 40);
    R(Math.round((W - subW) / 2), subY, subW, 12, PAL.ol); R(Math.round((W - subW) / 2) + 1, subY + 1, subW - 2, 10, '#e8344c'); textC('MECH FLEET BATTLES', W / 2, subY + 2, '#ffffff');
    for (const b of this.btns) { R(b.x - 2, b.y - 2, b.w + 4, b.h + 4, 'rgba(20,24,51,0.35)'); }
    this.drawBtns();
    text('< ALL APPS', 6, H - 14, '#ffffff', 1, PAL.ol);
    text('V1', W - 16, H - 14, '#ffffff', 1, PAL.ol);
    const rw = Math.min(150, W - 160);
    if (rw >= 90) rankBar(Math.round((W - rw) / 2), H - 22, rw);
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
      ['FLEET PAINT', () => (paintsOpen().find(p => p.id === progress.paint) || PAINTS[0]).name, () => {
        const open = paintsOpen(), i = open.findIndex(p => p.id === progress.paint);
        progress.paint = open[(i + 1) % open.length].id; store.set('progress', progress);
      }],
    ];
    const pw = Math.min(320, W - 16), px0 = Math.round((W - pw) / 2);
    const btnW = Math.min(116, Math.round(pw * 0.44)), btnX = px0 + pw - btnW - 8;
    const rowStep = Math.min(42, Math.floor((H - 130) / opts.length));
    const startY = Math.round(Math.max(58, (H - opts.length * rowStep - 50) / 2 + 12));
    this.box = { x: px0, y: startY - 10, w: pw, h: opts.length * rowStep + 10, labelX: px0 + 10 };
    this.btns = opts.map(([name, val, fn], i) => ({ x: btnX, y: startY + i * rowStep + Math.round((rowStep - 26) / 2) - 4, w: btnW, h: 26, label: val, fn: () => { fn(); applyPrefs(); }, ...BLUE, s: 1, name }));
    this.btns.push({ x: Math.round((W - 160) / 2), y: Math.min(H - 44, this.box.y + this.box.h + 18), w: 160, h: 30, label: 'BACK', fn: this.back });
  }
  draw() {
    bg(this.t);
    textC('SETTINGS', W / 2, Math.max(16, Math.round(this.box.y / 2 - 10)), PAL.yel, 3, PAL.ol);
    panel(this.box.x, this.box.y, this.box.w, this.box.h, PAL.panel, PAL.panelL);
    for (const b of this.btns) if (b.name) text(b.name, this.box.labelX, b.y + 9, '#ffffff');
    this.drawBtns();
    // The fleet paint on a cruiser, your rank, and the next paint still to unlock.
    const id = paintsOpen().find(p => p.id === progress.paint)?.id || 'own', ty = this.btns[this.btns.length - 1].y + 40;
    if (ty + 46 < H) {
      const sp = topSprite('cruiser', id === 'own' ? 'teal' : id, 14);
      put(sp, Math.round((W - sp.width) / 2), ty);
      const rw = Math.min(200, this.box.w - 20), next = PAINTS.find(p => p.rank > rankOf(progress.xp));
      rankBar(Math.round((W - rw) / 2), ty + 16, rw);
      if (next) textC('NEXT PAINT: ' + next.name + ' AT ' + RANKS[next.rank][0], W / 2, ty + 36, PAL.soft);
    }
  }
}

/* ---------------------------------------------------------------- how to play */
const HOWTO = [
  ['THE GOAL', ['SINK ALL FIVE ENEMY SHIPS BEFORE THEY SINK YOURS.', 'TAP A SQUARE ON THE ENEMY GRID, THEN FIRE. TAP THE SAME SQUARE TWICE TO FIRE STRAIGHT AWAY.',
    'FLAMES MEAN A HIT. A CROSS MEANS A MISS. CLOSE! MEANS A SHIP IS RIGHT NEXT TO THAT SQUARE.', 'TAP THE SMALL MAP TO SEE YOUR OWN FLEET.']],
  ['COMMANDER POWERS', ['EVERY HIT YOU TAKE CHARGES YOUR METER. AT 5 OF 5, PRESS POWER!',
    'MARLOW - FULL SALVO: THREE SHOTS IN ONE TURN.', 'KESTREL - BARRAGE: A CROSS OF FIVE SQUARES.', 'NETTLE - SONAR PING: IS ANY SHIP IN A 3X3 AREA?', 'BARNACLE - PATCH UP: REPAIRS ONE HIT.']],
  ['SHIP SPECIALS', ['PICK A SHIP WITH < AND >, THEN TAP ITS SPECIAL. EACH ONE RECHARGES OVER A FEW TURNS AND IS LOST IF THAT SHIP SINKS.',
    'CARRIER - AIR STRIKE: 3 SQUARES IN A LINE.', 'BATTLESHIP - RANGEFINDER: A MISS SHOWS HOW FAR AWAY THE NEAREST SHIP IS.',
    'CRUISER - TWIN GUNS: 2 SQUARES.', 'SUBMARINE - TORPEDO: RUNS 5 SQUARES AND STOPS AT THE FIRST SHIP.', 'INTERCEPTOR - CHASE: HIT, AND FIRE AGAIN.', 'TAP AGAIN TO TURN A LINE.']],
  ['TIPS', ['HUNT ON A CHESSBOARD PATTERN: EVERY SHIP COVERS AT LEAST ONE SQUARE OF EACH COLOUR.', 'AFTER A HIT, TRY THE FOUR SQUARES AROUND IT.',
    'A RANGEFINDER 2 MEANS NO SHIP IS 1 SQUARE AWAY, BUT ONE IS EXACTLY 2 AWAY.', 'CAMPAIGN STARS COME FROM WINNING IN FEW TURNS. WINS EARN XP, RANKS AND NEW FLEET PAINTS (SETTINGS).']],
];
class HowTo extends Screen {
  constructor(back) { super(); this.back = back; this.page = 0; }
  layout() {
    const bw = Math.min(120, Math.floor((W - 40) / 3));
    this.btns = [
      { x: Math.round(W / 2 - bw * 1.5 - 8), y: H - 40, w: bw, h: 28, label: '<', fn: () => { this.page = (this.page + HOWTO.length - 1) % HOWTO.length; }, ...GREY },
      { x: Math.round(W / 2 - bw / 2), y: H - 40, w: bw, h: 28, label: 'BACK', fn: () => this.back(), ...GREY },
      { x: Math.round(W / 2 + bw / 2 + 8), y: H - 40, w: bw, h: 28, label: '>', fn: () => { this.page = (this.page + 1) % HOWTO.length; } },
    ];
  }
  draw() {
    bg(this.t);
    const [title, paras] = HOWTO[this.page];
    textC('HOW TO PLAY', W / 2, 10, PAL.yel, 2, PAL.ol);
    const pw = Math.min(420, W - 12), px0 = Math.round((W - pw) / 2), top = 34, ph = H - 84 - top;
    panel(px0, top, pw, ph, PAL.panel, PAL.panelL);
    text(title + '  ' + (this.page + 1) + '/' + HOWTO.length, px0 + 10, top + 8, PAL.yel);
    let y = top + 24;
    const max = Math.floor((pw - 20) / 6);
    for (const para of paras) {
      for (const l of wrap(para, max)) { if (y < top + ph - 10) text(l, px0 + 10, y, '#ffffff'); y += 10; }
      y += 5;
    }
    // little picture of the page's idea
    if (this.page === 0 && y + 30 < top + ph) { const cs = 14, ox = px0 + 10; for (let i = 0; i < 3; i++) R(ox + i * cs, y, cs - 1, cs - 1, PAL.sea1); missMark(ox + cs / 2, y + cs / 2, cs); hitMark(ox + cs * 1.5, y + cs / 2, cs, this.t); text('CLOSE!', ox + cs * 3 + 6, y + 4, PAL.foam); }
    this.drawBtns();
  }
}

/* ---------------------------------------------------------------- campaign map */
class Campaign extends Screen {
  layout() {
    const wide = isWide();
    if (wide) {
      const cols = 2, rows = Math.ceil(MISSIONS.length / cols), gap = 10;
      const cw = Math.min(280, Math.floor((W - 24 - gap) / cols));
      const rh = Math.min(60, Math.floor((H - 96) / rows));
      const startX = Math.round((W - (cw * cols + gap)) / 2);
      const startY = Math.round(Math.max(44, (H - rows * rh - 42) / 2 + 16));
      this.cards = MISSIONS.map((m, i) => ({
        i, x: startX + (i % cols) * (cw + gap), y: startY + Math.floor(i / cols) * rh, w: cw, h: rh - 6,
      }));
    } else {
      const cw = Math.min(340, W - 12), startX = Math.round((W - cw) / 2);
      const rh = Math.min(54, Math.floor((H - 96) / MISSIONS.length));
      const startY = Math.round(Math.max(42, (H - MISSIONS.length * rh - 42) / 2 + 16));
      this.cards = MISSIONS.map((m, i) => ({ i, x: startX, y: startY + i * rh, w: cw, h: rh - 4 }));
    }
    this.btns = [{ x: Math.round((W - 160) / 2), y: H - 40, w: 160, h: 28, label: 'BACK', fn: () => go(new Title()), ...GREY }];
  }
  unlocked(i) { return i === 0 || (progress.stars[i - 1] || 0) > 0; }
  draw() {
    bg(this.t);
    textC('CAMPAIGN', W / 2, 12, PAL.yel, 3, PAL.ol);
    MISSIONS.forEach((m, i) => {
      const r = this.cards[i], open = this.unlocked(i), c = COMMANDERS[m.foe];
      panel(r.x, r.y, r.w, r.h, open ? PAL.panel : PAL.panelD, open ? FACTIONS[c.fac].C : PAL.ink);
      const py = r.y + Math.max(2, Math.round((r.h - 40) / 2));
      if (open) put(portrait(m.foe, 'n'), r.x + 4, py);
      else { R(r.x + 4, py, 40, 40, PAL.ink); textC('?', r.x + 24, py + 14, PAL.soft, 2); }
      const tx = r.x + 50, ty = r.y + Math.max(5, Math.round((r.h - 32) / 2));
      text((i + 1) + '. ' + (open ? m.title : '???'), tx, ty, open ? '#ffffff' : PAL.soft);
      if (open) { text('VS ' + c.short, tx, ty + 11, FACTIONS[c.fac].C); text(LEVELS[m.level] + '  3* IN ' + PARS[i][0] + ' TURNS', tx, ty + 22, PAL.soft); stars(progress.stars[i] || 0, r.x + r.w - 50, r.y + Math.round((r.h - 14) / 2), 2); }
    });
    this.drawBtns();
  }
  tapAt(x, y) {
    const hit = this.cards.find(r => inside(r, x, y));
    if (hit && this.unlocked(hit.i)) { sfx('blip'); startMission(hit.i); }
  }
}
async function startMission(i) {
  const m = MISSIONS[i];
  go(new Briefing(m));
  await talk(m.intro);
  go(new Placement({ cmd: 'marlow', fac: myFac('marlow'), title: 'DEPLOY YOUR FLEET', done: board => {
    go(new Battle({ mode: 'campaign', mission: i, seas: ['day', m.sea],
      sides: [{ cmd: 'marlow', board, name: 'YOU', fac: myFac('marlow') }, { cmd: m.foe, board: Board.random(), ai: m.level, name: COMMANDERS[m.foe].short }] }));
  } }));
}
class Briefing extends Screen {
  constructor(m) { super(); this.m = m; }
  draw() { backdrop(this.m.sea, 0, H, Math.round(H * 0.45), this.t); textC(this.m.title, W / 2, isWide() ? 32 : 40, '#ffffff', isWide() ? 3 : 2, PAL.ol, PAL.ol); }
}

/* ---------------------------------------------------------------- quick battle + pass and play setup */
function cycler(list, i, d) { return (i + d + list.length) % list.length; }
class Quick extends Screen {
  constructor() { super(); const q = store.get('quick', {}); this.me = q.me ?? 0; this.foe = q.foe ?? 1; this.lvl = q.lvl ?? 1; this.sea = q.sea ?? 1; this.hasLevel = true; }
  layout() {
    const lv = Object.keys(LEVELS);
    const arrowPair = (cx, y, w, get, set, n) => [
      { x: cx - Math.round(w / 2) - 28, y, w: 24, h: 24, label: '<', fn: () => set(cycler(Array(n), get(), -1)), ...GREY },
      { x: cx + Math.round(w / 2) + 4, y, w: 24, h: 24, label: '>', fn: () => set(cycler(Array(n), get(), 1)), ...GREY },
    ];
    if (isWide()) {
      const gap = 64, cw = Math.min(240, Math.floor((W - 68 - gap) / 2));
      const rowY = Math.round(Math.max(54, H * 0.2));
      const meX = Math.round(W / 2 - gap / 2 - cw), foeX = Math.round(W / 2 + gap / 2);
      const ctrlW = Math.min(220, cw), ctrlY = rowY + 88;
      this.meCard = { x: meX, y: rowY, w: cw };
      this.foeCard = { x: foeX, y: rowY, w: cw };
      this.ctrl = { lvlY: ctrlY, seaY: this.hasLevel ? ctrlY + 34 : ctrlY + 6, w: ctrlW };
      this.btns = [
        ...arrowPair(meX + cw / 2, rowY + 17, cw, () => this.me, v => this.me = v, CMD_LIST.length),
        ...arrowPair(foeX + cw / 2, rowY + 17, cw, () => this.foe, v => this.foe = v, CMD_LIST.length),
        ...(this.hasLevel ? arrowPair(W / 2, this.ctrl.lvlY - 6, ctrlW, () => this.lvl, v => this.lvl = v, lv.length) : []),
        ...arrowPair(W / 2, this.ctrl.seaY - 6, ctrlW, () => this.sea, v => this.sea = v, SEAS.length),
        { x: Math.round(W / 2) + 8, y: H - 46, w: 180, h: 34, label: 'START', fn: () => this.start() },
        { x: Math.round(W / 2) - 138, y: H - 42, w: 130, h: 28, label: 'BACK', fn: () => go(new Title()), ...GREY },
      ];
    } else {
      const cw = Math.min(300, W - 68), cx = Math.round(W / 2), x0 = Math.round((W - cw) / 2);
      const topY = Math.round(Math.max(46, (H - 340) / 2 + 34));
      this.meCard = { x: x0, y: topY, w: cw };
      this.foeCard = { x: x0, y: topY + 76, w: cw };
      this.ctrl = { lvlY: topY + 154, seaY: this.hasLevel ? topY + 186 : topY + 160, w: cw };
      this.btns = [
        ...arrowPair(cx, this.meCard.y + 17, cw, () => this.me, v => this.me = v, CMD_LIST.length),
        ...arrowPair(cx, this.foeCard.y + 17, cw, () => this.foe, v => this.foe = v, CMD_LIST.length),
        ...(this.hasLevel ? arrowPair(cx, this.ctrl.lvlY - 6, cw, () => this.lvl, v => this.lvl = v, lv.length) : []),
        ...arrowPair(cx, this.ctrl.seaY - 6, cw, () => this.sea, v => this.sea = v, SEAS.length),
        { x: Math.round((W - 200) / 2), y: H - 82, w: 200, h: 34, label: 'START', fn: () => this.start() },
        { x: Math.round((W - 120) / 2), y: H - 40, w: 120, h: 26, label: 'BACK', fn: () => go(new Title()), ...GREY },
      ];
    }
  }
  start() {
    store.set('quick', { me: this.me, foe: this.foe, lvl: this.lvl, sea: this.sea });
    const me = CMD_LIST[this.me], foe = CMD_LIST[this.foe], lvl = Object.keys(LEVELS)[this.lvl], sea = SEAS[this.sea];
    go(new Placement({ cmd: me, fac: myFac(me), title: 'DEPLOY YOUR FLEET', done: board => go(new Battle({ mode: 'quick', seas: [sea, sea],
      sides: [{ cmd: me, board, name: 'YOU', fac: myFac(me) }, { cmd: foe, board: Board.random(), ai: lvl, name: COMMANDERS[foe].short }] })) }));
  }
  cmdRow(x, y, w, label, id) {
    const c = COMMANDERS[id], f = FACTIONS[c.fac];
    text(label, x + 2, y - 10, PAL.soft);
    panel(x, y, w, 58, PAL.panel, f.C);
    put(portrait(id, 'n'), x + 6, y + 9);
    text(c.name, x + 52, y + 8, f.C); text('POWER: ' + c.power, x + 52, y + 19, PAL.yel);
    wrap(c.about, Math.max(16, Math.floor((w - 58) / 6))).forEach((l, i) => text(l, x + 52, y + 30 + i * 9, '#ffffff'));
  }
  draw() {
    bg(this.t);
    textC('QUICK BATTLE', W / 2, 12, PAL.yel, isWide() ? 3 : 2, PAL.ol);
    this.cmdRow(this.meCard.x, this.meCard.y, this.meCard.w, 'YOU', CMD_LIST[this.me]);
    this.cmdRow(this.foeCard.x, this.foeCard.y, this.foeCard.w, 'ENEMY', CMD_LIST[this.foe]);
    textC('LEVEL: ' + Object.values(LEVELS)[this.lvl], W / 2, this.ctrl.lvlY + 2, '#ffffff');
    textC('SEA: ' + SEAS[this.sea].toUpperCase(), W / 2, this.ctrl.seaY + 2, '#ffffff');
    this.drawBtns();
  }
}
class PnpSetup extends Quick {
  constructor() { super(); const q = store.get('pnp', {}); this.me = q.me ?? 0; this.foe = q.foe ?? 1; this.sea = q.sea ?? 0; this.hasLevel = false; }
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
    textC('PASS AND PLAY', W / 2, 12, PAL.yel, isWide() ? 3 : 2, PAL.ol);
    this.cmdRow(this.meCard.x, this.meCard.y, this.meCard.w, 'PLAYER 1', CMD_LIST[this.me]);
    this.cmdRow(this.foeCard.x, this.foeCard.y, this.foeCard.w, 'PLAYER 2', CMD_LIST[this.foe]);
    textC('SEA: ' + SEAS[this.sea].toUpperCase(), W / 2, this.ctrl.seaY + 2, '#ffffff');
    this.drawBtns();
  }
}
// Full-screen cover for handing the phone over.
class Cover extends Screen {
  constructor(who, cmd, msg, fn) { super(); this.who = who; this.cmd = cmd; this.msg = msg; this.fn = fn; }
  layout() { this.btns = [{ x: Math.round((W - 180) / 2), y: Math.min(H - 54, Math.round(H * 0.78)), w: 180, h: 34, label: 'I\'M READY', fn: () => this.fn() }]; }
  draw() {
    const f = FACTIONS[COMMANDERS[this.cmd].fac];
    R(0, 0, W, H, f.c);
    for (let i = -H; i < W + H; i += 14) line(i, H, i + H, 0, f.C, 3);
    const cy = Math.round(H * 0.18);
    textC(this.who, W / 2, cy, '#ffffff', 3, PAL.ol, PAL.ol);
    put(portrait(this.cmd, 'n'), Math.round(W / 2) - 20, cy + 34);
    wrap(this.msg, Math.min(54, Math.floor((W - 32) / 6))).forEach((l, i) => textC(l, W / 2, cy + 88 + i * 11, '#ffffff', 1, PAL.ol));
    this.drawBtns();
  }
}

/* ---------------------------------------------------------------- fleet placement */
class Placement extends Screen {
  constructor(o) { super(); this.o = o; this.board = Board.random(); this.drag = null; }
  layout() {
    if (isWide()) {
      const sideW = Math.max(180, Math.min(240, Math.round(W * 0.34))), gap = 14, labelW = 18;
      const cs = Math.max(18, Math.min(34, Math.floor((W - sideW - gap - labelW - 16) / N), Math.floor((H - 46) / N)));
      const gridW = cs * N, totalW = labelW + gridW + gap + sideW;
      const leftX = Math.round((W - totalW) / 2);
      this.cs = cs;
      this.gx = leftX + labelW;
      this.gy = Math.round(24 + (H - 28 - gridW) / 2);
      this.side = { x: this.gx + gridW + gap, y: 28, w: sideW, h: H - 36 };
      const sx = this.side.x, bw = Math.floor((sideW - 8) / 2);
      const btnY = H - 46;
      this.btns = [
        { x: sx, y: btnY, w: bw, h: 34, label: 'SHUFFLE', s: bw < 94 ? 1 : 2, fn: () => { this.board = Board.random(); sfx('blip'); }, ...BLUE },
        { x: sx + bw + 8, y: btnY, w: sideW - bw - 8, h: 34, label: 'READY!', s: bw < 94 ? 1 : 2, fn: () => { sfx('sting'); this.o.done(this.board); } },
      ];
    } else {
      const labelW = 18;
      const cs = Math.max(16, Math.min(32, Math.floor((W - 34) / N), Math.floor((H - 166) / N)));
      const gridW = cs * N;
      this.cs = cs;
      this.gx = Math.round((W - (labelW + gridW)) / 2) + labelW;
      this.gy = Math.max(36, Math.round(36 + Math.max(0, (H - 166 - gridW) * 0.25)));
      this.side = null;
      const bw = Math.min(130, Math.floor((W - 32) / 2)), gap = Math.min(20, W - 20 - bw * 2);
      const bx0 = Math.round((W - (bw * 2 + gap)) / 2);
      this.btns = [
        { x: bx0, y: H - 44, w: bw, h: 34, label: 'SHUFFLE', fn: () => { this.board = Board.random(); sfx('blip'); }, ...BLUE },
        { x: bx0 + bw + gap, y: H - 44, w: bw, h: 34, label: 'READY!', fn: () => { sfx('sting'); this.o.done(this.board); } },
      ];
    }
  }
  cellAt(x, y) { const cx = Math.floor((x - this.gx) / this.cs), cy = Math.floor((y - this.gy) / this.cs); return cx >= 0 && cy >= 0 && cx < N && cy < N ? [cx, cy] : null; }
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
  back() { if (!this.o.net) go(new Title()); }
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
    const c = COMMANDERS[this.o.cmd], fac = this.o.fac || c.fac, { gx, gy, cs } = this;
    bg(this.t);
    R(0, 0, W, 20, PAL.ol); textC(this.o.title, W / 2, 7, PAL.yel);
    labels(gx, gy, cs);
    drawFleet(this.board, fac, gx, gy, cs, this.t);
    if (this.drag) { const s = this.drag.s; for (const [x, y] of shipCells(s)) { X.fillStyle = 'rgba(255,210,63,0.3)'; X.fillRect(gx + x * cs, gy + y * cs, cs, cs); } }
    if (this.side) {
      const s = this.side, cardH = Math.min(96, s.h - 102);
      panel(s.x, s.y, s.w, cardH, PAL.panel, FACTIONS[fac].C);
      put(portrait(this.o.cmd, 'h'), s.x + 8, s.y + 8);
      text(c.name, s.x + 54, s.y + 10, FACTIONS[fac].C);
      text('POWER: ' + c.power, s.x + 54, s.y + 21, PAL.yel);
      wrap(c.about, Math.max(18, Math.floor((s.w - 60) / 6))).forEach((l, i) => text(l, s.x + 54, s.y + 32 + i * 9, '#ffffff'));
      const hy = s.y + cardH + 12;
      wrap('DRAG A SHIP TO MOVE IT. TAP TO TURN IT.', Math.max(20, Math.floor((s.w - 4) / 6))).forEach((l, i) => text(l, s.x + 2, hy + i * 10, '#ffffff'));
      if (this.o.net) drawOppStrip(H - 64);
    } else {
      const y = gy + cs * N + 8;
      textC('DRAG A SHIP TO MOVE IT. TAP TO TURN IT.', W / 2, y, '#ffffff');
      const py = y + 14, ph = H - 50 - py;
      if (ph > 50) {
        const cw = Math.min(340, W - 12), cx = Math.round((W - cw) / 2);
        panel(cx, py, cw, ph - 4, PAL.panel, FACTIONS[fac].C);
        put(portrait(this.o.cmd, 'h'), cx + 6, py + 6);
        text(c.name, cx + 52, py + 8, FACTIONS[fac].C); text('POWER: ' + c.power, cx + 52, py + 19, PAL.yel);
        wrap(c.about, Math.max(24, Math.floor((cw - 60) / 6))).forEach((l, i) => text(l, cx + 52, py + 30 + i * 9, '#ffffff'));
      }
      if (this.o.net) drawOppStrip(H - 62);
    }
    this.drawBtns();
  }
}

/* ---------------------------------------------------------------- battle */
class Battle extends Screen {
  constructor(m) {
    super();
    this.m = m;
    this.sides = m.sides.map(s => ({ ...s, fac: s.fac || COMMANDERS[s.cmd].fac, view: new View(), charge: 0, shots: 0, hits: 0, fire: 0, turns: 0, ready: {} }));
    if (m.resume) m.resume.sides.forEach((r, i) => Object.assign(this.sides[i], { view: View.fromState(r.view), charge: r.charge, shots: r.shots, hits: r.hits, fire: r.fire, turns: r.turns, ready: r.ready }));
    this.turn = m.firstTurn ?? 0;
    this.me = m.mode === 'net' ? 0 : 0;
    this.mode = null; this.sel = null; this.salvo = []; this.showOwn = false;
    this.prompt = ''; this.lastLine = ''; this.phase = 'busy'; this.over = false;
    this.inbox = []; this.flash = null; this.menu = false;
    if (m.mode === 'net') {
      if (m.restore) { this.save = m.restore; for (const e of this.save.log) this.replay(e); this.note('BATTLE RESUMED!'); }
      else { this.save = { ...m.net, log: [], seas: m.seas, firstTurn: m.firstTurn, me: { cmd: m.sides[0].cmd, fac: this.sides[0].fac, board: JSON.parse(JSON.stringify(m.sides[0].board.toJSON())) }, them: { cmd: m.sides[1].cmd, fac: this.sides[1].fac, pid: m.net.themPid } }; saveNet(this.save); }
      Net.setHandler(msg => this.onNet(msg));
    }
    if (this.over) { setTimeout(() => this.finish(this.winner), 300); return; }
    this.run();
  }
  get A() { return this.sides[this.me]; }
  get D() { return this.sides[1 - this.me]; }
  say(s) { this.prompt = s; }
  note(s) { this.lastLine = s; this.prompt = ''; }
  turnLabel() {
    if (this.over) return 'OVER';
    if (this.phase === 'enemy') return 'THEIR TURN';
    if (this.phase === 'aim') return 'YOUR TURN';
    return '';
  }
  statusLine() {
    if (this.over) return 'BATTLE OVER';
    if (this.phase === 'aim') {
      if (this.mode === 'salvo') {
        const left = this.salvoNeed() - this.salvo.length;
        return left > 0 ? 'PICK ' + left + ' MORE' : 'SALVO READY';
      }
      if (this.mode === 'barrage') return this.sel ? 'BARRAGE READY' : 'PICK THE CENTRE';
      if (this.mode === 'ping') return this.sel ? 'PING READY' : 'PICK A 3X3';
      if (this.mode === 'ship') { const sp = this.special(); return this.sel ? (sp.turn ? 'TAP AGAIN TO TURN' : sp.name + ' READY') : sp.hint; }
      if (this.sel) return this.lastLine;
      return this.lastLine || 'PICK A SQUARE';
    }
    return this.lastLine || this.prompt || '';
  }
  statusColor() {
    const s = this.statusLine();
    if (s.startsWith('PICK') || s.endsWith('READY') || s.includes('AIMING')) return PAL.yel;
    return '#ffffff';
  }
  layout() {
    const menuBtn = { x: W - 58, y: 3, w: 52, h: 18, label: 'MENU', s: 1, fn: () => { this.menu = true; }, ...GREY };
    const fireBtn = (x, y, w) => ({
      x, y, w, h: 34, label: () => this.fireLabel(), hidden: () => !this.canFire(), on: () => this.canFire(), fn: () => this.fire(), s: w < 200 ? 1 : 2,
    });
    const powerBtn = (x, y, w) => ({
      x, y, w, h: 20, s: 1,
      label: () => this.powerMode() ? 'CANCEL' : 'POWER!',
      hidden: () => !this.powerShown(),
      on: () => this.powerShown(),
      fn: () => this.powerTap(), col: PAL.pink, hi: '#ffc0d0', lo: '#b03060',
    });
    // The firing ship's special shares the power row: full width, or the left half while POWER! shows.
    const powerAndSpecial = (x, y, w) => {
      const half = Math.floor((w - 4) / 2), me = this;
      const p = powerBtn(x + half + 4, y, w - half - 4);
      const sp = {
        x, y, h: 20, s: 1, get w() { return me.powerShown() ? half : w; },
        label: () => this.specialLabel(),
        hidden: () => this.over,
        on: () => this.mode === 'ship' || this.specialWait(this.A, this.firingShip()) === 0 && this.phase === 'aim',
        fn: () => this.specialTap(), col: '#5ee0d0', hi: '#c8fff6', lo: '#1f8f86',
      };
      return [p, sp];
    };
    const shipBtns = () => {
      const b = this.shipRow, aim = () => this.phase === 'aim';
      return [
        { x: b.x, y: b.y, w: 32, h: b.h, ghost: true, on: aim, fn: () => this.cycleShip(-1) },
        { x: b.x + b.w - 32, y: b.y, w: 32, h: b.h, ghost: true, on: aim, fn: () => this.cycleShip(1) },
        { x: b.x + 32, y: b.y, w: Math.max(0, b.w - 64), h: b.h, ghost: true, on: aim, fn: () => this.cycleShip(1) },
      ];
    };
    const viewBtns = () => {
      const t = this.fleetToggle, w = Math.floor(t.w / 2);
      return [
        { x: t.x, y: t.y, w, h: t.h, ghost: true, fn: () => { this.showOwn = false; } },
        { x: t.x + w, y: t.y, w: t.w - w, h: t.h, ghost: true, fn: () => { this.showOwn = true; } },
      ];
    };
    if (isWide()) {
      const sideW = Math.max(204, Math.min(256, Math.round(W * 0.36))), gap = 14, labelW = 18;
      const foot = 18;
      const cs = Math.max(18, Math.min(34, Math.floor((W - sideW - gap - labelW - 14) / N), Math.floor((H - 36 - foot) / N)));
      const gridW = cs * N, totalW = labelW + gridW + gap + sideW;
      const leftX = Math.round((W - totalW) / 2);
      this.wide = true;
      this.cs = cs;
      this.gx = leftX + labelW;
      const room = H - 36 - foot - gridW;
      this.gy = 36 + Math.max(0, Math.round(room / 2));
      const sx = this.gx + gridW + gap, sy = 30, sh = H - 36;
      this.side = { x: sx, y: sy, w: sideW, h: sh };
      const fireY = sy + sh - 40;
      const shipY = fireY - 28;
      const hullY = shipY - 12;
      const miniTop = sy + 88;
      const miniMax = Math.max(60, hullY - miniTop - 4);
      const miniCs = Math.max(6, Math.min(11, Math.floor(miniMax / N), Math.floor((sideW - 20) / N)));
      const miniW = miniCs * N;
      const miniX = sx + Math.round((sideW - miniW) / 2);
      const miniY = miniTop;
      const togW = Math.max(miniW, Math.min(sideW - 16, 84));
      this.miniBox = { x: miniX, y: miniY, w: miniW, h: miniW, cs: miniCs };
      this.fleetToggle = { x: sx + Math.round((sideW - togW) / 2), y: miniY - 12, w: togW, h: 12 };
      this.shipRow = { x: sx + 8, y: shipY, w: sideW - 16, h: 22 };
      this.anchors = {
        portrait: { x: sx + 6, y: sy + 6 },
        name: { x: sx + 52, y: sy + 8 },
        power: { x: sx + 52, y: sy + 20 },
        charge: { x: sx + 52, y: sy + 34 },
        hull: { x: sx + 8, y: hullY },
      };
      this.btns = [
        ...powerAndSpecial(sx + 6, sy + 50, sideW - 12),
        ...shipBtns(),
        ...viewBtns(),
        fireBtn(sx + 6, fireY, sideW - 12),
        menuBtn,
      ];
    } else {
      this.wide = false;
      this.side = null;
      const panelH = 108, fireH = 34, statusH = 16;
      this.py = H - (panelH + fireH + 12);
      const py = this.py, labelW = 18;
      const cs = Math.max(16, Math.min(32, Math.floor((W - 34) / N), Math.floor((py - 36 - statusH) / N)));
      const gridW = cs * N;
      this.cs = cs;
      this.gx = Math.round((W - (labelW + gridW)) / 2) + labelW;
      const extra = py - statusH - (36 + gridW);
      this.gy = 36 + Math.max(0, Math.round(extra * 0.35));
      const pw = Math.min(360, W - 8), px0 = Math.round((W - pw) / 2);
      this.panelBox = { x: px0, y: py, w: pw, h: panelH };
      const miniCs = 7, miniW = miniCs * N;
      const miniX = px0 + pw - miniW - 6, miniY = py + 16;
      this.miniBox = { x: miniX, y: miniY, w: miniW, h: miniW, cs: miniCs };
      this.fleetToggle = { x: miniX, y: py + 3, w: miniW, h: 12 };
      const left = px0 + 6, leftW = miniX - left - 6;
      this.shipRow = { x: left, y: py + 50, w: leftW, h: 22 };
      this.anchors = {
        portrait: { x: left, y: py + 6 },
        name: { x: left + 46, y: py + 8 },
        power: { x: left + 46, y: py + 20 },
        charge: { x: left + 46, y: py + 32 },
        hull: { x: px0 + 8, y: py + panelH - 10 },
      };
      const fireW = Math.min(320, W - 16);
      this.btns = [
        ...powerAndSpecial(left, py + 74, leftW),
        ...shipBtns(),
        ...viewBtns(),
        fireBtn(Math.round((W - fireW) / 2), H - fireH - 6, fireW),
        menuBtn,
      ];
    }
    const mx = Math.round(W / 2 - 80);
    this.lostBtns = [
      { x: Math.round(W / 2 - 90), y: H / 2 + 6, w: 180, h: 32, label: 'RECONNECT', fn: () => { this.over = true; this.lost = false; openNet(); } },
      { x: Math.round(W / 2 - 60), y: H / 2 + 46, w: 120, h: 26, label: 'QUIT', fn: () => { this.lost = false; this.quit(); }, ...GREY },
    ];
    this.menuBtns = [
      { x: mx, y: H / 2 - 68, w: 160, h: 28, label: 'RESUME', fn: () => { this.menu = false; } },
      { x: mx, y: H / 2 - 34, w: 160, h: 28, label: 'SETTINGS', fn: () => { const me = this; go(new Settings(() => { screen = me; me.layout(); })); this.menu = false; }, ...BLUE },
      { x: mx, y: H / 2, w: 160, h: 28, label: 'HOW TO PLAY', fn: () => { const me = this; go(new HowTo(() => { screen = me; me.layout(); })); this.menu = false; }, ...BLUE },
      { x: mx, y: H / 2 + 34, w: 160, h: 28, label: this.m.mode === 'net' ? 'LEAVE BATTLE' : 'SAVE AND QUIT', fn: () => { if (this.m.mode === 'net') this.quit(); else { this.over = true; go(new Title()); } }, ...GREY },
    ];
  }
  quit() { this.over = true; if (this.m.mode === 'net') { clearNet(); Net.send({ t: 'bye' }); Net.leave(); } else clearSolo(); go(new Title()); }
  back() { if (this.lost) return; this.menu = !this.menu; }
  snapshot() {
    return { v: 1, at: Date.now(), mode: this.m.mode, mission: this.m.mission, seas: this.m.seas, turn: this.turn,
      sides: this.sides.map(s => ({ cmd: s.cmd, name: s.name, ai: s.ai || null, fac: s.fac, board: s.board.state(), view: s.view.state(),
        charge: s.charge, shots: s.shots, hits: s.hits, fire: s.fire, turns: s.turns, ready: s.ready })) };
  }
  afloat(side) { return side.board.afloat(); }
  firingShip() { const a = this.afloat(this.A); if (!a.length) return 'battleship'; this.A.fire = Math.min(this.A.fire, a.length - 1); return a[this.A.fire].type; }
  cycleShip(d) { const a = this.afloat(this.A); this.A.fire = (this.A.fire + d + a.length) % a.length; if (this.mode === 'ship') { this.mode = null; this.sel = null; } }
  /* ----- ship specials: one per ship, recharging over the owner's own turns, gone when the ship sinks ----- */
  special(type = this.firingShip()) { return SPECIALS[type]; }
  specialWait(side, type) { return Math.max(0, (side.ready[type] ?? 1) - side.turns); }
  specialLabel() {
    if (this.mode === 'ship') return 'CANCEL';
    const type = this.firingShip(), w = this.specialWait(this.A, type);
    return SPECIALS[type].name + (w ? ' (' + w + ')' : '');
  }
  specialTap() {
    if (this.mode === 'ship') { this.mode = null; return; }
    if (this.phase !== 'aim' || this.specialWait(this.A, this.firingShip())) return;
    const keep = this.sel && this.A.view.canShoot(...this.sel) ? this.sel : null;
    this.mode = 'ship'; this.salvo = []; this.sel = keep; this.dir = 0; this.showOwn = false;
  }
  powerMode() { return !!this.mode && this.mode !== 'ship'; }
  powerShown() { return this.phase === 'aim' && (this.A.charge >= MAXC || this.powerMode()); }
  // Squares the special in hand would fire at, leaving out any already shot.
  specialAim() {
    if (!this.sel) return [];
    const v = this.A.view;
    return specialCells(this.special().id, ...this.sel, this.dir).filter(([x, y]) => v.canShoot(x, y));
  }
  canFire() {
    if (this.phase !== 'aim' || this.showOwn) return false;
    if (this.mode === 'salvo') return this.salvo.length >= this.salvoNeed();
    if (this.mode === 'ship') return this.specialAim().length > 0;
    return !!this.sel;
  }
  fireLabel() {
    if (this.phase !== 'aim') return this.over ? 'BATTLE OVER' : 'ENEMY TURN';
    const at = this.sel ? cellName(...this.sel) : '';
    if (this.mode === 'salvo') { const left = this.salvoNeed() - this.salvo.length; return left > 0 ? 'PICK ' + left + ' MORE' : 'FIRE SALVO!'; }
    if (this.mode === 'barrage') return this.sel ? 'BARRAGE ' + at + '!' : 'PICK CENTRE';
    if (this.mode === 'ping') return this.sel ? 'PING ' + at : 'PICK AREA';
    if (this.mode === 'ship') return this.sel ? this.special().name + '!' : 'PICK A SQUARE';
    return this.sel ? 'FIRE AT ' + at + '!' : 'PICK A SQUARE';
  }
  // Full Salvo fires three shots: all three must be picked (fewer only if fewer squares are left).
  salvoNeed() { return Math.min(3, this.A.view.unknownLeft()); }
  powerTap() {
    if (this.powerMode()) { this.mode = null; this.salvo = []; return; }
    const id = COMMANDERS[this.A.cmd].powerId;
    if (id === 'patch') return this.doPatch(this.me);
    const keep = this.sel && this.A.view.canShoot(...this.sel) ? this.sel : null;
    this.mode = id; this.salvo = id === 'salvo' && keep ? [keep] : []; this.sel = id === 'salvo' ? null : keep; this.showOwn = false;
  }
  tapAt(x, y) {
    if (this.menu) return;
    // mini fleet toggles the big grid
    if (inside(this.miniBox, x, y)) { this.showOwn = !this.showOwn; sfx('blip'); return; }
    if (this.phase !== 'aim' || this.showOwn) { if (this.showOwn && this.phase === 'aim') { this.showOwn = false; } return; }
    const cx = Math.floor((x - this.gx) / this.cs), cy = Math.floor((y - this.gy) / this.cs);
    if (cx < 0 || cy < 0 || cx >= N || cy >= N) return;
    const v = this.A.view;
    if (this.mode === 'salvo') {
      if (!v.canShoot(cx, cy)) return sfx('bad');
      const i = this.salvo.findIndex(c => c[0] === cx && c[1] === cy);
      if (i >= 0) this.salvo.splice(i, 1); else if (this.salvo.length < 3) this.salvo.push([cx, cy]);
      sfx('tap'); return;
    }
    if (this.mode === 'ping') { this.sel = [Math.max(1, Math.min(N - 2, cx)), Math.max(1, Math.min(N - 2, cy))]; sfx('tap'); return; }
    if (this.mode === 'ship') {
      const sp = this.special(), same = this.sel && this.sel[0] === cx && this.sel[1] === cy;
      if (same && sp.turn) { this.dir = (this.dir + 1) % sp.turn; sfx('blip'); return; }
      if (same) { this.fire(); return; }
      // Air strikes and torpedoes may start on a square already shot, as long as they reach new water.
      const prev = this.sel; this.sel = [cx, cy];
      if (!(sp.turn ? this.specialAim().length : v.canShoot(cx, cy))) { this.sel = prev; return sfx('bad'); }
      sfx('tap'); return;
    }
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
    else if (this.mode === 'ship') a = { cells: this.specialAim(), ship, special: this.special().id };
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
      if (this.m.mode !== 'net') store.set(SOLOSAVE, this.snapshot());
      const s = this.sides[this.turn];
      if (s.ai) await this.aiTurn(this.turn);
      else if (s.remote) await this.remoteTurn();
      else {
        this.me = this.turn; this.showOwn = false; this.phase = 'aim'; this.prompt = '';
        const a = await new Promise(r => this.resolveAct = r);
        this.resolveAct = null;
        await this.doFire(this.turn, a);
      }
      if (this.over) break;
      if (this.bonus) { this.bonus = false; continue; } // Chase hit: same side fires again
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
    if (!a) {
      const ready = A.board.afloat().filter(s => !this.specialWait(A, s.type)).map(s => ({ type: s.type, id: SPECIALS[s.type].id }));
      const sp = pickSpecial(A.view, A.ai, ready);
      if (sp) a = { cells: sp.cells, ship: sp.type, special: sp.id };
    }
    if (!a) { const c = pickShot(A.view, A.ai); a = { cells: [c] }; }
    if (!a.ship) { const ships = A.board.afloat(); a.ship = ships[Math.floor(Math.random() * ships.length)].type; }
    await this.doFire(i, a);
  }
  async remoteTurn() {
    const R1 = this.sides[1], L = this.sides[0];
    this.phase = 'enemy'; this.showOwn = true;
    this.say(COMMANDERS[R1.cmd].short + ' IS AIMING...');
    for (;;) {
      const m = await this.next();
      if (m.t === 'patch') { this.log({ by: this.pidOf(1), k: 'patch', x: m.x, y: m.y }); R1.charge = 0; await this.playPower(R1.cmd); L.view.unhit(m.x, m.y); this.note(COMMANDERS[R1.cmd].short + ' PATCHED A HIT!'); }
      else if (m.t === 'ping') { R1.charge = 0; await this.playPower(R1.cmd); const any = L.board.anyShipIn(...m.at); this.log({ by: this.pidOf(1), k: 'ping', at: m.at, any }); R1.view.ping(...m.at, any); Net.send({ t: 'pingres', any }); }
      else if (m.t === 'act') { const res = L.board.resolve(m.a.cells, m.a.special); Net.send({ t: 'res', res }); await this.doFire(1, m.a, res); return; }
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
  logFire(i, a, res) { if (this.m.mode !== 'net' || !this.save) return; this.log({ by: this.pidOf(i), k: 'fire', cells: a.cells, ship: a.ship, power: a.power || null, special: a.special || null, res }); }
  // Re-apply one logged action without any scenes. Our own board re-resolves the other phone's shots.
  replay(e) {
    const i = e.by === this.save.pid ? 0 : 1, A = this.sides[i], D = this.sides[1 - i];
    if (e.k === 'fire') {
      const res = i === 1 ? D.board.resolve(e.cells, e.special) : e.res;
      if (e.power) A.charge = 0;
      this.account(i, e, res);
      this.turn = this.bonus ? i : 1 - i; this.bonus = false;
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
    if (r) { D.view.unhit(r.x, r.y); this.note(i === this.me || this.m.mode === 'pnp' ? 'REPAIRED YOUR ' + TYPE[r.type].name + '!' : COMMANDERS[A.cmd].short + ' PATCHED A HIT!'); if (A.remote === undefined && this.m.mode === 'net') { this.log({ by: this.pidOf(i), k: 'patch', x: r.x, y: r.y }); Net.send({ t: 'patch', x: r.x, y: r.y }); } }
    else this.note('NOTHING TO REPAIR.');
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
    this.note(i === this.me ? (any ? 'CONTACT NEAR ' + cellName(...at) + '!' : 'ALL CLEAR AROUND ' + cellName(...at) + '.') : COMMANDERS[A.cmd].short + ' PINGED NEAR ' + cellName(...at) + '.');
    if (!A.ai) this.phase = 'aim';
  }
  async doFire(i, a, res) {
    const A = this.sides[i], D = this.sides[1 - i];
    this.phase = 'busy';
    if (res) this.logFire(i, a, res); // the other phone's shot, already resolved on our board
    if (a.power) { A.charge = 0; await this.playPower(A.cmd); }
    const viewer0 = this.m.mode === 'pnp' ? i : 0;
    if (a.special && settings.scenes !== 'off') await playScene(specialScene(A.cmd, a.ship, SPECIAL_BY_ID[a.special].name, i === viewer0, settings.speed, A.fac));
    if (!res) { res = D.remote ? (await this.ask({ t: 'act', a })).res : D.board.resolve(a.cells, a.special); this.logFire(i, a, res); }
    const { hits, sunk } = this.account(i, a, res);
    // cutscene, seen by whoever is holding the phone
    const viewer = this.m.mode === 'pnp' ? i : 0;
    const showScene = res.results.some(r => !r.again) && (settings.scenes === 'all' || (settings.scenes === 'hits' && hits));
    if (showScene) {
      await playScene(battleScene({ atk: { cmd: A.cmd, type: a.ship, fac: A.fac }, def: { cmd: D.cmd, known: (1 - i) === viewer, fac: D.fac }, defLeft: 5 - A.view.sunk.length, results: res.results.filter(r => !r.again),
        damage: A.view.damageByType(),
        backdrops: [this.m.seas[i] || 'day', this.m.seas[1 - i] || 'day'], speed: settings.speed, cellName: a.special && a.special !== 'range' && a.special !== 'chase' ? SPECIAL_BY_ID[a.special].name : a.cells.length === 1 ? cellName(...a.cells[0]) : '' }));
    } else {
      sfx(sunk.length ? 'sink' : hits ? 'boom' : 'splash'); if (hits) buzz(40);
      this.flash = { cells: a.cells, t: 0, own: i !== viewer };
      await wait(600);
    }
    const who = i === viewer ? 'YOU' : COMMANDERS[A.cmd].short;
    const at = res.results.map(r => cellName(r.x, r.y)).join(' ');
    this.note(sunk.length ? who + (i === viewer ? ' SANK THEIR ' : ' SANK YOUR ') + TYPE[sunk[0].sunk.type].name + '!' : hits ? who + ' HIT AT ' + at + '!' : who + ' MISSED AT ' + at + '.');
    const rf = res.results.find(r => r.range);
    if (rf && i === viewer) this.note(rf.range === 9 ? 'NO SHIP WITHIN 3 OF ' + cellName(rf.x, rf.y) + '.' : 'SHIP ' + rf.range + ' SQUARE' + (rf.range > 1 ? 'S' : '') + ' FROM ' + cellName(rf.x, rf.y) + '!');
    if (a.special === 'torp' && !hits && i === viewer) this.note('TORPEDO RAN CLEAR.');
    if (this.bonus) { this.note((i === viewer ? 'CHASE! FIRE AGAIN!' : COMMANDERS[A.cmd].short + ' GIVES CHASE!')); sfx('power'); }
    if (res.lost) { this.over = true; await wait(700); this.finish(i); }
  }
  // Book-keeping shared by live shots and rejoin replays, so both phones end up with the same state.
  account(i, a, res) {
    const A = this.sides[i], D = this.sides[1 - i];
    A.view.apply(res.results);
    const hits = res.results.filter(r => r.hit).length, sunk = res.results.filter(r => r.sunk);
    A.shots += res.results.length; A.hits += hits; // a torpedo only counts the squares it reached
    D.charge = Math.min(MAXC, D.charge + hits + sunk.length);
    if (a.special) A.ready[a.ship] = A.turns + 1 + SPECIAL_BY_ID[a.special].recharge;
    A.turns++;
    this.bonus = a.special === 'chase' && hits > 0 && !res.lost;
    this.lastShot = { i, a, res };
    return { hits, sunk };
  }
  statText(i) { const s = this.sides[i]; return [['TURNS', s.turns], ['SHOTS', s.shots], ['ACCURACY', s.shots ? Math.round(s.hits / s.shots * 100) + '%' : '-'], ['SHIPS LEFT', s.board.afloat().length + '/5']]; }
  // XP and records for the phone's own player. Pass and play has two players on one phone, so it gives none.
  reward(won, extra = 0) {
    if (this.m.mode === 'pnp') return null;
    const me = this.sides[0], lvl = this.sides[1].ai;
    const r = progress.rec;
    if (won) { r.wins++; if (r.best == null || me.turns < r.best) { r.best = me.turns; this.newBest = true; } } else r.losses++;
    r.sunk += me.view.sunk.length;
    const base = won ? Math.round(100 * ({ cadet: 1, officer: 1.5, admiral: 2 }[lvl] || 1.5)) : 30;
    return award(base + me.view.sunk.length * 10 + extra);
  }
  async finish(winner) {
    const m = this.m;
    const local = m.mode === 'pnp' ? winner : 0;
    const won = m.mode === 'pnp' ? true : winner === 0;
    sfx(won ? 'win' : 'lose');
    if (m.mode !== 'net') clearSolo();
    if (m.mode === 'campaign') {
      const ms = MISSIONS[m.mission];
      let st = 0, newStars = 0;
      if (won) { st = starsFor(this.sides[0].turns, m.mission); newStars = Math.max(0, st - (progress.stars[m.mission] || 0)); progress.stars[m.mission] = Math.max(progress.stars[m.mission] || 0, st); store.set('progress', progress); }
      const reward = this.reward(won, newStars * 50);
      if (won) await talk(ms.outro);
      const next = m.mission + 1 < MISSIONS.length;
      go(new Result({ title: won ? 'VICTORY!' : 'DEFEAT', win: won, cmd: 'marlow', fac: this.sides[0].fac, stars: won ? st : 0, stats: this.statText(0), reward, best: this.newBest, par: PARS[m.mission],
        primary: won && next ? ['NEXT MISSION', () => startMission(m.mission + 1)] : ['TRY AGAIN', () => startMission(m.mission)],
        back: () => go(new Campaign()), backLabel: 'MAP', reveal: this.sides[1], view: this.sides[0].view }));
      return;
    }
    if (m.mode === 'pnp') {
      go(new Result({ title: this.sides[winner].name + ' WINS!', win: true, cmd: this.sides[winner].cmd, stats: this.statText(winner),
        primary: ['REMATCH', () => go(new PnpSetup())], back: () => go(new Title()) }));
      return;
    }
    const reward = this.reward(won);
    if (m.mode === 'net') {
      clearNet();
      go(new Result({ title: won ? 'VICTORY!' : 'DEFEAT', win: won, cmd: this.sides[0].cmd, fac: this.sides[0].fac, stats: this.statText(0), reward, best: this.newBest,
        primary: ['REMATCH', () => netRematch()], back: () => { Net.send({ t: 'bye' }); Net.leave(); go(new Title()); }, backLabel: 'LEAVE' }));
      return;
    }
    go(new Result({ title: won ? 'VICTORY!' : 'DEFEAT', win: won, cmd: this.sides[0].cmd, fac: this.sides[0].fac, stats: this.statText(0), reward, best: this.newBest,
      primary: ['REMATCH', () => go(new Placement({ cmd: this.sides[0].cmd, fac: this.sides[0].fac, title: 'DEPLOY YOUR FLEET', done: board => go(new Battle({ ...m,
        sides: [{ ...m.sides[0], board }, { ...m.sides[1], board: Board.random() }] })) }))],
      back: () => go(new Title()), reveal: this.sides[1], view: this.sides[0].view }));
  }

  update(dt) {
    super.update(dt);
    if (this.flash) { this.flash.t += dt; if (this.flash.t > 0.8) this.flash = null; }
    if (this.pingFx) { this.pingFx.t += dt; if (this.pingFx.t > 1.5) this.pingFx = null; }
  }
  drawCharge(x, y, charge) {
    for (let i = 0; i < MAXC; i++) {
      const full = i < charge, glow = charge >= MAXC && Math.floor(this.t * 6) % 2;
      R(x + i * 11, y, 9, 10, PAL.ol);
      R(x + 1 + i * 11, y + 1, 7, 8, full ? (glow ? '#fff' : PAL.yel) : PAL.ink);
      if (full) R(x + 1 + i * 11, y + 1, 7, 1, PAL.yelL);
    }
    text(charge + '/' + MAXC, x + MAXC * 11 + 2, y + 2, charge >= MAXC ? PAL.yel : PAL.soft);
  }
  drawShipRow() {
    const b = this.shipRow;
    if (!b) return;
    const name = TYPE[this.firingShip()].name;
    R(b.x, b.y, b.w, b.h, PAL.ol);
    R(b.x + 1, b.y + 1, b.w - 2, b.h - 2, PAL.panelD);
    const ty = b.y + Math.round((b.h - 7) / 2);
    text('<', b.x + 8, ty, PAL.yel);
    text('>', b.x + b.w - 14, ty, PAL.yel);
    textC(name, b.x + b.w / 2, ty, '#ffffff');
  }
  drawFleetToggle() {
    const t = this.fleetToggle;
    if (!t) return;
    const mid = t.x + Math.floor(t.w / 2);
    text('ENEMY', t.x + 2, t.y + 1, this.showOwn ? PAL.soft : PAL.yel);
    text('MINE', mid + 2, t.y + 1, this.showOwn ? PAL.yel : PAL.soft);
    const mark = this.showOwn ? 'MINE' : 'ENEMY';
    R((this.showOwn ? mid : t.x) + 2, t.y + 9, tw(mark), 1, PAL.yel);
  }
  drawHulls(x, y, fac) {
    text('THEIRS', x, y, PAL.soft);
    let cx = x + tw('THEIRS') + 4;
    const sunk = this.A.view.sunk.map(s => s.type);
    const col = FACTIONS[fac].C;
    for (const ty of TYPES) {
      const gone = sunk.includes(ty.id);
      const w = ty.len * 3 + 2;
      R(cx, y, w, 7, PAL.ol);
      R(cx + 1, y + 1, w - 2, 5, gone ? PAL.greyD : col);
      if (gone) line(cx, y + 6, cx + w - 1, y, PAL.red);
      cx += w + 2;
    }
  }
  draw() {
    const t = this.t, A = this.A, D = this.D, af = A.fac, df = D.fac;
    const { gx, gy, cs } = this, own = this.showOwn;
    bg(t);
    R(0, 0, W, 24, PAL.ol); R(0, 23, W, 1, FACTIONS[df].C);
    R(6, 6, 2, 13, PAL.greyL); R(8, 6, 9, 7, FACTIONS[df].C); R(8, 10, 9, 3, FACTIONS[df].c);
    const opp = COMMANDERS[D.cmd];
    const turn = this.turnLabel();
    const turnW = turn ? tw(turn) : 0;
    const turnX = W - 66 - turnW;
    const full = 'VS ' + opp.name;
    text(tw(full) <= turnX - 28 ? full : opp.short, 22, 9, '#ffffff');
    if (turn) text(turn, turnX, 9, this.phase === 'aim' && !this.over ? PAL.yel : '#ffffff');
    labels(gx, gy, cs);
    if (own) drawFleet(A.board, af, gx, gy, cs, t); else drawView(A.view, df, gx, gy, cs, t, this.sel);
    if (!own && this.phase === 'aim') {
      if (this.mode === 'salvo') for (const [x, y] of this.salvo) reticle(gx, gy, cs, x, y, t, PAL.orng);
      if (this.sel) {
        if (this.mode === 'barrage') for (const [x, y] of plus(...this.sel)) { X.fillStyle = 'rgba(255,90,90,0.4)'; X.fillRect(gx + x * cs, gy + y * cs, cs, cs); }
        if (this.mode === 'ship') { const aim = this.specialAim(); X.fillStyle = 'rgba(94,224,208,0.4)'; for (const [x, y] of aim) X.fillRect(gx + x * cs, gy + y * cs, cs, cs); if (this.special().id === 'torp') for (let k = 1; k < aim.length; k++) R(gx + aim[k][0] * cs + cs / 2 - 1, gy + aim[k][1] * cs + cs / 2 - 1, 3, 3, '#c8fff6'); }
        if (this.mode === 'ping') { X.fillStyle = 'rgba(226,160,255,0.35)'; X.fillRect(gx + (this.sel[0] - 1) * cs, gy + (this.sel[1] - 1) * cs, cs * 3, cs * 3); }
        reticle(gx, gy, cs, this.sel[0], this.sel[1], t);
      }
    }
    if (this.phase === 'enemy' && own) {
      const x = Math.floor((Math.sin(t * 1.3) * 0.5 + 0.5) * 9.99), y = Math.floor((Math.cos(t * 0.9) * 0.5 + 0.5) * 9.99);
      reticle(gx, gy, cs, x, y, t, PAL.red);
    }
    if (this.flash && (this.flash.own === own)) for (const [x, y] of this.flash.cells) { if (Math.floor(this.flash.t * 10) % 2) { X.fillStyle = 'rgba(255,255,255,0.7)'; X.fillRect(gx + x * cs, gy + y * cs, cs, cs); } }
    if (this.pingFx && !own && this.pingFx.i === this.me) sonarRings(gx + this.pingFx.at[0] * cs + cs / 2, gy + this.pingFx.at[1] * cs + cs / 2, this.pingFx.t, '#e2a0ff');
    const status = this.statusLine();
    if (status) {
      const max = Math.max(8, Math.floor((cs * N) / 6));
      text(wrap(status, max)[0], gx, gy + cs * N + 6, this.statusColor());
    }
    const c = COMMANDERS[A.cmd], f = FACTIONS[af], a = this.anchors, mb = this.miniBox;
    const box = this.wide ? this.side : this.panelBox;
    panel(box.x, box.y, box.w, box.h, PAL.panel, f.C);
    put(portrait(A.cmd, 'n'), a.portrait.x, a.portrait.y);
    text(c.short, a.name.x, a.name.y, f.C);
    text(c.power, a.power.x, a.power.y, PAL.yel);
    this.drawCharge(a.charge.x, a.charge.y, A.charge);
    this.drawFleetToggle();
    drawFleet(A.board, af, mb.x, mb.y, mb.cs, t, true);
    if (own) { R(mb.x - 1, mb.y - 1, mb.w + 2, 1, PAL.yel); R(mb.x - 1, mb.y + mb.h, mb.w + 2, 1, PAL.yel); }
    this.drawHulls(a.hull.x, a.hull.y, df);
    this.drawShipRow();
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
      textC('PAUSED', W / 2, H / 2 - 100, PAL.yel, 3, PAL.ol);
      for (const b of this.menuBtns) button(b, b.label, { col: b.col, hi: b.hi, lo: b.lo, ink: b.ink });
    }
  }
}

/* ---------------------------------------------------------------- result */
class Result extends Screen {
  constructor(o) { super(); this.o = o; if (o.reward?.unlocked.length) setTimeout(() => sfx('sting'), 900); }
  // XP earned, rank progress, and anything newly unlocked. Returns the height used.
  rewardLines() {
    const r = this.o.reward, lines = [];
    if (!r) return lines;
    if (this.o.best) lines.push(['NEW BEST: ' + this.o.stats[0][1] + ' TURNS', PAL.yel]);
    if (r.after > r.before) lines.push(['PROMOTED TO ' + RANKS[r.after][0] + '!', '#7dff8a']);
    for (const p of r.unlocked) lines.push(['NEW FLEET PAINT: ' + p.name, PAL.pink]);
    return lines;
  }
  rewardH() { const n = this.rewardLines().length; return this.o.reward ? 30 + (n ? 4 + n * 10 : 0) : 0; }
  drawReward(x, y, w) {
    const r = this.o.reward;
    if (!r) return 0;
    const lines = this.rewardLines(), h = this.rewardH();
    panel(x, y, w, h, PAL.panel, PAL.yel);
    text('+' + r.xp + ' XP', x + 8, y + 6, PAL.yel);
    rankBar(x + 8, y + 15, w - 16);
    lines.forEach(([l, c], i) => text(l, x + 8, y + 31 + i * 10, Math.floor(this.t * 3) % 2 && i === lines.length - 1 && r.unlocked.length ? '#ffffff' : c));
    return h + 6;
  }
  layout() {
    this.btns = [];
    if (isWide()) {
      const hasBack = true;
      if (this.o.primary) {
        this.btns.push({ x: Math.round(W / 2) + 8, y: H - 48, w: 180, h: 34, label: this.o.primary[0], fn: this.o.primary[1] });
        if (hasBack) this.btns.push({ x: Math.round(W / 2) - 138, y: H - 44, w: 130, h: 28, label: this.o.backLabel || 'MENU', fn: this.o.back, ...GREY });
      } else {
        this.btns.push({ x: Math.round((W - 140) / 2), y: H - 44, w: 140, h: 28, label: this.o.backLabel || 'MENU', fn: this.o.back, ...GREY });
      }
    } else {
      if (this.o.primary) this.btns.push({ x: Math.round((W - 200) / 2), y: H - 84, w: 200, h: 34, label: this.o.primary[0], fn: this.o.primary[1] });
      this.btns.push({ x: Math.round((W - 120) / 2), y: H - 42, w: 120, h: 28, label: this.o.backLabel || 'MENU', fn: this.o.back, ...GREY });
    }
  }
  draw() {
    const o = this.o, t = this.t, f = FACTIONS[o.fac || COMMANDERS[o.cmd].fac], rayR = Math.ceil(Math.hypot(W, H));
    R(0, 0, W, H, o.win ? f.c : '#2a1830');
    const rcx = Math.round(W / 2), rcy = Math.round(H * 0.32);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + t * 0.3; poly([[rcx, rcy], [rcx + Math.cos(a) * rayR, rcy + Math.sin(a) * rayR], [rcx + Math.cos(a + 0.18) * rayR, rcy + Math.sin(a + 0.18) * rayR]], o.win ? f.C : '#3a2240'); }
    const s = tw(o.title, 3) > W - 10 ? 2 : 3;
    textC(o.title, W / 2, isWide() ? 18 : 24, o.win ? PAL.yel : '#ff8a9a', s, PAL.ol, PAL.ol);
    if (isWide()) {
      const hasReveal = !!o.reveal;
      const bodyY = Math.round(Math.max(58, (H - 180) / 2));
      put(portrait(o.cmd, o.win ? 'h' : 's'), rcx - 20, bodyY);
      if (o.stars !== undefined) stars(o.stars, rcx - 22, bodyY + 48, 2);
      const stW = 190, stY = bodyY + 70, stH = 10 + o.stats.length * 11;
      const stX = hasReveal ? rcx - stW - 14 : Math.round((W - stW) / 2);
      panel(stX, stY, stW, stH, PAL.panel, f.C);
      o.stats.forEach(([k, v], i) => { text(k, stX + 10, stY + 6 + i * 11, PAL.soft); text(String(v), stX + stW - 10 - tw(String(v)), stY + 6 + i * 11, '#ffffff'); });
      // under the stats when there is room, otherwise above them beside the portrait
      if (stY + stH + 6 + this.rewardH() < H - 50) this.drawReward(stX, stY + stH + 6, stW);
      else this.drawReward(stX, Math.max(44, stY - this.rewardH() - 6), stW);
      if (hasReveal) {
        const cs = H >= 340 ? 10 : 8, ox = rcx + 22, oy = bodyY + 56;
        text('THEIR FLEET', ox, oy - 11, '#ffffff', 1, PAL.ol);
        drawFleet(o.reveal.board, o.reveal.fac, ox, oy, cs, t, true);
      }
    } else {
      put(portrait(o.cmd, o.win ? 'h' : 's'), rcx - 20, 90);
      if (o.stars !== undefined) stars(o.stars, rcx - 22, 140, 2);
      const y = 162, pw = Math.min(220, W - 40), px0 = Math.round((W - pw) / 2), stH = 10 + o.stats.length * 11;
      panel(px0, y, pw, stH, PAL.panel, f.C);
      o.stats.forEach(([k, v], i) => { text(k, px0 + 10, y + 6 + i * 11, PAL.soft); text(String(v), px0 + pw - 10 - tw(String(v)), y + 6 + i * 11, '#ffffff'); });
      const rh = this.drawReward(px0, y + stH + 6, pw);
      if (o.reveal && H > 400) { // what the enemy fleet looked like
        const cs = W >= 320 ? 11 : 9, ox = Math.round(rcx - cs * N / 2), oy = y + stH + 6 + rh + 14;
        if (oy + cs * N + 8 < H - 90) { text('THEIR FLEET', ox, oy - 11, '#ffffff', 1, PAL.ol); drawFleet(o.reveal.board, o.reveal.fac, ox, oy, cs, t, true); }
      }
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
    sides: [{ cmd: s.me.cmd, board: Board.from(s.me.board), name: 'YOU', fac: s.me.fac }, { cmd: s.them.cmd, remote: true, board: new Board(), name: COMMANDERS[s.them.cmd].short, fac: s.them.fac }] }));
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
    go(new Placement({ cmd, fac: myFac(cmd), net: true, title: 'DEPLOY YOUR FLEET', done: board => {
      go(new NetWait(cmd, board));
    } }));
  }));
}
function netRematch() { Net.send({ t: 'rematch' }); netSetup(); }
class NetPick extends Quick {
  constructor(done) { super(); this.done = done; this.me = store.get('netcmd', 0); }
  layout() {
    const cw = Math.min(300, W - 68), x0 = Math.round((W - cw) / 2), y0 = Math.round(Math.max(70, H * 0.25));
    this.meCard = { x: x0, y: y0, w: cw };
    this.btns = [
      { x: x0 - 28, y: y0 + 17, w: 24, h: 24, label: '<', fn: () => this.me = cycler(CMD_LIST, this.me, -1), ...GREY },
      { x: x0 + cw + 4, y: y0 + 17, w: 24, h: 24, label: '>', fn: () => this.me = cycler(CMD_LIST, this.me, 1), ...GREY },
      { x: Math.round((W - 200) / 2), y: H - 82, w: 200, h: 34, label: 'CHOOSE', fn: () => { store.set('netcmd', this.me); this.done(CMD_LIST[this.me]); } },
      { x: Math.round((W - 120) / 2), y: H - 40, w: 120, h: 26, label: 'LEAVE', fn: () => { Net.send({ t: 'bye' }); Net.leave(); go(new Title()); }, ...GREY },
    ];
  }
  draw() {
    bg(this.t); textC('CONNECTED!', W / 2, 16, PAL.yel, 2, PAL.ol); textC('PICK YOUR COMMANDER', W / 2, 40, '#ffffff');
    this.cmdRow(this.meCard.x, this.meCard.y, this.meCard.w, 'YOU', CMD_LIST[this.me]);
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
    Net.send({ t: 'ready', cmd: this.cmd, pid: this.pid, fac: myFac(this.cmd) });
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
      sides: [{ cmd: this.cmd, board: this.board, name: 'YOU', fac: myFac(this.cmd) }, { cmd: this.them.cmd, remote: true, board: new Board(), name: COMMANDERS[this.them.cmd].short, fac: FACTIONS[this.them.fac] ? this.them.fac : undefined }] })), 900);
  }
  draw() {
    bg(this.t);
    const both = this.started || !!this.them;
    const cy = Math.round(H * 0.28), gap = isWide() ? 24 : 8, cw = 104;
    const lx = Math.round(W / 2 - gap / 2 - cw), rx = Math.round(W / 2 + gap / 2);
    textC(both ? 'BOTH FLEETS READY!' : 'FLEET READY', W / 2, Math.max(18, cy - 50), PAL.yel, 2, PAL.ol);
    const card = (x, label, cmd, ready, sub) => {
      const f = cmd ? FACTIONS[COMMANDERS[cmd].fac] : null;
      panel(x, cy, cw, 108, PAL.panel, f ? f.C : PAL.panelL);
      textC(label, x + 52, cy + 8, PAL.soft);
      if (cmd) put(portrait(cmd, ready ? 'h' : 'n'), x + 32, cy + 20);
      else { R(x + 32, cy + 20, 40, 40, PAL.ink); textC('?', x + 52, cy + 34, PAL.soft, 2); }
      textC(cmd ? COMMANDERS[cmd].short : '???', x + 52, cy + 66, f ? f.C : '#ffffff');
      textC(ready ? 'READY!' : sub, x + 52, cy + 80, ready ? '#7dff8a' : PAL.soft);
      if (ready) { const k = Math.floor(this.t * 4) % 2; R(x + 20, cy + 92, 64, 2, k ? '#7dff8a' : '#3fae4a'); }
    };
    card(lx, 'YOU', this.cmd, true, '');
    const theirCmd = this.them?.cmd || opp.cmd;
    card(rx, 'OPPONENT', theirCmd, both, opp.status === 'deploy' ? 'DEPLOYING' : 'PICKING');
    const dots = '...'.slice(0, Math.floor(this.t * 2) % 4);
    textC(both ? 'BATTLE STATIONS' + dots : 'WAITING FOR THE OTHER PHONE' + dots, W / 2, cy + 124, '#ffffff');
  }
}

/* ---------------------------------------------------------------- start */
resize();
go(new Title());
if (Net.invited) { openNet(); Net.accept(); }
requestAnimationFrame(frame);
if (new URLSearchParams(location.search).has('demo')) window.__bs = { go, Battle, Board, loadNet, store, playScene, battleScene, powerScene, talk, MISSIONS, startMission, settings, get screen() { return screen; } };
