// Vroom Room: screens, touch, camera and the main loop.
import * as T from './vendor/three.js';
import { build, LITTLE, BIG, FLOOR, surprise } from './levels.js';
import { Rail, Car } from './physics.js';
import { Stage } from './stage.js';
import { PLACES, makeSky } from './places.js';
import { Fx } from './fx.js';
import { CARS, PAINTS, makeCar, setLamps } from './cars.js';
import { play, rev, unlock, setMuted, setMusic, buzz } from './sound.js';

const $ = id => document.getElementById(id), body = document.body, H = 1 / 240;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), LISTS = { little: LITTLE, big: BIG };
const debug = new URLSearchParams(location.search).has('debug');

// ---- what is remembered between visits
const KEY = 'vroom-room';
const save = { little: {}, big: {}, best: {}, ghost: {}, keys: {}, car: 'pip', paint: {}, muted: false, music: true };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* start fresh */ }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private browsing */ } };
const starTotal = () => [save.little, save.big].reduce((n, o) => n + Object.values(o).reduce((a, b) => a + b, 0), 0);
const keyTotal = () => Object.keys(save.keys).length;
const owned = c => c.keys ? keyTotal() >= c.keys : starTotal() >= c.stars;
const carSpec = () => CARS.find(c => c.id === save.car && owned(c)) || CARS[0];

