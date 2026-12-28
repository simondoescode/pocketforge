// The big set pieces that move or that you drive inside: buildings with windows to burst through, great wheels and bowls,
// lifts, see-saws, moving roads, and whatever comes thundering up behind. All our own designs.
import * as T from './vendor/three.js';
import { part as P, merge, box, ball, tube, ring, slab, picture, coarse } from './shapes.js';
import { FLOOR, DECK as W, NOSE, TIP } from './levels.js';
import { RIDE } from './physics.js';
import { beam } from './places.js';

const HALF = Math.PI / 2, TAU = Math.PI * 2, M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), A = new T.Vector3(), S = new T.Vector3(), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TINT = { alpine: '#8d5a38', canyon: '#8a4632', docks: '#d2692a', city: '#59607a', snow: '#6d7f96', beach: '#d98a4a' };
const GAY = ['#ef4136', '#2a8fe0', '#ffd02e', '#35b36a', '#ff8fc4', '#ff7a2a'];

/* What each building looks like. `wall` and `trim` paint the shell; `fill` puts things along the back wall, one bay at a time. */
const lamp = (x, h, c = '#ffe9a8') => [P(box(0.06, 0.5, 0.06, 0, 1), '#22252b', [x, h - 0.25, -0.4]), P(tube(0.1, 0.42, 0.34, 12), '#2b3038', [x, h - 0.6, -0.4]), P(ball(0.17, 10), c, [x, h - 0.78, -0.4])];
const shelf = (x, y, w, things) => [P(box(w, 0.1, 0.8, 0.01, 1), '#7a5434', [x, y, -3.4]), ...things.map((c, i) => P(i % 2 ? box(0.4, 0.5, 0.4, 0.04, 1) : ball(0.26, 10), c, [x - w / 2 + 0.4 + i * (w - 0.8) / Math.max(1, things.length - 1), y + 0.31, -3.35]))];
const ROOMS = {
  barn: { wall: '#b5402f', trim: '#f6efe2', roof: '#6b4a34', fill: (x, i, h) => i % 2 ? [P(tube(0.9, 0.9, 1.5, 16), '#e0b84e', [x, 0.9, -3.1], [0, 0, HALF]), P(tube(0.9, 0.9, 1.5, 16), '#d3a940', [x + 0.4, 2.6, -3.2], [0, 0, HALF])] : [P(box(2.6, 1.7, 0.12, 0.02, 1), '#f6efe2', [x, 1.1, -3.6]), beam([x - 1.2, 0.3, -3.5], [x + 1.2, 1.9, -3.5], 0.14, '#b5402f'), beam([x - 1.2, 1.9, -3.5], [x + 1.2, 0.3, -3.5], 0.14, '#b5402f'), P(ring(0.45, 0.1, 18, 4.4), '#c9a23c', [x, 3.1, -3.6])] },
  wagon: { wall: '#c4503c', trim: '#2b2725', roof: '#8f3527', fill: (x, i) => [P(box(1.6, 1.5, 1, 0.03, 1), ['#b88d58', '#a87d4a'][i % 2], [x, 0.8, -3.1]), P(box(1.1, 1, 0.9, 0.03, 1), '#c49a63', [x + 0.2, 2.05, -3.1]), P(box(0.08, 4.4, 0.16, 0, 1), '#8a3527', [x + 1.8, 2.2, -3.7])] },
  mine: { wall: '#6b4a34', trim: '#c9a23c', roof: '#54382a', fill: (x, i) => i % 2 ? [P(box(2.2, 0.9, 1.1, 0.05, 1), '#5a6068', [x, 0.9, -3.1]), P(ball(0.5, 9), '#ffc62a', [x - 0.4, 1.5, -3.1]), P(ball(0.42, 9), '#ffd968', [x + 0.4, 1.45, -3]), ...[-0.7, 0.7].map(k => P(tube(0.3, 0.3, 0.14, 14), '#23272e', [x + k, 0.32, -2.5], [HALF, 0, 0]))] : [beam([x - 1.3, 0, -3.5], [x - 1.3, 4.6, -3.5], 0.34, '#7d5a3a'), beam([x + 1.3, 0, -3.5], [x + 1.3, 4.6, -3.5], 0.34, '#7d5a3a'), P(box(2.1, 1.3, 0.1, 0.02, 1), '#e8d6a8', [x, 2.6, -3.7])] },
  arcade: { wall: '#3a2a5e', trim: '#ff3fa8', roof: '#241a40', glow: true, fill: (x, i) => [P(box(1.2, 2.5, 1, 0.08, 1), GAY[i % 6], [x, 1.25, -3.2]), P(box(0.9, 0.75, 0.06, 0.02, 1), '#7ff0ff', [x, 1.75, -2.68], [-0.2, 0, 0]), P(ball(0.11, 8), '#ff2a1e', [x + 0.25, 1.24, -2.6]), P(box(1.1, 0.35, 0.1, 0.04, 1), '#ffe14a', [x, 2.7, -2.75])] },
  office: { wall: '#8a93a6', trim: '#e8ecf2', roof: '#5d6579', fill: (x, i) => i % 2 ? [P(box(2.2, 0.12, 1, 0.02, 1), '#b98a58', [x, 1.1, -3.1]), ...[-0.9, 0.9].map(k => P(box(0.1, 1.1, 0.9, 0.01, 1), '#5d6579', [x + k, 0.55, -3.1])), P(box(0.9, 0.6, 0.08, 0.03, 1), '#22262e', [x - 0.2, 1.65, -3.2]), P(box(0.8, 0.5, 0.04, 0.01, 1), '#9fe0ff', [x - 0.2, 1.65, -3.14])] : [P(tube(0.3, 0.22, 0.5, 12), '#c9603c', [x, 0.3, -3.2]), P(ball(0.62, 10), '#3f9a4c', [x, 1.2, -3.2]), P(box(1.5, 1.1, 0.06, 0.01, 1), '#ffffff', [x, 2.9, -3.7]), P(box(1.2, 0.1, 0.02, 0, 1), '#e0304a', [x, 3, -3.65], [0, 0, 0.35])] },
  warehouse: { wall: '#4f6b7d', trim: '#ffc61a', roof: '#3a4e5c', fill: (x, i) => [0, 1.75, 3.3].flatMap((y, k) => shelf(x, y + 0.2, 3, [GAY[(i + k) % 6], '#c49a63', GAY[(i + k + 2) % 6], '#a87d4a'])).concat([beam([x - 1.5, 0, -3.1], [x - 1.5, 4.4, -3.1], 0.1, '#ffc61a')]) },
  workshop: { wall: '#a8323a', trim: '#f4f7fb', roof: '#eef3fa', fill: (x, i) => [...shelf(x, 1.4, 3, ['#ef4136', '#35b36a', '#ffd02e', '#2a8fe0', '#ff8fc4']), ...shelf(x, 2.9, 3, ['#ffd02e', '#ef4136', '#ffffff', '#35b36a']), ...(i % 2 ? [P(box(1.1, 1, 1, 0.04, 1), '#35b36a', [x, 0.5, -3.1]), P(box(0.2, 1.03, 1.03, 0, 1), '#ffd02e', [x, 0.5, -3.1]), P(box(1.13, 1.03, 0.2, 0, 1), '#ffd02e', [x, 0.5, -3.1])] : [P(new T.ConeGeometry(0.8, 1.3, 10), '#2f7d46', [x, 0.7, -3.1])])] },
  castle: { wall: '#dfb87c', trim: '#c79a5c', roof: '#d2a868', fill: (x, i) => i % 2 ? [P(box(1.2, 3, 0.06, 0.01, 1), GAY[i % 6], [x, 2.7, -3.68]), P(ball(0.3, 10), '#fff3df', [x, 2.9, -3.62]), P(new T.ConeGeometry(0.6, 0.6, 4), GAY[i % 6], [x, 1, -3.68], [Math.PI, HALF / 2, 0], [1, 1, 0.08])] : [P(box(1.4, 1.7, 1, 0.06, 1), '#a87d4a', [x, 0.5, -3.1]), ...[-0.35, 0, 0.35].map(k => P(ball(0.24, 8), '#ffd02e', [x + k, 1.42, -3]))] },
  block: { wall: '#a08c80', trim: '#6b5d55', roof: '#7d6d63', fill: (x, i) => i % 2 ? [P(box(2.2, 0.9, 1, 0.1, 1), '#3f7f8c', [x, 0.5, -3.1]), P(box(2.2, 1, 0.3, 0.1, 1), '#4a909e', [x, 1.1, -3.5])] : [beam([x - 1, 0, -3.3], [x + 0.9, 4.3, -3.5], 0.16, '#6a3a2a'), P(box(1.5, 0.8, 0.9, 0.02, 1), '#8a786c', [x, 0.35, -3.1], [0.2, 0.4, 0.3]), P(box(1, 1.3, 0.08, 0.02, 1), '#d8c9a8', [x + 0.4, 2.7, -3.7], [0, 0, 0.12])] },
};
// The shell is open towards you, so the car can always be seen. Heights are measured from the road.
function room(q, deep) {
  const R = ROOMS[q.what] || ROOMS.office, L = q.b - q.a, h = q.h, o = [], n = Math.max(2, Math.round(L / 3.6));
  o.push(P(box(L, h + 1, 0.4, 0, 1), R.wall, [L / 2, (h + 1) / 2, -4]), P(box(L + 0.5, 0.96, 8.2, 0, 1), R.roof, [L / 2, h + 0.5, -0.1]), P(box(L + 0.6, 0.34, 0.24, 0, 1), R.trim, [L / 2, h + 0.55, 4.05]), P(box(L, 0.4, 8, 0, 1), R.trim, [L / 2, -0.68, -0.1]), P(box(L, 0.22, 0.12, 0, 1), R.trim, [L / 2, 0.2, -3.75]));
  if (deep > 1) { o.push(P(box(L, deep - 0.6, 7.6, 0, 1), R.wall, [L / 2, -0.8 - (deep - 0.6) / 2, -0.1])); for (let y = -2.2; y > 1.4 - deep; y -= 2.8) for (let i = 0; i < n; i++) { const x = (i + 0.5) * L / n; o.push(P(box(1.5, 1.5, 0.1, 0, 1), R.trim, [x, y - 0.5, 3.72]), P(box(1.24, 1.24, 0.12, 0, 1), (i * 3 + Math.round(y)) % 4 ? '#2b3b4d' : '#ffcf7a', [x, y - 0.5, 3.74])); } }
  for (const x of [0.1, L - 0.1]) { o.push(P(box(0.3, h, 1, 0, 1), R.trim, [x, h / 2, -3.4]), P(box(0.24, h, 0.24, 0, 1), R.trim, [x, h / 2, 3.7])); }      // the window frames
  for (let i = 0; i < n; i++) { const x = (i + 0.5) * L / n; o.push(...R.fill(x, i, h), ...(i % 2 ? lamp(x, h, R.glow ? GAY[i % 6] : undefined) : [])); }
  return merge(o);
}

