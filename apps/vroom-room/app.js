// Vroom Room: screens, touch, camera and the main loop.
import * as T from './vendor/three.js';
import { build, surfaces, seedOf, TRACKS, WORLDS, byId, CUPS, FLOOR, rollAt } from './levels.js';
import { Rail, Car } from './physics.js';
import { Stage } from './stage.js';
import { RING } from './setpieces.js';
import { look as placeLook, setDark, makeSky } from './places.js';
import { PARTS, part, rank, unlocked, RIVALS, BUDDY, RATE, unpack } from './extras.js';
import { Fx } from './fx.js';
import { Post } from './post.js';
import { coarse } from './shapes.js';
import { linear } from './nature.js';
import { fair, safe } from './robot.js';
import { CARS, PAINTS, METALS, KEYPAINTS, makeCar, setLamps, setShine } from './cars.js';
import { Garage } from './garage.js';
import * as Sound from './sound.js';
import { unlock, setMuted, setMusic, setTune, buzz, setStill, setEngine, dial } from './sound.js';

const $ = id => document.getElementById(id), body = document.body, H = 1 / 240;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const debug = new URLSearchParams(location.search).has('debug');

// Sounds. The car driving itself behind the front page keeps quiet, so only the buttons are heard there.
const QUIET = new Set(['tap', 'back', 'on', 'off', 'no', 'sweep', 'horn', 'level']);
const play = (name, o) => { if (screen !== 'home' && screen !== 'settings' || QUIET.has(name)) Sound.play(name, o); };

// ---- what is remembered between visits
const KEY = 'vroom-room';
const save = { easy: true, stars: {}, full: {}, best: {}, ghost: {}, keys: {}, car: 'pip', paint: {}, muted: false, music: true, points: {}, daily: {}, look: 'auto', level: 4, clean: {}, splits: {}, cups: {}, learnt: {}, at: 'alpine', dark: false, kit: {}, flame: '', beat: {}, vol: { music: 0.8, engine: 0.8, effects: 0.8 }, pace: 1, still: matchMedia('(prefers-reduced-motion: reduce)').matches };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* start fresh */ }
// Little drivers and Big drivers used to be two games with a list of tracks each. Now there is one list and every track has an `id`.
if (!save.one) {
  const by = (o, k) => Object.fromEntries(Object.entries(o || {}).map(([i, v]) => [k + i, v])), old = save.little || save.big;
  if (old) {
    if (save.tracks !== 7) save.best = save.ghost = save.points = save.splits = {};     // times from before the tracks were rebuilt
    save.stars = { ...by(save.little, 'l'), ...by(save.big, 'b') }; save.full = by(save.big, 'b'); for (const k of ['best', 'ghost', 'keys', 'points', 'clean', 'splits']) save[k] = by(save[k], 'b'); save.easy = !Object.keys(save.big || {}).length;
  }
  save.one = 1;
}
// All 55 tracks were rebuilt, so old times and runs no longer mean anything. Stars, cars, keys, paints, medals and "no wrecks" marks stay.
if (save.built !== 21) { save.best = {}; save.ghost = {}; save.points = {}; save.splits = {}; save.daily = {}; for (const c of Object.values(save.cups || {})) delete c.t; save.built = 21; }
if (save.rep === undefined) save.rep = Object.values(save.stars).reduce((a, b) => a + b, 0) * 60;     // a head start for anyone who played before there were levels
if (!save.air) { delete save.learnt.tilt; save.air = 1; }                       // jumps stopped levelling themselves, so the tilt hint is shown again
if (!save.music) { save.vol.music = 0; save.music = true; }                  // music on or off is now a slider
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private browsing */ } };
const starTotal = () => Object.values(save.stars).reduce((a, b) => a + b, 0), driving = () => (save.easy ? 'little' : 'big');
const keyTotal = () => Object.keys(save.keys).length;
const owned = c => c.keys ? keyTotal() >= c.keys : starTotal() >= c.stars;
// The parts chosen for a car, with anything not yet unlocked left out.
const level0 = () => rank(save.rep).level, fitted = (kind, id) => { const p = part(kind, id); return p.at <= level0() ? p : PARTS[kind][0]; };
const kitOf = id => { const k = save.kit[id] || {}, w = fitted('wheels', k.wheels); return { rim: w.rim, tint: w.tint, glow: fitted('glow', k.glow).tint, sticker: fitted('sticker', k.sticker).id }; };
const carSpec = () => CARS.find(c => c.id === save.car && owned(c)) || CARS[0];

// ---- the 3D view
const renderer = new T.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
let ratio = 1;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new T.Scene(), camera = new T.PerspectiveCamera(42, 1, 0.4, 480), sun = new T.DirectionalLight('#fff', 2.5), hemi = new T.HemisphereLight('#fff', '#888', 1);
scene.fog = new T.Fog('#cfe3ff', 45, 150); scene.background = new T.Color('#cfe3ff');
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 22, bottom: -22, near: 1, far: 90 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
scene.add(sun, sun.target, hemi);
const head = new T.SpotLight('#ffe9c0', 95, 34, 0.42, 0.9, 1.5); head.visible = false; scene.add(head, head.target);     // the car's headlights falling on the road at night
const post = new Post(renderer), fx = new Fx(scene), pmrem = new T.PMREMGenerator(renderer); let shine = null, gleam = null;
// What shiny things reflect: the place's own sky, over its own ground.
function reflect(R) {
  const s = new T.Scene(), sky = makeSky(R), land = new T.Mesh(new T.CircleGeometry(400, 24), new T.MeshBasicMaterial({ color: R.bounce })), lamp = new T.Mesh(new T.PlaneGeometry(130, 40), new T.MeshBasicMaterial({ color: new T.Color(R.night ? '#ffd9b0' : '#ffffff').multiplyScalar(R.night ? 3 : 2.2), side: T.DoubleSide }));
  land.rotation.x = -Math.PI / 2; land.position.y = -6; lamp.position.set(-40, 150, 170); lamp.lookAt(0, 0, 0); s.add(sky, land, lamp);
  shine?.dispose(); shine = pmrem.fromScene(s, 0, 0.5, 500); scene.environment = shine.texture; scene.environmentIntensity = R.dark ? 0.4 : R.night ? 0.8 : 0.62;
  // Cars get their own, with a dark skyline and long bright strips overhead, so their curves catch clean lines of light.
  const tone = c => new T.MeshBasicMaterial({ color: c, side: T.DoubleSide }), rim = new T.Mesh(new T.CylinderGeometry(200, 200, 46, 32, 1, true), tone(new T.Color(R.bounce).multiplyScalar(0.28))), strips = [[-70, 46], [60, 30], [150, 18]].map(([z, w]) => { const m = new T.Mesh(new T.PlaneGeometry(330, w), tone(new T.Color(R.sky[2]).lerp(new T.Color('#fff'), 0.5).multiplyScalar(R.night ? 2.4 : 2.9))); m.position.set(0, 130, z); m.lookAt(0, 0, 0); return m; });
  rim.position.y = 8; land.material.color.multiplyScalar(0.5); s.add(rim, ...strips); gleam?.dispose(); gleam = pmrem.fromScene(s, 0.045, 0.5, 500); setShine(gleam.texture);
  for (const m of [sky, land, lamp, rim, ...strips]) { m.geometry.dispose(); m.material.dispose(); }
}
// How much detail to draw, from 4 (everything) down to 0, a plain picture for weaker phones and tablets: no shadows, simple light, a
// limit on how many dots are drawn and nothing far away. On 'auto' it starts from the graphics chip and steps down if that is still too slow.
const LEVELS = [{ ratio: 1, dots: 6.2e5, plants: 0, reach: 210, plain: true }, { ratio: 1, shadow: 512, plants: 0 }, { ratio: 1.25, shadow: 1024, plants: 1 }, { ratio: 1.5, shadow: 1024, plants: 1, post: true }, { ratio: 2, shadow: 2048, plants: 2, post: true }], TOP = 4;
const chip = (() => { try { const g = renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER) || ''; } catch { return ''; } })();
const isWeak = name => /Adreno[^0-9]*([3-5]\d\d|6[01]\d)\b|Mali-(4\d\d|T\d|G31|G5[0-2]\b)|PowerVR (Rogue )?(G|GE|GM)|VideoCore/i.test(name), weak = isWeak(chip);
if (save.levels !== TOP + 1) { save.level = weak ? 0 : Math.min(TOP, save.level + 1); save.levels = TOP + 1; }
let level = TOP, stage = null, settle = 0, squeeze = 1;
function setLevel(n) {
  level = n; const q = LEVELS[n], area = innerWidth * innerHeight; ratio = Math.min(devicePixelRatio || 1, q.ratio, Math.sqrt((q.dots || 1e9) / area)) * (n ? 1 : squeeze); post.on = !!q.post; settle = 1.5; if (n) squeeze = 1;
  sun.castShadow = !!q.shadow; if (q.shadow && sun.shadow.mapSize.x !== q.shadow) { sun.shadow.mapSize.set(q.shadow, q.shadow); sun.shadow.map?.dispose(); sun.shadow.map = null; }
  body.classList.toggle('plain', !!q.plain); stage?.detail(q.plants, q.plain); air(); resize();
}
// The haze. A plain picture ends sooner, so the haze closes in to hide where.
function air() { if (!spec || screen === 'garage') return; const [c, a, b] = placeLook(spec.world).fog, r = LEVELS[level].reach; scene.fog.color.set(c); scene.fog.near = r ? Math.min(a, r * 0.4) : a; scene.fog.far = r ? r * 1.25 : b; }
const chooseLevel = () => { squeeze = 1; Sound.setLite(weak || save.look === 'low'); setLevel(save.look === 'high' ? TOP : save.look === 'low' ? 0 : save.level); };
if (!weak && save.level < TOP && save.tried !== new Date().toDateString()) { save.level++; save.tried = new Date().toDateString(); }     // once a day, see if the phone can manage more again
let wide = 0;                                                             // 0 on a sideways phone, 1 on an upright one
function resize() {
  renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); post.size(innerWidth * ratio, innerHeight * ratio); linear.value = post.on ? 1 : 0;
  camera.aspect = innerWidth / innerHeight; wide = clamp((1.35 - camera.aspect) / 0.85, 0, 1); camera.fov = 44 + wide * 18; camera.updateProjectionMatrix();
}
addEventListener('resize', () => setLevel(level));

// ---- the game
let spec = null, screen = 'home', mode = 'little', index = '', track = null, sim = null, car = null, ghost = null;
let clock = 0, carry = 0, time = 0, wait = 0, going = false, ended = 0, gotKey = false, newPaint = '', stars = 0, flips = 0, tape = [], reel = null, shown = 0, idle = 0, knock = 0, lastX = 0, fails = 0, calm = 0, wreck = null, doom = 0, hurt = 0, dentAt = 0;
let points = 0, combo = 0, comboT = 0, airWas = 0, close = {}, film = [], filmT = 0, blasts = [], moment = null, show2 = null, intro = 0, zoom = 0, loose = [], nextFw = 0, rung = [], spun = [], fallen = 0;
const input = { gas: false, brake: false, back: false, fwd: false, nitro: false };
let tank = 0, burn = 0, turboLook = 0, rival = null, paceT = 0, first = null;     // the nitro tank, 0 to 1; and whoever we are racing
const eye = new T.Vector3(), look = new T.Vector3(); let snap = true, orbit = 0, focusY = 0;

function show(s) {
  screen = s; body.dataset.screen = s; body.dataset.mode = mode;
  if (s !== 'play') { for (const k in input) input[k] = false; paintPads(); }
  if (s === 'play') lock();
}
let locked = null; async function lock() { try { if (!locked || locked.released) locked = await navigator.wakeLock?.request('screen'); } catch { /* fine without */ } }