// ---- the 3D view
const renderer = new T.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
let ratio = Math.min(devicePixelRatio || 1, 2);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new T.Scene(), camera = new T.PerspectiveCamera(42, 1, 0.4, 480), sun = new T.DirectionalLight('#fff', 2.5), hemi = new T.HemisphereLight('#fff', '#888', 1);
scene.fog = new T.Fog('#cfe3ff', 45, 150); scene.background = new T.Color('#cfe3ff');
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 22, bottom: -22, near: 1, far: 90 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
scene.add(sun, sun.target, hemi);
const fx = new Fx(scene), pmrem = new T.PMREMGenerator(renderer); let shine = null;
// What shiny things reflect: the place's own sky, over its own ground.
function reflect(R) {
  const s = new T.Scene(), sky = makeSky(R), land = new T.Mesh(new T.CircleGeometry(400, 24), new T.MeshBasicMaterial({ color: R.bounce })), lamp = new T.Mesh(new T.PlaneGeometry(130, 40), new T.MeshBasicMaterial({ color: new T.Color(R.night ? '#ffd9b0' : '#ffffff').multiplyScalar(R.night ? 3 : 2.2), side: T.DoubleSide }));
  land.rotation.x = -Math.PI / 2; land.position.y = -6; lamp.position.set(-40, 150, 170); lamp.lookAt(0, 0, 0); s.add(sky, land, lamp);
  shine?.dispose(); shine = pmrem.fromScene(s, 0, 0.5, 500); scene.environment = shine.texture; scene.environmentIntensity = R.night ? 0.8 : 0.62;
  for (const m of [sky, land, lamp]) { m.geometry.dispose(); m.material.dispose(); }
}
let wide = 0;                                                             // 0 on a sideways phone, 1 on an upright one
function resize() {
  renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; wide = clamp((1.35 - camera.aspect) / 0.85, 0, 1); camera.fov = 44 + wide * 18; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ---- the game
let screen = 'home', mode = 'little', index = 0, spec = null, track = null, stage = null, sim = null, car = null, ghost = null;
let clock = 0, carry = 0, time = 0, wait = 0, going = false, ended = 0, gotKey = false, stars = 0, flips = 0, tape = [], reel = null, shown = 0, idle = 0, knock = 0, lastX = 0, fails = 0, calm = 0, wreck = null;
const input = { gas: false, brake: false, back: false, fwd: false };
const eye = new T.Vector3(), look = new T.Vector3(); let snap = true, orbit = 0, focusY = 0;

function show(s) {
  screen = s; body.dataset.screen = s; body.dataset.mode = mode;
  if (s !== 'play') { for (const k in input) input[k] = false; paintPads(); }
  if (s === 'play') lock();
}
let locked = null; async function lock() { try { if (!locked || locked.released) locked = await navigator.wakeLock?.request('screen'); } catch { /* fine without */ } }

function setCar(id = carSpec().id, paint = save.paint[id] || '') {
  if (car) { scene.remove(car); car.free(); }
  car = makeCar(id, paint); car.kind = id; car.rotation.order = 'YXZ'; scene.add(car);
}
const ghostMat = new T.MeshStandardMaterial({ color: '#9fd8ff', transparent: true, opacity: 0.32, depthWrite: false });
function load(newMode, i, newSpec) {
  mode = newMode; index = i; spec = newSpec || LISTS[mode][i];
  stage?.dispose(); track = build({ ...spec, seed: spec.seed || i * 3 + (mode === 'big' ? 1 : 2) });
  stage = new Stage(scene, track, spec.world);
  const R = PLACES[spec.world]; scene.background = null; scene.fog = new T.Fog(...R.fog); sun.color.set(R.sky[2]); sun.intensity = R.sunK; sunAt.set(...R.sun).normalize().multiplyScalar(48); hemi.color.set(R.sky[0]).lerp(new T.Color('#ffffff'), 0.45); hemi.groundColor.set(R.bounce); hemi.intensity = R.amb; reflect(R); setLamps(!!R.night);
  if (ghost) { scene.remove(ghost); ghost.free(); ghost = null; }
  reel = mode === 'big' && !newSpec && save.ghost[i] || null;
  if (reel) { ghost = makeCar(carSpec().id, '', ghostMat); ghost.rotation.order = 'YXZ'; scene.add(ghost); }
  begin();
}
function begin() {
  stage.reset(); fx.clear(); unwreck(); setCar(); calm = 0;
  const c = carSpec(); sim = mode === 'little' ? new Rail(track) : new Car(track, c);
  clock = time = carry = ended = stars = flips = idle = knock = fails = wait = 0; gotKey = false; tape = []; snap = true; lastX = sim.x; going = mode === 'little';
  shown = -1; hud();
}
function start(m, i, s) {
  unlock(); setMusic(save.music); load(m, i, s); show('play');
  if (m === 'big') countdown(); else play('go');
}
let counting = 0;
function countdown() { going = false; counting = 2.1; $('lights').className = 'on'; [...$('lights').children].forEach(i => { i.className = ''; }); }
function tickCount(dt) {
  const was = counting; counting -= dt; const L = $('lights').children;
  [1.8, 1.2, 0.6].forEach((t, i) => { if (was > t && counting <= t) { L[i].className = 'r'; play('tick'); } });
  if (counting <= 0) { for (const l of L) l.className = 'g'; going = true; play('go'); setTimeout(() => { if (going) $('lights').className = ''; }, 600); }
}
const fmt = t => t.toFixed(1);
function hud() {
  if (mode === 'little') { if (shown !== stars) { shown = stars; $('got').querySelector('b').textContent = stars; $('clock').textContent = ''; } return; }
  const n = Math.floor(time * 10); if (n === shown) return; shown = n;
  $('clock').innerHTML = fmt(time) + (spec.t ? `<small>${time < spec.t ? 'Three stars: ' + fmt(spec.t) : time < spec.t * 1.35 ? 'Two stars: ' + fmt(spec.t * 1.35) : ''}</small>` : '');
}
function shout(s) { const e = $('shout'); e.textContent = s; e.className = ''; void e.offsetWidth; e.className = 'on'; }

function boom(x, y, z, k) { fx.explode(x, y, z, k); if (screen !== 'home') { play('boom', k); buzz([90, 30, 60]); } }
function happen(ev) {
  const { x, y, z } = sim, dust = (n, o) => fx.dust(x - 0.6, y - 0.6, z, n, { vx: sim.vx * 0.3, ...o });
  switch (ev) {
    case 'boost': play('boost'); fx.sparks(x - 1, y - 0.5, z, 10, 5); break;
    case 'jump': play('jump'); dust(4); break;
    case 'bounce': { play('bounce'); buzz(25); const p = stage.pads.find(p => Math.abs(p.position.x - x) < 4); if (p) p.squash = 1; break; }
    case 'land': play('land'); buzz(18); dust(9, { size: 0.9 }); fx.sparks(x, y - 0.6, z, 6, 4, sim.vx * 0.5); fx.shake = Math.max(fx.shake, 0.25); break;
    case 'blast': if (mode === 'big') shout('Boom!'); break;
    case 'flip': { const n = mode === 'little' ? 1 : sim.gotFlips; flips += n; play('flip'); shout(n > 2 ? n + ' flips!' : n > 1 ? 'Double flip!' : 'Flip!'); stage.emit('chip', x, y, z, 18, { spread: 4, up: 6 }); break; }
    case 'neat': play('neat'); if (!sim.gotFlips) shout('Smooth!'); sim.gotFlips = 0; break;
    case 'cp': play('cp'); shout('Flag!'); break;
    case 'bump': play('bump'); buzz(40); break;
    case 'crash': case 'fell': if (!wreck) { boom(x, y, z, 1.3); shout('Wrecked!'); breakUp(); sim.crashed = true; wait = 1.7; } break;
  }
}
// A wrecked car comes apart: the wheels bounce off on their own and the burnt shell tumbles.
const CHAR = new T.MeshStandardMaterial({ color: '#17130f', roughness: 0.95, metalness: 0.2 });
function breakUp() {
  const r = () => Math.random() - 0.5, bit = (o, kick, big) => { scene.attach(o); return { o, big, v: new T.Vector3(sim.vx * 0.4 + r() * kick, 5 + Math.random() * kick * 0.6, r() * kick), w: new T.Vector3(r() * 9, r() * 6, r() * 14) }; };
  car.updateMatrixWorld(true); car.shell.traverse(o => { if (o.isMesh) o.material = CHAR; });
  wreck = [...car.wheels.map(w => bit(w, 15)), bit(car.shell, 6, true)]; calm = 0.7;
}
function unwreck() { if (wreck) for (const b of wreck) scene.remove(b.o); wreck = null; }
function tumble(dt) {
  for (const b of wreck) {
    b.v.y -= 16 * dt; b.o.position.addScaledVector(b.v, dt); b.o.rotation.x += b.w.x * dt; b.o.rotation.y += b.w.y * dt; b.o.rotation.z += b.w.z * dt; const low = FLOOR + (b.big ? 0.55 : 0.35);
    if (b.o.position.y < low) { b.o.position.y = low; if (b.v.y < -2) fx.dust(b.o.position.x, low, b.o.position.z, 3); b.v.y *= -0.42; b.v.x *= 0.72; b.v.z *= 0.72; b.w.multiplyScalar(0.6); }
    if (b.big && Math.random() < dt * 34) fx.burn(b.o.position.x + (Math.random() - 0.5) * 1.6, b.o.position.y + 0.2, b.o.position.z, 0.8);
  }
}
function respawn() { fails++; unwreck(); sim.spawn(); wait = 0; snap = true; setCar(); play('cp'); }

function step() {
  clock += H;
  let ev;
  const live = screen === 'play' && going && !ended;
  if (mode === 'little') ev = sim.step(H, screen === 'play' ? input.gas : !ended && demo.go);
  else {
    if (!going && !ended) return;
    const roll = ended ? { gas: sim.x < track.finish.x + 15 && sim.vx < 11, brake: sim.x > track.finish.x + 15 && sim.vx > 1.5 } : input;
    if (live) time += H;
    if (!wreck) ev = sim.step(H, roll); else ev = [];
    if (wreck) { if ((wait -= H) <= 0) respawn(); return; }
    if (knock > 0) knock -= H; else for (const s of stage.swings) {
      const b = stage.swingPos(s, clock); if (Math.hypot(b.x - sim.x, b.y - sim.y, b.z - sim.z) < 1.95) { sim.vx = b.x > sim.x ? -8 : 8; sim.vy = 5; sim.y += 0.1; knock = 1; play('bump'); buzz(50); shout('Bonk!'); fx.sparks(sim.x, sim.y, sim.z, 16, 7); }
    }
    if (live && Math.floor(time * 15) > tape.length / 5 - 1) tape.push(...[sim.x, sim.y, sim.z, sim.a, sim.yaw].map(v => Math.round(v * 100) / 100));
    if (track.key && !gotKey && live && Math.hypot(track.key.x - sim.x, track.key.y - sim.y) < 1.7) { gotKey = true; stage.key.visible = false; play('key'); shout('Secret key!'); stage.emit('chip', sim.x, sim.y, sim.z, 30, { tint: '#7ff0ff' }); }
  }
  for (const e of ev) if (e !== 'fell' || !ended) happen(e);
  if (mode === 'little') stage.stars.forEach((s, i) => { if (!s.got && Math.abs(s.s - sim.s) < 0.9) { stage.collect(i); stars++; if (screen === 'play') play('star'); } });
  track.smash.forEach((s, i) => {
    if (stage.smashed.has(i) || sim.x < s.x - 1.6 || sim.x > s.x + 3 || Math.abs(sim.y - s.y) > 4) return;
    const bang = s.kind === 'barrels' ? 1 : s.kind === 'tower' ? 1.5 : 0;
    if (bang) { boom(s.x + 0.6, s.y + 0.8, track.zAt(s.x).z, bang); if (mode === 'little') sim.bobV = 7; if (s.kind === 'tower') calm = 0.5; }
    stage.smash(i, Math.max(4, sim.vx), bang); if (screen !== 'home') { play('smash'); buzz(35); }
  });
  if (!ended && sim.x > track.finish.x && !sim.crashed) finish();
}
const demo = { go: true, hold: 0 };
function finish() {
  ended = 0.001; if (mode === 'little') sim.done = true;
  if (screen !== 'play') return;
  play('win'); buzz([30, 40, 30, 40, 90]); shout(mode === 'little' ? 'Hooray!' : fmt(time));
  const f = track.finish; for (const z of [-2.4, 2.4]) stage.emit('chip', f.x, f.y + 5, f.z + z, 70, { spread: 7, up: 8, life: 2.2 });
}
function results() {
  const before = CARS.filter(owned).map(c => c.id); let n, title, text = '';
  if (mode === 'little') {
    n = 1 + (stars >= track.stars.length ? 1 : 0) + (flips ? 1 : 0); title = n === 3 ? 'Brilliant driving!' : 'You did it!';
    text = flips ? `${stars} stars and ${flips} ${flips === 1 ? 'flip' : 'flips'}` : 'Tap in the air to do a flip';
  } else {
    n = !spec.t ? 3 : time <= spec.t ? 3 : time <= spec.t * 1.35 ? 2 : 1; title = fmt(time) + ' seconds'; const old = save.best[index];
    if (spec.t) {
      text = !old ? 'First finish' : time < old ? `New best, ${fmt(old - time)} faster` : `Best: ${fmt(old)}`;
      if (!old || time < old) { save.best[index] = Math.round(time * 100) / 100; save.ghost[index] = tape; }
      if (gotKey) save.keys[index] = 1;
    } else text = `${flips} ${flips === 1 ? 'flip' : 'flips'}`;
  }
  if (!spec.seed) save[mode][index] = Math.max(save[mode][index] || 0, n);
  store();
  [...$('medal').children].forEach((s, i) => { s.className = 'st'; void s.offsetWidth; if (i < n) { s.className = 'st on'; setTimeout(() => play('star'), i * 300 + 150); } });
  $('doneTitle').textContent = title; $('doneText').textContent = text;
  const fresh = CARS.find(c => owned(c) && !before.includes(c.id)); $('fresh').textContent = fresh ? `New car: ${fresh.name}!` : '';
  if (fresh) { save.car = fresh.id; store(); setCar(); setTimeout(() => { play('key'); play('horn', fresh.id); }, 1100); stage.emit('chip', sim.x, sim.y + 1, sim.z, 60, { spread: 6, up: 8, life: 1.6 }); }
  show('done');
}

function place(o, s) { o.position.set(s.x, s.y, s.z); o.rotation.set(0, -s.yaw, s.a); }
function view(dt) {
  const c = car.position, up = wide, k = 1 - Math.exp(-dt * 7);
  if (screen === 'garage' || (screen === 'done' && ended)) {
    orbit += dt * 0.5; const d = (screen === 'garage' ? 6.2 + up * 5 : 8.5 + up * 2.6), a = 0.9 + Math.sin(orbit) * 0.55;
    A.set(c.x + Math.sin(a) * d * 0.75, c.y + 1.9 + up, c.z + Math.cos(a) * d); B.set(c.x, c.y + (screen === 'garage' ? 0.1 : -0.2 - up * 2.6), c.z);
    if (screen === 'done') { const k = 2.6 * (1 - up); B.x += Math.cos(a) * k; B.z -= Math.sin(a) * k * 0.75; }
  } else {
    const rail = track.zAt(sim.x), high = clamp((sim.y - rail.y - 1) * 0.12, 0, 0.8), inLoop = sim.loop !== undefined, z = 1 + high * 0.55 + clamp(sim.vx / 60, 0, 0.35), l = inLoop ? track.loops[sim.loop] : null;
    focusY += ((l ? l.cy - 0.6 : c.y * 0.75 + rail.y * 0.25) - focusY) * (snap ? 1 : 1 - Math.exp(-dt * 5));
    const ahead = 3.6 - up * 2.2, X = l ? c.x * 0.4 + l.cx * 0.6 : c.x;
    A.set(X - (6.6 + up * 3) * z, focusY + (2.9 + up * 3.6) * z, c.z + (7.7 + up * 5) * z); B.set(X + ahead, focusY + 0.7 - up * 0.5, rail.z);
    if (screen === 'home' && !up) B.y += 0.2;
  }
  if (snap) { eye.copy(A); look.copy(B); snap = false; } else { eye.lerp(A, k); look.x += (B.x - look.x) * Math.min(1, k * 1.7); look.y += (B.y - look.y) * k; look.z += (B.z - look.z) * k; }
  camera.position.copy(eye); if (fx.shake > 0) { const q = fx.shake * fx.shake * 0.5, t = performance.now() / 1000; camera.position.x += Math.sin(t * 71) * q; camera.position.y += Math.sin(t * 83 + 1) * q; } camera.lookAt(look);
  sun.target.position.set(c.x + 5, 0, c.z - 3); sun.position.copy(sun.target.position).add(sunAt); sun.target.updateMatrixWorld();
}
const sunAt = new T.Vector3(), A = new T.Vector3(), B = new T.Vector3();

function frame(dt) {
  if (screen !== 'paused') {
    if (counting > 0 && screen === 'play') tickCount(dt);
    if (screen !== 'garage') { calm = Math.max(0, calm - dt); carry += dt * (calm > 0 ? 0.35 : 1); while (carry > H) { carry -= H; step(); } } else sim.spin = 0;
    if (screen === 'home' && ended) { demo.hold += dt; if (demo.hold > 2.5) { demo.hold = 0; begin(); } }
    if (ended && screen === 'play') { ended += dt; if (ended > (mode === 'little' ? 2.3 : 1.7)) results(); }
    if (wreck) tumble(dt * (calm > 0 ? 0.35 : 1)); else { place(car, sim); car.turn((sim.x - lastX) + (sim.slip && input.gas ? (sim.ground ? Math.min(6, sim.slip[1]) * 1.2 : 14) * dt : 0), sim.comp); if (sim.slip && sim.slip[1] > 3 && sim.ground && Math.random() < dt * 40) fx.dust(sim.x - 1, sim.y - 0.65, sim.z, 1, { tint: [0.8, 0.8, 0.82], size: 0.8 }); }
    lastX = sim.x; const ft = dt * (calm > 0 ? 0.45 : 1); fx.update(ft);
    if (mode === 'little' && !sim.air) car.position.y += clamp(sim.bob, -0.13, 0.1);
    if (ghost) { const i = Math.min(Math.floor(time * 15), reel.length / 5 - 2), j = Math.max(0, i) * 5, f = clamp(time * 15 - i, 0, 1), g = n => reel[j + n] + (reel[j + n + 5] - reel[j + n]) * f; ghost.visible = going && !ended && Math.abs(g(0) - sim.x) > 1.2; place(ghost, { x: g(0), y: g(1), z: g(2), a: g(3), yaw: g(4) }); }
    if (screen === 'play') {
      hud(); const pull = input.gas ? 1 : 0; rev(clamp(Math.abs(sim.vx) / 20, 0, 1), pull, !ended);
      idle = input.gas || !going ? 0 : idle + dt; $('hint').className = mode === 'little' && idle > 1.6 && !ended ? 'on' : '';
      if (sim.boosting || (mode === 'little' && sim.v > 14)) fx.add(0, sim.x - 1.6 * Math.cos(sim.a), sim.y - 0.35 - 1.6 * Math.sin(sim.a), sim.z, { life: 0.16, s: 0.35, grow: 1.5, vx: sim.vx * 0.7 });
    } else rev(0, 0, false);
    stage.update(ft, performance.now() / 1000, clock, car.position, eye);
  } else rev(0, 0, false);
  view(dt); renderer.render(scene, camera);
}
let last = 0, slow = 0, frames = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now; if (dt <= 0) return;
  frame(dt);
  if (raw < 0.2) { slow += raw; if (++frames === 90) { const ms = slow / 90 * 1000; if (ms > 23 && !document.hidden) { if (ratio > 1) { ratio = Math.max(1, ratio * 0.8); resize(); } else if (sun.shadow.mapSize.x > 512) { sun.shadow.mapSize.set(512, 512); sun.shadow.map?.dispose(); sun.shadow.map = null; } } slow = frames = 0; } }
}

