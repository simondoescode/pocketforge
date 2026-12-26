import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/chakra-petch/latin-500.css';
import '@fontsource/chakra-petch/latin-700.css';
import './style.css';
import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { World, XY, geocode, loadOSM, demoTown, parseOsmFile, dist } from './world';
import { Game, TOWERS, TowerKind, FireMode, FIRE_MODES, ROLE_NAME, NIGHTS, DAY_LEN, Squad, DRONES, avgHp } from './game';
import { Town, V } from './town';
import { saveWorld, saveGame, loadMeta, loadAll, clearSave } from './save';
import { TEX } from './tex';
import { DETAIL, pixelRatio, look, nextLook, LOOK_NAME, known, settle, Pace } from './detail';
import { makeDrone, makePerson, makeTower, makeSite, Effects, DroneView, PersonView, TowerView, modeMat } from './units';

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

if (import.meta.env.VITE_FORGE) {
  // PocketForge build: the app's own sw.js beside index.html, and a link back to the hub
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').then(reg => {
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    }).catch(() => {});
    // a new version took over: offer a reload rather than swapping the game mid-night
    // On a first visit the hub's worker may be in charge of this page. Only a newer copy of this app's own counts as an update.
    let had = !!navigator.serviceWorker.controller?.scriptURL.startsWith(new URL('./', location.href).href);
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!had) { had = true; return; }
      $('#update').hidden = false;
    });
  }
  $('#update').addEventListener('click', () => location.reload());
  $('#hub').hidden = false;
} else if (!import.meta.env.VITE_SINGLE && 'serviceWorker' in navigator) {
  import('virtual:pwa-register').then(m => m.registerSW({ immediate: true })).catch(() => {});
}

// ---------- start screen ----------
const status = $('#status');
const setStatus = (m: string, err = false) => { status.textContent = m; status.classList.toggle('err', err); };
const netMsg = (e: unknown) => {
  const m = e instanceof Error ? e.message : String(e);
  return /fetch|network|Failed|reach/i.test(m) ? 'Map servers can\'t be reached right now. Try the demo village, or load a map file.' : m;
};
const radius = () => +(document.querySelector<HTMLInputElement>('input[name=size]:checked')?.value || 900);

// loading overlay
let abort: AbortController | null = null;
function loading(title: string | null, frac = -1, label = '') {
  const el = $('#loading');
  if (title === null) { el.hidden = true; return; }
  el.hidden = false;
  $('#loadTitle').textContent = title;
  const bar = $('.load-bar');
  bar.classList.toggle('indet', frac < 0);
  ($('#loadBar') as HTMLElement).style.width = Math.round(Math.max(0, frac) * 100) + '%';
  bar.setAttribute('aria-valuenow', String(Math.round(Math.max(0, frac) * 100)));
  if (label) $('#loadLabel').textContent = label;
}
$('#loadCancel').addEventListener('click', () => { abort?.abort(); abort = null; loading(null); setStatus(''); });
const fail = (err: unknown) => { if (abort?.signal.aborted || (err as Error)?.name === 'AbortError') return; loading(null); setStatus(netMsg(err), true); };

$('#form').addEventListener('submit', async e => {
  e.preventDefault();
  const q = $<HTMLInputElement>('#town').value.trim();
  if (!q) { $<HTMLInputElement>('#town').focus(); return; }
  setStatus('');
  abort = new AbortController();
  try {
    loading('Finding ' + q, 0.02, 'Searching OpenStreetMap…');
    const g = await geocode(q, abort.signal);
    if (!g) { loading(null); return setStatus('Couldn\'t find that place. Try adding the county, like "Ashford, Kent".', true); }
    await startReal(g.name, g.lat, g.lon);
  } catch (err) { fail(err); }
});
$('#locate').addEventListener('click', () => {
  if (!navigator.geolocation) return setStatus('Location isn\'t available here. Type your town instead.', true);
  setStatus('');
  abort = new AbortController();
  loading('Finding you', -1, 'Waiting for your location…');
  navigator.geolocation.getCurrentPosition(
    p => startReal('Your area', p.coords.latitude, p.coords.longitude).catch(fail),
    () => { loading(null); setStatus('Location was blocked. Type your town instead.', true); }, { timeout: 12000, maximumAge: 600000 });
});
$<HTMLInputElement>('#osmfile').addEventListener('change', async e => {
  const f = (e.target as HTMLInputElement).files?.[0];
  if (!f) return;
  try {
    loading('Opening ' + f.name, 0.1, 'Reading the file…');
    await new Promise(r => setTimeout(r, 30));
    const w = parseOsmFile(await f.text(), $<HTMLInputElement>('#town').value.trim() || 'Your town');
    if (w.buildings.length < 15) { loading(null); return setStatus(`Only ${w.buildings.length} buildings in that file. Export a bigger area.`, true); }
    await begin(w, null, 0.3);
  } catch (err) { loading(null); setStatus(err instanceof Error ? err.message : String(err), true); }
});
$('#demo').addEventListener('click', () => begin(demoTown(), null, 0).catch(fail));
async function startReal(name: string, lat: number, lon: number) {
  loading('Loading ' + name, 0.05, 'Asking OpenStreetMap for every building and street…');
  const w = await loadOSM(name, lat, lon, radius(), (m, f) => loading('Loading ' + name, 0.05 + (f ?? 0) * 0.5, m), abort?.signal);
  if (w.buildings.length < 25) { loading(null); return setStatus(`Only ${w.buildings.length} buildings are mapped here. Try Large, or a nearby town.`, true); }
  await begin(w, null, 0.55);
}

// saved game
const ago = (t: number) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
loadMeta().then(m => {
  if (!m) return;
  $('#cont').hidden = false;
  $('#contName').textContent = m.name;
  $('#contInfo').textContent = `${m.phase === 'night' ? `Night ${m.night}` : `Day ${m.night + 1}`} of ${NIGHTS} · HQ ${Math.round(m.hp)}% · saved ${ago(m.savedAt)}`;
});
$('#contBtn').addEventListener('click', async () => {
  loading('Loading your game', 0.02, 'Opening your saved town…');
  const s = await loadAll();
  if (!s) { loading(null); $('#cont').hidden = true; return setStatus('That save couldn\'t be opened. Start a new game.', true); }
  if ((s.state as { v?: number }).v !== 2) { loading(null); $('#cont').hidden = true; clearSave(); return setStatus('That save is from an older version of Swarmfall, so it can\'t continue. Start a new game.', true); }
  await begin(s.world, s.state, 0.1).catch(fail);
});

