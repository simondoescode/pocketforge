import '@fontsource-variable/fredoka';
import './style.css';
import * as THREE from 'three';
import { Sound, type Surface } from './audio';
import { dayNumber, dailyPc, dailyResult, saveDaily, streak, bestStreak, grid, encodeChallenge, decodeChallenge, myName, setMyName, type Challenge } from './daily';
import { geocode, reverseGeocode, fetchOSM, fetchElevation, fetchPOIs, normPc, Geo } from './geo';
import {
  SIZE, ROUGH, FAIR, ROAD, HEAVY, WATER, GREEN, GREEN_R, Feature, TreePt, Tree,
  hashStr, projector, buildFeatures, buildMask, buildBuildings, buildHeights, buildTrees, TreeGrid, buildGround, groundAt, terrainAt, slopeAt, makeTerrain, clamp,
} from './map';
import { genCourse, buildZone, roadRoute, streetNear, pathLen, Hole, BAND, zoneKind } from './course';
import { buildCourse, BuildIn, BuildOut } from './build';
import { CLUBS, PUNCH, Club, PWorld, Ball, newBall, launch, stepBall, simulate, lieAt, zoneAt, nearestInPlay, carryFor, Outcome, Ev, againstWall, reliefSpot } from './physics';
import { DETAIL, Village, zoneTexture, zoneU, HALF, BALL_R, CUP_VIS_R, CUP_DEPTH } from './scene';
import { Weather, CALM, fetchWeather, interpret, compass, mph } from './weather';
import { streetLabels } from './labels';
import { buildPois, Poi } from './poi';
import { recents, saveRecent, saveBest, getPref, setPref, loadCourse, saveCourse, CACHE_VER, bestStars, saveStars } from './store';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const YD = 1.0936;
const yds = (m: number) => Math.round(m * YD) + ' yds';
const tick = () => new Promise(r => setTimeout(r, 30));
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

// ---------- PocketForge: own service worker + "new version ready" ----------
if (import.meta.env.VITE_FORGE && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').then(reg => {
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => {});
  // On a first visit the hub's worker may be in charge of this page. Only a newer copy of this app's own counts as an update.
  let had = !!navigator.serviceWorker.controller?.scriptURL.startsWith(new URL('./', location.href).href);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!had) { had = true; return; }
    $('update').hidden = false;
  });
} else if (!import.meta.env.VITE_FORGE && !import.meta.env.VITE_SINGLE && 'serviceWorker' in navigator && import.meta.env.PROD) {
  import('virtual:pwa-register').then(m => m.registerSW({ immediate: true })).catch(() => {});
}
$('update').onclick = () => location.reload();

// ---------- device tier ----------
const nav = navigator as Navigator & { deviceMemory?: number };
const isTest = /[?&]test\b/.test(location.search);
/** ?test&film: real-speed holing out, for filming it */
const isFilm = /[?&]film\b/.test(location.search);
/** Graphics setting. Auto is timed on the first course, then follows how play goes. (pp-quality is the older two-way setting.) */
type Look = 'auto' | 'best' | 'smooth';
const LOOKS: Record<Look, string> = { auto: 'Auto', best: 'Best', smooth: 'Smooth' }, LOOK_ORDER: Look[] = ['auto', 'best', 'smooth'];
let look = getPref('pp-graphics', ({ low: 'smooth', high: 'best' } as Record<string, string>)[getPref('pp-quality', '')] || 'auto') as Look;
if (!LOOKS[look]) look = 'auto';
/** a weak phone also gets a simpler course: fewer trees and shrubs, a smaller painted map */
const isLow = () => look !== 'best' && ((nav.hardwareConcurrency || 4) <= 4 || (nav.deviceMemory || 4) <= 3);
let low = isLow();
const today = () => Date.now() / 864e5 | 0;
const saveLevel = (level: number) => setPref('pp-detail', JSON.stringify({ level, day: today() }));
/** The level Auto settled on before, or null if this device hasn't been timed. Once a week it tries one step finer. */
function savedLevel(): number | null {
  try {
    const d = JSON.parse(getPref('pp-detail', 'null'));
    if (!d || !DETAIL[d.level]) return null;
    if (d.level > 0 && today() - d.day > 6) { d.level--; saveLevel(d.level); }
    return d.level;
  } catch { return null; }
}
const lookLevel = () => look === 'best' ? 0 : look === 'smooth' ? DETAIL.length - 2 : savedLevel() ?? 0;
// the miniature (tilt-shift) blur is opt-in: on a phone it blurred too much of the picture
const village = new Village($<HTMLCanvasElement>('c'), { low, level: lookLevel(), tilt: getPref('pp-blur', '0') === '1', artScale: 0 });
/** Below the best level the see-through panels lose their blur too: the browser redoes it for every picture. */
function setLevel(level: number) { village.setLevel(level); document.body.classList.toggle('lite', level > 0); }
setLevel(village.level);
/** Ground map resolution in pixels per metre: sharper up close when the GPU can take a 3600 px texture. */
const artScale = () => low ? 3 : village.renderer.capabilities.maxTextureSize >= 4096 ? 4 : 3;
addEventListener('resize', () => village.resize()); village.resize();

// ---------- sound (v1) ----------
let muted = getPref('pp-muted', '0') === '1', haptics = getPref('pp-haptics', '1') === '1';
const snd = new Sound(muted, getPref('pp-amb', '1') === '1');
const canVibrate = typeof navigator.vibrate === 'function';
// audio may only start from a tap
addEventListener('pointerdown', () => snd.unlock(), { capture: true });
addEventListener('keydown', () => snd.unlock(), { capture: true });
addEventListener('visibilitychange', () => snd.setHidden(document.visibilityState === 'hidden'));
/** The physics' ground classes as sound surfaces. */
const surfOf = (c: number | undefined): Surface => c === ROAD ? 'road' : c === GREEN ? 'green' : c === HEAVY ? 'sand' : c === FAIR ? 'fairway' : 'rough';

// ---------- game state ----------
interface Course { pc: string; name: string; lat: number; lon: number; holes: Hole[]; scores: number[]; F: Feature[]; cls: Uint8Array; art: HTMLCanvasElement | ImageBitmap }
type Mode = 'idle' | 'flyover' | 'intro' | 'aim' | 'moving' | 'wait' | 'glide' | 'done';
let course: Course | null = null, world: PWorld | null = null, hi = 0, hole: Hole | null = null;
let mode: Mode = 'idle', strokes = 0, clubI = 0, punch = false, paused = false, timeScale = 1;
let ball: Ball = newBall(SIZE / 2, SIZE / 2, 0);
let shotDir = { x: 1, y: 0 }, shotCount = 0, penalties = 0;
/** where a free drop off a wall would go, when the ball is stuck against one */
let relief: { x: number; y: number } | null = null;
/** where the ball in flight first touched a house (wall or roof), for the built-up free drop */
let houseHit: { x: number; y: number } | null = null;
/** Built-up towns forgive a ball a house knocks out of play (or leaves on a flat roof): free drop, no penalty.
 *  A hole counts if it is built-up itself, or the town's holes are on average (a quieter hole in a terraced town too). */
const HOUSE_EASE = 0.3;
const builtTown = () => !!course && course.holes.length > 0 && course.holes.slice(0, 9).reduce((a, h) => a + (h.ease || 0), 0) / Math.min(9, course.holes.length) >= HOUSE_EASE;
const houseDrop = (h: Hole | null, o: Outcome | 'out') => !!h && ((h.ease || 0) >= HOUSE_EASE || builtTown()) && (o === 'out' || o === 'flatroof' || o === 'stuck');
const zones = new Map<number, Uint8Array>(), zoneTex = new Map<number, THREE.DataTexture>();
let treesAll: Tree[] = [];
let buildings: import('./map').Building[] = [];

const getZone = (i: number) => { let z = zones.get(i); if (!z) { z = buildZone(course!.holes[i]); zones.set(i, z); } return z; };
const getZoneTex = (i: number) => { let t = zoneTex.get(i); if (!t) { t = zoneTexture(getZone(i)); zoneTex.set(i, t); } return t; };
const club = (): Club => clubI === 1 && punch ? PUNCH : CLUBS[clubI];
const distToPin = () => hole ? Math.hypot(hole.cup.x - ball.x, hole.cup.y - ball.y) : 0;
const bodyH = (x: number, y: number) => { if (!world) return 0; const i = (y | 0) * SIZE + (x | 0); return world.hb[i] > 0 ? world.hb[i] : groundAt(world.ground, x, y); };

function totalVsPar() { let d = 0; course!.scores.forEach((sc, i) => { if (sc != null) d += sc - course!.holes[i].par; }); return d; }
const fmtPar = (d: number) => d === 0 ? 'E' : (d > 0 ? '+' + d : '−' + (-d));

// ---------- UI helpers ----------
let toastT = 0;
function toast(a: string, b?: string, ms = 1400) {
  const t = $('toast'); t.innerHTML = esc(a) + (b ? `<small>${esc(b)}</small>` : ''); t.classList.add('show');
  clearTimeout(toastT); toastT = window.setTimeout(() => t.classList.remove('show'), ms);
}
function showCard(html: string) { hideCheer(); $('card').innerHTML = html; $('cardScreen').hidden = false; }
function hideCard() { $('cardScreen').hidden = true; }
const setLoad = (m: string) => { $('loadMsg').textContent = m; };
let hintT = 0;
function hint(m: string | null, ms = 0) { const h = $('hint'); clearTimeout(hintT); h.hidden = !m; if (m) h.textContent = m; if (m && ms) hintT = window.setTimeout(() => { h.hidden = true; }, ms); }

let starts = 0;   // goes up when a course starts loading or is given up on, so an abandoned one never opens
function toMenu(err?: string) {
  starts++; paused = false;
  mode = 'idle'; course = null; world = null; postman = null; setTut(null); snd.setScene(false); $('hud').hidden = true; $('loading').hidden = true; hideCard(); $('intro').hidden = true;
  $('menu').hidden = false; $('err').textContent = err || ''; renderRecents(); renderDaily(); challenge = null;
  history.replaceState(history.state, '', location.pathname + (isTest ? '?test' : ''));
}
function renderRecents() {
  const list = recents(); $('recent').hidden = !list.length;
  $('recentList').innerHTML = list.map(r => {
    const sv = loadRound(r.pc), st = bestStars(normPc(r.pc)).reduce((a, b) => a + (b || 0), 0);
    const status = sv ? `<span class="go">Hole ${sv.hi + 1} ›</span>` : r.best != null ? `<span class="best">Best ${fmtPar(r.best)}</span>` : '<span class="un">Unfinished</span>';
    return `<button type="button" data-pc="${esc(r.pc)}"><span class="pc">${esc(r.pc)}</span><span class="nm">${esc(r.name)}${st ? `<small>★ ${st} of 27</small>` : ''}</span>${status}</button>`;
  }).join('');
  $('recentList').querySelectorAll<HTMLButtonElement>('button').forEach(b => b.onclick = () => startCourse(b.dataset.pc!));
}

// ---------- loading a course ----------
/** Lays out the course in a worker so the page stays smooth; falls back to the page if workers can't draw. */
function runBuild(inp: BuildIn): Promise<BuildOut> {
  const direct = () => new Promise<BuildOut>((res, rej) => setTimeout(() => { try { res(buildCourse(inp, setLoad)); } catch (e) { rej(e); } }, 30));
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' || /[?&]noworker\b/.test(location.search)) return direct();
  return new Promise<BuildOut>((res, rej) => {
    let w: Worker;
    try { w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }); } catch { direct().then(res, rej); return; }
    w.onmessage = (e: MessageEvent) => {
      const d = e.data;
      if (d.progress) { setLoad(d.progress); return; }
      w.terminate();
      if (d.error) rej(new Error(d.error)); else { buildMode = 'worker'; res(d.out as BuildOut); }
    };
    // a worker that can't start (old browser, CSP) shouldn't strand the player
    w.onerror = ev => { ev.preventDefault(); w.terminate(); buildMode = 'page'; direct().then(res, rej); };
    w.postMessage(inp);
  });
}
let buildMode = 'page';
let lastExtras: import('./poi').Extras | null = null;

/** Time the view from the first tee at each level of detail, and keep the first that's quick enough. */
function timeLevels() {
  if (!course || !world) return;
  const { tee, cup } = course.holes[0], c = village.camera, d = Math.hypot(cup.x - tee.x, cup.y - tee.y) || 1;
  const dx = (cup.x - tee.x) / d, dy = (cup.y - tee.y) / d, h = terrainAt(world.ground, tee.x, tee.y);
  c.position.copy(V3(tee.x - dx * 26, tee.y - dy * 26, h + 16)); c.lookAt(V3(tee.x + dx * 34, tee.y + dy * 34, h)); c.updateMatrixWorld();
  setLevel(village.choose(() => village.update(0, V3(tee.x, tee.y, 0), 0.5))); saveLevel(village.level);
}

async function startCourse(q: string | null, geoPromise?: Promise<Geo>) {
  const me = ++starts;
  $('menu').hidden = true; $('loading').hidden = false; setLoad('Finding your postcode…');
  try {
    let cached = q ? await loadCourse(normPc(q)) : null;
    let g: Geo, F: Feature[], treeNodes: TreePt[], elev: number[] | null = null, pois: Poi[] | null = null;
    if (cached) { g = cached.g; F = cached.F; treeNodes = cached.trees; elev = cached.elev || null; pois = cached.pois || null; setLoad(`Unpacking ${g.pc} from your last visit…`); }
    else {
      g = geoPromise ? await geoPromise : await geocode(q!);
      cached = await loadCourse(normPc(g.pc));
      if (cached) { F = cached.F; treeNodes = cached.trees; elev = cached.elev || null; pois = cached.pois || null; }
      else {
        setLoad(`Surveying the streets around ${g.pc}…`);
        const [els, el, pe] = await Promise.all([fetchOSM(g.lat, g.lon), fetchElevation(g.lat, g.lon), fetchPOIs(g.lat, g.lon).catch(() => null)]);
        elev = el;
        setLoad('Mowing the parks…'); await tick();
        ({ F, trees: treeNodes } = buildFeatures(els, projector(g.lat, g.lon)));
        pois = pe ? buildPois(pe, projector(g.lat, g.lon)) : null;
        const entry = { v: CACHE_VER, g, F, trees: treeNodes, saved: Date.now(), elev, pois };
        saveCourse({ ...entry, key: normPc(g.pc) });
        if (q && normPc(q) !== normPc(g.pc)) saveCourse({ ...entry, key: normPc(q) });
        cached = null;
      }
    }
    // courses cached before hills existed (or when the lookup failed) fetch their elevation once
    if (cached && !cached.elev) {
      setLoad('Measuring the hills…');
      elev = await fetchElevation(g.lat, g.lon);
      if (elev) { const up = { ...cached, elev }; saveCourse(up); if (q && normPc(q) !== cached.key) saveCourse({ ...up, key: normPc(q) }); }
    }
    // courses cached before landmarks existed fetch the pubs, churches, shops and lamp posts once
    if (cached && !cached.pois) {
      setLoad('Finding the local landmarks…');
      const pe = await fetchPOIs(g.lat, g.lon).catch(() => null);
      if (pe) { pois = buildPois(pe, projector(g.lat, g.lon)); const up = { ...cached, elev, pois }; saveCourse(up); if (q && normPc(q) !== cached.key) saveCourse({ ...up, key: normPc(q) }); }
    }
    const seed = hashStr(normPc(g.pc));
    setLoad('Laying out 9 holes…');
    const tb = performance.now();
    const built = await runBuild({ F, treeNodes, elev, seed, low, artScale: artScale(), lat: g.lat, lon: g.lon, pois: pois || [] });
    if (me !== starts) return;
    buildMs = Math.round(performance.now() - tb);
    const { cls, holes, blds, hb, bid, ground, bh, bk } = built;
    buildings = blds; treesAll = built.trees;
    // the ImageBitmap from the worker goes straight to the GPU (no copy into a page canvas)
    const art = built.art as HTMLCanvasElement | ImageBitmap;
    course = { pc: g.pc, name: g.area + ' Links', lat: g.lat, lon: g.lon, holes, scores: [], F, cls, art };
    world = { cls, hb, bid, ground, trees: new TreeGrid(treesAll), zone: null, cup: holes[0].cup, cups: holes.map(h => h.cup), wind: { x: 0, y: 0 }, wet: 0, snow: 0, bh, bk };
    applyWeather(CALM); loadWeather();
    zones.clear(); zoneTex.forEach(t => t.dispose()); zoneTex.clear();
    setLoad('Building the model village…'); await tick();
    if (me !== starts) return;
    village.build(art, ground, blds, treesAll, holes, built.segs, built.extras, built.gardens); lastExtras = built.extras;
    { const H = SIZE / 2, k = H * SIZE + H; village.setHome(H, H, Math.max(terrainAt(ground, H, H), hb[k] || 0), `You are here · ${g.pc}`); }
    village.setZone(zoneTexture(null), true); zoneU.uAll.value = 1;
    if (look === 'auto' && savedLevel() == null && !isTest) { setLoad('Checking the light…'); await tick(); if (me !== starts) return; timeLevels(); }
    saveRecent(g.pc, course.name);
    history.replaceState(history.state, '', '?pc=' + encodeURIComponent(normPc(g.pc)) + (challenge ? '&c=' + new URLSearchParams(location.search).get('c') : '') + (isTest ? '&test' : ''));
    $('loading').hidden = true; $('hud').hidden = false;
    flyover();
  } catch (e) {
    if (me !== starts) return;
    console.error(e); toMenu((e as Error).message || 'Something went wrong. Try again.');
  }
}

