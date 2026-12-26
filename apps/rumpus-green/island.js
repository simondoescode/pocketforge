// The floating island each course stands on, and what is below it: cliffs, falls, clouds, little islands and the sky.
// The camera always looks down, so the sky is one big sheet far below the island.
import * as T from './vendor/three.js';
import { inside } from './course.js';
import { V, Batch, ball, cone, cyl } from './props.js';

// top: the rim. rock: three bands of cliff. sky: deep, light and cloud colours. fall: does the liquid pour over the edge?
const LANDS = [
  { top: '#ffe2a6', cap: '#7ccf62', rock: ['#d9a86c', '#b98250', '#94613f'], sky: ['#3fa4e0', '#8fd8f6', '#ffffff'], fall: true },
  { top: '#fff3f0', cap: '#ff9fc0', rock: ['#e9b265', '#fff0dc', '#b5713f'], sky: ['#ff9fb0', '#ffd9b4', '#fff6ee'], fall: true },
  { top: '#ffffff', cap: '#ffffff', rock: ['#a9dcf6', '#78b2e4', '#5585c9'], sky: ['#3a55ab', '#7d97e0', '#d5e4ff'], fall: true },
  { top: '#6c8a5a', cap: '#5d7a52', rock: ['#6f638f', '#584c78', '#41375e'], sky: ['#2a1f52', '#54428e', '#8a74c4'], fall: true },
  { top: '#b9bdd3', cap: '#a3a7c0', rock: ['#9a9eb8', '#787c9a', '#5a5e7e'], sky: ['#12133a', '#1f2050', '#4a479a'], fall: false },
  { top: '#7fae3e', cap: '#6fa83a', rock: ['#7a5a45', '#60402f', '#452c25'], sky: ['#dd8158', '#ffc58c', '#ffe3bd'], fall: true },
  { top: '#ffd23e', cap: '#7fdc7a', rock: ['#e8404a', '#2f8fe8', '#46b94a'], sky: ['#7a9df0', '#bfe0fa', '#ffffff'], fall: false }
];
// Small things on the rim: grass and shells, sprinkles, snow lumps, toadstools, pebbles, stones, and toy bricks for the last.
const TRIM = [['#7ccf62', '#5fb84e', '#ff9f8f'], ['#ff6f91', '#7fd0c0', '#ffd23e'], ['#ffffff', '#dff0ff', '#a9dcf6'], ['#ff8a2f', '#4c6b43', '#9affb0'], ['#8b8fab', '#a3a7c0', '#6e7291'], ['#8a6a50', '#4f8f35', '#5a4335'], ['#e8404a', '#2f8fe8', '#46b94a']];
// The same skies after dark. Mixing the warm ones with blue would make mud.
const DUSK = [['#0e2050', '#1f4484', '#8aa6d8'], ['#2a1640', '#4d2c62', '#a58ac4'], ['#121a48', '#26377e', '#8aa0d8'], ['#150f33', '#2c2258', '#6a58a0'], ['#0c0d2c', '#171840', '#4a479a'], ['#2a1430', '#5c2b3c', '#b98a94'], ['#0e2050', '#1f4484', '#8aa6d8']];
const MARGIN = 9, BELOW = 34;
// How far a spot is from the course, 0 on it.
export function gap(C) {
  const L = []; for (const f of C.floors) f.p.forEach((p, i) => { const q = f.p[(i + 1) % f.p.length]; L.push([p[0], p[1], q[0] - p[0], q[1] - p[1]]); });
  for (const r of C.rails) for (let i = 1; i < r.pts.length; i++) { const p = r.pts[i - 1], q = r.pts[i]; L.push([p[0], p[1], q[0] - p[0], q[1] - p[1]]); }
  for (const s of L) s.push(s[2] * s[2] + s[3] * s[3] || 1e-9);
  return (x, y) => { let m = 1e9; for (const [a, b, dx, dy, q] of L) { const u = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / q)), ex = x - a - dx * u, ey = y - b - dy * u, d = ex * ex + ey * ey; if (d < m) m = d; } return m < 30 && C.floors.some(f => inside(f.p, x, y)) ? 0 : Math.sqrt(m); };
}
// The outline: every spot closer to the course than `wide`, give or take a wobble. Pools closed in by the course are filled.
function outline(C, far, wide, step) {
  const [bx, by, bX, bY] = C.box, x0 = bx - MARGIN, y0 = by - MARGIN, nx = Math.ceil((bX - bx + 2 * MARGIN) / step) + 1, ny = Math.ceil((bY - by + 2 * MARGIN) / step) + 1, v = new Float32Array(nx * ny), wob = wide > 2 ? 0.42 : 0.12;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * step, y = y0 + j * step; v[j * nx + i] = i && j && i < nx - 1 && j < ny - 1 ? far(x, y) - wide + wob * (Math.sin(x * 0.42 + C.n) * Math.cos(y * 0.37 - C.n) + 0.5 * Math.sin(x * 0.9 + y * 0.7)) : 9; }
  const open = new Uint8Array(nx * ny), todo = [0]; open[0] = 1; while (todo.length) { const k = todo.pop(), i = k % nx; for (const q of [i ? k - 1 : -1, i < nx - 1 ? k + 1 : -1, k - nx, k + nx]) if (q >= 0 && q < v.length && !open[q] && v[q] > 0) { open[q] = 1; todo.push(q); } }
  for (let k = 0; k < v.length; k++) if (v[k] > 0 && !open[k]) v[k] = -0.5;
  const fill = [], next = new Map(), key = p => p[0].toFixed(4) + ' ' + p[1].toFixed(4);
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [x0 + a * step, y0 + b * step, v[b * nx + a]]), out = [];
    c.forEach((a, k) => { const b = c[(k + 1) % 4]; if (a[2] <= 0) out.push(a); if (a[2] <= 0 !== b[2] <= 0) { const u = a[2] / (a[2] - b[2]); out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] <= 0 ? 1 : 2]); } });
    if (out.length < 3) continue; for (let k = 1; k < out.length - 1; k++) fill.push(out[0], out[k], out[k + 1]);
    out.forEach((a, k) => { const b = out[(k + 1) % out.length]; if (a[2] === 1 && b[2] === 2) next.set(key(a), [a, b]); });
  }
  const loops = []; while (next.size) { const L = []; let k = next.keys().next().value; while (next.has(k)) { const [a, b] = next.get(k); next.delete(k); L.push([a[0], a[1]]); k = key(b); } if (L.length > 8) loops.push(L); }
  // Even out the steps of the grid, then find which way is out.
  return { fill, loops: loops.map(L => { const G = []; for (const p of L) if (!G.length || Math.hypot(p[0] - G.at(-1)[0], p[1] - G.at(-1)[1]) > step * 0.55) G.push(p); let P = G; for (let r = 0; r < 3; r++) P = P.map((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length]; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; }); return P.map((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [p[0], p[1], dy / l, -dx / l]; }); }) };
}
// Soft clouds that join up at the edges. Drawn once and shared by every course.
let sheet = null;
function clouds() {
  if (sheet) return sheet; const w = 512, v = document.createElement('canvas'); v.width = v.height = w; const c = v.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, w, w);
  let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) { const x = rnd() * w, y = rnd() * w, big = 26 + rnd() * 34; for (let k = 0; k < 9; k++) { const px = x + (rnd() - 0.5) * big * 3.2, py = y + (rnd() - 0.5) * big * 1.1, r = big * (0.5 + rnd() * 0.6); for (const ox of [-w, 0, w]) for (const oy of [-w, 0, w]) { if (px + ox < -r || px + ox > w + r || py + oy < -r || py + oy > w + r) continue; const g = c.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, r); g.addColorStop(0, 'rgba(255,255,255,.42)'); g.addColorStop(0.55, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(px + ox - r, py + oy - r, 2 * r, 2 * r); } } }
  sheet = new T.CanvasTexture(v); sheet.wrapS = sheet.wrapT = T.RepeatWrapping; return sheet;
}
const PLANE = 'varying vec2 p; void main() { vec4 w = modelMatrix * vec4(position, 1.); p = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }';