function setCar(id = carSpec().id, paint = save.paint[id] || '') {
  if (car) { scene.remove(car); car.free(); }
  coarse.on = !!LEVELS[level].plain && screen !== 'garage'; car = makeCar(id, paint, null, kitOf(id)); coarse.on = false; car.kind = id; if (screen !== 'garage') setEngine(CARS.find(c => c.id === id)?.kind); car.rotation.order = 'YZX'; scene.add(car);
}
const ghostMat = new T.MeshStandardMaterial({ color: '#9fd8ff', transparent: true, opacity: 0.32, depthWrite: false });
// `mode` is how the car is driven: 'little' for easy driving, 'big' for full controls. `id` is the track's own, or '' for a made-up one.
function load(newMode, id, newSpec) {
  parked = false; mode = newMode; index = newSpec ? '' : id; spec = newSpec || byId(id);
  setDark(!!save.dark); stage?.dispose(); track = build({ ...spec, seed: spec.seed || seedOf(id) }); ground = surfaces(track, spec.world); stands = null; if (mode === 'big') track.stars = []; else track.key = null;
  coarse.on = !!LEVELS[level].plain; stage = new Stage(scene, track, spec.world); coarse.on = false; stage.detail(LEVELS[level].plants, LEVELS[level].plain); fx.dim = save.dark ? 0.42 : 1; stage.puff = (x, y, z) => fx.add(1, x, y, z, { life: 3.2, s: 0.7, grow: 0.9, vx: 0.7, vy: 1.5, drag: 0.2, r: 0.75, gg: 0.72, b: 0.76 });
  $('bar').querySelectorAll('s').forEach(e => e.remove()); pips = track.cps.slice(1).map(c => { const e = document.createElement('s'); e.x = c.x; e.style.left = along(c.x) * 100 + '%'; $('bar').prepend(e); return e; });
  stage.onpass = () => { if (screen === 'play') play('bump'); if (mode === 'little' && screen === 'play') { play('cp'); shout('Checkpoint!'); } }; stage.onslam = p => { fx.dust(p.x - 1.7, p.y + 0.2, p.z, 5, { size: 1 }); fx.dust(p.x + 1.7, p.y + 0.2, p.z, 5, { size: 1 }); if (Math.abs(p.x - sim.x) < 16) fx.shake = Math.max(fx.shake, 0.22); if (screen === 'play') play('slam', { x: p.x, y: p.y, z: p.z, reach: 12 }); };
  reflect(placeLook(spec.world)); mood();
  if (ghost) { scene.remove(ghost); ghost.free(); ghost = null; } meet();
  reel = !rival && mode === 'big' && index && save.ghost[index] || null;     // once a rival is beaten, race your own best run instead
  if (reel) { ghost = makeCar(carSpec().id, '', ghostMat); ghost.rotation.order = 'YZX'; scene.add(ghost); }
  begin();
}
// ---- rivals. With full controls each place has one, who drives a run that was written down beforehand. With easy driving a friendly
// car comes along, and lets itself be caught. When two cars are close, each keeps to its own side of the road (only on screen: the
// driving never notices). `lane` says how far apart they have moved, 0 to 1.
let RUNS = {}; import('./runs.js').then(m => { RUNS = m.RUNS; }).catch(() => {});
let lane = 0; const MINE = 0.62, YOURS = -1.42;
function beside(dt, x, y) { const d = Math.hypot(x - sim.x, y - sim.y), want = clamp((15 - d) / 7, 0, 1); lane += (want - lane) * (counting > 0 ? 1 : 1 - Math.exp(-dt * 5)); }
const onZ = () => sim.z + MINE * lane;
function meet() {
  if (rival) { scene.remove(rival.car); rival.car.free(); rival = null; } lane = 0; $('bar').classList.remove('two');
  const run = mode === 'big' && index && RUNS[index], beaten = index && save.beat[index] && save.ghost[index];
  if (mode === 'big' ? !run || beaten : !index) return;
  const who = mode === 'big' ? RIVALS[spec.world] : { ...BUDDY, car: carSpec().id === BUDDY.car ? BUDDY.other : BUDDY.car }, name = mode === 'big' ? who.name : CARS.find(c => c.id === who.car).name; coarse.on = true;
  rival = { ...who, name, id: who.car, t: run?.t, path: run && unpack(run.s), sim: mode === 'little' ? new Rail(track) : null, car: makeCar(who.car, who.paint || ''), was: 0, gap: 0, wise: 0, go: false }; coarse.on = false;
  rival.car.rotation.order = 'YZX'; scene.add(rival.car); for (const b of rival.car.beams) b.visible = false; rival.car.under.visible = false;
  $('bar').classList.add('two'); $('bar').style.setProperty('--who', who.tint); first = null;
}
const pose = { x: 0, y: 0, z: 0, a: 0, yaw: 0, comp: [0.18, 0.18] };
function chase(dt) {
  if (!rival) return; const r = rival, live = screen === 'play' && !ended;
  if (r.sim) {                                                               // the friendly one: sometimes a little ahead, sometimes behind, never first home
    const s = r.sim, far = sim.s / track.rail.at(-1).s, want = far > 0.78 ? -5.5 : far < 0.06 ? 5 : Math.sin(clock * 0.33) * 8; s.clock = clock;
    if ((r.wise -= dt) <= 0) { r.wise = 0.1; r.go = sim.s + want > s.s && s.x < track.finish.x - 5 && (safe(s, true) || !safe(s, false)); }
    if (going && screen === 'play') for (r.left = (r.left || 0) + dt; r.left > H; r.left -= H) { s.step(H, r.go); if (s.v > 6 && s.s > sim.s + want + 4) s.v -= 14 * H; }
    Object.assign(pose, { x: s.x, y: s.y, z: s.z, a: s.a, yaw: s.yaw }); pose.comp = s.comp; r.gap = sim.x - s.x;
  } else {
    const p = r.path, n = p.length / 4 - 2, f = Math.min(Math.max(0, paceT) * RATE, n + 0.999), i = Math.min(n, Math.floor(f)) * 4, k = f - i / 4, g = q => p[i + q] + (p[i + q + 4] - p[i + q]) * k; if (live && going) paceT += dt;
    Object.assign(pose, { x: g(0), y: g(1), z: g(2), a: g(3) }); pose.yaw = track.zAt(pose.x).yaw; pose.comp = [0.18, 0.18]; r.gap = sim.x - pose.x;
  }
  const gone = screen === 'done' || screen === 'home' || Math.abs(r.gap) > 90; if (gone || wreck) lane += (0 - lane) * (1 - Math.exp(-dt * 5)); else beside(dt, pose.x, pose.y);
  place(r.car, pose); r.car.translateZ(YOURS * lane); r.car.turn(pose.x - r.was, pose.comp); r.was = pose.x;
  r.car.visible = !gone;
  if (!live || !going) return; const lead = r.gap > 0; if (first !== lead && Math.abs(r.gap) > 1) { if (first !== null) { play('pass', { ...rival.car.position, lead }); if (lead && mode === 'big') earn(250, 'Overtake'); } first = lead; }
}

// ---- nitro. Stunts fill the tank. With full controls the driver fires it; with easy driving it goes off by itself, but only where that is safe.
let tryT = 0;
function fill(n) { if (screen !== 'play' || ended) return; const was = tank; tank = Math.min(1, tank + n); if (mode === 'big') sim.tank = tank; if (was < 1 && tank === 1) { play('ready'); $('go').classList.add('full'); $('nitro').classList.add('full'); } }
const tint = () => { const f = fitted('flame', save.flame).tint; return f === 'rainbow' ? new T.Color().setHSL(performance.now() / 900 % 1, 1, 0.6) : new T.Color(f); };
function nitro(dt) {
  if (mode === 'big') tank = sim.tank || 0;
  else if (sim.turbo > 0) { tank = Math.max(0, sim.turbo / 1.6); burn = 0.1; }
  else if (tank >= 1 && (tryT -= dt) <= 0) { tryT = 0.25; if (!sim.air && input.gas && sim.v > 5 && sim.x < track.finish.x - 25) { const q = Object.assign(Object.create(Rail.prototype), sim); q.turbo = 1.6; if (safe(q, true, 3)) { sim.turbo = 1.6; ignite(); } } }
  if (mode === 'big' && sim.burning && input.nitro) burn = 0.1;
  if (tank < 1) { $('go').classList.remove('full'); $('nitro').classList.remove('full'); } const v = Math.round(tank * 100); if (v !== nitro.v) { nitro.v = v; $('go').style.setProperty('--n', v / 100); $('nitro').style.setProperty('--n', v / 100); if (v >= 30 || v < 4) $('nitro').classList.toggle('dry', v < 4); }
  burn = Math.max(0, burn - dt); turboLook += ((burn > 0 ? 1 : 0) - turboLook) * (1 - Math.exp(-dt * 9)); if (burn <= 0 || wreck) return;
  const c = Math.cos(sim.a), s = Math.sin(sim.a), k = tint(); for (let n = 0; n < 2; n++) for (const z of [-0.36, 0.36]) { const u = 1.7 + Math.random() * 0.5; fx.add(n ? 6 : 0, sim.x - c * u + s * 0.3, sim.y - s * u - c * 0.3, onZ() + z, { life: n ? 0.22 : 0.12, s: n ? 1.1 : 0.4, grow: n ? -2.5 : 1, vx: sim.vx * 0.75, vy: sim.vy * 0.75, r: k.r, gg: k.g, b: k.b, drag: 0 }); }
}
function ignite() { play('nitro'); buzz([30, 20, 50]); fx.shake = Math.max(fx.shake, 0.4); shout('Nitro!'); const k = tint(); for (let i = 0; i < 14; i++) fx.add(6, sim.x - 1.6, sim.y - 0.2, onZ(), { life: 0.4, s: 1.3, r: k.r, gg: k.g, b: k.b, vx: sim.vx * 0.4 + (Math.random() - 0.5) * 8, vy: (Math.random() - 0.3) * 7, vz: (Math.random() - 0.5) * 9 }); }

// The light of the place the track is in.
function mood() {
  const R = placeLook(spec.world); scene.background = null; air(); sun.color.set(R.sky[2]); sun.intensity = R.sunK; sunAt.set(...R.sun).normalize().multiplyScalar(48); hemi.color.set(R.sky[0]).lerp(new T.Color(R.dark ? '#7f96ff' : '#ffffff'), R.dark ? 0.8 : 0.45); hemi.groundColor.set(R.bounce); hemi.intensity = R.amb; setLamps(!!R.night); head.visible = !!R.night; setShine(gleam.texture);
}
function begin() {
  counting = neats = 0; early = 9; cold = true; $('lights').className = ''; halt(false); lesson(''); marks = [];
  flat = 0; held = []; hunted = null; stage.reset(); fx.clear(); unwreck(); heal(); setCar(); calm = 0;
  points = combo = comboT = airWas = filmT = 0; close = {}; film = []; blasts = []; moment = show2 = null;
  const c = carSpec(); sim = mode === 'little' ? new Rail(track) : new Car(track, c);
  tank = burn = paceT = 0; tryT = 0; sim.tank = 0; first = null; if (rival) { rival.sim?.reset(); rival.was = 0; rival.left = 0; }
  clock = time = carry = ended = stars = flips = idle = knock = fails = wait = 0; gotKey = false; newPaint = ''; tape = []; snap = true; lastX = sim.x; going = mode === 'little';
  rung = track.rings.map(() => false); spun = track.rolls.map(() => false); shown = -1; hud();
}
function start(m, i, s) {
  unlock(); load(m, i, s); setTune(spec.world, save.dark); Sound.setPlace(spec.world, save.dark); show('play');
  intro = INTRO; settle = 1.5; if (m === 'big') countdown(); else play('go');
}
const INTRO = 2.1;
// Cover the screen with a title card while the next track is built.
// `go` may take its time: the card stays up until it is done.
function travel(title, small, go) {
  if (travelling) return; travelling = true;
  const w = $('wipe'); $('wipeTitle').textContent = title; $('wipeText').textContent = small; w.className = 'on'; play('sweep');
  setTimeout(async () => { try { await go(); } finally { travelling = false; } requestAnimationFrame(() => setTimeout(() => { w.className = 'off'; setTimeout(() => { if (w.className === 'off') w.className = ''; }, 420); }, 120)); }, 330);
}
let travelling = false;
const TIPS = { little: ['Hold anywhere to go', 'Tap in the air to flip', 'Smash everything!', 'Let go to stop, and wait for the press to go up', 'Watch out for the swinging ball!'], big: ['Lean back in the air to flip backwards', 'The car won’t level itself in the air: tilt it to match the landing', 'Land flat for a speed boost', 'Red drums throw you into the air', 'A SLOW sign means a short landing: brake before you jump', 'Stop and wait for a press to go up', 'Keep a combo going for up to five times the points', 'Press GO just as the lights turn green for a perfect start', 'Miss a high road and you land on the low one', 'Every track hides a secret key', 'Go up on a lift by stopping on it', 'Too fast over a see-saw and you will fly'] };
// `s` can be a function that finds a track in the background, while the title card covers the screen.
const go = (m, i, s) => travel(typeof s === 'function' ? s.title : (s || byId(i)).name, TIPS[m][Math.floor(Math.random() * TIPS[m].length)], async () => start(m, i, typeof s === 'function' ? await s() : s));
const made = (title, f) => Object.assign(f, { title });
let counting = 0;
function countdown() { going = false; counting = 2.1; $('lights').className = 'on'; [...$('lights').children].forEach(i => { i.className = ''; }); }
function tickCount(dt) {
  const was = counting; counting -= dt; const L = $('lights').children;
  [1.8, 1.2, 0.6].forEach((t, i) => { if (was > t && counting <= t) { L[i].className = 'r'; play('light'); } });
  if (counting <= 0) { for (const l of L) l.className = 'g'; going = true; play('go'); if (input.gas && early < 0.42) perfect(); early = -1; setTimeout(() => { if (going) $('lights').className = ''; }, 600); }
}
// Pressing GO just before or just after the lights turn green fills some of the nitro tank. `early` is how long before green it was pressed.
let early = 9, neats = 0, cold = true;
function perfect() { early = 9; fill(0.35); play('perfect'); shout('Perfect start!'); buzz([20, 30, 20]); }
let pips = [];                                                            // the checkpoints on the line at the top
const along = x => clamp((x - 7) / (track.finish.x - 7), 0, 1);
const TWO = 1.22;                                                         // two stars for being this many times slower than three
const fmt = t => t.toFixed(1);
function hud() {
  if (mode === 'little') { if (shown !== stars) { shown = stars; $('got').querySelector('b').textContent = stars; $('clock').textContent = $('aim').textContent = ''; } return; }
  $('points').textContent = points ? points.toLocaleString('en-GB') : ''; $('combo').textContent = combo > 1 ? '×' + combo : ''; $('combo').style.setProperty('--left', comboT / 3);
  const n = Math.floor(time * 10); if (n === shown) return; shown = n;
  $('clock').textContent = fmt(time);
  const goal = !spec.t || time >= spec.t * TWO ? '' : time < spec.t ? '3 stars: ' + fmt(spec.t) : '2 stars: ' + fmt(spec.t * TWO); if ($('aim').textContent !== goal) $('aim').textContent = goal;
}
function shout(s, tint = '') { const e = $('shout'); e.textContent = s; e.className = ''; void e.offsetWidth; e.className = 'on ' + tint; }

