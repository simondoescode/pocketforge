// The big stunt machines: fans that blow the car across a gap, pipes to drive through, the spiral round a barrel roll,
// windmills, and giant sandcastles to drive over.
import * as T from './vendor/three.js';
import { part as P, merge, box, ball, tube, ring, picture } from './shapes.js';
import { FLOOR } from './levels.js';
import { noise, earth } from './nature.js';
import { bucket } from './beach.js';
import { beam } from './places.js';

const HALF = Math.PI / 2, TAU = Math.PI * 2, M = new T.Matrix4(), V = (x, y, z) => new T.Vector3(x, y, z);
const PIPE = { alpine: '#f2b01e', canyon: '#f2b01e', docks: '#e8622a', city: '#7b4dff', snow: '#e23c33', beach: '#12b3b8' };
const path = (f, x) => f.y + f.m * (x - f.a) - f.k * (x - f.a) ** 2;

const housing = h => { const o = [P(new T.CylinderGeometry(2.7, 2.5, 1.3, 36, 1, true), '#e6402f'), P(new T.CylinderGeometry(2.55, 2.35, 1.3, 36, 1, true).scale(-1, 1, 1), '#30353d'), P(ring(2.7, 0.16, 40), '#ffffff', [0, 0.66, 0], [HALF, 0, 0]), P(ring(2.5, 0.12, 40), '#ffffff', [0, -0.66, 0], [HALF, 0, 0]), P(tube(0.5, 0.6, 0.9, 18), '#23272e')]; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; if (i % 2) o.push(P(box(0.75, 1.1, 0.06, 0.01, 1), '#ffffff', [Math.sin(a) * 2.63, 0, Math.cos(a) * 2.63], [0, a, 0])); } for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.785, c = Math.cos(a), s = Math.sin(a); o.push(beam([0, -0.3, 0], [c * 2.5, -0.3, s * 2.5], 0.14, '#4a515b'), beam([c * 2.5, -0.5, s * 2.5], [c * 3.1, -h, s * 3.1], 0.24, '#8f979f'), P(box(0.8, 0.3, 0.8, 0.03, 1), '#a3a19b', [c * 3.1, -h + 0.1, s * 3.1])); if (h > 5) for (let y = 2; y < h - 1; y += 3) { const b = a + HALF; o.push(beam([c * 2.6, -y, s * 2.6], [Math.cos(b) * 2.7, -Math.min(h - 0.4, y + 3), Math.sin(b) * 2.7], 0.12, '#8f979f')); } } return merge(o); };
const blades = () => merge([P(ball(0.55, 18), '#ffc62a', [0, 0.35, 0], [0, 0, 0], [1, 0.6, 1]), ...Array.from({ length: 5 }, (_, i) => P(box(2, 0.07, 0.95, 0.03, 1).rotateX(0.5).translate(1.3, 0.1, 0).rotateY(i / 5 * TAU), i % 2 ? '#ffc62a' : '#ffd968'))]);
const mill = () => merge([P(tube(1.5, 2.5, 11, 14), '#f3ede0', [0, 5.5, 0]), P(tube(1.95, 1.95, 0.25, 14), '#8a5a3a', [0, 8.2, 0]), P(new T.ConeGeometry(1.9, 1.9, 14), '#b8402f', [0, 11.9, 0]), P(tube(0.28, 0.28, 2.2, 12), '#5a4632', [0, 10.8, 1.3], [HALF, 0, 0]), P(box(1.1, 2, 0.2, 0.05, 1), '#7a4a2c', [0, 1, 2.35], [-0.09, 0, 0]), ...[4, 7].map(y => P(box(0.7, 0.9, 0.2, 0.05, 1), '#2b3b4d', [0, y, 2.55 - y * 0.09], [-0.09, 0, 0]))]);
const sails = () => { const o = [P(tube(0.4, 0.4, 0.5, 14), '#5a4632', [0, 0, 0], [HALF, 0, 0])]; for (let i = 0; i < 4; i++) { const q = [P(box(0.16, 6.6, 0.12, 0.02, 1), '#6d5138', [0, 3.3, 0]), P(box(1.5, 5.2, 0.05, 0.01, 1), '#fbf6ea', [0.78, 3.8, 0])]; for (let y = 1.4; y < 6.5; y += 0.85) q.push(P(box(1.6, 0.07, 0.1, 0.01, 1), '#6d5138', [0.75, y, 0])); o.push(...q.map(g => g.rotateZ(i * HALF))); } return merge(o); };

