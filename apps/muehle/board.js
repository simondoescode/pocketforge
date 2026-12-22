// The 3D board: a square field with a post mill in the middle, seen through an isometric camera.
// It knows where things are and how they move, but none of the rules of whose turn it is.
import * as T from './vendor/three.js';
import { POINTS, NEIGHBOURS, MILLS, count } from './rules.js';

const RADIUS = [3.2, 2.25, 1.3];                 // half-width of each ring of paths
export const at = p => [POINTS[p].x * RADIUS[POINTS[p].ring], POINTS[p].z * RADIUS[POINTS[p].ring]];
const STONE_R = 0.35, STONE_H = 0.17, GROUND = 0.05, YARD_Z = 4.3, YARD_Y = -0.02;
const ISO = Math.atan(1 / Math.SQRT2);          // true isometric height, 35.26 degrees
const REACH = 5.75;                              // everything stays inside this circle at any turn
const TAU = Math.PI * 2;

const C = {
  grass: 0x7fa650, soil: 0x7a5338, deep: 0x5c3d2b, barley: 0xd9a63a, path: 0xead6a4, pad: 0xf6ead0,
  clover: 0x5c8f45, plank: 0xb98a58, plankDark: 0x8f6540, wood: 0x9a5c3c, roof: 0x4a5763, cloth: 0xf7f1e2,
  white: 0xf5eee0, black: 0x343a45, poppy: 0xd8402c, sign: 0xffd400,
};
const ease = t => t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
const mix = (a, b, t) => a + (b - a) * t;