// Points, for big drivers. Tricks close together multiply.
function earn(n, what) {
  if (screen !== 'play' || ended) return; fill(n / (mode === 'big' ? 1500 : 1100)); if (mode !== 'big') return; combo = comboT > 0 ? Math.min(5, combo + 1) : 1; comboT = 3; const got = n * combo; points += got;
  const e = document.createElement('p'); e.innerHTML = `${what} <b>+${got}</b>`; $('pops').prepend(e); while ($('pops').children.length > 1) $('pops').lastChild.remove(); setTimeout(() => e.remove(), 1600);
}
// Remember the best few seconds of the run, to show again at the end.
const best = (from, to, how) => { if (!moment || how > moment.how) moment = { from, to, how }; };
function boom(x, y, z, k) { blasts.push({ t: filmT, x, y, z, k }); fx.explode(x, y, z, k); if (screen !== 'home') { play('boom', { k, x, y, z, reach: 40 }); buzz([90, 30, 60]); } }
const CHASED = { train: 'Runaway train!', wave: 'Big wave!', snow: 'Avalanche!', dust: 'Dust storm!', dark: 'Power cut!' };
function happen(ev) {
  const { x, y, z } = sim, dust = (n, o) => fx.dust(x - 0.6, y - 0.6, z, n, { vx: sim.vx * 0.3, ...o });
  switch (ev) {
    case 'dent': { if (clock - dentAt < 0.25 || mode !== 'big') break; dentAt = clock; const q = sim.knock; hurt = Math.min(3, hurt + 0.5 + q.k * 0.06); const b = car.dent(q.x, q.y, q.k); play('crunch'); fx.sparks(x + q.x * 0.8, y + q.y, z + 0.4, 12, 6); if (b) { scene.attach(b); loose.push({ o: b, v: new T.Vector3(sim.vx * 0.5, 5, 3), w: new T.Vector3(4, 2, 7) }); } break; }
    case 'nitro': ignite(); break;
    case 'boost': play('boost'); fx.sparks(x - 1, y - 0.5, z, 10, 5); break;
    case 'fan': play('gust'); shout('Whoosh!'); break;
    case 'belt': play('boost', { rate: 0.8 }); break;
    case 'lift': play('servo', { rate: 0.6 }); shout('Going up!'); if (sim.up) learnt('lift'); break;
    case 'tip': play('plank'); play('bump'); fx.shake = Math.max(fx.shake, 0.15); break;
    case 'chase': { const c = sim.hunter()?.c; shout(CHASED[c?.what] || 'Drive!'); play('gust'); if (c?.what === 'train') play('horn', { car: 'stomper' }); buzz([40, 40, 40]); break; }
    case 'caught': shout('Caught!'); break;
    case 'jump': play('jump'); dust(4); break;
    case 'bounce': { play('bounce'); buzz(25); const p = stage.pads.find(p => Math.abs(p.position.x - x) < 4); if (p) p.squash = 1; break; }
    case 'land': if (airWas > 0.5) { best(filmT - airWas - 0.7, filmT + 0.7, airWas + (mode === 'big' ? sim.gotFlips || 0 : 0)); if (airWas > 0.8) earn(Math.round(airWas * 10) * 10, 'Air time'); }
      { const k = clamp(airWas * 1.25, 0.2, 2), on = surfaceAt(x), hard = on === 'metal' || on === 'tar'; play('land', { k, heavy: carSpec().heavy || 1, surface: on }); buzz(Math.round(10 + k * 16)); car.drop(clamp(airWas * 1.6, 0.4, 2.2)); punch = Math.max(punch, k * 0.2);
        dust(Math.round(4 + k * 9), { size: 0.7 + k * 0.35, tint: DUST[on] || TRAIL[spec.world] }); if (hard || k > 1.1) fx.sparks(x, y - 0.6, z, Math.round(hard ? 6 + k * 9 : 5), 4, sim.vx * 0.5); fx.shake = Math.max(fx.shake, 0.12 + k * 0.17); if (airWas > 0.8) { if (!smooth) neats = 0; smooth = false; } } break;
    case 'blast': if (mode === 'big') { shout('Boom!'); best(filmT - 0.9, filmT + 1.8, 1.7); hurt = Math.min(3, hurt + 0.4); } break;
    case 'flip': { const n = mode === 'little' ? 1 : sim.gotFlips; flips += n; play('flip', { k: n }); cheer(); earn(500 * n * n, n > 1 ? n + ' flips' : 'Flip'); shout(n > 2 ? n + ' flips!' : n > 1 ? 'Double flip!' : 'Flip!'); stage.emit('chip', x, y, z, 18, { spread: 4, up: 6 }); break; }
    case 'neat': {      // only a real jump gets a word said about it, and three good ones in a row a better word
      const big = airWas > 0.8, top = big && ++neats % 3 === 0; if (big) { smooth = true; play('neat', { k: top ? 1 : 0 }); } earn(top ? 600 : 200, top ? 'Perfect landing' : 'Smooth landing'); if (big && !sim.gotFlips) shout(top ? 'Perfect!' : 'Smooth!'); sim.gotFlips = 0; break; }
    case 'bonk': { const b = sim.hitBall; play('bonk'); buzz(50); shout('Bonk!'); fx.sparks(x, y, z, 16, 7); if (mode === 'big') { sim.knock = { x: b.x > x ? 1.2 : -1.2, y: 0, k: 12 }; happen('dent'); close[b.x] = -1; combo = comboT = 0; } else spill(); break; }
    case 'clang': play('bump'); buzz(40); shout('Wait for it!'); fx.sparks(x + 1.2, y, z, 10, 5); if (mode === 'little') spill(); break;
    case 'squish': play('squish'); buzz(60); shout('Squish!'); flat = 1; spill(); break;
    case 'squash': shout('Squashed!'); break;
    case 'cp': { play('cp'); marks[sim.cp] = time; const was = mode === 'big' && !spec.seed && save.splits[index]?.[sim.cp], d = was ? time - was : 0; shout(was ? (d <= 0 ? '−' : '+') + fmt(Math.abs(d)) : 'Checkpoint!', was ? d <= 0 ? 'fast' : 'slow' : ''); break; }
    case 'bump': play('bump'); buzz(40); break;
    case 'crash': if (!wreck && !doom) { doom = 0.75; hurt = 3; combo = comboT = 0; calm = 0.3; play('crash'); fx.sparks(x, y + 0.4, z, 20, 7); sim.knock = { x: 0.2, y: 0.4, k: 14 }; car.dent(0.2, 0.4, 14); } break;
    case 'fell': wreckNow(); break;
  }
}
// Little drivers drop the last few stars they picked up when something knocks them back.
let flat = 0, held = [], hunted = null;
function spill() { if (screen !== 'play') return; for (let k = 0; k < 3 && held.length; k++) { stage.stars[held.pop()].lost = true; stars--; } stage.emit('chip', sim.x, sim.y + 0.8, sim.z, 14, { spread: 5, up: 7, tint: '#ffd84a', life: 0.9 }); }
function wreckNow() { if (wreck) return; const { x, y, z } = sim; doom = 0; boom(x, y, z, 1.3); shout('Wrecked!'); breakUp(); sim.crashed = true; wait = 1.7; combo = comboT = 0; }
function heal() { hurt = doom = 0; for (const b of loose) scene.remove(b.o); loose = []; }
// A wrecked car comes apart: the wheels bounce off on their own and the burnt shell tumbles.
const CHAR = new T.MeshStandardMaterial({ color: '#17130f', roughness: 0.95, metalness: 0.2 });
function breakUp() {
  const r = () => Math.random() - 0.5, bit = (o, kick, big) => { scene.attach(o); return { o, big, v: new T.Vector3(sim.vx * 0.4 + r() * kick, 5 + Math.random() * kick * 0.6, r() * kick), w: new T.Vector3(r() * 9, r() * 6, r() * 14) }; };
  car.under.visible = false; for (const b of car.beams) b.visible = false; car.updateMatrixWorld(true); car.shell.traverse(o => { if (o.isMesh) o.material = CHAR; }); for (const b of [...car.bumpers]) if (b.parent === car.shell) loose.push(bit(b, 12));
  wreck = [...car.wheels.map(w => bit(w, 15)), bit(car.shell, 6, true)]; calm = 0.7;
}
function unwreck() { if (wreck) for (const b of wreck) scene.remove(b.o); wreck = null; }
function tumble(list, dt) {
  for (const b of list) {
    b.v.y -= 16 * dt; b.o.position.addScaledVector(b.v, dt); b.o.rotation.x += b.w.x * dt; b.o.rotation.y += b.w.y * dt; b.o.rotation.z += b.w.z * dt; const low = FLOOR + (b.big ? 0.55 : 0.35);
    if (b.o.position.y < low) { b.o.position.y = low; if (b.v.y < -2) fx.dust(b.o.position.x, low, b.o.position.z, 3); b.v.y *= -0.42; b.v.x *= 0.72; b.v.z *= 0.72; b.w.multiplyScalar(0.6); }
    if (b.big && Math.random() < dt * 34) fx.burn(b.o.position.x + (Math.random() - 0.5) * 1.6, b.o.position.y + 0.2, b.o.position.z, 0.8);
  }
}
function respawn() { fails++; unwreck(); heal(); sim.spawn(); wait = 0; snap = true; setCar(); stage.set.mend(sim.x); rung = track.rings.map(r => r.x < sim.x); spun = track.rolls.map(r => r.b < sim.x); play('cp'); }