/* A great wheel, seen from the side: rim, spokes, and something on the outside that suits the place. */
function wheel(r, id) {
  const o = [], n = 12, R = r + 0.95, tint = { alpine: '#8a5a34', docks: '#c8452f', beach: '#ff5f8f', canyon: '#9a5a3c', city: '#6d4bff', snow: '#5f86b8' }[id];
  o.push(P(new T.TorusGeometry(R, 0.26, 6, 60), tint), P(new T.TorusGeometry(R * 0.55, 0.14, 5, 40), tint), P(tube(1.1, 1.1, 1, 20), '#33363c', [0, 0, 0], [HALF, 0, 0]), P(tube(0.6, 0.6, 1.3, 16), '#ffc61a', [0, 0, 0], [HALF, 0, 0]));
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a), b = a + TAU / n; o.push(beam([0, 0, 0], [c * R, s * R, 0], 0.22, i % 2 ? tint : '#f4efe4'), beam([c * R * 0.55, s * R * 0.55, 0], [Math.cos(b) * R, Math.sin(b) * R, 0], 0.1, '#c3c9cf'));
    if (id === 'alpine') o.push(P(box(1.5, 0.16, 2, 0.02, 1), '#a9794a', [c * (R + 0.6), s * (R + 0.6), 0], [0, 0, a])); else if (id === 'beach') o.push(P(ball(0.34, 10), '#ffe14a', [c * R, s * R, 0.35])); else for (const k of [0, 0.5]) { const t = (i + k) / n * TAU; o.push(P(box(0.9, 1.25, 0.6, 0.04, 1), tint, [Math.cos(t) * (R + 0.55), Math.sin(t) * (R + 0.55), 0], [0, 0, t])); }
  }
  return merge(o);
}
const cabin = c => merge([P(box(1.5, 0.9, 1.4, 0.2, 1), c, [0, -1.35, 0]), P(box(1.7, 0.16, 1.6, 0.05, 1), '#ffffff', [0, -0.25, 0]), ...[-0.65, 0.65].map(x => P(box(0.08, 1, 0.08, 0, 1), '#ffffff', [x, -0.75, 0]))]);