// ---- touch. Little drivers: the whole screen is the pedal, and a tap in the air is a flip.
const holds = new Map();
function paintPads() { document.querySelectorAll('.pad button').forEach(b => b.classList.toggle('down', input[b.dataset.k])); $('go').classList.toggle('down', input.gas); }
function read() { for (const k in input) input[k] = false; for (const k of holds.values()) if (k) input[k] = true; if (keysDown.size) for (const k of keysDown) input[k] = true; paintPads(); }
const under = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-k]')?.dataset.k;
$('play').addEventListener('pointerdown', e => {
  if (e.target.closest('#hud button, #horn') || screen !== 'play') return;
  e.preventDefault(); unlock();
  if (mode === 'little') { holds.set(e.pointerId, 'gas'); tapFlip(); } else holds.set(e.pointerId, under(e));
  read();
});
addEventListener('pointermove', e => { if (mode === 'big' && holds.has(e.pointerId)) { const k = under(e); if (k && k !== holds.get(e.pointerId)) { holds.set(e.pointerId, k); read(); } } });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (holds.delete(e.pointerId)) read(); });
function tapFlip() { if (mode === 'little' && screen === 'play' && sim.flip()) { play('whee'); buzz(15); } }
const keysDown = new Set(), KEYS = { ArrowUp: 'gas', KeyW: 'gas', Space: 'gas', ArrowDown: 'brake', KeyS: 'brake', ArrowLeft: 'back', KeyA: 'back', ArrowRight: 'fwd', KeyD: 'fwd' };
addEventListener('keydown', e => {
  if (screen !== 'play') return;
  if (e.code === 'KeyH') honk(); if (e.repeat) return;
  if (e.code === 'Escape') return pause(); if (e.code === 'KeyR' && mode === 'big') return back();
  const k = mode === 'little' && KEYS[e.code] ? 'gas' : KEYS[e.code]; if (!k) return; e.preventDefault(); unlock(); if (mode === 'little') tapFlip(); keysDown.add(k); read();
});
addEventListener('keyup', e => { const k = mode === 'little' ? 'gas' : KEYS[e.code]; if (keysDown.delete(k)) read(); });
addEventListener('contextmenu', e => e.preventDefault()); addEventListener('gesturestart', e => e.preventDefault());
addEventListener('blur', () => { holds.clear(); keysDown.clear(); read(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'play' && !ended) { if (mode === 'big') pause(); } else if (!document.hidden && screen === 'play') lock(); });

