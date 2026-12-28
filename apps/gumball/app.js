// Full Metal Gumball: screens, touch, camera, and what each moment looks and sounds like. The rules are in sim.js and the picture is in world.js.
import * as T from './vendor/three.js';
import { Sim, GEARS, NEED, POWERS, HITS, robot } from './sim.js';
import { HALF, LONG, PLACES, placeAt } from './road.js';
import { LOOKS } from './places.js';
import { World } from './world.js';
import { ICONS, POWER, GUMS } from './models.js';
import { CARS, makeCar, setShine, setLamps } from './cars.js';
import { part as P, merge, ball, coarse } from './shapes.js';
import { linear } from './nature.js';
import { Fx } from './fx.js';
import { Post } from './post.js';
import * as Sound from './sound.js';
const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), q = new URLSearchParams(location.search), debug = q.has('debug');

// ---- what is remembered
const KEY = 'gumball', save = { gums: 0, best: {}, car: 'blaze', drives: 0, look: 'auto', level: 3, shake: true, vol: { music: 0.8, engine: 0.8, effects: 0.8 } };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* start fresh */ }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private window */ } };
// Cars are won by the gumballs collected over all drives. Nothing is ever spent.
const ORDER = [['blaze', 0], ['pip', 0], ['stomper', 80], ['crumpet', 200], ['bolt', 350], ['chomp', 550], ['nightfall', 800], ['jukebox', 1100], ['apex', 1450], ['button', 1850], ['tempest', 2300], ['scoop', 2800], ['sprinkles', 3400], ['razor', 4100], ['poppy', 4900], ['monarch', 5800], ['comet', 7000]];
const cost = id => ORDER.find(o => o[0] === id)[1], spec = id => CARS.find(c => c.id === id);

// ---- the picture
const canvas = $('view'), renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); renderer.shadowMap.type = T.PCFShadowMap; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, 0.3, 700), world = new World(scene, renderer), fx = new Fx(scene), post = new Post(renderer);
const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info'), chip = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '', weak = /Adreno[^0-9]*([3-5]\d\d|6[01]\d)\b|Mali-(4\d\d|T\d|G31|G5[0-2]\b)|PowerVR (Rogue )?(G|GE|GM)|VideoCore/i.test(chip);
const LEVELS = [{ ratio: 1, dots: 5.5e5, reach: 210, plain: true }, { ratio: 1.25, dots: 1.1e6, reach: 260 }, { ratio: 1.5, reach: 320, shadow: 1024 }, { ratio: 2, dots: 4e6, reach: 330, shadow: 2048, post: true }], TOP = 3;
let level = -1, squeeze = 1;
function setLevel(n) {
  level = n; const l = LEVELS[n], ratio = Math.min(devicePixelRatio || 1, l.ratio, Math.sqrt((l.dots || 1e9) / (innerWidth * innerHeight))) * squeeze; post.on = !!l.post; linear.value = post.on ? 1 : 0; world.reach = l.reach; world.lite = !!l.plain; renderer.shadowMap.enabled = !!l.shadow; world.setShadows(l.shadow || 0);
  renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); post.size(innerWidth * ratio, innerHeight * ratio); shape();
}
const choose = () => { squeeze = 1; Sound.setLite(weak || save.look === 'low'); setLevel(save.look === 'high' ? TOP : save.look === 'low' ? 0 : weak ? 0 : clamp(save.level, 0, TOP)); };
let wide = 1, fov = 60; function shape() { wide = innerWidth / innerHeight; camera.aspect = wide; fov = wide < 0.8 ? 74 : wide < 1.3 ? 64 : 52; camera.updateProjectionMatrix(); }
addEventListener('resize', () => setLevel(level));