/* The things that chase. Each is a group whose front is at x 0, looking along x, standing on the road at height 0. */
const engine = () => { const o = [P(box(6.4, 0.5, 3.4, 0.05, 1), '#23272e', [-3.4, 0.85, 0]), P(tube(1.35, 1.35, 4.4, 20), '#2f6b4a', [-2.5, 2.35, 0], [0, 0, HALF]), P(tube(1.42, 1.42, 0.5, 20), '#23272e', [-0.35, 2.35, 0], [0, 0, HALF]), P(box(2.2, 3, 3.2, 0.1, 1), '#2f6b4a', [-5.5, 2.5, 0]), P(box(2.7, 0.24, 3.7, 0.06, 1), '#d8432c', [-5.5, 4.1, 0]), P(tube(0.55, 0.3, 1.2, 14), '#23272e', [-1.1, 4.1, 0]), P(ball(0.5, 12), '#ffc62a', [-2.6, 3.75, 0]), P(tube(1.05, 1.05, 0.1, 20), '#c9ced3', [-0.07, 2.35, 0], [0, 0, HALF]), ...[-1.45, -2.9, -4.35].map(x => [-1.5, 1.5].map(z => P(tube(0.72, 0.72, 0.24, 16), '#d8432c', [x, 0.72, z], [HALF, 0, 0]))).flat()];
  for (const z of [-0.45, 0.45]) o.push(P(ball(0.3, 12), '#ffffff', [0.02, 2.75, z]), P(ball(0.15, 10), '#17191d', [0.26, 2.72, z * 0.9]), beam([0.12, 3.35, z * 1.75], [0.12, 3.05, z * 0.5], 0.13, '#17191d')); o.push(P(box(0.12, 0.3, 1.2, 0.04, 1), '#17191d', [0, 1.85, 0])); for (let i = -3; i < 4; i++) o.push(beam([0.05, 1, i * 0.42], [0.95, 0.12, i * 0.3], 0.13, '#ffc61a')); return merge(o); };
