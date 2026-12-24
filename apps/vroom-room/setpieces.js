// The parts of a track that move or tower over it: falling bridges, rings of fire, tunnels of light, great arches,
// painted take-offs and landings, warning signs, and what holds the road up in each place.
import * as T from './vendor/three.js';
import { part as P, merge, box, tube, ring, slab, picture } from './shapes.js';
import { FLOOR } from './levels.js';
import { noise, earth, halos } from './nature.js';
import { beam } from './places.js';

const HALF = Math.PI / 2, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), C = new T.Color(), A = V(), S = V(1, 1, 1), UP = V(0, 1, 0);
export const RING = 2.5;                                                           // how big a ring of fire is

// One storey, two units high, of whatever the road stands on in each place, and the cap that spreads the load at the top.
const container = () => { const o = [P(box(5.2, 1.98, 2.5, 0.02, 1), '#ffffff', [0, 1, 0])]; for (let i = 0; i < 13; i++) for (const k of [1, -1]) o.push(P(box(0.18, 1.66, 0.07, 0.01, 1), '#d2d2d2', [-2.34 + i * 0.39, 1, k * 1.26])); for (const y of [0.08, 1.92]) for (const k of [1, -1]) o.push(P(box(5.24, 0.16, 0.1, 0.01, 1), '#b4b4b4', [0, y, k * 1.25])); for (const x of [-2.58, 2.58]) for (const z of [-1.2, 1.2]) o.push(P(box(0.14, 2, 0.16, 0.01, 1), '#a9a9a9', [x, 1, z])); return merge(o); };
const trestle = () => { const o = [], c = '#8a6440', d = '#6f4e30'; for (const x of [-0.7, 0.7]) { for (const z of [-1.3, 0, 1.3]) o.push(P(new T.CylinderGeometry(0.14, 0.15, 2, 6, 1, true), c, [x, 1, z])); o.push(beam([x, 0.08, -1.7], [x, 0.08, 1.7], 0.2, d), beam([x * 1.2, 0.1, -1.4], [x * 1.2, 1.9, 1.4], 0.13, d), beam([x * 1.2, 0.1, 1.4], [x * 1.2, 1.9, -1.4], 0.13, d)); } for (const z of [-1.3, 1.3]) o.push(beam([-0.7, 0.1, z], [0.7, 1.9, z], 0.11, d), beam([-1, 0.08, z], [1, 0.08, z], 0.15, d)); return merge(o); };
const column = () => merge([P(box(1.3, 2, 1.7, 0.01, 1), '#8e929c', [0, 1, 0]), P(box(1.34, 0.05, 1.74, 0.01, 1), '#5d616b', [0, 0.02, 0])]);
export const HOLDS = {
  canyon: { leg: trestle }, snow: { leg: trestle },
  docks: { leg: container, colours: ['#c8452f', '#2d6ea8', '#e0a52a', '#3f8a5c', '#d8dcdf', '#7a4a8c'] },
  city: { leg: column, cap: () => merge([P(slab([[-1.62, 0.5], [1.62, 0.5], [1.62, 0.15], [0.8, -0.6], [-0.8, -0.6], [-1.62, 0.15]], 1.5, 0.05, 0.03, 0).rotateY(HALF), '#9a9ea8')]), glow: true },
};