// ---- buttons
const tap = (id, f) => $(id).addEventListener('click', () => { unlock(); play('tap'); f(); });
const honk = () => { unlock(); play('horn', car.kind); buzz(20); car.wheels.forEach(w => { w.position.y += 0.05; }); if (mode === 'little') sim.bobV = 3; };
$('horn').addEventListener('pointerdown', e => { e.preventDefault(); honk(); });
let quitting = 0; $('quit').addEventListener('pointerdown', () => { $('quit').className = 'round held'; quitting = setTimeout(() => { release(); play('tap'); picker(); }, 800); });
const release = () => { clearTimeout(quitting); $('quit').className = 'round'; }; for (const t of ['pointerup', 'pointerleave', 'pointercancel']) $('quit').addEventListener(t, release);
$('quit').addEventListener('click', e => { if (e.detail === 0) picker(); });     // keyboard and switch users don't have to hold
const pause = () => { if (mode === 'little') return picker(); if (!ended) show('paused'); };
const back = () => { if (going && !ended) respawn(); };
tap('pause', pause); tap('again', back); tap('resume', () => show('play'));
tap('restart', () => { begin(); show('play'); countdown(); }); tap('leave', picker); tap('toTracks', picker);
tap('redo', () => { const s = spec.seed ? spec : null; start(mode, index, s); });
tap('onward', () => { if (spec.seed) return start(mode, index, surprise(mode, 1 + Math.floor(Math.random() * 1e6))); if (index + 1 < LISTS[mode].length) start(mode, index + 1); else picker(); });
tap('goLittle', () => { mode = 'little'; picker(); }); tap('goBig', () => { mode = 'big'; picker(); }); tap('goGarage', garage);
document.querySelectorAll('.toHome').forEach(b => b.addEventListener('click', () => { play('tap'); home(); }));
const labels = () => { $('sound').textContent = save.muted ? 'Sound off' : 'Sound on'; $('music').textContent = save.music ? 'Music on' : 'Music off'; };
$('sound').addEventListener('click', () => { save.muted = !save.muted; setMuted(save.muted); unlock(); play('tap'); labels(); store(); });
$('music').addEventListener('click', () => { save.music = !save.music; unlock(); setMusic(save.music); play('tap'); labels(); store(); });