// tint: makes a colour darker at night. surface: the liquid's look. sprout: puts a piece of scenery at x, y.
export function island(C, th, root, tint, surface, sprout, rnd) {
  const n = C.course, moon = n === 4, land = LANDS[n], g = new T.Group(), far = gap(C), wide = moon ? 0.5 : 3.5, level = moon ? C.low - 0.5 : root, { fill, loops } = outline(C, far, wide, moon ? 0.5 : 1), [x0, y0, x1, y1] = C.box, top = tint(land.top), edge = '#' + new T.Color(top).multiplyScalar(0.86).getHexString(), trim = TRIM[n].map(c => tint(c)), rock = land.rock.map(c => tint(c)), sky = C.dark ? DUSK[n] : land.sky, B = new Batch(), clocks = [], floats = [];
  const uni = o => Object.fromEntries(Object.entries(o).map(([k, value]) => [k, { value: typeof value === 'string' ? new T.Color(value) : value }]));

  // What the ball falls into, inside the rim. The moon has nothing there but space.
  if (!moon) { const at = new Float32Array(fill.length * 3); fill.forEach((p, i) => { at[i * 3] = p[0]; at[i * 3 + 1] = root; at[i * 3 + 2] = -p[1]; }); const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(at, 3));
    const m = new T.Mesh(q, new T.ShaderMaterial({ uniforms: uni({ t: 0, a: th.liquid, b: th.liquid2, f: th.foam }), vertexShader: PLANE, fragmentShader: `varying vec2 p; uniform float t; uniform vec3 a, b, f;
      void main() { vec2 q = p * .9 + vec2(sin(p.y * .7 + t * .6), cos(p.x * .6 - t * .5)) * .55;
        float w = sin(q.x * 1.7 + t * .5) * sin(q.y * 1.9 - t * .4) + .5 * sin((q.x + q.y) * 1.1 + t * .7);
        vec3 c = mix(a, b, smoothstep(-.5, .8, w)); ${surface}
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` })); clocks.push(m.material.uniforms.t); g.add(m); }

  // The rim and the cliff, in bands that wander a little so it looks like rock (or cake).
  const pour = [];
  for (const P of loops) {
    const N = P.length, low = new Set(); if (land.fall && N > 40) { const many = Math.min(5, Math.floor(N / 26)); for (let k = 0; k < many; k++) { const i = Math.floor((k + 0.2 + rnd() * 0.6) * N / many); for (let d = -1; d <= 1; d++) low.add((i + d + N) % N); pour.push([P, i % N]); } }
    const wob = (i, k) => Math.sin(i * 2.4 + k * 5.1) * 0.5 + Math.sin(i / N * 6.28318 * Math.round(N / 7) + k) * 0.5, s = moon ? 0.62 : 1;
    const lines = P.map(([x, y, a, b], i) => { const d = low.has(i), lip = moon ? 0.05 : 0.36, at = (o, h) => V(x + a * o * s, y + b * o * s, level + h * s); return [at(-1.15, -0.2), at(-0.6, d ? -0.12 : lip * 0.7), at(0.05, d ? -0.1 : lip), at(0.5, d ? -0.12 : lip * 0.5), at(0.62, -0.62 - 0.34 * wob(i, 0)), at(0.36, -0.6 - 0.34 * wob(i, 0)), at(0.28 + 0.24 * wob(i, 1), -2.1 + 0.2 * wob(i, 2)), at(0.02 + 0.3 * wob(i, 3), -2.3 + 0.2 * wob(i, 2)), at(-0.2 + 0.4 * wob(i, 4), -4.4 + 0.4 * wob(i, 5)), at(-0.6 + 0.4 * wob(i, 6), -4.7 + 0.4 * wob(i, 5)), at(-2.4, -9 + 1.6 * wob(i, 7))]; });
    const cols = [top, top, top, top, rock[0], rock[0], rock[1], rock[1], rock[2], rock[2]];
    for (let i = 0; i < N; i++) { const a = lines[i], b = lines[(i + 1) % N]; for (let k = moon ? 1 : 0; k < cols.length; k++) B.quad(a[k + 1], b[k + 1], b[k], a[k], n === 6 && k < 4 ? [top, ...trim][(i >> 1) % 4] : k === 0 || k === 3 ? edge : cols[k]);
      if (n === 6 || low.has(i) || low.has((i + 1) % N) || rnd() > (moon ? 0.25 : 0.5)) continue; const [x, y, nx, ny] = P[i], o = -0.75 + rnd() * 0.95, c = trim[Math.floor(rnd() * 3)], z = level + (moon ? 0.02 : 0.27), q = 0.6 + rnd() * 0.7, u = x + nx * o * s, w = y + ny * o * s;
      if (n === 1) B.add(cyl(0.07, 0.07, 0.42, 7), c, u, z + 0.09, w, { rz: 1.5708, ry: rnd() * 6 }); else if (n === 0 && c === trim[2]) B.add(ball(0.2, 7, 5), c, u, z, w, { s: [q, q * 0.5, q] }); else if (n === 0 || (n === 5 && c === trim[1])) for (let k = 0; k < 4; k++) B.add(cone(0.09, 0.5 * q, 4), c, u + Math.sin(k * 1.6) * 0.14, z + 0.2 * q, w + Math.cos(k * 1.6) * 0.14, { rz: -Math.sin(k * 1.6) * 0.4, rx: -Math.cos(k * 1.6) * 0.4 }); else B.add(ball(0.3, 7, 5), c, u, z, w, { s: [q * 1.2, q * 0.8, q], ry: i }); }
  }
  const cliff = B.mesh(); cliff.castShadow = false; cliff.material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }); g.add(cliff);

  // The liquid pours off the edge here and there, and thins out on its way down.
  if (pour.length) {
    const at = [], uv = [], line = [[-1.5, 0.03], [0.2, 0.04], [0.72, -0.16], [0.98, -0.9], [1.12, -3.2], [1.2, -11]], long = [0, 0.13, 0.18, 0.25, 0.42, 1];
    for (const [P, i] of pour) { const N = P.length, q = [-1, 0, 1].map(d => P[(i + d + N) % N]); for (let k = 0; k < line.length - 1; k++) for (let j = 0; j < 2; j++) { const v = (e, l) => { const [x, y, a, b] = q[e]; at.push(x + a * line[l][0], root + line[l][1], -(y + b * line[l][0])); uv.push(e / 2, long[l]); }; v(j, k + 1); v(j + 1, k + 1); v(j + 1, k); v(j, k + 1); v(j + 1, k); v(j, k); } }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array(at), 3)); q.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2));
    const m = new T.Mesh(q, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: uni({ t: 0, a: th.liquid, b: th.liquid2, f: th.foam, v: [2.6, 0.7, 2.4, 1, 0, 0.8, 0][n] }), vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec2 u; uniform float t, v; uniform vec3 a, b, f;
      void main() { float s = sin(u.x * 17. + sin(u.y * 9. - t * v) * 1.4) * .5 + .5, d = fract(u.y * 3. - t * v * .32 + sin(u.x * 11.) * .22); vec3 c = mix(a, b, s); c = mix(c, f, smoothstep(.72, .95, d) * smoothstep(.3, .9, s) * .75 + smoothstep(.12, .2, u.y) * (1. - smoothstep(.2, .3, u.y)) * .5);
        float e = smoothstep(.0, .09, u.x) * smoothstep(.0, .09, 1. - u.x); gl_FragColor = vec4(c, e * smoothstep(.0, .06, u.y) * (1. - smoothstep(.45, 1., u.y)));
        #include <colorspace_fragment>
      }` })); m.renderOrder = 1; clocks.push(m.material.uniforms.t); g.add(m); }

  // Little islands further out and lower down, each with something on it. They bob gently in three groups.
  const bobs = [0, 1, 2].map(() => new Batch()), some = [];
  for (let i = 0; i < 600 && some.length < (moon ? 8 : 20); i++) {
    const x = x0 - 17 + rnd() * (x1 - x0 + 34), y = y0 - 17 + rnd() * (y1 - y0 + 34), d = far(x, y); if (d < wide + (moon ? 4 : 3.4) || d > 18 || some.some(q => Math.hypot(q[0] - x, q[1] - y) < 6)) continue;
    const r = 1.7 + rnd() * 1.1, h = root - 1.5 - rnd() * 5.5, b = bobs[some.length % 3], turn = rnd() * 6; some.push([x, y]);
    b.add(cyl(r, r * 0.92, 0.4, 11), tint(land.cap), x, h, y, { ry: turn }).add(cyl(r * 0.95, r * 0.66, r * 0.7, 9), rock[0], x, h - 0.2 - r * 0.35, y, { ry: turn }).add(cyl(r * 0.62, r * 0.12, r * 1.5, 7), rock[1], x, h - 0.2 - r * 1.4, y, { ry: turn + 0.4 }); sprout(b, x, y, 0.95, some.length % 5, h + 0.2);
  }
  // Clouds just below the edge. The moon has drifting rocks instead.
  const puffs = [new Batch(), new Batch()]; let made = 0;
  for (let i = 0; i < 300 && made < (moon ? 26 : 20); i++) {
    const x = x0 - 20 + rnd() * (x1 - x0 + 40), y = y0 - 20 + rnd() * (y1 - y0 + 40), d = far(x, y); if (d < wide + 1.5) continue; const h = root - 5 - rnd() * 9, b = puffs[made++ % 2], s = 0.8 + rnd() * 0.9;
    if (moon) b.add(ball(s * 0.7, 6, 4), rock[made % 3], x, h + 4, y, { s: [1.3, 0.8, 1], ry: i }); else for (let k = 0; k < 5; k++) b.add(ball(1.5, 10, 7), k === 4 ? sky[2] : new T.Color(sky[2]).lerp(new T.Color(sky[1]), k % 2 ? 0.18 : 0), x + (k - 2) * 1.35 * s, h + Math.sin(k * 0.785) * 0.5 * s, y + Math.sin(k * 2.3) * 0.9 * s, { s: [s * (0.75 + 0.35 * Math.sin(k * 0.785)), s * 0.55, s * (0.7 + 0.3 * Math.sin(k * 0.785))] });
  }
  [...bobs, ...puffs].forEach((b, i) => { if (!b.p.length) return; const m = b.mesh(); m.castShadow = false; m.receiveShadow = i < 3; g.add(m); floats.push([m, i]); });

  // On the moon you can see the Earth down there, and stars. Stars come out over the other places after dark too.
  if (moon) { const E = new Batch().add(ball(9, 40, 26), '#2f8fe8'), u = [[0.3, 0.9, 0.5], [-0.5, 0.75, 0.1], [0.1, 0.8, -0.6], [0.75, 0.6, -0.1], [-0.2, 0.95, -0.1], [-0.6, 0.5, 0.6]]; u.forEach(([a, h, b], i) => { const l = Math.hypot(a, h, b); E.add(ball(2.6 + i % 3 * 0.5, 9, 7), i % 2 ? '#5cc46a' : '#4fb45e', a / l * 7.1, h / l * 7.1, b / l * 7.1); E.add(ball(2, 10, 6), '#ffffff', -b / l * 7.9, h / l * 7.9, a / l * 7.9, { s: [1.5, 0.5, 0.7], ry: i }); }); const m = E.mesh(); m.castShadow = m.receiveShadow = false; m.material = new T.MeshLambertMaterial({ vertexColors: true, fog: false }); m.position.copy(V(x1 + 9, (y0 + y1) / 2 + 4, root - 20)); g.add(m); floats.push([m, 9]); }
  if (moon || C.dark) for (const [many, size, c] of [[360, 0.5, '#cfd4ff'], [80, 0.95, '#ffffff']]) { const at = []; for (let i = 0; i < many; i++) at.push(x0 - 50 + rnd() * (x1 - x0 + 100), root - BELOW + 1, -(y0 - 45 + rnd() * (y1 - y0 + 130))); const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array(at), 3)); g.add(new T.Points(q, new T.PointsMaterial({ size, color: c, transparent: true, opacity: moon ? 1 : 0.8, depthWrite: false, fog: false }))); }

  const deep = new T.Mesh(new T.PlaneGeometry(700, 700), new T.ShaderMaterial({ uniforms: { ...uni({ t: 0, a: sky[0], b: sky[1], f: sky[2], much: moon ? 0 : C.dark ? 0.55 : 0.85, mid: new T.Vector3() }), map: { value: clouds() } }, vertexShader: PLANE, fragmentShader: `varying vec2 p; uniform float t, much; uniform vec3 a, b, f, mid; uniform sampler2D map;
      void main() { vec3 c = mix(a, b, smoothstep(10., 95., distance(p, mid.xy)));
        ${moon ? 'float v = sin(p.x * .05 + sin(p.y * .04) * 2.) * sin(p.y * .045 + cos(p.x * .035) * 2.); c = mix(c, vec3(.17, .09, .33), smoothstep(-.2, .9, v)); c = mix(c, vec3(.05, .13, .30), smoothstep(.2, .95, -v));' : 'float k = texture2D(map, p * .011 + vec2(t * .0016, 0.)).r, l = texture2D(map, p * .019 + vec2(t * .0034, .37)).r; float near = much * (1. - smoothstep(45., 150., distance(p, mid.xy))); c = mix(c, f, smoothstep(.12, .85, k) * near * .75); c = mix(c, f, smoothstep(.3, .95, l) * near);'}
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` })); deep.rotation.x = -1.5708; deep.position.copy(V((x0 + x1) / 2, (y0 + y1) / 2, root - BELOW)); clocks.push(deep.material.uniforms.t); g.add(deep);

  return { group: g, far, wide, sky: sky[1], mid: deep.material.uniforms.mid.value, tick(time) { for (const c of clocks) c.value = time; for (const [m, i] of floats) { if (i === 9) { m.rotation.y = time * 0.03; continue; } m.position.y = Math.sin(time * (0.5 + i * 0.07) + i * 2) * 0.28; if (i > 2) m.position.x = Math.sin(time * 0.05 + i * 2) * 3; } } };
}