// ---------- weather ----------
let weather: Weather = CALM, rawWeather: Weather = CALM, weatherOn = getPref('pp-weather', '1') === '1';
/** Day/night lighting: follow the real time at the course, keep night but soften it to dusk, or fix it. */
type LightMode = 'real' | 'soft' | 'day' | 'dusk';
const LIGHTS: Record<LightMode, string> = { real: 'Real time', soft: 'Dusk after dark', day: 'Always day', dusk: 'Dawn & dusk' };
const LIGHT_ORDER: LightMode[] = ['real', 'soft', 'day', 'dusk'];
let lightMode = getPref('pp-light', 'soft') as LightMode;
if (!LIGHTS[lightMode]) lightMode = 'soft';
/** 0 = day, 0.5 = dawn/dusk, 1 = night, for the current weather and light setting. */
const nightLevel = (w: Weather) => lightMode === 'day' ? 0 : lightMode === 'dusk' ? 0.5 : w.day ? 0 : lightMode === 'soft' ? 0.5 : 1;
function applyWeather(w: Weather) {
  rawWeather = w;
  // the moon icon only when the scene is actually dark
  if (w.live && nightLevel(w) < 1 && w.icon === '🌙') w = { ...w, icon: w.code === 0 ? '☀️' : '🌤️' };
  weather = w;
  if (world) { world.wind = { ...w.wind }; world.wet = w.rain > 0.05 ? Math.min(1, 0.4 + w.rain) : 0; world.snow = w.snow > 0.01 ? Math.min(1, 0.5 + w.snow) : 0; }
  village.setWeather(w, nightLevel(w));
  snd.setScene(!!course, { day: nightLevel(w) < 0.75, wind: w.live ? w.windSpeed : 0, rain: w.rain, snow: w.snow });
  const chip = $('windChip'); chip.hidden = !w.live;
  if (w.live) $('windIcon').textContent = w.icon;
  previewDirty = true;
}
function loadWeather() {
  const c = course; if (!c) return;
  if (!weatherOn) { applyWeather(CALM); return; }
  fetchWeather(c.lat, c.lon).then(w => { if (course === c) applyWeather(w); });
}
/** Wind arrow relative to where the camera looks. */
function drawWind() {
  if (!weather.live) return;
  const aw = Math.atan2(weather.wind.y, weather.wind.x), rel = (aw - cam.yaw) * 180 / Math.PI;
  ($('windArrow') as unknown as SVGElement).style.transform = `rotate(${rel.toFixed(1)}deg)`;
  $('windText').textContent = weather.windSpeed < 0.5 ? 'Calm' : mph(weather.windSpeed) + ' mph';
  ($('windArrow') as unknown as SVGElement).style.visibility = weather.windSpeed < 0.5 ? 'hidden' : 'visible';
}
const vib = (p: number | number[]) => { if (!haptics) return; try { navigator.vibrate?.(p); } catch { /* not supported */ } };

// ---------- camera ----------
const cam = { pos: new THREE.Vector3(0, 500, 700), look: new THREE.Vector3(), yaw: 0, yawT: 0, dist: 20, height: 8.5, view: false };
/** Explore: a free camera you can pan (one finger), zoom (pinch) and turn (two-finger twist) anywhere on the board. */
const ex = { x: 450, y: 450, dist: 300, yaw: 0, tilt: 0.95 };
function startExplore(at?: { x: number; y: number }) {
  if (!hole) return;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of [...hole.path, [ball.x, ball.y]]) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  ex.x = at ? at.x : (x0 + x1) / 2; ex.y = at ? at.y : (y0 + y1) / 2;
  ex.dist = at ? 160 : clamp(Math.max(x1 - x0, y1 - y0) * 1.5 + 120, 180, 700); ex.yaw = cam.yaw;
  cam.view = true; $('viewBtn').classList.add('on');
  hint('Drag to move around · pinch to zoom · twist to turn', 2600);
}
function stopExplore() { cam.view = false; $('viewBtn').classList.remove('on'); facePin(); }
let fly: { t: number; dur: number; a0: number } | null = null;
let glide: { pts: [number, number][]; L: number; t: number; dur: number; next: number } | null = null;
let fadeAll: { t: number } | null = null;
const V3 = (x: number, y: number, h: number) => new THREE.Vector3(x - HALF, h, y - HALF);

// ---------- round in progress (survives the phone killing the tab) ----------
interface SavedRound { pc: string; hi: number; scores: number[]; strokes: number; ball: { x: number; y: number } | null; saved: number }
const ROUND_KEY = 'pp-round';
function loadRound(pc: string): SavedRound | null {
  try {
    const r = JSON.parse(localStorage.getItem(ROUND_KEY) || 'null') as SavedRound | null;
    if (!r || r.pc !== normPc(pc) || Date.now() - r.saved > 14 * 864e5) return null;
    return r;
  } catch { return null; }
}
function saveRound() {
  if (!course || !hole || hi < 0 || hi >= 9 || postman) return;
  const done = course.scores[hi] != null;   // hole finished: resume at the next tee
  const r: SavedRound = { pc: normPc(course.pc), hi: done ? hi + 1 : hi, scores: course.scores.slice(), strokes: done ? 0 : strokes,
    ball: done || mode === 'moving' || mode === 'wait' ? null : { x: ball.x, y: ball.y }, saved: Date.now() };
  if (r.hi >= course.holes.length) { clearRound(); return; }
  setPref(ROUND_KEY, JSON.stringify(r));
}
const clearRound = () => { try { localStorage.removeItem(ROUND_KEY); } catch { /* ignore */ } };
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && mode === 'aim') saveRound(); });
let resume: SavedRound | null = null;

// ---------- daily postcode and friend challenges ----------
/** Tests use the two fixture towns as the daily list. */
const DAILY_LIST = isTest ? ['TE11ST', 'TE22ND'] : undefined;
const todayPc = () => dailyPc(dayNumber(), DAILY_LIST);
/** Any course at today's daily postcode is the daily, however you got there (button, link, typed or from your list). */
const isDaily = () => !!course && normPc(course.pc) === normPc(todayPc());
/** A friend's challenge for the course you're on (from a link). */
let challenge: Challenge | null = null;
const shareUrl = (q: string) => location.origin + location.pathname + '?' + q;
async function shareText(text: string, url: string) {
  try { if (navigator.share) await navigator.share({ title: 'Postcode Par', text, url }); else { await navigator.clipboard.writeText(text + '\n' + url); toast('Copied', 'Paste it to a friend', 1400); } } catch { /* cancelled */ }
}
/** A short "you vs them" line: positive = you're behind. */
const vsWord = (d: number, who: string) => d < 0 ? `you're ${-d} ahead of ${who}` : d > 0 ? `${who} is ${d} ahead` : `level with ${who}`;
const nameRow = () => `<label class="nameRow"><span>Your name</span><input id="nameIn" maxlength="24" placeholder="so friends know who to beat" value="${esc(myName())}" autocomplete="nickname"></label>`;
const bindName = () => { const n = document.getElementById('nameIn') as HTMLInputElement | null; if (n) n.onchange = () => setMyName(n.value); };
const nameNow = () => { const n = document.getElementById('nameIn') as HTMLInputElement | null; if (n) setMyName(n.value); return myName() || 'A friend'; };
function untilTomorrow() {
  const now = new Date(), parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now);
  const h = +parts.find(p => p.type === 'hour')!.value, m = +parts.find(p => p.type === 'minute')!.value, left = 24 * 60 - (h * 60 + m);
  return `${Math.floor(left / 60)} h ${left % 60} m`;
}
/** The daily card on the menu: today's postcode, or today's result with a share button and the streak. */
function renderDaily() {
  const n = dayNumber(), pc = todayPc(), r = dailyResult(n), st = streak(n), el = $('daily');
  if (r) {
    const tot = r.scores.reduce((a, b) => a + b, 0), par = r.pars.reduce((a, b) => a + b, 0);
    el.innerHTML = `<div class="dh"><b>Daily #${n}</b><span>${esc(r.pc)}</span>${st ? `<span class="streak">🔥 ${st}</span>` : ''}</div>
      <div class="dr">${tot} (${fmtPar(tot - par)}) <span class="grid">${grid(r.scores, r.pars)}</span></div>
      <div class="dn">Next postcode in ${untilTomorrow()}</div>
      <div class="pair"><button class="btn" id="dailyShare" type="button">Share</button><button class="btn ghost" id="dailyPlay" type="button">Play again</button></div>`;
    $('dailyShare').onclick = () => shareText(`⛳ Postcode Par Daily #${n} · ${r.pc}\n${tot} (${fmtPar(tot - par)})${st > 1 ? ` · 🔥 ${st} days` : ''}\n${grid(r.scores, r.pars)}`, shareUrl('daily=' + n + '&c=' + encodeChallenge({ name: myName() || 'A friend', scores: r.scores, daily: n })));
  } else {
    el.innerHTML = `<div class="dh"><b>Daily #${n}</b><span>${esc(pc)}</span>${st ? `<span class="streak">🔥 ${st}</span>` : ''}</div>
      <div class="dn">Everyone gets the same course today.${st ? ` Play to keep your ${st}-day streak.` : ''}</div>
      <button class="btn" id="dailyPlay" type="button">Play today's postcode</button>`;
  }
  $('dailyPlay').onclick = () => { challenge = null; startCourse(pc); };
}

function flyover() {
  mode = 'flyover'; hi = -1; hole = null;
  village.setFlags(-1, true);
  fly = { t: 0, dur: isTest ? 1.5 : 9, a0: 0.7 };
  $('intro').hidden = false;
  $('introName').textContent = course!.name;
  $('introInfo').textContent = `${course!.pc} · ${course!.holes.length} holes · par ${course!.holes.reduce((a, h) => a + h.par, 0)}`;
  const sec = lastExtras?.secret;
  if (sec) $('introInfo').textContent += secretFound() ? ' · secret hole unlocked' : ` · they say there's a hidden cup near ${sec.name}`;
  if (isDaily()) $('introInfo').textContent = `Daily #${dayNumber()} · ` + $('introInfo').textContent + (dailyResult() ? ' · today\'s score is in, this one is for fun' : '');
  const vs = $('introVs'); vs.hidden = !challenge;
  if (challenge) {
    const par = course!.holes.reduce((a, h) => a + h.par, 0), tot = challenge.scores?.reduce((a, b) => a + b, 0);
    vs.textContent = challenge.scores ? `${challenge.name} challenges you: beat ${tot} (${fmtPar(tot! - par)})` : `${challenge.name} challenges you to a Postman's Round: beat ${fmtTime(challenge.time!)}`;
  }
  resume = loadRound(course!.pc);
  if (resume) {
    let d = 0; resume.scores.forEach((sc, i) => { if (sc != null) d += sc - course!.holes[i].par; });
    $('skipIntro').textContent = `Carry on · hole ${resume.hi + 1}` + (resume.scores.some(x => x != null) ? ` (${fmtPar(d)})` : '');
    $('newRound').hidden = false;
  } else { $('skipIntro').textContent = 'Tee off'; $('newRound').hidden = true; }
  const pb = postBest(course!.pc);
  $('postmanBtn').innerHTML = `📮 Postman's Round <small>${challenge?.time != null ? `${esc(challenge.name)}: ${fmtTime(challenge.time)}` : pb != null ? 'best ' + fmtTime(pb) : 'time trial'}</small>`;
  // a time challenge puts Postman's Round first
  $('postmanBtn').classList.toggle('ghost', !(challenge?.time != null && !challenge.scores));
  updateHud();
}
/** A short orbit of the hole before the tee shot, ending behind the tee. Any tap skips it. */
let holeIntro: { t: number; dur: number; a0: number; a1: number; c: [number, number]; r: number; h: number } | null = null;
function beginIntro() {
  if (!hole || (isTest && !introParam) || mode !== 'aim' || postman) return;
  const { tee, cup } = hole, L = Math.hypot(cup.x - tee.x, cup.y - tee.y);
  const c: [number, number] = [(tee.x + cup.x) / 2, (tee.y + cup.y) / 2];
  const a1 = Math.atan2(tee.y - cup.y, tee.x - cup.x);   // ends on the tee side, looking up the hole
  holeIntro = { t: 0, dur: clamp(3.8 + L / 120, 4, 6), a0: a1 + 1.2, a1, c, r: L * 0.62 + 45, h: L * 0.45 + 40 };
  mode = 'intro';
}
function endHoleIntro() {
  if (mode !== 'intro') return;
  holeIntro = null; mode = 'aim'; updateHud();
  if (hi === 0 && strokes === 0 && !tut && tutWanted()) setTimeout(() => { if (hi === 0 && mode === 'aim' && strokes === 0) setTut('pull'); }, 400);
}
function introTarget() {
  const it = holeIntro!, s = clamp(it.t / it.dur, 0, 1), e = s * s * (3 - 2 * s);
  const a = it.a0 + (it.a1 - it.a0) * e, gz = world ? terrainAt(world.ground, it.c[0], it.c[1]) : 0;
  const r = it.r * (1 - 0.15 * e), h = it.h * (1 - 0.25 * e);
  return { pos: V3(it.c[0] + Math.cos(a) * r, it.c[1] + Math.sin(a) * r, gz + h), look: V3(it.c[0], it.c[1], gz) };
}
function endFlyover() {
  if (mode !== 'flyover') return;
  fly = null; $('intro').hidden = true;
  fadeAll = { t: 0 };
  const r = resume; resume = null;
  if (r) {
    course!.scores = r.scores.slice();
    village.setZone(getZoneTex(r.hi), false, course!.holes[r.hi].tee, 500);
    startHole(r.hi, true);
    if (r.ball && r.strokes > 0) {
      strokes = r.strokes; ball = newBall(r.ball.x, r.ball.y, groundAt(world!.ground, r.ball.x, r.ball.y));
      relief = againstWall(world!, ball.x, ball.y, ball.z) ? reliefSpot(world!, ball.x, ball.y) : null;
      autoClub(); facePin(true); updateHud();
    }
    toast(`Welcome back · hole ${r.hi + 1}`, r.strokes ? `${r.strokes} shot${r.strokes > 1 ? 's' : ''} so far on this hole` : 'Picking up where you left off', 2000);
    return;
  }
  village.setZone(getZoneTex(0), false, course!.holes[0].tee, 500);
  startHole(0, true); beginIntro();
}

function startHole(i: number, fromAbove = false) {
  hi = i; hole = course!.holes[i]; strokes = 0; mode = 'aim'; punch = false; relief = null; dragEnd(); cupCam = null; sink = null; flagLift = 0; hideCheer();
  world!.zone = getZone(i); world!.cup = hole.cup; world!.secret = i < 9 && !postman ? lastExtras?.secret || null : null;
  ball = newBall(hole.tee.x, hole.tee.y, groundAt(world!.ground, hole.tee.x, hole.tee.y));
  village.setFlags(i, false); village.trailAdd(null);
  autoClub(); facePin(true); cam.view = false; $('viewBtn').classList.remove('on');
  if (!fromAbove) { const p = aimCamTarget(); cam.pos.copy(p.pos); cam.look.copy(p.look); }
  drawMiniBase(); updateHud();
  const nm = hole.name ? hole.name + ' · ' : '';
  toast(`Hole ${i + 1} · Par ${hole.par}`, nm + yds(pathLen(hole.path)) + ' to the pin', 2000);
  // warm up the next hole's light mask in the background
  if (i + 1 < course!.holes.length) setTimeout(() => { if (course) getZoneTex(i + 1); }, 1200);
  saveRound();
  if (i === 0 && strokes === 0 && tutWanted()) setTimeout(() => { if (hi === 0 && mode === 'aim' && strokes === 0) setTut('pull'); }, 1200);
}
function facePin(snap = false) {
  if (!hole) return;
  // face the pin itself, unless it's hidden round a corner — then face down the fairway
  const toPin = Math.atan2(hole.cup.y - ball.y, hole.cup.x - ball.x);
  cam.yawT = toPin; if (snap) cam.yaw = toPin;
}
function aimCamTarget() {
  const dx = Math.cos(cam.yaw), dy = Math.sin(cam.yaw);
  const bh = ball.z;
  // putting: lower and closer, so the line to the cup reads
  const putt = clubI === 2;
  // while lining up a shot, pull back and widen just enough that the landing spot and its sway ring sit comfortably on screen
  const reach = drag && drag.kind === 'shot' && pv && pv.land && !putt ? Math.hypot(pv.land[0] - ball.x, pv.land[1] - ball.y) : 0;
  const want = reach > 0 ? fitLift(dx, dy) : 0;
  // rise briskly to show a longer shot, settle back down more gently
  aimLift += (want - aimLift) * (want > aimLift ? 0.12 : 0.05);
  // putting: down low behind the ball, looking along the line at the cup
  const d = putt ? Math.min(cam.dist, 8.5) : cam.dist + aimLift * LIFT_BACK, h = putt ? Math.min(cam.height, 3) : cam.height * d / cam.dist;
  const cx = ball.x - dx * d, cy = ball.y - dy * d;
  // lift the camera until it can see the ball, and the ground ahead of it, over any roofs in between
  let need = bh + h;
  const over = (tx: number, ty: number, th: number, tmax: number) => {
    if (!world) return;
    for (let t = 0.02; t <= tmax; t += 0.03) {
      const x = cx + (tx - cx) * t, y = cy + (ty - cy) * t;
      if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) continue;
      const H = world.hb[(y | 0) * SIZE + (x | 0)]; if (H <= 0) continue;
      need = Math.max(need, (H + 1.2 - th * t) / (1 - t));
    }
  };
  over(ball.x, ball.y, bh + 0.5, 0.92);
  over(ball.x + dx * 34, ball.y + dy * 34, bh + 1, 0.8);
  const pos = V3(cx, cy, Math.min(need, bh + 70));
  const ahead = putt ? clamp(distToPin() * 0.8, 4, 18) : 34;
  const look = V3(ball.x + dx * ahead, ball.y + dy * ahead, bh + (putt ? 0.4 : 1.5));
  return { pos, look };
}
/**
 * How far the aim camera may pull back (m, rising with it so the angle down onto the ball stays the same) and widen its
 * view (degrees) to fit a long shot in. Rising alone would make it worse: from higher up, a far spot climbs the screen.
 */
const LIFT_BACK = 40, BASE_FOV = 50, LIFT_FOV = 12;
let camFov = BASE_FOV;
const fitCam = new THREE.PerspectiveCamera();
const fitV = new THREE.Vector3();
/** Where frameBall() puts the ball on screen while aiming (px from the top). */
const ballTargetY = () => Math.min(innerHeight * 0.66, (uiTop || innerHeight - 150) - 80);
/** Turns a camera about its own x axis so the ball lands at ballTargetY() (what frameBall does each frame, done at once). */
function pitchToBall(c: THREE.PerspectiveCamera) {
  const t = Math.tan(c.fov * Math.PI / 360), want = 1 - 2 * ballTargetY() / innerHeight;
  for (let i = 0; i < 2; i++) {
    c.updateMatrixWorld(); const v = fitV.copy(V3(ball.x, ball.y, ball.z + BALL_R)).project(c);
    c.rotateX(Math.atan(v.y * t) - Math.atan(want * t));
  }
  c.updateMatrixWorld();
}
/**
 * The smallest lift (0..1) at which the previewed landing spot, its sway ring and the label above it are all on screen:
 * below the top bar, inside the sides, with the ball still where it sits above the clubs.
 */