function step() {
  clock += H;
  let ev;
  const live = screen === 'play' && going && !ended;
  if (mode === 'little') { if (sim.air) airWas = (airWas || 0) + H; }
  sim.clock = clock;
  if (mode === 'little') ev = sim.step(H, screen === 'play' ? input.gas : !ended && demo.go);
  else {
    if (!going && !ended) return;
    const roll = ended ? { gas: sim.x < track.finish.x + 15 && sim.vx < 11, brake: sim.x > track.finish.x + 15 && sim.vx > 1.5 } : input;
    if (live) { time += H; if (comboT > 0 && (comboT -= H) <= 0) combo = 0; }
    if (doom > 0 && !wreck && (doom -= H) <= 0) wreckNow(); airWas = sim.airT; const loopWas = sim.phase.reduce((a, b) => a + (b === 2), 0);
    if (!wreck) ev = sim.step(H, roll); else ev = [];
    if (live && sim.phase.reduce((a, b) => a + (b === 2), 0) > loopWas && sim.vx > 0) { earn(250, 'Loop'); cheer(); }
    if (wreck) { if ((wait -= H) <= 0) respawn(); return; }
    if (!wreck && !(sim.knocked > 0)) for (const s of stage.swings) {
      const b = stage.swingPos(s, clock); if (live && close[s.x] !== -1) { const d = Math.hypot(b.y - sim.y, b.z - sim.z), near = Math.abs(b.x - sim.x) < 1.2; if (near) close[s.x] = Math.min(close[s.x] || 99, d); else if (close[s.x] && sim.x > s.x + 1.2) { if (close[s.x] < 5) earn(300, 'Near miss'); close[s.x] = -1; } }
    }
    if (live && Math.floor(time * 15) > tape.length / 5 - 1) tape.push(...[sim.x, sim.y, sim.z, sim.a, sim.yaw].map(v => Math.round(v * 100) / 100));
    if (track.key && !gotKey && live && Math.hypot(track.key.x - sim.x, track.key.y - sim.y) < 1.7) { gotKey = true; stage.key.visible = false; play('key'); shout('Secret key!'); stage.emit('chip', sim.x, sim.y, sim.z, 30, { tint: '#7ff0ff' }); }
  }
  filmT += H; if (!ended || ended < 1) if (film.length < filmT * 30) film.push([sim.x, sim.y, sim.z, sim.a, sim.yaw, sim.comp[0], sim.comp[1]]);
  for (const e of ev) if (e !== 'fell' || !ended) happen(e);
  if (mode === 'little') { const c = sim.hunter()?.c || null; if (c !== hunted) { hunted = c; if (c) happen('chase'); } }
  if (mode === 'little') { if (!sim.air) airWas = 0; } else sim.gotFlips = 0;
  if (mode === 'little') stage.stars.forEach((s, i) => { if (!s.got && Math.abs(s.s - sim.s) < 0.9) { stage.collect(i); held.push(i); stars++; if (screen === 'play') { play('star'); fill(0.025); } } });
  track.smash.forEach((s, i) => {
    if (stage.smashed.has(i) || sim.x < s.x - 1.6 || sim.x > s.x + 3 || Math.abs(sim.y - s.y) > 4) return;
    const bang = s.kind === 'barrels' ? 1 : s.kind === 'tower' ? 1.5 : 0;
    if (bang) { boom(s.x + 0.6, s.y + 0.8, track.zAt(s.x).z, bang); if (mode === 'little') sim.bobV = 7; if (s.kind === 'tower') calm = 0.5; }
    const z = track.zAt(s.x).z, loud = screen !== 'home';
    if (s.kind === 'splash') { fx.splash(s.x + 2, s.y, z, sim.vx); if (loud) play('splash'); stage.smashed.add(i); return; }
    if (s.kind === 'button') { fx.fireworks(s.x, s.y + 3, z, 8); stage.smash(i, 0); if (loud) { play('key'); shout('Fireworks!'); buzz([20, 60, 20]); } return; }
    const crush = s.kind === 'scrap' && carSpec().crush; if (crush) { fx.dust(s.x + 0.5, s.y + 0.4, z, 14, { size: 1.2 }); fx.shake = 0.6; if (mode === 'little') sim.bobV = 5; } else if (!bang && s.kind !== 'glass') fx.dust(s.x + 0.5, s.y + 0.6, z, s.kind === 'sand' || s.kind === 'snowmen' ? 26 : 6, s.kind === 'snowmen' ? { tint: [0.95, 0.97, 1], size: 1.4, vx: sim.vx * 0.4 } : s.kind === 'sand' ? { tint: [0.93, 0.76, 0.48], size: 1.3, vx: sim.vx * 0.4 } : {});
    stage.smash(i, Math.max(4, sim.vx) * (0.8 + 0.2 * (carSpec().heavy || 1)), bang, crush); if (s.kind === 'glass') { fx.sparks(s.x, s.y + 2, z + 1, 16, 7, sim.vx * 0.4); if (loud) { play('glass'); buzz(25); } earn(150, 'Through the window'); return; } if (loud) { play(s.kind === 'scrap' ? 'crunch' : s.kind === 'balls' ? 'bounce' : s.kind === 'sand' || s.kind === 'snowmen' ? 'hitSand' : 'smash', s.kind === 'sand' || s.kind === 'snowmen' ? { gain: 1.6 } : {}); buzz(35); } earn(bang ? 250 : 100, crush ? 'Crushed' : bang ? 'Kaboom' : 'Smash');
  });
  track.rings.forEach((r, i) => {
    if (rung[i] || sim.x < r.x) return; rung[i] = true; if (Math.abs(sim.y - r.y) > RING - 0.2) return;
    for (let k = 0; k < 26; k++) { const a = k / 26 * 6.283; fx.add(0, r.x, r.y + Math.sin(a) * RING, r.z + Math.cos(a) * RING, { life: 0.45, s: 1, grow: 2.5, vx: sim.vx * 0.35, vy: Math.sin(a) * 4, vz: Math.cos(a) * 4 }); }
    fx.sparks(r.x, r.y, r.z, 24, 7, sim.vx * 0.5); if (screen === 'play') { play('fire'); shout('Through the fire!'); earn(400, 'Ring of fire'); cheer(); buzz(30); }
  });
  track.rolls.forEach((r, i) => { if (spun[i] || sim.x < r.b - 1.5) return; spun[i] = true; if (screen !== 'play' || sim.crashed) return; play('flip'); shout('Barrel roll!'); earn(600, 'Barrel roll'); cheer(); best(filmT - 1.9, filmT + 0.5, 2.2); });
  if (!ended && sim.x > track.finish.x && !sim.crashed) finish();
}
const demo = { go: true, hold: 0 };
// How fast the game runs: easy driving and full controls each have three speeds, on a button beside the pause button. Everything in the
// drive speeds up together, the clock on the screen too, so every jump still fits and times, rivals and saved runs mean the same at any speed.
const PACES = { little: [1, 1.35, 1.7], big: [1, 1.25, 1.5] }, PACE = ['Easy speed', 'Fast', 'Turbo'];
const pace = () => (screen === 'play' && going && !ended ? PACES[mode][save.pace] : 1);
function setPace(n) { save.pace = n; store(); labels(); }
for (const id of ['pace', 'pace2']) $(id).addEventListener('click', () => { unlock(); setPace((save.pace + 1) % 3); play(save.pace ? 'on' : 'off'); if (screen === 'play') { shout(PACE[save.pace] + '!'); if (save.pace) play('whoosh', { rate: 0.8 + save.pace * 0.25 }); } });
function finish() {
  ended = 0.001; if (mode === 'little') sim.done = true;
  if (screen !== 'play') return;
  play('win'); cheered = clock; if (!save.still) calm = 0.8; buzz([30, 40, 30, 40, 90]); shout(mode === 'little' ? 'Hooray!' : fmt(time));
  const f = track.finish; for (const z of [-2.4, 2.4]) stage.emit('chip', f.x, f.y + 5, f.z + z, 70, { spread: 7, up: 8, life: 2.2 });
}
// Rep for a finish, whichever way it was driven, and what that unlocks.
function reward(n, was, won) {
  const got = 80 + n * 50 + Math.max(0, n - was) * 80 + Math.min(300, Math.round(points / 20)) + (won ? 200 : 0) + (mode === 'little' ? flips * 20 : 0), a = rank(save.rep); save.rep += got; const b = rank(save.rep), up = b.level > a.level;
  $('repGot').textContent = `+${got} rep`; $('repLevel').textContent = b.level; const bar = $('repBar'); bar.style.transition = 'none'; bar.style.setProperty('--v', up ? 0 : a.left / a.need); void bar.offsetWidth; bar.style.transition = ''; bar.style.setProperty('--v', b.left / b.need);
  $('rep').classList.toggle('up', up); if (up) setTimeout(() => play('level'), 900); return up ? unlocked(a.level, b.level) : [];
}
function results() {
  const clean = mode === 'big' && !fails, starsWere = index ? save.stars[index] || 0 : 3; let won = false, fresh1 = false, duel = '';
  const before = CARS.filter(owned).map(c => c.id); let n, title, text = '';
  if (mode === 'little') {
    const goal = spec.flips || 2; n = 1 + (stars >= track.stars.length ? 1 : 0) + (flips >= goal ? 1 : 0); title = n === 3 ? 'Brilliant driving!' : 'You did it!';
    text = `${stars} of ${track.stars.length} stars, ${flips} of ${goal} ${goal === 1 ? 'flip' : 'flips'}` + (flips ? '' : '. Tap in the air to flip');
  } else if (spec.daily) {
    const d = save.daily, k = mode + spec.daily, old = d[k]; n = time <= spec.t ? 3 : time <= spec.t * TWO ? 2 : 1; title = fmt(time) + ' seconds'; for (const q in d) if (!q.endsWith(spec.daily)) delete d[q];
    text = !old ? `Today's first go` : points > old.p ? 'Your best score today' : `Today's best: ${old.p.toLocaleString('en-GB')} points`; d[k] = { p: Math.max(points, old?.p || 0), t: Math.min(time, old?.t || 999), n: Math.max(n, old?.n || 0) };
  } else {
    n = !spec.t ? 3 : time <= spec.t ? 3 : time <= spec.t * TWO ? 2 : 1; title = fmt(time) + ' seconds'; const old = save.best[index];
    if (rival) { const d = rival.t - time; won = d > 0; if (won && !save.beat[index]) { save.beat[index] = 1; fresh1 = true; } duel = won ? `You beat ${rival.name} by ${fmt(Math.max(0.1, d))} seconds` : `${rival.name} was ${fmt(Math.max(0.1, -d))} seconds ahead`; }
    if (spec.t && !spec.seed) {
      text = !old ? 'First finish' : time < old ? `New best, ${fmt(old - time)} faster` : `Best: ${fmt(old)}`;
      if (!old || time < old) { save.best[index] = Math.round(time * 100) / 100; save.ghost[index] = tape; save.splits[index] = marks.map(v => Math.round((v || 0) * 100) / 100); }
      if (clean) { save.clean[index] = 1; text += ' · No wrecks!'; }
      if (points > (save.points[index] || 0)) save.points[index] = points;
      if (gotKey && !save.keys[index]) { save.keys[index] = 1; newPaint = Object.keys(KEYPAINTS).find(k => KEYPAINTS[k] === keyTotal()) || ''; }
    } else text = `${flips} ${flips === 1 ? 'flip' : 'flips'}`;
  }
  if (mode === 'little' && spec.daily) save.daily[mode + spec.daily] = { p: 0, n: Math.max(n, save.daily[mode + spec.daily]?.n || 0) };
  if (mode === 'little' && rival) title = `You beat ${rival.name}!`; if (duel) text = duel + '. ' + text; const parts = reward(n, starsWere, fresh1);
  if (cup) { cup.time += time; const c = CUPS[cup.id], done = c.list.slice(0, cup.at + 1).reduce((s, i) => s + byId(i).t, 0); text = `${c.name}, track ${cup.at + 1} of ${c.list.length}. Total ${fmt(cup.time)}, gold pace ${fmt(done)}`; }
  if (index) { save.stars[index] = Math.max(save.stars[index] || 0, n); if (mode === 'big') save.full[index] = Math.max(save.full[index] || 0, n); }
  store(); countUp(mode === 'big' ? points : 0); $('doneName').textContent = spec.name; $('again2').hidden = !moment;
  [...$('medal').children].forEach((s, i) => { s.className = 'st'; void s.offsetWidth; if (i < n) { s.className = 'st on'; setTimeout(() => play('medal', { k: i }), i * 300 + 150); } });
  $('doneTitle').textContent = title; $('doneText').textContent = text;
  $('rep').hidden = false; medalLook(''); const fresh = CARS.find(c => owned(c) && !before.includes(c.id)); $('fresh').textContent = [newPaint && `${keyTotal()} secret keys! New paint: ${newPaint}`, fresh && `New car: ${fresh.name}`, parts.length && `New in the garage: ${parts.map(p => p.name + ({ wheels: ' wheels', glow: ' neon', flame: ' nitro', sticker: '' }[KIND(p)])).join(' and ')}`].filter(Boolean).join('. ');
  if (fresh) { save.car = fresh.id; store(); setCar(); setTimeout(() => { play('key'); play('horn', { car: fresh.id }); }, 1100); stage.emit('chip', sim.x, sim.y + 1, sim.z, 60, { spread: 6, up: 8, life: 1.6 }); }
  show('done');
}

// The score runs up to its total, with a tick for each step.
let counter = 0;
function countUp(n) {
  clearInterval(counter); const e = $('donePoints'), say = v => { e.textContent = n ? Math.round(v).toLocaleString('en-GB') + ' points' : ''; }; if (!n || save.still) return say(n); let i = 0; say(0);
  counter = setInterval(() => { const u = Math.min(1, ++i / 18), q = 1 - (1 - u) ** 2; say(n * q); if (screen === 'done') play('count', { k: q }); if (u === 1 || screen !== 'done') { clearInterval(counter); say(n); } }, 55);
}

const KIND = p => Object.keys(PARTS).find(k => PARTS[k].includes(p));
const medalLook = kind => { $('medal').className = kind; };
// The end of a cup: one total time for all its tracks.
function cupDone() {
  const c = CUPS[cup.id], total = cup.time, n = total <= c.t ? 3 : total <= c.t * TWO ? 2 : 1, old = save.cups[c.id], won = n > 1 && !(old?.n > 1);
  save.cups[c.id] = { n: Math.max(n, old?.n || 0), t: Math.min(total, old?.t || 1e9) }; store(); cup.over = true;
  $('doneName').textContent = c.name; $('doneTitle').textContent = ['', 'Bronze!', 'Silver!', 'Gold!'][n]; clearInterval(counter); $('donePoints').textContent = fmt(total) + ' seconds';
  $('doneText').textContent = n === 3 ? (old && old.t < total ? `Best: ${fmt(old.t)}` : 'The best there is') : `${n === 2 ? 'Gold' : 'Silver'} is ${fmt(n === 2 ? c.t : c.t * TWO)}`; $('fresh').textContent = won ? `New metal paint for every car: ${c.paint}!` : ''; $('again2').hidden = $('rep').hidden = true;
  medalLook('cup n' + n); play('win'); buzz([30, 40, 30, 40, 90]); for (const z of [-2, 2]) stage.emit('chip', sim.x, sim.y + 4, sim.z + z, 60, { spread: 7, up: 8, life: 2 });
}