// ---- the car: Vroom Room's, with horns for when it goes full metal
const rig = new T.Group(), hull = new T.Group(); rig.matrixAutoUpdate = false; rig.add(hull); scene.add(rig); let car = null, carId = '';
const CHROME = new T.MeshStandardMaterial({ color: '#dfe6f0', metalness: 1, roughness: 0.06, envMapIntensity: 1.7 });
const horns = (() => { const o = []; for (const k of [1, -1]) for (let j = 0; j < 26; j++) { const i = j / 25 * 7, a = i / 7 * 1.75, r = 0.19 * (1 - i / 7.7); o.push(P(ball(r, 10), j % 5 > 3 ? '#b9a684' : '#eadfc6', [0.05 - i * 0.02, 0.42 + Math.sin(a) * 0.62, k * (0.36 + (1 - Math.cos(a)) * 0.6 + Math.sin(a) * 0.22)])); } const m = new T.Mesh(merge(o), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 })); m.visible = false; m.castShadow = true; return m; })();
function putCar(id) {
  if (car) { hull.remove(car); car.free(); } coarse.on = level === 0; car = makeCar(id); coarse.on = false; carId = id; car.position.y = 0.74; car.rotation.order = 'YZX'; hull.add(car); car.shell.add(horns); horns.position.y = { stomper: 0.75, scoop: 0.35, chomp: 0.45, nightfall: -0.05, bolt: -0.12, razor: -0.12, comet: -0.12, apex: -0.08 }[id] || 0; for (const m of car.shell.children) m.was = m.material; Sound.setEngine(spec(id).kind); steel = false;
}
let steel = false; function fullMetal(on) { if (steel === on) return; steel = on; horns.visible = on; for (const m of car.shell.children) if (m !== horns && m.was && !m.was.transparent && m.was.metalness > 0.1) m.material = on ? CHROME : m.was; }
let envNow = null; world.onenv = (e, night) => { envNow = e; setShine(e); horns.material.envMap = e; CHROME.envMap = world.envs.snow || e; CHROME.needsUpdate = true; setLamps(night); if (car?.beams && !night) for (const b of car.beams) b.visible = false; };

// ---- the state of play
let screen = 'load', sim = null, input = { go: false, tx: 0 }, auto = null, size = 1, spinA = 0, yaw = 0, lean = 0, pitch = 0, slow = 0, overIn = 0, kick = 0, shown = {}, banked = 0, teach = 0, turnT = 0, camS = null, swayX = 0, hx = 0, roll = 0;
const show = s => { screen = s; document.body.dataset.screen = s; };
const tier = () => (sim.power.turbo > 0 || sim.power.metal > 0 ? 4 : sim.gear >= 4 ? 3 : sim.gear >= 2 ? 2 : 1);
function fresh(easy, seed = 1 + Math.floor(Math.random() * 1e6)) { sim = new Sim({ seed: q.has('seed') ? +q.get('seed') : seed, easy, car: spec(carId) }); input = { go: false, tx: 0 }; auto = null; size = 1; spinA = yaw = lean = pitch = slow = overIn = kick = banked = swayX = hx = 0; shown = {}; fullMetal(false); fx.clear(); $('powers').textContent = ''; }
function begin(easy) {
  save.easy = easy; save.drives++; store(); putCar(save.car); fresh(easy); document.body.classList.toggle('easy', easy); show('play'); hud(true); teach = save.drives <= 3 ? 1 : 0; lesson(); Sound.unlock(); Sound.play('roar', { k: 1 }); Sound.song(0); Sound.band(1); Sound.hush(0); shout('Hit it!'); camS = null;
}
function home() { show('home'); putCar(save.car); fresh(true, 1); sim.things = []; sim.next = 1e9; sim.s = (sim.road.sets.find(k => k.kind === 'loop')?.end || 200) + 26; sim.road.reach(sim.s + 420); turnT = 0; Sound.band(0); Sound.hush(0); picker = Math.max(0, ORDER.findIndex(o => o[0] === save.car)); labels(); camS = null; }
function bank() { if (!sim) return; save.gums += sim.gums - banked; banked = sim.gums; store(); }
function pause() { if (screen !== 'play' || sim.over) return; input.go = false; bank(); show('paused'); Sound.hush(1); Sound.quiet(); }
function resume() { show('play'); Sound.hush(0); }
function finish() {
  const before = save.gums - (sim.gums - 0), mode = sim.easy ? 'easy' : 'hard', far = Math.floor(sim.s - 12), old = save.best[mode] || 0; bank(); if (far > old) save.best[mode] = far; store(); const won = ORDER.filter(([, n]) => n > Math.max(0, save.gums - sim.gums) && n <= save.gums).map(([id]) => spec(id).name); void before;
  $('overTop').textContent = sim.easy ? 'You drove' : 'You got'; $('overFar').textContent = far.toLocaleString('en-GB'); $('overBest').textContent = far > old ? (old ? 'New best!' : '') : `Best ${old.toLocaleString('en-GB')} m`; $('overGums').textContent = sim.gums; $('overSmash').textContent = sim.smashed; $('overGear').textContent = Math.max(sim.best, sim.gear) + 1; $('overNew').textContent = won.length ? `New car${won.length > 1 ? 's' : ''}: ${won.join(', ')}` : ''; if (won.length) { save.car = ORDER.filter(([, n]) => n <= save.gums).at(-1)[0]; store(); }
  show('over'); Sound.band(0); Sound.hush(0.25); Sound.quiet(); if (far > old && old || won.length) Sound.play('cheer', { k: 2 });
}