const truck = () => merge([P(box(8.6, 2.5, 3.5, 0.04, 1), '#c4503c', [0, 2.35, 0]), P(box(8.8, 0.2, 3.7, 0.02, 1), '#8f3527', [0, 3.7, 0]), P(box(8.4, 0.36, 2.4, 0.02, 1), '#2b2725', [0, 0.9, 0]), ...[-3.2, -2, 2, 3.2].flatMap(x => [-1.4, 1.4].map(z => P(tube(0.5, 0.5, 0.2, 14), '#3a3633', [x, 0.52, z], [HALF, 0, 0]))), ...[-3, -1.5, 0, 1.5, 3].map(x => P(box(0.14, 2.3, 0.1, 0, 1), '#e07a5c', [x, 2.35, 1.78]))]);
const curl = () => { const pts = [], H = 9.5; pts.push([-16, 0], [-12, 1.6], [-8, 4.2], [-5, 7.4], [-2.2, 9.2], [0.4, H], [2.4, 8.7], [3.3, 7.3], [2.2, 7.9], [0.2, 7.9], [-1.4, 6.5], [-2.1, 4.4], [-1.6, 2.2], [0, 0]); return slab(pts, 13, 0.9, 0.05, 1).translate(0, 0, -3); };
// Sheets of murk, one behind the other, each with a ragged edge that rolls upwards. `inks` are red, green and blue: solid, puffs, and lighter puffs.
function front(g, inks, thick, speed) {
  const art = picture(256, 256, (c, w, h) => { c.clearRect(0, 0, w, h); const fade = c.createLinearGradient(0, 0, w, 0); fade.addColorStop(0, `rgb(${inks[0]})`); fade.addColorStop(0.42, `rgb(${inks[0]})`); fade.addColorStop(0.75, `rgba(${inks[0]},0)`); c.fillStyle = fade; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { const y = (i * 0.618 % 1) * h, x = w * (0.3 + 0.46 * (i * 0.381 % 1)), r = 18 + 30 * (i * 0.724 % 1), k = Math.min(1, 1 - (x / w - 0.42) / 0.5); for (const d of [-h, 0, h]) { const q = c.createRadialGradient(x, y + d, 0, x, y + d, r); q.addColorStop(0, `rgba(${inks[i % 4 ? 1 : 2]},${(i % 4 ? 0.8 : 0.6) * k})`); q.addColorStop(1, `rgba(${inks[1]},0)`); c.fillStyle = q; c.fillRect(x - r, y + d - r, r * 2, r * 2); } } });
  art.wrapS = T.ClampToEdgeWrapping; art.wrapT = T.RepeatWrapping; const list = [-21, -11, -5.5, 3.4].map((z, i) => [z, i]).filter(([, i]) => !coarse.on || i % 2);      // two are enough on a weak tablet
  const sheet = new T.PlaneGeometry(44, 34).translate(-26, 9, 0), u = sheet.attributes.uv; for (let i = 0; i < 4; i++) u.setX(i, u.getX(i) * 44 / 48);      // stops short of the clear end of the picture
  const sheets = list.map(([z, i]) => { const map = art.clone(); map.needsUpdate = true; const m = new T.Mesh(sheet, new T.MeshBasicMaterial({ map, transparent: true, opacity: Math.min(0.97, thick[i] + (coarse.on ? 0.28 : 0)), depthWrite: false, fog: false })); m.frustumCulled = false; m.renderOrder = 3 + i; m.position.z = z; m.i = i; g.add(m); return m; }); art.dispose();
  return t => { for (const m of sheets) { const i = m.i; m.material.map.offset.y = t * speed * (0.05 + i * 0.035) * (i % 2 ? 1 : -1); m.position.x = 14 - i * 1.5 + Math.sin(t * 1.7 + i * 2) * 0.9; } };
}
function hunter(what, night) {
  const g = new T.Group(), add = (geo, m) => { const o = new T.Mesh(geo, m); o.castShadow = true; o.frustumCulled = false; g.add(o); return o; }, toy = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
  if (what === 'train') { const list = [add(engine(), toy), add(truck(), toy), add(truck(), toy)]; list[1].back = 11.6; list[2].back = 21.2; list[0].back = 0; return { g, list, move(t) { list[0].position.y += Math.abs(Math.sin(t * 13)) * 0.1; } }; }
  if (what === 'wave') { const w = add(curl(), new T.MeshStandardMaterial({ color: '#1fa3c8', roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.9, side: T.DoubleSide })), foam = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 }), 60); foam.frustumCulled = false; g.add(foam); w.castShadow = false;
    return { g, move(t) { g.position.y -= 0.4; for (let i = 0; i < 60; i++) { const top = i % 3, z = -9 + (i / 60) * 12.6, u = (t * 1.4 + i * 0.37) % 1; foam.setMatrixAt(i, M.compose(A.set(top ? 2.9 - u * 0.9 + Math.sin(i * 7) * 0.5 : 0.4 + u * 1.4, top ? 8.4 - u * 1.6 : 0.3 + Math.sin(u * 3.1) * 1.3, z), Q.identity(), S.setScalar((top ? 0.75 : 0.95) * (0.6 + 0.4 * Math.sin(i * 3 + t * 5))))); } foam.instanceMatrix.needsUpdate = true; } }; }
  // The lights going out, a dust storm and an avalanche all have a soft rolling front. The lights going out has lightning in it.
  if (what === 'dark') {
    const roll = front(g, ['7,3,18', '10,5,26', '52,24,96'], [0.95, 0.86, 0.8, 0.62], 1);
    const bolts = []; for (let i = 0; i < 6; i++) { const o = [], fork = []; let y = -3, x = 0; while (y < 13 + i) { const ny = y + 0.7 + ((y * 7 + i * 3) % 1 + 1) % 1 * 1.5, nx = x - 0.35 + Math.sin(y * 5 + i * 9) * 1.15; o.push(beam([x, y, 0], [nx, ny, 0], 0.05 + 0.007 * y, '#ffffff')); if (fork.length < 3 && y > 4) { const s = Math.sin(y * 3 + i) > 0 ? 1 : -1; fork.push(beam([x, y, 0], [x + s * 1.4, y - 1.6, 0.3], 0.05, '#ffffff'), beam([x + s * 1.4, y - 1.6, 0.3], [x + s * 1.9, y - 3.1, 0.2], 0.035, '#ffffff')); } y = ny; x = nx; }
      const b = new T.Mesh(merge([...o, ...fork]), new T.MeshBasicMaterial({ color: new T.Color(i % 3 ? '#a98bff' : '#ff6fd0').multiplyScalar(2.6), fog: false })); b.frustumCulled = false; b.renderOrder = 8; b.position.set(-1.5 - i % 3 * 2.4, 0, 1.5 - i * 2.4); bolts.push(b); g.add(b); }
    return { g, move(t) { roll(t); bolts.forEach((b, i) => { const k = Math.floor(t * 9 + i * 3.7), hit = Math.sin(k * 12.9898 + i * 78.2) * 43758.5; b.visible = hit - Math.floor(hit) > 0.68; b.scale.x = k % 2 ? 1 : -1; }); } };
  }
  const snow = what === 'snow', roll = front(g, snow ? night ? ['150,158,196', '176,184,220', '214,220,244'] : ['214,224,244', '232,238,252', '255,255,255'] : night ? ['88,58,42', '112,76,54', '146,102,70'] : ['168,108,54', '190,130,70', '232,186,122'], snow ? [0.9, 0.7, 0.6, 0.3] : [0.95, 0.84, 0.74, 0.46], snow ? 3 : 2), n = snow ? 95 : 46, cols = snow ? ['#ffffff', '#e6eefb', '#c6d6ee'] : ['#8a5a34', '#6e4526', '#a8713f'], m = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ roughness: 1, flatShading: true }), n), C = new T.Color(); m.frustumCulled = false; m.castShadow = snow; for (let i = 0; i < n; i++) m.setColorAt(i, C.set(cols[i % 3])); g.add(m);
  return { g, move(t) { roll(t); for (let i = 0; i < n; i++) { const u = (i * 0.618) % 1, b = (i * 0.379) % 1, a = t * (snow ? 5 : 3) * (0.7 + b * 0.5) + i * 2.4, tall = snow ? 6.5 : 11, back = u * 15 + (snow ? 0 : 1.5), r = 0.45 + (1 - u) * 1.1; m.setMatrixAt(i, M.compose(A.set(-back + Math.cos(a) * r - 1, Math.max(0.1, b * tall * (0.45 + u * 0.7) + Math.sin(a) * r), -7.5 + ((i * 0.727) % 1) * 11), Q.setFromEuler(E.set(a, a * 0.7, i)), S.set(1, snow ? 0.9 : 0.6, snow ? 1 : 1.4).multiplyScalar(snow ? 0.42 + b * b * 0.95 : 0.08 + b * b * 0.3))); } m.instanceMatrix.needsUpdate = true; } };
}