function fitLift(dx: number, dy: number) {
  if (!pv || !pv.land) return 0;
  const vc = village.camera, H = innerHeight;
  fitCam.aspect = vc.aspect; fitCam.near = vc.near; fitCam.far = vc.far;
  const topBar = ($('hud').querySelector('.top') as HTMLElement | null)?.getBoundingClientRect().bottom || 70;
  // the spot itself sits well clear of the top bar (its label goes above it); the far edge of the ring just has to show
  const top = Math.max(topBar + 64, H * 0.34), ringTop = topBar + 14;
  // size the ring as it is before it settles, so the camera doesn't sink while you hold still
  const n = shotFromDrag(drag!, false), wob0 = n.band ? n.wob : n.wob / settleOf(drag!);
  const c = zoneCentre || pv.land, R = zoneCentre ? Math.max(3, wob0 * 1.15 + 2) : 3;
  const px = -dy, py = dx;   // sideways
  const pts: [number, number, number][] = [[pv.land[0], pv.land[1], pv.land[2]],
    [c[0] + dx * R, c[1] + dy * R, c[2]], [c[0] - dx * R, c[1] - dy * R, c[2]], [c[0] + px * R, c[1] + py * R, c[2]], [c[0] - px * R, c[1] - py * R, c[2]]];
  const bh = ball.z, base = cam.dist, hb = cam.height;
  const fits = (k: number) => {
    const d = base + k * LIFT_BACK, h = hb * d / base;
    fitCam.fov = BASE_FOV + k * LIFT_FOV; fitCam.updateProjectionMatrix();
    fitCam.position.copy(V3(ball.x - dx * d, ball.y - dy * d, bh + h));
    fitCam.lookAt(V3(ball.x + dx * 34, ball.y + dy * 34, bh + 1.5));
    pitchToBall(fitCam);
    // only the height on screen counts: a spot knocked sideways off a wall can't be brought in by rising,
    // and its label already clamps to the screen edge
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], v = fitV.copy(V3(p[0], p[1], p[2])).project(fitCam);
      if (v.z > 1 || v.z < -1) return false;
      if ((1 - v.y) / 2 * H < (i === 0 ? top : ringTop)) return false;
    }
    return true;
  };
  if (fits(0)) return 0;
  // the fit only gets easier as the camera pulls back and widens, so halve the interval
  let lo = 0, hi = 1;
  if (!fits(1)) return 1;
  for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; if (fits(m)) hi = m; else lo = m; }
  return hi;
}
function holeViewTarget() {
  // the explore camera: looking at (ex.x, ex.y) from ex.dist away, tilted ex.tilt from the ground
  const dx = Math.cos(ex.yaw), dy = Math.sin(ex.yaw), gz = world ? terrainAt(world.ground, ex.x, ex.y) : 0;
  const back = ex.dist * Math.cos(ex.tilt), up = ex.dist * Math.sin(ex.tilt);
  return { pos: V3(ex.x - dx * back, ex.y - dy * back, gz + up), look: V3(ex.x, ex.y, gz) };
}
/**
 * The flight camera rides along with the ball: it keeps a smoothed offset from the ball (so the ball never slips off
 * screen on a long drive), swings round to follow where the ball is really going, climbs with it, and looks ahead
 * along the flight so the landing comes into view as it drops.
 */
const chase = { yaw: 0, off: new THREE.Vector3(), lead: new THREE.Vector3() };
/** After holing out: a close-up looking down into the cup, slowly pushing in and circling. `cut`: jump there (from far away). */
let cupCam: { yaw: number; t: number; cut: boolean } | null = null;
/** 0..1: how far the current flagstick is lifted out of the cup (it comes out as a putt or chip rolls up). */
let flagLift = 0;
function cupCamTarget() {
  const c = hole!.cup, gz = world ? terrainAt(world.ground, c.x, c.y) : 0;
  const t = cupCam!.t, e = 1 - Math.exp(-t * 0.9), yaw = cupCam!.yaw + t * 0.16;
  // high enough to see down to the ball sitting in the bottom
  const dx = Math.cos(yaw), dy = Math.sin(yaw), r = 3.1 - 0.7 * e;
  return { pos: V3(c.x - dx * r, c.y - dy * r, gz + 3.0 + 0.4 * e), look: V3(c.x + dx * 0.15, c.y + dy * 0.15, gz - 0.5) };
}
/** Lift the flag as the ball rolls up slowly near the cup; drop it back if the ball runs on past. */
function updateFlag(dt: number) {
  if (!hole) return;
  let want = flagLift;
  if (mode === 'moving') {
    const d = Math.hypot(ball.x - hole.cup.x, ball.y - hole.cup.y), sp = Math.hypot(ball.vx, ball.vy);
    want = ball.mode === 'roll' && d < 2.2 && sp < 4.5 ? 1 : d > 4 ? 0 : flagLift > 0.5 ? 1 : 0;
  } else if (mode === 'done' && cupCam) want = 1;
  else if (mode !== 'done') want = 0;
  flagLift += (want - flagLift) * (1 - Math.exp(-dt * (mode === 'done' ? 14 : want > flagLift ? 9 : 4)));
  village.liftFlag(hi, flagLift);
}
function startChase() {
  chase.yaw = Math.atan2(shotDir.y, shotDir.x);
  const b = V3(ball.x, ball.y, ball.z);
  chase.off.subVectors(cam.pos, b); chase.lead.subVectors(cam.look, b);
}
function chaseTarget(dt: number) {
  const sp = Math.hypot(ball.vx, ball.vy), air = ball.mode === 'air';
  if (sp > 2) chase.yaw = lerpAngle(chase.yaw, Math.atan2(ball.vy, ball.vx), 1 - Math.exp(-dt * (air ? 1.1 : 2)));
  const gz = world ? terrainAt(world.ground, ball.x, ball.y) : 0, hz = Math.max(0, ball.z - gz);
  const putt = !air && ball.impacts === 0;
  const back = air ? 22 + Math.min(12, sp * 0.22) : putt ? 14 : 17, up = air ? 8 + Math.min(hz, 40) * 0.55 : putt ? 5.5 : 7;
  const dx = Math.cos(chase.yaw), dy = Math.sin(chase.yaw);
  // world vectors: map x -> x, map y -> z, height -> y
  const wantOff = new THREE.Vector3(-dx * back, up, -dy * back);
  const t = air ? 0.45 : 0.3, lead = Math.min(18, sp * t);
  const wantLead = new THREE.Vector3(dx * lead, air ? Math.max(-6, ball.vz * 0.18) : 0.5, dy * lead);
  const k = 1 - Math.exp(-dt * 2.2);
  chase.off.lerp(wantOff, k); chase.lead.lerp(wantLead, 1 - Math.exp(-dt * 3));
  const b = V3(ball.x, ball.y, ball.z);
  return { pos: b.clone().add(chase.off), look: b.add(chase.lead) };
}
// ---------- lead camera ----------
// On a lofted shot the camera doesn't chase the ball: it goes on ahead to where the ball will land and frames
// that spot from above, so the ball drops into a view that is already set. It hands over to the chase camera
// when the ball touches down (or clips a tree, wall or roof on the way, when the landing can't be trusted).
let lead: { pos: THREE.Vector3; look: THREE.Vector3; t: number } | null = null;
function startLead(c: Club) {
  lead = null;
  if (!world || !c.air || c === PUNCH) return;
  const sim = simulate(world, ball, 14, 1 / 30);
  const f = sim.evs.find(e => e.k === 'ground' || e.k === 'roof' || e.k === 'water');
  if (!f || sim.evs.some(e => e !== f && sim.evs.indexOf(e) < sim.evs.indexOf(f))) return;   // something in the way: chase it
  const carry = Math.hypot(f.x - ball.x, f.y - ball.y);
  if (carry < 12) return;
  // a little behind and above the landing spot, at about the same pitch as the aiming camera, looking just past
  // it so the ground the ball will run on (and the pin, on an approach) is in the frame
  const back = 30 + carry * 0.18, up = back * 0.45, ahead = 8 + carry * 0.04;
  const lx = f.x - shotDir.x * back, ly = f.y - shotDir.y * back;
  // high enough to see the landing spot over any roofs between the camera and it
  let need = f.z + up;
  for (let t = 0.05; t < 0.95; t += 0.05) {
    const x = lx + (f.x - lx) * t, y = ly + (f.y - ly) * t;
    if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) continue;
    const H = world.hb[(y | 0) * SIZE + (x | 0)]; if (H > 0) need = Math.max(need, (H + 2 - f.z * t) / (1 - t));
  }
  lead = { pos: V3(lx, ly, need), look: V3(f.x + shotDir.x * ahead, f.y + shotDir.y * ahead, f.z), t: 0 };
}
function endLead() {
  if (!lead) return;
  lead = null;
  // hand over to the chase camera from wherever the lead camera is now
  const b = V3(ball.x, ball.y, ball.z);
  chase.off.subVectors(cam.pos, b); chase.lead.subVectors(cam.look, b);
  chase.yaw = Math.atan2(shotDir.y, shotDir.x);
}

const lerpAngle = (a: number, b: number, k: number) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * k; };

/** The glide after a flick: turn speed (rad/s), slowed by SPIN_DRAG per second. */
let spin: { v: number } | null = null;
// a glide carries on half the finger's speed and turns a further (speed x 0.1) radians: about 35 degrees after a brisk flick, 55 at most
const SPIN_DRAG = 5, SPIN_KEEP = 0.5, SPIN_MAX = 5.5;
/** Turn rate per pixel of swipe: a full-width swipe turns the view about 145 degrees. */
const turnPerPx = () => Math.PI * 0.8 / Math.max(320, innerWidth);
const turning = () => (!!drag && drag.kind === 'look' && drag.axis === 'turn') || !!spin || (!!pinch && !cam.view);
/** Moves `p` toward `t` round a circle about (cx, cz): angle and radius ease separately, height eases as usual. */
function orbitLerp(p: THREE.Vector3, t: THREE.Vector3, cx: number, cz: number, k: number) {
  const r0 = Math.hypot(p.x - cx, p.z - cz), r1 = Math.hypot(t.x - cx, t.z - cz);
  if (r0 < 1 || r1 < 1) { p.lerp(t, k); return; }
  const a = lerpAngle(Math.atan2(p.z - cz, p.x - cx), Math.atan2(t.z - cz, t.x - cx), k), r = r0 + (r1 - r0) * k;
  p.set(cx + Math.cos(a) * r, p.y + (t.y - p.y) * k, cz + Math.sin(a) * r);
}
function updateCamera(dt: number) {
  let target: { pos: THREE.Vector3; look: THREE.Vector3 } | null = null, rate = 3, orbit = false;
  if (mode === 'flyover' && fly) {
    fly.t += dt; const s = fly.t / fly.dur, a = fly.a0 + s * 1.9;
    const r = 640 - s * 120, h = 470 - s * 140;
    target = { pos: new THREE.Vector3(Math.cos(a) * r, h, Math.sin(a) * r), look: new THREE.Vector3(0, 0, 0) }; rate = 30;
    if (fly.t >= fly.dur) endFlyover();
  } else if (mode === 'glide' && glide) {
    glide.t += dt; const s = clamp(glide.t / glide.dur, 0, 1), e = s * s * (3 - 2 * s);
    const at = pointAlong(glide.pts, e * glide.L), ahead = pointAlong(glide.pts, Math.min(glide.L, e * glide.L + 30));
    const back = pointAlong(glide.pts, Math.max(0, e * glide.L - 26));
    const tb = world ? terrainAt(world.ground, back[0], back[1]) : 0, ta = world ? terrainAt(world.ground, ahead[0], ahead[1]) : 0;
    target = { pos: V3(back[0], back[1], tb + 20 - 8 * e), look: V3(ahead[0], ahead[1], ta + 1) }; rate = 4;
    if (glide.t >= glide.dur) { const n = glide.next; glide = null; startHole(n, true); beginIntro(); }
  } else if (hole && mode === 'intro' && holeIntro) {
    holeIntro.t += dt; target = introTarget(); rate = 4;
    if (holeIntro.t >= holeIntro.dur) endHoleIntro();
  } else if (hole && mode === 'done' && cupCam) {
    if (cupCam.t === 0 && cupCam.cut) { const c = cupCamTarget(); cam.pos.copy(c.pos); cam.look.copy(c.look); }
    cupCam.t += dt; target = cupCamTarget(); rate = cupCam.cut ? 2 : 2 + Math.min(2, cupCam.t * 3);
  } else if (hole && mode === 'moving' && lead) {
    lead.t += dt;
    if (ball.mode !== 'air') endLead();
    // a beat on the strike, then ease ahead to the landing spot (there in ~0.7 s)
    else if (lead.t > 0.12) { target = { pos: lead.pos, look: lead.look }; rate = 5; }
    if (!lead) target = chaseTarget(dt), rate = 14;
  } else if (hole && mode === 'moving') {
    target = chaseTarget(dt); rate = 14;
  } else if (hole) {
    // a flick keeps turning for a moment after you let go, slowing to a stop
    if (spin && !cam.view && mode === 'aim' && !drag) {
      cam.yawT += spin.v * dt; spin.v *= Math.exp(-dt * SPIN_DRAG);
      if (Math.abs(spin.v) < 0.05) spin = null;
    } else if (drag || cam.view || mode !== 'aim') spin = null;
    cam.yaw = lerpAngle(cam.yaw, cam.yawT, 1 - Math.exp(-dt * (turning() ? 40 : 3)));
    target = cam.view ? holeViewTarget() : aimCamTarget();
    // while you turn the view it sticks to your finger; otherwise it eases
    rate = cam.view ? 9 : turning() ? 30 : drag ? 8 : 3.2;
    if (!cam.view) orbit = true;
  }
  if (target) {
    const k = 1 - Math.exp(-dt * rate);
    // round the ball, not through it: swing on a circle about the ball so a turn never cuts the corner (or a house)
    if (orbit && hole) orbitLerp(cam.pos, target.pos, ball.x - HALF, ball.y - HALF, k); else cam.pos.lerp(target.pos, k);
    cam.look.lerp(target.look, k);
  }
  // never dip under a roof
  const mx = cam.pos.x + HALF, my = cam.pos.z + HALF;
  if (world && mx >= 0 && my >= 0 && mx < SIZE && my < SIZE) cam.pos.y = Math.max(cam.pos.y, world.hb[(my | 0) * SIZE + (mx | 0)] + 2.5, terrainAt(world.ground, mx, my) + 2);
  // the aim camera widens its view a little for long shots; everything else eases back to the normal lens
  const fovT = hole && !cam.view && (mode === 'aim' || mode === 'wait') ? BASE_FOV + aimLift * LIFT_FOV : BASE_FOV;
  camFov += (fovT - camFov) * (1 - Math.exp(-dt * 6));
  if (Math.abs(village.camera.fov - camFov) > 0.01) { village.camera.fov = camFov; village.camera.updateProjectionMatrix(); }
  village.camera.position.copy(cam.pos); village.camera.lookAt(cam.look);
  { const over = mode === 'flyover' || (!!hole && cam.view); village.showHome(over); village.showLandmarks(over); }
  frameBall();
}
/**
 * Keeps the ball clear of the controls: while aiming, tip the camera so the ball sits about two thirds down the screen,
 * always above the info bar and the clubs.
 */
let uiTop = 0;
function frameBall() {
  if (!hole || cam.view || !(mode === 'aim' || mode === 'wait' || mode === 'done')) return;
  const c = village.camera; c.updateMatrixWorld();
  const v = V3(ball.x, ball.y, ball.z + BALL_R).project(c);
  if (v.z > 1) return;
  const H = innerHeight, target = ballTargetY();
  const want = 1 - 2 * target / H, err = want - v.y;            // >0: ball is too low on screen
  if (Math.abs(err) < 0.005) return;
  c.rotateX(-clamp(err, -0.8, 0.8) * Math.tan(c.fov * Math.PI / 360) * 0.95);
}
function pointAlong(p: [number, number][], s: number): [number, number] {
  for (let i = 1; i < p.length; i++) {
    const L = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    if (s <= L || i === p.length - 1) { const t = L ? clamp(s / L, 0, 1) : 0; return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t]; }
    s -= L;
  }
  return p[p.length - 1];
}

// ---------- HUD ----------
const LIE: Record<number, string> = { [ROUGH]: 'Rough', [FAIR]: 'Fairway', [ROAD]: 'Tarmac', [HEAVY]: 'Trees and sand', [GREEN]: 'Green' };
function updateHud() {
  if (!course) return;
  $('hTotal').textContent = postman ? fmtTime(postTotal()) : fmtPar(totalVsPar());
  $('hTotalL').textContent = postman ? 'Time' : 'Total'; $('hud').classList.toggle('timed', !!postman);
  $('mini').hidden = !hole;
  if (!hole) { $('hHole').textContent = course.name; $('hInfo').textContent = `${course.holes.length} holes · ${course.pc}`; $('hStrokes').textContent = '–'; $('hDist').textContent = ''; return; }
  $('hHole').textContent = `Hole ${hi + 1}` + (hole.name ? ` · ${hole.name}` : '');
  $('hInfo').textContent = `Par ${hole.par} · ${yds(pathLen(hole.path))} · ${course.name}`;
  $('hStrokes').textContent = String(strokes);
  if (mode === 'moving' && ball.mode === 'air') { $('hDist').textContent = `${yds(Math.hypot(ball.x - shotStart.x, ball.y - shotStart.y))} · in the air`; return; }
  const sf = lieAt(world!, ball.x, ball.y), z = zoneAt(world!, ball.x, ball.y);
  const lie = z > 0 && z <= BAND ? 'Rough (shade)' : LIE[sf] || '';
  $('hDist').textContent = [`${yds(distToPin())} to the pin`, lie].filter(Boolean).join(' · ') + greenRead();
  document.querySelectorAll<HTMLButtonElement>('#clubs button[data-c]').forEach(b => b.classList.toggle('on', +b.dataset.c! === clubI));
  $('punchBtn').hidden = clubI !== 1; $('punchBtn').classList.toggle('on', punch);
  $('reliefBtn').hidden = !(relief && mode === 'aim');
}
/** Free drop away from a wall the ball is jammed against (no penalty, never nearer the hole). */
function takeRelief() {
  if (!relief || mode !== 'aim' || !world) return false;
  const p = relief; relief = null;
  ball = newBall(p.x, p.y, groundAt(world.ground, p.x, p.y));
  village.trailAdd(null);
  toast('Free drop', 'Moved away from the wall, no penalty', 1500); snd.ui('drop'); vib(10);
  afterStop();
  return true;
}
/** On or near the green: how the slope plays ("2% downhill, breaks left"). */
function greenRead() {
  if (!world || !hole || distToPin() > GREEN_R + 6) return '';
  const [sx, sy] = slopeAt(world.ground, ball.x, ball.y), d = distToPin() || 1;
  const fx = (hole.cup.x - ball.x) / d, fy = (hole.cup.y - ball.y) / d;
  const along = -(sx * fx + sy * fy), cross = -(sx * -fy + sy * fx);   // downhill towards the pin / to the right
  if (Math.hypot(sx, sy) < 0.004) return ' · flat';
  const pct = (v: number) => Math.max(1, Math.round(Math.abs(v) * 100)) + '%';
  const parts: string[] = [];
  if (Math.abs(along) >= 0.004) parts.push(`${pct(along)} ${along > 0 ? 'downhill' : 'uphill'}`);
  if (Math.abs(cross) >= 0.004) parts.push(`breaks ${cross > 0 ? 'right' : 'left'}`);
  return parts.length ? ' · ' + parts.join(', ') : ' · flat';
}
function autoClub() { const d = distToPin(); setClub(d < 28 && lieAt(world!, ball.x, ball.y) !== HEAVY && clearRoll(ball.x, ball.y, hole!.cup.x, hole!.cup.y) ? 2 : d < 80 ? 1 : 0); }
/** No building on the straight line between two points (so a putt can get there). */
function clearRoll(x0: number, y0: number, x1: number, y1: number) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
  for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; const c = (y | 0) * SIZE + (x | 0); if (world!.hb[c] > 0 || world!.bk[c] > 1) return false; }
  return true;
}
function setClub(i: number) { clubI = i; if (i !== 1) punch = false; updateHud(); }