// ---- the garage on the front screen
let picker = 0; const list = ORDER.map(o => o[0]);
function browse(d) { picker = (picker + d + list.length) % list.length; const id = list[picker]; if (save.gums >= cost(id)) { save.car = id; store(); } putCar(id); world.envFor(placeAt(sim.s)); Sound.play('tap'); if (save.gums >= cost(id)) Sound.play('roar', { k: 0.6 }); labels(); }
function labels() {
  const id = list[picker], open = save.gums >= cost(id), c = spec(id); $('bank').textContent = save.gums.toLocaleString('en-GB'); $('car').firstChild.textContent = c.name; $('car').lastChild.textContent = open ? c.says : `Collect ${(cost(id) - save.gums).toLocaleString('en-GB')} more gumballs`; $('modes').classList.toggle('locked', !open); for (const b of $('modes').children) b.disabled = !open;
  const say = (m, none) => save.best[m] ? `Best ${save.best[m].toLocaleString('en-GB')} m` : none; $('easy').lastChild.textContent = say('easy', 'It never ends'); $('hard').lastChild.textContent = say('hard', 'How far can you get?');
  $('shaking').textContent = 'Vibration ' + (save.shake ? 'on' : 'off'); $('look').textContent = { auto: 'Picture: automatic', high: 'Picture: best', low: 'Picture: fastest' }[save.look]; for (const k of ['music', 'engine', 'effects']) $('vol-' + k).value = save.vol[k] * 100;
}
const tap = (id, f) => $(id).addEventListener('click', () => { Sound.unlock(); f(); });
tap('prev', () => browse(-1)); tap('next', () => browse(1)); tap('easy', () => begin(true)); tap('hard', () => begin(false)); tap('pause', pause); tap('resume', resume); tap('finish', finish); tap('again', () => begin(sim.easy)); tap('toHome', home); tap('goSettings', () => { show('settings'); labels(); Sound.band(1); }); const closeSettings = () => { show('home'); Sound.band(0); labels(); }; tap('closeSettings', closeSettings);
tap('shaking', () => { save.shake = !save.shake; Sound.setStill(!save.shake); store(); labels(); Sound.buzz(40); }); tap('look', () => { save.look = { auto: 'high', high: 'low', low: 'auto' }[save.look]; if (save.look === 'auto') save.level = TOP; store(); choose(); putCar(list[picker]); if (envNow) setShine(envNow); labels(); });
for (const k of ['music', 'engine', 'effects']) $('vol-' + k).addEventListener('input', e => { save.vol[k] = e.target.value / 100; Sound.volumes(save.vol); store(); });
window.pfBack = { deep: () => screen !== 'home' && screen !== 'load', go: () => ({ play: () => sim.over ? finish() : pause(), paused: resume, over: home, settings: closeSettings }[screen] || home)() };
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); addEventListener('pagehide', bank);

// ---- one finger: down is go, sliding steers. Where it touches does not matter.
let finger = null; const across = () => Math.min(innerWidth, 520) * 0.62;
$('play').addEventListener('pointerdown', e => { if (e.target.closest('button')) return; Sound.unlock(); try { $('play').setPointerCapture(e.pointerId); } catch { /* it has gone */ } finger = { id: e.pointerId, x: e.clientX, from: sim.x }; input.go = true; input.tx = sim.x; if (teach === 1) { teach = 2; turnT = 0; lesson(); } });
$('play').addEventListener('pointermove', e => { if (!finger || e.pointerId !== finger.id) return; const reach = HALF - 1.1; let want = finger.from + (e.clientX - finger.x) / across() * reach * 2; if (Math.abs(want) > reach) { finger.from += Math.sign(want) * reach - want; want = Math.sign(want) * reach; } input.tx = want; if (teach === 2 && Math.abs(e.clientX - finger.x) > 40) { teach = 0; setTimeout(lesson, 900); } });
const lift = e => { if (finger && e.pointerId === finger.id) { finger = null; input.go = false; } }; $('play').addEventListener('pointerup', lift); $('play').addEventListener('pointercancel', lift); addEventListener('contextmenu', e => e.preventDefault());
const keys = new Set(); addEventListener('keydown', e => { if (e.repeat) return; if (screen === 'play') { if (['ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown', ' '].includes(e.key)) e.preventDefault(); if (e.key === 'Escape' || e.key === 'p') return pause(); } else if (screen === 'paused' && e.key === 'Escape') return resume(); else if (screen === 'home' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return browse(e.key === 'ArrowLeft' ? -1 : 1); keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key); }); addEventListener('keyup', e => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key)); addEventListener('blur', () => { keys.clear(); finger = null; input.go = false; });
const any = (...k) => k.some(x => keys.has(x));
function byKeys(dt) { const side = (any('ArrowRight', 'd') ? 1 : 0) - (any('ArrowLeft', 'a') ? 1 : 0); if (!finger) input.go = any('ArrowUp', 'w', ' ') || side !== 0 && input.go && any('ArrowUp', 'w', ' '); if (side) input.tx = clamp(sim.x + side * 3.4, -HALF + 1.1, HALF - 1.1); else if (sideWas) input.tx = sim.x; sideWas = side; if (input.go && teach) { teach = 0; lesson(); } void dt; } let sideWas = 0;
function lesson() { const el = $('teach'); el.classList.toggle('on', !!teach && screen === 'play'); el.classList.toggle('slide', teach === 2); el.lastChild.textContent = teach === 2 ? 'Slide to steer' : 'Hold anywhere to go'; }

