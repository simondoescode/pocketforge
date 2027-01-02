// Full Metal Gumball: screens, touch, camera, and what each moment looks and sounds like. The rules are in sim.js and the picture is in world.js.
import './light.js';
import { loadSkies } from './light.js';
import * as T from './vendor/three.js';
import * as Duel from './duel.js';
const D = Duel.D;
import { Tutor } from './tutor.js';
import { Sim, NEED, GOLD, POWERS, HITS, TANK, MPH, robot } from './sim.js';
import { HALF, LONG, LAP, PLACES, placeAt, placeNo, Trip } from './road.js';
import { LOOKS, lookAt, isNight } from './places.js';
import { Jobs } from './jobs.js';
import { Ghost, Trace, load as loadGhost } from './ghost.js';
import { surge, puffing, HOT, fallen } from './tricks.js';
import { World } from './world.js';
import { ICONS, POWER, GUMS } from './models.js';
import { CARS, makeCar, setShine, setLamps, plateText } from './cars.js'; import * as Plater from './plater.js';
import { part as P, merge, ball, coarse } from './shapes.js';
import { linear } from './nature.js';
import { Fx } from './fx.js';
import { Post } from './post.js';
import { Pace } from './pace.js';
import { Meter } from './meter.js';
import { Blur, Wind } from './speed.js';
import { Garage } from './garage.js';
import { Machine } from './machine.js';
import { Title } from './title.js';
import * as Cuts from './cuts.js';
import * as Pilot from './pilot.js';
import * as Words from './words.js';
import * as Shop from './shop.js';
import * as Sound from './sound.js';
const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), q = new URLSearchParams(location.search), debug = q.has('debug');

// ---- what is remembered
const KEY = 'gumball', save = { ...Shop.blank(), gums: 0, best: {}, car: 'blaze', drives: 0, look: 'auto', level: 3, shake: true, vol: { music: 0.8, engine: 0.8, effects: 0.8 } };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* start fresh */ }
// A shared link says how far a friend got: it is kept until you beat it, or wave it away.
if (q.has('beat')) { const far = Math.floor(+q.get('beat')); if (far >= 50 && far < 1e6) save.dare = { far, hard: q.has('hits'), day: Math.floor(+q.get('day')) || 0 }; for (const k of ['beat', 'hits', 'day']) q.delete(k); history.replaceState(history.state, '', location.pathname + (`${q}` && '?' + q) + location.hash); }
if (!(save.dare?.far > 0 && save.dare.far < 1e6)) delete save.dare; 
// Three kinds of drive: 'easy' (Just drive), 'hard' (Three hits), and 'day': three hits on the one road that everybody gets today. A friend's link can bring you to their day's road instead.
const today = () => Math.floor(Date.now() / 864e5), roadNo = () => save.dare?.day || today(), dared = mode => (save.dare && (save.dare.day ? 'day' : save.dare.hard ? 'hard' : 'easy') === mode ? save.dare.far : 0);
const bestOf = (mode, no = roadNo()) => (mode !== 'day' ? save.best[mode] : save.day?.no === no ? save.day.far : 0) || 0, kindOf = S => (S.day ? 'day' : S.easy ? 'easy' : 'hard');
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private window */ } };
Shop.mend(save); const spec = id => CARS.find(c => c.id === id), list = Object.keys(Shop.CARS_FOR), coins = n => n.toLocaleString('en-GB');

// ---- the picture
const canvas = $('view'), renderer = new T.WebGLRenderer({ canvas, antialias: !save.soft, powerPreference: 'high-performance' }); renderer.shadowMap.type = T.PCFShadowMap; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, 0.3, 700), world = new World(scene, renderer), fx = new Fx(scene), post = new Post(renderer), blur = new Blur(renderer), wind = new Wind(scene), still = matchMedia('(prefers-reduced-motion:reduce)');
// Less shaking, from the settings or because the phone itself asks for less movement. And softer flashes.
const CALM = { get matches() { return still.matches || !!save.calm; } }, soften = () => { world.calm = still.matches || !!save.gentle; document.body.classList.toggle('gentle', !!save.gentle); }, shake = k => { fx.shake = Math.max(fx.shake, k); };
const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info'), chip = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '', weak = /Adreno[^0-9]*([3-5]\d\d|6[01]\d)\b|Mali-(4\d\d|T\d|G31|G5[0-2]\b)|PowerVR (Rogue )?(G|GE|GM)|VideoCore/i.test(chip);
// `real`: materials lit by the photographed sky · `post`: the finishing pass · `full`: with dark corners and shafts of light too
const LEVELS = [{ ratio: 1, dots: 5.5e5, reach: 210, plain: true }, { ratio: 1.6, dots: 1.3e6, reach: 250, real: true }, { ratio: 1.75, dots: 1.6e6, reach: 300, shadow: 1024, real: true }, { ratio: 1.85, dots: 1.8e6, reach: 320, shadow: 1024, real: true, post: true, samples: 2 }, { ratio: 2, dots: 2.1e6, reach: 330, shadow: 2048, real: true, post: true, full: true, samples: 2 }], TOP = 4;
const meter = new Meter(gl, $('meter')); let level = -1, squeeze = 1, screen = 'load';
function setLevel(n) {
  level = n; const l = LEVELS[n], keen = !n && !weak && save.look === 'auto', ratio = Math.min(devicePixelRatio || 1, keen ? 1.5 : l.ratio, Math.sqrt((keen ? 1.1e6 : l.dots) / (innerWidth * innerHeight))) * squeeze; post.on = !!l.post; if (!!save.soft !== post.on) { save.soft = post.on; store(); } if (l.post) post.setFull(!!l.full, l.samples); world.setReal(!!l.real); linear.value = post.on ? 1 : 0; world.reach = l.reach; world.lite = !!l.plain; renderer.shadowMap.enabled = !!l.shadow; world.setShadows(l.shadow || 0);
  renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); post.size(innerWidth * ratio, innerHeight * ratio); shape();
}
let pace = new Pace(save.pace); delete save.look4; delete save.squeeze4;
const free = () => save.look === 'auto' && !weak, choose = () => { squeeze = free() ? pace.step[1] : 1; Sound.setLite(weak || save.look === 'low'); setLevel(save.look === 'high' ? TOP : save.look === 'low' ? 0 : weak ? 0 : Math.min(pace.step[0], D.live ? 3 : 4)); }, refit = () => { next = () => { choose(); if (envNow) setShine(envNow); }; }, suit = () => { save.pace = pace.fit; store(); refit(); };
let wide = 1, fov = 60; function shape() { wide = innerWidth / innerHeight; camera.aspect = wide; if (screen !== 'garage') camera.clearViewOffset(); fov = wide < 0.8 ? 74 : wide < 1.3 ? 64 : 52; camera.updateProjectionMatrix(); }
addEventListener('resize', () => setLevel(level));

// ---- the car: Vroom Room's, with horns for when it goes full metal
const rig = new T.Group(), hull = new T.Group(); rig.matrixAutoUpdate = false; rig.add(hull); scene.add(rig); let car = null, carId = '';
const CHROME = new T.MeshStandardMaterial({ color: '#dfe6f0', metalness: 1, roughness: 0.06, envMapIntensity: 1.7 });
const horns = (() => { const o = []; for (const k of [1, -1]) for (let j = 0; j < 26; j++) { const i = j / 25 * 7, a = i / 7 * 1.75, r = 0.19 * (1 - i / 7.7); o.push(P(ball(r, 10), j % 5 > 3 ? '#b9a684' : '#eadfc6', [0.05 - i * 0.02, 0.42 + Math.sin(a) * 0.62, k * (0.36 + (1 - Math.cos(a)) * 0.6 + Math.sin(a) * 0.22)])); } const m = new T.Mesh(merge(o), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 })); m.visible = false; m.castShadow = true; return m; })();
// `over`: parts being looked at in the garage but not bought.
function putCar(id, over) {
  if (car) { hull.remove(car); car.free(); } coarse.on = level === 0 && screen !== 'garage'; coarse.close = screen === 'garage'; const k = Shop.kit(save, id, over); car = makeCar(id, k.paint, null, k); coarse.on = coarse.close = false; carId = id; car.position.y = 0.74; car.driver(screen !== 'garage'); car.rotation.order = 'YZX'; hull.add(car); car.shell.add(horns); horns.position.set(car.peak - 0.05, car.high - 0.47, 0); for (const m of car.shell.children) m.was = m.material; Sound.setEngine(spec(id).kind); steel = horns.visible = false;                 // a drive that is still full metal puts them back at its next frame
}
// How long and wide the car on screen really is, wings and wide wheels too, so that the police lean on its sides and not on its middle.
function bodyOf(c) {
  if (!c) return; if (c.body) return c.body; let l = 0, w = 0; const v = new T.Vector3(), M = new T.Matrix4(); c.updateMatrixWorld(true); const inv = c.matrixWorld.clone().invert();
  c.traverse(m => { if (!m.isMesh || !m.visible || m.material.transparent || m.material.blending > 1) return; let x = 0, z = 0; const P = m.geometry.attributes.position; M.multiplyMatrices(inv, m.matrixWorld); for (let i = 0; i < P.count; i += 3) { v.fromBufferAttribute(P, i).applyMatrix4(M); x = Math.max(x, Math.abs(v.x)); z = Math.max(z, Math.abs(v.z)); } if (x < 3.4 && z < 1.7) { l = Math.max(l, x); w = Math.max(w, z); } });
  return c.body = l > 1 && w > 0.5 ? { l: l * 2 * 1.18, w: w * 2 * 1.18 } : { l: 4.7, w: 2.1 };
}
let steel = false; function fullMetal(on) { if (steel === on) return; steel = on; horns.visible = on; for (const m of car.shell.children) if (m !== horns && m.was && !m.was.transparent && m.was.metalness > 0.1) m.material = on ? CHROME : m.was; }
let envNow = null; world.onenv = (e, night) => { envNow = e; setShine(e); horns.material.envMap = e; CHROME.envMap = e; CHROME.needsUpdate = true; setLamps(night); if (car) for (const b of car.beams) b.visible = night; };

