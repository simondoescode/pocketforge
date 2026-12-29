// The garage at night: a workshop lit by neon tubes, with a wet floor. Its light is worked out once, while it is built, and painted
// into the walls and everything along them, so all of this is cheap to draw even on a weak tablet.
import * as T from './vendor/three.js';
import { part as P, merge, tube, ring, ball, picture } from './shapes.js';

export const FLOOR_Y = -0.74, PINK = '#ff2e88', CYAN = '#1fe0ff', AMBER = '#ffb347';
const HALF = Math.PI / 2, W = 11, D = 8.5, TALL = 6.2, V = (x, y, z) => new T.Vector3(x, y, z), box = (w, h, d) => new T.BoxGeometry(w, h, d);
// Where the light comes from: [x, y, z, colour, strength].
const LAMPS = [[-6.5, 4.4, -7.4, PINK, 9], [0, 4.9, -7.2, PINK, 5], [6.5, 4.2, -7.4, CYAN, 10], [-10.2, 3.4, -1, CYAN, 7], [10.2, 3.6, 0, PINK, 8], [-7.8, 2.6, -6.2, AMBER, 2.6], [0, 5.6, 0, '#cfd9ff', 7], [0, 4.5, 8, '#5a4bd6', 5], [-9, 4, 6, PINK, 4], [9, 4, 6, CYAN, 4]].map(([x, y, z, c, k]) => ({ at: V(x, y, z), c: new T.Color(c).multiplyScalar(k) }));
const N = new T.Vector3(), A = new T.Vector3(), L = new T.Vector3(), C = new T.Color();

// Multiply a shape's own colours by the light that falls on each of its corners.
function lit(geo, base = 0.05, dim = 0.5) {
  const p = geo.attributes.position, n = geo.attributes.normal; if (!geo.attributes.color) geo.setAttribute('color', new T.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3)); const c = geo.attributes.color;
  for (let i = 0; i < p.count; i++) {
    A.fromBufferAttribute(p, i); N.fromBufferAttribute(n, i); let r = base, g = base * 0.95, b = base * 1.7;
    for (const q of LAMPS) { L.copy(q.at).sub(A); const d = L.length(), k = Math.max(0, L.dot(N) / d * 0.8 + 0.2) / (1.2 + d * d * 0.62) * dim; r += q.c.r * k; g += q.c.g * k; b += q.c.b * k; }
    c.setXYZ(i, c.getX(i) * r, c.getY(i) * g, c.getZ(i) * b);
  }
  return geo;
}
const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const speck = (c, w, h, n, tone) => { for (let i = 0; i < n; i++) { c.fillStyle = `rgba(${tone},${hash(i, 9) * 0.09})`; c.fillRect(hash(i, 1) * w, hash(i, 2) * h, 2 + hash(i, 3) * 26, 1 + hash(i, 4) * 14); } };
const bricks = (c, w, h) => { c.fillStyle = '#6d6670'; c.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = -1; x < 12; x++) { const q = hash(x, y); c.fillStyle = `rgb(${128 + q * 44},${100 + q * 30},${104 + q * 34})`; c.fillRect(x * w / 12 + (y % 2) * w / 24 + 2, y * h / 16 + 2, w / 12 - 4, h / 16 - 4); } speck(c, w, h, 260, '10,8,20'); };
const slabs = (c, w, h) => { c.fillStyle = '#8b8a96'; c.fillRect(0, 0, w, h); speck(c, w, h, 420, '20,18,36'); speck(c, w, h, 160, '230,230,255'); c.fillStyle = 'rgba(15,12,28,.55)'; c.fillRect(0, 0, w, 4); c.fillRect(0, 0, 4, h); for (const x of [0.14, 0.86]) for (const y of [0.14, 0.86]) { c.beginPath(); c.arc(w * x, h * y, 7, 0, 7); c.fill(); } };
const shutter = (c, w, h) => { for (let y = 0; y < 22; y++) { const g = c.createLinearGradient(0, y * h / 22, 0, (y + 1) * h / 22); g.addColorStop(0, '#c9c9d6'); g.addColorStop(0.45, '#8d8d9d'); g.addColorStop(1, '#3a3947'); c.fillStyle = g; c.fillRect(0, y * h / 22, w, h / 22 + 1); }
  // Spray paint: a flash and a chequered tail.
  c.save(); c.globalAlpha = 0.82; c.translate(w * 0.5, h * 0.55); c.transform(1, 0, -0.28, 1, 0, 0); c.fillStyle = '#ff2e88'; c.fillRect(-w * 0.44, -h * 0.17, w * 0.62, h * 0.2); c.fillStyle = '#1fe0ff'; c.fillRect(-w * 0.28, h * 0.06, w * 0.62, h * 0.11); for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) { c.fillStyle = '#f5f2ff'; c.fillRect(w * 0.2 + i * 15, -h * 0.17 + j * h * 0.067, 15, h * 0.067); } c.restore(); speck(c, w, h, 160, '8,6,16'); };