// Everything a track needs of these. Gives back a function to move it all along.
export function stunts(id, track, mat, g) {
  const add = (geo, m, cast = true) => { const o = new T.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = true; g.add(o); return o; }, turns = [];
  // --- fans, and the streaks of wind above them
  const wind = [], still = [], props = [];
  for (const f of track.fans) { const n = Math.max(2, Math.round((f.b - f.a - 8) / 10)); for (let i = 0; i < n; i++) { const x = f.a + 5.5 + (f.b - f.a - 13) * i / (n - 1), top = path(f, x), z = track.zAt(x).z, y = Math.max(FLOOR + 1.2, Math.min(top, f.y, path(f, f.b)) - 3.6); still.push(housing(y - FLOOR).translate(x, y, z)); props.push([x, y, z]); for (let k = 0; k < 13; k++) wind.push({ x, y: y + 0.8, z, h: top + 3.5 - y, r: 0.6 + (k * 0.618 % 1) * 1.7, a: k * 2.4, p: k * 0.381 % 1 }); }
    if (id === 'alpine') for (const x of [f.a - 9, f.b + 14]) { const z = -14, m = add(mill(), mat), s = add(sails(), mat); m.position.set(x, FLOOR, z); s.position.set(x, FLOOR + 10.8, z + 2.5); turns.push(dt => { s.rotation.z -= dt * 0.8; }); } }
  let gusts = null; if (props.length) { add(merge(still), mat); const b = blades(); for (const [x, y, z] of props) { const m = add(b, mat); m.position.set(x, y, z); turns.push(dt => { m.rotation.y += dt * 13; }); } gusts = new T.InstancedMesh(new T.PlaneGeometry(0.07, 1.4), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.34, depthWrite: false, side: T.DoubleSide, fog: false }), wind.length); gusts.frustumCulled = false; g.add(gusts); }
  // --- pipes: painted on the far side, clear on the near side so the car can be seen
  const pipes = track.pipes.map(q => ({ ...q, on: track.zAt, R: 3.5, UP: 1.5 }));
  for (const q of track.lows) if (q.what === 'pipe') pipes.push({ a: q.a + 9, b: q.b - 27, R: 3.1, UP: 1.3, on: x => { const i = Math.max(1, q.run.findIndex(p => p.x >= x)), p = q.run[i], o = q.run[i - 1]; return { y: p.y, z: p.z, yaw: p.yaw, a: Math.atan2(p.y - o.y, p.x - o.x) }; } });      // the road under the high road, when it is a pipe
  if (pipes.length) {
    const solid = { pos: [], nor: [], uv: [], idx: [] }, glass = { pos: [], nor: [], uv: [], idx: [] }, bands = [];
    for (const q of pipes) { const { R, UP } = q, n = Math.ceil((q.b - q.a) / 0.8), at = i => { const x = q.a + (q.b - q.a) * i / n, r = q.on(x), up = V(-Math.sin(r.a), Math.cos(r.a), 0), side = V(-r.yaw, 0, 1).normalize(); return { o: V(x, r.y, r.z).addScaledVector(up, UP), up, side, a: r.a, yaw: r.yaw }; };
      for (const [out, a0, a1, m] of [[solid, 0.55, 3.25, 16], [glass, 3.25, 5.75, 14]]) { const from = out.pos.length / 3; for (let i = 0; i <= n; i++) { const f = at(i); for (let j = 0; j <= m; j++) { const t = a0 + (a1 - a0) * j / m, d = f.side.clone().multiplyScalar(-Math.sin(t)).addScaledVector(f.up, -Math.cos(t)), p = f.o.clone().addScaledVector(d, R); out.pos.push(p.x, p.y, p.z); out.nor.push(-d.x, -d.y, -d.z); out.uv.push((q.b - q.a) * i / n / 6, j / m); if (i && j) { const b = from + i * (m + 1) + j, c = b - m - 1; out.idx.push(c - 1, b - 1, c, c, b - 1, b); } } } }
      const hoops = Math.max(2, Math.round((q.b - q.a) / 6)); for (let k = 0; k <= hoops; k++) { const f = at(Math.round(k * n / hoops)), end = k === 0 || k === hoops, e = new T.TorusGeometry(R + 0.06, end ? 0.24 : 0.13, 8, 44, 5.2).rotateZ(-HALF + 0.55).rotateY(HALF); bands.push(P(e, end ? '#ffffff' : '#d9dde2').applyMatrix4(M.makeBasis(f.side.clone().cross(f.up).multiplyScalar(-1), f.up, f.side)).translate(f.o.x, f.o.y, f.o.z)); } }
    const make = q => { const b = new T.BufferGeometry(); for (const [k, a, n] of [['position', q.pos, 3], ['normal', q.nor, 3], ['uv', q.uv, 2]]) b.setAttribute(k, new T.BufferAttribute(new Float32Array(a), n)); b.setIndex(q.idx); return b; }, tone = PIPE[id];
    const art = picture(256, 256, (c, w, h) => { c.fillStyle = tone; c.fillRect(0, 0, w, h); c.fillStyle = '#0000001c'; for (let i = 0; i < 40; i++) c.fillRect((i * 67) % w, (i * 41) % h, 30 + i % 40, 1.5); c.fillStyle = '#ffffffd8'; for (const x of [40, 168]) { c.beginPath(); c.moveTo(x, h * 0.62); c.lineTo(x + 26, h * 0.62); c.lineTo(x + 58, h * 0.51); c.lineTo(x + 26, h * 0.4); c.lineTo(x, h * 0.4); c.lineTo(x + 32, h * 0.51); c.fill(); } c.fillStyle = '#0003'; for (let x = 8; x < w; x += 32) for (const y of [h * 0.12, h * 0.88]) { c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); } });
    add(make(solid), new T.MeshStandardMaterial({ map: art, roughness: 0.38, metalness: 0.1, side: T.DoubleSide, emissive: '#ffffff', emissiveMap: art, emissiveIntensity: 0.14 })); const clear = add(make(glass), new T.MeshStandardMaterial({ color: new T.Color(tone).lerp(new T.Color('#ffffff'), 0.7), transparent: true, opacity: 0.13, roughness: 0.06, metalness: 0.2, envMapIntensity: 2, side: T.DoubleSide, depthWrite: false }), false); clear.renderOrder = 2; add(merge(bands), mat);
  }
  // --- a spiral of ribbon that shows the way round a barrel roll
  const twists = []; for (const q of track.rolls) { const air = track.rail.filter(p => p.kind === 'air' && p.x > q.a + 0.5 && p.x < q.b - 0.5), n = air.length; for (const k of [0, 1]) { let was = null; for (let i = 0; i < n; i++) { const p = air[i], t = i / (n - 1), a = t * TAU * 1.25 + k * Math.PI, r = 3.3, at = [p.x, p.y + 0.8 + Math.sin(a) * r, p.z + Math.cos(a) * r]; if (was) twists.push(P(box(Math.hypot(at[0] - was[0], at[1] - was[1], at[2] - was[2]) + 0.06, 0.34, 0.05, 0.01, 1).rotateX(-a).rotateZ(Math.asin(Math.max(-1, Math.min(1, (at[1] - was[1]) / Math.hypot(at[0] - was[0], at[1] - was[1], at[2] - was[2]))))).rotateY(-Math.atan2(at[2] - was[2], at[0] - was[0])), i % 4 < 2 ? (k ? '#ff3f7f' : '#22b8f0') : '#ffffff', [(at[0] + was[0]) / 2, (at[1] + was[1]) / 2, (at[2] + was[2]) / 2])); was = at; } } }
  if (twists.length) add(merge(twists), new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), false);
  return (t, dt) => {
    if (dt) for (const f of turns) f(dt);
    if (gusts) { wind.forEach((w, i) => { const u = (t * 0.9 + w.p) % 1, a = w.a + t * 2.2 + u * 2, k = Math.sin(u * Math.PI); M.makeScale(k + 0.001, 0.5 + k * 0.7, 1).setPosition(w.x + Math.cos(a) * w.r, w.y + u * w.h, w.z + Math.sin(a) * w.r); gusts.setMatrixAt(i, M); }); gusts.instanceMatrix.needsUpdate = true; }
  };
}

