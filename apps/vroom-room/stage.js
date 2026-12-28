// Turns a built track into something to look at: the road, everything on it, and the place round it.
import * as T from './vendor/three.js';
import { part as P, merge, box, ball, tube, ring, slab, star, lathe, picture } from './shapes.js';
import { FLOOR, DECK as W } from './levels.js';
import { look, landscape, makeSky, grain, beam, saloon } from './places.js';
import { Crowd, slice, plain } from './cull.js';
import { swingAt, ballAt, pressAt, pressTurn, ROPE, OPEN, PRESS } from './physics.js';
import { TOY } from './cars.js';
import { beachBall, bucket } from './beach.js';
import { setPieces, HOLDS, SOLID, KERB } from './setpieces.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), C = new T.Color(), A = V(), S = V();
// The steelwork, cut across: two edge beams with a plate slung between them. The road surface is laid on top.
const SECTION = [[-W - KERB, -0.42, 0], [-W - KERB, 0.1, 1], [-W, 0.1, 0], [-W, -0.02, 0], [W, -0.02, 0], [W, 0.1, 1], [W + KERB, 0.1, 0], [W + KERB, -0.42, 0], [W + 0.06, -0.42, 0], [W + 0.06, -0.14, 0], [-W - 0.06, -0.14, 0], [-W - 0.06, -0.42, 0]];
const COLOURS = ['#ff5148', '#ffd23f', '#5cd67a', '#5cb8f2', '#ff8fc4', '#ffffff'];

const snowman = () => merge([P(ball(0.5, 14), '#ffffff', [0, 0.45, 0], [0, 0, 0], [1, 0.92, 1]), P(ball(0.36, 12), '#ffffff', [0, 1.12, 0]), P(ball(0.27, 12), '#ffffff', [0, 1.62, 0]), P(tube(0.34, 0.34, 0.12, 14), '#e23c33', [0, 1.38, 0]), P(new T.ConeGeometry(0.06, 0.3, 8), '#ff8a1e', [-0.36, 1.62, 0], [0, 0, HALF]), P(tube(0.34, 0.34, 0.05, 14), '#20242a', [0, 1.84, 0]), P(tube(0.21, 0.23, 0.32, 14), '#20242a', [0, 2, 0]), ...[-0.1, 0.1].map(z => P(ball(0.045, 6), '#15181c', [-0.24, 1.7, z])), ...[-1, 1].map(k => P(tube(0.03, 0.04, 0.6, 5), '#6a4a30', [0, 1.25, k * 0.5], [k * 0.9, 0, 0]))]);
const frames = run => { const n = run.length; return run.map((p, i) => {
    const a = run[Math.max(0, i - 1)], b = run[Math.min(n - 1, i + 1)], t = V(b.x - a.x, b.y - a.y, b.z - a.z).normalize(), side = V(-p.yaw, 0, 1).normalize();
    const up = side.clone().cross(t).normalize(); return { p, side, up, t };
  }); };