// ---- choosing a track
const PIC = {
  alpine: '<path d="M1 20 9 6l4.200 7.300L15.500 10 23 20z"/>',
  canyon: '<path d="M10 22V4a2 2 0 0 1 4 0v9h2V9a1.500 1.500 0 0 1 3 0v5a2 2 0 0 1-2 2h-3v6zM10 13H8V8a1.500 1.500 0 0 0-3 0v6a2 2 0 0 0 2 2h3z"/>',
  docks: '<path d="M11 8.700a3 3 0 1 1 2 0V11h3v2h-3v6.800c2.800-.4 5-2 5.500-4.300L17 16l2.500-4 2.500 4-1.500-.4C19.800 19.600 16.300 22 12 22s-7.800-2.400-8.500-6.400L2 16l2.500-4L7 16l-1.500-.5c.5 2.300 2.700 3.900 5.500 4.300V13H8v-2h3z"/>',
  city: '<path d="M2 22V10h6v12zm7 0V2h7v20zm8 0V7h5v15z"/>',
  snow: '<path d="M12 2v20M3.300 7l17.400 10M20.700 7 3.300 17M9 3.500l3 3 3-3M9 20.500l3-3 3 3" class="ln" style="stroke-width:2.200"/>',
};
const KEYPIC = '<svg class="kk KK" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3a6 6 0 0 0-1 11.900V22h6v-3h-3v-1.500h2V15H9.500A6 6 0 0 0 8 3zm0 3.500a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5z" fill-rule="evenodd"/></svg>';
function picker() {
  if (mode === 'big' || !stage || spec !== LITTLE[1]) backdrop(); going = false;
  const list = LISTS[mode = wanted], got = save[mode], top = list.reduce((m, _, i) => got[i] ? i : m, -1);
  $('pickTitle').textContent = mode === 'little' ? 'Little drivers' : 'Big drivers'; $('starCount').textContent = starTotal();
  $('tiles').innerHTML = list.map((l, i) => {
    const shut = mode === 'big' && i > top + 2, n = got[i] || 0, hasKey = l.pieces.some(p => p[0] === 'key');
    return `<button class="tile${shut ? ' shut' : ''}" type="button" data-i="${i}" ${shut ? 'aria-disabled="true"' : ''} style="background:${PLACES[l.world].icon}"><b>${i + 1}</b><svg class="pic" viewBox="0 0 24 24" aria-hidden="true">${PIC[l.world]}</svg>${hasKey ? KEYPIC.replace('KK', save.keys[i] ? 'on' : '') : ''}<small>${l.name}</small><span aria-label="${n} of 3 stars">${[0, 1, 2].map(k => `<i class="st${k < n ? ' on' : ''}"></i>`).join('')}</span></button>`;
  }).join('') + `<button class="tile any" type="button" data-i="any">${$('dice').innerHTML}<small>Surprise track</small></button>`;
  show('pick'); $('tiles').scrollTop = 0;
}
let wanted = 'little'; $('goLittle').addEventListener('click', () => { wanted = 'little'; }, true); $('goBig').addEventListener('click', () => { wanted = 'big'; }, true);
$('tiles').addEventListener('click', e => {
  const b = e.target.closest('.tile'); if (!b) return; unlock();
  if (b.classList.contains('shut')) { play('no'); return; }
  play('tap'); if (b.dataset.i === 'any') start(wanted, 0, surprise(wanted, 1 + Math.floor(Math.random() * 1e6))); else start(wanted, +b.dataset.i);
});