function place(o, s) { o.position.set(s.x, s.y, s.z); o.rotation.set(track ? rollAt(track, s.x) : 0, -s.yaw, s.a); }
let chaseLook = 0;
function view(dt) {
  const c = car.position, up = wide, k = 1 - Math.exp(-dt * 7), fast = screen === 'play' && !wreck ? clamp((Math.abs(sim.vx) * pace() - 12) / 13, 0, 1.3) + (sim.boosting > 0 || (mode === 'little' && sim.v > 14) ? 0.6 : 0) + turboLook * 0.9 : 0;
  zoom += (fast - zoom) * (1 - Math.exp(-dt * 4)); post.rush = clamp(zoom - 0.25, 0, 1.4) * 0.6; const fov = 44 + wide * 18 + zoom * 7 - (show2 ? 10 : 0); if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); }
  if (show2) return replayView(dt);
  if (screen === 'done' && ended) {
    orbit += dt * 0.5; const d = 8.5 + up * 2.6, a = 0.9 + Math.sin(orbit) * 0.55;
    A.set(c.x + Math.sin(a) * d * 0.75, c.y + 1.9 + up, c.z + Math.cos(a) * d); B.set(c.x, c.y - 0.2 - up * 2.6, c.z);
    const k = 2.6 * (1 - up); B.x += Math.cos(a) * k; B.z -= Math.sin(a) * k * 0.75;
  } else {
    const rail = track.zAt(sim.x), high = clamp((sim.y - rail.y - 1) * 0.12, 0, 0.8), inLoop = sim.loop !== undefined, side = track.loops.reduce((m, q) => Math.max(m, clamp((q.r + 8 - Math.abs(c.x - q.cx)) / 7, 0, 1)), 0) * (1 - up * 0.5), two = track.loops.find(q => q.more && Math.abs(c.x + 3 - q.cx) < q.r + 15), pair = two ? clamp((two.r + 15 - Math.abs(c.x + 3 - two.cx)) / 8, 0, 1) : 0, z = 1 + high * 0.55 + clamp(sim.vx / 60, 0, 0.35), l = inLoop ? track.loops[sim.loop] : null;
    chaseLook += ((screen === 'play' && sim.hunter?.() ? 1 : 0) - chaseLook) * (snap ? 1 : 1 - Math.exp(-dt * 2.2));
    focusY += ((l ? l.cy - 0.6 : c.y * 0.75 + rail.y * 0.25) - focusY) * (snap ? 1 : 1 - Math.exp(-dt * 5));
    const ahead = 3.6 - up * 2.2, run = chaseLook * (1 - up * 0.7), X = l ? c.x * 0.4 + l.cx * 0.6 : c.x;
    A.set(X - (6.6 + up * 3 - side * 4.4 - run * 5.6 * (1 - side)) * z, focusY + (2.9 + up * 3.6 - side * 0.9 + run * 1.4) * z, c.z + (7.7 + up * 5 + Math.max(side * 3.6, run * 6.6)) * z); B.set(X + ahead - run * 4.4, focusY + 0.7 - up * 0.5, rail.z);
    if (pair) { A.lerp(D.set(two.cx + 1, two.cy + 0.9, track.zAt(two.cx - two.r - 2).z + 21 + up * 9), pair); B.lerp(D.set(two.cx + 1, two.cy - 0.5, rail.z), pair); }     // square on to a corkscrew, to see right through both loops
    if (screen === 'home' && !up) B.y += 0.2;
  }
  if (snap) { eye.copy(A); look.copy(B); snap = false; } else { eye.lerp(A, k); look.x += (B.x - look.x) * Math.min(1, k * 1.7); look.y += (B.y - look.y) * k; look.z += (B.z - look.z) * k; }
  camera.position.copy(eye);
  if (intro > 0 && screen === 'play') {                                     // sweep round from the front of the car to behind it
    intro -= dt; const q = clamp(intro / INTRO, 0, 1), e = q * q * (3 - 2 * q), r1 = Math.hypot(A.x - c.x, A.z - c.z), a1 = Math.atan2(A.z - c.z, A.x - c.x), a = a1 + (0.62 - a1) * e, r0 = r1 + (4.9 + up * 3 - r1) * e;
    camera.position.set(c.x + Math.cos(a) * r0, A.y + (c.y + 0.35 - A.y) * e, c.z + Math.sin(a) * r0); eye.copy(A); look.copy(B).lerp(D.set(c.x + 0.2, c.y + 0.1, c.z), e);
  }
  if (fx.shake > 0 && !save.still) { const q = fx.shake * fx.shake * 0.5, t = performance.now() / 1000; camera.position.x += Math.sin(t * 71) * q; camera.position.y += Math.sin(t * 83 + 1) * q; } if (punch > 0.002 && !save.still) camera.position.y -= punch * (1 + turboLook * 0.3); camera.lookAt(look);
  sun.target.position.set(c.x + 5, 0, c.z - 3); sun.position.copy(sun.target.position).add(sunAt); sun.target.updateMatrixWorld();
}
const D = new T.Vector3(), sunAt = new T.Vector3(), A = new T.Vector3(), B = new T.Vector3();

// ---- the best moment again, slowly, from beside the track
function startReplay(then) {
  if (!moment || film.length < 20) return then(); const t0 = Math.max(0, moment.from), t1 = Math.min((film.length - 2) / 30, moment.to), at = f => film[Math.min(film.length - 2, Math.max(0, Math.floor(f * 30)))], m = at((t0 + t1) / 2), side = at(t0);
  show2 = { t: t0, t1, then, cam: new T.Vector3(m[0] + 2.5, Math.min(m[1], side[1]) + 0.4, m[2] + 7.5 + wide * 6), at: new T.Vector3(side[0], side[1], side[2]), blasts: blasts.filter(b => b.t >= t0 && b.t <= t1) };
  if (wreck) unwreck(); heal(); setCar(); car.last = null; fx.clear(); show('replay'); play('sweep'); if (rival) rival.car.visible = false;
}
function endReplay() { const f = show2?.then; show2 = null; snap = true; if (f) { place(car, sim); f(); } }
function stepReplay(dt) {
  const s = show2, span = s.t1 - s.t; s.t += dt * 0.42; const i = Math.min(film.length - 2, Math.floor(s.t * 30)), f = clamp(s.t * 30 - i, 0, 1), a = film[i], b = film[i + 1], g = a.map((v, k) => v + (b[k] - v) * f);
  place(car, { x: g[0], y: g[1], z: g[2], a: g[3], yaw: g[4] }); car.turn(g[0] - (car.last ?? g[0]), [g[5], g[6]]); car.last = g[0];
  s.blasts = s.blasts.filter(q => { if (q.t > s.t) return true; fx.explode(q.x, q.y, q.z, q.k); play('boom', { k: q.k, rate: 0.62 }); return false; }); fx.update(dt * 0.5); stage.update(dt * 0.5, performance.now() / 1000, clock, car.position, eye); if (span <= 0) endReplay();
}
function replayView(dt) { const s = show2, c = car.position; s.at.lerp(c, 1 - Math.exp(-dt * 9)); s.cam.x += dt * 0.5; camera.position.copy(s.cam); if (fx.shake > 0 && !save.still) camera.position.y += Math.sin(performance.now() * 0.08) * fx.shake * 0.12; camera.lookAt(s.at); eye.copy(s.cam); sun.target.position.set(c.x + 5, 0, c.z - 3); sun.position.copy(sun.target.position).add(sunAt); sun.target.updateMatrixWorld(); }

// Small signs of life: the body moving on its springs, headlights on the road, and cameras flashing in the crowd.
const TRAIL = { alpine: [0.62, 0.56, 0.44], canyon: [0.86, 0.68, 0.42], docks: [0.72, 0.72, 0.72], city: [0.42, 0.4, 0.5], snow: [0.94, 0.96, 1], beach: [0.9, 0.78, 0.55] };
let cheered = 0;
function alive(dt) {
  const down = mode === 'little' ? !sim.air : !!sim.ground, v = mode === 'little' ? sim.v : sim.vx; car.live(dt, v, screen === 'play' && (mode === 'big' ? input.brake : !input.gas && v > 1.5), down);
  if (head.visible) { const c = Math.cos(sim.a), s = Math.sin(sim.a); head.position.set(sim.x + c * 1.5 - s * 0.35, sim.y + s * 1.5 + c * 0.35, onZ()); head.target.position.set(sim.x + c * 12 + s * 1.6, sim.y + s * 12 - c * 1.6, onZ()); head.target.updateMatrixWorld(); }
  for (const r of track.rings) if (Math.abs(r.x - sim.x - 8) < 34) for (let n = dt * 110; n > Math.random(); n--) { const a = Math.random() * 6.283; fx.add(0, r.x, r.y + Math.sin(a) * RING, r.z + Math.cos(a) * RING, { life: 0.35 + Math.random() * 0.25, s: 0.75, grow: 1.1, vy: 2.8, drag: 1 }); }
  if (stage.set.fallen !== fallen) { if (stage.set.fallen > fallen && screen === 'play') { if (stage.set.fallen % 3 === 0) play('plank'); fx.dust(sim.x - 3, sim.y - 0.9, sim.z, 1, { size: 0.6 }); fx.shake = Math.max(fx.shake, 0.18); } fallen = stage.set.fallen; }
  if (down && v > 8 && Math.random() < dt * 42) { const c = Math.cos(sim.a), s = Math.sin(sim.a), side = Math.random() < 0.5 ? 0.6 : -0.6; fx.dust(sim.x - c * 1.5 + s * 0.6, sim.y - s * 1.5 - c * 0.6, onZ() + side, 1, { tint: TRAIL[spec.world], size: 0.75, vx: v * 0.12 }); }     // a trail of dust off the back wheels
  const F = stage.place.folk; if (F.length && Math.random() < dt * (down ? 5 : 22)) for (let i = 0; i < 6; i++) { const p = F[Math.floor(Math.random() * F.length)]; if (Math.abs(p[0] - sim.x - 10) < 32) { fx.add(4, p[0], p[1] + 1.5, p[2] + 0.4, { life: 0.09, s: 0.7, grow: 3 }); break; } }
}
const cheer = () => { if (screen !== 'play' || clock - cheered < 1.6 && clock > cheered) return; cheered = clock; play('cheer', { k: Math.min(3, combo || 1), ...(crowdNear() || {}), reach: 60 }); };
function frame(dt) { picture(dt); hear(dt); }
function picture(dt) {
  if (screen === 'garage') return showroom(dt);
  if (screen === 'pick') { parked = true; return; }     // nothing moves behind the list of tracks, so save the battery
  if (show2) { stepReplay(dt); view(dt); draw(); return; }
  if (screen !== 'paused') {
    if (counting > 0 && screen === 'play') tickCount(dt);
    calm = Math.max(0, calm - dt); const rate = (calm > 0 ? 0.35 : 1) * pace(); carry += dt * rate; while (carry > H) { carry -= H; step(); }
    if (screen === 'home' && ended) { demo.hold += dt; if (demo.hold > 2.5) { demo.hold = 0; begin(); } }
    if (ended && screen === 'play') { ended += dt; if (ended > (mode === 'little' ? 2.3 : 1.7)) startReplay(results); }
    if (loose.length) tumble(loose, dt * (calm > 0 ? 0.35 : 1));
    if (hurt >= 1 && !wreck && screen === 'play' && Math.random() < dt * (6 + hurt * 9)) { const nx = sim.x + Math.cos(sim.a) * 1.1 - Math.sin(sim.a) * 0.1, ny = sim.y + Math.sin(sim.a) * 1.1 + Math.cos(sim.a) * 0.15, g = hurt > 2 ? 0.1 : 0.5; if (hurt >= 2.6 || doom) fx.burn(nx, ny, onZ(), 0.45); else fx.dust(nx, ny, onZ(), 1, { tint: [g, g, g], size: 0.8, vx: sim.vx * 0.5 }); }
    if (wreck) tumble(wreck, dt * (calm > 0 ? 0.35 : 1)); else { place(car, sim); car.translateZ(MINE * lane); car.turn((sim.x - lastX) + (sim.slip && input.gas ? (sim.ground ? Math.min(6, sim.slip[1]) * 1.2 : 14) * dt : 0), sim.comp); if (sim.slip && sim.slip[1] > 3 && sim.ground && Math.random() < dt * 40) fx.dust(sim.x - 1, sim.y - 0.65, onZ(), 1, { tint: [0.8, 0.8, 0.82], size: 0.8 }); }
    if (!wreck) alive(dt); chase(dt * rate); if (screen === 'play') nitro(dt);
    lastX = sim.x; const ft = dt * (calm > 0 ? 0.45 : 1); fx.update(ft);
    if (flat > 0) flat = Math.max(0, flat - dt * 1.4); car.scale.set(1 + flat * 0.15, 1 - flat * 0.55, 1 + flat * 0.2);
    if (mode === 'little' && !sim.air) car.position.y += clamp(sim.bob, -0.13, 0.1);
    if (ghost) { const i = Math.min(Math.floor(time * 15), reel.length / 5 - 2), j = Math.max(0, i) * 5, f = clamp(time * 15 - i, 0, 1), g = n => reel[j + n] + (reel[j + n + 5] - reel[j + n]) * f; ghost.visible = going && !ended; beside(dt, g(0), g(1)); place(ghost, { x: g(0), y: g(1), z: g(2), a: g(3), yaw: g(4) }); ghost.translateZ(YOURS * lane); }
    if (screen === 'play') {
      hud(); for (const e of pips) if (e.done !== sim.x > e.x - 1.9) { e.done = !e.done; e.className = e.done ? 'done' : ''; } $('bar').style.setProperty('--p', along(sim.x)); if (rival) $('bar').style.setProperty('--q', along(sim.x - rival.gap)); if (mode === 'big') stuck(dt);
      idle = input.gas || !going ? 0 : idle + dt; $('hint').className = mode === 'little' && idle > (halted ? 9 : freed > 0 ? 0.3 : 1.6) && !ended ? 'on' : ''; freed -= dt; teach(dt);
      if (sim.boosting || (mode === 'little' && sim.v > 14)) fx.add(0, sim.x - 1.6 * Math.cos(sim.a), sim.y - 0.35 - 1.6 * Math.sin(sim.a), onZ(), { life: 0.16, s: 0.35, grow: 1.5, vx: sim.vx * 0.7 });
    }
    stage.sim = sim; stage.rival = rival && screen === 'play' ? rival.car.position : null; stage.other = rival && screen === 'play' ? sim.x - rival.gap : -1e9; stage.update(ft, performance.now() / 1000, clock, car.position, eye);
  }
  punch *= Math.exp(-dt * 9); view(dt); draw();
}
// The way back to the last checkpoint only shows when the car has stopped getting anywhere. It is always on the pause card too.
let still = 0;
function stuck(dt) { still = going && !ended && !wreck && time > 3 && Math.abs(sim.vx) < 0.8 && (input.gas || Math.cos(sim.a) < 0.2) ? still + dt : 0; $('again').classList.toggle('on', still > 1.5); }