export function createBoard(canvas) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 60);
  scene.add(new T.HemisphereLight(0xe8f4ff, 0x9a8a62, 1.7));
  const sun = new T.DirectionalLight(0xfff0d2, 2.3);
  sun.position.set(-7, 12, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -6.5, right: 6.5, top: 6.5, bottom: -6.5, near: 1, far: 30 });
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 2;
  scene.add(sun);

  const mat = (color, o) => new T.MeshLambertMaterial({ color, ...o });
  const add = (geo, m, x = 0, y = 0, z = 0, parent = scene, cast = true) => {
    const o = new T.Mesh(geo, m);
    o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true;
    parent.add(o); return o;
  };
  const box = (w, h, d) => new T.BoxGeometry(w, h, d);

  // ---- land -------------------------------------------------------------------------------
  const HALF = 3.74;
  add(box(HALF * 2, 0.2, HALF * 2), mat(C.grass), 0, -0.1, 0);
  add(box(HALF * 2, 0.3, HALF * 2), mat(C.soil), 0, -0.35, 0);
  add(box(HALF * 2, 0.25, HALF * 2), mat(C.deep), 0, -0.625, 0);
  add(box(6.4, 0.02, 6.4), mat(0xc9973a), 0, 0.005, 0, scene, false);
  add(box(4.5, 0.02, 4.5), mat(0x4b7a3a), 0, 0.012, 0, scene, false);
  add(box(2.6, 0.02, 2.6), mat(C.grass), 0, 0.02, 0, scene, false);
  {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 20, 64, 64, 64);
    r.addColorStop(0, 'rgba(16,58,76,.42)'); r.addColorStop(0.55, 'rgba(16,58,76,.26)'); r.addColorStop(1, 'rgba(16,58,76,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    const s = new T.Mesh(new T.PlaneGeometry(15, 15), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false }));
    s.rotation.x = -Math.PI / 2; s.position.y = -1.9; scene.add(s);
  }

  // paths, plus a bright copy of each stretch that lights up when a mill is closed
  const pathMat = mat(C.path), padMat = mat(C.pad), padGeo = new T.CylinderGeometry(0.24, 0.26, 0.05, 24);
  const glow = MILLS.map(m => {
    const [ax, az] = at(m[0]), [bx, bz] = at(m[2]), w = Math.abs(bx - ax), d = Math.abs(bz - az);
    add(box(w || 0.17, 0.03, d || 0.17), pathMat, (ax + bx) / 2, 0.03, (az + bz) / 2, scene, false);
    const g = add(box((w || 0.05) + 0.12, 0.02, (d || 0.05) + 0.12), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }), (ax + bx) / 2, 0.055, (az + bz) / 2, scene, false);
    g.receiveShadow = false; g.visible = false;
    return g;
  });
  for (let p = 0; p < 24; p++) { const [x, z] = at(p); add(padGeo, padMat, x, 0.03, z, scene, false); }

  // crops, planted in rows and leaning in the wind
  const wind = { value: 0 };
  const swaying = (color, amount) => {
    const m = mat(color);
    m.onBeforeCompile = s => {
      s.uniforms.wind = wind;
      s.vertexShader = 'uniform float wind;\n' + s.vertexShader.replace('#include <begin_vertex>',
        `#include <begin_vertex>
         float gust = sin(wind * 1.6 + instanceMatrix[3].x * 1.3 + instanceMatrix[3].z * 0.8);
         transformed.x += (gust + 0.6) * max(position.y, 0.0) * ${amount.toFixed(2)};`);
    };
    return m;
  };
  let seed = 7;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const clearOfPaths = (x, z, gap) => {
    const a = Math.max(Math.abs(x), Math.abs(z));
    if (RADIUS.some(r => Math.abs(a - r) < gap)) return false;
    if (Math.min(Math.abs(x), Math.abs(z)) < gap && a > RADIUS[2] - gap) return false;
    return POINTS.every((_, p) => { const [px, pz] = at(p); return Math.hypot(px - x, pz - z) > 0.42; });
  };
  const plant = (geo, m, spots, tint) => {
    // Point the shading mostly upwards, so crops catch the sun from every side.
    const n = geo.attributes.normal;
    for (let i = 0; i < n.count; i++) {
      const x = n.getX(i) * 0.4, y = n.getY(i) * 0.4 + 0.8, z = n.getZ(i) * 0.4, l = Math.hypot(x, y, z);
      n.setXYZ(i, x / l, y / l, z / l);
    }
    const mesh = new T.InstancedMesh(geo, m, spots.length), o = new T.Object3D(), c = new T.Color();
    spots.forEach(([x, z, s], i) => {
      o.position.set(x, 0.01, z); o.rotation.y = rnd() * TAU; o.scale.set(s, s * (0.85 + rnd() * 0.35), s); o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, c.setHSL(tint[0] + rnd() * 0.015, tint[1], tint[2] + rnd() * 0.12));
    });
    mesh.receiveShadow = true; scene.add(mesh);
  };
  const field = (inner, outer, step, jitter, gap) => {
    const out = [];
    for (let x = -outer; x <= outer; x += step) for (let z = -outer; z <= outer; z += step) {
      const X = x + (rnd() - 0.5) * jitter, Z = z + (rnd() - 0.5) * jitter, a = Math.max(Math.abs(X), Math.abs(Z));
      if (a > inner && a < outer && clearOfPaths(X, Z, gap)) out.push([X, Z, 1]);
    }
    return out;
  };
  const ear = new T.ConeGeometry(0.055, 0.2, 4); ear.translate(0, 0.1, 0);
  plant(ear, swaying(0xffffff, 0.22), field(2.25, 3.2, 0.105, 0.035, 0.16), [0.112, 0.78, 0.5]);
  const leaf = new T.IcosahedronGeometry(0.082, 0); leaf.scale(1, 0.75, 1); leaf.translate(0, 0.04, 0);
  plant(leaf, mat(0xffffff), field(1.3, 2.25, 0.185, 0.02, 0.18), [0.28, 0.42, 0.34]);
  const blade = new T.ConeGeometry(0.03, 0.1, 3); blade.translate(0, 0.05, 0);
  plant(blade, swaying(0xffffff, 0.2), field(3.2, 3.68, 0.17, 0.15, 0.16).concat(field(0.55, 1.3, 0.17, 0.14, 0.14)), [0.24, 0.4, 0.4]);
  const poppy = new T.IcosahedronGeometry(0.05, 0); poppy.translate(0, 0.17, 0);
  plant(poppy, swaying(C.poppy, 0.22), field(3.24, 3.66, 0.3, 0.3, 0.14).filter(() => rnd() < 0.22)
    .concat(field(2.4, 3.1, 0.2, 0.2, 0.2).filter(() => rnd() < 0.05)), [0, 0, 0.88]);

  // a plank stand on two sides, holding the stones that are not in play
  for (const s of [1, -1]) {
    for (let i = 0; i < 9; i++) add(box(0.66, 0.1, 0.92), mat(i % 2 ? C.plank : 0xc49765), (i - 4) * 0.68, YARD_Y - 0.05, s * YARD_Z);
    add(box(6.1, 0.14, 0.1), mat(C.plankDark), 0, -0.17, s * (YARD_Z + 0.3));
    for (const x of [-2.72, 0, 2.72]) add(box(0.14, 0.6, 0.14), mat(C.plankDark), x, -0.4, s * (YARD_Z + 0.3));
  }

  // ---- the post mill ----------------------------------------------------------------------
  const mill = new T.Group(), sails = new T.Group();
  mill.scale.setScalar(0.82);
  scene.add(mill);
  {
    const wood = mat(C.wood), beam = mat(0x4b2f22), cloth = mat(C.cloth, { emissive: 0x6b665a }), roof = mat(C.roof);
    const mound = add(new T.CylinderGeometry(0.46, 0.66, 0.12, 20), mat(0x8bb159), 0, 0.07, 0);
    mound.castShadow = false;
    for (const a of [0, 1, 2, 3]) {
      const leg = add(box(0.06, 0.4, 0.06), beam, Math.sin(a * Math.PI / 2 + 0.78) * 0.15, 0.27, Math.cos(a * Math.PI / 2 + 0.78) * 0.15, mill);
      leg.rotation.set(-Math.cos(a * Math.PI / 2 + 0.78) * 0.5, 0, Math.sin(a * Math.PI / 2 + 0.78) * 0.5);
    }
    add(box(0.09, 0.4, 0.09), beam, 0, 0.3, 0, mill);
    add(box(0.5, 0.56, 0.56), wood, 0, 0.7, 0, mill);
    for (let i = -2; i <= 2; i++) add(box(0.015, 0.56, 0.575), beam, i * 0.105, 0.7, 0, mill, false);
    for (const y of [0.44, 0.96]) add(box(0.54, 0.05, 0.6), beam, 0, y, 0, mill);
    const g = new T.Shape(); g.moveTo(-0.32, 0); g.lineTo(0.32, 0); g.lineTo(0, 0.32); g.closePath();
    const top = new T.ExtrudeGeometry(g, { depth: 0.68, bevelEnabled: false }); top.translate(0, 0, -0.34);
    add(top, roof, 0, 0.98, 0, mill);
    add(box(0.13, 0.16, 0.02), mat(C.cloth), 0, 0.62, 0.285, mill, false);
    add(box(0.09, 0.12, 0.03), roof, 0, 0.62, 0.285, mill, false);
    const steps = add(box(0.2, 0.04, 0.62), beam, 0, 0.26, -0.5, mill); steps.rotation.x = -0.72;
    const axle = add(new T.CylinderGeometry(0.045, 0.045, 0.18, 10), beam, 0, 0.9, 0.36, mill); axle.rotation.x = Math.PI / 2;
    sails.position.set(0, 0.9, 0.44); sails.rotation.x = -0.06; mill.add(sails);
    for (let i = 0; i < 4; i++) {
      const arm = new T.Group(); arm.rotation.z = i * Math.PI / 2; sails.add(arm);
      add(box(0.035, 0.76, 0.03), beam, 0, 0.38, 0, arm);
      add(box(0.15, 0.52, 0.012), cloth, 0.09, 0.47, 0, arm);
      for (let j = 0; j < 4; j++) add(box(0.17, 0.014, 0.022), beam, 0.085, 0.25 + j * 0.15, 0, arm, false);
      add(box(0.014, 0.52, 0.022), beam, 0.165, 0.47, 0, arm, false);
    }
  }
  const flour = [];
  for (let i = 0; i < 14; i++) {
    const f = new T.Mesh(new T.IcosahedronGeometry(0.09, 1), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }));
    f.visible = false; scene.add(f); flour.push(f);
  }

  // ---- stones: little millstones, with the furrows cut into the face -----------------------
  const stoneGeo = (() => {
    const s = new T.Shape(); s.absarc(0, 0, STONE_R - 0.03, 0, TAU);
    const hole = new T.Path(); hole.absarc(0, 0, 0.075, 0, TAU, true); s.holes.push(hole);
    const g = new T.ExtrudeGeometry(s, { depth: STONE_H - 0.06, bevelThickness: 0.03, bevelSize: 0.03, bevelOffset: 0, bevelSegments: 2, curveSegments: 28 });
    g.translate(0, 0, 0.03); g.rotateX(-Math.PI / 2);
    return g;
  })();
  const stoneFace = (base, cut) => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = cut; g.lineCap = 'round'; g.translate(128, 128);
    for (let i = 0; i < 8; i++) {
      g.save(); g.rotate(i * Math.PI / 4); g.lineWidth = 7;
      g.beginPath(); g.moveTo(14, 34); g.lineTo(14, 100); g.stroke();
      g.lineWidth = 5; g.beginPath(); g.moveTo(14, 58); g.lineTo(38, 92); g.stroke();
      g.restore();
    }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    // the shape's own coordinates are used as texture coordinates, so shift them onto the picture
    t.repeat.set(1.36, 1.36); t.offset.set(0.5, 0.5); t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  };
  const side = c => mat(c), stoneMats = [
    [mat(0xffffff, { map: stoneFace('#f8f2e6', '#cdbfa4') }), side(C.white)],
    [mat(0xffffff, { map: stoneFace('#3a414d', '#747d8c') }), side(C.black)],
  ];
  const stones = [];
  for (let s = 0; s < 2; s++) for (let i = 0; i < 9; i++) {
    const m = add(stoneGeo, stoneMats[s]);
    m.rotation.y = rnd() * TAU;
    stones.push({ side: s, mesh: m, home: null, trip: 0 });
  }
  const homeXYZ = h => {
    if (h[0] === 'b') { const [x, z] = at(+h.slice(1)); return [x, GROUND, z]; }
    const s = +h[1], slot = +h[2];
    return [(slot - 4) * 0.68 * (s ? -1 : 1), YARD_Y, s ? -YARD_Z : YARD_Z];
  };

  // ---- markers ----------------------------------------------------------------------------
  const ringGeo = new T.RingGeometry(0.17, 0.25, 32), wideGeo = new T.RingGeometry(0.4, 0.5, 40);
  const flat = (geo, color) => {
    const o = new T.Mesh(geo, new T.MeshBasicMaterial({ color, transparent: true, depthTest: false }));
    o.rotation.x = -Math.PI / 2; o.visible = false; o.renderOrder = 1; scene.add(o); return o;
  };
  const marks = POINTS.map((_, p) => {
    const [x, z] = at(p), go = flat(ringGeo, 0x1d6fd0), take = flat(wideGeo, C.poppy), last = flat(wideGeo, 0xffffff);
    go.position.set(x, 0.07, z); take.position.set(x, 0.09, z); last.position.set(x, 0.09, z);
    for (const o of [take, last]) o.material.depthTest = true;
    return { go, take, last };
  });

  // ---- movement ---------------------------------------------------------------------------
  let tweens = [], time = 0;
  const tween = (secs, fn) => new Promise(done => { tweens.push({ t: 0, secs: Math.max(secs, 0.001), fn, done }); wake(); });
  const wait = secs => tween(secs, () => {});
  let sailSpeed = 0.5, spin = 0;
  let yaw = Math.PI / 4, yawTo = yaw, tilt = ISO, tiltTo = ISO, idleTurn = false;
  let inset = null, insetTo = { top: 0, right: 0, bottom: 0, left: 0 }, W = 1, H = 1, scale = 1;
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
    }));
  }

  // Send every stone to where the state says it should be. Only the ones out of place move.
  function sync(state, instant = false) {
    const all = [];
    for (let s = 0; s < 2; s++) {
      const homes = [];
      for (let p = 0; p < 24; p++) if (state.b[s] & 1 << p) homes.push('b' + p);
      for (let i = 0; i < state.hand[s]; i++) homes.push('y' + s + i);
      const taken = 9 - state.hand[s] - count(state.b[s]);
      for (let i = 0; i < taken; i++) homes.push('y' + (1 - s) + (8 - i));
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

  // Light the closed mills, hop their stones and give the sails a push.
  function celebrate(mills) {
    sailSpeed = Math.max(sailSpeed, 11);
    for (const i of mills) {
      const g = glow[i]; g.visible = true;
      tween(1.5, t => { g.material.opacity = Math.min(1, t * 8) * (1 - t) ** 0.7; g.visible = t < 1; });
      MILLS[i].forEach((p, k) => hop(p, k * 0.08));
    }
    flour.forEach((f, i) => {
      const a = i / flour.length * TAU, r = 0.5 + (i * 7 % 5) * 0.09, up = 0.5 + (i * 3 % 4) * 0.2;
      f.visible = true;
      tween(1.1 + (i % 3) * 0.15, t => {
        const e = 1 - (1 - t) ** 2;
        f.position.set(Math.sin(a) * r * e, 0.3 + up * e, Math.cos(a) * r * e);
        f.scale.setScalar(0.5 + e * 1.3); f.material.opacity = 0.85 * (1 - t); f.visible = t < 1;
      });
    });
    return wait(0.55);
  }
  function hop(p, delay, height = 0.35) {
    const s = stoneAt(p); if (!s) return;
    return wait(delay).then(() => tween(0.34, t => { if (s.home === 'b' + p && s !== lifted) s.mesh.position.y = GROUND + Math.sin(t * Math.PI) * height; }));
  }
  function win(winner) {
    sailSpeed = 14;
    const mine = stones.filter(s => s.side === winner && s.home[0] === 'b');
    mine.sort((a, b) => a.mesh.position.x - b.mesh.position.x);
    for (let k = 0; k < 3; k++) mine.forEach((s, i) => hop(+s.home.slice(1), k * 0.7 + i * 0.07, 0.6));
  }

  function mark({ go = 0, take = 0, last = -1, sel = -1 } = {}) {
    marks.forEach((m, p) => {
      m.go.visible = !!(go & 1 << p); m.take.visible = !!(take & 1 << p);
      m.last.visible = p === last && !m.take.visible;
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
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(W, H, false);
    wake();
  }
  function aim() {
    inset ||= { ...insetTo };
    const w = Math.max(60, W - inset.left - inset.right), h = Math.max(60, H - inset.top - inset.bottom);
    const tall = REACH * Math.sin(tilt) * 2 + 1.5 * Math.cos(tilt);
    scale = Math.min(w / (REACH * 2), h / tall);                     // pixels for one unit
    const cx = inset.left + w / 2, cy = inset.top + h / 2;
    camera.left = -cx / scale; camera.right = (W - cx) / scale;
    camera.top = cy / scale; camera.bottom = -(H - cy) / scale;
    camera.position.set(Math.sin(yaw) * Math.cos(tilt) * 25, Math.sin(tilt) * 25, Math.cos(yaw) * Math.cos(tilt) * 25);
    camera.lookAt(0, 0, 0);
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

  // The game fills these in: which points can be tapped, which stones can be dragged, what to do.
  const hooks = { wants: () => 0, grabs: () => 0, tap() {}, grab() {}, drop() {} };
  let held = null;
  const spot = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  canvas.addEventListener('pointerdown', e => {
    if (held) return;
    canvas.setPointerCapture(e.pointerId);
    const [x, y] = spot(e);
    held = { id: e.pointerId, x, y, lx: x, ly: y, vx: 0, t: e.timeStamp, moved: false, stone: nearest(x, y, hooks.grabs(), Math.max(20, scale * 0.42)) };
  });
  canvas.addEventListener('pointermove', e => {
    if (!held || e.pointerId !== held.id) return;
    const [x, y] = spot(e);
    if (!held.moved && Math.hypot(x - held.x, y - held.y) < 9) return;
    if (!held.moved) {
      held.moved = true; held.lx = x; held.ly = y;
      if (held.stone >= 0 && hooks.grabs() & 1 << held.stone) { hooks.grab(held.stone); lifted = stoneAt(held.stone); } else held.stone = -1;
    }
    if (held.stone >= 0) {
      const [gx, gz] = toGround(x, y, 0.35);
      if (lifted) lifted.mesh.position.set(gx, 0.35, gz);
    } else {
      const dt = Math.max(1, e.timeStamp - held.t);
      held.vx = mix(held.vx, (x - held.lx) / dt, 0.4); held.t = e.timeStamp;
      yaw -= (x - held.lx) * Math.PI / Math.max(320, Math.min(W, 700)); yawTo = yaw;
      tilt = tiltTo = Math.min(1.25, Math.max(0.45, tilt + (y - held.ly) * 0.005));
      held.lx = x; held.ly = y;
    }
    wake();
  });
  const quarter = a => Math.round((a - Math.PI / 4) / (Math.PI / 2)) * Math.PI / 2 + Math.PI / 4;
  const release = e => {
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
    } else {
      // A flick carries on to the next quarter; a slow drag settles on the closest one.
      const fling = e.timeStamp - h.t < 80 ? h.vx : 0;
      yawTo = quarter(yaw - Math.max(-1, Math.min(1, fling * 0.9)) * Math.PI / 3);
      tiltTo = tilt < ISO + 0.12 ? ISO : tilt;
    }
    wake();
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  // ---- clock ------------------------------------------------------------------------------
  let frame = 0, last = 0, awakeUntil = 0;
  const wake = () => { awakeUntil = performance.now() + 400; };
  function advance(dt) {
    time += dt;
    for (const t of tweens.slice()) { t.t += dt; const k = Math.min(1, t.t / t.secs); t.fn(k); if (k === 1) { tweens.splice(tweens.indexOf(t), 1); t.done(); } }
    if (idleTurn && !held) { yaw += dt * 0.12; yawTo = yaw; }
    else if (!held) {
      const k = 1 - Math.exp(-dt * (calm.matches ? 40 : 9));
      yaw += (yawTo - yaw) * k; tilt += (tiltTo - tilt) * k;
      if (Math.abs(yawTo - yaw) > 0.001 || Math.abs(tiltTo - tilt) > 0.001) wake();
    }
    if (inset) for (const k in inset) {
      const gap = insetTo[k] - inset[k];
      inset[k] = Math.abs(gap) < 0.5 || calm.matches ? insetTo[k] : inset[k] + gap * (1 - Math.exp(-dt * 8));
      if (gap) wake();
    }
    const rest = calm.matches ? 0 : 0.5;
    sailSpeed = rest + (sailSpeed - rest) * Math.exp(-dt * 0.8);
    spin -= sailSpeed * dt; sails.rotation.z = spin;
    if (!calm.matches) wind.value = time;
    mill.rotation.y = yaw - 0.45;                                    // a post mill turns to face the wind
    const beat = 0.5 + 0.5 * Math.sin(time * 4.5);
    for (const m of marks) {
      m.go.scale.setScalar(0.92 + beat * 0.16); m.take.scale.setScalar(0.96 + beat * 0.1);
      m.last.material.opacity = 0.75;
    }
    const sel = selected >= 0 && stoneAt(selected);
    if (sel && sel !== lifted && !tweens.length) sel.mesh.position.y = GROUND + 0.14 + beat * 0.05;
  }
  function draw() { aim(); renderer.render(scene, camera); }
  function loop(now) {
    frame = requestAnimationFrame(loop);
    const busy = held || tweens.length || now < awakeUntil || sailSpeed > 2;
    if (!busy && now - last < 32) return;                            // half rate when only the wind is moving
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    advance(dt); draw();
  }
  const run = on => { cancelAnimationFrame(frame); if (on) { last = performance.now(); frame = requestAnimationFrame(loop); } };
  document.addEventListener('visibilitychange', () => run(!document.hidden));
  new ResizeObserver(resize).observe(canvas);
  resize(); run(true);

  return {
    hooks, sync, shake, celebrate, win, mark, wait, screenOf, advance, draw, run,
    turn(quarters) { idleTurn = false; yawTo = quarter(yawTo) + quarters * Math.PI / 2; wake(); },
    idle(on) { idleTurn = on && !calm.matches; if (!idleTurn) yawTo = quarter(yaw); wake(); },
    // Look from one player's side, taking the short way round.
    face(s) {
      idleTurn = false;
      const goal = Math.PI / 4 + (s ? Math.PI : 0);
      yawTo = goal + Math.round((yaw - goal) / TAU) * TAU; tiltTo = ISO; wake();
    },
    inset(i) { insetTo = i; wake(); },
  };
}