// ---------- mini-map ----------
const mini = $<HTMLCanvasElement>('mini'), mctx = mini.getContext('2d')!;
let miniBase: HTMLCanvasElement | null = null, miniView = { x: 0, y: 0, s: 1 };
function drawMiniBase() {
  if (!course || !hole) return;
  const P = 132; mini.width = mini.height = P * 2;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of hole.path) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  const side = Math.max(x1 - x0, y1 - y0) + 70, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  miniView = { x: cx - side / 2, y: cy - side / 2, s: P * 2 / side };
  const b = document.createElement('canvas'); b.width = b.height = P * 2; const c = b.getContext('2d')!;
  const as = course.art.width / SIZE;
  c.drawImage(course.art, miniView.x * as, miniView.y * as, side * as, side * as, 0, 0, P * 2, P * 2);
  // shade outside the corridor
  const Z = getZone(hi), img = c.getImageData(0, 0, P * 2, P * 2), d = img.data;
  for (let j = 0; j < P * 2; j++) for (let i = 0; i < P * 2; i++) {
    const x = Math.floor(miniView.x + i / miniView.s), y = Math.floor(miniView.y + j / miniView.s), k = (j * P * 2 + i) * 4;
    const z = x < 0 || y < 0 || x >= SIZE || y >= SIZE ? 255 : Z[y * SIZE + x];
    const f = z === 0 ? 1 : z <= BAND ? 0.72 : 0.42;
    if (f < 1) { d[k] = d[k] * f + 8 * (1 - f); d[k + 1] = d[k + 1] * f + 18 * (1 - f); d[k + 2] = d[k + 2] * f + 46 * (1 - f); }
  }
  c.putImageData(img, 0, 0);
  // building footprints so the blocks read
  c.fillStyle = 'rgba(240,232,214,.9)';
  for (let j = 0; j < P * 2; j += 2) for (let i = 0; i < P * 2; i += 2) {
    const x = Math.floor(miniView.x + i / miniView.s), y = Math.floor(miniView.y + j / miniView.s);
    if (x >= 0 && y >= 0 && x < SIZE && y < SIZE && world!.hb[y * SIZE + x] > 0) c.fillRect(i, j, 2, 2);
  }
  // street names, map style
  // (the canvas shows at ~0.42x, so 19 px letters read as ~8 px; at most three names so the hole stays clear)
  c.font = '700 19px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = 'rgba(20,24,30,.8)'; c.fillStyle = '#fff';
  let nLab = 0;
  for (const l of streetLabels(course.F, 11 / miniView.s, 260 / miniView.s).sort((a, b) => b.w - a.w)) {
    const px = (l.x - miniView.x) * miniView.s, py = (l.y - miniView.y) * miniView.s, hx = Math.abs(Math.cos(l.ang)) * l.len * miniView.s / 2 + 10, hy = Math.abs(Math.sin(l.ang)) * l.len * miniView.s / 2 + 10;
    if (px - hx < 0 || py - hy < 0 || px + hx > P * 2 || py + hy > P * 2 || nLab >= 3) continue;
    nLab++;
    c.setTransform(1, 0, 0, 1, px, py); c.rotate(l.ang); c.strokeText(l.name, 0, 0); c.fillText(l.name, 0, 0);
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
  miniBase = b;
}
function drawMini(land: [number, number] | null) {
  if (!miniBase || !hole) return;
  mctx.drawImage(miniBase, 0, 0);
  const T = (x: number, y: number): [number, number] => [(x - miniView.x) * miniView.s, (y - miniView.y) * miniView.s];
  const [fx, fy] = T(hole.cup.x, hole.cup.y);
  mctx.strokeStyle = '#fff'; mctx.lineWidth = 3; mctx.beginPath(); mctx.moveTo(fx, fy); mctx.lineTo(fx, fy - 22); mctx.stroke();
  mctx.fillStyle = '#e8412c'; mctx.beginPath(); mctx.moveTo(fx + 1, fy - 22); mctx.lineTo(fx + 16, fy - 17); mctx.lineTo(fx + 1, fy - 12); mctx.fill();
  if (land) { const [lx, ly] = T(land[0], land[1]); mctx.strokeStyle = '#fff'; mctx.lineWidth = 3; mctx.beginPath(); mctx.arc(lx, ly, 7, 0, 7); mctx.stroke(); }
  const [bx, by] = T(ball.x, ball.y);
  // camera direction wedge
  mctx.fillStyle = 'rgba(255,255,255,.22)'; mctx.beginPath(); mctx.moveTo(bx, by);
  mctx.arc(bx, by, 40, cam.yaw - 0.45, cam.yaw + 0.45); mctx.fill();
  mctx.fillStyle = '#fff'; mctx.strokeStyle = '#111'; mctx.lineWidth = 2; mctx.beginPath(); mctx.arc(bx, by, 6, 0, 7); mctx.fill(); mctx.stroke();
}

// ---------- first-hole tips ----------
type Tut = 'pull' | 'aim' | 'fly' | 'look' | null;
let tut: Tut = null;
const TIPS: Record<string, string> = {
  pull: '<b>Drag back from the ball</b> and let go to hit. The further you pull, the harder you hit.',
  aim: 'Move <b>slowly</b> to fine-tune the aim, then <b>hold still</b>: the target ring tightens. Pull right back for the <b>power band</b>: more carry, but the target loops. <b>Slide up</b> to cancel.',
  fly: '<b>Tap now</b> for backspin: the ball stops quicker where it lands.',
  look: 'Play the <b>sunlit fairway</b>: half-shade is rough, full shade is out of bounds. Swipe away from the ball to look around, or tap the map for the whole hole.',
};
function setTut(t: Tut) {
  tut = t;
  $('coach').hidden = !t; $('hand').hidden = t !== 'pull';
  if (t) { $('coachText').innerHTML = TIPS[t]; $('coachOk').hidden = t !== 'look'; $('coach').classList.toggle('low', t === 'aim'); }
}
function endTut() { setTut(null); setPref('pp-tut', '1'); }
const tipsParam = /[?&]tips\b/.test(location.search);   // read before the URL is tidied
const introParam = /[?&]intro\b/.test(location.search);   // tests: play the hole intros (normally skipped there)
const tutWanted = () => (getPref('pp-tut', '0') !== '1' && !isTest) || tipsParam;
/** Keeps the pointing hand over the ball while it's the first tip. */
/** A soft pulsing ring round the ball when it's your shot: that's where to touch. */
function placeBallRing() {
  const r = $('ballRing');
  if (mode !== 'aim' || cam.view || drag || paused || !hole) { r.hidden = true; return; }
  const [bx, by] = ballScreen(); r.hidden = false;
  r.style.transform = `translate(${bx}px, ${by}px)`;
  uiTop = Math.min($('clubs').getBoundingClientRect().top, $('hDist').textContent ? $('hDist').getBoundingClientRect().top : 1e9);
}
/**
 * The current hole's pin, always on screen: a tag over the flag while you can see it, and a badge with an arrow
 * pinned to the edge of the screen (clear of the HUD) pointing the way when you can't. Tap the badge to face the pin.
 */
const pinV = new THREE.Vector3();
function placePinMark() {
  const m = $('pinMark');
  const on = !!hole && !paused && $('cardScreen').hidden && (mode === 'aim' || mode === 'moving' || mode === 'wait') && !(cupCam && mode !== 'aim');
  if (!on || !hole || !world) { m.hidden = true; return; }
  const c = village.camera;
  pinV.copy(V3(hole.cup.x, hole.cup.y, terrainAt(world.ground, hole.cup.x, hole.cup.y) + 4.6)).applyMatrix4(c.matrixWorldInverse);
  const W = innerWidth, H = innerHeight;
  const rect = (id: string) => { const e = document.getElementById(id); return e && !e.hidden && e.offsetParent ? e.getBoundingClientRect() : null; };
  const top = (rect('hudTop')?.bottom ?? 70) + 50, bottom = Math.min(uiTop || H - 150, H - 150) - 50;
  const L = 50, R = W - 50;
  const behind = pinV.z > -c.near;
  let sx = 0, sy = 0;
  if (!behind) { const v = pinV.clone().applyMatrix4(c.projectionMatrix); sx = (v.x + 1) / 2 * W; sy = (1 - v.y) / 2 * H; }
  const d = Math.round(distToPin() * YD);
  $('pinDist').textContent = String(d);
  if (!behind && sx > 30 && sx < W - 30 && sy > top - 10 && sy < bottom + 40) {
    m.hidden = false;
    m.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
    // aiming at the pin puts the landing label right on the flag: fade the flag so the label reads
    const le = $('landLabel'), ll = le.hidden ? null : le.getBoundingClientRect(), pr = (m.querySelector('.pm') || m).getBoundingClientRect();
    m.className = ll && ll.left < pr.right && ll.right > pr.left && ll.top < pr.bottom && ll.bottom > pr.top ? 'over dim' : 'over';
    return;
  }
  // off screen: head from the middle of the safe area towards it (or, behind us, the way to turn)
  const cx = (L + R) / 2, cy = (top + bottom) / 2;
  let dx: number, dy: number;
  if (behind) { dx = pinV.x; dy = -pinV.y; if (Math.abs(dx) < 1e-3 && Math.abs(dy) < 1e-3) dy = 1; if (dy < 0) dy = Math.abs(dy) * 0.2; }
  else { dx = sx - cx; dy = sy - cy; }
  const k = Math.min((R - cx) / Math.max(1e-6, Math.abs(dx)), (bottom - cy) / Math.max(1e-6, Math.abs(dy)));
  let x = cx + dx * k, y = cy + dy * k;
  // keep clear of the mini-map and the side buttons
  const mini = rect('mini'), side = rect('hudSide');
  if (mini && x > mini.left - 46 && y < mini.bottom + 46) { if (dy < 0 && Math.abs(dx) < Math.abs(dy) * 2) x = Math.min(x, mini.left - 50); else y = mini.bottom + 50; }
  if (side && x < side.right + 46 && y < side.bottom + 46) { if (dy < 0 && Math.abs(dx) < Math.abs(dy) * 2) x = Math.max(x, side.right + 50); else y = side.bottom + 50; }
  m.hidden = false; m.className = 'edge';
  m.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  $('pinArrow').style.transform = `rotate(${Math.atan2(dy, dx).toFixed(3)}rad)`;
}
function placeHand() {
  if (tut !== 'pull' || mode !== 'aim') { $('hand').hidden = true; return; }
  const [bx, by] = ballScreen(); const h = $('hand'); h.hidden = false;
  h.style.left = bx + 'px'; h.style.top = by + 'px';
}

// ---------- shooting ----------
function shoot(power: number, dx: number, dy: number) {
  if (!world || !hole || mode !== 'aim') return;
  const c = club(), lie = lieAt(world, ball.x, ball.y);
  strokes++; shotCount++; shotStart = { x: ball.x, y: ball.y }; relief = null; houseHit = null;
  shotDir = { x: dx, y: dy }; landedOnce = false;
  launch(ball, c, power, dx, dy, lie, shotCount);
  mode = 'moving'; cam.view = false; $('viewBtn').classList.remove('on'); startChase(); startLead(c);
  village.trailAdd(null); village.showPreview(null, null, 0, []);
  snd.strike(!c.air ? 'putter' : c === PUNCH ? 'punch' : clubI === 0 ? 'driver' : 'wedge', power);
  // a firmer buzz the harder you hit; a putt is just a tap
  vib(c.air ? Math.round(12 + Math.min(1, power) * 26) : 8);
  if (tut === 'aim' || tut === 'pull') setTut(c.air ? 'fly' : 'look');
  else if (c.air) hint('Tap for backspin', 2200);
  updateHud();
}
let shotStart = { x: 0, y: 0 }, landedOnce = false;

function onOutcome(o: Outcome) {
  if (!o) return;
  if (o === 'holed') return holed();
  if (o === 'secret') return foundSecret();
  if (houseHit && houseDrop(hole, o)) return houseBounce();
  const msg = o === 'water' ? 'Splash!' : o === 'flatroof' ? 'Stuck on a flat roof' : o === 'offboard' ? 'Off the table!' : 'Out of bounds';
  penalty(msg);
}
// ---------- the secret hole ----------
const secretKey = () => 'pp-secret-' + normPc(course!.pc);
const secretFound = () => !!course && getPref(secretKey(), '0') === '1';
/** Sinking the hidden cup: no stroke for it, the ball goes back where it was hit from, and the bonus hole unlocks. */
function foundSecret() {
  const first = !secretFound();
  setPref(secretKey(), '1');
  vib([20, 50, 20, 50, 20, 50, 80]); snd.secret();
  mode = 'wait'; strokes--; ball.mode = 'rest'; ball.vx = ball.vy = ball.vz = 0;
  const s = lastExtras!.secret!;
  toast(first ? 'You found the secret cup!' : 'The secret cup again', first ? `Hidden by ${s.name}. A bonus hole is waiting after hole ${course!.holes.length}.` : 'That shot doesn\'t count. Back you go.', 3200);
  updateHud();
  const back = { ...shotStart };
  setTimeout(() => {
    if (!world || !hole) return;
    ball = newBall(back.x, back.y, groundAt(world.ground, back.x, back.y));
    village.trailAdd(null); afterStop();
  }, isTest ? 300 : 2400);
}
/** The bonus hole: from the tee of the hole the secret sits by, to the hidden cup. Added as an extra hole. */
function playSecretHole() {
  const c = course!, s = lastExtras?.secret; if (!s) return;
  const from = c.holes[s.hole].tee;
  const path = roadRoute(c.cls, from, s) as [number, number][];
  const len = pathLen(path), straight = Math.hypot(s.x - from.x, s.y - from.y), avg = (len + straight) / 2;
  const h: Hole = { tee: { x: from.x, y: from.y }, cup: { x: s.x, y: s.y }, par: avg < 150 ? 3 : avg < 285 ? 4 : 5, len, path, name: s.name, ease: c.holes[s.hole].ease };
  if (c.holes.length === 9) c.holes.push(h);
  zones.delete(9); zoneTex.get(9)?.dispose(); zoneTex.delete(9);
  c.scores = c.scores.slice(0, 9);
  village.setZone(getZoneTex(9), false, h.tee, Math.max(250, h.len + 60));
  startHole(9); beginIntro();
  toast('Secret hole', `By ${s.name} · par ${h.par}`, 2400);
}
// ---------- Postman's Round: a time trial over the nine holes ----------
/** The clock runs only while you're playing (aiming, in flight, waiting for a drop), not during cards, walks or menus.
 *  Each shot over par on a hole adds POST_PEN seconds. Best time is kept per postcode. */