// ---- what is heard. Everything that makes a noise by itself is told where it is, once per picture; sound.js does the rest.
const DUST = { wood: [0.6, 0.48, 0.34], metal: [0.7, 0.7, 0.72], tar: [0.45, 0.44, 0.48], snow: [0.95, 0.97, 1], sand: [0.92, 0.8, 0.56], dirt: null };
let ground = null, stands = null, punch = 0, smooth = false, blip = 0, heardX = 0, otherX = null, otherV = 0, inAir = 0;
const surfaceAt = x => ground?.[clamp(Math.floor(x), 0, ground.length - 1)] || 'wood';
// Where people stand, as a few spots along the track.
function crowdNear() {
  if (!stage) return null; if (!stands) { const m = new Map(); for (const p of stage.place.folk) { const k = Math.round(p[0] / 16), q = m.get(k) || m.set(k, { x: 0, y: 0, z: 0, n: 0 }).get(k); q.x += p[0]; q.y += p[1]; q.z += p[2]; q.n++; } stands = [...m.values()].map(q => ({ x: q.x / q.n, y: q.y / q.n, z: q.z / q.n, n: q.n })); }
  let best = null, d = 70; for (const q of stands) { const k = Math.abs(q.x - sim.x); if (k < d) { d = k; best = q; } } return best;
}
function hear(dt) {
  if (dt <= 0) return; blip = Math.max(0, blip - dt); const playing = screen === 'play', out = playing || screen === 'replay';
  Sound.listen(camera); Sound.hush(screen === 'paused' ? 0.75 : playing && wreck ? 0.55 : playing && doom ? 0.4 : screen === 'replay' ? 0.22 : 0);
  if (blip > 0) Sound.drive({ v: 0, gas: blip > 0.75 && blip < 1.05, ground: false, on: true, cold: true }, dt);
  else if (screen === 'replay') { const v = (car.position.x - heardX) / dt; Sound.drive({ v: clamp(Math.abs(v), 0, 26), gas: true, ground: Math.abs(car.position.y - track.zAt(car.position.x).y) < 1.2, on: true, slow: true, surface: surfaceAt(car.position.x) }, dt); }
  else if (out) {
    const down = mode === 'little' ? !sim.air : !!sim.ground; inAir = down ? 0 : inAir + dt; const v = (mode === 'little' ? sim.v : sim.vx) * (1 + (pace() - 1) * 0.6), gas = input.gas && !ended;
    Sound.drive({ v, gas, brake: mode === 'big' ? input.brake : !gas && v > 5 && !ended, ground: inAir < 0.09 && (going || !gas), slip: sim.slip && sim.ground ? clamp(sim.slip[1] / 8, 0, 1) : 0, nitro: burn > 0, on: !wreck, cold, surface: surfaceAt(sim.x), tube: track.tubes.some(q => sim.x > q.a && sim.x < q.b) || track.pipes.some(q => sim.x > q.a && sim.x < q.b) }, dt); cold = false;
    if (dial.pop && !wreck) { const c = Math.cos(sim.a), s = Math.sin(sim.a); for (const z of [-0.36, 0.36]) for (let i = 0; i < 3; i++) fx.add(0, sim.x - c * 1.75 + s * 0.3, sim.y - s * 1.75 - c * 0.3, onZ() + z, { life: 0.1 + Math.random() * 0.08, s: 0.32, grow: 3, vx: sim.vx * 0.8 - c * 3, vy: sim.vy * 0.8 || 0, r: 1, gg: 0.62, b: 0.25, drag: 0 }); }
  } else Sound.drive({ v: 0, on: false }, dt);
  heardX = car ? car.position.x : 0;
  if (rival && playing) { const x = rival.car.position.x, v = otherX === null ? 0 : Math.abs(x - otherX) / dt; otherV += (Math.min(40, v) - otherV) * 0.25; otherX = x; Sound.other(rival.kind ||= CARS.find(c => c.id === rival.id)?.kind, rival.car.position, otherV, !ended || ended < 1.5, dt); } else { otherX = null; Sound.other('', null, 0, false, dt); }
  if (out) {
    for (const s of stage.swings) if (Math.abs(s.x - sim.x) < 40) { const b = stage.swingPos(s, clock), w = s.heard ? Math.hypot(b.y - s.heard.y, b.z - s.heard.z) / dt : 0; s.heard = { y: b.y, z: b.z }; Sound.source('ball', b, clamp(w / 14, 0, 1) * 0.8, 0.7 + clamp(w / 20, 0, 0.8), 9); }
    for (const f of track.fans) Sound.source('fan', { x: (f.a + f.b) / 2, y: f.y - 3, z: track.zAt(f.a).z }, 0.6, 1, 14); for (const r of track.rings) Sound.source('flames', r, 0.7, 1, 10);
    const far = sim.hunter?.(); if (far && !ended) { const k = clamp(1.3 - (sim.x - far.x) / 24, 0.15, 1); Sound.source('rumble', { x: Math.max(far.x, sim.x - 9), y: sim.y, z: sim.z }, k, 0.85 + k * 0.3, 22); if (playing) fx.shake = Math.max(fx.shake, k * 0.16); }
    for (const q of track.belts) if (sim.x > q.a - 12 && sim.x < q.b + 12) Sound.source('fan', { x: clamp(sim.x, q.a, q.b), y: sim.y, z: sim.z }, 0.35, 0.7, 14);
    const q = crowdNear(); if (q) Sound.source('murmur', q, 0.34 * Math.min(1, q.n / 40), 1, 22); const t = stage.place.train; if (t) Sound.source('train', { x: t.position.x, y: t.position.y + 2, z: t.position.z }, 0.6, 1, 16);
  }
  if (screen === 'garage') Sound.ambience(dt); else Sound.ambience(dt, screen === 'pick' || screen === 'home' || screen === 'settings' ? 0.55 : 1);
  const p = playing ? (sim.x - 7) / (track.finish.x - 7) : 0; Sound.energy(!playing || ended ? (screen === 'garage' ? 1 : 0) : !going ? 0 : burn > 0 || p > 0.8 ? 3 : combo > 1 || p > 0.35 ? 2 : 1); Sound.tidy(dt);
}
const draw = () => { stage.look(camera, car.position, LEVELS[level].reach); post.render(scene, camera); };
let last = 0, slow = 0, frames = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const raw = (now - last) / 1000; if (LEVELS[level].plain && raw < 0.0105) return;     // a fast screen would ask a weak tablet for 120 pictures a second: 60 steady ones are better
  const dt = Math.min(0.05, raw); last = now; if (dt <= 0) return;
  frame(dt);
  if (settle > 0) { settle -= raw; slow = frames = 0; return; }
  if (screen === 'pick') { slow = frames = 0; return; }
  if (raw < 1) { slow += raw; if (++frames === 90 || frames > 11 && slow > 1.3) { judge(slow / frames * 1000); slow = frames = 0; } }
}
// Draw less when the phone can't keep up. Battery savers hold a phone at 30 frames a second however little there is to draw, so the
// first time it runs at exactly that, try the plainest picture for a moment: if that is no faster, put the detail back and leave it alone.
let testing = -1, held30 = false, tested = false, before = 0;
function judge(ms) {
  if (document.hidden || save.look === 'high') return; const even = ms > 31 && ms < 35.5, keep = () => { if (save.look === 'auto') { save.level = level; store(); } };
  if (testing >= 0) { held30 = even; setLevel(even ? testing : Math.max(0, testing - 1)); testing = -1; tested = true; return keep(); }
  // Already plain: draw fewer dots, unless the last time that made no difference.
  if (level === 0) { if (ms > (held30 ? 36 : 21) && squeeze > 0.6 && (!before || ms < before * 0.93)) { before = ms; squeeze *= 0.86; setLevel(0); } else if (before && ms >= before * 0.93 && squeeze < 1) { squeeze = 1; before = 1e-6; setLevel(0); } return; }
  if (ms <= (held30 ? 36 : 22)) return;
  if (even && !tested) { testing = level; return setLevel(0); }
  setLevel(Math.max(0, level - (ms > 70 ? 4 : ms > 45 ? 2 : 1))); keep();
}

// ---- teaching. Little drivers can't read yet, so the big button itself turns into a red hand while something is in the way.
let halted = false, haltFor = 0, look2 = 0, freed = 0, marks = [], parked = false, cup = null;
function halt(on) { if (halted === on) return; halted = on; haltFor = 0; $('go').classList.toggle('wait', on); if (screen === 'play' && going && !ended) { play(on ? 'stop' : 'clear'); if (!on) freed = 2; } }
// Big drivers get each button pointed out the first time they need it. `data-learn` lights the button up.
const LESSONS = { nitro: 'Nitro! Press the flame on a straight bit', gas: 'Hold GO to drive', tilt: 'Tilt in the air to match the landing', brake: 'Stop! Wait for the press to go up', slow: 'Short landing: brake before the jump', lift: 'Stop on the platform to ride up' };
let lessonNow = '', lessonFor = 0;
function lesson(k) { if (k === lessonNow) return; lessonNow = k; lessonFor = 0; $('coach').textContent = LESSONS[k] || ''; $('play').dataset.learn = k === 'slow' || k === 'lift' ? 'brake' : k; }
const learnt = k => { save.learnt[k] = (save.learnt[k] || 0) + 1; store(); lesson(''); };
function teach(dt) {
  if (ended || !going) { if (halted) halt(false); return lesson(''); }
  if (mode === 'little') {
    haltFor += dt; if ((look2 -= dt) > 0) return; look2 = 0.12;
    const danger = sim.near() && !sim.air && (sim.knocked > 0 || !safe(sim, true, 2.2 * pace())); if (danger !== halted && (danger || haltFor > 0.4)) halt(danger); return;
  }
  const L = save.learnt, want = k => (L[k] || 0) < (k === 'gas' ? 1 : 2), x = sim.x; lessonFor += dt; if (wreck) return lesson('');
  if (lessonNow === 'gas' && input.gas && lessonFor > 0.8) return learnt('gas'); if (lessonNow === 'tilt' && (sim.ground || input.back || input.fwd) && lessonFor > 0.5) return learnt('tilt');
  if (lessonNow === 'brake' && !track.presses.some(p => p.x > x && p.x - x < 34)) return learnt('brake'); if (lessonNow === 'slow' && !track.slows.some(q => x > q - 12 && x < q + 22)) return learnt('slow');
  if (lessonNow === 'nitro' && (input.nitro || lessonFor > 5)) return learnt('nitro');
  if (lessonNow === 'lift' && (lessonFor > 6 || !track.movers.some(m => m.kind === 'lift' && m.b > x && m.a - x < 34))) return lesson('');
  if (lessonNow) return;
  if (want('gas') && !input.gas) lesson('gas'); else if (want('brake') && track.presses.some(p => p.x > x && p.x - x < 32)) lesson('brake'); else if (want('slow') && track.slows.some(q => x > q - 10 && x < q + 4)) lesson('slow'); else if (want('lift') && track.movers.some(m => m.kind === 'lift' && m.a > x - 4 && m.a - x < 30)) lesson('lift'); else if (want('nitro') && tank > 0.6 && sim.ground) lesson('nitro'); else if (want('tilt') && !sim.ground && sim.airT > 0.35) lesson('tilt');
}

// ---- touch. Little drivers: the whole screen is the pedal, and a tap in the air is a flip.
const holds = new Map();
function paintPads() { document.querySelectorAll('.pad button').forEach(b => b.classList.toggle('down', input[b.dataset.k])); $('go').classList.toggle('down', input.gas); }
function read() { const was = input.gas; for (const k in input) input[k] = false; for (const k of holds.values()) if (k) input[k] = true; if (keysDown.size) for (const k of keysDown) input[k] = true; paintPads(); if (input.gas && !was && mode === 'big' && screen === 'play') { if (counting > 0) early = counting; else if (going && early < 0 && time < 0.28) perfect(); } }
const under = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-k]')?.dataset.k;
$('replay').addEventListener('click', endReplay);
$('play').addEventListener('pointerdown', e => {
  if (e.target.closest('#hud button, #horn') || screen !== 'play') return;
  e.preventDefault(); unlock();
  if (mode === 'little') { holds.set(e.pointerId, 'gas'); tapFlip(); } else holds.set(e.pointerId, under(e));
  read();
});
addEventListener('pointermove', e => { if (mode === 'big' && holds.has(e.pointerId)) { const k = under(e); if (k && k !== holds.get(e.pointerId)) { holds.set(e.pointerId, k); read(); } } });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (holds.delete(e.pointerId)) read(); });
function tapFlip() { if (mode === 'little' && screen === 'play' && sim.flip()) { play('whee'); buzz(15); } }
const keysDown = new Set(), KEYS = { ArrowUp: 'gas', KeyW: 'gas', Space: 'gas', ArrowDown: 'brake', KeyS: 'brake', ArrowLeft: 'back', KeyA: 'back', ArrowRight: 'fwd', KeyD: 'fwd', ShiftLeft: 'nitro', ShiftRight: 'nitro', KeyN: 'nitro' };
addEventListener('keydown', e => {
  if (screen === 'replay' && !e.repeat) return endReplay();
  if (screen !== 'play') return;
  if (e.code === 'KeyH') honk(); if (e.repeat) return;
  if (e.code === 'Escape') return pause(); if (e.code === 'KeyR' && mode === 'big') return back();
  const k = mode === 'little' && KEYS[e.code] ? 'gas' : KEYS[e.code]; if (!k) return; e.preventDefault(); unlock(); if (mode === 'little') tapFlip(); keysDown.add(k); read();
});
addEventListener('keyup', e => { const k = mode === 'little' ? 'gas' : KEYS[e.code]; if (keysDown.delete(k)) read(); });
addEventListener('contextmenu', e => e.preventDefault()); addEventListener('gesturestart', e => e.preventDefault());
addEventListener('blur', () => { holds.clear(); keysDown.clear(); read(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'play' && !ended) { if (mode === 'big') pause(); } else if (!document.hidden && screen === 'play') lock(); });