// ---- words and numbers on the screen
const shout = (s, colour = '#fff') => { const el = $('shout'); el.textContent = s; el.style.color = colour; el.style.fontSize = `min(${Math.min(20, 168 / s.length)}vw,${wide > 1 ? 22 : 13}vh,150px)`; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); };
const pop = (s, colour, dx = 0) => { const b = document.createElement('b'); b.textContent = s; b.style.color = colour; b.style.marginLeft = dx + 'px'; $('pops').append(b); if ($('pops').children.length > 5) $('pops').firstChild.remove(); setTimeout(() => b.remove(), 800); };
const flash = c => { const f = $('flash'); f.style.background = c; f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); };
function hud(now) {
  const far = Math.max(0, Math.floor(sim.s - 12)); if (far !== shown.far) $('far').firstChild.textContent = (shown.far = far).toLocaleString('en-GB'); if (shown.gear !== sim.gear || now) { $('gear').lastChild.textContent = sim.gear + 1; if (!now) { const g = $('gear'); g.classList.remove('bump'); void g.offsetWidth; g.classList.add('bump'); } shown.gear = sim.gear; }
  const m = sim.gear >= NEED.length ? 100 : Math.round(sim.meter / NEED[sim.gear] * 100); if (m !== shown.meter) $('ring').style.strokeDasharray = `${shown.meter = m} 100`; if (shown.hits !== sim.hits || now) { [...$('hits').children].forEach((el, i) => el.classList.toggle('gone', i >= HITS - sim.hits)); shown.hits = sim.hits; }
  for (const k of ['turbo', 'metal', 'magnet']) { const left = sim.power[k] || 0; let el = shown['p' + k]; if (left > 0 && !el) { el = shown['p' + k] = document.createElement('span'); const c = document.createElement('canvas'); c.width = c.height = 144; const g = c.getContext('2d'); g.fillStyle = POWER[k]; g.fillRect(0, 0, 144, 144); g.translate(72, 72); g.scale(0.62, 0.62); ICONS[k](g); el.append(c); $('powers').append(el); } if (el) { if (left > 0) el.style.setProperty('--p', left / POWERS[k] * 100 + '%'); else { el.remove(); shown['p' + k] = null; } } }
}