// ---- the state of play
let friendly = false;     // you have gone past a friend's distance on this drive
let sim = null, input = { go: false, tx: 0 }, auto = null, size = 1, spinA = 0, yaw = 0, lean = 0, pitch = 0, slow = 0, overIn = 0, kick = 0, shown = {}, paid = 0, tip = 0, tipT = 9, policeAt = -99, purseT = 0, teach = 0, camS = null, swayX = 0, hx = 0, roll = 0;
const desk = Pilot.desk, show = s => { screen = s; document.body.dataset.screen = s; Pilot.entered(s); };
// How much of the band plays. Full out only when something is going on: a power-up, the police, a big chase, a long chain. In between it drops back, and it starts each place quietly, so that the loud parts sound loud.
let quietT = 0; const tier = () => (sim.power.turbo > 0 || sim.power.metal > 0 ? 4 : sim.boss || sim.stars > 1 || sim.chain.x >= 5 ? 3 : quietT > 0 || sim.gear < 2 ? 1 : sim.gear >= 4 && sim.t % 40 > 26 ? 3 : 2);
// ---- three jobs, and the ghost of your best drive
let jobs = null, jobsT = 0, trace = null, ghost = null, jobsIn = 0; soften();
// the film before a drive, and how long the camera has been walking round the car after one
let film = null, after = 0; const strips = new Cuts.Strips(scene);
const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M7 12.500l3.500 3.500L17 8.500"/></svg>', BLANK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/></svg>';
const jobRow = (q, full) => `<li class="${q.did ? 'did' : ''}">${q.did ? TICK : BLANK}<span>${q.say}</span><em>${full && !q.did && q.goal > 1 ? `<small>${coins(q.n)}/${coins(q.goal)}</small>` : ''}+${q.pay}</em></li>`, jobList = (id, full) => { $(id).innerHTML = jobs ? jobs.list.map(q => jobRow(q, full)).join('') : ''; };
function jobCard(q, secs) { const el = $('jobs'); el.classList.toggle('one', !!q); el.innerHTML = q ? jobRow(q) : jobs.list.map(j => jobRow(j)).join(''); void el.offsetWidth; el.classList.add('on'); jobsT = secs; }
function working(dt) {
  if (jobs) for (const q of jobs.watch(sim)) { save.jobs = (save.jobs || 0) + 1; store(); jobCard(q, 2.6); Sound.play('level'); Sound.buzz([30, 40, 60]); purseT = 2.5; }
  if (jobsIn > 0 && (jobsIn -= dt) <= 0 && jobs) jobCard(null, 6);
  if (jobsT > 0 && (jobsT -= dt) <= 0) $('jobs').classList.remove('on');
}
function noGhost() { ghost?.free(); ghost = null; trace = null; jobs = null; jobsT = jobsIn = 0; $('jobs').classList.remove('on'); $('you').hidden = true; }
function raceGhost(mode) { trace = new Trace(); const g = save.ghost === false || mode === 'day' && !bestOf('day') ? null : loadGhost(mode); if (!g || !spec(g.car)) return; coarse.on = level === 0; ghost = new Ghost(g, (id, mat) => makeCar(id, '', mat)); coarse.on = false; scene.add(ghost.group); }
// The next drive's road is picked while you are still on the front screen, so that the song of its first place is ready in time.
let ticket = 0; const draw = () => { ticket = q.has('seed') ? +q.get('seed') : 1 + Math.floor(Math.random() * 1e6); Sound.next(PLACES.indexOf(new Trip(ticket).places.at(0)), 0, true); };
function fresh(easy, seed, plain = false, day = 0) { if (!seed) { if (!ticket) draw(); seed = ticket; ticket = 0; } quietT = 0; noGhost(); friendly = false; film = null; after = 0; sim = new Sim({ seed: q.has('seed') ? +q.get('seed') : seed, easy, car: { ...spec(carId), body: bodyOf(car) }, mods: save.power, plain, day }); input = { go: false, tx: 0 }; auto = null; size = 1; spinA = yaw = lean = pitch = slow = overIn = kick = paid = swayX = hx = purseT = 0; tipT = 9; policeAt = -99; shown = {}; post.rush = 0; fullMetal(false); fx.clear(); $('powers').textContent = ''; }
// The lesson. The first drive ever starts with it, and the question mark on the front screen brings it back.
let tutor = null;
function learn() { putCar(save.car); fresh(true, 21, true); sim.speed = sim.pull = 1; tutor = new Tutor(sim); document.body.classList.add('easy', 'lesson'); show('play'); hud(true); teach = 0; lesson(); Sound.unlock(); Sound.play('roar', { k: 1 }); Sound.song(0); Sound.band(1); Sound.hush(0); camS = null; $('tutor').lastChild.innerHTML = '<i></i>'.repeat(tutor.count); told = ''; tell(); }
let told = ''; function tell() { if (!tutor) return; const words = tutor.words(desk.on), at = tutor.no + words; if (at !== told) { told = at; $('tutor').firstChild.textContent = words; $('tutor').classList.remove('new'); void $('tutor').offsetWidth; $('tutor').classList.add('new'); [...$('tutor').lastChild.children].forEach((el, i) => el.classList.toggle('did', i < tutor.no)); } const w = tutor.show; $('teach').classList.toggle('on', w === 'hold' || w === 'slide' || w === 'flame' && desk.on); $('teach').classList.toggle('slide', w === 'slide'); $('teach').classList.toggle('fire', w === 'flame'); $('teach').lastChild.textContent = ''; $('nitro').classList.toggle('look', w === 'flame'); }
function unlearn() { tutor = null; document.body.classList.remove('lesson'); $('nitro').classList.remove('look'); $('teach').classList.remove('on', 'slide', 'fire'); }
function learned() { const first = !save.learned; unlearn(); save.learned = 1; input.go = false; bank(); if (first) save.coins += Shop.TURN; store(); $('gift').textContent = first ? `Here are ${Shop.TURN} coins for a turn on the gumball machine` : 'Coins you picked up are yours to keep'; show('learned'); Sound.band(5); Sound.quiet(); Sound.play('prize', { k: 1 }); }
function begin(easy, again, day = 0) { if (free() && pace.rise()) suit();
  if (!save.learned && !save.drives) { save.drives = 1; store(); return learn(); } unlearn();
  save.easy = easy; save.drives++; store(); putCar(save.car); fresh(easy, day ? 9e5 + day : 0, false, day); const mode = kindOf(sim); document.body.classList.toggle('easy', easy); show('play'); hud(true); teach = save.drives <= 3 ? 1 : 0; lesson(); Sound.unlock(); Sound.play('roar', { k: 1 }); tune(0); Sound.band(1); Sound.hush(0); camS = null; jobs = new Jobs({ seed: Math.floor(Math.random() * 1e6), done: save.jobs || 0, last: save.lastJobs || [] }); save.lastJobs = jobs.ids; store(); raceGhost(mode); film = new Cuts.Film(again, () => { shout('Hit it!'); jobsIn = 1.3; }); if (film.held && !again) { Cuts.plate(LOOKS[sim.place].name, isNight(sim.s), spec(save.car).name); const top = dared(mode) || bestOf(mode); film.goal = top ? `Beat ${coins(top)} m` : day ? 'Today’s road' : easy ? 'Have fun' : 'Three hits'; }
}
// The song of place number n, and a word to the band about which one is likely to come after it.
function tune(n, dial) { const no = k => PLACES.indexOf(placeNo(k)); Sound.song(no(n), dial, n); Sound.next(no(n + 1), n + 1); }
let title = null;
function home(quiet) { if (free() && level < pace.step[0]) refit(); unlearn(); if (quiet !== true) show('home'); putCar(save.car); fresh(true, 1, true); title = new Title(sim, CALM.matches); draw(); Sound.band(5); Sound.hush(0); labels(); camS = null; }
function bank() { if (!sim) return; save.coins += sim.coins - paid; paid = sim.coins; store(); }
function pause() { if (screen !== 'play' || sim.over) return; input.go = false; if (D.live) { finger = null; $('finish').firstChild.textContent = 'Leave race'; jobList('jobs2'); $('paused').classList.add('few'); $('sofar').textContent = ''; return show('paused'); } $('paused').classList.toggle('few', !!tutor); $('sofar').textContent = tutor ? '' : `${coins(Math.max(0, Math.floor(sim.s - 12)))} m so far, ${coins(sim.coins)} coins`; $('finish').firstChild.textContent = 'Finish drive'; jobList('jobs2', true); bank(); show('paused'); Sound.hush(1); Sound.quiet(); }
function resume() { show('play'); Sound.hush(0); }
// The one thing worth saying about how it went: a record, or whatever was nearest.
function howClose(far, old, topped) {
  const mode = kindOf(sim), near = [], dare = dared(mode); if (far > old && old && !dare) return `New best! ${coins(far - old)} m further`; if (dare) { if (far > dare) { delete save.dare; store(); return `You beat your friend by ${coins(far - dare)} m!`; } near.push([0, far === dare ? 'Level with your friend!' : `${coins(dare - far)} m short of your friend`]); } const edge = (Math.floor(sim.s / LONG) + 1) * LONG, left = Math.ceil(edge - sim.s);
  if (old && old - far < old * 0.35) near.push([(old - far) / old, far === old ? 'Exactly your best!' : `Just ${coins(old - far)} m short of your best`]); if (left < 300) near.push([left / LONG, `Just ${left} m from ${LOOKS[placeAt(edge + 5)].name}`]); near.sort((a, b) => a[0] - b[0]);
  return near[0]?.[1] || (topped ? `Best multiplier yet: ×${sim.topX}` : old ? `Best ${coins(old)} m` : '');
}
// The next car, and how much of it you have saved up.
function carGoal(before, bought) {
  const el = $('overCar'), id = Object.keys(Shop.CARS_FOR).filter(k => !Shop.has(save, 'car', k) && Shop.CARS_FOR[k] > save.coins).sort((a, b) => Shop.CARS_FOR[a] - Shop.CARS_FOR[b])[0]; el.hidden = !id || !!bought; if (el.hidden) return;
  const cost = Shop.CARS_FOR[id], bar = el.lastChild.firstChild, k = c => `scaleX(${clamp(c / cost, 0, 1)})`; el.querySelector('b').textContent = spec(id).name; el.querySelector('span').textContent = `${coins(cost - save.coins)} coins to go`; bar.style.transition = 'none'; bar.style.transform = k(before); void bar.offsetWidth; bar.style.transition = ''; bar.style.transform = k(save.coins);
}
const BY = { car: 'A car', van: 'A van', lorry: 'A lorry', bus: 'A bus', tanker: 'A tanker', tipper: 'A tipper truck', logs: 'A log truck', mixer: 'A cement mixer', ramper: 'A ramp lorry', tractor: 'A tractor', cop: 'A roadblock', barrel: 'A barrel', block: 'A concrete block', rock: 'A boulder', roller: 'A rolling boulder', tree: 'A falling pine', vent: 'The lava', giant: 'The giant truck', ball: 'A giant gumball', arrow: 'The roadworks', heap: 'The roadworks', loo: 'A portable toilet', digger: 'The digger', bucket: 'The digger' };
function finish() {
  if (!sim.over) sim.cash();
  const mode = kindOf(sim), far = Math.floor(sim.s - 12), old = bestOf(mode, sim.day), bonus = sim.easy ? 0 : Math.floor(far / 100) * 3; if (trace && far >= 200 && far > (mode === 'day' && !old ? 0 : loadGhost(mode)?.far || 0)) trace.save(mode, save.car, far); jobList('jobs3', true); const topped = sim.topX > Math.max(2, save.topX || 0); save.topX = Math.max(save.topX || 0, sim.topX); $('you').hidden = true; if (ghost) ghost.group.visible = false; sim.coins += bonus; const before = save.coins - paid; bank(); if (far > old) { if (sim.day) save.day = { no: sim.day, far }; else save.best[mode] = far; } store(); draw(); const next = Shop.news(save, before);
  $('overTop').textContent = sim.over && BY[sim.cause] ? `${BY[sim.cause]} got you` : 'You drove'; $('over').classList.toggle('why', sim.over && !!BY[sim.cause]); $('overBest').textContent = howClose(far, old, topped); $('again').lastChild.textContent = far < 50 && !old ? '' : `Beat ${coins(Math.max(far, old))} m`; carGoal(before, next); const shot = album.of === sim; $('album').hidden = !shot; Cuts.count([['overFar', far], ['overCoins', sim.coins], ['overSmash', sim.smashed], ['overMult', sim.topX]]); const top = bestOf(mode, sim.day); $('share').hidden = top < 50; $('share').lastChild.textContent = `${sim.day ? 'This road, ' : 'Best '}${coins(top)} m`; $('overNew').textContent = next ? `You can buy ${spec(next).name} now` : ''; $('overNew').dataset.car = next || '';
  show('over'); if (shot) { const a = $('album').getBoundingClientRect(), hits = el => { const r = document.createRange(); r.selectNodeContents(el); const b = r.getBoundingClientRect(); return b.width && a.right > b.left - (el.id === 'overFar' ? 90 : 0) && a.bottom > b.top && a.top < b.bottom; }; $('album').hidden = ['overTop', 'overFar', 'over'].some(id => hits(id === 'over' ? $('again').parentElement : $(id))); }     // only where there is room for it
  Sound.band(5); Sound.hush(0.25); Sound.quiet(); if (far > old && old) Sound.play('arena', { to: 'world' }); else if (next) Sound.play('cheer', { k: 2 });
}

// Send your best on this kind of drive to a friend, with a link that dares them to beat it.
async function share() {
  Sound.play('tap'); const mode = kindOf(sim), far = bestOf(mode, sim.day), url = `${location.origin}${location.pathname.replace(/[^/]*$/, '')}?beat=${far}${mode === 'day' ? `&day=${sim.day}` : mode === 'hard' ? '&hits=3' : ''}`, text = mode === 'day' ? `I got ${coins(far)} m down today’s road in Full Metal Gumball. Same road for you: can you beat me?` : `I drove ${coins(far)} m ${mode === 'hard' ? 'on three hits ' : ''}in Full Metal Gumball. Can you beat me?`;
  if (navigator.share) try { return await navigator.share({ title: 'Full Metal Gumball', text, url }); } catch (e) { if (e.name === 'AbortError') return; }
  const say = $('share').lastChild; try { await navigator.clipboard.writeText(`${text} ${url}`); say.textContent = 'Link copied'; } catch { prompt('Copy this link', `${text} ${url}`); }
}

// ---- the front screen: which of your cars to take
function browse(d) { const mine = list.filter(id => Shop.has(save, 'car', id)), id = mine[(mine.indexOf(save.car) + d + mine.length) % mine.length]; if (id === carId) return; save.car = id; store(); putCar(id); world.envFor(lookAt(sim.s + 25)); title.front(); Sound.play('tap'); Sound.play('roar', { k: 0.6 }); labels(); }
const canBuy = () => save.coins >= Shop.TURN && Shop.left(save).length > 0 || list.some(id => !Shop.has(save, 'car', id) && Shop.CARS_FOR[id] <= save.coins) || Shop.POWERS.some(p => !Shop.has(save, 'power', p.id) && Shop.price(save, 'power', p.id) <= save.coins);
const loud = k => { const v = Math.round(save.vol[k] * 100), el = $('vol-' + k); el.value = v; el.style.setProperty('--v', v + '%'); el.nextElementSibling.value = v || 'Off'; };
function labels() {
  const c = spec(save.car); $('bank').textContent = $('bank2').textContent = coins(save.coins); $('car').firstChild.textContent = c.name; $('car').lastChild.textContent = c.says; $('goGarage').classList.toggle('new', canBuy());
  $('dare').hidden = !save.dare; if (save.dare) $('dare').firstChild.textContent = `Your friend drove ${coins(save.dare.far)} m${save.dare.day ? save.dare.day === today() ? ' down today’s road' : ' down this road' : save.dare.hard ? ' on three hits' : ''}. Beat it!`;
  const say = (m, none) => dared(m) ? `Beat ${coins(dared(m))} m` : bestOf(m) ? `Best ${coins(bestOf(m))} m` : none; $('today').lastChild.textContent = say('day', 'The same for everyone'); $('easy').lastChild.textContent = say('easy', 'It never ends'); $('hard').lastChild.textContent = say('hard', 'How far can you get?');
  for (const [id, on] of Object.entries({ fullscreen: document.fullscreenElement, shaking: save.shake, calming: !save.calm, gentling: save.gentle, ghosting: save.ghost !== false, speeding: save.meter })) $(id).setAttribute('aria-checked', !!on);
  for (const [id, v] of [['tunes', save.tunes || 'metal'], ['look', save.look]]) for (const b of $(id).querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.v === v); for (const k of ['music', 'engine', 'effects']) loud(k);
}