const SAND = '#e3bd80';
export const sandy = () => { const m = earth('castlesand', { up: ['#e8ca94', 0.07, 'packed', 256], side: ['#dfb87c', 0.07, 'packed', 256], scale: 9, tall: 12, steep: 0.6, bump: 0.25 }); m.side = T.DoubleSide; return m; };
// A stretch of sandcastle with its top where the road is: walls, corner towers with flags, gates and windows.
// Whatever stands on the near side stays below the road, so nothing hides the car.
export function castle(x0, x1, y, mid) {
  const L = x1 - x0, h = y - FLOOR, cx = (x0 + x1) / 2, sand = [], trim = [], put = (list, o, x, yy, z) => list.push(o.rotateY(0).translate(x - L / 2, yy - y, z));
  put(sand, P(box(L, h, 7.4, 0, 1), SAND), L / 2, FLOOR + h / 2 - 0.015, -0.1); put(sand, P(box(L + 0.4, Math.max(0.6, h * 0.24), 9.4, 0, 1), SAND), L / 2, FLOOR + h * 0.12, 0);
  for (let x = 0.7; x < L; x += 1.5) { put(sand, P(box(0.85, 0.75, 0.5, 0.05, 1), SAND), x, y + 0.36, -3.55); put(sand, P(box(0.85, 0.7, 0.45, 0.05, 1), SAND), x, y - 0.75, 3.8); } put(sand, P(box(L, 0.34, 0.7, 0.02, 1), SAND), L / 2, y - 1.2, 3.75);
  const n = Math.max(1, Math.round(L / 9)); for (let i = 0; i <= n; i++) { const x = L * i / n, tall = h + 2.6 + (i % 2) * 1.8, r = i % 2 ? 1.5 : 1.25; put(sand, bucket(r, tall, SAND), x, FLOOR, -5); put(sand, bucket(1.15, h - 0.75, SAND), x, FLOOR, 4.3);
    put(trim, beam([0, 0, 0], [0, 2.4, 0], 0.08, '#8a6a40'), x, FLOOR + tall, -5); put(trim, P(box(1.3, 0.7, 0.05, 0.01, 1), ['#ef4136', '#2a8fe0', '#ffd02e'][i % 3]), x + 0.65, FLOOR + tall + 2, -5); put(trim, P(box(0.42, 0.95, 0.1, 0.1, 2), '#7d5a30'), x, FLOOR + tall * 0.8, -5 + r + 0.02); if (h > 4) put(trim, P(box(0.4, 0.9, 0.1, 0.1, 2), '#7d5a30'), x, FLOOR + h * 0.55, 5.47);
    if (i < n) { const w = L / n, m = x + w / 2; put(trim, P(tube(1.15, 1.15, 0.12, 20), '#6b4a26', [0, 0, 0], [HALF, 0, 0]), m, FLOOR + h * 0.24 + 1.1, 3.62); put(trim, P(box(2.3, h * 0.24 + 1.1, 0.12, 0.01, 1), '#6b4a26'), m, FLOOR + (h * 0.24 + 1.1) / 2, 3.62); for (let k = 0; k < 5; k++) { const a = k / 4 * Math.PI; put(trim, P(ball(0.17, 8), ['#fff3df', '#ff9c7a', '#fff3df'][k % 3]), m + Math.cos(a) * 1.45, FLOOR + h * 0.24 + 1.1 + Math.sin(a) * 1.45, 3.68); } if (h > 5.5) for (const d of [-w * 0.33, w * 0.33]) put(trim, P(box(0.5, 1.1, 0.12, 0.12, 2), '#7d5a30'), m + d, FLOOR + h * 0.62, 3.62); } }
  return [sand, trim].map(l => { const q = merge(l), p = q.attributes.position; if (l === sand) for (let i = 0; i < p.count; i++) { const Y = p.getY(i); if (Y < -0.03 && Y > -h) { const X = p.getX(i), Z = p.getZ(i), k = (noise(X * 0.9 + cx, Y * 0.9 + Z) - 0.5) * 0.22; p.setXYZ(i, X + k, Y, Z + k); } } return q.rotateY(-mid.yaw).translate(cx, y, mid.z); });
}