// ---- what each event looks and sounds like
const at = new T.Matrix4(), v3 = new T.Vector3(), dir = new T.Vector3(); const spot = (s, x, h = 0.8) => { world.place(sim.road, s, x, h, at); return v3.setFromMatrixPosition(at); };
const NAME = { turbo: 'Turbo!', metal: 'Full metal!', magnet: 'Magnet!', chord: 'Power chord!', fix: 'Fixed!' }, UPS = ['', 'Second!', 'Third!', 'Fourth!', 'Fifth!', 'Top gear!'];
const DO = {
  gum(e) { const p = spot(e.s, e.x, e.h + 0.9), [r, gg, b] = tints[e.c]; for (let i = 0; i < 5; i++) fx.add(6, p.x, p.y, p.z, { life: 0.35, s: 0.7, vx: dir.x * sim.v * 0.85 + (Math.random() - 0.5) * 7, vy: 2 + Math.random() * 4, vz: dir.z * sim.v * 0.85 + (Math.random() - 0.5) * 7, r, gg, b }); Sound.play('pick'); },
  gear(e) { shout(UPS[e.gear], '#ffc21a'); Sound.play('roar', { k: 0.6 + e.gear * 0.1 }); Sound.buzz([30, 30, 60]); kick = 1; },
  power(e) { shout(NAME[e.p], { turbo: '#ff8a3a', metal: '#e6edf7', magnet: '#6fa0ff', chord: '#ffd21f', fix: '#5ff08a' }[e.p]); Sound.buzz(60); const p = spot(e.s, e.x, 1.6); fx.add(4, p.x, p.y, p.z, { life: 0.2, s: 5, grow: 12 }); if (e.p === 'chord') { flash('#ffe27a'); Sound.play('chord'); kick = 1.4; } else if (e.p === 'turbo') { Sound.play('nitro'); Sound.play('roar', { k: 1.1 }); kick = 1.5; } else if (e.p === 'metal') { Sound.play('growl'); Sound.play('roar', { k: 1.2 }); flash('#ffffff'); } else Sound.play(e.p === 'fix' ? 'gun' : 'charge'); if (e.p === 'fix') putCar(carId), envNow && setShine(envNow); },
  end(e) { if (e.p === 'turbo' || e.p === 'metal') Sound.play('spent'); },
  smash(e) { const p = spot(e.s, e.x), big = e.kind === 'lorry' || e.kind === 'bus', k = e.kind === 'barrel' ? 1 : big ? 1.1 : e.kind === 'car' || e.kind === 'van' ? 0.7 : 0.35; if (e.kind === 'rock' || e.kind === 'roller' || e.kind === 'block') { fx.dust(p.x, p.y, p.z, 10, { size: 1.6 }); fx.sparks(p.x, p.y, p.z, 10, 9); Sound.play('smash'); } else { fx.explode(p.x, p.y, p.z, k); fx.shake = Math.min(fx.shake, 0.7); Sound.play('boom', { k, gain: 0.5 + k * 0.35 }); Sound.play('crunch', { gain: 0.7 }); } if (e.streak > 1) pop(`Smash ×${e.streak}`, '#ffc21a'); else pop('Smash!', '#ffc21a'); Sound.buzz(35); },
  knock(e) { const p = spot(e.s, e.x); fx.sparks(p.x, p.y, p.z, 8, 8); if (e.kind === 'barrel') { fx.explode(p.x, p.y, p.z, 0.8); Sound.play('boom', { k: 0.6, gain: 0.7 }); } else Sound.play(e.kind === 'cone' ? 'bump' : 'crunch', { gain: 0.6 }); },
  crash(e) { const p = spot(e.s, e.x), side = Math.sign(e.x - sim.x) || 1; fx.explode(p.x, p.y, p.z, 0.45); fx.sparks(p.x, p.y, p.z, 24, 11); fx.shake = 1; spinA = side * Math.PI * 2; Sound.play('crash'); Sound.buzz([80, 40, 120]); slow = 0.22; if (sim.easy) shout('Oops!', '#fff'); else if (!sim.over) shout(HITS - sim.hits === 1 ? 'One left!' : 'Ouch!', '#ff5a5a'); if (!sim.easy && level > 0) { const b = car.dent(1, 0, 14); if (b) car.shell.remove(b); } },
  wreck() { const p = spot(sim.s, sim.x, 0.8); fx.explode(p.x, p.y, p.z, 1.5); fx.shake = 1.4; slow = 1.1; overIn = 2.3; shout('Wrecked!', '#ff5a5a'); Sound.play('boom', { k: 1.4 }); Sound.band(0); Sound.hush(0.6); Sound.buzz([200, 60, 300]); save.best[sim.easy ? 'easy' : 'hard'] ??= 0; },
  close(e) { pop('Close!', '#7ff0ff', e.side * 90); Sound.play('whoosh', { gain: 1.4, pan: e.side * 0.7 }); Sound.buzz(15); },
  jump() { Sound.play('jump', { gain: 1.5 }); Sound.play('whee'); kick = 0.6; }, hop() { Sound.play('jump'); }, pad() { Sound.play('boost'); kick = 1.2; Sound.buzz(25); }, stomp() { pop('Stomp!', '#ff6fc8'); Sound.play('bounce'); fx.shake = 0.6; },
  land(e) { car.drop(1 + e.k); const p = spot(sim.s, sim.x, 0.1); fx.dust(p.x, p.y, p.z, 8, { size: 1, vx: dir.x * sim.v * 0.6 }); Sound.play('land', { k: e.k + 0.3, surface: 'tar', heavy: spec(carId).heavy }); },
  place(e) { shout(LOOKS[e.place].name); Sound.song(e.n); Sound.play('chord', { gain: 0.6 }); Sound.play('cheer', { k: 1 }); for (const k of [-1, 1]) { const p = spot(sim.s + 14, k * 9.4, 0.6); for (let i = 0; i < 14; i++) fx.add(0, p.x, p.y, p.z, { life: 0.6 + Math.random() * 0.4, s: 1.6 + Math.random(), grow: 3, vy: 10 + Math.random() * 14, vx: (Math.random() - 0.5) * 4, vz: (Math.random() - 0.5) * 4, drag: 1.4, wait: i * 0.02 }); } if (e.n % 6 === 0 && e.n) pop('All the way round!', '#ffc21a'); },
  set(e) { shout(e.kind === 'loop' ? 'Loop!' : 'Twister!'); Sound.play('whee'); },
};
const tints = GUMS.map(c => { const k = new T.Color(c); return [k.r, k.g, k.b]; });