// The phone's back button or gesture goes back one screen, and never drops a child out of the game by accident.
// The snippet in index.html calls this.
window.pfBack = {
  deep: () => screen !== 'home',
  go() {
    if (travelling) return; const s = screen;
    if (s === 'play') { if (mode === 'little') nag(); else pause(); } else if (s === 'paused') show('play'); else if (s === 'replay') endReplay(); else if (s === 'done') picker(); else if (s === 'settings') show('home'); else goHome();
  },
};

// ---- buttons
const tap = (id, f, sound = 'tap') => $(id).addEventListener('click', () => { unlock(); play(sound); f(); });
const honk = () => { unlock(); play('horn', { car: car.kind }); buzz(20); car.wheels.forEach(w => { w.position.y += 0.05; }); if (mode === 'little') sim.bobV = 3; };
$('horn').addEventListener('pointerdown', e => { e.preventDefault(); honk(); });
let quitting = 0; $('quit').addEventListener('pointerdown', () => { $('quit').className = 'round held'; quitting = setTimeout(() => { release(); play('tap'); picker(); }, 800); });
let nagging = 0; const nag = () => { clearTimeout(nagging); $('hold').className = 'on'; nagging = setTimeout(() => { $('hold').className = ''; }, 1800); };     // a short tap shows that the button wants holding
const release = e => { if (e?.type === 'pointerup' && $('quit').classList.contains('held')) nag(); clearTimeout(quitting); $('quit').className = 'round'; }; for (const t of ['pointerup', 'pointerleave', 'pointercancel']) $('quit').addEventListener(t, release);
$('quit').addEventListener('click', e => { if (e.detail === 0) picker(); });     // keyboard and switch users don't have to hold
const pause = () => { if (mode === 'little') return picker(); if (!ended) show('paused'); };
const back = () => { if (going && !ended) respawn(); };
tap('pause', pause); tap('again', back); tap('again3', () => { show('play'); back(); }); tap('resume', () => show('play'));
tap('restart', () => { if (cup) return startCup(cup.id); begin(); show('play'); countdown(); }); tap('leave', picker, 'back'); tap('toTracks', picker, 'back');
tap('redo', () => { if (cup) return startCup(cup.id); const s = spec.seed ? spec : null; go(mode, index, s); });
tap('again2', () => { const s = ended; startReplay(() => { ended = s; show('done'); }); });
const startCup = id => { cup = { id, at: 0, time: 0 }; go('big', CUPS[id].list[0]); };
const after = id => TRACKS[TRACKS.findIndex(l => l.id === id) + 1];
tap('onward', () => {
  if (cup) { if (cup.over) return picker(); if (++cup.at < CUPS[cup.id].list.length) return go('big', CUPS[cup.id].list[cup.at]); return cupDone(); }
  if (spec.seed) return go(mode, index, made('Surprise', () => lucky(mode))); const n = after(index); if (n) { save.at = n.world; go(driving(), n.id); } else picker();
});
tap('goPlay', picker); tap('goGarage', garage);
// One switch, in three places, for how the car is driven. On the pause card it starts the track again the other way.
document.querySelectorAll('.easy').forEach(b => b.addEventListener('click', () => { unlock(); save.easy = !save.easy; play(save.easy ? 'on' : 'off'); store(); labels(); if (screen === 'pick') tiles(); if (screen === 'paused') { cup = null; const s = spec.seed ? spec : null; go(driving(), index, s && !s.daily ? s : s ? made("Today's track", () => daily(driving())) : null); } }));
document.querySelectorAll('.toHome').forEach(b => b.addEventListener('click', () => { unlock(); play('back'); goHome(); }));
// Day or night, for every track. On the front page the track behind the menu changes too.
document.querySelectorAll('.night').forEach(b => b.addEventListener('click', () => { unlock(); save.dark = !save.dark; play(save.dark ? 'on' : 'off'); store(); labels(); body.dataset.sky = save.dark ? 'night' : 'day'; index = null; if (screen === 'home') travel(save.dark ? 'Lights on!' : 'Good morning!', '', home); }));
body.dataset.sky = save.dark ? 'night' : 'day';
const labels = () => { $('pace').dataset.n = save.pace; $('pace').setAttribute('aria-label', 'Speed: ' + PACE[save.pace]); $('pace2').textContent = 'Speed: ' + PACE[save.pace].toLowerCase().replace(' speed', ''); document.querySelectorAll('.easy').forEach(b => { b.setAttribute('aria-checked', save.easy); b.querySelector('small').textContent = save.easy ? 'One finger, no crashing' : 'Full controls, real crashes'; }); $('myCar').src = `pics/cars/${carSpec().id}.webp`; $('starCount3').textContent = starTotal(); $('driver').textContent = level0(); document.querySelectorAll('.night').forEach(b => { b.setAttribute('aria-checked', !!save.dark); b.querySelector('b').textContent = save.dark ? 'Night' : 'Day'; }); $('shaking').textContent = save.still ? 'Shaking off' : 'Shaking on'; $('sound2').textContent = $('sound').textContent = save.muted ? 'Sound off' : 'Sound on'; $('look').textContent = { auto: 'Graphics: auto', high: 'Graphics: best', low: 'Graphics: fast' }[save.look]; };
$('look').addEventListener('click', () => { save.look = { auto: 'high', high: 'low', low: 'auto' }[save.look]; if (save.look === 'auto') save.level = weak ? 0 : TOP; chooseLevel(); play('tap'); labels(); store(); });
$('shaking').addEventListener('click', () => { save.still = !save.still; setStill(save.still); buzz(40); play(save.still ? 'off' : 'on'); labels(); store(); });
tap('goSettings', () => show('settings')); tap('closeSettings', () => show('home'), 'back');
for (const id of ['sound', 'sound2']) $(id).addEventListener('click', () => { save.muted = !save.muted; setMuted(save.muted); unlock(); play('on'); labels(); store(); });
// Three sliders. Letting go of one plays something from that group, to show how loud it now is.
for (const k of ['music', 'engine', 'effects']) { const e = $('vol-' + k); e.value = save.vol[k] * 100; const paint = () => e.style.setProperty('--v', e.value / 100); paint(); e.addEventListener('input', () => { unlock(); save.vol[k] = e.value / 100; paint(); Sound.volumes(save.vol); }); e.addEventListener('change', () => { store(); if (k === 'engine') blip = 1.5; else if (k === 'effects') Sound.play('smash'); }); }

// ---- choosing a track
// Surprise tracks are driven by the robot first, to find a fair time for their stars. That takes a while, so it happens in
// the background and ahead of time; where a browser can't do that, the title card waits instead.
let scout = null, asked = 0; const waiting = new Map();
try { scout = new Worker('scout.js', { type: 'module' }); scout.onmessage = e => { waiting.get(e.data.id)?.done(e.data.spec); waiting.delete(e.data.id); }; scout.onerror = () => { scout = null; for (const w of waiting.values()) w.done(fair(...w.job)); waiting.clear(); }; } catch { /* no workers here */ }
const find = (...job) => (scout ? new Promise(done => { waiting.set(++asked, { done, job }); scout.postMessage({ id: asked, mode: job[0], seed: job[1], more: job[2] }); }) : Promise.resolve().then(() => fair(...job)));
const anySeed = () => 1 + Math.floor(Math.random() * 1e6);
let next = null; const prepare = () => { if (!scout) return; daily('big'); next ||= find('big', anySeed()); };
function lucky(m) { if (m === 'little') return Promise.resolve(fair(m, anySeed())); const n = next || find(m, anySeed()); next = null; return n; }
const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
let days = {}; const daily = m => { const d = today(); if (days[m]?.d !== d) days[m] = { d, spec: find(m, d * 7 % 999983, { daily: d, name: "Today's track" }) }; return days[m].spec; };
const KEYPIC = '<svg class="kk KK" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3a6 6 0 0 0-1 11.900V22h6v-3h-3v-1.500h2V15H9.500A6 6 0 0 0 8 3zm0 3.500a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5z" fill-rule="evenodd"/></svg>';
const CUPPIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v2h4v3a4 4 0 0 1-4.300 4A5 5 0 0 1 13 14.900V18h4v3H7v-3h4v-3.100A5 5 0 0 1 7.300 12 4 4 0 0 1 3 8V5h4zm0 4H5v1a2 2 0 0 0 2 2zm10 0v3a2 2 0 0 0 2-2V7z" fill-rule="evenodd"/></svg>';
let noteT = 0; function note(s) { const e = $('note'); e.textContent = s; e.className = 'on'; clearTimeout(noteT); noteT = setTimeout(() => { e.className = ''; }, 2600); }
const placeOf = w => TRACKS.filter(l => l.world === w), NAMES = { alpine: 'Mountains', canyon: 'Canyon', docks: 'Docks', city: 'City', snow: 'Snow', beach: 'Beach' };
const three = n => [0, 1, 2].map(k => `<i class="st${k < n ? ' on' : ''}"></i>`).join('');
// With easy driving every track is open. With full controls a place opens a few tracks at a time.
const opened = w => { const l = placeOf(w); return save.easy ? l.length : l.reduce((m, q, i) => (save.stars[q.id] ? i : m), -1) + 4; };
function picker() {
  going = false; cup = null; halt(false); mode = driving(); if (!save.easy) prepare(); labels(); tiles(); show('pick');
  const next = $('tiles').querySelector('.next'); $('tiles').scrollTop = next ? Math.max(0, next.offsetTop - $('tiles').offsetTop - 110) : 0; $('places').querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}
function tiles() {
  const m = driving(), list = placeOf(save.at), open = opened(save.at), got = save.stars, cid = CUPS.findIndex(c => c.id === save.at), c = CUPS[cid], left = c.list.filter(k => !got[k]).length, won = save.cups[c.id], day = save.daily[m + today()]; body.dataset.mode = m;
  $('starCount').textContent = starTotal(); const R = RIVALS[save.at], beat = list.filter(l => save.beat[l.id]).length; $('rival').hidden = save.easy; $('rival').style.setProperty('--who', R.tint); $('rival').innerHTML = `<img src="pics/cars/${R.car}.webp" alt="" width="240" height="130"><b>${R.name}</b><span>“${R.says}”</span><em>${beat ? `Beaten on ${beat} of ${list.length}` : 'Beat them to the flag'}</em>`;
  $('places').innerHTML = WORLDS.map(w => { const l = placeOf(w), n = l.reduce((s, q) => s + (got[q.id] || 0), 0); return `<button type="button" class="place${w === save.at ? ' on' : ''}" data-w="${w}" aria-pressed="${w === save.at}" style="--pic:url(pics/${w}.webp)"><b>${NAMES[w]}</b><span><i class="st on"></i>${n}/${l.length * 3}</span></button>`; }).join('');
  const first = list.findIndex((l, i) => !got[l.id] && i < open);
  $('tiles').innerHTML = `<div class="extras"><button class="extra day" type="button" data-i="day"><small>Today's track</small><em>${day ? (m === 'big' && day.p ? day.p.toLocaleString('en-GB') + ' points' : 'Done today') : 'New every day'}</em></button><button class="extra any" type="button" data-i="any"><small>Surprise</small><em>Never the same twice</em></button>`
    + `<button class="extra cup n${won?.n || 0}${left || save.easy ? ' shut' : ''}" type="button" data-cup="${cid}" ${left || save.easy ? 'aria-disabled="true"' : ''} style="--metal:${METALS[c.paint]}">${CUPPIC}<small>${c.name}</small><em>${won?.t ? 'Best ' + fmt(won.t) : left ? `${left} to finish first` : `${c.list.length} tracks in a row`}</em></button></div>`
    + list.map((l, i) => { const shut = i >= open && !got[l.id], n = got[l.id] || 0, hasKey = l.key && !save.easy, t = !save.easy && save.best[l.id];
      return `<button class="tile${shut ? ' shut' : ''}${i === first ? ' next' : ''}" type="button" data-i="${l.id}" ${shut ? 'aria-disabled="true"' : ''} style="--pic:url(pics/tracks/${l.id}.webp)"><b>${i + 1}</b>${save.full[l.id] ? '<i class="flag" role="img" aria-label="Finished with full controls"></i>' : ''}${save.beat[l.id] ? `<i class="won" role="img" aria-label="${RIVALS[l.world].name} beaten"></i>` : ''}${hasKey ? KEYPIC.replace('KK', save.keys[l.id] ? 'on' : '') : ''}<small>${l.name}</small><span><span aria-label="${n} of 3 stars">${three(n)}</span>${t ? `<em>${fmt(t)}${save.clean[l.id] ? '<i class="clean" role="img" aria-label="No wrecks"></i>' : ''}</em>` : ''}</span></button>`; }).join('');
}
$('places').addEventListener('click', e => { const b = e.target.closest('.place'); if (!b) return; unlock(); play('tap'); save.at = b.dataset.w; store(); tiles(); $('tiles').scrollTop = 0; });
$('tiles').addEventListener('click', e => {
  const b = e.target.closest('.tile, .extra'); if (!b) return; unlock(); const m = driving(), i = b.dataset.i;
  if (b.dataset.cup) { const c = CUPS[b.dataset.cup], left = c.list.filter(k => !save.stars[k]); if (!left.length && !save.easy) { play('tap'); return startCup(+b.dataset.cup); } play('no'); return note(left.length ? `First finish ${left.slice(0, 2).map(k => byId(k).name).join(', ')}${left.length > 2 ? ` and ${left.length - 2} more` : ''}` : 'Turn easy driving off to race for the cup'); }
  if (b.classList.contains('shut')) { play('no'); return note('Finish the track before this one to open it'); }
  play('tap'); if (i === 'any') go(m, '', made('Surprise', () => lucky(m))); else if (i === 'day') go(m, '', made("Today's track", () => daily(m))); else go(m, i);
});

