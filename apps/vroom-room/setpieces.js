// The parts of a track that move or tower over it: falling bridges, rings of fire, tunnels of light, great arches,
// painted take-offs and landings, warning signs, and what holds the road up in each place.
import * as T from './vendor/three.js';
import { part as P, merge, box, tube, ring, slab, picture, coarse } from './shapes.js';
import { FLOOR, DECK as W } from './levels.js';
import { noise, earth, halos } from './nature.js';
import { beam } from './places.js';
import { stunts, castle, sandy } from './stunts.js';
import { rides } from './rides.js';

const HALF = Math.PI / 2, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), C = new T.Color(), A = V(), S = V(1, 1, 1), UP = V(0, 1, 0);
export const RING = 3;                                                           // how big a ring of fire is

// One storey, two units high, of whatever the road stands on in each place, and the cap that spreads the load at the top.
const container = () => { const o = [P(box(5.2, 1.98, 2.5, 0.02, 1), '#ffffff', [0, 1, 0])]; for (let i = 0; i < 13; i += coarse.on ? 2 : 1) for (const k of [1, -1]) o.push(P(box(0.18, 1.66, 0.07, 0.01, 1), '#d2d2d2', [-2.34 + i * 0.39, 1, k * 1.26])); for (const y of [0.08, 1.92]) for (const k of [1, -1]) o.push(P(box(5.24, 0.16, 0.1, 0.01, 1), '#b4b4b4', [0, y, k * 1.25])); for (const x of [-2.58, 2.58]) for (const z of [-1.2, 1.2]) o.push(P(box(0.14, 2, 0.16, 0.01, 1), '#a9a9a9', [x, 1, z])); return merge(o); };
const column = () => merge([P(box(1.3, 2, 1.7, 0.01, 1), '#8e929c', [0, 1, 0]), P(box(1.34, 0.05, 1.74, 0.01, 1), '#5d616b', [0, 0.02, 0])]);
// A big toothed wheel.
const cog = (r, c) => { const n = Math.round(r * 5), o = [P(new T.TorusGeometry(r * 0.86, r * 0.1, 4, n * 2), c), P(tube(r * 0.2, r * 0.2, 0.7, 16), c, [0, 0, 0], [HALF, 0, 0])]; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; o.push(P(box(r * 0.17, r * 0.15, 0.5, 0.02, 1), c, [Math.cos(a) * r, Math.sin(a) * r, 0], [0, 0, a])); } for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; o.push(P(box(r * 0.8, r * 0.13, 0.32, 0.02, 1), c, [Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, 0], [0, 0, a])); } return merge(o); };
export const KERB = 0.36, SOLID = { rock: 1, boxes: 1, train: 1, roof: 1, castle: 1 };      // KERB: how wide the painted edge is. SOLID: no bridge is drawn for these, they are the road
export const HOLDS = {
  alpine: { tint: '#8d5a38' }, canyon: { tint: '#8a4632' }, docks: { tint: '#d2692a' }, snow: { tint: '#5a4338' }, beach: { tint: '#cfb48a' },
  city: { leg: column, cap: () => merge([P(slab([[-2.5, 0.5], [2.5, 0.5], [2.5, 0.15], [0.8, -0.6], [-0.8, -0.6], [-2.5, 0.15]], 1.5, 0.05, 0.03, 0).rotateY(HALF), '#9a9ea8')]), glow: true },
};