// A soft halo to lay behind a neon tube. The same picture serves every tube.
const halo = () => picture(128, 64, (c, w, h) => { const d = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = Math.max(0, Math.abs(x / w - 0.5) * 2 - 0.42) / 0.58, Y = Math.abs(y / h - 0.5) * 2, r = Math.min(1, Math.hypot(X, Y)), k = (1 - r) ** 2.4 * 255; d.data.set([k, k, k, 255], (y * w + x) * 4); } c.putImageData(d, 0, 0); });

function comb(thick, R = 1.05) {
  const o = [], seen = new Set(), S3 = Math.sqrt(3); for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) { const cx = i * R * 1.5, cz = (j + (i & 1) / 2) * R * S3; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, b = a + Math.PI / 3, x = cx + (Math.cos(a) + Math.cos(b)) * R / 2, z = cz + (Math.sin(a) + Math.sin(b)) * R / 2, id = `${Math.round(x * 50)},${Math.round(z * 50)}`; if (seen.has(id)) continue; seen.add(id); o.push(P(box(R * 0.94, 0.05, thick), '#ffffff', [x, 0, z], [0, -(a + b) / 2 - HALF, 0])); } } return merge(o);
}

export class Garage {
  constructor(renderer) {
    this.group = new T.Group(); this.glow = new T.Group(); this.group.add(this.glow); this.t = 0; this.tubes = []; this.group.position.y = 0;
    const solid = map => new T.MeshBasicMaterial({ vertexColors: true, map, fog: false }), wall = (w, h, x, y, z, turn, draw, rx, ry, base) => { const g = new T.PlaneGeometry(w, h, Math.ceil(w * 1.6), Math.ceil(h * 1.6)).rotateY(turn); g.translate(x, FLOOR_Y + y, z); const m = new T.Mesh(lit(g, base), solid(picture(512, 512, draw, rx, ry))); this.group.add(m); return m; };
    wall(W * 2, TALL, 0, TALL / 2, -D, 0, bricks, 4, 1.3); wall(D * 2, TALL, -W, TALL / 2, 0, HALF, slabs, 4, 1.5); wall(D * 2, TALL, W, TALL / 2, 0, -HALF, slabs, 4, 1.5); wall(W * 2, TALL, 0, TALL / 2, D, Math.PI, slabs, 5, 1.5);
    wall(7.4, 4.3, 0, 2.15, -D + 0.12, 0, shutter, 1, 1, 0.09);
    { const g = new T.PlaneGeometry(W * 2, D * 2, 20, 16).rotateX(HALF); g.translate(0, FLOOR_Y + TALL, 0); this.group.add(new T.Mesh(lit(g, 0.03), solid(picture(256, 256, (c, w, h) => { c.fillStyle = '#5a5866'; c.fillRect(0, 0, w, h); c.fillStyle = '#24222e'; for (let i = 0; i < 8; i++) c.fillRect(0, i * h / 8, w, 5); }, 3, 3)))); }
    this.group.add(new T.Mesh(lit(this.things(), 0.04, 0.95), solid(null)));
    this.neon(); this.floor();
    // What the car's paint reflects: long bright strips in a dark room.
    const s = new T.Scene(), add = (w, h, x, y, z, c, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }; s.background = new T.Color('#0a0814');
    { const m = new T.Mesh(comb(0.2, 1.7), new T.MeshBasicMaterial({ color: new T.Color('#eef2ff').multiplyScalar(9) })); m.position.y = 6.5; s.add(m); } add(18, 2.2, 0, 9, 11, '#e8ecff', 3.6); add(20, 1.2, 0, 9, -9, PINK, 6); add(20, 1.2, 0, 8, 12, '#aeb6ff', 2.6); add(2.4, 16, -15, 4, 2, CYAN, 6.5); add(2.4, 16, 15, 4, 2, PINK, 6.5); add(11, 1.8, -10, 2.6, 11, '#e6ecff', 4.6); add(11, 1.8, 10, 2.6, 11, '#fff0f5', 4.6); add(14, 1, 0, 5, -14, '#ffffff', 3); add(60, 60, 0, -9, 0, '#14101f', 1);
    const pm = new T.PMREMGenerator(renderer); this.shine = pm.fromScene(s, 0.02, 0.5, 80).texture; pm.dispose(); for (const m of s.children) { m.geometry.dispose(); m.material.dispose(); }
  }
  // Everything that stands round the walls, in one piece.
  things() {
    const o = [], y = FLOOR_Y, b = (w, h, d, c, x, up, z, turn = 0) => o.push(P(box(w, h, d), c, [x, y + up + h / 2, z], [0, turn, 0])), tyres = (x, z, n) => { for (let i = 0; i < n; i++) o.push(P(ring(0.36, 0.15, 20), '#4a4852', [x + (hash(i, x) - 0.5) * 0.1, y + 0.16 + i * 0.29, z], [HALF, 0, 0])); };
    // Door frame and roof beams.
    b(0.35, 4.6, 0.4, '#e8b01c', -3.9, 0, -D + 0.2); b(0.35, 4.6, 0.4, '#e8b01c', 3.9, 0, -D + 0.2); b(8.2, 0.4, 0.5, '#e8b01c', 0, 4.4, -D + 0.22); for (const x of [-7.5, -2.5, 2.5, 7.5]) b(0.3, 0.42, D * 2, '#7a7888', x, TALL - 0.42, 0); for (const x of [-W + 0.2, W - 0.2]) for (const z of [-5, 0, 5]) b(0.4, TALL, 0.5, '#6b6979', x, 0, z);
    // Red tool chests and a bench with a vice.
    for (const [x, z, t] of [[-6.2, -7.7, 0], [-7.6, -7.7, 0]]) { b(1.3, 1.25, 0.75, '#d8263a', x, 0.15, z, t); for (let i = 0; i < 5; i++) b(1.1, 0.03, 0.03, '#f0f0f6', x, 0.36 + i * 0.22, z + 0.39); b(1.32, 0.05, 0.78, '#22212b', x, 1.4, z); }
    b(3.4, 0.1, 0.9, '#a5784a', 7.6, 0.95, -7.7); for (const x of [6.1, 9.1]) for (const z of [-8, -7.4]) b(0.1, 0.95, 0.1, '#54525f', x, 0, z); b(3.2, 0.06, 0.8, '#54525f', 7.6, 0.3, -7.7); b(0.34, 0.26, 0.3, '#3b6fd0', 6.5, 1.05, -7.5); b(0.5, 0.4, 0.4, '#e8b01c', 7.6, 1.05, -7.8); b(0.3, 0.5, 0.3, '#d8263a', 8.3, 1.05, -7.8); b(0.7, 0.35, 0.4, '#3a9d63', 8.9, 0.36, -7.7);
    // Shelves of tins on the side walls.
    for (const [x, z] of [[-W + 0.6, 2.6], [W - 0.6, -3]]) for (let i = 0; i < 4; i++) { b(0.6, 0.05, 3, '#6b6979', x, 0.5 + i * 0.8, z); if (i < 3) for (let k = 0; k < 8; k++) o.push(P(tube(0.12, 0.12, 0.3 + hash(k, i) * 0.2, 10), ['#d8263a', '#e8b01c', '#3b6fd0', '#e9e9f2', '#3a9d63'][Math.floor(hash(k + i * 9, x) * 5)], [x, y + 0.7 + i * 0.8, z - 1.3 + k * 0.37])); }
    for (const [x, z] of [[-W + 0.6, 2.6], [W - 0.6, -3]]) for (const k of [-1.5, 1.5]) b(0.6, 3.1, 0.06, '#54525f', x, 0, z + k);
    tyres(-4.9, -7.6, 4); tyres(4.8, -7.6, 5); tyres(5.6, -7.2, 3); tyres(-9.6, -5.4, 4); tyres(9.8, 3.2, 5); tyres(-9.8, 5.9, 3);
    // A lift with two posts, a drum or two, cones and a gas bottle.
    for (const z of [-6.2, -3]) { b(0.35, 4.4, 0.45, '#2f62d8', -9.7, 0, z); b(1.6, 0.14, 0.3, '#e8b01c', -8.9, 0.9, z); }
    for (const [x, z, c] of [[9.5, -6.3, '#e8b01c'], [8.9, -5.9, '#d8263a'], [9.7, 5.6, '#3b6fd0']]) { o.push(P(tube(0.32, 0.32, 0.95, 20), c, [x, y + 0.475, z])); for (const k of [0.3, 0.65]) o.push(P(ring(0.325, 0.02, 20), '#2a2833', [x, y + k, z], [HALF, 0, 0])); }
    for (const [x, z] of [[4.4, -5.4], [-4.6, -5.6], [6.9, 5.4]]) { o.push(P(new T.ConeGeometry(0.2, 0.62, 16), '#ff6a1f', [x, y + 0.35, z]), P(new T.CylinderGeometry(0.105, 0.14, 0.13, 16), '#f6f6ff', [x, y + 0.36, z])); b(0.44, 0.05, 0.44, '#ff6a1f', x, 0, z); }
    for (const [x, c] of [[-8.7, '#3a9d63'], [-8.35, '#d8263a']]) o.push(P(tube(0.15, 0.15, 1.2, 14), c, [x, y + 0.6, -7.9]), P(ball(0.15, 12), c, [x, y + 1.2, -7.9]));
    // An engine hanging on a hoist, and pipes along the walls.
    b(0.18, 3.6, 0.18, '#e8b01c', 9.6, 0, 1); b(2.2, 0.18, 0.18, '#e8b01c', 8.6, 3.5, 1); o.push(P(tube(0.02, 0.02, 1.7, 6), '#9a98a8', [7.7, y + 2.7, 1])); b(0.8, 0.55, 0.55, '#8a8896', 7.7, 1.35, 1); b(0.9, 0.2, 0.3, '#d8263a', 7.7, 1.88, 1); for (let i = 0; i < 4; i++) o.push(P(tube(0.05, 0.05, 0.5, 8), '#c8c6d6', [7.4 + i * 0.2, y + 1.5, 1.32], [0.5, 0, 0]));
    for (const h of [5.2, 5.45]) o.push(P(tube(0.07, 0.07, W * 2, 8), '#8a8896', [0, y + h, -D + 0.3], [0, 0, HALF])); return merge(o);
  }
  neon() {
    const glow = halo(), bar = (x, y, z, long, turn, c, face = 0) => {          // one tube with its halo; face: which wall it hangs on
      const g = new T.Group(), k = new T.Color(c), core = new T.Mesh(P(tube(0.045, 0.045, long, 8), '#ffffff', [0, 0, 0], [0, 0, HALF]), new T.MeshBasicMaterial({ color: k.clone().lerp(new T.Color('#fff'), 0.16).multiplyScalar(2.1), fog: false })), h = new T.Mesh(new T.PlaneGeometry(long * 1.55 + 0.6, 1.5), new T.MeshBasicMaterial({ map: glow, color: k, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
      h.position.z = -0.05; g.add(core, h); g.position.set(x, FLOOR_Y + y, z); g.rotation.set(0, face, 0); core.rotation.z = h.rotation.z = turn; this.glow.add(g); this.tubes.push({ core: core.material, halo: h.material, k, w: core.material.color.clone() });
    };
    const z = -D + 0.3; for (const [s, c] of [[-1, PINK], [1, CYAN]]) for (let i = 0; i < 3; i++) { const x = s * (5.4 + i * 1.25); bar(x + s * 0.36, 3.95, z, 1.25, s * 1.05, c); bar(x + s * 0.36, 2.9, z, 1.25, -s * 1.05, c); }     // arrows pointing out from the door
    bar(0, 4.95, z, 7.6, 0, PINK); bar(-W + 0.3, 3.9, -1.5, 5.5, 0, CYAN, HALF); bar(-W + 0.3, 3.5, -1.5, 5.5, 0, PINK, HALF); bar(W - 0.3, 4.1, 0.5, 5.5, 0, PINK, -HALF); bar(W - 0.3, 3.7, 0.5, 5.5, 0, CYAN, -HALF);
    // The sign over the door.
    const sign = new T.Mesh(new T.PlaneGeometry(4.6, 1.15), new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false, map: picture(512, 128, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.font = '74px Titan,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.transform(1, 0, -0.16, 1, 10, 0); c.shadowColor = '#ff2e88'; for (const b of [30, 16]) { c.shadowBlur = b; c.strokeStyle = '#ff2e88'; c.lineWidth = 6; c.strokeText('GUMBALL', w / 2, h / 2 + 4); } c.shadowBlur = 0; c.strokeStyle = '#ffd9ea'; c.lineWidth = 2.5; c.strokeText('GUMBALL', w / 2, h / 2 + 4); }) }));
    sign.position.set(0, FLOOR_Y + 3.55, -D + 0.42); this.glow.add(sign); this.sign = sign;
    // Lights in the ceiling, over the car, in the shape of a honeycomb. The paint and the wet floor pick them up.
    { const m = new T.Mesh(comb(0.07), new T.MeshBasicMaterial({ color: new T.Color('#e8ecff').multiplyScalar(1.5), fog: false })); m.position.y = FLOOR_Y + 5.6; this.glow.add(m); }
  }
  floor() {
    // The floor is a dark pane over an upside-down copy of whatever shines or is painted. Where it is wet you see more of it.
    const S = 1024, map = picture(S, S * 0.75, (c, w, h) => {
      const px = w / (W * 2), X = x => (x + W) * px, Z = z => (z + D) * h / (D * 2); c.fillStyle = 'rgba(26,24,38,.9)'; c.fillRect(0, 0, w, h);
      const pool = (x, z, r, col, a) => { const g = c.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), r * px); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = a; c.fillStyle = g; c.fillRect(0, 0, w, h); c.globalAlpha = 1; };
      for (let i = 0; i < 900; i++) { c.fillStyle = hash(i, 8) > 0.5 ? `rgba(120,116,150,${hash(i, 5) * 0.06})` : `rgba(4,3,10,${hash(i, 5) * 0.16})`; c.fillRect(hash(i, 1) * w, hash(i, 2) * h, 3 + hash(i, 3) * 60, 2 + hash(i, 4) * 10); }
      c.strokeStyle = 'rgba(6,5,12,.7)'; c.lineWidth = 3; for (const x of [-6.6, -2.2, 2.2, 6.6]) { c.beginPath(); c.moveTo(X(x), 0); c.lineTo(X(x), h); c.stroke(); } for (const z of [-4.2, 4.2]) { c.beginPath(); c.moveTo(0, Z(z)); c.lineTo(w, Z(z)); c.stroke(); }
      pool(-6.5, -7.5, 6, '#ff2e88', 0.42); pool(6.5, -7.5, 6, '#1fb8ff', 0.42); pool(0, -7, 5, '#c02a78', 0.36); pool(-10, 0, 5, '#1fb8ff', 0.3); pool(10, 0, 5, '#ff2e88', 0.3); pool(0, 0.3, 4.6, '#cfd6ff', 0.3);
      c.globalAlpha = 0.5; c.strokeStyle = '#e8b01c'; c.lineWidth = 7; c.strokeRect(X(-4.4), Z(-4.9), 8.8 * px, 1); c.globalAlpha = 0.35; c.strokeStyle = '#07060c'; c.lineWidth = 13; for (const z of [-0.65, 0.65]) { c.beginPath(); c.moveTo(X(-9), Z(z * 1.5)); c.quadraticCurveTo(X(-4), Z(z), X(3), Z(z)); c.stroke(); } c.globalAlpha = 1;
      c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 46; i++) { const x = hash(i, 11) * w, y = hash(i, 12) * h, r = (0.5 + hash(i, 13) * 1.7) * px; c.save(); c.translate(x, y); c.rotate(hash(i, 14) * 0.8 - 0.4); c.scale(1.9, 0.8); const g = c.createRadialGradient(0, 0, r * 0.3, 0, 0, r); g.addColorStop(0, 'rgba(0,0,0,.42)'); g.addColorStop(0.72, 'rgba(0,0,0,.36)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore(); }
      { const g = c.createRadialGradient(X(0), Z(0.4), 0, X(0), Z(0.4), 5 * px); g.addColorStop(0, 'rgba(0,0,0,.34)'); g.addColorStop(0.6, 'rgba(0,0,0,.26)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
    });
    map.anisotropy = 8; const pane = new T.Mesh(new T.PlaneGeometry(W * 2, D * 2).rotateX(-HALF), new T.MeshBasicMaterial({ map, transparent: true, fog: false })); pane.position.y = FLOOR_Y; pane.renderOrder = -2; this.group.add(pane);
    const under = new T.Mesh(new T.PlaneGeometry(W * 2.4, D * 2.4).rotateX(-HALF), new T.MeshBasicMaterial({ color: '#0b0916', fog: false })); under.position.y = FLOOR_Y - 9; this.group.add(under);
    this.below = new T.Group(); this.below.scale.y = -1; this.below.position.y = FLOOR_Y * 2; const shining = this.glow.clone(); shining.traverse(m => { m.renderOrder = -3; }); this.below.add(shining); this.group.add(this.below);
    this.halo = new T.Mesh(new T.RingGeometry(2.62, 2.7, 72).rotateX(-HALF), new T.MeshBasicMaterial({ color: new T.Color(CYAN).multiplyScalar(1.7), transparent: true, opacity: 0.9, fog: false })); this.halo.position.y = FLOOR_Y + 0.012; this.halo.renderOrder = -1; this.group.add(this.halo);
  }
  // A new car has been rolled in: make its reflection.
  mirror(car) {
    if (this.twin) this.below.remove(this.twin); const t = this.twin = new T.Group(); this.wheels = [];
    const shell = car.shell.clone(); for (const m of [...shell.children]) if (m.material.transparent) m.visible = false; t.add(shell); for (const w of car.wheels) { const q = w.clone(); for (const m of q.children) if (m.material.transparent) m.visible = false; t.add(q); this.wheels.push(q); } t.traverse(o => { o.castShadow = o.receiveShadow = false; }); this.below.add(t);
  }
  update(dt, car, roll) {
    this.t += dt; const buzz = roll > 0.05 && Math.sin(this.t * 61) > 0.2 ? 0.45 : 1, slow = 0.94 + Math.sin(this.t * 1.7) * 0.06;
    this.tubes.forEach((q, i) => { const run = i < 12 ? 0.55 + 0.6 * Math.max(0, Math.sin(this.t * 3.2 - Math.floor((i % 6) / 2) * 1.1)) : slow, k = run * buzz; q.core.color.copy(q.w).multiplyScalar(k); q.halo.color.copy(q.k).multiplyScalar(k * 0.95); });
    this.sign.material.color.setScalar((Math.sin(this.t * 0.9) > 0.985 ? 0.4 : 1) * 1.25); this.halo.material.opacity = 0.65 + Math.sin(this.t * 2) * 0.2;
    if (this.twin) { this.twin.position.copy(car.position); this.twin.rotation.copy(car.rotation); car.wheels.forEach((w, i) => { this.wheels[i].rotation.copy(w.rotation); this.wheels[i].position.copy(w.position); }); this.twin.children[0].position.copy(car.shell.position); this.twin.children[0].rotation.copy(car.shell.rotation); }
  }
}