function roadMesh(run, frame, colours) {
  const n = run.length, m = SECTION.length, pos = [], nor = [], col = [], uv = [], idx = [], cs = colours.map(c => new T.Color(c));
  for (let e = 0; e < m; e++) {
    const [s0, u0, c] = SECTION[e], [s1, u1] = SECTION[(e + 1) % m], l = Math.hypot(s1 - s0, u1 - u0), ns = -(u1 - u0) / l, nu = (s1 - s0) / l, k = cs[c];
    if (e < 7 && e !== 3) continue;                                          // the painted edges are drawn by setpieces.js
    let run2 = 0;
    // Painted bands round the outside of each loop.
    const put = ({ p, side, up }, r, c) => { for (const [s, u] of [[s0, u0], [s1, u1]]) { uv.push((s + u * 2) / 5.2 + 0.5, r / 4); pos.push(p.x + side.x * s + up.x * u, p.y + up.y * u + side.y * s, p.z + side.z * s + up.z * u); nor.push(side.x * ns + up.x * nu, side.y * ns + up.y * nu, side.z * ns + up.z * nu); col.push(c.r, c.g, c.b); } };
    for (let i = 1; i < n; i++) { const a = pos.length / 3, was = run2; run2 += Math.hypot(run[i].x - run[i - 1].x, run[i].y - run[i - 1].y); if (run[i].kind === 'crumble' || SOLID[run[i].skin] || (run[i].skin === 'grate' && (e === 3 || e === 9))) continue; const loop = run[i].kind === 'loop' && e !== 3, c = loop ? (Math.floor(was / 2.2) % 2 ? cs[2] : cs[1]) : k; put(frame[i - 1], was, c); put(frame[i], run2, c); idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  for (const [i, dir] of [[0, -1], [n - 1, 1]]) {                                // close the ends
    const { p, side, up } = frame[i], from = pos.length / 3, t = side.clone().cross(up).multiplyScalar(-dir);
    if (SOLID[run[i || 1].skin] || run[i].kind === 'crumble') continue;
    for (const [s0, s1, u1] of [[-W - KERB, W + KERB, -0.02], [-W - KERB, -W, 0.1], [W, W + KERB, 0.1]]) {
      const b = pos.length / 3;
      for (const [s, u] of [[s0, -0.42], [s1, -0.42], [s1, u1], [s0, u1]]) { pos.push(p.x + side.x * s + up.x * u, p.y + up.y * u, p.z + side.z * s + up.z * u); nor.push(-t.x, -t.y, -t.z); uv.push(s / 5.2 + 0.5, u); col.push(cs[1].r, cs[1].g, cs[1].b); }
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3, b, b + 2, b + 1, b, b + 3, b + 2);
    }
  }
  const g = new T.BufferGeometry(), f = (k, a) => g.setAttribute(k, new T.BufferAttribute(new Float32Array(a), 3));
  f('position', pos); f('normal', nor); f('color', col); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx);
  return g;
}
// The surface cars drive on, with its picture running along it.
function deckMesh(run, frame, wanted) {
  const pos = [], nor = [], uv = [], idx = []; let s = 0;
  frame.forEach(({ p, side, up }, i) => {
    if (i) { const q = run[i - 1]; s += Math.hypot(p.x - q.x, p.y - q.y); }
    for (const k of [-W, W]) { pos.push(p.x + side.x * k, p.y + side.y * k, p.z + side.z * k); nor.push(up.x, up.y, up.z); uv.push(k < 0 ? 0 : 1, s / 7); }
    if (i && p.kind !== 'crumble' && !SOLID[p.skin] && (p.skin === 'grate') === wanted) { const a = i * 2 - 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx);
  return g;
}
const tyreMarks = (c, w, h) => { for (const x of [0.33, 0.67]) for (let k = 0; k < 5; k++) { c.fillStyle = `rgba(12,12,14,${0.1 + k * 0.03})`; c.fillRect(w * x - 15 + k * 3, 0, 30 - k * 6, h); } };
const ROADS = {
  tarmac: () => grain('#4a4c50', 0.42, (c, w, h) => { tyreMarks(c, w, h); c.fillStyle = '#e8e6dc'; c.globalAlpha = 0.85; c.fillRect(8, 0, 6, h); c.fillRect(w - 14, 0, 6, h); c.fillRect(w / 2 - 3, 0, 6, h * 0.5); c.globalAlpha = 1; }),
  timber: (tone = '#a27a50') => grain(tone, 0.3, (c, w, h) => { for (let i = 0; i < 16; i++) { const y = i * h / 16; c.fillStyle = `rgba(${i * 37 % 60 + 30},${i * 23 % 40 + 18},10,${0.08 + (i * 7 % 5) * 0.045})`; c.fillRect(0, y, w, h / 16); c.strokeStyle = 'rgba(60,36,18,.28)'; c.lineWidth = 1; for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(0, y + k * 4); c.bezierCurveTo(w * 0.3, y + k * 4 - 3, w * 0.7, y + k * 4 + 3, w, y + k * 4); c.stroke(); } c.fillStyle = '#2a190c'; c.fillRect(0, y, w, 2); c.fillStyle = '#4b4540'; for (const x of [12, 18, w - 20, w - 14]) c.fillRect(x, y + 7, 3, 3); } tyreMarks(c, w, h); }),
  steel: () => grain('#8b9197', 0.22, (c, w, h) => { c.strokeStyle = 'rgba(235,240,245,.6)'; c.lineWidth = 2.4; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const X = x * 16 + 8, Y = y * 16 + 8, d = (x + y) % 2 ? 4 : -4; c.beginPath(); c.moveTo(X - 4, Y - d); c.lineTo(X + 4, Y + d); c.stroke(); } c.strokeStyle = '#4c5257'; c.lineWidth = 3; c.strokeRect(0, 0, w, h); tyreMarks(c, w, h); c.fillStyle = '#e6b31a'; c.fillRect(6, 0, 8, h); c.fillRect(w - 14, 0, 8, h); }),
};
// What the sides and underneath are made of: riveted plates, or planks with bolts.
const PLATES = {
  steel: () => grain('#f2f2f2', 0.2, (c, w, h) => { for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(110,66,40,${0.05 + (i % 5) * 0.03})`; const x = (i * 67) % w; c.fillRect(x, (i * 41) % h, 3 + i % 5, 24 + (i * 13) % 60); } for (const y of [0, h / 2]) { c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(0, y, w, 3); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(0, y + 3, w, 2); for (let x = 8; x < w; x += 20) for (const d of [12, h / 2 - 10]) { c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.arc(x + 1, y + d + 1.5, 3.6, 0, 7); c.fill(); c.fillStyle = '#e8ecef'; c.beginPath(); c.arc(x, y + d, 2.8, 0, 7); c.fill(); } } for (const x of [w * 0.2, w * 0.8]) { c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x, 0, 5, h); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x + 5, 0, 2, h); } }),
  wood: () => grain('#f0e6da', 0.4, (c, w, h) => { for (let i = 0; i < 8; i++) { const x = i * w / 8; c.fillStyle = `rgba(40,20,8,${0.05 + (i * 5 % 4) * 0.08})`; c.fillRect(x, 0, w / 8, h); c.fillStyle = 'rgba(24,12,5,.75)'; c.fillRect(x, 0, 3, h); c.strokeStyle = 'rgba(50,26,10,.35)'; c.lineWidth = 1; for (let k = 1; k < 5; k++) { c.beginPath(); c.moveTo(x + k * 6, 0); c.bezierCurveTo(x + k * 6 + 4, h * 0.3, x + k * 6 - 4, h * 0.7, x + k * 6, h); c.stroke(); } for (const y of [14, h / 2 + 14]) { c.fillStyle = '#4b4540'; c.beginPath(); c.arc(x + w / 16, y, 3.4, 0, 7); c.fill(); } } c.fillStyle = 'rgba(20,10,4,.5)'; c.fillRect(0, 0, w, 3); }),
};
// A slim frame one unit high, splayed at the foot and crossed once: stretched to whatever height the road is.
const leaning = (c = '#8d4a35') => merge([-1, 1].flatMap(k => [beam([0, 0, k * 3.2], [0, 1, k * 2.1], 0.26, c), beam([-1.7, 0, k * 3.2], [0, 0.94, k * 2.15], 0.16, c)]).concat([beam([0, 0.08, -3.1], [0, 0.93, 2.1], 0.14, c), beam([0, 0.08, 3.1], [0, 0.93, -2.1], 0.14, c)]));
// Steel mesh you can see the drop through.
const mesh = () => picture(256, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#4a3f3c'; c.lineWidth = 7; for (let i = -8; i < 17; i++) { c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32 + h / 2, h); c.moveTo(i * 32, 0); c.lineTo(i * 32 - h / 2, h); c.stroke(); } c.fillStyle = '#332d2c'; for (const x of [0, 0.3, 0.64, 0.97]) c.fillRect(w * x, 0, 10, h); c.fillRect(0, 0, w, 9); }, 1, 1);
const pinShape = () => merge([P(new T.ConeGeometry(0.24, 0.86, 18), '#f0561d', [0, 0.02, 0]), P(tube(0.115, 0.165, 0.2, 18), '#f4f4f2', [0, 0.1, 0]), P(box(0.56, 0.06, 0.56, 0.02), '#d94b17', [0, -0.42, 0])]);
const crateShape = () => { const o = [P(box(0.72, 0.72, 0.74, 0.02, 1), '#7d5a34'), ...[-0.27, -0.09, 0.09, 0.27].map((y, i) => P(box(0.735, 0.165, 0.755, 0.01, 1), i % 2 ? '#b88d58' : '#a87d4a', [0, y, 0]))]; for (const k of [1, -1]) for (const [x, z, r] of [[k * 0.37, 0, HALF], [0, k * 0.38, 0]]) { o.push(...[-0.33, 0.33].flatMap(t => [P(box(0.78, 0.11, 0.05, 0.01, 1), '#8f6838', [x, t, z], [0, r, 0]), P(box(0.11, 0.6, 0.05, 0.01, 1), '#8f6838', [x + (r ? 0 : t), 0, z + (r ? t : 0)], [0, r, 0])]), P(box(0.8, 0.1, 0.03, 0.01, 1), '#9c7442', [x, 0, z], [0, r, 0.76])); } return merge(o); };
const drumShape = (a = '#c8231c', b = '#a11912', c = '#f1c21b', d = '#7d1410') => merge([P(tube(0.34, 0.34, 1, 22), a), ...[-0.48, -0.17, 0.17, 0.48].map(y => P(ring(0.345, 0.025, 22), b, [0, y, 0], [HALF, 0, 0])), P(tube(0.343, 0.343, 0.2, 22), c), P(tube(0.3, 0.3, 0.02, 20), d, [0, 0.5, 0]), P(tube(0.05, 0.05, 0.05, 10), '#d8dcdf', [0.15, 0.52, 0])]);
const HALF = Math.PI / 2;

/* Sunlit pool water: a net of thin bright curves over blue. */
const ripples = () => grain('#2f8fc0', 0.25, (c, w, h) => { c.lineCap = 'round'; for (let i = 0; i < 46; i++) { const x = (i * 0.618 % 1) * w, y = (i * 0.379 % 1) * h, r = w * (0.06 + (i % 5) * 0.018); c.strokeStyle = `rgba(215,246,255,${0.22 + (i % 4) * 0.1})`; c.lineWidth = w * (0.006 + (i % 3) * 0.004); for (const dx of [0, -w, w]) for (const dy of [0, -h, h]) { c.beginPath(); c.ellipse(x + dx, y + dy, r * 1.3, r, i, 0, 5); c.stroke(); } } }, 256);

export class Stage {
  constructor(scene, track, room) {
    this.track = track; this.scene = scene; this.group = new T.Group(); this.R = look(room); scene.add(this.group); this.sky = makeSky(this.R); this.group.add(this.sky);
    const add = (geo, mat = TOY, cast = true, recv = true) => { const m = new T.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; this.group.add(m); return m; };
    this.place = landscape(room, track, TOY, FLOOR); this.group.add(this.place.group);
    const paint = new T.Color(this.R.paint), steel = this.R.road === 'timber' ? '#6d4c30' : '#7b838b', wood = this.R.road === 'timber';
    this.roadMat = new T.MeshStandardMaterial({ vertexColors: true, map: PLATES[wood ? 'wood' : 'steel'](), roughness: wood ? 0.8 : 0.42, metalness: wood ? 0 : 0.55, side: T.DoubleSide });
    this.deckMat = new T.MeshStandardMaterial({ map: ROADS[this.R.road](this.R.wood), roughness: this.R.road === 'steel' ? 0.42 : this.R.shine ? 0.5 : 0.88, metalness: this.R.road === 'steel' ? 0.6 : 0, side: T.DoubleSide });
    if (this.R.dark) { this.deckMat.roughness = 0.26; this.deckMat.metalness = 0.3; this.deckMat.color.set('#a9b0c8'); }     // wet, so that the lamps shine in it
    this.grateMat = new T.MeshStandardMaterial({ map: mesh(), alphaTest: 0.5, roughness: 0.5, metalness: 0.5, side: T.DoubleSide });
    const ribs = [],  legs = [], wide = [], feet = [], caps = [], guide = [], put = (list, x, y, z, qx, sx = 1, sy = 1, sz = 1) => list.push([x, y, z, qx, sx, sy, sz]), basis = new T.Matrix4(), hold = HOLDS[room] || {};
    for (const run of track.runs) {
      const frame = frames(run); add(roadMesh(run, frame, [steel, paint, '#f2f3f4']), this.roadMat); for (const [grate, m] of [[false, this.deckMat], [true, this.grateMat]]) { const q = deckMesh(run, frame, grate); if (q.index.count) add(q, m, grate); else q.dispose(); }
      let far = -1e9;
      frame.forEach((f, i) => {
        const { p, side, up, t } = f, last = i === frame.length - 1;
        if (p.kind === 'crumble' || SOLID[p.skin] || (i % 4 && !last)) return;
        const q = new T.Quaternion().setFromRotationMatrix(basis.makeBasis(t, up, side)); if (this.R.dark) for (const k of [-1, 1]) put(guide, p.x + side.x * k * (W + 0.24) + up.x * 0.14, p.y + side.y * k * (W + 0.24) + up.y * 0.14, p.z + side.z * k * (W + 0.24) + up.z * 0.14, q); put(ribs, p.x - up.x * 0.3, p.y - up.y * 0.3, p.z - up.z * 0.3, q);
        if (p.kind === 'loop' || i < 2 || last || p.x - far < (hold.every || 11) || track.arches.some(q => p.x > q.a + 1 && p.x < q.b - 1) || track.loops.some(l => Math.abs(l.cx - p.x) < l.r + 1.6)) return;
        far = p.x; const h = p.y - 0.45 - Math.abs(Math.tan(p.a)) * 0.5 - FLOOR, n = hold.leg ? Math.max(1, Math.round(h / 2)) : 1, Y = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), -p.yaw);
        if (!run.low && track.lows.some(q => p.x > q.a - 1 && p.x < q.b + 1)) { put(wide, p.x, FLOOR, p.z, Y, 1, h, 1); return; }     // legs that stand clear of the road below
        if (track.rooms.some(q => p.x > q.a - 1 && p.x < q.b + 1)) return;
        for (let j = 0; j < n; j++) put(legs, p.x, FLOOR + j * h / n, p.z, Y, 1, h / n / 2, 1); if (hold.cap) put(caps, p.x, p.y - 0.95 - Math.abs(Math.tan(p.a)) * 1.3, p.z, Y); put(feet, p.x, FLOOR + 0.12, p.z, Y);
      });
    }
    for (const l of track.loops) for (const a of [0.62, -0.62]) { const x = l.cx + Math.sin(a * 2.1) * (l.r + 0.2), y = l.cy - Math.cos(a * 2.1) * (l.r + 0.2), r = track.zAt(l.cx), z = r.z + (a > 0 ? 0.3 : 0.7) * l.side * 5.4; for (const k of [2.95, -2.95]) add(beam([x + Math.sign(a) * 3.2, FLOOR, z + k * 1.25], [x, y, z + k * 0.78], 0.26, wood ? '#6d4c30' : '#9aa2aa')); }   // props that hold each loop up
    const lay = (geo, list, mat, cast = true, colour) => { if (!list.length) { geo.dispose(); return null; } const m = new T.InstancedMesh(geo, mat, list.length); list.forEach(([x, y, z, q, a, b, c], i) => m.setMatrixAt(i, M.compose(A.set(x, y, z), q, S.set(a, b, c)))); if (colour) list.forEach((_, i) => m.setColorAt(i, C.set(colour(i)))); m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; this.group.add(m); return m; };
    const plain = new T.MeshStandardMaterial({ vertexColors: true, roughness: wood ? 0.8 : 0.42, metalness: wood ? 0 : 0.55 }); lay(P(box(0.16, 0.2, 4.7, 0.01, 1), steel), ribs, plain);
    lay(P(box(0.62, 0.07, 0.13, 0.01, 1), '#ffffff'), guide, new T.MeshBasicMaterial({ color: new T.Color(this.R.paint).lerp(new T.Color('#fff'), 0.25).multiplyScalar(2) }), false);     // lamps along both edges after dark
    this.steelMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.75 }); for (let from = -40; from < track.end + 60; from += 70) { const some = legs.filter(l => l[0] >= from && l[0] < from + 70), m = lay((hold.leg || leaning)(hold.tint), some, TOY, true, hold.colours && (i => hold.colours[(i * 7 + (i >> 2)) % hold.colours.length])); if (m) { m.computeBoundingSphere(); m.frustumCulled = true; } }     // in stretches, so that far ones are not drawn
    { const c = hold.tint || '#6f7682'; lay(merge([-1, 1].map(k => P(box(0.4, 1, 0.4, 0, 1), c, [0, 0.5, k * 3.5])).concat([P(box(0.5, 0.03, 7.6, 0, 1), c, [0, 0.985, 0])])), wide, TOY); }
    if (hold.cap) lay(hold.cap(), caps, TOY); if (hold.glow) lay(P(box(1.36, 0.08, 1.76, 0.01, 1), '#ffffff', [0, 1.6, 0]), legs, new T.MeshBasicMaterial({ color: new T.Color(this.R.paint).multiplyScalar(1.5) }), false);
    this.set = setPieces(room, track, this.R, TOY, { frames, night: !!this.R.night }); this.group.add(this.set.group); lay(hold.leg ? P(box(3.4, 0.3, 3.4, 0.04, 1), '#a3a19b') : merge([3.2, -3.2].map(z => P(box(0.9, 0.3, 0.9, 0.03, 1), '#a3a19b', [0, 0, z]))), feet, TOY);
    const facing = (m, x, y, z, yaw) => { m.position.set(x, y, z); m.rotation.y = -yaw; return m; };

    // Boost arrows, which light up one after another.
    this.arrowMat = [0, 1, 2].map(() => new T.MeshBasicMaterial({ color: '#ffb52e' }));
    const plate = P(box(3, 0.05, 3.9, 0.01), '#1b1e23'), arrow = slab([[-0.4, -0.95], [0.05, -0.95], [0.62, 0], [0.05, 0.95], [-0.4, 0.95], [0.12, 0]], 0.05, 0.05, 0.015).rotateX(-Math.PI / 2).scale(1, 1, 1.5);
    for (const b of track.boosts) { const c = (b.a + b.b) / 2, r = track.zAt(c), g = facing(new T.Group(), c, r.y + 0.03, r.z, r.yaw), p = new T.Mesh(plate, TOY); p.receiveShadow = true; g.add(p); this.arrowMat.forEach((m, i) => { const a = new T.Mesh(arrow, m); a.position.set(-0.95 + i * 0.95, 0.05, 0); g.add(a); }); this.group.add(g); }
    // Bouncers.
    this.pads = track.rail.filter((p, i, l) => p.kind === 'bounce' && l[i + 1]?.kind === 'bounce' && l[i - 1]?.kind !== 'bounce').map(p => {
      const r = track.zAt(p.x + 2), spring = [1.2, -1.2].flatMap(x => [0.85, -0.85].flatMap(z => Array.from({ length: 5 }, (_, i) => P(ring(0.2, 0.035, 14), '#c3c9cf', [x, -0.42 + i * 0.09, z], [HALF, 0, 0]))));
      const m = add(merge([P(box(3.7, 0.12, 2.86, 0.03), '#1f2329', [0, 0.03, 0]), P(box(3.7, 0.13, 0.22, 0.02), '#f0b81a', [0, 0.035, 1.28]), P(box(3.7, 0.13, 0.22, 0.02), '#f0b81a', [0, 0.035, -1.28]), ...[-1.1, 0, 1.1].map(x => P(slab([[-0.3, -0.7], [0, -0.7], [0.4, 0], [0, 0.7], [-0.3, 0.7], [0.1, 0]], 0.02, 0.03, 0.005).rotateX(-HALF), '#f0b81a', [x, 0.1, 0])), ...spring]));
      m.position.set(p.x + 2 - 0.2, r.y + 0.02, r.z); m.scale.z = 1.5; m.squash = 0; return m;
    });
    // Stars.
    this.starMat = new T.MeshStandardMaterial({ color: '#ffc81f', roughness: 0.22, metalness: 0.75, emissive: '#ff9d00', emissiveIntensity: this.R.dark ? 1.3 : 0.35 });
    this.stars = track.stars.map(s => ({ ...s, got: 0 }));
    this.starMesh = new T.InstancedMesh(star(0.52, 0.24, 0.07), this.starMat, Math.max(1, this.stars.length)); this.starMesh.frustumCulled = false; this.starMesh.castShadow = true; this.group.add(this.starMesh);
    // Hidden key.
    if (track.key) { this.key = add(merge([P(ring(0.42, 0.13), '#fff', [0, 0.45, 0]), P(box(0.2, 1.1, 0.2, 0.05), '#fff', [0, -0.45, 0]), P(box(0.4, 0.17, 0.2, 0.04), '#fff', [0.22, -0.85, 0]), P(box(0.32, 0.17, 0.2, 0.04), '#fff', [0.2, -0.55, 0])]), new T.MeshStandardMaterial({ color: '#7ff0ff', emissive: '#19b9e6', emissiveIntensity: 0.6, roughness: 0.2 })); this.key.position.set(track.key.x, track.key.y, track.key.z); }
    // Things to smash.
    this.bits = []; this.props = {}; const crates = [], cones = [], drums = [], kegs = [], scrap = [], balls = [], sand = [], panes = [], snowmen = [], facing2 = (m, dx, s) => { const r = track.zAt(s.x + dx); m.position.set(s.x + dx, r.y, r.z); m.rotation.y = -r.yaw; return m; };
    track.smash.forEach((s, id) => {
      const put = (list, dx, y, dz) => { const r = track.zAt(s.x + dx), b = { id, home: V(s.x + dx, r.y + y, r.z + dz), p: V(), v: V(), r: V(), w: V(), on: false, list, i: list.length }; list.push(b); this.bits.push(b); };
      if (s.kind === 'pins') for (let row = 0; row < 3; row++) for (let i = 0; i <= row; i++) put(cones, row * 0.75, 0.46, (i - row / 2) * 0.9);
      else if (s.kind === 'barrels') for (const [x, z] of [[0, -0.8], [0, 0], [0, 0.8], [0.75, 0]]) put(drums, x, 0.5, z);
      else if (s.kind === 'stack') { for (const x of [0, 0.74]) for (let y = 0; y < 3; y++) for (let z = 0; z < 3 - y; z++) put(kegs, x, 0.5 + y * 1.02, (z - (2 - y) / 2) * 0.76); }
      else if (s.kind === 'scrap') for (const z of [-0.78, 0.78]) put(scrap, z > 0 ? 0.6 : 0, 0, z);
      else if (s.kind === 'balls') for (const [x, y, z] of [[0, 0, -1], [0, 0, 1], [1.7, 0, 0], [0.75, 1.35, 0]]) put(balls, x, 0.96 + y, z);
      else if (s.kind === 'sand') for (const [x, y, z] of [[0, 0, -1.55], [0, 0, -0.52], [0, 0, 0.52], [0, 0, 1.55], [0.95, 0, -1.05], [0.95, 0, 0], [0.95, 0, 1.05], [0.45, 1, -0.5], [0.45, 1, 0.5]]) put(sand, x, y, z);
      else if (s.kind === 'splash') { const m = facing2(add(P(box(4.4, 0.16, 2.9, 0.05), '#d9dde2', [0, 0.02, 0]), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), false), 2, s);
        const water = new T.Mesh(new T.PlaneGeometry(4.1, 2.6).rotateX(-Math.PI / 2), this.water ||= new T.MeshStandardMaterial({ map: ripples(), roughness: 0.08, metalness: 0.2, envMapIntensity: 1.5 })); water.position.y = 0.115; m.add(water); m.scale.z = 1.5; this.props[id] = m; }
      else if (s.kind === 'button') { const g = facing2(new T.Group(), 0.8, s), cap = new T.Mesh(P(lathe([[0, 0.34], [0.5, 0.32], [0.8, 0.22], [0.88, 0]], 30), '#f0261c'), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, emissive: '#ff2a10', emissiveIntensity: 0.5 })); cap.position.y = 0.12; cap.castShadow = true; g.add(new T.Mesh(P(tube(1.08, 1.2, 0.16, 32), '#f2c21c', [0, 0.06, 0]), TOY), cap); g.cap = cap; this.group.add(g); this.props[id] = g; }
      else if (s.kind === 'snowmen') for (const [x, z] of [[0, -1.7], [0, -0.57], [0, 0.57], [0, 1.7], [1.1, -1.13], [1.1, 0], [1.1, 1.13]]) put(snowmen, x, 0, z);
      else if (s.kind === 'glass') for (let y = 0; y < 3; y++) for (let z = 0; z < 5; z++) put(panes, 0, 0.8 + y * 1.58, (z - 2) * 1.18 - 0.05);
      else if (s.kind === 'wall') for (let y = 0; y < 3; y++) for (let z = 0; z < 5; z++) put(crates, (y % 2) * 0.1, 0.4 + y * 0.78, (z - 2) * 0.82);
      else { for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) for (let z = 0; z < 3; z++) put(crates, x * 0.84, 0.4 + y * 0.78, (z - 1) * 0.82); for (const z of [-0.8, 0, 0.8]) put(drums, -0.9, 0.5, z); }
    });
    const heap = (list, geo, mat = TOY) => { if (!list.length) return geo.dispose(); const m = new T.InstancedMesh(geo, mat, list.length); m.moves = m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.group.add(m); list.forEach(b => { b.mesh = m; b.drum = list === drums; b.hop = list === balls ? 0.78 : 0.42; }); };
    heap(crates, crateShape()); heap(cones, pinShape()); heap(drums, drumShape()); heap(kegs, drumShape('#f4f4f4', '#d6d6d6', '#ffffff', '#b9b9b9')); heap(scrap, saloon('#ffffff').scale(0.92, 1, 0.82).translate(0.2, 0.02, 0));
    heap(balls, beachBall(0.95)); heap(sand, bucket(0.46, 0.98)); heap(snowmen, snowman()); snowmen.forEach((b, i) => { b.mesh.setColorAt(b.i, C.set(['#ffffff', '#eef4ff', '#fff4ee'][i % 3])); }); kegs.forEach((b, i) => b.mesh.setColorAt(b.i, C.set(['#2f8fe0', '#f2b81c', '#35b36a', '#ef5aa0', '#ff7a2a'][i % 5]))); scrap.forEach((b, i) => b.mesh.setColorAt(b.i, C.set(['#8a5a3c', '#7c9a8c', '#b39a5a', '#6a7488'][i % 4])));
    if (panes.length) { heap(panes, new T.BoxGeometry(0.07, 1.5, 1.1), new T.MeshStandardMaterial({ color: '#bfeaff', transparent: true, opacity: 0.42, roughness: 0.05, metalness: 0.3 })); panes[0].mesh.castShadow = false; }
    this.resetBits();
    // Swinging balls.
    const bobShape = merge([P(ball(1.05, 28), '#4a4e55'), P(ring(1.05, 0.05, 30), '#2f3238', [0, 0, 0], [HALF, 0, 0]), P(tube(0.26, 0.34, 0.4), '#33363c', [0, 1.1, 0]), P(tube(0.05, 0.05, ROPE, 6), '#26282c', [0, ROPE / 2 + 1, 0])]);
    const rolls = room === 'beach' && track.swings.length ? new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.35 }) : null, bigBall = rolls && beachBall(1.15); if (rolls) this.cradles(track.swings);
    this.swings = track.swings.map(s => { const g = new T.Group(), m = rolls ? new T.Mesh(bigBall, rolls) : new T.Mesh(bobShape, this.steelMat); g.ball = rolls && m; m.position.y = -ROPE; m.castShadow = true; g.add(m); g.position.set(s.x, s.y + ROPE + 1.25, s.z); this.group.add(g); return { ...s, g }; });
    // Presses: a frame that stands on the far side only, so it never hides the car, and a heavy striped block that slams down.
    const striped = picture(256, 64, (c, w, h) => { c.fillStyle = '#ffc61a'; c.fillRect(0, 0, w, h); c.fillStyle = '#17191d'; for (let x = -64; x < w + 64; x += 64) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + 32, h); c.lineTo(x + 72, 0); c.lineTo(x + 40, 0); c.fill(); } });
    this.presses = track.presses.map(s => {
      const r = track.zAt(s.x), g = facing(new T.Group(), s.x, r.y, r.z, r.yaw), top = OPEN + 3.4, deep = r.y - FLOOR, c = '#59626d', o = [P(box(3.4, 1, 6.4, 0.08, 1), '#3a4049', [0, top, -0.3])];
      for (const k of [-1.35, 1.35]) o.push(beam([k, -deep, -3.9], [k, top, -3.5], 0.42, c), beam([k, -1.2, -3.8], [k, top - 0.4, -0.6 - 2.2], 0.2, c), beam([k * 0.8, top - 0.5, -3.4], [k * 0.8, top - 0.5, 2.6], 0.3, c)); for (let y = -deep + 1; y < top - 1; y += 2.4) o.push(beam([-1.35, y, -3.8], [1.35, y + 2, -3.7], 0.13, c)); o.push(P(box(3.3, 0.08, 5, 0.01, 1), '#2a2e35', [0, 0.02, 0]));
      const frame = new T.Mesh(merge(o), TOY); frame.castShadow = true; g.add(frame);
      const ram = new T.Group(), block = new T.Mesh(new T.BoxGeometry(PRESS * 2, 1.5, 4.9), new T.MeshStandardMaterial({ map: striped, roughness: 0.45 })); block.position.y = 0.75; block.castShadow = true; ram.add(block, new T.Mesh(merge([P(box(PRESS * 2 + 0.12, 0.22, 5.02, 0.03, 1), '#c3352b', [0, 0.1, 0]), ...[-1.3, 1.3].map(z => P(tube(0.26, 0.26, OPEN + 1.6, 14), '#cfd6dc', [0, 1.5 + (OPEN + 1.6) / 2, z]))]), TOY)); g.add(ram);
      const light = new T.Mesh(new T.SphereGeometry(0.34, 14, 10), new T.MeshBasicMaterial({ color: '#39e36b' })); light.position.set(-1.8, top + 0.1, 2.3); g.add(light); this.group.add(g); return { ...s, ram, light };
    });
    // Checkpoints: a steel post planted beyond the road, with a big lit number, and a striped arm across the road that the car knocks open. The number is pink until then, and a green tick after.
    this.gates = track.cps.slice(1).map((c, n) => {
      const r = track.zAt(c.x), g = facing(new T.Group(), c.x, r.y, r.z, r.yaw), deep = r.y - FLOOR, back = -W - KERB - 1.15, steel = '#59626d', dark = '#2a2f38', o = [P(box(2.6, 0.5, 2, 0.08, 1), '#a3a19b', [0, 0.25 - deep, back])];
      for (const k of [-0.75, 0.75]) o.push(beam([k * 1.25, -deep, back], [k, 2.3, back], 0.36, steel)); for (let y = -deep + 1; y < 1; y += 2.2) o.push(beam([-0.85, y, back], [0.85, y + 1.7, back], 0.14, steel), beam([0.85, y, back], [-0.85, y + 1.7, back], 0.14, steel));
      o.push(P(box(2.3, 0.4, 1.1, 0.06, 1), dark, [0, 2.2, back]), P(tube(0.3, 0.36, 1.5, 14), dark, [0, 0.5, back + 0.95]), P(box(1.2, 0.3, 1.2, 0.05, 1), steel, [0, -0.2, back + 0.8]));     // the shelf, and what the arm turns on
      const post = new T.Mesh(merge(o), TOY), band = new T.Mesh(merge([-0.55, 0.55].map(x => P(box(0.34, 0.02, W * 2, 0, 1), '#ffffff', [x, 0.03, 0])).concat(Array.from({ length: 6 }, (_, i) => P(box(0.72, 0.02, W / 3, 0, 1), i % 2 ? '#ffffff' : '#ff1f7d', [0, 0.03, -W + (i + 0.5) * W / 3])))), TOY);
      const head = new T.Group(), shell = [P(tube(1.62, 1.62, 0.8, 8), dark, [0, 0, 0], [HALF, Math.PI / 8, 0]), P(tube(1.4, 1.5, 0.3, 8), steel, [0, 0, 0.42], [HALF, Math.PI / 8, 0])]; for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4; shell.push(P(tube(0.1, 0.1, 0.14, 6), '#cfd6dc', [Math.cos(a) * 1.42, Math.sin(a) * 1.42, 0.44], [HALF, 0, 0])); } shell.push(P(box(0.9, 0.3, 0.7, 0.05, 1), steel, [0, 1.6, 0]));
      const lit = (colour, sign) => {
        const o = new T.Group(), face = new T.Mesh(new T.CircleGeometry(1.24, 32), new T.MeshBasicMaterial({ map: picture(256, 256, (x, w) => {
          const k = x.createRadialGradient(128, 118, 20, 128, 128, 140); k.addColorStop(0, colour[0]); k.addColorStop(1, colour[1]); x.fillStyle = k; x.fillRect(0, 0, w, w); x.strokeStyle = '#ffffffd0'; x.lineWidth = 9; x.beginPath(); x.arc(128, 128, 108, 0, 7); x.stroke(); x.fillStyle = x.strokeStyle = '#fff';
          if (sign) { x.font = '158px Titan,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(sign, 128, 138); } else { x.lineWidth = 30; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(76, 134); x.lineTo(114, 172); x.lineTo(184, 90); x.stroke(); } }) }));
        face.position.z = 0.58; const lamp = new T.Mesh(new T.SphereGeometry(0.34, 14, 8, 0, 7, 0, HALF), new T.MeshBasicMaterial({ color: colour[0] })); lamp.position.y = 1.74; o.add(face, lamp); head.add(o); return o;
      };
      const next = lit(['#ff4f9c', '#e0085f'], String(n + 1)), done = lit(['#3df08a', '#07a04a'], ''), box2 = new T.Mesh(merge(shell), TOY); done.visible = false; head.add(box2); head.position.set(0, 4, back); head.rotation.y = -0.55;
      const arm = new T.Group(), long = W * 2 + KERB + 0.5, parts = [P(box(0.5, 0.5, 0.9, 0.06, 1), steel, [0, 0, -0.35])]; for (let i = 0; i < 9; i++) parts.push(P(box(0.2, 0.34, long / 9, 0.02, 1), i % 2 ? '#ffffff' : '#ff1f7d', [0, 0, 0.2 + (i + 0.5) * long / 9])); parts.push(P(ball(0.24, 10), '#ffffff', [0, 0, long + 0.2]));
      const stick = new T.Mesh(merge(parts), TOY); arm.add(stick); arm.position.set(0, 0.95, back + 0.95); for (const m of [post, band, box2, stick]) { m.castShadow = m !== band; m.receiveShadow = true; }
      g.add(post, band, head, arm); this.group.add(g); return { x: c.x, y: r.y, z: r.z, next, done, head, arm, a: 0, v: 0, shake: 0 };
    });
    const f = track.finish, checks = [];
    for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) checks.push(P(box(0.24, 0.5, 0.5, 0.01), (i + j) % 2 ? '#fff' : '#22252e', [0, 4 + j * 0.5, -2.25 + i * 0.5]));
    const truss = []; for (const z of [2.6, -2.6]) { for (const [a, b] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) truss.push(beam([a, -0.4, z + b], [a, 5.7, z + b], 0.09, '#c3c9cf')); for (let y = -0.4; y < 5.2; y += 1.2) truss.push(beam([-0.3, y, z - 0.3], [-0.3, y + 1.2, z + 0.3], 0.05, '#c3c9cf'), beam([0.3, y, z + 0.3], [0.3, y + 1.2, z - 0.3], 0.05, '#c3c9cf')); }
    for (const y of [3.65, 5.6]) for (const x of [-0.25, 0.25]) truss.push(beam([x, y, -2.9], [x, y, 2.9], 0.09, '#c3c9cf'));
    facing(add(merge([...checks, ...truss])), f.x, f.y, f.z, f.yaw).scale.z = 1.3; facing(add(merge([-1.8, -0.6, 0.6, 1.8].map(z => P(box(0.1, 0.24, 0.5, 0.03), '#fff6d8', [-0.35, 5.85, z]))), new T.MeshBasicMaterial({ vertexColors: true }), false, false), f.x, f.y, f.z, f.yaw);
    // Confetti.
    this.pool = { chip: this.makePool(box(0.24, 0.24, 0.04, 0, 1), 220, new T.MeshBasicMaterial()) };
    this.drawStars(0); slice(this.group); this.crowd = new Crowd(this.group);
  }
  makePool(geo, n, mat) { const m = new T.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.moves = true; for (let i = 0; i < n; i++) { m.setMatrixAt(i, M.makeScale(0, 0, 0)); m.setColorAt(i, C.set('#fff')); } this.group.add(m); return { m, n, at: 0, live: Array.from({ length: n }, () => ({ t: 0 })) }; }
  emit(kind, x, y, z, count, o = {}) {
    const p = this.pool[kind], { spread = 5, up = 5, vx = 0, life = 1, tint, size = 1, area = 0 } = o, r = () => Math.random() - 0.5;
    for (let i = 0; i < count; i++) {
      const k = p.at = (p.at + 1) % p.n;
      Object.assign(p.live[k], { t: life * (0.6 + Math.random() * 0.6), life, x: x + r() * area, y: y + r() * area * 0.4, z: z + r() * area, vx: vx + r() * spread * 2, vy: up * (0.4 + Math.random()), vz: r() * spread * 2, s: size * (0.6 + Math.random() * 0.7), a: Math.random() * 6, g: kind === 'chip' ? 9 : -1 });
      p.m.setColorAt(k, C.set(tint || COLOURS[Math.floor(Math.random() * COLOURS.length)]));
    }
    p.m.instanceColor.needsUpdate = true;
  }
  drawPool(p, dt) {
    let any = false;
    p.live.forEach((b, i) => {
      if (b.t <= 0) return; any = true; b.t -= dt;
      b.vy -= b.g * dt; b.vx *= 1 - dt * 1.6; b.vz *= 1 - dt * 1.6; if (b.g > 0 && b.vy < -3.4) b.vy = -3.4;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.a += dt * 7;
      const k = b.t <= 0 ? 0 : b.g > 0 ? b.s * Math.min(1, b.t * 4) : b.s * (1.6 - b.t / b.life) * Math.min(1, b.t * 5);
      p.m.setMatrixAt(i, M.compose(A.set(b.x, b.y, b.z), Q.setFromEuler(E.set(b.a, b.a * 0.7, i)), S.setScalar(k)));
    });
    if (any) p.m.instanceMatrix.needsUpdate = true;
  }
  resetBits() {
    this.smashed = new Set(); for (const p of Object.values(this.props)) if (p.cap) p.cap.scale.y = 1;
    for (const b of this.bits) { b.on = b.gone = false; b.flat = 1; b.p.copy(b.home); b.v.set(0, 0, 0); b.r.set(0, 0, 0); this.drawBit(b); }
  }
  drawBit(b) { b.mesh.setMatrixAt(b.i, M.compose(b.p, Q.setFromEuler(E.set(b.r.x, b.r.y, b.r.z)), S.set(1, b.flat || 1, 1))); b.mesh.instanceMatrix.needsUpdate = true; }
  smash(id, vx, bang = 0, crush = false) {
    this.smashed.add(id); const r = () => Math.random() - 0.5; if (this.props[id]?.cap) this.props[id].cap.scale.y = 0.3;
    if (crush) { for (const b of this.bits) if (b.id === id) { b.flat = 0.32; this.drawBit(b); } return; }
    if (bang) { for (const b of this.bits) if (b.id === id) { if (b.drum) { b.on = true; b.p.y = -999; b.gone = true; continue; } b.on = true; b.v.set(vx * 0.4 + r() * 22 * bang, 7 + Math.random() * 12 * bang, r() * 24 * bang); b.w.set(r() * 22, r() * 22, r() * 22); } return; }
    for (const b of this.bits) if (b.id === id) { b.on = true; b.v.set(vx * (0.45 + Math.random() * 0.75), 4 + Math.random() * 7, (r() + Math.sign(b.home.z - this.track.zAt(b.home.x).z || r()) * 0.6) * 9); b.w.set(r() * 14, r() * 14, r() * 14); }
  }
  collect(i) { const s = this.stars[i]; s.got = 1; this.emit('chip', s.x, s.y, s.z, 7, { spread: 3, up: 3, tint: '#ffd84a', life: 0.6, size: 0.7 }); }
  // `lite` is the plain look for weaker devices.
  detail(k, lite = false) { this.place.detail(k); plain(this.group, lite); this.fresh = true; }
  // Called once the camera is in place.
  look(camera, at, reach) { this.crowd.look(camera, at, reach, this.fresh); this.fresh = false; }
  reset() { this.resetBits(); this.set.mend(); for (const s of this.stars) s.got = 0; if (this.key) this.key.visible = true; }
  drawStars(t) {
    this.stars.forEach((s, i) => { const k = s.got ? 0 : 1; this.starMesh.setMatrixAt(i, M.compose(A.set(s.x, s.y + Math.sin(t * 3 + i * 0.6) * 0.08, s.z), Q.setFromEuler(E.set(0, Math.sin(t * 2.4 + i * 0.5) * 0.9, 0)), S.setScalar(k))); });
    this.starMesh.instanceMatrix.needsUpdate = true;
  }
  update(dt, t, clock, at, eye) {
    this.drawStars(t); this.set.update(t); this.set.bridge(at.x, dt); this.set.turn(dt); this.hunted = this.set.move(dt, t, this.sim, at, this.rival); this.place.update(t, at, this.puff); this.sky.position.copy(eye); this.sky.material.uniforms.t.value = t;
    this.arrowMat.forEach((m, i) => m.color.set((Math.floor(t * 8) + 3 - i) % 3 ? '#7a3d05' : '#ffc23d'));
    if (this.key?.visible) { this.key.rotation.y = t * 2; this.key.position.y = this.track.key.y + Math.sin(t * 3) * 0.15; }
    for (const s of this.swings) { s.g.rotation.x = -swingAt(s, clock) * 0.5; if (s.g.ball) s.g.ball.rotation.x = swingAt(s, clock) * 0.5 * (ROPE / 1.15 + 1); }
    for (const p of this.presses) { const u = pressTurn(p, clock), y = pressAt(p, clock), warn = u > 0.42 && u < 0.6; p.ram.position.set(warn ? Math.sin(t * 70) * 0.05 : 0, y, 0); p.light.material.color.set(u < 0.42 ? '#39e36b' : warn && Math.sin(t * 30) > 0 ? '#ffd23f' : warn ? '#5a4a10' : '#ff2a1e'); if (u > 0.65 && p.was <= 0.65 && Math.abs(p.x - at.x) < 45) this.onslam?.(p); p.was = u; }
    for (const p of this.gates) {
      const past = at.x > p.x - 1.9, gap = at.x - p.x;
      if (past !== p.done.visible) {
        p.done.visible = past; p.next.visible = !past;
        if (past && gap < 4) { p.v = 13; p.shake = 1; this.emit('chip', p.x, p.y + 3.6, p.z - 2, 26, { spread: 5, up: 5, tint: '#5dffa4', life: 0.9 }); this.onpass?.(); } else { p.a = past ? 1.5 : 0; p.v = 0; }
      }
      // The arm is on a spring: it flies open and quivers. A rival gets through too, but it shuts again behind them.
      const by = this.other - p.x, open = past || by > -2.2 && by < 6; if (!past && open && p.a < 0.1) p.v = 13; for (let k = 0; k < 2; k++) { p.v += ((open ? 1.5 : 0) - p.a) * 60 * dt - p.v * 5 * dt; p.a += p.v * dt / 2; } if (p.a < -0.05) { p.a = -0.05; p.v *= -0.3; }
      p.arm.rotation.y = p.a; p.shake = Math.max(0, p.shake - dt * 1.6); p.head.rotation.z = Math.sin(p.shake * 26) * p.shake * 0.12;
    }
    for (const p of this.pads) { p.squash = Math.max(0, p.squash - dt * 3); p.scale.y = 1 - Math.sin(p.squash * 9) * p.squash * 0.7; }
    for (const b of this.bits) if (b.on) {
      if (b.gone) { b.on = false; this.drawBit(b); continue; }
      b.v.y -= 20 * dt; b.p.addScaledVector(b.v, dt); b.r.addScaledVector(b.w, dt);
      if (b.p.y < FLOOR + 0.4) { b.p.y = FLOOR + 0.4; if (Math.abs(b.v.y) < 2) { b.on = false; b.r.x = b.r.z = 0; } b.v.y *= -b.hop; b.v.x *= 0.7; b.v.z *= 0.7; b.w.multiplyScalar(0.6); }
      this.drawBit(b);
    }
    this.drawPool(this.pool.chip, dt);
  }
  // By the sea a great beach ball rolls to and fro across the road instead, in a pair of curved rails.
  cradles(list) {
    const o = [], r = ROPE + 1.2; for (const s of list) for (const k of [-0.55, 0.55]) for (let i = -12; i < 12; i++) { const a = (i + 0.5) / 12 * 0.62, z = Math.sin(a) * r; if (Math.abs(z) < W + 0.5) continue; o.push(P(box(0.16, 0.16, r * 0.62 / 12 + 0.04, 0, 1), i % 2 ? '#ffffff' : '#ef4136', [s.x + k, s.y + ROPE + 1.25 - Math.cos(a) * r, s.z + z], [-a, 0, 0])); if (i % 5 === 0 && k < 0) o.push(P(box(1.4, 0.14, 0.2, 0, 1), '#d98a4a', [s.x, s.y + ROPE + 1.1 - Math.cos(a) * r, s.z + z], [-a, 0, 0])); if (i === -12 || i === 11) { const top = s.y + ROPE + 1.25 - Math.cos(a) * r; o.push(P(box(0.24, top - FLOOR, 0.24, 0, 1), '#d98a4a', [s.x + k, (top + FLOOR) / 2, s.z + z])); } }
    const m = new T.Mesh(merge(o), TOY); m.castShadow = true; this.group.add(m);
  }
  // Where a swinging ball is right now.
  swingPos(s, clock) { return ballAt(s, clock); }
  dispose() {
    this.scene.remove(this.group);
    this.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); const m = o.material?.full || o.material; if (m && !m.shared) { m.lite?.dispose(); for (const k of ['map', 'emissiveMap', 'bumpMap']) if (m[k] && !m[k].shared) m[k].dispose(); m.dispose(); } });
  }
}