/* Yellow and black at the lip of a jump; bright arrows where to land. */
const paintwork = () => picture(256, 512, (c, w, h) => {
  c.clearRect(0, 0, w, h); c.save(); c.beginPath(); c.rect(0, h / 2, w, h / 2); c.clip(); c.fillStyle = '#ffc61a'; c.fillRect(0, h / 2, w, h / 2); c.fillStyle = '#17191d'; for (let i = -4; i < 9; i++) { c.beginPath(); c.moveTo(i * 64, h); c.lineTo(i * 64 + 32, h); c.lineTo(i * 64 + 160, h / 2); c.lineTo(i * 64 + 128, h / 2); c.fill(); } c.restore();
  for (let i = 0; i < 3; i++) { const y = 20 + i * 80; c.fillStyle = i % 2 ? '#ffffffee' : '#ff5a26ee'; c.beginPath(); c.moveTo(24, y + 58); c.lineTo(w / 2, y); c.lineTo(w - 24, y + 58); c.lineTo(w - 24, y + 24 + 58 - 34); c.lineTo(w / 2, y - 14); c.lineTo(24, y + 24); c.closePath(); c.fill(); }
});
/* Four signs on one picture: a jump, a loop, a drop, and one that says to slow down. */
const signs = () => picture(1024, 256, (c) => {
  for (let i = 0; i < 4; i++) {
    c.save(); c.translate(i * 256 + 128, 128); c.fillStyle = '#17191d'; c.beginPath(); c.roundRect(-122, -122, 244, 244, 34); c.fill(); c.fillStyle = '#ffc61a'; c.fillStyle = i === 3 ? '#e8322f' : '#ffc61a'; c.beginPath(); c.roundRect(-108, -108, 216, 216, 24); c.fill(); if (i === 3) { c.fillStyle = '#fff'; c.font = '900 82px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SLOW', 0, 6, 200); c.restore(); continue; }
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
  for (let k = i; k <= j; k++) { const { p, side, up } = frame[k], v = v0 + (v1 - v0) * (k - i) / (j - i); for (const s of [-W + 0.02, W - 0.02]) { out.pos.push(p.x + side.x * s + up.x * 0.02, p.y + side.y * s + up.y * 0.02, p.z + side.z * s + up.z * 0.02); out.nor.push(up.x, up.y, up.z); out.uv.push(s < 0 ? 0 : 1, v); } if (k > i) { const a = from + (k - i) * 2 - 2; out.idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
}
// A rough stone arch right over the track. It reaches well out on the near side so the camera drives under it too.
function rockArch(x, z, top, seed) {
  const pos = [], idx = [], n = 44, m = 16, far = -19, near = z + 26, cz = (far + near) / 2, rz = (near - far) / 2;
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
  alpine: () => earth('archstone', { up: ['#6f923f', 0.5, 'meadow', 512], side: ['#87857d', 0.45, 'crag', 256], scale: 8, tall: 8, steep: 0.8, bump: 0.35 }),
  canyon: () => earth('redarch', { up: ['#c98a5c', 0.3, 'crag', 256], side: ['#b5673f', 0.3, 'strata', 256], scale: 6, tall: 12, steep: 0.7, bump: 0.4 }),
  beach: () => earth('search', { up: ['#d9c08c', 0.2, 'crag', 256], side: ['#b89a6c', 0.35, 'strata', 256], scale: 6, tall: 10, steep: 0.7, bump: 0.4 }),
  snow: () => earth('icearch', { up: ['#eef3fa', 0.08, 'drift', 256], side: ['#6f8fb8', 0.35, 'crag', 256], scale: 6, tall: 9, steep: 0.86, bump: 0.35 }),
};
// A dockside crane the road runs beneath, with a container hanging from it.
function crane(x, z0, top, steel) {
  const o = [], red = '#d8432c', h = FLOOR + top; for (const z of [-18, z0 + 26]) for (const k of [-3, 3]) { o.push(beam([x + k, FLOOR - 5, z], [x + k * 0.55, h, z], 0.7, red)); if (k > 0) for (let y = 0; y < 3; y++) o.push(beam([x - 3 + y * 0.4, FLOOR + y * top / 3, z], [x + 2.6 - y * 0.4, FLOOR + (y + 1) * top / 3, z], 0.26, red)); }
  for (const k of [-1.65, 1.65]) for (const y of [h, h + 2.2]) o.push(beam([x + k, y, -26], [x + k, y, z0 + 30], 0.42, red)); for (let z = -25, i = 0; z < z0 + 28; z += 2.6, i++) for (const k of [-1.65, 1.65]) o.push(beam([x + k, h + (i % 2 ? 2.2 : 0), z], [x + k, h + (i % 2 ? 0 : 2.2), z + 2.6], 0.2, red));
  o.push(P(box(3.4, 1.9, 2.6, 0.1, 1), '#f0f2f4', [x, h - 1.3, -7]), P(box(3.5, 0.9, 1.8, 0.05, 1), '#263746', [x, h - 1.2, -6.5])); for (const k of [-1.8, 1.8]) o.push(beam([x + k, h, -12], [x + k, h - 5, -12], 0.07, steel)); o.push(container().scale(1, 1.2, 1).translate(x, h - 7.4, -12));
  return merge(o);
}

// Dusty wheel tracks worn into bare ground, and a painted lane for rooftops.
const ruts = c1 => picture(128, 256, (c, w, h) => { c.clearRect(0, 0, w, h); for (const x of [0.3, 0.7]) for (let k = 0; k < 5; k++) { c.fillStyle = c1; c.globalAlpha = 0.09 + k * 0.03; c.fillRect(w * x - 17 + k * 3, 0, 34 - k * 6, h); } c.globalAlpha = 0.25; for (let i = 0; i < 40; i++) c.fillRect(w * (0.3 + (i % 2) * 0.4) - 12, i * h / 40, 24, 2); });
const facade = night => picture(256, 256, (c, w, h) => { c.fillStyle = night ? '#3a3247' : '#8d6a58'; c.fillRect(0, 0, w, h); c.fillStyle = '#0003'; for (let y = 0; y < h; y += 8) c.fillRect(0, y, w, 1); for (let y = 0; y < 2; y++) for (let x = 0; x < 3; x++) { const X = 16 + x * 82, Y = 22 + y * 128; c.fillStyle = '#1b1c24'; c.fillRect(X - 5, Y - 5, 66, 88); c.fillStyle = (x * 7 + y * 5) % 3 ? '#ffcf7a' : '#2b3346'; c.fillRect(X, Y, 56, 78); c.fillStyle = '#1b1c24'; c.fillRect(X + 26, Y, 4, 78); c.fillRect(X, Y + 36, 56, 4); c.fillStyle = '#0000003a'; c.fillRect(X - 8, Y + 84, 72, 7); } });
// Cliffs, stacks of containers, goods trains and buildings, all with their tops where the road is.
function solids(id, track, R, mat, g, frames, night) {
  const rock = [], boxes = [], cars = [], under = [], tops = { pos: [], nor: [], uv: [], idx: [] }, walls = [], extra = [], sand = [], tint = HOLDS[id]?.tint || '#6f7682';
  for (const run of track.runs) { const f = frames(run); for (let i = 1; i < run.length; i++) { const skin = run[i].skin; if (!SOLID[skin] || run[i].kind === 'crumble') continue; let j = i; while (j + 1 < run.length && run[j + 1].skin === skin && run[j + 1].kind !== 'crumble') j++; const a = i - 1, b = j, x0 = run[a].x, x1 = run[b].x, y = run[a].y, mid = track.zAt((x0 + x1) / 2);
    if (skin === 'rock') { rock.push(cliff(run, a, b)); strip(f, a, b, 0, (x1 - x0) / 5, tops); }
    else if (skin === 'boxes') { const n = Math.max(1, Math.round((x1 - x0) / 5.3)), w = (x1 - x0) / n, h = y - FLOOR, rows = Math.max(1, Math.round(h / 2.1)); for (let k = 0; k < n; k++) { const c = track.zAt(x0 + (k + 0.5) * w); for (let r = 0; r < rows; r++) for (const z of [-1.3, 1.3]) boxes.push([c.x ?? x0 + (k + 0.5) * w, FLOOR + r * h / rows, c.z + z, -c.yaw, w / 5.24, h / rows / 2]); } }
    else if (skin === 'train') { const n = Math.max(1, Math.round((x1 - x0) / 11)), w = (x1 - x0) / n; for (let k = 0; k < n; k++) { const X = x0 + (k + 0.5) * w, c = track.zAt(X); cars.push([X, y, c.z, -c.yaw, w / 11, 1]); } const low = y - 4.35; for (let X = x0 + 2; X < x1; X += 9) if (low - FLOOR > 0.6) under.push([X, FLOOR, track.zAt(X).z, -track.zAt(X).yaw, 1, low - FLOOR - 0.3]); for (let k = a + 1; k <= b; k += 1) if (k % 2) { const p = run[k]; extra.push(P(box(1.06, 0.3, 4.4, 0.02, 1), '#4a4440').rotateY(-p.yaw).translate(p.x, low - 0.15, p.z)); } }
    else if (skin === 'castle') { const [a1, b1] = castle(x0, x1, y, mid); sand.push(a1); extra.push(b1); strip(f, a, b, 0, (x1 - x0) / 5, tops); }
    else { const q = box(x1 - x0, y - FLOOR, 8, 0, 1), u = q.attributes.uv, N = q.attributes.normal; for (let k = 0; k < u.count; k++) { const side = Math.abs(N.getZ(k)) > 0.5, top = Math.abs(N.getY(k)) > 0.5; u.setXY(k, top ? 0.01 : u.getX(k) * (side ? (x1 - x0) / 7 : 1.2), top ? 0.99 : u.getY(k) * (y - FLOOR) / 6); } walls.push(q.toNonIndexed().rotateY(-mid.yaw).translate((x0 + x1) / 2, (y + FLOOR) / 2 - 0.02, mid.z)); strip(f, a, b, 0, (x1 - x0) / 5, tops);
      const put = (o, dx, dz) => extra.push(o.translate(x0 + dx, y, mid.z + dz)), L = x1 - x0; put(P(box(L, 0.55, 0.3, 0.02, 1), '#565064', [L / 2, 0.25, 0]), 0, -3.85); put(P(box(L, 0.2, 0.3, 0.02, 1), '#565064', [L / 2, 0.08, 0]), 0, 3.85); for (let X = 3; X < L - 2; X += 8) { put(P(box(1.7, 1.1, 1, 0.05, 1), '#8a909c', [0, 0.6, 0]), X, -3.2); put(P(tube(0.36, 0.36, 0.1, 12), '#2a2d36', [0, 1.18, 0]), X, -3.2); } }
    i = j; } }
  const show = (geo, m, cast = true) => { const o = new T.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = true; g.add(o); }, many = (geo, list, m, colour) => { if (!list.length) return geo.dispose(); const o = new T.InstancedMesh(geo, m, list.length); list.forEach(([x, y, z, a, sx, sy], i) => { o.setMatrixAt(i, M.compose(A.set(x, y, z), Q.setFromAxisAngle(UP, a), S.set(sx, sy, 1))); if (colour) o.setColorAt(i, C.set(colour(i))); }); S.set(1, 1, 1); o.castShadow = o.receiveShadow = true; o.computeBoundingSphere(); g.add(o); };
  const stone = STONE[id] ? STONE[id]() : earth('greycliff', { up: ['#8a8d8c', 0.3, 'gravel', 256], side: ['#7a7c7c', 0.45, 'crag', 256], scale: 7, tall: 9, steep: 0.7, bump: 0.4 }); stone.side = T.DoubleSide; for (const q of rock) show(q, stone);
  if (tops.idx.length) { const q = new T.BufferGeometry(); for (const [k, a, n] of [['position', tops.pos, 3], ['normal', tops.nor, 3], ['uv', tops.uv, 2]]) q.setAttribute(k, new T.BufferAttribute(new Float32Array(a), n)); q.setIndex(tops.idx); show(q, new T.MeshStandardMaterial({ map: ruts(id === 'snow' ? '#5d6c8c' : id === 'beach' ? '#8a5f30' : '#2a1a10'), transparent: true, roughness: 0.95, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), false); }
  const PAL = ['#c8452f', '#2d7fa8', '#e39a2a', '#d9572f', '#3f9a8c', '#e8b23a']; many(container(), boxes, mat, i => PAL[(i * 5 + (i >> 3)) % PAL.length]); many(wagon(), cars, mat, i => ['#c4503c', '#b5452f', '#d0693f'][i % 3]); many(merge([-1, 1].flatMap(k => [beam([0, 0, k * 2.6], [0, 1, k * 1.6], 0.34, tint)]).concat([beam([0, 0.1, -2.5], [0, 0.95, 1.6], 0.16, tint)])), under, mat);
  if (sand.length) show(merge(sand), sandy());
  if (walls.length) { const art = facade(night), m = new T.MeshStandardMaterial({ map: art, roughness: 0.8 }); if (night) { m.emissive = new T.Color('#fff'); m.emissiveMap = art; m.emissiveIntensity = 0.55; } show(T.mergeGeometries(walls), m); } if (extra.length) show(merge(extra), mat);
}
// A goods wagon with ribbed sides, its roof at height 0.
function wagon() { const o = [P(box(10.5, 3.3, 4.5, 0.02, 1), '#ffffff', [0, -1.68, 0]), P(box(10.7, 0.12, 4.9, 0.01, 1), '#d8d8d8', [0, -0.07, 0]), P(box(10, 0.4, 2.6, 0.02, 1), '#2b2725', [0, -3.5, 0]), P(box(2.4, 2.8, 0.1, 0.01, 1), '#c9c9c9', [0, -1.75, 2.3])]; for (let i = 0; i < 12; i++) if (i < 5 || i > 6) for (const k of [-1, 1]) o.push(P(box(0.14, 3.1, 0.1, 0.01, 1), '#cfcfcf', [-4.95 + i * 0.9, -1.7, k * 2.29])); for (let i = 0; i < 10; i++) o.push(P(box(0.1, 0.05, 4.8, 0.01, 1), '#bdbdbd', [-4.7 + i * 1.04, 0, 0])); for (const x of [-3.8, -2.7, 2.7, 3.8]) for (const z of [-1.5, 1.5]) o.push(P(tube(0.46, 0.46, 0.2, 14), '#3a3633', [x, -3.85, z], [HALF, 0, 0])); return merge(o); }
// Rock from the road down to the ground: craggy at the sides, level where you drive.
function cliff(run, a, b) {
  const shape = [[5.6, 0], [5, 0.3], [4.5, 0.62], [3.9, 0.88], [3.3, 1], [0, 1], [-3.4, 1], [-4.3, 0.94], [-5, 0.6], [-5.8, 0.28], [-6.8, 0]], m = shape.length, pos = [], idx = [], at = []; for (let k = a; k < b; k += 2) at.push(k); at.push(b);
  at.forEach((k, i) => { const p = run[k], h = p.y - FLOOR + 1, end = i === 0 ? -1 : i === at.length - 1 ? 1 : 0; shape.forEach(([z, u], j) => { const top = u > 0.99, n = top ? 0 : noise(p.x * 0.42 + j * 7.3, u * h * 0.35 + z) - 0.45, q = top && z ? (noise(p.x * 0.5, z) - 0.5) * 0.7 : 0; pos.push(p.x + (end ? end * (1 - u) * 1.3 : 0) + n * 0.9 - 0, FLOOR - 1 + u * h - (top ? 0.015 : 0) + n * 0.8, p.z + z + n * 2.4 * Math.sign(z) + q); if (i && j) { const c = i * m + j, d = c - m; idx.push(d - 1, c - 1, d, d, c - 1, c); } }); });
  const last = (at.length - 1) * m; for (let j = 0; j < 5; j++) { const o = m - 1 - j; idx.push(j, o, j + 1, j + 1, o, o - 1, last + j, last + j + 1, last + o, last + j + 1, last + o - 1, last + o); }
  const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); q.setIndex(idx); const n = q.toNonIndexed(); n.computeVertexNormals();
  return P(n, '#ffffff');
}
// Where the signs go: [x, which one].
export function signSpots(track) {
  const out = [], put = (x, k) => out.push([x, k]);
  const calm = x => track.slows.some(q => x > q - 4 && x < q + 24); for (const x of track.slows) for (const d of [1, 9]) put(x + d, 3);
  let was = -99; for (const q of track.gaps) { if (q.a - was > 26 && q.b - q.a > 12 && !calm(q.a - 13)) put(q.a - 13, 0); was = q.a; } for (const l of track.loops) if (l.after === undefined) put(l.cx - l.r - 5, 1);
  for (let i = 12, x = -99; i < track.rail.length; i++) { const p = track.rail[i], q = track.rail[Math.min(track.rail.length - 1, i + 16)]; if (p.x - x > 30 && p.kind === 'road' && q.kind === 'road' && p.y - q.y > 3 && Math.abs(p.a) < 0.2) { put(p.x - 1, 2); x = p.x; } }
  return out;
}
// `stage` lends its frames and its way of laying many copies of a shape.
export function setPieces(id, track, R, mat, { frames, night }) {
  const g = new T.Group(), glows = [], add = (geo, m, cast = true) => { const o = new T.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = true; g.add(o); return o; };
  // --- paint on the road
  const paint = { pos: [], nor: [], uv: [], idx: [] };
  track.runs.forEach((run, r) => { const f = frames(run), n = run.length; if (n < 12 || run.low) return; if (r && !run.joined && run[1].kind !== 'bounce' && run[1].kind !== 'crumble') strip(f, 1, Math.min(8, n - 2), 0.5, 1, paint); if (r < track.runs.length - 1 && !run.open && run[n - 2].kind !== 'bounce') strip(f, n - 4, n - 1, 0, 0.5, paint); });
  if (paint.idx.length) { const q = new T.BufferGeometry(), f = (k, a, n) => q.setAttribute(k, new T.BufferAttribute(new Float32Array(a), n)); f('position', paint.pos, 3); f('normal', paint.nor, 3); f('uv', paint.uv, 2); q.setIndex(paint.idx); const m = new T.MeshStandardMaterial({ map: paintwork(), transparent: true, roughness: 0.6, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); if (night) { m.emissive = new T.Color('#ffffff'); m.emissiveMap = m.map; m.emissiveIntensity = 0.35; } add(q, m, false); }
  // --- signs on the far side, a second or so before you need them
  const faces = [], stands = [], sign = (x, k) => { if (x < 18) return; const r = track.zAt(x), q = new T.PlaneGeometry(1.7, 1.7), u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, (k + u.getX(i)) / 4); faces.push(q.rotateY(-0.55).translate(x, r.y + 2.35, r.z - 3.1)); stands.push(beam([x, r.y - 0.3, r.z - 2.7], [x, r.y + 1.7, r.z - 3.15], 0.12, '#c3c9cf'), P(box(1.74, 1.74, 0.06, 0.01, 1), '#2a2e35').rotateY(-0.55).translate(x + 0.03, r.y + 2.35, r.z - 3.15)); };
  for (const [x, k] of signSpots(track)) sign(x, k);
  if (faces.length) { const m = new T.MeshStandardMaterial({ map: signs(), roughness: 0.5, transparent: true, side: T.DoubleSide }); if (night) { m.emissive = new T.Color('#ffffff'); m.emissiveMap = m.map; m.emissiveIntensity = 0.6; } add(T.mergeGeometries(faces), m, false); add(merge(stands), mat); }

  // --- a bridge of loose planks
  const planks = []; for (const run of track.runs) run.forEach((p, i) => { const q = run[i + 1]; if (q?.kind === 'crumble') planks.push({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 - 0.09, z: (p.z + q.z) / 2, yaw: p.yaw, a: q.a, t: -1, k: Math.random() }); });
  let deck = null; const drawPlank = (b, i) => { const t = Math.max(0, b.t); deck.setMatrixAt(i, M.compose(A.set(b.x, Math.max(FLOOR + 0.1, b.y - 9 * t * t), b.z + (b.k - 0.5) * t * 1.5), Q.setFromEuler(E.set((b.k - 0.5) * 5 * t, -b.yaw, b.a + (b.k * 3 - 1) * 2.4 * t, 'YXZ')), S.set(1, 1, 1))); };
  if (planks.length) {
    deck = new T.InstancedMesh(merge([P(box(0.44, 0.15, 5, 0.02, 1), '#ffffff'), ...[-2.3, 2.3].map(z => P(box(0.46, 0.17, 0.26, 0.01, 1), '#ff7a2a', [0, 0.01, z]))]), mat, planks.length); deck.castShadow = deck.receiveShadow = deck.moves = true; deck.frustumCulled = false; g.add(deck);
    planks.forEach((b, i) => { drawPlank(b, i); deck.setColorAt(i, C.set(['#a9794a', '#94683e', '#b98a58', '#86603a'][Math.floor(b.k * 4)])); });
  }
  // --- tunnels of light
  const hoops = []; for (const q of track.tubes) for (let x = q.a + 0.6; x < q.b; x += 1.7) { const r = track.zAt(x); hoops.push([x, r.y + 0.55, r.z, r.yaw]); }
  let lit = null; if (hoops.length) {
    lit = new T.InstancedMesh(new T.TorusGeometry(3.15, 0.08, 6, 30, Math.PI + 0.7).rotateZ(-0.35).rotateY(HALF), new T.MeshBasicMaterial(), hoops.length); lit.frustumCulled = false; g.add(lit); hoops.forEach(([x, y, z, yaw], i) => { lit.setMatrixAt(i, M.compose(A.set(x, y, z), Q.setFromAxisAngle(UP, -yaw), S.set(1, 1, 1))); lit.setColorAt(i, C.set('#fff')); });
    const feet = new T.InstancedMesh(merge([-1, 1].flatMap(k => [P(box(0.34, 0.5, 0.3, 0.03, 1), '#23272e', [0, -0.6, k * 3.02]), P(box(0.12, 0.12, 0.7, 0.02, 1), '#7b838b', [0, -0.85, k * 2.75])])), mat, hoops.length); feet.frustumCulled = false; for (let i = 0; i < hoops.length; i++) { lit.getMatrixAt(i, M); feet.setMatrixAt(i, M); } g.add(feet);
  }
  // --- rings of fire
  const hot = new T.MeshBasicMaterial({ color: new T.Color('#ff7a18').multiplyScalar(1.6) });
  for (const f of track.rings) { const q = new T.Group(), a = new T.Mesh(new T.TorusGeometry(RING, 0.09, 8, 48).rotateY(HALF), hot), h = f.y - FLOOR; q.add(a); const b = new T.Mesh(merge([P(ring(RING + 0.16, 0.12, 48).rotateY(HALF), '#3a3d43'), ...[-1, 1].flatMap(k => [beam([0, -h, k * 3.6], [0, 0.2, k * 2.68], 0.2, '#8b939b'), beam([-1.6, -h, k * 3.6], [0, -1, k * 2.8], 0.12, '#8b939b'), beam([1.6, -h, k * 3.6], [0, -1, k * 2.8], 0.12, '#8b939b')]), beam([0, -RING - 0.2, -2.9], [0, -RING - 0.2, 2.9], 0.14, '#8b939b')]), mat); b.castShadow = true; q.add(b); q.position.set(f.x, f.y, f.z); q.rotation.y = -f.yaw; g.add(q); glows.push([f.x, f.y, f.z, 8, '#7a2c08']); }
  // --- painted edges: slanting blocks along the top and down the side of the road
  { const K = { pos: [], nor: [], uv: [], idx: [] }, lines = [[-W - KERB, 0.1, -W, 0.1, 0, 1], [W, 0.1, W + KERB, 0.1, 0, 1], [W + KERB, 0.1, W + KERB, -0.42, 1, 0], [-W - KERB, -0.42, -W - KERB, 0.1, 1, 0], [W, -0.02, W, 0.1, 0, 1], [-W, 0.1, -W, -0.02, 0, 1]];
    for (const run of track.runs) { const f = frames(run); let s = 0; for (let i = 1; i < run.length; i++) { const a = f[i - 1], b = f[i], was = s; s += Math.hypot(b.p.x - a.p.x, b.p.y - a.p.y); if (b.p.kind === 'crumble' || SOLID[b.p.skin]) continue;
      for (const [s0, u0, s1, u1, top] of lines) { const o = K.pos.length / 3, l = Math.hypot(s1 - s0, u1 - u0), ns = -(u1 - u0) / l, nu = (s1 - s0) / l; for (const [q, d] of [[a, was], [b, s]]) for (const [x, y, v] of [[s0, u0, 0], [s1, u1, 1]]) { const { p, side, up } = q; K.pos.push(p.x + side.x * x + up.x * y, p.y + side.y * x + up.y * y, p.z + side.z * x + up.z * y); K.nor.push(side.x * ns + up.x * nu, side.y * ns + up.y * nu, side.z * ns + up.z * nu); K.uv.push(d / 1.9 + (top ? 0.4 : 0), v); } K.idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } } }
    const [c1, c2] = R.kerb, art = picture(128, 64, (c, w, h) => { c.fillStyle = c1; c.fillRect(0, 0, w, h); c.fillStyle = c2; for (const x of [-w, 0, w]) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + w / 2, h); c.lineTo(x + w * 0.9, 0); c.lineTo(x + w * 0.4, 0); c.fill(); } c.fillStyle = 'rgba(40,25,15,.16)'; for (let i = 0; i < 26; i++) c.fillRect((i * 47) % w, (i * 29) % h, 3 + i % 9, 2); }), m = new T.MeshStandardMaterial({ map: art, roughness: 0.6, side: T.DoubleSide }); if (id === 'city') { m.emissive = new T.Color('#fff'); m.emissiveMap = art; m.emissiveIntensity = 0.9; }
    if (K.idx.length) { const q = new T.BufferGeometry(); for (const [k, a, n] of [['position', K.pos, 3], ['normal', K.nor, 3], ['uv', K.uv, 2]]) q.setAttribute(k, new T.BufferAttribute(new Float32Array(a), n)); q.setIndex(K.idx); add(q, m, false); } }
  // --- the real things the road runs over
  const blocks = new T.Group(); g.add(blocks); solids(id, track, R, mat, blocks, frames, night);
  // --- spokes under humpback bridges, and cogs turning beside the loops
  const spokes = [], tint = HOLDS[id]?.tint || '#6f7682'; for (const q of track.arches) { const mid = (q.a + q.b) / 2, n = 7; for (const k of [-1, 1]) { const at = x => { const r = track.zAt(x); return [x, r.y - 0.4, r.z + k * 2]; }, foot = [mid, q.y - 0.6, track.zAt(mid).z + k * 2]; for (let i = 1; i < n; i++) { const x = q.a + (q.b - q.a) * i / n; spokes.push(beam(foot, at(x), 0.2, tint)); } spokes.push(beam(at(q.a), at(q.b), 0.3, tint), beam([mid, FLOOR, foot[2] + k], foot, 0.36, tint)); for (const x of [q.a + 0.6, q.b - 0.6]) spokes.push(beam([x, FLOOR, track.zAt(x).z + k * 3], at(x), 0.32, tint)); } }
  if (spokes.length) add(merge(spokes), mat);
  const cogs = []; for (const l of track.loops) { if (l.after !== undefined || l.wheel) continue; const r = track.zAt(l.cx - l.r - 1.5), z = r.z - W - 1.5, m = add(cog(l.r * 0.78, id === 'snow' ? '#6d7f96' : id === 'city' ? '#4d5670' : id === 'beach' ? '#ff7a5c' : '#9a5a3c'), mat), post = add(merge([beam([l.cx, FLOOR, z - 0.9], [l.cx, l.cy, z - 0.9], 0.5, tint), beam([l.cx - 3, FLOOR, z - 0.9], [l.cx, l.cy, z - 0.9], 0.3, tint), P(tube(0.4, 0.4, 1.6, 14), '#33363c', [l.cx, l.cy, z - 0.3], [HALF, 0, 0])]), mat); m.position.set(l.cx, l.cy, z); m.spin = 0.5 * l.side; cogs.push(m); post.castShadow = true; }
  // --- something huge to drive under
  const neon = []; track.gates.forEach((q, i) => {
    const top = Math.max(18, q.y - FLOOR + 12);
    if (STONE[id]) add(rockArch(q.x, q.z, top, i * 7 + track.length % 9), STONE[id]());
    else if (id === 'docks') { add(crane(q.x, q.z, top, '#aeb6be'), mat); }
    else for (let k = 0; k < 5; k++) { const c = ['#22e6ff', '#ff3fa8', '#ffd23f', '#ff3fa8', '#22e6ff'][k], m = new T.Mesh(new T.TorusGeometry(1, 0.008, 6, 64, Math.PI).rotateY(HALF).scale(16, top - 2 + Math.sin(k * 0.785) * 2.4, 19 + q.z / 2), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(1.7) })); m.position.set(q.x + k * 3.4, FLOOR, 4.5 + q.z / 2); m.base = new T.Color(c); neon.push(m); g.add(m); }
  });
  const machines = stunts(id, track, mat, g), moving = rides(id, track, mat, g, night, frames); let since = 0;
  if (glows.length) g.add(halos(glows));
  const bands = R.night ? ['#22e6ff', '#ff3fa8'] : ['#ff8a1f', '#ffe14a'];
  return {
    group: g, fallen: 0, move: moving.move,
    // Planks let go a moment after the car has gone over them.
    bridge(x, dt) { let any = false; planks.forEach((b, i) => { if (b.t < 0 && x > b.x + 2.4 + b.k * 0.8 && x < b.x + 40) { b.t = 0; this.fallen++; } if (b.t >= 0 && b.t < 1.6) { b.t += dt; drawPlank(b, i); any = true; } }); if (any) deck.instanceMatrix.needsUpdate = true; },
    mend(x = -1e9) { if (!deck) return; planks.forEach((b, i) => { if (b.x > x) b.t = -1; drawPlank(b, i); }); deck.instanceMatrix.needsUpdate = true; },
    turn(dt) { for (const m of cogs) m.rotation.z -= dt * m.spin; },
    update(t) {
      machines(t, Math.min(0.1, Math.max(0, t - since))); since = t;
      if (lit) { for (let i = 0; i < hoops.length; i++) { const k = 0.5 + 0.5 * Math.cos(i * 0.7 - t * 9); lit.setColorAt(i, C.set(bands[Math.floor(i / 3) % 2]).multiplyScalar(0.55 + k * k * k * 1.7)); } lit.instanceColor.needsUpdate = true; }
      hot.color.set('#ff7a18').multiplyScalar(1.4 + Math.sin(t * 17) * 0.25 + Math.sin(t * 29) * 0.2); neon.forEach((m, i) => m.material.color.copy(m.base).multiplyScalar(0.9 + 1.1 * Math.max(0, Math.cos(i * 1.1 - t * 4))));
    },
  };
}