// ---- the garage: Vroom Room's workshop, with four shelves
let room = null, machine = null, won = null, shelf = 'car', chosen = null, angle = 0.62, turnV = 0, rollIn = 0, lastOff = 0, spinning = null;
// Each shelf has a few small groups: [its name, what it is called, what kind of thing is on it, which of them].
const TABS = { car: [['all', 'All'], ['mine', 'Yours'], ['afford', 'Can buy'], ['town', 'Town'], ['street', 'Street'], ['fast', 'Sports'], ['old', 'Classic'], ['big', 'Big']].map(([k, n]) => [k, n, 'car']), body: [['kit', 'Kits'], ['front', 'Front'], ['bonnet', 'Bonnet'], ['sides', 'Sides'], ['wing', 'Wing'], ['back', 'Exhaust']].map(([k, n]) => [k, n, k]), paint: [['paint', 'Colour', 'paint', p => !p.metal], ['metal', 'Metal', 'paint', p => p.metal || !p.id], ['sticker', 'Stickers', 'sticker'], ['windows', 'Windows', 'windows'], ['plate', 'Plate', 'plate']], wheels: [['wheels', 'Wheels', 'wheels'], ['brake', 'Brakes', 'brake'], ['stance', 'Height', 'stance']], lights: [['glow', 'Underglow', 'glow'], ['flame', 'Nitro', 'flame']], power: [['power', 'Power', 'power']], machine: [['machine', '', 'machine']] };
const SORTS = { town: ['City'], street: ['Street', 'Muscle'], fast: ['Sports', 'Super', 'Racer'], old: ['Classic'], big: ['Truck', 'Monster', 'Off-road'] }, stock = kind => kind === 'car' ? list.map(id => ({ id, name: spec(id).name, says: spec(id).says })) : kind === 'power' ? Shop.POWERS : kind === 'kit' ? Shop.KITS : Shop.SHELVES[kind];
let sub = 'all'; const group = () => TABS[shelf].find(g => g[0] === sub) || TABS[shelf][0], onShelf = () => { const [key, , kind, some] = group(), l = stock(kind); return kind !== 'car' ? some ? l.filter(some) : l : key === 'all' ? l : key === 'mine' ? l.filter(p => Shop.has(save, 'car', p.id)) : key === 'afford' ? l.filter(p => chosen?.id === p.id && carId === p.id && Shop.CARS_FOR[p.id] || !Shop.has(save, 'car', p.id) && Shop.CARS_FOR[p.id] <= save.coins).reverse() : l.filter(p => SORTS[key].includes(spec(p.id).kind)); };
const worn = kind => kind === 'car' ? save.car : kind === 'kit' ? Shop.wearing(save, save.car) : kind === 'power' ? 'engine' : Shop.fitted(save, save.car, kind).id;
const gold = n => `<i class="coin"></i>${coins(n)}`, RAINBOW = 'linear-gradient(120deg,#ff3b4e,#ffb400,#2fd05a,#2f8dff,#a35bff)', swatch = p => p.tint === 'rainbow' ? RAINBOW : p.tint === 'oil' ? 'linear-gradient(120deg,#123,#5b2fd0,#1fb7a6,#d8439a)' : p.tint || spec(save.car).color;
function garage() {
  if (!room) { room = new Garage(renderer); machine = new Machine(room.shine, !!LEVELS[level].plain); room.group.add(machine.group, machine.extra); } show('garage'); fx.clear(); scene.add(room.group); world.group.visible = world.sky.visible = false; scene.background ||= new T.Color('#07060d'); setShine(room.shine); setLamps(false, true); renderer.shadowMap.needsUpdate = true; scene.fog.near = 60; scene.fog.far = 200; world.sun.color.set('#dfe4ff'); world.sun.intensity = 1.5; world.hemi.color.set('#c9b8ff'); world.hemi.groundColor.set('#ff2e88'); world.hemi.intensity = 0.75;
  shape(); Sound.band(1); Sound.hush(0); rig.matrix.identity(); rig.matrixWorldNeedsUpdate = true; hull.scale.setScalar(1); angle = 0.62; turnV = 0; there = false; open(shelf, sub);
}
function leaveGarage() { if (machine.busy) return; scene.remove(room.group); rig.visible = true; world.group.visible = world.sky.visible = true; scene.background = null; world.wasPlace = ''; show('home'); setShine(envNow); setLamps(world.night); home(); shape(); }
function open(tab, key) {
  if (machine.busy) return; Plater.stop(false); const fresh = shelf !== tab || !$('subs').childElementCount; shelf = tab; won = null; sub = (TABS[tab].find(g => g[0] === key) || TABS[tab][0])[0]; const m = tab === 'machine'; if (screen === 'garage' && fresh) tilt = 0.12; machine.group.visible = m; rig.visible = !m; room.below.visible = !m; $('garage').classList.toggle('slot', m); $('garage').dataset.tab = tab;
  for (const b of $('tabs').children) { b.classList.toggle('on', b.dataset.tab === tab); b.setAttribute('aria-selected', b.dataset.tab === tab); } if (fresh) $('subs').innerHTML = TABS[tab].length > 1 ? TABS[tab].map(([k, n]) => `<button type="button" data-sub="${k}">${n}</button>`).join('') : ''; for (const b of $('subs').children) { const on = b.dataset.sub === sub; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); if (on) b.scrollIntoView({ block: 'nearest', inline: 'center' }); }
  if (m) return slot(); if (sub === 'plate') { chosen = { kind: 'plate' }; aimAt('plate'); dress({}); return bench(true); } const kind = group()[2]; if (sub === 'afford') chosen = { kind }; const l = onShelf(), w = worn(kind); aimAt(kind === 'car' || kind === 'power' ? kind : sub); if (l.some(p => p.id === w)) return pickItem(kind, w, true);
  chosen = { kind }; dress({}); bench(true);     // what you have on is not in this group: only look, change nothing
}
function dress(over, id = save.car) { putCar(id, over); setShine(room.shine); for (const b of car.beams) b.visible = false; car.position.y = 0; room.mirror(car); }
// Look at one thing on the shelf. Your own goes on straight away; anything else is only tried on.
function pickItem(kind, id, first) {
  chosen = { kind, id }; const mine = Shop.has(save, kind, id), was = carId, wear = kind === 'car' ? id : save.car; if (mine && kind === 'car') save.car = id; else if (mine && kind !== 'power') Shop.fit(save, save.car, kind, id); store();
  if (kind !== 'power' || first) { dress(mine || kind === 'car' || kind === 'power' ? {} : kind === 'kit' ? { ...Object.fromEntries(Shop.BODY.map(k => [k, ''])), ...stock('kit').find(p => p.id === id).set } : { [kind]: id }, wear); if (!first && aim !== 'free' || kind !== 'car' && !first) aimAt(kind === 'car' ? 'car' : sub); if (kind === 'car' && (first || was !== wear)) { rollIn = 1; lastOff = -13; if (!first) Sound.play('sweep'); } }
  if (kind === 'flame') flare = 2.2; bench(first);
}
let flare = 0, off2 = 0, cutting = false;
// Out of the garage: the car pulls away, and the panels come across as it goes.
function driveOut(show) { if (off2 && cutting && off2 > 0.3 && !Cuts.busy()) return gone(); if (machine.busy || off2 || Cuts.busy()) return; if (machine.group.visible || CALM.matches) return Cuts.wipe(leaveGarage); off2 = 0.001; cutting = show === true; Sound.play('roar', { k: 1 }); Sound.play('sweep'); clearTimeout(goingAt); goingAt = setTimeout(gone, cutting ? Cuts.OUT_LONG * 1000 - 160 : 420); }
let goingAt = 0; const gone = () => { clearTimeout(goingAt); if (screen !== 'garage' || !Cuts.wipe(() => { off2 = 0; leaveGarage(); })) off2 = 0; };     // a tap while it rolls gets on with it
// Where the camera goes for each group: [how far round the car, how near, how high, which spot on the car]. It moves right in on the part you are changing.
const VIEWS = { car: [0.62, 1.06, 1.3], kit: [0.86, 1.06, 1.1], front: [1.22, 0.6, 0.55, 'front'], bonnet: [1.02, 0.62, 1.5, 'bonnet'], sides: [0.42, 0.66, 0.5, 'sides'], wing: [-0.95, 0.62, 0.9, 'wing'], back: [-1.12, 0.56, 0.4, 'back'], plate: [-1.42, 0.4, 0.22, 'back'], paint: [2.2, 1, 1.3], metal: [0.9, 0.95, 1.2], sticker: [0.25, 0.9, 1.5], windows: [0.72, 0.7, 1.05], wheels: [0.5, 0.42, 0.25, 'wheels'], brake: [0.22, 0.3, 0.1, 'wheels'], stance: [0.12, 0.92, 0.35], glow: [0.5, 0.9, 0.75], flame: [-1.05, 0.8, 0.8], power: [1.2, 0.92, 1.2] }, DOTS = { front: [1, 0, 0], bonnet: [0, 1, 0], sides: [0, 0, 1], wing: [0, 1, 0], back: [-1, 0, 0], wheels: [0, 0, 1] };
let aim = 'car', there = false; const shot = { d: 1, up: 1.3, at: new T.Vector3(0, -0.15, 0) }, goal = new T.Vector3();
function aimAt(what) { if (aim !== what) there = false; aim = what; turnV = 0; }
// The gumball machine. What it gives goes straight onto the car.
const KIND = { paint: 'paint', sticker: 'stickers', flame: 'nitro' };
function slot() {
  chosen = { kind: 'machine' }; const some = Shop.left(save).length || list.some(id => !Shop.has(save, 'car', id)), lack = Shop.TURN - save.coins, d = $('deal'), [got, all] = shelfOfPrizes(); $('bank').textContent = $('bank2').textContent = coins(save.coins); $('stats').innerHTML = '';
  $('item').firstChild.textContent = won ? won.kind === 'car' ? `${spec(won.id).name}! A whole car!` : `${won.name}${KIND[won.kind] && !won.name.toLowerCase().includes('stick') ? ' ' + KIND[won.kind] : ''}!` : 'Gumball machine'; $('item').lastChild.textContent = won ? `It is on your car now. ${got} of ${all} prizes` : some ? `A new prize every time. You have ${got} of ${all}` : 'You have won everything in it';
  d.innerHTML = !some ? '<b>Empty</b>' : lack > 0 ? `<b>${gold(Shop.TURN)}</b><small>${coins(lack)} more to go</small>` : `<b>${won ? 'Again' : 'Turn the handle'} ${gold(Shop.TURN)}</b>`; d.disabled = !some || lack > 0; d.classList.toggle('short', d.disabled); d.classList.toggle('buy', !d.disabled); d.style.setProperty('--saved', some && lack > 0 ? save.coins / Shop.TURN : 0);
}
// Something new: the coins run out of your purse, the car drops on its springs in a burst of sparks, and it sounds like what was done to it.
let paying = null, boughtAt = -9; const FITTED = { paint: ['whoosh', { rate: 0.7, gain: 1.4 }], sticker: ['whoosh', { rate: 1.2 }], windows: ['whoosh', { rate: 1 }], glow: ['charge', {}], flame: ['nitro', { gain: 0.8 }] };
function celebrate(kind, id, from) {
  paying = { from, t: 0.7 }; boughtAt = performance.now(); Sound.play('key'); const [s, o] = kind === 'car' || kind === 'power' && id === 'engine' ? ['roar', { k: 0.9 }] : FITTED[kind] || ['gun', { k: 0.9 }]; Sound.play(s, o); Sound.buzz([30, 30, 60]); if (!CALM.matches) shot.d *= 0.9; if (kind !== 'car') car.drop(1.3);
  const tint = stock(kind).find(p => p.id === id)?.tint; for (let i = 0; i < 40; i++) { const c = hue.set(i % 2 && /^#/.test(tint || '') ? tint : '#ffc21a'), a = Math.random() * 6.3, v = 2.5 + Math.random() * 4; fx.add(6, Math.cos(a) * 1.6, 0.1, Math.sin(a) * 1, { life: 0.6 + Math.random() * 0.5, s: 0.3, r: c.r, gg: c.g, b: c.b, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 2 + Math.random() * 4, g: 7, drag: 1 }); }
  const card = $('strip').querySelector('.on'); if (card) card.classList.add('bought');
}
// Everything the machine can give, in one row: bright once it is yours. The newest is ringed.
function shelfOfPrizes() {
  let got = 0, all = 0; const cell = (kind, p) => { const mine = Shop.has(save, kind, p.id), hit = won && won.kind === kind && won.id === p.id; all++; got += mine; return `<li class="${mine ? 'mine ' : ''}${hit ? 'hit ' : ''}${kind}" title="${p.name}">${kind === 'car' ? `<img src="pics/cars/${p.id}.webp" alt="" width="66" height="36">` : icon(kind, p)}</li>`; };
  const strip = $('strip'); strip.innerHTML = `<ul aria-hidden="true">${stock('car').filter(p => Shop.CARS_FOR[p.id]).map(p => cell('car', p)).join('')}${Object.keys(Shop.SHELVES).map(k => stock(k).filter(p => p.id).map(p => cell(k, p)).join('')).join('')}</ul>`; const hit = strip.querySelector('.hit'); strip.scrollLeft = hit ? hit.offsetLeft - strip.offsetLeft - strip.clientWidth / 2 + 30 : 0; strip.scrollTop = hit ? hit.offsetTop - strip.offsetTop - strip.clientHeight / 2 + 30 : 0; return [got, all];
}
// While the machine runs, the big button turns the handle and cracks the gumball too, for anyone who doesn't tap the picture.
const STEP_SAYS = { crank: ['Turn!', 'Tap the handle to turn it', 'Press Enter to turn the handle'], crack: ['Crack it!', 'Tap the gumball to crack it open', 'Press Enter to crack it open'] };
function steps() { const k = machine.waiting, d = $('deal'); if (steps.was === k) return; steps.was = k; if (k) { d.innerHTML = `<b>${STEP_SAYS[k][0]}</b>`; d.disabled = false; d.classList.remove('short'); $('item').lastChild.textContent = STEP_SAYS[k][desk.on ? 2 : 1]; if (desk.on && !document.activeElement?.closest('#garage')) Pilot.focus(d); } else if (machine.busy) { d.innerHTML = '<b>Here it comes</b>'; d.disabled = true; $('item').lastChild.textContent = 'Here it comes'; } }
function crank() {
  if (machine.busy) { machine.tap(); return; } const p = Shop.turn(save); if (!p) return; store(); won = null; prize = p; machine.group.visible = true; rig.visible = room.below.visible = false; angle = 0; turnV = 0;
  machine.turn(p.kind === 'car' ? 2 : Shop.SHELVES[p.kind].find(q => q.id === p.id).cost >= 400 ? 1 : 0); slot(); $('deal').innerHTML = '<b>Here it comes</b>'; $('deal').disabled = true; $('item').lastChild.textContent = 'In goes the coin'; steps.was = '';
}
const poke = () => { if (machine.group.visible && machine.tap() === 'glass') { Sound.play('gums'); Sound.buzz(15); } };
function heard([what, k]) {
  if (what === 'open') return reveal(); Sound.play({ coin: 'slot', click: 'ratchet', drop: 'drop', roll: 'marble', land: 'tray', rise: 'sweep', crack: 'shell' }[what], { k });
  Sound.buzz({ coin: 25, click: [20, 30, 35], drop: 20, roll: [8, 90, 8, 90, 8, 90, 8, 90, 8, 90, 8, 90, 8], land: [35, 60, 15], rise: 10, crack: [30 + k * 20] }[what]);
  if (what === 'crack') { const c = hue.copy(machine.candy.color), e = machine.eye; for (let i = 0; i < 8 + k * 5; i++) { const a = Math.random() * 6.3, v = 1.5 + Math.random() * 3; fx.add(6, Math.cos(a) * 0.3, e.y + Math.sin(a) * 0.3, e.z + 0.5, { life: 0.5, s: 0.16, r: c.r, gg: c.g, b: c.b, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 1, vz: 1, drag: 1.5 }); } }
}
let prize = null;
function reveal() { won = prize; machine.group.visible = false; rig.visible = room.below.visible = true; putCar(save.car); setShine(room.shine); for (const b of car.beams) b.visible = false; room.mirror(car); angle = 0.62; if (won.kind === 'flame') flare = 2.5; const big = won.kind === 'car'; steps.was = null; Sound.play('smash', { gain: 0.6 }); Sound.play('prize', { k: big ? 1 : 0 }); if (big) Sound.play('roar', { k: 1 }); Sound.buzz([60, 40, 120]); flash2('#fff'); for (let i = 0; i < 70; i++) { const c = hue.set(GUMS[i % 6]), a = Math.random() * 6.3, v = 3 + Math.random() * 6; fx.add(6, 0, 1, 1.5, { life: 0.9 + Math.random() * 0.5, s: 0.45, r: c.r, gg: c.g, b: c.b, vx: Math.cos(a) * v, vz: Math.sin(a) * v * 0.6, vy: 1 + Math.random() * 5, drag: 1.2 }); } labels(); slot(); }
const flash2 = c => { const f = $('burst'); f.style.background = c; f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); };
function bench(top) {
  const { kind, id } = chosen, none = id === undefined, it = none ? kind === 'car' ? spec(save.car) : kind === 'kit' ? { name: 'Your own mix', says: 'Tap a kit to change it all at once' } : kind === 'plate' ? { name: 'Number plate', says: save.plate ? 'On every car you drive' : 'Write your own, for every car' } : { name: 'Metal paint', says: 'Tap one to try it on' } : stock(kind).find(p => p.id === id), cost = none ? 0 : Shop.price(save, kind, id), lack = cost - save.coins, lv = kind === 'power' ? save.power[id] || 0 : 0, c = spec(none ? save.car : id);
  $('item').firstChild.textContent = it.name; $('item').lastChild.textContent = (cost && kind !== 'car' && kind !== 'power' ? 'Trying it on. ' : '') + (it.says || (it.metal ? 'Metal paint, for every car' : kind === 'flame' ? 'The colour of your nitro' : kind === 'windows' ? 'Film for every window' : kind === 'stance' ? 'How high the car sits' : 'Fits every car'));
  // Each bar has a mark for what you drive now: green past the mark is better, red short of it is worse. The engine counts for every car, so it is in the bars too.
  const bar = (n, v, was) => { const a = clamp(was, 0.06, 1), b = clamp(v, 0.06, 1), d = b - a; return `<li class="${Math.abs(d) < 0.01 ? '' : d > 0 ? 'more' : 'less'}"><span>${n}</span><i style="--a:${Math.min(a, b)};--b:${Math.max(a, b)};--w:${a}" role="img" aria-label="${Math.round(b * 100)} of 100${Math.abs(d) < 0.01 ? '' : d > 0 ? ', better than now' : ', worse than now'}"></i></li>`; };
  const E = save.power.engine || 0, quick = (q, e) => (q.speed * (1 + e * 0.04) - 0.85) / 0.52, launch = (q, e) => (q.pull * (1 + e * 0.12) - 0.8) / 1.22, mine = spec(save.car), up = Math.min(3, lv + 1), GAIN = { tyres: 'Grip', tank: 'Burn', bumper: 'Guard', magnet: 'Reach' };
  $('stats').innerHTML = kind === 'car' ? bar('Speed', quick(c, E), quick(mine, E)) + bar('Launch', launch(c, E), launch(mine, E)) : kind !== 'power' ? '' : id === 'engine' ? bar('Speed', quick(mine, up), quick(mine, lv)) + bar('Launch', launch(mine, up), launch(mine, lv)) : bar(GAIN[id], (up + 1) / 4, (lv + 1) / 4); $('bank').textContent = $('bank2').textContent = coins(save.coins);
  const d = $('deal'); d.innerHTML = cost ? lack > 0 ? `<b>${gold(cost)}</b><small>${coins(lack)} more to go</small>` : `<b>Buy ${gold(cost)}</b>` : kind === 'power' ? '<b>Fully fitted</b>' : '<b>Drive</b>'; d.disabled = lack > 0 || kind === 'power' && !cost; d.classList.toggle('short', d.disabled); d.classList.toggle('buy', cost > 0 && lack <= 0); d.style.setProperty('--saved', lack > 0 ? save.coins / cost : 0);
  if (kind === 'plate') { const mine = plateText(save.plate).trim(); $('strip').innerHTML = `<div id="tag"><button type="button" class="plate on" data-tag="write" aria-label="Your plate says ${mine || car.ownPlate}. Change it"><span style="--n:${(mine || car.ownPlate).length}">${mine || car.ownPlate}</span></button><button type="button" class="pill" data-tag="write"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4.500L16 4.500 19.500 8 8.500 19zM13.500 7l3.500 3.500" class="ln"/></svg>${mine ? 'Change' : 'Write my own'}</button>${mine ? '<button type="button" class="pill plain" data-tag="own">Remove</button>' : ''}</div>`; return; }
  const strip = $('strip'), at = strip.scrollLeft, down = strip.scrollTop; strip.innerHTML = [kind].map(k => onShelf().map(p => {
    const on = k === kind && p.id === id, mine = Shop.has(save, k, p.id), n = save.power[p.id] || 0, now = k !== 'power' && worn(k) === p.id, price = Shop.price(save, k, p.id);
    const pic = icon(k, p);
    return `<button type="button" data-kind="${k}" data-id="${p.id}" class="${on ? 'on ' : ''}${now ? 'worn ' : ''}${k}" aria-pressed="${on}">${pic}<span>${p.name}</span>${k === 'power' ? `<em class="pips">${[0, 1, 2].map(i => `<i class="${i < n ? 'full' : ''}"></i>`).join('')}</em><em class="${price > save.coins ? 'dear' : ''}">${price ? gold(price) : 'Full'}</em>` : mine ? `<em>${now ? 'On' : 'Yours'}</em>` : `<em class="${price > save.coins ? 'dear' : ''}">${gold(price)}</em>`}</button>`;
  }).join('')).join('') || `<p>${sub === 'afford' ? 'Save a few more coins for the next car' : 'None of these yet'}</p>`; const el = strip.querySelector('.on'); if (top && el) { strip.scrollLeft = el.offsetLeft - strip.offsetLeft - (strip.clientWidth - el.offsetWidth) / 2; strip.scrollTop = el.offsetTop - strip.offsetTop - (strip.clientHeight - el.offsetHeight) / 2; } else { strip.scrollLeft = top ? 0 : at; strip.scrollTop = top ? 0 : down; }
}
// Pictures of the parts: a car from the side, with the part itself in gold.
const SHAPE = '<path class="car" d="M3 20v-6c0-2 1-3 4-3l8-1 7-5c2-1 4-1 7-1h6c4 0 6 1 9 4l4 3c7 1 10 2 10 6v3z"/><circle class="tyre" cx="15" cy="21" r="4.500"/><circle class="tyre" cx="46" cy="21" r="4.500"/>', BITS = {
  lip: '<path d="M51 20h8.500v2H51z"/>', splitter: '<path d="M50 20h11v2.500H50zM55 14h4v5h-4z"/>', lamps: '<circle cx="57" cy="12" r="2.600"/><circle cx="57" cy="17.500" r="2.600"/>', bar: '<path d="M57 8h2.500v14H57zM53 13h5v2h-5zM53 18h5v2h-5z"/>', skirts: '<path d="M20 19.500h21v3H20z"/>', wide: '<path d="M8.500 21a6.500 6.500 0 0 1 13 0h-2.300a4.200 4.200 0 0 0-8.400 0zM39.500 21a6.500 6.500 0 0 1 13 0h-2.300a4.200 4.200 0 0 0-8.400 0z"/>', flaps: '<path d="M8 19h2v7H8zM39 19h2v7h-2z"/>', vents: '<path d="M46 10l3-1.500 1 2-3 1.500zM50 11l3-1.500 1 2-3 1.500z"/>', scoop: '<path d="M43 11l8-4 1.500 4.500z"/>', blower: '<path d="M44 7h8v4h-8zM45 2h7v4h-7z"/>', duck: '<path d="M1 9l8 1v2H3z"/>', gt: '<path d="M0 4h12v2.200H0zM4.500 6h2v5.500h-2z"/>', twin: '<path d="M0 0h12v2H0zM0 5h12v2H0zM4.500 2h2v9.500h-2zM0 0h1.500v7H0z"/>', diffuser: '<path d="M0 19h10v1.800L2 23z"/>', quad: '<path d="M0 17h5v2H0zM0 20.500h5v2H0z"/>', sidepipes: '<path d="M20 21h21v2.500H20zM36 16h1.500l1.500 5h-2zM32 16h1.500l1.500 5h-2z"/>', low: '<path d="M30 9l5-6h-3.500V-2h-3v5H25z"/>', slam: '<path d="M22 9l5-6h-3.500V-2h-3v5H17zM38 9l5-6h-3.500V-2h-3v5H33z"/>', high: '<path d="M30-2l5 6h-3.500v5h-3V4H25z"/>' };
function icon(k, p) {
  if (k === 'car') return `<img src="pics/cars/${p.id}.webp" alt="" width="120" height="65" draggable="false">`; const small = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`; if (k === 'power') return small(PARTS[p.id]); if (k === 'sticker') return small(STICK[p.id]); if (k === 'glow' && !p.id) return small(STICK['']);
  if (k === 'kit' || k === 'stance' || Shop.BODY.includes(k)) return `<svg class="part" viewBox="-2 -3 65 31" aria-hidden="true">${SHAPE}${(k === 'kit' ? Object.values(p.set) : [p.id]).map(q => BITS[q] || '').join('')}</svg>`; return `<i class="dot ${k}${p.metal ? ' metal' : ''}" style="--c:${k === 'brake' && !p.id ? '#8b8f98' : swatch(p)}"></i>`;
}
const PARTS = { engine: '<path d="M7 6h7v2h2l2 3h3v7h-3l-2 2H8l-2-3H4v3H2v-9h2v3h2V9h1z"/>', tyres: '<path fill-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 5a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>', tank: '<path d="M9 2h6v2h-2v2c3 0 4 2 4 4v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V10c0-2 1-4 4-4V4H9zm3 8c-2 2-3 3-3 5a3 3 0 0 0 6 0c0-2-1-2-1.500-3.200-.5.7-1 .7-1.500-1.800z" fill-rule="evenodd"/>', bumper: '<path d="M12 2 4 5v6c0 5 3 9 8 11 5-2 8-6 8-11V5z"/>', magnet: '<path d="M4 3h5v9a3 3 0 0 0 6 0V3h5v9a8 8 0 0 1-16 0zm0 5h5M15 8h5" fill-rule="evenodd"/>' };
const STICK = { '': '<path d="M5 5l14 14M19 5L5 19" class="ln"/>', stripes: '<path d="M7 3h3v18H7zM14 3h3v18h-3z"/>', number: '<path d="M6 4h12v3l-6 13H8l6-12H6z"/>', checks: '<path d="M3 3h6v6H3zM15 3h6v6h-6zM9 9h6v6H9zM3 15h6v6H3zM15 15h6v6h-6z"/>', bolt: '<path d="M14 2 5 13h6l-2 9 10-12h-6z"/>', flames: '<path d="M3 20c0-6 5-5 5-12 3 2 4 4 4 7 1-2 2-4 1-8 5 3 8 7 8 13z"/>', split: '<path fill-rule="evenodd" d="M3 4h18v16H3zm2 9v5h14v-5z"/>' };
let cut = null, tilt = 0;
function showroom(dt) {
  if (paying) { paying.t -= dt; $('bank2').textContent = coins(Math.round(save.coins + (paying.from - save.coins) * Math.max(0, paying.t / 0.7) ** 2)); if (paying.t <= 0) paying = null; }
  rollIn = Math.max(0, rollIn - dt * 1.7); const e = rollIn ** 3, off = -e * 13, tall = wide < 0.8; if (off2) off2 += dt; const ahead = !off2 ? 0 : cutting ? off2 * 0.55 + 34 * Math.max(0, off2 - Cuts.OUT_LONG + Cuts.SNAP) ** 2 : 26 * off2 * off2 + 3 * off2; car.position.set(off + ahead, 0, 0); car.lean = 0; car.rotation.set(0, 0, off2 ? Math.min(0.035, off2 * 0.2) : 0); car.turn(off + ahead - lastOff, [0.18, 0.18]); lastOff = off + ahead; car.live(dt, rollIn * 9, rollIn > 0 && rollIn < 0.5, true); car.visible = true;
  const slotting = machine.group.visible; if (slotting) angle += (Math.sin(room.t * 0.5) * 0.16 * machine.sway - angle) * (1 - Math.exp(-dt * 6)); else if (spinning) { if (Math.abs(turnV) > 0.05) aim = 'free'; } else {
    const v = VIEWS[aim]; if (v && (!there || v[3] || aim === 'stance' || aim === 'sticker')) { const far = Math.atan2(Math.sin(v[0] - angle), Math.cos(v[0] - angle)) + (there ? Math.sin(room.t * 0.6) * 0.07 : 0); angle += far * (1 - Math.exp(-dt * 4.5)); if (Math.abs(far) < 0.05) there = true; } else { turnV *= Math.exp(-dt * 2.4); angle += (turnV + 0.12) * dt; }
  }
  const v = VIEWS[aim] || VIEWS.car, soft = 1 - Math.exp(-dt * 4.5), w = innerWidth, h = innerHeight; goal.set(0, -0.15, 0); if (v[3] && rollIn < 0.2) goal.set(...car.spots[v[3]]); shot.at.lerp(goal, soft); shot.d += (v[1] - shot.d) * soft; shot.up += (v[2] - shot.up) * soft; const d = slotting ? cut ? cut[1] : 9.4 : shot.d * (tall ? 8.4 : 6.6);
  camera.up.set(0, 1, 0); camera.fov = tall ? 50 : 40; if (slotting) { const s = machine.shot(tall); if (!cut) cut = [...s]; else for (let i = 0; i < 3; i++) cut[i] += (s[i] - cut[i]) * (1 - Math.exp(-dt * 5)); } else cut = null; look.copy(shot.at); camera.position.set(look.x + Math.sin(angle) * d, Math.max(-0.5, look.y + shot.up), look.z + Math.cos(angle) * d); if (slotting) { camera.position.set(Math.sin(angle) * cut[1], cut[2], Math.cos(angle) * cut[1]); look.set(0, cut[0], 0); } camera.lookAt(look);
  if (Math.abs(tilt) > 0.001) camera.rotateZ(tilt); tilt = CALM.matches ? 0 : tilt * Math.exp(-dt * 5);
  if (off2 && cutting) { const [p, l, wideness] = Cuts.leaving(off2), x = Math.min(off2, Cuts.OUT_LONG) * 0.55, far = tall ? 1.7 : 1; camera.position.set(x + p[0] * far, p[1] * Math.min(far, p[1] > 3 ? 1.25 : 9), p[2] * far); camera.lookAt(l ? look.set(x + l[0], l[1], l[2]) : look.set(x + p[0] * far, -0.2, 0)); camera.fov = wideness; }
  if (wide > 1.2) camera.setViewOffset(w, h, w * 0.2, 0, w, h); else camera.setViewOffset(w, h, 0, h * 0.2, w, h); camera.updateProjectionMatrix();
  dots(slotting || rollIn > 0.02 || !!off2);
  world.sun.target.position.set(0, 0, 0); world.sun.position.set(6, 14, 9); room.update(dt, car, rollIn); for (const e of machine.update(dt)) heard(e); if (machine.busy) steps(); post.rush = 0; strips.mesh.visible = wind.mesh.visible = world.weather.mesh.visible = false;
  if ((flare -= dt) > 0 && rollIn < 0.05) for (const z of [-0.36, 0.36]) blaze({ x: -Math.max(1.9, car.tail), y: -0.28, z }, -6, 0, 0, 0.3); fx.update(dt); Sound.tidy(dt);
}
// The dots on the car: tap one to change that part. Only the ones you could touch from here are shown.
function dots(off) {
  const box = $('pins'), show = !off && (shelf === 'body' || shelf === 'wheels'); box.hidden = !show; if (!show) return; box.classList.toggle('names', sub === 'kit'); camera.updateMatrixWorld(); const b = $('bench').getBoundingClientRect(), side = wide > 1.2;
  for (const el of box.children) { const k = el.dataset.pin; goal.set(...car.spots[k]); const n = DOTS[k], c = camera.position, see = (c.x - goal.x) * n[0] + (c.y - goal.y) * n[1] + (c.z - goal.z) * n[2] > 0.25 * c.distanceTo(goal) || n[1] > 0; goal.project(camera); const x = (goal.x + 1) / 2 * innerWidth, y = (1 - goal.y) / 2 * innerHeight, ok = see && goal.z < 1 && x > 24 && y > 70 && (side ? x < b.left - 10 : x < innerWidth - 24 && y < b.top - 4); el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; el.classList.toggle('away', !ok); el.classList.toggle('on', k === sub); el.tabIndex = -1; }
}
$('pins').addEventListener('click', e => { const k = e.target.closest('button')?.dataset.pin; if (!k) return; Sound.unlock(); Sound.play('tap'); open(k === 'wheels' ? 'wheels' : 'body', k); });
$('subs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; Sound.unlock(); Sound.play('tap'); open(shelf, b.dataset.sub); });
$('garage').addEventListener('pointerdown', e => { if (e.target.closest('button,#bench,#plater')) return; spinning = { id: e.pointerId, x: e.clientX, t: performance.now(), from: [e.clientX, e.clientY] }; turnV = 0; poke(); });
addEventListener('pointermove', e => { if (spinning?.id !== e.pointerId) return; if (machine?.group.visible && machine.busy) { const [x, y] = spinning.from; if (Math.hypot(e.clientX - x, e.clientY - y) > 70) { spinning.from = [e.clientX, e.clientY]; machine.tap(); } return; } const now = performance.now(), dx = (e.clientX - spinning.x) / innerWidth * -5; angle += dx; turnV = clamp(dx / Math.max(0.008, (now - spinning.t) / 1000), -5, 5); spinning.x = e.clientX; spinning.t = now; }); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (spinning?.id === e.pointerId) spinning = null; });
// Writing a number plate: every letter goes on the car as you type it, and is kept once you say Done.
function letter(text) { if (car.letter(text)) room.mirror(car); else dress({}); }
function plating() { aimAt('plate'); Plater.write(save.plate || '', car.ownPlate, { change(text) { aimAt('plate'); letter(text); }, click() { Sound.unlock(); Sound.play('tap'); }, done(text) { if (text === null) letter(save.plate); else { const fresh = text !== (save.plate || ''); save.plate = text; store(); letter(text); if (fresh) { Sound.play('gun', { k: 0.9 }); Sound.buzz([30, 30, 60]); } } bench(true); if (desk.on) Pilot.focus($('strip').querySelector('.pill')); } }); if (desk.on) document.activeElement?.blur?.(); }
$('strip').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; Sound.unlock(); Sound.play('tap'); if (b.dataset.tag === 'write') return plating(); if (b.dataset.tag === 'own') { save.plate = ''; store(); letter(''); return bench(true); } pickItem(b.dataset.kind, b.dataset.id); }); $('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; Sound.unlock(); Sound.play('tap'); open(b.dataset.tab); });

// A phone call, the camera or another app can silence the page, and only a touch may wake it: so every touch does.
for (const t of ['pointerup', 'keydown']) addEventListener(t, () => Sound.unlock(), true);
const OWN = new Set(['deal', 'prev', 'next', 'share', 'pause', 'duel']), tap = (id, f) => $(id).addEventListener('click', () => { Sound.unlock(); if (!OWN.has(id)) Sound.play('tap'); f(); });     // every button clicks, but for those with a sound of their own
tap('share', share); tap('dareOff', () => { delete save.dare; store(); labels(); }); tap('prev', () => browse(-1)); tap('next', () => browse(1)); tap('easy', () => Cuts.wipe(() => begin(true))); tap('hard', () => Cuts.wipe(() => begin(false))); tap('today', () => Cuts.wipe(() => begin(false, false, roadNo()))); tap('pause', pause); tap('resume', resume); tap('duel', () => Duel.open()); tap('finish', () => D.live ? Cuts.wipe(() => { bank(); Duel.leave(); home(); }) : tutor ? Cuts.wipe(() => { bank(); home(); }) : finish()); tap('again', () => Cuts.wipe(() => begin(sim.easy, true, sim.day))); for (const id of ['toGarage', 'goGarage']) tap(id, () => Cuts.wipe(garage)); tap('leaveGarage', () => Plater.writing() ? Plater.stop(false) : driveOut()); tap('deal', () => { if (performance.now() - boughtAt < 700) return; const { kind, id } = chosen;     // a double tap on Buy must not buy the next level, or drive off
 if (kind === 'machine') return crank(); if (id === undefined || !Shop.price(save, kind, id)) return driveOut(true); const had = save.coins; if (!Shop.buy(save, kind, id, save.car)) return; store(); pickItem(kind, id); labels(); celebrate(kind, id, had); }); tap('goLesson', () => Cuts.wipe(learn)); tap('skip', () => Cuts.wipe(() => { save.learned ||= 1; store(); bank(); home(); })); tap('toDrive', () => Cuts.wipe(() => begin(true))); tap('toMachine', () => Cuts.wipe(() => { shelf = 'machine'; garage(); })); // Settings lie over the front screen, or over a paused drive, and Back goes to whichever it was.
let setFrom = 'home'; const settings = from => { setFrom = from; $('settings').classList.toggle('mid', from === 'paused'); show('settings'); $('knobs').scrollTop = 0; labels(); if (from === 'paused') Sound.hush(0); else Sound.band(5); }; tap('goSettings', () => settings('home')); tap('pauseSettings', () => settings('paused'));
const closeSettings = () => { show(setFrom); if (setFrom === 'paused') Sound.hush(1); else Sound.band(5); labels(); }; tap('closeSettings', closeSettings);
tap('restart', () => Cuts.wipe(() => { const { easy, day } = sim; finish(); begin(easy, true, day); })); tap('overHome', () => Cuts.wipe(home)); tap('overNew', () => { const id = $('overNew').dataset.car; Cuts.wipe(() => { shelf = 'car'; sub = 'all'; garage(); pickItem('car', id); const el = $('strip').querySelector('.on'); if (el) Pilot.focus(el); }); });
const pick = (id, f) => $(id).addEventListener('click', e => { const v = e.target.closest('button')?.dataset.v; if (!v) return; Sound.unlock(); Sound.play('tap'); f(v); store(); labels(); });
pick('tunes', v => { save.tunes = v; Sound.taste(v); }); tap('shaking', () => { save.shake = !save.shake; Sound.setStill(!save.shake); store(); labels(); Sound.buzz(40); }); tap('calming', () => { save.calm = !save.calm; store(); labels(); }); tap('gentling', () => { save.gentle = !save.gentle; store(); soften(); labels(); }); tap('fullscreen', Pilot.fill); tap('ghosting', () => { save.ghost = save.ghost === false; store(); labels(); }); tap('speeding', () => { save.meter = !save.meter; meter.set(save.meter); store(); labels(); }); pick('look', v => { if (v === save.look) return; save.look = v; if (v === 'auto') { pace = new Pace(); save.pace = null; } store(); choose(); putCar(save.car); if (envNow) setShine(envNow); });
for (const k of ['music', 'engine', 'effects']) $('vol-' + k).addEventListener('input', e => { save.vol[k] = e.target.value / 100; Sound.volumes(save.vol); store(); loud(k); });
// Let go of a slider and you hear what it is set to. The music is playing already.
for (const [k, say] of [['engine', () => Sound.play('roar', { k: 0.8 })], ['effects', () => Sound.play('land', { k: 1.2, surface: 'tar' })]]) $('vol-' + k).addEventListener('change', say);
Pilot.start(() => { if (screen === 'play') { lesson(); if (tutor) tell(); } });
window.pfBack = { deep: () => screen !== 'home' && screen !== 'load', go: () => Cuts.busy() ? void 0 : ({ play: () => sim.over ? finish() : pause(), paused: resume, over: () => Cuts.wipe(home), learned: () => Cuts.wipe(home), pair: () => { Duel.leave(); home(); }, lobby: () => { Duel.leave(); home(); }, result: () => { Duel.leave(); home(); }, settings: closeSettings, garage: () => Plater.writing() ? Plater.stop(false) : driveOut() }[screen] || home)() };
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); addEventListener('pagehide', bank);

// ---- one finger: down is go, sliding steers. Where it touches does not matter.
let finger = null; const across = () => Math.min(innerWidth, 520) * 0.62;
const fire = () => { if (screen === 'play' && !film?.held) input.boost = true; }; $('nitro').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fire(); });
$('play').addEventListener('pointerdown', e => { if (e.target.closest('button')) return; Sound.unlock(); if (hurry() || e.button === 2) return; if (finger) return fire();     // a second finger, anywhere
  try { $('play').setPointerCapture(e.pointerId); } catch { /* it has gone */ } finger = { id: e.pointerId, x: e.clientX, from: sim.x }; input.go = true; input.tx = sim.x; if (teach === 1) { teach = 2; lesson(); } });
$('play').addEventListener('pointermove', e => { if (!finger || e.pointerId !== finger.id) return; const reach = HALF - 1.1; let want = finger.from + (e.clientX - finger.x) / across() * reach * 2; if (Math.abs(want) > reach) { finger.from += Math.sign(want) * reach - want; want = Math.sign(want) * reach; } input.tx = want; if (teach === 2 && Math.abs(e.clientX - finger.x) > 40) { teach = 0; setTimeout(lesson, 900); } });
// A new tap once the car is wrecked goes straight to the end.
function hurry() { if (!sim.over || D.live || sim.overT < 0.6 || !(overIn > 0)) return false; overIn = 0.001; slow = 0; return true; }
const lift = e => { if (finger && e.pointerId === finger.id) { finger = null; input.go = false; } }; $('play').addEventListener('pointerup', lift); $('play').addEventListener('pointercancel', lift); addEventListener('contextmenu', e => e.preventDefault());

// A mouse is a finger too, and its right button is the nitro.
$('play').addEventListener('mousedown', e => { if (e.button === 2) fire(); });
// ---- keys: up is go, left and right steer, space is nitro. By where a key sits, so W A S D works on every layout. pilot.js has the menus.
const keys = new Set(), any = (...k) => k.some(x => keys.has(x)), NITRO = ['Space', 'KeyN', 'KeyX'];
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || screen === 'load') return; const typing = e.target.tagName === 'TEXTAREA'; if (Plater.key(e)) return;
  if (e.code === 'KeyF' && !typing) { if (!e.repeat) Pilot.fill(); return; }
  if (e.code === 'Escape') { if (!e.repeat && window.pfBack.deep()) { e.preventDefault(); window.pfBack.go(); } return; }
  if (screen !== 'play') { if (screen === 'paused' && e.code === 'KeyP' && !e.repeat) return resume(); Sound.unlock(); Pilot.menu(e, browse); return; }
  if (e.code === 'Enter' && document.activeElement?.closest?.('#play button')) return; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (e.repeat) return; if (e.code === 'KeyP') return pause();
  document.body.classList.add('unseen'); Sound.unlock(); if (hurry()) return; if (NITRO.includes(e.code)) fire(); keys.add(e.code);
});
addEventListener('keyup', e => { if (screen === 'play' && e.code === 'Space') e.preventDefault(); keys.delete(e.code); });
addEventListener('blur', () => { keys.clear(); finger = null; input.go = false; if (desk.on && !D.live) pause(); });
document.addEventListener('fullscreenchange', () => { labels(); if (!document.fullscreenElement && !D.live) pause(); });
function byKeys(dt) { const side = (any('ArrowRight', 'KeyD') ? 1 : 0) - (any('ArrowLeft', 'KeyA') ? 1 : 0); if (!finger) input.go = any('ArrowUp', 'KeyW'); if (side) input.tx = clamp(sim.x + side * 3.4, -HALF + 1.1, HALF - 1.1); else if (sideWas) input.tx = sim.x; sideWas = side; if (input.go && teach) { teach = 0; lesson(); } void dt; } let sideWas = 0;
function lesson() { const el = $('teach'); el.classList.toggle('on', !!teach && screen === 'play'); el.classList.toggle('slide', teach === 2); el.lastChild.textContent = desk.on ? 'Hold the up arrow to go' : teach === 2 ? 'Slide to steer' : 'Hold anywhere to go'; }

// ---- words and numbers on the screen
const shout = (s, colour) => Words.shout(s, colour, wide), pop = Words.pop;
const flash = c => { const f = $('flash'); f.style.background = c; f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); };
const POINT = (i, r) => { const a = i * Math.PI / 5 - Math.PI / 2; return `${(12 + Math.cos(a) * r).toFixed(2)} ${(12.6 + Math.sin(a) * r).toFixed(2)}`; }, tips = [0, 1, 2, 3, 4], IN = 5.1, OUT = 10.6;
$('stars').innerHTML = '<svg width="0" height="0" style="position:absolute"><linearGradient id="gilt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6b8"/><stop offset=".45" stop-color="#ffd21f"/><stop offset="1" stop-color="#ff9500"/></linearGradient></svg>' + tips.map(i => `<svg class="star" style="--n:${2 - i}" viewBox="0 0 24 24"><path class="rim" d="M${tips.map(j => POINT(j * 2, OUT) + 'L' + POINT(j * 2 + 1, IN)).join('L')}Z"/><path class="body" d="M${tips.map(j => POINT(j * 2, OUT) + 'L' + POINT(j * 2 + 1, IN)).join('L')}Z"/><path class="cut" d="${tips.map(j => `M12 12.6L${POINT(j * 2, OUT)}L${POINT(j * 2 + 1, IN)}Z`).join('')}"/></svg>`).join('');
const starEls = [...$('stars').querySelectorAll('.star')], again = (el, c) => { el.classList.remove(c); void el.getBoundingClientRect(); el.classList.add(c); };
// The car radio finds a new station at every place.
const STATIONS = { 'Gallop': [87.6, 'Horseshoe FM'], 'Overdrive': [104.4, 'Redline Radio'], 'Wrecking ball': [91.1, 'Rubble FM'], 'Sunburn': [99.9, 'Factor Zero'], 'Frostbite': [88.8, 'Icicle Radio'], 'Hellhound': [106.6, 'Bad Dog FM'], 'Mind the gap': [95.8, 'Big Smoke FM'], 'Sugar rush': [100.7, 'Sticky Radio'], 'Lantern run': [84.7, 'Lantern FM'], 'Night bus': [93.4, 'Top Deck FM'], 'Rooftop': [97.2, 'Skyline Radio'], 'Warehouse': [101.5, 'Unit 9'], 'First light': [90.3, 'Sunrise FM'] };
let seekT = 0, seeking = null; Sound.onTune((name, secs) => { if (screen !== 'play' || tutor || D.live) return; seeking = { name, left: secs, tick: 0 }; const el = $('radio'); el.lastChild.lastChild.textContent = 'Finding a station'; el.lastChild.firstChild.textContent = ''; el.classList.remove('on', 'set'); void el.offsetWidth; el.classList.add('on'); seekT = 4.2 + secs; el.firstChild.style.setProperty('--f', 87 + Math.random() * 20); });
function radio(dt) {
  if (seekT <= 0) return; const el = $('radio'), [f, station] = STATIONS[seeking.name] || [100, seeking.name], say = (a, b) => { el.lastChild.firstChild.textContent = a; el.lastChild.lastChild.textContent = b; };
  if (!el.classList.contains('set')) { if ((seeking.left -= dt) <= 0) { el.classList.add('set'); el.firstChild.style.setProperty('--f', f); say(f.toFixed(1), `${station} · ${seeking.name}`); } else if ((seeking.tick -= dt) <= 0) { seeking.tick = 0.09; const g = 87 + Math.random() * 20; el.firstChild.style.setProperty('--f', g); say(g.toFixed(1), 'Finding a station'); } }
  if ((seekT -= dt) <= 0) el.classList.remove('on');
}
function hud(now) {
  const far = Math.max(0, Math.floor(sim.s - 12)); if (far !== shown.far) $('far').firstChild.textContent = coins(shown.far = far); if (shown.gear !== sim.gear || now) { $('gear').textContent = sim.gear + 1; $('dial').classList.toggle('gold', sim.gear >= GOLD); if (!now) { const g = $('dial'); g.classList.remove('bump'); void g.offsetWidth; g.classList.add('bump'); } shown.gear = sim.gear; }
  const mph = Math.round(sim.v * MPH); if (mph !== shown.mph) { $('mph').textContent = shown.mph = mph; const k = Math.min(1, mph / 240); $('sweep').style.strokeDasharray = `${k * 75} 100`; $('needle').style.transform = `rotate(${-135 + k * 270}deg)`; }
  const m = sim.gear >= sim.tops ? 100 : Math.round(sim.meter / NEED[sim.gear] * 100); if (m !== shown.meter) $('ring').style.strokeDasharray = `${shown.meter = m} 100`; if (shown.hits !== sim.hits || now) { [...$('hits').children].forEach((el, i) => el.classList.toggle('gone', i >= HITS - sim.hits)); shown.hits = sim.hits; }
  const burn = sim.power.turbo > 0; if (shown.tank !== sim.tank || shown.burn !== burn || now) { shown.tank = sim.tank; shown.burn = burn; const n = $('nitro'); n.classList.toggle('on', sim.tank > 0 || burn); n.classList.toggle('burn', burn); [...n.querySelectorAll('i')].forEach((el, i) => el.classList.toggle('full', i < sim.tank)); }
  if (shown.stars !== sim.stars || now) { const was = shown.stars || 0; shown.stars = sim.stars; $('stars').classList.toggle('on', sim.stars > 0); starEls.forEach((el, i) => { el.classList.toggle('lit', i < sim.stars); el.classList.remove('come', 'go'); if (!now && i >= was && i < sim.stars) again(el, 'come'); if (!now && i < was && i >= sim.stars) again(el, 'go'); }); $('stars').setAttribute('aria-label', `${sim.stars} wanted stars`); if (now) { seekT = 0; $('radio').classList.remove('on'); $('cops').classList.remove('on'); } }
  chainHud(now); const going = sim.fading; if (going !== shown.going || now) { shown.going = going; starEls.forEach((el, i) => el.classList.toggle('going', going && i === sim.stars - 1)); }
  if (shown.coins !== sim.coins || now) { shown.coins = sim.coins; $('purse').lastChild.textContent = coins(sim.coins); } if (purseT > 0 !== shown.purse || now) $('purse').classList.toggle('on', shown.purse = purseT > 0);
  for (const k of ['metal', 'magnet']) { const left = sim.power[k] || 0; let el = shown['p' + k]; if (left > 0 && !el) { el = shown['p' + k] = document.createElement('span'); const c = document.createElement('canvas'); c.width = c.height = 144; const g = c.getContext('2d'); g.fillStyle = POWER[k]; g.fillRect(0, 0, 144, 144); g.translate(72, 72); g.scale(0.62, 0.62); ICONS[k](g); el.append(c); $('powers').append(el); } if (el) { if (left > 0) el.style.setProperty('--p', left / POWERS[k] * 100 + '%'); else { el.remove(); shown['p' + k] = null; } } }
}

// The multiplier, with the time it has left.
function chainHud(now) {
  const c = sim.chain, el = $('chain'), on = c.n > 0; if (now || on !== shown.chain) { shown.chain = on; el.classList.toggle('on', on); if (now) el.classList.remove('up', 'lost', 'paid'); } if (!on) return;
  if (c.x !== shown.x || now) { shown.x = c.x; el.firstChild.textContent = '×' + c.x; el.dataset.hot = c.x < 3 ? 0 : c.x < 5 ? 1 : c.x < 8 ? 2 : 3; } if (c.pot !== shown.pot || now) { shown.pot = c.pot; el.children[1].textContent = `+${c.pot * c.x}`; }
  const k = clamp(c.left / sim.hold, 0, 1); el.lastChild.firstChild.style.transform = `scaleX(${k.toFixed(3)})`; el.classList.toggle('late', k < 0.3);
}

// ---- what each event looks and sounds like
const at = new T.Matrix4(), v3 = new T.Vector3(), dir = new T.Vector3(); const spot = (s, x, h = 0.8) => { world.place(sim.road, s, x, h, at); return v3.setFromMatrixPosition(at); };
const NAME = { metal: 'Full metal!', magnet: 'Magnet!', chord: 'Power chord!', fix: 'Fixed!' }, UPS = ['', 'Second!', 'Third!', 'Fourth!', 'Fifth!', 'Top gear!', 'Gold gear!', 'Eighth!', 'Ninth!', 'Flat out!'];
// Words that explain something come up the first few times in your life, and after that its look and its sound are enough. The road is for looking at.
const hint = (key, say, n = 2) => { const seen = save.told ||= {}; if ((seen[key] || 0) >= n) return; seen[key] = (seen[key] || 0) + 1; say(); };
const DO = {
  gear(e) { if (e.first) shout(UPS[e.gear], '#ffc21a'); if (e.pay) { purseT = 3; confetti(spot(sim.s + 10, 0, 2), '#ffc21a', 40); Sound.play('level'); } Sound.play('roar', { k: 0.6 + e.gear * 0.1 }); Sound.buzz([30, 30, 60]); kick = 1; },
  power(e) { hint('power ' + e.p, () => shout(NAME[e.p], { metal: '#e6edf7', magnet: '#6fa0ff', chord: '#ffd21f', fix: '#5ff08a' }[e.p]), 3); Sound.buzz(60); const p = spot(e.s, e.x, 1.6); fx.add(4, p.x, p.y, p.z, { life: 0.2, s: 5, grow: 12 }); if (e.p === 'chord') { flash('#ffe27a'); Sound.play('chord'); kick = 1.4; } else if (e.p === 'metal') { Sound.play('growl'); Sound.play('roar', { k: 1.2 }); flash('#ffffff'); } else Sound.play(e.p === 'fix' ? 'gun' : 'charge'); if (e.p === 'fix') putCar(carId), envNow && setShine(envNow); },
  end(e) { if (e.p === 'turbo' || e.p === 'metal') Sound.play('spent'); },
  smash(e) { const p = spot(e.s, e.x), k = e.kind === 'barrel' ? 1 : e.kind === 'tanker' ? 1.7 : BIG.has(e.kind) ? 1.1 : ['car', 'van', 'cop'].includes(e.kind) ? 0.7 : 0.35; if (e.kind === 'ball') { confetti(p, GUMS[e.look % 6]); Sound.play('boing'); Sound.play('smash', { gain: 0.8 }); fx.shake = Math.min(1, fx.shake + 0.4); purseT = 2.5; } else if (e.kind === 'giant') { fx.explode(p.x, p.y + 1.5, p.z, 2); Sound.play('boom', { k: 1.6 }); Sound.play('crunch'); slow = 0.5; } else if (['rock', 'roller', 'block', 'tree', 'heap'].includes(e.kind)) { fx.dust(p.x, p.y, p.z, 10, { size: 1.6 }); fx.sparks(p.x, p.y, p.z, 10, 9); Sound.play('smash'); } else { fx.explode(p.x, p.y, p.z, k); fx.shake = Math.min(fx.shake, e.kind === 'tanker' ? 1.1 : 0.7); Sound.play('boom', { k, gain: 0.5 + k * 0.35 }); Sound.play('crunch', { gain: 0.7 }); } Sound.buzz(35); },
  knock(e) { const p = spot(e.s, e.x); fx.sparks(p.x, p.y, p.z, 8, 8); if (e.kind === 'barrel') { fx.explode(p.x, p.y, p.z, 0.8); Sound.play('boom', { k: 0.6, gain: 0.7 }); } else Sound.play(e.kind === 'cone' ? 'bump' : 'crunch', { gain: 0.6 }); },
  crash(e) { const p = spot(e.s, e.x), side = Math.sign(e.x - sim.x) || 1; fx.explode(p.x, p.y, p.z, 0.45); fx.sparks(p.x, p.y, p.z, 24, 11); shake(1); spinA = side * Math.PI * 2; Sound.play('crash'); Sound.buzz([80, 40, 120]); slow = 0.22; quietT = 2; if (!sim.easy && !sim.over) shout(HITS - sim.hits === 1 ? 'One left!' : 'Ouch!', '#ff5a5a'); if (!sim.easy && level > 0) { const b = car.dent(1, 0, 14); if (b) car.shell.remove(b); } },
  wreck() { const p = spot(sim.s, sim.x, 0.8); fx.explode(p.x, p.y, p.z, 1.5); shake(1.4); slow = 1.1; overIn = 2.3; shout('Wrecked!', '#ff5a5a'); Sound.play('boom', { k: 1.4 }); Sound.band(5); Sound.hush(0.6); Sound.buzz([200, 60, 300]); save.best[sim.easy ? 'easy' : 'hard'] ??= 0; },
  close(e) { if ((e.kind === 'van' || Math.random() < 0.6)) Sound.play('honk', { kind: e.kind, side: e.side, look: e.look }); Sound.play('whoosh', { gain: 1.4, pan: e.side * 0.7 }); Sound.buzz(15); },
  coin(e) { const p = spot(e.s, e.x, e.h + 1); for (let i = 0; i < 5; i++) fx.add(6, p.x, p.y, p.z, { life: 0.35, s: 0.7, vx: dir.x * sim.v * 0.85 + (Math.random() - 0.5) * 7, vy: 2 + Math.random() * 4, vz: dir.z * sim.v * 0.85 + (Math.random() - 0.5) * 7, r: 1, gg: 0.72, b: 0.15 }); Sound.play('coin'); purseT = 2.5; },
  nitro(e) { const p = spot(e.s, e.x, 1.6); fx.add(6, p.x, p.y, p.z, { life: 0.25, s: 5, grow: 8, r: 0.15, gg: 0.45, b: 1 }); Sound.play('charge'); Sound.buzz(40); if (e.spare) purseT = 2.5; else if (sim.tank === 1 && (save.taught || 0) < 3) { save.taught = (save.taught || 0) + 1; shout('Nitro! Tap the flame', '#7fb4ff'); } },
  boost() { Sound.play('nitro'); Sound.play('roar', { k: 1.1 }); Sound.buzz([40, 30, 80]); kick = 1.5; flash('#9fd0ff'); },
  thud(e) { const p = spot(e.s, e.x); fx.dust(p.x, p.y, p.z, 14, { size: 2 }); fx.sparks(p.x, p.y, p.z, 26, 12); shake(1.1); Sound.play('crash'); Sound.buzz([140, 40, 60]); slow = 0.18; quietT = 2; if (!sim.easy && !sim.over) shout(HITS - sim.hits === 1 ? 'One left!' : 'Crunch!', '#ff5a5a'); if (!sim.easy && level > 0) { const b = car.dent(1, 0, 14); if (b) car.shell.remove(b); } },
  scrape(e) { const p = spot(sim.s + 1, sim.x + e.side, 0.7); fx.sparks(p.x, p.y, p.z, 18, 9, dir.x * sim.v * 0.5); shake(0.5); Sound.play('grind', { side: e.side }); Sound.buzz(50); },
  star(e) { if (e.n === 3) hint('blocks', () => shout('Roadblocks!', '#ffd21f'), 4); else if (e.n > 1) void 0; else if (sim.t - policeAt > 25) shout('Police!', '#6fa8ff'); if (e.n === 1) policeAt = sim.t; Sound.play('radio'); Sound.play('wanted', { n: e.n }); Sound.buzz([40, 50, 40, 420, 60 + e.n * 30]); again($('cops'), 'on'); kick = Math.max(kick, 0.5); },
  drift(e) { for (let i = 0; i < 6; i++) { const p = spot(sim.s - 1.6, sim.x + (i % 2 ? 0.9 : -0.9), 0.15); fx.dust(p.x, p.y, p.z, 2, { size: 1.1, vx: dir.x * sim.v * 0.5, vz: dir.z * sim.v * 0.5 }); } },
  chain(e) { const el = $('chain'); el.classList.remove('lost', 'paid'); if (!e.up) return; again(el, 'up'); Sound.play('step', { n: e.x }); Sound.buzz(12 + e.x * 3); if (e.x === 3 && (save.multi || 0) < 3) { save.multi = (save.multi || 0) + 1; pop('Don’t crash!', '#fff'); } else if (e.x === 5) hint('five', () => pop('On fire!', '#ff9a3c'), 3); else if (e.x === 10) { shout('Times ten!', '#19e0ff'); Sound.play('cheer', { k: 2 }); kick = 1; } },
  banked(e) { const el = $('chain'); if (e.x > 1) { again(el, 'paid'); if (e.pay >= 40) pop(`+${e.pay}`, '#ffc21a'); Sound.play(e.x > 4 ? 'key' : 'neat', { k: 1 }); if (e.x > 4) Sound.buzz([30, 40, 60]); } purseT = 2.5; },
  broke(e) { if (e.x < 2) return; again($('chain'), 'lost'); if (e.x > 4) setTimeout(() => { if (screen === 'play') pop(`Lost ×${e.x}`, '#ff7a7a'); }, 500); if (e.x > 3) Sound.play('spent'); },
  fade() {}, away(e) { pop(`Got away! +${e.pay}`, '#ffc21a'); Sound.play('key'); purseT = 2.5; },
  nudge(e) { tip = e.side; tipT = e.mine || !e.side ? 9 : 0; const p = e.side ? spot(e.s, sim.x + e.side, 0.8) : spot((e.s + sim.s) / 2, (e.x + sim.x) / 2, 0.7); fx.sparks(p.x, p.y, p.z, 20, 9); shake(0.7); Sound.play('crunch', { gain: 0.7, pan: e.side * 0.6 }); Sound.buzz(70); },
  copped(e) { const p = spot(e.s, e.x); fx.explode(p.x, p.y, p.z, 0.6); Sound.play('boom', { k: 0.6, gain: 0.7 }); Sound.play('crunch', { gain: 0.6 }); hint('copped', () => pop('Police car +5', '#ffc21a')); purseT = 2.5; },
  climb() { Sound.play('bump'); Sound.buzz([20, 20, 40]); kick = 0.5; }, jump(e) { if (e.big) { hint('ramp', () => shout('Lift off!', '#7ff0ff')); Sound.play('roar', { k: 1 }); Sound.buzz([40, 30, 90]); } Sound.play('jump', { gain: 1.5 }); Sound.play('whee'); kick = 0.6; }, hop() { Sound.play('jump'); }, pad() { Sound.play('boost'); kick = 1.2; Sound.buzz(25); }, stomp() { Sound.play('bounce'); shake(0.6); },
  land(e) { car.drop(1 + e.k); const p = spot(sim.s, sim.x, 0.1); fx.dust(p.x, p.y, p.z, 8, { size: 1, vx: dir.x * sim.v * 0.6 }); Sound.play('land', { k: e.k + 0.3, surface: 'tar', heavy: spec(carId).heavy }); },
  place(e) { Cuts.plate(LOOKS[e.place].name, isNight(e.s ?? sim.s + 5)); Sound.play('whoosh', { gain: 1.2 }); tune(e.n, true); quietT = 9; Sound.play('cheer', { k: 1 }); for (const k of [-1, 1]) { const p = spot(sim.s + 14, k * 9.4, 0.6); for (let i = 0; i < 14; i++) fx.add(0, p.x, p.y, p.z, { life: 0.6 + Math.random() * 0.4, s: 1.6 + Math.random(), grow: 3, vy: 10 + Math.random() * 14, vx: (Math.random() - 0.5) * 4, vz: (Math.random() - 0.5) * 4, drag: 1.4, wait: i * 0.02 }); } },
  // The fork has been taken. The scenery past the border is made again for the place you picked, while it is still far off in the haze.
  chose(e) { world.again2(e.n * LONG - 66); Sound.play('neat', { k: 1 }); Sound.buzz(30); Sound.next(PLACES.indexOf(placeNo(e.n)), e.n); hint('fork', () => shout(LOOKS[e.place].name + '!', '#ffd21f')); },
  set(e) { hint(e.kind, () => shout({ loop: 'Loop!', twist: 'Twister!', span: 'Big bridge!', tower: 'The bridge is up!' }[e.kind])); Sound.play('whee'); if (e.kind === 'span') { Sound.play('whistle', { to: 'world', gain: 0.9, pan: 0.5 }); Sound.play('splash', { to: 'world', gain: 0.8 }); } },
};
// Coloured bits, thrown up.
function confetti(p, colour, n = 34) { for (let i = 0; i < n; i++) { const c = hue.set(i % 3 ? colour : '#ffffff'), a = Math.random() * 6.3, v = 3 + Math.random() * 9; fx.add(6, p.x, p.y, p.z, { life: 0.5 + Math.random() * 0.5, s: 0.9, r: c.r, gg: c.g, b: c.b, vx: Math.cos(a) * v + dir.x * sim.v * 0.6, vy: 2 + Math.random() * 8, vz: Math.sin(a) * v + dir.z * sim.v * 0.6, g: 9, drag: 1 }); } }
// What only one place has, and the big moment at the end of each.
Object.assign(DO, {
  boss(e) { shout({ truck: 'Giant truck!', balls: 'Gumballs!', chopper: 'Helicopter!' }[e.kind], '#ff6fc8'); hint('boss ' + e.kind, () => setTimeout(() => { if (screen === 'play' && sim.boss) pop({ truck: 'Get past it!', balls: 'Dodge them!', chopper: 'Shake it off!' }[e.kind], '#fff'); }, 1100), 3); if (e.kind === 'truck') Sound.play('honk', { kind: 'lorry', look: 1 }); else Sound.play(e.kind === 'balls' ? 'boing' : 'radio'); Sound.play('growl'); Sound.buzz([80, 60, 80, 60, 160]); kick = 1; },
  beat(e) { shout({ truck: 'Got past!', balls: 'Rolled out!', chopper: 'Shook it off!' }[e.kind], '#7dffa8'); pop(`+${e.pay}`, '#ffc21a'); Sound.play('level'); Sound.play('cheer', { k: 2 }); purseT = 3; for (const k of [-1, 1]) confetti(spot(sim.s + 12, k * 5, 1), GUMS[Math.floor(Math.random() * 6)], 30); Sound.buzz([60, 40, 120]); },
  missed() { pop('It got away!', '#fff'); Sound.play('honk', { kind: 'lorry', look: 0 }); },
  rammed(e) { const p = spot(e.s, e.x); fx.sparks(p.x, p.y, p.z, 26, 11); shake(1); Sound.play('crash'); Sound.buzz([100, 40, 80]); if (!sim.easy && !sim.over) shout(HITS - sim.hits === 1 ? 'One left!' : 'Ouch!', '#ff5a5a'); },
  snap(e) { if (album.of !== sim || e.mph > album.mph) photo = e; world.stage.dazzle = save.gentle ? 0.25 : 1; Sound.play('shutter'); Sound.buzz(25); if (!save.gentle) for (const k of [-4.3, 4.3]) { const p = spot(e.s, k, 7); fx.add(4, p.x, p.y, p.z, { life: 0.16, s: 5, grow: 14 }); } pop(`+${e.pay}`, '#ffc21a'); purseT = 2.5; },
  slow(e) { hint('slow', () => pop(`Too slow! Beat ${e.limit}`, '#fff'), 3); Sound.play('spent', { gain: 0.6 }); },
  leap() { hint('leap', () => shout('Hold on!', '#ffe14a')); Sound.play('whoosh', { gain: 1.3 }); Sound.play('whee'); Sound.buzz([40, 60, 40]); kick = 1; }, held(e) { hint('held', () => pop(`Perfect drift! +${e.pay}`, '#ffc21a'), 3); Sound.play('neat', { k: 1 }); purseT = 2.5; },
  tail(e) { Sound.play('coin'); purseT = 2.5; const p = spot(e.s + 1, e.x, 0.8); fx.add(6, p.x, p.y, p.z, { life: 0.4, s: 0.9, grow: 1.5, r: 1, gg: 0.8, b: 0.2, vy: 5 }); },
  splosh(e) { for (const k of [-1, 1]) { const p = spot(e.s, e.x + k, 0.2); fx.splash(p.x, p.y, p.z, sim.v * 0.35); } Sound.play('splash', { gain: 0.8, pan: e.x / 9 }); Sound.buzz(20); purseT = 2.5; },
  boing(e) { Sound.play('bounce'); Sound.buzz(30); const p = spot(e.s, e.x, 0.8); confetti(p, '#ff5fa8', 14); },
  works() { Sound.play('light'); }, tidy(e) { hint('tidy', () => pop(`Not a cone touched! +${e.pay}`, '#ffc21a'), 3); Sound.play('neat', { k: 1 }); purseT = 2.5; },
  sticky() { hint('sticky', () => pop('Sticky!', '#ffb648')); Sound.play('whoosh', { rate: 0.55, gain: 0.7 }); Sound.buzz(40); },
  drop() { Sound.play('whoosh', { rate: 0.7 }); }, dropped(e) { const p = spot(e.s, e.x, 0.3); fx.dust(p.x, p.y, p.z, 8, { size: 1.4 }); Sound.play('thump', { to: 'world', gain: 0.8 }); },
  whirl(e) { spinA = Math.PI * 2; hint('whirl', () => shout('Whoa!', '#ffd98a')); Sound.play('whee'); Sound.play('jump', { gain: 1.5 }); Sound.buzz([30, 30, 30, 30, 60]); kick = 0.8; const p = spot(e.s, e.x, 0.6); fx.dust(p.x, p.y, p.z, 18, { size: 2, tint: [0.95, 0.66, 0.4] }); },
  burst(e) { const p = spot(e.s, e.x, 0.6); fx.explode(p.x, p.y, p.z, 0.7); spinA = Math.PI * 2; Sound.play('boom', { k: 0.8, gain: 0.8 }); Sound.play('whee'); Sound.buzz([80, 40, 80]); if (sim.easy) hint('vent', () => shout('Hot hot hot!', '#ff8a3a')); else if (!sim.over) shout(HITS - sim.hits === 1 ? 'One left!' : 'Ouch!', '#ff8a3a'); },
  tile(e) { const p = spot(e.s, e.x, 0.4); confetti(p, ['#ff2e88', '#19e0ff', '#ffd21f', '#7dff5a', '#a35bff', '#ff7a1f'][e.no % 6], 9); Sound.play('coin'); purseT = 2.5; }, slide() { Sound.play('whoosh', { rate: 1.3, gain: 1.3 }); hint('ice', () => pop('Slippery!', '#bff0ff')); },
  wet(e) { const p = spot(sim.s + 1, sim.x, 0.3); fx.splash(p.x, p.y, p.z, sim.v * 0.4); Sound.play('splash', { pan: e.side * 0.4 }); Sound.buzz(50); shake(0.35); },
});
// The dust, sparks and spray they give off, and what they sound like while they are near.
function tricks(dt) {
  const n = f => Math.floor(f * dt * 60 + Math.random()), vx = dir.x * sim.v, vz = dir.z * sim.v;
  for (const t of sim.things) { const ds = t.s - sim.s; if (t.gone && t.kind !== 'tile' || ds > 130 || ds < -14) continue;
    if (t.kind === 'trap') { if (!t.told && ds < 125) { t.told = 1;  Sound.play('light'); } }
    else if (t.kind === 'bucket') { if (!t.told && ds < 128) { t.told = 1; Sound.play('growl', { gain: 0.5 }); } if (t.told === 1 && t.reach >= 1) { t.told = 2; const p = spot(t.s, t.x, 0.3); fx.dust(p.x, p.y, p.z, 10, { size: 2 }); Sound.play('bump', { gain: 0.9 }); } }
    else if (t.kind === 'devil') for (let i = n(0.9); i > 0; i--) { const u = Math.random(), a = Math.random() * 6.3, p = spot(t.s + Math.cos(a) * (0.8 + u * 3), t.x + Math.sin(a) * (0.8 + u * 3), u * 8); fx.add(1, p.x, p.y, p.z, { life: 0.7, s: 0.9 + u, grow: 1.5, vx: -Math.sin(a) * 9, vz: Math.cos(a) * 9, vy: 3, r: 0.95, gg: 0.62, b: 0.36 }); }
    else if (t.kind === 'vent' && puffing(sim.t, t) > HOT) for (let i = n(0.8); i > 0; i--) { const p = spot(t.s, t.x, 1); fx.add(0, p.x, p.y, p.z, { life: 0.6, s: 1, grow: 2, vx: (Math.random() - 0.5) * 6, vz: (Math.random() - 0.5) * 6, vy: 9 + Math.random() * 7, g: 14, drag: 0.4 }); }
    else if (t.kind === 'wave' && ds < 70) for (let i = n(0.7); i > 0; i--) { const k = surge(sim.t, t); if (k < 0.1) break; const p = spot(t.s + (Math.random() - 0.5) * 22, t.side * (7.3 - 14 * k), 0.3); fx.add(5, p.x, p.y, p.z, { life: 0.5, s: 0.25 + Math.random() * 0.25, vy: 3 + Math.random() * 3, g: 12, r: 0.9, gg: 0.97, b: 1 }); }
    else if (t.kind === 'tree') { if (!t.fell && ds < 122) { t.fell = 1; Sound.play('timber', { to: 'world', gain: 1.1, pan: t.side * 0.6 }); } if (t.fell === 1 && fallen(ds) >= 1) { t.fell = 2; const p = spot(t.s, t.x, 0.3); fx.dust(p.x, p.y, p.z, 12, { size: 2.4 }); shake(0.3); } }
    else if (t.kind === 'giant') for (let i = n(0.7); i > 0; i--) { const p = spot(t.s + 1.6, t.x + (Math.random() < 0.5 ? 1.5 : -1.5), 6.3); fx.add(0, p.x, p.y, p.z, { life: 0.3, s: 0.8, grow: 2, vx: vx * 0.5, vz: vz * 0.5, vy: 5 }); } }
  if (sim.slick > 0 && sim.v > 10) for (let i = n(1.2); i > 0; i--) { const p = spot(sim.s - 1.5, sim.x + (Math.random() - 0.5) * 2, 0.1); fx.add(5, p.x, p.y, p.z, { life: 0.5, s: 0.16, vx: vx * 0.4, vy: 2 + Math.random() * 2, vz: vz * 0.4, g: 8, r: 0.9, gg: 0.97, b: 1 }); }
  if (sim.boss?.kind === 'chopper') Sound.weather('chop', 0.75); else if (sim.fled) { if ((sim.fled.away += dt) > 3) sim.fled = null; else Sound.weather('chop', 0.6 * (1 - sim.fled.away / 3)); }
  const falls = world.weather.kind; if (falls === 'rain') Sound.weather('rain', 0.5); else if (falls === 'sand' || falls === 'snow') Sound.weather('wind', 0.45);
}
world.onbolt = () => { if (screen === 'play') Sound.play('thunder', { to: 'world', gain: 0.9, at: 0.3 + Math.random() * 0.9, pan: Math.random() - 0.5 }); };
const BIG = new Set(['lorry', 'bus', 'tipper', 'logs', 'mixer', 'tractor', 'ramper']);

// ---- every frame
// Nitro flames, in the colour from the garage.
const hue = new T.Color(), seen = {}; function blaze(p, vx, vy, vz, s = 0.75, id = Shop.fitted(save, carId, 'flame').id) {
  const f = Shop.SHELVES.flame.find(q => q.id === id), o = { life: 0.24, s, grow: 2.5, vx, vy, vz, drag: 0 }; if (!f?.id) return fx.add(0, p.x, p.y, p.z, o);
  if (f.tint === 'rainbow') hue.setHSL(performance.now() / 700 % 1, 1, 0.55); else hue.set(f.tint); hue.getRGB(seen, T.SRGBColorSpace); fx.add(7, p.x, p.y, p.z, { ...o, r: seen.r, gg: seen.g, b: seen.b });
}
function effects(dt) {
  const e = rig.matrix.elements, back = (l, y, z) => v3.set(e[0] * l + e[4] * y + e[8] * z + e[12], e[1] * l + e[5] * y + e[9] * z + e[13], e[2] * l + e[6] * y + e[10] * z + e[14]), n = f => Math.floor(f * dt * 60 + Math.random()), V = sim.v, vx = dir.x * V, vy = dir.y * V, vz = dir.z * V;
  if (sim.power.turbo > 0) for (const k of [-0.45, 0.45]) for (let i = n(1.5); i > 0; i--) { const p = back(-Math.max(2.3, car.tail * 1.2), 0.55, k); blaze(p, vx * 0.72, vy * 0.72, vz * 0.72); }
  else if (sim.pad > 0) for (let i = n(1); i > 0; i--) { const p = back(-2.2, 0.5, (Math.random() - 0.5) * 1.2); fx.add(6, p.x, p.y, p.z, { life: 0.3, s: 1.1, r: 0.2, gg: 0.85, b: 1, vx: vx * 0.7, vy: vy * 0.7, vz: vz * 0.7, drag: 0 }); }
  if (Sound.dial.pop) { const p = back(-2.2, 0.42, 0.4); fx.add(0, p.x, p.y, p.z, { life: 0.16, s: 0.6, grow: 2, vx: vx * 0.9, vz: vz * 0.9, drag: 0 }); }
  if (sim.power.metal > 0 && !sim.h) for (const k of [-0.85, 0.85]) for (let i = n(0.8); i > 0; i--) { const p = back(-1.2, 0.1, k); fx.add(0, p.x, p.y, p.z, { life: 0.35, s: 0.9, grow: 1, vx: vx * 0.3, vy: 1.5, vz: vz * 0.3, drag: 0 }); fx.sparks(p.x, p.y, p.z, 1, 5, vx * 0.4); }
  if (sim.power.magnet > 0) for (let i = n(0.5); i > 0; i--) { const a = Math.random() * 6.3, p = back(Math.cos(a) * 2.6, 0.8 + Math.random(), Math.sin(a) * 2.6); fx.add(6, p.x, p.y, p.z, { life: 0.3, s: 0.6, r: 0.3, gg: 0.5, b: 1, vx, vy, vz, drag: 0 }); }
  if (!sim.h && V > 12 && (Math.abs(sim.vx) > 7 || sim.slide > 0 || sim.spin > 0.2 || input.go && V < 20 && sim.t < 3)) for (const k of [-0.8, 0.8]) for (let i = n(0.6); i > 0; i--) { const p = back(-1.2, 0.15, k); fx.add(1, p.x, p.y, p.z, { life: 0.7, s: 0.6, grow: 2.4, vx: vx * 0.25, vy: 0.8, vz: vz * 0.25, r: 0.78, gg: 0.76, b: 0.74 }); }
  if (sim.hits === 2 && !sim.over) for (let i = n(0.35); i > 0; i--) { const p = back(1.5, 0.9, 0); fx.add(1, p.x, p.y, p.z, { life: 0.8, s: 0.5, grow: 1.8, vx: vx * 0.8, vy: 2, vz: vz * 0.8, r: 0.12, gg: 0.12, b: 0.13 }); }
  if (sim.over) for (let i = n(1); i > 0; i--) { const p = back(0.6, 0.9, 0); fx.burn(p.x, p.y, p.z, 1.3); }
  // the ring of a power chord, running away down the road
  if (sim.power.chord > 0) for (let i = 0; i < 7; i++) { const p = spot(sim.s + sim.wave, (i - 3) * 2.3, 1 + Math.random() * 2); fx.add(6, p.x, p.y, p.z, { life: 0.4, s: 2.6, grow: 2, r: 1, gg: 0.8, b: 0.15, vy: 3 }); }
  const place = sim.place; if (place === 'snow' || place === 'inferno') for (let i = n(place === 'snow' ? 1.3 : 0.7); i > 0; i--) { const p = spot(sim.s + 14 + Math.random() * 40, (Math.random() - 0.5) * 36, 1 + Math.random() * 12); fx.add(place === 'snow' ? 5 : 6, p.x, p.y, p.z, place === 'snow' ? { life: 1.6, s: 0.14, r: 1, gg: 1, b: 1, vy: -1.5, drag: 0.1 } : { life: 1.6, s: 0.4, r: 1, gg: 0.35, b: 0.05, vy: 2.5, drag: 0.1 }); }
}
let wildIn = 6, tail = 0;
const pos = new T.Vector3(), look = new T.Vector3(), up = new T.Vector3(), v2 = new T.Vector2(), m1 = new T.Matrix4(); let sinceFast = 0, shakeT = 0;
const onTitle = () => title && title.sim === sim && (screen === 'home' || screen === 'settings' || screen === 'load');
function view(dt) {
  if (screen === 'over' && Cuts.counting(dt)) Sound.play('coin');
  const s = sim.s, road = sim.road, tall = wide < 0.8;
  if (onTitle()) {
    const [p, l, wideness] = title.view(tall), go = 1 - Math.exp(-dt * 7); world.place(road, s + p[0], p[1] + sim.x * 0.6, p[2], m1); pos.setFromMatrixPosition(m1); world.place(road, s + l[0], l[1] + sim.x, l[2], m1); look.setFromMatrixPosition(m1); if (!title.calm) { shakeT += dt * 30; pos.y += Math.sin(shakeT * 1.7) * 0.012; pos.x += Math.sin(shakeT * 1.3) * 0.012; } camera.position.copy(pos); camera.up.set(0, 1, 0); camera.lookAt(look); camera.fov = wideness; if (wide > 1.2 && innerHeight < 560) camera.setViewOffset(innerWidth, innerHeight, innerWidth * 0.17, 0, innerWidth, innerHeight); else if (wide > 1.2) camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.07, innerWidth, innerHeight); else if (camera.view?.enabled) camera.clearViewOffset(); camera.updateProjectionMatrix();
    const u = post.last.uniforms, back = title.shot < 2 ? -90 : 90; post.rush += ((title.calm ? 0 : 0.5) - post.rush) * go; world.place(road, s + back, 0, 1, m1); v3.setFromMatrixPosition(m1).project(camera); u.at.value.set(clamp(v3.x * 0.5 + 0.5, 0.1, 0.9), clamp(v3.y * 0.5 + 0.5, 0.35, 0.85)); const c = rig.matrix.elements; v3.set(c[12] + c[4] * 0.8, c[13] + c[5] * 0.8, c[14] + c[6] * 0.8).project(camera); u.me.value.set(v3.x * 0.5 + 0.5, v3.y * 0.5 + 0.5); u.girth.value.set(0.3 / Math.max(0.6, wide), 0.2); return;
  }
  if (camera.view?.enabled) camera.clearViewOffset(); const fast = clamp((sim.v - 12) / 38, 0, 1), set = road.tag(s), k = 1 - Math.exp(-dt * 7); swayX += (sim.x - swayX) * (1 - Math.exp(-dt * 5.5)); hx += (sim.h - hx) * (1 - Math.exp(-dt * 9)); const tight = set === 'loop' ? 1 : 0; shown.tight = (shown.tight || 0) + (tight - (shown.tight || 0)) * (1 - Math.exp(-dt * 5)); const w = shown.tight, dist = (tall ? 10.4 : 8.8) + (size - 1) * 6 - fast * 1.7 + kick * 1.3, high = (tall ? 4.9 : 3.5) + (size - 1) * 2.4 + hx * 0.75 - w * 0.8 - fast * 0.7;
  world.place(road, Math.max(0, s - dist), swayX * 0.82, high, m1); pos.setFromMatrixPosition(m1); const e = m1.elements; up.set(e[4], e[5], e[6]); world.place(road, s + 15 - w * 7, swayX * 0.72, 0.6 + hx * 0.55 + w * 1.2, m1); look.setFromMatrixPosition(m1); up.x += m1.elements[4]; up.y += m1.elements[5]; up.z += m1.elements[6]; up.normalize();
  shakeT += dt * 40; const j = (fx.shake * 0.35 + fast * 0.018 + (sim.power.turbo > 0 ? 0.05 : 0)) * (CALM.matches ? 0.2 : 1); pos.x += Math.sin(shakeT * 1.3) * j; pos.y += Math.sin(shakeT * 1.7 + 1) * j; pos.z += Math.cos(shakeT * 1.1) * j;
  // the film before a drive, and the slow walk round the car after one
  let lens = 0, blend = 1; const done = (sim.over && sim.overT > 0.45 || screen === 'over') && !D.live, set3 = (v, [a, b, c]) => { world.place(road, Math.max(0, s + a), sim.x + b, c, m1); v.setFromMatrixPosition(m1); return m1.elements; };
  if (film && !done) { const [p, l, wideness, k2] = film.view(tall); set3(v3, p); pos.lerpVectors(v3, pos, k2); const m = set3(v3, l); look.lerpVectors(v3, look, k2); v3.set(m[4], m[5], m[6]); up.lerpVectors(v3, up, k2).normalize(); lens = wideness; blend = k2; if (!film.held && !CALM.matches) up.applyAxisAngle(v3.subVectors(look, pos).normalize(), Math.sin(k2 * Math.PI) * 0.28); }
  else if (done) { after += dt; const [p, l] = Cuts.round(after, tall && screen === 'over'); p[2] += sim.h; l[2] += sim.h; set3(pos, p); const m = set3(look, l); up.set(m[4], m[5], m[6]); lens = tall ? 58 : 46; blend = 0; if (screen === 'over') camera.setViewOffset(innerWidth, innerHeight, tall ? 0 : innerWidth * 0.22, tall ? innerHeight * 0.31 : 0, innerWidth, innerHeight); }
  camera.position.copy(pos); camera.up.copy(up); camera.lookAt(look); kick = Math.max(0, kick - dt * 2); const want = fov + fast * 16 + (sim.power.turbo > 0 ? 9 : 0) + kick * 6; camera.fov = lens ? lens + (want - lens) * blend : camera.fov + (want - camera.fov) * (1 - Math.exp(-dt * 6)); camera.updateProjectionMatrix(); post.rush += ((CALM.matches || sim.over ? 0 : Math.min(1.3, (sim.power.turbo > 0 ? 1.15 : fast * 0.85) + kick * 0.3)) - post.rush) * k;
  // where the road goes to, and where your own car is, so that the blur streaks out of one and leaves the other alone
  const u = post.last.uniforms; world.place(road, s + 70, 0, 1, m1); v3.setFromMatrixPosition(m1).project(camera); if (v3.z < 1) u.at.value.lerp(v2.set(clamp(v3.x * 0.5 + 0.5, 0.2, 0.8), clamp(v3.y * 0.5 + 0.5, 0.35, 0.8)), k); const c = rig.matrix.elements; v3.set(c[12] + c[4] * 0.9, c[13] + c[5] * 0.9, c[14] + c[6] * 0.9).project(camera); u.me.value.set(v3.x * 0.5 + 0.5, v3.y * 0.5 + 0.5); const half = 1.5 * size / (Math.max(3, dist) * 2 * Math.tan(camera.fov * Math.PI / 360)); u.girth.value.set(half / wide, half * 0.95);
}
// Mist off the wheels on the title screen: water by night, dust by day.
let mist = 0; function spray(dt) { if ((mist -= dt) > 0) return; mist = LEVELS[level].plain ? 0.12 : 0.05; for (const q of [sim, ...title.cops]) { const p = spot(q.s - 2.1, q.x + (Math.random() < 0.5 ? -0.8 : 0.8), 0.15); fx.dust(p.x, p.y, p.z, 1, { size: 0.42, vx: dir.x * sim.v * 0.75, vz: dir.z * sim.v * 0.75, tint: world.night ? [0.62, 0.66, 0.85] : undefined }); } }
function frame(dt) {
  document.body.classList.toggle('film', screen === 'play' && !!(film?.held || sim.over && !D.live));
  if (screen === 'garage') return showroom(dt);
  const racing = D.live && (screen === 'play' || screen === 'paused'), running = screen === 'play' || racing, still = screen === 'paused' && !racing || screen === 'over' || screen === 'result' || screen === 'lobby' || screen === 'pair'; let live = dt; if (slow > 0) { slow -= dt; live = dt * 0.35; } if (racing) { slow = 0; live = Duel.before(dt); if (screen === 'paused') input.go = false; }
  if (running) {
    if (racing && screen === 'paused') void 0; else if (auto) Object.assign(input, auto(live)); else byKeys(live); sim.events.length = 0; if (film) { film.step(dt, input.go); if (film.over) film = null; } for (let left = film?.held ? 0 : live; left > 1e-5;) { const h = Math.min(left, 1 / 60); sim.step(h, input); left -= h; } const here = sim.road.at(sim.s, {}); dir.set(...here.f); for (const e of sim.events.slice()) DO[e.e]?.(e); trace?.add(sim); working(live); if (racing) { Duel.after(dt, performance.now()); if (!D.live) return; } if (tutor) { if (tutor.update(live, sim.events)) { Sound.play('neat', { k: 1 }); Sound.buzz(30); } tell(); if (tutor.over) return learned(); } if (overIn > 0 && (overIn -= dt) <= 0) finish(); Sound.band(sim.over ? 5 : tier()); if (sim.set === 'span') Sound.train(0.55); if (!sim.over && !sim.set && (wildIn -= live) < 0) { wildIn = 7 + Math.random() * 9; Sound.play('wild', { place: sim.place }); } purseT -= live; quietT -= live; hud(); radio(dt); let cop = 99; for (const t of sim.things) if (t.kind === 'cop' && !t.gone && !t.parked) cop = Math.min(cop, Math.abs(t.s - sim.s)); if (cop < 60) Sound.siren(0.5 / (1 + cop / 14), sim.stars > 2 ? 1.12 : 1); $('stars').classList.toggle('near', cop < 15);
    if (!racing && !tutor && !friendly && dared(kindOf(sim)) && sim.s - 12 > dared(kindOf(sim))) { friendly = true; shout('You beat your friend!', '#ffd21f', true); Sound.play('neat', { k: 1 }); Sound.buzz([40, 60, 40]); }
    // The phone thumps like a heartbeat while the police are on your tail, and twice as fast when one is right beside you.
    if (cop < 13 && !sim.over && (tail -= live) <= 0) { const close = cop < 3.2; Sound.throb(close ? [55, 60, 55] : 35); tail = close ? 0.45 : 0.9; }
  }
  const parade = onTitle(); if (parade) { title.go(Math.min(dt, 0.05)); dir.set(...sim.road.at(sim.s, {}).f); }
  const moved = world.update(sim, still ? 0 : dt); if (moved) fx.shift(...moved); if (parade) { title.wash(world, m1); spray(dt); }
  size += (sim.size - size) * (1 - Math.exp(-dt * 8)); fullMetal(sim.power.metal > 0); if (Math.abs(spinA) > 0.01) spinA -= Math.sign(spinA) * Math.min(Math.abs(spinA), dt * 7.6); else spinA = 0;
  const wantYaw = -Math.atan2(sim.vx, Math.max(12, sim.v)) * 0.8 - (sim.slide > 0 ? sim.slideTo * 0.42 : 0); yaw += (wantYaw - yaw) * (1 - Math.exp(-dt * 9)); lean += (clamp(sim.vx * 0.016, -0.18, 0.18) - lean) * (1 - Math.exp(-dt * 7)); tipT += live; const up2 = tipT < 0.9 ? Math.sin(tipT / 0.9 * Math.PI) * 0.5 : 0;     // shoved by the police: up on two wheels
  pitch += ((sim.riding > 0 ? 0.36 : sim.h > 0 ? clamp(sim.vh * 0.028, -0.3, 0.35) : 0) - pitch) * (1 - Math.exp(-dt * 8));
  const tumble = sim.over ? sim.overT : 0; world.rest(sim.road, sim.s, sim.x, sim.h, rig.matrix, yaw + spinA, pitch + tumble * (sim.v > 1 ? 3 : 0) * (sim.h > 0 ? 1 : 0)); rig.matrixWorldNeedsUpdate = true; hull.scale.setScalar(size * 1.18); car.lean = lean * 0.34; car.rotation.x = -tip * up2; car.position.set(0, 0.74 + Math.sin(Math.abs(tip) * up2) * car.girth, 0);     // the body leans on its springs, the tyres stay on the road
  car.visible = !(sim.safe > 0 && !(sim.riding > 0) && !sim.strong && !sim.over && sim.safe < 1.7 && sim.safe % 0.42 < (save.gentle ? 0 : 0.15));     // under three times a second, which is easy on the eyes
  if (!still) { car.turn(sim.v * dt / 1.18, [0.18, 0.18]); car.live(dt, sim.v * 0.7, running && !input.go && sim.v > 3, sim.h <= 0); if (car.pane) car.pane.cabin.cWheel.value = clamp(sim.vx * 0.09, -1.2, 1.2); for (const w of car.wheels) if (w.axle === 0) { w.rotation.order = 'YXZ'; w.rotation.y = clamp(-sim.vx * 0.03, -0.35, 0.35); } }
  world.place(sim.road, sim.s, 0, 0, m1); wind.update(still ? 0 : live, m1, sim.v, running && !CALM.matches && !sim.over ? clamp((sim.v - 15) / 30, 0, 1) * (sim.power.turbo > 0 ? 1.4 : 1) : 0, sim.power.turbo > 0 ? '#bfe0ff' : '#fff'); if (running) { effects(live); tricks(live); } if (!still || screen === 'over') fx.update(racing ? dt : live); view(dt); strips.update(sim, world, after, wide < 0.8, post.on); world.weather.update(still ? 0 : dt, camera, dir, running || parade ? sim.v : 0, world.lite); if (ghost && running && !sim.over) { const p = ghost.update(sim, live, world, camera, innerWidth, innerHeight, $('you')); if (p && sim.t - (ghost.said || -40) > 30) { ghost.said = sim.t; pop(p > 0 ? 'Ahead of your best!' : 'Your best is ahead', p > 0 ? '#7dffa8' : '#aef6ff'); if (p > 0) Sound.play('neat', { k: 1 }); } } if (racing) Duel.draw(dt, camera, world, innerWidth, innerHeight);
  Sound.drive({ v: sim.v * 0.46, gas: input.go || sim.power.turbo > 0, on: running && !sim.over, ground: sim.h <= 0, nitro: sim.power.turbo > 0, brake: false, slip: sim.slide > 0 ? 0.6 : clamp((Math.abs(sim.vx) - 5) / 11, 0, 0.6), surface: 'tar', slow: slow > 0, cold: sim.t < 0.2 }, dt); Sound.tidy(dt);
}
// The speed camera's photo: one small extra picture of the car from the front, taken just before the real one is drawn. Nothing shows while you drive: the fastest one of the drive hangs on the end screen.
let photo = null; const lensman = new T.PerspectiveCamera(21, 1.5, 0.3, 500), album = {};
function develop() {
  const e = photo, W = 360, H = 240, cv = $('album').firstChild, c = cv.getContext('2d'), k = renderer.getPixelRatio(), w = Math.min(W, canvas.width), h = Math.min(H, canvas.height), hide = [wind.mesh, strips.mesh, world.weather.mesh], was = hide.map(m => m.visible), auto = renderer.shadowMap.autoUpdate, seen = car.visible; photo = null;
  world.place(sim.road, sim.s + 8.6, sim.x + 3.1, 3.9 + sim.h * 0.8, m1); lensman.position.setFromMatrixPosition(m1); world.place(sim.road, sim.s, sim.x, 0.75 + sim.h, m1); lensman.up.set(m1.elements[4], m1.elements[5], m1.elements[6]); lensman.lookAt(v3.setFromMatrixPosition(m1));
  for (const m of hide) m.visible = false; car.visible = true; renderer.shadowMap.autoUpdate = false; const on = post.on; post.on = false; renderer.setRenderTarget(null); renderer.setViewport(0, 0, w / k, h / k); renderer.setScissor(0, 0, w / k, h / k); renderer.setScissorTest(true); post.render(scene, lensman); c.drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, W, H);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight); post.on = on; renderer.shadowMap.autoUpdate = auto; car.visible = seen; hide.forEach((m, i) => { m.visible = was[i]; });
  const g = c.createRadialGradient(W * 0.5, H * 0.45, 10, W * 0.5, H * 0.45, W * 0.6); g.addColorStop(0, '#ffffff38'); g.addColorStop(0.5, '#ffffff10'); g.addColorStop(1, '#0009'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = '#0c0d10'; c.fillRect(0, 0, W, 36); c.textBaseline = 'middle'; c.font = 'italic 800 21px Race,sans-serif'; c.fillStyle = '#ffd21f'; c.textAlign = 'left'; c.fillText(plateText(save.plate).trim() || car.ownPlate, 11, 19); c.fillStyle = '#fff'; c.textAlign = 'right'; c.fillText(`${e.mph} in a ${e.limit}`, W - 11, 19);
  album.of = sim; album.mph = e.mph; $('album').lastChild.textContent = `${e.mph} mph`;
}
const paint = () => { if (photo) develop(); world.castNear(); post.render(scene, camera); if (!post.on && !LEVELS[level].plain && screen !== 'garage') { for (const k of ['rush', 'at', 'me', 'girth']) { const a = blur.mat.uniforms[k], b = post.last.uniforms[k]; if (k === 'rush') a.value = post.rush; else a.value.copy(b.value); } blur.render(); } };
let resting = 0, last = 0, next = null;
// Some phones take the graphics away when they run short. Carry on with a lighter look, and make again what was lost.
let lost = false; canvas.addEventListener('webglcontextlost', () => { lost = true; if (free()) { pace.lost(); save.pace = pace.fit; store(); } });
canvas.addEventListener('webglcontextrestored', () => { lost = false; if (screen === 'garage') { location.reload(); return; } room = machine = null; world.again(); choose(); });
function loop(now) {
  requestAnimationFrame(loop); const raw = (now - last) / 1000; if (LEVELS[level].plain && raw < 0.0105) return; last = now; if (lost) return; if (next) { next(); next = null; }     // changing the look wipes the picture, so it is done just before a new one is drawn
  try { picture(raw, now); } catch (e) { oops ||= String(e?.stack || e).slice(0, 220); console.error(e); try { paint(); } catch { /* the next one may work */ } }      // one bad moment must not freeze the game
}
let oops = '', usual = 1 / 60;
// Game time is real time, even on a tablet that only manages eight pictures a second: frame() plays a long one as several short steps. A single hitch is another matter, so nothing longer than what is usual here counts in full.
function picture(raw, now) {
  usual += (Math.min(raw, 0.25) - usual) * 0.15; meter.start(raw); const dt = Math.min(raw, D.live ? 0.3 : clamp(usual * 1.7, 1 / 20, 0.22));
  if (screen === 'load' || (screen === 'pair' || screen === 'lobby') && resting++ % 20) return meter.stop(() => ''); frame(dt);     // behind the QR code the picture can rest, so the camera has the phone to itself
  paint();
  if (screen === 'home' && LEVELS[level].real && now - (loop.at || 0) > 120) { loop.at = now; world.nextFine(); }
  if (screen === 'play' && free() && pace.tick(raw)) suit();     // too slow for a while: draw less
  meter.stop(() => `${canvas.width} by ${canvas.height}, look ${level + 1} of ${TOP + 1}${pace.held && free() ? ', held' : ''}\n${chip}${oops && '\n' + oops}`);
}
async function start() {
  meter.set(!!save.meter);   Sound.volumes(save.vol); Sound.setStill(!save.shake); const say = window.pfLoad, seen = () => new Promise(r => { requestAnimationFrame(() => setTimeout(r)); setTimeout(r, 120); });     // let the loading screen draw before a slow step
  say(0.58, 'Painting the skies'); await seen(); choose();
  const sky = loadSkies('skies.bin').catch(() => {}); await Promise.all([sky, world.traffic('traffic.bin', k => say(0.62 + k * 0.22, 'Filling the road with traffic')), document.fonts.load('40px Titan'), document.fonts.load('italic 800 40px Race')]).catch(() => {});
  say(0.86, 'Warming up the engine'); await seen(); Sound.taste(save.tunes); Sound.prepare(); home(true); frame(1 / 60); say(0.92, 'Turning on the lights'); await seen(); for (let i = 0; i < 12; i++) world.update(sim, 0); say(0.96); await seen(); post.render(scene, camera); say(1, 'Ready'); await seen(); show('home'); requestAnimationFrame(loop);
}
// ---- a race against a friend
Duel.setUp({ scene, show, home, tap() { Sound.unlock(); Sound.play('tap'); }, level: () => level, car: () => save.car, kit: () => Shop.kit(save, save.car), make: (id, kit) => { const c = makeCar(id, kit.paint, null, kit); c.driver(true); return c; }, pop: (t, c) => { pop(t, c); Sound.play('neat', { k: 1 }); },
  begin(S) { if (free() && level > 3) refit(); unlearn(); putCar(save.car); fresh(true, 1, true); sim = S; input.tx = S.x; show('play'); hud(true); teach = 0; lesson(); Sound.unlock(); Sound.song(0); Sound.band(1); Sound.hush(0); swayX = S.x; camS = null; for (let i = 0; i < 12; i++) world.update(sim, 0); },
  count(n) { shout(n ? String(n) : 'Go!', n ? '#fff' : '#7dffa8'); Sound.play(n ? 'light' : 'go'); if (!n) Sound.play('roar', { k: 1 }); },
  passed(ahead) { pop(ahead ? 'You’re in front!' : 'Overtaken!', ahead ? '#7dffa8' : '#ffb14a'); Sound.play('pass', { lead: ahead }); },
  ended() { bank(); Sound.band(5); Sound.quiet(); },
  done(win) { bank(); input.go = false; show('result'); Sound.band(5); Sound.hush(0.25); Sound.quiet(); Sound.play(win > 0 ? 'arena' : 'medal', win > 0 ? { to: 'world' } : { k: 0 }); if (win > 0) Sound.play('level'); Sound.buzz([60, 40, 160]); },
  flames(m, v, id) { const e = m.elements; for (const k of [-0.45, 0.45]) if (Math.random() < 0.8) blaze({ x: e[12] - e[0] * 2.3 + e[4] * 0.55 + e[8] * k, y: e[13] - e[1] * 2.3 + e[5] * 0.55 + e[9] * k, z: e[14] - e[2] * 2.3 + e[6] * 0.55 + e[10] * k }, e[0] * v * 0.72, e[1] * v * 0.72, e[2] * v * 0.72, 0.75, id || ''); } });
Object.assign(DO, {
  shoved(e) { tip = e.side; tipT = 0; const p = spot(e.s, e.x, 0.8); fx.sparks(p.x, p.y, p.z, 20, 9); shake(0.7); Sound.play('crunch', { gain: 0.7, pan: e.side * 0.6 }); Sound.buzz(70); },
  ram(e) { const p = spot(e.s, e.x, 0.8); fx.sparks(p.x, p.y, p.z, e.big ? 26 : 12, 9); shake(0.35); Sound.play(e.big ? 'crunch' : 'bump', { gain: 0.7 }); Sound.buzz(30); },
  flattened(e) { const p = spot(e.s, e.x, 0.8); fx.explode(p.x, p.y, p.z, 0.4); fx.sparks(p.x, p.y, p.z, 26, 11); shake(1); spinA = -e.side * Math.PI * 2; Sound.play('crash'); Sound.buzz([80, 40, 120]); pop('Flattened!', '#ff5a5a'); },
});
start().then(() => { if (Duel.invited) Duel.open('', true); }); if (debug) window.__g = { Duel, get tutor() { return tutor; }, learn, T, world, fx, post, scene, camera, renderer, save, Sound, begin, home, garage, crank, get machine() { return machine; }, open, pickItem, leaveGarage, Shop, DO, frame, finish, setLevel, pause, putCar, robot: (k = 1) => { auto = robot(sim, k); teach = 0; lesson(); }, get sim() { return sim; }, get screen() { return screen; }, get level() { return level; }, chip, LONG, LAP, get ghost() { return ghost; }, get jobs() { return jobs; }, halt() { window.requestAnimationFrame = () => 0; }, input, draw: paint, wind, blur };
