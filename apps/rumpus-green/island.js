// Each piece of a course is its own floating island. This makes the rock under it, and what is behind it: more islands,
// drifting fog and the sky.
// Everything on the BACK layer is drawn small and blurred first (see stage.js), so the course is what stands out.
// The camera always looks down, so the sky is one big sheet far below.
import * as T from './vendor/three.js';
import { inside } from './course.js';
import { V, Batch, ball, cyl } from './props.js';

// top: the ground. rock: three bands of cliff. sky: deep, light and fog colours, blue everywhere so the course stands out.
const LANDS = [
  { top: '#7ccf62', rock: ['#d9a86c', '#b98250', '#94613f'], sky: ['#3f9bdc', '#8fd0f4', '#f4fbff'] },
  { top: '#ff9fc0', rock: ['#e9b265', '#fff0dc', '#b5713f'], sky: ['#7fb2ee', '#bcd9fa', '#ffffff'] },
  { top: '#ffffff', rock: ['#a9dcf6', '#78b2e4', '#5585c9'], sky: ['#4767c0', '#88a6ea', '#e2ecff'] },
  { top: '#5d7a52', rock: ['#6f638f', '#584c78', '#41375e'], sky: ['#29306f', '#4a58a6', '#8b98de'] },
  { top: '#b9bdd3', rock: ['#9a9eb8', '#787c9a', '#5a5e7e'], sky: ['#12133a', '#1f2050', '#4a479a'] },
  { top: '#6fa83a', rock: ['#7a5a45', '#60402f', '#452c25'], sky: ['#5a90c6', '#a9cdec', '#f3f8ff'] },
  { top: '#7fdc7a', rock: ['#e8404a', '#2f8fe8', '#46b94a'], sky: ['#6c9cec', '#b6dafa', '#ffffff'] }
];
// The same skies after dark.
const DUSK = [['#0e2050', '#1f4484', '#8aa6d8'], ['#161c50', '#34407e', '#98a4dc'], ['#121a48', '#26377e', '#8aa0d8'], ['#12133e', '#262e6c', '#6672ba'], ['#0c0d2c', '#171840', '#4a479a'], ['#101d48', '#28427a', '#8ea4d6'], ['#0e2050', '#1f4484', '#8aa6d8']];
export const BACK = 1; const back = o => { o.layers.set(BACK); o.castShadow = o.receiveShadow = false; return o; };
const MARGIN = 4, BELOW = 30;
// How far a spot is from the course, 0 on it.
export function gap(C) {
  const L = []; for (const f of C.floors) f.p.forEach((p, i) => { const q = f.p[(i + 1) % f.p.length]; L.push([p[0], p[1], q[0] - p[0], q[1] - p[1]]); });
  for (const s of L) s.push(s[2] * s[2] + s[3] * s[3] || 1e-9);
  return (x, y) => { let m = 1e9; for (const [a, b, dx, dy, q] of L) { const u = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / q)), ex = x - a - dx * u, ey = y - b - dy * u, d = ex * ex + ey * ey; if (d < m) m = d; } return m < 30 && C.floors.some(f => inside(f.p, x, y)) ? 0 : Math.sqrt(m); };
}
// The outline: every spot closer to the course than `wide`, give or take a wobble. Holes in the middle are filled.
function outline(C, far, wide, step) {
  const [bx, by, bX, bY] = C.box, x0 = bx - MARGIN, y0 = by - MARGIN, nx = Math.ceil((bX - bx + 2 * MARGIN) / step) + 1, ny = Math.ceil((bY - by + 2 * MARGIN) / step) + 1, v = new Float32Array(nx * ny), wob = 0.1;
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

// tint: makes a colour darker at night. sprout: puts a piece of scenery at x, y. spots: where the locals sit.
export function island(C, th, root, tint, sprout, spots, rnd) {
  const n = C.course, moon = n === 4, land = LANDS[n], g = new T.Group(), far = gap(C), level = C.low - th.deep + 0.08, { fill, loops } = outline(C, far, 0.32, 0.5), [x0, y0, x1, y1] = C.box, top = tint(land.top), rock = land.rock.map(c => tint(c)), sky = C.dark ? DUSK[n] : land.sky, B = new Batch(), clocks = [], floats = [];
  const uni = o => Object.fromEntries(Object.entries(o).map(([k, value]) => [k, { value: typeof value === 'string' ? new T.Color(value) : value }]));

  // The ground, which shows under the pier's legs, and the cliff in bands that wander a little so it looks like rock (or cake).
  for (let i = 0; i < fill.length; i += 3) B.tri(...[0, 1, 2].map(k => V(fill[i + k][0], fill[i + k][1], level)), top);
  for (const P of loops) {
    const N = P.length, wob = (i, k) => Math.sin(i * 2.4 + k * 5.1) * 0.5 + Math.sin(i / N * 6.28318 * Math.round(N / 7) + k) * 0.5;
    const lines = P.map(([x, y, a, b], i) => { const at = (o, h) => V(x + a * o, y + b * o, level + h); return [at(-0.3, 0), at(0.14, -0.05), at(0.2, -0.34 - 0.2 * wob(i, 0)), at(0.02, -0.34 - 0.2 * wob(i, 0)), at(0.02 + 0.14 * wob(i, 1), -1.5 + 0.14 * wob(i, 2)), at(-0.14 + 0.18 * wob(i, 3), -1.65 + 0.14 * wob(i, 2)), at(-0.3 + 0.24 * wob(i, 4), -3.1 + 0.3 * wob(i, 5)), at(-0.5 + 0.24 * wob(i, 6), -3.3 + 0.3 * wob(i, 5)), at(-1.5, -7 + wob(i, 7))]; });
    const cols = [top, top, top, rock[0], rock[0], rock[1], rock[1], rock[2]];
    for (let i = 0; i < N; i++) { const a = lines[i], b = lines[(i + 1) % N]; for (let k = 0; k < cols.length; k++) B.quad(a[k + 1], b[k + 1], b[k], a[k], cols[k]); }
  }
  // A small floating island. It narrows to a point below.
  const isle = (b, x, y, h, r) => { const turn = x * 3 + y; b.add(cyl(r, r * 0.92, 0.34, 11), top, x, h - 0.17, y, { ry: turn }).add(cyl(r * 0.95, r * 0.66, r * 0.7, 9), rock[0], x, h - 0.3 - r * 0.35, y, { ry: turn }).add(cyl(r * 0.62, r * 0.12, r * 1.5, 7), rock[1], x, h - 0.3 - r * 1.4, y, { ry: turn + 0.4 }); };
  // The locals each have one, and so have a few bigger ones close by. These are sharp, like the course.
  for (const [x, y] of spots) if (!moon) isle(B, x, y, root + 0.06, 1.12);
  const some = spots.map(q => [...q, 1.1]), room = (x, y, r) => some.every(q => Math.hypot(q[0] - x, q[1] - y) > r + q[2] + 0.5), spread = m => [x0 - m + rnd() * (x1 - x0 + 2 * m), y0 - m + rnd() * (y1 - y0 + 2 * m)];
  for (let i = 0, k = 0; i < 500 && k < 9; i++) { const [x, y] = spread(6), r = 1.3 + rnd() * 0.6, d = far(x, y); if (d < r + 1 || d > r + 3.2 || !room(x, y, r)) continue; some.push([x, y, r]); const h = root - 0.5 - rnd() * 1.6; isle(B, x, y, h, r); sprout(B, x, y, 0.72, k++ % 4, h); }
  const cliff = B.mesh(); cliff.castShadow = false; cliff.material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }); g.add(cliff);
  // Fog hides the foot of the cliffs.
  cliff.material.onBeforeCompile = q => { q.uniforms.top = { value: level }; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = position.y;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH; uniform float top;').replace('#include <fog_fragment>', '#include <fog_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(.6, 5.2, top - vH) * .96);'); }; cliff.material.customProgramCacheKey = () => 'cliff';

  // More islands further out and lower down, big and small. They bob gently in three groups.
  const bobs = [0, 1, 2].map(() => new Batch());
  for (let i = 0, k = 0; i < 900 && k < 34; i++) {
    const [x, y] = spread(20), r = 1.2 + rnd() * rnd() * 2.6, d = far(x, y); if (d < r + 2.4 || d > 22 || !room(x, y, r + 0.4)) continue;
    const h = root - 2 - rnd() * 7, b = bobs[k % 3]; some.push([x, y, r]); isle(b, x, y, h, r); if (r < 2.3) sprout(b, x, y, 0.8, k % 5, h); else for (let j = 0; j < 3; j++) sprout(b, x + Math.cos(j * 2.1 + x) * r * 0.55, y + Math.sin(j * 2.1 + x) * r * 0.55, 0.62, (k + j) % 5, h); k++;
  }
  bobs.forEach((b, i) => { if (!b.p.length) return; const m = b.mesh(); g.add(back(m)); floats.push([m, i]); });
  // Two sheets of fog between them.
  for (const [k, h] of [[0, 3.2], [1, 6.5]]) {
    const m = new T.Mesh(new T.PlaneGeometry(500, 500), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...uni({ t: 0, a: sky[1], f: sky[2], much: moon ? 0.35 : 1 }), map: { value: clouds() } }, vertexShader: PLANE, fragmentShader: `varying vec2 p; uniform float t, much; uniform vec3 a, f; uniform sampler2D map;
      void main() { float k = texture2D(map, p * ${k ? '.016' : '.023'} + vec2(t * ${k ? '.002' : '-.003'}, ${k ? '.2' : '.6'})).r; gl_FragColor = vec4(mix(a, f, smoothstep(.1, .9, k) * .8), much * (.16 + .5 * smoothstep(.05, .7, k)));
        #include <colorspace_fragment>
      }` })); m.rotation.x = -1.5708; m.position.copy(V((x0 + x1) / 2, (y0 + y1) / 2, root - h)); m.renderOrder = 3 - k; clocks.push(m.material.uniforms.t); g.add(back(m));
  }

  // On the moon you can see the Earth down there, and stars. Stars come out over the other places after dark too.
  if (moon) { const E = new Batch().add(ball(9, 40, 26), '#2f8fe8'), u = [[0.3, 0.9, 0.5], [-0.5, 0.75, 0.1], [0.1, 0.8, -0.6], [0.75, 0.6, -0.1], [-0.2, 0.95, -0.1], [-0.6, 0.5, 0.6]]; u.forEach(([a, h, b], i) => { const l = Math.hypot(a, h, b); E.add(ball(2.6 + i % 3 * 0.5, 9, 7), i % 2 ? '#5cc46a' : '#4fb45e', a / l * 7.1, h / l * 7.1, b / l * 7.1); E.add(ball(2, 10, 6), '#ffffff', -b / l * 7.9, h / l * 7.9, a / l * 7.9, { s: [1.5, 0.5, 0.7], ry: i }); }); const m = E.mesh(); m.material = new T.MeshLambertMaterial({ vertexColors: true, fog: false }); m.position.copy(V(x1 + 9, (y0 + y1) / 2 + 4, root - 20)); g.add(back(m)); floats.push([m, 9]); }
  if (moon || C.dark) for (const [many, size, c] of [[360, 0.5, '#cfd4ff'], [80, 0.95, '#ffffff']]) { const at = []; for (let i = 0; i < many; i++) at.push(x0 - 50 + rnd() * (x1 - x0 + 100), root - BELOW + 1, -(y0 - 45 + rnd() * (y1 - y0 + 130))); const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array(at), 3)); g.add(back(new T.Points(q, new T.PointsMaterial({ size: size * 1.1, color: c, transparent: true, opacity: 0.8, depthWrite: false, fog: false })))); }

  const deep = new T.Mesh(new T.PlaneGeometry(700, 700), new T.ShaderMaterial({ uniforms: { ...uni({ t: 0, a: sky[0], b: sky[1], f: sky[2], much: moon ? 0 : C.dark ? 0.55 : 0.85, mid: new T.Vector3() }), map: { value: clouds() } }, vertexShader: PLANE, fragmentShader: `varying vec2 p; uniform float t, much; uniform vec3 a, b, f, mid; uniform sampler2D map;
      void main() { vec3 c = mix(a, b, smoothstep(10., 95., distance(p, mid.xy)));
        ${moon ? 'float v = sin(p.x * .05 + sin(p.y * .04) * 2.) * sin(p.y * .045 + cos(p.x * .035) * 2.); c = mix(c, vec3(.17, .09, .33), smoothstep(-.2, .9, v)); c = mix(c, vec3(.05, .13, .30), smoothstep(.2, .95, -v));' : 'float k = texture2D(map, p * .011 + vec2(t * .0016, 0.)).r, l = texture2D(map, p * .019 + vec2(t * .0034, .37)).r; float near = much * (1. - smoothstep(45., 150., distance(p, mid.xy))); c = mix(c, f, smoothstep(.12, .85, k) * near * .75); c = mix(c, f, smoothstep(.3, .95, l) * near);'}
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` })); deep.rotation.x = -1.5708; deep.position.copy(V((x0 + x1) / 2, (y0 + y1) / 2, root - BELOW)); clocks.push(deep.material.uniforms.t); g.add(back(deep));

  return { group: g, sky: sky[1], mid: deep.material.uniforms.mid.value, tick(time) { for (const c of clocks) c.value = time; for (const [m, i] of floats) { if (i === 9) { m.rotation.y = time * 0.03; continue; } m.position.y = Math.sin(time * (0.5 + i * 0.07) + i * 2) * 0.28; } } };
}