const POST_PEN = 10;
let postman: { clock: number; pen: number; over: number; splits: number[] } | null = null;
const postKey = (pc: string) => 'pp-postman-' + normPc(pc);
const postBest = (pc: string) => { const v = +getPref(postKey(pc), '0'); return v > 0 ? v : null; };
function fmtTime(sec: number) {
  const t = Math.max(0, Math.round(sec * 10)) / 10, m = Math.floor(t / 60), r = t - m * 60;
  return `${m}:${r < 10 ? '0' : ''}${r.toFixed(1)}`;
}
const postTotal = () => postman ? postman.clock + postman.pen : 0;
function startPostman() {
  resume = null; postman = { clock: 0, pen: 0, over: 0, splits: [] };
  dropSecretHole(); course!.scores = [];
  endFlyover();
}
function postmanHole(sc: number, par: number) {
  const p = postman!, over = Math.max(0, sc - par);
  p.pen += over * POST_PEN; p.over += over; p.splits[hi] = postTotal();
  const last = hi === course!.holes.length - 1;
  toast(`${scoreName(sc, par)} · ${fmtTime(postTotal())}`, over ? `+${over * POST_PEN} s for ${over} over par` : last ? 'Last hole done' : `On to hole ${hi + 2}`, 1600);
  setTimeout(() => { if (postman && course) last ? postmanDone() : toNextHole(); }, isTest ? 300 : 1400);
}
function postmanDone() {
  mode = 'idle'; hole = null;
  const c = course!, p = postman!, total = postTotal(), prev = postBest(c.pc);
  const rec = prev == null || total < prev - 0.05;
  if (rec) setPref(postKey(c.pc), total.toFixed(1));
  const totS = c.scores.reduce((a, b) => a + b, 0), totP = c.holes.reduce((a, h) => a + h.par, 0);
  showCard(`
    <h2>Postman's Round</h2>
    <p style="margin-bottom:0">${esc(c.name)} · ${esc(c.pc)}</p>
    <div class="big">${fmtTime(total)}</div>
    <p class="small">${fmtTime(p.clock)} on the clock${p.pen ? ` + ${p.pen} s for ${p.over} shot${p.over === 1 ? '' : 's'} over par` : ', no shots over par'} · ${totS} shots (${fmtPar(totS - totP)})</p>
    ${rec ? `<p class="newbest">${prev == null ? 'First time round: that\'s the time to beat' : 'New best round! ' + fmtTime(prev - total) + ' quicker'}</p>` : `<p class="hint">Best ${fmtTime(prev!)}, ${fmtTime(total - prev!)} quicker than this.</p>`}
    <button class="btn" id="postAgainBtn" type="button">Go again</button>
    <button class="btn ghost" id="shareBtn" type="button">Share time</button>
    <button class="btn ghost" id="againBtn" type="button">Normal round</button>
    <button class="btn ghost" id="newBtn" type="button">New postcode</button>`);
  postman = null; updateHud();
  const vsT = challenge?.time;
  if (vsT != null) $('card').querySelector('h2')!.insertAdjacentHTML('afterend', `<p class="verdict${total < vsT ? ' win' : ''}">${total < vsT ? `You beat ${esc(challenge!.name)}'s ${fmtTime(vsT)} by ${fmtTime(vsT - total)}!` : `${esc(challenge!.name)}'s ${fmtTime(vsT)} still stands, by ${fmtTime(total - vsT)}.`}</p>`);
  $('shareBtn').insertAdjacentHTML('beforebegin', nameRow()); bindName();
  const restart = (timed: boolean) => { hideCard(); c.scores = []; postman = timed ? { clock: 0, pen: 0, over: 0, splits: [] } : null; village.setZone(getZoneTex(0), false, c.holes[c.holes.length - 1].cup, 600); startHole(0); if (!timed) beginIntro(); };
  $('postAgainBtn').onclick = () => restart(true);
  $('againBtn').onclick = () => restart(false);
  $('newBtn').onclick = () => { hideCard(); toMenu(); };
  $('shareBtn').onclick = () => {
    const url = shareUrl('pc=' + encodeURIComponent(normPc(c.pc)) + '&c=' + encodeChallenge({ name: nameNow(), time: total }));
    shareText(`📮 Postman's Round · ${c.pc} (${c.name})\nI did the nine holes in ${fmtTime(total)}. Can you deliver faster?`, url);
  };
}
/** Back to the nine holes (after the bonus hole, before replaying the course). */
function dropSecretHole() { if (course && course.holes.length > 9) { course.holes.length = 9; course.scores = course.scores.slice(0, 9); } }
let splashAt = 0;
function penalty(msg: string) {
  vib([30, 40, 30]);
  mode = 'wait'; strokes++; penalties++; ball.mode = 'rest'; ball.vx = ball.vy = ball.vz = 0;
  if (msg !== 'Splash!') snd.ui('penalty'); else if (performance.now() - splashAt > 600) snd.hit('water', 14);
  toast(msg, 'Penalty stroke. Dropped at the nearest point in play.', 1900);
  updateHud();
  const from = { x: ball.x, y: ball.y };
  setTimeout(() => {
    if (!world || !hole) return;
    const p = nearestInPlay(world, from.x, from.y);
    ball = newBall(p.x, p.y, groundAt(world.ground, p.x, p.y));
    village.trailAdd(null); afterStop();
  }, isTest ? 300 : 1200);
}
/** A house knocked the ball out of play on a built-up hole: drop it back in play by where it hit, no penalty. */
function houseBounce() {
  vib([20, 30]); snd.ui('drop');
  mode = 'wait'; ball.mode = 'rest'; ball.vx = ball.vy = ball.vz = 0;
  toast('Unlucky bounce', 'Off a house, so no penalty. Dropped back in play.', 1900);
  updateHud();
  const from = houseHit || { x: ball.x, y: ball.y }; houseHit = null;
  setTimeout(() => {
    if (!world || !hole) return;
    const p = nearestInPlay(world, from.x, from.y);
    ball = newBall(p.x, p.y, groundAt(world.ground, p.x, p.y));
    village.trailAdd(null); afterStop();
  }, isTest ? 300 : 1200);
}
function afterStop() {
  if (!hole || mode === 'done') return;
  relief = world && againstWall(world, ball.x, ball.y, ball.z) ? reliefSpot(world, ball.x, ball.y) : null;
  mode = 'aim'; autoClub(); facePin(); updateHud();
  if (tut === 'fly') setTut('look');
  if (strokes >= 10) { mode = 'done'; finishHole(10, true); return; }
  saveRound();
}
function holed() {
  const c = hole!.cup, g0 = terrainAt(world!.ground, c.x, c.y);
  // carry on from where the ball really was, steered so it drops in (the capture zone is wider than the hole you see)
  const px = prevBall.x - c.x, py = prevBall.y - c.y, d = Math.hypot(px, py), sp = Math.hypot(ball.vx, ball.vy);
  let ux = sp > 0.3 ? ball.vx / sp : Math.cos(Math.atan2(shotDir.y, shotDir.x)), uy = sp > 0.3 ? ball.vy / sp : Math.sin(Math.atan2(shotDir.y, shotDir.x));
  if (d > 0.05) { ux = ux * 0.3 - px / d * 0.7; uy = uy * 0.3 - py / d * 0.7; const n = Math.hypot(ux, uy) || 1; ux /= n; uy /= n; }
  const v = clamp(sp, 1.8, 4.2);
  sink = { x: px, y: py, z: Math.max(0, prevBall.z - g0), vx: ux * v, vy: uy * v, vz: Math.min(0, ball.vz), t: 0, bottom: -1, g0, wallT: 0 };
  const yaw = Math.atan2(uy, ux);
  mode = 'done'; ball.vx = ball.vy = ball.vz = 0;
  village.trailAdd(null);
  placeSink();
  // close by (a putt), glide down to the cup; from far off (a chip-in, a hole in one), cut straight to it
  cupCam = { yaw, t: 0, cut: cam.pos.distanceTo(V3(c.x, c.y, g0)) > 14 };
  updateHud();
}
/** The ball dropping into the cup: a little simulation in the cup's own frame (x, y from its centre, z from the turf). */
let sink: { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; bottom: number; g0: number; wallT: number } | null = null;
let prevBall = { x: 0, y: 0, z: 0 };
function placeSink() { if (!sink || !hole) return; ball.x = hole.cup.x + sink.x; ball.y = hole.cup.y + sink.y; ball.z = sink.g0 + sink.z; }
function updateSink(dt: number) {
  const k = sink; if (!k || !hole) return;
  k.t += dt;
  const n = 6, h = dt / n, R = CUP_VIS_R, rin = R - BALL_R, lip = R - BALL_R * 0.4;
  for (let i = 0; i < n; i++) {
    const r = Math.hypot(k.x, k.y);
    if (k.z >= 0 && r > lip) {
      // still on the turf: rolling up to the lip
      k.z = 0; k.vz = 0;
    } else k.vz -= 9.81 * 1.15 * h;
    k.x += k.vx * h; k.y += k.vy * h; k.z += k.vz * h;
    // the liner: the ball knocks off it, losing most of its pace
    const r2 = Math.hypot(k.x, k.y);
    if (k.z < -0.02 && r2 > rin) {
      const nx = k.x / r2, ny = k.y / r2, vn = k.vx * nx + k.vy * ny;
      k.x = nx * rin; k.y = ny * rin;
      if (vn > 0) {
        k.vx -= nx * vn * 1.4; k.vy -= ny * vn * 1.4; k.vx *= 0.7; k.vy *= 0.7;
        if (vn > 0.35 && k.t - k.wallT > 0.05) { k.wallT = k.t; snd.cupTick(vn); vib(6); }
      }
    }
    // the bottom: a little bounce, then it sits
    if (k.z <= -CUP_DEPTH) {
      k.z = -CUP_DEPTH;
      if (k.bottom < 0) { k.bottom = k.t; bottomOut(); }
      if (k.vz < -0.7) k.vz = -k.vz * 0.25; else k.vz = 0;
      const f = Math.exp(-h * 7); k.vx *= f; k.vy *= f;
    }
  }
  placeSink();
  if (k.bottom < 0 && k.t > 3) { k.z = -CUP_DEPTH; k.bottom = k.t; bottomOut(); }
}
/** Down at the bottom: the plunk and chime, confetti for par or better, the score called out, then the card. */
function bottomOut() {
  const par = hole!.par, d = strokes - par, ace = strokes === 1;
  vib([20, 50, 20, 50, 60]);
  snd.cupDrop(d < 0, ace);
  const c = hole!.cup;
  village.celebrate(c.x, c.y, sink!.g0, ace ? 140 : d <= -2 ? 110 : d === -1 ? 75 : d === 0 ? 40 : 0);
  showCheer(scoreName(strokes, par), starsFor(strokes, par, false), ace ? 'ace' : d < 0 ? 'good' : d === 0 ? 'par' : 'over');
  setTimeout(() => finishHole(strokes, false), isTest && !isFilm ? 200 : ace ? 2600 : 2000);
}
/** The score called out over the cup close-up ("Birdie!") with its stars popping in one by one. */
function showCheer(name: string, stars: number, kind: string) {
  const el = $('cheer');
  el.className = 'cheer ' + kind;
  el.innerHTML = `<b>${esc(name)}</b><span class="cs">${[0, 1, 2].map(i => `<i class="${i < stars ? 'on' : ''}" style="animation-delay:${0.35 + i * 0.16}s">★</i>`).join('')}</span>`;
  el.hidden = false; void el.offsetWidth; el.classList.add('show');
}
function hideCheer() { const el = document.getElementById('cheer'); if (el) { el.hidden = true; el.classList.remove('show'); } }
function scoreName(sc: number, par: number) {
  if (sc === 1) return 'Hole in one!';
  const d = sc - par;
  return ({ '-4': 'Condor!', '-3': 'Albatross!', '-2': 'Eagle!', '-1': 'Birdie!', '0': 'Par', '1': 'Bogey', '2': 'Double bogey', '3': 'Triple bogey' } as Record<string, string>)[d] || (d > 0 ? '+' + d : 'Wow');
}
/** 3 stars for a birdie or better, 2 for par, 1 for bogey or worse; none for a pick-up. */
const starsFor = (sc: number, par: number, pickedUp: boolean) => pickedUp ? 0 : sc < par ? 3 : sc === par ? 2 : 1;
const starRow = (n: number) => '<span class="on">' + '★'.repeat(n) + '</span>' + '☆'.repeat(3 - n);
function finishHole(sc: number, pickedUp: boolean) {
  course!.scores[hi] = sc;
  saveRound();
  if (hi >= 9) return finishSecretHole(sc, pickedUp);
  if (postman) { saveStars(normPc(course!.pc), hi, starsFor(sc, hole!.par, pickedUp)); return postmanHole(sc, hole!.par); }
  const last = hi === course!.holes.length - 1;
  const tot = fmtPar(totalVsPar());
  const n = starsFor(sc, hole!.par, pickedUp), prev = saveStars(normPc(course!.pc), hi, n);
  showCard(`
    <div class="stars" aria-label="${n} of 3 stars">${starRow(n)}</div>
    <h2>${pickedUp ? 'Picked up' : scoreName(sc, hole!.par)}</h2>
    <p>${sc} shot${sc === 1 ? '' : 's'} on a par ${hole!.par}${pickedUp ? ' (10 shot limit)' : ''}. You're ${tot === 'E' ? 'level par' : tot} after ${hi + 1}.</p>
    ${challenge?.scores ? `<p class="vs">${esc(challenge.name)} took ${challenge.scores[hi]} here · ${vsWord(course!.scores.slice(0, hi + 1).reduce((a, b) => a + b, 0) - challenge.scores.slice(0, hi + 1).reduce((a, b) => a + b, 0), esc(challenge.name))}</p>` : ''}
    ${n > prev && prev > 0 ? '<p class="newbest">New best on this hole</p>' : n < 3 ? `<p class="hint">${n === 2 ? 'Birdie it' : 'Make par'} for ${n === 2 ? 'three stars' : 'two stars'}.</p>` : ''}
    <button class="btn" id="nextBtn" type="button">${last ? 'See scorecard' : 'Hole ' + (hi + 2) + ' →'}</button>
    <button class="btn ghost" id="retryBtn" type="button">Retry hole ${hi + 1}</button>`);
  $('nextBtn').onclick = () => { hideCard(); last ? scorecard() : toNextHole(); };
  $('retryBtn').onclick = () => { hideCard(); delete course!.scores[hi]; startHole(hi); beginIntro(); };
}
function finishSecretHole(sc: number, pickedUp: boolean) {
  const n = starsFor(sc, hole!.par, pickedUp); saveStars(normPc(course!.pc), 9, n);
  showCard(`
    <div class="stars" aria-label="${n} of 3 stars">${starRow(n)}</div>
    <h2>${pickedUp ? 'Picked up' : scoreName(sc, hole!.par)}</h2>
    <p>${sc} shot${sc === 1 ? '' : 's'} on the secret par ${hole!.par} by ${esc(hole!.name)}.</p>
    <button class="btn" id="retryBtn" type="button">Play it again</button>
    <button class="btn ghost" id="againBtn" type="button">Play this course again</button>
    <button class="btn ghost" id="newBtn" type="button">New postcode</button>`);
  $('retryBtn').onclick = () => { hideCard(); delete course!.scores[9]; startHole(9); beginIntro(); };
  $('againBtn').onclick = () => { hideCard(); dropSecretHole(); course!.scores = []; clearRound(); village.setZone(getZoneTex(0), false, course!.holes[8].cup, 600); startHole(0); beginIntro(); };
  $('newBtn').onclick = () => { hideCard(); dropSecretHole(); toMenu(); };
}
function toNextHole() {
  const next = hi + 1, nh = course!.holes[next];
  const pts = roadRoute(course!.cls, hole!.cup, nh.tee) as [number, number][];
  const L = pathLen(pts);
  mode = 'glide'; glide = { pts, L, t: 0, dur: isTest ? 0.6 : clamp(1.6 + L / 22, 2.4, 5), next };
  village.setZone(getZoneTex(next), false, hole!.cup, Math.max(250, nh.len + 60));
  village.setFlags(next, false);
  const mid = pointAlong(pts, L / 2);
  const street = streetNear(course!.F, mid[0], mid[1], 30) || streetNear(course!.F, nh.tee.x, nh.tee.y, 40);
  toast(street ? `Along ${street}` : 'To the next tee', `Hole ${next + 1}${nh.name ? ' · ' + nh.name : ''}`, 2200);
}
function scorecard() {
  mode = 'idle'; hole = null;
  const c = course!;
  const totS = c.scores.reduce((a, b) => a + b, 0), totP = c.holes.reduce((a, h) => a + h.par, 0);
  const rec = saveBest(c.pc, c.name, totS - totP);
  clearRound();
  const pars = c.holes.slice(0, 9).map(h => h.par), scores = c.scores.slice(0, 9);
  const daily = isDaily(), n = dayNumber(), firstToday = daily && saveDaily({ n, pc: c.pc, scores, pars }), st = streak(n);
  const ch = challenge?.scores ? challenge : null, theirs = ch ? ch.scores!.reduce((a, b) => a + b, 0) : 0;
  const verdict = ch ? (totS < theirs ? `You beat ${esc(ch.name)} by ${theirs - totS}!` : totS > theirs ? `${esc(ch.name)} wins by ${totS - theirs}. Have another go?` : `Level with ${esc(ch.name)}. Play it off?`) : '';
  const cls = (s: number, p: number) => s - p <= -2 ? 'uu' : s - p === -1 ? 'u' : s - p === 0 ? '' : s - p === 1 ? 'o' : 'oo';
  showCard(`
    <h2>${esc(c.name)}</h2>
    <p style="margin-bottom:0">${esc(c.pc)}</p>
    <div class="big">${totS} <span style="font-size:24px;color:var(--mute)">(${fmtPar(totS - totP)})</span></div>
    ${rec ? '<p style="color:var(--green);margin:4px 0 0;font-weight:700">New best for this postcode!</p>' : ''}
    <p class="stars small">★ ${bestStars(normPc(c.pc)).reduce((a, b) => a + (b || 0), 0)} of ${c.holes.length * 3} stars on this course</p>
    ${daily ? `<div class="dailyRes"><b>Daily #${n}</b> ${firstToday ? '' : '<small>(your first round today is the one that counts)</small>'}<div class="grid">${grid(scores, pars)}</div>${st ? `<div class="streak">🔥 ${st}-day streak${bestStreak() > st ? ` · best ${bestStreak()}` : ''}</div>` : ''}</div>` : ''}
    ${ch ? `<p class="verdict${totS < theirs ? ' win' : ''}">${verdict}</p>` : ''}
    <table><thead><tr><th>Hole</th><th class="l">Street</th><th>Par</th><th>Score</th>${ch ? `<th>${esc(ch.name.slice(0, 8))}</th>` : ''}</tr></thead><tbody>
    ${c.holes.map((h, i) => `<tr><td>${i + 1}</td><td class="l">${esc(h.name || '–')}</td><td>${h.par}</td><td class="s"><span class="${cls(c.scores[i], h.par)}">${c.scores[i]}</span></td>${ch ? `<td class="s"><span class="${cls(ch.scores![i], h.par)}">${ch.scores![i]}</span></td>` : ''}</tr>`).join('')}
    </tbody><tfoot><tr><td>Total</td><td></td><td>${totP}</td><td>${totS}</td>${ch ? `<td>${theirs}</td>` : ''}</tr></tfoot></table>
    ${nameRow()}
    ${lastExtras?.secret && secretFound() ? '<button class="btn" id="secretBtn" type="button">★ Play the secret hole</button>' : lastExtras?.secret ? `<p class="hint">Rumour has it there's a hidden cup near ${esc(lastExtras.secret.name)}.</p>` : ''}
    <button class="btn${lastExtras?.secret && secretFound() ? ' ghost' : ''}" id="shareBtn" type="button">${ch ? 'Send it back' : 'Challenge a friend'}</button>
    <button class="btn ghost" id="againBtn" type="button">Play this course again</button>
    <button class="btn ghost" id="newBtn" type="button">New postcode</button>`);
  bindName();
  $('shareBtn').onclick = () => {
    // the link carries your hole-by-hole card, so whoever opens it plays against you
    const code = encodeChallenge({ name: nameNow(), scores, daily: daily ? n : undefined });
    const url = shareUrl((daily ? 'daily=' + n : 'pc=' + encodeURIComponent(normPc(c.pc))) + '&c=' + code);
    const head = daily ? `⛳ Postcode Par Daily #${n} · ${c.pc}` : `⛳ Postcode Par · ${c.pc} (${c.name})`;
    shareText(`${head}\nI went round in ${totS} (${fmtPar(totS - totP)})${daily && st > 1 ? ` · 🔥 ${st} days` : ''}\n${grid(scores, pars)}\n${ch ? (totS <= theirs ? `Your move, ${ch.name}.` : `Rematch, ${ch.name}?`) : 'Can you beat it?'}`, url);
  };
  $('againBtn').onclick = () => { hideCard(); c.scores = []; clearRound(); village.setZone(getZoneTex(0), false, c.holes[c.holes.length - 1].cup, 600); startHole(0); };
  $('newBtn').onclick = () => { hideCard(); toMenu(); };
  const sb = document.getElementById('secretBtn'); if (sb) sb.onclick = () => { hideCard(); playSecretHole(); };
}

// ---------- input ----------
const cv = $<HTMLCanvasElement>('c');
interface Drag {
  kind: 'shot' | 'look'; t0: number; x0: number; y0: number; x: number; y: number; phi: number; lastRaw: number; lastT: number; maxLen: number; started: boolean; id: number;
  /** look drags: which way the swipe went first (turn or tilt), and recent turns for the glide after letting go */
  axis?: 'turn' | 'tilt' | null; turns?: { t: number; a: number }[];
  /** steady aim: when and where the finger last moved more than STILL_PX */
  stillT?: number; ax?: number; ay?: number; honed?: boolean;
  /** when the drag crossed into the power band (null while below it) */
  bandT?: number | null;
}
let drag: Drag | null = null;
const pointers = new Map<number, { x: number; y: number }>();
let pinch: { d: number; dist: number; ang: number; yaw: number } | null = null;
let previewDirty = true;