/* Yellow and black at the lip of a jump; bright arrows where to land. */
const paintwork = () => picture(256, 512, (c, w, h) => {
  c.clearRect(0, 0, w, h); c.save(); c.beginPath(); c.rect(0, h / 2, w, h / 2); c.clip(); c.fillStyle = '#ffc61a'; c.fillRect(0, h / 2, w, h / 2); c.fillStyle = '#17191d'; for (let i = -4; i < 9; i++) { c.beginPath(); c.moveTo(i * 64, h); c.lineTo(i * 64 + 32, h); c.lineTo(i * 64 + 160, h / 2); c.lineTo(i * 64 + 128, h / 2); c.fill(); } c.restore();
  for (let i = 0; i < 3; i++) { const y = 20 + i * 80; c.fillStyle = i % 2 ? '#ffffffee' : '#ff5a26ee'; c.beginPath(); c.moveTo(24, y + 58); c.lineTo(w / 2, y); c.lineTo(w - 24, y + 58); c.lineTo(w - 24, y + 24 + 58 - 34); c.lineTo(w / 2, y - 14); c.lineTo(24, y + 24); c.closePath(); c.fill(); }
});
/* Three signs on one picture: a jump, a loop and a drop. */
const signs = () => picture(768, 256, (c) => {
  for (let i = 0; i < 3; i++) {
    c.save(); c.translate(i * 256 + 128, 128); c.fillStyle = '#17191d'; c.beginPath(); c.roundRect(-122, -122, 244, 244, 34); c.fill(); c.fillStyle = '#ffc61a'; c.beginPath(); c.roundRect(-108, -108, 216, 216, 24); c.fill();
    c.strokeStyle = c.fillStyle = '#17191d'; c.lineWidth = 24; c.lineCap = c.lineJoin = 'round'; c.beginPath();
    if (!i) { c.moveTo(-74, 62); c.quadraticCurveTo(10, 58, 34, -20); c.stroke(); c.beginPath(); c.moveTo(-8, -20); c.lineTo(52, -78); c.lineTo(76, 2); c.closePath(); c.fill(); }
    else if (i === 1) { c.arc(0, -6, 50, 1.9, 1.9 + 5.1); c.stroke(); c.beginPath(); c.moveTo(12, 76); c.lineTo(84, 54); c.lineTo(24, 14); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-76, 62); c.lineTo(-14, 62); c.stroke(); }
    else { c.moveTo(-74, -56); c.quadraticCurveTo(6, -52, 32, 20); c.stroke(); c.beginPath(); c.moveTo(-10, 22); c.lineTo(54, 78); c.lineTo(74, -4); c.closePath(); c.fill(); }
    c.restore();
  }
});