const striped = (a, b) => picture(128, 128, (c, w, h) => { c.fillStyle = a; c.fillRect(0, 0, w, h); c.fillStyle = b; for (const x of [-w, 0, w]) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + w / 2, h); c.lineTo(x + w * 1.2, 0); c.lineTo(x + w * 0.7, 0); c.fill(); } });
const arrows = fast => picture(256, 256, (c, w, h) => { c.fillStyle = fast ? '#20262e' : '#3a2024'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff14'; for (let i = 0; i < 8; i++) c.fillRect(i * 32, 0, 4, h); c.fillStyle = fast ? '#3df08a' : '#ff5a4a'; for (const x of [20, 148]) { c.beginPath(); c.moveTo(x, 40); c.lineTo(x + 34, 40); c.lineTo(x + 88, h / 2); c.lineTo(x + 34, h - 40); c.lineTo(x, h - 40); c.lineTo(x + 54, h / 2); c.fill(); } });

// A small fat ship seen from the side of the bow, h high to the deck. It lies along z, with its bridge well back so that the car can be seen going over.
const ship = (h, id) => { const icy = id === 'snow', hull = icy ? '#d8412f' : '#1f4f8f', deck = 5.2;
  const side = slab([[-deck * 0.62, 0], [deck * 0.62, 0], [deck, h], [-deck, h]], 30, 0.4, 0.1, 0), bow = new T.CylinderGeometry(deck, deck * 0.62, h, 3, 1).rotateY(Math.PI).scale(1, 1, 1.5);
  const o = [P(side, hull, [0, 0, -6]), P(bow, hull, [0, h / 2, 10]), P(box(deck * 2 + 0.3, 0.5, 30, 0.05, 1), '#f6f3ea', [0, h, -6]), P(box(deck * 1.26, 0.8, 30.2, 0.02, 1), '#b8382c', [0, 0.4, -6]),
    P(box(7.6, 3.2, 8, 0.2, 1), '#f6f3ea', [0, h + 1.8, -15]), P(box(6.2, 2.6, 6, 0.2, 1), '#ffffff', [0, h + 4.7, -15.4]), P(box(6.3, 0.9, 6.1, 0.05, 1), '#27394d', [0, h + 5.1, -15.4]), P(tube(1.2, 1.4, 4, 18), '#ffc62a', [0, h + 8, -17]), P(tube(1.24, 1.24, 1, 18), '#1d2126', [0, h + 9.6, -17])];
  for (let z = -18; z < 8; z += 3.4) for (const k of [-1, 1]) { if (z > -10) o.push(P(tube(0.07, 0.07, 1.1, 6), '#ffffff', [k * deck, h + 0.8, z])); o.push(P(ring(0.42, 0.1, 16), '#f6f3ea', [k * deck * 0.9, h * 0.72, z], [0, HALF, 0])); }
  for (const k of [-1, 1]) o.push(P(box(0.08, 0.08, 18, 0, 1), '#ffffff', [k * deck, h + 1.35, -1])); o.push(P(box(2.6, 1.2, 3.4, 0.1, 1), '#e9a23b', [0, h + 0.8, 5]), P(box(2.2, 1.2, 2.6, 0.1, 1), '#3a9c6a', [0.6, h + 0.8, 0.5]));
  return merge(o); };

export function rides(id, track, mat, g, night, frames) {
  const add = (geo, m = mat, cast = true) => { const o = new T.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = true; g.add(o); return o; }, tint = TINT[id], still = [], spins = [];
  const facing = (o, x, y, z, yaw) => { o.position.set(x, y, z); o.rotation.y = -yaw; return o; };
  // --- the slanting plate at the start of a high road
  for (const run of track.runs) if (run.nose) { const p = run[0], l = Math.hypot(NOSE, NOSE * 0.62), a = Math.atan(0.62); still.push(P(box(l, 0.2, W * 2 + 0.7, 0.02, 1), '#ffc61a').rotateZ(a).rotateY(-p.yaw).translate(p.x - NOSE / 2, p.y - NOSE * 0.31 - 0.1, p.z)); for (const k of [-1.5, 0, 1.5]) still.push(P(box(l * 0.9, 0.03, 0.5, 0, 1), '#17191d').rotateZ(a).translate(p.x - NOSE / 2 - 0.01, p.y - NOSE * 0.31 + 0.02, p.z + k)); }
  // --- rooms
  for (const q of track.rooms) { const r = track.zAt((q.a + q.b) / 2), o = add(room(q, q.y - FLOOR)); o.geometry.translate(-(q.b - q.a) / 2, 0, 0); facing(o, (q.a + q.b) / 2, q.y, r.z, r.yaw); }
  // --- bowls: painted sides and a round rail along each lip
  for (const q of track.bowls) { const run = track.runs.find(r => !r.low && r.some(p => p.x >= q.a - 0.01 && p.x < q.a + 1 && p.kind !== 'air') && r.at(-1).x >= q.b - 0.6); if (!run) continue; const f = frames(run).filter(({ p }) => p.x >= q.a - 0.01 && p.x <= q.b + 0.01);
    for (const k of [-1, 1]) for (let i = 1; i < f.length; i += 1) { const a = f[i - 1], b = f[i], s = k * (W + 0.62), mid = [(a.p.x + b.p.x) / 2 + a.side.x * s - a.up.x * 0.8, (a.p.y + b.p.y) / 2 - a.up.y * 0.8, (a.p.z + b.p.z) / 2 + a.side.z * s], l = Math.hypot(b.p.x - a.p.x, b.p.y - a.p.y) + 0.05; still.push(P(box(l, 1.5, 0.24, 0, 1), GAY[Math.floor(i / 6) % 2 ? 1 : 2]).rotateZ(Math.atan2(b.p.y - a.p.y, b.p.x - a.p.x)).translate(...mid)); }
    for (const e of [f[0], f.at(-1)]) still.push(P(tube(0.17, 0.17, 6.4, 12), '#eef2f6').rotateX(HALF).translate(e.p.x, e.p.y - 0.06, e.p.z)); }
  // --- great wheels
  for (const l of track.loops) if (l.wheel) { const r = track.zAt(l.cx - l.r - 1.5), z = r.z - W - 2.1, m = add(wheel(l.r, id)); m.position.set(l.cx, l.cy, z); const cabs = []; if (id === 'beach') for (let i = 0; i < 12; i++) { const c = add(cabin(GAY[i % 6])); cabs.push(c); }
    still.push(...[-1, 1].flatMap(k => [beam([l.cx + k * l.r * 0.62, FLOOR, z - 1.3], [l.cx, l.cy, z - 0.9], 0.6, tint)]), P(tube(0.5, 0.5, 2.2, 14), '#33363c', [l.cx, l.cy, z - 0.4], [HALF, 0, 0])); if (id === 'alpine') still.push(P(box(l.r * 2.6, 0.5, 3, 0, 1), '#3f9fd0', [l.cx, FLOOR + 0.3, z]));
    spins.push(dt => { m.rotation.z -= dt * 0.35 * l.side; cabs.forEach((c, i) => { const a = m.rotation.z + i / 12 * TAU; c.position.set(l.cx + Math.cos(a) * (l.r + 0.95), l.cy + Math.sin(a) * (l.r + 0.95), z); }); }); }
  // --- lifts and see-saws
  const hazard = track.movers.length ? new T.MeshStandardMaterial({ map: striped('#ffc61a', '#17191d'), roughness: 0.5 }) : null;
  const decks = track.movers.map(m => {
    const o = new T.Group(), n = m.b - m.a, x = (m.a + m.b) / 2, put = (geo, k = mat) => { const q = new T.Mesh(geo, k); q.castShadow = q.receiveShadow = true; o.add(q); return q; };
    if (m.kind === 'lift') {
      const edge = z => { const b = new T.BoxGeometry(n - 0.1, 0.5, 0.3), u = b.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * n / 1.4); return b.translate(0, -0.22, z); }; for (const z of [-2.75, 2.75]) put(edge(z), hazard);
      put(merge([P(box(n - 0.1, 0.36, 5.3, 0.02, 1), '#6a727c', [0, -0.18, 0]), ...[-4, -2, 0, 2, 4].map(k => P(box(0.12, 0.03, 4.6, 0, 1), '#aeb6be', [k, 0.015, 0])), ...[-5, 5].flatMap(k => [beam([k, -0.2, -3.1], [k * 0.4, 5.6, -3.7], 0.14, '#c3c9cf')]), P(box(4.6, 0.3, 0.5, 0.03, 1), '#c3352b', [0, 5.6, -3.7])]));
      const top = m.h + 7.4, down = m.y - FLOOR; for (const k of [-n * 0.36, n * 0.36]) still.push(beam([x + k, FLOOR, m.z - 4.4], [x + k, m.y + top, m.z - 4.4], 0.42, tint)); for (let y = -down + 1; y < top - 2; y += 3) still.push(beam([x - n * 0.36, m.y + y, m.z - 4.4], [x + n * 0.36, m.y + y + 2.6, m.z - 4.4], 0.16, tint)); still.push(P(box(n * 0.86, 0.6, 1.5, 0.05, 1), '#3a4049', [x, m.y + top, m.z - 4.2]), P(tube(0.8, 0.8, 0.4, 18), '#ffc61a', [x, m.y + top + 0.2, m.z - 3.5], [HALF, 0, 0]));
      const rope = put(P(box(0.12, 1, 0.12, 0, 1), '#22252b')); const lampOn = put(new T.SphereGeometry(0.3, 12, 8).translate(5.4, 1.5, -2.9), new T.MeshBasicMaterial({ color: '#39e36b' })); o.show = (h, going) => { o.position.set(x, m.y + h, m.z); const l = top - h - 5.7; rope.scale.y = Math.max(0.1, l); rope.position.set(0, 5.7 + l / 2, -3.7); lampOn.material.color.set(going ? '#ffb52e' : h > m.h - 0.1 ? '#39e36b' : '#ff4a3a'); };
      // the face of the wall it climbs
      still.push(P(box(0.5, m.h - 0.5, 5.4, 0, 1), '#7a828c', [m.b + 0.3, m.y + m.h / 2 - 0.4, m.zb]), ...[0.25, 0.5, 0.75].map(k => P(box(0.1, 0.4, 4.6, 0, 1), '#ffc61a', [m.b + 0.03, m.y + (m.h - 0.5) * k, m.zb])));
    } else {
      const look = { snow: ['#cfe6fa', '#e9f5ff', '#9fc4e6'], beach: ['#c99a5c', '#e0b87c', '#a87a44'], city: ['#4d5670', '#6b7694', '#ff3fa8'], alpine: ['#7d5232', '#9a6a42', '#6a452a'] }[id] || ['#8a6a4a', '#a9825a', '#6a4f36'], parts = [P(box(n - 0.2, 0.34, 4.9, 0.02, 1), look[0], [0, -0.18, 0])];
      for (let k = -n / 2 + 0.7; k < n / 2; k += 1.4) parts.push(P(box(1.24, 0.07, 4.7, 0.02, 1), look[Math.round(k / 1.4) % 2 ? 1 : 0], [k, 0, 0])); parts.push(P(tube(0.5, 0.5, 5.6, 16), '#33363c', [0, -0.75, 0], [HALF, 0, 0])); if (id === 'beach') for (const k of [-n * 0.36, -n * 0.15, n * 0.15, n * 0.36]) parts.push(P(tube(0.62, 0.62, 4.4, 14), GAY[Math.round(k + 9) % 6], [k, -0.95, 0], [HALF, 0, 0])); put(merge(parts));
      for (const z of [-2.6, 2.6]) { const b = new T.BoxGeometry(n - 0.2, 0.42, 0.24), u = b.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * n / 1.4); put(b.translate(0, -0.12, z), hazard); }
      if (id === 'city') { still.push(P(ball(4.6, 24), GAY[(Math.round(m.cx) % 6)], [m.cx, m.cy + 13.5, m.z - 2.5], [0, 0, 0], [1, 1.12, 1]), P(tube(1.5, 1, 0.9, 16), '#f4efe4', [m.cx, m.cy + 8.2, m.z - 2.5])); for (const k of [-1, 1]) still.push(beam([m.cx + k * 1.2, m.cy + 8, m.z - 2.5], [m.cx + k * 0.8, m.cy - 0.7, m.z - 2.7], 0.1, '#e8ecf2'), beam([m.cx + k * 0.8, m.cy - 0.7, m.z - 2.7], [m.cx + k * 0.8, m.cy - 0.7, m.z + 2.7], 0.16, '#e8ecf2')); }
      else for (const z of [-2.2, 2.2]) for (const k of [-1, 1]) still.push(beam([m.cx + k * 2.4, FLOOR, m.z + z * 1.3], [m.cx, m.cy - 0.7, m.z + z], 0.4, id === 'snow' ? '#5a4338' : tint));
      o.position.set(m.cx, m.cy, m.z); o.show = a => { o.rotation.z = a; };
    }
    o.rotation.y = -m.yaw; o.rotation.order = 'YZX'; g.add(o); return o;
  });
  // --- moving roads
  const belts = track.belts.map(q => {
    const r = track.zAt((q.a + q.b) / 2), n = q.b - q.a, art = arrows(q.u > 0), seg = Math.ceil(n / 2), geo = new T.PlaneGeometry(n, W * 2 - 0.1, seg, 1).rotateX(-HALF), pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) pos.setZ(i, pos.getZ(i) + track.zAt(q.a + n / 2 + pos.getX(i)).z - r.z); art.repeat.set(n / 5, 1);
    const m = new T.MeshStandardMaterial({ map: art, roughness: 0.5, emissive: '#ffffff', emissiveMap: art, emissiveIntensity: night ? 0.75 : 0.2 }), o = add(geo, m, false); o.position.set((q.a + q.b) / 2, r.y + 0.035, r.z); for (const x of [q.a, q.b]) { const e = track.zAt(x); still.push(P(tube(0.24, 0.24, 4.7, 14), '#c3c9cf', [x, e.y - 0.12, e.z], [HALF, 0, 0])); } return { art, u: q.u };
  });
  // --- a ship under the jump, lying right across it
  for (const q of track.ships) { const x = (q.a + q.b) / 2, r = track.zAt(x), h = Math.max(3, Math.min(track.zAt(q.a - 1).y, q.y) - FLOOR - 4.6), o = add(ship(h, id)); o.position.set(x, FLOOR, r.z - 5); }
  if (still.length) add(merge(still));
  const packs = track.chases.map(c => { const h = hunter(c.what, night); h.g.visible = false; g.add(h.g); return h; }), at = track.chases.map(() => null);
  return {
    /* `sim` is the car's own state; `car` and `other` are where the car and a rival are drawn, which is not the same thing in a replay. */
    move(dt, t, sim, car, other) {
      for (const f of spins) f(dt); for (const b of belts) b.art.offset.x = (b.art.offset.x - dt * (b.u > 0 ? 1.7 : -0.9)) % 1;
      track.movers.forEach((m, i) => {
        if (m.kind === 'tip') return decks[i].show(sim ? sim.leanAt(i) : TIP); const on = p => p && p.x > m.a + 0.5 && p.x < m.b - 0.2 ? clamp(p.y - RIDE - m.y, 0, m.h) : -1;
        let h = on(car); if (h < 0) h = on(other); if (h < 0) h = sim ? sim.liftAt(i) : 0; decks[i].show(h, h > 0.05 && h < m.h - 0.05);
      });
      const q = sim?.hunter?.(); let near = 0;
      packs.forEach((h, i) => {
        const c = track.chases[i], here = q && q.c === c; if (here) at[i] = { x: q.x, t: 0 }; else if (at[i]) { at[i].t += dt; if (at[i].t > 3 || car.x < c.a) at[i] = null; }
        h.g.visible = !!at[i]; if (!at[i]) return; const sink = at[i].t * at[i].t * 9, x = at[i].x + at[i].t * c.v * 0.7;
        const stand = (o, X, own) => { const r = track.zAt(Math.max(1, X)); o.position.set(X, r.y - sink, r.z); o.rotation.set(0, -r.yaw, own ? r.a : 0, 'YZX'); };
        if (h.list) { h.g.position.set(0, 0, 0); for (const o of h.list) stand(o, x - o.back - (o.back ? 0 : 0), true); } else stand(h.g, x, false); h.move(t); if (here) near = clamp(1.25 - (car.x - q.x) / 26, 0.1, 1);
      });
      return near;
    },
  };
}