function ballScreen(): [number, number] {
  const v = V3(ball.x, ball.y, ball.z + BALL_R).project(village.camera);
  return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight];
}
const CANCEL_UP = 46;
const BALL_HIT = 64;   // px around the ball that start a shot (a fingertip plus some slack)   // px above where the drag started = slide up to cancel
interface Shot { power: number; len: number; dx: number; dy: number; cancel: boolean; up: boolean; wob: number; carry: number; band: boolean }
/**
 * Aiming, in two bands. Up to BAND_AT of a full pull, the pull sets the carry (all of it at BAND_AT) and the target
 * only sways a little, and settles while you hold your finger still: the ring halves every SETTLE_HALF seconds
 * (down to SETTLE_MIN). Past BAND_AT is the power band: BAND_BONUS more carry, but the target runs round a fixed
 * figure-eight (BAND_LOOP seconds a lap, the same every time) that holding still doesn't calm. It's straight and
 * on distance where the loop crosses itself, a quarter and three quarters of a lap after you enter the band.
 */
const BAND_AT = 0.85, BAND_OUT = 0.82, BAND_BONUS = 0.12, BAND_LOOP = 1.6;
const SETTLE_HALF = 0.35, SETTLE_MIN = 0.1, STILL_PX = 4;
/**
 * The power band homes in too, but more slowly: held still, its loop shrinks over BAND_HONE seconds to BAND_FLOOR of its size
 * (and starts smaller than before: BAND_SIZE of a normal full-power sway, with less forward-and-back).
 */
const BAND_HONE = 2.0, BAND_FLOOR = 0.15, BAND_SIZE = 0.7, BAND_DEPTH = 0.35;
const pullOf = (d: Drag) => Math.hypot(d.x0 - d.x, d.y0 - d.y) / (Math.min(innerWidth, innerHeight) * 0.42);
/** 1 while the finger is moving, falling towards SETTLE_MIN while it's held still. */
function settleOf(d: Drag) {
  if (d.stillT == null) return 1;
  return Math.max(SETTLE_MIN, Math.pow(0.5, (performance.now() - d.stillT) / 1000 / SETTLE_HALF));
}
/** 1 while the finger moves in the power band, easing down to BAND_FLOOR over BAND_HONE seconds of holding still. */
function bandSettleOf(d: Drag) {
  if (d.stillT == null || d.bandT == null) return 1;
  const s = clamp((performance.now() - Math.max(d.stillT, d.bandT)) / 1000 / BAND_HONE, 0, 1), e = s * s * (3 - 2 * s);
  return 1 - (1 - BAND_FLOOR) * e;
}
/** The shot the drag describes right now, including the target wobble on long shots (time your release). */
/** Notes finger movement (for the settling target) and crossings in and out of the power band. */
function trackSteady(d: Drag, now: number) {
  if (d.ax == null || Math.hypot(d.x - d.ax, d.y - (d.ay ?? d.y)) > STILL_PX) { d.ax = d.x; d.ay = d.y; d.stillT = now; }
  if (!club().air) { d.bandT = null; return; }
  const f = pullOf(d);
  if (d.bandT == null && f >= BAND_AT && !(d.y0 - d.y > CANCEL_UP)) {
    d.bandT = now; vib(12); snd.ui('band');
    if (tut === 'aim' && !bandTipShown) { bandTipShown = true; toast('Power band', 'More carry, but the target loops. Hold still for a couple of seconds and it homes in.', 2600); }
  } else if (d.bandT != null && f < BAND_OUT) { d.bandT = null; d.honed = false; vib(6); }
}
let bandTipShown = false;
function shotFromDrag(d: Drag, wobble = true): Shot {
  const len = Math.hypot(d.x0 - d.x, d.y0 - d.y), up = d.y0 - d.y > CANCEL_UP;
  const c = club(), lie = world ? lieAt(world, ball.x, ball.y) : FAIR;
  const band = c.air && d.bandT != null;
  // lofted clubs reach full carry at BAND_AT of a full pull; the putter keeps the whole pull
  let power = band ? 1 + BAND_BONUS : clamp(pullOf(d) / (c.air ? BAND_AT : 1), 0, 1);
  const fx = Math.cos(cam.yaw), fy = Math.sin(cam.yaw), rx = -fy, ry = fx;
  let phi = d.phi;
  const carry = c.air ? carryFor(c, power, lie) : Math.max(1, power * power * c.vmax * c.vmax / 7);
  // putts snap onto the pin when you're within a hair of it
  let dx = rx * Math.sin(phi) + fx * Math.cos(phi), dy = ry * Math.sin(phi) + fy * Math.cos(phi);
  if (c === CLUBS[2] && hole) {
    const tp = Math.atan2(hole.cup.y - ball.y, hole.cup.x - ball.x), a = Math.atan2(dy, dx);
    let da = tp - a; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    if (Math.abs(da) < 0.03) { dx = Math.cos(tp); dy = Math.sin(tp); }
  }
  // the target sways more the harder you hit (and from a bad lie)
  // built-up holes sway later and less: the fairways between the houses are narrow enough already
  const ease = hole?.ease || 0, on = 0.45 + 0.1 * ease;
  let k = c.air ? Math.max(0, (Math.min(power, 1) - on) / (1 - on)) * 0.075 * (1 - 0.4 * ease) : Math.max(0, (power - 0.6) / 0.4) * 0.05;
  if (lie === ROUGH || lie === HEAVY) k *= 1.4;
  // below the band, holding still steadies the target; in the band it never does
  const wob = carry * k * (band ? BAND_SIZE * bandSettleOf(d) : settleOf(d));
  const TAU = Math.PI * 2;
  if (wobble && wob > 0.05 && d.started) {
    let lat: number, dep: number;
    if (band) {
      // the figure-eight, starting at its widest point
      const u = TAU * ((performance.now() - d.bandT!) / 1000 / BAND_LOOP + 0.25);
      lat = wob * Math.sin(u); dep = wob * BAND_DEPTH * Math.sin(2 * u);
    } else {
      const t = (performance.now() - d.t0) / 1000;
      lat = wob * (0.75 * Math.sin(TAU * 0.55 * t) + 0.25 * Math.sin(TAU * 1.37 * t + 1));
      dep = wob * 0.6 * (0.7 * Math.sin(TAU * 0.41 * t + 2) + 0.3 * Math.sin(TAU * 1.13 * t));
    }
    const a = Math.atan2(dy, dx) + Math.atan2(lat, carry);
    dx = Math.cos(a); dy = Math.sin(a);
    power = clamp(power * (1 + dep / carry), 0.02, band ? 1 + BAND_BONUS * 1.6 : 1.06);
  }
  return { power, len, dx, dy, cancel: up || len < 24, up, wob, carry, band };
}
function dragEnd() { drag = null; pv = null; zoneCentre = null; village.showZone(null, 0); $('cancelZone').classList.remove('on'); $('aimSvg').classList.remove('on'); $('landLabel').hidden = true; village.showPreview(null, null, 0, []); }

cv.addEventListener('pointerdown', e => {
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  try { cv.setPointerCapture(e.pointerId); } catch { /* ignore */ }
  spin = null;   // a touch catches a gliding turn
  if (paused || !$('cardScreen').hidden) return;
  if (mode === 'flyover') { endFlyover(); return; }
  if (mode === 'intro') { endHoleIntro(); return; }
  if (mode === 'moving' && ball.mode === 'air' && club().air && !ball.spin && ball.impacts === 0) {
    ball.spin = 1; toast('Backspin!', undefined, 900); hint(null); snd.ui('spin'); vib(10); if (tut === 'fly') setTut('look'); return;
  }
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), dist: cam.view ? ex.dist : cam.dist, ang: Math.atan2(b.y - a.y, b.x - a.x), yaw: cam.view ? ex.yaw : cam.yawT };
    dragEnd(); return;
  }
  if (mode !== 'aim') return;
  const [bx, by] = ballScreen();
  // only a touch on (or right next to) the ball takes a shot; anywhere else looks around
  const nearBall = Math.hypot(e.clientX - bx, e.clientY - by) < BALL_HIT;
  drag = { kind: nearBall && !cam.view ? 'shot' : 'look', t0: performance.now(), x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, phi: 0, lastRaw: 0, lastT: performance.now(), maxLen: 0, started: false, id: e.pointerId };
});
cv.addEventListener('pointermove', e => {
  const prev = pointers.get(e.pointerId); pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && pointers.size >= 2) {
    const [a, b] = [...pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
    if (cam.view) {
      ex.dist = clamp(pinch.dist * pinch.d / Math.max(20, d), 25, 900);
      let da = Math.atan2(b.y - a.y, b.x - a.x) - pinch.ang; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      ex.yaw = pinch.yaw - da; return;
    }
    cam.dist = clamp(pinch.dist * pinch.d / Math.max(20, d), 8, 140); cam.height = cam.dist * 0.42;
    // twist two fingers to turn while aiming, as in the map view
    if (mode === 'aim') { let da = Math.atan2(b.y - a.y, b.x - a.x) - pinch.ang; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; cam.yawT = cam.yaw = pinch.yaw - da; }
    return;
  }
  if (!drag || drag.id !== e.pointerId) return;
  if (drag.kind === 'look' && cam.view && prev) {
    // pan: the ground follows the finger
    const k = ex.dist * 1.15 / innerHeight, fx = Math.cos(ex.yaw), fy = Math.sin(ex.yaw);
    const mx = -(e.clientX - prev.x) * k, my = (e.clientY - prev.y) * k / Math.max(0.4, Math.sin(ex.tilt));
    ex.x = clamp(ex.x + (-fy) * mx + fx * my, -40, SIZE + 40); ex.y = clamp(ex.y + fx * mx + fy * my, -40, SIZE + 40);
    drag.x = e.clientX; drag.y = e.clientY; return;
  }
  if (drag.kind === 'look') {
    // decide once, from the first few pixels, whether this swipe turns or tilts, so a sideways swipe doesn't drift up or down
    if (!drag.axis) {
      const ax = e.clientX - drag.x0, ay = e.clientY - drag.y0;
      if (Math.hypot(ax, ay) > 9) drag.axis = Math.abs(ax) >= Math.abs(ay) * 0.8 ? 'turn' : 'tilt';
    }
    if (prev && drag.axis === 'turn') {
      const da = -(e.clientX - prev.x) * turnPerPx(), now = performance.now();
      cam.yawT += da; cam.yaw = cam.yawT;
      (drag.turns ||= []).push({ t: now, a: da });
      while (drag.turns.length && now - drag.turns[0].t > 110) drag.turns.shift();
    } else if (prev && drag.axis === 'tilt') cam.height = clamp(cam.height + (e.clientY - prev.y) * 0.08, 3, 80);
    drag.x = e.clientX; drag.y = e.clientY; return;
  }
  const now = performance.now(), moved = Math.hypot(e.clientX - drag.x, e.clientY - drag.y), sp = moved / Math.max(1, now - drag.lastT);
  drag.x = e.clientX; drag.y = e.clientY; drag.lastT = now;
  const sx = drag.x0 - drag.x, sy = drag.y0 - drag.y, len = Math.hypot(sx, sy);
  const raw = Math.atan2(sx, -sy); // 0 = straight ahead (pulling straight down)
  if (len > 12) {
    if (!drag.started) { drag.started = true; drag.phi = raw; }
    else {
      let d = raw - drag.lastRaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      // slow drags give fine aim
      const gain = sp < 0.25 ? 0.3 : sp < 0.6 ? 0.6 : 1;
      drag.phi += d * gain;
    }
    drag.lastRaw = raw;
  }
  drag.maxLen = Math.max(drag.maxLen, len);
  trackSteady(drag, now);
  if (tut === 'pull' && len > 40) setTut('aim');
  previewDirty = true;
});
const up = (e: PointerEvent) => {
  pointers.delete(e.pointerId);
  if (pointers.size < 2) pinch = null;
  if (!drag || drag.id !== e.pointerId) return;
  const d = drag; dragEnd();
  if (d.kind === 'look' && d.axis === 'turn' && d.turns && d.turns.length > 1 && mode === 'aim' && !cam.view) {
    // the speed over the last ~0.1 s carries on as a glide; a finger that stopped before lifting doesn't glide
    const now = performance.now(), last = d.turns[d.turns.length - 1];
    const span = Math.max(16, now - d.turns[0].t), v = d.turns.reduce((a, x) => a + x.a, 0) / span * 1000;
    if (now - last.t < 60 && Math.abs(v) > 1.2) spin = { v: clamp(v * SPIN_KEEP, -SPIN_MAX, SPIN_MAX) };
  }
  if (d.kind !== 'shot' || mode !== 'aim') return;
  const s = shotFromDrag(d);
  if (s.cancel || s.power < 0.05) { if (d.maxLen > 40 || s.up) { toast('Shot cancelled', tut ? 'That’s how you back out. Pull back from the ball again.' : undefined, tut ? 1800 : 900); vib(8); snd.ui('cancel'); } if (tut === 'aim') setTut('pull'); return; }
  shoot(s.power, s.dx, s.dy);
};
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', e => { pointers.delete(e.pointerId); pinch = null; dragEnd(); });
cv.addEventListener('wheel', e => { if (cam.view) { ex.dist = clamp(ex.dist * (1 + e.deltaY * 0.001), 25, 900); e.preventDefault(); return; } cam.dist = clamp(cam.dist * (1 + e.deltaY * 0.001), 8, 140); cam.height = cam.dist * 0.42; e.preventDefault(); }, { passive: false });

// ---------- preview ----------
interface Pv { land: [number, number, number] | null; text: string; cls: string; power: number; cancel: boolean; up: boolean; band?: boolean }
let aimLift = 0;
let pv: Pv | null = null, zoneCentre: [number, number, number] | null = null;
/** Re-simulates the shot (every frame while aiming: the target sways on long shots). */
function updatePreview() {
  if (!drag || drag.kind !== 'shot' || mode !== 'aim' || !world) { pv = null; return; }
  // a click when the power band has homed in all the way (checked every frame: holding still sends no pointer moves)
  if (drag.bandT != null && !drag.honed && bandSettleOf(drag) <= BAND_FLOOR + 0.01) { drag.honed = true; vib(8); snd.ui('band'); }
  else if (drag.honed && bandSettleOf(drag) > 0.5) drag.honed = false;
  const s = shotFromDrag(drag);
  if (s.cancel) {
    village.showPreview(null, null, 0, []); village.showZone(null, 0);
    pv = { land: null, text: s.up ? '✕ Let go to cancel' : drag.maxLen > 40 ? 'Let go to cancel' : '', cls: s.up ? 'bad' : '', power: s.up ? 0 : s.power, cancel: true, up: s.up };
    return;
  }
  const c = club(), lie = lieAt(world, ball.x, ball.y);
  // the steady centre of the target zone (only needs redoing when the drag changes)
  if (previewDirty) {
    previewDirty = false;
    zoneCentre = null;
    if (s.wob > 0.5 && c.air) {
      const n = shotFromDrag(drag, false), b0 = newBall(ball.x, ball.y, ball.z);
      launch(b0, c, n.power, n.dx, n.dy, lie, shotCount + 1);
      const r0 = simulate(world, b0, 14, 1 / 30), f0 = r0.evs.find(e => e.k === 'ground' || e.k === 'roof' || e.k === 'water');
      if (f0) zoneCentre = [f0.x, f0.y, f0.z];
    }
  }
  village.showZone(zoneCentre, s.wob * 1.15);
  const b = { ...ball, treeHits: new Set<number>() } as Ball;
  launch(b, c, s.power, s.dx, s.dy, lie, shotCount + 1);
  const sim = simulate(world, b, c.air ? 14 : 20, 1 / 60);
  // cut the arc after the first impact plus a couple of bounces
  const contacts = sim.evs.filter(e => e.k !== 'holed');
  let cut = sim.pts.length;
  let land: [number, number, number] | null = null, first: Ev | null = null, hitWall = false, hitTree = false, hitHedge = false;
  if (c.air) {
    // the landing spot is the first touch of ground, roof or water; note walls and trees on the way
    const i = contacts.findIndex(e => e.k === 'ground' || e.k === 'roof' || e.k === 'water');
    hitWall = contacts.slice(0, i < 0 ? contacts.length : i).some(e => e.k === 'wall' || e.k === 'trunk');
    hitTree = contacts.slice(0, i < 0 ? contacts.length : i).some(e => e.k === 'tree');
    hitHedge = contacts.slice(0, i < 0 ? contacts.length : i).some(e => e.k === 'hedge');
    first = i >= 0 ? contacts[i] : null;
    if (first) {
      land = [first.x, first.y, first.z];
      const third = contacts[i + 3];
      if (third) { let bi = 0, bd = 1e9; sim.pts.forEach((p, j) => { const d = Math.hypot(p[0] - third.x, p[1] - third.y); if (d < bd) { bd = d; bi = j; } }); cut = bi + 1; }
    }
  }
  if (!land) { const e = sim.end; land = [e.x, e.y, e.z]; }
  // what kind of spot is it?
  let kind = 'play';
  if (first?.k === 'water' || sim.out === 'water') kind = 'water';
  else if (first?.k === 'roof') kind = first.s ? 'flat' : 'roof';
  if (kind === 'play' && hitTree) kind = 'tree';
  if (kind === 'play' && hitWall) kind = 'wall';
  if (kind === 'play' && hitHedge) kind = 'hedge';
  if (!c.air && sim.evs.some(e => e.k === 'hedge')) kind = 'hedge';
  if (kind === 'play' || kind === 'tree' || kind === 'roof' || kind === 'wall' || kind === 'hedge') {
    const z = zoneKind(zoneAt(world, land[0], land[1]));
    if (z !== 'play') kind = z === 'rough' ? (kind === 'play' ? 'rough' : kind) : 'out';
  }
  if (sim.out === 'offboard') kind = 'out';
  const col = kind === 'play' ? 0xffffff : kind === 'out' || kind === 'water' || kind === 'flat' ? 0xff4b3a : 0xffa23a;
  const carry = Math.hypot(land[0] - ball.x, land[1] - ball.y);
  // a symbol as well as a colour, so the verdict reads without colour vision
  const sev = col === 0xffffff ? 'good' : col === 0xff4b3a ? 'bad' : 'warn';
  const text = ({ good: '✓ ', warn: '⚠ ', bad: '✕ ' } as Record<string, string>)[sev] + yds(carry) +
    ({ play: '', rough: ' · rough', out: ' · out of bounds', water: ' · water', flat: ' · flat roof', roof: ' · on a roof', tree: ' · trees', wall: ' · off a wall', hedge: ' · into a hedge' } as Record<string, string>)[kind];
  const bounces = contacts.slice(1, 4).filter(e => e.k === 'ground' || e.k === 'roof').map(e => [e.x, e.y, e.z] as [number, number, number]);
  // putts show just the roll line and the label: no landing ring
  village.showPreview(sim.pts.slice(0, cut), c.air ? land : null, col, c.air ? bounces : [], sev);
  pv = { land, text: s.band ? text.slice(0, 2) + '⚡ ' + text.slice(2) : text, cls: col === 0xffffff ? '' : col === 0xff4b3a ? 'bad' : 'warn', power: Math.min(1, s.power), cancel: false, up: false, band: s.band };
}
/** Positions the power ring, pull line and landing label (every frame, after the camera moved). */
function placeOverlay() {
  const svg = $('aimSvg'), lab = $('landLabel');
  if (!drag || drag.kind !== 'shot' || !pv) { svg.classList.remove('on'); lab.hidden = true; $('cancelZone').classList.remove('on'); return; }
  const [bx, by] = ballScreen();
  svg.classList.add('on');
  const R = 26, a = Math.min(pv.power, 0.999) * Math.PI * 2;
  const ex = bx + Math.sin(a) * R, ey = by - Math.cos(a) * R;
  $('pwr').setAttribute('d', `M ${bx} ${by - R} A ${R} ${R} 0 ${a > Math.PI ? 1 : 0} 1 ${ex} ${ey}`);
  $('pwr').setAttribute('stroke', pv.cancel ? '#9aa3b4' : pv.band ? '#ffcb3d' : pv.power > .9 ? '#ff8a3d' : '#fffaf0');
  $('pwr').setAttribute('stroke-width', pv.band ? '8' : '6');
  $('pwrBg').setAttribute('cx', String(bx)); $('pwrBg').setAttribute('cy', String(by));
  const line = $('pull');
  line.setAttribute('x1', String(drag.x0)); line.setAttribute('y1', String(drag.y0)); line.setAttribute('x2', String(drag.x)); line.setAttribute('y2', String(drag.y));
  $('cancelZone').classList.toggle('on', true); $('cancelZone').classList.toggle('armed', pv.up);
  $('cancelZone').style.top = Math.max(70, drag.y0 - CANCEL_UP - 34) + 'px';
  if (!pv.text) { lab.hidden = true; return; }
  let x = bx, y = by - 50;
  if (pv.up) { x = drag.x; y = drag.y - 40; }
  if (pv.land) {
    const v = V3(pv.land[0], pv.land[1], pv.land[2] + 4).project(village.camera);
    if (v.z >= 1) { lab.hidden = true; return; }
    x = (v.x + 1) / 2 * innerWidth; y = (1 - v.y) / 2 * innerHeight;
  }
  lab.hidden = false; lab.textContent = pv.text; lab.className = 'land ' + pv.cls;
  const half = lab.offsetWidth / 2 + 8;
  lab.style.left = clamp(x, half, innerWidth - half) + 'px'; lab.style.top = clamp(y, 200, innerHeight - 150) + 'px';
}