// ---- every frame
function effects(dt) {
  const e = rig.matrix.elements, back = (l, y, z) => v3.set(e[0] * l + e[4] * y + e[8] * z + e[12], e[1] * l + e[5] * y + e[9] * z + e[13], e[2] * l + e[6] * y + e[10] * z + e[14]), n = f => Math.floor(f * dt * 60 + Math.random()), V = sim.v, vx = dir.x * V, vy = dir.y * V, vz = dir.z * V;
  if (sim.power.turbo > 0) for (const k of [-0.45, 0.45]) for (let i = n(1.5); i > 0; i--) { const p = back(-2.3, 0.55, k); fx.add(0, p.x, p.y, p.z, { life: 0.24, s: 0.75, grow: 2.5, vx: vx * 0.72, vy: vy * 0.72, vz: vz * 0.72, drag: 0 }); }
  else if (sim.pad > 0) for (let i = n(1); i > 0; i--) { const p = back(-2.2, 0.5, (Math.random() - 0.5) * 1.2); fx.add(6, p.x, p.y, p.z, { life: 0.3, s: 1.1, r: 0.2, gg: 0.85, b: 1, vx: vx * 0.7, vy: vy * 0.7, vz: vz * 0.7, drag: 0 }); }
  if (Sound.dial.pop) { const p = back(-2.2, 0.42, 0.4); fx.add(0, p.x, p.y, p.z, { life: 0.16, s: 0.6, grow: 2, vx: vx * 0.9, vz: vz * 0.9, drag: 0 }); }
  if (sim.power.metal > 0 && !sim.h) for (const k of [-0.85, 0.85]) for (let i = n(0.8); i > 0; i--) { const p = back(-1.2, 0.1, k); fx.add(0, p.x, p.y, p.z, { life: 0.35, s: 0.9, grow: 1, vx: vx * 0.3, vy: 1.5, vz: vz * 0.3, drag: 0 }); fx.sparks(p.x, p.y, p.z, 1, 5, vx * 0.4); }
  if (sim.power.magnet > 0) for (let i = n(0.5); i > 0; i--) { const a = Math.random() * 6.3, p = back(Math.cos(a) * 2.6, 0.8 + Math.random(), Math.sin(a) * 2.6); fx.add(6, p.x, p.y, p.z, { life: 0.3, s: 0.6, r: 0.3, gg: 0.5, b: 1, vx, vy, vz, drag: 0 }); }
  if (!sim.h && V > 12 && (Math.abs(sim.vx) > 9 || sim.spin > 0.2 || input.go && V < 20 && sim.t < 3)) for (const k of [-0.8, 0.8]) for (let i = n(0.6); i > 0; i--) { const p = back(-1.2, 0.15, k); fx.add(1, p.x, p.y, p.z, { life: 0.7, s: 0.6, grow: 2.4, vx: vx * 0.25, vy: 0.8, vz: vz * 0.25, r: 0.78, gg: 0.76, b: 0.74 }); }
  if (sim.hits === 2 && !sim.over) for (let i = n(0.35); i > 0; i--) { const p = back(1.5, 0.9, 0); fx.add(1, p.x, p.y, p.z, { life: 0.8, s: 0.5, grow: 1.8, vx: vx * 0.8, vy: 2, vz: vz * 0.8, r: 0.12, gg: 0.12, b: 0.13 }); }
  if (sim.over) for (let i = n(1); i > 0; i--) { const p = back(0.6, 0.9, 0); fx.burn(p.x, p.y, p.z, 1.3); }
  // the ring of a power chord, running away down the road
  if (sim.power.chord > 0) for (let i = 0; i < 7; i++) { const p = spot(sim.s + sim.wave, (i - 3) * 2.3, 1 + Math.random() * 2); fx.add(6, p.x, p.y, p.z, { life: 0.4, s: 2.6, grow: 2, r: 1, gg: 0.8, b: 0.15, vy: 3 }); }
  const place = sim.place; if (place === 'snow' || place === 'inferno') for (let i = n(place === 'snow' ? 1.3 : 0.7); i > 0; i--) { const p = spot(sim.s + 14 + Math.random() * 40, (Math.random() - 0.5) * 36, 1 + Math.random() * 12); fx.add(place === 'snow' ? 5 : 6, p.x, p.y, p.z, place === 'snow' ? { life: 1.6, s: 0.14, r: 1, gg: 1, b: 1, vy: -1.5, drag: 0.1 } : { life: 1.6, s: 0.4, r: 1, gg: 0.35, b: 0.05, vy: 2.5, drag: 0.1 }); }
}
const pos = new T.Vector3(), look = new T.Vector3(), up = new T.Vector3(), m1 = new T.Matrix4(); let sinceFast = 0, shakeT = 0;
function view(dt) {
  const s = sim.s, road = sim.road, tall = wide < 0.8;
  if (screen === 'home' || screen === 'settings' || screen === 'load') { turnT += dt; const a = 0.62 + Math.sin(turnT * 0.35) * 0.35, r = tall ? 10.4 : 8; world.place(road, s + Math.cos(a) * r, Math.sin(a) * r, 1.9, m1); pos.setFromMatrixPosition(m1); world.place(road, s, 0, tall ? 1.5 : 0.75, m1); look.setFromMatrixPosition(m1); camera.position.copy(pos); camera.up.set(0, 1, 0); camera.lookAt(look); camera.fov = tall ? 52 : 40; camera.updateProjectionMatrix(); return; }
  const fast = clamp((sim.v - 20) / 50, 0, 1), set = road.tag(s), k = 1 - Math.exp(-dt * 7); swayX += (sim.x - swayX) * k; hx += (sim.h - hx) * (1 - Math.exp(-dt * 9)); const tight = set === 'loop' ? 1 : 0; shown.tight = (shown.tight || 0) + (tight - (shown.tight || 0)) * (1 - Math.exp(-dt * 5)); const w = shown.tight, dist = (tall ? 10.4 : 8.8) + (size - 1) * 6 - fast * 1.2 + kick * 1.1, high = (tall ? 4.9 : 3.5) + (size - 1) * 2.4 + hx * 0.75 - w * 0.8;
  world.place(road, Math.max(0, s - dist), swayX * 0.82, high, m1); pos.setFromMatrixPosition(m1); const e = m1.elements; up.set(e[4], e[5], e[6]); world.place(road, s + 15 - w * 7, swayX * 0.72, 0.6 + hx * 0.55 + w * 1.2, m1); look.setFromMatrixPosition(m1); up.x += m1.elements[4]; up.y += m1.elements[5]; up.z += m1.elements[6]; up.normalize();
  shakeT += dt * 40; const j = (fx.shake * 0.35 + fast * 0.018 + (sim.power.turbo > 0 ? 0.05 : 0)) * (matchMedia('(prefers-reduced-motion:reduce)').matches ? 0.2 : 1); pos.x += Math.sin(shakeT * 1.3) * j; pos.y += Math.sin(shakeT * 1.7 + 1) * j; pos.z += Math.cos(shakeT * 1.1) * j;
  camera.position.copy(pos); camera.up.copy(up); camera.lookAt(look); kick = Math.max(0, kick - dt * 2); const want = fov + fast * 13 + (sim.power.turbo > 0 ? 9 : 0) + kick * 5; camera.fov += (want - camera.fov) * (1 - Math.exp(-dt * 6)); camera.updateProjectionMatrix(); post.rush += ((sim.power.turbo > 0 ? 1 : fast * 0.35) - post.rush) * k;
}
function frame(dt) {
  const running = screen === 'play', still = screen === 'paused' || screen === 'over'; let live = dt; if (slow > 0) { slow -= dt; live = dt * 0.35; }
  if (running) {
    if (auto) Object.assign(input, auto(live)); else byKeys(live); sim.events.length = 0; for (let left = live; left > 1e-5;) { const h = Math.min(left, 1 / 60); sim.step(h, input); left -= h; } const here = sim.road.at(sim.s, {}); dir.set(...here.f); for (const e of sim.events.slice()) DO[e.e]?.(e); if (overIn > 0 && (overIn -= dt) <= 0) finish(); Sound.band(sim.over ? 0 : tier()); hud();
  }
  const moved = world.update(sim, still ? 0 : dt); if (moved) fx.shift(...moved);
  size += (sim.size - size) * (1 - Math.exp(-dt * 8)); fullMetal(sim.power.metal > 0); if (Math.abs(spinA) > 0.01) spinA -= Math.sign(spinA) * Math.min(Math.abs(spinA), dt * 7.6); else spinA = 0;
  const wantYaw = -Math.atan2(sim.vx, Math.max(12, sim.v)) * 0.95; yaw += (wantYaw - yaw) * (1 - Math.exp(-dt * 14)); lean += (clamp(sim.vx * 0.012, -0.16, 0.16) - lean) * (1 - Math.exp(-dt * 9)); pitch += ((sim.h > 0 ? clamp(sim.vh * 0.028, -0.3, 0.35) : 0) - pitch) * (1 - Math.exp(-dt * 8));
  const tumble = sim.over ? sim.overT : 0; world.place(sim.road, sim.s, sim.x, sim.h, rig.matrix, yaw + spinA, pitch + tumble * (sim.v > 1 ? 3 : 0) * (sim.h > 0 ? 1 : 0), 0, 1); rig.matrixWorldNeedsUpdate = true; hull.scale.setScalar(size * 1.18); car.rotation.x = lean; car.visible = !(sim.safe > 0 && !sim.strong && !sim.over && sim.safe < 1.7 && Math.floor(sim.safe * 12) % 2);
  if (!still) { car.turn(sim.v * dt / 1.18, [0.18, 0.18]); car.live(dt, sim.v * 0.7, running && !input.go && sim.v > 3, sim.h <= 0); for (const w of car.wheels) if (w.axle === 0) { w.rotation.order = 'YXZ'; w.rotation.y = clamp(-sim.vx * 0.03, -0.35, 0.35); } }
  if (running) effects(live); if (!still) fx.update(live); view(dt);
  Sound.drive({ v: sim.v * 0.46, gas: input.go || sim.power.turbo > 0, on: running && !sim.over, ground: sim.h <= 0, nitro: sim.power.turbo > 0, brake: false, slip: clamp((Math.abs(sim.vx) - 7) / 14, 0, 0.7), surface: 'tar', slow: slow > 0, cold: sim.t < 0.2 }, dt); Sound.tidy(dt);
}
let last = 0, slowSum = 0, slowN = 0, calm = 3;
function loop(now) {
  requestAnimationFrame(loop); const raw = (now - last) / 1000; if (LEVELS[level].plain && raw < 0.0105) return; last = now; const dt = Math.min(raw, 1 / 20); if (screen === 'load') return; frame(dt); post.render(scene, camera);
  // If the pictures come too slowly for a while, draw less.
  if (calm > 0) calm -= raw; else if (screen === 'play' && raw < 0.25) { slowSum += raw; slowN++; if (slowN >= 100) { const mean = slowSum / slowN; slowSum = slowN = 0; if (mean > 0.0225 && save.look === 'auto') { if (level > 0) { save.level = level - 1; store(); setLevel(level - 1); if (envNow) setShine(envNow); } else if (squeeze > 0.7) { squeeze *= 0.87; setLevel(0); } calm = 2; } } }
}
async function start() {
  Sound.volumes(save.vol); Sound.setStill(!save.shake); if (save.gums < cost(save.car)) save.car = 'blaze'; choose(); await Promise.all([world.traffic('traffic.bin'), document.fonts.load('40px Titan')]).catch(() => {}); Sound.prepare(); for (const p of [...PLACES].reverse()) world.envFor(p); home(); frame(1 / 60); for (let i = 0; i < 12; i++) world.update(sim, 0); post.render(scene, camera); show('home'); requestAnimationFrame(loop);
}
start(); if (debug) window.__g = { T, world, fx, post, scene, camera, renderer, save, Sound, begin, home, frame, finish, setLevel, pause, putCar, robot: (k = 1) => { auto = robot(sim, k); teach = 0; lesson(); }, get sim() { return sim; }, get screen() { return screen; }, get level() { return level; }, chip, LONG, halt() { window.requestAnimationFrame = () => 0; }, input, draw: () => post.render(scene, camera) };
