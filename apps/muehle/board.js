// The 3D board: a square field with a post mill in the middle, seen through an isometric camera.
// It knows where things are and how they move, but none of the rules of whose turn it is.
import * as T from './vendor/three.js';
import { POINTS, NEIGHBOURS, MILLS, count } from './rules.js';
import { createWorld, painted, at, RADIUS, YARD_Z, YARD_Y } from './world.js';

const STONE_R = 0.35, STONE_H = 0.18, GROUND = 0.062;
const ISO = Math.atan(1 / Math.SQRT2);          // true isometric height, 35.26 degrees
const TALL = 0.76;                              // a little higher on a tall screen, where there is room to spare
const REACH = 5.06;                             // half the width of the island, corner on
const TAU = Math.PI * 2, CLOSEST = 3;             // CLOSEST: how far a pinch can zoom in

const BLUE = 0x1f63d6, RED = 0xe0351f;
const ease = t => t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
const mix = (a, b, t) => a + (b - a) * t;
const backOut = t => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;

export function createBoard(canvas) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;                              // loop() decides when shadows need drawing again
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 60);
  const world = createWorld(scene), { sails } = world;
  const mat = o => new T.MeshStandardMaterial(o);
  const add = (geo, m, x = 0, y = 0, z = 0, parent = scene, cast = true) => {
    const o = new T.Mesh(geo, m);
    o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = cast;
    parent.add(o); return o;
  };
  const glowMat = (map, color, o) => new T.MeshBasicMaterial({ map, color, transparent: true, depthWrite: false, ...o });
  const flat = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

  // a soft beam along each line of three, lit when a mill is closed
  const beam = painted(8, 64, (g, w, h) => {
    const f = g.createLinearGradient(0, 0, 0, h);
    f.addColorStop(0, 'rgba(255,226,140,0)'); f.addColorStop(0.36, 'rgba(255,226,140,.55)'); f.addColorStop(0.45, 'rgba(255,255,246,1)');
    f.addColorStop(0.55, 'rgba(255,255,246,1)'); f.addColorStop(0.64, 'rgba(255,226,140,.55)'); f.addColorStop(1, 'rgba(255,226,140,0)');
    g.fillStyle = f; g.fillRect(0, 0, w, h);
  });
  const glow = MILLS.map(m => {
    const [ax, az] = at(m[0]), [bx, bz] = at(m[2]), long = Math.hypot(bx - ax, bz - az);
    const g = add(flat, glowMat(beam, 0xffffff, { opacity: 0 }), (ax + bx) / 2, 0.075, (az + bz) / 2, scene, false);
    g.scale.set(long + 0.3, 1, 0.75); g.rotation.y = Math.abs(bz - az) > 0.1 ? Math.PI / 2 : 0; g.visible = false;
    return g;
  });

  // puffs of flour and dust, and the petals thrown when someone wins
  const soft = painted(64, 64, g => {
    const f = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    f.addColorStop(0, 'rgba(255,255,255,1)'); f.addColorStop(0.5, 'rgba(255,255,255,.55)'); f.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = f; g.fillRect(0, 0, 64, 64);
  });
  const puffs = Array.from({ length: 48 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: soft, transparent: true, depthWrite: false })); s.visible = false; scene.add(s); return s; });
  let nextPuff = 0;
  function puff(x, y, z, n, { color = 0xffffff, spread = 0.4, rise = 0.12, size = 0.3, secs = 0.6, from = 0 } = {}) {
    for (let i = 0; i < n; i++) {
      const s = puffs[nextPuff++ % puffs.length], a = (i + Math.random() * 0.6) / n * TAU, r = spread * (0.75 + Math.random() * 0.5), up = rise * (0.5 + Math.random()), turn = s.userData.turn = {};
      s.material.color.setHex(color); s.visible = true;
      tween(secs * (0.8 + Math.random() * 0.4), t => {
        if (s.userData.turn !== turn) return;
        const e = 1 - (1 - t) ** 3, d = from + r * e;
        s.position.set(x + Math.sin(a) * d, y + up * e, z + Math.cos(a) * d);
        s.scale.setScalar(size * (0.45 + e * 0.9)); s.material.opacity = 0.75 * (1 - t) ** 1.4; s.visible = t < 1;
      });
    }
  }
  const petals = new T.InstancedMesh(new T.CircleGeometry(0.115, 6).scale(1, 0.62, 1), new T.MeshBasicMaterial({ side: T.DoubleSide, transparent: true }), 130);
  petals.visible = false; petals.frustumCulled = false; scene.add(petals);
  const flakes = Array.from({ length: 130 }, (_, i) => {
    petals.setColorAt(i, new T.Color([0xe0351f, 0xffd84d, 0xfff6e0, 0xf08a2c, 0xffffff][i % 5]));
    return { a: Math.random() * TAU, r: Math.sqrt(Math.random()) * 4.4, y: 2.6 + Math.random() * 3.4, v: 0.75 + Math.random() * 0.7, s: Math.random() * 9 };
  });

  // ---- stones: little millstones, with the furrows cut into the face -----------------------
  const stoneGeo = (() => {
    const s = new T.Shape(); s.absarc(0, 0, STONE_R - 0.035, 0, TAU);
    const hole = new T.Path(); hole.absarc(0, 0, 0.085, 0, TAU, true); s.holes.push(hole);
    const g = new T.ExtrudeGeometry(s, { depth: STONE_H - 0.07, bevelThickness: 0.035, bevelSize: 0.035, bevelOffset: 0, bevelSegments: 4, curveSegments: 36 });
    g.translate(0, 0, 0.035); g.rotateX(-Math.PI / 2);
    return g;
  })();
  // The face is painted twice: once in colour, once as heights, so the furrows catch the light.
  const furrows = (g, colour, wide) => {
    g.strokeStyle = colour; g.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      g.save(); g.rotate(i * Math.PI / 4); g.lineWidth = 11 * wide;
      g.beginPath(); g.moveTo(26, 76); g.lineTo(26, 206); g.stroke();
      g.lineWidth = 8 * wide;
      for (const [y, x2, y2] of [[104, 66, 180], [142, 60, 204]]) { g.beginPath(); g.moveTo(26, y); g.lineTo(x2, y2); g.stroke(); }
      g.restore();
    }
  };
  const face = (colour, base, specks, cut, light) => painted(512, 512, g => {
    g.fillStyle = base; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1500; i++) { g.globalAlpha = 0.12 + Math.random() * 0.35; g.fillStyle = specks[i % specks.length]; g.beginPath(); g.arc(Math.random() * 512, Math.random() * 512, 0.8 + Math.random() * 3.2, 0, TAU); g.fill(); }
    g.globalAlpha = 1; g.translate(256, 256);
    if (colour) { g.save(); g.translate(2.5, 3); furrows(g, light, 1); g.restore(); }
    furrows(g, cut, 1);
    const worn = g.createRadialGradient(0, 0, 40, 0, 0, 250);
    worn.addColorStop(0, 'rgba(0,0,0,.28)'); worn.addColorStop(0.2, 'rgba(0,0,0,0)'); worn.addColorStop(0.86, 'rgba(0,0,0,0)'); worn.addColorStop(1, colour ? 'rgba(255,255,255,.22)' : 'rgba(0,0,0,0)');
    g.fillStyle = worn; g.fillRect(-256, -256, 512, 512);
  });
  // The shape's own coordinates are its texture coordinates, so shift them onto the picture.
  const fit = t => { t.repeat.set(1.36, 1.36); t.offset.set(0.5, 0.5); t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
  const heights = fit(face(false, '#c8c8c8', ['#ffffff', '#9a9a9a'], '#1c1c1c')); heights.colorSpace = T.NoColorSpace;
  const stoneMats = [
    [mat({ map: fit(face(true, '#fffaf0', ['#e4d8c0', '#ffffff', '#d8caac'], '#bfae8d', '#ffffff')), bumpMap: heights, bumpScale: 2.2, roughness: 0.82 }), mat({ color: 0xf7eedd, roughness: 0.85 })],
    [mat({ map: fit(face(true, '#39414f', ['#4c5667', '#252b36', '#66728a'], '#1d222b', '#7b879d')), bumpMap: heights, bumpScale: 2.2, roughness: 0.5 }), mat({ color: 0x2d3440, roughness: 0.45 })],
  ];
  const contact = painted(64, 64, g => {
    const f = g.createRadialGradient(32, 32, 14, 32, 32, 32);
    f.addColorStop(0, 'rgba(38,24,8,.62)'); f.addColorStop(0.55, 'rgba(38,24,8,.42)'); f.addColorStop(1, 'rgba(38,24,8,0)');
    g.fillStyle = f; g.fillRect(0, 0, 64, 64);
  });
  // An outline: a slightly bigger disc showing only its far side. Dark round white stones, pale round black ones.
  const rimGeo = new T.CylinderGeometry(STONE_R + 0.045, STONE_R + 0.045, STONE_H + 0.01, 36).translate(0, STONE_H / 2 + 0.017, 0);
  const rimMats = [0x3a2817, 0xfff3d0].map(color => new T.MeshBasicMaterial({ color, side: T.BackSide }));
  const shadeGeo = new T.PlaneGeometry(1.02, 1.02).rotateX(-Math.PI / 2);
  const stones = [];
  for (let s = 0; s < 2; s++) for (let i = 0; i < 9; i++) {
    const m = add(stoneGeo, stoneMats[s]);
    m.rotation.y = (s * 9 + i) * 2.4;
    add(rimGeo, rimMats[s], 0, 0, 0, m, false);
    const shade = add(shadeGeo, glowMat(contact, 0xffffff), 0, 0, 0, scene, false);
    stones.push({ side: s, mesh: m, shade, home: null, trip: 0 });
  }
  const homeXYZ = h => {
    if (h[0] === 'b') { const [x, z] = at(+h.slice(1)); return [x, GROUND, z]; }
    // Off the board they wait in four piles of three: a player's own from one end, the ones they took from the other.
    const s = +h[1], n = +h[3], pile = h[2] === 'h' ? n / 3 | 0 : 3 - (n / 3 | 0);
    return [(pile - 1.5) * 0.78 * (s ? -1 : 1), YARD_Y + n % 3 * (STONE_H + 0.004), s ? -YARD_Z : YARD_Z];
  };

  // ---- markers ----------------------------------------------------------------------------
  const ringArt = (r, thick, halo, ticks) => painted(256, 256, g => {
    g.translate(128, 128); g.strokeStyle = '#fff'; g.lineCap = 'round';
    g.filter = 'blur(7px)'; g.globalAlpha = halo; g.lineWidth = thick * 2.6; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke();
    g.filter = 'none'; g.globalAlpha = 1; g.lineWidth = thick;
    for (let i = 0; i < (ticks || 1); i++) { const a = i * TAU / (ticks || 1); g.beginPath(); g.arc(0, 0, r, a, a + (ticks ? TAU / ticks * 0.62 : TAU)); g.stroke(); }
  });
  const goArt = painted(256, 256, g => {                              // a blue ring with a fine white line each side, and a dot
    g.translate(128, 128); const ring = (r, w, c, a = 1) => { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); };
    g.filter = 'blur(9px)'; ring(86, 30, '#ffffff', 0.25); g.filter = 'none';
    ring(84, 28, '#ffffff'); ring(84, 17, '#1f63d6'); g.fillStyle = '#1f63d6'; g.beginPath(); g.arc(0, 0, 15, 0, TAU); g.fill();
  }), takeArt = ringArt(100, 13, 0.9, 4), lastArt = ringArt(98, 13, 1);
  const decal = (art, color, size, y, x, z) => { const o = add(flat, glowMat(art, color), x, y, z, scene, false); o.visible = false; o.renderOrder = 2; o.userData.size = size; return o; };
  const marks = POINTS.map((_, p) => {
    const [x, z] = at(p);
    return { go: decal(goArt, 0xffffff, 0.64, 0.08, x, z), take: decal(takeArt, RED, 1.14, 0.1, x, z), last: decal(lastArt, 0xffffff, 1.16, 0.09, x, z), age: 0 };
  });
  // chevrons pointing along the last slide or jump, and a cross where a stone was taken
  const chevrons = painted(64, 64, g => { g.strokeStyle = '#fff'; g.lineWidth = 13; g.lineCap = g.lineJoin = 'round'; g.shadowColor = 'rgba(60,40,10,.8)'; g.shadowBlur = 7; g.beginPath(); g.moveTo(14, 44); g.lineTo(32, 24); g.lineTo(50, 44); g.stroke(); });
  chevrons.wrapT = T.RepeatWrapping;
  const trail = decal(chevrons, 0xffffff, 1, 0.082, 0, 0);
  const lost = decal(painted(64, 64, g => { g.strokeStyle = '#fff'; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(16, 16); g.lineTo(48, 48); g.moveTo(48, 16); g.lineTo(16, 48); g.stroke(); }), RED, 0.5, 0.083, 0, 0);
  // dashes along a line that is one stone short of a mill
  const dashes = painted(256, 32, g => { g.lineCap = 'round'; g.strokeStyle = '#fff'; g.lineWidth = 15; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * 32 + 9, 16); g.lineTo(i * 32 + 23, 16); g.stroke(); } });
  const lines = MILLS.map(m => {
    const [ax, az] = at(m[0]), [bx, bz] = at(m[2]), long = Math.hypot(bx - ax, bz - az), map = dashes.clone(); map.wrapS = T.RepeatWrapping; map.repeat.x = Math.max(1, Math.round(long / 1.6 * 2) / 2);
    const l = decal(map, 0xffffff, 1, 0.077, (ax + bx) / 2, (az + bz) / 2);
    l.scale.set(long, 1, 0.27); l.rotation.y = Math.abs(bz - az) > 0.1 ? Math.PI / 2 : 0; l.renderOrder = 1;
    return l;
  });
  const halo = decal(ringArt(98, 10, 1), 0xffe27a, 1.2, 0.085, 0, 0);
  // a hint: a golden ring where to go, arrows from where, and a ring on a stone to take
  const GOLD = 0xffc400, hintRing = decal(painted(256, 256, g => {
    g.translate(128, 128); for (const [r, w, c] of [[92, 40, '#3a2817'], [92, 26, '#fff']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }
  }), GOLD, 1.05, 0.095, 0, 0);
  const hintTrail = decal(chevrons.clone(), GOLD, 1, 0.094, 0, 0);
  // where the keyboard is
  const cursor = decal(ringArt(104, 12, 1, 8), 0x1f63d6, 1.3, 0.11, 0, 0);

  // ---- movement ---------------------------------------------------------------------------
  let tweens = [], time = 0;
  const tween = (secs, fn) => new Promise(done => { tweens.push({ t: 0, secs: Math.max(secs, 0.001), fn, done }); wake(); });
  const wait = secs => tween(secs, () => {});
  let sailSpeed = 0.5, spin = 0, breeze = 0;
  let yaw = Math.PI / 4, yawTo = yaw, zoom = 1, zoomTo = 1, tilt = ISO, tiltTo = ISO, lean = null, idleTurn = false;
  let inset = null, insetTo = { top: 0, right: 0, bottom: 0, left: 0 }, W = 1, H = 1, scale = 1;
  let above = false;                                                  // looking straight down
  let near = 1, fx = 0, fz = 0, free = false, fitting = null;         // pinch zoom, the spot on the ground it is centred on, and whether it is allowed
  let selected = -1, lifted = null;

  const stoneAt = p => stones.find(s => s.home === 'b' + p);

  function glide(stone, home, delay, instant) {
    const from = stone.home, [x, y, z] = homeXYZ(home), m = stone.mesh.position;
    stone.home = home;
    const trip = ++stone.trip;                                        // a newer trip cancels this one
    if (instant) { m.set(x, y, z); return null; }
    const [ax, ay, az] = [m.x, m.y, m.z], dist = Math.hypot(x - ax, z - az);
    if (dist < 0.02 && Math.abs(y - ay) < 0.02) return null;
    const step = from && from[0] === 'b' && home[0] === 'b' && NEIGHBOURS[+from.slice(1)].includes(+home.slice(1));
    const arc = step ? 0.12 : 0.7 + dist * 0.12, secs = step ? 0.26 : 0.3 + dist * 0.035;
    const turn = stone.mesh.rotation.y;
    return wait(delay).then(() => trip === stone.trip && tween(secs, t => {
      if (trip !== stone.trip) return;
      const e = ease(t);
      m.set(mix(ax, x, e), mix(ay, y, e) + Math.sin(e * Math.PI) * arc, mix(az, z, e));
      stone.mesh.rotation.y = turn + (step ? 0.5 : 1.2) * e;
      if (!step) { stone.mesh.rotation.x = Math.sin(e * TAU) * 0.22; if (t === 1) land(stone, home); }
    }));
  }

  // A stone comes down with a thump: a ring of dust and a quick squash.
  function land(stone, home) {
    const m = stone.mesh, { x, y, z } = m.position;
    m.rotation.x = 0;
    if (home[0] === 'b') puff(x, y + 0.03, z, 7, { color: 0xf2dfb4, spread: 0.24, rise: 0.08, size: 0.26, secs: 0.5, from: 0.26 });
    tween(0.24, t => { const k = Math.sin(t * Math.PI) * (1 - t); m.scale.set(1 + k * 0.14, 1 - k * 0.5, 1 + k * 0.14); });
  }

  // Send every stone to where the state says it should be. Only the ones out of place move.
  function sync(state, instant = false) {
    const all = [];
    for (let s = 0; s < 2; s++) {
      const homes = [];
      for (let p = 0; p < 24; p++) if (state.b[s] & 1 << p) homes.push('b' + p);
      for (let i = 0; i < state.hand[s]; i++) homes.push('y' + s + 'h' + i);
      const taken = 9 - state.hand[s] - count(state.b[s]);
      for (let i = 0; i < taken; i++) homes.push('y' + (1 - s) + 't' + i);
      const mine = stones.filter(x => x.side === s), free = [];
      for (const x of mine) {
        const i = homes.indexOf(x.home);
        if (i < 0) free.push(x);
        else { homes.splice(i, 1); all.push(glide(x, x.home, 0, instant)); }
      }
      homes.forEach((h, i) => all.push(glide(free[i], h, i * 0.05, instant)));
    }
    wake();
    return Promise.all(all);
  }

  async function shake(p) {
    const s = stoneAt(p); if (!s) return;
    const [x, , z] = homeXYZ(s.home), dx = Math.cos(yaw), dz = -Math.sin(yaw);
    await tween(0.3, t => { const k = Math.sin(t * Math.PI * 5) * 0.07 * (1 - t); s.mesh.position.set(x + dx * k, GROUND, z + dz * k); });
  }

  // Light the closed mills, hop their stones, give the sails a push and lean the camera in.
  function celebrate(mills) {
    sailSpeed = Math.max(sailSpeed, 12); zoom = Math.max(zoom, 1); zoomTo = 1.07;
    wait(0.75).then(() => { zoomTo = 1; wake(); });
    for (const i of mills) {
      const g = glow[i]; g.visible = true;
      tween(1.7, t => { g.material.opacity = Math.min(1, t * 9) * (1 - t) ** 0.8; g.scale.z = 0.4 + Math.min(1, backOut(Math.min(1, t * 4))) * 0.45; g.visible = t < 1; });
      MILLS[i].forEach((p, k) => hop(p, k * 0.09, 0.42));
    }
    puff(0, 0.55, 0, 12, { color: 0xfffaf0, spread: 0.75, rise: 0.75, size: 0.62, secs: 1.2 });
    return wait(0.6);
  }
  function hop(p, delay, height = 0.35) {
    const s = stoneAt(p); if (!s) return;
    return wait(delay).then(() => tween(0.34, t => { if (s.home === 'b' + p && s !== lifted) s.mesh.position.y = GROUND + Math.sin(t * Math.PI) * height; if (t === 1 && s.home === 'b' + p) land(s, s.home); }));
  }
  function win(winner) {
    sailSpeed = 14;
    const mine = stones.filter(s => s.side === winner && s.home[0] === 'b');
    mine.sort((a, b) => a.mesh.position.x - b.mesh.position.x);
    for (let k = 0; k < 3; k++) mine.forEach((s, i) => hop(+s.home.slice(1), k * 0.7 + i * 0.07, 0.6));
    if (calm.matches) return;
    petals.visible = true;
    const o = new T.Object3D();
    tween(6, t => {
      flakes.forEach((f, i) => {
        const s = t * 6;
        o.position.set(Math.cos(f.a) * f.r + Math.sin(s * 1.4 + f.s) * 0.25, f.y + 1.5 - s * f.v, Math.sin(f.a) * f.r + Math.cos(s * 1.1 + f.s) * 0.25);
        o.rotation.set(s * 2.3 + f.s, s * 1.7, f.s); o.scale.setScalar(o.position.y < 0.05 ? 0 : 1); o.updateMatrix(); petals.setMatrixAt(i, o.matrix);
      });
      petals.instanceMatrix.needsUpdate = true; petals.material.opacity = Math.min(1, (1 - t) * 5); petals.visible = t < 1;
    });
  }

  // hint: { from, to }, with from -1 for a point on its own, or { from: -1, to, take: true } for a stone to take.
  // last: { from, to, take } for the move just made. mine and theirs: lines of three that are one stone short.
  function mark({ go = 0, take = 0, last = null, sel = -1, mine = [], theirs = [], hint = null } = {}) {
    lines.forEach((l, i) => {
      const was = l.visible; l.visible = mine.includes(i) || theirs.includes(i);
      if (l.visible) l.material.color.setHex(mine.includes(i) ? BLUE : RED);
      if (!was) l.material.opacity = 0;
    });
    const path = (o, m) => {                                          // lay arrows along a move
      o.visible = !!m && m.from >= 0;
      if (!o.visible) return;
      const [ax, az] = at(m.from), [bx, bz] = at(m.to), long = Math.hypot(bx - ax, bz - az);
      o.position.x = (ax + bx) / 2; o.position.z = (az + bz) / 2; o.scale.set(0.44, 1, long); o.rotation.y = Math.atan2(ax - bx, az - bz);
      o.material.map.repeat.y = Math.max(1, Math.round(long / 0.42));
    };
    path(trail, hint ? null : last); path(hintTrail, hint);
    hintRing.visible = !!hint;
    if (hint) { const [x, z] = at(hint.to); hintRing.position.x = x; hintRing.position.z = z; hintRing.userData.size = hint.take ? 1.5 : 1.05; }
    lost.visible = !!last && last.take >= 0 && !(go & 1 << last.take) && last.take !== last.from;
    if (lost.visible) { const [x, z] = at(last.take); lost.position.x = x; lost.position.z = z; lost.scale.setScalar(0.5); }
    marks.forEach((m, p) => {
      if (!m.go.visible && !m.take.visible) m.age = 0;
      m.go.visible = !!(go & 1 << p); m.take.visible = !!(take & 1 << p);
      m.last.visible = !!last && p === last.to && !m.take.visible;
    });
    if (selected !== sel) {
      const old = selected >= 0 && stoneAt(selected);
      if (old && old !== lifted) old.mesh.position.y = GROUND;
      selected = sel;
    }
    wake();
  }

  // ---- camera, size and finger ------------------------------------------------------------
  function resize() {
    W = canvas.clientWidth || 1; H = canvas.clientHeight || 1;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, sharp));
    renderer.setSize(W, H, false);
    wake();
  }
  const resting = () => above ? Math.PI / 2 : lean ?? (H - insetTo.top - insetTo.bottom > (W - insetTo.left - insetTo.right) * 0.85 ? TALL : ISO);
  function aim() {
    if (!inset) { inset = { ...insetTo }; tilt = tiltTo = resting(); }
    const w = Math.max(60, W - inset.left - inset.right), h = Math.max(60, H - inset.top - inset.bottom);
    // From above, fit the paths and the waiting stones and let the scenery run off the sides.
    const f = Math.max(0, (tilt - 1.25) / (Math.PI / 2 - 1.25)), side = Math.sin(yaw) ** 2, path = RADIUS[0] + 0.55, yard = YARD_Z + 0.5;
    const wide = mix(REACH, mix(path, yard, side), f) * 2, tall = mix(REACH * Math.sin(tilt) * 2 + 1.5 * Math.cos(tilt), mix(yard, path, side) * 2, f);
    scale = Math.min(w / wide, h / tall) * zoom * near;                     // pixels for one unit
    world.flake(scale / near * 0.1);
    const cx = inset.left + w / 2, cy = inset.top + h / 2;
    camera.left = -cx / scale; camera.right = (W - cx) / scale;
    camera.top = cy / scale; camera.bottom = -(H - cy) / scale;
    camera.position.set(fx + Math.sin(yaw) * Math.cos(tilt) * 25, Math.sin(tilt) * 25, fz + Math.cos(yaw) * Math.cos(tilt) * 25);
    camera.up.set(-Math.sin(yaw) * Math.sin(tilt), Math.cos(tilt), -Math.cos(yaw) * Math.sin(tilt));      // still right when looking straight down
    camera.lookAt(fx, 0, fz);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
  const v = new T.Vector3();
  const toScreen = (x, y, z) => { v.set(x, y, z).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
  const screenOf = p => { const [x, z] = at(p); return toScreen(x, 0.12, z); };
  function nearest(px, py, mask, reach) {
    let best = -1, bd = reach;
    for (let p = 0; p < 24; p++) if (mask & 1 << p) {
      const [x, y] = screenOf(p), d = Math.hypot(x - px, y - py);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }
  function toGround(px, py, y) {
    const a = v.set(px / W * 2 - 1, 1 - py / H * 2, -1).unproject(camera).clone();
    const b = v.set(px / W * 2 - 1, 1 - py / H * 2, 1).unproject(camera), t = (y - a.y) / (b.y - a.y);
    return [mix(a.x, b.x, t), mix(a.z, b.z, t)];
  }

  // Zoom to n, sliding the view so that a spot on the ground stays under (px, py).
  function closer(n, px, py, [gx, gz]) {
    near = Math.min(CLOSEST, Math.max(1, n)); fitting = null;
    aim();
    const [x, z] = toGround(px, py, 0), far = 4.8 * (1 - 1 / near), hold = a => Math.min(far, Math.max(-far, a));
    fx = hold(fx + gx - x); fz = hold(fz + gz - z);
    aim(); hooks.zoomed(near > 1); wake();
  }
  function pullBack(secs = 0.3) {
    const me = fitting = {}, [n, x, z] = [near, fx, fz];
    const set = k => { near = mix(n, 1, k); fx = x * (1 - k); fz = z * (1 - k); };
    hooks.zoomed(false);
    if (!secs || calm.matches) { set(1); wake(); } else if (n > 1) tween(secs, t => { if (fitting === me) set(ease(t)); });
  }

  // The game fills these in: which points can be tapped, which stones can be dragged, what to do.
  const hooks = { wants: () => 0, grabs: () => 0, tap() {}, grab() {}, drop() {}, zoomed() {} };
  let held = null, pinch = null;
  const fingers = new Map();
  const spot = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    const [x, y] = spot(e);
    fingers.set(e.pointerId, [x, y]);
    if (free && fingers.size === 2) {                                 // a second finger: stop what the first was doing and zoom
      if (held?.stone >= 0 && lifted) { const s = lifted; lifted = null; glide(s, s.home, 0); }
      held = null; yawTo = quarter(yaw);
      const m = between(); pinch = { ...m, near, ground: toGround(m.x, m.y, 0) };
      return wake();
    }
    if (held || fingers.size > 1) return;
    held = { id: e.pointerId, x, y, lx: x, ly: y, vx: 0, t: e.timeStamp, moved: false, stone: nearest(x, y, hooks.grabs(), Math.max(20, scale * 0.42)) };
  });
  // Halfway between two fingers, and how far apart they are.
  const between = () => { const [[ax, ay], [bx, by]] = [...fingers.values()]; return { x: (ax + bx) / 2, y: (ay + by) / 2, gap: Math.max(20, Math.hypot(bx - ax, by - ay)) }; };
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    if (!free) return;
    const [x, y] = spot(e); closer(near * Math.exp(-e.deltaY * 0.0015), x, y, toGround(x, y, 0));
  }, { passive: false });
  canvas.addEventListener('pointermove', e => {
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, spot(e));
    if (pinch && fingers.size > 1) { const m = between(); return closer(pinch.near * m.gap / pinch.gap, m.x, m.y, pinch.ground); }
    if (!held || e.pointerId !== held.id) return;
    const [x, y] = spot(e);
    if (!held.moved && Math.hypot(x - held.x, y - held.y) < 9) return;
    if (!held.moved) {
      held.moved = true; held.lx = x; held.ly = y;
      if (held.stone >= 0 && hooks.grabs() & 1 << held.stone) { hooks.grab(held.stone); lifted = stoneAt(held.stone); } else { held.stone = -1; held.pan = near > 1 && toGround(x, y, 0); }
    }
    if (held.stone >= 0) {
      const [gx, gz] = toGround(x, y, 0.35);
      if (lifted) lifted.mesh.position.set(gx, 0.35, gz);
    } else if (held.pan) closer(near, x, y, held.pan);                // zoomed in, a drag moves around instead of turning
    else {
      const dt = Math.max(1, e.timeStamp - held.t);
      held.vx = mix(held.vx, (x - held.lx) / dt, 0.4); held.t = e.timeStamp;
      yaw -= (x - held.lx) * Math.PI / Math.max(320, Math.min(W, 700)); yawTo = yaw;
      if (!above) tilt = tiltTo = Math.min(1.25, Math.max(0.45, tilt + (y - held.ly) * 0.005));
      held.lx = x; held.ly = y;
    }
    wake();
  });
  // The board rests corner on, or square on when seen from above.
  const corner = () => above ? 0 : Math.PI / 4;
  const quarter = a => Math.round((a - corner()) / (Math.PI / 2)) * Math.PI / 2 + corner();
  const release = e => {
    fingers.delete(e.pointerId);
    if (pinch) { if (fingers.size < 2) { pinch = null; if (near < 1.08) pullBack(0.15); } return; }
    if (!held || e.pointerId !== held.id) return;
    const h = held, [x, y] = spot(e); held = null;
    if (!h.moved) {
      if (e.type === 'pointercancel') return;
      let p = nearest(x, y, hooks.wants(), Math.max(30, scale * 0.8));
      const exact = nearest(x, y, 0xffffff, Math.max(16, scale * 0.36));
      if (p < 0) p = exact;
      if (p >= 0) hooks.tap(p);
    } else if (h.stone >= 0) {
      lifted = null;
      const s = stoneAt(h.stone);
      const p = e.type === 'pointercancel' ? -1 : nearest(x, y, hooks.wants() & ~(1 << h.stone), Math.max(30, scale * 0.75));
      if (p < 0 || !hooks.drop(h.stone, p)) { if (s) glide(s, s.home, 0); }
    } else if (!h.pan) {
      // A flick carries on to the next quarter; a slow drag settles on the closest one.
      const fling = e.timeStamp - h.t < 80 ? h.vx : 0;
      yawTo = quarter(yaw - Math.max(-1, Math.min(1, fling * 0.9)) * Math.PI / 3);
      if (!above) lean = Math.abs(tilt - TALL) < 0.1 || tilt < ISO + 0.1 ? null : tilt;
    }
    wake();
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  // ---- clock ------------------------------------------------------------------------------
  let frame = 0, last = 0, awakeUntil = 0, touched = 0, shade = 0;
  const wake = () => { awakeUntil = performance.now() + 400; };
  // If the phone can't keep up, draw fewer pixels rather than fewer frames.
  let sharp = 2, slow = 0;
  function pace(gap) {
    slow = Math.max(0, slow + (gap > 24 ? 1 : -0.5));
    if (slow > 40 && sharp > 1) { sharp -= 0.25; slow = 0; resize(); }
  }
  function advance(dt) {
    time += dt;
    for (const t of tweens.slice()) { t.t += dt; const k = Math.min(1, t.t / t.secs); t.fn(k); if (k === 1) { tweens.splice(tweens.indexOf(t), 1); t.done(); } }
    if (idleTurn && !held) { yaw += dt * 0.12; yawTo = yaw; tilt += (resting() - tilt) * Math.min(1, dt * 6); }
    if (!held) tiltTo = resting();
    if (!idleTurn && !held) {
      const k = 1 - Math.exp(-dt * (calm.matches ? 40 : 9));
      yaw += (yawTo - yaw) * k; tilt += (tiltTo - tilt) * k;
      if (Math.abs(yawTo - yaw) > 0.001 || Math.abs(tiltTo - tilt) > 0.001) wake();
    }
    if (inset) for (const k in inset) {
      const gap = insetTo[k] - inset[k];
      inset[k] = Math.abs(gap) < 0.5 || calm.matches ? insetTo[k] : inset[k] + gap * (1 - Math.exp(-dt * 8));
      if (gap) wake();
    }
    const rest = calm.matches ? 0 : 0.45 + breeze * 0.32;          // every mill closed leaves the sails turning faster
    sailSpeed = rest + (sailSpeed - rest) * Math.exp(-dt * 0.8);
    spin -= sailSpeed * dt; sails.rotation.z = spin;
    zoom += (zoomTo - zoom) * (1 - Math.exp(-dt * (zoomTo > 1 ? 9 : 2.6)));
    if (Math.abs(zoomTo - zoom) > 0.001) wake();
    world.tick(dt, time, yaw, calm.matches);
    const beat = 0.5 + 0.5 * Math.sin(time * 4.5);
    marks.forEach((m, p) => {
      if (m.go.visible || m.take.visible) m.age += dt;
      // markers open one after another, spreading from the middle of the field
      const grow = calm.matches ? 1 : Math.max(0, backOut(Math.min(1, Math.max(0, m.age - (2 - POINTS[p].ring) * 0.05) / 0.28)));
      m.go.scale.setScalar(m.go.userData.size * grow * (0.94 + beat * 0.12));
      m.take.scale.setScalar(m.take.userData.size * grow * (0.97 + beat * 0.07)); m.take.rotation.y = calm.matches ? 0 : time * 0.7;
      m.last.scale.setScalar(m.last.userData.size);
    });
    for (const l of lines) if (l.visible) l.material.opacity = Math.min(0.65 + beat * 0.35, l.material.opacity + dt * 4);
    if (hintRing.visible) hintRing.scale.setScalar(hintRing.userData.size + beat * 0.14);
    if (cursor.visible) cursor.rotation.y = calm.matches ? 0 : time * 0.5;
    halo.visible = selected >= 0;
    if (halo.visible) { const [x, z] = at(selected); halo.position.x = x; halo.position.z = z; halo.scale.setScalar(1.12 + beat * 0.12); }
    const sel = selected >= 0 && stoneAt(selected);
    if (sel && sel !== lifted && !tweens.length) sel.mesh.position.y = GROUND + 0.14 + beat * 0.05;
  }
  function draw(shadows = true) {
    if (shadows) renderer.shadowMap.needsUpdate = true;
    for (const s of stones) {                                        // the dark patch where each stone meets the ground
      const m = s.mesh.position, off = Math.abs(m.z) > 3.77, base = off ? YARD_Y + 0.006 : GROUND + 0.004, up = Math.max(0, m.y - base);
      s.shade.position.set(m.x, base, m.z); s.shade.scale.setScalar(off ? 0.8 : 1); s.shade.material.opacity = Math.max(0, 1 - up * 2.4);
    }
    aim(); renderer.render(scene, camera); }
  function loop(now) {
    frame = requestAnimationFrame(loop);
    const busy = held || tweens.length || now < awakeUntil || sailSpeed > 2;
    // When only the wind is moving, draw less often, and less still once nobody has touched the game for a while.
    if (busy) touched = now;
    if (!busy && now - last < (now - touched > 20000 ? 48 : 31)) return;
    // Shadows are over a quarter of the drawing, and the sails’ slow shadow can lag a little.
    if (busy || ++shade % 4 === 0) renderer.shadowMap.needsUpdate = true;
    const gap = now - last, dt = Math.min(0.05, gap / 1000); last = now;
    if (busy && gap < 200) pace(gap);
    advance(dt); draw(false);
  }
  const run = on => { cancelAnimationFrame(frame); if (on) { last = performance.now(); frame = requestAnimationFrame(loop); } };
  document.addEventListener('visibilitychange', () => run(!document.hidden));
  new ResizeObserver(resize).observe(canvas);
  resize();
  run(true);

  return {
    hooks, sync, shake, celebrate, win, mark, wait, screenOf, advance, draw, run,
    turn(quarters) { idleTurn = false; yawTo = quarter(yawTo) + quarters * Math.PI / 2; wake(); },
    idle(on) { if (on) { free = above = false; pullBack(0); } idleTurn = on && !calm.matches; if (!idleTurn) yawTo = quarter(yaw); wake(); },
    // Look from one player's side, taking the short way round.
    face(s) {
      idleTurn = false;
      const goal = corner() + (s ? Math.PI : 0);
      yawTo = goal + Math.round((yaw - goal) / TAU) * TAU; lean = null; wake();
    },
    hour: world.hour, snow: world.snow,
    // Ring the point the keyboard is on, or none with -1.
    cursor(p) { cursor.visible = p >= 0; if (p >= 0) { const [x, z] = at(p); cursor.position.x = x; cursor.position.z = z; } wake(); },
    breeze(mills) { breeze = Math.min(9, mills); },
    // Look straight down, or go back to the slanted view.
    above(on) { if (on !== above) { yawTo += on ? -Math.PI / 4 : Math.PI / 4; above = on; yawTo = quarter(yawTo); lean = null; } wake(); },
    fit: () => pullBack(),
    // Swoop in at the start of a game.
    arrive() { free = true; pullBack(0); if (!calm.matches) { zoom = 0.72; zoomTo = 1; yaw = yawTo - 1.1; tilt = 0.95; } wake(); },
    inset(i) { insetTo = i; wake(); },
  };
}