// ---------- buttons ----------
$<HTMLFormElement>('pcForm').onsubmit = e => { e.preventDefault(); $('pcIn').blur(); startCourse($<HTMLInputElement>('pcIn').value); };
$('locBtn').onclick = () => {
  if (!navigator.geolocation) { $('err').textContent = 'Location is not available on this device.'; return; }
  const p = new Promise<Geo>((res, rej) => navigator.geolocation.getCurrentPosition(
    pos => reverseGeocode(pos.coords.latitude, pos.coords.longitude).then(res, rej),
    () => rej(new Error('Location permission was denied. Type a postcode instead.')), { enableHighAccuracy: false, timeout: 15000 }));
  startCourse(null, p);
};
document.querySelectorAll<HTMLButtonElement>('#clubs button[data-c]').forEach(b => b.onclick = () => { if (mode === 'aim') setClub(+b.dataset.c!); });
$('reliefBtn').onclick = () => { takeRelief(); };
$('punchBtn').onclick = () => { if (mode === 'aim' && clubI === 1) { punch = !punch; updateHud(); toast(punch ? 'Punch shot' : 'Normal wedge', punch ? 'Low and running: goes under trees' : 'High and soft', 1100); } };
$('viewBtn').onclick = () => { if (!hole || mode !== 'aim') return; if (cam.view) stopExplore(); else startExplore(); };
// tap the mini-map to explore that spot
$('mini').addEventListener('click', e => {
  if (!hole || mode !== 'aim') return;
  const r = $('mini').getBoundingClientRect(), px = (e.clientX - r.left) / r.width * mini.width, py = (e.clientY - r.top) / r.height * mini.height;
  startExplore({ x: miniView.x + px / miniView.s, y: miniView.y + py / miniView.s });
});
$('pinMark').onclick = () => { if ($('pinMark').className === 'edge') $('pinBtn').click(); };
$('pinBtn').onclick = () => { if (hole && mode === 'aim') { stopExplore(); cam.dist = 20; cam.height = 8.5; } };
$('skipIntro').onclick = () => endFlyover();
$('coachOk').onclick = () => endTut();
$('coachSkip').onclick = () => endTut();
$('newRound').onclick = () => { resume = null; clearRound(); endFlyover(); };
$('postmanBtn').onclick = () => startPostman();
$('windChip').onclick = () => {
  if (!weather.live) return;
  toast(`${weather.icon} ${weather.label}`, `Wind ${mph(weather.windSpeed)} mph from the ${compass(weather.windFrom)}${weather.gusts > weather.windSpeed + 2 ? `, gusting ${mph(weather.gusts)}` : ''}${weather.rain > 0.05 ? ' · wet greens roll slower' : weather.snow > 0.01 ? ' · snow: the ball barely rolls' : ''}`, 2600);
};
/** One settings row: a label on the left, its current value (or an on/off switch) on the right. */
const setRow = (id: string, v: string | boolean) => {
  const e = $(id).querySelector('.v')!; e.className = 'v' + (typeof v === 'boolean' ? ' sw' + (v ? ' on' : '') : ''); e.textContent = typeof v === 'boolean' ? '' : v;
  $(id).setAttribute('aria-pressed', typeof v === 'boolean' ? String(v) : 'false');
};
const row = (id: string, label: string) => `<button class="set" id="${id}" type="button"><span>${label}</span><span class="v"></span></button>`;
$('menuBtn').onclick = () => {
  if (!course) return; paused = true;
  showCard(`<div class="card-h"><h2>Paused</h2><p>${esc(course.name)} · ${esc(course.pc)}</p></div>
    <button class="btn" id="resBtn" type="button">Resume</button>
    <div class="sets">
    ${row('muteBtn', 'Sound')}${row('ambBtn', 'Street sounds')}${canVibrate ? row('hapBtn', 'Vibration') : ''}${row('wxBtn', 'Live weather')}${row('lightBtn', 'Light')}${row('tiltBtn', 'Miniature blur')}${row('qualBtn', 'Graphics')}
    </div>
    <div class="pair"><button class="btn ghost" id="tipsBtn" type="button">Show tips again</button><button class="btn ghost danger" id="quitBtn" type="button">Quit to menu</button></div>`);
  setRow('muteBtn', !muted); setRow('ambBtn', snd.ambOn && !muted); if (canVibrate) setRow('hapBtn', haptics); setRow('wxBtn', weatherOn); setRow('lightBtn', LIGHTS[lightMode]); setRow('tiltBtn', village.tilt); setRow('qualBtn', LOOKS[look]);
  $('resBtn').onclick = () => { paused = false; hideCard(); };
  $('muteBtn').onclick = () => { muted = !muted; setPref('pp-muted', muted ? '1' : '0'); snd.setMuted(muted); setRow('muteBtn', !muted); setRow('ambBtn', snd.ambOn && !muted); };
  $('ambBtn').onclick = () => {
    // street sounds need sound on: turning them on turns sound on too
    const on = !(snd.ambOn && !muted); snd.setAmbience(on); setPref('pp-amb', on ? '1' : '0');
    if (on && muted) { muted = false; setPref('pp-muted', '0'); snd.setMuted(false); setRow('muteBtn', true); }
    setRow('ambBtn', on);
  };
  if (canVibrate) $('hapBtn').onclick = () => { haptics = !haptics; setPref('pp-haptics', haptics ? '1' : '0'); setRow('hapBtn', haptics); vib(20); };
  $('tiltBtn').onclick = () => { village.setTilt(!village.tilt); setPref('pp-blur', village.tilt ? '1' : '0'); setRow('tiltBtn', village.tilt); };
  $('tipsBtn').onclick = () => { setPref('pp-tut', '0'); paused = false; hideCard(); if (mode === 'aim') setTut('pull'); };
  $('wxBtn').onclick = () => { weatherOn = !weatherOn; setPref('pp-weather', weatherOn ? '1' : '0'); setRow('wxBtn', weatherOn); loadWeather(); };
  $('lightBtn').onclick = () => {
    lightMode = LIGHT_ORDER[(LIGHT_ORDER.indexOf(lightMode) + 1) % LIGHT_ORDER.length]; setPref('pp-light', lightMode);
    setRow('lightBtn', LIGHTS[lightMode]); applyWeather(rawWeather);
  };
  $('qualBtn').onclick = () => {
    look = LOOK_ORDER[(LOOK_ORDER.indexOf(look) + 1) % LOOK_ORDER.length]; setPref('pp-graphics', look); setRow('qualBtn', LOOKS[look]);
    low = village.low = isLow(); setLevel(lookLevel()); pace = freshPace();
    village.update(0, hole ? V3(ball.x, ball.y, 0) : cam.look, 0.5); village.render();   // the loop is stopped while this card is up
  };
  $('quitBtn').onclick = () => { paused = false; toMenu(); };
};

// ---------- the phone's back button ----------
// The snippet in index.html calls this. Between holes, leaving takes two presses; the round is saved either way.
let backAt = 0;
(window as unknown as { pfBack: unknown }).pfBack = {
  deep: () => $('menu').hidden,
  go() {
    if (!$('loading').hidden || mode === 'flyover') return toMenu();
    if (!$('cardScreen').hidden && paused) return $('resBtn').click();
    if ($('cardScreen').hidden) { if (cam.view) return stopExplore(); if (drag) dragEnd(); return $('menuBtn').click(); }
    if (Date.now() - backAt < 3000) { const b = document.getElementById('newBtn'); if (b) b.click(); else toMenu(); return; }
    backAt = Date.now(); toast('Go back again to leave', undefined, 2600);
  },
};

// ---------- main loop ----------
let last = performance.now(), frames = 0;
// ?debug: frame rate and renderer numbers, to report how a phone copes
const debug = /[?&]debug\b/.test(location.search) ? document.createElement('pre') : null;
let dbgT = 0, dbgN = 0, dbgWorst = 0, buildMs = 0;
if (debug) {
  debug.id = 'debug'; document.body.appendChild(debug);
  village.renderer.info.autoReset = false;
}
function debugTick(rawDt: number) {
  if (!debug) return;
  dbgN++; dbgT += rawDt; dbgWorst = Math.max(dbgWorst, rawDt);
  if (dbgT >= 1) {
    const i = village.renderer.info, n = Math.max(1, dbgN);
    debug.textContent = `${Math.round(dbgN / dbgT)} fps · worst ${Math.round(dbgWorst * 1000)} ms\n` +
      `${Math.round(i.render.calls / n)} draws · ${Math.round(i.render.triangles / n / 1000)}k tris\n` +
      `dpr ${village.pixelRatio.toFixed(2)} · level ${village.level}${low ? ' · simple course' : ''} · blur ${village.tilt ? 'on' : 'off'}\n` +
      `build ${buildMs ? buildMs + ' ms' : '–'} (${buildMode}) · ${navigator.hardwareConcurrency || '?'} cores`;
    dbgN = 0; dbgT = 0; dbgWorst = 0;
  }
}
/**
 * Flight plays AIR_SPEED times faster than real time: the same arc, carry and landing spot, but a full drive
 * is in the air for ~1.4 s instead of ~3.7 s. The bounces and the roll after the first touchdown run at real
 * speed so they stay readable.
 * Airborne physics only ever advances in whole 1/240 s sub-steps (as `simulate` does), so the ball lands
 * exactly where the preview said; the leftover is carried to the next frame.
 */
export const AIR_SPEED = 2.6;
const PHYS_H = 1 / 240;
let airDebt = 0;
function advanceBall(w: PWorld, dtReal: number, evs: Ev[]): Outcome {
  const flying = () => ball.mode === 'air' && ball.impacts === 0;
  if (!flying()) { airDebt = 0; return stepBall(w, ball, dtReal, evs); }
  airDebt += dtReal * AIR_SPEED;
  while (airDebt >= PHYS_H && flying()) {
    const o = stepBall(w, ball, PHYS_H, evs); airDebt -= PHYS_H;
    if (o) { airDebt = 0; return o; }
  }
  if (flying()) return null;
  // touched down part-way through the frame: the rest of it runs at real speed
  const rest = airDebt / AIR_SPEED; airDebt = 0;
  return rest > 1e-6 ? stepBall(w, ball, rest, evs) : null;
}

interface Pace { frames: number; spent: number; bad: number; from: { level: number; fps: number; ratio: number } | null; held: boolean }
const freshPace = (): Pace => ({ frames: 0, spent: 0, bad: 0, from: null, held: false });
let pace = freshPace();
/** Once a second, see how many pictures a second we manage, and draw less finely after a few seconds of too few. */
function judge(dt: number) {
  const p = pace;
  // a long gap is a hitch or a hidden page, not a slow phone
  if (look !== 'auto' || p.held || dt > 0.7 || document.hidden || mode === 'idle' || mode === 'done') { p.frames = p.spent = 0; return; }
  p.frames++; p.spent += dt; if (p.spent < 1) return;
  const fps = p.frames / p.spent; p.frames = p.spent = 0;
  // the fly-over shows the whole town for a few seconds, so it may run a little slower than play
  if (fps >= (mode === 'flyover' ? 30 : 47)) { p.bad = 0; p.from = null; return; }
  if (++p.bad < (fps < 36 ? 2 : 3)) return;
  p.bad = 0;
  if (p.from && village.pixelRatio < p.from.ratio * 0.8 && fps < p.from.fps * 1.08) {
    // far fewer pixels and no faster: something else sets the pace, such as a battery saver, so give the detail back
    setLevel(p.from.level); p.held = true;
  } else if (village.level < DETAIL.length - 1) {
    p.from ||= { level: village.level, fps, ratio: village.pixelRatio };
    setLevel(Math.min(DETAIL.length - 1, village.level + (fps < 36 ? 2 : 1)));
  } else { if (village.tilt) village.setTilt(false); p.held = true; return; }
  saveLevel(village.level);
}