// ---- the garage, and the track that drives itself behind the menus
let at = 0;
function backdrop() { load('little', 1); demo.go = true; }
function home() { backdrop(); wanted = 'little'; labels(); show('home'); }
function garage() { backdrop(); at = CARS.findIndex(c => c.id === carSpec().id); orbit = 0; show('garage'); browse(0); }
function browse(d) {
  at = (at + d + CARS.length) % CARS.length; const c = CARS[at], ok = owned(c), p = save.paint[c.id] || '';
  setCar(c.id, p); place(car, sim); if (d) play('tap');
  $('carName').textContent = c.name; $('starCount2').textContent = starTotal(); $('choose').hidden = !ok; $('choose').style.display = ok ? '' : 'none'; $('paints').style.display = ok ? '' : 'none';
  $('need').textContent = ok ? '' : c.keys ? `Find all ${c.keys} secret keys in Big drivers (${keyTotal()} so far)` : `${c.stars - starTotal()} more ${c.stars - starTotal() === 1 ? 'star' : 'stars'} to unlock`;
  $('paints').innerHTML = PAINTS.map(k => `<button type="button" data-c="${k}" class="${k === p ? 'on' : ''}" style="background:${k || c.color}" aria-label="${k ? 'Paint' : 'Own colour'}"></button>`).join('');
}
$('prev').addEventListener('click', () => { unlock(); browse(-1); }); $('next').addEventListener('click', () => { unlock(); browse(1); });
$('paints').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; save.paint[CARS[at].id] = b.dataset.c; if (owned(CARS[at])) store(); browse(0); play('tap'); });
tap('choose', () => { save.car = CARS[at].id; store(); play('horn', save.car); home(); });

setMuted(save.muted); setMusic(save.music); home();
if (debug) window.__v = { T, scene, camera, renderer, save, start, frame, input, tapFlip, results, show, home, garage, browse, fx, boom, get s() { return { screen, mode, index, sim, track, stage, time, going, ended, clock, counting, stars, flips, fails, gotKey, car }; }, stop() { window.requestAnimationFrame = () => 0; } };
requestAnimationFrame(t => { last = t; requestAnimationFrame(loop); });