// A strip lying on the road from point i to point j, using the picture from v0 to v1.
function strip(frame, i, j, v0, v1, out) {
  const from = out.pos.length / 3;
  for (let k = i; k <= j; k++) { const { p, side, up } = frame[k], v = v0 + (v1 - v0) * (k - i) / (j - i); for (const s of [-1.44, 1.44]) { out.pos.push(p.x + side.x * s + up.x * 0.02, p.y + side.y * s + up.y * 0.02, p.z + side.z * s + up.z * 0.02); out.nor.push(up.x, up.y, up.z); out.uv.push(s < 0 ? 0 : 1, v); } if (k > i) { const a = from + (k - i) * 2 - 2; out.idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
}
// A rough stone arch right over the track. It reaches well out on the near side so the camera drives under it too.
function rockArch(x, z, top, seed) {
  const pos = [], idx = [], n = 44, m = 16, far = -19, near = 23, cz = (far + near) / 2, rz = (near - far) / 2;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    const t = -0.12 + (Math.PI + 0.24) * i / n, a = j / m * Math.PI * 2, foot = Math.abs(Math.cos(t)) ** 3, r = 1.7 + foot * 2.4, ny = Math.sin(t), nz = -Math.cos(t);
    const q = (noise(ny * 5 + Math.cos(a) * 1.3 + seed, nz * 5 + Math.sin(a) * 1.3) - 0.4) * 2.2 + (noise(ny * 14 + Math.cos(a) * 3 + seed, nz * 14 + Math.sin(a) * 3) - 0.5) * 0.9, k = r + q, w = Math.cos(a) * k;
    pos.push(x + Math.sin(a) * k * 1.25 + Math.sin(t * 3 + seed) * 0.8, FLOOR + ny * (top + w), cz + nz * (rz + w));
    if (i && j) { const b = i * (m + 1) + j, o = b - m - 1; idx.push(o - 1, b - 1, o, o, b - 1, b); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal; for (let i = 0; i <= n; i++) { const a = i * (m + 1), b = a + m, v = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); }
  return P(g, '#ffffff');
}
const STONE = {
  alpine: () => earth('archstone', { up: ['#6f923f', 0.5, 'meadow', 512], side: ['#87857d', 0.45, 'crag', 256], scale: 8, tall: 8, steep: 0.6, bump: 1.3 }),
  canyon: () => earth('redarch', { up: ['#c98a5c', 0.3, 'crag', 256], side: ['#b5673f', 0.3, 'strata', 256], scale: 6, tall: 12, steep: 0.7, bump: 1.2 }),
  snow: () => earth('icearch', { up: ['#eef3fa', 0.08, 'drift', 256], side: ['#6f8fb8', 0.35, 'crag', 256], scale: 6, tall: 9, steep: 0.5, bump: 1 }),
};
// A dockside crane the road runs beneath, with a container hanging from it.
function crane(x, top, steel) {
  const o = [], red = '#d8432c', h = FLOOR + top; for (const z of [-18, 21]) for (const k of [-3, 3]) { o.push(beam([x + k, FLOOR - 5, z], [x + k * 0.55, h, z], 0.7, red)); if (k > 0) for (let y = 0; y < 3; y++) o.push(beam([x - 3 + y * 0.4, FLOOR + y * top / 3, z], [x + 2.6 - y * 0.4, FLOOR + (y + 1) * top / 3, z], 0.26, red)); }
  for (const k of [-1.65, 1.65]) for (const y of [h, h + 2.2]) o.push(beam([x + k, y, -26], [x + k, y, 26], 0.42, red)); for (let z = -25, i = 0; z < 25; z += 2.6, i++) for (const k of [-1.65, 1.65]) o.push(beam([x + k, h + (i % 2 ? 2.2 : 0), z], [x + k, h + (i % 2 ? 0 : 2.2), z + 2.6], 0.2, red));
  o.push(P(box(3.4, 1.9, 2.6, 0.1, 1), '#f0f2f4', [x, h - 1.3, -7]), P(box(3.5, 0.9, 1.8, 0.05, 1), '#263746', [x, h - 1.2, -6.5])); for (const k of [-1.8, 1.8]) o.push(beam([x + k, h, -12], [x + k, h - 5, -12], 0.07, steel)); o.push(container().scale(1, 1.2, 1).translate(x, h - 7.4, -12));
  return merge(o);
}

// `stage` lends its frames and its way of laying many copies of a shape.
export function setPieces(id, track, R, mat, { frames, night }) {
  const g = new T.Group(), glows = [], add = (geo, m, cast = true) => { const o = new T.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = true; g.add(o); return o; };
  // --- paint on the road
  const paint = { pos: [], nor: [], uv: [], idx: [] };
  track.runs.forEach((run, r) => { const f = frames(run), n = run.length; if (n < 12) return; if (r && run[1].kind !== 'bounce' && run[1].kind !== 'crumble') strip(f, 1, Math.min(8, n - 2), 0.5, 1, paint); if (r < track.runs.length - 1 && run[n - 2].kind !== 'bounce') strip(f, n - 4, n - 1, 0, 0.5, paint); });
  if (paint.idx.length) { const q = new T.BufferGeometry(), f = (k, a, n) => q.setAttribute(k, new T.BufferAttribute(new Float32Array(a), n)); f('position', paint.pos, 3); f('normal', paint.nor, 3); f('uv', paint.uv, 2); q.setIndex(paint.idx); const m = new T.MeshStandardMaterial({ map: paintwork(), transparent: true, roughness: 0.6, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); if (night) { m.emissive = new T.Color('#ffffff'); m.emissiveMap = m.map; m.emissiveIntensity = 0.35; } add(q, m, false); }
  // --- signs on the far side, a second or so before you need them
  const faces = [], stands = [], sign = (x, k) => { if (x < 18) return; const r = track.zAt(x), q = new T.PlaneGeometry(1.7, 1.7), u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, (k + u.getX(i)) / 3); faces.push(q.rotateY(-0.55).translate(x, r.y + 2.35, r.z - 2.1)); stands.push(beam([x, r.y - 0.3, r.z - 1.75], [x, r.y + 1.7, r.z - 2.15], 0.12, '#c3c9cf'), P(box(1.74, 1.74, 0.06, 0.01, 1), '#2a2e35').rotateY(-0.55).translate(x + 0.03, r.y + 2.35, r.z - 2.15)); };
  let was = -99; for (const q of track.gaps) { if (q.a - was > 26 && q.b - q.a > 12) sign(q.a - 13, 0); was = q.a; } for (const l of track.loops) if (l.after === undefined) sign(l.cx - l.r - 5, 1);
  for (let i = 12, x = -99; i < track.rail.length; i++) { const p = track.rail[i], q = track.rail[Math.min(track.rail.length - 1, i + 16)]; if (p.x - x > 30 && p.kind === 'road' && q.kind === 'road' && p.y - q.y > 3 && Math.abs(p.a) < 0.2) { sign(p.x - 1, 2); x = p.x; } }
  if (faces.length) { const m = new T.MeshStandardMaterial({ map: signs(), roughness: 0.5, transparent: true, side: T.DoubleSide }); if (night) { m.emissive = new T.Color('#ffffff'); m.emissiveMap = m.map; m.emissiveIntensity = 0.6; } add(T.mergeGeometries(faces), m, false); add(merge(stands), mat); }

  // --- a bridge of loose planks
  const planks = []; for (const run of track.runs) run.forEach((p, i) => { const q = run[i + 1]; if (q?.kind === 'crumble') planks.push({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 - 0.09, z: (p.z + q.z) / 2, yaw: p.yaw, a: q.a, t: -1, k: Math.random() }); });
  let deck = null; const drawPlank = (b, i) => { const t = Math.max(0, b.t); deck.setMatrixAt(i, M.compose(A.set(b.x, Math.max(FLOOR + 0.1, b.y - 9 * t * t), b.z + (b.k - 0.5) * t * 1.5), Q.setFromEuler(E.set((b.k - 0.5) * 5 * t, -b.yaw, b.a + (b.k * 3 - 1) * 2.4 * t, 'YXZ')), S.set(1, 1, 1))); };
  if (planks.length) {
    deck = new T.InstancedMesh(merge([P(box(0.44, 0.15, 3.1, 0.02, 1), '#ffffff'), ...[-1.36, 1.36].map(z => P(box(0.46, 0.17, 0.2, 0.01, 1), '#ff7a2a', [0, 0.01, z]))]), mat, planks.length); deck.castShadow = deck.receiveShadow = true; deck.frustumCulled = false; g.add(deck);
    planks.forEach((b, i) => { drawPlank(b, i); deck.setColorAt(i, C.set(['#a9794a', '#94683e', '#b98a58', '#86603a'][Math.floor(b.k * 4)])); });
  }
  // --- tunnels of light
  const hoops = []; for (const q of track.tubes) for (let x = q.a + 0.6; x < q.b; x += 1.7) { const r = track.zAt(x); hoops.push([x, r.y + 0.55, r.z, r.yaw]); }
  let lit = null; if (hoops.length) {
    lit = new T.InstancedMesh(new T.TorusGeometry(2.3, 0.075, 6, 30, Math.PI + 0.7).rotateZ(-0.35).rotateY(HALF), new T.MeshBasicMaterial(), hoops.length); lit.frustumCulled = false; g.add(lit); hoops.forEach(([x, y, z, yaw], i) => { lit.setMatrixAt(i, M.compose(A.set(x, y, z), Q.setFromAxisAngle(UP, -yaw), S.set(1, 1, 1))); lit.setColorAt(i, C.set('#fff')); });
    const feet = new T.InstancedMesh(merge([-1, 1].flatMap(k => [P(box(0.34, 0.5, 0.3, 0.03, 1), '#23272e', [0, -0.45, k * 2.2]), P(box(0.12, 0.12, 0.7, 0.02, 1), '#7b838b', [0, -0.75, k * 1.9])])), mat, hoops.length); feet.frustumCulled = false; for (let i = 0; i < hoops.length; i++) { lit.getMatrixAt(i, M); feet.setMatrixAt(i, M); } g.add(feet);
  }
  // --- rings of fire
  const hot = new T.MeshBasicMaterial({ color: new T.Color('#ff7a18').multiplyScalar(1.6) });
  for (const f of track.rings) { const q = new T.Group(), a = new T.Mesh(new T.TorusGeometry(RING, 0.09, 8, 48).rotateY(HALF), hot), h = f.y - FLOOR; q.add(a); const b = new T.Mesh(merge([P(ring(RING + 0.16, 0.12, 48).rotateY(HALF), '#3a3d43'), ...[-1, 1].flatMap(k => [beam([0, -h, k * 3.6], [0, 0.2, k * 2.68], 0.2, '#8b939b'), beam([-1.6, -h, k * 3.6], [0, -1, k * 2.8], 0.12, '#8b939b'), beam([1.6, -h, k * 3.6], [0, -1, k * 2.8], 0.12, '#8b939b')]), beam([0, -RING - 0.2, -2.9], [0, -RING - 0.2, 2.9], 0.14, '#8b939b')]), mat); b.castShadow = true; q.add(b); q.position.set(f.x, f.y, f.z); q.rotation.y = -f.yaw; g.add(q); glows.push([f.x, f.y, f.z, 8, '#7a2c08']); }
  // --- something huge to drive under
  const neon = []; track.gates.forEach((q, i) => {
    const top = Math.max(18, q.y - FLOOR + 12);
    if (STONE[id]) add(rockArch(q.x, q.z, top, i * 7 + track.length % 9), STONE[id]());
    else if (id === 'docks') { add(crane(q.x, top, '#aeb6be'), mat); }
    else for (let k = 0; k < 5; k++) { const c = ['#22e6ff', '#ff3fa8', '#ffd23f', '#ff3fa8', '#22e6ff'][k], m = new T.Mesh(new T.TorusGeometry(1, 0.008, 6, 64, Math.PI).rotateY(HALF).scale(16, top - 2 + Math.sin(k * 0.785) * 2.4, 17), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(1.7) })); m.position.set(q.x + k * 3.4, FLOOR, 2.5); m.base = new T.Color(c); neon.push(m); g.add(m); }
  });
  if (glows.length) g.add(halos(glows));
  const bands = R.night ? ['#22e6ff', '#ff3fa8'] : ['#ff8a1f', '#ffe14a'];
  return {
    group: g, fallen: 0,
    // Planks let go a moment after the car has gone over them.
    bridge(x, dt) { let any = false; planks.forEach((b, i) => { if (b.t < 0 && x > b.x + 2.4 + b.k * 0.8 && x < b.x + 40) { b.t = 0; this.fallen++; } if (b.t >= 0 && b.t < 1.6) { b.t += dt; drawPlank(b, i); any = true; } }); if (any) deck.instanceMatrix.needsUpdate = true; },
    mend(x = -1e9) { if (!deck) return; planks.forEach((b, i) => { if (b.x > x) b.t = -1; drawPlank(b, i); }); deck.instanceMatrix.needsUpdate = true; },
    update(t) {
      if (lit) { for (let i = 0; i < hoops.length; i++) { const k = 0.5 + 0.5 * Math.cos(i * 0.7 - t * 9); lit.setColorAt(i, C.set(bands[Math.floor(i / 3) % 2]).multiplyScalar(0.55 + k * k * k * 1.7)); } lit.instanceColor.needsUpdate = true; }
      hot.color.set('#ff7a18').multiplyScalar(1.4 + Math.sin(t * 17) * 0.25 + Math.sin(t * 29) * 0.2); neon.forEach((m, i) => m.material.color.copy(m.base).multiplyScalar(0.9 + 1.1 * Math.max(0, Math.cos(i * 1.1 - t * 4))));
    },
  };
}