function loop(now: number) {
  const rawDt = (now - last) / 1000; last = now;
  if (debug) { debugTick(rawDt); if (dbgN === 0) village.renderer.info.reset(); }
  const dt = Math.min(0.05, rawDt);
  // camera and light animations follow real time (up to a hitch), physics uses small steps
  const adt = Math.min(0.25, rawDt);
  if (course && world && !paused) {
    if (postman && hole && (mode === 'aim' || mode === 'moving' || mode === 'wait')) {
      postman.clock += adt;
      if (frames % 6 === 0) $('hTotal').textContent = fmtTime(postTotal());
    }
    if (mode !== 'moving') snd.rolling(false);
    if (mode === 'moving') {
      const evs: Ev[] = [];
      prevBall = { x: ball.x, y: ball.y, z: ball.z };
      const o = advanceBall(world, dt * timeScale, evs);
      for (const e of evs) {
        if (lead && (e.k === 'tree' || e.k === 'trunk' || e.k === 'wall' || e.k === 'hedge' || e.k === 'roof')) endLead();
        if (!houseHit && (e.k === 'wall' || e.k === 'roof')) houseHit = { x: e.x, y: e.y };
        // the speed after the bounce, scaled up: roughly how hard it hit
        const v = Math.hypot(ball.vx, ball.vy, ball.vz) * 1.5 + 2;
        if (e.k === 'wall' || e.k === 'trunk') { snd.hit(e.k, v); vib(18); }
        else if (e.k === 'tree' || e.k === 'hedge') { snd.hit(e.k, v); vib(6); }
        else if (e.k === 'roof') { snd.hit(e.s ? 'flatroof' : 'roof', v); village.puff(e.x, e.y, e.z, 'roof', 6); vib(12); }
        else if (e.k === 'water') { village.puff(e.x, e.y, e.z, 'water', 10); snd.hit('water', v); splashAt = performance.now(); vib([25, 30, 15]); }
        else if (e.k === 'ground') {
          const first = ball.impacts <= 1 || !landedOnce;
          village.puff(e.x, e.y, e.z, e.s === ROAD ? 'dust' : e.s === HEAVY ? 'sand' : 'grass', first ? 10 : 3);
          // every bounce is heard (softer as it dies away); the first landing is felt
          if (first || Math.abs(ball.vz) > 0.8) snd.hit(surfOf(e.s), first ? v : v * 0.6);
          if (first) { vib(e.s === ROAD ? [8, 25, 8] : e.s === HEAVY ? 22 : 14); landedOnce = true; }
        }
      }
      if (ball.mode === 'air' || Math.hypot(ball.vx, ball.vy) > 1) village.trailAdd(V3(ball.x, ball.y, ball.z + BALL_R));
      snd.rolling(ball.mode === 'roll', Math.hypot(ball.vx, ball.vy), surfOf(lieAt(world, ball.x, ball.y)));
      if (o) onOutcome(o);
      else if (ball.mode === 'rest') {
        const z = zoneAt(world, ball.x, ball.y);
        if (zoneKind(z) === 'out') { if (houseHit && houseDrop(hole, 'out')) houseBounce(); else penalty('Out of bounds'); } else afterStop();
      }
      if (frames % 4 === 0) updateHud();
    }
    if (fadeAll) { fadeAll.t += adt; zoneU.uAll.value = Math.max(0, 1 - fadeAll.t / 1.6); if (zoneU.uAll.value <= 0) fadeAll = null; }
    if (mode === 'done' && sink) updateSink(adt);
    updateFlag(adt);
    updateCamera(adt);
    if (drag && drag.kind === 'shot') updatePreview();
    const land = drag && pv && pv.land ? [pv.land[0], pv.land[1]] as [number, number] : null;
    const showBall = mode !== 'flyover' && mode !== 'glide' && mode !== 'idle' && !!hole;
    village.setBall(ball.x, ball.y, ball.z, bodyH(ball.x, ball.y), showBall && (mode !== 'done' || !!cupCam));
    const [, by] = showBall ? ballScreen() : [0, innerHeight * 0.5];
    village.update(adt, showBall ? V3(ball.x, ball.y, 0) : cam.look, 1 - clamp(by / innerHeight, 0.15, 0.85));
    village.render();
    placeOverlay(); drawWind(); placeHand(); placeBallRing(); placePinMark();
    if (frames++ % 2 === 0) drawMini(land);
    if (!isTest) judge(rawDt);
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// ---------- start ----------
const qs = new URLSearchParams(location.search);
// ?daily=N opens today's daily (an old daily link opens today's, since that's the one that counts); ?c= carries a friend's challenge
const qpc = qs.has('daily') ? todayPc() : qs.get('pc');
const qch = decodeChallenge(qs.get('c'));
if (qpc) {
  $<HTMLInputElement>('pcIn').value = qpc;
  // a daily challenge from another day is shown against today's course only if it was for today
  challenge = qch && !(qs.has('daily') && qch.daily != null && qch.daily !== dayNumber()) ? qch : null;
  if (qch && !challenge) toast(`That was Daily #${qch.daily}`, `Here's today's postcode instead`, 2600);
  startCourse(qpc);
} else toMenu();

// test / tuning hooks
(window as unknown as { __pp: unknown }).__pp = {
  get mode() { return mode; }, setLevel, judge, timeLevels, get look() { return look; }, get pace() { return pace; }, get challenge() { return challenge; }, todayPc, fakeRound(sc: number[]) { if (course) { course.scores = sc.slice(); hideCard(); scorecard(); } }, get pvLand() { return pv && pv.land; }, get spin() { return spin ? spin.v : 0; }, snd, Sound, get aimLift() { return aimLift; }, get postman() { return postman ? { ...postman, total: postTotal() } : null; }, startPostman, get secret() { return lastExtras?.secret || null; }, playSecretHole, get camZ() { return cam.pos.y; }, get flagLift() { return flagLift; }, get cupCam() { return !!cupCam; }, get hole() { return hole; }, get hi() { return hi; }, get ball() { return ball; }, get course() { return course; }, get strokes() { return strokes; },
  get world() { return world; }, get tut() { return tut; }, ballScreen: () => ballScreen(), get buildMode() { return buildMode; }, terrainAt: (x: number, y: number) => world ? terrainAt(world.ground, x, y) : 0, get weather() { return weather; }, setWeather(c: Record<string, number> | null) { applyWeather(c ? interpret(c) : CALM); }, get penalties() { return penalties; }, get cam() { return cam; }, get ex() { return ex; }, lightAll() { village.setZone(zoneTexture(null), true); zoneU.uAll.value = 1; }, village, zoneAt: (x: number, y: number) => world ? zoneAt(world, x, y) : -1,
  set timeScale(v: number) { timeScale = v; }, setClub, set punch(v: boolean) { punch = v; },
  skipIntro: endFlyover,
  /** Shoot at map angle `ang` (radians) with power 0..1 */
  shootAt(power: number, ang: number) { cam.yaw = cam.yawT = ang; shoot(power, Math.cos(ang), Math.sin(ang)); },
  /** A simple bot: aim along the fairway path, pick power by distance. */
  autoShot() {
    if (mode !== 'aim' || !hole || !world) return false;
    const d = distToPin();
    // aim at the path point ~ club range ahead (or the pin when in range)
    const c = d < 28 && clearRoll(ball.x, ball.y, hole.cup.x, hole.cup.y) ? 2 : d < 75 ? 1 : 0; setClub(c);
    const reach = c === 0 ? 170 : c === 1 ? 65 : d;
    let target: [number, number] = [hole.cup.x, hole.cup.y];
    if (d > reach) {
      let best = 0, bd = 1e9; hole.path.forEach((p, i) => { const dd = Math.hypot(p[0] - ball.x, p[1] - ball.y); if (dd < bd) { bd = dd; best = i; } });
      for (let i = best; i < hole.path.length; i++) { const p = hole.path[i]; if (Math.hypot(p[0] - ball.x, p[1] - ball.y) > reach) break; target = p as [number, number]; }
    }
    const ang = Math.atan2(target[1] - ball.y, target[0] - ball.x), dist = Math.hypot(target[0] - ball.x, target[1] - ball.y);
    const cl = CLUBS[c];
    const lie = lieAt(world, ball.x, ball.y);
    let power: number;
    if (cl.air) { const k = carryFor(cl, 1, lie) / (cl.max); power = clamp((dist / Math.max(0.3, k) * 0.85 - cl.min) / (cl.max - cl.min), 0.05, 1); }
    else power = clamp(Math.sqrt(2 * 3.4 * dist) / cl.vmax * 1.05, 0.05, 1);
    cam.yaw = cam.yawT = ang; shoot(power, Math.cos(ang), Math.sin(ang));
    return true;
  },
  /** A better bot: tries clubs / angles / powers with the real physics and plays the best one. */
  smartShot() {
    if (mode !== 'aim' || !hole || !world) return false;
    const lie = lieAt(world, ball.x, ball.y), base = Math.atan2(hole.cup.y - ball.y, hole.cup.x - ball.x);
    const aims = [base]; for (let k = 1; k <= 12; k++) aims.push(base + k * 0.12, base - k * 0.12);
    // also aim at points along the fairway route
    for (const p of hole.path) { const d = Math.hypot(p[0] - ball.x, p[1] - ball.y); if (d > 30 && d < 190) aims.push(Math.atan2(p[1] - ball.y, p[0] - ball.x)); }
    let best: { c: number; punch: boolean; p: number; a: number; sc: number } | null = null;
    const opts: [number, boolean][] = [[0, false], [1, false], [1, true], [2, false]];
    for (const [ci, pu] of opts) {
      const cl = ci === 1 && pu ? PUNCH : CLUBS[ci];
      for (const a of aims) for (const p of [0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 1]) {
        const b = newBall(ball.x, ball.y, ball.z); launch(b, cl, p, Math.cos(a), Math.sin(a), lie, 1);
        const r = simulate(world, b, 20, 1 / 20);
        const e = r.end, z = zoneKind(zoneAt(world, e.x, e.y));
        let sc = r.out === 'holed' ? -100 : Math.hypot(e.x - hole.cup.x, e.y - hole.cup.y);
        if (r.out && r.out !== 'holed') sc += 400; else if (z === 'out') sc += 400; else if (z === 'rough') sc += 15;
        if (!best || sc < best.sc) best = { c: ci, punch: pu, p, a, sc };
      }
    }
    if (!best) return false;
    // nothing gets it any nearer: take the free drop off the wall if there is one
    if (relief && best.sc > Math.hypot(ball.x - hole.cup.x, ball.y - hole.cup.y) - 2) return takeRelief();
    setClub(best.c); punch = best.punch;
    cam.yaw = cam.yawT = best.a; shoot(best.p, Math.cos(best.a), Math.sin(best.a));
    return true;
  },
  /**
   * Plays hole i `trials` times with a club golfer's errors (no animation): picks the shot the preview says is best,
   * then misses it by a little aim, a little power and the target sway. Reports strokes and where they went.
   */
  humanHole(i: number, trials = 12, o: { aim?: number; pow?: number; sway?: number; seed?: number } = {}) {
    if (!course || !world) return null;
    const h = course.holes[i], w = world;
    w.zone = getZone(i); w.cup = h.cup; w.secret = null;
    let seed = (o.seed ?? 1) * 9973 + i * 31;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * Math.PI * rnd());
    const aimS = o.aim ?? 0.035, powS = o.pow ?? 0.06, swayS = o.sway ?? 0.6;
    const tally: Record<string, number> = {}; const add = (k: string) => { tally[k] = (tally[k] || 0) + 1; };
    const scores: number[] = [];
    for (let t = 0; t < trials; t++) {
      let b = newBall(h.tee.x, h.tee.y, groundAt(w.ground, h.tee.x, h.tee.y)), n = 0, done = false;
      while (n < 10 && !done) {
        if (againstWall(w, b.x, b.y, b.z)) { const r = reliefSpot(w, b.x, b.y); if (r) { b = newBall(r.x, r.y, groundAt(w.ground, r.x, r.y)); add('relief'); } else add('jammed'); }
        const lie = lieAt(w, b.x, b.y), base = Math.atan2(h.cup.y - b.y, h.cup.x - b.x), d0 = Math.hypot(h.cup.x - b.x, h.cup.y - b.y);
        const aims = [base]; for (let k = 1; k <= 8; k++) aims.push(base + k * 0.1, base - k * 0.1);
        for (const p of h.path) { const d = Math.hypot(p[0] - b.x, p[1] - b.y); if (d > 30 && d < 190) aims.push(Math.atan2(p[1] - b.y, p[0] - b.x)); }
        let best: { cl: Club; p: number; a: number; sc: number } | null = null;
        const opts: Club[] = d0 < 40 ? [CLUBS[1], PUNCH, CLUBS[2]] : [CLUBS[0], CLUBS[1], PUNCH, CLUBS[2]];
        for (const cl of opts) for (const a of aims) for (const p of cl.air ? [0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1] : [0.1, 0.2, 0.3, 0.4, 0.55, 0.7, 0.85, 1]) {
          const bb = newBall(b.x, b.y, b.z); launch(bb, cl, p, Math.cos(a), Math.sin(a), lie, 1);
          const r = simulate(w, bb, 20, 1 / 20), e = r.end, z = zoneKind(zoneAt(w, e.x, e.y));
          let sc = r.out === 'holed' ? -100 : Math.hypot(e.x - h.cup.x, e.y - h.cup.y);
          if (r.out && r.out !== 'holed') sc += 400; else if (z === 'out') sc += 400; else if (z === 'rough') sc += 15;
          if (!best || sc < best.sc) best = { cl, p, a, sc };
        }
        if (!best) break;
        // the miss: aim and power wobble, plus the sway on lofted shots (as shotFromDrag)
        const cl = best.cl, carry = cl.air ? carryFor(cl, best.p, lie) : 0;
        let a = best.a + gauss() * aimS * (cl.air ? 1 : 0.5), p = best.p * (1 + gauss() * powS);
        if (cl.air) {
          const on = 0.45 + 0.1 * h.ease;
          let k = Math.max(0, (Math.min(best.p, 1) - on) / (1 - on)) * 0.075 * (1 - 0.4 * h.ease);
          if (lie === ROUGH || lie === HEAVY) k *= 1.4;
          a += Math.atan2(gauss() * carry * k * swayS, carry);
        }
        n++;
        const bb = newBall(b.x, b.y, b.z); launch(bb, cl, clamp(p, 0.02, 1.06), Math.cos(a), Math.sin(a), lie, n);
        const r = simulate(w, bb, 30, 1 / 60), e = r.end;
        const hit = r.evs.slice(0, 3).map(v => v.k);
        if (hit.includes('wall')) add('wall'); if (hit.includes('roof')) add('roof'); if (hit.includes('tree') || hit.includes('trunk')) add('tree');
        if (r.out === 'holed') { done = true; add(cl.air ? 'holed_air' : 'holed_putt'); break; }
        if (!cl.air) add('putt');
        if (r.out || zoneKind(zoneAt(w, e.x, e.y)) === 'out') {
          const hh = r.evs.find(v => v.k === 'wall' || v.k === 'roof'), free = !!hh && houseDrop(h, r.out || 'out');
          add(free ? 'free_' + (r.out || 'out') : 'pen_' + (r.out || 'out')); if (!free) n++;
          const f = free ? hh! : e, q = nearestInPlay(w, f.x, f.y); b = newBall(q.x, q.y, groundAt(w.ground, q.x, q.y));
        } else { if (zoneKind(zoneAt(w, e.x, e.y)) === 'rough') add('rough'); b = { ...e, mode: 'rest', vx: 0, vy: 0, vz: 0 } as Ball; }
      }
      scores.push(done ? n : 10); if (!done) add('pickup');
    }
    if (hole) { w.zone = getZone(hi); w.cup = hole.cup; }
    return { par: h.par, ease: h.ease, len: Math.round(h.len), avg: scores.reduce((x, y) => x + y, 0) / scores.length, scores, tally };
  },
  goHole(i: number) { village.setZone(getZoneTex(i), false, course!.holes[i].tee, 500); startHole(i); },
  nextHole() { const b = document.getElementById('nextBtn'); if (b) { b.click(); return true; } return false; },
  /** Where the previewed landing spot (and the ball) sit on screen, in CSS px, plus the sway ring's radius in px. */
  get landScreen() {
    if (!pv || !pv.land) return null;
    const c = village.camera, H = innerHeight, W = innerWidth;
    const P = (x: number, y: number, z: number) => { const v = V3(x, y, z).project(c); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
    const l = P(pv.land[0], pv.land[1], pv.land[2]), b = P(ball.x, ball.y, ball.z);
    const r = zoneCentre ? Math.hypot(...(P(zoneCentre[0] + 6, zoneCentre[1], zoneCentre[2]).map((q, i) => q - l[i])) as [number, number]) / 6 : 0;
    return { land: l, ball: b, top: $('hud').querySelector('.top')!.getBoundingClientRect().bottom, ui: uiTop, H, W, r };
  },
  simulateDrag(x0: number, y0: number, x1: number, y1: number) {
    drag = { kind: 'shot', t0: performance.now(), x0, y0, x: x1, y: y1, phi: Math.atan2(x0 - x1, -(y0 - y1)), lastRaw: 0, lastT: performance.now(), maxLen: Math.hypot(x1 - x0, y1 - y0), started: true, id: -1 };
    trackSteady(drag, performance.now());
    previewDirty = true;
  },
  releaseDrag() { up({ pointerId: -1 } as PointerEvent); },
  cancelDrag() { dragEnd(); },
  /** The shot the current drag would hit right now: power, target sway radius (m), carry, power band. */
  get aim() { if (!drag || drag.kind !== 'shot') return null; const x = shotFromDrag(drag); return { power: x.power, wob: x.wob, carry: x.carry, band: x.band, settle: settleOf(drag) }; },
  /** Top-down picture of the whole course: art, every corridor (sun / half-shade), routes, tees and greens. */
  debugCourse(only = -1) {
    if (!course || !world) return '';
    const c = document.createElement('canvas'); c.width = c.height = SIZE; const g = c.getContext('2d')!;
    g.drawImage(course.art, 0, 0, SIZE, SIZE);
    const img = g.getImageData(0, 0, SIZE, SIZE), d = img.data;
    const best = new Uint8Array(SIZE * SIZE).fill(255);
    course.holes.forEach((_, i) => { if (only >= 0 && i !== only) return; const Z = getZone(i); for (let k = 0; k < Z.length; k++) if (Z[k] < best[k]) best[k] = Z[k]; });
    for (let k = 0; k < best.length; k++) {
      const z = best[k], f = z === 0 ? 1 : z <= BAND ? 0.7 : 0.4;
      if (world.hb[k] > 0) { d[k * 4] = 235; d[k * 4 + 1] = 225; d[k * 4 + 2] = 205; }
      d[k * 4] *= f; d[k * 4 + 1] *= f; d[k * 4 + 2] = d[k * 4 + 2] * f + (1 - f) * 60;
    }
    g.putImageData(img, 0, 0);
    course.holes.forEach((h, i) => {
      if (only >= 0 && i !== only) return;
      g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.5; g.setLineDash([4, 4]); g.beginPath(); h.path.forEach((p, k) => k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#fff'; g.fillRect(h.tee.x - 3, h.tee.y - 3, 6, 6);
      g.fillStyle = '#e8412c'; g.beginPath(); g.arc(h.cup.x, h.cup.y, 5, 0, 7); g.fill();
      g.font = '700 16px system-ui'; g.fillStyle = '#111'; g.fillText(String(i + 1), h.cup.x + 7, h.cup.y - 6);
    });
    return c.toDataURL('image/png');
  },
  /** street names painted on the ground, the home pin, and the wall colours in use (recognisability checks) */
  get looks() {
    const names = course ? streetLabels(course.F, 4 * 0.62, 150, 6).map(l => l.name) : [];
    const ex = lastExtras;
    return { landmarks: ex ? ex.lms.map(l => ({ k: l.k, name: l.name, tower: !!l.tower, face: !!l.face })) : [], totems: ex ? ex.totems.length : 0, furn: ex ? ex.furn.reduce((a, f) => { a[f.k] = (a[f.k] || 0) + 1; return a; }, {} as Record<string, number>) : {}, zebras: ex ? ex.zebras.length : 0, lmLabels: ex ? ex.labels.map(l => l.name) : [], streetNames: [...new Set(names)], labelCount: names.length, home: !!village.home, homeVisible: !!village.home?.visible || mode !== 'flyover', walls: [...new Set(buildings.map(b => b.wall))].length, redBrick: buildings.filter(b => (b.wall >> 16) > 0x90 && ((b.wall >> 8) & 255) < 0x75).length, n: buildings.length };
  },
  get buildings() { return buildings.map(b => ({ id: b.id, cx: b.cx, cy: b.cy, roof: b.roof, eave: b.eave, roofH: b.roofH, hl: b.hl, hw: b.hw, area: b.area })); },
  placeBall(x: number, y: number) { if (!world) return; ball = newBall(x, y, groundAt(world.ground, x, y)); afterStop(); },
  /** Pure physics check: launch from (x,y) (or drop from height h) and report where it ends. */
  physTest(o: { x: number; y: number; h?: number; club?: number; punch?: boolean; power?: number; ang?: number; spin?: boolean; vx?: number; vy?: number; vz?: number }) {
    if (!world) return null;
    // h (drop tests) is metres above the local terrain
    const b = newBall(o.x, o.y, o.h != null ? terrainAt(world.ground, o.x, o.y) + o.h : groundAt(world.ground, o.x, o.y));
    if (o.h != null) { b.mode = 'air'; b.vx = o.vx || 0; b.vy = o.vy || 0; b.vz = o.vz || 0; }
    else { const c = o.club === 1 && o.punch ? PUNCH : CLUBS[o.club ?? 0]; launch(b, c, o.power ?? 1, Math.cos(o.ang || 0), Math.sin(o.ang || 0), lieAt(world, o.x, o.y), 999); }
    if (o.spin) b.spin = 1;
    const sim = simulate(world, b, 30, 1 / 60);
    const apex = Math.max(...sim.pts.map(p => p[2])) - b.z;   // above the start
    const e = sim.end, drop = sim.out ? nearestInPlay(world, e.x, e.y) : null;
    return { out: sim.out, end: [e.x, e.y, e.z], above: e.z - groundAt(world.ground, e.x, e.y), apex, evs: sim.evs.map(v => v.k), first: sim.end.firstLand, carry: sim.evs.length ? Math.hypot(sim.evs[0].x - o.x, sim.evs[0].y - o.y) : 0, run: Math.hypot(e.x - o.x, e.y - o.y), drop, zoneEnd: zoneKind(zoneAt(world, e.x, e.y)) };
  },
  get relief() { return relief; }, takeRelief,
  zoneKindAt: (x: number, y: number) => world ? zoneKind(zoneAt(world, x, y)) : '',
  WATER,
};