// ---------- scene ----------
let W: World, G: Game, T: Town;
let renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, controls: MapControls, composer: EffectComposer | null = null, bloom: UnrealBloomPass | null = null;
let sun: THREE.DirectionalLight, hemi: THREE.HemisphereLight, ao: GTAOPass | null = null, sky: THREE.Mesh, skyU: { top: { value: THREE.Color }; horizon: { value: THREE.Color }; sunDir: { value: THREE.Vector3 }; sunCol: { value: THREE.Color } }, clouds: THREE.Group;
const fx = new Effects();
const low = matchMedia('(max-width: 700px)').matches || (navigator.hardwareConcurrency || 8) <= 4;
const isTest = /HeadlessChrome/.test(navigator.userAgent) && !location.search.includes('fx');
const touch = matchMedia('(pointer: coarse)').matches;
// A phone's best is the lighter look. Bigger screens may go up to the full look, but only if they prove fast enough.
const best = low || isTest ? 1 : 0;
let level = best;
const pace = new Pace();
const D = () => DETAIL[level];

async function begin(world: World, saved: unknown, from: number) {
  W = world;
  abort = null;
  $('#loadCancel').hidden = true;
  const title = saved ? 'Loading your game' : 'Building ' + W.name;
  loading(title, from, 'Preparing the 3D view…');
  const canvas = $<HTMLCanvasElement>('#view');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !low && !touch, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  scene = new THREE.Scene();
  scene.background = new THREE.Color('#a9c6dd');
  scene.fog = new THREE.Fog('#a9c6dd', W.radius * 1.4, W.radius * 4.5);
  camera = new THREE.PerspectiveCamera(42, 1, 2, 9000);

  if (touch && !low) TEX.aniso = 4;
  T = new Town(W, renderer.capabilities.getMaxAnisotropy());
  await T.build((f, label) => loading(title, from + (1 - from) * f * 0.97, label));
  scene.add(T.group, fx.group);
  G = new Game(W, T.roofH);
  G.log = addLog;
  (window as unknown as { swarm: unknown }).swarm = { G, T, scene, camera, get level() { return level; }, setLevel, choose, look: (x: number, y: number, z: number, tx: number, ty: number, tz: number) => { camera.position.set(x, y, z); controls.target.set(tx, ty, tz); controls.update(); } };

  hemi = new THREE.HemisphereLight('#dfeaf5', '#5d5246', 1.25);
  sun = new THREE.DirectionalLight('#fff1d6', 2.6);
  sun.position.set(-W.radius * 0.6, W.radius * 0.9, W.radius * 0.45);
  sun.castShadow = true;
  const sc = sun.shadow.camera;
  sc.left = sc.bottom = -W.radius - 40; sc.right = sc.top = W.radius + 40; sc.near = 10; sc.far = W.radius * 4;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6;
  scene.add(hemi, sun, sun.target);
  // gradient sky dome with a sun glow, and a few soft clouds
  skyU = { top: { value: new THREE.Color('#4f86c6') }, horizon: { value: new THREE.Color('#dce8ef') }, sunDir: { value: sun.position.clone().normalize() }, sunCol: { value: new THREE.Color('#fff3d6') } };
  sky = new THREE.Mesh(new THREE.SphereGeometry(6000, 32, 16), new THREE.ShaderMaterial({
    uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top; uniform vec3 horizon; uniform vec3 sunDir; uniform vec3 sunCol; varying vec3 vDir;
      void main(){ float h = clamp(vDir.y, 0.0, 1.0); vec3 c = mix(horizon, top, pow(h, 0.55));
        float s = max(dot(normalize(vDir), normalize(sunDir)), 0.0); c += sunCol * (pow(s, 600.0) * 2.0 + pow(s, 12.0) * 0.25);
        if (vDir.y < 0.0) c = horizon; gl_FragColor = vec4(c, 1.0); }`,
  }));
  sky.renderOrder = -10;
  scene.add(sky);
  scene.background = null;
  clouds = new THREE.Group();
  const cloudTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
    for (let i = 0; i < 14; i++) { const x = 30 + Math.random() * 68, y = 50 + Math.random() * 30, r = 18 + Math.random() * 22; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  for (let i = 0; i < 14; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, transparent: true, depthWrite: false, fog: false, opacity: 0.9 }));
    const a = Math.random() * Math.PI * 2, d = W.radius * (1.6 + Math.random() * 2.2);
    sp.position.set(Math.cos(a) * d, 260 + Math.random() * 260, Math.sin(a) * d);
    sp.scale.set(500 + Math.random() * 500, 200 + Math.random() * 160, 1);
    clouds.add(sp);
  }
  scene.add(clouds);
  renderer.shadowMap.needsUpdate = true;

  // HALO sites
  W.sites.forEach((s, i) => {
    const v = makeSite(s.kind, false);
    v.g.position.copy(V(s.c)); v.g.rotation.y = i;
    scene.add(v.g);
    siteViews.push(v);
  });

  controls = new MapControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.12;
  controls.minDistance = 60; controls.maxDistance = W.radius * 2.4;
  controls.minPolarAngle = 0.25; controls.maxPolarAngle = 1.2;
  controls.zoomToCursor = true;
  controls.target.set(0, 0, 0);
  camera.position.set(W.radius * 0.45, W.radius * 0.75, W.radius * 0.75);
  controls.update();

  addEventListener('resize', resize);
  const set = known(best);
  if (set != null || low || isTest) setLevel(set ?? best);
  else { loading(title, 0.99, 'Checking this screen…'); await choose(); }
  canvas.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY, performance.now()]; });
  canvas.addEventListener('pointerup', e => {
    if (!downAt) return;
    const moved = Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]);
    if (moved < 8 && performance.now() - downAt[2] < 500) tap(e.clientX, e.clientY);
    downAt = null;
  });
  $('#start').hidden = true;
  $('#game').hidden = false;
  last = performance.now();
  loading(null);
  $('#loadCancel').hidden = false;
  if (saved) {
    G.restore(saved as Parameters<Game['restore']>[0]);
    picking = false;
    $('#tools').hidden = false;
    syncTowers(); syncRoofs();
    drawZone();
    selectSquad(G.squads[0] || null);
    flyTo(G.byId.get(G.hq)!.c);
    addLog(G.phase === 'night' ? `Welcome back. Night ${G.night} is still going.` : `Welcome back. Day ${G.night + 1}, ${G.clock()}.`, 'good');
  } else {
    saveWorld(W);
    $('#hud').style.visibility = 'hidden';
    hint('Tap a building to make it your HQ. Tall buildings give your rooftop guns more range.');
  }
  setInterval(autosave, 5000);
  addEventListener('pagehide', autosave);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') autosave(); });
  requestAnimationFrame(loop);
}
function autosave() {
  if (!G || picking) return;
  if (G.over) { clearSave(); return; }
  saveGame(G.save(), { name: W.name, night: G.night, phase: G.phase, savedAt: Date.now(), demo: W.demo, hp: G.hqHp() });
}
let downAt: [number, number, number] | null = null;

function resize() {
  const w = innerWidth, h = innerHeight;
  const ratio = pixelRatio(level, w, h);
  renderer.setPixelRatio(ratio);
  renderer.setSize(w, h, false);
  if (composer && D().post) { composer.setPixelRatio(ratio); composer.setSize(w, h); ao?.setSize(w, h); } // the corner shading is soft, so it runs at CSS size
  camera.aspect = w / h; camera.updateProjectionMatrix();
}

// ---------- detail level ----------
/** The full look's extra passes. Only made when used: they take a lot of memory. */
function makePost() {
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  // soft shading where walls meet the ground and in the corners between buildings
  ao = new GTAOPass(scene, camera, innerWidth, innerHeight);
  ao.updateGtaoMaterial({ radius: 6, distanceExponent: 1.5, thickness: 4, scale: 1.2, samples: 12 });
  ao.blendIntensity = 0.85;
  // glows, labels and other see-through things aren't solid, so they mustn't cast this shading (it drew dark squares behind drones)
  const pass = ao, render = pass.render.bind(pass);
  ao.render = (...a: Parameters<typeof render>) => {
    const hid: THREE.Object3D[] = [];
    scene.traverseVisible(o => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && !Array.isArray(m) && (m.transparent || (o as THREE.Sprite).isSprite)) hid.push(o); });
    for (const o of hid) o.visible = false;
    render(...a);
    for (const o of hid) o.visible = true;
  };
  composer.addPass(ao);
  bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.7, 0.5, 0.92);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  lastK = -1; // sets the bloom for the time of day
}
function setLevel(n: number) {
  level = n;
  if (D().post && !composer) makePost();
  if (!D().post && composer) { for (const p of composer.passes) p.dispose(); composer.dispose(); composer = bloom = ao = null; }
  const size = Math.min(D().shadow, renderer.capabilities.maxTextureSize >= 8192 ? 4096 : 2048);
  if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); sun.shadow.map?.dispose(); sun.shadow.map = null; }
  for (const v of squadViews.values()) v.people.forEach(softShadow);
  document.body.classList.toggle('lite', !D().blur);
  renderer.shadowMap.needsUpdate = true;
  resize();
}
/** Real shadow or a soft spot, whichever this level uses. */
function softShadow(p: PersonView) {
  p.g.traverse(o => { if ((o as THREE.Mesh).isMesh && o !== p.shadow) o.castShadow = D().live; });
  p.shadow.visible = !D().live;
}
function draw() {
  T.updateTrees(camera.position, D().trees);
  if (composer) composer.render(); else renderer.render(scene, camera);
}
/** Time the opening view and settle on the best level that is quick enough. Starts in the middle, so slow devices never load the full look. */
async function choose() {
  const gl = renderer.getContext(), px = new Uint8Array(4);
  const time = () => { const a = performance.now(); draw(); renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - a; };
  const measure = async (n: number, warm: number) => {
    setLevel(n);
    // a device at rest runs its graphics slowly for a moment, so the first few frames don't count
    for (let i = 0; i < warm; i++) if (time() > 120 && i > 0) break;
    const t = [time(), time(), time()].sort((a, b) => a - b)[1];
    await new Promise(r => setTimeout(r, 0));
    return t;
  };
  const ENOUGH = 10; // milliseconds: leaves room in a 60-a-second frame for a busy night
  let t = await measure(1, 8);
  if (t < ENOUGH / 2) { if (await measure(0, 5) > ENOUGH) setLevel(1); }
  else while (t > ENOUGH && level < DETAIL.length - 1) t = await measure(level + 1, 3);
  settle(level);
}
function showLook() { $('#look').textContent = LOOK_NAME[look()]; $('#lookBtn').title = LOOK_NAME[look()]; }
$('#look').addEventListener('click', () => { nextLook(); showLook(); });
$('#lookBtn').addEventListener('click', () => {
  nextLook(); showLook();
  setLevel(known(best) ?? 1);
  addLog({ auto: 'Graphics: auto. Picks what this device can keep up with.', best: 'Graphics: best. Finest detail, may be slower.', smooth: 'Graphics: smooth. Less detail, runs faster.' }[look()]);
});
showLook();

// ---------- picking ----------
const ray = new THREE.Raycaster();
type Sel = { kind: 'b'; id: number } | { kind: 'site'; i: number } | null;
let sel: Sel = null, selSquad: Squad | null = null, picking = true;
let outline: THREE.LineSegments | null = null, rangeRing: THREE.Mesh | null = null;

function tap(x: number, y: number) {
  if (G.over) return;
  const ndc = new THREE.Vector2((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  if (!picking) {
    // squads first, by screen distance
    let bestS: Squad | null = null, bd = 34;
    for (const s of G.squads) {
      const p = V(s.pos, 3).project(camera);
      const d = Math.hypot((p.x + 1) / 2 * innerWidth - x, (1 - p.y) / 2 * innerHeight - y);
      if (d < bd) { bd = d; bestS = s; }
    }
    if (bestS) { select(null); selectSquad(bestS); return; }
    const hits = ray.intersectObjects(siteViews.map(s => s.g), true);
    if (hits.length) {
      const i = siteViews.findIndex(s => { let o: THREE.Object3D | null = hits[0].object; while (o) { if (o === s.g) return true; o = o.parent; } return false; });
      if (i >= 0) { select({ kind: 'site', i }); return; }
    }
  }
  const hits = ray.intersectObjects(T.pickMeshes, false);
  if (hits.length && hits[0].faceIndex != null) {
    const id = T.buildingAt(hits[0].object, hits[0].faceIndex);
    if (id != null) { select({ kind: 'b', id }); return; }
  }
  // ground: walk the selected squad there
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), pt = new THREE.Vector3();
  if (selSquad && !picking && ray.ray.intersectPlane(plane, pt) && Math.hypot(pt.x, pt.z) < W.radius) {
    G.send(selSquad, [pt.x, -pt.z], 'walk');
    addLog(`Squad ${selSquad.id} on the move.`);
    return;
  }
  select(null);
}

function select(s: Sel) {
  sel = s;
  expanded = false;
  if (s && !picking) {
    const c = s.kind === 'b' ? G.byId.get(s.id)!.c : W.sites[s.i].c;
    frame(c);
  }
  if (outline) { scene.remove(outline); outline.geometry.dispose(); outline = null; }
  if (s?.kind === 'b') { outline = T.outline(G.byId.get(s.id)!); outline.renderOrder = 20; scene.add(outline); }
  updateRangeRing();
  renderSheet(true);
}
function selectSquad(s: Squad | null) { selSquad = s; squadInfo = false; renderSquads(true); renderSheet(true); }

function updateRangeRing() {
  if (rangeRing) { scene.remove(rangeRing); rangeRing.traverse(o => (o as THREE.Mesh).geometry?.dispose()); rangeRing = null; }
  if (sel?.kind !== 'b' || !G.towers.has(sel.id)) return;
  const id = sel.id, t = G.towers.get(id)!, R = G.towerRange(id), c = G.byId.get(id)!.c;
  const col = t.kind === 'jammer' ? '#b08cff' : '#3fe0c5';
  // what this gun can actually see at drone height: buildings cut the fan short
  const fan = t.kind === 'jammer' ? Array.from({ length: 64 }, (_, k) => [c[0] + Math.cos(k / 64 * 6.283) * R, c[1] + Math.sin(k / 64 * 6.283) * R] as XY) : G.hm.coverage(c, G.eye(id), 22, R);
  const shape = new THREE.Shape(fan.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ShapeGeometry(shape); g.rotateX(-Math.PI / 2);
  rangeRing = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.16, depthWrite: false }));
  rangeRing.position.y = 1.3;
  const edge = new THREE.Line(new THREE.BufferGeometry().setFromPoints([...fan, fan[0]].map(p => V(p, 0))), new THREE.LineBasicMaterial({ color: col }));
  rangeRing.add(edge);
  scene.add(rangeRing);
}

// ---------- sheet ----------
const sheet = $('#sheet');
sheet.addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest('button');
  if (b && !b.disabled) act(b.dataset.a!, b.dataset.v);
});
function act(a: string, v?: string) {
  if (a === 'expand') { expanded = !expanded; renderSheet(true); return; }
  if (a === 'close') { if (sel) select(null); else { squadInfo = false; renderSheet(true); } return; }
  if (a === 'hq' && sel?.kind === 'b') {
    G.setHQ(sel.id); picking = false; hint(''); $('#hud').style.visibility = ''; $('#tools').hidden = false;
    autosave();
    syncTowers(); drawZone();
    const c = G.byId.get(G.hq)!.c;
    select(null); selectSquad(G.squads[0]);
    flyTo(c);
    setTimeout(() => hint('Tap a building to secure it with Squad 1. Secured roofs can hold guns.'), 600);
    setTimeout(() => hint(''), 8000);
    return;
  }
  const sq = selSquad;
  if (a === 'mode' && sq) { sq.mode = sq.mode === 'fight' ? 'hold' : 'fight'; }
  if (a === 'indoors' && sq) { G.hide(sq); addLog(`Squad ${sq.id} heading indoors.`); }
  if (a === 'out' && sq) { G.leave(sq); }
  if (a === 'heal' && sq) G.heal(sq);
  if (sel?.kind === 'b') {
    const id = sel.id;
    if (a === 'secure' && sq) { G.secure(sq, id); addLog(`Squad ${sq.id} heading to ${G.label(id)}.`); }
    if (a === 'hidehere' && sq) { G.hide(sq, id); addLog(`Squad ${sq.id} going to hide in ${G.label(id)}.`); }
    if (a === 'build') { if (G.build(id, v as TowerKind)) { syncTowers(); updateRangeRing(); } }
    if (a === 'upgrade') { if (G.upgrade(id)) { syncTowers(); updateRangeRing(); } }
    if (a === 'fire') { G.setMode(id, v as FireMode); syncTowers(); }
    if (a === 'repair') G.repair(id);
    if (a === 'radio') G.radio();
  } else if (sel?.kind === 'site' && a === 'sabotage' && sq) { G.sabotage(sq, sel.i); addLog(`Squad ${sq.id} going for ${W.sites[sel.i].name}.`); }
  renderSheet(true); renderSquads(true);
}
const btn = (a: string, label: string, ok = true, v = '', sub = '', cls = '') =>
  `<button data-a="${a}" data-v="${v}" class="${cls}" ${ok ? '' : 'disabled'}><span>${esc(label)}</span>${sub ? `<small>${esc(sub)}</small>` : ''}</button>`;
const bar = (label: string, f: number, col = '#3fe0c5') =>
  `<div class="bar"><span>${esc(label)}</span><i><b style="width:${Math.max(0, Math.min(1, f)) * 100}%;background:${col}"></b></i></div>`;
let sheetSig = '';
let expanded = false, squadInfo = false;
function renderSheet(force = false) {
  const show = !!sel || (!!selSquad && squadInfo);
  $('#game').classList.toggle('sheet-open', show);
  renderCmd();
  if (!show) { sheet.hidden = true; sheetSig = ''; return; }
  const sq = selSquad;
  const sig = JSON.stringify([sel, expanded, squadInfo, G.scrap, G.parts, G.meds, sq && [sq.id, sq.task, sq.mode, sq.inside, sq.progress > 0, sq.members.map(m => Math.round(m.hp / 5))], G.phase,
    sel?.kind === 'b' ? [G.secured.has(sel.id), G.towers.get(sel.id)?.level, G.towers.get(sel.id)?.mode, G.towers.get(sel.id)?.jammed, Math.round((G.bhp.get(sel.id)?.hp || 0) / 5), G.confirmed.has(sel.id), G.radioCalls] : sel ? G.mastDown.has(sel.i) : 0]);
  if (!force && sig === sheetSig) return;
  sheetSig = sig;
  sheet.hidden = false;
  sheet.classList.toggle('compact', !expanded);
  // header: title line + handle; then the main actions; then details (shown when expanded)
  let title = '', sub = '', chip = '', acts = '', more = '';
  if (sel?.kind === 'b') {
    const b = G.byId.get(sel.id)!, id = sel.id, t = G.towers.get(id);
    const roof = Math.round(T.roofH.get(id) || 0);
    const held = G.secured.has(id), ruined = G.ruined.has(id);
    title = b.name || ROLE_NAME[b.role];
    sub = `${ROLE_NAME[b.role]} · roof ${roof} m${id === G.hq ? ' · HQ' : ruined ? ' · destroyed' : t ? ` · ${TOWERS[t.kind].name} L${t.level}` : held ? ' · secured' : ''}`;
    if (held) chip = G.confirmed.has(id) ? '<span class="chip bad">Found by HALO</span>' : '<span class="chip ok">Hidden</span>';
    if (picking) {
      acts = btn('hq', 'Set up HQ here', true, '', '', 'primary');
      more = '<p class="note">Tall buildings near the middle of town see the most sky.</p>';
    } else if (ruined) {
      more = '<p class="note">HALO flattened this. Nothing left to hold.</p>';
    } else if (!held) {
      const inZ = G.inZone(id);
      const why = G.phase === 'night' ? 'Wait for dawn' : !inZ ? 'Outside your zone' : !sq ? 'Pick a squad first' : `Squad ${sq.id} · ${Math.round(G.secureTime(id))} s`;
      acts = btn('secure', 'Secure', G.phase === 'day' && inZ && !!sq, '', why, 'primary');
      more = '<p class="note">Securing gives scrap, parts and sometimes medkits or a survivor, and a rooftop for a gun.</p>';
    } else {
      const hp = G.bhp.get(id)!;
      if (!t) {
        acts = (Object.keys(TOWERS) as TowerKind[]).map(k => {
          const c = G.buildCost(k);
          return btn('build', TOWERS[k].name.split(' ')[0], G.scrap >= c.scrap && G.parts >= c.parts, k, `${c.scrap}s${c.parts ? ` ${c.parts}p` : ''}`);
        }).join('');
        more += `<p class="note">Netter: fast shots. Flak: hits groups. Jammer: slows drones, never gives the roof away. This roof adds ${Math.round(roof * 1.5)} m of range.</p>`;
      } else {
        if (t.kind !== 'jammer') acts = `<div class="seg">${(['free', 'return', 'hold'] as FireMode[]).map(m => `<button data-a="fire" data-v="${m}" class="${t.mode === m ? 'on' : ''}">${{ free: 'Fire', return: 'Return', hold: 'Hold' }[m]}</button>`).join('')}</div>`;
        const up = G.upgradeCost(t);
        acts += t.level < 3 ? btn('upgrade', `Level ${t.level + 1}`, G.scrap >= up.scrap && G.parts >= up.parts, '', `${up.scrap}s ${up.parts}p`) : '';
        more += `<p class="note">${esc(t.kind === 'jammer' ? TOWERS.jammer.text : FIRE_MODES[t.mode].text)}${t.jammed ? ' <b class="warn">Jammed right now.</b>' : ''} Range ${Math.round(G.towerRange(id))} m.</p>`;
      }
      if (sq) acts += sq.inside === id ? btn('out', 'Come out', true, '', `Squad ${sq.id}`) : btn('hidehere', 'Hide here', true, '', `Squad ${sq.id}`);
      if (hp.hp < hp.max) acts += btn('repair', 'Repair', G.scrap >= 20, '', '20s');
      if (id === G.hq) acts += btn('radio', 'Radio', G.phase === 'day' && G.scrap >= 20, '', G.phase === 'day' ? `20s${G.radioCalls ? ` · ${G.radioCalls} out` : ''}` : 'Day only');
      more = bar('Building', hp.hp / hp.max, hp.hp / hp.max < 0.35 ? '#ff4d5e' : '#3fe0c5') + more;
    }
  } else if (sel?.kind === 'site') {
    const st = W.sites[sel.i], down = G.mastDown.has(sel.i);
    title = st.name; sub = `${st.kind === 'mast' ? 'HALO phone mast' : 'HALO substation'} · ${down ? 'offline' : 'active'}`;
    if (st.kind === 'mast' && !down) {
      acts = btn('sabotage', 'Sabotage', G.phase === 'day' && !!sq, '', sq ? `Squad ${sq.id} · 15 s` : 'Pick a squad', 'primary');
      more = '<p class="note">HALO sees less around a dead mast and sends fewer spotters, but it hears it go down.</p>';
    } else more = `<p class="note">${st.kind === 'substation' ? 'Drones launch from here. Too well guarded to attack.' : 'Out of action.'}</p>`;
  } else if (sq) {
    title = `Squad ${sq.id}`;
    sub = sq.inside != null ? `Indoors at ${G.label(sq.inside)}` : sq.d < sq.total ? 'On the move' : sq.task === 'secure' ? 'Securing' : 'In the open';
    more = sq.members.map(m => bar(m.name, m.hp / 100, m.hp < 35 ? '#ff4d5e' : m.hp < 70 ? '#ffc857' : '#3fe0c5')).join('');
    more += '<p class="note">Squads shoot drones they can see unless told to hold fire. Indoors they are safe from hunters but can\'t shoot.</p>';
  }
  sheet.innerHTML = `<button class="handle" data-a="expand" aria-label="${expanded ? 'Show less' : 'Show more'}"><i></i></button>
    <header><div class="ttl"><h2>${esc(title)}</h2>${chip}</div><button class="x" data-a="close" aria-label="Close">✕</button></header>
    <p class="sub">${esc(sub)}</p>${acts ? `<div class="acts">${acts}</div>` : ''}<div class="more">${more}</div>`;
}

// ---------- squad command bar ----------
const cmd = $('#cmd');
cmd.addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest('button');
  if (!b || b.disabled) return;
  if (b.dataset.a === 'info') { squadInfo = true; expanded = true; renderSheet(true); return; }
  act(b.dataset.a!);
});
let cmdSig = '';
function renderCmd() {
  const sq = selSquad;
  const show = !!sq && !sel && !squadInfo && !picking;
  cmd.hidden = !show;
  if (!show || !sq) { cmdSig = ''; return; }
  const html = `<span class="who">Squad ${sq.id}<small>${sq.inside != null ? 'Indoors' : sq.d < sq.total ? 'Moving' : 'Tap the map to order'}</small></span>`
    + btn('mode', sq.mode === 'fight' ? 'Firing' : 'Holding', true, '', '', sq.mode === 'fight' ? 'on' : '')
    + (sq.inside != null ? btn('out', 'Come out') : btn('indoors', 'Indoors', G.secured.size > 0))
    + btn('heal', `Heal ${G.meds}`, G.meds > 0 && sq.members.some(m => m.hp < 100))
    + btn('info', 'Info');
  if (html !== cmdSig) { cmd.innerHTML = html; cmdSig = html; }
}

// ---------- squads bar ----------
const squadBar = $('#squads');
squadBar.addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest('button');
  if (!b) return;
  const s = G.squads.find(q => q.id === +b.dataset.id!) || null;
  if (s && s === selSquad && !sel) { selectSquad(null); return; }
  if (sel) select(null);
  selectSquad(s);
  if (s) flyTo(s.inside != null ? G.door(s.inside) : s.pos);
});
let squadSig = '';
function renderSquads(force = false) {
  if (picking) { squadBar.innerHTML = ''; return; }
  const html = G.squads.map(s => {
    const st = s.inside != null ? 'Indoors' : s.d < s.total ? (s.task === 'hide' ? 'Going in' : 'Walking') : s.task === 'secure' ? `Securing ${Math.round(s.progress * 100)}%` : s.task === 'sabotage' ? `Sabotage ${Math.round(s.progress * 100)}%` : s.aim ? 'Firing' : 'Ready';
    const pips = s.members.map(m => `<i class="pip" style="background:${m.hp < 35 ? '#ff4d5e' : m.hp < 70 ? '#ffc857' : '#3fe0c5'}"></i>`).join('');
    return `<button data-id="${s.id}" class="${s === selSquad ? 'on' : ''}"><strong>S${s.id} ${pips}</strong><span>${st}</span></button>`;
  }).join('');
  if (force || html !== squadSig) { squadBar.innerHTML = html; squadSig = html; }
}

// ---------- HUD ----------
$('#go').addEventListener('click', () => G.startNight());
const GUN_ORDER: FireMode[] = ['free', 'return', 'hold'];
let gunsAll: FireMode = 'free';
$('#guns').addEventListener('click', () => {
  gunsAll = GUN_ORDER[(GUN_ORDER.indexOf(gunsAll) + 1) % 3];
  G.allModes(gunsAll); syncTowers();
  $('#guns').textContent = 'All guns: ' + FIRE_MODES[gunsAll].name.toLowerCase();
  renderSheet(true);
});
let intelOn = false;
$('#intel').addEventListener('click', () => { intelOn = !intelOn; $('#intel').classList.toggle('on', intelOn); if (intelOn) syncIntel(); if (intelPlane) intelPlane.visible = intelOn; });
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function renderHUD() {
  $('#clock').textContent = G.phase === 'day' ? `Day ${G.night + 1} · ${G.clock()}` : `Night ${G.night} of ${NIGHTS}`;
  $('#phase').textContent = G.phase === 'day' ? `Dusk in ${Math.ceil(DAY_LEN - G.t)}s` : `Dawn in ${mmss(G.nightLeft())} · ${G.hostile()} drones`;
  $('#phase').className = G.phase === 'night' ? 'night' : '';
  $('#go').hidden = G.phase !== 'day' || picking;
  $('#res').innerHTML = `<span><small>Scrap</small>${G.scrap}</span><span><small>Parts</small>${G.parts}</span><span><small>Medkits</small>${G.meds}</span>`;
  ($('#hp b') as HTMLElement).style.width = G.hqHp() + '%';
  ($('#signal b') as HTMLElement).style.width = Math.min(100, (G.susAt(G.hqC) / 2) * 100) + '%';
}
// ---------- log ----------
const logEl = $('#log');
const history: { msg: string; kind: string; when: string }[] = [];
function addLog(msg: string, kind = '') {
  history.unshift({ msg, kind, when: G ? (G.phase === 'day' ? `Day ${G.night + 1} ${G.clock()}` : `Night ${G.night}`) : '' });
  if (history.length > 60) history.pop();
  if (!$('#history').hidden) renderHistory();
  if (kind === 'halo' || kind === 'story') { toast(msg, kind); return; }
  const p = document.createElement('p');
  p.className = kind; p.textContent = msg;
  logEl.prepend(p);
  while (logEl.children.length > 2) logEl.lastChild!.remove();
  setTimeout(() => p.classList.add('old'), 5000);
  setTimeout(() => p.remove(), 6200);
}
function renderHistory() {
  $('#history .list').innerHTML = history.map(h => `<p class="${h.kind}"><small>${esc(h.when)}</small>${esc(h.msg)}</p>`).join('') || '<p>Nothing yet.</p>';
}
$('#logBtn').addEventListener('click', () => { const h = $('#history'); h.hidden = !h.hidden; if (!h.hidden) renderHistory(); });
$('#history').addEventListener('click', e => { if ((e.target as HTMLElement).closest('[data-a=closelog]')) $('#history').hidden = true; });
$('#hqBtn').addEventListener('click', () => { if (G?.hq) frame(G.hqC); });
function toast(msg: string, kind: string) { const t = $('#toast'); t.textContent = msg; t.className = 'show ' + kind; setTimeout(() => t.classList.remove('show'), 6500); }
function hint(msg: string) { const h = $('#hint'); h.textContent = msg; h.hidden = !msg; }

let speed = 1;
$('#speed').addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest('button');
  if (!b) return;
  speed = +b.dataset.s!;
  document.querySelectorAll('#speed button').forEach(x => x.classList.toggle('on', x === b));
});

// ---------- camera moves ----------
let fly: { from: THREE.Vector3; to: THREE.Vector3; t: number } | null = null;
function flyTo(p: XY) { fly = { from: controls.target.clone(), to: V(p), t: 0 }; }
/** Bring a point into view above the bottom card: aim a little in front of it. */
function frame(p: XY) {
  const f = new THREE.Vector3().subVectors(controls.target, camera.position).setY(0).normalize();
  const d = camera.position.distanceTo(controls.target);
  const k = innerHeight < 700 ? 0.22 : 0.12;
  const to = V(p).addScaledVector(f, -d * k);
  fly = { from: controls.target.clone(), to, t: 0 };
}

// ---------- world → view sync ----------
const siteViews: ReturnType<typeof makeSite>[] = [];
const droneViews = new Map<number, DroneView>();
const squadViews = new Map<number, { people: PersonView[]; ring: THREE.Mesh; badge: THREE.Sprite; phase: number }>();
const towerViews = new Map<number, { v: TowerView; key: string }>();
const spotted = new Map<number, THREE.Sprite>();
let zoneMesh: THREE.Mesh | null = null, dashTex: THREE.CanvasTexture | null = null;
let intelPlane: THREE.Mesh | null = null, intelTex: THREE.DataTexture | null = null;

/** The town's shadows are drawn once and kept. They are only drawn again when something that casts one has changed. */
function refreshShadows() {
  if (D().live && (G.phase === 'night' && G.towers.size || G.squads.some(s => s.inside == null))) renderer.shadowMap.needsUpdate = true;
}
function syncTowers() {
  const dirty = () => { renderer.shadowMap.needsUpdate = true; };
  for (const [id, tv] of towerViews) if (!G.towers.has(id)) { scene.remove(tv.v.g); towerViews.delete(id); dirty(); }
  for (const [id, t] of G.towers) {
    const key = t.kind + t.level;
    let cur = towerViews.get(id);
    if (cur?.key !== key) {
      if (cur) scene.remove(cur.v.g);
      const v = makeTower(t.kind, t.level, id === G.hq);
      v.g.position.copy(V(G.byId.get(id)!.c, T.roofH.get(id) || 6));
      scene.add(v.g);
      cur = { v, key };
      towerViews.set(id, cur);
      dirty();
    }
    cur.v.lamp.material = modeMat(t.kind === 'jammer' ? 'free' : t.mode);
  }
}
const roofState = new Map<number, string>();
function syncRoofs() {
  for (const b of W.buildings) {
    const id = b.id;
    const st = G.ruined.has(id) ? 'r' : id === G.hq ? 'h' : G.secured.has(id) ? 's' : '';
    if ((roofState.get(id) || '') === st) continue;
    roofState.set(id, st);
    if (st === 'r') T.setRoofTint(id, 0.75, '#1a1412'); else T.setRoofTint(id, st === 'h' ? 0.9 : st === 's' ? 0.35 : 0);
    if (st === 'r' || st === 's') drawZone();
  }
  // HALO's "found you" markers
  for (const [id, sp] of spotted) if (!G.confirmed.has(id) || !G.secured.has(id)) { scene.remove(sp); spotted.delete(id); }
  for (const id of G.confirmed) if (G.secured.has(id) && !spotted.has(id)) {
    const sp = eyeSprite();
    sp.position.copy(V(G.byId.get(id)!.c, (T.info.get(id)?.top || 10) + 9));
    scene.add(sp); spotted.set(id, sp);
  }
}
let eyeTex: THREE.CanvasTexture | null = null;
function eyeSprite() {
  if (!eyeTex) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d')!;
    g.fillStyle = '#ff3b4a'; g.beginPath(); g.arc(32, 32, 28, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(32, 32, 18, 11, 0, 0, 7); g.fill();
    g.fillStyle = '#1a0a0d'; g.beginPath(); g.arc(32, 32, 7, 0, 7); g.fill();
    eyeTex = new THREE.CanvasTexture(c); eyeTex.colorSpace = THREE.SRGBColorSpace;
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: eyeTex, depthTest: false, transparent: true }));
  s.scale.setScalar(7); s.renderOrder = 12;
  return s;
}
function badgeSprite(text: string) {
  const c = document.createElement('canvas'); c.width = 96; c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#3fe0c5'; g.beginPath(); g.roundRect(4, 8, 88, 48, 24); g.fill();
  g.fillStyle = '#04201b'; g.font = '700 30px Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 48, 33);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.scale.set(9, 6, 1); s.renderOrder = 12;
  return s;
}
function dashTexture() {
  if (dashTex) return dashTex;
  const c = document.createElement('canvas'); c.width = 64; c.height = 8;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff'; g.fillRect(0, 0, 36, 8);
  dashTex = new THREE.CanvasTexture(c); dashTex.wrapS = THREE.RepeatWrapping;
  return dashTex;
}
function drawZone() {
  if (!G.hq) return;
  if (zoneMesh) { scene.remove(zoneMesh); zoneMesh.geometry.dispose(); }
  const R = G.zoneRadius();
  const pts: XY[] = Array.from({ length: 121 }, (_, i) => { const a = (i / 120) * Math.PI * 2; return [G.hqC[0] + Math.cos(a) * R, G.hqC[1] + Math.sin(a) * R] as XY; });
  zoneMesh = new THREE.Mesh(Town.ribbon(pts, 2, 0.8, false, 10),
    new THREE.MeshBasicMaterial({ color: '#3fe0c5', map: dashTexture(), transparent: true, opacity: 0.75, depthWrite: false }));
  scene.add(zoneMesh);
}
/** HALO view: a red heat map of what HALO suspects, laid on the town. */
function syncIntel() {
  const n = G.susN;
  if (!intelPlane) {
    intelTex = new THREE.DataTexture(new Uint8Array(n * n * 4), n, n, THREE.RGBAFormat);
    intelTex.magFilter = THREE.LinearFilter; intelTex.minFilter = THREE.LinearFilter;
    const size = n * G.SC;
    const g = new THREE.PlaneGeometry(size, size); g.rotateX(-Math.PI / 2);
    intelPlane = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: intelTex, transparent: true, depthWrite: false, opacity: 0.85 }));
    const o = W.radius + 40;
    intelPlane.position.set(-o + size / 2, 1.6, -(-o + size / 2));
    intelPlane.renderOrder = 2;
    intelPlane.visible = intelOn;
    scene.add(intelPlane);
  }
  const data = intelTex!.image.data as Uint8Array;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const v = Math.min(1, G.sus[j * n + i] / 1.5);
    const k = (j * n + i) * 4; // plane v runs north, matching cell j
    data[k] = 255; data[k + 1] = Math.round(70 * (1 - v)); data[k + 2] = 70; data[k + 3] = v < 0.04 ? 0 : Math.round(60 + v * 150);
  }
  intelTex!.needsUpdate = true;
}

function syncUnits(dt: number, time: number) {
  const live = new Set<number>();
  for (const d of G.drones) {
    live.add(d.id);
    let v = droneViews.get(d.id);
    if (!v) { v = makeDrone(d.kind); scene.add(v.g, v.shadow); if (v.bar) scene.add(v.bar.bg, v.bar.fg); droneViews.set(d.id, v); }
    const bob = Math.sin(time * 3 + d.id) * 0.5;
    v.g.position.set(d.pos[0], d.alt + bob, -d.pos[1]);
    const yaw = Math.atan2(d.dir[0], d.dir[1]);
    v.g.rotation.set(0, yaw, 0);
    v.g.rotateX(d.state === 'attack' ? 0.3 : 0.15);
    for (const r of v.rotors) r.rotation.y += dt * 40;
    v.shadow.position.set(d.pos[0], 0.9, -d.pos[1]);
    if (v.bar) {
      const w = d.kind === 'mother' ? 22 : 7, y = d.alt + (d.kind === 'mother' ? 12 : 5);
      v.bar.bg.position.set(d.pos[0] - w / 2, y, -d.pos[1]); v.bar.bg.scale.set(w, 0.9, 1);
      v.bar.fg.position.set(d.pos[0] - w / 2, y, -d.pos[1]); v.bar.fg.scale.set(w * Math.max(0, d.hp / d.max), 0.9, 1);
    }
  }
  for (const [id, v] of droneViews) if (!live.has(id)) { scene.remove(v.g, v.shadow); if (v.bar) scene.remove(v.bar.bg, v.bar.fg); droneViews.delete(id); }

  for (const s of G.squads) {
    let v = squadViews.get(s.id);
    if (!v) {
      const people = [0, 1, 2].map(i => makePerson(i + s.id));
      people.forEach(softShadow);
      const ring = new THREE.Mesh(new THREE.RingGeometry(4.6, 5.4, 32), new THREE.MeshBasicMaterial({ color: '#3fe0c5', transparent: true, opacity: 0.9, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2;
      const badge = badgeSprite('S' + s.id);
      scene.add(ring, badge, ...people.map(p => p.g));
      v = { people, ring, badge, phase: 0 };
      squadViews.set(s.id, v);
    }
    const inside = s.inside != null;
    const busy = !inside && s.d >= s.total && (s.task === 'secure' || s.task === 'sabotage') && s.progress > 0;
    if (s.walking) v.phase += dt * 9;
    const face = s.aim ? [s.aim[0] - s.pos[0], s.aim[1] - s.pos[1]] : s.dir;
    const yaw = Math.atan2(face[0], face[1]);
    const offs: XY[] = [[0, 1.6], [-1.8, -1.2], [1.8, -1.2]];
    v.people.forEach((p, i) => {
      const alive = i < s.members.length;
      p.g.visible = alive && !inside && (!busy || i === 0);
      const o = offs[i], c = Math.cos(yaw), sn = Math.sin(yaw);
      const ox = o[0] * c + o[1] * sn, oy = -o[0] * sn + o[1] * c;
      p.g.position.set(s.pos[0] + ox * 2, 0.45, -(s.pos[1] + oy * 2));
      p.g.rotation.y = yaw;
      const sw = s.walking ? Math.sin(v!.phase + i * 1.3) * 0.7 : 0;
      p.legL.rotation.x = sw; p.legR.rotation.x = -sw;
      p.armL.rotation.x = s.aim ? -1.4 : -sw * 0.8; p.armR.rotation.x = s.aim ? -1.4 : sw * 0.8;
    });
    v.ring.visible = !inside;
    v.ring.position.set(s.pos[0], 0.9, -s.pos[1]);
    (v.ring.material as THREE.MeshBasicMaterial).color.set(s === selSquad ? '#ffffff' : avgHp(s) < 40 ? '#ff4d5e' : '#3fe0c5');
    v.ring.scale.setScalar(busy ? 1 + Math.sin(time * 4) * 0.1 : 1);
    // a badge over the building they're hiding in
    v.badge.visible = inside;
    if (inside) v.badge.position.copy(V(G.byId.get(s.inside!)!.c, (T.info.get(s.inside!)?.top || 10) + (G.confirmed.has(s.inside!) ? 17 : 9)));
  }
  for (const [id, v] of squadViews) if (!G.squads.some(s => s.id === id)) { scene.remove(v.ring, v.badge, ...v.people.map(p => p.g)); squadViews.delete(id); }

  for (const [id, tv] of towerViews) {
    const t = G.towers.get(id);
    if (!t) continue;
    tv.v.lamp.visible = !t.jammed || Math.sin(time * 14) > 0;
    if (t.kind === 'jammer') { if (tv.v.spin) tv.v.spin.rotation.z += dt * 2; continue; }
    const cur = tv.v.head.rotation.y;
    let diff = t.aim - cur; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    tv.v.head.rotation.y = cur + diff * Math.min(1, dt * 10);
  }
  siteViews.forEach((sv, i) => {
    const down = G.mastDown.has(i);
    sv.light.visible = !down && Math.sin(time * 4 + i) > -0.2;
    if (down && sv.g.rotation.z === 0) { sv.g.rotation.z = 0.35; renderer.shadowMap.needsUpdate = true; }
  });
  for (const f of G.fx) { if (f.kind === 'shot' && f.b) fx.shot(f.a, f.b, f.tk || 'netter'); else if (f.kind === 'boom') fx.boom(f.a, f.size); }
  G.fx.length = 0;
  fx.update(dt);
  if (dashTex) dashTex.offset.x -= dt * 0.8;
}

// ---------- day / night ----------
const DAY_SKY = new THREE.Color('#cfdde6'), NIGHT_SKY = new THREE.Color('#121c36'), DUSK = new THREE.Color('#d98a5b');
let lastK = -1;
function lighting() {
  const k = G.darkness();
  if (Math.abs(k - lastK) < 0.005) return;
  lastK = k;
  const sky = DAY_SKY.clone().lerp(DUSK, Math.sin(Math.min(1, k * 1.6) * Math.PI) * 0.5).lerp(NIGHT_SKY, Math.max(0, k * 1.3 - 0.3));
  (scene.fog as THREE.Fog).color.copy(sky);
  skyU.horizon.value.copy(sky);
  skyU.top.value.set('#4f86c6').lerp(new THREE.Color('#05070f'), Math.min(1, k * 1.2));
  skyU.sunCol.value.set('#fff3d6').multiplyScalar(Math.max(0, 1 - k * 1.4));
  for (const c of clouds.children) (c as THREE.Sprite).material.opacity = 0.9 * (1 - k * 0.85);
  clouds.rotation.y += 0.0004;
  sun.intensity = 2.6 * (1 - k) + 1.0 * k;
  sun.color.set('#fff1d6').lerp(new THREE.Color('#7f9cff'), k);
  hemi.intensity = 1.25 * (1 - k) + 0.75 * k;
  hemi.color.set('#dfeaf5').lerp(new THREE.Color('#5a6fae'), k);
  hemi.groundColor.set('#5d5246').lerp(new THREE.Color('#1c2236'), k);
  renderer.toneMappingExposure = 1.05 - k * 0.1;
  if (bloom) bloom.strength = 0.45 + k * 0.55;
  T.setNight(k);
}

// ---------- loop ----------
let last = performance.now(), hudT = 0, slowT = 0, time = 0, lastPhase = '';
function loop() {
  const now = performance.now();
  const real = (now - last) / 1000, dt = Math.min(0.1, real);
  last = now; time += dt;
  if (clouds) clouds.rotation.y += dt * 0.004;
  if (!picking && !G.over && speed > 0) {
    let left = dt * speed;
    while (left > 0) { const s = Math.min(0.05, left); G.step(s); left -= s; }
    if (G.phase !== lastPhase) { lastPhase = G.phase; autosave(); }
  }
  if (fly) {
    fly.t = Math.min(1, fly.t + dt * 1.8);
    const e = 1 - Math.pow(1 - fly.t, 3);
    const nt = fly.from.clone().lerp(fly.to, e), delta = nt.clone().sub(controls.target);
    controls.target.add(delta); camera.position.add(delta);
    if (fly.t >= 1) fly = null;
  }
  // keep the view over the board
  const R = W.radius;
  const tl = Math.hypot(controls.target.x, controls.target.z);
  if (tl > R) { const k = R / tl; const d = new THREE.Vector3(controls.target.x * (k - 1), 0, controls.target.z * (k - 1)); controls.target.add(d); camera.position.add(d); }
  controls.update();
  if (!picking) syncUnits(dt, time);
  slowT += dt;
  if (!picking && slowT > 0.4) { slowT = 0; syncTowers(); syncRoofs(); refreshShadows(); if (intelOn) syncIntel(); }
  lighting();
  hudT += dt;
  if (hudT > 0.2) { hudT = 0; if (!picking) { renderHUD(); renderSquads(); } renderSheet(); }
  draw();
  if (!isTest) { const n = pace.judge(real, level); if (n != null) { setLevel(n); settle(n); } }
  if (G.over) return endScreen();
  requestAnimationFrame(loop);
}

function endScreen() {
  clearSave();
  const e = $('#end');
  e.hidden = false; e.classList.toggle('win', G.over === 'win');
  $('#end h2').textContent = G.over === 'win' ? 'Lights out, HALO' : 'The swarm wins';
  $('#end p').textContent = G.over === 'win'
    ? `${W.name} held for all ${NIGHTS} nights. The Mothership is scrap and HALO has gone quiet.`
    : `HALO broke through on night ${G.night} in ${W.name}.`;
  $('#share').textContent = G.over === 'win'
    ? `I held ${W.name} against HALO for ${NIGHTS} nights. #Swarmfall`
    : `HALO took ${W.name} on night ${G.night}. How long does your town last? #Swarmfall`;
}
$('#again').addEventListener('click', () => location.reload());

// ---------- the phone's back button ----------
// The snippet in index.html calls this. Leaving a town takes two presses, and the game is saved first.
let backAt = 0;
(window as unknown as { pfBack: unknown }).pfBack = {
  deep: () => !$('#loading').hidden || !$('#game').hidden,
  go() {
    if (!$('#loading').hidden) { if (!$('#loadCancel').hidden) $('#loadCancel').click(); return; }
    if (!$('#end').hidden) return location.reload();
    if (!$('#history').hidden) { $('#history').hidden = true; return; }
    if (sel || squadInfo) return act('close');
    if (Date.now() - backAt < 4000) { autosave(); return location.reload(); }
    backAt = Date.now(); toast(picking ? 'Go back again to pick another town.' : 'Go back again to leave. Your game is saved.', '');
  },
};
$('#copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('#share').textContent || ''); $('#copy').textContent = 'Copied'; } catch { $('#copy').textContent = 'Couldn\'t copy'; }
});
void dist; void DRONES;