// ---- the garage, and the track that drives itself behind the menus
let at = 0, settleT = 0; const metalWon = k => KEYPAINTS[k] ? keyTotal() >= KEYPAINTS[k] : save.cups[CUPS.find(c => c.paint === k).id]?.n > 1;
// The track that plays behind the menus is only built again when another one has been driven since.
const DEMO = 'l1', atHome = () => stage && index === DEMO && sim instanceof Rail;
function backdrop() { cup = null; if (atHome()) { mode = 'little'; if (screen !== 'home' && screen !== 'settings') begin(); } else load('little', DEMO); demo.go = true; }
const goHome = () => (screen === 'garage' ? travel(' ', '', home) : atHome() ? home() : travel('Vroom Room', '', home));
function home() { leaveGarage(); backdrop(); labels(); show('home'); setTune(spec.world, save.dark); Sound.setPlace(spec.world, save.dark); }

let flare = 0, room = null, turnV = 0, angle = 0.62, rollIn = 0, held2 = null, came = 1, lastOff = 0;
function garage() { travel('Garage', '', () => enterGarage()); }
function enterGarage() {
  room ||= new Garage(renderer); if (!room.group.parent) scene.add(room.group); stage.group.visible = head.visible = false; fx.clear(); if (ghost) ghost.visible = false; if (rival) rival.car.visible = false; unwreck(); heal();
  scene.fog.near = 60; scene.fog.far = 200; scene.background = new T.Color('#07060d'); setShine(room.shine); setLamps(false); sun.color.set('#dfe4ff'); sun.intensity = 1.5; hemi.color.set('#c9b8ff'); hemi.groundColor.set('#ff2e88'); hemi.intensity = 0.75;
  at = CARS.findIndex(c => c.id === carSpec().id); angle = 0.62; turnV = 0; show('garage'); setTune('city', true); Sound.setPlace('garage'); strip(); browse(0); rollIn = 1;
}
function leaveGarage() { if (screen !== 'garage' || !room) return; screen = 'home'; scene.remove(room.group); stage.group.visible = fx.mesh.visible = true; setCar(); mood(); snap = true; camera.clearViewOffset(); resize(); }
function showroom(dt) {
  rollIn = Math.max(0, rollIn - dt * 1.7); const e = rollIn * rollIn * rollIn, off = -e * 13 * came, up = wide; car.position.set(off, 0, 0); car.rotation.set(0, 0, 0); car.turn(off - lastOff, [0.18, 0.18]); lastOff = off; car.live(dt, rollIn * 9, rollIn > 0 && rollIn < 0.5, true);
  if (!held2) { turnV *= Math.exp(-dt * 2.4); angle += (turnV + (save.still ? 0 : 0.1)) * dt; }
  const d = 5.7 + up * 2.1; camera.fov = 38 + up * 20; camera.position.set(Math.sin(angle) * d * 1.05, 0.75 + up * 0.5, Math.cos(angle) * d); D.set(-Math.cos(angle) * 1.05 * (1 - up), -0.3 + up * 0.35, Math.sin(angle) * 1.05 * (1 - up)); camera.updateProjectionMatrix(); camera.lookAt(D);
  sun.target.position.set(0, 0, 0); sun.position.set(6, 14, 9); sun.target.updateMatrixWorld(); room.update(dt, car, rollIn); post.rush = 0;
  if (flare > 0) { flare -= dt; const k = tint(); for (let n = 0; n < 2; n++) for (const z of [-0.36, 0.36]) fx.add(n ? 6 : 0, car.position.x - 1.75 - Math.random() * 0.2, -0.28, z, { life: 0.2, s: n ? 0.9 : 0.35, grow: n ? -2 : 1, vx: -7, r: k.r, gg: k.g, b: k.b, drag: 0 }); } fx.update(dt);
  post.render(scene, camera);
}
$('garage').addEventListener('pointerdown', e => { if (e.target.closest('button, #strip, #carCard')) return; held2 = { id: e.pointerId, x: e.clientX, t: performance.now() }; turnV = 0; });
addEventListener('pointermove', e => { if (held2?.id !== e.pointerId) return; const dx = (e.clientX - held2.x) / innerWidth * -5, now = performance.now(); angle += dx; turnV = clamp(dx / Math.max(0.008, (now - held2.t) / 1000), -5, 5); held2.x = e.clientX; held2.t = now; });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (held2?.id === e.pointerId) held2 = null; });
const lockPic = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h2v11H5V10zm2.500 0h5V7a2.500 2.500 0 0 0-5 0z"/></svg>';
function strip() { $('strip').innerHTML = CARS.map((c, i) => `<button type="button" data-n="${i}" class="${owned(c) ? '' : 'shut'}"><img src="pics/cars/${c.id}.webp" alt="" width="240" height="130" draggable="false"><span>${c.name}</span>${owned(c) ? '' : `<em>${lockPic}${c.keys ? c.keys + ' keys' : c.stars + '<i class="st on"></i>'}</em>`}</button>`).join(''); }
function browse(d) { came = d < 0 ? -1 : 1; choose(((at + d) % CARS.length + CARS.length) % CARS.length, d); }
function choose(n, moved) {
  at = n; const c = CARS[at], ok = owned(c), p = save.paint[c.id] || '';
  setCar(c.id, METALS[p] && !metalWon(p) ? '' : p); showKinds(ok); for (const b of car.beams) b.visible = false; room.mirror(car); if (moved) { play('sweep'); rollIn = 1; lastOff = -13 * came; } clearTimeout(settleT); settleT = setTimeout(() => { if (screen === 'garage') setEngine(c.kind); }, 450);
  $('carKind').textContent = c.kind; $('carName').textContent = c.name; $('starCount2').textContent = starTotal(); $('choose').hidden = $('paints').hidden = !ok;
  const bar = (n, v) => `<li><span>${n}</span><i style="--v:${clamp(v, 0.08, 1)}"></i></li>`; $('stats').innerHTML = bar('Speed', (c.speed - 0.85) / 0.35) + bar('Power', (c.pull - 0.8) / 0.65) + bar('Flips', (c.spin - 0.7) / 0.65) + bar('Grip', (c.grip - 0.4) / 1.2) + bar('Weight', (c.heavy - 0.5) / 2.1); $('says').textContent = c.says;
  $('need').innerHTML = ok ? '' : lockPic + (c.keys ? `Find ${c.keys} secret keys with easy driving off (${keyTotal()} so far)` : `${c.stars - starTotal()} more ${c.stars - starTotal() === 1 ? 'star' : 'stars'} to unlock`);
  shelf();
  [...$('strip').children].forEach((b, i) => { b.classList.toggle('on', i === at); if (i === at) $('strip').scrollTo({ left: b.offsetLeft - $('strip').offsetLeft - ($('strip').clientWidth - b.offsetWidth) / 2, behavior: moved === true || !moved || save.still ? 'auto' : 'smooth' }); });
}
// What is on the shelf: paints, or one kind of part. Parts still to be won show the level that unlocks them.
let kind = 'paint'; const SHELVES = { paint: 'Paint', wheels: 'Wheels', glow: 'Neon', sticker: 'Stickers', flame: 'Nitro' };
function showKinds(ok) { $('kinds').hidden = !ok; $('kinds').innerHTML = Object.entries(SHELVES).map(([k, n]) => `<button type="button" data-k2="${k}" aria-pressed="${k === kind}" class="${k === kind ? 'on' : ''}">${n}</button>`).join(''); $('driver3').textContent = level0(); }
function shelf() {
  const c = CARS[at], p = save.paint[c.id] || '', mine = level0(), now = kind === 'flame' ? save.flame : save.kit[c.id]?.[kind] || '';
  $('paints').className = kind === 'paint' ? '' : 'parts';
  $('paints').innerHTML = kind === 'paint' ? [...PAINTS, ...Object.keys(METALS).filter(metalWon)].map(k => `<button type="button" data-c="${k}" class="${k === p ? 'on' : ''}" style="background:${METALS[k] ? `linear-gradient(135deg,#fff,${METALS[k]} 35%,${METALS[k]} 55%,#0008)` : k || c.color}" aria-label="${METALS[k] ? 'Metal paint: ' + k : k ? 'Paint' : 'Own colour'}"></button>`).join('') + Object.keys(KEYPAINTS).filter(k => !metalWon(k)).slice(0, 1).map(k => `<button type="button" class="shut" data-k="${KEYPAINTS[k]}" aria-disabled="true" aria-label="A paint for ${KEYPAINTS[k]} secret keys" style="background:linear-gradient(135deg,#fff,${METALS[k]} 35%,${METALS[k]} 55%,#0008)">${lockPic}</button>`).join('')
    : PARTS[kind].map(q => { const shut = q.at > mine; return `<button type="button" data-p="${q.id}" class="${q.id === (now || '') ? 'on' : ''}${shut ? ' shut' : ''}" ${shut ? 'aria-disabled="true"' : ''}>${q.tint ? `<i style="background:${q.tint === 'rainbow' ? 'conic-gradient(red,#ff0,lime,cyan,blue,#f0f,red)' : q.tint}"></i>` : ''}<span>${q.name}</span>${shut ? `<em>${lockPic}${q.at}</em>` : ''}</button>`; }).join('');
  $('paints').querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
$('kinds').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; unlock(); play('tap'); kind = b.dataset.k2; showKinds(true); shelf(); $('paints').scrollLeft = 0; });
$('prev').addEventListener('click', () => { unlock(); browse(-1); }); $('next').addEventListener('click', () => { unlock(); browse(1); });
$('strip').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; unlock(); const n = +b.dataset.n; if (n !== at) { came = n < at ? -1 : 1; choose(n, true); } });
$('paints').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; unlock();
  if (b.dataset.k) { play('no'); $('says').textContent = `${b.dataset.k} secret keys win this paint. You have ${keyTotal()}`; return; }
  if (b.dataset.p !== undefined) {
    if (b.classList.contains('shut')) { play('no'); $('says').textContent = `Reach driver level ${b.querySelector('em').textContent} to unlock this`; return; }
    if (kind === 'flame') save.flame = b.dataset.p; else save.kit[CARS[at].id] = { ...save.kit[CARS[at].id], [kind]: b.dataset.p }; store(); const x = $('paints').scrollLeft; choose(at); $('paints').scrollLeft = x; if (kind === 'flame') { play('nitro', {}); flare = 0.9; } else play({ wheels: 'gun', glow: 'neon', sticker: 'latch' }[kind]); return;
  }
  save.paint[CARS[at].id] = b.dataset.c; if (owned(CARS[at])) store(); choose(at); play('spray'); });
tap('choose', () => { save.car = CARS[at].id; store(); setEngine(CARS[at].kind); blip = 1.5; goHome(); });

fx.onburst = () => { if (screen !== 'home') play('pop'); };
setMuted(save.muted); setMusic(true); Sound.volumes(save.vol); setStill(save.still); chooseLevel(); home(); setTimeout(() => { if (!save.easy) prepare(); }, 4000);     // the robot's tracks are only needed with full controls

if (debug) window.__v = { T, scene, camera, renderer, save, start, frame, input, tapFlip, results, show, home, garage, browse, fx, boom, post, setLevel, startReplay, endReplay, picker, travel, daily, lucky, goHome, judge, isWeak, chip, halt, cupDone, startCup, enterGarage, choose, tiles, opened, get room() { return room; }, Sound, hear, get s() { return { screen, mode, index, sim, track, stage, time, going, ended, clock, counting, stars, flips, fails, gotKey, car, level, cup, halted, lesson: lessonNow }; }, stop() { window.requestAnimationFrame = () => 0; } };
requestAnimationFrame(t => { last = t; requestAnimationFrame(loop); });
